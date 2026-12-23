'use strict';
// 싸움 위에 덧그리는 것들. 갈래마다 붓이 다르다.
(function () {
  const B = window.B, TAU = Math.PI * 2;
  B.COL = { 소리: '#ff7a4d', 이름: '#f6f8f3', 몸: '#f1bd52', 끈: '#6ea6ee', 자리: '#d58bd0', 막이: '#8fd0bd', 회복: '#b6e3a1', 상대: '#ff3b2e' };
  B.FX = class {
    constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.L = []; this.run = false; this.fit(); }
    fit() { const r = this.cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); this.w = r.width || 300; this.h = r.height || 300; this.cv.width = this.w * d; this.cv.height = this.h * d; this.d = d; }
    add(life, draw, delay) { this.L.push({ t: -(delay || 0), life, draw, r: Math.random }); if (!this.run) { this.run = true; this.last = performance.now(); requestAnimationFrame(t => this.tick(t)); } }
    tick(t) {
      const dt = Math.min(50, t - this.last) * (B.speed || 1); this.last = t; const g = this.g; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, this.w, this.h);
      this.L = this.L.filter(p => { p.t += dt; if (p.t >= 0 && p.t < p.life) { g.save(); p.draw(g, p.t / p.life); g.restore(); } return p.t < p.life; });
      if (this.L.length) requestAnimationFrame(x => this.tick(x)); else { this.run = false; g.clearRect(0, 0, this.w, this.h); }
    }
    // 맞은 자리에 갈래의 붓을 댄다. k: 세기 1~3
    hit(way, k, x, y) {
      if (B.calm()) return; const w = this.w, h = this.h, R = Math.random; x = x || w * (0.38 + R() * 0.24); y = y || h * (0.36 + R() * 0.22); k = k || 1; const c = B.lost('red') && way === '소리' ? '#c9c9c9' : B.COL[way] || '#fff', S = Math.min(w, h * 1.1);
      if (way === '소리') for (let i = 0; i < 3 + (k > 2 ? 2 : 0); i++) this.add(560, (g, p) => { const e = 1 - Math.pow(1 - p, 3); g.globalAlpha = (1 - p) * 0.9; g.strokeStyle = c; g.lineWidth = (7 - i) * (1 - p) * k * 0.7 + 1; g.beginPath(); g.ellipse(x, y, S * (0.08 + 0.42 * e), S * (0.07 + 0.36 * e), 0, 0, TAU); g.stroke(); }, i * 70);
      else if (way === '이름') { const a = -0.5 + R() * 0.3, L = S * (0.5 + 0.12 * k), dots = Array.from({ length: 9 }, () => [R(), R() - 0.5, 1 + R() * 4]); this.add(480, (g, p) => { const q = Math.min(1, p * 2.6), f = p < 0.45 ? 1 : 1 - (p - 0.45) / 0.55; g.translate(x, y); g.rotate(a); g.globalAlpha = f; g.fillStyle = c; g.beginPath(); const n = 22; for (let i = 0; i <= n; i++) { const u = i / n * q; g.lineTo(-L / 2 + u * L, -Math.sin(u * Math.PI) * 13 * k - 2 - u * 5); } for (let i = n; i >= 0; i--) { const u = i / n * q; g.lineTo(-L / 2 + u * L, Math.sin(u * Math.PI * 0.9) * 9 * k + 2); } g.fill(); for (const d of dots) if (q > d[0]) { g.beginPath(); g.arc(-L / 2 + d[0] * L, d[1] * 60 * k, d[2], 0, TAU); g.fill(); } }); }
      else if (way === '몸') { for (let i = 0; i < Math.min(3, k + 1); i++) { const a = [-0.8, 0.75, 0.05][i] + (R() - 0.5) * 0.3, L = S * 0.62; this.add(300, (g, p) => { const q = 1 - Math.pow(1 - p, 4); g.translate(x, y); g.rotate(a); g.globalAlpha = 1 - p * p; g.fillStyle = c; const m = -L / 2 + L * q, s = Math.max(-L / 2, m - L * 0.8); g.beginPath(); g.moveTo(s, 0); g.quadraticCurveTo((s + m) / 2, -9 * k * (1 - p), m, 0); g.quadraticCurveTo((s + m) / 2, 5 * k * (1 - p), s, 0); g.fill(); }, i * 60); } this.burst(x, y, c, 8 * k); }
      else if (way === '끈') for (let i = 0; i < 3; i++) { const a = i * 1.05 + R(), r = S * 0.24; this.add(560, (g, p) => { const q = Math.min(1, p * 2.2); g.translate(x, y); g.rotate(a); g.globalAlpha = p < 0.55 ? 1 : 1 - (p - 0.55) / 0.45; g.strokeStyle = c; g.lineWidth = 5; g.setLineDash([9, 5]); g.lineDashOffset = -p * 60; g.beginPath(); g.ellipse(0, 0, r * (1.7 - 0.7 * q), r * 0.34, 0, 0, TAU * q); g.stroke(); }, i * 55); }
      else { this.add(520, (g, p) => { const q = Math.min(1, p * 3), s = S * 0.17 * (2.1 - 1.1 * q); g.translate(x, y); g.rotate(-0.12); g.globalAlpha = p < 0.5 ? q : 1 - (p - 0.5) / 0.5; g.strokeStyle = c; g.lineWidth = 6; g.strokeRect(-s, -s, s * 2, s * 2); g.lineWidth = 2; g.strokeRect(-s + 9, -s + 9, s * 2 - 18, s * 2 - 18); }); this.burst(x, y, c, 12 * k); }
    }
    burst(x, y, c, n) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 40 + Math.random() * 130, r = 1.5 + Math.random() * 3; this.add(420 + Math.random() * 260, (g, p) => { const e = 1 - Math.pow(1 - p, 2); g.globalAlpha = 1 - p; g.fillStyle = c; g.beginPath(); g.arc(x + Math.cos(a) * v * e, y + Math.sin(a) * v * e + 60 * p * p, r * (1 - p * 0.6), 0, TAU); g.fill(); }); } }
    // 상대가 할퀸 자국
    claw(n) { if (B.calm()) return; const w = this.w, h = this.h, c = B.lost('red') ? '#dcdcdc' : B.COL.상대; for (let i = 0; i < 3; i++) this.add(380, (g, p) => { const q = 1 - Math.pow(1 - p, 3); g.globalAlpha = 1 - p; g.fillStyle = c; g.beginPath(); const x0 = w * (0.28 + i * 0.17), y0 = h * 0.46, L = h * 0.56 * q; g.moveTo(x0, y0); g.quadraticCurveTo(x0 + 26, y0 + L / 2, x0 - 34, y0 + L); g.quadraticCurveTo(x0 + 6, y0 + L / 2, x0, y0); g.fill(); }, i * 35 + (n || 0) * 40); }
    // 매듭이 조여지는 순간
    knot() { if (B.calm()) return; const x = this.w / 2, y = this.h * 0.45, S = Math.min(this.w, this.h); this.add(900, (g, p) => { g.globalAlpha = 1 - p; g.strokeStyle = '#ffe9b8'; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r0 = S * 0.12 + S * 0.5 * p, r1 = r0 + S * 0.3 * (1 - p); g.lineWidth = i % 3 ? 2 : 5; g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.stroke(); } }); for (let i = 0; i < 4; i++) this.add(700, (g, p) => { const e = 1 - Math.pow(1 - p, 3); g.globalAlpha = 1 - p; g.strokeStyle = '#fff'; g.lineWidth = 8 * (1 - p) + 1; g.beginPath(); g.arc(x, y, S * (0.05 + 0.6 * e), 0, TAU); g.stroke(); }, i * 90); this.burst(x, y, '#ffe9b8', 34); }
    storm() { for (let i = 0; i < 5; i++) setTimeout(() => this.hit(['소리', '이름', '몸', '끈', '자리'][i], 2), i * 70); }
    guard() { if (B.calm()) return; const w = this.w, h = this.h; this.add(420, (g, p) => { g.globalAlpha = (1 - p) * 0.85; g.strokeStyle = B.COL.막이; for (let i = 0; i < 3; i++) { g.lineWidth = 5 - i; g.beginPath(); g.arc(w / 2, h * 1.28, h * (0.42 + i * 0.05 + 0.04 * p), Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } }); }
    heal() { if (B.calm()) return; for (let i = 0; i < 12; i++) { const x = Math.random() * this.w, r = 2 + Math.random() * 3; this.add(800, (g, p) => { g.globalAlpha = Math.sin(p * Math.PI) * 0.9; g.fillStyle = B.COL.회복; g.beginPath(); g.arc(x, this.h * (1 - 0.35 * p), r, 0, TAU); g.fill(); }, i * 30); } }
  };
})();
