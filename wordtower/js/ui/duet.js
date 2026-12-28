// 둘이 싸우는 전투. 계산은 같은 차례로 두 기기에서 따로 돌고(차례는 net.js가 맞춘다), 화면은 혼자일 때의 전투를 물려받는다.
// 동료가 떠나면 duo가 사라지고, 그때부터는 물려받은 그대로 혼자 싸운다.
import { h, btn, icon, put, toast, wait, hand as fontFor } from './dom.js';
import { seal } from './card.js';
import { Battle } from './battle.js';
import { soakRead, from } from './write.js';
import { who } from './pal.js';
import { EL, FX, FOES } from '../data.js';
import { describe, EMPTY } from '../cards.js';
import { clamp, cut, josa } from '../util.js';
import { wordsOf } from '../words.js';
import * as B from '../battle.js';
import * as R from '../run.js';

// 동료의 기기에서 온 값은 모양을 맞춰서만 쓴다
const int = (v, a, b) => clamp(Math.round(Number(v)) || 0, a, b);
const tame = (p) => { const o = (p && p.out) || {}; return { id: String((p && p.id) || ''), name: cut(String((p && p.name) || '주문'), 12), text: cut(String((p && p.text) || ''), 60), el: EL.includes(p && p.el) ? p.el : 'light', basic: !!(p && p.basic), bad: p && p.bad ? String(p.bad) : null, ...(p && p.both ? { both: 1 } : {}), out: Object.fromEntries(Object.keys(EMPTY).map((k) => [k, int(o[k], 0, 99)])) }; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export class Duet extends Battle {
  constructor(app, run) { super(app, run); this.duo = app.coop; this.ended = {}; this.closed = false; this.scripts = new Map(); this.k = 0; this.offers = 0; this.offer = null; this.open = null; this.seenOf = 0; this.waitAt = 0; this.nagLv = 0; }
  get mate() { return this.d.sides.find((s) => s.id !== this.run.me) || null; }
  get down() { return !!(this.side && this.side.down); }
  copy() { const m = this.mate; return { ...super.copy(), pal: m ? { ...m } : null }; }

  // ── 동료 줄 ──
  onBuilt() { // 여는 연출이 끝날 때까지 동료의 주문은 계산만 해 두고, 보여 주는 것은 줄을 세운다
    if (!this.duo) return; this.queue = new Promise((ok) => { this.gate = ok; }); this.palBox = h('div.pal', { role: 'group', 'aria-label': '동료' }); this.nag = h('div.nag'); this.meBox.prepend(this.palBox); this.sec.classList.add('two'); this.acts.append(this.nag); this.news = (what) => this.palNews(what); this.duo.on.add(this.news); this.clock = setInterval(() => this.tick(), 1000);
    this.draw(); this.duo.listen((e) => this.heard(e), () => this.d);
  }
  onOpen() { const lag = this.pend > 0; if (this.gate) this.gate(); if (lag) this.draw(); return lag; }
  draw() {
    super.draw(); if (!this.palBox) return; this.drawPal(); const { run, duo } = this, p = run.piles; if (!duo) { put(this.end, '턴 마치기'); put(this.imp, h('span', {}, '즉흥'), h('span', {}, '영창')); return; }
    put(this.end, this.closed ? '기다리는 중' : this.down ? '쓰러졌다' : '턴 마치기'); const L = this.offer ? ['청하는', '중'] : this.open ? ['합체', '영창'] : ['즉흥', '영창']; put(this.imp, L.map((t) => h('span', {}, t))); this.imp.classList.toggle('both', !!this.open && !this.offer);
    const mine = !!(p && p.improv), pal = duo.pal || {}; this.imp.disabled = !mine || (this.busy && !this.offer && !(this.open && this.closed) && !(this.down && pal.im));
  }
  drawPal() {
    const { duo, D } = this, m = D.pal; if (!this.palBox) return; this.palBox.hidden = !duo || !m; if (!duo || !m) return; const p = duo.pal || {}, pk = p.pk && typeof p.pk === 'object' ? p.pk : null;
    const say = duo.faint ? '연결이 끊겼다' : m.down ? '쓰러졌다' : this.ended[m.id] ? '턴을 마쳤다' : p.wr === 2 ? '이어 쓰는 중' : p.wr ? '문장을 쓰는 중' : pk && pk.n ? [EL.includes(pk.e) ? seal(pk.e) : null, h('span', {}, cut(String(pk.n), 8))] : '고르는 중', sig = JSON.stringify([m.hp, m.max, m.block, m.burn, typeof say === 'string' ? say : pk, duo.palName]); if (sig === this.palSig) return; this.palSig = sig;
    put(this.palBox, h('span.nm', {}, duo.palName), h('span.st', {}, say), h('div.bar', { class: m.hp <= m.max * 0.3 ? 'lo' : '', style: { '--p': clamp((m.hp / m.max) * 100, 0, 100) + '%' } }, h('i')), h('span.hp', {}, String(m.hp), m.block ? [icon('fx_block', '방어'), String(m.block)] : null, m.burn ? [icon('fx_burn', '화상'), String(m.burn)] : null));
  }
  palAt() { const r = (this.palBox && !this.palBox.hidden ? this.palBox : this.meBox).getBoundingClientRect(); return [r.left + r.width / 2, r.top]; }
  spot(big, o = {}) { const b = this.box(big); if (!o.pal) return b; const y = Math.max(this.foeBox.getBoundingClientRect().bottom + 4, b.y - b.h * 0.42); if (this.duo) this.num(b.x + b.w / 2, y + b.h * 0.12, this.duo.palName, 'low'); return { ...b, y }; }
  // 동료에게 일어난 일
  pal(e) {
    const P = this.D.pal, at = this.palAt(); if (!P) return; const n = (t, c) => this.num(at[0], at[1] - 8, t, c);
    if (e.t === 'block') { P.block += e.n; n(`방어 ${e.n}`, 'low'); this.fx('block'); } else if (e.t === 'heal') { P.hp += e.n; if (e.n) { n(`+${e.n}`, 'low good'); this.fx('heal'); } }
    else if (e.t === 'hurt') { P.block = Math.max(0, P.block - (e.stop || 0)); P.hp = e.hp; if (e.n) n(`-${e.n}`, 'low mine'); } else if (e.t === 'burnMe') P.burn = e.n;
    else if (e.t === 'down') { P.down = true; if (this.duo) toast(`${who(this.duo, '이/가')} 쓰러졌다`, { kind: 'bad' }); } this.drawPal();
  }
  // 동료의 상태가 바뀌었다
  palNews(what) {
    if (this.gone) return; if (what === 'solo') { this.parted(); return; } const p = this.duo && this.duo.pal; if (!p) return; const of = p.of && Number.isFinite(p.of.n) && Math.floor(p.of.n / 100) === this.run.floor ? p.of : null;
    if (of && of.n !== this.seenOf) { this.seenOf = of.n; this.open = { n: of.n, t: cut(String(of.t || ''), 40) }; this.invite(); this.draw(); } else if (!of && this.open) { this.open = null; this.shut(); this.draw(); }
    if (this.offer && p.tk === this.offer.n && !this.offer.taken) { this.offer.taken = true; toast(`${who(this.duo, '이/가')} 내 문장에 이어 쓴다`); } if (this.offer && this.offer.taken && p.tk !== this.offer.n) this.offer.taken = false; if (this.im !== p.im) { this.im = p.im; this.draw(); } this.drawPal();
  }
  // 오래 기다리게 되면 부르거나, 혼자 갈 수 있다
  tick() {
    if (this.gone || !this.duo) { clearInterval(this.clock); return; } this.drawPal(); const t = this.waitAt && !this.wrapped ? Date.now() - this.waitAt : 0, lv = t > 45000 ? 2 : t > 9000 ? 1 : 0; if (lv === this.nagLv) return; this.nagLv = lv;
    put(this.nag, lv ? btn('line', '북을 울려 부른다', () => { this.fx('buk'); this.duo && this.duo.put({ kn: (this.duo.mine.kn || 0) + 1 }); }) : null, lv > 1 ? btn('line', '혼자 싸운다', () => this.duo && this.duo.solo('혼자')) : null);
  }

  // ── 보내고 듣기 ──
  send(a, script) { a.k = ++this.k; if (script) this.scripts.set(a.k, script); this.duo.act(a); }
  heard(e) {
    if (this.gone || !this.duo) return; const { d, run } = this;
    if (e.t === 'sync' || e.t === 'check') { if (!same(e.d, d)) this.adopt(e.d, e.t); return; } if (d.over) return;
    if (e.t === 'end') { this.ended[e.s] = 1; this.drawPal(); if (this.duo.role === 'a' && d.sides.every((s) => s.down || this.ended[s.id])) this.duo.append({ t: 'foe' }); return; }
    if (e.t === 'foe') { this.foeNow(); return; }
    if (e.t !== 'cast') return; const mine = e.s === run.me, p = tame(e.p), own = mine ? this.scripts.get(e.k) : null; this.scripts.delete(mine ? e.k : 0); if (e.m && !mine) this.merged(e, p);
    const ev = this.commit(() => R.land(run, p, e.s)); if (ev && ev.length) this.castLater(ev, { script: own, pal: !mine }); else this.blot(own);
  }
  // 두 기기의 계산이 어긋났으면 방을 연 쪽을 따른다
  adopt(x, why) {
    const { run, d } = this, turn = d.turn; if (!x || !x.foe || !FOES[x.foe.id] || !Array.isArray(x.sides) || !x.sides.some((s) => s.id === run.me)) return; if (why === 'check') console.info('싸움 상태를 다시 맞춘다');
    const over = d.over; for (const k of Object.keys(d)) delete d[k]; Object.assign(d, JSON.parse(JSON.stringify(x))); R.sync(run); this.after = B.forecast(d);
    if (d.over && !over) { this.busy = true; R.settle(run); this.queue = this.queue.then(() => this.hits); this.queue.then(() => this.wrap(d.over)); } else if (d.turn > turn && run.piles) { R.deal(run); this.ended = {}; this.closed = false; this.waitAt = 0; this.queue = this.queue.then(() => this.hits).then(() => this.newTurn()); } else if (!this.pend) this.refresh();
  }
  spend(id) { if (!this.duo) return super.spend(id); const p = R.pay(this.run, id); if (!p) return; this.lift(id); this.point(null); this.send({ t: 'cast', p }); }
  async shoot(card, w) { if (!this.duo) return super.shoot(card, w); const p = R.payImprov(this.run, card); this.duo.put({ wr: 0, im: 0 }); if (!p) { this.blot(w); return; } this.busy = false; this.keepMana(); this.send({ t: 'cast', p }, w); }
  // 만지작거리는 카드를 동료에게 보여 준다
  makeCard(id, i) { const e = super.makeCard(id, i), c = this.run.deck[id]; if (this.duo) { const on = () => this.point(c), off = () => this.point(null); for (const [n, f] of [['pointerenter', on], ['pointerdown', on], ['focus', on], ['pointerleave', off], ['blur', off]]) e.addEventListener(n, f); } return e; }
  point(c) { if (!this.duo) return; clearTimeout(this.pt); if (c) this.duo.put({ pk: { n: c.name, e: c.el } }); else this.pt = setTimeout(() => { if (this.duo) this.duo.put({ pk: null }); }, 600); }

  // ── 턴 ──
  async endTurn() {
    if (!this.duo) return super.endTurn(); if (this.busy || this.gone) return; this.busy = true; this.closed = true; this.waitAt = Date.now(); this.app.untip(); this.app.sound.wake(); this.fx('turn'); this.acts.classList.remove('go-on'); this.point(null); this.draw(); this.send({ t: 'end' });
  }
  // 둘 다 마쳤다: 적의 차례. 계산은 지금, 보여 주는 것은 앞의 주문이 다 닿은 뒤에
  foeNow() {
    const { run, app } = this, before = this.copy(); this.ended = {}; this.closed = false; this.waitAt = 0; this.busy = true; const ev = R.endTurn(run), over = this.d.over; if (over) R.settle(run); else R.beginTurn(run); app.save(); const after = this.copy(); this.pend += 1;
    this.queue = this.queue.then(() => this.hits).then(async () => { if (this.gone) return; this.tick(); this.D = before; this.draw(); await this.show(ev, { el: 'fire', p: 0.5 }); this.pend -= 1; if (this.gone) return; if (over) { this.wrap(over); return; } await this.newTurn(after); }).catch((e) => console.error(e));
  }
  dealt() {
    if (!this.duo || !this.down) return super.dealt(); this.busy = true; this.waitAt = Date.now(); const can = this.run.piles && this.run.piles.improv && this.duo.pal && this.duo.pal.im;
    put(this.hand, h('p.fallen', {}, h('b', {}, '쓰러졌다'), h('span', {}, `${who(this.duo, '이/가')} 이기면 함께 일어난다.${can ? ' 목소리는 남아 있어 합체 영창은 청할 수 있다.' : ''}`))); this.draw();
  }

  // ── 합체 영창: 한 사람의 문장에 다른 사람이 이어 쓴다 ──
  improv() {
    if (!this.duo) return super.improv(); const { run, duo } = this, can = !!(duo.pal && duo.pal.im); if (this.gone || this.ibox || !run.piles || !run.piles.improv || this.d.over) return;
    if (this.open && !this.down && (!this.busy || this.closed)) { const of = this.open; this.shut(); if (this.offer) { this.offer = null; duo.put({ of: null }); } duo.put({ tk: of.n, wr: 2 }); this.openBox({ label: '함께 외친다', lead: h('div.lead2', {}, h('b', {}, duo.palName), h('q', {}, of.t)), onsend: (t) => this.chantBoth(of, t), onclose: () => this.duo && this.duo.put({ tk: null, wr: 0 }) }); return; }
    if (this.offer) { if (this.offer.taken) toast(`${who(duo, '이/가')} 이미 이어 쓰고 있다`); else { this.offer = null; duo.put({ of: null }); toast('합체를 거두었다'); this.draw(); } return; }
    if (this.down) { if (can) this.openBox({ label: '합체를 청한다', onsend: (t) => this.beg(t) }); return; } if (this.busy) return; duo.put({ wr: 1 });
    this.openBox({ label: '혼자 외친다', more: can ? { label: '합체를 청한다', onsend: (t) => this.beg(t) } : null, onsend: (t) => this.chant(t), onclose: () => this.duo && this.duo.put({ wr: 0 }) });
  }
  beg(t) { if (!this.duo) { if (!this.down) this.chant(t); return; } const n = this.run.floor * 100 + ++this.offers; this.offer = { n, t }; this.duo.put({ of: { n, t }, wr: 0 }); toast(`${who(this.duo, '이/가')} 이어 쓰면 두 문장이 한 주문이 된다`, { ms: 3400 }); this.draw(); }
  invite() {
    this.shut(); const { run, duo } = this; if (!this.open || !run.piles || !run.piles.improv || this.down || this.d.over) return; this.fx('paper');
    this.card = h('div.invite', { role: 'status' }, h('p', {}, h('b', {}, duo.palName), '의 문장에 이어 쓰면 한 주문이 된다'), h('q', {}, this.open.t), h('div.go', {}, btn('line', '나중에', () => this.shut()), btn('ink.small', '이어 쓴다', () => this.improv()))); this.sec.append(this.card);
  }
  shut() { if (this.card) { this.card.remove(); this.card = null; } }
  note(name, el, now, spark, bond, last) { const a = this.arena.getBoundingClientRect(), box = h('div.waitbox', { role: 'status', style: { top: a.bottom - 78 + 'px', bottom: 'auto' } }, h('div.intent.now', {}, h('span', {}, name), seal(el), h('span.sp', {}, describe(now)), h('span.sp', {}, `창의성 ${spark}, 궁합 ${bond}`), last ? h('span.sp', { style: { 'flex-basis': '100%' } }, last) : null)); this.sec.append(box); setTimeout(() => box.remove(), 2100); }
  async chantBoth(of, text) {
    const { app, run } = this, st = app.stage; this.busy = true; this.draw(); await this.queue; await this.hits; if (this.gone || this.d.over) return; await fontFor(of.t + text);
    const b = this.box(true), o = { max: Math.min(92, st.w * 0.12), speed: 0.036, veil: 0.85, halo: 0.72 }, one = async (t, y) => { const w = st.write(t, { ...b, y, h: b.h * 0.54 }, o); this.fx('write', { n: w.n, gap: 0.036 }); await wait(w.time * 1000); return w; }, y1 = Math.max(this.arena.getBoundingClientRect().top + 6, b.y - b.h * 0.24), w1 = await one(of.t, y1), w2 = await one(text, y1 + b.h * 0.56); st.soak(w1, true);
    const raw = await soakRead(app, (signal) => app.oracle.merge(run, of.t, text, { signal }), w2, this.sec); st.soak(w1, false); if (this.gone) return; const card = R.forgeBoth(run, raw, of.t, text), p = R.payImprov(run, card); if (this.duo) this.duo.put({ wr: 0, tk: null, im: 0 }); this.open = null; if (!p) { this.blot(w1); this.blot(w2); return; } // 그사이 싸움이 끝났다
    R.keep(run, card, 'merge'); this.fx('stamp'); st.bloom(card.el, w1.cx, w1.cy, 90, 1); st.bloom(card.el, w2.cx, w2.cy, 90, 1); this.note(card.name, card.el, this.cardNow(card).now, card.spark, card.bond, card.src === 'dict' ? from({ ...card, why: raw.why }) : null); await this.beat(1050); this.blot(w1); this.blot(w2); if (this.gone) return; await this.beat(260);
    this.busy = this.closed; this.keepMana(); if (this.duo) { this.send({ t: 'cast', p, m: of.n, c: { f: card.fx, s: card.spark, g: card.bond, n: card.note, m: card.motif } }); return; } const ev = this.commit(() => R.land(run, p)); this.busy = !!this.d.over; await this.castLater(ev);
  }
  // 동료가 내 문장에 이어 썼다
  merged(e, p) {
    const { run } = this, c = e.c || {}; if (run.piles) run.piles.improv = 0; this.offer = null; this.duo.put({ of: null, im: 0 }); const spark = int(c.s, 0, 3), bond = int(c.g, 0, 3), fx = (Array.isArray(c.f) ? c.f : []).filter((f) => FX.includes(f)).slice(0, 3);
    R.keep(run, { id: '', text: p.text, name: p.name, note: cut(String(c.n || ''), 32), el: p.el, fx: fx.length ? fx : ['dmg'], cost: 3, spark, motif: typeof c.m === 'string' ? c.m : null, out: { ...p.out }, words: wordsOf(p.text) }, 'merge'); this.note(p.name, p.el, p.out, spark, bond); this.fx('stamp'); this.draw();
  }

  // ── 동료가 떠났다 ──
  parted() {
    const duo = this.duo; if (!duo) return; duo.on.delete(this.news); clearInterval(this.clock); const { d, run } = this, closed = this.closed, fell = this.down; this.duo = null; this.offer = this.open = null; this.closed = false; this.shut(); put(this.nag); this.sec.classList.remove('two'); if (d.over || this.gone) return;
    B.alone(d, run.me); R.sync(run); this.after = B.forecast(d); for (const a of duo.left || []) if (a.t === 'cast' && !d.over) { const ev = this.commit(() => R.land(run, tame(a.p))); this.castLater(ev, { script: this.scripts.get(a.k) }); } if (d.over) return;
    this.queue.then(() => this.hits).then(() => { if (this.gone || this.wrapped) return; this.lay(); if (closed && !fell) { this.busy = false; super.endTurn(); return; } if (fell) { this.busy = false; this.refresh(); this.dealt(); } else if (!this.pend) this.refresh(); });
  }
  async wrap(over) { clearInterval(this.clock); this.shut(); if (this.nag) put(this.nag); if (this.duo) this.duo.on.delete(this.news); return super.wrap(over); }
}
export { josa };
