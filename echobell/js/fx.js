'use strict';
// 그림 불러오기, 효과, 화면 연출
const Img = {
  sheets: [], cache: {}, flash: {}, tint: {},
  load(src) { if (this.cache[src]) return this.cache[src]; const i = new Image(); i.src = src; i.ok = false; i.done = new Promise(r => { i.onload = () => { i.ok = true; r(i); }; i.onerror = () => r(i); }); return this.cache[src] = i; },
  bg(n) { return this.load(`assets/bg/${n}.webp`); }, cg(n) { return this.load(`assets/cg/${n}.webp`); },
  // 맞았을 때 하얗게, 의상 색 바꾸기: 그림마다 한 번만 만들어 둔다
  variant(n, kind) {
    const key = n + '|' + kind; if (this.flash[key]) return this.flash[key]; const a = ATLAS[n], s = this.sheets[a[0]]; if (!s.ok) return null;
    const c = document.createElement('canvas'); c.width = a[3]; c.height = a[4]; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    if (kind === 'white') { x.drawImage(s, a[1], a[2], a[3], a[4], 0, 0, a[3], a[4]); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, a[3], a[4]); }
    else { x.filter = kind; x.drawImage(s, a[1], a[2], a[3], a[4], 0, 0, a[3], a[4]); }
    return this.flash[key] = c;
  },
};
const has = n => !!ATLAS[n];
// 발밑 가운데를 기준으로 그린다. 원본은 모두 왼쪽을 본다.
function spr(c, n, x, y, o = {}) {
  const a = ATLAS[n]; if (!a) return; const s = Img.sheets[a[0]]; if (!s || !s.ok) return;
  let im = s, sx = a[1], sy = a[2]; const v = o.white ? 'white' : o.filter; if (v) { const t = Img.variant(n, v); if (t) { im = t; sx = sy = 0; } }
  const w = a[3], h = a[4], k = o.k || 1, ax = a[5] === undefined ? w / 2 : a[5];
  if (o.a !== undefined) c.globalAlpha = o.a; if (o.add) c.globalCompositeOperation = 'lighter';
  if (!o.rot && !o.sx && !o.sy && k === 1 && !o.flip) c.drawImage(im, sx, sy, w, h, Math.round(x - ax), Math.round(y - h), w, h);
  else { c.save(); c.translate(Math.round(x), Math.round(y - (o.mid ? 0 : 0))); if (o.rot) { c.translate(0, -h / 2 * k); c.rotate(o.rot); c.translate(0, h / 2 * k); } c.scale((o.flip ? -1 : 1) * k * (o.sx || 1), k * (o.sy || 1)); c.drawImage(im, sx, sy, w, h, -ax, -h, w, h); c.restore(); }
  if (o.a !== undefined) c.globalAlpha = 1; if (o.add) c.globalCompositeOperation = 'source-over';
}
// 가운데 기준, 크기를 정해 그리기 (효과용)
function sprC(c, n, x, y, w, h, o = {}) {
  const a = ATLAS[n]; if (!a) return; const s = Img.sheets[a[0]]; if (!s || !s.ok) return;
  c.save(); if (o.add) c.globalCompositeOperation = 'lighter'; c.globalAlpha = o.a === undefined ? 1 : clamp(o.a, 0, 1); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.flip) c.scale(-1, 1); c.drawImage(s, a[1], a[2], a[3], a[4], -w / 2, -h / 2, w, h); c.restore();
}
const glowCache = {};
function glow(col, r = 32) { const k = col + r; if (glowCache[k]) return glowCache[k]; const c = document.createElement('canvas'); c.width = c.height = r * 2; const x = c.getContext('2d'), g = x.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, '#fff'); g.addColorStop(.25, col); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); return glowCache[k] = c; }

const FX = {
  p: [], list: [], nums: [], shake: 0, flash: 0, flashC: '#fff', stop: 0, slow: 0, zoom: 0, lines: 0, low: false, ca: 0,
  clear() { this.p.length = this.list.length = this.nums.length = 0; this.shake = this.stop = this.slow = this.zoom = 0; },
  // 알갱이
  burst(x, y, n, col, o = {}) {
    if (this.low) n = Math.ceil(n * .45); const cap = this.low ? 260 : 700;
    for (let i = 0; i < n && this.p.length < cap; i++) { const a = o.ang === undefined ? rnd(TAU) : o.ang + rnd(-1, 1) * (o.arc || .5), s = rnd(o.s0 || 60, o.s || 320); this.p.push({ x: x + rnd(-1, 1) * (o.r || 4), y: y + rnd(-1, 1) * (o.ry || o.r || 4), vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: o.g === undefined ? 500 : o.g, l: rnd(.3, o.l || .8), t: 0, c: Array.isArray(col) ? pick(col) : col, z: irnd(o.z0 || 2, o.z || 5), k: o.k || 0, d: o.d || 1.5 }); }
  },
  img(s, x, y, w, h, o = {}) { this.list.push(Object.assign({ k: 'img', s, x, y, w, h, t: 0, l: .4, add: 1, a: 1 }, o)); },
  ring(x, y, r, col, o = {}) { this.list.push(Object.assign({ k: 'ring', x, y, r, c: col, t: 0, l: .45, w: 8 }, o)); },
  add(o) { o.t = 0; this.list.push(o); },
  num(x, y, v, kind) { const same = this.nums.filter(n => n.t < .5 && Math.abs(n.x0 - x) < 40).length; this.nums.push({ x: x + rnd(-8, 8), x0: x, y: y - Math.min(same, 7) * 24, v: typeof v === 'number' ? String(Math.max(1, Math.round(v))) : v, k: kind, t: 0 }); if (this.nums.length > 60) this.nums.shift(); },
  hit(x, y, col, big) {
    this.img('fx_boom', x, y, big ? 190 : 96, big ? 190 : 96, { l: .2, rot: rnd(TAU), grow: .5, a: .85 }); this.burst(x, y, big ? 18 : 7, [col, '#fff'], { s: big ? 520 : 320, z: big ? 6 : 4 });
    this.add({ k: 'star', x, y, l: .16, r: big ? 110 : 54, c: col, rot: rnd(TAU) });
  },
  bolt(x, y1, y2, col) { const pts = []; let px = x; for (let y = y1; y < y2; y += 34) { pts.push([px, y]); px += rnd(-26, 26); } pts.push([x, y2]); this.add({ k: 'bolt', pts, c: col, l: .28 }); this.burst(x, y2, 14, [col, '#fff'], { ang: -Math.PI / 2, arc: 1.2, s: 420 }); },
  quake(n) { this.shake = Math.max(this.shake, n); }, white(a = .8, c = '#fff') { this.flash = Math.max(this.flash, a); this.flashC = c; },
  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 28); this.flash = Math.max(0, this.flash - dt * 2.6); this.zoom *= .001 ** dt; this.lines = Math.max(0, this.lines - dt); this.ca = Math.max(0, this.ca - dt * 3);
    let j = 0; for (const p of this.p) { p.t += dt; if (p.t < p.l) { p.vy += p.g * dt; const d = Math.exp(-p.d * dt); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; this.p[j++] = p; } } this.p.length = j;
    j = 0; for (const e of this.list) { e.t += dt; if (e.vx) e.x += e.vx * dt; if (e.vy) e.y += e.vy * dt; if (e.t < e.l) this.list[j++] = e; } this.list.length = j;
    j = 0; for (const e of this.nums) { e.t += dt; if (e.t < 1) this.nums[j++] = e; } this.nums.length = j;
  },
  draw(c) {
    for (const e of this.list) {
      if (e.t < 0) continue; const u = e.t / e.l;
      if (e.k === 'img') { const g = 1 + (e.grow || 0) * ease(u), fd = u < .15 ? u / .15 : 1 - (u - .15) / .85; sprC(c, e.s, e.x, e.y, e.w * g, e.h * g, { a: e.a * (e.hold ? Math.min(1, (1 - u) * 4) : fd), add: e.add, rot: (e.rot || 0) + (e.spin || 0) * e.t, flip: e.flip }); }
      else if (e.k === 'ring') { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - u; c.strokeStyle = e.c; c.lineWidth = Math.max(1, e.w * (1 - u)); c.beginPath(); c.ellipse(e.x, e.y, e.r * ease(u), e.r * ease(u) * (e.flat || 1), 0, 0, TAU); c.stroke(); c.restore(); }
      else if (e.k === 'star') { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(e.x, e.y); c.rotate(e.rot); c.fillStyle = e.c; const r = e.r * (1 - u * .6), w = 5 * (1 - u); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 4); const q = i % 2 ? r * .5 : r; c.fillRect(-q, -w / 2, q * 2, w); } c.restore(); }
      else if (e.k === 'bolt') { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - u; c.lineJoin = 'bevel'; for (const [w, col] of [[16, e.c], [5, '#fff']]) { c.strokeStyle = col; c.lineWidth = w * (1 - u * .6); c.beginPath(); e.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } c.restore(); }
      else if (e.k === 'beam') { c.save(); c.globalCompositeOperation = 'lighter'; const w = e.w * (u < .2 ? u / .2 : 1 - (u - .2) / .8); const g = c.createLinearGradient(e.x - w / 2, 0, e.x + w / 2, 0); g.addColorStop(0, 'transparent'); g.addColorStop(.5, e.c); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(e.x - w / 2, e.y1, w, e.y2 - e.y1); c.fillStyle = '#fff'; c.globalAlpha = .7 * (1 - u); c.fillRect(e.x - w / 10, e.y1, w / 5, e.y2 - e.y1); c.restore(); }
      else if (e.k === 'ghost') spr(c, e.s, e.x, e.y, { flip: e.flip, a: (1 - u) * .5, filter: e.f, add: 1 });
      else if (e.k === 'soul') { if (e.a0 === undefined) { e.a0 = rnd(TAU); e.r0 = rnd(50, 130); } const q = G.p, v = ease(Math.min(1, u * 2)), z = u * u, x = lerp(e.x + Math.cos(e.a0) * e.r0 * v, q.x, z), y = lerp(e.y + Math.sin(e.a0) * e.r0 * v, q.y - 34, z); c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(glow('#b48aff'), x - 14, y - 14, 28, 28); c.restore(); if (Math.random() < .5) this.burst(x, y, 1, '#b48aff', { s: 20, g: 0, l: .35 }); }
      else if (e.k === 'text') { c.save(); c.globalAlpha = u < .7 ? 1 : (1 - u) / .3; c.font = `bold ${e.z || 22}px Galmuri`; c.textAlign = 'center'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#20162e'; const y = e.y - 26 * ease(u); c.strokeText(e.s, e.x, y); c.fillStyle = e.c; c.fillText(e.s, e.x, y); c.restore(); }
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const p of this.p) { const u = 1 - p.t / p.l; if (p.k) { c.globalAlpha = u; const g = glow(p.c), r = p.z * 5; c.drawImage(g, p.x - r / 2, p.y - r / 2, r, r); } else { c.globalAlpha = Math.min(1, u * 1.6); c.fillStyle = p.c; const z = Math.max(1, Math.round(p.z * u)); c.fillRect(Math.round(p.x), Math.round(p.y), z, z); } }
    c.restore();
  },
  // 한 글자씩 쌓이며 튀어 오르는 피해 숫자
  digits: {},
  digit(ch, k) {
    const key = ch + k; if (this.digits[key]) return this.digits[key]; const st = { n: [30, '#ffe97a', '#ff8a1e', '#5a1a00'], c: [40, '#ffd9f2', '#ff3d8a', '#4a0030'], p: [28, '#e8d0ff', '#8a4dff', '#22004a'], h: [26, '#e6ffd0', '#4fd66a', '#0c3a18'], b: [36, '#fff', '#5ce1ff', '#003a5a'] }[k];
    const c = document.createElement('canvas'), z = st[0]; const x = c.getContext('2d'); x.font = `bold ${z}px Galmuri`; const w = Math.ceil(x.measureText(ch).width) + 10; c.width = w; c.height = z + 14; x.font = `bold ${z}px Galmuri`; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = st[3]; x.strokeText(ch, 5, c.height / 2); x.lineWidth = 3; x.strokeStyle = '#fff'; x.strokeText(ch, 5, c.height / 2); const g = x.createLinearGradient(0, 6, 0, z + 6); g.addColorStop(0, st[1]); g.addColorStop(.55, st[2]); g.addColorStop(1, st[2]); x.fillStyle = g; x.fillText(ch, 5, c.height / 2); return this.digits[key] = c;
  },
  drawNums(c) {
    for (const e of this.nums) {
      const u = e.t, y = e.y - 46 * ease(Math.min(1, u * 1.8)), pop = u < .1 ? 1.7 - u * 7 : 1; c.globalAlpha = u > .7 ? (1 - u) / .3 : 1; const im = [...e.v].map(d => this.digit(d, e.k)); let w = im.reduce((s, i) => s + i.width - 9, 0), x = -w / 2; c.save(); c.translate(e.x, y); c.scale(pop, pop);
      im.forEach((d, i) => { c.drawImage(d, Math.round(x), (i % 2 ? 3 : -2) - d.height / 2 | 0); x += d.width - 9; }); c.restore();
    } c.globalAlpha = 1;
  },
};
