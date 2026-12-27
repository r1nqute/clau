// 동작 만들기: 캡처 클립의 구간을 시간·거리에 맞춰 늘이고, 팔과 공의 길을 얹는다
import { clamp, lerp, smooth, sat, wrap, hypot2, qmat, qslerp, PI } from '../core/math.js';
import { MASK } from '../anim/animator.js'; import { C } from '../sim/court.js';
export const GV = 9.81; const v3 = (x, y, z) => [x, y, z];
export function handQ(k, f, n) { const s = k === 'R' ? -1 : 1, x = [f[0] * s, f[1] * s, f[2] * s], l = Math.hypot(...x) || 1; for (let i = 0; i < 3; i++) x[i] /= l; let y = [-n[0], -n[1], -n[2]]; const d = y[0] * x[0] + y[1] * x[1] + y[2] * x[2]; y = y.map((a, i) => a - x[i] * d); const m = Math.hypot(...y) || 1; y = y.map(a => a / m); return qmat([0, 0, 0, 1], x[0], x[1], x[2], y[0], y[1], y[2], x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]); }
const key = (ks, t) => { let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++; const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)], u = smooth(a[0], Math.max(a[0] + 1e-4, b[0]), t); return Array.isArray(a[1]) ? a[1].map((x, j) => lerp(x, b[1][j], u)) : lerp(a[1], b[1], u); };
export { key };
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

// ---- 골밑: 달려와 한 발로 뜬다 ---- o: {hand, h, tx, tz(뿌리 목표), yaw, tc(닿는 순간 비율)}
export function leap(p, o) {
  const an = p.an, h = o.h, T = airT(h), t0 = o.t0 || .30, k = o.k ?? .5, tc = t0 + T * k, tL = t0 + T + (o.hang || 0), m = o.hand > 0 ? 0 : 1, two = o.two;
  const clip = two ? '124_06' : '127_25', map = two ? [[0, 2.52], [t0, 3.03], [t0 + T * .5, 3.40], [t0 + T, 3.80], [t0 + T + .14, 3.95], [t0 + T + .5, 4.4]] : [[0, .22], [t0, .50], [t0 + T * .45, .80], [t0 + T, 1.20], [t0 + T + .10, 1.30], [t0 + T + .30, 1.50]];
  return { type: o.type, clip, map, m, half: .10, scale: o.scale ?? 1, warp: { t: tc, x: o.tx, z: o.tz, yaw: o.yaw }, y: flight(an, clip, map, t0, t0 + T, m), air: t => t > t0 && t < t0 + T, t0, tc, tL: t0 + T, T, ev: [[t0, 'jump'], [tc, 'contact'], [t0 + T, 'land']], cancel: t0 + T + (two ? .18 : .08), hand: o.hand, noLook: false };
}
export function layup(p, o) {
  const a = leap(p, { type: 'layup', ...o }), K = o.hand > 0 ? 'R' : 'L', O = o.hand > 0 ? 'L' : 'R', s = o.hand; a.shot = K; a.tR = a.tc;
  a.arms = (an, t) => { const w = smooth(a.t0 - .12, a.t0 + .10, t) * (1 - smooth(a.tc + .16, a.tL + .05, t)); if (w < .01) return; const u = smooth(a.t0 - .05, a.tc, t), hi = an.root[1] + armReach(an.rig) * lerp(.35, .955, u), P = loc(an, [-s * lerp(.16, .10, u), hi, lerp(.30, .36, u)]); an.rig.armIK(K, P, handQ(K, dirs(an, [0, .82, .57]), dirs(an, [0, .57, -.35 + .3 * u])), w); const q = w * (1 - smooth(a.tc - .1, a.tc, t) * .6); an.rig.armIK(O, loc(an, [s * .20, an.root[1] + lerp(.45, .62, u), .34]), null, q * .85); };
  a.ball = t => t < a.t0 - .02 ? { wL: 1, wR: 1 } : { ['w' + K]: 1, ['w' + O]: 1 - smooth(a.t0 - .02, a.t0 + T2(a) * .22, t) }; a.release = a.tc; return a;
}
const T2 = a => a.T; export const dirs = (an, v) => { const c = Math.cos(an.yaw), s = Math.sin(an.yaw); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
export function floater(p, o) { const a = layup(p, { ...o, type: 'floater', k: .42 }); a.type = 'floater'; return a; }
// 덩크. style: one, two, tomahawk, windmill
export function dunk(p, o) {
  const a = leap(p, { type: 'dunk', k: .52, ...o }), st = o.style || 'one', s = o.hand, K = s > 0 ? 'R' : 'L', O = s > 0 ? 'L' : 'R', rim = C.rim, hang = o.hangT || 0; a.shot = K; a.style = st; a.two2 = st === 'two'; a.rim = [rim[0], rim[1], rim[2]];
  // 접촉 순간 손목은 림 앞쪽 위
  const at = (an, k) => { const dx = an.x - rim[0], dz = an.z - rim[2], l = hypot2(dx, dz) || 1, fx = dx / l, fz = dz / l, sd = st === 'two' ? (k === 'R' ? 1 : -1) * .115 : 0; return [rim[0] + fx * .185 - fz * sd * -1, rim[1] + .135, rim[2] + fz * .185 + fx * sd * -1]; };
  a.hangEnd = a.tc + hang;
  a.arms = (an, t) => {
    const r = an.root[1], R = armReach(an.rig), pre = smooth(a.t0 - .14, a.t0 + .06, t), post = 1 - smooth(a.hangEnd + .02, a.hangEnd + .22, t), w = pre * post; if (w < .01) return; const tc = a.tc, t0 = a.t0, c = t0 + (tc - t0) * .62;
    const ks = { one: [[t0 - .1, [-s * .16, .30, .30]], [t0 + .08, [-s * .24, .62, .30]], [c, [-s * .30, R * .93, .02]], [tc, [-s * .06, R, .45]]], two: [[t0 - .1, [-s * .12, .28, .32]], [t0 + .10, [-s * .13, .72, .30]], [c, [-s * .13, R * .92, -.06]], [tc, [-s * .1, R, .42]]], tomahawk: [[t0 - .1, [-s * .16, .30, .30]], [t0 + .10, [-s * .25, .80, .22]], [c, [-s * .24, R * .80, -.22]], [tc, [-s * .06, R, .45]]], windmill: [[t0 - .1, [-s * .16, .30, .30]], [t0 + (tc - t0) * .25, [-s * .30, -.02, .26]], [t0 + (tc - t0) * .5, [-s * .50, .20, -.38]], [t0 + (tc - t0) * .74, [-s * .36, R * .88, -.24]], [tc, [-s * .06, R, .45]]] }[st];
    const u = key(ks, t), P = loc(an, [u[0], r + u[1], u[2]]), g = smooth(c, tc, t), aim = at(an, K); for (let i = 0; i < 3; i++) P[i] = lerp(P[i], aim[i], t >= tc ? 1 : g * g); const f = dirs(an, [0, lerp(1, .35, g), lerp(-.25, .9, g)]), n = dirs(an, [0, lerp(.2, -.9, g), lerp(1, .42, g)]); an.rig.armIK(K, P, handQ(K, f, n), w);
    if (st === 'two') { const P2 = loc(an, [-u[0], r + u[1], u[2]]), a2 = at(an, O); for (let i = 0; i < 3; i++) P2[i] = lerp(P2[i], a2[i], t >= tc ? 1 : g * g); an.rig.armIK(O, P2, handQ(O, f, n), w); } else { const q = 1 - smooth(t0 + .02, t0 + (tc - t0) * .5, t); an.rig.armIK(O, loc(an, [s * .30, r + lerp(.55, .40, 1 - q), lerp(.30, .12, 1 - q)]), null, w * .8); }
  };
  const tL0 = a.tL; if (hang > 0) {      // 림에 매달리는 동안 몸은 제자리에서 흔들린다
    const y0 = a.y, map0 = a.map; let hy = 0; a.hangY = 0; const fall = tL0 - a.tc; a.map = [...map0.filter(k => k[0] < a.tc), [a.tc, an0(map0, a.tc)], [a.hangEnd, an0(map0, a.tc + fall * .35)], [a.hangEnd + fall * .85, an0(map0, tL0)], [a.hangEnd + fall * .85 + .3, an0(map0, tL0 + .3)]]; const tl = a.hangEnd + fall * .85; a.tL = tl; a.ev = [[a.t0, 'jump'], [a.tc, 'contact'], [a.hangEnd, 'drop'], [tl, 'land']]; a.cancel = tl + .12; a.air = t => t > a.t0 && t < tl;
    a.y = (t, c, an) => { if (t <= a.tc) { hy = y0(t, c, an); a._hy = hy; return hy; } const top = Math.min(a._hy, C.rim[1] + .10 - armReach(an.rig) * .985 - an.rig.ankle); if (t < a.hangEnd) return lerp(a._hy, top, smooth(a.tc, a.tc + .16, t)) + Math.sin((t - a.tc) * 9) * .012; const u = t - a.hangEnd, land = an.leg * .86, y = top - GV * u * u / 2; return y > land || t < tl - .02 ? Math.max(y, land * .98) : c; };
  } a.bend = t => { const c = a.t0 + (a.tc - a.t0) * .6, b = st === 'one' ? .16 : .30; return [t < a.tc ? -b * smooth(a.t0, c, t) * (1 - smooth(c, a.tc, t)) + .30 * smooth(c, a.tc + .03, t) : .30 * (1 - smooth(a.tc + .03, a.tc + .35, t)), 0, 0]; };
  a.ball = t => st === 'two' ? { wL: 1, wR: 1 } : t < a.t0 ? { wL: 1, wR: 1 } : { ['w' + K]: 1, ['w' + O]: 1 - smooth(a.t0, a.t0 + .10, t) }; a.release = a.tc; return a;
}
const an0 = (map, t) => { let i = 0; while (i < map.length - 2 && t >= map[i + 1][0]) i++; const a = map[i], b = map[i + 1]; return a[1] + (b[1] - a[1]) * clamp((t - a[0]) / (b[0] - a[0]), 0, 1.0); };
// ---- 수비·리바운드 점프 ---- o: {h, target(): 공 위치, hands:'R'|'L'|'both', run}
export function jumpUp(p, o) {
  const an = p.an, h = o.h, T = airT(h), run = o.run > 2.4, t0 = run ? .22 : (o.t0 || .20), clip = run ? '127_25' : '13_42', m = o.hands === 'L' ? 1 : 0, map = run ? [[0, .28], [t0, .50], [t0 + T * .5, .80], [t0 + T, 1.20], [t0 + T + .3, 1.5]] : [[0, 1.26], [t0, 1.47], [t0 + T * .5, 1.80], [t0 + T, 2.13], [t0 + T + .12, 2.26], [t0 + T + .42, 2.55]];
  const a = { type: o.type || 'block', clip, map, m, half: .075, scale: run ? .8 : .5, vx: o.vx || 0, vz: o.vz || 0, drag: 1.2, y: flight(an, clip, map, t0, t0 + T, m), air: t => t > t0 && t < t0 + T, t0, T, tL: t0 + T, tc: t0 + T * .5, ev: [[t0, 'jump'], [t0 + T, 'land']], cancel: t0 + T + .10, face: o.face, faceH: .1, hands: o.hands };
  a.arms = (an, t) => { const w = smooth(.02, t0 + .08, t) * (1 - smooth(a.tL - T * .22, a.tL + .06, t)); if (w < .01) return; const b = o.target(), R = armReach(an.rig), both = o.hands === 'both'; for (const k of both ? ['L', 'R'] : [o.hands || 'R']) { const s = k === 'R' ? -1 : 1, hi = loc(an, [s * .20, an.root[1] + R * .96, .20]); let P = hi; if (b) { const S = an.rig.bp(an.rig.arm[k].u1), d = [b[0] - S[0], b[1] - S[1], b[2] - S[2]], l = Math.hypot(...d), L = (an.rig.arm[k].l1 + an.rig.arm[k].l2) * .985, q = Math.min(1, L / l), g = smooth(L + .75, L + .22, l) * (d[1] > -.1 ? 1 : .3); const c = both ? s * -.11 : 0, cy = Math.cos(an.yaw), sy = Math.sin(an.yaw), e = o.catch ? .14 : .10; const T = [S[0] + d[0] * q - d[0] / l * e + cy * c * -1, S[1] + d[1] * q - (o.catch ? .02 : 0), S[2] + d[2] * q - d[2] / l * e + sy * c]; P = hi.map((x, i) => lerp(x, T[i], g)); } const f = [P[0] - an.x, P[1] - an.root[1] - .5, P[2] - an.z]; void f; an.rig.armIK(k, P, handQ(k, dirs(an, [0, 1, .15]), both && o.catch ? dirs(an, [-s, .25, .55]) : dirs(an, [0, -.1, 1])), w); } if (!both) { const k = o.hands === 'L' ? 'R' : 'L', s = k === 'R' ? -1 : 1; an.rig.armIK(k, loc(an, [s * .42, an.root[1] + .62, .22]), null, w * .7); } };
  return a;
}
export const fall = (p, o) => ({ type: 'fall', clip: '90_18', map: [[0, .42], [.62, 1.06], [o.lie || .95, 1.12]], m: o.m || 0, half: .10, vx: o.vx || 0, vz: o.vz || 0, drag: 3.2, scale: 1, noLock: true, air: () => true, ev: [[.48, 'thud']], low: true });
export const getup = (p, o = {}) => ({ type: 'getup', clip: '140_08', map: [[0, 2.35], [.62, 3.75], [1.25, 4.85], [1.65, 5.6]], m: o.m || 0, half: .16, scale: 1, noLock: true, ev: [], cancel: 1.45 });
export const hold = () => ({ wL: 1, wR: 1 });
