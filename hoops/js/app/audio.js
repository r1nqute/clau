// 소리: 효과음 묶음에서 잘라 쓰고, 듣는 사람(카메라) 기준으로 좌우·거리·울림을 준다
import { clamp, lerp } from '../core/math.js';
const R = (a, b) => a + Math.random() * (b - a);
export class Sound {
  constructor(base) { this.base = base + 'snd/'; this.vol = .9; this.mus = .5; this.on = false; this.amb = null; this.last = {}; this.map = 'gym'; this.ear = { p: [0, 2, 10], r: [1, 0, 0] }; this.idx = {}; this.muted = false; }
  async load() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const g = async n => (await fetch(this.base + n)).arrayBuffer(); try {
      this.c = new C({ latencyHint: 'interactive' }); const [fx, m] = await Promise.all([g('fx.mp3'), fetch(this.base + 'fx.json').then(r => r.json())]); this.M = m; this.fx = await this.c.decodeAudioData(fx); const d = this.fx.getChannelData(0), sr = this.fx.sampleRate; let k = 0; while (k < sr * .45 && Math.abs(d[k]) < .3) k++; this.o0 = k < sr * .45 ? k / sr - .05 : 0;   // 맨 앞 신호음으로 압축 지연을 잰다
      const c = this.c, G = v => { const x = c.createGain(); x.gain.value = v; return x; }; this.out = G(this.vol); this.cmp = c.createDynamicsCompressor(); this.cmp.threshold.value = -14; this.cmp.ratio.value = 4; this.cmp.attack.value = .003; this.cmp.release.value = .18; this.out.connect(this.cmp).connect(c.destination); this.dry = G(1); this.dry.connect(this.out); this.send = G(1); this.wet = G(1); this.rev = c.createConvolver(); this.rev.normalize = false; this.send.connect(this.rev).connect(this.wet).connect(this.out); this.ab = G(0); this.ab.connect(this.out); this.mb = G(0); this.mb.connect(this.out); this.room(this.map);
    } catch (e) { this.c = null; }
  }
  // 사용자가 처음 누를 때 소리를 연다
  unlock() { if (!this.c || this.on) return; this.c.resume().then(() => { this.on = true; if (this.wantA) this.ambience(this.wantA); if (this.wantM) this.music(true); }).catch(() => { }); }
  volume(v) { this.vol = v; if (this.out) this.out.gain.setTargetAtTime(this.muted ? 0 : v, this.c.currentTime, .03); }
  mute(b) { this.muted = b; this.volume(this.vol); }
  // 공간의 울림: 체육관은 길고 밝게, 공원은 짧고 옅게
  room(map) {
    this.map = map; const c = this.c; if (!c) return; const sr = c.sampleRate, T = map === 'gym' ? 2.0 : .5, n = Math.floor(T * sr), b = c.createBuffer(2, n, sr), er = map === 'gym' ? [[.013, .5], [.021, .42], [.029, .36], [.037, .30], [.046, .27], [.061, .20], [.078, .16]] : [[.028, .22], [.062, .12]]; for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr, a = map === 'gym' ? Math.exp(-t / .34) * .055 : Math.exp(-t / .07) * .028, w = Math.random() * 2 - 1, q = map === 'gym' ? clamp(.75 - t * .42, .12, .75) : .5; lp += (w - lp) * q; d[i] = t < .008 ? 0 : lp * a; } for (const [t, v] of er) d[Math.floor((t * (1 + (k ? .07 : -.05))) * sr)] += v * (k ? .8 : 1) * (map === 'gym' ? .55 : .5); } this.rev.buffer = b;
  }
  async track(n) { this.T = this.T || {}; if (!this.T[n]) this.T[n] = fetch(this.base + n + '.mp3').then(r => r.arrayBuffer()).then(b => this.c.decodeAudioData(b)); return this.T[n]; }
  async loop(n, bus) { const b = await this.track(n), s = this.c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + (b.duration > 1 ? { park: 30, gym: 23, menu: 8 * 4 * 60 / 88 }[n] : b.duration); s.connect(bus); s.start(0, .15); return s; }
  async ambience(n) { this.wantA = n; if (!this.c || !this.on) return; if (this.ambN === n) return; this.ambN = n; if (!n) { this.ab.gain.setTargetAtTime(0, this.c.currentTime, .3); const a = this.amb; this.amb = null; if (a) a.stop(this.c.currentTime + 1.5); return; } if (this.amb) { const a = this.amb; this.amb = null; try { a.stop(this.c.currentTime + .1); } catch (e) { } } const s = await this.loop(n, this.ab).catch(() => null); if (this.ambN !== n) { s && s.stop(); return; } this.amb = s; this.ab.gain.setTargetAtTime(n === 'park' ? .50 : .34, this.c.currentTime, .8); }
  async music(b) { this.wantM = b; if (!this.c || !this.on) return; if (b && !this.ms) { this.ms = 1; this.ms = await this.loop('menu', this.mb).catch(() => null); } this.mb.gain.setTargetAtTime(this.wantM ? this.mus * .55 : 0, this.c.currentTime, this.wantM ? .5 : .35); }
  duck(b) { if (this.c && this.on) this.ab.gain.setTargetAtTime((this.ambN === 'park' ? .50 : .34) * (b ? .35 : 1), this.c.currentTime, .15); }
  // n: 이름, o: {p: 위치, v: 크기, r: 재생 속도, w: 울림, t: 지연, k: 몇 번째, gap: 최소 간격}
  play(n, o = {}) {
    const c = this.c; if (!c || !this.on || !this.M || !this.M[n]) return; const now = c.currentTime + (o.t || 0); if (o.gap && now - (this.last[n] || -9) < o.gap) return; this.last[n] = now; const L = this.M[n]; let i = o.k; if (i === undefined) { i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === this.idx[n]) i = (i + 1) % L.length; this.idx[n] = i; } const [t0, d] = L[i % L.length];
    let v = o.v ?? 1, pan = 0, w = o.w ?? .5, lp = 0; if (o.p) { const e = this.ear, x = o.p[0] - e.p[0], y = o.p[1] - e.p[1], z = o.p[2] - e.p[2], D = Math.hypot(x, y, z), s = (x * e.r[0] + z * e.r[2]) / Math.max(D, .6); pan = clamp(s * .72, -.8, .8); v *= clamp(3.4 / (2.2 + D * .45), .3, 1.4); w *= clamp(.55 + D * .09, .5, 1.8); if (D > 7) lp = clamp(15000 - (D - 7) * 700, 4500, 15000); } if (v < .004) return;
    const s = c.createBufferSource(); s.buffer = this.fx; s.playbackRate.value = o.r || 1; const g = c.createGain(); g.gain.value = v; let N = s; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; N.connect(f); N = f; } N.connect(g); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.dry); } else g.connect(this.dry); const h = c.createGain(); h.gain.value = w * (this.map === 'gym' ? 1 : .8); g.connect(h); h.connect(this.send); s.start(now, Math.max(0, t0 + this.o0), d);
  }
  // 경기 신호 -> 소리
  bind(m) {
    const gym = this.map === 'gym'; m.on((e, d) => {
      const P = d.p && d.p.rig ? [d.p.x, 1, d.p.z] : d.p; switch (e) {
        case 'bounce': this.play(gym ? 'drib' : 'dribo', { p: d.p, v: clamp(.30 + (d.v || 5) * .055, .3, 1), r: R(.95, 1.06), w: .55 }); break;
        case 'floor': if (d.v > .5) this.play(gym ? 'bounce' : 'dribo', { p: d.p, v: clamp(d.v * .13, .06, 1), r: R(.94, 1.05) * (d.v < 2 ? 1.08 : 1), gap: .03 }); break;
        case 'rim': if (d.v > .25) this.play('rim', { p: [0, 3, 1.6], v: clamp(d.v * .16, .10, 1), r: R(.96, 1.07), gap: .05, w: .7 }); break;
        case 'board': if (d.v > .3) this.play('board', { p: [0, 3.4, 1.2], v: clamp(d.v * .14, .1, 1), r: R(.95, 1.05), gap: .06, w: .6 }); break;
        case 'net': this.play(gym ? 'net' : 'chain', { p: [0, 2.8, 1.6], v: gym ? (d.clean ? 1.15 : .7) : (d.clean ? .80 : .55), r: R(.95, 1.05), w: .5 }); break;
        case 'squeak': if (gym) this.play('squeak', { p: P, v: R(.16, .30), r: R(.82, 1.05), gap: .10, w: .8 }); else this.play('cloth', { p: P, v: .55, r: R(1.1, 1.35), gap: .1 }); break;
        case 'jump': this.play('step', { p: P, v: .8, r: .9 }); this.play('breath', { p: P, v: .22, r: R(.95, 1.1), t: .03, gap: .6, w: .3 }); this.play('cloth', { p: P, v: .35, t: .05 }); break;
        case 'land': this.play('land', { p: P, v: clamp(.35 + (d.v || .5) * .5, .4, .9), r: R(.92, 1.06), w: .6 }); if (gym && Math.random() < .4) this.play('squeak', { p: P, v: .16, r: .9, t: .03, gap: .1 }); break;
        case 'thud': this.play('fall', { p: P, v: .95, w: .7 }); this.play('breath', { p: P, v: .30, r: .85, t: .08 }); break;
        case 'swipe': this.play('whoosh', { p: P, v: .22, k: 0, r: R(1.1, 1.3) }); break; case 'poke': this.play('slap', { p: P, v: .22, r: R(.8, .95) }); break;
        case 'body': if (d.v > .8) { this.play('dribo', { p: d.p, v: clamp(d.v * .075, .06, .45), r: R(.64, .78), gap: .07, w: .3 }); this.play('cloth', { p: d.p, v: clamp(d.v * .05, .05, .3), r: R(1, 1.2), gap: .12 }); } break;
        case 'steal': this.play('slap', { p: P, v: .55, r: .92 }); break; case 'block': this.play('slap', { p: d.at, v: 1, r: .82 }); this.play('boom', { v: .42, w: .2 }); break;
        case 'bump': this.play('cloth', { p: d.p, v: clamp(d.v * .16, .2, .8), r: .85 }); this.play('land', { p: d.p, v: clamp(d.v * .05, .05, .3), r: 1.25, gap: .2 }); break;
        case 'own': this.play('catch', { p: P, v: .5, r: R(.92, 1.05) }); break; case 'fake': this.play('cloth', { p: P, v: .4 }); break; case 'move': this.play('cloth', { p: P, v: .38, r: R(1, 1.2) }); break; case 'release': this.play('cloth', { p: P, v: .25, r: 1.2 }); break;
        case 'dunkTry': this.play('whoosh', { p: P, v: .5, k: 1, t: .12 }); break; case 'dunk': this.play('rim', { p: [0, 3, 1.6], v: 1.2, r: .86, w: .9 }); this.play('board', { p: [0, 3.4, 1.2], v: .7, r: .9, t: .01 }); this.play('boom', { v: d.poster ? .95 : .65, w: .25 }); this.play('breath', { p: P, v: .4, r: .9 }); break;
        case 'clank': this.play('rim', { p: [0, 3, 1.6], v: 1, r: .95 }); break; case 'rimoff': this.play('rim', { p: [0, 3, 1.6], v: .22, r: 1.1 }); break;
        case 'whistle': this.play(d.why === 'clock' ? 'buzzer' : 'whistle', { v: d.why === 'clock' ? .30 : .26, w: .8 }); break; case 'over': this.play('buzzer', { v: .34, w: .9 }); break; case 'special': this.play('rise', { v: .30, w: .3 }); this.play('boom', { v: .7, t: .62, w: .3 }); break;
      }
    });
  }
}
