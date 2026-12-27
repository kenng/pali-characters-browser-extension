/** Directory URL of the current page, with a trailing slash. */
function appBasePath() {
  const path = location.pathname
  if (path.endsWith('/'))
    return path
  if (/\.html?$/i.test(path))
    return path.slice(0, path.lastIndexOf('/') + 1)
  return `${path}/`
}

/**
 * Register the Zen Editor service worker on the public web app.
 * Extension pages use chrome-extension:// and are skipped.
 */
export function registerZenPwa() {
  if (!('serviceWorker' in navigator))
    return

  const { protocol, hostname } = location
  const local = hostname === 'localhost' || hostname === '127.0.0.1'
  if (protocol !== 'https:' && !(protocol === 'http:' && local))
    return

  const base = appBasePath()
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${base}sw.js`, {
      scope: base,
      updateViaCache: 'none',
    }).catch(() => {
      // Dev server has no sw.js; the production Pages build registers it.
    })
  })
}
