// 배틀 바람줄: 빨라질수록 길 양옆으로 하얀 줄이 스쳐 지나간다. 평소엔 옅고 부스터면 뚜렷하다. 길 가운데는 비워 둬서 앞을 가리지 않는다
import { B } from './config.js';
const N = 26, BACK = 5, SPAN = 34, frac = (v) => v - Math.floor(v), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function createRush(THREE, { low }) {
  const n = low ? 16 : N, geo = new THREE.BoxGeometry(0.045, 0.045, 1), mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false }), root = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(); root.frustumCulled = false; root.visible = false;
  let k = 0, run = 0;
  function update(r, course, dt) {
    const want = r.time ? 0 : clamp((r.v - B.cruise * 0.86) / (B.boostV - B.cruise * 0.86), 0, 1); k += (want - k) * (1 - Math.exp(-6 * dt)); root.visible = k > 0.03; if (!root.visible) return;
    run += r.v * 1.5 * dt; mat.opacity = 0.14 + k * 0.5; const len = 1.2 + k * 4.2; // 세상보다 조금 더 빨리 지나가야 빠르게 느껴진다
    for (let i = 0; i < n; i++) { const a = frac(Math.sin(i * 12.9898) * 43758.5), b = frac(Math.sin(i * 78.233) * 24634.6), d = SPAN - ((run + a * SPAN + i * 1.7) % SPAN) - BACK, side = i % 2 ? 1 : -1, s = clamp(r.s + d, 0, course.length - 1), p = course.pose(s, side * (3.9 + b * 2.6)), q = course.pose(s + 0.5, side * (3.9 + b * 2.6));
      o.position.set(p.x, course.height(s) + 0.5 + a * 3.4, p.z); o.lookAt(q.x, o.position.y + course.height(s + 0.5) - course.height(s), q.z); const e = Math.min(1, (d + BACK) / 4, (SPAN - BACK - d) / 6); o.scale.set(1, 1, Math.max(0.01, len * e)); o.updateMatrix(); root.setMatrixAt(i, o.matrix); }
    root.instanceMatrix.needsUpdate = true;
  }
  return { root, update, get k() { return k; }, show(v) { root.visible = v; mat.opacity = v ? 0.3 : 0; }, dispose() { root.removeFromParent(); geo.dispose(); mat.dispose(); root.dispose(); } };
}
