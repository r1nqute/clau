'use strict';
// 공용 도구, 입력, 박자, 소리
const W = 1366, H = 768, TAU = Math.PI * 2;
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const ease = t => 1 - (1 - t) ** 3;
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// 받침에 맞는 조사: josa('벨','을','를')
function josa(w, a, b) { const c = String(w).charCodeAt(String(w).length - 1); return w + (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b); }

// ---------- 입력 ----------
const DEFKEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
  jump: ['Space', 'Alt'], attack: ['KeyX', 'Ctrl'], parry: ['KeyC', 'Shift'], talk: ['KeyZ', 'Enter'],
  s0: ['KeyA'], s1: ['KeyS'], s2: ['KeyD'], s3: ['KeyF'], s4: ['KeyG'], s5: ['KeyV'], potion: ['KeyQ'],
  inv: ['KeyI', 'KeyE'], skill: ['KeyK'], map: ['KeyM'], codex: ['KeyB'], daily: ['KeyT'], menu: ['Escape'],
};
const KEYNAMES = { left: '왼쪽', right: '오른쪽', up: '위 · 문 들어가기', down: '아래', jump: '점프 · 2단 점프', attack: '기본 공격', parry: '맞울림', talk: '대화 · 확인', s0: '기술 1', s1: '기술 2', s2: '기술 3', s3: '기술 4', s4: '기술 5', s5: '필살기', potion: '물약', inv: '장비 창', skill: '기술 창', map: '지도', codex: '잔향 도감', daily: '오늘의 부탁', menu: '메뉴' };
const keyLabel = c => ({ ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Escape: 'Esc' }[c] || String(c).replace(/^Key|^Digit/, ''));
const Input = {
  keys: JSON.parse(JSON.stringify(DEFKEYS)), down: {}, hit: {}, capture: null, last: {},
  code(e) { return e.code.replace(/^(Alt|Control|Shift)(Left|Right)$/, (_, k) => k === 'Control' ? 'Ctrl' : k); },
  init() {
    addEventListener('keydown', e => {
      const c = this.code(e);
      if (this.capture) { e.preventDefault(); const f = this.capture; this.capture = null; f(c); return; }
      if (e.target.tagName === 'INPUT') return;
      let used = false;
      for (const k in this.keys) if (this.keys[k].includes(c)) { used = true; if (!e.repeat) { this.hit[k] = 1; this.last[k] = performance.now(); } this.down[k] = 1; }
      if (!e.metaKey && (used || c === 'Tab')) e.preventDefault(); // Ctrl+S, Ctrl+D, Alt 메뉴가 튀어나오지 않게
      UI.key(e, c);
    });
    addEventListener('keyup', e => { const c = this.code(e); for (const k in this.keys) if (this.keys[k].includes(c)) { this.down[k] = 0; e.preventDefault(); } });
    addEventListener('blur', () => { this.down = {}; });
  },
  take(k) { if (this.hit[k]) { this.hit[k] = 0; return true; } return false; },
  flush() { this.hit = {}; },
};

// ---------- 박자 ----------
const Beat = {
  bpm: 100, t0: 0,
  set(b) { this.bpm = b; this.t0 = performance.now() + 60; },
  now() { return (performance.now() - this.t0) / 60000 * this.bpm; },
  get len() { return 60 / this.bpm; },
  // 가장 가까운 박까지의 거리(초)
  off() { const b = this.now(); return Math.abs(b - Math.round(b)) * this.len; },
  on() { return this.off() < 0.12; },
  toNext(k = 1) { const b = this.now() / k; return (Math.ceil(b + .08) - b) * this.len * k; },
};

// ---------- 소리 ----------
const N = {}; ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'].forEach((n, i) => { for (let o = 1; o < 8; o++) N[n + o] = 440 * 2 ** ((i + (o + 1) * 12 - 69) / 12); });
// 곡: 코드 진행(마디마다) + 멜로디(8분음표, '.'은 쉼, '-'는 이어짐)
const SONGS = {
  title: { bpm: 84, ch: ['d3 a3 f#4', 'b2 f#3 d4', 'g2 d3 b3', 'a2 e3 c#4'], mel: ['a5 - f#5 - d5 - e5 -', 'f#5 - - - d5 - b4 -', 'd5 - e5 - g5 - f#5 -', 'e5 - - - - - . .'], lead: 'bell', dr: 0 },
  a1: { bpm: 104, ch: ['g2 d3 b3', 'e2 b2 g3', 'c3 g3 e4', 'd3 a3 f#4', 'g2 d3 b3', 'b2 f#3 d4', 'c3 g3 e4', 'd3 a3 f#4'], mel: ['d5 . b4 d5 g5 - f#5 e5', 'd5 - b4 - g4 - a4 b4', 'c5 . e5 c5 g5 - e5 -', 'd5 - - a4 d5 - . .', 'd5 . b4 d5 g5 - a5 b5', 'a5 - f#5 - d5 - f#5 -', 'g5 . e5 g5 c5 - e5 d5', 'a4 b4 c5 a4 d5 - . .'], lead: 'square', dr: 1 },
  a2: { bpm: 96, ch: ['a2 e3 c4', 'f2 c3 a3', 'c3 g3 e4', 'g2 d3 b3'], mel: ['e5 - . a5 g5 - e5 -', 'c5 - . f5 e5 - c5 -', 'g5 - e5 c5 e5 - g5 -', 'd5 - - b4 d5 - . .', 'a5 - . e5 c6 - b5 a5', 'a5 - g5 f5 - - e5 c5', 'g5 - . e5 c5 - d5 e5', 'd5 - - - . . . .'], lead: 'bell', dr: 1 },
  a3: { bpm: 112, ch: ['e2 b2 g#3', 'f2 c3 a3', 'e2 b2 g#3', 'a2 e3 c4'], mel: ['e5 f5 g#5 f5 e5 - b4 -', 'c5 . a4 c5 f5 e5 c5 -', 'b4 c5 d5 b4 g#4 - e4 -', 'a4 - c5 e5 a5 - . .', 'g#5 a5 b5 a5 g#5 - e5 -', 'f5 e5 f5 a5 c6 - a5 -', 'g#5 f5 e5 d5 e5 - g#5 -', 'a5 - - e5 a4 - . .'], lead: 'reed', dr: 2 },
  a4: { bpm: 92, ch: ['d3 a3 f4', 'a#2 f3 d4', 'g2 d3 a#3', 'a2 e3 c#4'], mel: ['a5 . f5 . d5 . f5 .', 'a#5 - a5 f5 d5 - - -', 'g5 . d5 . a#4 . d5 .', 'e5 - c#5 - a4 - . .', 'd6 . a5 . f5 . a5 .', 'f5 - g5 a5 a#5 - - -', 'a5 g5 f5 d5 g5 - e5 -', 'c#5 - e5 - a5 - . .'], lead: 'bell', dr: 1 },
  a5: { bpm: 116, ch: ['c3 g3 e4', 'g2 d3 b3', 'a2 e3 c4', 'f2 c3 a3'], mel: ['g5 - c6 - b5 g5 e5 -', 'd5 - g5 - b5 - a5 g5', 'a5 - e5 - c5 e5 a5 -', 'g5 f5 e5 f5 c6 - - -', 'e6 - d6 c6 g5 - c6 -', 'b5 - a5 g5 d5 - g5 -', 'c6 - b5 a5 e5 - a5 -', 'f5 g5 a5 b5 c6 - . .'], lead: 'brass', dr: 2 },
  a6: { bpm: 80, ch: ['c3 g3 d#4', 'g#2 d#3 c4', 'f2 c3 g#3', 'g2 d3 b3'], mel: ['g5 - - - d#5 - - -', 'c5 - - - . . d5 d#5', 'f5 - - d#5 c5 - - -', 'b4 - - - - - . .'], lead: 'bell', dr: 0 },
  boss: { bpm: 138, ch: ['d2 a2 d3', 'd2 a2 d3', 'a#1 f2 d3', 'c2 g2 e3', 'd2 a2 d3', 'f2 c3 a3', 'g2 d3 a#3', 'a2 e3 c#4'], mel: ['d5 . d5 f5 . d5 a5 -', 'g5 f5 e5 d5 . a4 d5 -', 'f5 . f5 a#5 . a5 f5 -', 'e5 . g5 c6 - g5 e5 -', 'd6 . a5 f5 . d5 a5 -', 'c6 a5 f5 c5 f5 - a5 -', 'a#5 a5 g5 d5 g5 - a#5 -', 'a5 - e5 - c#5 e5 a5 c#6'], lead: 'brass', dr: 3 },
  last: { bpm: 126, ch: ['c2 g2 d#3', 'g#1 d#2 c3', 'a#1 f2 d3', 'g1 d2 b2', 'c2 g2 d#3', 'd#2 a#2 g3', 'f2 c3 g#3', 'g2 d3 b3'], mel: ['c6 - g5 d#5 g5 - c5 -', 'g#5 - g5 d#5 c5 - d#5 -', 'f5 - d5 a#4 d5 - f5 a#5', 'b5 - g5 - d5 - g5 -', 'd#6 - c6 g5 c6 - g5 -', 'a#5 - g5 d#5 a#5 - d#6 -', 'c6 g#5 f5 c5 f5 - g#5 c6', 'd6 - b5 - g5 b5 d6 g6'], lead: 'brass', dr: 3 },
};
const Snd = {
  ctx: null, vol: { bgm: .5, sfx: .7 }, song: null, step: 0, next: 0, noise: null,
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.out = c.createDynamicsCompressor(); this.out.connect(c.destination);
      this.bgm = c.createGain(); this.sfx = c.createGain(); this.bgm.connect(this.out); this.sfx.connect(this.out);
      const d = c.createDelay(1), f = c.createGain(), w = c.createGain(); d.delayTime.value = .28; f.gain.value = .35; w.gain.value = .3; d.connect(f); f.connect(d); d.connect(w); w.connect(this.out); this.echo = d;
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = this.noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      this.setVol(); setInterval(() => this.tick(), 50);
    } catch (e) { this.ctx = null; }
  },
  setVol() { if (!this.ctx) return; this.bgm.gain.value = this.vol.bgm * .5; this.sfx.gain.value = this.vol.sfx * .8; },
  tone(f, t, len, type = 'square', g = .1, bus = 'sfx', slide = 0, echo = 0) {
    const c = this.ctx; if (!c) return; const o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + len);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(a); a.connect(this[bus]); if (echo) a.connect(this.echo); o.start(t); o.stop(t + len + .02);
  },
  hiss(t, len, g = .1, freq = 3000, bus = 'sfx', type = 'highpass', to = 0) {
    const c = this.ctx; if (!c) return; const s = c.createBufferSource(), a = c.createGain(), f = c.createBiquadFilter(); s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
    a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f); f.connect(a); a.connect(this[bus]); s.start(t, Math.random() * .5); s.stop(t + len + .02);
  },
  bell(f, t, len, g, bus = 'bgm', echo = 1) { this.tone(f, t, len, 'sine', g, bus, 0, echo); this.tone(f * 2.01, t, len * .6, 'sine', g * .45, bus); this.tone(f * 3.9, t, len * .25, 'sine', g * .2, bus); },
  play(id) { if (this.song === id) return; this.song = id; Beat.set(SONGS[id].bpm); this.step = 0; },
  tick() {
    if (!this.ctx || !this.song || document.hidden) return;
    const S = SONGS[this.song], sl = 60 / S.bpm / 4, base = this.ctx.currentTime - (performance.now() - Beat.t0) / 1000, now = this.ctx.currentTime;
    if (base + this.step * sl < now - .3) this.step = Math.ceil((now - base) / sl);
    while (base + this.step * sl < now + .18) { const t = base + this.step * sl; if (t >= now - .02 && this.step >= 0) this.note(S, this.step, Math.max(t, now), sl); this.step++; }
  },
  note(S, st, t, sl) {
    const bar = Math.floor(st / 16), s = st % 16, ch = S.ch[bar % S.ch.length].split(' ').map(n => N[n]);
    if (s % 8 === 0) this.tone(ch[0], t, sl * 7, 'triangle', .3, 'bgm');
    if (S.dr > 1 && s % 4 === 2) this.tone(ch[0] * 2, t, sl * 1.8, 'triangle', .16, 'bgm');
    if (s % 2 === 0) { const a = [0, 1, 2, 1, 2, 1, 2, 1][s / 2]; this.tone(ch[a] * 2, t, sl * 2.2, S.dr > 2 ? 'sawtooth' : 'triangle', S.dr > 2 ? .03 : .07, 'bgm', 0, 1); }
    if (s === 0) for (const f of ch) this.tone(f, t, sl * 15, 'sine', .05, 'bgm');
    if (s % 2 === 0) {
      const m = S.mel[bar % S.mel.length].split(' '), n = m[s / 2];
      if (n && n !== '.' && n !== '-') {
        let l = 1; while (m[s / 2 + l] === '-') l++; const d = sl * 2 * l;
        if (S.lead === 'bell') this.bell(N[n], t, d + .5, .12); else if (S.lead === 'brass') { this.tone(N[n], t, d, 'sawtooth', .045, 'bgm', 0, 1); this.tone(N[n] * 1.004, t, d, 'square', .035, 'bgm'); }
        else if (S.lead === 'reed') { this.tone(N[n], t, d, 'sawtooth', .05, 'bgm', 0, 1); this.tone(N[n] / 2, t, d, 'triangle', .06, 'bgm'); } else this.tone(N[n], t, d, 'square', .055, 'bgm', 0, 1);
      }
    }
    if (S.dr) {
      if (s % 8 === 0 || (S.dr > 2 && s % 4 === 0)) this.tone(130, t, .16, 'sine', .4, 'bgm', 42);
      if (s % 8 === 4) this.hiss(t, .12, S.dr > 1 ? .14 : .06, 1800, 'bgm');
      if (s % (S.dr > 1 ? 2 : 4) === 0) this.hiss(t, .03, .035, 7000, 'bgm');
    }
  },
  fx(id, p = 1) {
    if (!this.ctx) return; const t = this.ctx.currentTime, T = (f, d, l, ty, g, s, e) => this.tone(f, t + d, l, ty, g, 'sfx', s, e), Z = (d, l, g, f, ty, to) => this.hiss(t + d, l, g, f, 'sfx', ty, to);
    switch (id) {
      case 'swing': Z(0, .12, .12, 1200, 'bandpass', 3600); break;
      case 'shoot': Z(0, .1, .1, 2500, 'bandpass', 700); T(900, 0, .09, 'triangle', .1, 300); break;
      case 'magic': T(500, 0, .2, 'sine', .14, 1300, 1); T(760, .03, .18, 'triangle', .07, 1800); break;
      case 'hit': T(210 * p, 0, .1, 'square', .11, 70); Z(0, .07, .16, 900); break;
      case 'crit': T(330, 0, .14, 'sawtooth', .13, 60); Z(0, .14, .22, 600); this.bell(1244, t, .3, .06, 'sfx'); break;
      case 'beat': this.bell(1318, t, .22, .07, 'sfx'); break;
      case 'jump': T(300, 0, .13, 'square', .06, 620); break;
      case 'jump2': T(420, 0, .16, 'square', .07, 980); Z(0, .12, .05, 2000); break;
      case 'hurt': T(180, 0, .22, 'sawtooth', .16, 60); Z(0, .15, .15, 500, 'lowpass'); break;
      case 'parry': this.bell(880, t, 1.4, .26, 'sfx'); this.bell(1320, t + .02, 1.2, .16, 'sfx'); Z(0, .1, .2, 5000); break;
      case 'ring': this.bell(330 * p, t, 2.2, .3, 'sfx'); break;
      case 'coin': T(1100, 0, .06, 'square', .05); T(1650, .05, .12, 'square', .05); break;
      case 'item': [660, 880, 1320].forEach((f, i) => T(f, i * .06, .14, 'square', .06, 0, 1)); break;
      case 'ui': T(880, 0, .05, 'square', .04); break;
      case 'ok': T(660, 0, .07, 'square', .05); T(990, .06, .1, 'square', .05); break;
      case 'no': T(200, 0, .14, 'square', .07, 140); break;
      case 'text': T(620 + rnd(80), 0, .025, 'square', .018); break;
      case 'level': [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => this.bell(f, t + i * .07, .8, .13, 'sfx')); break;
      case 'boom': T(110, 0, .5, 'sine', .5, 30); Z(0, .5, .35, 800, 'lowpass', 90); break;
      case 'slam': T(90, 0, .35, 'square', .25, 30); Z(0, .3, .35, 400, 'lowpass'); break;
      case 'tele': T(700, 0, .1, 'square', .04); break;
      case 'heal': [784, 988, 1175].forEach((f, i) => this.bell(f, t + i * .08, .5, .1, 'sfx')); break;
      case 'ult': T(80, 0, 1, 'sawtooth', .2, 700); Z(0, 1, .2, 300, 'bandpass', 6000); this.bell(660, t + .6, 2, .3, 'sfx'); break;
      case 'anvil': this.bell(1568, t, .5, .2, 'sfx'); Z(0, .06, .2, 3000); T(300, 0, .08, 'square', .1, 100); break;
      case 'win': [523, 523, 523, 698, 880, 1046].forEach((f, i) => T(f, [0, .12, .24, .36, .52, .68][i], .3, 'square', .09, 0, 1)); break;
      case 'fail': T(330, 0, .2, 'triangle', .14, 240); T(240, .18, .4, 'triangle', .14, 120); break;
      case 'portal': T(300, 0, .4, 'sine', .15, 1200, 1); break;
      case 'heart': T(70, 0, .25, 'sine', .6, 38); T(60, .22, .3, 'sine', .45, 32); break;
      case 'glass': [2100, 2800, 3400].forEach((f, i) => this.bell(f, t + i * .03, .3, .06, 'sfx')); Z(0, .2, .1, 6000); break;
    }
  },
};
