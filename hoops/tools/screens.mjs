// 모든 화면을 차례로 열어 글자와 단추까지 함께 찍는다: OUT=폴더 NAME=접두어 [ONLY=title,pick] node tools/app.mjs tools/screens.mjs 너비 높이 "q=low&fix=1&step=1" [touch]
export default async a => {
  const out = process.env.OUT || '.', nm = process.env.NAME || 's', only = process.env.ONLY && process.env.ONLY.split(','), P = a.p, ok = n => !only || only.includes(n);
  const run = (t, dt = 1 / 30) => P.evaluate(({ t, dt }) => { let k = 0; while (k < t) { k += dt; hoops.tick(dt, k >= t); } }, { t, dt }), snap = async n => { if (!ok(n)) return; await P.waitForTimeout(260); await P.screenshot({ path: `${out}/${nm}_${n}.png` }); a.log(n); }, act = x => P.evaluate(x => hoops.act(x), x);
  if (ok('load')) { await P.waitForTimeout(700); await P.screenshot({ path: `${out}/${nm}_load.png` }); }
  await a.until(() => window.hoops && window.hoops.state === 'title', 90000); await P.evaluate(() => { document.querySelector('#load').hidden = true; if (navigator.maxTouchPoints && matchMedia('(pointer: coarse)').matches) { hoops.app.input.kind = 'touch'; hoops.app.ui.touch(); } });
  await run(1.2); await snap('title'); for (const s of ['help', 'opt', 'credit']) if (ok(s)) { await act(s); await snap(s); await act('close'); }
  await act('pick'); await a.until(() => hoops.state === 'pick'); await run(1.0); await snap('pick');
  await act('play'); await a.until(() => hoops.state === 'intro'); await run(.9); await snap('intro'); for (let i = 0; i < 6; i++) { if (await a.state() === 'play') break; await run(.6); }
  await P.evaluate(() => { hoops.m.possession(0); hoops.m.P[0].energy = .6; }); await run(1.1); await snap('attack');
  if (ok('meter')) { await P.evaluate(() => { const m = hoops.m, p = m.P[0]; hoops.app.input.poll = () => ({ x: 0, y: 0, shoot: true, sprint: false }); p.in.shoot = true; p.in.eShoot = 1; hoops.app.input.edges = () => ({}); }); await run(.55, 1 / 60); await snap('meter'); }
  await P.evaluate(() => { const I = hoops.app.input; delete I.poll; delete I.edges; hoops.m.possession(1); hoops.m.P[0].energy = 1; }); await run(1.6); await snap('defend'); if (ok('call')) { await P.evaluate(() => hoops.app.ui.call('포스터 덩크', '상대 득점')); await P.waitForTimeout(200); await snap('call'); }
  if (ok('eye')) { await P.evaluate(() => { hoops.act('view'); hoops.act('view'); hoops.act('view'); }); await run(.3); await snap('eye'); await P.evaluate(() => hoops.act('view')); }
  if (ok('pause')) { await act('pause'); await run(.05); await snap('pause'); await act('resume'); }
  if (ok('result')) { await P.evaluate(() => { const m = hoops.m; m.score = [11, 7]; m.win = m.P[0]; Object.assign(m.stats[0], { fga: 14, fgm: 8, a3: 5, m3: 3, reb: 4, blk: 1, stl: 2, dunk: 1, ank: 1, green: 4 }); Object.assign(m.stats[1], { fga: 12, fgm: 5, a3: 2, m3: 0, reb: 6, blk: 3, stl: 1, dunk: 2, ank: 0, green: 1 }); hoops.result(m); }); await run(1.4); await snap('result'); }
};
