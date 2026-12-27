// 유니폼 천: 위치 기반 동역학. 몸 표면(뼈로 움직이는 점)을 뚫지 않고, 팔·공에 밀리며, 달리면 바람을 탄다
import { clamp } from '../core/math.js';
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function skinPts(S, x, si, sw, nn, n, X, N) {
  for (let i = 0; i < n; i++) { let a = 0, b = 0, d = 0, e = 0, f = 0, g = 0, h = 0, l = 0, m = 0, t0 = 0, t1 = 0, t2 = 0; for (let q = 0; q < 4; q++) { const w = sw[i * 4 + q] / 255; if (!w) continue; const o = si[i * 4 + q] * 12; a += w * S[o]; b += w * S[o + 1]; d += w * S[o + 2]; t0 += w * S[o + 3]; e += w * S[o + 4]; f += w * S[o + 5]; g += w * S[o + 6]; t1 += w * S[o + 7]; h += w * S[o + 8]; l += w * S[o + 9]; m += w * S[o + 10]; t2 += w * S[o + 11]; }
    const j = i * 3, px = x[j], py = x[j + 1], pz = x[j + 2], u = nn[i * 4] / 127, v = nn[i * 4 + 1] / 127, r = nn[i * 4 + 2] / 127; X[j] = a * px + b * py + d * pz + t0; X[j + 1] = e * px + f * py + g * pz + t1; X[j + 2] = h * px + l * py + m * pz + t2; const nx = a * u + b * v + d * r, ny = e * u + f * v + g * r, nz = h * u + l * v + m * r, L = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); N[j] = nx * L; N[j + 1] = ny * L; N[j + 2] = nz * L; }
}
export class Cloth {
  constructor(v, q = 'high') {
    this.v = v; this.cm = v.cm; this.rig = v.rig; const pk = v.cm.pk, a = pk.a; this.it = q === 'low' ? 3 : q === 'mid' ? 4 : 5; this.h = q === 'low' ? 1 / 60 : 1 / 120; this.wind = [0, 0, 0]; this.G = {}; const hemJ = Math.min(...yOf(v.cm.cloth.j.x0)), top = Math.max(...yOf(v.cm.cloth.s.x0));
    for (const k of 'js') {
      const c = v.cm.cloth[k], p = 'c' + k, n = c.n, e = a[p + '.e'], q4 = a[p + '.q'], x0 = c.x0, nb = q4.length / 4, bp = new Uint16Array(nb * 2), bl = new Float32Array(nb); for (let i = 0; i < nb; i++) { const u = q4[i * 4 + 2], w = q4[i * 4 + 3]; bp[i * 2] = u; bp[i * 2 + 1] = w; bl[i] = Math.hypot(x0[u * 3] - x0[w * 3], x0[u * 3 + 1] - x0[w * 3 + 1], x0[u * 3 + 2] - x0[w * 3 + 2]) * 1.01; }
      const back = a[p + '.back'], pin = a[p + '.pin'], lo = new Float32Array(n), hi = new Float32Array(n), tm = Float32Array.from(a[p + '.tm']); for (let i = 0; i < n; i++) { const y = x0[i * 3 + 1]; lo[i] = Math.min(back[i], .0035); hi[i] = 9; if (k === 'j' && y < top) lo[i] = Math.min(Math.max(back[i], .006), .017); if (k === 's' && y > hemJ + .035) { const u = ss(hemJ + .035, hemJ + .11, y); hi[i] = Math.max(.012, back[i] * .6) * (1 - u) + .001 * u; lo[i] *= 1 - u; tm[i] = Math.min(tm[i], .05); } }
      this.G[k] = { c, n, e, L: a[p + '.L'], ne: e.length / 2, bp, bl, nb, tm, lo, hi, pin, ap: pk.f32(p + '.ap'), an: a[p + '.an'], ai: a[p + '.ai'], aw: a[p + '.aw'], X: new Float32Array(n * 3), P: new Float32Array(n * 3), A: new Float32Array(n * 3), AN: new Float32Array(n * 3), A0: new Float32Array(n * 3), T0: new Float32Array(n * 3), fq: null, fp: [0, 0, 0], k };
    }
    this.ok = false; this.w = { c: 0, r: 0, d: 0, cs: 0 };
  }
  reset() { this.ok = false; }
  targets(g) { const S = this.rig.skin; this.cm.clothTargets(g.k); skinPts(S, g.ap, g.ai, g.aw, g.an, g.n, g.A, g.AN); }
  frame(k) { const r = this.rig, i = k === 'j' ? r.ix.spine02 : 0; return [r.bp(i), r.bq(i)]; }
  step(dt) {
    if (dt <= 0) return; if (!this.ok) { for (const k of 'js') { const g = this.G[k]; this.targets(g); g.X.set(g.c.X); g.P.set(g.c.X); g.A0.set(g.A); g.T0.set(g.c.X); const [p, q] = this.frame(k); g.fp = p; g.fq = q; } this.ok = true; for (let i = 0; i < 24; i++) for (const k of 'js') this.sim(this.G[k], 1 / 60, 1, true); }
    dt = Math.min(dt, .05); const sub = clamp(Math.round(dt / this.h), 1, 5); for (const k of 'js') { const g = this.G[k]; this.targets(g); this.carry(g); this.sim(g, dt, sub, false); g.A0.set(g.A); g.T0.set(g.c.X); this.cm.clothWrite(k, g.X); } this.wrinkle(dt);
  }
  // 몸 전체의 움직임 일부는 천에 그대로 전한다(나머지가 관성으로 남아 펄럭인다)
  carry(g) {
    const [p, q] = this.frame(g.k), p0 = g.fp, q0 = g.fq, ax = q0[0], ay = q0[1], az = q0[2], aw = -q0[3], bx = q[0], by = q[1], bz = q[2], bw = q[3]; let x = bw * ax + bx * aw + by * az - bz * ay, y = bw * ay - bx * az + by * aw + bz * ax, z = bw * az + bx * ay - by * ax + bz * aw, w = bw * aw - bx * ax - by * ay - bz * az; const jump = Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]); g.fp = p; g.fq = q; if (jump > 1.2) { g.X.set(g.c.X); g.P.set(g.c.X); return; }
    const h = .80, v = .42, X = g.X, P = g.P; for (const A of [X, P]) for (let i = 0; i < A.length; i += 3) { const u = A[i] - p0[0], r = A[i + 1] - p0[1], s = A[i + 2] - p0[2], tx = 2 * (y * s - z * r), ty = 2 * (z * u - x * s), tz = 2 * (x * r - y * u); A[i] += (u + w * tx + y * tz - z * ty + p[0] - A[i]) * h; A[i + 1] += (r + w * ty + z * tx - x * tz + p[1] - A[i + 1]) * v; A[i + 2] += (s + w * tz + x * ty - y * tx + p[2] - A[i + 2]) * h; }
  }
  sim(g, dt, sub, rest) {
    const { n, X, P, e, L, ne, bp, bl, nb, tm, lo, hi, pin, A, AN, A0, T0, c } = g, T = c.X, VN = c.VN, h = dt / sub, gy = -9.8 * h * h, it = this.it, W = this.wind, cap = rest ? [] : this.arms(g.k), damp = Math.exp(-h * (rest ? 14 : 2.2)), drag = Math.min(.5, h * 9);
    for (let s = 1; s <= sub; s++) {
      const f = rest ? 1 : s / sub, iv = 1 / h;
      for (let i = 0, j = 0; i < n; i++, j += 3) { let vx = (X[j] - P[j]) * damp, vy = (X[j + 1] - P[j + 1]) * damp, vz = (X[j + 2] - P[j + 2]) * damp; const nx = VN[j], ny = VN[j + 1], nz = VN[j + 2], r = ((vx - W[0] * h) * nx + (vy - W[1] * h) * ny + (vz - W[2] * h) * nz) * drag; vx -= r * nx; vy -= r * ny; vz -= r * nz; const m = Math.sqrt(vx * vx + vy * vy + vz * vz) * iv, q = m > 9 ? 9 / m : 1; P[j] = X[j]; P[j + 1] = X[j + 1]; P[j + 2] = X[j + 2]; X[j] += vx * q; X[j + 1] += vy * q + gy; X[j + 2] += vz * q; }
      for (let k = 0; k < it; k++) {
        for (let i = 0; i < ne; i++) { const a = e[i * 2] * 3, b = e[i * 2 + 1] * 3, x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, l = L[i], u = (d - l) / d * (d > l ? .5 : .32), px = x * u, py = y * u, pz = z * u; X[a] += px; X[a + 1] += py; X[a + 2] += pz; X[b] -= px; X[b + 1] -= py; X[b + 2] -= pz; }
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
  // 천을 미는 것들: 팔 네 마디와 공
  arms(k) { const r = this.rig, o = []; if (k === 'j') for (const s of 'LR') { const A = r.arm[s], S = r.bp(A.u1), E = r.bp(A.f1), W = r.bp(A.w); o.push([[S[0] + (E[0] - S[0]) * .45, S[1] + (E[1] - S[1]) * .45, S[2] + (E[2] - S[2]) * .45], E, .050], [E, W, .041]); } const b = this.ball; if (b) { const p = r.bp(0); if ((b[0] - p[0]) ** 2 + (b[1] - p[1]) ** 2 + (b[2] - p[2]) ** 2 < 1) o.push([b, b, .124]); } return o; }
  // 자세에 맞는 잔주름 그림을 섞는다: 선 자세, 웅크림, 팔 뻗음, 한 다리 들기
  wrinkle(dt) {
    const r = this.rig, dir = (a, b) => { const p = r.bp(a), q = r.bp(b), x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, up = dir(0, r.ix.spine02), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], fl = ['L', 'R'].map(s => Math.acos(clamp(-dot(up, dir(r.legb[s].u1, r.legb[s].s1)), -1, 1))), ra = ['L', 'R'].map(s => { const A = r.arm[s]; return dot(up, dir(A.u1, A.f1)); });
    const c = ss(.30, 1.15, Math.min(...fl)), d = ss(.30, 1.10, Math.abs(fl[0] - fl[1])), a = ss(.05, .85, (ra[0] + ra[1]) / 2 + .25 * Math.max(...ra)), k = 1 - Math.exp(-dt * 14), w = this.w; w.c += (c - w.c) * k; w.d += (d - w.d) * k; w.r += (a - w.r) * k; const set = (v, x, y, z) => { const m = Math.max(1, x + y + z); v.set(Math.max(0, 1 - (x + y + z)), x / m, y / m, z / m); }; set(this.v.wr.j.value, w.c * (1 - w.r), w.r, w.d * (1 - w.r) * .8); set(this.v.wr.s.value, w.c * (1 - w.d * .6), w.r * .3 * (1 - w.c), w.d);
  }
}
const yOf = x => { const o = []; for (let i = 1; i < x.length; i += 3) o.push(x[i]); return o; };
