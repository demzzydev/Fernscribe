import { createHmac, timingSafeEqual } from 'node:crypto'

export type SlackSlashCommand = {
  token: string
  team_id: string
  team_domain: string
  channel_id: string
  channel_name: string
  user_id: string
  user_name: string
  command: string
  text: string
  response_url: string
  trigger_id: string
}

function getSigningSecret() {
  return process.env.SLACK_SIGNING_SECRET || ''
}

function hmacSHA256Hex(key: string, message: string) {
  return createHmac('sha256', key).update(message).digest('hex')
}

export async function verifySlackSignature({
  body,
  timestamp,
  signature,
}: {
  body: string
  timestamp: string
  signature: string | null
}) {
  if (!signature) return false
  const secret = getSigningSecret()
  if (!secret) return false
  const fiveMinutesAgo = Math.floor(Date.now() / 1000) - 60 * 5
  const ts = Number(timestamp || '0')
  if (!ts || ts < fiveMinutesAgo) return false
  const base = `v0:${timestamp}:${body}`
  const digest = hmacSHA256Hex(secret, base)
  const expected = `v0=${digest}`
  const a = Buffer.from(expected)
  const b = Buffer.from(signature)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

async function slackFetch(path: string, init: RequestInit & { token?: string }) {
  const token = init.token || process.env.SLACK_BOT_TOKEN || ''
  const res = await fetch(`https://slack.com/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
  })
  const json = await res.json()
  if (!json.ok) {
    throw new Error(`Slack API error: ${json.error || 'unknown_error'}`)
  }
  return json
}

export async function postMessage(params: {
  channel: string
  text?: string
  thread_ts?: string
}) {
  return slackFetch('/chat.postMessage', { method: 'POST', body: JSON.stringify(params) })
}

export type ExternalUploadSpec = {
  filename: string
  mimeType: string
  content: Uint8Array
  channel: string
  title?: string
}

export async function uploadExternalFile({ filename, mimeType, content, channel, title }: ExternalUploadSpec) {
  const getUrl = await slackFetch('/files.getUploadURLExternal', {
    method: 'POST',
    body: JSON.stringify({ filename, length: content.byteLength }),
  })
  const uploadUrl = getUrl.upload_url as string
  const ab = content.buffer.slice(content.byteOffset, content.byteOffset + content.byteLength) as ArrayBuffer
  const blob = new Blob([ab], { type: mimeType })
  await fetch(uploadUrl, { method: 'PUT', body: blob, headers: { 'Content-Type': mimeType } })
  const complete = await slackFetch('/files.completeUploadExternal', {
    method: 'POST',
    body: JSON.stringify({
      files: [{ id: getUrl.file_id, title: title || filename }],
      channel_id: channel,
    }),
  })
  return complete
}