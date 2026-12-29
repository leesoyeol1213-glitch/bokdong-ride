// 순수 게임 규칙. DOM, three.js, Math.random, 시계 사용 금지 → 같은 입력이면 항상 같은 결과.
import { T } from './config.js';

export function createState(c, from = 0) {
  return {
    s: from, y: c.height(from), v: T.baseSpeed * 0.6, vy: 0, t: 0,
    grounded: true, jumps: 0, coyote: 0, buffer: 0, crouch: false, air: 0, flip: 0,
    held: false, boostHeld: false,
    hearts: T.hearts, inv: 0, gauge: 0, boost: 0,
    apples: 0, perfects: 0, combo: 0, bestCombo: 0, hits: 0, smashes: 0, near: 0, topSpeed: 0,
    got: new Uint8Array(c.apples.length),
    done: Uint8Array.from(c.obstacles, (o) => (o.s < from ? 2 : 0)), npc: Uint8Array.from(c.def.npcs, (q) => (q.s < from ? 1 : 0)),
    ai: 0, oi: 0, // 이미 지나친 사과·장애물은 건너뛰는 시작 위치
    dog: null, dogDone: !c.def.dog || from > c.def.dog.s,
    cp: from, section: '', status: 'run',
    events: [],
  };
}
export const cloneState = (g) => ({ ...g, got: g.got.slice(), done: g.done.slice(), npc: g.npc.slice(), dog: g.dog && { ...g.dog }, events: [] });

function hurt(g, type, extra) {
  g.hearts--; g.hits++; g.combo = 0; g.inv = T.invuln; g.boost = 0;
  g.events.push({ type, ...extra });
  if (g.hearts <= 0) { g.status = 'over'; g.events.push({ type: 'gameover' }); }
}

// input: { jump: bool, crouch: bool, boost: bool } — 버튼이 눌려 있는지
export function step(g, input, c, dt) {
  g.events.length = 0;
  if (g.status !== 'run') return g;
  g.t += dt;
  const press = input.jump && !g.held, release = !input.jump && g.held;
  g.held = input.jump; g.crouch = input.crouch;
  if (press) g.buffer = T.buffer; else g.buffer = Math.max(0, g.buffer - dt);
  g.inv = Math.max(0, g.inv - dt);

  if (input.boost && !g.boostHeld && g.gauge >= 100 && g.boost <= 0) {
    g.boost = T.boostTime; g.gauge = 0; g.v = Math.min(T.maxSpeed, g.v + 5); g.events.push({ type: 'boost' });
  }
  g.boostHeld = input.boost;
  if (g.boost > 0) { g.boost -= dt; if (g.boost <= 0) { g.boost = 0; g.inv = Math.max(g.inv, 0.5); g.events.push({ type: 'boostEnd' }); } }

  // 속도
  const m = g.grounded || g.coyote > 0 ? c.slope(g.s) : 0; // 공중에서는 쓰지 않는다
  if (g.grounded) {
    let target = T.baseSpeed - m * T.slopeGain;
    if (g.crouch) target += m < -0.05 ? -m * T.tuckGain : -T.tuckFlatPenalty;
    if (g.boost > 0) target += T.boostSpeed;
    g.v += (target - g.v) * Math.min(1, T.accel * dt);
  } else if (g.boost > 0) g.v += (T.baseSpeed + T.boostSpeed - g.v) * T.accel * dt * 0.5;
  g.v = Math.max(T.minSpeed, Math.min(T.maxSpeed, g.v));
  g.topSpeed = Math.max(g.topSpeed, g.v);

  // 점프
  if (g.grounded) { g.coyote = T.coyote; g.jumps = 0; } else g.coyote = Math.max(0, g.coyote - dt);
  if (g.buffer > 0) {
    if (g.coyote > 0 && g.jumps === 0) {
      g.vy = Math.max(0, m * g.v) * 0.5 + T.jumpV; g.grounded = false; g.jumps = 1; g.coyote = 0; g.buffer = 0; g.air = 0;
      g.events.push({ type: 'jump' });
    } else if (!g.grounded && g.jumps < 2) {
      g.vy = T.doubleV; g.jumps = 2; g.buffer = 0; g.flip = 1; g.events.push({ type: 'double' });
    }
  }
  if (release && !g.grounded && g.vy > 3 && g.jumps === 1) g.vy *= T.jumpCut;

  // 이동
  g.s += g.v * dt;
  const gap = c.gapAt(g.s), h = c.height(g.s);
  if (g.grounded) {
    const vyFollow = m * g.v; // 노면을 따라가는 수직 속도
    const free = g.y + vyFollow * dt - 0.5 * T.gravity * dt * dt;
    if (gap || h < free - 0.004) { g.grounded = false; g.vy = vyFollow; g.y = free; g.air = 0; g.jumps = 0; } // 언덕에서 뜸
    else { g.y = h; g.vy = vyFollow; }
  } else {
    g.air += dt;
    if (g.flip > 0) g.flip = Math.max(0, g.flip - dt / 0.55);
    g.vy -= T.gravity * (g.crouch ? T.diveGravity : 1) * dt;
    g.y += g.vy * dt;
    if (!gap && g.y <= h) {
      if (g.y < h - 0.9) return fall(g, c);
      const m2 = c.slope(g.s), diff = Math.abs(Math.atan2(g.vy, g.v) - Math.atan(m2));
      const perfect = g.air >= T.perfectMinAir && diff < T.perfectAngle && m2 < T.perfectSlope;
      g.y = h; g.grounded = true; g.flip = 0;
      if (perfect) {
        g.perfects++; g.combo++; g.bestCombo = Math.max(g.bestCombo, g.combo);
        g.v = Math.min(T.maxSpeed, g.v + T.perfectSpeed); g.gauge = Math.min(100, g.gauge + T.gaugePerfect);
      } else if (g.air > T.perfectMinAir) g.combo = 0;
      g.events.push({ type: 'land', perfect, air: g.air, impact: Math.max(0, m2 * g.v - g.vy) });
      g.vy = m2 * g.v; g.air = 0; g.jumps = 0;
    } else if (g.y < c.base(g.s) - 5) return fall(g, c);
  }

  // 사과
  const top = g.y + (g.crouch ? T.crouchH : T.standH);
  while (g.ai < c.apples.length && c.apples[g.ai].s < g.s - 2) g.ai++;
  for (let i = g.ai; i < c.apples.length; i++) {
    const p = c.apples[i];
    if (p.s > g.s + 2) break;
    if (!g.got[i] && Math.abs(p.s - g.s) < 1.1 && p.y > g.y - 0.7 && p.y < top + 0.7) {
      g.got[i] = 1; g.apples++; if (g.boost <= 0) g.gauge = Math.min(100, g.gauge + T.gaugeApple);
      g.events.push({ type: 'apple', i });
    }
  }
  // 장애물
  // 높이는 복동이 바로 아래 노면에서 잰다. 그래야 비탈에서도 겉모습과 판정이 맞는다.
  while (g.oi < c.obstacles.length && g.done[g.oi]) g.oi++;
  for (let i = g.oi; i < c.obstacles.length; i++) {
    const o = c.obstacles[i]; if (g.done[i]) continue;
    if (o.s - o.w / 2 - T.bodyHalf > g.s) break;
    const oh = c.base(g.s), dx = Math.abs(o.s - g.s);
    if (dx < o.w / 2 + T.bodyHalf && g.y < oh + o.y1 && top > oh + o.y0) {
      if (o.soft) { g.done[i] = 1; g.v *= 0.8; g.events.push({ type: 'splash', i }); }
      else if (g.boost > 0) { g.done[i] = 1; g.smashes++; g.events.push({ type: 'smash', i }); }
      else if (g.inv <= 0) { g.done[i] = 1; g.v = Math.max(T.minSpeed, g.v * T.hitSpeed); hurt(g, 'hit', { i }); if (g.status !== 'run') return g; }
    } else if (g.s > o.s + o.w / 2 + T.bodyHalf) {
      g.done[i] = 2;
      const clear = o.y0 > 0 ? oh + o.y0 - top : g.y - (oh + o.y1);
      if (!o.soft && g.inv <= 0 && clear >= 0 && clear < 0.45) { g.near++; g.gauge = Math.min(100, g.gauge + T.gaugeNear); g.events.push({ type: 'near', i }); }
    }
  }
  // 강아지 추격
  const D = c.def.dog;
  if (!g.dogDone && !g.dog && g.s >= D.s) { g.dog = { s: g.s - D.lead }; g.events.push({ type: 'dogStart' }); }
  if (g.dog) {
    g.dog.s += T.dogBase * dt;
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
  const gap = c.def.gaps.find((q) => g.s > q[0] - 1 && g.s < q[1] + 4);
  hurt(g, 'fall');
  if (g.status !== 'run') return g;
  g.s = (gap ? gap[1] : g.s) + 2; g.y = c.height(g.s) + 2.5; g.vy = 0; g.v = T.baseSpeed * 0.7;
  g.grounded = false; g.jumps = 0; g.air = 0; g.flip = 0;
  if (g.dog) g.dog.s = g.s - c.def.dog.lead;
  g.events.push({ type: 'respawn' });
  return g;
}

export function missionDone(g, c) {
  const m = c.def.mission;
  return m.type === 'nohit' ? g.hits === 0 : m.type === 'time' ? g.t <= m.n : g[m.type] >= m.n; // perfects, near, smashes, bestCombo
}
// 별: 완주 1개 + 사과 80% 1개 + 스테이지 임무 1개
export function grade(g, c) {
  const pct = g.apples / c.apples.length, par = c.def.par, mission = missionDone(g, c);
  const score = Math.max(0, Math.round(g.apples * 100 + g.perfects * 500 + g.near * 200 + g.smashes * 150 + Math.max(0, par * 1.4 - g.t) * 100 - g.hits * 1000));
  const p = pct * 50 + Math.min(1, g.perfects / c.def.perfectPar) * 20 + Math.min(1, Math.max(0, (par * 1.3 - g.t) / (par * 0.25))) * 30 - g.hits * 10;
  return { score, rank: p >= 84 ? 'S' : p >= 66 ? 'A' : p >= 42 ? 'B' : 'C', pct, mission, stars: 1 + (pct >= 0.8 ? 1 : 0) + (mission ? 1 : 0) };
}
