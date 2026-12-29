// 진행 저장. 저장이 막힌 브라우저에서도 게임은 된다.
const KEY = 'bokdong-ride-save';
let data = { stages: {}, seen: {} };
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
try { const d = JSON.parse(localStorage.getItem(KEY)); data = { stages: obj(obj(d).stages), seen: obj(obj(d).seen) };
  for (const k in data.stages) { const r = data.stages[k]; if (!r || !Number.isFinite(r.best) || !Number.isFinite(r.stars) || !'SABC'.includes(r.rank || '-')) delete data.stages[k]; } } catch { /* 새로 시작 */ }
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* 저장 불가 */ } };
export const save = {
  stage: (id) => data.stages[id] || null,
  seen: (id) => !!data.seen[id],
  mark(id) { data.seen[id] = 1; write(); },
  record(id, r) { // 점수, 등급, 별은 각각 최고 기록을 남긴다
    const o = data.stages[id], isBest = !o || r.score > o.best, order = 'CBAS';
    data.stages[id] = { best: Math.max(r.score, o?.best || 0), rank: !o || order.indexOf(r.rank) > order.indexOf(o.rank) ? r.rank : o.rank, stars: Math.max(r.stars, o?.stars || 0) };
    write(); return { isBest, first: !o, best: data.stages[id].best };
  },
};
