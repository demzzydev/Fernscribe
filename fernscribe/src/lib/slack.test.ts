import { describe, it, expect } from 'vitest'
import { verifySlackSignature } from '@/lib/slack'

const SECRET = 'test_secret'

// @ts-ignore
process.env.SLACK_SIGNING_SECRET = SECRET

function sign(base: string) {
  const encoder = new TextEncoder()
  const algo = { name: 'HMAC', hash: 'SHA-256' } as HmacImportParams
  return crypto.subtle
    .importKey('raw', encoder.encode(SECRET), algo, false, ['sign'])
    .then((key) => crypto.subtle.sign(algo, key, encoder.encode(base)))
    .then((sig) => 'v0=' + Buffer.from(sig).toString('hex'))
}

describe('verifySlackSignature', () => {
  it('verifies a valid signature', async () => {
    const ts = String(Math.floor(Date.now() / 1000))
    const body = 'token=x&team_id=T123&text=hello'
    const base = `v0:${ts}:${body}`
    const sig = await sign(base)
    const ok = await verifySlackSignature({ body, timestamp: ts, signature: sig })
    expect(ok).toBe(true)
  })

  it('rejects invalid signature', async () => {
    const ts = String(Math.floor(Date.now() / 1000))
    const body = 'a=b'
    const ok = await verifySlackSignature({ body, timestamp: ts, signature: 'v0=deadbeef' })
    expect(ok).toBe(false)
  })
})