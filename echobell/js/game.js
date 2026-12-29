'use strict';
// 상태
let S = null; // 저장되는 것
const G = { mode: 'title', t: 0, map: null, p: null, mobs: [], drops: [], proj: [], tele: [], zones: [], runes: [], boss: null, cam: { x: 0, y: 0 }, tilt: 0, tiltTo: 0, light: 0, clear: [], res: 0, resT: 0, ult: null, frz: 0, letter: 0, fade: 0, respawn: [], dps: 0 };
const newSave = name => ({ v: 1, name, cls: 'novice', lv: 1, exp: 0, gold: 100, pot: 5, q: 0, qn: 0, eq: { weapon: { s: 'weapon', g: 0, a: 0, e: 0, p: 0 } }, bag: [], kills: {}, hidden: [], side: {}, flags: {}, sk: [0, 0, 0, 0, 0, 0], cos: 0, coss: [0], title: 0, stat: {}, pity: {}, week: null, re: 0, daily: null, map: 't1', stamp: 0, look: null, keys: null, vol: null, zoom: 'fit', seen: {} });
const cls = () => CLASSES[S.cls], quest = () => Q[S.q], region = () => REGIONS[G.map.act];

// 능력치. 장비로 벌어지는 차이는 최대 1.54배 (강화 1.3 × 세트 1.1 × 각인 1.08)
function gearF(w) { let f = 0; const now = actOf(S.lv); for (const s in SLOTS) { const g = S.eq[s]; f += (w[s] || 0) * (g ? GRADES[g.g].f * (g.g === 3 ? 1 : .94 ** Math.max(0, now - g.a)) * (1 + .03 * g.e) : .84); } return f; }
function setBonus() { let b = 0; for (const s in SLOTS) { const g = S.eq[s]; if (g) b += g.g === 3 ? .02 : g.g === 2 ? .01 : 0; } return b; }
const engrave = () => S.hidden.length * .08 / 6;
const atkPow = () => stdAtk(S.lv) * gearF(ATKW) * (1 + setBonus()) * (1 + engrave()) * (cls().pw || .95) * Coop.pow();
const maxHp = () => Math.round(baseHp(S.lv) * cls().hp * gearF(HPW));
function buffV(k) { let v = 0; for (const b of G.p.buffs) v += b[k] || 0; return v; }

// ---------- 지도 ----------
function enter(id, at, quiet) {
  const M = G.map = makeMap(id); if (Coop.F && M.boss !== Coop.bosses()[Coop.F.b]) Coop.leave(); S.map = id.startsWith('b') || id.startsWith('h') ? 'f' + id[1] + 'b' : id; S.seen[id] = 1;
  for (const k of ['mobs', 'drops', 'proj', 'tele', 'zones', 'runes', 'respawn', 'clear']) G[k] = []; FX.clear(); G.boss = null; G.tilt = G.tiltTo = 0; G.light = 0; G.frz = 0;
  if (id === 't6' && S.flags.end) M.bg = 'bg6_r';
  const p = G.p; let e = M.start; if (at === 'R') e = { x: M.w - 170, y: M.g }; if (at === 'S') { const s = M.portals.find(q => q.secret); if (s) e = { x: s.x - 40, y: s.y }; } if (at === 'L' && M.k === 'f') e = { x: 150, y: M.g };
  Object.assign(p, { x: e.x, y: e.y, vx: 0, vy: 0, on: true, lad: null, dash: 0, act: 0, dir: at === 'R' ? -1 : 1 });
  for (const s of M.spawns) spawnMob(s); if (M.boss) startBoss(M.boss, G.hard);
  if (M.k === 'f' && id.endsWith('a') && S.side[M.act] === 1) { const c = M.plats.filter(q => !q.ground && !q.hide && !q.bob && !q.move), q = c[Math.floor(c.length * .4)]; M.sideSpot = { x: q.x + q.w * .3, y: q.y }; }
  placeCast(); if (M.k === 'h' && S.hidden.includes(M.act)) M.opened = 1;
  Img.bg(M.bg); Snd.play(M.boss ? M.bgm : region().bgm); G.cam.x = clamp(p.x - W / 2, 0, M.w - W); G.cam.y = clamp(p.y - H * .68, 0, M.h - H); G.fade = 1; UI.mapName(M); UI.refresh(); if (!quiet) save();
}
function placeCast() { const M = G.map; M.npcs = M.npcs.filter(n => ['smith', 'shop', 'vill'].includes(n.id)); if (M.k === 't') for (const [id, at, a, b, x] of CAST) if (at === M.id && S.q >= a && S.q < b) M.npcs.push({ id, x, y: M.g }); }
let warping = false;
function warp(id, at) { if (warping) return; warping = true; Snd.fx('portal'); UI.iris(() => { enter(id, at); warping = false; }); }
const platUnder = (x, y, vy, dt) => { let best = null; for (const p of G.map.plats) if (solid(p) && x > p.x - 8 && x < p.x + p.w + 8 && y <= p.y + 6 && y + vy * dt >= p.y - 1 && (!best || p.y < best.y)) best = p; return best; };
const solid = p => !p.hide || p.show > 0;

function updateMap(dt) {
  const M = G.map, b = Beat.now(); let frozen = null;
  if (M.zones.length) { const c = G.t % 6.5; frozen = c > 4 ? 1 : 0; if (frozen && !G.frz) { Snd.fx('tele'); } G.frz = frozen; }
  for (const p of M.plats) {
    if (p.bob) { const ph = (b / 4) % 2, tgt = (ph < 1) === (p.bob > 0) ? -34 : 34, y = lerp(p.y, p.y0 + tgt, 1 - .02 ** dt); p.dy = y - p.y; p.y = y; }
    if (p.move) { const hold = frozen && M.zones.some(z => p.x0 + p.w / 2 > z.x && p.x0 < z.x + z.w); if (!hold) { p.mt = (p.mt || p.x0) + dt; const x = p.x0 + Math.sin(p.mt * .9) * p.move; p.dx = x - p.x; p.x = x; } else p.dx = 0; }
    if (p.hide) { let on = G.light > 0; if (M.fog) on = G.clear.some(c => Math.abs(c.x - p.x - p.w / 2) < 420 && Math.abs(c.y - p.y) < 330); p.show = clamp((p.show || 0) + (on ? dt * 5 : -dt * 1.6), 0, 1); }
  }
  G.light = Math.max(0, G.light - dt); G.clear = G.clear.filter(c => (c.t += dt) < 7);
  if (M.tilt) G.tiltTo = Math.sin(G.t * .45) * .07; G.tilt = lerp(G.tilt, G.tiltTo, 1 - .1 ** dt);
  for (const r of G.respawn) r.t -= dt; const rs = G.respawn.filter(r => r.t <= 0); if (rs.length) { G.respawn = G.respawn.filter(r => r.t > 0); rs.forEach(r => { const m = spawnMob(r.s); FX.burst(m.x, m.y - 24, 16, ['#fff', '#b8e8ff'], { g: -60, s: 140, k: 1 }); }); }
}

// ---------- 주인공 ----------
function makePlayer() { return G.p = { x: 0, y: 0, vx: 0, vy: 0, w: 26, h: 62, dir: 1, on: true, hp: maxHp(), jumps: 0, act: 0, actT: 0, frame: 0, cd: [0, 0, 0, 0, 0, 0], acd: 0, buffs: [], parry: 0, pcd: 0, inv: 0, store: 0, wind: 0, windT: 0, b4: 0, pot: 0, dash: 0, hurt: 0, wt: 0, lad: null, drop: 0, power: 0 }; }
function setAct(f, t) { const p = G.p; p.act = f; p.actT = t; p.act0 = t; }
function updatePlayer(dt) {
  const p = G.p, I = Input, M = G.map; const busy = UI.busy || G.ult || warping || p.dead;
  for (let i = 0; i < 6; i++) p.cd[i] = Math.max(0, p.cd[i] - dt * (1 + buffV('haste'))); p.acd -= dt; p.parry -= dt; p.pcd -= dt; p.inv -= dt; p.hurt -= dt; p.pot -= dt; p.drop -= dt; p.power -= dt; p.windT -= dt; if (p.windT <= 0) p.wind = 0;
  for (const b of p.buffs) { b.t -= dt; if (b.regen && (b.rt = (b.rt || 0) + dt) > 1) { b.rt = 0; heal(maxHp() * b.regen, 1); } } p.buffs = p.buffs.filter(b => b.t > 0); G.resT -= dt; if (G.resT <= 0) G.res = 0;
  p.actT -= dt; if (p.actT <= 0) p.act = 0;
  if (p.dead) { p.vy += 1500 * dt; const f = platUnder(p.x, p.y, p.vy, dt); if (f) { p.y = f.y; p.vy = 0; } else p.y += p.vy * dt; return; }
  const L = !busy && I.down.left, R = !busy && I.down.right; const ax = (R ? 1 : 0) - (L ? 1 : 0), sp = 225 * (1 + buffV('spd'));
  if (p.dash > 0) { p.dash -= dt; p.x += p.dvx * dt; p.vy = 0; if ((p.gh = (p.gh || 0) - dt) < 0) { p.gh = .025; ghost(); } }
  else if (p.lad) {
    const u = !busy && I.down.up, d = !busy && I.down.down; p.x = p.lad.x; p.vx = p.vy = 0; p.y += ((d ? 1 : 0) - (u ? 1 : 0)) * 165 * dt; p.wt += (u || d ? dt * 8 : 0); p.jumps = 0;
    if (p.y <= p.lad.y1) { p.y = p.lad.y1; p.lad = null; p.on = true; } else if (p.y >= p.lad.y2) { p.y = p.lad.y2; p.lad = null; p.on = true; } else if (!busy && I.take('jump')) { p.lad = null; p.vy = -260; p.vx = ax * sp; p.jumps = 1; }
    else return;
  } else {
    const slow = p.act >= 3 && p.on ? .35 : 1; const tv = ax * sp * slow; p.vx = p.on ? lerp(p.vx, tv, 1 - .00001 ** dt) : lerp(p.vx, ax ? tv * 1.04 : p.vx, 1 - .02 ** dt); if (ax && p.act < 3) p.dir = ax;
    if (M.tilt || M.boss === 'guardian') p.x += G.tilt * 1500 * dt * (p.on ? 1 : .4);
    if (!busy && (I.down.up || (I.down.down && p.on))) { const up = I.down.up, l = M.ladders.find(l => Math.abs(l.x - p.x) < 20 && (up ? p.y > l.y1 + 4 && p.y <= l.y2 + 4 : p.y >= l.y1 - 3 && p.y < l.y2 - 6)); if (l) { p.lad = l; p.on = false; p.y += up ? -4 : 6; return; } }
    if (!busy && I.take('jump')) {
      if (p.on && I.down.down && p.floor && !p.floor.ground) { p.drop = .22; p.on = false; p.vy = 40; p.jumps = 1; }
      else if (p.on) { p.vy = -590; p.on = false; p.jumps = 1; Snd.fx('jump'); FX.burst(p.x, p.y, 6, '#fff', { ang: -1.57, arc: 1.4, s: 130, g: 100 }); }
      else if (p.jumps < 2) { p.jumps = 2; p.vy = -520; if (ax) p.vx = ax * sp * 1.75; Snd.fx('jump2'); FX.ring(p.x, p.y, 54, cls().col, { flat: .35 }); FX.burst(p.x, p.y, 16, [cls().col, '#fff'], { s: 240, k: 1, g: 60 }); p.trail = .3; }
    }
    p.vy = Math.min(900, p.vy + 1560 * dt); for (const w of M.winds) if (p.x > w.x && p.x < w.x + w.w && p.y > w.y1 && p.y < w.y2 + 5) { p.vy = Math.max(p.vy - 3700 * dt, -430); p.on = false; p.jumps = 1; }
    p.x += p.vx * dt; if (p.trail > 0) { p.trail -= dt; if ((p.gh = (p.gh || 0) - dt) < 0) { p.gh = .04; ghost(); } }
    const f = p.vy >= 0 && p.drop <= 0 ? platUnder(p.x, p.y, p.vy, dt) : p.vy >= 0 ? platUnderG(p.x, p.y, p.vy, dt) : null;
    if (f) { if (!p.on && p.vy > 420) FX.burst(p.x, f.y, 5, '#e8e0d0', { ang: -1.57, arc: 1.5, s: 110, g: 200 }); p.y = f.y; p.vy = 0; p.on = true; p.jumps = 0; p.floor = f; if (f.dx) p.x += f.dx; } else { p.on = false; p.y += p.vy * dt; if (p.jumps === 0) p.jumps = 1; }
  }
  p.x = clamp(p.x, 24, M.w - 24); if (p.y > M.h + 100) { p.y = M.g; p.vy = 0; }
  p.wt += Math.abs(p.vx) * dt * .045; if (!p.on || Math.abs(p.vx) < 20) p.still = (p.still || 0) + dt; else p.still = 0;
  if (busy) { return; }
  if (I.down.attack && p.acd <= 0 && p.dash <= 0) basic();
  for (let i = 0; i < 6; i++) if (I.take('s' + i)) cast(i);
  if (I.take('parry')) doParry(); if (I.take('potion')) potion();
  if (I.take('talk')) interact(); if (I.hit.up) { I.take('up'); if (p.on) usePortal(); }
}
const platUnderG = (x, y, vy, dt) => { const g = G.map.plats[0]; return y <= g.y + 6 && y + vy * dt >= g.y ? g : null; };
function ghost() { const p = G.p; FX.add({ k: 'ghost', s: heroFrame(), x: p.x, y: p.y, flip: p.dir > 0, l: .3, f: '' }); }
// 여섯 장으로 움직인다: 0 서기 1·2 걷기 3 들기 4 휘두르기 5 뛰기
function heroFrame() { const p = G.p, b = cls().spr; let f = 0; if (p.act >= 3) f = p.act === 3 || p.actT > p.act0 * .62 ? 3 : 4; else if (p.lad) f = Math.floor(p.wt) % 2 ? 1 : 0; else if (!p.on) f = 5; else if (Math.abs(p.vx) > 25) f = [1, 0, 2, 0][Math.floor(p.wt) % 4]; return (ATLAS.me_0 ? 'me' : b) + '_' + f; }
function heal(v, quiet) { const p = G.p; if (p.dead) return; p.hp = Math.min(maxHp(), p.hp + v); if (!quiet || v > maxHp() * .05) FX.num(p.x, p.y - 84, v, 'h'); UI.hp(); }
function potion() { const p = G.p; if (p.pot > 0 || S.pot < 1 || p.hp >= maxHp()) { Snd.fx('no'); return; } S.pot--; p.pot = 4; heal(maxHp() * .4); Snd.fx('heal'); FX.burst(p.x, p.y - 30, 18, ['#8affa0', '#fff'], { g: -200, s: 120, k: 1, r: 20 }); UI.refresh(); }

function onBeatHit() {
  const p = G.p, on = Beat.on(); let m = 1; if (on) { G.res = Math.min(8, G.res + 1); G.resT = 3; S.stat.perfect = (S.stat.perfect || 0) + 1; m = 1.12; Daily.add('beat'); UI.beatHit(); Snd.fx('beat'); FX.ring(p.x, p.y - 34, 70, '#ffe98a', { l: .3, w: 5 }); }
  if (S.cls === 'drum') { if (on) p.b4++; if (on && p.b4 % 4 === 0) { m = 2.4; p.big = 1; FX.img('fx_drum', p.x, p.y - 34, 260, 260, { l: .45, grow: .4 }); FX.quake(7); FX.add({ k: 'text', s: '네 번째 박!', x: p.x, y: p.y - 96, c: '#ff8a90', l: .8 }); Snd.fx('slam'); } }
  return m;
}
function basic() {
  const p = G.p, a = cls().atk; if (Input.down.left) p.dir = -1; if (Input.down.right) p.dir = 1; const mul = onBeatHit(); let cd = a.cd;
  if (S.cls === 'archer') { if (Math.abs(p.vx) > 40 || !p.on) { p.wind = Math.min(5, p.wind + 1); p.windT = 1.6; } cd *= 1 - .05 * p.wind; }
  p.acd = cd; Coop.act(-1); setAct(3, Math.min(.36, cd)); fire(a, mul * a.m, -1);
}
function cast(i, free) {
  const p = G.p, s = cls().sk[i]; if (!s) return; if (S.lv < SKLV[i]) { UI.toast(`Lv ${SKLV[i]}에 열리는 기술`); return; } if (p.cd[i] > 0 || p.lad || p.dash > 0) { Snd.fx('no'); return; }
  p.cd[i] = s.cd; Coop.act(i); if (Input.down.left) p.dir = -1; if (Input.down.right) p.dir = 1; const mul = s.k === 'buff' || s.k === 'heal' ? 1 : onBeatHit(), lvm = 1 + .04 * (S.sk[i] || 0); if (s.k !== 'ult') FX.add({ k: 'text', s: s.n, x: p.x, y: p.y - 92, c: s.c, l: .7, z: 18 });
  if (s.k === 'ult') return startUlt(s, lvm); setAct(3, .42); p.acd = .28; fire(s, mul * (s.m || 1) * lvm, i);
}
const stored = () => { const p = G.p; if (p.store > 0) { const v = p.store; p.store = 0; FX.img('fx_bell', p.x + p.dir * 70, p.y - 40, 230, 230, { l: .5, grow: .5 }); FX.add({ k: 'text', s: '되갚는 울림!', x: p.x, y: p.y - 112, c: '#ffd45e', l: .8 }); return 1 + v; } return 1; };
function fire(a, m, i) {
  const p = G.p, d = p.dir, cx = p.x, cy = p.y - 34; m *= stored(); const sw = () => Snd.fx(S.cls === 'mage' || S.cls === 'priest' ? 'magic' : S.cls === 'archer' ? 'shoot' : 'swing');
  if (a.k === 'arc') { sw(); const hits = a.hits || 1; if (a.lunge) { p.dash = .13; p.dvx = d * a.lunge / .13; } for (let h = 0; h < hits; h++) later(.07 + h * .085, () => { const x = p.x + d * a.r * .5; FX.img(a.fx, x + d * 6, p.y - 36 + rnd(-8, 8) * (hits > 1), a.r * 1.75, a.h * 1.9, { l: .24, flip: d < 0, rot: d * ((h % 2 ? .5 : -.2) + rnd(-.15, .15)), grow: .2 }); hitBox(x - a.r * .62, p.y - 34 - a.h * .62, a.r * 1.24, a.h * 1.24, m, { c: a.c, big: hits > 2 && h === hits - 1 }); if (h && hits > 2) sw(); }); }
  else if (a.k === 'proj') { sw(); const n = a.num || 1; later(.08, () => { for (let k = 0; k < n; k++) { const an = (k - (n - 1) / 2) * (a.spread || 0); G.proj.push({ own: 1, x: p.x + d * 26, y: p.y - 36, vx: Math.cos(an) * a.sp * d, vy: Math.sin(an) * a.sp, l: a.range / a.sp, t: 0, m, fx: a.fx, c: a.c, w: a.w, h: a.h || a.w * .5, pierce: a.pierce, aoe: a.aoe, hit: new Set(), big: a.w > 200, rot: Math.atan2(Math.sin(an), Math.cos(an) * d) }); } FX.burst(p.x + d * 30, p.y - 36, n > 1 || a.w > 200 ? 16 : 5, [a.c, '#fff'], { ang: d > 0 ? 0 : Math.PI, arc: .6, s: 340, g: 0 }); if (a.shake) { FX.quake(a.shake); FX.lines = .25; p.vx = -d * 280; } }); }
  else if (a.k === 'dash') { Snd.fx('jump2'); p.dash = .2; p.dvx = d * a.dist / .2; p.inv = Math.max(p.inv, .5); const x0 = p.x; later(.2, () => { const x1 = p.x, x = (x0 + x1) / 2, w = Math.abs(x1 - x0) + 90; FX.img(a.fx, x, p.y - 36, w * 1.1, 150, { l: .35, flip: d < 0 }); FX.lines = .2; hitBox(x - w / 2, p.y - 100, w, 120, m, { c: a.c, big: 1 }); FX.burst(x, p.y - 30, 30, [a.c, '#fff'], { r: w / 2, ry: 20, s: 200, g: 0 }); }); }
  else if (a.k === 'zone') {
    if (a.back) { p.dash = .16; p.dvx = -d * a.back / .16; p.inv = Math.max(p.inv, .35); } if (a.hop && p.on) { p.vy = -430; p.on = false; p.jumps = 1; } const x = cx + d * a.at, y = p.y; Snd.fx('magic');
    if (a.drop) { FX.add({ k: 'beam', x, y1: y - 700, y2: y, w: 120, c: a.c, l: .3 }); FX.img(a.fx, x, y - 420, a.w, a.w, { l: .22, vy: 1500, hold: 1 }); }
    later(a.drop ? .2 : a.hop ? .3 : .05, () => { if (a.shake) FX.quake(a.shake); if (a.drop || a.hop) { Snd.fx('slam'); Snd.fx('ring'); FX.ring(x, y, a.w, a.c, { flat: .3, w: 16, l: .5 }); } });
    for (let h = 0; h < a.hits; h++) later((a.drop ? .2 : a.hop ? .3 : .05) + h * a.gap, () => { FX.img(a.fx, x + rnd(-20, 20), y - a.h * .45, a.w * 1.15, a.h * 1.25, { l: .34, grow: .25, rot: a.fx === 'fx_ice' || a.fx === 'fx_wind' || a.fx === 'fx_bell' ? 0 : rnd(TAU) }); FX.ring(x, y - a.h * .3, a.w * .62, a.c, { w: 6 }); hitBox(x - a.w / 2, y - a.h, a.w, a.h + 20, m, { c: a.c, slow: a.slow, big: h === a.hits - 1 }); });
  }
  else if (a.k === 'rain') {
    Snd.fx('magic'); const x0 = cx + d * (a.w / 2 + 20), foes = nearFoes(x0, p.y, a.w / 2 + 60, 260);
    for (let h = 0; h < a.num; h++) later(.1 + h * (a.pillar ? .14 : .07), () => { const f = foes.length && h % 2 === 0 ? foes[h % foes.length] : null, x = a.pillar ? cx + d * (60 + h * a.w / a.num) : f && !f.dead ? f.x + rnd(-24, 24) : x0 + rnd(-.5, .5) * a.w, y = f && !f.dead ? f.y : p.y; if (a.pillar) { FX.add({ k: 'beam', x, y1: y - 620, y2: y, w: 90, c: a.c, l: .4 }); FX.img(a.fx, x, y - 130, 150, 300, { l: .45, hold: 1 }); } else if (a.star) { FX.add({ k: 'beam', x, y1: y - 560, y2: y, w: 26, c: a.c, l: .22 }); FX.img(a.fx, x, y - 34, 170, 170, { l: .35, rot: rnd(TAU), grow: .5 }); } else FX.img(a.fx, x - d * 60, y - 120, 150, 64, { l: .2, vx: d * 380, vy: 620, rot: d > 0 ? 1.02 : -1.02 + Math.PI, hold: 1 }); later(a.pillar || a.star ? .03 : .13, () => { FX.burst(x, y - 10, 8, [a.c, '#fff'], { ang: -1.57, arc: 1.2, s: 260 }); hitBox(x - 60, y - 110, 120, 130, m, { c: a.c }); if (h % 3 === 0) FX.quake(3); }); });
  }
  else if (a.k === 'rune') { Snd.fx('magic'); if (G.runes.length >= 5) G.runes.shift(); G.runes.push({ x: p.x, y: p.y, t: 0, m, c: a.c }); FX.ring(p.x, p.y - 4, 90, a.c, { flat: .3 }); FX.burst(p.x, p.y, 14, [a.c, '#ffe9a8'], { ang: -1.57, arc: .5, s: 260, g: 0, k: 1, r: 40, ry: 4 }); p.cd[0] = a.cd; }
  else if (a.k === 'det') { if (!G.runes.length) { UI.toast('새겨 둔 문장이 없다. 먼저 문장 새기기!'); p.cd[i] = .5; return; } const R = G.runes; G.runes = []; R.forEach((r, k) => later(.06 + k * .1, () => { Snd.fx('boom'); FX.quake(a.shake); FX.white(.25, a.c); FX.img('fx_circle', r.x, r.y - 50, 260, 260, { l: .5, spin: 4 }); FX.img(a.fx, r.x, r.y - 60, 300, 300, { l: .4, grow: .5, rot: rnd(TAU) }); FX.add({ k: 'beam', x: r.x, y1: r.y - 600, y2: r.y, w: 110, c: a.c, l: .4 }); FX.burst(r.x, r.y - 40, 26, [a.c, '#fff', '#ffe9a8'], { s: 560, z: 6 }); hitBox(r.x - a.r, r.y - 170, a.r * 2, 190, m, { c: a.c, big: 1 }); })); if (R.length === 5) FX.slow = .25; }
  else if (a.k === 'buff') { Snd.fx('heal'); FX.img(a.fx, p.x, p.y - 60, 240, 260, { l: .7, grow: .2 }); FX.ring(p.x, p.y - 30, 130, a.c, { l: .6 }); FX.burst(p.x, p.y - 20, 34, [a.c, '#fff'], { g: -260, s: 200, k: 1, r: 26 }); p.buffs = p.buffs.filter(b => b.n !== a.n); p.buffs.push({ n: a.n, i, t: a.dur, max: a.dur, atk: a.v || 0, def: a.def || 0, spd: a.spd || 0, haste: a.haste || 0, regen: a.regen || 0, clone: a.clone, shield: a.b === 'shield', c: a.c }); }
  else if (a.k === 'heal') { const on = Beat.on(); Coop.heal(on ? a.v2 : a.v); heal(maxHp() * (on ? a.v2 : a.v) * (1 + .03 * (S.sk[i] || 0))); if (on) { UI.beatHit(); FX.add({ k: 'text', s: '박자 치유!', x: p.x, y: p.y - 116, c: '#b8ffd8', l: .9 }); } Snd.fx('heal'); FX.add({ k: 'beam', x: p.x, y1: p.y - 600, y2: p.y, w: 130, c: a.c, l: .6 }); FX.img(a.fx, p.x, p.y - 90, 200, 260, { l: .8 }); FX.burst(p.x, p.y - 20, 40, ['#b8ffd8', '#fff', '#ffe9a8'], { g: -240, s: 160, k: 1, r: 30 }); }
  if (i >= 0 && buffV('clone') && a.m) later(.18, () => { FX.add({ k: 'ghost', s: heroFrame(), x: p.x - d * 40, y: p.y, flip: d > 0, l: .3, f: '' }); });
}
const Q_ = []; function later(t, f) { Q_.push({ t, f }); } // 게임 시간으로 재는 예약
const foes = () => G.boss && !G.boss.dead ? G.mobs.concat(G.boss) : G.mobs;
const nearFoes = (x, y, rx, ry) => foes().filter(m => !m.dead && Math.abs(m.x - x) < rx && Math.abs(m.y - y) < ry);
function box(m) { return m.boss ? { x: m.x - m.bw / 2, y: m.y - m.bh, w: m.bw, h: m.bh } : { x: m.x - m.w / 2, y: m.y - m.h, w: m.w, h: m.h }; }
const over = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function hitBox(x, y, w, h, m, o = {}) {
  const b = { x, y, w, h }; let n = 0; for (const f of foes()) if (!f.dead && over(b, box(f))) { hurtMob(f, m, o); n++; }
  for (const c of G.map.crystals) if (Math.abs(c.x - x - w / 2) < w / 2 + 20 && c.y > y && c.y - 60 < y + h && G.light < 8.5) { G.light = 9; Snd.fx('glass'); FX.ring(c.x, c.y - 40, 700, '#c8fff4', { l: 1, w: 20 }); FX.white(.3, '#c8fff4'); FX.burst(c.x, c.y - 40, 30, ['#c8fff4', '#fff', '#ffd9ff'], { s: 460, k: 1, g: 0 }); }
  if (G.boss && G.boss.fakes) for (const k of G.boss.fakes) if (!k.dead && Math.abs(k.x - x - w / 2) < w / 2 + 60 && y + h > k.y - 200) { k.dead = 1; Snd.fx('glass'); FX.burst(k.x, k.y - 100, 50, ['#c8fff4', '#fff', '#8ae8ff'], { s: 520, r: 50, ry: 90 }); FX.add({ k: 'text', s: '그림자가 없는 쪽은 가짜!', x: k.x, y: k.y - 220, c: '#c8fff4', l: 1.2 }); }
  return n;
}
function hurtMob(f, m, o = {}) {
  const p = G.p; let d = f.lv - S.lv, adj = d > 5 ? 1 - Math.min(.3, (d - 5) * .05) : d < -5 ? 1 + Math.min(.3, (-d - 5) * .05) : 1; const crit = Math.random() < .2; let v = atkPow() * m * adj * rnd(.93, 1.07) * (crit ? 1.5 : 1) * (1 + buffV('atk')) * (p.power > 0 ? 1.15 : 1) * (G.hope || 1);
  if (f.frozen) v *= 1.3; if (f.boss) { if (f.immune) { FX.num(f.x, f.y - f.bh * .7, '막힘', 'p'); return; } if (f.groggy > 0) v *= 1.25; }
  if (f.boss && G.coop) Coop.dealt(f, v); else f.hp -= v; G.dps += v; f.flash = .09; const x = clamp(f.x + rnd(-14, 14), G.cam.x + 30, G.cam.x + W - 30), y = f.y - (f.boss ? f.bh * rnd(.35, .7) : f.h * .55); FX.hit(x, y, o.c || '#fff', o.big || crit); FX.num(x, f.y - (f.boss ? f.bh * .8 : f.h + 14), v, crit ? 'c' : 'n'); Snd.fx(crit ? 'crit' : 'hit', rnd(.9, 1.2)); FX.stop = Math.max(FX.stop, crit || o.big ? .045 : .02); if (o.big || crit) FX.quake(o.big ? 4 : 2.5);
  if (o.slow) f.slow = o.slow; if (!f.boss) { f.kb = (f.x > p.x ? 1 : -1) * (o.big ? 260 : 130); f.aggro = 8; if (f.hp <= 0) killMob(f); } else if (!f.dead) { UI.boss(f); if (f.hp <= 0) bossDown(f); }
}
// 맞울림
function doParry() {
  const p = G.p; if (p.pcd > 0) return; p.parry = .24; p.pcd = .5; Snd.fx('tele'); FX.ring(p.x, p.y - 34, 58, '#fff6c0', { l: .24, w: 6 }); setAct(3, .2);
  if (G.map.fog) { G.clear.push({ x: p.x, y: p.y - 30, t: 0 }); FX.ring(p.x, p.y - 30, 420, '#a8fff0', { l: .9, w: 14 }); Snd.fx('ring', 1.4); }
}
function hurt(frac, o = {}) {
  const p = G.p; if (p.dead || G.ult) return 'no'; if (p.parry > 0 && !o.noparry) { parried(o); return 'parry'; } if (p.inv > 0) return 'no';
  let v = baseHp(clamp(S.lv, (o.lv || S.lv) - 6, (o.lv || S.lv) + 6)) * frac * (G.hard ? 1.15 : G.boss && G.map.act === 0 ? .75 : 1) * (1 - buffV('def')) * rnd(.95, 1.05); const sh = p.buffs.find(b => b.shield);
  if (sh) { p.store = Math.min(3, p.store + frac * 6); p.inv = .4; Snd.fx('ring', 2); FX.img('fx_bell', p.x, p.y - 36, 170, 170, { l: .35, grow: .4 }); FX.num(p.x, p.y - 84, '막음', 'b'); return 'parry'; }
  p.hp -= v; p.inv = 1; p.hurt = .25; p.vx = (o.x > p.x ? -1 : 1) * 190; if (p.on) { p.vy = -190; p.on = false; p.jumps = 1; } Snd.fx('hurt'); FX.num(p.x, p.y - 84, v, 'p'); FX.quake(frac > .2 ? 12 : 5); FX.white(frac > .2 ? .4 : .15, '#ff3050'); FX.burst(p.x, p.y - 34, 12, ['#ff6a7a', '#fff']); UI.hp();
  if (p.hp <= 0) die(); return 'hit';
}
function parried(o) {
  const p = G.p; p.power = 3; p.inv = .7; p.pcd = 0; S.stat.parry = (S.stat.parry || 0) + 1; if (S.cls === 'knight') p.store = Math.min(3, p.store + (o.frac || .1) * 5);
  Snd.fx('parry'); FX.stop = .12; FX.slow = .3; FX.quake(8); FX.white(.45, '#fff2c0'); FX.zoom = .05; FX.lines = .25; const x = p.x + p.dir * 24; FX.img('fx_bell', x, p.y - 40, 260, 260, { l: .6, grow: .6 }); FX.ring(x, p.y - 38, 220, '#ffe98a', { l: .55, w: 18 }); FX.ring(x, p.y - 38, 130, '#fff', { l: .4 }); FX.burst(x, p.y - 38, 40, ['#ffe98a', '#fff'], { s: 620, g: 0 }); FX.add({ k: 'text', s: '맞울림!', x: p.x, y: p.y - 100, c: '#ffe98a', l: .9, z: 30 });
  if (o.src && !o.src.boss) { o.src.stun = 1.6; hurtMob(o.src, 1.2, { c: '#ffe98a', big: 1 }); } Daily.add('parry'); if (G.boss && !G.boss.dead) G.coop ? Coop.parry() : stagger(G.boss, 1);
}
function die() { const p = G.p; p.dead = true; p.hp = 0; setAct(0, 0); Snd.fx('fail'); FX.slow = .8; FX.quake(12); if (G.coop) { p.lad = null; Coop.F.down = 9; UI.hp(); return; } UI.dead(() => { p.dead = false; p.hp = maxHp(); p.inv = 2; p.buffs = []; Q_.length = 0; if (G.map.boss) { const b = G.map.boss; enter('b' + (BOSSES[b].act + 1), 'L', 1); } else enter('t' + (G.map.act + 1), null, 1); }); }

// 필살기: 컷인 → 연타 → 마지막 한 방
function startUlt(s, lvm) { G.ult = { s, lvm, t: 0, h: 0 }; G.p.inv = 6; Snd.fx('ult'); UI.cutin(s); }
function updateUlt(dt) {
  const u = G.ult, s = u.s, p = G.p, c = G.cam, fl = G.map.plats[0].y; u.t += dt; if (u.t < 1.05) return; if (!u.go) { u.go = 1; FX.white(1); FX.quake(14); if (s.heal) { heal(maxHp() * s.heal); Coop.heal(s.heal); } setAct(3, .5); }
  const gap = .13; while (u.h < s.hits && u.t > 1.05 + u.h * gap) {
    const h = u.h++, last = u.h === s.hits, X = c.x + W * ((h * .37 + .12) % 1), gy = Math.min(p.y, fl); setAct(h % 2 ? 4 : 3, .13); FX.quake(last ? 20 : 8);
    if (S.cls === 'knight') { FX.add({ k: 'beam', x: X, y1: c.y, y2: gy, w: 170, c: s.c, l: .35 }); FX.img('fx_bell', X, gy - 150, 330, 330, { l: .5, grow: .3 }); FX.ring(X, gy, 240, s.c, { flat: .3, w: 14 }); Snd.fx('ring', .7 + (h % 5) * .16); }
    if (S.cls === 'archer') { if (h % 5 === 0) FX.img('fx_phoenix', p.dir > 0 ? c.x - 200 : c.x + W + 200, gy - 150 - (h % 3) * 60, 620, 430, { l: 1, vx: p.dir * 1900, hold: 1, flip: p.dir < 0 }); FX.img('fx_wind', X, gy - 130, 260, 320, { l: .5 }); FX.img('fx_arrow', X, gy - 220, 240, 90, { l: .25, vy: 900, rot: 1.57 }); }
    if (S.cls === 'mage') { if (h === 0) FX.img('fx_circle', c.x + W / 2, c.y + 210, 760, 420, { l: 2.1, hold: 1, spin: 0 }); FX.add({ k: 'beam', x: X, y1: c.y + 200, y2: gy, w: 70, c: s.c, l: .3 }); FX.img('fx_boom', X, gy - 70, 330, 330, { l: .4, rot: rnd(TAU), grow: .4 }); Snd.fx('boom'); }
    if (S.cls === 'drum') { FX.bolt(X, c.y - 20, gy, s.c); FX.img('fx_drum', X, gy - 60, 340, 340, { l: .4, grow: .5 }); FX.white(.25, s.c); Snd.fx('slam'); }
    if (S.cls === 'priest') { FX.add({ k: 'beam', x: X, y1: c.y, y2: gy, w: 150, c: s.c, l: .5 }); FX.img('fx_holy', X, gy - 190, 230, 460, { l: .55, hold: 1 }); }
    FX.burst(X, gy - 20, 22, [s.c, '#fff'], { ang: -1.57, arc: 1, s: 640, z: 6 });
    hitBox(c.x - 40, c.y - 40, W + 80, H + 80, s.m * u.lvm * (last ? 2.5 : .9), { c: s.c, big: last }); if (last) { FX.white(1); Snd.fx('boom'); FX.slow = .5; FX.ring(p.x, p.y - 40, 900, s.c, { l: .9, w: 40 }); FX.img('fx_boom', c.x + W / 2, c.y + H / 2, 900, 900, { l: .6, grow: .6 }); }
  }
  if (u.t > 1.05 + s.hits * gap + .35) { G.ult = null; p.inv = 1; }
}

// ---------- 몬스터 ----------
function spawnMob(s) { const d = MOBS[s.m], a = ATLAS['m_' + s.m]; const m = { id: s.m, s, lv: d.lv, x: s.x + rnd(-20, 20), y: s.y - (d.mv === 'fly' ? 24 : 0), vx: 0, vy: 0, h: d.h, w: a ? Math.min(74, a[3] * .75) : 46, hp: mobHp(d.lv), mhp: mobHp(d.lv), dir: Math.random() < .5 ? -1 : 1, t: rnd(3), cd: rnd(1, 3), st: 'walk', aggro: 0, slow: 0, flash: 0, kb: 0, stun: 0, d }; G.mobs.push(m); return m; }
function updateMobs(dt0) {
  const p = G.p, M = G.map;
  for (const m of G.mobs) {
    m.frozen = G.frz && M.zones.some(z => m.x > z.x && m.x < z.x + z.w); m.flash -= dt0; if (m.frozen) continue; const dt = dt0 * (m.slow > 0 ? .45 : 1); m.slow -= dt0; m.t += dt; m.aggro -= dt; m.cd -= dt; m.stun -= dt;
    const pl = m.s.p, fly = m.d.mv === 'fly'; if (m.kb) { m.x += m.kb * dt; m.kb *= .002 ** dt; if (Math.abs(m.kb) < 8) m.kb = 0; }
    const dx = p.x - m.x, dy = p.y - m.y, see = !p.dead && Math.abs(dx) < 330 && Math.abs(dy) < 90; if (see && m.aggro < 1) m.aggro = 1.5;
    if (m.st === 'tele') { m.tt -= dt; if (m.stun > 0) m.st = 'walk'; else if (m.tt <= 0) { m.st = 'walk'; m.cd = rnd(1.8, 3); m.hop = .25; if (m.shot) { const a = Math.atan2(p.y - 34 - (m.y - m.h / 2), dx); G.proj.push({ x: m.x, y: m.y - m.h / 2, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270, l: 2, t: 0, c: '#ff8ac0', w: 24, h: 24, fx: 'orb', dmg: .08, lv: m.lv, src: m }); Snd.fx('magic'); } else { FX.img('fx_slashb', m.x + m.dir * 44, m.y - m.h / 2, 110, 90, { l: .22, flip: m.dir < 0 }); if (Math.abs(dx - m.dir * 40) < 62 && Math.abs(dy) < 66) hurt(.08, { x: m.x, src: m, lv: m.lv, frac: .08 }); } } }
    else if (m.stun <= 0) {
      let sp = m.d.sp; if (m.aggro > 0 && Math.abs(dy) < 130) { m.dir = dx > 0 ? 1 : -1; sp *= 1.35; if (Math.abs(dx) < 46) sp = 0; } else if (Math.floor(m.t / 2.3) % 3 === 2) sp = 0;
      if (m.aggro > 0 && m.cd <= 0 && see && (m.d.shot ? Math.abs(dx) < 300 : Math.abs(dx) < 84)) { m.st = 'tele'; m.shot = m.d.shot && Math.abs(dx) > 90; let t = Beat.toNext(); while (t < .5) t += Beat.len; m.tt = m.tm = t; m.dir = dx > 0 ? 1 : -1; Snd.fx('tele'); }
      else { m.x += m.dir * sp * dt; m.mov = sp > 0; }
    }
    if (m.x < pl.x + 26) { m.x = pl.x + 26; m.dir = 1; } if (m.x > pl.x + pl.w - 26) { m.x = pl.x + pl.w - 26; m.dir = -1; } m.y = pl.y - (fly ? 26 + Math.sin(m.t * 2.4) * 10 : 0);
  }
}
function killMob(m) {
  m.dead = 1; Daily.add('kill'); G.mobs = G.mobs.filter(x => x !== m); G.respawn.push({ s: m.s, t: 7 }); S.kills[m.id] = (S.kills[m.id] || 0) + 1; if (S.kills[m.id] === 10) { UI.toast(`잔향 도감에 “${m.d.n}”의 기억이 적혔다 (B)`, 'item'); if (codexCount(S) === 13) gainCos(7); }
  FX.img('fx_fire', m.x, m.y - m.h / 2, 150, 150, { l: .45, grow: .5 }); FX.burst(m.x, m.y - m.h / 2, 26, ['#d8c8ff', '#fff', region().tint], { s: 380, k: 1, g: -80 }); FX.ring(m.x, m.y - m.h / 2, 90, '#d8c8ff');
  for (let i = 0; i < 7; i++) FX.add({ k: 'soul', x: m.x, y: m.y - m.h / 2, l: .7 }); // 잔향이 스며든다
  later(.35, () => { gainExp(mobExp(m.lv)); FX.burst(G.p.x, G.p.y - 34, 6, '#d8c8ff', { k: 1, g: -60, s: 90 }); });
  drop(m.x, m.y - 20, { gold: mobGold(m.lv) }); const q = quest(); if (q && q.t === 'get' && q.mob === m.id && (Math.random() < .75 || (S.miss = (S.miss || 0) + 1) > 1)) { S.miss = 0; drop(m.x, m.y - 20, { q: 1, n: q.item }); } if (q && q.t === 'kill' && q.mob === m.id) progress(1);
  if (Math.random() < .12) drop(m.x, m.y - 20, { pot: 1 }); if (Math.random() < .04) drop(m.x, m.y - 20, { gear: mkGear(pick(Object.keys(SLOTS)), 0, G.map.act) });
}
function drop(x, y, o) { G.drops.push(Object.assign({ x, y, vx: rnd(-90, 90), vy: rnd(-420, -300), t: 0 }, o)); }
function updateDrops(dt) {
  const p = G.p; for (const d of G.drops) {
    d.t += dt; if (d.t > .55 && !p.dead) { const dx = p.x - d.x, dy = p.y - 30 - d.y, l = Math.hypot(dx, dy); if (l < 230 || d.pull) { d.pull = 1; const s = 420 + d.t * 200; d.x += dx / l * s * dt; d.y += dy / l * s * dt; if (l < 26) { d.got = 1; take(d); } continue; } }
    d.vy += 1200 * dt; d.x += d.vx * dt; const f = platUnder(d.x, d.y, d.vy, dt); if (f && d.vy > 0) { d.y = f.y; d.vy = 0; d.vx = 0; } else d.y += d.vy * dt;
  } G.drops = G.drops.filter(d => !d.got && d.t < 40);
}
function take(d) { if (d.gold) { S.gold += d.gold; Snd.fx('coin'); FX.add({ k: 'text', s: `+${d.gold}`, x: G.p.x + 26, y: G.p.y - 60, c: '#ffe07a', l: .7, z: 15 }); } if (d.pot) { S.pot = Math.min(20, S.pot + 1); Snd.fx('item'); } if (d.q) { progress(1); Snd.fx('item'); UI.toast(`${d.n} 획득`); } if (d.gear) gainGear(d.gear); UI.refresh(); }

// ---------- 발사체, 예고, 문장 ----------
function updateProj(dt) {
  const p = G.p; for (const b of G.proj) {
    b.t += dt; if (b.g) b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.t > b.l) { b.dead = 1; if (b.end) b.end(b); continue; }
    if (b.own) { const r = { x: b.x - b.w / 2, y: b.y - Math.max(b.h, 30) / 2, w: b.w, h: Math.max(b.h, 30) }; for (const f of foes()) if (!f.dead && !b.hit.has(f) && over(r, box(f))) { b.hit.add(f); if (b.aoe) { FX.ring(b.x, b.y, b.aoe, b.c); hitBox(b.x - b.aoe, b.y - b.aoe, b.aoe * 2, b.aoe * 2, b.m, { c: b.c }); b.dead = 1; break; } hurtMob(f, b.m, { c: b.c, big: b.big }); if (!b.pierce) { b.dead = 1; break; } } if (G.map.crystals.length || (G.boss && G.boss.fakes)) hitBoxStatic(r); if (Math.random() < .5) FX.burst(b.x, b.y, 1, b.c, { s: 60, g: 0, k: 1 }); }
    else if (!p.dead && Math.abs(b.x - p.x) < b.w / 2 + 13 && Math.abs(b.y - (p.y - 32)) < b.h / 2 + 28) { const r = hurt(b.dmg, { x: b.x, lv: b.lv, src: b.src, frac: b.dmg }); if (r !== 'no') b.dead = 1; }
  } G.proj = G.proj.filter(b => !b.dead);
  for (const r of G.runes) { r.t += dt; if ((r.k = (r.k || 0) + dt) > .5) { r.k = 0; for (const f of nearFoes(r.x, r.y, 60, 80)) { hurtMob(f, r.m, { c: r.c }); break; } } } G.runes = G.runes.filter(r => r.t < 25);
}
function hitBoxStatic(r) { const sv = foes; const n = G.mobs, b = G.boss; const keep = b && b.fakes; if (keep || G.map.crystals.length) { G.mobs = []; const d = b && b.dead; if (b) b.dead = 1; hitBox(r.x, r.y, r.w, r.h, 0); if (b) b.dead = d; G.mobs = n; } }
// 예고: {x,y,w,h,t,dmg,parry,c,safe,on}
function tele(o) { o.t0 = o.t; G.tele.push(o); return o; }
function updateTele(dt) {
  const p = G.p; for (const z of G.tele) { z.t -= dt; if (z.follow && z.t > z.t0 * .45) z.x = clamp(T_().x - z.w / 2, 0, G.map.w - z.w); if (z.t <= 0) { z.dead = 1; const inside = p.x + 10 > z.x && p.x - 10 < z.x + z.w && p.y > z.y && p.y - 56 < z.y + z.h, safe = z.safe && z.safe(p); if (z.on) z.on(z); if (inside && !safe && z.dmg) hurt(z.dmg, { x: z.x + z.w / 2, lv: G.boss && G.boss.lv, noparry: !z.parry, frac: z.dmg }); } } G.tele = G.tele.filter(z => !z.dead);
}

// ---------- 성장, 보상 ----------
function gainExp(v, quiet) { if (S.lv >= 100) return; S.exp += v; let up = 0; while (S.lv < 100 && S.exp >= needExp(S.lv)) { S.exp -= needExp(S.lv); S.lv++; up++; } if (S.lv >= 100) S.exp = 0; if (up) levelUp(up); UI.refresh(); }
function levelUp(n) { const p = G.p; p.hp = maxHp(); Snd.fx('level'); FX.white(.5, '#fff2c0'); FX.quake(6); FX.add({ k: 'beam', x: p.x, y1: p.y - 800, y2: p.y, w: 220, c: '#ffe07a', l: 1 }); FX.img('fx_holy', p.x, p.y - 150, 280, 400, { l: 1.3, hold: 1 }); for (let i = 0; i < 4; i++) later(i * .12, () => { FX.ring(p.x, p.y - 4, 200, '#ffe07a', { flat: .3, l: .7, w: 12 }); FX.burst(p.x, p.y, 26, ['#ffe07a', '#fff', '#ff9ad0'], { ang: -1.57, arc: .7, s: 560, g: 300, k: i % 2, r: 40, ry: 4 }); }); UI.levelUp(n); for (const l of [35, 75]) if (S.lv >= l && S.lv - n < l) later(1, () => UI.advance(l)); if (S.lv >= 5) { /* 기술 점수 */ } }
const skPts = () => Math.floor(S.lv / 2) - S.sk.reduce((a, b) => a + b, 0);
function gainTo(lv) { if (S.lv >= lv) { gainExp(needExp(S.lv) * .35); return; } let v = -S.exp; for (let l = S.lv; l < lv; l++) v += needExp(l); gainExp(v + 1); }
const mkGear = (s, g, a) => ({ s, g, a, e: 0, p: 0, id: Date.now() + Math.random() });
const gearName = g => `${TIERN[g.a]} ${g.s === 'weapon' ? { novice: '검', knight: '대검', archer: '활', mage: '지팡이', drum: '북채', priest: '홀' }[S.cls] : SLOTS[g.s]}`;
const gearRank = g => g.g === 3 ? 100 + g.e : g.a * 10 + g.g * 3;
function gainGear(g) { const cur = S.eq[g.s]; Snd.fx('item'); if (!cur || gearRank(g) > gearRank(cur)) { equip(g); UI.toast(`${gearName(g)} 장착${g.e ? ` · 강화 +${g.e} 이어받음` : ''}`, 'item', g); } else if (g.g < 2 && S.bag.length >= 30) { S.gold += sellPrice(g); UI.toast(`${gearName(g)} → ${sellPrice(g)}골드로 정리`); } else { S.bag.push(g); UI.toast(`${gearName(g)} 획득`, 'item', g); } }
const sellPrice = g => (g.g + 1) * (g.a + 1) * 60;
function equip(g) { const cur = S.eq[g.s]; S.bag = S.bag.filter(x => x !== g); if (cur) { if (cur.e > g.e) { const e = g.e; g.e = cur.e; g.p = cur.p; cur.e = e; cur.p = 0; } if (cur.g === 0) S.gold += sellPrice(cur); else S.bag.push(cur); } S.eq[g.s] = g; if (G.p) G.p.hp = Math.min(G.p.hp, maxHp()); }
function gainCos(i) { if (!S.coss.includes(i)) { S.coss.push(i); UI.toast(`의상 “${COSTUMES[i].n}” 획득`, 'item'); } }

// ---------- 퀘스트 ----------
function progress(n) { const q = quest(); if (q.lock) return; S.qn = Math.min(q.num, S.qn + n); if (S.qn >= q.num) { FX.add({ k: 'text', s: '의뢰 완료!', x: G.p.x, y: G.p.y - 120, c: '#ffe98a', l: 1.4, z: 28 }); later(.9, () => finish()); q.lock = 1; } UI.refresh(); }
function finish() {
  const q = quest(); if (!q || q.fin) return; q.fin = 1; const after = () => {
    q.fin = 0; q.lock = 0; const act = q.a; if (q.gold) S.gold += q.gold; S.q++; S.qn = 0; if (q.gear) gainGear(mkGear(q.gear, 1, act)); Snd.fx('win'); gainTo(q.lv); UI.reward(q); placeCast(); UI.refresh(); save(); const n = quest(); if (n && n.a !== act) later(1.6, () => UI.actCard(n.a)); if (n && n.t === 'class') later(.6, () => UI.pickClass());
  };
  if (q.done === 'ENDING') { UI.scene(ENDING, () => { S.flags.end = 1; after(); warp('t6'); }); } else if (Array.isArray(q.done)) UI.scene(q.done, after); else after();
}
function usePortal() {
  const p = G.p, o = G.map.portals.find(o => Math.abs(o.x - p.x) < 44 && Math.abs(o.y - p.y) < 40 && (!o.secret || 1)); if (!o) return;
  if (o.boss) { const i = Q.findIndex(q => q.boss === Object.keys(BOSSES)[G.map.act]); if (S.q < i) { UI.toast('아직 닫혀 있다. 지금 의뢰부터 살펴보자.'); Snd.fx('no'); return; } G.hard = false; }
  const a = +o.to[1] - 1; if (a > unlocked()) { UI.toast('아직 갈 수 없는 곳이다.'); return; } warp(o.to, o.at);
}
const unlocked = () => { let a = 0; for (let i = 0; i <= Math.min(S.q, Q.length - 1); i++) if (Q[i].a > a) a = Q[i].a; return a; };
// 지금 Z를 누르면 할 수 있는 일
function target() {
  const p = G.p, M = G.map, q = quest(), near = (x, y, r = 50) => Math.abs(p.x - x) < r && Math.abs(p.y - y) < 60;
  if (q && q.t === 'touch' && q.at === M.id && M.spot && near(M.spot.x, M.spot.y)) return { t: '살피기', f: () => UI.scene(q.l, finish) };
  if (q && q.t === 'repair' && q.at === M.id && M.bell && near(M.bell.x, M.bell.y, 80)) return { t: '종 고치기', f: () => UI.scene(q.l || [], () => UI.rhythm(q.a, finish)) };
  const n = M.npcs.filter(n => near(n.x, n.y)).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; if (n) return { t: PEOPLE[n.id].n, n, f: () => talk(n) };
  if (M.board && near(M.board.x, M.board.y)) return { t: '기억 재현 제단', f: () => UI.open('raid') };
  if (M.chest && !M.opened && near(M.chest.x, M.chest.y)) return { t: '상자 열기', f: openChest };
  if (M.sideSpot && near(M.sideSpot.x, M.sideSpot.y)) return { t: '기억 줍기', f: () => { S.side[M.act] = 2; const s = M.sideSpot; M.sideSpot = null; Snd.fx('heal'); FX.burst(s.x, s.y - 20, 40, ['#fff', '#ffe9a8', '#ffc8e8'], { k: 1, g: -120 }); UI.scene([['n', SIDE[M.act].got]], () => { UI.toast('할머니 온유에게 돌려주자'); UI.refresh(); }); } };
  const o = M.portals.find(o => near(o.x, o.y, 44)); if (o) return { t: `${o.n} (↑)`, f: usePortal };
}
function interact() { const t = target(); if (t) { Input.flush(); t.f(); } }
function talk(n) {
  const q = quest(); G.p.dir = n.x > G.p.x ? 1 : -1; Snd.fx('ok'); if (q && q.t === 'talk' && q.npc === n.id && q.at === G.map.id) return UI.scene(q.l, finish);
  if (n.id === 'smith') return UI.open('forge'); if (n.id === 'shop') return UI.open('shop');
  if (n.id === 'vill') { const a = G.map.act, s = S.side[a] || 0; if (s === 0) return UI.scene(SIDE[a].ask, () => { S.side[a] = 1; UI.toast(`기억 의뢰 “${SIDE[a].n}” — ${FIELDN[a][0]}에서 분홍빛을 찾자`, 'item'); save(); }); if (s === 1) return UI.scene([['vill', `${FIELDN[a][0]} 어딘가에서 분홍빛으로 반짝일 거야.`]]); if (s === 2) return UI.scene(SIDE[a].end, () => { S.side[a] = 3; gainCos(a + 1); S.gold += 500 * (a + 1); gainExp(needExp(S.lv) * .8); Snd.fx('win'); save(); }); return UI.scene([['vill', S.flags.end && a === 5 ? '봄이구나. 이번 봄은 잊지 않을 거야.' : '기억은 돌려주면 줄지 않고 늘어난단다. 신기하지?']]); }
  UI.scene([[n.id, pick(IDLE[n.id])]]);
}
function openChest() { const M = G.map; M.opened = 1; Snd.fx('win'); FX.white(.5, '#ffe9a8'); FX.quake(6); FX.burst(M.chest.x, M.chest.y - 30, 70, ['#ffe07a', '#fff', '#9fd8ff'], { ang: -1.57, arc: .8, s: 700, z: 7 }); FX.img('fx_holy', M.chest.x, M.chest.y - 120, 240, 340, { l: 1.2 }); if (!S.hidden.includes(M.act)) S.hidden.push(M.act); UI.scene([['n', HIDDEN[M.act][1]]], () => { UI.toast(`각인 획득 · 화력 +${(engrave() * 100).toFixed(1)}%`, 'item'); save(); UI.refresh(); }); }
