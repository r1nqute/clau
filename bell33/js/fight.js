'use strict';
// 싸움 화면. 규칙은 js/battle.js가 정하고 여기서는 보여 주기만 한다.
(function () {
  const B = window.B, h = B.h, $ = B.$;
  const pc = (a, b) => B.clamp(a / b * 100, 0, 100) + '%';
  const nm = d => B.lost('noun') ? '그거' : (d.n || '');

  // 카드 한 장
  B.cardEl = function (c, F, small) {
    const d = B.card(c), m = B.CAST[c.who], pow = F ? (F.mem(c.who) || { pow: F.avg }).pow : B.statOf(c.who).pow, st = F ? F.stepOf(c) : 1, bad = F && F.why(c), v = k => B.N(Math.max(1, Math.round(pow * k * (1 + (c.up || 0)))));
    const el = h('div.card.' + B.WAYC[d.way] + (d.uni ? '.uni' : '') + (bad ? '.no' : '') + (c.ice ? '.ice' : ''), { data: { u: c.u } }, B.im(B.face(c.who), { crop: 'bust', a: 0.98, cls: 'cimg' }), h('span.cost', B.N(F ? F.cost(c) : d.cost)), c.slot && !small ? h('span.slot' + (F && st > 1 ? '.lit' : ''), B.N(c.slot)) : null, h('div.cname', h('b', nm(d) || '\u00a0'), h('i', d.kind)));
    el._text = () => d.def.t(v, c); return el;
  };

  B.ROOM.fight = function (el, o) {
    // o: {foe, team, done(win), back, title, name, letters}
    const def = Object.assign({}, B.FOES[o.foe], o.over || {}), F = new B.Fight({ team: B.teamOf(o.team), foe: def }); F.airless = B.lost('air');
    let sel = null, busy = false, dead = false, auto = !!B.opt.auto, hover = matchMedia('(hover:hover) and (pointer:fine)').matches, msgT = 0, tries = 0;
    const speed = () => (B.opt.fast && !B.lost('run') ? 2 : 1); B.speed = speed();
    const wait = ms => new Promise(r => setTimeout(r, ms / speed() * (B.quick ? 0.02 : 1)));
    const letters = def.letters ? [...def.letters] : null, song = def.amb !== undefined ? def.amb : def.boss ? 'boss' : 'battle';

    // ───── 틀 ─────
    const foeIm = B.fill(def.img, def.scene ? 'foe.scene' : 'foe', def.king ? 'king' : def.scene ? '' : 'sky' + (def.y || '')), cv = h('canvas.fx'), floats = h('div.floats'), msg = h('div.fmsg', { 'aria-live': 'polite' }), bubble = h('div.foesay');
    const nameEl = h('h2.fname', letters ? '' : def.n), pips = h('div.pips'), fbar = h('i'), fnum = h('span.num'), fwall = h('span.fwall'), chips = h('div.chips'), intent = h('button.intent', { type: 'button', onclick: () => explain('intent') }), bell = h('button.bellc', { type: 'button', onclick: () => explain('bell') });
    const obar = h('i'), onum = h('span.num'), owall = h('span.owall'), ost = h('div.ost'), beats = h('div.beats'), info = h('div.info'), hand = h('div.hand'), breath = h('div.breath', { 'aria-live': 'polite' });
    const endB = B.btn('endturn', () => endTurn(), '숨 고르기'), autoB = B.btn('fsw', () => { auto = !auto; B.setOpt('auto', auto ? 1 : 0); sw(); if (auto && !busy) loop(); }, '자동'), fastB = B.btn('fsw', () => { B.setOpt('fast', B.opt.fast ? 0 : 1); B.speed = speed(); sw(); }, '빠르게');
    const sw = () => { autoB.classList.toggle('on', auto); autoB.setAttribute('aria-pressed', auto); fastB.classList.toggle('on', !!B.opt.fast); fastB.setAttribute('aria-pressed', !!B.opt.fast); };
    const cut = h('div.cutin', { 'aria-hidden': 'true' });
    B.put(el, [h('div.fback' + (def.scene ? '.far' : ''), B.fill(def.bg || def.img)), h('div.fwrap',
      h('div.arena', foeIm, cv, h('div.vig'), h('header.ftop', h('div.fhead', nameEl, B.icbtn('gear', '멈추기', () => menu())), pips, h('div.hpbar.foeb', fbar, fnum, fwall), chips), h('div.fside', bell, intent), floats, bubble, msg),
      h('div.desk', h('div.ours', h('div.hpbar.our', obar, onum), owall, ost), beats, info, hand, h('div.acts', breath, h('div.sws', autoB, B.lost('run') ? null : fastB), endB))), cut]);
    sw(); let fx = null;

    // ───── 그리기 ─────
    const shown = { hp: F.hp, wall: 0, fhp: F.fhp, fwall: 0, knot: 0, breath: 0 };
    function meters(s) {
      Object.assign(shown, s || { hp: F.hp, wall: F.wall, fhp: F.fhp, fwall: F.fwall, knot: F.knot, breath: F.breath, bell: F.bell, now: F.bellNow });
      fbar.style.width = shown.knot >= F.knots ? '0%' : pc(Math.max(0, shown.fhp), F.seg); fnum.textContent = B.N(Math.max(0, shown.fhp)); fwall.textContent = shown.fwall > 0 ? '막이 ' + B.N(shown.fwall) : ''; fwall.hidden = !(shown.fwall > 0);
      const hurt = B.lost('pain'); obar.style.width = hurt ? '100%' : pc(shown.hp, F.maxhp); obar.parentNode.classList.toggle('low', !hurt && shown.hp < F.maxhp * 0.3); obar.parentNode.classList.toggle('blind', hurt); onum.textContent = hurt ? '아프지 않다' : `${B.N(shown.hp)} / ${B.N(F.maxhp)}`; owall.textContent = shown.wall > 0 ? '막이 ' + B.N(shown.wall) : ''; owall.hidden = !(shown.wall > 0);
      if (pips.childNodes.length !== F.knots) { B.clear(pips); for (let i = 0; i < F.knots; i++) pips.appendChild(h('i' + (letters ? '.let' : ''))); }
      [...pips.children].forEach((p, i) => { p.className = (letters ? 'let' : '') + (i < shown.knot ? ' done' : i === shown.knot ? ' now' : ''); if (letters) p.textContent = i < shown.knot ? letters[i] : ''; });
      pips.setAttribute('aria-label', letters ? '이름 글자' : `매듭 ${F.knots}개 가운데 ${shown.knot}개`);
      B.clear(breath); const n = Math.max(0, shown.breath); breath.append(h('span.blab', '숨'), h('b', B.N(n))); for (let i = 0; i < Math.max(3, n); i++) breath.appendChild(h('i' + (i < n ? '.on' : '')));
      const k = shown.bell; bell.className = 'bellc' + (shown.now ? ' now' : ''); B.clear(bell).append(B.ic('bell'), h('span', shown.now ? '종때' : B.lost('time') ? '언젠가' : `${B.N(k)}턴 뒤`)); bell.setAttribute('aria-label', shown.now ? '지금은 종때' : `종때까지 ${k}턴`);
    }
    function drawIntent() {
      B.clear(intent); const m = F.intent, hid = F.hidden; intent.className = 'intent';
      if (F.st.sleep) { intent.append(h('b', '잔다'), h('span', '움직이지 않는다')); return; }
      if (hid) { intent.append(h('b', '?'), h('span', '발소리가 없다')); return; }
      if (F.st.stun && m.m !== 'a') { intent.append(h('b', '비틀'), h('span', '아무것도 못 한다')); return; }
      if (m.m === 'a') { const n = F.hitsOf(m), v = F.blow(m); intent.classList.add('atk'); intent.append(h('b', B.lost('fear') ? '공격' : B.N(v) + (n > 1 ? '×' + B.N(n) : '')), h('span', m.t)); if (!B.lost('fear') && v * n >= F.hp + F.wall && !F.me.ward) intent.classList.add('kill'); }
      else intent.append(h('b', { w: '막이', g: '모은다', h: '되찾는다', s: '건다', n: '먹는다' }[m.m]), h('span', m.t));
    }
    function drawChips() {
      B.clear(chips); const d = F.def;
      const add = (t, cls, key) => chips.appendChild(h('button.chip' + (cls ? '.' + cls : ''), { type: 'button', onclick: () => { B.tap(); explain(key); } }, t));
      if (d.weak) for (const w of d.weak) add(w + '에 약하다', 'weak.' + B.WAYC[w], 'way'); if (d.stout) for (const w of d.stout) add(w + '에 강하다', 'stout', 'way');
      for (const k of F.habits) add(B.HABIT[k].n, 'hab', 'habit'); for (const k of ['open', 'slow', 'grip', 'sold', 'gather']) if (F.st[k]) add(B.STAT[k].n + (k === 'gather' || k === 'sold' ? '' : ' ' + B.N(F.st[k])), 'st', 'stat');
      B.clear(ost); for (const k of ['shake', 'hush', 'ward', 'stand', 'rain', 'debt', 'song']) if (F.me[k]) ost.appendChild(h('button.chip.' + (B.STAT[k].bad ? 'bad' : 'good'), { type: 'button', onclick: () => explain('mine') }, B.STAT[k].n)); for (const w of F.wait) ost.appendChild(h('span.chip.good', '벼락 ' + (B.lost('time') ? '언젠가' : B.N(w.n) + '턴')));
    }
    function drawBeats() {
      B.clear(beats); F.team.forEach((m, i) => { const s = i + 1, now = F.last === s && F.chain, next = s > F.last; beats.appendChild(h('div.beat' + (now ? '.now' : '') + (F.chain && s <= F.last ? '.past' : ''), B.im(B.face(m.id), { crop: 'face', a: 1, cls: 'bim' }), h('span', B.BEAT[i]))); });
      beats.dataset.chain = F.chain; const x = F.chain ? B.BEATX[F.chain - 1] : 1; beats.appendChild(h('div.chainx' + (F.chain > 1 ? '.on' : ''), h('b', '×' + B.T(x.toFixed(x % 1 ? 2 : 0).replace(/0$/, ''))), h('span', F.chain ? B.N(F.chain) + '박' : '장단')));
    }
    function drawHand(fresh) {
      const old = new Map([...hand.children].map(e => [e.dataset.u, e])); B.clear(hand);
      F.hand.forEach((c, i) => {
        const w = h('div.cw', { data: { u: c.u } }), e = B.cardEl(c, F); if (!old.has(String(c.u)) && fresh !== false) { w.classList.add('in'); w.style.animationDelay = i * 40 / speed() + 'ms'; }
        if (sel === c) w.classList.add('sel'); w.appendChild(e); w.tabIndex = 0; w.setAttribute('role', 'button'); const d = B.card(c); w.setAttribute('aria-label', `${nm(d) || '이름 없는 카드'}, ${B.nick(c.who)}, 숨 ${F.cost(c)}. ${e._text()}`); grab(w, c, e); hand.appendChild(w);
      });
      if (sel && !F.hand.includes(sel)) sel = null; drawInfo();
    }
    function drawInfo() {
      B.clear(info); const c = sel; if (!c) { info.className = 'info'; info.append(h('p.hint', busy ? '' : F.turn <= 1 && F.played === 0 ? (hover ? '카드를 눌러 낸다. 왼쪽 자리에서 오른쪽 자리로 이어 내면 장단이 빨라진다.' : '카드를 누르면 설명이 나오고, 한 번 더 누르거나 위로 밀면 낸다.') : F.chain ? `다음은 ${B.T(String(F.last + 1))}번 자리 뒤의 카드가 장단을 잇는다.` : '')); if (F.chain && F.last >= F.team.length) info.firstChild.textContent = '장단이 끝까지 왔다. 다음 카드부터 새 장단이다.'; return; }
      const d = B.card(c), why = F.why(c), e = B.cardEl(c, F, true), st = F.stepOf(c);
      info.className = 'info on'; info.append(h('div.itx', h('p.iname', B.wayTag(d.way), h('b', nm(d) || '(이름이 남지 않았다)'), h('small', `${B.nick(c.who)} · ${B.BEAT[c.slot - 1] || ''}`)), h('p.idesc', why ? h('em', why + '. ') : st > 1 ? h('em.good', `장단 ${B.N(st)}박 ×${B.T(String(B.BEATX[st - 1]))}. `) : null, e._text())));
    }
    function all() { meters(); drawIntent(); drawChips(); drawBeats(); drawHand(); endB.disabled = busy; }

    // ───── 손놀림 ─────
    function grab(w, c) {
      let y0 = 0, on = false, up = false;
      w.addEventListener('pointerdown', e => { B.audio.wake(); y0 = e.clientY; on = true; up = false; });
      w.addEventListener('pointermove', e => { if (!on || busy) return; const dy = e.clientY - y0; if (dy < -10) { w.style.transform = `translateY(${Math.max(-90, dy)}px)`; if (dy < -56 && !up) { up = true; w.classList.add('ready'); } else if (dy > -56 && up) { up = false; w.classList.remove('ready'); } } });
      const off = e => { if (!on) return; on = false; w.style.transform = ''; w.classList.remove('ready'); if (up && e.type === 'pointerup') { sel = c; tryPlay(c); w._ate = true; } };
      w.addEventListener('pointerup', off); w.addEventListener('pointercancel', off);
      w.addEventListener('click', () => { if (w._ate) { w._ate = false; return; } if (busy) return; if (sel === c || hover) { sel = c; tryPlay(c); } else { sel = c; B.tap(); [...hand.children].forEach(x => x.classList.toggle('sel', x === w)); drawInfo(); } });
      w.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (sel === c) tryPlay(c); else { sel = c; drawInfo(); } } });
      if (hover) { w.addEventListener('mouseenter', () => { if (busy) return; sel = c; [...hand.children].forEach(x => x.classList.toggle('sel', x === w)); drawInfo(); }); w.addEventListener('mouseleave', () => { if (busy) return; sel = null; w.classList.remove('sel'); drawInfo(); }); }
    }
    async function tryPlay(c) {
      if (busy || F.over) return; const why = F.why(c); if (why) { say(why); B.audio.play('wrong', { vol: 0.18 }); drawInfo(); return; }
      const P = B.card(c).def.pick; let ch;
      if (P) { ch = await choose(c, P(F)); if (ch === undefined) return; }
      await doPlay(c, ch);
    }
    const asChoice = (L, i) => (L[i].card || L[i].who ? L[i] : i);
    function choose(c, L) {
      return new Promise(r => { let v; const s = B.sheet({ title: B.UNIQ[c.who].n, cls: 'pick', body: h('div.picks', L.map((o, i) => { const b = h('button.pickb', { type: 'button', onclick: () => { B.tap(); v = asChoice(L, i); s.shut(); } }); if (o.card) { const e = B.cardEl(o.card, F); b.append(e, h('p', e._text())); } else b.append(o.who ? B.im(B.face(o.who), { crop: 'face', a: 1, cls: 'pim' }) : '', h('b', B.lost('noun') ? '그거' : o.t), h('span', o.s || '')); return b; })), done: () => r(v) }); });
    }
    async function doPlay(c, ch) { busy = true; sel = null; endB.disabled = true; const w = [...hand.children].find(x => x.dataset.u === String(c.u)); if (w) w.classList.add('go'); await show(F.play(c, ch)); busy = false; if (F.over) return finish(); all(); }

    // ───── 일어난 일 보여 주기 ─────
    const say = (t, cls) => { clearTimeout(msgT); msg.textContent = t; msg.className = 'fmsg on' + (cls ? ' ' + cls : ''); msgT = setTimeout(() => { msg.className = 'fmsg'; }, 1900 / speed()); };
    const pop = (t, cls, x, y) => { const e = h('b.pop' + (cls ? '.' + cls : ''), { style: { left: (x || 34 + Math.random() * 32) + '%', top: (y || 34 + Math.random() * 20) + '%' } }, t); floats.appendChild(e); setTimeout(() => e.remove(), 900); };
    const talk = (t, ms) => { bubble.textContent = t; bubble.classList.add('on'); setTimeout(() => bubble.classList.remove('on'), (ms || 1900) / speed()); };
    const quake = (e, c) => { if (B.calm()) return; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
    const SND = { 소리: () => { B.audio.play('drum', { k: 0, vol: 0.5 }); }, 이름: () => { B.audio.play('toss', { vol: 1 }); B.audio.play('drum', { k: 1, vol: 0.35 }); }, 몸: () => B.audio.play('thump', { vol: 0.7 }), 끈: () => { B.audio.play('creak', { vol: 0.3 }); B.audio.play('drum', { k: 2, vol: 0.5 }); }, 자리: () => { B.audio.bell(0.4, { pitch: 2.4, dur: 0.12 }); B.audio.play('drum', { k: 0, vol: 0.4 }); } };
    async function cutin(who, d) {
      if (!B.opt.cut || !d.uni) return; B.clear(cut).append(h('div.cutb', B.im(B.big(who), { crop: 'eyes', a: 0.36, cls: 'cutim' }), h('div.cutt', h('b', nm(d) || '\u00a0'), h('span', d.def.line || '')))); cut.className = 'cutin on ' + B.WAYC[d.way]; B.audio.play('toss', { vol: 0.9 }); await wait(620); cut.className = 'cutin'; await wait(60);
    }
    let hits = 0;
    async function show(ev) {
      for (const e of ev) {
        if (dead) return;
        switch (e.e) {
          case 'turn': hits = 0; meters(e.s); if (e.bell) { bigWord('종때', '이번 턴에는 양쪽 모두 두 배로 다친다'); B.audio.bell(0.8); B.ripple(floats, 4); await wait(900); } break;
          case 'bell': meters(e.s); bigWord('종때', '종을 앞당겼다'); B.audio.bell(0.8); B.ripple(floats, 4); await wait(700); break;
          case 'bellpull': meters(e.s); say('종때가 한 턴 가까워졌다'); break;
          case 'draw': B.audio.play('toss', { vol: 0.25 }); drawHand(); await wait(60); break;
          case 'play': { const d = B.card(e.c); meters(e.s); B.audio.pluck(e.step + (d.uni ? 1 : 0), 0.2); hits = 0; if (e.auto) say('쥐고 있던 것이 저절로 나갔다'); await cutin(e.c.who, d); if (e.step > 1) { beats.dataset.chain = e.step; drawBeats(); } break; }
          case 'break': say('장단이 끊겼다'); break;
          case 'hit': {
            const k = e.storm ? 3 : e.v > F.avg * 2.5 ? 3 : e.v > F.avg * 1.3 ? 2 : 1; meters(e.s);
            if (e.mark === 'wall') { pop('막혔다', 'dull'); B.audio.play('pot', { vol: 0.12 }); } else { if (fx) fx.hit(e.way || '자리', k); pop(B.N(e.v), e.mark === 'weak' ? 'weak' : e.mark === 'stout' ? 'dull' : k === 3 ? 'big' : ''); quake(foeIm, k === 3 ? 'hitb' : 'hit'); if (hits++ < 4) (SND[e.way] || SND.자리)(); }
            await wait(k === 3 ? 260 : 130); break;
          }
          case 'late': say('벼락이 이제야 도착했다'); if (fx) fx.hit('자리', 3); await wait(200); break;
          case 'wall': meters(e.s); if (fx) fx.guard(); pop('막이 ' + B.N(e.v), 'wall', 50, 84); B.audio.play('drum', { k: 2, vol: 0.35 }); await wait(160); break;
          case 'heal': meters(e.s); if (e.v > 0) { if (fx) fx.heal(); pop('+' + (B.lost('pain') ? '' : B.N(e.v)), 'heal', 50, 86); B.audio.play('found', { vol: 0.25 }); } await wait(160); break;
          case 'breath': meters(e.s); if (e.why) say(`${e.why}. 숨이 하나 돌아왔다`); break;
          case 'beat': say('자진모리. 한 장 더 뽑는다'); break;
          case 'storm': bigWord('휘모리', '몰아친다'); if (fx) fx.storm(); for (let i = 0; i < 5; i++) B.audio.play('drum', { k: i % 3, vol: 0.5, at: i * 0.07 }); await wait(520); break;
          case 'foest': drawChips(); drawIntent(); if (e.s === 'sleep') say('상대가 졸기 시작했다'); break;
          case 'mest': drawChips(); break;
          case 'curse': drawChips(); say(e.s === 'hush' ? '고요. 소리 카드가 나가지 않는다' : '손이 떨린다. 주는 피해가 준다'); B.audio.play('hush', { vol: 0.6 }); await wait(320); break;
          case 'knot': await knotShow(e); break;
          case 'wake': drawChips(); say(`버릇이 깨어났다: ${B.HABIT[e.h].n}`, 'warn'); B.audio.play('growl', { vol: 0.5, d: 0.9 }); await wait(700); break;
          case 'habit': say(B.HABIT[e.h].n); break;
          case 'unhabit': drawChips(); say(`버릇 하나를 지웠다: ${B.HABIT[e.h].n}`); break;
          case 'foeturn': B.clear(info); break;
          case 'grip': say('끈이 조인다'); break;
          case 'stun': say('비틀거린다. 아무것도 하지 못했다'); await wait(420); break;
          case 'asleep': say('자고 있다. 양이 한 마리 지나갔다'); await wait(620); break;
          case 'foeact': say(e.m.t); if (e.m.m === 'a') quake(foeIm, 'lunge'); await wait(330); break;
          case 'ouch': meters(e.s); if (e.v > 0) { if (fx) fx.claw(); quake(el, 'shake'); pop('−' + (B.lost('pain') ? '' : B.N(e.v)), 'ouch', 50, 80); B.audio.play('bite', { vol: 0.35 }); } else { if (fx) fx.guard(); pop('막았다', 'wall', 50, 80); B.audio.play('pot', { vol: 0.2 }); } await wait(230); break;
          case 'foewall': meters(e.s); say('막이를 둘렀다'); await wait(200); break;
          case 'foeheal': meters(e.s); say('상처를 되찾았다'); await wait(260); break;
          case 'eatcard': drawHand(false); say(`${B.j(nm(B.card(e.c)) || '카드', '을')} 먹었다. 매듭을 조이면 뱉는다`); B.audio.play('bite', { vol: 0.4 }); await wait(520); break;
          case 'giveback': say('먹힌 이름이 돌아왔다'); break;
          case 'ward': say('맨발로 막아섰다. 아무 일도 없었다'); if (fx) fx.guard(); await wait(420); break;
          case 'stand': say('이마의 글자가 버텼다'); await wait(420); break;
          case 'again': say('같은 말을 한 번 더 들었다'); await wait(200); break;
          case 'mimic': say(`${B.nick(e.who)} 흉내를 냈다`); await wait(260); break;
          case 'temper': say('손에 든 카드가 단단해졌다'); break;
          case 'burden': say('들어 올린 무게가 남았다'); break;
          case 'clean': drawChips(); break;
          case 'wait': say(e.n > 1 ? '벼락이 출발했다. 막히는 길이다' : '벼락이 출발했다'); drawChips(); await wait(300); break;
          case 'ice': say('카드가 한 장 얼었다'); break;
          case 'note': say(e.t); await wait(700); break;
          case 'rise': meters(e.s); break;
        }
      }
    }
    function bigWord(t, s) { const w = h('div.bigw', h('b', t), h('span', s)); floats.appendChild(w); setTimeout(() => w.remove(), 1300 / speed()); }
    async function knotShow(e) {
      meters(e.s); if (fx) fx.knot(); B.audio.play('knot', { vol: 0.9 }); quake(el, 'shake'); if (e.n === F.knots) B.audio.bell(0.7);
      const n = e.n + (def.offset || 0); bigWord(letters ? letters[e.n - 1] : e.n === F.knots ? (def.boss ? '마지막 매듭' : '끝') : `${B.nth(n)} 매듭`, letters ? (e.n === F.knots ? '이름이 다 모였다' : '글자 하나가 떠올랐다') : '비틀거린다. 다음 공격이 절반이 된다');
      const line = def.cut && def.cut[n - 1]; if (line) talk(line, 2200); drawIntent(); await wait(950);
    }

    // ───── 차례 ─────
    async function begin() { busy = true; endB.disabled = true; await show(F.begin()); busy = false; if (F.over) return finish(); all(); await tips(); if (auto) loop(); }
    async function endTurn() { if (busy || F.over || dead) return; busy = true; sel = null; endB.disabled = true; drawHand(false); await show(F.end()); if (F.over) { busy = false; return finish(); } all(); busy = false; await begin(); }
    let looping = false;
    async function loop() { if (looping) return; looping = true; while (auto && !F.over && !dead) { if (busy || B.$('.shade')) { await wait(120); if (dead) break; continue; } await wait(180); if (!auto || dead || busy || F.over) continue; const p = B.bot(F); if (!p) { looping = false; return endTurn(); } await doPlay(p.c, p.choice); } looping = false; }
    async function tips() {
      if (B.auto1 || auto) return; const T = B.G.tips;
      if (F.turn === 1) await B.tip('f1', '싸우는 법', ['카드 왼쪽 위 네모 숫자가 숨이다. 한 턴에 숨은 셋.', '그 밑의 동그란 숫자는 자리다. 작은 자리에서 큰 자리로 이어 내면 장단이 빨라지고, 뒤로 갈수록 세게 들어간다.', '상대가 하려는 일은 그림 오른쪽 아래에 적혀 있다. 아프겠다 싶으면 막이를 친다. 막이는 그 턴에만 남는다.']);
      else if (F.turn === 2 && F.team.length > 2) await B.tip('f2', '장단', ['세 박을 이으면 숨이 하나 돌아오고, 네 박을 이으면 카드를 한 장 더 뽑는다.', '다섯 박, 휘모리까지 가면 모두가 함께 몰아친다. 대신 다음 턴에 숨이 찬다.']);
      if (F.bellNow) await B.tip('f3', '종때', ['네 턴마다 종이 운다. 그 턴에는 우리도 상대도 두 배로 다친다.', '크게 칠 수 있으면 몰아치고, 아니면 단단히 막는다.']);
      if (F.habits.length && def.boss) await B.tip('f4', '버릇', ['매듭을 하나 조일 때마다 상대는 비틀거리고, 대신 잠들어 있던 버릇이 하나 깨어난다.', '이름 아래에 적힌 것을 누르면 무엇인지 볼 수 있다.']);
    }
    function explain(k) {
      const row = (a, b) => h('div.exp', h('b', a), h('p', b)), d = F.def; let L = [];
      if (k === 'habit' || k === 'way' || k === 'stat') { if (d.weak || d.stout) L.push(row('갈래', `${d.weak ? d.weak.join(', ') + ' 카드가 잘 듣는다. ' : ''}${d.stout ? d.stout.join(', ') + ' 카드는 잘 듣지 않는다. ' : ''}자리에 앉은 사람의 고유 카드는 누구에게나 똑같이 듣는다.`)); for (const x of F.habits) L.push(row(B.HABIT[x].n, B.HABIT[x].t)); for (const x in F.st) if (F.st[x] && B.STAT[x]) L.push(row(B.STAT[x].n, B.STAT[x].t)); }
      if (k === 'mine') for (const x in F.me) if (F.me[x] && B.STAT[x]) L.push(row(B.STAT[x].n, B.STAT[x].t));
      if (k === 'bell') L = [row('종때', '네 턴마다 종이 운다. 그 턴에는 우리도 상대도 두 배로 다친다.')];
      if (k === 'intent') { const m = F.intent; L = [row(F.hidden ? '알 수 없다' : m.t, F.hidden ? '발소리가 없어서 무엇을 하려는지 보이지 않는다.' : { a: `${B.lost('fear') ? '얼마나 센지는 모르겠다.' : `한 번에 ${B.N(F.blow(m))}씩 ${B.countOf(F.hitsOf(m))} 번 때린다.`} 막이가 먼저 깎이고, 남은 만큼 다친다.`, w: '막이를 두른다. 다음 차례까지 남는다.', g: '힘을 모은다. 다음 공격이 두 배로 온다. 그 전에 매듭을 조이면 흩어진다.', h: '이번 매듭에서 입은 상처를 되찾는다.', s: B.STAT[m.s] ? B.STAT[m.s].t : '', n: '손에 든 카드 한 장을 먹는다. 매듭을 조이면 돌려받는다.' }[m.m])]; }
      if (L.length) B.sheet({ title: def.letters && F.knot < F.knots ? '이름 모르는 넋' : def.n, body: L });
    }
    function menu() {
      const s = B.sheet({ title: '잠깐 멈춤', body: [h('p.lead', `${B.N(F.turn)}턴째. 가장 센 카드 ${B.N(F.stat.best)}.`), h('div.mrow', B.btn('sub', (e, b) => { B.setOpt('cut', B.opt.cut ? 0 : 1); b.textContent = B.opt.cut ? '고유 카드 연출: 보기' : '고유 카드 연출: 안 보기'; }, B.opt.cut ? '고유 카드 연출: 보기' : '고유 카드 연출: 안 보기'), B.btn('sub', (e, b) => { B.audio.toggle(); b.textContent = B.audio.muted ? '소리: 꺼짐' : '소리: 켜짐'; }, B.audio.muted ? '소리: 꺼짐' : '소리: 켜짐'))], foot: [B.btn('sub', () => { s.shut(); leave(); }, '물러나기'), B.btn('main', () => s.shut(), '이어서 싸운다')] });
    }
    const leave = () => { dead = true; (o.back || (() => B.go('lobby')))(); };

    // ───── 끝 ─────
    async function finish() {
      if (dead) return; if (F.over === 'win') {
        dead = true; auto = false; const G = B.G; G.wins++; for (const m of F.team) { const x = G.own[m.id]; if (x) x.b = (x.b || 0) + 1; } B.save(); foeIm.classList.add('fall'); B.audio.amb(null); await wait(1100); o.done(F); return;
      }
      // 쓰러졌다. 누군가 이름을 불러 준다
      tries++; const c = B.CALLERS.length > B.G.called.length; B.audio.amb(null); B.audio.play('lose', { vol: 0.6 }); await wait(700);
      const body = [h('p.lead', '무릎이 꺾였다. 귀에서 소리가 멀어진다.'), h('p', c ? `누군가 이름을 불러 주면 그 자리에서 일어날 수 있다. 대신 그 사람은 새벽을 잊는다. 아직 새벽을 기억하는 사람은 ${B.T(String(B.left()))}명.` : '이제 새벽을 기억하는 사람이 없다. 처음부터 다시 하는 수밖에 없다.')];
      const s = B.sheet({ title: '쓰러졌다', close: false, body, foot: [B.btn('sub', () => { s.shut(); leave(); }, '물러나기'), B.btn(c ? 'sub' : 'main', () => { s.shut(); dead = true; B.go('fight', o); }, '처음부터 다시'), c && B.btn('main', async () => { s.shut(); await called(); }, '이름을 듣는다')] });
    }
    async function called() {
      const k = B.callOne(); busy = true; const w = h('div.callw', h('p.cl', `“${k.line}”`), h('p.cw', k.who), h('p.cs', '그 사람이 이름을 불러 주었고, 그 대신 새벽을 잊었다.')); el.appendChild(w); B.audio.play('named', { vol: 0.6 }); await new Promise(r => { const t = setTimeout(r, 5200); w.onclick = () => { clearTimeout(t); r(); }; }); w.classList.add('out'); setTimeout(() => w.remove(), 300);
      F.flush(); await show(F.rise()); B.audio.amb(song); busy = false; all(); await begin();
    }
    const onSize = () => { if (fx) fx.fit(); };
    // 자판: 숫자는 그 자리의 카드(한 번은 고르기, 두 번은 내기), E는 턴 마치기
    const onKey = e => { if (busy || dead || F.over || B.$('.shade') || e.ctrlKey || e.metaKey || e.altKey) return; const c = F.hand[+e.key - 1]; if (c) { if (sel === c) tryPlay(c); else { sel = c; [...hand.children].forEach(x => x.classList.toggle('sel', x.dataset.u === String(c.u))); drawInfo(); } } else if (/^[eEㄷ]$/.test(e.key)) endTurn(); };
    return {
      async enter() {
        fx = new B.FX(cv); window.addEventListener('resize', onSize); document.addEventListener('keydown', onKey); B.audio.amb(song); all(); await B.ready(def.img); if (dead) return;
        if (letters) nameEl.textContent = '굶은 넋'; bigWord(letters ? '이름을 찾는다' : def.n, letters ? '매듭 대신 글자를 모은다' : def.boss ? `매듭 ${B.count(def.knots + (def.offset || 0))}` : '싸움'); if (def.start) talk(def.start, 3000); await wait(1300); if (!dead) begin();
      },
      leave() { dead = true; auto = false; window.removeEventListener('resize', onSize); document.removeEventListener('keydown', onKey); B.audio.amb(null); }, F, tryPlay, endTurn
    };
  };
})();
