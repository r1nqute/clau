'use strict';
// 화면 공용: 그림 잘라 쓰기, 화면 바꾸기, 창, 알림, 아이콘
(function () {
  const B = window.B, h = B.h, C = B.CAST;

  // ───── 말하는 사람 ─────
  // 여기 없는 이름은 cast.js에서 찾는다
  B.WHO = {
    old: { name: '노인', img: 'p_old' }, baksun: { name: '박순', img: 'p_baksun' }, hakon: { name: '하콘 베르그', img: 'p_hakon' }, hortensia: { name: '오르텐시아 킨테라', img: 'p_hortensia' }, marmot: { name: '마멋', img: 'c_marmot' },
    oh: { name: '오덕배', img: 'm_neok' }, mom: { name: '어머니의 목소리' }, none: { name: '' }, all: { name: '모두' },
    many: { name: '여럿', img: 'm_many' }, bakunawa: { name: '바쿠나와', img: 'm_bakunawa' }, fenrir: { name: '펜리르', img: 'm_fenrir' }, echo: { name: '되울림', img: 'm_echo' }, zero: { name: '0번', img: 'm_zero' }, wuzhiqi: { name: '무지기', img: 'm_wuzhiqi' },
    dokkaebi: { name: '도깨비', img: 'm_dokkaebi' }, draugr: { name: '드라우그', img: 'm_draugr' },
    granny: { name: '할머니', img: 'p_fates' }, daughter: { name: '대학생', img: 'p_fates_d' }, tailor: { name: '재단사', img: 'p_fates_t' }
  };
  B.who = id => B.WHO[id] || (C[id] ? { name: B.nick(id), img: 'p_' + id, job: C[id].job, way: C[id].way } : { name: id });
  B.big = id => (B.WHO[id] && B.WHO[id].img) || 'p_' + id;            // 큰 그림
  B.face = id => { const k = B.big(id), s = 's/' + k.slice(2); return k[0] === 'p' && B.ART[s] ? s : k; };   // 카드와 목록에 쓰는 작은 얼굴

  // ───── 그림 ─────
  // B.ART[열쇠] = [너비, 높이, 두 눈 사이 x, y, 얼굴 높이]  (0~1)
  B.ART = B.ART || {};
  B.src = k => 'img/' + ((B.ART[k] && B.ART[k][5]) || k) + '.webp';
  const ZOOM = { eyes: 1.75, face: 0.72, bust: 0.42, half: 0.27, king: 0.3 }, MID = { eyes: 0.5, face: 0.46, bust: 0.4, half: 0.33, king: 0.43 };
  // 담을 칸의 높이/너비(a)에 맞춰 얼굴을 원하는 크기로 놓는다
  B.pos = function (key, crop, a) {
    const A = B.ART[key] || [832, 1216, 0.5, 0.3, 0.2], r = A[1] / A[0]; let z = Math.max(1, a / r), cx = 0.5, cy = 0.5, fx = 0.5, fy = 0.5;
    if (crop && crop.startsWith('sky')) return { size: (z * 100).toFixed(1) + '% auto', at: '50% ' + (crop.slice(3) || 0) + '%' };   // 위쪽에 맞추기: 싸움 화면
    if (A[2] !== undefined) { fx = A[2]; fy = A[3]; }
    if (ZOOM[crop] && A[4]) { z = Math.max(z, ZOOM[crop] * a / (r * A[4])); cy = MID[crop]; }
    else if (crop === 'top' || (!crop && A[2] !== undefined && a > 0.9)) cy = 0.34;
    const px = Math.abs(1 - z) < 1e-4 ? 50 : B.clamp((cx - fx * z) / (1 - z) * 100, 0, 100), py = Math.abs(a - z * r) < 1e-4 ? 50 : B.clamp((cy * a - fy * z * r) / (a - z * r) * 100, 0, 100);
    return { size: (z * 100).toFixed(1) + '% auto', at: px.toFixed(1) + '% ' + py.toFixed(1) + '%' };
  };
  const seen = new Set();
  B.im = function (key, o) {
    o = o || {}; const a = o.a || 1, p = B.pos(key, o.crop, a), el = h('div.im' + (o.cls ? '.' + o.cls : ''), { role: 'img', 'aria-label': o.alt || '' });
    el.style.backgroundSize = p.size; el.style.backgroundPosition = p.at; if (!o.free) el.style.aspectRatio = '1 / ' + a;
    const put = () => { el.style.backgroundImage = `url("${B.src(key)}")`; };
    if (o.lazy) el._put = put; else put();
    return el;
  };
  // 칸의 크기가 정해지지 않은 자리에 꽉 채우기. 칸이 바뀔 때마다 얼굴 자리를 다시 셈한다
  B.fill = function (key, cls, crop) {
    const el = h('div.im' + (cls ? '.' + cls : ''), { role: 'img', 'aria-label': '' }); el.style.backgroundImage = `url("${B.src(key)}")`; el.style.backgroundSize = 'cover'; el.style.backgroundPosition = '50% 30%';
    const fit = () => { const w = el.clientWidth, t = el.clientHeight; if (!w || !t) return; const p = B.pos(key, crop || '', t / w); el.style.backgroundSize = p.size; el.style.backgroundPosition = p.at; };
    if (window.ResizeObserver) new ResizeObserver(fit).observe(el); return el;
  };
  B.preload = keys => { for (const k of keys) if (k && !seen.has(k)) { seen.add(k); const i = new Image(); i.decoding = 'async'; i.src = B.src(k); } };
  B.ready = key => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => r(); i.src = B.src(key); setTimeout(r, 2500); });

  // ───── 아이콘: 붓이 아니라 자로 그은 선 ─────
  const I = {
    back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    coin: '<circle cx="12" cy="12" r="8.2"/><rect x="9.2" y="9.2" width="5.6" height="5.6"/>', rice: '<path d="M4 11h16a8 8 0 0 1-5 7.4V20H9v-1.6A8 8 0 0 1 4 11z"/><path d="M7 11c.4-3 2.6-4.6 5-4.6S16.600 8 17 11"/>',
    on: '<path d="M4 10v4h3l5 4V6L7 10z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', off: '<path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 10l5 5M21 10l-5 5"/>',
    auto: '<path d="M12 4a8 8 0 1 0 8 8"/><path d="M20 4v5h-5"/>', down: '<path d="M12 5v13M6.500 12.500L12 18l5.500-5.500"/>', fast: '<path d="M5 6l6 6-6 6M12.500 6l6 6-6 6"/>', bell: '<path d="M7 18c-1-4 .2-11 5-11s6 7 5 11z"/><path d="M12 7V4M5.500 18h13M12 18v2.500"/>', lock: '<rect x="6" y="11" width="12" height="8"/><path d="M8.500 11V8.500a3.500 3.500 0 0 1 7 0V11"/>', swap: '<path d="M4 9h14l-3-3M20 15H6l3 3"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', skip: '<path d="M6 6l8 6-8 6zM17 6v12"/>', hand: '<path d="M8 12V5.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8a6 6 0 0 1-6 6c-3 0-4.500-1.500-6-4.500L3.500 12.500c1-1 2.500-.8 3.200.2z"/>'
  };
  B.ic = (n, cls) => { const s = h('span.ic' + (cls ? '.' + cls : '')); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`; return s; };
  B.WAYC = { 소리: 'so', 이름: 'na', 몸: 'mo', 끈: 'kk', 자리: 'ja' };
  B.wayTag = (w, t) => h('span.way.' + B.WAYC[w], t || w);
  B.rings = n => { const s = h('span.rings', { 'aria-label': `울림 ${B.count(n)}` }); for (let i = 0; i < n; i++) s.appendChild(h('i')); return s; };

  // ───── 단추 ─────
  B.tap = () => { if (!B.lost('step')) B.audio.play('tick', { vol: 0.35, rev: 0.05 }); };
  B.btn = function (cls, on, ...kids) { const b = h('button.' + cls, { type: 'button', onclick: e => { B.audio.wake(); B.tap(); on(e, b); } }); for (const k of kids) B.put(b, k); return b; };
  B.icbtn = (icon, label, on) => { const b = B.btn('icb', on, B.ic(icon)); b.setAttribute('aria-label', label); return b; };

  // ───── 화면 바꾸기 ─────
  const app = () => B.$('#app'); let cur = null;
  B.ROOM = {};
  B.go = function (name, arg) {
    if (cur && cur.leave) cur.leave();
    B.closeAll(); const el = h('section.scr.' + name), old = cur && cur.el; cur = { name, arg, el };
    const r = B.ROOM[name](el, arg) || {}; Object.assign(cur, r);
    if (old) { old.classList.add('out'); old.inert = true; setTimeout(() => old.remove(), B.calm() ? 0 : 260); }
    app().appendChild(el); B.wearLoss(); if (cur.enter) cur.enter(); B.tab.put(B.where()); return cur;
  };
  B.here = () => cur;
  // 지금 있는 방. sub는 다른 방에서 잠깐 들른 방(돌아갈 길이 함수라 옮겨 적을 수 없다)
  B.where = () => { if (!cur) return null; const a = cur.arg || {}, sub = cur.name === 'fight' || !!(a.back || a.done); let arg = {}; if (!sub) try { arg = JSON.parse(JSON.stringify(a)); } catch (e) { /* 옮길 수 없는 것은 두고 간다 */ } return { name: cur.name, arg, sub }; };
  // 이 탭에서 있던 방. 새로고침하거나 새 판이 올라와 다시 켜져도 거기로 돌아온다. 꺼낼 때 지워서, 그 방이 탈이 나도 다음에는 표제가 뜬다
  B.tab = {
    put(v) { try { sessionStorage.setItem('bell33.here', JSON.stringify(v)); } catch (e) { /* 없어도 된다 */ } },
    take() { try { const v = JSON.parse(sessionStorage.getItem('bell33.here')); sessionStorage.removeItem('bell33.here'); return v; } catch (e) { return null; } }
  };
  // 내놓은 것이 화면에 남긴 자국
  B.wearLoss = () => { const c = document.documentElement.classList; c.toggle('nored', B.lost('red')); c.toggle('noecho', B.lost('echo')); B.audio.dry(B.lost('echo')); c.toggle('big', !!B.opt.big); c.toggle('calm', !!B.opt.calm); };

  // ───── 창과 알림 ─────
  const stack = [];
  B.sheet = function (o) { // {title, body, foot, cls, close}
    const box = h('div.sheet' + (o.cls ? '.' + o.cls : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || '' }), bg = h('div.shade', { onclick: e => { if (e.target === bg && o.close !== false) shut(); } }, box), from = document.activeElement;
    const shut = v => { const i = stack.indexOf(rec); if (i < 0) return; stack.splice(i, 1); bg.classList.add('out'); setTimeout(() => bg.remove(), B.calm() ? 0 : 180); if (from && from.isConnected && from.focus) from.focus({ preventScroll: true }); if (o.done) o.done(v); };
    if (o.title || o.close !== false) box.appendChild(h('header.sheeth', o.title ? h('h2', o.title) : h('span'), o.close !== false && B.icbtn('x', '닫기', () => shut())));
    B.put(box, h('div.sheetb', o.body)); if (o.foot) box.appendChild(h('footer.sheetf', o.foot));
    const rec = { shut, o }; stack.push(rec); app().appendChild(bg); const f = box.querySelector('button'); if (f && matchMedia('(hover:hover)').matches) f.focus({ preventScroll: true }); return { shut, box };
  };
  B.closeAll = () => { while (stack.length) { const s = stack[stack.length - 1]; s.o.done = null; s.shut(); } };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && stack.length && stack[stack.length - 1].o.close !== false) stack[stack.length - 1].shut(); });
  B.confirm = (title, text, yes, no) => new Promise(r => { let ans; const s = B.sheet({ title, body: h('p.lead', text), foot: [B.btn('sub', () => { ans = false; s.shut(); }, no || '그만둔다'), B.btn('main', () => { ans = true; s.shut(); }, yes)], done: () => r(ans) }); });
  B.toast = function (t, icon) { const box = B.$('#toast'), el = h('div.toast', icon && B.ic(icon), h('span', t)); box.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 2300 + Math.min(1600, t.length * 30)); };
  // 처음 한 번만 뜨는 도움말
  B.tip = function (id, title, text) { const G = B.G; if (G.tips[id]) return Promise.resolve(); G.tips[id] = 1; B.save(); return new Promise(r => { const s = B.sheet({ title, cls: 'tip', body: [].concat(text).map(t => h('p', t)), foot: B.btn('main', () => s.shut(), '알았다'), done: r }); }); };

  B.purse = () => { const G = B.G; return h('div.purse', h('span.coin', { 'aria-label': `은화 ${G.coin}닢` }, B.ic('coin'), h('b', B.N(G.coin))), h('span.riceq', { 'aria-label': `쌀 ${G.rice}되` }, B.ic('rice'), h('b', B.N(G.rice)))); };
  B.bar = (title, back, right) => h('header.bar', back ? B.icbtn('back', '돌아가기', back) : h('span'), h('h1', title), right || h('span'));

  // ───── 종 울림 그림 ─────
  B.ripple = function (box, n, cls) { if (B.calm() || B.lost('echo')) return; for (let i = 0; i < (n || 3); i++) { const r = h('i.rip' + (cls ? '.' + cls : ''), { style: { animationDelay: i * 0.22 + 's' } }); box.appendChild(r); setTimeout(() => r.remove(), 2600 + i * 220); } };

  // ───── 다른 기기에서도 이어 하기 (claude.ai에서 열었을 때만) ─────
  // 문서 하나에 { ts, dev, json }을 적는다. dev는 마지막으로 적은 기기. 다른 기기가 적은 것이 있으면
  // 고르기 전까지(hold) 아무것도 올리지 않는다. 그래야 먼저 하던 진행을 덮어쓰지 않는다.
  let dev = B.store.get('dev'); if (!dev) { dev = Math.random().toString(36).slice(2, 10); B.store.set('dev', dev); }
  const cloud = B.cloud = { doc: null, busy: false, again: false, ok: true, hold: false, sent: 0 };
  cloud.open = async function () {
    try {
      if (!window.claude || !window.claude.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
      const id = await user.id(); if (!id) return; const doc = db.doc('data/users/' + id + '/save'), s = await doc.get();
      if (s.metadata && s.metadata.fromCache && !s.exists) return;
      const d = s.exists ? s.data() : null, far = d && d.v === 2 && d.json && d.dev !== dev && d.ts !== B.store.get('syn');
      cloud.hold = !!far; cloud.doc = doc; if (far) return { ts: d.ts || 0, G: JSON.parse(d.json) };
      if (d) cloud.sent = d.ts; cloud.push();
    } catch (e) { cloud.doc = null; }
  };
  cloud.settle = ts => { cloud.hold = false; B.store.set('syn', ts); B.save(); cloud.push(); };       // 어느 쪽으로 이을지 골랐다
  cloud.push = async function () {
    const ts = B.G.ts; if (!cloud.doc || cloud.hold || !ts || ts === cloud.sent) return; if (cloud.busy) { cloud.again = true; return; } cloud.busy = true;
    try { await cloud.doc.set({ v: 2, ts, dev, json: JSON.stringify(B.G) }); cloud.ok = true; cloud.sent = ts; } catch (e) { cloud.ok = false; /* 다음에 다시 */ }
    cloud.busy = false; if (cloud.again) { cloud.again = false; cloud.later(); }
  };
  let tm = 0; cloud.later = () => { if (!cloud.doc || cloud.hold || tm) return; tm = setTimeout(() => { tm = 0; cloud.push(); }, 4000); };
  let soon = 0;
  B.save = () => { clearTimeout(soon); soon = 0; B.G.ts = Date.now(); B.store.set('run', B.G); cloud.later(); };
  B.saveSoon = () => { if (!soon) soon = setTimeout(B.save, 900); };                              // 읽는 동안처럼 잇달아 불릴 때
  const flush = () => { if (soon) B.save(); cloud.push(); };                                     // 화면을 끄거나 떠날 때
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); }); addEventListener('pagehide', flush);
})();
