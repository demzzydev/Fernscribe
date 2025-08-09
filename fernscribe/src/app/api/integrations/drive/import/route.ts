import { NextRequest, NextResponse } from 'next/server'
import { downloadFromDriveToBlob } from '@/lib/drive'
import { prisma } from '@/lib/db'
import { startTranscription, pollAndIngestTranscript } from '@/lib/assemblyai'

export async function POST(req: NextRequest) {
  const { fileId, accessToken } = await req.json().catch(() => ({}))
  if (!fileId || !accessToken) return NextResponse.json({ error: 'fileId and accessToken required' }, { status: 400 })

  const imported = await downloadFromDriveToBlob({ fileId, accessToken })
  const file = await prisma.file.create({
    data: { sourceUrl: imported.blobUrl, filename: imported.filename, sizeBytes: imported.sizeBytes },
  })
  const job = await prisma.job.create({ data: { fileId: file.id, status: 'PENDING' } })
  const transcript = await prisma.transcript.create({ data: { fileId: file.id } })

  ;(async () => {
    try {
      await startTranscription({ fileId: file.id, sourceUrl: imported.blobUrl })
      await pollAndIngestTranscript(job.id)
    } catch (e: any) {
      await prisma.job.update({ where: { id: job.id }, data: { status: 'FAILED', error: e.message || 'import failed' } })
    }
  })()

  return NextResponse.json({ jobId: job.id, transcriptId: transcript.id })
}