// 주문 쓰기: 문장을 쓰고, 먹이 스미는 동안 해석을 기다리고, 카드가 되는 것을 본다.
import { h, btn, icon, hand, wait, put, calm } from './dom.js';
import { cardEl, drops, sparks, seal, effects } from './card.js';
import { RULES, SEEDS, EL_KO } from '../data.js';
import { wordsOf, repeated } from '../words.js';
import { chars, len, cut, josa } from '../util.js';
import { WHY } from '../oracle.js';
import * as R from '../run.js';

const EX = ['겨울 새벽, 창문의 성에가 칼날이 된다', '막차가 떠난 자리에 바람만 남았다', '할머니가 끓인 국이 나를 덮는다', '젖은 양말이 밤새 노래한다', '빈 의자가 네 이름을 부른다'];
const tidy = (t) => t.replace(/\s+/g, ' ').trim();
// 문장 칸. 첫 문장, 보상, 즉흥 영창, 합체 영창이 함께 쓴다
export function lineBox(app, run, { hint = '', onsend, label = '새긴다', extra = null, id = 'line' }) {
  const area = h('textarea', { id, rows: 2, placeholder: hint || EX[(run.made + new Date().getMinutes()) % EX.length], 'aria-label': `주문이 될 문장, ${RULES.maxLen}자까지`, autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const mirror = h('div.mirror', { 'aria-hidden': 'true' }), left = h('span', {}), warn = h('span.warn', {}), go = btn('ink', label, () => send()); let mixing = false;
  const look = () => {
    const t = area.value, n = len(tidy(t)), over = n > RULES.maxLen; mirror.textContent = (t || area.placeholder) + '\u200b'; put(left, h('span', { class: over ? 'over' : '' }, '남은 글자 ', h('b', {}, String(RULES.maxLen - n)))); go.disabled = !n || over;
    const W = wordsOf(t), rep = repeated(W, run.seen), L = []; if (rep.again.length) L.push(h('b', {}, rep.again.slice(0, 3).join(', ')), rep.lost ? ` 또 쓴 말이라 창의성이 ${rep.lost} 깎인다` : ' 전에 쓴 말이다'); else if (run.word) L.push(t.includes(run.word) ? [h('b', {}, run.word), ' 글감이 들어 창의성 +1'] : ['오늘의 글감 ', h('b', {}, run.word), '을 넣으면 창의성 +1'.replace('을', josa(run.word, '을/를').slice(run.word.length))]); put(warn, L);
  };
  const send = () => { const t = tidy(area.value); if (!t || len(t) > RULES.maxLen || go.disabled) return; app.sound.wake(); go.disabled = true; area.blur(); onsend(t); };
  area.addEventListener('compositionstart', () => { mixing = true; }); area.addEventListener('compositionend', () => { mixing = false; if (len(area.value) > RULES.maxLen + 12) area.value = cut(area.value, RULES.maxLen); look(); });
  area.addEventListener('input', () => { if (!mixing && /\n/.test(area.value)) area.value = area.value.replace(/\n+/g, ' '); app.sound.fx('key'); app.draft = area.value; look(); });
  area.addEventListener('keydown', (e) => { if (e.key === 'Enter') { if (e.isComposing || mixing || e.keyCode === 229) return; e.preventDefault(); send(); } });
  // 글감 뽑기: 막막할 때 낱말 셋
  const seeds = h('span', {}), draw = btn('line', '글감 뽑기', () => { app.sound.fx('paper'); const p = (a) => a[(Math.random() * a.length) | 0]; put(seeds, [p(SEEDS.when), p(SEEDS.what), p(SEEDS.verb)].map((w) => btn('seed', w, () => { area.value = tidy(area.value + ' ' + w); app.draft = area.value; look(); area.focus(); }))); });
  look(); return { page: h('div.page', {}, h('div.grow', {}, mirror, area), h('div.rule'), h('div.meta', {}, left, warn)), tools: h('div.tools', {}, draw, seeds, extra), go, area, look, text: () => tidy(area.value) };
}
// 먹이 스미는 동안. 8초가 지나면 사전으로 바로 읽을 수 있다
export async function soakRead(app, job, w, host) {
  const st = app.stage, ac = new AbortController(), msg = h('p', {}, '먹이 스민다'), box = h('div.waitbox', { role: 'status', style: { top: Math.min(st.h - 130, w.cy + w.lines * w.size * 0.56 + 30) + 'px', bottom: 'auto' } }, msg); let done = false; host.append(box); st.soak(w, true);
  const more = (async () => { await wait(2600); if (done) return; msg.textContent = 'Claude가 문장을 읽고 있다'; await wait(RULES.timeout - 2600); if (done) return; box.append(btn('line', '사전으로 바로 읽기', () => ac.abort())); })();
  const [raw] = await Promise.all([job(ac.signal), wait(calm() ? 200 : 900)]); done = true; box.remove(); st.soak(w, false); return raw;
}
export const from = (c) => (c.src === 'claude' ? 'Claude가 읽었다' : c.src === 'memo' ? '전에 읽은 문장이라 뜻이 같다' : `내장 사전으로 읽었다${c.why && WHY[c.why] ? `. ${WHY[c.why]}` : ''}`);
// 예산이 어떻게 나왔는지
export function sums(card) {
  const row = (dt, how, dd) => [h('dt', {}, dt), h('dd.how', {}, how), h('dd', {}, dd)];
  return h('dl.sum', {}, row('비용', drops(card.cost, false), `${card.cost} × ${RULES.costPoint}`), row('창의성', sparks(card.spark), `${card.spark} × ${RULES.sparkPoint}`), card.bond !== undefined ? row('궁합', sparks(card.bond), `${card.bond} × 4`) : null,
    card.lost ? h('dd.how', { style: { 'grid-column': '1 / -1' } }, `되풀이한 말 때문에 창의성이 ${card.lost} 깎였다`) : null, card.plus ? h('dd.how', { style: { 'grid-column': '1 / -1' } }, '오늘의 글감이 들어 창의성이 1 올랐다') : null, h('hr'), h('dt', {}, '주문의 힘'), h('dd.how', {}, effects(card.out)), h('dd.tot', {}, String(card.budget)));
}
export async function writeScreen(app, run, kind) {
  const st = app.stage, first = kind === 'first'; app.place = null; st.setFoe(null); st.view.mistK = 0; st.fx.peril = 0; st.fx.toDim = 0; st.setScene('write', { amb: 'none', from: [st.w / 2, st.h * 0.4] }); app.sound.play(Math.max(1, run.floor), 'write'); app.sound.setFocus(true);
  const sec = h('section.write'); let send; const said = new Promise((ok) => { send = ok; });
  const L = lineBox(app, run, { onsend: send }), lead = h('div.lead', {}, h('h2', {}, first ? '첫 문장을 써라' : '새 문장을 하나 얻는다'), h('p', {}, first ? '문장이 곧 주문이 된다. 장면이 또렷할수록 강하다.' : `덱에 ${Object.keys(run.deck).length}장이 있다. 새로운 말일수록 강하다.`));
  sec.append(lead, L.page, h('div', {}, L.tools, h('div.go', { style: { 'justify-content': 'center' } }, L.go))); app.show(sec, 'write'); if (app.draft && app.draftFor === run.id + run.made) { L.area.value = app.draft; L.look(); } app.draftFor = run.id + run.made; setTimeout(() => L.area.focus({ preventScroll: true }), 350);
  const text = await said; app.draft = ''; await hand(text); const r = L.page.getBoundingClientRect(); sec.classList.add('out');
  const box = h('section'); app.show(box, 'write'); const w = st.write(text, { x: Math.max(14, r.left), y: Math.max(st.h * 0.12, r.top - st.h * 0.06), w: Math.min(r.width, st.w - 28), h: Math.max(150, st.h * 0.36) }, { max: Math.min(104, st.w * 0.135), speed: 0.05 }); app.sound.fx('write', { n: w.n, gap: 0.05 }); await wait(w.time * 1000);
  const raw = await soakRead(app, (signal) => app.oracle.read(run, text, 'spell', { signal }), w, box); const card = R.forge(run, raw, text, 'spell'); card.why = raw.why;
  await showCard(app, card, w); const ok = await revealScreen(app, card, first ? '덱에 넣는다' : '덱에 넣는다'); app.sound.setFocus(false); delete card.why; R.keep(run, card, 'spell'); return ok;
}
// 글씨가 빛깔을 띠고 스러진다
export async function showCard(app, card, w) {
  const st = app.stage; app.sound.fx('stamp'); for (let i = 0; i < 4; i++) st.bloom(card.el, w.cx + (Math.random() - 0.5) * w.size * Math.min(8, w.n) * 0.7, w.cy + (Math.random() - 0.5) * w.size, 60 + w.size * 0.5, 1); await wait(calm() ? 100 : 620); w.toBleed = 0.5; w.rate = 5; w.toGone = 1; w.goneRate = 2.4; await wait(calm() ? 60 : 280);
}
export function revealScreen(app, card, label) {
  return new Promise((ok) => {
    const c = cardEl(card, { tag: 'div' }), S = sums(card), go = btn('ink', label, () => { app.sound.fx('deal', { n: 1 }); ok(card); }); let i = 0;
    for (const x of S.querySelectorAll('.drops .ic, .sparks b.on')) { x.classList.add('pop'); x.style.setProperty('--w', `${0.35 + i * 0.16}s`); const k = i; const star = x.tagName === 'B'; setTimeout(() => app.sound.fx(star ? 'spark' : 'drop', { i: k }), calm() ? 0 : 350 + i * 160); i++; }
    app.show(h('section.reveal', {}, h('div', {}, c), h('div.why', {}, h('h2', {}, card.name), card.note ? h('p.note', {}, card.note) : null, S, h('p.from', {}, from(card)), go)), 'write'); setTimeout(() => go.focus({ preventScroll: true }), 60);
  });
}
export { chars, icon, seal, EL_KO };
