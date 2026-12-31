import './style.css';
import { initShell } from './terminal.js';
import { initSkillCheck } from './skillcheck.js';
import { initMailReveal } from './mail.js';
import { initOffer } from './offer.js';

initOffer(); // before anything measures the page

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BASE = import.meta.env.BASE_URL; // './' in builds, so paths work on any host or sub-path
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Don’t let other sites show this page inside a frame (clickjacking).
if (window.top !== window.self) {
  document.documentElement.hidden = true;
  try { window.top.location.replace(window.location.href); } catch (e) { /* blocked: page stays hidden */ }
}

// ── Console: the second half of the flag ────────────────────────────
console.log('%cOpened the console too? You’re getting it.', 'font:700 16px sans-serif');
console.log('%cFragment 2/2 :: NG5kX3IzNGRfdGgzX2MwbnMwbDN9', 'font:13px monospace');
console.log('Join both fragments, decode the base64, then in the terminal on the site: submit <flag>');

// ── Menu ────────────────────────────────────────────────────────────
const nav = $('#nav'), burger = $('#burger'), menu = $('#menu');
function setMenu(open) {
  menu.hidden = !open;
  burger.setAttribute('aria-expanded', String(open));
  document.documentElement.classList.toggle('menu-open', open);
}
burger.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); } });
matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

// The bar slides away while reading down and returns on the way up.
let lastY = scrollY;
addEventListener('scroll', () => {
  const y = scrollY;
  if (Math.abs(y - lastY) < 6) return;
  nav.classList.toggle('away', y > lastY && y > 300 && menu.hidden);
  lastY = y;
}, { passive: true });

// ── Tabs (arrow keys move between them) ─────────────────────────────
function tabs(list, onPick) {
  const items = $$('[role="tab"]', list);
  const pick = (i, focus) => {
    items.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    if (focus) items[i].focus();
    onPick(items[i], i);
  };
  items.forEach((t, i) => {
    t.addEventListener('click', () => pick(i));
    t.addEventListener('keydown', (e) => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); pick((i + d + items.length) % items.length, true); }
    });
  });
}

// ── Where to start ──────────────────────────────────────────────────
let hat = null;
const PATHS = {
  phone: ['Install Termux, then watch these three in order.', [
    ['ypxg1jS4rNA', 'Complete Termux course', '4 hours, from the very beginning'],
    ['BNSIXUQmM_4', 'Nmap on Android', 'Learn to scan a network'],
    ['_l2AFAqvESk', '25 Termux tools', 'What each one is for'],
  ]],
  laptop: ["Set up Burp Suite first, then see what’s new in Kali.", [
    ['raub2vgRzJw', 'Burp Suite setup', 'The whole setup, step by step'],
    ['KEhZsS4Yd6k', "Burp’s Proxy tab", 'Stop a request and read it'],
    ['KWwN-IzKkII', '8 new Kali tools', 'The latest additions to Kali'],
  ]],
  safe: ["Don’t want to be a hacker? That’s fine. Watch these three and lock your accounts down.", [
    ['fSgSpbchVxo', '15 dangerous spyware tools', 'What to watch out for'],
    ['1SfPpCbhrJw', 'What Instagram alone gives away', 'Check your own profile'],
    ['tqZR5WAXxFk', 'What an IP address reveals', 'How much it really tells someone'],
  ]],
};
const vids = $('#vids'), pathNote = $('#pathNote'), pathBox = $('#path');
const icon = (id) => {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use');
  u.setAttribute('href', '#' + id); s.setAttribute('aria-hidden', 'true'); s.append(u); return s;
};
tabs($('.bars'), (tab) => {
  const [note, list] = PATHS[tab.dataset.path];
  pathNote.textContent = note;
  pathBox.setAttribute('aria-labelledby', tab.id);
  vids.replaceChildren(...list.map(([id, title, sub]) => {
    const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span');
    a.href = 'https://www.youtube.com/watch?v=' + id; a.target = '_blank'; a.rel = 'noopener';
    b.textContent = title; s.textContent = sub; a.append(b, s, icon('i-play')); li.append(a); return li;
  }));
  hat?.hopTo(tab.dataset.path);
});

// ── The lab ─────────────────────────────────────────────────────────
const LAB = [
  ['Map the target before you touch it. Domains, people, open services.', [
    ['p', '$ subfinder -d target.lab -silent'], ['', 'www.target.lab'], ['', 'dev.target.lab'], ['y', 'admin-old.target.lab'], ['', 'mail.target.lab'],
    ['g', 'Four found. One of them should not be there.']]],
  ['Knock on every door. What is running, which version, and how much it gives away.', [
    ['p', '$ nmap -sV admin-old.target.lab'], ['', 'PORT     STATE SERVICE VERSION'], ['', '22/tcp   open  ssh     OpenSSH 8.9p1'], ['', '80/tcp   open  http    Apache 2.4.52'], ['y', '3306/tcp open  mysql   MySQL 5.7.33'],
    ['g', 'MySQL is open to the internet. Interesting.']]],
  ['Find the weak spot and prove it is real. Carefully, and only inside the scope.', [
    ['p', '$ sqlmap -u "http://admin-old.target.lab/item?id=1" --batch'], ['', '[*] testing connection to the target URL'], ['r', "[!] GET parameter 'id' is vulnerable"], ['r', '[!] back-end DBMS: MySQL >= 5.0'],
    ['g', 'Confirmed. Save the evidence for the report.']]],
  ['Getting in is half the job. Find the way from a small user to root.', [
    ['p', 'www-data$ sudo -l'], ['y', '(root) NOPASSWD: /usr/bin/find'], ['p', 'www-data$ sudo find . -exec /bin/sh \\; -quit'], ['p', '# whoami'],
    ['r', 'root']]],
  ['The part that matters most. Write it up, fix it, then check the hole is really closed.', [
    ['p', '$ cat report.md'], ['', '1. SQL injection, /item?id     CRITICAL'], ['', '   fix: parameterised queries'], ['', '2. sudo rule, /usr/bin/find    HIGH'], ['', '   fix: remove the NOPASSWD entry'], ['', '3. MySQL on 3306               MEDIUM'], ['', '   fix: listen on localhost only'],
    ['g', 'Fixed, retested, closed.']]],
];
const labText = $('#labText'), labTerm = $('#labTerm');
let labRun = 0;
async function playLab(i) {
  const run = ++labRun, [text, lines] = LAB[i];
  labText.textContent = text;
  labTerm.replaceChildren();
  for (const [cls, line] of lines) {
    const s = document.createElement('span'); if (cls) s.className = cls;
    labTerm.append(s, '\n');
    if (cls === 'p' && !reduced) {
      for (let k = 2; k < line.length + 2; k += 2) { if (run !== labRun) return; s.textContent = line.slice(0, k); await wait(14); }
      await wait(180);
    } else { s.textContent = line; if (!reduced) await wait(70); }
    if (run !== labRun) return;
  }
}
tabs($('#steps'), (_, i) => playLab(i));
new IntersectionObserver((en, ob) => { if (en[0].isIntersecting) { ob.disconnect(); if (!labRun) playLab(0); } }, { rootMargin: '0px 0px -10% 0px' }).observe(labTerm);

// ── Live subscriber count (Cloudflare Pages Function at /api/subs) ──
// Falls back to the "100K+" already in the HTML when the API is not set up or fails.
// GitHub Pages has no server code, so that build sets VITE_LIVE_SUBS=off.
if (import.meta.env.VITE_LIVE_SUBS !== 'off') {
  const ctl = new AbortController(); setTimeout(() => ctl.abort(), 4000);
  fetch(BASE + 'api/subs', { signal: ctl.signal }).then((r) => (r.ok ? r.json() : null)).then((d) => {
    const n = d && d.subscribers;
    if (!Number.isFinite(n) || n < 100000) return;
    $$('[data-subs]').forEach((el) => { el.textContent = n >= 1e6 ? (n / 1e6).toFixed(2) + 'M+' : Math.floor(n / 1000) + 'K+'; });
  }).catch(() => {});
}

// ── Newest videos (new.json is written at build time) ───────────────
fetch(BASE + 'new.json').then((r) => (r.ok ? r.json() : null)).then((list) => {
  if (!Array.isArray(list) || !list.length) return;
  const ago = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const when = (d) => {
    const days = Math.round((Date.parse(d) - Date.now()) / 864e5);
    return Math.abs(days) < 7 ? ago.format(days, 'day') : Math.abs(days) < 60 ? ago.format(Math.round(days / 7), 'week') : ago.format(Math.round(days / 30), 'month');
  };
  $('#freshList').replaceChildren(...list.slice(0, 3).map((v) => {
    if (!/^[\w-]{11}$/.test(v.id)) return '';
    const li = document.createElement('li'), a = document.createElement('a'), img = document.createElement('img'), b = document.createElement('b'), s = document.createElement('span');
    a.href = 'https://www.youtube.com/watch?v=' + v.id; a.target = '_blank'; a.rel = 'noopener';
    img.src = BASE + 'media/new/' + v.id + '.jpg'; img.alt = ''; img.loading = 'lazy'; img.width = 480; img.height = 270;
    b.textContent = String(v.title); s.textContent = when(v.date);
    a.append(img, b, s); li.append(a); return li;
  }));
  $('#fresh').hidden = false;
}).catch(() => {});

initShell();
initSkillCheck();
initMailReveal();

// ── The hat: loaded after the page is readable ──────────────────────
async function loadHat() {
  try {
    const { createHat } = await import('./hat.js');
    await Promise.race([Promise.all([document.fonts.ready, $('.hero-fig img').decode().catch(() => {})]), wait(2500)]);
    hat = createHat({
      canvas: $('#hat'), hit: $('#hatHit'), hint: $('#hatHint'), shade: $('.face-shade'), reduced,
      docks: Object.fromEntries($$('[data-dock]').map((el) => [el.dataset.dock, el])),
    });
    document.documentElement.classList.add('hat-3d');
    hat.hopTo($('.bar[aria-selected="true"]').dataset.path);
    if (scrollY < 60) hat.drop();
    if (import.meta.env.DEV) window.__hat = hat;
  } catch (err) {
    document.documentElement.classList.add('hat-fail');
    console.warn('3D hat unavailable, showing the flat one.', err);
  }
}
if ('requestIdleCallback' in window) requestIdleCallback(loadHat, { timeout: 1200 }); else setTimeout(loadHat, 200);
