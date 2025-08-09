type DriveFileMeta = { name: string; mimeType: string; size?: string }

export type DriveImportResult = {
  blobUrl: string
  filename: string
  mimeType: string
  sizeBytes?: number
}

async function driveFetch<T = any>(url: string, accessToken: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers || {}),
    },
    cache: 'no-store',
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Drive error ${res.status}: ${text}`)
  }
  if ((init?.method || 'GET') === 'GET' && !url.includes('alt=media')) {
    return (await res.json()) as T
  }
  // for alt=media we return Response
  return res as unknown as T
}

export async function downloadFromDriveToBlob({ fileId, accessToken }: { fileId: string; accessToken: string }): Promise<DriveImportResult> {
  const meta = await driveFetch<DriveFileMeta>(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=name,mimeType,size&supportsAllDrives=true`,
    accessToken,
  )

  const contentRes = await driveFetch<Response>(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    accessToken,
  )
  const arrayBuf = await contentRes.arrayBuffer()
  const bytes = new Uint8Array(arrayBuf)

  const { put } = await import('@vercel/blob')
  const filename = meta.name || `${fileId}.bin`
  const uploaded = await put(filename, bytes, {
    access: 'public',
    contentType: meta.mimeType || 'application/octet-stream',
  })

  return {
    blobUrl: uploaded.url,
    filename,
    mimeType: meta.mimeType || 'application/octet-stream',
    sizeBytes: meta.size ? Number(meta.size) : undefined,
  }
}