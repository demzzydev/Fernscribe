import { describe, it, expect, vi } from 'vitest'

vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
  if (String(url).includes('fields=name,mimeType,size')) {
    return {
      ok: true,
      json: async () => ({ name: 'sample.mp4', mimeType: 'video/mp4', size: '1234' }),
    } as any
  }
  if (String(url).includes('alt=media')) {
    return {
      ok: true,
      arrayBuffer: async () => new TextEncoder().encode('bytes').buffer,
    } as any
  }
  return { ok: false, text: async () => 'bad' } as any
}))

vi.mock('@vercel/blob', () => ({
  put: vi.fn(async (_name: string, _bytes: Uint8Array, _opts: any) => ({ url: 'https://blob/vercel/sample.mp4' })),
}))

import { downloadFromDriveToBlob } from '@/lib/drive'

describe('downloadFromDriveToBlob', () => {
  it('downloads meta and content and uploads to blob', async () => {
    const res = await downloadFromDriveToBlob({ fileId: 'abc', accessToken: 'token' })
    expect(res.blobUrl).toContain('https://blob/vercel/')
    expect(res.filename).toBe('sample.mp4')
    expect(res.mimeType).toBe('video/mp4')
    expect(res.sizeBytes).toBe(1234)
  })
})