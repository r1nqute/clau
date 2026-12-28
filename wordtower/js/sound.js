// 소리. 녹음 파일 없이 전부 합성한다: 붓, 종이, 북, 장구, 징, 가야금, 대금, 아쟁.
// 배경음은 층이 오를수록 악기가 하나씩 빠지고, 10층에서는 숨소리만 남는다.
const R = Math.random;
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
// 계면조에 가까운 다섯 음: 라 도 레 미 솔
const SCALE = [0, 3, 5, 7, 10];
const deg = (d, root = 57) => root + Math.floor(d / 5) * 12 + SCALE[((d % 5) + 5) % 5];
// 층마다 남아 있는 악기 (1층부터)
const BAND = [
  ['drone', 'gaya', 'jang', 'dae', 'bell'], ['drone', 'gaya', 'jang', 'dae', 'bell'], ['drone', 'gaya', 'jang', 'dae'], ['drone', 'gaya', 'jang', 'dae'],
  ['drone', 'jang', 'dae', 'big'], ['drone', 'gaya', 'jang'], ['drone', 'gaya', 'jang'], ['drone', 'gaya'], ['gaya'], ['breath'],
];

export class Sound {
  constructor() { this.ac = null; this.on = true; this.musicOn = true; this.band = null; this.next = 0; this.beat = 0; this.timer = 0; this.focus = false; this.strings = new Map(); this.mood = 'calm'; this.tune = []; }
  // 첫 손짓에서 켠다
  wake() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      const ac = this.ac = new AC({ latencyHint: 'interactive' }); const g = (v, to) => { const n = ac.createGain(); n.gain.value = v; n.connect(to); return n; };
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.22; comp.connect(ac.destination);
      this.master = g(0.9, comp); this.sfx = g(this.on ? 0.85 : 0, this.master); this.music = g(0, this.master);
      this.tone = ac.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 7000; this.tone.connect(this.music); this.band_ = g(1, this.tone);
      const rev = ac.createConvolver(); rev.buffer = this.hall(2.4); this.wet = g(0.55, rev); const back = g(0.8, this.master); rev.connect(back); this.back = back;
      this.noise = this.makeNoise(3); this.brown = this.makeNoise(3, true);
      if (this.want) { const w = this.want; this.want = null; this.play(...w); }
    } catch (e) { this.ac = null; }
  }
  get t() { return this.ac ? this.ac.currentTime : 0; }
  setSfx(v) { this.on = v; if (this.ac) { this.sfx.gain.setTargetAtTime(v ? 0.85 : 0, this.t, 0.05); this.back.gain.setTargetAtTime(v || this.musicOn ? 0.8 : 0, this.t, 0.05); } }
  setMusic(v) { this.musicOn = v; if (this.ac) this.music.gain.setTargetAtTime(v && this.band ? this.level() : 0, this.t, 0.3); }
  makeNoise(sec, brown) { const n = Math.floor(this.ac.sampleRate * sec), b = this.ac.createBuffer(1, n, this.ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = R() * 2 - 1; if (brown) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return b; }
  hall(sec) { const n = Math.floor(this.ac.sampleRate * sec), b = this.ac.createBuffer(2, n, this.ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, w = (R() * 2 - 1) * (1 - t) ** 3.2, k = 0.12 + 0.6 * (1 - t) ** 2; lp += (w - lp) * k; d[i] = lp * 0.55; } } return b; }

  // ── 재료 ──
  env(t, a, peak, d, to, end = 0.0001) { const g = this.ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(end, t + a + d); g.connect(to); return g; }
  hiss(t, dur, { f = 2000, q = 1, type = 'bandpass', v = 0.2, a = 0.01, to = this.sfx, f2, wet = 0, brown = false, rate = 1 } = {}) {
    const s = this.ac.createBufferSource(); s.buffer = brown ? this.brown : this.noise; s.loop = true; s.playbackRate.value = rate; const b = this.ac.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + dur);
    const e = this.env(t, a, v, dur, to); s.connect(b); b.connect(e); if (wet) { const w = this.ac.createGain(); w.gain.value = wet; e.connect(w); w.connect(this.wet); } s.start(t, R() * 2); s.stop(t + a + dur + 0.05); return b;
  }
  sine(t, f, dur, { v = 0.2, a = 0.004, f2, bend = 0.08, type = 'sine', to = this.sfx, wet = 0 } = {}) { const o = this.ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + bend); const e = this.env(t, a, v, dur, to); o.connect(e); if (wet) { const w = this.ac.createGain(); w.gain.value = wet; e.connect(w); w.connect(this.wet); } o.start(t); o.stop(t + a + dur + 0.05); return o; }
  // 가야금: 줄을 뜯는 소리를 계산해 둔다(카플러스와 스트롱의 방법)
  string(note) {
    if (this.strings.has(note)) return this.strings.get(note); const sr = this.ac.sampleRate, f = midi(note), p = Math.max(2, Math.round(sr / f)), n = Math.floor(sr * 2.6), b = this.ac.createBuffer(1, n, sr), d = b.getChannelData(0), ring = new Float32Array(p); let lp = 0;
    for (let i = 0; i < p; i++) { const w = R() * 2 - 1; lp += (w - lp) * 0.55; ring[i] = lp * (1 - 0.6 * Math.abs(i / p - 0.18)); }
    let k = 0; const damp = 0.4985 - Math.min(0.004, 0.9 / f); for (let i = 0; i < n; i++) { const a = ring[k], c = ring[(k + 1) % p]; d[i] = a * 0.9; ring[k] = (a + c) * damp; k = (k + 1) % p; }
    const fade = Math.floor(sr * 0.25); for (let i = 0; i < fade; i++) d[n - 1 - i] *= i / fade; this.strings.set(note, b); return b;
  }
  pluck(t, note, v = 0.4, { to = this.sfx, bend = 0, wet = 0.35, vib = 0 } = {}) { const s = this.ac.createBufferSource(); s.buffer = this.string(note); if (bend) { s.playbackRate.setValueAtTime(2 ** (bend / 12), t); s.playbackRate.linearRampToValueAtTime(1, t + 0.16); } if (vib) { const l = this.ac.createOscillator(), g = this.ac.createGain(); l.frequency.value = 5.2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012 * vib, t + 0.5); l.connect(g); g.connect(s.playbackRate); l.start(t); l.stop(t + 2.4); } const g = this.ac.createGain(); g.gain.value = v; s.connect(g); g.connect(to); if (wet) { const w = this.ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.wet); } s.start(t); return s; }
  // 대금: 갈대 떨리는 숨
  flute(t, note, dur, v = 0.1, to = this.band_) {
    const f = midi(note), o = this.ac.createOscillator(), o2 = this.ac.createOscillator(), g = this.ac.createGain(), l = this.ac.createOscillator(), lg = this.ac.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.setValueAtTime(f * 0.965, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.14); o2.frequency.value = f * 2.003; l.frequency.value = 4.6 + R(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.011, t + dur * 0.6); l.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.16); g.gain.setValueAtTime(v, t + Math.max(0.2, dur - 0.25)); g.gain.linearRampToValueAtTime(0.0001, t + dur); const h = this.ac.createGain(); h.gain.value = 0.22; o.connect(g); o2.connect(h); h.connect(g); g.connect(to); const w = this.ac.createGain(); w.gain.value = 0.8; g.connect(w); w.connect(this.wet); for (const x of [o, o2, l]) { x.start(t); x.stop(t + dur + 0.05); } this.hiss(t, dur, { f: f * 2.2, q: 2.5, v: v * 0.30, a: 0.1, to });
  }
  bellAt(t, f, v = 0.15, dur = 2.4, to = this.sfx) { for (const [m, a, d] of [[1, 1, 1], [2.01, 0.5, 0.7], [2.74, 0.35, 0.5], [4.1, 0.2, 0.32], [5.43, 0.12, 0.2]]) this.sine(t, f * m, dur * d, { v: v * a, a: 0.002, to, wet: 0.5 }); }

  // ── 손에 닿는 소리 ──
  fx(name, o = {}) { if (!this.ac || !this.on || this.ac.state !== 'running') return; try { this['s_' + name](this.t + 0.005, o); } catch (e) { /* 소리 하나쯤은 */ } }
  s_tick(t) { this.sine(t, 640, 0.05, { v: 0.05, f2: 480 }); this.hiss(t, 0.02, { f: 3200, v: 0.04 }); }
  s_wood(t) { this.sine(t, 540, 0.12, { v: 0.22, f2: 430, bend: 0.03, wet: 0.12 }); this.sine(t, 1190, 0.06, { v: 0.09 }); this.hiss(t, 0.02, { f: 2400, v: 0.12 }); }
  s_paper(t, { v = 1 } = {}) { this.hiss(t, 0.09, { f: 2600, f2: 5200, q: 0.8, v: 0.20 * v }); this.hiss(t + 0.05, 0.12, { f: 4200, f2: 1800, q: 0.7, v: 0.13 * v }); for (let i = 0; i < 4; i++) this.hiss(t + R() * 0.16, 0.012, { f: 5000 + R() * 3000, v: 0.16 * v, a: 0.001 }); }
  s_deal(t, { n = 4 } = {}) { for (let i = 0; i < n; i++) this.s_paper(t + i * 0.075, { v: 0.7 }); }
  s_brush(t, { dur = 0.12, v = 1 } = {}) { this.hiss(t, dur, { f: 2100 + R() * 900, f2: 1300 + R() * 500, q: 1.6, v: 0.18 * v, a: dur * 0.35 }); this.hiss(t, dur * 0.8, { f: 5200, q: 0.7, v: 0.04 * v, a: dur * 0.3 }); }
  s_write(t, { n = 8, gap = 0.05 } = {}) { for (let i = 0; i < n; i++) { const a = t + i * gap + R() * 0.015; this.s_brush(a, { dur: 0.07 + R() * 0.07, v: 0.7 + R() * 0.5 }); if (R() < 0.4) this.s_brush(a + 0.04, { dur: 0.05, v: 0.5 }); } }
  s_key(t) { this.s_brush(t, { dur: 0.05 + R() * 0.04, v: 0.45 }); }
  s_stamp(t) { this.sine(t, 150, 0.16, { v: 0.42, f2: 62 }); this.hiss(t, 0.05, { f: 900, q: 0.8, v: 0.24 }); this.s_paper(t + 0.03, { v: 0.6 }); }
  s_drop(t, { i = 0 } = {}) { const f = midi(deg(5 + i * 2, 57)); this.sine(t, f * 1.7, 0.10, { v: 0.12, f2: f, bend: 0.05, wet: 0.5 }); }
  s_spark(t, { i = 0 } = {}) { this.bellAt(t, midi(deg(7 + i * 2, 57)), 0.12, 1.6); this.sine(t, 180, 0.08, { v: 0.12, f2: 90 }); }
  s_buk(t, { v = 1 } = {}) { this.sine(t, 128, 0.55, { v: 0.7 * v, f2: 52, bend: 0.12, wet: 0.25 }); this.sine(t, 210, 0.12, { v: 0.2 * v, f2: 120 }); this.hiss(t, 0.05, { f: 1100, q: 0.6, v: 0.24 * v }); }
  s_jing(t, { v = 1 } = {}) { for (const [m, a, d] of [[1, 1, 5], [1.48, 0.6, 4], [2.02, 0.5, 3.2], [2.71, 0.34, 2.4], [3.62, 0.2, 1.5], [4.9, 0.12, 1]]) this.sine(t, 98 * m * (1 + R() * 0.004), d, { v: 0.16 * a * v, a: 0.03, wet: 0.6 }); this.hiss(t, 0.5, { f: 700, v: 0.05 * v }); }
  s_turn(t) { this.s_buk(t, { v: 0.45 }); this.sine(t + 0.16, 330, 0.08, { v: 0.14, f2: 240 }); }
  s_cast(t, { el } = {}) { this.hiss(t, 0.7, { f: el === 'earth' ? 240 : 500, f2: el === 'light' ? 6000 : 2600, q: 1.1, v: 0.13, a: 0.35, wet: 0.4 }); }
  s_hit(t, { el = 'ink', p = 1, weak = false } = {}) {
    const v = 0.55 + 0.45 * Math.min(1.4, p); this.s_buk(t, { v: 0.62 * v });
    if (el === 'fire') { this.hiss(t, 0.9, { f: 1300, f2: 240, type: 'lowpass', v: 0.42 * v, wet: 0.3 }); for (let i = 0; i < 16; i++) this.hiss(t + 0.05 + R() * 0.8, 0.014, { f: 1800 + R() * 4200, v: 0.18 * v, a: 0.001 }); }
    else if (el === 'water') { this.hiss(t, 0.75, { f: 900, f2: 3400, q: 0.7, v: 0.26 * v, a: 0.05, wet: 0.5 }); for (let i = 0; i < 9; i++) { const f = 420 + R() * 900; this.sine(t + 0.08 + R() * 0.6, f, 0.07, { v: 0.09 * v, f2: f * 1.9, bend: 0.06, wet: 0.5 }); } }
    else if (el === 'wind') { this.hiss(t, 0.7, { f: 500, f2: 3200, q: 3.5, v: 0.42 * v, a: 0.12, wet: 0.4 }); this.hiss(t + 0.18, 0.7, { f: 2600, f2: 420, q: 4, v: 0.30 * v, a: 0.1, wet: 0.4 }); }
    else if (el === 'earth') { this.sine(t, 86, 0.9, { v: 0.6 * v, f2: 34, bend: 0.4 }); this.hiss(t, 0.8, { brown: true, type: 'lowpass', f: 420, v: 0.7 * v }); for (let i = 0; i < 9; i++) this.sine(t + 0.12 + R() * 0.55, 180 + R() * 220, 0.04, { v: 0.12 * v, f2: 110 }); }
    else if (el === 'light') { for (let i = 0; i < 6; i++) this.bellAt(t + i * 0.045, midi(deg(8 + i, 57)), 0.06 * v, 1.5); this.hiss(t, 0.5, { f: 7000, type: 'highpass', v: 0.06 * v, a: 0.05, wet: 0.6 }); }
    else if (el === 'sound') { this.bellAt(t, 196, 0.34 * v, 3); for (let i = 1; i < 4; i++) this.bellAt(t + i * 0.16, 196, 0.12 * v / i, 1.4); }
    if (weak) { this.s_buk(t + 0.12, { v: 0.5 * v }); this.bellAt(t + 0.02, 880, 0.07, 0.9); }
  }
  s_block(t) { this.sine(t, 300, 0.12, { v: 0.28, f2: 190, bend: 0.03 }); this.sine(t + 0.07, 390, 0.09, { v: 0.18, f2: 260, bend: 0.03 }); this.s_paper(t, { v: 0.9 }); }
  s_clack(t) { this.sine(t, 260, 0.10, { v: 0.32, f2: 160, bend: 0.03 }); this.hiss(t, 0.04, { f: 1700, v: 0.25 }); }
  s_heal(t) { [5, 6, 8, 10].forEach((d, i) => this.pluck(t + i * 0.09, deg(d, 57), 0.28)); }
  s_burn(t) { this.hiss(t, 0.5, { f: 3600, f2: 900, q: 0.7, v: 0.16 }); for (let i = 0; i < 7; i++) this.hiss(t + R() * 0.4, 0.012, { f: 2500 + R() * 3500, v: 0.14, a: 0.001 }); }
  s_slow(t) { this.sine(t, 520, 0.7, { v: 0.12, f2: 210, bend: 0.6, wet: 0.5 }); this.hiss(t, 0.6, { f: 5200, f2: 1500, q: 2, v: 0.07, wet: 0.5 }); }
  s_hush(t) { this.hiss(t, 0.05, { f: 3500, q: 0.8, v: 0.22, a: 0.5 }); if (this.band) { const g = this.music.gain, v = this.level(); g.cancelScheduledValues(t); g.setTargetAtTime(0, t + 0.45, 0.05); g.setTargetAtTime(this.musicOn ? v : 0, t + 1.9, 0.6); } }
  s_hurt(t, { p = 1 } = {}) { this.sine(t, 92, 0.5, { v: 0.6 * Math.min(1.3, 0.6 + p * 0.6), f2: 38, bend: 0.2 }); this.hiss(t, 0.22, { brown: true, type: 'lowpass', f: 600, v: 0.6 }); this.hiss(t, 0.12, { f: 1500, q: 0.6, v: 0.12 }); }
  s_swing(t, { foe } = {}) { if (foe === 'echo') { this.s_roar(t); return; } if (foe === 'swarm') { for (let i = 0; i < 7; i++) this.sine(t + R() * 0.3, 700 + R() * 700, 0.03, { v: 0.09, f2: 420 }); this.hiss(t, 0.3, { f: 1400, f2: 3800, q: 1.4, v: 0.14, a: 0.08 }); return; } this.hiss(t, 0.28, { f: 380, f2: 1500, q: 1.6, v: 0.26, a: 0.16 }); }
  s_roar(t) { for (let i = 0; i < 4; i++) { const o = this.sine(t + i * 0.22, 150 - i * 9, 0.9, { type: 'sawtooth', v: 0.10 / (1 + i * 0.7), f2: 88, bend: 0.8, a: 0.09, wet: 0.8 }); o.detune.value = i * 11; } this.hiss(t, 1.1, { f: 420, f2: 260, q: 2.4, v: 0.26, a: 0.12, wet: 0.7 }); }
  s_erase(t) { for (let i = 0; i < 5; i++) this.hiss(t + i * 0.10, 0.07, { f: i % 2 ? 1500 : 1050, q: 1.4, v: 0.26, a: 0.02 }); }
  s_fold(t) { for (let i = 0; i < 3; i++) this.s_paper(t + i * 0.09, { v: 1.2 }); }
  s_die(t, { boss = false } = {}) { this.hiss(t, 1.7, { f: 2400, f2: 300, q: 0.7, v: 0.22, a: 0.05, wet: 0.5 }); this.s_buk(t, { v: 0.8 }); if (boss) { this.s_jing(t + 0.1, { v: 1.2 }); this.s_buk(t + 0.35, { v: 0.9 }); } }
  s_win(t) { [0, 2, 3, 5, 7].forEach((d, i) => this.pluck(t + i * 0.13, deg(d + 5, 57), 0.34, { vib: i === 4 ? 1 : 0 })); this.s_buk(t + 0.62, { v: 0.6 }); }
  s_lose(t) { [7, 5, 3, 0].forEach((d, i) => this.pluck(t + i * 0.30, deg(d, 57), 0.30, { bend: -1 })); this.s_jing(t + 1.2, { v: 0.6 }); }
  s_rise(t) { this.hiss(t, 1.5, { f: 300, f2: 1800, q: 1.2, v: 0.10, a: 0.8, wet: 0.6 }); [0, 1, 2, 3].forEach((d) => this.sine(t + 0.18 + d * 0.24, 118 - d * 4, 0.12, { v: 0.20, f2: 72 })); }
  s_door(t) { this.sine(t, 96, 0.5, { v: 0.3, f2: 60, bend: 0.3 }); this.hiss(t, 0.5, { f: 320, f2: 180, q: 5, v: 0.25, a: 0.12, wet: 0.3 }); this.s_clack(t + 0.46); }
  s_merge(t) { this.s_jing(t, { v: 0.7 }); [0, 3, 5, 7, 10].forEach((d, i) => this.pluck(t + i * 0.07, deg(d, 57), 0.26)); }

  // ── 배경음 ──
  level() { return ({ title: 0.42, calm: 0.40, battle: 0.46, boss: 0.5, write: 0.26, end: 0.38 }[this.mood] || 0.4); }
  // floor 0은 시작 화면. mood에 따라 북이 들어가고 빠진다
  play(floor, mood = 'calm') {
    if (!this.ac) { this.want = [floor, mood]; return; } const key = floor + mood; this.mood = mood; if (this.key === key) { this.setMusic(this.musicOn); return; }
    const was = this.band; this.key = key; this.floor = floor; this.band = floor === 0 ? ['drone', 'gaya', 'dae', 'bell'] : BAND[floor - 1].slice(); if (mood !== 'battle' && mood !== 'boss') this.band = this.band.filter((x) => x !== 'jang' && x !== 'big');
    this.bpm = mood === 'boss' ? 66 : mood === 'battle' ? 60 : 48; this.compose(floor * 31 + 7); this.setMusic(this.musicOn); this.droneOn(this.band.includes('drone')); if (!was || !this.timer) { this.next = this.t + 0.2; this.beat = 0; clearInterval(this.timer); this.timer = setInterval(() => this.tickMusic(), 90); }
  }
  quiet() { this.band = null; this.key = null; if (this.ac) { this.music.gain.setTargetAtTime(0, this.t, 0.5); this.droneOn(false); } }
  setFocus(on) { this.focus = on; if (this.ac) this.tone.frequency.setTargetAtTime(on ? 620 : 7000, this.t, 0.35); }
  // 여덟 마디 가락. 앞뒤가 맞게 A A' B A
  compose(seed) { let s = seed >>> 0; const r = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 3266489917) >>> 0; return s / 4294967296; }; const bar = (from) => { let d = from; const o = []; for (let i = 0; i < 12; i++) { if ((i % 3 === 0 && r() < 0.82) || r() < 0.26) { d += Math.round((r() - 0.5) * 4); d = Math.max(-2, Math.min(9, d)); o.push([i, d, r()]); } } return o; }; const A = bar(3), B = bar(5), A2 = A.map((x, i) => (i > A.length - 3 ? [x[0], x[1] + (r() < 0.5 ? 1 : -1), x[2]] : x)); this.tune = [A, A2, B, A, bar(6), B, A2, [[0, 0, 0.9], [6, 2, 0.5]]]; this.line = [bar(7), [], bar(8), [], [], bar(7), [], []].map((b) => b.filter((_, i) => i % 2 === 0).slice(0, 3)); }
  droneOn(on) {
    if (!this.ac) return; if (this.dr) { const d = this.dr; d.g.gain.setTargetAtTime(0, this.t, 0.8); setTimeout(() => { for (const o of d.o) try { o.stop(); } catch (e) { /* 이미 멈춤 */ } }, 4000); this.dr = null; } if (!on) return;
    const g = this.ac.createGain(), f = this.ac.createBiquadFilter(), l = this.ac.createOscillator(), lg = this.ac.createGain(); f.type = 'lowpass'; f.frequency.value = 330; f.Q.value = 1.2; g.gain.value = 0; g.gain.setTargetAtTime(0.055, this.t, 2.5); l.frequency.value = 0.13; lg.gain.value = 130; l.connect(lg); lg.connect(f.frequency); const o = [33, 45, 52].map((n, i) => { const x = this.ac.createOscillator(); x.type = 'sawtooth'; x.frequency.value = midi(n) * (1 + (i - 1) * 0.0016); x.connect(f); x.start(); return x; }); l.start(); f.connect(g); g.connect(this.band_); this.dr = { g, o: [...o, l] };
  }
  tickMusic() { if (!this.ac || !this.band || this.ac.state !== 'running') return; const step = 60 / this.bpm / 3; if (this.next < this.t - 1) this.next = this.t + 0.1; while (this.next < this.t + 0.28) { this.stepMusic(this.next, this.beat, step); this.next += step; this.beat += 1; } }
  stepMusic(t, n, step) {
    if (!this.musicOn) return; const b = n % 12, bar = Math.floor(n / 12) % 8, has = (x) => this.band.includes(x), sw = R() * 0.012;
    if (has('gaya')) { const sparse = this.floor >= 9 ? 0.55 : this.floor >= 8 ? 0.75 : 1; for (const [i, d, r] of this.tune[bar]) if (i === b && r < sparse) { this.pluck(t + sw, deg(d, 57), 0.20 + 0.12 * r, { to: this.band_, vib: r > 0.7 ? 1 : 0, bend: r > 0.9 ? -1 : 0, wet: 0.5 }); if (r > 0.86) this.pluck(t + sw + step * 0.5, deg(d - 5, 57), 0.12, { to: this.band_ }); } }
    if (has('dae')) for (const [i, d] of this.line[bar]) if (i === b) this.flute(t, deg(d, 57), step * (3 + (d % 3)), 0.055);
    if (has('bell') && ((b === 0 && bar % 2 === 0) || (b === 7 && bar % 4 === 1))) this.bellAt(t, midi(deg(10 + (bar % 3), 57)), 0.022, 3, this.band_);
    if (has('jang')) { // 굿거리 장단: 덩 · 기덕 · 쿵 더러러러
      const kung = (v) => { this.sine(t, 118, 0.34, { v: 0.34 * v, f2: 62, to: this.band_ }); }, duk = (v, d = 0) => { this.sine(t + d, 420, 0.07, { v: 0.16 * v, f2: 300, to: this.band_ }); this.hiss(t + d, 0.03, { f: 2600, v: 0.10 * v, to: this.band_ }); };
      if (b === 0) { kung(1); duk(0.9); } if (b === 3) duk(0.5); if (b === 4) duk(0.8); if (b === 6) kung(0.8); if (b === 9 || b === 10 || b === 11) duk(0.32 + R() * 0.2); if (this.mood === 'boss' && b === 8) kung(0.6);
    }
    if (has('big') && (b === 0 || (bar % 2 && b === 6))) { this.sine(t, 88, 0.8, { v: 0.5, f2: 40, to: this.band_, wet: 0.4 }); }
    if (has('breath') && b % 6 === 0) { this.hiss(t, step * 3.2, { f: b === 0 ? 420 : 300, q: 1.4, v: 0.030, a: step * 2, to: this.band_, wet: 0.5 }); if (b === 0 && bar % 2 === 0) { this.sine(t, 54, 0.26, { v: 0.22, f2: 42, to: this.band_ }); this.sine(t + 0.32, 50, 0.24, { v: 0.15, f2: 40, to: this.band_ }); } }
  }
}
