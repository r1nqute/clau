// 자동 대전으로 균형을 잰다: node tools/balance.mjs [대진마다 판수] [난이도 0~3] [시작 씨앗] [a:b,c:d ...]
import { fork } from 'child_process'; import os from 'os'; import { fileURLToPath } from 'url';
const ME = fileURLToPath(import.meta.url);
if (process.send) {
  const { game } = await import('./simlib.mjs');
  process.on('message', q => {
    const R = { a: q.a, b: q.b, i: q.i, s: {}, n: {}, near: 0, fr: 0 }, up = (k, d = 1) => { R.n[k] = (R.n[k] || 0) + d; }; let shot = null;
    const { m } = game(q.a, q.b, { seed: q.seed, la: q.l, lb: q.l2 ?? q.l, max: 500, log: (e, d, m) => {
      if (e === 'shotStart') shot = d.type; if (e === 'release' || e === 'dunk' || e === 'clank') { const L = m.lastShot, k = L.p.id + (L.type === 'jumper' ? (L.pts === 3 ? '3' : '2') : L.type[0]), s = R.s[k] = R.s[k] || [0, 0, 0, 0, 0, 0]; s[0]++; s[1] += L.P; s[2] += L.ct; s[3] += L.tm; s[4] += L.make ? 1 : 0; if (L.poster) up('poster' + L.p.id); }
      if (e === 'block') { const L = m.lastShot, k = d.s.id + (L.type === 'jumper' ? (L.pts === 3 ? '3' : '2') : L.type[0]), s = R.s[k] = R.s[k] || [0, 0, 0, 0, 0, 0]; s[5]++; } if (e === 'whistle') up(d.why); if (e === 'steal') up('st' + d.p.id); if (e === 'ankle') up('an' + d.p.id + d.k[0]); if (e === 'ready') up('pos'); if (e === 'move') up('mv' + d.p.id + d.kind); if (e === 'special') up('sp' + d.p.id); if (e === 'fake') up('fk' + d.p.id); if (e === 'own' && d.how === 'reb') up('rb' + d.p.id + (m.off === d.p.id && !m.needClear ? 'o' : 'd')); },
      each: m => { if (!m.live) return; R.fr++; const [p, o] = m.P, d = Math.hypot(p.an.x - o.an.x, p.an.z - o.an.z), dn = x => x.act && (x.act.type === 'fall' || x.act.type === 'getup'); if (!dn(p) && !dn(o) && Math.abs(p.an.lastH[1] - o.an.lastH[1]) < .5 && d < .42) R.near++; } });
    R.win = m.win ? m.win.id : -1; R.score = m.score; R.t = m.time; process.send(R);
  }); process.send('ready');
} else {
  const [, , n = 12, l = 2, s0 = 1, only] = process.argv, O = ['shooter', 'dribbler', 'dunker', 'blocker'], K = { shooter: '슈터', dribbler: '드리블러', dunker: '덩커', blocker: '블로커' }, pairs = only ? only.split(',').map(x => x.split(':')) : O.flatMap((a, i) => O.slice(i + 1).map(b => [a, b])), jobs = [], out = []; const [la, lb] = String(l).split('/').map(Number);
  for (let k = 0; k < +n; k++) pairs.forEach(([a, b], i) => jobs.push(k % 2 ? { a: b, b: a, i, l: lb ?? la, l2: la, seed: +s0 * 1000 + k * 17 + i } : { a, b, i, l: la, l2: lb ?? la, seed: +s0 * 1000 + k * 17 + i }));
  const N = Math.min(os.cpus().length, 4, jobs.length); let live = N; const t0 = Date.now();
  for (let w = 0; w < N; w++) { const c = fork(ME); c.on('message', r => { if (r !== 'ready') out.push(r); const j = jobs.shift(); if (j) c.send(j); else { c.kill(); if (!--live) done(); } }); }
  const pc = (x, y) => y ? Math.round(100 * x / y) + '%' : '-';
  function done() {
    const tot = {}; for (const o of O) tot[o] = { w: 0, n: 0, s: {}, k: {} }; let T = 0;
    pairs.forEach(([a, b], i) => { const rs = out.filter(r => r.i === i), w = [0, 0], pt = [0, 0]; let t = 0, near = 0, fr = 0; for (const r of rs) { const f = r.a === a && !(a === b) ? 0 : a === b ? 0 : 1; if (r.win >= 0) w[r.win ^ f]++; pt[0] += r.score[f]; pt[1] += r.score[1 - f]; t += r.t; near += r.near; fr += r.fr; } T += t; tot[a].w += w[0]; tot[b].w += w[1]; tot[a].n += rs.length; tot[b].n += rs.length; console.log(`${K[a]} : ${K[b]}  승 ${w[0]}-${w[1]}  점수 ${(pt[0] / rs.length).toFixed(1)}-${(pt[1] / rs.length).toFixed(1)}  ${(t / rs.length) | 0}초  겹침 ${(100 * near / fr).toFixed(2)}%`); });
    for (const r of out) for (const id of [0, 1]) { const q = tot[id ? r.b : r.a]; for (const k in r.s) if (+k[0] === id) { const u = q.s[k[1]] = q.s[k[1]] || [0, 0, 0, 0, 0, 0]; r.s[k].forEach((x, j) => u[j] += x); } for (const k in r.n) { const g = k.match(/^([a-z]+)([01])(.*)$/); if (!g) { if (id === 0) tot.all = { ...(tot.all || {}), [k]: ((tot.all || {})[k] || 0) + r.n[k] }; } else if (+g[2] === id) q.k[g[1] + g[3]] = (q.k[g[1] + g[3]] || 0) + r.n[k]; } }
    for (const o of O) { const q = tot[o]; if (!q.n) continue; console.log(`${K[o]} 승률 ${pc(q.w, q.n)}  ` + ['3', '2', 'l', 'f', 'd'].filter(k => q.s[k]).map(k => { const s = q.s[k], a = s[0]; return `${{ 3: '3점', 2: '중거리', l: '레이업', f: '플로터', d: '덩크' }[k]} ${a} ${pc(s[4], a)}(기대 ${pc(s[1], a)} 방해 ${(s[2] / (a || 1)).toFixed(2)}${k < '4' ? ' 타이밍 ' + (s[3] / (a || 1)).toFixed(2) : ''}) 막힘 ${s[5]}`; }).join(' | ')); console.log('     ' + Object.entries(q.k).sort().map(([k, v]) => k + ' ' + v).join('  ')); }
    console.log('전체', JSON.stringify(tot.all), `${out.length}판, 평균 ${(T / out.length) | 0}초, ${((Date.now() - t0) / 1000).toFixed(1)}초 걸림`);
  }
}
