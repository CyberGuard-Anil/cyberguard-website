// The white hat from the Cyber Guard logo, as a real 3D object.
// It sits on Anil's head, can be tossed or dragged, and travels down the page
// to land on whichever bar is selected, the way it sits in the logo.
//
// It draws into one small canvas and only while something is moving,
// so it costs nothing on a phone when the page is still.
import {
  AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, DirectionalLight, DoubleSide,
  Group, HemisphereLight, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, RepeatWrapping,
  Scene, TubeGeometry, Vector3, WebGLRenderer,
} from 'three';

const TAU = Math.PI * 2;
const VIEW = 5.2;     // world units shown across the canvas
const BRIM = 4;       // brim width in world units
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

// Build a surface from a (row, column) -> [x, y, z] function; columns wrap around.
function surface(rows, cols, fn) {
  const pos = new Float32Array((rows + 1) * (cols + 1) * 3), uv = new Float32Array((rows + 1) * (cols + 1) * 2), idx = [];
  let k = 0, q = 0;
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const p = fn(i / rows, (j / cols) * TAU);
    pos[k++] = p[0]; pos[k++] = p[1]; pos[k++] = p[2];
    uv[q++] = (j / cols) * 6; uv[q++] = (i / rows) * 2;
    if (i < rows && j < cols) { const a = i * (cols + 1) + j, b = a + cols + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const H = 1.3;
// Crown wall: tapers towards the top, pinched at the front
function crownAt(v, a, grow = 0) {
  const r = lerp(1.08, 0.8, Math.pow(v, 1.15)) + grow;
  const z = Math.sin(a), x = Math.cos(a);
  const pinch = 1 - 0.2 * Math.pow(Math.max(0, z), 2) * v * v;
  return [x * r * pinch, v * H * 0.94, z * r * 1.14];
}
// Crown top: rounded shoulder and a crease down the middle, like the notch in the logo
function topAt(t, a) {
  const e = crownAt(1, a), s = 1 - t;
  const x = e[0] * s, z = e[2] * s;
  const shoulder = 0.13 * Math.sin(Math.min(1, t * 3) * Math.PI / 2);
  const crease = 0.36 * Math.exp(-((x / 0.24) ** 2)) * smooth(clamp(t * 3.2));
  return [x, H * 0.94 + shoulder - crease, z];
}
// Brim: curls up at the sides, dips at the front and back
function brimAt(t, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [
    c * lerp(1.06, BRIM / 2, t),
    0.46 * Math.pow(Math.abs(c), 2.6) * Math.pow(t, 1.7) - 0.24 * s * s * t,
    s * lerp(1.2, 1.9, t),
  ];
}

function felt() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), d = x.createImageData(128, 128);
  for (let i = 0; i < d.data.length; i += 4) { const v = 118 + Math.random() * 40; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0);
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(3, 3);
  return t;
}

function buildHat() {
  const white = new MeshStandardMaterial({ color: 0xf6f5f1, roughness: 0.96, metalness: 0, side: DoubleSide, bumpMap: felt(), bumpScale: 0.6 });
  const ink = new MeshStandardMaterial({ color: 0x101214, roughness: 0.75, side: DoubleSide });
  const g = new Group();
  const add = (geo, mat) => { const m = new Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  add(surface(20, 72, (v, a) => crownAt(v, a)), white);
  add(surface(22, 72, topAt), white);
  add(surface(16, 96, brimAt), white);
  add(surface(4, 72, (v, a) => { const p = crownAt(v * 0.2, a, 0.022); p[1] += 0.015; return p; }), ink);
  const edge = []; for (let i = 0; i < 96; i++) edge.push(new Vector3(...brimAt(1, (i / 96) * TAU)));
  add(new TubeGeometry(new CatmullRomCurve3(edge, true), 160, 0.032, 6, true), white);
  return g;
}

export function createHat({ canvas, docks, hit, hint, shade, reduced }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const cam = new PerspectiveCamera(2 * Math.atan(VIEW / 2 / 15) * 180 / Math.PI, 1, 1, 40);
  cam.position.set(0, 0, 15);
  scene.add(new HemisphereLight(0xffffff, 0x6f8cab, 1.35), new AmbientLight(0xffffff, 0.2));
  const key = new DirectionalLight(0xfffaf0, 2.1);
  key.position.set(-7, 7, 5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0015; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 });
  scene.add(key);
  const hat = buildHat();
  const pivot = new Group(); pivot.add(hat); scene.add(pivot);

  // ── Where each dock is, in page coordinates ──
  let spots = {}, active = 'phone', buf = 0;
  function measure() {
    const sx = window.scrollX, sy = window.scrollY;
    spots = {};
    for (const [name, el] of Object.entries(docks)) {
      const r = el.getBoundingClientRect();
      if (r.width) spots[name] = { x: r.left + sx + r.width / 2, y: r.top + sy + r.height / 2, w: r.width };
    }
    const w = Math.max(...Object.values(spots).map((s) => s.w)) * VIEW / BRIM;
    const px = Math.round(Math.min(1100, w * Math.min(2, window.devicePixelRatio || 1)));
    if (px !== buf) { buf = px; renderer.setSize(px, px, false); }
    wake();
  }

  // Pose at rest for the current scroll position
  const HEAD = { rx: 0.06, ry: 0, rz: -0.05 }, BAR = { rx: 0.2, ry: 0, rz: 0.02 }, BACK = { rx: 0.1, ry: Math.PI * 0.82, rz: 0.06 };
  function rest() {
    const a = spots.head, b = spots[active] || a, c = spots.back, y = window.scrollY, vh = window.innerHeight;
    if (!a) return null;
    if (c && y + vh > c.y + 60 && y > b.y) return { ...c, ...BACK, where: 'back' };
    const s0 = Math.min(vh * 0.12, 90), s1 = Math.max(s0 + 200, b.y - vh * 0.6);
    let p = clamp((y - s0) / (s1 - s0));
    if (reduced) p = p > 0.5 ? 1 : 0;
    const e = smooth(p), arc = Math.sin(p * Math.PI);
    return {
      x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) - arc * vh * 0.06, w: lerp(a.w, b.w, e),
      rx: lerp(HEAD.rx, BAR.rx, e) + arc * 0.5, ry: e * TAU, rz: lerp(HEAD.rz, BAR.rz, e) + arc * 0.35,
      where: p <= 0.01 ? 'head' : p >= 0.99 ? 'bar' : 'air',
    };
  }

  // ── Motion on top of the resting pose ──
  const off = { x: 0, y: 0, rx: 0, rz: 0 };
  let tween = null, dragging = false, raf = 0, lastWhere = '';
  function run(ms, fn, done) {
    if (reduced) { Object.assign(off, { x: 0, y: 0, rx: 0, rz: 0 }); done?.(); return wake(); }
    tween = { t0: performance.now(), ms, fn, done }; wake();
  }
  const bounce = (t) => (t < 0.62 ? (t / 0.62) ** 2 : 1 - 0.1 * Math.sin(((t - 0.62) / 0.38) * Math.PI) * (1 - t));
  function drop(h = 520) {
    run(900, (t) => { off.y = -h * (1 - bounce(t)); off.rz = 0.5 * (1 - bounce(t)); off.rx = 0; off.x = 0; });
  }
  function toss() {
    if (tween || dragging) return;
    const h = Math.min(260, window.innerHeight * 0.3), dir = Math.random() < 0.5 ? -1 : 1;
    run(950, (t) => { off.y = -h * 4 * t * (1 - t); off.rx = -TAU * smooth(t); off.rz = dir * 0.35 * Math.sin(t * Math.PI); off.x = dir * 26 * Math.sin(t * Math.PI); });
  }
  function back() {
    const s = { ...off };
    run(620, (t) => { const k = 1 - smooth(t); off.x = s.x * k; off.y = s.y * k - Math.sin(t * Math.PI) * 60; off.rz = s.rz * k; off.rx = s.rx * k; });
  }
  function hopTo(name) {
    if (name === active) return;
    const a = spots[active], b = spots[name]; active = name;
    if (!a || !b || rest()?.where === 'back') return wake();
    const dx = a.x - b.x, dy = a.y - b.y;
    run(560, (t) => { const k = 1 - smooth(t); off.x = dx * k; off.y = dy * k - Math.sin(t * Math.PI) * 90; off.rz = -0.4 * Math.sin(t * Math.PI); off.rx = 0; });
  }

  function frame(now) {
    raf = 0;
    if (tween) {
      const t = clamp((now - tween.t0) / tween.ms); tween.fn(t);
      if (t >= 1) { const d = tween.done; tween = null; Object.assign(off, { x: 0, y: 0, rx: 0, rz: 0 }); d?.(); }
    }
    const p = rest(); if (!p) return;
    if (p.where === 'back' && lastWhere !== 'back') { lastWhere = 'back'; drop(260); }
    lastWhere = p.where;
    const size = p.w * VIEW / BRIM, x = p.x + off.x, y = p.y + off.y;
    canvas.style.width = canvas.style.height = size + 'px';
    canvas.style.transform = `translate3d(${x - size / 2}px, ${y - size / 2}px, 0)`;
    pivot.rotation.set(p.rx + off.rx, p.ry, p.rz + off.rz, 'ZXY');
    if (shade) shade.style.opacity = p.where === 'head' ? String(clamp(1 - Math.hypot(off.x, off.y) / 70)) : '0';
    const vis = y + size / 2 > window.scrollY && y - size / 2 < window.scrollY + window.innerHeight;
    if (vis) renderer.render(scene, cam);
    if (tween) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }

  // ── Input: tap or Enter tosses it, a mouse can pick it up ──
  let start = null;
  hit.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || reduced) return;
    start = { x: e.clientX, y: e.clientY, moved: false }; hit.setPointerCapture(e.pointerId);
  });
  hit.addEventListener('pointermove', (e) => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!dragging && Math.hypot(dx, dy) < 5) return;
    dragging = start.moved = true; tween = null;
    off.x = dx; off.y = dy; off.rz = clamp(-dx / 500, -0.6, 0.6); off.rx = clamp(dy / 600, -0.5, 0.5); wake();
  });
  const end = () => { if (!start) return; const m = start.moved; start = null; dragging = false; if (m) { hit.dataset.dragged = '1'; back(); say(); } };
  hit.addEventListener('pointerup', end); hit.addEventListener('pointercancel', end);
  hit.addEventListener('click', () => { if (hit.dataset.dragged) { delete hit.dataset.dragged; return; } toss(); say(); });

  const LINES = ['White hat. Obviously.', 'Again?', 'Less hat, more hacking.', 'Fine. One more time.'];
  let said = 0;
  function say() { if (hint) hint.textContent = LINES[said++ % LINES.length]; }

  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', measure);
  new ResizeObserver(measure).observe(document.body);
  measure();
  return { hopTo, measure, drop, toss };
}
