// 자동 대전으로 난이도 재기:  node tools/balance.mjs [판수]
// 글솜씨가 다른 가상 플레이어 셋이 끝까지 올라 본다. 사람보다 셈은 정확하고 상상력은 없다.
import { FOES, FLOORS, RULES, EVENT, EL } from '../js/data.js';
import { Rng } from '../js/util.js';
import { makeCard, basicDeck, refresh } from '../js/cards.js';
import * as B from '../js/battle.js';

const N = Number(process.argv[2]) || 400;
const LEVEL = { // 창의성 0~3이 나올 확률, 약점에 맞춰 쓸 확률
  '서툰 글': { spark: [0.45, 0.4, 0.13, 0.02], aim: 0.15 },
  '보통 글': { spark: [0.15, 0.42, 0.33, 0.1], aim: 0.4 },
  '좋은 글': { spark: [0.03, 0.22, 0.45, 0.3], aim: 0.65 },
};
const pickW = (r, w) => { let x = r.next(), i = 0; for (; i < w.length - 1; i++) { x -= w[i]; if (x < 0) break; } return i; };
let nid = 0;
function write(r, lv, foe, deck) {
  const spark = pickW(r, lv.spark), cost = 1 + pickW(r, [0.25, 0.5, 0.25]);
  const sets = [['dmg'], ['dmg'], ['dmg', 'slow'], ['block'], ['dmg', 'block'], ['block', 'slow'], ['heal'], ['heal', 'block'], ['burn'], ['dmg', 'burn'], ['hush', 'block'], ['hush', 'dmg']];
  const weak = foe && FOES[foe].weak;
  return makeCard({ el: weak && r.next() < lv.aim ? weak : r.pick(EL), fx: r.pick(sets), cost, spark, name: 'w' + nid }, { id: 'w' + nid++, text: 'x' });
}
function score(d0, d, s0, s) {
  if (d.over === 'won') return 1000 + s.hp * 2;
  const f = B.forecast(d);
  let t = f.total;
  if (f.copy && f.copy.out.dmg) t += f.copy.out.dmg;
  const loss = Math.max(0, t - s.block);
  let v = (d0.foe.hp - d.foe.hp) * 1 + (d.foe.burn - d0.foe.burn) * 3.2 - loss * 1.25 + (s.hp - s0.hp) * 1.1;
  if (s.hp - loss <= 0) v -= 400;
  if (f.stopped) v += 5;
  if (f.copy) v -= (f.copy.out.block + f.copy.out.heal) * 0.6;
  return v;
}
function bestPlay(d, p, deck) {
  let best = { v: -1e9, seq: [] };
  const go = (dd, pp, seq) => {
    const v = score(d, dd, d.sides[0], dd.sides[0]);
    if (v > best.v) best = { v, seq };
    if (dd.over) return;
    const seen = new Set();
    for (const id of pp.hand) {
      const c = deck[id];
      const key = c.name; if (seen.has(key)) continue; seen.add(key);
      if (c.cost > pp.mana) continue;
      const d2 = B.clone(dd), p2 = { ...pp, hand: pp.hand.slice(), disc: pp.disc.slice() };
      B.spend(p2, id, c.cost);
      B.cast(d2, 'a', B.powerOf(c, d2));
      go(d2, p2, [...seq, id]);
    }
  };
  go(d, p, []);
  return best;
}
export function fight(foe, floor, hp, deck, r, lv, banned = []) {
  const d = B.newDuel({ foe, floor, seed: r.int(1e9), sides: [B.newSide('a', hp)], banned });
  const p = B.newPiles(Object.keys(deck), r.int(1e9));
  const me = d.sides[0];
  while (!d.over && d.turn < 60) {
    const less = B.startTurn(d);
    B.drawHand(p, less.a); B.markErase(p, deck, d);
    const danger = B.forecast(d).total >= me.hp * 0.6 || d.turn >= 3;
    if (p.improv && danger) { p.improv = 0; B.cast(d, 'a', B.powerOf(write(r, lv, foe), d)); }
    if (d.over) break;
    for (const id of bestPlay(d, p, deck).seq) { const c = deck[id]; if (B.spend(p, id, c.cost)) B.cast(d, 'a', B.powerOf(c, d)); if (d.over) break; }
    if (d.over) break;
    const ev = B.foeTurn(d);
    if (ev.some((e) => e.t === 'erase')) B.eraseMarked(p);
  }
  return { won: d.over === 'won', hp: me.hp, turns: d.turn };
}
export function climb(r, lv, log) {
  const deck = {}; for (const c of basicDeck()) deck[c.id] = c;
  let hp = RULES.hp, turns = 0;
  const low = r.shuffle(['slime', 'knight']), high = r.shuffle(['swarm', 'monk']);
  const foes = { 1: low[0], 2: low[1], 4: r.pick(['slime', 'knight']), 5: 'echo', 6: high[0], 8: high[1], 10: 'king' };
  const add = (foe) => { const c = write(r, lv, foe); deck[c.id] = c; };
  add(foes[1]);
  for (let fl = 1; fl <= 10; fl++) {
    const kind = FLOORS[fl - 1];
    if (kind === 'battle' || kind === 'boss') {
      const before = hp;
      const cards = Object.values(deck).filter((c) => !c.basic).map((c) => c.id);
      const ban = fl === 10 ? r.shuffle(cards).slice(0, Math.ceil(cards.length * 0.45)) : [];
      for (const id of ban) deck[id].words = ['금']; // 덱의 45%가 금지어에 걸린다고 본다
      const o = fight(foes[fl], fl, hp, deck, r, lv, fl === 10 ? ['금'] : []);
      hp = o.hp; turns += o.turns;
      const g = (log[fl + ' ' + foes[fl]] ||= { n: 0, lost: 0, dead: 0, turns: 0 });
      g.n++; g.lost += before - hp; g.turns += o.turns; if (!o.won) g.dead++;
      if (!o.won) return { floor: fl, won: false, turns, hp: 0 };
      if (fl < 10) add(foes[fl + 1] || foes[fl + 2]);
    } else if (kind === 'event') {
      const c = r.pick(Object.values(deck).filter((x) => !x.basic));
      const k = r.int(3);
      if (hp < 35 || k === 0) hp = Math.min(RULES.hp, hp + EVENT.safe.heal);
      else if (k === 1) { if (r.next() < EVENT.gamble.odds) { c.bonus += EVENT.gamble.good.budget; refresh(c); } else hp += EVENT.gamble.bad.hp; } else { hp += EVENT.offer.hp; c.bonus += EVENT.offer.budget; refresh(c); }
      if (hp <= 0) hp = 1;
    } else if (kind === 'rest') {
      if (hp < 45) hp = Math.min(RULES.hp, hp + Math.round(RULES.hp * RULES.restHeal));
      else { const c = Object.values(deck).sort((a, b) => b.budget - a.budget)[0]; c.bonus += RULES.restBudget; refresh(c); }
    }
  }
  return { floor: 10, won: true, turns, hp };
}
if (process.argv[1].endsWith('balance.mjs')) {
  for (const [name, lv] of Object.entries(LEVEL)) {
    const r = new Rng(777), log = {}; let win = 0, fl = 0, turns = 0, left = 0;
    for (let i = 0; i < N; i++) { const o = climb(r, lv, log); win += o.won; fl += o.floor; turns += o.turns; left += o.hp; }
    console.log(`\n${name}: 이길 확률 ${(win / N * 100).toFixed(0)}% · 평균 ${(fl / N).toFixed(1)}층 · 한 판 ${(turns / N).toFixed(0)}턴 · 이겼을 때 남은 체력 ${(left / Math.max(1, win)).toFixed(0)}`);
    for (const k of Object.keys(log).sort((a, b) => parseInt(a) - parseInt(b))) { const g = log[k]; console.log(`  ${k.padEnd(10)} ${(g.turns / g.n).toFixed(1)}턴  잃는 체력 ${(g.lost / g.n).toFixed(1)}  패배 ${(g.dead / g.n * 100).toFixed(0)}%`); }
  }
}
