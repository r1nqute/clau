/* 각성 연대기 — 전투 규칙 (화면과 분리된 순수 계산)
   한 판의 흐름: beginPlayerTurn → (입력) act → enemyTurn → endRound → beginPlayerTurn …
   각 단계는 화면이 차례로 보여 줄 사건 목록을 돌려준다. */
'use strict';

const Battle = (() => {
  const DEBUFF = ['burn', 'poison', 'bleed', 'stun', 'freeze', 'weak', 'brk', 'slow', 'seal', 'fear', 'curse'];
  const BUFF_KEYS = ['regen', 'atk', 'def', 'crit', 'dodge', 'counter', 'shield', 'form', 'domain', 'reflect', 'clone', 'invuln']; // 강탈할 수 있는 것
  const ST_NAME = { burn: '화상', poison: '중독', bleed: '출혈', stun: '기절', freeze: '빙결', weak: '약화', brk: '방어 붕괴', slow: '둔화', seal: '봉인', fear: '공포', curse: '저주', regen: '재생', atk: '공격 강화', def: '방어 강화', crit: '집중', dodge: '회피', counter: '반격', shield: '보호막', decay: '엔트로피', brood: '권속', summon: '소환수', tstop: '시간 정지', reflect: '반사', form: '변신', domain: '영역', clone: '분신', invuln: '무적' };
  const DOT_K = { burn: .3, poison: .22, bleed: .25, curse: .14 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = () => Math.random();
  const R = Math.round;

  // 평범한 주인공이 단계 t에서 갖는 최고 능력치·최대 체력·방어, 차례마다 주는 피해 (자동 대전으로 잰 곡선)
  const expP = t => t <= 6 ? 12 + 15.5 * t : 105 + 6 * (t - 6);
  const expH = t => 160 + 52 * t;
  const expD = t => Math.min(6 + 4.3 * t, 36);
  const expDPR = t => t <= 6 ? Math.max(32, 5 + 79 * t) : 479 + 25 * (t - 6);
  const ADAPT = .35; // 실제 주인공의 힘을 이만큼 따라간다: 강하면 적도 조금 강해지고, 약하면 조금 약해진다
  // 적의 체력 = 주인공이 차례마다 주는 피해 × 버티는 차례 수(종류별, 적의 체력 배율로 나눈 값), 적의 공격 = 주인공 최대 체력의 몇 할
  const KIND_K = { ev: 3.5, mob: 3.45, elite: 3.7, boss: 3.65, herald: 2.3, cosmic: 1.18 };
  const KIND_A = { ev: .065, mob: .075, elite: .09, boss: .125, herald: .12, cosmic: .095 };
  const DIFF = [{ n: '쉬움', hp: .8, atk: .72 }, { n: '보통', hp: 1, atk: 1 }, { n: '어려움', hp: 1.2, atk: 1.25 }];
  function diffOf() { const d = typeof META !== 'undefined' && META.set ? META.set.diff : 1; return DIFF[d ?? 1] || DIFF[1]; }
  function tierBase(t, P, kind) {
    let ph = expH(t), pd = expD(t), adapt = 1;
    if (P) { adapt = (Math.max(5, P.best) / expP(t)) ** ADAPT; ph = ph ** (1 - ADAPT) * Math.max(60, P.maxhp) ** ADAPT; pd = pd ** (1 - ADAPT) * Math.max(1, P.def) ** ADAPT; }
    const early = kind === 'boss' ? clamp(.25 + .07 * t, .3, .75) : 1; // 지배자는 회복·강화·방어 때문에 실제로는 더 오래 버틴다
    const defF = 100 / (100 + 2 * pd);
    return { dpr: expDPR(t) * adapt * early, def: 3 + 4 * t, spd: 6 + 3 * t, atkFor: frac => Math.max(1, (frac * ph / defF - 12) / 2.2) };
  }

  /* ── 효과 문자열 해석 ── */
  function parseFx(fx) {
    const out = [];
    for (const tok of (fx || '').split(/\s+/)) {
      if (!tok) continue;
      let m;
      if ((m = tok.match(/^([a-z]+)@([\d.]+)(?::(\d+))?$/))) out.push({ k: m[1], p: +m[2], d: m[3] ? +m[3] : 1 });
      else if ((m = tok.match(/^(burn|poison|bleed|stun|freeze|weak|brk|slow|seal|fear|curse)(?::(\d+))?$/))) out.push({ k: m[1], p: 1, d: m[2] ? +m[2] : 1 });
      else if ((m = tok.match(/^(summon|form|domain)(?::(\d+))?$/))) out.push({ k: m[1], d: m[2] ? +m[2] : 3 });
      else if ((m = tok.match(/^(atk|def)\+:([\d.]+):(\d+)$/))) out.push({ k: m[1] + 'up', v: +m[2], d: +m[3] });
      else if ((m = tok.match(/^regen:([\d.]+):(\d+)$/))) out.push({ k: 'regen', v: +m[1], d: +m[2] });
      else if ((m = tok.match(/^crit\+([\d.]+)$/))) out.push({ k: 'critp', v: +m[1] });
      else if ((m = tok.match(/^(heal|shield|drain|sac|ad|fixed):([\d.]+)$/))) out.push({ k: m[1], v: +m[2] });
      else if ((m = tok.match(/^(dodge|counter|hits|reflect|clone)(?::(\d+))?$/))) out.push({ k: m[1], v: m[2] ? +m[2] : 1 });
      else if ((m = tok.match(/^(en|lim)\+(\d+)$/))) out.push({ k: m[1], v: +m[2] });
      else if ((m = tok.match(/^bane:(\w+)$/))) out.push({ k: 'bane', v: m[1] });
      else out.push({ k: tok });
    }
    return out;
  }
  const has = (fx, k) => fx.find(f => f.k === k);

  /* ── 유닛 만들기 ── */
  function makeFoe(id, tier, extra = {}, P) {
    const f = FOES[id];
    const b = tierBase(tier, P, f.k), D = diffOf();
    const m = f.m || [1, 1, 1, 1];
    const hp = R(b.dpr * (KIND_K[f.k] || 3.5) * m[0] * D.hp * (extra.hpMul || 1));
    const u = {
      side: 'e', id, n: f.n, t: f.t, k: f.k, e: f.e, tier,
      maxhp: hp, hp, atk: +(b.atkFor(KIND_A[f.k] || .07) * m[1] * D.atk * (extra.atkMul || 1)).toFixed(2), def: R(b.def * m[2]), spd: R(b.spd * m[3]), wil: 10 + tier * 6,
      st: {}, mv: (f.mv || ['공격|a|1||3', '강타|h|1.8||1']).map(s => { const [n, kind, mult, fx, w] = s.split('|'); return { n, kind, m: +mult || 0, fx: fx || '', w: +w || 1 }; }),
      charged: null, revive: f.revive ? 1 : 0, phase: 1
    };
    return u;
  }

  function statOf(S, k) { // 각성·전투 보정 포함
    let v = S.st[k] || 0;
    if (S.aw) v *= 1.15;
    return v;
  }

  function makePlayer(S) {
    const p = {
      side: 'p', n: S.name, maxhp: S.st.hp, hp: clamp(S.cur, 1, S.st.hp),
      str: statOf(S, 'str'), psy: statOf(S, 'psy'), int: statOf(S, 'int'), def: statOf(S, 'def'), spd: statOf(S, 'spd'), wil: statOf(S, 'wil'),
      en: clamp(50 + (S.flags.starten ? 50 : 0), 0, 100), lim: S.aw ? 30 : 0, st: {}, grit: S.born0 && !S.pw.length ? 2 : (S.born0 ? 2 : 1), gritUsed: 0
    };
    p.best = Math.max(p.str, p.psy, p.int);
    if (S.op && S.opf && S.opf.en) { p.en = 100; p.lim = 100; }
    p.els = elCounts(S.pw);
    p.combos = new Set(activeCombos(S.pw).map(c => c.id));
    p.routes = new Set(S.pw.map(x => x.how));
    p.party = typeof battleParty === 'function' ? battleParty().length : 0;
    p.tr = { chill: 0, charge: 0, scan: 0, lastEl: null, lv: {}, relic: {}, past: 0 };
    return p;
  }

  function skillList(S) {
    const list = [{ id: 'atk', n: '기본 공격', m: 1, c: 0, fx: '', t: 'best', basic: 1, d: '에너지 +15' }];
    for (const pw of S.pw) {
      const P = POWERS[pw.id]; if (!P) continue;
      const lv = pw.mas || 1, mas = 1 + .08 * (lv - 1), how = pw.how || 'inn';
      const cost = c => how === 'inn' && c > 0 ? Math.max(5, c - 5) : c;
      const base = { t: P.t, e: P.e, pw: pw.id, how, mas: lv };
      const X = typeof masTech === 'function' ? masTech(pw.id) : null;
      // ★4 개량: 기술 1·2가 '개'로 바뀐다
      const s1 = X && lv >= 4 ? X.s1 : P.s1, s2 = X && lv >= 4 ? X.s2 : P.s2;
      list.push(Object.assign({ id: pw.id + ':1', n: s1.n, m: s1.m * mas, c: cost(s1.c), fx: s1.fx }, base));
      list.push(Object.assign({ id: pw.id + ':2', n: s2.n, m: s2.m * mas, c: cost(s2.c), fx: s2.fx }, base));
      if (X && lv >= 2) list.push(Object.assign({ id: pw.id + ':a', n: X.a.n, m: X.a.m * mas, c: cost(X.a.c), fx: X.a.fx, mt: 2 }, base));
      if (X && lv >= 3) list.push(Object.assign({ id: pw.id + ':b', n: X.b.n, m: X.b.m * mas, c: cost(X.b.c), fx: X.b.fx, mt: 3 }, base));
      if (X && lv >= 5) list.push(Object.assign({ id: pw.id + ':x', n: X.ex.n, m: X.ex.m * mas, c: X.ex.c, fx: X.ex.fx, ex: 1, mt: 5 }, base));
      if (S.aw) list.push(Object.assign({ id: pw.id + ':u', n: P.u.n, m: P.u.m * mas, c: 0, fx: P.u.fx, ult: 1 }, base));
    }
    if (!S.pw.length) {
      const [a, b] = HUMAN_KIT.sk.map(s => { const [n, m, c, ...fx] = s.split('|'); return { n, m: +m, c: +c, fx: fx.join('|') }; });
      const lv = 1 + .1 * (S.humanMas || 0);
      list.push({ id: 'h:1', n: a.n, m: a.m * lv, c: a.c, fx: a.fx, t: 'best', e: 'phys' });
      list.push({ id: 'h:2', n: b.n, m: 0, c: b.c, fx: b.fx, t: 'best', e: 'phys' });
    }
    if (S.aw && (!S.pw.length || S.born0)) { const [n, m, c, ...fx] = HUMAN_KIT.u.split('|'); list.push({ id: 'h:u', n, m: +m * (S.pw.length ? 1 : 1.25), c: 0, fx: fx.join('|'), t: 'best', e: 'phys', ult: 1 }); }
    return list;
  }

  function atkOf(u, t) { // 기술 계열의 능력치. 다른 능력치가 훨씬 높으면 그 85%까지는 끌어다 쓴다
    if (u.side === 'e') return u.atk;
    const best = Math.max(u.str, u.psy, u.int);
    if (t === 'str' || t === 'psy' || t === 'int') return Math.max(u[t], best * .85);
    if (t === 'mix') return Math.max((u.str + u.psy + u.int) / 3 * 1.25, best * .9);
    return best * .92;
  }

  const opF = (B, k) => !!(B.S && B.S.op && B.S.opf && B.S.opf[k]); // OP 모드 규칙

  function newBattle(S, foeId, tier, opts = {}) {
    const p = makePlayer(S);
    const e = makeFoe(foeId, tier, opts, p);
    const B = { p, e, round: 1, over: false, result: null, kind: e.k, opts, intent: null, mech: {}, assistUsed: {}, assistTurn: false, itemsUsed: 0, use: {}, exUsed: {}, S };
    const ent = COSMIC[foeId];
    if (ent) { B.mech.type = ent.mech; B.mech.doom = 12; B.mech.cycle = 0; B.mech.brood = 0; B.mech.decay = 0; B.mech.phaseEl = 'ice'; }
    pickIntent(B);
    return B;
  }

  /* ── 적의 의도 ── */
  function pickIntent(B) {
    const e = B.e;
    if (e.charged) { B.intent = e.charged; return; }
    let pool = e.mv;
    if (e.st.seal) pool = pool.filter(m => m.kind === 'a' || m.kind === 'm') || pool;
    if (e.hp / e.maxhp > .7) pool = pool.filter(m => m.kind !== 'r');
    if (!pool.length) pool = e.mv;
    const tot = pool.reduce((a, m) => a + m.w, 0);
    let r = rnd() * tot;
    for (const m of pool) { r -= m.w; if (r <= 0) { B.intent = m; return; } }
    B.intent = pool[0];
  }

  function intentInfo(B) {
    const m = B.intent, e = B.e;
    if (!m) return { kind: 'a', text: '' };
    if (m.kind === 'c' && !e.charged) return { kind: 'c', text: `힘을 모으고 있다. 다음 차례에 '${m.n}'`, name: m.n };
    const est = m.m > 0 ? estimate(B, e, B.p, m.m * (m.big ? 1 : 1), m.kind === 'c' || m.big ? 1.6 : 1) : 0;
    const label = { a: '공격', h: '강공', m: '연타', d: '약화', b: '강화', r: '회복', c: '대공격' }[m.big ? 'c' : m.kind] || '공격';
    const lv = est ? threat(B, est) : 0;
    return { kind: m.big ? 'c' : m.kind, text: `${label} '${m.n}'` + (lv ? ` · 위협 ${THREAT_N[lv]}` : ''), name: m.n, est, lv };
  }
  const THREAT_N = [null, '약함', '보통', '강함', '매우 강함', '치명적'];
  function threat(B, est) { // 지금 체력에 견준 위협 정도 1~5
    const p = B.p;
    if (p.st.invuln) return 1;
    if (est >= p.hp) return 5;
    const r = est / p.maxhp;
    return r < .08 ? 1 : r < .16 ? 2 : r < .28 ? 3 : 4;
  }

  /* ── 피해 계산 ── */
  function defOf(u) { let d = u.def; if (u.st.brk) d *= .6; return d; }
  function dmgTakenMul(u) { let k = 1; if (u.st.brk) k *= 1.15; if (u.st.freeze) k *= 1.25; if (u.st.def) k *= (1 - u.st.def.v); if (u.st.form) k *= .8; if (u.defending) k *= .4; return k; }
  function dmgDealtMul(u, B) {
    let k = 1; if (u.st.weak) k *= .7; if (u.st.atk) k *= 1 + u.st.atk.v;
    if (u.st.form) k *= 1.3; if (u.st.domain) k *= 1.25;
    if (u.side === 'e' && B && B.mech.brood) k *= 1 + B.mech.brood * .08;
    if (u.side === 'e' && u.phase > 1) k *= 1 + (u.phase - 1) * .1;
    return k;
  }
  function estimate(B, a, d, mult, extra = 1) {
    const raw = (atkOf(a, 'best') * 2.2 + 12) * mult * extra;
    return R(raw * 100 / (100 + 2 * defOf(d)) * dmgDealtMul(a, B) * dmgTakenMul(d));
  }

  function hitRoll(B, a, d, sk, fx, events, mods = NOMOD) {
    // 분신이 대신 맞는다 → 회피 → 몸놀림. 영역 안에서는, 그리고 차원을 베는 공격은 피할 수 없다
    const sure = mods.noEvade;
    if (!sure && d.st.clone && d.st.clone.n > 0) { d.st.clone.n--; if (!d.st.clone.n) delete d.st.clone; events.push({ t: 'miss', who: d.side, k: 'clone' }); return null; }
    const dom = !!a.st.domain;
    if (!dom && !sure && d.st.dodge && d.st.dodge.n > 0) { d.st.dodge.n--; if (!d.st.dodge.n) delete d.st.dodge; events.push({ t: 'miss', who: d.side }); return null; }
    if (!has(fx, 'true') && !dom && !sure) {
      let ev = d.side === 'p' ? clamp(4 + (d.spd - a.spd) * .4, 0, 25) : 3;
      if (d.st.slow) ev *= .5;
      if (d.st.stun || d.st.freeze) ev = 0;
      if (rnd() * 100 < ev) { events.push({ t: 'miss', who: d.side }); return null; }
    }
    const t = sk.t || 'best';
    const base = atkOf(a, t) * 2.2 + 12;
    const hits = (has(fx, 'hits') || {}).v || 1;
    let critCh = a.side === 'p' ? 5 + a.spd * .12 : 5;
    const cp = has(fx, 'critp'); if (cp) critCh += cp.v * 100;
    if (a.st.crit) critCh += a.st.crit.v * 100;
    if (dom) critCh += 20;
    critCh += mods.crit;
    if (a.st.slow) critCh *= .6;
    critCh = clamp(critCh, 0, (cp && cp.v >= 1) || mods.sure ? 100 : 75);
    if (mods.sure) critCh = 100;
    let defv = defOf(d);
    if (has(fx, 'pierce')) defv *= .5;
    if (has(fx, 'true')) defv = 0;
    let mul = sk.m * dmgDealtMul(a, B) * dmgTakenMul(d) * 100 / (100 + 2 * defv) * mods.mul;
    if (has(fx, 'exec') && d.hp / d.maxhp < .3) mul *= 2;
    const bane = has(fx, 'bane'); if (bane && (d.e === bane.v || (bane.v === 'dark' && ['dark', 'cosmic'].includes(d.e)))) mul *= 1.6;
    if (has(fx, 'giant')) mul *= 1 + clamp(d.maxhp / a.maxhp - 1, 0, 1.5);
    if (has(fx, 'luck')) mul *= .4 + rnd() * 2.2;
    if (has(fx, 'rage')) mul *= 1 + .8 * clamp(1 - a.hp / a.maxhp, 0, 1);
    let total = 0, crits = 0;
    for (let i = 0; i < hits; i++) {
      let x = base * mul / hits * (.92 + rnd() * .16);
      if (rnd() * 100 < critCh) { x *= 1.6 + mods.critDmg; crits++; }
      total += x;
    }
    if (has(fx, 'foeatk')) total += (d.side === 'e' ? d.atk : d.best) * 2.2 * sk.m * .5 * 100 / (100 + 2 * defv);
    const fixed = has(fx, 'fixed'); if (fixed) total = 40 + 30 * (B.e.tier || 1);
    total = Math.max(1, R(total));
    if (a.side === 'p' && opF(B, 'ohko')) total = Math.max(total, R(d.hp + (d.st.shield ? d.st.shield.v : 0)));
    return { dmg: total, crit: crits > 0, hits };
  }

  function applyDamage(B, d, amt, events, src, noShield) {
    if (d.side === 'p' && opF(B, 'god')) amt = 0;
    if (d.st.shield && !noShield) {
      const ab = Math.min(d.st.shield.v, amt); d.st.shield.v -= ab; amt -= ab;
      if (d.st.shield.v <= 0) delete d.st.shield;
      if (ab) events.push({ t: 'absorb', who: d.side, v: ab });
    }
    d.hp -= amt;
    if (d.side === 'p') { B.p.lim = clamp(B.p.lim + amt / d.maxhp * 70, 0, 100); }
    if (d.side === 'e' && src === 'p') { B.p.lim = clamp(B.p.lim + 7, 0, 100); }
    return amt;
  }

  function resist(B, d, k) {
    if (d.side === 'p') return rnd() < clamp(d.wil * .004, 0, .5);
    let r = d.k === 'boss' || d.k === 'herald' ? .3 : d.k === 'cosmic' ? .45 : d.k === 'elite' ? .15 : 0;
    if ((k === 'stun' || k === 'freeze') && d.st.immune) return true;
    return rnd() < r;
  }

  function applyStatus(B, a, d, f, events, srcAtk) {
    if (d.side === 'p' && opF(B, 'god')) return;
    if (DEBUFF.includes(f.k)) {
      if (rnd() > f.p) return;
      if (resist(B, d, f.k)) { events.push({ t: 'resist', who: d.side, k: f.k }); return; }
      let v = DOT_K[f.k] ? R((srcAtk * 2.2 + 12) * DOT_K[f.k]) : 0, dur = f.d;
      if (f.k === 'burn' && a.combos && a.combos.has('firestorm')) { v = R(v * 1.3); dur++; } // 열풍
      const cur = d.st[f.k];
      d.st[f.k] = { t: Math.max(cur ? cur.t : 0, dur), v: Math.max(cur ? cur.v || 0 : 0, v) };
      events.push({ t: 'status', who: d.side, k: f.k });
      if (B.mech.type === 'devour' && a.side === 'e') { /* noop */ }
    }
  }

  function applySelf(B, u, f, events, dealt) {
    const S = B.S;
    switch (f.k) {
      case 'heal': { const h = R(u.maxhp * f.v); u.hp = Math.min(u.maxhp, u.hp + h); events.push({ t: 'heal', who: u.side, v: h }); break; }
      case 'shield': { const v = R(u.maxhp * f.v); u.st.shield = { v: (u.st.shield ? u.st.shield.v : 0) + v }; events.push({ t: 'buff', who: u.side, k: 'shield', v }); devour(B, u, 'shield', events); break; }
      case 'atkup': u.st.atk = { t: f.d, v: f.v }; events.push({ t: 'buff', who: u.side, k: 'atk' }); devour(B, u, 'atk', events); break;
      case 'defup': u.st.def = { t: f.d, v: Math.min(.7, f.v) }; events.push({ t: 'buff', who: u.side, k: 'def' }); devour(B, u, 'def', events); break;
      case 'regen': u.st.regen = { t: f.d, v: f.v }; events.push({ t: 'buff', who: u.side, k: 'regen' }); break;
      case 'dodge': u.st.dodge = { n: (u.st.dodge ? u.st.dodge.n : 0) + f.v }; events.push({ t: 'buff', who: u.side, k: 'dodge' }); break;
      case 'counter': u.st.counter = { n: (u.st.counter ? u.st.counter.n : 0) + f.v }; events.push({ t: 'buff', who: u.side, k: 'counter' }); break;
      case 'cleanse': {
        let c = 0; for (const k of DEBUFF) if (u.st[k]) { delete u.st[k]; c++; }
        if (u.side === 'p' && B.mech.decay) { // 엔트로피로 식은 능력치를 되돌린다
          const back = Math.pow(.97, B.mech.decay); for (const s of ['str', 'psy', 'int', 'def', 'spd']) u[s] /= back;
          u.best = Math.max(u.str, u.psy, u.int); B.mech.decay = 0; c++;
        }
        if (c) events.push({ t: 'cleanse', who: u.side }); break;
      }
      case 'form': case 'domain': u.st[f.k] = { t: f.d }; events.push({ t: 'buff', who: u.side, k: f.k }); devour(B, u, f.k, events); break;
      case 'invuln': u.st.invuln = { t: 2 }; events.push({ t: 'buff', who: u.side, k: 'invuln' }); break;
      case 'reflect': case 'clone': u.st[f.k] = { n: (u.st[f.k] ? u.st[f.k].n : 0) + f.v }; events.push({ t: 'buff', who: u.side, k: f.k }); break;
      case 'rewind': { // 지난 적 차례에 잃은 만큼 되돌리고 상태 이상을 지운다
        const h = Math.max(R(u.maxhp * .1), u.side === 'p' ? B.lastTaken || 0 : 0);
        u.hp = Math.min(u.maxhp, u.hp + h); events.push({ t: 'heal', who: u.side, v: h, k: 'rewind' });
        applySelf(B, u, { k: 'cleanse' }, events); break;
      }
      case 'drain': if (dealt) { const h = R(dealt * f.v); u.hp = Math.min(u.maxhp, u.hp + h); events.push({ t: 'heal', who: u.side, v: h }); } break;
      case 'sac': { const l = R(u.maxhp * f.v); u.hp = Math.max(1, u.hp - l); events.push({ t: 'sac', who: u.side, v: l }); break; }
      case 'en': if (u.side === 'p') { u.en = clamp(u.en + f.v, 0, 100); events.push({ t: 'en', v: f.v }); } break;
      case 'lim': if (u.side === 'p') { u.lim = clamp(u.lim + f.v, 0, 100); } break;
      case 'gold': if (u.side === 'p' && S) { const g = 10 + Math.floor(rnd() * 30); S.gold += g; events.push({ t: 'gold', v: g }); } break;
      case 'critp': if (!dealt && dealt !== 0) break; break;
      case 'brood': B.mech.brood++; events.push({ t: 'mech', text: `티아마트가 괴물을 낳았다. 권속 ${B.mech.brood}` }); break;
    }
  }
  function devour(B, u, k, events) {
    if (B.mech.type === 'devour' && u.side === 'p' && rnd() < .45) {
      if (k === 'shield') delete u.st.shield; else delete u.st[k];
      const h = R(B.e.maxhp * .03); B.e.hp = Math.min(B.e.maxhp, B.e.hp + h);
      events.push({ t: 'mech', text: `아포피스가 ${ST_NAME[k]}을(를) 삼켰다!` }, { t: 'heal', who: 'e', v: h });
    }
  }

  /* ── 능력의 특색: 원소·얻은 길·공명·상성 ── */
  const NOMOD = { mul: 1, crit: 0, critDmg: 0, noEvade: false, noShield: false, sure: false };
  const isPw = (a, sk) => a.side === 'p' && sk.e && !sk.basic && !sk.ally;
  function affinity(sk, e) { return sk && sk.e && !sk.basic ? affMul(sk.e, e.e) : 1; }
  function trMods(B, a, d, sk) {
    if (!isPw(a, sk)) return NOMOD;
    const m = Object.assign({}, NOMOD), T = a.tr, el = sk.e;
    m.mul *= affMul(el, d.e);
    if (el === 'fire' && d.st.burn) m.mul *= 1.25;
    if (el === 'thunder') m.mul *= 1 + .12 * T.charge;
    if (el === 'light') m.crit += 6;
    if (el === 'space') { m.noEvade = true; m.noShield = true; }
    if (el === 'tech') m.mul *= 1 + .05 * T.scan;
    if (el === 'phys') { m.crit += 10; m.critDmg += .25; }
    if (a.combos.has('pure') && a.els[el] >= 2) m.mul *= 1.1;
    if (a.combos.has('twilight')) m.crit += 10;
    if (a.combos.has('thermal') && ((el === 'fire' && (d.st.freeze || T.chill)) || (el === 'ice' && d.st.burn))) m.mul *= 1.4;
    switch (sk.how) {
      case 'fruit': m.mul *= d.e === 'water' ? .8 : 1.15; break;
      case 'pact': if (d.hp / d.maxhp < .35) m.mul *= 1.4; break;
      case 'relic': if (!T.relic[sk.pw]) m.sure = true; break;
      case 'train': m.mul *= 1 + .04 * ((sk.mas || 1) - 1); break;
      case 'mut': m.mul *= .8 + rnd() * .6; break;
      case 'bond': m.mul *= 1 + .05 * Math.min(5, a.party); break;
      case 'stone': m.mul *= 1.15 * (['cosmic', 'herald'].includes(d.k) ? 1.2 : 1); break;
      case 'sys': m.mul *= 1 + .04 * (T.lv[sk.pw] || 0); break;
      case 'blood': m.mul *= 1 + .5 * clamp(1 - a.hp / a.maxhp, 0, 1); break;
      case 'graft': m.mul *= 1.2; break;
    }
    return m;
  }
  function healP(p, frac, events, k) { const h = R(p.maxhp * frac); if (h <= 0 || p.hp >= p.maxhp) return; p.hp = Math.min(p.maxhp, p.hp + h); events.push({ t: 'heal', who: 'p', v: h, k }); }
  // 기술을 쓴 뒤의 특성. r: 맞았으면 피해 결과, dealt: 실제로 준 피해
  function trAfter(B, a, d, sk, r, dealt, events, self) {
    if (!isPw(a, sk)) return;
    const T = a.tr, el = sk.e, hit = !!r && dealt > 0;
    if (el === 'ice' && hit && d.hp > 0) {
      T.chill += a.combos.has('permafrost') ? 2 : 1;
      if (T.chill >= 3) {
        T.chill = 0;
        if (d.st.freeze || resist(B, d, 'freeze')) events.push({ t: 'trait', who: d.side, n: '냉기', text: '냉기가 흩어졌다' });
        else { d.st.freeze = { t: 1, v: 0 }; events.push({ t: 'trait', who: d.side, n: '빙결', text: '쌓인 냉기에 적이 얼어붙었다' }); }
      }
    }
    if (el === 'water') healP(a, .03, events, 'flow');
    if (el === 'wind' && !a.st.dodge && rnd() < .35) { a.st.dodge = { n: 1 }; events.push({ t: 'trait', who: 'p', n: '순풍', text: '바람이 몸을 감싼다. 다음 공격을 흘려 낸다' }); }
    if (el === 'earth') { const v = R(a.maxhp * .05); a.st.shield = { v: (a.st.shield ? a.st.shield.v : 0) + v }; events.push({ t: 'buff', who: 'p', k: 'shield', v, quiet: 1 }); }
    if (el === 'nature' && !(a.st.regen && a.st.regen.v >= .03)) a.st.regen = { t: 3, v: .03 };
    if (el === 'light' && r && r.crit) healP(a, .05, events, 'light');
    if (el === 'dark' && dealt) { const h = R(dealt * .08); if (h > 0 && a.hp < a.maxhp) { a.hp = Math.min(a.maxhp, a.hp + h); events.push({ t: 'heal', who: 'p', v: h, k: 'drain' }); } }
    if (el === 'mind' && hit && d.hp > 0 && !d.st.weak && rnd() < .25) { events.push({ t: 'trait', who: d.side, n: '정신 압박', text: '적의 마음이 흔들린다' }); applyStatus(B, a, d, { k: 'weak', p: 1, d: 2 }, events, 0); }
    if (el === 'cosmic' && hit && d.hp > 0) {
      const x = Math.max(1, R(Math.min(d.maxhp * .015, 30 + 25 * (d.tier || 1))));
      dealt += applyDamage(B, d, x, events, 'p'); events.push({ t: 'dmg', who: d.side, v: x, grav: 1 });
    }
    if (el === 'tech' && hit) T.scan = Math.min(5, T.scan + 1);
    if (a.combos.has('shock') && el === 'thunder' && hit && d.hp > 0 && rnd() < .18) applyStatus(B, a, d, { k: 'stun', p: 1, d: 1 }, events, 0);
    if (a.combos.has('stardust') && hit) a.lim = clamp(a.lim + 4, 0, 100);
    switch (sk.how) {
      case 'div': if (a.hp < a.maxhp * .5) { events.push({ t: 'trait', who: 'p', n: '가호', text: '신의 가호가 상처를 메운다' }); healP(a, .07, events); } break;
      case 'relic': if (!self && !T.relic[sk.pw]) { T.relic[sk.pw] = 1; if (r) events.push({ t: 'trait', who: 'p', n: '각인', text: '유물의 각인이 빛났다' }); } break;
      case 'inh': a.lim = clamp(a.lim + 8, 0, 100); break;
      case 'sys': if ((T.lv[sk.pw] || 0) < 5) { T.lv[sk.pw] = (T.lv[sk.pw] || 0) + 1; events.push({ t: 'trait', who: 'p', n: `레벨 ${T.lv[sk.pw] + 1}`, text: '' }); } break;
      case 'steal': if (hit && rnd() < .35) { const k = BUFF_KEYS.find(k => d.st[k]); if (k) { a.st[k] = d.st[k]; delete d.st[k]; events.push({ t: 'trait', who: 'p', n: '강탈', text: `적의 ${ST_NAME[k]}을(를) 빼앗았다` }); } } break;
      case 'curse': if (hit && d.hp > 0 && rnd() < .3) applyStatus(B, a, d, { k: 'curse', p: 1, d: 2 }, events, atkOf(a, sk.t)); { const l = R(a.maxhp * .02); a.hp = Math.max(1, a.hp - l); } break;
      case 'graft': if (rnd() < .15) { a.en = Math.max(0, a.en - 10); events.push({ t: 'trait', who: 'p', n: '거부 반응', text: '몸이 힘을 거부한다. 에너지가 샜다' }); } break;
    }
  }
  // 전투를 시작할 때 한 번
  function startTraits(B, events) {
    const p = B.p, R0 = p.routes || new Set();
    if (R0.has('tech')) { p.en = clamp(p.en + 15, 0, 100); }
    if (p.combos.has('overcharge')) { p.en = clamp(p.en + 20, 0, 100); events.push({ t: 'trait', who: 'p', n: '과충전', text: '몸에 전류가 넘친다' }); }
    if (R0.has('food')) healP(p, .08, events);
    if (R0.has('dream')) { p.st.dodge = { n: (p.st.dodge ? p.st.dodge.n : 0) + 1 }; events.push({ t: 'trait', who: 'p', n: '몽중', text: '꿈결처럼 몸이 가볍다' }); }
    if (p.combos.has('breath')) { p.st.regen = { t: 4, v: .04 }; events.push({ t: 'trait', who: 'p', n: '대지의 숨결', text: '발밑에서 풀이 돋는다' }); }
  }

  /* ── 한 번의 행동 ── */
  function perform(B, a, d, sk, events, opts = {}) {
    const fx = parseFx(sk.fx);
    const isSelf = has(fx, 'self') || sk.m <= 0;
    events.push({ t: 'use', who: a.side, n: sk.n, ult: sk.ult, kind: sk.kind, e: sk.e, aff: !isSelf && isPw(a, sk) ? affMul(sk.e, d.e) : 1 });
    if (a.side === 'p' && !sk.ally) { // 번개는 이어 쓸수록 전하가 쌓인다. 다른 기술을 쓰면 흩어진다
      const T = a.tr;
      if (sk.e === 'thunder' && !sk.basic) T.charge = T.lastEl === 'thunder' ? Math.min(3, T.charge + 1) : 0;
      T.lastEl = sk.basic ? 'basic' : sk.e || null;
    }
    const mods = isSelf ? NOMOD : trMods(B, a, d, sk);
    let dealt = 0, r = null;
    if (!isSelf && (d.st.invuln || (d.side === 'p' && opF(B, 'god')))) events.push({ t: 'miss', who: d.side, k: 'invuln' });
    else if (!isSelf) {
      r = hitRoll(B, a, d, sk, fx, events, mods);
      if (r && d.st.reflect && d.st.reflect.n > 0 && !mods.noEvade) { // 반사: 피해를 그대로 돌려준다
        d.st.reflect.n--; if (!d.st.reflect.n) delete d.st.reflect;
        applyDamage(B, a, r.dmg, events, d.side);
        events.push({ t: 'reflect', who: a.side, v: r.dmg });
        r = null;
      } else if (r) {
        dealt = applyDamage(B, d, r.dmg, events, a.side, mods.noShield);
        events.push({ t: 'dmg', who: d.side, v: r.dmg, crit: r.crit, hits: r.hits, sure: mods.sure });
        if (a.side === 'p' && B.mech.type === 'doom' && r.dmg >= d.maxhp * .07) { B.mech.doom++; events.push({ t: 'mech', text: '강한 일격이 아자토스의 각성을 늦췄다. 남은 시간 +1' }); }
        if (a.side === 'p' && B.mech.brood && r.hits > 1) { const rm = Math.min(B.mech.brood, r.hits - 1); B.mech.brood -= rm; if (rm) events.push({ t: 'mech', text: `연타가 권속 ${rm}을(를) 쓸어냈다` }); }
        if (a.side === 'p' && B.mech.charging) { B.mech.chargeDmg += r.dmg; }
        if (has(fx, 'echo') && d.hp > 0) { // 메아리: 같은 공격이 절반 힘으로 한 번 더
          const x = Math.max(1, R(r.dmg * .5)); dealt += applyDamage(B, d, x, events, a.side);
          events.push({ t: 'dmg', who: d.side, v: x, echo: 1 });
        }
        const atkv = atkOf(a, sk.t || 'best');
        for (const f of fx) applyStatus(B, a, d, f, events, atkv);
        // 반격
        if (d.st.counter && d.st.counter.n > 0 && d.hp > 0) {
          d.st.counter.n--; if (!d.st.counter.n) delete d.st.counter;
          const c = Math.max(1, R(r.dmg * .6)); applyDamage(B, a, c, events, d.side);
          events.push({ t: 'counter', who: a.side, v: c });
        }
      }
    } else {
      const atkv = atkOf(a, sk.t || 'best');
      for (const f of fx) if (DEBUFF.includes(f.k)) applyStatus(B, a, d, f, events, atkv);
    }
    for (const f of fx) {
      if (DEBUFF.includes(f.k)) continue;
      if (f.k === 'critp' && isSelf) { a.st.crit = { t: 2, v: f.v }; events.push({ t: 'buff', who: a.side, k: 'crit' }); continue; }
      if (f.k === 'summon') { a.st.summon = { t: f.d, ty: sk.t || 'best', n: sk.n }; events.push({ t: 'buff', who: a.side, k: 'summon' }); continue; }
      if (f.k === 'tstop') { timeStop(B, d, events); continue; }
      if (f.k === 'rob') { robBuffs(B, a, d, events); continue; }
      applySelf(B, a, f, events, dealt);
    }
    trAfter(B, a, d, sk, r, dealt, events, isSelf);
    return dealt;
  }

  function timeStop(B, d, events) { // 저항할 수 없지만, 한 번 멈춘 적은 한동안 다시 멈추지 않는다
    if (d.st.immune || d.st.tstop) { events.push({ t: 'resist', who: d.side, k: 'tstop' }); return; }
    d.st.tstop = { on: 1 }; events.push({ t: 'status', who: d.side, k: 'tstop' });
  }
  function robBuffs(B, a, d, events) {
    let n = 0;
    for (const k of BUFF_KEYS) if (d.st[k]) { a.st[k] = d.st[k]; delete d.st[k]; n++; }
    events.push({ t: 'rob', who: a.side, n });
  }
  function summonStrike(B, ev) { // 소환수는 내 행동마다 따라서 덤빈다
    const p = B.p, e = B.e, s = p.st.summon;
    if (!s || e.hp <= 0 || B.over) return;
    ev.push({ t: 'sum', n: s.n });
    const r = hitRoll(B, p, e, { m: .45, t: s.ty }, [], ev);
    if (!r) return;
    applyDamage(B, e, r.dmg, ev, 'p');
    ev.push({ t: 'dmg', who: 'e', v: r.dmg, crit: r.crit, hits: 1 });
  }

  /* ── 차례 진행 ── */
  function dot(B, u, events) { // 차례 시작: 지속 피해·회복
    if (u.side === 'p' && opF(B, 'god')) return;
    for (const k of ['burn', 'poison', 'bleed', 'curse']) if (u.st[k]) {
      let v = u.st[k].v || 5;
      if (u.side === 'e' && (u.k === 'boss' || u.k === 'cosmic' || u.k === 'herald')) v = R(v * .8);
      u.hp -= v; events.push({ t: 'dot', who: u.side, k, v });
      if (k === 'curse') u.st.curse.v = R((u.st.curse.v || 5) * 1.5); // 저주는 갈수록 깊어진다
    }
    if (u.st.regen) { const h = R(u.maxhp * u.st.regen.v); u.hp = Math.min(u.maxhp, u.hp + h); events.push({ t: 'heal', who: u.side, v: h }); }
    if (u.side === 'p' && B.mech.type === 'phase' && B.mech.phaseEl === 'fire') { const v = R(u.maxhp * .04); u.hp -= v; events.push({ t: 'dot', who: 'p', k: 'burn', v }); }
  }
  function decay(u) { // 차례 끝: 지속 시간 감소
    for (const k of Object.keys(u.st)) {
      const s = u.st[k];
      if (s && typeof s.t === 'number') { s.t--; if (s.t <= 0) delete u.st[k]; }
    }
  }


  function beginPlayerTurn(B) {
    const ev = [], p = B.p;
    p.defending = false;
    if (opF(B, 'god')) { p.hp = p.maxhp; for (const k of DEBUFF) delete p.st[k]; }
    if (opF(B, 'en')) { p.en = 100; p.lim = 100; }
    const stunned = p.st.stun || p.st.freeze;
    const scared = p.st.fear && rnd() < .3;
    dot(B, p, ev);
    if (!B.started) { B.started = 1; startTraits(B, ev); }
    let regen = 15;
    if (p.combos && p.combos.has('horizon')) regen += 6;
    if (B.mech.type === 'phase' && B.mech.phaseEl === 'ice') regen = Math.round(regen * .55);
    p.en = clamp(p.en + regen, 0, 100);
    B.assistTurn = false;
    B.pSkip = false;
    if (p.hp <= 0) { playerDown(B, ev); if (B.over) return ev; }
    if (stunned) { ev.push({ t: 'skip', who: 'p', k: p.st.freeze ? 'freeze' : 'stun' }); delete p.st.stun; delete p.st.freeze; B.pSkip = true; decay(p); }
    else if (scared) { ev.push({ t: 'skip', who: 'p', k: 'fear' }); B.pSkip = true; decay(p); }
    return ev;
  }

  function act(B, action) {
    const ev = [], p = B.p, e = B.e;
    if (B.over) return ev;
    if (action.type === 'skill') {
      const sk = action.sk;
      if (p.st.seal && !sk.basic && !sk.ult) return ev;
      if (sk.ex && B.exUsed && B.exUsed[sk.id]) return ev; // 극의는 전투마다 한 번
      if (sk.ult) { if (p.lim < 100) return ev; p.lim = 0; }
      else if (p.en < sk.c) return ev;
      else p.en -= sk.c;
      if (sk.basic) p.en = clamp(p.en + 15, 0, 100);
      if (sk.ex) (B.exUsed = B.exUsed || {})[sk.id] = 1;
      if (!sk.basic) { B.use = B.use || {}; const k = sk.pw || 'h'; B.use[k] = (B.use[k] || 0) + 1; }
      perform(B, p, e, sk, ev);
    } else if (action.type === 'defend') {
      p.defending = true; p.en = clamp(p.en + 20, 0, 100); p.lim = clamp(p.lim + 10, 0, 100);
      ev.push({ t: 'defend', who: 'p' });
    } else if (action.type === 'item') {
      const it = ITEMS[action.id];
      ev.push({ t: 'use', who: 'p', n: it.n, item: 1 });
      const fx = parseFx(it.fx);
      if (has(fx, 'fixed')) { const v = R(40 + 30 * (e.tier || 1)); applyDamage(B, e, v, ev, 'p'); ev.push({ t: 'dmg', who: 'e', v }); }
      for (const f of fx) if (f.k !== 'fixed') applySelf(B, p, f, ev, 0);
    } else if (action.type === 'flee') {
      const ch = clamp(.5 + (p.spd - e.spd) * .01, .2, .9);
      if (rnd() < ch) { ev.push({ t: 'flee' }); B.over = true; B.result = 'flee'; return ev; }
      ev.push({ t: 'fleefail' });
    }
    if (e.hp > 0 && p.hp > 0) summonStrike(B, ev);
    if (e.hp <= 0) foeDown(B, ev);
    if (p.hp <= 0 && !B.over) playerDown(B, ev);
    decay(p);
    if (opF(B, 'en')) { p.en = 100; p.lim = 100; }
    return ev;
  }

  // OP 모드: 즉시 승리
  function opWin(B) {
    const ev = [], e = B.e;
    if (B.over || !(B.S && B.S.op)) return ev;
    const v = Math.max(1, R(e.hp));
    e.hp = 0; e.revive = 0; if (e.k === 'cosmic') e.phase = 3;
    ev.push({ t: 'mech', text: 'OP 모드 · 즉시 승리' }, { t: 'dmg', who: 'e', v, crit: true });
    B.over = true; B.result = 'win'; ev.push({ t: 'win' });
    return ev;
  }

  function assist(B, ally) {
    const ev = [], p = B.p, e = B.e;
    if (B.assistUsed[ally] || B.assistTurn || B.over) return ev;
    const A = ALLIES[ally]; B.assistUsed[ally] = 1; B.assistTurn = true;
    const [n, fxs] = A.as;
    const fx = parseFx(fxs);
    const ad = has(fx, 'ad');
    const sk = { ally: 1, n: `${A.n.split(' ').pop()} · ${n}`, m: ad ? ad.v : 0, fx: fxs.replace(/ad:[\d.]+/, '').trim() + (ad ? '' : ' self'), t: 'best' };
    ev.push({ t: 'assist', ally, n: A.n });
    perform(B, p, e, sk, ev);
    if (e.hp <= 0) foeDown(B, ev);
    return ev;
  }

  // 동료 자동 지원: 지금 부르기 알맞은 동료 한 명을 고른다 (없으면 null)
  // 다쳤으면 치유, 큰 공격이 오면 방어, 강한 적에게는 약화와 공격을 아끼지 않는다
  function asKind(fxs) { return /heal:/.test(fxs) ? 'heal' : /ad:/.test(fxs) ? 'dmg' : /shield:|dodge:|counter:/.test(fxs) ? 'guard' : 'debuff'; }
  function pickAssist(B, party) {
    if (!B || B.over || B.assistTurn || B.pSkip) return null;
    const p = B.p, e = B.e, free = party.filter(a => ALLIES[a] && !B.assistUsed[a]);
    if (!free.length) return null;
    const by = k => free.filter(a => asKind(ALLIES[a].as[1]) === k);
    const adOf = a => +((ALLIES[a].as[1].match(/ad:([\d.]+)/) || [])[1] || 0);
    const hpR = p.hp / p.maxhp, eR = e.hp / e.maxhp, I = intentInfo(B), big = I.kind === 'c' || (I.lv || 0) >= 3;
    const heal = by('heal'), guard = by('guard'), dmg = by('dmg'), deb = by('debuff'), tough = e.k !== 'mob';
    if (hpR <= .5 && heal.length) return heal[0];
    if ((big || hpR <= .35) && guard.length) return guard[0];
    if (deb.length && eR > .4 && (tough || B.round <= 1)) return deb[0];
    if (dmg.length && (tough || eR > .35)) return dmg.sort((a, b) => adOf(b) - adOf(a))[0];
    return null;
  }

  function enemyTurn(B) {
    const ev = [], e = B.e;
    if (B.over) return ev;
    const hp0 = B.p.hp;
    enemyAct(B, ev);
    B.lastTaken = Math.max(0, hp0 - B.p.hp);
    decay(e);
    return ev;
  }
  function enemyAct(B, ev) {
    const p = B.p, e = B.e;
    const stunned = e.st.stun || e.st.freeze;
    const scared = e.st.fear && rnd() < .3;
    dot(B, e, ev);
    if (e.hp <= 0) { foeDown(B, ev); if (B.over) return; }
    if (B.mech.charging) {
      B.mech.charging = false;
      if (B.mech.chargeDmg >= e.maxhp * .12) { ev.push({ t: 'mech', text: '오메가의 포식이 끊겼다!' }); e.charged = null; return; }
    }
    if (e.st.tstop) { delete e.st.tstop; ev.push({ t: 'skip', who: 'e', k: 'tstop' }); e.st.immune = { t: 3 }; return; }
    if (stunned) { ev.push({ t: 'skip', who: 'e', k: e.st.freeze ? 'freeze' : 'stun' }); delete e.st.stun; delete e.st.freeze; e.st.immune = { t: 3 }; e.charged = null; return; }
    if (scared) { ev.push({ t: 'skip', who: 'e', k: 'fear' }); return; }
    let m = B.intent;
    if (m.kind === 'c' && !e.charged) {
      e.charged = { n: m.n, kind: 'h', m: m.m, fx: m.fx, w: 0, big: 1 };
      ev.push({ t: 'charge', who: 'e', n: m.n });
      if (B.mech.type === 'charge') { B.mech.charging = true; B.mech.chargeDmg = 0; ev.push({ t: 'mech', text: '오메가가 항성을 삼키려 한다. 다음 차례까지 큰 피해를 주면 끊을 수 있다!' }); }
      return;
    }
    if (e.charged && m === e.charged) e.charged = null;
    const selfish = m.kind === 'b' || ((m.kind === 'r' || m.kind === 'd') && !m.m);
    const sk = { n: m.n, m: selfish ? 0 : m.m * (m.big ? 1.6 : 1), fx: m.fx + (selfish ? ' self' : ''), t: 'best', kind: m.kind };
    perform(B, e, p, sk, ev);
    if (e.hp <= 0 && !B.over) foeDown(B, ev); // 반격·반사로 쓰러질 수 있다
    if (p.hp <= 0 && !B.over) playerDown(B, ev);
  }

  function endRound(B) {
    const ev = [], p = B.p, e = B.e;
    if (B.over) return ev;
    B.round++;
    const M = B.mech;
    if (M.type === 'doom') {
      M.doom--; ev.push({ t: 'mech', text: `아자토스의 각성까지 ${M.doom}` });
      if (M.doom <= 0) { const v = R(p.maxhp * 1.5); applyDamage(B, p, v, ev, 'e'); ev.push({ t: 'mech', text: '우주가 깨어난다…!' }, { t: 'dmg', who: 'p', v }); M.doom = 8; if (p.hp <= 0) playerDown(B, ev); }
    } else if (M.type === 'invert' && B.round % 3 === 0) {
      const ks = ['str', 'psy', 'int'].sort((a, b) => p[a] - p[b]);
      const lo = ks[0], hi = ks[2]; const t = p[lo]; p[lo] = p[hi]; p[hi] = t; p.best = Math.max(p.str, p.psy, p.int);
      ev.push({ t: 'mech', text: '카오스가 법칙을 뒤틀었다. 가장 강한 힘과 가장 약한 힘이 뒤바뀐다!' });
    } else if (M.type === 'phase' && B.round % 2 === 0) {
      M.phaseEl = M.phaseEl === 'ice' ? 'fire' : 'ice';
      ev.push({ t: 'mech', text: M.phaseEl === 'fire' ? '무스펠의 불꽃이 밀려온다. 매 차례 화상을 입는다.' : '니플헤임의 서리가 내려앉는다. 에너지 회복이 줄어든다.' });
    } else if (M.type === 'brood' && B.round % 2 === 0) {
      M.brood++; ev.push({ t: 'mech', text: `티아마트가 괴물을 낳았다. 권속 ${M.brood} (연타로 쓸어낼 수 있다)` });
    } else if (M.type === 'charge' && B.round % 4 === 0 && !e.charged) {
      const big = e.mv.find(m => m.kind === 'c'); if (big) { B.intent = big; }
    } else if (M.type === 'decay') {
      M.decay = Math.min(10, M.decay + 1);
      const k = 1 - .03;
      for (const s of ['str', 'psy', 'int', 'def', 'spd']) p[s] *= k;
      p.best = Math.max(p.str, p.psy, p.int);
      ev.push({ t: 'mech', text: `엔트로피가 당신을 식힌다. 모든 능력치가 조금씩 떨어진다 (누적 ${M.decay}, 정화로 되돌린다)` });
    }
    if (!(M.type === 'charge' && B.intent && B.intent.kind === 'c' && B.round % 4 === 0)) pickIntent(B);
    return ev;
  }

  function foeDown(B, ev) {
    const e = B.e;
    if (e.k === 'cosmic' && e.phase < 3) {
      e.phase++; e.hp = R(e.maxhp * (e.phase === 2 ? .8 : .7)); e.st = {}; e.charged = null;
      ev.push({ t: 'phase', n: e.phase });
      const p = B.p, h = R(p.maxhp * .25);
      p.hp = Math.min(p.maxhp, p.hp + h); p.lim = clamp(p.lim + 40, 0, 100);
      ev.push({ t: 'mech', text: '지금까지 만난 이들의 목소리가 들린다. 체력이 돌아오고 리미트가 차오른다' }, { t: 'heal', who: 'p', v: h });
      if (B.mech.type === 'doom') B.mech.doom = Math.max(B.mech.doom, 10);
      return;
    }
    if (e.revive && !B.S.items.needle) { e.revive = 0; e.hp = R(e.maxhp * .5); ev.push({ t: 'revive', who: 'e' }); return; }
    B.over = true; B.result = 'win'; ev.push({ t: 'win' });
  }

  function playerDown(B, ev) {
    const p = B.p, S = B.S;
    if (opF(B, 'god')) { p.hp = p.maxhp; return true; }
    // 각성: 강적 이상과의 싸움에서 쓰러지기 직전
    if (!S.aw && S.awEligible && ['elite', 'boss', 'herald', 'ev'].includes(B.e.k) && rnd() < clamp(.55 + p.wil * .005, 0, .9)) {
      S.aw = true; p.hp = R(p.maxhp * .45); p.lim = 100;
      for (const k of ['str', 'psy', 'int', 'def', 'spd', 'wil']) p[k] *= 1.15;
      p.best = Math.max(p.str, p.psy, p.int);
      ev.push({ t: 'awaken' }); B.awakenedNow = true; return true;
    }
    if (p.routes && p.routes.has('past') && !p.tr.past) { // 회귀자의 기억: 전투마다 한 번
      p.tr.past = 1; p.hp = R(p.maxhp * .25); ev.push({ t: 'trait', who: 'p', n: '회귀', text: '쓰러지는 순간을 되감았다. 이번엔 피할 수 있다', big: 1 }); return true;
    }
    if (p.gritUsed < p.grit && (S.born0 || rnd() < clamp(.15 + p.wil * .005, 0, .5))) {
      p.gritUsed++; p.hp = 1; ev.push({ t: 'grit', born0: S.born0 }); return true;
    }
    if (S.items.phoenix) { S.items.phoenix--; if (!S.items.phoenix) delete S.items.phoenix; p.hp = R(p.maxhp * .3); ev.push({ t: 'phoenix' }); return true; }
    p.hp = 0; B.over = true; B.result = 'lose'; ev.push({ t: 'lose' });
    return false;
  }

  return { pickAssist, opWin, newBattle, beginPlayerTurn, act, assist, enemyTurn, endRound, intentInfo, skillList, parseFx, tierBase, ST_NAME, DEBUFF, estimate, makeFoe, affinity, DIFF };
})();
