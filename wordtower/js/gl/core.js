// WebGL2를 얇게 감싼 도구: 프로그램, 텍스처, 그리는 판
export const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
export const NOISE = `
uniform sampler2D uNoise;
float n1(vec2 p){ return textureLod(uNoise, p, 0.).r; }
vec4 n4(vec2 p){ return textureLod(uNoise, p, 0.); }
float dens(float v){ return pow(v, 1.3333) * 1.6; }       // 그림 파일의 밝기 → 먹 농도
float enc(float d){ return pow(clamp(d / 1.6, 0., 1.), .75); }
`;

export class Core {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.gl = gl;
    this.float = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.quadVao = gl.createVertexArray();
    gl.bindVertexArray(this.quadVao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.noise = this.makeNoise(256);
    if (this.float && !this.target(4, 4, 'rgba16f')) this.float = false;
  }
  program(vs, fs, attribs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t);
      gl.shaderSource(s, src.startsWith('#version') ? src : HEAD + src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        const log = gl.getShaderInfoLog(s);
        throw new Error('셰이더: ' + log + '\n' + src.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n').slice(0, 6000));
      }
      gl.attachShader(p, s);
    }
    (attribs || ['aP']).forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('링크: ' + gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(p, i), name = a.name.replace('[0]', '');
      u[name] = { loc: gl.getUniformLocation(p, a.name), type: a.type, size: a.size };
    }
    return { p, u };
  }
  // 값 넣기: 숫자, 배열, {tex}를 알아서 가른다
  use(pr, vals) {
    const gl = this.gl;
    gl.useProgram(pr.p);
    let unit = 0;
    for (const k in pr.u) {
      const { loc, type, size } = pr.u[k];
      let v = k === 'uNoise' ? this.noise : vals[k];
      if (type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, v ? v.tex || v : this.blank());
        gl.uniform1i(loc, unit++);
        continue;
      }
      if (v === undefined) continue;
      if (type === gl.FLOAT) size > 1 ? gl.uniform1fv(loc, v) : gl.uniform1f(loc, v);
      else if (type === gl.INT || type === gl.BOOL) gl.uniform1i(loc, v);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(loc, v);
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(loc, v);
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(loc, v);
      else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(loc, false, v);
      else if (type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(loc, false, v);
    }
  }
  blank() {
    if (!this._blank) this._blank = this.texture(1, 1, { data: new Uint8Array(4) });
    return this._blank.tex;
  }
  draw(pr, vals, to) { // 판 전체에 그리기
    const gl = this.gl;
    if (to !== undefined) this.bind(to);
    this.use(pr, vals);
    gl.bindVertexArray(this.quadVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }
  bind(t) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
    gl.viewport(0, 0, t ? t.w : gl.drawingBufferWidth, t ? t.h : gl.drawingBufferHeight);
  }
  clear(t, r = 0, g = 0, b = 0, a = 0) {
    const gl = this.gl;
    this.bind(t);
    gl.clearColor(r, g, b, a);
    gl.clear(gl.COLOR_BUFFER_BIT | (t && t.depth ? gl.DEPTH_BUFFER_BIT : 0));
  }
  texture(w, h, { data = null, fmt = 'rgba8', repeat = false, mip = false, nearest = false } = {}) {
    const gl = this.gl, tex = gl.createTexture();
    const F = { rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE], rgba16f: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], rg16f: [gl.RG16F, gl.RG, gl.HALF_FLOAT], r16f: [gl.R16F, gl.RED, gl.HALF_FLOAT] }[fmt];
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (fmt === 'r8') gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, F[0], w, h, 0, F[1], F[2], data);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    this.params(repeat, mip, nearest);
    return { tex, w, h };
  }
  params(repeat, mip, nearest) {
    const gl = this.gl, W = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, W);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, W);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : nearest ? gl.NEAREST : gl.LINEAR);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  }
  // 그림이나 캔버스를 올린다. 알파는 '가림막'이라 색과 섞이면 안 된다
  image(src, { repeat = false, mip = true, one = false, into = null } = {}) {
    const gl = this.gl, tex = into ? into.tex : gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (one) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    this.params(repeat, mip, false);
    return { tex, w: src.width, h: src.height };
  }
  target(w, h, fmt = 'rgba8', { depth = false, nearest = false } = {}) {
    const gl = this.gl;
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    const t = this.texture(w, h, { fmt, nearest });
    t.fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    if (depth) {
      t.depth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, t.depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.depth);
    }
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.clearColor(0, 0, 0, 0);
    if (ok) gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) { this.free(t); return null; }
    return t;
  }
  pair(w, h, fmt) {
    const a = this.target(w, h, fmt), b = this.target(w, h, fmt);
    return { a, b, w: a.w, h: a.h, swap() { const t = this.a; this.a = this.b; this.b = t; } };
  }
  free(t) {
    if (!t) return;
    const gl = this.gl;
    if (t.a) { this.free(t.a); this.free(t.b); return; }
    if (t.fb) gl.deleteFramebuffer(t.fb);
    if (t.depth) gl.deleteRenderbuffer(t.depth);
    if (t.tex) gl.deleteTexture(t.tex);
  }
  // 이어 붙일 수 있는 잡음: 네 칸에 서로 다른 굵기
  makeNoise(n) {
    let s = 12345;
    const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
    const layer = (cell) => {
      const g = n / cell, L = new Float32Array(g * g).map(rnd), out = new Float32Array(n * n);
      const f = (t) => t * t * (3 - 2 * t);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const gx = x / cell, gy = y / cell, x0 = gx | 0, y0 = gy | 0, fx = f(gx - x0), fy = f(gy - y0), x1 = (x0 + 1) % g, y1 = (y0 + 1) % g;
        out[y * n + x] = (L[y0 * g + x0] * (1 - fx) + L[y0 * g + x1] * fx) * (1 - fy) + (L[y1 * g + x0] * (1 - fx) + L[y1 * g + x1] * fx) * fy;
      }
      return out;
    };
    const mix = (...c) => { const o = new Float32Array(n * n); let a = 1, t = 0; for (const k of c) { const l = layer(k); for (let i = 0; i < o.length; i++) o[i] += l[i] * a; t += a; a *= 0.55; } return o.map((v) => v / t); };
    const L = [mix(64, 32, 16, 8), mix(32, 16, 8, 4), mix(16, 8, 4), mix(4, 2)];
    const d = new Uint8Array(n * n * 4);
    for (let k = 0; k < 4; k++) {
      let lo = 9, hi = -9;
      for (const v of L[k]) { if (v < lo) lo = v; if (v > hi) hi = v; }
      for (let i = 0; i < n * n; i++) d[i * 4 + k] = ((L[k][i] - lo) / (hi - lo)) * 255;
    }
    return this.texture(n, n, { data: d, repeat: true });
  }
}

// 그림 불러오기: 같은 그림은 한 번만
const cache = new Map();
export function loadImage(url) {
  if (!cache.has(url)) {
    cache.set(url, new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => (im.decode ? im.decode().catch(() => {}).then(() => ok(im)) : ok(im));
      im.onerror = () => { cache.delete(url); no(new Error('그림을 못 불러옴: ' + url)); };
      im.src = url;
    }));
  }
  return cache.get(url);
}
export const art = (p) => new URL('../../art/' + p, import.meta.url).href;
