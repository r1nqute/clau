// 선수: 입력(사람·AI) -> 판정 몸과 동작 -> 자세와 공
import { clamp, lerp, sat, smooth, wrap, hypot2, damp, rnd, rand, gauss, PI } from '../core/math.js';
import { Rig, J } from '../anim/skel.js'; import { Animator } from '../anim/animator.js'; import { Handle } from '../anim/handle.js'; import { Touch } from '../anim/contact.js'; import { Arms } from '../anim/rom.js'; import { Body } from '../sim/body.js'; import { C, rimDist, isThree } from '../sim/court.js'; import * as M from './moves.js';
export const newInput = () => ({ x: 0, z: 0, sprint: false, shoot: false, move: false, steal: false, special: false, eShoot: 0, eMove: 0, eSteal: 0, eSpecial: 0 });
export class Player {
  constructor(id, team, ch, meta, db) {
    this.id = id; this.team = team; this.ch = ch; this.s = ch.s; this.rig = new Rig(meta, ch.arm || 1); this.an = new Animator(db, this.rig); this.hd = new Handle(this.an); this.an.handle = this.hd; this.touch = new Touch(); this.arms = new Arms(); this.body = new Body(.30 + ch.s.str * .0007); this.in = newInput(); this.has = false; this.lefty = false; this.stam = 1; this.energy = .25; this.spT = 0; this.off = 0; this.stun = 0; this.slow = 0; this.buf = null; this.burst = 0; this.hesi = 0; this.stealT = -1; this.stealCd = 0; this.contest = 0; this.up = 0; this.combo = 0; this.comboT = 0; this.shot = null; this.last = { x: 0, z: 0 }; this.ovr = { R: 0, L: 0 };
    this.vmax = 4.55 + this.s.speed * .0245; this.body.acc = 7.5 + this.s.accel * .085; this.jumpMax = .36 + this.s.vert * .0054; this.reach = M.armReach(this.rig); this.standReach = this.rig.leg * .97 + this.rig.ankle + this.reach; this.an.over = (an, dt) => this.overlay(an, dt); this.an.lookW = .9;
    this.dunkNeed = M.needJump(this.rig, C.rim[1] + .13, 1.0); this.canDunk = this.dunkNeed < this.jumpMax * .97;
  }
  place(x, z, yaw, ball) { this.hd.reset(); this.touch.reset(); this.arms.reset(); Object.assign(this.body, { x, z, yaw, dyaw: yaw, vx: 0, vz: 0, dvx: 0, dvz: 0 }); this.an.act = null; if (ball) this.an.place(x, z, yaw, '78_34', .25, 0); else this.an.place(x, z, yaw, '78_25', .7, 0); this.stun = this.slow = this.off = this.burst = this.hesi = 0; this.stealT = -1; this.shot = null; this.buf = null; this.contest = 0; this.up = 0; this.an.low = 0; }
  get act() { return this.an.act; } get x() { return this.an.x; } get z() { return this.an.z; } get inAir() { const a = this.act; return !!(a && a.air && !a.noLock && a.air(a.t)); }
  free() { const a = this.act; return !a || (a.cancel !== undefined && a.t >= a.cancel); }
  rimYaw() { return Math.atan2(C.rim[0] - this.an.x, C.rim[2] - this.an.z); }
  dist(p) { return hypot2(this.x - p.x, this.z - p.z); }
  // 골대로 가는 길목을 수비가 몸으로 막고 있는 정도(0~1): 앞쪽 1.9m, 옆으로 0.6m 안에 서 있을 때
  shut(m) { const o = m.opp(this), a = o.act; if (o.stun > 0 || (a && (a.type === 'fall' || a.type === 'getup'))) return 0; const dx = C.rim[0] - this.x, dz = C.rim[2] - this.z, d = hypot2(dx, dz) || 1, ox = o.x - this.x, oz = o.z - this.z, s = (ox * dx + oz * dz) / d; return s > -.05 && s < Math.min(d + .25, 1.9) ? sat((.68 - Math.abs(ox * dz - oz * dx) / d) / .24) : 0; }
  // ---- 매 프레임 앞부분: 의도를 몸에 전달 ----
  intent(dt, m) {
    const i = this.in, b = this.body, opp = m.opp(this), sp = hypot2(i.x, i.z), a = this.act; this.stealCd -= dt; this.burst = Math.max(0, this.burst - dt); this.hesi = Math.max(0, this.hesi - dt); this.stun = Math.max(0, this.stun - dt); this.slow = Math.max(0, this.slow - dt); this.off = Math.max(0, this.off - dt * .55); this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; this.spT = Math.max(0, this.spT - dt);
    const run = i.sprint && this.stam > .06 && sp > .4; this.stam = clamp(this.stam + dt * (run ? -.105 * (1.5 - this.s.stam / 100) * 1.6 : sp > .3 ? .05 : .11), 0, 1); this.sprinting = run;
    let v = this.vmax * (this.has ? .67 + this.s.handle * .0016 : 1) * (run ? 1 : .60) * lerp(.86, 1, sat(this.stam * 3)); if (this.burst > 0) v *= 1.10; if (this.hesi > 0) v *= .30; if (this.slow > 0) v *= .45; if (this.stun > 0) v *= .10; if (this.spT > 0 && this.ch.id === 'dribbler') v *= 1.06; if (!this.has && this.rg > .1) v = Math.max(v * lerp(1, .55, this.rg * sat((.9 - m.ball.p[1]) / .6)), Math.min(v, hypot2(m.ball.v[0], m.ball.v[2]) + 1.4));
    let tx = i.x * v, tz = i.z * v, yaw = b.dyaw; const toRim = this.rimYaw(), mv = Math.atan2(i.x, i.z);
    if (this.has) {
      b.set = this.hd.mode === 'none' ? 'N' : 'D'; if (sp > .15) { const back = Math.cos(wrap(mv - toRim)); if (run || back > .25 || v * sp > 3.2) yaw = mv; else { yaw = toRim + clamp(wrap(mv - toRim), -.7, .7) * .5; const k = Math.min(1, 2.5 / (v * sp)); tx *= k; tz *= k; } } else yaw = toRim; b.stance = .86;
    } else if (m.ballOwner === opp && (m.live || m.phase === 'ready')) {           // 수비: 공격수를 바라보며 미끄러지듯
      b.set = 'N'; const d = this.dist(opp), to = Math.atan2(opp.x - this.x, opp.z - this.z); if (run && sp > .3 && (d > 2.6 || Math.cos(wrap(mv - to)) < .2)) yaw = Math.abs(wrap(mv - to)) > 2.4 && d < 2.2 ? to : mv; else { yaw = d < 6.5 ? to : sp > .2 ? mv : to; const lim = 3.5 + this.s.def * .012 + (this.spT > 0 ? .3 : 0), k = Math.min(1, lim / Math.max(.1, hypot2(tx, tz))); tx *= k; tz *= k; if (d < 6) { b.set = 'G'; } } b.stance = b.set === 'G' ? .77 : .84;
    } else { b.set = 'N'; if (sp > .15) yaw = mv; else { const q = m.ball.p; yaw = Math.atan2(q[0] - this.x, q[2] - this.z); } b.stance = .9; }
    if (a) { tx = 0; tz = 0; } b.dvx = tx; b.dvz = tz; b.dyaw = yaw; this.an.lowT = (this.has && this.hd.mode === 'dribble' ? .045 : b.set === 'N' && m.ballOwner === opp && this.dist(opp) < 5 ? .05 : .01) + (this.stun > 0 ? .05 : 0) + (this.rg > .01 ? this.rg * .40 * sat((1.0 - m.ball.p[1]) / .75) : 0);
    // 버튼
    for (const [e, n] of [['eShoot', 'shoot'], ['eMove', 'move'], ['eSteal', 'steal'], ['eSpecial', 'special']]) if (i[e]) { this.buf = { n, t: .34, x: i.x, z: i.z }; i[e] = 0; } if (this.buf) { this.buf.t -= dt; if (this.buf.t <= 0) this.buf = null; else if (this.stun <= 0 && this.try(this.buf, m)) this.buf = null; }
  }
  try(q, m) {
    if (q.n === 'special') { if (this.energy >= 1 && this.spT <= 0) { this.energy = 0; this.spT = 9; m.emit('special', { p: this }); return true; } return true; }
    if (!m.live) return true;
    if (this.has) { if (q.n === 'shoot') return this.free() || (this.act && this.act.type === 'stepback' && this.act.t > .24) ? (this.shoot(m), true) : false; if (q.n === 'move') return this.free() ? this.dribbleMove(q, m) : false; return true; }
    if (q.n === 'shoot' || q.n === 'move') { if (!this.free()) return false; if (q.n === 'shoot') { this.jump(m); return true; } return true; }
    if (q.n === 'steal') { if (this.stealCd > 0 || !this.free()) return false; this.stealT = 0; this.stealCd = .62; this.stealHit = false; m.emit('swipe', { p: this }); return true; } return true;
  }
  play(d, m) { const p = this; d.on = (e, an) => m.actEvent(p, d, e); if (d.dribble) this.an.holding = false; this.an.play(d); this.buf = null; return d; }
  // ---- 공격 기술 ----
  dribbleMove(q, m) {
    const an = this.an, hd = this.hd, to = this.rimYaw(), sp = hypot2(q.x, q.z), mv = Math.atan2(q.x, q.z), rel = wrap(mv - an.yaw), rr = wrap(mv - to), v = hypot2(this.body.vx, this.body.vz); if (hd.mode === 'hold') { if (sp > .3) return false; this.play({ ...M.pump(this), face: () => this.rimYaw() }, m); return true; } if (hd.mode !== 'dribble') return true;
    // 미는 방향을 골대 기준 좌우로 본다(+ = 왼쪽). 공 든 손(hd.h>0 오른손)의 반대쪽이면 크로스오버, 같은 쪽이면 스핀
    let kind = 'cross'; const side = -hd.h, lat = Math.sin(rr) * sp, toFree = lat * hd.h > 0; if (sp > .3 && Math.abs(rr) > 2.25) kind = 'stepback'; else if (sp > .3 && Math.abs(lat) < .42 && Math.abs(rel) < .6 && v > 1.6) kind = 'hesi'; else if (sp > .3 && Math.abs(lat) > .30 && !toFree && v > 1.3) kind = 'spin';
    this.combo++; this.comboT = 1.6; const d = m.opp(this).dist(this);
    if (kind === 'stepback') { hd.hurry(.18); this.play({ ...M.stepback(this, { d: 1.0 + this.s.handle * .0035 }), face: () => this.rimYaw() }, m); }
    else if (kind === 'hesi') { this.hesi = .26; this.burst = .95; m.emit('squeak', { p: this }); }
    else if (kind === 'spin') { this.play(M.spin(this, { s: clamp(.55 + v * .13, .6, 1.25) }), m); this.burst = 1.2; }
    else { an.req = { type: 'cross' }; hd.route = d < 1.6 && rnd() < .55 ? 'back' : v < 1.4 && rnd() < .45 ? 'legs' : null; this.burst = 1.0; if (sp < .3) this.crossDir = side; }
    this.moveKind = kind; this.moveT = 0; m.onMove(this, kind); return true;
  }
  shoot(m) {
    const an = this.an, b = this.body, opp = m.opp(this), rim = C.rim, d = rimDist(this.x, this.z), to = this.rimYaw(), fwd = b.vx * Math.sin(to) + b.vz * Math.cos(to), v = hypot2(b.vx, b.vz), sb = this.act && this.act.type === 'stepback', sp = this.spT > 0, dOpp = opp.dist(this), oAhead = Math.cos(wrap(Math.atan2(opp.x - this.x, opp.z - this.z) - to)); this.hd.hurry(.22);
    const side = Math.sin(wrap(to - Math.atan2(this.last.x, this.last.z || 1e-3))); void side; const under = this.z < 1.25; let type = 'jumper'; const hand = Math.abs(this.x) < .5 ? this.hd.h : this.x > 0 ? 1 : -1, leapMax = 2.35 + v * .19 + (sp && this.ch.id === 'dunker' ? 1.2 : 0);
    if (!sb && d < leapMax && (fwd > 1.3 || d < 1.9)) { type = 'layup'; if (this.canDunk && !under && d > .75 && this.stam > .22) {      // 덩크: 달려온 힘이 있고 길이 열려 있어야 뜬다. 막힌 길에서는 가끔만 무리해서 뜬다
        const fly = sp && this.ch.id === 'dunker', near = d < (fwd > 2.8 ? 1.95 + fwd * .16 : 1.45) + (fly ? 1.1 : 0); if (near && (fly || rnd() > this.shut(m) * (1 - sat((this.s.dunk - 82) * .018 * sat((fwd - 2.6) / 1.2))))) type = 'dunk'; } if (type === 'layup' && d > 2.1 && dOpp < 1.7 && oAhead > .4) type = 'floater'; } this.shot = { type, t: 0, held: true, released: false, green: false, x: this.x, z: this.z, d, three: isThree(this.x, this.z) };
    if (type === 'jumper') {
      const fade = dOpp < 1.25 && fwd < .4 && d < 6.5, run = clamp(fwd, 0, 4), q = this.ch.id === 'shooter' ? 1.16 : .96 + this.s.three * .0012, a = M.jumper(this, { q, run, h: fade ? .34 : .24 + this.s.vert * .0012, face: () => this.rimYaw(), fade, vx: fade ? -Math.sin(to) * 1.5 : b.vx * .35 * (run > .8 ? 0 : 1), vz: fade ? -Math.cos(to) * 1.5 : b.vz * .35 * (run > .8 ? 0 : 1), drag: fade ? 1.6 : 6, half: sb ? .13 : .11 }); const e = an.entry('124_05', run > .8 ? 2.22 : 2.45, run > .8 ? 2.42 : 2.66, a.m); a.map[0][1] = e.t; this.play(a, m); this.shot.fade = fade;
    } else {
      const l = Math.max(d, .01), fx = (this.x - rim[0]) / l, fz = Math.max(.15, (this.z - rim[2]) / l); const n = hypot2(fx, fz), ux = fx / n, uz = fz / n, dk = type === 'dunk', off = dk ? .52 : type === 'floater' ? Math.max(1.5, d * .62) : .72; let tx = rim[0] + ux * off, tz = rim[2] + uz * off; if (!dk && under) { tx = rim[0] + Math.sign(this.x || 1) * .75; tz = rim[2] + .25; }
      const yaw = Math.atan2(rim[0] - tx, rim[2] - tz), standing = v < 1.1 && d < 2.2, D = hypot2(tx - this.x, tz - this.z); let h = dk ? clamp(this.dunkNeed + .03 + (sp ? .05 : 0), .35, 1.05) : clamp(.42 + this.s.vert * .0028, .4, .7); const c = an.entry('127_25', .02, .26, hand > 0 ? 0 : 1); let t0 = standing ? .34 : clamp(.50 - c.t, .24, .46); const T = M.airT(h), need = D / (t0 + T * .5); if (need > 6.2) t0 = Math.min(.62, D / 6.2 - T * .5);
      const styles = ['one', 'tomahawk', 'two', 'windmill'], st = !dk ? null : standing ? 'two' : this.s.dunk > 90 ? styles[Math.floor(rnd() * (D > 1.6 ? 4 : 3))] : rnd() < .6 ? 'one' : 'two', o = { hand: dk && st === 'two' ? 1 : hand, h, tx, tz, yaw, t0, two: standing, style: st, hangT: dk ? (rnd() < .6 ? rand(.22, .55) : 0) : 0 }; const a = dk ? M.dunk(this, o) : type === 'floater' ? M.floater(this, o) : M.layup(this, { ...o, over: rnd() < .45 }); if (!standing) a.map[0][1] = c.t; else a.half = .13; if (dk) { a.tG = a.t0 + (a.tc - a.t0) * .64; a.win = [a.t0, a.tc]; this.stam = Math.max(0, this.stam - .14); } this.play(a, m); if (dk) m.emit('dunkTry', { p: this });
    }
    m.emit('shotStart', { p: this, type });
  }
  // ---- 수비 점프·리바운드 ----
  jump(m) {
    const o = m.opp(this), B = m.ball, shooting = o.has && o.shot, loose = !m.ballOwner, d = this.dist(o), b = this.body, v = hypot2(b.vx, b.vz), sp = this.spT > 0 && this.ch.id === 'blocker', h = this.jumpMax * (loose ? .92 : .86) * lerp(.85, 1, this.stam) * (sp ? 1.14 : 1); const sh = shooting && !o.shot.released ? o.shot : null, oa = o.act, t0 = v > 2.4 ? .22 : (sp ? .13 : .20 - this.s.block * .0004), em = sh && oa ? (t0 + M.airT(h) * .40) - Math.max(0, (oa.type === 'jumper' ? oa.tR : oa.tc || .4) - oa.t) : .2; this.jerr = em;
    // 뛴 때가 공이 떠나는 순간과 맞을수록, 블락 능력이 높을수록 손이 공을 정확히 찾아간다
    const sg = loose ? 0 : lerp(.12, .42, sat((Math.abs(em) - .03) / .25)) * lerp(1.95, .56, this.s.block / 100) * (sp ? .5 : 1) * (sh && sh.type === 'jumper' ? 2.2 : 1), am = this.aim = [gauss() * sg, Math.abs(gauss()) * -sg * .55, gauss() * sg * .6], tgt = () => { const p = o.has ? o.hd.p : B.p; return sg ? [p[0] + am[0], p[1] + am[1], p[2] + am[2]] : p; }, both = loose || (o.shot && o.shot.type === 'dunk' && this.s.str > 85); const hand = wrap(Math.atan2(tgt()[0] - this.x, tgt()[2] - this.z) - this.an.yaw) > 0 ? 'L' : 'R';
    const a = M.jumpUp(this, { h, type: loose ? 'reb' : 'block', target: tgt, hands: both ? 'both' : hand, catch: loose, over: () => loose || !(o.has && o.shot && !o.shot.released), w0: Math.max(this.up, this.rg || 0), run: v, vx: b.vx * .75, vz: b.vz * .75, t0, face: () => Math.atan2(tgt()[0] - this.x, tgt()[2] - this.z) }); a.faceW = t => 1 - smooth(a.t0 * .6, a.t0 + a.T * .25, t); this.play(a, m); this.stam = Math.max(0, this.stam - .055); m.emit('jumpStart', { p: this }); void d;
  }
  knock(kind, dx, dz, m) {                                // 균형을 잃는다: stumble | fall
    if (this.act && (this.act.type === 'fall' || this.act.type === 'getup')) return; if (kind === 'fall') { this.play(M.fall(this, { vx: dx * 1.2, vz: dz * 1.2, m: rnd() < .5 ? 1 : 0, lie: this.team === 0 ? .72 : .9 }), m); this.stun = 1.1; } else { this.stun = .42; this.slow = .95; this.an.leanV[1] += (rnd() < .5 ? -1 : 1) * 5; this.an.leanV[0] += 3; this.body.vx = dx * 1.6; this.body.vz = dz * 1.6; } m.emit(kind, { p: this });
  }
  // ---- 팔 덧씌우기: 손 들기·스틸 ----
  overlay(an, dt) {
    const m = this.m; if (!m) return; const o = m.opp(this); let wl = 0, wr = 0, P = null; const a = this.act;
    const B = m.ball, Ls = m.lastShot, near = !a && !this.has && !m.ballOwner && m.live && B.live && !(Ls && !Ls.blocked && !B.touchedRim && !B.touchedBoard && !B.floor && !B.thru) && B.p[1] < this.standReach * .98 + clamp(-B.v[1] * .13, 0, .9) && this.stun <= 0 ? sat((1.55 - hypot2(B.p[0] - this.x, B.p[2] - this.z)) / .8) * sat((Math.cos(wrap(Math.atan2(B.p[0] - this.x, B.p[2] - this.z) - an.yaw)) + .3) / .8) : 0; this.rg = lerp(this.rg || 0, near, damp(near > (this.rg || 0) ? .07 : .10, dt)); if (this.rl && (this.rg <= .01 || this.has)) { this.rl = false; an.leanT = [0, 0]; }
    if (this.body.set !== 'G' || a) this.gd = 0; an.tallT = a ? (a.tall ? a.tall(a.t) : 0) : !this.has ? this.up : 0;
    if (this.stealT >= 0) { this.stealT += dt; const t = this.stealT, w = smooth(0, .11, t) * (1 - smooth(.17, .36, t)); if (t > .36) this.stealT = -1; const b = o.has ? o.hd.p : m.ball.p, k = this.stealK || (this.stealK = wrap(Math.atan2(b[0] - this.x, b[2] - this.z) - an.yaw) > 0 ? 'L' : 'R'); const S = this.rig.bp(this.rig.arm[k].u1), d = [b[0] - S[0], b[1] - S[1], b[2] - S[2]], l = Math.hypot(...d), L = (this.rig.arm[k].l1 + this.rig.arm[k].l2) * .97, q = Math.min(1, L / l); an.rig.reachArm(k, [S[0] + d[0] * q * .93, S[1] + d[1] * q, S[2] + d[2] * q * .93], null, w); an.leanT = [.26 * w, 0]; if (this.stealT < 0) { this.stealK = null; an.leanT = [0, 0]; } }
    else if (!a && !this.has && this.up < .3 && this.body.set === 'G' && o.has && this.dist(o) < 3.4) {
      const g = this.gd = lerp(this.gd || 0, 1, damp(.12, dt)), T = this.gt = (this.gt || 0) + dt, b = o.hd.p, side = (b[0] - this.x) * Math.cos(an.yaw) - (b[2] - this.z) * Math.sin(an.yaw) > 0 ? 1 : -1; this.gs = lerp(this.gs ?? side, side, damp(.10, dt)); const near = sat((3.4 - this.dist(o)) / 1.4), s = this.gs, Y = an.root[1], q = this.reach;
      for (const [k, d] of [['L', 1], ['R', -1]]) { const w = .5 + .5 * s * d, wob = Math.sin(T * 5.1 + d) * .018 + Math.sin(T * 3.3 + d * 2) * .014, P = [d * lerp(.50, .30, w) * q * .82, Y + lerp(.14, .20, w) * q + wob + Math.sin(T * 2.3 + d) * .03 * w, lerp(.24, .46, w) * q + wob]; an.rig.armIK(k, M.loc(an, P), M.handQ(k, M.dirs(an, [d * lerp(.55, .10, w), lerp(.35, .62, w), .75]), M.dirs(an, [-d * lerp(.1, .05, w), lerp(.25, -.35, w), lerp(.95, .85, w)])), g * near * .62); }
    } else if (this.rg > .01 && !this.has) {       // 떠도는 공으로 두 손을 뻗는다. 낮은 공이면 몸도 숙인다
      const b = m.ball.p, cy = Math.cos(an.yaw), sy = Math.sin(an.yaw), g = this.rg, low = sat((1.15 - b[1]) / .9); an.leanT = [.66 * low * g, 0]; this.rl = true; for (const [k, d] of [['L', 1], ['R', -1]]) { const A = an.rig.arm[k], Q = an.rig.bp(A.u1), T = [b[0] + cy * d * .125, b[1] + .02, b[2] - sy * d * .125], u = [T[0] - Q[0], T[1] - Q[1], T[2] - Q[2]], l = Math.hypot(...u), q = Math.min(1, (A.l1 + A.l2) * .97 / l); an.rig.reachArm(k, [Q[0] + u[0] * q, Q[1] + u[1] * q, Q[2] + u[2] * q], M.handQ(k, M.dirs(an, [-d * .25, lerp(.55, -.45, low), .75]), M.dirs(an, [-d, .1, .35])), g * .9); }
    } else if (!a && !this.has && this.up > .01) { const k = 'R', w = this.up; for (const k of ['L', 'R']) { const s = k === 'R' ? -1 : 1; an.rig.reachArm(k, M.loc(an, [s * (k === 'R' ? .22 : .46), an.root[1] + this.reach * (k === 'R' ? .93 : .60), k === 'R' ? .26 : .30]), M.handQ(k, [0, 1, 0], [Math.sin(an.yaw), .05, Math.cos(an.yaw)]), w * (k === 'R' ? 1 : .6)); } void k; } void wl; void wr; void P;
  }
  // 모든 팔 동작이 끝난 뒤: 관절이 사람의 가동 범위 안에 있도록 맞춘다
  joints(dt) { const h = this.hd; for (const k of 'LR') { const s = k === 'R' ? 1 : -1, A = h.air, w = !this.has || h.mode === 'none' ? 0 : A ? (A.h === s ? smooth(.10, .03, A.T - A.t) : 0) : k === 'R' ? h.wR : h.wL; this.arms.fit(dt, this.rig, k, w, w > .01 ? h.p : null); } this.an.smoothArms(dt, this.an.tail3); if (this.has) h.fix(); const a = this.act; if (a && a.keep) a.keep(this.an); }
  // ---- 매 프레임 뒷부분 ----
  move(dt, m) {
    this.m = m; const b = this.body, an = this.an, o = m.opp(this), a0 = this.act, px = an.x, pz = an.z; if (!a0) b.step(dt); const B = m.ball.p, tgt = this.has ? (a0 && ['jumper', 'layup', 'dunk', 'floater'].includes(a0.type) ? [C.rim[0], C.rim[1], C.rim[2]] : hypot2(b.vx, b.vz) > 3 ? [this.x + Math.sin(an.yaw) * 4, 1.6, this.z + Math.cos(an.yaw) * 4] : [lerp(o.x, C.rim[0], .35), 1.7, lerp(o.z, C.rim[2], .35)]) : m.ballOwner ? [lerp(o.x, m.ballOwner.hd.p[0], .4), 1.25, lerp(o.z, m.ballOwner.hd.p[2], .4)] : B; for (let i = 0; i < 3; i++) an.lookT[i] = lerp(an.lookT[i], tgt[i], damp(.06, dt)); an.lookW = a0 && (a0.type === 'fall' || a0.type === 'getup') ? .2 : .9;
    const upT = !this.has && !a0 && o.has && o.shot && this.dist(o) < 2.6 && !this.inAir ? 1 : 0; this.up = lerp(this.up, upT, damp(.05, dt)); an.step(dt, b); if (this.has) this.hd.step(dt); else this.hd.releaseHands(dt); an.smoothArms(dt, an.tail2); if (this.has) this.hd.settle(dt); else this.hd.end.L.n = this.hd.end.R.n = 0; if (this.has || !m.ballOwner) void 0;
    if (a0 || an.act) { const ivx = (an.x - px) / dt, ivz = (an.z - pz) / dt; b.x = an.x; b.z = an.z; b.vx = lerp(b.vx, ivx, .5); b.vz = lerp(b.vz, ivz, .5); b.yaw = an.yaw; } if (hypot2(b.vx, b.vz) > .5) { this.last.x = b.vx; this.last.z = b.vz; } if (this.moveT !== undefined) this.moveT += dt;
  }
}
