// 깔끔한 파스텔 장난감 그림체: 크고 단순하고 매끈한 모양. 얼룩과 잔주름이 없고, 아래쪽도 어둡지 않다.
// 색을 인스턴스 색으로 입히는 것(나무, 덤불, 꽃, 풀, 돌)은 흰색에 가깝게 만든다.
import { mix, ss, lerp } from './clay.js';
const TAU = Math.PI * 2;
export function crown(b, list, L, D, far, w = 0.06) { // 잎 뭉치가 겹겹이 붙은 몽글몽글한 나무갓
  let y0 = 1e9, y1 = -1e9; for (const q of list) { y0 = Math.min(y0, q[1] - q[3]); y1 = Math.max(y1, q[1] + q[3]); }
  const c = list[0], cn = [c[0], c[1] - 0.2, c[2]], lite = far || b.q < 1, all = list.map((q) => q.slice()), puffs = [];
  list.forEach(([x, y, z, r], k) => { const n = Math.round((lite ? 8 : 13) * Math.min(1.25, r)); for (let i = 0; i < n; i++) { const v = 0.95 - 1.45 * (i + 0.5) / n, h = Math.sqrt(1 - v * v), a = i * 2.4 + k * 1.7, p = [x + Math.cos(a) * h * r * 0.8, y + v * r * 0.76, z + Math.sin(a) * h * r * 0.8, r * (lite ? 0.46 : 0.4)];
    if (!list.some((q, j) => j !== k && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < q[3] * 0.72)) puffs.push(p); } });
  all.push(...puffs); for (const [i, [x, y, z, r]] of all.entries()) { const base = i < list.length; b.sph(x, y, z, r, r * 0.94, r, base ? L : mix(L, D, (i % 3) * 0.16), D, { d: base ? (lite ? 1 : 2) : lite ? 1 : 2, cn, ck: base ? 0.3 : 0.5, cy0: y0, cy1: y1, w, hide: all }); }
}
const stem = (b, h, r0, r1, far, c0 = 0xb98a6c, c1 = 0xd9ae8c) => b.path([[0, -0.9, 0], [0, 0.05, 0], [0.04, h * 0.5, 0], [0, h, 0]], [r0 * 1.7, r0 * 1.35, r0, r1], far ? 7 : 16, [c0, c0, c1, c1], { cap: false });
const round = (D) => (b, far) => { stem(b, 2.6, 0.24, 0.17, far); crown(b, [[0, 3.6, 0, 1.5], [1.05, 2.95, 0.3, 0.92], [-1.1, 3.05, 0.25, 0.95], [0.15, 4.7, 0.1, 0.95]], 0xffffff, D, far); };
export const tree = round(0xc4e8d8), maple = round(0xf6d0d2); // 단풍의 그늘은 분홍 쪽으로
export function apple(b, far) {
  const C = [[0, 2.45, 0, 1.28], [0.95, 2.0, 0.3, 0.8], [-0.98, 2.05, 0.25, 0.82]]; stem(b, 1.7, 0.2, 0.14, far); crown(b, C, 0xccf79c, 0x98e2a4, far);
  for (const [i, a, e] of [[0, 0.1, 0.35], [0, 0.95, 0.1], [0, -0.75, 0.55], [1, 0.4, 0.1], [2, -0.3, 0.0], [2, -1.0, 0.45], [1, 1.1, 0.5]].slice(0, far ? 4 : 7)) { const [x, y, z, q] = C[i], r = q * 1.17, u = x + Math.sin(a) * Math.cos(e) * r, v = y + Math.sin(e) * r * 0.94, w = z + Math.cos(a) * Math.cos(e) * r; b.sph(u, v, w, 0.21, 0.2, 0.21, 0xff8a7c, 0xf0506a, { d: far ? 1 : 2, w: 0.06 }); }
}
export function pine(b, far) { // 물방울 모양 나무
  stem(b, 1.4, 0.2, 0.16, far); const n = far ? 12 : 28, P = [[0, 5.0], [0.2, 4.86], [0.5, 4.3], [0.86, 3.4], [1.14, 2.4], [1.2, 1.8], [1.02, 1.35], [0.6, 1.12], [0, 1.08]]; b.lathe(0, 0, 0, P.slice().reverse().map(([r, y]) => [r, y, mix(0xb4e0d4, 0xffffff, ss(1, 4.6, y))]), n);
}
export function bush(b, far) { crown(b, [[0, 0.42, 0, 0.7], [0.72, 0.28, 0.1, 0.48], [-0.7, 0.3, 0.08, 0.5]], 0xffffff, 0xd0eedc, far, 0.03); }
export function tuft(b, far) { // 어느 쪽에서 봐도 소복한 도톰한 풀잎
  const lite = far || b.q < 1, n = lite ? 4 : 7; for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.3, o = i === 0 ? 0 : 1, h = i === 0 ? 0.36 : 0.3 - (i % 3) * 0.04, x = Math.cos(a) * 0.05 * o, z = Math.sin(a) * 0.05 * o, u = Math.cos(a) * 0.17 * o, v = Math.sin(a) * 0.17 * o; b.path([[x, -0.03, z], [x + u * 0.4, h * 0.55, z + v * 0.4], [x + u, h, z + v]], [0.036, 0.034, 0.012], lite ? 4 : 6, [0xb4d8b0, 0xe8f8e0, 0xffffff], { w: [0, 0.08, 0.2] }); } }
export function flower(b, far) { // 납작하고 큰 다섯 꽃잎
  const lite = b.q < 1, n = far || lite ? 1 : 2, petal = (x, y) => b.grid(far || lite ? 5 : 9, 2, (i, j) => { const a = -i / (far || lite ? 5 : 9) * TAU, r = [0, 0.055, 0.09][j]; return [x + Math.cos(a) * r, y + Math.sin(a) * r, [0.034, 0.024, -0.012][j]]; }, (i, j) => [0xffffff, 0xffffff, 0xf4e8f4][j], { wrap: true, w: 0.2 });
  for (let k = 0; k < n; k++) { const x = [0, 0.3][k], z = [0, -0.16][k], h = [0.5, 0.34][k], s = [1, 0.8][k]; b.path([[x, -0.03, z], [x + 0.03, h, z]], 0.02, far || lite ? 3 : 6, 0x8fd49a, { cap: false, w: [0, 0.2] });
    if (!far && !lite) b.sph(x + 0.1, 0.1, z + 0.02, 0.12, 0.03, 0.05, 0xa6e29a, 0x7cc88c, { d: 1, w: 0.03 });
    b.in(x + 0.03, h, z + 0.03, () => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; petal(Math.cos(a) * 0.115, Math.sin(a) * 0.115); } b.sph(0, 0, 0.03, 0.065, 0.065, 0.04, 0xffe680, 0xffc84a, { d: far ? 0 : 1, w: 0.2 }); }, { rx: -0.75, ry: k * 0.5 - 0.2, s }); } }
export function stone(b, far) { b.sph(0, 0.2, 0, 0.52, 0.36, 0.44, 0xffffff, 0xb8bcd4, { d: far ? 1 : 2 }); if (!far) b.sph(0.52, 0.1, 0.16, 0.24, 0.18, 0.22, 0xffffff, 0xb8bcd4, { d: 2 }); }
export function leafy(b, far) { // 앞쪽을 채우는 크고 둥근 잎
  const n = far ? 3 : 5; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2, l = 0.62 - Math.abs(a) * 0.12; b.in(a * 0.1, 0, (i & 1) * 0.14 - 0.07, () => { b.path([[0, -0.05, 0], [0, l * 0.5, 0]], 0.022, 6, 0x7fd08c, { cap: false, w: [0, 0.04] }); b.sph(0, l * 0.85, 0, 0.17, 0.27, 0.05, 0xffffff, 0xd4ecd0, { d: far ? 1 : 2, w: 0.1 }); }, { rz: -a * 0.85, ry: a * 0.25 }); } }
export function curb(b) { // 길가의 둥근 경계석
  const S = [[-0.2, -0.1], [-0.2, 0.05], [-0.165, 0.095], [0, 0.105], [0.165, 0.095], [0.2, 0.05], [0.2, -0.1]], X = [-0.545, -0.535, -0.5, 0.5, 0.535, 0.545], K = [0.72, 0.93, 1, 1, 0.93, 0.72];
  b.grid(6, 5, (i, j) => [X[j], S[i][1] * K[j], S[i][0] * (K[j] * 0.35 + 0.65)], (i) => (i === 0 || i === 6 ? 0xddd6e6 : 0xffffff), { flip: false }); }
export function clover(b, far) { // 바닥에 깔리는 토끼풀 무더기
  const lite = far || b.q < 1, n = lite ? 6 : 9; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.1 + Math.sqrt(i / n) * 0.5, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.75, y = 0.03 + (i % 3) * 0.015; for (let k = 0; k < 3; k++) { const t = k / 3 * TAU + i, o = 0.072; b.lathe(x + Math.cos(t) * o, y, z + Math.sin(t) * o, [[0.078, 0, 0xd8efd2], [0.055, 0.022, 0xffffff], [0, 0.026, 0xf4fff0]], lite ? 7 : 12); } } }
export const PAL = {
  tree: [0xb4f09a, 0x9aeab0, 0xd2f294, 0x94e8c8, 0xffc4dc], pine: [0x8ce0c0, 0xa2e8b8], bush: [0x9fe494, 0x86d8b4, 0xb8ea94], tuft: [0x8fdc7c, 0xa6e688], flower: [0xff9ccc, 0xffffff, 0xffd45c, 0xb8a4ff, 0xff8fa8, 0x8fc4ff], stone: [0xdcdcee, 0xc8dcf0, 0xe8dcec], leafy: [0x8ce29c, 0x84dcb4, 0xa8e88c],
  maple: [0xffcba0, 0xffb8c0, 0xffe69a, 0xffa99c, 0xffd8a8], amber: [0xffe8a8, 0xffd6b0, 0xe0f4a8, 0xffccd0], tuftWarm: [0xd0e68a, 0xf0dc8c],
};
export const GROUND = { orchard: [0x86dc74, 0xa4e884], paddy: [0x9ce27c, 0xc8ec8c], village: [0xf8e6c2, 0xf2dab0], villageGrass: [0xa8e288, 0xc8ec94], forest: [0xb4ec90, 0xe4ec94], descent: [0xa8ea94, 0xccf0a0], goal: [0xacea98, 0xd0f0a4], ranch: [0x9ae884, 0xc0f098], ridge: [0x98e08c, 0xe4e898], pass: [0x9cdca4, 0xcce8a0], market: [0xf0e0d0, 0xe8d0c8], cafe: [0xb4e4a4, 0xe4eca8], coast: [0xb0e49c, 0xdcec9c] };
export const groundTint = (id, n) => mix(GROUND[id][0], GROUND[id][1], n * 0.75);
export const TOD = [ // 밝고 맑은 하늘, 어둡지 않은 그늘. 저녁은 복숭아빛과 라벤더
  { t: 0, top: 0x55c0f4, mid: 0x9ce2f8, hor: 0xe6f9ee, sun: 0xfff0d4, si: 1.9, hs: 0xe6f4ff, hg: 0xb4d6a0, hi: 1.9, el: 0.72, m: 0x9fdcc4, w: 0x9ce4f8 },
  { t: 0.25, top: 0x46b4f4, mid: 0x90dcfa, hor: 0xe2f8f4, sun: 0xfff6e2, si: 2.0, hs: 0xe6f4ff, hg: 0xb8d6a4, hi: 1.9, el: 0.95, m: 0x94d8cc, w: 0x8cdcf8 },
  { t: 0.47, top: 0x56bcf2, mid: 0xa4e0f8, hor: 0xfdf6e0, sun: 0xfff0d0, si: 2.0, hs: 0xe8f2ff, hg: 0xd2ceac, hi: 1.85, el: 0.8, m: 0xa4d8c4, w: 0x94dcf6 },
  { t: 0.64, top: 0x6cbcec, mid: 0xbce2f0, hor: 0xffeed0, sun: 0xffe6bc, si: 2.0, hs: 0xecf0ff, hg: 0xe8d4bc, hi: 2.05, el: 0.64, m: 0xb8d4c0, w: 0x9cd8f2 },
  { t: 0.75, top: 0x7cb4ea, mid: 0xdcdcec, hor: 0xffe6c0, sun: 0xffdca8, si: 2.0, hs: 0xf0ecff, hg: 0xecd2c4, hi: 2.35, el: 0.5, m: 0xc4c4d8, w: 0xa4d4f4 },
  { t: 0.87, top: 0x90a4ec, mid: 0xffcfc8, hor: 0xffe4b8, sun: 0xffdcb4, si: 1.95, hs: 0xfcf0f8, hg: 0xf0dccc, hi: 2.6, el: 0.42, m: 0xccb4dc, w: 0xb8c0f4 },
  { t: 1, top: 0x9094e4, mid: 0xffb8c4, hor: 0xffdcb0, sun: 0xffd4ac, si: 1.9, hs: 0xfcecf6, hg: 0xf0d8cc, hi: 2.6, el: 0.38, m: 0xc4a4d4, w: 0xd0b0ec },
  { t: 1.3, top: 0x5c66c4, mid: 0xa48cd8, hor: 0xffb4b0, sun: 0xffc4b8, si: 1.6, hs: 0xdcd8fc, hg: 0xc8b8d8, hi: 2.45, el: 0.36, m: 0x8c80c4, w: 0x9c94e0 }, // 초저녁(c7)
  { t: 1.6, top: 0x141b48, mid: 0x26326e, hor: 0x5a62a6, sun: 0xe6ecff, si: 1.75, hs: 0xe4e8ff, hg: 0xc0c4e0, hi: 2.2, el: 0.7, m: 0x28306a, w: 0x34448c }, // 한밤(c8)
  { t: 1.8, top: 0x3a4a9c, mid: 0x7a84d0, hor: 0xe4b4d4, sun: 0xf4dcf0, si: 1.6, hs: 0xdce0ff, hg: 0xc8bcd8, hi: 2.35, el: 0.5, m: 0x6c74b8, w: 0x7c88d4 }, // 새벽(c9)
  { t: 2, top: 0x6c94e4, mid: 0xc8b4e8, hor: 0xffcfb4, sun: 0xffd8c0, si: 1.8, hs: 0xf0e8ff, hg: 0xe4d0d0, hi: 2.5, el: 0.4, m: 0xa49cd8, w: 0xa4b0ec }, // 동트기 전
  { t: 2.2, top: 0x74b0f0, mid: 0xf0c8dc, hor: 0xffc890, sun: 0xffc49c, si: 1.9, hs: 0xf8ecff, hg: 0xf0d8cc, hi: 2.4, el: 0.42, m: 0xc4a8d8, w: 0xa8c4f4 }, // 해가 막 떠오를 때(c10)
  { t: 2.4, top: 0x68b4f4, mid: 0xe4d4e4, hor: 0xffd088, sun: 0xffd29c, si: 2.0, hs: 0xf4f4ff, hg: 0xe8dcc4, hi: 2.1, el: 0.5, m: 0xb8c8e4, w: 0x94d4f8 }, // 해돋이
];
