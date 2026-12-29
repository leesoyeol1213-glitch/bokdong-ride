// 주행 기록: 누른 버튼만 적어 두면 sim.js가 똑같이 되살린다. 게임과 서버(server/)가 함께 쓰는 순수 규칙.
// 물리나 코스를 바꾸면 옛 기록이 어긋나므로 RULES를 1 올린다(tests/ghost.test.mjs가 알려 준다).
import { DT } from './config.js';
import { buildCourse } from './course.js';
import { STAGES, RANKED } from './stages.js';
import { createState, step } from './sim.js';
import { BIKES, COST, PARTS, tune } from './garage.js';

export const RULES = 2, MAX_STEPS = 120 * 300, MAX_LOG = 24000;
export const bitsOf = (i) => (i.jump ? 1 : 0) | (i.crouch ? 2 : 0) | (i.boost ? 4 : 0);
export function createLog() { // 같은 버튼이 이어진 길이로 줄여 적는다: 버튼(0~7) + 스텝 수(36진수)
  const runs = []; let b = -1, n = 0, steps = 0;
  const flush = () => { if (n) runs.push(b + n.toString(36)); };
  return { push(v) { if (v !== b) { flush(); b = v; n = 0; } n++; steps++; }, get steps() { return steps; }, text: () => runs.concat(n ? b + n.toString(36) : []).join('.') };
}
export function readLog(text) { // 잘못된 기록이면 null
  if (typeof text !== 'string' || !text || text.length > MAX_LOG) return null;
  const runs = []; let total = 0;
  for (const q of text.split('.')) { if (!/^[0-7][0-9a-z]{1,4}$/.test(q)) return null; const n = parseInt(q.slice(1), 36); if (!n) return null; total += n; runs.push([+q[0], n]); }
  return total <= MAX_STEPS ? runs : null;
}
const courses = {};
export const courseOf = (id) => { const d = STAGES.find((q) => q.id === id); return d ? (courses[id] ||= buildCourse(d)) : null; };
export const levels = (parts = {}) => PARTS.map((p) => parts[p.id] || 0);
export const partsOf = (a) => Object.fromEntries(PARTS.map((p, i) => [p.id, a[i]]));
export const validRig = (bike, a) => BIKES.some((b) => b.id === bike) && Array.isArray(a) && a.length === PARTS.length && a.every((n) => Number.isInteger(n) && n >= 0 && n <= COST.length);

// 기록을 한 스텝씩 되살리는 고스트
export function createGhost(course, run) {
  const runs = readLog(run.log); if (!runs || !validRig(run.bike, run.parts)) return null;
  const g = createState(course, 0, tune(run.bike, partsOf(run.parts))), inp = { jump: false, crouch: false, boost: false }; g.old = !!run.old; let i = 0, left = runs[0][1], steps = 0;
  return { g, get steps() { return steps; }, get ended() { return i >= runs.length || g.status !== 'run'; },
    step() {
      if (i >= runs.length || g.status !== 'run') return false;
      const b = runs[i][0]; inp.jump = !!(b & 1); inp.crouch = !!(b & 2); inp.boost = !!(b & 4); step(g, inp, course, DT); steps++;
      if (--left === 0) { i++; if (i < runs.length) left = runs[i][1]; } return true;
    } };
}
// 처음부터 끝까지 다시 달려 완주한 스텝 수를 돌려준다. 완주가 아니면 0
export function verify(stage, run) {
  const c = courseOf(stage); if (!c) return 0; const h = createGhost(c, run); if (!h) return 0;
  while (h.step()); return h.g.status === 'finish' ? h.steps : 0;
}
// 바로 앞 규칙의 기록 잇기: 새 규칙으로 완주하면 그대로, 아니면 그때 규칙(old)으로 되살린다. 둘 다 안 되면 null
export function carry(id, run) { const s = isWeek(id) ? weekStage(id).id : id; for (const old of [0, 1]) { const steps = verify(s, { ...run, old }); if (steps) return { steps, old }; } return null; }
// 1m마다 언제 지났는지. 달리는 중에 몇 초 앞섰는지 보여 줄 때 쓴다
export function splits(course, run) {
  const h = createGhost(course, run), at = new Float32Array(Math.ceil(course.finish) + 2).fill(Infinity); let k = 0;
  if (h) while (h.step()) while (k < at.length && k <= h.g.s) at[k++] = h.steps * DT;
  return at;
}
// ── 주간 대결: 한국 시간 월요일 0시마다 코스가 바뀌고, 모두 강화 없는 첫바람으로 달린다 ──
const DAY = 86400e3, WEEK = 7 * DAY, MON = 4 * DAY - 9 * 3600e3; // 1970-01-05 월요일 0시(한국)
export const weekOf = (t) => 'w' + Math.floor((t - MON) / WEEK), WEEK_RIG = { bike: 'first', parts: PARTS.map(() => 0) };
export const isWeek = (id) => /^w\d{1,6}$/.test(id), weekStage = (id) => STAGES[+id.slice(1) % RANKED], weekEnd = (id) => MON + (+id.slice(1) + 1) * WEEK;
export const weekLeft = (id, t) => { const h = Math.max(0, weekEnd(id) - t) / 3600e3; return h >= 24 ? `${Math.floor(h / 24)}일 남음` : h >= 1 ? `${Math.floor(h)}시간 남음` : '곧 끝나요'; };
export const clock2 = (steps) => { const c = Math.round(steps * DT * 100); return `${Math.floor(c / 6000)}:${String(Math.floor(c % 6000 / 100)).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`; };
export const cleanName = (s) => { const n = String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim(); return /^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 _]{1,8}$/.test(n) ? n : null; };
