/* 각성 연대기 — 화면 그리기와 입력 */
'use strict';

const IMGS = new Set(typeof IMG_KEYS !== 'undefined' ? IMG_KEYS : ['h_m1', 'h_m2', 'h_m3', 'h_m4', 'h_f1', 'h_f2', 'h_f3']);
const $ = s => document.querySelector(s);
const UI = { scr: 'title', create: { hero: 'm1', nat: 'kr', name: '', auto: '' }, tab: 0, sheet: null, sheetTab: 'st', resetArm: 0 };
const sleep = ms => new Promise(r => setTimeout(r, ms * (META.set.fast ? .5 : 1) * (window.__spd ?? 1)));
const RM = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

const hseed = s => Art.hash(String(s)) % 100000;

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
const BG_ALIAS = { office: 'city', cafe: 'street', park: 'forest', lab: 'labin', church: 'vatican', ruins: 'city', dojo: 'bamboo', market: 'street', temple: 'shrine', library: 'classroom' };
function bgImg(bg) {
  if (!bg) return null;
  if (COUNTRIES[bg] && IMGS.has(COUNTRIES[bg].img)) return COUNTRIES[bg].img; // 고향 풍경
  if (IMGS.has('b_' + bg)) return 'b_' + bg;
  const k = BG_IMG[bg] || BG_IMG[BG_ALIAS[bg]];
  return k && IMGS.has(k) ? k : null;
}
function rawBg(sc) {
  const b = (sc && sc.bg) || 'plain';
  if (b === '@nat') return COUNTRIES[S.nat].bg;
  if (b === '@realm') return REALMS[S.realm].bg;
  return b;
}
function sceneFor(sc, seedKey) {
  const raw = rawBg(sc);
  if (raw === '@realm' || (sc && sc.bg === '@realm')) { const R = REALMS[S.realm]; if (IMGS.has(R.img)) return pic(R.img); }
  const k = bgImg(raw);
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
function bgScene(bg, seed, extra = {}) { const k = bgImg(bg); return k ? pic(k) : World.scene(Object.assign({ bg: World.BG[bg] ? bg : (BG_ALIAS[bg] || 'plain'), seed: hseed(seed) }, extra)); }
function foeScene(id, bgKey) {
  const F = FOES[id];
  const bgk = F.k === 'cosmic' ? 'void' : F.k === 'herald' ? 'title' : (bgKey || REALMS[S.realm].bg);
  return pic(F.img === 'n_friend' ? whoImg('friend') : F.img, () => World.scene({ bg: bgk, fig: F.a, seed: hseed(id), tone: F.k === 'cosmic' ? .2 : .12 }));
}
const NODE_ICON = { battle: ['sword', '#c8ccd4'], elite: ['helmet', '#e5322d'], event: ['scroll', '#e2c98a'], meet: ['mask', '#7fd4ff'], shop: ['ring', '#e2b84a'], rest: ['gourd', '#8bd17c'], treasure: ['ark', '#e2b84a'], boss: ['crown', '#e5322d'] };

/* ── 작은 부품 ── */
function bar(cls, v, max, label) {
  const p = max ? clamp(v / max * 100, 0, 100) : 0;
  return `<div class="bar ${cls}"><i style="width:${p.toFixed(1)}%"></i><span>${label ?? `${Math.max(0, Math.round(v))}/${Math.round(max)}`}</span></div>`;
}
function chipsHtml(chips) {
  if (!chips || !chips.length) return '';
  return `<div class="chips">${chips.filter(c => c.c !== 'power').map(c => `<span class="chip c-${c.c}">${esc(c.t)}</span>`).join('')}</div>` +
    chips.filter(c => c.c === 'power').map(c => `<div class="got">새 능력</div>` + powerCard(c.id, { open: 1 })).join('');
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
    <div class="pc-src">얻는 길 ${P.src.map(s => ROUTES[s]).join(', ')} · ${WORLDS[P.w]}${own && own.how ? ` · 내 경로: ${ROUTES[own.how] || own.how}` : ''}</div>
  </div>`;
}

/* ── 상단 표시줄 ── */
function hud() {
  const h = $('#hud');
  if (UI.scr !== 'game' || !S || S.phase === 'birth' || S.scr.k === 'ending') { h.hidden = true; h.innerHTML = ''; return; }
  h.hidden = false;
  const where = S.scr.k === 'hub' || (S.hub && S.scr.back === 'hub') ? '막간' : S.act ? `제${S.act}장 · ${REALMS[S.realm].n}` : S.age < 13 ? '유년기' : '청소년기';
  h.innerHTML = `<button class="hud-av" data-a="sheet" aria-label="상태 보기">${heroPic(S.hero)}${S.aw ? '<i class="aw-dot"></i>' : ''}</button>
    <div class="hud-mid"><div class="hud-l1"><b>${esc(S.name)}</b><span>${S.age}살 · ${where}</span></div>${bar('hp', S.cur, S.st.hp)}</div>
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
  v.className = 'view v-' + (UI.scr === 'game' ? S.scr.k : UI.scr);
  v.innerHTML = html;
  v.scrollTop = 0;
  if (UI.scr === 'game' && S.scr.k === 'battle') BUI.start();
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
    <h2 class="sec-t"><span>1</span>주인공</h2>
    <div class="heroes">${HEROES.map(h => `<button class="hero ${c.hero === h.id ? 'on' : ''}" data-a="hero" data-id="${h.id}" aria-pressed="${c.hero === h.id}"><div class="hpic">${heroPic(h.id)}</div><span>${h.t}</span></button>`).join('')}</div>
    <h2 class="sec-t"><span>2</span>태어날 나라</h2>
    <div class="nats">${Object.entries(COUNTRIES).map(([k, n]) => `<button class="nat ${c.nat === k ? 'on' : ''}" data-a="nat" data-id="${k}" aria-pressed="${c.nat === k}"><b>${n.n}</b><small>${n.city} · ${REALMS[n.home].u}</small></button>`).join('')}</div>
    <div class="nat-d panel"><div class="scene banner nat-pic">${pic(C.img, () => World.scene({ bg: C.bg, seed: hseed('nat' + c.nat) }))}</div><b>${C.n} · ${C.city}</b><p>${C.d}</p><small>첫 번째 모험: ${REALMS[C.home].n} (${REALMS[C.home].u})</small></div>
    <h2 class="sec-t"><span>3</span>이름</h2>
    <div class="namebox"><input id="nm" maxlength="10" value="${esc(c.name)}" placeholder="이름" autocomplete="off" aria-label="이름"><button class="btn" data-a="rname">무작위</button></div>
    <div class="create-go"><button class="btn" data-a="totitle">뒤로</button><button class="btn primary big" data-a="born">태어나기</button></div>
  </div>`;
}
function randomName() {
  const c = UI.create, C = COUNTRIES[c.nat], g = heroOf(c.hero).g;
  const first = pick(g === 'f' ? C.f : C.m), sur = pick(C.s);
  return (sur + first).trim();
}

function birthHtml() {
  const b = S.scr.b, fam = FAMILIES.find(f => f.id === b.fam), C = COUNTRIES[S.nat];
  const n = b.pw.length;
  const head = n === 0 ? '무능력' : n === 1 ? '능력자' : `다중 능력자 · ${n}개`;
  const odds = n === 0 ? '흔치 않은 운명' : n === 1 ? '흔한 축복' : n === 2 ? '드문 재능' : n === 3 ? '아주 드문 재능' : '전설적인 탄생';
  return `<div class="birth">
    <div class="scene">${pic('b_comet', () => World.scene({ bg: 'comet', seed: hseed(S.name) }))}</div>
    <p class="b-lead">${C.city}, ${C.n}. 붉은 혜성이 하늘을 가르던 밤, ${jo(esc(S.name), '이가')} 태어났다.</p>
    <div class="panel fam"><div class="k">가문</div><b>${fam.n}</b><p>${fam.d}</p></div>
    <div class="b-roll ${n === 0 ? 'zero' : n > 1 ? 'multi' : ''}"><div class="k">선천 능력 판정</div><div class="b-head">${head}</div><small>${odds}</small></div>
    ${n === 0 ? `<div class="panel zero-card"><b>측정기가 조용하다.</b><p>측정기는 끝내 아무것도 잡지 못했다. 하지만 이야기는 여기서 끝나지 않는다. 능력은 열매로, 유물로, 계약으로, 수련으로도 얻을 수 있다. 끝까지 맨몸으로 간다면 그것도 전설이다.</p><ul class="perk"><li>모든 능력치 +2, 최대 체력 +20</li><li>성장 보너스: 능력치가 더 크게 오른다</li><li>근성: 전투마다 두 번까지 체력 1로 버틴다</li></ul></div>` : b.pw.map(id => powerCard(id, { open: 1 })).join('')}
    <div class="b-stats">${statGrid()}</div>
    <div class="b-btns">
      <button class="btn primary big" data-a="live">이 운명으로 산다</button>
      <button class="btn" data-a="reroll" ${S.rr <= 0 ? 'disabled' : ''}>다시 태어나기 (${S.rr}번 남음)</button>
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
    <div class="ev-body">
      <h2 class="ev-t">${E.t}</h2>
      <p class="ev-x">${fmt(E.x)}</p>
    </div>
    <div class="choices">${sc.vis.map(i => choiceBtn(E.o[i], i)).join('')}</div>
  </div>`;
}
function choiceBtn(o, i) {
  const info = Flow.choiceInfo(o);
  return `<button class="choice" data-a="choose" data-i="${i}"><span>${fmt(o.l)}</span>${info ? `<em class="${info.tag === '전투' ? 'fight' : ''}">${info.tag}${info.sub ? ` · ${info.sub}` : ''}</em>` : ''}</button>`;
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
    <div class="ev-body">
      <h2 class="ev-t">${title}</h2>
      ${sc.check ? `<div class="check ${sc.ok ? 'ok' : 'ng'}">${STAT_N[sc.check]} 판정 ${sc.ok ? '성공' : '실패'}</div>` : ''}
      ${sc.text ? `<p class="ev-x">${sc.text}</p>` : ''}
      ${chipsHtml(sc.chips)}
    </div>
    <div class="choices"><button class="btn primary big" data-a="resdone">계속</button></div>
  </div>`;
}

function chapterHtml() {
  const act = S.scr.act, R = REALMS[S.realm], E = COSMIC[S.entity];
  return `<div class="chap">
    <div class="scene tall">${realmScene(S.realm)}</div>
    <div class="chap-k">제${act}장 · ${S.age}살</div>
    <h1>${R.n}</h1>
    <div class="chap-u">${R.u}</div>
    <p>${R.d}</p>
    ${act >= 2 ? `<div class="omen"><b>징조</b> ${E.omen}</div>` : ''}
    ${act === 4 ? `<div class="omen last"><b>마지막 세계</b> 혜성교의 성전이 이 세계 가장 깊은 곳에 숨어 있다. ${jo(esc(S.fr ? S.fr.n : '소꿉친구'), '이가')} 그곳에 있다.</div>` : ''}
    <div class="chap-boss">이 세계의 지배자 · <b>${FOES[R.boss].n}</b></div>
    <button class="btn primary big" data-a="enter">들어간다</button>
  </div>`;
}

function mapHtml() {
  const M = S.map, R = REALMS[S.realm];
  return `<div class="map">
    <div class="map-head"><div class="scene banner">${realmScene(S.realm)}</div><div class="map-title"><small>제${S.act}장 · ${R.u}</small><b>${R.n}</b></div></div>
    <ol class="rows">${M.rows.map((row, r) => {
    const state = r < M.row ? 'done' : r === M.row ? 'now' : 'later';
    return `<li class="mrow ${state}"><span class="mr-n">${r === M.rows.length - 1 ? '끝' : r + 1}</span><div class="mr-nodes">${row.map((nd, i) => {
      const chosen = r < M.row && M.path[r] === i;
      const [ik, ic] = NODE_ICON[nd.t];
      const foe = nd.foe ? FOES[nd.foe] : null;
      if (state === 'now') return `<button class="node n-${nd.t}" data-a="node" data-i="${i}"><div class="ni">${itemSvg(ik, ic)}</div><b>${NODE_N[nd.t]}</b><small>${foe && nd.t !== 'battle' ? foe.n : NODE_D[nd.t]}</small></button>`;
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
    <div class="rw-cards">${sc.opts.map((o, i) => `<button class="rw-card t-${o.tag}" data-a="reward" data-i="${i}"><em>${o.tag}</em><b>${o.l}</b><small>${o.d}</small></button>`).join('')}</div>
  </div>`;
}

function shopHtml() {
  const sc = S.scr;
  return `<div class="shop">
    <div class="scene short">${bgScene('market', 'shop' + S.age, { item: ['gem', '#e2b84a'] })}</div>
    <div class="ev-body"><h2 class="ev-t">떠돌이 상인</h2><p class="ev-x">세계와 세계 사이를 떠도는 상인이 보따리를 풀었다. "능력자 손님, 오늘은 뭘 드릴까?"</p></div>
    <div class="shop-gold">가진 금화 <b>${S.gold}G</b></div>
    <ul class="shop-list">${sc.stock.map((s, i) => { const it = ITEMS[s.id]; return `<li class="${s.sold ? 'sold' : ''}"><div><b>${it.n}</b><small>${it.d}</small></div><button class="btn sm" data-a="buy" data-i="${i}" ${s.sold || S.gold < s.price ? 'disabled' : ''}>${s.sold ? '판매 완료' : s.price + 'G'}</button></li>`; }).join('')}
      <li><div><b>치료</b><small>체력을 전부 회복한다</small></div><button class="btn sm" data-a="shopheal" ${sc.healed || S.gold < sc.heal || S.cur >= S.st.hp ? 'disabled' : ''}>${sc.healed ? '완료' : sc.heal + 'G'}</button></li>
    </ul>
    <div class="choices"><button class="btn primary big" data-a="leave">떠난다</button></div>
  </div>`;
}

function restHtml() {
  return `<div class="rest">
    <div class="scene short">${World.scene({ bg: REALMS[S.realm].bg, fx: 'fire', seed: hseed('rest' + S.age), tint: '#3a1a08' })}</div>
    <div class="ev-body"><h2 class="ev-t">모닥불</h2><p class="ev-x">세계의 틈에서 안전한 곳을 찾았다. 불꽃이 탁탁 튄다. 무엇을 할까.</p></div>
    <div class="choices">${Flow.restOpts().map((o, i) => `<button class="choice" data-a="rest" data-i="${i}"><span>${o.l}</span><em>${o.d}</em></button>`).join('')}</div>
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
    <div class="ev-body"><h2 class="ev-t">막간 · ${S.age}살</h2><p class="ev-x">${fmt(lead)}</p>
      <div class="hub-left" aria-label="남은 시간">남은 시간 <b>${'●'.repeat(sc.left)}${'○'.repeat(Math.max(0, sc.n - sc.left))}</b></div></div>
    <div class="hub-list">${sc.opts.map((o, i) => hubCard(o, i)).join('')}</div>
  </div>`;
}
function hubCard(o, i) {
  const E = EV[o.ev];
  if (!o.who) return `<button class="hub-c solo" data-a="hub" data-i="${i}"><div class="hc-pic">${itemSvg('gourd', '#8bd17c')}</div><div class="hc-b"><em>혼자</em><b>혼자만의 시간</b><small>수련하거나 푹 쉰다</small></div></button>`;
  const id = o.who, r = S.rel[id], known = r && r.s;
  const x = npcOf(id);
  const tag = known ? bondWord(r.b) : '새 만남';
  const sub = x ? `${NPC_TR[x.tr].n} ${x.job} · ${POWERS[x.pw].n}` : (id === 'friend' ? '소꿉친구' : CAST[id].t);
  return `<button class="hub-c ${known ? '' : 'new'}" data-a="hub" data-i="${i}"><div class="hc-pic">${pic(whoImg(id), () => World.face(whoSpec(id), id))}</div><div class="hc-b"><em>${tag}</em><b>${esc(whoName(id))}</b><small>${sub}</small><span class="hc-t">${E.t}</span></div></button>`;
}

function realmHtml() {
  return `<div class="realms">
    <div class="ev-body"><h2 class="ev-t">다음 세계</h2><p class="ev-x">하늘의 균열 너머로 세 개의 세계가 보인다. 혜성의 힘은 그중 어딘가에서 강해지고 있다.</p></div>
    ${S.scr.opts.map(id => { const R = REALMS[id]; return `<button class="realm-card" data-a="realm" data-id="${id}"><div class="scene">${realmScene(id)}</div><div class="rc-b"><small>${R.u}</small><b>${R.n}</b><p>${R.d}</p><em>지배자 · ${FOES[R.boss].n}</em></div></button>`; }).join('')}
  </div>`;
}

function deadHtml() {
  const sc = S.scr, F = FOES[sc.foe];
  return `<div class="dead">
    <div class="scene short">${foeScene(sc.foe)}</div>
    <div class="ev-body"><h2 class="ev-t">쓰러졌다</h2><p class="ev-x">${jo(F.n, '의')} 일격에 의식이 멀어진다. 귓가에 누군가의 목소리가 들린다. "아직이야. 아직 끝나지 않았어."</p>
    <p class="ev-x small">다시 일어날 기회 <b>${S.retries}</b>번. 일어서면 체력을 모두 회복하고 같은 싸움을 다시 한다.</p></div>
    <div class="choices">
      ${S.retries > 0 ? `<button class="btn primary big" data-a="retry">다시 일어선다</button>` : ''}
      <button class="btn" data-a="giveup">${S.retries > 0 ? '받아들인다' : '이야기를 끝낸다'}</button>
    </div>
  </div>`;
}

function endingHtml() {
  const e = S.scr.e, EN = ENDINGS[e];
  let d = fmt(EN.d);
  if (e === 'ruler') d += S.kar >= 15 ? ' 다행히 당신은 다정한 왕이었다. 별들은 조금 더 따뜻해졌다.' : S.kar <= -10 ? ' 당신은 자비를 잊었다. 별들은 숨을 죽인다.' : ' 당신이 어떤 왕이 될지는, 아직 아무도 모른다.';
  if (e === 'hero' && S.kar >= 20) d += ' 무엇보다 사람들은 당신이 한 번도 약한 사람을 외면하지 않았다는 것을 기억한다.';
  const fam = FAMILIES.find(f => f.id === S.fam);
  return `<div class="end e-${e}">
    <div class="end-pic">${heroPic(S.hero)}<div class="end-k">결말</div></div>
    <h1>${EN.n}</h1><h3>${EN.t}</h3>
    <p>${d}</p>
    <div class="end-sum">
      <div><span>나이</span><b>${S.age}살</b></div><div><span>능력</span><b>${S.pw.length}개</b></div>
      <div><span>쓰러뜨린 적</span><b>${S.kills}</b></div><div><span>동료</span><b>${S.allies.length}명</b></div>
      <div><span>선행</span><b>${S.kar}</b></div><div><span>명성</span><b>${S.fame}</b></div>
    </div>
    ${e !== 'fallen' ? epilogueHtml() : ''}
    <div class="end-who">${esc(S.name)} · ${COUNTRIES[S.nat].n} · ${fam ? fam.n : ''}${S.born0 ? ' · 무능력으로 태어남' : ''}${S.aw ? ' · 각성자' : ''}</div>
    <div class="chips">${S.pw.map(p => `<span class="chip c-power" style="--rc:${RARITY[POWERS[p.id].r].c}">${POWERS[p.id].n}</span>`).join('') || '<span class="chip">능력 없음</span>'}</div>
    <div class="choices"><button class="btn primary big" data-a="newlife">새로운 생</button><button class="btn" data-a="totitle">타이틀로</button></div>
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
  s.hidden = false;
  s.innerHTML = `<div class="sh-bg" data-a="close"></div><div class="sh-panel" role="dialog" aria-label="${title}"><div class="sh-head"><b>${title}</b><button class="btn sm" data-a="close">닫기</button></div><div class="sh-body">${body}</div></div>`;
}
function statusHtml() {
  const relIds = Object.keys(S.rel || {}).filter(id => S.rel[id].s && (CAST[id] || npcOf(id)));
  const tabs = [['st', '능력치'], ['pw', `능력 ${S.pw.length}`], ['it', '소지품'], ['al', `동료 ${S.allies.length}`], ['rel', '인연']];
  const fam = FAMILIES.find(f => f.id === S.fam);
  let body = '';
  if (UI.sheetTab === 'st') body = `<div class="me-head"><div class="me-pic">${heroPic(S.hero)}</div><div><b>${esc(S.name)}</b><small>${S.age}살 · ${COUNTRIES[S.nat].n} · ${fam ? fam.n : ''}</small>
      <div class="badges">${S.born0 ? '<span>무능력 출생</span>' : ''}${S.aw ? '<span class="aw">각성</span>' : '<span class="dim">미각성</span>'}${S.path ? `<span>${{ hero: '히어로 지망', hunter: '헌터', murim: '무림', lab: '연구소', temple: '신전', mage: '마법사', pirate: '해적', free: '자유인' }[S.path] || ''}</span>` : ''}</div></div></div>
      ${bar('hp', S.cur, S.st.hp)}${statGrid()}
      <div class="kv"><span>금화</span><b>${S.gold}G</b><span>선행</span><b>${S.kar}</b><span>명성</span><b>${S.fame}</b><span>다시 일어설 기회</span><b>${S.retries}</b></div>
      <div class="ent"><b>하늘 너머의 것</b><p>${S.flags.knowent || S.act >= 2 ? `${COSMIC[S.entity].n} · ${COSMIC[S.entity].t}. ${COSMIC[S.entity].d}` : '아직 이름을 모른다. 혜성이 올 때마다 꿈이 무거워진다.'}</p></div>`;
  if (UI.sheetTab === 'pw') body = S.pw.length ? S.pw.map(p => powerCard(p.id, { open: 1 })).join('') : `<div class="panel zero-card"><b>능력 없음</b><p>인간의 기술: 급소 찌르기, 간파. ${S.aw ? '각성으로 한계 돌파를 쓸 수 있다.' : '각성하면 한계 돌파를 쓸 수 있다.'}</p></div>`;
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
  return `<div class="tabs">${tabs.map(([k, n]) => `<button class="tab ${UI.sheetTab === k ? 'on' : ''}" data-a="stab" data-id="${k}">${n}</button>`).join('')}</div>${body}
    <div class="sh-foot"><button class="btn" data-a="codex">도감</button><button class="btn" data-a="settings">설정</button><button class="btn" data-a="quit">타이틀로</button></div>`;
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
  return `<ul class="list set">${t('snd', '효과음', '전투와 선택의 짧은 소리')}${t('vib', '진동', '맞았을 때 휴대폰 진동')}${t('fast', '빠른 연출', '전투 연출 속도 두 배')}</ul>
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
    case 'set': META.set[d.id] = META.set[d.id] ? 0 : 1; save(); drawSheet(); if (d.id === 'snd' && META.set.snd) Snd.play('ui'); return;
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
      newRun({ name: nm.slice(0, 10), hero: UI.create.hero, g: heroOf(UI.create.hero).g, nat: UI.create.nat });
      const b = rollBirth(); applyBirth(b);
      S.scr = { k: 'birth', b }; UI.scr = 'game';
      Snd.play(b.pw.length ? 'power' : 'ui'); save(); render(); return;
    }
    case 'reroll': if (S.rr <= 0) return; S.rr--; { const b = rollBirth(); applyBirth(b); S.scr = { k: 'birth', b }; Snd.play(b.pw.length ? 'power' : 'ui'); } save(); render(); return;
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

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  act(b.dataset.a, b.dataset);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && UI.sheet) closeSheet();
  if (e.key === 'Enter' && e.target && e.target.id === 'nm') { e.preventDefault(); act('born', {}); }
});
