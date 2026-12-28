// 전투 규칙. 화면을 전혀 모르는 순수한 계산이라 자동 대전과 협동에 그대로 쓴다.
// 모든 함수는 상태를 바꾸고, 무슨 일이 있었는지를 사건 목록으로 돌려준다. 화면은 그 목록을 차례로 연출한다.
import { RULES, FOES, EL, RAGE } from './data.js';
import { Rng, clamp } from './util.js';
import { hasBanned, halve, EMPTY } from './cards.js';

export const nextEl = (e) => EL[(EL.indexOf(e) + 1) % EL.length];

export function newSide(id, hp, max = RULES.hp) {
  return { id, hp, max, block: 0, burn: 0, faint: 0, less: 0, down: hp <= 0 };
}
// 싸움 하나. sides는 혼자면 하나, 협동이면 둘
export function newDuel({ foe, floor, seed, sides, banned = [], coop = false }) {
  const F = FOES[foe];
  const hp = Math.round(F.hp * (coop ? RULES.coop : 1));
  const rng = new Rng(seed);
  const d = {
    foe: { id: foe, hp, max: hp, block: 0, burn: 0, slow: 0, hush: 0, weak: F.weak, resist: F.resist, more: 0, rage: 0, step: -1, second: false },
    floor, turn: 0, over: null, sides, banned, last: null, intent: null, rng: 0, coop,
  };
  if (foe === 'slime') d.foe.weak = EL[rng.int(6)];
  if (!F.boss) d.foe.step = rng.int(F.moves.length) - 1; // 같은 적이라도 시작하는 행동이 다르다
  if (F.moves[(d.foe.step + 1) % F.moves.length].sp === 'guard') d.foe.step += 1; // 첫 턴부터 막지는 않는다
  d.rng = rng.s;
  aim(d);
  return d;
}
// 다음 행동 고르기
function aim(d) {
  const f = d.foe, F = FOES[f.id];
  if (F.moves2 && !f.second && f.hp <= f.max / 2) { f.second = true; f.step = -1; }
  const list = f.second ? F.moves2 : F.moves;
  f.step = (f.step + 1) % list.length;
  const m = list[f.step];
  const up = Math.round((F.grow || 0) * (d.floor - 1));
  d.intent = { ko: m.ko, dmg: m.dmg ? m.dmg + up : 0, hits: m.dmg ? (m.hits || 1) : 0, sp: m.sp || null, v: m.v || 0 };
}
// 화면에 보여 줄 다음 행동: 둔화, 화남, 침묵까지 셈한 값
export function forecast(d) {
  const f = d.foe, i = d.intent;
  const hits = i.dmg ? i.hits + (i.hits > 1 ? f.more : 0) : 0;
  const each = i.dmg ? Math.max(1, Math.round((i.dmg + f.rage) * (f.slow > 0 ? 1 - RULES.slow : 1))) : 0;
  let copy = null;
  if (i.sp === 'copy' && !f.hush && d.last) copy = { name: d.last.name, out: d.last.out };
  return { ko: i.ko, each, hits, total: each * hits, sp: i.sp, v: i.v, stopped: !!(i.sp && f.hush), copy };
}
export const banOn = (d) => d.foe.id === 'king' && !d.foe.hush && d.banned.length > 0;

// 카드가 지금 이 싸움에서 내는 힘. 금지어가 들었으면 수치가 절반
export function powerOf(card, d) {
  const bad = banOn(d) ? hasBanned(card, d.banned) : null;
  return { id: card.id, name: card.name, text: card.text, el: card.el, basic: card.basic, bad, ...(card.both ? { both: 1 } : {}), out: bad ? halve(card.out) : { ...card.out } };
}
// 약점, 저항, 둔화까지 셈한 실제 피해
export function hitValue(d, side, power) {
  if (!power.out.dmg) return { n: 0, kind: null };
  const f = d.foe;
  const kind = power.el === f.weak ? 'weak' : power.el === f.resist ? 'resist' : null;
  let n = power.out.dmg * (kind === 'weak' ? RULES.weak : kind === 'resist' ? RULES.resist : 1);
  if (side.faint > 0) n *= 1 - RULES.slow;
  return { n: Math.max(1, Math.round(n)), kind };
}
function hurtFoe(d, n, ev) {
  const f = d.foe;
  const stop = Math.min(f.block, n);
  f.block -= stop; n -= stop;
  f.hp = Math.max(0, f.hp - n);
  ev.push({ t: 'foeHurt', n, stop, hp: f.hp });
  if (f.hp <= 0) d.over = 'won';
}
function hurtSide(d, s, n, ev, why) {
  if (s.down) return;
  const stop = why === 'burn' ? 0 : Math.min(s.block, n);
  s.block -= stop; n -= stop;
  s.hp = Math.max(0, s.hp - n);
  ev.push({ t: 'hurt', side: s.id, n, stop, hp: s.hp, why });
  if (s.hp <= 0) {
    s.down = true;
    ev.push({ t: 'down', side: s.id });
    if (d.sides.every((x) => x.down)) d.over = 'lost';
  }
}
// 주문이 발동한다
export function cast(d, sideId, power) {
  const ev = [], f = d.foe;
  const s = d.sides.find((x) => x.id === sideId);
  if (d.over || !s || s.down) return ev;
  const o = power.out;
  ev.push({ t: 'cast', side: sideId, power });
  if (o.hush) { f.hush = 1; ev.push({ t: 'hush', id: f.id }); }
  if (o.slow) { f.slow += o.slow; ev.push({ t: 'slow', n: o.slow }); }
  if (o.dmg) {
    const h = hitValue(d, s, power);
    if (s.faint > 0) s.faint -= 1;
    ev.push({ t: 'strike', kind: h.kind, el: power.el, n: h.n });
    hurtFoe(d, h.n, ev);
    if (f.id === 'slime' && !d.over && !f.hush) { f.weak = nextEl(f.weak); ev.push({ t: 'shift', el: f.weak }); }
  }
  if (o.burn && !d.over) { f.burn = Math.min(RULES.burnMax, f.burn + o.burn); ev.push({ t: 'burn', n: f.burn }); }
  for (const x of power.both ? d.sides.filter((y) => !y.down) : [s]) { // 합체 주문은 둘 다 감싼다
    if (o.block) { x.block += o.block; ev.push({ t: 'block', side: x.id, n: o.block }); }
    if (o.heal) { const n = Math.min(o.heal, x.max - x.hp); x.hp += n; ev.push({ t: 'heal', side: x.id, n }); }
  }
  d.last = { name: power.name, el: power.el, out: { ...o }, text: power.text, side: sideId };
  return ev;
}
// 동료가 떠났다: 남은 사람 혼자 싸울 수 있게 적의 몸집을 되돌린다. 쓰러져 있었다면 일어난다
export function alone(d, me) {
  const f = d.foe, s = d.sides.find((x) => x.id === me); if (!d.coop) return d;
  d.coop = false; d.sides = [s]; f.max = Math.round(f.max / RULES.coop); if (d.over) return d;
  f.hp = clamp(Math.round(f.hp / RULES.coop), 1, f.max); if (s.down) { s.down = false; s.hp = Math.round(s.max / 4); }
  return d;
}
// 새 턴: 방어가 풀리고, 덜 뽑기 벌칙을 돌려준다
export function startTurn(d) {
  d.turn += 1;
  const less = {};
  for (const s of d.sides) { s.block = 0; less[s.id] = s.less; s.less = 0; }
  return less;
}
// 적의 차례
export function foeTurn(d) {
  const ev = [], f = d.foe, i = d.intent;
  if (d.over) return ev;
  f.block = 0;
  const v = forecast(d);
  ev.push({ t: 'act', ko: i.ko, sp: i.sp, dmg: v.each, hits: v.hits });
  // 특수 행동
  if (i.sp) {
    if (f.hush) ev.push({ t: 'stopped', sp: i.sp });
    else if (i.sp === 'guard') { f.block += i.v; ev.push({ t: 'guard', n: i.v }); }
    else if (i.sp === 'swell') { f.more += i.v; ev.push({ t: 'swell', n: f.more }); }
    else if (i.sp === 'erase') ev.push({ t: 'erase' }); // 누구의 어떤 카드인지는 손패를 가진 쪽이 처리한다
    else if (i.sp === 'quiet') {
      f.block += i.v; ev.push({ t: 'guard', n: i.v });
      for (const s of d.sides) s.less += 1;
      ev.push({ t: 'quiet' });
    } else if (i.sp === 'copy') {
      const L = d.last;
      if (!L) ev.push({ t: 'copy', none: true });
      else {
        const o = L.out;
        ev.push({ t: 'copy', name: L.name, text: L.text, el: L.el, out: o });
        if (o.block) { f.block += o.block; ev.push({ t: 'guard', n: o.block }); }
        if (o.heal) { const n = Math.min(o.heal, f.max - f.hp); f.hp += n; ev.push({ t: 'foeHeal', n }); }
        if (o.dmg) for (const s of d.sides) hurtSide(d, s, o.dmg, ev, 'copy');
        if (o.burn) for (const s of d.sides) if (!s.down) { s.burn = Math.min(RULES.burnMax, s.burn + o.burn); ev.push({ t: 'burnMe', side: s.id, n: s.burn }); }
        if (o.slow) for (const s of d.sides) { s.faint += 1; ev.push({ t: 'faint', side: s.id }); }
        if (o.hush) for (const s of d.sides) { s.less += 1; ev.push({ t: 'less', side: s.id }); }
      }
    }
  }
  // 공격
  if (v.hits && !d.over) {
    for (let k = 0; k < v.hits && !d.over; k++) {
      ev.push({ t: 'swing', k, of: v.hits });
      for (const s of d.sides) hurtSide(d, s, v.each, ev, 'hit');
    }
    if (f.slow > 0) f.slow -= 1;
  }
  f.hush = 0;
  // 상태 이상
  if (!d.over && f.burn > 0) { ev.push({ t: 'burnTick', n: f.burn }); const n = f.burn; f.burn -= 1; hurtFoe(d, n, ev); }
  if (!d.over) for (const s of d.sides) if (s.burn > 0 && !s.down) { const n = s.burn; s.burn -= 1; hurtSide(d, s, n, ev, 'burn'); }
  if (!d.over) {
    const limit = FOES[f.id].boss ? RAGE.boss : RAGE.normal;
    if (d.turn >= limit) { f.rage += RAGE.add; ev.push({ t: 'rage', n: f.rage }); }
    aim(d);
  }
  return ev;
}

// ── 내 손에 있는 카드 더미. 협동에서도 각자 자기 것만 가진다 ──
export function newPiles(ids, seed) {
  const rng = new Rng(seed);
  return { draw: rng.shuffle(ids), hand: [], disc: [], gone: [], mana: 0, improv: 1, mark: null, rng: rng.s };
}
export function drawHand(p, less = 0) {
  const rng = new Rng(p.rng);
  p.disc.push(...p.hand); p.hand = []; p.mark = null;
  const n = Math.max(1, RULES.hand - less);
  for (let i = 0; i < n; i++) {
    if (!p.draw.length) { if (!p.disc.length) break; p.draw = rng.shuffle(p.disc); p.disc = []; }
    p.hand.push(p.draw.pop());
  }
  p.mana = RULES.mana;
  p.rng = rng.s;
  return p.hand;
}
// 수도사가 노리는 카드: 손패에서 가장 공들인 카드
export function markErase(p, deck, d) {
  if (d.intent.sp !== 'erase') { p.mark = null; return null; }
  const rng = new Rng(p.rng);
  const best = p.hand.slice().sort((a, b) => deck[b].budget - deck[a].budget || (deck[a].basic - deck[b].basic));
  const top = best.filter((id) => deck[id].budget === deck[best[0]].budget);
  p.mark = top.length ? rng.pick(top) : null;
  p.rng = rng.s;
  return p.mark;
}
export function eraseMarked(p) {
  const id = p.mark; p.mark = null;
  if (!id || !p.hand.includes(id)) return null;
  p.hand = p.hand.filter((x) => x !== id);
  p.gone.push(id);
  return id;
}
export function spend(p, id, cost) {
  const i = p.hand.indexOf(id);
  if (i < 0 || p.mana < cost) return false;
  p.hand.splice(i, 1); p.disc.push(id); p.mana -= cost;
  return true;
}
export const clone = (x) => JSON.parse(JSON.stringify(x));
export { EMPTY, clamp };
