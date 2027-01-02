// 배틀 모드 진행: 선수 고르기 → 세 박자 세기 → 달리기 → 순위. 규칙은 battle.js, 선수 모델은 racers.js, 화면은 battleui.js
import { B, DT } from './config.js';
import { buildCourse } from './course.js';
import { createWorld } from './world.js';
import { createState } from './sim.js';
import { tune } from './garage.js';
import { CAST, WAKE_LINES } from './story.js';
import { TRACKS } from './tracks.js';
import { createBattle, stepBattle, PRIZE } from './battle.js';
import { createRacers, RACERS, FACES, HIDDEN, colorOf } from './racers.js';
import { WILD, awoken } from './art/wild.js';
import { createProps } from './battleprops.js';
import { createRush } from './rush.js';
import { createBattleUI } from './battleui.js';
import { openLink, makeRoom } from './link.js';
import { createNetRace } from './netrace.js';
import { cleanName } from './ghost.js';
import { CODE } from './net.js';
import { KAKAO, openOutside, copyText } from './inapp.js';
import { base } from './online.js';

const KEY = 'bokdong-ride-battle', mix = (a, b, t) => a + (b - a) * t, ease = (r, dt) => 1 - Math.exp(-r * dt), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const nameOf = (id) => CAST[id].name;
export const LEVELS = [['쉬움', 0.3], ['보통', 0.55], ['매움', 0.85]];

const hexOf = (v) => '#' + v.toString(16).padStart(6, '0');
export function createBattleMode({ THREE, scene, view, audio, portraits, save, low, calm, host, later, onExit }) {
  let on = false, phase = 'off', w = null, course = null, world = null, racers = null, props = null, rush = null, vis = null, acc = 0, time = 0, prev = [], shown = [], me = 0, camY = 0, camX = 0, camS = 0, fov = 60, shake = 0, freeze = 0, endAt = 0, paid = 0, best = null, seed = 0, mineWild = '', said = 0;
  let link = null, room = null, net = null, names = [], nick = '', lobbyOK = false, menu = false, final = null, asked = null, faces = null, shade = null, found = false; // 온라인: 연결, 방 소식, 경기 맞추기
  let pick = { who: 'bokdong', level: 1 }; try { const d = JSON.parse(localStorage.getItem(KEY)); if (FACES.includes(d?.who)) pick.who = d.who; if (LEVELS[d?.level]) pick.level = d.level; best = d?.best || null; nick = cleanName(d?.nick) || ''; } catch { /* 처음 */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...pick, best, nick })); } catch { /* 저장 불가 */ } };
  const label = (i) => names[i] || nameOf(w.riders[i].id);
  const queue = { move: [], jump: 0, item: 0 }, look = new THREE.Vector3(), cam = view.camera, idle = { v: 0, boost: 0, grounded: true };
  const ui = createBattleUI(host, {
    input(k, v) { audio.unlock(); if (phase !== 'race' || menu) return; if (net) { if (net.started && w.t > 0) net.input({ [k]: v }); return; } if (k === 'move') { if (queue.move.length < 2) queue.move.push(v); } else queue[k] = 1; },
    start(d) { audio.unlock(); Object.assign(pick, d); keep(); begin(); }, again() { begin(); }, choose() { choose(); }, friends() { friends(); }, make: enterNew, enter: enterRoom, lobby() { lobby(); }, who(id) { pick.who = id; keep(); link?.say({ t: 'who', who: id }); }, level(v) { link?.say({ t: 'level', level: v }); }, go() { link?.say({ t: 'go' }); }, share, leaveRoom() { hangUp(); choose(); }, exit() { close(); }, secret, outside: openOutside, reload() { location.reload(); }, tap() { audio.onEvent({ type: 'tap' }, idle); }, wild(id, done) { const q = WILD[id]; if (q) later(() => { if (phase === 'pick' || phase === 'lobby') done(wildFace(id), q.fire.map(hexOf)); }); },
    pause(why) { if (net) { if (phase === 'race' && why !== 'blur') { menu = true; ui.pause(true, true); } return; } if (phase === 'race') { phase = 'pause'; audio.music(false); ui.pause(true); } }, resume() { if (net) { menu = false; if (phase === 'race') ui.pause(false); return; } if (phase === 'pause') { phase = 'race'; audio.music(true); ui.pause(false); } },
  });

  function open(code) { on = true; view.shift(0); if (code) { asked = code; choose(() => friends()); } else choose(); }
  const shoot = (ids) => { const f = portraits.prepare(ids.map((who) => ({ who, mood: 'happy' }))); return ids.map((id) => ({ id, name: nameOf(id), face: f[id].happy, color: colorOf(id) })); };
  const wildFace = (id) => { awoken(id); const k = id + '!'; return portraits.prepare([{ who: k, mood: 'shout' }])[k].shout; };
  const portrait = () => { faces ||= shoot(FACES); return found || room?.list.some((q) => q.who === HIDDEN) ? [...faces, ...(shade ||= shoot([HIDDEN]))] : faces; }; // 숨은 선수는 부른 뒤에만, 또는 방의 누군가가 골랐을 때만 보인다
  function secret() {
    if (phase !== 'pick' && phase !== 'lobby') return; if (phase === 'lobby' && room.list.some((q) => q.who === HIDDEN && q.n !== room.you)) return ui.shared('다크는 벌써 다른 친구와 함께 있어요');
    found = true; pick.who = HIDDEN; audio.onEvent({ type: 'perfect', combo: 5 }, idle); if (phase === 'pick') return menuPick(); link?.say({ t: 'who', who: HIDDEN }); ui.shared('다크가 나타났어요…');
  }
  const menuPick = () => ui.pick({ list: portrait(), ...pick, online: !!base, levels: LEVELS.map((q) => q[0]), track: TRACKS[0].name, best });

  // ── 친구와 함께: 방 만들기, 들어가기, 대기실 ──
  const address = (code) => { const u = new URL(location.href); if (code) u.searchParams.set('room', code); else u.searchParams.delete('room'); return u.href; }, mark = (code) => { try { history.replaceState(null, '', address(code)); } catch { /* 주소를 못 바꾸는 앱 */ } };
  function friends(error = '') { phase = 'friends'; lobbyOK = false; ui.friends({ name: nick || save.me?.name || '', code: asked || '', invited: !!asked, error, old: error === WHY.old, kakao: KAKAO }); }
  async function enterNew(name) { audio.unlock(); if (!named(name)) return; ui.busy(true); const code = await makeRoom(); if (!on || phase !== 'friends') return; if (!code) return friends('방을 만들지 못했어요. 인터넷을 확인해 주세요'); connect(code); }
  function enterRoom(name, code) { audio.unlock(); if (!named(name)) return; if (!CODE.test(code)) return ui.oops('방 번호는 숫자 다섯 자리예요'); ui.busy(true); connect(code); }
  function named(name) { const n = cleanName(name); if (!n) { ui.oops('별명은 한글, 영어, 숫자로 8자까지예요'); return false; } nick = n; keep(); return true; }
  function connect(code) { hangUp(); phase = 'enter'; asked = code; link = openLink(code, { name: nick, who: pick.who }, { msg: heard, state: (v) => { if (v === 'moved') { hangUp(); friends('다른 창에서 이 방에 들어와 있어요'); } else if (v === 'off') { const was = !!room; hangUp(); friends(was ? '연결이 끊겼어요. 다시 들어와 주세요' : '방에 연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요'); } else ui.link(v === 'on'); } }); }
  function hangUp() { link?.close(); link = room = net = null; names = []; menu = false; }
  const WHY = { gone: '없는 방이에요. 번호를 확인하거나 새로 만들어 주세요', full: '방이 꽉 찼어요 (8명)', old: '새 버전이 나왔어요. 화면을 새로고침해 주세요', name: '쓸 수 없는 별명이에요', bad: '들어가지 못했어요. 다시 해 주세요' };
  function heard(d) {
    if (d.t === 'no') { hangUp(); drop(); if (d.why === 'gone') { asked = null; mark(null); } friends(WHY[d.why] || WHY.bad); }
    else if (d.t === 'room') { room = d; const mine = d.list.find((q) => q.n === d.you); if (mine) link.me.who = pick.who = mine.who; mark(d.code); if (document.hidden) link.say({ t: 'away', v: 1 }); if (phase === 'enter' || phase === 'lobby') lobby(); else if (net && !final && !d.racing && phase !== 'load') { net = null; lobby(); ui.oops('경기가 끊겨 방으로 돌아왔어요'); } }
    else if (d.t === 'go') { if (net && seed === d.seed && !final && w) link.say({ t: 'ready' }); else begin(d); }
    else if (d.t === 's') { if (net && w) net.take(d, clockNow()); }
    else if (d.t === 'end') { if (!net || d.seed !== seed) return; final = d.rows; net.end(); if (!paid) mineIn(d.rows.findIndex((q) => q[0] === me) + 1); if (phase === 'result') finish(); }
  }
  const clockNow = () => performance.now() / 1000;
  function lobby() { if (!room) return friends('방에서 나왔어요. 다시 들어와 주세요'); if (phase !== 'lobby') { phase = 'lobby'; menu = false; net = null; drop(); audio.setScene('map'); } ui.lobby({ list: portrait(), room, levels: LEVELS.map((q) => q[0]), track: TRACKS[0].name }); }
  async function share() { const url = address(room.code), text = `복동 라이드 아이템 배틀! 방 번호 ${room.code}`; if (low && navigator.share) try { await navigator.share({ title: '복동 라이드', text, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } if (await copyText(`${text}\n${url}`)) ui.shared('링크를 복사했어요. 카톡에 붙여 넣으세요'); else ui.shared(`방 번호 ${room.code}를 알려 주세요`); }
  document.addEventListener('visibilitychange', () => { link?.say({ t: 'away', v: +document.hidden }); });

  function choose(then) { hangUp(); phase = 'pick'; audio.setScene('map'); ui.loading(true); later(() => { drop(); portrait(); ui.loading(false); if (then) return then(); asked = null; mark(null); menuPick(); }); }
  function drop() { racers?.dispose(); props?.dispose(); rush?.dispose(); world?.dispose(); racers = props = rush = world = w = null; }
  function close() { hangUp(); asked = null; mark(null); on = false; phase = 'off'; ui.hide(); drop(); audio.music(false); onExit(); }
  function begin(opt = {}) { // opt.ids가 있으면 온라인 경기
    const far = !!opt.ids; phase = 'load'; final = null; menu = false; net = null; names = far ? opt.names : []; ui.loading(true); audio.music(false);
    later(() => {
      if (far && !link) return; drop(); const others = FACES.filter((q) => q !== pick.who); seed = opt.seed ?? (Math.random() * 1e9) | 0; for (let i = others.length - 1, s = seed; i > 0; i--) { s = Math.imul(s ^ s >>> 13, 1274126177) >>> 0; const j = s % (i + 1); [others[i], others[j]] = [others[j], others[i]]; }
      const ids = far ? opt.ids : [pick.who, ...others.slice(0, 7)]; course = buildCourse(TRACKS[0]); view.setCourse(course);
      world = createWorld(THREE, scene, course, { low }); racers = createRacers(THREE, ids, { low }); props = createProps(THREE, { low }); scene.add(racers.root, props.root); if (!calm) { rush = createRush(THREE, { low }); scene.add(rush.root); } const my = ids[far ? opt.me : 0]; mineWild = wildFace(my);
      w = createBattle(course, { ids, humans: far ? opt.humans : [0], seed, level: far ? opt.level : LEVELS[pick.level][1] }); me = far ? opt.me : 0; shown = w.riders.map((r) => ({ ...r })); prev = w.riders.map((r) => ({ s: r.s, x: r.x, y: r.y }));
      vis = createState(course, 0, tune('first', {})); acc = freeze = shake = endAt = paid = 0; camX = 0; camS = w.riders[me].s; camY = w.riders[me].y; queue.move.length = queue.jump = queue.item = 0; world.reset(vis);
      const undo = world.warm(); rush?.show(true); ids.forEach((_, i) => racers.wake(i)); /* 각성 모습도 미리 한 번 그려 둔다 */ for (const s of [0, course.finish * 0.6]) { Object.assign(vis, { s, y: course.height(s), v: 0 }); for (const r of shown) Object.assign(r, { s: s + r.i, y: course.height(s + r.i) }); racers.update(shown, course, 0, 0); props.warm(shown[0], course); camera(shown[0], 0.02, true); world.update(vis, 0, time, cam); view.render(); racers.calm(); } undo(); rush?.show(false);
      shown.forEach((r, i) => Object.assign(r, w.riders[i])); phase = 'race'; audio.setScene('c3'); ui.loading(false);
      ui.race({ riders: ids.map((id, i) => ({ id, name: label(i), color: colorOf(id), me: i === me, human: !!names[i] })), total: w.riders.length, touch: low }); if (ids.includes(HIDDEN)) ui.toast(me === ids.indexOf(HIDDEN) ? '어둠의 라이더, 다크 출전!' : '다크가 나타났다!'); audio.music(true);
      if (far) { net = createNetRace(w, me, { say: link.say, rtt: () => link?.rtt ?? 0.1, play: event, late: ui.late }); ui.waiting(true); link.say({ t: 'ready' }); }
    });
  }

  const at = (s, x, y) => { const p = course.pose(s, x); return { x: p.x, y, z: p.z, ang: p.ang }; };
  function event(e) {
    const r = w.riders[e.who], mine = e.who === me, near = r && Math.abs(r.s - w.riders[me].s) < 30, snd = (type, o) => audio.onEvent({ type, ...o }, vis), P = r && near ? at(r.s, r.x, r.y + 0.6) : null, other = (i) => (i === me ? '나' : label(i));
    const TONE = { count: 'tap', go: 'checkpoint' }; if (TONE[e.type]) snd(TONE[e.type]);
    if (e.type === 'count') ui.count(e.n); if (e.type === 'go') ui.count(0);
    if (e.type === 'jump' && mine) snd('jump'); if (e.type === 'land') { if (mine) snd('land', { impact: e.impact, air: 0.3 }); if (P && e.impact > 8) view.burst({ ...P, y: r.y }, 5, { colors: ['#e8d9b8', '#f4ead2'], spread: 2, up: 2, size: 0.12, life: 0.4, fwd: r.v * 0.5 }); }
    if (e.type === 'apple') { snd('apple', { i: 0 }); view.burst(at(e.s, e.x, course.height(e.s) + 0.8), 5, { colors: ['#ff5a4d', '#ffd84d'], spread: 2, up: 3, size: 0.08, life: 0.4, fwd: r.v * 0.8 }); }
    if (e.type === 'box') { if (mine) snd('npc'); if (near) view.burst(at(e.s, e.x, course.height(e.s) + 0.8), 12, { colors: ['#dca258', '#ffd84d', '#ff5a4d'], spread: 3, up: 4, size: 0.12, life: 0.5, fwd: r.v * 0.7 }); }
    if (e.type === 'got' && mine) snd('equip');
    if (e.type === 'use') { if (mine) ui.used(); if (e.item === 'apple') wake(r, mine, near, P, snd); else if (e.item === 'gayageum' && near) snd('gayageum'); else if (e.item === 'fish' && near) { snd('near'); view.burst(P, 10, { colors: ['#ffffff', '#ffb03a', '#d8e6f2'], spread: 3, up: 2, size: 0.14, life: 0.45 }); } else if (mine) snd(e.item === 'dog' ? 'dogStart' : 'select'); if (!mine && ['cloud', 'gayageum'].includes(e.item) && near) ui.toast(`${other(e.who)}: ${e.item === 'cloud' ? '먹구름' : '가야금'}!`); }
    if (e.type === 'chased' && mine) { snd(e.kind === 'fish' ? 'near' : 'dogStart'); ui.toast(e.kind === 'fish' ? `${other(e.by)}${josa(other(e.by))} 고등어를 쐈다!` : `${other(e.by)}의 누룽지가 달려든다!`, 'bad'); }
    if (e.type === 'rain' && mine) { snd('splash'); ui.toast(`${other(e.by)}의 먹구름!`, 'bad'); }
    if (e.type === 'break' && near) { snd(mine ? 'hit' : 'smash'); view.burst(at(e.s, e.x, course.height(e.s) + 0.7), 22, { colors: e.kind === 'jar' ? ['#7a4a34', '#a86a48', '#4a2c22'] : ['#ffffff', '#d8362c', '#fff0d8'], spread: 5, up: 6, size: 0.17, life: 0.7, fwd: r.v * 0.5 }); }
    if (e.type === 'hurt') { if (near) view.burst(P, 14, { colors: ['#ffffff', '#ffb03a', '#e8503a'], spread: 4, up: 5, size: 0.13, life: 0.6 }); if (mine) { snd(e.kind === 'dog' ? 'dogBite' : 'hit'); shake = 1; freeze = net ? 0 : 0.07; ui.toast(HIT[e.kind](other(e.by)), 'bad'); } else if (e.by === me) { snd('star', { i: 2 }); ui.toast(`${label(r.i)} 명중!`, 'good'); } }
    if (e.type === 'dodge' && mine) { snd('near'); ui.toast('피했다!', 'good'); } if (e.type === 'block') { if (near) view.burst(P, 14, { colors: ['#ffd98a', '#c08a48', '#fff3d6'], spread: 4, up: 4, size: 0.12, life: 0.5 }); if (mine) { snd('smash'); ui.toast('소쿠리가 막아 줬다!', 'good'); } }
    if (e.type === 'bump' && (mine || e.to === me)) { snd('tap'); shake = Math.max(shake, 0.3); }
    if (e.type === 'shove' || e.type === 'slam') { const o = w.riders[e.to], hard = e.type === 'slam', me2 = mine || e.to === me; if (Math.abs(o.s - w.riders[me].s) < 30) view.burst(at((r.s + o.s) / 2, (r.x + o.x) / 2, o.y + 0.9), hard ? 12 : 7, { colors: ['#ffffff', '#ffd84d', '#ff9f45'], spread: 3.5, up: 3, size: 0.1, life: 0.35, fwd: o.v });
      if (me2) { snd('land', { impact: hard ? 16 : 11, air: 0.3 }); if (hard) snd('smash'); shake = Math.max(shake, e.to === me ? (hard ? 0.85 : 0.6) : 0.4); } if (mine) ui.toast(hard ? `${label(o.i)}${eul(label(o.i))} 길가로 몰았다!` : `${label(o.i)}${eul(label(o.i))} 밀어냈다!`, 'good'); else if (e.to === me) ui.toast(`${label(r.i)}${josa(label(r.i))} 밀쳤다!`, 'bad'); }
    if (e.type === 'finish') { if (mine) { snd('finish'); mineIn(e.rank || r.rank); for (let k = 0; k < 3; k++) view.burst(at(r.s + 4 + k * 3, 0, r.y + 3), 30, { colors: ['#ff5a4d', '#ffd84d', '#4fb3e8', '#6cc46a', '#ffffff'], spread: 5, up: 7, size: 0.12, life: 2.2, g: 5, fwd: 4, area: 2 }); } }
  }
  // 각성: 사과를 쓰면 부스터 동안 저마다의 모습으로 바뀐다. 나는 얼굴이 크게 나오고, 친구는 이름표로 외친다
  function wake(r, mine, near, P, snd) {
    racers.wake(r.i); if (!near) return; const L = WAKE_LINES[r.id], line = L[said++ % L.length], c = WILD[r.id].fire.map(hexOf);
    if (mine) { snd('boost', { awake: true }); shake = 0.55; ui.wake(mineWild, line, c); } else ui.say(r.i, line);
    view.burst(P, mine ? 18 : 12, { colors: [...c, '#ffffff'], spread: 6, up: 5, size: 0.12, life: 0.55, fwd: r.v * 0.6 });
  }
  let myRank = 0; function mineIn(rank) { if (paid) return; myRank = rank; endAt = time + 2.6; paid = w.riders[me].apples + PRIZE[rank - 1]; ui.done(rank); }
  const josa = (n) => { const c = n.charCodeAt(n.length - 1) - 0xac00; return c >= 0 && c < 11172 ? (c % 28 ? '이' : '가') : '이(가)'; };
  const eul = (n) => ({ 이: '을', 가: '를' }[josa(n)] || '을(를)');
  const HIT = { jar: (n) => (n === '나' ? '내가 놓은 장독이었다…' : `${n}의 장독에 걸렸다!`), banner: (n) => (n === '나' ? '내 현수막에 감겼다…' : `${n}의 현수막에 감겼다!`), fish: (n) => `${n}의 고등어에 맞았다!`, dog: (n) => `${n}의 누룽지에게 물렸다!`, wave: (n) => `${n}의 가야금에 휘청!` };

  function camera(r, dt, snap) {
    const tall = cam.aspect < 1, back = tall ? 7.4 : 6.1, up = tall ? 3.8 : 2.85; if (snap) { camS = r.s; camY = r.y; camX = r.x; fov = tall ? 70 : 58; }
    camS = r.s; camX += (r.x - camX) * ease(6, dt); const h = course.height(r.s); camY += (h + Math.max(0, r.y - h) * 0.35 - camY) * ease(10, dt); shake = Math.max(0, shake - dt * 2.6);
    const intro = w.t < 0 ? 1 - Math.min(1, Math.max(0, (w.t + B.countdown - 0.5) / 1.7)) : r.time && endAt ? Math.min(1, Math.max(0, (time - endAt + 2.4) / 1.6)) : 0, k = intro * intro * (3 - 2 * intro); // 시작과 끝에는 앞에서 얼굴을 보여 준다
    const a = Math.PI * (1 - k), rad = mix(back, tall ? 7.6 : 6, k), p = course.pose(camS + Math.cos(a) * rad + (w.t < 0 ? k * 1.5 : 0), camX * 0.8 * (1 - k) + Math.sin(a) * rad * 0.7 + k * 1.4), q = course.pose(camS + mix(tall ? 7 : 8, 0, k), camX * 0.55);
    cam.position.set(p.x, Math.max(camY + mix(up, 1.7, k), course.height(camS + Math.cos(a) * rad) + 1), p.z); look.set(q.x, camY + mix((tall ? 1.0 : 1.2) + (course.base(r.s + 8) - course.base(r.s)) * 0.7, 1.05, k), q.z);
    if (shake > 0 && !calm) { const z = shake * shake * 0.25; cam.position.x += Math.sin(time * 71) * z; cam.position.y += Math.sin(time * 83) * z; }
    const f = (tall ? 70 : 58) + (k > 0.5 ? 0 : clamp((r.v - 12) * 0.45, 0, 4) + Math.max(0, r.v - B.cruise) * (calm ? 0.5 : 1.15)); // 빠를수록 넓게 보여 스쳐 지나가는 느낌
    fov += (f - fov) * ease(5, dt); if (Math.abs(fov - cam.fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.lookAt(look);
  }
  function frame(dt, draw, render) {
    time += dt; if (!w) { if (draw) render(); return; }
    let kk = null;
    if (net && (phase === 'race' || phase === 'result')) { kk = net.run(dt, clockNow()); if (net.started) ui.waiting(false); prev = net.prev; if (phase === 'race' && endAt && time > endAt) finish(); }
    else if (phase === 'race' || phase === 'result') {
      if (freeze > 0) freeze -= dt; else { acc = Math.min(acc + dt, 0.1); while (acc >= DT) { acc -= DT; w.riders.forEach((r, i) => { prev[i].s = r.s; prev[i].x = r.x; prev[i].y = r.y; }); const inp = { move: queue.move.shift() || 0, jump: !!queue.jump, item: !!queue.item }; if (w.t >= 0) queue.jump = queue.item = 0; else { inp.move = 0; queue.move.length = 0; queue.jump = queue.item = 0; } stepBattle(w, { [me]: inp }); for (const e of w.events) event(e); } }
      if (phase === 'race' && endAt && time > endAt) finish();
    }
    const k = kk ?? Math.min(1, acc / DT), still = phase === 'pause' ? 0 : dt; w.riders.forEach((r, i) => { const v = Object.assign(shown[i], r), p = prev[i]; v.s = mix(p.s, r.s, k); v.x = mix(p.x, r.x, k); v.y = mix(p.y, r.y, k); if (net) { const q = net.err[i]; v.s += q.s; v.x += q.x; v.y += q.y; if (v.y < course.height(v.s)) v.y = course.height(v.s); } });
    const r = shown[me]; Object.assign(vis, { s: r.s, y: r.y, v: w.t < 0 ? 0 : r.v, grounded: r.grounded, boost: r.boost, status: w.t < 0 ? 'ready' : 'run', dog: null, cine: undefined });
    racers.update(shown, course, still, time); props.update(w, course, still, time, shown); rush?.update(r, course, still); camera(r, still); view.tick(idle, still); world.update(vis, still, time, cam);
    ui.update({ w, me, course, cam, shown, time }); audio.update(vis, still); if (draw) render();
  }
  function finish() {
    const first = phase !== 'result'; phase = 'result'; menu = false; const r = w.riders[me], old = best, rank = myRank;
    const rows = (final ? final.map(([i, t]) => [w.riders[i], t]) : w.order.map((q) => [q, q.time])).map(([q, t]) => ({ name: label(q.i), id: q.id, color: colorOf(q.id), me: q.i === me, time: t }));
    if (first) { save.earn(paid); if (!net) { if (!best || r.rank < best.rank || (r.rank === best.rank && r.time < best.time)) best = { rank: r.rank, time: r.time }; keep(); } }
    ui.result({ rank, rows, paid, apples: paid - PRIZE[rank - 1], prize: PRIZE[rank - 1], record: old !== best, online: !!net, done: !!final });
  }
  return { open, frame, close, begin, get net() { return net; }, get link() { return link; }, get room() { return room; }, fake(d) { room = d; lobby(); }, get on() { return on; }, get w() { return w; }, get phase() { return phase; }, get propsRoot() { return props?.root; }, pause: () => ui.act('pause'), pick };
}
