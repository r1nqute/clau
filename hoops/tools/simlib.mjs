// 화면 없이 경기를 돌린다(균형 시험용)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { readPack } from '../js/core/pack.js'; import { MotionDB } from '../js/anim/db.js'; import { Match } from '../js/game/match.js'; import { AI } from '../js/game/ai.js'; import { srand } from '../js/core/math.js'; import { ORDER } from '../js/game/chars.js';
const D = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data/');
export const db = new MotionDB(await readPack(fs.readFileSync(D + 'motion.png'))); export const metas = {}; for (const w of ORDER) metas[w] = (await readPack(fs.readFileSync(D + `char/${w}.png`))).meta;
export function game(a, b, o = {}) {
  srand(o.seed || 1); const m = new Match(db, metas, a, b, o.rule || {}), ai = [new AI(m.P[0], o.la ?? 1), new AI(m.P[1], o.lb ?? 1)]; if (o.log) m.on((n, d) => o.log(n, d, m)); if (o.init) o.init(m, ai); m.start(); let f = 0; const dt = 1 / 60;
  while (m.phase !== 'over' && f < 60 * (o.max || 600)) { m.frame = f++; ai[0].update(dt, m); ai[1].update(dt, m); m.update(dt); if (o.each) o.each(m, f, ai); for (const p of m.P) if (!isFinite(p.an.x + p.an.root[1] + p.hd.p[0])) throw new Error('NaN ' + f + ' ' + (p.act && p.act.type) + ' ' + p.hd.mode); if (!isFinite(m.ball.p[0])) throw new Error('ball NaN ' + f); }
  return { m, f, ai };
}
