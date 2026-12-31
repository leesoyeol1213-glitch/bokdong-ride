// 배틀 모드 규칙: 8명, 5줄, 아이템. three.js 없이 돌아가고 같은 입력과 씨앗이면 늘 같은 결과가 나온다.
import { B, DT } from './config.js';

export const ITEMS = {
  apple: { name: '충주 사과', tip: '각성해서 확 달려요!' }, fish: { name: '고등어 미사일', tip: '앞사람에게 날아가요' }, dog: { name: '누룽지', tip: '가까운 자전거를 물어요' }, jar: { name: '장독', tip: '내 뒤에 내려놓기' },
  banner: { name: '현수막', tip: '뒤쪽 세 줄 막기' }, cloud: { name: '먹구름', tip: '앞선 모두가 느려져요' }, basket: { name: '소쿠리', tip: '한 번 막아 줘요' }, gayageum: { name: '가야금', tip: '주변 모두 휘청!' },
};
const WEIGHT = [ // 등수가 낮을수록 센 아이템
  { jar: 34, basket: 25, banner: 18, apple: 15, dog: 8 }, { apple: 21, jar: 17, fish: 22, dog: 8, banner: 15, basket: 17 },
  { apple: 29, fish: 24, dog: 10, gayageum: 12, banner: 10, cloud: 14 }, { apple: 40, fish: 20, dog: 8, cloud: 20, gayageum: 12 },
];
export const PRIZE = [120, 90, 75, 60, 50, 40, 30, 20];
export const laneX = (l) => (l - (B.lanes - 1) / 2) * B.laneW;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), NONE = { move: 0, jump: false, item: false };
const rand = (w) => { w.seed = (w.seed + 0x6d2b79f5) | 0; let t = Math.imul(w.seed ^ w.seed >>> 15, 1 | w.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ids: 선수 순서대로. humans: 사람이 모는 선수 번호. level: AI 솜씨 0~1
export function createBattle(course, { ids, humans = [0], seed = 1, level = 0.6 }) {
  const w = { t: -B.countdown, seed: seed | 0, course, riders: [], things: [], boxes: [], apples: [], order: [], events: [], nid: 1, left: ids.length };
  const grid = ids.map((_, i) => i); for (let i = grid.length - 1; i > 0; i--) { const j = Math.floor(rand(w) * (i + 1)); [grid[i], grid[j]] = [grid[j], grid[i]]; } // 출발 자리는 뽑기
  ids.forEach((id, i) => { const g = grid[i], front = g < 4, lane = front ? [0, 1, 3, 4][g] : [0, 2, 3, 4][g - 4], s = front ? 6 : 2.4;
    w.riders.push({ i, id, human: humans.includes(i), s, lane, x: laneX(lane), v: 0, y: course.height(s), vy: 0, grounded: true, buf: 0, stun: 0, safe: 0, boost: 0, slow: 0, shield: 0, slip: 0, rest: 0, kick: 0, mean: 0.08 + rand(w) * 0.3, item: null, roll: 0, item2: null, roll2: 0, /* item2: 아껴 둔 아이템 */ apples: 0, time: 0, rank: i + 1, hits: 0, lastBy: -1, skill: clamp(level + (rand(w) - 0.5) * 0.3, 0.15, 1), think: rand(w) * 0.3, hold: 0, jumpAt: -1 }); });
  for (let s = 95; s < course.finish - 60; s += B.boxEvery) if (!course.def.ramps.some((r) => s > r.s - 14 && s < r.s + 26)) for (let l = 0; l < B.lanes; l++) w.boxes.push({ s, lane: l, x: laneX(l), back: 0 }); // 다섯 줄 모두
  for (let s = 45; s < course.finish - 40; s += 39) { const l = Math.floor(rand(w) * B.lanes); for (let k = 0; k < 5; k++) { const q = s + k * 2.4; if (!w.boxes.some((b) => Math.abs(b.s - q) < 5)) w.apples.push({ s: q, lane: l, x: laneX(l), back: 0 }); } }
  rank(w); return w;
}
function rank(w) {
  w.order = w.riders.slice().sort((a, b) => (a.time && b.time ? a.time - b.time || a.i - b.i : a.time ? -1 : b.time ? 1 : b.s - a.s || a.i - b.i)); w.order.forEach((r, k) => { r.rank = k + 1; });
}
const emit = (w, type, r, o) => w.events.push({ type, who: r?.i, ...o });
const up = (w, r) => r.y - w.course.height(r.s), racing = (r) => !r.time;
function hurt(w, r, by, kind) { // 맞았을 때. 소쿠리가 있으면 대신 부서진다
  if (r.safe > 0 || r.time) return false;
  if (r.shield > 0) { r.shield = 0; r.safe = 0.6; emit(w, 'block', r, { by, kind }); return false; }
  r.stun = B.stunT; r.safe = B.stunT + B.safeT; r.boost = 0; r.hits++; r.lastBy = by; emit(w, 'hurt', r, { by, kind }); return true;
}
function use(w, r) {
  const k = r.item; if (!k || r.roll > 0 || r.stun > 0 || r.time) return; r.item = r.item2; r.roll = r.roll2; r.item2 = null; r.roll2 = 0; const ahead = w.order[r.rank - 2];
  emit(w, 'use', r, { item: k });
  if (k === 'apple') { r.boost = B.boostT; r.slow = 0; }
  else if (k === 'basket') r.shield = B.shieldT;
  else if (k === 'jar') w.things.push({ id: w.nid++, type: 'jar', s: r.s - B.dropBack, x: laneX(r.lane), lane: r.lane, by: r.i, life: B.jarLife });
  else if (k === 'banner') { const a = clamp(r.lane - 1, 0, B.lanes - 3); w.things.push({ id: w.nid++, type: 'banner', s: r.s - B.dropBack, x: laneX(a + 1), lane: a + 1, by: r.i, life: B.bannerLife, age: 0 }); }
  else if (k === 'cloud') { for (const o of w.riders) if (o.rank < r.rank && racing(o)) { if (o.shield > 0) { o.shield = 0; emit(w, 'block', o, { by: r.i, kind: 'cloud' }); } else { o.slow = B.slowT; emit(w, 'rain', o, { by: r.i }); } } }
  else if (k === 'gayageum') w.things.push({ id: w.nid++, type: 'wave', s: r.s, x: r.x, by: r.i, life: B.waveT });
  else if (k === 'fish') { if (ahead && racing(ahead)) { w.things.push({ id: w.nid++, type: 'fish', s: r.s + 1.4, x: r.x, by: r.i, to: ahead.i, life: B.fishT, v: r.v + 6 }); emit(w, 'chased', ahead, { by: r.i, kind: 'fish' }); } else r.boost = Math.max(r.boost, 0.9); } // 1등이면 고등어가 끌어 준다
  else if (k === 'dog') w.things.push({ id: w.nid++, type: 'dog', s: r.s + 1, x: clamp(r.x + (r.lane < 2 ? 0.9 : -0.9), laneX(0), laneX(B.lanes - 1)), by: r.i, to: -1, life: B.dogT, bites: B.dogBites, wait: 0.35 });
}
const taken = (w, r, lane, gap = 1.75) => w.riders.find((o) => o !== r && racing(o) && o.lane === lane && Math.abs(o.s - r.s) < gap);
// 옆줄로. 누가 있으면 어깨로 밀어낸다. 밀린 사람이 또 옆 사람을 밀고(도미노), 길가에 몰려 갈 곳이 없으면 자리는 지키지만 크게 느려진다
function shift(w, r, dir) {
  const to = r.lane + dir; if (to < 0 || to >= B.lanes || r.stun > 0) return false;
  const o = taken(w, r, to, B.reach); if (o && !shove(w, r, o, dir)) { r.kick = -dir * B.kick * 0.6; return false; }
  r.lane = to; return true;
}
function shove(w, r, o, dir) {
  if (o.rest > 0) { emit(w, 'bump', r, { to: o.i }); return false; } // 막 밀린 사람은 잠깐 버틴다
  const on = o.lane + dir, wall = on < 0 || on >= B.lanes, next = wall ? null : taken(w, o, on, B.reach), ok = !wall && (!next || (next !== r && shove(w, o, next, dir)));
  o.rest = B.shoveRest; o.kick = dir * B.kick * (ok ? 0.5 : 0.8); o.v *= ok ? B.shoveSlow : B.slamSlow; if (ok) o.lane = on;
  r.v = Math.min(Math.max(r.v, B.cruise + 3), r.v + B.shoveGain); emit(w, ok ? 'shove' : 'slam', r, { to: o.i }); return ok;
}

// ── AI: 사람처럼 늦게 보고 가끔 놓친다
const seen = (r, t) => ((t.id * 7919 + r.i * 104729) % 1000) / 1000 < 0.45 + r.skill * 0.5;
function danger(w, r, lane) {
  let c = 0; const x = laneX(lane), look = 6 + r.v * 0.75;
  for (const t of w.things) { const d = t.s - r.s; if (d < 0.5 || d > look || !seen(r, t)) continue; if (t.type === 'jar' && t.lane === lane) c += 5; if (t.type === 'banner' && Math.abs(t.x - x) < B.laneW * 1.5) c += 9; }
  for (const o of w.riders) { const d = o.s - r.s; if (o !== r && racing(o) && o.lane === lane && d > 0 && d < 4 && o.v < r.v - 0.5) c += 2.5; }
  if (!r.item2) { const b = w.boxes.find((q) => q.lane === lane && !q.back && q.s > r.s + 1 && q.s < r.s + 34); if (b) c -= 2.2; }
  for (const o of w.riders) { const d = o.s - r.s; if (o !== r && o.lane === lane && d > B.slipNear && d < B.slipFar) c -= 0.5; }
  return c;
}
function brain(w, r, dt) {
  const out = { move: 0, jump: false, item: false }; if (w.t < 0) return out;
  if (r.jumpAt >= 0 && (r.jumpAt -= dt) < 0) { out.jump = true; r.jumpAt = -1; }
  for (const t of w.things) if (seen(r, t) && r.jumpAt < 0 && r.grounded && r.saw !== t.id) {
    if (t.type === 'jar' && t.lane === r.lane && t.s > r.s && t.s - r.s < r.v * 0.24 + 0.6) { r.saw = t.id; out.jump = true; }
    if ((t.type === 'dog' && t.to === r.i && Math.abs(r.s - t.s) < 2.6) || (t.type === 'fish' && t.to === r.i && r.s - t.s < 4)) { r.saw = t.id; if (rand(w) < (t.type === 'dog' ? 0.45 + r.skill * 0.35 : 0.15 + r.skill * 0.3)) r.jumpAt = (1 - r.skill) * 0.2 * rand(w); }
    if (t.type === 'wave' && t.by !== r.i && Math.abs(t.s - r.s) < B.waveR && t.life < 0.42) { r.saw = t.id; if (rand(w) < 0.4 + r.skill * 0.4) r.jumpAt = (1 - r.skill) * 0.5 * rand(w); }
  }
  if ((r.think -= dt) > 0) return out; r.think = 0.16 + (1 - r.skill) * 0.3 * rand(w);
  let best = danger(w, r, r.lane) - 0.4, dir = 0; for (const d of rand(w) < 0.5 ? [-1, 1] : [1, -1]) { const l = r.lane + d; if (l < 0 || l >= B.lanes) continue; const c = danger(w, r, l) + (taken(w, r, l, B.reach) ? (w.t > 3 && rand(w) < r.mean * (0.5 + r.skill * 0.5) ? -3 : 2.5) : 0); /* 성깔(mean)에 따라 일부러 밀친다 */ if (c < best) { best = c; dir = d; } } out.move = dir;
  if (r.item && r.roll <= 0) { // 쓸 만한 때를 조금 기다린다
    r.hold += 0.25; const near = (f, a, b) => w.riders.some((o) => o !== r && racing(o) && f(o) && Math.abs(o.s - r.s) > a && Math.abs(o.s - r.s) < b);
    const good = r.item === 'jar' ? near((o) => o.s < r.s && o.lane === r.lane, 2, 14) : r.item === 'banner' ? near((o) => o.s < r.s, 1.5, 20) : r.item === 'gayageum' ? near(() => true, 0, 16) : r.item === 'fish' ? r.rank > 1 && w.order[r.rank - 2].s - r.s < 40 : r.item === 'dog' ? near(() => true, 0, B.dogR - 3) : r.item === 'apple' ? r.slow > 0 || r.hold > 0.8 : r.item === 'basket' ? w.things.some((t) => (t.type === 'dog' || t.type === 'fish') && t.to === r.i) || r.hold > 2 : true;
    if ((good && r.hold > 0.5 + (1 - r.skill)) || r.hold > (r.item2 ? 2.5 : 5)) { out.item = true; r.hold = 0; }
  }
  return out;
}

// inputs: { 선수 번호: { move: -1|0|1, jump, item } } 한 스텝 동안 막 누른 것
export function stepBattle(w, inputs = {}, dt = DT) {
  w.events.length = 0; const was = w.t; w.t += dt; const C = w.course;
  if (w.t < 0) { if (Math.ceil(-was) !== Math.ceil(-w.t) || was === -B.countdown) emit(w, 'count', null, { n: Math.ceil(-w.t) }); return w; }
  if (was < 0) emit(w, 'go');
  const men = w.riders.filter((r) => r.human && racing(r)), mine = men.length && { s: men.reduce((a, r) => a + r.s, 0) / men.length }; // 컴퓨터는 사람들 근처에서 달린다
  for (const r of w.riders) {
    const inp = r.human && !r.time && !r.auto ? inputs[r.i] || NONE : brain(w, r, dt);
    for (const k of ['rest', 'stun', 'safe', 'boost', 'slow', 'shield', 'buf']) if (r[k] > 0) r[k] = Math.max(0, r[k] - dt);
    if (r.roll > 0 && (r.roll -= dt) <= 0) { r.roll = 0; emit(w, 'got', r, { item: r.item }); }
    if (r.roll2 > 0 && (r.roll2 -= dt) <= 0) { r.roll2 = 0; emit(w, 'got', r, { item: r.item2 }); }
    if (inp.move && !r.time) shift(w, r, inp.move); if (inp.item) use(w, r); if (inp.jump) r.buf = B.buffer;
    // 속도
    const front = w.riders.find((o) => o !== r && racing(o) && o.lane === r.lane && o.s - r.s > B.slipNear && o.s - r.s < B.slipFar); r.slip = clamp(r.slip + (front && r.grounded ? dt : -dt * 2), 0, B.slipT);
    let want = B.cruise - C.slope(r.s) * B.slope + (r.slip >= B.slipT ? B.slipV : 0);
    if (!r.human) { want += (r.skill - 0.6) * 1.6; if (mine) want *= 1 + clamp((mine.s - r.s) / 500, -B.catchUp, B.catchUp); }
    if (r.boost > 0) want = Math.max(want, B.boostV); if (r.slow > 0) want *= B.slowK; if (r.stun > 0) want = B.stunV; if (r.time) want = 9;
    r.v += (want - r.v) * (1 - Math.exp(-(r.boost > 0 ? 5 : r.stun > 0 ? 7 : r.slow > 0 ? 4 : B.accel) * dt));
    const x = laneX(r.lane); r.x += clamp(x - r.x, -B.laneRate * dt, B.laneRate * dt) + r.kick * dt; r.kick *= Math.exp(-14 * dt); r.x = clamp(r.x, laneX(0) - 0.45, laneX(B.lanes - 1) + 0.45);
    r.s += r.v * dt; if (r.s > C.finish + 70) { r.s = C.finish + 70; r.v = 0; }
    // 위아래
    const h = C.height(r.s);
    if (r.grounded) { const vg = (h - r.y) / dt, fall = r.y + r.vy * dt - 0.5 * B.gravity * dt * dt; if (r.vy > 1.5 && fall > h + 0.004) { r.grounded = false; r.y = fall; r.vy -= B.gravity * dt; } else { r.y = h; r.vy = clamp(vg, -12, 9); } if (r.buf > 0 && r.stun <= 0) { r.grounded = false; r.vy = Math.max(0, r.vy * 0.5) + B.jumpV; r.buf = 0; emit(w, 'jump', r); } }
    else { r.vy -= B.gravity * dt; r.y += r.vy * dt; if (r.y <= h) { const air = -r.vy; r.y = h; r.vy = 0; r.grounded = true; emit(w, 'land', r, { impact: air }); } }
    if (!r.time && r.s >= C.finish) { r.time = w.t; w.left--; emit(w, 'finish', r, { rank: w.riders.filter((q) => q.time).length }); }
  }
  // 앞사람을 뚫고 지나가지 못한다. 부스터는 옆으로 밀어낸다
  for (const r of w.riders) for (const o of w.riders) if (o !== r && racing(r) && racing(o) && o.lane === r.lane && r.grounded && o.grounded && o.s >= r.s && o.s - r.s < 1.7 && (o.s > r.s || o.i < r.i) && Math.abs(o.x - r.x) < 0.7) {
    if ((r.boost > 0 || r.slip >= B.slipT || o.stun > 0) && o.rest <= 0) { const d = o.lane <= 1 ? 1 : o.lane >= 3 ? -1 : o.i % 2 ? 1 : -1; for (const k of [d, -d]) { const l = o.lane + k; if (l >= 0 && l < B.lanes && !taken(w, o, l)) { shove(w, r, o, k); break; } } } // 뒤에서 힘을 받아 들이받기
    if (o.lane === r.lane) { r.v = Math.min(r.v, o.v); r.s = Math.min(r.s, Math.max(r.s - 0.05, o.s - 1.7)); }
  }
  rank(w);
  for (const b of w.boxes) { if (b.back > 0) { b.back = Math.max(0, b.back - dt); continue; } let r = null; for (const q of w.order) if (racing(q) && Math.abs(q.s - b.s) < 0.9 && Math.abs(q.x - b.x) < (r ? Math.abs(r.x - b.x) : B.boxX) && up(w, q) < 1.7) r = q; if (!r) continue; // 가장 가까이 지나는 사람이 먹는다
    b.back = B.boxBack; emit(w, 'box', r, { s: b.s, x: b.x });
    if (!r.item2) { const T = WEIGHT[r.rank === 1 ? 0 : r.rank <= 3 ? 1 : r.rank <= 6 ? 2 : 3]; let k = rand(w) * Object.values(T).reduce((a, v) => a + v, 0); for (const id in T) if ((k -= T[id]) < 0) { if (r.item) { r.item2 = id; r.roll2 = B.rollT; } else { r.item = id; r.roll = B.rollT; r.hold = 0; } break; } } }
  for (const a of w.apples) { if (a.back > 0) { a.back = Math.max(0, a.back - dt); continue; } for (const r of w.riders) if (r.human && racing(r) && Math.abs(r.s - a.s) < 0.8 && Math.abs(r.x - a.x) < 0.6 && up(w, r) < 1.3) { r.apples++; a.back = 1e9; emit(w, 'apple', r, { s: a.s, x: a.x }); } }
  for (const t of w.things) {
    t.life -= dt;
    if (t.type === 'jar') for (const r of w.riders) if (t.life > 0 && racing(r) && Math.abs(r.s - t.s) < 0.75 && Math.abs(r.x - t.x) < 0.62 && up(w, r) < 0.85) { t.life = 0; emit(w, 'break', r, { s: t.s, x: t.x, kind: 'jar' }); hurt(w, r, t.by, 'jar'); }
    if (t.type === 'banner') { t.age += dt; for (const r of w.riders) if (t.life > 0 && racing(r) && Math.abs(r.s - t.s) < 0.7 && Math.abs(r.x - t.x) < B.laneW * 1.45 && up(w, r) < B.bannerH) { t.life = 0; emit(w, 'break', r, { s: t.s, x: t.x, kind: 'banner' }); hurt(w, r, t.by, 'banner'); } }
    if (t.type === 'wave') { const o = w.riders[t.by]; t.s = o.s; t.x = o.x; if (t.life <= 0) { emit(w, 'wave', o); for (const r of w.riders) if (r !== o && racing(r) && Math.abs(r.s - o.s) < B.waveR) { if (up(w, r) > 0.35) emit(w, 'dodge', r, { by: t.by, kind: 'wave' }); else hurt(w, r, t.by, 'wave'); } } }
    if (t.type === 'fish') { const r = w.riders[t.to]; t.v += (r.v + B.fishV - t.v) * Math.min(1, dt * 4); t.s += t.v * dt; t.x += clamp(r.x - t.x, -B.fishX * dt, B.fishX * dt); if (r.time) t.life = 0; // 천천히 휘므로 막판에 줄을 바꾸거나 뛰면 피한다
      if (t.life > 0 && t.s >= r.s - 0.6) { t.life = 0; if (Math.abs(t.x - r.x) > 0.65 || up(w, r) > B.fishH) emit(w, 'dodge', r, { by: t.by, kind: 'fish' }); else hurt(w, r, t.by, 'fish'); } }
    if (t.type === 'dog') { // 주인 곁을 달리다가 가까운 자전거를 문다. 한 번 달려들거나 시간이 지나면 돌아간다
      const own = w.riders[t.by]; t.wait = Math.max(0, t.wait - dt); let r = t.to >= 0 ? w.riders[t.to] : null; if (r && (r.time || r.safe > 0 || Math.abs(r.s - t.s) > B.dogR * 1.4)) { r = null; t.to = -1; }
      if (!r && t.wait <= 0) { for (const o of w.riders) if (o !== own && racing(o) && o.safe <= 0 && Math.abs(o.s - t.s) < B.dogR && (!r || Math.abs(o.s - t.s) < Math.abs(r.s - t.s))) r = o; if (r) { t.to = r.i; emit(w, 'chased', r, { by: t.by, kind: 'dog' }); } }
      const g = r || own, ds = g.s + (r ? 0 : 1) - t.s, x = r ? r.x : clamp(own.x + (own.lane < 2 ? 0.9 : -0.9), laneX(0), laneX(B.lanes - 1)); t.s += (g.v + clamp(ds * 5, -B.dogV, B.dogV)) * dt; t.x += clamp(x - t.x, -B.dogX * dt, B.dogX * dt);
      if (r && Math.abs(r.s - t.s) < 0.75 && Math.abs(r.x - t.x) < 0.5) { if (up(w, r) > 0.45) { emit(w, 'dodge', r, { by: t.by, kind: 'dog' }); r.safe = Math.max(r.safe, 0.8); } else hurt(w, r, t.by, 'dog'); t.to = -1; t.wait = 0.5; if (--t.bites <= 0) t.life = 0; } }
  }
  w.things = w.things.filter((t) => t.life > 0); return w;
}

// ── 온라인: 서버가 경기 모습을 통째로 보내고, 받은 쪽은 같은 씨앗으로 만든 경기에 덮어쓴다
const F = ['s', 'lane', 'x', 'v', 'y', 'vy', 'grounded', 'buf', 'stun', 'safe', 'boost', 'slow', 'shield', 'slip', 'rest', 'kick', 'item', 'roll', 'item2', 'roll2', 'apples', 'time', 'hits', 'lastBy', 'think', 'hold', 'jumpAt', 'saw', 'auto'];
const thin = (v) => (typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : typeof v === 'boolean' ? +v : v ?? null);
export const pack = (w) => ({
  t: thin(w.t), z: w.seed, d: w.nid, r: w.riders.map((r) => F.map((k) => thin(r[k]))), g: w.things.map((t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, thin(v)]))),
  b: w.boxes.flatMap((b, i) => (b.back > 0 ? [[i, thin(b.back)]] : [])), a: w.apples.flatMap((a, i) => (a.back > 0 ? [i] : [])),
});
export function unpack(w, p) {
  w.t = p.t; w.seed = p.z; w.nid = p.d; w.events.length = 0; w.things = p.g.map((t) => ({ ...t }));
  w.riders.forEach((r, i) => { F.forEach((k, j) => { r[k] = p.r[i][j]; }); r.grounded = !!r.grounded; r.auto = !!r.auto; });
  for (const b of w.boxes) b.back = 0; for (const [i, v] of p.b) w.boxes[i].back = v; for (const a of w.apples) a.back = 0; for (const i of p.a) w.apples[i].back = 1e9;
  w.left = w.riders.filter(racing).length; rank(w); return w;
}
