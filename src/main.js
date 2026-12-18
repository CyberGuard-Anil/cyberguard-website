import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initShell } from './terminal.js';
import { initSkillCheck } from './skillcheck.js';
import { initMailReveal } from './mail.js';

gsap.registerPlugin(ScrollTrigger);
// Phones: don't recalculate every scroll animation when the address bar slides in/out.
ScrollTrigger.config({ ignoreMobileResize: true });

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const desktop = () => window.innerWidth > 1100;
const fine = matchMedia('(pointer: fine)').matches;
const BASE = import.meta.env.BASE_URL; // './' in builds, so paths work on any host or sub-path

// Don't let other sites show this page inside a frame (clickjacking).
if (window.top !== window.self) {
  document.documentElement.hidden = true;
  try { window.top.location.replace(window.location.href); } catch (e) { /* blocked: page stays hidden */ }
}

// ── Console easter egg (fragment 2 of the flag) ─────────────────────
console.log(
  '%c\n   ______      __                 ______                     __\n  / ____/_  __/ /_  ___  _____   / ____/_  ______ __________/ /\n / /   / / / / __ \\/ _ \\/ ___/  / / __/ / / / __ `/ ___/ __  / \n/ /___/ /_/ / /_/ /  __/ /     / /_/ / /_/ / /_/ / /  / /_/ /  \n\\____/\\__, /_.___/\\___/_/      \\____/\\__,_/\\__,_/_/   \\__,_/   \n     /____/\n',
  'color:#5aa2f0;font-family:monospace'
);
console.log('%cRecon pays off. Fragment 2/2 :: NG5kX3IzNGRfdGgzX2MwbnMwbDN9', 'color:#4ade80;font-family:monospace;font-size:13px');
console.log('%cJoin both fragments, base64-decode, then type `submit <flag>` in the terminal section.', 'color:#7b858d;font-family:monospace');

// ── Photo fallback ──────────────────────────────────────────────────
const photo = $('#anilPhoto');
if (photo) {
  const fail = () => { photo.parentElement.classList.add('nophoto'); photo.remove(); };
  if (photo.complete && photo.naturalWidth === 0) fail(); else photo.addEventListener('error', fail);
}

// star ratings: width comes from data-r (no inline style attributes in the HTML)
document.querySelectorAll('.stars[data-r]').forEach((el) => { const r = Math.min(5, Math.max(0, parseFloat(el.dataset.r) || 0)); el.style.setProperty('--r', String(r)); });
const wait = (ms) => new Promise(r => setTimeout(r, ms));

// ── 3D scene (loaded after fonts so the wordmark samples correctly) ─
let scene = null;
const sceneReady = (async () => {
  try { await Promise.race([document.fonts.load('800 100px "Archivo Variable"'), wait(2500)]); } catch (e) { /* ignore */ }
  try {
    const loadImg = (src) => Promise.race([
      new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }),
      wait(2500).then(() => null),
    ]);
    const [logo, portrait] = await Promise.all([loadImg(BASE + 'media/logo-full.jpg'), loadImg(BASE + 'media/portrait.jpg')]);
    const { createScene } = await import('./scene.js');
    scene = createScene($('#gl'), { logo, portrait });
    if (import.meta.env.DEV) { window.__cg = scene; window.__st = ScrollTrigger; }
  } catch (err) {
    console.warn('WebGL unavailable, running without 3D.', err);
    document.documentElement.classList.add('no-gl');
  }
})();

// The page shows straight away (no loading screen); the 3D fades in when ready.
Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(700)]).then(() => { ScrollTrigger.refresh(); intro(); });
document.fonts?.ready.then(() => ScrollTrigger.refresh());

// ── Smooth scroll ───────────────────────────────────────────────────
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href');
  if (!id || !id.startsWith('#')) return; // e.g. the email link after it turns into mailto:
  const target = id === '#top' ? 0 : $(id);
  if (target === null) return;
  e.preventDefault();
  closeMenu();
  if (lenis) lenis.scrollTo(target, { duration: 1.6 });
  else if (target === 0) window.scrollTo({ top: 0 }); else target.scrollIntoView();
}));

// Hide hero pieces until the intro plays, so it never jumps
gsap.set('.hero-title .word', { yPercent: 115 });
gsap.set('.hero-hi, .hero-sub, .hero-ctas, .hero-top, .hero-ticker > div', { y: 24, opacity: 0 });
gsap.set('.nav', { y: -30, opacity: 0 });

// ── Hero intro ──────────────────────────────────────────────────────
function intro() {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to('.hero-title .word', { yPercent: 0, duration: 1.1, stagger: 0.05 })
    .to('.hero-hi, .hero-sub, .hero-ctas, .hero-top, .hero-ticker > div', { y: 0, opacity: 1, duration: 0.9, stagger: 0.06 }, '-=0.8')
    .to('.nav', { y: 0, opacity: 1, duration: 0.9 }, '-=0.9');
  $$('.hero [data-count]').forEach(countUp);
}

// ── Section → shape mapping ─────────────────────────────────────────
const sectionCfg = (shape, el) => {
  const d = desktop();
  switch (el.className.split(' ')[0]) {
    case 'hero': return { offsetX: d ? 2.9 : 0, camY: d ? -0.15 : -0.9, camZ: d ? 10 : 12.5 };
    case 'signal': return { offsetX: d ? 2.6 : 0, camY: 0, camZ: d ? 11 : 14 };
    case 'courses': case 'tracks': return { offsetX: 0, camY: 0, camZ: 12 };
    case 'operator': return { offsetX: d ? -2.4 : 0, camY: 0, camZ: 13 };
    case 'skill': return { offsetX: d ? 3.2 : 0, camY: 0, camZ: 14 };
    case 'terminal': return { offsetX: 0, camY: 0, camZ: 7 };
    case 'contact': return { offsetX: 0, camY: d ? -1.55 : -1.9, camZ: d ? 9 : 10.5 };
    default: return { offsetX: 0, camY: 0, camZ: 10 };
  }
};
function applySection(sec) {
  if (!scene) return;
  scene.setShape(+sec.dataset.shape);
  if (!sec.classList.contains('chain')) {
    Object.assign(scene.state, sectionCfg(+sec.dataset.shape, sec), { alert: 0, tunnelSpeed: sec.classList.contains('terminal') ? 0.12 : 0 });
  }
}
const sectionTriggers = $$('main > section').map(sec => ScrollTrigger.create({
  trigger: sec, start: 'top 55%', end: 'bottom 55%',
  onToggle: (self) => { if (self.isActive) applySection(sec); },
}));
// The page may already be scrolled (reload, anchor link) before the scene exists
sceneReady.then(() => {
  if (!scene) return;
  const active = sectionTriggers.find(t => t.isActive);
  applySection(active ? active.trigger : $('.hero'));
});

// Contact: the wordmark scrolls with the page once the section is pinned to the top
ScrollTrigger.create({
  trigger: '.contact', start: 'top top', end: 'bottom bottom',
  onUpdate: (self) => {
    if (!scene || !self.isActive) return;
    const base = sectionCfg(4, $('.contact')).camY;
    scene.state.camY = base - (self.scroll() - self.start) * scene.unitsPerPx();
  },
  onLeaveBack: () => { if (scene) scene.state.camY = sectionCfg(4, $('.contact')).camY; },
});

// Scroll progress and nav behaviour
const nav = $('#nav'), progressBar = $('#progress');
let menuOpen = false;
let lastY = 0;
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: (self) => {
    progressBar.style.transform = `scaleX(${self.progress})`;
    const y = self.scroll();
    nav.classList.toggle('scrolled', y > 40);
    nav.classList.toggle('hidden', y > lastY && y > 400 && !menuOpen);
    lastY = y;
  },
});

// ── Mobile menu ─────────────────────────────────────────────────────
const burger = $('#burger'), menu = $('#menu');
function closeMenu() { menuOpen = false; menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-hidden', 'true'); }
burger.addEventListener('click', () => {
  menuOpen = !menuOpen;
  menu.classList.toggle('open', menuOpen);
  burger.setAttribute('aria-expanded', String(menuOpen));
  menu.setAttribute('aria-hidden', String(!menuOpen));
});

// ── Counters ────────────────────────────────────────────────────────
// ── Live subscriber count (Cloudflare Pages Function at /api/subs) ──
// Falls back to the "100K+" already in the HTML when the API is not set up or fails.
function liveSubs() {
  const ctl = new AbortController();
  setTimeout(() => ctl.abort(), 4000);
  fetch(BASE + 'api/subs', { signal: ctl.signal })
    .then(r => (r.ok ? r.json() : null))
    .then(d => {
      const n = d && d.subscribers;
      if (!n || n < 100000) return;
      const big = n >= 1e6;
      const k = big ? (n / 1e6).toFixed(2) : String(Math.floor(n / 1000));
      const suf = big ? 'M+' : 'K+';
      $$('[data-subs]').forEach(el => {
        el.dataset.count = k; el.dataset.suffix = suf; el.dataset.dec = big ? '2' : '0';
        if (el._counted) el.textContent = k + suf;
      });
      const note = $('#subsNote');
      if (note) note.textContent = 'Live from YouTube';
    })
    .catch(() => {});
}
// GitHub Pages has no server code, so the workflow builds with VITE_LIVE_SUBS=off and the HTML's 100K+ stays.
if (import.meta.env.VITE_LIVE_SUBS !== 'off') liveSubs();

function countUp(el) {
  if (el._counted) return; el._counted = true;
  const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
  const fmt = (v) => el.dataset.format === 'comma' ? Math.round(v).toLocaleString('en-IN') : v.toFixed(dec);
  const o = { v: 0 };
  gsap.to(o, { v: to, duration: reduced ? 0 : 2.2, ease: 'expo.out', onUpdate: () => { el.textContent = fmt(o.v) + suf; } });
}
$$('.signal [data-count]').forEach(el => ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => countUp(el) }));

// ── Manifesto word reveal ───────────────────────────────────────────
const man = $('[data-words]');
if (man) {
  const words = man.textContent.trim().split(/\s+/);
  man.textContent = '';
  words.forEach((w, i) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; man.append(s, i < words.length - 1 ? ' ' : ''); });
  const spans = $$('.w', man);
  ScrollTrigger.create({
    trigger: man, start: 'top 80%', end: 'bottom 45%', scrub: true,
    onUpdate: (self) => { const k = Math.round(self.progress * spans.length); spans.forEach((s, i) => s.classList.toggle('on', i < k)); },
  });
}

// ── Kill chain ──────────────────────────────────────────────────────
const S = (c, t) => [c, t];
const STAGES = [
  {
    title: 'Recon', text: 'Map the target before you touch it. Domains, people, exposed services. Most hacks are won right here.',
    alert: 0, speed: 0.12,
    lines: [
      [S('p', '$ '), S('w', 'whois target.lab | grep -i registrar')],
      [S('', 'Registrar: Cyber Guard Practice Labs')],
      [S('p', '$ '), S('w', 'subfinder -d target.lab -silent')],
      [S('', 'www.target.lab')], [S('', 'dev.target.lab')], [S('y', 'admin-old.target.lab')], [S('', 'mail.target.lab')],
      [S('g', '[+] 4 subdomains found. One of them should not exist.')],
    ],
  },
  {
    title: 'Scanning', text: 'Knock on every door. Find out what is running, which version, and what it is willing to tell you.',
    alert: 0.15, speed: 0.4,
    lines: [
      [S('p', '$ '), S('w', 'nmap -sV -T4 admin-old.target.lab')],
      [S('', 'PORT     STATE SERVICE VERSION')],
      [S('', '22/tcp   open  ssh     OpenSSH 8.9p1')],
      [S('', '80/tcp   open  http    Apache httpd 2.4.52')],
      [S('y', '3306/tcp open  mysql   MySQL 5.7.33')],
      [S('g', '[+] 3 services up. MySQL exposed to the internet. Interesting.')],
    ],
  },
  {
    title: 'Exploitation', text: 'Find the crack and prove it is real. Carefully, in scope, and only on systems you are allowed to test.',
    alert: 1, speed: 1.3,
    lines: [
      [S('p', '$ '), S('w', 'sqlmap -u "http://admin-old.target.lab/item?id=1" --batch')],
      [S('', '[*] testing connection to the target URL')],
      [S('', '[*] testing \'AND boolean-based blind\'')],
      [S('r', "[!] GET parameter 'id' is vulnerable")],
      [S('r', '[!] back-end DBMS: MySQL >= 5.0')],
      [S('g', '[+] Injection confirmed. Logging evidence for the report.')],
    ],
  },
  {
    title: 'Privilege escalation', text: 'A foothold is not the finish line. Turn a low-level user into root, the way real attackers do.',
    alert: 0.55, speed: 0.9,
    lines: [
      [S('p', 'www-data$ '), S('w', 'sudo -l')],
      [S('', 'User www-data may run the following commands:')],
      [S('y', '    (root) NOPASSWD: /usr/bin/find')],
      [S('p', 'www-data$ '), S('w', 'sudo find . -exec /bin/sh \\; -quit')],
      [S('r', '# '), S('w', 'whoami')],
      [S('r', 'root')],
    ],
  },
  {
    title: 'Defence', text: 'Then do the part that matters: write it up, fix it, and make sure nobody else gets in the same way.',
    alert: 0, speed: 0.08,
    lines: [
      [S('p', '$ '), S('w', 'cat report.md')],
      [S('w', '# Findings: admin-old.target.lab')],
      [S('', '1. SQL injection in /item?id      CVSS 9.8   → use parameterised queries')],
      [S('', '2. sudo rule on /usr/bin/find     HIGH       → remove NOPASSWD entry')],
      [S('', '3. MySQL exposed on 3306          MEDIUM     → bind to localhost')],
      [S('g', '[+] Patched, re-tested, closed. Status: SECURED')],
    ],
  },
];
const chainTerm = $('#chainTerm'), chainTitle = $('#chainTitle'), chainText = $('#chainText'), chainNum = $('#chainNum'), chainSteps = $$('#chainSteps li');
let stage = -1, typeToken = 0;
async function typeLines(el, lines, speed = 9) {
  const token = ++typeToken;
  el.innerHTML = '';
  for (const segs of lines) {
    const row = document.createElement('div');
    el.append(row);
    for (const [cls, text] of segs) {
      const span = document.createElement('span');
      if (cls) span.className = cls;
      row.append(span);
      if (reduced) { span.textContent = text; continue; }
      for (let i = 0; i < text.length; i += 2) {
        if (token !== typeToken) return;
        span.textContent = text.slice(0, i + 2);
        await wait(speed);
      }
    }
    await wait(reduced ? 0 : 90);
  }
  if (token === typeToken) { const c = document.createElement('span'); c.className = 'caret'; el.append(c); }
}
function setStage(i) {
  if (i === stage) return;
  stage = i;
  const s = STAGES[i];
  chainNum.textContent = String(i + 1).padStart(2, '0');
  chainTitle.textContent = s.title;
  chainTitle.classList.toggle('alert', s.alert >= 1);
  chainText.textContent = s.text;
  chainSteps.forEach((li, k) => { li.classList.toggle('on', k === i); li.classList.toggle('done', k < i); });
  typeLines(chainTerm, s.lines);
  if (scene) { scene.state.alert = s.alert; scene.state.tunnelSpeed = s.speed; if (s.alert >= 1) scene.glitch(0.4); }
}
ScrollTrigger.create({
  trigger: '.chain', start: 'top top', end: 'bottom bottom',
  onEnter: () => setStage(Math.max(stage, 0)),
  onUpdate: (self) => {
    setStage(Math.min(4, Math.floor(self.progress * 5)));
    if (scene && self.isActive) Object.assign(scene.state, { offsetX: 0, camY: 0, camZ: 10 - self.progress * 6.5 });
  },
});
setStage(0);

// ── Course tilt ─────────────────────────────────────────────────────
if (fine && !reduced) $$('[data-tilt]').forEach(card => {
  const rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' });
  const ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' });
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    rx((0.5 - y) * 5); ry((x - 0.5) * 6);
    card.style.setProperty('--gx', x * 100 + '%'); card.style.setProperty('--gy', y * 100 + '%');
  });
  card.addEventListener('pointerleave', () => { rx(0); ry(0); });
});

// reveal-on-scroll for blocks
$$('.course, .track-list li, .stat, .wa, .channels a, .term-win.shell').forEach(el => {
  gsap.from(el, { y: 22, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
});

// ── Drawn rules, arsenal chips, mini terminal ───────────────────────
$$('.sec-head').forEach((h) => ScrollTrigger.create({ trigger: h, start: 'top 92%', once: true, onEnter: () => h.classList.add('in') }));

// Explicit end values + clearProps, so the chips always land in place
// (a plain .from could leave them stuck 26px low after a fast jump-scroll).
if (!reduced) gsap.fromTo('.arsenal .tool', { y: 26, opacity: 0 }, {
  y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.09, clearProps: 'transform,opacity',
  scrollTrigger: { trigger: '.arsenal', start: 'top 88%', toggleActions: 'play none none none', once: true },
});


const miniTerm = $('[data-miniterm]');
if (miniTerm) {
  const LINES = [
    ['c', '$ nmap -sV 10.10.10.5'],
    ['o', '22/tcp open  ssh   OpenSSH 8.9'],
    ['o', '80/tcp open  http  Apache 2.4.52'],
    ['c', '$ gobuster dir -u http://10.10.10.5 -w common.txt'],
    ['o', '/admin  (Status: 301)'],
    ['c', '$ sudo -l'],
    ['y', '(root) NOPASSWD: /usr/bin/find'],
    ['c', '$ sudo find . -exec /bin/sh \\; -quit'],
    ['c', '# whoami'],
    ['g', 'root'],
  ];
  const MAX = 6;
  const add = (cls) => { const s = document.createElement('span'); s.className = cls; miniTerm.appendChild(s); miniTerm.appendChild(document.createTextNode('\n')); while (miniTerm.childNodes.length > MAX * 2) { miniTerm.firstChild.remove(); miniTerm.firstChild.remove(); } return s; };
  if (reduced) LINES.slice(-MAX).forEach(([c, t]) => { add(c).textContent = t; });
  else {
    let visible = false;
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(miniTerm);
    (async function loop() {
      for (;;) {
        for (const [c, t] of LINES) {
          while (!visible) await wait(400);
          const s = add(c);
          if (c === 'c') { for (let i = 1; i <= t.length; i++) { s.textContent = t.slice(0, i); await wait(28); } await wait(260); }
          else { s.textContent = t; await wait(140); }
        }
        await wait(2200);
        miniTerm.textContent = '';
      }
    })();
  }
}

// ── Terminal ────────────────────────────────────────────────────────
initShell({ glitch: (v) => scene?.glitch(v) });
initSkillCheck({ getScene: () => scene });
initMailReveal();

window.addEventListener('load', () => ScrollTrigger.refresh());
