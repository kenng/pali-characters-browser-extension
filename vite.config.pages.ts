import { createHash } from 'crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'fs'
import { join, relative } from 'path'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import WindiCSS from 'vite-plugin-windicss'
import windiConfig from './windi.config'
import { r } from './scripts/utils'
import { sharedConfig } from './vite.config'

/** GitHub Pages project site: kenng.github.io/pali-characters-browser-extension/ */
const GH_PAGES_BASE = '/pali-characters-browser-extension/'
const PAGES_OUT_DIR = r('dist-pages')
const SKIP_PRECACHE = new Set(['sw.js', '.DS_Store', '.nojekyll'])

function listPrecacheFiles(dir: string, root = dir): string[] {
  const files: string[] = []
  for (const name of readdirSync(dir)) {
    if (SKIP_PRECACHE.has(name) || name.startsWith('.') || name.endsWith('.map'))
      continue
    const full = join(dir, name)
    if (statSync(full).isDirectory())
      files.push(...listPrecacheFiles(full, root))
    else
      files.push(`./${relative(root, full).replace(/\\/g, '/')}`)
  }
  return files.sort()
}

/** Write hashed JS/CSS and static files into the Pages service worker precache list. */
function injectZenPwaPrecache(): Plugin {
  return {
    name: 'inject-zen-pwa-precache',
    apply: 'build',
    closeBundle() {
      const files = listPrecacheFiles(PAGES_OUT_DIR)
      if (!files.includes('./index.html'))
        throw new Error('Zen Editor Pages build is missing index.html for PWA precache')

      const hash = createHash('sha256')
      for (const file of files) {
        hash.update(file)
        hash.update(readFileSync(join(PAGES_OUT_DIR, file.slice(2))))
      }

      const swPath = join(PAGES_OUT_DIR, 'sw.js')
      const sw = readFileSync(swPath, 'utf8')
      if (!sw.includes('__PRECACHE__') || !sw.includes('__CACHE_VERSION__'))
        throw new Error('Zen Editor sw.js is missing PWA precache placeholders')

      writeFileSync(
        swPath,
        sw
          .replace('__CACHE_VERSION__', hash.digest('hex').slice(0, 10))
          .replace('__PRECACHE__', JSON.stringify(files, null, 2)),
      )
    },
  }
}

export default defineConfig({
  ...sharedConfig,
  root: r('src/editor'),
  base: GH_PAGES_BASE,
  build: {
    outDir: PAGES_OUT_DIR,
    emptyOutDir: true,
    sourcemap: false,
    terserOptions: {
      mangle: false,
    },
    rollupOptions: {
      input: r('src/editor/index.html'),
    },
  },
  plugins: [
    ...sharedConfig.plugins!,
    WindiCSS({
      config: windiConfig,
    }),
    injectZenPwaPrecache(),
  ],
})
