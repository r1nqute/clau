// 오래 돌려 보며 말이 안 되는 순간 찾기: 골반 높이, 바닥에 박힌 발, 겹친 몸, 손을 떠난 공, 멈춘 동작, 숫자 오류
// node tools/sane.mjs [경기 수] [초] [처음 씨앗]
import { game } from './simlib.mjs'; import { skull } from '../js/anim/contact.js';
const [, , N = '6', sec = '120', s0 = '1'] = process.argv, K = ['shooter', 'dribbler', 'dunker', 'blocker'], G = {}; let n = 0;
const bad = (k, v, ex) => { const g = G[k] ||= { n: 0, mx: 0, ex: '' }; g.n++; if (v > g.mx || !(v <= 1e9)) { g.mx = v; g.ex = ex; } };
for (let i = 0; i < +N; i++) {
  const seed = +s0 + i, a = K[seed % 4], b = K[(seed * 3 + 1 + Math.floor(seed / 4)) % 4], st = [{ f: -1, n: 0 }, { f: -1, n: 0 }];
  game(a, b === a ? K[(K.indexOf(a) + 1) % 4] : b, { seed, la: 1 + seed % 3, lb: 1 + (seed + 1) % 3, max: +sec, rule: { target: 99 }, each: (m, f) => {
    n++; const at = p => `${a}-${b} 씨앗 ${seed} f${f} 선수 ${p.id} ${p.act ? p.act.type + ' ' + p.act.t.toFixed(2) : '-'} ${m.phase}`;
    for (const p of m.P) {
      const r = p.rig, an = p.an, y = r.bp(0)[1], leg = r.leg, lo = p.act && (p.act.type === 'fall' || p.act.type === 'getup'); if (!Number.isFinite(y + an.x + an.z + an.yaw + p.hd.p[0])) bad('숫자 오류', Infinity, at(p));
      if (!lo && y < leg * .52) bad('골반이 너무 낮음(m)', leg * .52 - y + .001, at(p)); if (!p.act && y > leg * 1.22) bad('동작 없이 떠 있음(m)', y - leg * 1.22, at(p));
      if (!lo) for (const k of ['L', 'R']) { const q = r.bp(r.legb[k].f); if (q[1] < .02) bad('발목이 바닥 아래(m)', .02 - q[1], at(p)); if (q[1] > y + .12) bad('발이 골반보다 높음(m)', q[1] - y, at(p)); }
      const h = r.bp(r.ix.head)[1]; if (!lo && h < y + .25) bad('머리가 골반 옆(m)', y + .25 - h, at(p));
      const S = st[p.id]; if (!p.act && Math.abs(an.f - S.f) < 1.3 && Math.hypot(p.body.vx, p.body.vz) > 2.2) { S.n++; if (S.n > 14) bad('달리는데 동작이 멈춤(프레임)', S.n, at(p)); } else { S.n = 0; S.f = an.f; }
      if (p.has && !p.hd.air && !(m.phase === 'ready' && m.t < .02)) { let d = 9; for (const k of ['L', 'R']) { const q = r.palmPos(k); d = Math.min(d, Math.abs(Math.hypot(p.hd.p[0] - q[0], p.hd.p[1] - q[1], p.hd.p[2] - q[2]) - .1195)); } if (d > .30) bad('쥔 공이 손에서 30cm 넘게 떨어짐(m)', d, at(p)); }
    }
    const [p, q] = m.P, r1 = p.rig.bp(p.rig.ix.spine01 ?? 0), r2 = q.rig.bp(q.rig.ix.spine01 ?? 0), d = Math.hypot(r1[0] - r2[0], r1[1] - r2[1], r1[2] - r2[2]); if (d < .24) bad('두 몸통이 겹침(m)', .24 - d, at(p)); const H = [p, q].map(x => skull(x.rig)), hd = Math.hypot(H[0][0] - H[1][0], H[0][1] - H[1][1], H[0][2] - H[1][2]), lie = [p, q].some(x => x.act && (x.act.type === 'fall' || x.act.type === 'getup')); if (hd < .16) bad('두 머리가 겹침(m)', .16 - hd, at(p));
    if (!lie) for (const [i, x] of [p, q].entries()) { const g = m.P[1 - i].rig, a = g.bp(g.ix.root), b = g.bp(g.ix.neck01), u = b.map((v, c) => v - a[c]), t = Math.max(0, Math.min(1, u.reduce((s, v, c) => s + v * (H[i][c] - a[c]), 0) / u.reduce((s, v) => s + v * v, 0))), l = Math.hypot(...a.map((v, c) => v + u[c] * t - H[i][c])); if (l < .16) bad('머리가 상대 몸통 속(m)', .16 - l, at(x)); }
    const B = m.ball; if (B.live && B.p[1] < .05) bad('공이 바닥 아래(m)', .05 - B.p[1], at(p));
  } });
}
console.log(`경기 ${N}개, ${n}프레임`); for (const [k, g] of Object.entries(G).sort((x, y) => y[1].n - x[1].n)) console.log(`  ${k}: ${g.n}번, 가장 심한 값 ${Number(g.mx).toFixed(3)} (${g.ex})`); if (!Object.keys(G).length) console.log('  이상 없음');
