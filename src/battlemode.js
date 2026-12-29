// 배틀 모드 진행: 선수 고르기 → 세 박자 세기 → 달리기 → 순위. 규칙은 battle.js, 선수 모델은 racers.js, 화면은 battleui.js
import { B, DT } from './config.js';
import { buildCourse } from './course.js';
import { createWorld } from './world.js';
import { createState } from './sim.js';
import { tune } from './garage.js';
import { CAST } from './story.js';
import { TRACKS } from './tracks.js';
import { createBattle, stepBattle, PRIZE } from './battle.js';
import { createRacers, RACERS, colorOf } from './racers.js';
import { createProps } from './battleprops.js';
import { createBattleUI } from './battleui.js';

const KEY = 'bokdong-ride-battle', mix = (a, b, t) => a + (b - a) * t, ease = (r, dt) => 1 - Math.exp(-r * dt);
const nameOf = (id) => CAST[id].name;
export const LEVELS = [['쉬움', 0.3], ['보통', 0.55], ['매움', 0.85]];

export function createBattleMode({ THREE, scene, view, audio, portraits, save, low, calm, host, later, onExit }) {
  let on = false, phase = 'off', w = null, course = null, world = null, racers = null, props = null, vis = null, acc = 0, time = 0, prev = [], shown = [], me = 0, camY = 0, camX = 0, camS = 0, fov = 60, shake = 0, freeze = 0, endAt = 0, paid = 0, best = null, seed = 0;
  let pick = { who: 'bokdong', level: 1 }; try { const d = JSON.parse(localStorage.getItem(KEY)); if (RACERS.includes(d?.who)) pick.who = d.who; if (LEVELS[d?.level]) pick.level = d.level; best = d?.best || null; } catch { /* 처음 */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...pick, best })); } catch { /* 저장 불가 */ } };
  const queue = { move: [], jump: 0, item: 0 }, look = new THREE.Vector3(), cam = view.camera, idle = { v: 0, boost: 0, grounded: true };
  const ui = createBattleUI(host, {
    input(k, v) { audio.unlock(); if (phase !== 'race') return; if (k === 'move') { if (queue.move.length < 2) queue.move.push(v); } else queue[k] = 1; },
    start(d) { audio.unlock(); Object.assign(pick, d); keep(); begin(); }, again() { begin(); }, choose() { choose(); }, exit() { close(); }, tap() { audio.onEvent({ type: 'tap' }, idle); },
    pause() { if (phase === 'race') { phase = 'pause'; audio.music(false); ui.pause(true); } }, resume() { if (phase === 'pause') { phase = 'race'; audio.music(true); ui.pause(false); } },
  });

  function open() { on = true; view.shift(0); choose(); }
  function choose() { phase = 'pick'; audio.setScene('map'); ui.loading(true); later(() => { drop(); const lines = RACERS.map((who) => ({ who, mood: 'happy' })), faces = portraits.prepare(lines); ui.loading(false); ui.pick({ list: RACERS.map((id) => ({ id, name: nameOf(id), face: faces[id].happy, color: colorOf(id) })), ...pick, levels: LEVELS.map((q) => q[0]), track: TRACKS[0].name, best }); }); }
  function drop() { racers?.dispose(); props?.dispose(); world?.dispose(); racers = props = world = w = null; }
  function close() { on = false; phase = 'off'; ui.hide(); drop(); audio.music(false); onExit(); }
  function begin(opt = {}) {
    phase = 'load'; ui.loading(true); audio.music(false);
    later(() => {
      drop(); const others = RACERS.filter((q) => q !== pick.who); seed = opt.seed ?? (Math.random() * 1e9) | 0; for (let i = others.length - 1, s = seed; i > 0; i--) { s = Math.imul(s ^ s >>> 13, 1274126177) >>> 0; const j = s % (i + 1); [others[i], others[j]] = [others[j], others[i]]; }
      const ids = [pick.who, ...others.slice(0, 7)]; course = buildCourse(TRACKS[0]); view.setCourse(course);
      world = createWorld(THREE, scene, course, { low }); racers = createRacers(THREE, ids, { low }); props = createProps(THREE, { low }); scene.add(racers.root, props.root);
      w = createBattle(course, { ids, humans: [0], seed, level: LEVELS[pick.level][1] }); me = 0; shown = w.riders.map((r) => ({ ...r })); prev = w.riders.map((r) => ({ s: r.s, x: r.x, y: r.y }));
      vis = createState(course, 0, tune('first', {})); acc = freeze = shake = endAt = paid = 0; camX = 0; camS = w.riders[me].s; camY = w.riders[me].y; queue.move.length = queue.jump = queue.item = 0; world.reset(vis);
      const undo = world.warm(); for (const s of [0, course.finish * 0.6]) { Object.assign(vis, { s, y: course.height(s), v: 0 }); for (const r of shown) Object.assign(r, { s: s + r.i, y: course.height(s + r.i) }); racers.update(shown, course, 0, 0); props.warm(shown[0], course); camera(shown[0], 0.02, true); world.update(vis, 0, time, cam); view.render(); } undo();
      shown.forEach((r, i) => Object.assign(r, w.riders[i])); phase = 'race'; audio.setScene('c3'); ui.loading(false);
      ui.race({ riders: ids.map((id, i) => ({ id, name: nameOf(id), color: colorOf(id), me: i === me })), total: w.riders.length, touch: low }); audio.music(true);
    });
  }

  const at = (s, x, y) => { const p = course.pose(s, x); return { x: p.x, y, z: p.z, ang: p.ang }; };
  function event(e) {
    const r = w.riders[e.who], mine = e.who === me, near = r && Math.abs(r.s - w.riders[me].s) < 30, snd = (type, o) => audio.onEvent({ type, ...o }, vis), P = r && near ? at(r.s, r.x, r.y + 0.6) : null, other = (i) => (i === me ? '나' : nameOf(w.riders[i].id));
    const TONE = { count: 'tap', go: 'checkpoint' }; if (TONE[e.type]) snd(TONE[e.type]);
    if (e.type === 'count') ui.count(e.n); if (e.type === 'go') ui.count(0);
    if (e.type === 'jump' && mine) snd('jump'); if (e.type === 'land') { if (mine) snd('land', { impact: e.impact, air: 0.3 }); if (P && e.impact > 8) view.burst({ ...P, y: r.y }, 5, { colors: ['#e8d9b8', '#f4ead2'], spread: 2, up: 2, size: 0.12, life: 0.4, fwd: r.v * 0.5 }); }
    if (e.type === 'apple') { snd('apple', { i: 0 }); view.burst(at(e.s, e.x, course.height(e.s) + 0.8), 5, { colors: ['#ff5a4d', '#ffd84d'], spread: 2, up: 3, size: 0.08, life: 0.4, fwd: r.v * 0.8 }); }
    if (e.type === 'box') { if (mine) snd('npc'); if (near) view.burst(at(e.s, e.x, course.height(e.s) + 0.8), 12, { colors: ['#dca258', '#ffd84d', '#ff5a4d'], spread: 3, up: 4, size: 0.12, life: 0.5, fwd: r.v * 0.7 }); }
    if (e.type === 'got' && mine) snd('equip');
    if (e.type === 'use') { if (mine) ui.used(); if (e.item === 'apple' && near) { if (mine) { snd('boost'); shake = 0.4; } view.burst(P, 18, { colors: ['#ff7a2f', '#ffd84d', '#ffffff'], spread: 5, up: 4, size: 0.14, life: 0.5 }); } else if (e.item === 'gayageum' && near) snd('gayageum'); else if (mine) snd(e.item === 'dog' ? 'dogStart' : 'select'); if (!mine && ['cloud', 'gayageum'].includes(e.item) && near) ui.toast(`${other(e.who)}: ${e.item === 'cloud' ? '먹구름' : '가야금'}!`); }
    if (e.type === 'chased' && mine) { snd('dogStart'); ui.toast(`${other(e.by)}${josa(other(e.by))} 누룽지를 보냈다!`, 'bad'); }
    if (e.type === 'rain' && mine) { snd('splash'); ui.toast(`${other(e.by)}의 먹구름!`, 'bad'); }
    if (e.type === 'break' && near) { snd(mine ? 'hit' : 'smash'); view.burst(at(e.s, e.x, course.height(e.s) + 0.7), 22, { colors: e.kind === 'jar' ? ['#7a4a34', '#a86a48', '#4a2c22'] : ['#ffffff', '#d8362c', '#fff0d8'], spread: 5, up: 6, size: 0.17, life: 0.7, fwd: r.v * 0.5 }); }
    if (e.type === 'hurt') { if (near) view.burst(P, 14, { colors: ['#ffffff', '#ffb03a', '#e8503a'], spread: 4, up: 5, size: 0.13, life: 0.6 }); if (mine) { snd(e.kind === 'dog' ? 'dogBite' : 'hit'); shake = 1; freeze = 0.07; ui.toast(HIT[e.kind](other(e.by)), 'bad'); } else if (e.by === me) { snd('star', { i: 2 }); ui.toast(`${nameOf(r.id)} 명중!`, 'good'); } }
    if (e.type === 'dodge' && mine) { snd('near'); ui.toast('피했다!', 'good'); } if (e.type === 'block') { if (near) view.burst(P, 14, { colors: ['#ffd98a', '#c08a48', '#fff3d6'], spread: 4, up: 4, size: 0.12, life: 0.5 }); if (mine) { snd('smash'); ui.toast('소쿠리가 막아 줬다!', 'good'); } }
    if (e.type === 'bump' && (mine || e.to === me)) { snd('tap'); shake = Math.max(shake, 0.3); }
    if (e.type === 'shove' || e.type === 'slam') { const o = w.riders[e.to], hard = e.type === 'slam', me2 = mine || e.to === me; if (Math.abs(o.s - w.riders[me].s) < 30) view.burst(at((r.s + o.s) / 2, (r.x + o.x) / 2, o.y + 0.9), hard ? 12 : 7, { colors: ['#ffffff', '#ffd84d', '#ff9f45'], spread: 3.5, up: 3, size: 0.1, life: 0.35, fwd: o.v });
      if (me2) { snd('land', { impact: hard ? 16 : 11, air: 0.3 }); if (hard) snd('smash'); shake = Math.max(shake, e.to === me ? (hard ? 0.85 : 0.6) : 0.4); } if (mine) ui.toast(hard ? `${nameOf(o.id)}${eul(nameOf(o.id))} 길가로 몰았다!` : `${nameOf(o.id)}${eul(nameOf(o.id))} 밀어냈다!`, 'good'); else if (e.to === me) ui.toast(`${nameOf(r.id)}${josa(nameOf(r.id))} 밀쳤다!`, 'bad'); }
    if (e.type === 'finish') { if (mine) { snd('finish'); endAt = time + 2.6; paid = r.apples + PRIZE[r.rank - 1]; for (let k = 0; k < 3; k++) view.burst(at(r.s + 4 + k * 3, 0, r.y + 3), 30, { colors: ['#ff5a4d', '#ffd84d', '#4fb3e8', '#6cc46a', '#ffffff'], spread: 5, up: 7, size: 0.12, life: 2.2, g: 5, fwd: 4, area: 2 }); ui.done(r.rank); } }
  }
  const josa = (n) => ((n.charCodeAt(n.length - 1) - 0xac00) % 28 ? '이' : '가');
  const eul = (n) => (josa(n) === '이' ? '을' : '를');
  const HIT = { jar: (n) => (n === '나' ? '내가 놓은 장독이었다…' : `${n}의 장독에 걸렸다!`), banner: (n) => (n === '나' ? '내 현수막에 감겼다…' : `${n}의 현수막에 감겼다!`), dog: () => '누룽지에게 붙잡혔다!', wave: (n) => `${n}의 가야금에 휘청!` };

  function camera(r, dt, snap) {
    const tall = cam.aspect < 1, back = tall ? 7.6 : 6.4, up = tall ? 3.9 : 3.1; if (snap) { camS = r.s; camY = r.y; camX = r.x; fov = tall ? 70 : 58; }
    camS = r.s; camX += (r.x - camX) * ease(6, dt); const h = course.height(r.s); camY += (h + Math.max(0, r.y - h) * 0.35 - camY) * ease(10, dt); shake = Math.max(0, shake - dt * 2.6);
    const intro = w.t < 0 ? 1 - Math.min(1, Math.max(0, (w.t + B.countdown - 0.5) / 1.7)) : r.time ? Math.min(1, Math.max(0, (time - endAt + 2.4) / 1.6)) : 0, k = intro * intro * (3 - 2 * intro); // 시작과 끝에는 앞에서 얼굴을 보여 준다
    const a = Math.PI * (1 - k), rad = mix(back, tall ? 7.6 : 6, k), p = course.pose(camS + Math.cos(a) * rad + (w.t < 0 ? k * 1.5 : 0), camX * 0.8 * (1 - k) + Math.sin(a) * rad * 0.7 + k * 1.4), q = course.pose(camS + mix(tall ? 7 : 8, 0, k), camX * 0.55);
    cam.position.set(p.x, Math.max(camY + mix(up, 1.7, k), course.height(camS + Math.cos(a) * rad) + 1), p.z); look.set(q.x, camY + mix((tall ? 1.0 : 1.2) + (course.base(r.s + 8) - course.base(r.s)) * 0.7, 1.05, k), q.z);
    if (shake > 0 && !calm) { const z = shake * shake * 0.25; cam.position.x += Math.sin(time * 71) * z; cam.position.y += Math.sin(time * 83) * z; }
    const f = (tall ? 70 : 58) + Math.max(0, r.v - 17) * 0.9; fov += (f - fov) * ease(5, dt); if (Math.abs(fov - cam.fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.lookAt(look);
  }
  function frame(dt, draw, render) {
    time += dt; if (!w) { if (draw) render(); return; }
    if (phase === 'race' || phase === 'result') {
      if (freeze > 0) freeze -= dt; else { acc = Math.min(acc + dt, 0.1); while (acc >= DT) { acc -= DT; w.riders.forEach((r, i) => { prev[i].s = r.s; prev[i].x = r.x; prev[i].y = r.y; }); const inp = { move: queue.move.shift() || 0, jump: !!queue.jump, item: !!queue.item }; if (w.t >= 0) queue.jump = queue.item = 0; else { inp.move = 0; queue.move.length = 0; queue.jump = queue.item = 0; } stepBattle(w, { [me]: inp }); for (const e of w.events) event(e); } }
      if (phase === 'race' && endAt && time > endAt) finish();
    }
    const k = Math.min(1, acc / DT), still = phase === 'pause' ? 0 : dt; w.riders.forEach((r, i) => { const v = Object.assign(shown[i], r), p = prev[i]; v.s = mix(p.s, r.s, k); v.x = mix(p.x, r.x, k); v.y = mix(p.y, r.y, k); });
    const r = shown[me]; Object.assign(vis, { s: r.s, y: r.y, v: w.t < 0 ? 0 : r.v, grounded: r.grounded, boost: r.boost, status: w.t < 0 ? 'ready' : 'run', dog: null, cine: undefined });
    racers.update(shown, course, still, time); props.update(w, course, still, time, shown); camera(r, still); view.tick(idle, still); world.update(vis, still, time, cam);
    ui.update({ w, me, course, cam, shown, time }); audio.update(vis, still); if (draw) render();
  }
  function finish() {
    phase = 'result'; const total = save.earn(paid), r = w.riders[me], rows = w.order.map((q) => ({ name: nameOf(q.id), id: q.id, color: colorOf(q.id), me: q.i === me, time: q.time }));
    const old = best; if (!best || r.rank < best.rank || (r.rank === best.rank && r.time < best.time)) best = { rank: r.rank, time: r.time }; keep(); ui.result({ rank: r.rank, rows, paid, apples: r.apples, prize: PRIZE[r.rank - 1], total, record: old !== best });
  }
  return { open, frame, close, begin, get on() { return on; }, get w() { return w; }, get phase() { return phase; }, get propsRoot() { return props?.root; }, pause: () => ui.act('pause'), pick };
}
