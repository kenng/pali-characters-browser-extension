import { execSync } from 'child_process'
import fs from 'fs-extra'
import { envValue, upsertDotEnv } from './cws-env'
import { r, log } from './utils'

const DEFAULT_EXTENSION_ID = 'higofjfhamkohgeohjdoblglbfdjejpk'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const API_HOST = 'https://chromewebstore.googleapis.com'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EXTENSION_ID_RE = /^[a-p]{32}$/

function readConfig() {
  return {
    publisherId: envValue('CWS_PUBLISHER_ID'),
    extensionId: envValue('CWS_EXTENSION_ID') || DEFAULT_EXTENSION_ID,
    clientId: envValue('CWS_CLIENT_ID'),
    clientSecret: envValue('CWS_CLIENT_SECRET'),
    refreshToken: envValue('CWS_REFRESH_TOKEN'),
    accessToken: envValue('CWS_ACCESS_TOKEN'),
  }
}

function requireConfig(config: ReturnType<typeof readConfig>) {
  const missing: string[] = []
  if (!config.publisherId)
    missing.push('CWS_PUBLISHER_ID')

  const canRefresh = Boolean(config.clientId && config.clientSecret && config.refreshToken)
  if (!canRefresh && !config.accessToken) {
    if (!config.clientId)
      missing.push('CWS_CLIENT_ID')
    if (!config.clientSecret)
      missing.push('CWS_CLIENT_SECRET')
    if (!config.refreshToken)
      missing.push('CWS_ACCESS_TOKEN or CWS_REFRESH_TOKEN')
  }

  if (missing.length)
    throw new Error(`Missing ${missing.join(', ')} in .env or the environment`)

  if (!UUID_RE.test(config.publisherId)) {
    throw new Error(
      'CWS_PUBLISHER_ID must be the publisher UUID from Chrome Web Store Developer Dashboard → Publisher → Settings. '
      + 'The 32-character extension ID belongs in CWS_EXTENSION_ID.',
    )
  }

  if (!EXTENSION_ID_RE.test(config.extensionId))
    throw new Error('CWS_EXTENSION_ID must be the 32-character Chrome extension ID')
}

async function readJson(res: Response) {
  const text = await res.text()
  if (!text)
    return {}
  try {
    return JSON.parse(text)
  }
  catch {
    return { raw: text }
  }
}

function apiError(action: string, res: Response, body: unknown) {
  return new Error(`${action} failed (${res.status}): ${JSON.stringify(body)}`)
}

async function refreshAccessToken(config: ReturnType<typeof readConfig>) {
  const body = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    refresh_token: config.refreshToken,
    grant_type: 'refresh_token',
  })

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  const json = await readJson(res) as { access_token?: string }
  if (!res.ok || !json.access_token)
    throw apiError('Token refresh', res, json)

  upsertDotEnv({ CWS_ACCESS_TOKEN: json.access_token })
  return json.access_token
}

async function getAccessToken(config: ReturnType<typeof readConfig>) {
  // Stored access tokens expire in about an hour; prefer a refresh when we can.
  if (config.refreshToken && config.clientId && config.clientSecret)
    return refreshAccessToken(config)

  if (config.accessToken)
    return config.accessToken

  throw new Error('Missing CWS_ACCESS_TOKEN or CWS_REFRESH_TOKEN in .env or the environment')
}

function itemPath(config: ReturnType<typeof readConfig>) {
  return `publishers/${config.publisherId}/items/${config.extensionId}`
}

async function fetchStatus(token: string, config: ReturnType<typeof readConfig>) {
  const res = await fetch(`${API_HOST}/v2/${itemPath(config)}:fetchStatus`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const json = await readJson(res)
  if (!res.ok)
    throw apiError('fetchStatus', res, json)
  return json as {
    lastAsyncUploadState?: string
    publishedItemRevisionStatus?: { state?: string, distributionChannels?: Array<{ crxVersion?: string }> }
    submittedItemRevisionStatus?: { state?: string, distributionChannels?: Array<{ crxVersion?: string }> }
  }
}

async function waitForUpload(token: string, config: ReturnType<typeof readConfig>, uploadState?: string) {
  if (uploadState && uploadState !== 'IN_PROGRESS')
    return uploadState

  for (let i = 0; i < 30; i++) {
    await new Promise(resolve => setTimeout(resolve, 2000))
    const status = await fetchStatus(token, config)
    const state = status.lastAsyncUploadState
    log('CWS', `upload state: ${state || 'unknown'}`)
    if (state && state !== 'IN_PROGRESS')
      return state
  }

  throw new Error('Timed out waiting for Chrome Web Store upload to finish')
}

function buildZip() {
  log('CWS', 'building production package')
  execSync('bun run build', { cwd: r('.'), stdio: 'inherit' })
  execSync('bun run zip', { cwd: r('.'), stdio: 'inherit' })

  const zipPath = r('extension.zip')
  if (!fs.existsSync(zipPath))
    throw new Error('extension.zip was not created')
  return zipPath
}

async function uploadZip(token: string, config: ReturnType<typeof readConfig>, zipPath: string) {
  const zip = await fs.readFile(zipPath)
  const res = await fetch(`${API_HOST}/upload/v2/${itemPath(config)}:upload`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/zip',
    },
    body: zip,
  })
  const json = await readJson(res) as { uploadState?: string, crxVersion?: string }
  if (!res.ok)
    throw apiError('upload', res, json)
  log('CWS', `upload accepted${json.crxVersion ? ` for ${json.crxVersion}` : ''}: ${json.uploadState || 'unknown'}`)
  return json
}

async function publishItem(token: string, config: ReturnType<typeof readConfig>) {
  const res = await fetch(`${API_HOST}/v2/${itemPath(config)}:publish`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      publishType: 'DEFAULT_PUBLISH',
      skipReview: false,
      blockOnWarnings: false,
    }),
  })
  const json = await readJson(res)
  if (!res.ok)
    throw apiError('publish', res, json)
  return json as { state?: string }
}

function printStatus(status: Awaited<ReturnType<typeof fetchStatus>>) {
  const published = status.publishedItemRevisionStatus
  const submitted = status.submittedItemRevisionStatus
  log('CWS', `published: ${published?.state || 'n/a'} ${published?.distributionChannels?.[0]?.crxVersion || ''}`.trim())
  if (submitted)
    log('CWS', `submitted: ${submitted.state || 'n/a'} ${submitted.distributionChannels?.[0]?.crxVersion || ''}`.trim())
}

async function main() {
  const args = new Set(process.argv.slice(2))
  const statusOnly = args.has('--status')
  const skipBuild = args.has('--skip-build')
  const uploadOnly = args.has('--upload-only')

  const config = readConfig()
  requireConfig(config)

  const token = await getAccessToken(config)
  log('CWS', `authenticated for item ${config.extensionId}`)

  if (statusOnly) {
    printStatus(await fetchStatus(token, config))
    return
  }

  const zipPath = skipBuild ? r('extension.zip') : buildZip()
  if (!fs.existsSync(zipPath))
    throw new Error('Missing extension.zip. Run without --skip-build, or create the zip first.')

  const upload = await uploadZip(token, config, zipPath)
  const uploadState = await waitForUpload(token, config, upload.uploadState)
  if (uploadState !== 'SUCCEEDED' && uploadState !== 'SUCCESS')
    throw new Error(`Upload did not succeed: ${uploadState}`)

  if (uploadOnly) {
    printStatus(await fetchStatus(token, config))
    return
  }

  const published = await publishItem(token, config)
  log('CWS', `submitted for review: ${published.state || 'unknown'}`)
  printStatus(await fetchStatus(token, config))
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
