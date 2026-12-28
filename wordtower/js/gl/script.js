// 붓글씨. 문장을 한 글자씩 쓰고, 번지게 하고, 입자로 부서질 점들을 뽑아 준다.
import { NOISE } from './core.js';
import { chars } from '../util.js';

export const HAND = "'East Sea Dokdo', 'Nanum Brush Script', cursive";
const CELL = 128;

const VS = `
in vec2 aP; in vec4 aA; in vec4 aB; uniform vec2 uSize; uniform vec2 uGrid; uniform float uHalo; out vec2 q; out vec2 uv; flat out vec4 B;
void main(){ q = (aP - .5) * uHalo + .5; B = aB; vec2 c = vec2(mod(aB.x, uGrid.x), floor(aB.x / uGrid.x)); uv = (c + clamp(aP, .004, .996)) / uGrid;
  float s = sin(aA.w), k = cos(aA.w); vec2 e = (q - .5) * aA.z; vec2 p = (aA.xy + vec2(k * e.x - s * e.y, s * e.x + k * e.y)) / uSize; gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.); }`;
const FS = `
in vec2 q; in vec2 uv; flat in vec4 B; out vec4 o; uniform sampler2D uTex; uniform float uBleed, uGone, uVeil, uHalo; uniform float uT; ${NOISE}
void main(){ vec4 n = n4(q * .55 + B.w * .37);
  if (uHalo > 1.) { float on = smoothstep(.02, .5, B.y); vec2 d = q - .5; float r = length(d * vec2(.92, 1.12)) + (n.b - .5) * .34; o = vec4(0., 0., 0., (1. - smoothstep(.34, .86, r)) * uVeil * on * (1. - smoothstep(0., .7, uGone))); return; }   // 글씨 뒤에 까는 종이빛 안개: 어두운 적 위에서도 읽힌다
  vec4 f = n4(q * 1.9 + B.w * .71); float bl = clamp(uBleed + (n.g - .5) * uBleed, 0., 1.);
  vec2 w = (vec2(f.a, f.b) - .5) * (.018 + .10 * bl) / 8.; float g = textureLod(uTex, uv + w, bl * 4.2).r; float soft = textureLod(uTex, uv, 3.4 + bl).r;
  float th = mix(.46, .13, bl), wd = mix(.14, .20, bl); float a = smoothstep(th - wd, th + wd, g + (f.a - .5) * .22 * (1. + bl));
  float e = B.y * 1.7 - (q.x * .42 + q.y * .62) - (n.b - .5) * .34; float on = smoothstep(0., .16, e); float wet = exp(-max(0., e - .1) * 2.2);          // 방금 쓴 데가 더 젖어 있다
  a *= on; float gone = smoothstep(uGone * 1.25 - .25, uGone * 1.25, n.g * .7 + f.b * .3); a *= mix(1., gone, step(.001, uGone));
  float dry = mix(1., .72, smoothstep(.45, .8, f.a) * (1. - bl)); float d = a * (1.05 + .55 * wet) * dry * mix(1., .78, bl) + soft * on * .10 * (1. + 2. * bl) * (1. - uGone);
  float veil = smoothstep(.0, .30, soft) * uVeil * on * (1. - uGone); o = vec4(0., enc(d * B.z), 0., clamp(max(a, veil), 0., 1.)); }   // 글씨는 둘째 칸에: 안개가 가리지 않는다`;

let pen = null; // 글자를 재고 찍는 숨은 종이
const paper = () => { if (!pen) { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; pen = { c, g: c.getContext('2d', { willReadFrequently: true }) }; } return pen; };

function stamp(g, ch, i, cols, size = CELL * 0.92) {
  g.save(); g.beginPath(); g.rect((i % cols) * CELL, Math.floor(i / cols) * CELL, CELL, CELL); g.clip();
  g.fillText(ch, (i % cols + 0.5) * CELL, (Math.floor(i / cols) + 0.54) * CELL); g.restore();
}
// 적과 입자가 쓰는 글자판 8×8. 앞에서부터 채우고 모자라면 되풀이한다
export function sheet(core, list, into) {
  const { c, g } = paper(); c.width = 1024; c.height = 1024;
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; g.font = `${CELL * 1.02}px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const L = list.length ? list : ['말'];
  for (let i = 0; i < 64; i++) stamp(g, L[i % L.length], i, 8);
  return core.image(c, { into });
}

// 문장을 상자에 앉힌다. 글자 하나하나의 자리를 돌려준다
export function layout(text, box, { vertical = false, max = 96, min = 20, align = 'center' } = {}) {
  const { g } = paper();
  const fit = (size) => {
    g.font = `${size}px ${HAND}`;
    const gap = vertical ? size * 1.16 : size * 1.02, limit = vertical ? box.h : box.w, room = vertical ? box.w : box.h;
    const wid = (s) => (vertical ? chars(s).reduce((t, c) => t + (c === ' ' ? 0.34 : 0.86) * size, 0) : g.measureText(s).width);
    const lines = []; let cur = '';
    for (const w of text.split(/\s+/).filter(Boolean)) {
      const next = cur ? cur + ' ' + w : w;
      if (wid(next) <= limit) { cur = next; continue; }
      if (cur) lines.push(cur);
      cur = w;
      while (wid(cur) > limit) { let k = chars(cur); let n = k.length - 1; while (n > 1 && wid(k.slice(0, n).join('')) > limit) n--; lines.push(k.slice(0, n).join('')); cur = k.slice(n).join(''); if (n <= 1 && k.length <= 1) break; }
    }
    if (cur) lines.push(cur);
    return { lines, gap, ok: lines.length * gap <= room, wid, size };
  };
  let lo = min, hi = max, best = null;
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2, f = fit(m); if (f.ok) { best = f; lo = m; } else hi = m; }
  best = best || fit(min); g.font = `${best.size}px ${HAND}`;
  const out = [], n = best.lines.length, S = best.size;
  let k = 0;
  best.lines.forEach((ln, i) => {
    const W = best.wid(ln);
    if (vertical) {
      const x = box.x + box.w / 2 + ((n - 1) / 2 - i) * best.gap; let y = box.y + (align === 'center' ? (box.h - W) / 2 : 0);
      for (const c of chars(ln)) { const a = (c === ' ' ? 0.34 : 0.86) * S; if (c !== ' ') out.push({ c, x, y: y + a / 2, size: S, i: k++ }); y += a; }
    } else {
      let x = box.x + (align === 'center' ? (box.w - W) / 2 : 0); const y = box.y + box.h / 2 + (i - (n - 1) / 2) * best.gap; let acc = '';
      for (const c of chars(ln)) { const a = g.measureText(acc + c).width - g.measureText(acc).width; if (c !== ' ') out.push({ c, x: x + g.measureText(acc).width + a / 2, y, size: S, i: k++ }); acc += c; }
    }
  });
  return { list: out, size: S, lines: n };
}

export class Script {
  constructor(core) {
    this.c = core; this.pr = core.program(VS, FS, ['aP', 'aA', 'aB']); this.live = [];
    const gl = core.gl; this.d = new Float32Array(48 * 8); this.vao = gl.createVertexArray(); this.buf = gl.createBuffer(); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, core.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.d.byteLength, gl.DYNAMIC_DRAW);
    for (const [i, off] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, off); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
  }
  // 쓰기 시작. speed: 한 글자에 걸리는 초
  write(text, box, { vertical, max, min, speed = 0.05, veil = 0.5, halo = 0, ink = 1, align } = {}) {
    const L = layout(text, box, { vertical, max, min, align }), n = L.list.length;
    const cols = 8, rows = Math.max(1, Math.ceil(n / cols)), { c, g } = paper();
    c.width = cols * CELL; c.height = rows * CELL; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = `${CELL * 0.90}px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    L.list.forEach((o, i) => stamp(g, o.c, i, cols));
    const img = g.getImageData(0, 0, c.width, c.height).data, W = c.width;
    const s = { ...L, n, grid: [cols, rows], tex: this.c.image(c), t: 0, speed, bleed: 0, gone: 0, veil, halo, ink, toBleed: 0, toGone: 0, rate: 3, dead: false, jit: L.list.map((_, i) => ({ r: (((i * 0.618) % 1) - 0.5) * 0.09, y: (((i * 0.381) % 1) - 0.5) * 0.07 })) };
    // 획 위의 점들
    s.sample = (count) => {
      const out = [], per = Math.max(4, Math.ceil(count / Math.max(1, n)));
      L.list.forEach((o, i) => {
        const cx = (i % cols) * CELL, cy = Math.floor(i / cols) * CELL, k = o.size / (CELL * 0.90), j = s.jit[i]; let got = 0;
        for (let tr = 0; tr < per * 14 && got < per; tr++) { const u = Math.random() * CELL, v = Math.random() * CELL; if (img[((cy + v | 0) * W + (cx + u | 0)) * 4] > 110) { out.push([o.x + (u - CELL / 2) * k, o.y + (v - CELL / 2) * k + j.y * o.size, i / Math.max(1, n - 1)]); got++; } }
      });
      return out;
    };
    s.cx = L.list.reduce((t, o) => t + o.x, 0) / Math.max(1, n); s.cy = L.list.reduce((t, o) => t + o.y, 0) / Math.max(1, n);
    s.time = n * speed + 0.32;
    this.live.push(s);
    return s;
  }
  drop(s) { s.dead = true; }
  clear() { for (const s of this.live) s.dead = true; }
  step(dt) {
    for (let k = this.live.length - 1; k >= 0; k--) {
      const s = this.live[k];
      if (s.dead) { this.c.free(s.tex); this.live.splice(k, 1); continue; }
      s.t += dt; const e = 1 - Math.exp(-dt * s.rate); s.bleed += (s.toBleed - s.bleed) * e;
      if (s.toGone > s.gone) { s.gone = Math.min(s.toGone, s.gone + dt * (s.goneRate || 2.4)); if (s.gone >= 1) s.dead = true; }
    }
  }
  draw(size, t) {
    const gl = this.c.gl;
    for (const s of this.live) {
      const m = Math.min(48, s.n), d = this.d;
      for (let i = 0; i < m; i++) { const o = s.list[i], j = s.jit[i], p = Math.max(0, Math.min(1, (s.t - i * s.speed) / Math.max(0.2, s.speed * 2.2))), z = o.size / 0.90; d.set([o.x, o.y + j.y * o.size, z * (1 + 0.10 * (1 - p)), j.r, i, p, s.ink, i + s.n], i * 8); }
      gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, m * 8);
      for (const [grow, veil] of s.halo ? [[1.75, s.halo], [1, s.veil]] : [[1, s.veil]]) { this.c.use(this.pr, { uSize: size, uGrid: s.grid, uTex: s.tex, uBleed: s.bleed, uGone: s.gone, uVeil: veil, uHalo: grow, uT: t }); gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m); }
      gl.bindVertexArray(null);
    }
  }
}
