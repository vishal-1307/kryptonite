/**
 * Offline support: registers the service worker (sw.js) and shows a small status chip.
 *  - "Offline ready" appears briefly once the app is cached on this device.
 *  - "You're offline" stays while the browser has no connection (everything cached keeps working).
 */
const chip = document.getElementById('net-status');
let readyTimer = null;

function show(text, { sticky = false, kind = '' } = {}) {
  if (!chip) return;
  clearTimeout(readyTimer);
  chip.textContent = text;
  chip.dataset.kind = kind;
  chip.hidden = false;
  if (!sticky) readyTimer = setTimeout(syncOnline, 4500);
}
function syncOnline() {
  if (!chip) return;
  if (navigator.onLine === false) { chip.textContent = "You're offline"; chip.dataset.kind = 'offline'; chip.hidden = false; }
  else { chip.hidden = true; chip.textContent = ''; }
}

window.addEventListener('online', syncOnline);
window.addEventListener('offline', syncOnline);
syncOnline();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'offline-ready') {
      try { if (localStorage.getItem('cv-offline-ready') === e.data.version) return; localStorage.setItem('cv-offline-ready', e.data.version); } catch { /* private mode */ }
      if (navigator.onLine !== false) show('Offline ready', { kind: 'ready' });
    }
  });
  const register = () => navigator.serviceWorker.register('sw.js').then((reg) => { reg.update().catch(() => {}); }).catch(() => { /* no offline mode; the site still works online */ });
  if (document.readyState === 'complete') register(); else window.addEventListener('load', register, { once: true });
}
