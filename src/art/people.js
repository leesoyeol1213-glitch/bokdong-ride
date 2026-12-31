// 등장인물. CAST의 look 설명을 그대로 모델로 옮긴다. 원점 = 발 닿는 땅, +X = 정면.
import { Builder, mix, ss, lerp, clay, createLimb } from './clay.js';
import { createHead, hairCap, lock, line, helmet, chefHat, skull } from './face.js';
import { createDogPortrait } from './dog.js';
import { hand, HANDS, profile, at, trunk, strip, patch, collar, neck, wrapCollar, jersey, legs, pack, SKIN, NORMAL, CHUBBY, SLIM, ROBE } from './body.js';
import { FRIENDS } from './friends.js';
import { CREW } from './crew.js';
export { hand, pack, SKIN } from './body.js';

const S = {
  ...FRIENDS, ...CREW,
  bokdong: { skin: SKIN, hair: 0x35211c, blush: 0.55, sleeve: 0x4a62bd, cuff: 0x9bdcff, sl: 0.62, body: NORMAL,
    head(b) { hairCap(b, 0x35211c, { front: 0.27, side: 0.47, back: 0.68, th: 0.017 }); for (const [z0, z1, r] of [[-0.05, -0.085, 0.024], [-0.01, -0.035, 0.026], [0.035, 0.012, 0.025], [0.075, 0.062, 0.023]]) lock(b, 0.145, z0, 0.092, z1, r, 0x35211c); helmet(b, 0x4fb4ee); },
    wear(b, pf) { jersey(b, pf, 0x3f55ad, 0x5cc2f7, 0x2b2d38); legs(b, { pant: 0x2b2d38, len: 0.95, low: 0xffffff, lowTop: 1.5, skin: SKIN, shoe: 0x39445e }); collar(b, 0.071, 0x8bd4fb); pack(b, 0x2e3344, 0x4b5269); for (const s of [-1, 1]) strip(b, pf, [[1.1, s * 1.75], [1.02, s * 0.95], [0.88, s * 0.88], [0.74, s * 1.3]], [0.011, 0.018], 0x262a38, 0.008); } },
  garam: { skin: 0xffd6b4, hair: 0x231d2a, lash: true, blush: 0.6, brow: 0.8, browUp: 0.012, iris: 0x2c1420, sleeve: 0xa63f8e, cuff: 0xf3c3e6, sl: 0.62, body: SLIM, armR: 0.88,
    head(b) { hairCap(b, 0x231d2a, { front: 0.27, side: 0.5, back: 0.7, th: 0.018, locks: 0.004 }); for (const s of [-1, 1]) { lock(b, 0.14, s * 0.03, 0.075, s * 0.12, 0.026, 0x231d2a); b.path([[0.06, 0.05, s * 0.18], [0.075, -0.05, s * 0.182], [0.06, -0.14, s * 0.172], [0.075, -0.2, s * 0.155]], [0.017, 0.019, 0.013, 0.004], 9, 0x231d2a); }
      b.path([[-0.17, 0.09, 0], [-0.25, 0.14, 0], [-0.33, 0.1, 0.01], [-0.36, -0.03, 0.03], [-0.33, -0.2, 0.05], [-0.35, -0.34, 0.07]], [0.03, 0.055, 0.068, 0.066, 0.045, 0.006], 14, [0x231d2a, 0x3a3046, 0x332a3e, 0x2a2333, 0x231d2a, 0x231d2a]); b.sph(-0.2, 0.108, 0, 0.026, 0.042, 0.042, 0xf39acb, 0xb74f93, { d: 2 }); helmet(b, 0xf4f2f6, { dark: 0x6b6078, rim: 0xb9aec6, stripe: 0xd46ab4, strap: 0xe9d6e6 }); },
    wear(b, pf) { jersey(b, pf, 0x9b3582, 0xf0b6df, 0x2a2733); legs(b, { pant: 0x2a2733, len: 0.85, low: 0xf4e6f0, lowTop: 1.55, skin: 0xffd6b4, shoe: 0xf2eef4, sole: 0xc45aa4, r: 0.92 }); collar(b, 0.064, 0xf0b6df);
      b.in(-0.215, 0.98, 0.02, () => { // 가야금 가방: 길고 넓적하고 끝이 둥근 밤색 케이스
        const P = [], R = [], C = []; for (let i = 0; i <= 14; i++) { const t = i / 14, y = lerp(-0.62, 0.86, t); P.push([Math.sin(t * Math.PI) * -0.012, y, 0]); R.push([0.055 * (1 - 0.25 * t), lerp(0.125, 0.088, t)]); C.push(0x7a4527); }
        b.path(P, R, 18, C.map((c, i) => mix(c, 0xc07b45, i / 22)), { up: [0, 0, 1] }); for (const y of [-0.35, 0.15, 0.62]) b.path(Array.from({ length: 21 }, (_, i) => { const a = i / 20 * Math.PI * 2, t = (y + 0.62) / 1.48; return [Math.cos(a) * 0.055 * (1 - 0.25 * t) * 1.03, y, Math.sin(a) * lerp(0.125, 0.088, t) * 1.02]; }), [...Array(21)].map(() => [0.006, 0.014]), 6, 0xe5b264, { closed: true, up: [0, 1, 0] });
      }, { rx: -0.2 });
      strip(b, pf, [[1.12, 2.0], [1.06, 0.95], [0.93, 0.1], [0.78, -0.8], [0.72, -1.6]], [0.009, 0.019], 0x5b3018, 0.008); } },
  chef: { skin: 0xffcda4, hair: 0x33241e, blush: 0.75, brow: 1.2, sleeve: 0xf7f6f2, cuff: 0xffffff, sl: 0.86, fat: 1.2, body: CHUBBY, wide: 1.09, armR: 1.18, shZ: 0.012,
    head(b) { hairCap(b, 0x33241e, { front: 0.24, side: 0.5, back: 0.68, th: 0.014 }); for (const s of [-1, 1]) line(b, [[-0.066, s * 0.006], [-0.064, s * 0.026], [-0.074, s * 0.044]], 0.0085, 0x33241e, { off: 0.003, taper: 0.3 }); chefHat(b); },
    wear(b, pf) { trunk(b, pf, 0.5, 1.165, 0xf7f6f2); patch(b, pf, 0.52, 0.93, -1.35, 1.35, 0xd8423a, 0.01); strip(b, pf, [[0.79, -3.1], [0.79, 0], [0.79, 3.1]], [0.007, 0.017], 0xb52f2c, 0.012); patch(b, pf, 0.62, 0.73, -0.42, 0.42, 0xe55a4c, 0.017); for (const s of [-1, 1]) { strip(b, pf, [[0.92, s * 0.95], [1.02, s * 0.9], [1.12, s * 1.6]], [0.006, 0.013], 0xc93a34, 0.008); for (const y of [0.97, 1.03]) { const p = at(pf, y, s * 0.3, 0.004); b.sph(p[0], p[1], p[2], 0.009, 0.012, 0.012, 0xffd45c, 0xb98a2a, { d: 1 }); } } collar(b, 0.08, 0xd8423a); legs(b, { pant: 0x4a4d5c, len: 2, shoe: 0x2b2c34, r: 1.25 }); } },
  monk: { skin: 0xf6c596, hair: 0x4c4a50, moon: true, blush: 0.5, brow: 0.9, ear: 1.45, sleeve: 0x9198a4, cuff: 0xe9ebef, sl: 0.86, fat: 1.75, body: ROBE,
    head(b) { b.grid(48, 12, (i, j) => skullTop(j / 12, i / 48 * Math.PI * 2), (i, j) => mix(mix(0xf6c596, 0x74808e, 0.26), 0xf6c596, ss(0.45, 1, j / 12)), { wrap: true }); for (const s of [-1, 1]) line(b, [[-0.06, s * 0.062], [-0.088, s * 0.078], [-0.11, s * 0.074]], 0.0032, 0xcf8a60, { off: 0.0008 }); },
    wear(b, pf) { trunk(b, pf, 0.13, 1.165, 0x9aa1ad, 26); b.lathe(0, 0, 0, [[0.05, 0.1], [0.2, 0.12], [0.21, 0.135]], 24, 0x6d737f); wrapCollar(b, pf, 0xeceef2, 0.02, 0.8); strip(b, pf, [[0.79, -3.1], [0.79, 0], [0.79, 3.1]], [0.008, 0.02], 0x7d8490, 0.006); legs(b, { pant: 0x7d8490, len: 2, shoe: 0xe5e0d4, sole: 0x9c8a6a }); // 어깨에서 허리로 걸친 굵은 염주
      for (let i = 0; i <= 26; i++) { const t = i / 26, f = t < 0.62, u = f ? t / 0.62 : (t - 0.62) / 0.38, y = f ? lerp(1.105, 0.72, u ** 0.85) : lerp(0.72, 1.105, u), a = f ? lerp(-1.75, 1.5, u ** 0.9) : lerp(1.9, 4.5, u), p = at(pf, y, a, 0.022); b.sph(p[0], p[1], p[2], 0.0225, 0.0225, 0.0225, 0xa5663a, 0x54301c, { d: 2 }); } } },
};
export const LOOKS = S;
const skullTop = (v, a) => { const u = Math.abs(a > Math.PI ? 2 * Math.PI - a : a) / Math.PI; return skull(Math.max(0.001, v * lerp(0.3, 0.62, ss(0.1, 0.8, u)) * Math.PI), a, v === 1 ? -0.0005 : 0.0018); };

// ── 표정별 팔 자세: [팔꿈치, 손목, 손 모양]. z는 바깥쪽이 +
const POSE = {
  normal: { R: [[-0.03, 0.845, 0.262], [0.055, 0.665, 0.262], 'relax'] },
  happy: { R: [[0.06, 0.87, 0.335], [0.13, 1.09, 0.385], 'open'] },
  surprised: { R: [[0.0, 0.85, 0.27], [0.19, 0.98, 0.225], 'open'], L: 1 },
  determined: { R: [[0.03, 0.83, 0.265], [0.2, 0.955, 0.165], 'fist'] },
  shout: { R: [[0.06, 0.87, 0.31], [0.2, 1.06, 0.3], 'fist'] }, // 각성
  sad: { R: [[-0.01, 0.84, 0.222], [0.1, 0.68, 0.16], 'relax'] },
};
const HEADT = { normal: [0, 0], happy: [0.05, 0.05], surprised: [0.05, 0], determined: [-0.05, 0], shout: [0.02, 0.04], sad: [-0.13, -0.03] };

export function createPerson(THREE, id, { U, q: fine = 1 } = {}) { // q: 세밀함. 휴대폰의 길가 사람은 0.8
  if (id === 'dog') return createDogPortrait(THREE, { U });
  const o = S[id] || S.bokdong, group = new THREE.Group(), rig = new THREE.Group(), upper = new THREE.Group(), [SW, SH] = o.size || [1, 1], mat = clay(THREE, { U, wrap: 0.28, rim: 0.3, gloss: 0.05 });
  const pf = profile(o.body), B = new Builder(5); B.q = fine; o.wear(B, pf); neck(B, o.skin);
  const body = new THREE.Mesh(B.geometry(THREE), mat); body.castShadow = true; rig.scale.set(SW, SH, SW); rig.add(body, upper); group.add(rig); // 체형은 다르게, 머리 비율은 그대로
  const head = createHead(THREE, mat, { ...o, q: fine, seed: id.length * 0.7 }, o.head), HS = 1.22, HYc = 1.405; head.group.position.set(0.012, HYc, 0); head.group.scale.set(HS / SW, HS / SH, HS * (o.wide || 1) / SW); upper.add(head.group);
  // 팔
  const fat = o.fat || 1, ar = o.armR || 1, sl = o.sl * 2, skinD = mix(o.skin, 0xb8583c, 0.06), sc = typeof o.sleeve === 'function' ? o.sleeve : () => o.sleeve, shade = (c, t) => mix(c, 0x1a1030, 0.05 + 0.05 * t), rings = [];
  const rr = (t) => lerp(0.063, 0.045, t / 2) * ar, step = typeof o.sleeve === 'function' ? 0.055 : 0.125;
  rings.push({ t: -0.12, r: 0.004, c: sc(0) }, { t: -0.09, r: rr(0) * 0.72, c: sc(0) }, { t: -0.03, r: rr(0) * 0.98, c: sc(0) });
  for (let t = 0.05; t < sl - 0.1; t += step) rings.push({ t, r: rr(t) * lerp(1.05, fat, t / 2), c: shade(sc(t), t) });
  const cu = rr(sl) * fat; rings.push({ t: sl - 0.1, r: cu * 1.03, c: shade(sc(sl), sl) }, { t: sl - 0.095, r: cu * 1.09, c: o.cuff }, { t: sl - 0.01, r: cu * 1.1, c: o.cuff }, { t: sl, r: cu * 1.0, c: mix(o.cuff, 0, 0.2) }, { t: sl + 0.001, r: rr(sl) * 0.8, c: skinD });
  for (let t = sl + 0.08; t < 2; t += 0.12) rings.push({ t, r: rr(t) * 0.86, c: o.skin }); rings.push({ t: 2, r: 0.034 * ar, c: o.skin }, { t: 2.06, r: 0.03 * ar, c: o.skin });
  const geos = {}, arms = [1, -1].map((s) => { const limb = createLimb(THREE, mat, rings, fine < 1 ? 10 : 14), h = new THREE.Mesh(undefined, mat); h.castShadow = true; upper.add(limb.mesh, h); return { s, limb, h }; });
  const Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), SX = 0, SY = 1.035, SZ = (o.body === SLIM ? 0.132 : 0.158) + (o.shZ || 0);
  const out = o.body === CHUBBY ? 0.05 : o.body === SLIM ? -0.02 : 0;
  function pose(m) {
    const P = POSE[m] || POSE.normal;
    for (const A of arms) {
      let q = A.s > 0 || P.L ? P.R : m === 'sad' ? POSE.sad.R : POSE.normal.R; if (o.hold && A.s < 0) q = o.hold.arm; if (o.armN && A.s > 0 && (m === 'normal' || m === 'determined')) q = o.armN;
      const [e, w, k] = q, z = A.s, ez = e[2] + out, wz = w[2] + out; A.limb.set(SX, SY, z * SZ, e[0], e[1], z * ez, w[0], w[1], z * wz);
      d.set(w[0] - e[0], w[1] - e[1], z * (wz - ez)).normalize(); A.h.quaternion.setFromUnitVectors(Y, d); A.h.position.set(w[0], w[1], z * wz);
      A.h.geometry = geos[k + A.s] ||= (() => { const b = new Builder(3); b.q = fine; hand(b, A.s, { ...HANDS[k], skin: o.skin, s: 1.18 * ar }); return b.geometry(THREE); })();
    }
  }
  if (o.hold?.build) { const b = new Builder(6); b.q = fine; o.hold.build(b); const m = new THREE.Mesh(b.geometry(THREE), mat), [, w] = o.hold.arm, q = o.hold.at; m.castShadow = true; m.position.set(w[0] + q[0], w[1] + q[1], -(w[2] + out) + q[2]); upper.add(m); }
  let mood = '';
  function setMood(m) { if (!POSE[m]) m = 'normal'; if (m === mood) return; mood = m; head.setMood(m); pose(m); const h = HEADT[m]; head.group.rotation.set(h[1], 0, h[0]); }
  function update(time) { const t = time + (id.length * 0.37); head.blink(time); upper.position.y = Math.sin(t * 2.1) * 0.006 + (mood === 'happy' && time ? Math.abs(Math.sin(t * 5)) * 0.012 : 0); head.group.rotation.x = HEADT[mood][1] + (time ? Math.sin(t * 1.3) * 0.035 : 0); }
  const all = (moods) => { for (const m of moods) setMood(m); setMood('normal'); return [...head.all(moods), ...Object.values(geos)]; };
  setMood('normal');
  group.userData.faceY = HYc * SH;
  return { group, setMood, update, all, mat, dispose() { head.group.userData.free(); for (const k in geos) geos[k].dispose(); group.traverse((o) => o.geometry?.dispose()); mat.dispose(); for (const A of arms) A.limb.geometry.dispose(); group.removeFromParent(); } };
}
