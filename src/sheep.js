// 움직이는 양의 규칙. sim.js(부딪힘)와 world.js(그림)가 함께 쓴다. 깨어난 뒤 지난 시간(age)만으로 자리가 정해진다.
import { CART, TIDE } from './config.js';
// lat: 길 가운데에서 옆으로(m, 음수가 왼쪽), up: 노면에서 발까지 높이
export const HOLD = 5.2, TOP = 1.05; // 양이 기다리는 자리, 짚더미 높이
export function wakes(o, g) { const d = o.s - g.s; if (o.roll) return d < CART.wake; return o.type === 'leap' ? d < Math.max(g.v, 7) * 0.62 : d < (o.type === 'flock' ? 34 : 30); }
export const COUNT = { sheep: 1, flock: 3, leap: 1 };
export function sheepAt(type, k, age, out) { // age < 0: 아직 기다리는 중
  const a = Math.max(0, age); out.up = 0; out.go = age >= 0;
  if (type === 'sheep') { out.lat = Math.min(0, -HOLD + 4 * a); out.go = out.go && out.lat < 0; }
  else if (type === 'flock') out.lat = Math.min(9, -3.4 - k * 1.9 + 2.6 * a);
  else { const u = Math.min(1, a / 1.1); out.lat = -3.7 + 7.4 * u; out.up = TOP * (1 - u) + 6.2 * u * (1 - u); out.go = u > 0 && u < 1; if (u >= 1) out.lat += Math.min(3, (a - 1.1) * 2.5); }
  return out;
}
const q = { lat: 0, up: 0, go: false };
export function blocks(type, age) { if (age < 0) return false; for (let k = 0; k < COUNT[type]; k++) if (Math.abs(sheepAt(type, k, age, q).lat) < 1.15) return true; return false; }
// 파도(c10): 출발한 뒤 지난 시간만으로 정해진다
export const tideAt = (t) => t % TIDE.every;
export const covered = (t) => { const u = tideAt(t); return u >= TIDE.on && u < TIDE.off; };
// 손수레(c9): 다가가면 종을 울리며 앞으로 구르고, 한참 가면 길가로 비켜선다. 서 있을 때도 길을 막는다
export const rollAt = (age) => CART.v * Math.min(Math.max(0, age), CART.life + CART.aside * 0.5);
export const asideAt = (age) => { const u = Math.min(1, Math.max(0, (age - CART.life) / CART.aside)); return -3.5 * u * u * (3 - 2 * u); };
export const inWay = (age) => asideAt(age) > -1.15;
