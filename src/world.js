// 3D 세계: 길, 땅, 소품, 장애물, 사과, 사람, 하늘과 빛. 스테이지마다 새로 만들고 dispose()로 버린다.
// 되풀이되는 소품은 종류마다 거리별 InstancedMesh에 그때그때 보이는 것만 채우고, 하나뿐인 건물은 50m 덩어리로 합친다.
import { Builder, rgb, mix, rng, clamp, ss, lerp, noise, clay, disposeTree, nightU, nightBind, NIGHT } from './art/clay.js';
import * as A from './art/props.js';
import * as SOFT from './art/soft.js';
import * as RANCH from './art/ranch.js';
import { createNight, nightProps } from './night.js';
import { sheepAt, COUNT, rollAt, asideAt } from './sheep.js'; import * as MK from './art/market.js';
import { createPerson } from './art/people.js';
import * as CO from './art/coast.js'; import { createTide, createMate } from './tide.js'; import { createRacers } from './racers.js';

const IDS = ['orchard', 'paddy', 'village', 'forest', 'descent', 'goal', 'ranch', 'ridge', 'pass', 'market', 'cafe', 'coast'];

export function createWorld(THREE, scene, course, { low = false } = {}) {
  const TONE = 0.72, PAL = SOFT.PAL;
  const def = course.def, D = low ? 0.55 : 1, FIN = course.finish, R = rng(20261229 + def.length), root = new THREE.Group(); scene.add(root);
  const S0 = -260, S1 = def.length + 380, CHUNK = 50, VIEW = low ? 300 : 400;
  const between = (a, b) => a + R() * (b - a), pick = (a) => a[Math.floor(R() * a.length)];
  const has = (id) => def.sections.some((q) => q.id === id), COAST = has('coast'), SEA = has('cafe') || COAST, LAKE = COAST ? course.base(FIN) - 1.5 : SEA ? course.base(FIN) - 2.6 : has('descent') || has('goal') ? course.base(FIN) - 6 : -1e4; // SEA: 바다. 건너편 산과 섬, 백조 배가 없다

  // ── 길 표: 코스 밖은 곧게 이어 붙인다. sm: 부드러운 평균 높이, lo: 주변 최저 높이
  const N = S1 - S0 + 1, baseT = new Float32Array(N), smT = new Float32Array(N), loT = new Float32Array(N), px = new Float32Array(N), pz = new Float32Array(N), pa = new Float32Array(N), ps = new Float32Array(N);
  { const a = -78, b = def.length + 118, pA = course.pose(a), pB = course.pose(b); for (let i = 0; i < N; i++) { const s = S0 + i, e = s < a ? pA : s > b ? pB : null, p = e || course.pose(s), d = e ? s - (s < a ? a : b) : 0; baseT[i] = p.y; px[i] = p.x + Math.cos(p.ang) * d; pz[i] = p.z + Math.sin(p.ang) * d; pa[i] = p.ang; } }
  const at = (T, i) => T[clamp(i, 0, N - 1)], mean = (src, out, w) => { let v = 0; for (let k = -w; k <= w; k++) v += at(src, k); for (let i = 0; i < N; i++) { out[i] = v / (2 * w + 1); v += at(src, i + w + 1) - at(src, i - w); } };
  const mn = new Float32Array(N); for (let i = 0; i < N; i++) { let v = 1e9; for (let k = -14; k <= 14; k++) v = Math.min(v, at(baseT, i + k)); mn[i] = v; } mean(baseT, smT, 42); mean(mn, loT, 9); mean(pa, ps, 60);
  const tab = (T, s) => { const f = clamp(s - S0, 0, N - 1.001), i = f | 0; return T[i] + (T[i + 1] - T[i]) * (f - i); };

  const SEC = def.sections.map((q, i) => ({ id: q.id, a: i ? q.s - (q.id === 'descent' ? 18 : 0) : S0, b: i + 1 < def.sections.length ? def.sections[i + 1].s : S1, first: !i, last: i + 1 === def.sections.length })), W = Object.fromEntries(IDS.map((k) => [k, 0]));
  function weights(s) { for (const k of IDS) W[k] = 0; for (const q of SEC) W[q.id] += (q.first ? 1 : ss(q.a - 22, q.a + 22, s)) * (q.last ? 1 : 1 - ss(q.b - 22, q.b + 22, s)); return W; }
  const gapOf = (s) => { for (const q of def.gaps) if (s > q[0] && s < q[1]) return q; };
  function rawGround(s, lat) {
    const b = tab(baseT, s), u = Math.abs(lat); if (u <= 2.5) return b - 0.1;
    const w = weights(s), nz = noise(s * 0.03 + 7, lat * 0.035 + 3) - 0.5, nb = noise(s * 0.011, lat * 0.013 + 9) - 0.5; let y;
    if (lat > 0) {
      const steep = 1 + (w.forest + w.descent + w.pass) * 1.1, drop = 0.75 + 0.24 * steep * clamp(u - 6, 0, 22) + 0.05 * steep * Math.max(0, u - 28);
      y = lerp(b - 0.1, tab(loT, s) - drop, ss(2.5, 9.5, u)) + nz * 2.4 * ss(12, 30, u) + (9 * w.orchard + 12 * w.paddy + 10 * w.village + 7 * w.ranch + 34 * w.descent + 30 * w.goal) * ss(60, 175, u) * (1 + nb) + nz * 9 * ss(60, 110, u); y = Math.max(y, COAST ? LAKE + 0.9 + nz * 0.5 : LAKE + 1.6 + nz);
    } else {
      const m = tab(smT, s); y = 0;
      if (w.orchard) y += w.orchard * (m + 0.03 * u + 30 * ss(46, 150, u) * (0.75 + nb) + nz * 6 * ss(18, 60, u));
      if (w.paddy) y += w.paddy * (m - 0.7 + 34 * ss(74, 160, u) * (0.75 + nb) + nz * 7 * ss(66, 100, u));
      if (w.village) y += w.village * (m + 0.05 * Math.max(0, u - 9) + 38 * ss(36, 140, u) * (0.8 + nb) + nz * 7 * ss(34, 70, u));
      if (w.ranch) y += w.ranch * (m + 0.07 * Math.max(0, u - 6) + 30 * ss(34, 135, u) * (0.7 + nb) + nz * 5 * ss(12, 40, u)); // 완만한 풀밭 언덕
      if (w.ridge) y += w.ridge * (m - 0.05 * Math.max(0, u - 9) - 26 * ss(38, 130, u) * (0.8 + nb) + nz * 6 * ss(14, 44, u)); // 양쪽이 낮아지는 산등성이
      if (w.market) y += w.market * (m + 0.04 * Math.max(0, u - 9) + 30 * ss(40, 140, u) * (0.8 + nb) + nz * 6 * ss(34, 70, u));
      if (w.cafe) y += w.cafe * Math.max(LAKE - 4, b - 0.25 - (tab(baseT, s) - LAKE + 1.2) * ss(15, 31 + nb * 8, u) - 3 * ss(34, 60, u)); // 모래밭을 지나 바다로
      if (w.coast) y += w.coast * Math.max(LAKE - 4, b - 0.2 - (tab(baseT, s) - LAKE + 0.9) * ss(4.5, 13 + nb * 5, u) - 3 * ss(18, 40, u)); // 바로 옆이 바다
      if (w.forest) y += w.forest * (m + 0.42 * Math.max(0, u - 6.5) * (0.9 + nb * 0.7) - 0.0009 * u * u + nz * 7 * ss(9, 30, u));
      if (w.pass) y += w.pass * (m + 0.36 * Math.max(0, u - 7) * (0.9 + nb * 0.7) - 0.0008 * u * u + nz * 7 * ss(9, 30, u)); // 산비탈
      if (w.descent) y += w.descent * Math.max(LAKE - 4, b - 0.4 - 0.62 * Math.max(0, u - 5) - 0.004 * Math.max(0, u - 5) ** 2 + nz * 5 * ss(8, 22, u));
      if (w.goal) y += w.goal * Math.max(LAKE - 4, b - 0.2 + nz * 1.2 - 9 * ss(26 + nb * 14, 48 + nb * 14, u));
      y = lerp(b - 0.1, y, ss(2.6, 10, u));
    }
    if (LAKE > -1e3 && s > FIN + 90) y = lerp(y, LAKE - 4, ss(FIN + 95, FIN + 170, s) * ss(2, 12, u + s - FIN - 120)); // 곶의 끝
    return y;
  }
  const bed = (q, lat) => Math.min(rawGround(q[0], lat), rawGround(q[1], lat)) - 3.9 * (1 - ss(24, 54, Math.abs(lat)) * (lat < 0 ? 1 : 0.6)); // 개울 바닥
  const ground = (s, lat) => { const q = gapOf(s), g = rawGround(s, lat); return q ? lerp(Math.min(g, bed(q, lat)), g, ss(46, 58, Math.abs(lat))) : g; };
  const WD = def.wide || 0, WK = (2.5 + WD) / 2.5, widen = (l) => (!WD ? l : Math.abs(l) <= 2.5 ? l * WK : l + Math.sign(l) * WD); // 배틀 코스는 길만 넓히고 길가는 그만큼 바깥으로 민다
  const P = (s, lat, y) => { lat = widen(lat); const a = lerp(tab(pa, s), tab(ps, s), ss(40, 120, Math.abs(lat))); return [tab(px, s) - Math.sin(a) * lat, y, tab(pz, s) + Math.cos(a) * lat]; }; // 먼 곳은 완만한 방향을 써서 땅이 겹치지 않게

  // ── 재질
  const U = { t: { value: 0 }, dim: { value: 0 }, sky: { value: new THREE.Color() }, glint: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(1, 0.3, -1) }, dusk: { value: 0 } };
  if (has('pass')) U.night = nightU(THREE);
  const mat = clay(THREE, { U, wind: true, tint: true, lite: low, wrap: 0.45, rim: 0.3, gloss: low ? 0 : 0.07 }), groundMat = clay(THREE, { U, lite: low, wrap: 0.4, rim: 0.06, lawn: true }), solid = clay(THREE, { U, wrap: 0.25, rim: 0.3, gloss: 0.12 });
  const waterMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  waterMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uT: U.t, uSky: U.sky, uGlint: U.glint, uSun: U.sun, uDusk: U.dusk, uDim: U.dim }); if (U.night) nightBind(sh, U.night);
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = (U.night ? NIGHT : '') + `varying vec3 vWP; uniform float uT, uDim; uniform vec3 uSky, uGlint, uSun; uniform float uDusk;
      float h21(vec2 p){ p = fract(p*vec2(0.1234,0.4562)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      ` + sh.fragmentShader.replace('#include <opaque_fragment>', low ? `
      vec3 vd = normalize(cameraPosition - vWP); float dist = length(cameraPosition - vWP), wfade = 1.0 - smoothstep(25.0, 130.0, dist), e = 1.0 - clamp(vd.y,0.0,1.0);
      float wv = sin(vWP.x*0.55+uT*1.3)*sin(vWP.z*0.8-uT*1.1)*wfade, dr = 0.5 + 0.5*sin(vWP.x*0.031+uT*0.05)*sin(vWP.z*0.05+0.7*sin(vWP.x*0.02));
      float path = max(0.0, dot(normalize(uSun.xz), normalize(-vd.xz))); path *= path; path *= path; path *= path*uDusk;
      outgoingLight = mix(outgoingLight*(0.94+0.06*wv), uSky, clamp(0.06+e*e*0.7,0.0,0.74)) * (0.9+0.22*dr) + uSky*0.05*wv + uGlint*path*(0.25+0.2*dr);
      float ln = sin(vWP.x*1.1+uT*0.6+1.8*sin(vWP.z*0.9+uT*0.4))*sin(vWP.z*1.7-uT*0.5+1.5*sin(vWP.x*0.6)); outgoingLight += vec3(0.3,0.38,0.4)*(1.0-smoothstep(0.03,0.14,abs(ln)))*(1.0-smoothstep(14.0,60.0,dist))*0.55 + uGlint*smoothstep(0.86,1.0,ln)*(0.25+path)*wfade;
      ${U.night ? 'outgoingLight *= night(vWP, 0.0);' : ''} outgoingLight = mix(outgoingLight, outgoingLight*vec3(0.3,0.3,0.55), uDim);
      #include <opaque_fragment>` : `
      vec3 vd = normalize(cameraPosition - vWP); float dist = length(cameraPosition - vWP);
      float wfade = 1.0 - smoothstep(25.0, 130.0, dist); float wv = wfade * (sin(vWP.x*0.55+uT*1.3)*sin(vWP.z*0.8-uT*1.1) + 0.6*sin(vWP.x*0.17-vWP.z*0.23+uT*0.7)); float drift = vn(vWP.xz*vec2(0.012,0.03) + uT*0.02);
      float fr = pow(1.0 - clamp(vd.y,0.0,1.0), 2.2);
      vec2 sp = normalize(uSun.xz), dv = normalize(-vd.xz); float path = pow(max(0.0, dot(sp, dv)), 8.0) * uDusk;
      outgoingLight = mix(outgoingLight*(0.94+0.06*wv), uSky, clamp(0.06+fr*0.7,0.0,0.74)) * (0.88+0.26*drift) + uSky*0.05*wv + uGlint*path*(0.2+0.12*wv+0.3*drift);
      vec2 q1 = vWP.xz*0.42 + vec2(uT*0.22, uT*0.3); float n1 = vn(q1 + 1.4*vn(q1*0.6 - uT*0.12)); float ln = 1.0 - smoothstep(0.012, 0.06, abs(n1-0.5));
      outgoingLight += vec3(0.36,0.44,0.46)*ln*(1.0-smoothstep(18.0,85.0,dist));
      float cs = 0.55 + floor(dist/45.0)*0.55; vec2 gp = vec2(vWP.x, vWP.z*0.55)/cs; vec2 id = floor(gp); vec2 f = fract(gp)-0.5;
      float rnd = h21(id); float tw = pow(max(0.0, sin(uT*(1.2+rnd*2.6)+rnd*40.0)), 6.0); float dia = 1.0 - smoothstep(0.05, 0.3, length(f*vec2(0.6,2.4)));
      outgoingLight += uGlint * dia * tw * step(0.955 - path*0.6, rnd) * (0.7 + path*1.6);
      ${U.night ? 'outgoingLight *= night(vWP, 0.0);' : ''} outgoingLight = mix(outgoingLight, outgoingLight*vec3(0.3,0.3,0.55), uDim);
      #include <opaque_fragment>`);
  };

  // ── 하나뿐인 것들을 담는 덩어리
  const nC = Math.ceil((S1 - S0) / CHUNK), near = [], far = [], land = [], fine = [], rough = [], ci = (s) => clamp(Math.floor((s - S0) / CHUNK), 0, nC - 1);
  for (let i = 0; i < nC; i++) { near.push(new Builder(100 + i)); far.push(new Builder(900 + i)); land.push(new Builder(300 + i)); fine.push(new Builder(500 + i)); rough.push(new Builder(700 + i)); if (low) rough[i].q = 0.3; for (const L of [near, far, fine, rough]) L[i].soft = TONE; }
  let nPut = 0; const into = (s, isFar, fn) => { // 휴대폰에서는 같은 것을 두 가지 세밀함으로 지어 거리에 따라 바꿔 그린다
    const i = ci(s); if (!low) return fn(isFar ? far[i] : near[i]); nPut++; for (const [B, q] of [[fine[i], isFar ? 0.3 : 0.6], [rough[i], 0.3]]) { B.q = q; B.r = rng(nPut * 977); fn(B); } };
  function put(s, lat, fn, { ry = 0, rz = 0, k = 1, up = 0, abs, f } = {}) { // 길 위 좌표(s, lat)에 놓기
    const p = P(s, lat, abs ?? ground(s, lat) + up); into(s, f ?? lat < -46, (b) => b.in(p[0], p[1], p[2], () => fn(b), { ry: -tab(pa, s) + ry, rz, s: k }));
  }
  function put2(s, lat, hi, lo, o) { if (low) return put(s, lat, (b) => { if (b.q > 0.5) { b.q = 0.5; hi(b); } else lo(b); }, { ...o, f: false }); for (const [L, fn] of [[fine, hi], [rough, lo]]) { const keep = near[ci(s)]; near[ci(s)] = L[ci(s)]; put(s, lat, fn, { ...o, f: false }); near[ci(s)] = keep; } } // 가까우면 hi, 멀면 lo를 보여 준다
  // 자리 관리: 먼저 놓은 큰 것 주변에는 나무를 심지 않는다
  const taken = def.npcs.map((q) => [q.s - 1.6, q.s + (q.id === 'br' ? 9 : 1.6), q.id === 'br' ? -6.5 : -4.6, 0]), clearGap = (s, m = 2) => !def.gaps.some((q) => s > q[0] - m && s < q[1] + m);
  for (const o of course.obstacles) if (o.type === 'branch') taken.push([o.s - 2.4, o.s + 2.4, -7.5, -3]); else if (o.roll) taken.push([o.s + 20, o.s + 29, -4.6, -2.8]); else if (o.tide) taken.push([o.s - 3.2, o.s + 3.2, -14, 5]); else if (o.move) taken.push([o.s - 2, o.s + 2, -9.5, -2.8]);
  const free = (s, lat, r = 0.6) => !taken.some((q) => s + r > q[0] && s - r < q[1] && lat + r > q[2] && lat - r < q[3]);
  function site(want, half, l0, l1, a = 6, b = FIN + 60) { // want 근처에서 빈 자리를 찾아 예약
    for (let d = 0; d < 160; d += 3) for (const s of [want + d, want - d]) if (s - half > a && s + half < b && !def.gaps.some((q) => s + half > q[0] - 2 && s - half < q[1] + 2) && !taken.some((q) => s + half > q[0] && s - half < q[1] && l1 > q[2] && l0 < q[3])) { taken.push([s - half, s + half, l0, l1]); return s; }
    return null;
  }
  const place = (want, half, lat, depth, fn, opt) => { const s = site(want, half, lat - depth / 2, lat + depth / 2); if (s !== null) put(s, lat, fn, opt); return s; };

  // ── 되풀이되는 소품
  const kinds = {};
  function kind(name, fn, { cast = true, color = false, range = 36, side = 46 } = {}) { kinds[name] = { fn, cast, color, range, side, tall: side < 46, one: low && (side >= 46 || name === 'persimmon') && !['rice', 'stook', 'wall'].includes(name), list: [] }; } // range, side: 세밀한 모양을 쓰는 앞뒤, 옆 거리
  const M0 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), E0 = new THREE.Euler(0, 0, 0, 'YZX'), V0 = new THREE.Vector3(), Z0 = new THREE.Vector3();
  function add(name, s, lat, { ry = 0, rz = 0, k = 1, ky = 1, up = 0, abs, c, len, at } = {}) { // len: 경사를 따라 기울일 길이, at: 월드 좌표로 직접 지정
    if (len) { const y0 = ground(s - len / 2, lat), y1 = ground(s + len / 2, lat); rz = Math.atan2(y1 - y0, len); abs = (y0 + y1) / 2 + up; }
    const p = at || P(s, lat, abs ?? ground(s, lat) + up); E0.set(0, -tab(pa, s) + ry, rz); M0.compose(V0.set(p[0], p[1], p[2]), Q0.setFromEuler(E0), Z0.set(k, k * ky, k)); kinds[name].list.push({ s, lat, m: M0.toArray(new Float32Array(16)), c: c === undefined ? null : rgb(c) });
  }
  const tint = (a, b) => mix(a, b, R());
  kind('tree', SOFT.tree, { color: true, range: 34, side: 14.5 }); kind('apple', SOFT.apple, { range: 28, side: 15 }); kind('pine', SOFT.pine, { color: true, range: 34, side: 14.5 }); kind('bush', SOFT.bush, { color: true }); kind('tuft', SOFT.tuft, { cast: false, color: true, range: 46 }); kind('flower', SOFT.flower, { cast: false, color: true, range: 34 }); kind('stone', SOFT.stone, { color: true });
  if (has('paddy')) { kind('rice', A.rice, { cast: false, color: true, range: 40 }); kind('stook', A.stook); }
  if (has('village')) { kind('persimmon', A.persimmon, { range: 28 }); kind('wall', A.wallUnit, { range: 26 }); kind('jar', A.jar, { range: 18 }); kind('lamp', A.lamp, { range: 24 }); kind('cabbage', A.cabbage, { range: 20 }); }
  if (has('orchard') || has('paddy') || has('forest') || has('ranch') || has('ridge') || has('pass')) kind('fence', A.fence);
  kind('curb', SOFT.curb, { cast: false, color: true, range: 30 }); kind('clover', SOFT.clover, { cast: false, color: true, range: 30 });
  kind('leafy', SOFT.leafy, { color: true, range: 34 });
  if (has('forest') || has('descent')) kind('maple', SOFT.maple, { color: true, range: 34, side: 14.5 });
  if (has('market')) { kind('jar', A.jar, { range: 18 }); kind('bulbs', MK.bulbs, { cast: false, range: 30 }); kind('persimmon', A.persimmon, { range: 28 }); }
  if (has('ranch')) { kind('ewe', RANCH.ewe, { range: 30 }); kind('ewe2', RANCH.sheep, { range: 30 }); kind('stook', A.stook); }
  if (has('ridge')) for (const d of [1, -1]) { kind('pin' + d, (b, far) => { b.path([[0, -0.1, 0], [0, 1.25, 0]], 0.04, far ? 5 : 8, 0xffffff); }, { cast: false, range: 30 }); }
  if (LAKE > -1e3 || has('paddy') || has('ridge')) kind('reed', A.reed, { cast: false }); if (has('descent')) kind('rail', A.rail);

  // ── 땅: 한 장의 매끈한 면. 끊긴 길에서만 나눈다
  const LAT = low ? [-190, -150, -118, -92, -72, -56, -43, -32, -24, -17, -12, -8.4, -6, -4.2, -3.1, -2.2, 2.2, 3.1, 4.6, 7, 10.4, 15, 22, 34, 54, 84, 130, 200] : [-190, -168, -148, -130, -114, -100, -87, -75, -64, -54, -45, -37, -30, -24.5, -20, -16, -12.6, -9.8, -7.4, -5.6, -4.2, -3.1, -2.2, 2.2, 3.1, 4.4, 6, 8, 10.4, 13.4, 17, 21.5, 27, 35, 46, 60, 78, 100, 126, 158, 200];
  const cc = [0, 0, 0], addc = (q, k) => { cc[0] += q[0] * k; cc[1] += q[1] * k; cc[2] += q[2] * k; };
  function groundColor(s, lat, y, steep) {
    const w = weights(s), n = ss(0.25, 0.75, noise(s * 0.05, lat * 0.06) * 0.6 + noise(s * 0.19 + 5, lat * 0.2) * 0.4), u = Math.abs(lat); cc[0] = cc[1] = cc[2] = 0;
    for (const k of IDS) if (w[k]) addc(k === 'village' ? mix(SOFT.groundTint('village', n), SOFT.groundTint('villageGrass', n), lat < 0 ? ss(24, 40, u) : ss(5, 13, u)) : k === 'market' ? mix(SOFT.groundTint(k, n), SOFT.groundTint('cafe', n), lat < 0 ? ss(20, 34, u) : ss(4, 11, u)) : SOFT.groundTint(k, n), w[k]);
    let r = [cc[0], cc[1], cc[2]]; r = mix(r, 0xfff0cc, (COAST && lat > 0 ? 0.3 : 0.85) * (1 - ss(LAKE + 0.8, LAKE + 2.6, y))); return r;
  }
  function sheet(rows, isGap, q) {
    const nl = LAT.length, nr = rows.length, X = new Float32Array(nr * nl * 3), Nm = new Float32Array(nr * nl * 3);
    for (let i = 0; i < nr; i++) for (let j = 0; j < nl; j++) { const s = clamp(rows[i], q ? q[0] + 0.01 : -1e9, q ? q[1] - 0.01 : 1e9), p = P(s, LAT[j], isGap ? ground(s, LAT[j]) : rawGround(s, LAT[j])); X.set(p, (i * nl + j) * 3); }
    for (let i = 0; i < nr; i++) for (let j = 0; j < nl; j++) { const a = (Math.max(0, i - 1) * nl + j) * 3, b = (Math.min(nr - 1, i + 1) * nl + j) * 3, c = (i * nl + Math.max(0, j - 1)) * 3, d = (i * nl + Math.min(nl - 1, j + 1)) * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[d] - X[c], vy = X[d + 1] - X[c + 1], vz = X[d + 2] - X[c + 2], x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux, l = Math.sqrt(x * x + y * y + z * z) || 1; Nm.set([x / l, y / l, z / l], (i * nl + j) * 3); }
    let cur = -1, prev = -1;
    for (let i = 0; i < nr; i++) {
      const k = ci(Math.min(rows[i], S1 - 1)), emit = (B) => { const o = B.n; for (let j = 0; j < nl; j++) { const e = (i * nl + j) * 3, ny = Nm[e + 1], g = groundColor(rows[i], LAT[j], X[e + 1], Math.sqrt(1 - ny * ny) / Math.max(0.1, ny)), depth = isGap ? 1 - ss(34, 56, Math.abs(LAT[j])) : 0; B.v(X[e], X[e + 1], X[e + 2], Nm[e], ny, Nm[e + 2], depth ? mix(g, 0xd8bca0, depth * 0.8) : g, depth ? 0 : 1 - weights(rows[i]).village * (1 - ss(6, 14, Math.abs(LAT[j])))); } return o; };
      const link = (B, a, b) => { for (let j = 0; j < nl - 1; j++) { B.f(a + j, a + j + 1, b + j + 1); B.f(a + j, b + j + 1, b + j); } };
      if (i === 0) { prev = emit(land[k]); cur = k; continue; }
      const n1 = emit(land[cur]); link(land[cur], prev, n1); prev = n1; if (k !== cur && i < nr - 1) { cur = k; prev = emit(land[k]); }
    }
  }
  const G = def.gaps.slice().sort((a, b) => a[0] - b[0]);
  { let a = S0; const span = (a, b, isGap, q) => { const rows = [a]; let s = a; while (true) { const st = isGap ? 1.7 : s < -70 || s > FIN + 110 ? 6 : low ? 4 : 2.5; s += st; if (s > b - st * 0.4) break; rows.push(s); } rows.push(b); sheet(rows, isGap, q); }; for (const q of G) { span(a, q[0], false); span(q[0], q[1], true, q); a = q[1]; } span(a, S1, false); }
  // 개울 둑: 풀이 도톰하게 덮인 흙벽
  const banks = LAT.filter((l) => Math.abs(l) < 62);
  for (const q of G) for (const e of [0, 1]) { const s = q[e], sg = e ? -1 : 1, B = land[ci(s)], an = tab(pa, s), K = 7, v0 = B.n; B.grid(banks.length - 1, K, (i, j) => { const l = banks[i], t = j / K, top = rawGround(s, l), bot = Math.min(top, ground(q[e] + sg * 0.02, l)) - 0.1, d = top - bot, nr = ss(2.2, 5.5, Math.abs(l)), out = [0, 0.16, 0.3, 0.26, 0.4, 0.75, 1.15, 1.5][j] * Math.min(1, d * 0.4) * (0.35 + 0.65 * nr) + (noise(l * 0.5 + s, j * 0.8) - 0.5) * 0.5 * nr * Math.min(1, j / 2) * Math.min(1, d), p = P(s, l, top - d * [0, 0.015, 0.07, 0.17, 0.36, 0.6, 0.82, 1][j]); return [p[0] + Math.cos(an) * sg * out, p[1], p[2] + Math.sin(an) * sg * out]; }, (i, j) => (j < 2 ? groundColor(s, banks[i], rawGround(s, banks[i]), 0) : j === 2 ? 0x8fdc80 : [0, 0, 0, 0xfff0d4, 0xffe0b8, 0xffeccc, 0xf8d4b0, 0xffe4c4][j]), { flip: !!e }); for (let i = v0; i < B.n; i++) { const o = i * 3, y = B.nor[o + 1] + 0.9, x = B.nor[o] * 0.45, z = B.nor[o + 2] * 0.45, l = Math.hypot(x, y, z); B.nor.set([x / l, y / l, z / l], o); } } // 흙벽이 그늘에 묻히지 않게 빛을 위에서 받는다

  for (const q of G) for (const e of [0, 1]) for (let l = -40; l < 24; l += between(1.5, 2.6) / D) if (Math.abs(l) > 4.5 && R() < 0.7) add(R() < 0.6 ? 'bush' : 'tuft', q[e] + (e ? 0.7 : -0.7), l, { k: between(0.55, 0.9), c: pick(PAL.bush), ry: R() * 6 }); // 벽 위의 풀숲

  // ── 길
  {
    const edge = [[2.5, -0.13], [2.36, -0.05], [2.355, -0.045], [2.2, -0.012], [2.195, -0.011], [2.05, 0], [2.045, 0], [1.9, 0.006], [1.895, 0.006]], cols = [...edge.map(([l, y]) => [-l, y]), [0, 0.02], ...edge.slice().reverse()], BAND = [0xfff0cc, 0xffb8d0, 0xffe48c]; // 길 테두리: 크림, 분홍, 노랑, 그리고 왼쪽은 하늘색 오른쪽은 민트
    let a = S0; const road = (a, b) => { for (let c = ci(a); c <= ci(b - 0.01); c++) { const u = Math.max(a, S0 + c * CHUNK), v = Math.min(b, S0 + (c + 1) * CHUNK), n = Math.max(1, Math.round((v - u) / (low ? 2 : 1))); if (v - u < 0.02) continue; const B = land[c]; B.grid(cols.length - 1, n, (i, j) => { const s = lerp(u, v, j / n); return P(s, cols[i][0], tab(baseT, s) + 0.012 + cols[i][1]); }, (i, j) => { const s = lerp(u, v, j / n), w = weights(s); const e = Math.min(i, 18 - i) >> 1; if (e < 3) return BAND[e]; if (i === 6 || i === 7) return 0x8fd8ff; if (i === 11 || i === 12) return 0xa8ecc0; let r = mix(i === 9 ? 0xc9c6e2 : 0xb9b7d8, 0xf0dcc4, w.village); r = mix(r, 0xbcb4d0, w.forest); return r; }); } };
    for (const q of G) { road(a, q[0]); a = q[1]; } road(a, S1 - 1);
    for (let s = -60; s < FIN + 90; s += 6) if (clearGap(s + 1.5, 2) && !def.ramps.some((r) => s + 3 > r.s && s < r.s + r.len) && (WD || weights(s).village < 0.5)) for (const L of WD ? [-1.875, -0.625, 0.625, 1.875] : [0]) land[ci(s)].grid(low ? 1 : 4, low ? 2 : 6, (i, j) => { const t = j / (low ? 2 : 6), u = (i / (low ? 1 : 4) - 0.5) * 2, k = low || j % 6 ? 1 : 0.6, q = s + t * 2.8; return P(q, L / WK + u * (WD ? 0.03 : 0.075) * k, tab(baseT, q) + 0.04); }, 0xfff6dc);
    for (const q of G) for (const e of [0, 1]) { const sg = e ? 1 : -1; put(q[e], 0, (b) => { // 끊긴 길의 둥근 단면, 경고 줄무늬, 말뚝
      b.rbox(sg * 0.42, -0.33, 0, 0.9, 0.66, 4.7, 0.13, 0xb8aea0, 0xe6ddcc, 2); b.rbox(sg * 0.75, -1.1, 0, 1.1, 1.1, 4.2, 0.2, 0x8d8174, 0xb4a898, 2); b.rbox(sg * 0.95, -2.6, 0, 1.1, 2.4, 3.7, 0.3, 0x7d7268, 0x9c9084, 2); for (let k = 0; k < 9; k++) b.rbox(sg * -0.035, -0.3, -2 + k * 0.5, 0.05, 0.36, 0.47, 0.02, k & 1 ? 0x3a363f : 0xffc62e, k & 1 ? 0x4a4650 : 0xffda5a); b.path([[sg * 0.32, 0.012, -1.95], [sg * 0.32, 0.03, 0], [sg * 0.32, 0.012, 1.95]], [[0.012, 0.2], [0.012, 0.2], [0.012, 0.2]], 6, 0xffd23e, { up: [1, 0, 0] });
      for (const z of [-2.35, 2.35]) b.path([[sg * 0.35, -0.3, z], [sg * 0.35, 0.28, z], [sg * 0.35, 0.285, z], [sg * 0.35, 0.44, z], [sg * 0.35, 0.445, z], [sg * 0.35, 0.58, z]], 0.1, 14, [0xffffff, 0xffffff, 0xf0523d, 0xf0523d, 0xffffff, 0xffffff]); }, { abs: course.base(q[e]), f: false }); }
    for (const r of def.ramps) { // 나무 점프대
      const n = 13, Y = (s) => course.base(s) + r.h * Math.pow(clamp((s - r.s) / r.len), 1.5);
      for (let i = 0; i < n; i++) { const a2 = r.s + r.len * i / n, b2 = r.s + r.len * (i + 0.95) / n, m = (a2 + b2) / 2, sl = Math.atan2(Y(b2) - Y(a2), b2 - a2), w = (b2 - a2) / Math.cos(sl); put(m, 0, (b) => { b.rbox(0, -0.03, 0, w, 0.12, 3.2 * WK + WK - 1, 0.045, 0xb87a3c, i & 1 ? 0xecb46c : 0xdca258); for (const z of [-1.8 * WK - (WK - 1) * 0.4, 1.8 * WK + (WK - 1) * 0.4]) b.rbox(0, -0.025, z, w, 0.14, 0.4, 0.05, i >> 1 & 1 ? 0xe6dccb : 0xd43c2c, i >> 1 & 1 ? 0xfffaf0 : 0xff6a54); if (i > 1) for (const z of [-1.7 * WK, 1.7 * WK]) { const h = Y(m) - course.base(m); b.path([[0, -0.08, z], [0, -h - 0.2, z]], 0.06, 7, 0x9a6638, { cap: false }); } if (i === 5 || i === 8 || i === 11) for (const s of [-1, 1]) b.path([[-0.25, 0.03, s * 0.75], [0.05, 0.03, s * 0.38], [0.3, 0.03, 0]], [[0.02, 0.1], [0.02, 0.1], [0.02, 0.1]], 8, 0xffffff, { up: [0, 0, 1] }); }, { abs: Y(m), rz: sl, f: false }); }
      for (const z of [-2.15, 2.15]) put(r.s + r.len * 0.97, z, (b) => { b.path([[0, 0, 0], [0, r.h + 0.5, 0]], 0.085, 12, A.wood); b.sph(0, r.h + 0.66, 0, 0.16, 0.16, 0.16, 0xffe07a, 0xf0a82a, { d: 2 }); }, { abs: course.base(r.s + r.len) - 0.1, f: false });
    }
  }

  // ── 물
  const water = new Builder(55), Ls = LAT.filter((l) => l > -60 && l < 50);
  for (const q of G) {
    water.grid(4, Ls.length - 1, (i, j) => P(lerp(q[0] - 0.3, q[1] + 0.3, i / 4), Ls[j], bed(q, Ls[j]) + 0.75 - ss(46, 58, Math.abs(Ls[j])) * 1.5), (i) => mix(0xa8ecf4, 0x74cdf0, Math.sin(i / 4 * Math.PI)), { flip: true });
    for (let i = 0; i < 20 * D + 8; i++) { const lat = between(-34, 15), e = i % 3 ? (R() < 0.5 ? 0 : 1) : -1, s = e < 0 ? between(q[0] + 0.6, q[1] - 0.6) : q[e] + (e ? -1 : 1) * between(0.7, 1.4); add('stone', s, lat, { k: between(0.5, 1.3), ky: 0.85, abs: bed(q, lat) + 0.55, ry: R() * 6, c: tint(0xffffff, 0xd8dce4) }); }
  }
  let axis = null;
  if (LAKE > -1e3) { // 호수: 결승 지점 높이에 맞춘 넓은 수면과 건너편의 둥근 산
    const mid = has('descent') ? (SEC.find((q) => q.id === 'descent').a + FIN) / 2 : FIN; axis = P(Math.max(0, mid), 0, LAKE); const n = low ? 24 : 44, z = 58 * 44 / n; water.grid(n, n, (i, j) => [axis[0] + (i - n / 2) * z, LAKE, axis[2] + (j - n / 2) * z], (i, j) => mix(0x6cc0ee, 0x88d4f4, noise(i * 0.6, j * 0.6)), { flip: true });
    const from = has('descent') ? 0 : FIN - 300;
    if (!SEA) for (let i = 0; i < 26; i++) { const s = lerp(from - 150, S1 + 60, i / 25), l = -between(250, 330) - (i % 3) * 70, r = between(48, 88), p = P(clamp(s, S0, S1), l, LAKE - 5), h = r * between(0.42, 0.72); into(clamp(s, S0, S1), true, (B) => B.sph(p[0] + (s - clamp(s, S0, S1)), p[1], p[2], r * 1.25, h, r * 0.8, i & 1 ? 0x8fc060 : 0xb8c45e, 0x4d8258, { d: 3, lump: 0.17, seed: i * 3.1 })); if (i % 3 !== 2) for (let k = 0; k < 16; k++) { const u = between(-0.8, 0.8), v = between(-0.1, 0.75), q = 1 - u * u - v * v; if (q > 0.05) kinds[k % 3 ? 'maple' : 'pine'] && add(k % 3 ? 'maple' : 'pine', clamp(s, S0, S1), l, { k: between(1.6, 2.6), at: [p[0] + s - clamp(s, S0, S1) + u * r * 1.25, LAKE - 6.5 + h * 0.93 * Math.sqrt(q), p[2] + v * r * 0.8], c: tint(0xffffff, 0xd8e8b0) }); } }
    if (!SEA) for (let i = 0; i < 5; i++) { const s = lerp(has('descent') ? 200 : FIN - 200, FIN + 40, i / 4), l = -between(120, 175), r = between(7, 13); put(s, l, (b) => { b.sph(0, 0, 0, r * 1.6, r * 0.55, r, 0xb4d468, 0x5d8f50, { d: 3, lump: 0.15, seed: i }); b.sph(0, -0.2, 0, r * 1.75, 0.9, r * 1.15, 0xf4dfae, 0xd9bd84, { d: 3, lump: 0.1, seed: i }); }, { abs: LAKE, f: true }); for (let k = 0; k < 7; k++) { const u = between(-0.9, 0.9), v = between(-0.6, 0.6); add(k & 1 ? 'pine' : 'maple', s + u * r, l + v * r, { k: between(0.9, 1.4), abs: LAKE + r * 0.55 * Math.sqrt(Math.max(0.05, 1 - (u / 1.6) ** 2 - v * v)) - 0.5, c: 0xffffff }); } }
  }

  // ── 구역별 풍경
  const chimneys = [], flat = (s, l) => clearGap(s, 2) && free(s, l);
  const scatter = (a, b, step, l0, l1, fn, r = 0.8) => { for (let s = a; s < b; s += step * between(0.6, 1.4) / D) { const l = between(l0, l1); if (clearGap(s, 1.5) && free(s, l, r)) fn(s, l); } };
  const greens = () => pick(PAL.tree), COS = PAL.flower, CLOVER = [0x86d97e, 0x93e080, 0x7fd48a], DRY = [0xb4dc80, 0xc4e08a, 0xa6d884];
  function grass(a, b, tufts = PAL.tuft, fl = COS, dens = 1, leaf = CLOVER) {
    for (let s = a; s < b; s += 4 * between(0.7, 1.3) / dens) for (const sd of [-1, 1]) { const l = sd < 0 ? between(-5, -3.9) : between(4.2, 8.5), q = pick(fl); for (let i = 0, n = 2 + R() * 3; i < n * D; i++) { const u = s + between(-0.9, 0.9), v = l + between(-0.6, 0.6); if (flat(u, v)) add('flower', u, v, { k: between(0.9, 1.35), ry: between(-0.4, 0.4), c: q }); } }
    scatter(a, b, 2.1 / dens, -8, -3.5, (s, l) => add('tuft', s, l, { k: between(0.9, 1.3), c: pick(tufts), ry: between(-0.5, 0.5) }), 0.1); scatter(a, b, 1 / dens, 3.5, 10, (s, l) => add('tuft', s, l, { k: between(1, 1.6), c: pick(tufts), ry: between(-0.5, 0.5) }), 0.1);
    scatter(a, b, 5.5 / dens, 4.6, 7.5, (s, l) => { add('leafy', s, l, { k: between(0.7, 1.05), c: pick(PAL.leafy), ry: between(-0.4, 0.4) }); if (R() < 0.6) add('stone', s + 1.1, l + 0.3, { k: between(0.5, 0.9), c: pick(PAL.stone) }); }); verge(a, b, fl, leaf);
  }
  function verge(a, b, fl, leaf) { // 길가의 경계석과 앞쪽 땅의 토끼풀, 꽃무리
    for (let s = a, i = 0; s < b; s += 1.12, i++) if (clearGap(s, 0.9)) for (const l of [-2.54, 2.54]) add('curb', s, l, { abs: tab(baseT, s) - 0.02, rz: Math.atan((tab(baseT, s + 0.5) - tab(baseT, s - 0.5))), c: i & 1 ? 0xfff8ee : 0xf8efe8 });
    scatter(a, b, low ? 1 : 1.5, 3.7, low ? 7.5 : 10.5, (s, l) => (weights(s).village > 0.5 && R() < 0.7 ? 0 : add('clover', s, l, { k: between(0.8, 1.5), ry: R() * 6, c: pick(leaf) })), 0.4); // 마을 마당에는 드문드문
    scatter(a, b, 4.5, 3.6, 5.2, (s, l) => { const q = pick(fl); for (let i = 0; i < 4 * D + 1; i++) add('flower', s + between(-0.8, 0.8), l + between(-0.35, 0.35), { k: between(0.75, 1.1), ry: between(-0.4, 0.4), c: q }); }, 0.6);
  }
  function hills(a, b, step, l0, l1, list) { scatter(a, b, step, l0, l1, (s, l) => add(...list(s, l)), 1); }

  const woods = (a, b, step, l0, l1, mixT, name = 'tree', C = PAL.tree) => hills(a, b, step, l0, l1, (s, l) => R() < mixT ? [name, s, l, { k: between(1.7, 2.8), ry: R() * 6, c: pick(C) }] : ['pine', s, l, { k: between(1.7, 2.5), c: pick(PAL.pine) }]); // 먼 언덕의 숲
  function orchard(a, b) {
    const L = b - a, f = (t) => a + L * t; grass(a, b);
    for (const [t, half, lat, dep, fn, o] of [[0.07, 4, -9.5, 7, A.giantApple], [0.2, 3.5, -8.6, 5, A.hut], [0.33, 4, -7.3, 3.4, (x) => A.truck(x, true)], [0.47, 5.5, -16, 12, (x) => A.hanok(x, 7.6, 4)], [0.6, 3.5, -8.6, 5, A.hut, { ry: 0.2 }], [0.74, 4, -7.3, 3.4, (x) => A.truck(x, true), { ry: Math.PI }], [0.88, 5.5, -17, 12, A.choga]]) { const s = place(f(t), half, lat, dep, fn, o); if (s !== null && lat < -12) chimneys.push([s + 2, lat - 1, 4.2]); }
    for (const [l, st, k] of [[-10.5, 8.5, 1.25], [-19, 9.5, 1.45], [-30, 11, 1.7]]) for (let s = a + between(0, 5); s < b; s += st * between(0.85, 1.2)) if (clearGap(s, 3) && free(s, l, 2)) add('apple', s, l + between(-1.2, 1.2), { k: k * between(0.9, 1.1), ry: between(-0.5, 0.5) });
    woods(a, b, 5.5, -125, -46, 0.7); hills(a, b, 13, 15, 42, (s, l) => ['tree', s, l, { k: between(0.9, 1.3), ry: R() * 6, c: greens() }]);
    scatter(a, b, 7, -7.6, -5.2, (s, l) => add('bush', s, l, { k: between(0.8, 1.35), c: pick(PAL.bush), ry: between(-0.4, 0.4) })); scatter(a, b, 11, -6.5, -4.4, (s, l) => add('stone', s, l, { k: between(0.6, 1.2), c: pick(PAL.stone), ry: R() * 6 }));
  }
  function paddy(a, b) {
    const L = b - a, f = (t) => a + L * t; grass(a, b, PAL.tuftWarm, COS, 0.8);
    place(f(0.24), 7.5, -17, 13, A.mill, { ry: 0.08 }); const pond = [f(0.5), f(0.86)].map((t) => site(t, 17, -46, -9)).filter((s) => s !== null); place(f(0.68), 5, -13, 9, A.hut); place(f(0.38), 3.2, -6.6, 2.8, (x) => A.truck(x, false)); place(f(0.95), 5.5, -16, 12, A.choga);
    for (const s of pond) { // 저수지: 둥근 둑과 갈대, 백로가 앉는 물
      const y = ground(s, -26) + 0.35, c = P(s, -27, y), an = -tab(pa, s); water.in(c[0], c[1], c[2], () => water.grid(36, 6, (i, j) => { const q = i / 36 * Math.PI * 2, r = j / 6; return [Math.cos(q) * 15.2 * r, 0, Math.sin(q) * 14.2 * r]; }, (i, j) => mix(0x74cdf0, 0xb0eef4, (j / 6) ** 3), { wrap: true }), { ry: an });
      put(s, -27, (B) => { B.path(A.loop(44, (q) => [Math.cos(q) * 16, 0.1, Math.sin(q) * 15]), [...Array(45)].map((_, i) => [0.95, 1.3 + 0.2 * Math.sin(i * 1.7)]), 12, 0xa8e488, { closed: true, up: [0, 1, 0] }); B.rbox(-3, 0.55, 14.2, 1.4, 1.5, 1.2, 0.14, 0xa8a098, 0xe4dccf); B.path([[-3, 1.2, 14.2], [-3, 2.1, 14.2]], 0.05, 8, 0x3f86d8); B.path(A.loop(16, (q) => [-3 + Math.cos(q) * 0.3, 2.1, 14.2 + Math.sin(q) * 0.3]), 0.04, 7, 0x3f86d8, { closed: true, up: [0, 1, 0] }); }, { up: 0.1, f: false });
      for (let i = 0; i < 46 * D; i++) { const q = R() * 6.28, r = between(0.84, 0.94); add('reed', s + Math.cos(q) * 15.4 * r, -27 + Math.sin(q) * 14.4 * r, { abs: y - 0.1, k: between(0.7, 1.05), ry: R() * 6 }); }
      put(s + 4, -20, (B) => { for (let i = 0; i < 9; i++) B.in((i % 3) * 1.5 - 1, 0.03, i * 0.7 - 3 + (i % 2), () => B.sph(0, 0, 0, 0.5, 0.04, 0.46, 0x9fd45a, 0x4f9444, { d: 2 })); for (const [x, z] of [[0, 0], [2, 1.6]]) B.sph(x, 0.16, z, 0.2, 0.17, 0.2, 0xffc4dc, 0xf07aa8, { d: 1 }); }, { abs: y, f: false });
    }
    for (const row of [[-7.4, -21, 1], [-23, -39, 2], [-41, -57, 3], [-59, -74, 4]]) for (let s = a + row[2] * 5, n = row[2]; s < b - 6; n++) { // 논: 도톰한 황금 방석
      let w = between(21, 30), g = G.find((q) => q[0] > s - 2 && q[0] < s + w + 2); if (g) w = g[0] - s - 2.5; const e = s + w; if (w > 6 && !taken.some((q) => e + 0.5 > q[0] && s - 0.5 < q[1] && row[0] > q[2] && row[1] < q[3])) {
        const [l0, l1] = row, cut = n % 5 === 2, nu = Math.round(w / (low ? 2.4 : 1.1)), nv = low ? 7 : 13, near1 = row[2] === 1, top = near1 ? 0.34 : 0.7, y0 = Math.min(ground(s, l0), ground(e, l1), ground((s + e) / 2, l0)), B = land[ci((s + e) / 2)], kk = (t) => 1 - (Math.abs(t * 2 - 1)) ** 14;
        B.grid(nu, nv, (i, j) => { const u = i / nu, v = j / nv, h = Math.min(kk(u), kk(v)), x = lerp(s, e, u), l = lerp(l0, l1, v); return P(x, l, Math.max(y0, ground(x, l)) + (cut ? 0.1 : top) * h ** 0.4 + (h > 0.5 && !cut ? (noise(x * 0.4, l * 0.4) - 0.5) * 0.16 : 0) - 0.05); }, (i, j) => { const h = Math.min(kk(i / nu), kk(j / nv)), q = noise(i * 0.35 + s, j * 0.5); return cut ? mix(0xf2dcae, 0xf8e8c4, q) : mix(0xc8e48c, mix(0xffdc84, 0xffeca4, q), ss(0.1, 0.8, h)); }, {});
        if (cut) for (let k = 0; k < w / 3.4; k++) for (const l of [lerp(l0, l1, 0.25), lerp(l0, l1, 0.7)]) add('stook', s + 1.8 + k * 3.4, l, { up: 0.1, k: between(0.9, 1.15), ry: R() * 6 });
        else { const rows = near1 ? [0.5, 1.15, 1.9, 2.8, 3.9, 5.2, 6.8, 8.6] : [0.5, 2.2, 5]; rows.forEach((d, r) => { for (let x = s + 0.7; x < e - 0.6; x += (near1 ? 0.62 + r * 0.1 : 1.5) / D) add('rice', x + between(-0.15, 0.15), l0 - d + between(-0.15, 0.15), { up: near1 ? 0.12 : 0.4, k: between(1.0, 1.35), ry: R() * 6, c: 0xffffff }); }); if (near1 && n % 2 === 0) put((s + e) / 2, l0 - 3, A.scarecrow, { up: 0.1, ry: between(-1.9, -1.2) + Math.PI / 2 * 0 + 1.5 }); }
      } s = (g ? g[1] + 2 : e) + 1.9;
    }
    let prev = null; for (let s = a + 14; s < b; s += 44) { let q = s; while (!clearGap(q, 3) || !free(q, -22.2, 1)) q += 2; put(q, -22.2, A.pole, { f: false }); const w = [-0.8, 0, 0.8].map((z) => P(q, -22.2 + z, ground(q, -22.2) + 7.05)); if (prev && q - s < 40) w.forEach((e, i) => { const p = prev[i]; into(s - 20, false, (B) => B.path(Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [lerp(p[0], e[0], t), lerp(p[1], e[1], t) - 4.4 * t * (1 - t), lerp(p[2], e[2], t)]; }), 0.018, 4, 0x5a5460, { cap: false })); }); prev = w; }
    woods(a, b, 5, -140, -80, 0.6); hills(a, b, 13, 13, 40, (s, l) => ['tree', s, l, { k: between(0.9, 1.3), ry: R() * 6, c: greens() }]);
  }
  function village(a, b) {
    const L = b - a, f = (t) => a + L * t; grass(a, b, PAL.tuftWarm, [0xffd45c, 0xffb48c, 0xff9ccc, 0xffffff], 0.7, DRY);
    for (const t of [0.3, 0.78]) { const s = site(f(t), 7.5, -16, -4.4); if (s !== null) { put(s, -10.5, A.zelkova); put(s + 3.9, -6.6, A.pyeongsang, { ry: 0.15 }); put(s - 4.4, -6.8, A.pyeongsang, { ry: -0.2 }); } }
    for (const t of [0.48, 0.93]) { const s = site(f(t), 11.5, -14, -4.2); if (s !== null) { const C = [0xf0604c, 0x4a94e4, 0xffb02e, 0x5cb85a, 0xc470c8]; for (let i = 0; i < 5; i++) put(s - 8.8 + i * 4.4, -6.4, (x) => A.stall(x, C[i], i), { ry: between(-0.08, 0.08) }); for (let i = 0; i < 4; i++) put(s - 7 + i * 4.8, -11, (x) => A.stall(x, C[(i + 2) % 5], i + 1, true)); } }
    const houses = []; for (let s = a + 6; s < b; s += 13.5) for (const l of [-14.2, -26.5, -38.5]) { const x = s + (l === -26.5 ? 6 : 0) + between(-1, 1); if (clearGap(x, 7.2) && !taken.some((q) => x + 5.4 > q[0] && x - 5.4 < q[1] && l + 3.6 > q[2] && l - 3 < q[3])) houses.push([x, l]); }
    houses.forEach(([s, l], i) => { const th = i % 6 === 3, W = between(6.8, 8.4), ry = between(-0.1, 0.1); if (l > -20) put2(s, l, (x) => (th ? A.choga(x) : A.hanok(x, W, 4)), (x) => (th ? A.chogaFar(x) : A.hanokFar(x, W, 4)), { ry }); else put(s, l, (x) => (th ? A.chogaFar(x) : A.hanokFar(x, W, 4, l < -30)), { ry, up: l < -30 ? 0.2 : 0, k: th ? 1.05 : 1, f: true }); taken.push([s - 5, s + 5, l - 3, l + 3.4]); if (i % 5 === 1) chimneys.push([s + 2.4, l - 1, 4.7]); });
    for (let s = a; s < b; s += 2) if (clearGap(s, 1.8) && free(s, -6.2, 0.9) && Math.floor((s - a) / 11) % 4 !== 3) add('wall', s, -6.2, { len: 2 }); for (let s = a + 5; s < b; s += 13) if (flat(s, -3.4)) add('lamp', s, -3.4);
    scatter(a, b, 9, -10.2, -8.2, (s, l) => { for (let i = 0; i < 5; i++) add('jar', s + (i % 3) * 0.85, l + Math.floor(i / 3) * 0.8, { k: between(0.75, 1.1), ry: R() * 6 }); }, 1.6); scatter(a, b, 15, -11, -8.6, (s, l) => add('persimmon', s, l, { k: between(1, 1.3), ry: R() * 6 }), 1.6);
    scatter(a, b, 30, -19.5, -18.6, (s, l) => { for (let i = 0; i < 24; i++) add('cabbage', s + (i % 8) * 0.8, l - Math.floor(i / 8) * 0.8, { k: 1.1, ry: R() * 6 }); }, 4); scatter(a, b, 10, -34, -20, (s, l) => add(R() < 0.5 ? 'persimmon' : 'tree', s, l, { k: between(1, 1.4), ry: R() * 6, c: greens() }), 2);
    woods(a, b, 6, -130, -46, 0.55); hills(a, b, 12, 13, 40, (s, l) => ['tree', s, l, { k: between(0.9, 1.3), ry: R() * 6, c: greens() }]);
  }
  function waterfall(s) { // 골짜기 폭포: 둥근 바위 사이로 흘러 못에 떨어진다
    const y0 = Math.max(ground(s, -14.6), (ground(s, -11.6) + ground(s, -17)) / 2) + 0.1, y1 = Math.max(y0 + 9, ground(s, -22) + 4); put(s, -17, (b) => { const H = y1 - y0; for (let i = 0; i < 16; i++) { const e = i & 1 ? 1 : -1, t = Math.floor(i / 2) / 7; b.pebble(e * (3.1 - t * 0.7 + b.r() * 0.6), t * H * 0.95, -1.6 - t * 1.2 + b.r(), 1.9 - t * 0.5, 1.5, 1.6, 0xd4ccc4, 0x7d7488, 2); } b.pebble(0, H * 0.42, -4.4, 3.4, H * 0.62, 2.6, 0xb8b0ac, 0x6f6880, 3); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) b.sph(e * (2.6 + i * 0.7), H * (0.9 - i * 0.16), -1.4, 1.0, 0.42, 0.9, 0xb0d46a, 0x5f9048, { d: 2, lump: 0.1, seed: i }); }, { abs: y0 - 0.2, f: false });
    const o = P(s, -17, y0), an = -tab(pa, s), H = y1 - y0; water.in(o[0], o[1], o[2], () => { water.grid(10, 14, (i, j) => { const t = j / 14, u = (i / 10 - 0.5) * 2; return [u * (1.25 + t * 0.35), H * (1 - t), -1.7 + 2.3 * Math.sqrt(t) + 0.16 * Math.cos(i * 1.9) - u * u * 0.3]; }, (i, j) => mix(0xf4fdff, 0x9fdcf0, (i & 1) * 0.6 + (j < 2 ? 0.3 : 0)), { flip: true }); water.grid(30, 4, (i, j) => { const q = i / 30 * 6.283, r = j / 4; return [Math.cos(q) * 4.2 * r, 0.35, 2.4 + Math.sin(q) * 3.0 * r]; }, (i, j) => mix(0xe8fafc, 0x8cdcf0, j / 4), { wrap: true, flip: true }); }, { ry: an });
    put(s, -17, (b) => { for (let i = 0; i < 15; i++) { const q = i / 15 * 6.283; b.pebble(Math.cos(q) * 4.4, -0.1, 2.4 + Math.sin(q) * 3.2, 0.8 + b.r() * 0.35, 1.05, 0.65, 0xe2dacf, 0x8a8294, 2); } for (let i = 0; i < 8; i++) b.sph(-1.3 + i * 0.37, 0.42 + (i & 1) * 0.12, 0.95, 0.36, 0.28, 0.36, 0xffffff, 0xd4eef6, { d: 2 }); }, { abs: y0, f: false }); chimneys.push([s, -15.5, -1e9, y0 + 0.5]);
  }
  function forest(a, b) {
    const L = b - a, f = (t) => a + L * t, AUT = PAL.maple; grass(a, b, PAL.tuftWarm, [0xc9b4ff, 0xffffff, 0xffe07a, 0xffb0c8], 0.8, DRY);
    for (const t of [0.22, 0.66]) { const s = site(f(t), 5.5, -24, -9); if (s !== null) waterfall(s); } for (const t of [0.1, 0.36, 0.56, 0.86]) { const s = site(f(t), 3, -9, -3.6); if (s !== null) for (let i = 0; i < 6; i++) put(s - 2.4 + i * 0.95, -5.2 - (i % 3) * 1.1, (x) => A.cairn(x, 6 + (i * 5) % 4, 0.4 + (i % 3) * 0.12)); }
    { const s = site(f(0.46), 6, -17, -6); if (s !== null) put(s, -11.5, (x) => A.pavilion(x, { W: 4.6 }), { up: 0.3 }); } { const s = site(FIN - 30, 6, -17, -5); if (s !== null) { put(s, -10, (x) => A.pavilion(x, { W: 5 }), { up: 0.2 }); } }
    for (const t of [0.16, 0.3, 0.52, 0.75, 0.94]) place(f(t), 2.4, -7.4, 3, A.oldPine, { ry: R() * 0.6, k: between(1, 1.25) }); for (let s = a; s < b; s += 2.6) if (clearGap(s, 1.6) && free(s, -3.5, 1.3) && Math.floor(s / 26) % 3 === 0) add('fence', s, -3.5, { len: 2.6 });
    scatter(a, b, 3.6, -24, -7, (s, l) => { const m = R() < 0.75; add(m ? 'maple' : 'pine', s, l, { k: between(1.15, 1.7), ry: R() * 6, c: m ? pick(AUT) : pick(PAL.pine) }); }, 1.6); woods(a, b, 2.4, -100, -26, 0.75, 'maple', AUT);
    scatter(a, b, 6, -8, -3.8, (s, l) => add('bush', s, l, { k: between(0.7, 1.3), ry: R() * 6, c: pick([0xffd49c, 0xd4ec9c, 0xffbcb4]) })); scatter(a, b, 7, -9, -3.6, (s, l) => add('stone', s, l, { k: between(0.6, 1.5), ry: R() * 6, c: pick(PAL.stone) })); hills(a, b, 5, 14, 45, (s, l) => ['maple', s, l, { k: between(0.9, 1.3), ry: R() * 6, c: pick(AUT) }]);
  }
  function descent(a, b) {
    const L = b - a, f = (t) => a + L * t; grass(a, b, PAL.tuftWarm, COS, 0.9); for (let s = a; s < b; s += 3) if (clearGap(s, 1.8) && free(s, -3.4, 1.4)) add('rail', s, -3.4, { len: 3 });
    for (const t of [0.18, 0.34, 0.5, 0.63, 0.8]) place(f(t), 2.6, -7.6, 3.5, A.oldPine, { ry: R() * 0.8 - 0.4, k: between(0.95, 1.2) }); for (const t of [0.27, 0.72]) { const s = site(f(t), 4, -10.5, -4.4); if (s !== null) { put(s, -7.4, A.pyeongsang, { up: 0.1 }); put(s + 2.4, -6, (x) => A.cairn(x, 8, 0.5)); put(s - 2.6, -6.4, (x) => A.flag(x, 0x4a94e4)); } }
    scatter(a, b, 5, -34, -9, (s, l) => { if (ground(s, l) > LAKE + 1.5) { const m = R() < 0.6; add(m ? 'maple' : 'pine', s, l, { k: between(0.9, 1.3), ry: R() * 6, c: pick(m ? PAL.amber : PAL.pine) }); } }, 1.3); scatter(a, b, 3.5, -12, -4.2, (s, l) => add('bush', s, l, { k: between(0.6, 1.1), ry: R() * 6, c: pick([0xd4ec9c, 0xffe0a0, 0xb8e8a0]) })); scatter(a, b, 8, -10, -4, (s, l) => add('stone', s, l, { k: between(0.6, 1.4), ry: R() * 6, c: pick(PAL.stone) }));
    hills(a, b, 5.5, 13, 120, (s, l) => ['maple', s, l, { k: between(1.1, 1.9), ry: R() * 6, c: pick(PAL.amber) }]);
    const y = LAKE + 9, bs = clamp(f(0.62), a + 80, b), O = P(bs, -165, y); put(bs, -165, (x) => { // 호수를 건너는 붉은 아치 다리
      x.path([[-95, 0, 0], [0, 1.6, 0], [95, 0, 0]], [[0.7, 2.2], [0.7, 2.2], [0.7, 2.2]], 10, 0xf0e8dc, { up: [0, 0, 1] }); for (let k = -1; k <= 1; k++) { for (const z of [-2, 2]) x.path(Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [k * 56 - 26 + t * 52, 0.6 + 13 * Math.sin(t * Math.PI), z]; }), 0.62, 9, mix(0xf0604c, 0xff9a80, 0.2)); for (let i = 1; i < 8; i++) x.path([[k * 56 - 26 + i * 6.5, 1, 2], [k * 56 - 26 + i * 6.5, 0.6 + 13 * Math.sin(i / 8 * Math.PI), 2]], 0.16, 6, 0xfff3e4); } for (const px2 of [-84, -28, 28, 84]) x.path([[px2, 0, 0], [px2, -5, 0], [px2, -13, 0]], [[1.2, 2.4], [1.4, 2.6], [2, 3]], 14, 0xd8d0c4, { up: [0, 0, 1] }); }, { abs: O[1], f: true });
  }
  function goal(a, b) {
    grass(a, b, PAL.tuftWarm, COS, 1.1); const s = site(FIN - 24, 7, -20, -6); if (s !== null) put(s, -13, (x) => A.pavilion(x), { k: 1.15 }); for (const d of [-70, -46, -6, 22]) place(FIN + d, 2.6, -8.5, 3.5, A.oldPine, { k: between(1.1, 1.35), ry: R() * 0.6 }); const FC = [0xf0463a, 0xffb02e, 0x4a94e4, 0x5cb85a];
    for (let i = 0; i < 16; i++) { const q = FIN - 78 + i * 8; if (flat(q, -3.6)) put(q, -3.6, (x) => A.flag(x, FC[i % 4])); } scatter(a, b, 2.4, -34, -22, (q, l) => { const y = ground(q, l); if (y < LAKE + 3 && y > LAKE - 0.6) add('reed', q, l, { k: between(1, 1.5), ry: R() * 6 }); }, 0.5); scatter(a, b, 4, -20, -5, (q, l) => add('bush', q, l, { k: between(0.6, 1), c: pick([0xd4ec9c, 0xffe0a0]) }));
    hills(a, b, 5.5, 14, 120, (q, l) => ['maple', q, l, { k: between(1.1, 1.8), ry: R() * 6, c: pick(PAL.amber) }]);
  }
  const mills = []; // 풍력발전기 날개 자리
  function ranch(a, b) {
    const L = b - a, f = (t) => a + L * t; grass(a, b, PAL.tuft, [0xffffff, 0xffe07a, 0xffb8d8, 0xc4b4ff], 0.8);
    for (const [t, lat, ry] of [[0.24, -17, 0.15], [0.52, -20, -0.2], [0.8, -16, 0.1]]) place(f(t), 5.5, lat, 10, RANCH.barn, { ry });
    for (const t of [0.14, 0.4, 0.66, 0.92]) { const s = site(f(t), 4, -13, -6.5); if (s !== null) for (let i = 0; i < 4; i++) add('stook', s - 2.6 + i * 1.7, -9 - (i & 1) * 2, { k: between(1.1, 1.4), ry: R() * 6 }); }
    for (let s = a; s < b; s += 2.6) { if (clearGap(s, 1.6) && free(s, -4.7, 1.3)) add('fence', s, -4.7, { len: 2.6 }); const l = -27 + Math.sin(s * 0.03) * 4; if (clearGap(s, 1.6) && free(s, l, 1.3)) add('fence', s, l, { len: 2.6, ry: -Math.atan(Math.cos(s * 0.03) * 0.12) }); }
    scatter(a, b, 13, -38, -9, (s, l) => { for (let i = 0, n = 3 + R() * 4; i < n; i++) { const u = s + between(-3.4, 3.4), v = l + between(-2.4, 2.4); if (flat(u, v)) add(R() < 0.7 ? 'ewe' : 'ewe2', u, v, { k: between(0.95, 1.25), ry: R() * 6.28 }); } }, 2.5);
    scatter(a, b, 26, -70, -42, (s, l) => { for (let i = 0; i < 6; i++) add('ewe2', s + between(-6, 6), l + between(-4, 4), { k: between(1.2, 1.5), ry: R() * 6.28 }); });
    for (const q of def.npcs) if (q.id === 'br') for (const [d, l] of [[2.4, -4.0], [4.2, -5.0], [6.0, -4.1], [7.6, -5.3]]) if (clearGap(q.s + d, 1.5)) add('ewe2', q.s + d, l, { k: 1.05, ry: between(-0.2, 0.2) }); // 브라질리언이 따라가는 양들
    scatter(a, b, 34, -24, -13, (s, l) => add('tree', s, l, { k: between(1.2, 1.6), ry: R() * 6, c: greens() }), 2.4); scatter(a, b, 9, -8.6, -5.8, (s, l) => add('bush', s, l, { k: between(0.6, 1), c: pick(PAL.bush) })); scatter(a, b, 13, -9, -5.6, (s, l) => add('stone', s, l, { k: between(0.6, 1.2), ry: R() * 6, c: pick(PAL.stone) }));
    scatter(a, b, 30, -100, -48, (s, l) => { for (let i = 0; i < 7; i++) add('pine', s + between(-9, 9), l + between(-6, 6), { k: between(1.8, 2.6), c: pick(PAL.pine) }); }); hills(a, b, 16, 15, 42, (s, l) => ['tree', s, l, { k: between(0.8, 1.1), ry: R() * 6, c: greens() }]);
    for (let s = a + 30, i = 0; s < b + 60; s += between(30, 44), i++) { const l = -between(80, 112), k = between(0.52, 0.64), y = ground(s, l), p = P(s, l, y); put(s, l, RANCH.tower, { k, f: true }); mills.push({ s, k, p: [p[0], y + 24.1 * k, p[2]], ry: -tab(pa, s), a: R() * 6 }); }
  }
  const pins = []; // 도는 바람개비 자리
  function ridge(a, b) {
    grass(a, b, PAL.tuftWarm, [0xffffff, 0xffe07a, 0xc4b4ff, 0xffc4dc], 0.8);
    for (const [z0, z1, d] of course.winds) { for (const l of [-3.3, 3.1]) if (site(z0, 0.8, l - 0.5, l + 0.5) !== null) put(z0, l, (x) => RANCH.windPole(x, RANCH.WINDY[d], d)); for (let s = z0 + 7; s < z1 - 2; s += 9) for (const l of [-3.0, 2.9]) if (clearGap(s, 1.2) && free(s, l, 0.4) && !course.obstacles.some((o) => o.type === 'spin' && Math.abs(o.s - s) < 2)) { add('pin' + d, s, l); const p = P(s, l, ground(s, l) + 1.3); pins.push({ s, d, p, ry: -tab(pa, s) }); }
      for (let s = z0 + 4, k = 0; s < z1 - 3; s += 13, k++) if (clearGap(s, 3) && clearGap(s + 2, 3) && !def.ramps.some((r) => s > r.s - 4 && s < r.s + r.len + 2)) for (const q of [0, 1.15]) for (const e of [-1, 1]) land[ci(s)].grid(1, 1, (i, j) => { const u = i * 1.15, x = s + q + (d > 0 ? 0.85 - u * 0.75 : u * 0.75) + j * 0.5; return P(x, e * u, tab(baseT, x) + 0.05); }, RANCH.WINDY[d][0], { flip: e < 0 }); } // 길바닥의 바람 화살표
    for (let s = a + 24, i = 0; s < b + 60; s += between(50, 62), i++) { const l = i & 1 ? -between(46, 60) : -between(19, 25), k = i & 1 ? between(0.62, 0.72) : between(0.46, 0.54), q = site(s, 2.4, l - 2.4, l + 2.4, a, b + 60); if (q === null) continue; const y = ground(q, l), p = P(q, l, y); put(q, l, RANCH.tower, { k, f: i & 1 ? true : undefined }); mills.push({ s: q, k, p: [p[0], y + 24.1 * k, p[2]], ry: -tab(pa, q) - 0.7, a: R() * 6, v: 1.7 }); }
    for (let s = a; s < b; s += 2.6) { const l = -7.4 + Math.sin(s * 0.024) * 1.4; if (Math.sin(s * 0.018 + 1) > -0.35 && clearGap(s, 1.6) && free(s, l, 1.3)) add('fence', s, l, { len: 2.6, ry: -Math.atan(Math.cos(s * 0.024) * 0.034) }); }
    scatter(a, b, 2.2, -17, -4.4, (s, l) => { for (let i = 0; i < 3; i++) add('reed', s + between(-0.8, 0.8), l + between(-0.6, 0.6), { k: between(0.55, 0.85), ry: between(-0.5, 0.5) }); }, 0.6); scatter(a, b, 3.4, 3.8, 9, (s, l) => add('reed', s, l, { k: between(0.4, 0.6), ry: between(-0.5, 0.5) }), 0.5);
    scatter(a, b, 9, -13, -5, (s, l) => add('stone', s, l, { k: between(0.7, 1.6), ry: R() * 6, c: pick(PAL.stone) })); scatter(a, b, 8, -12, -4.8, (s, l) => add('bush', s, l, { k: between(0.6, 1), c: pick(PAL.bush) }));
    scatter(a, b, 30, -34, -15, (s, l) => { for (let i = 0; i < 3; i++) add('pine', s + between(-4, 4), l + between(-3, 3), { k: between(0.9, 1.4), c: pick(PAL.pine) }); }, 2.4); scatter(a, b, 20, -95, -44, (s, l) => { for (let i = 0; i < 6; i++) add('pine', s + between(-9, 9), l + between(-6, 6), { k: between(1.5, 2.3), c: pick(PAL.pine) }); }); hills(a, b, 13, 14, 44, (s, l) => ['pine', s, l, { k: between(0.8, 1.2), ry: R() * 6, c: pick(PAL.pine) }]);
  }
  function pass(a, b) { // 대관령 옛길: 비탈의 소나무 숲과 돌탑
    const L = b - a, f = (t) => a + L * t; grass(a, b, PAL.tuftWarm, [0xffffff, 0xc9b4ff, 0xffe07a], 0.75); nightProps(put, course);
    for (const q of def.npcs) if (q.id === 'km') put(q.s + 1.7, -3.7, (x) => A.lamp(x), { k: 1.25 });
    for (const t of [0.12, 0.3, 0.5, 0.68, 0.88]) { const s = site(f(t), 3, -9, -3.8); if (s !== null) for (let i = 0; i < 5; i++) put(s - 2.2 + i * 1.05, -5.4 - (i % 3) * 1.0, (x) => A.cairn(x, 5 + (i * 5) % 4, 0.4 + (i % 3) * 0.1)); }
    for (const t of [0.2, 0.42, 0.6, 0.8, 0.95]) place(f(t), 2.4, -7.4, 3, A.oldPine, { ry: R() * 0.6, k: between(1, 1.25) }); { const s = site(FIN - 26, 6, -17, -5); if (s !== null) put(s, -10, (x) => A.pavilion(x, { W: 5 }), { up: 0.2 }); }
    for (let s = a; s < b; s += 2.6) if (clearGap(s, 1.6) && free(s, -3.6, 1.3) && Math.floor(s / 26) % 3 !== 1) add('fence', s, -3.6, { len: 2.6 });
    scatter(a, b, 4.2, -24, -7.5, (s, l) => add(R() < 0.8 ? 'pine' : 'tree', s, l, { k: between(1.1, 1.7), ry: R() * 6, c: pick(PAL.pine) }), 1.6); woods(a, b, 3.4, -90, -26, 0.2);
    scatter(a, b, 6, -8, -4, (s, l) => add('bush', s, l, { k: between(0.7, 1.2), ry: R() * 6, c: pick(PAL.bush) })); scatter(a, b, 7, -9, -3.8, (s, l) => add('stone', s, l, { k: between(0.6, 1.5), ry: R() * 6, c: pick(PAL.stone) })); hills(a, b, 7, 14, 45, (s, l) => ['pine', s, l, { k: between(0.9, 1.3), ry: R() * 6, c: pick(PAL.pine) }]);
  }
  function market(a, b) { // 새벽 시장: 줄지은 좌판, 전구 줄, 김 오르는 찜통
    const C = [0xff8f7c, 0x6cc4f8, 0xffc85c, 0x8cd88c, 0xc4a0f4]; grass(a, b, PAL.tuftWarm, [0xffd45c, 0xffffff, 0xff9ccc], 0.35, DRY); let i = 0;
    for (let s = a + 3; s < b - 3; s += 4.3, i++) { if (!clearGap(s, 2.6) || !free(s, -6.4, 1.9)) continue; const k = i % 9; if (k === 4) { put(s, -6.2, MK.steamer); chimneys.push([s, -6.2, 1.9]); } else if (k === 7) put(s, -6.1, MK.crates, { ry: between(-0.2, 0.2) }); else put(s, -6.5, (x) => A.stall(x, C[i % 5], i), { ry: between(-0.07, 0.07) }); }
    for (let s = a + 5, k = 0; s < b - 4; s += 4.6, k++) if (clearGap(s, 2.6) && k % 4 !== 3) put(s, -11, (x) => { const q = x.q; x.q = Math.min(q, 0.4); A.stall(x, C[(k + 2) % 5], k + 1, true); x.q = q; }); for (let s = a + 4; s < b; s += 8) if (clearGap(s, 4.4)) add('bulbs', s, -3.9, { len: 8 });
    for (const [l, st] of [[-18, 10.5], [-29, 11.5], [-40, 12.5]]) for (let s = a + 4 + (l === -29 ? 5 : 0); s < b; s += st) if (clearGap(s, 6)) { const W = between(6.8, 8.4); put(s, l, (x) => A.hanokFar(x, W, 4, l < -30), { f: l < -18, ry: between(-0.08, 0.08) }); }
    scatter(a, b, 13, -14.4, -13.4, (s, l) => { for (let i = 0; i < 4; i++) add('jar', s + i * 0.85, l, { k: between(0.75, 1.05), ry: R() * 6 }); }, 1.6); scatter(a, b, 11, -35, -22, (s, l) => add('persimmon', s, l, { k: between(1, 1.3), ry: R() * 6 }), 1.6);
    woods(a, b, 6, -130, -48, 0.5); hills(a, b, 11, 13, 40, (s, l) => ['tree', s, l, { k: between(0.9, 1.3), ry: R() * 6, c: greens() }]);
  }
  function cafe(a, b) { // 바닷가 커피 거리: 커피집 사이로 모래밭과 바다가 보인다
    const C = [0xffa894, 0x8cd4f8, 0xffd878, 0xa4e4b4, 0xd0b4f8]; grass(a, b, PAL.tuftWarm, [0xffffff, 0xff9ccc, 0xffd45c, 0x8fc4ff], 0.8); let i = 0;
    for (let s = a + 12; s < b; s += 24, i++) { const q = site(s, 4, -13, -6.4, a + 4, b); if (q !== null) { const fn = MK.cafe(C[i % 5], i % 3 === 1); put2(q, -10.4, fn, (x) => fn(x, true), { ry: between(-0.06, 0.06) }); chimneys.push([q - 1.4, -9.6, (i % 3 === 1 ? 4.6 : 3.1) + 1.3]); } }
    for (let s = a + 24, k = 0; s < b; s += 24, k++) for (const d of [-2.1, 2.1]) if (flat(s + d, -6.2) && free(s + d, -6.2, 1.2)) put(s + d, -6.2, MK.parasol(C[(k * 2 + (d > 0)) % 5])); for (let s = a + 4; s < b; s += 8) if (clearGap(s, 4.4)) add('bulbs', s, -3.9, { len: 8 });
    for (let s = a + 20; s < b; s += 16) if (clearGap(s)) put(s, -19, MK.buoy); for (let s = a + 30, k = 0; s < b; s += 34, k++) { const l = -46 - (k % 3) * 17; put(s, l, MK.fishing, { abs: LAKE - 0.1, ry: 0.4 + k, k: 1.5, f: true }); }
    scatter(a, b, 9, -17, -14.5, (s, l) => add('pine', s, l, { k: between(0.9, 1.3), ry: R() * 6, c: pick(PAL.pine) }), 1.2); hills(a, b, 6, 14, 60, (s, l) => ['pine', s, l, { k: between(1.1, 1.6), ry: R() * 6, c: pick(PAL.pine) }]);
  }
  function coast(a, b) { // 정동진 바닷길: 바로 옆이 모래밭과 바다. 작은 기차역에서 모래시계까지
    grass(a, b, PAL.tuftWarm, [0xffffff, 0xff9ccc, 0xffd45c, 0x8fc4ff], 0.75);
    const st = site(30, 10, -14, -6, -20, b); if (st !== null) { put2(st, -7.4, CO.platform, CO.platform); put2(st + 1, -10.2, CO.train, CO.train, { abs: tab(baseT, st) - 0.15 }); }
    const hg = site(FIN - 44, 4, -12, -5.5, a, FIN); if (hg !== null) put2(hg, -8.6, CO.hourglass, CO.hourglass, { ry: 0.5, k: 1.05 });
    scatter(a, b, 15, -7.4, -5.2, (s, l) => add('pine', s, l, { k: between(0.95, 1.35), ry: R() * 6, c: pick(PAL.pine) }), 1.6); scatter(a, b, 8, -9, -4.4, (s, l) => put(s, l, CO.shell, { ry: R() * 6 }), 0.7);
    for (let s = a + 46, k = 0; s < b; s += 58, k++) { const l = -19 - (k % 3) * 6; put(s, l, CO.rocks, { abs: LAKE, k: between(0.8, 1.3), ry: R() * 6, f: true }); } for (let s = a + 30, k = 0; s < b; s += 47, k++) { const l = -42 - (k % 3) * 19; put(s, l, MK.fishing, { abs: LAKE - 0.1, ry: 0.4 + k, k: 1.5, f: true }); }
    for (const s of [330, 900]) put(s, -38, CO.lighthouse, { abs: LAKE - 0.4, k: 1.5, f: true }); const FC = [0xff8f7c, 0xffd45c, 0x6cc4f8, 0x8cd88c]; for (let i = 0; i < 11; i++) { const q = FIN - 8 + i * 5; if (flat(q, -4.6)) put(q, -4.6, (x) => A.flag(x, FC[i % 4])); }
    scatter(a, b, 7, 11, 16, (s, l) => add('bush', s, l, { k: between(0.7, 1.1), ry: R() * 6, c: pick(PAL.bush) })); hills(a, b, 6, 17, 60, (s, l) => ['pine', s, l, { k: between(1.1, 1.6), ry: R() * 6, c: pick(PAL.pine) }]);
  }
  const FILL = { coast, market, cafe, pass, ridge, ranch, orchard, paddy, village, forest, descent, goal };

  // ── 글씨: 시작 간판, 결승 아치, 현수막
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const cx = cv.getContext('2d'), RH = 1024 / 6, last = SEC[SEC.length - 1].id;
  const TXT = [[last === 'goal' ? '탄 금 대' : last === 'ranch' ? '고개 너머로' : last === 'ridge' ? '옛길 입구' : last === 'pass' ? '고개 끝' : last === 'cafe' ? '바다가 보인다' : COAST ? '정 동 진' : '도 착', '#fff3df', '#7a2f22'], [COAST ? '해돋이 보러 왔어요' : SEA ? '오늘도 문 열었어요' : '충주 사과 최고!', '#fff6e4', '#d8362c'], ['누룽지를 찾습니다', '#ffe9a0', '#5a3a1c'], [COAST ? '바다가 바로 앞!' : SEA ? '강릉 새벽 시장' : '한옥마을 장날', '#e4f4ff', '#1f4f9a'], [def.name, '#fff3df', '#5a3a22'], ['', '#fff', '#000']];
  TXT.forEach(([t, bg, fg], i) => { cx.fillStyle = bg; cx.fillRect(0, i * RH, 1024, RH); cx.fillStyle = fg; cx.textAlign = 'center'; cx.textBaseline = 'middle'; let z = 118; do cx.font = `900 ${z -= 4}px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif`; while (cx.measureText(t).width > 920); cx.fillText(t, 512, (i + 0.53) * RH); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const textMat = clay(THREE, { U, map: tex, vertexColors: false, wrap: 0.3, rim: 0.1 });
  function textGeo(list) { // {w: 줄, n, f(u, v)} u, v: 0~1, 앞에서 볼 때 왼쪽 아래에서 시작
    const pos = [], uv = [], idx = []; for (const { w, n = 1, f } of list) { const o = pos.length / 3; for (let i = 0; i <= n; i++) for (const v of [0, 1]) { pos.push(...f(i / n, v)); uv.push(0.02 + i / n * 0.96, 1 - (w + 0.96 - v * 0.92) / 6); } for (let i = 0; i < n; i++) { const a = o + i * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const board = (w, s, lat, y, wd, h, dir) => ({ w, f: (u, v) => { const k = (u - 0.5) * wd; return dir === 'back' ? P(s, lat + k, y + v * h) : dir === 'fwd' ? P(s, lat - k, y + v * h) : P(s + k, lat, y + v * h); } });
  const signS = site(18, 2.8, -8, -5.6, -20), yF = course.base(FIN), ry0 = signS === null ? 0 : ground(signS, -6.6);
  for (const q of SEC) { const a = q.first ? -150 : q.a + 4, b = q.last ? FIN + 200 : q.b; FILL[q.id](a, b); }
  put(FIN, 0, (b) => A.arch(b, 0xe8503a, last === 'goal' ? 0xf0b64a : 0xffc84a, last === 'goal'), { abs: yF, f: false, k: 1 + WD * 0.32 });
  for (let k = 0; k < 12; k++) for (let j = 0; j < 3; j++) { const l = -1.75 + k * 0.32; land[ci(FIN)].grid(1, 1, (i, m) => { const s = FIN - 0.5 + (j + m) * 0.32; return P(s, l + i * 0.32, tab(baseT, s) + 0.045); }, (k + j) & 1 ? 0x3a363f : 0xffffff); } // 결승선
  const AK = 1 + WD * 0.32, boards = [board(0, FIN - 0.325 * AK, 0, yF + 4.05 * AK, 5.6 * AK / (WD ? WK : 1), 1.15 * AK, 'back'), board(0, FIN + 0.325 * AK, 0, yF + 4.05 * AK, 5.6 * AK / (WD ? WK : 1), 1.15 * AK, 'fwd')];
  if (signS !== null) { put(signS, -6.7, (b) => { b.rbox(0, 1.35, 0, 4.7, 1.3, 0.2, 0.09, 0xc08a50, 0xf0c484, 2); for (const x of [-1.9, 1.9]) b.path([[x, -0.2, 0], [x, 2.2, 0]], 0.12, 12, A.wood); A.tileRoof(b, 2.1, 5.2, 0.5, 0.6, { ribs: 14, lift: 0.2 }); }); boards.push(board(4, signS, -6.585, ry0 + 0.88, 4.3, 0.94, 'side')); }
  const signMesh = new THREE.Mesh(textGeo(boards), textMat); root.add(signMesh);

  // 낮은 가지가 달린 나무
  { const list = course.obstacles.filter((o) => o.type === 'branch'); for (const o of list) { put(o.s, -4.8, (b) => { A.trunk(b, [[0, -0.6, 0], [0.05, 1.0, 0], [-0.05, 2.6, 0], [0.1, 4.0, -0.2], [0.2, 5.4, -0.4]], 0.5, 0.2, 16, 0xa06a4a); for (const [x, y, z, r] of [[0, 5.8, -0.4, 1.7], [1.35, 5.0, -0.9, 1.2], [-1.35, 5.1, -0.7, 1.25], [0.2, 7.1, -0.7, 1.15], [-0.2, 5.0, 0.6, 1.0]]) b.sph(x, y, z, r, r * 0.82, r, 0xffd49c, 0xff9c8c, { d: 2, w: 0.1, cn: [0, 5.4, -0.5], ck: 0.35, cy0: 4, cy1: 8 }); }, { f: false }); } }

  // 덩어리 → 메시
  const chunks = [];
  function twin(m, n) { // 앞쪽 n개 색인은 자세한 모양, 나머지는 단순한 모양. 그림자와 먼 거리에는 단순한 쪽만 그린다
    const g = m.geometry, all = g.index.count; m.userData.lo = false; m.onBeforeRender = () => (m.userData.lo ? g.setDrawRange(n, all - n) : g.setDrawRange(0, n)); m.onBeforeShadow = () => g.setDrawRange(n, all - n);
  }
  if (low) for (let i = 0; i + 1 < nC; i += 2) { land[i].append(land[i + 1]); land[i + 1].n = 0; land[i].wide = CHUNK; } // 그리기 횟수를 줄인다
  for (let i = 0; i < nC; i++) for (const [B, m0, cast, recv, lo] of [[land[i], groundMat, false, true], [near[i], mat, true, true], [far[i], mat, false, false], [fine[i], mat, true, true, rough[i]]]) { if (!B.n) continue; const n = lo && B.append(lo), m = new THREE.Mesh(B.geometry(THREE), m0); if (lo) twin(m, n); m.name = lo ? 'props' : B === land[i] ? 'land' : 'solo'; m.castShadow = cast; m.receiveShadow = recv; m.matrixAutoUpdate = false; root.add(m); chunks.push({ m, a: S0 + i * CHUNK, b: S0 + (i + 1) * CHUNK + (B.wide || 0) }); }
  land.length = near.length = far.length = fine.length = rough.length = 0;
  const waterMesh = new THREE.Mesh(water.geometry(THREE), waterMat); waterMesh.receiveShadow = !low; waterMesh.frustumCulled = false; root.add(waterMesh);
  // 소품 종류 → 거리별 InstancedMesh
  const BACK = 60, sets = [], CLEAN = new Set(['tree', 'maple', 'apple', 'pine', 'bush', 'tuft', 'flower', 'stone', 'leafy', 'curb', 'clover']); // 처음부터 파스텔로 만든 것
  for (const name in kinds) {
    const K = kinds[name], L = K.list; if (!L.length) continue; L.sort((p, q) => p.s - q.s); const side = K.side * (low ? 0.7 : 1), deep = (q) => Math.abs(q.lat) > side, nr = K.range * (low ? 0.6 : 1), mid = low && ['apple', 'pine'].includes(name);
    let cap = 0, j = 0; for (let i = 0; i < L.length; i++) { while (L[j].s < L[i].s - VIEW - BACK - 8) j++; cap = Math.max(cap, i - j + 1); } let cn = 0; j = 0; const Ln = L.filter((q) => !deep(q)); for (let i = 0; i < Ln.length; i++) { while (Ln[j].s < Ln[i].s - nr - 40) j++; cn = Math.max(cn, i - j + 1); }
    const geo = (isFar, q = 1) => { const b = new Builder(77); b.q = low ? q : 1; if (!CLEAN.has(name)) b.soft = TONE; K.fn(b, isFar); return b.geometry(THREE); }, fg = geo(!K.one, name === 'tree' || name === 'maple' ? 0.6 : 0.3);
    const make = (g, cast, recv, n) => { const m = new THREE.InstancedMesh(g, mat, Math.max(1, n)); m.name = name; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = recv; if (K.color) m.setColorAt(0, new THREE.Color(1, 1, 1)); m.count = 0; root.add(m); return m; };
    sets.push({ L, K, deep, nr, t: [K.one ? null : make(geo(false, 0.6), K.cast, true, cn), make(fg, false, false, cap), ...(low ? (mid ? [make(geo(true, 0.6), false, false, cap)] : []) : K.cast ? [make(fg, true, true, cap)] : [])], n: [0, 0, 0] }); // 가까이 / 멀리 / 중간(단순한 모양 + 그림자)
  }
  if (!low) { const q = kinds.wall && sets.find((q) => q.K === kinds.wall); if (q) { const b = new Builder(77), lo = new Builder(77); b.soft = lo.soft = TONE; A.wallUnit(b); A.wallUnit(lo, true); const n = b.append(lo); q.t[0].geometry.dispose(); q.t[0].geometry = b.geometry(THREE); twin(q.t[0], n); } }
  const ONE = [1, 1, 1], fr = new THREE.Frustum(), fm = new THREE.Matrix4(), cp = new THREE.Vector3(1e9, 0, 0), cd = new THREE.Vector3(), nd = new THREE.Vector3(); let fov = 0, asp = 0;
  function fill(s, camera) { // 카메라가 움직이면 화면에 들어오는 소품만 다시 채운다
    camera.getWorldDirection(nd); if (cp.distanceToSquared(camera.position) < (low ? 2.2 : 1) && cd.dot(nd) > 0.9996 && Math.abs(fov - camera.fov) < 1.5 && asp === camera.aspect) return; cp.copy(camera.position); cd.copy(nd); fov = camera.fov; asp = camera.aspect;
    camera.updateMatrixWorld(); fr.setFromProjectionMatrix(fm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const pl = fr.planes;
    for (const q of sets) {
      let a = 0, b = q.L.length; const from = s - BACK; while (a < b) { const m = (a + b) >> 1; if (q.L[m].s < from) a = m + 1; else b = m; }
      for (; a < q.L.length && q.L[a].s < s + VIEW; a++) { const e = q.L[a], d = e.s - s; if (low ? d > (q.K.cast ? 90 : 45) && !q.K.tall : d > 150 && !q.K.cast) break; if (low && d > 130 && a % 3 === 0) continue; const k = q.t[0] && d < q.nr && d > (low ? -12 : -24) && !q.deep(e) ? 0 : q.t[2] && d < (low ? 42 : 50) && d > -36 && Math.abs(e.lat) < (low ? 20 : 40) ? 2 : 1, m = q.t[k], r = -(k === 1 ? 4.5 : q.K.cast ? 10 : 3), x = e.m[12], y = e.m[13] + 2, z = e.m[14]; let out = false; for (let i = 0; i < 4; i++) { const p = pl[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < r) { out = true; break; } } if (out || q.n[k] >= m.instanceMatrix.count) continue; m.instanceMatrix.array.set(e.m, q.n[k] * 16); if (m.instanceColor) m.instanceColor.array.set(e.c || ONE, q.n[k] * 3); q.n[k]++; }
      q.t.forEach((m, k) => { if (!m) return; const c = q.n[k]; q.n[k] = 0; m.count = c; m.visible = c > 0; if (!c) return; for (const [T, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) if (T) { T.clearUpdateRanges(); T.addUpdateRange(0, c * w); T.needsUpdate = true; } });
    }
  }

  // ── 장애물
  const GEO = {}; for (const t of new Set(course.obstacles.filter((o) => !o.move && !o.tide).map((o) => o.type))) { const b = new Builder(31); b.soft = 0.8; A.OBST[t](b); let n = 0; if (low) { const lo = new Builder(31); lo.q = 0.3; lo.soft = 0.8; A.OBST[t](lo); n = b.append(lo); } GEO[t] = b.geometry(THREE); GEO[t].userData.n = n; }
  const bannerCloth = GEO.banner ? [1, 2, 3].map((w) => { const sag = (u, v) => [-0.1 * Math.sin(u * 9.42) - 0.08, 1.72 + v * 1.84 - 0.05 * Math.sin(u * 3.14), (u - 0.5) * 5.3]; return textGeo([{ w, n: 28, f: sag }, { w, n: 28, f: (u, v) => { const q = sag(1 - u, v); q[0] += 0.05; return q; } }]); }) : [];
  let nb = 0;
  const obs = course.obstacles.map((o, i) => {
    if (o.move || o.tide) return { i, o, m: new THREE.Object3D(), state: 3 }; // 양은 아래에서 따로 그린다
    const m = new THREE.Mesh(GEO[o.type], solid); if (low) twin(m, GEO[o.type].userData.n); m.castShadow = o.type !== 'puddle'; m.receiveShadow = true; m.rotation.order = 'YXZ'; if (o.type === 'banner') { const c = new THREE.Mesh(bannerCloth[nb++ % 3], textMat); c.castShadow = true; m.add(c); }
    const p = P(o.s, 0, course.base(o.s)), rz = o.y0 > 0 ? 0 : Math.atan((course.base(o.s + o.w / 2) - course.base(o.s - o.w / 2)) / o.w); m.position.set(...p); m.rotation.set(0, -tab(pa, o.s), rz); m.visible = false; root.add(m);
    return { m, o, i, x: p[0], y: p[1], z: p[2], ry: -tab(pa, o.s), rz, state: 0, t: 0, vx: 0, vy: 0, vz: 0, w: 0 };
  });

  // ── 바람: 도는 바람개비와 지나가는 바람 줄기. 바람 자리 안에서만 보인다
  const NW = low ? 14 : 26, WL = 64, gusts = course.winds.length ? new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.62, depthWrite: false, fog: false }), NW) : null, pinM = {};
  if (gusts) { gusts.frustumCulled = false; root.add(gusts); for (const d of [1, -1]) { const b = new Builder(43); if (low) b.q = 0.4; b.soft = 0.85; RANCH.pinhead(b, RANCH.WINDY[d], 1.25); const m = new THREE.InstancedMesh(b.geometry(THREE), solid, 40); m.frustumCulled = false; root.add(m); pinM[d] = m; } }
  function blow(g, time, hide) {
    let n = 0; const near = course.winds.find((w) => g.s > w[0] - 40 && g.s < w[1]);
    if (near && !hide) for (let k = 0; k < NW; k++) { const h = (k * 0.618) % 1, h2 = (k * 0.381 + 0.17) % 1, v = near[2] * (24 + h * 10), u = (((k * WL / NW + time * v - g.s) % WL) + WL) % WL, s = g.s - 16 + u, e = Math.min(1, u / 9, (WL - u) / 12); if (s < near[0] || s > near[1] || e < 0.02) continue; const l = -5.5 + h * 9, p = P(s, l, tab(smT, s) + 0.9 + h2 * 4.6 + Math.sin(s * 0.16 + k) * 0.35); if (Math.abs(l) < 1.1 && Math.abs(u - 16) < 5) continue; E.set(0, -tab(pa, s), Math.cos(s * 0.16 + k) * 0.05); Mx.compose(V.set(p[0], p[1], p[2]), Q.setFromEuler(E), Sc.set((1.5 + h2 * 1.6) * e, 0.028, 0.028)); gusts.setMatrixAt(n++, Mx); }
    gusts.count = n; gusts.visible = n > 0; gusts.instanceMatrix.needsUpdate = true; const c = { 1: 0, '-1': 0 };
    for (const q of pins) { if (q.s < g.s - 20 || q.s > g.s + (low ? 75 : 120) || c[q.d] >= 40) continue; E.set(q.d * time * 9 + q.s, q.ry, 0, 'YXZ'); Mx.compose(V.set(q.p[0], q.p[1], q.p[2]), Q.setFromEuler(E), Sc.setScalar(1)); E.order = 'XYZ'; pinM[q.d].setMatrixAt(c[q.d]++, Mx); } for (const d of [1, -1]) { pinM[d].count = c[d]; pinM[d].visible = c[d] > 0; pinM[d].instanceMatrix.needsUpdate = true; }
  }

  // ── 움직이는 양: 자리와 높이는 sheep.js의 규칙 그대로 그린다
  const flockGeo = course.movers.length ? [RANCH.sheep, RANCH.mound].map((fn) => { const b = new Builder(41); if (low) b.q = 0.6; b.soft = 0.8; fn(b); return b.geometry(THREE); }) : [], sp = { lat: 0, up: 0, go: false };
  const flockSpot = low && course.movers.length ? new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2) : null, flockSpotMat = flockSpot && new THREE.MeshBasicMaterial({ color: 0x1d1830, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const flocks = course.movers.filter((i) => !course.obstacles[i].roll).map((i) => {
    const o = course.obstacles[i], g = new THREE.Group(), at0 = P(o.s, 0, course.base(o.s)); g.position.set(...at0); g.rotation.set(0, -tab(pa, o.s), 0); g.visible = false; root.add(g);
    const list = Array.from({ length: COUNT[o.type] }, () => { const m = new THREE.Mesh(flockGeo[0], solid); m.castShadow = true; m.scale.setScalar(1.12); m.rotation.y = -Math.PI / 2; g.add(m); return m; }); if (o.type === 'leap') { const m = new THREE.Mesh(flockGeo[1], solid); m.castShadow = m.receiveShadow = true; m.position.set(0, landUp(o.s, -3.7), -3.7); g.add(m); }
    const spots = low ? list.map(() => { const m = new THREE.Mesh(flockSpot, flockSpotMat); m.scale.set(0.52, 1, 0.8); g.add(m); return m; }) : null; // 휴대폰용 발밑 그림자
    return { i, o, g, list, spots, off: 0 };
  });
  function landUp(s, l) { return Math.abs(l) < 2.6 ? 0 : rawGround(s, l) - course.base(s); }
  function herd(g, dt, time, hide) {
    for (const f of flocks) {
      const d = f.o.s - g.s; f.g.visible = !hide && d > -24 && d < (low ? 100 : 150); if (!f.g.visible) { continue; }
      const w = g.wake ? g.wake[f.i] : -1, age = w < 0 ? -1 : g.t - w, hit = g.done[f.i] === 1; f.off = hit ? f.off + dt : 0;
      for (let k = 0; k < f.list.length; k++) { const m = f.list[k]; sheepAt(f.o.type, k, age, sp); let l = sp.lat, up = sp.up, roll = 0;
        if (f.off > 0) { const t = Math.min(1, f.off / 0.75); l += 5.2 * t; up += Math.sin(t * Math.PI) * 1.9; roll = t * TAU2; m.position.x = t * 2.2; } else m.position.x = 0; // 부딪히면 솜뭉치처럼 통 튀어 풀밭에 내려앉는다
        const walk = sp.go && sp.up === 0 && !hit ? Math.abs(Math.sin(time * 11 + k)) : 0, wait = age < 0 && f.o.type === 'leap' && d < 40 ? Math.abs(Math.sin(time * 9)) * 0.12 : 0;
        const floor = landUp(f.o.s, l), base = f.o.type === 'leap' && l < -2.6 ? Math.max(floor, 0) : floor; m.position.y = base + up + walk * 0.13 + wait; m.position.z = l; if (f.spots) { const q = f.spots[k], h = Math.max(0, base - floor + up); q.position.set(m.position.x, floor + 0.06, l); q.scale.set(0.52 / (1 + h * 0.2), 1, 0.8 / (1 + h * 0.2)); } m.rotation.x = 0; m.rotation.z = roll + (sp.up > 0 && age >= 0 ? Math.max(-0.45, Math.min(0.45, 0.5 - age)) : walk * 0.07); }
    }
  }
  const TAU2 = Math.PI * 2, rollers = course.movers.filter((i) => course.obstacles[i].roll), cartGeo = rollers.length ? [MK.cart, MK.wheel].map((fn) => { const b = new Builder(43); if (low) b.q = 0.6; b.soft = 0.8; fn(b); return b.geometry(THREE); }) : [];
  const cartSpot = low && rollers.length ? new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2) : null, cartSpotMat = cartSpot && new THREE.MeshBasicMaterial({ color: 0x1d1830, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const carts = rollers.map((i) => { const g = new THREE.Group(), m = new THREE.Mesh(cartGeo[0], solid), wheels = [-1, 1].map((z) => { const q = new THREE.Mesh(cartGeo[1], solid); q.position.set(0, 0.27, z * 0.5); return q; }); g.add(m, ...wheels); for (const q of g.children) q.castShadow = true; if (cartSpot) { const q = new THREE.Mesh(cartSpot, cartSpotMat); q.scale.set(0.8, 1, 0.6); q.position.y = 0.05; g.add(q); } g.rotation.order = 'YZX'; g.visible = false; root.add(g); return { i, o: course.obstacles[i], g, wheels, off: 0 }; });
  function push(g, dt, time, hide) { // 손수레: 자리는 sheep.js의 rollAt, asideAt 그대로
    for (const f of carts) { const w = g.wake ? g.wake[f.i] : -1, age = w < 0 ? -1 : g.t - w, r = rollAt(age), s = f.o.s + r, d = s - g.s; f.g.visible = !hide && d > -24 && d < (low ? 100 : 150); if (!f.g.visible) continue;
      const hit = g.done[f.i] === 1, go = age >= 0 && age < 5.6; f.off = hit ? f.off + dt : 0; const t = Math.min(1, f.off / 0.8), l = asideAt(age) + 5.4 * t, p = P(s, l, course.base(s) + landUp(s, l) + Math.sin(t * Math.PI) * 1.9 + (go ? Math.abs(Math.sin(time * 15)) * 0.035 : 0)); f.g.position.set(...p); // 부딪히면 통 튀어 길가에 내려앉는다
      f.g.rotation.set(t * TAU2, -tab(pa, s), Math.atan(course.slope(s)) + (age < 0 && d < 40 ? Math.sin(time * 16) * 0.035 : 0)); for (const q of f.wheels) q.rotation.z = -r / 0.27; } }

  // ── 사과, 길가의 친구들
  const ab = new Builder(8), al = new Builder(8); if (low) ab.q = 0.6; al.q = low ? 0.3 : 0.6; A.appleItem(ab); A.appleItem(al); const AMAX = 90, appleMat = clay(THREE, { U, wrap: 0.3, rim: 0.45, gloss: 0.5, emissive: 0x3a0a06, own: 0.62 }), apples = [ab, al].map((b) => { const m = new THREE.InstancedMesh(b.geometry(THREE), appleMat, AMAX); m.castShadow = true; m.frustumCulled = false; root.add(m); return m; });
  const AP = course.apples, ap = AP.map((q) => P(q.s, 0, q.y)), popT = new Float32Array(AP.length), popped = new Uint8Array(AP.length); let aFirst = 0;
  const crowd = (def.crowd || []).map((id, i) => ({ s: FIN + 9 + i * 2.6, id, crowd: true }));
  const npcs = [...def.npcs, ...crowd].map((q) => { const p = createPerson(THREE, q.id, { U, q: low ? 0.8 : 1 }), y = rawGround(q.s, -3), v = P(q.s, -3, y); p.group.position.set(...v); p.group.rotation.y = -tab(pa, q.s) - 2.0; p.group.scale.setScalar(1.12); p.group.visible = false; root.add(p.group); return { p, crowd: q.crowd, s: q.s, y, cheer: 0, all: p.all(['normal', 'happy']) }; });

  // ── 휴대폰용 발밑 그림자: 땅에 붙인 부드러운 원들을 한 장으로 합쳐, 가까운 것만 그린다
  let shade = null, shadeAt = [];
  if (low) {
    const list = [], RAD = { tree: 1.5, maple: 1.5, apple: 1.35, pine: 1.35, persimmon: 1.3, bush: 0.8, stone: 0.62, jar: 0.5, stook: 0.7 };
    for (const n in RAD) for (const e of kinds[n]?.list || []) if (e.lat > -16 && e.lat < 9) { const k = Math.hypot(e.m[0], e.m[1], e.m[2]); if (clearGap(e.s, RAD[n] * k + 0.1)) list.push([e.s, e.lat, RAD[n] * k, RAD[n] * k * 0.8, 0.4]); }
    course.obstacles.forEach((o, i) => { if (o.type !== 'puddle' && !o.move && !o.tide) list.push([o.s, 0, o.y0 > 0 ? 0.6 : o.w / 2 + 0.45, 2.1, o.y0 > 0 ? 0.22 : 0.42, i]); }); for (const q of [...def.npcs, ...crowd]) list.push([q.s, -3, 0.5, 0.42, 0.42]); list.sort((a, b) => a[0] - b[0]);
    const pos = [], col = [], idx = [], c = rgb(0x1d1830); for (const [s, l, rs, rl, a, ob] of list) { const o = pos.length / 3, y = (q, v) => (Math.abs(v) < 2.6 ? tab(baseT, q) + 0.045 : landY(q, v) + 0.09), v = (q, w, k) => { pos.push(...P(q, w, y(q, w))); col.push(...c, k); }; v(s, l, a); for (let k = 0; k < 20; k++) { const t = k % 10 / 10 * 6.283, r = k < 10 ? 0.55 : 1; v(s + Math.cos(t) * rs * r, l + Math.sin(t) * rl * r, k < 10 ? a * 0.72 : 0); } shadeAt.push({ s, i: idx.length, ob, o }); for (let k = 0; k < 10; k++) { const e = (k + 1) % 10, A = o + 1 + k, B = o + 1 + e; idx.push(o, B, A, A, B, B + 10, A, B + 10, A + 10); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); shade = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); shade.name = 'shade'; shade.frustumCulled = false; root.add(shade);
  }
  function landY(s, l) { let j = 1; while (j < LAT.length - 1 && LAT[j] < l) j++; const a = LAT[j - 1], b = LAT[j]; return lerp(ground(s, a), ground(s, b), (l - a) / (b - a)); } // 성긴 땅 면의 실제 높이
  function shadeShow(i, on) { const q = shadeAt.find((e) => e.ob === i); if (!q) return; const C = shade.geometry.attributes.color, a = course.obstacles[i].y0 > 0 ? 0.22 : 0.42; for (let k = 0; k < 11; k++) C.setW(q.o + k, on ? (k ? a * 0.72 : a) : 0); C.needsUpdate = true; } // 치워진 장애물의 그림자는 지운다

  // ── 기우기의 비구름: 그가 선 자리를 지나는 동안만 가랑비가 내린다
  const gu = def.npcs.find((q) => q.id === 'gu'), wet = (s) => (gu ? ss(gu.s - 60, gu.s - 38, s) * (1 - ss(gu.s + 48, gu.s + 74, s)) : 0), shine = (s) => (gu ? ss(gu.s + 60, gu.s + 84, s) * (1 - ss(gu.s + 105, gu.s + 160, s)) : 0);
  let rain = null, gloom = null, gloomY = 0; const rainU = { uT: U.t, uC: { value: new THREE.Vector3() }, uG: { value: new THREE.Vector3() }, uK: { value: 0 }, uDim: U.dim };
  if (gu) {
    const b = new Builder(17); for (const [x, y, z, r] of [[0, 0.1, 0, 0.62], [0.62, 0, 0.1, 0.46], [-0.64, 0.02, 0, 0.48], [0.25, 0.34, -0.1, 0.44], [-0.28, 0.3, 0.05, 0.42], [1.0, -0.06, 0, 0.28], [-1.02, -0.05, 0.05, 0.3], [0.1, -0.04, 0.34, 0.42]]) b.sph(x, y, z, r, r * 0.78, r, 0xd2d9e6, 0x8792aa, { d: 2, cn: [0, 0, 0], ck: 0.35, cy0: -0.4, cy1: 0.75, lump: 0.05, seed: x });
    gloom = new THREE.Mesh(b.geometry(THREE), solid); const p = P(gu.s, -3.1, rawGround(gu.s, -3) + 3.5); gloom.position.set(...p); gloom.rotation.y = -tab(pa, gu.s); gloomY = p[1]; root.add(gloom); rainU.uG.value.set(p[0], p[1] - 0.3, p[2]);
    const N = low ? 130 : 360, sd = [], tip = [], idx = []; for (let i = 0; i < N; i++) { const q = [R(), R(), R(), i % 5 ? 0 : 1], o = i * 4; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { sd.push(...q); tip.push(x, y, 0); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tip, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(sd, 4)); g.setIndex(idx);
    rain = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: rainU, vertexShader: `attribute vec4 seed; uniform float uT, uK; uniform vec3 uC, uG; varying float vA;
      void main(){ float loc = seed.w; vec3 box = mix(vec3(34.0,10.0,20.0), vec3(1.7,3.3,0.9), loc); vec3 c = mix(uC, uG - vec3(0.0,1.65,0.0), loc); vec3 p = seed.xyz*box; p.y -= uT*mix(9.0,4.5,loc)*(0.85+0.3*seed.x); p.x -= uT*0.8*(1.0-loc); p = mod(p - c*(1.0-loc), box) - box*0.5 + c;
      float h = mix(0.42, 0.16, loc), w = mix(0.011, 0.012, loc); vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); p += rt*position.x*w*(1.0-0.6*position.y) + vec3(-0.06*(1.0-loc), 1.0, 0.0)*h*position.y;
      float d = distance(p, cameraPosition); vA = (1.0-0.8*position.y)*uK*smoothstep(3.0,7.0,d)*mix(0.6,0.8,loc); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
      fragmentShader: 'varying float vA; uniform float uDim; void main(){ gl_FragColor = vec4(vec3(0.80,0.90,1.0)*(1.0-0.6*uDim), vA);\n#include <colorspace_fragment>\n}' })); rain.frustumCulled = false; rain.renderOrder = 20; root.add(rain);
  }

  // ── 새, 연기, 날리는 잎, 배
  const bb = new Builder(9); bb.path([[-0.62, 0.03, 0], [-0.3, 0, 0], [0.2, 0.0, 0], [0.55, 0.07, 0]], [[0.02, 0.09], [0.08, 0.09], [0.12, 0.12], [0.07, 0.07]], 10, 0xffffff); bb.path([[0.58, 0.07, 0], [0.8, 0.04, 0]], [0.04, 0.012], 7, 0xffb04a);
  for (const s of [-1, 1]) for (const fl of [false, true]) bb.grid(6, 3, (i, j) => { const t = i / 6, c = 0.3 * (1 - t * 0.75), x = 0.18 - t * t * 0.32; return [x - j / 3 * c * 1.3, 0.03 + 0.03 * Math.sin(j / 3 * 3.14), s * (0.06 + t * 1.2)]; }, (i) => mix(0xffffff, 0xaab4c8, ss(3, 6, i)), { flip: (s > 0) === fl, w: (i) => (i / 6) ** 1.3 });
  const birdMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x444a55 }); birdMat.onBeforeCompile = (sh) => { sh.uniforms.uT = U.t; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += sin(uT*7.0 + instanceMatrix[3].z*0.7)*0.55*color.a;'); };
  const NB = 9, birds = new THREE.InstancedMesh(bb.geometry(THREE), birdMat, NB); birds.frustumCulled = false; root.add(birds);
  const NS = low ? 4 : 7, sm = new Builder(10); sm.sph(0, 0, 0, 1, 0.9, 1, 0xffffff, 0xd9d4e4, { d: low ? 1 : 2, lump: 0.1 }); const smokeMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, emissive: 0x555560 });
  const CH = chimneys.map(([s, l, up, abs]) => ({ s, mist: abs !== undefined, p: P(s, l, abs ?? ground(s, l) + up) })), smoke = CH.length ? new THREE.InstancedMesh(sm.geometry(THREE), smokeMat, CH.length * NS) : null; if (smoke) { smoke.frustumCulled = false; root.add(smoke); }
  const LN = low ? 60 : 130, lp = [], ls = [], lc = [], li = []; for (let i = 0; i < LN; i++) { const q = [R(), R(), R()], c = rgb([0xffa53a, 0xf2603a, 0xffd65a, 0xff8fae][i % 4]), o = i * 7; for (let k = 0; k < 7; k++) { const a = k / 6 * 6.283, r = k === 6 ? 0 : 1; lp.push(Math.cos(a) * r * 1.1, k === 6 ? 0.25 : 0, Math.sin(a) * r * 0.62); ls.push(...q); lc.push(...c); if (k < 6) li.push(o + 6, o + k, o + (k + 1) % 6); } } // 둥근 잎
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('seed', new THREE.Float32BufferAttribute(ls, 3)); lg.setAttribute('tint', new THREE.Float32BufferAttribute(lc, 3)); lg.setIndex(li);
  const leafMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: U.t, uC: { value: new THREE.Vector3() }, uK: { value: 1 }, uL: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `attribute vec3 seed; attribute vec3 tint; uniform float uT, uK; uniform vec3 uC; varying vec3 vC;
      void main(){ vec3 box = vec3(34.0,11.0,26.0); vec3 p = seed*box; p.y -= uT*(0.9+seed.x*0.8); p.x += uT*(0.6+seed.z)+sin(uT*1.4+seed.y*30.0)*0.6; p.z += sin(uT*1.1+seed.x*20.0)*0.8;
      p = mod(p - uC, box) - box*0.5; float edge = smoothstep(0.5,0.4,abs(p.x)/box.x)*smoothstep(0.5,0.38,abs(p.z)/box.z);
      float a = uT*(2.0+seed.y*3.0)+seed.x*9.0; vec3 q = position*0.075*edge*step(seed.z, uK)*smoothstep(3.0,9.0,distance(p + uC, cameraPosition)); q = vec3(q.x*cos(a)-q.y*sin(a), q.x*sin(a)+q.y*cos(a), q.z); float b = a*0.7; q.yz = mat2(cos(b),-sin(b),sin(b),cos(b))*q.yz;
      vC = tint*(0.8+0.25*sin(a)); gl_Position = projectionMatrix*viewMatrix*vec4(p + uC + q, 1.0); }`,
    fragmentShader: 'varying vec3 vC; uniform vec3 uL; void main(){ gl_FragColor = vec4(vC*uL, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const leaves = new THREE.Mesh(lg, leafMat); leaves.frustumCulled = false; root.add(leaves);
  const millGeo = mills.length ? new Builder(14) : null; let mill = null; if (millGeo) { RANCH.blades(millGeo); mill = new THREE.InstancedMesh(millGeo.geometry(THREE), mat, mills.length); mill.frustumCulled = false; root.add(mill); }
  let boats = null, ship = null, boatAt = [];
  if (LAKE > -1e3 && !SEA) { // 백조 배와 유람선
    const b = new Builder(12); if (low) b.q = 0.6; A.swan(b); boatAt = [[-150, -48], [-118, -60], [-86, -44], [-60, -56], [-28, -50], [4, -62], [30, -48]].map(([s, l]) => P(FIN + s, l, LAKE)); boats = new THREE.InstancedMesh(b.geometry(THREE), solid, boatAt.length); boats.frustumCulled = false; root.add(boats); const c = new Builder(13); if (low) c.q = 0.6; A.cruise(c); ship = new THREE.Mesh(c.geometry(THREE), solid); ship.frustumCulled = false; root.add(ship);
  }

  // ── 하늘, 먼 산 겹겹, 뭉게구름: 카메라를 따라다닌다. 가장 먼 깊이로 마지막에 그려 가려진 곳은 칠하지 않는다
  const sky = new THREE.Group(); root.add(sky); const SEED = STAGE(def.id);
  const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 0.3, -1) }, big: { value: 0 }, uWet: { value: 0 }, uDim: U.dim };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position.z = gl_Position.w*0.999999; }',
    fragmentShader: `varying vec3 vD; uniform vec3 top, mid, hor, sun, dir; uniform float big, uDim, uWet;
      void main(){ vec3 d = normalize(vD); float h = d.y; vec3 c = mix(hor, mid, smoothstep(-0.02,0.2,h)); c = mix(c, top, smoothstep(0.14,0.62,h));
      float k = max(0.0, dot(d, normalize(dir))); c += sun*(pow(k,10.0)*0.22 + pow(k,60.0)*0.35)*(0.45+big*0.55); float r = mix(0.9994, 0.9982, big); c = mix(c, vec3(1.0,0.96,0.82), smoothstep(r-0.0005, r, k)*(1.0-uWet));
      gl_FragColor = vec4(mix(c, c*vec3(0.26,0.26,0.5), uDim),1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); dome.renderOrder = 10; dome.frustumCulled = false; sky.add(dome);
  const layer = () => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z = gl_Position.w*0.999999;'); }; m.customProgramCacheKey = () => 'sky'; return m; }, cb = new Builder(21);
const cloudAt = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + R() * 0.3, e = between(0.12, 0.44), r = 110, k = between(0.7, 1.4) * (0.6 + e); cloudAt.push({ a, i: cb.ni }); cb.in(Math.cos(a) * r, e * r, Math.sin(a) * r, () => { for (const [u, v, q] of [[-8.6, -0.5, 2.3], [8.8, -0.6, 2.2], [-5.4, 0.4, 3.3], [5.6, 0.2, 3.2], [-2.0, 2.0, 4.2], [2.6, 1.5, 3.8], [0, -0.4, 3.6]]) cb.sph(0, v, u * (i & 1 ? 1 : -1), 2.6, q * 0.88, q * 1.12, 0xffffff, 0xdcecfa, { d: 3, cy0: -3.4, cy1: 5.2 }); }, { ry: -a, s: k }); }
  { let n = 0, h = 0; const X = cb.idx, p = cb.pos, q = cb.nor; for (let i = 0; i < cb.ni; i += 3) { while (h < 12 && cloudAt[h].i === i) cloudAt[h++].i = n; let d = -1; for (let k = 0; k < 3; k++) { const a = X[i + k] * 3; d = Math.max(d, -(p[a] * q[a] + p[a + 1] * q[a + 1] + p[a + 2] * q[a + 2])); } if (d > 0) { X[n] = X[i]; X[n + 1] = X[i + 1]; X[n + 2] = X[i + 2]; n += 3; } } cb.ni = n; for (let i = 0; i < n; i += 3) cb.f(X[i], X[i + 1], X[i + 2]); cloudAt.total = n; } // 안에서 보이지 않는 뒷면은 버린다. 색인은 두 바퀴 이어 붙여 보이는 구름만 한 번에 그린다
  const cloudMat = layer(), cg = cb.geometry(THREE), clouds = new THREE.Mesh(cg, cloudMat); clouds.renderOrder = 11; clouds.frustumCulled = false; sky.add(clouds);
  const rings = [[0.2, 0.62, 5, 0.105, 1], [0.135, 0.42, 8, 0.12, 2], [0.085, 0.2, 12, 0.13, 3]].filter((_, i) => !low || i !== 1).map(([amp, haze, fq, ro, sd], L) => {
    const b = new Builder(80 + L), n = low ? 120 : 200, r = 100, H = (i) => { const a = i / n * 6.283, x = Math.cos(a) * fq * 0.55, z = Math.sin(a) * fq * 0.55; return r * amp * (0.24 + 0.85 * Math.pow(noise(x + sd * 9 + SEED, z + sd * 5), 1.2) + 0.3 * noise(x * 2.1 + SEED, z * 2.1 + sd)); };
    b.grid(n, 6, (i, j) => { const h = H(i % n); return [Math.cos(i % n / n * Math.PI * 2) * r, [h, h * 0.93, h * 0.74, h * 0.45, 0, -20, -45][j], Math.sin(i % n / n * Math.PI * 2) * r]; }, (i, j) => { const d = (H((i + 7) % n) - H((i + n - 7) % n)) / (r * amp) * 0.5, k = [1.1, 1.03, 0.95, 0.93, 0.98, 1, 1][j] - clamp(d, -0.2, 0.2) * 0.22 * (j < 4 ? 1 : 0); return [k, k, k]; }, { wrap: true, flip: true }); const m = new THREE.Mesh(b.geometry(THREE), layer()); m.material.side = THREE.DoubleSide; m.renderOrder = 12 + L; m.frustumCulled = false; sky.add(m); return { m, haze, ro };
  });

  // ── 컷신: 복동이 뒤에서 뻗는 방사형 빛과 속도선. 복동이보다 조금 먼 깊이에 놓는다
  const cineU = { uT: U.t, uK: { value: 0 }, uA: { value: 1 }, uZ: { value: 0 }, uC: { value: new THREE.Vector2() }, uFast: { value: 0 } };
  const cineG = new THREE.BufferGeometry(); cineG.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const cineMesh = new THREE.Mesh(cineG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: cineU, vertexShader: 'varying vec2 vP; uniform float uZ; void main(){ vP = position.xy; gl_Position = vec4(position.xy, uZ, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uT, uK, uA, uFast; uniform vec2 uC; float h(float x){ return fract(sin(x*127.1)*43758.5453); }
      void main(){ vec2 p = (vP-uC)*vec2(uA,1.0); float r = length(p), a = atan(p.y,p.x)/6.28318+0.5;
      float n = floor(a*96.0), f = fract(a*96.0)-0.5, k = h(n+floor(uT*18.0)*7.0); float line = step(0.62,k)*smoothstep(0.5,0.1,abs(f)/(0.35+k*0.65))*smoothstep(0.35+k*0.35,1.1+k*0.3,r);
      float ray = 0.5+0.5*sin(a*6.28318*14.0+uT*1.6); ray = smoothstep(0.35,0.95,ray)*smoothstep(1.7,0.1,r)*0.38; float glow = exp(-r*r*2.6)*0.4; float low = smoothstep(-0.62, 0.05, p.y);
      vec3 c = vec3(1.0,0.72,0.3)*(ray+glow) + vec3(1.0,0.93,0.75)*line*(0.12+0.5*uFast); gl_FragColor = vec4(c*uK*low, 1.0);
      #include <colorspace_fragment>
      }` })); cineMesh.frustumCulled = false; cineMesh.renderOrder = 50; cineMesh.visible = false; root.add(cineMesh);

  // ── 빛
  const sun = new THREE.DirectionalLight(0xffffff, 2.5), hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.3), SH = 30, oldFog = scene.fog;
  sun.castShadow = !low; sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 1, far: 170 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  root.add(sun, sun.target, hemi); scene.fog = new THREE.Fog(0xffffff, 70, 560);
  const spotMat = new THREE.MeshBasicMaterial({ color: 0x1d1830, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), spotG = new THREE.CircleGeometry(1, 28); spotG.rotateX(-Math.PI / 2); const spot = new THREE.Mesh(spotG, spotMat); spot.rotation.order = 'YXZ'; root.add(spot); const dogSpot = spot.clone(); dogSpot.material = spotMat; dogSpot.scale.set(0.62, 1, 0.3); dogSpot.visible = false; if (low) root.add(dogSpot); // 발밑 그림자: 점프 높이를 읽게 해 준다

  const tide = course.tides.length ? createTide(THREE, { root, course, mat: solid, low, P, ground: rawGround, sea: LAKE, ang: (s) => tab(pa, s) }) : null;
  const mate = def.mate ? createMate(course, def.mate) : null, crew = mate && createRacers(THREE, [def.mate.id], { low }); let mateOn = false; if (crew) root.add(crew.root);
  const night = U.night ? createNight(THREE, { root, sky, course, U, low, P, ang: (s) => tab(pa, s), layer }) : null;
  const KEYS = SOFT.TOD.map((k) => ({ ...k, ...Object.fromEntries(['top', 'mid', 'hor', 'sun', 'hs', 'hg', 'm', 'w'].map((n) => [n, new THREE.Color(k[n])])) }));
  const WARM = new THREE.Color(0xffdf9e), COOL = new THREE.Color(0xb8d0ff), BOUNCE = new THREE.Color(0xdcf4c4);
  const GREY = [0x7189a6, 0xa3b4c4, 0xd3dce2].map((c) => new THREE.Color(c));
  const Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), tc = new THREE.Color(), white = new THREE.Color(1, 1, 1), dir = new THREE.Vector3(), right = new THREE.Vector3(), upv = new THREE.Vector3(), Yup = new THREE.Vector3(0, 1, 0);
  const [T0, T1] = def.time || [0.2, 0.4]; let pos = -1e9, dimNow = 0, ka = KEYS[0], kb = KEYS[1], kt = 0; const C = (o, n) => o.copy(ka[n]).lerp(kb[n], kt);

  function update(g, dt, time, camera) {
    U.t.value = time; pos = Math.abs(g.s - pos) > 60 ? g.s : pos + (g.s - pos) * Math.min(1, dt * 2); const tod = lerp(T0, T1, clamp(pos / FIN));
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].t < tod) i++; ka = KEYS[i]; kb = KEYS[i + 1]; kt = ss(ka.t, kb.t, tod);
    C(skyU.top.value, 'top'); C(skyU.mid.value, 'mid'); C(skyU.hor.value, 'hor'); C(skyU.sun.value, 'sun'); C(sun.color, 'sun'); C(hemi.color, 'hs'); C(hemi.groundColor, 'hg');
    const el = lerp(ka.el, kb.el, kt), dusk = ss(0.67, 0.86, tod); sun.intensity = lerp(ka.si, kb.si, kt); hemi.intensity = lerp(ka.hi, kb.hi, kt);
    { const day = 1 - dusk * 0.75; sun.intensity *= 1.36; sun.color.lerp(WARM, 0.4 * day); hemi.intensity *= 0.86; hemi.color.lerp(COOL, 0.5 * day); hemi.groundColor.lerp(BOUNCE, 0.6 * day); } // 햇빛은 따뜻하게, 그늘은 푸르게
    const wt = wet(pos), sh = shine(pos); skyU.uWet.value = wt; // 기우기 곁의 가랑비와, 지나간 뒤 다시 드는 햇살
    if (gu) { if (wt > 0) { skyU.top.value.lerp(GREY[0], wt * 0.62); skyU.mid.value.lerp(GREY[1], wt * 0.7); skyU.hor.value.lerp(GREY[2], wt * 0.6); skyU.sun.value.multiplyScalar(1 - wt * 0.85); hemi.color.lerp(GREY[2], wt * 0.4); } sun.intensity *= 1 - wt * 0.55 + sh * 0.18; hemi.intensity *= 1 + wt * 0.12; skyU.sun.value.multiplyScalar(1 + sh * 0.7);
      rain.visible = wt > 0.01; rainU.uK.value = wt; rainU.uC.value.set(tab(px, g.s + 7), tab(baseT, g.s) + 4, tab(pz, g.s + 7)); gloom.visible = Math.abs(gu.s - g.s) < 90 && g.cine === undefined; gloom.position.y = gloomY + Math.sin(time * 1.4) * 0.07; }
    const c = g.cine; let dim = 0, ray = 0, fast = 0; if (c !== undefined) { const io = ss(0, g.cineFull ? 0.06 : 0.15, c) * (1 - ss(0.9, 1, c)); dim = 0.92 * io; ray = io * (g.cineFull ? lerp(0.22, 0.75, ss(0.24, 0.3, c)) : 1); fast = g.cineFull ? Math.max(0.35 * ss(0.42, 0.46, c), ss(0.68, 0.74, c)) : 1; }
    dimNow = c === undefined ? Math.max(0, dimNow - dt * 5) : dim; U.dim.value = dimNow;
    cineMesh.visible = ray > 0.01; if (cineMesh.visible) { V.set(tab(px, g.s), g.y + 1.1, tab(pz, g.s)); const dist = V.distanceTo(camera.position) + 1.9, e = camera.projectionMatrix.elements; cineU.uZ.value = Math.min(0.99999, (e[10] * -dist + e[14]) / dist); camera.updateMatrixWorld(); V.project(camera); cineU.uC.value.set(clamp(V.x, -0.8, 0.8), clamp(V.y, -0.8, 0.8)); cineU.uA.value = camera.aspect; cineU.uK.value = ray; cineU.uFast.value = fast; }
    skyU.big.value = dusk; skyU.dir.value.set(0.8, COAST ? lerp(-0.2, 0.13, ss(2.06, 2.36, tod)) : SEA ? -0.16 : lerp(0.62, 0.2, dusk), -0.72); // 하늘의 해: 진행 방향 왼쪽 앞
    scene.fog.color.copy(skyU.hor.value).lerp(skyU.mid.value, 0.5); scene.fog.near = 38 + dusk * 60; scene.fog.far = 270 + dusk * 700; U.dusk.value = dusk; U.sun.value.copy(skyU.dir.value); C(U.sky.value, 'w'); U.glint.value.copy(skyU.sun.value).multiplyScalar(0.55 + dusk * 1.1); leafMat.uniforms.uL.value.copy(sun.color).lerp(white, 0.4);
    const dk = 1 - dimNow * 0.7; cloudMat.color.copy(white).lerp(skyU.sun.value, 0.12 + dusk * 0.45).lerp(skyU.mid.value, 0.06 + dusk * 0.2).multiplyScalar(dk); scene.fog.color.multiplyScalar(dk);
    for (const r of rings) { C(tc, 'm'); r.m.material.color.copy(skyU.mid.value).lerp(skyU.hor.value, 0.2 + dusk * 0.3).lerp(tc, 1 - r.haze).multiplyScalar(dk); r.m.rotation.y = g.s * 0.00016 / r.ro * 0.6; }
    clouds.rotation.y = time * 0.0035 + g.s * 0.00006; sky.position.copy(camera.position); const sink = clamp((camera.position.y - (LAKE > -1e3 ? LAKE + 18 : tab(smT, g.s) + 4)) * 0.09, -1, 5) + (has('ridge') ? 7 : 0) + (SEA ? (weights(pos).cafe + W.coast) * 24 : 0); for (const r of rings) r.m.position.y = -sink * (0.5 + r.ro * 4);
    { // 화면에 들어오는 구름만
      camera.getWorldDirection(V); const yaw = Math.atan2(V.z, V.x), hw = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.max(camera.aspect, 0.8) * 1.25) + 0.3, seen = (k) => { const d = cloudAt[k % 12].a - clouds.rotation.y - yaw; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < hw; }, ix = (k) => cloudAt[k % 12].i + (k >= 12 ? cloudAt.total : 0);
      let a = 0; while (a < 12 && !(seen(a) && !seen(a + 11))) a++; let b = a; while (b < a + 12 && b < 24 && seen(b)) b++; clouds.visible = a < 12 && b > a; if (clouds.visible) cg.setDrawRange(ix(a), (b === 24 ? cloudAt.total * 2 : ix(b)) - ix(a)); }
    // 그림자 카메라: 플레이어를 따라가되 텍셀에 맞춰 떨림을 막는다
    dir.set(Math.cos(el) * lerp(0.36, 0.62, dusk), Math.sin(el), Math.cos(el) * lerp(0.8, 0.5, dusk)).normalize(); right.crossVectors(Yup, dir).normalize(); upv.crossVectors(dir, right); const tx = SH * 2 / sun.shadow.mapSize.x; V.set(tab(px, g.s + 7), tab(baseT, g.s), tab(pz, g.s + 7));
    const ru = V.dot(right), uu = V.dot(upv); V.addScaledVector(right, Math.round(ru / tx) * tx - ru).addScaledVector(upv, Math.round(uu / tx) * tx - uu); sun.target.position.copy(V); sun.position.copy(V).addScaledVector(dir, 80);
    fill(g.s, camera); if (LAKE < -1e3) waterMesh.visible = has('paddy') || has('forest') || G.some((q) => q[1] > g.s - 40 && q[0] < g.s + 200); for (const q of chunks) q.m.visible = q.b > g.s - 75 && q.a < g.s + VIEW + (low ? -15 : 20); for (const q of chunks) q.m.userData.lo = low ? q.a > g.s + 22 || q.b < g.s - 6 : q.a > g.s + 40 || q.b < g.s - 14;
    if (boats) { boats.visible = g.s > FIN - 560; if (boats.visible) { for (let k = 0; k < boatAt.length; k++) { const q = boatAt[k]; E.set(Math.sin(time * 0.9 + k) * 0.05, k * 1.7 + Math.sin(time * 0.1 + k) * 0.6, Math.sin(time * 1.2 + k * 2) * 0.04); Mx.compose(V.set(q[0] + Math.sin(time * 0.12 + k) * 4, q[1] + Math.sin(time * 1.3 + k) * 0.07, q[2]), Q.setFromEuler(E), Sc.setScalar(1.7)); boats.setMatrixAt(k, Mx); } boats.instanceMatrix.needsUpdate = true; }
      const s = clamp(g.s + 95 + Math.sin(time * 0.05) * 30, S0, S1), a = tab(ps, s); V.set(...P(s, -112, LAKE - 0.1)); ship.position.copy(V); ship.rotation.set(Math.sin(time * 0.8) * 0.015, -a + 0.12, Math.sin(time * 0.6) * 0.012); ship.scale.setScalar(1.5); }
    if (shade) { let a = 0, b = shadeAt.length, m; const cut = (v) => { a = 0; b = shadeAt.length; while (a < b) { m = (a + b) >> 1; if (shadeAt[m].s < v) a = m + 1; else b = m; } return a; }, i0 = cut(g.s - 14), i1 = cut(g.s + 62), I = (i) => shadeAt[i]?.i ?? shade.geometry.index.count; shade.geometry.setDrawRange(I(i0), I(i1) - I(i0)); shade.visible = i1 > i0;
      dogSpot.visible = !!g.dog && c === undefined; if (g.dog) { const s = g.dog.s, p = P(s, 0.5, course.height(s) + 0.05); dogSpot.position.set(...p); dogSpot.rotation.set(0, -tab(pa, s), Math.atan(course.slope(s))); } }
    if (gusts) blow(g, time, c !== undefined);
    if (night) { night.update(g, dt, time, camera, c !== undefined); dome.material.uniforms.big.value = 0; scene.fog.near = 30; scene.fog.far = 300; scene.fog.color.copy(skyU.mid.value).multiplyScalar(1 - dimNow * 0.7); }
    tide?.update(g, time, c !== undefined); if (mate) { const on = mateOn && c === undefined; crew.root.visible = on; if (on) crew.update([mate.update(g, dt)], course, dt, time); }
    if (carts.length) push(g, dt, time, c !== undefined);
    if (flocks.length) herd(g, dt, time, c !== undefined);
    if (mill) { let n = 0; for (const q of mills) if (q.s > g.s - 60 && q.s < g.s + VIEW) { E.set(0, q.ry, -(time * (q.v || 0.9) + q.a)); E.order = 'YXZ'; Mx.compose(V.set(q.p[0] - Math.sin(-q.ry) * 1.5 * q.k, q.p[1], q.p[2] + Math.cos(-q.ry) * 1.5 * q.k), Q.setFromEuler(E), Sc.setScalar(q.k)); E.order = 'XYZ'; mill.setMatrixAt(n++, Mx); } mill.count = n; mill.visible = n > 0; mill.instanceMatrix.needsUpdate = true; }
    for (const o of obs) { // 장애물
      const m = o.m; if (o.state === 3 || o.o.s < g.s - 22 || o.o.s > g.s + (low ? (g.dog ? 80 : 98) : 170) || (c !== undefined && Math.abs(o.o.s - g.s) < 7)) { m.visible = false; continue; } m.visible = true; m.userData.lo = o.o.s > g.s + 32;
      if (o.state === 1) { o.t += dt; o.vy -= 24 * dt; m.position.x += o.vx * dt; m.position.y += o.vy * dt; m.position.z += o.vz * dt; m.rotation.z -= o.w * dt; m.rotation.x -= o.w * 0.6 * dt; if (o.t > 1.6) o.state = 3; } // 튕겨 날아감
      else if (o.state === 2 && o.t < 1) { // 넘어짐
        o.t = Math.min(1, o.t + dt * 2.4); const k = 1 - (1 - o.t) ** 3, hop = Math.sin(o.t * 3.1416) * 0.5, q = Math.cos(o.ry), s = -Math.sin(o.ry);
        if (o.o.type === 'branch') { m.rotation.x = 0.5 * k; m.rotation.y = o.ry - 0.9 * k; m.position.y = o.y - 0.9 * k; } else if (o.o.type === 'banner' || o.o.type === 'spin') m.rotation.z = -1.5 * k; else { const f = 1.6 * k, l = -1.7 * k; m.position.set(o.x + q * f - s * l, o.y + hop + (o.o.type === 'hay' ? 0.1 : 0.05) * k, o.z + s * f + q * l); m.rotation.z = o.rz - 1.35 * k; m.rotation.x = -0.5 * k; }
      }
    }
    while (aFirst < AP.length && AP[aFirst].s < g.s - 14) aFirst++; while (aFirst > 0 && AP[aFirst - 1].s >= g.s - 14) aFirst--; let n = 0, nf = 0;
    for (let k = aFirst; k < AP.length && n < AMAX && nf < AMAX && AP[k].s < g.s + 120; k++) {
      if (c !== undefined && Math.abs(AP[k].s - g.s) < 8) continue; let sc = 1, up = Math.sin(time * 3 + k * 0.6) * 0.06; if (g.got[k]) { if (!popped[k]) { popped[k] = 1; popT[k] = 0; } popT[k] += dt; if (popT[k] > 0.2) continue; const q = popT[k] / 0.2; sc = (1 + q * 0.7) * (1 - q * q); up += q * 0.9; } else popped[k] = 0;
      const q = ap[k]; E.set(0.12, time * 2.6 + k * 0.5, 0.1); Mx.compose(V.set(q[0], q[1] + up, q[2]), Q.setFromEuler(E), Sc.setScalar(sc * 1.08)); if (AP[k].s < g.s + 26) apples[0].setMatrixAt(n++, Mx); else apples[1].setMatrixAt(nf++, Mx);
    }
    apples[0].count = n; apples[1].count = nf; for (const m of apples) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
    for (const q of npcs) if (q.crowd && g.status === 'finish') q.cheer = 1;
    for (const q of npcs) { q.p.group.visible = Math.abs(q.s - g.s) < (low ? 45 : 80); if (!q.p.group.visible) continue; q.cheer = Math.max(0, q.cheer - dt * 0.5); q.p.setMood(q.cheer > 0 || q.s - g.s < 24 ? 'happy' : 'normal'); q.p.update(time); q.p.group.position.y = q.y + Math.abs(Math.sin(time * 6 + q.s)) * 0.09 * Math.min(1, q.cheer); }
    for (let k = 0; k < NB; k++) { const r = Math.floor((k + 1) / 2) * 1.7, sd = k & 1 ? 1 : -1, w = (time * 0.018 + 0.2) % 1, s = g.s + lerp(-30, 170, w) - r, l = lerp(-34, -58, w) + sd * r, q = P(s, l, tab(smT, g.s) + 15 + Math.sin(time * 0.6 + k) * 0.7 + w * 6); E.set(0, -tab(pa, s) + 0.12, 0); Mx.compose(V.set(q[0], q[1], q[2]), Q.setFromEuler(E), Sc.setScalar(1.15)); birds.setMatrixAt(k, Mx); } birds.instanceMatrix.needsUpdate = true; birds.visible = !night && (!low || !g.dog); // 휴대폰에서 추격 중에는 배경 장식을 줄인다
    if (smoke) { let j = 0; for (let k = 0; k < CH.length; k++) { const h = CH[k]; if (h.s < g.s - 50 || h.s > g.s + 200) continue; for (let e = 0; e < NS; e++) { const t2 = (time * (h.mist ? 0.3 : 0.13) + e / NS + k * 0.31) % 1, q = h.p, s = (h.mist ? 0.5 + t2 * 1.3 : 0.25 + t2) * Math.min(1, (1 - t2) * 3) + 0.001; Mx.compose(h.mist ? V.set(q[0] + Math.sin(e * 2.4) * (0.5 + t2 * 2), q[1] + t2 * 1.2, q[2] + Math.cos(e * 2.4) * t2) : V.set(q[0] + t2 * t2 * 4 + Math.sin(time * 0.8 + e) * 0.2, q[1] + t2 * 7, q[2] - t2), Q.identity(), Sc.setScalar(s)); smoke.setMatrixAt(j++, Mx); } } smoke.count = j; smoke.visible = j > 0 && birds.visible; smoke.instanceMatrix.needsUpdate = true; }
    const w = weights(g.s); leafMat.uniforms.uC.value.set(tab(px, g.s + 6), tab(baseT, g.s) + 4.5, tab(pz, g.s + 6)); leafMat.uniforms.uK.value = 0.12 + 0.88 * w.forest + 0.12 * w.descent; leaves.visible = !night && c === undefined && (!low || w.forest + w.descent > 0.05);
    const h = course.height(g.s), air = Math.max(0, g.y - h), k2 = 1 / (1 + air * 0.16); spot.visible = !WD && !course.gapAt(g.s) && g.y > h - 0.5; spot.position.set(tab(px, g.s), h + 0.05, tab(pz, g.s)); spot.rotation.set(0, -tab(pa, g.s), Math.atan(course.slope(g.s))); spot.scale.set(0.95 * k2, 1, 0.34 * k2); spotMat.opacity = (low ? 0.42 : 0.3) * k2; if (warming) showAll();
  }
  function onEvent(e, g) {
    if (e.type === 'lamp') night?.lit(e.i);
    if (shade && (e.type === 'smash' || e.type === 'hit')) shadeShow(e.i, false);
    if ((e.type === 'smash' || e.type === 'hit') && (course.obstacles[e.i].move || course.obstacles[e.i].tide)) return;
    if (e.type === 'smash') { const o = obs[e.i], q = Math.cos(o.ry), s = -Math.sin(o.ry), f = g.v * 0.9 + 9, l = -9 - (e.i % 3) * 3; o.state = 1; o.t = 0; o.vx = q * f - s * l; o.vz = s * f + q * l; o.vy = 11 + (e.i % 4); o.w = 7 + (e.i % 3) * 2; }
    else if (e.type === 'hit') { obs[e.i].state = 2; obs[e.i].t = 0; } else if (e.type === 'npc') npcs[e.i].cheer = 2;
  }
  function reset(g) {
    night?.reset(g); mate?.reset();
    for (const f of flocks) f.off = 0; for (const f of carts) f.off = 0;
    for (const o of obs) { if (o.o.move || o.o.tide) continue; const gone = g.done[o.i] === 1 && !o.o.soft; o.state = gone ? 3 : 0; o.t = 0; o.m.position.set(o.x, o.y, o.z); o.m.rotation.set(0, o.ry, o.rz); o.m.visible = false; if (shade) shadeShow(o.i, !gone); }
    for (let i = 0; i < AP.length; i++) { popped[i] = g.got[i] ? 1 : 0; popT[i] = 1; } aFirst = 0; pos = g.s; dimNow = 0; for (const q of npcs) q.cheer = 0;
  }
  // 로딩 중에 한 번 불러 두면 숨은 것까지 모두 그려져 셰이더와 버퍼가 준비된다. 돌려준 함수를 부르면 원래대로 돌아간다
  let warming = false;
  function showAll() { root.traverse((o) => { o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && !o.count) o.count = 1; }); }
  function warm() {
    const keep = [], temp = new THREE.Group(); root.traverse((o) => keep.push([o, o.visible, o.frustumCulled, o.count]));
    for (const q of npcs) for (const g of q.all) { const m = new THREE.Mesh(g, q.p.mat); m.position.copy(q.p.group.position); temp.add(m); } root.add(temp); warming = true; showAll();
    return () => { if (!warming) return; warming = false; temp.removeFromParent(); for (const [o, v, f, n] of keep) { o.visible = v; o.frustumCulled = f; if (n !== undefined) o.count = n; } cp.set(1e9, 0, 0); };
  }
  function dispose() { for (const q of npcs) q.p.dispose(); tide?.dispose(); crew?.dispose(); for (const g of [...flockGeo, ...cartGeo, ...bannerCloth, ...Object.values(GEO)]) g.dispose(); sun.shadow.dispose(); sun.dispose(); hemi.dispose(); tex.dispose(); disposeTree(root); scene.fog = oldFog; }
  return { mate(on) { mateOn = on; }, update, onEvent, reset, warm, sun, dispose, setBright(v) { night?.setBright(v); } };
}
const STAGE = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 97; return h; }; // 스테이지마다 다른 산 모양
