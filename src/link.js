// 온라인 방 연결. 끊기면 스스로 다시 잇고, 서버 시계와 왕복 시간을 잰다
import { SIGN } from './net.js';
import { base } from './online.js';
let pid = null; // 이 창의 표. 새로고침해도 같은 자리로 돌아온다
const myPid = () => { if (pid) return pid; try { pid = sessionStorage.getItem('bokdong-ride-seat'); } catch { /* 저장 불가 */ } if (!pid) { pid = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem('bokdong-ride-seat', pid); } catch { /* 저장 불가 */ } } return pid; };
export async function makeRoom() { try { const r = await fetch(base + '/room', { method: 'POST', body: '{}', signal: AbortSignal.timeout?.(9000) }); return r.ok ? (await r.json()).code : null; } catch { return null; } }

export function openLink(code, me, on) { // me: { name, who }, on: { msg, state }
  let ws = null, dead = false, joined = false, tries = 0, retry = 0, beat = 0, sentAt = 0, heard = 0, rtt = 0.12; const now = () => performance.now();
  const say = (d) => { if (ws?.readyState !== 1) return false; ws.send(JSON.stringify(d)); return true; };
  const ping = () => { if (ws?.readyState !== 1) return; if (sentAt && now() - sentAt > 7000) { ws.close(); lost(); return; } if (!sentAt) { sentAt = now(); ws.send('p'); } };
  function lost() { if (dead) return; const old = ws; ws = null; if (old) old.onclose = old.onmessage = old.onerror = null; on.state('lost'); clearTimeout(retry); if (++tries > (joined ? 12 : 2)) { dead = true; clearInterval(beat); on.state('off'); return; } retry = setTimeout(dial, Math.min(4000, 300 * tries)); }
  function dial() {
    if (dead) return; sentAt = 0; const w = ws = new WebSocket(`${base.replace(/^http/, 'ws')}/room?code=${code}`), late = setTimeout(() => { if (w.readyState === 0 && ws === w) { w.close(); lost(); } }, 8000);
    w.onopen = () => { clearTimeout(late); heard = now(); say({ t: 'hi', pid: myPid(), name: me.name, who: me.who, sign: SIGN }); ping(); };
    w.onmessage = (e) => { heard = now(); if (e.data === 'q') { const r = (now() - sentAt) / 1000; sentAt = 0; rtt = r < rtt ? rtt + (r - rtt) * 0.5 : rtt + (Math.min(r, rtt + 0.25) - rtt) * 0.2; return; }
      const d = JSON.parse(e.data); if (d.t === 'no') { dead = true; clearInterval(beat); } if (d.t === 'room') { joined = true; tries = 0; on.state('on'); } on.msg(d); };
    w.onclose = (e) => { clearTimeout(late); if (ws !== w) return; if (e.code === 4001) { dead = true; ws = null; clearInterval(beat); on.state('moved'); return; } lost(); }; // 4001: 같은 자리를 다른 창이 이어받았다
  }
  const wake = () => { if (!document.hidden && !dead && !ws) { clearTimeout(retry); tries = 0; dial(); } }; document.addEventListener('visibilitychange', wake);
  beat = setInterval(ping, 2000); dial();
  return { say, me, code, get rtt() { return rtt; }, get quiet() { return (now() - heard) / 1000; }, get live() { return ws?.readyState === 1; }, close() { say({ t: 'bye' }); dead = true; clearInterval(beat); clearTimeout(retry); document.removeEventListener('visibilitychange', wake); if (ws) { ws.onclose = ws.onmessage = null; ws.close(); ws = null; } } };
}
