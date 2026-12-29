// 온라인 방: 서버와 게임이 함께 쓰는 약속
import { B } from './config.js';
import { TRACKS } from './tracks.js';
// 주연 아홉에 숨은 선수 하나(HIDDEN). 숨은 선수는 비밀 신호로만 고를 수 있고 컴퓨터는 쓰지 않는다
export const FACES = ['bokdong', 'rk', 'hm', 'js', 'mc', 'md', 'br', 'km', 'ky'], HIDDEN = 'dk', WHO = [...FACES, HIDDEN], SEATS = 8, CODE = /^\d{5}$/, PID = /^[\w-]{16,40}$/;
// 규칙 숫자가 서버와 다르면(옛 화면을 켜 둔 친구) 새로고침을 권한다. 숫자가 아닌 규칙을 바꿨을 때는 앞의 번호를 올린다
export const SIGN = '2-' + [...JSON.stringify([B, TRACKS, WHO])].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7).toString(36);
