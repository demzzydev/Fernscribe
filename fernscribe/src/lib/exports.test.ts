import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/lib/db', () => {
  return {
    prisma: {
      transcript: {
        findUnique: vi.fn(async () => ({
          id: 't1',
          publicToken: 'pub123',
          segments: [
            { startMs: 0, endMs: 1500, text: 'Hello' },
            { startMs: 2000, endMs: 3500, text: 'World' },
          ],
          speakers: [],
          cleanRead: null,
        })),
      },
    },
  }
})

import { generateSRT, generateVTT } from '@/lib/exports'

describe('exports', () => {
  it('generates valid SRT with header and timecodes', async () => {
    const srt = await generateSRT('t1')
    expect(srt).toContain('NOTE Open in Fernscribe: https://app.fernscribe.com/transcripts/pub123')
    expect(srt).toContain('00:00:00,000 --> 00:00:01,500')
    expect(srt).toContain('Hello')
  })

  it('generates valid VTT with header and timecodes', async () => {
    const vtt = await generateVTT('t1')
    expect(vtt.startsWith('WEBVTT')).toBe(true)
    expect(vtt).toContain('00:00:00.000 --> 00:00:01.500')
    expect(vtt).toContain('World')
  })
})