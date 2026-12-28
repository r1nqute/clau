// 시작 화면과 처음 한 번 나오는 이야기.
import { h, btn, icon, hand, wait, calm } from './dom.js';
import { INTRO, FLOOR_KO } from '../data.js';
import { kindOf, dailyWord } from '../run.js';
import { today } from '../util.js';

const strip = (cls, name, small, onclick, i) => { const b = h('button.strip', { class: cls, type: 'button', on: { click: onclick }, style: { '--t': `${-i * 1.7}s` } }, name, small ? h('small', {}, small) : null); return h('div.strip-box', { style: { '--d': [0, 26, 8, 34, 14][i % 5] + 'px' } }, b); };
export function titleScreen(app) {
  return new Promise((ok) => {
    const s = app.store, nav = h('nav.strips', { 'aria-label': '처음 화면' });
    const draw = () => {
      const old = s.load(), n = s.spells().length, L = [];
      if (old) L.push(['first', '이어하기', `${old.floor}층 ${FLOOR_KO[kindOf(old.floor)]}`, () => pick('resume')]);
      L.push([old ? '' : 'first', '새 게임', '', () => pick('new')], ['', '오늘의 탑', `글감 ${dailyWord(today())}`, () => pick('daily')], ['', '둘이 오르기', '', () => pick('coop')], ['', '주문 도감', n ? `${n}개` : '', () => pick('codex')]);
      nav.replaceChildren(...L.map((x, i) => strip(...x, i)));
    };
    const pick = (v) => { app.sound.wake(); app.sound.fx('wood'); off(); ok(v); };
    const on = (what) => { if (what === 'pull') draw(); }, off = () => s.on.delete(on); s.on.add(on); draw();
    app.show(h('section.title', {}, h('h1.logo', {}, h('span.sr', {}, '언령탑')), h('p.tag', {}, '내가 쓴 문장이 마법이 된다'), nav, btn('corner', icon('menu', '설정'), () => app.settings())), 'title');
    app.sound.play(0, 'title'); if (Date.now() - (s.pulled || 0) > 20000) s.pull();
  });
}
// 이야기 다섯 줄. 누르면 다음 줄, 건너뛸 수도 있다
export async function introScreen(app) {
  const st = app.stage; await hand(INTRO.join('')); let next = () => {}, stop = false;
  const sec = h('section.tale-in', { on: { click: () => next() } }, h('p.sr', {}, INTRO.join(' ')), btn('line.skip', '건너뛰기', (e) => { e.stopPropagation(); stop = true; next(); }));
  app.place = null; app.show(sec, 'write'); st.setScene('write', { amb: 'none' }); const token = app.epoch; const key = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } if (e.key === 'Escape') { stop = true; next(); } }; addEventListener('keydown', key);
  for (const line of INTRO) { if (stop || token !== app.epoch) break; const w = st.write(line, { x: st.w * 0.08, y: st.h * 0.30, w: st.w * 0.84, h: st.h * 0.34 }, { max: Math.min(78, st.w * 0.105), speed: 0.055 }); app.sound.fx('write', { n: w.n, gap: 0.055 }); await Promise.race([wait((w.time + 1.5) * 1000), new Promise((r) => { next = r; })]); w.toGone = 1; w.goneRate = 2.2; if (!stop) await wait(calm() ? 60 : 380); }
  removeEventListener('keydown', key);
}
