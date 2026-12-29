// 진행 저장. 저장이 막힌 브라우저에서도 게임은 된다.
import { BIKES, COST, cleanSave, encodeSave, decodeSave } from './garage.js';
const KEY = 'bokdong-ride-save';
let raw = null; try { raw = JSON.parse(localStorage.getItem(KEY)); } catch { /* 새로 시작 */ }
let data = cleanSave(raw);
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* 저장 불가 */ } };
export const save = {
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
