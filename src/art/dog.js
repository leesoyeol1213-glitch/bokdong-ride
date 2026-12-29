// 누룽지: 누룽지색 털, 크림색 주둥이와 배, 처진 귀, 말린 꼬리, 빨간 목줄. 간절하고 귀여운 눈.
import { Builder, mix, ss, lerp, clay, createLimbs } from './clay.js';

const Y = 0xf0b45e, YL = 0xffd08a, YD = 0xc27c30, W = 0xfff4de, WD = 0xe6cba2, K = 0x2a1814, RED = 0xe8443c;
const RX = 0.2, RY = 0.185, RZ = 0.2; // 머리 반지름
const face = (y, z, off = 0) => { const q = Math.max(0.001, 1 - (y / RY) ** 2 - (z / RZ) ** 2), x = RX * Math.sqrt(q), nx = x / RX ** 2, ny = y / RY ** 2, nz = z / RZ ** 2, l = Math.hypot(nx, ny, nz); return [x + nx / l * off, y + ny / l * off, z + nz / l * off]; };
const dot = (b, y, z, rz, ry, c, off, bulge = 0, n = 22) => b.grid(n, 4, (i, j) => { const a = i / n * Math.PI * 2, r = j / 4; return face(y + Math.sin(a) * ry * r, z + Math.cos(a) * rz * r, off + bulge * (1 - r * r)); }, c, { wrap: true });
const curve = (p, k = 4) => { const o = []; for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; o.push(b.map((_, m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t))); } o.push(p[p.length - 1]); return o; };
const wire = (b, q, r, c, pts = curve(q)) => b.path(pts, pts.map((_, i) => r * lerp(0.5, 1, Math.sin(i / (pts.length - 1) * Math.PI))), 8, c, { up: [1, 0, 0] });

function headShape(b) {
  b.sph(0, 0, 0, RX, RY, RZ, YL, Y, { d: 4 });
  // 크림색 주둥이와 볼
  b.sph(0.125, -0.066, 0, 0.128, 0.082, 0.108, W, WD, { d: 3 }); for (const s of [-1, 1]) b.sph(0.1, -0.076, s * 0.062, 0.1, 0.068, 0.082, W, WD, { d: 3 });
  b.sph(0.236, -0.028, 0, 0.032, 0.027, 0.04, 0x54342c, K, { d: 3 }); b.sph(0.255, -0.015, -0.01, 0.007, 0.006, 0.01, 0xffffff, 0xffffff, { d: 1 });
  for (const s of [-1, 1]) dot(b, 0.085, s * 0.07, 0.024, 0.018, W, 0.001, 0.005);
}
function eyes(b, kind) {
  for (const s of [-1, 1]) {
    const z = s * 0.088, y = 0.018;
    if (kind === 'arc') { wire(b, [[-0.034, -0.012], [-0.018, 0.008], [0, 0.015], [0.018, 0.008], [0.034, -0.012]].map(([a, h]) => face(y + h, z + a, 0.004)), 0.0085, K); continue; }
    if (kind === 'shut') { wire(b, [[-0.034, 0.006], [0, -0.008], [0.034, 0.006]].map(([a, h]) => face(y + h, z + a, 0.004)), 0.0085, K); continue; }
    const k = kind === 'wide' ? 1.18 : 1; dot(b, y, z, 0.035 * k, 0.043 * k, K, 0.001, 0.009); dot(b, y - 0.018 * k, z, 0.022 * k, 0.017 * k, 0x7a4426, 0.0085, 0, 14);
    dot(b, y + 0.017 * k, z - 0.011, 0.0125 * k, 0.0145 * k, 0xffffff, 0.0105, 0, 14); dot(b, y - 0.018 * k, z + 0.012, 0.0062, 0.0075, 0xffffff, 0.0105, 0, 10);
  }
}
function rest(b, m) { // 눈썹(짙은 털)과 입
  const [i, o] = { normal: [0.093, 0.082], happy: [0.1, 0.092], surprised: [0.118, 0.108], determined: [0.076, 0.096], sad: [0.118, 0.078] }[m];
  for (const s of [-1, 1]) wire(b, [face(i, s * 0.04, 0.008), face((i + o) / 2 + 0.007, s * 0.07, 0.008), face(o, s * 0.1, 0.008)], 0.01, YD);
  const mz = (z, y) => { const q = Math.max(0.01, 1 - ((y + 0.07) / 0.086) ** 2 - (z / 0.135) ** 2); return [0.115 + 0.137 * Math.sqrt(q), y, z]; };
  if (m === 'happy' || m === 'surprised' || m === 'determined') {
    const w = m === 'happy' ? 0.05 : 0.034, d = m === 'happy' ? 0.052 : 0.036, y0 = -0.086;
    b.grid(20, 4, (i2, j) => { const a = i2 / 20 * Math.PI * 2, r = j / 4, z = Math.cos(a) * w * r, y = y0 + Math.sin(a) * (Math.sin(a) > 0 ? 0.01 : d) * r, p = mz(z, y); p[0] += 0.004; return p; }, 0x8e2a30, { wrap: true });
    if (m === 'happy') b.path([mz(0, y0 - 0.02), [0.262, y0 - 0.052, 0], [0.252, y0 - 0.088, 0]], [[0.01, 0.024], [0.01, 0.027], [0.008, 0.02]], 10, 0xff8d92, { up: [0, 0, 1] });
  }
  const t = m === 'sad' ? -1 : 1; wire(b, [[-0.056, 0.016 * t], [-0.03, -0.008 * t], [0, 0.012 * t], [0.03, -0.008 * t], [0.056, 0.016 * t]].map(([z, y]) => { const p = mz(z, -0.088 + y); p[0] += 0.004; return p; }), 0.0068, 0x5a2e22);
  wire(b, [[0, -0.05], [0, -0.066], [0, -0.078]].map(([z, y]) => { const p = mz(z, y); p[0] += 0.003; return p; }), 0.006, 0x5a2e22);
}
const EYES = { normal: 'open', happy: 'arc', surprised: 'wide', determined: 'open', sad: 'open' };
const ear = (b) => { const P = curve([[0, 0.0, -0.01], [-0.008, 0.024, 0.045], [-0.004, -0.02, 0.09], [0.008, -0.1, 0.1], [0.014, -0.16, 0.086]]), R = curve([[0.045, 0.026], [0.07, 0.03], [0.08, 0.03], [0.07, 0.028], [0.036, 0.02]]); b.path(P, R, 16, P.map((_, i) => mix(mix(Y, YD, ss(0, 5, i)), K, i / 16 * 0.22)), { up: [0, 1, 0] }); };

function dogHead(THREE, mat, parent) {
  const g = new THREE.Group(), geo = (fn) => { const b = new Builder(5); fn(b); return b.geometry(THREE); }, add = (q, p = g) => { const m = new THREE.Mesh(q, mat); m.castShadow = true; p.add(m); return m; };
  add(geo(headShape)); parent.add(g);
  const cache = {}, eye = add(), mouth = add(), eg = geo(ear);
  const ears = [1, -1].map((s) => { const m = add(eg), p = new THREE.Group(); p.position.set(-0.025, 0.125, s * 0.12); p.scale.z = 1; if (s < 0) { m.geometry = geo((b) => { ear(b); for (let i = 0; i < b.n; i++) { b.pos[i * 3 + 2] *= -1; b.nor[i * 3 + 2] *= -1; } for (let i = 0; i < b.ni; i += 3) { const t = b.idx[i + 1]; b.idx[i + 1] = b.idx[i + 2]; b.idx[i + 2] = t; } }); } p.add(m); g.add(p); return p; });
  let mood = '', closed = false; const show = () => { const k = closed && EYES[mood] !== 'arc' ? 'shut' : EYES[mood]; eye.geometry = cache['e' + k] ||= geo((b) => eyes(b, k)); };
  return { g, ears, setMood(m) { if (!EYES[m]) m = 'normal'; if (m === mood) return; mood = m; show(); mouth.geometry = cache['m' + m] ||= geo((b) => rest(b, m)); }, blink(t) { const c = t > 0 && t % 3.1 < 0.12; if (c !== closed) { closed = c; show(); } }, free() { for (const k in cache) cache[k].dispose(); } };
}
const curl = (b) => { const P = [], R = []; for (let i = 0; i <= 10; i++) { const a = -0.5 + i / 10 * 4.4, r = lerp(0.12, 0.05, i / 10); P.push([-0.02 - Math.cos(a) * r + 0.1, 0.09 + Math.sin(a) * r, i * 0.003]); R.push(lerp(0.05, 0.034, i / 10)); } b.path(P, R, 12, P.map((_, i) => mix(Y, W, ss(5, 9, i)))); };
const legRings = [{ t: -0.12, r: 0.03, c: Y }, { t: 0, r: 0.066, c: Y }, { t: 0.35, r: 0.068, c: Y }, { t: 0.75, r: 0.052, c: Y }, { t: 1, r: 0.047, c: Y }, { t: 1.25, r: 0.044, c: mix(Y, W, 0.6) }, { t: 1.6, r: 0.042, c: W }, { t: 2, r: 0.042, c: W }];
const paw = (b) => { b.sph(0.026, 0.005, 0, 0.062, 0.036, 0.05, W, WD, { d: 2 }); for (const z of [-0.024, 0, 0.024]) b.sph(0.07, 0.0, z, 0.02, 0.022, 0.016, W, WD, { d: 1 }); };

// 달리는 누룽지. 원점 = 발 닿는 땅, +X = 달리는 방향
export function createDog(THREE, { U } = {}) {
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const mat = clay(THREE, { U, wrap: 0.28, rim: 0.3, gloss: 0.04 }), mesh = (fn, p) => { const b = new Builder(5); fn(b); const m = new THREE.Mesh(b.geometry(THREE), mat); m.castShadow = true; p.add(m); return m; };
  mesh((b) => {
    b.path([[-0.3, 0.0, 0], [-0.18, 0.015, 0], [0, 0.0, 0], [0.16, 0.012, 0], [0.27, 0.03, 0]], [[0.13, 0.125], [0.165, 0.155], [0.155, 0.15], [0.185, 0.17], [0.15, 0.14]], 22, [Y, YL, YL, YL, Y]);
    b.sph(0.1, -0.055, 0, 0.27, 0.135, 0.132, W, WD, { d: 3 }); b.sph(0.29, 0.0, 0, 0.09, 0.13, 0.115, W, WD, { d: 3 });
    b.path([[0.22, 0.06, 0], [0.34, 0.17, 0], [0.42, 0.27, 0]], [0.14, 0.122, 0.12], 18, Y);
    b.in(0.345, 0.17, 0, () => { b.path(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * Math.PI * 2; return [Math.cos(a) * 0.126, 0, Math.sin(a) * 0.126]; }), [...Array(25)].map(() => [0.013, 0.024]), 8, RED, { closed: true, up: [0, 1, 0] }); b.sph(0.146, -0.022, 0, 0.022, 0.026, 0.026, 0xffe07a, 0xc9921f, { d: 2 }); }, { rz: -0.7 });
  }, body);
  const H = dogHead(THREE, mat, body); H.g.position.set(0.44, 0.33, 0);
  const tail = mesh(curl, body); tail.position.set(-0.4, 0.04, 0);
  const limbs = createLimbs(THREE, mat, Array(4).fill([legRings, 12, 0.4])), pb = new Builder(5); paw(pb); const paws = new THREE.InstancedMesh(pb.geometry(THREE), mat, 4), pm = new THREE.Matrix4(); paws.castShadow = true; paws.frustumCulled = false; body.add(limbs.mesh, paws);
  const legs = [[0.2, 0.085, 0, 1], [0.2, -0.085, 0.55, 1], [-0.24, 0.085, 2.7, -1], [-0.24, -0.085, 3.2, -1]].map(([x, z, p, f], i) => ({ x, z, p, f, i, set: limbs.sets[i] }));
  let t = 0, clock = 0; H.setMood('sad');
  function update(dt) {
    dt = Math.min(dt, 0.05); t += dt * 15; clock += dt; H.blink(clock);
    body.position.y = 0.47 + Math.max(0, Math.sin(t)) * 0.16; body.rotation.z = Math.sin(t + 0.9) * 0.16;
    for (const l of legs) { // 앞뒤로 휘젓고, 앞으로 올 때 무릎을 접는다
      const a = Math.sin(t + l.p) * 0.95, fold = Math.max(0, Math.cos(t + l.p)) * 1.1 + 0.12, hx = l.x, hy = -0.08, kx = hx + Math.sin(a) * 0.17, ky = hy - Math.cos(a) * 0.17, b = a - fold * 0.9 * (l.f > 0 ? 1 : 0.8), fx = kx + Math.sin(b) * 0.165, fy = ky - Math.cos(b) * 0.165;
      l.set(hx, hy, l.z, kx, ky, l.z * 1.05, fx, fy, l.z); paws.setMatrixAt(l.i, pm.makeRotationZ(b * 0.9).setPosition(fx, fy, l.z));
    } paws.instanceMatrix.needsUpdate = true;
    H.g.rotation.set(0, -0.28, -Math.sin(t + 0.6) * 0.14 + 0.06);
    H.ears.forEach((e, i) => { const s = i ? -1 : 1; e.rotation.set(s * (-0.5 - Math.sin(t) * 0.45), 0, -0.25 - Math.sin(t + 1) * 0.3); });
    tail.rotation.set(Math.sin(t * 1.7) * 0.5, 0, Math.sin(t + 2) * 0.2);
  }
  update(0);
  return { group, update, setMood: H.setMood };
}

// 앉아 있는 누룽지(대화 초상화, 길가)
export function createDogPortrait(THREE, { U } = {}) {
  const group = new THREE.Group(), body = new THREE.Group(), mat = clay(THREE, { U, wrap: 0.3, rim: 0.3, gloss: 0.04 }), B = new Builder(5); group.add(body);
  B.path([[-0.17, 0.13, 0], [-0.12, 0.2, 0], [-0.05, 0.32, 0], [0.0, 0.42, 0], [0.02, 0.5, 0]], [[0.12, 0.13], [0.17, 0.18], [0.155, 0.165], [0.125, 0.135], [0.1, 0.108]], 24, [YD, Y, Y, YL, YL]);
  B.sph(0.035, 0.31, 0, 0.1, 0.15, 0.118, W, WD, { d: 3 });
  for (const s of [-1, 1]) {
    B.path([[0.035, 0.34, s * 0.085], [0.06, 0.2, s * 0.085], [0.065, 0.05, s * 0.082]], [0.062, 0.048, 0.044], 14, [Y, mix(Y, W, 0.55), W]); B.in(0.065, 0.034, s * 0.082, () => paw(B));
    B.sph(-0.06, 0.13, s * 0.155, 0.135, 0.12, 0.075, YL, Y, { d: 3 }); B.in(0.05, 0.032, s * 0.175, () => paw(B));
  }
  B.in(0.018, 0.475, 0, () => { B.path(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * Math.PI * 2; return [Math.cos(a) * 0.112, 0, Math.sin(a) * 0.12]; }), [...Array(25)].map(() => [0.013, 0.022]), 8, RED, { closed: true, up: [0, 1, 0] }); B.sph(0.128, -0.026, 0, 0.022, 0.027, 0.027, 0xffe07a, 0xc9921f, { d: 2 }); }, { rz: -0.12 });
  const bm = new THREE.Mesh(B.geometry(THREE), mat); bm.castShadow = true; body.add(bm);
  const tb = new Builder(5); curl(tb); const tail = new THREE.Mesh(tb.geometry(THREE), mat); tail.castShadow = true; tail.position.set(-0.27, 0.12, 0.02); body.add(tail);
  const H = dogHead(THREE, mat, body); H.g.position.set(0.045, 0.665, 0); let mood = 'normal';
  function setMood(m) { mood = EYES[m] ? m : 'normal'; H.setMood(mood); H.g.rotation.set(mood === 'sad' ? 0.16 : mood === 'normal' ? 0.1 : 0, 0, { sad: -0.04, surprised: 0.05, happy: 0.06 }[mood] || 0); H.ears.forEach((e, i) => { const s = i ? -1 : 1; e.rotation.set(s * ({ surprised: -0.55, happy: -0.3, determined: -0.2, sad: 0.12 }[mood] || 0), 0, 0); }); }
  setMood('normal');
  return { group, setMood, update(time) { H.blink(time); tail.rotation.x = time ? Math.sin(time * (mood === 'happy' ? 16 : 5)) * (mood === 'sad' ? 0.08 : 0.4) : 0; body.scale.y = 1 + (time ? Math.sin(time * 3) * 0.008 : 0); }, dispose() { H.free(); group.traverse((o) => o.geometry?.dispose()); mat.dispose(); group.removeFromParent(); } };
}
