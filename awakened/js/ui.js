/* 각성 연대기 — 화면 그리기와 입력 */
'use strict';

const IMGS = new Set(typeof IMG_KEYS !== 'undefined' ? IMG_KEYS : ['h_m1', 'h_m2', 'h_m3', 'h_m4', 'h_f1', 'h_f2', 'h_f3']);
const $ = s => document.querySelector(s);
const UI = { scr: 'title', create: { hero: 'm1', nat: 'kr', name: '', auto: '' }, tab: 0, sheet: null, sheetTab: 'st', resetArm: 0 };
const sleep = ms => new Promise(r => setTimeout(r, ms * (META.set.fast ? .5 : 1) * (window.__spd ?? 1)));
const RM = () => META.set.motion === 0 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

const hseed = s => Art.hash(String(s)) % 100000;
// PC에서 보이는 단축키 표시
const kb = n => n != null && n < 9 ? `<kbd class="kb">${n + 1}</kbd>` : '';
const kbE = () => '<kbd class="kb kb-e">Enter</kbd>';

/* ── 그림 ── */
// 세로 초상(인물) 그림은 얼굴이 잘리지 않게 위쪽을 기준으로 맞춘다
function pic(key, fb) { return key && IMGS.has(key) ? `<img src="img/${key}.webp" alt="" decoding="async"${/^[nghaf]_/.test(key) && !/^f_/.test(key) || PORTRAIT_F.has(key) ? ' class="port"' : ''}>` : fb(); }
const PORTRAIT_F = new Set(['f_kronos', 'f_werk', 'f_helgard', 'f_thiefking', 'f_cheonma', 'f_set', 'f_ravana', 'f_tezca', 'f_koschei', 'f_gatelord']);
function portraitSvg(sp, seed = 'p') {
  const bgc = sp.el ? Art.dk(Art.ec(sp.el), .72) : '#2a2a34';
  return `<svg viewBox="0 0 300 360" preserveAspectRatio="xMidYMin slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="300" height="360" fill="${bgc}"/>${Art.portrait(sp, seed)}</svg>`;
}
function heroOf(id) { return HEROES.find(h => h.id === id) || HEROES[0]; }
function heroPic(id) { const h = heroOf(id); return pic(h.img, () => portraitSvg(h.p, 'hero' + h.id)); }
function itemSvg(kind, col) { return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${Art.item(kind, col)}</svg>`; }
function resolveSc(sc, seedKey) {
  const o = Object.assign({}, sc || { bg: 'plain' });
  if (o.bg === '@nat') o.bg = COUNTRIES[S.nat].bg;
  if (o.bg === '@realm') o.bg = REALMS[S.realm].bg;
  if (o.fx === '@el') o.fx = mainEl();
  if (!World.BG[o.bg]) o.bg = 'plain';
  o.seed = hseed(seedKey || 'x');
  return o;
}
/* 장면 그림: 사건 전용 그림 → 배경 그림(b_) → 세계 그림(r_) → 그린 그림 */
const BG_IMG = { city: 'r_hero', olympus: 'r_greek', hades: 'r_greek', labyrinth: 'r_greek', ghat: 'r_india', wuxia: 'r_east', bamboo: 'r_east', jeoseung: 'r_east', mictlan: 'r_aztec', aztec: 'r_aztec', avalon: 'r_celt', celtic: 'r_celt', duat: 'r_egypt', jotun: 'r_norse', asgard: 'r_norse', yggdrasil: 'r_norse', muspel: 'r_norse', heaven: 'r_bible', abyss: 'r_bible', vatican: 'r_bible', ocean: 'r_sea', gate: 'r_gate', cyber: 'r_cyber', darkwood: 'r_slav', cedar: 'r_meso', babylon: 'r_meso', rlyeh: 'r_cthulhu', innsmouth: 'r_cthulhu', jungle: 'r_aztec', wild: 'b_forest', hanokv: 'b_village', classroom: 'b_school', labin: 'b_lab' };
// 그린 그림에 없는 배경 이름은 비슷한 것으로
const BG_ALIAS = { office: 'city', cafe: 'street', park: 'forest', lab: 'labin', church: 'vatican', ruins: 'city', dojo: 'bamboo', market: 'street', temple: 'shrine', library: 'classroom', gutdang: 'shrine' };
// 같은 배경에 그림이 여러 장(b_street, b_street2, b_street3)이면 사건마다 정해진 한 장을 고른다
function bgImg(bg, seed = 0) {
  if (!bg) return null;
  if (COUNTRIES[bg] && IMGS.has(COUNTRIES[bg].img)) return COUNTRIES[bg].img; // 고향 풍경
  for (const b of [bg, BG_ALIAS[bg]]) {
    const vs = b ? ['b_' + b, 'b_' + b + '2', 'b_' + b + '3'].filter(k => IMGS.has(k)) : [];
    if (vs.length) return vs[seed % vs.length];
  }
  const k = BG_IMG[bg] || BG_IMG[BG_ALIAS[bg]];
  return k && IMGS.has(k) ? k : null;
}
function rawBg(sc) {
  const b = (sc && sc.bg) || 'plain';
  if (b === '@nat') return COUNTRIES[S.nat].bg;
  if (b === '@realm') return REALMS[S.realm].bg;
  return b;
}
/* 그림 미리 받기: 세계 지도에 들어서면 그 세계의 적과 동료 그림을 미리 불러 두어, 전투와 지원 장면이 바로 뜬다 */
const WARM = new Set();
function warm(keys) {
  for (const k of keys) if (k && IMGS.has(k) && !WARM.has(k)) { WARM.add(k); const im = new Image(); im.decoding = 'async'; im.src = `img/${k}.webp`; }
}
function warmNext() {
  if (UI.scr !== 'game' || !S || !S.scr || !['map', 'chapter'].includes(S.scr.k) || !REALMS[S.realm]) return;
  const R = REALMS[S.realm];
  warm([...R.mob, R.elite, R.boss].map(id => FOES[id] && FOES[id].img));
  warm(['b_camp', 'b_market', ...battleParty().map(a => ALLIES[a] && ALLIES[a].img)]);
}
function sceneFor(sc, seedKey) {
  const raw = rawBg(sc);
  if (raw === '@realm' || (sc && sc.bg === '@realm')) { const R = REALMS[S.realm]; if (IMGS.has(R.img)) return pic(R.img); }
  const k = bgImg(raw, hseed(seedKey || 'x'));
  if (k) return pic(k);
  const o = Object.assign({}, sc || {}, { bg: World.BG[raw] ? raw : (BG_ALIAS[raw] || raw) });
  return World.scene(resolveSc(o, seedKey));
}
function evScene(E, id) { return E.img && IMGS.has(E.img) ? pic(E.img) : sceneFor(E.sc, id); }
// 장면에 함께 나오는 인물: 오른쪽에 초상을 띄운다
function whoId(E) { if (!E || !E.who) return null; return E.who === '@npc' ? S.cn : E.who; }
function whoOverlay(id) {
  if (!id) return '';
  const x = npcOf(id), r = S.rel && S.rel[id];
  const sub = id === 'friend' ? '소꿉친구' : CAST[id] ? CAST[id].t : x ? `${NPC_TR[x.tr].n} ${x.job}` : '';
  const el = x ? POWERS[x.pw].e : (whoSpec(id).el || 'phys');
  return `<div class="who" style="--wc:${Art.ec(el)}"><div class="who-pic">${pic(whoImg(id), () => portraitSvg(whoSpec(id), id))}</div><div class="who-n"><b>${esc(whoName(id))}</b><small>${sub}${r && r.s && !r.dead ? ' · ' + bondWord(r.b) : ''}</small></div></div>`;
}
function realmScene(rid, extra = {}) { const R = REALMS[rid]; return pic(R.img, () => World.scene(Object.assign({ bg: R.bg, seed: hseed(rid) }, extra))); }
function bgScene(bg, seed, extra = {}) { const k = bgImg(bg, hseed(seed)); return k ? pic(k) : World.scene(Object.assign({ bg: World.BG[bg] ? bg : (BG_ALIAS[bg] || 'plain'), seed: hseed(seed) }, extra)); }
function foeScene(id, bgKey) {
  const F = FOES[id];
  const bgk = F.k === 'cosmic' ? 'void' : F.k === 'herald' ? 'title' : (bgKey || REALMS[S.realm].bg);
  return pic(F.img === 'n_friend' ? whoImg('friend') : F.img, () => {
    // 아직 그림이 없는 적: 그 세계의 그림을 어둡게 깔고, 그 위에 적을 그린다
    const bk = bgImg(bgk) || (IMGS.has('b_' + bgk) ? 'b_' + bgk : null);
    if (bk) return `<img class="hy-bg" src="img/${bk}.webp" alt="" decoding="async">${World.figSvg(F.a, hseed(id)).replace('<svg ', '<svg class="hy-fig" ')}<i class="hy-vig"></i>`;
    return World.scene({ bg: bgk, fig: F.a, seed: hseed(id), tone: F.k === 'cosmic' ? .2 : .12 });
  });
}
const NODE_ICON = { battle: ['sword', '#c8ccd4'], elite: ['helmet', '#e5322d'], event: ['scroll', '#e2c98a'], meet: ['mask', '#7fd4ff'], shop: ['ring', '#e2b84a'], rest: ['gourd', '#8bd17c'], treasure: ['ark', '#e2b84a'], boss: ['crown', '#e5322d'] };

/* ── 작은 부품 ── */
// 이미 그려진 막대는 폭만 바꿔서 부드럽게 줄어들게 한다. 줄어든 몫은 잠시 남았다가 따라온다
function setBar(el, cls, v, max, label) {
  if (!el) return;
  const p = max ? clamp(v / max * 100, 0, 100) : 0;
  let b = el.firstElementChild;
  if (!b || !b.classList.contains('bar') || b.dataset.c !== cls) { el.innerHTML = bar(cls, v, max, label); el.firstElementChild.dataset.c = cls; return; }
  const i = b.querySelector('i'), g = b.querySelector('.gh'), sp = b.querySelector('span');
  const old = parseFloat(i.style.width) || 0;
  i.style.width = p.toFixed(1) + '%';
  if (g) { g.style.width = (p < old ? Math.max(old, parseFloat(g.style.width) || 0) : p).toFixed(1) + '%'; if (p < old) { clearTimeout(g._t); g._t = setTimeout(() => { g.style.width = p.toFixed(1) + '%'; }, 380); } }
  sp.textContent = label ?? `${Math.max(0, Math.round(v))}/${Math.round(max)}`;
}
function bar(cls, v, max, label) {
  const p = max ? clamp(v / max * 100, 0, 100) : 0;
  return `<div class="bar ${cls}"><b class="gh" style="width:${p.toFixed(1)}%"></b><i style="width:${p.toFixed(1)}%"></i><span>${label ?? `${Math.max(0, Math.round(v))}/${Math.round(max)}`}</span></div>`;
}
function chipsHtml(chips) {
  if (!chips || !chips.length) return '';
  const card = c => c.c === 'power' && c.id && !c.mas; // 새 능력은 카드로, 숙련 상승은 금빛 칩으로
  return `<div class="chips">${chips.filter(c => !card(c)).map(c => `<span class="chip c-${c.mas ? 'mas' : c.c}">${esc(c.t)}</span>`).join('')}</div>` +
    chips.filter(card).map(c => `<div class="got">새 능력</div>` + (c.acq ? `<p class="acq">${esc(c.acq)}</p>` : '') + powerCard(c.id, { open: 1 })).join('');
}
const FX_T = {
  burn: '화상', poison: '중독', bleed: '출혈', stun: '기절', freeze: '빙결', weak: '약화', brk: '방어 붕괴', slow: '둔화', seal: '봉인', fear: '공포',
  curse: '저주', pierce: '방어 관통', true: '방어 무시·필중', exec: '처형', cleanse: '정화', luck: '운 시험', gold: '금화 획득', giant: '거인 특효', foeatk: '적의 힘 역이용',
  tstop: '시간 정지', rage: '분노(다칠수록 강함)', echo: '메아리(한 번 더)', rob: '강화 강탈', rewind: '되감기', invuln: '무적 1턴'
};
/* 숫자 대신 말: 위력 등급, 확률, 양 */
const powWord = m => m < 1.25 ? '약' : m < 1.75 ? '중' : m < 2.4 ? '강' : m < 3.6 ? '극강' : m < 5.5 ? '궁극' : '초월';
const oftWord = p => p >= 1 ? '' : p >= .65 ? '대개 ' : p >= .4 ? '자주 ' : '가끔 ';
const amtWord = (v, a, b) => v < a ? '소' : v < b ? '중' : '대';
function fxText(fx) {
  const out = [];
  for (const f of Battle.parseFx(fx)) {
    if (f.k === 'self' || f.k === 'brood') continue;
    if (Battle.DEBUFF.includes(f.k)) { out.push(`${oftWord(f.p)}${FX_T[f.k]}${f.d > 1 ? ` ${f.d}턴` : ''}`); continue; }
    switch (f.k) {
      case 'atkup': out.push(`공격 ${f.v >= .5 ? '대폭 ' : ''}강화 ${f.d}턴`); break;
      case 'defup': out.push(`방어 ${f.v >= .5 ? '대폭 ' : ''}강화 ${f.d}턴`); break;
      case 'regen': out.push(`재생 ${f.d}턴`); break;
      case 'critp': out.push(f.v >= 1 ? '반드시 치명타' : f.v >= .5 ? '치명 대폭 강화' : '치명 강화'); break;
      case 'heal': out.push(`회복(${amtWord(f.v, .2, .4)})`); break;
      case 'shield': out.push(`보호막(${amtWord(f.v, .2, .4)})`); break;
      case 'drain': out.push(`흡혈(${amtWord(f.v, .3, .5)})`); break;
      case 'sac': out.push(`체력 소모(${amtWord(f.v, .06, .12)})`); break;
      case 'fixed': out.push('고정 피해'); break;
      case 'ad': break;
      case 'dodge': out.push(`회피 ${f.v}회`); break;
      case 'counter': out.push(`반격 ${f.v}회`); break;
      case 'reflect': out.push(`반사 ${f.v}회`); break;
      case 'clone': out.push(`분신 ${f.v}회`); break;
      case 'hits': out.push(`${f.v}연타`); break;
      case 'en': out.push(`에너지 +${f.v}`); break;
      case 'lim': out.push(`리미트 +${f.v}`); break;
      case 'bane': out.push(`${EL_N[f.v] || f.v} 특효`); break;
      case 'summon': out.push(`소환 ${f.d}턴`); break;
      case 'form': out.push(`변신 ${f.d}턴`); break;
      case 'domain': out.push(`영역 전개 ${f.d}턴`); break;
      default: if (FX_T[f.k]) out.push(FX_T[f.k]);
    }
  }
  return out.join(' · ');
}
function skLine(sk, label) {
  const pow = sk.m > 0 ? `위력 ${powWord(sk.m)}` : '';
  const cost = label === 'u' ? '리미트' : sk.c ? `에너지 ${sk.c}` : '';
  return [pow, cost, fxText(sk.fx)].filter(Boolean).join(' · ');
}
function powerCard(id, o = {}) {
  const P = POWERS[id]; if (!P) return '';
  const own = S && S.pw.find(p => p.id === id);
  const R = RARITY[P.r];
  const mas = own ? `<span class="mas">${'★'.repeat(own.mas || 1)}${'☆'.repeat(5 - (own.mas || 1))}</span>` : '';
  return `<div class="pcard r${P.r} ${o.open ? 'open' : ''}" style="--rc:${R.c}">
    <div class="pc-top"><span class="pc-r">${R.n}</span><span>${EL_N[P.e]}</span><span>${TYPE_N[P.t]}</span>${mas}</div>
    <div class="pc-n">${P.n}</div>
    <div class="pc-d">${P.d}</div>
    <ul class="pc-sk">
      <li><b>${P.s1.n}</b><small>${skLine(P.s1)}</small></li>
      <li><b>${P.s2.n}</b><small>${skLine(P.s2)}</small></li>
      <li class="u"><b>궁극기 · ${P.u.n}</b><small>${skLine(P.u, 'u')}${S && !S.aw ? ' · 각성 후 해방' : ''}</small></li>
    </ul>
    ${masHtml(id, own)}
    ${traitHtml(P, own)}
    <div class="pc-src">얻는 길 ${P.src.map(s => ROUTES[s]).join(', ')} · ${WORLDS[P.w]}${own && own.how ? ` · 내 경로: ${ROUTES[own.how] || own.how}` : ''}</div>
  </div>`;
}
// 숙련: 단계마다 열리는 기술. 가진 능력이면 진행 막대도
function masHtml(id, own) {
  const X = typeof masTech === 'function' && masTech(id); if (!X) return '';
  const lv = own ? own.mas || 1 : 0;
  const row = (k, sk, label) => `<li class="${lv >= k ? 'on' : ''}"><em>★${k} ${MAS_STEP[k]}</em><b>${sk.n}</b><small>${label || skLine(sk)}</small></li>`;
  const bar = own ? (lv >= MAS_MAX ? '<div class="mas-bar max"><i style="width:100%"></i><span>숙련 끝 · 모든 기술이 열렸다</span></div>'
    : `<div class="mas-bar"><i style="width:${Math.round(100 * (own.xp || 0) / MAS_NEED[lv])}%"></i><span>다음 단계까지 ${Math.max(0, MAS_NEED[lv] - (own.xp || 0))} · 전투에서 이 능력을 쓸수록 쌓인다</span></div>`) : '';
  return `<div class="pc-mas"><div class="pm-k">숙련 기술</div>${bar}<ul>
    ${row(2, X.a)}${row(3, X.b)}${row(4, X.s1, `${X.s1.n} · ${X.s2.n}: 더 세고 가벼워진다`)}${row(5, X.ex, `${skLine(X.ex)} · 전투당 한 번, 각성 전에도`)}
  </ul></div>`;
}
// 능력의 특색: 원소 특성, 얻은 길의 특성, 상성
function traitHtml(P, own) {
  const ET = EL_TRAIT[P.e], how = own && own.how, RT = how && ROUTE_TRAIT[how];
  const good = (AFF[P.e] || []).map(e => EL_N[e]);
  return `<div class="pc-trs">
    <div class="pc-tr"><span class="tr-k" style="--ec:${Art.ec(P.e)}">${EL_N[P.e]} · ${ET.n}</span>${ET.d}</div>
    ${RT ? `<div class="pc-tr"><span class="tr-k rt">${ROUTES[how]} · ${RT.n}</span>${RT.d}</div>` : `<div class="pc-tr dim"><span class="tr-k rt">얻는 길</span>어떤 길로 얻느냐에 따라 특성이 하나 더 붙는다</div>`}
    ${good.length ? `<div class="pc-tr aff"><span class="tr-k">상성</span>${good.join('·')}에 잘 듣는다</div>` : ''}
  </div>`;
}
function combosHtml() {
  const on = activeCombos(S.pw);
  if (S.pw.length < 2 && !on.length) return '';
  return `<div class="combos panel"><div class="k">원소 공명</div>${on.length ? on.map(c => `<div class="cb"><b>${c.n}</b><small>${c.d}</small></div>`).join('') : '<p class="hint">아직 공명하는 원소가 없다. 어울리는 원소의 능력을 함께 가지면 힘이 서로 울린다.</p>'}</div>`;
}

function shardsHtml() {
  const sh = shardsOf(), n = sh.b + sh.a + sh.i;
  if (!n) return '';
  const g = (k, v) => v ? `<span class="sd sd-${k}">${'<i></i>'.repeat(v)}${SHARD_N[k]}</span>` : '';
  return `<div class="shards" aria-label="혜성 조각">${g('b', sh.b)}${g('a', sh.a)}${g('i', sh.i)}</div>`;
}

/* 한 생의 기록 */
function journalHtml(lim) {
  let J = S.jr || [];
  if (!J.length) return '<p class="empty">아직 기록이 없다.</p>';
  if (lim) { const key = J.filter(j => ['birth', 'ch', 'boss', 'shard', 'main', 'end'].includes(j.k)); J = key.length > lim ? [key[0]].concat(key.slice(-(lim - 1))) : key; }
  let last = -1;
  return `<ol class="jr">${J.map(j => { const age = j.a !== last ? `<span class="jr-a">${j.a}살</span>` : '<span class="jr-a"></span>'; last = j.a; return `<li class="jr-${j.k}">${age}<p>${esc(j.t)}</p></li>`; }).join('')}</ol>`;
}

/* ── 상단 표시줄 ── */
function hud() {
  const h = $('#hud');
  if (UI.scr !== 'game' || !S || S.phase === 'birth' || S.scr.k === 'ending') { h.hidden = true; h.innerHTML = ''; return; }
  h.hidden = false;
  const where = S.scr.k === 'hub' || (S.hub && S.scr.back === 'hub') ? '막간' : S.act ? `제${S.act}장 · ${REALMS[S.realm].n}` : S.age < 13 ? '유년기' : '청소년기';
  h.innerHTML = `<button class="hud-av" data-a="sheet" aria-label="상태 보기">${heroPic(S.hero)}${S.aw ? '<i class="aw-dot"></i>' : ''}</button>
    <div class="hud-mid"><div class="hud-l1"><b>${esc(S.name)}${S.op ? '<i class="op-b">OP</i>' : ''}</b><span>${S.age}살 · ${where}</span></div>${bar('hp', S.cur, S.st.hp)}</div>
    <div class="hud-r"><span class="hud-g">${S.gold}<small>G</small></span><button class="hud-menu" data-a="sheet" aria-label="메뉴">메뉴</button></div>`;
}

/* ── 화면들 ── */
function render() {
  hud();
  const v = $('#view');
  let html = '';
  if (UI.scr === 'title') html = titleHtml();
  else if (UI.scr === 'create') html = createHtml();
  else {
    const sc = S.scr;
    switch (sc.k) {
      case 'birth': html = birthHtml(); break;
      case 'ev': html = evHtml(); break;
      case 'res': html = resHtml(); break;
      case 'pwswap': html = pwswapHtml(); break;
      case 'chapter': html = chapterHtml(); break;
      case 'map': html = mapHtml(); break;
      case 'battle': html = BUI.html(); break;
      case 'reward': html = rewardHtml(); break;
      case 'shop': html = shopHtml(); break;
      case 'rest': html = restHtml(); break;
      case 'realm': html = realmHtml(); break;
      case 'hub': html = hubHtml(); break;
      case 'dead': html = deadHtml(); break;
      case 'ending': html = endingHtml(); break;
    }
  }
  // 화면이 바뀔 때만 등장 연출을 붙인다 (같은 화면을 다시 그릴 때는 그대로)
  const key = UI.scr === 'game' ? [S.scr.k, S.scr.id, S.scr.ci, S.scr.act, S.map && S.map.row, S.scr.foe, S.scr.left].join('|') : UI.scr;
  const fresh = key !== UI.lastKey; UI.lastKey = key;
  v.className = 'view v-' + (UI.scr === 'game' ? S.scr.k : UI.scr) + (fresh && !RM() ? ' scr-in' : '');
  v.innerHTML = html;
  if (fresh) v.scrollTop = 0;
  UI.rolled = 0;
  side();
  if (UI.scr === 'game' && S.scr.k === 'battle') BUI.start();
  warmNext();
}

/* ── PC: 옆 상태판 ── */
const WIDE = window.matchMedia ? matchMedia('(min-width: 1200px)') : { matches: false };
function side() {
  const el = $('#side'); if (!el) return;
  const show = WIDE.matches && UI.scr === 'game' && S && S.phase !== 'birth' && !['battle', 'birth', 'ending'].includes(S.scr.k);
  el.hidden = !show;
  el.innerHTML = show ? sideHtml() : '';
}
if (WIDE.addEventListener) WIDE.addEventListener('change', () => side());
function sideHtml() {
  const party = battleParty();
  const fam = FAMILIES.find(f => f.id === S.fam);
  const J = (S.jr || []).slice(-4).reverse();
  return `<div class="sd-me"><button class="sd-pic" data-a="sheet" aria-label="상태 보기">${heroPic(S.hero)}</button><div><b>${esc(S.name)}</b><small>${S.age}살 · ${COUNTRIES[S.nat].n}${fam ? ` · ${fam.n}` : ''}</small>
      <div class="badges">${S.aw ? '<span class="aw">각성</span>' : '<span class="dim">미각성</span>'}${S.born0 ? '<span>무능력 출생</span>' : ''}</div></div></div>
    ${bar('hp', S.cur, S.st.hp)}
    ${statGrid()}
    <div class="sd-k">능력 <small>${S.pw.length}/${maxPw()}</small></div>
    <div class="sd-pw">${S.pw.length ? S.pw.map(p => { const P = POWERS[p.id]; return `<button class="sd-p" data-a="sidepw" style="--rc:${RARITY[P.r].c};--ec:${Art.ec(P.e)}"><b>${P.n}</b><small>${EL_N[P.e]} · ${'★'.repeat(p.mas || 1)}</small></button>`; }).join('') : '<p class="hint">능력 없음 · 인간의 기술로 싸운다</p>'}</div>
    ${activeCombos(S.pw).length ? `<div class="sd-cb">${activeCombos(S.pw).map(c => `<span>${c.n}</span>`).join('')}</div>` : ''}
    ${party.length ? `<div class="sd-k">동료 <small>${S.allies.length}</small></div><div class="sd-al">${party.map(a => `<i title="${esc(ALLIES[a].n)}">${pic(ALLIES[a].img, () => World.face(ALLIES[a].p, a))}</i>`).join('')}</div>` : ''}
    ${shardsHtml() ? `<div class="sd-k">혜성 조각</div>${shardsHtml()}` : ''}
    ${J.length ? `<div class="sd-k">최근 이야기</div><ul class="sd-jr">${J.map(j => `<li><span>${j.a}살</span>${esc(j.t)}</li>`).join('')}</ul>` : ''}
    <div class="sd-keys">단축키 · 숫자 선택 · Enter 계속 · Esc 메뉴</div>`;
}

function titleHtml() {
  const has = !!loadSave();
  const ends = Object.keys(META.ends).length;
  return `<div class="title">
    <div class="t-panels">
      <div class="tp tp1">${heroPic('m1')}</div>
      <div class="tp tp2">${heroPic('f1')}</div>
      <div class="tp tp3">${heroPic('m2')}</div>
      <div class="tp tp4">${heroPic('f3')}</div>
    </div>
    <div class="t-logo"><div class="t-sub">초능력 연대기 RPG</div><h1>각성 연대기</h1><div class="t-line">누군가는 능력을 안고 태어나고, 누군가는 빈손으로 태어난다.<br>당신은 어느 쪽일까.</div></div>
    <div class="t-btns">
      <button class="btn primary big" data-a="new">새로운 생</button>
      ${has ? '<button class="btn big" data-a="cont">이어서 하기</button>' : ''}
      <div class="row2"><button class="btn" data-a="codex">도감</button><button class="btn" data-a="settings">설정</button></div>
    </div>
    <div class="t-foot">${META.runs ? `지금까지 ${META.runs}번의 생 · 결말 ${ends}/${Object.keys(ENDINGS).length}` : '모든 조작은 화면을 눌러서 한다'}<br><small>삽화는 AI로 생성했다</small></div>
  </div>`;
}

function createHtml() {
  const c = UI.create;
  const C = COUNTRIES[c.nat];
  return `<div class="create">
    <div class="cr-l">
    <h2 class="sec-t s1"><span>1</span>주인공</h2>
    <div class="heroes">${HEROES.map(h => `<button class="hero ${c.hero === h.id ? 'on' : ''}" data-a="hero" data-id="${h.id}" aria-pressed="${c.hero === h.id}"><div class="hpic">${heroPic(h.id)}</div><span>${h.t}</span></button>`).join('')}</div>
    <h2 class="sec-t s3"><span>3</span>이름</h2>
    <div class="namebox"><input id="nm" maxlength="10" value="${esc(c.name)}" placeholder="이름" autocomplete="off" aria-label="이름"><button class="btn" data-a="rname">무작위</button></div>
    <div class="op-tog panel ${c.op ? 'on' : ''}"><div><b>OP 모드</b><small>능력·능력치·진행을 마음대로 고르는 자유 모드. 무적, 일격, 장 건너뛰기, 모든 선택지까지.</small></div><button class="btn sm tog ${c.op ? 'on' : ''}" data-a="optog" aria-pressed="${!!c.op}">${c.op ? '켜짐' : '꺼짐'}</button></div>
    <div class="create-go"><button class="btn" data-a="totitle">뒤로</button><button class="btn primary big" data-a="born">태어나기${kbE()}</button></div>
    </div>
    <div class="cr-r">
    <h2 class="sec-t s2"><span>2</span>태어날 나라</h2>
    <div class="nats">${Object.entries(COUNTRIES).map(([k, n]) => `<button class="nat ${c.nat === k ? 'on' : ''}" data-a="nat" data-id="${k}" aria-pressed="${c.nat === k}"><b>${n.n}</b><small>${n.city} · ${REALMS[n.home].u}</small></button>`).join('')}</div>
    <div class="nat-d panel"><div class="scene banner nat-pic">${pic(C.img, () => World.scene({ bg: C.bg, seed: hseed('nat' + c.nat) }))}</div><b>${C.n} · ${C.city}</b><p>${C.d}</p><small>첫 번째 모험: ${REALMS[C.home].n} (${REALMS[C.home].u})</small></div>
    </div>
  </div>`;
}
function randomName() {
  const c = UI.create, C = COUNTRIES[c.nat], g = heroOf(c.hero).g;
  const first = pick(g === 'f' ? C.f : C.m), sur = pick(C.s);
  return (sur + first).trim();
}

// 태어나던 밤의 징조: 선천 능력의 원소와 가문의 피를 잇는다
function birthOmen(b) {
  if (!b.pw.length) return BIRTH_OMEN0;
  const P1 = POWERS[b.pw[0]], P2 = b.pw[1] && POWERS[b.pw[1]];
  let s = BIRTH_OMEN[P1.e] || '';
  if (P2 && P2.e !== P1.e && BIRTH_OMEN[P2.e]) s += ' 징조는 그것만이 아니었다. ' + BIRTH_OMEN[P2.e];
  const f = FAMILIES.find(f => f.id === b.fam), fp = f && f.pool && FAM_POOL[f.pool];
  if (fp && b.pw.some(id => fp(POWERS[id])) && FAM_OMEN[f.id]) s += ' ' + FAM_OMEN[f.id];
  return s;
}
function birthHtml() {
  const b = S.scr.b, fam = FAMILIES.find(f => f.id === b.fam), C = COUNTRIES[S.nat];
  const n = b.pw.length;
  const head = n === 0 ? '무능력' : n === 1 ? '능력자' : `다중 능력자 · ${n}개`;
  const odds = n === 0 ? '흔치 않은 운명' : n === 1 ? '흔한 축복' : n === 2 ? '드문 재능' : n === 3 ? '아주 드문 재능' : '전설적인 탄생';
  return `<div class="birth">
    <div class="col-l">
    <div class="scene">${pic('b_comet', () => World.scene({ bg: 'comet', seed: hseed(S.name) }))}</div>
    <p class="b-lead">${C.city}, ${C.n}. 붉은 혜성이 하늘을 가르던 밤, ${jo(esc(S.name), '이가')} 태어났다.</p>
    <p class="b-omen${UI.rolled ? ' rolled' : ''}">${birthOmen(b)}</p>
    <div class="panel fam"><div class="k">가문</div><b>${fam.n}</b><p>${fam.d}</p></div>
    <div class="b-roll ${n === 0 ? 'zero' : n > 1 ? 'multi' : ''}${UI.rolled ? ' rolled' : ''}"><div class="k">선천 능력 판정</div><div class="b-head">${head}</div><small>${odds}</small></div>
    </div>
    <div class="col-r${UI.rolled ? ' rolled' : ''}">
    ${n === 0 ? `<div class="panel zero-card"><b>측정기가 조용하다.</b><p>측정기는 끝내 아무것도 잡지 못했다. 하지만 이야기는 여기서 끝나지 않는다. 능력은 열매로, 유물로, 계약으로, 수련으로도 얻을 수 있다. 끝까지 맨몸으로 간다면 그것도 전설이다.</p><ul class="perk"><li>모든 능력치 +2, 최대 체력 +20</li><li>성장 보너스: 능력치가 더 크게 오른다</li><li>근성: 전투마다 두 번까지 체력 1로 버틴다</li></ul></div>` : b.pw.map(id => powerCard(id, { open: 1 })).join('')}
    <div class="b-stats">${statGrid()}</div>
    <div class="b-btns">
      <button class="btn primary big" data-a="live">이 운명으로 산다${kbE()}</button>
      <button class="btn" data-a="reroll">다시 태어나기<kbd class="kb">R</kbd></button>
      ${S.op ? '<button class="btn op-pick" data-a="oppw">OP · 능력 직접 고르기</button>' : ''}
      <small class="rr-n">${S.rrN ? `${S.rrN + 1}번째 탄생 · ` : ''}다시 태어나기는 몇 번이든 할 수 있다</small>
    </div>
    </div>
  </div>`;
}
function statGrid() {
  return `<div class="stats">${['hp', ...STAT_K].map(k => `<div class="st"><span>${STAT_N[k]}</span><b>${Math.round(S.st[k])}${S.aw && k !== 'hp' ? `<small title="각성 보정">▲</small>` : ''}</b></div>`).join('')}</div>`;
}

function evHtml() {
  const sc = S.scr, E = EV[sc.id];
  return `<div class="ev">
    <div class="scene">${evScene(E, sc.id)}${whoOverlay(whoId(E))}</div>
    <div class="col-r">
    <div class="ev-body">
      <h2 class="ev-t">${E.t}</h2>
      <p class="ev-x">${fmt(E.x)}</p>
    </div>
    <div class="choices">${sc.vis.map((i, n) => choiceBtn(E.o[i], i, n)).join('')}</div>
    </div>
  </div>`;
}
function choiceBtn(o, i, n) {
  const info = Flow.choiceInfo(o);
  const opx = S.op && o.q && !cond(o.q); // 원래는 숨은 선택지
  return `<button class="choice${opx ? ' opx' : ''}" data-a="choose" data-i="${i}">${kb(n)}<span>${opx ? '<i class="op-b">OP</i>' : ''}${fmt(o.l)}</span>${o.d ? `<small class="cd">${fmt(o.d)}</small>` : ''}${info ? `<em class="${info.tag === '전투' ? 'fight' : ''}">${info.tag}${info.sub ? ` · ${info.sub}` : ''}</em>` : ''}</button>`;
}

function resHtml() {
  const sc = S.scr, E = sc.id ? EV[sc.id] : null;
  const title = sc.title || (E ? E.t : '');
  let scene = '';
  if (E) scene = evScene(E, sc.id) + whoOverlay(whoId(E));
  else if (sc.item) scene = World.scene({ bg: REALMS[S.realm].bg, item: ['ark', '#e2b84a'], seed: hseed('tr' + S.age) });
  else scene = realmScene(S.realm);
  return `<div class="res">
    <div class="scene short">${scene}</div>
    <div class="col-r">
    <div class="ev-body">
      <h2 class="ev-t">${title}</h2>
      ${sc.check ? `<div class="check ${sc.ok ? 'ok' : 'ng'}">${STAT_N[sc.check]} 판정 ${sc.ok ? '성공' : '실패'}</div>` : ''}
      ${sc.text ? `<p class="ev-x">${sc.text}</p>` : ''}
      ${chipsHtml(sc.chips)}
    </div>
    <div class="choices"><button class="btn primary big" data-a="resdone">계속${kbE()}</button></div>
    </div>
  </div>`;
}

// 능력 칸이 가득 찼을 때: 무엇을 내려놓을지 고른다
function pwswapHtml() {
  const sc = S.scr, P = POWERS[sc.id];
  const cur = S.pw.map((p, i) => {
    const O = POWERS[p.id];
    return `<button class="choice sw" data-a="pwswap" data-i="${i}" style="--rc:${RARITY[O.r].c}">${kb(i)}<span>${O.n} 내려놓기</span><em>${RARITY[O.r].n} · ${EL_N[O.e]} · 숙련 ★${p.mas || 1}. 쌓은 숙련 일부는 새 힘으로 옮겨 간다</em></button>`;
  }).join('');
  return `<div class="res swap">
    <div class="scene short">${realmScene(S.realm)}</div>
    <div class="col-r">
    <div class="ev-body"><h2 class="ev-t">새로운 힘</h2><p class="ev-x">${jo(P.n, '이가')} 몸 안으로 흘러든다. 하지만 한 몸에 담을 수 있는 능력은 둘뿐이다. 무엇을 내려놓을까.</p>
    ${powerCard(sc.id, { open: 1 })}
    </div>
    <div class="choices">${cur}<button class="choice" data-a="pwswap" data-i="-1">${kb(S.pw.length)}<span>받아들이지 않는다</span><em>힘은 능력치로 녹아들고, 가진 능력마다 숙련 경험 +5</em></button></div>
    </div>
  </div>`;
}

function chapterHtml() {
  const act = S.scr.act, R = REALMS[S.realm], E = COSMIC[S.entity];
  return `<div class="chap">
    <div class="scene tall">${realmScene(S.realm)}</div>
    <div class="col-r">
    <div class="chap-k">제${act}장 · ${S.age}살</div>
    <h1>${R.n}</h1>
    <div class="chap-u">${R.u}</div>
    <p>${R.d}</p>
    ${S.lead ? `<div class="why"><b>${act === 1 ? '계기' : '단서'}</b><p>${S.lead}</p></div>` : ''}
    ${act === 1 ? `<div class="omen lore"><b>혜성 조각</b> ${SHARD_LORE}</div>` : ''}
    ${act >= 2 ? `<div class="omen"><b>징조</b> ${E.omen}</div>` : ''}
    ${act === 4 ? `<div class="omen last"><b>마지막 세계</b> 혜성교의 성전이 이 세계 가장 깊은 곳에 숨어 있다. ${S.flags.frsaved ? `${jo(esc(S.fr ? S.fr.n : '소꿉친구'), '이가')} 당신 곁에서 주먹을 쥐었다.` : `${jo(esc(S.fr ? S.fr.n : '소꿉친구'), '이가')} 그곳에 있다.`}</div>` : ''}
    <div class="chap-goal"><span>목표</span><p>이 세계의 지배자 <b>${FOES[R.boss].n}</b>, 그리고 그 몸에 박힌 ${['첫 번째', '두 번째', '세 번째', '마지막'][clamp(act - 1, 0, 3)]} 혜성 조각</p></div>
    ${shardsHtml()}
    <button class="btn primary big" data-a="enter">들어간다${kbE()}</button>
    </div>
  </div>`;
}

function mapHtml() {
  const M = S.map, R = REALMS[S.realm];
  return `<div class="map">
    <div class="map-head"><div class="scene banner">${realmScene(S.realm)}<div class="map-title"><small>제${S.act}장 · ${R.u}</small><b>${R.n}</b></div></div><div class="map-goal"><span>목표</span>${FOES[R.boss].n}, 그리고 그 몸에 박힌 혜성 조각</div>${S.lead ? `<p class="map-lead">${S.lead}</p>` : ''}</div>
    <ol class="rows">${M.rows.map((row, r) => {
    const state = r < M.row ? 'done' : r === M.row ? 'now' : 'later';
    return `<li class="mrow ${state}"><span class="mr-n">${r === M.rows.length - 1 ? '끝' : r + 1}</span><div class="mr-nodes">${row.map((nd, i) => {
      const chosen = r < M.row && M.path[r] === i;
      const [ik, ic] = NODE_ICON[nd.t];
      const foe = nd.foe ? FOES[nd.foe] : null;
      if (state === 'now') return `<button class="node n-${nd.t}" data-a="node" data-i="${i}">${kb(i)}<div class="ni">${itemSvg(ik, ic)}</div><b>${NODE_N[nd.t]}</b><small>${foe && nd.t !== 'battle' ? foe.n : NODE_D[nd.t]}</small></button>`;
      return `<span class="pill n-${nd.t} ${chosen ? 'chosen' : ''}">${NODE_N[nd.t]}</span>`;
    }).join('')}</div></li>`;
  }).join('')}</ol>
  </div>`;
}

function rewardHtml() {
  const sc = S.scr, F = FOES[sc.foe];
  return `<div class="reward">
    <div class="rw-head"><div class="k">${sc.kind === 'boss' ? '지배자 격파' : sc.kind === 'elite' ? '강적 격파' : '승리'}</div><h2>${jo(F.n, '을를')} 쓰러뜨렸다</h2></div>
    ${chipsHtml(sc.auto)}
    <p class="rw-q">보상을 하나 고른다</p>
    <div class="rw-cards">${sc.opts.map((o, i) => `<button class="rw-card t-${o.tag}" data-a="reward" data-i="${i}">${kb(i)}<em>${o.tag}</em><b>${o.l}</b><small>${o.d}</small></button>`).join('')}</div>
  </div>`;
}

function shopHtml() {
  const sc = S.scr;
  return `<div class="shop">
    <div class="scene short">${bgScene('market', 'shop' + S.age, { item: ['gem', '#e2b84a'] })}</div>
    <div class="col-r">
    <div class="ev-body"><h2 class="ev-t">떠돌이 상인</h2><p class="ev-x">세계와 세계 사이를 떠도는 상인이 보따리를 풀었다. "능력자 손님, 오늘은 뭘 드릴까?"</p></div>
    <div class="shop-gold">가진 금화 <b>${S.gold}G</b></div>
    <ul class="shop-list">${sc.stock.map((s, i) => { const it = ITEMS[s.id]; return `<li class="${s.sold ? 'sold' : ''}"><div><b>${it.n}</b><small>${it.d}</small></div><button class="btn sm" data-a="buy" data-i="${i}" ${s.sold || S.gold < s.price ? 'disabled' : ''}>${s.sold ? '판매 완료' : s.price + 'G'}</button></li>`; }).join('')}
      <li><div><b>치료</b><small>체력을 전부 회복한다</small></div><button class="btn sm" data-a="shopheal" ${sc.healed || S.gold < sc.heal || S.cur >= S.st.hp ? 'disabled' : ''}>${sc.healed ? '완료' : sc.heal + 'G'}</button></li>
    </ul>
    <div class="choices"><button class="btn primary big" data-a="leave">떠난다${kbE()}</button></div>
    </div>
  </div>`;
}

function restHtml() {
  return `<div class="rest">
    <div class="scene short">${pic('b_camp', () => World.scene({ bg: REALMS[S.realm].bg, fx: 'fire', seed: hseed('rest' + S.age), tint: '#3a1a08' }))}</div>
    <div class="col-r">
    <div class="ev-body"><h2 class="ev-t">모닥불</h2><p class="ev-x">세계의 틈에서 안전한 곳을 찾았다. 불꽃이 탁탁 튄다. 무엇을 할까.</p></div>
    <div class="choices">${Flow.restOpts().map((o, i) => `<button class="choice" data-a="rest" data-i="${i}">${kb(i)}<span>${o.l}</span><em>${o.d}</em></button>`).join('')}</div>
    </div>
  </div>`;
}

/* 막간 쉼터: 누구와 시간을 보낼지 고른다 */
const HUB_LEAD = [
  '',
  '첫 번째 세계에서 돌아왔다. 다음 균열이 열리기까지 시간이 조금 있다. {city}의 거리는 여전히 시끄럽고, 하늘의 혜성은 조금 더 커졌다. 누구와 시간을 보낼까.',
  '하늘의 균열은 날마다 넓어진다. 그래도 사람들은 출근하고, 밥을 먹고, 웃는다. 관리국의 비밀을 알게 된 지금, 믿을 수 있는 사람이 필요하다. 누구를 만나러 갈까.',
  '{fr:이가} 사라졌다. 혜성은 이제 낮에도 보인다. 마지막 세계로 가기 전, 남은 시간이 얼마 없다. 누구와 이 시간을 보낼까.'
];
function hubHtml() {
  const sc = S.scr;
  const lead = HUB_LEAD[Math.min(S.hubN || 1, 3)];
  return `<div class="hub">
    <div class="scene short">${bgScene(S.hubN >= 3 ? 'rooftop' : 'street', 'hub' + S.age)}</div>
    <div class="col-r">
    <div class="ev-body"><h2 class="ev-t">막간 · ${S.age}살</h2><p class="ev-x">${fmt(lead)}</p>
      <div class="hub-left" aria-label="남은 시간">남은 시간 <b>${'●'.repeat(sc.left)}${'○'.repeat(Math.max(0, sc.n - sc.left))}</b></div></div>
    <div class="hub-list">${sc.opts.map((o, i) => hubCard(o, i)).join('')}</div>
    </div>
  </div>`;
}
function hubCard(o, i) {
  const E = EV[o.ev];
  if (!o.who) return `<button class="hub-c solo" data-a="hub" data-i="${i}">${kb(i)}<div class="hc-pic">${itemSvg('gourd', '#8bd17c')}</div><div class="hc-b"><em>혼자</em><b>혼자만의 시간</b><small>수련하거나 푹 쉰다</small></div></button>`;
  const id = o.who, r = S.rel[id], known = r && r.s;
  const x = npcOf(id);
  const tag = known ? bondWord(r.b) : '새 만남';
  const sub = x ? `${NPC_TR[x.tr].n} ${x.job} · ${POWERS[x.pw].n}` : (id === 'friend' ? '소꿉친구' : CAST[id].t);
  return `<button class="hub-c ${known ? '' : 'new'}" data-a="hub" data-i="${i}">${kb(i)}<div class="hc-pic">${pic(whoImg(id), () => World.face(whoSpec(id), id))}</div><div class="hc-b"><em>${tag}</em><b>${esc(whoName(id))}</b><small>${sub}</small><span class="hc-t">${E.t}</span></div></button>`;
}

function realmHtml() {
  return `<div class="realms">
    <div class="ev-body"><h2 class="ev-t">다음 조각을 찾아서</h2><p class="ev-x">${S.scr.opts.length > 3 ? '균열 너머로 남은 세계가 모두 보인다.' : '균열 너머로 세 개의 세계가 보인다.'} 어느 곳에나 혜성 조각을 삼킨 지배자가 있다. 남은 조각이 줄어들수록 혜성은 이 땅에 내려오기 어려워진다.</p>${shardsHtml()}</div>
    ${S.scr.opts.map(id => { const R = REALMS[id], L = (S.scr.leads || {})[id]; return `<button class="realm-card" data-a="realm" data-id="${id}">${kb(S.scr.opts.indexOf(id))}<div class="scene">${realmScene(id)}</div><div class="rc-b"><small>${R.u}</small><b>${R.n}</b><p>${R.d}</p>${L ? `<div class="lead${L.who ? ' lead-cast' : ''}">${L.who ? `<i class="lead-pic">${pic(whoImg(L.who), () => World.face(whoSpec(L.who), L.who))}</i>` : ''}<span>${L.t}</span></div>` : ''}<em>지배자 · ${FOES[R.boss].n}</em></div></button>`; }).join('')}
  </div>`;
}

function deadHtml() {
  const sc = S.scr, F = FOES[sc.foe];
  return `<div class="dead">
    <div class="scene short">${foeScene(sc.foe)}</div>
    <div class="col-r">
    <div class="ev-body"><h2 class="ev-t">쓰러졌다</h2><p class="ev-x">${jo(F.n, '의')} 일격에 의식이 멀어진다. 귓가에 누군가의 목소리가 들린다. "아직이야. 아직 끝나지 않았어."</p>
    <p class="ev-x small">다시 일어날 기회 <b>${S.retries}</b>번. 일어서면 체력을 모두 회복하고 같은 싸움을 다시 한다.</p></div>
    <div class="choices">
      ${S.retries > 0 ? `<button class="btn primary big" data-a="retry">다시 일어선다</button>` : ''}
      <button class="btn" data-a="giveup">${S.retries > 0 ? '받아들인다' : '이야기를 끝낸다'}</button>
    </div>
    </div>
  </div>`;
}

function endingHtml() {
  const e = S.scr.e, EN = ENDINGS[e];
  let d = fmt(EN.d);
  if (e === 'ruler') d += S.kar >= 15 ? ' 다행히 당신은 다정한 왕이었다. 별들은 조금 더 따뜻해졌다.' : S.kar <= -10 ? ' 당신은 자비를 잊었다. 별들은 숨을 죽인다.' : ' 당신이 어떤 왕이 될지는, 아직 아무도 모른다.';
  if (e === 'hero' && S.kar >= 20) d += ' 무엇보다 사람들은 당신이 한 번도 약한 사람을 외면하지 않았다는 것을 기억한다.';
  const sh = shardsOf();
  if (e !== 'fallen') {
    if (sh.b >= 3 && e !== 'ruler') d += ' 당신이 부순 혜성 조각들은 밤하늘에 흩어져 새 별자리가 되었다. 사람들은 그것을 당신의 이름으로 부른다.';
    if (sh.a >= 2 && (e === 'ruler' || e === 'god')) d += ' 당신 안에서 혜성 조각들이 고동친다. 처음부터 이렇게 될 운명이었는지도 모른다.';
    if (sh.i >= 3) d += ' 관리국은 모은 조각으로 세계 곳곳에 균열 감시망을 세웠다. 그것이 지킴이 될지 감시가 될지는 아직 아무도 모른다.';
  }
  const fam = FAMILIES.find(f => f.id === S.fam);
  return `<div class="end e-${e}">
    <div class="col-l">
    ${IMGS.has('e_' + e) ? `<div class="scene end-art">${pic('e_' + e)}<div class="end-k">결말</div><div class="end-hero">${heroPic(S.hero)}</div></div>` : `<div class="end-pic">${heroPic(S.hero)}<div class="end-k">결말</div></div>`}
    <h1>${EN.n}</h1><h3>${EN.t}</h3>${S.opUsed ? '<span class="op-b big">OP 모드로 본 결말</span>' : ''}
    </div>
    <div class="col-r">
    <p>${d}</p>
    <div class="end-sum">
      <div><span>나이</span><b>${S.age}살</b></div><div><span>능력</span><b>${S.pw.length}개</b></div>
      <div><span>쓰러뜨린 적</span><b>${S.kills}</b></div><div><span>동료</span><b>${S.allies.length}명</b></div>
      <div><span>선행</span><b>${S.kar}</b></div><div><span>명성</span><b>${S.fame}</b></div>
    </div>
    ${e !== 'fallen' ? epilogueHtml() : ''}
    ${S.jr && S.jr.length > 2 ? `<details class="jr-end"><summary>이 생의 이야기</summary>${journalHtml(16)}</details>` : ''}
    <div class="end-who">${esc(S.name)} · ${COUNTRIES[S.nat].n} · ${fam ? fam.n : ''}${S.born0 ? ' · 무능력으로 태어남' : ''}${S.aw ? ' · 각성자' : ''}</div>
    <div class="chips">${S.pw.map(p => `<span class="chip c-power" style="--rc:${RARITY[POWERS[p.id].r].c}">${POWERS[p.id].n}</span>`).join('') || '<span class="chip">능력 없음</span>'}</div>
    <div class="choices"><button class="btn primary big" data-a="newlife">새로운 생</button><button class="btn" data-a="totitle">타이틀로</button></div>
    </div>
  </div>`;
}

/* 그 뒤의 이야기: 인연을 맺은 사람들 */
const NPC_EPI = {
  kind: '{npc:은는} {npccity:으로} 돌아가 다시 {npcjob} 일을 한다. 다친 사람을 보면 그냥 지나치지 못하는 건 여전하다.',
  proud: '{npc:은는} 이제 누구에게도 콧대를 세우지 않는다. 딱 한 사람, 당신에게만 빼고. "다음엔 내가 이겨."',
  quiet: '{npc}에게서 가끔 사진 한 장이 온다. 글은 없다. 그래도 무슨 말인지 안다.',
  loud: '{npccity}에서 제일 시끄러운 {npcjob}의 무용담에는 언제나 당신 이름이 나온다. 조금씩 부풀려져서.',
  greedy: '{npc:은는} 혜성 사건으로 큰돈을 벌었다. 그 돈으로 제일 먼저 한 일은 당신에게 밥을 사는 것이었다. 계산서는 당신 앞으로 왔다.',
  brave: '{npc:은는} 지금도 세계 어딘가의 균열에 제일 먼저 뛰어든다. 가끔 같이 가자고 연락이 온다.',
  timid: '그렇게 겁이 많던 {npc:이가} 이제 아이들에게 능력 쓰는 법을 가르친다. "무서워도 돼. 나도 무서웠어."',
  nerd: '{npc:은는} 그날의 싸움을 논문으로 썼다. 제목이 너무 길어서 아무도 끝까지 읽지 못했다. 당신만 빼고.',
  joker: '{npc:은는} 장난을 멈추지 않았다. 덕분에 {npccity}의 아이들은 능력자를 무서워하지 않게 되었다.',
  cold: '영웅 놀이는 사양한다던 {npc:은는} 지금 {npccity}의 영웅이다. 그 말을 하면 얼굴을 찡그린다.',
  just: '{npc:은는} 관리국에 들어가 썩은 곳을 하나씩 도려내고 있다. 당신의 이름을 걸고.',
  lazy: '{npc:은는} 혜성이 사라진 다음 날부터 사흘 내리 잤다. 깨어나서 한 첫마디는 "고마워"였다.'
};
function epilogueHtml() {
  const rows = [];
  const ids = Object.keys(CAST).filter(id => id !== 'aster' && S.rel[id] && S.rel[id].s && CAST[id].epi);
  ids.sort((a, b) => (S.rel[b].dead ? 99 : S.rel[b].b) - (S.rel[a].dead ? 99 : S.rel[a].b));
  for (const id of ids.slice(0, 7)) {
    const r = S.rel[id], c = CAST[id];
    const t = r.dead ? (c.epi.dead || c.epi.lo) : (r.b >= 5 || S.allies.includes(id)) ? c.epi.hi : c.epi.lo;
    rows.push([id, t]);
  }
  const keep = S.cn;
  const npcs = (S.npcs || []).filter(x => S.rel[x.id] && (S.allies.includes(x.id) || S.rel[x.id].b >= 5)).sort((a, b) => S.rel[b.id].b - S.rel[a.id].b).slice(0, 3);
  const npcRows = npcs.map(x => { S.cn = x.id; return [x.id, fmt(NPC_EPI[x.tr])]; });
  S.cn = keep;
  if (!rows.length && !npcRows.length) return '';
  return `<div class="epi"><h4>그 뒤의 이야기</h4>${rows.map(([id, t]) => `<div class="epi-r"><div class="epi-pic">${pic(whoImg(id), () => World.face(whoSpec(id), id))}</div><p><b>${esc(whoName(id))}</b>${fmt(t)}</p></div>`).join('')}${npcRows.map(([id, t]) => `<div class="epi-r"><div class="epi-pic">${pic(whoImg(id), () => World.face(whoSpec(id), id))}</div><p><b>${esc(whoName(id))}</b>${t}</p></div>`).join('')}</div>`;
}

/* ── 덧창: 상태, 도감, 설정 ── */
function openSheet(kind) { UI.sheet = kind; if (kind === 'status') UI.sheetTab = 'st'; drawSheet(); }
function closeSheet() { UI.sheet = null; const s = $('#sheet'); s.hidden = true; s.innerHTML = ''; }
function drawSheet() {
  const s = $('#sheet');
  if (!UI.sheet) return closeSheet();
  let body = '', title = '';
  if (UI.sheet === 'status') { title = '상태'; body = statusHtml(); }
  if (UI.sheet === 'codex') { title = '도감'; body = codexHtml(); }
  if (UI.sheet === 'settings') { title = '설정'; body = settingsHtml(); }
  if (UI.sheet === 'items') { title = '물건'; body = BUI.itemsHtml(); }
  if (UI.sheet === 'allies') { title = '동료 지원'; body = BUI.alliesHtml(); }
  if (UI.sheet === 'op') { if (!S || !S.op) return closeSheet(); title = 'OP 모드'; body = opHtml(); }
  s.hidden = false;
  s.innerHTML = `<div class="sh-bg" data-a="close"></div><div class="sh-panel${UI.sheet === 'op' ? ' sh-op' : ''}" role="dialog" aria-label="${title}"><div class="sh-head"><b>${title}</b><button class="btn sm" data-a="close">닫기</button></div><div class="sh-body">${body}</div></div>`;
  if (UI.sheet === 'op') opFilter();
}
function statusHtml() {
  const relIds = Object.keys(S.rel || {}).filter(id => S.rel[id].s && (CAST[id] || npcOf(id)));
  const tabs = [['st', '능력치'], ['pw', `능력 ${S.pw.length}`], ['it', '소지품'], ['al', `동료 ${S.allies.length}`], ['rel', '인연'], ['jr', '이야기']];
  const fam = FAMILIES.find(f => f.id === S.fam);
  let body = '';
  if (UI.sheetTab === 'st') body = `<div class="me-head"><div class="me-pic">${heroPic(S.hero)}</div><div><b>${esc(S.name)}</b><small>${S.age}살 · ${COUNTRIES[S.nat].n} · ${fam ? fam.n : ''}</small>
      <div class="badges">${S.born0 ? '<span>무능력 출생</span>' : ''}${S.aw ? '<span class="aw">각성</span>' : '<span class="dim">미각성</span>'}${S.path ? `<span>${{ hero: '히어로 지망', hunter: '헌터', murim: '무림', lab: '연구소', temple: '신전', mage: '마법사', pirate: '해적', free: '자유인' }[S.path] || ''}</span>` : ''}</div></div></div>
      ${bar('hp', S.cur, S.st.hp)}${statGrid()}
      <div class="kv"><span>금화</span><b>${S.gold}G</b><span>선행</span><b>${S.kar}</b><span>명성</span><b>${S.fame}</b><span>다시 일어설 기회</span><b>${S.retries}</b></div>
      <div class="ent"><b>하늘 너머의 것</b><p>${S.flags.knowent || S.act >= 2 ? `${COSMIC[S.entity].n} · ${COSMIC[S.entity].t}. ${COSMIC[S.entity].d}` : '아직 이름을 모른다. 혜성이 올 때마다 꿈이 무거워진다.'}</p></div>`;
  if (UI.sheetTab === 'pw') body = S.pw.length ? combosHtml() + S.pw.map(p => powerCard(p.id, { open: 1 })).join('') : `<div class="panel zero-card"><b>능력 없음</b><p>인간의 기술: 급소 찌르기, 간파. ${S.aw ? '각성으로 한계 돌파를 쓸 수 있다.' : '각성하면 한계 돌파를 쓸 수 있다.'}</p></div>`;
  if (UI.sheetTab === 'it') { const ks = Object.keys(S.items).filter(k => S.items[k] > 0); body = ks.length ? `<ul class="list">${ks.map(k => `<li><b>${ITEMS[k].n} × ${S.items[k]}</b><small>${ITEMS[k].d}</small></li>`).join('')}</ul>` : '<p class="empty">가진 물건이 없다.</p>'; }
  const party = battleParty();
  if (UI.sheetTab === 'al') body = S.allies.length ? `${S.allies.length > party.length ? `<p class="hint">전투에서 지원하는 동료는 가까운 순서로 ${PARTY_MAX}명까지다.</p>` : ''}<ul class="list al">${S.allies.map(a => { const A = ALLIES[a]; return `<li class="${party.includes(a) ? '' : 'dim'}"><div class="al-pic">${pic(A.img, () => World.face(A.p, a))}</div><div><b>${A.n}${party.includes(a) ? '' : ' · 대기'}</b><small>${A.d}</small><em>지원 · ${A.as[0]} (${[/ad:/.test(A.as[1]) ? `위력 ${powWord(+A.as[1].match(/ad:([\d.]+)/)[1])}` : '', fxText(A.as[1].replace(/ad:([\d.]+)/, ''))].filter(Boolean).join(' · ')})</em></div></li>`; }).join('')}</ul>` : '<p class="empty">아직 동료가 없다. 세계를 여행하다 보면 만난다.</p>';
  if (UI.sheetTab === 'rel') {
    relIds.sort((a, b) => (S.rel[b].b - S.rel[a].b));
    body = relIds.length ? `<ul class="list al rel">${relIds.map(id => {
      const r = S.rel[id], x = npcOf(id);
      const sub = id === 'friend' ? '소꿉친구' : CAST[id] ? CAST[id].t : `${NPC_TR[x.tr].n} ${x.job} · ${COUNTRIES[x.nat].n} · ${POWERS[x.pw].n}`;
      const tags = [r.dead ? '떠난 사람' : bondWord(r.b), S.allies.includes(id) ? '동료' : '', x && x.cult ? '혜성교' : ''].filter(Boolean);
      const hearts = r.dead ? '' : `<span class="hearts" aria-hidden="true">${'♥'.repeat(clamp(Math.ceil(r.b / 2), 0, 5))}${'♡'.repeat(5 - clamp(Math.ceil(r.b / 2), 0, 5))}</span>`;
      return `<li class="${r.dead ? 'dead' : ''}"><div class="al-pic">${pic(whoImg(id), () => World.face(whoSpec(id), id))}</div><div><b>${esc(whoName(id))}</b><small>${sub}</small><em>${tags.join(' · ')} ${hearts}</em></div></li>`;
    }).join('')}</ul>` : '<p class="empty">아직 인연이 없다. 사람을 만나 보자.</p>';
  }
  if (UI.sheetTab === 'jr') body = `${shardsHtml()}${journalHtml()}`;
  return `<div class="tabs">${tabs.map(([k, n]) => `<button class="tab ${UI.sheetTab === k ? 'on' : ''}" data-a="stab" data-id="${k}">${n}</button>`).join('')}</div>${body}
    <div class="sh-foot n4"><button class="btn" data-a="codex">도감</button><button class="btn" data-a="settings">설정</button><button class="btn ${S.op ? 'op-btn' : UI.opArm ? 'warn' : ''}" data-a="opopen">${S.op ? 'OP 패널' : UI.opArm ? '한 번 더' : 'OP 모드'}</button><button class="btn" data-a="quit">타이틀로</button></div>
    ${!S.op && UI.opArm ? '<p class="hint op-arm">한 번 더 누르면 OP 모드가 켜진다. 능력·능력치·진행을 마음대로 바꿀 수 있고, 이 생은 OP 모드 기록으로 남는다.</p>' : ''}`;
}

/* ── OP 모드 패널 ── */
function opHtml() {
  const tab = UI.opTab || 'pw';
  const tabs = [['pw', `능력 ${S.pw.length}`], ['st', '능력치'], ['it', '물건'], ['al', `동료 ${S.allies.length}`], ['go', '진행'], ['rule', '규칙']];
  const body = { pw: opPwHtml, st: opStHtml, it: opItHtml, al: opAlHtml, go: opGoHtml, rule: opRuleHtml }[tab]();
  const inBattle = S.scr.k === 'battle';
  return `<div class="tabs op-tabs">${tabs.map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" data-a="optab" data-id="${k}">${n}</button>`).join('')}</div>
    ${inBattle && ['pw', 'st', 'al'].includes(tab) ? '<p class="hint op-warn">전투 중에 바꾼 능력·능력치·동료는 다음 전투부터 적용된다. 규칙은 바로 적용된다.</p>' : ''}
    ${body}
    <div class="sh-foot n2"><button class="btn" data-a="opoff">OP 모드 끄기</button><button class="btn primary" data-a="close">닫기</button></div>`;
}
function opPwHtml() {
  const el = UI.opEl || '', rr = +(UI.opR || 0);
  const own = new Set(S.pw.map(p => p.id)), full = S.pw.length >= maxPw();
  const sel = UI.opPw && POWERS[UI.opPw] ? UI.opPw : null;
  const list = Object.values(POWERS).filter(P => (!el || P.e === el) && (!rr || P.r === rr));
  const by = {}; for (const P of list) (by[P.w] = by[P.w] || []).push(P);
  const mine = S.pw.length ? S.pw.map(p => { const P = POWERS[p.id]; return `<button class="cx on${sel === p.id ? ' sel' : ''}" data-a="opsel" data-id="${p.id}" style="--rc:${RARITY[P.r].c}">${P.n} <small>${'★'.repeat(p.mas || 1)}</small></button>`; }).join('') : '<p class="hint">아직 가진 능력이 없다. 아래에서 골라 보자.</p>';
  let prev = '';
  if (sel) {
    const o = S.pw.find(p => p.id === sel);
    const btns = o ? `<button class="btn" data-a="opdel" data-id="${sel}">이 능력 버리기</button>${(o.mas || 1) < 5 ? `<button class="btn" data-a="opmas" data-id="${sel}">숙련 올리기</button>` : '<button class="btn" disabled>숙련 최대</button>'}`
      : `<button class="btn primary" data-a="opadd" data-id="${sel}" ${full ? 'disabled' : ''}>${full ? '능력 칸이 가득 찼다' : '이 능력 얻기'}</button>`;
    prev = `<div class="op-prev">${powerCard(sel, { open: 1 })}<div class="op-acts">${btns}<button class="btn" data-a="opsel" data-id="">닫기</button></div></div>`;
  }
  return `<div class="sd-k">가진 능력 <small>${S.pw.length}/${maxPw()}</small></div><div class="cx-grid op-mine">${mine}</div>
    ${prev}
    <div class="op-filter">
      <input id="opq" type="search" placeholder="능력 이름으로 찾기" value="${esc(UI.opQ || '')}" autocomplete="off" aria-label="능력 이름으로 찾기">
      <select id="opel" aria-label="원소"><option value="">모든 원소</option>${Object.entries(EL_N).map(([k, n]) => `<option value="${k}"${el === k ? ' selected' : ''}>${n}</option>`).join('')}</select>
      <select id="opr" aria-label="등급"><option value="">모든 등급</option>${RARITY.map((R, i) => R ? `<option value="${i}"${rr === i ? ' selected' : ''}>${R.n}</option>` : '').join('')}</select>
    </div>
    <div class="op-list">${Object.entries(by).map(([w, ps]) => `<h4 class="cx-h">${WORLDS[w]}</h4><div class="cx-grid">${ps.sort((a, b) => b.r - a.r || a.n.localeCompare(b.n)).map(P => `<button class="cx opw${own.has(P.id) ? ' on' : ''}${sel === P.id ? ' sel' : ''}" data-a="opsel" data-id="${P.id}" data-n="${esc(P.n)}" style="--rc:${RARITY[P.r].c}">${P.n}</button>`).join('')}</div>`).join('') || '<p class="empty">조건에 맞는 능력이 없다.</p>'}<p class="empty op-none" hidden>이름이 맞는 능력이 없다.</p></div>`;
}
function opStHtml() {
  const row = (k, n, v, steps) => `<li><div><b>${n}</b><small>${v}</small></div><div class="op-step">${steps.map(x => `<button class="btn sm" data-a="opst" data-id="${k}" data-v="${x}">${x > 0 ? '+' : '−'}${Math.abs(x)}</button>`).join('')}</div></li>`;
  return `<ul class="list op-st">
    ${row('hp', STAT_N.hp, `지금 ${S.cur} / 최대 ${S.st.hp}`, [-50, 50, 500])}
    ${STAT_K.map(k => row(k, STAT_N[k], Math.round(S.st[k]), [-10, 10, 100])).join('')}
    ${row('gold', '금화', `${S.gold}G`, [-100, 1000, 10000])}
    ${row('kar', '선행', S.kar, [-10, 10])}
    ${row('fame', '명성', S.fame, [-10, 10])}
    ${row('retries', '다시 일어설 기회', S.retries, [-1, 1, 5])}
  </ul>
  <div class="op-row"><button class="btn" data-a="opheal">체력 가득 회복</button>${S.aw ? '<button class="btn" disabled>이미 각성했다</button>' : '<button class="btn" data-a="opaw">지금 각성하기</button>'}</div>
  <p class="hint">선행과 명성은 사람들의 반응과 결말에 영향을 준다.</p>`;
}
function opItHtml() {
  return `<ul class="list">${Object.entries(ITEMS).map(([k, I]) => `<li><div><b>${I.n}${S.items[k] ? ` <span class="op-n">× ${S.items[k]}</span>` : ''}</b><small>${I.d}</small></div><div class="op-step"><button class="btn sm" data-a="opit" data-id="${k}" data-v="-1" ${S.items[k] ? '' : 'disabled'}>−1</button><button class="btn sm" data-a="opit" data-id="${k}" data-v="1">+1</button></div></li>`).join('')}</ul>`;
}
function opAlHtml() {
  return `<p class="hint">전투에서 지원하는 동료는 가까운 순서로 ${PARTY_MAX}명까지다.</p><ul class="list al">${Object.entries(ALLIES).map(([id, A]) => { const inP = S.allies.includes(id); return `<li class="${inP ? 'op-in' : ''}"><div class="al-pic">${pic(A.img, () => World.face(A.p, id))}</div><div><b>${A.n}</b><small>${A.d}</small></div><button class="btn sm ${inP ? 'tog on' : ''}" data-a="opal" data-id="${id}">${inP ? '보내기' : '합류'}</button></li>`; }).join('')}</ul>`;
}
function opGoHtml() {
  const J = Flow.opJumps(), ks = Object.keys(J);
  const where = S.act ? `제${S.act}장 · ${REALMS[S.realm].n}` : `${S.age}살 · ${S.age < 13 ? '유년기' : '청소년기'}`;
  return `<div class="op-go"><div class="kv"><span>지금</span><b>${where}</b></div>
    ${ks.map(k => `<button class="btn big${k === 'final' ? ' primary' : ''}" data-a="opjump" data-id="${k}">${J[k]}</button>`).join('')}
    ${ks.length ? '<p class="hint">건너뛴 사건과 싸움은 일어나지 않은 것으로 친다. 혜성 조각도 그만큼 덜 모인다.</p>' : `<p class="empty">${S.scr.k === 'battle' ? '전투 중에는 건너뛸 수 없다. 전투 화면의 OP 승리 버튼을 쓰자.' : '지금 화면에서는 건너뛸 수 없다.'}</p>`}</div>
    <p class="hint">규칙 탭에서 '모든 세계'를 켜면 다음 세계를 고를 때 남은 세계가 전부 나온다. '모든 선택지'를 켜면 결말을 가르는 선택도 마음대로 고를 수 있다.</p>`;
}
function opRuleHtml() {
  const t = (k, n, d) => `<li><div><b>${n}</b><small>${d}</small></div><button class="btn sm tog ${S.opf[k] ? 'on' : ''}" data-a="opflag" data-id="${k}" aria-pressed="${!!S.opf[k]}">${S.opf[k] ? '켜짐' : '꺼짐'}</button></li>`;
  return `<ul class="list set">${t('god', '무적', '전투에서 피해도 나쁜 상태도 받지 않는다')}${t('ohko', '일격', '공격 한 번에 적을 쓰러뜨린다')}${t('en', '무한 에너지', '에너지와 리미트가 늘 가득하다')}${t('pass', '판정 성공', '사건의 판정과 운이 늘 성공한다')}${t('all', '모든 선택지', '조건이 맞지 않아 숨어 있던 선택지도 고를 수 있다')}${t('realm', '모든 세계', '다음 세계를 고를 때 남은 세계가 전부 나온다')}</ul>
    <p class="hint">전투 화면의 'OP 승리' 버튼으로 언제든 바로 이길 수 있다.</p>`;
}
// 이름 찾기: 목록을 다시 그리지 않고 숨기기만 한다(입력 중 초점 유지)
function opFilter() {
  const root = $('#sheet .op-list'); if (!root) return;
  const q = (UI.opQ || '').trim().toLowerCase();
  let any = 0;
  for (const g of root.querySelectorAll('.cx-grid')) {
    let n = 0;
    for (const b of g.querySelectorAll('.opw')) { const ok = !q || b.dataset.n.toLowerCase().includes(q); b.hidden = !ok; if (ok) n++; }
    g.hidden = !n; if (g.previousElementSibling) g.previousElementSibling.hidden = !n;
    any += n;
  }
  const none = root.querySelector('.op-none'); if (none) none.hidden = !!any || !q;
}
// OP로 바꾼 뒤 화면 맞추기: 탄생 화면은 능력 목록을 다시 쓰고, 전투 중에는 전투를 다시 시작하지 않는다
function opSync() {
  if (S.scr.k === 'birth') { S.scr.b.pw = S.pw.map(p => p.id); S.born0 = !S.pw.length; }
  S.cur = clamp(S.cur, 1, S.st.hp);
  save();
  if (S.scr.k === 'battle') hud(); else render();
  drawSheet();
}
function opStat(k, v) {
  if (k === 'hp') { S.st.hp = Math.max(50, S.st.hp + v); if (v > 0) S.cur += v; }
  else if (STAT_K.includes(k)) S.st[k] = Math.max(1, S.st[k] + v);
  else if (k === 'gold') S.gold = Math.max(0, S.gold + v);
  else if (k === 'kar') S.kar += v;
  else if (k === 'fame') S.fame = Math.max(0, S.fame + v);
  else if (k === 'retries') S.retries = clamp(S.retries + v, 0, 99);
}
function codexHtml() {
  const tab = UI.codexTab || 'pw';
  const foeIds = Object.keys(FOES).filter(id => !FOES[id].npc);
  const castIds = Object.keys(CAST);
  const tabs = [['pw', `능력 ${Object.keys(META.pw).length}/${Object.keys(POWERS).length}`], ['foe', `적 ${foeIds.filter(id => META.foes[id]).length}/${foeIds.length}`], ['cast', `인물 ${castIds.filter(id => (META.cast || {})[id]).length}/${castIds.length}`], ['end', `결말 ${Object.keys(META.ends).length}/${Object.keys(ENDINGS).length}`]];
  let body = '';
  if (tab === 'pw') {
    const by = {};
    for (const P of Object.values(POWERS)) (by[P.w] = by[P.w] || []).push(P);
    body = Object.entries(by).map(([w, list]) => `<h4 class="cx-h">${WORLDS[w]}</h4><div class="cx-grid">${list.sort((a, b) => a.r - b.r).map(P => META.pw[P.id] ? `<button class="cx on" style="--rc:${RARITY[P.r].c}" data-a="cxpw" data-id="${P.id}">${P.n}</button>` : `<span class="cx" style="--rc:${RARITY[P.r].c}">？？？</span>`).join('')}</div>`).join('');
    if (UI.cxPw) body = powerCard(UI.cxPw, { open: 1 }) + body;
  }
  if (tab === 'foe') {
    const order = ['ev', 'mob', 'elite', 'boss', 'herald', 'cosmic'], kn = { ev: '사건', mob: '졸개', elite: '강적', boss: '지배자', herald: '전령', cosmic: '우주적 존재' };
    body = order.map(k => `<h4 class="cx-h">${kn[k]}</h4><div class="cx-grid">${Object.entries(FOES).filter(([, f]) => f.k === k && !f.npc).map(([id, f]) => META.foes[id] ? `<span class="cx on">${f.n}</span>` : '<span class="cx">？？？</span>').join('')}</div>`).join('');
  }
  if (tab === 'cast') {
    const seen = META.cast || {};
    body = `<ul class="list al">${castIds.map(id => { const c = CAST[id]; return seen[id] ? `<li><div class="al-pic">${pic(id === 'friend' ? (S && S.fr ? whoImg('friend') : 'n_friend_f') : c.img, () => World.face(c.p, id))}</div><div><b>${id === 'friend' ? '소꿉친구' : c.n}</b><em>${c.t}</em><small>${c.d}</small></div></li>` : `<li class="dim"><div class="al-pic"></div><div><b>？？？</b><small>아직 만나지 못했다</small></div></li>`; }).join('')}</ul>`;
  }
  if (tab === 'end') body = `<ul class="list">${Object.entries(ENDINGS).map(([k, E]) => META.ends[k] ? `<li><b>${E.n}</b><small>${E.t}</small></li>` : `<li class="dim"><b>？？？</b><small>${k === 'human' ? '힌트: 끝까지 맨몸으로' : k === 'slayer' ? '힌트: 빈손에서 시작해 모든 길로' : k === 'god' ? '힌트: 많은 능력, 혹은 신화의 힘' : '아직 보지 못한 결말'}</small></li>`).join('')}</ul>`;
  return `<div class="tabs">${tabs.map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" data-a="cxtab" data-id="${k}">${n}</button>`).join('')}</div>${body}`;
}
function settingsHtml() {
  const t = (k, n, d) => `<li><div><b>${n}</b><small>${d}</small></div><button class="btn sm tog ${META.set[k] ? 'on' : ''}" data-a="set" data-id="${k}" aria-pressed="${!!META.set[k]}">${META.set[k] ? '켜짐' : '꺼짐'}</button></li>`;
  const D = META.set.diff ?? 1;
  const diff = `<li class="diff"><div><b>난이도</b><small>${['적이 약하다. 이야기를 편하게 즐기고 싶을 때', '처음 하는 사람에게 알맞다', '적이 훨씬 강하다. 판단 하나하나가 생사를 가른다'][D]}</small></div><div class="seg" role="group" aria-label="난이도">${['쉬움', '보통', '어려움'].map((n, i) => `<button class="btn sm ${D === i ? 'on' : ''}" data-a="diff" data-id="${i}" aria-pressed="${D === i}">${n}</button>`).join('')}</div></li>`;
  return `<ul class="list set">${diff}${t('snd', '효과음', '전투와 선택의 짧은 소리')}${t('vib', '진동', '맞았을 때 휴대폰 진동')}${t('autoAs', '동료 자동 지원', '전투에서 알맞은 때에 동료가 알아서 돕는다. 끄면 동료 단추로 직접 부른다')}${t('fast', '빠른 연출', '전투 연출 속도 두 배')}${t('motion', '화면 움직임', '장면 전환·그림 움직임 효과')}</ul>
    <div class="danger"><b>기록 초기화</b><small>도감, 결말, 저장된 생을 모두 지운다.</small><button class="btn sm ${UI.resetArm ? 'warn' : ''}" data-a="reset">${UI.resetArm ? '한 번 더 누르면 지운다' : '초기화'}</button></div>`;
}

/* ── 입력 ── */
function act(a, d) {
  Snd.unlock();
  switch (a) {
    case 'new': UI.scr = 'create'; if (!UI.create.name || UI.create.name === UI.create.auto) UI.create.name = UI.create.auto = randomName(); Snd.play('ui'); render(); return;
    case 'cont': { const s = loadSave(); if (s) { S = s; registerRun(); UI.scr = 'game'; Snd.play('ui'); render(); } return; }
    case 'totitle': UI.scr = 'title'; if (S && S.phase === 'over') { S = null; clearSave(); } render(); return;
    case 'codex': UI.codexTab = 'pw'; UI.cxPw = null; openSheet('codex'); return;
    case 'settings': UI.resetArm = 0; openSheet('settings'); return;
    case 'sheet': if (BUI.busy()) return; openSheet('status'); Snd.play('ui'); return;
    case 'close': closeSheet(); return;
    case 'stab': UI.sheetTab = d.id; drawSheet(); return;
    case 'cxtab': UI.codexTab = d.id; UI.cxPw = null; drawSheet(); return;
    case 'cxpw': UI.cxPw = d.id; drawSheet(); $('#sheet .sh-body').scrollTop = 0; return;
    case 'set': META.set[d.id] = META.set[d.id] ? 0 : 1; save(); drawSheet(); if (d.id === 'snd' && META.set.snd) Snd.play('ui'); if (d.id === 'motion') document.body.classList.toggle('nomo', !META.set.motion); return;
    case 'sidepw': openSheet('status'); UI.sheetTab = 'pw'; drawSheet(); Snd.play('ui'); return;
    case 'diff': META.set.diff = clamp(+d.id, 0, 2); save(); drawSheet(); Snd.play('ui'); return;
    case 'reset':
      if (!UI.resetArm) { UI.resetArm = 1; drawSheet(); return; }
      try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(META_KEY); } catch (e) { }
      META = { pw: {}, foes: {}, ends: {}, cast: {}, runs: 0, best: 0, set: META.set }; S = null; UI.scr = 'title'; UI.resetArm = 0; save(); closeSheet(); render(); return;
    case 'quit': save(); closeSheet(); UI.scr = 'title'; render(); return;
    case 'hero': UI.create.hero = d.id; keepName(); autoName(); render(); return;
    case 'nat': UI.create.nat = d.id; keepName(); autoName(); render(); return;
    case 'rname': UI.create.name = UI.create.auto = randomName(); { const i = $('#nm'); if (i) i.value = UI.create.name; } return;
    case 'born': {
      keepName();
      const nm = (UI.create.name || '').trim() || randomName();
      newRun({ name: nm.slice(0, 10), hero: UI.create.hero, g: heroOf(UI.create.hero).g, nat: UI.create.nat, op: UI.create.op });
      const b = rollBirth(); applyBirth(b);
      S.scr = { k: 'birth', b }; UI.scr = 'game';
      Snd.play(b.pw.length ? 'power' : 'ui'); save(); render(); return;
    }
    case 'optog': keepName(); UI.create.op = !UI.create.op; Snd.play('ui'); render(); return;
    case 'opopen':
      if (!S) return;
      if (!S.op) {
        if (!UI.opArm) { UI.opArm = 1; drawSheet(); return; }
        S.op = 1; S.opUsed = 1; S.opf = Object.assign({}, OP_FLAGS, S.opf || {}); UI.opArm = 0; save();
        if (S.scr.k === 'battle') hud(); else render();
      }
      UI.opTab = UI.opTab || 'pw'; openSheet('op'); Snd.play('ui'); return;
    case 'oppw': if (!S || !S.op) return; UI.opTab = 'pw'; openSheet('op'); Snd.play('ui'); return;
    case 'opoff': S.op = 0; save(); closeSheet(); if (S.scr.k === 'battle') hud(); else render(); return;
    case 'optab': UI.opTab = d.id; drawSheet(); { const b = $('#sheet .sh-body'); if (b) b.scrollTop = 0; } return;
    case 'opsel': UI.opPw = d.id || null; drawSheet(); { const b = $('#sheet .sh-body'); if (b && d.id) b.scrollTop = 0; } return;
    case 'opadd': if (!S.op || hasPw(d.id) || S.pw.length >= maxPw()) return; { const src = POWERS[d.id].src, r = addPower(d.id, S.phase === 'birth' ? (src.includes('inn') ? 'inn' : src.includes('blood') ? 'blood' : src[0]) : src[0]); if (r && r.got) toast([{ t: `${r.got.n} 획득`, c: 'power' }]); Snd.play('power'); } opSync(); return;
    case 'opdel': if (!S.op) return; S.pw = S.pw.filter(p => p.id !== d.id); UI.tab = 0; Snd.play('ui'); opSync(); return;
    case 'opmas': if (!S.op) return; { const o = S.pw.find(p => p.id === d.id); if (o) o.mas = Math.min(5, (o.mas || 1) + 1); } Snd.play('buff'); opSync(); return;
    case 'opst': if (!S.op) return; opStat(d.id, +d.v); Snd.play('ui'); opSync(); return;
    case 'opheal': if (!S.op) return; S.cur = S.st.hp; Snd.play('heal'); opSync(); return;
    case 'opaw': if (!S.op) return; applyFx('aw', { quiet: 1 }); Snd.play('power'); opSync(); return;
    case 'opit': if (!S.op || !ITEMS[d.id]) return; S.items[d.id] = Math.max(0, (S.items[d.id] || 0) + +d.v); if (!S.items[d.id]) delete S.items[d.id]; Snd.play('coin'); opSync(); return;
    case 'opal': if (!S.op || !ALLIES[d.id]) return; if (S.allies.includes(d.id)) S.allies = S.allies.filter(a => a !== d.id); else S.allies.push(d.id); Snd.play('ui'); opSync(); return;
    case 'opflag': if (!S.op) return; S.opf[d.id] = S.opf[d.id] ? 0 : 1; Flow.opRefresh(); Snd.play('ui'); opSync(); return;
    case 'opjump': if (!S.op) return; if (Flow.opJump(d.id)) { closeSheet(); Snd.play('ui'); go(); } return;
    case 'reroll': { if (!S || S.scr.k !== 'birth') return; S.rrN = (S.rrN || 0) + 1; const b = rollBirth(); applyBirth(b); S.scr = { k: 'birth', b }; UI.rolled = 1; Snd.play(b.pw.length ? 'power' : 'ui'); } save(); render(); return;
    case 'live': Snd.play('ui'); Flow.start(); go(); return;
    case 'choose': Snd.play('ui'); Flow.choose(+d.i); go(true); return;
    case 'resdone': Snd.play('ui'); Flow.resDone(); go(); return;
    case 'enter': Snd.play('ui'); Flow.enterChapter(); go(); return;
    case 'node': Snd.play('ui'); Flow.pickNode(+d.i); go(true); return;
    case 'reward': Flow.pickReward(+d.i); go(true); return;
    case 'buy': { const c = Flow.buy(+d.i); if (c) { Snd.play('coin'); toast(c); } go(); return; }
    case 'shopheal': { const c = Flow.shopHeal(); if (c) { Snd.play('heal'); toast(c); } go(); return; }
    case 'leave': Snd.play('ui'); Flow.nodeDone(); go(); return;
    case 'rest': Flow.rest(+d.i); Snd.play('heal'); go(true); return;
    case 'pwswap': Flow.pwSwap(+d.i); Snd.play('power'); go(true); return;
    case 'realm': Snd.play('ui'); Flow.pickRealm(d.id); go(); return;
    case 'hub': Snd.play('ui'); Flow.pickHub(+d.i); go(); return;
    case 'retry': Flow.retry(); go(); return;
    case 'giveup': Flow.giveUp(); go(); return;
    case 'newlife': S = null; clearSave(); UI.scr = 'create'; UI.create.name = UI.create.auto = randomName(); render(); return;
    default: BUI.input(a, d);
  }
}
function keepName() { const i = $('#nm'); if (i) UI.create.name = i.value; }
function autoName() { if (!UI.create.name.trim() || UI.create.name === UI.create.auto) UI.create.name = UI.create.auto = randomName(); }
function go(fx) {
  if (S && S.scr.k === 'ending') clearSave(); else save();
  try { localStorage.setItem(META_KEY, JSON.stringify(META)); } catch (e) { }
  if (fx && S && S.scr.k === 'res' && S.scr.chips && S.scr.chips.some(c => c.c === 'power')) { Snd.play('power'); vib([40, 30, 80]); }
  render();
}
function toast(chips) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = chips.map(c => `<span class="chip c-${c.c}">${esc(c.t)}</span>`).join('');
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1600);
}

document.addEventListener('input', e => { if (e.target.id === 'opq') { UI.opQ = e.target.value; opFilter(); } });
document.addEventListener('change', e => {
  if (e.target.id === 'opel') { UI.opEl = e.target.value; drawSheet(); }
  if (e.target.id === 'opr') { UI.opR = e.target.value; drawSheet(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  act(b.dataset.a, b.dataset);
});
/* ── 키보드 (PC) ── 숫자 1~9 선택 · Enter/Space 계속 · Esc 메뉴/닫기 · 전투 D 방어 I 물건 A 동료 F 도망 Q/E 능력 탭 */
document.addEventListener('keydown', e => {
  const t = e.target;
  if (t && t.tagName === 'SELECT') return;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) { if (e.key === 'Enter' && t.id === 'nm') { e.preventDefault(); act('born', {}); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const fx = $('#fx');
  if (fx && !fx.hidden) return; // 연출 중
  if (e.key === 'Escape') {
    if (UI.sheet) { closeSheet(); e.preventDefault(); }
    else if (UI.scr === 'game' && S && S.phase !== 'birth' && !BUI.busy()) { act('sheet', {}); e.preventDefault(); }
    return;
  }
  const root = UI.sheet ? $('#sheet') : $('#view');
  if (!root) return;
  const d = e.code.match(/^(?:Digit|Numpad)([1-9])$/);
  if (d) {
    const els = [...root.querySelectorAll('.choice, .node, .rw-card, .realm-card, .hub-c, .sk, [data-a="useitem"], [data-a="assist"]')].filter(b => !b.disabled && b.offsetParent);
    const b = els[+d[1] - 1]; if (b) { e.preventDefault(); b.click(); }
    return;
  }
  if (e.key === 'Enter' || e.key === ' ') {
    if (document.activeElement && document.activeElement !== document.body && document.activeElement.matches('button, a, summary')) return; // 초점이 있는 버튼은 기본 동작에 맡긴다
    const b = root.querySelector('.btn.primary:not(:disabled)');
    if (b) { e.preventDefault(); b.click(); }
    return;
  }
  if (!UI.sheet && UI.scr === 'game' && S && S.scr.k === 'battle') {
    const a = { KeyD: 'def', KeyI: 'items', KeyA: 'allies', KeyF: 'flee', KeyW: 'opwin' }[e.code];
    if (a) { const b = root.querySelector(`[data-a="${a}"]:not(:disabled)`); if (b) { e.preventDefault(); b.click(); } return; }
    if ((e.code === 'KeyQ' || e.code === 'KeyE') && S.pw.length > 2) { e.preventDefault(); act('ptab', { i: (UI.tab + (e.code === 'KeyQ' ? S.pw.length - 1 : 1)) % S.pw.length }); }
  }
  if (e.code === 'KeyR' && !UI.sheet && UI.scr === 'game' && S && S.scr.k === 'birth') { e.preventDefault(); act('reroll', {}); return; }
  if (e.code === 'KeyM' && !UI.sheet && UI.scr === 'game' && S && S.phase !== 'birth' && !BUI.busy()) act('sheet', {});
});
