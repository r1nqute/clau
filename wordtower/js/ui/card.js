// 주문 카드 한 장. 손패, 덱 보기, 도감, 해석 결과가 모두 이것을 쓴다.
import { h, icon } from './dom.js';
import { EL_KO, FX, FX_KO, MOTIFS } from '../data.js';
import { describe } from '../cards.js';
import { len } from '../util.js';

const LETTER = { 불: 'w_bul', 비: 'w_bi', 돌: 'w_dol', 북: 'w_buk', 벽: 'w_byeok', 품: 'w_pum', 숨: 'w_sum' };
export const picture = (c) => 'art/m/' + (c.basic ? LETTER[c.name] || 'w_bul' : Object.hasOwn(MOTIFS, c.motif || '') ? c.motif : { fire: 'flame', water: 'wave', wind: 'whirl', earth: 'stone', light: 'star', sound: 'note' }[c.el]) + '.webp';
// 글자가 많으면 작게 쓴다
export const sizeOf = (n) => (n <= 8 ? 'xl' : n <= 15 ? 'l' : n <= 25 ? 'm' : 's');
export const drops = (n, label = true) => h('span.drops', label ? { role: 'img', 'aria-label': `비용 ${n}` } : { 'aria-hidden': 'true' }, Array.from({ length: n }, () => icon('drop')));
export const sparks = (n) => h('span.sparks', { role: 'img', 'aria-label': `창의성 ${n}` }, Array.from({ length: 3 }, (_, i) => h('b', { class: i < n ? 'on' : '' })));
export const seal = (el) => h('span.seal', { class: 'el-' + el }, icon('el_' + el, EL_KO[el] + ' 속성'));
// 효과 줄. now를 주면 지금 실제로 들어갈 값(약점, 금지어까지 셈한 값)을 보여 준다
export function effects(out, now) {
  const L = [];
  for (const f of FX) { const v = out[f]; if (!v) continue; const w = now && now[f] !== undefined ? now[f] : v, bare = f === 'hush' || (f === 'slow' && v === 1); L.push(h('span.f', { class: w > v ? 'up' : w < v ? 'down' : '' }, icon('fx_' + f, FX_KO[f]), bare ? null : h('b', {}, String(w)))); }
  return h('span.fxs', {}, L);
}
export function cardEl(c, { tag = 'button', now = null, state = '', ban = null, mark = false, key = '', on = {}, attrs = {} } = {}) {
  const n = len(c.text || ''), label = `${c.name}. ${c.basic ? '' : c.text + '. '}${EL_KO[c.el]}, 비용 ${c.cost}, ${describe(now || c.out)}${ban ? '. 금지된 낱말이 들어 위력이 절반' : ''}${mark ? '. 지우개가 노리는 카드' : ''}`;
  const e = h(tag + '.card', { class: `el-${c.el} ${c.basic ? 'basic' : 'own t-' + sizeOf(n)} ${state}`, 'aria-label': tag === 'button' ? label : null, type: tag === 'button' ? 'button' : null, on, ...attrs },
    h('span.pic', {}, h('img', { src: picture(c), alt: '', draggable: 'false' })),
    c.basic ? null : h('span.say', {}, ban ? strike(c.text, ban) : c.text),
    h('span.top', {}, drops(c.cost), seal(c.el)),
    h('span.foot', {}, h('span.name', {}, c.name), effects(c.out, now)),
    c.basic ? null : sparks(c.spark), mark ? h('span.mark', {}, icon('ic_erase'), '노림') : null, key ? h('kbd', {}, key) : null);
  return e;
}
// 금지된 낱말에 먹줄을 긋는다
function strike(text, w) { const i = text.indexOf(w); return i < 0 ? h('s', {}, text) : [text.slice(0, i), h('s', {}, w), text.slice(i + w.length)]; }
