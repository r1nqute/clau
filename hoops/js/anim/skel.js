// 뼈대: 표준 관절 22개의 회전 -> 뼈 76개. tools/skel.py와 같은 규칙(T자 자세 = 단위회전)을 쓴다.
import { qmul, qinvmul, qmulinv, qrot, qirot, qpow, qtwistX, qtwistY, qaxis, qarc, qnorm, clamp, qslerp, qnlerp } from '../core/math.js';
export const JOINTS = ['hips', 'spineA', 'spineB', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR'];
export const JPAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];
export const J = Object.fromEntries(JOINTS.map((n, i) => [n, i]));
const Tq = Array.from({ length: 12 }, () => new Float64Array(4)), Tv = Array.from({ length: 12 }, () => new Float64Array(3));
// 단위 방향 a에서 b로 구면을 따라 t만큼
function arcTo(a, b, t) { const c = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1); if (c > .9995) { const v = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t), l = Math.hypot(...v) || 1; return v.map(x => x / l); } const h = Math.acos(c), s = Math.sin(h) || 1e-6, x = Math.sin((1 - t) * h) / s, y = Math.sin(t * h) / s, v = [0, 1, 2].map(i => a[i] * x + b[i] * y), l = Math.hypot(...v) || 1; return v.map(q => q / l); }
export class Rig {
  constructor(meta, armK = 1) {
    const m = this.meta = meta, n = this.n = m.names.length; this.names = m.names; this.par = m.par; this.ix = Object.fromEntries(m.names.map((x, i) => [x, i]));
    this.p = Float64Array.from(m.p.flat()); this.qA = Float64Array.from(m.qA.flat()); this.hip = m.hip; this.off = new Float64Array(n * 3); this.b0 = Object.fromEntries(Object.entries(m.b0).map(([k, v]) => [k, Float64Array.from(v)]));
    for (let i = 0; i < n; i++) { const q = this.par[i], d = [0, 1, 2].map(k => this.p[i * 3 + k] - (q < 0 ? m.hip[k] : this.p[q * 3 + k])); if (q < 0) this.off.set(d, i * 3); else qirot(this.off, this.qA, d, i * 3, q * 4, 0); }
    for (const k of 'LR') for (const b of ['upperarm02.', 'lowerarm01.', 'lowerarm02.', 'wrist.']) for (let c = 0; c < 3; c++) this.off[this.ix[b + k] * 3 + c] *= armK;   // 팔 길이(윙스팬) 보정
    this.LQ = new Float64Array(n * 4); this.GQ = new Float64Array(n * 4); this.GP = new Float64Array(n * 3); for (let i = 0; i < n; i++) this.LQ[i * 4 + 3] = 1;
    this.skin = new Float32Array(n * 12); const I = this.ix, P = i => [this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]], D = (a, b) => Math.hypot(...P(I[a]).map((x, k) => x - P(I[b])[k]));
    this.arm = {}; this.legb = {}; this.fing = {};
    for (const k of 'LR') {
      this.arm[k] = { cl: I['clavicle.' + k], sh: I['shoulder01.' + k], u1: I['upperarm01.' + k], u2: I['upperarm02.' + k], f1: I['lowerarm01.' + k], f2: I['lowerarm02.' + k], w: I['wrist.' + k], j: J['clav' + k], l1: D('upperarm01.' + k, 'lowerarm01.' + k) * armK, l2: D('lowerarm01.' + k, 'wrist.' + k) * armK };
      this.legb[k] = { u1: I['upperleg01.' + k], u2: I['upperleg02.' + k], s1: I['lowerleg01.' + k], s2: I['lowerleg02.' + k], f: I['foot.' + k], t: I['toe1-1.' + k], j: J['thigh' + k], l1: D('upperleg01.' + k, 'lowerleg01.' + k), l2: D('lowerleg01.' + k, 'foot.' + k) };
      this.fing[k] = [1, 2, 3, 4, 5].map(i => ({ b: [1, 2, 3].map(j => I[`finger${i}-${j}.${k}`]), ax: m.finger[k + i].axis, n: m.finger[k + i].normal, d: m.finger[k + i].dir }));
    }
    this.armTree = {}; this.legTree = {}; const sub = r => { const s = new Set([r]), o = [r]; for (let i = r + 1; i < n; i++) if (s.has(this.par[i])) { s.add(i); o.push(i); } return o; };
    for (const k of 'LR') { this.armTree[k] = sub(I['clavicle.' + k]); this.legTree[k] = sub(I['upperleg01.' + k]); } this.neckTree = sub(I.neck01);
    this.leg = (this.legb.L.l1 + this.legb.L.l2 + this.legb.R.l1 + this.legb.R.l2) / 2; this.sole = m.sole; this.ankle = this.p[I['foot.L'] * 3 + 1] + m.sole; this.toeH = this.p[I['toe1-1.L'] * 3 + 1] + m.sole; this.reach = 0;
    // 손바닥 중심(손목 기준 좌표)과 손바닥 방향
    this.palm = {}; for (const k of 'LR') { const w = I['wrist.' + k] * 3, c = [0, 0, 0], a = [0, 0, 0]; for (const i of [2, 3, 4, 5]) for (let q = 0; q < 3; q++) c[q] += (this.p[I[`finger${i}-1.${k}`] * 3 + q] - this.p[w + q]) / 4; qirot(a, this.qA, c, 0, I['wrist.' + k] * 4, 0); this.palm[k] = { p: a.map((x, q) => x * .92 + m.finger[k + 3].normal[q] * .026), n: m.finger[k + 3].normal.slice() }; }
    this.setFingers('L', 18); this.setFingers('R', 18);
  }
  // 손가락: 굽힘(도), 벌림, 끝마디 배율. 숫자 하나면 모든 손가락이 같다
  setFingers(k, curl, spread = 0, thumb = curl * .6, tip = 1) {
    const q = Tq[0], s = Tq[1], r = Math.PI / 180;
    this.fing[k].forEach((f, i) => { const c = i === 0 ? thumb : Array.isArray(curl) ? curl[i - 1] : curl, sp = i === 0 ? spread * 1.2 : [spread, spread * .25, -spread * .4, -spread][i - 1]; for (let j = 0; j < 3; j++) { const a = c * [.9, 1.1, .75 * tip][j] * r; qaxis(q, f.ax[0], f.ax[1], f.ax[2], a); if (j === 0 && sp) { qaxis(s, f.n[0], f.n[1], f.n[2], sp * r * (k === 'L' ? 1 : -1)); qmul(this.LQ, s, q, f.b[j] * 4, 0, 0); } else this.LQ.set(q, f.b[j] * 4); } });
  }
  arms(L, k) {
    const q = this.LQ, A = this.arm[k], b0 = this.b0, ja = (A.j + 1) * 4, tw = Tq[2], sw = Tq[3], tr = Tq[4], sh = Tq[5], a = Tq[6], b = Tq[7], ht = Tq[8], hs = Tq[9], hr = Tq[10];
    for (let i = 0; i < 4; i++) q[A.cl * 4 + i] = L[A.j * 4 + i];
    qtwistX(tw, L, 0, ja); qmulinv(sw, L, tw, 0, ja, 0); qmulinv(tr, tw, b0['tw' + k]); qmulinv(a, sw, b0['sw' + k]); qpow(sh, a, .18); q.set(sh, A.sh * 4);
    qpow(a, tr, .35); qmul(b, b0['tw' + k], a); qmul(a, sw, b); qinvmul(q, sh, a, A.u1 * 4); qpow(q, tr, .65, A.u2 * 4);
    qtwistX(ht, L, 0, ja + 8); qinvmul(hs, ht, L, 0, 0, ja + 8); qmulinv(hr, ht, b0['ht' + k]); qpow(a, hr, .30); qmul(q, L, a, A.f1 * 4, ja + 4, 0); qpow(q, hr, .45, A.f2 * 4); qpow(a, hr, .25); qmul(b, b0['ht' + k], hs); qmul(q, a, b, A.w * 4);
  }
  legs(L, k) {
    const q = this.LQ, B = this.legb[k], b0 = this.b0['tt' + k], jt = B.j * 4, tw = Tq[2], sw = Tq[3], tr = Tq[4], a = Tq[5], b = Tq[6];
    qtwistY(tw, L, 0, jt); qmulinv(sw, L, tw, 0, jt, 0); qmulinv(tr, tw, b0); qpow(a, tr, .5); qmul(b, b0, a); qmul(q, sw, b, B.u1 * 4); q.set(a, B.u2 * 4);
    for (let i = 0; i < 4; i++) { q[B.s1 * 4 + i] = L[jt + 4 + i]; q[B.f * 4 + i] = L[jt + 8 + i]; q[B.t * 4 + i] = L[jt + 12 + i]; }
  }
  // L: 관절 회전 22x4, root: 엉덩이 중점 위치
  pose(L, root) {
    const q = this.LQ, I = this.ix, a = Tq[0]; this.L = L; this.root = root; for (let i = 0; i < 4; i++) { q[i] = L[i]; q[I.spine03 * 4 + i] = L[8 + i]; q[I.head * 4 + i] = L[20 + i]; }
    qpow(a, L, .5, 0, 4); q.set(a, I.spine05 * 4); q.set(a, I.spine04 * 4); qpow(q, L, .6, I.spine02 * 4, 12); qpow(q, L, .4, I.spine01 * 4, 12); qpow(a, L, 1 / 3, 0, 16); q.set(a, I.neck01 * 4); q.set(a, I.neck02 * 4); q.set(a, I.neck03 * 4);
    this.arms(L, 'L'); this.arms(L, 'R'); this.legs(L, 'L'); this.legs(L, 'R'); this.fk();
  }
  fk(list) {
    const { par, LQ, GQ, GP, off } = this, n = list ? list.length : this.n, v = Tv[11];
    for (let k = 0; k < n; k++) { const i = list ? list[k] : k, p = par[i]; if (p < 0) { for (let c = 0; c < 4; c++) GQ[c] = LQ[c]; qrot(v, LQ, off); GP[0] = this.root[0] + v[0]; GP[1] = this.root[1] + v[1]; GP[2] = this.root[2] + v[2]; } else { qmul(GQ, GQ, LQ, i * 4, p * 4, i * 4); qrot(v, GQ, off, 0, p * 4, i * 3); GP[i * 3] = GP[p * 3] + v[0]; GP[i * 3 + 1] = GP[p * 3 + 1] + v[1]; GP[i * 3 + 2] = GP[p * 3 + 2] + v[2]; } }
  }
  bp(i, o = [0, 0, 0]) { o[0] = this.GP[i * 3]; o[1] = this.GP[i * 3 + 1]; o[2] = this.GP[i * 3 + 2]; return o; }
  bq(i, o = [0, 0, 0, 1]) { for (let c = 0; c < 4; c++) o[c] = this.GQ[i * 4 + c]; return o; }
  // 목을 축(x, y, z)으로 a만큼 더 꺾는다. 머리는 얼마쯤 되돌려서 얼굴이 보던 쪽을 지킨다
  neckBy(x, y, z, a) {
    const I = this.ix, q = [0, 0, 0, 1], g = [0, 0, 0, 1], up = this.bq(I.spine01); for (const [i, f] of [[I.neck01, .45], [I.neck02, .8], [I.neck03, 1], [I.head, .6]]) { qaxis(q, x, y, z, a * f); qmul(g, q, this.GQ, 0, 0, i * 4); qinvmul(this.LQ, up, g, i * 4); for (let c = 0; c < 4; c++) up[c] = g[c]; } this.fk(this.neckTree);
  }
  // 두 마디 관절 풀이. G: 윗마디·아랫마디의 표준 관절 전역 회전(제자리에서 바뀐다)
  twoBone(S, E, W, T, Gu, Gl, ax, minBend = .04, to = null, far = 1) {
    const a = [E[0] - S[0], E[1] - S[1], E[2] - S[2]], b = [W[0] - E[0], W[1] - E[1], W[2] - E[2]], la = Math.hypot(...a), lb = Math.hypot(...b), t = [T[0] - S[0], T[1] - S[1], T[2] - S[2]]; let d = Math.hypot(...t) || 1e-6; const mx = Math.sqrt(la * la + lb * lb + 2 * la * lb * Math.cos(minBend)); const over = Math.max(0, d - mx); d = clamp(d, Math.max(Math.abs(la - lb) + .02, (la + lb) * (minBend > .07 ? .33 : .20)), mx);      // 팔꿈치는 끝까지 접히지 않는다
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ln = Math.hypot(...n); const bend0 = Math.atan2(ln, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
    if (ax) { const f = clamp((bend0 - .12) / .25, 0, 1), s = n[0] * ax[0] + n[1] * ax[1] + n[2] * ax[2] < 0 && bend0 > .3 ? 1 : f; const k = ln > 1e-7 ? s / ln : 0; n = [n[0] * k + ax[0] * (1 - s), n[1] * k + ax[1] * (1 - s), n[2] * k + ax[2] * (1 - s)]; ln = Math.hypot(...n); }
    if (ln < 1e-7) return over; n = n.map(x => x / ln); const bend1 = Math.PI - Math.acos(clamp((la * la + lb * lb - d * d) / (2 * la * lb), -1, 1)), q = Tq[0], r = Tq[1], v = [0, 0, 0];
    const cr = a[0] * n[0] + a[1] * n[1] + a[2] * n[2]; void cr; qaxis(q, n[0], n[1], n[2], bend1 - bend0); qmul(Gl, q, Gl); qrot(v, q, b); const w = [a[0] + v[0], a[1] + v[1], a[2] + v[2]]; qarc(r, w, t); qmul(Gu, r, Gu); qmul(Gl, r, Gl);
    if (to) {       // 어깨-손목 축을 돌려 팔꿈치를 정해 준 쪽으로 보낸다
      const l = Math.hypot(...t) || 1, u = t.map(x => x / l); qrot(v, r, n); const e = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], d = to[0] * u[0] + to[1] * u[1] + to[2] * u[2], g = [to[0] - u[0] * d, to[1] - u[1] * d, to[2] - u[2] * d], c = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; qaxis(q, u[0], u[1], u[2], Math.atan2(c[0] * u[0] + c[1] * u[1] + c[2] * u[2], e[0] * g[0] + e[1] * g[1] + e[2] * g[2]) * far); qmul(Gu, q, Gu); qmul(Gl, q, Gl);
    } qnorm(Gu); qnorm(Gl); return over;
  }
  jointG(j, o) { const c = []; for (let i = j; i >= 0; i = JPAR[i]) c.push(i); o[0] = o[1] = o[2] = 0; o[3] = 1; for (let i = c.length - 1; i >= 0; i--) qmul(o, o, this.L, 0, 0, c[i] * 4); return o; }
  // 발목을 T로, 발 방향을 Q로 (없으면 그대로)
  legIK(k, T, Q, to = null) {
    const B = this.legb[k], L = this.L, gh = this.jointG(0, [0, 0, 0, 1]), gu = [0, 0, 0, 1], gl = [0, 0, 0, 1], gf = [0, 0, 0, 1], x = [0, 0, 0]; qmul(gu, gh, L, 0, 0, B.j * 4); qmul(gl, gu, L, 0, 0, B.j * 4 + 4); if (Q) for (let i = 0; i < 4; i++) gf[i] = Q[i]; else qmul(gf, gl, L, 0, 0, B.j * 4 + 8);
    qrot(x, gu, [1, 0, 0]); const over = this.twoBone(this.bp(B.u1), this.bp(B.s1), this.bp(B.f), T, gu, gl, x, .06, to); qinvmul(L, gh, gu, B.j * 4); qinvmul(L, gu, gl, B.j * 4 + 4); qinvmul(L, gl, gf, B.j * 4 + 8); this.legs(L, k); this.fk(this.legTree[k]); return over;
  }
  // 손목을 T로 뻗을 때 팔꿈치가 자연스럽게 향하는 쪽(가슴 기준): 아래면 뒤, 앞이면 아래, 위면 앞, 모두 조금 바깥
  elbowDir(k, T) {
    const g = this.jointG(3, [0, 0, 0, 1]), S = this.bp(this.arm[k].u1), t = [T[0] - S[0], T[1] - S[1], T[2] - S[2]], u = [0, 0, 0], s = k === 'L' ? 1 : -1, l = Math.hypot(...t) || 1; qirot(u, g, t); const b = clamp(-u[2] / l, 0, 1); return qrot(t, g, [s * (.45 + 1.1 * b), -Math.max(0, u[2] / l) - .45 + .35 * b, u[1] / l - .3 + .9 * b]);
  }
  // 지금 자세와 먼 곳으로 뻗는 팔(w: 섞는 정도). 어깨에서 본 손의 방향과 거리를 섞는다. 곧장 가면 등 뒤를 지나게 될 길은 몸 앞으로 돌리고, 어깨가 못 가는 뒤쪽은 가장자리를 따라 비켜 간다
  // el: 팔꿈치가 향할 쪽 [바깥, 위, 앞](가슴 기준). 없으면 elbowDir가 정한다
  reachArm(k, T, Q, w = 1, far = 1, el = null) {
    if (w < .001) return 0; const A = this.arm[k], S = this.bp(A.u1), W = this.bp(A.w), g = this.jointG(3, [0, 0, 0, 1]), at = P => { const v = [P[0] - S[0], P[1] - S[1], P[2] - S[2]], l = Math.hypot(v[0], v[1], v[2]) || 1e-6, o = [0, 0, 0]; qirot(o, g, v); return [o[0] / l, o[1] / l, o[2] / l, l]; };
    const a = at(W), b = at(T), c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; let P = T;
    if (w < .999 || c < .5) {
      const mid = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], m = Math.hypot(...mid) || 1e-6, back = m < .1 ? 1 : clamp((-mid[2] / m - .30) / .30, 0, 1) * clamp((.75 - c) / .5, 0, 1), rise = clamp((Math.max(a[1], b[1]) - .15) / .45, 0, 1) * clamp((.35 - Math.min(a[1], b[1])) / .5, 0, 1) * clamp((.45 - c) / .5, 0, 1), via = Math.max(back, rise);
      let d = arcTo(a, b, w); if (via > .01) { const M = [k === 'L' ? .30 : -.30, -.10, .94], e = arcTo(arcTo(a, M, w), arcTo(M, b, w), w); d = arcTo(d, e, via); }
      const lim = d[1] < -.5 ? -.80 : d[1] < 0 ? -.80 + (d[1] + .5) * .3 : d[1] < .7 ? -.65 + d[1] * .3 : -.44, on = Math.min(1, 4 * w * (1 - w)); if (d[2] < lim) { const z = lim + (d[2] - lim) * (1 - on), f = Math.sqrt((1 - z * z) / Math.max(1e-6, d[0] * d[0] + d[1] * d[1])); d = [d[0] * f, d[1] * f, z]; }
      const l = a[3] + (b[3] - a[3]) * w, v = [0, 0, 0]; qrot(v, g, [d[0] * l, d[1] * l, d[2] * l]); P = [S[0] + v[0], S[1] + v[1], S[2] + v[2]];
    }
    const u = clamp(w / .6, 0, 1), over = this.armIK(k, P, Q && w > .999 ? Q : null, 1, far * u * u * (3 - 2 * u), el); if (Q && w <= .999) this.handTo(k, Q, w); return over;
  }
  // 손목을 T로, 손 회전을 Q로. w<1이면 원래 자세와 섞는다
  armIK(k, T, Q, w = 1, far = 0, el = null) {
    if (w < .001) return 0; const A = this.arm[k], L = this.L, gc = [0, 0, 0, 1], gu = [0, 0, 0, 1], gl = [0, 0, 0, 1], gh = [0, 0, 0, 1], x = [0, 0, 0]; let over = 0;
    for (let it = 0; it < 2; it++) {
      const W = this.bp(A.w), t = [W[0] + (T[0] - W[0]) * (it ? 1 : w), W[1] + (T[1] - W[1]) * (it ? 1 : w), W[2] + (T[2] - W[2]) * (it ? 1 : w)]; if (it === 0) this._t = t; const S = this.bp(A.u1);
      if (it === 0) { const d = Math.hypot(this._t[0] - S[0], this._t[1] - S[1], this._t[2] - S[2]), ex = clamp((d / (A.l1 + A.l2) - .93) / .17, 0, 1); if (ex > 0) { const C = this.bp(A.cl), q = Tq[0], r = Tq[1]; this.jointG(3, gc); const gk = [0, 0, 0, 1]; qmul(gk, gc, L, 0, 0, A.j * 4); qarc(q, [S[0] - C[0], S[1] - C[1], S[2] - C[2]], [this._t[0] - C[0], this._t[1] - C[1], this._t[2] - C[2]]); qpow(r, q, Math.min(.34, .5 * ex)); qmul(gk, r, gk); const ga = [0, 0, 0, 1]; qmul(ga, gk, [0, 0, 0, 1]); this.jointG(A.j + 1, gu); qinvmul(L, gc, gk, A.j * 4); qinvmul(L, gk, gu, (A.j + 1) * 4); this.arms(L, k); this.fk(this.armTree[k]); } }
      this.jointG(A.j, gc); qmul(gu, gc, L, 0, 0, (A.j + 1) * 4); qmul(gl, gu, L, 0, 0, (A.j + 2) * 4); qmul(gh, gl, L, 0, 0, (A.j + 3) * 4); if (Q && it === 0) qslerp(gh, gh, Q, w); if (it === 0) { this._q = gh.slice(); this._h = Q ? null : L.slice((A.j + 3) * 4, (A.j + 3) * 4 + 4); } qrot(x, gl, [0, k === 'L' ? -1 : 1, 0]);
      over = this.twoBone(this.bp(A.u1), this.bp(A.f1), this.bp(A.w), this._t, gu, gl, x, .08, far > .01 ? el ? qrot([0, 0, 0], this.jointG(3, [0, 0, 0, 1]), [k === 'L' ? el[0] : -el[0], el[1], el[2]]) : this.elbowDir(k, this._t) : null, far); qinvmul(L, gc, gu, (A.j + 1) * 4); qinvmul(L, gu, gl, (A.j + 2) * 4); qinvmul(L, gl, this._q, (A.j + 3) * 4); if (this._h && far > .01) qslerp(L, L, this._h, far, (A.j + 3) * 4, (A.j + 3) * 4, 0); this.arms(L, k); this.fk(this.armTree[k]);
    } return over;
  }
  // 손의 방향만 Q 쪽으로
  handTo(k, Q, w = 1) { if (w < .001) return; const j = this.arm[k].j * 4, L = this.L, g = this.jointG(this.arm[k].j + 2, [0, 0, 0, 1]), h = [0, 0, 0, 1]; qinvmul(h, g, Q); qslerp(L, L, h, w, j + 12, j + 12, 0); this.arms(L, k); this.fk(this.armTree[k]); }
  // 손목을 T로, 팔꿈치를 to 쪽으로. 손이 향한 방향은 그대로 둔다
  armTo(k, T, to) {
    const A = this.arm[k], L = this.L, gc = [0, 0, 0, 1], gu = [0, 0, 0, 1], gl = [0, 0, 0, 1], gh = [0, 0, 0, 1], x = [0, 0, 0]; this.jointG(A.j, gc); qmul(gu, gc, L, 0, 0, (A.j + 1) * 4); qmul(gl, gu, L, 0, 0, (A.j + 2) * 4); qmul(gh, gl, L, 0, 0, (A.j + 3) * 4); qrot(x, gl, [0, k === 'L' ? -1 : 1, 0]);
    const over = this.twoBone(this.bp(A.u1), this.bp(A.f1), this.bp(A.w), T, gu, gl, x, .08, to); qinvmul(L, gc, gu, (A.j + 1) * 4); qinvmul(L, gu, gl, (A.j + 2) * 4); qinvmul(L, gl, gh, (A.j + 3) * 4); this.arms(L, k); this.fk(this.armTree[k]); return over;
  }
  palmPos(k, o = [0, 0, 0], up = 0) { const w = this.arm[k].w, P = this.palm[k], v = [P.p[0] + P.n[0] * up, P.p[1] + P.n[1] * up, P.p[2] + P.n[2] * up]; qrot(o, this.GQ, v, 0, w * 4, 0); o[0] += this.GP[w * 3]; o[1] += this.GP[w * 3 + 1]; o[2] += this.GP[w * 3 + 2]; return o; }
  palmNormal(k, o = [0, 0, 0]) { return qrot(o, this.GQ, this.palm[k].n, 0, this.arm[k].w * 4, 0); }
  matrices() {
    const { n, GQ, GP, qA, p, skin } = this, q = Tq[0], v = Tv[0]; let o = 0;
    for (let i = 0; i < n; i++, o += 12) { qmulinv(q, GQ, qA, 0, i * 4, i * 4); const x = q[0], y = q[1], z = q[2], w = q[3]; skin[o] = 1 - 2 * (y * y + z * z); skin[o + 1] = 2 * (x * y - z * w); skin[o + 2] = 2 * (x * z + y * w); skin[o + 4] = 2 * (x * y + z * w); skin[o + 5] = 1 - 2 * (x * x + z * z); skin[o + 6] = 2 * (y * z - x * w); skin[o + 8] = 2 * (x * z - y * w); skin[o + 9] = 2 * (y * z + x * w); skin[o + 10] = 1 - 2 * (x * x + y * y); qrot(v, q, p, 0, 0, i * 3); skin[o + 3] = GP[i * 3] - v[0]; skin[o + 7] = GP[i * 3 + 1] - v[1]; skin[o + 11] = GP[i * 3 + 2] - v[2]; } return skin;
  }
}
