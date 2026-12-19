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

const ACT_AGE = [0, 18, 20, 22, 24];
const HERALD_T = 7.6, COSMIC_T = 8.4;
const BATTLE_ITEMS = ['potion', 'hipotion', 'elixir', 'ether', 'bomb', 'smoke', 'limit', 'ankh', 'antidote'];
const RARE_ITEMS = ['ambrosia', 'apple', 'peach', 'manual', 'phoenix'];
const NODE_N = { battle: '전투', elite: '강적', event: '사건', meet: '만남', shop: '상점', rest: '휴식', treasure: '보물', boss: '지배자' };
const NODE_D = { battle: '이 세계의 적과 싸운다', elite: '위험하지만 보상이 크다', event: '무슨 일이 기다릴까', meet: '누군가와 마주친다', shop: '물건을 사고 치료받는다', rest: '쉬거나 수련한다', treasure: '무언가 묻혀 있다', boss: '이 세계의 지배자' };
const ARC_OF = { friend: ['n_friend1', 'n_friend2'], rei: ['n_rei1', 'n_rei2'], olga: ['n_olga1', 'n_olga2'] };
for (const id of CAST_ARC) ARC_OF[id] = [1, 2, 3].map(i => `n_${id}${i}`).filter(e => EV[e]);

const Flow = (() => {
  /* ── 인생 계획 ── */
  function plan() {
    const life = [
      { k: 'ev', id: S.pw.length ? 'c_first' : 'c_nopower' },
      { k: 'ev', id: 's_friend0' },
      { k: 'ev', pool: 'c', to: 9 },
      { k: 'ev', id: 'c_comet' },
      { k: 'ev', pool: 'c', to: 11 }, { k: 'ev', pool: 'c', to: 12 },
      { k: 'ev', id: 't_friend' },
      { k: 'npc', first: 1 },
      { k: 'ev', pool: 't', to: 15 },
      { k: 'ev', id: 't_rival' }, { k: 'ev', id: 't_path' },
      { k: 'npc', first: 1 },
      { k: 'ev', pool: 't', to: 16 },
      { k: 'ev', id: 's_olga1' },
      { k: 'ev', pool: 't', to: 17 },
      { k: 'npc' },
      { k: 'ev', id: 's_irb' },
      { k: 'ev', pool: 't', to: 17 }
    ];
    S.q = life.concat([
      { k: 'chapter', act: 1 }, { k: 'ev', id: 'i_shard' },
      { k: 'awaken' },
      { k: 'ev', id: 's_aster1' }, { k: 'ev', id: 's_rei2' },
      { k: 'hub', n: 4, age: 19 },
      { k: 'realm' }, { k: 'chapter', act: 2 }, { k: 'ev', id: 'i_shard' },
      { k: 'ev', id: 'i_omen' }, { k: 'ev', id: 's_truth' }, { k: 'ev', id: 's_zero' },
      { k: 'hub', n: 4, age: 21 },
      { k: 'realm' }, { k: 'chapter', act: 3 }, { k: 'ev', id: 'i_shard' },
      { k: 'ev', id: 's_kidnap' }, { k: 'ev', id: 's_olga_sac' },
      { k: 'hub', n: 4, age: 23 },
      { k: 'ev', id: 's_gather' },
      { k: 'realm' }, { k: 'chapter', act: 4 }, { k: 'ev', id: 'i_shard' },
      { k: 'ev', id: 's_rescue' },
      { k: 'ev', id: 'i_converge' },
      { k: 'herald' },
      { k: 'ev', id: 'i_final' },
      { k: 'cosmic' },
      { k: 'ev', id: 's_reunion' },
      { k: 'ev', id: 'i_victory' },
      { k: 'ending' }
    ]);
  }

  function start() {
    plan(); S.phase = 'life';
    S.shards = { b: 0, a: 0, i: 0 }; S.jr = [];
    const C = COUNTRIES[S.nat], fam = FAMILIES.find(f => f.id === S.fam);
    jr(`붉은 혜성이 하늘을 가르던 밤, ${C.city}에서 태어났다. ${fam ? fam.n + '. ' : ''}${S.pw.length ? `타고난 힘은 ${S.pw.map(p => POWERS[p.id].n).join(', ')}.` : '측정기는 아무것도 잡지 못했다.'}`, 'birth');
    S.age = 7; next();
  }

  function next() {
    const st = S.q.shift();
    if (!st) { S.scr = { k: 'ending' }; finishRun(); return; }
    switch (st.k) {
      case 'ev': {
        const id = st.id || pickEv(st.pool, st.to);
        if (!id || !EV[id] || (st.id && EV[id].q && !cond(EV[id].q))) return next(); // 조건이 맞지 않는 이야기는 건너뛴다
        enterEvent(id, 'q');
        break;
      }
      case 'npc': {
        const pr = npcEv({ first: st.first });
        if (!pr) return next();
        enterEvent(pr[0], 'q', pr[1]);
        break;
      }
      case 'hub': S.age = Math.max(S.age, st.age); S.hubN = (S.hubN || 0) + 1; openHub(st.n); break;
      case 'chapter': {
        S.act = st.act; S.phase = 'act'; S.age = ACT_AGE[st.act]; S.awEligible = true; S.cur = S.st.hp; // 장이 바뀌는 사이 몸을 회복한다
        if (!S.visited.includes(S.realm)) S.visited.push(S.realm);
        if (st.act === 1) S.lead = fmt(PATH_WHY[S.path] || WHY_DEFAULT);
        S.scr = { k: 'chapter', act: st.act };
        jr(`제${st.act}장 · ${REALMS[S.realm].u}. 균열을 넘어 ${jo(REALMS[S.realm].n, '으로')} 건너갔다.`, 'ch');
        break;
      }
      case 'awaken': if (S.aw) return next(); enterEvent('i_awaken', 'q'); break;
      case 'realm': { const opts = realmOpts(); S.scr = { k: 'realm', opts, leads: realmLeads(opts) }; break; }
      case 'herald': S.age = 25; S.phase = 'final'; S.flags.knowent = 1; S.scr = battleScr(COSMIC[S.entity].herald, HERALD_T, 'final', heraldMods()); break;
      case 'cosmic': S.scr = battleScr(S.entity, COSMIC_T, 'final', cosmicMods()); break;
      case 'ending': finishRun(); break;
      default: next();
    }
  }

  /* ── 사건 고르기 ── */
  const FIXED = ['c_first', 'c_nopower', 't_path', 'c_comet', 't_friend', 't_rival'];
  function pickEv(pool, to) {
    const pre = { c: 'c_', t: 't_', g: 'g_' }[pool];
    let ids = Object.keys(EV).filter(id => id.startsWith(pre) && !FIXED.includes(id) && !S.evUsed.includes(id) && cond(EV[id].q));
    if (pool === 'c' || pool === 't') {
      // 나이 순서가 어긋나지 않게: 지금 나이 이후, 다음 큰 사건 이전
      const fit = ids.filter(id => !EV[id].age || (EV[id].age >= S.age && (!to || EV[id].age <= to)));
      const later = ids.filter(id => !EV[id].age || EV[id].age >= S.age);
      ids = fit.length ? fit : later.length ? later : ids;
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

  function enterEvent(id, ctx, npc) {
    const E = EV[id];
    if (id.startsWith('x_')) {
      S.xUsed = S.xUsed || {}; S.xUsed[id] = (S.xUsed[id] || 0) + 1;
      S.cn = npc || S.cn;
      const x = npcOf(S.cn); if (x) { x.last = (S.evN || 0); (x.done = x.done || []).push(id); }
    } else if (!S.evUsed.includes(id)) S.evUsed.push(id);
    S.evN = (S.evN || 0) + 1;
    if (E.age) S.age = Math.max(S.age, E.age);
    const vis = [];
    E.o.forEach((o, i) => { if (cond(o.q) || opOn('all')) vis.push(i); });
    if (!vis.length) vis.push(0);
    S.scr = { k: 'ev', id, ctx, vis };
  }

  /* 선택지 미리보기: 판정 난이도(말로), 전투 여부 */
  function choiceInfo(o) {
    if (o.b) { const f = FOES[resolveFoe(o.b)]; return { tag: '전투', sub: f ? f.n : '' }; }
    if (o.c) { const [k] = o.c.split(':'); return { tag: `${STAT_N[k]} 판정`, sub: opOn('pass') ? '반드시 성공' : oddsWord(chance(o.c)) }; }
    if (o.rnd) return { tag: '운', sub: opOn('pass') ? '반드시 성공' : luckWord(o.rnd[0]) };
    return null;
  }
  function resolveFoe(b) {
    if (b === '@npc') return S.cn && FOES[S.cn] ? S.cn : 'gatebeast';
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
      ok = opOn('pass') || rnd() < chance(o.c);
      if (ok) chips = applyFx(o.e); else { chips = applyFx(o.f); text = o.fx || '실패했다.'; }
    } else if (o.rnd) {
      ok = opOn('pass') || rnd() < o.rnd[0];
      chips = applyFx(o.e).concat(applyFx(ok ? o.rnd[1] : o.rnd[3]));
      text = (o.x ? o.x + ' ' : '') + (ok ? o.rnd[2] : o.rnd[4]);
    } else chips = applyFx(o.e);
    if (jrWorthy(sc.id)) jr(`${E.t} — ${fmt(o.l)}${o.c || o.rnd ? (ok ? '' : ' (뜻대로 되지 않았다)') : ''}`, jrKind(sc.id));
    if (S.ending) { finishRun(); return; }
    S.scr = { k: 'res', id: sc.id, ci: i, text: fmt(text), chips, ok, check: o.c ? o.c.split(':')[0] : null, back: sc.ctx };
  }
  function evTier() {
    if (S.act === 0) return S.age < 13 ? 0 : S.age < 16 ? .25 : .45;
    return tierAt(S.map ? S.map.row : 5);
  }

  function resDone() {
    const sc = S.scr;
    if (S.pwOffer && POWERS[S.pwOffer.id] && !hasPw(S.pwOffer.id)) { S.scr = { k: 'pwswap', id: S.pwOffer.id, how: S.pwOffer.how, acq: S.pwOffer.acq, from: sc }; return; }
    S.pwOffer = null;
    if (sc.endNow || S.ending) { finishRun(); return; }
    if (sc.back === 'node') nodeDone();
    else if (sc.back === 'hub') hubDone();
    else next();
  }

  // 능력 바꾸기: i = 버릴 능력의 자리, -1 = 받아들이지 않는다
  function pwSwap(i) {
    const sc = S.scr; if (sc.k !== 'pwswap') return;
    const P = POWERS[sc.id]; let chips = [], text;
    S.pwOffer = null;
    if (i >= 0 && S.pw[i]) {
      const old = S.pw[i], O = POWERS[old.id];
      const keep = Math.floor(((old.mas || 1) - 1) * 4 + (old.xp || 0) * .3); // 몸이 기억하는 싸움의 감각은 조금 남는다
      S.pw.splice(i, 1);
      const r = addPower(sc.id, sc.how);
      const np = S.pw.find(p => p.id === sc.id);
      chips.push({ t: `${O.n} → ${P.n}`, c: 'power', r: P.r, id: sc.id });
      if (np && keep > 0) { chips.push(...gainMas(np, keep)); chips.push({ t: `싸움의 감각이 남았다 · 숙련 경험 +${keep}`, c: 'up' }); }
      text = `${jo(O.n, '이가')} 몸에서 빠져나갔다. 빈자리를 ${P.n}의 힘이 채운다. 손에 익은 감각이 아쉽지만, 새 힘은 낯설고 크다.` + (sc.acq ? ' ' + sc.acq : '');
      jr(`${jo(O.n, '을를')} 내려놓고 ${jo(P.n, '을를')} 받아들였다.`, 'pw');
      if (r && !r.got) text = '';
    } else {
      chips = applyFx(P.st, { quiet: 1 });
      for (const p of S.pw) chips.push(...gainMas(p, 5));
      chips.push({ t: '가진 능력마다 숙련 경험 +5', c: 'up' });
      text = `${P.n}의 힘을 받아들이지 않았다. 흘러든 힘은 몸에 녹아 지금 능력을 단단하게 다졌다.`;
    }
    const from = sc.from || {};
    S.scr = Object.assign({}, from, { k: 'res', text, chips, ok: true, title: '새로운 힘' });
  }

  /* ── 능력자들: 판마다 생긴 사람들과의 사건 ── */
  // 사건 틀과 사람을 함께 고른다. o.first: 처음 만나는 사람만
  function npcEv(o = {}) {
    if (!S.npcs) return null;
    const used = S.xUsed || {}, keep = S.cn;
    const ids = Object.keys(EV).filter(id => id.startsWith('x_') && (used[id] || 0) < (EV[id].max || 2) && (!o.first || EV[id].first) && !(o.not || []).includes(id));
    const opts = [];
    for (const id of ids) {
      const E = EV[id], who = [];
      for (const x of S.npcs) {
        if ((o.notNpc || []).includes(x.id)) continue;
        const r = S.rel[x.id];
        if (E.first && r && r.s) continue;
        if (E.later && !(r && r.s)) continue;
        if (!!E.cult !== !!x.cult) continue;
        if ((x.done || []).includes(id)) continue; // 같은 사람과 같은 일은 한 번만
        if (x.last != null && (S.evN || 0) - x.last < 3) continue; // 같은 사람을 연달아 만나지 않게
        S.cn = x.id;
        if (!cond(E.q)) continue;
        // 고향이 지금 세계인 사람, 이미 친한 사람을 더 자주 만난다
        const C = COUNTRIES[x.nat];
        let w = 1;
        if (S.act === 0 ? x.nat === S.nat : C.home === S.realm) w += 2;
        if (r && r.b > 0) w += Math.min(4, r.b * .5);
        who.push([x.id, w]);
      }
      if (!who.length) continue;
      let tw = E.first ? 1.4 : E.cult ? 3.2 : E.later ? 2.4 : 1.6;
      if (E.first && Object.values(S.rel).filter(r => r.s).length < 4) tw += 1.5;
      opts.push([id, who, tw]);
    }
    S.cn = keep;
    if (!opts.length) return null;
    const pickedId = wpick(Object.fromEntries(opts.map(([id, , w]) => [id, w])));
    const who = opts.find(p => p[0] === pickedId)[1];
    return [pickedId, wpick(Object.fromEntries(who))];
  }

  // 주요 인물 이야기의 다음 장면
  function nextArc(id) {
    const r = S.rel[id];
    if (r && r.dead) return null;
    for (const e of ARC_OF[id] || []) { if (!S.evUsed.includes(e) && EV[e] && cond(EV[e].q)) return e; }
    return null;
  }
  function arcCands(prefHome) {
    const all = Object.keys(ARC_OF).map(id => [id, nextArc(id)]).filter(([, e]) => e);
    if (!all.length) return [];
    const known = all.filter(([id]) => S.rel[id] && S.rel[id].s), fresh = all.filter(([id]) => !(S.rel[id] && S.rel[id].s));
    if (prefHome) {
      const home = all.filter(([id]) => CAST[id].home === S.realm);
      if (home.length) return shuffle(home);
    }
    return shuffle(known).sort((a, b) => S.rel[b[0]].b - S.rel[a[0]].b).concat(shuffle(fresh));
  }

  /* ── 쉼터: 장과 장 사이, 누구와 시간을 보낼지 고른다 ── */
  function openHub(n) {
    S.hub = { left: n, n };
    S.xUsed = S.xUsed || {};
    hubOpts();
  }
  function hubOpts(prev) {
    const H = S.hub, opts = [];
    // 앞서 보여 준 선택지 가운데 아직 유효한 것은 그대로 둔다
    const stillOk = o => {
      if (o.ev === 'h_train') return false;
      if (o.npc) { const keep = S.cn; S.cn = o.who; const ok = (S.xUsed[o.ev] || 0) < (EV[o.ev].max || 2) && cond(EV[o.ev].q); S.cn = keep; return ok; }
      return nextArc(o.who) === o.ev;
    };
    const kept = (prev || []).filter(stillOk);
    const arcKept = kept.filter(o => !o.npc), npcKept = kept.filter(o => o.npc);
    const arcs = arcCands().filter(([id]) => !arcKept.some(o => o.who === id));
    const known = arcs.filter(([id]) => S.rel[id] && S.rel[id].s), fresh = arcs.filter(([id]) => !(S.rel[id] && S.rel[id].s));
    const take = arcKept.map(o => [o.who, o.ev]);
    for (const a of known.slice(0, 2).concat(fresh.slice(0, 1), arcs)) { if (take.length >= 3) break; if (!take.some(t => t[0] === a[0])) take.push(a); }
    for (const [id, e] of take) opts.push({ ev: e, who: id });
    const npcTaken = npcKept.map(o => o.who), evTaken = npcKept.map(o => o.ev);
    opts.push(...npcKept);
    while (opts.filter(o => o.npc).length < 2) {
      const pr = npcEv({ notNpc: npcTaken, not: evTaken });
      if (!pr) break;
      npcTaken.push(pr[1]); evTaken.push(pr[0]);
      opts.push({ ev: pr[0], who: pr[1], npc: 1 });
    }
    opts.push({ ev: 'h_train', who: null });
    S.scr = { k: 'hub', left: H.left, n: H.n, opts };
  }
  function pickHub(i) {
    const o = S.scr.opts[i];
    if (!o) return;
    S.hub.left--;
    S.hub.prev = S.scr.opts.filter(p => p !== o);
    enterEvent(o.ev, 'hub', o.npc ? o.who : null);
  }
  function hubDone() {
    if (S.hub && S.hub.left > 0) hubOpts(S.hub.prev);
    else { S.hub = null; next(); }
  }

  /* ── 지도 ── */
  function tierAt(row) { return +([0, .6, 2.0, 3.5, 5.0][S.act] + row * .2).toFixed(2); }

  function buildMap() {
    const rows = [];
    const R = REALMS[S.realm];
    let elites = 0;
    const last = 6;
    for (let r = 0; r <= last; r++) {
      const n = r === 0 ? 2 : 3;
      let types;
      if (r === 0) types = ['battle', 'event'];
      else if (r === last) types = [pick(['rest', 'shop']), 'battle', pick(['meet', 'event'])];
      else {
        const w = { battle: 3, event: 2.6, meet: 1.8, shop: 1, rest: 1, treasure: 1 };
        if (r >= 2 && elites < 2) w.elite = 1.5;
        if (r === 1) w.meet = 2.6;
        types = [];
        while (types.length < n) { const t = wpick(w); types.push(t); delete w[t]; }
        if (types.includes('elite')) elites++;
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
      // 4장: 혜성의 기운이 짙어져 적들도 한층 단단하고 사납다 (숙련이 무르익은 주인공에 맞춘다)
      case 'battle': S.scr = battleScr(node.foe, tier, 'node', Object.assign({ kind: 'mob' }, S.act >= 4 ? { hpMul: 1.15, atkMul: 1.12 } : {})); break;
      case 'elite': S.scr = battleScr(node.foe, tier + .2, 'node', Object.assign({ kind: 'elite' }, S.act >= 4 ? { hpMul: 1.15, atkMul: 1.12 } : {})); break;
      case 'boss': {
        // 마지막 조각을 품은 지배자는 앞의 셋보다 조금 더 단단하다(4장의 긴장감)
        const last = S.act >= 4, fn = FOES[node.foe].n;
        // 이 세계의 사건에서 지배자의 약점을 알아냈다면 그만큼 약해진 채로 싸운다
        const wk = typeof BOSS_WEAK !== 'undefined' && BOSS_WEAK[node.foe], weak = wk && S.flags[wk.f];
        S.scr = battleScr(node.foe, tier, 'node', { kind: 'boss', hpMul: (last ? 1.22 : 1) * (weak ? wk.hp : 1), atkMul: last ? 1.12 : 1,
          intro: (last ? `마지막 혜성 조각. ${fn}의 몸에서 앞선 지배자들보다 훨씬 짙은 붉은 기운이 흘러넘친다.` : `${fn}의 몸 깊은 곳에서 붉은 혜성 조각이 맥박친다. 저 조각이 이 세계를 무너뜨리고 있다.`) + (weak ? ' ' + wk.t : '') });
        break;
      }
      case 'event': enterEvent(realmEv(), 'node'); break;
      case 'meet': meetNode(); break;
      case 'shop': S.scr = { k: 'shop', stock: shopStock(), heal: 25 + 15 * S.act, healed: 0 }; break;
      case 'rest': S.scr = { k: 'rest' }; break;
      case 'treasure': treasure(); break;
    }
  }

  // 만남 칸: 주요 인물의 다음 이야기, 아니면 이 세계에서 마주친 능력자
  function meetNode() {
    const arcs = arcCands(true);
    if (arcs.length && rnd() < .55) { enterEvent(arcs[0][1], 'node'); return; }
    const pr = npcEv();
    if (pr) { enterEvent(pr[0], 'node', pr[1]); return; }
    if (arcs.length) { enterEvent(arcs[0][1], 'node'); return; }
    enterEvent(realmEv(), 'node');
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
    if (!FOES[foe].npc) META.foes[foe] = 1;
    return Object.assign({ k: 'battle', foe, tier, ctx, kind: FOES[foe].k }, extra);
  }

  // 화면이 전투 끝에 부른다. B: 전투 객체
  // 전투에서 쓴 능력마다 숙련 경험. 많이 쓸수록, 센 적일수록 더 쌓인다
  function masAfter(B, kind) {
    const chips = [], use = B.use || {}, win = B.result === 'win';
    const bonus = win ? ({ mob: 1, ev: 1, elite: 2, boss: 3, herald: 3, cosmic: 4 }[kind] || 1) : 0;
    for (const p of S.pw) {
      const u = use[p.id] || 0;
      const n = u ? Math.min(4, u) + bonus : (win ? 1 : 0);
      chips.push(...gainMas(p, n));
    }
    if (!S.pw.length && win && (B.use && B.use.h)) S.humanXp = (S.humanXp || 0) + 1;
    return chips;
  }

  function battleEnd(B) {
    const sc = S.scr, foe = FOES[sc.foe];
    const res = B.result;
    const masChips = masAfter(B, sc.kind || foe.k);
    if (res === 'win' || res === 'flee') S.cur = clamp(Math.round(B.p.hp), 1, S.st.hp);
    if (res === 'win') S.kills++;
    if (sc.ctx === 'event') {
      const E = EV[sc.ev], o = E.o[sc.ci];
      let chips, text;
      if (jrWorthy(sc.ev)) jr(`${E.t} — ${fmt(o.l)} (${res === 'win' ? `${jo(foe.n, '을를')} 이겼다` : res === 'flee' ? '물러났다' : '졌다'})`, jrKind(sc.ev));
      if (res === 'win') { chips = applyFx(o.w); text = o.wx || `${jo(foe.n, '을를')} 물리쳤다.`; }
      else {
        if (res === 'lose') S.cur = Math.max(1, Math.round(S.st.hp * .15));
        chips = applyFx(o.ls);
        text = res === 'flee' ? '당신은 몸을 피했다. 다음엔 다를 것이다.' : o.lx || '당신은 쓰러졌다. 눈을 떴을 때는 모든 것이 끝나 있었다. 패배도 당신을 자라게 한다.';
      }
      S.scr = { k: 'res', id: sc.ev, ci: sc.ci, text: fmt(text), chips: masChips.concat(chips || []), ok: res === 'win', back: sc.back, fought: sc.foe };
      if (S.ending) S.scr.endNow = 1;
      return;
    }
    if (res === 'lose') { S.scr = Object.assign({}, sc, { k: 'dead' }); return; }
    if (res === 'flee') { nodeDone(); return; }
    // 승리
    if (sc.ctx === 'final') {
      jr(foe.k === 'cosmic' ? `${jo(foe.n, '을를')} 쓰러뜨렸다. 혜성이 부서져 내렸다.` : `전령 ${jo(foe.n, '을를')} 쓰러뜨렸다.`, 'boss');
      S.st.hp += 30; S.cur = S.st.hp;
      for (const c of masChips) jr(c.t + '.', 'pw');
      next(); return;
    }
    if (sc.kind === 'boss') jr(`${REALMS[S.realm].n}의 지배자 ${jo(foe.n, '을를')} 쓰러뜨렸다.`, 'boss');
    else if (sc.kind === 'elite') jr(`강적 ${jo(foe.n, '을를')} 쓰러뜨렸다.`, 'fight');
    S.scr = { k: 'reward', kind: sc.kind, foe: sc.foe, opts: rewardOpts(sc.kind), auto: masChips.concat(rewardAuto(sc.kind)) };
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
        { l: `${boss.n}의 힘`, d: S.pw.length >= maxPw() ? `${REALMS[S.realm].u}의 능력 하나 (영웅 등급 이상). 칸이 가득 차서, 지금 능력과 바꿀지 고르게 된다` : `${REALMS[S.realm].u}의 능력 하나를 얻는다 (영웅 등급 이상)`, e: `pw:@w:${realmW}>3`, tag: '능력' },
        { l: '지배자의 핵', d: `${STAT_N[ms]} +5, 최대 체력 +40`, e: `${ms}+5 hp+40`, tag: '성장' },
        { l: ITEMS[rare].n, d: ITEMS[rare].d, e: `it:${rare}`, tag: '보물' }
      ];
    }
    const big = kind === 'elite';
    const pool = [
      { l: '단련', d: `${STAT_N[ms]} +${big ? 5 : 3}`, e: `${ms}+${big ? 5 : 3}`, tag: '성장' },
      { l: '균형', d: `${STAT_N[others[0]]} +${big ? 3 : 2}, ${STAT_N[others[1]]} +${big ? 3 : 2}`, e: `${others[0]}+${big ? 3 : 2} ${others[1]}+${big ? 3 : 2}`, tag: '성장' },
      { l: '강인함', d: `최대 체력 +${big ? 40 : 25}`, e: `hp+${big ? 40 : 25}`, tag: '성장' },
      { l: '숨 고르기', d: '체력을 꽤 회복한다', e: 'cur+45', tag: '회복' },
      { l: '현상금', d: `금화 +${big ? 120 : 60}`, e: `gold+${big ? 120 : 60}`, tag: '금화' }
    ];
    if (S.pw.length) { const p = pick(S.pw); if ((p.mas || 1) < MAS_MAX) pool.push({ l: '숙련', d: `${POWERS[p.id].n} ★${(p.mas || 1) + 1} · ${MAS_STEP[(p.mas || 1) + 1]} 「${masUnlockName(p.id, (p.mas || 1) + 1)}」`, e: `mas:${p.id}+1`, tag: '능력' }); }
    else pool.push({ l: '인간의 기술', d: '급소 찌르기가 날카로워진다, 힘·속도 +1', e: 'mas+1 str+1 spd+1', tag: '성장' });
    const it = pick(BATTLE_ITEMS);
    pool.push({ l: ITEMS[it].n, d: ITEMS[it].d, e: `it:${it}` + (big ? ` it:${pick(BATTLE_ITEMS)}` : ''), tag: '물건' });
    const opts = shuffle(pool).slice(0, 3);
    if (big || rnd() < .14) {
      const spec = big ? `pw:@w:${realmW}>2<5` : `pw:@w:${realmW}<3`;
      opts[2] = { l: big ? '강적의 잔향' : '이상한 기운', d: S.pw.length >= maxPw() ? `쓰러진 적에게서 ${REALMS[S.realm].u}의 힘이 흘러나온다. 칸이 가득 차서, 바꿀지 고르게 된다` : `쓰러진 적에게서 ${REALMS[S.realm].u}의 힘이 흘러나온다`, e: spec, tag: '능력' };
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
      { l: '푹 잔다', d: '체력을 크게 회복한다', e: 'cur+55' },
      { l: '수련한다', d: `${STAT_N[ms]} +3, 의지 +1`, e: `${ms}+3 wil+1` }
    ];
    if (S.pw.length) { const p = S.pw.reduce((a, b) => ((a.mas || 1) <= (b.mas || 1) ? a : b)); if ((p.mas || 1) < MAS_MAX) o.push({ l: '능력을 갈고닦는다', d: `${POWERS[p.id].n} ★${(p.mas || 1) + 1} · ${MAS_STEP[(p.mas || 1) + 1]} 「${masUnlockName(p.id, (p.mas || 1) + 1)}」`, e: `mas:${p.id}+1` }); }
    if (S.allies.length) { const a = ALLIES[pick(S.allies)]; o.push({ l: `${a.n.split(' ').pop()}와(과) 이야기한다`, d: '의지 +3, 체력을 조금 회복한다', e: 'wil+3 cur+25' }); }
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
    return opOn('realm') ? left : shuffle(left).slice(0, 3);
  }
  function pickRealm(id) {
    if (!S.scr.opts.includes(id)) return;
    S.realm = id;
    const L = S.scr.leads && S.scr.leads[id];
    S.lead = L ? L.t : null;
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
    if (S.phase !== 'over') jr(`${ENDINGS[e].n} — ${ENDINGS[e].t}`, 'end');
    META.ends[e] = 1;
    S.ending = e; S.phase = 'over';
    S.scr = { k: 'ending', e };
    if (!S.opUsed) META.best = Math.max(META.best || 0, S.age);
  }

  /* ── OP 모드: 원하는 곳으로 건너뛰기 ── */
  // 'boss': 이번 장 지배자 앞으로 · 'chapter': 다음 장으로 · 'final': 최후의 결전으로
  function opJumps() {
    const k = S.scr.k, out = {};
    if (S.phase === 'over' || k === 'battle' || k === 'birth' || k === 'ending') return out;
    if (S.map && k === 'map' && S.map.row < S.map.rows.length - 1) out.boss = '이번 장 지배자 앞으로';
    const nextCh = S.q.find(x => x.k === 'chapter');
    if (nextCh) out.chapter = S.act ? `제${nextCh.act}장으로 건너뛰기` : `청소년기를 건너뛰고 제1장으로`;
    if (S.q.some(x => x.k === 'herald')) out.final = '최후의 결전으로';
    return out;
  }
  function opRefresh() {
    const sc = S.scr;
    if (sc.k === 'ev' && EV[sc.id]) { const E = EV[sc.id], keep = sc.vis; sc.vis = []; E.o.forEach((o, i) => { if (cond(o.q) || opOn('all')) sc.vis.push(i); }); if (!sc.vis.length) sc.vis = keep.length ? keep : [0]; }
    if (sc.k === 'realm') {
      const left = Object.keys(REALMS).filter(r => !S.visited.includes(r));
      if (opOn('realm')) sc.opts = left.filter(r => sc.opts.includes(r)).concat(left.filter(r => !sc.opts.includes(r)));
      else if (sc.opts.length > 3) sc.opts = sc.opts.slice(0, 3);
      sc.leads = realmLeads(sc.opts);
    }
  }
  function opJump(to) {
    if (!S.op || !opJumps()[to]) return false;
    if (to === 'boss') { S.map.row = S.map.rows.length - 1; S.scr = { k: 'map' }; return true; }
    S.map = null; S.hub = null; S.cn = null;
    const stop = to === 'chapter' ? 'chapter' : 'herald';
    // 다음 장 앞에서 고를 세계는 남긴다. 4장을 고르는 일, 결전 앞의 이야기는 건너뛴다
    let i = S.q.findIndex(x => x.k === stop);
    if (to === 'chapter' && i > 0 && S.q[i - 1].k === 'realm') i--;
    S.q = S.q.slice(i);
    if (to === 'final') { S.act = Math.max(S.act, 4); S.age = Math.max(S.age, 24); }
    else if (!S.act) S.age = Math.max(S.age, 17);
    next();
    return true;
  }

  return { pwSwap, opJumps, opJump, opRefresh, start, next, enterEvent, choose, choiceInfo, resDone, enterChapter, pickNode, nodeDone, battleScr, battleEnd, retry, giveUp, pickReward, buy, shopHeal, restOpts, rest, pickRealm, tierAt, endingKey, finishRun, buildMap, pickHub, npcEv, nextArc };
})();
