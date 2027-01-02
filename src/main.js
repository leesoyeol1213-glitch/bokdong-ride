import * as THREE from 'three';
import { DT } from './config.js';
import { CHAPTERS, STAGES, RANKED } from './stages.js';
import { CAST, STORY, SECRET, BOOST_LINES, AWAKE_LINES, SMASH_LINES } from './story.js';
import { buildCourse } from './course.js';
import { createState, step, grade } from './sim.js';
import { createWorld } from './world.js';
import { createRider, createDog, createPerson } from './rider.js';
import { createView } from './view.js';
import { createUI } from './ui.js';
import { createAudio } from './audio.js';
import { createPortraits } from './portraits.js';
import { save } from './save.js';
import { tune, reward } from './garage.js';
import { createLog, createGhost, bitsOf, levels, splits, weekOf, weekStage, isWeek } from './ghost.js';
import { online, board, ghostOf, join, leave, send as upload, sendRest } from './online.js';
import { createBattleMode } from './battlemode.js';
import { CODE } from './net.js';
import { setupMobile } from './mobile.js';

const canvas = document.getElementById('cv');
const low = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = !low; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), rider = createRider(THREE, true), dog = createDog(THREE), view = createView(THREE, scene);
scene.add(rider.group, dog.group); dog.group.visible = false;
const ui = createUI(document.getElementById('ui')), audio = createAudio(), portraits = createPortraits(THREE, renderer, createPerson);

const mobile = setupMobile({ ui, canvas, touch: low }), VERSION = document.title.split(' v')[1];
let weekly = null; // 주간 대결 중이면 그 주의 번호(w2968)
let stage = -1, course, world, g;
let mode = 'title', acc = 0, last = 0, time = 0, freeze = 0, prevS = 0, prevY = 0, overAt = 0, replay = null, manual = false;
let cine = null, cineSeen = false, lineNo = 0, afterStory = null, paid = 0; // paid: 이번 판에서 이미 지갑에 넣은 사과
// 고스트: rival은 함께 달릴 기록 { name, steps, bike, parts, log }, log는 지금 내 주행(이어하기를 쓰면 null)
let rival = null, ghost = null, ghostRider = null, log = null, rig = null, prevGS = 0, prevGY = 0;
const visG = {};
const ENDING = { c5: STORY.epilogue, c10: STORY.epilogue2 }; // 장의 마지막 스테이지를 처음 깨면 이어지는 장면
const NONE = { jump: false, crouch: false, boost: false }, vis = {}; // vis: 물리 스텝 사이를 보간한 화면용 상태

let ratio = Math.min(devicePixelRatio || 1, low ? 1.5 : 2);
const sharp = () => Math.min(ratio, Math.max(1, Math.sqrt(5.2e6 / (innerWidth * innerHeight)))); // 4K 화면에서는 눈에 띄지 않을 만큼만 줄여 그린다
function resize() { renderer.setPixelRatio(sharp()); renderer.setSize(innerWidth, innerHeight, false); view.resize(innerWidth, innerHeight); }
addEventListener('resize', resize);

const fps = { n: 0, t: 0 }; // 의견 보내기에 적을 평균 프레임
// ── 화면 흐름 ─────────────────────────────────────────
function setMode(m, data) { mode = m; mobile.awake(m === 'play' || m === 'story'); if (m !== 'play') ui.setInfo?.({ version: VERSION, fps: fps.n ? Math.round(fps.n / fps.t) : null }); ui.show(m, data); audio.music(m !== 'title' && m !== 'pause' && m !== 'over' && m !== 'loading'); }
let warmed = -1, dark = false, wantDark = null; // 다크가 서 있는 판인지. wantDark는 시험용
function load(k) {
  const luck = wantDark ?? (!!save.stage(STAGES[k].id) && Math.random() < SECRET.odds);
  if (k !== stage || luck !== dark) {
    world?.dispose(); warmed = -1; dark = luck; stage = k; const def = STAGES[k]; course = buildCourse(dark ? { ...def, npcs: [...def.npcs, { s: def.dark, id: 'dk' }] } : def);
    world = createWorld(THREE, scene, course, { low }); view.setCourse(course);
    ui.setCourse(course, { npcLines: [...STORY.stages[STAGES[k].id].npc, SECRET.line[low ? 'touch' : 'key']], cast: CAST });
  }
  reset(0); warm();
}
// 셰이더와 버퍼를 로딩 화면 뒤에서 미리 준비한다. 안 하면 달리기 시작하는 순간 0.5초쯤 멈춘다.
function warm() {
  if (warmed === stage) return; warmed = stage;
  const undo = world.warm?.(), undoRider = rider.warm?.(), show = dog.group.visible; dog.group.visible = true;
  for (const s of [0, course.finish * 0.5]) { // 컷신 재질까지 포함해 두 지점에서 한 번씩 그려 둔다
    Object.assign(vis, g, { s, y: course.height(s), v: 0, cine: 0.8, cineFull: true }); const p = course.pose(s, 0);
    rider.group.position.set(p.x, vis.y, p.z); rider.group.rotation.y = -p.ang; dog.group.position.copy(rider.group.position);
    rider.update(vis, 0, 0); world.update(vis, 0, time, view.camera); view.update(vis, 0, 'play', time, calm, 0); renderer.render(scene, view.camera);
  }
  dog.group.visible = show; undo?.(); undoRider?.(); vis.cine = undefined; rider.update({ ...g, cine: undefined }, 0, 0); view.cut();
}
function reset(from, keep = null) {
  const { bike, parts } = weekly ? { bike: 'first', parts: {} } : save.garage; rider.setBike(bike); // 주간 대결은 모두 같은 자전거
  g = createState(course, from, tune(bike, parts)); if (!keep) paid = 0;
  rig = { bike, parts: levels(parts) }; const fresh = from === 0 && !keep; log = fresh ? createLog() : null; ghost = fresh && rival ? createGhost(course, rival) : null; prevGS = prevGY = 0; ui.setGhost(ghost ? { name: rival.name, at: rival.at ||= splits(course, rival) } : null);
  if (keep) { g.got.set(keep.got); for (const f of ['apples', 't', 'hits', 'perfects', 'bestCombo', 'smashes', 'near', 'topSpeed', 'bumps', 'glides', 'lamps']) g[f] = keep[f]; }
  prevS = g.s; prevY = g.y; acc = freeze = overAt = 0; cine = null; awake = false; chain = 0; dog.group.visible = false; world.reset(g); view.cut();
}
// 무거운 준비(세계 생성, 초상화)는 로딩 화면이 한 번 그려진 다음에 한다
function prepare(work, then) { setMode('loading'); const run = () => { work(); then(); }; if (manual) run(); else requestAnimationFrame(() => setTimeout(run, 30)); }
function talk(lines, then) {
  if (!lines?.length) return then();
  prepare(() => portraits.prepare(lines), () => { afterStory = then; audio.setScene('story'); setMode('story', { lines, cast: CAST, portraits: portraits.prepare(lines) }); });
}
const OPEN = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('open'); // 내 PC에서 미리 볼 때만: 모든 스테이지를 열고 가장 새로운 것부터
const unlocked = (k) => OPEN || k === 0 || !!save.stage(STAGES[k - 1].id);
function map() {
  const list = STAGES.map((def, k) => ({ def, unlocked: unlocked(k), best: 0, rank: null, stars: 0, ...save.stage(def.id) }));
  const open = list.findIndex((q) => q.unlocked && !q.rank);
  audio.setScene('map'); setMode('map', { purse: save.garage.apples, chapters: CHAPTERS, stages: list, next: OPEN ? STAGES.length - 1 : open < 0 ? stage : open });
}
function play(from = 0, keep = null) { reset(from, keep); audio.setScene(STAGES[stage].id); setMode('play'); }
function readyGhost() { // 첫 대결 때만 만들고, 달리기 전에 한 번 그려 둔다
  if (!ghostRider) { ghostRider = createRider(THREE); ghostRider.ghostly(); scene.add(ghostRider.group); }
  ghostRider.setBike(rival.bike); ghostRider.group.visible = true; const p = course.pose(0, 0); ghostRider.group.position.set(p.x, course.height(0), p.z); ghostRider.update(g, 0, 0); renderer.render(scene, view.camera);
}
function enter(k, run = null, week = null) {
  if (!STAGES[k] || (!week && !unlocked(k))) return; rival = run; weekly = week; ui.setWeek(week);
  const id = STAGES[k].id;
  prepare(() => { load(k); if (rival) readyGhost(); cineSeen = false; lineNo = 0; }, () => { if (weekly || save.seen(id)) play(); else talk(save.seen(id + '-open') ? null : STORY.opening[id], () => { save.mark(id + '-open'); talk(STORY.stages[id].intro, () => { save.mark(id); play(); }); }); });
}
function finished() {
  const def = STAGES[stage], r = grade(g, course), key = weekly || def.id, rec = weekly ? { best: r.score, isBest: false, first: false, newStars: 0 } : save.record(def.id, r); if (weekly) save.dropWeeks(weekly);
  const pay = reward({ apples: g.apples, first: rec.first, newStars: rec.newStars }) - paid, purse = save.earn(pay);
  // 처음부터 이어하기 없이 달린 주행만 기록이 된다
  const run = log && { steps: log.steps, ...rig, log: log.text() }, better = run && save.keepGhost(key, run);
  const duel = run && rival && ghost ? { name: rival.name, diff: run.steps - rival.steps } : null;
  ui.setRank(null); ui.setTop(); if (better && online && save.me && (weekly || stage < RANKED)) upload(key).then((r) => { ui.setRank(r && !r.error ? { ...r, name: save.me?.name } : null); ui.setTop(); });
  const end = def.id + '-end', seenEnd = () => save.mark(end); // 끝 대화를 다 봤을 때만 표시한다. 중간에 닫으면 다음 완주 때 다시 나온다
  const result = () => { audio.setScene(def.id); setMode('finish', { ...r, weekly: !!weekly, ranked: !!weekly || stage < RANKED, time: g.t, steps: run?.steps, better, duel, joined: !!save.me, online, best: rec.best, isBest: rec.isBest, pay, purse, bonus: (rec.first ? 100 : 0) + rec.newStars * 50, missionText: def.mission.text, hasNext: !weekly && stage < STAGES.length - 1 }); };
  overAt = 0; mode = 'coast'; coast = 1.6; coastThen = () => {
    if (weekly || save.seen(end)) return result();
    talk(STORY.stages[def.id].outro, () => ENDING[def.id] ? talk(ENDING[def.id], () => { seenEnd(); result(); }) : (seenEnd(), result()));
  };
}
let coast = 0, coastThen = null;
let awake = false, chain = 0; // 각성: 보이는 모습과 소리만 바뀐다. 속도, 시간, 점수는 보통 부스터와 같다(랭킹 기록이 그대로 통하도록)
const tap = (name, fn) => ui.on(name, (d) => { audio.unlock(); fn(d); });
tap('start', () => { mobile.fullscreen(); if (save.seen('prologue')) map(); else talk(STORY.prologue, () => { save.mark('prologue'); map(); }); });
tap('stage', (k) => enter(k)); tap('map', () => { const home = weekly && !save.seen('prologue'); weekly = null; ui.setWeek(null); reset(0); if (home) setMode('title'); else map(); });
tap('week', () => { const id = weekOf(Date.now()); enter(STAGES.indexOf(weekStage(id)), null, id); });
tap('restart', () => { cineSeen = false; play(); }); tap('retry', () => play(g.cp, g));
tap('next', () => enter(stage + 1));
// 자전거 가게: 뒤에 서 있는 복동이가 고른 자전거를 바로 타 본다
const shop = (d) => ui.setGarage({ ...save.garage, ...d });
tap('garage', () => { reset(0); audio.setScene('map'); setMode('garage'); shop(); });
// 랭킹과 대결. ui는 그리기만 하고 서버 일은 여기서 한다
let sending = false;
ui.on('board', async (done) => { const wk = weekOf(Date.now()), ids = [...STAGES.slice(0, RANKED).map((d) => d.id), wk], mine = Object.fromEntries(ids.map((q) => [q, save.ghost(q)])), base = { online, week: wk, me: save.me, mine }; done(base); if (!online) return;
  if (save.me && !sending && Object.values(mine).some((q) => q && !q.sent)) { sending = true; await sendRest(ids); sending = false; }
  const r = await board(); done({ ...base, me: save.me, ...r }); });
ui.on('join', async (d) => d.done(await join(d.name))); ui.on('leave', async (d) => d.done(await leave()));
tap('duel', async (d) => { const wk = isWeek(d.stage) ? d.stage : null, k = wk ? STAGES.indexOf(weekStage(wk)) : STAGES.findIndex((q) => q.id === d.stage), own = save.ghost(d.stage), r = d.id === 'mine' ? own && { ...own, name: '내 최고 기록' } : await ghostOf(d.stage, d.id); if (!r || r.error) return d.done(r?.error || 'none'); d.done(null); enter(k, { name: r.name, steps: r.steps, bike: r.bike, parts: r.parts, log: r.log }, wk); });
tap('tryBike', (id) => rider.setBike(id));
for (const [name, fn] of [['equip', 'equip'], ['buyBike', 'buyBike'], ['buyPart', 'buyPart']]) tap(name, (id) => { if (save[fn](id)) audio.onEvent({ type: name === 'equip' ? 'equip' : 'buy' }, g); rider.setBike(name === 'buyPart' ? ui.trying || save.garage.bike : save.garage.bike); shop(); });
ui.on('backup', (d) => d(save.code())); ui.on('restore', (d) => { const ok = save.restore(d.code); d.done(ok); if (ok) { reset(0); map(); } });
tap('storyDone', () => { const f = afterStory; afterStory = null; f?.(); });
ui.on('skip', () => { if (cine && cine.t > 0.15) cine.t = cine.dur; });
ui.on('sound', (e) => audio.onEvent(e, g));
const pause = () => { if (mode === 'play' && g.status === 'run') setMode('pause'); };
ui.on('pause', pause); ui.on('resume', () => { if (mode === 'pause') { setMode('play'); freeze = 0.5; } }); // 재개 직후 잠깐 숨 고를 시간
ui.on('bright', (v) => world?.setBright?.(v));
ui.on('mute', () => audio.setMuted(!audio.muted));
addEventListener('blur', () => { if (!manual) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !manual) pause(); });

// ── 배틀 모드: 스토리 세계를 치우고 battlemode.js에 화면을 넘긴다. 나오면 다시 짓는다
view.render = () => renderer.render(scene, view.camera);
let battle = null;
const openBattle = (code) => {
  battle ||= createBattleMode({ THREE, scene, view, audio, portraits, save, low, calm, host: document.getElementById('ui'), later: (f) => { if (manual) f(); else requestAnimationFrame(() => setTimeout(f, 30)); },
    onExit() { rider.group.visible = true; prepare(() => load(0), () => setMode('title')); } });
  mobile.fullscreen(); setMode('battle'); mobile.awake(true); world?.dispose(); world = null; stage = warmed = -1; rider.group.visible = dog.group.visible = false; if (ghostRider) ghostRider.group.visible = false; battle.open(code);
};
tap('battle', () => openBattle());

// ── 한 프레임 ─────────────────────────────────────────
function send(e) { world.onEvent(e, g); rider.onEvent(e); view.onEvent(e, g); ui.onEvent(e, g); audio.onEvent(e, g); }
function dispatch(e) {
  if (e.type === 'boost') { // 부스터는 컷신이 끝나는 순간 터진다
    const full = !cineSeen && !calm; cineSeen = true; awake = g.hits === 0; chain = 0;
    cine = { t: 0, dur: full ? 1.7 : 0.6, full }; send({ type: 'cineStart', full, awake, line: awake ? AWAKE_LINES[lineNo++ % AWAKE_LINES.length] : BOOST_LINES[lineNo++ % BOOST_LINES.length] }); return;
  }
  if (awake && e.type === 'smash') { chain++; e = { ...e, chain, line: SMASH_LINES[(lineNo + chain) % SMASH_LINES.length] }; } else if (awake && e.type === 'boostEnd') e = { ...e, awake };
  send(e);
  if (e.type === 'hit' || e.type === 'dogBite') freeze = 0.09;
  if (e.type === 'smash') freeze = e.chain ? 0.075 : 0.04;
  if (e.type === 'fall' || e.type === 'respawn') { prevS = g.s; prevY = g.y; }
  if (e.type === 'gameover') overAt = time + 0.9;
  if (e.type === 'finish') finished();
}
// ui.input은 읽을 때마다 누름을 하나씩 꺼내므로 스텝마다 이 순서로 딱 한 번만 읽는다
const pad = { jump: false, crouch: false, boost: false };
function readInput() { const i = ui.input; pad.jump = i.jump; pad.crouch = i.crouch; pad.boost = i.boost; return pad; }
function simulate(dt) {
  if (cine) { cine.t += dt; if (cine.t < cine.dur) return; cine = null; view.cut(); send({ type: 'cineEnd' }); send({ type: 'boost', awake }); return; }
  if (freeze > 0) { freeze -= dt; return; }
  acc = Math.min(acc + dt, 0.1);
  while (acc >= DT && g.status === 'run' && !cine) {
    acc -= DT; prevS = g.s; prevY = g.y;
    const inp = replay ? replay.shift() || NONE : readInput(); log?.push(bitsOf(inp)); step(g, inp, course, DT);
    if (ghost) { prevGS = ghost.g.s; prevGY = ghost.g.y; ghost.step(); }
    if (g.events.length) for (const e of g.events.slice()) dispatch(e);
  }
}
function frame(dt, draw = true) {
  if (battle?.on) return battle.frame(dt, draw, view.render);
  if (!world) return; // 배틀에서 나와 다시 짓는 동안
  time += dt;
  if (mode === 'play') { if (g.status === 'run') simulate(dt); else if (overAt && time > overAt) { overAt = 0; const half = Math.max(0, Math.floor(g.apples / 2) - paid); paid += half; setMode('over', { pay: half, purse: save.earn(half) }); } }
  if (g.status === 'finish') { // 결승선을 지나 천천히 멈춘다
    g.v = Math.max(0, g.v - 7 * dt); g.s = Math.min(course.finish + 60, g.s + g.v * dt); g.boost = 0;
    const h = course.height(g.s); g.y = g.y > h + 0.05 ? Math.max(h, g.y - 9 * dt) : h; g.grounded = g.y <= h; prevS = g.s; prevY = g.y;
    if (mode === 'coast' && (coast -= dt) <= 0) { const f = coastThen; coastThen = null; f(); }
  }
  const running = mode === 'play' && g.status === 'run', k = running && !cine ? Math.min(1, acc / DT) : 1;
  Object.assign(vis, g); vis.s = prevS + (g.s - prevS) * k; vis.y = prevY + (g.y - prevY) * k;
  vis.cine = cine ? Math.min(1, cine.t / cine.dur) : undefined; vis.cineFull = !!cine?.full; if (awake && !cine && g.boost <= 0) awake = false; vis.awake = awake && (!cine?.full || vis.cine > 0.42);
  if (!running && g.status !== 'finish') vis.v = 0;
  const vdt = mode === 'pause' ? 0 : dt, p = course.pose(vis.s, 0), slope = course.slope(vis.s);
  rider.group.position.set(p.x, vis.y, p.z); rider.group.rotation.y = -p.ang; rider.update(vis, vdt, slope);
  rider.group.visible = mode !== 'story'; // 대화 초상화와 겹치지 않게
  if (ghostRider) {
    const on = !!ghost && mode !== 'story' && mode !== 'garage' && mode !== 'map'; ghostRider.group.visible = on;
    if (on) { const q = Object.assign(visG, ghost.g); q.s = prevGS + (q.s - prevGS) * k; q.y = prevGY + (q.y - prevGY) * k; const o = course.pose(q.s, -0.95); ghostRider.group.position.set(o.x, q.y, o.z); ghostRider.group.rotation.y = -o.ang; ghostRider.update(q, cine ? 0 : vdt, course.slope(q.s)); }
  }
  dog.group.visible = !!g.dog;
  if (g.dog) { const d = course.pose(g.dog.s, 0.5); dog.group.position.set(d.x, course.height(g.dog.s), d.z); dog.group.rotation.set(0, -d.ang, 0); dog.update(cine ? 0 : vdt); }
  view.update(vis, vdt, running ? 'play' : g.status === 'finish' ? 'finish' : g.status === 'over' || mode === 'pause' ? 'play' : 'title', time, calm, slope);
  view.shift(mode === 'garage' ? 1 : 0);
  view.tick(running ? vis : NONE, cine ? 0 : vdt);
  world.mate(!ghost && ['play', 'pause', 'over', 'coast', 'finish'].includes(mode));
  world.update(vis, vdt, time, view.camera);
  ui.update(vis, dt); audio.update(vis, mode === 'pause' ? 0 : dt);
  if (draw) renderer.render(scene, view.camera);
}
let slow = 0, seen = 0;
function loop(now) {
  requestAnimationFrame(loop); if (manual) return;
  const raw = (now - last) / 1000, dt = Math.min(0.05, Math.max(0, raw)); last = now; frame(dt);
  if (mode === 'play' && raw < 0.5) { fps.n++; fps.t += raw; }
  // 느린 기기는 해상도를 자동으로 낮춘다
  if ((mode === 'play' || battle?.phase === 'race') && raw < 0.5) { seen++; if (raw > 0.024) slow++; if (seen >= 90) { if (slow > 45 && ratio > 0.8) { ratio = Math.max(0.8, sharp() * 0.8); renderer.setPixelRatio(sharp()); } seen = slow = 0; } }
}
load(0); resize(); setMode('title');
const invited = new URLSearchParams(location.search).get('room'); if (online && CODE.test(invited || '')) openBattle(invited); // 카톡으로 받은 초대 링크
 requestAnimationFrame((t) => { last = t; loop(t); window.__boot?.(); });

// 자동 검사용 (tools/shot.mjs)
window.__ride = {
  get g() { return g; }, get mode() { return mode; }, get stage() { return stage; }, get course() { return course; }, get cine() { return cine; }, info: renderer.info, camera: view.camera, tall: view.tall, scene, STAGES, save,
  manual(b) { manual = b; }, frame, map, enter, get ghost() { return ghost; }, get rival() { return ghostRider; }, get log() { return log; },
  seek(k, s, patch = {}) { load(k); play(s); Object.assign(g, { v: 15 }, patch); prevS = g.s; prevY = g.y; view.cut(); },
  get battle() { return battle; },
  feed(list) { replay = list; }, dark(v) { wantDark = v; },
  replay(k, list) { load(k); cineSeen = false; replay = null; play(); g.hearts = 99; replay = list; },
};
