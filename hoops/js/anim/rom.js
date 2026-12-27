// 팔 관절의 가동 범위(range of motion). 어깨가 갈 수 있는 방향, 위팔의 안·바깥 돌림, 팔꿈치 굽힘, 아래팔 돌림, 손목 꺾임을 사람 몸의 한계 안에 둔다.
// 표준 자세(T자)는 팔이 옆으로, 손바닥이 아래로, 엄지가 앞으로 간 자세다. 오른팔은 좌우를 뒤집어 왼팔로 계산한다.
import { clamp, lerp, smooth, damp, qarc, qmul, qinvmul, qrot, qirot, qnorm, qslerp, PI } from '../core/math.js';
const D = 180 / PI, R = PI / 180, A = () => [0, 0, 0, 1], X = [1, 0, 0];
const mir = (o, k) => { if (k === 'R') { o[1] = -o[1]; o[2] = -o[2]; } return o; }, get = (L, j) => [L[j * 4], L[j * 4 + 1], L[j * 4 + 2], L[j * 4 + 3]], tw = q => { let a = 2 * Math.atan2(q[0], q[3]); return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
// 위팔 돌림 한계(도): 위팔이 향한 방향마다 다르다. 0은 팔꿈치 접히는 쪽이 표준 자세 그대로, +는 바깥돌림
const TW = { lat: [-75, 100], med: [-40, 125], up: [45, 205], down: [-105, 80], front: [-30, 150], back: [-170, -30] };
export const twist = u => { let lo = 0, hi = 0; for (const [c, k] of [[u[0], u[0] > 0 ? 'lat' : 'med'], [u[1], u[1] > 0 ? 'up' : 'down'], [u[2], u[2] > 0 ? 'front' : 'back']]) { lo += c * c * TW[k][0]; hi += c * c * TW[k][1]; } return [lo, hi]; };
const line = (ks, x) => { let i = 0; while (i < ks.length - 2 && x > ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1); };
// 위팔이 갈 수 있는 가장 뒤쪽(앞뒤 성분)과 가장 안쪽(옆 성분). 높이에 따라 다르다
export const backLim = y => line([[-1, -.60], [-.5, -.87], [0, -.70], [.7, -.42], [1, -.26]], y), medLim = (y, z) => z < 0 ? line([[-1, -.30], [0, -.12], [1, -.30]], y) * (1 + z * .6) : line([[-1, -.45], [-.6, -.62], [0, -.72], [.7, -.52], [1, -.38]], y);
export const LIM = { flex: [0, 146], pron: [-88, 88], wflex: [-72, 80], dev: [-36, 24] };
// 지금 팔의 관절 각도(도). u: 가슴에서 본 위팔 방향 [옆, 위, 앞]. 위팔 돌림은 팔이 실제로 굽은 평면으로 잰다. off: 뼈대의 위팔 비틀림이 그 평면과 어긋난 각
export function angles(r, k) {
  const L = r.L, j = r.arm[k].j, c = mir(get(L, j), k), a = mir(get(L, j + 1), k), f = mir(get(L, j + 2), k), h = mir(get(L, j + 3), k), Q = A(), S = A(), T = A(), F = A(), u = [0, 0, 0], v = [0, 0, 0], g = [0, 0, 0]; qmul(Q, c, a); qrot(u, Q, X); qarc(S, X, u); qinvmul(T, S, Q); const tr = -tw(T) * D;
  qmul(F, Q, f); qrot(v, F, X); qirot(g, S, v); const flex = Math.acos(clamp(g[0], -1, 1)) * D, tau = flex < 1 ? tr : Math.atan2(g[1], g[2]) * D; frame(F, S, tau, flex); const H = A(), P = A(); qmul(P, Q, f); qmul(P, P, h); qinvmul(H, F, P);
  let off = tau - tr; off -= 360 * Math.round(off / 360); const n = Math.hypot(H[0], H[3]) || 1, t = [H[0] / n, 0, 0, H[3] / n], s = A(); qinvmul(s, t, H); qrot(v, s, X); return { u, tau, flex, off, pron: tw(t) * D, wflex: Math.atan2(-v[1], v[0]) * D, dev: Math.atan2(v[2], Math.hypot(v[0], v[1])) * D };
}
// 위팔 방향 회전 S에서 위팔을 tau만큼 돌리고 팔꿈치를 flex만큼 굽힌 아래팔의 회전(손바닥과 엄지는 중간 위치)
function frame(o, S, tau, flex) { const a = -tau * R / 2, b = -flex * R / 2; qmul(o, S, [Math.sin(a), 0, 0, Math.cos(a)]); return qmul(o, o, [0, Math.sin(b), 0, Math.cos(b)]); }
// 넘어선 만큼(도): 어깨 뒤, 어깨 안쪽, 위팔 돌림, 팔꿈치, 아래팔 돌림, 손목 꺾임, 손목 옆 꺾임
export function excess(g) {
  const o = (x, [a, b]) => Math.max(0, a - x, x - b), as = x => Math.asin(clamp(x, -1, 1)) * D, [lo, hi] = twist(g.u), y = g.u[1]; let t = g.tau; const m = (lo + hi) / 2; while (t < m - 180) t += 360; while (t > m + 180) t -= 360;
  return { back: Math.max(0, as(backLim(y)) - as(g.u[2])), med: Math.max(0, as(medLim(y, g.u[2])) - as(g.u[0])), tau: o(t, [lo, hi]) * Math.min(1, Math.max(0, g.flex - 8) / 30), flex: o(g.flex, LIM.flex), pron: o(g.pron, LIM.pron), wflex: o(g.wflex, LIM.wflex), dev: o(g.dev, LIM.dev) };
}

// 손목을 관절 각도로 직접 정한다: 아래팔 돌림(+는 손바닥이 아래·앞으로), 꺾임(-는 손등 쪽), 옆 꺾임
export function wristTo(r, k, pron, wflex, dev, w = 1) {
  if (w < .001) return; const L = r.L, j = r.arm[k].j, c = mir(get(L, j), k), a = mir(get(L, j + 1), k), f = mir(get(L, j + 2), k), h0 = get(L, j + 3), Q = A(), S = A(), T = A(), F = A(), G = A(), u = [0, 0, 0], v = [0, 0, 0], g = [0, 0, 0]; qmul(Q, c, a); qrot(u, Q, X); qarc(S, X, u); qmul(G, Q, f); qrot(v, G, X); qirot(g, S, v); qinvmul(T, S, Q);
  const flex = Math.acos(clamp(g[0], -1, 1)) * D, rest = -tw(T) * D + 30, geo = Math.atan2(g[1], g[2]) * D, tau = rest + (geo - 360 * Math.round((geo - rest) / 360) - rest) * smooth(8, 24, flex); const b = -tau * R / 2; qmul(Q, S, [Math.sin(b), 0, 0, Math.cos(b)]); qirot(g, Q, v); qarc(T, X, g); qmul(F, Q, T);
  const cd = Math.cos(dev * R), s = A(); qarc(s, X, [cd * Math.cos(wflex * R), -cd * Math.sin(wflex * R), Math.sin(dev * R)]); qmul(s, [Math.sin(pron * R / 2), 0, 0, Math.cos(pron * R / 2)], s); qmul(F, F, s); qinvmul(s, G, F); mir(s, k); qslerp(L, h0, s, w, (j + 3) * 4, 0, 0); r.arms(L, k); r.fk(r.armTree[k]);
}
// ---- 한계 안으로 맞추기 ----
// 편안한 범위를 벗어나면 1) 어깨-손목 축을 돌려 팔꿈치를 옮기고, 2) 그래도 남으면 손목을, 3) 마지막으로 어깨를 한계에서 멈춘다. 쥔 공은 손바닥의 같은 자리에 둔다
const SOFT = { tau: 14, sh: 7, pron: [-66, 66], wflex: [-60, 62], dev: [-26, 15] }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1e-9; return [v[0] / l, v[1] / l, v[2] / l]; };
// 편안한 범위 밖은 점점 뻣뻣해져 한계를 넘지 않는다
const soft = (x, [a, b], [c, d]) => x > b ? b + (d - b) * (1 - Math.exp(-(x - b) / (d - b))) : x < a ? a - (a - c) * (1 - Math.exp(-(a - x) / (a - c))) : x;
const near = (x, m) => x - 360 * Math.round((x - m) / 360);
export class Arms {
  constructor() { this.s = { L: { psi: 0, v: 0, h: 0 }, R: { psi: 0, v: 0, h: 0 } }; }
  reset() { for (const k of 'LR') Object.assign(this.s[k], { psi: 0, v: 0, h: 0 }); }
  // grip: 이 손이 공을 쥔 정도(0~1), ball: 공 중심
  fit(dt, r, k, grip = 0, ball = null) {
    const st = this.s[k], AR = r.arm[k], L = r.L, j = AR.j, la = AR.l1, lb = AR.l2, m = k === 'R' ? -1 : 1, cg = r.jointG(3, A()), toC = (v, o = [0, 0, 0]) => { qirot(o, cg, v); o[0] *= m; return o; };
    const c = mir(get(L, j), k), a = mir(get(L, j + 1), k), f = mir(get(L, j + 2), k), h = mir(get(L, j + 3), k), Q = A(), H0 = A(), S0 = r.bp(AR.u1), W0 = r.bp(AR.w), t0 = toC([W0[0] - S0[0], W0[1] - S0[1], W0[2] - S0[2]]), S = A(), T = A(), F = A(), Hr = A(), v = [0, 0, 0], g = [0, 0, 0];
    qmul(Q, c, a); const u0 = [0, 0, 0]; qrot(u0, Q, X); qmul(H0, Q, f); const f0 = [0, 0, 0]; qrot(f0, H0, X); qmul(H0, H0, h); qarc(S, X, u0); qinvmul(T, S, Q); const rest = -tw(T) * D + 30; qirot(g, S, f0); const fx0 = Math.acos(clamp(g[0], -1, 1)) * D;
    // 팔꿈치가 나온 쪽. 거의 편 팔은 접히는 축으로 정한다
    const bk = smooth(5, 16, fx0), tg = near(Math.atan2(g[1], g[2]) * D, rest), tr = rest + (tg - rest) * bk, fd = [0, 0, 0]; qrot(fd, S, [0, Math.sin(tr * R), Math.cos(tr * R)]); let n = unit(t0); const perp = (q, w) => { const d = dot(q, w); return [q[0] - w[0] * d, q[1] - w[1] * d, q[2] - w[2] * d]; }; const p0 = unit(perp([-fd[0], -fd[1], -fd[2]], n));
    const dmin = Math.sqrt(la * la + lb * lb + 2 * la * lb * Math.cos(LIM.flex[1] * R)), dmax = (la + lb) * .9995; let t = t0, H = H0, cl = null, P = null; if (grip > .01 && ball) { const b = toC([ball[0] - W0[0], ball[1] - W0[1], ball[2] - W0[2]]); cl = [0, 0, 0]; qirot(cl, H0, b); P = [t0[0] + b[0], t0[1] + b[1], t0[2] + b[2]]; }
    // t로 뻗고 팔꿈치를 q 쪽으로 둔 팔
    const E = { u: [0, 0, 0], f: [0, 0, 0], tau: 0, flex: 0, pron: 0, wflex: 0, dev: 0, S: A(), Q: A() }, solve = (t, q) => { const d0 = Math.hypot(t[0], t[1], t[2]) || 1e-6, d = clamp(d0, dmin, dmax), x = (la * la - lb * lb + d * d) / (2 * d), y = Math.sqrt(Math.max(0, la * la - x * x)); for (let i = 0; i < 3; i++) { const w = t[i] / d0; E.u[i] = (w * x + q[i] * y) / la; E.f[i] = (w * d - E.u[i] * la) / lb; } };
    const read = tauPrev => { qarc(E.S, X, E.u); qirot(g, E.S, E.f); E.flex = Math.acos(clamp(g[0], -1, 1)) * D; const [lo, hi] = twist(E.u), mid = (lo + hi) / 2, geo = near(Math.atan2(g[1], g[2]) * D, mid), w = smooth(8, 26, E.flex); E.lo = lo; E.hi = hi; let tau = geo;
      if (w < 1) { let q = near(tauPrev, mid); q = clamp(q, lo + SOFT.tau, hi - SOFT.tau); tau = q; frameQ(F, E, q); wrist(F); const e = E.pron > SOFT.pron[1] ? E.pron - SOFT.pron[1] : E.pron < SOFT.pron[0] ? E.pron - SOFT.pron[0] : 0; tau = clamp(q - e, lo + SOFT.tau, hi - SOFT.tau); tau = tau + (near(geo, tau) - tau) * w; }
      E.tau = tau; frameQ(F, E, tau); wrist(F); };
    const frameQ = (o, e, tau) => { const b = -tau * R / 2; qmul(e.Q, e.S, [Math.sin(b), 0, 0, Math.cos(b)]); qirot(v, e.Q, e.f); const s = A(); qarc(s, X, v); return qmul(o, e.Q, s); };
    const wrist = F => { qinvmul(Hr, F, H); const n = Math.hypot(Hr[0], Hr[3]) || 1, q = [Hr[0] / n, 0, 0, Hr[3] / n], s = A(); qinvmul(s, q, Hr); qrot(v, s, X); E.pron = tw(q) * D; E.wflex = Math.atan2(-v[1], v[0]) * D; E.dev = Math.atan2(v[2], Math.hypot(v[0], v[1])) * D; };
    const as = x => Math.asin(clamp(x, -1, 1)) * D, over = (x, a, b) => x < a ? a - x : x > b ? x - b : 0, sq = x => x * x;
    const cost = () => { const y = E.u[1], wt = smooth(10, 40, E.flex); return sq(Math.max(0, as(backLim(y)) + SOFT.sh - as(E.u[2]))) * 1.6 + sq(Math.max(0, as(medLim(y, E.u[2])) + SOFT.sh - as(E.u[0]))) * 1.6 + sq(over(E.tau, E.lo + SOFT.tau, E.hi - SOFT.tau)) * wt + (sq(over(E.pron, ...SOFT.pron)) + sq(over(E.wflex, ...SOFT.wflex)) + sq(over(E.dev, ...SOFT.dev)) * 1.4) * .7; };
    const turn = (p, n, a) => { const c = Math.cos(a), s = Math.sin(a), x = cross(n, p); return [p[0] * c + x[0] * s, p[1] * c + x[1] * s, p[2] * c + x[2] * s]; }, tryAt = (a, p, n) => { solve(t, turn(p, n, a)); read(rest); return cost() + sq(a * D) * .012; };
    // 팔꿈치 자리: 지금 자리에서 이미 편하면 그대로
    let want = 0; const c0 = tryAt(0, p0, n); if (c0 > .5) { let best = c0; for (let i = 1; i <= 11; i++) for (const s of [1, -1]) { const x = s * i * .19, y = tryAt(x, p0, n); if (y < best) { best = y; want = x; } } let w = .095; for (let i = 0; i < 4; i++) { for (const s of [1, -1]) { const x = want + s * w, y = tryAt(x, p0, n); if (y < best) { best = y; want = x; } } w *= .5; } }
    const e = damp(.03, dt), dv = clamp((want - st.psi) * e, -15 * dt, 15 * dt), lim = 460 * dt * dt; st.v = clamp(dv, st.v - lim, st.v + lim); st.psi += st.v; st.h = lerp(st.h, cl ? grip : 0, damp(.03, dt)); if (c0 <= .5 && Math.abs(st.psi) < .004) { st.psi = st.v = 0; }
    let p = turn(p0, n, st.psi), Hn = H0, moved = false;
    for (let it = 0; it < 3; it++) {
      H = H0; solve(t, p); read(rest); const F1 = A(); frameQ(F1, E, E.tau); wrist(F1);
      const y = E.u[1], lz = as(backLim(y)), lx = as(medLim(y, E.u[2])), az = as(E.u[2]), ax = as(E.u[0]); let mvd = false; if (az < lz) { rim(E.u, 2, lz); mvd = true; } if (ax < lx) { rim(E.u, 0, lx); mvd = true; }       // 어깨가 더 갈 수 없는 쪽
      if (mvd) { for (let i = 0; i < 3; i++) E.f[i] = t[i] - E.u[i] * la; E.f = unit(E.f); read(rest); }
      const wt = smooth(10, 40, E.flex), over2 = E.tau < E.lo ? E.lo - E.tau : E.tau > E.hi ? E.hi - E.tau : 0; if (Math.abs(over2) * wt > .3) { const q = E.tau + over2 * wt, sf = Math.sin(E.flex * R); qrot(E.f, E.S, [Math.cos(E.flex * R), Math.sin(q * R) * sf, Math.cos(q * R) * sf]); read(q); mvd = true; }
      const F2 = A(); frameQ(F2, E, E.tau); wrist(F2); const pr = soft(E.pron, SOFT.pron, LIM.pron), wf = soft(E.wflex, SOFT.wflex, LIM.wflex), dv = soft(E.dev, SOFT.dev, LIM.dev), same = Math.abs(pr - E.pron) + Math.abs(wf - E.wflex) + Math.abs(dv - E.dev) < .05; Hn = H0; if (!same) { const c1 = Math.cos(dv * R), w = [c1 * Math.cos(wf * R), -c1 * Math.sin(wf * R), Math.sin(dv * R)], s = A(); qarc(s, X, w); qmul(s, [Math.sin(pr * R / 2), 0, 0, Math.cos(pr * R / 2)], s); Hn = A(); qmul(Hn, F2, s); }
      this.F = F2; moved = mvd || !same; if (!cl || same && !mvd || st.h < .02 || it === 2) break; qrot(v, Hn, cl); const t1 = [0, 1, 2].map(i => lerp(t0[i], P[i] - v[i], st.h)); const n1 = unit(t1); p = unit(perp(p, n1)); t = t1; n = n1;       // 손이 돌아간 만큼 손목을 옮겨 공을 같은 자리에 둔다
    }
    const Lu = A(), Lf = A(), Lh = A(); qinvmul(Lu, c, E.Q); qinvmul(Lf, E.Q, this.F); qinvmul(Lh, this.F, Hn); for (const [q, i] of [[Lu, 1], [Lf, 2], [Lh, 3]]) { qnorm(q); mir(q, k); L.set(q, (j + i) * 4); } r.arms(L, k); r.fk(r.armTree[k]); return moved;
  }
}
// 단위 벡터의 한 성분을 한계(도)로 맞추고 나머지를 그에 맞게 늘인다
function rim(u, i, deg) { const s = Math.sin(deg * R), a = (i + 1) % 3, b = (i + 2) % 3, k = Math.sqrt((1 - s * s) / Math.max(1e-6, u[a] * u[a] + u[b] * u[b])); u[a] *= k; u[b] *= k; u[i] = s; }
