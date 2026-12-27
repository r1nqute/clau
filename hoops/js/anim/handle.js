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
  constructor(an) { this.an = an; this.ghost = new Rig(an.rig.meta); this.p = [0, 1, 0]; this.v = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.w = [0, 0, 0]; this.mode = 'none'; this.air = null; this.o = [0, 0, 0]; this.h = 1; this.wL = 0; this.wR = 0; this.wLt = 0; this.wRt = 0; this.on = () => { }; this.s = { L: new Float64Array(88) }; this.route = null; this.grip = { L: 20, R: 20 }; this.ikO = { L: [0, 0, 0], R: [0, 0, 0] }; this.ikV = { L: [0, 0, 0], R: [0, 0, 0] }; this.gw = { L: 0, R: 0 }; this.end = { L: { p: [0, 0, 0], v: [0, 0, 0], n: 0 }, R: { p: [0, 0, 0], v: [0, 0, 0], n: 0 } }; }
  // 앞으로 df 프레임 뒤 손바닥 위치 예측
  predict(df, h, out, eta = 0) {
    const a = this.an, db = a.db, r = [0, 0, 0], E = a.act, f = E ? a.mapF(E.clip, E.map, E.t + eta) : a.f + df; db.rel(a.f, f, a.m, r); if (E) { r[0] *= E.scale ?? 1; r[1] *= E.scale ?? 1; r[2] *= E.yawScale ?? 1; } const k = a.leg, c = Math.cos(a.yaw), s = Math.sin(a.yaw); const b = a.ctlRef, t = df / 30 / Math.max(.5, a.rate); let x = a.x + (r[0] * c + r[1] * s) * k, z = a.z + (-r[0] * s + r[1] * c) * k; const yaw = a.yaw + r[2]; if (b && !a.act) { x = lerp(x, b.x + b.vx * t, .45); z = lerp(z, b.z + b.vz * t, .45); }
    const P = this.s; db.sample(f, a.m, P); const L = P.L, q = [0, 0, 0, 1], cy = Math.cos(yaw), sy = Math.sin(yaw); qyaw(q, yaw); qmul(L, q, L.slice(0, 4), 0, 0, 0); this.ghost.pose(L, [x + (P.dx * cy + P.dz * sy) * k, P.y * k + a.rig.ankle - a.low * k * .6, z + (-P.dx * sy + P.dz * cy) * k]); const kk = h > 0 ? 'R' : 'L', n = this.ghost.palmNormal(kk); this.ghost.palmPos(kk, out); out[0] += n[0] * BR; out[1] += n[1] * BR; out[2] += n[2] * BR; out[1] = Math.max(out[1], .34); return out;
  }
  dribble() { if (this.mode === 'dribble') return; const a = this.an, i = Math.floor(a.f), db = a.db; this.mode = 'dribble'; const h = db.hand[i] * (a.m ? -1 : 1) || this.h; this.wLt = h > 0 ? 0 : 1; this.wRt = h > 0 ? 1 : 0; this.h = h; this.air = null; }
  reset() { for (const k of ['L', 'R']) { this.end[k].n = 0; this.ikO[k].fill(0); this.ikV[k].fill(0); this.gw[k] = 0; } }
  take(p, pick = 0) { this.pick = pick; this.p = p.slice(); this.mode = 'hold'; this.air = null; this.o = null; this.wL = this.wR = .5; this.wLt = this.wRt = 1; this.an.holding = true; }
  two() { this.catchTo(); this.mode = 'two'; this.wLt = this.wRt = 1; }
  one(h, other = 0) { this.catchTo(); this.mode = 'one'; this.h = h; this.wLt = h < 0 ? 1 : other; this.wRt = h > 0 ? 1 : other; }
  free() { this.mode = 'none'; this.air = null; this.wLt = this.wRt = 0; }
  catchTo() { if (this.air || this.mode === 'none') { this.o = null; this.air = null; } }
  release(T, h2, via) { const a = this.an, to = [0, 0, 0]; this.predict(T * 30 * a.rate, h2, to, T); const y1 = clamp(to[1], .36, 1.5); T = clamp(T, .2, .62); const s = solveBounce(this.p[1], y1, T); this.air = { ...s, t: 0, h: h2, from: this.p.slice(), to, B: null, via: via || (h2 !== this.h ? 'front' : null), x: this.p[0], z: this.p[2], hit: false }; this.h0 = this.h; }
  // 동작이 시작될 때 공이 아직 튀는 중이면 남은 시간을 T 안으로 당긴다(지금 자리와 높이는 그대로)
  hurry(T) {
    const A = this.air; if (!A) return; const left = A.T - A.t; T = Math.max(T, left * .55); if (left <= T) return; const y = this.p[1], y1 = Math.max(BR + .2, A.to[1]); let N;
    if (A.t < A.t1) { N = solveBounce(y, y1, T); N.hit = false; } else { const v = (y1 - y) / T + G * T / 2, vb = Math.sqrt(Math.max(.01, v * v + 2 * G * (y - BR))); N = { y0: y, v: 0, vb, t1: -(vb - v) / G, T, hit: true }; }
    this.air = { ...A, ...N, t: 0, via: null, from: this.p.slice() };
  }
  target(o) {                                             // 두 손(또는 한 손)이 만드는 공의 자리
    const r = this.an.rig, w = this.wL + this.wR || 1, p = [0, 0, 0], n = [0, 0, 0]; o[0] = o[1] = o[2] = 0; for (const [k, wk] of [['L', this.wL], ['R', this.wR]]) if (wk > 0) { r.palmPos(k, p); r.palmNormal(k, n); for (let c = 0; c < 3; c++) o[c] += (p[c] + n[c] * BR) * wk / w; } return o;
  }
  // 뼈대 계산이 끝난 뒤 매 프레임
  step(dt) {
    if (this.mode === 'none') { this.releaseHands(dt); return; } const a = this.an, db = a.db, rig = a.rig, i = clamp(Math.floor(a.f), 0, db.n - 1), pr = this.p.slice(), T = [0, 0, 0]; this.wL = lerp(this.wL, this.wLt, damp(.035, dt)); this.wR = lerp(this.wR, this.wRt, damp(.035, dt)); if (this.wL < .02 && !this.wLt) this.wL = 0; if (this.wR < .02 && !this.wRt) this.wR = 0; a.sync = 0;
    if (a.act && a.act.ball) { const w = a.act.ball(a.act.t); this.wLt = w.wL || 0; this.wRt = w.wR || 0; if (this.mode !== 'act') { this.mode = 'act'; if (!this.air) this.o = null; } } else if (this.mode === 'act') { this.mode = 'hold'; this.wLt = this.wRt = 1; }
    if (this.mode === 'hold' && !a.act) { this.wLt = this.wRt = 1; a.holding = true; if (!(this.pick > 0) && a.set === 'D' && !db.two[i] && db.clips[db.clipOf[i]].k === 'D') { this.mode = 'dribble'; a.holding = false; this.h = db.hand[i] * (a.m ? -1 : 1); this.wLt = this.h < 0 ? 1 : 0; this.wRt = this.h > 0 ? 1 : 0; this.held = .2; } } else a.holding = false;
    if (this.mode === 'hold' && !this.air) { const c = Math.cos(a.yaw), s = Math.sin(a.yaw), x = (this.p[0] - a.x) * c - (this.p[2] - a.z) * s; this.wRt = 1 - smooth(.18, .42, x); this.wLt = 1 - smooth(.18, .42, -x); }   // 한쪽으로 멀면 가까운 손이 먼저 잡는다
    if (this.mode === 'dribble' || this.air) {
      const h = db.hand[i] * (a.m ? -1 : 1);
      if (!this.air) { this.held = (this.held || 0) + dt;  // 손에 닿아 있음
        if (!db.inHand[i] || h !== this.h || db.nextRel[i] < .5) { if (h !== 0) { const e = this.next(i); this.release(e.t, e.h, this.route); this.route = null; } }
      } else {
        const A = this.air; A.t += dt; const eta = A.T - A.t; const e = this.mode === 'dribble' && !db.inHand[i] && h ? db.nextCat[i] - (a.f - i) : null; if (e !== null && e < 40 && eta > .03) { a.sync = clamp(e / 30 / eta, .72, 1.45); if (h !== A.h && e > 1) A.h = h; } else if (e === null && eta > .05 && !a.act) a.sync = .75;
        if (eta > .015) { const to = [0, 0, 0], pl = a.act && a.act.ballAt; if (pl) { const g = pl(a.act.t + eta), b = a.ctlRef, c = Math.cos(a.yaw), s = Math.sin(a.yaw); to[0] = a.x + b.vx * eta + g[0] * c + g[2] * s; to[1] = a.root[1] + g[1]; to[2] = a.z + b.vz * eta - g[0] * s + g[2] * c; } else this.predict(Math.max(0, eta * 30 * a.rate), A.h, to, Math.max(0, eta)); const q = damp(.03, dt), E = this.end[A.h > 0 ? 'R' : 'L'], near = E.n > 3 ? .8 * smooth(.11, .02, eta) : 0; for (let c = 0; c < 3; c++) { A.to[c] = lerp(A.to[c], to[c], q); if (near > 0) A.to[c] = lerp(A.to[c], E.p[c] + E.v[c] * eta, near * damp(.02, dt)); }
          if (A.hit && A.T > A.t1 + .05) { const dv = (A.to[1] - bounceY(A, A.T)) / (A.T - A.t1); A.vb += clamp(dv * damp(.035, dt), -9 * dt, 9 * dt); } }
        const tb = A.t1; if (!A.hit && A.t >= tb && A.T - tb > .05) { const u = A.T - tb; A.vb = clamp((A.to[1] - BR + G * u * u / 2) / u, A.vb * .72, A.vb * 1.3); }
        const y = bounceY(A, Math.min(A.t, A.T)); let gx = A.to[0], gz = A.to[2], rem = eta;
        if (A.via && A.t < tb) { const c = Math.cos(a.yaw), s = Math.sin(a.yaw), f = A.via === 'back' ? -.36 : A.via === 'legs' ? .02 : .30, u = tb / A.T, mx = lerp(A.from[0], A.to[0], u), mz = lerp(A.from[2], A.to[2], u), d = (mx - a.x) * s + (mz - a.z) * c; gx = mx + s * (f - d) * .8; gz = mz + c * (f - d) * .8; rem = tb - A.t; }
        const k = rem > dt ? dt / rem : 1; A.x += (gx - A.x) * k; A.z += (gz - A.z) * k; this.p[0] = A.x; this.p[1] = Math.max(BR, y); this.p[2] = A.z; if (!A.hit && A.t >= tb) { A.hit = true; this.on('bounce', this.p, A.v); }
        if (eta <= 0) { this.h = A.h; this.air = null; this.held = 0; this.o = null; if (this.mode === 'dribble') { this.wLt = this.h < 0 ? 1 : 0; this.wRt = this.h > 0 ? 1 : 0; } this.wL = this.h < 0 ? 1 : 0; this.wR = this.h > 0 ? 1 : 0; this.on('catch', this.p); }
      }
    }
    // 손 IK: 잡기 직전에는 손이 공을 맞으러 간다
    for (const k of ['L', 'R']) { const sd = k === 'R' ? 1 : -1, W = k === 'R' ? this.wR : this.wL, A = this.air, O = this.ikO[k]; let near = 0; if (A && A.h === sd) near = smooth(.20, .04, A.T - A.t); if (near > 0) { const p = rig.palmPos(k), n = rig.palmNormal(k), u = smooth(.06, 0, A.T - A.t), yT = bounceY(A, A.T); this.lead(k, dt, [0, 1, 2].map(c => (lerp(c === 1 ? yT : A.to[c], this.p[c], u) - n[c] * BR - p[c]) * near), lerp(.03, .006, near)); } else if (this.air || this.mode === 'dribble') this.lead(k, dt, null, .035); void W; void O; }
    if (!this.air) {
      this.target(T); if (!this.o) this.o = [this.p[0] - T[0], this.p[1] - T[1], this.p[2] - T[2]]; const pk = clamp((this.pick || 0) / .16, 0, 1), e = Math.pow(2, -dt / lerp(.035, .10, pk)), lim = .3 + pk; this.pick = Math.max(0, (this.pick || 0) - dt); for (let c = 0; c < 3; c++) { this.o[c] *= e; this.p[c] = T[c] + this.o[c]; } this.p[1] = Math.max(BR, this.p[1]);
      for (const k of ['L', 'R']) { const w = this.mode === 'dribble' ? 0 : k === 'R' ? this.wR : this.wL; if (w > .05) this.grab(k, dt, w); else this.gw[k] = 0; }
    }
    for (let c = 0; c < 3; c++) this.v[c] = (this.p[c] - pr[c]) / Math.max(dt, 1e-3); this.spin(dt); this.fingers(dt);
  }
  next(i) { const a = this.an, db = a.db, c = db.clips[db.clipOf[i]]; let n = db.nextCat[i]; let h; if (db.inHand[i]) { const lf = i - c.s; let k = 0; while (k < c.ev.length && lf >= c.ev[k][2]) k++; const e = c.ev[k + 1]; h = e ? (e[0] ? 1 : -1) * (a.m ? -1 : 1) : this.h; if (!e) n = 8; } else h = db.hand[i] * (a.m ? -1 : 1); return { t: clamp(n > 100 ? 8 : n, 5, 18) / 30 / clamp(a.rate, .8, 1.3), h }; }
  // 공을 쥐는 손. 가까우면 그대로 붙고, 멀면 팔을 둥글게 돌려 짧은 시간에 가져온다
  grab(k, dt, w) {
    const r = this.an.rig, p = r.palmPos(k), n = r.palmNormal(k), W = r.bp(r.arm[k].w), d = [0, 1, 2].map(c => this.p[c] - n[c] * BR - p[c]), l = Math.hypot(...d); this.gw[k] = Math.min(1, this.gw[k] + dt / lerp(.05, .17, smooth(.08, .40, l))); const g = smooth(0, 1, this.gw[k]) * Math.min(1, w * 1.05); if (l > .002) r.reachArm(k, [W[0] + d[0], W[1] + d[1], W[2] + d[2]], null, g, this.snatch() ? 1 : smooth(.10, .34, l));
  }
  // 팔을 다듬은 뒤의 마무리: 쥔 공은 마지막 손 자리에 놓고, 두 손을 공 겉면에 맞춘다
  settle(dt) {
    this.fix(); for (const k of ['L', 'R']) { const E = this.end[k], r = this.an.rig, p = r.palmPos(k), n = r.palmNormal(k); for (let c = 0; c < 3; c++) { const q = p[c] + n[c] * BR; E.v[c] = E.n ? lerp(E.v[c], (q - E.p[c]) / Math.max(dt, 1e-3), .5) : 0; E.p[c] = q; } E.n++; }
  }
  fix() {
    if (this.mode === 'none' || this.air) return; const dr = this.mode === 'dribble', air = this.snatch(), at = k => (k === 'R' ? this.wR : this.wL) * (dr ? smooth(0, .07, this.held || 0) : smooth(0, 1, this.gw[k])), a = at('L'), b = at('R'), w = this.wL + this.wR, g = w > .01 ? Math.min(1, (a + b) / w) : 0; if (g < .01) return; const T = [0, 0, 0], r = this.an.rig, l = this.wL, m = this.wR; this.wL = a; this.wR = b; this.target(T); this.wL = l; this.wR = m;
    for (let c = 0; c < 3; c++) this.p[c] = lerp(this.p[c], T[c] + (this.o ? this.o[c] : 0), g); this.p[1] = Math.max(BR, this.p[1]); if (dr) return;
    if (air || this.mode === 'hold') {      // 가슴 앞에 든 공이 몸통을 파고들지 않게
      const A = r.bp(r.arm.L.u1), B = r.bp(r.arm.R.u1), y = this.an.root[1], c = Math.cos(this.an.yaw), s = Math.sin(this.an.yaw), X = this.an.x, Z = this.an.z, loc = (x, z) => [(x - X) * c - (z - Z) * s, (x - X) * s + (z - Z) * c], C = loc((A[0] + B[0]) / 2, (A[2] + B[2]) / 2), h = (A[1] + B[1]) / 2 - y, q = loc(this.p[0], this.p[2]), gy = this.p[1] - y, k = clamp(gy / Math.max(.2, h), 0, 1.25), pen = C[1] * k + .29 * (1 - smooth(h + .12, h + .42, gy)) * smooth(.62, .30, Math.abs(q[0] - C[0] * k)) - q[1]; if (pen > 0) { this.p[0] += s * pen * g; this.p[2] += c * pen * g; }
    }
    for (const [k, x] of [['L', a], ['R', b]]) if (x > .05) { const p = r.palmPos(k), n = r.palmNormal(k), W = r.bp(r.arm[k].w), d = [0, 1, 2].map(c => (this.p[c] - n[c] * BR - p[c]) * Math.min(1, x * 1.05)), l = Math.hypot(...d); if (l > .002) r.reachArm(k, [W[0] + d[0], W[1] + d[1], W[2] + d[2]], null, 1, air ? x : smooth(.10, .34, l)); }
  }
  // 공중에서 낚아챈 공(리바운드·블락)인가: 원래 동작에 공 잡은 팔이 없으므로 팔꿈치 방향을 새로 정한다
  snatch() { const a = this.an.act; return !!a && !a.ball; }
  // 공 쪽으로 옮기는 손: 목표가 갑자기 생기거나 사라져도 손은 짧게 따라붙고 짧게 풀린다
  lead(k, dt, d, half) {
    const O = this.ikO[k], V = this.ikV[k], y = 1.3863 / half, e = Math.exp(-y * dt); let on = 0; for (let c = 0; c < 3; c++) { const g = d ? d[c] : 0, j0 = O[c] - g, j1 = V[c] + j0 * y; O[c] = e * (j0 + j1 * dt) + g; V[c] = e * (V[c] - j1 * y * dt); on += Math.abs(O[c]); } if (on > .002) this.shift(k, O);
  }
  shift(k, d) { const r = this.an.rig, w = r.bp(r.arm[k].w), l = Math.hypot(d[0], d[1], d[2]), g = l > .45 ? .45 / l : 1; r.reachArm(k, [w[0] + d[0] * g, w[1] + d[1] * g, w[2] + d[2] * g], null, 1, smooth(.12, .34, l)); }
  spin(dt) { const r = BR, wx = this.v[2] / r, wz = -this.v[0] / r, k = this.air ? .8 : .25, a = [wx * dt * k, 0, wz * dt * k], q = [0, 0, 0, 1]; qexp(q, a); qmul(this.q, q, this.q); qnorm(this.q); }
  releaseHands(dt) { this.wL = this.wR = 0; for (const k of ['L', 'R']) { this.gw[k] = 0; this.lead(k, dt, null, .035); } this.fingers(dt); }
  fingers(dt) { const A = this.air; for (const k of ['L', 'R']) { const s = k === 'R' ? 1 : -1, w = k === 'R' ? this.wR : this.wL, on = this.mode !== 'none' && ((!A && w > .3) || (A && A.h === s && A.T - A.t < .12)); const act = this.an.act, hook = act && act.grab && (act.two2 || act.shot === k) ? act.grab(act.t) : 0, c = on ? (this.mode === 'dribble' ? 17 : 24) : lerp(26, 54, hook), sp = on ? 9 : 1; this.grip[k] = lerp(this.grip[k], c, damp(.05, dt)); const g = this['sp' + k] = lerp(this['sp' + k] || 0, sp, damp(.05, dt)); this.an.rig.setFingers(k, this.grip[k], g, on ? 8 : lerp(16, 30, hook)); } }
  // 모션 매칭에 넘길 드리블 위상
  phase() { if (this.mode !== 'dribble') return null; const a = this.an, i = Math.floor(a.f), db = a.db; if (this.air) return { v: .5 + .5 * clamp(this.air.t / this.air.T, 0, .98), inHand: 0, h: this.air.h, eta: this.air.T - this.air.t }; const o = i * 2 * 38 + 34; let v = Math.atan2(db.F[o + 1], db.F[o]) / 6.2832; if (v < 0) v += 1; if (!db.inHand[i] || v > .5) v = v > .5 && v < .8 ? .48 : .1; return { v, inHand: 1, h: this.h, held: this.held || 0 }; }
}
