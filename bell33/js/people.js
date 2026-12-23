'use strict';
// 종 치기(뽑기), 사람들(도감), 편성, 밥상
(function () {
  const B = window.B, h = B.h, $ = B.$, C = B.CAST;
  const WAY = id => B.WAYC[C[id].way];

  // 얼굴 칸 하나
  B.cell = function (id, o) {
    o = o || {}; const m = C[id], own = B.G.own[id], b = h('button.pcell.' + WAY(id) + (own ? '' : '.none') + (m.ring ? '.r' + m.ring : '') + (own && own.s ? '.new' : '') + (o.cls ? '.' + o.cls : ''), { type: 'button', 'aria-label': own ? `${m.name}, ${m.job}` : `아직 오지 않은 사람. ${m.seatName || ''} 자리`, onclick: () => { B.tap(); o.on && o.on(id); } }, B.im('s/' + id, { a: 1.22, lazy: 0 }), h('i.wdot'), own && o.n !== 0 ? B.rings(own.n) : null, h('span.nme', own ? B.nick(id) : m.seatName || '?'));
    return b;
  };

  // ───── 종 치기 ─────
  B.ROOM.bell = function (el, arg) {
    const G = B.G; let busy = false;
    const back = arg.back || (() => B.go('lobby')), pity = h('p'), btns = h('div'), purseBox = h('div', B.purse());
    const lv = r => `${B.N(Math.round(B.RATE[r] * 100))}%`;
    function draw() {
      B.clear(purseBox).append(B.purse()); pity.textContent = B.T(`세 번 울리는 사람은 늦어도 ${B.PITY - G.dry}번 안에 온다`); B.clear(btns);
      if (!G.ten) btns.append(h('div', { style: { display: 'grid' } }, B.btn('main.pullb', () => pull(10), '열 번 친다', h('small', '첫 차비는 명부 3청이 낸다'))));
      else btns.append(h('div.two', B.btn('sub.pullb', () => pull(1), '한 번 친다', h('small', `은화 ${B.N(B.FARE)}닢`)), B.btn('main.pullb', () => pull(10), '열 번 친다', h('small', `은화 ${B.N(B.FARE * 10)}닢`))));
    }
    B.put(el, [B.bar('종 치기', back, purseBox), h('div.stage', B.fill('g_bell'), h('div.cap', h('div', h('h2', '누가 들을까'), pity))),
      h('div.bdesk', h('div.rate', [1, 2, 3].map(r => h('div', B.rings(r), h('b', lv(r)), ['', '가까운 데서 온다', '먼 데서 온다', '산도 넘어온다'][r]))), btns, h('div.links', h('button', { type: 'button', onclick: rules }, '울림표'), h('button', { type: 'button', onclick: () => B.go('people', { back: () => B.go('bell', arg) }) }, '올 수 있는 사람')))]);
    draw();
    function rules() {
      B.sheet({ title: '울림표', body: [h('p', B.T(`종을 치면 누군가 듣고 온다. 한 번 울리면 ${lv(1)}, 두 번이면 ${lv(2)}, 세 번이면 ${lv(3)}다. 같은 울림 안에서는 아직 오지 않은 사람이 세 배 잘 듣는다.`)), h('p', B.T('열 번을 한꺼번에 치면 두 번 넘게 울리는 사람이 적어도 한 명 온다. 서른세 번 안에는 세 번 울리는 사람이 반드시 온다.')), h('p', B.T('이미 온 사람이 또 들으면 그 사람의 울림이 하나 는다. 울림 하나마다 힘과 체력이 8% 오르고, 셋이면 고유 카드가 세진다. 다섯이 차면 차비를 은화로 돌려준다.')), h('p', '은화는 이야기, 순찰, 그리고 서른세 시간마다 우는 진짜 종에서 나온다. 살 수는 없다.'),
        [3, 2, 1].map(r => h('div.exp', h('b', B.rings(r)), h('p', B.POOL[r].map(id => `${B.nick(id)}(${C[id].seatName})`).join(', '))))] });
    }
    async function pull(n) {
      if (busy) return; const cost = n === 10 && !G.ten ? 0 : n * B.FARE; if (G.coin < cost) { B.toast(`은화가 ${B.N(cost - G.coin)}닢 모자란다`, 'coin'); return; }
      busy = true; G.coin -= cost; const R = n === 10 ? B.pullTen() : [B.pullOne()]; B.save(); await ring(el, R); draw(); busy = false; if (arg.first) back();
    }
    return { enter() { B.audio.amb('bell'); }, pull };
  };

  // 종이 울리고 사람이 온다
  function ring(host, R) {
    return new Promise(done => {
      const top = Math.max(...R.map(r => r.ring)), box = h('div.pull'); let skip = false, next = null, tm = 0;
      const wait = ms => new Promise(r => { next = () => { clearTimeout(tm); next = null; r(); }; tm = setTimeout(() => next && next(), B.quick ? 5 : ms); });
      const sk = R.length > 1 ? h('div.pskip', B.btn('sub', () => { skip = true; if (next) next(); }, '건너뛰기')) : null;
      box.addEventListener('click', e => { if (!e.target.closest('button') && next) next(); }); host.appendChild(box); if (sk) box.appendChild(sk);
      (async () => {
        B.audio.amb(null);
        for (let i = 1; i <= top && !skip; i++) { // 울림
          const s = h('div.ringing.r' + i, B.fill('g_hand'), [0, 0.18, 0.36].map(d => h('i.wv', { style: { animationDelay: d + 's' } })), h('span.word', ['덩', '덩!', '덩!!'][i - 1])); box.insertBefore(s, sk); B.audio.bell(0.6 + i * 0.12, { pitch: 1 + (i - 1) * 0.12 }); await wait(i === top ? 1250 : 900); if (i < top) s.remove(); else setTimeout(() => s.remove(), 60);
        }
        for (const r of R) { // 온 사람
          if (skip) break; const m = C[r.id], s = h('div.come', B.fill('p_' + r.id), h('div.cin', h('span.cnew' + (r.fresh ? '' : '.up'), r.fresh ? '처음 왔다' : r.up ? `울림 ${B.count(r.up)}` : `은화 ${B.N(r.back)}닢을 돌려준다`), h('h2', m.name), h('p.m', B.rings(m.ring), ` ${m.from} · ${m.job}`), h('p.q', `“${m.quote}”`)));
          for (const x of box.querySelectorAll('.come')) x.remove(); box.insertBefore(s, sk); B.audio.play(r.ring === 3 ? 'named' : 'found', { vol: r.ring === 3 ? 0.7 : 0.45 }); if (r.ring === 3) B.audio.play('knot', { vol: 0.6 }); await wait(r.fresh ? 60000 : 1500);
        }
        if (R.length === 1) { box.remove(); B.audio.amb('bell'); return done(); }
        for (const x of box.querySelectorAll('.come,.ringing')) x.remove(); if (sk) sk.remove();
        const g = h('div.sumg', R.map((r, i) => h('button.got.r' + r.ring, { type: 'button', style: { animation: `up .3s ${i * 0.05}s both` }, 'aria-label': `${C[r.id].name}, 울림 ${B.count(r.ring)}`, onclick: () => { B.tap(); B.profile(r.id, box); } }, B.fill('p_' + r.id, '', 'half'), h('span.tag' + (r.fresh ? '' : '.up'), r.fresh ? '새로' : r.up ? '울림 ' + B.count(r.up) : `은화 ${B.N(r.back)}`), h('span.gin', B.rings(r.ring), h('span', B.nick(r.id))))));
        box.appendChild(h('div.sum', h('h2', '온 사람들'), g, B.btn('main', () => { box.remove(); B.audio.amb('bell'); done(); }, '문을 닫는다'))); B.audio.play('ok', { vol: 0.5 });
      })();
    });
  }

  // ───── 사람들 ─────
  B.ROOM.people = function (el, arg) {
    const back = arg.back || (() => B.go('lobby')), pg = h('div.page'); let f = arg.f || '모두';
    function draw() {
      const ok = id => f === '모두' || C[id].way === f, seat = []; for (let i = 1; i <= 33; i++) seat.push(i);
      B.clear(pg).append(h('div.filt', ['모두', '소리', '이름', '몸', '끈'].map(w => h('button' + (w === f ? '.on' : ''), { type: 'button', onclick: () => { f = arg.f = w; B.tap(); draw(); } }, w))),
        h('h2.sech', '길동무', h('small', B.T(`${B.FRIENDS.filter(B.has).length + 1} / ${B.FRIENDS.length + 1}`))), h('div.grid', ['dawn'].concat(B.FRIENDS).filter(ok).map(cell)),
        h('h2.sech', '서른세 자리', h('small', B.T(`${seat.filter(i => B.SEATS[i] && B.has(B.SEATS[i])).length} / 33`))), h('div.grid', seat.map(i => { const id = B.SEATS[i], e = B.EMPTY[i]; if (e) return f === '모두' ? h('button.pcell.none', { type: 'button', onclick: () => { B.tap(); B.sheet({ title: `${B.N(i)}번 자리 · ${e.seatName}`, body: [h('p.lead', e.name), h('p', e.t)] }); } }, B.im(i === 29 ? 'b_office' : 'b_maze', { a: 1.22 }), h('span.seat', B.N(i)), h('span.nme', e.seatName)) : null; if (!ok(id)) return null; const c = cell(id); c.appendChild(h('span.seat', B.N(i))); return c; })));
    }
    const cell = id => B.cell(id, { on: () => B.has(id) || id === 'dawn' ? B.profile(id, el, draw) : B.sheet({ title: C[id].seatName ? `${C[id].seatName}의 자리` : '길동무', body: [h('p.lead', C[id].ring ? '아직 종소리가 닿지 않았다.' : '이야기를 읽다 보면 만난다.'), h('p', C[id].from + '에 산다고 한다.'), C[id].ring ? h('p', B.rings(C[id].ring), ` 울림 ${B.count(C[id].ring)}`) : null, C[id].king ? h('p', '대리인 대전에서 이기면 종을 치지 않아도 온다.') : null] }) });
    draw(); B.put(el, [B.bar('사람들', back), pg]);
    return { enter() { B.audio.amb('lobby'); } };
  };

  // 한 사람
  B.profile = function (id, host, after) {
    const m = C[id], G = B.G, own = G.own[id] || { n: 1, b: 0 }; if (own.s) { delete own.s; B.save(); }
    const st = B.statOf(id), v = k => B.N(Math.max(1, Math.round(st.pow * k))), row = (k, t) => t ? [h('dt', k), h('dd', t)] : null, need = 3 - (own.b || 0), tale = h('section');
    const card = k => { const d = B.card({ who: id, k }), t = d.def.t(v, {}); return h('div', h('b', B.lost('noun') ? '그거' : d.n || '(이름이 남지 않는다)'), B.wayTag(d.way), h('small', { style: { marginLeft: '8px', fontSize: '14px' } }, `숨 ${B.N(d.cost)}`), h('p', t)); };
    function open() {
      B.clear(tale); if (need > 0 && id !== 'dawn') { tale.append(h('div.tale', h('h3', '사연'), h('p', B.T(`함께 세 번 싸우면 들려준다. 앞으로 ${need}번.`)))); return; }
      if (!own.t) { tale.append(h('div.tale', h('h3', '사연'), B.btn('main', () => { own.t = 1; G.coin += 11; B.save(); B.toast('이야기를 들어 준 값으로 은화 ' + B.N(11) + '닢', 'coin'); open(); }, '듣는다'))); return; }
      tale.append(h('div.tale', h('h3', '사연'), m.tale.map(([w, t]) => { const nm = w === 'me' ? B.nick(id) : w ? B.who(w).name : ''; return nm ? h('div.tl', h('b', nm), h('p', t)) : h('p', t); })));
    }
    open(); const inP = () => G.party.includes(id), pb = B.btn('sub', () => { if (inP()) { if (G.party.length < 2) return B.toast('한 사람은 있어야 한다'); G.party.splice(G.party.indexOf(id), 1); } else if (G.party.length < 5) G.party.push(id); else return B.toast('편성이 다섯으로 찼다'); B.save(); pb.textContent = inP() ? '편성에서 빼기' : '편성에 넣기'; }, inP() ? '편성에서 빼기' : '편성에 넣기');
    const box = h('div.who1', h('div.wtop', B.fill('p_' + id), B.icbtn('x', '닫기', () => { box.remove(); after && after(); }), h('div.wnm', h('h2', m.name), h('p', `${m.from} · ${m.job}`))),
      h('div.wbody', h('p.q', `“${m.quote}”`), h('p', m.about), h('dl.facts', { style: { margin: 0 } }, row('나이', m.age ? B.T(m.age + '살') : m.ageT), row('자리', m.seat ? B.T(`${m.seat}번 ${m.seatName}`) : '길동무'), row('갈래', m.way), row('울림', B.rings(own.n)), row('힘 / 체력', B.T(`${Math.round(st.pow)} / ${Math.round(st.hp)}`)), row('치른 값', m.price), m.know ? row('아는 이름', B.T(`${B.comma(m.know[0])} · ${m.know[1]}`)) : null),
        h('div.wcards', card('u'), card(0), card(1)), tale),
      G.ep ? h('div.wacts', pb, B.btn('main', () => { G.face = id; B.save(); B.toast(`${B.j(B.nick(id), '이')} 보신각에 선다`); }, '보신각에 세우기')) : null);
    host.appendChild(box); return box;
  };

  // ───── 편성 ─────
  B.ROOM.party = function (el, arg) {
    const G = B.G, foe = arg.foe && B.FOES[arg.foe], pg = h('div.page'), back = arg.back || (() => B.go('lobby')); let sel = null, look = null;
    G.party = G.party.filter(B.has);
    function draw() {
      const top = pg.scrollTop, T = B.teamOf(), hp = T.reduce((a, m) => a + m.hp, 0), pw = T.reduce((a, m) => a + m.pow, 0) / (T.length || 1), ids = Object.keys(G.own).sort((a, b) => (C[b].ring || 1.5) - (C[a].ring || 1.5) || G.own[b].n - G.own[a].n);
      B.put(B.clear(pg), [foe ? h('p.lead', { style: { marginBottom: '12px' } }, `${B.j(foe.letters ? '굶은 넋' : foe.n, '과')} 싸운다. ${foe.weak ? foe.weak.join(', ') + '에 약하다. ' : ''}${foe.stout ? foe.stout.join(', ') + '에 강하다.' : ''}`) : h('p', { style: { marginBottom: '12px' } }, '왼쪽 자리가 첫 박이다. 카드는 작은 자리에서 큰 자리로 이어 낼 때 장단이 붙는다.'),
        h('div.slots', [0, 1, 2, 3, 4].map(i => { const id = G.party[i]; return h('button.sl' + (sel === i ? '.sel' : ''), { type: 'button', 'aria-label': `${B.BEAT[i]} 자리`, onclick: () => slot(i) }, h('span.bt', B.BEAT[i]), id ? [B.im('s/' + id, { a: 1.22 }), h('span.nme', B.nick(id))] : h('span.emp', '비었다')); })),
        h('div.pstat', h('span', B.T(`체력 ${Math.round(hp)}`)), h('span', B.T(`힘 ${pw.toFixed(1)}`)), h('span', B.T(`반찬 ${G.pot}가지`)), foe && foe.lv > 2 ? h('span', B.T(`반찬 ${foe.lv}가지면 넉넉하다`)) : null),
        h('div.pbtn', B.lost('way') ? null : B.btn('sub', () => { G.party = B.advise(foe); sel = null; B.save(); draw(); }, '알아서 짜기'), sel !== null && G.party[sel] && G.party.length > 1 ? B.btn('sub', () => { G.party.splice(sel, 1); sel = null; B.save(); draw(); }, '이 자리 비우기') : null, arg.back ? B.btn('main', back, '이대로 간다') : null),
        look ? h('div', { style: { margin: '6px 0 4px' } }, h('div.hand', { style: { height: 'auto', justifyContent: 'flex-start' } }, ['u', 0, 1].map(k => B.cardEl({ who: look, k, slot: 0 }, null, true))), h('p', { style: { fontSize: '15px', marginTop: '6px' } }, B.card({ who: look, k: 'u' }).def.t(k => B.N(Math.round(B.statOf(look).pow * k)), {}))) : null,
        h('h2.sech', '온 사람들', h('small', B.T(`${ids.length}명`))), h('div.grid', ids.map(id => B.cell(id, { cls: G.party.includes(id) ? 'in' : '', on: tapWho })))]);
      pg.scrollTop = top;
    }
    function slot(i) { B.tap(); if (sel === null) { sel = i < G.party.length ? i : null; if (sel === null) B.toast('아래에서 사람을 고르면 이 자리에 선다'); else look = G.party[i]; } else if (sel === i) sel = null; else if (i < G.party.length) { const t = G.party[sel]; G.party[sel] = G.party[i]; G.party[i] = t; sel = null; B.save(); } else sel = null; draw(); }
    function tapWho(id) { look = id; const i = G.party.indexOf(id); if (sel !== null && i < 0) { G.party[sel] = id; sel = null; } else if (i >= 0) { if (sel !== null && sel !== i) { const t = G.party[sel]; G.party[sel] = id; G.party[i] = t; sel = null; } else sel = i; } else if (G.party.length < 5) G.party.push(id); else B.toast('바꿀 자리를 먼저 누른다'); if (G.own[id].s) delete G.own[id].s; B.save(); draw(); }
    draw(); B.put(el, [B.bar('편성', back), pg]);
    return { enter() { B.audio.amb('lobby'); B.tip('p1', '편성', ['다섯 사람이 카드 열다섯 장을 들고 온다. 자리 순서가 곧 장단이다.', '자리를 누르고 다른 자리나 사람을 누르면 바뀐다.']); } };
  };

  // ───── 밥상 ─────
  B.ROOM.pot = function (el, arg) {
    const G = B.G, pg = h('div.page'), pb = h('div', B.purse()); let fresh = -1;
    function draw() {
      const c = B.potCost(G.pot), full = G.pot >= B.POTMAX; B.clear(pb).append(B.purse());
      B.clear(pg).append(h('div.table', B.im('c_rice', { a: 0.6 }), h('div.tx', h('h2', full ? '상이 다 찼다' : B.T(`반찬 ${G.pot}가지`)), h('p', B.T(`같은 솥 밥을 먹는 사람은 함께 자란다. 지금 모두의 힘과 체력이 ${Math.round((B.potMul() - 1) * 100)}% 늘어 있다.`)), h('div.dishes', B.DISH.slice(0, G.pot).map((d, i) => h('span' + (i === fresh ? '.new' : ''), d))),
        full ? null : B.btn('main', () => { if (!B.feed()) { B.toast(`쌀이 ${B.N(c - G.rice)}되 모자란다`, 'rice'); return; } fresh = G.pot - 1; B.audio.play('pot', { vol: 0.2 }); B.toast(`상에 ${B.j(B.DISH[fresh], '이')} 올랐다`, 'rice'); draw(); }, B.T(`한 가지 더 올린다 · 쌀 ${c}되`)))));
    }
    draw(); B.put(el, [B.bar('밥상', arg.back || (() => B.go('lobby')), pb), pg]); return { enter() { B.audio.amb('lobby'); } };
  };
})();
