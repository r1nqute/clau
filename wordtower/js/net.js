// 둘이 오르기의 연결. 이 페이지를 지금 연 모두의 방(room)에 저마다 '지금 상태(presence)'를 걸어 두고, 방 글자(c)가 같은 두 사람이 짝이 된다.
// 이름 붙은 방(room.join)은 보는 사람에 따라 막혀 있어서 쓰지 않는다. 공유받은 사람은 Contributor 권한이면 함께할 수 있다(보기 권한만으로는 방이 열리지 않는다).
//
// 방을 연 사람(a)이 싸움의 차례를 정한다. b가 한 일(ac)은 a에게 가서 차례가 매겨지고(lg), 두 사람은 같은 차례로
// 같은 계산(battle.js)을 돌린다. 상태는 덮어써지며 전해지므로 최근 몇 개를 번호와 함께 싣고, 너무 놓치면 함께 실은 싸움 상태로 맞춘다.
//
// presence에 싣는 것  w 판별, c 방 글자, r 자리(a|b), u 이름을 찾을 번호, go 출발, at 어느 층에서 무엇을 하는지, rd 문 앞에 섰다, bt 싸움 조건, lg 차례가 매겨진 일,
//                    ac 내가 한 일, pk 만지작거리는 카드, wr 쓰는 중, im 즉흥이 남았는지, of 합체 청하기, tk 합체 받기, kn 북 울린 횟수, so 혼자가 됨, bye 떠남
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', LIMIT = 3700; // presence 하나는 4KiB까지
export const newCode = () => Array.from({ length: 4 }, () => LETTERS[(Math.random() * LETTERS.length) | 0]).join('');
export const fitCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
const size = (o) => new TextEncoder().encode(JSON.stringify(o)).length;
const GONE = /revoked|not_granted|not_declared|capability/;
const nulls = (o) => Object.fromEntries(Object.keys(o).map((k) => [k, null])), here = (p) => (p.sameTab === undefined ? p.isMe : p.sameTab) === true; // isMe는 같은 사람이 연 다른 창도 포함한다
const HOLD = new WeakMap(); // 방마다 지금 내 상태를 걸어 둔 Duo. 새로 걸면 앞의 것이 남긴 칸을 지우고, 앞의 것은 더 쓰지 못한다

export class Duo {
  constructor(room, role, { away = 20000, code = '', u = null } = {}) {
    const was = HOLD.get(room); this.wipe = was ? nulls(was.mine) : {}; HOLD.set(room, this); this.code = code; this.room = room; this.role = role; this.other = role === 'a' ? 'b' : 'a'; this.away = away; this.pal = null; this.palName = '동료'; this.alive = true; this.started = null; this.on = new Set(); this.mine = { w: 1, c: code, r: role, ...(u ? { u } : {}) };
    this.key = 0; this.log = []; this.seen = 0; this.acts = []; this.took = 0; this.echoed = 0; this.play = null; this.state = null; this.lostAt = 0; this.cutAt = 0; this.bad = 0;
    this.offs = [room.onPeers((v) => this.peers((v && v.peers) || []), (e) => { if (e && GONE.test(e.code || '')) this.solo('끊김'); })];
    if (room.onConnection) this.offs.push(room.onConnection((v) => { const up = v === true || !!(v && v.connected); if (up) { this.cutAt = 0; this.flush(true); } else if (!this.cutAt) this.cutAt = Date.now(); this.tell('link'); }));
    this.timer = setInterval(() => this.watch(), 1000); this.flush(true);
  }
  tell(what) { for (const f of [...this.on]) { try { f(what); } catch (e) { console.error(e); } } }
  // ── 보내기: 바뀐 칸만 모아서 ──
  put(patch) { Object.assign(this.mine, patch); this.dirty = { ...(this.dirty || {}), ...patch }; if (!this.sending) { this.sending = true; Promise.resolve().then(() => this.flush()); } }
  async flush(all) {
    const p = all ? { ...this.wipe, ...this.mine } : this.dirty; this.dirty = null; this.sending = false; if (!p || HOLD.get(this.room) !== this) return;
    try { await this.room.presence(p); this.bad = 0; } catch (e) { if (GONE.test((e && e.code) || '')) this.solo('끊김'); else this.bad = Date.now(); } // 못 보냈으면 잠시 뒤 통째로 다시
  }

  // ── 받기 ──
  peers(list) {
    if (!this.alive) return; const me = list.find(here); if (me) this.id = me.peer; const L = list.filter((p) => !here(p) && p.presence && p.presence.w === 1 && p.presence.c === this.code && p.presence.r === this.other), S = this.started;
    const p = S ? L.find((x) => x.presence.go && x.presence.go.i === S.i) || L.find((x) => x.peer === S.g) : L.find((x) => !x.presence.bye) || null;
    if (!p) { if (S) { if (!this.lostAt) { this.lostAt = Date.now(); this.tell('away'); } } else if (this.pal) { this.pal = null; this.tell('pal'); } return; }
    if (this.lostAt) { this.lostAt = 0; this.tell('back'); } this.pal = p.presence; this.palId = p.peer; this.palBy = p.by || (typeof this.pal.u === 'string' && /^u_[\w-]{1,64}$/.test(this.pal.u) ? this.pal.u : null);
    if (S && (this.pal.bye || this.pal.so)) { this.solo('떠남'); return; } this.hear(); this.tell('pal');
  }
  watch() {
    if (!this.alive) return; if (this.bad && Date.now() - this.bad > 700) this.flush(true); const t = Math.max(this.lostAt, this.cutAt);
    if (this.started && t && Date.now() - t > this.away) this.solo('끊김'); else if (this.lostAt || this.cutAt) this.tell('tick');
  }
  // 동료가 지금 안 보이는가 (잠깐 깜빡이는 것은 치지 않는다)
  get faint() { const t = Math.max(this.lostAt, this.cutAt); return !!t && Date.now() - t > 2000; }
  // 혼자가 되었다. 아직 차례를 못 받은 내 일은 돌려준다
  solo(why) { if (!this.alive) return; this.left = this.role === 'b' ? this.acts.slice(this.echoed) : []; this.alive = false; this.why = why; if (this.started) this.put({ so: 1 }); this.tell('solo'); setTimeout(() => this.leave(), 1500); }
  leave() { // 떠났다는 표시만 남긴다. 그래야 잠깐 화면을 껐던 동료도 돌아와서 안다
    if (this.quit) return; this.quit = true; this.alive = false; clearInterval(this.timer); for (const f of this.offs) { try { if (typeof f === 'function') f(); } catch (e) { /* 이미 끊김 */ } }
    const { w, c, r, go } = this.mine; this.put({ ...nulls(this.mine), w, c, r, ...(go ? { go } : {}), bye: 1 });
  }

  // ── 출발 ──
  begin(seed) { this.started = { i: Math.random().toString(36).slice(2, 9), s: seed >>> 0, g: this.palId }; this.put({ go: this.started }); return this.started; }
  // b: a가 나를 골라 출발했는가. 다른 사람과 떠났으면 'full'
  called() { const g = this.pal && this.pal.go; if (!g || !g.i || !this.id) return null; if (g.g !== this.id) return 'full'; this.started = { i: g.i, s: g.s >>> 0 }; this.put({ go: { i: g.i } }); return this.started; }
  until(test) { return new Promise((ok) => { let t = 0; const go = () => { if (!this.alive || test()) { this.on.delete(go); clearInterval(t); ok(this.alive); } }; t = setInterval(go, 1000); this.on.add(go); go(); }); }
  // 어느 층의 문 앞에 섰다고 알리고, 동료도 올 때까지 기다린다
  meet(floor, info) { this.put({ rd: { f: floor, ...info } }); return this.until(() => this.pal && this.pal.rd && this.pal.rd.f >= floor); }
  // 싸움의 조건을 맞춘다. a가 정하고 b는 받는다
  async deal(floor, make) {
    this.key = floor; this.log = []; this.seen = 0; this.acts = []; this.took = 0; this.echoed = 0; this.play = null; this.state = null; const clear = { of: null, tk: null, pk: null, wr: 0, im: 1 };
    if (this.role === 'a') { const b = { k: floor, ...make(this.pal.rd) }; this.put({ bt: b, lg: { k: floor, b: 0, L: [] }, ...clear }); return b; }
    this.put({ ac: { k: floor, b: 0, L: [] }, ...clear }); await this.until(() => this.pal && this.pal.bt && this.pal.bt.k === floor); return this.alive ? this.pal.bt : null;
  }

  // ── 싸움 ──
  // play(entry): 차례가 정해진 일을 하나씩 돌린다. state(): 지금 싸움 상태
  listen(play, state) { this.play = play; this.state = state; this.hear(); }
  act(a) { if (this.role === 'a') { this.append({ ...a, s: 'a' }); return; } this.acts.push(a); let L = this.acts.slice(-6), b = this.acts.length - L.length; while (L.length > 1 && size(L) > 1900) { L = L.slice(1); b += 1; } this.put({ ac: { k: this.key, b, L } }); }
  append(e) { // a만: 일의 차례를 매겨 두 사람에게 알린다
    this.log.push(e); this.seen = this.log.length; if (this.play) this.play(e);
    const d = this.state ? this.state() : null, rest = size({ ...this.mine, lg: 0 }); let L = this.log.slice(-8), b = this.log.length - L.length, lg = { k: this.key, b, L, d }; while (L.length > 1 && size(lg) + rest > LIMIT) { L = L.slice(1); b += 1; lg = { k: this.key, b, L, d }; } if (size(lg) + rest > LIMIT) lg = { k: this.key, b, L }; this.put({ lg: JSON.parse(JSON.stringify(lg)) });
  }
  hear() {
    if (!this.pal || !this.play || !this.alive) return;
    if (this.role === 'a') { const a = this.pal.ac; if (!a || a.k !== this.key || !Array.isArray(a.L)) return; for (let i = Math.max(this.took, a.b); i < a.b + a.L.length; i++) { this.took = i + 1; this.append({ ...a.L[i - a.b], s: 'b' }); } return; }
    const g = this.pal.lg; if (!g || g.k !== this.key || !Array.isArray(g.L)) return; const end = g.b + g.L.length; if (end <= this.seen) return;
    if (this.seen < g.b) { this.seen = end; this.echoed = this.acts.length; if (g.d) this.play({ t: 'sync', d: g.d }); return; } // 너무 많이 놓쳤다
    for (let i = this.seen; i < end; i++) { const e = g.L[i - g.b]; this.seen = i + 1; if (e.s === 'b') this.echoed += 1; this.play(e); }
    if (g.d && this.play) this.play({ t: 'check', d: g.d });
  }
}
// 방 글자로 짝을 찾기 시작한다. 방을 쓸 수 없는 곳이면 null
export async function enter(use, code, role, opt) { const room = await use('room'); return room && room.presence && room.onPeers ? new Duo(room, role, { ...opt, code: fitCode(code) }) : null; }
