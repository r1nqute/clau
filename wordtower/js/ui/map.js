// 탑 지도: 지금 층, 다음에 있을 일, 체력. 층을 오를 때 탑이 아래로 흐른다.
import { h, btn, icon, calm } from './dom.js';
import { FLOORS, FLOOR_KO, FOES } from '../data.js';
import { ART } from '../art.js';
import { cardGrid } from './deck.js';
import { palLine } from './pal.js';
import * as R from '../run.js';

export const hpBar = (hp, max) => h('div.hpline', {}, h('div.n', {}, h('span', {}, '체력'), h('span', {}, h('b', {}, String(hp)), ` / ${max}`)), h('div.bar', { style: { '--p': (hp / max) * 100 + '%' } }, h('i')));
const TELL = { event: ['빈방', '내 주문이 얽힌 일이 기다린다. 얻을 수도, 다칠 수도 있다.'], rest: ['먹 가는 방', '체력을 채우거나, 주문 하나를 더 진하게 만든다.'] };
export function tellOf(run, floor) { const k = FLOORS[floor - 1], f = FOES[run.foes[floor]]; return f ? [f.ko, f.trait + '.'] : TELL[k]; }
// 층의 화면 자리. 좁은 화면에서는 탑을 오른쪽으로 민다
export function geo(st, floor) { const tall = st.w < 760, th = tall ? Math.max(st.w * 2.42, st.h * 0.92) : Math.min(st.h * 2.5, st.w * 1.6), F = ART.tower.floors[floor - 1], cx = tall ? st.w * 0.655 : st.w * 0.44, cy = tall ? st.h * 0.42 : st.h * 0.54; return { cx, th, top: cy - th * F.y, tw: th * ART.tower.w / ART.tower.h }; }
export function mapScreen(app, run) {
  return new Promise((ok) => {
    const st = app.stage, list = h('ol.floors', { 'aria-label': '탑의 층' }), from = Math.max(1, run.floor - (app.seenFloor === run.id + run.floor ? 0 : 1)); let g = geo(st, from), goal = geo(st, run.floor), t0 = performance.now(), live = true;
    const items = FLOORS.map((k, i) => { const n = i + 1, li = h('li', { class: n < run.floor ? 'past' : n === run.floor ? 'now' : '', 'aria-current': n === run.floor ? 'step' : null }, h('span', {}, h('b', {}, String(n)), '층 ', FLOOR_KO[k])); list.append(li); return li; });
    const place = () => { const tall = st.w < 760; items.forEach((li, i) => { const F = ART.tower.floors[i], y = g.top + g.th * F.y, edge = g.cx - g.tw * F.r * 1.42; li.style.top = y + 'px'; li.style.right = st.w - edge + (tall ? 2 : 10) + 'px'; li.style.setProperty('--l', (tall ? 16 : 46) + 'px'); li.style.opacity = y < 20 || y > st.h - (tall ? 215 : 10) ? 0 : 1; }); };
    const step = (now) => { if (!live) return; const k = Math.min(1, (now - t0) / (calm() ? 1 : 1500)), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, a = geo(st, from); goal = geo(st, run.floor); g = { ...goal, top: a.top + (goal.top - a.top) * e }; if (st.scene.id === 'map') st.scene.g = g; place(); requestAnimationFrame(step); };
    const [name, tell] = tellOf(run, run.floor), kind = FLOORS[run.floor - 1], go = btn('ink', run.floor === 10 ? '왕을 만난다' : '들어간다', () => { live = false; app.seenFloor = run.id + run.floor; app.sound.fx('door'); ok(); });
    app.place = null; st.fx.toDim = 0; st.fx.peril = 0; st.view.mistK = 0; st.setFoe(null); st.setScene('map', { g });
    app.show(h('section.map', {}, list, h('aside.side', {}, h('p.kind', {}, `${run.floor}층 ${FLOOR_KO[kind]}`), h('h2', {}, name), h('p.d', {}, tell), hpBar(run.hp, run.max), app.coop ? palLine(app) : null, h('div.acts2', {}, go, btn('line', `덱 ${Object.keys(run.deck).length}장`, () => cardGrid(app, '내 덱', Object.values(run.deck)))), run.word ? h('p.d', {}, `오늘의 글감: ${run.word}`) : null), btn('corner', icon('menu', '메뉴'), () => app.settings(true))), 'map');
    if (from !== run.floor) app.sound.fx('rise'); app.sound.play(run.floor, 'calm'); requestAnimationFrame(step); setTimeout(() => go.focus({ preventScroll: true }), 400);
  });
}
