'use strict';
// 싸움의 규칙. 화면은 모른다. 무슨 일이 일어났는지를 사건 목록으로 돌려주면 js/fight.js가 보여 준다.
(function () {
  const B = window.B;

  // ───── 버릇: 매듭이 하나 조여질 때마다 하나씩 깨어난다 ─────
  B.HABIT = {
    ear: { n: '귀가 밝다', t: '한 턴에 네 장째부터는 카드를 낼 때마다 되받아친다.' },
    fast: { n: '발이 빠르다', t: '공격이 한 번 더 온다.' },
    mute: { n: '발소리가 없다', t: '무엇을 하려는지 보이지 않는다.' },
    mind: { n: '잊지 않는다', t: '한 턴에 같은 갈래를 두 번째 맞으면 절반만 아파한다.' },
    gap: { n: '틈을 지난다', t: '공격의 절반이 막이를 지나쳐 온다.' },
    cry: { n: '운다', t: '두 턴마다 우리를 떨게 한다.' },
    eat: { n: '이름을 먹는다', t: '우리가 다친 만큼의 절반을 되찾는다.' },
    hard: { n: '딱딱하다', t: '턴마다 막이를 두른다.' },
    cold: { n: '차갑다', t: '턴마다 손에 든 카드 한 장을 얼린다. 언 카드는 숨이 하나 더 든다.' },
    tide: { n: '밀물', t: '턴이 지날수록 공격이 세진다.' },
    echo: { n: '되울린다', t: '카드 한 장으로 크게 맞으면 일부를 돌려준다.' },
    hush: { n: '고요를 부른다', t: '세 턴마다 소리 카드를 막는다.' }
  };

  const X = B.BEATX;
  B.HAND = 5; B.HANDMAX = 8; B.BREATH = 3; B.BELLEVERY = 4;

  B.Fight = class {
    // team: [{id, pow, hp, n}] 다섯. foe: js/foes.js의 한 줄
    constructor(o) {
      const F = this, d = o.foe;
      F.rnd = o.rnd || Math.random; F.team = o.team; F.def = d; F.k = o.k || (1 + 0.07 * ((d.lv || 1) - 1));
      F.maxhp = Math.round(o.team.reduce((a, m) => a + m.hp, 0)); F.hp = F.maxhp; F.wall = 0; F.me = {};
      F.avg = o.team.reduce((a, m) => a + m.pow, 0) / o.team.length;
      F.knots = d.knots || 1; F.knot = d.known || 0; F.seg = Math.round(d.hp * F.k); F.fhp = F.seg; F.fwall = 0; F.st = {}; F.habits = (d.habits || []).slice(); F.pstep = 0;
      F.turn = 0; F.breath = 0; F.bell = B.BELLEVERY; F.bellNow = false; F.over = null; F.ev = []; F.wait = []; F.uid = 0; F.lit = 0; F.hurt = 0; F.hurtNow = 0; F.eaten = [];
      F.stat = { dmg: 0, taken: 0, best: 0, storm: 0 };
      F.pile = []; F.hand = []; F.disc = []; F.gone = [];
      o.team.forEach((m, i) => { for (const k of [0, 1, 'u']) F.pile.push({ u: ++F.uid, who: m.id, k, slot: i + 1, up: 0, held: 0, off: 0 }); });
      F.pile = B.shuffle(F.pile, F.rnd);
      F.intent = F.nextMove();
    }
    say(e, o) { const F = this; F.ev.push(Object.assign({ e, s: { hp: F.hp, wall: F.wall, fhp: F.fhp, fwall: F.fwall, knot: F.knot, breath: F.breath, bell: F.bell, now: F.bellNow } }, o || {})); }   // s: 그 순간의 눈금
    flush() { const r = this.ev; this.ev = []; return r; }
    mem(id) { return this.team.find(m => m.id === id); }
    has(h) { return this.habits.includes(h); }

    // ───── 상대의 다음 움직임 ─────
    nextMove() {
      const F = this, d = F.def, L = (F.knot >= F.knots / 2 && d.moves2) || d.moves, m = L[F.pstep++ % L.length];
      return Object.assign({}, m);
    }
    // 지금 보이는 공격의 크기(한 번에). 버릇과 종때를 모두 셈한 값
    blow(m) {
      const F = this; m = m || F.intent; if (!m || m.m !== 'a') return 0;
      let v = F.def.atk * m.v * F.k; if (F.has('tide')) v *= 1 + Math.min(1, F.turn * 0.05);
      if (F.st.gather) v *= 2; if (F.st.slow) v *= 0.75; if (F.st.sold) v *= 0.4; if (F.st.stun) v *= 0.5; if (F.bellNow) v *= 2;
      return Math.max(1, Math.round(v));
    }
    hitsOf(m) { m = m || this.intent; return m && m.m === 'a' ? (m.x || 1) + (this.has('fast') ? 1 : 0) : 0; }
    incoming() { if (this.st.sleep) return 0; return this.blow() * this.hitsOf(); }
    get hidden() { return this.has('mute') && !this.lit; }
    // 싸움이 열두 턴을 넘기면 상대도 지친다. 막이와 회복이 턴마다 줄어서 끝없이 버틸 수 없다
    get tired() { return 1 - Math.min(0.9, Math.max(0, this.turn - 12) * 0.08); }

    // ───── 턴 ─────
    begin() {
      const F = this; F.turn++; F.played = 0; F.chain = 0; F.last = 0; F.healed = false; F.first = null; F.prev = null; F.ways = {}; F.me.song = 0; F.hurt = F.hurtNow; F.hurtNow = 0;
      F.bell--; F.bellNow = F.bell <= 0;
      F.say('turn', { n: F.turn, bell: F.bellNow }); if (F.turn === 13) F.say('note', { t: '상대도 지친다. 막이와 회복이 턴마다 줄어든다' });
      F.breath = Math.max(1, B.BREATH - (F.me.debt || 0)); F.me.debt = 0;
      if (F.me.rain) { F.me.rain--; F.mend(F.rainV); }
      for (const w of F.wait.slice()) if (--w.n <= 0) { F.wait.splice(F.wait.indexOf(w), 1); F.say('late', { who: w.who }); F.strike(w.v, { way: '자리', who: w.who, late: 1 }); if (F.over) return F.flush(); }
      const need = Math.max(F.turn === 1 ? 0 : 1, B.HAND - F.hand.length); F.pull(Math.min(need, B.HANDMAX - F.hand.length));
      if (F.has('cold') && F.hand.length) { const c = B.pick(F.hand.filter(c => !c.ice), F.rnd); if (c) { c.ice = 1; F.say('ice', { c }); } }
      if (F.has('cry') && F.turn % 2 === 0) F.curse('shake', 1);
      if (F.has('hush') && F.turn % 3 === 0) F.curse('hush', 1);
      return F.flush();
    }
    curse(s, n) { this.me[s] = Math.max(this.me[s] || 0, n); this.say('curse', { s, n }); }
    pull(n, f) {
      const F = this;
      for (let i = 0; i < n; i++) {
        if (F.hand.length >= B.HANDMAX) return;
        if (!F.pile.length) { if (!F.disc.length) return; F.pile = B.shuffle(F.disc, F.rnd); F.disc = []; F.say('shuffle'); }
        const c = F.pile.pop(); c.held = 0; c.off = 0; c.ice = 0; if (f) f(c); F.hand.push(c); F.say('draw', { c });
      }
    }
    cost(c) { const d = B.card(c); return Math.max(0, d.cost - (c.off || 0) + (c.ice ? 1 : 0)); }
    why(c) { // 낼 수 없는 까닭
      const F = this, d = B.card(c); if (F.over) return '끝난 싸움이다';
      if (F.me.hush && d.way === '소리') return '고요. 소리 카드는 나가지 않는다'; if (F.cost(c) > F.breath) return '숨이 모자라다';
      if (d.def.pick && !d.def.pick(F).length) return '고를 것이 없다'; return null;
    }
    // 이 카드를 내면 장단이 몇 박이 되는가
    stepOf(c) { const F = this, d = B.card(c); if (d.def.bridge) return Math.min(5, F.chain + 1); return c.slot > F.last ? Math.min(5, F.chain + 1) : 1; }

    play(c, choice) {
      const F = this, d = B.card(c); if (F.why(c)) return [];
      F.hand.splice(F.hand.indexOf(c), 1); F.breath -= F.cost(c);
      const step = F.stepOf(c); if (d.def.bridge) { F.chain = step; } else { if (c.slot <= F.last && F.chain > 1) F.say('break'); F.chain = step; F.last = c.slot; }
      F.played++; F.say('play', { c, step, uni: d.uni });
      F.act(c, d, step, choice, 1);
      if (!F.first) F.first = c; if (!(d.def === B.UNIQ.abeba)) F.prev = { c, d, choice };
      if (d.def.once) F.gone.push(c); else F.disc.push(c); c.off = 0; c.ice = 0; c.held = 0;
      if (F.over) return F.flush();
      if (step === 3) { F.breath++; F.say('breath', { n: 1, why: '중중모리' }); }
      if (step === 4) { F.say('beat', { step }); F.pull(1); }
      if (step === 5) { F.stat.storm++; F.say('storm'); F.strike(F.avg * 1.3 * (F.bellNow ? 2 : 1), { way: '자리', storm: 1 }); F.me.debt = (F.me.debt || 0) + 1; }
      if (!F.over && F.has('ear') && F.played >= 4) { F.say('habit', { h: 'ear' }); F.wound(Math.round(F.def.atk * 0.22 * F.k), {}); }
      return F.flush();
    }
    // 카드의 효과. w는 약해지는 정도(흉내, 되풀이)
    act(c, d, step, choice, w, auto) {
      const F = this, m = F.mem(c.who) || { pow: F.avg, n: 1 }, mul = X[step - 1] * (1 + (c.up || 0)) * (1 + (F.me.song || 0)) * w * (d.uni && m.n >= 3 ? 1.2 : 1), dealt0 = F.stat.dmg;
      const seen = !d.uni || d.way !== '자리' ? (F.ways[d.way] = (F.ways[d.way] || 0) + 1) : 1;
      const x = {
        F, c, step, choice, auto,
        hit: (k, o) => { if (!F.over) F.strike(m.pow * k * mul * (F.me.shake ? 0.75 : 1) * (F.bellNow ? 2 : 1), Object.assign({ way: d.way, who: c.who, dull: F.has('mind') && seen > 1 }, o)); },
        wall: k => { const v = Math.round(m.pow * k * mul); F.wall += v; F.say('wall', { v }); },
        heal: k => { F.healed = true; F.mend(m.pow * k * mul); },
        foe: (s, n) => { if (s === 'grip') F.st.grip = (F.st.grip || 0) + n; else F.st[s] = Math.max(F.st[s] || 0, n); F.say('foest', { s, n }); },
        me: (s, n) => { F.me[s] = s === 'debt' ? (F.me[s] || 0) + n : Math.max(F.me[s] || 0, n); F.say('mest', { s, n }); },
        draw: (n, f) => F.pull(n, f), breath: n => { F.breath += n; F.say('breath', { n }); },
        later: (n, k) => { F.wait.push({ n, v: m.pow * k * mul, who: c.who }); F.say('wait', { n, who: c.who }); },
        again: k => { if (!F.prev) return false; F.say('again', { c: F.prev.c }); F.act(F.prev.c, F.prev.d, step, F.prev.d.def.pick ? undefined : F.prev.choice, k); return true; },
        take: (o, off) => {
          const q = o && o.card; if (!q) { F.pull(1); return; }
          for (const L of [F.pile, F.disc]) { const i = L.indexOf(q); if (i >= 0) { L.splice(i, 1); q.off = off; q.ice = 0; q.held = 0; F.hand.push(q); F.say('draw', { c: q }); return; } }
        },
        temper: k => { for (const q of F.hand) q.up = (q.up || 0) + k; F.say('temper'); },
        rewind: () => { const q = F.first; if (!q || q === c) return; const i = F.disc.indexOf(q); if (i >= 0) { F.disc.splice(i, 1); F.hand.push(q); F.say('draw', { c: q }); } },
        clean: () => { F.me.shake = F.me.hush = 0; for (const q of F.hand) q.ice = 0; F.say('clean'); },
        burden: () => { F.disc.push({ u: ++F.uid, who: c.who, k: 'dead', slot: c.slot, up: 0, held: 0, off: 0 }); F.say('burden'); },
        redraw: n => { const k = F.hand.length; F.disc.push(...F.hand); F.hand = []; F.say('drop'); F.pull(k + n); },
        rain: (n, k) => { F.me.rain = n; F.rainV = m.pow * k * mul; F.say('mest', { s: 'rain', n }); },
        sleep: () => { F.st.sleep = 1; F.say('foest', { s: 'sleep', n: 1 }); },
        mimic: (o, k) => { if (!o) return; const t = { who: o.who, k: 'u', slot: c.slot, held: c.held, up: c.up }; F.say('mimic', { who: o.who }); F.act(t, Object.assign(B.card(t)), step, undefined, k); },
        foresee: () => { const v = Math.max(Math.round(m.pow * 0.8), F.incoming()); F.wall += v; F.say('wall', { v }); },
        unhabit: () => { const h = F.habits.pop(); if (h) F.say('unhabit', { h }); return !!h; },
        collect: (k, min) => { const v = Math.max(m.pow * min * mul, F.hurt * k * X[step - 1]); F.strike(v * (F.bellNow ? 2 : 1), { way: d.way, who: c.who }); },
        note: t => F.say('note', { t }), pullBell: () => F.pullBell()
      };
      d.def.f(x);
      const dealt = F.stat.dmg - dealt0; if (dealt > F.stat.best) F.stat.best = dealt;
      if (!F.over && F.has('echo') && dealt > F.avg * 2.6) { F.say('habit', { h: 'echo' }); F.wound(Math.round(dealt * 0.12), {}); }
    }
    pullBell() { const F = this; if (F.bellNow) return; F.bell = Math.max(0, F.bell - 1); if (F.bell === 0) { F.bellNow = true; F.say('bell'); } else F.say('bellpull', { n: F.bell }); }
    peek(n) { return this.pile.slice(-n).reverse().concat(this.pile.length < n ? this.disc.slice(-(n - this.pile.length)) : []); }

    strike(v, o) {
      const F = this; if (F.over) return; const d = F.def; let mark = '';
      if (F.st.open) v *= 1.5;
      if (!o.storm && !(o.pierce)) { if (d.weak && d.weak.includes(o.way)) { v *= 1.35; mark = 'weak'; } if (d.stout && d.stout.includes(o.way)) { v *= 0.65; mark = 'stout'; } if (o.dull) { v *= 0.5; mark = 'stout'; } }
      else if (d.weak && d.weak.includes(o.way)) v *= 1.35;
      v = Math.max(1, Math.round(v));
      if (F.fwall > 0 && !o.pierce) { const b = Math.min(F.fwall, v); F.fwall -= b; v -= b; if (!v) { F.say('hit', { v: 0, way: o.way, who: o.who, mark: 'wall' }); return; } }
      const cut = Math.min(v, F.fhp); F.fhp -= cut; F.stat.dmg += cut;
      F.say('hit', { v, way: o.way, who: o.who, mark, storm: o.storm, late: o.late, left: F.fhp });
      if (F.fhp <= 0) F.snap();
    }
    // 매듭 하나가 조여진다
    snap() {
      const F = this; F.knot++; F.say('knot', { n: F.knot });
      if (F.eaten.length) { F.disc.push(...F.eaten); F.eaten = []; F.say('giveback'); }
      if (F.knot >= F.knots) { F.over = 'win'; F.say('win'); return; }
      F.fhp = F.seg; F.fwall = 0; F.st.gather = 0; F.st.stun = 1;
      const h = F.def.wakes && F.def.wakes[F.knot - 1]; if (h && !F.habits.includes(h)) { F.habits.push(h); F.say('wake', { h }); }
    }
    mend(v) { const F = this; v = Math.round(v * (F.airless ? 0.85 : 1)); const a = Math.min(v, F.maxhp - F.hp); F.hp += a; F.say('heal', { v: a }); }
    // 우리가 맞는다
    wound(v, o) {
      const F = this; let thru = 0, d = v; if (o.gap) { thru = Math.floor(d / 2); d -= thru; }
      const b = Math.min(F.wall, d); F.wall -= b; d = d - b + thru; F.hp -= d; F.hurtNow += d; F.stat.taken += d;
      F.say('ouch', { v: d, b });
      if (F.hp <= 0) { if (F.me.stand) { F.hp = 1; F.say('stand'); } else { F.hp = 0; F.over = 'lose'; F.say('lose'); } }
      return d;
    }

    // 누가 이름을 불러 주면 그 자리에서 일어난다
    rise() { const F = this; F.over = null; F.hp = F.maxhp; F.wall = 0; F.me = {}; F.hurtNow = 0; F.st.gather = 0; F.say('rise'); if (F.bellNow) { F.bellNow = false; F.bell = B.BELLEVERY; } F.st.stun = F.st.sleep = 0; F.intent = F.nextMove(); return F.flush(); }

    end() {
      const F = this; if (F.over) return [];
      for (const c of F.hand.slice()) if (c.who === 'hangyeol' && c.k === 'u') { F.hand.splice(F.hand.indexOf(c), 1); F.say('play', { c, step: 1, uni: true, auto: 1 }); F.act(c, B.card(c), 1, undefined, 1, true); F.disc.push(c); if (F.over) return F.flush(); }
      for (const c of F.hand) { c.held = (c.held || 0) + 1; c.off = 0; }
      if (F.st.grip) { const v = Math.round(F.avg * 0.24 * F.st.grip * (F.bellNow ? 2 : 1)); F.say('grip', { n: F.st.grip }); F.strike(v, { way: '끈', storm: 1 }); F.st.grip = Math.max(0, F.st.grip - 1); if (F.over) return F.flush(); }
      // 상대의 차례
      F.fwall = 0; const m = F.intent; F.say('foeturn');
      if (F.st.sleep) F.say('asleep');
      else if (F.st.stun && m.m !== 'a') F.say('stun');            // 비틀거리면 딴짓은 못 하고, 공격은 절반이 된다
      else {
        if (F.has('hard')) { F.fwall += Math.round(F.def.atk * 0.9 * F.k * F.tired); F.say('foewall', { v: F.fwall }); }
        F.say('foeact', { m });
        if (m.m === 'a') {
          const v = F.blow(m), n = F.hitsOf(m);
          if (F.me.ward) { F.me.ward = 0; F.say('ward'); }
          else { let sum = 0; for (let i = 0; i < n && !F.over; i++) sum += F.wound(v, { gap: F.has('gap') || m.gap }); if (F.has('eat') && sum > 0 && !F.over) { const h = Math.min(F.seg - F.fhp, Math.round(sum / 2 * F.tired)); if (h > 0) { F.fhp += h; F.say('foeheal', { v: h }); } } }
          F.st.gather = 0;
        } else if (m.m === 'w') { F.fwall += Math.round(F.def.atk * m.v * F.k * F.tired); F.say('foewall', { v: F.fwall }); }
        else if (m.m === 'g') { F.st.gather = 1; F.say('foest', { s: 'gather', n: 1 }); }
        else if (m.m === 'h') { const v = Math.min(F.seg - F.fhp, Math.round(F.seg * m.v * F.tired)); F.fhp += v; F.say('foeheal', { v }); }
        else if (m.m === 's') F.curse(m.s, m.n || 2);
        else if (m.m === 'n') { const c = B.pick(F.hand.filter(c => c.k !== 'dead'), F.rnd); if (c) { F.hand.splice(F.hand.indexOf(c), 1); F.eaten.push(c); F.say('eatcard', { c }); } }
        if (!F.over && m.and) for (const a of [].concat(m.and)) { if (a.m === 's') F.curse(a.s, a.n || 1); else if (a.m === 'w') { F.fwall += Math.round(F.def.atk * a.v * F.k); F.say('foewall', { v: F.fwall }); } }
      }
      if (F.over) return F.flush();
      F.st.stun = F.st.sleep = 0;
      for (const s of ['open', 'slow', 'sold']) if (F.st[s]) F.st[s]--;
      for (const s of ['shake', 'hush']) if (F.me[s]) F.me[s]--;
      if (F.lit) F.lit--; F.me.stand = 0; F.wall = 0; F.healed = false;
      if (F.bellNow) { F.bellNow = false; F.bell = B.BELLEVERY; }
      F.intent = F.nextMove();
      return F.flush();
    }
  };

  // ───── 자동으로 싸우기 ─────
  // 카드 하나의 값어치: d 피해, w 막이, h 회복, o 그 밖
  const VAL = {
    hit: { d: 1 }, hit2: { d: 1.12 }, quick: { d: 0.5 }, wall: { w: 1 }, mix: { d: 0.6, w: 0.6 }, heal: { h: 0.6 }, bind: { d: 0.55, o: 0.5 }, draw: { d: 0.5, o: 0.35 }, open: { d: 0.55, o: 0.55 }, slow: { d: 0.55, o: 0.4 },
    dawn: { d: 0.8, o: 0.4 }, seogi: { d: 1.05, o: 0.15 }, ingrid: { d: 1.3, o: 1.1 }, tiare: { o: 1.1 }, otgon: { d: 1.8 }, kai: { d: 0.9, o: 0.4 }, sundeok: { d: 0.9 }, josele: { w: 1.9 }, adebayo: { d: 1.9 }, ioane: { d: 1.1, w: 1.5 }, abeba: { o: 0.9 }, arthur: { o: 1.25 }, shirin: { o: 0.9 }, courier: { o: 0.9 }, lucia: { d: 0.4, inc: 0.6 }, mustafa: { d: 1.9, o: 0.6 }, mio: { o: 0.5 }, hangyeol: { d: 2.5 }, junjun: { o: 0.6 }, sri: { h: 2.6 }, ganbat: { w: 1.6 }, oreum: { d: 2.6 }, hwadeok: { w: 0.8, h: 0.5 }, zhou: { o: 0.4 }, saiphon: { h: 1.6 }, nurse: { inc: 1 }, fates: { d: 1.7 }, marama: { h: 0.6, o: 0.7 }, nasrin: { h: 1.4 }, emilia: { o: 1 }, akua: { o: 1.3 }, caster: { inc: 1 }, kadri: { d: 1.4 }, nino: { d: 2 }, rustam: { inc: 1 }, nadia: { d: 1.4, o: 0.7 }, vera: { d: 1.1 }, nokjon: { o: 1 }
  };
  const valOf = c => c.k === 'dead' ? { o: 0.02 } : c.k === 'u' ? VAL[c.who] : VAL[B.CAST[c.who].base[c.k][0]];
  // 다음에 낼 카드와 고를 것. 없으면 null(턴을 마친다)
  B.bot = function (F) {
    const inc = F.hidden ? F.def.atk * F.k * 1.1 : F.incoming(), need = Math.max(0, inc - F.wall), miss = F.maxhp - F.hp, danger = need > F.hp * 0.75 ? 2.2 : F.hp < F.maxhp * 0.4 ? 1.35 : 0.85, d = F.def, bell = F.bellNow ? 2 : 1;
    let best = 0.03, plan = null, seen = 0;
    const H = F.hand.filter(c => !(F.me.hush && B.card(c).way === '소리')).map(c => { const D = B.card(c); return { c, v: valOf(c), cost: F.cost(c), way: D.way, bridge: D.def.bridge, pow: (F.mem(c.who) || { pow: F.avg }).pow * (1 + (c.up || 0)), id: c.k === 'u' ? c.who : '', ok: !D.def.pick || D.def.pick(F).length > 0 }; }).filter(h => h.ok);
    const go = (br, ch, last, used, dmg, wall, heal, oth, first, n) => {
      const s = dmg + Math.min(wall, need) * danger + Math.min(heal, miss) * (F.hp < F.maxhp * 0.5 ? 1 : 0.55) + oth; if (s > best + 1e-6) { best = s; plan = first; }
      if (n >= 6 || ++seen > 9000) return;
      for (let i = 0; i < H.length; i++) {
        if (used & (1 << i)) continue; const h = H[i]; if (h.cost > br) continue;
        const st = h.bridge ? Math.min(5, ch + 1) : h.c.slot > last ? Math.min(5, ch + 1) : 1, m = X[st - 1] * h.pow, v = h.v;
        let dv = v.d || 0; if (h.id === 'sundeok') dv += 0.55 * Math.min(4, h.c.held || 0); if (h.id === 'kadri') dv = 0.75 * (F.played + n + 1); if (h.id === 'nino' && heal > 0) dv = 0.8;
        const wm = h.id && h.way === '자리' ? 1 : d.weak && d.weak.includes(h.way) ? 1.35 : d.stout && d.stout.includes(h.way) ? 0.65 : 1;
        go(br - h.cost + (st === 3 ? 1 : 0) + (h.id === 'nokjon' ? 2 : 0), st, h.bridge ? last : h.c.slot, used | (1 << i), dmg + dv * m * wm * bell * (F.st.open ? 1.5 : 1) + (st === 5 ? F.avg * 1.1 : 0), wall + (v.w || 0) * m + (v.inc ? need * v.inc : 0), heal + (v.h || 0) * m, oth + (v.o || 0) * h.pow * 0.8, first || h.c, n + 1);
      }
    };
    go(F.breath, F.chain, F.last, 0, 0, 0, 0, 0, null, 0);
    if (!plan) return null;
    const P = B.card(plan).def.pick; let ch; if (P) { const L = P(F); ch = plan.who === 'fates' ? (F.breath <= 1 && F.hand.length > 3 ? 1 : 2) : L.slice().sort((a, b) => score(b) - score(a))[0]; if (plan.who === 'fates' && plan.k === 'u') return { c: plan, choice: ch }; }
    return { c: plan, choice: ch };
    function score(o) { const v = o.card ? valOf(o.card) : VAL[o.who]; return (v.d || 0) + (v.w || 0) * 0.8 + (v.h || 0) * 0.5 + (v.o || 0) + (v.inc || 0); }
  };
  // 화면 없이 끝까지 싸워 본다(검사용)
  B.simulate = function (o, max) {
    const F = new B.Fight(o); let t = 0;
    while (!F.over && t++ < (max || 60)) { F.begin(); let g = 0; while (!F.over && g++ < 30) { const p = B.bot(F); if (!p) break; F.play(p.c, p.choice); F.flush(); } if (!F.over) F.end(); F.flush(); }
    return F;
  };
})();
