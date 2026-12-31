// 둥근 장난감(클레이) 같은 모델을 만드는 도구: 매끈한 도형 Builder, 부드러운 재질, 휘어지는 팔다리.
// 모든 모델은 코드로 만들고 색은 꼭짓점에 칠한다(색의 네 번째 값 = 바람에 흔들리는 정도).

const colorCache = new Map();
const toLin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
export function rgb(hex) { // 0xrrggbb → 선형 [r,g,b]
  if (typeof hex !== 'number') return hex;
  let c = colorCache.get(hex);
  if (!c) { c = [toLin((hex >> 16 & 255) / 255), toLin((hex >> 8 & 255) / 255), toLin((hex & 255) / 255)]; colorCache.set(hex, c); }
  return c;
}
export const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export function rng(seed) { // 항상 같은 풍경이 나오게 하는 난수
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

const icoCache = [];
function ico(detail) {
  if (icoCache[detail]) return icoCache[detail];
  const p = (1 + Math.sqrt(5)) / 2, L = Math.hypot(1, p);
  const v = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]].map((q) => q.map((x) => x / L));
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < detail; k++) {
    const mid = new Map(), nf = [];
    const m = (a, b) => { const key = a < b ? a * 9999 + b : b * 9999 + a; if (!mid.has(key)) { const q = [0, 1, 2].map((i) => v[a][i] + v[b][i]), l = Math.hypot(...q); v.push(q.map((x) => x / l)); mid.set(key, v.length - 1); } return mid.get(key); };
    for (const [a, b, c] of f) { const x = m(a, b), y = m(b, c), z = m(c, a); nf.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); }
    f = nf;
  }
  return icoCache[detail] = { v, f: f.flat() };
}

export class Builder {
  constructor(seed = 1) {
    this.pos = new Float32Array(3072); this.nor = new Float32Array(3072); this.col = new Float32Array(4096); this.idx = new Uint32Array(4096);
    this.n = 0; this.ni = 0; this.r = rng(seed); this.w = 0; this.soft = 1; /* 1보다 작으면 어두운 색을 맑게 올리고 울퉁불퉁함을 없앤다 */ this.q = 1; // q: 세밀함(1 원래, 0.8 휴대폰의 길가 사람, 0.6 휴대폰 가까이, 0.3 휴대폰 멀리)
    this.M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.stack = [];
  }
  // 위치, 회전(Y→Z→X 순), 크기를 적용한 채로 fn을 실행
  in(x, y, z, fn, { ry = 0, rz = 0, rx = 0, s = 1 } = {}) {
    const M = this.M, cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), cx = Math.cos(rx), sx = Math.sin(rx);
    const R = [
      cy * cz * s, (-cy * sz * cx + sy * sx) * s, (cy * sz * sx + sy * cx) * s, x,
      sz * s, cz * cx * s, -cz * sx * s, y,
      -sy * cz * s, (sy * sz * cx + cy * sx) * s, (-sy * sz * sx + cy * cx) * s, z,
    ], N = new Array(12);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) N[i * 4 + j] = M[i * 4] * R[j] + M[i * 4 + 1] * R[4 + j] + M[i * 4 + 2] * R[8 + j] + (j === 3 ? M[i * 4 + 3] : 0);
    this.stack.push(M); this.M = N; fn(this); this.M = this.stack.pop();
    return this;
  }
  v(x, y, z, nx, ny, nz, c, w = this.w) { // 꼭짓점 하나 → 번호
    let i = this.n * 3;
    if (i + 3 > this.pos.length) for (const k of ['pos', 'nor', 'col']) { const a = new Float32Array(this[k].length * 2); a.set(this[k]); this[k] = a; }
    const M = this.M, P = this.pos, N = this.nor, C = this.col;
    P[i] = M[0] * x + M[1] * y + M[2] * z + M[3]; P[i + 1] = M[4] * x + M[5] * y + M[6] * z + M[7]; P[i + 2] = M[8] * x + M[9] * y + M[10] * z + M[11];
    const a = M[0] * nx + M[1] * ny + M[2] * nz, b = M[4] * nx + M[5] * ny + M[6] * nz, d = M[8] * nx + M[9] * ny + M[10] * nz, l = Math.sqrt(a * a + b * b + d * d) || 1;
    N[i] = a / l; N[i + 1] = b / l; N[i + 2] = d / l;
    i = this.n * 4; if (this.soft < 1) for (let k = 0; k < 3; k++) { const g = 1 - (1 - Math.sqrt(Math.max(0, c[k]))) * this.soft; C[i + k] = g * g; } else { C[i] = c[0]; C[i + 1] = c[1]; C[i + 2] = c[2]; } C[i + 3] = w;
    return this.n++;
  }
  f(a, b, c) {
    if (this.ni + 3 > this.idx.length) { const q = new Uint32Array(this.idx.length * 2); q.set(this.idx); this.idx = q; }
    this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c;
  }
  // 매끈한 덩어리. 위는 밝고 아래는 어둡게. cn/ck: 무리의 중심 쪽 법선을 섞어 여러 덩어리가 하나로 보이게 한다
  sph(x, y, z, rx, ry, rz, light, dark = light, { d = 2, w = this.w, cn, ck = 0.4, lump = 0, seed = 0, cy0, cy1, hide } = {}) { // hide: 다른 공 [x,y,z,r] 속에 완전히 파묻힌 면은 만들지 않는다
    if (this.soft < 1) { lump = 0; if (d === 2 && this.q === 1 && Math.max(rx, ry, rz) > 0.7) d = 3; }
    if (this.q < 1) d = this.q > 0.7 ? Math.min(d, Math.max(rx, ry, rz) > 0.045 ? 2 : 1) : this.q > 0.5 ? (d > 1 ? d - 1 : Math.max(rx, ry) < 0.15 ? 0 : d) : d > 2 ? 2 : Math.max(0, d - 1);
    const g = ico(d), L = rgb(light), D = rgb(dark), o = this.n, c = [0, 0, 0];
    for (const q of g.v) {
      let k = 1; if (lump) k += lump * (noise(q[0] * 1.6 + seed, q[1] * 1.6 + q[2] * 1.1 + seed * 3) - 0.5) * 2;
      const px = x + q[0] * rx * k, py = y + q[1] * ry * k, pz = z + q[2] * rz * k;
      let nx = q[0] / rx, ny = q[1] / ry, nz = q[2] / rz; const l = Math.sqrt(nx * nx + ny * ny + nz * nz); nx /= l; ny /= l; nz /= l;
      let t = ny * 0.5 + 0.5; if (cy1 !== undefined) t = t * 0.5 + 0.5 * clamp((py - cy0) / (cy1 - cy0));
      if (cn) { const ax = px - cn[0], ay = py - cn[1], az = pz - cn[2], al = Math.sqrt(ax * ax + ay * ay + az * az) || 1; nx = lerp(nx, ax / al, ck); ny = lerp(ny, ay / al, ck); nz = lerp(nz, az / al, ck); }
      t = t * t * (3 - 2 * t); c[0] = D[0] + (L[0] - D[0]) * t; c[1] = D[1] + (L[1] - D[1]) * t; c[2] = D[2] + (L[2] - D[2]) * t;
      this.v(px, py, pz, nx, ny, nz, c, w);
    }
    if (lump) this.smooth(o, g.f);
    const K = 1 - lump - 0.04, inside = (h, i) => { const q = g.v[i], a = (x + q[0] * rx * (1 + lump) - h[0]) / (h[3] * K), e = (y + q[1] * ry * (1 + lump) - h[1]) / (h[3] * 0.92 * K), f = (z + q[2] * rz * (1 + lump) - h[2]) / (h[3] * K); return a * a + e * e + f * f < 1; };
    for (let i = 0; i < g.f.length; i += 3) { const A = g.f[i], B = g.f[i + 1], C = g.f[i + 2]; if (hide && hide.some((h) => (h[0] !== x || h[1] !== y || h[2] !== z) && inside(h, A) && inside(h, B) && inside(h, C))) continue; this.f(o + A, o + B, o + C); }
  }
  addFace(a, b, c) { // 면 법선을 세 꼭짓점에 더한다. 넓이가 없으면 false
    const P = this.pos, N = this.nor; a *= 3; b *= 3; c *= 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * x + y * y + z * z < 1e-18) return false;
    N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z; return true;
  }
  smooth(o, f) { this.nor.fill(0, o * 3, this.n * 3); for (let i = 0; i < f.length; i += 3) this.addFace(o + f[i], o + f[i + 1], o + f[i + 2]); this.norm(o); }
  norm(o) { const N = this.nor; for (let i = o * 3; i < this.n * 3; i += 3) { const l = Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]); if (l) { N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } else N[i + 1] = 1; } }
  // 격자 곡면. fn(i, j) → [x, y, z], col(i, j) → 색. wrap: i 방향으로 이어 붙임. flip: 앞뒤 뒤집기
  grid(nu, nv, fn, col, { wrap = false, flip = false, w } = {}) {
    const o = this.n, cf = typeof col === 'function', c0 = cf ? null : rgb(col), W = nu + 1, wf = typeof w === 'function';
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i, j); this.v(p[0], p[1], p[2], 0, 1, 0, cf ? rgb(col(i, j)) : c0, wf ? w(i, j) : w); }
    this.nor.fill(0, o * 3, this.n * 3);
    const tri = (a, b, c) => { if (this.addFace(a, b, c)) this.f(a, b, c); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * W + i, b = a + 1, c = a + W, d = c + 1; if (flip) { tri(a, c, b); tri(b, c, d); } else { tri(a, b, c); tri(b, d, c); } }
    const N = this.nor; if (wrap) for (let j = 0; j <= nv; j++) { const a = (o + j * W) * 3, b = a + nu * 3; for (let k = 0; k < 3; k++) N[a + k] = N[b + k] = N[a + k] + N[b + k]; }
    this.norm(o);
  }
  // 타원체(일부만 만들 수도 있음). v: 0=꼭대기 ~ 1=바닥
  ball(x, y, z, rx, ry, rz, nu, nv, c, v0 = 0, v1 = 1, dark) {
    const o = this.n, L = rgb(c), D = dark === undefined ? L : rgb(dark);
    for (let j = 0; j <= nv; j++) { const t = (v0 + (v1 - v0) * j / nv) * Math.PI, s = Math.sin(t), h = Math.cos(t), k = dark === undefined ? L : mix(D, L, h * 0.5 + 0.5); for (let i = 0; i <= nu; i++) { const a = i / nu * Math.PI * 2, p = Math.cos(a) * s, q = Math.sin(a) * s; this.v(x + p * rx, y + h * ry, z + q * rz, p / rx, h / ry, q / rz, k); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, d = a + nu + 1; this.f(a, a + 1, d + 1); this.f(a, d + 1, d); }
  }
  // 모서리를 둥글린 상자(중심 기준). 위쪽 색 top, 아래쪽 색 c
  rbox(x, y, z, w, h, d, r, c, top = c, k = 1) {
    if (this.q < 0.7 && (this.q < 0.5 || Math.max(w, h, d) < 0.6)) return this.box(x, y, z, w, h, d, c, top); if (this.q < 1) k = 1;
    r = Math.min(r, w / 2, h / 2, d / 2); const H = [w / 2 - r, h / 2 - r, d / 2 - r], m = 2 * k + 2, L = rgb(top), D = rgb(c);
    const E = []; for (let i = 0; i < m; i++) E.push(i <= k ? [-1, -(1 - i / k)] : [1, (i - k - 1) / k]);
    for (const [a, b, n] of [[1, 2, 0], [2, 0, 1], [0, 1, 2]]) for (const sg of [-1, 1]) {
      const o = this.n;
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
        const p = [0, 0, 0], q = [0, 0, 0]; q[a] = E[i][1]; q[b] = E[j][1]; q[n] = sg; const l = Math.hypot(q[0], q[1], q[2]);
        p[a] = E[i][0] * H[a]; p[b] = E[j][0] * H[b]; p[n] = sg * H[n];
        const hh = p[1] + q[1] / l * r; this.v(x + p[0] + q[0] / l * r, y + hh, z + p[2] + q[2] / l * r, q[0], q[1], q[2], c === top ? D : mix(D, L, clamp(hh / h + 0.5)));
      }
      for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const A = o + j * m + i, B = A + 1, C = A + m, F = C + 1; if (sg > 0) { this.f(A, B, F); this.f(A, F, C); } else { this.f(A, F, B); this.f(A, C, F); } }
    }
  }
  box(x, y, z, w, h, d, c, top) { // 12면짜리 단순한 상자
    const H = [w / 2, h / 2, d / 2], L = rgb(top), D = rgb(c);
    for (const [a, b, n] of [[1, 2, 0], [2, 0, 1], [0, 1, 2]]) for (const sg of [-1, 1]) {
      const o = this.n; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0], q = [0, 0, 0]; p[a] = i * H[a]; p[b] = j * H[b]; p[n] = sg * H[n]; q[a] = i * 0.25; q[b] = j * 0.25; q[n] = sg; this.v(x + p[0], y + p[1], z + p[2], q[0], q[1], q[2], p[1] > 0 ? L : D); }
      if (sg > 0) { this.f(o, o + 1, o + 2); this.f(o, o + 2, o + 3); } else { this.f(o, o + 2, o + 1); this.f(o, o + 3, o + 2); }
    }
  }
  // 점들을 잇는 매끈한 관(끝은 둥글게). radii: 점마다 반지름 또는 [up 직각 방향, up 방향] 반지름. colors: 하나 또는 점마다
  path(pts, radii, n, colors, { cap = true, w = this.w, up = [0, 0, 1], closed = false } = {}) { // closed: 첫 점과 끝 점이 같은 고리
    const rough = this.q < 1; if (rough) n = Math.max(this.q > 0.5 ? 4 : 3, Math.round(n * (this.q > 0.5 ? 0.62 : 0.42))); if (this.q < 0.5 && !closed && pts.length > 2) { const k = pts.length > 5 ? 3 : pts.length > 3 ? 2 : 1, keep = (_, i) => i % k === 0 || i === pts.length - 1; if (k > 1) { if (Array.isArray(radii) && radii.length === pts.length) radii = radii.filter(keep); if (Array.isArray(colors) && colors.length === pts.length) colors = colors.filter(keep); if (Array.isArray(w)) w = w.filter(keep); pts = pts.filter(keep); } }
    if (closed) cap = false; const last = pts.length - 1;
    const R = (i) => { const r = Array.isArray(radii) ? radii[i] : radii; return Array.isArray(r) ? r : [r, r]; };
    const many = Array.isArray(colors) && colors.length === pts.length && !(colors.length === 3 && colors[0] <= 1 && colors[1] <= 1), C = (i) => rgb(many ? colors[i] : colors);
    const T = pts.map((p, i) => { const a = pts[closed && i === 0 ? last - 1 : Math.max(0, i - 1)], b = pts[closed && i === last ? 1 : Math.min(last, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; return d.map((x) => x / l); });
    const o = this.n, rows = [], wf = Array.isArray(w); let u = up;
    pts.forEach((p, i) => {
      const t = T[i]; let d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2], b = [u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d], l = Math.hypot(...b);
      if (l < 0.05) { b = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; d = b[0] * t[0] + b[1] * t[1] + b[2] * t[2]; b = b.map((x, k) => x - t[k] * d); l = Math.hypot(...b); }
      b = b.map((x) => x / l); u = b;
      const m = [b[1] * t[2] - b[2] * t[1], b[2] * t[0] - b[0] * t[2], b[0] * t[1] - b[1] * t[0]], r = R(i), ww = wf ? w[i] : w, e = Math.min(r[0], r[1]);
      const ring = (k, off) => rows.push({ p: [p[0] + t[0] * off, p[1] + t[1] * off, p[2] + t[2] * off], m, b, r: [r[0] * k, r[1] * k], c: C(i), w: ww });
      if (cap && i === 0) { ring(0, -e); if (!rough) ring(0.62, -e * 0.78); if (!rough || this.q > 0.5) ring(rough ? 0.8 : 0.9, -e * (rough ? 0.55 : 0.42)); }
      ring(1, 0);
      if (cap && i === pts.length - 1) { if (!rough || this.q > 0.5) ring(rough ? 0.8 : 0.9, e * (rough ? 0.55 : 0.42)); if (!rough) ring(0.62, e * 0.78); ring(0, e); }
    });
    this.grid(n, rows.length - 1, (i, j) => { const q = rows[j], a = i / n * Math.PI * 2, x = Math.cos(a) * q.r[0], y = Math.sin(a) * q.r[1]; return [q.p[0] + q.m[0] * x + q.b[0] * y, q.p[1] + q.m[1] * x + q.b[1] * y, q.p[2] + q.m[2] * x + q.b[2] * y]; }, (i, j) => rows[j].c, { wrap: true, w: (i, j) => rows[j].w });
    if (closed) { const N = this.nor, k = (rows.length - 1) * (n + 1) * 3; for (let i = o * 3; i < (o + n + 1) * 3; i++) N[i] = N[i + k] = (N[i] + N[i + k]) / 2; }
  }
  tube(a, b, r0, r1, n, c, cap = c, w = this.w) { // 옆면은 매끈하고 양 끝 모서리만 살짝 둥근 원기둥/원뿔
    const e = Math.min(0.03, Math.max(r0, r1) * 0.25), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, k = Math.min(e / l, 0.3), at = (t) => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
    this.path([at(0), at(0.001), at(k), at(1 - k), at(0.999), at(1)], [0, Math.max(0, r0 - e), lerp(r0, r1, k), lerp(r0, r1, 1 - k), Math.max(0, r1 - e), 0], n, [cap, c, c, c, cap, cap], { cap: false, w, up: Math.abs(d[1] / l) > 0.9 ? [1, 0, 0] : [0, 1, 0] });
  }
  cyl(x, y, z, r0, r1, h, n, c, cap = c) { this.tube([x, y, z], [x, y + h, z], r0, r1, n, c, cap); }
  // 물레로 빚은 모양. prof: [[반지름, 높이, 색?], ...] 아래 → 위
  lathe(x, y, z, prof, n, c, { w } = {}) { if (this.q < 1) n = Math.max(6, Math.round(n * (this.q > 0.5 ? 0.62 : 0.42))); this.grid(n, prof.length - 1, (i, j) => { const a = -i / n * Math.PI * 2, q = prof[j]; return [x + Math.cos(a) * q[0], y + q[1], z + Math.sin(a) * q[0]]; }, (i, j) => prof[j][2] ?? c, { wrap: true, w }); }
  ring(x, y, z, R, r, nu, nv, c) { // XY 평면의 고리(바퀴)
    const o = this.n, col = rgb(c);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = i / nu * Math.PI * 2, t = j / nv * Math.PI * 2, ct = Math.cos(t), ca = Math.cos(a), sa = Math.sin(a); this.v(x + ca * (R + r * ct), y + sa * (R + r * ct), z + r * Math.sin(t), ca * ct, sa * ct, Math.sin(t), col); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j, b = a + nv + 1; this.f(a, b, b + 1); this.f(a, b + 1, a + 1); }
  }
  // 물에 씻긴 조약돌
  pebble(x, y, z, rx, ry, rz, light = 0xd9d2c6, dark = 0x8f8782, d = 2) { this.sph(x, y, z, rx, ry, rz, light, dark, { d, lump: 0.16, seed: this.r() * 90 }); }
  // 휘어진 풀잎(양면, 법선은 위쪽)
  blade(x, z, h, lx, lz, wd, cb, ct, w = 0.3, w0 = 0) {
    const q = Math.hypot(lx, lz) || 1, dx = -lz / q * wd, dz = lx / q * wd; cb = rgb(cb); ct = rgb(ct); const cm = mix(cb, ct, 0.45), o = this.n, wm = lerp(w0, w, 0.4);
    this.v(x - dx * 0.8, 0, z - dz * 0.8, 0, 1, 0, cb, w0); this.v(x + dx * 0.8, 0, z + dz * 0.8, 0, 1, 0, cb, w0);
    this.v(x + lx * 0.32 - dx, h * 0.55, z + lz * 0.32 - dz, 0, 1, 0, cm, wm); this.v(x + lx * 0.32 + dx, h * 0.55, z + lz * 0.32 + dz, 0, 1, 0, cm, wm); this.v(x + lx, h, z + lz, 0, 1, 0, ct, w);
    for (const [a, b, c] of [[0, 1, 3], [0, 3, 2], [2, 3, 4]]) { this.f(o + a, o + b, o + c); this.f(o + a, o + c, o + b); }
  }
  append(B) { // 다른 덩어리를 뒤에 붙이고, 붙이기 전 색인 수를 돌려준다
    const o = this.n, n = this.ni, P = B.pos, N = B.nor, C = B.col; for (let i = 0; i < B.n; i++) this.v(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], [C[i * 4], C[i * 4 + 1], C[i * 4 + 2]], C[i * 4 + 3]);
    for (let i = 0; i < B.ni; i += 3) this.f(o + B.idx[i], o + B.idx[i + 1], o + B.idx[i + 2]); return n;
  }
  geometry(THREE) {
    const g = new THREE.BufferGeometry(), n = this.n, N = new Int8Array(n * 4), C = new Uint16Array(n * 4);
    for (let i = 0; i < n; i++) { N[i * 4] = this.nor[i * 3] * 127; N[i * 4 + 1] = this.nor[i * 3 + 1] * 127; N[i * 4 + 2] = this.nor[i * 3 + 2] * 127; }
    for (let i = 0; i < n * 4; i++) { const v = this.col[i] * 65535; C[i] = v < 0 ? 0 : v > 65535 ? 65535 : v; }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni), 1));
    g.computeBoundingSphere();
    return g;
  }
}

// 밤길(c8): 전조등이 닿는 만큼과 켜진 등 둘레만 밝다. 거리는 월드 좌표(m)로 재서 PC와 휴대폰이 똑같이 보인다. night: { b 자전거 위치와 닿는 거리, d 비추는 쪽, l 켜진 등 셋(위치, 세기), a 어둠의 빛깔 }
export const nightU = (THREE) => ({ b: { value: new THREE.Vector4(0, 0, 0, 35) }, d: { value: new THREE.Vector3(1, 0, 0) }, l: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, a: { value: new THREE.Vector3(0.2, 0.25, 0.46) } });
export const nightBind = (sh, n) => { sh.uniforms.uNB = n.b; sh.uniforms.uND = n.d; sh.uniforms.uNL = n.l; sh.uniforms.uNA = n.a; };
export const NIGHT = `uniform vec4 uNB, uNL[3]; uniform vec3 uND, uNA;
  vec3 night(vec3 p, float own){
    vec3 d = p - uNB.xyz; float a = dot(d, uND), r = length(d - uND*a), w = 1.6 + max(a, 0.0)*0.3;
    float l = smoothstep(uNB.w, uNB.w*0.35, a)*smoothstep(-1.5, 2.0, a)*smoothstep(w, w*0.4, r); l = max(l, 0.7*smoothstep(6.0, 1.0, length(d)));
    vec3 c = uNA + vec3(1.0,0.9,0.66)*l;
    for (int i = 0; i < 3; i++) { float q = max(0.0, 1.0 - distance(p, uNL[i].xyz)/17.0); c += vec3(1.0,0.72,0.42)*(q*q*1.6*uNL[i].w); }
    return max(min(c, vec3(1.25)), vec3(own));
  }
`;
// 부드러운 재질: 감싸는 빛(wrap), 은은한 가장자리 빛, 옅은 윤기. U: { t, dim } 공유 uniform
export function clay(THREE, { U, wrap = 0.2, rim = 0.22, gloss = 0, wind = false, lite = false, tint = false, lawn = false, own = 0, ...opt } = {}) { // own: 밤에도 스스로 내는 밝기
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...opt }), key = [wrap, rim, gloss, wind, lite, tint, lawn, !!U].join() + (U?.night ? 'night' + own : ''), NT = U?.night ? `outgoingLight *= night(cameraPosition - vViewPosition*mat3(viewMatrix), ${own.toFixed(2)});` : '';
  m.onBeforeCompile = (sh) => {
    if (U) { sh.uniforms.uT = U.t; sh.uniforms.uDim = U.dim; if (U.night) nightBind(sh, U.night); }
    let vs = sh.vertexShader, fs = sh.fragmentShader, vp = '', fp = '';
    if (U) { vp += 'uniform float uT;\n'; fp += 'uniform float uDim;\n'; if (U.night) fp += NIGHT; }
    if (wind) vs = vs.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wq = instanceMatrix[3].xyz + position; float wk = 1.0/max(0.2, length(instanceMatrix[0].xyz));
      #else
        vec3 wq = position; float wk = 1.0;
      #endif
      float gust = sin(uT*1.7 + wq.x*0.11 + wq.z*0.16) + 0.45*sin(uT*3.7 + wq.x*0.45);
      transformed.x += gust*color.a*0.36*wk; transformed.z += gust*color.a*0.18*wk; transformed.y -= abs(gust)*color.a*0.06*wk;`);
    if (tint) vs = vs.replace('#include <color_vertex>', `vColor = color;
      #ifdef USE_INSTANCING_COLOR
        vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, smoothstep(0.3, 0.42, min(color.r, min(color.g, color.b))));
      #endif`); // 흰 부분만 물들인다: 줄기와 꽃술은 제 색을 지킨다
    if (lawn) { // 풀밭 무늬: 꼭짓점 알파가 1인 곳에만, 둥근 색 얼룩과 가까운 곳의 작은 풀잎 표시
      vp += 'varying vec3 vLawn;\n'; fp += 'varying vec3 vLawn;\n'; vs = vs.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLawn = vec3((modelMatrix*vec4(position,1.0)).xz, color.a);');
      fs = fs.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = vLawn.xy; float on = smoothstep(0.5, 1.0, vLawn.z), far = length(vViewPosition);
        float n = sin(q.x*0.62 + 1.6*sin(q.y*0.47))*sin(q.y*0.7 + 1.4*sin(q.x*0.39)), e = fwidth(n) + 0.02;
        diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.86,0.95,0.92), vec3(1.13,1.06,0.95), smoothstep(-0.12-e, -0.12+e, n)*0.55 + smoothstep(0.3-e, 0.3+e, n)*0.45), on*(1.0-smoothstep(40.0,95.0,far)));
        vec2 c = q*1.25, id = floor(c), f = fract(c) - 0.5; float h = fract(sin(dot(id, vec2(12.99,78.23)))*4375.85), k = step(0.42, h); f -= (vec2(h, fract(h*17.3)) - 0.5)*0.5;
        float d = length(f*vec2(1.0,1.7)) - 0.035 - 0.05*fract(h*31.7), w = fwidth(d) + 0.006; diffuseColor.rgb *= mix(vec3(1.0), vec3(0.88,0.96,0.92), k*on*(1.0-smoothstep(-w, w, d))*(1.0-smoothstep(16.0,34.0,far)));
      }`); }
    fs = fs.replace('#include <lights_lambert_pars_fragment>', THREE.ShaderChunk.lights_lambert_pars_fragment.replace('saturate( dot( geometryNormal, directLight.direction ) )', `saturate( (dot( geometryNormal, directLight.direction ) + ${wrap.toFixed(3)}) / ${(1 + wrap).toFixed(3)} )`));
    if (lite) fs = fs.replace('#include <opaque_fragment>', `outgoingLight += (diffuseColor.rgb*0.75 + 0.1) * ${(rim * 0.22).toFixed(3)}; ${NT} ${U ? 'outgoingLight = mix(outgoingLight, outgoingLight*vec3(0.3,0.3,0.55), uDim);' : ''}
    #include <opaque_fragment>`); // 가장자리 빛은 평균값만 더한다
    else fs = fs.replace('#include <opaque_fragment>', `{
      vec3 cv = normalize(vViewPosition); float fr = 1.0 - saturate(dot(normal, cv)); float upk = 0.4 + 0.6*saturate((vec4(normal,0.0)*viewMatrix).y*0.5+0.6);
      outgoingLight += (diffuseColor.rgb*0.75 + 0.1) * fr*fr*fr * upk * ${(rim * 2).toFixed(3)};
      ${gloss ? `#if NUM_DIR_LIGHTS > 0
        vec3 hv = normalize(directionalLights[0].direction + cv); outgoingLight += directionalLights[0].color * pow(saturate(dot(normal, hv)), 26.0) * ${gloss.toFixed(3)};
      #endif` : ''}
      ${NT} ${U ? 'outgoingLight = mix(outgoingLight, outgoingLight*vec3(0.3,0.3,0.55), uDim);' : ''}
    }
    #include <opaque_fragment>`);
    sh.vertexShader = vp + vs; sh.fragmentShader = fp + fs;
  };
  m.customProgramCacheKey = () => 'clay' + key;
  return m;
}

// 관절에서 매끈하게 휘는 팔다리. rings: [{ t: 0 어깨 ~ 1 팔꿈치 ~ 2 손목, r, c }]
export const createLimb = (THREE, mat, rings, n = 14, round = 0.34) => { const q = createLimbs(THREE, mat, [[rings, n, round]]); return { mesh: q.mesh, geometry: q.mesh.geometry, set: q.sets[0] }; };
export function createLimbs(THREE, mat, list) { // 여러 팔다리를 메시 하나로 묶어 한 번에 그린다. list: [[rings, n, round], ...]
  let N = 0; for (const [r, n] of list) N += r.length * (n + 1);
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Uint16Array(N * 4), idx = [], g = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(pos, 3), na = new THREE.BufferAttribute(nor, 3); pa.usage = na.usage = THREE.DynamicDrawUsage;
  let o = 0; const sets = list.map(([rings, n, round = 0.34]) => { const m = rings.length * (n + 1), s = limb(rings, n, round, pos.subarray(o * 3, (o + m) * 3), nor.subarray(o * 3, (o + m) * 3), col.subarray(o * 4, (o + m) * 4), idx, o, () => { pa.needsUpdate = na.needsUpdate = true; }); o += m; return s; });
  g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.castShadow = true; return { mesh, sets };
}
function limb(rings, n, round, pos, nor, col, idx, o, touch) {
  const m = rings.length, W = n + 1;
  rings.forEach((q, j) => { const c = rgb(q.c); for (let i = 0; i < W; i++) for (let k = 0; k < 3; k++) col[(j * W + i) * 4 + k] = c[k] * 65535; });
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = o + j * W + i, d = a + W; idx.push(a, a + 1, d, a + 1, d + 1, d); }
  const slope = rings.map((q, j) => { const a = rings[Math.max(0, j - 1)], b = rings[Math.min(m - 1, j + 1)]; return b.t - a.t > 0.02 ? (b.r - a.r) / (b.t - a.t) : 0; });
  const cs = [], sn = []; for (let i = 0; i < W; i++) { cs.push(Math.cos(i / n * Math.PI * 2)); sn.push(Math.sin(i / n * Math.PI * 2)); }
  return function set(ax, ay, az, bx, by, bz, cx, cy, cz) {
    const L1 = Math.hypot(bx - ax, by - ay, bz - az), L2 = Math.hypot(cx - bx, cy - by, cz - bz);
    for (let j = 0; j < m; j++) {
      const t = rings[j].t; let x, y, z, tx, ty, tz;
      if (t <= 1 - round) { x = ax + (bx - ax) * t; y = ay + (by - ay) * t; z = az + (bz - az) * t; tx = bx - ax; ty = by - ay; tz = bz - az; }
      else if (t >= 1 + round) { const u = t - 1; x = bx + (cx - bx) * u; y = by + (cy - by) * u; z = bz + (cz - bz) * u; tx = cx - bx; ty = cy - by; tz = cz - bz; }
      else {
        const s = (t - 1 + round) / (2 * round), q = 1 - s, k = 1 - round, o = 0.35; // 조금 바깥으로 밀어 무릎이 살아 있게
        const x0 = ax + (bx - ax) * k, y0 = ay + (by - ay) * k, z0 = az + (bz - az) * k, x2 = bx + (cx - bx) * round, y2 = by + (cy - by) * round, z2 = bz + (cz - bz) * round;
        const mx = bx + (bx - (x0 + x2) / 2) * o, my = by + (by - (y0 + y2) / 2) * o, mz = bz + (bz - (z0 + z2) / 2) * o;
        x = q * q * x0 + 2 * q * s * mx + s * s * x2; y = q * q * y0 + 2 * q * s * my + s * s * y2; z = q * q * z0 + 2 * q * s * mz + s * s * z2;
        tx = q * (mx - x0) + s * (x2 - mx); ty = q * (my - y0) + s * (y2 - my); tz = q * (mz - z0) + s * (z2 - mz);
      }
      let l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let ex = -ty, ey = tx; l = Math.hypot(ex, ey) || 1; ex /= l; ey /= l; // 팔다리는 거의 XY 평면에서 굽는다
      const fx = -tz * ey, fy = tz * ex, fz = tx * ey - ty * ex, r = rings[j].r, sl = slope[j] / (t < 1 ? L1 : L2);
      for (let i = 0; i < W; i++) { const k = (j * W + i) * 3, nx = ex * cs[i] + fx * sn[i], ny = ey * cs[i] + fy * sn[i], nz = fz * sn[i]; pos[k] = x + nx * r; pos[k + 1] = y + ny * r; pos[k + 2] = z + nz * r; nor[k] = nx - tx * sl; nor[k + 1] = ny - ty * sl; nor[k + 2] = nz - tz * sl; }
    }
    touch();
  };
}
export function disposeTree(root) { // 붙어 있는 geometry, material, texture 해제
  root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of o.material ? [].concat(o.material) : []) { m.map?.dispose(); m.dispose(); } });
  root.removeFromParent();
}
