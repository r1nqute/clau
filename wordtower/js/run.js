// 한 판의 진행. 층, 덱, 말버릇, 이벤트, 점수. 화면과 Claude를 모르는 순수한 계산이고, 상태는 통째로 JSON이 된다.
import { RULES, FLOORS, FOES, EVENT, SCORE, DAILY_WORDS, VERSION, FX } from './data.js';
import { Rng, hash, uid, today, clamp } from './util.js';
import { makeCard, basicDeck, refresh } from './cards.js';
import { wordsOf, repeated, habit } from './words.js';
import * as B from './battle.js';

export const dailyWord = (date) => DAILY_WORDS[hash('글감 ' + date) % DAILY_WORDS.length];
export const kindOf = (floor) => FLOORS[floor - 1];
export const TOP = FLOORS.length;

export function newRun({ mode = 'solo', date = today(), me = 'a', seed } = {}) {
  const daily = mode === 'daily';
  const s = seed !== undefined ? seed >>> 0 : daily ? hash('언령탑 ' + date) : (Math.random() * 4294967296) >>> 0;
  const r = new Rng(s), low = r.shuffle(['slime', 'knight']), high = r.shuffle(['swarm', 'monk']);
  const foes = { 1: low[0], 2: low[1], 4: r.pick(['slime', 'knight']), 5: 'echo', 6: high[0], 8: high[1], 10: 'king' };
  const deck = {}; for (const c of basicDeck()) deck[c.id] = c;
  return {
    v: VERSION, id: uid(), mode, date, word: daily ? dailyWord(date) : null, seed: s, rng: r.s, me,
    floor: 1, phase: 'first', hp: RULES.hp, max: RULES.hp, deck, foes, made: 0,
    seen: {}, spells: [], calls: { spell: 0, improv: 0, boss: 0, event: 0, ending: 0 },
    duel: null, piles: null, banned: [], event: null, talk: {}, rested: null,
    stats: { turns: 0, casts: 0, by: {}, top: null }, result: null, start: Date.now(), at: Date.now(),
  };
}
const dice = (run) => { const r = new Rng(run.rng); return { r, done: () => { run.rng = r.s; } }; };
export const side = (run) => run.duel && run.duel.sides.find((s) => s.id === run.me);
export const written = (run) => Object.values(run.deck).filter((c) => !c.basic);

// ── Claude를 부른 횟수 (기획: 한 판 최대 23) ─────────────
export const mayCall = (run, kind) => run.calls[kind] < RULES.calls[kind];
export const useCall = (run, kind) => { run.calls[kind] += 1; };
export const callTotal = (run) => Object.values(run.calls).reduce((a, b) => a + b, 0);

// ── 문장 → 카드 ────────────────────────────────────────
// 해석(raw)에 되풀이한 말과 오늘의 글감을 셈해 창의성을 정한다
export function forge(run, raw, text, kind) {
  const words = wordsOf(text);
  const rep = repeated(words, run.seen);
  const base = clamp(Math.round(Number(raw.spark)) || 0, 0, 3);
  const lost = Math.min(base, rep.lost);
  const plus = run.word && text.includes(run.word) && base - lost < 3 ? 1 : 0;
  return makeCard({ ...raw, spark: base - lost + plus, words }, { id: 's' + (run.made + 1), text, src: raw.src || 'dict', lost, plus });
}
export function keep(run, card, kind) {
  run.made += 1; card.id = 's' + run.made;
  for (const w of card.words) { const s = run.seen[w] || (run.seen[w] = { w: 0, c: 0 }); s.w += 1; }
  run.spells.push({ id: card.id, text: card.text, name: card.name, note: card.note, el: card.el, fx: card.fx, cost: card.cost, spark: card.spark, motif: card.motif, out: { ...card.out }, floor: run.floor, kind });
  if (kind !== 'improv' && kind !== 'merge') run.deck[card.id] = card; // 즉흥과 합체는 한 번 쏘고 사라진다
  return card;
}
const hear = (run, card) => { for (const w of card.words) { const s = run.seen[w] || (run.seen[w] = { w: 0, c: 0 }); s.c += 1; } };

// ── 층 ────────────────────────────────────────────────
export function enter(run) {
  const kind = kindOf(run.floor);
  if (kind === 'battle' || kind === 'boss') return startBattle(run);
  run.phase = kind; run.rested = null;
  return run;
}
// agreed: 둘이 오를 때 두 사람이 똑같이 쓰는 씨앗과 금지어
export function startBattle(run, sides, agreed) {
  const foe = run.foes[run.floor], d = dice(run), seed = d.r.int(2 ** 31);
  run.banned = foe !== 'king' ? [] : agreed ? agreed.banned : habit(run.seen, 3);
  run.duel = B.newDuel({ foe, floor: run.floor, seed: agreed ? agreed.seed : seed, sides: sides || [B.newSide(run.me, run.hp, run.max)], banned: run.banned.map((b) => b.w), coop: !!sides && sides.length > 1 });
  run.piles = B.newPiles(Object.keys(run.deck), d.r.int(2 ** 31));
  d.done(); run.phase = 'battle';
  return run;
}
export function deal(run, less = 0) { // 손패를 받는다
  B.drawHand(run.piles, less); B.markErase(run.piles, run.deck, run.duel); run.stats.turns += 1;
  return run.piles.hand;
}
export function beginTurn(run) { const less = B.startTurn(run.duel)[run.me] || 0; deal(run, less); return { less }; }
// 카드가 낸 힘을 기록한다
export function tally(run, card, ev) {
  run.stats.casts += 1;
  const hit = ev.find((e) => e.t === 'strike');
  if (card.basic) return;
  const s = run.stats.by[card.id] || (run.stats.by[card.id] = { n: 0, dmg: 0 });
  s.n += 1; if (hit) s.dmg += hit.n;
  const worth = hit ? hit.n : 0, top = run.stats.top;
  if (!top || worth > top.n) run.stats.top = { id: card.id, text: card.text, name: card.name, el: card.el, n: worth };
}
export const canPlay = (run, id) => run.phase === 'battle' && !run.duel.over && run.piles.hand.includes(id) && run.piles.mana >= run.deck[id].cost;
// 카드를 낸다: 마나와 손패를 셈하고, 카드가 낼 힘을 돌려준다
export function pay(run, id) {
  if (!canPlay(run, id)) return null;
  const card = run.deck[id];
  B.spend(run.piles, id, card.cost); if (run.piles.mark === id) run.piles.mark = 'gone';
  hear(run, card); return B.powerOf(card, run.duel);
}
export function payImprov(run, card) {
  if (!run.piles || !run.piles.improv || run.duel.over) return null;
  run.piles.improv = 0; hear(run, card); return B.powerOf(card, run.duel);
}
// 힘이 싸움에 닿는다
export function land(run, power, who = run.me) {
  const ev = B.cast(run.duel, who, power);
  if (who === run.me) tally(run, power, ev); sync(run);
  return ev;
}
export const play = (run, id) => { const p = pay(run, id); return p && land(run, p); };
export const improvise = (run, card) => { const p = payImprov(run, card); return p && land(run, p); };
// 합체 주문: 두 사람 몫의 예산에 궁합을 더한다
export function forgeBoth(run, raw, a, b) {
  const spark = clamp(Math.round(Number(raw.spark)) || 0, 0, 3), bond = clamp(Math.round(Number(raw.bond)) || 0, 0, 3), text = raw.line || a + ', ' + b, K = RULES.both;
  const card = makeCard({ ...raw, cost: 3, spark, bonus: K.base + K.spark * spark + K.bond * bond - 3 * RULES.costPoint - spark * RULES.sparkPoint, words: wordsOf(text) }, { id: 'm' + (run.made + 1), text, src: raw.src || 'dict' });
  card.both = 1; card.bond = bond; return card;
}
export function endTurn(run) {
  const ev = B.foeTurn(run.duel);
  rubOut(run, ev); sync(run);
  return ev;
}
// 수도사의 지우기: 노린 카드가 손에 남아 있으면 지워지고, 이미 썼으면 헛손질
export function rubOut(run, ev) {
  const e = ev.find((x) => x.t === 'erase');
  if (e) { const id = B.eraseMarked(run.piles); e.card = id; e.miss = !id; }
}
export function sync(run) { const s = side(run); if (s) run.hp = s.hp; }
// 싸움이 끝났다
export function settle(run) {
  sync(run);
  const won = run.duel.over === 'won';
  if (won && run.hp <= 0) run.hp = 1; // 협동에서 쓰러졌다가 동료 덕에 이긴 경우
  run.piles = null;
  if (!won) return finish(run, false);
  if (run.floor >= TOP) return finish(run, true);
  run.duel = null; run.phase = 'reward';
  return run;
}
export function climb(run) { run.floor = Math.min(TOP, run.floor + 1); run.phase = 'map'; run.event = null; return run; }

// ── 이벤트 (기획: 상황은 Claude, 수치는 코드) ──────────────
export function eventCard(run, floor) { // 이야기의 주인공이 될 주문
  const list = written(run); if (!list.length) return null;
  return list[hash(run.seed + ' 이벤트 ' + floor) % list.length].id;
}
export function choose(run, i) {
  const c = run.event.choices[i], out = { type: c.type, hp: 0, budget: 0, card: null, ok: true };
  const card = run.deck[run.event.card] || written(run)[0], d = dice(run);
  if (c.type === 'safe') out.hp = Math.min(EVENT.safe.heal, run.max - run.hp);
  else if (c.type === 'gamble') { out.ok = d.r.next() < EVENT.gamble.odds; if (out.ok) out.budget = EVENT.gamble.good.budget; else out.hp = EVENT.gamble.bad.hp; }
  else { out.hp = EVENT.offer.hp; out.budget = EVENT.offer.budget; }
  d.done();
  if (out.hp < 0) out.hp = Math.max(out.hp, 1 - run.hp); // 이벤트로는 쓰러지지 않는다
  run.hp = clamp(run.hp + out.hp, 1, run.max);
  if (out.budget && card) { out.card = card.id; out.before = { ...card.out }; card.bonus += out.budget; refresh(card); out.after = { ...card.out }; }
  run.event.picked = i; run.event.out = out;
  return out;
}

// ── 휴식 (기획: 체력 30% 또는 주문 하나 예산 +4) ───────────
export function rest(run, what, id) {
  if (what === 'heal') { const n = Math.min(Math.round(run.max * RULES.restHeal), run.max - run.hp); run.hp += n; run.rested = { what, n }; }
  else { const c = run.deck[id], before = { ...c.out }; c.bonus += RULES.restBudget; refresh(c); run.rested = { what, id, before, after: { ...c.out } }; }
  return run.rested;
}

// ── 끝 ────────────────────────────────────────────────
export function finish(run, won) {
  const cleared = won ? TOP : run.floor - 1, foe = run.duel && run.duel.foe;
  const part = !won && foe ? Math.round((1 - foe.hp / foe.max) * SCORE.floor * 0.9) : 0;
  const spark = run.spells.reduce((n, s) => n + s.spark, 0);
  const lines = [
    { ko: '오른 층', n: cleared * SCORE.floor + part },
    { ko: '왕을 넘음', n: won ? SCORE.win : 0 },
    { ko: '남은 체력', n: won ? run.hp * SCORE.hp : 0 },
    { ko: '창의성', n: spark * SCORE.spark },
    { ko: '걸린 턴', n: run.stats.turns * SCORE.turn },
  ].filter((l) => l.n);
  const best = run.stats.top || (run.spells[0] ? { text: run.spells[0].text, name: run.spells[0].name, el: run.spells[0].el, n: 0 } : null);
  run.result = { won, floor: won ? TOP : run.floor, cleared, foe: foe ? foe.id : null, spark, turns: run.stats.turns, best, lines, score: Math.max(0, lines.reduce((a, l) => a + l.n, 0)), ending: null, at: Date.now() };
  run.phase = 'end';
  return run;
}
// 도감에 남는 기록 (기획: 져도 남는다)
export const record = (run) => ({
  id: run.id, at: run.start, mode: run.mode, floor: run.result ? run.result.floor : run.floor, won: !!(run.result && run.result.won),
  spells: run.spells.map((s) => ({ t: s.text, n: s.name, m: s.motif, e: s.el, c: s.cost, s: s.spark, o: Object.fromEntries(FX.filter((f) => s.out[f]).map((f) => [f, s.out[f]])), f: s.floor, k: s.kind === 'improv' ? 1 : s.kind === 'merge' ? 2 : 0, w: s.note })),
});
// 저장된 판을 되살린다. 모양이 이상하면 버린다
export function revive(o) {
  if (!o || o.v !== VERSION || !o.deck || !o.phase || !o.calls || !FLOORS[o.floor - 1]) return null;
  if (o.phase === 'battle' && (!o.duel || !o.piles || !FOES[o.duel.foe.id])) return null;
  return o;
}
export { wordsOf, habit };
