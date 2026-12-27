// 카메라: 늘 골대를 보는 3인칭(기본), 수비 때도 등 뒤에 붙는 3인칭, 멀리서 보기, 1인칭, 소개·다시 보기용 중계 화면
import { clamp, lerp, sat, smooth, wrap, damp, hypot2 } from '../core/math.js';
import { C, rimDist } from '../sim/court.js';
const RZ = C.rim[2], PI = Math.PI;
export const VIEWS = [{ id: 'back', name: '3인칭' }, { id: 'flip', name: '등 뒤 고정' }, { id: 'far', name: '멀리서' }, { id: 'eye', name: '1인칭' }];
// 임계 감쇠 스프링: 목표가 흔들려도 속도가 이어진다
function sd(o, k, to, T, dt, ang) { const v = 'v' + k, w = 2 / Math.max(1e-4, T), x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), c = ang ? wrap(o[k] - to) : o[k] - to, t = ((o[v] || 0) + w * c) * dt; o[v] = ((o[v] || 0) - w * t) * e; o[k] = (ang ? wrap(to + (c + t) * e) : to + (c + t) * e); return o[k]; }
const nz = (t, s) => Math.sin(t * 1.7 + s) * .5 + Math.sin(t * 2.9 + s * 2.3) * .3 + Math.sin(t * 5.3 + s * 4.1) * .2;
export class Camera {
  constructor(g, b) { this.g = g; this.b = b; this.view = 0; this.o = { yaw: PI, pit: -.1, x: 0, y: 2.2, z: 12, d: 4.2, h: 2.2, s: .55, fov: 46, fx: 0, fz: 8, push: 0 }; this.cut = true; this.tr = 0; this.t = 0; this.side = 1; this.ref = PI; this.held = null; this.zoom = 0; this.eye = [0, 2, 10]; this.look = [0, 1.5, 2]; this.roll = 0; this.hand = .15; this.os = 1; this.ot = 0; }
  snap() { this.cut = true; }
  shake(v) { this.tr = Math.min(1, this.tr + v); }
  // 세로로 긴 화면에서는 좌우가 보이도록 화각을 넓힌다
  fit(f) { const a = this.g.cam.aspect || 1.6, h = 2 * Math.atan(Math.tan(f * PI / 360) * a) * 180 / PI, need = Math.min(f * 1.28, 62); return h >= need ? f : clamp(2 * Math.atan(Math.tan(need * PI / 360) / a) * 180 / PI, f, 78); }
  // ---- 경기 중 ----
  game(dt, m, i) {
    this.g.post.dof = 0; const p = m.P[i], q = m.P[1 - i], o = this.o, cut = this.cut, b = m.ball, S = (k, to, T, a) => { if (cut) { o[k] = a ? wrap(to) : to; o['v' + k] = 0; return o[k]; } return sd(o, k, to, T, dt, a); }; this.cut = false; this.t += dt; const px = p.x, pz = p.z, d = rimDist(px, pz), v = hypot2(p.body.vx, p.body.vz), y0 = p.an.lastH ? Math.max(0, p.an.lastH[1] - p.an.leg * .98) : 0, flip = this.view === 1, base = this.view === 2 ? this.hoop(m, p, q) : null; let wq = 0, wb = 0, orb = 0;
    const L = m.lastShot, mineAir = !m.ballOwner && L && L.p === p && !L.blocked && !b.touchedRim, atk = p.has || mineAir || (m.phase === 'dead' && L && L.p === p), def = !atk && q.has; this.st = atk ? 'atk' : def ? 'def' : 'loose'; let yaw, D, H, sh, T, fov = 46, pit;
    const ry = Math.atan2(-px, RZ - pz), hold = (y, w) => o.yaw + wrap(y - o.yaw) * w;
    const face = (y, r) => PI + clamp(wrap(y - PI), -1.2, 1.2) * lerp(.30, 1, smooth(1.2, 5.0, r)), slowT = r => lerp(.62, .30, smooth(1.5, 5, r));
    if (atk) { yaw = face(ry, d); D = lerp(4.45, 3.7, smooth(2, 5.5, d)); H = lerp(2.55, 2.02, smooth(1.5, 5, d)); sh = .52; T = slowT(d); pit = -.105; }
    else if (def && !flip) {   // 수비: 공격수 뒤에서 골대를 보며 둘을 함께 담는다. 비스듬히 돌아 서로 가리지 않게 한다
      const rq = rimDist(q.x, q.z), y0q = Math.atan2(-q.x, RZ - q.z), lt = (px - q.x) * -Math.cos(y0q) + (pz - q.z) * Math.sin(y0q); if (cut) { this.os = lt < -.05 ? -1 : 1; this.ot = 0; } else if (lt * this.os < -.35) { this.ot += dt; if (this.ot > .3) { this.os = -this.os; this.ot = 0; } } else this.ot = 0;
      yaw = face(y0q, rq); orb = this.os * .30; wq = .62; D = 4.3 + Math.min(1.5, p.dist(q) * .24); H = 2.55; sh = 0; T = slowT(rq); pit = -.15;
    } else if (def) { const dq = p.dist(q), yo = Math.atan2(q.x - px, q.z - pz), yr = Math.atan2(q.x, Math.max(.4, q.z - RZ)), w = clamp((dq - .7) / 1.6, .12, .8), rq = rimDist(q.x, q.z); yaw = yr + wrap(yo - yr) * w; if (Math.abs(wrap(yaw)) > 2.2) yaw = yr; yaw = hold(yaw, cut ? 1 : lerp(.35, 1, smooth(.6, 2.6, rq))); D = lerp(4.3, 3.75, smooth(2, 6, d)); H = lerp(2.75, 2.2, smooth(1.5, 5, d)); sh = .62; T = .24; pit = -.125; }
    else { const far = b.touchedRim || b.touchedBoard || (L && L.blocked) || b.floor ? sat((rimDist(b.p[0], b.p[2]) - 1.2) / 2.2) : 0, tx = b.p[0] * far, tz = lerp(RZ, b.p[2], far), dd = hypot2(tx - px, tz - pz); yaw = flip ? hold(Math.atan2(tx - px, tz - pz), smooth(.5, 2.2, dd)) : face(ry, d); wb = flip ? 0 : .42; D = flip ? 4.7 : 5.0 + Math.max(0, Math.min(3, b.p[2] - pz)) * .5; H = 2.75; sh = .35; T = flip ? .30 : slowT(d); pit = -.12; }
    if (p.sprinting && v > 4) fov += 3; if (m.phase === 'ready') T = .2; S('yaw', yaw, T, true); S('orb', orb, .5); S('wq', wq, .4); S('wb', wb, .4); S('d', D, .4); S('h', H, .4); S('s', sh, .5); { const bx = clamp(b.p[0] - px, -4, 4), bz = clamp(b.p[2] - pz, -3, 4); S('fx', px + (q.x - px) * o.wq + bx * o.wb, .085 + o.wb * .25); S('fz', pz + (q.z - pz) * o.wq + bz * o.wb, .085 + o.wb * .25); } S('fy', y0 * .55, .10); S('fov', fov, .25);
    if (this.view === 3) { this.first(dt, m, p, q, S, atk, def, cut); this.apply(dt); return; }
    if (base) { S('yaw', base.yaw, .55, true); S('d', base.D, .5); S('h', base.H, .5); S('s', 0, .4); S('fx', base.x, .28); S('fz', base.z, .28); pit = base.pit; }
    const yw = o.yaw + (base ? 0 : o.orb), sn = Math.sin(yw), cs = Math.cos(yw), rx = -cs, rz = sn; let x = o.fx - sn * o.d + rx * o.s, z = o.fz - cs * o.d + rz * o.s, y = o.h + o.fy; const B = this.b;
    // 벽 안쪽으로: 막히면 가까이 붙고 조금 올라간다
    let k = 1; const lim = (a, f, lo, hi) => { if (a < lo && a < f) k = Math.min(k, (f - lo) / (f - a)); if (a > hi && a > f) k = Math.min(k, (hi - f) / (a - f)); }; lim(x, o.fx, -B.x, B.x); lim(z, o.fz, B.z0, B.z1); k = clamp(k, .28, 1); if (k < 1) { x = o.fx + (x - o.fx) * k; z = o.fz + (z - o.fz) * k; y += (1 - k) * 1.0; } x = clamp(x, -B.x, B.x); z = clamp(z, B.z0, B.z1);
    // 골대 기둥·백보드가 앞을 막지 않게 옆으로 비킨다
    const zz = clamp(z, B.pole, 1.25), dz = z - zz, need = 1.75; if (Math.abs(dz) < need) { const wx = Math.sqrt(need * need - dz * dz); if (Math.abs(x) > .7) this.side = Math.sign(x); else if (cut) this.side = Math.sign(o.fx - x) || 1; const px2 = Math.abs(x) < wx ? this.side * wx - x : 0; S('push', px2, .28); } else S('push', 0, .28); x += o.push;
    // 바라보는 곳: 선수와 골대(공격수)를 한 화면에
    const lx = o.fx + sn * 3.2 + rx * .25, lz = o.fz + cs * 3.2 + rz * .25;  let P = pit - (y - 2.15) * .09; const half = this.fit(o.fov) * PI / 360, fe = Math.atan2(-y + o.fy * .4, Math.max(.8, hypot2(o.fx - x, o.fz - z))); if (this.st !== 'def' || !flip) { const dr = hypot2(x, z - RZ), top = Math.atan2(3.55 - y, Math.max(.8, dr)); P = Math.max(P, top - half * .86); } else { const tq = Math.atan2(2.3 - y, Math.max(.8, hypot2(q.x - x, q.z - z))); P = Math.max(P, tq - half * .8); } P = Math.min(P, fe + half * (this.st === 'atk' ? .90 : 1.0)); P = clamp(P, -.62, .35); S('pit', P, .22);
    this.eye = [x, y, z]; this.yawL = Math.atan2(lx - x, lz - z); const c = Math.cos(o.pit); this.dir = [Math.sin(this.yawL) * c, Math.sin(o.pit), Math.cos(this.yawL) * c]; this.fov = o.fov; this.roll = 0; this.apply(dt);
  }
  hoop(m, p, q) { const h = m.ballOwner || (p.z > q.z ? p : q), x = p.x * .6 + h.x * .4, z = p.z * .55 + h.z * .45, sp = Math.abs(p.z - q.z); const rel = clamp(wrap(Math.atan2(-x, RZ - z - 1.5) - PI), -.95, .95); return { yaw: PI + rel, x, z: Math.max(p.z, q.z) * .5 + z * .5, D: 5.7 + sp * .25, H: 3.05, pit: -.17 }; }
  // ---- 1인칭: 머리 위치에서, 고개는 목표를 따라 ----
  first(dt, m, p, q, S, atk, def, cut) {
    // 머리 위치는 몸 중심에서의 차이만 부드럽게 한다(달려도 카메라가 몸에 뒤처지지 않는다)
    const R = p.rig, h = R.bp(R.ix.head), o = this.o, a = p.act, down = a && (a.type === 'fall' || a.type === 'getup'), b = m.ball.p, bx = p.an.x, bz = p.an.z; S('hx', h[0] - bx, .10); S('hy', h[1], .05); S('hz', h[2] - bz, .10);
    let tx = 0, ty = 2.2, tz = RZ; if (def) { tx = lerp(q.x, m.ballOwner ? b[0] : q.x, .35); tz = lerp(q.z, m.ballOwner ? b[2] : q.z, .35); ty = q.shot ? 1.75 : 1.2; } else if (!atk) { tx = b[0]; ty = b[1]; tz = b[2]; }
    const dx = tx - bx, dz = tz - bz, d = hypot2(dx, dz); let yw = Math.atan2(dx, dz); if (o.eyaw !== undefined && !cut) yw = o.eyaw + wrap(yw - o.eyaw) * smooth(.35, 1.6, d); S('eyaw', yw, atk ? .24 : .18, true);
    const ex = bx + o.hx + Math.sin(o.eyaw) * .13, ez = bz + o.hz + Math.cos(o.eyaw) * .13, ey = o.hy + .10, dd = Math.max(.9, hypot2(tx - ex, tz - ez)), pt = clamp(Math.atan2(ty - ey, dd), -.55, .72) - (p.has && !p.shot ? .30 * smooth(1.4, 4, d) : def ? .08 : 0); S('epit', down ? .1 : pt, .17); const c = Math.cos(o.epit);
    this.eye = [ex, ey, ez]; this.dir = [Math.sin(o.eyaw) * c, Math.sin(o.epit), Math.cos(o.eyaw) * c]; this.o.yaw = o.eyaw; this.yawL = o.eyaw; S('efov', p.has && !p.shot ? 82 : 74, .4); this.fov = o.efov + (o.fov - 46); this.roll = clamp((p.body.vx * -Math.cos(o.eyaw) + p.body.vz * Math.sin(o.eyaw)) * -.006, -.03, .03);
  }
  // 입력 기준 방향: 스틱을 잡고 있는 동안 화면이 홱 돌아도 가던 방향을 지킨다
  basis(dt, x, y) { const m = hypot2(x, y), a = m > .2 ? Math.atan2(x, y) : null, now = this.yawL ?? this.o.yaw; if (a === null || this.held === null || Math.abs(wrap(a - this.held)) > .55) { this.ref = now; this.held = a; } else { const e = wrap(now - this.ref), r = 1.5 * dt; this.ref = wrap(this.ref + (Math.abs(e) < .5 ? e * damp(.08, dt) : clamp(e, -r, r))); } const s = Math.sin(this.ref), c = Math.cos(this.ref); return [-c * x + s * y, s * x + c * y]; }
  // ---- 중계 화면: 삼각대에 놓고 사람이 돌리는 느낌 ----
  tripod(dt, eye, look, fov, o = {}) { const L = this.look, T = o.T ?? .16; if (this.cut) { this.eye = eye.slice(); this.look = look.slice(); this.fov = fov; this.lv = [0, 0, 0]; } else { const A = this._a || (this._a = {}); for (let k = 0; k < 3; k++) { A['l' + k] = L[k]; A['vl' + k] = this.lv[k]; L[k] = sd(A, 'l' + k, look[k], T, dt); this.lv[k] = A['vl' + k]; this.eye[k] = lerp(this.eye[k], eye[k], damp(o.E ?? .12, dt)); } this.fov = lerp(this.fov, fov, damp(.18, dt)); } const ct = this.cut; this.cut = false; this.t += dt; const h = o.hand ?? .3, d = [this.look[0] - this.eye[0], this.look[1] - this.eye[1], this.look[2] - this.eye[2]], l = Math.hypot(...d) || 1; const ps = this.g.post, fo = o.foc ? Math.hypot(o.foc[0] - this.eye[0], o.foc[1] - this.eye[1], o.foc[2] - this.eye[2]) : l; ps.dof = o.dof ?? .03; ps.focus = ct ? fo : lerp(ps.focus, fo, damp(.10, dt)); this.dir = d.map(x => x / l); this.dir[0] += nz(this.t, 1) * .004 * h; this.dir[1] += nz(this.t, 7) * .004 * h; this.roll = o.roll || 0; this.yawL = Math.atan2(this.dir[0], this.dir[2]); this.o.yaw = this.yawL; this.apply(dt); }
  apply(dt) {
    const c = this.g.cam, e = this.eye, d = this.dir; this.tr = Math.max(0, this.tr - dt * 1.9); const s = this.tr * this.tr, t = this.t * 9; c.position.set(e[0] + nz(t, 3) * .035 * s, Math.max(.12, e[1] + nz(t, 5) * .035 * s), e[2] + nz(t, 9) * .035 * s); c.up.set(0, 1, 0); c.lookAt(c.position.x + d[0], c.position.y + d[1], c.position.z + d[2]); c.rotateZ(this.roll + nz(t, 11) * .014 * s); c.rotateX(nz(t, 13) * .016 * s); const f = this.fit(this.fov); if (Math.abs(c.fov - f) > .01) { c.fov = f; c.updateProjectionMatrix(); } c.updateMatrixWorld(true);
  }
}
