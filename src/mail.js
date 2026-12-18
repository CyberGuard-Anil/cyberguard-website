// The email address is never written out in the page, the scripts or the
// build, so spam bots that search files for "name@domain" don't find it.
// It is put together only when a person clicks to reveal it.
const PARTS = ['moc.ykavadaylina', 'moc.liamg'];

export const mailAddress = () => PARTS.map((p) => [...p].reverse().join('')).join(String.fromCharCode(64));

export function mailHref(subject) {
  return 'mailto:' + mailAddress() + (subject ? '?subject=' + encodeURIComponent(subject) : '');
}

// <a data-mail-reveal data-subject="..."><span>Label</span><span data-mail-text>Tap to reveal</span></a>
// First click shows the address and copies it. After that the link opens the mail app.
export function initMailReveal(root = document) {
  root.querySelectorAll('[data-mail-reveal]').forEach((a) => {
    const text = a.querySelector('[data-mail-text]');
    a.addEventListener('click', (e) => {
      if (a.classList.contains('revealed')) return;
      e.preventDefault();
      const addr = mailAddress();
      a.href = mailHref(a.dataset.subject);
      a.classList.add('revealed');
      if (text) text.textContent = addr;
      navigator.clipboard?.writeText(addr).then(() => {
        if (!text) return;
        text.textContent = 'Copied ✓';
        setTimeout(() => { text.textContent = addr; }, 1200);
      }).catch(() => {});
    });
  });
}
