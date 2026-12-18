/* 각성 연대기 — 흐름: 인생 계획, 지도, 사건 처리, 보상, 결말 (화면 없음) */
'use strict';

const ENDINGS = {
  hero: { n: '영웅', t: '균열을 닫은 자', d: '당신은 우주적 존재의 핵을 부수고 균열을 닫았다. 하늘의 혜성은 흩어져 유성우가 되었다. 사람들은 그 밤을 축제로 기억한다. 당신의 이름은 교과서에, 동상에, 아이들의 놀이 속에 남았다.' },
  ruler: { n: '새로운 지배자', t: '우주의 왕좌', d: '당신은 힘의 핵을 삼켰다. 별들이 당신의 뜻대로 돌기 시작했다. 다시는 누구도 하늘을 두려워하지 않아도 된다. 당신만 두려워하면 된다.' },
  god: { n: '균열의 수호신', t: '별이 된 사람', d: '당신은 우주적 존재가 비운 자리에 섰다. 몸은 빛으로 흩어지고, 의식은 균열 너머 끝없이 넓어졌다. 이제 당신이 이 우주의 문지기다. 가끔, 아주 가끔 {city}의 옥상에 별 하나가 내려앉는다.' },
  quiet: { n: '평범한 내일', t: '능력보다 소중한 것', d: '당신은 모든 힘을 내려놓았다. 균열은 동료들이 닫았다. 당신은 {city}의 작은 가게에서 일한다. 아이들은 당신이 세계를 구한 사람이라는 걸 믿지 않는다. 그래도 괜찮다.' },
  human: { n: '인간의 증명', t: '무능력자, 신을 쓰러뜨리다', d: '능력 하나 없이 태어난 사람이 우주적 존재를 쓰러뜨렸다. 세계는 그날부터 능력 검사를 그만두었다. 측정기가 조용하다는 것은, 아직 아무것도 정해지지 않았다는 뜻일 뿐이었다.' },
  slayer: { n: '신을 죽인 무능력자', t: '빈손에서 시작한 전설', d: '무능력 판정을 받았던 아이는 세상의 모든 길로 힘을 모았다. 열매로, 유물로, 계약으로, 땀으로. 그리고 마침내 하늘을 찢었다. 태어날 때 정해지는 것은 아무것도 없다.' },
  fallen: { n: '스러진 별', t: '이야기는 여기서 끝난다', d: '당신은 쓰러졌다. 하지만 당신이 지킨 사람들, 당신이 건넨 손, 당신이 남긴 발자국은 사라지지 않는다. 언젠가 누군가가 그 길을 따라 다시 하늘에 도전할 것이다.' }
};

const ACT_AGE = [0, 18, 21, 24];
const BATTLE_ITEMS = ['potion', 'hipotion', 'elixir', 'ether', 'bomb', 'smoke', 'limit', 'ankh', 'antidote'];
const RARE_ITEMS = ['ambrosia', 'apple', 'peach', 'manual', 'phoenix'];
const NODE_N = { battle: '전투', elite: '강적', event: '사건', shop: '상점', rest: '휴식', treasure: '보물', boss: '지배자' };
const NODE_D = { battle: '이 세계의 적과 싸운다', elite: '위험하지만 보상이 크다', event: '무슨 일이 기다릴까', shop: '물건을 사고 치료받는다', rest: '쉬거나 수련한다', treasure: '무언가 묻혀 있다', boss: '이 세계의 지배자' };

const Flow = (() => {
  /* ── 인생 계획 ── */
  function plan() {
    S.q = [
      { k: 'ev', id: S.pw.length ? 'c_first' : 'c_nopower' },
      { k: 'ev', pool: 'c' }, { k: 'ev', pool: 'c' },
      { k: 'ev', pool: 't' }, { k: 'ev', id: 't_path' }, { k: 'ev', pool: 't' },
      { k: 'chapter', act: 1 },
      { k: 'awaken' },
      { k: 'realm' }, { k: 'chapter', act: 2 },
      { k: 'ev', id: 'i_omen' },
      { k: 'realm' }, { k: 'chapter', act: 3 },
      { k: 'ev', id: 'i_converge' },
      { k: 'herald' },
      { k: 'ev', id: 'i_final' },
      { k: 'cosmic' },
      { k: 'ev', id: 'i_victory' },
      { k: 'ending' }
    ];
  }

  function start() { plan(); S.phase = 'life'; S.age = 7; next(); }

  function next() {
    const st = S.q.shift();
    if (!st) { S.scr = { k: 'ending' }; finishRun(); return; }
    switch (st.k) {
      case 'ev': {
        const id = st.id || pickEv(st.pool);
        if (!id) return next();
        enterEvent(id, 'q');
        break;
      }
      case 'chapter': {
        S.act = st.act; S.phase = 'act'; S.age = ACT_AGE[st.act]; S.awEligible = true;
        if (!S.visited.includes(S.realm)) S.visited.push(S.realm);
        S.scr = { k: 'chapter', act: st.act };
        break;
      }
      case 'awaken': if (S.aw) return next(); enterEvent('i_awaken', 'q'); break;
      case 'realm': S.scr = { k: 'realm', opts: realmOpts() }; break;
      case 'herald': S.age = 25; S.phase = 'final'; S.flags.knowent = 1; S.scr = battleScr(COSMIC[S.entity].herald, 6.6, 'final'); break;
      case 'cosmic': S.scr = battleScr(S.entity, 7.2, 'final'); break;
      case 'ending': finishRun(); break;
      default: next();
    }
  }

  /* ── 사건 고르기 ── */
  const FIXED = ['c_first', 'c_nopower', 't_path'];
  function pickEv(pool) {
    const pre = { c: 'c_', t: 't_', g: 'g_' }[pool];
    let ids = Object.keys(EV).filter(id => id.startsWith(pre) && !FIXED.includes(id) && !S.evUsed.includes(id) && cond(EV[id].q));
    if (pool === 'c' || pool === 't') {
      const later = ids.filter(id => !EV[id].age || EV[id].age >= S.age);
      if (later.length) ids = later;
    }
    if (!ids.length) return null;
    const w = {}; for (const id of ids) w[id] = EV[id].q ? 3 : 2; // 조건이 붙은 사건은 내 이야기라서 더 자주
    return wpick(w);
  }
  function realmEv() {
    const R = REALMS[S.realm];
    const ids = R.ev.filter(id => EV[id] && !S.evUsed.includes(id) && cond(EV[id].q));
    if (ids.length && rnd() < .72) return pick(ids);
    return pickEv('g') || (ids.length ? pick(ids) : pick(Object.keys(EV).filter(id => id.startsWith('g_'))));
  }

  function enterEvent(id, ctx) {
    const E = EV[id];
    if (!S.evUsed.includes(id)) S.evUsed.push(id);
    if (E.age) S.age = Math.max(S.age, E.age);
    const vis = [];
    E.o.forEach((o, i) => { if (cond(o.q)) vis.push(i); });
    if (!vis.length) vis.push(0);
    S.scr = { k: 'ev', id, ctx, vis };
  }

  /* 선택지 미리보기: 판정 확률, 전투 여부 */
  function choiceInfo(o) {
    if (o.b) { const f = FOES[resolveFoe(o.b)]; return { tag: '전투', sub: f ? f.n : '' }; }
    if (o.c) { const [k] = o.c.split(':'); return { tag: `${STAT_N[k]} 판정`, sub: Math.round(chance(o.c) * 100) + '%' }; }
    if (o.rnd) return { tag: '운', sub: Math.round(o.rnd[0] * 100) + '%' };
    return null;
  }
  function resolveFoe(b) {
    if (b === '@mob') return pick(REALMS[S.realm].mob);
    if (b === '@elite') return REALMS[S.realm].elite;
    return b;
  }

  function choose(i) {
    const sc = S.scr, E = EV[sc.id], o = E.o[i];
    if (!o || !sc.vis.includes(i)) return;
    if (o.b) {
      const foe = resolveFoe(o.b);
      S.scr = battleScr(foe, evTier(), 'event', { ev: sc.id, ci: i, back: sc.ctx, intro: o.x });
      return;
    }
    let text = o.x || '', chips = [], ok = true;
    if (o.c) {
      ok = rnd() < chance(o.c);
      if (ok) chips = applyFx(o.e); else { chips = applyFx(o.f); text = o.fx || '실패했다.'; }
    } else if (o.rnd) {
      ok = rnd() < o.rnd[0];
      chips = applyFx(o.e).concat(applyFx(ok ? o.rnd[1] : o.rnd[3]));
      text = (o.x ? o.x + ' ' : '') + (ok ? o.rnd[2] : o.rnd[4]);
    } else chips = applyFx(o.e);
    if (S.ending) { finishRun(); return; }
    S.scr = { k: 'res', id: sc.id, ci: i, text: fmt(text), chips, ok, check: o.c ? o.c.split(':')[0] : null, back: sc.ctx };
  }
  function evTier() {
    if (S.act === 0) return S.age < 13 ? 0 : .4;
    return tierAt(S.map ? S.map.row : 0);
  }

  function resDone() {
    const sc = S.scr;
    if (sc.endNow || S.ending) { finishRun(); return; }
    if (sc.back === 'node') nodeDone(); else next();
  }

  /* ── 지도 ── */
  function tierAt(row) { return +([0, .8, 2.6, 4.6][S.act] + row * .2).toFixed(2); }

  function buildMap() {
    const rows = [];
    const R = REALMS[S.realm];
    let eliteUsed = false;
    for (let r = 0; r < 5; r++) {
      const n = r === 0 ? 2 : 3;
      let types;
      if (r === 0) types = ['battle', 'event'];
      else if (r === 4) types = [pick(['rest', 'shop']), 'battle', 'event'];
      else {
        const w = { battle: 3, event: 3, shop: 1.1, rest: 1, treasure: 1.1 };
        if (r >= 2 && !eliteUsed) w.elite = 1.6;
        types = [];
        while (types.length < n) { const t = wpick(w); types.push(t); delete w[t]; }
        if (types.includes('elite')) eliteUsed = true;
      }
      rows.push(shuffle(types).map(t => ({ t, foe: t === 'battle' ? pick(R.mob) : t === 'elite' ? R.elite : null })));
    }
    rows.push([{ t: 'boss', foe: R.boss }]);
    S.map = { act: S.act, realm: S.realm, row: 0, rows, path: [] };
  }

  function enterChapter() { buildMap(); S.scr = { k: 'map' }; }

  function pickNode(i) {
    const M = S.map, node = M.rows[M.row][i];
    if (!node) return;
    M.path.push(i);
    const tier = tierAt(M.row);
    switch (node.t) {
      case 'battle': S.scr = battleScr(node.foe, tier, 'node', { kind: 'mob' }); break;
      case 'elite': S.scr = battleScr(node.foe, tier + .2, 'node', { kind: 'elite' }); break;
      case 'boss': S.scr = battleScr(node.foe, tier, 'node', { kind: 'boss' }); break;
      case 'event': enterEvent(realmEv(), 'node'); break;
      case 'shop': S.scr = { k: 'shop', stock: shopStock(), heal: 25 + 15 * S.act, healed: 0 }; break;
      case 'rest': S.scr = { k: 'rest' }; break;
      case 'treasure': treasure(); break;
    }
  }

  function nodeDone() {
    const M = S.map;
    if (!M) return next();
    M.row++;
    if (M.row >= M.rows.length) { S.map = null; next(); return; }
    S.scr = { k: 'map' };
  }

  /* ── 전투 ── */
  function battleScr(foe, tier, ctx, extra = {}) {
    META.foes[foe] = 1;
    return Object.assign({ k: 'battle', foe, tier, ctx, kind: FOES[foe].k }, extra);
  }

  // 화면이 전투 끝에 부른다. B: 전투 객체
  function battleEnd(B) {
    const sc = S.scr, foe = FOES[sc.foe];
    const res = B.result;
    if (res === 'win' || res === 'flee') S.cur = clamp(Math.round(B.p.hp), 1, S.st.hp);
    if (res === 'win') S.kills++;
    if (sc.ctx === 'event') {
      const E = EV[sc.ev], o = E.o[sc.ci];
      let chips, text;
      if (res === 'win') { chips = applyFx(o.w); text = o.wx || `${foe.n}을(를) 물리쳤다.`; }
      else {
        if (res === 'lose') S.cur = Math.max(1, Math.round(S.st.hp * .15));
        chips = applyFx(o.ls);
        text = res === 'flee' ? '당신은 몸을 피했다. 다음엔 다를 것이다.' : '당신은 쓰러졌다. 눈을 떴을 때는 모든 것이 끝나 있었다. 패배도 당신을 자라게 한다.';
      }
      S.scr = { k: 'res', id: sc.ev, ci: sc.ci, text: fmt(text), chips, ok: res === 'win', back: sc.back, fought: sc.foe };
      if (S.ending) S.scr.endNow = 1;
      return;
    }
    if (res === 'lose') { S.scr = Object.assign({}, sc, { k: 'dead' }); return; }
    if (res === 'flee') { nodeDone(); return; }
    // 승리
    if (sc.ctx === 'final') {
      S.st.hp += 30; S.cur = S.st.hp;
      next(); return;
    }
    S.scr = { k: 'reward', kind: sc.kind, foe: sc.foe, opts: rewardOpts(sc.kind), auto: rewardAuto(sc.kind) };
  }

  function retry() {
    const sc = S.scr;
    if (S.retries <= 0) return giveUp();
    S.retries--; S.cur = S.st.hp;
    S.scr = Object.assign({}, sc, { k: 'battle' });
  }
  function giveUp() { S.ending = 'fallen'; finishRun(); }

  /* ── 보상 ── */
  function rewardAuto(kind) {
    const t = S.map ? tierAt(S.map.row) : 1;
    const g = Math.round({ mob: 18, elite: 45, boss: 110 }[kind] * (1 + t * .35) * (.85 + rnd() * .3));
    const hp = { mob: 3, elite: 6, boss: 15 }[kind];
    const heal = { mob: 15, elite: 30, boss: 100 }[kind];
    const ms = mainStat();
    const grow = { mob: `${ms}+1`, elite: `${ms}+2 wil+1`, boss: `all+2 ${ms}+2` }[kind];
    const chips = applyFx(`gold+${g} hp+${hp} ${grow}`, { noBonus: 1 });
    chips.push(...applyFx(`cur+${heal}`));
    if (kind === 'boss') S.fame += 10;
    return chips;
  }

  function rewardOpts(kind) {
    const ms = mainStat();
    const others = shuffle(STAT_K.filter(k => k !== ms));
    const realmW = S.realm;
    if (kind === 'boss') {
      const boss = FOES[REALMS[S.realm].boss];
      const rare = pick(RARE_ITEMS.filter(i => i !== 'manual'));
      return [
        { l: `${boss.n}의 힘`, d: S.pw.length >= MAX_POWERS ? '능력 칸이 가득 찼다. 힘은 능력치로 흡수된다.' : `${REALMS[S.realm].u}의 능력 하나를 얻는다 (영웅 등급 이상)`, e: `pw:@w:${realmW}>3`, tag: '능력' },
        { l: '지배자의 핵', d: `${STAT_N[ms]} +5, 최대 체력 +40`, e: `${ms}+5 hp+40`, tag: '성장' },
        { l: ITEMS[rare].n, d: ITEMS[rare].d, e: `it:${rare}`, tag: '보물' }
      ];
    }
    const big = kind === 'elite';
    const pool = [
      { l: '단련', d: `${STAT_N[ms]} +${big ? 5 : 3}`, e: `${ms}+${big ? 5 : 3}`, tag: '성장' },
      { l: '균형', d: `${STAT_N[others[0]]} +${big ? 3 : 2}, ${STAT_N[others[1]]} +${big ? 3 : 2}`, e: `${others[0]}+${big ? 3 : 2} ${others[1]}+${big ? 3 : 2}`, tag: '성장' },
      { l: '강인함', d: `최대 체력 +${big ? 40 : 25}`, e: `hp+${big ? 40 : 25}`, tag: '성장' },
      { l: '숨 고르기', d: '체력 45% 회복', e: 'cur+45', tag: '회복' },
      { l: '현상금', d: `금화 +${big ? 120 : 60}`, e: `gold+${big ? 120 : 60}`, tag: '금화' }
    ];
    if (S.pw.length) { const p = pick(S.pw); if ((p.mas || 1) < 5) pool.push({ l: '숙련', d: `${POWERS[p.id].n} 숙련 +1 (기술 위력 +12%)`, e: `mas:${p.id}+1`, tag: '능력' }); }
    else pool.push({ l: '인간의 기술', d: '급소 찌르기 위력 +10%, 힘·속도 +1', e: 'mas+1 str+1 spd+1', tag: '성장' });
    const it = pick(BATTLE_ITEMS);
    pool.push({ l: ITEMS[it].n, d: ITEMS[it].d, e: `it:${it}` + (big ? ` it:${pick(BATTLE_ITEMS)}` : ''), tag: '물건' });
    const opts = shuffle(pool).slice(0, 3);
    if (big || rnd() < .14) {
      const spec = big ? `pw:@w:${realmW}>2<5` : `pw:@w:${realmW}<3`;
      opts[2] = { l: big ? '강적의 잔향' : '이상한 기운', d: S.pw.length >= MAX_POWERS ? '능력 칸이 가득 찼다. 힘은 능력치로 흡수된다.' : `쓰러진 적에게서 ${REALMS[S.realm].u}의 힘이 흘러나온다`, e: spec, tag: '능력' };
    }
    return opts;
  }

  function pickReward(i) {
    const sc = S.scr, o = sc.opts[i];
    if (!o) return;
    const chips = applyFx(o.e);
    S.scr = { k: 'res', id: null, text: rewardText(o), chips, ok: true, back: 'node', title: sc.kind === 'boss' ? '지배자를 쓰러뜨렸다' : '승리' };
  }
  function rewardText(o) {
    if (o.tag === '능력') return '쓰러진 적의 몸에서 빠져나온 빛이 당신의 가슴으로 스며들었다.';
    if (o.tag === '물건') return '쓸 만한 물건을 챙겼다.';
    if (o.tag === '회복') return '잠시 숨을 골랐다. 심장이 천천히 가라앉는다.';
    if (o.tag === '금화') return '현상금이 들어왔다.';
    if (o.tag === '보물') return '전설 속에만 있던 물건이 당신 손에 들어왔다.';
    return '싸움이 당신을 단련했다.';
  }

  /* ── 상점·휴식·보물 ── */
  function shopStock() {
    const ids = shuffle(BATTLE_ITEMS).slice(0, 4);
    const st = ids.map(id => ({ id, price: Math.round(ITEMS[id].price * (.85 + rnd() * .3) / 5) * 5, sold: 0 }));
    const r = pick(RARE_ITEMS);
    st.push({ id: r, price: ITEMS[r].price, sold: 0 });
    return st;
  }
  function buy(i) {
    const sc = S.scr, s = sc.stock[i];
    if (!s || s.sold || S.gold < s.price) return null;
    S.gold -= s.price; s.sold = 1;
    return applyFx(`it:${s.id}`);
  }
  function shopHeal() {
    const sc = S.scr;
    if (sc.healed || S.gold < sc.heal || S.cur >= S.st.hp) return null;
    S.gold -= sc.heal; sc.healed = 1; S.cur = S.st.hp;
    return [{ t: '체력 전부 회복', c: 'heal' }];
  }

  function restOpts() {
    const ms = mainStat();
    const o = [
      { l: '푹 잔다', d: '체력 55% 회복', e: 'cur+55' },
      { l: '수련한다', d: `${STAT_N[ms]} +3, 의지 +1`, e: `${ms}+3 wil+1` }
    ];
    if (S.pw.length) { const p = S.pw.reduce((a, b) => ((a.mas || 1) <= (b.mas || 1) ? a : b)); if ((p.mas || 1) < 5) o.push({ l: '능력을 갈고닦는다', d: `${POWERS[p.id].n} 숙련 +1`, e: `mas:${p.id}+1` }); }
    if (S.allies.length) { const a = ALLIES[pick(S.allies)]; o.push({ l: `${a.n.split(' ').pop()}와(과) 이야기한다`, d: '의지 +3, 체력 25% 회복', e: 'wil+3 cur+25' }); }
    return o;
  }
  function rest(i) {
    const o = restOpts()[i];
    if (!o) return;
    const chips = applyFx(o.e);
    S.scr = { k: 'res', id: null, text: o.l === '푹 잔다' ? '모닥불 옆에서 오랜만에 꿈도 없이 잤다.' : o.l === '수련한다' ? '해가 질 때까지 몸을 움직였다. 어제보다 조금 더.' : '조용한 시간. 힘이 몸에 조금 더 익숙해졌다.', chips, ok: true, back: 'node', title: '휴식' };
  }

  function treasure() {
    const g = Math.round((40 + S.act * 35) * (.8 + rnd() * .5));
    let fx = `gold+${g} it:${pick(BATTLE_ITEMS)}`, text = '낡은 상자 안에 금화와 쓸 만한 물건이 들어 있었다.';
    const r = rnd();
    if (r < .22) { fx += ' pw:@relic<4'; text = '상자 바닥에 이상한 유물이 있었다. 손에 쥐자 그것이 당신을 주인으로 받아들였다.'; }
    else if (r < .32) { fx += ` it:${pick(RARE_ITEMS)}`; text = '상자 안쪽, 비단에 싸인 무언가가 빛나고 있었다.'; }
    const chips = applyFx(fx);
    S.scr = { k: 'res', id: null, text, chips, ok: true, back: 'node', title: '보물', item: ['chest'] };
  }

  /* ── 세계 고르기 ── */
  function realmOpts() {
    const left = Object.keys(REALMS).filter(r => !S.visited.includes(r));
    return shuffle(left).slice(0, 3);
  }
  function pickRealm(id) {
    if (!S.scr.opts.includes(id)) return;
    S.realm = id;
    next();
  }

  /* ── 결말 ── */
  function endingKey() {
    let e = S.ending || 'hero';
    if (e === 'fallen') return e;
    if (S.born0 && (e === 'hero' || e === 'quiet')) e = S.pw.length ? 'slayer' : 'human';
    return e;
  }
  function finishRun() {
    const e = endingKey();
    META.ends[e] = 1;
    S.ending = e; S.phase = 'over';
    S.scr = { k: 'ending', e };
    META.best = Math.max(META.best || 0, S.age);
  }

  return { start, next, enterEvent, choose, choiceInfo, resDone, enterChapter, pickNode, nodeDone, battleScr, battleEnd, retry, giveUp, pickReward, buy, shopHeal, restOpts, rest, pickRealm, tierAt, endingKey, finishRun, buildMap };
})();
