// 유니폼 천: 위치 기반 동역학. 몸 표면(뼈로 움직이는 점)을 뚫지 않고, 팔·공에 밀리며, 달리면 바람을 탄다
import { clamp } from '../core/math.js';
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function skinPts(S, x, si, sw, nn, n, X, N) {
  for (let i = 0; i < n; i++) { let a = 0, b = 0, d = 0, e = 0, f = 0, g = 0, h = 0, l = 0, m = 0, t0 = 0, t1 = 0, t2 = 0; for (let q = 0; q < 4; q++) { const w = sw[i * 4 + q] / 255; if (!w) continue; const o = si[i * 4 + q] * 12; a += w * S[o]; b += w * S[o + 1]; d += w * S[o + 2]; t0 += w * S[o + 3]; e += w * S[o + 4]; f += w * S[o + 5]; g += w * S[o + 6]; t1 += w * S[o + 7]; h += w * S[o + 8]; l += w * S[o + 9]; m += w * S[o + 10]; t2 += w * S[o + 11]; }
    const j = i * 3, px = x[j], py = x[j + 1], pz = x[j + 2], u = nn[i * 4] / 127, v = nn[i * 4 + 1] / 127, r = nn[i * 4 + 2] / 127; X[j] = a * px + b * py + d * pz + t0; X[j + 1] = e * px + f * py + g * pz + t1; X[j + 2] = h * px + l * py + m * pz + t2; const nx = a * u + b * v + d * r, ny = e * u + f * v + g * r, nz = h * u + l * v + m * r, L = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); N[j] = nx * L; N[j + 1] = ny * L; N[j + 2] = nz * L; }
}
export class Cloth {
  constructor(v, q = 'high') {
    this.v = v; this.cm = v.cm; this.rig = v.rig; const pk = v.cm.pk, a = pk.a; this.it = q === 'low' ? 2 : q === 'mid' ? 4 : 5; this.h = 1 / 120; this.om = q === 'low' ? .8 : .5; this.sm = q === 'low' ? 3 : q === 'mid' ? 2 : 1; this.wind = [0, 0, 0]; this.G = {}; const hemJ = Math.min(...yOf(v.cm.cloth.j.x0)), top = Math.max(...yOf(v.cm.cloth.s.x0));
    for (const k of 'js') {
      const c = v.cm.cloth[k], p = 'c' + k, n = c.n, e = a[p + '.e'], q4 = a[p + '.q'], x0 = c.x0, nb = q4.length / 4, bp = new Uint16Array(nb * 2), bl = new Float32Array(nb); for (let i = 0; i < nb; i++) { const u = q4[i * 4 + 2], w = q4[i * 4 + 3]; bp[i * 2] = u; bp[i * 2 + 1] = w; bl[i] = Math.hypot(x0[u * 3] - x0[w * 3], x0[u * 3 + 1] - x0[w * 3 + 1], x0[u * 3 + 2] - x0[w * 3 + 2]) * 1.01; }
      const back = a[p + '.back'], pin = a[p + '.pin'], lo = new Float32Array(n), hi = new Float32Array(n), tm = Float32Array.from(a[p + '.tm']); for (let i = 0; i < n; i++) { const y = x0[i * 3 + 1]; lo[i] = Math.min(back[i], .0035); hi[i] = 9; if (k === 'j' && y < top) lo[i] = Math.min(Math.max(back[i], .006), .017); if (k === 's' && y > hemJ + .035) { const u = ss(hemJ + .035, hemJ + .11, y); hi[i] = Math.max(.012, back[i] * .6) * (1 - u) + .001 * u; lo[i] *= 1 - u; tm[i] = Math.min(tm[i], .05); } }
      this.G[k] = { c, n, e, L: a[p + '.L'], ne: e.length / 2, bp, bl, nb, tm, lo, hi, pin, ap: pk.f32(p + '.ap'), an: a[p + '.an'], ai: a[p + '.ai'], aw: a[p + '.aw'], X: new Float32Array(n * 3), P: new Float32Array(n * 3), A: new Float32Array(n * 3), AN: new Float32Array(n * 3), A0: new Float32Array(n * 3), T0: new Float32Array(n * 3), fq: null, fp: [0, 0, 0], k };
    }
    this.ok = false; this.w = { c: 0, r: 0, d: 0, cs: 0 };
    // 그리기 직전 손질(시뮬레이션에는 되돌리지 않는다): 눌린 곳은 부드러운 주름으로, 상의에 덮인 반바지는 상의 안쪽으로
    const j = this.G.j, sh = this.G.s, xj = j.c.x0, xs = sh.c.x0, near = (p, n, x, i) => { let m = 9, k = 0; for (let q = 0; q < n; q++) { const d = (p[q * 3] - x[i * 3]) ** 2 + (p[q * 3 + 1] - x[i * 3 + 1]) ** 2 + (p[q * 3 + 2] - x[i * 3 + 2]) ** 2; if (d < m) { m = d; k = q; } } return k; };
    for (const g of [j, sh]) { g.nb = Array.from({ length: g.n }, () => []); g.hem = new Uint8Array(g.n); for (let i = 0; i < g.ne; i++) { const u = g.e[i * 2], w = g.e[i * 2 + 1]; g.nb[u].push(w); g.nb[w].push(u); } for (const i of a['c' + g.k + '.bd']) g.hem[i] = 1; const H = []; for (let i = 0; i < g.n; i++) if (g.hem[i] && !g.pin[i]) { const m = g.nb[i].filter(w => g.hem[w]).sort((u, w) => near2(g.c.x0, i, u) - near2(g.c.x0, i, w)); if (m.length >= 2) H.push(i, m[0], m[1]); } g.H = Uint16Array.from(H); g.HB = new Float32Array(H.length); const R = []; for (let i = 0; i < g.n; i++) if (!g.hem[i] && !g.pin[i]) { const m = g.nb[i].filter(w => g.hem[w]); if (m.length) R.push([i, m]); } g.R = R; g.O = new Float32Array(g.n * 3); g.D = new Float32Array(g.n * 4); g.W = new Float32Array(g.n); g.id = []; g.at = []; }
    for (let i = 0; i < sh.n; i++) if (xs[i * 3 + 1] > hemJ - .10) { sh.id.push(i); sh.at.push(near(xj, j.n, xs, i)); } for (let i = 0; i < j.n; i++) if (xj[i * 3 + 1] < hemJ + .14) { j.id.push(i); j.at.push(near(xs, sh.n, xj, i)); }
  }
  reset() { this.ok = false; }
  targets(g) { const S = this.rig.skin; this.cm.clothTargets(g.k); skinPts(S, g.ap, g.ai, g.aw, g.an, g.n, g.A, g.AN); }
  frame(k) { const r = this.rig, i = k === 'j' ? r.ix.spine02 : 0; return [r.bp(i), r.bq(i)]; }
  step(dt) {
    if (dt <= 0) return; if (!this.ok) { for (const k of 'js') { const g = this.G[k]; this.targets(g); g.X.set(g.c.X); g.P.set(g.c.X); g.A0.set(g.A); g.T0.set(g.c.X); const [p, q] = this.frame(k); g.fp = p; g.fq = q; } this.ok = true; for (let i = 0; i < 24; i++) for (const k of 'js') this.sim(this.G[k], 1 / 120, 1, true); }
    dt = Math.min(dt, .05); const sub = clamp(Math.round(dt / this.h), 1, 5); for (const k of 'js') { const g = this.G[k]; this.targets(g); this.carry(g); this.sim(g, dt, sub, false); g.A0.set(g.A); g.T0.set(g.c.X); this.smooth(g); this.cm.clothWrite(k, k === 's' ? this.under() : g.O); } if (this.over()) this.cm.clothWrite('j', this.G.j.O); this.wrinkle(dt);
  }
  // 몸 전체의 움직임 일부는 천에 그대로 전한다(나머지가 관성으로 남아 펄럭인다)
  carry(g) {
    const [p, q] = this.frame(g.k), p0 = g.fp, q0 = g.fq, ax = q0[0], ay = q0[1], az = q0[2], aw = -q0[3], bx = q[0], by = q[1], bz = q[2], bw = q[3]; let x = bw * ax + bx * aw + by * az - bz * ay, y = bw * ay - bx * az + by * aw + bz * ax, z = bw * az + bx * ay - by * ax + bz * aw, w = bw * aw - bx * ax - by * ay - bz * az; const jump = Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]); g.fp = p; g.fq = q; if (jump > 1.2) { g.X.set(g.c.X); g.P.set(g.c.X); return; }
    const h = .80, v = .42, X = g.X, P = g.P; for (const A of [X, P]) for (let i = 0; i < A.length; i += 3) { const u = A[i] - p0[0], r = A[i + 1] - p0[1], s = A[i + 2] - p0[2], tx = 2 * (y * s - z * r), ty = 2 * (z * u - x * s), tz = 2 * (x * r - y * u); A[i] += (u + w * tx + y * tz - z * ty + p[0] - A[i]) * h; A[i + 1] += (r + w * ty + z * tx - x * tz + p[1] - A[i + 1]) * v; A[i + 2] += (s + w * tz + x * ty - y * tx + p[2] - A[i + 2]) * h; }
  }
  sim(g, dt, sub, rest) {
    const { n, X, P, e, L, ne, bp, bl, nb, tm, lo, hi, pin, A, AN, A0, T0, c } = g, T = c.X, VN = c.VN, h = dt / sub, gy = -9.8 * h * h, it = rest ? 5 : this.it, om = rest ? .65 : this.om, W = this.wind, cap = rest ? [] : this.arms(g.k), damp = Math.exp(-h * (rest ? 14 : 2.2)), drag = Math.min(.5, h * 9);
    for (let s = 1; s <= sub; s++) {
      const f = rest ? 1 : s / sub, iv = 1 / h;
      for (let i = 0, j = 0; i < n; i++, j += 3) { let vx = (X[j] - P[j]) * damp, vy = (X[j + 1] - P[j + 1]) * damp, vz = (X[j + 2] - P[j + 2]) * damp; const nx = VN[j], ny = VN[j + 1], nz = VN[j + 2], r = ((vx - W[0] * h) * nx + (vy - W[1] * h) * ny + (vz - W[2] * h) * nz) * drag; vx -= r * nx; vy -= r * ny; vz -= r * nz; const m = Math.sqrt(vx * vx + vy * vy + vz * vz) * iv, q = m > 9 ? 9 / m : 1; P[j] = X[j]; P[j + 1] = X[j + 1]; P[j + 2] = X[j + 2]; X[j] += vx * q; X[j + 1] += vy * q + gy; X[j + 2] += vz * q; }
      for (let k = 0; k < it; k++) {
        for (let i = 0; i < ne; i++) { const a = e[i * 2] * 3, b = e[i * 2 + 1] * 3, x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, l = L[i], u = (d - l) / d * (d > l ? om : .32), px = x * u, py = y * u, pz = z * u; X[a] += px; X[a + 1] += py; X[a + 2] += pz; X[b] -= px; X[b + 1] -= py; X[b + 2] -= pz; }
        if (k === 1) for (let i = 0; i < nb; i++) { const a = bp[i * 2] * 3, b = bp[i * 2 + 1] * 3, x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, u = (d - bl[i]) / d * .10, px = x * u, py = y * u, pz = z * u; X[a] += px; X[a + 1] += py; X[a + 2] += pz; X[b] -= px; X[b + 1] -= py; X[b + 2] -= pz; }
        if (k < it - 1 && k !== 1) continue; const last = k === it - 1;
        for (let i = 0, j = 0; i < n; i++, j += 3) {
          const tx = T0[j] + (T[j] - T0[j]) * f, ty = T0[j + 1] + (T[j + 1] - T0[j + 1]) * f, tz = T0[j + 2] + (T[j + 2] - T0[j + 2]) * f; if (pin[i]) { X[j] = A0[j] + (A[j] - A0[j]) * f; X[j + 1] = A0[j + 1] + (A[j + 1] - A0[j + 1]) * f; X[j + 2] = A0[j + 2] + (A[j + 2] - A0[j + 2]) * f; continue; }
          let x = X[j] - tx, y = X[j + 1] - ty, z = X[j + 2] - tz; const d2 = x * x + y * y + z * z, m = tm[i]; if (d2 > m * m) { const q = m / Math.sqrt(d2); X[j] = tx + x * q; X[j + 1] = ty + y * q; X[j + 2] = tz + z * q; }
          const ax = A0[j] + (A[j] - A0[j]) * f, ay = A0[j + 1] + (A[j + 1] - A0[j + 1]) * f, az = A0[j + 2] + (A[j + 2] - A0[j + 2]) * f, nx = AN[j], ny = AN[j + 1], nz = AN[j + 2], d = (X[j] - ax) * nx + (X[j + 1] - ay) * ny + (X[j + 2] - az) * nz; if (d < lo[i]) { const q = lo[i] - d; X[j] += nx * q; X[j + 1] += ny * q; X[j + 2] += nz * q; if (last) { const w = 1 / sub, fr = .30; P[j] += (X[j] - P[j] - (A[j] - A0[j]) * w) * fr; P[j + 1] += (X[j + 1] - P[j + 1] - (A[j + 1] - A0[j + 1]) * w) * fr; P[j + 2] += (X[j + 2] - P[j + 2] - (A[j + 2] - A0[j + 2]) * w) * fr; } } else if (d > hi[i]) { const q = hi[i] - d; X[j] += nx * q; X[j + 1] += ny * q; X[j + 2] += nz * q; }
        }
      }
      if (s === sub) for (const [a, b, r] of cap) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], uu = ux * ux + uy * uy + uz * uz || 1e-6, R = r * r; for (let j = 0; j < X.length; j += 3) { const x = X[j] - a[0], y = X[j + 1] - a[1], z = X[j + 2] - a[2], t = clamp((x * ux + y * uy + z * uz) / uu, 0, 1), dx = x - ux * t, dy = y - uy * t, dz = z - uz * t, d2 = dx * dx + dy * dy + dz * dz; if (d2 < R && d2 > 1e-8) { const i = j / 3, q = (r / Math.sqrt(d2) - 1) * Math.min(1, tm[i] * 9); X[j] += dx * q; X[j + 1] += dy * q; X[j + 2] += dz * q; const d = (X[j] - A[j]) * AN[j] + (X[j + 1] - A[j + 1]) * AN[j + 1] + (X[j + 2] - A[j + 2]) * AN[j + 2]; if (d < lo[i]) { const w = lo[i] - d; X[j] += AN[j] * w; X[j + 1] += AN[j + 1] * w; X[j + 2] += AN[j + 2] * w; } } } }
    }
  }
  // 원래 길이보다 많이 눌린 곳만 이웃 평균 쪽으로: 잘게 구겨진 면이 큰 주름으로 바뀐다
  smooth(g) {
    const { n, ne, e, L, X, O, D, W } = g; O.set(X); D.fill(0); for (let i = 0, k = 0; i < ne; i++, k += 2) { const a = e[k], b = e[k + 1], p = a * 3, q = b * 3, x = X[p] - X[q], y = X[p + 1] - X[q + 1], z = X[p + 2] - X[q + 2], r = Math.sqrt(x * x + y * y + z * z) / (L[i] || 1); D[a * 4 + 3]++; D[b * 4 + 3]++; W[a] += r; W[b] += r; }
    let c = 0; for (let i = 0; i < n; i++) { const r = W[i] / (D[i * 4 + 3] || 1); W[i] = clamp((.93 - r) * 3.2, 0, .9) * (g.hem[i] ? .5 : 1); if (W[i] > .05) c++; } if (c) for (let t = 0; t < 4; t++) {
      for (let d = 0; d < D.length; d += 4) D[d] = D[d + 1] = D[d + 2] = 0; for (let i = 0, k = 0; i < ne; i++, k += 2) { const a = e[k], b = e[k + 1]; if (W[a] <= 0 && W[b] <= 0) continue; const p = a * 3, q = b * 3, u = a * 4, w = b * 4; D[u] += O[q]; D[u + 1] += O[q + 1]; D[u + 2] += O[q + 2]; D[w] += O[p]; D[w + 1] += O[p + 1]; D[w + 2] += O[p + 2]; }
      for (let i = 0, j = 0, d = 0; i < n; i++, j += 3, d += 4) { const w = W[i]; if (w <= 0) continue; const m = 1 / D[d + 3]; O[j] += (D[d] * m - O[j]) * w; O[j + 1] += (D[d + 1] * m - O[j + 1]) * w; O[j + 2] += (D[d + 2] * m - O[j + 2]) * w; } } W.fill(0); this.tidy(g);
  }
  // 빠르게 움직일 때 남는 잔떨림 지우기. 목표 모양과의 차이만 고르게 펴므로 구워 둔 주름은 그대로 남는다. 밑단과 트임은 박음질한 띠처럼 테두리를 따라 매끈하게 잇는다
  tidy(g) {
    const { n, ne, e, O, D, H, HB, R, A, AN, lo, pin } = g, T = g.c.X;
    for (let t = 0; t < this.sm; t++) {
      for (let d = 0; d < D.length; d += 4) D[d] = D[d + 1] = D[d + 2] = 0; for (let i = 0, k = 0; i < ne; i++, k += 2) { const p = e[k] * 3, q = e[k + 1] * 3, u = e[k] * 4, w = e[k + 1] * 4; D[u] += O[q] - T[q]; D[u + 1] += O[q + 1] - T[q + 1]; D[u + 2] += O[q + 2] - T[q + 2]; D[w] += O[p] - T[p]; D[w + 1] += O[p + 1] - T[p + 1]; D[w + 2] += O[p + 2] - T[p + 2]; }
      for (let i = 0, j = 0, d = 0; i < n; i++, j += 3, d += 4) { if (pin[i]) continue; const m = 1 / (D[d + 3] || 1); O[j] += (T[j] + D[d] * m - O[j]) * .5; O[j + 1] += (T[j + 1] + D[d + 1] * m - O[j + 1]) * .5; O[j + 2] += (T[j + 2] + D[d + 2] * m - O[j + 2]) * .5; } }
    const S = HB.length ? new Float32Array(HB.length) : HB; for (let q = 0; q < H.length; q += 3) { const i = H[q] * 3; S[q] = O[i]; S[q + 1] = O[i + 1]; S[q + 2] = O[i + 2]; }
    for (let t = 0; t < 5; t++) { for (let q = 0; q < H.length; q += 3) { const i = H[q] * 3, a = H[q + 1] * 3, b = H[q + 2] * 3; for (let c = 0; c < 3; c++) HB[q + c] = O[i + c] * .5 + (O[a + c] + O[b + c]) * .25; } for (let q = 0; q < H.length; q += 3) { const i = H[q] * 3; O[i] = HB[q]; O[i + 1] = HB[q + 1]; O[i + 2] = HB[q + 2]; } }
    const M = g.M ||= new Float32Array(n * 3); for (let q = 0; q < H.length; q += 3) { const i = H[q] * 3; for (let c = 0; c < 3; c++) M[i + c] = O[i + c] - S[q + c]; } for (const [i, m] of R) { const j = i * 3, k = .5 / m.length; for (const w of m) { O[j] += M[w * 3] * k; O[j + 1] += M[w * 3 + 1] * k; O[j + 2] += M[w * 3 + 2] * k; } }
    for (let i = 0, j = 0; i < n; i++, j += 3) { if (pin[i]) continue; const d = (O[j] - A[j]) * AN[j] + (O[j + 1] - A[j + 1]) * AN[j + 1] + (O[j + 2] - A[j + 2]) * AN[j + 2], v = lo[i] - d; if (v > 0) { O[j] += AN[j] * v; O[j + 1] += AN[j + 1] * v; O[j + 2] += AN[j + 2] * v; } }
  }
  // g의 점 i에서 h의 가장 가까운 점을 이웃을 타고 찾는다
  climb(g, h, q) { const X = h.O, O = g.O, i = g.id[q] * 3, x = O[i], y = O[i + 1], z = O[i + 2]; let k = g.at[q], m = (X[k * 3] - x) ** 2 + (X[k * 3 + 1] - y) ** 2 + (X[k * 3 + 2] - z) ** 2; for (let r = 0; r < 5; r++) { let b = -1; for (const w of h.nb[k]) { const d = (X[w * 3] - x) ** 2 + (X[w * 3 + 1] - y) ** 2 + (X[w * 3 + 2] - z) ** 2; if (d < m) { m = d; b = w; } } if (b < 0) break; k = b; } g.at[q] = k; return m; }
  under() {
    const g = this.G.s, h = this.G.j, O = g.O, X = h.O, V = h.c.VN; for (let q = 0; q < g.id.length; q++) {
      const m = this.climb(g, h, q), k = g.at[q], i = g.id[q] * 3, j = k * 3, nx = V[j], ny = V[j + 1], nz = V[j + 2], ox = O[i] - X[j], oy = O[i + 1] - X[j + 1], oz = O[i + 2] - X[j + 2], d = ox * nx + oy * ny + oz * nz, v = d + .008; if (v <= 0 || m - d * d > .0025) continue; let w = 1; if (h.hem[k]) { let bx = 0, by = 0, bz = 0, n = 0; for (const u of h.nb[k]) if (!h.hem[u]) { bx += X[j] - X[u * 3]; by += X[j + 1] - X[u * 3 + 1]; bz += X[j + 2] - X[u * 3 + 2]; n++; } if (n) w = 1 - ss(.008, .034, (ox * bx + oy * by + oz * bz) / (Math.hypot(bx, by, bz) || 1)); }
      const p = Math.min(v, .05) * w; O[i] -= nx * p; O[i + 1] -= ny * p; O[i + 2] -= nz * p;
    } return O;
  }
  // 상의 밑단이 아직 바지 안에 있으면 바깥으로
  over() {
    const g = this.G.j, h = this.G.s, O = g.O, X = h.O, V = h.c.VN; let c = 0; for (let q = 0; q < g.id.length; q++) { const m = this.climb(g, h, q), i = g.id[q] * 3, j = g.at[q] * 3, nx = V[j], ny = V[j + 1], nz = V[j + 2], d = (O[i] - X[j]) * nx + (O[i + 1] - X[j + 1]) * ny + (O[i + 2] - X[j + 2]) * nz, v = .006 - d; if (v <= .0005 || m - d * d > .0016 || v > .05) continue; O[i] += nx * v; O[i + 1] += ny * v; O[i + 2] += nz * v; c++; } return c;
  }
  // 천을 미는 것들: 팔 네 마디와 공
  arms(k) { const r = this.rig, o = []; if (k === 'j') for (const s of 'LR') { const A = r.arm[s], S = r.bp(A.u1), E = r.bp(A.f1), W = r.bp(A.w); o.push([[S[0] + (E[0] - S[0]) * .45, S[1] + (E[1] - S[1]) * .45, S[2] + (E[2] - S[2]) * .45], E, .050], [E, W, .041]); } const b = this.ball; if (b) { const p = r.bp(0); if ((b[0] - p[0]) ** 2 + (b[1] - p[1]) ** 2 + (b[2] - p[2]) ** 2 < 1) o.push([b, b, .124]); } return o; }
  // 자세에 맞는 잔주름 그림을 섞는다: 선 자세, 웅크림, 팔 뻗음, 한 다리 들기
  wrinkle(dt) {
    const r = this.rig, dir = (a, b) => { const p = r.bp(a), q = r.bp(b), x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, up = dir(0, r.ix.spine02), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], fl = ['L', 'R'].map(s => Math.acos(clamp(-dot(up, dir(r.legb[s].u1, r.legb[s].s1)), -1, 1))), ra = ['L', 'R'].map(s => { const A = r.arm[s]; return dot(up, dir(A.u1, A.f1)); });
    const c = ss(.30, 1.15, Math.min(...fl)), d = ss(.30, 1.10, Math.abs(fl[0] - fl[1])), a = ss(.05, .85, (ra[0] + ra[1]) / 2 + .25 * Math.max(...ra)), k = 1 - Math.exp(-dt * 14), w = this.w; w.c += (c - w.c) * k; w.d += (d - w.d) * k; w.r += (a - w.r) * k; const set = (v, x, y, z) => { const m = Math.max(1, x + y + z); v.set(Math.max(0, 1 - (x + y + z)), x / m, y / m, z / m); }; set(this.v.wr.j.value, w.c * (1 - w.r), w.r, w.d * (1 - w.r) * .8); set(this.v.wr.s.value, w.c * (1 - w.d * .6), w.r * .3 * (1 - w.c), w.d);
  }
}
const near2 = (x, i, k) => (x[i * 3] - x[k * 3]) ** 2 + (x[i * 3 + 1] - x[k * 3 + 1]) ** 2 + (x[i * 3 + 2] - x[k * 3 + 2]) ** 2;
const yOf = x => { const o = []; for (let i = 1; i < x.length; i += 3) o.push(x[i]); return o; };
