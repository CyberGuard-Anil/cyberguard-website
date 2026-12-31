// ── NEW YEAR OFFER ──────────────────────────────────────────────────
// The section ships hidden. It is shown only while the offer is running,
// and hides itself again when the countdown reaches zero, without a reload.
// Remove this file, its import and the #offer section once the offer is over.

const END = Date.parse('2026-12-31T23:59:00+05:30'); // 31 Dec 2026, 11:59 PM India time

const pad = (n) => String(n).padStart(2, '0');

export function initOffer() {
  const el = document.getElementById('offer');
  if (!el) return;
  if (Date.now() >= END) { el.remove(); return; }

  const t = { h: el.querySelector('[data-t="h"]'), m: el.querySelector('[data-t="m"]'), s: el.querySelector('[data-t="s"]') };
  let timer = 0;

  function tick() {
    const left = END - Date.now();
    if (left <= 0) {
      clearInterval(timer);
      el.hidden = true;
      el.remove();
      window.dispatchEvent(new Event('resize')); // let the hat re-measure the page
      return;
    }
    const sec = Math.floor(left / 1000);
    t.h.textContent = pad(Math.floor(sec / 3600));
    t.m.textContent = pad(Math.floor((sec % 3600) / 60));
    t.s.textContent = pad(sec % 60);
  }

  tick();
  el.hidden = false;
  timer = setInterval(tick, 1000);
  // Timers slow down in background tabs: re-check as soon as the tab is visible again.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && el.isConnected) tick(); });
}
