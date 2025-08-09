function insertButton() {
  if (document.getElementById('fernscribe-btn')) return
  const btn = document.createElement('button')
  btn.id = 'fernscribe-btn'
  btn.textContent = 'Send to Fernscribe'
  btn.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:10000;padding:8px 12px;background:#0ea5e9;color:#fff;border:none;border-radius:6px;font-weight:600;box-shadow:0 2px 6px rgba(0,0,0,.2);cursor:pointer'
  btn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'SEND_TO_FERNSCRIBE', url: location.href, title: document.title }, (res) => {
      if (res && res.ok) {
        btn.textContent = 'Sent!'
        setTimeout(() => (btn.textContent = 'Send to Fernscribe'), 1500)
      }
    })
  })
  document.body.appendChild(btn)
}

const targetHosts = ['www.youtube.com', 'm.youtube.com']
if (targetHosts.includes(location.hostname)) {
  insertButton()
}