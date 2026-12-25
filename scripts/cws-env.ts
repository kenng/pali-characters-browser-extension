import fs from 'fs-extra'
import { r } from './utils'

export interface EnvMap {
  [key: string]: string
}

export function loadDotEnv(filePath = r('.env')): EnvMap {
  if (!fs.existsSync(filePath))
    return {}

  const env: EnvMap = {}
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#'))
      continue

    const eq = line.indexOf('=')
    if (eq === -1)
      continue

    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith('\'') && value.endsWith('\'')))
      value = value.slice(1, -1)
    env[key] = value
  }
  return env
}

export function envValue(key: string, fileEnv = loadDotEnv()) {
  return (process.env[key] || fileEnv[key] || '').trim()
}

export function upsertDotEnv(updates: EnvMap, filePath = r('.env')) {
  const existing = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : ''
  const seen = new Set<string>()
  const lines = existing.split(/\r?\n/).map((rawLine) => {
    const trimmed = rawLine.trim()
    if (!trimmed || trimmed.startsWith('#'))
      return rawLine

    const eq = trimmed.indexOf('=')
    const key = (eq === -1 ? trimmed : trimmed.slice(0, eq)).trim()
    if (!(key in updates))
      return rawLine

    seen.add(key)
    return `${key}=${updates[key]}`
  })

  for (const [key, value] of Object.entries(updates)) {
    if (!seen.has(key))
      lines.push(`${key}=${value}`)
  }

  const next = `${lines.join('\n').replace(/\n+$/, '')}\n`
  fs.writeFileSync(filePath, next, { mode: 0o600 })
}
