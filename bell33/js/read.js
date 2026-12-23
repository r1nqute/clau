'use strict';
// 이야기 읽기. 웹툰처럼 아래로 읽어 내려간다. 대본은 js/story*.js에 있다.
(function () {
  const B = window.B, h = B.h, $ = B.$;
  B.EPS = B.EPS || [];                          // [0]은 비워 두고 1화부터

  // ───── 대본을 쓰는 말 ─────
  //  '글'                       지문
  //  ['seogi','말','!']         말풍선. 셋째 칸: ! 외침  ? 속삭임  … 속말  수 수어  괴 괴물  기 기계
  //  P('b_office',{…})          그림 한 칸. 사람 이름을 쓰면 그 사람을 잘라 넣는다
  //  S('덩',{…})                소리 글자
  const W = B.W = {
    P: (p, c, o) => typeof c === 'string' ? Object.assign({ p, c }, o) : Object.assign({ p }, c),
    S: (sfx, o) => Object.assign({ sfx }, o), G: (g, amb) => ({ g, amb }), M: (...mirror) => ({ mirror }), GAP: gap => ({ gap }),
    ASK: (ask, q, ...o) => ({ ask, q, o }), IF: (f, s, e) => (() => f() ? { s } : e ? { s: e } : null), HAS: (id, s, e) => (() => B.has(id) ? { s } : e ? { s: e } : null),
    FIGHT: (fight, o) => Object.assign({ fight }, o), LOSE: lose => ({ lose }), JOIN: (...join) => ({ join }), CARD: (t, s) => ({ card: t, s2: s }), PICK: (k, v) => B.G.pick[k] === v
  };
  const TONE = { ink: '#101315', paper: '#f1f3ee', red: '#3b0f12', snow: '#dbe5ea', deep: '#0b1726', green: '#16322b', gray: '#9a9f9d', dawn: '#f3dccb', gold: '#2a1c0c' };
  const LIGHT = { paper: 1, snow: 1, gray: 1, dawn: 1 };
  const ASP = { eyes: 0.36, face: 0.86, bust: 1.02, half: 1.16, full: 1.46 };

  B.ROOM.read = function (el, arg) {
    const G = B.G, ep = B.EPS[arg.e], done = G.ep >= ep.n, pk = k => ep.n + ':' + k;
    let todo = [{ s: ep.s }], n = 0, sec = null, tone = null, lastWho = '', gate = null, dead = false, autoOn = false, raf = 0, sees = [];
    const prog = h('i'), art = h('article.toon'), sc = h('div.scroll', { tabindex: '-1' }, art);
    const autoB = B.icbtn('down', '저절로 내리기', () => { autoOn = !autoOn; autoB.classList.toggle('on', autoOn); if (autoOn) roll(); });
    B.put(el, [h('div.rback', B.fill(ep.cov)), h('header.rbar', B.icbtn('back', '이야기 목록으로', () => B.go('story')), h('div.rtit', h('b', `${B.N(ep.n)}화`), h('span', ep.t)), autoB, B.icbtn('skip', '다음 갈림길까지 건너뛰기', () => skip()), h('div.rprog', prog)), sc]);

    // ───── 나타나기 ─────
    const io = new IntersectionObserver(L => { for (const x of L) if (x.isIntersecting) { const t = x.target; io.unobserve(t); t.classList.add('on'); if (t._on) t._on(); if (t._n > (sees[0] || 0)) { sees[0] = t._n; if (G.ep < ep.n) { G.at = { e: ep.n, n: t._n }; later(); } } } }, { root: sc, rootMargin: '0px 0px -12% 0px' });
    const near = new IntersectionObserver(L => { for (const x of L) if (x.isIntersecting) { near.unobserve(x.target); x.target._put(); } }, { root: sc, rootMargin: '900px 0px 1600px 0px' });
    let sv = 0; const later = () => { clearTimeout(sv); sv = setTimeout(() => B.save(), 900); };
    function add(x, on) { x.classList.add('be'); x._n = ++n; if (on) x._on = on; sec.appendChild(x); io.observe(x); for (const m of x.querySelectorAll('.im')) if (m._put) near.observe(m); return x; }
    function gutter(t) { if (tone === t) return; const s = h('section.gut' + (LIGHT[t] ? '.light' : '') + (tone && !LIGHT[t] !== !LIGHT[tone] ? '.flip' : '')); s.style.setProperty('--bg', TONE[t]); s.style.setProperty('--prev', TONE[tone] || TONE[t]); tone = t; sec = s; art.appendChild(s); lastWho = ''; }
    const quiet = () => arg.past && n < arg.n;            // 다시 그리는 동안에는 소리를 내지 않는다

    // ───── 한 박씩 그리기 ─────
    function draw(b) {
      if (typeof b === 'string') { lastWho = ''; const m = b[0] === '|' ? 'box' : b[0] === '~' ? 'soft' : ''; return add(h('p.nar' + (m ? '.' + m : ''), B.T(m ? b.slice(1) : b))); }
      if (Array.isArray(b)) return speak(b[0], typeof b[1] === 'function' ? b[1]() : b[1], b[2] || '', b[3] || {});
      if (b.g) { gutter(b.g); if (b.amb !== undefined) { const m = h('i.mark'); add(m, () => B.audio.amb(b.amb)); } return; }
      if (b.p) return panel(b);
      if (b.sfx) { const e = h('div.sfx' + (b.tone ? '.' + b.tone : '') + (b.big ? '.xl' : ''), { style: { '--n': b.sfx.length } }, h('span', b.sfx)); if (b.r) e.style.setProperty('--r', b.r + 'deg'); return add(e, () => { if (quiet()) return; if (b.rip !== 0) B.ripple(e, b.big ? 5 : 3); snd(b.snd); if (b.quake) quake(); }); }
      if (b.mirror) return add(h('div.mir', h('div.mirin', b.mirror.map((t, i) => h(i ? 'p' : 'b', typeof t === 'function' ? t() : B.T(t))))), () => quiet() || B.audio.play('found', { vol: 0.3 }));
      if (b.gap) return add(h('div.gapx', { style: { height: b.gap + 'px' } }));
      if (b.card) { lastWho = ''; return add(h('div.tcard', h('b', b.card), b.s2 ? h('span', B.T(b.s2)) : null)); }
      if (b.join) return join(b.join);
      if (b.do) { b.do(G); return; }
      if (b.amb !== undefined) return add(h('i.mark'), () => B.audio.amb(b.amb));
      if (b.snd) return add(h('i.mark'), () => quiet() || snd(b.snd));
    }
    const snd = s => { if (!s) return; for (const x of [].concat(s)) { if (x === 'bell') { B.audio.bell(0.85); continue; } const [k, v] = x.split(':'); B.audio.play(k, { vol: +v || 0.6, whisper: k === 'babble' }); } };
    const quake = () => { if (!B.calm()) { sc.classList.remove('shake'); void sc.offsetWidth; sc.classList.add('shake'); } };
    function panel(b) {
      lastWho = ''; const key = B.ART[b.p] ? b.p : B.big(b.p);
      if (key === ep.cov && n === 1 && b.fx !== 'fade') { if (b.cap) add(h('p.pcap', B.T(b.cap))); return; }      // 여는 그림과 같은 그림이면 되풀이하지 않는다
      const A = B.ART[key] || [832, 1216], wide = A[0] > A[1], crop = b.c || '', a = b.a || (crop ? ASP[crop] : wide ? A[1] / A[0] : ASP.full);
      const im = B.im(key, { crop, a, lazy: 1, alt: b.alt || '' }), e = h('figure.pn' + (b.w ? '.w' + b.w : '') + (b.sk ? '.sk' + b.sk : '') + (b.fx ? '.fx-' + b.fx : ''), h('div.pin', im, b.wx ? h('div.wx.' + b.wx) : null, b.over ? h('div.over', b.over) : b.note ? h('div.over.note', b.note) : null), b.cap ? h('figcaption', B.T(b.cap)) : null);
      return add(e, () => { if (quiet()) return; snd(b.snd); if (b.quake) quake(); });
    }
    function speak(id, t, m, o) {
      const w = B.who(id), right = o.r || id === 'dawn', mode = { '!': 'shout', '?': 'soft', '…': 'mind', '수': 'sign', '괴': 'mon', '기': 'mach', '작': 'tiny' }[m] || '', same = lastWho === id + right, e = h('div.bb' + (right ? '.r' : '') + (mode ? '.' + mode : '') + (same ? '.same' : '') + (w.way ? '.' + B.WAYC[w.way] : '')); lastWho = id + right;
      if (!same && w.name) e.appendChild(h('span.who', o.n || w.name)); e.appendChild(h('div.bub', h('p', B.T(t)))); return add(e, () => { if (quiet()) return; if (mode === 'shout') { quake(); B.audio.play('drum', { k: 1, vol: 0.4 }); } else if (mode === 'mon') B.audio.play('growl', { vol: 0.25, d: 0.8 }); });
    }
    function join(ids) {
      const fresh = ids.filter(id => !G.own[id]); for (const id of fresh) { G.own[id] = { n: 1, b: 0, s: 1 }; if (G.party.length < 5) G.party.push(id); } if (fresh.length) B.save();
      for (const id of ids) { const m = B.CAST[id]; add(h('div.joinc', B.im('p_' + id, { a: 1.3, crop: 'half', lazy: 1 }), h('div.jt', h('span', '함께 가는 사람'), h('b', m.name), h('p', `${m.from} · ${m.job}`), h('p.jq', `“${m.quote}”`))), () => quiet() || B.audio.play('found', { vol: 0.5 })); } lastWho = '';
    }

    // ───── 갈림길 ─────
    function ask(b) {
      const v = G.pick[pk(b.ask)], box = h('div.askb', b.q ? h('p.askq', b.q) : null); lastWho = ''; const L = b.o.map(o => { const x = B.btn('askc', () => { if (box.classList.contains('set')) return; G.pick[pk(b.ask)] = o[0]; B.save(); box.classList.add('set'); x.classList.add('sel'); for (const y of L) y.disabled = y !== x; gate = null; go(); down(x); }, h('b', o[1]), o[2] ? h('span', o[2]) : null); return x; });
      B.put(box, L); add(box); if (v !== undefined) { box.classList.add('set'); b.o.forEach((o, i) => { L[i].disabled = o[0] !== v; if (o[0] === v) L[i].classList.add('sel'); }); return false; } return true;
    }
    function fight(b) {
      const k = pk('f' + b.fight), f = B.FOES[b.fight], won = G.pick[k] || done; lastWho = '';
      const box = h('div.fgate' + (won ? '.set' : ''), B.im(f.img, { a: 0.62, crop: B.ART[f.img] && B.ART[f.img][4] ? 'half' : 'top', lazy: 1 }), h('div.fgt', h('span', f.boss ? '매듭 여섯' : f.letters ? '이름 찾기' : '싸움'), h('b', f.letters ? '굶은 넋' : f.n), won ? h('p', f.letters ? `이름은 ${B.j(b.nm || f.letters, '이었다')}.` : '끝난 싸움이다.') : null));
      if (!won) {
        const lv = h('p.fglv', B.T(f.lv <= 2 ? '첫 싸움이다. 부담 없이.' : `밥상에 반찬이 ${f.lv}가지쯤이면 넉넉하다. 지금은 ${G.pot}가지.`));
        box.append(lv, h('div.fgb', B.btn('sub', () => B.go('party', { foe: b.fight, back: () => B.go('read', { e: arg.e, n, past: 1 }) }), '편성'), B.btn('main', () => { ready(); B.go('fight', { foe: b.fight, team: b.team, back: () => B.go('read', { e: arg.e, n, past: 1 }), done: () => { G.pick[k] = 1; if (f.letters && !G.named.some(x => x.n === f.letters)) G.named.push({ n: b.nm || f.letters, w: b.nw || '' }); B.save(); B.go('read', { e: arg.e, n: n + 1, past: 1 }); } }); }, '싸운다')));
      }
      add(box); return !won;
      function ready() { B.muster(f); B.audio.wake(); }
    }
    function lose(b) {
      const k = pk('lose'), got = G.pick[k], box = h('div.lgate'); lastWho = '';
      if (got) { const L = B.LOSS[got]; box.classList.add('set'); box.append(h('b', L ? L.t : got), h('p', L ? L.say : '')); add(box); return false; }
      const L = B.offer(b.lose), tx = h('p.lgsay', '여섯 번째 매듭은 무언가를 내놓아야 묶인다. 셋 가운데 하나. 돌아오지 않는다.'), ok = B.btn('main', () => { if (!sel) return; const l = B.LOSS[sel]; G.pick[k] = sel; B.lose(sel); if (sel === 'hum') B.audio.amb(null); B.audio.play('lose', { vol: 0.7 }); B.audio.play('knot', { vol: 0.7, at: 0.5 }); B.clear(box); box.classList.add('set', 'gone'); box.append(h('b', l.t), h('p', l.say)); gate = null; go(); down(box); }, '내놓는다'); let sel = null; ok.disabled = true;
      const bs = L.map(id => { const l = B.LOSS[id]; const x = B.btn('lcard' + (l.sense ? '.sense' : ''), () => { sel = id; for (const y of bs) y.classList.toggle('sel', y === x); ok.disabled = false; ok.textContent = `${B.j(l.t, '을')} 내놓는다`; }, h('i', l.sense ? '감각' : '기억'), h('b', l.t), h('span', l.s)); return x; });
      box.append(tx, h('div.lcs', bs), ok); add(box); return true;
    }
    function pull(b) {
      const ok = G.ten, box = h('div.pgate' + (ok ? '.set' : ''), B.im('g_hand', { a: 0.6, lazy: 1 }), h('b', '종을 친다'), h('p', ok ? '첫 부름은 이미 나갔다.' : '첫 열 번의 차비는 3청이 낸다. 영수증은 꼭 챙겨 달라고 한다.')); lastWho = '';
      if (!ok) box.append(B.btn('main', () => B.go('bell', { first: 1, back: () => B.go('read', { e: arg.e, n: n + (G.ten ? 1 : 0), past: 1 }) }), '열 번 친다')); add(box); return !ok;
    }

    function last() {
      const ok = done || G.end, box = h('div.pgate' + (ok ? '.set' : ''), B.im('g_bell', { a: 0.8, lazy: 1 }), h('b', '서른세 번'), h('p', ok ? '종은 이미 울렸다.' : '온 사람이 제 번호를 친다. 비어 있는 자리는 누가 대신 칠지 고른다.')); lastWho = '';
      if (!ok) box.append(B.btn('main', () => B.go('last', { done: () => B.go('read', { e: arg.e, n: n + 1, past: 1 }), back: () => B.go('read', { e: arg.e, n, past: 1 }) }), '종 앞에 선다')); add(box); return !ok;
    }

    function go() {
      if (!sec) gutter(ep.tone || 'ink');
      while (todo.length) {
        const top = todo[0]; top.i = top.i || 0; if (top.i >= top.s.length) { todo.shift(); continue; }
        let b = top.s[top.i++]; if (typeof b === 'function') b = b(G); if (!b) continue;
        if (b.s && !b.card) { todo.unshift({ s: b.s }); continue; }
        const stop = b.ask ? ask(b) : b.fight ? fight(b) : b.lose ? lose(b) : b.pull ? pull(b) : b.last ? last() : (draw(b), false);
        if (stop) { gate = sec.lastChild; tail(); return; }
      }
      ending();
    }
    const tl = h('div.tailp'); const tail = () => { art.appendChild(tl); };
    function ending() {
      gate = null; tl.remove(); const first = G.ep < ep.n; let rw = null; if (first) { G.ep = ep.n; G.at = null; rw = ep.rew || {}; G.coin += rw.coin || 0; G.rice += rw.rice || 0; B.save(); }
      const nx = B.EPS[ep.n + 1], box = h('div.endc', h('span', ep.fin ? `${B.N(ep.n)}화 ${ep.t}` : `${B.N(ep.n)}화 끝`), h('b', ep.fin ? '끝' : ep.t), rw && (rw.coin || rw.rice) ? h('p.rw', rw.coin ? h('span', B.ic('coin'), `은화 ${B.N(rw.coin)}닢`) : null, rw.rice ? h('span', B.ic('rice'), `쌀 ${B.N(rw.rice)}되`) : null) : null, ep.next && (ep.fin || !G.end) ? h('p.nx', B.T(ep.next)) : null, h('div.fgb', B.btn('sub', () => B.go('lobby'), '보신각으로'), nx && !ep.fin ? B.btn('main', () => B.go('read', { e: nx.n }), `${B.N(nx.n)}화 읽기`) : null));
      gutter('green'); add(box, () => { if (first) B.audio.play('named', { vol: 0.4 }); }); if (ep.after) ep.after(first);
    }

    // ───── 내리기 ─────
    const calm = () => B.calm() ? 'auto' : 'smooth';
    const down = x => requestAnimationFrame(() => { const t = x.getBoundingClientRect().top - sc.getBoundingClientRect().top; sc.scrollBy({ top: t - sc.clientHeight * 0.3, behavior: calm() }); });
    const skip = () => { const t = gate || art.lastElementChild; sc.scrollTo({ top: t.offsetTop + (gate ? gate.parentNode.offsetTop : 0) - sc.clientHeight * 0.2, behavior: 'auto' }); };
    function roll() { let last = performance.now(), rest = 0; const step = t => { if (!autoOn || dead) return; const d = Math.min(60, t - last); last = t; rest += d * 0.075; if (rest >= 1) { const k = Math.floor(rest); rest -= k; sc.scrollTop += k; } if (gate) { const r = gate.getBoundingClientRect(); if (r.top < sc.clientHeight * 0.55) { autoOn = false; autoB.classList.remove('on'); return; } } raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
    sc.addEventListener('scroll', () => { prog.style.width = Math.min(100, (sc.scrollTop + sc.clientHeight) / sc.scrollHeight * 100) + '%'; }, { passive: true });
    let dx = 0, dy = 0; sc.addEventListener('pointerdown', e => { dx = e.clientX; dy = e.clientY; B.audio.wake(); if (autoOn) { autoOn = false; autoB.classList.remove('on'); } });
    sc.addEventListener('click', e => { if (e.target.closest('button')) return; if (Math.abs(e.clientX - dx) + Math.abs(e.clientY - dy) > 10) return; sc.scrollBy({ top: sc.clientHeight * 0.55, behavior: calm() }); });
    el.addEventListener('keydown', e => { if (e.target.closest('button')) return; if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); sc.scrollBy({ top: sc.clientHeight * (e.key === 'ArrowDown' ? 0.25 : 0.55), behavior: calm() }); } });
    // 여는 칸
    gutter(ep.tone || 'ink'); add(h('div.opener', B.im(ep.cov, { a: 1.05, free: 0 }), h('div.opt', h('span', B.T(`${ep.n}화`)), h('b', ep.t), h('p', B.T(ep.d + (ep.at ? ' · ' + ep.at : ''))))));
    go();
    return {
      enter() { B.audio.amb(ep.amb || null); sc.focus({ preventScroll: true }); if (arg.n) requestAnimationFrame(() => { const t = [...art.querySelectorAll('.be')].find(x => x._n >= arg.n) || art.lastElementChild; sc.scrollTop = Math.max(0, t.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - sc.clientHeight * 0.45); }); },
      leave() { dead = true; autoOn = false; cancelAnimationFrame(raf); clearTimeout(sv); io.disconnect(); near.disconnect(); if (G.at) B.save(); }, el, sc, skip
    };
  };
})();
