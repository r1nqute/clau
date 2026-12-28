// 카드 여러 장을 펼쳐 본다. 고르게 할 수도 있다.
import { h, sheet } from './dom.js';
import { cardEl } from './card.js';

export const sorted = (cards) => cards.slice().sort((a, b) => a.basic - b.basic || b.budget - a.budget || (a.name < b.name ? -1 : 1));
export async function cardGrid(app, title, cards, { pick = null, note = '' } = {}) {
  let s; const grid = h('div.grid', {}, sorted(cards).map((c) => cardEl(c, pick ? { on: { click: () => { app.sound.fx('paper'); s.close(c.id); } } } : { tag: 'div' })));
  app.sound.fx('paper'); s = sheet(title, [note ? h('p', {}, note) : null, cards.length ? grid : h('p.empty', {}, '비어 있다.')], { wide: true }); return s.over;
}
