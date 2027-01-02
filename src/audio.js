// 소리는 전부 Web Audio로 합성한다. 외부 음원 없음. unlock() 전에는 아무 소리도 만들지 않는다.
const STORE = 'bokdong-ride-muted';
const PENTA = [0, 2, 4, 7, 9];                                                    // 밝은 5음계
const deg = (i) => 72 + PENTA[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);        // 0 = 도(C5), 음 번호로 돌려준다
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

// ---------- 배경음악: 직접 작곡. 한 마디 = 12칸(자진모리처럼 세 박씩 네 묶음) ----------
// 숫자 = 음(1 솔 2 라 3 도 4 레 5 미 6 솔 7 라 8 도 9 레), - = 이어짐, . = 쉼
const NOTE = [0, 67, 69, 72, 74, 76, 79, 81, 84, 86];
const MAIN = [
  // 가: 길을 나서는 가락
  ['C', '3-45-56-54-3'], ['C', '5-67-65--...'], ['F', '7-67-87-65-3'], ['G', '4-54-34--...'],
  ['C', '3-45-56-54-3'], ['A', '5-67-89-87-6'], ['F', '7-65-34-54-2'], ['C', '3--3-33--...'],
  // 나: 들판을 바라보는 가락
  ['A', '7--7-65-67--'], ['A', '8-76-57--...'], ['F', '7--7-87-65-3'], ['C', '5-65-35--...'],
  ['D', '4--4-56-54-2'], ['F', '3-45-37-65-4'], ['G', '4-56-76-54-5'], ['G', '6--4--6789--'],
  // 다: 신나게 주고받는 가락
  ['C', '8-88-76-78--'], ['G', '9-99-87-64--'], ['A', '8-78-98-76-5'], ['F', '7-65-32--...'],
  ['C', '8-88-76-78--'], ['G', '9-87-64-56--'], ['F', '7-87-65-43-2'], ['C', '3--4--3--...'],
];
// 추격: 라에서 시작하는 급한 가락
const CHASE = [
  ['A', '2-22-32-2..5'], ['A', '7-65-65-32..'], ['F', '3-33-43-3..6'], ['G', '6-54-54-21..'],
  ['A', '2-22-32-2..5'], ['A', '7-87-65-67--'], ['D', '4-56-76-54-3'], ['E', '5--5-55--...'],
  ['F', '7-77-87-65-6'], ['G', '6-66-76-54-5'], ['A', '5-67-87-65-3'], ['A', '2-35-35-7--.'],
  ['F', '8-76-76-53-5'], ['G', '9-87-87-64-6'], ['D', '7-65-64-32-4'], ['E', '5-55-55-5...'],
];
// 산: 길게 부는 피리와 빈자리
const MOUNTAIN = [
  ['C', '3-----5--6--'], ['A', '7-----6--5--'], ['C', '6--5--3-----'], ['G', '4--------...'],
  ['A', '5-----6--7--'], ['F', '8--7--6--5--'], ['G', '4-----5--2--'], ['C', '3--------...'],
  ['F', '7--------8--'], ['C', '6-----5-----'], ['D', '4--5--7-----'], ['G', '6--------...'],
  ['A', '8--7--5-----'], ['F', '7--5--3-----'], ['G', '4--3--2--4--'], ['C', '3--------...'],
];
// 호수: 넓게 펼쳐지는 가락, 뒤에서 한 번 더 크게
const LAKE = [
  ['C', '5-----6--8--'], ['G', '9-----8--6--'], ['A', '8--7-65-----'], ['F', '7-----6--5--'],
  ['C', '6-----5--3--'], ['G', '4--5-64-----'], ['F', '7--6--5--4--'], ['G', '4-----567-89'],
  ['C', '8-88-78-9---'], ['G', '9-87-64-----'], ['A', '8-78-98--7--'], ['F', '7-67-87--6--'],
  ['C', '5-67-86--5--'], ['D', '7-65-64-----'], ['G', '6--7--8--9--'], ['C', '8--------...'],
];
// 이야기: 말소리를 방해하지 않게 드문드문
const TALE = [
  ['C', '3-----------'], ['A', '5-----3-----'], ['F', '2-----------'], ['G', '4-----2-----'],
  ['C', '5-----6-----'], ['A', '7-----5-----'], ['F', '3-----4-----'], ['C', '3-----------'],
];
// 목장: 느긋하게 흔들리는 가락, 뒤에서 피리가 받는다
const RANCH = [
  ['C', '3--5--6--5--'], ['F', '7-----6-5---'], ['C', '3--5--8--7--'], ['G', '6--------...'],
  ['A', '5--7--8--7--'], ['F', '7--6--5--3--'], ['D', '4--5--7--6--'], ['G', '4--------...'],
  ['F', '7-87-6-5-3--'], ['C', '5-65-3-----.'], ['F', '7-87-8-9-8--'], ['G', '6--------...'],
  ['A', '8--7--5--7--'], ['F', '7--5--3--5--'], ['G', '4-54-2-4-2--'], ['C', '3--------...'],
];
// 능선: 넓게 뛰어오르는 가락. 바람처럼 올라갔다 천천히 내려온다
const RIDGE = [
  ['A', '3--5--7-----'], ['F', '6-5-3-----5-'], ['C', '5--7--8-----'], ['G', '7-6-4--.....'],
  ['A', '7--8--9-----'], ['F', '9-8-7-----5-'], ['G', '6--7--8--9--'], ['C', '8--------...'],
  ['F', '7--5--7-8---'], ['G', '9--8--6-----'], ['C', '8--7--5-7---'], ['A', '8-----5--...'],
  ['D', '6--7--8--7--'], ['F', '7--5--3--5--'], ['G', '4--6--9--8--'], ['A', '7--------...'],
];
// 밤: 피리 한 줄기와 넓은 빈자리. 뒤에서 조금 밝아진다
const NIGHT = [
  ['A', '7-----5-3---'], ['F', '5-----3-2---'], ['C', '3--5--6-5---'], ['G', '4--------...'],
  ['A', '7-----8-7---'], ['F', '7--5--3-5---'], ['G', '4--5--6-4---'], ['A', '2--------...'],
  ['F', '5-7-8---7---'], ['C', '6-5-3---5---'], ['D', '4-5-7---8---'], ['G', '6--------...'],
  ['A', '8--7--5-7---'], ['F', '7--5--3-----'], ['G', '4-5-6-4-2---'], ['C', '3--------...'],
];
const CHORD = { C: [36, [60, 64, 67, 72]], F: [41, [60, 65, 69, 72]], G: [43, [59, 62, 67, 71]], A: [45, [60, 64, 69, 72]], D: [38, [62, 65, 69, 74]], E: [40, [59, 64, 67, 71]] };
// 장구: x 북편(쿵), o 채편(덕), r 채 굴림(더러러), w 나무(목탁), . 쉼. 마디마다 돌려 쓴다.
const JANG = ['x.ox.oxo.x.o', 'x.ox.ox.oxo.', 'x..xo.xo.x.r', 'x.oxo.x.oxoo'], FILL = ['x.oxoxxxoxxr', 'xx.xx.xoxoxo'];
const FARM = ['x.oxxoxoxxoo', 'xxoxoox.oxoo', 'x.oxxoxxoxor', 'xxoxooxoxxoo'], RUSH = ['xooxooxxoxoo', 'xooxoxxooxoo', 'xxoxooxxoxoo', 'xooxooxoxoxr'];
const HILL = ['x.....w.....', 'x.....w..o..', 'x..o..w.....', 'x.....w..x.o'], WALK = ['......w.....', '......w..w..', '......w.....', '...w..w..o..'];
const BASS = ['x.....x..x.o', 'x..x..x....o', 'x.....x.ox..'], RUN = ['x.xx.xx.xx.o', 'x.xx.xx.xo.o', 'x.xx.xx.xx.x'], LONG = ['x...........', 'x.....o.....', 'x...........'];
const ARP = [[0, 2, 1, 3, 2, 1], [0, 1, 2, 3, 1, 2], [3, 2, 1, 0, 1, 2]];
// 시장: 수레가 덜컹대는 듯 통통 튀는 가락. 뒤에서 바다 쪽으로 넓게 트인다
const MARKET = [
  ['C', '3-35-5-6-5--'], ['G', '4-46-6-4----'], ['C', '5-58-8-7-5--'], ['G', '6--4--2--...'],
  ['A', '5-57-7-8-7--'], ['F', '7-75-5-3----'], ['D', '4-54-5-7-6--'], ['G', '4--------...'],
  ['C', '8-----7--5--'], ['G', '6--7--9-----'], ['A', '8-----7--8--'], ['F', '7--5--3-----'],
  ['F', '7-87-8-9-8--'], ['C', '8-75-7-5-3--'], ['G', '4-56-6-4-2--'], ['C', '3--------...'],
];
// 해돋이: 낮게 시작해 한 층씩 올라가고, 뒤에서 크게 트인다
const SUNRISE = [
  ['C', '3-----5-----'], ['F', '4--5--7-----'], ['A', '5-----7--8--'], ['G', '6--------...'],
  ['C', '5--6--7--8--'], ['F', '9-----7-----'], ['D', '6--7--8--9--'], ['G', '9--------...'],
  ['F', '7-8-9---8-7-'], ['C', '8-----5-----'], ['G', '6-7-8---9-8-'], ['A', '8--------...'],
  ['F', '9--8--7--8--'], ['G', '9-----8-7-6-'], ['C', '7-8-9-8-7-5-'], ['C', '8--------...'],
];
// 장면별 편곡. lead: p 뜯는 현, f 피리, b 둘 다, v 구절마다 바뀜. arp: 반주 촘촘함(0~1)
const SCENE = {
  map: { song: MAIN, bpm: 86, vol: 0.4, lead: 'p', arp: 0.7, bass: LONG, drum: WALK, fill: false },
  story: { song: TALE, bpm: 66, vol: 0.26, lead: 'p', arp: 0.6, bass: LONG, drum: null, fill: false },
  c1: { song: MAIN, bpm: 118, vol: 0.5, lead: 'v', arp: 1, bass: BASS, drum: JANG, fill: true },
  c2: { song: MAIN, bpm: 128, vol: 0.5, lead: 'b', arp: 1, bass: BASS, drum: FARM, fill: true, gong: 4, shake: true, start: 16 },
  c3: { song: CHASE, bpm: 146, vol: 0.5, lead: 'v', arp: 0.5, bass: RUN, drum: RUSH, fill: true, buk: 6 },
  c4: { song: MOUNTAIN, bpm: 92, vol: 0.52, lead: 'f', arp: 0.35, bass: LONG, drum: HILL, fill: false, gong: 8 },
  c6: { song: RANCH, bpm: 112, vol: 0.5, lead: 'v', arp: 0.8, bass: BASS, drum: JANG, fill: true, shake: true, pad: true },
  c7: { song: RIDGE, bpm: 120, vol: 0.5, lead: 'v', arp: 0.9, bass: BASS, drum: JANG, fill: true, shake: true, pad: true, key: 2 },
  c8: { song: NIGHT, bpm: 104, vol: 0.52, lead: 'v', arp: 0.7, bass: BASS, drum: HILL, fill: false, gong: 8, pad: true },
  c9: { song: MARKET, bpm: 126, vol: 0.5, lead: 'v', arp: 0.95, bass: BASS, drum: FARM, fill: true, shake: true, pad: true },
  c10: { song: SUNRISE, bpm: 124, vol: 0.5, lead: 'v', arp: 1, bass: BASS, drum: JANG, fill: true, gong: 8, shake: true, pad: true, key: 2 },
  c5: { song: LAKE, bpm: 124, vol: 0.52, lead: 'b', arp: 1, bass: BASS, drum: JANG, fill: true, gong: 8, buk: 6, pad: true, key: 2 },
};
// 말소리: 인물마다 [음 높이, 밝기, 길이(초), 억양 폭, 끝음(1보다 크면 올라감), 크기]. 모르는 인물은 id로 정한다
const VOICE = {
  bokdong: [62, 1250, 0.075, 1, 0.94, 1], garam: [71, 1900, 0.07, 1.1, 0.97, 1],
  hm: [58, 900, 0.105, 0.7, 0.9, 1],        // 할망: 넉넉하고 따뜻하게
  rk: [55, 1150, 0.12, 1.4, 0.95, 1],       // 락둥이: 노래하듯 느긋하게
  mc: [57, 1050, 0.075, 0.45, 0.93, 0.95],  // 마충구: 차분하게, 거의 평평하게
  ky: [69, 2300, 0.05, 2.1, 1.12, 1],       // 경키: 빠르고 통통 튀게
  js: [61, 1500, 0.062, 1.2, 1.0, 1],       // 정석사: 또렷하고 신나게
  md: [50, 1000, 0.09, 1.0, 0.95, 1],       // 모도: 낮고 여유 있게
  br: [56, 1350, 0.1, 1.7, 1.04, 1],        // 브라질리언: 노래하듯 출렁이게
  km: [48, 1300, 0.055, 0.35, 0.9, 1.1],    // 킴리: 짧고 힘 있게
  dk: [41, 520, 0.11, 0.5, 0.86, 1.05],     // 다크: 낮게 속삭이듯
  gu: [60, 780, 0.065, 0.6, 0.9, 0.72],     // 기우기: 조심스럽고 작게
  tk: [43, 620, 0.15, 0.3, 0.9, 1.15],      // 거북긔: 가장 느리고 낮게
  ly: [59, 1600, 0.08, 1.5, 1.08, 1],       // 임연수: 끝을 올려 묻듯이
  at: [51, 900, 0.06, 0.2, 0.98, 0.95],     // 아트: 짧고 단단하게
  chef: [54, 1100, 0.08, 1.4, 0.92, 1.05], monk: [45, 700, 0.12, 0.6, 0.92, 1.1],
};

export function createAudio() {
  let ctx = null, muted = false, musicOn = false;
  let out, sfx, mus, lead, harp, drum, room, hall, silk, noise, wind, windF, chain;
  let scene = SCENE.c1, sceneId = 'c1', cineStep = 9, hush = 0, talkN = 0;
  const strings = [], kit = {};
  let stepN = 0, pass = 0, nextT = 0, heat = 0, voices = 0, riding = false, lastUpdate = 0;
  let streak = 0, streakT = -9, barkT = 0;
  try { muted = localStorage.getItem(STORE) === '1'; } catch { /* 저장소 차단 */ }

  // ---------- 미리 만들어 두는 소리 ----------
  const buffer = (sec, fn) => {
    const r = ctx.sampleRate, b = ctx.createBuffer(1, Math.ceil(sec * r), r), d = b.getChannelData(0);
    fn(d, r);
    let pk = 0; for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i]));
    const fade = Math.min(d.length, r * 0.01 | 0);
    for (let i = 0; i < d.length; i++) d[i] *= 0.9 / pk * Math.min(1, (d.length - i) / fade);
    return b;
  };
  // 뜯는 현: 짧은 잡음을 줄 길이만큼 되먹여 울린다(카플러스-스트롱). 가야금처럼 줄 끝 쪽을 뜯는다.
  function makeString(note, sec = note < 50 ? 1.5 : note < 74 ? 1.3 : 0.9, soft = 0, ring = 1.15) {
    const f = hz(note);
    return buffer(sec, (d, r) => {
      const a = soft ? soft : note < 50 ? 0.32 : Math.min(0.93, 0.6 + Math.max(0, note - 66) * 0.014), D = r / f - (1 - a) / a, len = Math.round(r / f), g = 10 ** (-3 / (f * sec * ring));
      const ex = new Float32Array(len); let l = 0, mean = 0;
      for (let i = 0; i < len; i++) { l += 0.5 * (Math.random() * 2 - 1 - l); ex[i] = l; mean += l / len; }
      const cut = Math.round(len * 0.17); let lp = 0;
      for (let n = 0; n < d.length; n++) {
        let x = n < len ? ex[n] - mean : 0; if (n >= cut && n < len + cut) x -= 0.8 * (ex[n - cut] - mean);
        const p = n - D, i = Math.floor(p), k = p - i;
        lp += a * ((i >= 0 ? d[i] * (1 - k) + d[i + 1] * k : 0) - lp);
        d[n] = x + g * lp;
      }
    });
  }
  const drumBuf = (sec, f, drop, modes, decay, click, tone) => buffer(sec, (d, r) => {
    let ph = 0, l = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / r; ph += 2 * Math.PI * f * (1 + drop * Math.exp(-t * 32)) / r;
      let v = 0; modes.forEach((m, k) => { v += Math.sin(ph * m) * Math.exp(-t * decay * (1 + k * 1.1)) / (1 + k * 0.8); });
      l += tone * (Math.random() * 2 - 1 - l);
      d[i] = (v + l * click * Math.exp(-t * 85)) * Math.min(1, t * 1500);
    }
  });

  function build() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch { ctx = null; return false; }
    const gain = (v, to) => { const n = ctx.createGain(); n.gain.value = v; n.connect(to); return n; };
    out = gain(muted ? 0 : 0.8, ctx.destination);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 12; comp.attack.value = 0.002; comp.release.value = 0.15;
    comp.connect(out);
    sfx = gain(0.8, comp); mus = gain(0, comp);
    const warm = ctx.createBiquadFilter(); warm.type = 'highshelf'; warm.frequency.value = 4200; warm.gain.value = -5; warm.connect(mus);
    const pan = (v) => { if (!ctx.createStereoPanner) return warm; const p = ctx.createStereoPanner(); p.pan.value = v; p.connect(warm); return p; };
    lead = gain(1, pan(0.08)); harp = gain(1, pan(-0.35)); drum = gain(1, pan(0.22));
    // 마루방 정도의 짧은 울림
    const rate = ctx.sampleRate, conv = ctx.createConvolver(), ir = ctx.createBuffer(2, rate * 0.9, rate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { l += 0.35 * (Math.random() * 2 - 1 - l); d[i] = l * Math.exp(-i / rate * 6.5); } }
    conv.buffer = ir; room = gain(0.5, conv); conv.connect(gain(0.5, warm));
    lead.connect(room); harp.connect(room);

    noise = ctx.createBuffer(1, rate * 2, rate);
    const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    for (let n = 36; n <= 96; n += 3) strings.push(makeString(n));
    kit.kung = drumBuf(0.42, 78, 0.9, [1, 1.59, 2.14], 11, 0.5, 0.15);        // 북편
    kit.deok = drumBuf(0.16, 330, 0.25, [1, 1.47, 2.09, 2.6], 34, 2.4, 0.6);  // 채편
    kit.buk = drumBuf(0.5, 58, 1.6, [1, 1.5], 9, 0.6, 0.12);                  // 큰 북, 타격음에도 쓴다
    kit.wood = drumBuf(0.09, 760, 0.1, [1, 2.4], 55, 0.9, 0.8);               // 나무 부딪는 소리
    // 체인: 딸깍 소리가 이어진 반복 버퍼. 재생 속도로 빠르기를 바꾼다.
    const cb = ctx.createBuffer(1, rate, rate), cd = cb.getChannelData(0);
    for (let k = 0; k < 14; k++) {
      const at = Math.floor(k / 14 * rate), amp = k % 2 ? 0.6 : 1;
      for (let i = 0; i < rate * 0.012 && at + i < cd.length; i++) cd[at + i] = amp * Math.exp(-i / (rate * 0.0022)) * (Math.sin(i * 2 * Math.PI * 3100 / rate) * 0.5 + (Math.random() - 0.5) * 0.8);
    }
    const loop = (buf, to) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(to); s.start(); return s; };
    wind = gain(0, sfx); windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = 0.6; windF.frequency.value = 400; windF.connect(wind); loop(noise, windF);
    chain = gain(0, sfx); chain.src = loop(cb, chain);
    return true;
  }

  // 만드는 데 오래 걸리는 소리는 시작 버튼이 버벅이지 않게 조금 뒤에 따로 준비한다
  function rich() {
    if (silk) return;
    const rate = ctx.sampleRate, gain = (v, to) => { const n = ctx.createGain(); n.gain.value = v; n.connect(to); return n; };
    // 가야금 한 음을 위한 넓은 울림. 음악 볼륨과 따로 움직인다
    const far = ctx.createConvolver(), fir = ctx.createBuffer(2, Math.round(rate * 2.8), rate);
    for (let c = 0; c < 2; c++) { const d = fir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const t = i / rate; l += (0.45 * Math.exp(-t * 0.9) + 0.03) * (Math.random() * 2 - 1 - l); d[i] = l * Math.exp(-t * 2.1) * Math.min(1, t * 60); } }
    far.buffer = fir; hall = gain(1, far); far.connect(gain(0.55, sfx));
    kit.gong = buffer(2.2, (d, r) => { // 징: 낮고 둥글게 퍼지는 울림
      for (let i = 0; i < d.length; i++) { const t = i / r; let v = 0; [1, 1.41, 1.98, 2.62, 3.3].forEach((m, k) => { v += Math.sin(2 * Math.PI * 132 * m * t + k + 0.5 * Math.sin(2 * Math.PI * 2.2 * t)) * Math.exp(-t * (1.7 + k * 1.2)) / (1 + k * 0.7); }); d[i] = v * Math.min(1, t * 90); }
    });
    silk = makeString(55, 5.2, 0.82, 2.4);
  }

  // ---------- 악기. 한 번 울리고 끝나면 스스로 모든 노드를 끊는다 ----------
  function once(src, nodes, t, end, offset) {
    voices++;
    src.onended = () => { voices--; src.disconnect(); for (const n of nodes) n.disconnect(); };
    if (offset === undefined) src.start(t); else src.start(t, offset);
    src.stop(end);
  }
  const full = () => voices > 80;
  function env(t, dur, vol, a, to) {
    const n = ctx.createGain();
    n.gain.setValueAtTime(0.0001, t); n.gain.linearRampToValueAtTime(vol, t + a); n.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + 0.01));
    n.connect(to); return n;
  }
  function pluck(note, t, vol, { to = sfx, dur = 1.2, bend = 0, vib = false } = {}) {
    if (full()) return;
    const i = Math.max(0, Math.min(strings.length - 1, Math.round((note - 36) / 3))), s = ctx.createBufferSource(), n = ctx.createGain();
    const rate = 2 ** ((note - 36 - i * 3) / 12), len = Math.min(dur, strings[i].duration / rate);
    s.buffer = strings[i]; s.playbackRate.setValueAtTime(rate * 2 ** (bend / 12), t);
    if (bend) s.playbackRate.setTargetAtTime(rate, t, 0.025);
    if (vib) for (let k = 0; k < 5; k++) s.playbackRate.setTargetAtTime(rate * (k % 2 ? 0.993 : 1.009), t + 0.16 + k * 0.055, 0.02); // 농현
    n.gain.setValueAtTime(vol, t); n.gain.setTargetAtTime(0, t + len * 0.75, len * 0.07);
    s.connect(n); n.connect(to); once(s, [n], t, t + len + 0.05);
  }
  function hit(buf, t, vol, rate = 1, to = sfx) {
    if (full()) return;
    const s = ctx.createBufferSource(), n = ctx.createGain();
    s.buffer = buf; s.playbackRate.value = rate; n.gain.value = vol; s.connect(n); n.connect(to); once(s, [n], t, t + buf.duration / rate);
  }
  function tone(type, f0, f1, t, dur, vol, { to = sfx, a = 0.004, lp = 0 } = {}) {
    if (full()) return;
    const o = ctx.createOscillator(), g = env(t, dur, vol, a, to), ns = [g];
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
    if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); f.connect(g); ns.push(f); } else o.connect(g);
    once(o, ns, t, t + dur + 0.02);
  }
  function hiss(type, f0, f1, t, dur, vol, { to = sfx, q = 1, a = 0.003 } = {}) {
    if (full()) return;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = env(t, dur, vol, a, to);
    s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(f); f.connect(g); once(s, [f, g], t, t + dur + 0.02, Math.random() * 1.5);
  }
  // 대금 느낌: 부드러운 사인파에 숨소리, 뒤늦게 붙는 떨림
  function flute(note, t, dur, vol, to) {
    if (full()) return;
    const f = hz(note), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
    o2.type = 'triangle'; g2.gain.value = 0.22;
    for (const [x, m] of [[o, 1], [o2, 2]]) {
      x.frequency.setValueAtTime(f * m * 0.975, t); x.frequency.setTargetAtTime(f * m, t, 0.02);
      if (dur > 0.25) for (let k = 0; k < 6; k++) x.frequency.setTargetAtTime(f * m * (k % 2 ? 0.995 : 1.006), t + 0.18 + k * 0.085, 0.03);
    }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.035); g.gain.setTargetAtTime(vol * 0.75, t + 0.05, 0.1); g.gain.setTargetAtTime(0, t + dur, 0.035);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(to);
    o2.start(t); o2.stop(t + dur + 0.2); once(o, [o2, g2, g], t, t + dur + 0.2);
    hiss('bandpass', f * 2, f * 2, t, Math.min(0.12, dur), vol * 0.35, { to, q: 1.5, a: 0.015 });
  }
  const strum = (notes, t, gap, vol, o) => notes.forEach((n, i) => pluck(n, t + i * gap, vol, o));
  const sparkle = (note, t, dur, vol) => { tone('sine', hz(note), hz(note), t, dur, vol); tone('sine', hz(note) * 2.76, hz(note) * 2.76, t, dur * 0.35, vol * 0.25); };
  function baa(t, vol) { // 매애애: 떨리는 콧소리
    const p = 0.9 + Math.random() * 0.35; for (let i = 0; i < 6; i++) tone('sawtooth', (430 + (i & 1) * 45) * p, (400 + (i & 1) * 40) * p, t + i * 0.065, 0.085, vol * (i ? 1 - i * 0.12 : 0.7), { lp: 1300, a: 0.015 });
  }
  function bark(t, vol, p = 1) {
    for (const d of [0, 0.17]) {
      tone('sawtooth', 620 * p, 260 * p, t + d, 0.12, vol, { lp: 1500, a: 0.012 });
      hiss('bandpass', 1300 * p, 700 * p, t + d, 0.09, vol * 0.9, { q: 1.5, a: 0.01 });
      hit(kit.deok, t + d, vol * 0.4, 0.6);
    }
  }

  // ---------- 음악 ----------
  function playStep(n, t, tick) {
    const q = scene, song = q.song, bar = Math.floor(n / 12), i = n % 12, part = Math.floor(bar / 8), [ch, line] = song[bar], [root, triad] = CHORD[ch], c = line[i], K = q.key || 0;
    const hot = heat > 0.5, v = pass % 3; // 한 바퀴마다 편곡이 바뀐다
    const vary = part === 2 || (part === 1) !== (v === 1);
    const useFlute = hot || q.lead === 'f' || q.lead === 'b' || (q.lead === 'v' && vary) || (q.lead === 'p' && q.drum && v === 1 && part === 1);
    const usePluck = hot || q.lead === 'p' || q.lead === 'b' || (q.lead === 'v' && (!vary || part === 2 || v === 2)) || (q.lead === 'f' && v === 1);
    t += (Math.random() - 0.5) * 0.007 + 0.004;
    if (c > '0' && c <= '9') {
      let len = 1; while (line[i + len] === '-') len++;
      const m = NOTE[+c] + K, d = tick * len;
      if (usePluck) {
        pluck(m, t, i % 3 ? 0.4 : 0.5, { to: lead, vib: len > 2, bend: len > 1 && (bar + i + pass) % 5 === 0 ? -2 : 0 });
        if ((v || q.lead === 'b') && i === 0 && bar % 2) pluck(NOTE[Math.max(1, +c - 1)] + K, t - 0.004, 0.2, { to: lead, dur: 0.12 }); // 앞꾸밈
      }
      if (useFlute) flute(m, t, d * 0.9, usePluck ? 0.13 : 0.2, lead);
      if ((hot || (q.pad && part)) && i % 3 === 0) pluck(m + 12 > 96 ? m : m + 12, t, 0.18, { to: lead, dur: 0.5 });
    } else if (c === '.' && line[i - 1] !== '.' && (v || part || q.lead === 'f')) { // 쉬는 자리에 짧은 대답
      const up = (bar + pass) % 2 ? [0, 1, 2] : [3, 2, 1];
      up.slice(0, 12 - i).forEach((k, j) => pluck(triad[k] + 12 + K, t + j * tick, 0.24, { to: harp, dur: 0.6 }));
    }
    // 반주: 갈라 뜯기. 장면에 따라 성기게
    if (i % 2 === 0 && (q.arp === 1 ? part !== 0 || v || bar > 3 || i % 4 === 0 : ((i * 7 + bar * 5) % 12) / 12 < q.arp)) pluck(triad[ARP[(bar + part + v) % 3][i / 2]] + K, t, i % 6 ? 0.13 : 0.2, { to: harp, dur: 0.9 });
    const b = q.bass[(part + (bar >> 1)) % 3][i];
    if (b !== '.') { const m = root + K + (b === 'o' ? 7 : 0); pluck(m, t, 0.42, { to: drum, dur: 0.8 }); tone('sine', hz(m), hz(m), t, tick * (q.bass === LONG ? 6 : 3), 0.34, { to: drum, a: 0.012 }); }
    if (q.pad && i === 0) for (const m of triad.slice(0, 3)) { const l = tick * 12; tone('triangle', hz(m + K) * 1.002, hz(m + K) * 1.002, t, l * 1.25, 0.07, { to: harp, a: l * 0.4, lp: 1500 }); tone('triangle', hz(m + K - 12) * 0.998, hz(m + K - 12) * 0.998, t, l * 1.25, 0.08, { to: harp, a: l * 0.4, lp: 900 }); }
    // 타악
    if (q.drum) {
      const last = q.fill && bar % 8 === 7, j = (last && q.drum === JANG ? FILL[(pass + part) % 2] : q.drum[last ? 3 : (bar + pass + (bar >> 2)) % 4])[i], ac = i === 0 ? 1 : i % 3 ? 0.62 : 0.8;
      if (j === 'x') hit(kit.kung, t, 0.55 * ac, 0.98 + Math.random() * 0.05, drum);
      if (j === 'o') hit(kit.deok, t, 0.32 * ac, 0.95 + Math.random() * 0.1, drum);
      if (j === 'w') hit(kit.wood, t, 0.2, 0.78, drum);
      if (j === 'r') for (let k = 0; k < 4; k++) hit(kit.deok, t + k * tick / 4, 0.12 + k * 0.05, 1, drum);
    }
    if (q.gong && i === 0 && bar % q.gong === 0) rich(), hit(kit.gong, t, 0.34, 1, drum);
    if ((hot && i % 6 === 0) || (q.buk && i % q.buk === 0)) hit(kit.buk, t, hot ? 0.5 : 0.36, 1, drum);
    if (hot) hiss('highpass', 6000, 6000, t, 0.045, i % 3 ? 0.035 : 0.08, { to: drum });
    else if ((q.shake || (q === SCENE.c1 && part === 2)) && i % 3 === 2) hiss('highpass', 6000, 6000, t, 0.04, 0.04, { to: drum });
  }
  function pump() {
    if (!ctx || !musicOn || document.hidden) return;
    const now = ctx.currentTime;
    if (nextT < now) nextT = now + 0.06;                      // 늦었으면 몰아서 치지 않고 이어 간다
    while (nextT < now + 0.2) {
      const tick = 60 / (scene.bpm + heat * 14) / 3;
      playStep(stepN, nextT, tick);
      nextT += tick; if (++stepN >= scene.song.length * 12) { stepN = 0; pass++; }
    }
  }
  const rewind = () => { stepN = (scene.start || 0) * 12; };
  const level = () => (musicOn ? scene.vol : 0);
  const glide = (p, v, tc) => p.setTargetAtTime(v, ctx.currentTime, tc);
  function setScene(name) { // map | story | 스테이지 id(c1~c5)
    const q = SCENE[name] || SCENE.c1; sceneId = name;
    if (q === scene) return;
    scene = q; rewind(); pass = 0; heat = 0;
    if (!ctx) return;
    nextT = Math.max(nextT, ctx.currentTime + 0.12);
    if (musicOn && ctx.currentTime > hush) { mus.gain.cancelScheduledValues(ctx.currentTime); glide(mus.gain, level(), 0.15); }
  }
  function duck(depth, sec) { // 중요한 소리가 또렷하도록 음악을 잠시 낮춘다
    const t = ctx.currentTime, p = mus.gain;
    if (t < hush) return;
    p.cancelScheduledValues(t); p.setTargetAtTime(level() * depth, t, 0.02); p.setTargetAtTime(level(), t + sec, 0.2);
  }
  function quiet() { riding = false; glide(wind.gain, 0, 0.07); glide(chain.gain, 0, 0.04); }
  let clock = 0, clockAt = 0; // 소리 시계가 마지막으로 움직인 때
  function timer() { if (ctx.currentTime !== clock) { clock = ctx.currentTime; clockAt = performance.now(); } if (riding && ctx.currentTime - lastUpdate > 0.3) quiet(); pump(); }
  // 전화, 화면 꺼짐, 다른 앱 소리로 멈춘 소리(suspended, interrupted)를 다시 켠다. 아이폰은 손가락이 닿은 순간에만 허락한다
  function wake() {
    if (!ctx || document.hidden) return;
    if (ctx.state !== 'running') { ctx.resume().catch(() => {}); return; }
    // '재생 중'이라면서 시계가 서 있는 경우(전화를 받고 돌아온 아이폰)는 껐다 켜야 풀린다
    const now = performance.now();
    if (ctx.currentTime === clock && now - clockAt > 400) { clockAt = now; ctx.suspend().then(() => ctx.resume()).catch(() => {}); }
  }
  const sleep = () => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); };
  function unlock() {
    if (!ctx) {
      if (!build()) return;
      setInterval(timer, 60); setTimeout(rich, 400);
      ctx.addEventListener('statechange', () => { clockAt = performance.now(); if (document.hidden) sleep(); }); // 켜지는 도중에 화면이 숨으면 다시 재운다
      mus.gain.value = level(); rewind();
    }
    wake();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); else wake(); });
  addEventListener('pagehide', sleep); addEventListener('pageshow', wake);
  for (const n of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(n, unlock, { capture: true, passive: true }); // 첫 손길에 켜고, 끊겼으면 다음 손길에 되살린다
  function setMuted(b) {
    muted = !!b;
    try { localStorage.setItem(STORE, muted ? '1' : '0'); } catch { /* 저장소 차단 */ }
    if (ctx) glide(out.gain, muted ? 0 : 0.8, 0.02);
  }
  function music(on) {
    if (musicOn === !!on) return; // 같은 값이면 완주 때 낮춰 둔 음량을 건드리지 않는다
    musicOn = !!on;
    if (!ctx) return;
    mus.gain.cancelScheduledValues(ctx.currentTime); glide(mus.gain, level(), on ? 0.05 : 0.1);
    if (!on) quiet();
  }

  // 이야기의 절정에 울리는 가야금 한 음. 배경음을 비우고, 줄을 눌러 떠는 농현이 깊어졌다가 잦아든다
  function gayageum() {
    rich();
    const t = ctx.currentTime + 0.12, p = mus.gain, n = 160, curve = new Float32Array(n), len = 5;
    hush = t + 3.2; p.cancelScheduledValues(t - 0.12); p.setTargetAtTime(0, t - 0.12, 0.07); p.setTargetAtTime(level(), hush, 0.9);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1) * len, deep = Math.min(1, Math.max(0, (x - 0.38) / 0.7)) * Math.exp(-Math.max(0, x - 1.3) * 0.75); // 뜯고 잠깐 머문 뒤 떨기 시작
      ph += 2 * Math.PI * (5.1 - 0.35 * x) * len / (n - 1);
      curve[i] = 2 ** ((deep * (0.22 + 0.42 * Math.sin(ph)) - 0.35 * Math.exp(-x * 26)) / 12); // 농현은 음을 위로 밀어 올린다
    }
    const s = ctx.createBufferSource(), g = ctx.createGain(), body = ctx.createBiquadFilter(), warm = ctx.createBiquadFilter();
    s.buffer = silk; s.playbackRate.setValueCurveAtTime(curve, t, len);
    body.type = 'peaking'; body.frequency.value = 230; body.gain.value = 4; body.Q.value = 1.1; // 오동나무 울림통
    warm.type = 'lowpass'; warm.frequency.setValueAtTime(6500, t); warm.frequency.setTargetAtTime(1700, t + 0.05, 0.9);
    g.gain.setValueAtTime(0.85, t); g.gain.setTargetAtTime(0, t + 3.6, 0.35);
    s.connect(body); body.connect(warm); warm.connect(g); g.connect(sfx); g.connect(hall); once(s, [body, warm, g], t, t + len);
    hiss('bandpass', 2600, 1500, t - 0.012, 0.03, 0.12, { to: hall, q: 1.2 }); hit(kit.wood, t, 0.07, 0.45);          // 손끝이 줄을 놓는 소리
    [[67, 0.09], [74, 0.055], [79, 0.035]].forEach(([m, v], i) => pluck(m, t + 0.03 + i * 0.02, v, { to: hall, dur: 1.3 })); // 곁의 줄이 따라 우는 공명
  }
  function talk(who) {
    if (ctx.currentTime < hush - 0.4) return; // 가야금 여운 위에는 말소리를 얹지 않는다
    const t = ctx.currentTime, k = talkN++;
    if (who === 'dog') { if (k % 3 === 0) { tone('sawtooth', 480, 230, t, 0.1, 0.12, { lp: 1200, a: 0.012 }); hiss('bandpass', 1000, 600, t, 0.07, 0.1, { q: 1.5, a: 0.01 }); } return; }
    let v = VOICE[who]; if (!v) { let x = 7; for (const c of String(who)) x = (x * 31 + c.charCodeAt(0)) % 997; v = [48 + x % 24, 800 + x % 1200, 0.075, 1, 0.94, 1]; }
    const [note, bright, dur, sway, end, vol] = v, vowel = [1, 0.72, 1.3, 0.85, 1.15][(k * 3) % 5], lp = bright * vowel;
    const f = hz(note + [0, 2, -1, 1, 3, -2, 0, 1][k % 8] * sway);
    const deep = note < 52; // 휴대폰 스피커는 낮은 음을 거의 못 내므로 배음이 많은 파형으로 바꿔 들리게 한다
    tone(deep ? 'sawtooth' : 'triangle', f, f * end, t, dur, (deep ? 0.36 : 0.26) * vol, { a: 0.008, lp: deep ? lp * 1.5 : lp }); tone('sine', f * 2, f * 2 * end, t, dur * 0.75, 0.07 * vol, { a: 0.008 }); hiss('bandpass', lp, lp, t, 0.04, 0.05 * vol, { q: 3, a: 0.006 });
  }

  function update(g, dt) {
    if (!ctx || !g) return;
    // 음악이 꺼진 화면(타이틀, 일시정지)에서는 상태가 'run'이어도 달리는 소리를 내지 않는다
    if (g.cine !== undefined && g.cineFull) cineSound(g.cine);
    const run = g.status === 'run' && musicOn && g.cine === undefined && sceneId !== 'map' && sceneId !== 'story', t = ctx.currentTime;
    if (run) {
      riding = true; lastUpdate = t;
      const k = Math.max(0, Math.min(1, (g.v - 7) / 27));
      glide(wind.gain, 0.03 + k * k * 0.26 + (g.grounded ? 0 : 0.05), 0.1); glide(windF.frequency, 300 + k * 1000, 0.15);
      glide(chain.gain, g.grounded ? 0.075 : 0.02, 0.03); glide(chain.src.playbackRate, 0.35 + g.v / 16, 0.1);
      if (g.dog) { barkT -= dt; if (barkT <= 0) { const near = g.s - g.dog.s < 8; bark(t, near ? 0.3 : 0.17); barkT = near ? 0.75 : 1.35; } }
    } else if (riding) quiet();
    const want = run && (g.boost > 0 || g.dog) ? 1 : 0;
    heat += (want - heat) * Math.min(1, (dt || 0) * 4);
    pump();
  }

  // 부스터 컷신 소리: 사과 와작 → 숨 멈춤 → 불꽃 점화 → 차오르는 돌진. 마지막 폭발은 뒤이어 오는 boost 이벤트가 맡는다
  const CINE = [
    [0.1, (t) => { for (let i = 0; i < 6; i++) { hiss('bandpass', 1500 + Math.random() * 2600, 900, t + [0, 0.018, 0.045, 0.07, 0.115, 0.15][i], 0.045, 0.7 - i * 0.07, { q: 1.4, a: 0.001 }); hit(kit.wood, t + i * 0.028, 0.34 - i * 0.04, 0.8 + Math.random() * 0.9); } hiss('lowpass', 900, 300, t, 0.12, 0.5); pluck(84, t + 0.02, 0.2, { dur: 0.3 }); }],
    [0.26, (t) => { hiss('bandpass', 700, 1900, t, 0.2, 0.12, { a: 0.14, q: 1.2 }); tone('sine', 52, 48, t + 0.05, 0.16, 0.5); }],
    [0.42, (t) => { hit(kit.buk, t, 0.7, 0.9); hiss('lowpass', 500, 3800, t, 0.42, 0.55, { a: 0.03 }); for (let i = 0; i < 7; i++) hiss('bandpass', 1800 + Math.random() * 2500, 1200, t + 0.05 + i * 0.045, 0.025, 0.2 + Math.random() * 0.15, { q: 3, a: 0.001 }); tone('sawtooth', 55, 130, t, 0.45, 0.2, { lp: 600, a: 0.04 }); }],
    [0.68, (t) => { hiss('bandpass', 350, 5200, t, 0.55, 0.6, { a: 0.42, q: 0.9 }); tone('sawtooth', 80, 330, t, 0.55, 0.22, { lp: 1100, a: 0.4 }); for (let i = 0; i < 6; i++) hit(kit.kung, t + i * 0.085, 0.2 + i * 0.07, 1 + i * 0.07); strum([48, 52, 55, 60, 64, 67], t + 0.1, 0.07, 0.3, { dur: 0.6 }); }],
  ];
  function cineSound(x) { while (cineStep < CINE.length && x >= CINE[cineStep][0]) { if (!muted) CINE[cineStep][1](ctx.currentTime); cineStep++; } }

  function onEvent(e, g) {
    if (e.type === 'cineStart') cineStep = e.full ? 0 : 9;
    if (!ctx || muted || ctx.state !== 'running') return; // 멈춘 동안의 소리는 버린다. 쌓아 두면 되살아날 때 한꺼번에 터진다
    const t = ctx.currentTime, r = 0.96 + Math.random() * 0.08; // 같은 소리가 반복돼도 조금씩 다르게
    switch (e.type) {
      case 'talk': talk(e.who); break;
      case 'gayageum': gayageum(); break;
      case 'tap': hit(kit.wood, t, 0.3, 0.9); pluck(72, t, 0.2, { dur: 0.2 }); break;
      case 'select': pluck(deg((e.i || 0) + 1), t, 0.34, { dur: 0.45 }); hit(kit.wood, t, 0.14, 1.2); break;
      case 'equip': hit(kit.wood, t, 0.35, 1.1); strum([72, 79], t, 0.06, 0.36, { dur: 0.4 }); break;
      case 'buy': hit(kit.kung, t, 0.35); strum([67, 72, 76, 79, 84], t, 0.05, 0.42, { dur: 0.8 }); sparkle(91, t + 0.2, 0.6, 0.14); break;
      case 'star': { const i = e.i || 0; hit(kit.deok, t, 0.3, 1.2); strum([deg(i * 2), deg(i * 2 + 2), deg(i * 2 + 4)], t, 0.03, 0.44, { dur: 0.8 }); sparkle(deg(i * 2 + 5), t + 0.05, 0.5, 0.16); break; }
      case 'cineStart': // 음악이 숨을 멈춘다. 돌아오는 때는 boost가 정한다(오지 않으면 3초 뒤)
        duck(e.full ? 0.06 : 0.3, 3); if (!e.full) { hiss('bandpass', 400, 4200, t, 0.5, 0.45, { a: 0.35 }); hit(kit.kung, t, 0.5, 1.2); } break;
      case 'jump': // 땅을 박차는 울림 + 용수철 + 바람 + 현 한 음
        hit(kit.kung, t, 0.42, 1.5 * r); tone('sine', 230 * r, 560 * r, t, 0.16, 0.34, { a: 0.003 }); hiss('bandpass', 600, 2400, t, 0.17, 0.26); pluck(67, t, 0.2, { dur: 0.3, bend: -3 }); break;
      case 'double': // 공중제비: 휘리릭 도는 바람 두 겹 + 올라가는 현
        tone('sine', 380 * r, 980 * r, t, 0.18, 0.3, { a: 0.003 }); hiss('bandpass', 900, 3600, t, 0.16, 0.34, { q: 2 }); hiss('bandpass', 3000, 900, t + 0.15, 0.2, 0.22, { q: 2 }); strum([72, 76, 79], t, 0.035, 0.24, { dur: 0.4 }); break;
      case 'land': {
        const p = Math.min(1, (e.impact || 0) / 18);
        hit(kit.buk, t, 0.18 + p * 0.55, 1.35 - p * 0.35); hiss('lowpass', 1300, 260, t, 0.1 + p * 0.12, 0.12 + p * 0.4); if (p > 0.35) hit(kit.wood, t + 0.02, p * 0.2, 0.7 * r);
        if (e.perfect) { // 묵직한 착지 위로 화음이 쏟아지고 바람이 터진다. 연속일수록 높아진다
          const c = Math.min(7, Math.max(0, (g?.combo || 1) - 1));
          duck(0.45, 0.35); hit(kit.buk, t, 0.5, 0.95);
          strum([deg(c - 5), deg(c - 2), deg(c), deg(c + 2), deg(c + 4)], t + 0.01, 0.032, 0.5, { dur: 0.9 });
          sparkle(deg(c + 5), t + 0.15, 0.45, 0.16); sparkle(deg(c + 7), t + 0.22, 0.5, 0.12); hiss('highpass', 2500, 7000, t + 0.02, 0.4, 0.16, { a: 0.05 });
        }
        break;
      }
      case 'apple': // 톡 + 아삭 + 맑은 현. 이어 먹으면 음이 올라간다
        streak = t - streakT < 0.8 ? Math.min(streak + 1, 9) : 0; streakT = t;
        pluck(deg(streak), t, 0.46, { dur: 0.45 }); sparkle(deg(streak), t, 0.14, 0.2); hiss('bandpass', 3400 * r, 2200, t, 0.03, 0.3, { q: 1.2, a: 0.001 }); hit(kit.wood, t, 0.14, 1.5 * r); break;
      case 'near': hiss('bandpass', 900, 4200, t, 0.12, 0.34, { q: 1.8, a: 0.03 }); hiss('bandpass', 4200, 700, t + 0.1, 0.2, 0.3, { q: 1.8 }); pluck(84, t + 0.05, 0.28, { dur: 0.4, bend: 2 }); break;
      case 'hit': duck(0.3, 0.45); hit(kit.buk, t, 0.75, 0.9); hit(kit.wood, t, 0.45, 0.55); hiss('lowpass', 3000, 260, t, 0.24, 0.5); tone('triangle', 260, 70, t, 0.26, 0.3); for (let i = 0; i < 3; i++) hit(kit.wood, t + 0.09 + i * 0.07, 0.16 - i * 0.04, 1.2 + i * 0.2); break;
      case 'dogBite': duck(0.3, 0.45); bark(t, 0.32, 1.15); hit(kit.buk, t + 0.05, 0.6, 1); hiss('bandpass', 2400, 900, t + 0.05, 0.14, 0.35, { q: 3 }); break;
      case 'fall': duck(0.3, 0.7); tone('sine', 760, 130, t, 0.5, 0.32); hiss('bandpass', 900, 260, t, 0.45, 0.2); hit(kit.buk, t + 0.36, 0.7, 0.8); hiss('lowpass', 1500, 250, t + 0.34, 0.35, 0.4); break;
      case 'smash': duck(0.5, 0.25); hit(kit.buk, t, 0.8, 0.85); hiss('lowpass', 5200, 300, t, 0.28, 0.55); for (let i = 0; i < 5; i++) hit(kit.wood, t + 0.02 + i * 0.035, 0.36 - i * 0.05, (0.6 + Math.random() * 0.8)); pluck(48, t, 0.4, { dur: 0.4 });
        if (e.chain) { const n = Math.min(e.chain, 7); hit(kit.kung, t, 0.6, 0.75); tone('triangle', 150, 46, t, 0.3, 0.34); strum([deg(n), deg(n + 2), deg(n + 4)], t + 0.03, 0.018, 0.34, { dur: 0.5 }); } break; // 각성: 부술 때마다 한 음씩 올라간다
      case 'splash': hiss('bandpass', 900, 3200, t, 0.32, 0.55, { q: 0.8 }); hiss('highpass', 3500, 5000, t + 0.05, 0.3, 0.14); for (let i = 0; i < 4; i++) tone('sine', (420 + i * 170) * r, (900 + i * 230) * r, t + 0.06 + i * 0.05, 0.06, 0.12); break;
      case 'boost': // 큰 북 + 치솟는 바람 + 현을 쓸어 올림
        duck(0.35, 0.4); hit(kit.buk, t, 0.9, 0.8); hit(kit.kung, t + 0.09, 0.5, 1.3); hiss('bandpass', 300, 5000, t, 0.7, 0.6, { a: 0.03, q: 0.9 }); tone('sawtooth', 70, 240, t, 0.55, 0.24, { lp: 700, a: 0.02 });
        strum([60, 64, 67, 69, 72, 76, 79, 84], t + 0.02, 0.026, 0.42, { dur: 0.8 }); sparkle(91, t + 0.24, 0.5, 0.12); if (e.awake) { hit(kit.kung, t + 0.2, 0.7, 0.8); hit(kit.buk, t + 0.3, 0.8, 0.65); tone('sawtooth', 110, 330, t, 0.4, 0.2, { lp: 1200, a: 0.01 }); } break;
      case 'boostEnd': hiss('bandpass', 2600, 350, t, 0.45, 0.22); strum([72, 67, 60], t, 0.05, 0.2, { dur: 0.4 }); break;
      case 'wind': hiss('bandpass', e.dir > 0 ? 500 : 1500, e.dir > 0 ? 1900 : 420, t, 0.9, 0.3, { q: 1.1, a: 0.25 }); pluck(e.dir > 0 ? 79 : 67, t + 0.1, 0.2, { dur: 0.5 }); break;
      case 'glide': hiss('bandpass', 1200, 3200, t, 0.25, 0.2, { q: 1.4, a: 0.05 }); strum([76, 81], t, 0.05, 0.22, { dur: 0.4 }); break;
      case 'lamp': hit(kit.wood, t, 0.3, 1.3); hiss('bandpass', 700, 2600, t + 0.03, 0.22, 0.16, { q: 1.2, a: 0.04 }); strum([deg((e.n - 1) % 8), deg((e.n - 1) % 8 + 2)], t + 0.03, 0.05, 0.36, { dur: 0.8 }); sparkle(deg((e.n - 1) % 8 + 5), t + 0.12, 0.5, 0.12); break; // 켤 때마다 한 음씩 올라간다
      case 'sheep': baa(t, 0.1); break;
      case 'tide': if (!e.on) { strum([62, 69], t, 0.07, 0.42, { dur: 0.9 }); hiss('bandpass', 500, 1500, t, 0.8, 0.16, { q: 0.8, a: 0.35 }); } else hiss('bandpass', 2200, 600, t, 0.9, 0.34, { q: 0.6, a: 0.05 }); break; // 줄 소리가 먼저 나고, 파도가 길을 덮는다
      case 'cart': for (let i = 0; i < 3; i++) sparkle(81 + (i & 1) * 4, t + i * 0.11, 0.42, 0.12); for (let i = 0; i < 6; i++) hit(kit.wood, t + 0.12 + i * 0.13, 0.13, 0.7 + (i & 1) * 0.25); break; // 종소리와 덜컹덜컹
      case 'dogStart': duck(0.4, 0.5); bark(t, 0.34); hit(kit.buk, t + 0.36, 0.4, 1); hit(kit.buk, t + 0.5, 0.5, 1); barkT = 1; break;
      case 'dogEscape': tone('sine', 900, 480, t, 0.35, 0.1); strum([72, 76, 79, 84], t + 0.06, 0.06, 0.42, { dur: 0.8 }); hit(kit.kung, t + 0.24, 0.4); break;
      case 'npc': pluck(76, t, 0.2, { dur: 0.35 }); pluck(81, t + 0.09, 0.22, { dur: 0.4 }); break;
      case 'checkpoint': duck(0.55, 0.6); hit(kit.kung, t, 0.4); strum([67, 72, 79, 84], t, 0.09, 0.44, { dur: 1 }); sparkle(91, t + 0.28, 0.6, 0.12); break;
      case 'finish': {
        duck(0.12, 3); const at = [0, 0.14, 0.28, 0.42, 0.7, 0.9, 1.05, 1.28];
        [0, 0, 0, 2, 3, 2, 3, 5].forEach((d, i) => { const l = i === 7 ? 1.3 : 0.2; pluck(deg(d), t + at[i], 0.5, { vib: i === 7 }); pluck(deg(d) - 12, t + at[i], 0.35); flute(deg(d), t + at[i], l, 0.14, sfx); hit(i % 2 ? kit.deok : kit.kung, t + at[i], 0.45); });
        hit(kit.buk, t + 1.28, 0.8, 0.8); strum([48, 55, 60, 64, 67, 72, 76, 79], t + 1.28, 0.03, 0.34, { dur: 1.4 }); for (let i = 0; i < 6; i++) sparkle(deg(5 + (i * 3) % 7), t + 1.4 + i * 0.09, 0.4, 0.07);
        rewind(); break;
      }
      case 'gameover': duck(0.1, 2); [79, 76, 74, 72].forEach((n, i) => { pluck(n, t + 0.25 + i * 0.2, 0.42, { vib: i === 3 }); pluck(n - 12, t + 0.25 + i * 0.2, 0.25); }); strum([45, 52, 57, 60], t + 0.85, 0.05, 0.32, { dur: 1.3 }); hit(kit.buk, t + 0.85, 0.45, 0.8); rewind(); break;
    }
  }

  return { unlock, setMuted, get muted() { return muted; }, update, onEvent, music, setScene, /* 점검용 */ get voices() { return voices; } };
}
