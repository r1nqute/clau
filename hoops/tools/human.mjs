// 사람처럼 하는 봇으로 잰 균형: 공격은 "골대로 질주하고 슛 버튼"만 되풀이하고, 수비는 늦게 따라가고 늦게 뛴다.
// node tools/human.mjs [대진마다 판수] [상대 난이도] [씨앗] [사람 쪽 선수들] [상대 선수들] [rush|skill]
// rush: 돌진과 버튼만. skill: 앞이 막히면 드리블 기술을 쓰고 덩크 타이밍도 맞춘다. shoot: skill에 더해, 앞이 비면 멀리서도 쏜다
import { fork } from 'child_process'; import { fileURLToPath } from 'url'; const ME = fileURLToPath(import.meta.url);
if (process.send) {
  const { db, metas } = await import('./simlib.mjs'), { Match } = await import('../js/game/match.js'), { AI } = await import('../js/game/ai.js'), { srand, hypot2, rnd, rand } = await import('../js/core/math.js'), { C, rimDist } = await import('../js/sim/court.js');
  class Human {      // 손이 느린 사람
    constructor(p, o) { this.p = p; this.o = o; this.h = []; this.t = 0; this.shotT = -1; this.steer = 0; }
    update(dt, m) {
      const p = this.p, i = p.in, q = m.opp(p); i.x = i.z = 0; i.sprint = false; this.t += dt; this.h.push([this.t, q.x, q.z]); while (this.h.length > 2 && this.h[1][0] < this.t - .30) this.h.shift(); if (!m.live) { i.shoot = false; this.was = null; return; }
      const go = (x, z, s) => { const l = hypot2(x, z); if (l < .08) return; i.x = x / l; i.z = z / l; i.sprint = s; };
      if (p.has) {
        this.shotT = -1; if (p.shot) { const a = p.act; i.shoot = p.shot.type === "jumper" ? a && a.t < a.tR + this.err : a && a.tG && this.o.skill ? a.t < a.tG + this.err : true; return; } i.shoot = false; if (this.was !== 'a') { this.was = 'a'; this.side = rnd() < .5 ? -1 : 1; this.err = rand(-.09, .09); }
        if (m.needClear) { const l = hypot2(p.x, p.z - C.rim[2]) || 1; go(p.x / l, Math.max(.3, (p.z - C.rim[2]) / l), true); return; }
        const d = rimDist(p.x, p.z), dx = C.rim[0] - p.x, dz = C.rim[2] - p.z; let s = 0; const g = q.dist(p); if (g < 1.6 && d > 2.5) s = this.side * .55; go(dx / d + dz / d * s, dz / d - dx / d * s, true); this.cd = (this.cd || 0) - dt; if (this.o.skill && g < 1.75 && d > 2.2 && this.cd <= 0 && !p.act && p.hd.mode === 'dribble') { const h = p.hd.h > 0 ? 1 : -1; i.eMove = 1; this.cd = rand(.7, 1.2); this.side = -h; const c = dx / d, n = dz / d; i.x = c * .4 + n * h * .9; i.z = n * .4 - c * h * .9; this.side = h; return; }
        if (!p.act && (d < (p.canDunk ? 2.7 : 3.1) || (this.o.shoot && d < 7.4 && g > 1.7))) { i.eShoot = 1; i.shoot = true; }
        if (p.energy >= 1) i.eSpecial = 1; return;
      }
      i.shoot = false; this.was = 'd';
      if (q.has) {
        const h = this.h[0], d = rimDist(h[1], h[2]), k = Math.min(1.25, d * .5) / d, x = h[1] + (C.rim[0] - h[1]) * k, z = h[2] + (C.rim[2] - h[2]) * k; go(x - p.x, z - p.z, hypot2(x - p.x, z - p.z) > .7); if (q.shot && !q.shot.released) { if (this.shotT < 0) { this.shotT = 0; this.jt = rand(.18, .42); } this.shotT += dt; if (this.shotT > this.jt && !this.jd && q.dist(p) < 2.2) { this.jd = true; i.eShoot = 1; } } else { this.shotT = -1; this.jd = false; }
        if (p.energy >= 1 && p.ch.id === 'blocker') i.eSpecial = 1; return;
      }
      const b = m.ball.p; go(b[0] - p.x, b[2] - p.z, true); if (hypot2(b[0] - p.x, b[2] - p.z) < 1 && b[1] > 2.3 && m.ball.v[1] < 0 && rnd() < .1) i.eShoot = 1;
    }
  }
  process.on('message', q => {
    srand(q.seed); const m = new Match(db, metas, q.a, q.b), H = new Human(m.P[0], q), A = new AI(m.P[1], q.l), R = { ...q, s: [{}, {}], pos: [0, 0], pts: [0, 0] }; let own = -1, pend = null;
    const rec = (id, k, make, blk) => { const s = R.s[id][k] = R.s[id][k] || [0, 0, 0]; s[0]++; if (make) s[1]++; if (blk) s[2]++; };
    m.on((n, d) => { if (n === 'ready') R.pos[d.p.id]++; if (n === 'turn') R.pos[d.p.id]++; if (n === 'release' || n === 'dunk' || n === 'clank') { const L = m.lastShot; rec(L.p.id, L.type, L.make); } if (n === 'block') { const L = m.lastShot; if (d.s) { const s = R.s[d.s.id][L.type] = R.s[d.s.id][L.type] || [0, 0, 0]; if (m.ballOwner === null && !L.counted) { s[2]++; } } } if (n === 'basket') R.pts[d.p.id] += d.pts; });
    m.start(); let f = 0; while (m.phase !== 'over' && f < 60 * 420) { m.frame = f++; H.update(1 / 60, m); A.update(1 / 60, m); m.update(1 / 60); } R.win = m.win ? m.win.id : -1; R.score = m.score; process.send(R);
  }); process.send('ready');
} else {
  const [, , n = 4, l = 1, s0 = 1, as = 'dunker,blocker,dribbler,shooter', bs = 'shooter,dribbler,dunker,blocker', mode = 'rush'] = process.argv, jobs = [], out = [], K = { shooter: '슈터', dribbler: '드리블러', dunker: '덩커', blocker: '블로커' }, T = { jumper: '점프슛', layup: '레이업', floater: '플로터', dunk: '덩크' }; for (let k = 0; k < +n; k++) for (const a of as.split(',')) for (const b of bs.split(',')) jobs.push({ a, b, l: +l, skill: mode !== 'rush', shoot: mode === 'shoot', seed: +s0 * 7919 + k * 131 + a.length * 7 + b.length + b.charCodeAt(1) });
  let live = 4; for (let w = 0; w < 4; w++) { const c = fork(ME); c.on('message', r => { if (r !== 'ready') out.push(r); const j = jobs.shift(); if (j) c.send(j); else { c.kill(); if (!--live) done(); } }); }
  const fmt = (rs, id) => { const s = {}; let pos = 0, pts = 0; for (const r of rs) { pos += r.pos[id]; pts += r.pts[id]; for (const k in r.s[id]) { const u = s[k] = s[k] || [0, 0, 0]; r.s[id][k].forEach((x, i) => u[i] += x); } } return `공격당 ${(pts / pos).toFixed(2)}점  ` + ['dunk', 'layup', 'floater', 'jumper'].filter(k => s[k]).map(k => `${T[k]} ${s[k][0]} (${Math.round(100 * s[k][1] / (s[k][0] || 1))}%, 막힘 ${s[k][2]})`).join(' '); };
  function done() {
    console.log(`난이도 ${l}, ${mode}, ${out.length}판`); for (const a of as.split(',')) { const rs = out.filter(r => r.a === a); console.log(`[사람: ${K[a]}] 이김 ${rs.filter(r => r.win === 0).length}/${rs.length}  ` + fmt(rs, 0)); }
    console.log('- 상대별로 사람이 내준 점수'); for (const b of bs.split(',')) { const rs = out.filter(r => r.b === b); console.log(`[상대: ${K[b]}] 상대가 이김 ${rs.filter(r => r.win === 1).length}/${rs.length}  ` + fmt(rs, 1)); }
  }
}
