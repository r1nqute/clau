// 한 선수의 움직임: 모션 매칭 이동 + 정해진 동작(액션) + 관성 전환 + 발 고정 + 손 IK
import { qmul, qmulinv, qinvmul, qrot, qirot, qyaw, qlog, qexp, qnorm, qslerp, qnlerp, qaxis, qarc, qpow, qlook, wrap, clamp, sat, lerp, smooth, damp, hypot2, PI } from '../core/math.js';
import { J, JPAR } from './skel.js';
import { NF, TT, FT, FD, FF, FV, FH, FA, FB, FP, FS, FR } from './db.js';
const LN2 = Math.LN2, N = 22;
export const HV = .13, HY = .11;          // 속도·방향이 목표로 다가가는 반감기(초). game/body.js와 같은 값을 쓴다
const UP = new Float32Array(N); for (const [k, v] of Object.entries({ spineA: .25, spineB: .55, chest: .85, neck: 1, head: 1, clavL: 1, armL: 1, foreL: 1, handL: 1, clavR: 1, armR: 1, foreR: 1, handR: 1 })) UP[J[k]] = v;
export const MASK = { up: UP, armR: Float32Array.from(UP, (v, i) => i >= 10 && i <= 13 ? 1 : 0), armL: Float32Array.from(UP, (v, i) => i >= 6 && i <= 9 ? 1 : 0), arms: Float32Array.from(UP, (v, i) => i >= 6 && i <= 13 ? 1 : 0) };
const W0 = new Float32Array(NF).fill(1); { const s = (a, n, v) => { for (let i = 0; i < n; i++) W0[a + i] = v; }; s(FT, 6, 1.15); s(FD, 6, 1.0); s(FF, 6, .8); s(FV, 6, .75); s(FH, 3, .9); s(FA, 6, .28); s(FB, 1, .35); s(FP, 2, 1.5); s(FS, 1, 0); s(FR, 1, .25); }
const W1 = W0.slice(); W1[FP] = W1[FP + 1] = 0; const W2 = W1.slice(); W2[FB] = 1.5;
// 무릎(1)과 팔꿈치(2 왼쪽, 3 오른쪽)는 한쪽으로만 굽는다
const HINGE = new Uint8Array(N); HINGE[J.shinL] = HINGE[J.shinR] = 1; HINGE[J.foreL] = 2; HINGE[J.foreR] = 3;
function hinge(q, k) { const v = [0, 0, 0]; qlog(v, q); if (k === 1) { v[0] = Math.max(v[0], .04); v[1] = v[2] = 0; } else { const s = k === 2 ? -1 : 1; v[0] = 0; v[1] = s * Math.max(v[1] * s, .03); } qexp(q, v); }
export class Animator {
  constructor(db, rig) {
    this.db = db; this.rig = rig; this.leg = rig.leg; this.f = 0; this.m = 0; this.rate = 1; this.set = 'N'; this.hand = 1; this.x = 0; this.z = 0; this.yaw = 0; this.tS = 0; this.act = null; this.time = 0;
    this.P = { L: new Float64Array(88), y: 0, dx: 0, dz: 0, ct: 0 }; this.P2 = { L: new Float64Array(88), y: 0, dx: 0, dz: 0, ct: 0 }; this.pL = new Float64Array(88); this.O = new Float64Array(88); this.oq = new Float64Array(66); this.ov = new Float64Array(66); this.op = [0, 0, 0]; this.opv = [0, 0, 0];
    this.lastL = new Float64Array(88); this.lastV = new Float64Array(66); this.lastH = [0, 0, 0]; this.lastHV = [0, 0, 0]; this.half = .085; this.lift = 0; this.liftV = 0; this.q = new Float32Array(NF); this.has = false;
    this.feet = ['L', 'R'].map(k => ({ k, lock: false, p: [0, 0, 0], o: [0, 0, 0], v: [0, 0, 0], w: 0 })); this.low = 0; this.lowT = 0; this.lookW = 0; this.lookT = [0, 1.6, 0]; this.gaze = [0, 0]; this.lean = [0, 0]; this.give = [0, 0]; this.giveV = [0, 0]; this.giveT = [0, 0]; this.leanV = [0, 0]; this.leanT = [0, 0]; this.drop = 0; this.req = null; this.commit = 0; this.setT = -9; this.rvx = this.rvz = this.cvx = this.cvz = 0; this.tail = { L: this.armTail(), R: this.armTail() }; this.tail2 = { L: this.armTail(), R: this.armTail() }; this.tail3 = { L: this.armTail(), R: this.armTail() }; this.twist = 0;
    this.hik = { L: { w: 0, p: [0, 0, 0], q: null }, R: { w: 0, p: [0, 0, 0], q: null } }; this.stat = { search: 0, trans: 0 };
  }
  place(x, z, yaw, clip = '78_25', t = .2, m = 0) { this.x = x; this.z = z; this.yaw = yaw; this.f = this.db.at(clip, t); this.m = m; this.has = false; this.act = null; this.rvx = this.rvz = this.cvx = this.cvz = 0; this.oq.fill(0); this.ov.fill(0); this.op = [0, 0, 0]; this.opv = [0, 0, 0]; for (const F of this.feet) { F.lock = false; F.o.fill(0); F.v.fill(0); } for (const T of [this.tail, this.tail2, this.tail3]) for (const k of ['L', 'R']) { const A = T[k]; A.on = A.pend = false; A.o.fill(0); A.v.fill(0); } }
  // 지금 틀고 있는 자세에서 (f,m)으로 끊김 없이 넘어간다
  jump(f, m, half) {
    this.f = f; this.m = m; this.stat.trans++; if (half) this.half = half; if (!this.has) return;
    this._blendTo = 1;                                     // 다음 표본에서 차이를 관성 오프셋으로 넘긴다
  }
  inertia(P, dt) {
    const L = P.L, O = this.O, a = [0, 0, 0, 1], v = [0, 0, 0], v2 = [0, 0, 0], fresh = this._blendTo && this.has && this.time - (this.blendT ?? -9) > .06, h = [P.dx * this.leg, P.y * this.leg, P.dz * this.leg];
    if (this._blendTo && this.has) { this.blendT = this.time;
      const nv = this._nv || (this._nv = new Float64Array(66)); this.velOf(nv, dt);
      for (let j = 0; j < N; j++) { const g = Math.min(1, 11 / (Math.hypot(this.lastV[j * 3], this.lastV[j * 3 + 1], this.lastV[j * 3 + 2]) || 1)); for (let c = 0; c < 3; c++) { this.lastV[j * 3 + c] *= g; v[c] = this.lastV[j * 3 + c] * dt; } qexp(a, v); qmul(a, a, O, 0, 0, j * 4); qmulinv(a, a, L, 0, 0, j * 4); qlog(v, a); for (let c = 0; c < 3; c++) { this.oq[j * 3 + c] = v[c]; this.ov[j * 3 + c] = clamp(this.lastV[j * 3 + c] - nv[j * 3 + c], -11, 11); } }
      for (let c = 0; c < 3; c++) { this.op[c] = this.lastH[c] + this.lastHV[c] * dt - h[c]; this.opv[c] = clamp(this.lastHV[c] - this._nh[c], -4, 4); }
    }
    this._blendTo = 0;      // 이어받은 프레임은 이미 한 걸음 나아간 자세라서 줄이지 않는다
    const y = 2 * LN2 / this.half, e = Math.exp(-y * dt); if (!fresh) for (let i = 0; i < 66; i++) { const j1 = this.ov[i] + this.oq[i] * y; this.oq[i] = e * (this.oq[i] + j1 * dt); this.ov[i] = e * (this.ov[i] - j1 * y * dt); }
    if (!fresh) for (let c = 0; c < 3; c++) { const j1 = this.opv[c] + this.op[c] * y; this.op[c] = e * (this.op[c] + j1 * dt); this.opv[c] = e * (this.opv[c] - j1 * y * dt); }
    for (let j = 0; j < N; j++) { qexp(a, this.oq, 0, j * 3); qmul(a, a, L, 0, 0, j * 4); qnorm(a); if (HINGE[j]) hinge(a, HINGE[j]); if (this.has) { const b = this._b || (this._b = [0, 0, 0, 1]); qmulinv(b, a, O, 0, 0, j * 4); qlog(v2, b); for (let c = 0; c < 3; c++) this.lastV[j * 3 + c] = lerp(this.lastV[j * 3 + c], v2[c] / Math.max(dt, 1e-3), .6); } for (let c = 0; c < 4; c++) O[j * 4 + c] = a[c]; }
    for (let c = 0; c < 3; c++) { const n = h[c] + this.op[c]; if (this.has) this.lastHV[c] = lerp(this.lastHV[c], (n - this.lastH[c]) / Math.max(dt, 1e-3), .6); this.lastH[c] = n; } this.has = true;
  }
  velOf(o, dt) {                                           // 새 클립에서의 관절 각속도와 골반 속도
    const A = this.P2, B = this._B || (this._B = { L: new Float64Array(88), y: 0, dx: 0, dz: 0, ct: 0 }), s = 1 / 30, a = [0, 0, 0, 1], v = [0, 0, 0]; this.raw(this.f, A); this.raw(this.f + 1, B); for (let j = 0; j < N; j++) { qmulinv(a, B.L, A.L, 0, j * 4, j * 4); qlog(v, a); for (let c = 0; c < 3; c++) o[j * 3 + c] = v[c] / s * this.rate; } this._nh = [(B.dx - A.dx) * this.leg / s, (B.y - A.y) * this.leg / s, (B.dz - A.dz) * this.leg / s];
  }
  raw(f, P) { this.db.sample(f, this.m, P); }
  // ---- 이동: 모션 매칭 ----
  query(ctl) {
    const q = this.q, db = this.db, o = (clamp(Math.round(this.f), 0, db.n - 1) * 2 + (this.m ? 1 : 0)) * NF; for (let k = 0; k < NF; k++) q[k] = db.F[o + k]; const cs = Math.cos(this.yaw), sn = Math.sin(this.yaw), kv = LN2 / HV, ky = LN2 / HY;
    for (let i = 0; i < 3; i++) { const t = TT[i] / 30, e = (1 - Math.exp(-kv * t)) / kv, x = ctl.x - this.x + ctl.dvx * t + (ctl.vx - ctl.dvx) * e, z = ctl.z - this.z + ctl.dvz * t + (ctl.vz - ctl.dvz) * e, y = wrap(ctl.dyaw + wrap(ctl.yaw - ctl.dyaw) * Math.exp(-ky * t) - this.yaw); q[FT + i * 2] = (x * cs - z * sn) / this.leg; q[FT + i * 2 + 1] = (x * sn + z * cs) / this.leg; q[FD + i * 2] = Math.sin(y); q[FD + i * 2 + 1] = Math.cos(y); }
    q[FB] = lerp(q[FB], ctl.stance || .88, ctl.set === 'G' ? .85 : .6); return q;
  }
  locomote(dt, ctl) {
    const db = this.db, c = db.clips[db.clipOf[Math.floor(this.f)]], D = ctl.set === 'D', stay = !D && 'NGS'.includes(this.set) && this.time - this.setT < .24, gd = stay ? this.set !== 'N' : ctl.set === 'G', still = stay ? this.set === 'S' : gd && Math.hypot(ctl.dvx, ctl.dvz) < .3 && Math.hypot(ctl.vx, ctl.vz) < .8 && Math.abs(wrap(ctl.dyaw - this.yaw)) < .45, set = still ? 'S' : D ? 'D' : gd ? 'G' : 'N', W = D ? W0 : gd ? W2 : W1; this.tS -= dt; this.commit -= dt; const end = this.f > c.e - 3 || (D && !db.ok[Math.floor(this.f)]) || (gd ? !db.guard[Math.floor(this.f)] : c.k !== set), turned = Math.hypot(ctl.dvx - (this._dx || 0), ctl.dvz - (this._dz || 0)) > 1.1 || Math.abs(wrap(ctl.dyaw - (this._dy || 0))) > .7; let force = end || this.set !== set || (this.req && !this.req.on);
    if (turned) { this.tS = Math.min(this.tS, .03); this._dx = ctl.dvx; this._dz = ctl.dvz; this._dy = ctl.dyaw; }
    if ((this.tS <= 0 && this.commit <= 0 && !(still && this.set === 'S')) || force) {
      this.tS = .1; this.stat.search++; const q = this.query(ctl), hand = this.handle && this.handle.phase() ? this.handle.phase().h : this.hand, rq = this.req, i0 = Math.round(this.f), ph = this.handle && this.handle.phase(); if (D && ph) { q[FP] = Math.cos(ph.v * 6.2832); q[FP + 1] = Math.sin(ph.v * 6.2832); }
      const spd = Math.hypot(ctl.dvx, ctl.dvz), pen = !D ? (f, m) => 0 : (f, m) => { const h = db.hand[f] * (m ? -1 : 1); const tw = db.two[f]; if (this.holding ? !tw : tw) return 1e9; if (h !== hand && !tw) return 1e9; if (tw) return 0; if (ph && db.inHand[f] !== ph.inHand) return 3; if (ph) { if (ph.inHand) { const u = ph.held + db.nextRel[f] / 30; if (u < .13) return 5; } else { const u = Math.abs(db.nextCat[f] / 30 - ph.eta); if (u > .05) return 0 + u * 14; } } if (rq) { if (!db.cross[f] || db.nextRel[f] > 14 || db.nextRel[f] < 2) return 60; return 0; } let p = db.ok[f] === 2 ? 0 : .5; if (db.cross[f] && db.nextRel[f] < 16) p += spd > 1.2 ? 2.2 : .7; return p; };
      const r = db.search(set, q, D && this.holding ? W1 : W, pen); let cur = 1e9; if (!force) cur = db.cost(i0, this.m, q, D && this.holding ? W1 : W) + pen(i0, this.m); if (r.f >= 0 && (force || r.c < cur * .84 - .12) && !(Math.abs(r.f - i0) < 4 && r.m === this.m && !end)) { this.jump(r.f, r.m, end && this.act ? .1 : undefined); this.lastCost = r.c; this.half = .085; }
      if (this.set !== set) this.setT = this.time; this.set = set; if (rq && !rq.on && r.f >= 0) { rq.on = true; this.commit = Math.min(.75, (db.nextRel[r.f] + 9) / 30); rq.f = r.f; }
    }
    if (this.req && this.req.on && this.commit <= 0) this.req = null;
  }
  // 매 프레임. ctl: 시뮬레이션 몸의 상태와 목표
  step(dt, ctl) {
    this.time += dt; this.ctlRef = ctl; const a0 = this.act, x0 = this.x, z0 = this.z; if (this.cvx || this.cvz) { const e = Math.exp(-dt / .038); this.x += this.cvx * .038 * (1 - e); this.z += this.cvz * .038 * (1 - e); this.cvx *= e; this.cvz *= e; if (Math.abs(this.cvx) + Math.abs(this.cvz) < .02) this.cvx = this.cvz = 0; } if (a0) { this.stepAction(dt, ctl); const a = this.act; if (a && a !== a0) { this.raw(this.f, this.P); if (a.y) this.P.y = a.y(0, this.P.y * this.leg, this) / this.leg; } } if (!this.act) { this.locomote(dt, ctl); this.pace(dt, ctl); const f1 = this.f + dt * 30 * this.rate, r = this._r || (this._r = [0, 0, 0]); this.db.rel(this.f, f1, this.m, r); this.moveRoot(r, this.leg); this.f = f1; this.pull(dt, ctl); this.raw(this.f, this.P); }
    this.rvx = (this.x - x0) / Math.max(dt, 1e-3); this.rvz = (this.z - z0) / Math.max(dt, 1e-3); this.finish(dt, ctl);
  }
  pace(dt, ctl) {                                          // 보폭 속도가 어긋난 만큼 재생 속도를 살짝 바꾼다
    const r = this._rp || (this._rp = [0, 0, 0]); this.db.rel(this.f - 3, this.f + 5, this.m, r); const vc = hypot2(r[0], r[1]) * this.leg / (8 / 30), vs = hypot2(ctl.vx, ctl.vz); let k = 1; if (vc > .7 && vs > .5) k = clamp(vs / vc, .86, 1.2); if (this.sync) k = clamp(this.sync, .72, 1.4); if (this.set === 'S') k = .10; this.rate += (k - this.rate) * damp(.06, dt);
  }
  moveRoot(r, k) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.x += (r[0] * c + r[1] * s) * k; this.z += (-r[0] * s + r[1] * c) * k; this.yaw = wrap(this.yaw + r[2]); }
  pull(dt, ctl) {                                          // 그림 몸을 판정 몸에 맞춰 끌어당긴다
    let ex = ctl.x - this.x, ez = ctl.z - this.z; const d = hypot2(ex, ez), sp = hypot2(ctl.vx, ctl.vz), k = damp(.24, dt), mx = (.12 + sp * .3) * dt; let s = d > 1e-5 ? Math.min(d * k, mx) / d : 0; const lim = .17 + sp * .02; if (ctl.follow !== 0 && d > 1e-5) { const g = damp(.22, dt); ctl.x -= ex * g; ctl.z -= ez * g; } if (d * (1 - s) > lim) s = Math.min(1 - lim / d, s + 5 * dt / d); this.x += ex * s; this.z += ez * s;
    const ey = wrap(ctl.yaw - this.yaw); let sy = ey * damp(.14, dt); const my = 5 * dt; sy = clamp(sy, -my, my); if (Math.abs(ey - sy) > .6) sy = ey - Math.sign(ey) * .6; this.yaw = wrap(this.yaw + sy);
  }
  // ---- 액션 ----
  // def: {clip, map:[[실제초, 클립초]...], m, half, root:'clip'|0~1, warp:{t,x,z,yaw}, y:'clip'|{t0,t1,h,…}, upper:{clip,map,mask,w}, ev:[[초, 이름]], on(이름), arms(anim,t)}
  play(def) {
    const a = this.act = { t: 0, ...def, i: 0, fired: 0 }; a.c = this.db.clip(a.clip); a.m = a.m || 0; a.len = a.map[a.map.length - 1][0]; const f = this.mapF(a.clip, a.map, 0); this.m = a.m; this.rate = this.slope(a.map, 0); this.jump(f, a.m, a.half || .1); this.half = a.half || .1; a.x0 = this.x; a.z0 = this.z; a.yaw0 = this.yaw; a.px = 0; a.pz = 0; a.py = 0; a.wx = 0; a.wz = 0; a.wy = 0; a.vy = 0; this.req = null; this.commit = 0; a.vx = a.vx || 0; a.vz = a.vz || 0;
    // 달리던 속도와 동작 첫 순간의 속도 차이는 발을 디디며 짧게 흡수한다
    const r = [0, 0, 0], h = 1 / 60, k = (a.scale ?? 1) * this.leg / h, c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.db.rel(f, this.mapF(a.clip, a.map, h), a.m, r); let dx = this.rvx - (r[0] * c + r[1] * s) * k - a.vx, dz = this.rvz - (-r[0] * s + r[1] * c) * k - a.vz; const l = hypot2(dx, dz), g = l > 6 ? 6 / l : 1; this.cvx = dx * g; this.cvz = dz * g;
    return a;
  }
  entry(clip, a, b, m, step = 1) {                       // 클립 구간 [a,b]초에서 지금 자세와 가장 가까운 시작점
    const db = this.db, i0 = clamp(Math.round(this.f), 0, db.n - 1), o = (i0 * 2 + (this.m ? 1 : 0)) * NF, f0 = Math.round(db.at(clip, a)), f1 = Math.round(db.at(clip, b)), c = db.clip(clip); let best = 1e9, bf = f0; for (let f = f0; f <= f1; f += step) { const w = (f * 2 + (m ? 1 : 0)) * NF; let s = 0; for (let k = FF; k < FA + 6; k++) { const d = (db.F[o + k] - db.F[w + k]) * W1[k] / db.sd[k]; s += d * d; } if (s < best) { best = s; bf = f; } } return { t: (c.t0 || 0) + (bf - c.s) / 30, c: best };
  }
  mapF(clip, map, t) { let i = 0; while (i < map.length - 2 && t >= map[i + 1][0]) i++; const a = map[i], b = map[i + 1], u = (t - a[0]) / Math.max(1e-4, b[0] - a[0]); return this.db.at(clip, a[1] + (b[1] - a[1]) * u); }
  slope(map, t) { let i = 0; while (i < map.length - 2 && t >= map[i + 1][0]) i++; return (map[i + 1][1] - map[i][1]) / Math.max(1e-4, map[i + 1][0] - map[i][0]); }
  // 지금(t)부터 목표 시각까지 클립을 따라가면 닿는 자리와 방향. 방향 보정(ey)을 섞어 돌면서 가는 길까지 계산한다
  ahead(a, t, ey, o) {
    const W = a.warp, T = W.t, s0 = W.t0 || 0, n = Math.max(3, Math.ceil((T - t) * 40)), r = this._ra || (this._ra = [0, 0, 0]), k = (a.scale ?? 1) * this.leg, b = 1 - smooth(s0, T, t); let f = this.mapF(a.clip, a.map, t), x = 0, z = 0, y = this.yaw, u = smooth(s0, T, t), cy = 0;
    for (let i = 1; i <= n; i++) { const q = t + (T - t) * i / n, g = this.mapF(a.clip, a.map, q), u1 = smooth(s0, T, q); this.db.rel(f, g, a.m, r); const c = Math.cos(y), s = Math.sin(y), dy = r[2] * (a.yawScale ?? 1); x += (r[0] * c + r[1] * s) * k; z += (-r[0] * s + r[1] * c) * k; cy += dy; y += dy + (b > 1e-4 ? ey * (u1 - u) / b : 0); u = u1; f = g; } o[0] = x; o[1] = z; o[2] = cy; return o;
  }
  stepAction(dt, ctl) {
    const a = this.act, r = this._r || (this._r = [0, 0, 0]); let rate = 1; if (a.hold && a.t >= a.hold.t && a.hold.on) { rate = 0; } const t0 = a.t, t1 = Math.min(a.len, t0 + dt * rate); a.t = t1;
    const f0 = this.mapF(a.clip, a.map, t0), f1 = this.mapF(a.clip, a.map, t1), k = (a.scale ?? 1) * this.leg; this.db.rel(f0, f1, a.m, r); if (f1 < f0) this.db.rel(f0, f1, a.m, r); r[2] *= a.yawScale ?? 1; this.moveRoot(r, k); this.f = f1; this.rate = this.slope(a.map, t1);
    if (a.vx || a.vz) { this.x += a.vx * dt; this.z += a.vz * dt; const d = Math.exp(-dt * (a.drag ?? 5)); a.vx *= d; a.vz *= d; }
    if (a.warp && t0 < a.warp.t) {       // 정해 둔 자리로: 매 프레임 남은 거리를 다시 재서 나눠 메운다(밀려나도 돌아온다)
      const W = a.warp, s0 = W.t0 || 0, u0 = smooth(s0, W.t, t0), q = u0 < 1 ? (smooth(s0, W.t, t1) - u0) / (1 - u0) : 1, t2 = Math.min(t1, W.t), o = this._ah || (this._ah = [0, 0, 0]); this.ahead(a, t2, 0, o); if (a.ey0 === undefined && W.yaw !== undefined) a.ey0 = wrap(W.yaw - (this.yaw + o[2])); let ey = 0; if (W.yaw !== undefined) { ey = W.yaw - (this.yaw + o[2]); ey = a.ey0 + wrap(ey - a.ey0); this.ahead(a, t2, ey, o); a.ey0 = ey * (1 - q); }
      const ex = W.x - (this.x + o[0]), ez = W.z - (this.z + o[1]); let mx = ex * q, mz = ez * q; const l = hypot2(mx, mz), lim = 9 * dt; if (l > lim) { mx *= lim / l; mz *= lim / l; } this.x += mx; this.z += mz; this.yaw = wrap(this.yaw + ey * q);
    }
    if (a.face) { const e = wrap(a.face() - this.yaw), g = clamp(e * damp(a.faceH || .12, dt), -9 * dt, 9 * dt) * (a.faceW ? a.faceW(t1) : 1); this.yaw = wrap(this.yaw + g); }
    if (a.sim && !a.free) this.pull(dt, ctl);
    this.raw(this.f, this.P); if (a.y) this.P.y = a.y(t1, this.P.y * this.leg, this) / this.leg;
    const u = a.upper; if (u) { const w = u.w ? u.w(t1) : 1; if (w > .001) { const P2 = this.P2; this.db.sample(this.mapF(u.clip, u.map, t1), u.m ?? a.m, P2); const M = u.mask || UP, L = this.P.L; for (let j = 0; j < N; j++) if (M[j] > 0) qslerp(L, L, P2.L, M[j] * w, j * 4, j * 4, j * 4); } }
    while (a.ev && a.fired < a.ev.length && t1 >= a.ev[a.fired][0]) { const e = a.ev[a.fired++]; a.on && a.on(e[1], this); if (this.act !== a) return; }
    if (t1 >= a.len && !(a.hold && a.hold.on)) { this.act = null; this.tS = 0; this.set = '-'; a.on && a.on('end', this); }
  }
  // ---- 마무리: 관성 -> 뼈대 -> 발 고정 -> 덧붙임 ----
  finish(dt, ctl) {
    const P = this.P, a = this.act; this.inertia(P, dt); const O = this.O, L = this.out || (this.out = new Float64Array(88)), yq = [0, 0, 0, 1], rig = this.rig; L.set(O); qyaw(yq, this.yaw); qmul(L, yq, O, 0, 0, 0); qnorm(L);
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), h = this.lastH, air = a && a.air ? a.air(a.t) : 0; const root = this.root = [this.x + h[0] * c + h[2] * s, h[1] + rig.ankle, this.z - h[0] * s + h[2] * c];
    this.additive(dt, L, yq, ctl); rig.pose(L, root);
    // 발: 닿아 있는 동안 자리를 지킨다
    const foot = this._foot || (this._foot = [{ t: [0, 0, 0], q: [0, 0, 0, 1] }, { t: [0, 0, 0], q: [0, 0, 0, 1] }]); let need = 0;
    this.feet.forEach((F, i) => {
      const B = rig.legb[F.k], A = rig.bp(B.f), T = rig.bp(B.t), g = foot[i]; rig.bq(B.f, g.q); const bits = P.ct >> (i * 2) & 3, con = bits && !air && !(a && a.noLock) ? 1 : 0, y = 2 * LN2 / .07, e = Math.exp(-y * dt);
      const sx = F.pt ? (T[0] - F.pt[0]) / dt : 0, sz = F.pt ? (T[2] - F.pt[2]) / dt : 0, sv = hypot2(sx, sz); F.pt = [T[0], T[1], T[2]]; if (!con) F.broke = false;
      if (con && !F.lock && !F.broke && sv < 1.1) { F.lock = true; F.n = (F.n | 0) + 1; F.p = [T[0] + F.o[0], rig.toeH, T[2] + F.o[2]]; F.age = 0; }
      if (F.lock) { F.age += dt; const dx = F.p[0] - T[0], dz = F.p[2] - T[2], d = hypot2(dx, dz); if (!con || d > .20) { F.lock = false; F.broke = con;  F.o = [dx, F.o[1], dz]; F.v = [0, 0, 0]; } else { F.o[0] = dx; F.o[2] = dz; } }
      if (!F.lock) for (const q of [0, 2]) { const j1 = F.v[q] + F.o[q] * y; F.o[q] = e * (F.o[q] + j1 * dt); F.v[q] = e * (F.v[q] - j1 * y * dt); }
      g.t[0] = A[0] + F.o[0]; g.t[1] = A[1]; g.t[2] = A[2] + F.o[2];
      // 바닥 뚫림 방지 + 접지: 발끝·뒤꿈치 높이
      const up = [0, 0, 0], fw = [0, 0, 0]; qrot(up, g.q, [0, 1, 0]); qrot(fw, g.q, [0, 0, 1]); const hy = g.t[1] - rig.ankle * up[1] - .055 * fw[1], ty = g.t[1] - rig.ankle * up[1] + .19 * fw[1], lo = Math.min(hy, ty); let ty2 = 0; if (lo < 0) ty2 = -lo; else if (con && lo < .06) ty2 = -lo; F.w = lerp(F.w, ty2, damp(.03, dt)); if (lo + F.w < 0) F.w = -lo; g.t[1] += F.w; g.con = con; g.lo = lo;
      if (con && bits & 2) { const q = [0, 0, 0, 1], w = [0, 0, 0, 1]; qarc(q, up, [0, 1, 0]); qpow(w, q, .6); const gq = g.q.slice(); qmul(g.q, w, gq); }
    });
    root[1] -= this.low * this.leg + this.drop; rig.pose(L, root); let over = 0; for (const [i, F] of this.feet.entries()) { const o = rig.legIK(F.k, foot[i].t, foot[i].q); if (foot[i].con || foot[i].lo < .02) over = Math.max(over, o); } this.drop = clamp(this.drop + (over > .001 ? over * .6 : -.25 * dt), 0, .09); this.footT = foot; if (a && a.arms) a.arms(this, a.t); if (this.over) this.over(this, dt); this.smoothArms(dt); this.low = lerp(this.low, this.lowT, damp(.12, dt));
  }
  armTail() { return { src: new Float64Array(16), sv: new Float64Array(12), out: new Float64Array(16), fv: new Float64Array(12), o: new Float64Array(12), v: new Float64Array(12), on: false, pend: false }; }
  // 최종 팔 자세가 한 프레임 만에 크게 꺾이면 그 차이를 이어받아 짧은 시간에 풀어 준다(관성 전환을 IK 뒤에서 한 번 더)
  smoothArms(dt, tail = this.tail) {
    const L = this.out, q = [0, 0, 0, 1], b = [0, 0, 0, 1], r = [0, 0, 0], th = .10 + 260 * dt * dt, y = 2 * LN2 / .055, e = Math.exp(-y * dt);
    for (const k of ['L', 'R']) {
      const A = tail[k], j0 = this.rig.arm[k].j; let jump = false, live = false; const nv = this._av || (this._av = new Float64Array(12));
      if (A.on) for (let i = 0; i < 4; i++) { qmulinv(q, L, A.src, 0, (j0 + i) * 4, i * 4); qlog(r, q); let d = 0; for (let c = 0; c < 3; c++) { nv[i * 3 + c] = r[c] / dt; d += (r[c] - A.sv[i * 3 + c] * dt) ** 2; } const m = (i === 3 ? 2 : 1) * (A.pend ? th + .5 : th); if (d > m * m) jump = true; }
      if (jump) { for (let i = 0; i < 4; i++) { const g = Math.min(1, 9 / (Math.hypot(A.fv[i * 3], A.fv[i * 3 + 1], A.fv[i * 3 + 2]) || 1)); for (let c = 0; c < 3; c++) { A.fv[i * 3 + c] *= g; r[c] = A.fv[i * 3 + c] * dt; } qexp(q, r); qmul(q, q, A.out, 0, 0, i * 4); qmulinv(q, q, L, 0, 0, (j0 + i) * 4); qlog(r, q); for (let c = 0; c < 3; c++) { A.o[i * 3 + c] = r[c]; A.v[i * 3 + c] = 0; } } A.pend = true; live = true; }
      else for (let i = 0; i < 12; i++) { if (A.pend) A.v[i] = clamp(A.fv[i] - nv[i], -16, 16); const j1 = A.v[i] + A.o[i] * y; A.o[i] = e * (A.o[i] + j1 * dt); A.v[i] = e * (A.v[i] - j1 * y * dt); if (Math.abs(A.o[i]) > .002) live = true; }
      if (!jump) A.pend = false;
      for (let i = 0; i < 4; i++) { const w = (j0 + i) * 4; for (let c = 0; c < 4; c++) A.src[i * 4 + c] = L[w + c]; if (live) { qexp(q, A.o, 0, i * 3); qmul(q, q, L, 0, 0, w); qnorm(q); for (let c = 0; c < 4; c++) L[w + c] = q[c]; } if (A.on) { qmulinv(b, L, A.out, 0, w, i * 4); qlog(r, b); for (let c = 0; c < 3; c++) A.fv[i * 3 + c] = r[c] / dt; } for (let c = 0; c < 4; c++) A.out[i * 4 + c] = L[w + c]; for (let c = 0; c < 3; c++) A.sv[i * 3 + c] = jump ? A.sv[i * 3 + c] * 0 : A.on ? nv[i * 3 + c] : 0; }
      A.on = true; if (live) { this.rig.arms(L, k); this.rig.fk(this.rig.armTree[k]); }
    }
  }
  additive(dt, L, yq, ctl) {
    // 몸통 기울임(가속·충돌·상대에게 바짝 붙어 허리 세우기)과 시선
    const k = 130, d = 17; for (const i of [0, 1]) { const acc = (this.leanT[i] - this.lean[i]) * k - this.leanV[i] * d; this.leanV[i] += acc * dt; this.lean[i] += this.leanV[i] * dt; } const ab = this.act && this.act.bend ? this.act.bend(this.act.t) : null; for (const i of [0, 1]) { this.giveV[i] += ((this.giveT[i] - this.give[i]) * 484 - this.giveV[i] * 44) * dt; this.give[i] += this.giveV[i] * dt; } this.tall = lerp(this.tall || 0, this.tallT || 0, damp(.045, dt)); let up = 0; if (this.tall > .004) { const g = [0, 0, 0, 1], u = [0, 0, 0]; for (let j = 0; j <= 3; j++) qmul(g, g, L, 0, 0, j * 4); qrot(u, g, [0, 1, 0]); up = -this.tall * Math.max(0, Math.atan2(u[0] * yq[1] * yq[3] * 2 + u[2] * (yq[3] * yq[3] - yq[1] * yq[1]), u[1]) + this.lean[0] - .17); }
    const lx = clamp(this.lean[0] + up + (ab ? ab[0] : 0), -.7, .7) + this.give[0], lz = clamp(this.lean[1] + (ab ? ab[1] : 0), -.6, .6) + this.give[1], a = [0, 0, 0, 1], b = [0, 0, 0, 1];
    if (Math.abs(lx) + Math.abs(lz) > .002) { qaxis(a, 1, 0, 0, lx * .5); qaxis(b, 0, 0, 1, -lz * .5); qmul(a, a, b); for (const j of [J.spineA, J.spineB]) qmul(L, a, L.slice(j * 4, j * 4 + 4), j * 4, 0, 0); }
    if (this.twist) { qaxis(a, 0, 1, 0, this.twist * .5); for (const j of [J.spineB, J.chest]) qmul(L, a, L.slice(j * 4, j * 4 + 4), j * 4, 0, 0); }
    if (this.lookW > .001) {       // 목과 머리를 보는 곳으로
      const rig = this.rig, g = [0, 0, 0, 1]; for (let j = 0; j <= 3; j++) qmul(g, g, L, 0, 0, j * 4); const hp = rig.GP, hi = rig.ix.head * 3, v = [this.lookT[0] - hp[hi], this.lookT[1] - hp[hi + 1] - .08, this.lookT[2] - hp[hi + 2]], u = [0, 0, 0]; qirot(u, g, v); const yw = clamp(Math.atan2(u[0], u[2]), -1.25, 1.25), pt = clamp(Math.atan2(-u[1], hypot2(u[0], u[2])), -.75, .7), kk = damp(.09, dt); if (hypot2(u[0], u[2]) > .15) { this.gaze[0] += (yw - this.gaze[0]) * kk; this.gaze[1] += (pt - this.gaze[1]) * kk; } const w = this.lookW, q = [0, 0, 0, 1], yaw = this.gaze[0], pit = this.gaze[1];
      qaxis(a, 0, 1, 0, yaw * .42); qaxis(b, 1, 0, 0, pit * .35); qmul(q, a, b); qslerp(L, L, q, w * .85, J.neck * 4, J.neck * 4, 0); qaxis(a, 0, 1, 0, yaw * .52); qaxis(b, 1, 0, 0, pit * .6); qmul(q, a, b); qslerp(L, L, q, w * .85, J.head * 4, J.head * 4, 0);
    }
  }
}
