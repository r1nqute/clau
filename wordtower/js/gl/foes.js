// 적을 그린다. 붓그림 셋(메아리, 수도사, 왕)은 층을 나눠 흔들고, 슬라임·종이 기사·활자 떼는 실시간으로 만든다.
// 모두 '먹 농도'와 '가림막'을 잉크 판에 적을 뿐, 빛깔은 마지막에 한지와 합칠 때 정해진다.
import { NOISE, loadImage, art } from './core.js';
import { ART } from '../art.js';

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// 0→1→0 으로 튀는 곡선. a에서 정점
const bump = (t, a = 0.35) => (t <= 0 || t >= 1 ? 0 : t < a ? sm(0, a, t) : 1 - sm(a, 1, t));

const SHOW = `
uniform float uShow, uFlash; uniform vec2 uSeed;
// 먹이 스며들며 나타나고, 흩어지며 사라진다
float reveal(vec2 uv, float d, out float rim){ float n = n4(uv * .9 + uSeed).g * .62 + n4(uv * 3.7 + uSeed).b * .38; float e = uShow * 1.5 - n - d * .30; rim = exp(-pow((e - .05) * 13., 2.)) * step(.001, 1. - uShow); return smoothstep(0., .07, e); }
`;

// ── 붓그림 ────────────────────────────────────────────
const PV = `
in vec2 aP; out vec2 v; out vec2 w; uniform vec4 uRect, uBox, uHit, uRoar; uniform vec2 uSize, uPivot, uShove; uniform float uT, uRot, uScl, uCloth, uBreath, uCrush;
void main(){ vec2 p = uRect.xy + aP * uRect.zw; w = p; vec2 asp = vec2(uBox.z / uBox.w, 1.);
  { vec2 d = (p - uPivot) * asp; float c = cos(uRot), s = sin(uRot); d = vec2(c * d.x - s * d.y, s * d.x + c * d.y) * uScl; p = uPivot + d / asp; }
  float up = 1. - p.y; p.y -= up * .010 * sin(uT * 1.7) * uBreath; p.x += sin(uT * .83 + up * 1.4) * .007 * up * up * uBreath;
  float hem = smoothstep(.5, 1., w.y); p.x += sin(uT * 1.9 + w.y * 11. + w.x * 5.) * .0065 * hem * uCloth;
  if (uRoar.z > 0.) { vec2 d = (p - uRoar.xy) * asp; p += (p - uRoar.xy) * exp(-dot(d, d) / .020) * uRoar.z * .5; }
  if (uHit.z > 0.) { vec2 d = (p - uHit.xy) * asp; float r = length(d) + 1e-4; p += d / r / asp * sin(r * 36. - uHit.w * 26.) * .017 * uHit.z * exp(-r * 2.6 - uHit.w * 4.6); }
  p.y = mix(p.y, 1. - (1. - p.y) * .9, uCrush);
  v = aP; vec2 q = (uBox.xy + p * uBox.zw + uShove) / uSize; gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); }`;
const PF = `
in vec2 v; in vec2 w; out vec4 o; uniform sampler2D uTex; uniform float uT, uBoil, uMul; uniform vec2 uTexel; ${NOISE} ${SHOW}
void main(){ vec2 b = (n4(w * 1.7 + floor(uT * 7.) * vec2(.37, .71)).rg - .5) * uBoil * uTexel; vec4 s = texture(uTex, v + b); float rim, k = reveal(w, length(w - vec2(.5, .55)), rim);
  float d = s.r * uMul * k * (1. - .72 * uFlash) + rim * .5 * s.a; o = vec4(d, 0., 0., s.a * k * min(1., uMul * 1.2)); }`;

class Painted {
  constructor(core, id, spec) { this.c = core; this.id = id; this.spec = spec; this.tex = {}; }
  async load() {
    await Promise.all(this.spec.layers.map(async (l) => { const im = await loadImage(art(`foe/${this.id}_${l}.webp`)); if (!this.tex[l]) this.tex[l] = this.c.image(im); this.im = this.im || {}; this.im[l] = im; }));
    const A = ART[`${this.id}_${this.spec.layers[0]}`]; this.W = A.W; this.H = A.H;
    if (!shared.paint) {
      shared.paint = this.c.program(PV, PF);
      const gl = this.c.gl, nx = 26, ny = 34, V = [], I = [];
      for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) V.push(x / nx, y / ny);
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = y * (nx + 1) + x; I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
      shared.grid = gl.createVertexArray(); gl.bindVertexArray(shared.grid);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null);
      shared.gridN = I.length;
    }
  }
  box(a) { // 그림 전체가 화면에서 차지하는 자리
    const h = a.h * this.spec.h, w = h * this.W / this.H;
    return [a.x - w * (this.spec.cx || 0.5), a.y - h * this.spec.foot, w, h];
  }
  layer(ctx, l, o = {}) {
    const m = ART[`${this.id}_${l}`], gl = this.c.gl, s = ctx.state, B = o.box || this.box(ctx.anchor);
    this.c.use(shared.paint, {
      uRect: [m.x, m.y, m.w, m.h], uBox: B, uSize: ctx.size, uT: ctx.t, uTex: this.tex[l], uTexel: [1 / this.tex[l].w, 1 / this.tex[l].h],
      uHit: [s.hx, s.hy, s.hurt, s.hurtT], uRoar: o.roar || [0, 0, 0, 0], uPivot: o.pivot || [0.5, 0.5], uRot: o.rot || 0, uScl: o.scl || 1, uShove: [s.sx + (o.dx || 0), s.sy + (o.dy || 0)],
      uCloth: o.cloth === undefined ? 1 : o.cloth, uBreath: o.breath === undefined ? 1 : o.breath, uCrush: s.crush, uBoil: 2.6, uMul: o.mul === undefined ? 1 : o.mul, uShow: s.show, uFlash: s.flash, uSeed: [0.13, 0.71],
    });
    gl.bindVertexArray(shared.grid); gl.drawElements(gl.TRIANGLES, shared.gridN, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null);
  }
  points(n, a) { // 몸을 이루는 먹점의 자리: 흩어질 때와 빼앗긴 말이 풀려날 때 쓴다
    if (!this.pts) {
      const m = ART[`${this.id}_${this.spec.body}`], im = this.im[this.spec.body], c = document.createElement('canvas');
      c.width = 90; c.height = Math.round(90 * im.height / im.width);
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height).data; this.pts = [];
      for (let i = 0; i < c.width * c.height; i++) if (d[i * 4] * d[i * 4 + 3] > 130 * 200) this.pts.push([m.x + (i % c.width) / c.width * m.w, m.y + Math.floor(i / c.width) / c.height * m.h]);
    }
    const B = this.box(a), out = [];
    for (let i = 0; i < n; i++) { const p = this.pts[(Math.random() * this.pts.length) | 0]; out.push([B[0] + p[0] * B[2] + (Math.random() - 0.5) * 6, B[1] + p[1] * B[3] + (Math.random() - 0.5) * 6]); }
    return out;
  }
  at(u, v, a) { const B = this.box(a); return [B[0] + u * B[2], B[1] + v * B[3]]; }
}
const shared = {};

// 글자 하나씩 찍기: 왕의 구슬 줄, 옷 속에 비치는 삼킨 말
const GV = `in vec2 aP; in vec4 aA; in vec4 aB; uniform vec2 uSize; out vec2 q; flat out vec4 B; void main(){ q = aP; B = aB; float c = cos(aB.x), s = sin(aB.x); vec2 e = (aP - .5) * aA.zw; vec2 p = (aA.xy + vec2(c * e.x - s * e.y, s * e.x + c * e.y)) / uSize; gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.); }`;
const GF = `in vec2 q; flat in vec4 B; out vec4 o; uniform sampler2D uGlyph; void main(){ vec2 c = vec2(mod(B.y, 8.), floor(B.y / 8.)); float a = texture(uGlyph, (c + clamp(q, .02, .98)) / 8.).r * B.z; o = B.w > 0. ? vec4(a * B.w, 0., 0., a) : vec4(0., 0., 0., a); }`;
class Letters {
  constructor(core, max = 240) {
    this.c = core; this.pr = core.program(GV, GF, ['aP', 'aA', 'aB']); this.d = new Float32Array(max * 8); this.max = max; this.n = 0;
    const gl = core.gl; this.vao = gl.createVertexArray(); this.buf = gl.createBuffer(); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, core.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.d.byteLength, gl.DYNAMIC_DRAW);
    for (const [i, off] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, off); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
  }
  put(x, y, s, cell, { rot = 0, al = 1, ink = 1, sx = 1 } = {}) { if (this.n < this.max) this.d.set([x, y, s * sx, s, rot, cell, al, ink], this.n++ * 8); }
  flush(size, glyph) {
    if (!this.n) return; const gl = this.c.gl; this.c.use(this.pr, { uSize: size, uGlyph: glyph }); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.d, 0, this.n * 8); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); gl.bindVertexArray(null); this.n = 0;
  }
}

class Echo extends Painted {
  constructor(c) { super(c, 'echo', { layers: ['body', 'ridge'], body: 'body', h: 1.12, foot: 0.90 }); this.rings = 0; }
  draw(ctx) {
    const s = ctx.state, act = s.act, B = this.box(ctx.anchor), roar = act.name ? bump(act.t, 0.3) : 0;
    this.rings += ctx.dt * (0.09 + roar * 1.1);
    const mx = 0.5, my = 0.674, n = ctx.q > 0 ? 5 : 3, f = this.rings % 1;
    for (let i = n; i >= 1; i--) { // 메아리: 같은 산이 바깥으로 되풀이된다
      const k = i - 1 + f, scl = 1.04 + 0.145 * k + 0.012 * k * k, al = clamp(1 - k / n, 0, 1) * Math.min(1, k * 2.4);
      this.layer(ctx, 'ridge', { box: B, pivot: [mx, my], scl, mul: al * 0.92, breath: 0.3, cloth: 0 });
    }
    const r = roar + 0.05 * Math.sin(ctx.t * 1.7) + 0.05;
    this.layer(ctx, 'body', { roar: [mx, my, r, 0], cloth: 0, breath: 0.55, pivot: [mx, 0.9], scl: 1 + roar * 0.045 });
  }
  mouth(a) { return this.at(0.5, 0.674, a); }
  center(a) { return this.at(0.5, 0.52, a); }
}
class Monk extends Painted {
  constructor(c) { super(c, 'monk', { layers: ['body', 'staff'], body: 'body', h: 1.10, foot: 0.965 }); }
  draw(ctx) {
    const act = ctx.state.act, t = act.t; let rot = 0.02 * Math.sin(ctx.t * 1.1), dx = 0, scl = 1, lean = 0;
    if (act.name === 'swing' || act.name === 'erase') { const a = sm(0, 0.28, t) * (1 - sm(0.42, 0.52, t)), b = sm(0.40, 0.52, t) * (1 - sm(0.70, 1, t)); rot += -0.22 * a + 0.62 * b + (b > 0 ? Math.sin(t * 60) * 0.05 * b : 0); dx = b * ctx.anchor.h * 0.05; scl = 1 + b * 0.10; lean = b * 0.035 - a * 0.02; }
    this.layer(ctx, 'body', { pivot: [0.5, 0.96], rot: lean, breath: 1 });
    this.layer(ctx, 'staff', { pivot: [0.22, 0.56], rot, dx, scl, cloth: 0.4 });
  }
  mouth(a) { return this.at(0.5, 0.31, a); }
  center(a) { return this.at(0.5, 0.5, a); }
}
class King extends Painted {
  constructor(c) { super(c, 'king', { layers: ['body', 'hand'], body: 'body', h: 1.16, foot: 0.965 }); this.L = new Letters(c); this.sw = 0; this.sv = 0; }
  draw(ctx) {
    const s = ctx.state, act = s.act, B = this.box(ctx.anchor), h = B[3], W = B[2], t = ctx.t, show = sm(0.5, 0.95, s.show) * (1 - s.flash * 0.6);
    this.layer(ctx, 'body', { cloth: 1.5, breath: 0.6 });
    // 옷 속에 비치는, 삼킨 말
    for (let i = 0; i < 26; i++) { const p = (i * 0.6180339) % 1, life = (t * 0.035 + i * 0.137) % 1, x = 0.5 + (p - 0.5) * (0.42 + life * 0.42) + Math.sin(t * 0.5 + i) * 0.008, y = 0.42 + life * 0.42; this.L.put(B[0] + x * W + s.sx, B[1] + y * h + s.sy, h * (0.030 + 0.014 * ((i * 0.37) % 1)), (i * 7) % 64, { rot: Math.sin(t * 0.6 + i * 2) * 0.35, al: 0.80 * Math.sin(life * Math.PI) * show, ink: 0 }); }
    this.L.flush(ctx.size, ctx.glyph);
    // 면류관의 구슬 줄: 금지된 낱말이 매달린다
    const force = -this.sw * 26 - this.sv * 2.2 + Math.sin(t * 1.3) * 0.25 + (s.sx / h) * 30; this.sv += force * ctx.dt; this.sw += this.sv * ctx.dt;
    const n = 9, ban = ctx.banned && ctx.banned.length ? ctx.banned : null;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), x0 = 0.352 + 0.296 * u, y0 = 0.1525 + 0.005 * Math.sin(u * Math.PI), long = 5 + (i % 2);
      for (let j = 0; j < long; j++) { const d = (j + 0.8) * 0.0285, a = this.sw * (0.5 + j * 0.12) + Math.sin(t * 1.5 + i * 0.7 + j * 0.3) * 0.02, cell = ban ? ctx.cell(ban[i % ban.length], j) : (i * 5 + j * 3) % 64; if (cell < 0) continue; this.L.put(B[0] + (x0 + Math.sin(a) * d) * W + s.sx, B[1] + (y0 + Math.cos(a) * d) * h + s.sy, h * 0.038, cell, { rot: -a, al: show, ink: 1 }); }
    }
    this.L.flush(ctx.size, ctx.glyph);
    let up = 0, rot = 0.012 * Math.sin(t * 1.2); // 쉿 하던 손을 내린다
    if (act.name && act.name !== 'quiet') { const a = bump(act.t, 0.3); up = a * 0.16; rot -= a * 0.5; } else if (act.name === 'quiet') { up = -bump(act.t, 0.4) * 0.012; }
    this.layer(ctx, 'hand', { pivot: [0.30, 0.60], rot, dy: up * h, cloth: 0.7, breath: 0.6 });
  }
  mouth(a) { return this.at(0.5, 0.30, a); }
  center(a) { return this.at(0.5, 0.52, a); }
}

// ── 먹물 슬라임 ────────────────────────────────────────
const QV = `in vec2 aP; out vec2 p; uniform vec4 uBox; uniform vec2 uSize; void main(){ p = aP; vec2 q = (uBox.xy + aP * uBox.zw) / uSize; gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); }`;
const SF = `
in vec2 p; out vec4 o; uniform float uT, uSq, uGuard, uBite, uLobes, uAsp, uBlink; uniform vec2 uLook, uLean; uniform vec4 uHit; uniform sampler2D uGlyph; ${NOISE} ${SHOW}
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float ell(vec2 q, vec2 r){ float a = length(q / r), b = length(q / (r * r)); return a * (a - 1.) / max(b, 1e-3); }
vec2 warp(vec2 q){ q.x -= uLean.x * q.y * q.y; q.y -= uLean.y * q.y; q.x += sin(q.y * 7. + uT * 2.1) * .018 * (1. - uGuard); q.x *= 1. - .05 * sin(uT * 1.7) * (1. - uGuard); if (uHit.z > 0.) { vec2 d = q - uHit.xy; float r = length(d) + 1e-3; q -= d / r * sin(r * 26. - uHit.w * 24.) * .034 * uHit.z * exp(-r * 2.2 - uHit.w * 4.); } return q; }
float body(vec2 q){ float b = .03 * sin(uT * 1.7); vec2 r = vec2(.43 + .15 * uSq - .05 * uGuard + b, .38 - .15 * uSq + .03 * uGuard - b); vec2 c = vec2(0., r.y - .01);
  float d = ell(q - c, r); d = smin(d, ell(q - vec2(0., .035), vec2(.60 + .14 * uSq - .12 * uGuard, .062)), .15);
  for (int i = 0; i < 5; i++) { float f = float(i), a = f * 1.31 + uT * (.35 + .08 * f) * (1. - uGuard * .7), rr = .25 + .06 * sin(uT * .9 + f * 2.4); vec2 e = c + vec2(cos(a) * rr * 1.10, sin(a) * rr * .80 + .02); d = smin(d, length(q - e) - (.135 + .035 * sin(f * 3.7 + uT)) * uLobes, .16); }
  float dr = fract(uT * .23); d = smin(d, length(q - vec2(.10 * sin(uT * .6), c.y + r.y + .02 + dr * .10)) - .062 * (1. - dr), .12);   // 머리 위로 떨어져 나가는 방울
  float s2 = fract(uT * .17 + .4); d = smin(d, length((q - vec2(.52 + .22 * s2, .10 + .22 * sin(s2 * 3.14159))) ) - .045 * (1. - s2), .06);
  return d; }
void main(){ vec2 q = vec2((p.x - .5) * uAsp, 1. - p.y) * 1.32 - vec2(0., .10); vec2 u = warp(q); float nz = (n4(u * .42 + uT * .012).g - .5) * .085 + (n4(u * 1.25 + uT * .01).b - .5) * .020; float d = body(u) + nz;
  float rim, k = reveal(p, length(q - vec2(0., .35)), rim); float a = smoothstep(.006, -.006, d) * k; float halo = smoothstep(.05, .0, d) * .10 * k;
  if (a + halo < .003) discard;
  vec2 fl = u + vec2(n4(u * .5 + uT * .03).r, n4(u * .5 - uT * .025 + .5).g) * .22; float m = n4(fl * .9).g; float depth = clamp(-d / .30, 0., 1.);
  float ink = mix(.62, 1.25, smoothstep(.30, .72, m)) + .55 * exp(d / .018) + uGuard * .9 * exp(d / .05);        // 가장자리에 먹이 고인다
  ink -= .42 * exp(-dot((u - vec2(-.17, .60)) * vec2(4.2, 7.), (u - vec2(-.17, .60)) * vec2(4.2, 7.)));           // 젖은 윤기
  for (int i = 0; i < 6; i++) { float f = float(i); vec2 c = vec2(sin(uT * .31 + f * 2.1) * .26, .30 + .19 * cos(uT * .27 + f * 1.7)); float r = sin(uT * .4 + f) * .5; vec2 e = (u - c) / .115; e = vec2(cos(r) * e.x - sin(r) * e.y, sin(r) * e.x + cos(r) * e.y); if (max(abs(e.x), abs(e.y)) < .5) { float g = texture(uGlyph, (vec2(mod(f * 11. + 3., 8.), mod(f * 5. + 1., 8.)) + vec2(e.x, -e.y) + .5) / 8.).r; ink -= g * .95 * smoothstep(0., .30, depth); } }   // 삼킨 글자가 떠다닌다
  vec2 ec = vec2(.0, .47 - .10 * uSq) + uLook * .035; float eye = 0., pup = 0.;
  for (int s = -1; s <= 1; s += 2) { vec2 e = u - ec - vec2(float(s) * .145, 0.); e.y /= max(.06, 1. - uBlink); float sl = e.y + e.x * float(s) * .34; float w = length(e / vec2(.088, .098)); eye = max(eye, smoothstep(1.06, .94, w) * smoothstep(.066, .052, sl)); pup = max(pup, smoothstep(1.1, .85, length((e - uLook * .034) / vec2(.036, .046)))); }
  float mo = length((u - vec2(uLook.x * .03, .295 - .05 * uSq)) / vec2(.055 + .10 * uBite, .010 + .105 * uBite)); float mth = smoothstep(1.08, .92, mo);
  ink = mix(ink, 0., eye); ink = mix(ink, 1.5, pup * eye); ink = mix(ink, uBite > .1 ? 1.6 : .0, mth * (uBite > .1 ? 1. : .85));
  ink *= 1. - .72 * uFlash; o = vec4(enc(max(ink, 0.)) * a + enc(halo) * (1. - a) + rim * .4 * a, 0., 0., a); }`;
class Slime {
  constructor(c) { this.c = c; this.pr = c.program(QV, SF); this.sq = 0; this.sqv = 0; this.lean = [0, 0]; this.look = [0, 0]; }
  async load() {}
  box(a) { const h = a.h * 1.16, w = h * 1.35; return [a.x - w / 2, a.y - h * 0.925, w, h]; }
  draw(ctx) {
    const s = ctx.state, act = s.act, B = this.box(ctx.anchor), t = ctx.t; let sq = 0, bite = 0, dy = 0, zoom = 1;
    if (act.name === 'swing') { const a = sm(0, 0.3, act.t) * (1 - sm(0.36, 0.44, act.t)), b = bump((act.t - 0.36) / 0.5, 0.35); sq = a * 0.9 - b * 0.5; bite = b; dy = -b * ctx.anchor.h * 0.10; zoom = 1 + b * 0.32; }
    if (act.name === 'spit') { bite = bump(act.t, 0.3) * 0.6; sq = Math.sin(act.t * 20) * 0.25 * (1 - act.t); }
    if (s.hurt > 0 && s.hurtT < 0.05) this.sqv += 5 * s.hurt;
    this.sqv += ((sq - this.sq) * 130 - this.sqv * 9) * ctx.dt; this.sq = clamp(this.sq + this.sqv * ctx.dt, -0.8, 1.1);
    const bx = t % 4.3; this.look = [lerp(this.look[0], Math.sin(t * 0.43) * 0.8, 0.03), lerp(this.look[1], Math.sin(t * 0.31) * 0.4 - 0.2, 0.03)];
    const w = B[2] * zoom, h = B[3] * zoom, b = [B[0] - (w - B[2]) / 2 + s.sx, B[1] - (h - B[3]) * 0.9 + dy + s.sy, w, h];
    this.c.draw(this.pr, { uBox: b, uSize: ctx.size, uT: t, uSq: this.sq, uGuard: s.guard, uBite: bite, uLobes: 1, uAsp: 1.35, uBlink: bx < 0.14 ? Math.sin(bx / 0.14 * Math.PI) : 0, uLook: this.look, uLean: [s.sx / ctx.anchor.h * 1.2, 0], uHit: [(s.hx - 0.5) * 1.2, 1 - s.hy, s.hurt, s.hurtT], uGlyph: ctx.glyph, uShow: s.show, uFlash: s.flash, uSeed: [0.4, 0.2] });
  }
  points(n, a) { const o = []; for (let i = 0; i < n; i++) { const r = Math.sqrt(Math.random()), g = Math.random() * TAU; o.push([a.x + Math.cos(g) * r * a.h * 0.46, a.y - a.h * 0.38 + Math.sin(g) * r * a.h * 0.40]); } return o; }
  mouth(a) { return [a.x, a.y - a.h * 0.25]; }
  center(a) { return [a.x, a.y - a.h * 0.40]; }
}

// ── 3차원 도구 ─────────────────────────────────────────
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const I4 = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const T4 = (x, y, z) => { const m = I4(); m[12] = x; m[13] = y; m[14] = z; return m; };
const S4 = (x, y = x, z = x) => { const m = I4(); m[0] = x; m[5] = y; m[10] = z; return m; };
const RX = (a) => { const c = Math.cos(a), s = Math.sin(a), m = I4(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const RY = (a) => { const c = Math.cos(a), s = Math.sin(a), m = I4(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
const RZ = (a) => { const c = Math.cos(a), s = Math.sin(a), m = I4(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
const M = (...a) => a.reduce(mul);
// 발이 화면의 (x, y)에 오고 키 1이 px 픽셀이 되는 투영
function camera(size, x, y, px, eye = 1.0, dist = 6) {
  const m = new Float32Array(16), sx = 2 * px * dist / size[0], sy = 2 * px * dist / size[1], cx = (x / size[0]) * 2 - 1, cy = 1 - (y / size[1]) * 2;
  // 눈높이 eye, 거리 dist. 바닥(y=0, z=0)이 화면의 y에 오게 맞춘다
  const n = 0.5, f = 20;
  m[0] = sx; m[5] = sy; m[8] = -cx; m[9] = -(cy + 2 * px * eye / size[1]); m[10] = -(f + n) / (f - n); m[11] = -1; m[14] = -2 * f * n / (f - n);
  return mul(m, T4(0, -eye, -dist));
}

// ── 종이 기사 ──────────────────────────────────────────
const KV = `
in vec3 aP; in vec3 aBary; in vec2 aUv; in vec4 aC; uniform mat4 uVP, uM; uniform float uCrumple, uT; out vec3 bar; out vec2 uv; out vec3 wp; flat out vec4 C; ${NOISE}
void main(){ bar = aBary; uv = aUv; C = aC; vec3 p = aP; vec3 n = n4(p.xy * .31 + p.z * .17).rgb - .5; p += n * uCrumple * .55; vec4 w = uM * vec4(p, 1.); wp = w.xyz; gl_Position = uVP * w; }`;
const KF = `
in vec3 bar; in vec2 uv; in vec3 wp; flat in vec4 C; out vec4 o; uniform float uT, uPxr; ${NOISE} ${SHOW}
void main(){ vec3 N = normalize(cross(dFdx(wp), dFdy(wp))); if (N.z < 0.) N = -N; float l = dot(N, normalize(vec3(-.55, .62, .56))); float sh = smoothstep(.98, .12, l);
  vec2 s = gl_FragCoord.xy / 900.; float w = n4(s * 1.3 + C.x * 3.7).g, g = n4(uv * .7 + C.x).a;
  float d = mix(.015, .74, sh * sh) * (.72 + .56 * w) + .03 * g; d += C.y * 1.5;                                                 // C.y: 먹을 머금은 곳
  // 신문지: 글자가 먹혀 줄만 남았다
  float ln = fract(uv.y * 11.), row = floor(uv.y * 11.); float tx = step(.32, ln) * step(ln, .62) * step(.30, n4(vec2(uv.x * 1.9 + row * .37, row * .113 + C.x)).a) * step(.06, abs(fract(uv.x * 1.6 + C.x) - .5)); d += tx * .17 * C.z * (1. - C.y);
  vec3 fw = fwidth(bar); vec3 e = bar / max(fw, 1e-5); e += (1. - step(.5, vec3(mod(C.w, 2.), mod(floor(C.w / 2.), 2.), floor(C.w / 4.)))) * 1e3;
  float wob = n4(s * 5. + floor(uT * 7.) * .37).b; float t = (1.0 + 1.5 * wob) * uPxr; float m = min(e.x, min(e.y, e.z)); float line = 1. - smoothstep(t * .55, t * 1.35, m); d = max(d, line * (1.0 + .4 * wob));
  float rim, k = reveal(s, .2, rim); if (k < .02) discard; d *= 1. - .72 * uFlash; o = vec4(enc(d) * k + rim * .4, 0., 0., k); }`;
class Mesh3 {
  constructor() { this.v = []; this.k = 0; }
  // 삼각형 하나. e: 그릴 변(1: bc, 2: ca, 4: ab)
  tri(a, b, c, { ink = 0, text = 1, e = 7 } = {}) {
    const id = (this.k++ * 0.6180339) % 1, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...u) || 1, ux = u.map((v) => v / L), w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const px = w[0] * ux[0] + w[1] * ux[1] + w[2] * ux[2], py = Math.sqrt(Math.max(0, w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - px * px));
    [[a, [1, 0, 0], [0, 0]], [b, [0, 1, 0], [L, 0]], [c, [0, 0, 1], [px, py]]].forEach(([p, ba, uv]) => this.v.push(...p, ...ba, ...uv, id, ink, text, e));
    return this;
  }
  quad(a, b, c, d, o = {}) { const id = this.k; this.tri(a, b, c, { ...o, e: 5 }); this.k = id; this.tri(a, c, d, { ...o, e: 3 }); return this; }
  build(gl) {
    this.n = this.v.length / 12; this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.v), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 4, 32]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, off); }); gl.bindVertexArray(null); this.v = null; return this;
  }
}
const both = (m, f) => { f(1); f(-1); return m; };
function knightParts(gl) {
  const P = {};
  // 치마: 부채처럼 접은 주름
  { const m = new Mesh3(), n = 11, R = (i, y, r) => { const a = Math.PI * (-0.08 + 1.16 * i / (n - 1)), k = i % 2 ? 1.0 : 0.80; return [-Math.cos(a) * r * k, y, Math.sin(a) * r * k * 0.8]; };
    for (let i = 0; i < n - 1; i++) m.quad(R(i, 0.92, 0.25), R(i + 1, 0.92, 0.25), R(i + 1, 0.30 + ((i + 1) % 2) * 0.05, 0.66), R(i, 0.30 + (i % 2) * 0.05, 0.66)); P.skirt = m.build(gl); }
  // 몸통: 가운데를 세로로 접은 갑옷
  { const m = new Mesh3(); both(m, (s) => { const X = (x, y, z) => [x * s, y, z];
      m.tri(X(0, 1.52, 0.10), X(0.40, 1.50, -0.02), X(0, 1.12, 0.27)); m.tri(X(0.40, 1.50, -0.02), X(0.24, 0.90, 0.10), X(0, 1.12, 0.27)); m.tri(X(0, 1.12, 0.27), X(0.24, 0.90, 0.10), X(0, 0.84, 0.22));
      m.tri(X(0.40, 1.50, -0.02), X(0.30, 1.30, -0.20), X(0.24, 0.90, 0.10)); m.tri(X(0, 1.52, 0.10), X(0.14, 1.60, 0.0), X(0.40, 1.50, -0.02));
      m.tri(X(0.02, 1.50, 0.12), X(0.22, 1.36, 0.20), X(0.02, 1.20, 0.29), { ink: 0.10 }); // 접어 내린 깃
      m.quad(X(0.0, 0.94, 0.27), X(0.27, 0.99, 0.14), X(0.27, 0.90, 0.15), X(0.0, 0.84, 0.27), { ink: 0.55, text: 0 }); }); P.torso = m.build(gl); }
  // 다리
  { const m = new Mesh3(); both(m, (s) => { const c = 0.19 * s, X = (x, y, z) => [c + x, y, z]; m.tri(X(-0.10, 0.46, 0.06), X(0.10, 0.46, 0.06), X(0, 0.08, 0.06)); m.tri(X(-0.10, 0.46, 0.06), X(0, 0.08, 0.06), X(0, 0.46, -0.10)); m.tri(X(0.10, 0.46, 0.06), X(0, 0.46, -0.10), X(0, 0.08, 0.06)); m.tri(X(-0.09, 0.12, 0.0), X(0.09, 0.12, 0.0), X(0.02 * s, 0.0, 0.30)); m.tri(X(-0.09, 0.12, 0.0), X(0.02 * s, 0.0, 0.30), X(0, 0, -0.06)); m.tri(X(0.09, 0.12, 0.0), X(0, 0, -0.06), X(0.02 * s, 0, 0.30)); }); P.legs = m.build(gl); }
  // 투구: 신문지로 접은 투구에 뿔 둘
  { const m = new Mesh3(); both(m, (s) => { const X = (x, y, z) => [x * s, y, z];
      m.tri(X(0, 0.60, 0.02), X(0.30, 0.16, 0.0), X(0, 0.20, 0.24)); m.tri(X(0.30, 0.16, 0.0), X(0, 0.10, 0.28), X(0, 0.20, 0.24)); m.tri(X(0, 0.60, 0.02), X(0.30, 0.16, 0.0), X(0.12, 0.12, -0.22));
      m.tri(X(0.34, 0.20, 0.04), X(0.02, 0.11, 0.31), X(0.24, 0.07, 0.10), { ink: 0.06 });      // 챙
      m.tri(X(0.10, 0.20, 0.25), X(0.18, 0.18, 0.21), X(0.47, 0.72, 0.10)); m.tri(X(0.18, 0.18, 0.21), X(0.30, 0.22, 0.06), X(0.47, 0.72, 0.10));   // 뿔
      m.tri(X(0, 0.10, 0.22), X(0.21, 0.08, 0.08), X(0, -0.20, 0.16), { ink: 0.02, text: 0 }); m.tri(X(0.21, 0.08, 0.08), X(0.14, -0.08, 0.0), X(0, -0.20, 0.16), { text: 0 });
      m.tri(X(0.035, 0.028, 0.235), X(0.155, 0.045, 0.155), X(0.050, -0.012, 0.228), { ink: 1.1, text: 0, e: 0 });    // 눈구멍
      m.tri(X(0.30, 0.16, 0.0), X(0.36, -0.06, -0.04), X(0.12, 0.10, -0.2)); }); P.head = m.build(gl); }
  // 어깨받이와 팔
  { const m = new Mesh3(); const X = (x, y, z) => [x, y, z]; m.quad(X(-0.06, 0.10, 0.0), X(0.16, 0.12, 0.16), X(0.26, -0.10, 0.10), X(0.10, -0.14, -0.06)); m.quad(X(0.0, -0.02, 0.06), X(0.20, -0.02, 0.17), X(0.27, -0.24, 0.10), X(0.10, -0.26, 0.0));
    m.tri(X(0.06, -0.16, 0.05), X(0.20, -0.16, 0.05), X(0.12, -0.56, 0.12)); m.tri(X(0.20, -0.16, 0.05), X(0.12, -0.14, -0.08), X(0.12, -0.56, 0.12)); m.tri(X(0.06, -0.16, 0.05), X(0.12, -0.56, 0.12), X(0.12, -0.14, -0.08)); m.tri(X(0.05, -0.50, 0.14), X(0.20, -0.50, 0.10), X(0.12, -0.68, 0.16)); P.arm = m.build(gl); }
  // 창: 커다란 붓
  { const m = new Mesh3(), r = 0.028; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, b = a + Math.PI / 2, p = (t, y, k = 1) => [Math.cos(t) * r * k, y, Math.sin(t) * r * k]; m.quad(p(a, -0.95), p(b, -0.95), p(b, 1.02), p(a, 1.02), { text: 0, ink: 0.10 }); m.quad(p(a, 1.02, 1.7), p(b, 1.02, 1.7), p(b, 1.12, 2.1), p(a, 1.12, 2.1), { text: 0, ink: 0.5 }); }
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, b = a + Math.PI / 3, p = (t, y, k) => [Math.cos(t) * k, y, Math.sin(t) * k]; m.quad(p(a, 1.12, 0.055), p(b, 1.12, 0.055), p(b, 1.30, 0.10), p(a, 1.30, 0.10), { text: 0, ink: 0.85 }); m.tri(p(a, 1.30, 0.10), p(b, 1.30, 0.10), [0.02, 1.72, 0], { text: 0, ink: 1.0 }); } P.lance = m.build(gl); }
  // 망토: 지그재그로 접힌 종이
  { const m = new Mesh3(), n = 7; for (let i = 0; i < n - 1; i++) { const p = (k, y, w) => [((k / (n - 1)) * 2 - 1) * w, y, -0.20 - (k % 2) * 0.13 - (1.5 - y) * 0.16]; m.quad(p(i, 1.50, 0.38), p(i + 1, 1.50, 0.38), p(i + 1, 0.42 + (i % 2) * 0.10, 0.86), p(i, 0.42 + ((i + 1) % 2) * 0.10, 0.86), { ink: 0.10 }); } P.cape = m.build(gl); }
  // 방패: 접었다 펴는 여덟 쪽
  { const m = new Mesh3(); const c = [0, 0, 0.20], o = [[-0.50, 0.62, 0], [0, 0.70, 0.07], [0.50, 0.62, 0], [0.56, 0, 0.05], [0.44, -0.56, 0], [0, -0.78, 0.05], [-0.44, -0.56, 0], [-0.56, 0, 0.05]]; for (let i = 0; i < 8; i++) m.tri(o[(i + 1) % 8], o[i], c, { ink: i % 2 ? 0.03 : 0 }); for (let i = 0; i < 8; i++) { const a = o[i], b = o[(i + 1) % 8], k = 0.34; m.tri([a[0] * k, a[1] * k, 0.17], [b[0] * k, b[1] * k, 0.17], [0, 0, 0.235], { ink: 0.75, text: 0 }); } P.shield = m.build(gl); }
  return P;
}
class Knight {
  constructor(c) { this.c = c; this.pr = c.program(KV, KF, ['aP', 'aBary', 'aUv', 'aC']); this.P = knightParts(c.gl); this.solid = true; }
  async load() {}
  draw(ctx) {
    const gl = this.c.gl, s = ctx.state, a = ctx.anchor, act = s.act, t = ctx.t, px = a.h / 2.62; let thrust = 0, wind = 0;
    if (act.name === 'swing') { wind = sm(0, 0.34, act.t) * (1 - sm(0.36, 0.46, act.t)); thrust = sm(0.36, 0.48, act.t) * (1 - sm(0.66, 1, act.t)); }
    const VP = camera(ctx.size, a.x + s.sx, a.y + s.sy, px * (1 + thrust * 0.16), 1.0, 5.2), bob = Math.sin(t * 1.6) * 0.012, yaw = -0.30 + 0.16 * Math.sin(t * 0.6) + wind * 0.5 - thrust * 0.45, crum = s.hurt * Math.exp(-s.hurtT * 5) * 0.55 + s.crush * 0.9 + (1 - s.show) * 0.25;
    const root = M(T4(0, 0, thrust * 0.5), RY(yaw), RX(-0.10 * s.hurt * Math.exp(-s.hurtT * 4) + thrust * 0.16)), g = clamp(s.guard, 0, 1), body = M(root, T4(0, bob, 0), RZ(Math.sin(t * 0.9) * 0.012));
    const armR = M(body, T4(0.36, 1.44, 0.02), RZ(0.12), RX(-0.50 + wind * 0.75 - thrust * 0.95)), hand = M(armR, T4(0.12, -0.60, 0.14)), armL = M(body, T4(-0.36, 1.44, 0.02), S4(-1, 1, 1), RZ(0.18 + 0.1 * g), RX(-0.35 - g * 0.95)), sh = M(armL, T4(0.12, -0.56, 0.16), S4(-1, 1, 1));
    const draw = (m, w, crumple = crum) => { this.c.use(this.pr, { uVP: VP, uM: w, uT: t, uCrumple: crumple, uPxr: ctx.pxr, uShow: s.show, uFlash: s.flash, uSeed: [0.2, 0.6] }); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); };
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    draw(this.P.cape, M(body, T4(0, 1.5, 0), RX(0.10 + 0.05 * Math.sin(t * 1.3) - thrust * 0.25), T4(0, -1.5, 0))); draw(this.P.legs, root); draw(this.P.skirt, M(root, T4(0, bob * 0.6, 0), RY(Math.sin(t * 0.9) * 0.05))); draw(this.P.torso, body);
    draw(this.P.head, M(body, T4(0, 1.66, 0.02), RY(-yaw * 0.55 + 0.10 * Math.sin(t * 0.7)), RX(0.10 + 0.04 * Math.sin(t * 1.1) + wind * 0.12)));
    draw(this.P.arm, armR); draw(this.P.arm, armL); draw(this.P.lance, M(hand, RX(0.62 - wind * 0.4 + thrust * 1.42), RZ(-0.12), T4(0, 0.10, 0)));
    draw(this.P.shield, M(sh, RX(0.35 + 0.95 * g), RY(0.35 - 0.3 * g), S4(lerp(0.30, 1.02, g), lerp(0.80, 1.05, g), lerp(1.6, 1, g))));
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.bindVertexArray(null);
  }
  points(n, a) { const o = []; for (let i = 0; i < n; i++) { const v = Math.random(); o.push([a.x + (Math.random() - 0.5) * a.h * (0.26 + 0.26 * (1 - v)), a.y - v * a.h * 0.82]); } return o; }
  mouth(a) { return [a.x, a.y - a.h * 0.62]; }
  center(a) { return [a.x, a.y - a.h * 0.44]; }
}

// ── 활자 떼: 활자로 이루어진 까마귀 ───────────────────────
const BV = `
in vec3 aP; in vec3 aN; in vec2 aUv; in vec4 aPos; in vec4 aRot; uniform mat4 uVP; out vec2 uv; flat out vec3 N; flat out float cell; flat out float face; out vec3 bp;
vec3 rot(vec3 v, vec4 q){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){ float s = abs(aPos.w) - floor(abs(aPos.w)); cell = floor(abs(aPos.w)); uv = aUv; N = rot(aN, aRot); face = aN.z > .5 ? 1. : 0.; bp = aP; gl_Position = uVP * vec4(aPos.xyz + rot(aP * s, aRot), 1.); }`;
const BF = `
in vec2 uv; flat in vec3 N; flat in float cell; flat in float face; in vec3 bp; out vec4 o; uniform sampler2D uGlyph; uniform float uT, uPxr; ${NOISE} ${SHOW}
void main(){ float l = dot(N, normalize(vec3(-.5, .65, .57))) * .5 + .5; vec2 s = gl_FragCoord.xy / 900.; float w = n4(s * 1.6 + cell * .13).g; float id = mod(cell, 64.), kind = floor(cell / 64.); bool pale = kind > .5 && kind < 1.5; float d = pale ? mix(1.1, .10, smoothstep(.15, .95, l)) * (.7 + .6 * w) : mix(1.6, .62, smoothstep(.45, .98, l)) * (.8 + .4 * w);
  if (face > .5) { float g = smoothstep(.25, .6, texture(uGlyph, (vec2(mod(id, 8.), floor(id / 8.)) + clamp(uv, .03, .97)) / 8.).r); d = pale ? mix(.04 + .20 * (1. - l) * w, 1.5, g) : mix(1.05 + .45 * w, .06, g); if (kind > 1.5) { float r = length(uv - .5); d = r < .40 ? (length(uv - vec2(.54, .46)) < .17 ? 1.6 : .0) : 1.6; } }
  vec2 e = min(uv, 1. - uv) / max(fwidth(uv), 1e-5); float line = 1. - smoothstep(.5 * uPxr, 1.5 * uPxr, min(e.x, e.y)); d = pale ? max(d, line * 1.15) : mix(d, .34, line * .75);
  float rim, k = reveal(s * 1.4, .15, rim); if (k < .02) discard; d *= 1. - .72 * uFlash; o = vec4(enc(d) * k, 0., 0., k); }`;
class Swarm {
  constructor(c, q = 2) {
    this.c = c; this.pr = c.program(BV, BF, ['aP', 'aN', 'aUv', 'aPos', 'aRot']); this.solid = true; const gl = c.gl, V = [];
    const F = (n, u, v) => { const p = (a, b) => [0, 1, 2].map((i) => n[i] * (n[2] ? 0.72 : 0.5) + u[i] * a + v[i] * b), q4 = [[-0.5, -0.5, 0, 1], [0.5, -0.5, 1, 1], [0.5, 0.5, 1, 0], [-0.5, 0.5, 0, 0]]; for (const i of [0, 1, 2, 0, 2, 3]) { const [a, b, s, t] = q4[i]; const k = p(a * (u[2] ? 1.44 : 1), b * (v[2] ? 1.44 : 1)); V.push(...k, ...n, s, t); } };
    F([0, 0, 1], [1, 0, 0], [0, 1, 0]); F([0, 0, -1], [-1, 0, 0], [0, 1, 0]); F([1, 0, 0], [0, 0, -1], [0, 1, 0]); F([-1, 0, 0], [0, 0, 1], [0, 1, 0]); F([0, 1, 0], [1, 0, 0], [0, 0, -1]); F([0, -1, 0], [1, 0, 0], [0, 0, 1]);
    this.n = [150, 250, 360][q]; this.d = new Float32Array(this.n * 8); this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, off); });
    this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.d.byteLength, gl.DYNAMIC_DRAW); [[3, 0], [4, 16]].forEach(([i, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, off); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null);
    // 활자마다 까마귀의 어디를 맡는지. 날개는 앞전, 가운데 깃, 날개깃 다섯 갈래로 나눈다
    let s = 7; const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; }, big = [1.35, 1.12, 1][q];
    this.b = []; for (let i = 0; i < this.n; i++) {
      const u = i / this.n, r1 = rnd(), r2 = rnd(), r3 = rnd(), part = u < 0.17 ? 'body' : u < 0.245 ? 'head' : u < 0.275 ? 'beak' : u < 0.335 ? 'tail' : u < 0.50 ? 'edge' : u < 0.72 ? 'cover' : 'quill';
      const size = (part === 'beak' ? 0.070 : part === 'head' ? 0.076 + 0.02 * r3 : part === 'body' ? 0.090 + 0.03 * r3 : 0.082 + 0.034 * r3) * big;
      this.b.push({ part, r1, r2, r3, side: i % 2 ? 1 : -1, size, cell: ((i * 7 + 3) % 64) + (r3 * 7919 % 1 < 0.20 ? 64 : 0), p: [r1 * 3 - 1.5, 2 + r2, 0], q: rnd() * TAU });
    }
    this.b[Math.floor(this.n * 0.18)].eye = true;
  }
  async load() {}
  draw(ctx) {
    const gl = this.c.gl, s = ctx.state, a = ctx.anchor, t = ctx.t, act = s.act, D = this.d; const swing = act.name === 'swing' ? bump(act.t, 0.42) : 0, rain = act.name === 'rain' ? act.t : 0, plate = Math.max(act.name === 'plate' ? bump(act.t, 0.5) : 0, 0);
    const flap = Math.sin(t * 4.2) * 0.55 + 0.18, hov = Math.sin(t * 4.2 - 0.9) * 0.05, scat = s.hurt * Math.exp(-s.hurtT * 3.2) * 0.75 + (1 - s.show) * 1.1, k = 1 - Math.exp(-ctx.dt * 9);
    for (let i = 0; i < this.n; i++) {
      const b = this.b[i], { r1, r2, r3, side } = b; let x, y, z, rz = 0, ry = 0, rx = 0;
      if (b.part === 'body') { const g = r1 * TAU, v = r2 * 2 - 1, r = Math.sqrt(1 - v * v); x = Math.cos(g) * r * 0.25 * (1.08 - 0.25 * Math.abs(v + 0.1)); y = 0.98 + v * 0.45; z = Math.sin(g) * r * 0.22; ry = x * 1.8; rx = -v * 0.4; }
      else if (b.part === 'head') { const g = r1 * TAU, v = r2 * 2 - 1, r = Math.sqrt(1 - v * v); x = Math.cos(g) * r * 0.155 + 0.03; y = 1.56 + v * 0.135; z = 0.20 + Math.sin(g) * r * 0.15; ry = x * 2.2; if (b.eye) { x = 0.075; y = 1.60; z = 0.39; ry = 0.1; } }
      else if (b.part === 'beak') { const v = r1; x = 0.05 + v * 0.36 + (r2 - 0.5) * 0.02; y = 1.545 - v * v * 0.13 + (r2 - 0.5) * 0.085 * (1 - v); z = 0.36 + v * 0.10; rz = -0.22 - v * 0.4; }
      else if (b.part === 'tail') { const a = (r1 - 0.5) * 1.15, l = 0.14 + r2 * 0.42; x = Math.sin(a) * l; y = 0.56 - Math.cos(a) * l; z = -0.14; rz = a; }
      else { // 날개: 어깨에서 손목까지 올라갔다가 끝으로 내려오는 뼈대에 깃이 매달린다
        const bone = (u) => { const k = flap * (0.35 + 0.65 * u), ex = 0.17 + u * 1.02, ey = 1.22 + Math.sin(Math.min(1, u * 1.9) * Math.PI * 0.5) * 0.24 - Math.max(0, u - 0.52) * 0.30 + Math.sin(k) * u * 0.86; return [ex, ey]; };
        if (b.part === 'edge') { const u = r1, e = bone(u), f = bone(u + 0.05); x = e[0]; y = e[1] + (r2 - 0.5) * 0.05; rz = Math.atan2(f[1] - e[1], f[0] - e[0]); z = 0.02 - u * 0.10; }
        else if (b.part === 'cover') { const u = r1 * 0.92, e = bone(u), d = 0.07 + r2 * 0.24 * (1 - 0.35 * u); x = e[0] + d * 0.12; y = e[1] - d; z = -0.05 - u * 0.10; rz = 0.10 + u * 0.4; }
        else { const f = Math.floor(r1 * 9) / 8, u = 0.12 + f * 0.88, e = bone(u), ang = -1.62 + f * 1.05 + flap * 0.35 * f, l = 0.20 + r2 * (0.36 + 0.34 * f); x = e[0] + Math.cos(ang) * l; y = e[1] + Math.sin(ang) * l; z = -0.10 - f * 0.08 - r2 * 0.04; rz = ang + 1.57; }
        x *= side; rz *= side; ry = -side * 0.20;
      }
      y += hov; const w = Math.sin(t * 2.3 + b.q); x += w * 0.012; y += Math.cos(t * 2.7 + b.q) * 0.012;
      if (scat > 0.01) { const g = b.q, e = scat * (0.35 + r3); x += Math.cos(g) * e; y += Math.sin(g) * e * 0.7; z += (r2 - 0.5) * e; rx += e * 4 * r1; ry += e * 5 * r2; }
      if (plate > 0.01) { const cols = this.n > 300 ? 24 : this.n > 200 ? 20 : 15, c = i % cols, r = Math.floor(i / cols), rows = Math.ceil(this.n / cols), st = 2.44 / cols; x = lerp(x, (c - (cols - 1) / 2) * st, plate); y = lerp(y, 1.08 + ((rows - 1) / 2 - r) * st, plate); z = lerp(z, 0.12, plate); rx *= 1 - plate; ry *= 1 - plate; rz *= 1 - plate; }
      if (swing > 0 && b.part !== 'tail') { const e = b.part === 'beak' || b.part === 'head' ? 1 : 0.35; z += swing * 1.1 * e; y -= swing * 0.34 * e; rx += swing * 0.6 * e; }
      if (rain > 0) { const d = clamp(rain * 2.6 - r1 * 1.4, 0, 1.2), up = sm(0, 0.35, d), dn = sm(0.4, 0.95, d); x = lerp(x, (r2 - 0.5) * 2.6, up * (1 - sm(1.0, 1.2, d))); y = lerp(y, 2.3, up) - dn * 3.1 + sm(1.0, 1.2, d) * 2.0; z += dn * 0.9; rx += d * 9; rz += d * 5; }
      b.p[0] = lerp(b.p[0], x, k); b.p[1] = lerp(b.p[1], y, k); b.p[2] = lerp(b.p[2], z, k);
      const cx = Math.cos(rx / 2), sx = Math.sin(rx / 2), cy = Math.cos(ry / 2), sy = Math.sin(ry / 2), cz = Math.cos(rz / 2), sz = Math.sin(rz / 2), o = i * 8;
      D[o] = b.p[0]; D[o + 1] = b.p[1]; D[o + 2] = b.p[2]; D[o + 3] = b.cell + (b.eye ? 128 : 0) + Math.min(0.99, lerp(b.size, 2.30 / (this.n > 300 ? 24 : this.n > 200 ? 20 : 15), plate));
      D[o + 4] = sx * cy * cz + cx * sy * sz; D[o + 5] = cx * sy * cz - sx * cy * sz; D[o + 6] = cx * cy * sz + sx * sy * cz; D[o + 7] = cx * cy * cz - sx * sy * sz;
    }
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    this.c.use(this.pr, { uVP: M(camera(ctx.size, a.x + s.sx, a.y + s.sy, a.h / 1.92, 1.0, 5), RY(Math.sin(t * 0.5) * 0.16)), uT: t, uPxr: ctx.pxr, uGlyph: ctx.glyph, uShow: s.show, uFlash: s.flash, uSeed: [0.7, 0.3] });
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, this.n); gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
  }
  points(n, a) { const o = [], k = a.h / 1.92; for (let i = 0; i < n; i++) { const b = this.b[(Math.random() * this.n) | 0]; o.push([a.x + b.p[0] * k, a.y - b.p[1] * k]); } return o; }
  mouth(a) { return [a.x, a.y - a.h * 0.74]; }
  center(a) { return [a.x, a.y - a.h * 0.58]; }
}

export function makeFoe(core, id, q) { return id === 'slime' ? new Slime(core) : id === 'knight' ? new Knight(core) : id === 'swarm' ? new Swarm(core, q) : id === 'echo' ? new Echo(core) : id === 'monk' ? new Monk(core) : new King(core); }
export { Letters, bump, sm, lerp, clamp };
