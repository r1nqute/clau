/* 각성 연대기 — 핵심: 상태, 효과 해석, 능력 획득, 저장, 소리 */
'use strict';

const STAT_N = { hp: '최대 체력', str: '힘', psy: '초능력', int: '지능', def: '방어', spd: '속도', wil: '의지' };
const STAT_K = ['str', 'psy', 'int', 'def', 'spd', 'wil'];
const EL_N = { phys: '물리', fire: '불', ice: '얼음', thunder: '번개', water: '물', wind: '바람', earth: '대지', nature: '자연', light: '빛', dark: '어둠', mind: '정신', space: '시공', cosmic: '우주', tech: '기술' };
const TYPE_N = { str: '힘 계열', psy: '초능력 계열', int: '지능 계열', mix: '복합 계열', best: '최고 능력치' };
const SAVE_KEY = 'awakened.save.v1', META_KEY = 'awakened.meta.v1';
const MAX_POWERS = 2, OP_MAX_POWERS = 2; // 몸에 담을 수 있는 능력은 둘까지
// OP 모드: 능력·능력치·진행을 마음대로 고르는 자유 모드. 규칙(S.opf)은 OP 모드가 켜져 있을 때만 적용된다
const OP_FLAGS = { god: 0, ohko: 0, en: 0, pass: 0, all: 0, realm: 0 };
function opOn(k) { return !!(S && S.op && (!k || (S.opf && S.opf[k]))); }
function maxPw() { return S && S.op ? OP_MAX_POWERS : MAX_POWERS; }

const rnd = () => Math.random();
const pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function wpick(obj) { const ents = Object.entries(obj).filter(([, w]) => w > 0); let r = rnd() * ents.reduce((a, [, w]) => a + w, 0); for (const [k, w] of ents) { r -= w; if (r <= 0) return k; } return ents[0][0]; }

/* 받침에 따라 조사를 붙인다: jo('레이', '이가') → '레이가' */
function jo(w, pair) {
  w = String(w);
  const c = w.charCodeAt(w.length - 1);
  if (c >= 0xAC00 && c <= 0xD7A3) {
    const j = (c - 0xAC00) % 28;
    if (pair === '으로') return w + (j && j !== 8 ? '으로' : '로');
    return w + (j ? pair[0] : pair[1]);
  }
  if (pair === '으로') return w + '(으)로';
  return w + pair[0] + '(' + pair[1] + ')';
}

let S = null;      // 지금 판
let META = { pw: {}, foes: {}, ends: {}, cast: {}, runs: 0, best: 0, set: { snd: 1, vib: 1, fast: 0, diff: 1, motion: 1, autoAs: 1 } };

/* ── 저장 ── */
function save() { try { if (S) localStorage.setItem(SAVE_KEY, JSON.stringify(S)); localStorage.setItem(META_KEY, JSON.stringify(META)); } catch (e) { /* 저장 불가 환경 */ } }
function loadMeta() { try { const m = JSON.parse(localStorage.getItem(META_KEY) || 'null'); if (m) META = Object.assign(META, m, { set: Object.assign(META.set, m.set || {}) }); } catch (e) { } }
function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }

/* ── 새 판 ── */
function newRun(o) {
  const C = COUNTRIES[o.nat];
  S = {
    v: 1, name: o.name, hero: o.hero, g: o.g, nat: o.nat, fam: null, born0: false,
    pw: [], st: { hp: 150, str: 6, psy: 6, int: 6, def: 6, spd: 6, wil: 6 }, cur: 150,
    gold: 30, kar: 0, fame: 0, items: { potion: 2 }, allies: [], flags: {}, path: null, aw: false, awEligible: false,
    phase: 'birth', q: [], age: 0, act: 0, realm: C.home, visited: [], map: null, entity: pick(Object.keys(COSMIC)),
    evUsed: [], retries: 3, rrN: 0, kills: 0, humanMas: 0, log: [], rel: {}, cn: null, hubN: 0
  };
  if (o.op) { S.op = 1; S.opUsed = 1; S.opf = Object.assign({}, OP_FLAGS); }
  registerRun();
  META.runs++;
  return S;
}

/* 탄생: 가문과 선천 능력 */
const FAM_POOL = {
  hero: p => ['hero', 'acad'].includes(p.w),
  dark: p => p.e === 'dark',
  'mut tech': p => p.src.some(s => ['mut', 'tech'].includes(s)),
  tech: p => p.e === 'tech' || p.src.includes('tech'),
  train: p => p.src.includes('train'),
  div: p => p.src.includes('div'),
  bond: p => p.src.includes('bond'),
  sea: p => p.w === 'sea',
  bible: p => p.w === 'bible',
  cosmic: p => ['cosmic', 'light'].includes(p.e) && p.src.some(s => ['blood', 'mut', 'inn'].includes(s)),
  dragon: p => /dragon/i.test(p.id)
};
const COUNT_W = [[0, 20], [1, 70], [2, 10]]; // 무능력 20 · 하나 70 · 둘 10

function rollBirth() {
  const fam = FAMILIES[wpick(Object.fromEntries(FAMILIES.map((f, i) => [i, f.w])))];
  let r = rnd() * 100, cnt = 0;
  for (const [c, w] of COUNT_W) { r -= w; if (r <= 0) { cnt = c; break; } }
  const got = [];
  const poolFn = fam.pool && FAM_POOL[fam.pool];
  for (let i = 0; i < cnt; i++) {
    const rar = +wpick({ 1: 50, 2: 30, 3: 14, 4: 5, 5: 1, 6: .2 });
    let cands = [];
    if (poolFn && rnd() < .5) cands = Object.values(POWERS).filter(p => poolFn(p) && !p.src.includes('stone') && !p.src.includes('fruit') && !got.includes(p.id));
    if (!cands.length) cands = Object.values(POWERS).filter(p => (p.src.includes('inn') || p.src.includes('blood')) && !got.includes(p.id));
    let pickR = rar, list = [];
    while (pickR >= 1 && !(list = cands.filter(p => p.r === pickR)).length) pickR--;
    if (!list.length) list = cands;
    got.push(pick(list).id);
  }
  return { fam: fam.id, pw: got, cnt };
}

function applyBirth(b) {
  S.fam = b.fam; S.pw = []; S.st = { hp: 150, str: 6, psy: 6, int: 6, def: 6, spd: 6, wil: 6 };
  S.gold = 30; S.kar = 0; S.fame = 0; S.items = { potion: 2 }; S.flags = {};
  S.born0 = b.pw.length === 0;
  const fam = FAMILIES.find(f => f.id === b.fam);
  applyFx(fam.fx, { quiet: 1 });
  for (const id of b.pw) addPower(id, 'inn');
  if (S.born0) { for (const k of STAT_K) S.st[k] += 2; S.st.hp += 20; }
  S.cur = S.st.hp;
}

/* ── 능력 ── */
function hasPw(id) { return S.pw.some(p => p.id === id); }
function addPower(id, how) {
  const P = POWERS[id];
  if (!P) return null;
  if (hasPw(id)) { const p = S.pw.find(p => p.id === id); return { mas: P.n, chips: (p.mas || 1) < MAS_MAX ? raiseMas(p, 1) : gainMas(p, 6) }; }
  if (S.pw.length >= maxPw()) { S.pwOffer = { id, how: how || 'inn' }; return { full: P }; } // 칸이 차면 바꿀지 고르게 한다
  S.pw.push({ id, mas: 1, xp: 0, how: how || 'inn' });
  applyFx(P.st, { quiet: 1, noBonus: 1 });
  META.pw[id] = 1;
  return { got: P };
}

// 'pw:@route>2<5?.6' · 'pw:@w:norse' · 'pw:@el:fire'
// '~el1,el2': 상황에 맞는 원소를 먼저 고른다 · '~fam': 가문의 피에 맞는 능력을 먼저 고른다 (없으면 그냥 길에서 고른다)
function famPool() { const f = FAMILIES.find(f => f.id === S.fam); return f && f.pool && FAM_POOL[f.pool] ? FAM_POOL[f.pool] : null; }
function rollPower(spec) {
  let m = spec.match(/^@([a-z]+)(?::([a-z]+))?(?:>(\d))?(?:<(\d))?(?:~([a-z,]+))?$/);
  if (!m) return null;
  const [, a, b, lo, hi, pref] = m;
  let cands = Object.values(POWERS).filter(p => !hasPw(p.id));
  if (a === 'w') cands = cands.filter(p => p.w === b && !p.src.includes('stone'));
  else if (a === 'el') cands = cands.filter(p => p.e === b);
  else cands = cands.filter(p => p.src.includes(a));
  if (lo) cands = cands.filter(p => p.r >= +lo);
  if (hi) cands = cands.filter(p => p.r < +hi);
  if (pref) {
    const fp = pref === 'fam' ? famPool() : null, els = pref.split(',');
    const fit = cands.filter(p => pref === 'fam' ? fp && fp(p) : els.includes(p.e));
    if (fit.length) cands = fit;
  }
  if (!cands.length) return null;
  const w = {}; for (const p of cands) w[p.r] = RARITY[p.r].w;
  const r = +wpick(w);
  return pick(cands.filter(p => p.r === r)).id;
}

// 힘이 깃드는 순간: 원소의 징후 + 얻은 길의 방식. 피로 깨어난 힘이 가문의 피와 맞으면 가문의 이름이 울린다
function acqLine(id, how) {
  const P = POWERS[id]; if (!P) return '';
  const sign = EL_SIGN[P.e] ? pick(EL_SIGN[P.e]) + '. ' : '';
  let h = ACQ_HOW[how] || '';
  if (how === 'blood') { const fp = famPool(), f = FAMILIES.find(f => f.id === S.fam); if (fp && fp(P) && f) h = `잠들어 있던 피가 깨어났다. 그것은 ${f.n}의 피였다.`; }
  return sign + h;
}

/* ── 효과 적용: 결과 칩 목록을 돌려준다 ── */
function applyFx(str, o = {}) {
  const chips = [];
  if (!str) return chips;
  const toks = str.trim().split(/\s+/);
  const allowFruit2 = toks.includes('fruit2');
  for (const tok of toks) {
    let m;
    if (!tok || tok === 'fruit2') continue;
    if ((m = tok.match(/^(hp|str|psy|int|def|spd|wil|all)([+-])(\d+)$/))) {
      let v = +m[3] * (m[2] === '-' ? -1 : 1);
      if (v > 0 && S.born0 && !o.noBonus && !o.quiet) v = Math.ceil(v * 1.2);
      const keys = m[1] === 'all' ? STAT_K : [m[1]];
      for (const k of keys) { S.st[k] = Math.max(k === 'hp' ? 50 : 1, S.st[k] + v); }
      if (m[1] === 'hp') S.cur = clamp(S.cur + Math.max(0, v), 1, S.st.hp); else S.cur = Math.min(S.cur, S.st.hp);
      chips.push({ t: (m[1] === 'all' ? '모든 능력치' : STAT_N[m[1]]) + ' ' + (v > 0 ? '+' : '') + v, c: v > 0 ? 'up' : 'down' });
      continue;
    }
    if ((m = tok.match(/^cur([+-])(\d+)$/))) {
      const v = Math.round(S.st.hp * +m[2] / 100) * (m[1] === '-' ? -1 : 1);
      S.cur = clamp(S.cur + v, 1, S.st.hp);
      chips.push({ t: v > 0 ? `체력 회복 ${v}` : `체력 ${v}`, c: v > 0 ? 'heal' : 'down' });
      continue;
    }
    if ((m = tok.match(/^(kar|fame|gold)([+-])(\d+)$/))) {
      const v = +m[3] * (m[2] === '-' ? -1 : 1);
      S[m[1]] = m[1] === 'gold' ? Math.max(0, S.gold + v) : S[m[1]] + v;
      const n = { kar: v > 0 ? '선행' : '악행', fame: '명성', gold: '금화' }[m[1]];
      chips.push({ t: m[1] === 'kar' ? `${n} ${Math.abs(v)}` : `${n} ${v > 0 ? '+' : ''}${v}`, c: m[1] === 'kar' ? (v > 0 ? 'good' : 'evil') : (v > 0 ? 'up' : 'down') });
      continue;
    }
    if ((m = tok.match(/^pw:([@a-zA-Z:]+[a-zA-Z0-9<>~,]*)(?:\?([\d.]+))?$/))) {
      if (m[2] && rnd() > +m[2]) { chips.push({ t: '아무 힘도 깃들지 않았다', c: 'dim' }); continue; }
      let id = m[1];
      if (id[0] === '@') {
        if (/^@fruit/.test(id) && S.pw.some(p => POWERS[p.id].src.includes('fruit') && POWERS[p.id].src.length === 1) && !allowFruit2) {
          S.cur = Math.max(1, Math.round(S.cur * .5)); chips.push({ t: '두 번째 열매를 몸이 거부했다 (체력 절반)', c: 'down' }); continue;
        }
        id = rollPower(id);
        if (!id) { applyFx('all+1', { quiet: 1 }); chips.push({ t: '모든 능력치 +1', c: 'up' }); continue; }
      }
      const rolled = m[1][0] === '@', how0 = rolled ? m[1].match(/^@(\w+)/)[1] : (POWERS[id] ? POWERS[id].src[0] : 'inn');
      const how = how0 === 'w' || how0 === 'el' ? (POWERS[id] ? POWERS[id].src[0] : 'inn') : how0;
      const r = addPower(id, how);
      // 무작위로 깃든 힘은, 그 힘이 처음 드러나는 순간을 한 줄 덧붙여 상황과 잇는다
      const acq = rolled && (r && (r.got || r.full)) ? acqLine(id, how) : '';
      if (r && r.got) { chips.push({ t: `능력 획득: ${r.got.n}`, c: 'power', r: r.got.r, id, acq }); if (S.phase !== 'birth') jr(`새 능력 ${jo(r.got.n, '을를')} 얻었다.`, 'pw'); }
      else if (r && r.mas) chips.push(...(r.chips.length ? r.chips : [{ t: `${r.mas} 숙련 경험 +6`, c: 'up' }]));
      else if (r && r.full) { chips.push({ t: `새 힘 「${r.full.n}」 · 능력 칸이 가득 찼다`, c: 'power', r: r.full.r, id, acq }); if (S.pwOffer) S.pwOffer.acq = acq; }
      continue;
    }
    if ((m = tok.match(/^it:(\w+)$/))) { const it = ITEMS[m[1]]; if (!it) continue; if (it.p) { applyFx(it.fx, { quiet: 1 }); chips.push({ t: `${it.n} 섭취: ${it.d}`, c: 'up' }); } else { S.items[m[1]] = (S.items[m[1]] || 0) + 1; chips.push({ t: `획득: ${it.n}`, c: 'item' }); } continue; }
    if ((m = tok.match(/^ally:(\w+)$/))) { if (!S.allies.includes(m[1]) && ALLIES[m[1]] && !(S.rel && S.rel[m[1]] && S.rel[m[1]].dead)) { S.allies.push(m[1]); relOf(m[1]).s = Math.max(relOf(m[1]).s, 1); applyFx(ALLIES[m[1]].pa, { quiet: 1, noBonus: 1 }); chips.push({ t: `동료 합류: ${ALLIES[m[1]].n}`, c: 'ally' }); jr(`${ALLIES[m[1]].n}, 동료가 되었다.`, 'ally'); } continue; }
    if ((m = tok.match(/^mas:(\w+)\+(\d+)$/))) {
      const p = S.pw.find(p => p.id === m[1]);
      if (p) chips.push(...((p.mas || 1) < MAS_MAX ? raiseMas(p, +m[2]) : [{ t: `${POWERS[p.id].n} 숙련은 이미 끝에 닿았다`, c: 'dim' }]));
      continue;
    }
    if ((m = tok.match(/^mas\+(\d+)$/))) {
      if (S.pw.length) { const low = S.pw.filter(p => (p.mas || 1) < MAS_MAX), p = low.length ? low.reduce((a, b) => ((a.mas || 1) <= (b.mas || 1) ? a : b)) : null; if (p) chips.push(...raiseMas(p, +m[1])); else chips.push(...applyFx('all+1', { quiet: 1 })); }
      else { S.humanMas += +m[1]; chips.push({ t: `인간의 기술 숙련 +${m[1]}`, c: 'up' }); }
      continue;
    }
    if ((m = tok.match(/^mxp\+(\d+)$/))) { // 가진 능력마다 숙련 경험
      if (S.pw.length) { for (const p of S.pw) { const up = gainMas(p, +m[1]); chips.push(...up); } chips.push({ t: `숙련 경험 +${m[1]}`, c: 'up' }); }
      else { S.humanMas += 1; chips.push({ t: '인간의 기술 숙련 +1', c: 'up' }); }
      continue;
    }
    if ((m = tok.match(/^rel:(@?\w+)=(\d)$/))) {
      const id = m[1] === '@npc' ? S.cn : m[1]; if (!id) continue;
      const r = relOf(id); if (!r.s && +m[2] > 0) chips.push({ t: `새 인연: ${whoName(id)}`, c: 'ally' });
      r.s = Math.max(r.s, +m[2]); if (CAST[id]) (META.cast = META.cast || {})[id] = 1; continue;
    }
    if ((m = tok.match(/^bond:(@?\w+)([+-])(\d+)$/))) {
      const id = m[1] === '@npc' ? S.cn : m[1]; if (!id) continue;
      const r = relOf(id), v = +m[3] * (m[2] === '-' ? -1 : 1);
      r.b += v; if (!r.s) r.s = 1; if (CAST[id]) (META.cast = META.cast || {})[id] = 1;
      chips.push({ t: `${jo(whoShort(id), '와과')} ${v > 0 ? '가까워졌다' : '멀어졌다'}`, c: v > 0 ? 'good' : 'evil' });
      continue;
    }
    if ((m = tok.match(/^dead:(\w+)$/))) { relOf(m[1]).dead = 1; S.allies = S.allies.filter(a => a !== m[1]); continue; }
    if (tok === 'ally:@npc') { if (S.cn) chips.push(...applyFx('ally:' + S.cn, o)); continue; }
    if (tok === 'npccult') { const x = S.cn && npcOf(S.cn); if (x && !x.cult) { x.cult = 1; S.allies = S.allies.filter(a => a !== x.id); chips.push({ t: `${x.n}: 혜성교에 들어갔다`, c: 'evil' }); } continue; }
    if (tok === 'npcfree') { const x = S.cn && npcOf(S.cn); if (x && x.cult) { x.cult = 0; x.freed = 1; chips.push({ t: `${x.n}: 혜성교에서 벗어났다`, c: 'good' }); } continue; }
    if (tok === 'gather') { chips.push(...gather()); continue; }
    if (tok === 'aw') { if (!S.aw) { S.aw = true; chips.push({ t: '각성! 궁극기 해방', c: 'power' }); } continue; }
    if ((m = tok.match(/^shard:([bai])$/))) { S.shards = S.shards || { b: 0, a: 0, i: 0 }; S.shards[m[1]] = (S.shards[m[1]] || 0) + 1; chips.push({ t: { b: '혜성 조각을 부쉈다', a: '혜성 조각을 흡수했다', i: '혜성 조각을 관리국에 넘겼다' }[m[1]], c: m[1] === 'b' ? 'good' : m[1] === 'a' ? 'power' : 'item' }); jr({ b: '혜성 조각을 부쉈다.', a: '혜성 조각을 몸에 받아들였다.', i: '혜성 조각을 관리국에 넘겼다.' }[m[1]], 'shard'); continue; }
    if ((m = tok.match(/^flag:(\w+)$/))) { S.flags[m[1]] = 1; continue; }
    if ((m = tok.match(/^path:(\w+)$/))) { S.path = m[1]; continue; }
    if ((m = tok.match(/^en\+(\d+)$/))) { S.flags.starten = 1; continue; }
    if ((m = tok.match(/^end:(\w+)$/))) { S.ending = m[1]; continue; }
  }
  return chips;
}

/* ── 조건 ── */
function cond(q) {
  if (!q) return true;
  return q.split(/\s+/).every(term => term.split('|').some(t => cond1(t)));
}
function cond1(t) {
  let m;
  if (t === 'pw') return S.pw.length > 0;
  if (t === '!pw') return S.pw.length === 0;
  if ((m = t.match(/^(!?)has:(\w+)$/))) return !!m[1] !== hasPw(m[2]);
  if ((m = t.match(/^(!?)src:(\w+)$/))) return !!m[1] !== S.pw.some(p => POWERS[p.id].src.includes(m[2]) && (m[2] !== 'fruit' || POWERS[p.id].src.length === 1));
  if ((m = t.match(/^el:(\w+)$/))) return S.pw.some(p => POWERS[p.id].e === m[1]);
  if ((m = t.match(/^(!?)fl:(\w+)$/))) return !!m[1] !== !!S.flags[m[2]];
  if ((m = t.match(/^fam:(\w+)$/))) return S.fam === m[1];
  if ((m = t.match(/^nat:(\w+)$/))) return S.nat === m[1];
  if ((m = t.match(/^path:(\w+)$/))) return S.path === m[1];
  if ((m = t.match(/^rnd:([\d.]+)$/))) return rnd() < +m[1];
  if ((m = t.match(/^(kar|gold|fame|pwc|rare|str|psy|int|def|spd|wil)(>=|<=|>|<)(-?\d+)$/))) {
    const v = m[1] === 'pwc' ? S.pw.length : m[1] === 'rare' ? Math.max(0, ...S.pw.map(p => POWERS[p.id].r)) : (S[m[1]] ?? S.st[m[1]]);
    const n = +m[3];
    return m[2] === '>=' ? v >= n : m[2] === '<=' ? v <= n : m[2] === '>' ? v > n : v < n;
  }
  if (t === 'born0') return S.born0;
  if ((m = t.match(/^(rel|bond):(@?\w+)(>=|<=|>|<)(-?\d+)$/))) {
    const id = m[2] === '@npc' ? S.cn : m[2]; if (!id) return false;
    const r = relOf(id), v = m[1] === 'rel' ? r.s : r.b, n = +m[4];
    return m[3] === '>=' ? v >= n : m[3] === '<=' ? v <= n : m[3] === '>' ? v > n : v < n;
  }
  if ((m = t.match(/^(!?)dead:(\w+)$/))) return !!m[1] !== !!relOf(m[2]).dead;
  if ((m = t.match(/^(!?)party:(@?\w+)$/))) { const id = m[2] === '@npc' ? S.cn : m[2]; return !!m[1] !== S.allies.includes(id); }
  if ((m = t.match(/^gath(>=|<)(\d)$/))) { const n = gatherCands().length; return m[1] === '>=' ? n >= +m[2] : n < +m[2]; }
  if ((m = t.match(/^(!?)cult:@npc$/))) { const x = S.cn && npcOf(S.cn); return !!m[1] !== !!(x && x.cult); }
  if ((m = t.match(/^act(>=|<=|>|<)(\d)$/))) { const n = +m[2]; return m[1] === '>=' ? S.act >= n : m[1] === '<=' ? S.act <= n : m[1] === '>' ? S.act > n : S.act < n; }
  return true;
}

/* 판정 확률. 화면에는 숫자 대신 말로 보여 준다 */
function oddsWord(p) { return p >= .85 ? '쉬움' : p >= .65 ? '해볼 만함' : p >= .45 ? '반반' : p >= .25 ? '어려움' : '무모함'; }
function luckWord(p) { return p >= .85 ? '거의 확실' : p >= .65 ? '좋은 예감' : p >= .45 ? '반반' : p >= .25 ? '나쁜 예감' : '기적이 필요'; }
// 'wil:@'처럼 목표가 @이면 지금 시기에 맞춘 난이도
function checkTarget(t) { return t === '@' ? (S.act ? 12 + 7 * S.act : Math.round(5 + S.age * .55)) : +t; }
function chance(chk) {
  const [k, tgt] = chk.split(':');
  const v = S.st[k] * (S.aw ? 1.15 : 1);
  return clamp(v / checkTarget(tgt) * .75, .05, .95);
}

/* 전투에서 지원하는 동료는 다섯까지: 소꿉친구, 그다음 가까운 순서 */
const PARTY_MAX = 5;
function battleParty() {
  const w = id => (id === 'friend' ? 1000 : 0) + (S.rel && S.rel[id] ? S.rel[id].b : 0);
  return S.allies.slice().sort((a, b) => w(b) - w(a)).slice(0, PARTY_MAX);
}

/* 마지막 싸움을 앞두고 인연을 맺은 이들이 모인다 */
function gatherCands() {
  const cands = [];
  for (const id of CAST_ARC.concat(['rei', 'olga'])) {
    const r = S.rel[id]; if (!r || r.dead || S.allies.includes(id) || !ALLIES[id]) continue;
    if (r.s >= 2 && r.b >= 3) cands.push([id, r.b + r.s * 2]);
  }
  for (const x of S.npcs || []) {
    const r = S.rel[x.id]; if (!r || x.cult || S.allies.includes(x.id)) continue;
    if (r.b >= 4) cands.push([x.id, r.b]);
  }
  return cands.sort((a, b) => b[1] - a[1]).slice(0, 4).map(c => c[0]);
}
function gather() {
  const chips = [];
  for (const id of gatherCands()) chips.push(...applyFx('ally:' + id));
  return chips;
}

/* 글 치환: {n} {city} … 그리고 {fr:이가}처럼 조사를 붙일 수 있다 */
function fmt(s) {
  if (!s) return '';
  const C = COUNTRIES[S.nat], E = COSMIC[S.entity];
  const known = S.flags.knowent || S.act >= 3 || S.phase === 'final';
  const x = S.cn ? npcOf(S.cn) : null;
  const val = k => {
    switch (k) {
      case 'n': return esc(S.name);
      case 'city': return C.city;
      case 'nat': return C.n;
      case 'pw': return S.pw.length ? POWERS[S.pw[0].id].n : '무능력';
      case 'fam': return (FAMILIES.find(f => f.id === S.fam) || {}).n || '';
      case 'realm': return REALMS[S.realm] ? REALMS[S.realm].n : '';
      case 'ent': return known ? E.n : '이름 없는 것';
      case 'entd': return E.d;
      case 'her': return FOES[E.herald] ? FOES[E.herald].n : '전령';
      case 'fr': return S.fr ? S.fr.n : '소꿉친구';
      case 'npc': return x ? x.n : '능력자';
      case 'npcpw': return x ? POWERS[x.pw].n : '';
      case 'npcjob': return x ? x.job : '';
      case 'npctr': return x ? NPC_TR[x.tr].n : '';
      case 'npchi': return x ? NPC_TR[x.tr].hi : '';
      case 'npcnat': return x ? COUNTRIES[x.nat].n : '';
      case 'npccity': return x ? COUNTRIES[x.nat].city : '';
      case 'age': return S.age;
      case 'boss': return REALMS[S.realm] ? FOES[REALMS[S.realm].boss].n : '지배자';
      case 'shardn': return ['첫 번째', '두 번째', '세 번째', '마지막'][clamp(S.act - 1, 0, 3)];
    }
    return null;
  };
  return s.replace(/\{(\w+)(?::([^}]+))?\}/g, (all, k, pair) => { const v = val(k); if (v === null) return ''; return pair ? jo(v, pair) : v; });
}

function mainEl() { return S.pw.length ? POWERS[S.pw[0].id].e : 'phys'; }
function mainStat() { // 가진 능력이 쓰는 능력치 가운데 지금 가장 높은 것
  if (!S.pw.length) return S.st.str >= S.st.int ? 'str' : 'int';
  const use = new Set();
  for (const p of S.pw) { const t = POWERS[p.id].t; if (t === 'mix') { use.add('str'); use.add('psy'); use.add('int'); } else use.add(t); }
  return [...use].sort((a, b) => S.st[b] - S.st[a])[0];
}

/* ── 소리: 짧은 합성음 ── */
const Snd = (() => {
  let ac = null;
  function ctx() { if (!META.set.snd) return null; try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } return ac; }
  function tone(f0, f1, dur, type = 'square', vol = .08, delay = 0) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol = .12, delay = 0) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + delay, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 1800; s.buffer = buf; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(a.destination); s.start(t);
  }
  const P = {
    ui: () => tone(660, 880, .06, 'triangle', .05),
    hit: () => { noise(.12, .14); tone(180, 60, .12, 'square', .06); },
    crit: () => { noise(.2, .2); tone(260, 50, .22, 'sawtooth', .08); },
    heal: () => { tone(520, 780, .18, 'sine', .07); tone(780, 1040, .2, 'sine', .05, .08); },
    buff: () => tone(400, 800, .16, 'triangle', .06),
    miss: () => tone(900, 400, .1, 'sine', .04),
    ult: () => { noise(.5, .2); tone(120, 40, .6, 'sawtooth', .1); tone(600, 1200, .4, 'square', .05, .15); },
    aw: () => { tone(200, 800, .5, 'sawtooth', .08); tone(400, 1600, .6, 'triangle', .07, .2); noise(.6, .12, .1); },
    win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .14, 'square', .06, i * .1)); },
    lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, f * .97, .2, 'triangle', .07, i * .16)); },
    coin: () => { tone(988, 988, .06, 'square', .05); tone(1319, 1319, .12, 'square', .05, .06); },
    power: () => { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, f, .12, 'triangle', .06, i * .07)); }
  };
  return { play: k => { try { P[k] && P[k](); } catch (e) { } }, unlock: () => ctx() };
})();
function vib(p) { if (META.set.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } }
