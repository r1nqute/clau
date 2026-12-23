'use strict';
// 표제, 로비, 이야기 목록, 업경, 설정, 그리고 맨 처음 켜는 곳
(function () {
  const B = window.B, h = B.h, $ = B.$, C = B.CAST;

  // 읽다 만 곳. 다 읽은 화이면 없다
  const left = () => { const at = B.G.at; return at && B.EPS[at.e] && at.e > B.G.ep ? { e: at.e, n: at.n, past: 1 } : null; };

  // ───── 표제 ─────
  B.ROOM.title = function (el) {
    const saved = B.G.ep > 0 || B.G.at, on = left(), num = h('b'), lab = h('span'); let tm = 0;
    const tick = () => { const now = Date.now(), z = B.ZERO, first = now < z, t = first ? z : B.bellAt(B.bellNo(now) + 1), s = Math.max(0, Math.floor((t - now) / 1000)), p = n => String(n).padStart(2, '0'), d = Math.floor(s / 86400); lab.textContent = first ? '제야의 종까지' : '다음 종까지'; num.textContent = `${d ? d + '일 ' : ''}${p(Math.floor(s % 86400 / 3600))}:${p(Math.floor(s % 3600 / 60))}:${p(s % 60)}`; };
    tick(); tm = setInterval(tick, 1000);
    const start = () => { B.audio.wake(); B.audio.bell(0.9); B.audio.amb(null); B.go('read', { e: 1 }); };
    B.put(el, [B.fill('t_key'), h('div.tin',
      h('h1.tname', '서른세', h('br'), '번째 종'), h('p.tsub', '모든 신화가 사실인 지구. 해가 여섯 개 뜨기까지 열흘 남았다.'),
      h('div.count', lab, num),
      h('div.tbtn' + (saved ? '.two' : ''), saved ? [B.btn('main', () => { B.audio.amb('lobby'); if (on) B.go('read', on); else B.go('lobby'); }, on ? '이어서 읽는다' : '이어서'), B.btn('sub', async () => { if (await B.confirm('처음부터', '지금까지 읽은 이야기와 함께 온 사람들이 모두 사라진다.', '처음부터 한다')) { const o = B.G.ends; B.G = B.fresh(); B.G.ends = o; B.save(); B.wearLoss(); start(); } }, '처음부터')] : B.btn('main', start, '보신각으로 간다')),
      h('p.fine', '이야기를 읽고, 종을 쳐서 사람을 부르고, 장단을 맞춰 싸운다. 돈은 게임 속 은화만 쓴다.'))]);
    return { enter() { B.audio.amb('title'); }, leave() { clearInterval(tm); } };
  };

  // ───── 로비 ─────
  B.OPEN = { bell: [1, '종 치기는 1화를 읽으면 열린다'], party: [1, '편성은 1화를 읽으면 열린다'], pot: [1, '밥상은 1화를 읽으면 열린다'], patrol: [2, '순찰은 2화를 읽으면 열린다'] };
  B.isOpen = k => !B.OPEN[k] || B.G.ep >= B.OPEN[k][0];
  const ICON = {
    bell: '<path d="M7 18c-1-4 .2-11 5-11s6 7 5 11z"/><path d="M12 7V4M5.500 18h13M12 18v2.500"/>', people: '<circle cx="9" cy="8.500" r="3.300"/><path d="M3 19.500c0-4 2.600-6 6-6s6 2 6 6M15.500 5.600a3.300 3.300 0 0 1 0 5.900M17.500 14c2.200.6 3.500 2.500 3.500 5.500"/>',
    party: '<path d="M4 20V10M8 20V7M12 20V4M16 20V7M20 20V10"/>', pot: '<path d="M4 11h16a8 8 0 0 1-5 7.400V20H9v-1.600A8 8 0 0 1 4 11z"/><path d="M9 7.500c0-1.500 1.200-1.500 1.200-3M13.500 7.500c0-1.500 1.200-1.500 1.200-3"/>',
    patrol: '<path d="M9 3h6v4l2 3v9H7v-9l2-3z"/><path d="M9 7h6M10 13h4v3h-4z"/>', mirror: '<circle cx="12" cy="10" r="6.500"/><circle cx="12" cy="10" r="4"/><path d="M12 16.500V21M9 21h6"/>'
  };
  const icon = k => { const s = h('span.ic'); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`; return s; };

  B.ROOM.lobby = function (el) {
    const G = B.G, id = B.has(G.face) ? G.face : 'dawn', m = C[id]; let last = -1, tm = 0;
    const say = h('div.lsay'), talk = () => { let i; do i = (Math.random() * (m.say.length + 1)) | 0; while (i === last); last = i; B.clear(say).append(h('span', B.nick(id)), h('div.bub' + (m.sign ? '.sign' : ''), i ? m.say[i - 1] : m.quote)); };
    const tag = h('button.belltag', { type: 'button', onclick: take });
    function due() { const n = G.ep ? B.bellDue() : 0; tag.className = 'belltag' + (n ? ' due' : ''); B.clear(tag); if (n) tag.append(icon('bell'), h('b', '종이 울렸다'), h('span', `은화 ${B.N(n * B.FARE)}닢 받기`)); else tag.append(h('span', '다음 종'), h('b', B.lost('time') ? '언젠가' : B.T(B.span(B.bellAt(B.bellNo() + 1) - Date.now())))); tag.hidden = !G.ep; }
    function take() { if (!B.bellDue() || !G.ep) { B.toast('종은 서른세 시간마다 운다. 진짜 시계로.'); return; } B.audio.wake(); const n = B.bellTake(); B.audio.bell(0.9); B.ripple(el, 5); B.toast(`은화 ${B.N(n * B.FARE)}닢을 받았다`, 'coin'); due(); purse.replaceWith(purse = B.purse()); }
    let purse = B.purse();
    const nx = B.EPS[Math.min(G.ep + 1, B.EPS.length - 1)], fin = G.ep >= B.EPS.length - 1, at = left(), ep = at ? B.EPS[at.e] : nx;
    const go = B.btn('go', () => fin ? B.go('last') : B.go('read', at || { e: nx.n }), B.im(ep.cov, { a: 0.6 }), h('div', h('small', fin ? '마지막 밤' : B.T(`${ep.n}화`) + (at ? ' · 읽던 곳부터' : ' · ' + B.T(ep.d))), h('b', fin ? '종을 다시 친다' : ep.t)), B.ic('down'));
    const T = [['bell', '종 치기', G.ep && (G.coin >= B.FARE * 10 || !G.ten)], ['people', '사람들', Object.values(G.own).some(o => o.s)], ['party', '편성', 0], ['pot', '밥상', G.ep && G.rice >= B.potCost(G.pot) && G.pot < B.POTMAX], ['patrol', '순찰', (G.ep >= B.OPEN.patrol[0] && !G.tips.n1) || (G.ep >= B.KINGEP && !G.tips.k1)], ['mirror', '업경', 0]];
    const nav = h('nav.tabs6', T.map(([k, t, dot]) => { const b = h('button' + (dot ? '.new' : ''), { type: 'button', onclick: () => { B.audio.wake(); B.tap(); if (B.isOpen(k)) B.go(k, {}); else B.toast(B.OPEN[k][1]); } }, icon(k), t); if (!B.isOpen(k)) b.style.opacity = 0.5; return b; }));
    const mid = h('button.lmid', { type: 'button', 'aria-label': `${B.nick(id)}에게 말을 건다`, onclick: () => { B.audio.wake(); B.tap(); talk(); } }, say), all = G.ep ? B.btn('all', () => B.go('story'), '지난 이야기 모두 보기') : null;
    B.put(el, [h('div.stage', B.fill('p_' + id)), h('div.ltop', purse, B.icbtn('gear', '설정', B.settings)), tag, mid, h('div.dock', go, all, nav)]);
    talk(); due(); tm = setInterval(due, 30000);
    return { enter() { B.audio.amb('lobby'); if (G.ep === 1) B.tip('l1', '보신각', ['여기가 새벽의 일터다. 이야기 사이마다 이리로 돌아온다.', '종을 치면 사람이 오고, 밥상에 반찬이 늘면 모두가 세진다. 그림 속 사람을 누르면 말을 한다.']); }, leave() { clearInterval(tm); } };
  };

  // ───── 이야기 목록 ─────
  B.ROOM.story = function (el) {
    const G = B.G, L = B.EPS.slice(1), wipe = B.lost('path');
    B.put(el, [B.bar('이야기', () => B.go('lobby'), B.purse()), h('div.page', h('div.eps', L.map(e => {
      const done = e.n <= G.ep, now = e.n === G.ep + 1, b = h('button.epc' + (now ? '.now' : '') + (!done && !now ? '.off' : '') + (done && wipe ? '.nores' : ''), { type: 'button', disabled: !done && !now, onclick: () => { B.audio.wake(); B.tap(); B.go('read', now && G.at && G.at.e === e.n ? { e: e.n, n: G.at.n, past: 1 } : { e: e.n }); } }, B.im(e.cov, { a: 0.76 }), h('div', h('small', B.T(`${e.n}화 · ${e.d}`)), h('b', done && wipe ? '\u00a0' : done || now ? e.t : '아직')));
      return b;
    })))]);
    return { enter() { B.audio.amb('lobby'); const n = $('.now', el); if (n) n.scrollIntoView({ block: 'center' }); } };
  };

  // ───── 업경: 새벽의 무게 ─────
  B.ROOM.mirror = function (el) {
    const G = B.G, w = B.weight(), n = B.CALLERS.length;
    B.put(el, [B.bar('업경', () => B.go('lobby')), h('div.page',
      h('div.mirr', h('span', '윤새벽의 무게'), h('b', B.N(w) + '근'), h('span', B.WGRADE(w)), h('span', B.T(`기억하는 이 ${B.left()}명`))),
      h('h2.sech', '매듭에 내놓은 것', h('small', B.T(`${G.lost.length}가지`))), G.lost.length ? h('div.lossl', G.lost.map(k => { const l = B.LOSS[k]; return l && h('div', h('b', l.t), h('p', l.sense ? l.s : l.say)); })) : h('p', '아직 없다.'),
      h('h2.sech', '이름을 찾아 준 넋', h('small', B.T(`${G.named.length}명`))), G.named.length ? h('div.names', G.named.map(x => h('div', h('b', x.n), x.w ? h('p', x.w) : null))) : h('p', '아직 없다.'),
      h('h2.sech', '새벽을 기억하는 사람', h('small', B.T(`${n}명 가운데 ${B.left()}명`))), h('p', '싸우다 쓰러지면 이 가운데 하나가 이름을 불러 준다. 그리고 새벽을 잊는다.'), h('div.callers', { style: { marginTop: '12px' } }, B.CALLERS.map((c, i) => h('span' + (G.called.includes(i) ? '.off' : ''), c[0]))))]);
    return { enter() { B.audio.amb('lobby'); } };
  };

  // ───── 설정 ─────
  B.settings = function () {
    const row = (t, on, f) => h('label', t, h('input', { type: 'checkbox', checked: on ? true : null, onchange: e => { f(e.target.checked); } }));
    const s = B.sheet({
      title: '설정', body: [h('div.opts',
        row('소리', !B.audio.muted, () => { B.audio.wake(); B.audio.toggle(); }), row('글자 크게', B.opt.big, v => { B.setOpt('big', v ? 1 : 0); B.wearLoss(); }), row('움직임 줄이기', B.opt.calm, v => { B.setOpt('calm', v ? 1 : 0); B.wearLoss(); }), row('고유 카드 연출 보기', B.opt.cut, v => B.setOpt('cut', v ? 1 : 0)), B.lost('run') ? null : row('싸움 빠르게', B.opt.fast, v => B.setOpt('fast', v ? 1 : 0))),
      h('div.two', B.btn('sub', () => { s.shut(); B.go('title'); }, '표제로'), B.btn('sub', async () => { s.shut(); if (await B.confirm('처음부터', '지금까지 읽은 이야기와 함께 온 사람들이 모두 사라진다.', '처음부터 한다')) { const o = B.G.ends; B.G = B.fresh(); B.G.ends = o; B.save(); B.wearLoss(); B.go('title'); } }, '처음부터')),
      h('div.cred', h('p', B.cloud.doc && B.cloud.ok ? '진행은 이 기기와 내 계정에 함께 저장된다.' : B.store.ok ? '진행은 이 기기에 저장된다.' : '이 브라우저가 저장을 막고 있다. 창을 닫으면 처음부터 시작한다.'), h('p', '그림: AI Horde에서 Anima Turbo로 만든 것을 골라 썼다. 소리: 녹음 없이 그때그때 합성한다. 글꼴: 송명, IBM Plex Sans KR, 검은고딕(모두 OFL).'))]
    });
  };

  // ───── 켜기 ─────
  B.start = async function (d) {
    B.load(); B.wearLoss(); if (d && d.G && d.G.v === 2 && (d.G.ts || 0) >= (B.G.ts || 0)) B.G = Object.assign(B.fresh(), d.G);
    const w = (d && d.here) || B.tab.take(), at = left();                 // 새로고침했거나 하는 중에 새 판이 올라왔으면 있던 방으로
    try {
      if (!w || !B.ROOM[w.name] || w.name === 'title') B.go('title');
      else if (at && (w.sub || (w.name === 'read' && w.arg.e === at.e))) B.go('read', at);
      else B.go(w.sub ? 'lobby' : w.name, w.arg || {});
    } catch (e) { B.go('title'); }
    const got = await B.cloud.open(); if (!got) return;                  // 다른 기기에서 하던 것이 계정에 있을 때
    const blank = !B.G.ep && !B.G.at;                                   // 이 기기에서 아직 아무것도 안 했으면 묻지 않고 잇는다
    const yes = blank || await B.confirm('다른 기기에서 하던 것', `계정에는 ${got.G.ep}화까지 읽은 진행이 있다. ${B.G.ep ? `이 기기에서는 ${B.G.ep}화까지 읽었다` : '이 기기에서는 막 시작했다'}. 어느 쪽으로 이어서 할까?`, '계정 것으로', '이 기기 것으로');
    if (yes) { B.G = Object.assign(B.fresh(), got.G); B.cloud.settle(got.ts); B.wearLoss(); B.go(blank ? 'title' : 'lobby'); }
    else if (yes === false) B.cloud.settle(got.ts);                     // 창을 그냥 닫으면 계정의 것은 그대로 두고 다음에 다시 묻는다
  };
  B.boot = function () {
    const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ G: B.G, here: B.where() }));
    if (hot && hot.ready) hot.ready(B.start); else B.start((hot && hot.data) || {});
  };
})();
