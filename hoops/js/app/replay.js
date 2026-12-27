// 다시 보기: 두 선수의 뼈 자세와 공을 짧게 기록해 두었다가 다른 각도에서 천천히 튼다
import { lerp, clamp, sat, smooth } from '../core/math.js';
import { C } from '../sim/court.js';
export class Recorder {
  constructor(n = 330) { this.n = n; this.f = []; this.i = 0; this.len = 0; this.t = 0; this.src = { ball: { p: [0, 0, 0], q: [0, 0, 0, 1], rimA: 0 }, pos: [{ x: 0, z: 0, h: [0, 1.8, 0] }, { x: 0, z: 0, h: [0, 1.8, 0] }] }; this.head = [0, 0]; }
  clear() { this.len = 0; this.i = 0; }
  push(dt, m, W) { this.t += dt; const f = this.f[this.i] || (this.f[this.i] = { R: W.V.map(v => ({ P: new Float32Array(v.rig.GP.length), Q: new Float32Array(v.rig.GQ.length) })), b: new Float32Array(8), x: new Float32Array(4) }); f.t = this.t; W.V.forEach((v, k) => { const r = v.rig, o = f.R[k]; if (o.P.length !== r.GP.length) { o.P = new Float32Array(r.GP.length); o.Q = new Float32Array(r.GQ.length); } this.head[k] = r.ix.head; o.P.set(r.GP); o.Q.set(r.GQ); f.x[k * 2] = m.P[k].x; f.x[k * 2 + 1] = m.P[k].z; }); const b = m.ball; f.b.set(b.p); f.b.set(b.q, 3); f.b[7] = b.rimA; this.i = (this.i + 1) % this.n; this.len = Math.min(this.n, this.len + 1); }
  get first() { return this.len ? this.f[(this.i - this.len + this.n) % this.n].t : 0; }
  apply(t, W) {
    let a = 0, b = this.len - 1; const at = k => this.f[(this.i - this.len + k + this.n * 2) % this.n]; while (b - a > 1) { const m = (a + b) >> 1; if (at(m).t <= t) a = m; else b = m; } const A = at(a), B = at(b), u = clamp((t - A.t) / Math.max(1e-5, B.t - A.t), 0, 1), S = this.src;
    W.V.forEach((v, k) => { const r = v.rig, x = A.R[k], y = B.R[k]; for (let i = 0; i < x.P.length; i++) r.GP[i] = x.P[i] + (y.P[i] - x.P[i]) * u; for (let i = 0; i < x.Q.length; i += 4) { const s = x.Q[i] * y.Q[i] + x.Q[i + 1] * y.Q[i + 1] + x.Q[i + 2] * y.Q[i + 2] + x.Q[i + 3] * y.Q[i + 3] < 0 ? -1 : 1; let l = 0; for (let c = 0; c < 4; c++) { const q = x.Q[i + c] + (y.Q[i + c] * s - x.Q[i + c]) * u; r.GQ[i + c] = q; l += q * q; } l = 1 / Math.sqrt(l || 1); for (let c = 0; c < 4; c++) r.GQ[i + c] *= l; } });
    for (const k of [0, 1]) { const o = S.pos[k], h = this.head[k] * 3, x = A.R[k].P, y = B.R[k].P; o.x = lerp(A.x[k * 2], B.x[k * 2], u); o.z = lerp(A.x[k * 2 + 1], B.x[k * 2 + 1], u); for (let c = 0; c < 3; c++) o.h[c] = lerp(x[h + c], y[h + c], u); }   // 화면에 그릴 몸이 없어도 자리는 읽는다
    for (let c = 0; c < 3; c++) S.ball.p[c] = lerp(A.b[c], B.b[c], u); const s = A.b[3] * B.b[3] + A.b[4] * B.b[4] + A.b[5] * B.b[5] + A.b[6] * B.b[6] < 0 ? -1 : 1; let l = 0; for (let c = 0; c < 4; c++) { S.ball.q[c] = A.b[3 + c] + (B.b[3 + c] * s - A.b[3 + c]) * u; l += S.ball.q[c] ** 2; } l = Math.sqrt(l) || 1; for (let c = 0; c < 4; c++) S.ball.q[c] /= l; S.ball.rimA = lerp(A.b[7], B.b[7], u); return S;
  }
}
// 다시 보기 화면 연출: kind = dunk | ankle | block | shot
export function shots(kind, S, i, u, tev, t, k) {   // S: 기록된 상태, i: 주인공, u: 진행 0~1, tev: 핵심 순간, t: 지금
  const p = S.pos[i], q = S.pos[1 - i], b = S.ball.p, sd = k.side; switch (kind) {
    case 'dunk': if (!k.alt || t < tev - .10) return [[sd * 3.0, .85, 2.6 + (p.z - 2) * .12], [lerp(p.x, 0, .45), lerp(1.4, 2.35, smooth(tev - .7, tev, t)), lerp(p.z, C.rim[2], .5)], 46]; { const w = smooth(tev + .04, tev + .42, t), h = p.h; return [[sd * lerp(2.2, 2.7, w), lerp(3.45, 2.5, w), lerp(1.5, 2.2, w)], [lerp(b[0] * .25, h[0], w * .85), lerp(2.7, h[1] - .35, w), lerp(C.rim[2] + .22, h[2], w * .85)], 56]; }
    case 'ankle': return [[q.x + sd * 2.3, .75, q.z + 2.0], [lerp(p.x, q.x, .55), .95, lerp(p.z, q.z, .55)], 44];
    case 'block': return [[p.x + sd * 3.0, 1.15, p.z + 1.6], [lerp(p.x, b[0], .5), clamp(b[1], 1.4, 3.2) * .85, lerp(p.z, b[2], .5)], 46];
    default: { const w = smooth(tev - .85, tev - .25, t); if (w < .02) return [[k.x + sd * 2.6, 1.25, k.z + 1.5], [p.x, 1.75, p.z], 40]; return [[sd * 2.7, 2.1, 4.2], [lerp(b[0], 0, .5), clamp(b[1], 2.4, 5) * .5 + 1.5, lerp(b[2], C.rim[2], .5)], 44]; }
  }
}
export const HOLD = sat;
