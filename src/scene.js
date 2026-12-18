// Cyber Guard: particle engine.
// About 24k points that change shape as the page scrolls:
// logo → globe → tunnel → glitch portrait of Anil → wordmark.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const SHAPES = { SHIELD: 0, GLOBE: 1, TUNNEL: 2, HACKER: 3, WORDMARK: 4 };

const isMobile = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Seeded random so every visit builds the same shapes ──────────────
let seed = 1337;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;

// ── Sample points from a 2D canvas drawing ───────────────────────────
function sampleCanvas(draw, w, h, count, scale, depthFn) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  draw(ctx, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const pts = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    if (data[(y * w + x) * 4 + 3] > 128) pts.push([x, y, data[(y * w + x) * 4]]);
  }
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const p = pts[Math.floor(rnd() * pts.length)];
    const nx = (p[0] + rnd() * 2 - w / 2) / h;   // normalised by height
    const ny = -(p[1] + rnd() * 2 - h / 2) / h;
    out[i * 3] = nx * scale;
    out[i * 3 + 1] = ny * scale;
    out[i * 3 + 2] = depthFn(nx, ny, p[2] / 255);
  }
  return out;
}

function shieldPath(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - 0.5 * s);
  ctx.lineTo(cx + 0.42 * s, cy - 0.34 * s);
  ctx.lineTo(cx + 0.42 * s, cy - 0.02 * s);
  ctx.bezierCurveTo(cx + 0.42 * s, cy + 0.26 * s, cx + 0.22 * s, cy + 0.42 * s, cx, cy + 0.54 * s);
  ctx.bezierCurveTo(cx - 0.22 * s, cy + 0.42 * s, cx - 0.42 * s, cy + 0.26 * s, cx - 0.42 * s, cy - 0.02 * s);
  ctx.lineTo(cx - 0.42 * s, cy - 0.34 * s);
  ctx.closePath();
}

// The Cyber Guard hat + three bars, sampled from the logo image itself
function buildLogo(n, img) {
  const sx = 20, sy = 80, sw = 550, sh = 268;          // crop: hat and bars, no wordmark text
  const w = 660, h = Math.round(w * sh / sw);
  return sampleCanvas((ctx) => {
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    const id = ctx.getImageData(0, 0, w, h), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2], lum = (r + g + b) / 3;
      if (lum < 70) { d[i + 3] = 0; continue; }
      const blue = b - r > 60;                         // the blue middle bar
      d[i] = blue ? 170 : 255; d[i + 3] = 255;
    }
    ctx.putImageData(id, 0, 0);
  }, w, h, n, 2.7, (x, y, bright) => (rnd() - 0.5) * (bright > 0.8 ? 0.35 : 0.25) + Math.max(0, 0.35 - x * x * 0.4));
}

function buildShield(n) {
  return sampleCanvas((ctx, w, h) => {
    const cx = w / 2, cy = h / 2, s = h * 0.9;
    // outer rim (bright = red channel 255) and inner body (dim = 120)
    ctx.fillStyle = 'rgb(255,0,0)';
    shieldPath(ctx, cx, cy, s); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    shieldPath(ctx, cx, cy + 0.02 * s, s * 0.86); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgb(120,0,0)';
    shieldPath(ctx, cx, cy + 0.035 * s, s * 0.78); ctx.fill();
    // keyhole cut-out, then keyhole rim
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(cx, cy - 0.06 * s, 0.085 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 0.045 * s, cy); ctx.lineTo(cx + 0.045 * s, cy);
    ctx.lineTo(cx + 0.07 * s, cy + 0.2 * s); ctx.lineTo(cx - 0.07 * s, cy + 0.2 * s); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgb(255,0,0)'; ctx.lineWidth = 0.012 * s;
    ctx.beginPath(); ctx.arc(cx, cy - 0.06 * s, 0.1 * s, Math.PI * 0.62, Math.PI * 2.38); ctx.stroke();
  }, 420, 420, n, 4.6, (x, y, bright) => {
    const bulge = Math.max(0, 1 - (x * x * 4 + y * y * 3)) * 0.55;
    return bright > 0.7 ? (rnd() - 0.5) * 0.5 + bulge : (rnd() - 0.5) * 0.18 + bulge * 1.1;
  });
}

function buildGlobe(n) {
  const out = new Float32Array(n * 3);
  const R = 2.25;
  const shell = Math.floor(n * 0.62);
  for (let i = 0; i < shell; i++) {           // fibonacci shell
    const k = i + 0.5;
    const phi = Math.acos(1 - 2 * k / shell), th = Math.PI * (1 + Math.sqrt(5)) * k;
    const r = R + gauss() * 0.02;
    out[i * 3] = Math.cos(th) * Math.sin(phi) * r;
    out[i * 3 + 1] = Math.cos(phi) * r;
    out[i * 3 + 2] = Math.sin(th) * Math.sin(phi) * r;
  }
  // network arcs between random surface points, lifted off the sphere
  const nodes = Array.from({ length: 26 }, () => {
    const u = rnd() * 2 - 1, t = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    return new THREE.Vector3(s * Math.cos(t), u, s * Math.sin(t));
  });
  const a = new THREE.Vector3();
  for (let i = shell; i < n; i++) {
    const p = nodes[Math.floor(rnd() * nodes.length)], q = nodes[Math.floor(rnd() * nodes.length)];
    const t = rnd();
    a.copy(p).lerp(q, t).normalize().multiplyScalar(R * (1 + Math.sin(t * Math.PI) * 0.22 * p.distanceTo(q)));
    out[i * 3] = a.x; out[i * 3 + 1] = a.y; out[i * 3 + 2] = a.z;
  }
  return out;
}

function buildTunnel(n) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const ring = Math.floor(rnd() * 70);
    const z = 6 - ring * 0.32 + gauss() * 0.02;
    const th = rnd() < 0.3 ? Math.round(rnd() * 24) / 24 * Math.PI * 2 : rnd() * Math.PI * 2; // longitudinal rails
    const r = 2.0 + gauss() * 0.04 + (rnd() < 0.06 ? rnd() * 1.2 : 0);
    out[i * 3] = Math.cos(th) * r;
    out[i * 3 + 1] = Math.sin(th) * r;
    out[i * 3 + 2] = z - 3;
  }
  return out;
}

// A Guy Fawkes (Anonymous) mask, drawn in code: the mask glows solid and
// its dark features (eyes, brows, moustache, goatee) are cut out of it.
// Not in use: put buildHacker(N) back in shapes[3] to bring the mask back.
function buildHacker(n) {
  const W = 500, H = 500;
  const MASK = 170, RIM = 255;
  return sampleCanvas((ctx) => {
    const col = (v) => `rgb(${v},0,0)`;
    const cut = (fn) => { ctx.globalCompositeOperation = 'destination-out'; fn(); ctx.globalCompositeOperation = 'source-over'; };
    // the Guy Fawkes mask: wide cheekbones, pointed chin
    const mask = () => {
      ctx.beginPath();
      ctx.moveTo(250, 104);
      ctx.bezierCurveTo(302, 104, 332, 116, 338, 150);
      ctx.bezierCurveTo(345, 192, 347, 240, 338, 272);
      ctx.bezierCurveTo(326, 318, 292, 356, 262, 376);
      ctx.lineTo(238, 376);
      ctx.bezierCurveTo(208, 356, 174, 318, 162, 272);
      ctx.bezierCurveTo(153, 240, 155, 192, 162, 150);
      ctx.bezierCurveTo(168, 116, 198, 104, 250, 104);
      ctx.closePath();
    };
    mask(); ctx.fillStyle = col(MASK); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = col(RIM); ctx.stroke();
    // the dark features are cut out of the glowing mask
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    cut(() => {
      [-1, 1].forEach((sx) => {
        const X = (dx) => 250 + sx * dx;
        // eye holes
        ctx.beginPath(); ctx.ellipse(X(44), 216, 29, 13, sx * 0.14, 0, Math.PI * 2); ctx.fill();
        // arched eyebrows
        ctx.lineWidth = 15;
        ctx.beginPath(); ctx.moveTo(X(12), 186); ctx.quadraticCurveTo(X(42), 156, X(84), 180); ctx.stroke();
        // nostril and smile crease
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(X(4), 292); ctx.quadraticCurveTo(X(14), 296, X(18), 286); ctx.stroke();
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(X(26), 276); ctx.quadraticCurveTo(X(52), 286, X(66), 322); ctx.stroke();
        // moustache, curling up at the tips
        ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(X(2), 304); ctx.bezierCurveTo(X(20), 322, X(50), 326, X(62), 304); ctx.stroke();
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(X(62), 304); ctx.quadraticCurveTo(X(68), 290, X(58), 286); ctx.stroke();
      });
      // smile
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(222, 326); ctx.quadraticCurveTo(250, 336, 278, 326); ctx.stroke();
      // goatee
      ctx.beginPath(); ctx.moveTo(238, 340); ctx.lineTo(262, 340); ctx.lineTo(252, 376); ctx.lineTo(248, 376); ctx.closePath(); ctx.fill();
    });
    ctx.lineCap = 'butt';
  }, W, H, n, 7.2, () => (rnd() - 0.5) * 0.06);   // flat, like the real mask seen front-on
}

// A hooded hacker in side profile with a double-exposure ghost face and
// horizontal glitch bars streaking off it. Original drawing (generic face).
function buildProfile(n) {
  const W = 600, H = 500;
  const HOOD = 90, GHOST = 120, FACE = 170, BAR = 255;
  return sampleCanvas((ctx) => {
    const col = (v) => `rgb(${v},0,0)`;
    const face = (dx, dy) => {
      const P = (x, y) => [x + dx, y + dy];
      ctx.beginPath();
      ctx.moveTo(...P(420, 122));
      ctx.quadraticCurveTo(...P(442, 150), ...P(444, 186));                 // forehead
      ctx.quadraticCurveTo(...P(452, 214), ...P(440, 230));                 // brow → eye notch
      ctx.quadraticCurveTo(...P(448, 246), ...P(458, 266));                 // nose bridge
      ctx.quadraticCurveTo(...P(482, 296), ...P(490, 312));                 // nose tip
      ctx.quadraticCurveTo(...P(482, 326), ...P(464, 324));                 // under the nose
      ctx.quadraticCurveTo(...P(474, 336), ...P(468, 344));                 // upper lip
      ctx.quadraticCurveTo(...P(460, 350), ...P(466, 358));                 // lips
      ctx.quadraticCurveTo(...P(470, 370), ...P(456, 376));                 // lower lip
      ctx.quadraticCurveTo(...P(450, 384), ...P(460, 400));                 // chin
      ctx.quadraticCurveTo(...P(458, 420), ...P(430, 424));                 // under the chin
      ctx.quadraticCurveTo(...P(408, 432), ...P(404, 500));                 // neck
      ctx.lineTo(...P(318, 500));
      ctx.bezierCurveTo(...P(322, 420), ...P(326, 320), ...P(338, 260));    // back of the cheek (hood edge)
      ctx.bezierCurveTo(...P(350, 200), ...P(384, 150), ...P(420, 122));
      ctx.closePath();
    };
    // hood
    ctx.beginPath();
    ctx.moveTo(112, 500);
    ctx.bezierCurveTo(92, 420, 76, 300, 96, 200);
    ctx.bezierCurveTo(120, 100, 200, 40, 290, 36);
    ctx.bezierCurveTo(380, 32, 444, 64, 452, 104);
    ctx.quadraticCurveTo(452, 118, 420, 122);
    ctx.bezierCurveTo(384, 150, 350, 200, 338, 260);
    ctx.bezierCurveTo(326, 320, 322, 420, 318, 500);
    ctx.closePath();
    ctx.fillStyle = col(HOOD); ctx.fill();
    // ghost face, a step behind and to the left (double exposure)
    face(-74, -6); ctx.fillStyle = col(GHOST); ctx.fill();
    // the face, in front
    face(0, 0); ctx.fillStyle = col(FACE); ctx.fill();
    ctx.strokeStyle = col(FACE); ctx.lineWidth = 6; ctx.stroke();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.ellipse(428, 250, 11, 4, 0.2, 0, Math.PI * 2); ctx.fill();          // eye
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(464, 351); ctx.lineTo(448, 352); ctx.stroke(); // mouth
    ctx.globalCompositeOperation = 'source-over';
    // glitch: slice horizontal bands and shove them sideways
    for (let k = 0; k < 7; k++) {
      const y = Math.floor(70 + rnd() * 400), h = 3 + Math.floor(rnd() * 9);
      const dx = Math.round((rnd() < 0.75 ? -1 : 1) * (8 + rnd() * 26));
      const band = ctx.getImageData(0, y, W, h);
      ctx.clearRect(0, y, W, h);
      ctx.putImageData(band, dx, y);
    }
    // glitch: bars streaking off to the left of the head and right of the face
    ctx.fillStyle = col(BAR);
    for (let k = 0; k < 13; k++) {
      const left = rnd() < 0.62;
      const y = Math.floor((left ? 80 : 150) + rnd() * (left ? 260 : 300));
      const h = rnd() < 0.8 ? 2 + Math.floor(rnd() * 3) : 6 + Math.floor(rnd() * 6);
      const len = 50 + rnd() * (left ? 260 : 150);
      const x = left ? 60 + rnd() * 160 : 400 + rnd() * 90;
      ctx.fillRect(left ? x - len * 0.5 : x, y, len, h);
    }
    // hood and ghost face → scan lines, so the real face reads strongest
    const id = ctx.getImageData(0, 0, W, H), d = id.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (d[i + 3] < 128) continue;
      if (Math.abs(d[i] - HOOD) < 12 && y % 10 >= 2) d[i + 3] = 0;
      else if (Math.abs(d[i] - GHOST) < 12 && y % 4 >= 2) d[i + 3] = 0;
    }
    ctx.putImageData(id, 0, 0);
  }, W, H, n, 5.8, (x, y, b) => {
    // layered, not curved: ghost at the back, hood, face in front, bars scattered through
    if (b > 0.9) return (rnd() - 0.5) * 0.5;
    if (b > 0.6) return 0.1 + (rnd() - 0.5) * 0.03;
    if (b > 0.42) return -0.14 + (rnd() - 0.5) * 0.03;
    return -0.02 + (rnd() - 0.5) * 0.04;
  });
}

// Anil's portrait as particles, in the glitch-poster style: lit skin is
// dense and bright, hair and suit are scan lines, a ghost copy sits behind
// to the left (double exposure), bands are sliced sideways and bars streak off.
// Photo: public/media/portrait.jpg (640 × 640, outside the ring is black).
function buildPortrait(n, img) {
  const S = 640, CX = 320, CY = 378, R = 390;          // ring of the original photo, in crop pixels
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, S, S);
  const d = ctx.getImageData(0, 0, S, S).data;

  // candidate pixels with a weight (how likely a particle lands there)
  const skin = [], dark = [];
  for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) {
    if ((x - CX) ** 2 + (y - CY) ** 2 > R * R) continue;
    const i = (y * S + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2], lum = (r + g + b) / 3;
    const fade = Math.min(1, Math.max(0, (610 - y) / 90));   // suit fades out at the bottom
    if (r - b > 12 && lum > 45) skin.push([x, y, lum / 255, Math.min(1, Math.max(0.03, (lum - 45) / 145) ** 2.4) * fade]);
    else if (lum < 33 && y % 8 < 2) dark.push([x, y, lum / 255, 0.6 * fade]);
  }
  // edges (Sobel on brightness): eyes, brows, nose, lips, hairline, jaw, shoulders
  const lumAt = (x, y) => { const i = (y * S + x) * 4; return (d[i] + d[i + 1] + d[i + 2]) / 3; };
  const edge = [];
  for (let y = 4; y < S - 4; y += 2) for (let x = 4; x < S - 4; x += 2) {
    if ((x - CX) ** 2 + (y - CY) ** 2 > (R - 8) ** 2) continue;
    const gx = lumAt(x + 2, y - 2) + 2 * lumAt(x + 2, y) + lumAt(x + 2, y + 2) - lumAt(x - 2, y - 2) - 2 * lumAt(x - 2, y) - lumAt(x - 2, y + 2);
    const gy = lumAt(x - 2, y + 2) + 2 * lumAt(x, y + 2) + lumAt(x + 2, y + 2) - lumAt(x - 2, y - 2) - 2 * lumAt(x, y - 2) - lumAt(x + 2, y - 2);
    const mag = Math.hypot(gx, gy) / 4;
    const fade = Math.min(1, Math.max(0, (610 - y) / 90));
    if (mag > 18) edge.push([x, y, 1, Math.min(1, (mag - 18) / 36) * fade]);
  }
  const pick = (list) => {
    for (let t = 0; t < 40; t++) { const p = list[Math.floor(rnd() * list.length)]; if (rnd() < p[3]) return p; }
    return list[Math.floor(rnd() * list.length)];
  };

  // glitch bands: rows that get shoved sideways
  const bands = Array.from({ length: 9 }, () => ({ y: 60 + rnd() * 560, h: 4 + rnd() * 12, dx: (rnd() < 0.7 ? -1 : 1) * (6 + rnd() * 24) }));
  const shift = (y) => { for (const bd of bands) if (y >= bd.y && y < bd.y + bd.h) return bd.dx; return 0; };
  // bars streaking off the head (mostly to the left) and the face (to the right)
  const bars = Array.from({ length: 16 }, () => {
    const left = rnd() < 0.6;
    const y = left ? 90 + rnd() * 300 : 190 + rnd() * 260;
    return { x: left ? 30 + rnd() * 180 : 400 + rnd() * 100, y, w: 60 + rnd() * (left ? 240 : 170), h: rnd() < 0.75 ? 2 + rnd() * 3 : 6 + rnd() * 8 };
  });

  const out = new Float32Array(n * 3);
  const scale = 7;
  const put = (i, x, y, z) => { out[i * 3] = ((x - S / 2) / S) * scale; out[i * 3 + 1] = (-(y - S / 2) / S) * scale; out[i * 3 + 2] = z; };
  const nBars = Math.floor(n * 0.06), nGhost = Math.floor(n * 0.07);
  for (let i = 0; i < n; i++) {
    if (i < nBars) {                                     // glitch bars
      const bar = bars[Math.floor(rnd() * bars.length)];
      put(i, bar.x + rnd() * bar.w, bar.y + rnd() * bar.h, (rnd() - 0.5) * 0.6);
    } else if (i < nBars + nGhost) {                     // ghost face, behind and to the left
      const p = pick(skin);
      if (Math.floor(p[1]) % 4 >= 2) { i--; continue; }
      put(i, p[0] - 150 + rnd() * 2 + shift(p[1]), p[1] - 8 + rnd() * 2, -0.45 + (rnd() - 0.5) * 0.04);
    } else {
      const m = rnd();
      const fromSkin = m < 0.9;
      const p = m < 0.56 ? pick(edge) : fromSkin ? pick(skin) : pick(dark);
      const bulge = Math.max(0, 1 - ((p[0] - 320) / 130) ** 2 - ((p[1] - 270) / 165) ** 2);
      const z = fromSkin ? p[2] * 0.35 + bulge * 0.45 - 0.05 : -0.08 + bulge * 0.2 + (rnd() - 0.5) * 0.04;
      put(i, p[0] + rnd() * 2 + shift(p[1]), p[1] + rnd() * 2, z + (rnd() - 0.5) * 0.03);
    }
  }
  return out;
}

function buildWordmark(n) {
  const narrow = window.innerWidth / window.innerHeight < 1.1;
  const lines = narrow ? ['CYBER', 'GUARD'] : ['CYBER GUARD'];
  const w = narrow ? 900 : 1800, h = narrow ? 520 : 320;
  return sampleCanvas((ctx) => {
    ctx.fillStyle = 'rgb(255,0,0)';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    try { ctx.fontStretch = 'expanded'; } catch (e) { /* older browsers */ }
    // shrink the font until the widest line fits inside the canvas
    let size = narrow ? 210 : 230;
    const setFont = () => { ctx.font = `900 ${size}px "Archivo Variable", Arial Black, sans-serif`; };
    setFont();
    while (size > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > w * 0.94) { size -= 6; setFont(); }
    lines.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 0.96));
  }, w, h, n, narrow ? 2.7 : 1.3, () => (rnd() - 0.5) * 0.3);
}

// ── Shaders ───────────────────────────────────────────────────────────
const vert = /* glsl */`
  attribute vec3 aS0; attribute vec3 aS1; attribute vec3 aS2; attribute vec3 aS3; attribute vec3 aS4;
  attribute vec4 aRand;
  uniform float uFrom, uTo, uMix, uTime, uSize, uPR, uAlert, uSpread;
  uniform vec3 uMouse;
  varying float vBright; varying float vAlert; varying float vDepth;

  vec3 shape(float i) {
    if (i < 0.5) return aS0; if (i < 1.5) return aS1; if (i < 2.5) return aS2; if (i < 3.5) return aS3; return aS4;
  }
  void main() {
    float d = aRand.x * 0.45;
    float t = clamp((uMix - d) / 0.55, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 a = shape(uFrom), b = shape(uTo);
    vec3 p = mix(a, b, t);
    // turbulence while travelling between shapes
    float travel = sin(t * 3.14159);
    vec3 dir = normalize(aRand.yzw * 2.0 - 1.0 + 0.0001);
    p += dir * travel * (1.4 + aRand.x * 1.6);
    // idle breathing and data shimmer
    p += dir * (0.025 + uSpread) * sin(uTime * (0.6 + aRand.y) + aRand.z * 40.0);

    vec4 world = modelMatrix * vec4(p, 1.0);
    // cursor repulsion in world space
    vec2 m = world.xy - uMouse.xy;
    float md = length(m);
    world.xy += normalize(m + 0.0001) * smoothstep(1.25, 0.0, md) * 0.55 * uMouse.z;

    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;
    float flick = 0.75 + 0.25 * sin(uTime * 3.0 + aRand.w * 60.0);
    gl_PointSize = uSize * (0.55 + aRand.y * 0.9) * uPR * (8.0 / -mv.z) * (1.0 + travel * 0.6);
    vBright = flick * (0.55 + aRand.z * 0.45) + travel * 0.5;
    vAlert = uAlert * step(0.35, aRand.w);
    vDepth = clamp((-mv.z - 3.0) / 12.0, 0.0, 1.0);
  }`;

const frag = /* glsl */`
  uniform vec3 uCyan, uWhite, uRed;
  varying float vBright; varying float vAlert; varying float vDepth;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float core = smoothstep(0.5, 0.0, r);
    core = pow(core, 1.8);
    vec3 col = mix(uCyan, uWhite, smoothstep(0.85, 1.25, vBright));
    col = mix(col, uRed, vAlert);
    float alpha = core * vBright * (1.0 - vDepth * 0.65);
    gl_FragColor = vec4(col * alpha, alpha);
  }`;

// Chromatic aberration + vignette, spikes on "glitch"
const LensShader = {
  uniforms: { tDiffuse: { value: null }, uAmount: { value: 0.0012 }, uGlitch: { value: 0 }, uTime: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uAmount, uGlitch, uTime; varying vec2 vUv;
    float h(float n){ return fract(sin(n) * 43758.5453); }
    void main(){
      vec2 uv = vUv;
      float band = step(0.5, h(floor(uv.y * 38.0) + floor(uTime * 24.0)));
      uv.x += (h(floor(uv.y * 90.0) + uTime) - 0.5) * 0.06 * uGlitch * band;
      vec2 off = (uv - 0.5) * (uAmount + uGlitch * 0.02);
      vec4 c = texture2D(tDiffuse, uv);
      c.r = texture2D(tDiffuse, uv + off).r;
      c.b = texture2D(tDiffuse, uv - off).b;
      float vig = 1.0 - smoothstep(0.35, 1.15, length(vUv - 0.5));
      vec3 lin = max(c.rgb * vig, 0.0);
      // linear → sRGB (this pass writes straight to the screen)
      vec3 srgb = mix(lin * 12.92, 1.055 * pow(lin, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, lin));
      gl_FragColor = vec4(srgb, 1.0);
    }`,
};

// ── Scene ────────────────────────────────────────────────────────────
export function createScene(canvas, opts = {}) {
  // Phones: 1x pixel ratio everywhere and fewer particles. The 3D is a soft
  // glowing background, so the lower resolution isn't visible, but the GPU
  // does roughly half the work.
  const N = isMobile ? 10000 : 24000;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const pr = isMobile ? 1 : Math.min(window.devicePixelRatio, 1.75);
  renderer.setPixelRatio(pr);
  renderer.setClearColor(0x000000, 1); // pure black: the lens pass applies sRGB itself

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  const geo = new THREE.BufferGeometry();
  const shapes = [opts.logo ? buildLogo(N, opts.logo) : buildShield(N), buildGlobe(N), buildTunnel(N), opts.portrait ? buildPortrait(N, opts.portrait) : buildProfile(N), buildWordmark(N)];
  geo.setAttribute('position', new THREE.BufferAttribute(shapes[0].slice(), 3));
  shapes.forEach((s, i) => geo.setAttribute('aS' + i, new THREE.BufferAttribute(s, 3)));
  const rand = new Float32Array(N * 4);
  for (let i = 0; i < rand.length; i++) rand[i] = rnd();
  geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20);

  const uniforms = {
    uFrom: { value: 0 }, uTo: { value: 0 }, uMix: { value: 1 },
    uTime: { value: 0 }, uSize: { value: isMobile ? 6.4 : 4.6 }, uPR: { value: isMobile ? 1 : Math.min(pr, 1.5) },
    uAlert: { value: 0 }, uSpread: { value: 0 },
    uMouse: { value: new THREE.Vector3(99, 99, 0) },
    uCyan: { value: new THREE.Color('#5aa8ff') }, uWhite: { value: new THREE.Color('#eef5ff') }, uRed: { value: new THREE.Color('#ff2e3b') },
  };
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, uniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  const group = new THREE.Group();
  group.add(points);
  scene.add(group);

  // background dust for depth
  const dustN = isMobile ? 600 : 1400;
  const dust = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dust[i * 3] = (rnd() - 0.5) * 40; dust[i * 3 + 1] = (rnd() - 0.5) * 24; dust[i * 3 + 2] = -rnd() * 30 - 2; }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const dustPts = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0x24508a, size: 0.05, transparent: true, opacity: 0.7, depthWrite: false }));
  scene.add(dustPts);

  // post-processing
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(isMobile ? 1 : Math.min(pr, 1.5));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), isMobile ? 0.7 : 0.8, 0.4, 0.18);
  if (isMobile) {
    // glow is blurry anyway: compute it at half size on phones (a quarter of the pixels)
    const bloomSize = bloom.setSize.bind(bloom);
    bloom.setSize = (w, h) => bloomSize(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2)));
  }
  composer.addPass(bloom);
  const lens = new ShaderPass(LensShader);
  composer.addPass(lens);

  // state driven from the page
  const state = {
    target: 0, camZ: 10, camY: 0, offsetX: 0, spin: 0, alert: 0, tunnelSpeed: 0,
  };
  const mouse = new THREE.Vector2(0, 0), mouseSmooth = new THREE.Vector2();
  let mouseActive = 0;

  function setShape(i) {
    if (i === state.target) return;
    // if mid-transition, start from whichever shape is closer
    const from = uniforms.uMix.value > 0.5 ? uniforms.uTo.value : uniforms.uFrom.value;
    uniforms.uFrom.value = from;
    uniforms.uTo.value = i;
    uniforms.uMix.value = 0;
    state.target = i;
    // flat shapes face the camera: drop whole turns left over from spinning shapes
    if (i !== SHAPES.GLOBE && i !== SHAPES.TUNNEL) state.spin = Math.round(group.rotation.y / (Math.PI * 2)) * Math.PI * 2;
    glitch(0.2);
  }
  let glitchV = 0;
  function glitch(a = 1) { glitchV = Math.max(glitchV, a); }

  // Sized from the canvas's CSS box (100vh = the large viewport on phones), so
  // the address bar sliding in and out while scrolling doesn't trigger a costly rebuild.
  let viewW = 0, viewH = 0;
  function resize() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    if (w === viewW && h === viewH) return;
    viewW = w; viewH = h;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    // keep shapes in frame on narrow screens
    camera.fov = w / h < 0.8 ? 52 : w / h < 1.2 ? 42 : 35;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  window.addEventListener('pointermove', (e) => {
    mouse.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    mouseActive = e.pointerType === 'mouse' ? 1 : 0;
  }, { passive: true });

  const clock = new THREE.Clock();
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  let running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { clock.getDelta(); loop(); } });

  // Safety net for slow phones: if frames keep taking longer than ~28 ms, turn the glow off.
  let slowFrames = 0, sampled = 0;
  function loop() {
    if (!running) return;
    requestAnimationFrame(loop);
    const rawDt = clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    if (isMobile && bloom.enabled && sampled < 600) {
      sampled++;
      slowFrames = rawDt > 0.028 && rawDt < 0.5 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 45) bloom.enabled = false;
    }
    const t = clock.elapsedTime;
    uniforms.uTime.value = t;
    lens.uniforms.uTime.value = t;

    // morph progress
    if (uniforms.uMix.value < 1) uniforms.uMix.value = Math.min(1, uniforms.uMix.value + dt * (reduced ? 2 : 0.62));

    mouseSmooth.lerp(mouse, 1 - Math.pow(0.001, dt));
    ray.setFromCamera(mouseSmooth, camera);
    ray.ray.intersectPlane(plane, hit);
    uniforms.uMouse.value.set(hit.x, hit.y, THREE.MathUtils.lerp(uniforms.uMouse.value.z, mouseActive, 0.05));

    // per-shape motion
    const tgt = state.target;
    const spinRate = tgt === SHAPES.GLOBE ? 0.18 : tgt === SHAPES.TUNNEL ? 0 : 0;
    state.spin += dt * (reduced ? spinRate * 0.3 : spinRate);
    const sway = tgt === SHAPES.SHIELD ? Math.sin(t * 0.35) * 0.28 : tgt === SHAPES.HACKER ? Math.sin(t * 0.4) * 0.12 : tgt === SHAPES.WORDMARK ? Math.sin(t * 0.35) * 0.1 : 0;
    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, state.spin + sway + mouseSmooth.x * 0.25, 0.06);
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, 0 - mouseSmooth.y * 0.15, 0.06);
    group.rotation.z += dt * state.tunnelSpeed * (tgt === SHAPES.TUNNEL ? 1 : 0);
    if (tgt !== SHAPES.TUNNEL) group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, Math.round(group.rotation.z / (Math.PI * 2)) * Math.PI * 2, 0.04);
    group.position.x = THREE.MathUtils.lerp(group.position.x, state.offsetX, 0.05);

    camera.position.z = THREE.MathUtils.lerp(camera.position.z, state.camZ, 0.06);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, state.camY, 0.06);
    camera.lookAt(group.position.x * 0.5, camera.position.y * 0.6, 0);

    uniforms.uAlert.value = THREE.MathUtils.lerp(uniforms.uAlert.value, state.alert, 0.05);
    dustPts.rotation.y = t * 0.01;
    // glitch profile: random RGB-split flickers, like a corrupted signal
    if (tgt === SHAPES.HACKER && !reduced && Math.random() < dt * 0.25) glitch(0.15 + Math.random() * 0.2);
    glitchV *= Math.pow(0.02, dt);
    lens.uniforms.uGlitch.value = glitchV;

    composer.render();
  }
  loop();

  // world units per CSS pixel at the target plane, for scroll-locked motion
  const unitsPerPx = () => (2 * state.camZ * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / (viewH || window.innerHeight);

  return { state, setShape, glitch, uniforms, composer, bloom, lens, renderer, unitsPerPx };
}
