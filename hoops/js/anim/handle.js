// 공 다루기: 손에 닿은 동안은 손바닥을 따라가고, 놓으면 다음에 잡힐 손까지 실제로 튀어 간다
import { clamp, lerp, smooth, damp, qexp, qmul, qnorm, qrot, qyaw, wrap, hypot2 } from '../core/math.js';
import { Rig } from './skel.js';
export const BR = .1195, G = 9.81, E_FLOOR = .80;
// y0에서 아래로 밀어 T초 뒤 y1에서 만나게 하는 손의 속도
export function solveBounce(y0, y1, T, e = E_FLOOR) {
  const h = Math.max(.01, y0 - BR), at = v => { const t1 = (-v + Math.sqrt(v * v + 2 * G * h)) / G, vb = e * (v + G * t1), t2 = T - t1; return t2 < 0 ? -10 + t2 : BR + vb * t2 - G * t2 * t2 / 2; }; let a = -1.5, b = 16; if (at(a) > y1) b = a; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (at(m) < y1) a = m; else b = m; } const v = (a + b) / 2, t1 = (-v + Math.sqrt(v * v + 2 * G * h)) / G; return { v, t1, vb: e * (v + G * t1), y0, T };
}
export const bounceY = (s, t) => t < s.t1 ? s.y0 - s.v * t - G * t * t / 2 : BR + s.vb * (t - s.t1) - G * (t - s.t1) ** 2 / 2;
export class Handle {
  constructor(an) { this.an = an; this.ghost = new Rig(an.rig.meta); this.p = [0, 1, 0]; this.v = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.w = [0, 0, 0]; this.mode = 'none'; this.air = null; this.o = [0, 0, 0]; this.h = 1; this.wL = 0; this.wR = 0; this.wLt = 0; this.wRt = 0; this.on = () => { }; this.s = { L: new Float64Array(88) }; this.route = null; this.grip = { L: 20, R: 20 }; this.ikO = { L: [0, 0, 0], R: [0, 0, 0] }; }
  // 앞으로 df 프레임 뒤 손바닥 위치 예측
  predict(df, h, out) {
    const a = this.an, db = a.db, r = [0, 0, 0], f = a.f + df; db.rel(a.f, f, a.m, r); const k = a.leg, c = Math.cos(a.yaw), s = Math.sin(a.yaw); const b = a.ctlRef, t = df / 30 / Math.max(.5, a.rate); let x = a.x + (r[0] * c + r[1] * s) * k, z = a.z + (-r[0] * s + r[1] * c) * k; const yaw = a.yaw + r[2]; if (b && !a.act) { x = lerp(x, b.x + b.vx * t, .45); z = lerp(z, b.z + b.vz * t, .45); }
    const P = this.s; db.sample(f, a.m, P); const L = P.L, q = [0, 0, 0, 1], cy = Math.cos(yaw), sy = Math.sin(yaw); qyaw(q, yaw); qmul(L, q, L.slice(0, 4), 0, 0, 0); this.ghost.pose(L, [x + (P.dx * cy + P.dz * sy) * k, P.y * k + a.rig.ankle - a.low * k * .6, z + (-P.dx * sy + P.dz * cy) * k]); const kk = h > 0 ? 'R' : 'L', n = this.ghost.palmNormal(kk); this.ghost.palmPos(kk, out); out[0] += n[0] * BR; out[1] += n[1] * BR; out[2] += n[2] * BR; out[1] = Math.max(out[1], .34); return out;
  }
  dribble() { if (this.mode === 'dribble') return; const a = this.an, i = Math.floor(a.f), db = a.db; this.mode = 'dribble'; const h = db.hand[i] * (a.m ? -1 : 1) || this.h; this.wLt = h > 0 ? 0 : 1; this.wRt = h > 0 ? 1 : 0; this.h = h; this.air = null; }
  take(p, pick = 0) { this.pick = pick; this.p = p.slice(); this.mode = 'hold'; this.air = null; this.o = null; this.wL = this.wR = .5; this.wLt = this.wRt = 1; this.an.holding = true; }
  two() { this.catchTo(); this.mode = 'two'; this.wLt = this.wRt = 1; }
  one(h, other = 0) { this.catchTo(); this.mode = 'one'; this.h = h; this.wLt = h < 0 ? 1 : other; this.wRt = h > 0 ? 1 : other; }
  free() { this.mode = 'none'; this.air = null; this.wLt = this.wRt = 0; }
  catchTo() { if (this.air || this.mode === 'none') { this.o = null; this.air = null; } }
  release(T, h2, via) { const a = this.an, to = [0, 0, 0]; this.predict(T * 30 * a.rate, h2, to); const y1 = clamp(to[1], .36, 1.5); T = clamp(T, .2, .62); const s = solveBounce(this.p[1], y1, T); this.air = { ...s, t: 0, h: h2, from: this.p.slice(), to, B: null, via: via || (h2 !== this.h ? 'front' : null), x: this.p[0], z: this.p[2], hit: false }; this.h0 = this.h; }
  target(o) {                                             // 두 손(또는 한 손)이 만드는 공의 자리
    const r = this.an.rig, w = this.wL + this.wR || 1, p = [0, 0, 0], n = [0, 0, 0]; o[0] = o[1] = o[2] = 0; for (const [k, wk] of [['L', this.wL], ['R', this.wR]]) if (wk > 0) { r.palmPos(k, p); r.palmNormal(k, n); for (let c = 0; c < 3; c++) o[c] += (p[c] + n[c] * BR) * wk / w; } return o;
  }
  // 뼈대 계산이 끝난 뒤 매 프레임
  step(dt) {
    if (this.mode === 'none') { this.releaseHands(dt); return; } const a = this.an, db = a.db, rig = a.rig, i = clamp(Math.floor(a.f), 0, db.n - 1), pr = this.p.slice(), T = [0, 0, 0]; this.wL = lerp(this.wL, this.wLt, damp(.035, dt)); this.wR = lerp(this.wR, this.wRt, damp(.035, dt)); if (this.wL < .02 && !this.wLt) this.wL = 0; if (this.wR < .02 && !this.wRt) this.wR = 0; a.sync = 0;
    if (a.act && a.act.ball) { const w = a.act.ball(a.act.t); this.wLt = w.wL || 0; this.wRt = w.wR || 0; if (this.mode !== 'act') { this.mode = 'act'; if (!this.air) this.o = null; } } else if (this.mode === 'act') { this.mode = 'hold'; this.wLt = this.wRt = 1; }
    if (this.mode === 'hold' && !a.act) { this.wLt = this.wRt = 1; a.holding = true; if (!(this.pick > 0) && a.set === 'D' && !db.two[i] && db.clips[db.clipOf[i]].k === 'D') { this.mode = 'dribble'; a.holding = false; this.h = db.hand[i] * (a.m ? -1 : 1); this.wLt = this.h < 0 ? 1 : 0; this.wRt = this.h > 0 ? 1 : 0; this.held = .2; } } else a.holding = false;
    if (this.mode === 'dribble' || this.air) {
      const h = db.hand[i] * (a.m ? -1 : 1);
      if (!this.air) { this.held = (this.held || 0) + dt;  // 손에 닿아 있음
        if (!db.inHand[i] || h !== this.h || db.nextRel[i] < .5) { if (h !== 0) { const e = this.next(i); this.release(e.t, e.h, this.route); this.route = null; } }
      } else {
        const A = this.air; A.t += dt; const eta = A.T - A.t; const e = this.mode === 'dribble' && !db.inHand[i] && h ? db.nextCat[i] - (a.f - i) : null; if (e !== null && e < 40 && eta > .03) { a.sync = clamp(e / 30 / eta, .72, 1.45); if (h !== A.h && e > 1) A.h = h; } else if (e === null && eta > .05 && !a.act) a.sync = .75;
        if (eta > .015) { const to = [0, 0, 0]; this.predict(Math.max(0, eta * 30 * a.rate), A.h, to); const q = damp(.03, dt); for (let c = 0; c < 3; c++) A.to[c] = lerp(A.to[c], to[c], q); }
        const y = bounceY(A, Math.min(A.t, A.T)), tb = A.t1; let gx = A.to[0], gz = A.to[2], rem = eta;
        if (A.via && A.t < tb) { const c = Math.cos(a.yaw), s = Math.sin(a.yaw), f = A.via === 'back' ? -.36 : A.via === 'legs' ? .02 : .30, u = tb / A.T, mx = lerp(A.from[0], A.to[0], u), mz = lerp(A.from[2], A.to[2], u), d = (mx - a.x) * s + (mz - a.z) * c; gx = mx + s * (f - d) * .8; gz = mz + c * (f - d) * .8; rem = tb - A.t; }
        const k = rem > dt ? dt / rem : 1; A.x += (gx - A.x) * k; A.z += (gz - A.z) * k; this.p[0] = A.x; this.p[1] = Math.max(BR, y); this.p[2] = A.z; if (!A.hit && A.t >= tb) { A.hit = true; this.on('bounce', this.p, A.v); }
        if (eta <= 0) { this.h = A.h; this.air = null; this.held = 0; this.o = null; if (this.mode === 'dribble') { this.wLt = this.h < 0 ? 1 : 0; this.wRt = this.h > 0 ? 1 : 0; } this.wL = this.h < 0 ? 1 : 0; this.wR = this.h > 0 ? 1 : 0; this.on('catch', this.p); }
      }
    }
    // 손 IK: 잡기 직전에는 손이 공을 맞으러 간다
    for (const k of ['L', 'R']) { const sd = k === 'R' ? 1 : -1, W = k === 'R' ? this.wR : this.wL, A = this.air, O = this.ikO[k]; let near = 0; if (A && A.h === sd) near = smooth(.13, .02, A.T - A.t); if (near > 0) { const p = rig.palmPos(k), n = rig.palmNormal(k); for (let c = 0; c < 3; c++) O[c] = clamp((this.p[c] - n[c] * BR - p[c]) * near, -.14, .14); this.shift(k, O); } else { const e = Math.pow(2, -dt / .045); for (let c = 0; c < 3; c++) O[c] *= e; if (Math.abs(O[0]) + Math.abs(O[1]) + Math.abs(O[2]) > .002) this.shift(k, O); } void W; }
    if (!this.air) {
      this.target(T); if (!this.o) this.o = [this.p[0] - T[0], this.p[1] - T[1], this.p[2] - T[2]]; const pk = clamp((this.pick || 0) / .16, 0, 1), e = Math.pow(2, -dt / lerp(.035, .10, pk)), lim = .3 + pk; this.pick = Math.max(0, (this.pick || 0) - dt); for (let c = 0; c < 3; c++) { this.o[c] *= e; this.p[c] = T[c] + this.o[c]; } this.p[1] = Math.max(BR, this.p[1]);
      if (this.mode !== 'dribble') for (const k of ['L', 'R']) { const w = k === 'R' ? this.wR : this.wL; if (w > .05) { const p = rig.palmPos(k), n = rig.palmNormal(k), d = [0, 1, 2].map(c => clamp((this.p[c] - n[c] * BR - p[c]) * w, -lim, lim)); this.shift(k, d); } }
    }
    for (let c = 0; c < 3; c++) this.v[c] = (this.p[c] - pr[c]) / Math.max(dt, 1e-3); this.spin(dt); this.fingers(dt);
  }
  next(i) { const a = this.an, db = a.db, c = db.clips[db.clipOf[i]]; let n = db.nextCat[i]; let h; if (db.inHand[i]) { const lf = i - c.s; let k = 0; while (k < c.ev.length && lf >= c.ev[k][2]) k++; const e = c.ev[k + 1]; h = e ? (e[0] ? 1 : -1) * (a.m ? -1 : 1) : this.h; if (!e) n = 8; } else h = db.hand[i] * (a.m ? -1 : 1); return { t: clamp(n > 100 ? 8 : n, 5, 18) / 30 / clamp(a.rate, .8, 1.3), h }; }
  shift(k, d) { const r = this.an.rig, w = r.bp(r.arm[k].w); r.armIK(k, [w[0] + d[0], w[1] + d[1], w[2] + d[2]], null, 1); }
  spin(dt) { const r = BR, wx = this.v[2] / r, wz = -this.v[0] / r, k = this.air ? .8 : .25, a = [wx * dt * k, 0, wz * dt * k], q = [0, 0, 0, 1]; qexp(q, a); qmul(this.q, q, this.q); qnorm(this.q); }
  releaseHands(dt) { this.wL = this.wR = 0; this.fingers(dt); }
  fingers(dt) { const A = this.air; for (const k of ['L', 'R']) { const s = k === 'R' ? 1 : -1, w = k === 'R' ? this.wR : this.wL, on = this.mode !== 'none' && ((!A && w > .3) || (A && A.h === s && A.T - A.t < .12)); const c = on ? (this.mode === 'dribble' ? 17 : 24) : 26, sp = on ? 9 : 1; this.grip[k] = lerp(this.grip[k], c, damp(.05, dt)); const g = this['sp' + k] = lerp(this['sp' + k] || 0, sp, damp(.05, dt)); this.an.rig.setFingers(k, this.grip[k], g, on ? 8 : 16); } }
  // 모션 매칭에 넘길 드리블 위상
  phase() { if (this.mode !== 'dribble') return null; const a = this.an, i = Math.floor(a.f), db = a.db; if (this.air) return { v: .5 + .5 * clamp(this.air.t / this.air.T, 0, .98), inHand: 0, h: this.air.h, eta: this.air.T - this.air.t }; const o = i * 2 * 38 + 34; let v = Math.atan2(db.F[o + 1], db.F[o]) / 6.2832; if (v < 0) v += 1; if (!db.inHand[i] || v > .5) v = v > .5 && v < .8 ? .48 : .1; return { v, inHand: 1, h: this.h, held: this.held || 0 }; }
}
