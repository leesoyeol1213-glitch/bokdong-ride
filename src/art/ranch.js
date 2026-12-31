// 대관령 목장의 소품: 양, 짚더미, 헛간, 풍력발전기. 앞은 +X
import { mix, ss } from './clay.js';
const TAU = Math.PI * 2, FACE = 0xf4d8c4, FD = 0xe0b4a4, WOOL = 0xffffff, WD = 0xdcdcf0;
export function sheep(b, far, graze = false) { // 솜뭉치 몸, 짧은 다리, 졸린 얼굴
  const d = far ? 1 : 2, W = [[0, 0.54, 0, 0.42], [0.3, 0.58, 0, 0.35], [-0.33, 0.55, 0, 0.37], [0.18, 0.56, 0.25, 0.27], [-0.18, 0.55, 0.26, 0.28], [0.18, 0.56, -0.25, 0.27], [-0.18, 0.55, -0.26, 0.28], [0.12, 0.82, 0.05, 0.29], [-0.2, 0.8, -0.04, 0.29]];
  for (const [x, y, z, r] of far ? W.slice(0, 3) : W) b.sph(x, y, z, r, r * 0.92, r, WOOL, WD, { d, cn: [0, 0.52, 0], ck: 0.3, cy0: 0.15, cy1: 1.1, hide: far ? undefined : W });
  for (const x of [-0.24, 0.24]) for (const z of [-0.17, 0.17]) b.path([[x, 0.34, z], [x, 0.1, z], [x, 0.02, z]], [0.085, 0.078, 0.085], far ? 4 : 10, [FD, FD, 0x9a7a78]);
  b.sph(-0.69, 0.62, 0, 0.13, 0.12, 0.12, WOOL, WD, { d: 1 });
  b.in(graze ? 0.62 : 0.6, graze ? 0.36 : 0.8, 0, () => {
    b.sph(0, 0, 0, 0.2, 0.19, 0.17, FACE, FD, { d }); b.sph(0.13, -0.05, 0, 0.13, 0.11, 0.125, 0xffe8d8, FACE, { d }); b.sph(-0.05, 0.16, 0, 0.17, 0.12, 0.17, WOOL, WD, { d: far ? 1 : 2 });
    for (const s of [-1, 1]) { b.in(-0.05, 0.06, s * 0.19, () => b.sph(0, 0, s * 0.08, 0.055, 0.04, 0.12, FACE, 0xf4a8a4, { d: 1 }), { rx: s * 0.35 }); if (!far) { b.sph(0.14, 0.055, s * 0.105, 0.025, 0.035, 0.025, 0x3a2a34, 0x3a2a34, { d: 1 }); b.sph(0.158, 0.068, s * 0.108, 0.009, 0.011, 0.009, 0xffffff, 0xffffff, { d: 0 }); b.sph(0.15, -0.025, s * 0.115, 0.03, 0.02, 0.015, 0xffa8a8, 0xffa8a8, { d: 1 }); } }
    if (!far) b.sph(0.255, -0.03, 0, 0.02, 0.022, 0.035, 0xd88888, 0xc87878, { d: 1 });
  }, { rz: graze ? -1.0 : 0 });
}
export const ewe = (b, far) => sheep(b, far, true);
export function mound(b) { // 양이 올라서는 둥근 짚더미 두 개와 네모 짚단
  const L = 0xffdc6c, D = 0xf0b848, low = b.q < 1;
  for (const x of [-0.56, 0.56]) { b.path([[x, 0.38, -0.86], [x, 0.38, -0.78], [x, 0.38, 0.78], [x, 0.38, 0.86]], [0.42, 0.5, 0.5, 0.42], low ? 12 : 22, [D, L, L, D], { cap: false, up: [0, 1, 0] }); for (const e of [-1, 1]) { b.sph(x, 0.38, e * 0.85, 0.42, 0.42, 0.045, 0xffeca4, 0xf4c860, { d: 2 }); b.path(Array.from({ length: low ? 9 : 17 }, (_, i) => { const a = i * (low ? 1.5 : 0.8), r = 0.05 + i * (low ? 0.036 : 0.018); return [x + Math.cos(a) * r, 0.38 + Math.sin(a) * r, e * 0.9]; }), 0.018, 4, 0xe0a840); } }
  b.rbox(0, 0.9, 0, 1.15, 0.36, 1.2, 0.12, D, 0xffe890, 2); for (const z of [-0.34, 0.34]) b.rbox(0, 0.905, z, 1.18, 0.38, 0.07, 0.03, 0xff8a7c, 0xffa498);
}
export function barn(b) { // 산호색 지붕의 나무 헛간
  b.rbox(0, 1.35, 0, 6.4, 2.9, 4.2, 0.14, 0xf0d8bc, 0xfff2dc, 2);
  const roof = [[-2.75, 2.45], [-1.7, 3.75], [0, 4.55], [1.7, 3.75], [2.75, 2.45]]; for (let i = 0; i < 4; i++) { const [z0, y0] = roof[i], [z1, y1] = roof[i + 1], l = Math.hypot(z1 - z0, y1 - y0); b.in(0, (y0 + y1) / 2, (z0 + z1) / 2, () => b.rbox(0, 0, 0, 7.2, 0.2, l + 0.16, 0.08, 0xf08878, 0xffa898, 2), { rx: -Math.atan2(y1 - y0, z1 - z0) }); }
  for (const s of [-1, 1]) b.grid(4, 1, (i, j) => { const [z, y] = roof[i]; return [s * 3.12, j ? 2.6 : y - 0.04, j ? z * 0.76 : z * 0.97]; }, 0xfff2dc, { flip: s < 0 });
  b.rbox(0, 1.1, 2.12, 2.2, 2.2, 0.12, 0.05, 0xf08878, 0xffa898); for (const a of [-1, 1]) b.path([[-0.95, 1.1 + a * 0.95, 2.21], [0.95, 1.1 - a * 0.95, 2.21]], 0.07, 6, 0xffffff); for (const x of [-1.1, 1.1]) b.path([[x, 0.05, 2.2], [x, 2.2, 2.2]], 0.07, 6, 0xffffff); b.path([[-1.1, 2.2, 2.2], [1.1, 2.2, 2.2]], 0.07, 6, 0xffffff);
  for (const x of [-2.2, 2.2]) { b.rbox(x, 1.6, 2.12, 0.9, 0.9, 0.12, 0.05, 0xffffff); b.rbox(x, 1.6, 2.17, 0.68, 0.68, 0.08, 0.03, 0x9cd8f4, 0xc4ecfc); }
}
export function tower(b) { b.path([[0, -2, 0], [0, 0, 0], [0, 12, 0], [0, 24, 0]], [0.95, 0.85, 0.62, 0.42], 14, [0xf4f4fc, 0xf8f8ff, 0xffffff, 0xffffff]); b.path([[0, 24.1, -0.9], [0, 24.1, -0.6], [0, 24.1, 1.1], [0, 24.1, 1.35]], [0.4, 0.62, 0.55, 0.35], 12, 0xffffff, { up: [0, 1, 0] }); }
export function blades(b) { // 원점 = 회전축, 앞은 +Z
  b.sph(0, 0, 0.1, 0.55, 0.55, 0.7, 0xffffff, 0xe4e4f4, { d: 2 });
  for (let k = 0; k < 3; k++) b.in(0, 0, 0, () => b.path([[0, 0.2, 0], [0.12, 2.4, 0], [0.1, 6, 0], [0, 10.4, 0]], [[0.12, 0.3], [0.13, 0.62], [0.09, 0.42], [0.04, 0.1]].map(([t, w]) => [t, w]), 8, [0xffffff, 0xffffff, 0xffffff, 0xffb0a4], { up: [0, 0, 1] }), { rz: k * TAU / 3 });
}
// ── 풍차 능선(c7): 바람개비. 파랑은 등바람, 산호는 맞바람
export const WINDY = { 1: [0x5cc4f8, 0xc8f0ff], '-1': [0xff7a68, 0xffd8c4] };
export function pinhead(b, [c, l], k = 1) { // 원점 = 회전축, 앞은 -X(달려오는 복동이 쪽)
  for (let i = 0; i < 4; i++) b.in(0, 0, 0, () => { b.sph(-0.02, 0.27 * k, 0.12 * k, 0.05 * k, 0.24 * k, 0.17 * k, i & 1 ? l : c, i & 1 ? l : c, { d: 2 }); b.sph(-0.05, 0.16 * k, 0.02 * k, 0.045 * k, 0.17 * k, 0.08 * k, 0xffffff, l, { d: 1 }); }, { rx: i * TAU / 4 });
  b.sph(-0.09 * k, 0, 0, 0.07 * k, 0.085 * k, 0.085 * k, 0xffe07a, 0xf0b040, { d: 2 });
}
export function windPole(b, [c, l], dir) { // 바람 자리의 시작을 알리는 장대와 바람 자루
  b.path([[0, -0.2, 0], [0, 4.7, 0]], [0.1, 0.075], 12, 0xffffff); for (const y of [0.7, 1.5, 2.3, 3.1]) b.path([[0, y, 0], [0, y + 0.36, 0]], 0.108, 12, c); b.sph(0, 4.78, 0, 0.13, 0.13, 0.13, 0xffe07a, 0xf0b040, { d: 2 });
  const P = [0, 0.45, 0.9, 1.35, 1.8, 2.2]; for (let i = 0; i < 5; i++) b.path([[dir * (0.12 + P[i]), 4.4 - P[i] * 0.06, 0], [dir * (0.12 + P[i + 1]), 4.4 - P[i + 1] * 0.06, 0]], [0.36 - i * 0.045, 0.32 - i * 0.045], 14, i & 1 ? 0xffffff : c, { up: [0, 1, 0] });
}
export function spinGate(b) { // 바람개비를 매단 줄. 숙여서 지난다
  for (const z of [-2.75, 2.75]) { b.path([[0, -0.1, z], [0, 3.35, z]], 0.09, 14, 0xffffff); for (let i = 0; i < 3; i++) b.path([[0, 0.5 + i * 0.95, z], [0, 0.86 + i * 0.95, z]], 0.098, 14, [0xffb84a, 0x7cd8a4, 0xb89cf8][i]); b.sph(0, 3.45, z, 0.15, 0.15, 0.15, 0xffe07a, 0xe0982a, { d: 2 }); }
  b.path(Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [0, 3.0 - 0.32 * (1 - u * u), u * 2.75]; }), 0.035, 7, 0x7a6a8c);
  const C = [[0xffb84a, 0xffecc0], [0x7cd8a4, 0xd8f8dc], [0xb89cf8, 0xe8dcff], [0xff94b4, 0xffdce8], [0x5cc4f8, 0xc8f0ff]];
  for (let i = 0; i < 5; i++) { const u = (i - 2) / 2.35, y = 3.0 - 0.32 * (1 - u * u) - 0.62; b.path([[0, y + 0.62, u * 2.75], [0, y, u * 2.75]], 0.022, 6, 0x7a6a8c); b.in(-0.03, y, u * 2.75, () => pinhead(b, C[i], 1.18), { rx: i * 0.5 }); }
}
