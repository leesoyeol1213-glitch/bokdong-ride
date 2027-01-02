// 정동진 바닷길(c10)의 소품 모양. 실제 역이나 공원을 그대로 옮긴 것이 아니라 분위기만 담은 장난감이다. 앞 = 길 쪽(+z)
import { mix } from './clay.js';
const TAU = Math.PI * 2, WOOD = 0xc99662, WOODL = 0xecc48c;
const turn = (r, n = 30) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * TAU) * r, Math.sin(i / n * TAU) * r, 0]);
export function hourglass(b) { // 바퀴처럼 둥근 커다란 모래시계
  const n = b.q < 0.5 ? 16 : 34, R = 3.1, up = [0, 0, 1]; b.rbox(0, 0.22, 0, 5.2, 0.44, 2.6, 0.16, 0xf4e4dc, 0xffffff, 2); b.rbox(0, 0.6, 0, 3.2, 0.4, 1.9, 0.14, 0xffc8b8, 0xffe4d8, 2);
  b.in(0, 3.95, 0, () => { b.path(turn(R, n), Array(n + 1).fill([0.28, 0.62]), 12, 0xff8f86, { closed: true, up }); for (const z of [-0.64, 0.64]) b.in(0, 0, z, () => b.path(turn(R, n), 0.11, 8, 0xffe07a, { closed: true, up }));
    const G = 0xe4f8ff, S = 0xffcf70, SL = 0xffe09a; b.lathe(0, 0, 0, [[1.84, -2.05, S], [1.75, -1.68, S], [1.5, -1.3, SL], [1.49, -1.29, 0xffffff], [1.24, -1.02, G], [0.46, -0.33, G], [0.16, 0, S], [0.46, 0.33, S], [1.0, 0.8, SL], [1.01, 0.81, 0xffffff], [1.24, 1.02, G], [1.75, 1.68, G], [1.84, 2.05, G]], 26, G); // 유리와 모래
    for (const y of [-2.16, 2.16]) b.cyl(0, y - 0.12, 0, 2.02, 2.02, 0.24, 28, 0xffe07a, 0xfff0b0); });
}
export function lighthouse(b) { // 방파제 끝의 빨간 등대
  b.rbox(0, 0.3, 0, 3.4, 1.4, 3.4, 0.3, 0xe4dfe8, 0xffffff, 2); b.lathe(0, 1, 0, [[1.05, 0, 0xff8378], [0.92, 1.6, 0xff8378], [0.915, 1.61, 0xffffff], [0.8, 3.0, 0xffffff], [0.795, 3.01, 0xff8378], [0.7, 4.4, 0xff9a8c], [1.0, 4.42, 0xffffff], [1.0, 4.62, 0xffffff], [0.55, 4.63, 0xfff0a0], [0.55, 5.4, 0xfff6c8], [0.75, 5.42, 0xff8378], [0, 6.1, 0xff9a8c]], 22, 0xffffff);
}
export function rocks(b) { for (const [x, y, z, r] of [[0, 0, 0, 1.5], [1.7, -0.2, 0.4, 1.0], [-1.5, -0.3, -0.3, 1.1], [0.5, -0.4, 1.2, 0.8]]) b.sph(x, y, z, r, r * 0.8, r * 0.9, 0xe8dcec, 0xa8a0c4, { d: 2, lump: 0.1, seed: x * 3 }); for (const [x, z] of [[0, 0], [1.7, 0.4]]) b.sph(x, x ? 0.55 : 1.14, z, 0.5, 0.2, 0.45, 0xb4ec9c, 0x84d4a0, { d: 1 }); }
export function platform(b) { // 바다 앞 작은 기차역
  b.rbox(0, 0.28, 0, 15, 0.56, 2.3, 0.1, 0xe8dce4, 0xfff6ec, 2); b.rbox(0, 0.58, -0.95, 15, 0.04, 0.26, 0.02, 0xffd45c, 0xffe07a);
  for (const x of [-4.6, 0, 4.6]) { b.path([[x, 0.5, 0.2], [x, 3.0, 0.2]], 0.09, 8, 0xffffff); } b.rbox(0, 3.12, 0, 11.4, 0.22, 2.6, 0.1, 0x6cb8f0, 0xa8dcff, 2);
  for (const x of [-2.3, 2.3]) { b.rbox(x, 0.95, 0.1, 1.9, 0.1, 0.5, 0.04, WOOD, WOODL); for (const k of [-0.7, 0.7]) b.rbox(x + k, 0.74, 0.1, 0.1, 0.36, 0.4, 0.03, 0xffffff, 0xffffff); }
}
export function train(b) { // 장난감 바다 열차
  for (let k = 0; k < 3; k++) b.in(k * 5.7 - 5.7, 0, 0, () => { const c = [0xff9486, 0xffd066, 0x74c4f4][k]; b.rbox(0, 1.5, 0, 5.4, 2.1, 2.1, 0.4, c, mix(c, 0xffffff, 0.5), 2); b.rbox(0, 0.72, 0, 5.42, 0.34, 2.14, 0.1, 0xffffff, 0xffffff); b.rbox(0, 2.66, 0, 4.7, 0.18, 1.7, 0.08, 0xffffff, 0xffffff);
    for (let i = 0; i < 4; i++) b.rbox(-1.8 + i * 1.2, 1.72, 1.05, 0.9, 0.82, 0.08, 0.04, 0x9adcf8, 0xe4f8ff); for (const x of [-1.7, -0.9, 0.9, 1.7]) b.in(x, 0.34, 0.95, () => { b.ring(0, 0, 0, 0.27, 0.08, 16, 6, 0x5a5468); b.sph(0, 0, 0, 0.16, 0.16, 0.08, 0xffe07a, 0xe8a830, { d: 1 }); }); if (k < 2) b.rbox(2.85, 0.75, 0, 0.5, 0.2, 0.3, 0.05, 0x6a6480, 0x8a84a0); });
}
export function shell(b) { b.sph(0, 0.05, 0, 0.2, 0.09, 0.17, 0xffc8d8, 0xff9cb8, { d: 1 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.sph(0.6 + Math.cos(a) * 0.13, 0.04, 0.2 + Math.sin(a) * 0.13, 0.1, 0.05, 0.06, 0xffb46a, 0xf0904a, { d: 1 }); } }
