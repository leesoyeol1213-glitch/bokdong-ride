// 순수 게임 규칙. DOM, three.js, Math.random, 시계 사용 금지 → 같은 입력이면 항상 같은 결과.
import { T, WIND, LAMP, TIDE } from './config.js';
import { wakes, blocks, rollAt, inWay, covered } from './sheep.js';

// tune: 자전거와 부품을 합친 수치(garage.js). 없으면 기본 수치
export function createState(c, from = 0, tune = T) {
  return {
    T: tune, old: false, // old: 점프대도 점프로 세던 첫 규칙. 그때 세운 기록을 되살릴 때만 켠다
    s: from, y: c.height(from), v: T.baseSpeed * 0.6, vy: 0, t: 0,
    grounded: true, jumps: 0, coyote: 0, buffer: 0, crouch: false, air: 0, flip: 0,
    held: false, boostHeld: false,
    hearts: T.hearts, inv: 0, gauge: 0, boost: 0,
    apples: 0, perfects: 0, combo: 0, bestCombo: 0, hits: 0, smashes: 0, near: 0, topSpeed: 0,
    got: new Uint8Array(c.apples.length),
    done: Uint8Array.from(c.obstacles, (o) => (o.s < from ? 2 : 0)), npc: Uint8Array.from(c.def.npcs, (q) => (q.s < from ? 1 : 0)),
    ai: 0, oi: 0, // 이미 지나친 사과·장애물은 건너뛰는 시작 위치
    dog: null, dogDone: !c.def.dog || from > c.def.dog.s,
    wake: c.movers.length ? new Float64Array(c.obstacles.length).fill(-1) : null, bumps: 0, push: 0, glides: 0, zone: -1, lamps: 0, lit: c.lamps.length ? Uint8Array.from(c.lamps, (s) => (s < from ? 2 : 0)) : null, /* 켠 등의 수, 등마다 1 켰음 2 지나침 */ // push: 이번에 뛰어 등바람에 밀린 거리, glides: 바람을 탄 횟수. 양이 움직이기 시작한 때, 양과 부딪힌 횟수
    cp: from, section: '', status: 'run',
    events: [],
  };
}
export const cloneState = (g) => ({ ...g, got: g.got.slice(), done: g.done.slice(), npc: g.npc.slice(), wake: g.wake && g.wake.slice(), lit: g.lit && g.lit.slice(), dog: g.dog && { ...g.dog }, events: [] });

function hurt(g, type, extra) {
  g.hearts--; g.hits++; g.combo = 0; g.inv = g.T.invuln; g.boost = 0;
  g.events.push({ type, ...extra });
  if (g.hearts <= 0) { g.status = 'over'; g.events.push({ type: 'gameover' }); }
}

// input: { jump: bool, crouch: bool, boost: bool } — 버튼이 눌려 있는지
export function step(g, input, c, dt) {
  const P = g.T; g.events.length = 0;
  if (g.status !== 'run') return g;
  g.t += dt;
  const press = input.jump && !g.held, release = !input.jump && g.held;
  g.held = input.jump; g.crouch = input.crouch;
  if (press) g.buffer = P.buffer; else g.buffer = Math.max(0, g.buffer - dt);
  g.inv = Math.max(0, g.inv - dt);

  if (input.boost && !g.boostHeld && g.gauge >= 100 && g.boost <= 0) {
    g.boost = P.boostTime; g.gauge = 0; g.v = Math.min(P.maxSpeed, g.v + 5); g.events.push({ type: 'boost' });
  }
  g.boostHeld = input.boost;
  if (g.boost > 0) { g.boost -= dt; if (g.boost <= 0) { g.boost = 0; g.inv = Math.max(g.inv, 0.5); g.events.push({ type: 'boostEnd' }); } }

  // 속도
  const m = g.grounded || g.coyote > 0 ? c.slope(g.s) : 0; // 공중에서는 쓰지 않는다
  if (g.grounded) {
    let target = P.baseSpeed - m * P.slopeGain;
    if (g.crouch) target += m < -0.05 ? -m * P.tuckGain : -P.tuckFlatPenalty;
    if (g.boost > 0) target += P.boostSpeed;
    g.v += (target - g.v) * Math.min(1, P.accel * dt);
  } else if (g.boost > 0) g.v += (P.baseSpeed + P.boostSpeed - g.v) * P.accel * dt * 0.5;
  g.v = Math.max(P.minSpeed, Math.min(P.maxSpeed, g.v));
  g.topSpeed = Math.max(g.topSpeed, g.v);

  // 점프
  if (g.grounded) { g.coyote = P.coyote; g.jumps = 0; } else g.coyote = Math.max(0, g.coyote - dt);
  if (g.buffer > 0) {
    if (g.coyote > 0 && g.jumps <= 0) {
      g.vy = Math.max(0, m * g.v) * 0.5 + P.jumpV; g.grounded = false; g.jumps = 1; g.coyote = 0; g.buffer = 0; g.air = 0;
      g.events.push({ type: 'jump' });
    } else if (!g.grounded && g.jumps < 0) { // 점프대나 언덕이 띄운 것은 점프로 세지 않는다: 직접 누른 첫 점프
      g.vy = Math.max(0, g.vy) * 0.5 + P.jumpV; g.jumps = 1; g.buffer = 0; g.events.push({ type: 'jump' });
    } else if (!g.grounded && g.jumps < 2) {
      g.vy = P.doubleV; g.jumps = 2; g.buffer = 0; g.flip = 1; g.events.push({ type: 'double' });
    }
  }
  if (release && !g.grounded && g.vy > 3 && g.jumps === 1) g.vy *= P.jumpCut;

  // 이동
  if (c.winds.length) { // 바람은 공중에 있을 때만 민다
    const w = g.grounded ? 0 : c.windAt(g.s), z = c.zoneAt(g.s); g.s += w * dt; if (w > 0) g.push += w * dt; if (z !== g.zone) { g.zone = z; if (z >= 0) g.events.push({ type: 'wind', dir: c.winds[z][2] }); }
  }
  g.s += g.v * dt;
  const gap = c.gapAt(g.s), h = c.height(g.s);
  if (g.grounded) {
    const vyFollow = m * g.v; // 노면을 따라가는 수직 속도
    const free = g.y + vyFollow * dt - 0.5 * P.gravity * dt * dt;
    if (gap || h < free - 0.004) { g.grounded = false; g.vy = vyFollow; g.y = free; g.air = 0; g.jumps = vyFollow > 1.5 && !g.old ? -1 : 0; } // 언덕이나 점프대에서 뜸(-1: 두 번 다 남음)
    else { g.y = h; g.vy = vyFollow; }
  } else {
    g.air += dt;
    if (g.flip > 0) g.flip = Math.max(0, g.flip - dt / 0.55);
    g.vy -= P.gravity * (g.crouch ? P.diveGravity : 1) * dt;
    g.y += g.vy * dt;
    if (!gap && g.y <= h) {
      if (g.y < h - 0.9) return fall(g, c);
      const m2 = c.slope(g.s), diff = Math.abs(Math.atan2(g.vy, g.v) - Math.atan(m2));
      const perfect = g.air >= P.perfectMinAir && diff < P.perfectAngle && m2 < P.perfectSlope;
      g.y = h; g.grounded = true; g.flip = 0;
      if (perfect) {
        g.perfects++; g.combo++; g.bestCombo = Math.max(g.bestCombo, g.combo);
        g.v = Math.min(P.maxSpeed, g.v + P.perfectSpeed); g.gauge = Math.min(100, g.gauge + P.gaugePerfect);
      } else if (g.air > P.perfectMinAir) g.combo = 0;
      g.events.push({ type: 'land', perfect, air: g.air, impact: Math.max(0, m2 * g.v - g.vy) });
      if (g.push >= WIND.ride) { g.glides++; g.events.push({ type: 'glide', n: g.glides }); }
      g.push = 0; g.vy = m2 * g.v; g.air = 0; g.jumps = 0;
    } else if (g.y < c.base(g.s) - 5) return fall(g, c);
  }

  // 사과
  const top = g.y + (g.crouch ? P.crouchH : P.standH);
  while (g.ai < c.apples.length && c.apples[g.ai].s < g.s - 2) g.ai++;
  for (let i = g.ai; i < c.apples.length; i++) {
    const p = c.apples[i];
    if (p.s > g.s + 2) break;
    if (!g.got[i] && Math.abs(p.s - g.s) < 1.1 && p.y > g.y - 0.7 && p.y < top + 0.7) {
      g.got[i] = 1; g.apples++; if (g.boost <= 0) g.gauge = Math.min(100, g.gauge + P.gaugeApple);
      g.events.push({ type: 'apple', i });
    }
  }
  if (g.lit) for (let i = 0; i < c.lamps.length; i++) { // 등
    const d = c.lamps[i] - g.s; if (g.lit[i] || d > LAMP.reach) continue; const b = c.base(c.lamps[i]);
    if (d < -LAMP.reach) g.lit[i] = 2; else if (top > b + LAMP.low && g.y < b + LAMP.high) { g.lit[i] = 1; g.lamps++; g.events.push({ type: 'lamp', i, n: g.lamps }); }
  }
  // 장애물
  // 높이는 복동이 바로 아래 노면에서 잰다. 그래야 비탈에서도 겉모습과 판정이 맞는다.
  if (g.wake) for (const i of c.movers) if (g.wake[i] < 0 && !g.done[i] && wakes(c.obstacles[i], g)) { g.wake[i] = g.t; g.events.push({ type: c.obstacles[i].roll ? 'cart' : 'sheep', i }); }
  if (c.tides.length) for (const [at, on] of [[0, 0], [TIDE.on, 1]]) { // 밀려올 때와 덮을 때를 알린다
    if (Math.floor((g.t - dt - at) / TIDE.every) !== Math.floor((g.t - at) / TIDE.every) && c.tides.some((o) => o.s > g.s - 4 && o.s < g.s + TIDE.hear)) g.events.push({ type: 'tide', on });
  }
  while (g.oi < c.obstacles.length && g.done[g.oi]) g.oi++;
  for (let i = g.oi; i < c.obstacles.length; i++) {
    const o = c.obstacles[i]; if (g.done[i]) continue;
    if (o.s - o.w / 2 - P.bodyHalf > g.s) break;
    const age = o.roll && g.wake[i] >= 0 ? g.t - g.wake[i] : 0, os = o.roll ? o.s + rollAt(age) : o.s, oh = c.base(g.s), dx = Math.abs(os - g.s), there = o.tide ? covered(g.t) : !o.move || (o.roll ? inWay(age) : g.wake[i] >= 0 && blocks(o.type, g.t - g.wake[i]));
    if (there && dx < o.w / 2 + P.bodyHalf && g.y < oh + o.y1 && top > oh + o.y0) {
      if (o.soft) { g.done[i] = 1; g.v *= 0.8; g.events.push({ type: 'splash', i }); }
      else if (g.boost > 0) { g.done[i] = 1; g.smashes++; g.events.push({ type: 'smash', i }); if (o.tide) g.events.push({ type: 'splash', i }); }
      else if (g.inv <= 0) { g.done[i] = 1; g.v = Math.max(P.minSpeed, g.v * P.hitSpeed); if (o.move) g.bumps++; if (o.tide) g.events.push({ type: 'splash', i }); hurt(g, 'hit', { i }); if (g.status !== 'run') return g; }
    } else if (g.s > os + o.w / 2 + P.bodyHalf) {
      g.done[i] = 2;
      const clear = o.y0 > 0 ? oh + o.y0 - top : g.y - (oh + o.y1);
      if (there && !o.soft && g.inv <= 0 && clear >= 0 && clear < 0.45) { g.near++; g.gauge = Math.min(100, g.gauge + P.gaugeNear); g.events.push({ type: 'near', i }); }
    }
  }
  // 강아지 추격
  const D = c.def.dog;
  if (!g.dogDone && !g.dog && g.s >= D.s) { g.dog = { s: g.s - D.lead }; g.events.push({ type: 'dogStart' }); }
  if (g.dog) {
    g.dog.s += P.dogBase * dt;
    if (g.s > D.end) { g.dog = null; g.dogDone = true; g.gauge = Math.min(100, g.gauge + 30); g.events.push({ type: 'dogEscape' }); }
    else if (g.dog.s > g.s - 1.2) { g.dog.s = g.s - D.lead; if (g.boost <= 0 && g.inv <= 0) { hurt(g, 'dogBite'); if (g.status !== 'run') return g; } }
  }
  // 지점 이벤트
  const N = c.def.npcs;
  for (let i = 0; i < N.length; i++) if (!g.npc[i] && g.s > N[i].s - 14 && g.s < N[i].s) { g.npc[i] = 1; g.events.push({ type: 'npc', i }); }
  for (const p of c.def.checkpoints) if (g.s >= p && p > g.cp) { g.cp = p; g.events.push({ type: 'checkpoint', s: p }); }
  const sec = c.sectionAt(g.s); if (sec.id !== g.section) { g.section = sec.id; g.events.push({ type: 'section', id: sec.id, name: sec.name }); }
  if (g.s >= c.finish) { g.status = 'finish'; g.events.push({ type: 'finish' }); }
  return g;
}

function fall(g, c) {
  const P = g.T;
  const gap = c.def.gaps.find((q) => g.s > q[0] - 1 && g.s < q[1] + 4);
  hurt(g, 'fall');
  if (g.status !== 'run') return g;
  g.s = (gap ? gap[1] : g.s) + 2; g.y = c.height(g.s) + 2.5; g.vy = 0; g.v = P.baseSpeed * 0.7;
  g.grounded = false; g.jumps = 0; g.air = 0; g.flip = 0; g.push = 0;
  if (g.dog) g.dog.s = g.s - c.def.dog.lead;
  g.events.push({ type: 'respawn' });
  return g;
}

export function missionDone(g, c) {
  const m = c.def.mission;
  return m.type === 'nohit' ? g.hits === 0 : m.type === 'sheep' ? g.bumps === 0 : m.type === 'time' ? g.t <= m.n : g[m.type] >= m.n; // near, smashes, glides, lamps
}
// 별: 완주 1개 + 사과 80% 1개 + 스테이지 임무 1개
export function grade(g, c) {
  const pct = g.apples / c.apples.length, par = c.def.par, mission = missionDone(g, c);
  const score = Math.max(0, Math.round(g.apples * 100 + g.perfects * 500 + g.near * 200 + g.smashes * 150 + Math.max(0, par * 1.4 - g.t) * 100 - g.hits * 1000));
  const p = pct * 60 + Math.min(1, Math.max(0, (par * 1.3 - g.t) / (par * 0.25))) * 40 - g.hits * 10;
  return { score, rank: p >= 84 ? 'S' : p >= 66 ? 'A' : p >= 42 ? 'B' : 'C', pct, mission, stars: 1 + (pct >= 0.8 ? 1 : 0) + (mission ? 1 : 0) };
}
