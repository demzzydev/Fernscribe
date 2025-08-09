const BASE_URL = (typeof chrome !== 'undefined' && chrome.storage) ? null : null

async function getBaseUrl() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['FERNSCRIBE_BASE_URL'], (result) => {
      resolve(result.FERNSCRIBE_BASE_URL || 'https://app.fernscribe.com')
    })
  })
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'fernscribe-summarize', title: 'Summarize with Fernscribe', contexts: ['selection', 'page'] })
})

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'fernscribe-summarize') return
  const url = info.linkUrl || info.pageUrl
  if (!url) return
  const base = await getBaseUrl()
  try {
    const res = await fetch(`${base}/api/jobs/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourceUrl: url, filename: new URL(url).pathname.split('/').pop() || 'media' })
    })
    const data = await res.json()
    if (data.transcriptId) {
      chrome.tabs.create({ url: `${base}/transcripts/${data.transcriptId}` })
    }
  } catch (e) {
    console.error('Failed to send to Fernscribe', e)
  }
})

chrome.runtime.onMessage.addListener(async (message, _sender, sendResponse) => {
  if (message?.type === 'SEND_TO_FERNSCRIBE') {
    const base = await getBaseUrl()
    try {
      const res = await fetch(`${base}/api/jobs/transcribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceUrl: message.url, filename: message.title || 'media' })
      })
      const data = await res.json()
      if (data.transcriptId) {
        chrome.tabs.create({ url: `${base}/transcripts/${data.transcriptId}` })
      }
      sendResponse({ ok: true })
    } catch (e) {
      sendResponse({ ok: false, error: String(e) })
    }
    return true
  }
})