// 새로 합류한 주연들: 정석사, 모도, 브라질리언, 킴리, 그리고 숨은 인물 다크(만든 사람)
import { mix, ss, lerp } from './clay.js';
import { hairCap, lock, skull, surf } from './face.js';
import { at, trunk, strip, patch, collar, legs, NORMAL, SLIM } from './body.js';

const TAU = Math.PI * 2, loop = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n * TAU)), same = (n, r) => Array.from({ length: n + 1 }, () => r);
const fringe = (b, c, list, off = 0.022) => { for (const [z0, y1, z1, r] of list) lock(b, 0.152, z0, y1, z1, r, c, off); };
// 안경: p가 크면 네모, 2면 동그라미
function glasses(b, c, p, rz, ry, r = 0.0062) {
  const pw = (v) => Math.sign(v) * Math.abs(v) ** (2 / p);
  for (const s of [-1, 1]) {
    b.path(loop(28, (a) => surf(0.002 + pw(Math.sin(a)) * ry, s * 0.073 + pw(Math.cos(a)) * rz, 0.02)), same(28, r), 7, c, { closed: true, up: [1, 0, 0] });
    b.path([surf(0.012, s * (0.073 + rz), 0.02), surf(0.016, s * 0.158, 0.02), [0.05, 0.018, s * 0.2], [-0.02, 0.012, s * 0.2]], r, 7, c);
  }
  b.path([surf(0.008, -0.073 + rz, 0.02), surf(0.016, 0, 0.022), surf(0.008, 0.073 - rz, 0.02)], r, 7, c);
}
// 깃 달린 셔츠: 단추선과 접은 깃. open: 앞섶을 연다
function shirt(b, pf, c, pant, { button = 0xffffff, col } = {}) {
  trunk(b, pf, 0.56, 1.165, col || ((y) => (y < 0.6 ? pant : c))); const L = mix(c, 0xffffff, 0.16);
  strip(b, pf, [[1.1, 0], [0.62, 0]], [0.004, 0.016], L, 0.003); for (const y of [1.0, 0.9, 0.8, 0.7]) { const p = at(pf, y, 0, 0.008); b.sph(p[0], p[1], p[2], 0.005, 0.009, 0.009, button, mix(button, 0, 0.25), { d: 1 }); }
  for (const s of [-1, 1]) b.path([[-0.03, 1.155, s * 0.074], [0.042, 1.146, s * 0.068], [0.09, 1.112, s * 0.045], [0.12, 1.07, s * 0.062]], [[0.012, 0.022], [0.013, 0.032], [0.012, 0.036], [0.005, 0.012]], 10, L, { up: [0, 1, 0] });
}

export const CREW = {
  // 정석사: 네모난 뿔테 안경과 옆으로 넘긴 갈색 머리, 올리브 셔츠, 침낭까지 얹은 커다란 여행 배낭
  js: { skin: 0xffcfa8, hair: 0x40302a, iris: 0x2a1c18, blush: 0.45, brow: 1.2, browUp: 0.008, toothy: true, size: [1, 1.03], sleeve: 0x7d9a55, cuff: 0xa9c37c, sl: 0.5, fat: 1.35, body: NORMAL,
    head(b) { const c = 0x4a372f, L = mix(c, 0xffffff, 0.12); hairCap(b, c, { front: 0.25, side: 0.46, back: 0.7, th: 0.03, locks: 0.008, wave: 10, zig: 0.012 });
      for (let i = 0; i < 6; i++) { const t = i / 5; b.path([[0.13 - t * 0.06, 0.135 + t * 0.045, 0.07], [0.135 - t * 0.065, 0.175 + t * 0.03, 0.03], [0.125 - t * 0.065, 0.178 + t * 0.03, -0.04], [0.085 - t * 0.06, 0.12 + t * 0.03, -0.125]], [0.01, 0.027, 0.031, 0.01], 10, [c, L, L, c]); }
      fringe(b, c, [[-0.05, 0.09, -0.115, 0.028]], 0.024); glasses(b, 0x25222a, 5, 0.049, 0.043, 0.0068); },
    wear(b, pf) { shirt(b, pf, 0x7d9a55, 0x8a6f4e, { button: 0xf4eedd }); for (const s of [-1, 1]) { patch(b, pf, 0.88, 0.97, s * 0.62 - 0.24, s * 0.62 + 0.24, 0x8fae64, 0.01); strip(b, pf, [[1.12, s * 1.75], [1.06, s * 0.9], [0.92, s * 0.72], [0.76, s * 1.1], [0.7, s * 1.8]], [0.011, 0.021], 0x5b4636, 0.012); } strip(b, pf, [[0.985, -0.75], [0.985, 0], [0.985, 0.75]], [0.007, 0.011], 0x4a3a30, 0.014);
      const k = at(pf, 0.985, 0, 0.022); b.rbox(k[0], k[1], k[2], 0.014, 0.03, 0.05, 0.006, 0x2f2a30, 0x5a5460);
      legs(b, { pant: 0x8a6f4e, len: 1.15, low: 0xd8d0bc, lowTop: 1.62, skin: 0xffcfa8, shoe: 0xa86a3a, sole: 0x3a2a24, r: 1.02 });
      b.in(-0.25, 0.92, 0, () => { b.rbox(0, 0, 0, 0.19, 0.46, 0.34, 0.07, 0x9a5a34, 0xd08a52, 3); b.rbox(-0.09, -0.08, 0, 0.08, 0.2, 0.25, 0.035, 0x7a4528, 0xb8713f, 3); for (const s of [-1, 1]) b.rbox(-0.01, -0.09, s * 0.19, 0.12, 0.2, 0.07, 0.03, 0x4f6a3a, 0x7d9a55, 2);
        b.path([[0, 0.3, -0.25], [0, 0.3, -0.235], [0, 0.3, 0.235], [0, 0.3, 0.25]], [0.07, 0.092, 0.092, 0.07], 18, [0x3f7f93, 0x5aa3b5, 0x5aa3b5, 0x3f7f93]); for (const s of [-1, 1]) { b.path(loop(20, (a) => [Math.cos(a) * 0.096, 0.3 + Math.sin(a) * 0.096, s * 0.13]), same(20, [0.006, 0.014]), 6, 0x4a3a30, { closed: true, up: [0, 0, 1] }); b.sph(0, 0.3, s * 0.252, 0.034, 0.034, 0.006, 0x8fd0de, 0x3f7f93, { d: 1 }); } }); }, // 배낭과 돌돌 만 침낭
    hold: { arm: [[0.03, 0.88, 0.295], [0.17, 1.03, 0.25], 'grab'], at: [0.06, 0.07, 0.01], build(b) { b.in(0, 0, 0, () => { b.rbox(0, 0, 0, 0.018, 0.17, 0.09, 0.012, 0x2c2e3a, 0x4c5062, 2); b.rbox(0.008, 0, 0, 0.008, 0.148, 0.076, 0.006, 0x9adcff, 0xd8f4ff); b.sph(-0.01, 0.055, -0.022, 0.006, 0.013, 0.013, 0x8fd4ff, 0x2a5a9a, { d: 2 }); }, { rx: 0.12, ry: 0.3 }); } } }, // 사진 찍는 휴대폰

  // 모도: 매끈한 머리와 동그란 안경, 하늘빛 셔츠에 남색 넥타이, 손에 든 커피
  md: { skin: 0xffcba6, hair: 0x3a3032, iris: 0x2a2026, blush: 0.5, brow: 1.15, ear: 1.2, smirk: true, calm: true, size: [1.02, 1.0], sleeve: 0xc9d8ee, cuff: 0xf4f8ff, sl: 0.62, fat: 1.35, body: NORMAL,
    head(b) { glasses(b, 0x3a3a48, 2, 0.05, 0.05, 0.0058); },
    wear(b, pf) { const c = 0xc9d8ee, T = 0x2f4674; shirt(b, pf, c, 0x4a5068); const K = at(pf, 1.085, 0, 0.018); b.sph(K[0], K[1], K[2], 0.017, 0.022, 0.025, mix(T, 0xffffff, 0.18), T, { d: 2 });
      b.grid(4, 10, (i, j) => { const v = j / 10, w = v < 0.12 ? lerp(0.004, 0.038, v / 0.12) : lerp(0.038, 0.016, (v - 0.12) / 0.88), p = at(pf, lerp(0.74, 1.075, v), 0, 0.016); return [p[0] + 0.005 * (1 - ((i - 2) / 2) ** 2), p[1], (0.5 - i / 4) * 2 * w]; }, (i, j) => (j % 4 === 2 ? 0xd8503f : T));
      const q = at(pf, 0.93, 0.62, 0.014); b.sph(q[0], q[1], q[2], 0.006, 0.02, 0.024, 0xffd45c, 0xc98a2a, { d: 1 }); patch(b, pf, 0.86, 0.95, 0.4, 0.88, 0xdbe6f6, 0.007); strip(b, pf, [[0.61, -3.1], [0.61, 0], [0.61, 3.1]], [0.008, 0.017], 0x5b3a28, 0.006);
      legs(b, { pant: 0x4a5068, len: 1.95, low: 0x4a5068, lowTop: 0, shoe: 0x5b3a28, sole: 0x2a1c18, r: 1.04 }); },
    hold: { arm: [[0.03, 0.87, 0.295], [0.16, 1.0, 0.27], 'grab'], at: [0.062, 0.075, 0], build(b) { b.lathe(0, -0.075, 0, [[0, 0, 0xffffff], [0.036, 0, 0xffffff], [0.041, 0.045, 0xffffff], [0.045, 0.046, 0xb5713c], [0.049, 0.105, 0xc98a52], [0.049, 0.106, 0xffffff], [0.052, 0.15, 0xffffff], [0.057, 0.152, 0x4a3a38], [0.056, 0.168, 0x4a3a38], [0.046, 0.18, 0x5c4a46], [0, 0.182, 0x5c4a46]], 20, 0xffffff); } } },

  // 브라질리언: 햇볕에 그을린 얼굴, 구불구불한 갈색 머리, 꽃무늬 셔츠와 조개 목걸이, 손에는 탬버린
  br: { skin: 0xd9955f, hair: 0x4a2f24, iris: 0x2a1712, blush: 0.35, brow: 1.3, lazy: true, smirk: true, size: [0.99, 1.03], sleeve: 0xffd9a0, cuff: 0xff9a5a, sl: 0.44, fat: 1.5, body: NORMAL,
    head(b) { const c = 0x55362a, L = mix(c, 0xffffff, 0.14); hairCap(b, c, { front: 0.24, side: 0.55, back: 0.78, th: 0.044, locks: 0.026, wave: 11, zig: 0.035 }); fringe(b, c, [[-0.03, 0.05, -0.135, 0.036], [0.0, 0.082, -0.07, 0.036], [0.03, 0.082, 0.075, 0.036], [0.06, 0.045, 0.138, 0.034]], 0.034);
      for (const [t, n, r, a0] of [[0.02, 1, 0.07, 0], [0.17, 6, 0.062, 0.2], [0.32, 9, 0.056, 0.75], [0.46, 9, 0.052, 1.05], [0.6, 8, 0.046, 1.35], [0.72, 6, 0.038, 1.9]]) for (let i = 0; i < n; i++) { // 동글동글 겹친 곱슬. 얼굴 앞은 비운다
        const a = a0 > 0.5 ? lerp(a0, TAU - a0, n > 1 ? i / (n - 1) : 0) : a0 + i / n * TAU, p = skull(Math.max(0.01, t * Math.PI), a, 0.018 + (i % 2) * 0.008); b.sph(p[0], p[1], p[2], r, r * 0.86, r, L, c, { d: 2, lump: 0.05 }); } },
    wear(b, pf) { const skin = 0xd9955f; trunk(b, pf, 0.56, 1.165, (y, a) => { const f = Math.abs(((a + Math.PI) % TAU + TAU) % TAU - Math.PI); return y < 0.6 ? 0x3f9a9a : y > 0.93 && f < lerp(0.02, 0.42, ss(0.93, 1.13, y)) ? skin : 0xffdca8; }, 30);
      for (const [y, a, c] of [[0.86, 0.62, 0xff7a4a], [0.72, -0.5, 0xff7a4a], [0.98, -0.85, 0xf0566a], [0.7, 1.15, 0x4fae7a], [0.86, -1.35, 0x4fae7a], [0.98, 1.4, 0xff9a3a], [0.78, 2.3, 0xff7a4a], [0.95, 3.1, 0xf0566a], [0.75, -2.4, 0x4fae7a]]) { for (let i = 0; i < 5; i++) { const u = i / 5 * TAU, p = at(pf, y + Math.sin(u) * 0.026, a + Math.cos(u) * 0.17, 0.003); b.sph(p[0], p[1], p[2], 0.0075, 0.018, 0.018, c, mix(c, 0xffffff, 0.2), { d: 1 }); } const p = at(pf, y, a, 0.006); b.sph(p[0], p[1], p[2], 0.009, 0.012, 0.012, 0xffe45c, 0xffc83a, { d: 1 }); }
      for (const s of [-1, 1]) b.path([[-0.04, 1.155, s * 0.085], [0.05, 1.125, s * 0.095], [0.12, 1.05, s * 0.07], [0.145, 0.95, s * 0.012]], [[0.011, 0.02], [0.011, 0.03], [0.01, 0.026], [0.004, 0.006]], 10, 0xfff0cf, { up: [0, 1, 0] });
      for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1, p = at(pf, 1.03 + 0.085 * u * u, u * 0.75, 0.01); b.sph(p[0], p[1], p[2], 0.011, 0.0125, 0.0125, i === 5 ? 0x5fd0c8 : 0xffffff, 0xe2d2bc, { d: 1 }); }
      legs(b, { pant: 0x3f9a9a, len: 1.1, low: skin, lowTop: 2, skin, shoe: 0xf4e6cc, sole: 0xff9a5a, r: 0.98 }); },
    hold: { arm: [[0.03, 0.9, 0.31], [0.14, 1.09, 0.32], 'grab'], at: [0.06, 0.12, 0], build(b) { b.in(0, 0, 0, () => { b.path(loop(28, (a) => [0, Math.cos(a) * 0.105, Math.sin(a) * 0.105]), same(28, [0.024, 0.009]), 8, 0xe0503a, { closed: true, up: [1, 0, 0] }); b.sph(0.012, 0, 0, 0.006, 0.1, 0.1, 0xfff6e0, 0xf0dcb4, { d: 3 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; for (const s of [-1, 1]) b.sph(s * 0.007, Math.cos(a) * 0.112, Math.sin(a) * 0.112, 0.004, 0.02, 0.02, 0xffe07a, 0xd8a030, { d: 1 }); } }, { ry: 0.35, rz: 0.12 }); } } },

  // 킴리: 이마에 질끈 묶은 면수건, 남색 도복에 윤나는 갑과 붉은 끈, 등에 멘 죽도
  km: { skin: 0xf8c9a0, hair: 0x25222a, iris: 0x241a1c, blush: 0.3, brow: 1.55, keen: true, calm: true, size: [1.02, 1.03], sleeve: 0x36478f, cuff: 0xf4f4fa, sl: 0.72, fat: 1.75, body: NORMAL,
    head(b) { const c = 0x2a272f; hairCap(b, c, { front: 0.24, side: 0.46, back: 0.7, th: 0.026, locks: 0.01, wave: 13, zig: 0.02 }); fringe(b, c, [[-0.05, 0.106, -0.075, 0.024], [0.0, 0.1, 0.012, 0.026], [0.05, 0.106, 0.085, 0.024]], 0.02);
      const T = (a) => (0.315 + 0.13 * ss(0, 1, Math.abs(((a + Math.PI) % TAU) - Math.PI) / Math.PI)) * Math.PI; b.path(loop(36, (a) => skull(T(a), a, 0.034)), same(36, [0.012, 0.03]), 8, 0x6f8fe0, { closed: true, up: [0, 1, 0] });
      for (const s of [-1, 1]) b.path([[-0.215, 0.03, s * 0.008], [-0.27, 0.0, s * 0.045], [-0.3, -0.085, s * 0.07]], [[0.009, 0.018], [0.009, 0.026], [0.005, 0.026]], 8, 0x5f7fd4, { up: [0, 1, 0] }); b.sph(-0.215, 0.035, 0, 0.02, 0.026, 0.026, 0x7f9cea, 0x4f6cc0, { d: 2 }); },
    wear(b, pf) { const c = 0x36478f; trunk(b, pf, 0.56, 1.165, c); for (const s of [-1, 1]) strip(b, pf, [[1.145, s * 1.4], [1.09, s * 0.7], [1.0, s * 0.18], [0.95, s * -0.05]], [0.01, 0.019], 0xf4f4fa, 0.006);
      b.grid(26, 10, (i, j) => at(pf, lerp(0.7, 0.985, j / 10) - 0.0 * i, lerp(1.35, -1.35, i / 26), j === 0 || j === 10 || i === 0 || i === 26 ? 0.004 : 0.024), (i, j) => (j > 7 ? 0x2a2d48 : mix(0x3a2030, 0x8a2f3a, ss(0, 7, j)))); strip(b, pf, [[0.905, -1.3], [0.905, 0], [0.905, 1.3]], [0.005, 0.006], 0xffd45c, 0.028); for (const y of [0.945]) for (let i = -3; i <= 3; i++) { const p = at(pf, y, i * 0.28, 0.026); b.sph(p[0], p[1], p[2], 0.005, 0.013, 0.013, 0xffd45c, 0xd89a2a, { d: 1 }); }
      for (const s of [-1, 1]) strip(b, pf, [[1.13, s * -1.3], [1.06, s * -0.5], [0.97, s * 0.72]].map(([y, a]) => [y, a]), [0.007, 0.011], 0xe0402f, 0.018); strip(b, pf, [[0.655, -3.1], [0.655, 0], [0.655, 3.1]], [0.012, 0.026], 0x25305f, 0.008); for (const a of [-0.9, 0, 0.9]) patch(b, pf, 0.56, 0.665, a - 0.36, a + 0.36, 0x2f3c78, 0.03);
      legs(b, { pant: 0x25305f, len: 1.9, low: 0x25305f, lowTop: 0, shoe: 0xf4f0ea, sole: 0x25305f, r: 1.24 });
      b.in(-0.2, 0.95, 0, () => { b.path([[0, -0.46, 0], [0, -0.44, 0], [0, -0.2, 0], [0, -0.18, 0]], [0.012, 0.021, 0.021, 0.018], 10, 0xfaf6ee); b.cyl(0, -0.17, 0, 0.05, 0.05, 0.016, 20, 0x7a4a2c); b.path([[0, -0.15, 0], [0, 0.2, 0], [0, 0.62, 0], [0, 0.7, 0]], [0.021, 0.021, 0.016, 0.011], 10, [0xd8a75c, 0xf0ca84, 0xf0ca84, 0xfaf6ee]); for (const y of [0.18, 0.56]) b.cyl(0, y, 0, 0.022, 0.022, 0.03, 12, 0xfaf6ee); }, { rx: 0.62 }); },
    armN: [[0.03, 0.83, 0.265], [0.2, 0.955, 0.165], 'fist'] },

  // 다크: 이 세계를 만든 사람. 검은 후드를 눌러쓰고 보랏빛 네모 조각을 굴린다
  dk: { skin: 0xf0c4a4, hair: 0x1f1a28, iris: 0x7a3ff0, blush: 0.2, brow: 1.2, keen: true, smirk: true, size: [1, 1.02], sleeve: 0x2b2538, cuff: 0x9a6cff, sl: 0.92, fat: 1.45, body: NORMAL,
    head(b) { const c = 0x231d2e, H = 0x2f2840, V = 0x9a6cff; hairCap(b, c, { front: 0.27, side: 0.44, back: 0.5, th: 0.02, locks: 0.006, wave: 11, zig: 0.012 }); fringe(b, c, [[0.09, 0.05, 0.13, 0.03], [0.05, 0.06, 0.075, 0.034], [0.01, 0.045, 0.012, 0.034], [-0.03, 0.075, -0.055, 0.034], [-0.07, 0.07, -0.115, 0.03]], 0.024);
      const F = [0.25, 0.7, 0.98]; hairCap(b, H, { front: F[0], side: F[1], back: F[2], th: 0.062, locks: 0, wave: 1, zig: 0 }); const lim = (a) => { const u = Math.abs(a > Math.PI ? TAU - a : a) / Math.PI; return (u < 0.5 ? lerp(F[0], F[1], ss(0.16, 0.46, u)) : lerp(F[1], F[2], ss(0.5, 0.8, u))) * Math.PI; }, R = [];
      for (let i = 0; i <= 26; i++) { const a = -1.8 + i / 26 * 3.6; R.push(skull(lim(a < 0 ? a + TAU : a), a, 0.044)); } b.path(R, R.map(() => [0.024, 0.03]), 9, H, { up: [1, 0, 0] }); b.path(R.map((p) => [p[0] + 0.02, p[1] + 0.012, p[2] * 1.03]), 0.0065, 6, V); b.path([[-0.13, 0.19, 0], [-0.2, 0.225, 0], [-0.27, 0.19, 0]], [0.08, 0.05, 0.008], 12, H); },
    wear(b, pf) { const c = 0x2f2840, V = 0x9a6cff; trunk(b, pf, 0.56, 1.165, (y) => (y < 0.6 ? 0x1f1b2a : c)); strip(b, pf, [[0.625, -3.1], [0.625, 0], [0.625, 3.1]], [0.012, 0.022], 0x231d2e, 0.006); patch(b, pf, 0.68, 0.79, -0.6, 0.6, 0x3a3250, 0.012); strip(b, pf, [[1.1, 0], [0.8, 0]], 0.0045, V, 0.004); collar(b, 0.085, 0x3a3250);
      for (const [y, a] of [[0.96, 0.58], [0.96, 0.44], [0.93, 0.51], [0.99, 0.51]]) { const p = at(pf, y, a, 0.006); b.rbox(p[0], p[1], p[2], 0.01, 0.024, 0.024, 0.003, V, 0xc9a8ff); } for (const s of [-1, 1]) b.path([[0.088, 1.09, s * 0.035], [0.125, 1.04, s * 0.04], [0.142, 0.97, s * 0.042]], [0.006, 0.006, 0.009], 6, V);
      legs(b, { pant: 0x1f1b2a, len: 1.95, low: 0x1f1b2a, lowTop: 0, shoe: 0x9a6cff, sole: 0xffffff, r: 1 }); },
    hold: { arm: [[0.03, 0.87, 0.295], [0.18, 1.0, 0.24], 'cup'], at: [0.05, 0.12, 0], build(b) { for (const [x, y, z, r, c] of [[0, 0, 0, 0.066, 0x9a6cff], [0.05, 0.075, 0.03, 0.032, 0x5fe0f0], [-0.03, 0.1, -0.04, 0.026, 0xff7ac0], [0.02, 0.14, 0.02, 0.018, 0xffe07a]]) b.in(x, y, z, () => b.rbox(0, 0, 0, r, r, r, r * 0.14, mix(c, 0, 0.2), mix(c, 0xffffff, 0.35), 2), { ry: 0.6 + y * 4, rz: 0.3 }); } } },
};
