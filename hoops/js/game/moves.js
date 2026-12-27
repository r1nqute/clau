// 동작 만들기: 캡처 클립의 구간을 시간·거리에 맞춰 늘이고, 팔과 공의 길을 얹는다
import { clamp, lerp, smooth, sat, wrap, hypot2, qmat, qrot, qslerp, PI } from '../core/math.js';
import { MASK } from '../anim/animator.js'; import { wristTo } from '../anim/rom.js'; import { C } from '../sim/court.js';
export const GV = 9.81; const v3 = (x, y, z) => [x, y, z];
export function handQ(k, f, n) { const s = k === 'R' ? -1 : 1, x = [f[0] * s, f[1] * s, f[2] * s], l = Math.hypot(...x) || 1; for (let i = 0; i < 3; i++) x[i] /= l; let y = [-n[0], -n[1], -n[2]]; const d = y[0] * x[0] + y[1] * x[1] + y[2] * x[2]; y = y.map((a, i) => a - x[i] * d); const m = Math.hypot(...y) || 1; y = y.map(a => a / m); return qmat([0, 0, 0, 1], x[0], x[1], x[2], y[0], y[1], y[2], x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]); }
const key = (ks, t) => { let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++; const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)], u = smooth(a[0], Math.max(a[0] + 1e-4, b[0]), t); return Array.isArray(a[1]) ? a[1].map((x, j) => lerp(x, b[1][j], u)) : lerp(a[1], b[1], u); };
export { key };
// key와 같은 표를 멈추지 않고 지나가는 곡선(양 끝만 느리게)
const spl = (ks, t, end = null) => { const n = ks.length; if (t <= ks[0][0]) return ks[0][1].slice(); if (t >= ks[n - 1][0]) return ks[n - 1][1].slice(); let i = 0; while (i < n - 2 && t >= ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, tan = (j, c) => j <= 0 ? 0 : j >= n - 1 ? end ? end[c] : 0 : (ks[j + 1][1][c] - ks[j - 1][1][c]) / (ks[j + 1][0] - ks[j - 1][0]), u2 = u * u, u3 = u2 * u; return a[1].map((x, c) => (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * tan(i, c) + (3 * u2 - 2 * u3) * b[1][c] + (u3 - u2) * h * tan(i + 1, c)); };
export const loc = (an, v) => { const c = Math.cos(an.yaw), s = Math.sin(an.yaw); return [an.x + v[0] * c + v[2] * s, v[1], an.z - v[0] * s + v[2] * c]; };
export const airT = h => 2 * Math.sqrt(2 * Math.max(.02, h) / GV);
// 공중 구간의 엉덩이 높이는 포물선
export function flight(an, clip, map, t0, t1, m = 0) { const y = t => { const f = an.mapF(clip, map, t), i = Math.floor(f); return an.db.py[i] * an.leg; }, a = y(t0), b = y(t1), T = t1 - t0, v = GV * T / 2 + (b - a) / T; return (t, c) => { if (t <= t0) return c; if (t >= t1) return c + (b - y(t1)) * 0; const u = t - t0; return a + v * u - GV * u * u / 2; }; }
export const armReach = rig => { const I = rig.ix, sh = rig.p[I['upperarm01.R'] * 3 + 1] - rig.hip[1]; return sh + rig.arm.R.l1 + rig.arm.R.l2 + .075; };   // 어깨가 따라 올라가는 몫 포함
// 선 자세에서 골반 높이를 1로 볼 때 필요한 도약 높이
export function needJump(rig, handY, bend = .97) { return handY - (rig.leg * .93 + rig.ankle) - armReach(rig) * bend; }

// ---- 점프슛 ----  q: 빠르기(1 기본), v: 달려오던 속도(앞 방향), h: 도약 높이
export function jumper(p, o = {}) {
  const an = p.an, q = o.q || 1, run = o.run || 0, h = o.h ?? .30, T = airT(h), t0 = (run > .8 ? .56 : .44) / q, c0 = run > .8 ? 2.27 : 2.56, tL = t0 + T, tR = t0 + T * .44, m = p.lefty ? 1 : 0;
  const map = [[0, c0], [t0 * .62, run > .8 ? 2.86 : 2.92], [t0, 3.12], [tR, 3.42], [tL, 3.72], [tL + .16, 3.86], [tL + .5, 4.2]];
  const sg = m ? -1 : 1, shot = m ? 'L' : 'R', off = m ? 'R' : 'L';
  return { type: 'jumper', clip: '124_05', map, m, half: o.half || .11, scale: run > .8 ? clamp(.5 + run * .30, .6, 1.9) : .5, vx: o.vx || 0, vz: o.vz || 0, drag: o.drag ?? 5, tR, t0, tL, win: [t0 - .02, tR + T * .22], y: flight(an, '124_05', map, t0, tL, m), air: t => t > t0 && t < tL, face: o.face, faceH: .09, faceW: t => t < tR ? 1 : 0, bend: o.fade ? t => [-.30 * smooth(t0 - .1, tR, t) * (1 - smooth(tL, tL + .25, t)), 0, 0] : null,
    ball: t => t < t0 * .8 ? { wL: 1, wR: 1 } : { ['w' + off]: lerp(1, 0, smooth(t0 * .8, tR - .03, t)), ['w' + shot]: 1 }, shot, ev: [[t0, 'jump'], [tL, 'land']], cancel: tL + .12, post: tR };
}
// 슛 페이크: 올렸다가 내린다
export const pump = p => ({ type: 'pump', clip: '78_22.A', map: [[0, 1.66], [.24, 2.06], [.36, 2.2], [.62, 2.86]], m: p.lefty ? 1 : 0, half: .09, scale: .4, ball: () => ({ wL: 1, wR: 1 }), cancel: .34, face: p.faceRim, ev: [] });
// 스텝백: 폭발적인 첫걸음을 거꾸로 돌려 뒤로 밀어낸다
export function stepback(p, o) { const m = p.hd.h > 0 ? 0 : 1; return { type: 'stepback', clip: '78_32', map: [[0, .56], [.10, .46], [.40, .12], [.52, .06]], m, half: .09, scale: o.d || 1.15, ball: () => ({ wL: 1, wR: 1 }), cancel: .30, face: p.faceRim, faceH: .10, ev: [[.03, 'squeak'], [.36, 'plant']] }; }
// 스핀: h 손 드리블에서 반대쪽으로 돈다
export function spin(p, o) { const m = p.hd.h > 0 ? 0 : 1; return { type: 'spin', clip: '78_13', map: [[0, .12], [.58, .95], [.74, 1.12]], m, half: .10, scale: o.s || 1, dribble: true, cancel: .55, yawScale: o.yaw || 1, ev: [[.12, 'squeak']] }; }

// 달려 뛰는 캡처(127_25)는 공중에서 몸통이 37도까지 숙는다. 골밑 동작에 맞게 세워 주는 양(클립 시각 기준)
const LIFT = [[.28, [0]], [.50, [-.10]], [.63, [-.38]], [.77, [-.56]], [.91, [-.37]], [1.055, [-.12]], [1.20, [-.06]], [1.35, [0]]], lift = (a, t) => a.clip === '127_25' ? spl(LIFT, an0(a.map, t))[0] : 0;
// ---- 골밑: 달려와 한 발로 뜬다 ---- o: {hand, h, tx, tz(뿌리 목표), yaw, tc(닿는 순간 비율)}
export function leap(p, o) {
  const an = p.an, h = o.h, T = airT(h), t0 = o.t0 || .30, k = o.k ?? .5, tc = t0 + T * k, tL = t0 + T + (o.hang || 0), m = o.hand > 0 ? 0 : 1, two = o.two;
  const clip = two ? '124_06' : '127_25', map = two ? [[0, 2.52], [t0, 3.03], [t0 + T * .5, 3.40], [t0 + T, 3.80], [t0 + T + .14, 3.95], [t0 + T + .5, 4.4]] : [[0, .22], [t0, .50], [t0 + T * .45, .80], [t0 + T, 1.20], [t0 + T + .10, 1.30], [t0 + T + .30, 1.50]];
  return { type: o.type, clip, map, m, half: .10, scale: o.scale ?? 1, warp: { t: tc, x: o.tx, z: o.tz, yaw: o.yaw }, y: flight(an, clip, map, t0, t0 + T, m), air: t => t > t0 && t < t0 + T, t0, tc, tL: t0 + T, T, ev: [[t0, 'jump'], [tc, 'contact'], [t0 + T, 'land']], cancel: t0 + T + (two ? .18 : .08), hand: o.hand, noLook: false };
}
// ---- 공을 쥐는 두 손 ---- 좌표는 몸 기준 [왼쪽, 골반에서 위, 앞]
export const local = (an, q) => { const c = Math.cos(an.yaw), s = Math.sin(an.yaw), x = q[0] - an.x, z = q[2] - an.z; return [x * c - z * s, q[1] - an.root[1], x * s + z * c]; };
export const world = (an, g) => loc(an, [g[0], an.root[1] + g[1], g[2]]);
// 앞으로 숙인 가슴과 배를 공이 뚫지 않을 만큼 앞에 둔다
export function clearBody(an, g) { const L = an.rig.bp(an.rig.arm.L.u1), R = an.rig.bp(an.rig.arm.R.u1), c = local(an, [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2, (L[2] + R[2]) / 2]), k = clamp(g[1] / Math.max(.2, c[1]), 0, 1.25), lim = c[2] * k + .29 * (1 - smooth(c[1] + .12, c[1] + .42, g[1])) * smooth(.62, .30, Math.abs(g[0] - c[0] * k)); if (g[2] < lim) g[2] = lim; return g; }
const cupQ = (an, k, y) => { const s = k === 'R' ? -1 : 1, u = smooth(-.1, 1.0, y); return handQ(k, dirs(an, [-s * .10, lerp(-.30, 1, u), lerp(.95, .22, u)]), dirs(an, [-s, .14, lerp(.02, .45, u)])); };
export function cup(an, k, g, w = 1) { const Q = cupQ(an, k, g[1]), C = world(an, g); return { P: wristFor(an.rig, k, C, Q), Q, w }; }
// 드리블하던 공(또는 잡은 공)을 두 손으로 모아 올리는 길: p0에서 옆구리 앞을 지나 가슴 앞으로
function gather(p, a, s) {
  let tg = a.t0 - .06, p0 = null, tc = 0; a.tg = tg; const g2 = [-s * .15, .44, .40];
  const at = t => { const u = clamp((t - tc) / Math.max(.08, tg - tc), 0, 1), hi = sat((p0[1] - .30) / .35), g1 = [-s * .25, lerp(-.02, .46, hi), .46], v = 1 - u; return clearBody(p.an, [0, 1, 2].map(i => v * v * p0[i] + 2 * u * v * g1[i] + u * u * g2[i])); };
  return t => { if (!p0) { const A = p.hd.air; if (A) { tc = Math.min(A.T - A.t, tg); a.tg = tg = Math.max(tg, tc + .17); p0 = [-A.h * .25, .02, .44]; } else p0 = local(p.an, p.hd.p); } return at(Math.max(t, tc)); };
}
const mixT = (A, P, Q, x) => { const q = [0, 0, 0, 1]; qslerp(q, A.Q, Q, x); return [A.P.map((v, i) => lerp(v, P[i], x)), q]; };
// 한 손으로 올라가는 동안: 던지는 손 K는 P·Q로, 다른 손 O는 공을 받치다가 떨어져 몸을 지킨다
// Q가 함수면 던지는 손의 방향을 관절 각도 [아래팔 돌림, 꺾임, 옆 꺾임]로 정한다
function carry(p, a, s, G, K, O, P, Q, w, t, rel, off, el = null) {
  const an = p.an, r = an.rig, g = G(t), x = smooth(a.tg - .08, a.tg + .11, t), A = cup(an, K, g); if (typeof Q === 'function') { r.reachArm(K, A.P.map((v, i) => lerp(v, P[i], x)), x < .999 ? A.Q : null, w, 1, el); wristTo(r, K, ...Q(t), x * w); } else { const [PK, QK] = x < .999 ? mixT(A, P, Q, x) : [P, Q]; r.reachArm(K, PK, QK, w); }
  rel = Math.max(rel, a.tg + .08); const y = smooth(rel, rel + .16, t), n = r.palmNormal(K), c = r.palmPos(K), C = local(an, [c[0] + n[0] * .1195, c[1] + n[1] * .1195, c[2] + n[2] * .1195]), B = cup(an, O, C), T = world(an, off); if (y < .001) r.reachArm(O, B.P, B.Q, w); else { r.reachArm(O, B.P.map((v, i) => lerp(v, T[i], y)), null, w); r.handTo(O, B.Q, w * (1 - y)); }
}
export function layup(p, o) {
  const a = leap(p, { type: 'layup', ...o }), K = o.hand > 0 ? 'R' : 'L', O = o.hand > 0 ? 'L' : 'R', s = o.hand, G = gather(p, a, s); a.shot = K; a.tR = a.tc;
  // 손: over는 손바닥이 앞으로 가는 밀어 넣기, 아니면 손바닥이 위로 가는 핑거롤. 놓는 순간 손목을 튕긴다
  const over = !!o.over, wr = t => { const f = smooth(a.tc - .05, a.tc + .10, t); return over ? [lerp(48, 66, f), lerp(-58, 34, f), 0] : [lerp(-76, -60, f), lerp(-52, 14, f), 0]; };
  a.arms = (an, t) => { const w = smooth(-.02, .10, t) * (1 - smooth(a.tc + .16, a.tL + .05, t)); if (w < .01) return; const u = smooth(a.t0 - .05, a.tc, t), hi = armReach(an.rig) * lerp(.35, .955, u); carry(p, a, s, G, K, O, world(an, [-s * lerp(.18, .11, u), hi, lerp(.30, over ? .22 : .34, u)]), wr, w, t, a.t0 + .02, [s * .36, lerp(.40, .52, u), .46]); };
  a.bend = t => [lift(a, t), 0];
  a.ball = t => t < a.t0 ? { wL: 1, wR: 1 } : { ['w' + K]: 1, ['w' + O]: 1 - smooth(a.t0, a.t0 + .06, t) }; a.ballAt = G; a.release = a.tc; return a;
}
export const dirs = (an, v) => { const c = Math.cos(an.yaw), s = Math.sin(an.yaw); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
export function floater(p, o) { const a = layup(p, { ...o, type: 'floater', k: .42 }); a.type = 'floater'; return a; }
// 덩크. style: one, two, tomahawk, windmill
// 한 손 덩크의 손목 길(몸 기준, 도약~접촉을 0~1로 본 시각)과 손목 각도 [아래팔 돌림, 꺾임, 옆 꺾임]. 윈드밀은 공을 손목 안쪽으로 감아쥐고 옆으로 크게 돈다
const SLAM = {
  one: { p: (s, R) => [[-.35, [-s * .16, .30, .30]], [.18, [-s * .24, .64, .30]], [.60, [-s * .29, R * .87, -.03]], [1, [-s * .08, R, .42]]], w: [[0, [15, -34, 0]], [.55, [35, -30, 0]], [.80, [55, 0, 0]], [1, [62, 46, 0]]] },
  tomahawk: { p: (s, R) => [[-.35, [-s * .16, .30, .30]], [.20, [-s * .26, .78, .24]], [.60, [-s * .24, R * .80, -.20]], [1, [-s * .08, R, .42]]], w: [[0, [15, -30, 0]], [.50, [30, -18, 0]], [.76, [48, 14, 0]], [1, [62, 50, 0]]] },
  windmill: { p: (s, R) => [[-.35, [-s * .16, .30, .30]], [.24, [-s * .46, -.02, .18]], [.50, [-s * .76, .34, -.14]], [.74, [-s * .46, R * .86, -.10]], [1, [-s * .08, R, .42]]], w: [[-.1, [0, 0, 0]], [.20, [8, 58, 0]], [.55, [22, 66, 0]], [.78, [48, 52, 0]], [1, [62, 48, 0]]], e: [[0, [.40, -.25, -1]], [.32, [.35, -.40, -1]], [.48, [.28, -.60, -.85]], [.62, [.20, -.95, -.50]], [.78, [.45, -.75, .45]], [.92, [.60, -.35, .85]], [1, [.55, -.30, .85]]] } };
export function dunk(p, o) {
  const a = leap(p, { type: 'dunk', k: .52, ...o }), st = o.style || 'one', s = o.hand, K = s > 0 ? 'R' : 'L', O = s > 0 ? 'L' : 'R', rim = C.rim, hang = o.hangT || 0, two = st === 'two', t0 = a.t0, tc = a.tc, ph = t => (t - t0) / (tc - t0); a.shot = K; a.style = st; const G = gather(p, a, s); a.two2 = two; a.rim = [rim[0], rim[1], rim[2]]; a.hangEnd = tc + hang; const hookEnd = Math.max(a.hangEnd, tc + .09);
  // 림에서 선수 쪽 방향과, 손마다 림을 스치는 자리
  const out = an => { const x = an.x - rim[0], z = an.z - rim[2], l = hypot2(x, z) || 1; return [x / l, z / l]; }, side = k => two ? (k === 'R' ? 1 : -1) * .115 : 0;
  // 공이 림을 지나는 순간의 자리
  const slam = an => { const [x, z] = out(an); return [rim[0] + x * .07, rim[1] + .10, rim[2] + z * .07]; };
  // 림 앞쪽을 바깥에서 걸어 잡은 손: 손바닥은 림 위, 손가락은 안쪽으로 넘어간다
  const hook = (an, k) => { const [x, z] = out(an), d = side(k), r = Math.sqrt(.2286 ** 2 - d * d), P = [rim[0] + x * r + z * d, rim[1] + .012 + (p.m && p.m.ball ? p.m.ball.rimA : 0), rim[2] + z * r - x * d], f = [-x * .80, .60, -z * .80], n = [-x * .60, -.80, -z * .60], Q = handQ(k, f, n); return [wristFor(an.rig, k, P.map((v, i) => v + n[i] * .1195), Q), Q]; };
  const ball = (r, k) => { const c = r.palmPos(k), n = r.palmNormal(k); return c.map((v, i) => v + n[i] * .1195); };
  a.arms = (an, t) => {
    const r = an.rig, R = armReach(r), pre = smooth(-.02, .10, t), u = ph(t), hands = two ? [K, O] : [K], off = [s * .48, lerp(.40, .24, smooth(t0 + .1, tc, t)), lerp(.36, .20, smooth(t0 + .1, tc, t))];
    if (t < tc) {
      const g = smooth(.80, 1, u), B = slam(an);      // 길의 마지막 점은 언제나 공이 림을 지나는 자리다. 몸이 어디쯤 있든 그리로 이어지고, 내리꽂는 속도를 지닌 채 닿는다
      if (two) {      // 공의 길을 정하고 두 손바닥을 공 옆과 뒤에 붙인다
        const x = smooth(a.tg - .08, a.tg + .11, t), g0 = G(t), q = spl([[-.35, [-s * .10, .36, .44]], [.20, [0, .84, .36]], [.62, [0, R * .95, .02]], [1, local(an, B)]], u, [0, -.55, .35]), W = world(an, g0.map((v, i) => lerp(v, q[i], x))), h = smooth(.55, 1, u); for (const k of hands) { const e = k === 'R' ? 1 : -1, Q0 = cupQ(an, k, g0[1]), Q1 = handQ(k, dirs(an, [e * .10, lerp(1, .45, h), lerp(-.05, .85, h)]), dirs(an, [e * lerp(.80, .62, h), lerp(.10, -.62, h), lerp(.60, .50, h)])), Q = [0, 0, 0, 1]; qslerp(Q, Q0, Q1, x); r.reachArm(k, wristFor(r, k, W, Q), Q, pre); }
      } else {
        const M = SLAM[st], o = a.bo || [0, 0, 0], ks = M.p(s, R); ks[ks.length - 1][1] = local(an, B.map((v, i) => v - o[i])); const P = world(an, spl(ks, u, [0, -.55, .35])), wr = () => spl(M.w, u), el = M.e ? spl(M.e, u) : null; carry(p, a, s, G, K, O, P, wr, pre, t, t0 + .02, off, el);
        if (g > .01) for (let i = 0; i < 2; i++) { const b = ball(r, K), W = r.bp(r.arm[K].w); r.reachArm(K, W.map((v, c) => v + (P[c] + o[c] - b[c]) * g), null, 1, 1, el); wristTo(r, K, ...wr()); }
        const b = ball(r, K), W = r.bp(r.arm[K].w); a.bo = b.map((v, i) => v - W[i]);
      }
      a.end = null; return;
    }
    // 내리꽂은 손은 림을 스쳐 앞쪽 테두리에 걸린다. 놓으면 먼저 몸 쪽으로 거둔 뒤 내린다
    if (!a.end) { a.end = {}; const L = a.last || {}; for (const k of hands) a.end[k] = L[k] || hook(an, k); }
    const v = smooth(tc, tc + .09, t), e = smooth(hookEnd, hookEnd + .15, t), w = 1 - smooth(hookEnd + .10, hookEnd + .34, t), [ox, oz] = out(an); if (w < .01) return;
    for (const k of hands) { const [P0, Q0] = a.end[k], [P1, Q1] = hook(an, k), q = k === 'R' ? -1 : 1, Q = [0, 0, 0, 1], b = Math.sin(PI * v) * .035, back = world(an, [q * .25, R * .62, .24]); qslerp(Q, Q0, Q1, v); const P = P1.map((x, i) => lerp(lerp(P0[i], x, v), back[i], e)); P[0] += ox * b; P[2] += oz * b; r.reachArm(k, P, e < .01 ? Q : null, w); if (e >= .01) r.handTo(k, Q, w * (1 - e)); }
    if (!two) r.reachArm(O, world(an, off), null, w * .9);
  };
  a.grab = t => t > tc && t < hookEnd ? smooth(tc + .02, tc + .10, t) * (hang > 0 ? 1 : .5) : 0;      // 손가락이 림을 감는 정도
  a.tall = t => smooth(tc - .02, tc + .14, t) * (1 - smooth(a.tL - .10, a.tL + .05, t));
  a.keep = an => { if (an.act === a && a.t < tc) { const L = a.last || (a.last = {}); for (const k of two ? [K, O] : [K]) L[k] = [an.rig.bp(an.rig.arm[k].w), an.rig.bq(an.rig.arm[k].w)]; } };
  const tL0 = a.tL; if (hang > 0) {      // 림에 매달리는 동안 몸은 제자리에서 흔들린다
    const y0 = a.y, map0 = a.map; let hy = 0; const fall = tL0 - tc; a.map = [...map0.filter(k => k[0] < tc), [tc, an0(map0, tc)], [a.hangEnd, an0(map0, tc + fall * .35)], [a.hangEnd + fall * .85, an0(map0, tL0)], [a.hangEnd + fall * .85 + .3, an0(map0, tL0 + .3)]]; const tl = a.hangEnd + fall * .85; a.tL = tl; a.ev = [[t0, 'jump'], [tc, 'contact'], [a.hangEnd, 'drop'], [tl, 'land']]; a.cancel = tl + .12; a.air = t => t > t0 && t < tl;
    // 팔을 거의 편 채 매달린 골반 높이
    const rest = an => { const A = an.rig.arm.R, L = (A.l1 + A.l2) * .975, sh = armReach(an.rig) - A.l1 - A.l2 - .02, h = Math.min(.42, Math.max(0, hypot2(an.x - rim[0], an.z - rim[2]) - .30)); return rim[1] - .04 - sh - Math.sqrt(L * L - h * h) - an.rig.ankle; };
    a.y = (t, c, an) => { if (t <= tc) { hy = y0(t, c, an); a._hy = hy; return hy; } const top = Math.min(a._hy, rest(an)); if (t < a.hangEnd) return lerp(a._hy, top, smooth(tc, tc + .18, t)) + Math.sin((t - tc) * 9) * .012; const u = t - a.hangEnd, land = an.leg * .86, y = top - GV * u * u / 2; return y > land || t < tl - .02 ? Math.max(y, land * .98) : c; };
  } a.bend = t => { const c = t0 + (tc - t0) * .6, b = st === 'one' ? .16 : .30; return [lift(a, t) + (t < tc ? -b * smooth(t0, c, t) * (1 - smooth(c, tc, t)) + .26 * smooth(c, tc + .02, t) : .26 * (1 - smooth(tc + .02, tc + .20, t))), 0, 0]; };
  a.ball = t => two || t < t0 ? { wL: 1, wR: 1 } : { ['w' + K]: 1, ['w' + O]: 1 - smooth(t0, t0 + .06, t) }; a.ballAt = G; a.release = tc; return a;
}
const an0 = (map, t) => { let i = 0; while (i < map.length - 2 && t >= map[i + 1][0]) i++; const a = map[i], b = map[i + 1]; return a[1] + (b[1] - a[1]) * clamp((t - a[0]) / (b[0] - a[0]), 0, 1.0); };
// ---- 수비·리바운드 점프 ---- o: {h, target(): 공 위치, hands:'R'|'L'|'both', run}
export function jumpUp(p, o) {
  const an = p.an, h = o.h, T = airT(h), run = o.run > 2.4, t0 = run ? .22 : (o.t0 || .20), clip = run ? '127_25' : '13_42', m = o.hands === 'L' ? 1 : 0, map = run ? [[0, .28], [t0, .50], [t0 + T * .5, .80], [t0 + T, 1.20], [t0 + T + .3, 1.5]] : [[0, 1.26], [t0, 1.47], [t0 + T * .5, 1.80], [t0 + T, 2.13], [t0 + T + .12, 2.26], [t0 + T + .42, 2.55]];
  const a = { type: o.type || 'block', clip, map, m, half: .075, scale: run ? .8 : .5, vx: o.vx || 0, vz: o.vz || 0, drag: 1.2, y: flight(an, clip, map, t0, t0 + T, m), air: t => t > t0 && t < t0 + T, t0, T, tL: t0 + T, tc: t0 + T * .5, ev: [[t0, 'jump'], [t0 + T, 'land']], cancel: t0 + T + .10, face: o.face, faceH: .1, hands: o.hands };
  if (run) a.bend = t => [lift(a, t) * .85, 0];
  const w0 = o.w0 || 0;       // 이미 손을 들고 있었으면 내렸다 올리지 않는다
  a.arms = (an, t) => {
    if (p.has) {            // 공중에서 잡았다: 두 손으로 감싸 턱 밑까지 끌어내린다
      if (a.tk === undefined) { a.tk = t; const g = local(an, p.hd.p); a.pk = [Math.atan2(g[0], g[2]), g[1], hypot2(g[0], g[2])]; }
      const u = smooth(0, .42, t - a.tk), k = smooth(0, .30, t - a.tk), th = a.pk[0] * (1 - k), rr = lerp(a.pk[2], .42, u) + .16 * Math.sin(u * PI), g = clearBody(an, [Math.sin(th) * rr, lerp(a.pk[1], .43, u), Math.cos(th) * rr]); const x = smooth(0, .15, t - a.tk); for (const h of ['L', 'R']) { const T = cup(an, h, g), o = a.at && a.at[h], far = 1 - smooth(.14, .40, h === 'R' ? g[0] : -g[0]), q = [0, 0, 0, 1]; if (o) { qslerp(q, o.Q, T.Q, x * far); const W = world(an, o.P); an.rig.reachArm(h, W.map((v, i) => lerp(v, T.P[i], x * far)), q, lerp(o.w, 1, x * far) * lerp(1, far, x)); } else an.rig.reachArm(h, T.P, T.Q, x * far); } return;
    }
    const b = o.target(), dt = Math.max(0, t - (a.lt ?? t)); a.lt = t;      // 놓친 공이 멀어지면 내려오면서 팔을 거둔다
    if (b && t > t0 + T * .40) { const S = an.rig.bp(an.rig.arm.R.u1), Z = an.rig.bp(an.rig.arm.L.u1), l = Math.min(Math.hypot(b[0] - S[0], b[1] - S[1], b[2] - S[2]), Math.hypot(b[0] - Z[0], b[1] - Z[1], b[2] - Z[2])), L = an.rig.arm.R.l1 + an.rig.arm.R.l2; a.gone = clamp((a.gone || 0) + (o.over && o.over() ? smooth(L + .20, L + .60, l) : -.6) * dt / .30, 0, 1); }
    const w = Math.max(smooth(.02, t0 + .08, t), w0 * (1 - smooth(t0, t0 + .10, t))) * (1 - smooth(a.tL - T * .22, a.tL + .06, t)) * (1 - .92 * smooth(0, 1, a.gone || 0)); if (w < .01) return; const R = armReach(an.rig), both = o.hands === 'both'; for (const k of both ? ['L', 'R'] : [o.hands || 'R']) { const s = k === 'R' ? -1 : 1, hi = loc(an, [s * .20, an.root[1] + R * .96, .20]); let P = hi; if (b) { const S = an.rig.bp(an.rig.arm[k].u1), d = [b[0] - S[0], b[1] - S[1], b[2] - S[2]], l = Math.hypot(...d), L = (an.rig.arm[k].l1 + an.rig.arm[k].l2) * .985, q = Math.min(1, L / l), g = smooth(L + .75, L + .22, l) * (d[1] > -.1 ? 1 : .3) * smooth(-.62, -.18, (d[0] * Math.sin(an.yaw) + d[2] * Math.cos(an.yaw)) / l) * smooth(.95, .60, -s * (d[0] * Math.cos(an.yaw) - d[2] * Math.sin(an.yaw)) / l); const c = both ? s * -.11 : 0, cy = Math.cos(an.yaw), sy = Math.sin(an.yaw), e = o.catch ? .14 : .10; const T = [S[0] + d[0] * q - d[0] / l * e + cy * c * -1, S[1] + d[1] * q - (o.catch ? .02 : 0), S[2] + d[2] * q - d[2] / l * e + sy * c]; P = hi.map((x, i) => lerp(x, T[i], g)); } const f = [P[0] - an.x, P[1] - an.root[1] - .5, P[2] - an.z]; void f; const Q = handQ(k, dirs(an, [0, 1, .15]), both && o.catch ? dirs(an, [-s, .25, .55]) : dirs(an, [0, -.1, 1])); an.rig.reachArm(k, P, Q, w); (a.at ||= {})[k] = { P: local(an, P), Q, w }; } if (!both) { const k = o.hands === 'L' ? 'R' : 'L', s = k === 'R' ? -1 : 1; const P = loc(an, [s * .42, an.root[1] + .62, .22]); an.rig.reachArm(k, P, null, w * .7); (a.at ||= {})[k] = { P: local(an, P), Q: handQ(k, dirs(an, [0, 1, .15]), dirs(an, [0, -.1, 1])), w: w * .7 }; } };
  return a;
}
// 손 방향 Q로 공 중심 C를 쥐려면 손목이 있어야 할 자리
export function wristFor(rig, k, C, Q) { const P = rig.palm[k], a = [0, 0, 0], n = [0, 0, 0]; qrot(a, Q, P.p); qrot(n, Q, P.n); return [C[0] - a[0] - n[0] * .1195, C[1] - a[1] - n[1] * .1195, C[2] - a[2] - n[2] * .1195]; }
export const fall = (p, o) => ({ type: 'fall', clip: '90_18', map: [[0, .42], [.62, 1.06], [o.lie || .95, 1.12]], m: o.m || 0, half: .10, vx: o.vx || 0, vz: o.vz || 0, drag: 3.2, scale: 1, noLock: true, air: () => true, ev: [[.48, 'thud']], low: true });
export const getup = (p, o = {}) => ({ type: 'getup', clip: '140_08', map: [[0, 2.35], [.62, 3.75], [1.25, 4.85], [1.65, 5.6]], m: o.m || 0, half: .16, scale: 1, noLock: true, ev: [], cancel: 1.45 });
export const hold = () => ({ wL: 1, wR: 1 });
