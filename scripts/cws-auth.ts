import { execSync } from 'child_process'
import { randomBytes } from 'crypto'
import http from 'http'
import { URL } from 'url'
import { envValue, upsertDotEnv } from './cws-env'
import { log } from './utils'

const PORT = 8765
const REDIRECT_URI = `http://127.0.0.1:${PORT}/oauth2callback`
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const SCOPE = 'https://www.googleapis.com/auth/chromewebstore'

function requireClient() {
  const clientId = envValue('CWS_CLIENT_ID')
  const clientSecret = envValue('CWS_CLIENT_SECRET')
  if (!clientId || !clientSecret)
    throw new Error('Missing CWS_CLIENT_ID or CWS_CLIENT_SECRET in .env')
  return { clientId, clientSecret }
}

async function exchangeCode(clientId: string, clientSecret: string, code: string) {
  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: REDIRECT_URI,
    grant_type: 'authorization_code',
  })
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  const json = await res.json() as {
    access_token?: string
    refresh_token?: string
    error?: string
    error_description?: string
  }
  if (!res.ok || !json.access_token)
    throw new Error(`Token exchange failed: ${json.error || res.status} ${json.error_description || ''}`.trim())
  return json
}

function openBrowser(url: string) {
  try {
    execSync(`open ${JSON.stringify(url)}`, { stdio: 'ignore' })
  }
  catch {
    log('CWS', 'Open this URL in your browser:')
    console.log(url)
  }
}

async function main() {
  const { clientId, clientSecret } = requireClient()
  const state = randomBytes(16).toString('hex')

  const authUrl = `${AUTH_URL}?${new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    state,
  })}`

  log('CWS', `Add this redirect URI to the OAuth client if Google asks: ${REDIRECT_URI}`)
  log('CWS', 'Waiting for Google sign-in in the browser...')

  const tokens = await new Promise<{ access_token: string, refresh_token?: string }>((resolve, reject) => {
    let settled = false
    const finish = (error?: unknown, value?: { access_token: string, refresh_token?: string }) => {
      if (settled)
        return
      settled = true
      clearTimeout(timer)
      server.close()
      if (error)
        reject(error)
      else
        resolve(value!)
    }

    const server = http.createServer(async (req, res) => {
      try {
        const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`)
        if (url.pathname !== '/oauth2callback') {
          res.writeHead(404)
          res.end('Not found')
          return
        }

        const error = url.searchParams.get('error')
        if (error)
          throw new Error(`Google OAuth error: ${error}`)
        if (url.searchParams.get('state') !== state)
          throw new Error('OAuth state mismatch')

        const code = url.searchParams.get('code')
        if (!code)
          throw new Error('Missing authorization code')

        const exchanged = await exchangeCode(clientId, clientSecret, code)
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end('<p>Chrome Web Store auth complete. You can close this tab.</p>')
        finish(undefined, {
          access_token: exchanged.access_token!,
          refresh_token: exchanged.refresh_token,
        })
      }
      catch (error) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end(error instanceof Error ? error.message : 'OAuth failed')
        finish(error)
      }
    })

    const timer = setTimeout(() => {
      finish(new Error('Timed out waiting for Google sign-in'))
    }, 5 * 60 * 1000)

    server.listen(PORT, '127.0.0.1', () => openBrowser(authUrl))
    server.on('error', error => finish(error))
  })

  const updates: Record<string, string> = {
    CWS_ACCESS_TOKEN: tokens.access_token,
  }
  if (tokens.refresh_token)
    updates.CWS_REFRESH_TOKEN = tokens.refresh_token

  upsertDotEnv(updates)
  log('CWS', 'Saved CWS_ACCESS_TOKEN to .env')
  if (tokens.refresh_token)
    log('CWS', 'Saved CWS_REFRESH_TOKEN to .env')
  else
    log('CWS', 'Google did not return a refresh token; access token is enough for this publish')
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
