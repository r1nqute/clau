// 팔다리가 상대 몸을 얼마나 파고드는지 잰다: 몸통·머리·허벅지·정강이를 굵은 막대로 보고, 무릎·발·팔꿈치·손이 그 안에 들어간 깊이를 센다
// node tools/clip.mjs [경기 수] [초] [처음 씨앗] [문턱 mm]
import { game } from './simlib.mjs';
const [, , N = '3', sec = '110', s0 = '1', th = '50'] = process.argv, K = ['shooter', 'dribbler', 'dunker', 'blocker'], G = {}, W = {}, runs = [], long = []; let n = 0, hitF = 0;
const seg = (p, a, b) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = u[0] * u[0] + u[1] * u[1] + u[2] * u[2] || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1] + (p[2] - a[2]) * u[2]) / l)); return Math.hypot(p[0] - a[0] - u[0] * t, p[1] - a[1] - u[1] * t, p[2] - a[2] - u[2] * t); }, mid = (a, b) => a.map((x, i) => (x + b[i]) / 2);
for (let i = 0; i < +N; i++) {
  const seed = +s0 + i, a = K[seed % 4], b0 = K[(seed * 3 + 1 + Math.floor(seed / 4)) % 4], b = b0 === a ? K[(K.indexOf(a) + 1) % 4] : b0;
  const live = {}; game(a, b, { seed, la: 1 + seed % 3, lb: 1 + (seed + 1) % 3, max: +sec, rule: { target: 99 }, each: (m, f) => {
    n++; let any = false; for (const p of m.P) {
      const o = m.opp(p), g = p.rig, r = o.rig, I = r.ix, B = [['몸통', r.bp(I.root), r.bp(I.neck01), .13], ['머리', r.bp(I.head), r.bp(I.head).map((x, k) => x + (k === 1 ? .10 : 0)), .09]]; for (const k of 'LR') { const l = r.legb[k]; B.push(['허벅지', r.bp(l.u1), r.bp(l.s1), .07], ['정강이', r.bp(l.s1), r.bp(l.f), .045]); }
      const Q = []; for (const k of 'LR') { const l = g.legb[k], A = g.arm[k], kn = g.bp(l.s1), an = g.bp(l.f), el = g.bp(A.f1), wr = g.bp(A.w); Q.push(['무릎', kn, .05], ['정강이', mid(kn, an), .045], ['발목', an, .04], ['발끝', g.bp(l.t), .03], ['팔꿈치', el, .035], ['아래팔', mid(el, wr), .03], ['손', g.palmPos(k), .025]); }
      const seen = {}, w = p.act ? p.act.type : p.has ? '공' : o.has ? '수비' : '맨몸';
      for (const [qn, q, qr] of Q) for (const [bn, x, y, br] of B) { const d = br + qr - seg(q, x, y); if (d > +th / 1000) { any = true; const c = G[qn + ' → ' + bn] ||= { n: 0, mx: 0, ex: '' }; c.n++; W[w] = (W[w] || 0) + 1; seen[qn + ' → ' + bn] = Math.max(seen[qn + ' → ' + bn] || 0, d); if (d > c.mx) { c.mx = d; c.ex = `${a}-${b} 씨앗 ${seed} f${f} 선수 ${p.id} ${w}${p.act ? ' ' + p.act.t.toFixed(2) : ''} / 상대 ${o.act ? o.act.type : '-'}`; } } }
      for (const k of new Set([...Object.keys(seen), ...Object.keys(live).filter(x => x[0] === String(p.id)).map(x => x.slice(1))])) { const id = p.id + k, r = live[id]; if (seen[k]) { if (r) { r.n++; r.mx = Math.max(r.mx, seen[k]); } else live[id] = { n: 1, mx: seen[k], f, w }; } else if (r) { runs.push(r.n); if (r.n > 6) long.push([r.n, r.mx, `${k} ${a}-${b} 씨앗 ${seed} f${r.f} 선수 ${p.id} ${r.w} / 상대 ${o.act ? o.act.type : '-'}`]); delete live[id]; } }
    } if (any) hitF++;
  } });
}
console.log(`경기 ${N}개, ${n}프레임 중 ${hitF}프레임(${(hitF / n * 100).toFixed(1)}%)에서 ${th}mm 넘게 파고듦`); for (const [k, g] of Object.entries(G).sort((x, y) => y[1].n - x[1].n)) console.log(`  ${k}: ${g.n}번, 가장 깊은 ${(g.mx * 1000).toFixed(0)}mm (${g.ex})`); console.log('  상황별', Object.entries(W).sort((a, b) => b[1] - a[1]).map(x => x.join(' ')).join(', '));
runs.sort((x, y) => x - y); console.log(`  이어진 길이(프레임): 가운데 ${runs[runs.length >> 1]}, 90% ${runs[Math.floor(runs.length * .9)]}, 최대 ${runs[runs.length - 1]}, 0.1초 넘게 ${long.length}번`); for (const [n, mx, t] of long.sort((x, y) => y[0] * y[1] - x[0] * x[1]).slice(0, 7)) console.log(`    ${n}프레임 ${(mx * 1000).toFixed(0)}mm ${t}`);
