import { NextRequest, NextResponse } from 'next/server'
import { verifySlackSignature, postMessage, uploadExternalFile } from '@/lib/slack'
import { prisma } from '@/lib/db'
import { startTranscription, pollAndIngestTranscript } from '@/lib/assemblyai'
import { generateSRT, generateVTT } from '@/lib/exports'

function parseForm(body: string) {
  const params = new URLSearchParams(body)
  const obj: Record<string, string> = {}
  params.forEach((v, k) => (obj[k] = v))
  return obj
}

export async function POST(req: NextRequest) {
  const raw = await req.text()
  const timestamp = req.headers.get('x-slack-request-timestamp') || ''
  const signature = req.headers.get('x-slack-signature')
  const ok = await verifySlackSignature({ body: raw, timestamp, signature })
  if (!ok) return new NextResponse('invalid signature', { status: 401 })

  const form = parseForm(raw)
  const channel_id = form['channel_id']
  const user_id = form['user_id']
  const text = (form['text'] || '').trim()

  if (!text) {
    return new NextResponse('Usage: /fernscribe <audio_or_video_url>', { status: 200 })
  }

  // Ack quickly
  const ack = new NextResponse(`Starting transcription for: ${text}\nI will post results here when ready.`, {
    status: 200,
    headers: { 'Content-Type': 'text/plain' },
  })

  ;(async () => {
    try {
      const filename = text.split('/').pop() || 'audio'
      const file = await prisma.file.create({ data: { sourceUrl: text, filename } })
      const job = await prisma.job.create({ data: { fileId: file.id, status: 'PENDING' } })
      const transcript = await prisma.transcript.create({ data: { fileId: file.id } })

      await postMessage({ channel: channel_id, text: `<@${user_id}> started job ${job.id}…` })

      const providerId = await startTranscription({ fileId: file.id, sourceUrl: text })
      await pollAndIngestTranscript(job.id)

      const [srt, vtt] = await Promise.all([generateSRT(transcript.id), generateVTT(transcript.id)])
      const srtBytes = new TextEncoder().encode(srt)
      const vttBytes = new TextEncoder().encode(vtt)

      await uploadExternalFile({ filename: filename.replace(/\.[^.]+$/, '') + '.srt', mimeType: 'application/x-subrip', content: srtBytes, channel: channel_id })
      await uploadExternalFile({ filename: filename.replace(/\.[^.]+$/, '') + '.vtt', mimeType: 'text/vtt', content: vttBytes, channel: channel_id })

      await postMessage({ channel: channel_id, text: `Transcript ready: https://app.fernscribe.com/transcripts/${transcript.id}` })
      await prisma.job.update({ where: { id: job.id }, data: { status: 'COMPLETED' } })
    } catch (e: any) {
      try {
        await postMessage({ channel: form['channel_id'], text: `Sorry, transcription failed: ${e.message || 'unknown error'}` })
      } catch {}
    }
  })()

  return ack
}