// 먹 무대. 화면 뒤 캔버스 하나에 배경, 적, 붓글씨, 번지는 물감, 입자를 겹쳐 한지 위의 그림처럼 보이게 한다.
// 순서: 먹 농도 판(배경 + 적 + 글씨) → 물감 판(유체) → 입자 판 → 한지와 합치기
import { Core, NOISE, loadImage, art } from './core.js';
import { Fluid } from './fluid.js';
import { Parts, PIG, INK } from './parts.js';
import { makeFoe, sm, bump, clamp, lerp } from './foes.js';
import { Script, sheet } from './script.js';
import { ART } from '../art.js';

const VS = `in vec2 aP; out vec2 v; void main(){ v = aP; gl_Position = vec4(aP * 2. - 1., 0., 1.); }`;
const SPRITE_VS = `in vec2 aP; out vec2 v; out vec2 p; out vec2 s; uniform vec4 uRect, uUv; uniform vec2 uSize; void main(){ p = aP; v = uUv.xy + aP * uUv.zw; s = uRect.xy + aP * uRect.zw; vec2 q = s / uSize; gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); }`;
const SPRITE_FS = `
in vec2 v; in vec2 p; in vec2 s; out vec4 o; uniform sampler2D uTex; uniform vec4 uFade, uRect; uniform float uMul, uCov, uFog, uT, uShow; ${NOISE}
void main(){ vec4 c = texture(uTex, v); vec2 px = p * uRect.zw; float n = n4(s / 520.).g; vec4 e = vec4(px.x, uRect.z - px.x, px.y, uRect.w - px.y); vec4 f = smoothstep(uFade * (.15 + .5 * n), uFade * (.55 + .9 * n) + 1e-3, e); float k = f.x * f.y * f.z * f.w;
  float g = n4(vec2(s.x / 900. - uT * .010, s.y / 420. + uT * .003)).g * .6 + n4(vec2(s.x / 380. + uT * .016, s.y / 260.)).g * .4; k *= 1. - uFog * smoothstep(.32, .74, g);
  k *= smoothstep(0., .22, uShow * 1.3 - n * .9); o = vec4(c.r * uMul * k, 0., 0., c.a * uCov * k); }`;
const COPY_FS = `in vec2 v; out vec4 o; uniform sampler2D uTex; void main(){ o = texture(uTex, v); }`;
const PAPER_FS = `
in vec2 v; out vec4 o; uniform sampler2D uScene, uPrev, uDye, uParts, uPaper; uniform vec2 uSize, uShake, uWipeC, uFlashP, uRipP, uMistY; uniform vec3 uFlashC; uniform vec4 uErase;
uniform float uWipe, uT, uFlash, uFlashR, uMist, uHurt, uHush, uRip, uRipT, uDim, uBleach; ${NOISE}
void main(){ vec2 px = vec2(v.x, 1. - v.y) * uSize; float pa = texture(uPaper, px / 512.).r, pt = pa - .5; vec4 nb = n4(px / 760.); vec2 sv = v + uShake * vec2(1., -1.) / uSize;
  if (uRip > 0.) { vec2 d = px - uRipP; float r = length(d) + 1.; float w = sin(r * .045 - uRipT * 22.) * uRip * exp(-pow((r - uRipT * 900.) / 210., 2.)); sv += d / r * w * vec2(1., -1.) / uSize; }
  vec2 fib = (vec2(texture(uPaper, px / 512. + .37).r, pa) - .5) * 2.2 / uSize;                                                       // 먹은 닥 섬유를 따라 스민다
  vec2 sg = texture(uScene, sv + fib).rg; float s = sg.r; float rim = 0.;
  if (uWipe < 1.) { float n = n4(px / 640. + .3).g * .60 + n4(px / 170.).b * .40; float d = length(px - uWipeC) / length(uSize); float e = uWipe * 2.05 - n * .55 - d * 1.15; float k = smoothstep(0., .10, e); s = mix(texture(uPrev, v + fib).r, s, k); rim = exp(-pow((e - .05) * 16., 2.)) * .5; }
  float D = dens(s) + rim * .35; float y = px.y; D *= 1. - uMist * smoothstep(uMistY.x, uMistY.y, y + (nb.g - .5) * 120.); D *= 1. - uDim; float fr = exp(-pow(length(px - uFlashP) / max(1., uFlashR), 2.)); D *= 1. - clamp(uBleach * fr * 1.3, 0., .92); D += dens(sg.g);
  if (uErase.w > 0.) { vec2 d = px - uErase.xy; float c = cos(-.42), q = sin(-.42); d = vec2(c * d.x - q * d.y, q * d.x + c * d.y); float band = 1. - smoothstep(uErase.z * .55, uErase.z, abs(d.y) + (nb.b - .5) * 50.); band *= smoothstep(-40., 60., uErase.w * (uSize.x * 1.7) - (d.x + uSize.x * .85)); band *= .65 + .35 * n4(vec2(d.x / 900., d.y / 46.)).b; D *= 1. - .94 * band * (1. - smoothstep(1.2, 2., uErase.w)); D += band * .05 * step(uErase.w, 1.2) * n4(d / 90.).a; }
  vec2 ed = min(px, uSize - px); float ev = min(ed.x, ed.y); float vig = 1. - smoothstep(0., uSize.y * .16, ev + (nb.g - .5) * uSize.y * .15); D += uHurt * vig * vig * (.5 + 1.2 * nb.b);
  D *= 1. + pt * 1.05 + (nb.a - .5) * .12; D *= 1. - .92 * uHush;
  vec3 paper = vec3(.933, .906, .851) + pt * vec3(.172, .180, .204); paper *= 1. - .055 * smoothstep(.55, 1.15, length((v - .5) * vec2(1.25, 1.35)) * 1.35 + (nb.g - .5) * .22); paper = mix(paper, vec3(.955, .942, .914), uHush * .8);
  vec3 dye = max(texture(uDye, sv + fib * 1.5).rgb, 0.); float q = dot(dye, vec3(.3333)); float ring = smoothstep(.02, .085, q) * (1. - smoothstep(.09, .30, q)); dye *= (1. + .85 * ring) * (1. + pt * 1.7 + (nb.a - .5) * .7) * (1. - uHush); dye /= 1. + .30 * max(dye.r, max(dye.g, dye.b));     // 아무리 겹쳐도 빛깔이 남는다
  vec4 pr = texture(uParts, sv); vec3 fl = uFlashC * uFlash * fr * (.65 + .8 * nb.g); vec3 pc = pr.rgb / (1. + .22 * max(pr.r, max(pr.g, pr.b)));
  D *= 1. - .86 * clamp(pr.a * 1.15, 0., 1.) - 0.; vec3 col = paper * exp(-(dye + pc * (1. + pt * .8) + fl)); col = mix(vec3(.086, .079, .074), col, exp(-D * 2.9 * vec3(1., .985, .955))); o = vec4(col, 1.); }`;

const TIER = [{ dpr: 1, px: 0.9e6, parts: 1100, ps: 0.75 }, { dpr: 2, px: 1.7e6, parts: 2600, ps: 0.7 }, { dpr: 2, px: 3.0e6, parts: 5200, ps: 0.75 }];
const ACTS = { slime: { hit: 'swing', many: 'spit' }, knight: { hit: 'swing' }, swarm: { hit: 'swing', many: 'rain', swell: 'plate' }, monk: { hit: 'swing', erase: 'erase' }, echo: { hit: 'roar', copy: 'roar' }, king: { hit: 'swing', quiet: 'quiet', many: 'spew' } };

export class Stage {
  constructor(canvas, { quality = null, calm = false } = {}) {
    this.canvas = canvas; this.calm = calm; this.shakeOn = true;
    const phone = matchMedia('(pointer: coarse)').matches;
    this.q = quality === null ? (phone ? 1 : 2) : quality; this.auto = quality === null;
    this.t = 0; this.view = { foe: { x: 0, y: 0, h: 100 }, mist: [1e5, 1e5 + 1], mistK: 0 };
    this.scene = { id: null }; this.cam = { x: 0, y: 0 }; this.mouse = [0, 0];
    this.fx = { flash: 0, bleach: 0, flashC: [0, 0, 0], flashP: [0, 0], flashR: 300, hurt: 0, peril: 0, hush: 0, toHush: 0, rip: 0, ripT: 0, ripP: [0, 0], erase: 0, eraseP: [0, 0], shake: 0, sx: 0, sy: 0, dim: 0, toDim: 0, palm: 0 };
    this.wipe = 1; this.wipeC = [0, 0]; this.words = ['말']; this.banned = []; this.foe = null; this.foeId = null; this.tex = {}; this.todo = []; this.amb = null; this.ambT = 0; this.frames = []; this.dead = false;
    this.lost = (e) => { e.preventDefault(); this.dead = true; };
    this.back = () => { this.dead = false; this.boot(); this.resize(); const id = this.foeId, s = this.scene; this.tex = {}; this.foe = null; if (s.id) this.load(s.need || []).catch(() => {}); if (id) this.setFoe(id).then(() => { this.fs.show = 1; }).catch(() => {}); };
    canvas.addEventListener('webglcontextlost', this.lost); canvas.addEventListener('webglcontextrestored', this.back);
    this.fs = this.freshState();
    this.boot(); this.resize();
  }
  boot() {
    const c = this.c = new Core(this.canvas);
    if (!c.float) throw new Error('no float target');
    this.fluid = new Fluid(c); this.parts = new Parts(c, TIER[this.q].parts); this.script = new Script(c);
    this.pSprite = c.program(SPRITE_VS, SPRITE_FS); this.pCopy = c.program(VS, COPY_FS); this.pPaper = c.program(VS, PAPER_FS);
    this.glyph = null; this.paper = null; this.tScene = this.tPrev = this.tParts = this.tSolid = null; this.ms = null;
    loadImage(art('paper.webp')).then((im) => { this.paper = c.image(im, { repeat: true }); }).catch(() => {});
    this.setWords(this.words, this.banned);
  }
  freshState() { return { show: 0, toShow: 0, showRate: 0.8, flash: 0, hurt: 0, hurtT: 9, hx: 0.5, hy: 0.5, sx: 0, sy: 0, vx: 0, vy: 0, crush: 0, guard: 0, toGuard: 0, act: { name: null, t: 0, dur: 1 } }; }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, T = TIER[this.q];
    if (!w || !h) return;
    let r = Math.min(T.dpr, window.devicePixelRatio || 1); if (w * h * r * r > T.px) r = Math.sqrt(T.px / (w * h));
    this.w = w; this.h = h; this.r = r; this.canvas.width = Math.round(w * r); this.canvas.height = Math.round(h * r);
    const c = this.c, W = this.canvas.width, H = this.canvas.height;
    for (const k of ['tScene', 'tPrev', 'tParts', 'tSolid']) c.free(this[k]);
    this.tScene = c.target(W, H); this.tPrev = c.target(W, H); this.tParts = c.target(W * T.ps, H * T.ps, 'rgba16f'); this.tSolid = c.target(W, H);
    this.multi(W, H); this.fluid.resize(w, h, this.q); this.wipe = 1;
  }
  multi(W, H) { // 입체로 만드는 적은 계단이 안 보이게 여러 번 찍는다
    const gl = this.c.gl; if (this.ms) { gl.deleteFramebuffer(this.ms.fb); gl.deleteRenderbuffer(this.ms.rb); gl.deleteRenderbuffer(this.ms.db); }
    const n = Math.min(this.q > 0 ? 4 : 2, gl.getParameter(gl.MAX_SAMPLES)), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(), db = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
    gl.bindRenderbuffer(gl.RENDERBUFFER, db); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT16, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.ms = { fb, rb, db, w: W, h: H, depth: true };
  }
  async load(names) { await Promise.all(names.map(async (n) => { if (this.tex[n]) return; const im = await loadImage(art(n + '.webp')); if (!this.tex[n]) this.tex[n] = this.c.image(im); })); }
  // 적의 몸과 흩날리는 글자에 쓸 글자들. 내가 쓴 문장의 글자를 넣으면 활자 떼가 그 글자를 달고 나온다
  setWords(list, banned = []) {
    const ban = banned.slice(0, 3); this.banned = ban; this.words = list; const cells = []; this.cellOf = {};
    for (const w of ban) { this.cellOf[w] = [...w].slice(0, 6).map((ch) => { cells.push(ch); return cells.length - 1; }); }
    for (const ch of list) { if (cells.length >= 64) break; if (ch.trim()) cells.push(ch); }
    const old = this.glyph; this.glyph = sheet(this.c, cells); if (old) this.c.free(old);
  }
  cell(word, j) { const a = this.cellOf[word]; return a && j < a.length ? a[j] : -1; }

  // ── 장면 ──
  async setScene(id, opt = {}) {
    const need = { title: ['foe/tower', 'foe/city', 'foe/pole'], map: ['foe/tower', 'foe/city'] }[id] || (opt.bg ? ['bg/' + opt.bg] : []);
    try { await this.load(need); } catch (e) { /* 그림이 없어도 놀이는 이어진다 */ }
    if (this.scene.id && !opt.cut) { this.snap(); this.wipe = 0; this.wipeC = opt.from || [this.w / 2, this.h * 0.45]; }
    for (let i = 0; i < this.parts.n; i++) { const f = this.parts.fl[i]; if (f && f.rise) { this.parts.fl[i] = null; this.parts.ttl[i] = this.parts.life[i] + 0.6; this.parts.vy[i] = -20; } }
    this.fluid.quick = 0.9; this.scene = { id, need, t: 0, ...opt }; this.amb = opt.amb === undefined ? { title: 'rise', map: 'mote' }[id] || 'mote' : opt.amb;
  }
  snap() { const c = this.c, gl = c.gl; gl.disable(gl.BLEND); c.draw(this.pCopy, { uTex: this.tScene }, this.tPrev); }
  // 그림 한 장. x, y, w, h는 화면 좌표, fade는 [왼, 오른, 위, 아래] 가장자리를 물에 푸는 폭
  sprite(name, x, y, w, h, { mul = 1, cov = 1, fade = [0, 0, 0, 0], fog = 0, uv = [0, 0, 1, 1], show = 1 } = {}) {
    const t = this.tex[name]; if (!t) return;
    this.c.draw(this.pSprite, { uTex: t, uRect: [x, y, w, h], uUv: uv, uSize: [this.w, this.h], uFade: fade, uMul: mul, uCov: cov, uFog: fog, uT: this.t, uShow: show });
  }
  drawScene() {
    const s = this.scene, W = this.w, H = this.h, px = this.cam.x, py = this.cam.y;
    if (s.id === 'title') {
      const g = s.g || { cx: W / 2, base: H, th: H, cw: W }, C = ART.city, ch = g.cw * C.h / C.w, tw = g.th * ART.tower.w / ART.tower.h;
      this.sprite('foe/tower', g.cx - tw / 2 + px * 0.5, g.base - g.th + py * 0.4, tw, g.th, { fog: 0.30, fade: [10, 10, 0, 40], mul: 0.94 });
      const cx = g.cx - g.cw / 2 + px * 1.4, cy = g.base - ch * (g.sink || 0.80) + py, co = { fog: 0.16, fade: [0, 0, 0, 30], show: s.show === undefined ? 1 : s.show }; this.sprite('foe/city', cx, cy, g.cw, ch, co);
      if (cx > 0) { const pw = ch * ART.city_pole.w / ART.city_pole.h; this.sprite('foe/city', cx - g.cw + 1, cy, g.cw, ch, { ...co, uv: [1, 0, -1, 1] }); this.sprite('foe/pole', cx - pw / 2, cy, pw, ch, { ...co, fog: 0 }); } // 왼쪽이 비면 거울처럼 잇고, 이은 자리에 전봇대를 세운다
    } else if (s.id === 'map') {
      const g = s.g, tw = g.th * ART.tower.w / ART.tower.h, C = ART.city, cw = Math.max(W * 1.15, tw * 2.6), ch = cw * C.h / C.w;
      this.sprite('foe/tower', g.cx - tw / 2 + px * 0.3, g.top + py * 0.3, tw, g.th, { fog: 0.20, mul: 0.96 });
      this.sprite('foe/city', g.cx - cw / 2 + px, g.top + g.th * 0.985 - ch * (g.sink || 0.52), cw, ch, { fog: 0.2 });
    } else if (s.bg) {
      const B = ART['bg_' + s.bg], g = s.g || { x: 0, y: 0, w: W, h: H }, k = Math.max(g.w / B.w, g.h / B.h) * 1.04, w = B.w * k, h = B.h * k, soft = g.h < H - 4 ? Math.min(150, g.h * 0.3) : 0, side = g.w < W - 4 ? Math.min(160, g.w * 0.3) : 0;
      const ox = (g.w - w) * (s.px === undefined ? 0.5 : s.px) + px * 0.6, oy = (g.h - h) * (s.py === undefined ? 0.5 : s.py) + py * 0.5, uv = [-ox / w, -oy / h, g.w / w, g.h / h];
      this.sprite('bg/' + s.bg, g.x, g.y, g.w, g.h, { uv, mul: s.mul || 0.92, fade: [0, side, 0, soft], fog: s.fog === undefined ? 0.18 : s.fog });
    }
    if (s.extra) s.extra(this);
  }

  // ── 적 ──
  async setFoe(id) {
    this.foeId = id; if (!id) { this.foe = null; return; }
    const f = makeFoe(this.c, id, this.q); if (f.load) await f.load(); if (id === 'king') await this.load(['foe/palm_palm']);
    if (this.foeId !== id) return; this.foe = f; this.fs = this.freshState(); this.parts.flights.length = 0;
  }
  foeIn(rate = 0.75) { this.fs.show = 0; this.fs.toShow = 1; this.fs.showRate = rate; const a = this.view.foe; if (this.foe) for (const p of this.foe.points(this.q * 60 + 40, a)) this.parts.add({ x: p[0] + (Math.random() - 0.5) * 160, y: p[1] - 40 - Math.random() * 120, vx: 0, vy: 30, ttl: 0.7 + Math.random() * 0.7, size: 1 + Math.random() * 3, grav: 60, col: INK, delay: Math.random() * 0.5 }); }
  foeAct(sp, hits = 1, dur = 1.05) { const A = ACTS[this.foeId] || {}; const n = (sp && A[sp]) || (hits > 1 && A.many) || A.hit; this.fs.act = { name: n, t: 0, dur }; if (this.foeId === 'king' && n === 'swing') this.fx.palm = 0.0001; if (n === 'spew') this.spew(); return n; }
  // 적이 맞았다: x, y는 화면 자리
  foeHurt(k, x, y) { const s = this.fs, b = this.foe && this.foe.box ? this.foe.box(this.view.foe) : null; s.hurt = clamp(k, 0.25, 1.5); s.hurtT = 0; s.flash = 1; if (b) { s.hx = clamp((x - b[0]) / b[2], 0.1, 0.9); s.hy = clamp((y - b[1]) / b[3], 0.1, 0.9); } s.vx += (Math.random() < 0.5 ? -1 : 1) * 260 * k; s.vy -= 120 * k; s.crush = Math.min(1, k * 0.8); }
  foeDie() {
    const a = this.view.foe, king = this.foeId === 'king'; if (this.foe) this.foe.points(this.q > 1 ? 1500 : this.q ? 800 : 300, a).forEach((p, i) => { const dx = p[0] - a.x, up = 60 + Math.random() * 240, g = i % 5 === 0; this.parts.add({ x: p[0], y: p[1], vx: dx * 0.9 + (Math.random() - 0.5) * 120, vy: -up * (king ? 1.5 : 0.7), drag: 0.7, grav: king ? -30 : 190, ttl: 1.2 + Math.random() * (king ? 2.6 : 1.3), size: g ? 7 + Math.random() * 8 : 1.4 + Math.random() * 4.4, shape: g ? 4 + ((Math.random() * 64) | 0) : 0, spin: g ? (Math.random() - 0.5) * 3 : 0, sway: 160, col: INK, delay: Math.random() * 0.55 }); });
    for (let i = 0; i < 9; i++) this.fluid.splat(a.x + (Math.random() - 0.5) * a.h * 0.6, a.y - Math.random() * a.h * 0.8, a.h * 0.10, { push: 130, dye: INK.map((v) => v * 0.16) });
    this.fs.toShow = 0; this.fs.showRate = king ? 0.45 : 0.85;
  }
  spew() { const m = this.foe.mouth(this.view.foe); for (let i = 0; i < (this.q ? 90 : 40); i++) { const a = Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 260 + Math.random() * 520; this.parts.add({ x: m[0], y: m[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.5, ttl: 0.9 + Math.random() * 0.7, size: 10 + Math.random() * 16, grow: 14, shape: 4 + ((Math.random() * 64) | 0), spin: (Math.random() - 0.5) * 5, col: INK, delay: 0.25 + Math.random() * 0.5 }); } }

  // ── 연출 ──
  shake(p) { if (this.shakeOn && !this.calm) this.fx.shake = Math.min(20, this.fx.shake + p); }
  flash(el, x, y, p = 1) { const f = this.fx; f.flash = 0.42 * p; f.bleach = (el === 'light' ? 0.95 : 0.4) * p; f.flashC = PIG[el] || INK; f.flashP = [x, y]; f.flashR = 210 + 170 * p; }
  // 주문이 닿았다
  impact(el, x, y, p = 1) {
    this.parts.burst(el, x, y, p, this.q > 1 ? 1 : this.q ? 0.6 : 0.3); this.flash(el, x, y, p); const c = PIG[el] || INK, R = Math.random;
    for (let i = 0; i < 5 + p * 4; i++) { const a = R() * 6.283, d = R() * 70 * p; this.fluid.splat(x + Math.cos(a) * d, y + Math.sin(a) * d, 24 + R() * 44 * p, { vx: Math.cos(a) * 260 * p, vy: Math.sin(a) * 260 * p - (el === 'fire' ? 260 : el === 'earth' ? -160 : 0), dye: c.map((v) => v * (0.5 + 0.35 * p)) }); }
    this.fluid.splat(x, y, 90 * p, { push: 520 * p });
  }
  ripple(x, y, k = 8) { if (this.calm) return; const f = this.fx; f.rip = k; f.ripT = 0; f.ripP = [x, y]; }
  eraser() { this.fx.erase = 0.0001; this.fx.eraseP = [this.w / 2, this.h * 0.62]; }
  hurt(k) { this.fx.hurt = Math.min(1.5, this.fx.hurt + 0.35 + k * 0.9); this.shake(4 + 10 * k); const R = Math.random; for (let i = 0; i < 3 + k * 5; i++) { const x = R() * this.w, y = this.h * (0.55 + R() * 0.45); this.fluid.splat(x, y, 14 + R() * 38, { vx: (R() - 0.5) * 300, vy: 200, dye: INK.map((v) => v * 0.45) }); } }
  aura(kind, x, y, k = 1) { // 나를 감싸는 것: 방어, 회복
    const R = Math.random, c = kind === 'heal' ? PIG.light : INK, n = this.q ? 46 : 20;
    for (let i = 0; i < n * k; i++) { const a = R() * 6.283, r = 60 + R() * 90; if (kind === 'heal') this.parts.add({ x: x + Math.cos(a) * r * 1.6, y: y + 30 + R() * 40, vy: -40 - R() * 110, drag: 0.4, ttl: 0.8 + R() * 0.9, size: 1.6 + R() * 3.4, sway: 120, col: c, delay: R() * 0.3 }); else this.parts.add({ x: x + Math.cos(a) * r * 1.8, y: y + Math.sin(a) * r * 0.4, vx: -Math.sin(a) * 240, vy: Math.cos(a) * 60, drag: 1.5, ttl: 0.5 + R() * 0.5, size: 3 + R() * 4, shape: 1, str: 5 + R() * 5, col: c, al: 0.8, delay: R() * 0.12 }); }
  }
  // ── 주문: 쓰고, 번지고, 부서져 날아간다 ──
  write(text, box, o = {}) { return this.script.write(text, box, o); }
  // 해석을 기다리는 동안: 먹이 종이에 스며 번졌다 모였다 한다
  soak(s, on = true) { s.soak = on; if (!on) { s.toBleed = 0; s.rate = 4; } }
  launch(s, { el, to, power = 1, self = false, dur = 0.92, hit }) {
    const n = Math.min([420, 1200, 2600][this.q], 260 + s.n * 150), pts = s.sample(n), c = PIG[el] || INK; s.soak = false;
    this.parts.flight(pts, { el, tx: to[0], ty: to[1], self, spread: self ? 90 : 34 + 26 * power, dur, cx: s.cx, cy: s.cy, size: clamp(s.size * 0.034, 1.5, 4.2), hit: () => { if (!self) this.impact(el, to[0], to[1], power); if (hit) hit(); } });
    for (let i = 0; i < Math.min(16, 5 + s.n); i++) { const p = pts[(Math.random() * pts.length) | 0]; if (p) this.fluid.splat(p[0], p[1], s.size * (0.16 + Math.random() * 0.2), { vx: (to[0] - p[0]) * 0.5, vy: (to[1] - p[1]) * 0.5, dye: c.map((v) => v * 0.30) }); }
    s.toBleed = 0.6; s.rate = 9; s.toGone = 1; s.goneRate = 3.4;
  }
  async cast(text, box, o) { // 한 번에: 쓰기 → 번짐 → 날아가기. 닿으면 끝난다
    const s = this.write(text, box, { speed: o.speed || 0.022, max: o.max || 84, veil: o.veil === undefined ? 0.75 : o.veil, halo: o.halo === undefined ? 0.5 : o.halo }); this.after(s.time * 0.7, () => { s.toBleed = 0.42; s.rate = 5; });
    await this.wait(s.time + 0.14); if (o.onLaunch) o.onLaunch(); await new Promise((ok) => { let done = false; const fin = () => { if (!done) { done = true; ok(); } }; this.launch(s, { ...o, hit: fin }); setTimeout(fin, 3200); });
  }
  // 무대 시계로 세는 기다림. 화면이 멈춰 있어도 게임이 서지 않게 실제 시계로도 센다
  after(sec, fn) { this.todo.push({ t: this.t + sec, fn }); }
  wait(sec) { return new Promise((ok) => { let done = false; const fin = () => { if (!done) { done = true; ok(); } }; this.after(sec, fin); setTimeout(fin, sec * 1000 + (this.dead || document.hidden ? 0 : 900)); }); }
  // 점 하나에서 빛깔이 피어난다 (버튼, 해석 결과)
  bloom(el, x, y, r = 40, k = 1) { const c = PIG[el] || INK; for (let i = 0; i < 6; i++) { const a = Math.random() * 6.283; this.fluid.splat(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * (0.35 + Math.random() * 0.5), { vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, dye: c.map((v) => v * 0.34 * k) }); } }

  ambient(dt) {
    const a = this.amb, R = Math.random; if (!a || a === 'none') return; this.ambT -= dt; if (this.ambT > 0) return;
    if (a === 'rise') { // 도시의 말이 탑 꼭대기로 빨려 올라간다
      const g = this.scene.g || {}, k = this.q ? 0.10 : 0.22; this.ambT = k; const h = g.th || this.h, y0 = (g.base || this.h) - h * 0.10, y1 = (g.base || this.h) - h * 0.90;
      this.parts.add({ x: g.cx || this.w / 2, y: y0, size: 7 + R() * 9, shape: 4 + ((R() * 64) | 0), ttl: 11 + R() * 5, flight: { rise: true, cx: g.cx || this.w / 2, y0: y0 + R() * h * 0.10, y1, r0: Math.min(this.w * 0.55, h * 0.42), r1: h * 0.022 }, ox: R() * 6.283, oy: 0.6 + R() * 0.5, al: 0.9 });
    } else if (a === 'mote') { this.ambT = 0.30; this.parts.add({ x: R() * this.w, y: R() * this.h * 0.8, vx: 6 + R() * 12, vy: -4 - R() * 8, ttl: 5 + R() * 5, size: 0.6 + R() * 1.5, sway: 16, col: INK, al: 0.35 }); }
    else if (a === 'type') { this.ambT = 0.55; this.parts.add({ x: R() * this.w, y: -20, vx: (R() - 0.5) * 16, vy: 22 + R() * 26, ttl: 9, size: 6 + R() * 7, shape: 4 + ((R() * 64) | 0), spin: (R() - 0.5) * 0.8, sway: 30, col: INK, al: 0.4 }); }
    else if (a === 'leaf') { this.ambT = 0.5; this.parts.add({ x: this.w * R(), y: -14, vx: 12 + R() * 20, vy: 26 + R() * 26, ttl: 9, size: 4 + R() * 5, shape: 3, spin: (R() - 0.5) * 2.4, sway: 90, col: INK, al: 0.55 }); }
  }
  step(dt) {
    this.t += dt; const f = this.fx, s = this.fs, E = Math.exp; this.scene.t = (this.scene.t || 0) + dt;
    if (this.wipe < 1) this.wipe = Math.min(1, this.wipe + dt / (this.calm ? 0.35 : 1.15));
    f.flash *= E(-dt * 3.4); f.bleach *= E(-dt * 3); f.hurt += (f.peril - f.hurt) * (1 - E(-dt * 2.6)); f.hush += (f.toHush - f.hush) * (1 - E(-dt * 3.2)); f.dim += (f.toDim - f.dim) * (1 - E(-dt * 5)); f.shake *= E(-dt * 7.5);
    f.sx = f.shake > 0.1 ? (Math.random() - 0.5) * f.shake * 2 : 0; f.sy = f.shake > 0.1 ? (Math.random() - 0.5) * f.shake * 2 : 0;
    if (f.rip > 0) { f.ripT += dt; if (f.ripT > 1.6) f.rip = 0; } if (f.erase > 0) { f.erase += dt * 2.6; if (f.erase > 2) f.erase = 0; } if (f.palm > 0) { f.palm += dt / 1.15; if (f.palm >= 1) f.palm = 0; }
    s.flash *= E(-dt * 9); s.hurtT += dt; s.hurt *= E(-dt * 1.6); s.crush *= E(-dt * 7); s.guard += (s.toGuard - s.guard) * (1 - E(-dt * 7)); if (s.show !== s.toShow) s.show = s.show < s.toShow ? Math.min(s.toShow, s.show + dt * s.showRate) : Math.max(s.toShow, s.show - dt * s.showRate);
    s.vx += (-s.sx * 190 - s.vx * 13) * dt; s.vy += (-s.sy * 190 - s.vy * 13) * dt; s.sx += s.vx * dt; s.sy += s.vy * dt; if (s.act.name) { s.act.t += dt / s.act.dur; if (s.act.t >= 1) s.act = { name: null, t: 0, dur: 1 }; }
    const k = 1 - E(-dt * 2.5), m = this.calm ? 0 : 1; this.cam.x += (this.mouse[0] * -9 * m - this.cam.x) * k; this.cam.y += (this.mouse[1] * -5 * m - this.cam.y) * k;
    for (let i = this.todo.length - 1; i >= 0; i--) if (this.todo[i].t <= this.t) { const j = this.todo.splice(i, 1)[0]; j.fn(); }
    for (const w of this.script.live) if (w.soak) { w.toBleed = 0.22 + 0.16 * Math.sin(w.t * 2.6); w.rate = 2.2; if (Math.random() < dt * 7) { const p = w.list[(Math.random() * w.n) | 0]; if (p) this.fluid.splat(p.x + (Math.random() - 0.5) * w.size * 0.6, p.y + (Math.random() - 0.5) * w.size * 0.6, w.size * (0.10 + Math.random() * 0.16), { vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, dye: INK.map((v) => v * 0.10) }); } }
    this.ambient(dt); this.script.step(dt); this.parts.step(dt, this.fluid); this.fluid.step(dt);
  }
  render(dt = 0) {
    const c = this.c, gl = c.gl, f = this.fx, size = [this.w, this.h]; if (!this.paper || !this.tScene) return;
    const ctx = { dt, t: this.t, size, anchor: this.view.foe, state: this.fs, glyph: this.glyph, banned: this.banned, cell: (w, j) => this.cell(w, j), q: this.q, pxr: this.r }; const seen = this.foe && (this.fs.show > 0 || this.fs.toShow > 0);
    if (seen && this.foe.solid) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.fb); gl.viewport(0, 0, this.ms.w, this.ms.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.foe.draw(ctx); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.tSolid.fb); gl.blitFramebuffer(0, 0, this.ms.w, this.ms.h, 0, 0, this.ms.w, this.ms.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
    c.clear(this.tScene); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.drawScene();
    if (seen) { if (this.foe.solid) c.draw(this.pCopy, { uTex: this.tSolid }); else this.foe.draw(ctx); }
    if (f.palm > 0 && this.tex['foe/palm_palm']) this.palm(f.palm); this.script.draw(size, this.t); gl.disable(gl.BLEND);
    this.parts.draw(size, this.glyph, this.tParts);
    c.draw(this.pPaper, { uScene: this.tScene, uPrev: this.tPrev, uDye: this.fluid.d.a, uParts: this.tParts, uPaper: this.paper, uSize: size, uShake: [f.sx, f.sy], uWipe: this.wipe, uWipeC: this.wipeC, uT: this.t, uFlash: f.flash, uBleach: f.bleach, uFlashC: f.flashC, uFlashP: f.flashP, uFlashR: f.flashR, uMist: this.view.mistK, uMistY: this.view.mist, uHurt: f.hurt, uHush: f.hush, uDim: f.dim, uRip: f.rip, uRipT: f.ripT, uRipP: f.ripP, uErase: [f.eraseP[0], f.eraseP[1], Math.min(170, this.h * 0.16), f.erase] }, null);
  }
  palm(t) { // 손바닥이 화면을 덮는다
    const P = ART.palm_palm, a = sm(0, 0.40, t), b = sm(0.62, 1, t), h = this.h * lerp(0.75, 1.5, a), w = h * P.W / P.H, x = this.w * 0.5 - w * 0.5, y = lerp(-h, this.h * 0.52 - h * 0.60, a) - b * this.h * 0.2; this.sprite('foe/palm_palm', x + P.x * w, y + P.y * h, P.w * w, P.h * h, { show: 1 - b * 1.02, mul: 1 });
  }
  frame = (now) => {
    if (this.stopped) return; this.raf = requestAnimationFrame(this.frame); if (this.dead || document.hidden) { this.last = now; return; }
    const d = Math.min(0.06, (now - (this.last || now)) / 1000); this.last = now; if (this.slow && (this.skip = !this.skip)) { this.debt = d; return; } const dt = Math.min(0.06, d + (this.debt || 0)); this.debt = 0;
    if (this.canvas.clientWidth !== this.w || this.canvas.clientHeight !== this.h) { this.resize(); if (this.onresize) this.onresize(); }
    try { this.step(dt); this.render(dt); } catch (e) { if (!this.bad) { this.bad = true; console.error(e); } }
    if (this.auto && d > 0) this.tune(d);
  };
  tune(d) { // 버거우면 화질을 낮춘다
    this.frames.push(d); if (this.frames.length < 50) return; const m = this.frames.slice().sort((a, b) => a - b)[25]; this.frames = [];
    if (m > 0.027 && this.q > 0) { this.q -= 1; this.parts.setMax(TIER[this.q].parts); this.resize(); } else if (m > 0.05) this.slow = true;
  }
  start() { this.stopped = false; this.last = 0; if (!this.raf) this.raf = requestAnimationFrame(this.frame); }
  stop() { this.stopped = true; cancelAnimationFrame(this.raf); this.raf = 0; }
  run(sec, fps = 30) { const n = Math.round(sec * fps); for (let i = 0; i < n; i++) { this.step(1 / fps); if (n - i <= 14) this.render(1 / fps); } } // 확인용: 시간을 건너뛴다
}
export { bump, sm };
