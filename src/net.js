// 온라인 방: 서버와 게임이 함께 쓰는 약속
import { B } from './config.js';
import { TRACKS } from './tracks.js';
export const WHO = ['bokdong', 'hm', 'rk', 'mc', 'ky', 'gu', 'tk', 'ly', 'at'], SEATS = 8, CODE = /^\d{5}$/, PID = /^[\w-]{16,40}$/;
// 규칙 숫자가 서버와 다르면(옛 화면을 켜 둔 친구) 새로고침을 권한다. 숫자가 아닌 규칙을 바꿨을 때는 앞의 번호를 올린다
export const SIGN = '1-' + [...JSON.stringify([B, TRACKS])].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7).toString(36);
