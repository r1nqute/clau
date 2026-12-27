// 상대 AI: 사람과 똑같은 입력(방향·버튼)만 쓴다. 반응 지연과 실수의 크기로 난이도를 정한다
import { clamp, lerp, sat, wrap, hypot2, rnd, rand, gauss } from '../core/math.js';
import { C, rimDist, isThree } from '../sim/court.js'; import { chance } from './match.js'; import * as M from './moves.js'; import { H } from '../sim/ball.js';
export const LEVELS = [
  { id: 'rookie', name: '입문', react: .34, tm: .105, think: .34, bite: .62, steal: .10, jump: .55, noise: .34, gap: .35, cut: .25 },
  { id: 'pro', name: '보통', react: .24, tm: .070, think: .24, bite: .42, steal: .20, jump: .78, noise: .20, gap: .16, cut: .6 },
  { id: 'star', name: '어려움', react: .17, tm: .046, think: .18, bite: .28, steal: .30, jump: .92, noise: .12, gap: .05, cut: .85 },
  { id: 'legend', name: '전설', react: .12, tm: .030, think: .13, bite: .18, steal: .36, jump: 1, noise: .06, gap: 0, cut: 1 } ];
// 선수마다 다른 공격 성향. th: 슛을 아끼는 정도, cd: 드리블 기술 간격, sb/sp/he: 스텝백·스핀·헤지테이션 비율, chain: 연속 기술, go: 돌파 전 재는 시간
export const STYLE = {
  shooter: { th: -.02, cd: .95, sb: .46, sp: .08, he: .08, chain: .30, size: 1.0 }, dribbler: { th: .20, cd: .62, sb: .22, sp: .16, he: .16, chain: .62, size: .8 },
  dunker: { th: .16, cd: 1.0, sb: .05, sp: .22, he: .22, chain: .22, size: .55 }, blocker: { th: .10, cd: 1.9, sb: .06, sp: .26, he: .06, chain: 0, size: .5 } };
export class AI {
  constructor(p, level = 1) { this.p = p; this.L = LEVELS[level]; this.S = STYLE[p.ch.id]; p.raw = Math.max(0, this.L.bite - .28); this.h = []; this.reset(); }
  reset() { this.tT = 0; this.mode = 'size'; this.side = rnd() < .5 ? 1 : -1; this.sideT = 0; this.moveCd = rand(.3, .9); this.rel = 0; this.seen = 0; this.jumped = false; this.shotSeen = -1; this.biteK = null; this.h.length = 0; this.wait = 0; this.pumpCd = 0; this.stT = rand(.4, 1.4); this.plan = null; this.sizeT = rand(.3, 1.3) * (this.S ? this.S.size : 1); }
  update(dt, m) {
    const p = this.p, i = p.in, o = m.opp(p); i.x = i.z = 0; i.sprint = false; this.time = (this.time || 0) + dt; this.h.push([this.time, o.x, o.z, o.body.vx, o.body.vz]); while (this.h.length > 2 && this.h[1][0] < this.time - this.L.react) this.h.shift(); if (m.phase === 'ready') { if (!this.rdy) { this.reset(); this.rdy = true; } i.shoot = false; return; } this.rdy = false;
    if (!m.live) { i.shoot = false; const t = p === m.win ? 0 : .35; if (m.phase === 'dead' && m.t > .8 && !p.act) { const dx = 0 - p.x, dz = 5.5 - p.z, l = hypot2(dx, dz); if (l > 1.5) { i.x = dx / l * t; i.z = dz / l * t; } } return; }
    if (p.has) this.attack(dt, m, p, i, o); else if (o.has) this.defend(dt, m, p, i, o); else this.chase(dt, m, p, i, o);
    if (p.energy >= 1 && p.spT <= 0 && this.wantSpecial(m, p, o)) i.eSpecial = 1;
  }
  wantSpecial(m, p, o) { const d = rimDist(p.x, p.z); switch (p.ch.id) { case 'blocker': return o.has && rimDist(o.x, o.z) < 6.2; case 'shooter': return p.has && !m.needClear && d < 9; default: return p.has && !m.needClear && m.clock > 5; } }
  go(i, dx, dz, k = 1) { const l = hypot2(dx, dz); if (l < 1e-3) return; i.x = dx / l * k; i.z = dz / l * k; }
  // ---- 공격 ----
  attack(dt, m, p, i, o) {
    const L = this.L, rim = C.rim, d = rimDist(p.x, p.z), g = o.dist(p), to = Math.atan2(rim[0] - p.x, rim[2] - p.z), oa = Math.cos(wrap(Math.atan2(o.x - p.x, o.z - p.z) - to)), a = p.act; this.jumped = false; this.shotSeen = -1; this.moveCd -= dt; this.sideT -= dt; this.pumpCd -= dt; this.tT -= dt; this.sizeT -= dt;
    if (p.shot && !p.shot.released) { if (p.shot.type === 'jumper' && a) { if (this.fake) { i.shoot = a.t < .10; if (!i.shoot) this.fake = false; } else i.shoot = a.t < a.tR + this.err - dt * .5; } else i.shoot = !(a && a.tG) || a.t < a.tG + this.err - dt * .5; return; } i.shoot = false; if (a && !p.free()) { if (a.type === 'stepback' && a.t > .22 && this.afterStep) { this.afterStep = false; const q = this.ev(p, m, g + .5, d); if (q > .72) this.fire(p, i); } if (a.type === 'pump') { this.go(i, rim[0] - p.x, rim[2] - p.z); i.sprint = true; } return; }
    if (m.needClear) { let x = p.x - rim[0], z = p.z - rim[2]; const l = hypot2(x, z) || 1; if (z < l * .35) { x = p.x; z = 9 - p.z; } const l2 = hypot2(x, z); let tx = x / l2, tz = z / l2; if (Math.abs(p.x) > C.W - 1.1) tx = -Math.sign(p.x) * .4; this.go(i, tx, tz); i.sprint = g < 2.5 && p.stam > .3; return; }
    if (this.sideT <= 0) { this.sideT = rand(.8, 1.7); const c = (o.x - p.x) * Math.cos(to) - (o.z - p.z) * Math.sin(to); this.side = Math.abs(c) > .12 ? (c > 0 ? -1 : 1) : (rnd() < .5 ? 1 : -1); if (Math.abs(p.x) > 5.2) this.side = Math.sign(p.x) * (Math.cos(to) < 0 ? 1 : -1) * 1; }
    if (this.tT <= 0) { this.tT = L.think * rand(.8, 1.3);
      const v = hypot2(p.body.vx, p.body.vz), fwd = p.body.vx * Math.sin(to) + p.body.vz * Math.cos(to), up = o.inAir || (o.act && o.act.type === 'block'), open = this.ev(p, m, up ? g + .7 : g, d), late = sat((6.5 - m.clock) / 6), th = lerp(this.taste(p, d), .30, late * late) + gauss() * L.noise * .35; const inLeap = d < 2.55 + Math.min(4.5, v) * .24 + (p.spT > 0 && p.ch.id === 'dunker' ? 1 : 0);
      const shaken = o.stun > 0 || o.slow > .12 || (o.act && (o.act.type === 'fall' || o.act.type === 'getup')); if (shaken) { this.sizeT = 0; this.moveCd = Math.max(this.moveCd, .5); if (d > 4.6 && open > .86 && v < 4.2 && g > 1.35) { this.fire(p, i); return; } }
      if (inLeap && (fwd > 1.4 || d < 1.7) && (g > .55 || oa < .3 || d < 2.1 || late > .3)) { this.fire(p, i); i.sprint = p.canDunk; return; }
      if (open > th && (this.sizeT <= 0 || open > th + .25) && v < 5.2) { const risk = up ? 0 : sat((1.75 - g) / .7) * (.35 + .65 * o.s.block / 100); if (g < 1.6 && oa > .4 && !up && this.pumpCd <= 0 && rnd() < .20 + risk * L.cut * .6 && m.clock > 3) { this.fake = true; this.pumpCd = 2.4; } this.fire(p, i); return; }
      if (g < 2.15 && oa > .1 && this.moveCd <= 0 && p.hd.mode === 'dribble' && d > 2.3) {
        const S = this.S, far = d > 4.4 && d < 8.0, sb = far || (d > 3.4 && d < 6) ? S.sb * (d > 4.4 ? 1 : .6) : 0, u = rnd(), again = rnd() < S.chain; this.moveCd = again ? rand(.30, .46) : S.cd * rand(.75, 1.4); i.eMove = 1; const hand = p.hd.h > 0 ? 1 : -1;
        if (u < sb) { this.go(i, p.x - rim[0], p.z - rim[2]); this.afterStep = true; } else if (u < sb + S.sp && v > 1.2) { this.lat(i, to, -hand, .9); this.side = -hand; this.sideT = 1.1; } else if (u < sb + S.sp + S.he && v > 1.6) { i.x = Math.sin(to); i.z = Math.cos(to); } else { this.lat(i, to, hand, .8); this.side = hand; this.sideT = 1.1; } return; }
    }
    // 돌파 방향: 수비를 옆으로 비켜 간다
    const block = oa > .35 && g < 2.6, wide = p.ch.id === 'shooter' || p.ch.id === 'dribbler' ? .85 : .55; let hold = this.sizeT > 0 && g < 3.2 && d > 5; if (hold && g < 1.0) hold = false; if (hold) { this.lat(i, to, this.side, 0); i.x *= .45; i.z *= .45; return; } this.lat(i, to, block ? this.side : 0, block ? clamp(1.5 - g * .35, .3, 1.35) * (.7 + wide * .6) : 0, 1); const L2 = hypot2(i.x, i.z); i.sprint = p.stam > .25 && (g < 3 || d < 7); void L2; if (d < 1.2) { this.fire(p, i); }
    if (Math.abs(p.x) > C.W - .8 && Math.sign(i.x) === Math.sign(p.x)) i.x = 0;
  }
  lat(i, to, s, k, f = 1) { const c = Math.cos(to), n = Math.sin(to); this.go(i, n * f + c * s * k, c * f - n * s * k); }
  fire(p, i) { i.eShoot = 1; i.shoot = true; this.err = clamp(gauss() * this.L.tm, -.2, .16); }
  ev(p, m, g, d) { if (d > 9.2) return 0; const three = isThree(p.x, p.z), mv = hypot2(p.body.vx, p.body.vz); return chance(p, { type: 'jumper', d, three }, sat((1.95 - g) / 1.25) * .85, .93) * (three ? 3 : 2) * (mv > 3.5 ? .9 : 1); }
  taste(p, d) { const s = p.s, drive = (s.speed * .3 + s.layup * .35 + s.dunk * .35) / 100, sh = Math.max(s.three, s.mid) / 100; return clamp(.98 + (drive - sh) * .9 + this.S.th + (d > 4 ? 0 : .05), .62, 1.5); }
  // ---- 수비 ----
  defend(dt, m, p, i, o) {
    const L = this.L, h = this.h[0], rim = C.rim, ox = h[1] + h[3] * L.react * .6, oz = h[2] + h[4] * L.react * .6, od = hypot2(ox - rim[0], oz - rim[2]) || 1, g = o.dist(p), s = o.shot, a = o.act; i.shoot = false; this.fake = false;
    if (s && !s.released) { if (this.shotSeen < 0) { this.shotSeen = 0; this.jumped = false; this.biteK = rnd() < L.jump; this.jt = L.react * rand(.75, 1.35); } this.shotSeen += dt; const jump = s.type === 'jumper'; if (!this.jumped && this.shotSeen > this.jt && this.biteK && g < (jump ? 2.3 : 2.7) && !p.act) { const need = a && a.tR ? a.tR - a.t : a && a.tc ? a.tc - a.t : .1, T = .20 + M.airT(p.jumpMax * .86) * .34; if (need < T + .05) { i.eShoot = 1; this.jumped = true; } } const tx = jump ? o.x + (rim[0] - o.x) / od * .75 : lerp(o.x, rim[0], .72), tz = jump ? o.z + (rim[2] - o.z) / od * .75 : lerp(o.z, rim[2], .72); this.go(i, tx - p.x, tz - p.z, sat(hypot2(tx - p.x, tz - p.z) * 2)); i.sprint = true; return; }
    if (a && a.type === 'pump' && this.shotSeen >= 0 && !this.jumped && this.shotSeen > this.jt * .6 && g < 1.9 && !p.act) { if (rnd() < L.bite) { i.eShoot = 1; } this.jumped = true; } if (!a || a.type !== 'pump') this.shotSeen = -1;
    const thr = isThree(o.x, o.z) ? o.s.three : o.s.mid, qk = (o.s.speed - p.s.speed) * .010; let gap = od > 9 ? 2.6 : lerp(1.95, 1.02, sat((thr - 45) / 50)) + clamp(qk, -.15, .35) + L.gap * .6; if (o.spT > 0 && o.ch.id === 'shooter') gap = .95; if (od < 4.2) gap = Math.min(gap, .95 + L.gap * .3); if (m.needClear) gap = Math.max(gap, 1.5);
    let tx = ox + (rim[0] - ox) / od * Math.min(gap, od * .6), tz = oz + (rim[2] - oz) / od * Math.min(gap, od * .6); this.chaseT = 0;
    // 돌파: 공격수가 지금 속도로 갈 때 내가 먼저 설 수 있는 길목을 찾는다
    const vx = h[3], vz = h[4], vo = hypot2(vx, vz); if (vo > 2.0 && (vx * (rim[0] - ox) + vz * (rim[2] - oz)) / (od * vo) > .2) { const vd = p.vmax * .90; for (let t = .1; t < 1.35; t += .09) { const u = Math.min(t, (od - .5) / vo), ax = ox + vx * u, az = oz + vz * u, r = hypot2(ax - rim[0], az - rim[2]) || 1, X = ax + (rim[0] - ax) / r * Math.min(.80, r * .7), Z = az + (rim[2] - az) / r * Math.min(.80, r * .7); if (hypot2(X - p.x, Z - p.z) <= vd * t * .92 + .10 || t > 1.25) { tx = lerp(tx, X, L.cut); tz = lerp(tz, Z, L.cut); this.chaseT = 1; break; } } }
    const dx = tx - p.x, dz = tz - p.z, l = hypot2(dx, dz); this.go(i, dx, dz, sat(l * 2.6)); i.sprint = l > (this.chaseT ? .45 : .8) && p.stam > .12; if (l < .07) { i.x = i.z = 0; }
    this.stT -= dt; if (this.stT <= 0) { this.stT = rand(.35, .9); const e = o.hd.p, dd = hypot2(e[0] - p.x, e[2] - p.z); if (dd < 1.12 && g < 1.5 && !p.act && rnd() < L.steal * lerp(.45, 1.5, p.s.steal / 100) * (m.clock < 4 ? .5 : 1)) i.eSteal = 1; }
  }
  // ---- 떠 있는 공 ----
  chase(dt, m, p, i, o) {
    const b = m.ball, q = this.land(m), dx = q.x - p.x, dz = q.z - p.z, l = hypot2(dx, dz), L = m.lastShot; i.shoot = false; let tx = dx, tz = dz; if (L && !L.blocked && !b.touchedRim && !b.touchedBoard && !b.floor && !b.thru) { const s = p === L.p ? 1.9 : 1.45, a = Math.atan2(L.p.x * -.5, 2.5) + (p === L.p ? 0 : .25), X = C.rim[0] + Math.sin(a) * s, Z = C.rim[2] + Math.cos(a) * s; this.go(i, X - p.x, Z - p.z, sat(hypot2(X - p.x, Z - p.z) * 1.5)); i.sprint = hypot2(X - p.x, Z - p.z) > 2; return; }
    this.go(i, tx, tz, sat(l * 3)); i.sprint = l > .9; if (l < .10) i.x = i.z = 0; const top = p.standReach + p.jumpMax * .60; if (!p.act && l < 1.0 && b.p[1] > p.standReach * .9 && q.tTop < .20 + M.airT(p.jumpMax * .9) * .5 + this.L.react * .25 && q.tTop > .05 && rnd() < .5) { i.eShoot = 1; } void top;
  }
  // 떠도는 공을 어디서 만날지: 공의 앞길을 미리 굴려 보고 제때 닿을 수 있는 가장 이른 자리를 고른다
  land(m) {
    if (this.lt === m.frame && this.lq) return this.lq; const b = m.ball.clone(), p = this.p, top = p.standReach + p.jumpMax * .55, v = p.vmax * .88, on = (t, pad) => hypot2(b.p[0] - p.x, b.p[2] - p.z) <= v * t + pad; let t = 0, tT = 9, x = b.p[0], z = b.p[2]; for (let k = 0; k < 170; k++) { b.sub(H); t += H; x = b.p[0]; z = b.p[2]; const y = b.p[1]; if (b.v[1] < 0 && y < top && y > top - .3 && on(t, .6)) { tT = t; break; } if (y < 1.4 && on(t, .30)) break; } this.lt = m.frame; const e = this.L.noise * .5; this.lq = { x: clamp(x, -C.W - .3, C.W + .3) + (this.ex || 0) * e, z: clamp(z, .1, C.L + .3) + (this.ez || 0) * e, tTop: tT }; if (rnd() < .05) { this.ex = gauss(); this.ez = gauss(); } return this.lq;
  }
}
