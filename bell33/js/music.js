'use strict';
// 가락. 장구와 북, 가야금, 거문고, 해금, 대금을 모두 합성해서 짠다. 녹음한 소리는 없다.
(function () {
  const B = window.B, A = B.audio;
  // 숫자는 다섯 음 가운데 몇째인지, 쌍점 뒤는 몇 칸을 끄는지. 다섯을 넘으면 한 옥타브 위다. ‘.’은 쉼
  const P = s => { const out = []; let at = 0; for (const w of s.trim().split(/\s+/)) { const [a, b] = w.split(':'), n = +(b || 1); if (a !== '.') out.push([at, +a, n]); at += n; } return { L: out, n: at }; };
  const MINOR = [0, 3, 5, 7, 10], MAJOR = [0, 2, 5, 7, 9];   // 계면조, 평조
  const hz = (base, sc, i) => { const o = Math.floor(i / 5), k = ((i % 5) + 5) % 5; return base * Math.pow(2, o + sc[k] / 12); };

  // ───── 악기 ─────
  function band(g) {
    const K = A.kit(), ac = K.ac, rv = ac.createGain(); rv.gain.value = 0.32; g.connect(rv); rv.connect(K.wet);
    const bus = (v, p) => { const b = ac.createGain(); b.gain.value = v; if (p && ac.createStereoPanner) { const q = ac.createStereoPanner(); q.pan.value = p; b.connect(q); q.connect(g); } else b.connect(g); return b; };
    const L = bus(1, -0.22), R = bus(1, 0.24), C = bus(1), I = {
      kung(t, v) { K.tone(L, 'sine', 112, t, 0.003, 0.3, 0.55 * v, 72); K.noise(L, t, 0.002, 0.03, 0.12 * v, 'lowpass', 520, 0.7); },
      deok(t, v) { K.noise(R, t, 0.001, 0.045, 0.24 * v, 'bandpass', 1750, 1.1); K.tone(R, 'triangle', 452, t, 0.001, 0.05, 0.1 * v, 330); },
      buk(t, v) { K.tone(C, 'sine', 74, t, 0.004, 0.5, 0.75 * v, 47); K.tone(C, 'triangle', 150, t, 0.002, 0.09, 0.16 * v, 80); K.noise(C, t, 0.002, 0.05, 0.16 * v, 'lowpass', 380, 0.7); },
      rim(t, v) { K.tone(C, 'square', 820, t, 0.001, 0.03, 0.045 * v, 640); K.noise(C, t, 0.001, 0.025, 0.1 * v, 'bandpass', 2400, 2); },
      kkw(t, v, open) { for (const [f, a] of [[1290, 0.05], [2130, 0.04], [3370, 0.028], [4790, 0.016]]) K.tone(R, 'sine', f, t, 0.001, open ? 0.42 : 0.09, a * v, f * 0.985); },
      jing(t, v) { for (const [f, a, d] of [[148, 0.16, 3.4], [151, 0.14, 3.4], [297, 0.08, 2.4], [452, 0.05, 1.7], [611, 0.03, 1.2]]) K.tone(C, 'sine', f, t, 0.03, d, a * v, f * 0.994); },
      // 뜯는 줄. bend면 한 음 위에서 꺾어 내린다
      str(f, t, v, o) {
        o = o || {}; const s = ac.createBufferSource(), q = ac.createGain(); s.buffer = K.pluckBuf(f); q.gain.value = v; s.connect(q); q.connect(o.low ? C : f > 330 ? R : L);
        if (o.bend) { s.playbackRate.setValueAtTime(1.122, t); s.playbackRate.setTargetAtTime(1, t + 0.09, 0.05); }
        else if (o.vib) { const l = ac.createOscillator(), a = ac.createGain(); l.frequency.value = 5.4; a.gain.setValueAtTime(0, t + 0.16); a.gain.linearRampToValueAtTime(0.02, t + 0.55); l.connect(a); a.connect(s.playbackRate); l.start(t); l.stop(t + 2.3); }
        s.start(t); s.stop(t + 2.4);
      },
      // 부는 소리와 긋는 소리
      line(f, t, d, v, kind, from) {
        const q = ac.createGain(), at = kind === 'dae' ? 0.09 : 0.045; q.gain.setValueAtTime(0.0001, t); q.gain.linearRampToValueAtTime(v, t + at); q.gain.setValueAtTime(v, t + Math.max(at, d - 0.05)); q.gain.linearRampToValueAtTime(0.0001, t + d + 0.1);
        const l = ac.createOscillator(), la = ac.createGain(); l.frequency.value = kind === 'dae' ? 4.8 : 5.9; la.gain.setValueAtTime(0, t + 0.12); la.gain.linearRampToValueAtTime(f * (kind === 'dae' ? 0.011 : 0.014), t + 0.5); l.connect(la); l.start(t); l.stop(t + d + 0.12);
        const parts = kind === 'dae' ? [['sine', 1, 1], ['sine', 2, 0.22], ['triangle', 3, 0.05]] : [['sawtooth', 1, 0.5], ['sawtooth', 1.004, 0.35]];
        let to = q; if (kind !== 'dae') { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 1500; b.Q.value = 0.9; const c = ac.createBiquadFilter(); c.type = 'lowpass'; c.frequency.value = 3600; b.connect(c); c.connect(q); to = b; }
        for (const [ty, m, a] of parts) { const o = ac.createOscillator(), x = ac.createGain(); o.type = ty; o.frequency.setValueAtTime((from || f * 0.97) * m, t); o.frequency.exponentialRampToValueAtTime(f * m, t + 0.07); x.gain.value = a; la.connect(o.frequency); o.connect(x); x.connect(to); o.start(t); o.stop(t + d + 0.12); }
        if (kind === 'dae') K.noise(q, t, 0.06, Math.max(0.12, d - 0.05), 0.16, 'bandpass', f * 2, 3); q.connect(C);
      }
    };
    return I;
  }
  // 장단 한 줄. D 덩, K 쿵, d 덕, g 기덕, r 더러러러
  function hit(I, c, t, v, sp) {
    if (c === 'D' || c === 'K') I.kung(t, v); if (c === 'D' || c === 'd') I.deok(t, v * (c === 'D' ? 0.8 : 1));
    if (c === 'g') { I.deok(Math.max(0, t - 0.05), v * 0.4); I.deok(t, v * 0.85); } if (c === 'r') for (let i = 0; i < 5; i++) I.deok(t + i * sp * 0.19, v * (0.6 - i * 0.09));
  }

  // ───── 돌리기 ─────
  function play(def) {
    return function (g) {
      const ac = A.kit().ac, I = band(g), sp = 60 / def.bpm / def.div, st = { mel: () => !B.lost('hum'), r: Math.random }; let n = 0, t = ac.currentTime + 0.12;
      const go = until => { while (t < until) { def.at(I, n, t, sp, st); n++; t += sp; } };
      if (def.bed) def.bed(A.kit(), g);
      if (ac.startRendering) { go(ac.length / ac.sampleRate - 0.5); return; }   // 검사용으로 미리 그릴 때
      const tick = () => { if (ac.state !== 'running') return; if (t < ac.currentTime - 0.3) t = ac.currentTime + 0.08; go(ac.currentTime + 0.42); }, tm = setInterval(tick, 120); tick(); g._stop = () => clearInterval(tm);
    };
  }
  // 가락 한 벌을 칸에 맞춰 꺼내 쓰는 도우미
  const tune = (s, base, sc) => { const p = P(s), at = {}; for (const [i, d, l] of p.L) at[i] = [hz(base, sc, d), l, d]; return { n: p.n, at: i => at[((i % p.n) + p.n) % p.n] }; };

  // 로비: 굿거리, 평조
  const LB = tune(`2:3 3:2 4:1 5:3 4:3   3:3 4:1 3:1 2:1 1:6   2:3 3:2 4:1 3:3 2:3   1:2 0:1 1:3 2:6
    5:3 6:2 5:1 4:3 5:3   3:3 4:2 3:1 2:6   1:3 2:2 3:1 4:2 3:1 2:2 1:1   0:3 1:3 2:6`, 196, MAJOR);
  const LB2 = tune(`.:12 5:6 4:6 .:12 2:9 .:3   7:6 6:6 5:9 .:3 .:12 2:9 .:3`, 392, MAJOR);
  A.song('lobby', play({
    bpm: 58, div: 3, bed(K, g) { K.wind(g, 0.018, 520); },
    at(I, n, t, sp, st) {
      const b = Math.floor(n / 12), s = n % 12, c = 'D.gK.rK.gK.r'[s]; if (b > 0 && c !== '.') hit(I, c, t, (s ? 0.26 : 0.42) * (0.85 + st.r() * 0.25), sp);
      if (!st.mel()) return; const m = LB.at(n); if (m) { I.str(m[0], t, 0.2, { bend: m[2] === 1 && m[1] > 3, vib: m[1] >= 3 }); if (m[1] >= 6) I.str(m[0] / 2, t + sp * 1.5, 0.1); }
      if (s === 0 && b % 2 === 0) I.str(98, t, 0.16, { low: 1 }); if (Math.floor(b / 8) % 2) { const q = LB2.at(n); if (q) I.line(q[0], t, q[1] * sp * 0.92, 0.05, 'dae'); }
    }
  }));

  // 싸움: 자진모리, 계면조
  const BT = tune(`5:2 4:1 3:2 2:1 3:3 .:3   2:2 1:1 2:2 3:1 0:3 .:3   5:2 4:1 5:2 6:1 5:1 4:1 3:1 2:3   3:2 2:1 1:2 0:1 0:3 .:3
    7:3 6:2 5:1 6:2 5:1 4:3   5:2 4:1 3:2 4:1 5:3 .:3   3:1 4:1 5:1 4:1 3:1 2:1 3:1 2:1 1:1 2:3   1:2 0:1 1:2 2:1 0:3 .:3`, 220, MINOR);
  const BP = ['D..K..K.dKd.', 'D.dKd.K.dKd.', 'D..K..K.dKd.', 'DrdKd.KddKdd'];
  A.song('battle', play({
    bpm: 112, div: 3,
    at(I, n, t, sp, st) {
      const b = Math.floor(n / 12), s = n % 12, c = BP[b % 4][s]; if (c !== '.') hit(I, c, t, (s ? 0.62 : 0.95) * (0.9 + st.r() * 0.15), sp);
      if (s === 0 || s === 6) I.buk(t, s ? 0.4 : 0.62); if (b % 8 > 3 && (s === 3 || s === 9)) I.kkw(t, 0.6); if (b % 8 === 0 && s === 0) I.jing(t, 0.8);
      const r = [110, 110, 130.8, 98][b % 4]; if (s === 0 || s === 5 || s === 8) I.str(s === 5 ? r * 1.5 : r, t, s ? 0.18 : 0.26, { low: 1 });
      if (!st.mel()) return; const sec = Math.floor(b / 8) % 3, m = BT.at(n); if (m && sec < 2) I.str(m[0] * (sec ? 2 : 1), t, sec ? 0.15 : 0.2, { bend: m[2] % 5 === 1, vib: m[1] > 2 }); if (m && sec > 0) I.line(m[0], t, m[1] * sp * 0.9, 0.05, 'hae');
    }
  }));

  // 묶인 것: 휘모리, 계면조
  const BS = tune(`5:3 4:1 5:2 3:2   4:1 3:1 2:2 3:4   5:3 6:1 7:2 6:2   5:1 4:1 3:1 2:1 3:4   7:2 6:1 5:1 6:2 5:2   4:2 3:1 2:1 3:4   2:1 3:1 4:1 5:1 4:2 3:1 2:1   0:6 .:2`, 293.7, MINOR);
  const HP = ['D.D.KdK.', 'D.D.KdKd', 'D.D.KdK.', 'DdDdKdKd'];
  A.song('boss', play({
    bpm: 148, div: 2, bed(K, g) { K.hum(g, 73.4, 0.035); K.wind(g, 0.02, 300); },
    at(I, n, t, sp, st) {
      const b = Math.floor(n / 8), s = n % 8, c = HP[b % 4][s]; if (c !== '.') hit(I, c, t, (s ? 0.6 : 0.95) * (0.9 + st.r() * 0.15), sp); if (s === 0 || s === 2) I.buk(t, s ? 0.55 : 0.85); if (b % 4 === 3 && s > 3) I.buk(t, 0.4 + s * 0.04);
      if (b % 16 > 3 && s % 2 === 1) I.kkw(t, s === 5 ? 0.75 : 0.42, s === 5); if (b % 8 === 0 && s === 0) I.jing(t, 1.1);
      const r = [73.4, 73.4, 87.3, 65.4][Math.floor(b / 2) % 4]; if (s === 0 || s === 3 || s === 6) I.str(s === 3 ? r * 2 : r, t, 0.26, { low: 1 });
      if (!st.mel()) return; const sec = Math.floor(b / 8) % 4; if (!sec) return; const m = BS.at(n); if (!m) return; I.line(m[0] * (sec === 3 ? 2 : 1), t, m[1] * sp * 0.92, sec === 3 ? 0.04 : 0.06, 'hae'); if (sec > 1) I.str(m[0], t, 0.14, { bend: m[2] % 5 === 1 });
    }
  }));

  // 이야기: 북도 없이 드문드문
  const ST = tune(`0:4 2:2 3:6   .:12   3:4 4:2 3:3 2:3   1:6 .:6   2:4 3:2 5:6   .:12   4:4 3:2 2:3 1:3   0:6 .:6`, 174.6, MINOR);
  A.song('story', play({
    bpm: 50, div: 3, bed(K, g) { K.hum(g, 87.3, 0.012); K.wind(g, 0.02, 380); },
    at(I, n, t, sp, st) { const s = n % 12; if (s === 0) I.buk(t, 0.14); if (!st.mel()) return; const m = ST.at(n); if (m && st.r() < 0.94) { I.str(m[0], t, 0.15, { bend: m[2] === 1, vib: m[1] > 3 }); if (m[1] >= 6 && st.r() < 0.6) I.str(m[0] * 1.5, t + sp * 3, 0.06); } }
  }));

  // 슬픈 자리: 진양조
  const SD = tune(`3:4 4:2 3:6   2:4 1:2 0:6   3:4 5:2 4:3 3:3   2:9 .:3   5:4 4:2 3:3 4:3   3:4 2:2 1:6   2:4 1:2 0:3 -1:3   0:9 .:3`, 164.8, MINOR);
  A.song('sad', play({
    bpm: 42, div: 3, bed(K, g) { K.hum(g, 82.4, 0.012); },
    at(I, n, t, sp, st) { const b = Math.floor(n / 12), s = n % 12; if (!st.mel()) { if (s === 0) I.buk(t, 0.12); return; } const m = SD.at(n); if (!m) return; if (Math.floor(b / 8) % 2) I.line(m[0] * 2, t, m[1] * sp * 0.94, 0.05, 'dae'); if (Math.floor(b / 8) % 2 === 0 || m[1] > 3) I.str(m[0], t, 0.17, { bend: m[2] % 5 === 1, vib: 1 }); }
  }));

  // 종 앞에서
  const BL = tune(`5:3 7:3 8:6   .:12   7:3 5:3 4:6   .:12   3:3 5:3 7:6   .:12   6:3 4:3 5:6   .:12`, 261.6, MAJOR);
  A.song('bell', play({
    bpm: 60, div: 3, bed(K, g) { K.hum(g, 66, 0.03); K.hum(g, 66.4, 0.02); },
    at(I, n, t, sp, st) { const s = n % 24; if (s === 0) I.jing(t, 0.35); if (!st.mel()) return; const m = BL.at(n); if (m) I.str(m[0], t, 0.12, { vib: 1 }); }
  }));

  // 서른세 번: 북에서 시작해 하나씩 얹힌다
  const FN = tune(`2:3 3:3 4:6   5:3 4:3 3:6   2:3 4:3 5:6   6:3 5:3 5:6   7:3 6:3 5:6   4:3 5:3 3:6   2:3 3:2 4:1 3:3 1:3   2:9 .:3`, 196, MAJOR);
  A.song('final', play({
    bpm: 66, div: 3, bed(K, g) { K.hum(g, 98, 0.016); },
    at(I, n, t, sp, st) {
      const b = Math.floor(n / 12), s = n % 12, k = Math.min(1, b / 16); if (s === 0) I.buk(t, 0.35 + k * 0.3); if (s === 6 && b > 1) I.buk(t, 0.2 + k * 0.2); if (b > 7) { const c = 'D.gK.rK.gK.r'[s]; if (c !== '.') hit(I, c, t, 0.3 + k * 0.2, sp); } if (b % 8 === 0 && s === 0) I.jing(t, 0.6);
      if (!st.mel()) return; const m = FN.at(n); if (!m) return; if (b > 3) I.str(m[0], t, 0.19, { vib: 1 }); if (b > 11) I.line(m[0] * 2, t, m[1] * sp * 0.95, 0.05, 'dae'); if (b > 19) I.line(m[0], t, m[1] * sp * 0.95, 0.05, 'hae');
    }
  }));

  // 소리 검사: 화면 없이 sec초를 미리 그린다
  A.renderSong = async (name, sec) => A.render(sec, () => { A.amb(null); A.amb(name); });
})();
