// 주문 도감과 오늘의 탑 순위.
import { h, btn, sheet, put, toast, icon, wait } from './dom.js';
import { cardEl, seal } from './card.js';
import { EL, EL_KO, FLOOR_KO, EL_HEX } from '../data.js';
import { makeCard } from '../cards.js';
import { dailyWord, kindOf } from '../run.js';
import { today, norm } from '../util.js';
import { poster } from './print.js';

// 도감 기록 → 카드. 이벤트로 자란 수치도 그대로 보인다
export const asCard = (s) => { const c = makeCard({ el: s.e, fx: Object.keys(s.o || {}), cost: s.c, spark: s.s, name: s.n, note: s.w, motif: s.m }, { id: s.t, text: s.t }); return { ...c, out: { dmg: 0, block: 0, heal: 0, burn: 0, slow: 0, hush: 0, ...(s.o || {}) } }; };
const when = (t) => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
export function codexSheet(app) {
  const all = app.store.spells(), runs = app.store.codex; let el = null, q = '', tab = 'spells', how = 'new'; const body = h('div'), grid = h('div');
  const find = h('input', { type: 'search', id: 'codex-find', placeholder: '문장에서 찾기', 'aria-label': '문장에서 찾기', on: { input: (e) => { q = norm(e.target.value); draw(); } } });
  const picks = h('div.filters', {}, find, btn('line', '최근', () => { how = how === 'new' ? 'spark' : 'new'; draw(); }, { id: 'codex-sort' }), h('div.seals', {}, EL.map((x) => btn('chipb', seal(x), () => { el = el === x ? null : x; draw(); }, { 'data-el': x, 'aria-label': EL_KO[x] + ' 속성만' }))));
  const shown = () => all.filter((s) => (!el || s.e === el) && (!q || norm(s.t).includes(q) || norm(s.n).includes(q))).sort((a, b) => (how === 'spark' ? b.s - a.s || b.at - a.at : b.at - a.at));
  const draw = () => {
    if (tab === 'runs') { put(grid, runs.length ? h('div.rows', {}, runs.map((r) => h('button.rowi', { type: 'button', on: { click: () => one(app, r) } }, h('b', {}, r.won ? '끝' : `${r.floor}층`), h('span', {}, `${when(r.at)} ${r.mode === 'daily' ? '오늘의 탑' : r.mode === 'coop' ? '둘이 오르기' : ''}`, h('small', {}, r.spells.slice(0, 3).map((s) => s.n).join(', '))), h('span', {}, `주문 ${r.spells.length}`)))) : h('p.empty', {}, '아직 끝낸 판이 없다.')); return; }
    for (const b of picks.querySelectorAll('.chipb')) b.setAttribute('aria-pressed', !el || b.dataset.el === el); picks.querySelector('#codex-sort').textContent = how === 'new' ? '최근 순' : '창의성 순'; const L = shown();
    put(grid, L.length ? h('div.grid', {}, L.slice(0, 240).map((s) => cardEl(asCard(s), { on: { click: () => detail(app, s) } }))) : h('p.empty', {}, all.length ? '찾는 문장이 없다.' : '아직 비어 있다. 탑에 올라 첫 문장을 쓰면 여기에 남는다. 져도 남는다.'));
  };
  const tabs = h('div.filters', {}, ...[['spells', `주문 ${all.length}`], ['runs', `지난 판 ${runs.length}`]].map(([k, t]) => btn('line', t, (e) => { tab = k; for (const b of tabs.children) b.setAttribute('aria-pressed', b === e.currentTarget); picks.hidden = k !== 'spells'; draw(); }, { 'aria-pressed': k === 'spells' })));
  put(body, tabs, picks, grid); draw(); app.sound.fx('paper');
  const save = btn('ink.small', '그림으로 저장', async () => { const L = shown(); if (!L.length) { toast('저장할 주문이 없다'); return; } save.disabled = true; try { await savePoster(app, L.slice(0, 12), all.length); } finally { save.disabled = false; } });
  return sheet('주문 도감', body, { wide: true, foot: all.length ? save : null }).over;
}
function detail(app, s) { sheet(s.n, h('div', {}, h('div', { style: { display: 'grid', 'justify-items': 'center', gap: '12px' } }, cardEl(asCard(s), { tag: 'div' }), h('p', {}, s.w), h('p', { style: { color: 'var(--ink2)' } }, `${when(s.at)}, ${s.f}층 ${FLOOR_KO[kindOf(s.f)] || ''}에서 씀`))), { cls: 'small' }); }
function one(app, r) { sheet(`${when(r.at)}, ${r.won ? '탑을 넘음' : r.floor + '층까지'}`, h('div', {}, r.end ? h('p', { style: { 'padding-bottom': '12px' } }, r.end) : null, h('div.grid', {}, r.spells.map((s) => cardEl(asCard(s), { tag: 'div' })))), { wide: true }); }
// 도감 한 장을 그림으로. 내려받기가 막힌 곳에서는 그림을 띄워 화면을 찍게 한다
export async function savePoster(app, list, total) {
  const t = toast('먹으로 옮겨 적는 중', { ms: 9000 }); let blob; try { blob = await poster(list.map(asCard), total); } catch (e) { t.remove(); toast('그림을 만들지 못했다', { kind: 'bad' }); return; } t.remove();
  const d = await app.use('downloads'); if (d) { for (const filename of ['언령탑 도감.png', 'wordtower.png']) { try { await d.save({ filename, data: blob }); toast('그림으로 저장했다'); return; } catch (e) { const c = String((e && e.code) || ''); if (/cancel|declin|denied|dismiss/.test(c)) return; if (!/invalid/.test(c)) break; } } }
  const url = URL.createObjectURL(blob); await sheet('도감 한 장', h('div', {}, h('p', { style: { 'padding-bottom': '10px' } }, '이곳에서는 바로 내려받을 수 없다. 그림을 길게 누르거나 화면을 찍어 간직한다.'), h('img', { src: url, alt: '내 주문 도감', style: { width: '100%' } })), { wide: true }).over; URL.revokeObjectURL(url);
}

// ── 오늘의 탑 ──
export async function rankSheet(app) {
  const date = today(), word = dailyWord(date), rows = h('div.rows', {}, h('p.empty', {}, '순위를 펼치는 중')), best = app.store.best(date); let s;
  const body = h('div', {}, h('p', {}, '오늘은 누구나 같은 적을 같은 차례로 만난다. 글감이 든 문장은 창의성이 1 오른다.'), h('div', { style: { display: 'flex', 'align-items': 'baseline', gap: '14px', padding: '10px 0 14px' } }, h('span', { style: { font: '19px var(--head)' } }, '오늘의 글감'), h('span', { style: { font: '52px/1 var(--hand)', color: 'var(--red)' } }, word), best ? h('span', { style: { 'margin-left': 'auto' } }, `내 기록 ${best.s}점`) : null), rows, h('p', { style: { 'font-size': '15px', color: 'var(--ink2)', 'padding-top': '10px' } }, '순위에는 이름, 점수, 층만 보인다. 쓴 문장은 나만 본다.'));
  app.sound.fx('paper'); s = sheet('오늘의 탑', body, { foot: [btn('ink', best ? '다시 오른다' : '오른다', () => s.close(true))] });
  app.store.ranking(date).then((r) => put(rows, r.list.length ? r.list.map((x, i) => h('div.rowi', { class: x.me ? 'mine' : '' }, h('b', {}, String(i + 1)), h('span.who', {}, x.name, h('small', {}, x.f === 10 ? '꼭대기' : `${x.f}층`)), h('span.s', {}, String(x.s)))) : h('p.empty', {}, '아직 아무도 오르지 않았다.'), r.src === 'local' ? h('p', { style: { 'font-size': '15px', color: 'var(--ink2)', 'padding-top': '8px' } }, '지금은 이 기기의 기록만 보인다.') : app.store.shut ? h('p', { style: { 'font-size': '15px', color: 'var(--ink2)', 'padding-top': '8px' } }, '내 점수는 이 기기에만 남았다. 순위에 올리려면 Contributor 권한이 있어야 한다.') : null));
  return !!(await s.over);
}
export { EL_HEX, icon, wait };
