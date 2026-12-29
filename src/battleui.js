// 배틀 화면: 선수 고르기, 조작 단추, 등수와 아이템, 순위표. 게임 상태는 읽기만 한다.
import { ITEMS } from './battle.js';
const S = (body) => `<svg viewBox="0 0 48 48" fill="none" stroke="#3a2417" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICON = {
  apple: S('<path d="M24 14c-9-5-17 1-17 12 0 10 8 17 13 16 2 0 3-1 4-1s2 1 4 1c5 1 13-6 13-16 0-11-8-17-17-12z" fill="#e8402f"/><path d="M24 14c0-4 1-7 3-9"/><path d="M27 10c3-5 8-6 12-4-2 5-7 7-12 4z" fill="#7cc05e"/>'),
  dog: S('<path d="M12 14C6 12 3 20 6 28c3 3 6 0 7-4M36 14c6-2 9 6 6 14-3 3-6 0-7-4" fill="#a8713a"/><path d="M11 22c0-9 6-13 13-13s13 4 13 13c0 11-5 18-13 18S11 33 11 22z" fill="#e5b062"/><path d="M24 24c-6 0-9 4-9 8s4 8 9 8 9-4 9-8-3-8-9-8z" fill="#fff3dc"/><circle cx="18" cy="20" r="2" fill="#3a2417"/><circle cx="30" cy="20" r="2" fill="#3a2417"/><path d="M21 27h6l-3 3z" fill="#3a2417"/><path d="M24 30v3M20 34c3 2 5 2 8 0"/>'),
  fish: S('<path d="M6 25c7-11 21-12 29-3l8-7c-1 6-1 14 0 20l-8-7c-8 9-22 8-29-3z" fill="#5fa8d8"/><path d="M10 25c7 6 16 7 24 1" stroke="#e8f6ff"/><circle cx="14" cy="23" r="1.8" fill="#3a2417"/><path d="M22 17l3 5M28 18l2 5" stroke-width="2"/>'),
  jar: S('<path d="M15 12h18l1 4c7 5 7 19-2 26H16c-9-7-9-21-2-26z" fill="#8a4b2f"/><rect x="13" y="7" width="22" height="6" rx="3" fill="#b06a44"/><path d="M12 27c8 3 16 3 24 0" stroke="#d99a6c"/>'),
  banner: S('<path d="M7 6v37M41 6v37"/><path d="M7 12c11 4 23-3 34 0v18c-11-3-23 4-34 0z" fill="#fffaf0"/><path d="M13 18c8 2 15-2 22 0M13 25c6 1 12-2 18-1" stroke="#d8362c"/>'),
  cloud: S('<path d="M14 29c-9 0-9-12 0-12 1-9 16-11 19-2 9-1 10 14 1 14z" fill="#9aa8c4"/><path d="M15 35l-2 6M24 35l-2 7M33 35l-2 6" stroke="#3f94e0"/>'),
  basket: S('<path d="M5 21h38l-5 16c-7 5-21 5-28 0z" fill="#d8a75c"/><ellipse cx="24" cy="21" rx="19" ry="6" fill="#f3d79c"/><path d="M12 30c8 3 16 3 24 0" stroke="#9a6c34"/>'),
  gayageum: S('<path d="M5 33L36 7l7 8-29 27z" fill="#b5713c"/><path d="M12 34L38 11M15 37l25-22" stroke="#fff3d6" stroke-width="1.8"/><path d="M34 33c4-1 7-4 8-8M36 41c6-2 9-6 10-11" stroke="#a45fd0"/>'),
};
const ARROW = (d) => S(`<path d="${d < 0 ? 'M31 8L13 24l18 16z' : 'M17 8l18 16-18 16z'}" fill="#fff6e0"/>`), JUMP = S('<path d="M24 6l15 16h-9v10H18V22H9z" fill="#fff6e0"/><path d="M13 41h22"/>');
const hex = (c) => '#' + c.toString(16).padStart(6, '0'), won = (n) => n.toLocaleString('ko-KR'), clock = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

export function createBattleUI(host, act) {
  const el = (tag, cls = '', ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k != null) e.append(k); return e; }, svg = (s) => { const e = el('span', 'bic'); e.innerHTML = s; return e; };
  const root = el('div', 'bui btl'); root.hidden = true; host.append(root);
  let live = false, view = '', seen = {}, tags = [], dots = [], toastT = 0, info = null;
  const btn = (label, cls, fn) => { const b = el('button', 'btn ' + cls, label); b.type = 'button'; b.addEventListener('click', () => { act.tap(); fn(); }); return b; };
  // 조작 단추: 누르는 순간 바로 반응한다
  const pad = (cls, icon, label, k, v) => { const b = el('button', 'bpad ' + cls, svg(icon)); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-label', label); b.dataset.t = { pl: '왼쪽', pr: '오른쪽', pj: '점프', pi: '아이템' }[cls]; b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('on'); act.input(k, v); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => b.classList.remove('on')); return b; };
  const L = pad('pl', ARROW(-1), '왼쪽 줄로', 'move', -1), R = pad('pr', ARROW(1), '오른쪽 줄로', 'move', 1), J = pad('pj', JUMP, '점프', 'jump', 1), I = pad('pi', '', '아이템 쓰기', 'item', 1), iTip = el('b', 'itip');
  const rankN = el('b', 'rn'), rankOf = el('span', 'rof'), rank = el('div', 'brank ol', rankN, rankOf), appleN = el('b'), apples = el('div', 'bapple ol', svg(ICON.apple), appleN), bar = el('div', 'bbar'), toast = el('div', 'btoast'), count = el('div', 'bcount ol'), warn = el('div', 'bwarn'), quit = el('button', 'round bquit', svg(S('<path d="M17 11v26M31 11v26" stroke-width="6"/>')));
  quit.type = 'button'; quit.setAttribute('aria-label', '일시정지'); quit.addEventListener('click', () => act.pause()); toast.setAttribute('role', 'status');
  const layer = el('div', 'btags'), hud = el('div', 'bhud', layer, el('div', 'btop', rank, apples), bar, quit, toast, warn, count, L, R, J, el('div', 'bitem', iTip, I)), sheet = el('div', 'bsheet'), wait = el('div', 'bwait', el('p', 'ol', '친구들 모으는 중…')); root.append(hud, sheet, wait);
  const net = el('div', 'bnet', '연결이 느려요…'); net.hidden = true; net.setAttribute('role', 'status'); root.append(net); let slow = false, cut = false; const paintNet = () => { net.hidden = !(slow || cut); net.textContent = cut ? '다시 연결하는 중…' : '연결이 느려요…'; };
  const tip = el('p', 'btip'); tip.setAttribute('role', 'status'); let lobbyKey = '';
  const show = (v) => { view = v; root.hidden = v === 'off'; live = v !== 'off'; hud.hidden = !['race', 'pause', 'done'].includes(v); sheet.hidden = !['pick', 'pause', 'result', 'friends', 'lobby'].includes(v); sheet.classList.toggle('sky', ['pick', 'friends', 'lobby'].includes(v)); net.hidden = net.hidden || v === 'off' || v === 'pick'; hud.inert = v !== 'race'; };
  show('off'); wait.hidden = true;
  // 숨은 선수: 선수 고르기나 대기실에서 D, A, R, K를 차례로 누르거나 제목을 일곱 번 두드린다
  let word = '', taps = 0, tapAt = 0; const hush = () => ['pick', 'lobby'].includes(view);
  addEventListener('keydown', (e) => { if (!live || !hush() || e.repeat || e.target.matches?.('input')) return; word = (word + (/^Key[A-Z]$/.test(e.code) ? e.code[3] : ' ')).slice(-4); if (word === 'DARK') { word = ''; act.secret(); } }, true);
  sheet.addEventListener('pointerdown', (e) => { if (!hush() || !e.target.closest('h2')) return; const t = performance.now(); taps = t - tapAt < 900 ? taps + 1 : 1; tapAt = t; if (taps === 7) { taps = 0; act.secret(); } });
  const KEYS = { ArrowLeft: ['move', -1], KeyA: ['move', -1], ArrowRight: ['move', 1], Space: ['jump', 1], ArrowUp: ['jump', 1], KeyW: ['jump', 1], KeyD: ['item', 1], ShiftLeft: ['item', 1], ShiftRight: ['item', 1], KeyX: ['item', 1] };
  addEventListener('keydown', (e) => { if (live && e.target.matches?.('input')) { e.stopImmediatePropagation(); return; } if (!live || e.code === 'KeyM' || e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation();
    if (view === 'race') { const k = KEYS[e.code]; if (k) { e.preventDefault(); if (!e.repeat) { root.classList.remove('touch'); act.input(...k); } } else if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) act.pause(); return; }
    if (view === 'pause' && (e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) act.resume(); if (view === 'pick' && e.code === 'Escape') act.exit(); if (view === 'friends' && e.code === 'Escape') act.choose(); }, true);
  addEventListener('blur', () => { if (view === 'race') act.pause('blur'); }); document.addEventListener('visibilitychange', () => { if (document.hidden && view === 'race') act.pause('blur'); });
  root.addEventListener('contextmenu', (e) => e.preventDefault()); root.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') root.classList.add('touch'); });
  const howTo = () => (root.classList.contains('touch') || matchMedia('(pointer: coarse)').matches ? '왼손으로 줄 옮기기, 오른손으로 점프와 아이템. 상자를 먹으면 아이템이 나와요' : '← → 줄 옮기기, Space 점프, D 아이템. 상자를 먹으면 아이템이 나와요');
  const grid = (list) => 'bfaces' + (list.length > 9 ? ' ten' : '');
  const hold = el('div', 'bhold', '친구들을 기다리는 중…'); hold.hidden = true; hud.append(hold, el('p', 'bkeys', '← → 줄 옮기기 · Space 점프 · D 아이템')); const known = {}; const busy = (v) => { for (const b of sheet.querySelectorAll('.friends button:not(.back)')) b.disabled = v; if (v) { tip.textContent = '연결하는 중…'; tip.classList.remove('bad'); } };
  const card = (cls, ...kids) => { sheet.replaceChildren(el('div', 'bcard ' + cls, ...kids)); };

  return {
    act: (k) => act[k]?.(), hide() { show('off'); wait.hidden = true; }, loading(v) { wait.hidden = !v; if (v) { show('load'); root.hidden = false; } },
    pick(d) {
      let who = d.who, level = d.level; const faces = d.list.map((q) => { const im = el('img'); im.src = q.face; im.alt = ''; im.draggable = false; const b = el('button', 'bface', im, el('span', q.name.length > 4 ? 'long' : '', q.name)); b.type = 'button'; b.style.setProperty('--c', hex(q.color)); b.addEventListener('click', () => { act.tap(); who = q.id; paint(); }); return b; }), lv = d.levels.map((n, i) => { const b = el('button', 'bseg', n); b.type = 'button'; b.addEventListener('click', () => { act.tap(); level = i; paint(); }); return b; });
      const paint = () => { faces.forEach((b, i) => { const on = d.list[i].id === who; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); lv.forEach((b, i) => { b.classList.toggle('on', i === level); b.setAttribute('aria-pressed', i === level); }); }; paint();
      const go = btn('출발!', 'main', () => act.start({ who, level }));
      card('pick', el('h2', '', '아이템 배틀'), el('p', 'bsub', d.best ? `${d.track} · 최고 ${d.best.rank}등 ${clock(d.best.time)}` : `${d.track} · 친구 7명과 겨뤄요`), el('p', 'bhow', howTo()), el('div', grid(d.list), ...faces), el('div', 'bfoot', el('div', 'bsegs', ...lv), btn('뒤로', 'sub', () => act.exit()), d.online ? btn('친구와 함께', 'sub', () => act.friends()) : null, go)); show('pick'); go.focus({ preventScroll: true });
    },
    race(d) {
      info = d; show('race'); root.classList.toggle('touch', d.touch); seen = {}; toast.className = 'btoast'; warn.className = 'bwarn'; count.textContent = ''; rankOf.textContent = `/${d.total}`; root.classList.remove('fin');
      dots = d.riders.map((r) => { const e = el('i', r.me ? 'mine' : ''); e.style.background = hex(r.color); return e; }); bar.replaceChildren(...dots.slice(1), dots[0]); tags = d.riders.map((r) => { const e = el('span', 'btag' + (r.human ? ' man' : ''), r.name); e.style.setProperty('--c', hex(r.color)); e.hidden = true; return e; }); layer.replaceChildren(...tags);
    },
    link(ok) { cut = !ok; paintNet(); }, late(v) { if (slow !== v) { slow = v; paintNet(); } }, oops(m) { tip.textContent = m; tip.classList.add('bad'); busy(false); }, shared(m) { tip.textContent = m; tip.classList.remove('bad'); }, busy: (v) => busy(v),
    waiting(v) { if (seen.waiting === v) return; seen.waiting = v; hold.hidden = !v; },
    friends(d) {
      cut = slow = false; paintNet(); tip.textContent = d.error; tip.classList.toggle('bad', !!d.error); const field = (label, value, max, mode) => { const i = el('input', 'say1'); i.value = value; i.maxLength = max; i.inputMode = mode; i.autocomplete = 'off'; i.setAttribute('aria-label', label); i.placeholder = label; return i; };
      const name = field('별명', d.name, 8, 'text'), code = field('방 번호', d.code, 5, 'numeric'), enter = () => act.enter(name.value, code.value.trim()); name.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (d.invited) enter(); else act.make(name.value); } }); code.addEventListener('keydown', (e) => { if (e.key === 'Enter') enter(); });
      card('small friends', el('h2', '', d.invited ? '초대받았어요!' : '친구와 함께'), el('p', 'bsub', d.invited ? `방 ${d.code}` : '여덟 명까지 함께 달려요'), el('label', 'bline', el('span', '', '내 별명'), name), d.invited ? btn('들어가기', 'main', enter) : btn('방 만들기', 'main', () => act.make(name.value)), d.invited ? null : el('div', 'bline', code, btn('들어가기', 'sub', enter)), tip, d.old ? btn('새로고침', 'main', () => act.reload()) : null, d.kakao ? btn('크롬·사파리로 열기', 'sub', () => act.outside()) : null, el('div', 'bfoot', btn('뒤로', 'sub back', () => act.choose()))); lobbyKey = ''; show('friends'); if (d.invited && !d.name) name.focus({ preventScroll: true });
    },
    lobby(d) {
      const R = d.room, me = R.list.find((q) => q.n === R.you), boss = R.host === R.you, key = JSON.stringify(R); if (view === 'lobby' && key === lobbyKey) return; if (view !== 'lobby') { tip.textContent = howTo(); tip.classList.remove('bad'); } lobbyKey = key;
      const faces = d.list.map((q) => { const p = R.list.find((o) => o.who === q.id), im = el('img'); im.src = q.face; im.alt = ''; im.draggable = false; const b = el('button', 'bface' + (p === me ? ' on' : p ? ' taken' : ''), im, el('span', p ? 'bwho' : q.name.length > 4 ? 'long' : '', p ? p.name : q.name)); b.type = 'button'; b.style.setProperty('--c', hex(q.color)); b.setAttribute('aria-label', p ? `${q.name}, ${p.name}${p.n === R.host ? ' (방장)' : ''}` : q.name); if (p && p.n === R.host) b.append(el('em', '', '방장')); if (p && p !== me) b.disabled = true; b.addEventListener('click', () => { act.tap(); act.who(q.id); }); return b; });
      const lv = d.levels.map((n, i) => { const b = el('button', 'bseg' + (i === R.level ? ' on' : ''), n); b.type = 'button'; b.disabled = !boss; b.setAttribute('aria-pressed', i === R.level); b.addEventListener('click', () => { act.tap(); act.level(i); }); return b; });
      const go = btn(R.racing ? '친구들이 달리는 중…' : boss ? '출발!' : '방장을 기다려요', 'main go', () => act.go()); go.disabled = R.racing || !boss;
      card('pick lobby', el('h2', '', `방 ${R.code}`), el('p', 'bsub', R.list.length < 8 ? `${R.list.length}명 모임 · 빈자리는 컴퓨터가 달려요` : '8명 모두 모였어요!'), el('div', grid(d.list), ...faces), tip, el('div', 'bfoot', btn(root.classList.contains('touch') || matchMedia('(pointer: coarse)').matches ? '카톡으로 초대' : '초대 링크 복사', 'sub invite', () => act.share()), el('div', 'bsegs', ...lv), btn('나가기', 'sub', () => act.leaveRoom()), go)); show('lobby');
    },
    pause(v, far) { if (v && far) { card('small', el('h2', '', '친구들은 계속 달려요'), btn('계속 달리기', 'main', () => act.resume()), el('div', 'bfoot', btn('방에서 나가기', 'sub', () => act.leaveRoom()))); show('pause'); } else if (v) { card('small', el('h2', '', '잠깐 멈춤'), btn('계속 달리기', 'main', () => act.resume()), el('div', 'bfoot', btn('다시', 'sub', () => act.again()), btn('선수 고르기', 'sub', () => act.choose()), btn('나가기', 'sub', () => act.exit()))); show('pause'); } else show('race'); },
    count(n) { count.textContent = n || '출발!'; count.classList.remove('pop'); void count.offsetWidth; count.classList.add('pop'); },
    toast(m, tone = '') { toast.textContent = m; toast.className = 'btoast'; void toast.offsetWidth; toast.className = 'btoast show ' + tone; clearTimeout(toastT); toastT = setTimeout(() => { toast.className = 'btoast'; }, 1700); },
    used() { I.classList.remove('hit'); void I.offsetWidth; I.classList.add('hit'); }, done(n) { root.classList.add('fin'); count.textContent = `${n}등!`; count.classList.remove('pop'); void count.offsetWidth; count.classList.add('pop'); },
    result(d) {
      count.textContent = ''; const rows = d.rows.map((r, i) => { const e = el('li', r.me ? 'mine' : '', el('b', '', i + 1), el('i'), el('span', '', r.name), el('em', '', r.time ? clock(r.time) : '달리는 중')); e.children[1].style.background = hex(r.color); return e; });
      const again = d.online ? btn('방으로', 'main', () => act.lobby()) : btn('한 판 더!', 'main', () => act.again()); card('result', el('h2', '', d.rank === 1 ? '1등! 충주의 바람!' : `${d.rank}등으로 들어왔어요`), el('ol', 'brows', ...rows), el('p', 'bpay', svg(ICON.apple), el('b', '', `+${won(d.paid)}`), el('span', '', `주운 사과 ${d.apples} + 등수 상금 ${d.prize}`)), el('div', 'bfoot', ...(d.online ? [btn('방에서 나가기', 'sub', () => act.leaveRoom())] : [btn('나가기', 'sub', () => act.exit()), btn('선수 고르기', 'sub', () => act.choose())]), again)); show('result'); again.focus({ preventScroll: true });
    },
    update({ w, me, course, cam, shown, time }) {
      if (hud.hidden) return; const r = w.riders[me], put = (k, v, f) => { if (seen[k] !== v) { seen[k] = v; f(v); } };
      put('learn', w.t < 2.5, (v) => root.classList.toggle('learn', v)); put('go', w.t > 0.8, (v) => { if (v) count.textContent = ''; }); put('rank', r.rank, (v) => { rankN.textContent = v; rank.classList.remove('pop'); void rank.offsetWidth; rank.classList.add('pop'); }); put('ap', r.apples, (v) => { appleN.textContent = v; });
      const rolling = r.roll > 0, K = Object.keys(ITEMS), icon = r.item ? (rolling ? K[Math.floor(time * 14) % K.length] : r.item) : ''; put('item', icon, (v) => { I.firstChild.innerHTML = v ? ICON[v] : ''; }); put('ready', r.item && !rolling ? r.item : '', (v) => { I.classList.toggle('ready', !!v); iTip.textContent = v ? ITEMS[v].name : ''; if (v && (known[v] = (known[v] || 0) + 1) <= 2) iTip.append(el('small', '', ITEMS[v].tip)); /* 처음 두 번은 쓰임새도 알려 준다 */ iTip.hidden = !v; I.setAttribute('aria-label', v ? `${ITEMS[v].name} 쓰기. ${ITEMS[v].tip}` : '아이템 없음'); });
      const dog = w.things.find((t) => (t.type === 'dog' || t.type === 'fish') && t.to === me), wave = w.things.find((t) => t.type === 'wave' && t.by !== me && Math.abs(t.s - r.s) < 17); put('warn', dog ? (Math.abs(r.s - dog.s) < (dog.type === 'fish' ? 6 : 3.4) ? 'jump' : dog.type) : wave ? (wave.life < 0.45 ? 'jump' : 'wave') : r.slow > 0 ? 'rain' : '', (v) => { warn.className = 'bwarn' + (v ? ' show ' + v : ''); if (v) warn.textContent = { jump: '지금 뛰어!', dog: '누룽지가 물러 와요', fish: '고등어가 날아와요!', wave: '가야금 소리… 뛸 준비!', rain: '먹구름! 사과로 벗어나요' }[v]; });
      shown.forEach((q, i) => { const x = Math.min(1, Math.max(0, q.s / course.finish)); dots[i].style.left = (x * 100).toFixed(1) + '%'; });
      const W = innerWidth, H = innerHeight, m = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements; // 앞뒤 친구 이름표
      shown.forEach((q, i) => { const d = q.s - shown[me].s, t = tags[i], far = i === me || d < -3 || d > 32 || w.t < -0.9; let ok = false; if (!far) { const o = course.pose(q.s, q.x), y = q.y + (q.slow > 0 ? 3.15 : 2.25), X = m[0] * o.x + m[4] * y + m[8] * o.z + m[12], Y = m[1] * o.x + m[5] * y + m[9] * o.z + m[13], Z = m[2] * o.x + m[6] * y + m[10] * o.z + m[14]; if (Z < -2) { t.style.transform = `translate(${((P[0] * X / -Z) * 0.5 + 0.5) * W}px,${(0.5 - P[5] * Y / -Z * 0.5) * H}px) translate(-50%,-100%) scale(${Math.max(0.62, Math.min(1, 9 / -Z)).toFixed(2)})`; ok = true; } } if (t.hidden === ok) t.hidden = !ok; });
    },
  };
}
