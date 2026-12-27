// 선수 고르기·결과 화면의 자세: 공을 옆구리에 끼고 서서 카메라를 본다
import { clamp, lerp, damp } from '../core/math.js'; import { loc, handQ } from '../game/moves.js';
const dir = (an, v) => { const c = Math.cos(an.yaw), s = Math.sin(an.yaw); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
const S = { t: 0, ball: null, w: 1 };
function hip(p, m) { p.an.over = an => { const y = an.root[1] * 1.02, s = p.ch.h / 195, b = loc(an, [-.325 * s, y + .055, .03]); S.at = b; an.rig.armIK('R', loc(an, [-.445 * s, y + .045, .045]), handQ('R', dir(an, [.22, -.28, .95]), dir(an, [.97, .12, -.10])), 1); m.ball.p = b; m.ball.q = [.32, .12, .56, .75]; }; }
function put(p, x, z, yaw) { p.place(x, z, yaw, false); p.has = false; p.yaw0 = yaw; p.hd.free(); p.hd.wL = p.hd.wR = p.hd.wLt = p.hd.wRt = 0; p.an.holding = false; p.an.leanT = [0, 0]; p.an.low = p.an.lowT = 0; p.up = 0; }
export function stand(m, cam) { S.t = 0; S.w = 1; const [a, b] = m.P; put(a, -.60, 7.0, .20); put(b, .60, 7.0, -.20); m.ballOwner = null; m.ball.live = false; hip(a, m); b.an.over = null; for (let i = 0; i < 40; i++) body(m, 1 / 30, [0, 1.6, 12.4]); cam.snap(); }
export function winner(m, cam, w) { S.t = 0; S.w = 0; const p = m.win || m.P[0], o = m.opp(p); put(p, .55, 6.4, .12); put(o, 8, 26, 0); m.ballOwner = null; m.ball.live = false; hip(p, m); o.an.over = null; for (let i = 0; i < 40; i++) body(m, 1 / 30, [0, 1.6, 10]); w.V.forEach(v => { v.show(v.p === p); v.hidden = v.p !== p; v.cloth && v.cloth.reset(); }); cam.snap(); }
function body(m, dt, eye) { for (const p of m.P) { const b = p.body; b.dvx = b.dvz = 0; b.dyaw = p.yaw0; b.set = 'N'; b.stance = 1; b.step(dt); for (let i = 0; i < 3; i++) p.an.lookT[i] = lerp(p.an.lookT[i], eye[i], damp(.2, dt)); p.an.lookW = .85; p.an.step(dt, b); p.hd.releaseHands(dt); } }
export function step(m, dt, cam, w, state) {
  if (!m) return; S.t += dt; const t = S.t; if (state === 'pick') { const wide = innerWidth > innerHeight, d = wide ? 5.15 : 4.7, e = [Math.sin(t * .16) * .32, 1.42, 7 + d], l = [0, wide ? .93 : -.42, 7]; cam.tripod(dt, e, l, wide ? 30 : 33, { T: .3, E: .4, hand: .35, foc: [0, 1.3, 7.1], dof: .085 }); w.V.forEach(v => { v.expr = { smile: .12, squint: .15 }; }); }
  else { const p = m.win || m.P[0], a = .35 + Math.sin(t * .13) * .22, wide = innerWidth > innerHeight, h = p.ch.h / 200; cam.tripod(dt, [p.x + Math.sin(a) * 3.1, 1.30 * h, p.z + Math.cos(a) * 3.1], [p.x - (wide ? .62 : 0), (wide ? 1.28 : .62) * h, p.z], 34, { T: .3, E: .4, hand: .4, foc: [p.x, 1.4, p.z], dof: .045 }); w.V.forEach(v => { v.expr = { smile: .55, squint: .3 }; }); }
  body(m, dt, cam.eye); w.gazeAt = cam.eye.slice();
}
void clamp;
