// 얼굴: 둥근 머리 표면에 눈, 눈썹, 입을 붙인다. 표정마다 모양을 따로 만들어 필요할 때만 생성한다.
import { Builder, mix, clamp, ss, lerp } from './clay.js';

export const HX = 0.185, HY = 0.195, HZ = 0.182;
const cheek = (y) => 1 + 0.055 * Math.exp(-(((y + 0.07) / 0.085) ** 2));
// 머리 표면의 점. z: 얼굴 오른쪽(+Z), off: 표면에서 띄우는 거리
export function surf(y, z, off = 0) {
  const k = cheek(y), q = Math.max(0.0004, 1 - (y / HY) ** 2 - (z / (k * HZ)) ** 2), x = k * HX * Math.sqrt(q);
  let nx = x / HX ** 2, ny = y / HY ** 2, nz = z / HZ ** 2; const l = Math.hypot(nx, ny, nz) || 1;
  return [x + nx / l * off, y + ny / l * off, z + nz / l * off];
}
// 방위각 a(0 = 정면), 극각 t(0 = 정수리)로 찾는 머리 표면
export function skull(t, a, off = 0) {
  const s = Math.sin(t), y = HY * Math.cos(t), k = cheek(y), x = k * HX * s * Math.cos(a), z = k * HZ * s * Math.sin(a), nx = x / HX ** 2, ny = y / HY ** 2, nz = z / HZ ** 2, l = Math.hypot(nx, ny, nz) || 1;
  return [x + nx / l * off, y + ny / l * off, z + nz / l * off];
}
export const skinAt = (skin, y) => mix(mix(skin, 0xb8583c, 0.2), skin, ss(-0.2, -0.02, y));

// 얼굴 위에 얹는 납작한 조각. shape(각도) → [dz, dy]
export function decal(b, cy, cz, shape, c, { off = 0.0015, bulge = 0, n = 22, rings = 4 } = {}) {
  const f = typeof c === 'function' ? c : null;
  b.grid(n, rings, (i, j) => { const r = j / rings, q = shape(i / n * Math.PI * 2); return surf(cy + q[1] * r, cz + q[0] * r, off + bulge * (1 - r * r)); }, f ? (i, j) => { const r = j / rings, q = shape(i / n * Math.PI * 2); return f(r, q[0] * r, q[1] * r); } : c, { wrap: true });
}
const oval = (rz, ry) => (a) => [Math.cos(a) * rz, Math.sin(a) * ry];
// 얼굴을 따라가는 선. pts: [y, z]
export function line(b, pts, r, c, { off = 0.003, taper = 0.45, n = 8, k = 10 } = {}) {
  const P = [], R = [];
  for (let i = 0; i <= k; i++) { const u = i / k * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(u)), t = u - j, p0 = pts[Math.max(0, j - 1)], p1 = pts[j], p2 = pts[j + 1], p3 = pts[Math.min(pts.length - 1, j + 2)]; const cr = (m) => 0.5 * (2 * p1[m] + (p2[m] - p0[m]) * t + (2 * p0[m] - 5 * p1[m] + 4 * p2[m] - p3[m]) * t * t + (3 * p1[m] - p0[m] - 3 * p2[m] + p3[m]) * t * t * t); P.push(surf(cr(0), cr(1), off)); R.push(r * lerp(taper, 1, Math.sin(i / k * Math.PI) ** 0.6)); }
  b.path(P, R, n, c, { up: [1, 0, 0] });
}

export function headBase(b, o) { // 두상, 귀, 코, 볼
  const { skin, blush = 0.45, ear = 1, nose = 1 } = o;
  const nu = b.q < 1 ? 26 : 36, nv = b.q < 1 ? 16 : 24; b.grid(nu, nv, (i, j) => skull(j / nv * Math.PI, -i / nu * Math.PI * 2), (i, j) => skinAt(skin, HY * Math.cos(j / nv * Math.PI)), { wrap: true, flip: true });
  const dk = mix(skin, 0xc4553a, 0.28);
  for (const s of [-1, 1]) {
    b.in(-0.012, -0.022, s * 0.186, () => { b.sph(0, 0, 0, 0.03, 0.046 * ear, 0.02, skin, dk, { d: 2 }); b.sph(0.006, 0, s * 0.013, 0.016, 0.028 * ear, 0.01, dk, dk, { d: 1 }); }, { ry: s * 0.35 });
    if (blush) decal(b, -0.066, s * 0.108, oval(0.04, 0.03), (r, dz, dy) => mix(mix(skinAt(skin, -0.066 + dy), 0xff6f61, blush), skinAt(skin, -0.066 + dy), ss(0.1, 1, r)), { off: 0.0012, bulge: 0.004 });
  }
  const p = surf(-0.036, 0, 0.006); b.sph(p[0], p[1], p[2], 0.022 * nose, 0.019 * nose, 0.025 * nose, mix(skin, 0xffffff, 0.12), mix(skin, 0xe0573c, 0.34), { d: 2 });
}

// ── 눈
const EY = 0, EZ = 0.071;
function eyes(b, kind, o) {
  const dark = o.iris || 0x2a1614, lash = o.lash, brown = mix(dark, 0xb4643a, 0.5);
  for (const s of [-1, 1]) {
    if (kind === 'arc' || kind === 'moon') { const d = kind === 'arc' ? 1 : 0.7; line(b, [[EY - 0.012 * d, s * (EZ - 0.034)], [EY + 0.016 * d, s * EZ], [EY - 0.012 * d, s * (EZ + 0.034)]], 0.0075, 0x2a1614); if (lash) line(b, [[EY - 0.01, s * (EZ + 0.032)], [EY + 0.002, s * (EZ + 0.046)]], 0.0045, 0x2a1614); continue; }
    if (kind === 'shut') { line(b, [[EY + 0.004, s * (EZ - 0.034)], [EY - 0.012, s * EZ], [EY + 0.004, s * (EZ + 0.034)]], 0.0075, 0x2a1614); continue; }
    if (kind === 'bright') { // 흰자가 넉넉한 반짝이는 큰 눈
      decal(b, EY, s * EZ, oval(0.04, 0.047), 0x2a1614, { off: 0.0008 }); decal(b, EY, s * EZ, oval(0.0365, 0.0435), 0xffffff, { off: 0.0022, bulge: 0.004 });
      decal(b, EY - 0.002, s * (EZ - 0.003), oval(0.0235, 0.029), (r, dz, dy) => mix(dark, brown, ss(0.1, -1, dy / 0.029) * (1 - ss(0.75, 1, r))), { off: 0.0055, bulge: 0.004, n: 24 }); decal(b, EY + 0.012, s * EZ - 0.01, oval(0.0085, 0.011), 0xffffff, { off: 0.0105, n: 14, rings: 2 }); continue;
    }
    const wide = kind === 'wide', rz = wide ? 0.042 : 0.0295, ry = wide ? 0.05 : 0.043;
    // 눈꺼풀: 눈 윗부분을 비스듬히 자른다(안쪽 높이 in, 바깥쪽 높이 out)
    const cut = kind === 'fierce' ? [0.012, 0.03] : kind === 'calm' ? [0.026, 0.026] : kind === 'keen' ? [0.017, 0.031] : kind === 'sad' ? [0.03, 0.014] : null, top = (dz) => cut ? lerp(cut[0], cut[1], clamp(s * dz / rz * 0.5 + 0.5)) : 1;
    const cl = (q) => [q[0], Math.min(q[1], top(q[0]))];
    if (wide) decal(b, EY, s * EZ, oval(rz, ry), 0xffffff, { off: 0.0015, bulge: 0.004 });
    const ir = wide ? 0.021 : rz, iy = wide ? 0.027 : ry;
    decal(b, EY, s * EZ, (a) => cl([Math.cos(a) * ir, Math.sin(a) * iy]), (r, dz, dy) => mix(dark, brown, ss(0.1, -1, dy / iy) * (1 - ss(0.75, 1, r))), { off: wide ? 0.004 : 0.0015, bulge: 0.006, n: 26, rings: 5 });
    const hl = cut ? Math.min(cut[0], cut[1]) - 0.004 : 0.016, k = wide ? 0.7 : 1;
    decal(b, EY + hl * k, s * EZ - 0.009 * k, oval(0.0095 * k, 0.012 * k), 0xffffff, { off: 0.0085, n: 14, rings: 2 }); decal(b, EY - 0.02 * k, s * EZ + 0.01 * k, oval(0.005, 0.006), 0xffe9d8, { off: 0.0065, n: 10, rings: 2 });
    if (cut) line(b, [[EY + cut[0] + 0.002, s * (EZ - rz - 0.003)], [EY + (cut[0] + cut[1]) / 2 + 0.004, s * EZ], [EY + cut[1] + 0.001, s * (EZ + rz + 0.004)]], 0.0062, 0x2a1614, { off: 0.006 });
    else if (lash) line(b, [[EY + ry * 0.55, s * (EZ - rz * 0.9)], [EY + ry + 0.002, s * EZ], [EY + ry * 0.62, s * (EZ + rz)], [EY + ry * 0.62 + 0.008, s * (EZ + rz + 0.014)]], 0.0058, 0x2a1614, { off: 0.005 });
  }
}
// ── 눈썹: 안쪽 높이, 바깥쪽 높이, 휨
const BROW = { normal: [0.066, 0.062, 0.009], happy: [0.08, 0.072, 0.014], surprised: [0.098, 0.09, 0.015], determined: [0.045, 0.078, 0.002], sad: [0.083, 0.056, 0.002], shout: [0.046, 0.084, 0.002], bite: [0.07, 0.062, 0.01] };
function brows(b, m, o) {
  const [a, c, k] = (o.sunny && m === 'determined' && BROW.normal) || (o.worry && m === 'normal' && [0.078, 0.06, 0.004]) || (m === 'normal' && o.keen && [0.05, 0.074, 0.003]) || BROW[m] || BROW.normal, up = (o.browUp || 0) * (m === 'sad' ? 0 : 1), r = (o.brow || 1) * 0.0085;
  for (const s of [-1, 1]) line(b, [[a, s * 0.034], [(a + c + up) / 2 + k, s * 0.072], [c + up, s * 0.112]], r, o.browC ?? o.hair, { off: 0.004, taper: 0.55 });
}
// ── 입
const LIP = 0x7c2a26, IN = 0x8e2430, TONGUE = 0xf47c7c;
function open(b, y, w, up, dn, { teeth = true, tongue = true, z = 0 } = {}) { // 윗변은 얕고 아랫변은 깊은 벌린 입
  const f = (k) => (a) => { const c = Math.cos(a), s = Math.sin(a); return [c * w * k, (s > 0 ? s * up : s * dn) * k + (1 - Math.abs(c)) * 0 + c * c * 0.008]; };
  decal(b, y, z, f(1), LIP, { off: 0.0012, n: 30 }); decal(b, y, z, f(0.9), IN, { off: 0.0025, n: 30 });
  if (tongue) decal(b, y - dn * 0.52, z, (a) => [Math.cos(a) * w * 0.52, Math.sin(a) * dn * 0.33], TONGUE, { off: 0.0036, bulge: 0.002, n: 20 });
  if (teeth) decal(b, y + 0.001, z, (a) => { const c = Math.cos(a), s = Math.sin(a); return [c * w * 0.8, (s > 0 ? s * up * 0.72 : s * dn * 0.2) + c * c * 0.007]; }, 0xffffff, { off: 0.0042, n: 24 });
}
function mouth(b, m, o) {
  const y = -0.095;
  if (o.sunny && m !== 'happy' && m !== 'surprised') return open(b, y + 0.006, 0.04, 0.004, 0.026); // 상황과 상관없이 해맑다
  if (o.bigGrin && (m === 'normal' || m === 'determined')) return grin(b, y - 0.002, 1.32, 1.9);
  if (o.worry && m === 'normal') return line(b, [[y - 0.004, -0.034], [y + 0.004, -0.012], [y - 0.004, 0.012], [y + 0.003, 0.034]], 0.0062, LIP); // 애쓰는 입
  if (o.sheepish && m === 'normal') return line(b, [[y + 0.008, -0.036], [y - 0.006, -0.014], [y - 0.006, 0.014], [y + 0.008, 0.036]], 0.0066, LIP);
  if (o.toothy && m === 'normal') return grin(b, y - 0.002, 1.05, 1.35);
  if (o.smirk && (m === 'normal' || m === 'determined')) { line(b, [[y - 0.002, -0.036], [y - 0.007, -0.008], [y - 0.001, 0.024], [y + 0.013, 0.044]], 0.0066, LIP); return; }
  if (o.calm && m === 'normal') return line(b, [[y, -0.032], [y - 0.004, 0], [y, 0.032]], 0.0062, LIP);
  if (m === 'happy') open(b, y + 0.004, 0.056, 0.006, 0.05);
  else if (m === 'surprised') { decal(b, y - 0.012, 0, oval(0.026, 0.034), LIP, { off: 0.0012 }); decal(b, y - 0.012, 0, oval(0.021, 0.029), IN, { off: 0.0028 }); decal(b, y - 0.028, 0, oval(0.014, 0.011), TONGUE, { off: 0.004 }); }
  else if (m === 'determined') line(b, [[y - 0.002, -0.04], [y - 0.006, -0.01], [y - 0.002, 0.024], [y + 0.012, 0.046]], 0.0068, LIP);
  else if (m === 'sad') line(b, [[y - 0.02, -0.034], [y - 0.002, 0], [y - 0.02, 0.034]], 0.0066, LIP);
  else if (m === 'shout') open(b, y + 0.006, 0.058, 0.012, 0.062);
  else if (m === 'bite') open(b, y + 0.004, 0.036, 0.012, 0.04);
  else if (m === 'chew') { line(b, [[y, -0.022], [y - 0.007, 0], [y, 0.022]], 0.0066, LIP); }
  else line(b, [[y + 0.007, -0.04], [y - 0.012, 0], [y + 0.007, 0.04]], 0.0066, LIP);
}
function grin(b, y, w = 1, h = 1) { // 이를 드러내고 씩 웃는 입
  const f = (k) => (a) => { const c = Math.cos(a), s = Math.sin(a); return [c * 0.05 * w * k, s * 0.0135 * h * k * Math.sqrt(Math.max(0.1, 1 - c * c * 0.3)) + c * c * 0.013 * w + c * 0.004]; };
  decal(b, y - 0.004, 0, f(1), LIP, { off: 0.0014, n: 28 }); decal(b, y - 0.004, 0, f(0.84), 0xffffff, { off: 0.003, bulge: 0.002, n: 28 });
  if (w > 1) line(b, [[y - 0.004 + 0.011 * w, -0.04 * w], [y - 0.004, 0], [y - 0.004 + 0.013 * w, 0.04 * w]], 0.0016, 0xc9b8b4, { off: 0.0058, taper: 0.8 });
}
const EYES = { normal: 'open', happy: 'arc', surprised: 'wide', determined: 'fierce', sad: 'sad', shout: 'fierce', bite: 'open', chew: 'shut' };

// 머리 하나. extra(b): 머리카락, 모자, 안경 등
export function createHead(THREE, mat, o, extra) {
  const group = new THREE.Group(), geo = (fn) => { const b = new Builder(11); b.q = o.q || 1; fn(b); return b.geometry(THREE); };
  const base = new THREE.Mesh(geo((b) => { headBase(b, o); extra?.(b); }), mat); base.castShadow = true; group.add(base);
  const cache = {}, eye = new THREE.Mesh(undefined, mat), rest = new THREE.Mesh(undefined, mat); group.add(eye, rest);
  let mood = '', closed = false, next = 2;
  const kind = (m) => m === 'surprised' ? 'wide' : o.sunny && m !== 'happy' ? 'normal' : o.moon ? 'moon' : m === 'normal' && o.bright ? 'bright' : m === 'normal' && o.keen ? 'keen' : m === 'normal' && (o.calm || o.lazy) ? 'calm' : EYES[m];
  const get = (key, fn) => cache[key] ||= geo(fn), eyeOf = (k) => get('e' + k, (b) => eyes(b, k, o)), restOf = (m) => get('m' + m, (b) => { brows(b, m === 'chew' ? 'happy' : m, o); mouth(b, m, o); });
  function show() { const k = closed && !['arc', 'moon', 'shut'].includes(kind(mood)) ? 'shut' : kind(mood); eye.geometry = eyeOf(k); }
  function setMood(m) { if (!EYES[m]) m = 'normal'; if (m === mood) return; mood = m; closed = false; show(); rest.geometry = restOf(m); }
  function blink(t) { const c = t > 0 && (t + (o.seed || 0)) % 3.7 < 0.12; if (c !== closed) { closed = c; show(); } }
  setMood('normal');
  const all = (moods) => { eyeOf('shut'); for (const m of moods) { eyeOf(kind(m)); restOf(m); } return Object.values(cache); }; // 달리는 중 새로 만들지 않게 미리 만든 모양들
  group.userData.free = () => { for (const k in cache) cache[k].dispose(); };
  return { group, setMood, blink, all, get mood() { return mood; } };
}

// ── 머리카락과 모자
// 머리에 씌우는 껍질. front/side/back: 가장자리의 극각(π 비율), th: 두께, locks: 결의 깊이
export function hairCap(b, c, { front = 0.3, side = 0.5, back = 0.7, th = 0.022, locks = 0.007, wave = 11, zig = 0.02, seed = 1 } = {}) {
  const L = mix(c, 0xffffff, 0.14), D = mix(c, 0x000000, 0.25), nu = b.q < 1 ? 48 : 72, nv = b.q < 1 ? 10 : 16;
  const lim = (a) => { const u = Math.abs(a > Math.PI ? 2 * Math.PI - a : a) / Math.PI; return (u < 0.5 ? lerp(front, side, ss(0.16, 0.46, u)) : lerp(side, back, ss(0.5, 0.8, u))) * Math.PI + Math.abs(Math.sin(a * wave * 0.5 + seed)) * zig * Math.PI; };
  b.grid(nu, nv, (i, j) => { const a = i / nu * Math.PI * 2, v = j / nv, k = Math.abs(Math.sin(a * wave * 0.5 + seed)); return skull(Math.max(0.001, Math.pow(v, 0.9) * lim(a)), a, j === nv ? -0.012 : (th + locks * (k - 0.5) * ss(0.1, 0.7, v)) * (1 - ss(0.86, 1.02, v) * 0.55)); }, (i, j) => mix(L, D, ss(0.1, 1, j / nv)), { wrap: true });
}
export function lock(b, y0, z0, y1, z1, r, c, off = 0.014) { // 이마로 내려온 머리 가닥
  const P = [], R = []; for (let i = 0; i <= 6; i++) { const t = i / 6; P.push(surf(lerp(y0, y1, t), lerp(z0, z1, t * t), off * (1 - t * 0.7))); R.push([r * lerp(1, 0.18, t ** 1.5), r * 0.62 * lerp(1, 0.2, t)]); }
  b.path(P, R, 9, [c, c, c, c, c, c, mix(c, 0x000000, 0.2)], { up: [1, 0, 0] });
}
// 자전거 헬멧: 매끈한 껍질 + 길쭉한 통풍구 + 테두리 + 얇고 밝은 턱끈
export function helmet(b, c, { dark = mix(c, 0x0a1a40, 0.5), rim = mix(c, 0x10204a, 0.35), stripe = mix(c, 0xffffff, 0.7), strap = 0xc4dcee } = {}) {
  const lim = (a) => (0.325 + 0.155 * ss(0.1, 0.55, Math.abs(a > Math.PI ? 2 * Math.PI - a : a) / Math.PI) + 0.03 * ss(0.7, 1, Math.abs(a > Math.PI ? 2 * Math.PI - a : a) / Math.PI)) * Math.PI;
  const at = (t, a, off) => { const p = skull(t, a, off), bk = ss(0.05, -0.2, p[0]); return [p[0] * 1.02 - bk * 0.022, p[1] + 0.004 + bk * 0.008, p[2]]; };
  const W = (v) => 0.044 + 0.01 * Math.sin(v * Math.PI), nu = 48, nv = 16, L = mix(c, 0xffffff, 0.3), D = mix(c, 0x0a1a40, 0.22);
  b.grid(nu, nv, (i, j) => { const a = i / nu * Math.PI * 2, v = j / nv; return at(Math.max(0.001, v * lim(a)), a, W(v)); }, (i, j) => mix(L, D, ss(0.05, 0.95, j / nv)), { wrap: true });
  const R = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; R.push(at(lim(a), a, 0.033)); }
  b.path(R, R.map(() => [0.0125, 0.016]), 8, rim, { closed: true, up: [0, 1, 0] });
  // 통풍구와 줄무늬: 껍질 위 경로를 따라 놓인 길쭉한 조각
  const strip = (z, x0, x1, w, col, off) => { const n = 12;
    b.grid(8, n, (i, j) => { const t = j / n, x = lerp(x0, x1, t), hw = w * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 4)), u = (i / 8 - 0.5) * 2, zz = z + u * hw, q = 1 - (x / (HX + 0.054)) ** 2 - (zz / (HZ + 0.054)) ** 2, yy = (HY + 0.054) * Math.sqrt(Math.max(0.01, q)), l = Math.hypot(x, yy, zz), k = 1 + (off + 0.003 * (1 - u * u)) / l; const bk = ss(0.05, -0.2, x); return [x * k * 1.0 + 0.004 - bk * 0.022, yy * k + 0.004 + bk * 0.008, zz * k]; }, col);  };
  for (const s of [-1, 0, 1]) { strip(s * 0.075, 0.045, 0.17 - Math.abs(s) * 0.014, 0.016, dark, 0.0005); strip(s * 0.078, -0.13, 0.015, 0.018, dark, 0.0005); }
  for (const s of [-1, 1]) { strip(s * 0.135, -0.09, 0.09, 0.014, dark, 0.001); strip(s * 0.038, -0.15, 0.165, 0.0075, stripe, 0.0012); }
  for (const s of [-1, 1]) for (const p of [[[0.05, 0.06, s * 0.19], [0.052, -0.07, s * 0.186], [0.066, -0.15, s * 0.12], [0.062, -0.2, 0.0]], [[-0.07, 0.03, s * 0.185], [-0.02, -0.075, s * 0.19], [0.052, -0.1, s * 0.176]]]) b.path(p, 0.0036, 6, strap, { up: [1, 0, 0] });
}
export function strawHat(b) {
  const c = 0xeac46e, d = 0xb98a3c; const P = [[0.0, 0.17], [0.07, 0.168], [0.13, 0.15], [0.17, 0.11], [0.19, 0.05], [0.195, 0.012], [0.25, -0.004], [0.32, -0.018], [0.37, -0.034], [0.378, -0.044], [0.37, -0.05], [0.3, -0.036], [0.2, -0.02], [0.17, -0.02]];
  b.in(-0.02, 0.098, 0, () => { b.lathe(0, 0, 0, P.slice().reverse().map(([r, y], i) => [r, y, i < 4 ? d : mix(d, c, i % 2 ? 1 : 0.72)]), 40, c); b.path(Array.from({ length: 33 }, (_, i) => { const a = i / 32 * Math.PI * 2; return [Math.cos(a) * 0.192, 0.035, Math.sin(a) * 0.192]; }), [...Array(33)].map(() => [0.01, 0.02]), 8, 0x8b4a34, { closed: true, up: [0, 1, 0] }); }, { rz: 0.2, s: 1.0 });
}
export function chefHat(b) {
  b.in(-0.02, 0.1, 0, () => { b.lathe(0, 0, 0, [[0.16, -0.02, 0xd9dce6], [0.186, 0, 0xe8eaf2], [0.182, 0.12, 0xffffff], [0.17, 0.135, 0xe4e6ef], [0.1, 0.14, 0xffffff]], 36, 0xffffff);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.sph(Math.cos(a) * 0.125, 0.205, Math.sin(a) * 0.125, 0.095, 0.098, 0.095, 0xffffff, 0xccd0e0, { d: 2, cn: [0, 0.2, 0], ck: 0.35 }); } b.sph(0, 0.25, 0, 0.15, 0.09, 0.15, 0xffffff, 0xe6e9f4, { d: 2 }); }, { rz: 0.1 });
}
