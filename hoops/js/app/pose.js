// 선수 고르기·결과 화면의 자세: 공을 옆구리에 끼고 서서 카메라를 본다
import { clamp, lerp, damp } from '../core/math.js'; import { loc, handQ } from '../game/moves.js';
const dir = (an, v) => { const c = Math.cos(an.yaw), s = Math.sin(an.yaw); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
const S = { t: 0, ball: null, w: 1 };
// 서는 자리 [x, z, 방향]: p = 고르기, w = 결과. 공원은 골대 뒤에 있는 해가 얼굴을 비스듬히 비추는 쪽으로 돌려 세운다
const AT = { gym: { p: [0, 7, 0], w: [.55, 6.4, 0] }, park: { p: [0, 8.6, 2.9], w: [.2, 8.4, 2.6] } }; let A = AT.gym;
const at = (o, x, z) => { const c = Math.cos(o[2]), s = Math.sin(o[2]); return [o[0] + x * c + z * s, o[1] - x * s + z * c]; };
function hip(p, m) { p.an.over = an => { const y = an.root[1] * 1.02, s = p.ch.h / 195, b = loc(an, [-.325 * s, y + .055, .03]); S.at = b; an.rig.armIK('R', loc(an, [-.445 * s, y + .045, .045]), handQ('R', dir(an, [.22, -.28, .95]), dir(an, [.97, .12, -.10])), 1); m.ball.p = b; m.ball.q = [.32, .12, .56, .75]; }; }
function put(p, x, z, yaw) { p.place(x, z, yaw, false); p.has = false; p.yaw0 = yaw; p.hd.free(); p.hd.wL = p.hd.wR = p.hd.wLt = p.hd.wRt = 0; p.an.holding = false; p.an.leanT = [0, 0]; p.an.low = p.an.lowT = 0; p.up = 0; }
export function stand(m, cam, map) { A = AT[map] || AT.gym; S.t = 0; S.w = 1; const [a, b] = m.P, o = A.p, u = at(o, -.60, 0), v = at(o, .60, 0), e = at(o, 0, 5.4); put(a, u[0], u[1], o[2] + .20); put(b, v[0], v[1], o[2] - .20); m.ballOwner = null; m.ball.live = false; hip(a, m); b.an.over = null; for (let i = 0; i < 40; i++) body(m, 1 / 30, [e[0], 1.6, e[1]]); cam.snap(); }
export function winner(m, cam, w, map) { A = AT[map] || AT.gym; S.t = 0; S.w = 0; const p = m.win || m.P[0], o = m.opp(p), q = A.w, e = at(q, 0, 3.6); put(p, q[0], q[1], q[2] + .12); put(o, 8, 26, 0); m.ballOwner = null; m.ball.live = false; hip(p, m); o.an.over = null; for (let i = 0; i < 40; i++) body(m, 1 / 30, [e[0], 1.6, e[1]]); w.V.forEach(v => { v.show(v.p === p); v.hidden = v.p !== p; v.cloth && v.cloth.reset(); }); cam.snap(); }
function body(m, dt, eye) { for (const p of m.P) { const b = p.body; b.dvx = b.dvz = 0; b.dyaw = p.yaw0; b.set = 'N'; b.stance = 1; b.step(dt); for (let i = 0; i < 3; i++) p.an.lookT[i] = lerp(p.an.lookT[i], eye[i], damp(.2, dt)); p.an.lookW = .85; p.an.step(dt, b); p.hd.releaseHands(dt); } }
export function step(m, dt, cam, w, state) {
  if (!m) return; S.t += dt; const t = S.t; if (state === 'pick') { const wide = innerWidth > innerHeight, d = wide ? 5.15 : 4.7, o = A.p, q = at(o, Math.sin(t * .16) * .32, d), f = at(o, 0, .1), e = [q[0], 1.42, q[1]], l = [o[0], wide ? .93 : -.42, o[1]]; cam.tripod(dt, e, l, wide ? 30 : 33, { T: .3, E: .4, hand: .35, foc: [f[0], 1.3, f[1]], dof: .085 }); w.V.forEach(v => { v.expr = { smile: .12, squint: .15 }; }); }
  else { const p = m.win || m.P[0], a = .35 + Math.sin(t * .13) * .22, wide = innerWidth > innerHeight, h = p.ch.h / 200, o = [p.x, p.z, A.w[2]], e = at(o, Math.sin(a) * 3.1, Math.cos(a) * 3.1), l = at(o, wide ? -.62 : 0, 0); cam.tripod(dt, [e[0], 1.30 * h, e[1]], [l[0], (wide ? 1.28 : .62) * h, l[1]], 34, { T: .3, E: .4, hand: .4, foc: [p.x, 1.4, p.z], dof: .045 }); w.V.forEach(v => { v.expr = { smile: .55, squint: .3 }; }); }
  body(m, dt, cam.eye); w.gazeAt = cam.eye.slice();
}
void clamp;
