// 공의 물리: 중력·공기저항·회전, 림(원환)·백보드·바닥·벽 충돌, 그물 저항. 고정 간격(1/120초)이라 미리 계산한 결과와 실제가 같다.
import { C } from './court.js';
export const H = 1 / 120, R = C.ball, GR = 9.81, KD = .0105;
export class Ball {
  constructor() { this.p = [0, 1, 7]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.acc = 0; this.on = null; this.rimV = 0; this.rimA = 0; this.load = 0; this.net = 0; this.thru = false; this.bounds = { x: 11.6, z0: -3.6, z1: 30, fence: 0 }; this.time = 0; this.touchedRim = 0; this.floor = 0; this.ev = []; }
  set(p, v, w = [0, 0, 0]) { this.p = p.slice(); this.v = v.slice(); this.w = w.slice(); this.thru = false; this.net = 0; this.touchedRim = 0; this.touchedBoard = 0; this.floor = 0; this.acc = 0; this.time = 0; this.live = true; }
  step(dt) { this.acc += dt; while (this.acc >= H) { this.acc -= H; this.sub(H); } }
  hit(n, depth, e, mu, tag, vn0) {                         // 법선 n 방향 충돌, 회전과 마찰
    const { p, v, w } = this; p[0] += n[0] * depth; p[1] += n[1] * depth; p[2] += n[2] * depth; const vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; if (vn >= 0) return 0;
    const j = -(1 + (vn > -.35 ? 0 : e)) * vn, rx = -n[0] * R, ry = -n[1] * R, rz = -n[2] * R; v[0] += j * n[0]; v[1] += j * n[1]; v[2] += j * n[2]; const cx = v[0] + (w[1] * rz - w[2] * ry), cy = v[1] + (w[2] * rx - w[0] * rz), cz = v[2] + (w[0] * ry - w[1] * rx), cn = cx * n[0] + cy * n[1] + cz * n[2]; let tx = cx - cn * n[0], ty = cy - cn * n[1], tz = cz - cn * n[2]; const tl = Math.hypot(tx, ty, tz);
    if (tl > 1e-5) { const f = Math.min(mu * j, tl / (1 + 1.5)); tx /= tl; ty /= tl; tz /= tl; v[0] -= f * tx; v[1] -= f * ty; v[2] -= f * tz; const k = 1.5 * f / R; w[0] -= (ry * tz - rz * ty) / R * k; w[1] -= (rz * tx - rx * tz) / R * k; w[2] -= (rx * ty - ry * tx) / R * k; }
    if (this.on) this.on(tag, -vn, p); return -vn;
  }
  sub(h) {
    const { p, v } = this, s = Math.hypot(v[0], v[1], v[2]), d = 1 - KD * s * h; v[0] *= d; v[1] = v[1] * d - GR * h; v[2] *= d; const mg = .00045; v[0] += (this.w[1] * v[2] - this.w[2] * v[1]) * mg * h * 8; v[1] += (this.w[2] * v[0] - this.w[0] * v[2]) * mg * h * 8; v[2] += (this.w[0] * v[1] - this.w[1] * v[0]) * mg * h * 8; const y0 = p[1]; p[0] += v[0] * h; p[1] += v[1] * h; p[2] += v[2] * h; this.time += h;
    const [rx, ry, rz] = C.rim, dx = p[0] - rx, dz = p[2] - rz, dxz = Math.hypot(dx, dz);
    // 림
    if (Math.abs(p[1] - ry) < .2 && dxz < .5 && dxz > 1e-6) { const cx = rx + dx / dxz * C.ringR, cz = rz + dz / dxz * C.ringR, nx = p[0] - cx, ny = p[1] - (ry + this.rimA), nz = p[2] - cz, l = Math.hypot(nx, ny, nz), m = R + C.ringT; if (l < m && l > 1e-6) { const q = this.hit([nx / l, ny / l, nz / l], m - l, .56, .42, 'rim'); if (q) { this.touchedRim++; this.rimV -= ny / l * q * .55; } } }
    // 백보드(상자) + 림 받침
    this.box(-C.board.x, C.board.x, C.board.y0, C.board.y1, C.board.z - C.board.t, C.board.z, .70, .35, 'board'); this.box(-.055, .055, ry - .10, ry + .012, C.board.z, rz - C.ringR, .5, .4, 'rim');
    // 그물: 림 아래에서 옆 속도를 줄이고 가운데로 모은다
    if (p[1] < ry - .02 && p[1] > ry - .48 && dxz < .24) { if (!this.thru && y0 >= ry - .02 && v[1] < 0) { this.thru = true; if (this.on) this.on('net', s, p); } if (this.thru) { const u = (ry - p[1]) / .48, k = h * (3 + 12 * u); v[0] -= (v[0] + dx * 6) * k; v[2] -= (v[2] + dz * 6) * k; if (v[1] < -2.2) v[1] += (-2.2 - v[1]) * h * 11; this.net = 1; } } else if (p[1] >= ry - .02 && y0 < ry - .02 && dxz < .21 && !this.thru) { v[1] = -Math.abs(v[1]) * .3; }
    if (p[1] < ry + .05 && y0 >= ry + .05 && dxz < C.ringR && v[1] < 0) { this.over = this.time; } if (this.thru && p[1] < ry - .1 && !this.scored) { this.scored = true; if (this.on) this.on('score', s, p); }
    // 바닥과 벽
    if (p[1] < R) { const q = this.hit([0, 1, 0], R - p[1], .80, .5, 'floor'); if (q) this.floor++; this.w[1] *= .97; } if (p[1] < R + .003) { const k = 1 - .5 * h; v[0] *= k; v[2] *= k; }
    const b = this.bounds; if (p[0] > b.x - R) this.hit([-1, 0, 0], p[0] - b.x + R, .55, .3, 'wall'); if (p[0] < -b.x + R) this.hit([1, 0, 0], -b.x + R - p[0], .55, .3, 'wall'); if (p[2] < b.z0 + R) this.hit([0, 0, 1], b.z0 + R - p[2], .45, .3, 'wall'); if (p[2] > b.z1 - R) this.hit([0, 0, -1], p[2] - b.z1 + R, .45, .3, 'wall');
    // 골대 기둥(보호대)
    if (p[2] < .35 && p[1] < 2.75) this.box(-.32, .32, 0, 2.6, -1.7, -.55, .4, .4, 'wall');
    this.rimV += (this.load - 900 * this.rimA - 14 * this.rimV) * h; this.rimA += this.rimV * h;
  }
  box(x0, x1, y0, y1, z0, z1, e, mu, tag) { const p = this.p, cx = Math.min(Math.max(p[0], x0), x1), cy = Math.min(Math.max(p[1], y0), y1), cz = Math.min(Math.max(p[2], z0), z1); let nx = p[0] - cx, ny = p[1] - cy, nz = p[2] - cz; const l = Math.hypot(nx, ny, nz); if (l >= R) return; if (l < 1e-6) { this.hit([0, 0, 1], R, e, mu, tag); if (tag === 'board') this.touchedBoard = (this.touchedBoard || 0) + 1; return; } const q = this.hit([nx / l, ny / l, nz / l], R - l, e, mu, tag); if (q && tag === 'board') this.touchedBoard = (this.touchedBoard || 0) + 1; }
  settle(dt) { const n = Math.min(12, Math.round(dt / H)); for (let i = 0; i < n; i++) { this.rimV += (this.load - 900 * this.rimA - 14 * this.rimV) * H; this.rimA += this.rimV * H; } }
  clone() { const b = new Ball(); b.p = this.p.slice(); b.v = this.v.slice(); b.w = this.w.slice(); b.bounds = this.bounds; b.rimA = this.rimA; b.rimV = this.rimV; return b; }
}
// 던질 속도: from에서 to를 높이 apex(림 위 여유)로 지나도록 (공기저항 포함, 반복 보정)
export function aim(from, to, apex) {
  const top = Math.max(from[1], to[1]) + apex; let up = Math.sqrt(2 * GR * (top - from[1])), T = up / GR + Math.sqrt(2 * (top - to[1]) / GR), v = [(to[0] - from[0]) / T, up, (to[2] - from[2]) / T];
  for (let it = 0; it < 5; it++) { const p = from.slice(), u = v.slice(); let t = 0; while (t < 3) { const s = Math.hypot(...u), d = 1 - KD * s * H; u[0] *= d; u[1] = u[1] * d - GR * H; u[2] *= d; const y = p[1]; p[0] += u[0] * H; p[1] += u[1] * H; p[2] += u[2] * H; t += H; if (u[1] < 0 && p[1] <= to[1] && y > to[1]) break; } v[0] += (to[0] - p[0]) / t; v[2] += (to[2] - p[2]) / t; } return v;
}
// 결과(성공/실패)에 맞는 궤적 찾기. err: 조준 오차의 크기(m)
export function plan(from, make, opt = {}) {
  const { apex = 1.0, err = .1, rnd = Math.random, spin = 9, board = false, tries = 60 } = opt, [rx, ry, rz] = C.rim; let last = null; const g = () => { let u = rnd() + 1e-9; return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * rnd()); }, dx = rx - from[0], dz = rz - from[2], dl = Math.hypot(dx, dz) || 1, fx = dx / dl, fz = dz / dl;
  for (let i = 0; i < tries; i++) {
    const k = make ? .035 + .06 * Math.min(1, i / 30) : Math.max(err, .13) * (1 + i / 40); let lon = g() * k * 1.15 + (make ? .015 : 0), lat = g() * k * .75; if (!make && Math.hypot(lon, lat) < .10) { const s = .12 / (Math.hypot(lon, lat) || 1e-3); lon *= s; lat *= s; } lon = Math.max(-.62, Math.min(.55, lon)); lat = Math.max(-.5, Math.min(.5, lat));
    let to = [rx + fx * lon - fz * lat, ry, rz + fz * lon + fx * lat]; if (board) { const a = opt.boardPt || [Math.sign(from[0] || 1) * .12, 3.42, C.board.z + R]; to = [a[0] + g() * (make ? .03 : .13), a[1] + g() * (make ? .03 : .11), a[2]]; }
    const v = aim(from, to, apex * (1 + g() * .05)), w = [-fz * -spin, 0, fx * -spin], b = new Ball(); b.set(from, v, w); let made = false; b.on = t => { if (t === 'score') made = true; }; let t = 0, up = 0; while (t < 4.2 && !(b.floor > 0)) { b.sub(H); t += H; if (made) break; if (b.touchedRim > 14) up = 1; } const ok = made === make && !(!make && !b.touchedRim && !b.touchedBoard && i < 25 && !opt.air); last = { v, w, made, rim: b.touchedRim, bd: b.touchedBoard || 0, t, to }; if (ok) return last;
  } return last;
}
