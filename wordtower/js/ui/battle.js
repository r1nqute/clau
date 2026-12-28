// 전투 화면. 계산은 run.js와 battle.js가 먼저 끝내고 저장까지 한 뒤, 여기서는 그 사건들을 차례로 연출한다.
import { h, btn, icon, put, toast, sheet, hand as fontFor, wait, calm } from './dom.js';
import { cardEl, seal } from './card.js';
import { cardGrid } from './deck.js';
import { lineBox, soakRead, from } from './write.js';
import { FOES, FX_HELP, FX_KO, EL_KO, SP_KO, RULES, RAGE } from '../data.js';
import { describe, hasBanned } from '../cards.js';
import { bossLine } from '../lines.js';
import { chars, clamp, josa } from '../util.js';
import * as B from '../battle.js';
import * as R from '../run.js';

const PLACE = { shelves: { bg: 'shelves', amb: 'mote' }, peak: { bg: 'peak', amb: 'leaf' }, foundry: { bg: 'foundry', amb: 'type' }, hall: { bg: 'hall', amb: 'none', fog: 0.28 } };
// 세로로 쌓는 배치. style.css의 조건과 같다
const HALF = { slime: 0.38, swarm: 0.80, knight: 0.36, echo: 0.46, monk: 0.44, king: 0.44 }; // 적의 폭 절반(키에 견준 값)
const STACK = matchMedia('(max-width: 899px), (max-width: 1079px) and (max-aspect-ratio: 13/10)');
export const placeOf = (floor) => (floor === 5 ? 'peak' : floor === 10 ? 'hall' : floor > 5 ? 'foundry' : 'shelves');
const chip = (name, n, label, help, bad) => h('button.chip', { type: 'button', class: bad ? 'bad' : '', 'aria-label': `${label} ${n || ''}. ${help}`, on: { click: () => toast(`${label}: ${help}`, { ms: 4200 }) } }, icon(name), n ? String(n) : null, h('span', {}, label));

export class Battle {
  constructor(app, run) { this.app = app; this.run = run; this.queue = Promise.resolve(); this.hits = Promise.resolve(); this.busy = true; this.live = true; this.jobs = 0; this.pend = 0; this.epoch = app.epoch; this.done = new Promise((ok) => { this.finish = ok; }); }
  get duel() { return this.d; }
  get side() { return this.d.sides.find((s) => s.id === this.run.me); }
  get gone() { return !this.live || this.epoch !== this.app.epoch; }
  fx(...a) { this.app.sound.fx(...a); }

  // ── 시작 ──
  async start() {
    const { app, run } = this; if (!run.duel) R.startBattle(run); this.d = run.duel; const fresh = this.d.turn === 0; if (fresh) { R.beginTurn(run); app.save(); }
    this.build(); this.onBuilt(); const F = FOES[this.d.foe.id], st = app.stage; app.sound.play(run.floor, F.boss ? 'boss' : 'battle'); app.sound.setFocus(false);
    st.setWords([...new Set(chars(run.spells.map((s) => s.text).join('').replace(/[\s.,!?…'"]/g, '') || '말글소리이름문장노래'))], this.d.foe.id === 'king' ? this.d.banned : []);
    st.fx.toDim = 0; st.fx.toHush = 0; await Promise.all([st.setScene('battle', { ...PLACE[placeOf(run.floor)], g: this.bgBox(), py: 0.5 }), st.setFoe(this.d.foe.id).catch(() => {})]); if (this.gone) return this.done; this.lay(); st.fs.toGuard = this.d.foe.block > 0 ? 1 : 0;
    await wait(calm() ? 50 : 420); st.foeIn(); this.fx(F.boss ? 'jing' : 'buk'); if (fresh) await this.intro(F); if (this.gone) return this.done;
    this.busy = !!this.d.over; if (!this.onOpen()) this.refresh(); this.dealt(); if (run.floor === 1) app.tip('play', '카드를 누르면 주문이 나간다. 마나는 턴마다 4로 차고, 적의 다음 행동은 위에 미리 뜬다.', this.low0()); else if (run.floor === 2) app.tip('improv', '막힐 때는 즉흥 영창. 전투마다 한 번, 마나 없이 새 문장을 바로 쏜다.', this.low0()); return this.done;
  }
  // 둘이 싸울 때(duet.js) 끼어드는 자리
  onBuilt() {}
  onOpen() { return false; }
  async intro(F) {
    this.sec.append(h('div.banner', {}, F.ko)); const line = F.boss ? this.lines() : null; await wait(calm() ? 500 : 1250);
    if (this.d.foe.id === 'king' && this.d.banned.length) { this.bans.classList.remove('hide'); this.fx('erase'); }
    if (line) { const s = await Promise.race([line.then((l) => l.start), wait(1600).then(() => bossLine(this.run, this.d.foe.id, 'start'))]); if (!this.gone) await this.app.say(this.d.foe.id, F.ko, s, { hold: true }); }
  }
  lines() { if (!this.talk) { this.talk = this.app.oracle.boss(this.run, this.d.foe.id); this.talk.then((l) => { this.said = l; }).catch(() => {}); } return this.talk; }
  lineFor(when) { return (this.said && this.said[when]) || bossLine(this.run, this.d.foe.id, when); }

  // ── 화면 ──
  build() {
    const { app, d } = this, F = FOES[d.foe.id];
    this.name = h('button', { type: 'button', on: { click: () => this.about() }, 'aria-label': `${F.ko} 설명 보기` }, h('h2.halo', {}, F.ko)); this.weak = h('span.who'); this.fhp = h('i'); this.fghost = h('i.ghost'); this.fnum = h('span.num'); this.intent = h('div.intent', { role: 'status' }); this.fchips = h('div.chips');
    this.bans = h('div.bans', { class: d.turn <= 1 && d.foe.id === 'king' ? 'hide' : '' }); this.foeBox = h('div.foe', {}, h('div.who', {}, this.name, this.weak), h('div.bar', { style: { '--c': 'var(--ink)' } }, this.fghost, this.fhp, this.fnum), this.intent, this.bans, this.fchips);
    this.arena = h('div.arena'); this.hpn = h('span'); this.shield = h('span.shield'); this.mhp = h('i'); this.mghost = h('i.ghost'); this.mchips = h('div.chips'); this.pile = h('div.piles'); this.meBox = h('div.me', {}, this.mchips, h('div.n', {}, this.hpn, this.shield), h('div.bar', {}, this.mghost, this.mhp), this.pile);
    this.mana = h('div.mana'); this.imp = btn('improv', [h('span', {}, '즉흥'), h('span', {}, '영창')], () => this.improv(), { 'aria-label': '즉흥 영창. 새 문장을 써서 바로 쏜다. 전투마다 한 번' }); this.end = btn('ink', '턴 마치기', () => this.endTurn()); this.acts = h('div.acts', {}, h('div.row', {}, this.mana, this.imp), this.end);
    this.hand = h('div.hand', { role: 'group', 'aria-label': '손패' }); this.sec = h('section.battle', {}, this.foeBox, this.arena, this.meBox, this.hand, this.acts, btn('corner', icon('menu', '메뉴'), () => app.settings(true)));
    this.D = this.copy(); app.show(this.sec, 'battle'); this.draw(); this.keys = (e) => this.key(e); addEventListener('keydown', this.keys); app.relayout = () => this.lay();
  }
  copy() { const s = this.side, f = this.d.foe; return { foe: { ...f }, me: { ...s }, view: B.forecast(this.d) }; }
  key(e) { if (this.gone) { removeEventListener('keydown', this.keys); return; } if (e.target.closest && e.target.closest('textarea, input, dialog')) return; if (document.querySelector('dialog[open]')) return; const k = e.key.toLowerCase(); if (k >= '1' && k <= '4') { const c = this.hand.querySelectorAll('.card:not(.fly):not(.toss):not(.rub)')[+k - 1]; if (c) c.click(); } else if (k === 'e') this.endTurn(); else if (k === 'q') this.improv(); }
  get wide() { return !STACK.matches && !this.low; }
  get low() { return this.app.stage.h <= 520 && this.app.stage.w >= 640; }
  bgBox() { const st = this.app.stage, a = this.arena.getBoundingClientRect(); if (this.low) return { x: 0, y: 0, w: Math.min(st.w, a.right + 60), h: st.h }; if (this.wide) return { x: 0, y: 0, w: st.w, h: st.h }; return { x: 0, y: 0, w: st.w, h: Math.min(st.h, a.bottom + 70) }; }
  lay() { // 창 크기에 맞춰 카드 크기와 적이 설 자리를 정한다
    if (this.gone) return; const st = this.app.stage, W = st.w, H = st.h, low = this.low, wide = this.wide, phone = W < 640; this.hand.classList.toggle('flat', phone || low); this.sec.classList.toggle('open', wide); // 넓으면 안내판을 왼쪽으로 비켜 적이 온전히 보인다
    if (!phone && !low) { const ch = wide ? Math.min(168, H * 0.33 / 1.4, W < 1160 ? (W - 540) / 4 : (W - 560) / 4 - 12) : Math.min(168, H * 0.29 / 1.4, (W - 2 * 24 - 36) / 4); this.hand.style.setProperty('--ch', ch + 'px'); } else this.hand.style.setProperty('--fh', low ? Math.min(92, Math.max(72, H * 0.21)) + 'px' : Math.min(96, Math.max(H < 600 ? 70 : 80, H * 0.108)) + 'px');
    const a = this.arena.getBoundingClientRect(), hd = this.hand.getBoundingClientRect(), sg = this.foeBox.getBoundingClientRect(), top = wide ? 14 : sg.bottom, boss = FOES[this.d.foe.id].boss, id = this.d.foe.id; document.body.style.setProperty('--ty', wide ? '16px' : Math.min(top, H * 0.4) + 12 + 'px'); // 알림이 적의 다음 행동을 가리지 않게
    const base = low ? a.bottom + 4 : wide ? Math.min(H * 0.82, hd.top + (H - hd.top) * 0.42) : a.bottom + Math.min(26, a.height * 0.08); let fh = id === 'king' && !wide ? Math.max(96, base - top - 6) : Math.max(120, base - top + (boss ? 22 : 6)); fh = Math.min(fh, H * (wide ? 0.72 : 0.74), a.width * (id === 'swarm' ? (phone || low ? 0.70 : wide ? 0.42 : 0.56) : 0.98)); const half = fh * (HALF[id] || 0.42); st.view.foe = { x: wide ? Math.max(a.left + a.width / 2, Math.min(sg.right + half * 0.86, W - half * 0.9)) : a.left + a.width / 2, y: id === 'swarm' && !wide ? base - Math.max(0, base - top - fh) * 0.45 : base, h: fh }; // 왕은 왕관까지 팻말 아래에 들어오게
    st.view.mist = low ? [H * 0.93, H * 1.1] : wide ? [hd.top - 26, hd.top + (H - hd.top) * 0.52] : [a.bottom - 20, a.bottom + 60]; st.view.mistK = wide ? 0.9 : 0.96; if (st.scene.id === 'battle') st.scene.g = this.bgBox();
  }
  foeAt() { const st = this.app.stage; try { const c = st.foe.center(st.view.foe); if (c) return c; } catch (e) { /* 그림 없이 */ } return [st.view.foe.x, st.view.foe.y - st.view.foe.h * 0.5]; }
  meAt() { const r = this.meBox.getBoundingClientRect(), W = this.app.stage.w; return this.wide || this.low ? [r.left + r.width / 2, r.top + r.height * 0.4] : [W * 0.5, r.top - 4]; }
  box(big) { const a = this.arena.getBoundingClientRect(), W = this.low ? a.width : this.app.stage.w, cx = a.left + a.width / 2, hh = Math.max(110, a.height * (big ? 0.6 : 0.46)); return { x: Math.max(10, cx - Math.min(W * 0.46, 480)), y: Math.max(a.top + 8, a.bottom - hh - a.height * (big ? 0.14 : 0.02)), w: Math.min(W * 0.92, 960), h: hh }; }

  // ── 그리기: D(보이는 값)로 채운다 ──
  draw() {
    const { D, d, run } = this, F = FOES[d.foe.id], f = D.foe, m = D.me, pct = (a, b) => clamp((a / b) * 100, 0, 100) + '%';
    for (const e of [this.fhp, this.fghost]) e.style.setProperty('--p', pct(f.hp, f.max)); this.fnum.textContent = `${f.hp} / ${f.max}`; put(this.weak, h('span.weak', {}, '약점', seal(f.weak)), f.resist ? h('span.weak.res', {}, '버팀', seal(f.resist)) : null);
    put(this.fchips, f.block ? chip('fx_block', f.block, '방어막', '이만큼 먼저 깎아야 체력이 준다. 적의 차례가 오면 사라진다') : null, f.burn ? chip('fx_burn', f.burn, '화상', FX_HELP.burn, true) : null, f.slow ? chip('fx_slow', f.slow > 1 ? f.slow : '', '둔화', FX_HELP.slow, true) : null, f.hush ? chip('fx_hush', '', '침묵', FX_HELP.hush, true) : null, f.more ? chip('ic_more', f.more, '횟수', `공격 횟수가 ${f.more}번 늘었다`) : null, f.rage ? chip('fx_dmg', '+' + f.rage, '거세짐', `${F.boss ? RAGE.boss : RAGE.normal}턴이 지나면 턴마다 공격이 ${RAGE.add}씩 세진다`) : null);
    if (d.foe.id === 'king' && d.banned.length) { put(this.bans, h('em', {}, f.hush ? '금지가 풀렸다' : '금지된 말'), d.banned.map((w) => h('span', {}, w))); this.bans.classList.toggle('free', !!f.hush); } else this.bans.hidden = true;
    put(this.hpn, h('span', {}, '체력 '), h('b', {}, String(m.hp)), h('small', {}, ` / ${m.max}`)); put(this.shield, m.block ? [icon('fx_block', '방어'), String(m.block)] : null); for (const e of [this.mhp, this.mghost]) e.style.setProperty('--p', pct(m.hp, m.max)); this.mhp.style.setProperty('--c', m.hp <= m.max * 0.3 ? 'var(--red)' : 'var(--ink)'); this.app.stage.fx.peril = m.hp > 0 && m.hp <= m.max * 0.3 ? 0.34 : 0;
    put(this.mchips, m.burn ? chip('fx_burn', m.burn, '화상', '적의 차례가 끝날 때 이만큼 다치고 1 줄어든다', true) : null, m.faint ? chip('fx_slow', '', '둔화', '내 다음 공격 한 번이 25% 약해진다', true) : null, m.less ? chip('ic_draw', '-' + m.less, '덜 뽑기', '다음 턴에 카드를 1장 덜 뽑는다', true) : null);
    const p = run.piles; if (p) { put(this.pile, btn('p', ['덱 ', h('b', {}, String(p.draw.length))], () => this.peek('남은 덱', p.draw, '뽑는 차례와는 다르게 놓여 있다.')), btn('p', ['버린 ', h('b', {}, String(p.disc.length))], () => this.peek('버린 카드', p.disc)), p.gone.length ? btn('p', ['지워진 ', h('b', {}, String(p.gone.length))], () => this.peek('지워진 카드', p.gone, '이 전투가 끝나면 돌아온다.')) : null); put(this.mana, h('span', {}, '마나'), Array.from({ length: RULES.mana }, (_, i) => h('i.ic.i-drop', { class: i < p.mana ? '' : 'used' }))); this.mana.setAttribute('role', 'img'); this.mana.setAttribute('aria-label', `마나 ${p.mana}`); this.imp.disabled = !p.improv || this.busy; }
    this.showIntent(D.view); this.sec.classList.toggle('wait', this.busy); this.end.disabled = this.busy;
  }
  showIntent(v) {
    const L = [h('span.lbl', {}, '다음'), h('span', {}, v.ko)]; if (v.hits) L.push(icon('fx_dmg', '피해'), h('b', {}, v.hits > 1 ? `${v.each}×${v.hits}` : String(v.each)));
    if (v.sp) { const what = v.sp === 'copy' ? (v.copy ? `‘${v.copy.name}’ 따라 하기: ${describe(v.copy.out)}` : v.stopped ? SP_KO.copy : '내 마지막 주문을 따라 한다') : v.sp === 'guard' ? `방어막 ${v.v}` : v.sp === 'swell' ? '공격 횟수 +1' : v.sp === 'quiet' ? `방어막 ${v.v}, 1장 덜 뽑기` : '표시된 카드를 지운다'; L.push(h('span.sp', {}, what)); }
    put(this.intent, L); this.intent.classList.toggle('stopped', v.stopped);
  }
  cardNow(c) { const p = B.powerOf(c, this.d), v = B.hitValue(this.d, this.side, p); return { bad: p.bad, now: { ...p.out, ...(p.out.dmg ? { dmg: v.n } : {}) } }; }
  makeCard(id, i) { const { run } = this, c = run.deck[id], { bad, now } = this.cardNow(c), sig = [now.dmg, now.block, now.heal, now.burn, bad, run.piles.mark === id, c.cost > run.piles.mana, i].join(); const e = cardEl(c, { now, ban: bad, mark: run.piles.mark === id, key: String(i + 1), state: c.cost > run.piles.mana ? 'no' : '', on: { click: () => this.play(id) }, attrs: { 'data-id': id, 'data-sig': sig } }); e.style.setProperty('--i', i); return e; }
  dealt() { const p = this.run.piles; if (!p) return; put(this.hand, p.hand.map((id, i) => this.makeCard(id, i))); this.fx('deal', { n: p.hand.length }); this.glow(); if (p.mark) this.app.tip('mark', '수도사가 카드 한 장을 노린다. 그 카드를 먼저 쓰면 헛손질한다.', this.low0()); }
  low0() { return this.wide ? 'side' : this.arena.getBoundingClientRect().bottom - 6; } // 넓으면 도움말을 적 옆 빈자리에
  // 손패의 숫자와 상태만 새로 고친다(카드가 다시 날아들지 않게)
  touch() { const p = this.run.piles; if (!p) return; [...this.hand.querySelectorAll('.card:not(.fly):not(.toss):not(.rub)')].forEach((e) => { const id = e.dataset.id, i = p.hand.indexOf(id); if (i < 0) return; const n = this.makeCard(id, i); if (n.dataset.sig === e.dataset.sig) return; n.style.animation = 'none'; if (document.activeElement === e) { e.replaceWith(n); n.focus({ preventScroll: true }); } else e.replaceWith(n); }); this.glow(); }
  glow() { const p = this.run.piles, any = p && p.hand.some((id) => this.run.deck[id].cost <= p.mana); this.acts.classList.toggle('go-on', !!p && !any && !this.busy); }
  refresh() { this.D = this.copy(); this.draw(); this.touch(); }
  peek(t, ids, note) { cardGrid(this.app, t, ids.map((i) => this.run.deck[i]), { note }); }
  about() { const F = FOES[this.d.foe.id]; sheet(F.ko, h('div', {}, h('p', {}, F.trait + '.'), h('p', {}, F.tip), h('p', {}, `약점 ${EL_KO[this.d.foe.weak]} 속성은 피해가 1.5배${this.d.foe.resist ? `, 버팀 ${EL_KO[this.d.foe.resist]} 속성은 절반` : ''}.`)), { cls: 'small' }); }

  // ── 내 차례 ──
  play(id) {
    if (this.busy || this.gone) return; const { run, app } = this, c = run.deck[id]; if (!run.piles || !run.piles.hand.includes(id)) return;
    if (c.cost > run.piles.mana) { this.fx('tick'); toast(`마나가 ${c.cost} 있어야 한다`); return; }
    app.untip(); this.spend(id);
  }
  spend(id) { const ev = this.commit(() => R.play(this.run, id)); if (!ev) return; this.lift(id); this.castLater(ev); }
  lift(id) { const e = this.hand.querySelector(`[data-id="${id}"]`); if (e) { e.classList.add('fly'); setTimeout(() => e.remove(), 340); } this.fx('paper'); this.keepMana(); }
  // 계산하고 바로 저장한다. 싸움이 끝났으면 그 뒤처리까지 끝내 둔다(중간에 창이 닫혀도 이어지게)
  commit(fn) { const { run, app } = this, ev = fn(); if (!ev) return null; this.after = B.forecast(this.d); if (this.d.over) { this.busy = true; R.settle(run); } app.save(); return ev; }
  keepMana() { if (this.run.piles) { const keep = this.D; this.draw(); this.D = keep; this.touch(); } else this.draw(); }
  // 쓰기는 차례대로, 날아가는 것은 겹쳐서: 잇달아 쳐도 답답하지 않게
  castLater(ev, o = {}) { this.jobs += 1; this.pend += 1; const view = this.after, end = this.d.over; this.queue = this.queue.then(() => this.castShow(ev, o, view)).catch((e) => console.error(e)).then(() => { this.jobs -= 1; }); if (end) this.queue.then(() => this.hits).then(() => this.wrap(end)); return this.queue; }
  async castShow(ev, o, view) {
    if (this.gone) return; const st = this.app.stage, c = ev.find((e) => e.t === 'cast'); if (!c) { await this.show(ev); this.pend -= 1; return; } const p = c.power, out = p.out, atFoe = out.dmg || out.burn || out.slow || out.hush, text = p.basic ? p.name : p.text; await fontFor(text); const to = atFoe ? this.foeAt() : o.pal ? this.palAt() : this.meAt(), worth = clamp((out.dmg + out.block + out.heal * 2 + out.burn * 2 + (out.slow ? 4 : 0) + (out.hush ? 8 : 0)) / 15, 0.35, 1.5);
    const go = { el: p.el, to, power: worth, self: !atFoe, max: (p.basic ? 190 : 88) * (o.pal ? 0.72 : 1), speed: p.basic ? 0.05 : 0.016, halo: p.basic ? 0.42 : 0.62 }; let fly; const land = new Promise((ok) => { const launched = new Promise((l) => { fly = l; }); this.fx('write', { n: p.basic ? 3 : chars(text).length, gap: go.speed }); const all = o.script ? this.launchOld(o.script, go, fly) : st.cast(text, this.spot(p.basic, o), { ...go, onLaunch: () => { this.fx('cast', { el: p.el }); fly(); } }); all.then(ok, ok); launched.then(() => {}); this.flying = launched; });
    this.hits = this.hits.then(() => land).then(() => this.show(ev.filter((e) => e.t !== 'cast'), { el: p.el, p: worth, view })).catch((e) => console.error(e)).then(() => { this.pend -= 1; if (!this.pend && !this.busy && !this.gone) this.refresh(); }); await this.flying;
  }
  spot(big) { return this.box(big); }
  palAt() { return this.meAt(); }
  launchOld(w, go, fly) { const st = this.app.stage; this.fx('cast', { el: go.el }); return new Promise((ok) => { let d = false; const fin = () => { if (!d) { d = true; ok(); } }; st.launch(w, { ...go, hit: fin }); setTimeout(fin, 3200); fly(); }); }
  num(x, y, text, cls = '', small = '') { const e = h('div.num-pop', { class: cls, style: { '--x': x + (Math.random() - 0.5) * 26 + 'px', '--y': y + (Math.random() - 0.5) * 16 + 'px' } }, text, small ? h('small', {}, small) : null); this.app.pops.append(e); setTimeout(() => e.remove(), 1250); }

  // ── 사건 하나하나의 연출 ──
  async show(ev, { el = 'ink', p = 0.8, view = null } = {}) {
    const { app } = this, st = app.stage, D = this.D, f = D.foe, me = this.run.me; let kind = null; const at = this.foeAt();
    for (let i = 0; i < ev.length; i++) {
      if (this.gone) return; const e = ev[i], mine = e.side === undefined || e.side === me; if (!mine) { this.pal(e); continue; }
      switch (e.t) {
        case 'hush': f.hush = 1; this.fx('hush'); st.fx.toHush = 0.75; st.after(0.7, () => { st.fx.toHush = 0; }); this.num(at[0], at[1] - 40, '침묵', 'low'); this.draw(); await this.beat(160); break;
        case 'slow': f.slow += e.n; this.fx('slow'); this.num(at[0] - 70, at[1] + 20, '둔화', 'low'); this.draw(); await this.beat(90); break;
        case 'strike': kind = e.kind; break;
        case 'foeHurt': { const k = clamp(e.n / 16, 0.3, 1.5); if (e.n) { st.foeHurt(k, at[0], at[1]); st.shake(3 + 9 * k); this.fx('hit', { el, p: 0.5 + k * 0.6, weak: kind === 'weak' }); this.num(at[0], at[1] - 26, String(e.n), kind === 'weak' ? 'big' : kind === 'resist' ? 'low' : '', kind === 'weak' ? '약점!' : kind === 'resist' ? '버틴다' : ''); } if (e.stop) { this.num(at[0] + 90, at[1] + 10, `막음 ${e.stop}`, 'low'); this.fx('clack'); } f.block = Math.max(0, f.block - (e.stop || 0)); f.hp = e.hp; if (!f.block) st.fs.toGuard = 0; this.draw(); if (e.hp > 0 && this.d.foe.second && !this.half && FOES[f.id].boss) { this.half = true; app.say(f.id, FOES[f.id].ko, this.lineFor('half')); } await this.beat(e.n ? 260 : 120); kind = null; break; }
        case 'shift': f.weak = e.el; this.draw(); this.weak.firstChild.classList.add('pop'); await this.beat(80); break;
        case 'burn': f.burn = e.n; this.fx('burn'); this.draw(); await this.beat(110); break;
        case 'block': { D.me.block += e.n; const m = this.meAt(); st.aura('block', m[0], m[1]); this.fx('block'); this.num(m[0], m[1] - 20, `방어 ${e.n}`, 'low'); this.draw(); await this.beat(130); break; }
        case 'heal': if (e.n) { D.me.hp += e.n; const m = this.meAt(); st.aura('heal', m[0], m[1]); this.fx('heal'); this.num(m[0], m[1] - 54, `+${e.n}`, 'good'); this.draw(); } await this.beat(130); break;
        // 적의 차례
        case 'act': f.block = 0; this.draw(); this.intent.classList.add('pop'); this.fx('swing', { foe: f.id }); st.fs.toGuard = 0; st.foeAct(e.sp, e.hits, calm() ? 0.5 : 1.05); await this.beat(e.hits || e.sp ? 430 : 200); break;
        case 'stopped': this.num(at[0], at[1] - 50, '말문이 막혔다', 'low'); this.fx('tick'); await this.beat(420); break;
        case 'guard': f.block += e.n; st.fs.toGuard = 1; this.fx(f.id === 'knight' ? 'fold' : 'clack'); this.num(at[0], at[1] - 30, `방어막 ${e.n}`, 'low'); this.draw(); await this.beat(300); break;
        case 'swell': f.more = e.n; this.fx('clack'); this.num(at[0], at[1] - 30, '횟수 +1', 'low'); this.draw(); await this.beat(340); break;
        case 'erase': { st.eraser(); this.fx('erase'); await this.beat(260); if (e.miss) toast('지우개가 헛손질했다'); else { const c = this.hand.querySelector(`[data-id="${e.card}"]`); if (c) { c.classList.add('rub'); setTimeout(() => c.remove(), 900); } toast(`‘${this.run.deck[e.card].name}’${josa(this.run.deck[e.card].name, '이/가').slice(this.run.deck[e.card].name.length)} 이 전투 동안 지워졌다`, { kind: 'bad' }); } await this.beat(560); break; }
        case 'quiet': st.fx.toHush = 0.9; this.fx('hush'); st.after(1.0, () => { st.fx.toHush = 0; }); D.me.less = 1; this.draw(); this.num(this.meAt()[0], this.meAt()[1] - 30, '1장 덜 뽑는다', 'low'); await this.beat(620); break;
        case 'copy': { if (e.none) { this.num(at[0], at[1] - 40, '…', 'low'); await this.beat(420); break; } const w = st.write(e.text || e.name, this.box(), { max: 70, speed: 0.012, ink: 0.8, halo: 0.6 }); this.fx('roar'); st.ripple(at[0], at[1], 9); await this.beat(760); w.toBleed = 0.5; w.toGone = 1; w.goneRate = 2; await this.beat(120); break; }
        case 'foeHeal': f.hp += e.n; this.num(at[0], at[1] - 40, `+${e.n}`, 'good'); this.draw(); await this.beat(260); break;
        case 'burnMe': D.me.burn = e.n; this.fx('burn'); this.draw(); await this.beat(160); break;
        case 'faint': D.me.faint = 1; this.fx('slow'); this.draw(); await this.beat(120); break;
        case 'less': D.me.less = 1; this.draw(); await this.beat(120); break;
        case 'swing': if (e.k) await this.beat(90); break;
        case 'hurt': { const m = this.meAt(), k = clamp(e.n / 14, 0, 1.4); D.me.block = Math.max(0, D.me.block - (e.stop || 0)); D.me.hp = e.hp; if (e.n) { st.hurt(k); this.fx('hurt', { p: k }); this.num(m[0], m[1] - 22, `-${e.n}`, 'mine', e.why === 'burn' ? '화상' : ''); this.meBox.animate && !calm() && this.meBox.animate([{ transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 190); } else { this.fx('block'); this.num(m[0], m[1] - 22, '막았다', 'low'); } this.draw(); await this.beat(e.why === 'hit' ? 150 : 280); break; }
        case 'down': D.me.down = true; this.draw(); await this.beat(300); break;
        case 'burnTick': this.fx('burn'); st.impact('fire', at[0], at[1], 0.35); el = 'fire'; await this.beat(140); break;
        case 'rage': f.rage = e.n; this.num(at[0], at[1] - 60, '거세진다', 'mine'); this.draw(); await this.beat(300); break;
        default:
      }
    }
    if (view && !this.gone) { D.view = view; this.showIntent(view); }
  }
  pal() {}
  beat(ms) { return wait(calm() ? ms * 0.5 : ms); }

  async endTurn() {
    if (this.busy || this.gone) return; this.busy = true; const { run, app } = this; app.untip(); app.sound.wake(); this.fx('turn'); this.draw(); this.acts.classList.remove('go-on'); await this.queue; await this.hits; if (this.gone || this.d.over) return;
    this.D = this.copy(); const ev = R.endTurn(run), over = this.d.over; if (over) R.settle(run); else R.beginTurn(run); app.save(); await this.show(ev, { el: 'fire', p: 0.5 }); if (this.gone) return; if (over) return this.wrap(over);
    await this.newTurn();
  }
  async newTurn(D) { for (const c of this.hand.querySelectorAll('.card')) c.classList.add('toss'); await this.beat(230); if (this.gone) return; this.busy = false; this.D = D || this.copy(); this.draw(); this.dealt(); if (this.d.turn === (FOES[this.d.foe.id].boss ? RAGE.boss : RAGE.normal)) toast('이 턴이 지나면 적이 점점 거세진다', { kind: 'bad' }); }

  // ── 즉흥 영창 ──
  improv() { if (this.busy || this.gone || !this.run.piles.improv || this.ibox) return; this.openBox({ label: '외친다', onsend: (t) => this.chant(t) }); }
  openBox({ label, onsend, lead = null, more = null, onclose = null }) {
    const { app, run } = this; app.untip(); app.sound.wake(); this.fx('paper'); const close = () => { if (this.ibox) { this.closeBox(); if (onclose) onclose(); this.imp.focus({ preventScroll: true }); } }, send = (f) => (t) => { this.closeBox(); f(t); };
    const L = lineBox(app, run, { id: 'improv-line', hint: this.hint(), label, onsend: send(onsend) }), side = more ? btn('ink.pale', more.label, () => { if (!L.go.disabled) send(more.onsend)(L.text()); }) : null; this.ibox = h('div.improv-box', {}, lead, L.page, L.tools, h('div.go', {}, btn('line', '그만둔다', close), side, L.go)); this.ibox.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); }); this.sec.append(this.ibox); app.sound.setFocus(true); setTimeout(() => L.area.focus({ preventScroll: true }), 60);
  }
  closeBox() { if (!this.ibox) return; this.ibox.remove(); this.ibox = null; this.app.sound.setFocus(false); }
  hint() { const w = this.d.foe.weak; return { fire: '불씨 하나가 책장을 넘긴다', water: '빗물이 이름을 씻어 낸다', wind: '창문을 여니 글자들이 날아간다', earth: '산이 천천히 귀를 막는다', light: '새벽빛이 지워진 자리를 비춘다', sound: '누군가 내 이름을 크게 부른다' }[w]; }
  async chant(text) {
    this.busy = true; this.draw(); await this.queue; await this.hits; if (this.gone || this.d.over) return; const { app, run } = this, st = app.stage; await fontFor(text); const w = st.write(text, this.box(true), { max: Math.min(120, st.w * 0.15), speed: 0.045, veil: 0.85, halo: 0.72 }); this.fx('write', { n: w.n, gap: 0.045 }); await wait(w.time * 1000);
    const raw = await soakRead(app, (signal) => app.oracle.read(run, text, 'improv', { signal }), w, this.sec); if (this.gone) return; const card = R.forge(run, raw, text, 'improv'); card.why = raw.why; const why = from(card); delete card.why; R.keep(run, card, 'improv'); await this.fire(card, w, why);
  }
  async fire(card, w, why) { // 카드가 된 문장을 바로 쏜다
    const now = this.cardNow(card), note = h('div.intent.now', {}, h('span', {}, card.name), seal(card.el), h('span.sp', {}, describe(now.now)), h('span.sp', {}, `창의성 ${card.spark}`), card.src === 'dict' ? h('span.sp', { style: { 'flex-basis': '100%' } }, why) : null); const box = h('div.waitbox', { role: 'status', style: { top: this.arena.getBoundingClientRect().bottom - 74 + 'px', bottom: 'auto' } }, note); this.sec.append(box); this.fx('stamp'); this.app.stage.bloom(card.el, w.cx, w.cy, 90, 1); await this.beat(900); setTimeout(() => box.remove(), 700); await this.shoot(card, w);
  }
  async shoot(card, w) { const ev = this.commit(() => R.improvise(this.run, card)); if (!ev) { this.blot(w); return; } this.busy = !!this.d.over; this.keepMana(); await this.castLater(ev, { script: w }); }
  blot(w) { if (w) { w.soak = false; w.toBleed = 0.5; w.toGone = 1; w.goneRate = 2.4; } } // 쏘지 못한 글씨는 스며 사라진다

  // ── 끝 ──
  async wrap(over) {
    if (this.wrapped || this.gone) return; this.wrapped = true; this.busy = true; this.closeBox(); const { app } = this, st = app.stage, F = FOES[this.d.foe.id]; removeEventListener('keydown', this.keys); this.sec.classList.add('wait'); this.hand.querySelectorAll('.card').forEach((c) => c.classList.add('toss'));
    if (over === 'won') { st.foeDie(); this.fx('die', { boss: F.boss }); st.fx.peril = 0; if (F.boss) { st.shake(16); await Promise.all([this.beat(1700), app.say(this.d.foe.id, F.ko, this.lineFor('end'), { hold: true })]); } else { await this.beat(950); this.fx('win'); await this.beat(800); } }
    else { st.fx.toDim = 0.6; this.fx('lose'); app.sound.quiet(); this.sec.append(h('div.banner', {}, '말이 끊겼다')); await this.beat(1700); }
    this.live = false; app.relayout = null; this.finish(over);
  }
}
export { hasBanned, FX_KO };
