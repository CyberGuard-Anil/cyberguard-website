// Skill Check memes. Well-known meme layouts (yes/no, expanding brain,
// two buttons, expectation vs reality, top/bottom caption), redrawn from
// scratch in canvas with an original hooded-hacker character.
// No photos of real people and nothing downloaded, so no copyright trouble.

const FONT = '"Archivo Variable", Impact, "Arial Black", sans-serif';
const MONO = '"JetBrains Mono Variable", Consolas, monospace';

// ── Roasts. Index = levels cleared. One is picked at random. ───────
// t: nope | brain | buttons | expect | classic (mood: clown, sweat, cry, cool)
export const ROASTS = [
  [ // 0 · Script Kiddie
    { t: 'nope', no: 'Networking basics seekhna', yes: '"Instagram Hacker Pro 2026 (free)" download karna' },
    { t: 'classic', mood: 'clown', top: 'Kali install kiya', bottom: 'aur khud ko hacker bol diya' },
    { t: 'buttons', a: 'Basics seekhna', b: 'Seedha Instagram hack karna', label: 'Level 0 "hacker"' },
  ],
  [ // 1 · Copy-Paste Hacker
    { t: 'expect', exp: 'Hollywood wala hacker', expScreen: 'ACCESS GRANTED', real: 'Real life mein tum', realScreen: '403 FORBIDDEN' },
    { t: 'brain', rows: ['Command samajh ke chalana', 'Tutorial dekh ke chalana', 'Tutorial copy-paste karna', 'Error aaye toh comment: "sir not working"'] },
    { t: 'classic', mood: 'clown', top: 'Terminal green kar diya', bottom: 'hacking abhi bhi zero' },
  ],
  [ // 2 · Beg Bounty Hunter
    { t: 'nope', no: 'Asli bug dhoondhna', yes: '"Missing SPF record" report karke bounty maangna' },
    { t: 'buttons', a: 'Report dhang se likhna', b: '"Sir please bounty do"', label: 'Beg bounty hunter' },
    { t: 'classic', mood: 'sweat', top: 'Burp Suite khola', bottom: 'aur wahi band kar diya' },
  ],
  [ // 3 · Junior Pentester
    { t: 'expect', exp: 'Shell mila, ab root', expScreen: 'root@target:~#', real: 'Shell mila, root nahi', realScreen: 'Permission denied' },
    { t: 'brain', rows: ['Nmap scan', 'Shell lena', 'Privesc try karna', 'LinPEAS ka output dekh ke ghabra jaana'] },
    { t: 'classic', mood: 'cry', top: 'Shell mil gaya', bottom: 'root nahi mila' },
  ],
  [ // 4 · Red Teamer
    { t: 'expect', exp: 'Domain Admin banunga', expScreen: 'DOMAIN ADMIN ✓', real: 'Last question pe out', realScreen: 'Access is denied.' },
    { t: 'classic', mood: 'cry', top: 'Itne paas aake', bottom: 'Elite nahi bane' },
    { t: 'buttons', a: 'DCSync', b: 'Golden Ticket', label: 'Red teamer, last question pe' },
  ],
  [ // 5 · Elite (won)
    { t: 'classic', mood: 'cool', top: '15/15 bina Google kiye', bottom: 'ab sabko screenshot bhejo' },
    { t: 'brain', rows: ['Script kiddie', 'Pentester', 'Red teamer', '1337 · Cyber Guard verified'] },
    { t: 'nope', no: 'Bina samjhe tools chalana', yes: '15/15 aur ego intact' },
  ],
];
export const TIMEOUT_ROAST = [
  { t: 'buttons', a: 'Answer dena', b: 'Sochte rehna', label: 'Tum, 15 second se' },
  { t: 'classic', mood: 'sweat', top: 'Sochte hi reh gaye', bottom: 'hacker itne slow nahi hote' },
];
export const TAB_ROAST = [
  { t: 'nope', no: 'Khud se answer dena', yes: 'Chupke se Google karna' },
  { t: 'classic', mood: 'clown', top: 'ChatGPT se poochne gaye', bottom: 'aur pakde gaye' },
];

export function memeText(m) {
  switch (m.t) {
    case 'nope': return `No: ${m.no}. Yes: ${m.yes}.`;
    case 'brain': return m.rows.join(' → ');
    case 'buttons': return `${m.label}, choosing between "${m.a}" and "${m.b}"`;
    case 'expect': return `Expectation: ${m.exp}. Reality: ${m.real}.`;
    default: return `${m.top} / ${m.bottom}`;
  }
}

// ── Text helpers ───────────────────────────────────────────────────
function wrap(ctx, text, maxW) {
  const out = []; let cur = '';
  for (const w of text.split(/\s+/)) {
    const t = cur ? cur + ' ' + w : w;
    if (!cur || ctx.measureText(t).width <= maxW) cur = t; else { out.push(cur); cur = w; }
  }
  if (cur) out.push(cur);
  return out;
}

// Largest size at which the wrapped text fits the box, then draw it centred.
function block(ctx, text, x, y, w, h, o = {}) {
  const { color = '#111', weight = 800, family = FONT, size = 64, outline = false, upper = false, lh = 1.12 } = o;
  const t = upper ? text.toUpperCase() : text;
  let s = size, ls;
  for (;;) {
    ctx.font = `${weight} ${s}px ${family}`;
    ls = wrap(ctx, t, w);
    const fits = ls.length * s * lh <= h && ls.every((l) => ctx.measureText(l).width <= w);
    if (fits || s <= 20) break;
    s -= 2;
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const total = ls.length * s * lh;
  ls.forEach((l, i) => {
    const yy = y + h / 2 - total / 2 + s * lh * (i + 0.5);
    if (outline) { ctx.lineJoin = 'round'; ctx.lineWidth = s * 0.17; ctx.strokeStyle = '#000'; ctx.strokeText(l, x + w / 2, yy); }
    ctx.fillStyle = color; ctx.fillText(l, x + w / 2, yy);
  });
}

const impact = (ctx, text, x, y, w, h, size = 92) => block(ctx, text, x, y, w, h, { color: '#fff', weight: 900, size, outline: true, upper: true, lh: 1.05 });

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}

function tag(ctx, text, x, y) {
  ctx.font = `700 26px ${MONO}`;
  const w = ctx.measureText(text).width + 32;
  ctx.fillStyle = '#000'; rr(ctx, x, y, w, 46, 6); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 16, y + 24);
}

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

function rays(ctx, W, H, cx, cy, n, c1, c2) {
  ctx.fillStyle = c1; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = c2;
  const R = Math.hypot(W, H);
  for (let i = 0; i < n; i += 2) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
    ctx.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
    ctx.closePath(); ctx.fill();
  }
}

// ── The character: a hooded hacker, drawn in a 400 × 400 box ───────
const HOOD = '#1d2736', HOOD_D = '#0b1019', SKIN = '#d9a273', INK = '#1a1110';

function hacker(ctx, x, y, size, mood = 'plain') {
  const k = size / 400;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  // body
  ctx.fillStyle = HOOD; ctx.strokeStyle = HOOD_D; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(26, 402);
  ctx.bezierCurveTo(26, 316, 92, 280, 200, 280); ctx.bezierCurveTo(308, 280, 374, 316, 374, 402);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // shield badge on the chest
  ctx.fillStyle = '#4a90d9';
  ctx.beginPath(); ctx.moveTo(268, 330); ctx.lineTo(296, 338); ctx.lineTo(294, 362); ctx.quadraticCurveTo(282, 378, 268, 382);
  ctx.quadraticCurveTo(254, 378, 242, 362); ctx.lineTo(240, 338); ctx.closePath(); ctx.fill();

  // clown hair pokes out of the hood
  if (mood === 'clown') {
    [['#e5252f', 92, 160], ['#f6c90e', 84, 200], ['#2f7de1', 96, 238], ['#e5252f', 308, 160], ['#f6c90e', 316, 200], ['#2f7de1', 304, 238]]
      .forEach(([c, cx, cy]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill(); });
  }

  // hood, face opening, face
  ctx.fillStyle = HOOD; ctx.beginPath(); ctx.ellipse(200, 172, 118, 138, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = HOOD_D; ctx.beginPath(); ctx.ellipse(200, 192, 88, 104, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.ellipse(200, 198, 78, 94, 0, 0, Math.PI * 2); ctx.fillStyle = SKIN; ctx.fill(); ctx.clip();
  ctx.fillStyle = 'rgba(11,16,25,.5)'; ctx.beginPath(); ctx.ellipse(200, 96, 112, 58, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // hoodie strings
  ctx.strokeStyle = '#c9d3e0'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(176, 292); ctx.lineTo(170, 346); ctx.moveTo(224, 292); ctx.lineTo(230, 346); ctx.stroke();
  ctx.fillStyle = '#c9d3e0';
  [[170, 350], [230, 350]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(a, b, 6, 0, Math.PI * 2); ctx.fill(); });

  face(ctx, mood);
  ctx.restore();
}

function face(ctx, mood) {
  const P = Math.PI;
  const line = (w, c, fn) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); fn(); ctx.stroke(); };
  const dot = (x, y, rx, ry = rx, c = INK) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, P * 2); ctx.fill(); };
  const eyes = () => { dot(172, 190, 9, 12); dot(228, 190, 9, 12); };
  const shut = (down) => line(6, INK, () => {
    const d = down ? -9 : 9;
    ctx.moveTo(158, 192); ctx.quadraticCurveTo(172, 192 + d, 186, 192);
    ctx.moveTo(214, 192); ctx.quadraticCurveTo(228, 192 + d, 242, 192);
  });
  const sleeve = (x1, y1, x2, y2) => line(46, HOOD, () => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); });

  switch (mood) {
    case 'no': // eyes shut, frown, palm up: "nope"
      shut(false);
      line(6, INK, () => { ctx.moveTo(152, 168); ctx.lineTo(186, 176); ctx.moveTo(248, 168); ctx.lineTo(214, 176); });
      line(6, INK, () => ctx.arc(200, 270, 26, 1.2 * P, 1.8 * P));
      sleeve(338, 400, 322, 292);
      ctx.fillStyle = SKIN; rr(ctx, 292, 186, 62, 92, 24); ctx.fill();
      line(4, '#b07a4f', () => { [304, 318, 332].forEach((fx) => { ctx.moveTo(fx, 196); ctx.lineTo(fx, 226); }); });
      ctx.fillStyle = SKIN; rr(ctx, 270, 236, 34, 20, 10); ctx.fill();
      break;
    case 'yes': // happy eyes, grin, pointing
      shut(true);
      line(6, INK, () => ctx.arc(200, 226, 32, 0.15 * P, 0.85 * P));
      sleeve(338, 400, 330, 300);
      dot(334, 272, 30, 30, SKIN);
      ctx.fillStyle = SKIN; rr(ctx, 344, 256, 56, 20, 10); ctx.fill();
      break;
    case 'sweat':
      dot(172, 190, 16, 16, '#fff'); dot(228, 190, 16, 16, '#fff'); dot(174, 192, 6); dot(226, 192, 6);
      line(6, INK, () => { ctx.moveTo(154, 166); ctx.lineTo(186, 156); ctx.moveTo(246, 166); ctx.lineTo(214, 156); });
      line(5, INK, () => { ctx.moveTo(172, 254); for (let i = 1; i <= 6; i++) ctx.lineTo(172 + i * 9.5, 254 + (i % 2 ? -8 : 0)); });
      ctx.fillStyle = '#7cc4ff';
      [[108, 150, 1], [292, 132, 0.8], [300, 200, 1.1]].forEach(([dx, dy, s]) => {
        ctx.beginPath(); ctx.moveTo(dx, dy - 24 * s);
        ctx.quadraticCurveTo(dx + 15 * s, dy, dx, dy + 12 * s); ctx.quadraticCurveTo(dx - 15 * s, dy, dx, dy - 24 * s); ctx.fill();
      });
      break;
    case 'clown':
      dot(176, 196, 22, 18, '#fff'); dot(224, 196, 22, 18, '#fff'); eyes();
      dot(156, 236, 16, 12, 'rgba(229,37,47,.35)'); dot(244, 236, 16, 12, 'rgba(229,37,47,.35)');
      line(13, '#e5252f', () => ctx.arc(200, 228, 42, 0.12 * P, 0.88 * P));
      dot(200, 222, 18, 18, '#e5252f'); dot(194, 216, 5, 5, 'rgba(255,255,255,.7)');
      break;
    case 'cry':
      shut(false);
      line(6, INK, () => { ctx.moveTo(154, 166); ctx.lineTo(186, 158); ctx.moveTo(246, 166); ctx.lineTo(214, 158); });
      ctx.fillStyle = 'rgba(111,182,255,.9)'; rr(ctx, 160, 198, 16, 96, 8); ctx.fill(); rr(ctx, 224, 198, 16, 96, 8); ctx.fill();
      dot(200, 256, 20, 24, '#3a1414');
      break;
    case 'cool': // pixel sunglasses
      ctx.fillStyle = '#000';
      ctx.fillRect(136, 172, 128, 10); ctx.fillRect(144, 180, 50, 28); ctx.fillRect(206, 180, 50, 28); ctx.fillRect(152, 206, 34, 8); ctx.fillRect(214, 206, 34, 8);
      ctx.fillStyle = '#fff'; ctx.fillRect(150, 184, 10, 8); ctx.fillRect(160, 192, 10, 8); ctx.fillRect(212, 184, 10, 8); ctx.fillRect(222, 192, 10, 8);
      line(6, INK, () => { ctx.moveTo(176, 252); ctx.quadraticCurveTo(208, 262, 230, 240); });
      break;
    default:
      eyes();
      line(6, INK, () => { ctx.moveTo(182, 252); ctx.lineTo(218, 252); });
  }
}

// ── Expanding brain ────────────────────────────────────────────────
function brain(ctx, cx, cy, r, lvl) {
  ctx.save();
  if (lvl >= 2) { // light rays
    ctx.strokeStyle = lvl === 3 ? 'rgba(200,235,255,.55)' : 'rgba(120,190,255,.4)';
    ctx.lineWidth = lvl === 3 ? 5 : 3;
    const L = r * (lvl === 3 ? 4 : 2.2);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * 1.05);
      ctx.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); ctx.stroke();
    }
  }
  if (lvl === 3) { // stars
    const rnd = seeded(7);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 60; i++) { ctx.globalAlpha = 0.3 + rnd() * 0.7; ctx.fillRect(cx - 260 + rnd() * 520, cy - 130 + rnd() * 260, 3, 3); }
    ctx.globalAlpha = 1;
  }
  ctx.shadowColor = lvl >= 2 ? '#7cc4ff' : '#ff7aa0';
  ctx.shadowBlur = [0, 24, 60, 110][lvl];
  ctx.fillStyle = ['#e996a8', '#f4a9bd', '#a9d8ff', '#eef9ff'][lvl];
  const bumps = [[-0.45, -0.08, 0.5], [0, -0.34, 0.52], [0.45, -0.1, 0.5], [-0.22, 0.26, 0.48], [0.26, 0.26, 0.46]];
  ctx.beginPath();
  bumps.forEach(([dx, dy, s]) => { ctx.moveTo(cx + dx * r + s * r, cy + dy * r); ctx.arc(cx + dx * r, cy + dy * r, s * r, 0, Math.PI * 2); });
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = lvl >= 2 ? 'rgba(30,80,150,.5)' : 'rgba(140,40,70,.55)';
  ctx.lineWidth = r * 0.06; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.8); ctx.quadraticCurveTo(cx + r * 0.1, cy, cx, cy + r * 0.62);
  [[-0.7, -0.2, -0.35, -0.4, -0.2, -0.1], [-0.65, 0.2, -0.4, 0.05, -0.2, 0.35], [0.7, -0.2, 0.35, -0.42, 0.2, -0.1], [0.65, 0.2, 0.4, 0.04, 0.22, 0.36], [-0.3, -0.6, -0.1, -0.5, -0.12, -0.3], [0.3, -0.6, 0.12, -0.5, 0.12, -0.3]]
    .forEach(([a, b, c, d, e, f]) => { ctx.moveTo(cx + a * r, cy + b * r); ctx.quadraticCurveTo(cx + c * r, cy + d * r, cx + e * r, cy + f * r); });
  ctx.stroke();
  ctx.restore();
}

// ── Layouts. Each fills a W × H area (the footer sits below it). ───
function drawNope(ctx, W, H, m) {
  const half = H / 2, split = 470;
  [[m.no, 'no', '#f0b04a'], [m.yes, 'yes', '#ffd36b']].forEach(([text, mood, bg], i) => {
    const y = i * half;
    ctx.fillStyle = bg; ctx.fillRect(0, y, split, half);
    hacker(ctx, 10, y + half - 440, 440, mood);
    ctx.fillStyle = '#fff'; ctx.fillRect(split, y, W - split, half);
    block(ctx, text, split + 40, y + 40, W - split - 80, half - 80, { size: 72 });
  });
  ctx.fillStyle = '#000'; ctx.fillRect(split - 3, 0, 6, H); ctx.fillRect(0, half - 3, W, 6);
}

function drawBrain(ctx, W, H, m) {
  const rowH = H / 4, split = 560;
  m.rows.forEach((text, i) => {
    const y = i * rowH;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, y, split, rowH);
    block(ctx, text, 30, y + 18, split - 60, rowH - 36, { size: 58 });
    ctx.fillStyle = ['#121212', '#1a0b16', '#06162b', '#020716'][i]; ctx.fillRect(split, y, W - split, rowH);
    ctx.save(); ctx.beginPath(); ctx.rect(split, y, W - split, rowH); ctx.clip();
    brain(ctx, split + (W - split) / 2, y + rowH / 2, [62, 72, 80, 86][i], i);
    ctx.restore();
  });
  ctx.fillStyle = '#000'; ctx.fillRect(split - 3, 0, 6, H);
  for (let i = 1; i < 4; i++) ctx.fillRect(0, i * rowH - 3, W, 6);
}

function drawButtons(ctx, W, H, m) {
  const top = 520;
  ctx.fillStyle = '#dfe3e8'; ctx.fillRect(0, 0, W, top);
  ctx.fillStyle = '#a3abb6'; rr(ctx, 70, 300, W - 140, 190, 28); ctx.fill();
  ctx.fillStyle = '#8a929d'; ctx.fillRect(70, 460, W - 140, 30);
  [[m.a, 290, -4], [m.b, 790, 4]].forEach(([label, cx, rot]) => {
    ctx.fillStyle = '#6f7682'; ctx.beginPath(); ctx.ellipse(cx, 404, 140, 52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8e1016'; ctx.fillRect(cx - 112, 352, 224, 38);
    ctx.beginPath(); ctx.ellipse(cx, 390, 112, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8232a'; ctx.beginPath(); ctx.ellipse(cx, 352, 112, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(cx - 30, 342, 46, 14, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(cx, 165); ctx.rotate((rot * Math.PI) / 180);
    ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    rr(ctx, -210, -95, 420, 190, 10); ctx.fill();
    ctx.shadowColor = 'transparent';
    block(ctx, label, -190, -80, 380, 160, { size: 54 });
    ctx.restore();
  });
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, '#4f86c2'); g.addColorStop(1, '#244a75');
  ctx.fillStyle = g; ctx.fillRect(0, top, W, H - top);
  hacker(ctx, W / 2 - 240, H - 480, 480, 'sweat');
  ctx.fillStyle = '#fff'; rr(ctx, W / 2 - 280, H - 106, 560, 86, 8); ctx.fill();
  block(ctx, m.label, W / 2 - 262, H - 100, 524, 74, { size: 46 });
  ctx.fillStyle = '#000'; ctx.fillRect(0, top - 3, W, 6);
}

function screen(ctx, x, y, w, h, text, bg, fg) {
  ctx.fillStyle = '#0b0f14'; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = fg; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x + 2, y + 2, w - 4, 38);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 26 + i * 24, y + 21, 7, 0, Math.PI * 2); ctx.fill(); });
  ctx.fillStyle = bg; ctx.fillRect(x + 3, y + 40, w - 6, h - 43);
  ctx.save(); ctx.shadowColor = fg; ctx.shadowBlur = 18;
  block(ctx, text, x + 24, y + 52, w - 48, h - 64, { color: fg, family: MONO, weight: 800, size: 58 });
  ctx.restore();
}

function drawExpect(ctx, W, H, m) {
  const half = H / 2;
  // expectation: matrix rain, sunglasses
  ctx.fillStyle = '#020c05'; ctx.fillRect(0, 0, W, half);
  const rnd = seeded(42), glyphs = '01アカサタナ<>/$#';
  ctx.font = `600 22px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let x = 14; x < W; x += 30) {
    const len = 4 + Math.floor(rnd() * 14), start = Math.floor(rnd() * 16);
    for (let j = 0; j < len; j++) {
      ctx.fillStyle = `rgba(70,255,130,${0.08 + (j / len) * 0.4})`;
      ctx.fillText(glyphs[Math.floor(rnd() * glyphs.length)], x, (start + j) * 28);
    }
  }
  hacker(ctx, 10, half - 410, 410, 'cool');
  screen(ctx, 450, 86, 594, 230, m.expScreen, 'rgba(0,30,10,.95)', '#3dff7a');
  impact(ctx, m.exp, 440, 330, 614, 150, 80);
  tag(ctx, 'EXPECTATION', 24, 22);

  // reality: grey room, tears
  const g = ctx.createLinearGradient(0, half, 0, H);
  g.addColorStop(0, '#45484e'); g.addColorStop(1, '#25272b');
  ctx.fillStyle = g; ctx.fillRect(0, half, W, half);
  hacker(ctx, 10, H - 410, 410, 'cry');
  screen(ctx, 450, half + 86, 594, 230, m.realScreen, '#160707', '#ff5a5a');
  impact(ctx, m.real, 440, half + 330, 614, 150, 80);
  tag(ctx, 'REALITY', 24, half + 22);
  ctx.fillStyle = '#000'; ctx.fillRect(0, half - 3, W, 6);
}

function drawClassic(ctx, W, H, m) {
  const cx = W / 2, cy = H * 0.62;
  const bg = {
    clown: ['#e8332f', '#f6d743'],
    sweat: ['#e9781c', '#ffad4d'],
    cool: ['#0d2545', '#163a66'],
    cry: null,
  }[m.mood];
  if (bg) rays(ctx, W, H, cx, cy, 28, bg[0], bg[1]);
  else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0e1b2e'); g.addColorStop(1, '#04070d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const rnd = seeded(3);
    ctx.strokeStyle = 'rgba(140,190,255,.22)'; ctx.lineWidth = 3;
    for (let i = 0; i < 70; i++) { const x = rnd() * W, y = rnd() * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y + 44); ctx.stroke(); }
  }
  if (m.mood === 'cool') {
    const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, 520);
    g.addColorStop(0, 'rgba(90,162,240,.55)'); g.addColorStop(1, 'rgba(90,162,240,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  hacker(ctx, W / 2 - 310, H - 620, 620, m.mood);
  impact(ctx, m.top, 45, 28, W - 90, 230, 100);
  impact(ctx, m.bottom, 45, H - 212, W - 90, 196, 96);
}

const LAYOUTS = { nope: drawNope, brain: drawBrain, buttons: drawButtons, expect: drawExpect, classic: drawClassic };

export function drawMeme(c, m, rankName) {
  const ctx = c.getContext('2d');
  const W = c.width, H = c.height, F = 84, CH = H - F;
  const paint = () => {
    ctx.save();
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.beginPath(); ctx.rect(0, 0, W, CH); ctx.clip();
    (LAYOUTS[m.t] || drawClassic)(ctx, W, CH, m);
    ctx.restore();
    // footer strip
    ctx.fillStyle = '#05080d'; ctx.fillRect(0, CH, W, F);
    ctx.fillStyle = '#4a90d9'; ctx.fillRect(0, CH, W, 4);
    ctx.font = `600 30px ${MONO}`; ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
    ctx.fillText(`RANK: ${rankName.toUpperCase()}`, 36, H - 40);
    ctx.textAlign = 'right'; ctx.fillStyle = '#5aa2f0';
    ctx.fillText('cyberguardhacker.com', W - 36, H - 40);
  };
  paint();
  document.fonts?.ready.then(paint);
}
