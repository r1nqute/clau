// 뜻(속성·효과·비용·창의성)을 받아 예산 안에서 수치를 계산한다.
// 어떤 문장이 들어와도 예산을 넘지 않고, 쓸 수 없는 카드도 나오지 않는다.
import { RULES, BASICS, EL, FX, FX_KO, MOTIFS } from './data.js';
import { clamp } from './util.js';

export const EMPTY = { dmg: 0, block: 0, heal: 0, burn: 0, slow: 0, hush: 0 };
export const budgetOf = (cost, spark, bonus = 0) => cost * RULES.costPoint + spark * RULES.sparkPoint + bonus;

// 효과 목록(중요한 순서)과 예산 → 실제 수치
export function allot(fx, budget) {
  const out = { ...EMPTY };
  let left = budget;
  let notes = [];
  const want = fx.filter((f, i) => FX.includes(f) && fx.indexOf(f) === i).slice(0, 3);
  // 값이 정해진 효과부터 산다
  for (const f of want) {
    if (f !== 'hush') continue;
    if (left >= RULES.price.hush) { out.hush = 1; left -= RULES.price.hush; }
    else if (!want.includes('slow') && left >= RULES.price.slow) { out.slow = 1; left -= RULES.price.slow; notes.push('hush>slow'); }
  }
  if (want.includes('slow') && left >= RULES.price.slow) { out.slow += 1; left -= RULES.price.slow; }
  // 남은 예산을 나눈다. 앞에 온 효과가 더 큰 몫을 받는다
  let share = want.filter((f) => f !== 'hush' && f !== 'slow');
  if (!share.length) share = left > 0 ? ['block'] : [];
  const ratio = RULES.sideSplit[Math.max(0, share.length - 1)];
  let used = 0, spare = 0;
  share.forEach((f, i) => {
    let pts = i === share.length - 1 ? left - used : Math.round(left * ratio[i]);
    used += pts;
    pts += spare; spare = 0;
    const n = Math.floor(pts / RULES.price[f]);
    out[f] += n;
    spare = pts - n * RULES.price[f];
  });
  if (spare > 0) { // 나누고 남은 1점
    const f = share.find((x) => RULES.price[x] <= spare) || (share.length ? null : 'block');
    if (f) out[f] += Math.floor(spare / RULES.price[f]);
    else out.block += spare;
  }
  return { out, notes };
}

// 누가 해석했든(Claude, 사전, 저장된 기록) 이 문을 지나야 카드가 된다
export function makeCard(raw, base = {}) {
  const el = EL.includes(raw.el) ? raw.el : 'light';
  let fx = Array.isArray(raw.fx) ? raw.fx.filter((f) => FX.includes(f)) : [];
  fx = fx.filter((f, i) => fx.indexOf(f) === i).slice(0, 3);
  if (!fx.length) fx = ['dmg'];
  const cost = clamp(Math.round(Number(raw.cost)) || 1, 1, 3);
  const spark = clamp(Math.round(Number(raw.spark)) || 0, 0, 3);
  const bonus = clamp(Math.round(Number(raw.bonus)) || 0, -6, 24);
  const card = {
    id: base.id || '', text: base.text || '', basic: !!base.basic,
    name: String(raw.name || '').slice(0, 12) || '이름 없는 주문',
    note: String(raw.note || '').slice(0, 44),
    el, fx, cost, spark, bonus,
    words: Array.isArray(raw.words) ? raw.words.map(String).slice(0, 6) : [],
    motif: typeof raw.motif === 'string' && Object.hasOwn(MOTIFS, raw.motif) ? raw.motif : null,
    src: base.src || 'dict',
    lost: base.lost || 0, // 되풀이한 말 때문에 깎인 창의성
    plus: base.plus || 0, // 오늘의 글감으로 오른 창의성
  };
  return refresh(card);
}
export function refresh(card) {
  card.budget = Math.max(RULES.costPoint - 2, budgetOf(card.cost, card.spark, card.bonus));
  card.out = allot(card.fx, card.budget).out;
  return card;
}
export const basicDeck = () => BASICS.map((b, i) => {
  const c = makeCard({ el: b.el, fx: b.fx, cost: 1, spark: 0, name: b.name }, { id: 'b' + i, basic: true, src: 'basic' });
  return c;
});
// '피해 12, 둔화' 꼴로 적기
export function describe(out) {
  const p = [];
  for (const f of FX) if (out[f]) p.push(f === 'hush' || (f === 'slow' && out[f] === 1) ? FX_KO[f] : `${FX_KO[f]} ${out[f]}`);
  return p.join(', ') || '아무 일 없음';
}
// 금지된 낱말이 들었는가
export const hasBanned = (card, banned) => (banned && banned.length ? banned.find((w) => holds(card, w)) || null : null);
export function holds(card, w) {
  if (card.words.includes(w)) return true;
  return w.length >= 2 && card.text.includes(w);
}
// 위력 절반 (수치만. 둔화와 침묵은 그대로)
export function halve(out) {
  const o = { ...out };
  for (const f of ['dmg', 'block', 'heal', 'burn']) if (o[f]) o[f] = Math.max(1, Math.floor(o[f] * RULES.banned));
  return o;
}
