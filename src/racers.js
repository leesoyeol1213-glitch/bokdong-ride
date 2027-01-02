// 배틀 선수 8명. 몸통, 머리, 팔, 자전거를 한 덩어리로 구워 한 명을 두 번(몸, 다리)에 그리고 바퀴와 신발은 모두 함께 그린다.
import { Builder, mix, lerp, clamp, clay, createLimbs } from './art/clay.js';
import { frameOf, wheelOf, RX, FX, WY, BBX, BBY, R } from './art/bike.js';
import { LOOKS } from './art/people.js';
import { profile, neck, CHUBBY } from './art/body.js';
import { createHead } from './art/face.js';
import { scarfTails } from './art/awake.js';
import { WILD, awoken } from './art/wild.js';

const HIP = [-0.25, 1.0], LEAN = 0.6, CR = 0.165, TH = 0.46, SH = 0.42;
// 선수마다 자전거 색: 멀리서도 누군지 알아보게 옷과 짝을 맞춘다
const PAINT = { bokdong: [0x4fb4ee, 0x2b7fc4], rk: [0xe04438, 0x8f2028], hm: [0xf47aa8, 0xb84a78], js: [0x86ad4c, 0x4f6a3a], mc: [0x3f78f0, 0x2f3c66], md: [0xb4c4dc, 0x4a5f8a], br: [0xff8f3a, 0x3f9a9a], km: [0x36478f, 0xc8323a], ky: [0xffc83a, 0xe07a1e], dk: [0x8a5cf0, 0x231d2e] };
const MATE = { garam: [0xc45aa4, 0x6e2c62] }; // 배틀 선수는 아니고 이야기에서 나란히 달리는 친구
export { WHO as RACERS, FACES, HIDDEN } from './net.js'; export const colorOf = (id) => PAINT[id][0];

function copy(b, g) { // 만들어진 모양을 덩어리에 옮겨 담는다
  const o = b.n, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, X = g.index;
  for (let i = 0; i < P.count; i++) b.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), [C.getX(i), C.getY(i), C.getZ(i)], 0);
  for (let i = 0; i < X.count; i += 3) b.f(o + X.getX(i), o + X.getX(i + 1), o + X.getX(i + 2));
}
const neckAt = (o) => { const L = 0.44 * (o.size?.[1] || 1) * 1.06; return [HIP[0] + Math.sin(LEAN) * L, HIP[1] + Math.cos(LEAN) * L]; };
function bake(THREE, id, q, mat, wild) { // wild: 각성 차림
  const o = wild ? awoken(id) : LOOKS[id], [SW, SHI] = o.size || [1, 1], b = new Builder(7), [main, dark] = PAINT[id] || MATE[id]; b.q = q < 0.8 ? 0.45 : q; // 휴대폰은 자전거를 더 단순하게
  frameOf({ main, dark, fork: mix(main, 0xffffff, 0.45), band: 0xffffff, rim: 0xeef2f8, spark: [0xffc84a, 0xf09a1c] })(b); b.q = q;
  const t = new Builder(5); t.q = q; t.sit = {}; o.wear(t, profile(o.body)); neck(t, o.skin);
  for (let i = 0; i < t.n * 3; i += 3) { t.pos[i] *= SW; t.pos[i + 1] = (t.pos[i + 1] - 0.6) * SHI; t.pos[i + 2] *= SW; }
  b.in(HIP[0], HIP[1], 0, () => b.append(t), { rz: -LEAN, s: 1.06 });
  const [sx, sy] = neckAt(o), H = createHead(THREE, mat, { ...o, q }, o.head); if (wild) H.setMood('shout');
  b.in(sx + 0.11, sy + 0.27, 0, () => { for (const m of H.group.children) copy(b, m.geometry); }, { s: 1.16, rz: 0.04 });
  H.group.children[0].geometry.dispose(); H.group.userData.free();
  // 팔: 어깨 → 팔꿈치 → 손잡이
  const col = typeof o.sleeve === 'function' ? o.sleeve(1) : o.sleeve, ar = (o.armR || 1) * (o.body === CHUBBY ? 1.1 : 1);
  for (const s of [-1, 1]) {
    const A = [sx - 0.02, sy - 0.03, s * 0.17], E = [lerp(sx, 0.56, 0.42), lerp(sy, 1.0, 0.62), s * 0.27], W = [0.55, 1.0, s * 0.2], P = [], Rr = [], C = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10, a = (1 - u) ** 2, c = 2 * u * (1 - u), d = u * u, on = u <= o.sl; P.push([0, 1, 2].map((k) => A[k] * a + (E[k] * 2 - (A[k] + W[k]) / 2) * c * 0.8 + ((A[k] + W[k]) / 2) * c * 0.2 + W[k] * d)); Rr.push(lerp(0.074, 0.05, u) * ar * (on ? lerp(1.05, o.fat || 1.05, u * 0.6) : 0.86)); C.push(on ? (i === Math.floor(o.sl * 10) ? o.cuff : col) : o.skin); }
    b.path(P, Rr, 14, C); b.sph(W[0] + 0.02, W[1] - 0.01, W[2], 0.062, 0.05, 0.055, o.skin, mix(o.skin, 0xb8583c, 0.2), { d: 2 });
  }
  return { geo: b.geometry(THREE), legs: t.sit.legs || { pant: 0x2b2d38, len: 2, shoe: 0x39445e, r: 1 } };
}

export function createRacers(THREE, ids, { low = false } = {}) {
  const root = new THREE.Group(), mat = clay(THREE, { wrap: 0.28, rim: 0.32, gloss: low ? 0 : 0.1 }), q = low ? 0.6 : 0.8, N = ids.length;
  const inst = (fn, n) => { const b = new Builder(3); b.q = q; fn(b); const m = new THREE.InstancedMesh(b.geometry(THREE), mat, n); m.frustumCulled = false; m.castShadow = !low; root.add(m); return m; };
  const wheels = inst((b) => { if (!low) return wheelOf({ rim: 0xeef2f8, spark: [0xffc84a, 0xf09a1c] })(b); // 휴대폰: 살이 적고 둥근 바퀴
    b.ring(0, 0, 0, R - 0.036, 0.038, 22, 5, 0x32333d); b.ring(0, 0, 0, R - 0.084, 0.02, 22, 4, 0xeef2f8); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.path([[0, 0, 0], [Math.cos(a) * (R - 0.09), Math.sin(a) * (R - 0.09), 0]], 0.009, 5, 0xd5dbe6, { cap: false }); } for (const a of [0, 2.1, 4.2]) b.in(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0, () => b.sph(0, 0, 0, 0.045, 0.024, 0.018, 0xffc84a, 0xf09a1c, { d: 1 }), { rz: a }); }, N * 2);
  const shoes = inst((b) => { b.sph(0.045, -0.02, 0, 0.125, 0.056, 0.058, 0xffffff, 0xd8d8e0, { d: 2 }); b.sph(0.045, -0.055, 0, 0.13, 0.02, 0.062, 0xf4f4f8, 0xb8b8c4, { d: 2 }); }, N * 2);
  const cranks = inst((b) => { for (const s of [1, -1]) { b.path([[0, 0, s * 0.075], [0, -s * CR, s * 0.08]], 0.02, 6, 0xaab1be); b.box(0, -s * CR, s * 0.125, 0.085, 0.024, 0.09, 0x3b3e49, 0x4b4e59); } }, N);
  // 발밑 그림자와 부스터 불꽃은 모두 한 번에
  const spotG = new THREE.CircleGeometry(1, 18); spotG.rotateX(-Math.PI / 2);
  const spots = new THREE.InstancedMesh(spotG, new THREE.MeshBasicMaterial({ color: 0x1d1830, transparent: true, opacity: low ? 0.34 : 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), N); spots.frustumCulled = false; spots.renderOrder = 1; root.add(spots);
  const FN = 10, fb = new Builder(4); fb.sph(0, 0, 0, 1, 1, 1, 0xffffff, 0xffffff, { d: low ? 1 : 2 }); const fire = new THREE.InstancedMesh(fb.geometry(THREE), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), N * FN); fire.frustumCulled = false; fire.setColorAt(0, new THREE.Color()); root.add(fire);
  const bubble = new THREE.InstancedMesh(new THREE.SphereGeometry(1, low ? 14 : 24, low ? 10 : 16), new THREE.MeshLambertMaterial({ color: 0xffd98a, transparent: true, opacity: 0.3, depthWrite: false, emissive: 0x5a3a10 }), N); bubble.frustumCulled = false; bubble.renderOrder = 3; root.add(bubble);

  const c = new THREE.Color(), list = ids.map((id, k) => {
    const g = new THREE.Group(), { geo, legs: l } = bake(THREE, id, q, mat), far = bake(THREE, id, low ? 0.4 : 0.6, mat).geo, wild = WILD[id] && bake(THREE, id, low ? 0.45 : 0.7, mat, true).geo, body = new THREE.Mesh(geo, mat); body.castShadow = !low; body.frustumCulled = false; g.add(body); g.matrixAutoUpdate = false; g.rotation.order = 'YZX';
    const at = (t) => (t <= l.len ? l.pant : t < l.lowTop ? l.skin : l.low), ring = (t) => ({ t, r: lerp(0.112, 0.062, t / 2) * l.r * (t <= l.len ? 1 : 0.86), c: at(t) }), rings = [{ t: -0.2, r: 0.05, c: l.pant }, ...[0, 0.3, 0.6, 0.85, 1.1, 1.4, 1.65, 1.9, 2].map(ring)];
    const limbs = createLimbs(THREE, mat, [[rings, low ? 8 : 12, 0.3], [rings, low ? 8 : 12, 0.3]]); limbs.mesh.castShadow = !low; g.add(limbs.mesh); root.add(g);
    const scarf = WILD[id] ? scarfTails(THREE, mat, g, WILD[id].tail, q) : { show() {}, update() {} }, [nx, ny] = neckAt(LOOKS[id]); scarf.show(false);
    for (const s of [0, 1]) shoes.setColorAt(k * 2 + s, c.set(l.shoe));
    return { id, g, legs: limbs.mesh, body, geo, far, wild, scarf, nx: nx - 0.07, ny: ny + 0.09, fire: (WILD[id]?.fire || [0xfff2a8, 0xffa726, 0xf0431e]).map((v) => new THREE.Color(v)), awake: false, hold: 0, pop: 0, sets: limbs.sets, ph: k * 0.9, spin: k, lean: 0, x: 0, pitch: 0, tw: 0, glow: 0, sh: 0 };
  });
  const m = new THREE.Matrix4(), w = new THREE.Matrix4(), e = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), F = [0xfff2a8, 0xffa726, 0xf0431e].map((v) => new THREE.Color(v));
  const put = (mesh, i, M, x, y, z, rz) => { w.makeRotationZ(rz); w.setPosition(x, y, z); mesh.setMatrixAt(i, w.premultiply(M)); };
  const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
  // r: 화면용 선수 상태 { s, x, y, v, vy, grounded, stun, boost, shield, done }
  function update(rs, course, dt, time) {
    list.forEach((a, k) => {
      const r = rs[k], o = course.pose(r.s, r.x), slope = course.slope(r.s), side = dt > 0 ? (r.x - a.x) / dt : 0; a.x = r.x;
      a.lean = damp(a.lean, clamp(side * 0.07, -0.5, 0.5), 12, dt); a.pitch = damp(a.pitch, r.grounded ? Math.atan(slope) : clamp(r.vy * 0.03, -0.35, 0.4), r.grounded ? 22 : 9, dt);
      a.tw = r.stun > 0 ? a.tw + dt * 11 : damp(a.tw % 6.283 > 3.14 ? a.tw % 6.283 - 6.283 : a.tw % 6.283, 0, 14, dt); a.glow = damp(a.glow, r.boost > 0 ? 1 : 0, 9, dt); a.sh = damp(a.sh, r.shield > 0 ? 1 : 0, 12, dt);
      if (a.awake) { a.hold = r.boost > 0 ? Math.max(a.hold, 0.45) : a.hold - dt; if (r.stun > 0 || a.hold <= 0) dress(a, false); else a.scarf.update(a.nx, a.ny, time + k, Math.max(12, r.v)); } a.pop = damp(a.pop, 0, 5, dt); const pop = a.pop * Math.min(1, (1 - a.pop) * 8);
      a.spin -= r.v * dt / R; if (r.grounded && r.stun <= 0) a.ph += Math.min(13, r.v / R / 3.3 + (r.boost > 0 ? 4 : 0)) * dt;
      a.body.geometry = a.awake ? a.wild : Math.abs(r.s - rs[0].s) > 11 ? a.far : a.geo; a.body.castShadow = a.legs.castShadow = !low && Math.abs(r.s - rs[0].s) < 18; a.g.position.set(o.x, r.y - RX * Math.sin(pop * 0.42), o.z); a.g.scale.setScalar(1 + (a.awake ? 0.06 : 0) + pop * 0.1); if (r.duck) a.g.scale.y *= 1 - 0.34 * r.duck; a.g.rotation.set(a.lean + Math.sin(a.ph) * 0.035, -o.ang - a.lean * 0.5 + a.tw, a.pitch + (r.boost > 0 ? 0.03 : 0) + pop * 0.42); a.g.updateMatrix(); a.g.matrixWorldNeedsUpdate = true; const M = a.g.matrix;
      put(wheels, k * 2, M, RX, WY, 0, a.spin); put(wheels, k * 2 + 1, M, FX, WY, 0, a.spin); put(cranks, k, M, BBX, BBY, 0, -a.ph);
      [1, -1].forEach((s, i) => {
        const t = -a.ph + (s > 0 ? 0 : Math.PI), ax = BBX + Math.sin(t) * CR - 0.035, ay = BBY - Math.cos(t) * CR + 0.1, hx = HIP[0], hy = HIP[1] + 0.01, dx = ax - hx, dy = ay - hy, d = Math.min(TH + SH - 1e-3, Math.hypot(dx, dy)), n = Math.atan2(dy, dx) + Math.acos(clamp((TH * TH + d * d - SH * SH) / (2 * TH * d), -1, 1));
        a.sets[i](hx, hy, s * 0.088, hx + Math.cos(n) * TH, hy + Math.sin(n) * TH, s * 0.135, ax, ay, s * 0.125); put(shoes, k * 2 + i, M, ax, ay, s * 0.125, -0.08 + Math.sin(t) * 0.18);
      });
      const h = course.height(r.s), up = Math.max(0, r.y - h), z = 1 / (1 + up * 0.25); e.set(0, -o.ang, Math.atan(slope), 'YZX'); m.compose(p3.set(o.x, h + 0.04, o.z), q4.setFromEuler(e), s3.set(0.95 * z, 1, 0.36 * z)); spots.setMatrixAt(k, m);
      for (let i = 0; i < FN; i++) { const u = (i / FN + time * 2.3) % 1, big = a.awake ? 1.45 : 1, L = a.awake ? a.fire : F, v = a.glow * Math.sin(Math.min(1, u * 1.2 + 0.1) * 3.14) * 0.12 * big; m.makeScale(v * 1.5, v, v); m.setPosition(-0.75 - u * 1.3 * big, 0.35 + (i % 3) * 0.16 + u * 0.2, ((i * 7) % 5 - 2) * 0.05 * big); fire.setMatrixAt(k * FN + i, m.premultiply(M)); if (a.glow > 0.02) fire.setColorAt(k * FN + i, u < 0.35 ? L[0] : u < 0.65 ? L[1] : L[2]); }
      const v = a.sh * (1.15 + Math.sin(time * 6 + k) * 0.03); m.makeScale(v * 1.1, v, v * 0.62); m.setPosition(0.02, 0.98, 0); bubble.setMatrixAt(k, m.premultiply(M));
    });
    bubble.visible = list.some((a) => a.sh > 0.02); fire.visible = list.some((a) => a.glow > 0.02);
    for (const x of [wheels, shoes, cranks, spots, fire, bubble]) x.instanceMatrix.needsUpdate = true; fire.instanceColor.needsUpdate = true;
  }
  // 각성: 사과를 쓴 순간부터 부스터가 끝나고 잠깐 뒤까지. 모습만 바뀌고 규칙은 그대로다
  function dress(a, on) { a.awake = on; a.scarf.show(on); if (on) { a.hold = 0.45; a.pop = 1; } }
  function dispose() { for (const a of list) { a.geo.dispose(); a.far.dispose(); a.wild?.dispose(); } root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) { o.dispose(); o.material.dispose(); } }); mat.dispose(); root.removeFromParent(); }
  return { root, list, update, dispose, wake: (i) => dress(list[i], true), calm() { for (const a of list) { dress(a, false); a.pop = a.glow = 0; } } };
}
