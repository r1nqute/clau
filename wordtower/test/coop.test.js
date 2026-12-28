// 둘이 오르기 시험: 합체 주문의 셈, 한쪽이 떠났을 때, 두 기기가 같은 싸움을 보는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES, FX } from '../js/data.js';
import { interpret } from '../js/words.js';
import { Duo, newCode, fitCode } from '../js/net.js';
import * as B from '../js/battle.js';
import * as R from '../js/run.js';

const cost = (o) => FX.reduce((n, f) => n + o[f] * RULES.price[f], 0), tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const climber = (me, texts) => { const run = R.newRun({ mode: 'coop', me, seed: 11, date: '2026-01-01' }); for (const t of texts) R.keep(run, R.forge(run, { ...interpret(t), src: 'dict' }, t, 'spell'), 'spell'); return run; };
const sides = () => [B.newSide('a', 60), B.newSide('b', 52)];

// 메모리 안의 방: 페이지를 연 모두가 한곳에 있다. presence는 합쳐지고 null은 지워진다. drop이면 전해지지 않는다.
// 모두 같은 사람이 연 다른 창(isMe)으로 두어, 이 창(sameTab)과 헷갈리지 않는지도 함께 본다
function hall() {
  const M = new Map(); let drop = false; const all = () => { if (drop) return; for (const m of M.values()) for (const cb of [...m.cbs]) cb({ peers: [...M.values()].map((x) => ({ peer: x.id, isMe: true, sameTab: x === m, by: null, presence: JSON.parse(JSON.stringify(x.pres)) })) }); };
  return { M, set drop(v) { drop = v; if (!v) all(); }, room(id) { const m = { id, pres: {}, cbs: new Set() }; M.set(id, m); return { onPeers(cb) { m.cbs.add(cb); all(); return () => m.cbs.delete(cb); }, async presence(p) { for (const k in p) if (p[k] === null) delete m.pres[k]; else m.pres[k] = JSON.parse(JSON.stringify(p[k])); assert.ok(new TextEncoder().encode(JSON.stringify(m.pres)).length <= 4096, 'presence는 4KiB까지'); all(); }, cut() { M.delete(id); all(); } }; } };
}
async function two(opt, H = hall(), ids = ['p1', 'p2']) { const o = { code: 'AB23', ...opt }, [ra, rb] = ids.map((x) => H.room(x)), a = new Duo(ra, 'a', o), b = new Duo(rb, 'b', o); await tick(5); a.begin(77); await tick(5); assert.ok(b.called() && b.started.s === 77); await tick(5); return { H, ra, rb, a, b, end() { a.leave(); b.leave(); } }; }

test('합체 주문의 예산은 24 + 창의성 4씩 + 궁합 4씩이고 넘치지 않는다', () => {
  const run = climber('a', ['달이 운다']);
  for (let s = 0; s <= 3; s++) for (let k = 0; k <= 3; k++) for (const fx of [['dmg'], ['dmg', 'block'], ['hush', 'heal'], ['burn', 'slow']]) { const c = R.forgeBoth(run, { el: 'light', fx, cost: 1, spark: s, bond: k, line: '달빛 아래 문이 열린다' }, '달빛', '문'); assert.equal(c.budget, 24 + 4 * s + 4 * k); assert.equal(c.cost, 3); assert.ok(cost(c.out) > 0 && cost(c.out) <= c.budget); }
  const odd = R.forgeBoth(run, { el: '?', fx: '?', spark: 99, bond: 1e9 }, '가', '나'); assert.equal(odd.budget, 48); assert.ok(odd.text.length > 0);
  R.keep(run, odd, 'merge'); assert.equal(run.deck[odd.id], undefined, '덱에는 들어가지 않는다'); assert.equal(run.spells.at(-1).kind, 'merge', '도감에는 남는다');
});
test('적의 체력은 둘이면 1.75배이고, 한 사람이 떠나면 비율대로 줄어 싸움이 이어진다', () => {
  const one = B.newDuel({ foe: 'king', floor: 10, seed: 3, sides: [B.newSide('a', 60)] }), d = B.newDuel({ foe: 'king', floor: 10, seed: 3, sides: sides(), coop: true }); assert.equal(d.foe.max, Math.round(one.foe.max * RULES.coop));
  d.foe.hp = Math.round(d.foe.max / 2); d.sides[0].down = true; d.sides[0].hp = 0; B.alone(d, 'a'); assert.equal(d.coop, false); assert.equal(d.sides.length, 1); assert.equal(d.foe.max, one.foe.max); assert.ok(Math.abs(d.foe.hp / d.foe.max - 0.5) < 0.02); assert.ok(d.sides[0].hp > 0 && !d.sides[0].down, '쓰러져 있었다면 일어난다');
  assert.equal(B.alone(one, 'a'), one);
});
test('같은 차례로 돌리면 두 기기의 싸움이 끝까지 같다', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const A = climber('a', ['겨울 새벽, 창문의 성에가 칼날이 된다', '막차가 떠난 자리에 불씨만 남았다']), Z = climber('b', ['시험 종료 종이 울리면 모두 펜을 놓는다', '할머니가 끓인 국이 나를 덮는다']); A.floor = Z.floor = 6; const deal = { seed: seed * 7919, banned: [] }; R.startBattle(A, sides(), deal); R.startBattle(Z, sides(), deal);
    for (let t = 0; t < 40 && !A.duel.over; t++) { R.beginTurn(A); R.beginTurn(Z); for (const [me, you, who] of [[A, Z, 'a'], [Z, A, 'b'], [A, Z, 'a']]) { const id = me.piles.hand.find((x) => R.canPlay(me, x)); if (!id || me.duel.sides.find((s) => s.id === who).down) continue; const p = R.pay(me, id); if (!p) continue; R.land(me, p, who); R.land(you, p, who); } assert.deepEqual(A.duel, Z.duel); if (A.duel.over) break; const ea = R.endTurn(A), eb = R.endTurn(Z); assert.equal(ea.length, eb.length); assert.deepEqual(A.duel, Z.duel); }
    assert.ok(A.duel.over, '싸움이 끝난다');
  }
});
test('두 사람이 동시에 움직여도 방을 연 사람이 매긴 한 차례로 간다', async () => {
  const W = await two(), A = [], Z = []; const [ba] = await Promise.all([W.a.deal(3, () => ({ sd: 5 })), W.b.deal(3)]); assert.equal(ba.sd, 5); let n = 0; W.a.listen((e) => { if (e.n !== undefined) { A.push(e.s + e.n); n += 1; } }, () => ({ n })); W.b.listen((e) => { if (e.n !== undefined) Z.push(e.s + e.n); }, () => ({}));
  for (let i = 0; i < 30; i++) { W.a.act({ n: i }); W.b.act({ n: i }); if (i % 4 === 0) await tick(2); } await tick(30); assert.equal(A.length, 60); assert.deepEqual(A, Z); assert.deepEqual(A.filter((x) => x[0] === 'b'), Array.from({ length: 30 }, (_, i) => 'b' + i)); W.end();
});
test('잠깐 끊긴 사이에 너무 많이 놓치면 싸움 상태로 맞춘다', async () => {
  const W = await two(), got = []; await Promise.all([W.a.deal(1, () => ({})), W.b.deal(1)]); W.a.listen(() => {}, () => ({ foe: 'x', hp: 12 })); W.b.listen((e) => got.push(e), () => ({})); W.a.act({ n: 0 }); await tick(5); W.H.drop = true; for (let i = 1; i < 25; i++) W.a.act({ n: i }); await tick(5); W.H.drop = false; await tick(10); const s = got.find((e) => e.t === 'sync'); assert.ok(s, '맞춤이 온다'); assert.deepEqual(s.d, { foe: 'x', hp: 12 }); W.end();
});
test('동료가 말없이 사라지면 기다렸다가, 인사하고 떠나면 바로 혼자가 된다', async () => {
  const W = await two({ away: 900 }); let solo = 0; W.a.on.add((w) => { if (w === 'solo') solo += 1; }); W.rb.cut(); await tick(300); assert.ok(W.a.alive, '바로 포기하지 않는다'); await tick(2300); assert.equal(solo, 1); assert.equal(W.a.alive, false); W.end();
  const V = await two(); V.b.leave(); await tick(60); assert.equal(V.a.alive, false); assert.equal(V.a.why, '떠남'); V.end();
});
test('한 방에 여러 쌍이 있어도 방 글자가 같은 사람끼리만 이어진다', async () => {
  const H = hall(), V = await two({ code: 'AAAA' }, H, ['p1', 'p2']), W = await two({ code: 'BBBB' }, H, ['p3', 'p4']), late = new Duo(H.room('p5'), 'b', { code: 'AAAA' }); await tick(5); assert.equal(V.a.palId, 'p2'); assert.equal(V.b.palId, 'p1'); assert.equal(W.a.palId, 'p4'); assert.equal(W.b.palId, 'p3'); assert.equal(V.a.id, 'p1', '같은 사람이 연 다른 창을 나로 여기지 않는다'); assert.equal(late.called(), 'full', '이미 떠난 방이다');
  V.b.leave(); await tick(5); assert.equal(V.a.alive, false); assert.ok(W.a.alive && W.b.alive, '다른 쌍은 그대로다'); late.leave(); V.end(); W.end();
});
test('나갔다가 다시 방을 열면 앞의 흔적이 남지 않는다', async () => {
  const W = await two(); await Promise.all([W.a.deal(2, () => ({ sd: 1 })), W.b.deal(2)]); W.a.leave(); await tick(5); assert.deepEqual(Object.keys(W.H.M.get('p1').pres).sort(), ['bye', 'c', 'go', 'r', 'w'], '떠났다는 표시만 남는다'); assert.equal(W.b.alive, false);
  const a2 = new Duo(W.ra, 'a', { code: 'CD45' }); await tick(5); assert.deepEqual(W.H.M.get('p1').pres, { w: 1, c: 'CD45', r: 'a' }); W.a.put({ so: 1 }); await tick(5); assert.equal(W.H.M.get('p1').pres.so, undefined, '앞의 것은 더 쓰지 못한다');
  const b2 = new Duo(W.rb, 'b', { code: 'CD45' }); await tick(5); a2.begin(5); await tick(5); assert.equal(b2.called().s, 5); a2.leave(); b2.leave();
});
test('방 번호는 헷갈리는 글자 없이 네 자리다', () => { for (let i = 0; i < 200; i++) assert.match(newCode(), /^[A-HJ-NP-Z2-9]{4}$/); assert.equal(fitCode(' ab-c9z '), 'ABC9'); });
