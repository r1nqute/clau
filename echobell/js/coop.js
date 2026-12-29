'use strict';
// 함께 싸우기 (최대 4인). claude.ai 페이지의 room 기능으로 지금 이 페이지를 열어 둔 사람끼리 만난다.
// 서버가 없으므로 자기 상태(presence)만 알린다: 보스가 무엇을 할지는 방장이 고르고, 피해는 저마다 더한 값을 모두가 합친다.
// 남이 보낸 값은 믿지 않는다. 숫자는 num()으로 가두고 글자는 그릴 때 esc()한다.
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d;
const Coop = {
  room: null, state: 'none', me: '', F: null, mk: 0,
  bosses: () => Object.keys(BOSSES), met: i => S.q > Q.findIndex(q => q.boss === Coop.bosses()[i]),
  // ---- 대기실 ----
  async link() {
    if (this.room || this.state === 'wait') return; this.state = 'wait';
    try { const r = window.claude && claude.use ? await Promise.race([claude.use('room'), new Promise(r => setTimeout(r, 15000, null))]) : null; if (r) { this.room = r; this.state = 'on'; const bad = () => { this.state = 'off'; this.room = null; this.draw(); }; r.onPeers(() => this.lobby(), bad); r.onConnection(() => this.draw(), bad); } else this.state = 'off'; } catch (e) { this.state = 'off'; }
    this.draw();
  },
  draw() { if (UI.winId === 'party') UI.re('party'); },
  peers() { return this.room ? this.room.peers().filter(p => p.kind === 'viewer') : []; },
  say(o, r = this.room) { if (r) r.presence(o).catch(() => { }); },
  card() { const l = Look.of(S), c = {}; for (const k in LOOKN) c[k] = l[k]; c.cos = S.cos || 0; return { n: S.name, l: S.lv, c: S.cls, k: c }; },
  // 남의 겉모습을 우리 값 안으로 맞춘다
  safe(c) { c = c && typeof c === 'object' ? c : {}; const k = c.k && typeof c.k === 'object' ? c.k : {}, L = newLook(); for (const q in LOOKN) L[q] = Math.floor(num(k[q], 0, LOOK[q].length - 1)); if (!Look.ok(L.st)) L.st = 0; L.cos = Math.floor(num(k.cos, 0, COSTUMES.length - 1)); return { n: String(c.n || '이름 없음').slice(0, 8), l: Math.floor(num(c.l, 1, 100, 1)), c: Object.hasOwn(CLASSES, c.c) ? c.c : 'novice', k: L }; },
  pt(p) { const t = p.presence.pt; return t && typeof t === 'object' && Array.isArray(t.ms) ? { b: Math.floor(num(t.b, 0, 5)), h: !!t.h, go: !!t.go, k: Math.floor(num(t.k, 0, 1e9)), ms: t.ms.filter(x => typeof x === 'string').slice(0, 4) } : null; },
  mine: null, join: null,
  open() { this.say({ ch: this.card() }); },
  make(b, h) { this.join = null; this.mine = { b, h, ms: [this.me], k: Date.now() % 1e9, go: false }; this.say({ pt: this.mine, jn: null, ch: this.card() }); this.draw(); },
  enter(id) { this.mine = null; this.join = id; this.say({ jn: id, pt: null, ch: this.card() }); this.draw(); },
  out() { if (this.mine || this.join) { this.mine = this.join = null; this.say({ pt: null, jn: null }); } },
  lobby() {
    const P = this.peers(), me = P.find(p => p.sameTab); if (me) this.me = me.peer; if (this.F) return;
    if (this.mine && !this.mine.go) { const want = P.filter(p => p.presence.jn === this.me).map(p => p.peer), ms = [this.me, ...this.mine.ms.filter(x => x !== this.me && want.includes(x))]; for (const w of want) if (!ms.includes(w) && ms.length < 4) ms.push(w); if (ms.join() !== this.mine.ms.join()) { this.mine = { ...this.mine, ms }; this.say({ pt: this.mine }); Snd.fx('ok'); } }
    if (this.join) { const L = P.find(p => p.peer === this.join), t = L && this.pt(L); if (!t) { this.join = null; this.say({ jn: null }); UI.toast('방장이 방을 닫았다'); } else if (t.go && t.ms.includes(this.me)) return this.begin(t, this.join); }
    this.draw();
  },
  go() { this.mine = { ...this.mine, go: true }; this.say({ pt: this.mine }); this.begin(this.mine, this.me); },
  async begin(t, lead) {
    const F = this.F = { ms: t.ms, n: t.ms.length, b: t.b, h: t.h, t: 0, tx: 0, dm: 0, pr: 0, at: [0, -1], hl: [0, 0], mates: {}, adj: 0, seen: 0, bs: null, seenPr: 0, tg: this.me, hb: 0 }; this.join = null; if (UI.winId) UI.close();
    try { F.room = await this.room.join(`raid-${String(lead).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30)}-${t.k}`); } catch (e) { this.F = null; this.mine = null; this.say({ pt: null, jn: null }); UI.toast('방에 들어가지 못했다. 잠시 뒤 다시 해 보자.'); return; }
    if (this.F !== F) { F.room.leave(); return; } G.hard = t.h; this.say({ ch: null }); this.say({ ch: this.card(), hb: 0, dm: 0 }, F.room); warp('b' + (t.b + 1), 'L');
  },
  // 보스 방을 벗어나면 모임도 끝난다
  leave() { const F = this.F; if (!F) return; this.F = null; this.mine = null; if (F.room) F.room.leave().catch(() => { }); this.say({ pt: null, jn: null }); G.hard = false; this.hud(); },

  // ---- 싸움 ----
  live(id) { const F = this.F; if (id === this.me) return true; const m = F.mates[id]; return m ? !m.gone : F.t < 12; },
  host() { return this.F.ms.find(id => this.live(id)) === this.me; },
  target() { const F = this.F; if (F.tg === this.me) return G.p; const m = F.mates[F.tg]; return m && !m.gone ? m : G.p; },
  alive() { const F = this.F, L = Object.entries(F.mates).filter(([, m]) => !m.gone && !m.dead).map(([i]) => i); if (!G.p.dead) L.push(this.me); return L; },
  // 울림사제가 곁에 있으면 화력 6%, 사제는 혼자일 때 받던 20%를 내려놓는다
  pow() { if (!this.F || this.F.n < 2) return 1; let k = S.cls === 'priest' ? 1 / 1.2 : 1; if (Object.values(this.F.mates).some(m => !m.gone && m.ch.c === 'priest')) k *= 1.06; return k; },
  hpOf(b) { const F = this.F; let s = F.dm + F.adj; for (const m of Object.values(F.mates)) s += m.dm; return b.mhp - s; },
  dealt(b, v) { const F = this.F; F.dm += v; this.recount(b); },
  recount(b) { if (b.dead) return; const h = this.hpOf(b); b.hp = this.host() ? Math.max(0, h) : Math.max(1, h); if (b.hp <= 0) { this.F.over = 2; this.tell(); this.send(); bossDown(b); } },
  parry() { this.F.pr++; if (this.F.n < 2) stagger(G.boss, 1); },
  // 방장이 다음 동작을 고르고 모두에게 알린다
  move(k) { const F = this.F, L = this.alive(), b = G.boss, s = irnd(1, 1e9); F.tg = L.length ? pick(L) : this.me; F.seen++; F.mv = { k, s, x: Math.round(b.x), q: b.seq || 0 }; b.rs = rng(s); this.tell(); },
  tell() { const F = this.F, b = G.boss; if (!b) return; F.bs = { i: F.seen, ...(F.mv || {}), t: F.tg, ph: b.phase, gr: F.gr || 0, sg: b.stag, bx: Math.round(b.x), aj: Math.round(F.adj), ov: F.over || 0 }; },
  send() {
    const F = this.F, p = G.p, f = +heroFrame().slice(-1) || 0; if (!F.room) return; if (G.boss && this.host()) this.tell();
    this.say({ x: Math.round(p.x), y: Math.round(p.y), d: p.dir, f, h: Math.round(clamp(p.hp / maxHp(), 0, 1) * 100), dd: p.dead ? 1 : 0, dm: Math.round(F.dm), pr: F.pr, at: F.at, hl: F.hl, hb: F.hb, bs: this.host() ? F.bs : null }, F.room);
  },
  act(i) { const F = this.F; if (F) F.at = [F.at[0] + 1, i]; }, heal(v) { const F = this.F; if (F) F.hl = [F.hl[0] + 1, v]; },
  tick(dt) {
    const F = this.F; if (!F || !F.room || !G.map || G.map.boss !== this.bosses()[F.b]) return; F.t += dt; F.on = 1; const now = performance.now(), b = G.boss;
    for (const p of F.room.peers()) { if (p.sameTab || !F.ms.includes(p.peer)) continue; let m = F.mates[p.peer]; const q = p.presence; if (!m) { if (!q.ch) continue; m = F.mates[p.peer] = { id: p.peer, i: F.ms.indexOf(p.peer), ch: this.safe(q.ch), x: G.p.x, y: G.p.y, dm: 0, pr: num(q.pr, 0, 1e6), at: 0, hl: 0, hp: 100, seen: now, dir: 1, f: 0, first: 1 }; this.dress(m); UI.toast(`${m.ch.n}님이 함께한다`, 'item'); this.hud(); } if (q !== m.q) { m.q = q; this.hear(m, q); } }
    for (const m of Object.values(F.mates)) {
      const k = Math.min(1, dt * 16); if (Math.abs(m.tx - m.x) > 420) m.x = m.tx; m.x = lerp(m.x, m.tx, k); m.y = lerp(m.y, m.ty, k); m.on = true;
      // 6초 동안 소식이 없으면 떠난 것으로 보고 보스의 남은 체력에서 그 사람 몫을 덜어 낸다
      if (!m.gone && now - m.seen > 6000) { m.gone = 1; UI.toast(`${m.ch.n}님이 자리를 비웠다`); if (b && !b.dead && this.host()) { F.adj += b.base * .85 * clamp(this.hpOf(b) / b.mhp, 0, 1); this.recount(b); } this.hud(); }
    }
    if (b && !b.dead) this.lead(b, now);
    if (G.p.dead && !F.over) { F.down = (F.down || 9) - dt; UI.warn(`${Math.ceil(F.down)}초 뒤 다시 일어난다`, '#ffb0c0'); if (F.down <= 0 && Object.values(F.mates).some(m => !m.gone && !m.dead)) this.up(.5); else if (F.down < 0) F.down = .01; } else F.down = 0;
    if ((F.tx -= dt) <= 0) { F.tx = 1 / 15; F.hb = (F.hb + 1) % 1e6; this.send(); } if ((F.ht = (F.ht || 0) - dt) <= 0) { F.ht = .2; this.hud(); }
  },
  lead(b, now) {
    const F = this.F; if (this.host()) {
      let pr = F.pr; for (const m of Object.values(F.mates)) pr += m.pr - (m.pr0 || 0); if (pr > F.seenPr) { const n = pr - F.seenPr; F.seenPr = pr; const g = b.groggy > 0; stagger(b, n); if (!g && b.groggy > 0) F.gr = (F.gr || 0) + 1; }
      this.recount(b); if (!b.dead && F.t > 4 && !this.alive().length) { F.wipe = (F.wipe || 0) + 1; if (F.wipe > 60) { F.over = 1; this.tell(); this.send(); this.lost(); } } else F.wipe = 0;
    } else this.recount(b);
  },
  hear(m, q) {
    const F = this.F, b = G.boss; if (q.hb !== m.hb) { m.hb = q.hb; m.seen = performance.now(); if (m.gone) { m.gone = 0; this.hud(); } } if (q.x === undefined) { m.tx = m.x; m.ty = m.y; return; }
    m.tx = num(q.x, 0, G.map.w, m.x); m.ty = num(q.y, 0, G.map.h, m.y); if (m.first) { m.first = 0; m.x = m.tx; m.y = m.ty; } m.dir = q.d < 0 ? -1 : 1; m.f = Math.floor(num(q.f, 0, 5)); m.hp = num(q.h, 0, 100); m.dead = !!q.dd; m.pr = Math.max(m.pr, num(q.pr, 0, 1e6));
    const dm = num(q.dm, 0, 1e8); if (dm > m.dm) { const v = dm - m.dm; m.dm = dm; if (b && !b.dead) { b.flash = .05; m.sum = (m.sum || 0) + v; if (performance.now() - (m.nt || 0) > 220) { m.nt = performance.now(); FX.num(b.x + (m.i - 1.5) * 46, b.y - b.bh * .55, m.sum, 'b'); m.sum = 0; } } }
    if (Array.isArray(q.at)) { const n = num(q.at[0], 0, 1e9); if (n > m.at && m.at0) this.show(m, Math.floor(num(q.at[1], -1, 5, -1))); m.at = n; m.at0 = 1; }
    if (Array.isArray(q.hl)) { const n = num(q.hl[0], 0, 1e9); if (n > m.hl && m.hl0 && !G.p.dead) { heal(maxHp() * num(q.hl[1], 0, .5)); FX.burst(G.p.x, G.p.y - 30, 24, ['#b8ffd8', '#fff'], { g: -200, s: 140, k: 1, r: 24 }); FX.add({ k: 'text', s: `${m.ch.n}의 치유`, x: G.p.x, y: G.p.y - 116, c: '#b8ffd8', l: .9 }); Snd.fx('heal'); } m.hl = n; m.hl0 = 1; }
    if (q.bs && typeof q.bs === 'object' && b && F.ms.find(id => this.live(id)) === m.id) this.obey(b, q.bs);
  },
  // 방장이 알린 대로 보스를 움직인다
  obey(b, s) {
    const F = this.F, ov = num(s.ov, 0, 2); F.adj = num(s.aj, 0, b.mhp, F.adj); if (b.dead) return; if (ov === 2) { F.over = 2; bossDown(b); return; } if (ov === 1 && !F.over) { F.over = 1; this.lost(); return; }
    if (num(s.ph, 1, 2, 1) === 2 && b.phase === 1) bossPhase2(b); const gr = num(s.gr, 0, 1e6); if (gr > (F.gr || 0)) { F.gr = gr; b.stag = 9; stagger(b, 0); } else if (!(b.groggy > 0)) { const sg = num(s.sg, 0, 9); if (sg !== b.stag) { b.stag = sg; UI.boss(b); } }
    F.tg = F.ms.includes(s.t) ? s.t : this.me; b.tx = num(s.bx, 0, G.map.w, b.x); const i = num(s.i, 0, 1e9);
    if (i > F.seen && Object.hasOwn(PAT, s.k) && s.k !== 'spike' && s.k !== 'bell') { F.seen = i; b.groggy = 0; b.immune = false; b.fakes = null; b.color = null; b.lift = 0; b.pose = 0; G.tiltTo = 0; for (const q of G.map.plats) q.gold = 0; b.seq = num(s.q, 0, 5); b.x = num(s.x, 120, G.map.w - 120, b.x); b.rs = rng(num(s.s, 1, 1e9, 1)); b.gen = PAT[s.k](b); b.wait = 0; }
  },
  show(m, i) {
    const c = CLASSES[m.ch.c], a = i < 0 ? c.atk : c.sk[i]; if (!a) return; const d = m.dir, x = m.x, y = m.y - 36, col = a.c;
    if (i >= 0) FX.add({ k: 'text', s: a.n, x, y: m.y - 92, c: col, l: .7, z: 16 }); if (a.k === 'proj') { const n = Math.min(3, a.num || 1); for (let k = 0; k < n; k++) FX.img(a.fx, x + d * 30, y, a.w * 1.3, Math.max(a.h || 0, a.w * .45) * 1.4, { l: .35, vx: d * a.sp, vy: (k - (n - 1) / 2) * 60, flip: d < 0, hold: 1 }); }
    else if (a.k === 'arc') FX.img(a.fx, x + d * a.r * .55, y, a.r * 1.7, a.h * 1.8, { l: .24, flip: d < 0, rot: d * -.2, grow: .2 }); else if (a.k === 'ult') { Snd.fx('ult'); FX.white(.4, col); FX.quake(10); for (let k = 0; k < 7; k++) later(k * .16, () => { const X = G.map.w * (k + .5) / 7; FX.add({ k: 'beam', x: X, y1: 0, y2: G.map.g, w: 150, c: col, l: .4 }); FX.img(a.fx, X, G.map.g - 120, 300, 300, { l: .45, grow: .3 }); }); }
    else if (a.k === 'buff' || a.k === 'heal') { FX.img(a.fx, x, y - 30, 200, 240, { l: .6, grow: .2 }); FX.ring(x, y, 110, col); } else { const X = x + d * (a.at || (a.w || 200) / 2 + 30); FX.img(a.fx, X, m.y - 80, 230, 230, { l: .4, grow: .4 }); FX.ring(X, m.y - 10, 140, col, { flat: .35 }); }
  },
  // 쓰러짐: 동료가 버티는 동안 9초 뒤에 일어난다
  up(r) { const p = G.p; p.dead = false; p.hp = maxHp() * r; p.inv = 2.5; p.vy = 0; this.F && (this.F.down = 0); UI.hp(); Snd.fx('level'); FX.img('fx_holy', p.x, p.y - 120, 240, 340, { l: .9, hold: 1 }); FX.burst(p.x, p.y - 30, 40, ['#ffe07a', '#fff'], { g: -160, s: 220, k: 1 }); },
  lost() { G.tele = []; if (G.boss) { G.boss.gen = null; G.boss.immune = true; G.boss.wait = 99; } const a = G.map.act; UI.dead(() => { this.leave(); G.p.dead = false; G.p.hp = maxHp(); G.p.buffs = []; Q_.length = 0; enter('t' + (a + 1), null, 1); }, 1); },
  // ---- 그리기 ----
  async dress(m) {
    const a = ATLAS[`h_${m.ch.c}_0`]; if (!a) return; await Img.sheets[a[0]].done; const F = Look.frames(m.ch.c, m.ch.k); const c = document.createElement('canvas'); c.width = F.reduce((n, f) => n + f.c.width, 0); c.height = Math.max(...F.map(f => f.c.height)); c.ok = true; c.done = Promise.resolve(c); const x = c.getContext('2d'), key = 'mate' + m.i; let i = Img.sheets.findIndex(s => s.mate === key); c.mate = key; if (i < 0) { i = Img.sheets.length; Img.sheets.push(c); } else Img.sheets[i] = c;
    let X = 0; F.forEach((f, k) => { x.drawImage(f.c, X, 0); ATLAS[`${key}_${k}`] = [i, X, 0, f.c.width, f.c.height, f.ax + f.P]; X += f.c.width; }); m.spr = key;
  },
  render(c) {
    const F = this.F; if (!F || !F.on) return; for (const m of Object.values(F.mates)) if (m.spr && !m.gone) { shadow(c, m.x, m.y, 17); spr(c, `${m.spr}_${m.f}`, m.x, m.y + 2, { flip: m.dir > 0, rot: m.dead ? 1.4 * m.dir : 0, a: m.dead ? .6 : 1 }); label(c, m.ch.n, m.x, m.y + 20, '#9fe8ff', 13); }
    const b = G.boss; if (b && !b.dead && F.n > 1 && b.gen) { const t = this.target(), y = t.y - 112 + Math.sin(G.t * 8) * 4; c.fillStyle = '#20162e'; c.fillRect(t.x - 11, y - 3, 22, 9); c.fillStyle = '#ff5a6a'; c.fillRect(t.x - 8, y, 16, 3); c.fillRect(t.x - 5, y + 3, 10, 3); c.fillRect(t.x - 2, y + 6, 4, 4); }
  },
  hud() {
    const e = $('#party'), F = this.F; if (!F || !F.on) { if (!e.hidden) { e.hidden = true; e.innerHTML = ''; e._h = ''; } return; } const M = Object.values(F.mates), all = F.dm + M.reduce((s, m) => s + m.dm, 0) || 1, row = (n, hp, dm, st) => `<div class="${st}"><b>${esc(n)}</b><i><s style="width:${hp}%"></s></i><u>${Math.round(dm / all * 100)}%</u></div>`;
    const h = row(S.name, clamp(G.p.hp / maxHp(), 0, 1) * 100 | 0, F.dm, G.p.dead ? 'dn' : '') + M.map(m => row(m.ch.n, m.hp | 0, m.dm, m.gone ? 'gn' : m.dead ? 'dn' : '')).join('') + '<small>피해 몫</small>'; e.hidden = false; if (e._h !== h) e.innerHTML = e._h = h;
  },
  // ---- 방 창 ----
  html() {
    if (this.state !== 'on') return `<p>${this.state === 'wait' ? '함께할 사람을 찾는 중…' : '지금은 함께 싸우기에 연결할 수 없다. 이 게임을 claude.ai 페이지에서 로그인한 채로 열어야 하고, 친구도 같은 페이지를 열어 두어야 한다.'}</p><p>혼자서도 모든 보스를 깰 수 있다.</p>`;
    const P = this.peers(), by = id => P.find(p => p.peer === id), lead = this.mine ? this.me : this.join, t = this.mine || (this.join && by(this.join) && this.pt(by(this.join)));
    if (t) { const b = BOSSES[this.bosses()[t.b]], wait = !t.ms.includes(this.me); return `<h3>${t.h ? '되살아난 ' : ''}${b.n}</h3><div class="pty">${[0, 1, 2, 3].map(i => { const p = t.ms[i] && by(t.ms[i]), c = p && this.safe(p.presence.ch); return c ? `<div><canvas data-pm="${i}" width="150" height="170"></canvas><b>${esc(c.n)}</b><small>Lv.${c.l} ${CLASSES[c.c].n}${i ? '' : ' · 방장'}</small></div>` : '<div class="em"><small>빈자리</small></div>'; }).join('')}</div><p>한 명이 늘 때마다 보스 체력이 85% 늘어난다. 쓰러져도 동료가 버티면 9초 뒤에 일어나고, 보상은 저마다 따로 받는다.</p><p>${wait ? '자리가 다 찼다. 다른 방을 찾아 보자. ' : ''}${lead === this.me ? `<button class="btn" data-go ${t.ms.length < 2 ? 'disabled' : ''}>${t.ms.length < 2 ? '동료를 기다리는 중' : `${t.ms.length}명이서 시작`}</button> ` : '방장이 시작하기를 기다리는 중… '}<button class="btn b2" data-out>방에서 나가기</button></p>`; }
    const R = P.filter(p => !p.sameTab && this.pt(p) && !this.pt(p).go), on = P.length - 1;
    return `<p>같은 페이지를 열어 둔 사람과 보스를 함께 재현한다. ${on > 0 ? `<b>지금 ${on}명이 더 있다.</b>` : '지금은 혼자다. 페이지를 공유받은 친구가 들어오면 여기에 보인다.'}</p><h3>열린 방</h3>${R.map(p => { const t = this.pt(p), c = this.safe(p.presence.ch), ok = this.met(t.b) && (!t.h || S.flags.end), full = t.ms.length > 3; return `<div class="row"><canvas data-i="${BOSSES[this.bosses()[t.b]].spr}" width="64" height="64"></canvas><span class="g"><b>${t.h ? '되살아난 ' : ''}${this.met(t.b) ? BOSSES[this.bosses()[t.b]].n : '???'}</b><small>${esc(c.n)}의 방 · ${t.ms.length} / 4${ok ? '' : t.h && !S.flags.end ? ' · 이야기를 끝내면 갈 수 있다' : ' · 먼저 이야기에서 만나야 한다'}</small></span><button class="btn" data-in="${esc(p.peer)}" ${ok && !full ? '' : 'disabled'}>${full ? '가득 참' : '들어가기'}</button></div>`; }).join('') || '<p>아직 열린 방이 없다.</p>'}<h3 style="margin-top:12px">방 만들기</h3>${this.bosses().map((k, i) => this.met(i) ? `<div class="row"><canvas data-i="${BOSSES[k].spr}" width="64" height="64"></canvas><span class="g"><b>${BOSSES[k].n}</b><small>Lv.${BOSSES[k].lv} · ${BOSSES[k].pat}</small></span><button class="btn" data-mk="${i}">방 만들기</button>${S.flags.end ? `<button class="btn b2" data-mh="${i}">되살아난 보스</button>` : ''}</div>` : '').join('') || '<p>이야기에서 보스를 하나라도 이기면 방을 만들 수 있다.</p>'}`;
  },
  wire(w) {
    const q = (s, f) => w.querySelectorAll(s).forEach(b => b.onclick = () => { Snd.fx('ok'); f(b); }); q('[data-in]', b => this.enter(b.dataset.in)); q('[data-mk]', b => this.make(+b.dataset.mk, false)); q('[data-mh]', b => this.make(+b.dataset.mh, true)); q('[data-out]', () => { this.out(); this.draw(); }); q('[data-go]', () => this.go());
    const id = this.mine ? this.me : this.join, L = id && this.peers().find(p => p.peer === id), t = this.mine || (L && this.pt(L)); if (t) w.querySelectorAll('[data-pm]').forEach(e => { const p = this.peers().find(p => p.peer === t.ms[+e.dataset.pm]); if (!p) return; const c = this.safe(p.presence.ch); Img.sheets[ATLAS['h_novice_0'][0]].done.then(() => { const f = Look.frames(c.c, c.k)[0], x = e.getContext('2d'); if (!f) return; x.imageSmoothingEnabled = false; x.drawImage(f.c, Math.round(75 - (f.ax + f.P) * 2), 170 - f.c.height * 2, f.c.width * 2, f.c.height * 2); }); });
  },
};
Object.defineProperty(G, 'coop', { get: () => !!(Coop.F && Coop.F.on) || !!(Coop.F && Coop.F.room) });
// 보스가 노리는 사람, 모두가 똑같이 뽑는 난수
const T_ = () => G.coop ? Coop.target() : G.p;
const br = (a = 1, b) => { const r = G.coop && G.boss && G.boss.rs ? G.boss.rs() : Math.random(); return b === undefined ? r * a : a + r * (b - a); };
