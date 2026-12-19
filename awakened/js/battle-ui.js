/* 각성 연대기 — 전투 화면: 그리기, 연출, 입력 */
'use strict';

const BUI = (() => {
  let B = null, busy = false, lines = [], affNow = 1;
  let lastEl = 'phys', lastUlt = false; // 공격 연출: 방금 쓴 기술의 원소
  const KN = { ev: '사건', mob: '졸개', elite: '강적', boss: '지배자', herald: '전령', cosmic: '우주적 존재' };
  const SKIP_T = { stun: '기절해', freeze: '얼어붙어', fear: '공포에 질려', tstop: '멈춘 시간 속에 갇혀' };
  const MISS_T = { clone: '분신', invuln: '무적' };
  const name = side => side === 'p' ? S.name : B.e.n;

  function html() {
    const sc = S.scr, F = FOES[sc.foe];
    const bgk = sc.ctx === 'event' && EV[sc.ev] ? resolveSc(EV[sc.ev].sc, sc.ev).bg : null;
    return `<div class="bt k-${F.k}">
      <div class="bt-foe" id="btFoe">
        <div class="scene bt-scene" id="btScene">${foeScene(sc.foe, bgk)}</div>
        <div class="bt-ftop"><span class="bt-kind">${KN[F.k]}</span><b>${F.n}</b><small>${F.t} · <span class="el-t" style="--ec:${Art.ec(F.e)}">${EL_N[F.e]}</span></small></div>
        <div class="bt-intent" id="btIntent"></div>
        <div class="bt-fbot"><div class="tags" id="eSt"></div><div id="eHp"></div></div>
        <div class="bt-mech" id="btMech"></div>
        <div class="fl-layer" id="eFl"></div>
      </div>
      <div class="bt-log" id="btLog" aria-live="polite"></div>
      <div class="bt-me" id="btMe">
        <div class="me-av">${heroPic(S.hero)}</div>
        <div class="me-bars" id="pBars"></div>
        <div class="fl-layer" id="pFl"></div>
      </div>
      <div class="bt-acts locked" id="btActs"></div>
      <div class="acts-row locked" id="btRow"></div>
    </div>`;
  }

  async function start() {
    const sc = S.scr;
    B = Battle.newBattle(S, sc.foe, sc.tier, { hpMul: sc.hpMul, atkMul: sc.atkMul });
    lines = []; UI.tab = 0;
    busy = true;
    drawAll(); lock();
    const F = FOES[sc.foe];
    await banner(F.k === 'cosmic' ? '최후의 결투' : 'VS', F.n, F.d || F.t);
    if (sc.intro) { log(fmt(sc.intro), 'sys'); if (sc.ctx === 'final' || sc.kind === 'boss') mech(fmt(sc.intro)); }
    if (F.k === 'cosmic') log(`${COSMIC[sc.foe].d}`, 'm');
    await turnStart();
    if (!B.over) await autoAssist();
    busy = false;
    if (B.over) return finish();
    drawAll();
  }

  async function turnStart() {
    for (let guard = 0; guard < 20; guard++) {
      await play(Battle.beginPlayerTurn(B));
      if (B.over || !B.pSkip) return;
      await sleep(350);
      await play(Battle.enemyTurn(B)); if (B.over) return;
      await play(Battle.endRound(B)); if (B.over) return;
    }
  }

  async function doAct(action) {
    if (busy || !B || B.over) return;
    busy = true; lock();
    const ev = Battle.act(B, action);
    if (!ev.length) { busy = false; drawAll(); return; }
    if (action.type === 'item') { S.items[action.id]--; if (S.items[action.id] <= 0) delete S.items[action.id]; }
    await play(ev);
    if (!B.over) { await sleep(260); await play(Battle.enemyTurn(B)); }
    if (!B.over) await play(Battle.endRound(B));
    if (!B.over) await turnStart();
    if (!B.over) await autoAssist();
    busy = false;
    if (B.over) return finish();
    drawAll();
  }
  // 동료 자동 지원(설정에서 끌 수 있다): 내 차례가 올 때 알맞은 동료가 알아서 돕는다
  async function autoAssist() {
    if (!B || B.over || !META.set.autoAs) return;
    const id = Battle.pickAssist(B, battleParty());
    if (!id) return;
    drawAll(); lock();
    await sleep(220);
    await play(Battle.assist(B, id).map(e => e.t === 'assist' ? Object.assign(e, { auto: 1 }) : e));
  }
  async function doOpWin() {
    if (busy || !B || B.over || !S.op) return;
    busy = true; lock();
    await play(Battle.opWin(B));
    busy = false;
    if (B.over) return finish();
    drawAll();
  }
  async function doAssist(id) {
    if (busy || !B || B.over) return;
    busy = true; lock();
    await play(Battle.assist(B, id));
    busy = false;
    if (B.over) return finish();
    drawAll();
  }

  async function finish() {
    busy = true; lock();
    const r = B.result, F = FOES[S.scr.foe];
    drawBars();
    if (r === 'win') { Snd.play('win'); await banner('승리', `${jo(F.n, '을를')} 쓰러뜨렸다`, ''); }
    else if (r === 'lose') { Snd.play('lose'); vib(220); await banner('패배', '눈앞이 어두워진다', ''); }
    else await sleep(500);
    const h = $('#hurt'); if (h) h.classList.remove('on');
    Flow.battleEnd(B);
    B = null; busy = false;
    go(true);
  }

  /* ── 사건 연출 ── */
  async function play(evs) {
    for (const e of evs) await show(e);
    drawBars();
  }
  async function show(e) {
    const F = B.e;
    switch (e.t) {
      case 'use':
        if (e.who === 'p') {
          lastEl = e.e || 'phys'; lastUlt = !!e.ult;
          if (e.ult) { drawBars(); await cutin(e.n, '궁극기', heroPic(S.hero)); log(`궁극기 · ${e.n}!`, 'p big'); }
          else if (e.item) { log(`${jo(e.n, '을를')} 사용했다`, 'p'); await sleep(200); }
          else { log(`▶ ${e.n}${e.aff > 1 ? ' · 약점을 찔렀다' : e.aff < 1 ? ' · 잘 듣지 않는다' : ''}`, 'p'); burst(e.e, e.aff > 1); await sleep(170); }
          affNow = e.aff || 1;
        } else { log(`${F.n} · ${e.n}`, e.kind === 'c' ? 'e big' : 'e'); fxClass('#btScene', 'lunge'); await sleep(260); }
        return;
      case 'dmg': {
        const big = e.who === 'p' && e.v >= B.p.maxhp * .2;
        const tag = e.grav ? '중력 ' : e.echo ? '메아리 ' : e.crit ? '치명 ' : e.who === 'e' && affNow > 1 ? '약점! ' : '';
        float(e.who, tag + e.v + (e.hits > 1 ? ` ×${e.hits}` : ''), 'dmg' + (e.crit ? ' crit' : '') + (big ? ' huge' : '') + (e.who === 'e' && affNow > 1 && !e.grav ? ' weakpt' : '') + (e.who === 'e' && affNow < 1 ? ' resist' : ''));
        if (!e.grav && !e.echo) affNow = 1;
        if (e.who === 'e') {
          VFX.hit('e', lastEl, { crit: e.crit, hits: e.echo ? 1 : e.hits, weak: affNow > 1, ult: lastUlt && !e.echo, big: e.v >= B.e.maxhp * .18 });
          if (lastUlt && !e.echo) { const sc = $('#btScene'); if (sc && !RM()) { sc.classList.remove('ultfx'); void sc.offsetWidth; sc.classList.add('ultfx'); } }
          shake('#btScene'); fxClass('#btScene', e.crit ? 'hit crit' : 'hit'); Snd.play(e.crit ? 'crit' : 'hit');
          if (!e.echo) lastUlt = false;
        }
        else { VFX.hit('p', F.e, { crit: e.crit, hits: e.hits }); shake('#btMe'); flash(); Snd.play(e.crit || big ? 'crit' : 'hit'); vib(big ? [60, 30, 60] : 25); }
        drawBars(); await sleep(e.crit ? 460 : 360); return;
      }
      case 'miss': float(e.who, MISS_T[e.k] || '빗나감', e.k ? 'buff' : 'miss'); if (e.k === 'clone') log('분신이 대신 맞고 흩어졌다', 'sys'); if (e.k === 'invuln') log('무적! 공격이 닿지 않는다', 'sys'); Snd.play('miss'); await sleep(260); return;
      case 'reflect': float(e.who, `반사 ${e.v}`, 'dmg'); log(`반사! ${jo(name(e.who), '이가')} 자기 공격에 ${e.v} 피해를 입었다`, 'p big'); shake(e.who === 'e' ? '#btScene' : '#btMe'); Snd.play('crit'); drawBars(); await sleep(420); return;
      case 'sum': log(`${e.n} · 소환수가 덤벼든다`, 'p'); await sleep(160); return;
      case 'rob': if (e.n) { float(e.who, '강탈', 'buff'); log('상대의 강화를 통째로 빼앗았다', 'p'); Snd.play('buff'); } else log('빼앗을 강화가 없었다', 'sys'); drawBars(); await sleep(260); return;
      case 'absorb': float(e.who, `보호막 ${e.v}`, 'buff'); await sleep(160); return;
      case 'status': VFX.status(e.who, e.k); float(e.who, Battle.ST_NAME[e.k], 'st st-' + e.k); log(`${jo(name(e.who), '이가')} ${Battle.ST_NAME[e.k]} 상태가 되었다`, 'sys'); drawBars(); await sleep(220); return;
      case 'resist': float(e.who, '저항', 'miss'); await sleep(200); return;
      case 'heal': float(e.who, `+${e.v}`, 'heal'); if (e.k === 'rewind') log('시간이 거꾸로 흐른다. 상처가 없던 일이 되었다', 'p'); Snd.play('heal'); drawBars(); await sleep(280); return;
      case 'buff': if (e.quiet) { drawBars(); await sleep(90); return; } float(e.who, Battle.ST_NAME[e.k] || '강화', 'buff'); Snd.play('buff'); drawBars(); await sleep(220); return;
      case 'cleanse': float(e.who, '정화', 'heal'); drawBars(); await sleep(200); return;
      case 'sac': float(e.who, `-${e.v}`, 'sac'); drawBars(); await sleep(200); return;
      case 'en': float('p', `에너지 +${e.v}`, 'en'); drawBars(); await sleep(160); return;
      case 'gold': float('p', `+${e.v}G`, 'gold'); Snd.play('coin'); await sleep(200); return;
      case 'counter': float(e.who, `반격 ${e.v}`, 'dmg'); log(`반격! ${jo(name(e.who), '이가')} ${e.v} 피해를 입었다`, 'sys'); shake(e.who === 'e' ? '#btScene' : '#btMe'); drawBars(); await sleep(340); return;
      case 'mech': mech(e.text); log(e.text, 'm'); drawBars(); await sleep(720); return;
      case 'dot': VFX.status(e.who, e.k); float(e.who, `-${e.v}`, 'st st-' + e.k); log(`${Battle.ST_NAME[e.k]} 피해 ${e.v} (${name(e.who)})`, 'sys'); drawBars(); await sleep(300); return;
      case 'skip': log(`${jo(name(e.who), '은는')} ${SKIP_T[e.k] || '몸이 굳어'} 움직이지 못한다`, 'sys'); float(e.who, Battle.ST_NAME[e.k] || '행동 불가', 'st'); await sleep(520); return;
      case 'defend': float('p', '방어', 'buff'); log('방어 태세. 받는 피해가 크게 줄어든다', 'p'); Snd.play('buff'); await sleep(260); return;
      case 'flee': log('전투에서 빠져나왔다', 'sys'); await sleep(300); return;
      case 'fleefail': log('도망치지 못했다!', 'sys'); await sleep(360); return;
      case 'assist': { const A = ALLIES[e.ally]; lastEl = (A.p && A.p.el) || 'phys'; lastUlt = false; await cutin(A.as[0], e.auto ? `${A.n} · 자동 지원` : A.n, pic(A.img, () => World.face(A.p, e.ally)), 'ally', e.auto ? 700 : 0); log(`${A.n}의 지원 · ${A.as[0]}`, 'p'); return; }
      case 'charge': log(`${jo(F.n, '이가')} 힘을 모은다. 다음 차례에 '${e.n}'!`, 'e big'); mech(`${e.n} 준비 중 · 방어하면 피해가 크게 준다`); pulse('#btScene'); drawBars(); await sleep(600); return;
      case 'phase': drawBars(); await banner(`제${e.n}형태`, `${jo(F.n, '이가')} 모습을 바꾼다`, e.n === 3 ? '이것이 마지막이다' : ''); log(`${F.n} 제${e.n}형태`, 'm'); return;
      case 'revive': float('e', '부활', 'heal'); log(`${jo(F.n, '이가')} 되살아났다! 그의 죽음은 다른 곳에 숨겨져 있다`, 'm'); drawBars(); await sleep(700); return;
      case 'awaken': drawBars(); Snd.play('aw'); await cutin('각성', '한계가 부서졌다', heroPic(S.hero), 'aw'); log('[각성] 모든 능력치 상승, 궁극기 해방!', 'p big'); drawAll(); return;
      case 'grit': float('p', '근성', 'heal'); log(e.born0 ? '"아직이야…!" 능력 없는 몸의 근성으로 버텼다' : '쓰러지기 직전, 이를 악물고 버텼다!', 'p big'); drawBars(); await sleep(600); return;
      case 'trait': float(e.who, e.n, 'trait'); if (e.text) log(`${e.n} · ${e.text}`, e.big ? 'p big' : 'sys'); drawBars(); await sleep(e.big ? 600 : 300); return;
      case 'phoenix': float('p', '불사조', 'heal'); log('불사조의 깃털이 타오른다! 다시 일어섰다', 'p big'); Snd.play('heal'); drawBars(); await sleep(600); return;
      default: return;
    }
  }

  /* ── 그리기 ── */
  function drawAll() { drawBars(); drawActs(); }
  function stTags(u) {
    const out = [];
    for (const [k, s] of Object.entries(u.st)) {
      if (k === 'immune') continue;
      const n = Battle.ST_NAME[k] || k;
      const v = k === 'shield' ? Math.round(s.v) : 'n' in s ? s.n : s.t;
      out.push(`<span class="tag ${Battle.DEBUFF.includes(k) || k === 'tstop' ? 'bad' : 'good'}">${n}${v ? ' ' + v : ''}</span>`);
    }
    if (u.defending) out.push('<span class="tag good">방어</span>');
    return out.join('');
  }
  function drawBars() {
    if (!B) return;
    const e = B.e, p = B.p, M = B.mech;
    const eHp = $('#eHp'); if (!eHp) return;
    setBar(eHp, 'hp foe', e.hp, e.maxhp);
    let mt = '';
    if (e.k === 'cosmic') mt += `<span class="tag mech">형태 ${e.phase}/3</span>`;
    if (M.type === 'doom') mt += `<span class="tag mech">깨어나기까지 ${M.doom}</span>`;
    if (M.type === 'brood' && M.brood) mt += `<span class="tag mech">권속 ${M.brood}</span>`;
    if (M.type === 'decay' && M.decay) mt += `<span class="tag mech">엔트로피 ${M.decay}</span>`;
    if (M.type === 'phase') mt += `<span class="tag mech">${M.phaseEl === 'fire' ? '불의 시간' : '얼음의 시간'}</span>`;
    if (M.charging) mt += '<span class="tag mech">포식 준비</span>';
    $('#eSt').innerHTML = mt + stTags(e);
    const pb = $('#pBars');
    if (!pb.querySelector('.pb-top')) pb.innerHTML = `<div class="pb-top"><b>${esc(S.name)}</b><span class="tags" id="pSt"></span></div><div id="pHp"></div><div class="pb-two"><div id="pEn"></div><div id="pLim"></div></div>`;
    $('#pSt').innerHTML = stTags(p);
    setBar($('#pHp'), 'hp', p.hp, p.maxhp);
    setBar($('#pEn'), 'en', p.en, 100, `에너지 ${Math.round(p.en)}`);
    setBar($('#pLim'), 'lim' + (p.lim >= 100 ? ' full' : ''), p.lim, 100, p.lim >= 100 ? (S.aw || hasUlt() ? '리미트 해방!' : '리미트 최대') : `리미트 ${Math.round(p.lim)}`);
    const it = $('#btIntent');
    if (B.over) it.innerHTML = '';
    else { const I = Battle.intentInfo(B); it.innerHTML = I.text ? `<div class="intent i-${I.kind}${I.lv >= 4 ? ' danger' : ''}"><b>다음 행동</b>${I.text}</div>` : ''; }
  }
  function hasUlt() { return Battle.skillList(S).some(s => s.ult); }
  function drawActs() {
    const el = $('#btActs'); if (!el || !B) return;
    const p = B.p, list = Battle.skillList(S);
    let shown = list, tabs = '';
    if (S.pw.length > 2 || (S.pw.length > 1 && list.length > 8)) { // 기술이 많아지면 능력별 탭으로 나눈다
      UI.tab = UI.tab % S.pw.length;
      const cur = S.pw[UI.tab].id;
      tabs = `<div class="ptabs">${S.pw.map((x, i) => `<button class="ptab ${i === UI.tab ? 'on' : ''}" data-a="ptab" data-i="${i}" style="--rc:${RARITY[POWERS[x.id].r].c}">${POWERS[x.id].n}</button>`).join('')}</div>`;
      shown = list.filter(sk => sk.basic || sk.pw === cur || sk.id === 'h:u');
    }
    const btn = (sk, n) => {
      const i = list.indexOf(sk), ok = canUse(sk);
      const cost = sk.ult ? (p.lim >= 100 ? '궁극기' : `리미트 ${Math.round(p.lim)}/100`) : sk.basic ? '에너지 +15' : sk.ex ? (B.exUsed && B.exUsed[sk.id] ? '이번 전투에서 썼다' : `에너지 ${sk.c} · 전투당 한 번`) : `에너지 ${sk.c}`;
      const mt = sk.mt ? `<span class="mt mt${sk.mt}">${MAS_STEP[sk.mt]}</span>` : '';
      const af = sk.m > 0 ? Battle.affinity(sk, B.e) : 1;
      return `<button class="sk ${sk.ult ? 'ult' : ''} ${sk.ex ? 'ex' : ''} ${sk.basic ? 'basic' : ''} ${(sk.ult || sk.ex) && ok ? 'ready' : ''}" data-a="sk" data-i="${i}" ${ok ? '' : 'disabled'} style="--ec:${Art.ec(sk.e || 'phys')}">${af > 1 ? '<span class="af up">유리</span>' : af < 1 ? '<span class="af dn">불리</span>' : ''}${kb(n)}<b>${mt}${sk.n}</b><small>${cost}${sk.m > 0 ? ` · 위력 ${powWord(sk.m)}` : ''}</small>${sk.fx ? `<i>${fxText(sk.fx)}</i>` : ''}</button>`;
    };
    const nIt = Object.keys(S.items).filter(k => ITEMS[k] && ITEMS[k].b && S.items[k] > 0).reduce((a, k) => a + S.items[k], 0);
    const nAl = battleParty().filter(a => !B.assistUsed[a]).length;
    const canFlee = S.scr.ctx === 'node' && S.scr.kind === 'mob';
    el.className = 'bt-acts' + (busy ? ' locked' : '');
    el.innerHTML = `${tabs}<div class="sks">${shown.map(btn).join('')}</div>`;
    const row = $('#btRow');
    row.className = 'acts-row' + (S.op ? ' op' : '') + (busy ? ' locked' : '');
    const k = c => `<kbd class="kb">${c}</kbd>`;
    row.innerHTML = `<button class="btn sm" data-a="def">방어${k('D')}</button>
        <button class="btn sm" data-a="items" ${nIt ? '' : 'disabled'}>물건 ${nIt}${k('I')}</button>
        <button class="btn sm" data-a="allies" ${nAl && !B.assistTurn ? '' : 'disabled'}>동료 ${nAl}${k('A')}</button>
        <button class="btn sm" data-a="flee" ${canFlee ? '' : 'disabled'}>도망${k('F')}</button>${S.op ? `<button class="btn sm op-win" data-a="opwin">OP 승리${k('W')}</button>` : ''}`;
  }
  function canUse(sk) {
    const p = B.p;
    if (sk.ult) return p.lim >= 100;
    if (sk.ex && B.exUsed && B.exUsed[sk.id]) return false;
    if (p.st.seal && !sk.basic) return false;
    return p.en >= sk.c;
  }
  function lock() { for (const id of ['#btActs', '#btRow']) { const el = $(id); if (el) el.classList.add('locked'); } }

  function log(t, cls = '') {
    lines.push({ t, cls });
    if (lines.length > 8) lines.shift();
    const el = $('#btLog'); if (!el) return;
    el.innerHTML = lines.map((l, i) => `<div class="ln ${l.cls} ${i === lines.length - 1 ? 'new' : ''}">${l.t}</div>`).join('');
  }
  function float(side, text, cls) {
    const L = $(side === 'e' ? '#eFl' : '#pFl'); if (!L) return;
    const s = document.createElement('span');
    s.className = 'fl ' + cls; s.textContent = text;
    s.style.left = (22 + Math.random() * 46) + '%';
    L.appendChild(s);
    setTimeout(() => s.remove(), 1200);
  }
  function shake(sel) { const el = $(sel); if (!el || RM()) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  function pulse(sel) { const el = $(sel); if (!el || RM()) return; el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
  function flash() { const f = $('#hurt'); if (!f) return; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  // 잠깐 붙였다 떼는 연출용 클래스
  function fxClass(sel, cls) {
    const el = $(sel); if (!el || RM()) return;
    const cs = cls.split(' ');
    el.classList.remove('hit', 'crit', 'lunge'); void el.offsetWidth; el.classList.add(...cs);
    clearTimeout(el._fxT); el._fxT = setTimeout(() => el.classList.remove(...cs), 420);
  }
  // 기술의 원소 색으로 번지는 빛
  function burst(el, weak) {
    const L = $('#eFl'); if (!L || RM()) return;
    const b = document.createElement('span');
    b.className = 'burst' + (weak ? ' weak' : '');
    b.style.setProperty('--ec', Art.ec(el || 'phys'));
    b.style.left = (38 + Math.random() * 24) + '%'; b.style.top = (34 + Math.random() * 18) + '%';
    L.appendChild(b);
    setTimeout(() => b.remove(), 600);
  }
  function mech(text) { const m = $('#btMech'); if (!m) return; m.textContent = text; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); }

  async function cutin(title, sub, picHtml, cls = '', ms = 0) {
    const fx = $('#fx');
    fx.innerHTML = `<div class="cutin ${cls}"><div class="ci-band"></div><div class="ci-pic">${picHtml}</div><div class="ci-t"><small>${esc(sub)}</small><b>${esc(title)}</b></div></div>`;
    fx.hidden = false;
    if (cls !== 'ally') { Snd.play(cls === 'aw' ? 'aw' : 'ult'); vib([50, 30, 90]); } else Snd.play('buff');
    await sleep(ms || (RM() ? 800 : cls === 'ally' ? 900 : 1250));
    fx.hidden = true; fx.innerHTML = '';
  }
  async function banner(big, title, sub) {
    const fx = $('#fx');
    fx.innerHTML = `<div class="banner"><b>${esc(big)}</b><span>${esc(title)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
    fx.hidden = false;
    await sleep(RM() ? 900 : 1300);
    fx.hidden = true; fx.innerHTML = '';
  }

  /* ── 덧창 ── */
  function itemsHtml() {
    const ks = Object.keys(S.items).filter(k => ITEMS[k] && ITEMS[k].b && S.items[k] > 0);
    if (!ks.length) return '<p class="empty">쓸 수 있는 물건이 없다.</p>';
    return `<p class="hint">물건을 쓰면 차례가 끝난다.</p><ul class="list">${ks.map(k => `<li><div><b>${ITEMS[k].n} × ${S.items[k]}</b><small>${ITEMS[k].d}</small></div><button class="btn sm" data-a="useitem" data-id="${k}" ${busy ? 'disabled' : ''}>사용</button></li>`).join('')}</ul>`;
  }
  function alliesHtml() {
    if (!B) return '';
    const party = battleParty();
    return `<p class="hint">${META.set.autoAs ? '동료 자동 지원이 켜져 있다. 내 차례가 오면 알맞은 동료가 알아서 돕는다. 여기서 직접 부를 수도 있다. ' : ''}동료 지원은 전투마다 동료 한 명당 한 번, 차례마다 한 번 쓸 수 있고 차례를 쓰지 않는다.${S.allies.length > party.length ? ` 함께 싸우는 동료는 가까운 순서로 ${PARTY_MAX}명까지다.` : ''}</p><ul class="list al">${party.map(a => {
      const A = ALLIES[a], used = B.assistUsed[a];
      const ad = A.as[1].match(/ad:([\d.]+)/);
      return `<li><div class="al-pic">${pic(A.img, () => World.face(A.p, a))}</div><div><b>${A.n}</b><small>${[A.as[0], ad ? `위력 ${powWord(+ad[1])}` : '', fxText(A.as[1].replace(/ad:[\d.]+/, ''))].filter(Boolean).join(' · ')}</small></div><button class="btn sm" data-a="assist" data-id="${a}" ${used || B.assistTurn || busy ? 'disabled' : ''}>${used ? '사용함' : '지원'}</button></li>`;
    }).join('')}</ul>`;
  }

  function input(a, d) {
    if (!B) return;
    if (a === 'sk') { const sk = Battle.skillList(S)[+d.i]; if (sk && canUse(sk)) doAct({ type: 'skill', sk }); }
    else if (a === 'def') doAct({ type: 'defend' });
    else if (a === 'flee') { if (S.scr.ctx === 'node' && S.scr.kind === 'mob') doAct({ type: 'flee' }); }
    else if (a === 'items') { if (!busy) openSheet('items'); }
    else if (a === 'useitem') { closeSheet(); if (S.items[d.id] > 0 && ITEMS[d.id].b) doAct({ type: 'item', id: d.id }); }
    else if (a === 'allies') { if (!busy) openSheet('allies'); }
    else if (a === 'assist') { closeSheet(); if (battleParty().includes(d.id)) doAssist(d.id); }
    else if (a === 'ptab') { UI.tab = +d.i; drawActs(); }
    else if (a === 'opwin') doOpWin();
  }

  return { html, start, input, busy: () => busy, itemsHtml, alliesHtml, get B() { return B; } };
})();
