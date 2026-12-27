// 표지 사진: 자동 경기를 돌려 원하는 장면(덩크, 드리블)을 골라 기록에서 다시 꺼내 찍는다
// EV=dunk OFF=-.12 CAMS="[[눈],[보는 곳],화각];…" NAME=이름 node tools/app.mjs tools/covers.mjs 1920 1080 "q=high&fix=1&step=1&auto=3&me=dunker&op=blocker&seed=3"
import fs from 'fs';
export default async a => {
  await a.until(() => window.hoops && window.hoops.state === 'title', 90000); await a.p.evaluate(() => hoops.act('play')); await a.until(() => hoops.state === 'intro');
  const r = await a.p.evaluate(async ({ EV, OFF, CAMS, W, NTH, EXPO, DOF, MAX }) => {
    const h = hoops, w = h.E.w, g = h.E.g; h.app.cfg.rep = 0; for (let i = 0; i < 300 && h.state === 'intro'; i++) h.tick(1 / 30, false); let hit = null, n = 0, log = []; h.m.on((e, d) => { if (e === EV && !hit && ++n >= NTH) hit = { t: h.rec.t, i: d.p && d.p.id !== undefined ? d.p.id : 0, e, d: { style: d.style, poster: d.poster, type: d.type } }; });
    for (let k = 0; k < MAX * 60 && !hit; k++) { h.tick(1 / 60, false); if (k % 600 === 0) await new Promise(r => setTimeout(r)); } if (!hit) return { log: '장면 없음', L: [] }; for (let k = 0; k < 75; k++) h.tick(1 / 60, false);
    const cam = h.cam, L = [], P0 = g.post.expo; g.post.expo = P0 * EXPO; cam.fit = f => f; const run = (t, dt) => { w.src = h.rec.apply(t, w); w.gazeAt = null; w.update(dt); return w.src; };
    const off = OFF, c = document.createElement('canvas'), nx = Math.min(CAMS.length, 2); for (const o of off) { const T = hit.t + o; w.V.forEach(v => v.cloth && v.cloth.reset()); for (let t = T - .9; t < T; t += 1 / 60) run(t, 1 / 60); const s = run(T, 1 / 240), p = s.pos[hit.i], q = s.pos[1 - hit.i]; for (const C of CAMS) { const [e, l, f] = new Function('p', 'q', 'b', 'return ' + C)(p, q, s.ball || h.m.ball.p); cam.snap(); cam.tripod(1 / 60, e, l, f, { T: .01, E: .01, hand: 0, foc: [p.x, p.y !== undefined ? p.y + 1.2 : 1.6, p.z], dof: DOF }); g.frame(h.E.st); L.push(h.E.cv.toDataURL('image/png')); } } g.post.expo = P0; delete cam.fit; return { log: JSON.stringify(hit) + ' ' + h.m.score, L };
  }, { EV: process.env.EV || 'dunk', OFF: (process.env.OFF || '-.1').split(',').map(Number), CAMS: (process.env.CAMS || '[[2.6,1.1,4.6],[p.x,2.1,p.z],40]').split(';'), W: 960, NTH: +(process.env.NTH || 1), EXPO: +(process.env.EXPO || 1), DOF: +(process.env.DOF || .02), MAX: +(process.env.MAX || 150) });
  a.log(r.log); r.L.forEach((u, i) => fs.writeFileSync(`${process.env.OUT || '.'}/${process.env.NAME || 'cover'}_${i}.png`, Buffer.from(u.split(',')[1], 'base64')));
};
