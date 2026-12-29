// 자전거를 탄 복동이. 원점 = 바퀴가 닿는 땅, +X = 달리는 방향. 부스터 컷신 연기(g.cine)도 여기서 한다.
import { Builder, rgb, mix, clamp, ss, lerp, clay, createLimbs } from './art/clay.js';
import { createHead, hairCap, lock, helmet } from './art/face.js';
import { hand, pack, SKIN } from './art/people.js';
import { bikeOf } from './garage.js';
export { createPerson } from './art/people.js';
export { createDog } from './art/dog.js';

const SKY = 0x4fb4ee, SKYD = 0x2b7fc4, NAVY = 0x3f55ad, NAVYL = 0x4a62bd, BLACK = 0x2b2d38, HAIR = 0x35211c;
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
const back = (t) => { const c = 1.9, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

export function createRider(THREE) {
  const group = new THREE.Group(), tilt = new THREE.Group(), flip = new THREE.Group(), sq = new THREE.Group();
  group.add(tilt); tilt.add(flip); flip.add(sq);
  const mat = clay(THREE, { wrap: 0.28, rim: 0.32, gloss: 0.06 }), paint = clay(THREE, { wrap: 0.2, rim: 0.3, gloss: 0.3 }); // paint: 자전거 도장
  const make = (fn, parent = sq, m0 = mat) => { const b = new Builder(7); fn(b); const m = new THREE.Mesh(b.geometry(THREE), m0); m.castShadow = true; parent.add(m); return m; }; // 그림자를 받지 않아 얼굴과 옷이 늘 또렷하다

  // ── 자전거
  const R = 0.365, RX = -0.57, FX = 0.6, WY = R, BBX = -0.07, BBY = 0.31;
  // 자전거마다 색과 장식만 다르다(garage.js의 look). 뼈대 치수는 같아서 자세와 바퀴 회전이 그대로 맞는다
  const frameOf = (K) => (b) => {
    const SKY = K.main, SKYD = K.dark, w = K.fat ? 1.35 : K.thin ? 0.8 : 1;
    const t = (pts, r = 0.03, c = SKY, n = 12) => b.path(pts.map((p) => [p[0], p[1], p[2] || 0]), c === SKY || c === SKYD ? (Array.isArray(r) ? r.map((v) => v * w) : r * w) : r, n, c);
    t([[BBX, BBY], [-0.155, 0.575], [-0.24, 0.84]], 0.031); t([[-0.24, 0.84], [-0.265, 0.95]], 0.019, BLACK);
    t([[-0.215, 0.77], [0.1, 0.815], [0.4, 0.84]], 0.031); t([[BBX, BBY], [0.12, 0.48], [0.3, 0.62], [0.43, 0.7]], [0.042, 0.044, 0.042, 0.038]); t([[0.385, 0.9], [0.415, 0.78], [0.44, 0.67]], 0.038, SKYD);
    t([[0.06, 0.427], [0.12, 0.48], [0.19, 0.536]], 0.0465 * w, K.band);
    for (const z of [-0.055, 0.055]) { t([[BBX, BBY, z * 0.6], [-0.3, 0.33, z * 1.05], [RX, WY, z]], 0.019); t([[-0.22, 0.78, z * 0.4], [-0.4, 0.57, z * 0.9], [RX, WY, z]], 0.016); t([[0.44, 0.7, z * 0.6], [0.49, 0.56, z], [0.53, 0.45, z], [FX, WY, z]], [0.024, 0.022, 0.02, 0.018], K.fork); }
    b.path([[-0.44, 0.972, 0], [-0.36, 0.978, 0], [-0.25, 0.968, 0], [-0.13, 0.966, 0]], [[0.026, 0.08], [0.03, 0.082], [0.026, 0.045], [0.02, 0.024]], 16, [BLACK, 0x3c3f4d, 0x3c3f4d, BLACK], { up: [0, 0, 1] });
    t([[0.385, 0.9], [0.38, 0.955], [0.42, 0.97], [0.49, 0.965]], 0.024, BLACK); t([[0.49, 0.965, -0.2], [0.49, 0.965, 0], [0.49, 0.965, 0.2]], 0.018, BLACK);
    for (const z of [-0.2, 0.2]) { t([[0.49, 0.965, z * 0.98], [0.56, 0.965, z], [0.615, 0.945, z], [0.636, 0.89, z], [0.62, 0.83, z], [0.55, 0.79, z]], 0.0215, 0x34363f); t([[0.585, 0.965, z], [0.615, 0.995, z], [0.628, 1.03, z]], [0.021, 0.021, 0.017], 0x50525e); }
    b.tube([BBX, BBY, 0.045], [BBX, BBY, 0.06], 0.095, 0.095, 24, 0xb9c0cc); b.tube([BBX, BBY, 0.058], [BBX, BBY, 0.064], 0.062, 0.062, 20, 0x6d7482);
    t([[BBX, BBY + 0.09, 0.052], [RX, WY + 0.04, 0.052]], 0.007, 0x555a66, 6); t([[BBX, BBY - 0.09, 0.052], [RX, WY - 0.04, 0.052]], 0.007, 0x555a66, 6);
    b.sph(-0.318, 0.88, 0, 0.022, 0.034, 0.028, 0xff7a66, 0xd8352b, { d: 2 });
    b.path([[0.0, 0.46, 0.0], [0.05, 0.62, 0.0]], 0.036, 12, 0xffffff); b.path([[0.052, 0.635, 0], [0.058, 0.655, 0]], 0.022, 10, 0xff8a4a); // 물통
    if (K.wings) for (const z of [-1, 1]) for (const [i, c] of [[0, K.fork], [1, 0xd9a86a], [2, SKYD]]) b.in(0.3 - i * 0.035, 0.745 - i * 0.045, z * 0.05, () => b.sph(-0.1, 0, 0, 0.125 - i * 0.022, 0.03, 0.018, c, c, { d: 2 }), { rz: -0.42 + i * 0.2, ry: z * 0.22 }); // 접은 날개 깃
    if (K.basket) { // 앞 바구니와 누룽지 귀
      for (let i = 0; i < 5; i++) { const y = 0.74 + i * 0.042, k = 0.105 + i * 0.008; b.path([[0.6 - k, y, -0.13], [0.6 + k, y, -0.13], [0.6 + k, y, 0.13], [0.6 - k, y, 0.13], [0.6 - k, y, -0.13]], 0.02, 8, i % 2 ? 0xc98a45 : 0xa86a30, { closed: true, up: [0, 1, 0] }); }
      b.rbox(0.6, 0.735, 0, 0.2, 0.025, 0.25, 0.01, 0xa86a30); for (const z of [-0.07, 0.06]) b.sph(0.6 + z * 0.4, 0.915, z, 0.07, 0.066, 0.07, 0xf2604a, 0xc9302a, { d: 2 });
      b.sph(0.735, 0.83, 0, 0.022, 0.045, 0.055, 0xfff3d6, 0xf7d796, { d: 2 }); b.sph(0.757, 0.842, 0, 0.012, 0.014, 0.018, 0x3a2417, 0x3a2417, { d: 1 });
      for (const z of [-1, 1]) { b.sph(0.738, 0.885, z * 0.055, 0.012, 0.014, 0.012, 0x3a2417, 0x3a2417, { d: 1 }); b.sph(0.715, 0.91, z * 0.125, 0.028, 0.06, 0.022, 0xb57328, 0x9a5b2c, { d: 2 }); }
    }
    if (K.fender) { // 물결 흙받기와 물보라
      for (const [x, a0, a1] of [[RX, 0.55, 2.75], [FX, 0.75, 2.5]]) { const P = [...Array(15)].map((_, i) => { const a = a0 + (a1 - a0) * i / 14, q = R + 0.045 + Math.sin(i * 1.5) * 0.007; return [x + Math.cos(a) * q, WY + Math.sin(a) * q, 0]; }); b.path(P, P.map(() => [0.012, 0.05]), 10, K.fork, { up: [0, 0, 1] }); }
      for (const [x, y, q] of [[-1.0, 0.62, 0.03], [-1.03, 0.53, 0.022], [-0.96, 0.7, 0.02]]) b.sph(x, y, 0, q, q, q, 0xffffff, 0x8fe6da, { d: 2 });
    }
    if (K.aero) { // 노을빛 옆판: 위는 주황, 아래는 보라
      b.path([[-0.17, 0.66, 0], [0.02, 0.64, 0], [0.2, 0.69, 0], [0.36, 0.77, 0]], [[0.09, 0.02], [0.13, 0.024], [0.09, 0.024], [0.04, 0.02]], 14, [0x8a3fa0, 0xd9486a, 0xff7a3d, 0xffc24d], { up: [0, 0, 1] });
      b.path([[-0.27, 0.8, 0], [-0.42, 0.79, 0], [-0.56, 0.84, 0]], [[0.02, 0.02], [0.018, 0.045], [0.008, 0.07]], 12, [0xff7a3d, 0xd9486a, 0x8a3fa0], { up: [0, 0, 1] });
    }
  };
  const wheelOf = (K) => (b) => {
      if (K.fat) { b.ring(0, 0, 0, R - 0.05, 0.05, 48, 10, 0x4a3426); b.ring(0, 0, 0, R - 0.112, 0.022, 48, 8, K.rim); } else { b.ring(0, 0, 0, R - 0.036, 0.036, 48, 10, 0x32333d); b.ring(0, 0, 0, R - 0.086, 0.021, 48, 8, K.rim); }
      if (K.aero) b.ring(0, 0, 0, R - 0.125, 0.03, 48, 8, K.main); b.ring(0, 0, 0, R - 0.03, 0.0335, 48, 8, 0x3d3f4b);
      b.tube([0, 0, -0.05], [0, 0, 0.05], 0.035, 0.035, 14, 0x8b93a3);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.path([[0, 0, 0], [Math.cos(a) * (R - 0.09), Math.sin(a) * (R - 0.09), 0]], 0.0055, 5, 0xd5dbe6, { cap: false }); }
      for (const a of [0, 2.1, 4.2]) b.in(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0, () => b.sph(0, 0, 0, 0.04, 0.02, 0.016, ...K.spark, { d: 1 }), { rz: a }); // 반사판: 바퀴 회전이 보이게
  };
  const bikes = {}, geoOf = (fn) => { const b = new Builder(7); fn(b); return b.geometry(THREE); };
  const bikeGeo = (id) => bikes[id] ||= { frame: geoOf(frameOf(bikeOf(id).look)), wheel: geoOf(wheelOf(bikeOf(id).look)) };
  const part = (x) => { const m = new THREE.Mesh(undefined, paint); m.castShadow = true; m.position.set(x, x ? WY : 0, 0); sq.add(m); return m; };
  const frame = part(0), wheels = [part(RX), part(FX)], CR = 0.165;
  function setBike(id) { const q = bikeGeo(id); frame.geometry = q.frame; for (const w of wheels) w.geometry = q.wheel; }
  setBike('first');
  const crank = make((b) => { for (const s of [1, -1]) { b.path([[0, 0, s * 0.075], [0, -s * CR, s * 0.08]], [0.022, 0.017], 10, 0xaab1be); b.rbox(0, -s * CR, s * 0.125, 0.085, 0.024, 0.09, 0.01, 0x3b3e49); } }, sq, paint);
  crank.position.set(BBX, BBY, 0);

  // ── 몸통: 엉덩이에서 어깨로 뻗은 +Y, 가슴 쪽이 +X
  const torso = make((b) => {
    const P = [[0, -0.09, 0.075, 0.09, BLACK], [0, -0.05, 0.135, 0.155, BLACK], [0, 0.02, 0.152, 0.172, BLACK], [0, 0.075, 0.15, 0.17, BLACK], [0, 0.0751, 0.155, 0.176, NAVY], [0, 0.16, 0.15, 0.174, NAVY], [0, 0.265, 0.152, 0.183, NAVY], [0, 0.266, 0.157, 0.188, 0x5cc2f7], [0, 0.325, 0.157, 0.193, 0x5cc2f7], [0, 0.326, 0.151, 0.19, NAVY], [0, 0.43, 0.137, 0.198, NAVYL], [0.006, 0.5, 0.11, 0.17, NAVYL], [0.02, 0.555, 0.08, 0.108, NAVYL], [0.034, 0.585, 0.066, 0.074, NAVYL]];
    b.path(P.map((p) => [p[0], p[1], 0]), P.map((p) => [p[2], p[3]]), 28, P.map((p) => p[4]), { cap: true, up: [0, 0, 1] });
    b.path([[0.028, 0.545, 0], [0.045, 0.61, 0], [0.062, 0.665, 0]], [0.06, 0.054, 0.05], 14, mix(SKIN, 0xb8583c, 0.2), { cap: false });
    b.in(0.03, 0.577, 0, () => b.path(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * Math.PI * 2; return [Math.cos(a) * 0.072, 0, Math.sin(a) * 0.076]; }), [...Array(25)].map(() => [0.015, 0.024]), 8, 0x8bd4fb, { closed: true, up: [0, 1, 0] }), { rz: -0.32 });
    b.in(0.028, -0.585, 0, () => pack(b, 0x2e3344, 0x4b5269));
    for (const s of [-1, 1]) b.path([[-0.09, 0.47, s * 0.12], [-0.03, 0.535, s * 0.122], [0.06, 0.52, s * 0.122], [0.128, 0.42, s * 0.125], [0.148, 0.3, s * 0.13], [0.1, 0.2, s * 0.158], [0.03, 0.15, s * 0.168]], Array(7).fill([0.012, 0.019]), 10, 0x262a38, { up: [0, 0, 1] });
  });

  // ── 머리: 얼굴은 +X, 카메라 쪽으로 살짝 돌린다
  const face = createHead(THREE, mat, { skin: SKIN, hair: HAIR, blush: 0.55 }, (b) => { hairCap(b, HAIR, { front: 0.27, side: 0.47, back: 0.68, th: 0.017 }); for (const [z0, z1, r] of [[-0.05, -0.085, 0.024], [-0.01, -0.035, 0.026], [0.035, 0.012, 0.025], [0.075, 0.062, 0.023]]) lock(b, 0.145, z0, 0.092, z1, r, HAIR); helmet(b, SKY); });
  const head = face.group; sq.add(head);

  // ── 팔다리: 관절에서 매끈하게 휜다
  const TH = 0.46, SH = 0.42, UA = 0.355, FA = 0.345;
  const legR = [{ t: -0.2, r: 0.05, c: BLACK }, { t: 0, r: 0.112, c: BLACK }, { t: 0.2, r: 0.114, c: BLACK }, { t: 0.5, r: 0.1, c: BLACK }, { t: 0.62, r: 0.094, c: BLACK }, { t: 0.621, r: 0.097, c: 0x5cc2f7 }, { t: 0.69, r: 0.093, c: 0x5cc2f7 }, { t: 0.7, r: 0.08, c: SKIN }, { t: 0.8, r: 0.077, c: SKIN }, { t: 0.9, r: 0.072, c: SKIN }, { t: 1, r: 0.069, c: SKIN }, { t: 1.1, r: 0.068, c: SKIN }, { t: 1.22, r: 0.072, c: SKIN }, { t: 1.36, r: 0.074, c: SKIN }, { t: 1.52, r: 0.066, c: SKIN }, { t: 1.62, r: 0.058, c: SKIN }, { t: 1.621, r: 0.063, c: 0xffffff }, { t: 1.8, r: 0.057, c: 0xffffff }, { t: 2.08, r: 0.055, c: 0xe9eef8 }];
  const armR = [{ t: -0.16, r: 0.01, c: NAVYL }, { t: -0.1, r: 0.056, c: NAVYL }, { t: 0, r: 0.076, c: NAVYL }, { t: 0.25, r: 0.073, c: NAVYL }, { t: 0.5, r: 0.068, c: NAVYL }, { t: 0.7, r: 0.063, c: NAVYL }, { t: 0.85, r: 0.06, c: NAVYL }, { t: 1, r: 0.058, c: NAVYL }, { t: 1.15, r: 0.057, c: NAVYL }, { t: 1.4, r: 0.053, c: NAVYL }, { t: 1.66, r: 0.048, c: NAVYL }, { t: 1.661, r: 0.052, c: 0x9bdcff }, { t: 1.76, r: 0.051, c: 0x9bdcff }, { t: 1.761, r: 0.04, c: SKIN }, { t: 1.9, r: 0.038, c: SKIN }, { t: 2.04, r: 0.036, c: SKIN }];
  const shoe = (s) => make((b) => { b.path([[-0.075, -0.018, 0], [-0.01, -0.012, 0], [0.09, -0.03, 0], [0.165, -0.044, 0]], [[0.05, 0.05], [0.054, 0.052], [0.044, 0.055], [0.026, 0.044]], 16, [0x39445e, 0x46547a, 0x46547a, 0x46547a]); b.path([[-0.08, -0.066, 0], [0.05, -0.07, 0], [0.17, -0.066, 0]], [[0.018, 0.052], [0.019, 0.058], [0.017, 0.046]], 14, 0xffffff); for (const x of [0.045, 0.085]) b.path([[x, 0.0, s * 0.046], [x + 0.004, 0.022, 0], [x, 0.0, -s * 0.046]], [[0.008, 0.013], [0.008, 0.013], [0.008, 0.013]], 8, 0x9bdcff, { up: [1, 0, 0] }); });
  const geoHand = (o, s) => { const b = new Builder(3); hand(b, s, { skin: SKIN, palm: 0xf4f7ff, ...o }); return b.geometry(THREE); }; // 손가락 없는 흰 장갑
  const HAND = { grip: { curl: 1.25, thumb: 0.9, spread: 0.02 }, fist: { curl: 1.75, thumb: 1.25, spread: 0 }, open: { curl: 0.08, thumb: 0, spread: 0.24 }, hold: { curl: 0.8, thumb: 0.55, spread: 0.18 } };
  const limbs = createLimbs(THREE, mat, [[legR, 18, 0.3], [legR, 18, 0.3], [armR, 16], [armR, 16]]); sq.add(limbs.mesh);
  const legs = [1, -1].map((s, i) => ({ s, L: { set: limbs.sets[i] }, f: shoe(s) }));
  const arms = [1, -1].map((s, i) => { const L = { set: limbs.sets[i + 2] }, h = make(() => {}), g = {}; for (const k in HAND) g[k] = geoHand(HAND[k], s); h.geometry = g.grip; h.scale.setScalar(1.2); return { s, L, h, g }; });

  // ── 컷신 소품: 사과(온 것과 베어 문 것)
  const apple = new THREE.Group(); sq.add(apple); apple.visible = false;
  const fruit = [0, 1].map((bit) => make((b) => {
    b.grid(28, 20, (i, j) => { const t = j / 20 * Math.PI, a = i / 28 * Math.PI * 2, r = 0.072 * (1 + 0.1 * Math.sin(t)) - 0.02 * Math.exp(-((t / 0.42) ** 2)) - 0.01 * Math.exp(-(((Math.PI - t) / 0.4) ** 2)); let p = [Math.sin(t) * Math.cos(a) * r, Math.cos(t) * r * 0.95, Math.sin(t) * Math.sin(a) * r]; if (bit) { const d = [p[0] + 0.074, p[1] - 0.012, p[2]], l = Math.hypot(...d); if (l < 0.048) p = p.map((v, k) => v + d[k] / (l || 1) * (0.048 - l)); } return p; },
      (i, j) => { const t = j / 20 * Math.PI, a = i / 28 * Math.PI * 2, x = Math.sin(t) * Math.cos(a) * 0.078, y = Math.cos(t) * 0.07, z = Math.sin(t) * Math.sin(a) * 0.078; if (bit && Math.hypot(x + 0.074, y - 0.012, z) < 0.047) return 0xfff3c4; return mix(0xff5b45, 0xc9202c, ss(-0.03, 0.07, -y)); }, { wrap: true });
    b.path([[0, 0.05, 0], [0.006, 0.085, 0], [0.02, 0.105, 0]], [0.007, 0.006, 0.007], 8, 0x7a4a2c); b.in(0.012, 0.085, 0.004, () => b.sph(0.03, 0.012, 0.012, 0.034, 0.007, 0.018, 0x8fd45a, 0x4f9a38, { d: 2 }), { rz: 0.4, ry: -0.5 });
  }, apple, paint));

  // ── 부스터 불꽃: 바퀴와 등 뒤에서 피어나는 둥근 불꽃 조각
  const NF = 120, flameMat = new THREE.MeshBasicMaterial({ fog: false, vertexColors: true }), fl = new Builder(3); fl.sph(0, 0, 0, 1, 1, 1, 0xffffff, 0xffffff, { d: 2 });
  for (let i = 0; i < fl.n; i++) { const x = fl.pos[i * 3], k = x < 0 ? 1 + x * 0.62 : 1; fl.pos[i * 3 + 1] *= k; fl.pos[i * 3 + 2] *= k; if (x < 0) fl.pos[i * 3] *= 2.2; const c = mix(0xffffff, 0xff5a1e, ss(0.25, -0.9, x)); for (let j = 0; j < 3; j++) fl.col[i * 4 + j] = c[j]; } // 꼬리가 뾰족한 물방울
  const flames = new THREE.InstancedMesh(fl.geometry(THREE), flameMat, NF); flames.frustumCulled = false; flames.visible = false; sq.add(flames);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const halo = (() => { const b = new Builder(1), c = 0xff7a22; for (const x of [RX, FX]) for (const z of [0.03, -0.03]) b.grid(36, 3, (i, j) => { const a = i / 36 * Math.PI * 2, r = [0.3, 0.38, 0.47, 0.66][j]; return [x + Math.cos(a) * r - Math.max(0, r - 0.38) * 0.5, WY + Math.sin(a) * r, z]; }, (i, j) => (j === 1 ? 0xffc04a : j === 2 ? mix(0, c, 0.45) : 0x000000), { wrap: true, flip: z > 0 }); const m = new THREE.Mesh(b.geometry(THREE), glowMat); m.visible = false; m.frustumCulled = false; sq.add(m); return m; })();
  const FP = Array.from({ length: NF }, (_, i) => { const r = new Builder(i + 20).r; return { k: i % 3, a: r() * 6.28, z: r() * 2 - 1, p: r(), v: 1.5 + r() * 1.3, s: 0.6 + r() * 0.7, h: r() }; });
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), zAx = new THREE.Vector3(0, 0, 1), fc = new THREE.Color(), F1 = rgb(0xfff2a8), F2 = rgb(0xffa726), F3 = rgb(0xf0431e);
  function flame(k, t, wide = 0) { // k: 세기 0~1.4, wide: 돌격할 때 옆으로 퍼지는 정도
    flames.visible = halo.visible = k > 0.02; if (!flames.visible) return;
    FP.forEach((f, i) => {
      const u = (f.p + t * f.v) % 1, wx = f.k === 0 ? RX : f.k === 1 ? FX : 0, len = (f.k === 1 ? 0.55 : 1.05) * (0.7 + k * 0.5), a = f.a + t * 7 * (f.k < 2 ? 1 : 0);
      let x, y, z = f.z * 0.05; const r0 = 0.36;
      if (f.k < 2) { const c = Math.cos(a), s = Math.sin(a); x = wx + c * r0 - u * len * (0.55 + 0.45 * Math.max(0, -c)); y = WY + s * r0 + u * 0.28 + Math.sin(t * 20 + i) * 0.02 * u; z += f.z * 0.12 * u; }
      else { x = -0.42 - u * len * 1.5; y = 0.55 + f.h * 0.75 + u * 0.16 + Math.sin(t * 14 + i) * 0.05 * u; z = f.z * (0.2 + 0.1 * u + wide * (0.35 + u * 0.4)); }
      const s = Math.sin(Math.min(1, u * 1.25 + 0.12) * Math.PI) ** 0.8 * 0.066 * f.s * Math.min(1.25, k) * (f.k === 1 ? 0.75 : 1);
      qq.setFromAxisAngle(zAx, -0.22 - (f.k < 2 ? 0.25 * u : 0)); m4.compose(pv.set(x, y, z), qq, sv.set(s * 1.25, s, s * 0.8)); flames.setMatrixAt(i, m4);
      const c = u < 0.4 ? mix(F1, F2, u / 0.4) : mix(F2, F3, (u - 0.4) / 0.6); flames.setColorAt(i, fc.setRGB(c[0], c[1], c[2]));
    });
    flames.instanceMatrix.needsUpdate = true; flames.instanceColor.needsUpdate = true; glowMat.opacity = Math.min(1, k) * (0.75 + Math.sin(t * 37) * 0.2);
  }
  flame(1, 0); flame(0, 0); flames.setColorAt(0, fc);

  const J = { x: 0, y: 0 };
  function ik(x0, y0, x1, y1, a, b, side) { // 가운데 관절 위치
    const dx = x1 - x0, dy = y1 - y0, d = clamp(Math.hypot(dx, dy), 0.05, a + b - 1e-3), k = Math.atan2(dy, dx) + side * Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
    J.x = x0 + Math.cos(k) * a; J.y = y0 + Math.sin(k) * a;
  }
  const Yv = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3(), q2 = new THREE.Quaternion();

  let cr = 0, st = 0, stv = 0, pitch = 0, fa = 0, wob = 0, ph = 0.6, spin = 0, air = 0, cheer = 0, glow = 0, clock = 0, sad = 0;
  // 컷신 연기 값: 사과를 든 정도, 베어 문 뒤, 몸을 일으킴, 돌격 자세
  function act(g) {
    const t = g.cine; if (t === undefined) return null;
    if (!g.cineFull) { const k = ss(0, 0.35, t); return { hold: 0, bit: true, mood: 'shout', up: 0, charge: k, fire: 0.5 + k, crunch: 0, near: 0, pop: 0 }; }
    const hold = ss(0, 0.1, t) * (1 - ss(0.27, 0.34, t)), bit = t > 0.17;
    return { hold, bit, mood: t < 0.1 ? 'normal' : t < 0.17 ? 'bite' : t < 0.265 ? 'chew' : t < 0.68 ? 'determined' : 'shout', up: ss(0, 0.08, t) * (1 - ss(0.4, 0.45, t)), charge: ss(0.68, 0.8, t), fire: t < 0.42 ? 0 : t < 0.68 ? back(ss(0.44, 0.58, t)) : 1.35, crunch: t > 0.17 && t < 0.265 ? Math.abs(Math.sin((t - 0.17) / 0.095 * Math.PI * 2)) : 0, near: ss(0.11, 0.165, t) * (1 - ss(0.2, 0.25, t)), pop: ss(0.265, 0.285, t) * (1 - ss(0.3, 0.38, t)) };
  }
  function update(g, dt, slope) {
    dt = Math.min(dt, 0.05); clock += dt;
    const run = g.status === 'run', C = act(g), ch = C ? C.charge : 0, up1 = C ? C.up : 0;
    if (C) { cr = damp(cr, 0, 20, dt); wob = 0; } else cr = damp(cr, g.crouch && run ? 1 : 0, 16, dt);
    air = damp(air, g.grounded || C ? 0 : 1, 12, dt); cheer = damp(cheer, g.status === 'finish' ? 1 : 0, 6, dt); sad = damp(sad, g.status === 'over' ? 1 : 0, 6, dt);
    glow = C ? C.fire : damp(glow, g.boost > 0 ? 1 : 0, 10, dt);
    // 늘어남/눌림 스프링
    stv += (-st * 320 - stv * 17) * dt; st = clamp(st + stv * dt, -0.3, 0.24);
    const lift = g.grounded || C ? 0 : clamp(g.vy * 0.006, -0.04, 0.07), sy = 1 + (st + lift) * (1 - cr * 0.85);
    sq.scale.set(1 - (sy - 1) * 0.55, sy, 1 - (sy - 1) * 0.55);
    // 기울기
    const want = g.grounded || C ? Math.atan(slope) : clamp(Math.atan2(g.vy, Math.max(6, g.v)) * 0.75 + 0.06, -0.75, 0.62);
    pitch = damp(pitch, want, g.grounded ? 24 : 9, dt);
    // 공중제비: 뒤로 한 바퀴
    if (C) fa = 0; else if (g.flip > 0) { const t = 1 - g.flip; fa = (t * t * (3 - 2 * t) * 0.6 + t * 0.4) * Math.PI * 2; } else if (fa > 0) { fa += dt * 26; if (fa >= Math.PI * 2) fa = 0; }
    const cyc = 0.95 - cr * 0.25;
    flip.position.set(Math.sin(fa) * cyc, cyc - Math.cos(fa) * cyc, 0); flip.rotation.z = fa;
    wob = Math.max(0, wob - dt * 1.15); const w2 = wob * wob; // 휘청
    tilt.rotation.set(Math.sin(clock * 19) * 0.4 * w2 + (g.grounded ? Math.sin(ph) * (0.035 + ch * 0.09) * (1 - cr) : 0), Math.sin(clock * 13) * 0.22 * w2, pitch + Math.sin(clock * 16) * 0.12 * w2 + ch * 0.1 * Math.max(0, Math.sin(ch * Math.PI)));
    // 바퀴와 페달
    const v = C ? Math.max(12, g.v) : run ? g.v : g.status === 'finish' ? g.v * 0.4 : 0;
    spin = (spin - v * dt / R) % (Math.PI * 2); wheels[0].rotation.z = wheels[1].rotation.z = spin;
    const coast = g.crouch && slope < -0.05 && !C;
    if ((g.grounded && !coast) || C) ph += Math.min(C && C.fire > 0 ? 17 : 13, v / R / 3.3 + (g.boost > 0 || C ? 4 : 0)) * dt * (up1 > 0.5 ? 0.4 : 1);
    else { const lv = Math.PI / 2, near = Math.round((ph - lv) / Math.PI) * Math.PI + lv; ph = damp(ph, near, 9, dt); } // 공중에서는 페달 수평
    crank.rotation.z = -ph;

    // 자세: 0 = 라이딩, 1 = 웅크림. ch: 안장에서 일어나 앞으로 돌격
    const bob = Math.sin(ph * 2) * (0.012 + ch * 0.02) * (1 - cr) * (1 - air), g1 = clamp(glow), stand = air * (1 - cr) * 0.045 + g1 * 0.03 * (C ? 0 : 1);
    const hx = lerp(lerp(-0.25, -0.35, cr), -0.12, ch), hy = lerp(lerp(1.05 + stand, 0.865, cr), 1.13, ch) + bob;
    let sx = lerp(lerp(0.07, 0.06, cr), 0.24, ch), shy = lerp(lerp(1.435 + stand, 0.925, cr), 1.42, ch) + bob;
    sx = lerp(sx, -0.16, cheer) + sad * 0.12; shy = lerp(shy, 1.57, cheer) - sad * 0.12; sx = lerp(sx, 0.0, up1); shy = lerp(shy, 1.475, up1);
    torso.position.set(hx, hy, 0); torso.rotation.z = Math.atan2(shy - hy, sx - hx) - Math.PI / 2; torso.scale.set(1 - cr * 0.42, 1, 1);
    const nod = C ? C.near * 0.03 : 0;
    head.position.set(lerp(sx + 0.1, 0.31, cr) + nod, lerp(shy + 0.235, 0.925, cr) + Math.sin(ph * 2 + 0.6) * 0.008 * (1 - cr) - (C?.crunch || 0) * 0.006, 0);
    const hs = lerp(1.07, 0.9, cr) * (1 + (C?.pop || 0) * 0.05); head.scale.set(hs, hs, hs);
    const yaw = C ? (g.cineFull && g.cine < 0.42 ? -0.5 : ch > 0 ? -0.22 : -0.3) : -0.6 - cheer * 0.45;
    head.rotation.set(Math.sin(clock * 17) * 0.3 * w2 + (C ? (C.crunch || 0) * 0.05 : 0), yaw, lerp(0.02, 0.06, cr) - sad * 0.6 - pitch * 0.35 - nod * 2.5 - ch * 0.05 + (C?.pop || 0) * 0.05);
    face.setMood(C ? C.mood : wob > 0.3 ? 'surprised' : sad > 0.5 ? 'sad' : cheer > 0.5 ? 'happy' : g.boost > 0 ? 'shout' : g.crouch && run ? 'determined' : 'normal'); if (!C) face.blink(clock);
    for (const L of legs) {
      const a = -ph + (L.s > 0 ? 0 : Math.PI), px = BBX + Math.sin(a) * CR, py = BBY - Math.cos(a) * CR, z = L.s * 0.125, ax = px - 0.035, ay = py + 0.1; // 발목
      ik(hx, hy - 0.02, ax, ay, TH, SH, 1); L.L.set(hx, hy - 0.02, L.s * 0.088, J.x, J.y, L.s * 0.135, ax, ay, z);
      L.f.position.set(ax, ay, z); L.f.rotation.z = -0.08 + Math.sin(a) * 0.18;
    }
    for (const A of arms) {
      const up = cheer * (A.s > 0 ? 1 : 0.92), eat = A.s > 0 && C ? C.hold : 0; // 카메라 쪽 손으로 사과를 든다
      let tx = lerp(lerp(0.555, 0.565, cr), sx + 0.12 + Math.sin(clock * 9 + A.s) * 0.06, up), ty = lerp(lerp(1.0, 0.85, cr), shy + 0.54, up), tz = lerp(0.2, 0.3, up);
      if (eat) { const k = C.near; tx = lerp(tx, lerp(0.36, 0.31, k), eat); ty = lerp(ty, lerp(1.43, 1.47, k), eat); tz = lerp(tz, lerp(0.24, 0.17, k), eat); }
      const ay = shy - 0.045, sz = A.s * 0.178;
      ik(sx, ay, tx, ty, UA, FA, up > 0.5 ? 1 : -1);
      const ez = A.s * lerp(0.235, 0.3, Math.max(up * 0.6, eat)); A.L.set(sx, ay, sz, J.x, J.y, ez, tx, ty, A.s * tz);
      dv.set(tx - J.x, ty - J.y, A.s * tz - ez).normalize(); A.h.quaternion.setFromUnitVectors(Yv, dv); A.h.position.set(tx, ty, A.s * tz);
      const k = up > 0.5 ? 'open' : eat > 0.05 ? 'hold' : 'grip'; if (A.k !== k) { A.k = k; A.h.geometry = A.g[k]; }
      if (k === 'grip') A.h.quaternion.multiply(q2.setFromAxisAngle(zAx, -0.25)); // 손목을 꺾어 후드를 감싼다
      if (A.s > 0) { apple.visible = eat > 0.05; if (apple.visible) { dv.multiplyScalar(0.095); apple.position.set(tx + dv.x + 0.045, ty + dv.y + 0.02, tz + dv.z - 0.03); apple.rotation.set(0, 0.35 + 2.3 * ss(0.225, 0.275, g.cine), 0.1); fruit[0].visible = !C.bit; fruit[1].visible = C.bit; const e = Math.min(1, eat * 1.4); apple.scale.setScalar(e); } }
    }
    if (!C) apple.visible = false;
    flip.visible = !(g.inv > 0 && run && g.boost <= 0 && !C && Math.sin(clock * 38) > 0.35); // 무적 깜빡임
    const p = clamp(glow) * (0.75 + Math.sin(clock * 30) * 0.25); mat.emissive.setRGB(0.035 * p, 0.012 * p, 0);
    flame(glow, clock, ch);
  }
  function onEvent(e) {
    if (e.type === 'jump') stv += 3.6;
    else if (e.type === 'double') stv += 2.6;
    else if (e.type === 'land') stv -= Math.min(6.2, 1.2 + e.impact * 0.28);
    else if (e.type === 'hit' || e.type === 'dogBite' || e.type === 'fall') { wob = 1; stv -= 3; }
    else if (e.type === 'boost') stv += 3;
    else if (e.type === 'smash') stv -= 1.5;
  }
  // world.warm()과 같은 약속: 표정, 손, 사과, 불꽃을 한 번에 보이게 하고, 원래대로 돌리는 함수를 돌려준다
  function warm() {
    const keep = [], temp = new THREE.Group(); group.traverse((o) => keep.push([o, o.visible, o.frustumCulled]));
    for (const g of [...face.all(['normal', 'happy', 'surprised', 'determined', 'sad', 'shout', 'bite', 'chew']), ...arms.flatMap((A) => Object.values(A.g))]) { const m = new THREE.Mesh(g, mat); m.castShadow = true; temp.add(m); }
    group.add(temp); group.traverse((o) => { o.visible = true; o.frustumCulled = false; });
    return () => { temp.removeFromParent(); for (const [o, v, f] of keep) { o.visible = v; o.frustumCulled = f; } };
  }
  // 고스트: 옅은 하늘색으로 비치고 그림자가 없다
  function ghostly() { for (const m of [mat, paint]) { m.transparent = true; m.opacity = 0.85; m.color.setHex(0xb8e4ff); const old = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => { old(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a = opacity; outgoingLight = mix(outgoingLight, vec3(.55, .85, 1.), .35);\n#include <opaque_fragment>'); }; // 점토 재질은 꼭짓점 색의 알파를 다른 용도로 쓰므로 투명도를 직접 정한다
    m.customProgramCacheKey = () => key + 'ghost'; m.needsUpdate = true; } group.traverse((o) => { o.castShadow = false; o.renderOrder = 2; }); }
  face.all(['normal', 'happy', 'surprised', 'determined', 'sad', 'shout', 'bite', 'chew']);
  return { ghostly, group, update, onEvent, warm, setBike };
}
