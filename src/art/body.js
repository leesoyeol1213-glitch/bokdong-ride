// 사람 몸의 공통 부품: 손, 몸통, 옷깃, 다리, 배낭
import { mix, clamp, ss, lerp } from './clay.js';

// ── 손: 손목이 원점, 손끝이 +Y, 손바닥이 +X. side: 1 = 오른손. curl: 손가락 굽힘
export function hand(b, side, { curl: cl = 0.25, thumb = 0.3, skin = 0xffcba0, palm = skin, spread = 0.12, s = 1, point = false } = {}) {
  const D = mix(skin, 0xb8583c, 0.22), PD = mix(palm, 0x000000, 0.15);
  b.in(0, 0, 0, () => {
    b.sph(0, 0.04, 0, 0.0235, 0.047, 0.041, palm, PD, { d: 2 });
    [[-0.029, 0.047, 0.0112], [-0.0098, 0.055, 0.012], [0.0098, 0.052, 0.012], [0.028, 0.041, 0.0105]].forEach(([z, l, r], i) => { // 집게 → 새끼 (엄지 쪽부터)
      const P = [[0, 0.062, -z * -side]], a0 = (i - 1.5) * spread * side; const curl = point && i === 0 ? 0.06 : cl; let x = 0, y = 0.066, zz = z * side, a = curl * 0.25; P[0] = [x, y, zz];
      for (let k = 0; k < 4; k++) { a += curl * (k ? 0.62 : 0.4); x += Math.sin(a) * l * 0.34; y += Math.cos(a) * l * 0.34; zz += Math.sin(a0) * l * 0.34 * Math.max(0, Math.cos(a)); P.push([x, y, zz]); }
      b.path(P, [r * 1.05, r * 1.05, r, r * 0.96, r * 0.86], 8, [palm, mix(palm, skin, 0.5), skin, skin, skin], { up: [0, 0, 1] });
    });
    const t = thumb; b.path([[0.004, 0.022, -0.026 * side], [0.012 + t * 0.012, 0.045, (-0.05 + t * 0.012) * side], [0.016 + t * 0.03, 0.068, (-0.058 + t * 0.03) * side], [0.018 + t * 0.045, 0.084, (-0.056 + t * 0.042) * side]], [0.016, 0.0145, 0.0125, 0.0105], 8, [palm, palm, skin, mix(skin, D, 0.2)], { up: [0, 0, 1] });
  }, { s });
}
export const HANDS = { relax: { curl: 0.55, thumb: 0.35 }, open: { curl: 0.08, thumb: 0, spread: 0.2 }, fist: { curl: 1.75, thumb: 1.25, spread: 0 }, point: { curl: 1.75, thumb: 1.1, spread: 0, point: true }, grab: { curl: 1.0, thumb: 0.75, spread: 0.06 }, cup: { curl: 0.7, thumb: 0.3, spread: 0.12 } };

// ── 몸통 단면: [높이, 앞뒤 반지름, 좌우 반지름]
export function profile(rows) {
  return (y) => { let i = 0; while (i < rows.length - 2 && y > rows[i + 1][0]) i++; const a = rows[i], b = rows[i + 1], t = ss(0, 1, clamp((y - a[0]) / (b[0] - a[0]))) * 0.5 + clamp((y - a[0]) / (b[0] - a[0])) * 0.5; return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3] || 0, b[3] || 0, t)]; };
}
export const at = (pf, y, a, off = 0) => { const [d, w, x] = pf(y), c = Math.cos(a), s = Math.sin(a), nx = c / d, nz = s / w, l = Math.hypot(nx, nz); return [x + c * d + nx / l * off, y, s * w + nz / l * off]; };
export function trunk(b, pf, y0, y1, col, nv = 22, off = 0) { const nu = b.q < 1 ? 22 : 32; if (b.q < 1) nv = Math.round(nv * 0.65); b.grid(nu, nv, (i, j) => at(pf, lerp(y0, y1, j / nv), -i / nu * Math.PI * 2, off), (i, j) => { const y = lerp(y0, y1, j / nv), c = typeof col === 'function' ? col(y, -i / nu * Math.PI * 2) : col; return mix(mix(c, 0x1a1030, 0.16), c, ss(0, 0.5, j / nv)); }, { wrap: true }); }
export const strip = (b, pf, pts, r, c, off = 0.006) => { const P = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 8; k++) { const t = k / 8; P.push(at(pf, lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t), off)); } const e = pts[pts.length - 1]; P.push(at(pf, e[0], e[1], off)); for (let q = 0; q < 6; q++) for (let i = 1; i < P.length - 1; i++) P[i] = P[i].map((v, k) => v * 0.5 + (P[i - 1][k] + P[i + 1][k]) * 0.25);
  b.path(P, P.map(() => (Array.isArray(r) ? r : [r, r])), 8, c, { up: [1, 0, 0] }); };
export const patch = (b, pf, y0, y1, a0, a1, c, off = 0.008) => b.grid(14, 10, (i, j) => { const e = i === 0 || i === 14 || j === 0 || j === 10; return at(pf, lerp(y0, y1, j / 10), lerp(a1, a0, i / 14), e ? off - 0.012 : off); }, c);

export const NORMAL = [[0.56, 0.12, 0.14], [0.64, 0.148, 0.172], [0.74, 0.142, 0.168], [0.9, 0.142, 0.178], [1.02, 0.128, 0.19], [1.09, 0.098, 0.162], [1.135, 0.07, 0.095], [1.165, 0.062, 0.066]];
export const CHUBBY = [[0.56, 0.15, 0.17], [0.66, 0.2, 0.215, 0.02], [0.78, 0.218, 0.226, 0.03], [0.92, 0.19, 0.21, 0.018], [1.03, 0.146, 0.2], [1.09, 0.108, 0.17], [1.135, 0.076, 0.1], [1.165, 0.066, 0.07]];
export const SLIM = [[0.56, 0.112, 0.142], [0.64, 0.138, 0.166], [0.75, 0.114, 0.136], [0.9, 0.13, 0.155], [1.02, 0.114, 0.165], [1.09, 0.088, 0.142], [1.135, 0.062, 0.084], [1.165, 0.054, 0.058]];
export const ROBE = [[0.13, 0.2, 0.235], [0.3, 0.178, 0.212], [0.6, 0.158, 0.19], [0.85, 0.15, 0.186], [1.02, 0.134, 0.196], [1.09, 0.102, 0.166], [1.135, 0.072, 0.098], [1.165, 0.062, 0.066]];

// 다리: 바지 색, 무릎 아래 색, 신발
export function legs(b, { pant, len = 2, low = pant, lowTop = 1.45, shoe = 0x3a3c48, sole = 0xffffff, boot, r = 1, skin }) {
  if (b.sit) { b.sit.legs = { pant, len, low, lowTop, shoe: boot || shoe, r, skin: skin ?? pant }; return; } // 자전거에 앉을 때는 색만 적어 두고 racers.js가 움직이는 다리를 만든다
  for (const s of [-1, 1]) {
    const z = s * 0.085, H = 0.62, y = (t) => H - t * 0.27, rr = (t) => lerp(0.098, 0.062, t / 2) * r, P = [], R = [], C = [], N = 14;
    for (let i = 0; i <= N; i++) { const t = i / N * 2, on = t <= len; P.push([Math.sin(t * 1.5) * 0.012, y(t), z]); R.push(on ? rr(t) * (t > len - 0.16 ? 1.05 : 1) : rr(t) * 0.88); C.push(on ? pant : t < lowTop ? skin : low); }
    b.path(P, R, 16, C, { cap: false, up: [0, 0, 1] });
    if (boot) { b.path([[0.004, 0.34, z], [0.004, 0.335, z], [0, 0.2, z], [0, 0.1, z]], [0.07, 0.088, 0.08, 0.076], 16, [boot, mix(boot, 0xffffff, 0.25), boot, boot], { cap: false }); b.sph(0.05, 0.065, z, 0.135, 0.07, 0.078, mix(boot, 0xffffff, 0.15), mix(boot, 0, 0.3), { d: 2 }); b.sph(0.05, 0.018, z, 0.142, 0.024, 0.083, sole, mix(sole, 0, 0.25), { d: 2 }); }
    else { b.sph(0.045, 0.052, z, 0.125, 0.056, 0.066, mix(shoe, 0xffffff, 0.14), shoe, { d: 2 }); b.sph(0.045, 0.02, z, 0.132, 0.024, 0.071, sole, mix(sole, 0, 0.2), { d: 2 }); }
  }
}
export const collar = (b, r, c, y = 1.135) => b.path(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * Math.PI * 2; return [Math.cos(a) * r * 0.98 + 0.004, y - Math.cos(a) * 0.012, Math.sin(a) * r]; }), [...Array(25)].map(() => [0.015, 0.024]), 8, c, { closed: true, up: [0, 1, 0] });
export const neck = (b, skin) => b.path([[0, 1.08, 0], [0.004, 1.16, 0], [0.012, 1.24, 0]], [0.062, 0.058, 0.06], 14, mix(skin, 0xb8583c, 0.2), { cap: false });
export const wrapCollar = (b, pf, c, w = 0.018, y0 = 0.82) => { strip(b, pf, [[1.14, -1.7], [1.07, -0.8], [0.95, -0.1], [y0, 0.62]], [0.011, w], c, 0.007); strip(b, pf, [[1.14, 1.7], [1.07, 0.8], [0.95, 0.1], [y0 + 0.02, -0.5]], [0.009, w], c, 0.002); };
export const jersey = (b, pf, c, c2, pant) => { trunk(b, pf, 0.56, 1.165, (y) => (y < 0.665 ? pant : c)); patch(b, pf, 0.86, 0.915, -1.5, 1.5, c2, 0.004); strip(b, pf, [[1.12, 0], [0.72, 0]], 0.0045, mix(c2, 0xffffff, 0.4), 0.002); };

export const SKIN = 0xffcfa6;
export function pack(b, c, c2) { b.in(-0.215, 0.9, 0, () => { b.rbox(0, 0, 0, 0.15, 0.34, 0.27, 0.07, c, mix(c, 0xffffff, 0.22), 3); b.rbox(-0.07, -0.06, 0, 0.075, 0.16, 0.2, 0.036, mix(c2, 0, 0.2), c2, 3); b.rbox(-0.085, 0.085, 0, 0.012, 0.02, 0.13, 0.005, 0x9bdcff); b.path([[0.0, 0.16, -0.03], [-0.005, 0.2, 0], [0.0, 0.16, 0.03]], 0.009, 7, c2); }); }
