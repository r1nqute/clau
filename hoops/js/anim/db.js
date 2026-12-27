// 모션 데이터베이스: 자세 표본, 좌우 반전, 모션 매칭용 특징 벡터
import { qmul, qrot, qnorm, qnlerp, wrap, clamp, qyaw, qaxis, qinvmul } from '../core/math.js';
import { JPAR, J } from './skel.js';
export const MIR = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9, 18, 19, 20, 21, 14, 15, 16, 17];
// 다리 길이 = 1인 표준 비율 (tools/motion_scan.py의 OFF와 같다)
const hypot = Math.hypot;
const OFF = [[0, 0, 0], [0, .085, -.01], [0, .12, 0], [0, .13, 0], [0, .27, -.02], [0, .13, .02], [.02, .20, 0], [.185, .02, -.01], [.335, 0, 0], [.295, 0, 0], [-.02, .20, 0], [-.185, .02, -.01], [-.335, 0, 0], [-.295, 0, 0], [.095, 0, 0], [0, -.5, 0], [0, -.5, 0], [0, -.075, .155], [-.095, 0, 0], [0, -.5, 0], [0, -.5, 0], [0, -.075, .155]].flat();
export const TT = [6, 13, 22];                    // 미래 궤적을 보는 시점(프레임, 30fps): 0.2, 0.43, 0.73초
export const NF = 38, FT = 0, FD = 6, FF = 12, FV = 18, FH = 24, FA = 27, FB = 33, FP = 34, FS = 36, FR = 37;
export class MotionDB {
  constructor(pk) {
    const n = this.n = pk.meta.frames, a = pk.a; this.clips = pk.meta.clips; this.byName = {}; this.q = new Float32Array(n * 88); this.px = new Float32Array(n); this.pz = new Float32Array(n); this.py = new Float32Array(n); this.dx = new Float32Array(n); this.dz = new Float32Array(n); this.yaw = a.y; this.ct = a.c; this.clipOf = new Uint16Array(n);
    for (const [ci, c] of this.clips.entries()) {
      this.byName[c.n] = c; c.i = ci; c.e = c.s + c.c - 1; for (let f = c.s; f <= c.e; f++) this.clipOf[f] = ci;
      for (let ch = 0; ch < 88; ch++) { let v = 0, o = ch * n; for (let f = c.s; f <= c.e; f++) { v += a.q[o + f]; this.q[f * 88 + ch] = v; } }
    }
    for (let f = 0; f < n; f++) { for (let j = 0; j < 22; j++) qnorm(this.q, f * 88 + j * 4); this.px[f] = a.r[f] / 2000; this.pz[f] = a.r[n + f] / 2000; this.py[f] = a.r[2 * n + f] / 2000; this.dx[f] = a.r[3 * n + f] / 2000; this.dz[f] = a.r[4 * n + f] / 2000; }
    this.posture(); this.features();
  }
  // 농구 캡처는 골반을 세운 채 등만 45도까지 굽혀 구부정하다. 굽힘의 일부를 골반(엉덩이 접기)으로 옮기고 등을 편다. 다리·머리·팔의 전역 방향은 그대로 둔다
  posture() {
    const q = this.q, A = () => [0, 0, 0, 1], at = (b, j) => [q[b + j * 4], q[b + j * 4 + 1], q[b + j * 4 + 2], q[b + j * 4 + 3]], pit = r => 2 * Math.atan2(r[0], r[3]), x = A(), g = A(), t = A();
    for (const c of this.clips) if (/^(78|06)_/.test(c.n)) for (let f = c.s; f <= c.e; f++) {
      const b = f * 88, S = [1, 2, 3].map(j => at(b, j)), P = S.map(r => Math.max(0, pit(r))), sum = P[0] + P[1] + P[2], over = sum - .26; if (over <= 0) continue; const e = .70 * over * over / (over + .12), a = Math.min(e * .42, .24), h = at(b, 0), hn = A(); qaxis(x, 1, 0, 0, a); qmul(hn, h, x);
      let G0 = h.slice(), G1 = hn.slice(); const sn = S.map((r, i) => { const o = A(); qaxis(x, 1, 0, 0, -e * P[i] / sum); qmul(o, r, x); return o; }); for (let i = 0; i < 3; i++) { qmul(G0, G0, S[i]); qmul(G1, G1, sn[i]); }
      const set = (j, r) => { qnorm(r); q.set(r, b + j * 4); }, keep = (j, o, n) => { qmul(g, o, at(b, j)); qinvmul(t, n, g); set(j, t.slice()); }; for (const j of [14, 18]) keep(j, h, hn); keep(4, G0, G1); for (const j of [6, 10]) { const cl = at(b, j), o = A(), n = A(); qmul(o, G0, cl); qmul(n, G1, cl); keep(j + 1, o, n); } set(0, hn); sn.forEach((r, i) => set(i + 1, r));
    }
  }
  clip(n) { const c = this.byName[n]; if (!c) throw Error('클립 없음 ' + n); return c; }
  at(n, t) { const c = this.clip(n); return clamp(c.s + (t - (c.t0 || 0)) * 30, c.s, c.e); }     // 원본 시각(초) -> 프레임
  // 자세 표본: out.L(22x4, 엉덩이는 향한 방향 기준), out.y, out.dx, out.dz (모두 다리 길이 단위)
  sample(f, m, out) {
    const c = this.clips[this.clipOf[Math.floor(clamp(f, 0, this.n - 1))]], i = clamp(Math.floor(f), c.s, c.e), k = Math.min(i + 1, c.e), t = clamp(f - i, 0, 1), q = this.q, L = out.L, a = i * 88, b = k * 88;
    if (!m) for (let j = 0; j < 22; j++) qnlerp(L, q, q, t, j * 4, a + j * 4, b + j * 4);
    else for (let j = 0; j < 22; j++) { const s = MIR[j] * 4; qnlerp(L, q, q, t, j * 4, a + s, b + s); L[j * 4 + 1] = -L[j * 4 + 1]; L[j * 4 + 2] = -L[j * 4 + 2]; }
    out.y = this.py[i] + (this.py[k] - this.py[i]) * t; out.dx = (this.dx[i] + (this.dx[k] - this.dx[i]) * t); out.dz = this.dz[i] + (this.dz[k] - this.dz[i]) * t;
    const ya = this.yaw[i] + (this.yaw[k] - this.yaw[i]) * t, cs = Math.cos(ya), sn = Math.sin(ya), x = out.dx, z = out.dz; out.dx = x * cs - z * sn; out.dz = x * sn + z * cs; if (m) out.dx = -out.dx;     // 향한 방향 기준으로
    const g = this.ct[t < .5 ? i : k]; out.ct = m ? (g >> 2 & 3) | (g & 3) << 2 : g; return out;
  }
  // f0에서 f1까지의 뿌리 이동을 f0의 향한 방향 기준으로: [옆, 앞, 회전]
  rel(f0, f1, m, o) {
    const c = this.clips[this.clipOf[Math.floor(clamp(f0, 0, this.n - 1))]], g = (f, a) => { f = clamp(f, c.s, c.e); const i = Math.floor(f), k = Math.min(i + 1, c.e); return a[i] + (a[k] - a[i]) * (f - i); };
    const ya = g(f0, this.yaw), cs = Math.cos(ya), sn = Math.sin(ya); let x = g(f1, this.px) - g(f0, this.px), z = g(f1, this.pz) - g(f0, this.pz), d = g(f1, this.yaw) - ya;
    if (f1 > c.e) { const e = c.e, u = Math.max(c.s, e - 4), k = (f1 - c.e) / Math.max(1, e - u); x += (this.px[e] - this.px[u]) * k; z += (this.pz[e] - this.pz[u]) * k; d += (this.yaw[e] - this.yaw[u]) * k * .5; }   // 클립 끝 너머는 마지막 속도로 늘린다
    o[0] = x * cs - z * sn; o[1] = x * sn + z * cs; o[2] = d; if (m) { o[0] = -o[0]; o[2] = -o[2]; } return o;
  }
  fkGeneric(f, G, P) {                             // 특징 계산용 전방 운동학
    const q = this.q, b = f * 88, v = [0, 0, 0]; for (let i = 0; i < 22; i++) { const p = JPAR[i]; if (p < 0) { for (let k = 0; k < 4; k++) G[k] = q[b + k]; const ya = this.yaw[f], cs = Math.cos(ya), sn = Math.sin(ya), x = this.dx[f], z = this.dz[f]; P[0] = x * cs - z * sn; P[1] = this.py[f]; P[2] = x * sn + z * cs; } else { qmul(G, G, q, i * 4, p * 4, b + i * 4); qrot(v, G, OFF, 0, p * 4, i * 3); P[i * 3] = P[p * 3] + v[0]; P[i * 3 + 1] = P[p * 3 + 1] + v[1]; P[i * 3 + 2] = P[p * 3 + 2] + v[2]; } }
  }
  features() {
    const n = this.n, S = this.jp = new Float32Array(n * 15), G = new Float64Array(88), P = new Float64Array(66);
    for (let f = 0; f < n; f++) { this.fkGeneric(f, G, P); for (const [k, j] of [J.footL, J.footR, J.handL, J.handR, 0].entries()) for (let c = 0; c < 3; c++) S[f * 15 + k * 3 + c] = P[j * 3 + c]; }
    const F = this.F = new Float32Array(n * 2 * NF), r = [0, 0, 0], r2 = [0, 0, 0]; this.hand = new Int8Array(n); this.nextRel = new Float32Array(n).fill(1e3); this.nextCat = new Float32Array(n).fill(1e3); this.cross = new Uint8Array(n); this.inHand = new Uint8Array(n); this.ok = new Uint8Array(n); this.two = new Uint8Array(n); const HOLD = { '78_01': 1, '78_02': 1, '78_20': 1, '78_21': 1, '78_22': 1, '78_23': 1, '78_32': 1, '78_34': 1, '78_35': 1 };
    for (const c of this.clips) {
      for (let f = c.s; f <= c.e; f++) {
        const o = f * 2 * NF, lf = f - c.s; if (HOLD[c.n] && c.k === 'D' && lf < c.ev[0][2] - 6) this.two[f] = 1; for (let k = 0; k < 3; k++) { this.rel(f, f + TT[k], 0, r); F[o + FT + k * 2] = r[0]; F[o + FT + k * 2 + 1] = r[1]; F[o + FD + k * 2] = Math.sin(r[2]); F[o + FD + k * 2 + 1] = Math.cos(r[2]); }
        const a = Math.max(c.s, f - 1), b = Math.min(c.e, f + 1), dt = Math.max(1, b - a) / 30; this.rel(a, b, 0, r2); const vx = r2[0] / dt, vz = r2[1] / dt;
        for (let k = 0; k < 6; k++) { F[o + FF + k] = S[f * 15 + k]; F[o + FV + k] = (S[b * 15 + k] - S[a * 15 + k]) / dt + (k % 3 === 0 ? vx : k % 3 === 2 ? vz : 0); F[o + FA + k] = S[f * 15 + 6 + k]; }
        F[o + FH] = vx; F[o + FH + 1] = (this.py[b] - this.py[a]) / dt; F[o + FH + 2] = vz; F[o + FB] = this.py[f]; F[o + FS] = 0; F[o + FR] = r2[2] / dt * .1;
        // 드리블 위상
        const E = c.ev; if (E && E.length) {
          let k = 0; while (k < E.length && lf >= E[k][2]) k++;         // k: 앞으로 놓을 접촉
          if (k < E.length) { const e = E[k], pr = E[k - 1]; this.hand[f] = e[0] ? 1 : -1; this.nextRel[f] = e[2] - lf; let ph; if (lf >= e[1]) { this.inHand[f] = 1; ph = .5 * (lf - e[1]) / Math.max(1, e[2] - e[1]); if (e[2] - lf < 9) ph = Math.max(ph, .5 - .5 * (e[2] - lf) / 14); this.nextCat[f] = E[k + 1] ? E[k + 1][1] - lf : 1e3; } else { ph = .5 + .5 * (lf - (pr ? pr[2] : 0)) / Math.max(1, e[1] - (pr ? pr[2] : 0)); this.nextCat[f] = e[1] - lf; } F[o + FP] = Math.cos(ph * 6.2832); F[o + FP + 1] = Math.sin(ph * 6.2832); if (E[k + 1] && E[k + 1][0] !== e[0]) this.cross[f] = 1; this.ok[f] = E[k + 1] ? 2 : (e[2] - lf > 5 ? 1 : 0); }
        } else this.ok[f] = 1;
        // 반전본
        const w = o + NF; for (let k = 0; k < NF; k++) F[w + k] = F[o + k]; for (let k = 0; k < 3; k++) { F[w + FT + k * 2] *= -1; F[w + FD + k * 2] *= -1; } for (const g of [FF, FV, FA]) for (let c2 = 0; c2 < 3; c2++) { const s = c2 === 0 ? -1 : 1; F[w + g + c2] = F[o + g + 3 + c2] * s; F[w + g + 3 + c2] = F[o + g + c2] * s; } F[w + FH] *= -1; F[w + FR] *= -1;
      }
    }
    // 집합: D 드리블 이동, N 공 없는 이동
    // 뒤에 이어질 길이가 짧은 프레임으로는 옮겨 가지 않는다(끝에서 제자리를 맴도는 것을 막는다)
    const run = (ok, f, e) => { let g = f; while (g <= e - 3 && ok[g]) g++; return g - f; };
    this.sets = {}; for (const k of 'DN') { const l = []; for (const c of this.clips) if (c.k === k) for (let f = c.s; f <= c.e - 5; f++) if (this.ok[f] && run(this.ok, f, c.e) >= 9) l.push(f); this.sets[k] = Int32Array.from(l); }
    // G: 낮은 자세의 수비 스텝, S: 그 가운데 거의 멈춘 자세(제자리 수비)
    this.guard = new Uint8Array(n); const gl = [], gs = []; for (const c of this.clips) if (/^78_(24|25|26|27|28|29|30)$/.test(c.n)) { for (let f = c.s; f <= c.e - 5; f++) if (this.py[f] <= .925) this.guard[f] = 1; for (let f = c.s; f <= c.e - 5; f++) { const o = f * 2 * NF, y = this.py[f]; if (!this.guard[f] || run(this.guard, f, c.e) < 7) continue; gl.push(f); if (hypot(F[o + FH], F[o + FH + 2]) < .6 && y < .84 && y > .68 && Math.abs(F[o + FA] - F[o + FA + 3]) > .62 && F[o + FA + 1] > .52 && F[o + FA + 4] > .52) gs.push(f); } } this.sets.G = Int32Array.from(gl); this.sets.S = Int32Array.from(gs);
    // 특징별 크기를 맞춘다
    const sd = this.sd = new Float32Array(NF), all = [...this.sets.D, ...this.sets.N], mean = new Float64Array(NF), s2 = new Float64Array(NF); for (const f of all) for (let k = 0; k < NF; k++) { const v = F[f * 2 * NF + k]; mean[k] += v; s2[k] += v * v; } for (let k = 0; k < NF; k++) sd[k] = Math.sqrt(Math.max(1e-6, s2[k] / all.length - (mean[k] / all.length) ** 2));
    const g = (a, m) => { let s = 0; for (let k = a; k < a + m; k++) s += sd[k]; for (let k = a; k < a + m; k++) sd[k] = s / m; }; g(FT, 2); g(FT + 2, 2); g(FT + 4, 2); g(FD, 6); g(FF, 6); g(FV, 6); g(FH, 3); g(FA, 6); g(FP, 2); sd[FS] = 1; sd[FR] = Math.max(.05, sd[FR]);
  }
  // 가장 가까운 프레임 찾기. q: 특징(정규화 전), w: 가중치, pen(f,m): 추가 비용
  search(set, q, w, pen, best = 1e9) {
    const F = this.F, ls = this.sets[set], k2 = new Float32Array(NF); for (let k = 0; k < NF; k++) k2[k] = (w[k] / this.sd[k]) ** 2; let bf = -1, bm = 0;
    for (let i = 0; i < ls.length; i++) { const f = ls[i]; for (let m = 0; m < 2; m++) { let c = pen(f, m); if (c >= best) continue; const o = (f * 2 + m) * NF; let d = q[0] - F[o]; c += d * d * k2[0]; for (let k = 1; k < 12; k++) { d = q[k] - F[o + k]; c += d * d * k2[k]; } if (c >= best) continue; for (let k = 12; k < NF; k++) { d = q[k] - F[o + k]; c += d * d * k2[k]; } if (c < best) { best = c; bf = f; bm = m; } } }
    return { f: bf, m: bm, c: best };
  }
  cost(f, m, q, w) { const o = (Math.round(f) * 2 + (m ? 1 : 0)) * NF; let c = 0; for (let k = 0; k < NF; k++) { const d = (q[k] - this.F[o + k]) * w[k] / this.sd[k]; c += d * d; } return c; }
}
