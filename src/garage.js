// 자전거 가게: 자전거, 부품, 값, 보상, 백업 코드. 순수 규칙만 둔다(DOM, 저장소 사용 금지).
// 성능은 config.js의 손맛 수치 T를 조금 바꾼 사본이다. 값을 바꾸면 npm test와 bot.mjs --bikes로 코스가 깨지지 않는지 확인할 것.
import { T } from './config.js';

export const COST = [150, 300, 500, 800, 1200]; // 단계별 부품 값(사과)
export const PARTS = [
  { id: 'wheel', name: '바퀴', text: '평지에서 더 빨라요', add: { baseSpeed: 0.25 } },
  { id: 'gear', name: '기어', text: '속도가 더 빨리 붙어요', add: { accel: 0.09 } },
  { id: 'frame', name: '프레임', text: '부딪혀도 덜 느려져요', add: { hitSpeed: 0.05 } },
  { id: 'basket', name: '사과 바구니', text: '부스터가 더 빨리 차요', add: { gaugeApple: 0.3 } },
];
// look: 도장 색과 장식(rider.js). bars: 가게에 보이는 성격(1~5)
export const BIKES = [
  { id: 'first', name: '첫바람', price: 0, text: '처음 그 마음 그대로. 무엇이든 무난해요', bars: [3, 3, 3, 3], add: {},
    look: { main: 0x4fb4ee, dark: 0x2b7fc4, fork: 0x9bdcff, band: 0xffffff, rim: 0xeef2f8, spark: [0xffc84a, 0xf09a1c] } },
  { id: 'sparrow', name: '참새', price: 900, text: '작고 가벼워요. 넘어져도 금방 다시 붙어요', bars: [3, 5, 2, 3], add: { accel: 0.4, hitSpeed: -0.05 },
    look: { main: 0x8a4b2f, dark: 0x4f2c22, fork: 0xfff3dc, band: 0xfff3dc, rim: 0xfff3dc, spark: [0xff9a5a, 0xe2603a], thin: true, wings: true } },
  { id: 'nurungji', name: '누룽지호', price: 1500, text: '노릇노릇 단단해요. 부딪혀도 끄떡없어요', bars: [2, 3, 5, 3], add: { hitSpeed: 0.2, invuln: 0.5, baseSpeed: -0.2 },
    look: { main: 0xf0b13c, dark: 0xb57328, fork: 0xffe39a, band: 0x9a5b2c, rim: 0x9a5b2c, spark: [0xf7d796, 0xe5a94f], fat: true, basket: true } },
  { id: 'skipper', name: '물수제비', price: 2400, text: '통통 튀어 올라요. 퍼펙트 착지가 더 짜릿해요', bars: [3, 3, 2, 5], add: { jumpV: 0.5, doubleV: 0.5, perfectSpeed: 1.2, gaugePerfect: 5, hitSpeed: -0.05 },
    look: { main: 0x27b8a4, dark: 0x137a78, fork: 0xc8fff2, band: 0xffffff, rim: 0xc8fff2, spark: [0xffffff, 0x8fe6da], fender: true } },
  { id: 'sunset', name: '노을살', price: 4000, text: '제일 빨라요. 대신 천천히 속도가 붙어요', bars: [5, 1, 3, 4], add: { baseSpeed: 0.7, maxSpeed: 2, boostSpeed: 2, accel: -0.25 },
    look: { main: 0xff7a3d, dark: 0x8a3fa0, fork: 0xffc24d, band: 0xffe08a, rim: 0x8a3fa0, spark: [0xffe08a, 0xff7a3d], aero: true } },
];
export const BARS = ['속도', '가속', '튼튼', '점프']; // bars의 순서
export const bikeOf = (id) => BIKES.find((b) => b.id === id) || BIKES[0];

// 자전거와 부품을 합친 손맛 수치
export function tune(id, parts = {}) {
  const P = { ...T }, put = (add, n) => { for (const k in add) P[k] += add[k] * n; };
  put(bikeOf(id).add, 1); for (const p of PARTS) put(p.add, parts[p.id] || 0);
  P.hitSpeed = Math.min(0.85, P.hitSpeed); return Object.freeze(P);
}

// 완주 보상: 이번에 모은 사과 + 첫 완주 100 + 새로 얻은 별마다 50
export const reward = ({ apples, first, newStars }) => apples + (first ? 100 : 0) + newStars * 50;

// ── 저장 형식 ──
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), int = (v, hi) => (Number.isFinite(v) ? Math.max(0, Math.min(hi, Math.floor(v))) : 0);
export function cleanSave(raw) { // 어떤 값이 들어와도 게임이 되는 저장으로 고친다
  const d = obj(raw), out = { stages: {}, seen: {}, apples: 0, bike: 'first', owned: ['first'], parts: {} };
  for (const [k, r] of Object.entries(obj(d.stages))) if (r && Number.isFinite(r.best) && Number.isFinite(r.stars) && ['S', 'A', 'B', 'C'].includes(r.rank)) out.stages[k] = { best: int(r.best, 1e7), rank: r.rank, stars: int(r.stars, 3) };
  for (const k in obj(d.seen)) if (d.seen[k]) out.seen[k] = 1;
  if (d.apples === undefined) for (const r of Object.values(out.stages)) out.apples += 100 + r.stars * 50; // v0.3에서 온 친구: 지난 완주와 별도 쳐준다
  else out.apples = int(d.apples, 9999999);
  if (Array.isArray(d.owned)) for (const b of BIKES) if (b.price && d.owned.includes(b.id)) out.owned.push(b.id);
  if (out.owned.includes(d.bike)) out.bike = d.bike;
  for (const p of PARTS) out.parts[p.id] = int(obj(d.parts)[p.id], COST.length);
  const me = obj(d.me); if (/^[\w-]{22,64}$/.test(me.key) && typeof me.name === 'string' && me.name.length <= 8) out.me = { key: me.key, name: me.name, id: String(me.id || '') }; // 랭킹 신분
  return out;
}
const sum = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 46656).toString(36).padStart(3, '0'); };
export function encodeSave(d) {
  const body = btoa(JSON.stringify([Object.entries(d.stages).map(([k, r]) => [k, r.best, r.rank, r.stars]), Object.keys(d.seen), d.apples, d.bike, d.owned, PARTS.map((p) => d.parts[p.id] || 0), d.me ? [d.me.key, encodeURIComponent(d.me.name), d.me.id] : 0])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `BR1.${body}.${sum(body)}`;
}
export function decodeSave(code) { // 틀린 코드면 null. 카톡이 넣은 줄바꿈이나 앞뒤 글은 무시한다
  const m = String(code).replace(/\s+/g, '').match(/BR1\.([\w-]+)\.([0-9a-z]{3})/); if (!m || sum(m[1]) !== m[2]) return null;
  try {
    const [st, seen, apples, bike, owned, parts, me] = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')));
    return cleanSave({ stages: Object.fromEntries(st.map(([k, best, rank, stars]) => [k, { best, rank, stars }])), seen: Object.fromEntries(seen.map((k) => [k, 1])), apples, bike, owned, parts: Object.fromEntries(PARTS.map((p, i) => [p.id, parts[i]])), me: me ? { key: me[0], name: decodeURIComponent(me[1]), id: me[2] } : undefined });
  } catch { return null; }
}
