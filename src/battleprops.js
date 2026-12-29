// 배틀 소품: 사과 상자, 사과, 장독, 현수막, 누룽지, 먹구름, 가야금 물결. 종류마다 한 번에 그린다.
import { Builder, mix, clay } from './art/clay.js';
import * as A from './art/props.js';
import { B } from './config.js';
import { createDog } from './art/dog.js';

export function createProps(THREE, { low = false } = {}) {
  const root = new THREE.Group(), mat = clay(THREE, { wrap: 0.28, rim: 0.32, gloss: 0.15 }), q = low ? 0.6 : 1;
  const inst = (fn, n, m0 = mat) => { const b = new Builder(9); b.q = q; fn(b); const m = new THREE.InstancedMesh(b.geometry(THREE), m0, n); m.frustumCulled = false; m.castShadow = !low; m.count = 0; root.add(m); return m; };
  const box = inst((b) => { // 사과가 삐져나온 나무 상자와 큼직한 물음표 대신 노란 띠
    for (const y of [-0.24, 0, 0.24]) b.rbox(0, y, 0, 0.74, 0.2, 0.74, 0.04, 0xc9853e, 0xf0bd74); for (const x of [-0.33, 0.33]) for (const z of [-0.33, 0.33]) b.rbox(x, 0, z, 0.12, 0.74, 0.12, 0.03, 0x9a5f2a, 0xc58a48); b.rbox(0, 0, 0, 0.8, 0.13, 0.8, 0.03, 0xffb81f, 0xffdc62);
    for (const [x, z] of [[0.13, 0.12], [-0.14, 0.1], [0, -0.15]]) { b.sph(x, 0.42, z, 0.16, 0.15, 0.16, 0xff5b45, 0xb81f2b, { d: 2 }); b.sph(x + 0.03, 0.59, z, 0.06, 0.018, 0.03, 0x8fd45a, 0x4f9a38, { d: 1 }); } }, 24);
  const apple = inst(A.appleItem, 40), jar = inst((b) => b.in(0, 0, 0, () => A.jar(b), { s: 1.0 }), 24);
  const banner = inst((b) => { for (const z of [-1.8, 1.8]) { b.path([[0, 0, z], [0, 2.7, z]], 0.075, 10, 0xfff0d8); b.sph(0, 2.76, z, 0.12, 0.12, 0.12, 0xffe07a, 0xf0a82a, { d: 2 }); }
    const f = (u, v, o) => [o - 0.12 * Math.sin(u * 9.4), 0.55 + v * 1.75 - 0.08 * Math.sin(u * 3.14), (u - 0.5) * 3.55], C = (i, j) => (j < 1 || j > 5 ? 0xd8362c : i % 6 < 3 ? 0xfffaf0 : 0xffe9b0); b.grid(24, 6, (i, j) => f(i / 24, j / 6, -0.02), C, { flip: true }); b.grid(24, 6, (i, j) => f(i / 24, j / 6, 0.02), C); }, 6);
  const fish = inst((b) => { // 불꽃 꼬리를 단 고등어
    b.sph(0, 0, 0, 0.52, 0.2, 0.15, 0x4f9fd0, 0xe8f2f8, { d: 3 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.path([[0.24 - i * 0.13, 0.185 - Math.abs(i - 1.5) * 0.012, s * 0.03], [0.2 - i * 0.13, 0.12, s * 0.105], [0.24 - i * 0.13, 0.05, s * 0.14]], [0.006, 0.018, 0.005], 6, 0x2a5f8a);
    for (const s of [-1, 1]) { b.path([[-0.44, 0, 0], [-0.62, s * 0.12, 0], [-0.74, s * 0.24, 0]], [[0.05, 0.03], [0.075, 0.022], [0.02, 0.01]], 8, 0x3a7fae); b.sph(0.34, 0.05, s * 0.095, 0.05, 0.05, 0.03, 0xffffff, 0xffffff, { d: 2 }); b.sph(0.355, 0.05, s * 0.117, 0.026, 0.028, 0.016, 0x2a1a14, 0x2a1a14, { d: 1 }); } b.path([[0.06, 0.17, 0], [-0.04, 0.3, 0], [-0.18, 0.2, 0]], [0.03, 0.022, 0.01], 7, 0x3a7fae);
    for (const [x, r, c] of [[-0.78, 0.15, 0xffe27a], [-0.98, 0.115, 0xffa534], [-1.16, 0.075, 0xf0562a]]) b.sph(x, 0, 0, r * 1.25, r, r, c, c, { d: 2 }); }, 8);
  const cloud = inst((b) => { for (const [x, y, z, r] of [[0, 0.05, 0, 0.3], [0.28, 0, 0.05, 0.22], [-0.3, 0, 0, 0.23], [0.08, 0.02, 0.24, 0.2], [-0.05, 0.02, -0.24, 0.2]]) b.sph(x, y, z, r, r * 0.8, r, 0xb8c2d6, 0x66718c, { d: 2, cn: [0, 0, 0], ck: 0.35 }); for (const [x, z, y] of [[0.2, 0.1, -0.4], [-0.15, -0.12, -0.5], [0, 0.16, -0.62], [-0.28, 0.1, -0.38], [0.24, -0.12, -0.58]]) b.path([[x, y + 0.08, z], [x, y, z], [x, y - 0.03, z]], [0.004, 0.026, 0.018], 6, [0x9fdcff, 0x5ab4f4, 0x3f94e0]); }, 8);
  const ringG = new THREE.RingGeometry(0.86, 1, 40); ringG.rotateX(-Math.PI / 2); const waves = [0, 1].map(() => { const m = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xd9a0ff, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; root.add(m); return m; });
  const dogs = [0, 1, 2].map(() => { const d = createDog(THREE); d.group.visible = false; d.group.scale.setScalar(1.15); d.setMood('happy'); root.add(d.group); return d; });
  const m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YZX'), p = new THREE.Vector3(), s3 = new THREE.Vector3(), qq = new THREE.Quaternion();
  const set = (mesh, C, s, x, up, { ry = 0, rz = null, k = 1, y } = {}) => { if (mesh.count >= mesh.instanceMatrix.count) return; const o = C.pose(s, x); e.set(0, -o.ang + ry, rz ?? Math.atan(C.slope(s))); m.compose(p.set(o.x, (y ?? C.height(s)) + up, o.z), qq.setFromEuler(e), s3.setScalar(k)); mesh.setMatrixAt(mesh.count++, m); };
  const ALL = [box, apple, jar, banner, cloud, fish], FAR = low ? 85 : 130;
  function update(w, C, dt, time, shown) {
    const s0 = shown[0].s, see = (s) => s > s0 - 12 && s < s0 + FAR; for (const x of ALL) x.count = 0;
    for (const b of w.boxes) if (see(b.s) && b.back < 0.35) set(box, C, b.s, b.x, 0.85 + Math.sin(time * 3 + b.lane) * 0.07, { ry: time * 1.4 + b.lane, rz: 0, k: 1 - b.back / 0.35 });
    for (const a of w.apples) if (see(a.s) && !a.back) set(apple, C, a.s, a.x, 0.62 + Math.sin(time * 3 + a.s) * 0.05, { ry: time * 2.6 + a.s, rz: 0 });
    let nd = 0, nw = 0;
    for (const t of w.things) {
      if (!see(t.s)) continue;
      if (t.type === 'jar') set(jar, C, t.s, t.x, 0, { ry: t.id });
      if (t.type === 'banner') set(banner, C, t.s, t.x, 0, { k: Math.min(1, 0.2 + t.age * 3.2) });
      if (t.type === 'fish') set(fish, C, t.s, t.x, 0.85 + Math.sin(time * 9 + t.id) * 0.05, { ry: Math.sin(time * 22 + t.id) * 0.16, k: 1.45 });
      if (t.type === 'dog' && nd < (low ? 2 : 3) && t.s > s0 - 9) { const d = dogs[nd++], o = C.pose(t.s, t.x); d.group.visible = true; d.group.position.set(o.x, C.height(t.s), o.z); d.group.rotation.y = -o.ang; d.update(dt); }
      if (t.type === 'wave' && nw < 2) { const r = waves[nw++], o = C.pose(t.s, t.x), k = 1 - t.life / B.waveT; r.visible = true; r.position.set(o.x, C.height(t.s) + 0.35, o.z); r.scale.setScalar(1 + k * k * 17); r.material.opacity = 0.35 + 0.55 * k; }
    }
    for (let i = nd; i < 3; i++) dogs[i].group.visible = false; for (let i = nw; i < 2; i++) waves[i].visible = false;
    for (const r of shown) if (r.slow > 0 && see(r.s)) set(cloud, C, r.s, r.x, 2.55 + Math.sin(time * 4 + r.i) * 0.05, { y: r.y, rz: 0, k: Math.min(1.45, r.slow * 4) });
    for (const x of ALL) { x.visible = x.count > 0; if (x.count) x.instanceMatrix.needsUpdate = true; }
  }
  function warm(r, C) { for (const x of ALL) { x.count = 0; set(x, C, r.s + 6, 0, 0); x.visible = true; x.instanceMatrix.needsUpdate = true; } for (const x of [...waves, ...dogs.map((d) => d.group)]) { x.visible = true; const o = C.pose(r.s + 6, 1); x.position.set(o.x, C.height(r.s), o.z); } }
  function dispose() { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material && o.material !== mat) o.material.dispose(); }); mat.dispose(); root.removeFromParent(); }
  return { root, update, warm, dispose };
}
