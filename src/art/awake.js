// 각성한 복동이의 차림: 솟은 머리와 색안경, 가죽 조끼와 어깨받이, 바람에 날리는 빨간 목도리. 센 척하지만 여전히 동글동글하다
import { Builder, mix, clamp, ss, lerp } from './clay.js';
import { hairCap, skull, surf, decal, line } from './face.js';

const RED = 0xe8392c, REDD = 0xb3211f, LEATHER = 0x3b2b30, LEATHERL = 0x5a424a, GOLD = 0xffc23a;
// 머리: 뒤로 솟은 굵은 가닥(끝이 둥글다)과 색안경
export function awakeHair(b, c) {
  hairCap(b, c, { front: 0.27, side: 0.47, back: 0.68, th: 0.026, locks: 0.01 });
  spikes(b, c, [[0.2, 0, 0.2, 0.078], [0.2, 1.15, 0.17, 0.074], [0.2, -1.15, 0.17, 0.074], [0.14, 3.14, 0.23, 0.084], [0.33, 1.9, 0.15, 0.068], [0.33, -1.9, 0.15, 0.068], [0.34, 2.75, 0.18, 0.074], [0.34, -2.75, 0.18, 0.074], [0.5, 2.5, 0.12, 0.06], [0.5, -2.5, 0.12, 0.06]]);
}
// 솟은 가닥들 [극각, 방위각, 길이, 굵기]. tip: 끝 색, lean: 뒤로 눕는 정도
export function spikes(b, c, S, tip = mix(c, 0xffffff, 0.16), lean = 0.42) {
  for (const [t, a, len, r] of S) { const p = skull(t * Math.PI, a, -0.02), n = Math.hypot(...p), d = [p[0] / n - lean, p[1] / n + 0.55, p[2] / n], l = Math.hypot(...d), P = [], Rr = [], C = [];
    for (let i = 0; i <= 7; i++) { const u = i / 7; P.push([p[0] + d[0] / l * len * u - 0.05 * u * u, p[1] + d[1] / l * len * u, p[2] + d[2] / l * len * u]); Rr.push(r * lerp(1, 0.36, u ** 1.35)); C.push(mix(mix(c, 0x000000, 0.12), tip, ss(0.2, 1, u))); }
    b.path(P, Rr, 14, C, { up: [0, 0, 1] }); const e = P[7]; b.sph(e[0], e[1], e[2], Rr[7], Rr[7], Rr[7], C[7], C[7], { d: 2 }); }
}
export function shades(b, hi = 0xffb43a, lo = 0xd8432a, rim = 0x2a1c26) { // 눈 위에 얹는 둥근 색안경
  const f = (k) => (a) => { const c = Math.cos(a), s = Math.sin(a); return [c * 0.056 * k, (s > 0 ? s * 0.034 : s * 0.046) * k]; };
  for (const s of [-1, 1]) { decal(b, 0.004, s * 0.07, f(1.12), rim, { off: 0.0125, bulge: 0.004, n: 28 }); decal(b, 0.004, s * 0.07, f(0.94), (r, dz, dy) => mix(hi, lo, ss(0.03, -0.04, dy)), { off: 0.0165, bulge: 0.009, n: 28 }); decal(b, 0.018, s * 0.07 - 0.018, (a) => [Math.cos(a) * 0.012, Math.sin(a) * 0.007], 0xfff3d0, { off: 0.0275, n: 14, rings: 2 });
    line(b, [[0.02, s * 0.125], [0.016, s * 0.155], [0.008, s * 0.172]], 0.006, rim, { off: 0.011, taper: 0.9 }); }
  line(b, [[0.014, -0.022], [0.02, 0], [0.014, 0.022]], 0.0065, rim, { off: 0.0155, taper: 1 });
}
// 몸통 위에 입는 조끼. 몸통과 같은 좌표(+Y 어깨, +X 가슴)
export function vest(b) {
  const Y = [[0.1, 0.17, 0.192], [0.2, 0.168, 0.194], [0.3, 0.172, 0.206], [0.4, 0.163, 0.214], [0.47, 0.142, 0.204], [0.53, 0.112, 0.166]], A = 0.62, at = (v) => { const q = v * (Y.length - 1), i = Math.min(Y.length - 2, Math.floor(q)), t = q - i; return Y[i].map((n, k) => lerp(n, Y[i + 1][k], t)); };
  const pt = (u, v, off = 0) => { const [y, rx, rz] = at(v), a = A + (Math.PI * 2 - A * 2) * u; return [Math.cos(a) * (rx + off), y, Math.sin(a) * (rz + off)]; };
  b.grid(44, 12, (i, j) => pt(i / 44, j / 12), (i, j) => mix(LEATHER, LEATHERL, ss(0.2, 1, j / 12)), { flip: true });
  for (const u of [0, 1]) b.path(Array.from({ length: 9 }, (_, i) => pt(u, i / 8, 0.002)), 0.013, 8, 0x2a1d22, { up: [1, 0, 0] });
  b.path(Array.from({ length: 33 }, (_, i) => pt(i / 32, 0, 0.002)), 0.013, 8, 0x2a1d22, { up: [0, 1, 0] });
  for (const s of [-1, 1]) { b.sph(0, 0.5, s * 0.2, 0.098, 0.066, 0.088, LEATHERL, LEATHER, { d: 3 }); for (const [x, z, l] of [[0, 0.03, 0.07], [0.052, 0.012, 0.055], [-0.052, 0.012, 0.055]]) { const y = 0.55 - Math.abs(x) * 0.25, c = s * (0.2 + z); b.path([[x, y - 0.015, c], [x * 1.25, y + l * 0.5, c + s * l * 0.32], [x * 1.4, y + l, c + s * l * 0.55]], [0.024, 0.017, 0.007], 10, [mix(GOLD, 0xb06a10, 0.35), GOLD, 0xfff0b8], { up: [1, 0, 0] }); } }
  b.in(0.03, 0.578, 0, () => b.path(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * Math.PI * 2; return [Math.cos(a) * 0.088, Math.sin(a * 3) * 0.005, Math.sin(a) * 0.094]; }), [...Array(25)].map((_, i) => [0.034 + Math.sin(i * 2.1) * 0.003, 0.04]), 10, [...Array(25)].map((_, i) => mix(RED, REDD, (Math.sin(i * 2.1) + 1) * 0.3)), { closed: true, up: [0, 1, 0] }), { rz: -0.32 });
  b.sph(0.118, 0.535, 0.045, 0.035, 0.034, 0.034, RED, REDD, { d: 2 }); // 매듭
}
// 목도리 자락: 뒤로 뻗은 띠를 해마다 물결치게 한다
export function scarfTails(THREE, mat, parent, [c, d, tip] = [RED, REDD, 0xffd9a0], q = 1) {
  const LEN = 1.12, tails = [-1, 1].map((s) => { const b = new Builder(7), n = q < 0.8 ? 10 : 18; b.path(Array.from({ length: n + 1 }, (_, i) => [-i / n * LEN * (s > 0 ? 1 : 0.82), 0, 0]), Array.from({ length: n + 1 }, (_, i) => [lerp(0.042, 0.092, ss(0, 0.5, i / n)), 0.014]), 10, Array.from({ length: n + 1 }, (_, i) => i > n - 3 ? tip : mix(c, d, (i % 4) / 6)), { up: [0, 1, 0] });
    const m = new THREE.Mesh(b.geometry(THREE), mat), P = m.geometry.attributes.position; m.castShadow = true; m.frustumCulled = false; parent.add(m); return { s, m, P, base: P.array.slice() }; });
  return { show(on) { for (const q of tails) q.m.visible = on; },
    update(x, y, t, v) { const w = 11 + v * 0.35; for (const { s, m, P, base } of tails) { m.position.set(x, y, s * 0.045); const A = P.array; for (let i = 0; i < A.length; i += 3) { const u = clamp(-base[i] / LEN), k = u * u * (3 - 2 * u); A[i] = base[i] * (0.96 + 0.04 * Math.sin(t * w - u * 5)); A[i + 1] = base[i + 1] + Math.sin(t * w - u * 7 + s) * 0.075 * k + u * (0.1 + s * 0.05); A[i + 2] = base[i + 2] + Math.sin(t * w * 0.8 - u * 6 + s * 2) * 0.06 * k + s * u * 0.09; } P.needsUpdate = true; } } };
}
