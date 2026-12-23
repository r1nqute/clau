'use strict';
// 소리 내기. 녹음한 것은 하나도 없고 전부 그때그때 합성한다.
(function () {
  const B = window.B;
  let ac = null, master, dry, wet, noiseBuf, muted = !!(B.store.get('mute')), amb = null, plucks = {}, bellHum = null;

  const now = () => ac.currentTime;
  function env(g, t, a, peak, d, end) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(end || 0.0001, t + a + d);
  }
  // 내보내기: 크기, 좌우, 울림
  function out(vol, pan, rev) {
    const g = ac.createGain(); g.gain.value = vol;
    let n = g;
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = B.clamp(pan, -1, 1); g.connect(p); n = p; }
    n.connect(dry);
    if (rev) { const r = ac.createGain(); r.gain.value = rev; n.connect(r); r.connect(wet); }
    return g;
  }
  function osc(type, f, t, dur, dest, f1, curve) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f1) o.frequency[curve === 'lin' ? 'linearRampToValueAtTime' : 'exponentialRampToValueAtTime'](f1, t + dur);
    o.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  function tone(o, type, f, t, a, d, v, f1) { const g = ac.createGain(); env(g, t, a, v, d); g.connect(o); return osc(type, f, t, a + d, g, f1); }
  function noise(o, t, a, d, v, type, f, q, f1) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const b = ac.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q || 0.7;
    if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    const g = ac.createGain(); env(g, t, a, v, d);
    s.connect(b); b.connect(g); g.connect(o); s.start(t, Math.random() * 1.5); s.stop(t + a + d + 0.05);
  }

  const S = {
    step(o, t, p) {
      const k = p.surf || 'plain', v = p.soft ? 0.35 : p.hard ? 1.25 : 0.8, r = 0.92 + Math.random() * 0.16;
      if (k === 'water') { noise(o, t, 0.012, 0.17, 0.5 * v, 'bandpass', 900 * r, 0.8, 380); noise(o, t + 0.05, 0.02, 0.14, 0.22 * v, 'bandpass', 2300 * r, 1.2, 1200); }
      else if (k === 'snow') { noise(o, t, 0.01, 0.05, 0.3 * v, 'bandpass', 1900 * r, 0.9); noise(o, t + 0.045, 0.012, 0.07, 0.24 * v, 'bandpass', 2700 * r, 1.1); }
      else if (k === 'metal') { noise(o, t, 0.003, 0.05, 0.4 * v, 'bandpass', 700, 0.8); tone(o, 'sine', 812 * r, t, 0.002, 0.13, 0.12 * v); tone(o, 'sine', 1273 * r, t, 0.002, 0.09, 0.07 * v); }
      else if (k === 'gravel') { for (let i = 0; i < 3; i++) noise(o, t + i * 0.022 + Math.random() * 0.01, 0.003, 0.03, (0.34 - i * 0.07) * v, 'bandpass', 1500 * r + i * 500, 1); }
      else if (k === 'reed') { noise(o, t, 0.02, 0.12, 0.26 * v, 'highpass', 3200 * r, 0.6); noise(o, t, 0.004, 0.05, 0.3 * v, 'lowpass', 420, 0.7); }
      else { noise(o, t, 0.003, 0.055, 0.5 * v, 'lowpass', 520 * r, 0.8); tone(o, 'sine', 118 * r, t, 0.003, 0.07, 0.32 * v, 66); }
    },
    heart(o, t) { tone(o, 'sine', 62, t, 0.012, 0.13, 0.95, 44); tone(o, 'sine', 54, t + 0.19, 0.012, 0.16, 0.7, 38); },
    breath(o, t, p) { const v = p.v || 0.12; noise(o, t, 0.28, 0.3, v, 'bandpass', 760, 0.9, 1100); noise(o, t + 0.62, 0.2, 0.5, v * 0.8, 'bandpass', 620, 0.9, 380); },
    gasp(o, t) { noise(o, t, 0.16, 0.12, 0.6, 'bandpass', 900, 1.3, 2300); noise(o, t + 0.34, 0.06, 0.5, 0.4, 'bandpass', 800, 0.9, 340); },
    keys(o, t, p) { const n = p.n || 4; for (let i = 0; i < n; i++) { const q = t + i * 0.045 + Math.random() * 0.03, f = 2100 + Math.random() * 2600; tone(o, 'sine', f, q, 0.001, 0.22, 0.13); tone(o, 'sine', f * 1.51, q, 0.001, 0.13, 0.07); } noise(o, t, 0.001, 0.02, 0.2, 'highpass', 3000, 0.7); },
    toss(o, t) { noise(o, t, 0.05, 0.13, 0.13, 'bandpass', 700, 0.8, 1800); },
    drum(o, t, p) { // 덩 / 덕 / 쿵
      const k = p.k || 0;
      if (k !== 1) { tone(o, 'sine', 128, t, 0.003, 0.34, 0.85, 74); noise(o, t, 0.002, 0.03, 0.3, 'lowpass', 600, 0.7); }
      if (k !== 2) { noise(o, t, 0.001, 0.05, 0.42, 'bandpass', 1300, 1.4); tone(o, 'triangle', 392, t, 0.001, 0.06, 0.2, 300); }
    },
    creak(o, t) { for (let i = 0; i < 15; i++) { const q = t + 0.42 * Math.pow(i / 15, 0.8) + Math.random() * 0.008; noise(o, q, 0.001, 0.016, 0.7 - i * 0.025, 'bandpass', 420 + i * 34, 6); tone(o, 'sawtooth', 160 + i * 11, q, 0.001, 0.014, 0.12); } },
    knot(o, t) { tone(o, 'sine', 98, t, 0.004, 0.9, 0.8, 49); tone(o, 'triangle', 196, t, 0.004, 0.3, 0.22, 98); noise(o, t, 0.002, 0.09, 0.4, 'lowpass', 900, 0.8); },
    tear(o, t) { for (let i = 0; i < 22; i++) noise(o, t + i * 0.021 + Math.random() * 0.012, 0.002, 0.02, 0.1 + Math.random() * 0.2, 'highpass', 1700 + Math.random() * 2600, 0.8); noise(o, t + 0.42, 0.3, 0.7, 0.16, 'bandpass', 2400, 0.7, 240); },
    lose(o, t) { [523, 392, 330, 262].forEach((f, i) => tone(o, 'sine', f, t + i * 0.16, 0.02, 0.9 - i * 0.1, 0.14, f * 0.985)); noise(o, t, 0.5, 1.2, 0.07, 'bandpass', 3000, 0.6, 300); },
    bite(o, t) { noise(o, t, 0.003, 0.2, 0.9, 'lowpass', 900, 1, 160); tone(o, 'sawtooth', 140, t, 0.004, 0.32, 0.4, 42); tone(o, 'square', 690, t + 0.05, 0.004, 0.24, 0.08, 170); },
    growl(o, t, p) {
      const d = p.d || 1.3, f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
      f.type = 'lowpass'; f.frequency.setValueAtTime(180, t); f.frequency.linearRampToValueAtTime(p.hi || 420, t + d * 0.4); f.frequency.linearRampToValueAtTime(130, t + d); f.Q.value = 3;
      env(g, t, d * 0.25, 0.85, d * 0.75); l.frequency.value = 23; lg.gain.value = 0.35; l.connect(lg); lg.connect(g.gain); l.start(t); l.stop(t + d);
      f.connect(g); g.connect(o); osc('sawtooth', p.f || 52, t, d, f, (p.f || 52) * 0.82); osc('sawtooth', (p.f || 52) * 1.013, t, d, f, (p.f || 52) * 0.8);
    },
    thump(o, t, p) { const v = p.v || 0.8; tone(o, 'sine', 84, t, 0.004, 0.2, v, 40); noise(o, t, 0.003, 0.08, 0.35 * v, 'lowpass', 320, 0.7); },
    pad(o, t) { noise(o, t, 0.004, 0.06, 0.4, 'lowpass', 460, 0.7); tone(o, 'sine', 96, t, 0.004, 0.08, 0.3, 60); },
    snore(o, t) { noise(o, t, 0.7, 0.7, 0.4, 'bandpass', 150, 2.2, 240); noise(o, t + 1.7, 0.4, 0.9, 0.26, 'bandpass', 300, 1.2, 120); },
    howl(o, t) {
      const g = ac.createGain(); env(g, t, 0.5, 0.42, 2.6); g.connect(o);
      const v = ac.createOscillator(), vg = ac.createGain(); v.frequency.value = 5.2; vg.gain.value = 7; v.connect(vg); v.start(t); v.stop(t + 3.2);
      for (const [type, m, a] of [['sine', 1, 1], ['triangle', 1.004, 0.5], ['sine', 2, 0.24]]) {
        const x = ac.createOscillator(), q = ac.createGain(); x.type = type; q.gain.value = a;
        x.frequency.setValueAtTime(210 * m, t); x.frequency.exponentialRampToValueAtTime(455 * m, t + 0.75); x.frequency.setValueAtTime(455 * m, t + 1.5); x.frequency.exponentialRampToValueAtTime(270 * m, t + 3.1);
        vg.connect(x.frequency); x.connect(q); q.connect(g); x.start(t); x.stop(t + 3.2);
      }
    },
    // 웅얼거림. whisper면 숨소리로, 아니면 목청으로 낸다
    babble(o, t, p) {
      const n = p.n || 6, VO = [[730, 1090], [270, 2290], [300, 870], [530, 1840], [570, 840]];
      for (let v = 0; v < (p.voices || 1); v++) {
        let q = t + Math.random() * 0.2; const f0 = (p.f || 130) * (0.75 + Math.random() * 0.7);
        for (let i = 0; i < n; i++) {
          const d = 0.08 + Math.random() * 0.12, fm = VO[(Math.random() * 5) | 0];
          const src = p.whisper ? ac.createBufferSource() : ac.createOscillator();
          if (p.whisper) { src.buffer = noiseBuf; src.loop = true; } else { src.type = 'sawtooth'; src.frequency.setValueAtTime(f0 * (0.9 + Math.random() * 0.25), q); src.frequency.linearRampToValueAtTime(f0 * (0.85 + Math.random() * 0.2), q + d); }
          const g = ac.createGain(); env(g, q, d * 0.3, p.whisper ? 0.55 : 0.3, d * 0.7); g.connect(o);
          for (let k = 0; k < 2; k++) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fm[k]; b.Q.value = 9; const bg = ac.createGain(); bg.gain.value = k ? 0.5 : 1; src.connect(b); b.connect(bg); bg.connect(g); }
          src.start(q, p.whisper ? Math.random() : undefined); src.stop(q + d + 0.03);
          q += d * (1 + Math.random() * 0.6);
        }
      }
    },
    drip(o, t) { const f = 900 + Math.random() * 900; tone(o, 'sine', f, t, 0.002, 0.09, 0.3, f * 1.9); },
    splash(o, t) { noise(o, t, 0.01, 0.5, 0.9, 'bandpass', 700, 0.6, 260); noise(o, t + 0.06, 0.03, 0.7, 0.4, 'highpass', 1800, 0.6); },
    pot(o, t) { for (let k = 0; k < 3; k++) [421, 893, 1480, 2213, 3120].forEach((f, i) => tone(o, i ? 'sine' : 'triangle', f * (1 + k * 0.006), t + k * 0.16, 0.001, 0.5 - i * 0.07, 0.42 / (i + 1))); },
    door(o, t) { noise(o, t, 0.4, 1.4, 0.5, 'lowpass', 160, 1.5, 90); tone(o, 'sine', 147, t + 0.5, 0.05, 1.8, 0.2); tone(o, 'sine', 220, t + 0.7, 0.05, 1.8, 0.16); },
    rumble(o, t, p) { noise(o, t, 0.5, p.d || 1.6, 0.9, 'lowpass', 110, 1.2, 60); },
    found(o, t) { [392, 587, 784].forEach((f, i) => tone(o, 'triangle', f, t + i * 0.09, 0.006, 0.6, 0.15)); },
    named(o, t) { [294, 440, 587, 880].forEach((f, i) => tone(o, 'sine', f, t + i * 0.2, 0.02, 1.7, 0.16)); },
    wrong(o, t) { tone(o, 'sawtooth', 96, t, 0.01, 0.6, 0.3, 61); tone(o, 'sawtooth', 101, t, 0.01, 0.6, 0.3, 58); },
    tick(o, t) { tone(o, 'sine', 640, t, 0.002, 0.05, 0.2, 520); },
    ok(o, t) { tone(o, 'triangle', 440, t, 0.003, 0.16, 0.2); tone(o, 'triangle', 660, t + 0.06, 0.003, 0.22, 0.14); },
    train(o, t) { noise(o, t, 1.6, 3.6, 0.8, 'lowpass', 240, 0.9, 170); noise(o, t + 0.3, 1.6, 2.8, 0.2, 'bandpass', 1500, 0.8, 700); for (let i = 0; i < 12; i++) tone(o, 'sine', 90, t + 0.7 + i * 0.3 + (i % 2) * 0.08, 0.004, 0.08, 0.3, 55); },
    arrow(o, t) { noise(o, t, 0.01, 1.1, 0.4, 'bandpass', 3400, 2.4, 700); tone(o, 'triangle', 220, t, 0.002, 0.2, 0.4, 90); },
    burn(o, t) { noise(o, t, 1.2, 3.2, 0.6, 'lowpass', 300, 0.8, 900); },
    hush(o, t) { noise(o, t, 0.25, 0.4, 0.12, 'highpass', 4200, 0.7); }
  };

  // 보신각 종. 두 소리를 아주 조금 어긋나게 겹쳐 맥놀이를 만든다.
  const PART = [[66, 0.36, 1, 24], [171.6, 0.42, 0.72, 17], [288, 0.9, 0.3, 9], [371, 1.4, 0.26, 7], [486, 0.7, 0.18, 5], [612, 1.9, 0.12, 3.4], [807, 2.3, 0.08, 2.4], [1130, 3, 0.05, 1.5]];
  function bell(vol, o) {
    if (!ac) return; o = o || {};
    const t = now() + (o.at || 0), g = out(vol * 0.5, 0, 0.5), k = o.pitch || 1, dur = o.dur || 1;
    for (const [f, bt, a, d] of PART) for (const s of [0, 1]) {
      const x = ac.createGain(); env(x, t, 0.006 + (f < 100 ? 0.03 : 0), a * 0.32, d * dur); x.connect(g); osc('sine', (f + s * bt) * k, t, d * dur, x);
    }
    noise(g, t, 0.003, 0.12, 0.5, 'lowpass', 420, 0.8); tone(g, 'sine', 92 * k, t, 0.003, 0.16, 0.5, 60);
  }

  // 가야금 뜯는 소리 (카플러스-스트롱)
  function pluckBuf(f) {
    const key = Math.round(f); if (plucks[key]) return plucks[key];
    const sr = 24000, n = sr * 2.4 | 0, b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), N = Math.round(sr / f), r = B.rng(key);
    const l = new Float32Array(N); let lp = 0;
    for (let i = 0; i < N; i++) { lp = lp * 0.45 + (r() * 2 - 1) * 0.55; l[i] = lp; }
    let p = 0;
    for (let i = 0; i < n; i++) { const q = (p + 1) % N, v = l[p]; d[i] = v * (i < 40 ? i / 40 : 1); l[p] = (v * 0.5 + l[q] * 0.5) * 0.9965; p = q; }
    return plucks[key] = b;
  }
  function pluck(f, vol, at, bend) {
    const t = now() + (at || 0), s = ac.createBufferSource(); s.buffer = pluckBuf(f);
    const g = out(vol, (Math.random() - 0.5) * 0.4, 0.45);
    if (bend) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5; lg.gain.setValueAtTime(0, t + 0.25); lg.gain.linearRampToValueAtTime(0.016, t + 0.7); l.connect(lg); lg.connect(s.playbackRate); l.start(t); l.stop(t + 2.3); }
    s.connect(g); s.start(t);
  }

  // 깔리는 소리
  // 곡마다 크기가 고르게 들리도록 곱하는 값 (20초씩 미리 그려서 재고 맞췄다)
  const LV = { story: 2.3, sad: 2, lobby: 1.6, bell: 1.25, final: 1.35, battle: 0.76, boss: 0.6 };
  const AMB = {
    title(g) { return melody(g, 0.42); },
    hub(g) { wind(g, 0.09, 500); return melody(g, 0.3); },
    subway(g) { hum(g, 55, 0.05); hum(g, 110.4, 0.016); wind(g, 0.025, 260); },
    sea(g) { swell(g, 0.12); hum(g, 73, 0.022); },
    snow(g) { wind(g, 0.12, 700); wind(g, 0.05, 1500); },
    cave(g) { hum(g, 49, 0.045); wind(g, 0.03, 300); },
    steppe(g) { wind(g, 0.1, 900); },
    city(g) { hum(g, 82, 0.03); hum(g, 123.6, 0.02); wind(g, 0.03, 420); }
  };
  function hum(g, f, v) { const o = ac.createOscillator(), q = ac.createOscillator(), a = ac.createGain(); o.type = 'triangle'; q.type = 'sine'; o.frequency.value = f; q.frequency.value = f * 1.004; a.gain.value = v; o.connect(a); q.connect(a); a.connect(g); o.start(); q.start(); g._n.push(o, q); }
  function wind(g, v, f) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 1.1;
    const a = ac.createGain(); a.gain.value = v; const l = ac.createOscillator(), lg = ac.createGain(), l2 = ac.createOscillator(), lg2 = ac.createGain();
    l.frequency.value = 0.07 + Math.random() * 0.05; lg.gain.value = f * 0.45; l.connect(lg); lg.connect(b.frequency); l2.frequency.value = 0.11; lg2.gain.value = v * 0.6; l2.connect(lg2); lg2.connect(a.gain);
    s.connect(b); b.connect(a); a.connect(g); s.start(); l.start(); l2.start(); g._n.push(s, l, l2);
  }
  function swell(g, v) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 520; const a = ac.createGain(); a.gain.value = v * 0.6;
    const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 0.13; lg.gain.value = v * 0.45; l.connect(lg); lg.connect(a.gain); s.connect(b); b.connect(a); a.connect(g); s.start(); l.start(); g._n.push(s, l);
  }
  // 드문드문 뜯는 가락. 정해 둔 곡이 아니라 다섯 음 안에서 걸어 다닌다.
  const SC5 = [155.6, 207.7, 233.1, 277.2, 311.1, 415.3, 466.2];
  function melody(g, v) {
    let i = 3, stop = false, tm;
    const go = () => {
      if (stop || !ac) return;
      if (ac.state === 'running' && !muted) {
        i = B.clamp(i + [-2, -1, -1, 1, 1, 2][(Math.random() * 6) | 0], 0, SC5.length - 1);
        pluck(SC5[i], v, 0, i === 3 || Math.random() < 0.3);
        if (Math.random() < 0.22) pluck(SC5[Math.max(0, i - 3)], v * 0.7, 0.05);
        if (Math.random() < 0.2) pluck(SC5[B.clamp(i + 1, 0, 6)], v * 0.7, 0.42);
      }
      tm = setTimeout(go, 900 + Math.random() * 2600);
    };
    tm = setTimeout(go, 700);
    g._stop = () => { stop = true; clearTimeout(tm); };
  }

  const A = B.audio = {
    get on() { return !!ac && ac.state === 'running'; },
    get ctx() { return ac; },
    get muted() { return muted; },
    wake() {
      if (ac) { if (ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); return; }   // 아이폰은 전화가 오면 interrupted가 된다
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      try { ac = new C(); } catch (e) { ac = null; return; }
      this.setup(ac.destination);
    },
    setup(dest) {
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
      master = ac.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(comp); comp.connect(dest);
      dry = ac.createGain(); dry.connect(master); wet = ac.createGain(); wet.gain.value = B.lost && B.lost('echo') ? 0 : 0.8;
      const sr = ac.sampleRate; noiseBuf = ac.createBuffer(1, sr * 2, sr); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ir = ac.createBuffer(2, sr * 2.6 | 0, sr);
      for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < q.length; i++) { const k = i / q.length; lp += ((Math.random() * 2 - 1) - lp) * (0.5 - k * 0.42); q[i] = lp * Math.pow(1 - k, 2.6); } }
      const cv = ac.createConvolver(); cv.buffer = ir; wet.connect(cv); cv.connect(master);
      if (amb) { const n = amb.name; amb = null; this.amb(n); }
      if (bellHum && bellHum.want) { const w = bellHum.want; bellHum = null; this.hum(w); }
    },
    // name: 소리 이름, o: {v 크기, pan 좌우, rev 울림, …}
    play(name, o) {
      if (!ac || muted || ac.state !== 'running') return;
      o = o || {}; const f = S[name]; if (!f) return;
      try { f(out(o.vol === undefined ? 0.6 : o.vol, o.pan, o.rev === undefined ? 0.22 : o.rev), now() + (o.at || 0), o); } catch (e) { /* 소리는 실패해도 게임은 돈다 */ }
    },
    bell(v, o) { if (ac && !muted && ac.state === 'running') bell(v, o); },
    pluck(i, v, at) { if (ac && !muted && ac.state === 'running') pluck(SC5[B.clamp(i, 0, 6)], v || 0.12, at, true); },
    // 그치지 않는 서른세 번째 종소리. 귀가 트인 사람에게는 늘 들린다.
    hum(v) {
      if (!ac) { bellHum = { want: v }; return; }
      if (!bellHum || !bellHum.g) {
        const g = ac.createGain(); g.gain.value = 0; g.connect(master);
        for (const [f, a] of [[66, 0.5], [66.36, 0.5], [171.6, 0.16], [172.02, 0.16], [343.4, 0.03]]) { const o = ac.createOscillator(), q = ac.createGain(); o.frequency.value = f; q.gain.value = a; o.connect(q); q.connect(g); o.start(); }
        bellHum = { g };
      }
      bellHum.want = v; const t = now(); bellHum.g.gain.cancelScheduledValues(t); bellHum.g.gain.setTargetAtTime(v, t, v ? 1.2 : 0.02);
    },
    amb(name) {
      if (amb && amb.name === name) return;
      if (!ac) { amb = { name }; return; }
      if (amb && amb.g) { const o = amb.g, t = now(); if (o._stop) o._stop(); o.gain.cancelScheduledValues(t); o.gain.setTargetAtTime(0, t, 0.5); setTimeout(() => { for (const n of o._n) try { n.stop(); } catch (e) { /* 이미 멈춤 */ } o.disconnect(); }, 2600); }
      amb = { name };
      if (!name || !AMB[name]) return;
      const g = ac.createGain(); g._n = []; g.gain.value = 0; g.connect(master); g.gain.setTargetAtTime(LV[name] || 1, now(), 1.1); AMB[name](g); amb.g = g;
    },
    // js/music.js가 가락을 짜는 데 쓰는 연장
    kit() { return { ac, wet, tone, noise, env, osc, hum, wind, swell, pluckBuf }; },
    song(name, fn) { AMB[name] = fn; if (ac && amb && amb.name === name && !amb.g) { amb = null; A.amb(name); } },
    // 메아리를 내놓으면 울림이 모두 사라진다
    dry(on) { if (wet) wet.gain.setTargetAtTime(on ? 0 : 0.8, now(), 0.05); },
    toggle() { muted = !muted; B.store.set('mute', muted ? 1 : 0); if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, now(), 0.03); return muted; },
    // 검사용: 미리 그려서 파형을 본다
    async render(sec, fn) { const keep = [ac, master, dry, wet, noiseBuf]; ac = new OfflineAudioContext(2, 44100 * sec, 44100); const m = muted; muted = false; this.setup(ac.destination); fn(S, out, bell, pluck); const b = await ac.startRendering();[ac, master, dry, wet, noiseBuf] = keep; muted = m; return b; }
  };
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume().catch(() => {}); });
  // 손가락은 뗄 때만 소리를 켤 수 있다. 어디를 눌러도 깨어나게 한다
  for (const t of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, () => A.wake(), { capture: true, passive: true });
})();
