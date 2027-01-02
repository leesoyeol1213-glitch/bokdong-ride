// 스테이지 데이터(stages.js)를 달릴 수 있는 길로 바꾼다. s = 출발점부터 길을 따라간 수평 거리(m).
import { CART, OBSTACLES, WIND } from './config.js';

const smooth = (t) => t * t * (3 - 2 * t);

export function buildCourse(def) {
  const K = def.knots, n = K.length;
  const m = K.map((k, i) => {
    if (i === 0 || i === n - 1) return 0;
    const a = (k[1] - K[i - 1][1]) / (k[0] - K[i - 1][0]);
    const b = (K[i + 1][1] - k[1]) / (K[i + 1][0] - k[0]);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  // 점프대를 뺀 지형 높이
  let last = 0;
  function base(s) {
    if (s <= K[0][0]) return K[0][1];
    if (s >= K[n - 1][0]) return K[n - 1][1];
    let i = last; while (K[i][0] >= s && i > 0) i--; while (K[i + 1][0] < s) i++; last = i; // 직전 구간부터 찾기
    const h = K[i + 1][0] - K[i][0], t = (s - K[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * K[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * K[i + 1][1] + (t3 - t2) * h * m[i + 1];
  }
  const R = def.ramps;
  function height(s) { // 점프대 포함 노면 높이
    let y = base(s);
    for (let i = 0; i < R.length; i++) { const r = R[i]; if (s >= r.s && s < r.s + r.len) y += r.h * ((s - r.s) / r.len) * Math.sqrt((s - r.s) / r.len); }
    return y;
  }
  const slope = (s) => (height(s) - height(s - 0.2)) / 0.2;
  const G = def.gaps;
  const gapAt = (s) => { for (let i = 0; i < G.length; i++) if (s > G[i][0] && s < G[i][1]) return G[i]; return null; };

  const WZ = def.winds || []; // 바람 자리: [시작, 끝, 1(등바람) | -1(맞바람)]
  const zoneAt = (s) => { for (let i = 0; i < WZ.length; i++) if (s > WZ[i][0] && s < WZ[i][1]) return i; return -1; }, windAt = (s) => { const i = zoneAt(s); return i < 0 ? 0 : WZ[i][2] * WIND.push; };

  // 평면 경로: 1m 간격 표
  const S0 = -80, N = def.length + 200, px = [], pz = [], pa = [];
  const curv = (s) => {
    const B = def.bends;
    if (s <= B[0][0]) return B[0][1];
    for (let i = 0; i < B.length - 1; i++) if (s < B[i + 1][0]) return B[i][1] + (B[i + 1][1] - B[i][1]) * smooth((s - B[i][0]) / (B[i + 1][0] - B[i][0]));
    return B[B.length - 1][1];
  };
  let x = S0, z = 0, a = 0;
  for (let i = 0; i <= N; i++) { px.push(x); pz.push(z); pa.push(a); x += Math.cos(a); z += Math.sin(a); a += curv(S0 + i); }
  // 길 위 s, 오른쪽으로 lat m, 노면에서 up m 떨어진 점의 3D 좌표
  function pose(s, lat = 0, up = 0) {
    const f = Math.min(N - 1.001, Math.max(0, s - S0)), i = Math.floor(f), t = f - i;
    const ang = pa[i] + (pa[i + 1] - pa[i]) * t;
    return {
      x: px[i] + (px[i + 1] - px[i]) * t - Math.sin(ang) * lat,
      y: base(s) + up,
      z: pz[i] + (pz[i + 1] - pz[i]) * t + Math.cos(ang) * lat,
      ang,
    };
  }

  const obstacles = def.obstacles.map(([type, s]) => ({ type, s, ...OBSTACLES[type] }));
  // 사과: 점프 궤적과 장애물 위를 따라 배치해서 길잡이 역할
  const apples = [];
  const near = (s) => obstacles.some((o) => (o.roll ? s > o.s - 6 && s < o.s + CART.meet + 10 : Math.abs(o.s - s) < o.w / 2 + 9)) || def.gaps.some((g) => s > g[0] - 11 && s < g[1] + 7);
  for (const o of obstacles) {
    if (o.soft) continue; const at = o.s + (o.roll ? CART.meet : 0); // 손수레는 만나는 자리 위에
    for (let i = -2; i <= 2; i++) {
      const up = o.y0 > 0 ? 0.6 : o.y1 + 0.75 + 0.7 * (1 - (i * i) / 4);
      apples.push({ s: at + i * 1.7, up });
    }
  }
  for (const g of def.gaps) {
    const w = g[1] - g[0], c = (g[0] + g[1]) / 2, k = Math.round(w / 2.2);
    for (let i = 0; i <= k; i++) { const u = i / k * 2 - 1; apples.push({ s: c + u * w / 2, up: 1.5 + (w > 9 ? 2.0 : 1.2) * (1 - u * u) }); }
  }
  for (let s = 25; s < def.length - 60; s += 34) for (let i = 0; i < 5; i++) { const q = s + i * 2.2; if (!near(q)) apples.push({ s: q, up: 0.9 }); }
  for (let i = apples.length - 1; i >= 0; i--) if (apples[i].s > def.length - 102) apples.splice(i, 1); // 결승선 뒤는 먹을 수 없다
  if (def.wide) apples.length = 0; // 배틀 코스의 사과는 battle.js가 줄마다 놓는다
  const lamps = def.lamps || []; // 뛰어서 치면 켜지는 등
  for (const s of lamps) if (!near(s)) { for (let i = apples.length - 1; i >= 0; i--) if (Math.abs(apples[i].s - s) < 8) apples.splice(i, 1); for (let i = -2; i <= 2; i++) apples.push({ s: s + i * 1.9, up: 1.5 + 0.8 * (1 - i * i / 4) }); }
  apples.sort((p, q) => p.s - q.s);
  for (const p of apples) p.y = base(p.s) + p.up;

  const sectionAt = (s) => { let r = def.sections[0]; for (const q of def.sections) if (s >= q.s) r = q; return r; };
  const movers = obstacles.flatMap((o, i) => (o.move && !o.tide ? [i] : [])), tides = obstacles.filter((o) => o.tide); // 양처럼 스스로 움직이는 것, 박자에 맞춰 밀려오는 파도
  return { def, zoneAt, windAt, winds: WZ, lamps, movers, tides, base, height, slope, gapAt, pose, obstacles, apples, sectionAt, length: def.length, finish: def.length - 100 };
}
