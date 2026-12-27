#!/usr/bin/env node
/**
 * Browser checks for the Zen Editor layout.
 *
 * Start the editor first (`bun run dev:editor`), then:
 *   bun run test:editor
 *
 * Optional:
 *   EDITOR_URL=https://example.com/editor/ bun run test:editor
 *   CHROME_PATH=/path/to/chrome bun run test:editor
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

const EDITOR_URL = process.env.EDITOR_URL || 'http://localhost:3303/editor/index.html'
const SAMPLE_TEXT = 'Namo tassa bhagavato'

function fail(message) {
  throw new Error(message)
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function canUse(path) {
  return Boolean(path) && existsSync(path)
}

function playwrightChromium() {
  const roots = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    join(homedir(), 'Library/Caches/ms-playwright'),
    join(homedir(), '.cache/ms-playwright'),
  ].filter(Boolean)

  for (const root of roots) {
    if (!existsSync(root))
      continue
    const dirs = readdirSync(root)
      .filter(name => name.startsWith('chromium-') && !name.includes('headless'))
      .sort()
      .reverse()
    for (const dir of dirs) {
      const candidates = [
        join(root, dir, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
        join(root, dir, 'chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
        join(root, dir, 'chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium'),
        join(root, dir, 'chrome-mac/Chromium.app/Contents/MacOS/Chromium'),
        join(root, dir, 'chrome-linux/chrome'),
        join(root, dir, 'chrome-win/chrome.exe'),
      ]
      const hit = candidates.find(canUse)
      if (hit)
        return hit
    }
  }
  return null
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROMIUM_PATH,
    playwrightChromium(),
    '/Applications/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome-stable',
  ]
  const hit = candidates.find(canUse)
  if (!hit)
    fail('No Chrome/Chromium found. Set CHROME_PATH to a browser binary.')
  return hit
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close((err) => {
        if (err)
          reject(err)
        else
          resolve(port)
      })
    })
    server.on('error', reject)
  })
}

async function waitForJson(url, timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok)
        return await res.json()
    }
    catch {
      // Browser is still starting.
    }
    await sleep(150)
  }
  fail(`Timed out waiting for ${url}`)
}

class CDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl
    this.nextId = 1
    this.pending = new Map()
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl)
    this.ws.addEventListener('message', (event) => {
      const data = JSON.parse(String(event.data))
      if (!data.id)
        return
      const pending = this.pending.get(data.id)
      if (!pending)
        return
      this.pending.delete(data.id)
      if (data.error)
        pending.reject(new Error(data.error.message || JSON.stringify(data.error)))
      else
        pending.resolve(data.result || {})
    })
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true })
      this.ws.addEventListener('error', reject, { once: true })
    })
  }

  call(method, params = {}, timeoutMs = 15000) {
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(`CDP timeout: ${method}`))
      }, timeoutMs)
      this.pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer)
          resolve(value)
        },
        reject: (err) => {
          clearTimeout(timer)
          reject(err)
        },
      })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  async eval(expression) {
    const result = await this.call('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })
    if (result.exceptionDetails)
      fail(result.exceptionDetails.text || 'Runtime.evaluate failed')
    return result.result?.value
  }

  close() {
    this.ws?.close()
  }
}

async function editorReachable(url) {
  try {
    const res = await fetch(url, { redirect: 'follow' })
    return res.ok
  }
  catch {
    return false
  }
}

async function setViewport(cdp, width, height, mobile = false) {
  await cdp.call('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
  })
  await sleep(250)
}

async function openEditor(cdp, url) {
  await cdp.call('Page.navigate', { url })
  const start = Date.now()
  while (Date.now() - start < 10000) {
    const ready = await cdp.eval('Boolean(document.querySelector("textarea") && document.querySelector(".zen-page-tabs"))')
    if (ready)
      return
    await sleep(100)
  }
  fail(`Editor did not render at ${url}`)
}

async function resetEditor(cdp, url, { toolbar = true } = {}) {
  await openEditor(cdp, url)
  await cdp.eval(`
    localStorage.setItem('pali-zen:zenEditorCharToolbar', ${toolbar ? 'true' : 'false'});
    localStorage.setItem('pali-zen:zenEditorSaveDraft', 'false');
  `)
  await openEditor(cdp, url)
  await cdp.eval(`
    (() => {
      const ta = document.querySelector('textarea');
      ta.value = ${JSON.stringify(SAMPLE_TEXT)};
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    })()
  `)
  await sleep(200)
}

async function layout(cdp) {
  return cdp.eval(`
    (() => {
      const pageBtn = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Page 1');
      let tabsBar = pageBtn;
      while (tabsBar && !String(tabsBar.className || '').includes('zen-page-tabs'))
        tabsBar = tabsBar.parentElement;
      const tabs = tabsBar.getBoundingClientRect();
      const ta = document.querySelector('textarea');
      const rect = ta.getBoundingClientRect();
      const hit = document.elementFromPoint(Math.min(rect.left + 24, innerWidth - 2), rect.top + 8);
      const tabHit = document.elementFromPoint(
        pageBtn.getBoundingClientRect().left + 8,
        pageBtn.getBoundingClientRect().top + 8,
      );
      const overlay = document.querySelector('.fixed.inset-0.z-50');
      const rail = document.querySelector('[aria-label="Pāli characters"]');
      const widthCtrl = document.querySelector('[title="Editor column width"]');
      const railRect = rail && rail.getBoundingClientRect();
      const widthRect = widthCtrl && widthCtrl.getBoundingClientRect();
      const charButtons = rail ? [...rail.querySelectorAll('button')].filter(b => b.getAttribute('aria-label') !== 'Hide character toolbar') : [];
      const firstChar = charButtons[0] && charButtons[0].getBoundingClientRect();
      const secondChar = charButtons[1] && charButtons[1].getBoundingClientRect();
      const taCenter = (rect.left + rect.right) / 2;
      return {
        inner: [innerWidth, innerHeight],
        pad: getComputedStyle(document.querySelector('main')).paddingTop,
        tabsBottom: tabs.bottom,
        taTop: rect.top,
        taLeft: rect.left,
        taRight: rect.right,
        taCenter,
        taCenterDelta: taCenter - innerWidth / 2,
        gap: rect.top - tabs.bottom,
        hit: hit && hit.tagName,
        tabHit: tabHit && tabHit.textContent.trim(),
        toolbar: Boolean(document.querySelector('[aria-label="Hide character toolbar"]')),
        overlay: Boolean(overlay),
        overlayOpacity: overlay ? getComputedStyle(overlay).opacity : null,
        text: ta.value,
        railRight: railRect ? Math.round(innerWidth - railRect.right) : null,
        railLeft: railRect && railRect.left,
        railWidth: railRect && railRect.width,
        railScrollable: rail ? getComputedStyle(rail.querySelector('.overflow-y-auto') || rail).overflowY : null,
        charsStacked: Boolean(firstChar && secondChar && secondChar.top >= firstChar.bottom - 1 && Math.abs(secondChar.left - firstChar.left) < 4),
        widthLeftOfRail: Boolean(widthRect && railRect && widthRect.right <= railRect.left + 1),
      };
    })()
  `)
}

async function waitUntil(cdp, expression, timeoutMs, label) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const value = await cdp.eval(expression)
    if (value)
      return value
    await sleep(100)
  }
  fail(`Timed out waiting for ${label}`)
}

function assert(condition, message) {
  if (!condition)
    fail(message)
}

async function runChecks(cdp, url) {
  const results = []

  async function check(name, fn) {
    await fn()
    results.push(name)
    console.log(`ok  ${name}`)
  }

  await check('desktop writing area stays clickable after closing the character toolbar', async () => {
    await setViewport(cdp, 1280, 860, false)
    await resetEditor(cdp, url, { toolbar: true })
    await cdp.eval('document.querySelector(\'[aria-label="Hide character toolbar"]\').click()')
    await sleep(300)
    const state = await layout(cdp)
    assert(!state.toolbar, 'character toolbar should be closed')
    assert(state.gap >= -0.5, `textarea is under the page tabs (gap ${state.gap})`)
    assert(state.hit === 'TEXTAREA', `first line hit ${state.hit}, expected TEXTAREA`)
    assert(state.tabHit === 'Page 1', `page tab hit ${state.tabHit}`)
    assert(state.text === SAMPLE_TEXT, 'sample text missing')
  })

  await check('desktop writing area stays clickable with the character toolbar open', async () => {
    await setViewport(cdp, 1280, 860, false)
    await resetEditor(cdp, url, { toolbar: true })
    const state = await layout(cdp)
    assert(state.toolbar, 'character toolbar should be open')
    assert(state.hit === 'TEXTAREA', `first line hit ${state.hit}, expected TEXTAREA`)
    assert(state.railRight === 0, `character rail right inset ${state.railRight}, expected 0`)
    assert(state.charsStacked, 'character buttons should form a vertical column')
    assert(state.widthLeftOfRail, 'width control should sit left of the character rail')
    assert(state.railScrollable === 'auto' || state.railScrollable === 'scroll', `rail overflowY ${state.railScrollable}`)
    assert(Math.abs(state.taCenterDelta) <= 2, `writing area center is off by ${state.taCenterDelta}px with the character toolbar open`)
    assert(state.taRight <= state.railLeft + 1, `writing area overlaps the character rail (${state.taRight} > ${state.railLeft})`)
  })

  await check('desktop writing area stays viewport-centered after closing the character toolbar', async () => {
    await setViewport(cdp, 1280, 860, false)
    await resetEditor(cdp, url, { toolbar: true })
    await cdp.eval('document.querySelector(\'[aria-label="Hide character toolbar"]\').click()')
    await sleep(400)
    const state = await layout(cdp)
    assert(!state.toolbar, 'character toolbar should be closed')
    assert(Math.abs(state.taCenterDelta) <= 2, `writing area center is off by ${state.taCenterDelta}px after closing the character toolbar`)
  })

  await check('mobile writing area stays clickable after closing the character toolbar', async () => {
    await setViewport(cdp, 390, 800, true)
    await resetEditor(cdp, url, { toolbar: true })
    await cdp.eval('document.querySelector(\'[aria-label="Hide character toolbar"]\').click()')
    await sleep(300)
    const state = await layout(cdp)
    assert(state.pad === '16px', `mobile padding is ${state.pad}, expected 16px`)
    assert(state.hit === 'TEXTAREA', `first line hit ${state.hit}, expected TEXTAREA`)
  })

  await check('resizing from desktop to mobile restores the mobile editor offset', async () => {
    await setViewport(cdp, 1280, 860, false)
    await resetEditor(cdp, url, { toolbar: false })
    await setViewport(cdp, 390, 800, true)
    await waitUntil(
      cdp,
      'getComputedStyle(document.querySelector("main")).paddingTop === "16px"',
      2000,
      'mobile padding after resize',
    )
    const state = await layout(cdp)
    assert(state.pad === '16px', `padding after resize is ${state.pad}, expected 16px`)
    assert(state.hit === 'TEXTAREA', `first line hit ${state.hit}, expected TEXTAREA`)
  })

  await check('closing the keyboard guide leaves the writing area clickable', async () => {
    await setViewport(cdp, 390, 800, true)
    await resetEditor(cdp, url, { toolbar: false })
    await cdp.eval('document.querySelector(\'[aria-label="Keyboard Shortcuts"]\').click()')
    await waitUntil(
      cdp,
      `(() => {
        const overlay = document.querySelector('.fixed.inset-0.z-50');
        return overlay && Number(getComputedStyle(overlay).opacity) > 0.9;
      })()`,
      4000,
      'keyboard guide to finish opening',
    )
    await cdp.eval(`
      (() => {
        const btn = [...document.querySelectorAll('button')].find(b => (b.textContent || '').includes("I've"));
        if (btn) btn.click();
      })()
    `)
    await waitUntil(
      cdp,
      '!document.querySelector(".fixed.inset-0.z-50")',
      4000,
      'keyboard guide to close',
    )
    const state = await layout(cdp)
    assert(!state.overlay, 'keyboard guide overlay is still present')
    assert(state.hit === 'TEXTAREA', `first line hit ${state.hit}, expected TEXTAREA`)
  })

  await check('pinned helper stays below the page tabs', async () => {
    await setViewport(cdp, 1280, 860, false)
    await resetEditor(cdp, url, { toolbar: false })
    await cdp.eval('document.querySelector(\'[aria-label="Keyboard Shortcuts"]\').click()')
    await sleep(300)
    const state = await cdp.eval(`
      (() => {
        const aside = [...document.querySelectorAll('aside')].find(el => el.textContent.includes('Quick Reference'));
        const main = document.querySelector('main');
        const tabs = document.querySelector('.zen-page-tabs');
        const heading = [...document.querySelectorAll('h2')].find(el => el.textContent.includes('Quick Reference'));
        const tabsBottom = tabs ? tabs.getBoundingClientRect().bottom : 0;
        const headingTop = heading ? heading.getBoundingClientRect().top : 0;
        return {
          asidePad: aside && getComputedStyle(aside).paddingTop,
          mainPad: getComputedStyle(main).paddingTop,
          pinned: Boolean(aside),
          headingGap: headingTop - tabsBottom,
        };
      })()
    `)
    assert(state.pinned, 'pinned helper did not open')
    assert(parseFloat(state.asidePad) >= parseFloat(state.mainPad), `sidebar pad ${state.asidePad} is above main pad ${state.mainPad}`)
    assert(state.headingGap >= 12, `Quick Reference is ${state.headingGap}px from the tab bar, expected at least 12px`)
    await cdp.eval('document.querySelector(\'[aria-label="Keyboard Shortcuts"]\').click()')
  })

  await check('clicking Quick Insert inserts a character into the writing area', async () => {
    await setViewport(cdp, 1280, 860, false)
    await resetEditor(cdp, url, { toolbar: false })
    await cdp.eval('document.querySelector(\'[aria-label="Keyboard Shortcuts"]\').click()')
    await sleep(300)
    await cdp.eval(`
      (() => {
        const btn = document.querySelector('.pk-quick-char[data-char="ā"]');
        btn.click();
      })()
    `)
    await sleep(100)
    const value = await cdp.eval('document.querySelector("textarea").value')
    assert(value.includes('ā'), `expected Quick Insert ā, got ${JSON.stringify(value)}`)
    await cdp.eval('document.querySelector(\'[aria-label="Keyboard Shortcuts"]\').click()')
  })

  await check('clicking a rail character inserts it into the writing area', async () => {
    await setViewport(cdp, 1280, 860, false)
    await resetEditor(cdp, url, { toolbar: true })
    await cdp.eval(`
      (() => {
        const rail = document.querySelector('[aria-label="Pāli characters"]');
        const btn = [...rail.querySelectorAll('button')].find(b => b.textContent.trim() === 'ā');
        btn.click();
      })()
    `)
    await sleep(100)
    const value = await cdp.eval('document.querySelector("textarea").value')
    assert(value.includes('ā'), `expected inserted ā, got ${JSON.stringify(value)}`)
  })

  await check('mobile character rail stays a right-side vertical column', async () => {
    await setViewport(cdp, 390, 800, true)
    await resetEditor(cdp, url, { toolbar: true })
    const state = await layout(cdp)
    assert(state.toolbar, 'character toolbar should be open')
    assert(state.railRight === 0, `mobile rail right inset ${state.railRight}, expected 0`)
    assert(state.charsStacked, 'mobile character buttons should form a vertical column')
    assert(state.widthLeftOfRail, 'mobile width control should sit left of the character rail')
    assert(state.hit === 'TEXTAREA', `first line hit ${state.hit}, expected TEXTAREA`)
    const hideHit = await cdp.eval(`
      (() => {
        const hide = document.querySelector('[aria-label="Hide character toolbar"]');
        const r = hide.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return hit && (hit.closest('[aria-label="Hide character toolbar"]') ? 'hide' : (hit.getAttribute('aria-label') || hit.tagName));
      })()
    `)
    assert(hideHit === 'hide', `mobile hide button hit ${hideHit}, expected hide`)
  })

  return results
}

async function main() {
  if (!await editorReachable(EDITOR_URL))
    fail(`Editor is not reachable at ${EDITOR_URL}. Start it with bun run dev:editor, or set EDITOR_URL.`)

  const chrome = findChrome()
  const port = await freePort()
  const userData = mkdtempSync(join(tmpdir(), 'pali-zen-editor-'))
  const child = spawn(chrome, [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userData}`,
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    'about:blank',
  ], { stdio: 'ignore' })

  let cdp
  try {
    const version = await waitForJson(`http://127.0.0.1:${port}/json/version`)
    const pages = await waitForJson(`http://127.0.0.1:${port}/json/list`)
    const page = pages.find(item => item.type === 'page') || pages[0]
    if (!page?.webSocketDebuggerUrl)
      fail(`Chrome did not expose a page target (${version.Browser || 'unknown browser'})`)

    cdp = new CDP(page.webSocketDebuggerUrl)
    await cdp.connect()
    await cdp.call('Runtime.enable')
    await cdp.call('Page.enable')

    console.log(`browser  ${chrome}`)
    console.log(`editor   ${EDITOR_URL}`)
    const results = await runChecks(cdp, EDITOR_URL)
    console.log(`\n${results.length} checks passed`)
  }
  finally {
    cdp?.close()
    child.kill('SIGTERM')
    await sleep(200)
    rmSync(userData, { recursive: true, force: true })
  }
}

main().catch((err) => {
  console.error(`not ok  ${err.message || err}`)
  process.exitCode = 1
})
