// 경기: 공의 주인·슛 결과·블락·스틸·리바운드·몸싸움·규칙
import { clamp, lerp, sat, smooth, wrap, hypot2, rnd, rand, gauss, damp } from '../core/math.js';
import { Player } from './player.js'; import { touch, upright } from '../anim/contact.js'; import { CHARS } from './chars.js'; import { Ball, plan, aim } from '../sim/ball.js'; import { C, rimDist, isThree } from '../sim/court.js'; import * as M from './moves.js';
export const RULE = { target: 11, clock: 14 };
// 성공률: 능력치·거리·방해·타이밍
export function chance(p, sh, ct, tm) {                    // ct: 방해 0~1, tm: 타이밍 품질 0~1 (1.0 = 퍼펙트)
  const s = p.s, hot = p.spT > 0 && p.ch.id === 'shooter'; let b;
  if (sh.type === 'jumper') { const d = sh.d, r = sh.three ? s.three : d < 3 ? lerp(s.mid, s.layup, .4) : s.mid; b = (sh.three ? .115 + r * .0043 : .20 + r * .0042) - Math.max(0, d - 7.4) * (hot ? .015 : .075) - (sh.three ? 0 : Math.max(0, d - 4.5) * .012); if (sh.fade) b *= .90; if (hot) b += .12; }
  else if (sh.type === 'floater') b = .22 + (s.layup * .5 + s.mid * .5) * .0036; else if (sh.type === 'layup') b = .46 + s.layup * .0046; else b = .80 + s.dunk * .0018;
  const c = sh.type === 'jumper' ? ct * (hot ? .46 : .80) : sh.type === 'floater' ? ct * .38 : sh.type === 'layup' ? ct * .60 : ct * clamp(1.36 - s.dunk * .0058 - (s.str - 60) * .0035, .45, 1) * (tm >= 1 ? .74 : 1) * (p.spT > 0 && p.ch.id === 'dunker' ? .6 : 1); b *= 1 - c; b *= lerp(.80, 1, sat(p.stam * 2.2));
  if (sh.type === 'jumper') { if (tm >= 1) b = lerp(b, 1, .62 * (1 - ct * .75)); else b *= lerp(.30, 1.02, tm); } else if (sh.type === 'dunk') b *= lerp(.60, 1, tm); return clamp(b, .02, .985);
}
export class Match {
  constructor(db, metas, a, b, o = {}) {
    this.o = { ...RULE, ...o }; this.P = [new Player(0, 0, CHARS[a], metas[a], db), new Player(1, 1, CHARS[b], metas[b], db)]; this.ball = new Ball(); this.ball.q = [0, 0, 0, 1]; this.ballOwner = null; this.score = [0, 0]; this.phase = 'idle'; this.t = 0; this.clock = 0; this.time = 0; this.listeners = []; this.off = 0; this.needClear = false; this.lastTouch = null; this.lastShot = null; this.stats = [0, 1].map(() => ({ fga: 0, fgm: 0, a3: 0, m3: 0, blk: 0, stl: 0, reb: 0, dunk: 0, to: 0, lay: 0, laym: 0, ank: 0, green: 0 })); this.fx = { slow: 1, slowT: 0 }; this.ball.on = (t, q, p) => this.ballHit(t, q, p);
    this.P.forEach(p => { p.hd.on = (e, pos, v) => { if (e === 'bounce') this.emit('bounce', { p: pos, v }); }; p.m = this; });
  }
  opp(p) { return this.P[1 - p.id]; } on(f) { this.listeners.push(f); } emit(n, d = {}) { for (const f of this.listeners) f(n, d, this); }
  get live() { return this.phase === 'live'; }
  start() { this.score = [0, 0]; this.time = 0; this.possession(rnd() < .5 ? 0 : 1); }
  // ---- 공격 시작 ----
  possession(i) {
    this.off = i; const o = this.P[i], d = this.P[1 - i], x = rand(-.5, .5), z = 8.75; o.has = true; d.has = false; this.ballOwner = o; o.place(x, z, Math.PI, true); const dy = Math.atan2(o.x - 0, z - 7.0); d.place(x * .6, 7.0, dy, false); o.hd.p = this.ball.p.slice(); o.hd.mode = 'hold'; o.hd.air = null; o.hd.o = [0, 0, 0]; o.hd.wL = o.hd.wR = o.hd.wLt = o.hd.wRt = 1; o.hd.h = 1; o.an.holding = true; d.hd.free(); d.an.holding = false; this.ball.live = false; this.ball.scored = false; this.ball.thru = false; this.needClear = false; this.lastShot = null; this.phase = 'ready'; this.t = 0; this.clock = this.o.clock; this.emit('ready', { p: o });
  }
  give(p, how) {
    const o = this.opp(p), was = this.off; o.has = false; o.shot = null; o.hd.free(); o.an.holding = false; p.has = true; this.ballOwner = p; const low = this.ball.p[1] < .8 && !p.act; p.hd.take(this.ball.p, low ? .34 : .12); p.hd.wL = p.hd.wR = Math.max(.5, (p.rg || 0) * .95); p.wait = 0; this.ball.live = false; this.lastTouch = p; p.shot = null; const mv = hypot2(p.body.vx, p.body.vz); const near = Math.min(...['L', 'R'].map(k => { const q = p.rig.palmPos(k); return Math.hypot(q[0] - this.ball.p[0], q[1] - this.ball.p[1], q[2] - this.ball.p[2]); })); if (mv > 2.2 && !p.act && !low && this.ball.p[1] < 1.25 && near < .42) { p.hd.mode = 'dribble'; p.hd.h = p.hd.wL > p.hd.wR ? -1 : 1; p.hd.held = 0; p.hd.o = null; p.hd.wLt = p.hd.h < 0 ? 1 : 0; p.hd.wRt = 1 - p.hd.wLt; p.an.holding = false; p.an.tS = 0; }
    if (p.id !== was) { this.off = p.id; this.needClear = !isThree(p.x, p.z); this.clock = this.o.clock; this.emit('turn', { p, how }); } else if (how === 'reb') this.clock = Math.max(this.clock, 8); if (how === 'reb') { this.stats[p.id].reb++; p.energy = Math.min(1, p.energy + .07); } this.emit('own', { p, how });
  }
  loose(v, w = [0, 0, 0], from) { const o = this.ballOwner, b = this.ball; const p = from || (o ? o.hd.p : b.p); b.set(p, v, w); b.scored = false; b.live = true; if (o) { o.has = false; o.hd.free(); o.an.holding = false; o.shot = null; } this.ballOwner = null; this.freeT = 0; }
  // ---- 동작 신호 ----
  actEvent(p, d, e) {
    if (e === 'contact' && p.has && p.shot && !p.shot.released) { this.release(p); } if (e === 'land') { this.emit('land', { p, v: d.T || .5 }); if (p.shot && d.type !== 'jumper') p.shot = null; } if (e === 'jump') this.emit('jump', { p }); if (e === 'thud') this.emit('thud', { p }); if (e === 'squeak' || e === 'plant') this.emit('squeak', { p }); if (e === 'drop') this.emit('rimoff', { p }); if (e === 'end') { if (d.type === 'fall') p.play(M.getup(p, { m: d.m }), this); if (p.shot && p.shot.released) p.shot = null; }
  }
  // 방해 정도: 거리·팔 높이·각도·점프
  contest(p, sh) {
    const o = this.opp(p); if (o.stun > 0 || (o.act && (o.act.type === 'fall' || o.act.type === 'getup'))) return 0; const d = o.dist(p), to = p.rimYaw(), ang = Math.cos(wrap(Math.atan2(o.x - p.x, o.z - p.z) - to)), near = sat((sh.type === 'jumper' ? 1.95 : 1.55) - d) / (sh.type === 'jumper' ? 1.25 : 1.0); let hand = 0; for (const k of 'LR') { const h = o.rig.palmPos(k); hand = Math.max(hand, h[1]); } const lift = sat((hand - p.hd.p[1] + .42) / .55), c = sat(near) * lerp(.35, 1, sat((ang + .5) / 1.0)) * lerp(.42, 1, lift) * lerp(.80, 1.12, o.s.def / 100); return sat(c + (o.inAir && d < 1.3 ? .10 : 0));
  }
  // 퍼펙트 구간의 절반 너비(초)
  window(p, sh, ct) { if (sh.type === 'dunk') return (.026 + p.s.dunk * .00024) * (p.spT > 0 && p.ch.id === 'dunker' ? 1.8 : 1) * lerp(1, .6, ct) * lerp(.75, 1, p.stam); const hot = p.spT > 0 && p.ch.id === 'shooter', r = sh.three ? p.s.three : p.s.mid; return (.017 + r * .00026) * (hot ? 2.3 : 1) * lerp(1, .55, ct) * lerp(.75, 1, p.stam); }
  // ---- 공이 손을 떠난다 ----
  release(p) {
    const sh = p.shot, from = p.hd.p.slice(), ct = this.contest(p, sh), st = this.stats[p.id], o = this.opp(p); let tm = .8; sh.released = true;
    if (sh.type === 'jumper') { const gw = this.window(p, sh, ct), e = sh.relT - p.act.tR; sh.err = e; tm = Math.abs(e) <= gw ? 1 : sat(1 - (Math.abs(e) - gw) / .19) * .97; if (tm >= 1) st.green++; }
    // 덩크: 뜨기 전에 뗀 가벼운 덩크는 보통, 끝까지 누르고만 있으면 힘이 들어가 림에 걸리기 쉽다
    if (sh.type === 'dunk') { const a = p.act, r = sh.held ? a.tc : sh.relT ?? 0, e = r - a.tG, gw = this.window(p, sh, ct); sh.relT = r; sh.err = e; sh.tap = !sh.held && r < a.t0 - .02; tm = sh.tap ? .50 : sh.held ? .28 : Math.abs(e) <= gw ? 1 : sat(1 - (Math.abs(e) - gw) / .20) * .95; if (tm >= 1) st.green++; }
    sh.ct = ct; sh.tm = tm; let P = chance(p, sh, ct, tm); if (this.needClear) P = 0; sh.P = P; const make = rnd() < P, pts = sh.three ? 3 : 2; this.lastShot = { p, pts, type: sh.type, make, ct, tm, P, d: sh.d, t: this.time, style: p.act && p.act.style }; st.fga++; if (sh.three) st.a3++; if (sh.type === 'layup' || sh.type === 'floater') st.lay++;
    p.has = false; p.hd.free(); this.ballOwner = null; this.lastTouch = p; const b = this.ball; this.freeT = 0;
    if (sh.type === 'dunk') {
      const poster = o.dist(p) < 1.35 && (o.inAir || o.dist(p) < .95) && Math.cos(wrap(Math.atan2(o.x - p.x, o.z - p.z) - p.an.yaw)) > -.2; const [rx, ry, rz] = C.rim; st.dunk++;
      if (make) { { const fx = from[0] - rx, fz = from[2] - rz, q = Math.min(1, .075 / (hypot2(fx, fz) || 1)); b.set([rx + fx * q, clamp(from[1], ry + .06, ry + .16), rz + fz * q], [-fx * q * 4, -6.5, -fz * q * 4], [6, 0, 0]); } b.rimV -= 1.5; this.lastShot.poster = poster; if (poster) { const dx = o.x - p.x, dz = o.z - p.z, l = hypot2(dx, dz) || 1; o.knock(rnd() < .35 + (p.s.str - o.s.str) * .006 ? 'fall' : 'stumble', dx / l * 1.8, dz / l * 1.8, this); } this.emit('dunk', { p, poster, style: p.act && p.act.style }); }
      else { b.set([from[0], ry + .16, from[2]], [(from[0] - rx) * 4 + rand(-1, 1), rand(1.5, 3), (from[2] - rz) * 5 + rand(.5, 2)], [rand(-8, 8), 0, 0]); this.emit('clank', { p }); }
      b.scored = false; b.live = true; return;
    }
    const near = sh.type === 'layup', q = near ? this.layPlan(from, make) : plan(from, make, { rnd, apex: sh.type === 'floater' ? 1.05 : clamp(.62 + sh.d * .075, .7, 1.35) * lerp(1, 1.12, sat(ct)), err: .16 + (1 - tm) * .18, spin: 9 }); this.lastShot.plan = q; b.set(from, q.v, q.w); b.scored = false; b.live = true; this.lastShot.make = q.made; this.emit('release', { p, sh, make: q.made });
  }
  layPlan(from, make) {
    const sx = Math.sign(from[0] || 1), side = Math.abs(from[0]) > .22, opt = { rnd, apex: .22, board: side, boardPt: [sx * .13, 3.40, C.board.z + C.ball], err: .16, spin: 3, tries: 40 }; let q = plan(from, make, opt); if (q.made !== make) q = plan(from, make, { rnd, apex: .32, err: .17, spin: 3, tries: 60 }); return q;
  }
  // ---- 공이 어딘가에 부딪힘 ----
  ballHit(t, q, p) {
    if (t === 'floor') { this.emit('floor', { p, v: q }); this.floorHit = true; } else if (t === 'net') this.emit('net', { v: q, clean: !this.ball.touchedRim && !this.ball.touchedBoard }); else if (t === 'score') this.scored = true; else this.emit(t, { v: q, p });
  }
  basket() {
    this.scored = false; if (!this.live) return; const L = this.lastShot; if (!L || this.needClear && L.p.id === this.off && this.noClear) return; const p = L.p, st = this.stats[p.id], o = this.opp(p); this.score[p.team] += L.pts; st.fgm++; if (L.pts === 3) st.m3++; if (L.type === 'layup' || L.type === 'floater') st.laym++; p.energy = Math.min(1, p.energy + (L.type === 'dunk' ? .17 : L.pts === 3 ? .20 : .15)); o.energy = Math.min(1, o.energy + .09); this.phase = 'dead'; this.t = 0; this.next = 1 - p.id; this.win = this.score[p.team] >= this.o.target ? p : null; this.emit('basket', { p, pts: L.pts, L, win: !!this.win });
  }
  dead(next, why) { if (!this.live) return; this.phase = 'dead'; this.t = 0; this.next = next; this.emit('whistle', { why, next }); }
  // ---- 드리블 기술이 수비에 주는 영향. 서툰 수비(raw)일수록 드리블 실력 차이에 더 크게 흔들린다 ----
  onMove(p, kind) {
    const o = this.opp(p), d = o.dist(p); p.energy = Math.min(1, p.energy + .025); this.emit('move', { p, kind }); if (d > 2.3 || o.act || o.stun > 0) return; const sp = p.spT > 0 && p.ch.id === 'dribbler', edge = (p.s.handle - o.s.def * .6 - o.s.accel * .4) / 100, lat = Math.abs(o.body.vx * Math.cos(p.an.yaw) - o.body.vz * Math.sin(p.an.yaw)); const add = (kind === 'cross' ? .22 : kind === 'spin' ? .26 : kind === 'stepback' ? .24 : .17) * (1 + edge * (1.4 + (o.raw || 0) * 9)) * lerp(.7, 1.35, sat(lat / 2.2)) * lerp(1.15, .8, sat(d / 2.3)) * (sp ? 1.7 : 1); o.off = Math.min(1.2, o.off + add);
    const u = rnd(), brk = sat(o.off - .42) * (sp ? .95 : .55) * (1 + edge); this.slowO(o, (.16 + .30 * o.off) * (1 + edge * 1.1)); if (u < brk) { const s = rnd() < .5 ? 1 : -1, c = Math.cos(p.an.yaw), n = Math.sin(p.an.yaw), fall = sp ? rnd() < .6 : rnd() < .12 + edge * .25; const t = kind === 'stepback' ? .25 : .34; o.pend = { t, k: fall ? 'fall' : 'stumble', x: c * s, z: -n * s, by: p }; }
  }
  slowO(o, t) { o.slow = Math.max(o.slow, t); }
  // ---- 매 프레임 ----
  update(dt) {
    this.dt = dt; const [a, b] = this.P, B = this.ball; this.t += dt; if (this.live) this.time += dt;
    if (this.phase === 'ready') { for (const p of this.P) { p.in.eShoot = p.in.eMove = p.in.eSteal = 0; p.in.x *= .0; p.in.z *= .0; } if (this.hold) this.t = 0; else if (this.t > .7) { this.phase = 'live'; this.t = 0; this.emit('go'); } }
    for (const p of this.P) { p.intent(dt, this); if (p.pend && (p.pend.t -= dt) <= 0) { const q = p.pend; p.pend = null; if (!p.inAir) { p.knock(q.k, q.x, q.z, this); this.stats[q.by.id].ank++; q.by.energy = Math.min(1, q.by.energy + .12); this.emit('ankle', { p: q.by, o: p, k: q.k }); } } }
    this.clamp(); this.bump(dt); this.chests(dt); upright(...this.P); upright(this.P[1], this.P[0]); for (const p of this.P) p.move(dt, this); this.limbs(dt); for (const p of this.P) p.joints(dt); B.load = 0; for (const p of this.P) if (p.act && p.act.grab) B.load -= p.act.grab(p.act.t) * (16 + p.s.str * .22);      // 매달린 몸무게만큼 림이 휜다
    for (const p of this.P) { const y = p.an.root[1]; p.vy = clamp((y - (p.ry ?? y)) / dt, -5, 5); p.ry = y; }
    this.part(dt); this.shots(dt); this.steals(dt);
    if (this.ballOwner) { const h = this.ballOwner.hd; B.p[0] = h.p[0]; B.p[1] = h.p[1]; B.p[2] = h.p[2]; B.v = h.v.slice(); B.q = h.q; if (this.needClear && isThree(this.ballOwner.x, this.ballOwner.z)) { this.needClear = false; this.emit('clear', { p: this.ballOwner }); } B.settle(dt); }
    else { this.freeT += dt; this.blocks(); B.step(dt); this.bodies(); this.spinBall(dt); if (this.scored) this.basket(); this.catches(dt); }
    if (this.live) { if (this.ballOwner) { this.clock -= dt; if (this.clock <= 0 && !(this.ballOwner.shot)) this.dead(1 - this.off, 'clock'); } this.bounds2(); }
    if (this.phase === 'dead') { const hold = this.win ? 3.0 : this.lastShot && this.lastShot.type === 'dunk' && this.t > 0 ? 2.6 : 2.0; if (this.t > hold && this.P.every(p => !p.act || p.act.type === 'getup')) { if (this.win) { this.phase = 'over'; this.emit('over', { p: this.win }); } else this.possession(this.next); } }
    for (const p of this.P) if (this.live) p.energy = Math.min(1, p.energy + dt * .0075);
  }
  // 떠도는 공은 선수의 몸통·머리·팔다리에 맞고 튄다. 림으로 날아가는 중인 슛은 블락 판정이 따로 맡는다
  bodies() {
    const b = this.ball, L = this.lastShot; if (this.freeT < .10 || (L && !L.blocked && !b.touchedRim && !b.touchedBoard && !b.floor && !b.thru)) return;
    for (const p of this.P) {
      if (hypot2(p.x - b.p[0], p.z - b.p[2]) > 1.4) continue; const g = p.rig, I = g.ix, soft = p.rg > .25 && !p.inAir ? p.rg : 0, vk = 1 - soft * .35, V = [p.body.vx * vk, (p.vy || 0) * vk, p.body.vz * vk], cap = (A, B, r, e) => {
        const c = b.p, u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], t = clamp(((c[0] - A[0]) * u[0] + (c[1] - A[1]) * u[1] + (c[2] - A[2]) * u[2]) / (u[0] * u[0] + u[1] * u[1] + u[2] * u[2] || 1e-6), 0, 1), n = [c[0] - A[0] - u[0] * t, c[1] - A[1] - u[1] * t, c[2] - A[2] - u[2] * t], l = Math.hypot(n[0], n[1], n[2]); if (l >= r + C.ball || l < 1e-5) return;
        let pen = r + C.ball - l; for (let i = 0; i < 3; i++) { n[i] /= l; b.v[i] -= V[i]; }
        if (n[1] < 0 && c[1] < C.ball + .06) { let x = n[0], z = n[2], h = hypot2(x, z); if (h < .3) { x = c[0] - p.x; z = c[2] - p.z; h = hypot2(x, z) || 1; } else pen = Math.min(.09, pen / h); n[0] = x / h; n[1] = 0; n[2] = z / h; }   // 바닥과 발 사이에 낀 공은 옆으로 빠져나간다
        b.hit(n, pen, e * (1 - soft * .85), .4, 'body'); for (let i = 0; i < 3; i++) b.v[i] = b.v[i] * (1 - soft * .4) + V[i]; };   // 잡으려고 손을 뻗은 몸에 닿은 공은 크게 튀지 않는다
      const hd = g.bp(I.head), nk = g.bp(I.neck01); cap(g.bp(I.root), nk, .155, .30); cap(nk, [hd[0], hd[1] + .10, hd[2]], .10, .50);
      for (const k of 'LR') { const A = g.arm[k], B = g.legb[k]; cap(g.bp(A.u1), g.bp(A.f1), .055, .40); cap(g.bp(A.f1), g.palmPos(k), .045, .40); cap(g.bp(B.u1), g.bp(B.s1), .085, .40); cap(g.bp(B.s1), g.bp(B.f), .060, .45); cap(g.bp(B.f), g.bp(B.t), .050, .40); }
    }
    if (b.p[1] < C.ball) { b.p[1] = C.ball; b.v[1] = Math.max(0, b.v[1]); }
  }
  spinBall(dt) { const b = this.ball, w = b.w, a = Math.hypot(...w) * dt; if (a < 1e-6) return; const s = Math.sin(a / 2) / (a / dt || 1) , x = w[0] * s, y = w[1] * s, z = w[2] * s, c = Math.cos(a / 2), q = b.q.slice(); b.q = [c * q[0] + x * q[3] + y * q[2] - z * q[1], c * q[1] - x * q[2] + y * q[3] + z * q[0], c * q[2] + x * q[1] - y * q[0] + z * q[3], c * q[3] - x * q[0] - y * q[1] - z * q[2]]; const l = Math.hypot(...b.q); b.q = b.q.map(v => v / l); }
  clamp() { for (const p of this.P) { const b = p.body, mx = p.has ? C.W - .32 : C.W + .7, z0 = p.has ? .32 : -.55, z1 = p.has ? C.L - .3 : C.L + .6; if (Math.abs(b.x) > mx) { b.x = Math.sign(b.x) * mx; b.vx *= .2; } if (b.z < z0) { b.z = z0; b.vz *= .2; } if (b.z > z1) { b.z = z1; b.vz *= .2; } if (b.z < -.2 && Math.abs(b.x) < .75) b.z = -.2; if (p.act) { const k = Math.min(1, this.dt * 9), a = p.an; if (Math.abs(a.x) > mx) a.x += (Math.sign(a.x) * mx - a.x) * k; if (a.z < z0) a.z += (z0 - a.z) * k; if (a.z > z1) a.z += (z1 - a.z) * k; } } }
  // 앞으로 숙인 가슴과 머리끼리도 서로를 밀어낸다: 골반은 떨어져 있어도 상체가 먼저 닿는다
  chests(dt) {
    const [a, b] = this.P, down = p => p.act && (p.act.type === 'fall' || p.act.type === 'getup'); if (down(a) || down(b) || hypot2(a.an.x - b.an.x, a.an.z - b.an.z) > 1.5) return; const at = p => { const g = p.rig, s = g.bp(g.ix.spine01), n = g.bp(g.ix.neck01); return [s[0] * .6 + n[0] * .4, s[1] * .6 + n[1] * .4, s[2] * .6 + n[2] * .4]; }, head = p => p.rig.bp(p.rig.ix.head);
    let pen = 0, dx = 0, dz = 0, d = 1, r = 1; for (const [P, Q, R, h] of [[at(a), at(b), .38, .62], [head(a), head(b), .29, .32]]) { const x = Q[0] - P[0], z = Q[2] - P[2], l = hypot2(x, z), e = (R - l) * sat((h - Math.abs(Q[1] - P[1])) / .2); if (e > pen) { pen = e; dx = x; dz = z; d = l; r = R; } } if (pen <= 0) return; const ox = b.an.x - a.an.x, oz = b.an.z - a.an.z, ol = hypot2(ox, oz) || 1, k = sat(d / r); dx = dx / (d || 1) * k + ox / ol * (1 - k); dz = dz / (d || 1) * k + oz / ol * (1 - k); const l = hypot2(dx, dz) || 1; dx /= l; dz /= l;
    const wa = (b.s.str + 30) * (a.act && a.act.warp ? .15 : 1), wb = (a.s.str + 30) * (b.act && b.act.warp ? .15 : 1), push = pen * Math.min(1, dt * 20);
    for (const [p, s, w] of [[a, -1, wa], [b, 1, wb]]) { const m = push * w / (wa + wb) * s, A = p.body, c = Math.cos(p.an.yaw), n = Math.sin(p.an.yaw), f = s * pen * 300 * dt; A.x += dx * m; A.z += dz * m; p.an.x += dx * m; p.an.z += dz * m; const v = (A.vx * dx + A.vz * dz) * s; if (v < 0) { const e = v * s * Math.min(1, dt * 14); A.vx -= dx * e; A.vz -= dz * e; } p.an.leanV[0] += (dx * n + dz * c) * f; p.an.leanV[1] += (dx * c - dz * n) * f; }
  }
  // 팔다리가 상대 몸에 닿으면 비켜나고, 비킬 수 없는 만큼은 서로를 밀어낸다
  limbs(dt) {
    const [a, b] = this.P, [rx, rz, p, q] = touch(dt, a, b, this.ballOwner === a ? b : a), l = hypot2(rx, rz); if (l < .004) return; const ux = q.an.x - p.an.x, uz = q.an.z - p.an.z, ul = hypot2(ux, uz) || 1, w = Math.max(0, (rx * ux + rz * uz) / ul), v = Math.min(2.2 * dt, w * Math.min(1, dt * 16)), kp = q.s.str + 30, kq = p.s.str + 30, fp = p.act && p.act.warp ? .15 : 1, fq = q.act && q.act.warp ? .15 : 1; if (v <= 0) return;
    for (const [s, d, k] of [[p, -1, kp * fp], [q, 1, kq * fq]]) { const m = d * v * k / (kp + kq) / ul; s.body.x += ux * m; s.body.z += uz * m; s.an.x += ux * m; s.an.z += uz * m; }
  }
  // 몸싸움
  bump(dt) {
    const [a, b] = this.P, A = a.body, B = b.body; let dx = B.x - A.x, dz = B.z - A.z, d = hypot2(dx, dz); const down = p => p.act && (p.act.type === 'fall' || p.act.type === 'getup'), ay = a.an.lastH[1], by = b.an.lastH[1]; let r = A.r + B.r; if (down(a) || down(b)) r *= .75; if (Math.abs(ay - by) > .9) return; if (d >= r || d < 1e-4) return; dx /= d; dz /= d;
    const wa = b.s.str + 30, wb = a.s.str + 30, ka = a.act && a.act.warp ? .15 : 1, kb = b.act && b.act.warp ? .15 : 1, sum = wa * ka + wb * kb, push = (r - d) * Math.min(1, dt * 34), pa = push * wa * ka / sum, pb = push * wb * kb / sum; A.x -= dx * pa; A.z -= dz * pa; B.x += dx * pb; B.z += dz * pb; if (a.act) { a.an.x -= dx * pa; a.an.z -= dz * pa; } if (b.act) { b.an.x += dx * pb; b.an.z += dz * pb; }
    const rv = (A.vx - B.vx) * dx + (A.vz - B.vz) * dz; if (rv > 0) {
      const h = this.ballOwner, g = h && this.opp(h), hv = h ? hypot2(h.body.vx, h.body.vz) : 0; if (h && !h.act && hv > 1.6 && this.live) { const sg = h === a ? 1 : -1, front = (h.body.vx * dx + h.body.vz * dz) * sg / hv; if (front > .35 && !(g.stun > 0) && !g.act) { const w = sat(.5 + (g.s.str * .5 + g.s.def * .5 - h.s.str * .7 - h.s.handle * .3) * .0140), f = Math.exp(-dt * lerp(2.7, 13, w) * front); h.body.vx *= f; h.body.vz *= f; h.burst = 0; } }
      const j = rv * .85; A.vx -= dx * j * wa / (wa + wb); A.vz -= dz * j * wa / (wa + wb); B.vx += dx * j * wb / (wa + wb); B.vz += dz * j * wb / (wa + wb); if (rv > 2.0 && (this.bumpT || 0) < this.time - .5) { this.bumpT = this.time; const lean = Math.min(.34, rv * .06); for (const [p, s] of [[a, -1], [b, 1]]) { const c = Math.cos(p.an.yaw), n = Math.sin(p.an.yaw), lx = s * (dx * c - dz * n), lz = s * (dx * n + dz * c), k = lean * (p === a ? wa : wb) / (wa + wb) * 14; p.an.leanV[0] += lz * k; p.an.leanV[1] += lx * k; } this.emit('bump', { v: rv, p: [(A.x + B.x) / 2, 1.1, (A.z + B.z) / 2] }); } }
  }
  // 그림 몸이 서로 겹치지 않게 벌린다
  part(dt) { const [a, b] = this.P, down = p => p.act && (p.act.type === 'fall' || p.act.type === 'getup'), dx = b.an.x - a.an.x, dz = b.an.z - a.an.z, d = hypot2(dx, dz), R = down(a) || down(b) ? .40 : .56; if (d >= R || d < 1e-4 || Math.abs(a.an.lastH[1] - b.an.lastH[1]) > .8) return; const k = (R - d) * Math.min(1, dt * 16) / d, wa = a.act && a.act.warp ? .15 : 1, wb = b.act && b.act.warp ? .15 : 1, s = wa + wb; a.an.x -= dx * k * wa / s; a.an.z -= dz * k * wa / s; b.an.x += dx * k * wb / s; b.an.z += dz * k * wb / s; }
  // 슛 버튼을 떼는 순간
  shots(dt) {
    for (const p of this.P) {
      const sh = p.shot, a = p.act; if (!sh || !p.has) continue; if (!a) { p.shot = null; continue; } if (sh.type === 'dunk' && sh.held && !p.in.shoot) { sh.held = false; sh.relT = a.t; } if (sh.type !== 'jumper' || sh.released) continue;
      if (sh.held && !p.in.shoot) { sh.held = false; sh.relT = a.t; if (a.t < a.t0 * .52) { p.shot = null; const d = M.pump(p), e = p.an.entry('78_22.A', 1.66, 2.16, a.m); d.map = [[0, e.t], [.16, Math.max(e.t + .1, 2.2)], [.42, 2.86]]; d.face = () => p.rimYaw(); d.cancel = .22; p.play(d, this); this.emit('fake', { p }); continue; } }
      if (sh.held && a.t > a.win[1]) { sh.held = false; sh.relT = a.win[1] + .02; } sh.t = a.t; if (!sh.held && a.t >= Math.max(sh.relT, a.win[0] + .05)) this.release(p);
    }
  }
  // 손이 공에 닿으면 쳐낸다. 손이 공을 정확히 찾아가는지는 뛴 순간의 타이밍과 블락 능력이 정한다(player.jump의 aim)
  blocks() {
    const L = this.lastShot, b = this.ball; if (!L || L.blocked || !this.live || this.freeT > .5 || b.scored || (b.v[1] < -1.2 && b.p[1] > 2.6)) return; const o = this.opp(L.p); this.tryBlock(o, b.p, L.type === 'jumper' ? .70 : 1);
  }
  tryBlock(o, bp, k) {
    if (!o.inAir || !o.act || o.act.type !== 'block') return false; const sp = o.spT > 0 && o.ch.id === 'blocker'; let best = 9, hp = null; for (const s of 'LR') { const h = o.rig.palmPos(s), d = Math.hypot(h[0] - bp[0], h[1] - bp[1], h[2] - bp[2]); if (d < best) { best = d; hp = h; } } if (best > (.168 + o.s.block * .0004) * k * (sp ? 1.2 : 1)) return false; const s = this.lastShot && !this.ballOwner ? this.lastShot.p : this.ballOwner; this.block(o, s, hp, bp); return true;
  }
  block(o, s, hp, bp) {
    const st = this.stats[s.id], sh = s.shot, was = !!this.ballOwner, hard0 = o.spT > 0 && o.ch.id === 'blocker' ? 1.25 : 1; let v = [0, 0, 0]; for (let i = 0; i < 9; i++) { const out = Math.atan2(bp[0] - C.rim[0], bp[2] - C.rim[2]) + rand(-1.0, 1.0), h = rand(2.0, 4.6) * hard0; v = [Math.sin(out) * h, rand(.2, 1.9), Math.cos(out) * h]; const t = (v[1] + Math.sqrt(v[1] * v[1] + 19.6 * bp[1])) / 9.8 * 1.5, x = bp[0] + v[0] * t, z = bp[2] + v[2] * t; if (Math.abs(x) < C.W - .8 && z > .9 && z < C.L - 1) break; }   // 코트 안에 떨어지는 쪽을 고른다
    if (was) { st.fga++; if (sh && sh.three) st.a3++; this.lastShot = { p: s, pts: sh && sh.three ? 3 : 2, type: sh ? sh.type : 'dunk', make: false, ct: 1, tm: 0, d: sh ? sh.d : 1, t: this.time }; this.loose(v, [rand(-20, 20), rand(-9, 9), rand(-20, 20)]); } else this.ball.set(bp, v, [rand(-20, 20), 0, rand(-20, 20)]);
    this.lastShot.blocked = true; this.lastShot.make = false; this.lastTouch = o; this.stats[o.id].blk++; o.energy = Math.min(1, o.energy + .26); this.freeT = 0; this.emit('block', { p: o, s, at: bp.slice(), v });
  }
  steals(dt) {
    const s = this.ballOwner; if (!s || !this.live) return; const o = this.opp(s);
    if (s.shot && !s.shot.released && s.act && s.inAir && s.act.t > (s.act.t0 || .3) + .03) { const dk = s.shot.type === 'dunk', k = dk ? lerp(1.18, .78, sat((s.s.dunk + s.s.str * .5 - o.s.block - o.s.str * .5 + 42) / 120)) * (s.spT > 0 && s.ch.id === 'dunker' ? .5 : 1) : s.shot.type === 'jumper' ? .60 : .60 + o.s.block * .0034 - (s.s.layup - 70) * .0095; if (this.tryBlock(o, s.hd.p, k)) return; }
    if (o.stealT > .06 && o.stealT < .21 && !o.stealHit && !s.inAir) {
      const bp = s.hd.p, k = o.stealK || 'R', h = o.rig.palmPos(k), d = Math.hypot(h[0] - bp[0], (h[1] - bp[1]) * .7, h[2] - bp[2]); if (d < .34) { o.stealHit = true; const air = s.hd.air ? .10 : 0, prot = s.act && s.act.type === 'spin' ? -.10 : 0, p = clamp(.17 + (o.s.steal - s.s.handle) * .0040 + air + prot + (s.moveT < .4 && s.moveKind === 'cross' ? .06 : 0) - (s.spT > 0 && s.ch.id === 'dribbler' ? .12 : 0), .03, .5); if (rnd() < p) { const dx = o.x - s.x, dz = o.z - s.z, l = hypot2(dx, dz) || 1, a = rand(-.6, .6), c = Math.cos(a), n = Math.sin(a); this.loose([(dx * c + dz * n) / l * rand(1.2, 2.6), rand(.2, 1.4), (dz * c - dx * n) / l * rand(1.2, 2.6)]); this.lastTouch = o; this.stats[o.id].stl++; this.stats[s.id].to++; o.energy = Math.min(1, o.energy + .16); this.noCatch = { p: s, t: .35 }; this.emit('steal', { p: o, o: s }); } else this.emit('poke', { p: o }); }
    } if (o.stealT > .30 && !o.stealHit) { o.stealHit = true; o.slow = Math.max(o.slow, .34); o.off = Math.min(1, o.off + .22); }
  }
  catches(dt) {
    const b = this.ball; if (!b.live) return; if (this.noCatch && (this.noCatch.t -= dt) <= 0) this.noCatch = null; const L = this.lastShot; if (this.freeT < .16) return; if (L && !L.blocked && !b.touchedRim && !b.touchedBoard && !b.floor && !b.thru && this.freeT < 2.5) return; if (this.phase === 'dead' || (b.scored && this.live)) return; if (b.thru && !b.scored) return; if (hypot2(b.p[0] - C.rim[0], b.p[2] - C.rim[2]) < .30 && b.p[1] > C.rim[1] - .1 && b.p[1] < C.rim[1] + .55) return;
    let best = 0, who = null; const sp = Math.hypot(...b.v); for (const p of this.P) {
      if (this.noCatch && this.noCatch.p === p) continue; if (p.stun > 0 || (p.act && (p.act.type === 'fall' || p.act.type === 'getup'))) continue; const a = p.act; let s = 0; if (p.inAir) { for (const k of 'LR') { const h = p.rig.palmPos(k), d = Math.hypot(h[0] - b.p[0], h[1] - b.p[1], h[2] - b.p[2]), R = .185 + p.s.reb * .0020; if (d < R) s = Math.max(s, 2 + (R - d) + p.s.reb * .01 + p.s.str * .004); } const N = p.rig.bp(p.rig.ix.spine01), d = Math.hypot(N[0] - b.p[0], N[1] - .05 - b.p[1], N[2] - b.p[2]), f = Math.cos(wrap(Math.atan2(b.p[0] - N[0], b.p[2] - N[2]) - p.an.yaw)); if (d < .46 && f > .1 && sp < 9) s = Math.max(s, 1.4 + (.46 - d) + p.s.reb * .007); } else if (!a || a.t > (a.tL || 0)) { const d = hypot2(p.x - b.p[0], p.z - b.p[2]), top = p.standReach * .86; if (d < 1.0 && b.p[1] < top && sp < 9.5) { let dh = 9; for (const k of 'LR') { const h = p.rig.palmPos(k); dh = Math.min(dh, Math.hypot(h[0] - b.p[0], h[1] - b.p[1], h[2] - b.p[2])); } p.wait = d < .60 ? (p.wait || 0) + dt : 0; if (d < .60 ? dh < .29 || (p.wait > (b.p[1] < .6 ? .30 : .16) && dh < .58) || p.wait > .7 : dh < .23) s = 1 + Math.max(0, .6 - d) + p.s.reb * .007; } else p.wait = 0; } if (s > best + rnd() * .2) { best = s; who = p; } }
    if (who) this.give(who, L && !L.blocked && (b.touchedRim || b.touchedBoard) && !b.floor ? 'reb' : 'loose');
  }
  bounds2() { const b = this.ball; if (!this.ballOwner && b.floor && this.floorHit && (Math.abs(b.p[0]) > C.W + .06 || b.p[2] < -.06 || b.p[2] > C.L + .06)) { const l = this.lastTouch || this.P[this.off]; this.dead(1 - l.id, 'out'); } this.floorHit = false; if (!this.ballOwner && this.freeT > 9) this.dead(1 - this.off, 'out'); }
}
