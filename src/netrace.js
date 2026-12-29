// 온라인 경기의 내 화면: 내 조작은 바로 보여 주고, 서버의 모습이 오면 그 위에 덮은 뒤 지금까지 다시 달려 맞춘다
import { stepBattle, unpack } from './battle.js';
const HZ = 120, KEEP = 45;
export function createNetRace(w, me, { say, rtt, play, late }) {
  let n = 0, clock = 0, off = null, snap = null, k = 0, mine = [], heard = 0, ended = false; const err = w.riders.map(() => ({ s: 0, x: 0, y: 0 })), prev = w.riders.map((r) => ({ s: r.s, x: r.x, y: r.y })), done = new Map();
  const tell = (e, at) => { const key = [e.type, e.who, e.to ?? '', e.by ?? '', e.kind ?? '', e.n ?? '', e.s ? Math.round(e.s) : ''].join(), old = done.get(key); if (old !== undefined && Math.abs(at - old) < KEEP) return; done.set(key, at); play(e); }; // 같은 일을 두 번 알리지 않는다
  function one() {
    w.riders.forEach((r, i) => { const p = prev[i]; p.s = r.s; p.x = r.x; p.y = r.y; }); const q = mine.find((m) => !m.did && m.at <= n); if (q) q.did = true; stepBattle(w, q ? { [me]: q } : undefined);
    for (const e of w.events.slice()) if (e.type !== 'finish') tell(e, n); n++; // 결승은 서버가 말해 줄 때만 믿는다
  }
  return {
    get started() { return !!snap || off !== null; }, get n() { return n; }, get err() { return err; }, get lead() { return clock; }, prev, end() { ended = true; for (const r of w.riders) r.auto = true; },
    // 못 보낸 조작은 내 화면에도 넣지 않는다. 1초가 지나도 답이 없는 조작은 가다가 사라진 것으로 보고 버린다
    input(d) { if (off === null) return; const q = { k: ++k, at: n + 1 + mine.filter((m) => !m.did).length, move: d.move || 0, jump: !!d.jump, item: !!d.item }; if (say({ t: 'in', k: q.k, at: q.at, m: q.move, j: +q.jump, i: +q.item })) mine.push(q); },
    take(d, time) { const o = d.n - time * HZ; off = off === null ? o : Math.max(off, o); if (!snap || d.n >= snap.n) snap = snap ? { ...d, e: [...snap.e, ...d.e] } : d; heard = time; },
    // 화면 한 장마다. 돌려주는 값은 두 걸음 사이의 자리(0~1)
    run(dt, time) {
      if (off === null) return 1; off -= dt * 0.6; const want = (time + Math.min(0.32, rtt())) * HZ + off + 5; if (ended) clock += dt * HZ; else { const gap = want - clock; clock = Math.abs(gap) > 60 ? want : clock + dt * HZ + gap * Math.min(1, dt * 2.5); }
      if (snap) {
        const d = snap, was = n, old = w.riders.map((r) => [r.s, r.x, r.y]); snap = null; mine = mine.filter((q) => q.k > d.k[me] && q.at > d.n - HZ); for (const q of mine) q.did = false; for (const [at, e] of d.e) tell(e, at);
        const fresh = Math.abs(was - d.n) > 100; unpack(w, d.p); n = d.n; if (fresh) clock = Math.max(want, n); else { while (n < was) one(); if (n === was) w.riders.forEach((r, i) => { const q = err[i]; q.s += old[i][0] - r.s; q.x += old[i][1] - r.x; q.y += old[i][2] - r.y; if (Math.abs(q.s) > 9 || r.time) q.s = q.x = q.y = 0; }); }
        if (fresh) for (const q of err) q.s = q.x = q.y = 0; if (done.size > 400) for (const [q, at] of done) if (n - at > KEEP * 3) done.delete(q);
      }
      const quiet = time - heard; late(!ended && quiet > 1.2); if (!ended && quiet > 1.2) { clock = Math.min(clock, n); } // 소식이 끊기면 멋대로 달리지 않고 기다린다
      const goal = Math.floor(clock); for (let i = 0; n < goal && i < 90; i++) one(); const f = Math.exp(-9 * dt); for (const q of err) { q.s *= f; q.x *= f; q.y *= f; }
      return Math.min(1, Math.max(0, clock - Math.floor(clock)));
    },
  };
}
