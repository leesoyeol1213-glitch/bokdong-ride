// 랭킹 서버와 이야기한다. 서버 주소가 없거나 인터넷이 끊겨도 게임은 그대로 된다.
import { SERVER } from './config.js';
import { RULES } from './ghost.js';
import { save } from './save.js';
export const base = (typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('server')) || SERVER; // ?server= 는 시험용(내 PC에서만)
export const online = !!base;
async function call(path, body) { // 실패하면 { error }를 돌려준다
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
  try { const r = await fetch(base + path, { signal: stop.signal, cache: 'no-store', ...(body && { method: 'POST', body: JSON.stringify(body) }) }), d = await r.json(); return r.ok ? d : { error: d.error || 'bad' }; } // 글자로 보내 사전 확인 요청을 줄인다
  catch { return { error: 'offline' }; } finally { clearTimeout(timer); }
}
const newKey = () => { const b = new Uint8Array(24); crypto.getRandomValues(b); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_'); };
export const board = () => call('/board');
export const ghostOf = (stage, id) => call(`/ghost?stage=${encodeURIComponent(stage)}&id=${encodeURIComponent(id)}`);
export async function join(name) {
  const key = save.me?.key || newKey(), r = await call('/join', { key, name });
  if (!r.error) { const fresh = save.me?.id !== r.id; save.setMe({ key, name: r.name, id: r.id }); if (fresh) save.unsend(); } return r;
}
export async function leave() { const r = await call('/leave', { key: save.me?.key }); if (!r.error || r.error === 'who') { save.setMe(null); save.unsend(); return {}; } return r; }
export async function send(stage) { // 내 최고 주행을 올린다
  const run = save.ghost(stage); if (!online || !save.me || !run) return null;
  const r = await call('/run', { key: save.me.key, stage, rules: RULES, made: run.rules || RULES, bike: run.bike, parts: run.parts, log: run.log });
  if (!r.error || ['cheat', 'week', 'rig'].includes(r.error)) save.sent(stage); return r; // 거절된 기록을 계속 보내지 않는다
}
export async function sendRest(stages) { for (const id of stages) { const g = save.ghost(id); if (g && !g.sent) { const r = await send(id); if (r?.error === 'offline' || r?.error === 'who') return; await new Promise((k) => setTimeout(k, 2100)); } } } // 못 올린 기록을 나중에 하나씩
