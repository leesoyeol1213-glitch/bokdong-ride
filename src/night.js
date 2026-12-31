// 밤길(c8): 전조등과 등이 비추는 자리, 켜지는 청사초롱, 어둠 속에서 먼저 반짝이는 반사판, 별과 반딧불이.
// 밝기 계산은 art/clay.js의 NIGHT. 보이는 것만 바꾸고 규칙은 sim.js 그대로다.
import { Builder, clay, rgb, ss, clamp } from './art/clay.js';
import { GLOW, poles, lantern, marker } from './art/night.js';
import { OBSTACLES } from './config.js';

const REACH = 35, FAR = 62, HANG = 4.36; // 전조등이 닿는 거리(m), 등을 켠 직후의 거리, 등을 매단 높이
const kindOf = (o) => (OBSTACLES[o.type].y0 > 0 ? 'duck' : 'jump'), TALL = { jump: 0.75, duck: 2.0, gap: 0.95 };
const marks = (course) => [...course.obstacles.map((o) => [o.s, kindOf(o)]), ...course.def.gaps.map((q) => [q[0] - 0.6, 'gap'])];
export function nightProps(put, course) { // 움직이지 않는 것은 다른 소품과 함께 합친다
  for (const s of course.lamps) put(s, 0, poles, { abs: course.base(s), f: false });
  for (const [s, k] of marks(course)) for (const l of [-2.72, 2.72]) put(s, l, (b) => marker(b, GLOW[k], TALL[k]), { abs: course.base(s), f: false });
}
export function createNight(THREE, { root, sky, course, U, low, P, ang, layer }) {
  const n = U.night, L = course.lamps, on = new Float32Array(L.length), swing = new Float32Array(L.length), MARK = marks(course).map(([s, k]) => ({ s, k, c: rgb(GLOW[k]) }));
  const still = course.def.npcs.filter((q) => q.id === 'km').map((q) => ({ s: q.s + 1.7, p: P(q.s + 2.1, -3.7, course.base(q.s + 1.7) + 2.05) }));
  // 등: 꺼진 것과 켜진 것
  const lb = new Builder(61); if (low) lb.q = 0.6; lantern(lb); const lg = lb.geometry(THREE), body = (m) => { const q = new THREE.InstancedMesh(lg, m, 6); q.frustumCulled = false; root.add(q); return q; };
  const off = body(clay(THREE, { U, wrap: 0.4, rim: 0.3, own: 0.5 })), lit = body(new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xfff0dc, fog: false }));
  // 빛 번짐: 카메라를 보는 둥근 판 하나를 돌려 쓴다
  const NG = 110, hp = [0, 0, 0], hc = [1, 1, 1], hi = [], RING = [[0.1, 1], [0.2, 0.42], [0.45, 0.13], [1, 0]], K = 18; RING.forEach(([r, v], j) => { for (let i = 0; i < K; i++) { const a = i / K * Math.PI * 2; hp.push(Math.cos(a) * r, Math.sin(a) * r, 0); hc.push(v, v, v); const p = 1 + j * K + i, q = 1 + j * K + (i + 1) % K; if (!j) hi.push(0, p, q); else hi.push(p - K, p, q, p - K, q, q - K); } });
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hg.setIndex(hi);
  const halo = new THREE.InstancedMesh(hg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }), NG); halo.frustumCulled = false; halo.renderOrder = 18; halo.setColorAt(0, new THREE.Color(1, 1, 1)); root.add(halo);
  // 별: 하늘과 함께 카메라를 따라다닌다
  { const b = new Builder(62), r = (k) => { const v = Math.sin(k * 127.1) * 43758.5453; return v - Math.floor(v); }; for (let i = 0; i < (low ? 110 : 190); i++) { const a = r(i) * 6.283, e = 0.1 + 1.15 * r(i + 500) ** 1.3, z = 0.14 + 0.34 * r(i + 900) ** 3, R = 128; b.sph(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R, z, z, z, i % 5 ? 0xffffff : 0xffe9b0, i % 5 ? 0xe4eaff : 0xffd890, { d: 0 }); } const m = new THREE.Mesh(b.geometry(THREE), layer()); m.renderOrder = 10.5; m.frustumCulled = false; sky.add(m); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(); let far = 0, amb = 1, count = 0;
  const glow = (p, size, c, k) => { if (count >= NG || k < 0.02) return; M.compose(V.set(p[0], p[1], p[2]), Q, S.setScalar(size)); halo.setMatrixAt(count, M); halo.setColorAt(count++, C.setRGB(c[0] * k, c[1] * k, c[2] * k)); };
  const WARM = [1, 0.72, 0.4], HEAD = [1, 0.93, 0.74], FLY = [0.72, 1, 0.42];
  function update(g, dt, time, camera, cine) {
    far = Math.max(0, far - dt / 3.2); const reach = REACH + (FAR - REACH) * ss(0, 0.55, far), h = g.y + 1.0, q = P(g.s + 0.7, 0, h), slope = Math.atan(course.slope(g.s + 6)), a = ang(g.s + 8);
    n.b.value.set(q[0], q[1], q[2], reach); n.d.value.set(Math.cos(a) * Math.cos(slope), Math.sin(slope), Math.sin(a) * Math.cos(slope)).normalize();
    n.a.value.set(0.115, 0.15, 0.31).multiplyScalar(amb); count = 0; let nl = 0; const use = (p, k) => { if (nl < 3 && k > 0.02) n.l.value[nl++].set(p[0], p[1], p[2], k); };
    let a0 = 0, a1 = 0; Q.identity();
    for (let i = 0; i < L.length; i++) { // 등
      const d = L[i] - g.s; if (d < -26 || d > 150) continue; if (g.lit?.[i] === 1) on[i] = Math.min(1, on[i] + dt * 5); swing[i] = Math.max(0, swing[i] - dt * 0.55);
      const m = on[i] > 0 ? lit : off, k = on[i] > 0 ? a1 : a0; if (k >= 6) continue; const p = P(L[i], 0, course.base(L[i]) + HANG), w = Math.sin(time * 1.3 + i) * 0.05 + Math.sin(swing[i] * 17) * swing[i] ** 2 * 0.9;
      E.set(0, -ang(L[i]), w); M.compose(V.set(p[0], p[1], p[2]), Q.setFromEuler(E), S.setScalar(1)); m.setMatrixAt(k, M); if (on[i] > 0) a1++; else a0++;
    }
    off.count = a0; lit.count = a1; off.visible = a0 > 0; lit.visible = a1 > 0; off.instanceMatrix.needsUpdate = lit.instanceMatrix.needsUpdate = true; Q.copy(camera.quaternion);
    for (let i = L.length - 1; i >= 0; i--) { const d = L[i] - g.s; if (d < -26 || d > 90) continue; const p = P(L[i], 0, course.base(L[i]) + HANG - 0.75); if (on[i] > 0) { use(p, on[i]); glow(p, 2.6 + Math.sin(time * 5 + i) * 0.08, WARM, on[i] * 0.85); } else if (g.lit?.[i] !== 2) glow(p, 1.0, WARM, 0.4 * ss(90, 70, d)); }
    for (const q of still) if (Math.abs(q.s - g.s) < 70) { use(q.p, 0.75); glow(q.p, 1.7, WARM, 0.8); }
    while (nl < 3) n.l.value[nl++].set(0, -1e4, 0, 0);
    for (const m of MARK) { const d = m.s - g.s; if (d < -4 || d > 80) continue; const k = ss(80, 64, d) * ss(-4, 0, d) * (0.8 + 0.2 * Math.sin(time * 7 + m.s)), y = course.base(m.s) + TALL[m.k] + 0.05; for (const l of [-2.72, 2.72]) glow(P(m.s, l, y), 0.62 + clamp(d, 0, 70) * 0.012, m.c, k); } // 멀수록 조금 크게 그려 작은 화면에서도 보인다
    if (!cine) glow(q, 0.8, HEAD, 0.75);
    for (let i = 0; i < (low ? 14 : 26); i++) { const w = 70, u = (((i * 11.7 - g.s) % w) + w) % w - 12, s = g.s + u, l = i & 1 ? -4.5 - (i * 3.7) % 9 : 3.6 + (i * 2.3) % 4, p = P(s + Math.sin(time * 0.5 + i) * 0.8, l, course.base(s) + 1.1 + (i % 5) * 0.4 + Math.sin(time * 0.9 + i * 2) * 0.4); glow(p, 0.2, FLY, Math.max(0, Math.sin(time * 1.1 + i * 1.7)) * 0.7 * ss(-12, -6, u) * ss(58, 44, u)); } // 반딧불이
    halo.count = count; halo.visible = count > 0; halo.instanceMatrix.needsUpdate = halo.instanceColor.needsUpdate = true;
  }
  return { update, lit(i) { far = 1; swing[i] = 1; }, setBright(v) { amb = v ? 2.6 : 1; }, reset(g) { far = 0; swing.fill(0); for (let i = 0; i < L.length; i++) on[i] = g.lit?.[i] === 1 ? 1 : 0; } };
}
