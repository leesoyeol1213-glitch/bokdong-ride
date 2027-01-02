// 손맛 수치는 전부 여기. 다른 파일에 숫자를 숨기지 말 것. 단위: 미터, 초.
export const DT = 1 / 120;
export const SERVER = 'https://bokdong-ride.bokdong-ride.workers.dev'; // 랭킹 서버 주소. 비어 있으면 내 기록과 내 고스트만 쓴다
export const T = {
  gravity: 34,
  baseSpeed: 14,        // 평지 순항 속도
  minSpeed: 7,
  maxSpeed: 34,
  accel: 1.1,           // 목표 속도로 붙는 빠르기(1/초)
  slopeGain: 17,        // 경사 1.0당 목표 속도 변화
  tuckGain: 16,         // 내리막에서 웅크릴 때 추가분(경사 1.0당)
  tuckFlatPenalty: 2,   // 평지/오르막에서 웅크리면 손해
  jumpV: 13.2,
  doubleV: 11.6,
  jumpCut: 0.5,         // 버튼을 일찍 떼면 상승 속도에 곱함
  coyote: 0.1,
  buffer: 0.13,
  diveGravity: 2.1,     // 공중에서 웅크리면 중력 배수
  perfectAngle: 0.9,   // 진행각과 노면각 차이(rad)가 이보다 작고
  perfectSlope: -0.06,  // 노면이 이만큼 내리막이면 퍼펙트 착지
  perfectMinAir: 0.4,    // 내리막에 앉기만 하면 길게 뛰든 2단이든 된다(shots/wide.mjs로 잰 값)
  perfectSpeed: 3.5,
  boostTime: 3.6,
  boostSpeed: 11,
  gaugeApple: 3,
  gaugePerfect: 16,
  gaugeNear: 8,
  gaugeSmash: 0,
  hitSpeed: 0.5,
  invuln: 1.6,
  hearts: 3,
  standH: 1.95,
  crouchH: 1.2,
  bodyHalf: 0.55,
  dogBase: 14.6,
};
export const STRICT = { perfectAngle: 0.62, perfectSlope: -0.12, perfectMinAir: 0.45 }; // 규칙 1, 2의 퍼펙트 범위. 그때 기록을 되살릴 때만 쓴다
export const OBSTACLES = { // w: 길이, y0~y1: 충돌 높이(노면 기준)
  rock:    { w: 1.0, y0: 0,    y1: 0.75 },
  hay:     { w: 1.6, y0: 0,    y1: 1.25 },
  jars:    { w: 1.8, y0: 0,    y1: 1.0 },   // 장독대
  tractor: { w: 2.8, y0: 0,    y1: 1.65 },   // 경운기
  branch:  { w: 0.8, y0: 1.45,  y1: 3.4 },   // 낮은 가지: 웅크려 통과
  banner:  { w: 0.5, y0: 1.45,  y1: 3.6 },   // 마을 현수막: 웅크려 통과
  puddle:  { w: 3.0, y0: 0,    y1: 0.05, soft: true },
  sheep:   { w: 1.2, y0: 0,    y1: 1.0, move: true },   // 길로 걸어 나와 가운데 서는 양
  flock:   { w: 1.2, y0: 0,    y1: 1.0, move: true },   // 줄지어 건너가는 양 세 마리
  leap:    { w: 1.0, y0: 1.45, y1: 2.9, move: true },   // 짚더미에서 길을 뛰어넘는 양: 웅크려 밑으로 통과
  spin:    { w: 0.5, y0: 1.45, y1: 3.2 },   // 바람개비 줄: 웅크려 통과
  wave:    { w: 2.4, y0: 0,    y1: 0.75, move: true, tide: true },   // 박자에 맞춰 길을 덮는 파도. 빠져 있을 때는 그냥 지난다
  ripple:  { w: 2.6, y0: 0,    y1: 0.3, soft: true, tide: true },   // 처음 만나는 연습용 잔물결: 젖기만 한다
  cart:    { w: 1.1, y0: 0,    y1: 0.75, move: true, roll: true },   // 앞에서 같은 쪽으로 굴러가는 손수레
};
export const WIND = { push: 4.5, ride: 2.4 }; // 바람(c7): 공중에서 앞뒤로 미는 빠르기(m/s), 한 번 뛰어 이만큼(m) 더 밀리면 '바람 탔다'
export const CART = { v: 4.5, wake: 18, life: 5, aside: 0.7, meet: 8.5 }; // 손수레(c9): 구르는 빠르기, 출발하는 거리, 길 가운데로 구르는 시간, 비키는 시간, 보통 만나는 자리(m)
export const TIDE = { every: 3.2, on: 0.9, off: 2.3, hear: 55 }; // 파도(c10): 한 박자의 길이(초), 그 안에서 길을 덮는 때와 빠지는 때, 소리가 들리는 거리(m). 모든 파도가 같은 박자로 움직인다
export const LAMP = { reach: 1.1, low: 2.85, high: 4.6 }; // 등(c8): 앞뒤로 닿는 거리(m), 길에서 등 아래와 위까지의 높이. 머리가 닿으면 켜진다

// ── 배틀 모드. 물리와 아이템 수치
export const B = {
  lanes: 5, laneW: 1.25, laneRate: 8,   // 줄 수, 줄 사이, 옆으로 옮기는 빠르기
  cruise: 19.8, accel: 1.9, slope: 9, gravity: 34, jumpV: 11.2, buffer: 0.13,
  boostV: 30.5, boostT: 1.7, slowK: 0.62, slowT: 3.2, slipV: 2.3, slipNear: 1.8, slipFar: 9, slipT: 0.5,
  stunT: 0.95, stunV: 4.5, safeT: 1.9, shieldT: 3,
  boxEvery: 118, boxBack: 0.7, boxX: 0.85, rollT: 0.9, dropBack: 1.9, // 상자 줄 간격, 다시 생기는 시간, 옆으로 닿는 거리(줄 사이의 반 0.625보다 커서 줄을 옮기며 지나면 둘 다 먹기도 한다), 아이템이 정해지는 시간, 장독과 현수막을 내려놓는 뒤쪽 거리(바로 뒤에 붙은 사람도 맞는다)
  dogV: 8.5, dogX: 5, dogT: 4.5, dogR: 9, dogBites: 1, fishV: 13, fishX: 2.4, fishT: 5, fishH: 0.75, // 누룽지: 따라잡는 빠르기, 옆으로, 뛰는 시간, 냄새 맡는 거리, 무는 횟수 / 고등어: 앞사람보다 빠른 정도, 옆으로 휘는 정도, 나는 시간, 뛰어넘는 높이
  jarLife: 45, bannerLife: 15, bannerH: 3, waveT: 1.05, waveR: 17,
  shoveSlow: 0.84, slamSlow: 0.66, shoveGain: 1.4, shoveRest: 0.7, kick: 6.5, reach: 1.9, // 몸싸움: 밀린 쪽이 느려지는 정도, 길가에 몰렸을 때, 민 쪽이 얻는 속도, 다시 밀리기까지, 튕기는 세기, 닿는 앞뒤 거리
  catchUp: 0.07, countdown: 3,
};
