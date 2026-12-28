// 결과 화면: 도달 층, 가장 센 주문, Claude가 쓴 엔딩, 점수. 이겼으면 삼켜졌던 말이 도시의 간판으로 돌아온다.
import { h, btn, icon, wait, calm, hand } from './dom.js';
import { FOES, EL_KO } from '../data.js';
import { ART } from '../art.js';
import { chars, hash, josa } from '../util.js';
import * as R from '../run.js';

export function endScreen(app, run, rank) {
  return new Promise((ok) => {
    const st = app.stage, X = run.result, wide = st.w >= 760, story = h('p.ending', { 'aria-live': 'polite' }, X.ending || ''), place = h('p.place'), g = titleGeo(st, X.won);
    st.setFoe(null); st.view.mistK = 0; st.fx.peril = 0; st.fx.toHush = 0; st.setScene('title', { g, amb: X.won ? 'mote' : 'rise' }); st.fx.toDim = X.won ? (wide ? 0.42 : 0.74) : wide ? 0.72 : 0.84; app.sound.play(0, 'end'); if (X.won) app.sound.fx('win');
    const words = X.lines.map((l) => [h('dt', {}, l.ko), h('dd', {}, (l.n > 0 ? '+' : '') + l.n)]);
    const sec = h('section.end', { class: X.won ? 'won' : '' }, h('div.left', {}, h('p.fl', {}, X.won ? '10층, 침묵의 왕을 넘었다' : `${X.floor}층${X.foe ? `, ${FOES[X.foe].ko}` : ''}`), h('h2', {}, X.won ? '도시에 말이 돌아왔다' : '문장은 남았다'), story, h('div.row', {}, btn('ink', '다시 오른다', () => ok(run.mode === 'daily' ? 'daily' : run.mode === 'coop' ? 'coop' : 'new')), btn('line', '주문 도감', () => app.codex()), btn('line', '처음으로', () => ok('title')))),
      h('div.right', {}, X.best ? h('div.best', {}, h('p', {}, '가장 센 주문'), h('q', {}, X.best.text), h('p', {}, `${X.best.name}, ${EL_KO[X.best.el]}${X.best.n ? `. 한 번에 피해 ${X.best.n}` : ''}`)) : null, h('dl.score', {}, words, h('dt.t', {}, '점수'), h('dd.tot', {}, String(X.score))), h('p.place', {}, `${run.mate ? josa(run.mate, '과/와') + ' 함께 올랐다. ' : ''}새로 쓴 주문 ${run.spells.length}개를 도감에 적었다.`), place), btn('corner', icon('menu', '설정'), () => app.settings()));
    app.show(sec, 'end'); if (rank) rank.then((t) => { if (t) place.textContent = t; }); app.place = () => { const n = titleGeo(st, X.won); st.scene.g = n; if (X.won) signs(app, run, sec, n); }; if (X.won) signs(app, run, sec, g);
    if (!X.ending) tell(app, run, story);
  });
}
export const titleGeo = (st, mid) => { const W = st.w, H = st.h; return W < 760 ? { cx: W * (mid ? 0.5 : 0.66), base: H * 0.97, th: H * 0.80, cw: H * 1.05 } : { cx: W * (mid ? 0.5 : 0.71), base: H, th: H * 1.06, cw: Math.max(W * 1.08, H * 1.5) }; };
// 엔딩이 쓰이는 대로 흐른다. 오래 걸리면 준비된 글로
async function tell(app, run, el) {
  el.classList.add('dry'); el.textContent = '탑이 네 문장들을 이어 붙이고 있다'; let first = true; const show = (t) => { if (first) { first = false; el.classList.remove('dry'); } el.textContent = t; };
  const r = await app.oracle.ending(run, show); run.result.ending = r.text; app.keepRecord(run); if (r.src === 'claude') { show(r.text); return; }
  const c = chars(r.text); el.classList.remove('dry'); if (calm()) { el.textContent = r.text; return; } for (let i = 1; i <= c.length && el.isConnected; i += 2) { el.textContent = c.slice(0, i).join(''); await wait(26); } el.textContent = r.text;
}
// 간판마다 이번 판에 쓴 낱말이 돌아온다
async function signs(app, run, sec, g) {
  const st = app.stage, C = ART.city, ch = g.cw * C.h / C.w, x0 = g.cx - g.cw / 2, y0 = g.base - ch * 0.80, words = [...new Set(run.spells.flatMap((s) => R.wordsOf(s.text)))]; if (!words.length) return; await hand(words.join('')); await wait(700); if (!sec.isConnected) return;
  const layer = h('div.signs', { 'aria-hidden': 'true', style: { position: 'absolute', inset: '0', 'pointer-events': 'none', 'z-index': '-1' } }); st.calm = true;
  C.signs.forEach((s, i) => { const [x, y, w, hh, v] = s, W = w * g.cw, H = hh * ch, word = words[(hash(run.id + i) + i) % words.length], n = Math.max(1, chars(word).length), size = v ? Math.min(W * 1.1, H / n / 0.9) : Math.min(H * 1.15, W / n / 0.8), left = x0 + x * g.cw, top = y0 + y * ch; if (left < -W || left > st.w || top > st.h) return; layer.append(h('span.sign', { class: v ? 'v' : '', style: { left: left + 'px', top: top + 'px', width: W + 'px', height: H + 'px', 'font-size': size + 'px', '--w': `${0.4 + (i % 12) * 0.28}s` } }, word)); });
  sec.querySelector('.signs')?.remove(); sec.prepend(layer);
}
