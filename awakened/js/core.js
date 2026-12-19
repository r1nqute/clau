/* 각성 연대기 — 핵심: 상태, 효과 해석, 능력 획득, 저장, 소리 */
'use strict';

const STAT_N = { hp: '최대 체력', str: '힘', psy: '초능력', int: '지능', def: '방어', spd: '속도', wil: '의지' };
const STAT_K = ['str', 'psy', 'int', 'def', 'spd', 'wil'];
const EL_N = { phys: '물리', fire: '불', ice: '얼음', thunder: '번개', water: '물', wind: '바람', earth: '대지', nature: '자연', light: '빛', dark: '어둠', mind: '정신', space: '시공', cosmic: '우주', tech: '기술' };
const TYPE_N = { str: '힘 계열', psy: '초능력 계열', int: '지능 계열', mix: '복합 계열', best: '최고 능력치' };
const SAVE_KEY = 'awakened.save.v1', META_KEY = 'awakened.meta.v1';
const MAX_POWERS = 8;

const rnd = () => Math.random();
const pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function wpick(obj) { const ents = Object.entries(obj).filter(([, w]) => w > 0); let r = rnd() * ents.reduce((a, [, w]) => a + w, 0); for (const [k, w] of ents) { r -= w; if (r <= 0) return k; } return ents[0][0]; }

let S = null;      // 지금 판
let META = { pw: {}, foes: {}, ends: {}, runs: 0, best: 0, set: { snd: 1, vib: 1, fast: 0 } };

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
    evUsed: [], retries: 3, rr: 3, kills: 0, humanMas: 0, log: []
  };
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
const COUNT_W = [[0, 20], [1, 68], [2, 9.6], [3, 2], [4, .4]];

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
  if (hasPw(id)) { const p = S.pw.find(p => p.id === id); p.mas = Math.min(5, (p.mas || 1) + 1); return { mas: P.n }; }
  if (S.pw.length >= MAX_POWERS) { applyFx(P.st, { quiet: 1 }); return { overflow: P.n }; }
  S.pw.push({ id, mas: 1, how: how || 'inn' });
  applyFx(P.st, { quiet: 1, noBonus: 1 });
  META.pw[id] = 1;
  return { got: P };
}

// 'pw:@route>2<5?.6' · 'pw:@w:norse' · 'pw:@el:fire'
function rollPower(spec) {
  let m = spec.match(/^@([a-z]+)(?::([a-z]+))?(?:>(\d))?(?:<(\d))?$/);
  if (!m) return null;
  const [, a, b, lo, hi] = m;
  let cands = Object.values(POWERS).filter(p => !hasPw(p.id));
  if (a === 'w') cands = cands.filter(p => p.w === b && !p.src.includes('stone'));
  else if (a === 'el') cands = cands.filter(p => p.e === b);
  else cands = cands.filter(p => p.src.includes(a));
  if (lo) cands = cands.filter(p => p.r >= +lo);
  if (hi) cands = cands.filter(p => p.r < +hi);
  if (!cands.length) return null;
  const w = {}; for (const p of cands) w[p.r] = RARITY[p.r].w;
  const r = +wpick(w);
  return pick(cands.filter(p => p.r === r)).id;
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
    if ((m = tok.match(/^pw:([@a-zA-Z:]+[a-zA-Z0-9<>]*)(?:\?([\d.]+))?$/))) {
      if (m[2] && rnd() > +m[2]) { chips.push({ t: '아무 힘도 깃들지 않았다', c: 'dim' }); continue; }
      let id = m[1];
      if (id[0] === '@') {
        if (/^@fruit/.test(id) && S.pw.some(p => POWERS[p.id].src.includes('fruit') && POWERS[p.id].src.length === 1) && !allowFruit2) {
          S.cur = Math.max(1, Math.round(S.cur * .5)); chips.push({ t: '두 번째 열매를 몸이 거부했다 (체력 절반)', c: 'down' }); continue;
        }
        id = rollPower(id);
        if (!id) { applyFx('all+1', { quiet: 1 }); chips.push({ t: '모든 능력치 +1', c: 'up' }); continue; }
      }
      const how = /^@(\w+)/.test(m[1]) ? m[1].match(/^@(\w+)/)[1] : (POWERS[id] ? POWERS[id].src[0] : 'inn');
      const r = addPower(id, how === 'w' || how === 'el' ? (POWERS[id] ? POWERS[id].src[0] : 'inn') : how);
      if (r && r.got) chips.push({ t: `능력 획득: ${r.got.n}`, c: 'power', r: r.got.r, id });
      else if (r && r.mas) chips.push({ t: `${r.mas} 숙련 +1`, c: 'up' });
      else if (r && r.overflow) chips.push({ t: `${r.overflow}의 힘이 능력치로 흡수되었다`, c: 'up' });
      continue;
    }
    if ((m = tok.match(/^it:(\w+)$/))) { const it = ITEMS[m[1]]; if (!it) continue; if (it.p) { applyFx(it.fx, { quiet: 1 }); chips.push({ t: `${it.n} 섭취: ${it.d}`, c: 'up' }); } else { S.items[m[1]] = (S.items[m[1]] || 0) + 1; chips.push({ t: `획득: ${it.n}`, c: 'item' }); } continue; }
    if ((m = tok.match(/^ally:(\w+)$/))) { if (!S.allies.includes(m[1]) && ALLIES[m[1]]) { S.allies.push(m[1]); applyFx(ALLIES[m[1]].pa, { quiet: 1, noBonus: 1 }); chips.push({ t: `동료 합류: ${ALLIES[m[1]].n}`, c: 'ally' }); } continue; }
    if ((m = tok.match(/^mas:(\w+)\+(\d+)$/))) {
      const p = S.pw.find(p => p.id === m[1]);
      if (p) { p.mas = Math.min(5, (p.mas || 1) + +m[2]); chips.push({ t: `${POWERS[p.id].n} 숙련 +${m[2]}`, c: 'up' }); }
      continue;
    }
    if ((m = tok.match(/^mas\+(\d+)$/))) {
      if (S.pw.length) { const p = pick(S.pw); p.mas = Math.min(5, (p.mas || 1) + +m[1]); chips.push({ t: `${POWERS[p.id].n} 숙련 +${m[1]}`, c: 'up' }); }
      else { S.humanMas += +m[1]; chips.push({ t: `인간의 기술 숙련 +${m[1]}`, c: 'up' }); }
      continue;
    }
    if (tok === 'aw') { if (!S.aw) { S.aw = true; chips.push({ t: '각성! 궁극기 해방', c: 'power' }); } continue; }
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
  return true;
}

/* 판정 확률. 화면에는 숫자 대신 말로 보여 준다 */
function oddsWord(p) { return p >= .85 ? '쉬움' : p >= .65 ? '해볼 만함' : p >= .45 ? '반반' : p >= .25 ? '어려움' : '무모함'; }
function luckWord(p) { return p >= .85 ? '거의 확실' : p >= .65 ? '좋은 예감' : p >= .45 ? '반반' : p >= .25 ? '나쁜 예감' : '기적이 필요'; }
function chance(chk) {
  const [k, tgt] = chk.split(':');
  const v = S.st[k] * (S.aw ? 1.15 : 1);
  return clamp(v / +tgt * .75, .05, .95);
}

/* 글 치환 */
function fmt(s) {
  if (!s) return '';
  const C = COUNTRIES[S.nat], E = COSMIC[S.entity];
  const known = S.flags.knowent || S.act >= 3 || S.phase === 'final';
  return s.replace(/\{(\w+)\}/g, (_, k) => ({
    n: esc(S.name), city: C.city, nat: C.n, pw: S.pw.length ? POWERS[S.pw[0].id].n : '무능력',
    fam: (FAMILIES.find(f => f.id === S.fam) || {}).n || '', realm: REALMS[S.realm] ? REALMS[S.realm].n : '',
    ent: known ? E.n : '이름 없는 것', entd: E.d
  }[k] ?? ''));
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
