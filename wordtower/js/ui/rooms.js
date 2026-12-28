// 싸우지 않는 방: 이벤트(3, 7층)와 휴식(9층).
import { h, btn, icon, wait, calm, put } from './dom.js';
import { cardEl, effects, picture } from './card.js';
import { cardGrid } from './deck.js';
import { hpBar } from './map.js';
import { placeOf } from './battle.js';
import { EVENT, RULES } from '../data.js';
import { eventTale } from '../lines.js';
import * as R from '../run.js';

const room = (app, bg, floor, dim) => { const st = app.stage; st.setFoe(null); st.view.mistK = 0; st.fx.peril = 0; const box = () => (bg === 'rest' && st.w < 760 ? { x: 0, y: 0, w: st.w, h: st.h * 0.66 } : { x: 0, y: 0, w: st.w, h: st.h }); st.setScene('room', { bg, amb: 'mote', px: 0.5, g: box() }); app.place = () => { st.scene.g = box(); }; st.fx.toDim = dim; app.sound.play(floor, 'calm'); };
const corner = (app) => btn('corner', icon('menu', '메뉴'), () => app.settings(true));
const change = (c, before, after) => h('div.change', {}, h('span', {}, c.name), effects(before), h('i.arrow'), effects(after));

export async function eventScreen(app, run) {
  room(app, placeOf(run.floor), run.floor, 0.80);
  if (!run.event) { // 이야기를 받는다. 미리 불러 두었으면 바로 온다
    let skip; const box = h('div.waitbox', { role: 'status' }, h('p', {}, '문 너머를 들여다본다')), quick = new Promise((ok) => { skip = ok; }); app.show(h('section', {}, box, corner(app)), 'event'); const t = setTimeout(() => box.append(btn('line', '기다리지 않고 들어간다', () => skip(null))), RULES.timeout);
    const got = await Promise.race([app.oracle.event(run, run.floor), quick]); clearTimeout(t); const card = R.eventCard(run, run.floor); run.event = got ? { ...got, picked: null } : { ...eventTale({ ...run, event: { card } }, run.floor), card, picked: null }; app.save();
  }
  const e = run.event, card = run.deck[e.card] || R.written(run)[0], G = EVENT.gamble, em = (t) => h('em', {}, t), said = h('p.scene', {}, e.scene), list = h('div.choices');
  const what = { safe: ['체력 ', em('+' + EVENT.safe.heal)], gamble: [`${Math.round(G.odds * 100)}% 확률로 ‘${card.name}’의 힘 `, em('+' + G.good.budget), `, 아니면 체력 ${G.bad.hp}`], offer: [`체력 ${EVENT.offer.hp}, ‘${card.name}’의 힘 `, em('+' + EVENT.offer.budget)] };
  const body = h('div.txt', {}, h('h2', {}, e.title), said, list); app.show(h('section.event', {}, h('div.art', {}, h('img', { src: picture(card), alt: '' })), body, corner(app)), 'event');
  const settle = (i) => { const c = e.choices[i], o = e.out, L = [h('p.said', {}, o.ok ? c.good : c.bad)]; if (o.hp) L.push(h('p.change', {}, `체력 ${o.hp > 0 ? '+' : ''}${o.hp}`)); if (o.card) L.push(change(run.deck[o.card], o.before, o.after)); if (!o.hp && !o.card) L.push(h('p.change', {}, '체력은 이미 가득하다')); return new Promise((ok) => { const go = btn('ink', '계단을 오른다', () => ok()); L.push(h('div', { style: { width: 'min(320px, 100%)' } }, hpBar(run.hp, run.max)), go); put(list, h('div.after', {}, L)); go.focus({ preventScroll: true }); }); };
  if (e.picked === null || e.picked === undefined) await new Promise((ok) => { e.choices.forEach((c, i) => list.append(btn('choice', [h('b', {}, c.label), h('small', {}, what[c.type])], async () => { for (const b of list.querySelectorAll('button')) b.disabled = true; app.sound.fx('wood'); const o = R.choose(run, i); app.save(); await wait(calm() ? 60 : 520); const st = app.stage; if (o.hp < 0) { st.hurt(0.5); app.sound.fx('hurt', { p: 0.5 }); } if (o.budget) { st.bloom(card.el, st.w * (st.w < 760 ? 0.5 : 0.28), st.h * (st.w < 760 ? 0.2 : 0.5), 130, 1.1); app.sound.fx('spark', { i: 2 }); } else if (o.hp > 0) app.sound.fx('heal'); ok(); }))); });
  await settle(e.picked); R.climb(run); app.save();
}

export async function restScreen(app, run) {
  room(app, 'rest', run.floor, 0.12); const heal = Math.min(Math.round(run.max * RULES.restHeal), run.max - run.hp), list = h('div.choices'), body = h('div.txt', {}, h('h2', {}, '먹 가는 방'), h('p.scene', {}, '벼루에 물이 고여 있다. 위층에서는 아무 소리도 나지 않는다.'), h('div', { style: { width: 'min(320px, 100%)' } }, hpBar(run.hp, run.max)), list);
  app.show(h('section.event.resting', {}, h('div.art'), body, corner(app)), 'rest');
  if (!run.rested) await new Promise((ok) => {
    list.append(btn('choice', [h('b', {}, '벼루 곁에 눕는다'), h('small', {}, heal ? ['체력 ', h('em', {}, '+' + heal)] : '체력은 이미 가득하다')], () => { R.rest(run, 'heal'); app.save(); app.sound.fx('heal'); app.stage.aura('heal', app.stage.w / 2, app.stage.h * 0.6, 1.6); ok(); }),
      btn('choice', [h('b', {}, '먹을 간다'), h('small', {}, ['주문 하나의 힘 ', h('em', {}, '+' + RULES.restBudget)])], async () => { const id = await cardGrid(app, '어느 주문을 진하게 할까', Object.values(run.deck), { pick: true, note: '고른 주문의 힘이 4 오른다.' }); if (!id) return; R.rest(run, 'ink', id); app.save(); app.sound.fx('stamp'); const c = run.deck[id]; app.stage.bloom(c.el, app.stage.w * 0.3, app.stage.h * 0.5, 150, 1.1); ok(); }));
  });
  const r = run.rested; await new Promise((ok) => { const go = btn('ink', '꼭대기로 간다', () => ok()), c = r.id && run.deck[r.id]; put(list, h('div.after', {}, r.what === 'heal' ? h('p.change', {}, `체력 +${r.n}. 숨이 고르다.`) : [change(c, r.before, r.after), cardEl(c, { tag: 'div' })], go)); go.focus({ preventScroll: true }); });
  R.climb(run); app.save();
}
