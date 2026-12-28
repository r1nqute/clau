// 둘이 오르기: 방을 열고 들어가는 화면, 출발, 문 앞에서 서로 기다리기.
import { h, btn, icon, put, toast, wait } from './dom.js';
import { enter, newCode, fitCode } from '../net.js';
import { who } from './pal.js';
import { habit } from '../words.js';
import { hash, cut, clamp } from '../util.js';
import { RULES } from '../data.js';
import * as B from '../battle.js';
import * as R from '../run.js';

export async function coopScreen(app) {
  const st = app.stage; st.fx.toDim = 0.7; const got = await lobby(app); st.fx.toDim = 0; if (!got || typeof got === 'string') return got || 'title';
  const { duo, role, seed } = got; app.pair(duo); const run = R.newRun({ mode: 'coop', seed, me: role }); run.rng = hash(seed + ' ' + role); run.mate = duo.palName; return app.climb(run);
}
function lobby(app) {
  return new Promise((ok) => {
    let duo = null, live = true, turn = 0; const box = h('div.box'), done = (v) => { if (live) { live = false; ok(v); } }, drop = () => { turn += 1; if (duo) { duo.leave(); duo = null; } }, back = () => btn('line', '돌아간다', () => { drop(); first(); });
    const name = async () => { const id = duo && duo.palBy, S = app.store; if (id && S.user) { const n = (await S.names([id]))[id]; if (n && duo) duo.palName = cut(n, 10); } };
    const first = () => {
      const inp = h('input', { id: 'room-code', maxlength: 8, autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', on: { input: () => { go.disabled = fitCode(inp.value).length < 4; }, keydown: (e) => { if (e.key === 'Enter' && !e.isComposing && !go.disabled) join(fitCode(inp.value)); } } }), go = btn('ink', '들어간다', () => join(fitCode(inp.value))); go.disabled = true;
      put(box, h('h2', {}, '둘이 오르기'), h('p', {}, '한 사람이 방을 열면 글자 네 개가 나온다. 친구가 같은 페이지에서 그 글자를 적으면 만난다.'),
        h('div.ways', {}, h('div.way', {}, h('p', {}, '내가 연다'), btn('ink', '방을 연다', open)), h('div.way', {}, h('label', { for: 'room-code' }, '받은 글자 네 개'), h('div.row', {}, inp, go))),
        h('ul.rules', {}, h('li', {}, `적의 체력은 ${RULES.coop}배. 적이 때리면 둘 다 맞는다.`), h('li', {}, '둘 다 턴을 마쳐야 적이 움직인다.'), h('li', {}, '한 사람의 문장에 다른 사람이 이어 쓰면 합체 영창이 된다.'), h('li', {}, '한 사람이 떠나도 남은 사람은 혼자 이어 간다.')),
        h('div.go', {}, btn('line', '처음으로', () => { drop(); done(null); }), h('claude-share')));
    };
    // 방에 들어가기. 방을 못 쓰는 곳에서는 대답이 늦게 오기도 해서 끝을 둔다
    const go = async (code, role) => { const t = ++turn; let late = false; const job = enter(app.use, code, role, { u: app.store.uid }).then((d) => { if (d && (late || t !== turn || !live)) { d.leave(); return null; } return d; }); try { duo = await Promise.race([job, wait(15000).then(() => { late = true; return null; })]); } catch (e) { duo = null; } if (t !== turn || !live) return false; if (!duo) { none(); return false; } return true; };
    const none = () => put(box, h('h2', {}, '방을 열 수 없다'), h('p', {}, '이 화면에서는 친구와 이어질 수 없다. 두 사람 모두 claude.ai에 로그인해야 하고, 페이지를 공유받은 사람은 Contributor 권한이 있어야 한다.'), h('div.go', {}, back(), btn('ink', '혼자 오른다', () => { drop(); done('new'); })));
    const open = async () => {
      app.sound.fx('wood'); const code = newCode(), say = h('p', { role: 'status' }, '방을 여는 중'), big = h('p.code', { 'aria-label': '방 글자 ' + [...code].join(' ') }, code), foot = h('div.go', {}, back()); put(box, h('h2', {}, '방을 연다'), say, foot); if (!(await go(code, 'a'))) return;
      const me = duo, news = async (what) => { if (me !== duo || !live) return; if (what === 'solo') { none(); return; } if (!me.pal) { put(say, me.cutAt ? '연결하는 중이다.' : '친구에게 이 글자를 알려 준다. 들어오기를 기다린다.'); put(foot, back()); return; } if (foot.dataset.on === me.palId) return; foot.dataset.on = me.palId; await name(); if (me !== duo || !me.pal || !live) return; app.sound.fx('buk'); put(say, h('b', {}, who(me, '이/가')), ' 들어왔다.'); const b = btn('ink', '함께 오른다', () => { b.disabled = true; app.sound.fx('door'); const s = me.begin((Math.random() * 4294967296) >>> 0); done({ duo: me, role: 'a', seed: s.s }); }); put(foot, back(), b); b.focus({ preventScroll: true }); };
      put(box, h('h2', {}, '방을 열었다'), big, say, foot); me.on.add((w) => { if (!me.pal) delete foot.dataset.on; news(w); }); news('pal');
    };
    const join = async (code) => {
      app.sound.wake(); app.sound.fx('wood'); const say = h('p', { role: 'status' }, '방을 찾는 중'), foot = h('div.go', {}, back()); put(box, h('h2', {}, '방으로 간다'), h('p.code', {}, code), say, foot); if (!(await go(code, 'b'))) return; const me = duo, t = turn; let seen = '';
      const news = async (what) => { if (me !== duo || !live) return; if (what === 'solo') { none(); return; } const c = me.called(); if (c === 'full') { drop(); put(say, '그 방은 이미 다른 사람과 떠났다.'); return; } if (c) { await name(); done({ duo: me, role: 'b', seed: c.s }); return; } if (me.pal && seen !== me.palId) { seen = me.palId; await name(); if (me !== duo || !live) return; app.sound.fx('buk'); put(say, h('b', {}, me.palName), '의 방이다. 출발을 기다린다.'); } else if (!me.pal && seen) { seen = ''; put(say, '방을 연 사람이 나갔다.'); } };
      me.on.add(news); news('pal'); await wait(9000); if (t === turn && live && me === duo && !me.pal && !seen) put(say, '그 글자의 방에 아무도 없다. 글자를 다시 확인한다.');
    };
    app.show(h('section.lobby', {}, box, btn('corner', icon('menu', '설정'), () => app.settings())), 'lobby'); first();
  });
}

// 금지할 낱말: 두 사람의 말버릇에서 하나씩, 나머지는 더 자주 쓴 쪽
export function bans(mine, theirs) {
  const fit = (L) => (Array.isArray(L) ? L : []).filter((x) => Array.isArray(x) && x[0]).map((x) => [cut(String(x[0]), 8), Number(x[1]) || 0]), A = fit(mine), Z = fit(theirs), out = [], add = (x) => { if (x && out.length < 3 && !out.includes(x[0])) out.push(x[0]); };
  add(A[0]); add(Z[0]); [...A.slice(1), ...Z.slice(1)].sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1)).forEach(add); return out;
}
// 싸움이 있는 층의 문: 둘 다 와야 열린다. 동료가 떠났으면 혼자 들어간다
export async function joinFloor(app, run) {
  const duo = app.coop, me = app.epoch, side = document.querySelector('.map:not(.out) .side'), go = side && side.querySelector('.ink'), row = h('div.acts2.late'); if (go) { go.disabled = true; put(go, '동료를 기다린다'); go.parentNode.after(row); }
  duo.put({ at: { f: run.floor, p: 'ready' } }); let t1 = setTimeout(() => put(row, btn('line', '북을 울려 부른다', () => { app.sound.fx('buk'); duo.put({ kn: (duo.mine.kn || 0) + 1 }); })), 7000); const t2 = setTimeout(() => row.append(btn('line', '혼자 들어간다', () => duo.solo('혼자'))), 40000);
  const list = habit(run.seen, 5).map((x) => [x.w, x.k]), ok = await duo.meet(run.floor, { h: run.hp, m: run.max, w: list }), hp = (v) => clamp(Math.round(Number(v)) || 1, 1, 99);
  const T = ok && me === app.epoch ? await duo.deal(run.floor, (rd) => ({ s: (Math.random() * 2 ** 31) | 0, w: run.foes[run.floor] === 'king' ? bans(list, rd.w) : [], h: [run.hp, run.max, hp(rd.h), hp(rd.m)] })) : null; clearTimeout(t1); clearTimeout(t2); if (me !== app.epoch) return;
  if (!T || !duo.alive) { R.enter(run); return; } const [ah, am, bh, bm] = T.h.map(hp); R.startBattle(run, [B.newSide('a', ah, am), B.newSide('b', bh, bm)], { seed: T.s >>> 0, banned: T.w.map((w) => ({ w: String(w) })) });
}
export { toast };
