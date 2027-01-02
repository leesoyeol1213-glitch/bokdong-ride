// 파도(c10)와 나란히 달리는 친구의 그림. 덮는 때는 sheep.js의 covered(config.js의 TIDE) 그대로이고, 여기서는 보이기만 한다.
import { Builder, clay, mix, ss, lerp, clamp } from './art/clay.js';
import { TIDE } from './config.js';
import { tideAt } from './sheep.js';

const SEA_L = -13, REST = -8.6, EDGE = -3.3, OVER = 3.3; // 물이 시작하는 곳, 쉬는 곳, 밀려와 알려 주는 곳, 길을 덮는 끝(옆 거리)
// 한 박자 안에서 물 끝이 닿는 자리와 물마루의 높이(0~1)
export function shape(u, out = {}) {
  const come = ss(0, TIDE.on - 0.3, u), surge = ss(TIDE.on - 0.24, TIDE.on + 0.08, u), back = ss(TIDE.off - 0.1, TIDE.off + 0.75, u);
  out.front = lerp(lerp(lerp(REST, EDGE, come), OVER, surge), REST, back); out.high = lerp(0.16 + 0.16 * come, 1, surge) * (1 - 0.86 * ss(TIDE.off - 0.2, TIDE.off + 0.3, u)); return out;
}
export function createTide(THREE, { root, course, mat, low, P, ground, sea, ang }) {
  const NI = low ? 8 : 12, NJ = low ? 12 : 18, W = 2.1, FOAM = low ? 11 : 17, q = {}, waves = course.tides.map((o) => {
    const b = new Builder(5); b.grid(NI, NJ, (i, j) => [i, j, 0], (i, j) => { const e = Math.abs(i / NI * 2 - 1), v = j / NJ; return mix(mix(0x58bcf0, 0x9ce6fb, ss(0.35, 0.85, v)), 0xffffff, Math.max(ss(0.9, 1, v), 0.75 * ss(0.72, 1, e) * ss(0.3, 0.7, v))); }, { flip: true });
    const pos = new Float32Array((NI + 1) * (NJ + 1) * 3), g = b.geometry(THREE); // 접힌 면도 지워지지 않게 색인을 직접 만든다
    const idx = []; for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) { const a = j * (NI + 1) + i, c = a + NI + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.visible = false; root.add(m);
    const gy = Array.from({ length: NI + 1 }, (_, i) => Array.from({ length: 35 }, (_, k) => Math.max(sea, ground(o.s + (i / NI * 2 - 1) * W, SEA_L + k * 0.5)))); return { o, m, pos, gy, gone: 0 };
  });
  const fb = new Builder(6); fb.sph(0, 0, 0, 1, 0.8, 1, 0xffffff, 0xe4f4ff, { d: low ? 1 : 2 }); const MAXW = 5, foam = new THREE.InstancedMesh(fb.geometry(THREE), mat, MAXW * FOAM); foam.frustumCulled = false; root.add(foam);
  const wetG = new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2), wet = new THREE.InstancedMesh(wetG, new THREE.MeshBasicMaterial({ color: 0x3c62b0, transparent: true, opacity: 0.26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), Math.max(1, waves.length)); wet.frustumCulled = false; root.add(wet); // 늘 젖어 있는 자리: 파도가 올 곳을 미리 알려 준다
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YZX'), V = new THREE.Vector3(), S = new THREE.Vector3(); waves.forEach((w, k) => { M.compose(V.set(...P(w.o.s, -0.2, course.base(w.o.s) + 0.035)), Q.setFromEuler(E.set(0, -ang(w.o.s), 0)), S.set(1.75, 1, 2.35)); wet.setMatrixAt(k, M); });
  const level = (w, i, l) => { const k = clamp((l - SEA_L) * 2, 0, 33.99), a = k | 0, r = w.gy[i]; return lerp(r[a], r[a + 1], k - a); };
  function update(g, time, hide) {
    shape(tideAt(g.t), q); let n = 0, used = 0;
    for (const w of waves) { const d = w.o.s - g.s; w.m.visible = !hide && d > -20 && d < (low ? 75 : 110) && used < MAXW; if (!w.m.visible) continue; used++;
      const tall = (w.o.soft ? 0.42 : 1.02) * q.high, p = w.pos; let x = 0;
      const top = (i, v) => { const e = i / NI * 2 - 1, side = Math.sqrt(Math.max(0, 1 - e * e)), tip = Math.sqrt(Math.max(0, 1 - ss(0.72, 1, v) ** 2)); return 0.03 + side * tip * (0.1 + (tall - 0.1) * ss(0.1, 0.62, v)) + Math.sin(time * 5 + i + v * 9) * 0.025 * side * tip; };
      const lat = (i, v) => { const e = i / NI * 2 - 1; return lerp(SEA_L, q.front - 1.1 * e * e, v); };
      for (let j = 0; j <= NJ; j++) for (let i = 0; i <= NI; i++) { const v = j / NJ, l = lat(i, v), c = P(w.o.s + (i / NI * 2 - 1) * W, l, level(w, i, l) + top(i, v)); p[x++] = c[0]; p[x++] = c[1]; p[x++] = c[2]; }
      const G = w.m.geometry; G.attributes.position.needsUpdate = true; G.computeVertexNormals();
      for (let k = 0; k < FOAM; k++) { const u = k / (FOAM - 1) * 2 - 1, i = Math.round((u + 1) / 2 * NI), l = q.front - 1.1 * u * u - 0.12, r = (0.15 + 0.07 * Math.sin(k * 2.4)) * (1 + 0.5 * q.high) * (w.o.soft ? 0.75 : 1); M.compose(V.set(...P(w.o.s + u * W, l, level(w, i, l) + r * 0.45 + Math.abs(Math.sin(time * 4 + k * 1.7)) * 0.06)), Q.identity(), S.setScalar(r)); foam.setMatrixAt(n++, M); }
    }
    foam.count = n; foam.visible = n > 0; foam.instanceMatrix.needsUpdate = true; wet.visible = !hide;
  }
  return { update, dispose() { for (const w of waves) w.m.geometry.dispose(); foam.geometry.dispose(); foam.dispose(); wetG.dispose(); wet.material.dispose(); wet.dispose(); } };
}
// 나란히 달리는 친구: 정해진 시간에 맞춰 가되 너무 멀어지지 않는다. 장애물은 알아서 넘고 숙인다
export function createMate(course, def, T) {
  const jumps = course.obstacles.filter((o) => o.y0 === 0), ducks = course.obstacles.filter((o) => o.y0 > 0), r = { s: 0, x: -1.2, y: 0, v: 0, vy: 0, grounded: true, stun: 0, boost: 0, shield: 0, duck: 0 }; let rel = 1.4, fresh = true;
  const lift = (s) => { let h = 0;
    for (const o of jumps) { const k = (s - o.s) / 4.6; if (k > -1 && k < 1) h = Math.max(h, 1.75 * (1 - k * k)); }
    for (const g of course.def.gaps) { const m = course.def.ramps.find((q) => Math.abs(q.s + q.len - g[0]) < 3), a = m ? m.s + m.len - 0.05 : g[0] - 2.6, b = g[1] + 2.4; if (s > a && s < b) { const u = (s - a) / (b - a); h = Math.max(h, (m ? m.h * (1 - u) : 0) + (1.2 + (b - a) * 0.13) * 4 * u * (1 - u)); } } return h; };
  return { r, lift, reset() { fresh = true; },
    update(g, dt) {
      const end = course.finish, run = g.status === 'finish' ? rel : clamp(end * Math.min(1, (g.t + 0.6) / def.t) - g.s, -6, 7) + 1.2; rel = fresh ? run : rel + (run - rel) * Math.min(1, dt * 0.9); const s = g.s + rel, old = r.y; r.s = s; r.v = g.v;
      const up = lift(s), y = course.base(s), ramp = course.height(s) - y; r.y = y + Math.max(up, ramp); r.grounded = up < 0.03; r.vy = dt > 0 && !fresh ? clamp((r.y - old) / dt, -12, 12) : 0; let d = 0; for (const o of ducks) d = Math.max(d, 1 - ss(1.2, 3.4, Math.abs(s - o.s))); r.duck = d; fresh = false; return r;
    } };
}
