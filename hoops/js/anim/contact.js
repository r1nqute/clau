// 닿은 팔다리: 상대 몸을 파고든 팔다리를 겉면까지 밀어낸다. 공을 쥔 손과 딛고 선 발은 그 자리에 두고 팔꿈치·무릎만 비키며, 그래도 남은 겹침은 두 몸을 떼어 놓는 힘이 된다
import { clamp, lerp, smooth, damp, hypot2, qarc, qrot, qirot, PI } from '../core/math.js';
const LIMB = { arm: { up: [[.6, .045], [1, .04]], lo: [[.33, .035], [.67, .035]], w: .03, sw: 1.25, dw: .40 }, leg: { up: [[.6, .07], [1, .055]], lo: [[.33, .05], [.67, .048]], w: .045, sw: .6, dw: .5 } };
const away = (q, A, B) => { const x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2], t = clamp(((q[0] - A[0]) * x + (q[1] - A[1]) * y + (q[2] - A[2]) * z) / (x * x + y * y + z * z || 1e-9), 0, 1); return Math.hypot(q[0] - A[0] - x * t, q[1] - A[1] - y * t, q[2] - A[2] - z * t); };
const QA = [0, 0, 0, 1], len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), unit = (a, b) => { const v = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], l = Math.hypot(...v) || 1; return v.map(x => x / l); }, perp = (v, u) => { const d = v[0] * u[0] + v[1] * u[1] + v[2] * u[2]; return [v[0] - u[0] * d, v[1] - u[1] * d, v[2] - u[2] * d]; };
const body = r => { const I = r.ix, n = r.bp(I.neck01), h = r.bp(I.head), u = [h[0] - n[0], h[1] - n[1], h[2] - n[2]], l = Math.hypot(...u) || 1, B = [[r.bp(I.root), n, .140], [[0, 1, 2].map(c => h[c] + u[c] / l * .03), [0, 1, 2].map(c => h[c] + u[c] / l * .12), .10]]; for (const k of 'LR') { const g = r.legb[k]; B.push([r.bp(g.u1), r.bp(g.s1), .072], [r.bp(g.s1), r.bp(g.f), .048]); } return B; };
// 굵은 막대 안에 들어간 점이 빠져나갈 벡터. 얕으면 가까운 겉면으로, 깊으면 제 몸(S) 쪽으로
const D = [0, 0, 0];
function exit(q, R, A, B, S) {
  const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], L = ux * ux + uy * uy + uz * uz || 1e-9, t = clamp(((q[0] - A[0]) * ux + (q[1] - A[1]) * uy + (q[2] - A[2]) * uz) / L, 0, 1), cx = A[0] + ux * t, cy = A[1] + uy * t, cz = A[2] + uz * t, x = q[0] - cx, y = q[1] - cy, z = q[2] - cz, l2 = x * x + y * y + z * z; if (l2 >= R * R) return 0;
  const l = Math.sqrt(l2) || 1e-6, k = (l / R) ** 2; let dx = S[0] - cx, dy = S[1] - cy, dz = S[2] - cz; const a = (dx * ux + dy * uy + dz * uz) / L; dx -= ux * a; dy -= uy * a; dz -= uz * a; const m = Math.hypot(dx, dy, dz) || 1; dx = x / l * k + dx / m * (1 - k); dy = y / l * k + dy / m * (1 - k); dz = z / l * k + dz / m * (1 - k); const n = Math.hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
  const b = x * dx + y * dy + z * dz, s = -b + Math.sqrt(Math.max(0, R * R - l2 + b * b)); D[0] = dx * s; D[1] = dy * s; D[2] = dz * s; return s;
}
export class Touch {
  constructor() { this.s = {}; for (const k of ['armL', 'armR', 'legL', 'legR']) this.s[k] = { a: 0, d: [0, 0, 0], v: 0, w: 0 }; this.hold = { L: 0, R: 0 }; this.res = [0, 0]; this.neck = { d: [0, 0, 0], v: 0 }; }
  reset() { for (const s of Object.values(this.s)) { s.a = s.v = s.w = 0; s.d.fill(0); } this.neck.v = 0; this.neck.d.fill(0); this.hold.L = this.hold.R = 0; }
  // p의 팔다리를 o의 몸 밖으로. near가 거짓이면 남은 밀림만 풀어 준다
  step(dt, p, o, near) {
    const g = p.rig, B = near ? body(o.rig) : null, h = p.hd, act = p.act; this.res[0] = this.res[1] = 0;
    for (const k of 'LR') {        // 공을 쥔 손, 림을 잡은 손은 움직이지 않는다
      const A = h.air, s = k === 'R' ? 1 : -1, w = !p.has || h.mode === 'none' ? 0 : A ? (A.h === s ? smooth(.20, .06, A.T - A.t) : 0) : k === 'R' ? h.wR : h.wL; this.hold[k] = lerp(this.hold[k], act && act.type === 'dunk' ? 1 : w, damp(.025, dt)); }
    for (const k of 'LR') { const a = g.arm[k], l = g.legb[k], fy = g.bp(l.f)[1] - g.ankle; this.limb(dt, 'arm', k, p, B, a.u1, a.f1, a.w, [[g.palmPos(k), .025], [g.bp(g.fing[k][2].b[1]), .014]], 1 - this.hold[k]); this.limb(dt, 'leg', k, p, B, l.u1, l.s1, l.f, [[g.bp(l.t), .035]], smooth(.02, .13, fy)); }
  }
  // 직전에 밀린 만큼(끝점 이동 d, 팔꿈치·무릎을 돌린 각 a)을 조금 풀어 준 자리에서 다시 푼다. 그래서 어느 쪽으로 비켰는지가 바뀌지 않는다
  limb(dt, kind, k, p, B, is, ie, iw, ends, wf) {
    const g = p.rig, C = LIMB[kind], st = this.s[kind + k], S = g.bp(is), E = g.bp(ie), W = g.bp(iw), la = len(E, S), lb = len(W, E), h = Math.pow(2, -dt / .06), a0 = st.a, d0 = st.d.slice(), q = [0, 0, 0]; let bx, by, bz, f, up, best, hit = 0; st.a *= h; for (let c = 0; c < 3; c++) st.d[c] *= h * (.25 + .75 * wf);
    // 굽는 방향: 거의 펴진 팔다리는 지금 꺾인 쪽이 뚜렷하지 않으므로 관절 축으로 정한다
    const U0 = unit(W, S), x0 = [E[0] - S[0], E[1] - S[1], E[2] - S[2]], y0 = [W[0] - E[0], W[1] - E[1], W[2] - E[2]], N0 = [x0[1] * y0[2] - x0[2] * y0[1], x0[2] * y0[0] - x0[0] * y0[2], x0[0] * y0[1] - x0[1] * y0[0]], ln = Math.hypot(...N0) || 1e-9, bend = Math.atan2(ln, x0[0] * y0[0] + x0[1] * y0[1] + x0[2] * y0[2]), ax = [0, 0, 0]; qrot(ax, g.jointG(kind === 'arm' ? g.arm[k].j + 2 : g.legb[k].j, QA), kind === 'arm' ? [0, k === 'L' ? -1 : 1, 0] : [1, 0, 0]);
    const sg = N0[0] * ax[0] + N0[1] * ax[1] + N0[2] * ax[2] < 0 && bend > .3 ? 1 : clamp((bend - .12) / .25, 0, 1), N1 = perp([0, 1, 2].map(c => N0[c] / ln * sg + ax[c] * (1 - sg)), U0), l1 = Math.hypot(...N1); if (l1 < 1e-4) return; const P0 = [U0[1] * N1[2] - U0[2] * N1[1], U0[2] * N1[0] - U0[0] * N1[2], U0[0] * N1[1] - U0[1] * N1[0]].map(x => x / l1); const base = u => { const v = [0, 0, 0]; qarc(QA, U0, u); return qrot(v, QA, P0); }, dir = (u, a) => { const n = base(u), c = Math.cos(a), s = Math.sin(a); return [n[0] * c + (u[1] * n[2] - u[2] * n[1]) * s, n[1] * c + (u[2] * n[0] - u[0] * n[2]) * s, n[2] * c + (u[0] * n[1] - u[1] * n[0]) * s]; };
    // 끝점은 제 관절 뿌리에 너무 붙지도, 원래 뻗던 방향에서 크게 돌아가지도 않는다
    const l0 = len(W, S), near = Math.min(l0, kind === 'arm' ? .27 : .34), keep = w => { let v = [w[0] - S[0], w[1] - S[1], w[2] - S[2]], l = Math.hypot(...v) || 1e-6; const c = (v[0] * U0[0] + v[1] * U0[1] + v[2] * U0[2]) / l; if (c < .30) { const r = perp(v, U0), m = Math.hypot(...r) || 1; v = r.map((x, i) => x / m * .954 + U0[i] * .30); } else v = v.map(x => x / l); l = Math.max(l, near); for (let i = 0; i < 3; i++) w[i] = S[i] + v[i] * l; return w; };
    const w = keep([0, 1, 2].map(c => W[c] + st.d[c])), knee = () => { const u = unit(w, S), l = clamp(len(w, S), Math.abs(la - lb) + .02, la + lb - 1e-4), x = (la * la - lb * lb + l * l) / (2 * l), y = Math.sqrt(Math.max(0, la * la - x * x)), n = dir(u, st.a); return [0, 1, 2].map(c => S[c] + u[c] * x + n[c] * y); }, live = Math.abs(st.a) + Math.abs(st.d[0]) + Math.abs(st.d[1]) + Math.abs(st.d[2]) > .004, e = live ? knee() : E.slice();
    const deep = () => {          // 가장 깊이 들어간 곳 하나
      best = .003; let i = 0; const on = (R, a, b, F, U) => { const s = exit(q, R, a, b, S); if (s > best) { best = s; bx = D[0]; by = D[1]; bz = D[2]; f = F; up = U; } }, at = (r, F, U) => { for (const [a, b, br] of B) on(r + br, a, b, F, U); if (own) for (const [a, b, br] of own.b) on(Math.min(r + br, own.d[i++] - .004), a, b, F, U); };
      walk(at); return best > .003; };
    const walk = at => { for (const [u, r] of C.up) { for (let c = 0; c < 3; c++) q[c] = lerp(S[c], e[c], u); at(r, u, true); } for (const [u, r] of C.lo) { for (let c = 0; c < 3; c++) q[c] = lerp(e[c], w[c], u); at(r, u, false); } q[0] = w[0]; q[1] = w[1]; q[2] = w[2]; at(C.w, 1, false); for (const [x, r] of ends) { for (let c = 0; c < 3; c++) q[c] = x[c] + w[c] - W[c]; at(r, 1, false); } };
    // 밀려난 팔이 제 가슴과 머리를 파고들지 않게: 원래 자세에서 떨어져 있던 거리만큼은 지킨다
    let own = null; const mine = () => { if (own || kind !== 'arm') return; const b = body(g).slice(0, 2).map(([a, b, r]) => [a, b, r - .02]), d = [], e1 = e.slice(), w1 = w.slice(); for (let c = 0; c < 3; c++) { e[c] = E[c]; w[c] = W[c]; } walk(() => { for (const [a, c] of b) d.push(away(q, a, c)); }); for (let c = 0; c < 3; c++) { e[c] = e1[c]; w[c] = w1[c]; } own = { b, d }; };
    const fit = (a, b, l, ka) => { const d = len(b, a) || 1e-6, m = (l - d) / d; for (let c = 0; c < 3; c++) { const v = (b[c] - a[c]) * m; b[c] += v * (1 - ka); a[c] -= v * ka; } };        // 두 점 사이를 뼈 길이로
    if (B) { if (live) mine(); for (let it = 0; it < 10 && deep(); it++) {
      hit++; mine(); const E1 = up ? 1 / f : 1 - f, W1 = up ? 0 : f * wf, n = up ? 1 : Math.max(.2, E1 * E1 + f * W1), V = [bx, by, bz]; for (let c = 0; c < 3; c++) { e[c] += V[c] * E1 / n; w[c] += V[c] * W1 / n; }
      for (let i = 0; i < 4; i++) { fit(S, e, la, 0); fit(e, w, lb, 1 - wf); } if (wf > .01) keep(w); if (kind === 'leg') w[1] = Math.max(w[1], Math.min(W[1], g.ankle)); }
      if (hit && deep()) { const l = Math.min(1, .25 / best); this.res[0] += bx * l; this.res[1] += bz * l; } }
    if (hit) {
      const u = unit(w, S), v = perp([e[0] - S[0], e[1] - S[1], e[2] - S[2]], u), m = Math.hypot(...v), n = base(u); if (m > .015) { const s = (u[1] * n[2] - u[2] * n[1]) * v[0] + (u[2] * n[0] - u[0] * n[2]) * v[1] + (u[0] * n[1] - u[1] * n[0]) * v[2], c = n[0] * v[0] + n[1] * v[1] + n[2] * v[2]; let a = Math.atan2(s, c); if (Math.abs(a) > 2.2 && a * a0 < 0) a = Math.sign(a0) * PI; st.a = lerp(st.a, clamp(a, -C.sw, C.sw), smooth(.015, .06, m)); }
      const r = [0, 1, 2].map(c => w[c] - W[c]), l = Math.hypot(...r), z = l > C.dw ? C.dw / l : 1; for (let c = 0; c < 3; c++) st.d[c] = r[c] * z; }
    // 한 프레임에 움직이는 양과 빨라지는 정도에 한계를 둔다: 갑자기 닿아도 팔다리는 튀지 않는다
    const x = [0, 1, 2].map(c => st.d[c] - d0[c]), l = Math.hypot(...x), mx = Math.min(4.8 * dt, st.v + 120 * dt * dt); if (l > mx) for (let c = 0; c < 3; c++) st.d[c] = d0[c] + x[c] * mx / l; st.v = Math.min(l, mx); const ma = Math.min((kind === 'arm' ? 13 : 8) * dt, st.w + 360 * dt * dt); st.a = clamp(st.a, a0 - ma, a0 + ma); st.w = Math.abs(st.a - a0); if (Math.abs(st.a) + Math.abs(st.d[0]) + Math.abs(st.d[1]) + Math.abs(st.d[2]) < .003) return;
    const T = keep([0, 1, 2].map(c => W[c] + st.d[c])), to = dir(unit(T, S), st.a); if (kind === 'arm') g.armTo(k, T, to); else g.legIK(k, T, g.bq(iw), to);
  }
}
// 머리 한가운데
export const skull = g => { const h = g.bp(g.ix.head), o = [0, 0, 0]; qrot(o, g.bq(g.ix.head, QA), [0, .062, .008]); return [h[0] + o[0], h[1] + o[1], h[2] + o[2]]; };
// 머리가 상대의 머리, 몸통, 어깨에 닿으면 목을 꺾어 비킨다. 목으로 모자란 만큼은 a -> b 쪽 [x, z] 밀림으로 돌려준다
const HH = .195, HEAD = .09, res = [0, 0];
function heads(dt, a, b, near) {
  const P = [a, b].map(p => { const g = p.rig, n = g.bp(g.ix.neck01), c = skull(g), s = p.touch.neck, h = Math.pow(2, -dt / .09), d = s.d.map(x => x * h); return { g, n, c, s, d, u: unit(c, n), l: len(c, n), q: [0, 0, 0], on: 0 }; }), at = p => { for (let i = 0; i < 3; i++) p.q[i] = p.c[i] + p.d[i]; return p.q; }; res[0] = res[1] = 0;
  const ox = b.an.x - a.an.x, oz = b.an.z - a.an.z, ol = hypot2(ox, oz) || 1, apart = () => { const A = at(P[0]), B = at(P[1]), x = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...x), k = Math.min(1, l / .08), v = [x[0] / (l || 1) * k + ox / ol * (1 - k), x[1] / (l || 1) * k, x[2] / (l || 1) * k + oz / ol * (1 - k)], m = Math.hypot(...v) || 1; return [Math.max(0, HH - l), v.map(y => y / m)]; };
  if (near && len(P[0].c, P[1].c) < .9) {
    const S = P.map(p => [[p.g.bp(p.g.ix.root), p.n, .13], [p.g.bp(p.g.arm.L.u1), p.g.bp(p.g.arm.R.u1), .06]]), deep = (p, C) => { let m = 0; for (const [e, f, r] of C) { const s = exit(at(p), r + HEAD, e, f, p.n); if (s > m) { m = s; p.v = [D[0], D[1], D[2]]; } } return m; };
    for (let it = 0; it < 6; it++) {
      const [e, v] = apart(); if (e > 0) for (let i = 0; i < 3; i++) { P[0].d[i] -= v[i] * e / 2; P[1].d[i] += v[i] * e / 2; } let more = e;
      for (const [i, p] of P.entries()) { const m = deep(p, S[1 - i]); if (m > .002) for (let c = 0; c < 3; c++) p.d[c] += p.v[c]; more = Math.max(more, m); const f = perp(p.d, p.u), l = Math.hypot(...f), k = l > .115 ? .115 / l : 1; p.d = f.map(x => x * k); }
      if (more < .003) break; }
  }
  for (const p of P) {        // 갑자기 부딪혀도 고개가 튀지 않게 속도와 빨라지는 정도를 묶는다
    const s = p.s, x = p.d.map((v, i) => v - s.d[i]), l = Math.hypot(...x), mx = Math.min(2.6 * dt, s.v + 45 * dt * dt), k = l > mx ? mx / l : 1; for (let i = 0; i < 3; i++) s.d[i] = p.d[i] = s.d[i] + x[i] * k; s.v = Math.min(l, mx); const m = Math.hypot(...s.d); if (m > .002) p.g.neckBy(...[1, 2, 0].map((j, i) => { const h = [2, 0, 1][i]; return (p.u[j] * s.d[h] - p.u[h] * s.d[j]) / m; }), Math.atan2(m, p.l)); p.q = at(p).slice(); }
  if (near) { const [e, v] = apart(); if (e > .004) { res[0] += v[0] * e; res[1] += v[2] * e; } }
  return res;
}
// 바짝 붙으면 허리를 세운다: 머리가 상대 몸통이나 머리에 닿을 만큼 숙어 있으면 그만큼만 상체를 되돌린다. 뒤로 눕지는 않는다
export function upright(p, o) {
  const T = p.an.giveT, lie = x => x.act && (x.act.type === 'fall' || x.act.type === 'getup'); T[0] = T[1] = 0; if (lie(p) || lie(o) || (p.act && p.act.type === 'dunk') || hypot2(p.an.x - o.an.x, p.an.z - o.an.z) > 1.6) return;
  const g = p.rig, r = o.rig, h = skull(g).map((x, i) => x - p.touch.neck.d[i]), root = g.bp(0), n = r.bp(r.ix.neck01), k = skull(r); let e = -9, vx = 0, vz = 0;
  for (const [A, B, R] of [[r.bp(r.ix.root), n, .26], [n, k, .215]]) { const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], t = clamp(((h[0] - A[0]) * u[0] + (h[1] - A[1]) * u[1] + (h[2] - A[2]) * u[2]) / (u[0] * u[0] + u[1] * u[1] + u[2] * u[2] || 1e-9), 0, 1), x = h[0] - A[0] - u[0] * t, y = h[1] - A[1] - u[1] * t, z = h[2] - A[2] - u[2] * t, l = hypot2(x, z), m = Math.sqrt(Math.max(0, R * R - y * y)) - l; if (Math.abs(y) < R && m > e) { e = m; const ox = p.an.x - o.an.x, oz = p.an.z - o.an.z, ol = hypot2(ox, oz) || 1, f = Math.min(1, l / .12); vx = x / (l || 1) * f + ox / ol * (1 - f); vz = z / (l || 1) * f + oz / ol * (1 - f); } }
  if (e < -.5) return; const l = hypot2(vx, vz) || 1; vx /= l; vz /= l; const q = [0, 0, 0], G = p.an.give; qirot(q, g.bq(0, QA), [vx, 0, vz]); const ql = hypot2(q[0], q[2]) || 1, f = q[2] / ql, s = q[0] / ql, c = G[0] * f + G[1] * s, close = clamp(((o.body.vx - p.body.vx) * vx + (o.body.vz - p.body.vz) * vz) * .06, 0, .12), H = Math.max(.25, h[1] - root[1]);
  const tilt = Math.atan2(-((h[0] - root[0]) * vx + (h[2] - root[2]) * vz), H), a = clamp(c + (e + close) / Math.max(.35, Math.hypot(h[0] - root[0], H, h[2] - root[2]) - .14), 0, Math.max(0, Math.min(.8, tilt + c + .12))); T[0] = f * a; T[1] = s * a;
}
// 두 선수의 자세가 정해진 뒤 한 번. 공 없는 쪽이 먼저 비켜 주고, 남은 겹침은 [x, z] 밀림으로 돌려준다
export function touch(dt, a, b, first) {
  const down = p => p.act && (p.act.type === 'fall' || p.act.type === 'getup'), near = !down(a) && !down(b) && hypot2(a.an.x - b.an.x, a.an.z - b.an.z) < 1.9, [p, q] = first === b ? [b, a] : [a, b]; const h = heads(dt, p, q, near); p.touch.step(dt, p, q, near); q.touch.step(dt, q, p, near); return [q.touch.res[0] - p.touch.res[0] + h[0], q.touch.res[1] - p.touch.res[1] + h[1], p, q];
}
