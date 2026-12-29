// 진행 저장. 저장이 막힌 브라우저에서도 게임은 된다.
import { BIKES, COST, cleanSave, encodeSave, decodeSave } from './garage.js';
import { RULES, carry } from './ghost.js';
const KEY = 'bokdong-ride-save';
let raw = null; try { raw = JSON.parse(localStorage.getItem(KEY)); } catch { /* 새로 시작 */ }
let data = cleanSave(raw);
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* 저장 불가 */ } };
// 스테이지별 내 최고 주행(고스트). 크기가 커서 따로 저장하고, 백업 코드에는 넣지 않는다
const GKEY = 'bokdong-ride-ghost'; let ghosts = {};
try { const d = JSON.parse(localStorage.getItem(GKEY)); if (d && d.runs && typeof d.runs === 'object') { if (d.rules === RULES) ghosts = d.runs; else for (const id in d.runs) { const q = d.runs[id], k = carry(id, { ...q, rules: q.old ? 1 : q.rules || d.rules }); if (k) { ghosts[id] = { ...q, ...k }; delete ghosts[id].old; } } } } catch { /* 없음 */ }
const writeGhosts = () => { try { localStorage.setItem(GKEY, JSON.stringify({ rules: RULES, runs: ghosts })); } catch { /* 저장 불가 */ } };
export const save = {
  ghost: (id) => ghosts[id] || null,
  keepGhost(id, run) { const o = ghosts[id], better = !o || run.steps < o.steps; if (better) { ghosts[id] = run; writeGhosts(); } return better; }, // run: { steps, bike, parts, log }
  sent(id) { if (ghosts[id]) { ghosts[id].sent = 1; writeGhosts(); } },
  dropWeeks(id) { for (const k in ghosts) if (/^w\d+$/.test(k) && k !== id) delete ghosts[k]; writeGhosts(); },
  unsend() { for (const k in ghosts) delete ghosts[k].sent; writeGhosts(); },
  get me() { return data.me || null; },
  setMe(me) { if (me) data.me = me; else delete data.me; write(); },
  stage: (id) => data.stages[id] || null,
  seen: (id) => !!data.seen[id],
  mark(id) { data.seen[id] = 1; write(); },
  record(id, r) { // 점수, 등급, 별은 각각 최고 기록을 남긴다
    const o = data.stages[id], isBest = !o || r.score > o.best, order = 'CBAS';
    data.stages[id] = { best: Math.max(r.score, o?.best || 0), rank: !o || order.indexOf(r.rank) > order.indexOf(o.rank) ? r.rank : o.rank, stars: Math.max(r.stars, o?.stars || 0) };
    write(); return { isBest, first: !o, best: data.stages[id].best, newStars: Math.max(0, r.stars - (o?.stars || 0)) };
  },
  get garage() { return { apples: data.apples, bike: data.bike, owned: [...data.owned], parts: { ...data.parts } }; },
  earn(n) { data.apples = Math.min(9999999, data.apples + Math.max(0, Math.floor(n))); write(); return data.apples; },
  equip(id) { if (!data.owned.includes(id)) return false; data.bike = id; write(); return true; },
  buyBike(id) {
    const b = BIKES.find((q) => q.id === id); if (!b || data.owned.includes(id) || data.apples < b.price) return false;
    data.apples -= b.price; data.owned.push(id); data.bike = id; write(); return true;
  },
  buyPart(id) {
    const lv = data.parts[id], cost = COST[lv]; if (cost === undefined || data.apples < cost) return false;
    data.apples -= cost; data.parts[id] = lv + 1; write(); return true;
  },
  code: () => encodeSave(data),
  restore(code) { const d = decodeSave(code); if (!d) return false; data = d; write(); return true; },
};
