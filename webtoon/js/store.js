/* 별점, 좋아요, 댓글, 관심 작품, 읽던 자리를 보관하는 곳.
   claude.ai 에 올린 페이지에서는 그곳의 저장소(db)에 남아 다른 기기에서도 이어지고,
   저장소가 없는 곳(내려받아 열었을 때 등)에서는 이 기기(localStorage)에만 남는다.

   보관 모양
     votes/<나>             { rate:{'oyeok-1':9}, like:{'oyeok-1':1}, fav:{oyeok:시각}, heart:{댓글번호:1} }   모두가 읽고, 쓰기는 자기 것만
     talk/<나>              { items:[{ id, k:'oyeok-1', t:'글', at:시각 }] }                               모두가 읽고, 쓰기는 자기 것만
     data/users/<나>/read   { ep:{ 'oyeok-1':{ p:0~1, at:시각, done:1 } } }                                 나만 읽고 쓴다 */
window.STORE = (() => {
  const KEY = 'kankan', bell = new EventTarget(), SECT = ['votes', 'talk', 'read'], WAIT = { votes: 400, talk: 200, read: 7000 };
  const blank = { votes: () => ({ rate: {}, like: {}, fav: {}, heart: {} }), talk: () => ({ items: [] }), read: () => ({ ep: {} }) };
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, copy = v => JSON.parse(JSON.stringify(v));
  const shape = {
    votes: d => { d = obj(d); return { rate: { ...obj(d.rate) }, like: { ...obj(d.like) }, fav: { ...obj(d.fav) }, heart: { ...obj(d.heart) } }; },
    talk: d => ({ items: (Array.isArray(obj(d).items) ? d.items : []).filter(c => c && typeof c.t === 'string' && typeof c.k === 'string' && c.id).map(c => ({ id: String(c.id), k: c.k, t: c.t.slice(0, 300), at: +c.at || 0 })) }),
    read: d => ({ ep: { ...obj(obj(d).ep) } })
  };
  const mine = {}, dirty = {}, loaded = {}, busy = {}, again = {}, timer = {}, tries = {}, others = { votes: {}, talk: {} };
  let gone = {}, db = null, user = null, uid = null, boss = false, mode = 'wait', names = {}, trouble = false, sent = 0;

  const emit = what => bell.dispatchEvent(new CustomEvent('change', { detail: what }));
  let old = {}; try { old = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* 이 기기에 남길 수 없는 곳 */ }
  for (const s of SECT) { mine[s] = shape[s](obj(old.mine)[s]); dirty[s] = !!obj(old.dirty)[s]; } gone = { ...obj(old.gone) };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ mine, dirty, gone })); } catch { /* 남기지 못해도 화면은 돈다 */ } };

  const ref = s => db.doc(s === 'read' ? `data/users/${uid}/read` : `${s}/${uid}`);
  function change(s, fn) { fn(mine[s]); dirty[s] = true; keep(); emit(s); push(s); }
  function push(s, now) {
    if (!db || !loaded[s]) return;
    /* 읽던 자리는 스크롤하는 내내 바뀐다. 미루기만 하면 끝내 못 보내므로, 걸어 둔 것이 있으면 그대로 두어 읽는 동안에도 7초마다 나간다 */
    if (s === 'read' && !now) { if (!timer.read) timer.read = setTimeout(send, Math.max(1200, sent + WAIT.read - Date.now()), s); return; }
    clearTimeout(timer[s]); timer[s] = setTimeout(send, now ? 0 : WAIT[s], s);
  }
  async function send(s) {
    timer[s] = 0; if (s === 'read') sent = Date.now();
    if (busy[s]) { again[s] = true; return; }
    busy[s] = true; again[s] = false;
    try { await ref(s).set(copy(mine[s])); tries[s] = 0; if (!again[s]) { dirty[s] = false; if (s === 'talk') gone = {}; } if (trouble) { trouble = false; emit('mode'); } }
    catch (e) { dirty[s] = true; tries[s] = (tries[s] || 0) + 1; if (!trouble) { trouble = true; emit('mode'); } if (tries[s] < 4) setTimeout(push, 8000 * tries[s], s); }
    busy[s] = false; keep(); if (again[s]) push(s, true);
  }
  /* 저장소에 있던 것과 이 기기에서 바꾼 것을 합친다 */
  function blend(s, got) {
    if (!dirty[s]) return got;
    const m = mine[s];
    if (s === 'votes') return Object.fromEntries(Object.keys(got).map(k => [k, { ...got[k], ...m[k] }]));
    if (s === 'talk') { const by = {}; for (const c of [...got.items, ...m.items]) if (!gone[c.id]) by[c.id] = c; return { items: Object.values(by).sort((a, b) => a.at - b.at) }; }
    const ep = { ...got.ep }; for (const k in m.ep) if (!ep[k] || (+ep[k].at || 0) < (+m.ep[k].at || 0)) ep[k] = m.ep[k]; return { ep };
  }
  /* 내 문서를 지켜본다. 기억해 둔 옛 답(fromCache)이 아니라 저장소의 답이 와야 읽은 것으로 친다 */
  const follow = s => new Promise((ok, no) => {
    const late = setTimeout(() => no(new Error('늦음')), 10000);
    ref(s).onSnapshot(snap => {
      if (snap.metadata && snap.metadata.fromCache) return;
      const got = snap.exists ? shape[s](snap.data()) : blank[s]();
      if (!loaded[s]) { mine[s] = blend(s, got); loaded[s] = true; clearTimeout(late); ok(); }
      else if (!dirty[s] && !busy[s]) mine[s] = got; else return;
      keep(); emit(s);
    }, e => { clearTimeout(late); no(e); });
  });
  const others_ = s => db.collection(s).onSnapshot(q => {
    others[s] = Object.fromEntries(q.docs.filter(d => d.id !== uid && d.exists !== false).map(d => [d.id, shape[s](d.data())])); emit(s); if (s === 'talk') who();
  }, () => { /* 남의 것을 읽을 수 없으면 내 것만 보인다 */ });
  async function who() {
    const ids = [uid, ...Object.keys(others.talk)].filter(Boolean); if (!user || !ids.length) return;
    try { const ps = await user.profiles(ids); for (const id of ids) names[id] = (ps[id] && ps[id].name) || ''; emit('names'); } catch { /* 이름 없이도 읽힌다 */ }
  }
  async function connect() {
    const use = window.claude && window.claude.use;
    if (!use) { mode = 'local'; return emit('mode'); }
    const late = setTimeout(() => { if (mode === 'wait') { mode = 'local'; emit('mode'); } }, 10000);
    try {
      const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!d || !u) throw new Error('저장소 없음');
      db = d; user = u; uid = await u.id(); if (!uid) throw new Error('누구인지 모름');
      boss = !!await Promise.resolve(u.isOwner && u.isOwner()).catch(() => false);
      const done = await Promise.allSettled(SECT.map(follow));
      if (!done.some(r => r.status === 'fulfilled')) throw new Error('읽지 못함');
      mode = 'cloud'; emit('mode'); others_('votes'); others_('talk'); who();
      for (const s of SECT) if (dirty[s]) push(s, true);
    } catch { db = null; mode = 'local'; emit('mode'); }
    clearTimeout(late);
  }
  /* 창을 닫거나 다른 앱으로 넘어갈 때는 기다리지 않고 바로 보낸다. 시간을 재고 보내면 그 전에 페이지가 사라진다 */
  const flush = () => { if (db) for (const s of SECT) if (dirty[s] && loaded[s]) { clearTimeout(timer[s]); send(s); } };
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); }); addEventListener('pagehide', flush);

  const ballots = () => [mine.votes, ...Object.values(others.votes)], good = n => Number.isFinite(n) && n >= 1 && n <= 10;
  return {
    on: fn => bell.addEventListener('change', e => fn(e.detail)), connect,
    get mode() { return mode; }, get trouble() { return trouble; },
    /* 별점, 좋아요, 관심 */
    rates(keys) { const v = ballots().flatMap(b => keys.map(k => +b.rate[k]).filter(good)); return { n: v.length, avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0 }; },
    likes: k => ballots().filter(b => b.like[k]).length, favs: k => ballots().filter(b => b.fav[k]).length,
    myRate: k => good(+mine.votes.rate[k]) ? +mine.votes.rate[k] : 0, myLike: k => !!mine.votes.like[k], myFav: k => +mine.votes.fav[k] || 0,
    rate: (k, n) => change('votes', v => { v.rate[k] = n; }), like: k => change('votes', v => { v.like[k] = v.like[k] ? 0 : 1; }), fav: k => change('votes', v => { v.fav[k] = v.fav[k] ? 0 : Date.now(); }),
    /* 댓글 */
    talk(k) {
      const all = [[uid || 'me', mine.talk], ...Object.entries(others.talk)].flatMap(([id, d]) => d.items.filter(c => !k || c.k === k).map(c => ({ ...c, by: id, my: id === (uid || 'me'), name: names[id] || (id === (uid || 'me') ? '나' : '독자') })));
      const bs = ballots(); for (const c of all) { c.hearts = bs.filter(b => b.heart[c.id]).length; c.hearted = !!mine.votes.heart[c.id]; }
      return all.sort((a, b) => b.at - a.at);
    },
    mine: () => copy(mine.talk.items).reverse(),
    say: (k, t) => change('talk', d => { d.items.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), k, t: t.slice(0, 300), at: Date.now() }); if (d.items.length > 600) d.items.shift(); }),
    heart: id => change('votes', v => { v.heart[id] = v.heart[id] ? 0 : 1; }),
    canDrop: c => c.my || boss,
    drop(c) {
      if (c.my) return change('talk', d => { gone[c.id] = 1; d.items = d.items.filter(x => x.id !== c.id); });
      if (boss && db) { others.talk[c.by].items = others.talk[c.by].items.filter(x => x.id !== c.id); emit('talk'); db.doc('talk/' + c.by).set(copy(others.talk[c.by])).catch(() => { trouble = true; emit('mode'); }); }
    },
    /* 읽던 자리 */
    read: k => { const r = mine.read.ep[k]; return r ? { p: Math.min(1, Math.max(0, +r.p || 0)), at: +r.at || 0, done: !!r.done } : null; },
    reads: () => Object.keys(mine.read.ep).map(k => ({ k, ...window.STORE.read(k) })).filter(r => r.at).sort((a, b) => b.at - a.at),
    mark(k, p, done) { const r = mine.read.ep[k] || {}; mine.read.ep[k] = { p: Math.round(p * 1e4) / 1e4, at: Date.now(), ...(done || r.done ? { done: 1 } : {}) }; dirty.read = true; keep(); push('read'); },
    forget: () => change('read', d => { d.ep = {}; })
  };
})();
