// 공과 손 사이가 벌어지는 순간 찾기: 쥐고 있다고 보는 손바닥에서 공 겉면까지의 거리
// node tools/grip.mjs [공격] [수비] [씨앗] [초] [문턱 mm]
import { game } from './simlib.mjs';
const [, , a = 'dunker', b = 'shooter', seed = '1', sec = '120', th = '60'] = process.argv, G = {}, H = Array(12).fill(0); let n = 0;
game(a, b, { seed: +seed, la: 2, lb: 2, max: +sec, rule: { target: 99 }, each: (m, f) => { for (const p of m.P) {
  const h = p.hd; if (!p.has || h.air || h.mode === 'none' || (m.phase === 'ready' && m.t < .01)) continue; let d = 9, tot = 0; for (const [k, w] of [['L', h.wL], ['R', h.wR]]) { if (w < .6) continue; tot++; const q = p.rig.palmPos(k); d = Math.min(d, Math.abs(Math.hypot(h.p[0] - q[0], h.p[1] - q[1], h.p[2] - q[2]) - .1195)); } if (!tot) continue; n++; const mm = d * 1000; H[Math.min(11, Math.floor(mm / 20))]++;
  if (mm > +th) { const k = p.act ? p.act.type + (p.act.style ? ' ' + p.act.style : '') : '-' + h.mode, g = G[k] ||= { n: 0, mx: 0, ex: '' }; g.n++; if (mm > g.mx) { g.mx = mm; g.ex = `f${f} ${p.id} ${p.act ? p.act.t.toFixed(2) : ''} 잡은 뒤 ${(h.held || 0).toFixed(2)}`; } }
} } });
console.log(a, b, '쥔 프레임', n, '|', H.map((v, i) => `${i * 20}+:${v}`).join(' ')); console.log(Object.entries(G).sort((p, q) => q[1].mx - p[1].mx).map(([k, v]) => `  ${k}: ${v.n}번, 가장 멀리 ${v.mx.toFixed(0)}mm (${v.ex})`).join('\n'));
