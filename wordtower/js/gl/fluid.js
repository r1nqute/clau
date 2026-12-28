// 물감이 번지는 판. 속도장과 물감 농도를 풀어 먹과 안료가 종이에 번졌다 마르게 한다.
import { NOISE } from './core.js';

const VS = `in vec2 aP; out vec2 v; void main(){ v = aP; gl_Position = vec4(aP * 2. - 1., 0., 1.); }`;
const SPLAT_VS = `
in vec2 aP; in vec4 aA; in vec4 aB;      // aA: x, y, 반지름, 모양 / aB: 값
uniform vec2 uSize; out vec2 q; flat out vec4 val; flat out float k;
void main(){ q = aP * 2. - 1.; val = aB; k = aA.w; vec2 p = (aA.xy + q * aA.z * 2.2) / uSize; gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.); }`;

export class Fluid {
  constructor(core, q) {
    this.c = core;
    this.q = [];
    const P = (fs) => core.program(VS, `in vec2 v; out vec4 o; uniform vec2 uPx;` + fs);
    this.pAdvect = P(`uniform sampler2D uV, uS; uniform float uDt, uFade; uniform vec2 uAsp; ${NOISE}
      void main(){ vec2 vel = texture(uV, v).xy; float so = n4(v * uAsp * 5.).g; vel *= .35 + 1.3 * so;
        o = texture(uS, v - uDt * vel / uAsp) * uFade; }`);
    this.pDye = P(`uniform sampler2D uV, uS; uniform float uDt, uFade, uDry; uniform vec2 uAsp; ${NOISE}
      void main(){ vec2 vel = texture(uV, v).xy; vec4 nn = n4(v * uAsp * 4.3); vel *= .3 + 1.4 * nn.g;
        vec2 p = v - uDt * vel / uAsp; vec4 d = texture(uS, p);
        // 종이가 물을 빨아들이는 만큼 천천히 퍼진다
        vec2 e = uPx * (1.1 + 1.2 * nn.b);
        vec4 m = (texture(uS, p + vec2(e.x, 0.)) + texture(uS, p - vec2(e.x, 0.)) + texture(uS, p + vec2(0., e.y)) + texture(uS, p - vec2(0., e.y))) * .25;
        d = mix(d, m, .16 * nn.r); o = max(d * uFade - uDry, 0.); }`);
    this.pDiv = P(`uniform sampler2D uV; void main(){ float l = texture(uV, v - vec2(uPx.x, 0.)).x, r = texture(uV, v + vec2(uPx.x, 0.)).x, b = texture(uV, v - vec2(0., uPx.y)).y, t = texture(uV, v + vec2(0., uPx.y)).y; o = vec4(.5 * (r - l + t - b)); }`);
    this.pPress = P(`uniform sampler2D uP, uD; void main(){ float l = texture(uP, v - vec2(uPx.x, 0.)).x, r = texture(uP, v + vec2(uPx.x, 0.)).x, b = texture(uP, v - vec2(0., uPx.y)).x, t = texture(uP, v + vec2(0., uPx.y)).x; o = vec4((l + r + b + t - texture(uD, v).x) * .25); }`);
    this.pGrad = P(`uniform sampler2D uP, uV; void main(){ float l = texture(uP, v - vec2(uPx.x, 0.)).x, r = texture(uP, v + vec2(uPx.x, 0.)).x, b = texture(uP, v - vec2(0., uPx.y)).x, t = texture(uP, v + vec2(0., uPx.y)).x; o = vec4(texture(uV, v).xy - .5 * vec2(r - l, t - b), 0., 1.); }`);
    this.pSplat = core.program(SPLAT_VS, `in vec2 q; flat in vec4 val; flat in float k; out vec4 o; ${NOISE}
      void main(){ float d = dot(q, q) * 4.84; float g = exp(-d * 1.1);
        if (k > .5) { float n = n4(q * .23 + val.xy * 3.1 + k).g; g = smoothstep(.02, .5, g - n * .34 * (1. - g)); }   // 모양 1: 얼룩진 가장자리
        if (k > 1.5) { vec2 u = q / max(length(q), 1e-3); o = vec4(vec2(u.x, -u.y) * val.x * g * smoothstep(0., .3, length(q)), 0., 0.); return; }   // 모양 2: 밖으로 밀어내기
        o = val * g; }`, ['aP', 'aA', 'aB']);
    const gl = core.gl;
    this.vao = gl.createVertexArray(); this.buf = gl.createBuffer(); this.data = new Float32Array(8 * 256);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, core.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (const [i, off] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, off); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
  }
  resize(w, h, q) { // w, h: 화면 크기(CSS px)
    const c = this.c, m = Math.min(w, h);
    this.w = w; this.h = h; this.iters = q > 1 ? 14 : q > 0 ? 9 : 5;
    const sv = [72, 112, 144][q] / m, sd = [224, 352, 512][q] / m;
    for (const t of [this.v, this.p, this.d]) c.free(t);
    c.free(this.div);
    this.v = c.pair(w * sv, h * sv, 'rg16f'); this.p = c.pair(w * sv, h * sv, 'r16f'); this.div = c.target(w * sv, h * sv, 'r16f');
    this.d = c.pair(w * sd, h * sd, 'rgba16f');
    this.live = 0;
  }
  // x, y, r: CSS px / vx, vy: px/초 / dye: 빛깔별 흡수량
  splat(x, y, r, { vx = 0, vy = 0, push = 0, dye = null, rough = true } = {}) {
    if (this.q.length > 240) return;
    if (vx || vy || push) this.q.push({ v: true, x, y, r, a: push ? 2 : 0, val: push ? [push / this.h, 0, 0, 0] : [vx / this.h, -vy / this.h, 0, 0] });
    if (dye) this.q.push({ v: false, x, y, r, a: rough ? 1 : 0, val: [dye[0], dye[1], dye[2], 0] });
    this.live = 4;
  }
  flush(kind, target) {
    const list = this.q.filter((s) => s.v === kind);
    if (!list.length) return;
    const gl = this.c.gl, d = this.data, n = Math.min(256, list.length);
    for (let i = 0; i < n; i++) { const s = list[i]; d.set([s.x, s.y, s.r, s.a, ...s.val], i * 8); }
    this.c.bind(target);
    this.c.use(this.pSplat, { uSize: [this.w, this.h] });
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, n * 8);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  step(dt) {
    if (this.live <= 0 && !this.q.length) return;      // 다 말랐으면 쉰다
    const real = Math.min(dt, 0.12); this.live -= dt; if (this.quick > 0) this.quick -= dt; // quick: 장면이 바뀔 때는 빨리 마른다
    const c = this.c, V = this.v, D = this.d, P = this.p, asp = [this.w / this.h, 1];
    dt = Math.min(dt, 1 / 30);
    this.flush(true, V.a); this.flush(false, D.a); this.q.length = 0;
    const px = [1 / V.w, 1 / V.h], dx = [1 / D.w, 1 / D.h];
    c.draw(this.pAdvect, { uV: V.a, uS: V.a, uDt: dt, uFade: Math.exp(-dt * 2.4), uAsp: asp, uPx: px }, V.b); V.swap();
    c.draw(this.pDiv, { uV: V.a, uPx: px }, this.div);
    for (let i = 0; i < this.iters; i++) { c.draw(this.pPress, { uP: P.a, uD: this.div, uPx: px }, P.b); P.swap(); }
    c.draw(this.pGrad, { uP: P.a, uV: V.a, uPx: px }, V.b); V.swap();
    c.draw(this.pDye, { uV: V.a, uS: D.a, uDt: dt, uFade: Math.exp(-real * (this.quick > 0 ? 3.4 : 0.62)), uDry: real * 0.018, uAsp: asp, uPx: dx }, D.b); D.swap();
  }
  clear() { for (const t of [this.v, this.p, this.d]) { this.c.clear(t.a); this.c.clear(t.b); } this.live = 0; }
}
