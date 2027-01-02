// 새벽 시장과 바닷가 커피 거리(c9)의 소품 모양. 가게 이름이나 상표는 넣지 않는다
import { mix } from './clay.js';
const TAU = Math.PI * 2, WOOD = 0xc99662, WOODL = 0xecc48c;
export function cart(b) { // 손수레 몸통. 앞 = +x, 원점 = 길바닥. 높이 0.75 안쪽이 부딪히는 몸이다
  b.rbox(0, 0.42, 0, 1.16, 0.13, 0.9, 0.05, 0x4aa8ec, 0x86d0ff); for (const z of [-0.43, 0.43]) b.rbox(0, 0.55, z, 1.16, 0.18, 0.07, 0.03, 0x4aa8ec, 0x9cdcff); for (const x of [-0.55, 0.55]) b.rbox(x, 0.55, 0, 0.07, 0.18, 0.86, 0.03, 0x4aa8ec, 0x9cdcff);
  const C = [[0xff8a7c, 0xf0506a], [0xffd45c, 0xf0a83a], [0xa8e88c, 0x5cc07a]]; for (let i = 0; i < 9; i++) { const c = C[Math.floor(i / 3)]; b.sph(-0.34 + Math.floor(i / 3) * 0.34, 0.63 + (i & 1) * 0.03, -0.25 + (i % 3) * 0.25, 0.15, 0.13, 0.13, c[0], c[1], { d: 1 }); }
  for (const z of [-0.3, 0.3]) b.path([[-0.55, 0.5, z], [-0.82, 0.68, z], [-0.96, 0.86, z]], 0.035, 7, 0xffffff); b.path([[-0.96, 0.86, -0.32], [-0.96, 0.86, 0.32]], 0.045, 8, 0xff8f7c); // 뒤쪽 손잡이
  b.path([[0.5, 0.5, 0.36], [0.5, 1.02, 0.36]], 0.025, 6, WOOD); b.sph(0.5, 1.1, 0.36, 0.12, 0.14, 0.12, 0xffeeb0, 0xffb84a, { d: 1, w: 0.03 }); b.sph(0.6, 0.5, -0.3, 0.07, 0.08, 0.07, 0xffe07a, 0xe8a830, { d: 1 }); // 등불과 작은 종
}
export function wheel(b) { b.ring(0, 0, 0, 0.23, 0.055, 18, 6, 0x5a5468); b.sph(0, 0, 0, 0.07, 0.07, 0.06, 0xffe07a, 0xe8a830, { d: 1 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.path([[0, 0, 0], [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0]], 0.02, 5, 0xfff6e8); } }
export function bulbs(b, far) { // 기둥 하나와 다음 기둥까지 늘어진 전구 줄(8m)
  const C = [0xffc03a, 0xff9a4a, 0xffd860]; b.path([[-4, -0.3, 0], [-4, 3.3, 0]], [0.07, 0.05], far ? 5 : 8, 0xf4ece0); b.sph(-4, 3.34, 0, 0.1, 0.1, 0.1, 0xffe07a, 0xe8a830, { d: 1 });
  const y = (u) => 3.22 - 0.75 * (1 - (2 * u - 1) ** 2), n = far ? 5 : 8; b.path(Array.from({ length: n + 1 }, (_, i) => [-4 + 8 * i / n, y(i / n), 0]), 0.018, 4, 0x8a7a94); for (let i = 1; i < n; i++) b.sph(-4 + 8 * i / n, y(i / n) - 0.13, 0, 0.12, 0.15, 0.12, 0xfff0a0, C[i % 3], { d: far ? 0 : 1, w: 0.03 });
}
export function steamer(b) { // 김이 오르는 만두 찜통
  b.rbox(0, 0.42, 0, 1.3, 0.84, 1.0, 0.07, 0xff9c8c, 0xffc4b4, 2); b.rbox(0, 0.9, 0, 1.46, 0.1, 1.12, 0.04, WOOD, WOODL); for (let i = 0; i < 3; i++) { const y = 0.98 + i * 0.2; b.cyl(0, y, 0, 0.42, 0.42, 0.18, 20, i & 1 ? 0xf0cc94 : 0xe2b674); b.ring(0, y + 0.17, 0, 0.42, 0.025, 20, 5, 0xb8844e); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.sph(Math.cos(a) * 0.23, 1.6, Math.sin(a) * 0.23, 0.13, 0.1, 0.13, 0xffffff, 0xf4e4d8, { d: 1 }); }
}
export function crates(b) { const C = [[0xff8a7c, 0xf0506a], [0xffb84a, 0xf08a3a], [0xa8e88c, 0x5cc07a], [0xc8a4f4, 0x9468d0]]; for (let k = 0; k < 4; k++) b.in((k % 2) * 0.95 - 0.47, k > 1 ? 0.48 : 0, k > 1 ? -0.5 : 0.25, () => { b.rbox(0, 0.22, 0, 0.86, 0.42, 0.66, 0.04, WOOD, WOODL); for (let i = 0; i < 6; i++) b.sph(-0.26 + (i % 3) * 0.26, 0.46, -0.14 + Math.floor(i / 3) * 0.28, 0.14, 0.13, 0.14, ...C[k], { d: 1 }); }); }
function cup(b, k = 1) { b.lathe(0, 0, 0, [[0, 0], [0.26 * k, 0, 0xffffff], [0.36 * k, 0.62 * k, 0xffffff], [0.38 * k, 0.66 * k, 0xfff6ea], [0.33 * k, 0.64 * k, 0x9a6448], [0, 0.62 * k, 0x8a583e]], 22, 0xffffff); const P = Array.from({ length: 9 }, (_, i) => { const a = -1.3 + i / 8 * 2.6; return [(0.3 + Math.cos(a) * 0.2) * k, (0.34 + Math.sin(a) * 0.2) * k, 0]; }); b.path(P, 0.045 * k, 7, 0xffffff); }
export const cafe = (c, big) => (b, far) => { // 바다를 보는 둥근 커피집. 앞 = 길 쪽(+z)
  const W = big ? 6.4 : 5, H = big ? 4.6 : 3.1, D = mix(c, 0x6a5a80, 0.25), lo = far || b.q < 0.5; b.rbox(0, H / 2, 0, W, H, 4, 0.32, mix(c, 0xffffff, 0.35), mix(c, 0xffffff, 0.72), 2); b.rbox(0, H + 0.06, 0, W + 0.3, 0.24, 4.3, 0.1, D, c);
  for (const [y, h] of big ? [[1.35, 1.7], [3.45, 1.3]] : [[1.35, 1.7]]) for (const x of [-W * 0.29, W * 0.06]) { b.rbox(x, y, 2.0, W * 0.3, h, 0.1, 0.04, 0xffffff, 0xffffff); b.rbox(x, y, 2.05, W * 0.3 - 0.2, h - 0.2, 0.06, 0.03, 0xffd98c, 0xfff0bc); } // 환한 창
  b.rbox(W * 0.37, 1.1, 2.02, 0.95, 2.1, 0.1, 0.05, WOOD, WOODL); if (lo) return;
  const n = 10; b.grid(n, 4, (i, j) => [(i / n - 0.5) * (W + 0.2), 2.72 - 0.16 * j, 2.0 + 0.32 * j], (i) => (i & 1 ? 0xffffff : c), { flip: true, w: 0.02 }); b.grid(n, 1, (i, j) => [(i / n - 0.5) * (W + 0.2), 2.08 - 0.2 * j + (j ? 0.05 * (i & 1) : 0), 3.28], (i) => (i & 1 ? 0xffffff : c), { flip: true });
  b.in(-W * 0.24, H + 0.2, 0.9, () => cup(b, 1.5));
};
export function parasol(c) { return (b) => { b.path([[0, 0, 0], [0, 2.3, 0]], 0.04, 7, 0xffffff); b.lathe(0, 1.95, 0, [[1.25, 0, c], [1.2, 0.07, c], [0.7, 0.32, mix(c, 0xffffff, 0.35)], [0, 0.46, 0xffffff]], 16, c); b.cyl(0, 0.72, 0, 0.48, 0.48, 0.07, 18, 0xffffff); b.in(0.16, 0.79, 0.1, () => cup(b, 0.34)); for (const x of [-0.85, 0.85]) { b.cyl(x, 0, 0, 0.2, 0.25, 0.44, 12, mix(c, 0xffffff, 0.3)); } }; }
export function buoy(b) { b.path([[0, -0.4, 0], [0, 0.9, 0]], 0.09, 8, 0xffffff); b.ring(0, 0.72, 0.1, 0.27, 0.09, 18, 7, 0xff7a68); }
export function fishing(b) { // 새벽 바다의 작은 고깃배
  b.in(0, 0, 0, () => { b.sph(0, 0.25, 0, 1.9, 0.62, 0.72, 0xffffff, 0x58b4ec, { d: 2 }); b.rbox(0, 0.62, 0, 2.5, 0.12, 0.95, 0.05, WOOD, WOODL); b.rbox(-0.4, 1.12, 0, 0.9, 0.9, 0.7, 0.1, 0xffffff, 0xffffff); b.rbox(-0.4, 1.62, 0, 1.1, 0.14, 0.9, 0.05, 0xff8f7c, 0xffb4a4); b.path([[0.7, 0.6, 0], [0.7, 2.1, 0]], 0.04, 6, 0xffffff); b.sph(0.7, 2.18, 0, 0.17, 0.19, 0.17, 0xfff4c0, 0xffc84a, { d: 1 }); });
}
