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
  perfectAngle: 0.62,   // 진행각과 노면각 차이(rad)가 이보다 작고
  perfectSlope: -0.12,  // 노면이 이만큼 내리막이면 퍼펙트 착지
  perfectMinAir: 0.45,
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
export const OBSTACLES = { // w: 길이, y0~y1: 충돌 높이(노면 기준)
  rock:    { w: 1.0, y0: 0,    y1: 0.75 },
  hay:     { w: 1.6, y0: 0,    y1: 1.25 },
  jars:    { w: 1.8, y0: 0,    y1: 1.0 },   // 장독대
  tractor: { w: 2.8, y0: 0,    y1: 1.65 },   // 경운기
  branch:  { w: 0.8, y0: 1.45,  y1: 3.4 },   // 낮은 가지: 웅크려 통과
  banner:  { w: 0.5, y0: 1.45,  y1: 3.6 },   // 마을 현수막: 웅크려 통과
  puddle:  { w: 3.0, y0: 0,    y1: 0.05, soft: true },
};
