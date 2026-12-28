// 입자. 문장의 획에서 태어나 속성마다 다른 길로 날아가고, 부딪히면 흩어진다.
import { NOISE } from './core.js';
import { EL_HEX } from '../data.js';

const PAPER = [0.933, 0.906, 0.851];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// 종이 위에서 그 빛깔로 보이려면 빛을 얼마나 흡수해야 하는가
export const absorb = (h) => hex(h).map((c, i) => Math.max(0, -Math.log(Math.max(0.02, c) / PAPER[i])));
export const INK = [2.5, 2.6, 2.7];
export const PIG = Object.fromEntries(Object.entries({ ...EL_HEX, light: '#f2bd26' }).map(([k, v]) => [k, absorb(v)])); // 빛은 겹쳐도 금빛이 남게 맑은 노랑으로
// 속성마다 곁들이는 두 번째 빛깔
const PIG2 = { fire: absorb('#f0922b'), water: absorb('#6fa3cf'), wind: absorb('#8cc9b2'), earth: absorb('#6e4a22'), light: absorb('#f7dc82'), sound: absorb('#c56ba8') };

const VS = `
in vec2 aP; in vec4 aA, aB, aC; uniform vec2 uSize; uniform float uPxr;
out vec2 q; flat out vec4 B; flat out vec4 C;
void main(){ q = aP * 2. - 1.; B = aB; C = aC; float c = cos(aB.x), s = sin(aB.x); vec2 e = q * aA.zw; vec2 p = (aA.xy + vec2(c * e.x - s * e.y, s * e.x + c * e.y)) / uSize; gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.); }`;
const FS = `
in vec2 q; flat in vec4 B; flat in vec4 C; out vec4 o; uniform sampler2D uGlyph; ${NOISE}
void main(){ float a = 0., d = length(q), sh = B.y, sd = B.w;
  if (sh < .5) { float n = n4(q * .11 + sd).b; a = 1. - smoothstep(.60 - n * .34, .92 - n * .30, d); a *= .72 + .5 * n4(q * .06 + sd * 1.7).a; }                 // 먹점
  else if (sh < 1.5) { float n = n4(vec2(q.y * .34 + sd, q.x * .03 + sd * .7)).a; float e = 1. - smoothstep(.55, 1., abs(q.y)); a = e * smoothstep(1., .35, abs(q.x)) * smoothstep(.28, .58, n + .30 * (1. - abs(q.x))); }  // 마른 붓 결
  else if (sh < 2.5) { float g = atan(q.y, q.x) * .159, w = C.a; float n = n4(vec2(g * 1. + sd, d * 2.6 / (w * 9.) + sd)).a, m = n4(vec2(g * 2. + sd, sd)).b; a = smoothstep(w, w * .25, abs(d - .88)) * smoothstep(.30, .62, n * .75 + m * .5); }               // 고리
  else if (sh < 3.5) { float w = (1. - q.x * q.x) * .62; a = smoothstep(.12, -.05, abs(q.y) - w) * (.75 + .4 * n4(q * .08 + sd).b); }                              // 잎, 불티
  else { vec2 c = vec2(mod(sh - 4., 8.), floor((sh - 4.) / 8.)); a = texture(uGlyph, (c + clamp(q * .5 + .5, .02, .98)) / 8.).r; }                                    // 글자
  a *= B.z; if (a < .004) discard; o = vec4(C.rgb * a, a); }`;

const F = ['x', 'y', 'vx', 'vy', 'life', 'ttl', 'size', 'ang', 'spin', 'shape', 'str', 'r', 'g', 'b', 'al', 'drag', 'grav', 'seed', 'sx', 'sy', 'ox', 'oy', 'delay', 'r1', 'r2', 'grow', 'sway'];
const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const R = Math.random;

export class Parts {
  constructor(core, max) {
    this.c = core;
    this.pr = core.program(VS, FS, ['aP', 'aA', 'aB', 'aC']);
    this.setMax(max);
    this.flights = [];
  }
  setMax(max) {
    const gl = this.c.gl, old = this.n || 0;
    this.max = max;
    for (const f of F) { const a = new Float32Array(max); if (this[f]) a.set(this[f].subarray(0, Math.min(old, max))); this[f] = a; }
    const fl = new Array(max).fill(null); if (this.fl) for (let i = 0; i < Math.min(old, max); i++) fl[i] = this.fl[i];
    this.fl = fl;
    this.n = Math.min(old, max);
    this.data = new Float32Array(max * 12);
    if (this.buf) { gl.deleteBuffer(this.buf); gl.deleteVertexArray(this.vao); }
    this.vao = gl.createVertexArray(); this.buf = gl.createBuffer();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.c.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (const i of [1, 2, 3]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
  }
  add(o) {
    if (this.n >= this.max) return -1;
    const i = this.n++;
    this.x[i] = o.x; this.y[i] = o.y; this.vx[i] = o.vx || 0; this.vy[i] = o.vy || 0;
    this.life[i] = 0; this.ttl[i] = o.ttl || 1; this.size[i] = o.size || 3; this.ang[i] = o.ang || 0; this.spin[i] = o.spin || 0;
    this.shape[i] = o.shape || 0; this.str[i] = o.str || 0; const c = o.col || INK; this.r[i] = c[0]; this.g[i] = c[1]; this.b[i] = c[2];
    this.al[i] = o.al === undefined ? 1 : o.al; this.drag[i] = o.drag || 0; this.grav[i] = o.grav || 0; this.seed[i] = R(); this.grow[i] = o.grow || 0; this.sway[i] = o.sway || 0;
    this.sx[i] = o.x; this.sy[i] = o.y; this.ox[i] = o.ox || 0; this.oy[i] = o.oy || 0; this.delay[i] = o.delay || 0; this.r1[i] = R(); this.r2[i] = R();
    this.fl[i] = o.flight || null;
    return i;
  }
  kill(i) {
    const j = --this.n;
    if (i !== j) { for (const f of F) this[f][i] = this[f][j]; this.fl[i] = this.fl[j]; }
    this.fl[j] = null;
  }
  // 문장의 점들이 속성의 길을 따라 목표로 날아간다. 닿는 순간 done을 부른다
  flight(pts, { el, tx, ty, spread = 60, dur = 0.95, cx, cy, size = 3.2, self = false, ghost = false, hit, max = 1e9 }) {
    const f = { el, tx, ty, cx, cy, dur, t: 0, self, hit, done: false, pig: PIG[el], pig2: PIG2[el], ghost };
    const step = Math.max(1, pts.length / Math.min(max, this.max - this.n - 200));
    for (let k = 0; k < pts.length; k += step) {
      const p = pts[k | 0];
      const a = R() * TAU, d = Math.sqrt(R()) * spread;
      this.add({ x: p[0], y: p[1], size: size * (0.6 + R() * 0.9), flight: f, ox: Math.cos(a) * d, oy: Math.sin(a) * d, ttl: 99, delay: R() * 0.32 + (p[2] || 0) * 0.25, col: ghost ? INK : INK });
    }
    this.flights.push(f);
    return f;
  }
  path(i, f, t, out) {
    const sx = this.sx[i], sy = this.sy[i], tx = f.tx + this.ox[i], ty = f.ty + this.oy[i], r1 = this.r1[i], r2 = this.r2[i];
    const q = (cx, cy, u) => { const v = 1 - u; out[0] = v * v * sx + 2 * v * u * cx + u * u * tx; out[1] = v * v * sy + 2 * v * u * cy + u * u * ty; };
    const mx = (sx + tx) / 2, my = (sy + ty) / 2;
    if (f.self) { // 나에게 오는 주문: 가라앉으며 감긴다
      const u = ease(t), a = r1 * TAU + t * 5 * (f.el === 'wind' ? 1.6 : 1), rr = (1 - t) * 60 * r2;
      q(mx + (r1 - 0.5) * 120, my + (f.el === 'fire' || f.el === 'light' ? -90 : 60), u);
      out[0] += Math.cos(a) * rr; out[1] += Math.sin(a) * rr * 0.5;
      return;
    }
    switch (f.el) {
      case 'fire': { const u = t * t * (1.8 - 0.8 * t); q(mx + (r1 - 0.5) * 90, Math.min(sy, ty) - 60 - r2 * 130, u); const w = Math.sin(t * 22 + r1 * 40) * 9 * (1 - t * 0.6); out[0] += w; out[1] += Math.cos(t * 17 + r2 * 40) * 5 - Math.sin(Math.min(1, t * 3) * Math.PI) * 16 * r2; break; }
      case 'water': { const u = ease(t); q(mx, Math.max(sy, ty) + 60 + r2 * 90, u); out[1] += Math.sin(t * 9 + sx * 0.012) * 20 * Math.sin(t * Math.PI); break; }
      case 'wind': { const u = ease(Math.min(1, t * 1.04)), a = (t * 2.6 + r2) * TAU, rr = Math.sin(t * Math.PI) * (36 + 76 * r1); out[0] = sx + (tx - sx) * u + Math.cos(a) * rr; out[1] = sy + (ty - sy) * u + Math.sin(a) * rr * 0.62; break; }
      case 'earth': { const h = Math.min(sy, ty) - 190 - r1 * 130; if (t < 0.45) { const u = 1 - (1 - t / 0.45) ** 2.2; out[0] = sx + (tx - sx) * u * 0.8; out[1] = sy + (h - sy) * u; } else { const u = (t - 0.45) / 0.55, g = u ** 2.6; out[0] = sx + (tx - sx) * (0.8 + 0.2 * u); out[1] = h + (ty - h) * g; } break; }
      case 'light': { const gx = f.cx, gy = Math.min(f.cy, f.ty) - 110; if (t < 0.55) { const u = ease(t / 0.55), a = r1 * TAU + u * 3, rr = 15 * r2 * u; out[0] = sx + (gx - sx) * u + Math.cos(a) * rr; out[1] = sy + (gy - sy) * u + Math.sin(a) * rr; } else { const u = ((t - 0.55) / 0.45) ** 2; out[0] = gx + (tx - gx) * u; out[1] = gy + (ty - gy) * u; } break; }
      default: { const k = Math.floor(r1 * 4), a = r2 * TAU, u = ease(t), gx = f.cx + (f.tx - f.cx) * u, gy = f.cy + (f.ty - f.cy) * u, rr = (34 + k * 34) * (0.55 + 0.45 * Math.sin(t * 15 - k * 1.1)), m = Math.min(1, t * 3.2) * (1 - Math.max(0, t - 0.85) / 0.15 * 0.6); const rx = gx + Math.cos(a) * rr, ry = gy + Math.sin(a) * rr * 0.86; out[0] = sx + (rx - sx) * m; out[1] = sy + (ry - sy) * m; }
    }
  }
  step(dt, fluid) {
    const P = [0, 0];
    for (const f of this.flights) f.t += dt;
    let sp = 0;
    for (let i = this.n - 1; i >= 0; i--) {
      this.life[i] += dt;
      const f = this.fl[i];
      if (f && f.rise) { // 나선을 그리며 탑으로 오르는 글자
        const u = this.life[i] / this.ttl[i]; if (u >= 1) { this.kill(i); continue; }
        const e = u * u * (3 - 2 * u), a = this.ox[i] + u * 11, rr = lerp(f.r0 * this.oy[i], f.r1, Math.pow(e, 0.62)), back = Math.sin(a);
        this.x[i] = f.cx + Math.cos(a) * rr; this.y[i] = f.y0 + (f.y1 - f.y0) * e + back * rr * 0.16; this.ang[i] = Math.sin(a * 1.3) * 0.5;
        this.al[i] = Math.min(1, u * 8) * Math.min(1, (1 - u) * 9) * (0.42 + 0.34 * (back + 1) / 2); this.grow[i] = 0; continue;
      }
      if (f) {
        const t = (f.t - this.delay[i]) / f.dur;
        if (t <= 0) continue;
        if (t >= 1) { this.kill(i); continue; }
        const ox = this.x[i], oy = this.y[i];
        this.path(i, f, t, P);
        this.x[i] = P[0]; this.y[i] = P[1];
        const vx = (P[0] - ox) / Math.max(dt, 1e-3), vy = (P[1] - oy) / Math.max(dt, 1e-3);
        this.vx[i] = vx; this.vy[i] = vy;
        const v = Math.hypot(vx, vy);
        // 먹이 안료로 물들어 간다
        const m = f.ghost ? Math.min(0.5, t) : Math.min(1, t * 2.4), c = this.r2[i] < 0.34 ? f.pig2 : f.pig;
        const k = 1.25;
        this.r[i] = INK[0] * (1 - m) + c[0] * k * m; this.g[i] = INK[1] * (1 - m) + c[1] * k * m; this.b[i] = INK[2] * (1 - m) + c[2] * k * m;
        this.ang[i] = Math.atan2(vy, vx); this.str[i] = Math.min(5, v / 210);
        this.shape[i] = f.el === 'earth' ? 0 : v > 260 ? 1 : 0;
        this.al[i] = t > 0.94 ? (1 - t) / 0.06 : 1;
        if (fluid && sp < 5 && R() < 0.012) { sp++; fluid.splat(P[0], P[1], 16 + R() * 16, { vx: vx * 0.35, vy: vy * 0.35, dye: c.map((z) => z * 0.34) }); }
        continue;
      }
      if (this.delay[i] > 0) { this.delay[i] -= dt; this.life[i] = 0; continue; }
      if (this.life[i] >= this.ttl[i]) { this.kill(i); continue; }
      const dr = Math.exp(-this.drag[i] * dt);
      this.vx[i] *= dr; this.vy[i] = this.vy[i] * dr + this.grav[i] * dt;
      if (this.sway[i]) this.vx[i] += Math.sin(this.life[i] * 3 + this.r1[i] * 40) * this.sway[i] * dt;
      this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt;
      this.size[i] += this.grow[i] * dt;
      if (this.spin[i]) this.ang[i] += this.spin[i] * dt;
      else if (this.str[i] > 0) this.ang[i] = Math.atan2(this.vy[i], this.vx[i]);
    }
    for (let k = this.flights.length - 1; k >= 0; k--) {
      const f = this.flights[k];
      if (!f.done && f.t > f.dur + 0.10) { f.done = true; if (f.hit) f.hit(); }
      if (f.t > f.dur + 0.8) this.flights.splice(k, 1);
    }
  }
  // 부딪혀 흩어지는 모습. n은 화질에 맞춰 줄어든다
  burst(el, x, y, p = 1, q = 1) {
    const c = PIG[el] || INK, c2 = PIG2[el] || INK, N = (n) => Math.round(n * q * (0.6 + 0.4 * p));
    const mix = () => (R() < 0.4 ? c2 : c).map((v) => v * (0.7 + R() * 0.7));
    const add = (o) => this.add(o);
    if (el === 'fire') {
      for (let i = 0; i < N(150); i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.4, v = 90 + R() * 420 * p; add({ x: x + (R() - 0.5) * 70, y: y + (R() - 0.3) * 60, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.4, grav: -170, ttl: 0.5 + R() * 0.9, size: 3 + R() * 9 * p, grow: -5, shape: 3, str: 1.1, col: mix(), sway: 260 }); }
      for (let i = 0; i < N(46); i++) add({ x: x + (R() - 0.5) * 120, y: y + R() * 50, vx: (R() - 0.5) * 60, vy: -60 - R() * 150, drag: 0.7, grav: -40, ttl: 1 + R() * 1.3, size: 1.3 + R() * 2.4, col: c.map((v) => v * 1.4), sway: 200 });
    } else if (el === 'water') {
      for (let i = 0; i < N(150); i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.9, v = 120 + R() * 430 * p; add({ x: x + (R() - 0.5) * 60, y: y + (R() - 0.5) * 50, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.9, grav: 860, ttl: 0.6 + R() * 0.7, size: 2 + R() * 6 * p, shape: 0, str: 0.7, col: mix() }); }
      for (let i = 0; i < 4; i++) add({ x, y: y + 40, size: 26 + i * 8, grow: 250 + i * 70, ttl: 0.55 + i * 0.12, shape: 2, col: c, al: 0.8, delay: i * 0.07 });
    } else if (el === 'wind') {
      for (let i = 0; i < N(130); i++) { const a = R() * TAU, r = 20 + R() * 110, v = 260 + R() * 420 * p; add({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.7, vx: -Math.sin(a) * v, vy: Math.cos(a) * v * 0.6, drag: 1.9, ttl: 0.35 + R() * 0.6, size: 3 + R() * 5, shape: 1, str: 4 + R() * 6, col: mix() }); }
      for (let i = 0; i < N(20); i++) { const a = R() * TAU; add({ x, y, vx: Math.cos(a) * (200 + R() * 260), vy: Math.sin(a) * 200, drag: 1.4, ttl: 1 + R(), size: 4 + R() * 4, shape: 3, spin: 6, col: mix(), sway: 500 }); }
    } else if (el === 'earth') {
      for (let i = 0; i < N(90); i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.6, v = 90 + R() * 380 * p; add({ x: x + (R() - 0.5) * 140, y: y + 50 + (R() - 0.5) * 50, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.7, grav: 1050, ttl: 0.6 + R() * 0.7, size: 3 + R() * 11 * p, spin: (R() - 0.5) * 14, shape: 0, col: mix() }); }
      for (let i = 0; i < N(30); i++) add({ x: x + (R() - 0.5) * 220, y: y + 80 + R() * 20, vx: (R() - 0.5) * 200, vy: -30 - R() * 40, drag: 2, ttl: 0.7 + R() * 0.8, size: 14 + R() * 22, grow: 26, al: 0.22, col: c2 });
    } else if (el === 'light') {
      for (let i = 0; i < N(26); i++) { const a = (i / N(26)) * TAU + R() * 0.12, v = 500 + R() * 500 * p; add({ x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4.2, ttl: 0.45 + R() * 0.35, size: 3 + R() * 5 * p, shape: 1, str: 11 + R() * 9, col: mix() }); }
      for (let i = 0; i < N(90); i++) { const a = R() * TAU, v = 40 + R() * 240; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.6, grav: -20, ttl: 0.8 + R() * 1.2, size: 1.4 + R() * 3, col: c2.map((z) => z * 1.3) }); }
    } else if (el === 'sound') {
      for (let i = 0; i < 6; i++) add({ x, y, size: 16, grow: 260 + 90 * i * p, ttl: 0.6 + 0.10 * i, shape: 2, col: i % 2 ? c2 : c, al: 1, delay: i * 0.075 });
      for (let i = 0; i < N(80); i++) { const a = R() * TAU, v = 160 + (i % 4) * 110; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.2, ttl: 0.5 + R() * 0.5, size: 2 + R() * 3, shape: 1, str: 1.6, col: mix() }); }
    } else { // 먹
      for (let i = 0; i < N(90); i++) { const a = R() * TAU, v = 60 + R() * 420 * p; add({ x: x + (R() - 0.5) * 30, y: y + (R() - 0.5) * 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, drag: 2, grav: 420, ttl: 0.5 + R() * 0.8, size: 1.5 + R() * 7 * p, str: 0.5, col: INK }); }
    }
  }
  draw(size, glyph, target) {
    const n = this.n;
    this.c.clear(target);
    if (!n) return;
    const d = this.data, gl = this.c.gl;
    let m = 0;
    for (let i = 0; i < n; i++) {
      if (!this.fl[i] && this.delay[i] > 0) continue;
      const s = Math.max(0.3, this.size[i]), o = m * 12;
      const u = this.fl[i] ? 0 : this.life[i] / this.ttl[i], fade = u > 0.55 ? 1 - (u - 0.55) / 0.45 : 1;
      const st = this.str[i];
      d[o] = this.x[i]; d[o + 1] = this.y[i];
      d[o + 2] = s * (1 + st); d[o + 3] = st > 1 ? s * Math.max(0.42, 1 - st * 0.06) : s;
      d[o + 4] = this.ang[i]; d[o + 5] = this.shape[i]; d[o + 6] = this.al[i] * fade; d[o + 7] = this.seed[i];
      d[o + 8] = this.r[i]; d[o + 9] = this.g[i]; d[o + 10] = this.b[i]; d[o + 11] = this.shape[i] === 2 ? 0.115 * (1 - u * 0.72) : 1;
      m++;
    }
    if (!m) return;
    this.c.use(this.pr, { uSize: size, uGlyph: glyph });
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, m * 12);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m);
    gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  clear() { this.n = 0; this.flights.length = 0; this.fl.fill(null); }
}
