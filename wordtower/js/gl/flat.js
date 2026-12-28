// WebGL을 쓸 수 없는 기기를 위한 무대. 같은 그림을 2D 캔버스에 그린다. 물감은 번지는 대신 얼룩으로 피고, 입자는 적게 난다.
// stage.js와 이름이 같은 함수와 값을 가져서, 화면 쪽에서는 어느 무대인지 몰라도 된다.
import { loadImage, art } from './core.js';
import { layout, HAND } from './script.js';
import { ART } from '../art.js';
import { EL_HEX } from '../data.js';
import { clamp } from '../util.js';

const R = Math.random, TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), sm = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1));
const PAPER = [238, 231, 217], INK = [22, 20, 19], rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), colOf = (el) => (EL_HEX[el] ? hex(EL_HEX[el]) : INK);
// 적마다 그림이 놓이는 자리(선 자리와 키를 1로 본 값), 몸의 가운데, 입
const FOE = {"slime":{"b":[-0.6,-0.833,1.244,0.92],"c":[0,-0.4],"m":[0,-0.25]},"knight":{"b":[-0.331,-1.179,0.663,1.204],"c":[0,-0.44],"m":[0,-0.62]},"swarm":{"b":[-1.023,-0.888,2.029,0.915],"c":[0,-0.58],"m":[0,-0.74]},"echo":{"b":[-0.668,-1.319,1.337,1.432],"c":[0,-0.426],"m":[0,-0.253]},"monk":{"b":[-0.429,-1.01,0.801,1.049],"c":[0,-0.512],"m":[0,-0.721]},"king":{"b":[-0.474,-1.01,0.943,1.05],"c":[0,-0.516],"m":[0,-0.771]}};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const store = new Map();
// 그림 파일(붉은 칸 = 먹 농도, 투명도 = 종이를 덮는 정도)을 화면에 바로 얹을 수 있는 그림으로 바꾼다
async function inked(name, most = 1400) {
  if (store.has(name)) return store.get(name); const im = await loadImage(art(name + '.webp')), k = Math.min(1, most / Math.max(im.width, im.height)), c = canvas(im.width * k, im.height * k), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
  const D = g.getImageData(0, 0, c.width, c.height), p = D.data, T = new Float32Array(256); for (let i = 0; i < 256; i++) T[i] = Math.exp(-2.9 * Math.pow(i / 255, 1.3333) * 1.6);
  for (let i = 0; i < p.length; i += 4) { const a = p[i + 3] / 255; if (!a) continue; const t = T[p[i]], A = 1 - t * (1 - a), q = t * a / A, s = (1 - t) / A; for (let j = 0; j < 3; j++) p[i + j] = q * PAPER[j] + s * INK[j]; p[i + 3] = A * 255; }
  g.putImageData(D, 0, 0); store.set(name, c); return c;
}

export class Flat {
  constructor(el, { calm = false } = {}) {
    if (el.parentNode) { const c = el.cloneNode(false); el.replaceWith(c); el = c; } // 이미 WebGL로 한 번 연 캔버스는 2D로 다시 열 수 없다
    this.canvas = el; this.g = el.getContext('2d', { alpha: false }); this.calm = calm; this.shakeOn = true; this.dead = false; this.t = 0; this.mouse = [0, 0]; this.view = { foe: { x: 0, y: 0, h: 100 }, mist: [1e5, 1e5 + 1], mistK: 0 }; this.scene = { id: null };
    this.fx = { toDim: 0, dim: 0, toHush: 0, hush: 0, peril: 0, hurt: 0, shake: 0, erase: 0, palm: 0 }; this.fs = this.fresh(); this.words = ['말']; this.foe = null; this.foeId = null; this.bits = []; this.stains = []; this.live = []; this.todo = []; this.pics = {}; this.fade = 0;
    this.blot = Array.from({ length: 4 }, () => this.makeBlot()); loadImage(art('paper.webp')).then((im) => { const c = canvas(512, 512), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 512, 512); const D = g.getImageData(0, 0, 512, 512), p = D.data; for (let i = 0; i < p.length; i += 4) { const v = p[i] / 255 - 0.5; p[i] = clamp(255 + v * 44, 0, 255); p[i + 1] = clamp(254 + v * 46, 0, 255); p[i + 2] = clamp(252 + v * 52, 0, 255); p[i + 3] = 255; } g.putImageData(D, 0, 0); this.grain = c; this.back = null; }).catch(() => {});
    this.resize();
  }
  fresh() { return { show: 0, toShow: 0, showRate: 0.8, flash: 0, toGuard: 0, guard: 0, sx: 0, vx: 0, sy: 0, vy: 0, act: { name: null, t: 0, dur: 1 } }; }
  makeBlot() { const c = canvas(160, 160), g = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = R() * TAU, d = R() * R() * 52, r = 14 + R() * 26, x = 80 + Math.cos(a) * d, y = 80 + Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(0,0,0,.34)'); q.addColorStop(0.7, 'rgba(0,0,0,.20)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 160, 160); } return c; }
  tinted(el) { const k = 'blot ' + el; if (!store.has(k)) store.set(k, this.blot.map((b) => { const c = canvas(160, 160), g = c.getContext('2d'); g.drawImage(b, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = rgb(colOf(el)); g.fillRect(0, 0, 160, 160); return c; })); return store.get(k); }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; if (!w || !h) return; let r = Math.min(2, window.devicePixelRatio || 1); if (w * h * r * r > 1.5e6) r = Math.sqrt(1.5e6 / (w * h)); this.w = w; this.h = h; this.r = r; this.canvas.width = Math.round(w * r); this.canvas.height = Math.round(h * r); this.back = null; this.shot = null;
    const v = this.vig = canvas(w / 4, h / 4), g = v.getContext('2d'), q = g.createRadialGradient(v.width / 2, v.height / 2, Math.min(v.width, v.height) * 0.38, v.width / 2, v.height / 2, Math.hypot(v.width, v.height) * 0.52); q.addColorStop(0, rgb(INK, 0)); q.addColorStop(1, rgb(INK, 0.9)); g.fillStyle = q; g.fillRect(0, 0, v.width, v.height);
  }
  setWords(list) { this.words = list.length ? list : ['말']; }

  // ── 장면 ──
  async setScene(id, opt = {}) {
    const need = { title: ['foe/tower', 'foe/city', 'foe/pole'], map: ['foe/tower', 'foe/city'] }[id] || (opt.bg ? ['bg/' + opt.bg] : []); await Promise.all(need.map(async (n) => { try { this.pics[n] = await inked(n); } catch (e) { /* 그림이 없어도 놀이는 이어진다 */ } }));
    if (this.scene.id && !opt.cut) { const c = this.shot = canvas(this.canvas.width, this.canvas.height); c.getContext('2d').drawImage(this.canvas, 0, 0); this.fade = 1; } this.scene = { id, ...opt }; this.back = null; this.stains = []; this.amb = opt.amb === undefined ? { title: 'rise' }[id] : opt.amb;
  }
  // 배경과 한지는 자리가 바뀔 때만 다시 그린다
  paint() {
    const s = this.scene, W = this.w, H = this.h, key = JSON.stringify([s.id, s.bg, s.g, W, H]); if (this.back && this.key === key) return this.back; this.key = key; const c = this.back && this.back.width === this.canvas.width && this.back.height === this.canvas.height ? this.back : canvas(this.canvas.width, this.canvas.height), g = c.getContext('2d', { alpha: false }); g.setTransform(this.r, 0, 0, this.r, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = rgb(PAPER); g.fillRect(0, 0, W, H);
    const put = (n, x, y, w, h) => { const im = this.pics[n]; if (im) g.drawImage(im, x, y, w, h); }, P = s.g;
    if (s.id === 'title' && P) { const C = ART.city, ch = P.cw * C.h / C.w, tw = P.th * ART.tower.w / ART.tower.h, x = P.cx - P.cw / 2, y = P.base - ch * (P.sink || 0.8); put('foe/tower', P.cx - tw / 2, P.base - P.th, tw, P.th); put('foe/city', x, y, P.cw, ch); if (x > 0) { const pw = ch * ART.city_pole.w / ART.city_pole.h; g.save(); g.translate(x + 1, 0); g.scale(-1, 1); put('foe/city', 0, y, P.cw, ch); g.restore(); put('foe/pole', x - pw / 2, y, pw, ch); } }
    else if (s.id === 'map' && P) { const tw = P.th * ART.tower.w / ART.tower.h, C = ART.city, cw = Math.max(W * 1.15, tw * 2.6), ch = cw * C.h / C.w; put('foe/tower', P.cx - tw / 2, P.top, tw, P.th); put('foe/city', P.cx - cw / 2, P.top + P.th * 0.985 - ch * (P.sink || 0.52), cw, ch); }
    else if (s.bg && this.pics['bg/' + s.bg]) { const im = this.pics['bg/' + s.bg], b = P || { x: 0, y: 0, w: W, h: H }, k = Math.max(b.w / im.width, b.h / im.height), sw = b.w / k, sh = b.h / k; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) * (s.py === undefined ? 0.5 : s.py), sw, sh, b.x, b.y, b.w, b.h); if (b.h < H - 4) this.wash(g, b.x, b.y + b.h - Math.min(150, b.h * 0.3), b.w, Math.min(150, b.h * 0.3) + 1, 0); if (b.w < W - 4) this.wash(g, b.x + b.w - Math.min(160, b.w * 0.3), b.y, Math.min(160, b.w * 0.3) + 1, b.h, 1); }
    if (this.grain) { g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(this.grain, 'repeat'); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; } this.back = c; return c;
  }
  wash(g, x, y, w, h, side, a = 1) { const q = side ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, rgb(PAPER, 0)); q.addColorStop(1, rgb(PAPER, a)); g.fillStyle = q; g.fillRect(x, y, w, h); }

  // ── 적 ──
  async setFoe(id) {
    this.foeId = id; this.foe = null; if (!id) return; const F = FOE[id], im = await loadImage(art(`flat/${id}.webp`)); if (id === 'king') inked('foe/palm_palm').then((p) => { this.pics.palm = p; }).catch(() => {}); if (this.foeId !== id) return; const at = (p, a) => [a.x + p[0] * a.h, a.y + p[1] * a.h];
    this.foe = { im, box: (a) => [a.x + F.b[0] * a.h, a.y + F.b[1] * a.h, F.b[2] * a.h, F.b[3] * a.h], center: (a) => at(F.c, a), mouth: (a) => at(F.m, a), points: (n, a) => Array.from({ length: n }, () => at([F.b[0] + F.b[2] * (0.2 + 0.6 * R()), F.b[1] + F.b[3] * (0.12 + 0.8 * R())], a)) }; this.fs = this.fresh();
  }
  foeIn(rate = 0.9) { this.fs.show = 0; this.fs.toShow = 1; this.fs.showRate = rate; }
  foeAct(sp, hits = 1, dur = 1.05) { this.fs.act = { name: sp || 'swing', t: 0, dur, hits }; if (this.foeId === 'king' && !sp) this.fx.palm = 0.0001; return this.fs.act.name; }
  foeHurt(k) { const s = this.fs; s.flash = 1; s.vx += (R() < 0.5 ? -1 : 1) * 260 * k; s.vy -= 120 * k; }
  foeDie() { const a = this.view.foe; if (this.foe) for (const p of this.foe.points(this.calm ? 40 : 160, a)) this.bit({ x: p[0], y: p[1], vx: (p[0] - a.x) * 0.9, vy: -40 - R() * 200, ay: 190, ttl: 1.1 + R(), size: 2 + R() * 5, col: INK, ch: R() < 0.2 ? this.word() : null }); this.fs.toShow = 0; }
  spew() { const m = this.foe ? this.foe.mouth(this.view.foe) : [this.w / 2, this.h / 2]; for (let i = 0; i < 26; i++) { const a = Math.PI / 2 + (R() - 0.5) * 2.2, v = 240 + R() * 420; this.bit({ x: m[0], y: m[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: 1 + R() * 0.6, size: 20 + R() * 16, col: INK, ch: this.word(), spin: (R() - 0.5) * 4, delay: R() * 0.4 }); } }
  word() { return this.words[(R() * this.words.length) | 0]; }

  // ── 연출 ──
  bit(o) { if (this.bits.length < 420) this.bits.push({ life: -(o.delay || 0), ang: 0, spin: 0, ax: 0, ay: 0, drag: 0.5, ...o }); }
  stain(el, x, y, r, ttl = 1.7, a = 0.8) { if (this.stains.length > 60) this.stains.shift(); this.stains.push({ im: this.tinted(el)[(R() * 4) | 0], x, y, r, a, t: 0, ttl, ang: R() * TAU }); }
  shake(p) { if (this.shakeOn && !this.calm) this.fx.shake = Math.min(18, this.fx.shake + p); }
  flash(el, x, y, p = 1) { this.stain(el, x, y, 170 + 130 * p, 0.7, 0.5); }
  impact(el, x, y, p = 1) { this.flash(el, x, y, p); const c = colOf(el); for (let i = 0; i < 4 + p * 4; i++) { const a = R() * TAU, d = R() * 90 * p; this.stain(el, x + Math.cos(a) * d, y + Math.sin(a) * d, 40 + R() * 80 * p, 1.4 + R()); } for (let i = 0; i < 16 + 26 * p; i++) { const a = R() * TAU, v = 90 + R() * 420 * p; this.bit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: el === 'fire' ? -120 : el === 'wind' ? 0 : 260, ttl: 0.5 + R() * 0.7, size: 1.5 + R() * 4.5, col: c, long: el === 'wind' || el === 'light' }); } }
  ripple(x, y) { if (this.calm) return; this.rings = this.rings || []; for (let i = 0; i < 3; i++) this.rings.push({ x, y, t: -i * 0.16 }); }
  eraser() { this.fx.erase = 0.0001; }
  hurt(k) { this.fx.hurt = Math.min(1, this.fx.hurt + 0.3 + k * 0.7); this.shake(4 + 10 * k); }
  aura(kind, x, y) { const c = kind === 'heal' ? colOf('light') : INK; for (let i = 0; i < 22; i++) { const a = R() * TAU, r = 60 + R() * 90; if (kind === 'heal') this.bit({ x: x + Math.cos(a) * r * 1.6, y: y + 30 + R() * 40, vy: -40 - R() * 110, vx: 0, ttl: 0.8 + R() * 0.8, size: 2 + R() * 3, col: c }); else this.bit({ x: x + Math.cos(a) * r * 1.8, y: y + Math.sin(a) * r * 0.4, vx: -Math.sin(a) * 240, vy: Math.cos(a) * 60, ttl: 0.5 + R() * 0.4, size: 3, col: c, long: true }); } }
  bloom(el, x, y, r = 40) { for (let i = 0; i < 3; i++) this.stain(el, x + (R() - 0.5) * r, y + (R() - 0.5) * r, r * (0.9 + R() * 0.7), 1.6, 0.6); }

  // ── 붓글씨 ──
  write(text, box, { max, min, vertical, align, speed = 0.05, halo = 0.4 } = {}) {
    const L = layout(text, box, { max, min, vertical, align }), n = L.list.length, avg = (k) => L.list.reduce((t, o) => t + o[k], 0) / Math.max(1, n), s = { ...L, n, t: 0, speed, halo, bleed: 0, toBleed: 0, gone: 0, toGone: 0, rate: 3, goneRate: 2.4, cx: avg('x'), cy: avg('y'), time: n * speed + 0.32, jit: L.list.map((_, i) => (((i * 0.618) % 1) - 0.5) * 0.09), dead: false }; this.live.push(s); return s;
  }
  soak(s, on = true) { s.soak = on; if (!on) s.toBleed = 0; }
  launch(s, { el, to, power = 1, self = false, dur = 0.92, hit }) {
    const c = colOf(el), N = Math.min(this.calm ? 70 : 190, 60 + s.n * 26); s.soak = false; s.toBleed = 0.6; s.toGone = 1; s.goneRate = 3.4; let left = false; const land = () => { if (left) return; left = true; if (!self) this.impact(el, to[0], to[1], power); if (hit) hit(); };
    for (let i = 0; i < N; i++) { const o = s.list[(i * s.n / N) | 0], a = R() * TAU, d = R() * (self ? 80 : 34); if (o) this.bit({ x: o.x + (R() - 0.5) * o.size * 0.7, y: o.y + (R() - 0.5) * o.size * 0.7, size: clamp(s.size * 0.045, 1.6, 4.4) * (0.6 + R()), col: c, ttl: dur * (0.75 + R() * 0.35), delay: R() * 0.24, to: [to[0] + Math.cos(a) * d, to[1] + Math.sin(a) * d], bow: (R() - 0.5) * 220, long: el === 'wind' || el === 'light' }); } this.after(dur * 0.92 + 0.1, land);
  }
  async cast(text, box, o) { const s = this.write(text, box, { speed: o.speed || 0.022, max: o.max || 84, halo: o.halo }); this.after(s.time * 0.7, () => { s.toBleed = 0.42; }); await this.wait(s.time + 0.14); if (o.onLaunch) o.onLaunch(); await new Promise((ok) => { let done = false; const fin = () => { if (!done) { done = true; ok(); } }; this.launch(s, { ...o, hit: fin }); setTimeout(fin, 3200); }); }
  after(sec, fn) { this.todo.push({ t: this.t + sec, fn }); }
  wait(sec) { return new Promise((ok) => { let done = false; const fin = () => { if (!done) { done = true; ok(); } }; this.after(sec, fin); setTimeout(fin, sec * 1000 + (document.hidden ? 0 : 900)); }); }

  step(dt) {
    this.t += dt; const f = this.fx, s = this.fs, k = (r) => 1 - Math.exp(-dt * r); f.dim += (f.toDim - f.dim) * k(5); f.hush += (f.toHush - f.hush) * k(3.2); f.hurt += (f.peril - f.hurt) * k(2.6); f.shake *= Math.exp(-dt * 7.5); if (f.erase > 0) { f.erase += dt * 1.5; if (f.erase > 1) f.erase = 0; } if (f.palm > 0) { f.palm += dt / 1.15; if (f.palm >= 1) f.palm = 0; } this.fade = Math.max(0, this.fade - dt * (this.calm ? 4 : 1.8));
    s.flash *= Math.exp(-dt * 9); s.guard += (s.toGuard - s.guard) * k(7); s.show = s.show < s.toShow ? Math.min(s.toShow, s.show + dt * s.showRate) : Math.max(s.toShow, s.show - dt * s.showRate); s.vx += (-s.sx * 190 - s.vx * 13) * dt; s.vy += (-s.sy * 190 - s.vy * 13) * dt; s.sx += s.vx * dt; s.sy += s.vy * dt; if (s.act.name) { s.act.t += dt / s.act.dur; if (s.act.t >= 1) s.act = { name: null, t: 0, dur: 1 }; }
    for (let i = this.todo.length - 1; i >= 0; i--) if (this.todo[i].t <= this.t) this.todo.splice(i, 1)[0].fn();
    for (const w of this.live) { w.t += dt; if (w.soak) w.toBleed = 0.28 + 0.2 * Math.sin(w.t * 2.6); w.bleed += (w.toBleed - w.bleed) * k(4); if (w.toGone > w.gone) { w.gone = Math.min(1, w.gone + dt * w.goneRate); if (w.gone >= 1) w.dead = true; } } this.live = this.live.filter((w) => !w.dead);
    for (const b of this.bits) { b.life += dt; if (b.life < 0 || b.to) continue; const q = Math.exp(-b.drag * dt); b.vx = (b.vx || 0) * q + b.ax * dt; b.vy = (b.vy || 0) * q + b.ay * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.ang += b.spin * dt; } this.bits = this.bits.filter((b) => b.life < b.ttl); for (const x of this.stains) x.t += dt; this.stains = this.stains.filter((x) => x.t < x.ttl); if (this.rings) { for (const r of this.rings) r.t += dt; this.rings = this.rings.filter((r) => r.t < 0.9); }
    if (this.amb === 'rise' && !this.calm && (this.ambT = (this.ambT || 0) - dt) < 0) { this.ambT = 0.34; const P = this.scene.g || {}, x = P.cx || this.w / 2, side = (R() - 0.5) * this.w * 0.5; this.bit({ x: x + side, y: (P.base || this.h) - R() * this.h * 0.12, vx: -side * 0.12, vy: -34 - R() * 26, drag: 0, ttl: 8, size: 14 + R() * 10, ch: this.word(), col: INK, al: 0.5, spin: (R() - 0.5) * 0.5 }); }
  }
  render() {
    const g = this.g, W = this.w, H = this.h, f = this.fx, sh = f.shake > 0.3 ? f.shake : 0; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(this.paint(), sh ? (R() - 0.5) * sh * 2 : 0, sh ? (R() - 0.5) * sh * 2 : 0); g.setTransform(this.r, 0, 0, this.r, 0, 0);
    if (this.foe && this.fs.show > 0) this.drawFoe(g); if (f.palm > 0 && this.pics.palm) { const P = ART.palm_palm, a = sm(0, 0.4, f.palm), b = sm(0.62, 1, f.palm), h = H * lerp(0.75, 1.5, a), w = h * P.W / P.H; g.globalAlpha = 1 - b; g.drawImage(this.pics.palm, W * 0.5 - w * 0.5 + P.x * w, lerp(-h, H * 0.52 - h * 0.6, a) - b * H * 0.2 + P.y * h, P.w * w, P.h * h); g.globalAlpha = 1; }
    if (this.view.mistK) { const [a, b] = this.view.mist; this.wash(g, 0, a, W, b - a, 0, this.view.mistK); g.fillStyle = rgb(PAPER, this.view.mistK); g.fillRect(0, b, W, H - b); } if (f.dim > 0.01) { g.fillStyle = rgb(PAPER, f.dim); g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'multiply'; for (const s of this.stains) { const p = s.t / s.ttl, r = s.r * (0.6 + 0.5 * Math.min(1, s.t * 3)); g.globalAlpha = s.a * (1 - p) * (1 - p) * (1 - f.hush); g.drawImage(s.im, s.x - r, s.y - r, r * 2, r * 2); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    for (const w of this.live) this.drawText(g, w); this.drawBits(g); if (this.rings) for (const r of this.rings) if (r.t > 0) { g.strokeStyle = rgb(INK, 0.4 * (1 - r.t / 0.9)); g.lineWidth = 6 * (1 - r.t); g.beginPath(); g.arc(r.x, r.y, r.t * 520, 0, TAU); g.stroke(); }
    if (f.erase > 0) { g.save(); g.translate(W / 2, H * 0.62); g.rotate(-0.42); g.fillStyle = rgb(PAPER, 0.85 * (1 - sm(0.7, 1, f.erase))); const b = Math.min(150, H * 0.15); g.fillRect(-W * 0.85, -b, W * 1.7 * sm(0, 0.6, f.erase), b * 2); g.restore(); }
    if (f.hurt > 0.02) { g.globalAlpha = clamp(f.hurt, 0, 0.85); g.drawImage(this.vig, 0, 0, W, H); g.globalAlpha = 1; } if (f.hush > 0.01) { g.fillStyle = `rgba(244,240,233,${0.9 * f.hush})`; g.fillRect(0, 0, W, H); } if (this.fade > 0 && this.shot) { g.globalAlpha = ease(this.fade); g.drawImage(this.shot, 0, 0, W, H); g.globalAlpha = 1; } else this.shot = null;
  }
  drawFoe(g) {
    const s = this.fs, a = this.view.foe, B = this.foe.box(a), t = this.t, A = s.act, u = A.name ? A.t : 0, hop = A.name ? Math.sin(Math.PI * Math.min(1, u * 1.15)) : 0, big = A.name === 'copy' || A.name === 'swing' ? 0.13 : 0.05, br = this.calm ? 0 : Math.sin(t * 1.7) * 0.008, k = 1 + hop * big, jig = A.name && A.hits > 1 ? Math.sin(u * TAU * A.hits) * 10 : 0, px = a.x, py = a.y; g.save();
    g.globalAlpha = clamp(s.show * 1.4, 0, 1) * (1 - s.flash * 0.45); g.translate(px + s.sx + jig, py + s.sy + hop * a.h * 0.04); g.scale(k * (1 - br * 0.6), k * (1 + br)); g.translate(-px, -py); g.drawImage(this.foe.im, B[0], B[1] + (1 - Math.min(1, s.show)) * 22, B[2], B[3]);
    if (s.guard > 0.02) { g.globalAlpha = s.guard * 0.8; g.strokeStyle = rgb(INK); g.lineWidth = 5; g.setLineDash([34, 13]); const c = this.foe.center(a); g.beginPath(); g.ellipse(c[0], c[1], a.h * 0.46, a.h * 0.52, 0, 0, TAU); g.stroke(); } g.restore();
  }
  drawText(g, w) {
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${w.size}px ${HAND}`; const on = 1 - w.gone;
    if (w.halo) for (let i = 0; i < w.n; i++) { const o = w.list[i], p = clamp((w.t - i * w.speed) / 0.2, 0, 1); if (!p) break; const r = o.size * 0.95, q = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, r); q.addColorStop(0, rgb(PAPER, 0.75 * w.halo * p * on)); q.addColorStop(1, rgb(PAPER, 0)); g.fillStyle = q; g.fillRect(o.x - r, o.y - r, r * 2, r * 2); }
    for (let i = 0; i < w.n; i++) { const o = w.list[i], p = clamp((w.t - i * w.speed) / Math.max(0.16, w.speed * 2.2), 0, 1); if (!p) break; g.save(); g.translate(o.x, o.y + o.size * 0.04); g.rotate(w.jit[i]); const z = 1.1 - 0.1 * p + w.gone * 0.12; g.scale(z, z); if (w.bleed > 0.03) { g.globalAlpha = w.bleed * 0.4 * on; g.fillStyle = rgb(INK); for (const [dx, dy] of [[-2, 1], [2, -1], [1, 2]]) g.fillText(o.c, dx * w.bleed * 4, dy * w.bleed * 4); } g.globalAlpha = p * on * (1 - w.bleed * 0.35); g.fillStyle = rgb(INK); g.fillText(o.c, 0, 0); g.restore(); } g.restore();
  }
  drawBits(g) {
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const b of this.bits) {
      if (b.life < 0) continue; const p = b.life / b.ttl; let x = b.x, y = b.y, dx = b.vx || 0, dy = b.vy || 0; if (b.to) { const e = p * p * (3 - 2 * p), nx = b.to[1] - b.y, ny = b.x - b.to[0], L = Math.hypot(nx, ny) || 1, w = Math.sin(Math.PI * e) * b.bow; x = lerp(b.x, b.to[0], e) + nx / L * w; y = lerp(b.y, b.to[1], e) + ny / L * w; dx = b.to[0] - b.x; dy = b.to[1] - b.y; }
      const al = (b.al || 1) * (b.to ? 1 : Math.min(1, (1 - p) * 2.2, p * 8 + 0.2)); g.globalAlpha = al; g.fillStyle = b.to && p < 0.25 ? rgb(INK) : rgb(b.col);
      if (b.ch) { g.save(); g.translate(x, y); g.rotate(b.ang); g.font = `${b.size * 1.6}px ${HAND}`; g.fillText(b.ch, 0, 0); g.restore(); } else if (b.long) { const L = Math.hypot(dx, dy) || 1; g.strokeStyle = g.fillStyle; g.lineWidth = b.size * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x - dx / L * b.size * 6, y - dy / L * b.size * 6); g.stroke(); } else { g.beginPath(); g.arc(x, y, b.size, 0, TAU); g.fill(); }
    } g.restore();
  }
  frame = (now) => {
    if (this.stopped) return; this.raf = requestAnimationFrame(this.frame); if (document.hidden) { this.last = now; return; } const dt = Math.min(0.08, (now - (this.last || now)) / 1000); if (dt < 0.024 && this.last) return; this.last = now; // 1초에 서른 번쯤이면 된다
    if (this.canvas.clientWidth !== this.w || this.canvas.clientHeight !== this.h) { this.resize(); if (this.onresize) this.onresize(); } try { this.step(dt); this.render(); } catch (e) { if (!this.bad) { this.bad = true; console.error(e); } }
  };
  start() { this.stopped = false; this.last = 0; if (!this.raf) this.raf = requestAnimationFrame(this.frame); }
  stop() { this.stopped = true; cancelAnimationFrame(this.raf); this.raf = 0; }
  run(sec, fps = 30) { for (let i = 0; i < sec * fps; i++) this.step(1 / fps); this.render(); }
}
