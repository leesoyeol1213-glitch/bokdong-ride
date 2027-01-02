// 카메라와 파티클 연출
const mix = (a, b, t) => a + (b - a) * t;
const ease = (r, dt) => 1 - Math.exp(-r * dt);

export function createView(THREE, scene) {
  let course;
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 900);
  const look = new THREE.Vector3();
  const tall = { lat: 10.1, back: 11.8, up: 6.3, ahead: 7.9, fov: 68, see: 2.1 }; // 세로 화면(휴대폰) 카메라(길이 8시에서 2시로 눕는다): 옆, 뒤, 위 거리와 바라보는 앞쪽. 비스듬히 봐야 경운기와 틈의 길이가 보인다
  let camS = 0, camY = 0, chase = 0, front = 1, shake = 0, kick = 0, hunt = 0, snap = true;

  // 가게에서는 카드에 가리지 않게 장면을 옆이나 위로 민다
  let shifted = 0, W = 1, H = 1;
  function shift(on) {
    if (shifted === on) return; shifted = on;
    if (!on) camera.clearViewOffset(); else if (W < H) camera.setViewOffset(W, H, 0, H * 0.27, W, H); else camera.setViewOffset(W, H, W * (W < 720 ? 0.32 : H < 480 ? 0.24 : 0.17), 0, W, H);
  }
  function update(g, dt, mode, time, still, slope) {
    if (g.cine !== undefined) return cinema(g, slope);
    const portrait = camera.aspect < 1;
    const want = portrait ? 1 : course.def.lamps ? 0.85 : course.def.sections.some((q) => q.id === 'descent' && g.s >= q.s + 6) && course.sectionAt(g.s).id === 'descent' ? 0.85 : 0;
    const base = course.base(g.s), high = g.y - base, focus = base + Math.min(high, 1.8) * 0.45 + Math.max(0, high - 1.8) * 0.95;
    if (snap) { camS = g.s; camY = focus; chase = want; front = mode === 'title' ? 1 : 0; snap = false; }
    camS += (g.s - camS) * ease(13, dt); camY += (focus - camY) * ease(9, dt);
    chase += (want - chase) * ease(1.4, dt);
    front += ((mode === 'title' || mode === 'finish' ? 1 : 0) - front) * ease(2.2, dt);
    shake = Math.max(0, shake - dt * 2.4); kick += ((g.boost > 0 ? 1 : 0) - kick) * ease(5, dt);

    hunt += ((g.dog ? 1 : 0) - hunt) * ease(1.6, dt); // 추격 중에는 물러나서 뒤쪽 강아지까지 보여준다
    const lat = hunt * (portrait ? -3.4 : 5) + mix(portrait ? tall.lat : mix(11, 4.6, chase), portrait ? 4.2 : 4.4, front);
    const back = hunt * (portrait ? 7.5 : 1.5) + mix(portrait ? tall.back : mix(3, 9, chase), -5.2, front);
    const up = mix(portrait ? tall.up : mix(3.5, 4.3, chase), 1.7, front);
    const ahead = -hunt * (portrait ? 6 : 3.2) + mix(portrait ? tall.ahead : mix(4.2, 9, chase), portrait ? 0 : -1.6, front);
    const p = course.pose(camS - back, lat), q = course.pose(camS + ahead, 0);
    camera.position.set(p.x, Math.max(camY + up, course.base(camS - back) + 1.5), p.z);
    const slopeLook = (course.base(camS + ahead) - course.base(camS)) * 0.55;
    look.set(q.x, camY + mix(portrait ? tall.see : 1.5, portrait ? 1.7 : 1.15, front) + slopeLook * (1 - front), q.z);
    if (shake > 0 && !still) {
      const k = shake * shake * 0.4;
      camera.position.x += Math.sin(time * 71) * k; camera.position.y += Math.sin(time * 83) * k;
    }
    const f = (portrait ? mix(tall.fov, 62, front) : 48) * 0.9 + Math.max(0, g.v - 14) * 0.55 + kick * 6;
    if (Math.abs(f - camera.fov) > 0.02) { camera.fov = f; camera.updateProjectionMatrix(); }
    camera.lookAt(look);
  }

  // 부스터 컷신 카메라. 앞뒤, 오른쪽, 위 거리를 복동이 기준으로 잡는다
  function shot(g, slope, f, l, u, tf, tl, tu, fov) {
    const p = course.pose(g.s + f, l), q = course.pose(g.s + tf, tl);
    camera.position.set(p.x, Math.max(g.y + u + f * slope, course.base(g.s + f) + 0.3), p.z); look.set(q.x, g.y + tu + tf * slope, q.z);
    camera.fov = camera.aspect < 1 ? Math.min(88, fov * 1.45) : fov; camera.updateProjectionMatrix(); camera.lookAt(look);
  }
  const out3 = (t) => 1 - Math.pow(1 - t, 3);
  function cinema(g, slope) {
    const t = g.cine, m = g.grounded ? slope : 0;
    if (g.cineFull && t < 0.42) { const k = out3(t / 0.42); shot(g, m, mix(2.1, 1.55, k), mix(1.15, 0.85, k), 1.72, 0.28, 0, 1.62, mix(40, 33, k)); }
    else if (g.cineFull && t < 0.68) { const k = (t - 0.42) / 0.26; shot(g, m, mix(-2.6, -2.0, k), mix(1.7, 1.4, k), 0.4, mix(-0.3, 0.1, k), 0, 1.0, 51); }
    else { const k = Math.pow(g.cineFull ? (t - 0.68) / 0.32 : t, 1.6); shot(g, m, mix(3.4, 1.9, k), mix(1.1, 0.5, k), mix(0.7, 1.15, k), 0, 0, 1.15, mix(46, 74, k)); }
    snap = true;
  }

  // 파티클: 작은 조각 하나의 InstancedMesh를 돌려 쓴다
  const MAX = 260, mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial(), MAX);
  mesh.frustumCulled = false; scene.add(mesh);
  const P = Array.from({ length: MAX }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, g: 0, c: new THREE.Color() }));
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); let head = 0;
  for (let i = 0; i < MAX; i++) { m4.makeScale(0, 0, 0); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, col.set('#fff')); }
  function burst(at, n, o) {
    for (let k = 0; k < n; k++) {
      const p = P[head], r = () => Math.random() * 2 - 1;
      p.x = at.x + r() * (o.area || 0.2); p.y = at.y + Math.random() * 0.2; p.z = at.z + r() * (o.area || 0.2);
      const fx = Math.cos(at.ang) * (o.fwd || 0), fz = Math.sin(at.ang) * (o.fwd || 0);
      p.vx = fx + r() * o.spread; p.vy = (o.up || 2) * (0.5 + Math.random() * 0.7); p.vz = fz + r() * o.spread;
      p.size = o.size * (0.6 + Math.random() * 0.7); p.g = o.g ?? 9; p.life = p.max = o.life * (0.7 + Math.random() * 0.5);
      p.c.set(o.colors[Math.floor(Math.random() * o.colors.length)]); head = (head + 1) % MAX;
    }
  }
  function particles(dt) { // 살아 있는 조각만 앞으로 모아 그린다
    let n = 0;
    for (let i = 0; i < MAX; i++) {
      const p = P[i]; if (p.life <= 0) continue;
      p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const k = p.life > 0 ? p.size * Math.min(1, (p.life / p.max) * 1.6) : 0;
      m4.makeScale(k, k, k); m4.setPosition(p.x, p.y, p.z); mesh.setMatrixAt(n, m4); mesh.setColorAt(n, p.c); n++;
    }
    mesh.count = n; if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  const at = { x: 0, y: 0, z: 0, ang: 0 };
  const here = (s, y) => { const p = course.pose(s, 0); at.x = p.x; at.y = y; at.z = p.z; at.ang = p.ang; return at; };
  const DUST = ['#e8d9b8', '#d9c49a', '#f4ead2'];
  function onEvent(e, g) {
    const v = g.v;
    if (e.type === 'land' && e.air > 0.25) burst(here(g.s, g.y), e.perfect ? 26 : 9, e.perfect ? { colors: ['#ffd84d', '#fff3b0', '#ff9f45'], spread: 4, up: 5, size: 0.13, life: 0.7, fwd: v * 0.75 } : { colors: DUST, spread: 2, up: 2, size: 0.16, life: 0.5, fwd: v * 0.5 });
    if (e.type === 'double') burst(here(g.s, g.y + 0.4), 10, { colors: ['#ffffff', '#cfefff'], spread: 2.5, up: 0.5, size: 0.12, life: 0.4, fwd: v * 0.6 });
    if (e.type === 'apple') burst(here(course.apples[e.i].s, course.apples[e.i].y), 5, { colors: ['#ff5a4d', '#ffd84d', '#ffffff'], spread: 2, up: 3, size: 0.08, life: 0.4, fwd: v * 0.8 });
    if (e.type === 'hit' || e.type === 'dogBite') { shake = 1; burst(here(g.s + 0.6, g.y + 0.8), 16, { colors: ['#ffffff', '#ffb03a', '#e8503a'], spread: 5, up: 5, size: 0.14, life: 0.6 }); }
    if (e.type === 'smash') { shake = 0.7; if (!course.obstacles[e.i].tide) burst(here(g.s + 1, g.y + 0.8), 28, { colors: ['#c98b4a', '#ffd84d', '#fff3b0', '#8b5a2b'], spread: 6, up: 7, size: 0.2, life: 0.8, fwd: v * 0.8 }); if (e.chain) { shake = Math.min(1.25, 0.85 + e.chain * 0.1); kick = Math.min(1.7, kick + 0.45); burst(here(g.s + 1.2, g.y + 1), 26, { colors: ['#ff4d3a', '#ffd84d', '#ffffff', '#ff9a2f'], spread: 9, up: 9, size: 0.26, life: 0.9, fwd: v * 0.9 }); } }
    if (e.type === 'boostEnd' && e.awake) burst(here(g.s, g.y + 1.2), 22, { colors: ['#ffffff', '#ffe3b0', '#f2d2d0'], spread: 3, up: 2.5, size: 0.2, life: 0.6, g: 0, fwd: v * 0.9 });
    if (e.type === 'splash') burst(here(g.s, g.y + (course.obstacles[e.i].soft ? 0 : 0.5)), course.obstacles[e.i].soft ? 22 : 40, { colors: ['#a9dcf0', '#ffffff', '#6fb9dc'], spread: 3, up: 5, size: 0.13, life: 0.6, fwd: v * 0.5 });
    if (e.type === 'fall') shake = 0.8;
    if (e.type === 'boost') { shake = 0.5; burst(here(g.s, g.y + 0.6), 30, { colors: ['#ff7a2f', '#ffd84d', '#ffffff'], spread: 6, up: 4, size: 0.16, life: 0.6 }); }
    if (e.type === 'finish') for (let k = 0; k < 4; k++) burst(here(g.s + 3 + k * 2, g.y + 3), 30, { colors: ['#ff5a4d', '#ffd84d', '#4fb3e8', '#6cc46a', '#ffffff'], spread: 5, up: 7, size: 0.12, life: 2.4, g: 5, fwd: 4, area: 2 });
  }
  let trail = 0;
  function trailUpdate(g, dt) {
    if (!g.v) return;
    trail += dt; if (trail < 0.03) return; trail = 0;
    if (g.boost > 0) burst(here(g.s - 0.9, g.y + 0.5), 3, { colors: ['#ff7a2f', '#ffd84d', '#ff4d3a'], spread: 1, up: 1, size: 0.17, life: 0.45, g: -1 });
    else if (g.grounded && g.v > 19) burst(here(g.s - 0.8, g.y + 0.05), 1, { colors: DUST, spread: 0.8, up: 1.4, size: 0.13, life: 0.5, fwd: 3 });
  }
  return { tall, camera, burst, render: null, update, setCourse(c) { course = c; snap = true; }, onEvent, tick(g, dt) { trailUpdate(g, dt); particles(dt); }, cut() { snap = true; }, shift, resize(w, h) { W = w; H = h; shifted = -1; camera.clearViewOffset(); camera.aspect = w / h; camera.updateProjectionMatrix(); snap = true; } };
}
