// 화면 표시, 메뉴, 입력. 게임 상태 g는 읽기만 한다.
import { KAKAO, openOutside, copyText } from './inapp.js';
import { T } from './config.js';
import { clock2, cleanName, weekStage, weekLeft } from './ghost.js';
import { BIKES, PARTS, COST, BARS, bikeOf } from './garage.js';

const svg = (box, body) => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;
const INK = '#5b6796';
const ICON = {
  heart: svg('0 0 32 30', `<path class="fill" d="M16 27C5 19 2.500 14 2.500 9.500A7 7 0 0 1 16 7a7 7 0 0 1 13.500 2.500C29.500 14 27 19 16 27z" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path class="shine" d="M7 10.500a3.500 3.500 0 0 1 3-3.500" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/>`),
  apple: svg('0 0 32 34', `<path d="M16 11c-3-3-12-2.500-12.500 7C3 26 9 32 12.500 31.500c1.500-.2 2-.8 3.500-.8s2 .6 3.500.8C23 32 29 26 28.500 18 28 8.500 19 8 16 11z" fill="#f7665a" stroke="${INK}" stroke-width="2.800" stroke-linejoin="round"/><path d="M16 11c0-3 .5-5 2-7.500" fill="none" stroke="${INK}" stroke-width="2.800" stroke-linecap="round"/><path d="M18.500 7c2-4 6-4.500 8-4-.5 3.500-4 5.500-8 4z" fill="#6fae3c" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M8.500 19c0-2.500 1-4 2.800-4.600" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/>`),
  pause: svg('0 0 24 24', '<path d="M8 5v14M16 5v14" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round"/>'),
  sound: svg('0 0 24 24', '<path d="M3 9.500v5h4l5 4.500V5L7 9.500z" fill="currentColor" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/><g class="waves" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"><path d="M15.500 9a4.500 4.500 0 0 1 0 6"/><path d="M18.500 6a9 9 0 0 1 0 12"/></g><path class="cross" d="M16 9.500l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>'),
  bolt: svg('0 0 24 24', `<path d="M13.500 2L4.500 13.500h6L9 22l10-12.500h-6.300z" fill="#ffd34d" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`),
  flag: svg('0 0 20 24', `<path d="M4 2v20" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M5 3.500h12l-3.500 4 3.500 4H5z" fill="#f7665a" stroke="${INK}" stroke-width="1.800" stroke-linejoin="round"/>`),
  dog: svg('0 0 32 30', `<path d="M7 7C3 5 1.500 10 3 15l4 1M25 7c4-2 5.500 3 4 8l-4 1" fill="#9a5b2c" stroke="${INK}" stroke-width="2.400" stroke-linejoin="round"/><path d="M16 4C9 4 6 9 6 15s4 12 10 12 10-6 10-12S23 4 16 4z" fill="#eab676" stroke="${INK}" stroke-width="2.400"/><ellipse cx="16" cy="20" rx="5.500" ry="4.500" fill="#fff3dc"/><circle cx="11.500" cy="13" r="1.900" fill="${INK}"/><circle cx="20.500" cy="13" r="1.900" fill="${INK}"/><path d="M13.500 17.500h5L16 20z" fill="${INK}" stroke="${INK}" stroke-width="1.500" stroke-linejoin="round"/>`),
  star: svg('0 0 32 31', `<path class="fill" d="M16 2.500c1.100 0 1.900.8 2.400 1.900l2.700 5.700 6.200.9c2.200.3 3 2.600 1.500 4.200l-4.500 4.500 1 6.200c.4 2.200-1.700 3.600-3.600 2.600L16 25.600l-5.700 2.900c-1.900 1-4-.4-3.600-2.600l1-6.200-4.500-4.500C1.700 13.600 2.500 11.300 4.700 11l6.200-.9 2.700-5.700c.5-1.100 1.300-1.900 2.400-1.900z" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/>`),
  lock: svg('0 0 24 24', '<path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><rect x="4.500" y="10.500" width="15" height="11" rx="3.500" fill="currentColor"/>'),
  check: svg('0 0 24 24', '<path d="M5 13l5 5 9.500-11" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>'),
  cross: svg('0 0 24 24', '<path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>'),
  next: svg('0 0 24 24', '<path d="M6 8.500h12L12 17z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>'),
  hill: svg('0 0 44 28', `<path d="M2 25c8 0 9-16 17-16s10 15 23 16z" fill="#8cc152" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/><path d="M20 5c8-4 14 1 16 11m0 0l-5-3.500m5 3.500l3-5.500" fill="none" stroke="#f7665a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`),
  wheel: svg('0 0 100 100', `<circle cx="50" cy="50" r="42" fill="none" stroke="${INK}" stroke-width="11"/><circle cx="50" cy="50" r="33" fill="none" stroke="#fffdf5" stroke-width="5"/><path d="M50 18v64M18 50h64M27.400 27.400l45.200 45.200M72.600 27.400L27.400 72.600" stroke="#fffdf5" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="50" r="8" fill="#f7665a" stroke="${INK}" stroke-width="4"/>`),
  tapR: svg('0 0 44 28', `<rect x="2" y="2" width="40" height="24" rx="4" fill="#fffdf5" stroke="${INK}" stroke-width="3"/><path d="M22 3.500h15a3.500 3.500 0 0 1 3.500 3.500v14a3.500 3.500 0 0 1-3.500 3.500H22z" fill="#f7665a"/><circle cx="31" cy="14" r="4.500" fill="#fff"/>`),
  tapL: svg('0 0 44 28', `<rect x="2" y="2" width="40" height="24" rx="4" fill="#fffdf5" stroke="${INK}" stroke-width="3"/><path d="M22 3.500H7A3.500 3.500 0 0 0 3.500 7v14A3.500 3.500 0 0 0 7 24.500h15z" fill="#4aa868"/><circle cx="13" cy="14" r="4.500" fill="#fff"/>`),
  // 안내용 손가락. p는 닿은 자리의 물결
  hand: svg('0 0 48 58', `<circle class="p" cx="20.500" cy="14" r="12" fill="none" stroke="#fff" stroke-width="4"/><path d="M15 15a5.500 5.500 0 0 1 11 0v14l10 2.500c3 .8 4.500 3 4 6l-1.500 9c-.6 3.500-3 5.500-6.500 5.500H22c-3 0-5-1-6.800-3.500L7 36c-2-3 1.500-6.500 4.500-4.500L15 34z" fill="#ffe2bd" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`),
  chev: svg('0 0 24 24', '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'),
  buzz: svg('0 0 24 24', '<rect x="7.500" y="3" width="9" height="18" rx="2.500" fill="currentColor"/><path d="M4 8v8M1 10v4M20 8v8M23 10v4" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>'),
  share: svg('0 0 24 24', '<path d="M8 9H5.500v12h13V9H16M12 15V2.500M8 6.500l4-4 4 4" fill="none" stroke="#1c6fa8" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>'),
  plus: svg('0 0 24 24', '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2.400"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>'),
};

const KEYS = {
  Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
  ArrowDown: 'crouch', KeyS: 'crouch',
  ShiftLeft: 'boost', ShiftRight: 'boost', ArrowRight: 'boost', KeyD: 'boost',
};
// ---------- 충주 여행 지도 그림 (800 x 700) ----------
const NODES = [[135, 540], [405, 580], [655, 465], [415, 300], [145, 225]]; // 스테이지 자리
const ROAD = [NODES[0], [275, 610], NODES[1], [545, 590], NODES[2], [570, 335], NODES[3], [270, 375], NODES[4], [215, 100], [400, 70], [625, 118]];
const NODES2 = [[150, 215], [365, 130], [395, 385], [545, 545], [600, 290]], ROAD2 = [NODES2[0], [255, 140], NODES2[1], [470, 260], NODES2[2], [420, 500], NODES2[3], [645, 430], NODES2[4]]; // 2장: 대관령에서 동해까지
const roadPath = (upto, ROAD) => { // 점들을 부드럽게 잇는 길
  let d = `M${ROAD[0]}`;
  for (let i = 0; i < upto; i++) {
    const a = ROAD[i - 1] || ROAD[i], b = ROAD[i], c = ROAD[i + 1], e = ROAD[i + 2] || c;
    d += `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  return d;
};
const at = (list, art) => list.map(([x, y, k = 1]) => `<g transform="translate(${x} ${y}) scale(${k})">${art}</g>`).join('');
const shade = '<ellipse cx="4" cy="3" rx="34" ry="9" fill="#5cae6c" opacity=".28"/>';
const APPLE_TREE = `${shade}<path d="M0 2v-26" stroke="#c69474" stroke-width="11" stroke-linecap="round"/><circle cy="-46" r="31" fill="#86dc8c"/><circle cx="-9" cy="-55" r="19" fill="#b0f09c"/><g fill="#ff6f6a"><circle cx="-14" cy="-38" r="5.500"/><circle cx="12" cy="-54" r="5.500"/><circle cx="8" cy="-30" r="5.500"/></g>`;
const PINE = `${shade}<path d="M0 2v-16" stroke="#c69474" stroke-width="9" stroke-linecap="round"/><path d="M0-78c5 0 27 46 27 55S14-10 0-10s-27-4-27-13S-5-78 0-78z" fill="#6cc8a4"/><path d="M-3-68c-4 6-15 29-16 36" stroke="#a4e4c4" stroke-width="6" stroke-linecap="round" fill="none"/>`;
const HANOK = `<ellipse cx="4" cy="4" rx="52" ry="10" fill="#5cae6c" opacity=".28"/><rect x="-36" y="-32" width="72" height="34" rx="7" fill="#fff3d6"/><rect x="-11" y="-25" width="22" height="27" rx="5" fill="#d4a274"/><path d="M-54-30c12-3 18-15 25-26 3-4 55-4 58 0 7 11 13 23 25 26 3 6-3 9-9 8-28-5-62-5-90 0-6 1-12-2-9-8z" fill="#5a6675"/><path d="M-26-52c14-2 38-2 52 0" stroke="#8593a3" stroke-width="6" stroke-linecap="round" fill="none"/>`;
const PAVILION = `<ellipse cx="2" cy="6" rx="66" ry="13" fill="#5cae6c" opacity=".3"/><path d="M-38 2v-40M-13 2v-40M13 2v-40M38 2v-40" stroke="#f08474" stroke-width="9" stroke-linecap="round"/><rect x="-46" y="-8" width="92" height="12" rx="6" fill="#d4a274"/><path d="M-66-38c20-4 34-22 42-38 3-6 45-6 48 0 8 16 22 34 42 38 4 7-3 11-11 9-34-6-76-6-110 0-8 2-15-2-11-9z" fill="#3f7d74"/><path d="M-20-72c12-2 28-2 40 0" stroke="#73b3a4" stroke-width="7" stroke-linecap="round" fill="none"/>`;
const PEAK = (c, l) => `<path d="M-92 6C-60 6-38-104 0-104S60 6 92 6z" fill="${c}"/><path d="M-22-78c8-14 14-18 22-18s14 6 21 20c-8 8-12-2-20 5s-16-3-23-7z" fill="${l}"/>`;
const mapArt = () => `
  <path d="M345 215C380 130 520 150 590 190s200-10 235 60-60 150-150 130-90-30-160-40-205-40-170-125z" fill="#eaf6d0"/>
  <path d="M362 217c32-72 148-52 218-14s196-8 228 52-54 132-134 114-92-30-162-40-182-40-150-112z" fill="#8cdcf8"/>
  <path d="M800 235c60-10 200 10 400-30s500 20 1400-40v110c-900 60-1200 20-1400 40s-330-10-400 0z" fill="#8cdcf8"/>
  <g stroke="#c9eef5" stroke-width="7" stroke-linecap="round" fill="none"><path d="M430 235q14-10 28 0t28 0"/><path d="M600 262q14-10 28 0t28 0"/><path d="M700 300q14-10 28 0t28 0"/></g>
  ${at([[250, 300, 1.15], [330, 262, .9]], PEAK('#9adcac', '#f4f7e4'))}${at([[40, 385, 1]], PEAK('#aee4b8', '#f4f7e4'))}
  <g stroke="#c98f1f" stroke-opacity=".35" stroke-width="5" fill="none"><g fill="#f6cf57"><rect x="330" y="640" width="120" height="62" rx="24" transform="rotate(-5 390 670)"/><rect x="470" y="628" width="130" height="66" rx="26" transform="rotate(4 530 660)"/><rect x="455" y="470" width="98" height="50" rx="22" transform="rotate(-8 500 495)"/></g><path d="M352 672l76-7M492 655l86 6M476 500l56-8" stroke-linecap="round"/></g>
  ${at([[52, 470, .95], [222, 478, .9], [38, 690, 1.05], [250, 700, .95], [310, 505, .7]], APPLE_TREE)}
  ${at([[740, 405, .95], [560, 455, .72], [752, 640, 1]], HANOK)}
  ${at([[330, 395, .8], [470, 285, .7], [492, 400, .75], [60, 160, .95], [40, 300, .8], [235, 190, .8], [320, 145, .75], [510, 40, .75], [762, 130, .85]], PINE)}
  ${at([[672, 96, 1.05]], PAVILION)}`;

const TURBINE = `<ellipse cx="4" cy="3" rx="22" ry="6" fill="#5cae6c" opacity=".28"/><path d="M0 2L0-96" stroke="#fff" stroke-width="7" stroke-linecap="round"/><g fill="#fff"><path d="M0-96q-7-26 0-52q7 26 0 52z"/><path d="M0-96q-7-26 0-52q7 26 0 52z" transform="rotate(120 0 -96)"/><path d="M0-96q-7-26 0-52q7 26 0 52z" transform="rotate(240 0 -96)"/></g><circle cy="-96" r="6" fill="#dfe6f4"/>`;
const SHEEP = `<ellipse cx="2" cy="2" rx="24" ry="6" fill="#5cae6c" opacity=".28"/><path d="M-9-4v6M8-4v6" stroke="#b89088" stroke-width="5" stroke-linecap="round"/><g fill="#fff"><circle cx="-10" cy="-14" r="11"/><circle cx="2" cy="-18" r="12"/><circle cx="11" cy="-12" r="10"/></g><circle cx="21" cy="-20" r="7.500" fill="#f4d8c4"/><circle cx="23" cy="-21" r="1.500" fill="#4a3a44"/>`;
const BARN = `<ellipse cx="4" cy="4" rx="46" ry="9" fill="#5cae6c" opacity=".28"/><rect x="-34" y="-34" width="68" height="36" rx="5" fill="#fff2dc"/><path d="M-44-30l14-24q3-5 9-5h42q6 0 9 5l14 24q2 5-4 5h-80q-6 0-4-5z" fill="#ff9c8c"/><rect x="-11" y="-22" width="22" height="24" rx="4" fill="#ff9c8c"/><path d="M-8-19L8-1M8-19L-8-1" stroke="#fff" stroke-width="3"/>`;
const mapArt2 = () => `
  <path d="M690-900C660-300 720-60 690 60S735 210 700 320s30 180-10 300 40 500 20 1100H3200V-900z" fill="#fff0cc"/>
  <path d="M722-900C692-300 752-60 722 60S767 210 732 320s30 180-10 300 40 500 20 1100H3200V-900z" fill="#8cdcf8"/>
  <g stroke="#c9eef5" stroke-width="7" stroke-linecap="round" fill="none"><path d="M765 170q14-10 28 0t28 0"/><path d="M752 470q14-10 28 0t28 0"/><path d="M790 610q14-10 28 0t28 0"/></g>
  ${at([[90, 470, 1.1], [180, 560, 1.25], [55, 640, 1]], PEAK('#9adcac', '#f4f7e4'))}
  ${at([[300, 70, .7], [420, 78, .85], [480, 150, .7]], TURBINE)}
  ${at([[62, 150, .85]], BARN)}${at([[90, 285, .9], [215, 300, 1], [245, 235, .8], [40, 235, .8]], SHEEP)}
  ${at([[250, 455, .85], [420, 330, .75], [455, 420, .8], [275, 620, .9], [350, 640, .8], [560, 60, .8], [610, 130, .75], [30, 350, .75]], PINE)}
  ${at([[490, 610, .85], [610, 610, .8], [470, 470, .6]], HANOK)}`;

const HINTS = { // to: 안내를 띄워 두는 거리(m)
  jump: { to: 30, act: 'jump', side: 'r', key: 'Space', ic: 'tapR', t: '눌러서 점프!', tt: '톡! 점프' },
  double: { to: 28, side: 'r', key: 'Space', ic: 'tapR', t: '공중에서 한 번 더!', tt: '공중에서 톡!\n한 번 더' },
  sheep: { to: 26, act: 'jump', side: 'r', key: 'Space', ic: 'tapR', t: '양이 나와요! 폴짝!', tt: '양이 나와요!\n톡! 점프' },
  leap: { to: 28, act: 'crouch', side: 'l', key: '↓', ic: 'tapL', t: '뛰는 양 밑으로 숙이기!', hold: 1, tt: '뛰는 양 밑으로\n꾹! 웅크리기' },
  crouch: { to: 30, act: 'crouch', side: 'l', key: '↓', ic: 'tapL', t: '꾹 눌러 웅크리기', hold: 1, tt: '꾹! 웅크리기' },
  crest: { to: 30, side: 'm', ic: 'hill', t: '꼭대기를 넘을 때까지 기다려요…', tt: '꼭대기를 넘을 때까지 기다려요…' },
  pop: { to: 17, side: 'r', key: 'Space', ic: 'tapR', t: '지금! 짧게 톡!', tt: '지금!\n짧게 톡!' },
  dive: { to: 58, act: 'crouch', side: 'l', key: '↓', ic: 'tapL', t: '공중에서 웅크리면 빨리 내려가요', hold: 1, tt: '공중에서 꾹!\n빨리 내려가기' },
  boost: { act: 'boost', side: 'm', key: 'D', ic: 'bolt', t: '부스터 터뜨리기!', tt: '번개를 눌러 부스터!' },
  escape: { act: 'boost', side: 'm', key: 'D', ic: 'bolt', t: '부스터로 따돌려요!', tt: '번개를 눌러 따돌려요!' },
};
const css = (n) => '#' + n.toString(16).padStart(6, '0');
const PACE = { tk: 1.7, hm: 1.25, rk: 1.2, at: 1.15, gu: 1.1, ky: 0.72 }; // 인물마다 말하는 빠르기(글자 간격 배수)
const VIBE = 'bokdong-ride-vibe'; // '0'이면 진동 끔
const PKEY = 'bokdong-ride-perfect', ENOUGH = 3; // 퍼펙트 착지를 이만큼 해 보면 안내를 그만둔다
const FEEL = ['쉬움', '딱 좋음', '어려움'];
const RANK_LINE = { S: '산바람보다 빨랐어요!', A: '멋진 라이딩이었어요!', B: '무사히 도착했어요!', C: '천천히 가도 도착은 도착!' };

// 언덕을 넘어 내리막에 앉는 그림. 자전거 자리의 동그라미가 길을 따라 움직인다
const LANDING = `<svg viewBox="0 0 360 176" role="img" aria-label="꼭대기를 넘은 뒤 짧게 뛰어 내리막에 앉는 그림"><rect width="360" height="176" rx="18" fill="#bfe8fb"/><circle cx="336" cy="26" r="13" fill="#ffe48a"/><path d="M36 40q8-14 22-8 12-10 22 4 12 0 10 12H34q-8-2 2-8z" fill="#fff"/>
  <path d="M0 150C60 146 84 74 138 74S250 146 360 152V176H0z" fill="#8fd46f"/><path d="M0 150C60 146 84 74 138 74S250 146 360 152" fill="none" stroke="#fff" stroke-width="13"/><path d="M0 150C60 146 84 74 138 74S250 146 360 152" fill="none" stroke="#f3dcae" stroke-width="8"/>
  <path d="M212 110Q232 124 262 135" fill="none" stroke="#ffc93d" stroke-width="10" stroke-linecap="round"/><path d="M168 80Q206 62 238 118" fill="none" stroke="#f7665a" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9"/>
  <path d="M168 80Q236-34 318 140" fill="none" stroke="#8b93ad" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9" opacity=".75"/><text x="268" y="42" class="lt" fill="#69728f">길게 누르면</text>
  ${[[138, 48, '1'], [163, 56, '2'], [226, 150, '3']].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="11" fill="#fff" stroke="${INK}" stroke-width="2.500"/><text x="${x}" y="${y + 5}" class="ln">${n}</text>`).join('')}
  <g class="lball"><circle r="9" fill="#f7665a" stroke="#fff" stroke-width="3"/><animateMotion dur="2.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0.52;0.78;1" keyTimes="0;0.5;0.8;1" path="M0 143C60 139 84 67 138 67Q154 67 168 74Q206 54 238 112Q290 139 360 145"/></g></svg>`;

export function createUI(root) {
  let course = null, def = null, END = 1, npcLines = [], cast = {};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- DOM 도우미 ----------
  const h = (tag, cls, ...kids) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.append(...kids.filter((k) => k != null));
    return e;
  };
  const icon = (name, cls = '') => { const e = h('span', 'ic ' + cls); e.innerHTML = ICON[name]; return e; };
  const text = (e, v) => { v = String(v); if (e._t !== v) { e._t = v; e.textContent = v; } };
  const cls = (e, name, on) => { on = !!on; const k = '_c_' + name; if (e[k] !== on) { e[k] = on; e.classList.toggle(name, on); } };
  const style = (e, prop, v) => { const k = '_s_' + prop; if (e[k] !== v) { e[k] = v; e.style.setProperty(prop, v); } };
  const button = (label, kind, fn) => { const b = h('button', 'btn ' + kind, label); b.type = 'button'; b.addEventListener('click', () => { if (armed()) { sound('tap'); fn(); } }); return b; };
  const sound = (type, data) => emit('sound', { type, ...data });
  const key = (k) => h('kbd', '', k);

  // ---------- 알림 ----------
  const subs = {};
  const on = (name, fn) => { (subs[name] ||= []).push(fn); };
  const emit = (name, data) => { for (const fn of subs[name] || []) fn(data); };

  // ---------- 입력 ----------
  let screen = '', cine = false, cineAt = 0, cineGrace = 0;
  // 누르고 떼는 순간을 순서대로 쌓아 두고 물리 스텝마다 하나씩 꺼낸다. 한 프레임 안에 떼고 다시 눌러도 두 번째 누름이 살아 있다.
  // sim.step은 스텝마다 jump → crouch → boost 순서로 읽으므로, 다른 값을 읽은 뒤 jump를 다시 읽으면 새 스텝이다.
  const ACTS = ['jump', 'crouch', 'boost'];
  const keysDown = new Map(), pointers = new Map(); // code/pointerId → { a: 동작, ok: 게임 입력으로 쓸지 }
  const held = { jump: false, crouch: false, boost: false }, now = { ...held }, queue = { jump: [], crouch: [], boost: [] };
  let newStep = true, pushedAt = 0;
  function nextStep() {
    newStep = false;
    if (performance.now() - pushedAt > 300) dropQueue(); // 멈춰 있던 동안의 오래된 누름은 버린다
    for (const a of ACTS) now[a] = queue[a].length ? queue[a].shift() : held[a];
  }
  const input = {
    get jump() { if (newStep) nextStep(); return now.jump; },
    get crouch() { newStep = true; return now.crouch; },
    get boost() { newStep = true; return now.boost; },
  };
  function dropQueue() { for (const a of ACTS) queue[a].length = 0; }
  function refresh(record) {
    for (const a of ACTS) {
      let on = false;
      if (screen === 'play' && !cine) { for (const q of keysDown.values()) on ||= q.ok && q.a === a; for (const q of pointers.values()) on ||= q.ok && q.a === a; }
      if (record && on !== held[a]) { if (on) queue[a].push(true, true, true); else queue[a].push(false); pushedAt = performance.now(); } // 아주 짧은 누름도 세 스텝(25ms)은 유지
      held[a] = on;
    }
  }
  function down(map, id, a) {
    if (a === 'jump' && held.jump) queue.jump.push(false); // 앞 손가락을 떼기 전에 다른 손가락으로 눌러도 새 점프
    const again = a === 'jump' && held.jump;
    map.set(id, { a, ok: true }); refresh(true); if (again) { queue.jump.push(true, true, true); pushedAt = performance.now(); }
    pressed(a);
  }
  const up = (map, id) => { if (map.delete(id)) refresh(true); };
  const settle = () => { dropQueue(); refresh(false); Object.assign(now, held); newStep = true; }; // 지금 눌림 상태로 바로 맞춘다
  const forget = () => { keysDown.clear(); pointers.clear(); settle(); };                         // 창을 벗어나면 떼는 순간을 알 수 없다

  let shownAt = 0, resuming = false;
  const resume = () => { resuming = true; emit('resume'); resuming = false; };
  let touch = matchMedia('(pointer: coarse)').matches;
  const setTouch = (v) => { touch = v; cls(root, 'touch', v); };
  // 넘어지는 순간 연타하던 버튼이 메뉴를 바로 넘기지 않도록 잠깐 막는다.
  const armed = () => (screen !== 'over' && screen !== 'finish') || performance.now() - shownAt > 450;

  // 컷신 중 누름은 넘기기로만 쓰고 게임 입력에는 넣지 않는다
  function skipCine() { if (cineAt && performance.now() - cineAt > cineGrace) { cineAt = 0; emit('skip'); } }

  addEventListener('keydown', (e) => {
    if (modal) { if (e.code === 'Escape' && !e.isComposing) { e.preventDefault(); closeModal(); } return; } // 의견을 쓰는 동안 글자가 조작키로 새지 않게
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const a = KEYS[e.code];
    if (e.code === 'KeyM') { if (!e.repeat) toggleMute(); return; }
    // 메뉴나 컷신에서 누른 키는 게임으로 새지 않는다. 웅크리기는 '누르고 있는 상태'라서 재개할 때 눌려 있으면 이어진다
    if (a && !keysDown.has(e.code) && (screen !== 'play' || cine || (e.repeat && a === 'crouch'))) { keysDown.set(e.code, { a, ok: a === 'crouch' && screen !== 'map' && screen !== 'story' }); if (screen === 'play' && !cine) refresh(true); }
    if (screen === 'play' && cine) { e.preventDefault(); if (!e.repeat) skipCine(); return; }
    if (screen === 'play') {
      if (a) { e.preventDefault(); if (!e.repeat) { setTouch(false); down(keysDown, e.code, a); } }
      else if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { e.preventDefault(); emit('pause'); }
      return;
    }
    if (e.repeat) { if (a || e.code === 'Enter') e.preventDefault(); return; }
    if (screen === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); resume(); return; }
    if (screen === 'map' && /^Arrow/.test(e.code)) {
      e.preventDefault(); const i = sel + (e.code === 'ArrowRight' || e.code === 'ArrowUp' ? 1 : -1);
      if (i >= 0 && i < nodes.length) { select(i + chapters[chap].from); nodes[i].focus({ preventScroll: true }); }
      return;
    }
    if (screen === 'story' && e.code === 'Escape') { e.preventDefault(); endStory(); return; }
    if (screen === 'story' && e.code === 'ArrowRight') { e.preventDefault(); advance(); return; }
    if (screen === 'garage' && e.code === 'Escape') { e.preventDefault(); emit('map'); return; }
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    const f = document.activeElement;
    if (f && f.tagName === 'BUTTON' && root.contains(f)) return; // 포커스된 버튼은 브라우저가 누른다
    e.preventDefault();
    if (!armed()) return;
    if (screen === 'title') emit('start');
    else if (screen === 'pause') resume();
    else if (screen === 'over') emit('retry');
    else if (screen === 'finish') { if (nextBtn.hidden) emit('map'); else goNext(); }
    else if (screen === 'map') depart();
    else if (screen === 'story') advance();
  });
  addEventListener('keyup', (e) => { if (screen === 'play' && KEYS[e.code]) e.preventDefault(); up(keysDown, e.code); });

  root.addEventListener('pointerdown', (e) => {
    setTouch(e.pointerType !== 'mouse');
    if (screen === 'play' && cine) { e.preventDefault(); skipCine(); return; }
    if (screen !== 'play' || e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    const a = e.target.closest('.boost') ? 'boost' : e.clientX >= innerWidth / 2 ? 'jump' : 'crouch';
    try { root.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 포인터 */ }
    if (e.pointerType !== 'mouse') ripple(e.clientX, e.clientY);
    down(pointers, e.pointerId, a);
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => up(pointers, e.pointerId));
  root.addEventListener('lostpointercapture', (e) => up(pointers, e.pointerId));
  root.addEventListener('contextmenu', (e) => { if (!e.target.closest('textarea, .letter')) e.preventDefault(); });
  for (const n of ['gesturestart', 'dblclick']) root.addEventListener(n, (e) => e.preventDefault()); // 아이폰 확대
  addEventListener('blur', forget);
  addEventListener('pagehide', forget);
  document.addEventListener('visibilitychange', () => { if (document.hidden) forget(); });

  // ---------- HUD ----------
  // 달리는 중에는 다른 손가락이 눌려 있어도 되도록 click 대신 pointerdown으로 받는다.
  const hudButton = (name, label, fn) => {
    const b = h('button', 'round', icon(name)); b.type = 'button'; b.setAttribute('aria-label', label);
    b.addEventListener('pointerdown', (e) => { if (e.button === 0) fn(); });
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', (e) => { if (e.detail === 0) fn(); });
    return b;
  };
  let muted = false;
  try { muted = localStorage.getItem('bokdong-ride-muted') === '1'; } catch { /* 저장소 차단 */ }
  const toggleMute = () => { muted = !muted; paintMute(); emit('mute', muted); };
  const soundBtn = hudButton('sound', '소리', toggleMute); soundBtn.classList.add('soundbtn');
  // 진동. 지원하지 않는 기기(아이폰)에서는 조용히 넘어간다
  let perfects = 0; try { perfects = Math.min(ENOUGH, +localStorage.getItem(PKEY) || 0); } catch { /* 저장소 차단 */ }
  const canBuzz = typeof navigator.vibrate === 'function';
  let vibe = true;
  try { vibe = localStorage.getItem(VIBE) !== '0'; } catch { /* 저장소 차단 */ }
  const buzz = (p) => { if (vibe && canBuzz && touch) try { navigator.vibrate(p); } catch { /* 막힌 브라우저 */ } };
  const toggleVibe = () => { vibe = !vibe; paintVibe(); try { localStorage.setItem(VIBE, vibe ? '1' : '0'); } catch { /* 저장소 차단 */ } buzz(35); };
  const toggle = (name, label, fn) => { const b = h('button', 'toggle', icon(name), h('span', 'tlabel', label), h('span', 'track')); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-label', label); b.addEventListener('click', () => { fn(); sound('tap'); }); return b; };
  const setToggle = (b, v) => { cls(b, 'on', v); b.setAttribute('aria-checked', v); };
  const soundSet = toggle('sound', '소리', toggleMute), vibeSet = toggle('buzz', '진동', toggleVibe);
  const paintVibe = () => setToggle(vibeSet, vibe && canBuzz);
  if (!canBuzz) { vibeSet.disabled = true; vibeSet.querySelector('.tlabel').textContent = '진동 미지원'; vibeSet.setAttribute('aria-label', '이 기기는 진동을 지원하지 않아요'); }
  paintVibe();
  const paintMute = () => { setToggle(soundSet, !muted); cls(soundBtn, 'off', muted); soundBtn.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기'); };
  const pauseBtn = hudButton('pause', '일시정지', () => emit('pause'));

  const hearts = Array.from({ length: T.hearts }, () => icon('heart', 'heart'));
  const heartsBox = h('div', 'hearts', ...hearts); heartsBox.setAttribute('role', 'img');
  const appleN = h('b', 'num ol', '0'), appleBox = h('div', 'apples', icon('apple'), appleN);
  const speedN = h('b', 'num ol', '0'), speedBox = h('div', 'speed', speedN, h('small', 'ol', 'km/h'));

  // 진행바: 코스 높낮이 모양 그대로
  let yOf = () => 29;
  const barPaths = [], profile = (c) => { const e = h('div', c); e.innerHTML = '<svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke"/></svg>'; barPaths.push(e.querySelector('path')); return e; };
  const barDone = profile('done'), meDot = h('span', 'me'), dogDot = icon('dog', 'dogdot'), ticks = h('div', 'ticks');
  const bar = h('div', 'bar', profile('back'), barDone, ticks, dogDot, meDot);
  bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', '코스 진행');
  function setCourse(c, extra = {}) {
    course = c; def = c.def; END = c.finish; npcLines = extra.npcLines || []; cast = extra.cast || cast;
    const hs = []; for (let i = 0; i <= 160; i++) hs.push(c.base(i / 160 * END));
    const lo = Math.min(...hs), span = Math.max(12, Math.max(...hs) - lo); // 완만한 코스가 험해 보이지 않게
    yOf = (v) => 29 - (v - lo) / span * 24;
    const d = `M0 40${hs.map((v, i) => `L${(i / 160 * 1000).toFixed(1)} ${yOf(v).toFixed(1)}`).join('')}L1000 40z`;
    for (const q of barPaths) q.setAttribute('d', d);
    ticks.replaceChildren(...def.sections.slice(1).map((q) => { const t = h('i', 'tick'); t.style.left = q.s / END * 100 + '%'; return t; }));
    bar._p = ''; clearShow();
  }

  const signName = h('span', 'signname'), sign = h('div', 'sign', signName);
  const flag = h('div', 'flagtag', icon('flag'), '체크포인트');
  const npcName = h('b', 'who'), npcLine = h('span', 'line'), bubble = h('div', 'bubble', npcName, npcLine);
  const pop = h('div', 'pop ol'), popSub = h('div', 'popsub ol'), popBox = h('div', 'popbox', pop, popSub);
  const dogM = h('b', 'num'), dogWarn = h('div', 'dogwarn', icon('dog'), h('span', '', '강아지가 쫓아와요!'), dogM);
  const hint = h('div', 'hint'); hint.setAttribute('role', 'status');
  const R = 44, LEN = 2 * Math.PI * R;
  const ring = h('span', 'ring'); ring.innerHTML = svg('0 0 100 100', `<circle cx="50" cy="50" r="${R}" class="rback"/><circle cx="50" cy="50" r="${R}" class="rfill" stroke-dasharray="${LEN}" transform="rotate(-90 50 50)"/>`);
  const rfill = ring.querySelector('.rfill');
  const boost = h('div', 'boost', ring, icon('bolt'), h('span', 'blabel ol', '부스터!'));

  // 손가락 안내: 화면 반쪽을 옅게 물들이고 그 자리에서 할 일을 보여 준다
  const makeZone = (side) => { const t = h('b', 'ol'), el = h('div', 'zone ' + side, h('div', 'zin', icon('hand', 'hand'), t)); return { el, t }; };
  const zones = { l: makeZone('l'), r: makeZone('r') };
  function setZone(side, label, hold) { const z = zones[side]; cls(z.el, 'on', label); if (label) { text(z.t, label); cls(z.el, 'hold', hold); } }
  // 닿은 자리의 물결. 만들어 둔 네 개를 돌려 쓴다
  const drops = [0, 1, 2, 3].map(() => h('i', 'drop')); let dropN = 0;
  function ripple(x, y) {
    const e = drops[dropN++ % drops.length], at = `translate(${x}px,${y}px)`;
    e.getAnimations().forEach((a) => a.cancel());
    e.animate(reduced.matches ? [{ transform: at, opacity: 0.4 }, { transform: at, opacity: 0 }] : [{ transform: at + ' scale(.35)', opacity: 0.65 }, { transform: at + ' scale(1.25)', opacity: 0 }], { duration: 380, easing: 'ease-out' });
  }

  // 고스트와의 시간 차. 같은 자리를 지난 시각끼리 견준다
  const gapN = h('span', 'gname'), gapT = h('b', 'num'), gap = h('div', 'gap', gapN, gapT), ghostDot = h('span', 'gdot'); let duel = null, gapWait = 0;
  function setGhost(d) { duel = d; cls(root, 'dueling', !!d); cls(gap, 'on', !!d); ghostDot.hidden = !d; if (d) { text(gapN, d.name); text(gapT, '0.0'); } }
  bar.insertBefore(ghostDot, meDot); ghostDot.hidden = true;
  const hud = h('div', 'hud', gap,
    zones.l.el, zones.r.el, ...drops,
    h('div', 'top', h('div', 'left', heartsBox, appleBox), bar, h('div', 'right', speedBox, pauseBtn)),
    h('div', 'stage', h('div', 'signs', sign, flag), bubble),
    popBox, dogWarn, hint, boost);
  const shout = h('div', 'shout'), cineBox = h('div', 'cinebox', h('div', 'streaks'), h('div', 'flash'), h('div', 'band top'), h('div', 'band bottom'),
    h('div', 'shoutbox', shout));
  cineBox.insertAdjacentHTML('beforeend', '<svg class="defs" aria-hidden="true"><filter id="bui-brush" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".018 .11" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter><filter id="bui-ink" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".05 .16" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="3.5" xChannelSelector="R" yChannelSelector="G"/></filter></svg>');

  // ---------- 메뉴 화면 ----------
  const panel = (name, label, ...kids) => { const p = h('section', 'screen ' + name, ...kids); p.hidden = true; p.tabIndex = -1; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', label); return p; };
  const controls = h('div', 'controls',
    h('span', 'forkey', key('Space'), '점프', key('↓'), '웅크리기', key('D'), '부스터'),
    h('span', 'fortouch', icon('tapL'), '왼쪽 웅크리기', icon('tapR'), '오른쪽 점프', icon('bolt'), '부스터'));
  // 카카오톡 안에서 열면 소리와 전체 화면에 제약이 있다
  const inapp = KAKAO ? button('크롬·사파리로 열면 더 잘 돼요', 'sub inapp', openOutside) : null;
  const overLeft = h('p', 'note'), retryFrom = h('small', '');
  const stat = (label, v) => h('div', 'stat', h('span', '', label), v);
  const retryBtn = button('이어하기', 'main', () => emit('retry')); retryBtn.append(retryFrom);
  const mapBtn = () => button('지도', 'sub', () => emit('map')), restartBtn = () => button('처음부터', 'sub', () => emit('restart')), rankBtn = () => button('랭킹', 'sub', () => openRank()), talkBtn = () => button('의견 보내기', 'sub', openTalk);
  const stars3 = () => [0, 1, 2].map(() => icon('star', 'star'));

  // 완주
  const stampName = h('span', 'st1'), rankN = h('b', 'rank'), finStars = stars3();
  const finTitle = h('h2'), finLine = h('p', 'note'), finScore = h('b', 'score'), finBest = h('span', 'best'), finTime = h('b');
  const goals = [0, 1, 2].map(() => { const t = h('span'), y = icon('check', 'yes'), n = icon('cross', 'no'); return { t, el: h('li', '', y, n, t) }; });
  // 사과 지갑: 이번에 번 것을 보여 주고, 누르면 가게로 간다
  const won = (n) => (n || 0).toLocaleString('ko-KR');
  const purseBtn = () => { const n = h('b'), sub = h('span'), b = button(icon('apple'), 'purse', () => emit('garage')); b.append(h('span', 'pt', n, sub), h('span', 'pgo', h('span', 'pbike', '자전거 '), '가게', icon('chev'))); return { el: b, set(a, t) { text(n, a); text(sub, t); } }; };
  const finRank = h('span', 'best'), finDuel = h('span', 'best'); finRank.hidden = finDuel.hidden = true;
  const setRank = (r) => { finRank.hidden = !r; if (r) { text(finRank, `${r.rank}위 ${r.name || ''}`.trim()); cls(finRank, 'new', true); } };
  const finPurse = purseBtn(), overPurse = purseBtn(), mapPurse = purseBtn();
  const nextBtn = button('다음 스테이지', 'main', () => goNext()), finMap = mapBtn();

  // 지도
  const mapTitle = h('h2'), mapStars = h('b', 'num'), nodesBox = h('div', 'nodes');
  const road = (R) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${roadPath(R.length - 1, R)}" stroke="#d9b48c" stroke-width="30"/><path d="${roadPath(R.length - 1, R)}" stroke="#fdf0d4" stroke-width="22"/><path class="went" stroke="#ffb35c" stroke-width="22"/><path d="${roadPath(R.length - 1, R)}" stroke="#fff" stroke-width="4" stroke-dasharray="3 17"/></g>`;
  const MAPS = [[NODES, ROAD, mapArt], [NODES2, ROAD2, mapArt2]].map(([at, R, art]) => { const box = h('div', 'mapart'); box.innerHTML = `<svg viewBox="0 0 800 700" aria-hidden="true">${art()}${road(R)}</svg>`; return { at, R, box, went: box.querySelector('.went') }; });
  const turn = h('button', 'btn sub turn'), mapFit = h('div', 'mapfit', ...MAPS.map((m) => m.box), nodesBox); turn.type = 'button'; turn.addEventListener('click', () => { chap = 1 - chap; sound('tap'); drawMap(); });
  let chap = 0, chapters = [], nextStage = -1;
  const cardNo = h('span', 'cardno'), cardName = h('h3'), cardRec = h('p', 'rec'), cardGoals = [0, 1, 2].map(() => h('span')), howBtn = button('방법', 'sub how', () => openTeach()), goBtn = button('출발', 'main big go', () => depart());
  const champ = h('p', 'champ'), finTop = h('p', 'champ'); let nodes = [], stages = [], sel = 0, top = null;
  // 1위와 내 순위를 별명과 기록으로 함께 보여 준다
  function paintChamp(el, id) {
    const L = top?.stages?.[id], k = L ? L.findIndex((r) => r.id === top.me?.id) : -1, one = (r, i) => h('span', i === k ? 'mine' : '', h('b', '', `${i + 1}위`), ` ${r.name} ${clock2(r.steps)}`); el.hidden = !L; if (!L) return;
    el.replaceChildren(...(L.length ? [one(L[0], 0), k > 0 ? one(L[k], k) : null].filter(Boolean) : ['1위 자리가 비어 있어요']));
  }
  const loadTop = (el, id) => { paintChamp(el, id()); emit('board', (d) => { if (d.stages || !top) top = d; else top = { ...top, me: d.me }; paintChamp(el, id()); }); };
  function select(i, quiet) {
    sel = i; const q = stages[i]; if (!q) return;
    nodes.forEach((b, k) => { const on = k + chapters[chap].from === i; cls(b, 'sel', on); b.setAttribute('aria-pressed', on); });
    text(cardNo, `스테이지 ${i + 1 - chapters[chap].from}`); text(cardName, q.def.name);
    text(cardRec, !q.unlocked ? '아직 갈 수 없어요' : q.best ? `최고 ${q.best.toLocaleString('ko-KR')}점 · ${q.rank || '-'}등급` : '첫 도전!');
    ['완주하기', '사과 80% 모으기', q.def.mission.text].forEach((t, k) => text(cardGoals[k], t));
    howBtn.hidden = q.def.mission.type !== 'perfects'; howBtn.setAttribute('aria-label', '퍼펙트 착지 방법 보기'); goBtn.disabled = !q.unlocked; text(goBtn, q.unlocked ? '출발' : '앞 스테이지를 먼저 깨요'); cls(goBtn, 'big', q.unlocked);
    paintChamp(champ, q.def.id); if (!quiet) sound('select', { i });
  }
  function depart() { if (stages[sel]?.unlocked) teachFirst(stages[sel].def.mission.type === 'perfects', () => emit('stage', sel)); }
  function openMap(d) {
    stages = d.stages || []; chapters = d.chapters; nextStage = d.next ?? -1; chap = Math.max(0, chapters.findIndex((c) => nextStage >= c.from && nextStage < c.to));
    mapPurse.set(won(d.purse), '');
    drawMap();
  }
  function drawMap() { // 장마다 지도 한 장. 아직 만드는 중인 자리는 이름만 보여 준다
    const C = chapters[chap], M = MAPS[chap], list = stages.slice(C.from, C.to); text(mapTitle, `${C.name} 여행 지도`); MAPS.forEach((m, k) => { m.box.hidden = k !== chap; });
    text(mapStars, `${list.reduce((n, q) => n + (q.stars || 0), 0)} / ${list.length * 3}`);
    const next = nextStage - C.from, done = list.every((q) => q.stars) && !C.soon;
    nodes = list.map((q, i) => {
      const s3 = stars3(); s3.forEach((e, k) => cls(e, 'on', k < (q.stars || 0)));
      const b = h('button', 'node' + (q.unlocked ? '' : ' locked'),
        !done && i === next && !q.rank ? h('span', 'here', '다음') : null,
        h('span', 'dot', q.unlocked ? h('b', '', String(i + 1)) : icon('lock'), q.rank ? h('i', 'nrank', q.rank) : null),
        h('span', 'nstars', ...s3), h('span', 'nname', q.def.name));
      b.type = 'button'; b.style.left = M.at[i][0] / 8 + '%'; b.style.top = M.at[i][1] / 7 + '%';
      b.setAttribute('aria-label', `${i + 1} ${q.def.name}, ${q.unlocked ? `별 ${q.stars || 0}개` : '잠김'}`);
      b.addEventListener('click', (e) => { if (i + C.from === sel && e.detail === 0) depart(); else select(i + C.from); }); // 키보드로 고른 곳을 한 번 더 누르면 출발
      return b;
    });
    const soon = (C.soon || []).map((name, k) => { const p = M.at[list.length + k], b = h('div', 'node locked soon', h('span', 'dot', icon('lock')), h('span', 'nname', name)); b.style.left = p[0] / 8 + '%'; b.style.top = p[1] / 7 + '%'; return b; });
    nodesBox.replaceChildren(...nodes, ...soon); const o = chapters[1 - chap]; text(turn, chap ? `‹ ${o.name}` : `${o.name} ›`); cls(turn, 'back', !!chap);
    M.went.setAttribute('d', roadPath(done ? M.R.length - 1 : list.reduce((m, q, i) => (q.unlocked ? i : m), 0) * 2, M.R));
    select(next >= 0 && next < list.length ? nextStage : Math.max(C.from, Math.min(sel, C.to - 1)), true); loadTop(champ, () => stages[sel]?.def.id);
  }

  // ---------- 자전거 가게 ----------
  let G = null, look = 'first', tab = 'bike', fresh = true;
  const gPurse = h('b', 'num'), bikeRow = h('div', 'bikes'), gName = h('h3'), gText = h('p', 'gtext'), gBars = h('div', 'gbars'), gBuy = button('', 'main', () => { const b = bikeOf(look); emit(G.owned.includes(look) ? 'equip' : 'buyBike', b.id); });
  const chips = BIKES.map((b) => { const L = b.look, e = h('button', 'chip', h('span', 'sw'), h('span', 'cname', b.name)); e.type = 'button'; e.firstChild.style.background = `linear-gradient(135deg, ${css(L.main)} 0 48%, ${css(L.fork)} 48% 62%, ${css(L.dark)} 62%)`; e.addEventListener('click', () => { look = b.id; sound('select', { i: BIKES.indexOf(b) }); emit('tryBike', b.id); paintGarage(); }); return e; });
  bikeRow.append(...chips);
  const bars = BARS.map((n) => { const p = [1, 2, 3, 4, 5].map(() => h('i')); gBars.append(h('span', '', n), h('span', 'pips', ...p)); return p; });
  const partRows = PARTS.map((p) => { const pips = COST.map(() => h('i')), price = h('span', 'price'), b = button(price, 'sub up', () => emit('buyPart', p.id)); return { p, pips, price, b, el: h('li', '', h('div', 'pinfo', h('b', '', p.name), h('span', 'pips', ...pips), h('span', 'ptext', p.text)), b) }; });
  const bikeTab = h('div', 'gpane', bikeRow, h('div', 'gabout', h('div', '', gName, gText), gBars)), partTab = h('ul', 'gpane parts', ...partRows.map((q) => q.el));
  const tabs = [['bike', '자전거'], ['part', '부품 강화']].map(([id, n]) => { const b = h('button', 'tab', n); b.type = 'button'; b.setAttribute('role', 'tab'); b.addEventListener('click', () => { tab = id; sound('tap'); paintGarage(); }); return { id, b }; });
  function paintGarage() {
    if (!G) return; const b = bikeOf(look), have = G.owned.includes(look), short = b.price - G.apples;
    text(gPurse, won(G.apples)); text(gName, b.name); text(gText, b.text);
    chips.forEach((e, i) => { const q = BIKES[i]; cls(e, 'on', q.id === look); cls(e, 'own', G.owned.includes(q.id)); cls(e, 'ride', q.id === G.bike); e.setAttribute('aria-pressed', q.id === look); e.setAttribute('aria-label', `${q.name}, ${q.id === G.bike ? '타는 중' : G.owned.includes(q.id) ? '가지고 있음' : `사과 ${q.price}개`}`); });
    bars.forEach((p, i) => p.forEach((e, k) => cls(e, 'on', k < b.bars[i])));
    text(gBuy, look === G.bike ? '타는 중' : have ? '이 자전거 타기' : short > 0 ? `사과 ${won(short)}개 더 필요해요` : `사과 ${won(b.price)}개로 데려오기`); gBuy.disabled = look === G.bike || (!have && short > 0);
    for (const q of partRows) {
      const lv = G.parts[q.p.id] || 0, cost = COST[lv]; q.pips.forEach((e, k) => cls(e, 'on', k < lv));
      text(q.price, cost ? won(cost) : '최고'); cls(q.b, 'max', !cost); q.b.disabled = !cost || G.apples < cost; q.b.setAttribute('aria-label', cost ? `${q.p.name} ${lv + 1}단계로 강화, 사과 ${cost}개` : `${q.p.name} 최고 단계`);
    }
    for (const t of tabs) { cls(t.b, 'on', t.id === tab); t.b.setAttribute('aria-selected', t.id === tab); }
    bikeTab.hidden = tab !== 'bike'; partTab.hidden = tab !== 'part'; gBuy.hidden = tab !== 'bike';
  }
  const setGarage = (d) => { G = d; paintGarage(); };

  // ---------- 작은 창 ----------
  let modal = null, opener = null;
  const sheet = (name, label, body, foot) => { const e = h('div', 'modal ' + name, h('div', 'sheet', h('div', 'mhead', h('h2', '', label)), body, foot)); e.hidden = true; e.tabIndex = -1; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', label); return e; };
  function openModal(e) {
    closeModal(); modal = e; opener = document.activeElement; e.hidden = false;
    for (const q of [...Object.values(screens), soundBtn]) q.inert = true;
    e.focus({ preventScroll: true }); fitModal();
  }
  function closeModal() {
    if (!modal) return;
    modal.hidden = true; modal = null;
    for (const q of [...Object.values(screens), soundBtn]) q.inert = false;
    if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
    opener = null; scrollTo(0, 0);
  }
  // 글자판이 올라오면 남은 높이에 맞춘다
  const vv = globalThis.visualViewport;
  function fitModal() {
    if (!modal || !vv) return;
    const up = innerHeight - vv.height > 80 && vv.scale < 1.05;
    style(modal, 'height', up ? vv.height + 'px' : ''); style(modal, 'transform', up ? `translateY(${vv.offsetTop}px)` : ''); cls(modal, 'typing', up);
    if (up && document.activeElement === note) note.scrollIntoView({ block: 'center' });
  }
  vv?.addEventListener('resize', fitModal); vv?.addEventListener('scroll', fitModal);

  // 의견 보내기: 서버로 보내지 않는다. 글을 만들어 공유 창이나 클립보드로 넘긴다
  let info = {}, fun = 0, feel = '', where = [], busy = false, lastEnd = null;
  const setInfo = (d) => { info = { ...info, ...d }; };
  const pickBtn = (label, inner, fn) => { const b = h('button', 'pick', inner); b.type = 'button'; b.setAttribute('aria-label', label); b.addEventListener('click', () => { sound('tap'); fn(); paintTalk(); }); return b; };
  const funBtns = [1, 2, 3, 4, 5].map((n) => pickBtn(`재미 ${n}점`, icon('star', 'star'), () => { fun = n; }));
  const feelBtns = FEEL.map((q) => pickBtn(q, q, () => { feel = q; }));
  const note = h('textarea', 'say1'); note.maxLength = 200; note.rows = 2; note.placeholder = '하고 싶은 말 (안 써도 돼요)'; note.setAttribute('aria-label', '한 줄 의견'); note.enterKeyHint = 'done'; note.autocomplete = 'off';
  note.addEventListener('input', () => paintTalk());
  note.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); note.blur(); } });
  note.addEventListener('blur', () => scrollTo(0, 0));
  const noteN = h('span', 'cnt'), letter = h('p', 'letter'), told = h('p', 'told'); told.setAttribute('role', 'status');
  const talkBox = sheet('talk', '의견 보내기', h('div', 'mbody',
    h('div', 'ask', h('b', '', '재미있었나요?'), h('div', 'row five', ...funBtns), h('b', '', '어렵진 않았나요?'), h('div', 'row three', ...feelBtns), h('b', '', '한 줄 의견'), noteN, note),
    h('div', 'pre', h('b', '', '이 글이 그대로 보내져요'), letter)),
  h('div', 'mfoot', told, h('div', 'pair', button('닫기', 'sub', () => closeModal()), button('공유하기', 'main', () => sendTalk()))));
  const words = () => note.value.replace(/\s+/g, ' ').trim().slice(0, 200);
  function letterText() {
    return ['[복동 라이드 의견]', ...where,
      `재미: ${fun ? '★'.repeat(fun) + '☆'.repeat(5 - fun) + ` (${fun}/5)` : '안 고름'}`, `난이도: ${feel || '안 고름'}`, words() && `한마디: ${words()}`,
      `게임 버전: ${info.version || '모름'}`, `화면: ${root.clientWidth}x${root.clientHeight}`, `평균 프레임: ${info.fps ?? '측정 전'}`].filter(Boolean).join('\n');
  }
  function paintTalk() {
    funBtns.forEach((b, i) => { cls(b.firstChild, 'on', i < fun); b.setAttribute('aria-pressed', i + 1 === fun); });
    feelBtns.forEach((b, i) => { cls(b, 'on', FEEL[i] === feel); b.setAttribute('aria-pressed', FEEL[i] === feel); });
    text(noteN, `${note.value.length}/200`); text(letter, letterText()); text(told, '');
  }
  function openTalk() {
    const stage = (name, line) => [`스테이지: ${name}`, `기록: ${line}`];
    if (screen === 'map') { const q = stages[sel]; where = q ? stage(q.def.name, q.stars ? `별 ${q.stars}개, ${lastEnd?.id === q.def.id ? `시간 ${clock(lastEnd.time)}` : `최고 ${q.best.toLocaleString('ko-KR')}점`}` : '아직 완주 전') : []; }
    else if (screen === 'finish' && lastEnd) where = stage(def.name, `별 ${lastEnd.stars}개, 시간 ${clock(lastEnd.time)}`);
    else where = def ? stage(def.name, `${Math.floor(Math.min(1, (last?.s || 0) / END) * 100)}% 지점${screen === 'over' ? '에서 넘어짐' : ''}, 시간 ${clock(last?.t || 0)}`) : [];
    paintTalk(); openModal(talkBox); talkBox.querySelector('.mbody').scrollTop = 0;
  }
  const copy = (t, box = talkBox) => copyText(t, box);
  async function sendTalk() {
    if (busy) return; busy = true; const t = letterText();
    try {
      if (navigator.share) try { await navigator.share({ text: t }); text(told, '고마워요! 잘 읽어 볼게요'); return; } catch (e) { if (e?.name === 'AbortError') return; } // 스스로 닫은 것은 실패가 아니다
      text(told, await copy(t) ? '복사됐어요! 카톡에 붙여넣어 주세요' : '위 글을 길게 눌러 복사해 주세요');
    } finally { busy = false; }
  }

  // 백업: 브라우저를 바꾸거나 기록이 지워져도 코드로 되찾는다
  const bCode = h('p', 'letter code'), bIn = h('textarea', 'say1'), bTold = h('p', 'told'); bTold.setAttribute('role', 'status'); bIn.rows = 2; bIn.placeholder = '가지고 있는 코드를 붙여넣어요'; bIn.setAttribute('aria-label', '백업 코드 입력'); bIn.autocomplete = 'off'; bIn.spellcheck = false;
  let sure = false;
  const bLoad = button('불러오기', 'sub', () => {
    if (!bIn.value.trim()) { text(bTold, '코드를 먼저 붙여넣어 주세요'); return; }
    if (!sure) { sure = true; text(bLoad, '한 번 더 누르면 불러와요'); text(bTold, '지금 기록은 사라지고 코드의 기록으로 바뀌어요'); return; }
    emit('restore', { code: bIn.value, done: (ok) => { calmLoad(); if (!ok) text(bTold, '코드가 맞지 않아요. 끝까지 복사했는지 봐 주세요'); } });
  });
  const calmLoad = () => { sure = false; text(bLoad, '불러오기'); };
  bIn.addEventListener('input', () => { calmLoad(); text(bTold, ''); });
  const backBox = sheet('backup', '기록 백업', h('div', 'mbody', h('b', '', '내 기록 코드'), bCode, button('코드 복사', 'main', async () => text(bTold, await copy(bCode.textContent, backBox) ? '복사됐어요! 카톡 나에게 보내기에 붙여두세요' : '위 코드를 길게 눌러 복사해 주세요')), h('b', '', '기록 불러오기'), bIn, bLoad),
    h('div', 'mfoot', bTold, button('닫기', 'sub', () => closeModal())));
  function openBackup() { emit('backup', (c) => text(bCode, c)); bIn.value = ''; calmLoad(); text(bTold, ''); openModal(backBox); }

  // 랭킹: 스테이지별 가장 빠른 기록. '대결'을 누르면 그 주행이 고스트로 함께 달린다
  const ERR = { offline: '인터넷 연결을 확인해 주세요', taken: '이미 있는 별명이에요', name: '한글, 영어, 숫자로 8자까지 쓸 수 있어요', full: '자리가 다 찼어요', rules: '새 버전이 나왔어요. 새로고침해 주세요', none: '기록이 사라졌어요. 새로 열어 주세요' };
  let R0 = null, rs = 0, wk = false, weekId = null, naming = false, bye = false;
  const rTabs = NODES.map((_, i) => { const b = h('button', 'pick', String(i + 1)); b.type = 'button'; b.addEventListener('click', () => { wk = false; rs = i; sound('select', { i }); paintRank(); }); return b; }), wTab = h('button', 'pick', '주간'); wTab.type = 'button'; wTab.addEventListener('click', () => { wk = true; sound('select', { i: 5 }); paintRank(); });
  const rGo = button('이번 주 코스 달리기', 'main', () => { closeModal(); emit('week'); }), rTabRow = h('div', 'row five', ...rTabs, wTab);
  const rName = h('b', 'rstage'), rList = h('ol', 'rlist'), rMsg = h('p', 'told'), rIn = h('input', 'say1'), rForm = h('div', 'rform'), rMe = h('div', 'rform'); rMsg.setAttribute('role', 'status');
  rIn.maxLength = 8; rIn.placeholder = '별명 (8자까지)'; rIn.setAttribute('aria-label', '랭킹 별명'); rIn.autocomplete = 'off'; rIn.enterKeyHint = 'done';
  const rJoin = button('참가하기', 'main', async () => {
    const name = cleanName(rIn.value); if (!name) { text(rMsg, ERR.name); return; }
    rJoin.disabled = true; text(rMsg, '등록하는 중…'); emit('join', { name, done: (r) => { rJoin.disabled = false; if (r.error) { text(rMsg, ERR[r.error] || '잠시 뒤 다시 해 주세요'); return; } naming = false; loadRank(); } });
  });
  rIn.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); rJoin.click(); } });
  const rWho = h('b'), rBye = button('나가기', 'sub', () => { if (!bye) { bye = true; text(rBye, '정말요?'); text(rMsg, '서버에서 내 별명과 기록을 지워요'); return; } emit('leave', { done: (r) => { if (r.error) text(rMsg, ERR[r.error] || '잠시 뒤 다시 해 주세요'); else { naming = false; loadRank(); } } }); });
  rForm.append(rIn, rJoin); rMe.append(rWho, button('별명 바꾸기', 'sub', () => { naming = true; rIn.value = R0?.me?.name || ''; paintRank(); }), rBye);
  const rankBox = sheet('ranking', '랭킹', h('div', 'mbody', rTabRow, rName, rList), h('div', 'mfoot', rGo, rMsg, rForm, rMe, button('닫기', 'sub', () => closeModal())));
  const row = (n, sw, name, time, key, me) => { const b = h('button', 'btn sub duel', '대결'); b.type = 'button'; b.setAttribute('aria-label', `${name} 고스트와 대결`); b.disabled = !wk && !stages[rs]?.unlocked; b.addEventListener('click', () => { sound('tap'); text(rMsg, '고스트를 부르는 중…'); emit('duel', { stage: wk ? R0.week : stages[rs].def.id, id: key, done: (e) => { if (e) text(rMsg, ERR[e] || '잠시 뒤 다시 해 주세요'); else closeModal(); } }); }); const s = h('span', 'rsw'); s.style.background = css(bikeOf(sw).look.main); return h('li', me ? 'me' : '', h('b', 'rn', n), s, h('span', 'rname', name), h('b', 'rtime', time), b); };
  function paintRank() {
    const d = R0, q = stages[rs]; if (!d || (!wk && !q)) return; const id = wk ? d.week : q.def.id, own = d.mine[id], list = d.stages?.[id], my = d.me?.id; rTabRow.hidden = !stages.length; rGo.hidden = !wk; cls(rankBox, 'wk', wk); cls(wTab, 'on', wk); wTab.setAttribute('aria-pressed', wk);
    rTabs.forEach((b, i) => { const on = !wk && i === rs; cls(b, 'on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${i + 1} ${stages[i]?.def.name || ''}`); }); text(rName, wk ? `${weekStage(id).name} · ${weekLeft(id, Date.now())}` : q.def.name);
    const items = []; if (own && !(list || []).some((r) => r.id === my && r.steps <= own.steps)) items.push(row('나', own.bike, d.me?.name || '내 기록 (별명 없음)', clock2(own.steps), 'mine', true)); // 서버에 아직 없거나 더 빠른 내 기록
    (list || []).forEach((r, i) => items.push(row(String(i + 1), r.bike, r.name, clock2(r.steps), r.id, r.id === my)));
    if (wk) items.unshift(h('li', 'none why', '모두 강화 없는 첫바람으로 달려요. 월요일마다 코스가 바뀌어요', d.last ? h('b', '', `지난주 1위 ${d.last.name} ${clock2(d.last.steps)}`) : null));
    if (items.length === (wk ? 1 : 0)) items.push(h('li', 'none', !d.online || list ? '아직 기록이 없어요. 이어하기 없이 완주하면 올라가요!' : d.error ? '' : '불러오는 중…'));
    rList.replaceChildren(...items);
    rForm.hidden = !d.online || (!!d.me && !naming); rMe.hidden = !d.online || !d.me || naming; text(rJoin, d.me ? '바꾸기' : '참가하기'); text(rWho, d.me?.name || ''); bye = false; text(rBye, '나가기');
    text(rMsg, !d.online ? '친구 랭킹은 곧 열려요! 내 고스트와는 지금도 달릴 수 있어요' : d.error ? ERR[d.error] || '랭킹을 불러오지 못했어요' : !d.me || naming ? '별명과 주행 기록만 서버에 저장돼요' : '');
  }
  const loadRank = () => emit('board', (d) => { R0 = d; if (modal === rankBox) paintRank(); });
  function openRank(week) { naming = false; wk = week ?? (screen !== 'map' && !!weekId); const i = stages.findIndex((q) => q.def.id === (screen === 'map' ? stages[sel]?.def.id : def?.id)); rs = i < NODES.length ? Math.max(0, i) : 0; openModal(rankBox); loadRank(); }

  // 홈 화면에 추가: 함수면 그 함수를 부르고, 'ios'면 그림으로 안내한다
  let install = null;
  const step3 = (n, name, ...t) => h('li', '', h('b', 'stepn', n), name ? icon(name) : null, h('span', '', ...t));
  // 퍼펙트 착지 배우기. 이 미션이 있는 스테이지로 처음 떠날 때 한 번 저절로 열린다
  const landArt = h('div', 'landart'); landArt.innerHTML = LANDING; let afterTeach = null;
  const teachGo = button('알겠어요!', 'main', () => { const f = afterTeach; afterTeach = null; closeModal(); f?.(); }), way = (n, ...t) => h('li', '', h('b', 'no', n), h('span', '', ...t));
  const teachBox = sheet('teach', '퍼펙트 착지', h('div', 'mbody', landArt,
    h('ol', 'ways', way('1', '언덕 ', h('b', '', '꼭대기를 넘을 때까지'), ' 기다려요'), way('2', '내려가기 시작하면 ', h('b', '', '짧게 톡!'), ' 길게 누르면 높이 떠서 놓쳐요'), way('3', '내리막에 사뿐히 앉으면 퍼펙트!')),
    h('p', 'note', '속도가 확 붙고 부스터도 차요. 부스터를 쓰는 동안에는 길게 뛰어도 잘 돼요.')), h('div', 'mfoot', teachGo));
  const openTeach = (f) => { afterTeach = typeof f === 'function' ? f : null; openModal(teachBox); teachGo.focus({ preventScroll: true }); };
  const goNext = () => teachFirst(def?.id === 'c1', () => emit('next')); // 2스테이지 미션이 퍼펙트 착지다
  function teachFirst(need, f) { let seen = perfects >= ENOUGH; try { seen ||= !!localStorage.getItem(PKEY + '-guide'); localStorage.setItem(PKEY + '-guide', need || seen ? '1' : ''); } catch { seen = true; } if (need && !seen) openTeach(f); else f(); }
  const iosBox = sheet('ios', '홈 화면에 추가', h('div', 'mbody', h('ol', 'steps', step3('1', 'share', '공유 버튼을 눌러요 (안 보이면 … 안에 있어요)'), step3('2', 'plus', '목록에서 "홈 화면에 추가"를 골라요'), step3('3', 'check', '오른쪽 위 "추가"를 누르면 끝!'))),
    h('div', 'mfoot', button('알겠어요', 'main', () => closeModal())));
  const installBtn = button('홈 화면에 추가', 'sub', async () => { if (install === 'ios') openModal(iosBox); else try { await install?.(); } catch { /* 설치 창을 띄울 수 없음 */ } });
  installBtn.hidden = true;
  const setInstall = (v) => { install = v || null; installBtn.hidden = !install; };

  // 대화
  const face = h('img', 'face'); face.alt = ''; face.draggable = false;
  const sayName = h('b', 'sayname'), sayCount = h('span', 'count'), say = h('p', 'say');
  const sayBox = h('div', 'saybox', sayName, say, icon('next', 'more'), sayCount);
  let story = null, sayRaf = 0;
  function openStory(d) {
    const me = story = { lines: d.lines || [], cast: d.cast || cast, portraits: d.portraits || {}, i: -1, n: 0, who: null, parts: [] };
    if (me.lines.length) nextLine(); else setTimeout(() => { if (story === me) endStory(); });
  }
  function nextLine() {
    const q = story.lines[++story.i]; if (!q) { endStory(); return; }
    const p = story.portraits[q.who], src = p && (p[q.mood] || p.normal), left = q.who === 'bokdong', came = story.who !== q.who;
    text(sayName, story.cast[q.who]?.name || q.who); text(sayCount, `${story.i + 1}/${story.lines.length}`);
    screens.story.dataset.side = left ? 'l' : 'r';
    face.hidden = !src; if (src && face._src !== src) face.src = face._src = src;
    if (src) face.animate(reduced.matches ? [{ opacity: 0 }, { opacity: 1 }] : came
      ? [{ opacity: 0, transform: `translate(${left ? -14 : 14}%, 6%) scale(.94)` }, { opacity: 1, transform: 'none' }]
      : [{ transform: 'translateY(2.500%)' }, { transform: 'none' }], { duration: came ? 260 : 140, easing: 'cubic-bezier(.2,1.3,.4,1)' });
    // 괄호로 감싼 지문은 옅게. 아직 안 나온 글자도 자리를 차지해 줄이 흔들리지 않는다
    story.parts = q.text.split(/(\([^)]*\))/).filter(Boolean).map((t) => { const on = h('span'), off = h('span', 'rest'); return { t, on, off, el: h('span', t[0] === '(' ? 'aside' : '', on, off) }; });
    say.replaceChildren(...story.parts.map((x) => x.el)); say.setAttribute('aria-label', q.text);
    story.who = q.who; let wait = 0, voice = 0, t0 = 0, deep = false;
    if (q.sfx) sound(q.sfx);
    paintSay(reduced.matches ? q.text.length : 0); cancelAnimationFrame(sayRaf);
    const tick = (t) => {
      if (!story || screen !== 'story') return;
      wait -= t0 ? Math.min(100, t - t0) : 0; t0 = t;
      let n = story.n;
      while (wait <= 0 && n < q.text.length) {
        const ch = q.text[n++]; if (ch === '(') deep = true;
        wait += (/[.,!?~…]/.test(ch) ? 130 : 34) * (PACE[q.who] || 1);
        if (!deep && /[^\s.,!?~…]/.test(ch) && voice++ % 2 === 0) sound('talk', { who: q.who });
        if (ch === ')') deep = false;
      }
      if (n !== story.n) paintSay(n);
      if (n < q.text.length) sayRaf = requestAnimationFrame(tick);
    };
    if (story.n < q.text.length) sayRaf = requestAnimationFrame(tick);
  }
  function paintSay(n) {
    story.n = n; let k = n;
    for (const x of story.parts) { const c = Math.max(0, Math.min(x.t.length, k)); k -= x.t.length; text(x.on, x.t.slice(0, c)); text(x.off, x.t.slice(c)); }
    cls(sayBox, 'full', k >= 0);
  }
  function advance() {
    if (!story || story.i < 0) return;
    const len = story.lines[story.i].text.length;
    if (story.n < len) { cancelAnimationFrame(sayRaf); paintSay(len); } else nextLine();
  }
  function endStory() { if (!story) return; story = null; cancelAnimationFrame(sayRaf); emit('storyDone'); }
  const screens = {
    title: panel('title', '복동 라이드',
      h('div', 'titlebox' + (inapp ? ' two' : ''), h('h1', 'ol', '복동 ', h('span', '', '라이드')), h('p', 'sub', '충주 — 탄금대 가는 길'),
        h('div', 'modes', button('스토리 모드', 'main big', () => emit('start')), button('아이템 배틀', 'sub big2', () => emit('battle')), button('주간 대결', 'sub week', () => openRank(true))), installBtn, controls, inapp)),
    pause: panel('pause', '일시정지', h('div', 'card', h('h2', '', '잠깐 쉬어가기'),
      button('계속 달리기', 'main', resume), h('div', 'pair', restartBtn(), mapBtn(), talkBtn()), h('div', 'pair', soundSet, vibeSet), button('퍼펙트 착지 방법', 'sub how', () => openTeach()))),
    over: panel('over', '게임 오버', h('div', 'card', h('h2', '', '아이고, 넘어졌다!'), overLeft, overPurse.el,
      retryBtn, h('div', 'pair', restartBtn(), mapBtn(), talkBtn()))),
    finish: panel('finish', '완주', h('div', 'card book',
      h('div', 'stampside', h('div', 'stamp', stampName, rankN, h('span', 'st2', '완주 인증')), h('div', 'bigstars', ...finStars)),
      h('div', 'stats', finTitle, h('div', 'fline', finLine),
        h('div', 'scorebox', finScore, finBest, stat('시간', finTime), finDuel, finRank), finTop,
        h('ul', 'goals', ...goals.map((q) => q.el)), finPurse.el,
        nextBtn, h('div', 'pair', button('다시', 'sub', () => emit('restart')), finMap, rankBtn(), button('의견', 'sub', openTalk))))),
    map: panel('map', '여행 지도', h('div', 'maparea', mapFit),
      h('div', 'maphead', mapTitle, h('span', 'total', icon('star', 'star on'), mapStars)), turn,
      h('div', 'stagecard', h('div', 'cardhead', cardNo, cardName, cardRec, champ), h('ul', 'todo', ...cardGoals.map((q, i) => h('li', '', icon('star', 'star on'), q, i === 2 ? howBtn : null))), goBtn, mapPurse.el, h('div', 'pair', rankBtn(), button('백업', 'sub', openBackup), button('의견', 'sub', openTalk)))),
    garage: panel('garage', '자전거 가게', h('div', 'maphead', h('h2', '', '자전거 가게'), h('span', 'total', icon('apple'), gPurse)),
      h('div', 'gcard', h('div', 'tabs', ...tabs.map((t) => t.b)), bikeTab, partTab, h('div', 'gfoot', button('지도로', 'sub', () => emit('map')), gBuy))),
    story: panel('story', '대화', face, sayBox, button('건너뛰기', 'sub skip', () => endStory())),
    loading: panel('loading', '불러오는 중', h('div', 'wheelbox', icon('wheel', 'wheel'), h('p', 'ol', '가는 중…'))),
  };
  screens.story.addEventListener('click', (e) => { if (!e.target.closest('button')) advance(); });
  paintMute();

  root.classList.add('bui');
  root.replaceChildren(hud, cineBox, ...Object.values(screens), soundBtn, talkBox, iosBox, backBox, rankBox, teachBox);
  setTouch(touch);

  // ---------- 짧은 연출 ----------
  let last = null, lastT = 0;        // 지금 보여주는 상태
  let signT = 0, flagT = 0, npcT = 0, npcWait = false, speedT = 0;
  let popRank = 0, popT = 0, popNext = null; // 지금 뜬 글자의 우선순위와 남은 보호 시간, 차례를 기다리는 글자
  const popAnim = [];
  // 높은 순위는 바로 바꿔 띄우고, 낮은 순위는 앞 글자가 읽힌 뒤에 띄운다(오래 밀리면 버린다)
  function popup(msg, sub, tone, rank) {
    if (popT > 0 && rank < popRank) { if (!popNext || rank >= popNext.rank) popNext = { msg, sub, tone, rank, ttl: 1 }; return; }
    popRank = rank; popT = 0.65;
    text(pop, msg); text(popSub, sub || '');
    popBox.dataset.tone = tone;
    popAnim.forEach((a) => a.cancel()); popAnim.length = 0;
    popAnim.push(popBox.animate(reduced.matches
      ? [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
      : [{ opacity: 0, transform: 'translate(-50%,30%) scale(.5) rotate(-4deg)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1.15) rotate(-4deg)', offset: 0.14 }, { opacity: 1, transform: 'translate(-50%,0) scale(1) rotate(-4deg)', offset: 0.24 }, { opacity: 1, transform: 'translate(-50%,-10%) scale(1) rotate(-4deg)', offset: 0.75 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)' }],
    { duration: 950, easing: 'ease-out' }));
  }

  // 첫 코스 안내. 한 번 해 보면 다시 나오지 않는다.
  const learned = new Set();
  // 퍼펙트 착지: 꼭대기를 넘은 내리막에서 짧게 뛰어야 된다. 몇 번 성공할 때까지 때를 알려 주고, 놓치면 이유를 말해 준다
  let hop = null, popRest = -1;
  function jumped(g) { hop = { s: g.s, slope: course.slope(g.s) }; if (hintId === 'pop') { popRest = g.s; setHint(''); } }
  function missed(e, g) {
    const q = hop; hop = null; if (!q || perfects >= ENOUGH || g.boost > 0 || course.obstacles.some((o) => o.s > q.s - 1 && o.s < g.s + 2) || course.gapAt(q.s + 4) || course.gapAt(g.s - 2)) return; // 무언가를 넘으려고 뛴 것은 빼고
    let near = false; for (let d = 4; d <= 28; d += 4) near ||= course.slope(q.s + d) < -0.05;
    if (q.slope < -0.05) popup('아깝다!', e.air < T.perfectMinAir ? '조금 더 내려가서 톡!' : '조금 더 짧게 톡!', 'sky', 1); else if (q.slope > 0.02 && near) popup('조금 빨라요!', '꼭대기를 넘은 뒤에 톡!', 'sky', 1);
  }
  let hintId = '', boostHintT = 0;
  const tried = { jump: false, crouch: false };
  function pressed(a) {
    tried[a] = true;
    if (hintId && HINTS[hintId].act === a) { if (hintId !== 'escape') learned.add(hintId); setHint(''); }
  }
  function setHint(id) {
    const tag = id && id + touch;
    if (hint._id === tag) return;
    hint._id = tag; hintId = id;
    const q = HINTS[id], side = touch && q && q.side !== 'm' ? q.side : '';
    for (const k of ['l', 'r']) setZone(k, side === k && q.tt, q?.hold);
    cls(hint, 'on', id && !side);
    if (!id || side) return;
    hint.dataset.side = q.side;
    hint.replaceChildren(touch || !q.key ? icon(q.ic) : key(q.key), touch ? q.tt : q.t);
  }
  function updateHint(g, dt) {
    let id = '';
    const well = perfects >= ENOUGH, rest = popRest >= 0 && g.s >= popRest && g.s < popRest + 40;
    for (const q of def.hints || []) if (HINTS[q.id] && !learned.has(q.id) && !((q.id === 'crest' || q.id === 'pop') && (well || !g.grounded || rest)) && g.s >= q.s && g.s < q.s + HINTS[q.id].to) id = q.id;
    if (!id && g.dog && g.gauge >= 100 && g.boost <= 0) id = 'escape'; // 추격 중에는 부스터가 답이다
    else if (!id && g.gauge >= 100 && g.boost <= 0 && !learned.has('boost')) {
      boostHintT += dt; id = 'boost';
      if (boostHintT > 6) { learned.add('boost'); id = ''; }
    }
    setHint(id);
    if (!id && touch && def.hints?.[0]?.id === 'jump') { // 첫 스테이지를 시작하면 양쪽 역할부터 보여 준다. 해 본 쪽은 사라진다
      const on = g.t < 4; setZone('l', on && !tried.crouch && HINTS.crouch.tt, true); setZone('r', on && !tried.jump && HINTS.jump.tt, false);
    }
  }

  // 새 판이 시작되면 남은 연출을 지운다. update에는 매번 같은 화면용 사본이 오므로 객체 비교로는 알 수 없다
  function clearShow() {
    hop = null; popRest = -1; signT = flagT = npcT = speedT = popT = lastT = 0; npcWait = false; popNext = null;
    popAnim.forEach((a) => a.cancel()); popAnim.length = 0;
    setCine(false); cls(sign, 'on', false); cls(flag, 'on', false); cls(bubble, 'on', false); setHint(''); setZone('l'); setZone('r');
  }
  function sync(g) { last = g; if (g.t < lastT) clearShow(); lastT = g.t; }

  function setCine(on, e) {
    if (!on && !cine) return;
    cine = on; settle(); cineAt = on ? performance.now() : 0; cls(root, 'cine', on); cls(root, 'cinefull', on && e.full); cineBox.dataset.phase = '';
    if (!on) return;
    cineGrace = e.full ? 300 : 180; // 부스터와 함께 연타한 키가 바로 넘기지 않게
    const line = e.full ? e.line || '' : ''; text(shout, line); cls(shout, 'none', !line); shout.style.setProperty('--n', Math.max(6, line.length));
  }
  function onEvent(e, g) {
    if (e.type === 'cineEnd') { setCine(false); return; }
    if (screen !== 'play' || !course) return;
    sync(g);
    switch (e.type) {
      case 'section': text(signName, e.name); signT = 1.7; if (npcT > 0) { npcWait = true; cls(bubble, 'on', false); } cls(sign, 'on', true); break;
      case 'checkpoint': flagT = signT > 0 ? Math.max(signT, 1.1) : 1.7; cls(flag, 'on', true); break;
      case 'cineStart': setCine(true, e); break;
      case 'npc': { const id = def.npcs[e.i]?.id, line = npcLines[e.i]; if (!line) break; text(npcName, cast[id]?.name || ''); text(npcLine, line); npcT = 2.5; npcWait = true; break; }
      case 'jump': jumped(g); break;
      case 'land': if (!e.perfect) { missed(e, g); break; } hop = null; if (perfects < ENOUGH) { perfects++; try { localStorage.setItem(PKEY, String(perfects)); } catch { /* 저장소 차단 */ } } buzz(18); popup('퍼펙트!', g.combo > 1 ? `${g.combo}연속!` : '', 'gold', 3); break;
      case 'hit': case 'fall': buzz(60); break;
      case 'dogBite': buzz([40, 30, 40]); break;
      case 'near': popup('아슬아슬!', '', 'sky', 1); break;
      case 'dogEscape': popup('따돌렸다!', '', 'leaf', 2); break;
      case 'double': hop = null; learned.add('double'); break;
      case 'boost': learned.add('boost'); buzz([25, 25, 70]); break;
    }
  }

  const pc = (s) => (Math.max(0, Math.min(1, s / END)) * 100).toFixed(1);
  function update(g, dt = 0) {
    if (!g || !course) return;
    sync(g);
    if (cine && g.cine !== undefined) { const p = g.cine < 0.42 ? '1' : g.cine < 0.68 ? '2' : '3'; if (cineBox.dataset.phase !== p) cineBox.dataset.phase = p; }
    if (heartsBox._n !== g.hearts) {
      heartsBox._n = g.hearts; hearts.forEach((e, i) => cls(e, 'lost', i >= g.hearts));
      heartsBox.setAttribute('aria-label', `하트 ${Math.max(0, g.hearts)}개`);
    }
    text(appleN, g.apples);
    speedT -= dt; if (speedT <= 0) { speedT = 0.1; text(speedN, Math.round(g.v * 3.6)); }
    const p = pc(g.s);
    if (bar._p !== p) {
      bar._p = p; style(barDone, 'clip-path', `inset(-4px ${(100 - p).toFixed(1)}% 0 -4px)`);
      style(meDot, 'left', p + '%'); style(meDot, 'top', (yOf(course.base(Math.min(END, g.s))) / 40 * 100).toFixed(0) + '%');
    }
    if (duel && (gapWait -= dt) <= 0) {
      gapWait = 0.12; const at = duel.at[Math.max(0, Math.floor(g.s))], d = Number.isFinite(at) ? g.t - at : 0; text(gapT, (d > 0.05 ? '+' : d < -0.05 ? '-' : '') + Math.abs(d).toFixed(1) + '초'); cls(gap, 'ahead', d < -0.05); cls(gap, 'behind', d > 0.05);
      let lo = 0, hi = Math.floor(END); while (lo < hi) { const m = (lo + hi + 1) >> 1; if (duel.at[m] <= g.t) lo = m; else hi = m - 1; } style(ghostDot, 'left', pc(lo) + '%'); style(ghostDot, 'top', (yOf(course.base(lo)) / 40 * 100).toFixed(0) + '%');
    }
    cls(dogDot, 'on', g.dog); cls(dogWarn, 'on', g.dog);
    if (g.dog) {
      const d = Math.max(0, Math.round(g.s - g.dog.s));
      style(dogDot, 'left', pc(g.s - 30 - 2.5 * d) + '%'); text(dogM, d + 'm'); cls(dogWarn, 'close', d <= 7);
    }
    const on = g.boost > 0, ready = !on && g.gauge >= 100;
    style(rfill, 'stroke-dashoffset', (LEN * (1 - (on ? g.boost / T.boostTime : g.gauge / 100))).toFixed(0));
    cls(boost, 'active', on); cls(boost, 'ready', ready);
    if (screen !== 'play' || cine) return; // 멈춘 동안에는 연출 시간도 멈춘다
    if (signT > 0 && (signT -= dt) <= 0) cls(sign, 'on', false);
    if (flagT > 0 && (flagT -= dt) <= 0) cls(flag, 'on', false);
    // 말풍선은 구간 표지판과 같은 자리라서 표지판이 내려간 뒤에 띄운다
    if (npcWait) { if (signT <= 0 && flagT <= 0) { npcWait = false; cls(bubble, 'on', true); } }
    else if (npcT > 0 && (npcT -= dt) <= 0) cls(bubble, 'on', false);
    if (popT > 0) popT -= dt;
    if (popNext && (popNext.ttl -= dt) <= 0) popNext = null;
    if (popNext && popT <= 0) { const q = popNext; popNext = null; popup(q.msg, q.sub, q.tone, q.rank); }
    updateHint(g, dt);
  }

  // ---------- 화면 전환 ----------
  const clock = (t) => { const c = Math.max(0, Math.round(t * 10)); return `${Math.floor(c / 600)}:${String(Math.floor(c % 600 / 10)).padStart(2, '0')}.${c % 10}`; };
  let starTimers = [];
  function openFinish(d) {
    const name = def?.name || '', stars = d.stars ?? 1; lastEnd = { id: def?.id, stars, time: d.time ?? 0 };
    text(stampName, name.length > 7 ? name.split(' ').pop() : name); text(rankN, d.rank ?? 'C');
    text(finTitle, d.weekly ? '주간 대결 완주!' : `${name} 완주!`); text(finLine, RANK_LINE[d.rank] || RANK_LINE.C);
    text(finScore, (d.score ?? 0).toLocaleString('ko-KR') + '점');
    text(finBest, d.isBest ? '최고 기록!' : `최고 ${(d.best ?? d.score ?? 0).toLocaleString('ko-KR')}점`); cls(finBest, 'new', d.isBest);
    text(finTime, d.steps ? clock2(d.steps) : clock(d.time ?? 0)); finDuel.hidden = !d.duel && !(d.better === null && d.ranked);
    if (d.duel) { const q = d.duel, t = (Math.abs(q.diff) / 120).toFixed(2); text(finDuel, q.diff < 0 ? `${q.name} 이김! ${t}초 빨라요` : q.diff > 0 ? `${q.name}보다 ${t}초 늦었어요` : `${q.name}, 똑같아요!`); cls(finDuel, 'new', q.diff < 0); if (q.diff < 0) sound('buy'); }
    else if (d.better === null) { text(finDuel, '이어 달린 판은 랭킹에 안 올라가요'); cls(finDuel, 'new', false); }
    const pct = d.pct ?? 0;
    [[true, '완주하기'], [pct >= 0.8, `사과 80% (${Math.floor(pct * 100 + 1e-6)}%)`], [!!d.mission, d.missionText || def?.mission?.text || '']]
      .forEach(([ok, t], i) => { text(goals[i].t, t); cls(goals[i].el, 'ok', ok); });
    finPurse.set(`+${won(d.pay)}`, d.bonus ? `보너스 ${won(d.bonus)} 포함` : `모두 ${won(d.purse)}`);
    nextBtn.hidden = !d.hasNext; finMap.className = d.hasNext ? 'btn sub' : 'btn main';
    finStars.forEach((e, i) => { cls(e, 'on', false); if (i < stars) starTimers.push(setTimeout(() => { cls(e, 'on', true); sound('star', { i }); }, 650 + i * 330)); });
  }
  function show(name, d = {}) {
    const from = screen, keep = resuming || (name === 'pause' && from === 'play'); // 일시정지했다가 이어 달릴 때만 누르고 있던 키를 이어 준다
    if (name !== 'pause' && !(name === 'play' && from === 'pause')) clearShow();
    starTimers.forEach(clearTimeout); starTimers = [];
    if (name !== 'story') { story = null; cancelAnimationFrame(sayRaf); }
    closeModal(); screen = name; shownAt = performance.now(); root.dataset.screen = name;
    if (!keep) { for (const q of keysDown.values()) q.ok = false; pointers.clear(); }
    settle();
    if (name === 'over' && last) {
      text(overLeft, `결승선까지 ${Math.max(0, Math.round(END - last.s)).toLocaleString('ko-KR')}m 남았어요`);
      text(retryFrom, last.cp > 0 ? '마지막 체크포인트부터' : '출발점부터');
    }
    if (name === 'over') overPurse.set(`+${won(d.pay)}`, `모두 ${won(d.purse)}`);
    if (name === 'garage') { tab = 'bike'; fresh = true; }
    if (name === 'finish') openFinish(d);
    if (name === 'map') openMap(d);
    for (const k in screens) screens[k].hidden = k !== name;
    if (screens[name]) screens[name].focus({ preventScroll: true });
    else if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
    if (name === 'story') openStory(d);
  }

  return { input, update, onEvent, show, on, setCourse, setInfo, setInstall, setRank, setTop: () => loadTop(finTop, () => weekId || def?.id), setWeek(id) { weekId = id; }, setGhost, setGarage(d) { if (!G || fresh || d.bike !== G.bike) look = d.bike; fresh = false; setGarage(d); }, get trying() { return look; } };
}
