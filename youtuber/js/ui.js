/* 떡상일지 — 화면. 규칙은 game.js, 숫자와 글은 data.js */
(function () {
  'use strict';
  const D = window.TS_DATA, T = window.TS;
  const KEY = 'tteoksang.save.v1';
  const $ = (id) => document.getElementById(id);
  const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // 캐릭터별 그림 정보: 카드 배경색, 얼굴 위치(그림 대비 비율), 세로/가로 비
  const LOOK = {
    hana: { c: '#ffc9d6', face: [0.37, 0.18], z: 2.2, ar: 1.439, vt: '어때, 나랑 똑 닮았지? 오늘부터 버튜버 하나!', mgr: '매니저님 생겼다! 이제 진짜 유튜버 같아!', reg: (n) => '이제 ' + T.jo(n, '은') + ' 우리 채널 간판이야!', up: ['와, 댓글 너무 많아! 하나씩 다 읽을게!', '오늘 진짜 행복하다. 고마워!'], down: ['괜찮아... 내일은 더 재밌게 해 볼게.', '조금 속상하지만, 다시 해 보자.'] },
    rin: { c: '#cfc8dc', face: [0.51, 0.22], z: 1.8, ar: 1.871, vt: '...아바타라. 생각보다 편하네.', mgr: '...매니저라. 나쁘지 않네.', reg: (n) => '...' + n + ', 이제 우리 채널 간판이네.', up: ['봤지? 이게 실력이야.', '흠. 나쁘지 않네.'], down: ['...오늘은 손이 안 풀렸어.', '다음 판엔 안 져.'] },
    yuna: { c: '#c4dcf2', face: [0.57, 0.155], z: 2.2, ar: 1.459, vt: '얼굴 대신 아바타라니, 흥미로운 실험이네요.', mgr: '일정을 맡길 사람이 생겼네요. 효율이 오르겠어요.', reg: (n) => '이제 ' + T.jo(n, '이') + ' 우리 채널 대표 코너예요.', up: ['자료 조사한 보람이 있네요.', '설명이 잘 전달됐나 봐요.'], down: ['원인을 분석해 볼게요. 다음엔 다를 거예요.', '제가 놓친 게 있었네요.'] },
    sora: { c: '#ffd9a8', face: [0.53, 0.135], z: 2.2, ar: 1.394, vt: '와, 아바타도 배고파 보여! 데뷔 방송 가자!', mgr: '매니저 생겼다!! 오늘은 회식이다!', reg: (n) => n + ' 정규 편성!! 앞으로도 쭉 간다!', up: ['대박!! 오늘 치킨 시켜도 돼?!', '이 기세로 하나 더 찍자!'], down: ['배고파서 그래... 밥 먹고 다시 간다!', '으아, 다음엔 진짜 터뜨린다!'] }
  };
  const CAT_COLOR = { '토크': '#f5a524', '게임': '#12b5a6', '먹방': '#ff7a59', '일상': '#ff8fb1', '쇼츠': '#ff3355', '예능': '#ffd23f', '지식': '#3f7cff', '요리': '#8ac926', '음악': '#9b5cf6', '스포츠': '#00a6e0', '뷰티': '#d23fc0', '기획': '#3a3542' };

  let S = null;          // 게임 상태 (game.js가 만든 그대로 저장)
  let C = null;          // 캐릭터 만들기 중인 값
  let cur = 'title';
  let busy = false;
  let sheetKind = null;
  let modalResolve = null;
  let shownSubs = 0;

  // ── 작은 도구 ──
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function kn(n) {
    n = Math.round(n); const a = Math.abs(n), sg = n < 0 ? '-' : '';
    if (a < 1e4) return sg + a.toLocaleString('ko-KR');
    if (a < 1e8) { const v = a / 1e4; return sg + (v < 100 ? (Math.floor(v * 10) / 10) : Math.floor(v).toLocaleString('ko-KR')) + '만'; }
    return sg + (Math.floor(a / 1e7) / 10).toLocaleString('ko-KR') + '억';
  }
  const won = (n) => (n < 0 ? '-' : '') + '₩' + Math.abs(Math.round(n)).toLocaleString('ko-KR');
  function wonS(n) {
    const a = Math.abs(Math.round(n)), sg = n < 0 ? '-' : '';
    if (a < 1e4) return sg + '₩' + a.toLocaleString('ko-KR');
    if (a < 1e8) return sg + '₩' + (Math.floor(a / 1e3) / 10).toLocaleString('ko-KR') + '만';
    return sg + '₩' + (Math.floor(a / 1e7) / 10).toLocaleString('ko-KR') + '억';
  }
  const icon = (n) => 'img/items/' + n + '.svg';
  const pplImg = (n) => 'img/people/' + n + '.webp';
  // 그림을 못 불러오면 마이크 아이콘으로
  const pplErr = (m) => ' data-fb="' + icon(m.icon || 'mic') + '"';
  const AV_ICON = ['', 'palette', 'tablet', 'discs'];   // 아바타 등급별 아이콘
  const charImg = (id) => 'img/chars/' + id + '.webp';
  const roomImg = (t) => 'img/bg/room' + t + '.webp';
  const charOf = (id) => D.CHARS.find((c) => c.id === id) || D.CHARS[0];
  const statOf = (k) => D.STATS.find((x) => x.id === k);
  const ja = (w, p) => T.jo(w, p).slice(String(w).length);   // 조사만: ja('먹방', '이') → '이'
  const pct = (x) => Math.round(x * 100) + '%';
  const times = (x) => x === 0.5 ? '절반' : '×' + x;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, RM ? 0 : ms));
  // 얼굴을 가운데 둔 원형 아바타 (box: 안쪽 지름 px)
  function faceImg(id, box) {
    const L = LOOK[id] || LOOK.hana, w = box * L.z, h = w * L.ar;
    const x = box / 2 - L.face[0] * w, y = box / 2 - L.face[1] * h;
    return '<img src="' + charImg(id) + '" alt="" style="position:absolute;max-width:none;width:' + w.toFixed(1) + 'px;height:' + h.toFixed(1) + 'px;left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px">';
  }
  const starSVG = (on) => '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L10 15l-5.3 2.8 1.1-5.9L1.4 7.8l6-.8z" fill="' + (on ? '#ffb703' : '#e2dee8') + '" stroke="#16141b" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  const stars = (n) => '<span class="stars" aria-label="별 ' + n + '개">' + [1, 2, 3, 4, 5].map((i) => starSVG(i <= n)).join('') + '</span>';

  // ── 저장 ──
  function save() { if (!S) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 불가 환경 */ } }
  function loadSave() { try { const t = localStorage.getItem(KEY); const s = t ? JSON.parse(t) : null; return s && s.v === 1 && s.stats ? T.upgrade(s) : null; } catch (e) { return null; } }
  function clearSave() { try { localStorage.removeItem(KEY); } catch (e) { /* 무시 */ } }

  // ── 화면 전환 ──
  function show(id) {
    ['title', 'create', 'school', 'lobby', 'end'].forEach((k) => { $(k).hidden = k !== id; });
    cur = id;
    $('backdrop').style.backgroundImage = 'url(' + (id === 'lobby' && S ? roomImg(S.gear.room) : 'img/key.webp') + ')';
  }
  // 로비 아래쪽 한 줄 소식
  function tick(html) {
    const el = $('ticker'); el.innerHTML = html;
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  }
  const toast = (t) => tick(esc(t));

  // ── 타이틀 ──
  function showTitle() {
    const sv = loadSave(), b = $('cont');
    if (sv && (!sv.over || sv.endless)) {
      b.hidden = false;
      b.innerHTML = '이어하기 <small>' + esc(sv.name) + ' · ' + (T.inSchool(sv) ? T.termName(sv) : sv.day + '일차 · 구독자 ' + kn(sv.subs)) + '</small>';
    } else if (sv && sv.over) {
      b.hidden = false; b.innerHTML = '지난 채널 결산 보기 <small>' + esc(sv.channel) + '</small>';
    } else b.hidden = true;
    closeSheet(); $('modal').hidden = true;
    show('title');
  }

  // ── 캐릭터 만들기 ──
  function startCreate() {
    const c = D.CHARS[0];
    C = { step: 1, char: c.id, name: c.name, channel: c.name + 'TV', touched: false, rerolls: T.TUNE.rerolls, pool: T.rollPool(), trait: T.rollTrait(), alloc: {}, rolled: true };
    T.STAT_IDS.forEach((k) => { C.alloc[k] = 0; });
    show('create'); renderCreate();
  }
  const spent = () => T.STAT_IDS.reduce((a, k) => a + C.alloc[k], 0);
  const allocCap = () => T.TUNE.startCap - T.TUNE.statBase;
  function dieSVG(n) {
    const P = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
    return '<svg class="die' + (C && C.rolled && !RM ? ' roll' : '') + '" viewBox="0 0 100 100" role="img" aria-label="주사위 ' + n + '"><rect x="4" y="4" width="92" height="92" rx="20" fill="#fff" stroke="#16141b" stroke-width="5"/>' +
      P[n].map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="9" fill="' + (n === 1 ? '#ff3355' : '#16141b') + '"/>').join('') + '</svg>';
  }
  const createOpts = () => ({ name: C.name, channel: C.channel, char: C.char, trait: C.trait, alloc: C.alloc, op: !!C.op, stats: C.op ? C.ops : null });
  function previewState() {
    return T.newGame(createOpts(), () => 0.5);
  }
  // OP 모드: 주사위 대신 스탯을 직접 정한다
  function opCreate(reco) {
    const MX = T.TUNE.statMax;
    return '<h1 class="ch">OP 모드</h1><p class="cs">주사위 없이 원하는 스탯으로 시작한다. 스탯마다 1~' + MX + '. 만렙(' + MX + ')으로 시작한 스탯은 방송을 시작하면 만렙 사건과 칭호가 나온다.</p>' +
      '<div class="row2" style="margin-bottom:8px"><button class="btn red" data-act="opmode">OP 모드 끄기</button><button class="btn" data-act="opall" data-arg="' + MX + '">전부 ' + MX + '</button></div>' +
      '<div class="row2" style="margin-bottom:12px"><button class="btn" data-act="opall" data-arg="20">전부 20</button><button class="btn" data-act="opall" data-arg="' + T.TUNE.statBase + '">전부 ' + T.TUNE.statBase + '</button></div>' +
      '<div class="alloc">' + D.STATS.map((st) => {
        const v = C.ops[st.id];
        return '<div class="arow op" style="--sc:' + st.color + '"><span class="sn">' + st.name + '</span><span class="sb"><i style="width:' + (v / MX * 100) + '%"></i></span>' +
          '<button class="pm" data-act="opd" data-arg="' + st.id + ':-5" aria-label="' + st.name + ' 5 빼기"' + (v > 1 ? '' : ' disabled') + '>−5</button>' +
          '<button class="pm" data-act="opd" data-arg="' + st.id + ':-1" aria-label="' + st.name + ' 빼기"' + (v > 1 ? '' : ' disabled') + '>−</button><span class="sv">' + v + '</span>' +
          '<button class="pm" data-act="opd" data-arg="' + st.id + ':1" aria-label="' + st.name + ' 더하기"' + (v < MX ? '' : ' disabled') + '>+</button>' +
          '<button class="pm" data-act="opd" data-arg="' + st.id + ':5" aria-label="' + st.name + ' 5 더하기"' + (v < MX ? '' : ' disabled') + '>+5</button></div>';
      }).join('') + '</div>' +
      '<p class="reco">이 스탯이면 잘 맞을 콘텐츠: ' + (reco || '아직 모른다') + '</p>' +
      '<div class="row2"><button class="btn" data-act="step" data-arg="1">이전</button><button class="btn red" data-act="start">고등학교 입학</button></div>';
  }
  function renderCreate() {
    const el = $('create');
    if (C.step === 1) {
      el.innerHTML = '<h1 class="ch">누구로 방송할까?</h1><p class="cs">열일곱 살 고등학생부터 시작한다. 캐릭터는 말투와 그림만 다르고, 능력치는 다음 단계에서 주사위로 정한다.</p>' +
        '<div class="picks">' + D.CHARS.map((c) => '<button class="pick" style="--c:' + LOOK[c.id].c + '" data-act="pick" data-arg="' + c.id + '" aria-pressed="' + (C.char === c.id) + '"><img src="' + charImg(c.id) + '" alt=""><span class="nm"><b>' + esc(c.name) + '</b><span>' + esc(c.tag) + '</span></span></button>').join('') + '</div>' +
        '<div class="fields"><label>방송인 이름<input id="f-name" maxlength="10" autocomplete="off" value="' + esc(C.name) + '"></label><label>나중에 열 채널 이름<input id="f-chan" maxlength="16" autocomplete="off" value="' + esc(C.channel) + '"></label></div>' +
        '<div class="row2"><button class="btn" data-act="title">처음으로</button><button class="btn red" data-act="step" data-arg="2">다음</button></div>';
      return;
    }
    const left = C.pool.total - spent(), tr = T.traitOf(C.trait), mod = tr.mod || {};
    const ps = previewState();
    const reco = D.CONTENT.filter((c) => T.visible(ps, c) && !T.gate(ps, c) && !T.lacks(ps, c).length)
      .map((c) => ({ c: c, v: T.quality(ps, c) * c.appeal })).sort((a, b) => b.v - a.v).slice(0, 3)
      .map((o) => esc(o.c.name)).join(' · ');
    if (C.op) { el.innerHTML = opCreate(reco); C.rolled = false; return; }
    el.innerHTML = '<h1 class="ch">열일곱, 타고난 것</h1><p class="cs">기본 ' + T.TUNE.statBase + '에 주사위 포인트를 나눠 준다. 지금은 한 스탯 ' + T.TUNE.startCap + '까지. 나머지는 고등학교 3년 동안 키운다.</p>' +
      '<div class="dice">' + C.pool.dice.map(dieSVG).join('') + '<span class="eq">+ ' + T.TUNE.poolBase + ' =</span><span class="tot">' + C.pool.total + '</span></div>' +
      '<div class="trait"><b>특성 · ' + esc(tr.name) + '</b><span>' + esc(tr.desc) + '</span></div>' +
      '<div class="row2" style="margin-bottom:12px"><button class="btn" data-act="reroll"' + (C.rerolls ? '' : ' disabled') + '>다시 굴리기 (' + C.rerolls + ')</button><button class="btn" data-act="autoalloc">알아서 분배</button></div>' +
      '<button class="btn wide opb" data-act="opmode" style="margin-bottom:12px">OP 모드 · 원하는 스탯으로 시작</button>' +
      '<div class="left"><span>남은 포인트</span><span class="num">' + left + '</span></div>' +
      '<div class="alloc">' + D.STATS.map((st) => {
        const v = T.TUNE.statBase + C.alloc[st.id] + (mod[st.id] || 0);
        return '<div class="arow" style="--sc:' + st.color + '"><span class="sn">' + st.name + '</span><span class="sb"><i style="width:' + Math.max(0, Math.min(100, v / (T.TUNE.startCap + 2) * 100)) + '%"></i></span>' +
          '<button class="pm" data-act="am" data-arg="' + st.id + '" aria-label="' + st.name + ' 빼기"' + (C.alloc[st.id] > 0 ? '' : ' disabled') + '>−</button><span class="sv">' + v + '</span>' +
          '<button class="pm" data-act="ap" data-arg="' + st.id + '" aria-label="' + st.name + ' 더하기"' + (left > 0 && C.alloc[st.id] < allocCap() ? '' : ' disabled') + '>+</button></div>';
      }).join('') + '</div>' +
      '<p class="reco">이대로 크면 잘 맞을 콘텐츠: ' + (reco || '아직 모른다') + '</p>' +
      '<div class="row2"><button class="btn" data-act="step" data-arg="1">이전</button><button class="btn red" data-act="start"' + (left === 0 ? '' : ' disabled') + '>' + (left === 0 ? '고등학교 입학' : left + '포인트 남음') + '</button></div>';
    C.rolled = false;
  }
  function autoAlloc() {
    T.STAT_IDS.forEach((k) => { C.alloc[k] = 0; });
    let left = C.pool.total; const cap = allocCap();
    const order = T.STAT_IDS.slice().sort(() => Math.random() - 0.5);
    // 둘은 굵게, 나머지는 고르게
    [order[0], order[1]].forEach((k) => { const a = Math.min(cap, Math.ceil(left * 0.33)); C.alloc[k] += a; left -= a; });
    let i = 0; while (left > 0 && i < 500) { const k = order[i % order.length]; if (C.alloc[k] < cap) { C.alloc[k]++; left--; } i++; }
  }

  // ── 로비 ──
  function enterLobby() {
    show('lobby'); closeSheet();
    shownSubs = S.subs;
    $('char').src = charImg(S.char); $('char').alt = S.name;
    render(); setMood(S.mood || 'base');
    if (S.over && !S.endless) { showEnd(); return; }
    say(S.day === 1 ? '채널 개설! 첫 방송 가 볼까?' : pick(charOf(S.char).lines));
    const K = T.cupToday(S);
    tick(S.day === 1 ? '<b>1일차</b> 방송하기를 누르고 첫 콘텐츠를 골라 보자. 별이 많을수록 잘 뽑힌다.' : '<b>' + S.day + '일차</b> 이어서 방송한다. 구독자 ' + kn(S.subs) + '명' + (K ? ' · 오늘 <b>' + esc(K.name) + '</b> 출전!' : ''));
  }
  function setBar(id, f) { $(id).style.width = Math.max(0, Math.min(100, f * 100)) + '%'; }
  function render() {
    if (!S) return;
    $('day').textContent = S.day;
    $('dayof').textContent = S.endless ? '· 연장' : '/ ' + S.days;
    $('trend').textContent = '#' + S.trend + ' 유행 · ' + (7 - ((S.day - 1) % 7)) + '일';
    $('chan').textContent = S.channel;
    if ($('ava').dataset.c !== S.char) { $('ava').dataset.c = S.char; $('ava').style.setProperty('--c', LOOK[S.char].c); $('ava').innerHTML = faceImg(S.char, 48); }
    countSubs(S.subs);
    const h = S.hist, dd = h.length > 1 ? h[h.length - 1] - h[h.length - 2] : 0, de = $('delta');
    de.textContent = h.length > 1 ? '어제 ' + (dd >= 0 ? '▲' : '▼') + kn(Math.abs(dd)) : '';
    de.className = 'delta ' + (dd > 0 ? 'p' : dd < 0 ? 'm' : '');
    $('money').textContent = won(S.money);
    const P = T.platOf(S), pt = T.ptnOf(S), A = T.avatarOf(S);
    $('buffs').innerHTML = '<button class="buff pl" data-act="plats" style="--pc:' + P.color + '" aria-label="생방송 플랫폼: ' + esc(P.name) + '">' + esc(P.short) + (pt ? ' · ' + esc(pt.name) : '') + '</button>' +
      (S.op ? '<span class="buff op">OP 모드</span>' : '') + (A ? '<span class="buff vt">버튜버 · ' + esc(A.short) + '</span>' : '') + S.buffs.map((b) => '<span class="buff' + (b.mult < 1 ? ' bad' : '') + '">' + esc(b.label) + ' ×' + b.mult + ' · ' + b.uses + '편</span>').join('') +
      (S.flags.crew ? '<span class="buff">크루 떡상즈 ×' + T.TUNE.crewMult + '</span>' : '') +
      (S.hype && S.hype.until >= S.day ? '<span class="buff hy">' + esc(T.statName(S.hype.stat)) + ' 화제 +' + Math.round(S.hype.v * 1000) / 10 + '%p · ' + (S.hype.until - S.day + 1) + '일</span>' : '') +
      cupChip() +
      (S.corp ? '<button class="buff corp" data-act="moves" aria-label="소속: ' + esc(T.corpOf(S).name) + ' · 소속사 변경">' + esc(T.corpOf(S).name) + '</button>' : '') +
      (S.mgr ? '<span class="buff mg">매니저 ' + esc(T.mgrOf(S).name) + '</span>' : '') +
      (S.monetized ? '' : '<span class="buff">수익 창출까지 ' + kn(Math.max(0, 1000 - S.subs)) + '명</span>');
    const me = T.maxEnergy(S);
    setBar('g-en', S.energy / me); $('t-en').textContent = S.energy + '/' + me; $('b-en').classList.toggle('low', S.energy < me * 0.25);
    setBar('g-mt', S.mental / 100); $('t-mt').textContent = S.mental; $('b-mt').classList.toggle('low', S.mental < 30);
    const need = T.need(S.level); setBar('g-xp', S.exp / need); $('t-lv').textContent = 'Lv.' + S.level; $('t-xp').textContent = S.exp + '/' + need;
    $('pts').hidden = !S.points; $('pts').textContent = S.points;
    $('shopn').hidden = !newMgr();
    $('charbox').classList.toggle('vt', !!A); $('vtf').hidden = !A; $('vtf-t').hidden = !A;
    if (A) $('vtf-t').textContent = A.short.toUpperCase();
    const room = roomImg(S.gear.room);
    if ($('room').getAttribute('src') !== room) { $('room').src = room; $('backdrop').style.backgroundImage = 'url(' + room + ')'; }
    document.querySelector('[data-act=outing]').disabled = S.money < 30000;
    document.querySelector('[data-act=job]').disabled = S.energy < 22;
  }
  let countRaf = 0;
  function countSubs(to) {
    const el = $('subs'), from = shownSubs; shownSubs = to;
    cancelAnimationFrame(countRaf);
    if (RM || from === to) { el.textContent = kn(to); return; }
    const t0 = performance.now(), dur = 700;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = kn(from + (to - from) * e); if (k < 1) countRaf = requestAnimationFrame(step); };
    countRaf = requestAnimationFrame(step);
  }
  function sparkle(x, y, s, d, c) { return '<svg class="sp" style="left:' + x + '%;top:' + y + '%;width:' + s + 'px;height:' + s + 'px;animation-delay:' + d + 's" viewBox="0 0 20 20"><path d="M10 0C11 7 13 9 20 10C13 11 11 13 10 20C9 13 7 11 0 10C7 9 9 7 10 0Z" fill="' + c + '" stroke="#16141b" stroke-width="1"/></svg>'; }
  function setMood(m) {
    const box = $('charbox'); box.classList.remove('up', 'down'); void box.offsetWidth;
    if (m === 'up' || m === 'down') box.classList.add(m);
    $('fx').innerHTML = m === 'up' ? sparkle(8, 10, 26, 0, '#ffd23f') + sparkle(78, 6, 20, 0.5, '#fff') + sparkle(86, 30, 28, 0.9, '#ffd23f') + sparkle(2, 34, 18, 1.2, '#fff') + sparkle(60, -2, 16, 0.3, '#ff8fb1')
      : m === 'down' ? '<svg class="gl" style="left:28%;top:-4%;width:44%;height:14%" viewBox="0 0 100 40"><path d="M15 2q6 8 0 16t0 16M40 0q6 8 0 16t0 16M65 2q6 8 0 16t0 16M88 4q6 8 0 16t0 16" stroke="#8fb0ff" stroke-width="4" fill="none" stroke-linecap="round"/></svg><svg style="left:68%;top:12%;width:22px;height:30px" viewBox="0 0 20 28"><path d="M10 1C14 10 18 14 18 19a8 8 0 0 1-16 0C2 14 6 10 10 1Z" fill="#bcd5ff" stroke="#16141b" stroke-width="1.5"/></svg>' : '';
  }
  let bubbleT = null;
  function say(text, ms) {
    const b = $('bubble'); b.textContent = text; b.hidden = false;
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(bubbleT); bubbleT = setTimeout(() => { b.hidden = true; }, ms || 3400);
  }
  function poke() {
    if (!S) return;
    const L = LOOK[S.char], lines = charOf(S.char).lines.slice();
    if (S.points) lines.push('스탯 포인트 ' + S.points + '개 남았어. 찍어 줘!');
    if (S.energy < T.maxEnergy(S) * 0.25) lines.push('피곤해... 오늘은 좀 쉬고 싶어.');
    if (S.mental < 30) lines.push('댓글 보기가 좀 무섭다...');
    lines.push('요즘 #' + S.trend + ' 쪽이 잘 된대.');
    if (S.vt) lines.push('아바타 표정 연습 중이야. 어때?');
    if (S.plat !== 'yt') lines.push(T.platOf(S).short + ' 시청자들 분위기 좋더라.');
    if (S.mood === 'up') lines.push(pick(L.up)); if (S.mood === 'down') lines.push(pick(L.down));
    say(pick(lines));
    const ch = $('char'); ch.style.animation = 'none'; void ch.offsetWidth; ch.style.animation = RM ? '' : 'hop .45s ease-out';
  }

  // ── 시트 ──
  // 새로 고용할 수 있게 된 매니저가 있는데 아직 상점을 안 열어 봤으면 상점 버튼에 N
  const newMgr = () => D.MANAGERS.some((m) => S.subs >= m.need && m.need > (S.mgrSeen || 0));
  function openSheet(kind) {
    const jump = kind === 'shop' && newMgr();
    if (jump) { S.mgrSeen = Math.max.apply(null, D.MANAGERS.filter((m) => S.subs >= m.need).map((m) => m.need)); save(); render(); }
    sheetKind = kind; renderSheet(); $('sheet').hidden = false;
    const B = $('sheet-b'); B.scrollTop = 0;
    if (jump) B.scrollTop = $('mgr-h').getBoundingClientRect().top - B.getBoundingClientRect().top - 8;   // 새 매니저가 있으면 매니저 칸으로
    const x = $('sheet').querySelector('.sh .ib'); x && x.focus({ preventScroll: true });
  }
  function closeSheet() { $('sheet').hidden = true; sheetKind = null; }
  function renderSheet() {
    if (!sheetKind || !S) return;
    const H = $('sheet-h'), M = $('sheet-meta'), B = $('sheet-b');
    if (sheetKind === 'make') {
      H.textContent = '오늘 뭐 찍지?'; M.textContent = '컨디션 ' + S.energy + '/' + T.maxEnergy(S);
      const P = T.platOf(S), ramp = T.platRamp(S), pt = T.ptnOf(S), pc = platCatsText(P);
      const pbar = '<div class="platbar" style="--pc:' + P.color + '"><span class="pdot">' + esc(P.short.charAt(0)) + '</span><span class="pbt"><b>라이브는 ' + esc(P.name) + '</b><small>' +
        (ramp < 1 ? '옮긴 지 얼마 안 됐다 · 다음 라이브 시청자 ×' + ramp : [pt ? pt.name : '', pc].filter(Boolean).join(' · ') || '라이브 다시보기가 채널에 바로 남는다') + '</small></span><button class="btn" data-act="plats">바꾸기</button></div>';
      const rows = D.CONTENT.filter((c) => T.visible(S, c)).map((c) => ({ c: c, k: T.canMake(S, c) })).sort((a, b) => (a.k.locked ? 1 : 0) - (b.k.locked ? 1 : 0)), G = T.gameOf(S);
      B.innerHTML = cupCard() + pbar + gameBar() + rows.map((o) => {
        const c = o.c, k = o.k, fat = T.fatigue(S, c), w = T.wOf(S, c), st = Object.keys(w).sort((a, b) => w[b] - w[a]).map((x) => x === 'look' && S.vt ? '아바타' : statOf(x).name).join('·');
        const reg = T.isRegular(S, c.id), toReg = T.toRegular(S, c.id), pm = T.platCat(S, c);
        let d = (k.locked ? '' : stars(T.stars(S, c))) + '<span>' + st + '</span>';
        if (c.price) d += '<span class="need">제작비 ' + wonS(c.price) + '</span>';
        if (fat < 1) d += '<span class="tag fat">식상함 −' + Math.round((1 - fat) * 100) + '%</span>';
        if (!reg && !k.locked && (S.made[c.id] || 0) >= 2 && toReg <= 3) d += '<span class="tag regn">정규까지 ' + toReg + '편</span>';
        if (!k.ok) d += '<span class="lock">' + esc(k.why) + '</span>';
        return '<button class="crow" data-act="make" data-arg="' + c.id + '"' + (k.ok ? '' : ' disabled') + '><img class="ci" src="' + icon(c.icon) + '" alt=""><span class="cn">' + esc(c.name) +
          '<span class="tag">' + c.cat + '</span>' + (reg ? '<span class="tag reg">정규</span>' : '') + (c.live ? '<span class="tag live">라이브</span>' : '') + (S.trend === c.cat ? '<span class="tag tr">유행</span>' : '') +
          (c.plat ? '<span class="tag pl" style="--pc:' + T.PLAT_BY[c.plat].color + '">' + esc(T.PLAT_BY[c.plat].short) + ' 전용</span>' : pm !== 1 ? '<span class="tag ' + (pm > 1 ? 'pu' : 'pd') + '">' + esc(P.short) + (pm > 1 ? ' ↑' : ' ↓') + '</span>' : '') +
          (c.vt ? '<span class="tag vt">버튜버</span>' : '') + (c.gm && G ? '<span class="tag tier" style="--tc:' + D.TIERS[Math.max(0, T.tierOf(S))].color + '">' + esc(G.short + ' ' + T.tierName(G.id, T.tierOf(S))) + '</span>' : '') +
          '</span><span class="cost">−' + T.costOf(S, c) + '<small>컨디션</small></span><span class="cd">' + d + '</span></button>';
      }).join('');
    } else if (sheetKind === 'stats') {
      H.textContent = esc(S.name) + '의 능력치'; M.textContent = 'Lv.' + S.level;
      const tr = T.traitOf(S.trait), nxt = D.CONTENT.filter((c) => T.visible(S, c) && !T.gate(S, c) && T.lacks(S, c).length).slice(0, 3);
      B.innerHTML = '<div class="lv"><span class="num">Lv.' + S.level + '</span><div class="bar xp"><i style="width:' + Math.min(100, S.exp / T.need(S.level) * 100) + '%"></i></div><span>' + S.exp + '/' + T.need(S.level) + '</span></div>' +
        '<div id="alloc-zone">' + allocZone() + '</div>' +
        '<div class="box"><h3>특성 · ' + esc(tr.name) + '</h3><p>' + esc(tr.desc) + '</p></div>' + styleBox() + gameBox() + corpBox() + matesBox() +
        (nxt.length ? '<div class="box"><h3>아직 잠긴 콘텐츠</h3><p>' + nxt.map((c) => esc(c.name) + ' — ' + esc(T.lacks(S, c).join(', '))).join('<br>') + '</p></div>' : '');
    } else if (sheetKind === 'shop') {
      H.textContent = '상점'; M.textContent = won(S.money);
      B.innerHTML = '<h3 class="shh">장비</h3>' + Object.keys(D.GEAR).map((slot) => {
        const g = D.GEAR[slot], lv = S.gear[slot], now = g.tiers[lv], nx = T.gearNext(S, slot);
        const btn = nx ? '<button class="btn red" data-act="buy" data-arg="' + slot + '"' + (S.money >= nx.price ? '' : ' disabled') + '>' + wonS(nx.price) + '</button>' : '<button class="btn" disabled>최고 등급</button>';
        return '<div class="grow"><img src="' + icon(g.icon) + '" alt=""><span class="gn">' + g.name + ' · ' + esc(now.name) + '</span>' + btn + '<span class="gt">' + (nx ? '다음: ' + esc(nx.name) + ' — ' + gearEffect(slot, lv + 1) : '더 좋은 건 없다.') + '</span></div>';
      }).join('') + '<p class="cs" style="margin:4px 2px 0">장비는 하루를 쓰지 않는다. 작업실을 넓히면 방 배경도 바뀐다.</p>' +
        '<h3 class="shh" id="vt-h">버튜버</h3>' + vtShop() +
        '<h3 class="shh" id="mgr-h">매니저</h3>' + mgrBox();
    } else if (sheetKind === 'log') {
      H.textContent = '채널 기록'; M.textContent = '영상 ' + S.videos + '편';
      B.innerHTML = '<div class="fig" id="logfig"><span class="lab">구독자 추이 <b>' + kn(S.subs) + '</b></span><svg aria-label="날짜별 구독자 그래프"></svg></div>' + mixBox() +
        (S.best ? '<div class="box"><h3>최고 조회수</h3><p>「' + esc(S.best.title) + '」 ' + kn(S.best.views) + '회 · ' + S.best.day + '일차</p></div>' : '') +
        '<ul class="logl">' + S.log.slice(0, 40).map((l) => '<li><span class="d">' + (l.term ? termLbl(l.term) : l.day + '일') + '</span><span class="' + (l.tone === 'up' ? 'up' : l.tone === 'down' ? 'down' : '') + '">' + esc(l.text) + '</span></li>').join('') + '</ul>';
      chart($('logfig'), S.hist.concat([S.subs]));
    } else if (sheetKind === 'menu') {
      H.textContent = '메뉴'; M.textContent = '';
      B.innerHTML = '<div class="box"><h3>규칙 한눈에</h3><p>하루에 하나: 방송하기, 휴식, 외출, 알바. 상점과 스탯 찍기는 하루를 쓰지 않는다.<br>콘텐츠마다 쓰는 스탯이 다르고, 별이 많을수록 잘 뽑힌다. 외모는 썸네일 클릭률과 얼굴이 나오는 콘텐츠, 노래는 노래 커버·노래 방송에 들어간다.<br>고등학교 3년을 보내고 나서 어디에 속할지 정했다. 소속에 따라 품질·협찬·월급 같은 혜택과 수익 배분이 다르다.<br>이번 주 유행 분야는 조회수가 크게 뛴다. 7일마다 바뀐다.<br>같은 콘텐츠만 하면 시청자가 질린다. 단, 채널 영상의 30% 이상(6편 이상)을 차지하면 정규 콘텐츠가 되어 질리지 않는다. 고정 시청자 덕에 떡락은 덜하지만, 새로울 게 없어서 떡상과 새 구독은 조금 줄어든다.<br>상점에서 매니저를 고용하면 댓글 관리, 떡락 방지 같은 능력이 붙는다. 한 명만 둘 수 있고, 매일 일당이 나간다.<br>라이브는 유튜브·치지직·트위치·숲 중 한 곳에서 켠다. 플랫폼마다 잘 되는 분야, 떡상·떡락 확률, 후원이 다르고, 옮기면 처음 세 번은 시청자가 덜 온다. 영상은 늘 유튜브 채널에 올라간다.<br>상점에서 아바타를 사면 버튜버가 된다. 버튜버는 외모 대신 아바타 값을 쓰고 라이브 후원이 오른다. 대신 얼굴 보던 구독자 일부가 떠나고, 뷰티는 못 한다.<br>게임 방송은 주 종목(롤·발로란트·배그·옵치·스타)으로 한다. 종목마다 쓰는 스탯이 다르고, 랭크를 돌리면 LP가 쌓여 승급전이 열린다. 티어가 높을수록 게임 콘텐츠 품질과 떡상 확률이 오르고 떡락은 줄어든다.<br>치지직컵 같은 대회는 정해진 날에 열린다. 열흘 전부터 신청하고 그날 출전한다. 등수에 따라 상금과 구독자가 들어오고, 우승 공약·구독자 이벤트로 구독자를 더 모을 수 있다.<br>방송하다가도 스탯 화면이나 위쪽 소속 표시를 눌러 다른 소속사에 지원하거나 계약을 정리할 수 있다. 계약 30일 전에 나가면 위약금을 낸다.<br>다른 스트리머와 합방하면 사이가 깊어진다. 친구가 되면 깜짝 게스트로 오고, 크루 제안도 온다. 스탯 화면의 방송인 목록에서 프로필을 볼 수 있다.<br>사건 선택지는 d20 + 스탯÷2가 목표 이상이면 성공. 20은 대성공, 1은 대실패.<br>구독자 1,000명부터 광고 수익이 들어온다. 멘탈이 0이 되면 강제로 쉰다.</p></div>' +
        '<button class="btn wide" data-act="totitle">저장하고 타이틀로</button>' +
        '<button class="btn wide" data-act="wipe" id="wipe">이 채널 지우고 새로 시작</button>' +
        '<div class="box"><h3>만든 재료</h3><p>배경·캐릭터·방송인 그림: AI Horde 커뮤니티 GPU에서 Nova Anime XL로 생성. 방송인은 모두 가상의 인물<br>플랫폼·회사·게임 이름은 실제 이름을 빌렸고 대회 이름은 플랫폼 이름을 따서 지었다. 수치·대우·티어·일정·상금은 전부 게임 속 설정<br>소품 아이콘: Kenney Generic Items (CC0) · 트로피 아이콘은 이 게임용으로 따로 그림<br>글꼴: Black Han Sans, IBM Plex Sans KR (OFL)</p></div>';
    }
  }
  // 매니저: 지금 매니저 + 후보들
  const skillList = (ks) => '<ul class="skl">' + ks.map((k) => '<li><b>' + esc(D.SKILLS[k].name) + '</b><span>' + esc(D.SKILLS[k].desc) + '</span></li>').join('') + '</ul>';
  function mgrBox() {
    const cur = T.mgrOf(S);
    let h = '';
    if (cur) {
      const days = S.day - S.mgr.since;
      h += '<div class="mgrnow"><img src="' + icon(cur.icon) + '" alt=""><span class="mn2"><b>' + esc(cur.name) + '</b><small>' + esc(cur.role) + ' · ' + (days ? days + '일째' : '오늘부터') + ' · 하루 ' + wonS(S.mgr.pay) + '</small></span>' +
        '<button class="btn" data-act="fire">내보내기</button><span class="sks">' + cur.skills.map((k) => '<span class="tag sk">' + esc(D.SKILLS[k].name) + '</span>').join('') + '</span></div>';
    }
    h += D.MANAGERS.filter((m) => !(S.mgr && S.mgr.id === m.id)).map((m) => {
      const k = T.canHire(S, m.id);
      const btn = k.locked ? '<button class="btn" disabled>구독자 ' + kn(m.need) + '</button>' : '<button class="btn red" data-act="hire" data-arg="' + m.id + '"' + (k.ok ? '' : ' disabled') + '>' + wonS(m.fee) + '</button>';
      return '<div class="grow' + (k.locked ? ' off' : '') + '"><img src="' + icon(m.icon) + '" alt=""><span class="gn">' + esc(m.name) + ' · ' + esc(m.role) + '</span>' + btn +
        '<span class="gt">' + m.skills.map((x) => esc(D.SKILLS[x].name)).join(' · ') + ' — 하루 ' + wonS(m.pay) + '</span></div>';
    }).join('');
    return h + '<p class="cs" style="margin:4px 2px 0">매니저는 한 명만 둘 수 있다. 버튼에 적힌 건 계약금. 매일 일당이 나가고, 일당을 못 주면 그만둔다.</p>';
  }
  async function hireFlow(id) {
    if (busy || !S) return;
    const m = T.MGR_BY[id], k = T.canHire(S, id);
    if (!m) return;
    if (!k.ok) { toast(k.why); return; }
    busy = true;
    try {
      const old = T.mgrOf(S);
      openModal(mdl(band('', m.icon, m.name, m.role) + '<div class="mb"><p>' + esc(m.hello) + '</p>' + skillList(m.skills) +
        fxLines([{ label: '계약금', v: -1, text: won(m.fee) }, { label: '일당', v: -1, text: won(m.pay) }]) +
        (old ? '<p class="who" style="margin-top:10px">지금 매니저 ' + esc(old.name) + ja(old.name, '은') + ' 떠난다. 계약금은 돌려받지 못한다.</p>' : '') + '</div>',
        '<div class="two"><button class="btn wide" data-act="mok" data-arg="0">다음에</button><button class="btn red wide" data-act="mok" data-arg="1">고용한다</button></div>'));
      const yes = (await waitModal()) === '1'; closeModal();
      if (!yes) return;
      const r = T.hire(S, id);
      if (r.error) { toast(r.error); return; }
      save(); render(); renderSheet();
      toast(m.role + ' ' + m.name + ' 고용. 하루 ' + won(m.pay));
      say(LOOK[S.char].mgr); setMood('up');
    } finally { busy = false; }
  }
  async function fireFlow() {
    if (busy || !S || !S.mgr) return;
    const m = T.mgrOf(S);
    busy = true;
    try {
      openModal(mdl(band('down', m.icon, m.name + ' 내보내기', m.role) + '<div class="mb"><p>' + esc(m.name) + ja(m.name, '과') + ' 계약을 끝낼까? 일당은 더 나가지 않지만, 계약금은 돌려받지 못한다.</p></div>',
        '<div class="two"><button class="btn wide" data-act="mok" data-arg="0">같이 간다</button><button class="btn ink wide" data-act="mok" data-arg="1">내보낸다</button></div>'));
      const yes = (await waitModal()) === '1'; closeModal();
      if (!yes) return;
      T.fire(S); save(); render(); renderSheet();
      toast(m.name + ja(m.name, '과') + ' 계약을 끝냈다');
    } finally { busy = false; }
  }
  async function showMgrQuit(q) {
    openModal(mdl(band('down', q.icon, '매니저가 그만뒀다', q.role + ' ' + q.name) + '<div class="mb"><p>일당 줄 돈이 모자랐다. ' + esc(q.name) + ja(q.name, '이') + ' 짐을 싸서 나갔다. "돈 생기면 다시 불러 주세요..."</p></div>',
      '<button class="btn ink wide" data-act="mok">미안해...</button>'));
    setMood('down');
    await waitModal(); closeModal();
  }

  // 인맥: 만나 본 스트리머와 사이
  function matesBox() {
    const mt = T.mates(S), all = D.NPCS.filter((n) => n.char !== S.char).length;
    const ros = '<button class="btn wide rosb" data-act="people"><img src="' + icon('idcard') + '" alt="">방송인 목록 · ' + all + '명</button>';
    if (!mt.length) return '<div class="box"><h3>인맥</h3><p>아직 합방해 본 사람이 없다. 합방 제안이 오면 받아 보자.</p>' + ros + '</div>';
    return '<div class="box"><h3>인맥</h3><div class="mates">' + mt.map((m) => '<button class="mate" data-act="prof" data-arg="' + m.id + '"><span class="mava" style="--c:' + npcBg(m) + '">' + npcFace(m, 32) +
      '</span><span class="mn"><b>' + esc(m.name) + '</b><small>' + esc(m.channel) + ' · ' + esc(m.platName) + (m.duo ? ' · 합방 ' + m.duo + '번' : '') + '</small></span>' +
      '<span class="rl' + (m.rel >= 2 ? ' p' : m.rel < 0 ? ' m' : '') + '">' + esc(m.label) + '</span></button>').join('') + '</div>' +
      (S.flags.crew ? '<p style="margin-top:8px">크루 「떡상즈」 소속 · 모든 영상 조회수 ×' + T.TUNE.crewMult + '</p>' : '') + ros + '</div>';
  }
  // ── 방송인 프로필 ──
  const npcBg = (m) => m.char ? LOOK[m.char].c : 'var(--paper2)';
  // 동그란 얼굴: 주인공 캐릭터면 그 그림, 아니면 초상화, 둘 다 없으면 아이콘
  function npcFace(m, box) {
    if (m.char) return faceImg(m.char, box);
    if (m.img) return '<img class="pimg" src="' + pplImg(m.img) + '" alt=""' + pplErr(m) + '>';
    return '<img class="mi" src="' + icon(m.icon || 'mic') + '" alt="">';
  }
  const platTag = (id) => { const p = T.PLAT_BY[id]; return '<span class="tag pl" style="--pc:' + p.color + '">' + esc(p.short) + '</span>'; };
  function rosterHTML() {
    const list = T.roster(S);
    return mdl(band('mid', 'idcard', '방송인 목록', '아는 사람 ' + list.filter((m) => m.met).length + '/' + list.length + ' · 누르면 프로필') +
      '<div class="mb"><div class="ros">' + list.map((m) => '<button class="rrow' + (m.met ? '' : ' unmet') + '" data-act="mok" data-arg="' + m.id + '"><span class="mava" style="--c:' + npcBg(m) + '">' + npcFace(m, 32) + '</span>' +
        '<span class="mn"><b>' + esc(m.name) + (m.vt ? ' <span class="tag vt">버튜버</span>' : '') + '</b><small>' + esc(m.channel) + ' · ' + esc(m.cat) + '</small></span>' +
        '<span class="rr">' + platTag(m.plat) + '<span class="rl' + (m.rel >= 2 ? ' p' : m.rel < 0 ? ' m' : '') + '">' + esc(m.label) + '</span></span></button>').join('') + '</div>' +
      '<p class="disc">방송인은 모두 가상의 인물이다. 같은 플랫폼에서 방송하는 사람, 내가 버튜버면 버튜버끼리 더 자주 엮인다.</p></div>',
      '<button class="btn ink wide" data-act="mok" data-arg="">닫기</button>');
  }
  function profileHTML(id, back) {
    const m = T.roster(S).find((x) => x.id === id);
    if (!m) return null;
    const P = T.PLAT_BY[m.plat], pr = m.prof || {}, st = statOf(m.stat);
    const face = m.char ? '<span class="pfa" style="--c:' + npcBg(m) + '">' + faceImg(m.char, 112) + '</span>'
      : m.img ? '<span class="pfa"><img src="' + pplImg(m.img) + '" alt="' + esc(m.name) + '"' + pplErr(m) + '></span>' : '<span class="pfa"><img class="mi" src="' + icon(m.icon || 'mic') + '" alt=""></span>';
    return mdl('<div class="pfh" style="--pc:' + P.color + '">' + face + '<div class="pft"><p class="who">' + esc(pr.tag || '') + '</p><h2>' + esc(m.name) + '</h2><p class="pch">「' + esc(m.channel) + '」</p>' +
      '<p class="pk"><span class="pl2">' + esc(P.name) + '</span>' + (m.vt ? '<span class="vt2">버튜버</span>' : '') + '<span class="pn0">' + esc(m.cat) + '</span>' + (m.big ? '<span class="pn0">대형</span>' : '') + '</p></div></div>' +
      '<div class="mb">' + (pr.line ? '<p class="pline">“' + esc(pr.line) + '”</p>' : '') +
      '<div class="kpis k3"><div class="kpi"><small>' + esc(P.unit) + '</small><b>' + kn(m.subs) + '</b></div><div class="kpi"><small>사이</small><b>' + esc(m.label) + '</b></div><div class="kpi"><small>합방</small><b>' + m.duo + '번</b></div></div>' +
      (pr.bio ? '<p>' + esc(pr.bio) + '</p>' : '') +
      '<dl class="pdl">' + (m.gameTxt ? '<dt>주 종목</dt><dd>' + esc(m.gameTxt) + '</dd>' : '') + (pr.like ? '<dt>좋아하는 것</dt><dd>' + esc(pr.like) + '</dd>' : '') +
      (m.big ? '<dt>합방</dt><dd>먼저 연락이 와야 할 수 있다</dd>' : '<dt>합방하면</dt><dd>' + esc(st.name) + ' 판정' + (m.face ? ' · 얼굴이 나오는 합방' : '') + '</dd>') + '</dl>' +
      (m.noCollab ? '<p class="who">얼굴이 나와야 하는 합방이라 버튜버인 나와는 합방하지 않는다.</p>' : '') + '</div>',
      '<button class="btn ink wide" data-act="mok" data-arg="">' + (back ? '목록으로' : '닫기') + '</button>');
  }
  // first가 있으면 그 사람 프로필만 보고 닫는다. 없으면 목록 → 프로필 → 목록 …
  async function showPeople(first) {
    if (busy || !S) return;
    busy = true;
    try {
      let id = first || null;
      for (;;) {
        if (id) { const h = profileHTML(id, !first); if (h) { openModal(h); await waitModal(); closeModal(); } if (first) break; }
        openModal(rosterHTML());
        id = await waitModal(); closeModal();
        if (!id) break;
      }
    } finally { busy = false; }
  }

  // ── 생방송 플랫폼 ──
  // 분야 보정 한 줄: 게임 +15% · 토크 +5%
  function platCatsText(p) {
    return Object.keys(p.cats || {}).sort((a, b) => p.cats[b] - p.cats[a]).map((k) => { const v = Math.round((p.cats[k] - 1) * 100); return k + ' ' + (v >= 0 ? '+' : '−') + Math.abs(v) + '%'; }).join(' · ');
  }
  // 플랫폼 숫자: 좋으면 초록, 나쁘면 파랑, 보통이면 회색
  function platStats(p) {
    const out = [], add = (good, t) => out.push('<span class="' + (good == null ? 'pn0' : good ? 'pg' : 'pm') + '">' + esc(t) + '</span>');
    add(p.viral ? p.viral > 0 : null, '떡상 확률 ' + (p.viral ? (p.viral > 0 ? '+' : '−') + Math.round(Math.abs(p.viral) * 1000) / 10 + '%p' : '보통'));
    add(p.flop !== 1 ? p.flop < 1 : null, '떡락 확률 ' + (p.flop !== 1 ? '×' + p.flop : '보통'));
    add(p.dono !== 1 ? p.dono > 1 : null, p.cur + ' ' + (p.dono !== 1 ? '×' + p.dono : '보통'));
    add(p.conv !== 1 ? p.conv > 1 : null, '구독 전환 ' + (p.conv !== 1 ? '×' + p.conv : '보통'));
    Object.keys(p.cats || {}).sort((a, b) => p.cats[b] - p.cats[a]).forEach((k) => { const v = Math.round((p.cats[k] - 1) * 100); add(v > 0, k + ' ' + (v >= 0 ? '+' : '−') + Math.abs(v) + '%'); });
    return out.join('');
  }
  async function showPlats() {
    if (busy || !S) return;
    busy = true;
    try {
      const cur = S.plat;
      const cards = D.PLATFORMS.map((p) => {
        const here = p.id === cur, ex = D.CONTENT.filter((c) => c.plat === p.id), on = S.ptn && S.ptn[p.id];
        const right = here ? '<span class="cst ok">지금 여기</span>' : '<button class="btn ink" data-act="mok" data-arg="' + p.id + '">옮기기</button>';
        return '<div class="corp platc' + (here ? ' here' : '') + '" style="--pc:' + p.color + '"><span class="pdot">' + esc(p.short.charAt(0)) + '</span><div class="cn2"><b>' + esc(p.name) + '</b><small>' + esc(p.unit) + ' · 후원은 ' + esc(p.cur) + (S.platLive[p.id] ? ' · 라이브 ' + S.platLive[p.id] + '번' : '') + '</small></div>' + right +
          '<p class="ab">' + esc(p.about) + '</p><p class="pk">' + platStats(p) + '</p>' +
          (ex.length ? '<p class="tst">전용 방송: ' + ex.map((c) => esc(c.name)).join(' · ') + '</p>' : '') +
          (p.partner ? '<p class="tst' + (on ? ' pt' : '') + '">' + (on ? '✓ ' : '') + esc(p.partner.name) + ' — ' + esc(T.ptnText(p)) + (on ? '' : ' · 여기서 꾸준히 방송하면 제안이 온다') + '</p>' : '') + '</div>';
      }).join('');
      openModal(mdl(band('mid', 'monitor-wide', '생방송 플랫폼', '지금 ' + T.platOf(S).name) +
        '<div class="mb goals"><p>영상은 늘 유튜브 채널에 올라가고, 라이브만 어디서 켤지 고른다. 플랫폼마다 잘 되는 분야와 떡상·떡락 확률, 후원이 다르다. 옮기면 처음 라이브 세 번은 시청자가 덜 온다(×' + T.TUNE.platRamp.join(' → ×') + ').</p>' + cards +
        '<p class="disc">플랫폼 이름은 실제 서비스 이름을 빌렸지만, 수치와 성격은 전부 게임 속 설정이다. 해당 회사와는 아무 관계가 없다.</p></div>',
        '<button class="btn ink wide" data-act="mok" data-arg="">닫기</button>'));
      const ans = await waitModal(); closeModal();
      if (!ans || ans === cur) return;
      const r = T.switchPlat(S, ans);
      if (r.error) { toast(r.error); return; }
      save(); render(); renderSheet();
      toast('이제 라이브는 ' + r.plat.name + '에서 켠다');
      say('오늘부터 ' + r.plat.short + '에서 방송한다! 새 시청자들한테 인사부터 해야지.');
    } finally { busy = false; }
  }

  // ── 버튜버 ──
  function styleBox() {
    const P = T.platOf(S), A = T.avatarOf(S), pt = T.ptnOf(S);
    return '<div class="box"><h3>방송 방식</h3><p>' + (A ? '버튜버 · ' + esc(A.name) + ' (아바타 값 ' + A.look + '). 외모 스탯 대신 아바타 값이 들어간다.' : '얼굴 방송. 외모가 썸네일 클릭률과 얼굴이 나오는 콘텐츠에 들어간다.') +
      '<br>라이브는 ' + esc(P.name) + (pt ? ' · ' + esc(pt.name) : '') + ' · 상점과 방송하기 화면에서 바꿀 수 있다.</p></div>';
  }
  const vtUnlock = (lo, hi) => D.CONTENT.filter((c) => (c.vt && c.vt > lo && c.vt <= hi) || (c.vtNeed && c.vtNeed > lo && c.vtNeed <= hi));
  function vtShop() {
    const A = T.avatarOf(S);
    if (!A) {
      const loss = T.vtLoss(S), lost = Math.round(S.subs * loss);
      return D.AVATARS.slice(1).map((av) => {
        const k = T.canVt(S, av.tier);
        return '<div class="grow"><img src="' + icon(AV_ICON[av.tier]) + '" alt=""><span class="gn">' + esc(av.name) + '</span><button class="btn red" data-act="vt" data-arg="' + av.tier + '"' + (k.ok ? '' : ' disabled') + '>' + wonS(av.price) + '</button>' +
          '<span class="gt">' + esc(av.desc) + ' 아바타 값 ' + av.look + '</span></div>';
      }).join('') + '<p class="cs" style="margin:4px 2px 0">버튜버가 되면 외모 대신 아바타 값을 쓰고, 외모는 더 찍지 않아도 된다. 라이브 후원 ×' + T.TUNE.vtDono + ', ASMR 같은 버튜버 전용 방송이 열린다. 대신 뷰티는 못 하고 댄스는 3D부터, 일상 콘텐츠 품질 ×' + T.TUNE.vtDaily + '. 얼굴 보던 구독자 ' + pct(loss) + (lost ? '(지금 ' + kn(lost) + '명)' : '') + '가 떠난다.</p>';
    }
    const nx = D.AVATARS[A.tier + 1];
    let h = '<div class="mgrnow vtnow"><img src="' + icon(AV_ICON[A.tier]) + '" alt=""><span class="mn2"><b>' + esc(A.name) + '</b><small>' + (S.vt.agency && T.CORP_BY[S.vt.agency] ? esc(T.CORP_BY[S.vt.agency].name) + ' 지원 · ' : '') + '아바타 값 ' + A.look + ' · 라이브 후원 ×' + T.TUNE.vtDono + '</small></span></div>';
    if (nx) {
      const k = T.canVt(S, nx.tier), un = vtUnlock(A.tier, nx.tier);
      h += '<div class="grow"><img src="' + icon(AV_ICON[nx.tier]) + '" alt=""><span class="gn">' + esc(T.jo(nx.name, '으로')) + ' 바꾸기</span><button class="btn red" data-act="vt" data-arg="' + nx.tier + '"' + (k.ok ? '' : ' disabled') + '>' + wonS(nx.price) + '</button>' +
        '<span class="gt">' + esc(nx.desc) + ' 아바타 값 ' + A.look + ' → ' + nx.look + (un.length ? ' · 열림: ' + un.map((c) => esc(c.name)).join(', ') : '') + '</span></div>';
    } else h += '<p class="cs" style="margin:4px 2px 0">가장 좋은 아바타다.</p>';
    return h;
  }
  async function vtFlow(tier) {
    if (busy || !S) return;
    const A = D.AVATARS[+tier], k = T.canVt(S, +tier);
    if (!A) return;
    if (!k.ok) { toast(k.why); return; }
    busy = true;
    try {
      const first = !S.vt, lost = first ? Math.round(S.subs * T.vtLoss(S)) : 0, un = vtUnlock(first ? 0 : S.vt.tier, A.tier);
      const lines = [{ label: '아바타 값', v: 1, text: String(A.look) }, { label: '돈', v: -1, text: '-' + won(A.price) }];
      if (lost) lines.push({ label: '구독자', v: -1, text: '-' + lost.toLocaleString('ko-KR') });
      openModal(mdl(band('mid', AV_ICON[A.tier], first ? '버튜버 데뷔' : '아바타 바꾸기', A.name) + '<div class="mb"><p>' + esc(A.desc) + '</p>' +
        (first ? '<p>이제 얼굴 대신 아바타로 방송한다. 외모 스탯은 더 쓰지 않는다. 라이브 후원 ×' + T.TUNE.vtDono + '. 뷰티는 못 하고, 댄스 커버는 3D부터, 일상 콘텐츠 품질 ×' + T.TUNE.vtDaily + '.' + (lost ? ' 얼굴 보던 구독자 일부는 떠난다.' : '') + '</p>' : '') +
        (un.length ? '<p class="who">열리는 방송: ' + un.map((c) => esc(c.name)).join(' · ') + '</p>' : '') + fxLines(lines) + '</div>',
        '<div class="two"><button class="btn wide" data-act="mok" data-arg="0">다음에</button><button class="btn red wide" data-act="mok" data-arg="1">' + (first ? '데뷔한다' : '바꾼다') + '</button></div>'));
      const yes = (await waitModal()) === '1'; closeModal();
      if (!yes) return;
      const r = T.vtDebut(S, A.tier);
      if (r.error) { toast(r.error); return; }
      save(); render(); renderSheet();
      toast(first ? T.jo(A.name, '으로') + ' 버튜버 데뷔!' + (r.lost ? ' 구독자 −' + kn(r.lost) : '') : A.name + ' 완성!');
      say(first ? LOOK[S.char].vt : '움직임이 훨씬 자연스러워졌어!'); setMood('up');
    } finally { busy = false; }
  }
  // ── 게임 종목·티어 ──
  const tierChip = (gid, t) => '<span class="tier" style="--tc:' + D.TIERS[Math.max(0, t)].color + '">' + esc(T.tierName(gid, t)) + '</span>';
  const lpText = (e) => e.t >= T.topTier() ? '랭킹 ' + e.lp + '점' : 'LP ' + e.lp + '/' + T.TUNE.lpPromo;
  function gameBar() {
    const G = T.gameOf(S);
    if (!G) return '<div class="gbar"><img src="' + icon('gamepad') + '" alt=""><span class="pbt"><b>주 종목 · 아직 없음</b><small>롤·발로란트 같은 종목을 정하면 티어와 대회가 열린다. 그냥 게임 방송을 켜면 제일 잘하는 종목으로 시작한다.</small></span><span class="gbb"><button class="btn" data-act="games">정하기</button></span></div>';
    const e = S.tiers[G.id] || { t: 0, lp: 0 }, top = e.t >= T.topTier(), pk = T.tierText(e.t).slice(0, 3).join(' · ');
    return '<div class="gbar" style="--tc:' + D.TIERS[e.t].color + '"><img src="' + icon(G.icon) + '" alt=""><span class="pbt"><b>' + esc(G.short) + ' ' + tierChip(G.id, e.t) + (T.promoReady(S) ? ' <span class="tag regn">승급전 대기</span>' : '') + '</b>' +
      '<span class="lpb"><i style="width:' + (top ? 100 : Math.min(100, e.lp / T.TUNE.lpPromo * 100)) + '%"></i></span><small>' + lpText(e) + (pk ? ' · ' + esc(pk) : '') + '</small></span>' +
      '<span class="gbb"><button class="btn" data-act="games">종목</button><button class="btn" data-act="cups">대회</button></span></div>';
  }
  async function showGames() {
    if (busy || !S || T.inSchool(S)) return;
    busy = true;
    try {
      const cur = S.game, G0 = T.gameOf(S) || D.GAMES[0];
      const cards = D.GAMES.map((g) => {
        const e = S.tiers[g.id], here = g.id === cur, st = Object.keys(g.w).sort((a, b) => g.w[b] - g.w[a]).map((k) => statOf(k).name).join('·');
        const pl = Object.keys(g.plat || {}).map((p) => T.PLAT_BY[p].short + ' +' + Math.round((g.plat[p] - 1) * 100) + '%').join(' · ');
        const right = here ? '<span class="cst ok">주 종목</span>' : '<button class="btn ink" data-act="mok" data-arg="' + g.id + '">' + (e ? '주 종목으로' : '배치고사') + '</button>';
        const tline = e ? tierChip(g.id, e.t) + ' <small>' + lpText(e) + '</small>' : '<small>배치고사를 보면 ' + esc(T.tierName(g.id, T.placement(S, g.id))) + '쯤 받을 것 같다</small>';
        return '<div class="corp gamec' + (here ? ' here' : '') + '"><img src="' + icon(g.icon) + '" alt=""><div class="cn2"><b>' + esc(g.name) + '</b><small>' + st + ' · 내 실력 ' + T.gameSkill(S, g.id).toFixed(1) + '</small></div>' + right +
          '<p class="tline">' + tline + '</p><p class="ab">' + esc(g.about) + '</p>' + (pl ? '<p class="tst">라이브 궁합: ' + esc(pl) + '</p>' : '') + '</div>';
      }).join('');
      const tiers = D.TIERS.map((p, i) => '<li>' + '<span class="tier" style="--tc:' + p.color + '">' + esc(T.tierName(G0.id, i)) + '</span><span>' + esc(T.tierText(i).join(' · ') || '보정 없음') + (p.note ? ' · ' + esc(p.note) : '') + '</span></li>').join('');
      openModal(mdl(band('mid', 'gamepad', '게임 종목', cur ? '주 종목 ' + T.GAME_BY[cur].name : '주 종목을 정하자') +
        '<div class="mb goals"><p>게임 방송·시청자 참여 게임·멸망전·e스포츠 같이 보기는 주 종목으로 한다. 게임 방송은 종목마다 쓰는 스탯이 다르다. 랭크를 돌리면 LP가 쌓이고, ' + T.TUNE.lpPromo + '이 되면 바로 승급전이 열린다. 실력이 티어보다 높을수록 LP가 빨리 오른다.</p>' + cards +
        '<div class="box"><h3>티어 능력 (주 종목 게임 콘텐츠에 붙는다)</h3><ul class="tierl">' + tiers + '</ul><p style="margin-top:6px">티어는 종목마다 따로 쌓인다. 처음 하는 종목은 배치고사로 시작 티어가 정해진다(최대 플래티넘). 위 두 티어 이름은 종목마다 다르다.</p></div>' +
        '<p class="disc">게임 이름만 빌렸다. 티어 구간과 수치, 대회는 전부 게임 속 설정이고, 해당 회사와는 아무 관계가 없다.</p></div>',
        '<button class="btn ink wide" data-act="mok" data-arg="">닫기</button>'));
      const ans = await waitModal(); closeModal();
      if (!ans || ans === cur) return;
      const r = T.setGame(S, ans);
      if (r.error) { toast(r.error); return; }
      save(); render(); renderSheet();
      const tn = T.tierName(r.game.id, r.tier);
      toast(r.first ? r.game.short + ' 배치고사 결과: ' + tn : '주 종목: ' + r.game.short + ' · ' + tn);
      say(r.first ? r.game.short + ' 시작! ' + tn + '부터 올라가 보자.' : '오늘부터 ' + r.game.short + ' 판다!');
    } finally { busy = false; }
  }

  // ── 대회 ──
  const PRIZE_TXT = ['우승', '준우승', '4강', '8강'];
  const CUP_ORDER = { today: 0, open: 1, signed: 2, soon: 3, locked: 4, none: 5 };
  const pledgeTxt = (p) => p === 'share' ? '우승하면 상금 절반 구독자 나눔' : p === 'penalty' ? '우승 못 하면 벌칙 방송' : '';
  function cupChip() {
    if (!S || T.inSchool(S)) return '';
    const nx = T.cupNext(S);
    if (nx) return '<button class="buff cupb' + (nx.left === 0 ? ' on' : '') + '" data-act="cups">' + (nx.left === 0 ? '오늘 ' + esc(nx.K.name) : esc(nx.K.name) + ' D-' + nx.left) + '</button>';
    const op = T.openCups(S);
    return op.length ? '<button class="buff cupb new" data-act="cups">' + esc(op[0].name) + ' 신청 중</button>' : '';
  }
  // 방송하기 화면 맨 위: 오늘 출전할 대회, 아니면 신청 받는 대회
  function cupCard() {
    const K = T.cupToday(S);
    if (K) {
      const sg = S.cups.signed[K.id];
      return '<div class="cupc today"><img src="' + icon('trophy') + '" alt=""><span class="pbt"><b>오늘 ' + esc(K.name) + ' 출전!</b><small>' + (sg.pledge ? '공약: ' + pledgeTxt(sg.pledge) + ' · ' : '') + '컨디션 −' + (K.cost || T.TUNE.cupCost) + ' · 다른 걸 하면 불참</small></span><button class="btn red" data-act="cup" data-arg="' + K.id + '">출전</button></div>';
    }
    const op = T.openCups(S);
    if (!op.length) return '';
    const st = T.cupState(S, op[0]);
    return '<div class="cupc"><img src="' + icon('trophy') + '" alt=""><span class="pbt"><b>' + esc(op[0].name) + ' 신청 받는 중</b><small>' + st.day + '일차 · 우승 상금 ' + wonS(op[0].prize[0]) + (op.length > 1 ? ' · 그 밖에 ' + (op.length - 1) + '개' : '') + '</small></span><button class="btn" data-act="cups">보기</button></div>';
  }
  function cupRow(c) {
    const K = c.K, host = K.host ? T.PLAT_BY[K.host] : null;
    const right = c.state === 'today' ? '<button class="btn red" data-act="mok" data-arg="play:' + K.id + '">출전</button>'
      : c.state === 'signed' ? '<span class="cst ok">신청 완료 · D-' + c.left + '</span>'
      : c.state === 'open' ? '<button class="btn ink" data-act="mok" data-arg="sign:' + K.id + '">신청</button>'
      : c.state === 'soon' ? '<span class="cst w">' + c.opens + '일차부터 신청</span>'
      : c.state === 'locked' ? '<span class="cst lk">조건 부족</span>' : '<span class="cst lk">이번엔 끝</span>';
    const when = c.day ? c.day + '일차' + (c.left > 0 ? ' · D-' + c.left : ' · 오늘') : '남은 대회 없음';
    const games = K.stat ? T.statName(K.stat) + ' 대결' : K.games ? K.games.map((id) => T.GAME_BY[id].short).join('·') : '종목 자유';
    return '<div class="corp cupr ' + c.state + '"' + (host ? ' style="--pc:' + host.color + '"' : '') + '><img src="' + icon(K.icon) + '" alt=""><div class="cn2"><b>' + esc(K.name) + '</b><small>' + esc(when + ' · ' + games + (K.team ? ' · 팀전' : ' · 개인전')) + '</small></div>' + right +
      '<p class="ab">' + esc(K.about) + '</p>' +
      '<div class="needs">' + (host ? '<span class="hostc">' + esc(host.short) + ' 주최</span>' : '') + c.needs.map(needChip).join('') + '</div>' +
      '<p class="pk"><span class="pg">' + esc(K.prize.map((p, i) => PRIZE_TXT[i] + ' ' + wonS(p)).join(' · ')) + '</span><span class="pn0">구독자 보상 ×' + K.fame + (K.stat ? ' · 입상하면 ' + T.TUNE.hypeDays + '일 동안 ' + esc(T.statName(K.stat)) + ' 콘텐츠 떡상 +' + T.TUNE.hype.map((x) => Math.round(x * 1000) / 10).join('/') + '%p' : '') + (host ? ' · ' + esc(host.short) + '에서 방송 중이면 ×' + T.TUNE.cupHost : '') + '</span></p>' +
      (c.sg ? '<p class="tst ok">' + (c.sg.pledge ? '공약: ' + pledgeTxt(c.sg.pledge) : '공약 없음') + (c.sg.mate && T.NPC_BY[c.sg.mate] ? ' · 팀원 ' + esc(T.NPC_BY[c.sg.mate].name) : '') + '</p>' : '') + '</div>';
  }
  async function showCups() {
    if (busy || !S || T.inSchool(S)) return;
    busy = true;
    let play = null;
    try {
      for (;;) {
        const list = T.cupList(S).sort((a, b) => (CUP_ORDER[a.state] - CUP_ORDER[b.state]) || ((a.day || 999) - (b.day || 999)));
        const G = T.gameOf(S), hist = S.cups.hist.slice(0, 5);
        openModal(mdl(band('mid', 'trophy', '대회', G ? '주 종목 ' + G.short + ' · ' + T.tierName(G.id, T.tierOf(S)) : '주 종목 없음') +
          '<div class="mb goals"><p>대회는 정해진 날에 열린다. 열흘 전부터 하루 전까지 신청하고, 그날 방송하기 화면에서 출전한다(하루를 쓴다). 라운드마다 주사위 + 게임 실력÷' + T.TUNE.cupSkill + ' + 티어·팀워크 보너스가 목표 이상이면 이긴다. 팀원은 사이 좋은 방송인이 들어온다. 신청하고 안 나가면 구독자와 멘탈이 깎인다.</p>' +
          '<h3 class="cuph">게임 대회</h3>' + list.filter((c) => !c.K.stat).map(cupRow).join('') +
          '<h3 class="cuph">스탯 대회 <small>개인전 · 주 종목 없어도 됨</small></h3><p>스탯 하나로 겨룬다. 라운드 보너스는 그 스탯÷' + T.TUNE.cupSkill + '(만렙 칭호가 있으면 +' + T.TUNE.maxCup + '). 입상하면 며칠 동안 그 스탯 콘텐츠의 떡상 확률이 오른다.</p>' + list.filter((c) => c.K.stat).map(cupRow).join('') +
          (hist.length ? '<div class="box"><h3>대회 기록</h3><p>' + hist.map((h) => h.day + '일차 ' + esc(h.name) + ' — <b>' + esc(h.label) + '</b>' + (h.prize ? ' ' + wonS(h.prize) : '')).join('<br>') + '</p></div>' : '') +
          '<p class="disc">게임 대회 이름은 플랫폼 이름을 빌렸고, 스탯 대회는 지어낸 대회다. 날짜·상금·규칙은 전부 게임 속 설정이며 해당 회사와는 아무 관계가 없다.</p></div>',
          '<button class="btn ink wide" data-act="mok" data-arg="">닫기</button>'));
        const ans = await waitModal(); closeModal();
        if (!ans) break;
        const i = ans.indexOf(':'), kind = ans.slice(0, i), id = ans.slice(i + 1);
        if (kind === 'play') { play = id; break; }
        if (kind === 'sign') {
          const r = T.signCup(S, id);
          if (r.error) toast(r.error);
          else { save(); render(); renderSheet(); toast(r.K.name + ' 신청 완료 · ' + r.day + '일차'); say(r.K.name + ' 나간다! 연습해야지.'); }
        }
      }
    } finally { busy = false; }
    if (play) act('cup', play);
  }
  // 출전 결과: 라운드마다 주사위를 하나씩 굴린다
  async function showCup(r) {
    const K = r.K, G = r.game;
    const who = r.stat ? T.statName(r.stat) + ' ' + S.stats[r.stat] + ' · 개인전' : G.short + ' · ' + T.tierName(G.id, r.tier) + (r.team.length ? ' · 팀원 ' + r.team.map((m) => m.name).join(', ') : r.teamPlay ? ' · 팀원 없이' : ' · 개인전');
    const bon = r.bonus.filter((b) => b.v).map((b) => esc(b.label) + ' ' + (b.v > 0 ? '+' : '−') + Math.abs(b.v)).join(' · ');
    const rows = r.rounds.map((x, i) => '<div class="rnd" id="rnd' + i + '"' + (RM ? '' : ' style="visibility:hidden"') + '>' + d20SVG(RM ? x.d : '?', false, 'rd' + i) +
      '<div><div class="rn">' + esc(x.name) + ' <small>vs ' + esc(x.foe) + '</small></div><div class="calc">주사위 ' + x.d + ' + 보너스 ' + x.mod + ' = ' + x.total + ' · 목표 ' + x.dc + '</div></div>' +
      '<b class="rr2 ' + (x.ok ? 'ok' : 'no') + '">' + (x.ok ? (x.crit === 'crit' ? '완승' : '승') : (x.crit === 'fumble' ? '완패' : '패')) + '</b></div>').join('');
    const big = r.place === 1 ? '우승' : r.place === 2 ? '준우승' : r.place ? r.label : '탈락';
    const text = r.place === 1 ? '마지막 라운드까지 다 이겼다. 트로피를 들어 올리자 채팅창이 폭발했다.' : r.place === 2 ? '결승에서 아깝게 졌다. 그래도 여기까지 온 게 어디야.'
      : r.place ? r.label + '까지 올라갔다. 다음엔 더 위로.' : r.label + '. 긴장해서 몸이 굳었다. 그래도 큰 무대 경험은 남았다.';
    openModal(mdl(band(r.place && r.place <= 2 ? 'up' : r.place ? 'mid' : 'down', 'trophy', K.name, who) +
      '<div class="mb"><p class="who">보너스 ' + (r.mod >= 0 ? '+' : '−') + Math.abs(r.mod) + (bon ? ' (' + bon + ')' : '') + '</p><div class="rnds">' + rows + '</div>' +
      '<div id="evres"' + (RM ? '' : ' style="visibility:hidden"') + '><div class="grade"><b>' + esc(big) + '</b><span>' + (r.prize ? '상금 ' + wonS(r.prize) : '상금 없음') + '</span></div><p>' + esc(text) + '</p>' +
      r.story.map((t) => '<p class="quote">' + esc(t) + '</p>').join('') + fxLines(r.lines) + '</div></div>',
      '<button class="btn ink wide" data-act="mok" id="evok"' + (RM ? '' : ' disabled') + '>확인</button>'));
    if (!RM) {
      for (let i = 0; i < r.rounds.length; i++) {
        const row = $('rnd' + i), n = $('rd' + i);
        if (!row || !n) break;
        const calc = row.querySelector('.calc'), res = row.querySelector('.rr2'), die = row.querySelector('.d20');
        calc.style.visibility = 'hidden'; res.style.visibility = 'hidden'; row.style.visibility = '';
        die.classList.remove('spin'); void die.getBoundingClientRect(); die.classList.add('spin');
        row.scrollIntoView({ block: 'nearest' });
        for (let k = 0; k < 8; k++) { n.textContent = 1 + Math.floor(Math.random() * 20); await sleep(80); }
        n.textContent = r.rounds[i].d; calc.style.visibility = ''; res.style.visibility = '';
        await sleep(450);
      }
      const ev = $('evres'); if (ev) { ev.style.visibility = ''; ev.scrollIntoView({ block: 'nearest' }); }
      const ok = $('evok'); if (ok) { ok.disabled = false; ok.focus({ preventScroll: true }); }
    }
    setMood(S.mood); render();
    await waitModal(); closeModal();
  }
  // 대회 날인데 다른 걸 하려고 할 때
  async function askCup(K, what) {
    openModal(mdl(band('mid', 'trophy', '오늘은 ' + K.name + '!', '신청해 둔 대회 날') + '<div class="mb"><p>오늘 출전하기로 했다. 다른 걸 하면 불참이 되고, 기다리던 시청자들이 실망한다.</p><div class="choices">' +
      '<button class="choice" data-act="mok" data-arg="cup"><b>출전하러 간다</b><small>하루를 쓴다 · 컨디션 −' + (K.cost || T.TUNE.cupCost) + '</small></button>' +
      '<button class="choice" data-act="mok" data-arg="skip"><b>안 나가고 ' + esc(what) + '</b><small>불참 · 구독자 −' + pct(T.TUNE.cupNoShow) + ' · 멘탈 −8</small></button>' +
      '<button class="choice" data-act="mok" data-arg=""><b>돌아가기</b><small>아직 정하지 않는다</small></button></div></div>'));
    const a = await waitModal(); closeModal();
    return a;
  }
  function gameBox() {
    const ids = Object.keys(S.tiers || {}).filter((id) => T.GAME_BY[id]), G = T.gameOf(S);
    if (!ids.length) return '<div class="box"><h3>게임 · 주 종목 없음</h3><p>게임 방송을 켜면 제일 잘하는 종목으로 시작한다. 직접 고를 수도 있다.</p><button class="btn wide rosb" data-act="games">종목 보기</button></div>';
    const t = T.tierOf(S);
    return '<div class="box"><h3>게임 · 주 종목 ' + esc(G ? G.short : '없음') + '</h3>' + ids.map((id) => {
      const e = S.tiers[id], g = T.GAME_BY[id];
      return '<div class="gtr"><span class="mxn">' + esc(g.short) + (id === S.game ? '<span class="tag reg">주</span>' : '') + '</span>' + tierChip(id, e.t) + '<b>' + esc(lpText(e)) + '</b></div>';
    }).join('') +
      (G ? '<p style="margin-top:6px">' + esc(T.tierName(G.id, t)) + ' 능력: ' + esc(T.tierText(t).join(' · ') || '보정 없음') + '</p>' : '') +
      '<p>대회 ' + (S.counts.cup || 0) + '번 출전' + (S.counts.cupWin ? ' · 우승 ' + S.counts.cupWin + '번' : '') + (S.cups.prize ? ' · 상금 ' + wonS(S.cups.prize) : '') + '</p>' +
      '<div class="two" style="margin-top:8px"><button class="btn" data-act="games">종목</button><button class="btn" data-act="cups">대회</button></div></div>';
  }

  // 채널 구성: 어떤 콘텐츠를 얼마나 올렸나, 정규는 무엇인가
  function mixBox() {
    const mx = T.mix(S).slice(0, 5);
    if (!mx.length) return '';
    return '<div class="box"><h3>채널 구성</h3>' + mx.map((m) => {
      const c = T.CONTENT_BY[m.cid], pc = Math.round(m.share * 100);
      return '<div class="mixr"><span class="mxn">' + esc(c.name) + (m.regular ? '<span class="tag reg">정규</span>' : '') + '</span><span class="bar"><i style="width:' + pc + '%;background:' + (CAT_COLOR[c.cat] || '#888') + '"></i></span><b>' + pc + '%</b></div>';
    }).join('') + '<p style="margin-top:8px">한 콘텐츠가 채널 영상의 ' + pct(T.TUNE.regShare) + ' 이상(' + T.TUNE.regMin + '편 이상)이면 정규 콘텐츠가 된다. 정규는 식상하지 않고 떡락도 덜하다. 대신 떡상과 새 구독이 조금 줄어든다. ' + pct(T.TUNE.regDrop) + ' 밑으로 떨어지면 빠진다.</p></div>';
  }
  function gearEffect(slot, lv) {
    if (slot === 'room') return '모든 콘텐츠 품질 +' + Math.round((D.ROOM_BONUS[lv] - D.ROOM_BONUS[lv - 1]) * 100) + '%, 휴식 회복 ×' + D.ROOM_REST[lv] + ', 최대 컨디션 +8';
    if (slot === 'staff') return '컨디션 소모 ×' + D.STAFF_COST[lv] + ', 품질 +' + Math.round((D.STAFF_Q[lv] - D.STAFF_Q[lv - 1]) * 100) + '%';
    const cats = [...new Set(D.CONTENT.filter((c) => c.gear === slot).map((c) => c.cat))].join('·');
    return cats + ' 콘텐츠 품질 +' + Math.round((D.GEAR_BONUS[lv] - D.GEAR_BONUS[lv - 1]) * 100) + '%';
  }
  const MAXV = T.TUNE.statMax;
  function allocZone() {
    return '<div class="left"><span>남은 포인트</span><span class="num">' + S.points + '</span></div><div class="alloc">' + D.STATS.map((st) => {
      const A = st.id === 'look' ? T.avatarOf(S) : null, v = A ? A.look : S.stats[st.id], nm = A ? '아바타' : st.name;
      return '<div class="srow' + (A ? ' avr' : '') + '" style="--sc:' + st.color + '"><span class="sn">' + nm + '</span><span class="bar" style="--c:' + st.color + '"><i style="width:' + Math.min(100, v / 50 * 100) + '%"></i></span><span class="sv">' + v + '</span>' +
        '<button class="pm' + (!A && v >= MAXV ? ' mx' : '') + '" data-act="plus" data-arg="' + st.id + '" aria-label="' + nm + (!A && v >= MAXV ? ' 만렙' : ' 올리기') + '"' + (S.points > 0 && !A && v < MAXV ? '' : ' disabled') + '>' + (!A && v >= MAXV ? 'MAX' : '+') + '</button><p>' + (!A && T.isMax(S, st.id) ? '<span class="tag mx">만렙 · ' + esc(D.MAXSTAT[st.id].title) + '</span> ' : '') + esc(A ? A.name + '. 버튜버라 외모 대신 이 값이 들어간다. 외모는 찍지 않아도 되고, 아바타를 바꾸면 오른다.' : st.desc) + '</p></div>';
    }).join('') + '</div>';
  }
  const lvLabel = () => S.points ? S.points + '개는 나중에 찍기' : '다 찍었다';
  function refreshAlloc() {
    const a = document.activeElement, keep = a && a.dataset && a.dataset.act === 'plus' ? a.dataset.arg : null;
    document.querySelectorAll('#alloc-zone').forEach((z) => { z.innerHTML = allocZone(); });
    const done = document.getElementById('lvdone'); if (done) done.textContent = lvLabel();
    if (keep) { const b = document.querySelector('#alloc-zone [data-act=plus][data-arg="' + keep + '"]:not(:disabled)') || done; b && b.focus({ preventScroll: true }); }
    render(); save();
  }
  let chartRO = null;
  function chart(fig, hist) {
    const svg = fig.querySelector('svg');
    const draw = () => {
      const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
      const n = hist.length, max = Math.max(10, ...hist) * 1.12;
      const x = (i) => 10 + (W - 20) * (n > 1 ? i / (n - 1) : 0), y = (v) => H - 10 - (H - 46) * v / max;
      const pts = hist.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ');
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.innerHTML = '<line x1="10" x2="' + (W - 10) + '" y1="' + (H - 10) + '" y2="' + (H - 10) + '" stroke="#dedae4" stroke-width="2"/>' +
        '<polygon points="' + x(0) + ',' + (H - 10) + ' ' + pts + ' ' + x(n - 1) + ',' + (H - 10) + '" fill="#ff335522"/>' +
        '<polyline points="' + pts + '" fill="none" stroke="#ff3355" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<circle cx="' + x(n - 1) + '" cy="' + y(hist[n - 1]) + '" r="5" fill="#ff3355" stroke="#16141b" stroke-width="2"/>';
    };
    draw();
    if (window.ResizeObserver) { if (chartRO) chartRO.disconnect(); chartRO = new ResizeObserver(draw); chartRO.observe(svg); }
  }

  // ── 모달 ──
  // 카드 = 스크롤되는 본문 + 늘 보이는 버튼 줄. 화면이 작아도 다음으로 넘어가는 버튼은 가려지지 않는다.
  const mdl = (body, foot) => '<div class="mscroll">' + body + '</div>' + (foot ? '<div class="mfoot">' + foot + '</div>' : '');
  let modalRO = null;
  function openModal(html) {
    const m = $('modal-in');
    if (modalRO) { modalRO.disconnect(); modalRO = null; }
    m.innerHTML = html; m.classList.remove('more'); $('modal').hidden = false;
    const sc = m.querySelector('.mscroll');
    if (sc) {
      sc.scrollTop = 0;
      // 아래에 더 있으면 버튼 줄 위에 흐림과 선을 깐다
      const upd = () => m.classList.toggle('more', sc.scrollHeight - sc.scrollTop - sc.clientHeight > 4);
      sc.addEventListener('scroll', upd, { passive: true });
      if (window.ResizeObserver) { modalRO = new ResizeObserver(upd); modalRO.observe(sc); [...sc.children].forEach((c) => modalRO.observe(c)); }
      upd();
    }
    const b = m.querySelector('button:not(:disabled)'); b && b.focus({ preventScroll: true });
  }
  function closeModal() { if (modalRO) { modalRO.disconnect(); modalRO = null; } $('modal').hidden = true; $('modal-in').innerHTML = ''; }
  const waitModal = () => new Promise((r) => { modalResolve = r; });
  function fxLines(lines) {
    if (!lines || !lines.length) return '';
    return '<div class="fxl">' + lines.map((l) => '<span class="' + (l.v > 0 ? 'p' : l.v < 0 ? 'm' : '') + '">' + esc(l.label) + ' <b>' + esc(l.text) + '</b></span>').join('') + '</div>';
  }
  // npc가 있으면 아이콘 자리에 그 사람 얼굴(그림이 있는 캐릭터)이나 그 사람 아이콘
  const band = (tone, ic, title, who, npc) => '<div class="band ' + (tone || '') + '">' +
    (npc && npc.char ? '<span class="ic face" style="--c:' + LOOK[npc.char].c + '">' + faceImg(npc.char, 52) + '</span>'
      : npc && npc.img ? '<span class="ic face pimg"><img src="' + pplImg(npc.img) + '" alt=""' + pplErr(npc) + '></span>'
      : '<span class="ic"><img src="' + icon((npc && npc.icon) || ic) + '" alt=""></span>') +
    '<div><h2>' + esc(title) + '</h2>' + (who ? '<div class="who">' + esc(who) + '</div>' : '') + '</div></div>';

  async function showUpload(rec) {
    const c = T.CONTENT_BY[rec.cid], P = rec.plat ? T.PLAT_BY[rec.plat] : null;
    const dur = rec.live ? '다시보기 ' + (1 + rec.cost % 3) + ':' + String(10 + rec.views % 50).padStart(2, '0') + ':' + String(rec.views % 60).padStart(2, '0') : (c.id === 'shorts' ? '0:' + (20 + rec.views % 40) : (6 + rec.cost % 14) + ':' + String(rec.views % 60).padStart(2, '0'));
    const notes = [];
    if (rec.trend) notes.push('유행 분야 보너스');
    if (rec.ramp) notes.push(P.short + ' 적응 중 · 시청자 ×' + rec.ramp);
    if (rec.buff && rec.buff !== 1) notes.push('효과 ×' + Math.round(rec.buff * 100) / 100);
    if (rec.fatigue) notes.push('식상함 −' + rec.fatigue + '%');
    if (rec.regular) notes.push('정규 콘텐츠라 식상함 없음');
    if (rec.viral) notes.push('알고리즘이 이 영상을 밀어 줬다');
    if (rec.flop) notes.push('추천에 거의 안 걸렸다');
    if (rec.saved) notes.push(rec.mgr + ja(rec.mgr, '이') + ' 올리기 전에 썸네일을 바꿔서 떡락을 막았다');
    if (rec.cleaned) notes.push(rec.mgr + ja(rec.mgr, '이') + ' 악플 ' + rec.cleaned + '개를 지웠다');
    if (rec.placed != null && rec.game) notes.push(T.GAME_BY[rec.game].short + ' 배치고사 결과 ' + T.tierName(rec.game, rec.placed));
    if (rec.lp && rec.game) notes.push(T.GAME_BY[rec.game].short + ' LP ' + (rec.lp.d >= 0 ? '+' : '−') + Math.abs(rec.lp.d) + (rec.lp.ready ? ' · 승급전 열림!' : rec.lp.t >= T.topTier() ? ' · 랭킹 ' + rec.lp.lp + '점' : ' (' + rec.lp.lp + '/' + T.TUNE.lpPromo + ')'));
    const body = '<div class="thumb' + (rec.flop ? ' flop' : '') + '" style="--tc:' + (CAT_COLOR[c.cat] || '#888') + '">' +
      '<img class="tc" src="' + charImg(S.char) + '" alt=""><img class="ti" src="' + icon(c.icon) + '" alt=""><span class="tt">' + esc(rec.thumb) + '</span>' +
      '<span class="dur">' + dur + '</span>' +
      (rec.viral ? '<span class="stamp up">떡상</span>' : rec.flop ? '<span class="stamp down">떡락</span>' : '') + '</div>' +
      '<div class="mb"><div><div class="vt">' + esc(rec.title) + '</div><div class="vm">' + (P ? '<span class="pchip" style="--pc:' + P.color + '">' + esc(P.short) + ' 라이브</span> ' : '') + (rec.game ? tierChip(rec.game, rec.tier) + ' ' : '') + esc(S.channel) + ' · 조회수 <b id="vc">0</b>회 · 좋아요 ' + kn(rec.likes) + '</div></div>' +
      '<div class="kpis"><div class="kpi ' + (rec.gained > 0 ? 'p' : '') + '"><small>구독자</small><b>+' + kn(rec.gained) + '</b></div>' +
      '<div class="kpi"><small>' + (rec.dono ? '광고+' + (P ? P.cur : '후원') : '수익') + '</small><b>' + (S.monetized || rec.dono ? wonS(rec.money) : '—') + '</b></div>' +
      '<div class="kpi"><small>완성도</small><b>' + rec.stars + '/5</b></div><div class="kpi"><small>경험치</small><b>+' + rec.exp + '</b></div></div>' +
      (notes.length ? '<p class="quote">' + notes.map(esc).join(' · ') + (S.monetized ? '' : ' · 광고 수익은 구독자 1,000명부터') + '</p>' : (S.monetized ? '' : '<p class="quote">광고 수익은 구독자 1,000명부터</p>')) +
      '<ul class="cmts">' + rec.comments.map((m) => m.pinned
        ? '<li class="cmt pin"><span class="av face" style="background:' + LOOK[S.char].c + '">' + faceImg(S.char, 34) + '</span><div><b>' + esc(m.nick) + '</b><span class="pinl">고정됨</span><p>' + esc(m.text) + '</p><small>좋아요 ' + kn(m.likes) + ' · 매니저 ' + esc(m.by) + ja(m.by, '이') + ' 고정</small></div></li>'
        : '<li class="cmt"><span class="av" style="background:' + avColor(m.nick) + '">' + esc(m.nick.charAt(0)) + '</span><div><b>' + esc(m.nick) + '</b><p>' + esc(m.text) + '</p><small>좋아요 ' + kn(m.likes) + '</small></div></li>').join('') + '</ul></div>';
    openModal(mdl(body, '<button class="btn ink wide" data-act="mok">확인</button>'));
    countUp($('vc'), rec.views, 900);
    await waitModal(); closeModal();
  }
  function avColor(nick) { let h = 0; for (let i = 0; i < nick.length; i++) h = (h * 31 + nick.charCodeAt(i)) >>> 0; return ['#ff7a59', '#3f7cff', '#f5a524', '#12b5a6', '#9b5cf6', '#ff5d8f', '#5b5663'][h % 7]; }
  function countUp(el, to, dur) {
    if (!el) return; if (RM) { el.textContent = to.toLocaleString('ko-KR'); return; }
    const t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e).toLocaleString('ko-KR'); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  function d20SVG(n, spin, id) {
    return '<svg class="d20' + (spin && !RM ? ' spin' : '') + '" viewBox="0 0 100 100" role="img" aria-label="20면체 주사위 ' + n + '"><polygon points="50,3 92,27 92,73 50,97 8,73 8,27" fill="#fff" stroke="#16141b" stroke-width="4" stroke-linejoin="round"/>' +
      '<polygon points="50,24 77,70 23,70" fill="#ffd23f" stroke="#16141b" stroke-width="3" stroke-linejoin="round"/><path d="M50 3L50 24M92 27L77 70M8 27L23 70M50 97L23 70M50 97L77 70M92 73L77 70M8 73L23 70M92 27L50 24M8 27L50 24" stroke="#16141b" stroke-width="2.5" fill="none"/>' +
      '<text x="50" y="61" text-anchor="middle" font-family="Black Han Sans, sans-serif" font-size="21" fill="#16141b" id="' + (id || 'd20n') + '">' + n + '</text></svg>';
  }
  async function showEvent(ev) {
    const head = band(ev.tone, ev.icon, ev.title, ev.who, ev.npc);
    if (!ev.choices) {
      const res = T.resolve(S, ev, 0);
      openModal(mdl(band(res.tone, ev.icon, ev.title, ev.who, ev.npc) + '<div class="mb"><p>' + esc(ev.text) + '</p>' + fxLines(res.lines) + '</div>', '<button class="btn ink wide" data-act="mok">확인</button>'));
      setMood(S.mood); render();
      await waitModal(); closeModal(); return res;
    }
    openModal(mdl(head + '<div class="mb"><p>' + esc(ev.text) + '</p><div class="choices">' + ev.choices.map((c, i) => {
      const poor = c.cost && S.money < c.cost;
      let sub;
      if (c.check) { const ch = T.chance(S, c.check, ev), st = statOf(c.check.stat); sub = '<i style="--sc:' + st.color + '"></i>' + st.name + ' 판정 · 성공 ' + Math.round(ch.p * 100) + '%' + (ch.bonus ? ' · 매니저 +' + ch.bonus : ''); }
      else if (c.coin) sub = '운에 맡긴다 · ' + Math.round(c.coin * 100) + '%';
      else sub = '바로 결정';
      if (c.cost) sub += ' · ' + won(c.cost) + (poor ? ' (돈이 모자라다)' : '');
      return '<button class="choice" data-act="mok" data-arg="' + i + '"' + (poor ? ' disabled' : '') + '><b>' + esc(c.label) + '</b><small>' + sub + '</small></button>';
    }).join('') + '</div></div>'));
    const idx = +(await waitModal());
    const ch = ev.choices[idx], res = T.resolve(S, ev, idx);
    let roll = '';
    if (res.dice) {
      const d = res.dice, st = statOf(d.stat);
      roll = '<div class="roll">' + d20SVG(RM ? d.d : '?', true) + '<div><div class="calc">주사위 ' + d.d + ' + ' + st.name + ' 보너스 ' + d.mod + (d.bonus ? ' + 매니저 ' + d.bonus : '') + ' = ' + d.total + ' · 목표 ' + d.dc + '</div>' +
        '<div class="res ' + (res.ok ? 'ok' : 'no') + '">' + (res.ok ? '성공' : '실패') + (res.crit === 'crit' ? '<span class="crit">대성공 효과 ×1.5</span>' : res.crit === 'fumble' ? '<span class="crit">대실패 효과 ×1.5</span>' : '') + '</div></div></div>';
    }
    const spin = res.dice && !RM;
    openModal(mdl(band(res.tone, ev.icon, ev.title, ev.who, ev.npc) + '<div class="mb"><p class="who">선택: ' + esc(ch.label) + '</p>' + roll +
      '<div id="evres"' + (spin ? ' style="visibility:hidden"' : '') + '><p>' + esc(res.text || '') + '</p>' + (res.lines.length ? '<div style="height:10px"></div>' + fxLines(res.lines) : '') + '</div></div>',
      '<button class="btn ink wide" data-act="mok" id="evok"' + (spin ? ' disabled' : '') + '>확인</button>'));
    if (spin) {
      const n = $('d20n'), calc = document.querySelector('.roll .calc'), rr = document.querySelector('.roll .res');
      calc.style.visibility = 'hidden'; rr.style.visibility = 'hidden';
      for (let i = 0; i < 9; i++) { n.textContent = 1 + Math.floor(Math.random() * 20); await sleep(85); }
      n.textContent = res.dice.d; calc.style.visibility = ''; rr.style.visibility = '';
      const r2 = $('evres'); if (r2) r2.style.visibility = '';
      const ok = $('evok'); if (ok) { ok.disabled = false; ok.focus({ preventScroll: true }); }
    }
    setMood(S.mood); render();
    await waitModal(); closeModal();
    return res;
  }

  function plaqueSVG(kind) {
    const G = { silver: ['#f4f6fa', '#aab3c0', '#6f7988'], gold: ['#fff4c2', '#e8b93a', '#a8740e'], diamond: ['#f2fbff', '#a9e0ff', '#5aa9d6'] }[kind] || ['#fff', '#ccc', '#999'];
    const mark = kind === 'diamond'
      ? '<path d="M75 40l30 28-30 40-30-40z" fill="#ffffffaa" stroke="#16141b" stroke-width="3" stroke-linejoin="round"/><path d="M45 68h60M60 54l15 54 15-54" stroke="#16141b" stroke-width="2" fill="none"/>'
      : '<circle cx="75" cy="76" r="34" fill="#ffffff55" stroke="#16141b" stroke-width="4"/><path d="M65 58l28 18-28 18z" fill="#16141b"/>';
    return '<svg class="plaque" viewBox="0 0 150 190" role="img" aria-label="' + kind + ' 상패"><defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + G[0] + '"/><stop offset=".5" stop-color="' + G[1] + '"/><stop offset="1" stop-color="' + G[2] + '"/></linearGradient></defs>' +
      '<rect x="3" y="3" width="144" height="184" rx="12" fill="#16141b"/><rect x="12" y="12" width="126" height="166" rx="7" fill="url(#pg)"/><path d="M12 60L60 12h28L12 88z" fill="#ffffff55"/>' + mark +
      '<rect x="26" y="134" width="98" height="28" rx="4" fill="#16141b"/><text x="75" y="153" text-anchor="middle" fill="#fff" font-size="12" font-family="IBM Plex Sans KR, sans-serif">' + esc(S.channel).slice(0, 14) + '</text></svg>';
  }
  function medalSVG(n) {
    return '<svg class="medal" viewBox="0 0 120 120" role="img" aria-label="구독자 ' + kn(n) + '명 달성"><path d="M38 70L24 116l20-8 12 14 10-40zM82 70l14 46-20-8-12 14-10-40z" fill="#ff3355" stroke="#16141b" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="60" cy="50" r="42" fill="#ffd23f" stroke="#16141b" stroke-width="4"/><circle cx="60" cy="50" r="32" fill="none" stroke="#16141b" stroke-width="2" stroke-dasharray="4 5"/>' +
      '<text x="60" y="60" text-anchor="middle" font-family="Black Han Sans, sans-serif" font-size="' + (kn(n).length > 3 ? 24 : 30) + '" fill="#16141b">' + kn(n) + '</text></svg>';
  }
  async function showMilestone(m) {
    say(pick(LOOK[S.char].up), 4000); setMood('up');
    openModal(mdl('<div class="mb" style="text-align:center;justify-items:center">' + (m.award ? plaqueSVG(m.award) : medalSVG(m.subs)) + '<h2>' + esc(m.title) + '</h2><p>' + esc(m.text) + '</p>' +
      '<div class="fxl" style="justify-content:center"><span class="p">스탯 포인트 <b>+' + m.points + '</b></span><span class="p">멘탈 <b>+' + m.mental + '</b></span>' + (m.monetize ? '<span class="p">광고 수익 <b>시작</b></span>' : '') + D.MANAGERS.filter((x) => x.need === m.subs).map((x) => '<span class="p">고용 가능 <b>' + esc(x.role) + ' ' + esc(x.name) + '</b></span>').join('') + '</div></div>',
      '<button class="btn red wide" data-act="mok">좋았어</button>'));
    await waitModal(); closeModal();
  }
  async function showRegular(cid) {
    const c = T.CONTENT_BY[cid], pc = Math.round(T.shareOf(S, cid) * 100);
    say(LOOK[S.char].reg(c.name), 4200); setMood('up');
    openModal(mdl(band('up', c.icon, '정규 편성!', '채널 영상의 ' + pc + '%') + '<div class="mb"><p>이제 「' + esc(c.name) + '」' + ja(c.name, '은') + ' 이 채널의 정규 콘텐츠다. 시청자들이 다음 편을 기다린다.</p>' +
      fxLines([{ label: '식상함', v: 1, text: '없음' }, { label: '떡락 확률', v: 1, text: times(T.TUNE.regFlop) }, { label: '떡상 확률', v: -1, text: times(T.TUNE.regViral) }, { label: '새 구독', v: -1, text: '×' + T.TUNE.regConv }]) +
      '<p class="who">고정 시청자가 받쳐 줘서 덜 망하지만, 새로울 게 없어서 크게 터지기도 어렵다. 다른 콘텐츠를 많이 해서 비중이 ' + pct(T.TUNE.regDrop) + ' 밑으로 떨어지면 정규에서 빠진다.</p></div>', '<button class="btn red wide" data-act="mok">좋았어</button>'));
    await waitModal(); closeModal();
  }
  async function showLevelUp(n) {
    openModal(mdl('<div class="band up"><span class="ic"><svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><path d="M20 5l14 16h-8v14H14V21H6z" fill="#ff3355" stroke="#16141b" stroke-width="2.5" stroke-linejoin="round"/></svg></span><div><h2>레벨 업! Lv.' + S.level + '</h2><div class="who">스탯 포인트 +' + n * T.TUNE.pointsPerLevel + '. 지금 찍어도 되고, 나중에 스탯 메뉴에서 찍어도 된다.</div></div></div>' +
      '<div class="mb"><div id="alloc-zone">' + allocZone() + '</div></div>', '<button class="btn ink wide" data-act="mok" id="lvdone">' + lvLabel() + '</button>'));
    await waitModal(); closeModal();
  }
  async function showBreakdown(br) {
    setMood('down');
    openModal(mdl(band('down', 'hourglass', '멘탈 붕괴', null) + '<div class="mb"><p>모든 게 버거워서 이틀 동안 방송을 쉬었다. 기다려 준 사람도 있었지만, 떠난 사람도 있었다.</p>' +
      fxLines([{ label: '구독자', v: -1, text: '-' + br.lost.toLocaleString('ko-KR') }, { label: '멘탈', v: 1, text: '45로 회복' }]) + '</div>', '<button class="btn ink wide" data-act="mok">다시 해 보자</button>'));
    await waitModal(); closeModal();
  }
  function dayStrip(d, note) {
    const h = S.hist, net = h.length > 1 ? h[h.length - 1] - h[h.length - 2] : d.delta;
    let t = '<b>' + d.day + '일차</b> ' + (note ? esc(note) + ' · ' : '') + '구독자 <span class="' + (net >= 0 ? 'up' : 'dn') + '">' + (net >= 0 ? '▲' : '▼') + kn(Math.abs(net)) + '</span>';
    const parts = [];
    if (d.tailSubs) parts.push('지난 영상 +' + kn(d.tailSubs));
    if (d.churn) parts.push('이탈 −' + kn(d.churn));
    if (d.tailMoney) parts.push('광고 ' + wonS(d.tailMoney));
    if (d.salary) parts.push('월급 +' + wonS(d.salary));
    if (d.mgrPay) parts.push('매니저 일당 −' + wonS(d.mgrPay));
    if (d.mgrQuit) parts.push('매니저 ' + esc(d.mgrQuit.name) + ' 퇴사');
    if (d.trend) parts.push('새 유행 <b>#' + esc(d.trend) + '</b>');
    (d.noShow || []).forEach((x) => parts.push(esc(x.name) + (x.lost ? ' 불참 −' + kn(x.lost) : ' 기권')));
    if (d.cupToday) parts.push('오늘 <b>' + esc(d.cupToday) + '</b> 출전!');
    if (d.cupOpen) parts.push('<b>' + d.cupOpen.map(esc).join('·') + '</b> 신청 시작');
    tick(t + (parts.length ? '<br>' + parts.join(' · ') : ''));
  }

  // ── 하루 진행 ──
  async function progress() {
    const n = T.levelUps(S), ms = T.milestones(S);
    render();
    for (const m of ms) await showMilestone(m);
    if (n) await showLevelUp(n);
  }
  async function act(kind, arg) {
    if (busy || !S || (S.over && !S.endless)) return;
    busy = true;
    try {
      let r, note = '';
      // 대회 날인데 다른 걸 하려고 하면 한 번 묻는다
      const K0 = kind !== 'cup' ? T.cupToday(S) : null;
      if (K0) {
        closeSheet();
        const what = kind === 'make' ? '「' + T.CONTENT_BY[arg].name + '」 찍기' : kind === 'rest' ? '쉬기' : kind === 'outing' ? '외출하기' : '알바하기';
        const a = await askCup(K0, what);
        if (a === 'cup') { kind = 'cup'; arg = K0.id; } else if (a !== 'skip') return;
      }
      if (kind === 'make') {
        closeSheet();
        r = T.produce(S, arg);
        if (r.error) { toast(r.error); return; }
        await showUpload(r.rec);
        const regNew = r.rec.regNew || [], regDrop = r.rec.regDrop || [];
        for (const cid of regNew) await showRegular(cid);
        if (!regNew.length) {
          setMood(S.mood);
          const L = LOOK[S.char];
          say(r.rec.viral ? pick(L.up) : r.rec.flop ? pick(L.down) : r.rec.stars >= 4 ? '이번 건 잘 뽑혔다!' : pick(charOf(S.char).lines));
        }
        note = (r.rec.live ? T.PLAT_BY[r.rec.plat].short + ' 라이브' : '업로드') + ' 조회수 ' + kn(r.rec.views) + (r.rec.viral ? ' 떡상' : r.rec.flop ? ' 떡락' : '');
        if (regNew.length) note += ' · ' + regNew.map((id) => '「' + T.CONTENT_BY[id].name + '」 정규 편성').join(' · ');
        if (regDrop.length) note += ' · ' + regDrop.map((id) => '「' + T.CONTENT_BY[id].name + '」 정규 종료').join(' · ');
      } else if (kind === 'rest') {
        r = T.rest(S); setMood('base'); note = '휴식 · 컨디션 +' + r.energy + ' · 멘탈 +' + r.mental;
        say(pick(['하루 푹 잤다. 개운해!', '오늘은 아무것도 안 할 거야.', '충전 완료!']));
      } else if (kind === 'outing') {
        r = T.outing(S); if (r.error) { toast(r.error); return; }
        setMood('up'); note = '외출 · 멘탈 +' + r.mental + ' · ' + won(r.money);
        say(pick(['바람 쐬니까 살 것 같다.', '산책하다 콘텐츠 아이디어 떠올랐어!', '오랜만에 친구 만났다.']));
      } else if (kind === 'job') {
        r = T.job(S); if (r.error) { toast(r.error); return; }
        note = '알바 · ' + won(r.money);
        say(pick(['장비값은 벌어야지...', '편의점 진열 장인이 되어 간다.', '다리 아파... 그래도 돈은 벌었다.']));
      } else if (kind === 'cup') {
        closeSheet();
        r = T.playCup(S, arg);
        if (r.error) { toast(r.error); return; }
        await showCup(r);
        say(r.place === 1 ? '우승이다!!! 이거 꿈 아니지?' : r.place === 2 ? '준우승! 결승 진짜 아까웠다...' : r.place ? r.label + '! 다음엔 더 위로 간다.' : '탈락... 연습 더 해야겠다.', 4200);
        note = r.K.name + ' ' + r.label + (r.prize ? ' · 상금 ' + wonS(r.prize) : '');
      } else return;
      render();
      await progress();
      const ev = T.pickEvent(S, r.ctx);
      if (ev) {
        await sleep(250);
        const res = await showEvent(ev);
        if (res.skip) { T.skipDays(S, res.skip); note += (note ? ' · ' : '') + res.skip + '일 휴방'; }
        await progress();
      }
      if (S.over && !S.endless) { save(); await sleep(300); showEnd(); return; }
      const d = T.endDay(S);
      if (d.mgrQuit) await showMgrQuit(d.mgrQuit);
      const br = T.breakdown(S);
      if (br) await showBreakdown(br);
      await progress();
      save(); render(); dayStrip(d, note);
      if (S.over && !S.endless) { await sleep(900); showEnd(); }
    } finally { busy = false; }
  }

  // ── 소속 ──
  function corpBox() {
    const co = T.corpOf(S), sc = S.school;
    let h = '';
    if (co) {
      const t = T.perkText(co), fee = T.moveFee(S);
      h += '<div class="box"><h3>소속 · ' + esc(co.name) + '</h3><p class="cw2">' + esc(co.where) + ' · ' + (S.corp.since > 1 ? S.corp.since + '일차부터' : '졸업하고 바로') + (fee ? ' · ' + (T.TUNE.moveFree - (S.day - S.corp.since)) + '일 안에 나가면 위약금' : '') + '</p><p class="pk">' +
        t.good.map((g) => '<span class="pg">' + esc(g) + '</span>').join('') + t.bad.map((b) => '<span class="pb">' + esc(b) + '</span>').join('') + '</p>' +
        '<div class="two" style="margin-top:10px"><button class="btn" data-act="moves">소속사 변경 신청</button><button class="btn" data-act="quit">' + (co.kind === 'job' ? '퇴사하기' : '계약 해지') + '</button></div></div>';
    } else h += '<div class="box"><h3>소속 · 없음</h3><p>독립 크리에이터. 수익은 전부 내 몫이다. 구독자와 스탯이 받쳐 주면 MCN이나 버튜버 기획사에 직접 지원할 수 있고, 먼저 영입 제안이 오기도 한다.</p><button class="btn wide rosb" data-act="moves">소속사 지원하기</button></div>';
    if (sc) h += '<div class="box"><h3>학창 시절</h3><p>내신 평균 ' + (T.naesin(S) || '—') + '등급 · 수능 ' + (sc.suneung || '—') + '등급' + (sc.tubes ? ' · 학생 때 영상 ' + sc.tubes * 3 + '편' : '') + '</p></div>';
    return h;
  }
  // ── 소속사 옮기기 ──
  const perkSpans = (t) => t.good.map((g) => '<span class="pg">' + esc(g) + '</span>').join('') + t.bad.map((b) => '<span class="pb">' + esc(b) + '</span>').join('');
  function moveWhy(m) { return m.wait ? m.wait + '일 뒤 재지원' : S.vt && m.co.noVt ? '버튜버 불가' : m.needs.every((n) => n.ok) ? '위약금 부족' : '조건 부족'; }
  function moveCard(m) {
    const co = m.co, st = statOf(co.test.stat);
    const right = m.cur ? '<span class="cst ok">지금 소속</span>' : m.ok ? '<button class="btn ink" data-act="mok" data-arg="' + co.id + '">지원</button>' : '<span class="cst ' + (m.wait ? 'w' : 'lk') + '">' + esc(moveWhy(m)) + '</span>';
    return '<div class="corp' + (m.cur ? ' here' : m.ok ? '' : ' locked') + '"><img src="' + icon(co.icon) + '" alt=""><div class="cn2"><b>' + esc(co.name) + '</b><small>' + esc(co.where) + (m.back ? ' · 예전 소속' : '') + '</small></div>' + right +
      '<p class="ab">' + esc(co.about) + '</p>' +
      (m.cur ? '' : '<div class="needs">' + m.needs.map(needChip).join('') + '</div>') +
      '<p class="pk">' + perkSpans(m.perks) + (m.back && (co.perk.debut || co.perk.gear) ? '<span class="pb">다시 가면 ' + [co.perk.debut ? '데뷔 구독자' : '', co.perk.gear ? '장비 지원' : ''].filter(Boolean).join('·') + ' 없음</span>' : '') + '</p>' +
      (m.cur ? '' : '<p class="tst' + (m.ok ? ' ok' : '') + '">' + esc(co.test.label) + ' · ' + st.name + ' 판정' + (m.bonus ? ' · 유명세 +' + m.bonus : '') + ' · 합격 ' + Math.round(m.p * 100) + '%</p>') + '</div>';
  }
  // 옮기면 생기는 일: 위약금, 기획사 아바타 반납, 버튜버 데뷔로 떠나는 얼굴 팬
  function moveWarn(co, old) {
    const w = [], fee = T.moveFee(S), leaveAv = !!(S.vt && old && S.vt.agency === old.id);
    if (fee) w.push('계약한 지 ' + T.TUNE.moveFree + '일이 안 돼서 위약금 ' + wonS(fee) + '을 낸다.');
    if (leaveAv) w.push(old.name + ' 아바타는 회사에 두고 나온다. 그 캐릭터 팬 일부가 떠난다(구독자 −' + pct(T.TUNE.vtQuitLoss) + ').' + (S.vt.own ? ' 내 ' + D.AVATARS[S.vt.own].short + ' 아바타로 돌아간다.' : !co || !co.perk.avatar ? ' 얼굴 방송으로 돌아간다.' : ''));
    const vtAfter = S.vt && !(leaveAv && !S.vt.own), reborn = leaveAv || (S.vtReborn != null && S.day - S.vtReborn <= T.TUNE.vtReborn);
    if (co && co.perk.avatar && !vtAfter) w.push(reborn ? co.name + ' 아바타로 다시 데뷔한다. 전 아바타 팬들은 따라온다.' : co.name + ' 아바타로 버튜버 데뷔를 하면 얼굴 보던 구독자 일부(약 ' + pct(T.vtLoss(S)) + ')가 떠난다.');
    if (co && co.perk.avatar && vtAfter && S.vt.tier < co.perk.avatar) w.push('회사가 ' + D.AVATARS[co.perk.avatar].short + ' 아바타를 만들어 준다. 나중에 나가면 지금 아바타로 돌아온다.');
    const back = !!(co && S.corpHist && S.corpHist[co.id]);
    if (co && back && (co.perk.debut || co.perk.gear)) w.push('예전에 있던 곳이라 ' + T.jo([co.perk.debut ? '데뷔 구독자' : '', co.perk.gear ? '장비 지원' : ''].filter(Boolean).join('와 '), '은') + ' 다시 받지 않는다.');
    else if (co && co.perk.debut) w.push('들어가자마자 데뷔 구독자 +' + kn(co.perk.debut) + '명.');
    return w;
  }
  async function showMoves() {
    if (busy || !S || T.inSchool(S)) return;
    busy = true;
    let next = null;
    try {
      const co = T.corpOf(S), list = T.moveList(S).sort((a, b) => (b.cur - a.cur) || (b.ok - a.ok) || (b.p - a.p));
      const head = co ? co.name + ' · ' + (S.day - S.corp.since + 1) + '일째' : '독립 크리에이터';
      openModal(mdl(band('mid', 'briefcase', co ? '소속사 변경 신청' : '소속사 지원', head) +
        '<div class="mb goals"><p>방송하다가도 다른 MCN이나 버튜버 기획사에 지원할 수 있다. 서류 조건(구독자·스탯)을 채우면 면접·오디션 주사위를 굴린다. 구독자가 3만 명을 넘으면 +1, 10만 명을 넘으면 +2. 떨어지면 멘탈 −4, ' + T.TUNE.moveWait + '일 뒤에 다시 지원할 수 있다. 지원은 하루를 쓰지 않는다.' +
        (co && co.kind !== 'job' ? (T.moveFee(S) ? ' 계약한 지 ' + T.TUNE.moveFree + '일이 안 돼서 지금 옮기면 위약금 ' + wonS(T.moveFee(S)) + '을 낸다.' : ' 계약한 지 ' + T.TUNE.moveFree + '일이 지나서 위약금 없이 옮길 수 있다.') : co ? ' 회사원은 위약금 없이 옮길 수 있다.' : '') + '</p>' +
        list.map(moveCard).join('') +
        '<p class="disc">회사 이름은 실제 이름을 빌렸지만, 조건과 대우는 전부 게임 속 설정이다. 해당 회사와는 아무 관계가 없다. 회사원 일자리는 졸업할 때만 지원할 수 있다.</p></div>',
        co ? '<div class="two"><button class="btn" data-act="mok" data-arg="quit">' + (co.kind === 'job' ? '퇴사하기' : '계약 해지') + '</button><button class="btn ink" data-act="mok" data-arg="">닫기</button></div>'
          : '<button class="btn ink wide" data-act="mok" data-arg="">닫기</button>'));
      next = await waitModal(); closeModal();
    } finally { busy = false; }
    if (next === 'quit') quitFlow(); else if (next) moveFlow(next);
  }
  async function moveFlow(id) {
    if (busy || !S || T.inSchool(S)) return;
    const m = T.moveList(S).find((x) => x.id === id);
    if (!m || !m.ok) { if (m && m.why) toast(m.why); return; }
    busy = true;
    try {
      const co = m.co, old = T.corpOf(S), st = statOf(co.test.stat), warn = moveWarn(co, old);
      openModal(mdl(band('mid', co.icon, co.name + ' ' + co.test.label, (old ? old.name : '독립') + ' → ' + co.name) +
        '<div class="mb"><p>' + esc(co.about) + '</p><p class="pk">' + perkSpans(m.perks) + '</p>' +
        '<p class="tst">' + esc(co.test.label) + ' · ' + st.name + ' 판정' + (m.bonus ? ' · 유명세 +' + m.bonus : '') + ' · 합격 ' + Math.round(m.p * 100) + '%</p>' +
        (warn.length ? '<p class="quote">' + warn.map(esc).join('<br>') + '</p>' : '') +
        '<p class="who">합격하면 바로 옮긴다.' + (old ? ' ' + esc(T.jo(old.name, '과')) + '의 계약은 정리된다.' : '') + '</p></div>',
        '<div class="two"><button class="btn" data-act="mok" data-arg="no">그만둔다</button><button class="btn red" data-act="mok" data-arg="yes">지원한다</button></div>'));
      const a = await waitModal(); closeModal();
      if (a !== 'yes') return;
      const r = T.applyMove(S, id);
      if (r.error) { toast(r.error); return; }
      save();
      const d = r.dice;
      const roll = '<div class="roll">' + d20SVG(RM ? d.d : '?', true) + '<div><div class="calc">주사위 ' + d.d + ' + ' + st.name + ' 보너스 ' + d.mod + (d.bonus ? ' + 유명세 ' + d.bonus : '') + ' = ' + d.total + ' · 목표 ' + d.dc + '</div>' +
        '<div class="res ' + (r.ok ? 'ok' : 'no') + '">' + (r.ok ? '합격' : '불합격') + (d.d === 20 ? '<span class="crit">대성공</span>' : d.d === 1 ? '<span class="crit">대실패</span>' : '') + '</div></div></div>';
      const text = r.ok ? (co.kind === 'vtuber' ? '오디션 합격! ' + co.name + ' 소속으로 새 출발한다. 이적 공지에 축하 댓글이 쏟아졌다.' : co.name + '에서 계약하자는 연락이 왔다. 이적 공지를 올리자 축하 댓글이 달렸다.')
        : (co.kind === 'vtuber' ? '이번 오디션은 떨어졌다. 목소리는 좋았다는 말이 위로가 됐다.' : '이번엔 인연이 아니었다. 채널을 더 키워서 다시 두드리자.');
      openModal(mdl(band(r.ok ? 'up' : 'down', co.icon, co.name + ' ' + co.test.label, r.ok ? (r.old ? r.old.name : '독립') + ' → ' + co.name : co.where) + '<div class="mb">' + roll +
        '<div id="evres"' + (RM ? '' : ' style="visibility:hidden"') + '><p>' + esc(text) + '</p>' + fxLines(r.lines) + '</div></div>',
        '<button class="btn ink wide" data-act="mok" id="evok"' + (RM ? '' : ' disabled') + '>확인</button>'));
      await spinD20(d.d);
      await waitModal(); closeModal();
      if (r.ok) { setMood('up'); say(S.vt && co.kind === 'vtuber' ? LOOK[S.char].vt : '새 회사에서 다시 시작이다!', 4000); }
      else setMood('down');
      render(); renderSheet();
    } finally { busy = false; }
  }
  async function quitFlow() {
    if (busy || !S || T.inSchool(S)) return;
    const co = T.corpOf(S);
    if (!co) return;
    busy = true;
    try {
      const job = co.kind === 'job', fee = T.moveFee(S), warn = moveWarn(null, co), t = T.perkText(co);
      const gone = t.good.filter((g) => !/아바타 지원|데뷔하자마자|장비 한 단계|편집자 지원/.test(g));
      openModal(mdl(band('down', job ? 'idcard' : 'luggage', job ? co.name + ' 퇴사' : co.name + ' 계약 해지', co.where) +
        '<div class="mb"><p>' + (job ? '회사를 그만두고 전업 크리에이터가 된다. 월급은 끊기지만 퇴근 후 촬영 피로가 사라진다.' : '계약을 정리하고 독립 크리에이터가 된다. 회사 혜택은 끝나고, 수익은 전부 내 몫이 된다.') + ' 받은 장비와 편집자는 그대로 둔다.</p>' +
        '<p class="pk">' + gone.map((g) => '<span class="pb">' + esc(g) + ' 끝</span>').join('') + t.bad.map((b) => '<span class="pg">' + esc(b) + ' 끝</span>').join('') + '</p>' +
        (warn.length ? '<p class="quote">' + warn.map(esc).join('<br>') + '</p>' : '') + '</div>',
        '<div class="two"><button class="btn" data-act="mok" data-arg="no">그만둔다</button><button class="btn red" data-act="mok" data-arg="yes"' + (S.money < fee ? ' disabled' : '') + '>' + (job ? '퇴사한다' : '해지한다') + '</button></div>'));
      const a = await waitModal(); closeModal();
      if (a !== 'yes') return;
      const r = T.quitCorp(S);
      if (r.error) { toast(r.error); return; }
      save();
      openModal(mdl(band('mid', 'backpack', '다시 혼자', job ? co.name + ' 퇴사' : co.name + ' 계약 종료') + '<div class="mb"><p>' + (job ? '사원증을 반납했다. 이제 하루 종일 방송만 생각한다.' : '계약이 끝났다. 짐은 가볍고, 다음은 내가 정한다.') + '</p>' + fxLines(r.lines) + '</div>',
        '<button class="btn ink wide" data-act="mok">확인</button>'));
      await waitModal(); closeModal();
      say(job ? '전업 크리에이터다! 이제 진짜 시작.' : '혼자서도 잘할 수 있어.', 3600);
      render(); renderSheet();
    } finally { busy = false; }
  }

  // ── 학창 시절 ──
  function enterSchool() {
    closeSheet(); closeModal();
    show('school'); renderSchool(); $('school').scrollTop = 0;
  }
  const gradeTxt = (g) => g ? g + '등급' : '—';
  // 기록 칸에 쓰는 학기 이름: '고1 1학기' → 고1/1학기, '고2 여름방학' → 고2/여름
  const termLbl = (t) => { const i = t.indexOf(' '); return i < 0 ? esc(t) : esc(t.slice(0, i)) + '<br>' + esc(t.slice(i + 1).replace('방학', '')); };
  function schoolLine() {
    const c = charOf(S.char), t = D.TERMS[S.school.term];
    if (S.mental < 30) return '요즘 좀 지친다... 쉬고 싶어.';
    if (t && t.exam === '수능') return '수능이 코앞이다. 할 수 있어!';
    if (t && t.vac) return '방학이다! 뭐부터 하지?';
    return pick(c.school || c.lines);
  }
  function renderSchool() {
    const el = $('school'), sc = S.school;
    if (sc.term >= D.TERMS.length) { renderCareer(); return; }
    const term = D.TERMS[sc.term], L = LOOK[S.char], ns = T.naesin(S);
    const head = '<div class="stop"><div><p class="who">' + esc(S.name) + '의 고교 시절 · ' + (sc.term + 1) + '/' + D.TERMS.length + '</p><h1 class="ch">' + esc(term.name) + '</h1></div>' +
      (term.vac ? '<span class="stag vac">방학 · 첫 스탯 +1</span>' : term.exam ? '<span class="stag ex">끝나면 ' + term.exam + '</span>' : '') + '</div>' +
      '<div class="terms" aria-hidden="true">' + D.TERMS.map((t, i) => '<i class="' + (i < sc.term ? 'done' : i === sc.term ? 'now' : '') + (t.exam ? ' ex' : '') + '"></i>').join('') + '</div>';
    const me = '<div class="me"><div class="pic" style="--c:' + L.c + '"><img src="' + charImg(S.char) + '" alt="' + esc(charOf(S.char).name) + '"></div>' +
      '<div class="mside"><p class="sbub">' + esc(schoolLine()) + '</p><div class="facts2">' +
      '<div><small>내신 평균</small><b>' + gradeTxt(ns) + '</b></div>' +
      '<div><small>공부 점수</small><b>' + sc.study + '</b></div>' +
      '<div><small>' + (sc.tube ? '내 채널' : '유튜브') + '</small><b>' + (sc.tube ? kn(S.subs) + '명' : '아직') + '</b></div>' +
      '<div><small>모은 돈</small><b>' + wonS(S.money) + '</b></div>' +
      '</div><div class="g"><span>멘탈</span><div class="bar mt' + (S.mental < 30 ? ' low' : '') + '"><i style="width:' + S.mental + '%"></i></div><b>' + S.mental + '</b></div></div></div>';
    const stats = '<div class="mini">' + D.STATS.map((st) => '<div class="r" style="--sc:' + st.color + '"><span>' + st.name + '</span><span class="bb"><i style="width:' + Math.min(100, S.stats[st.id] / 30 * 100) + '%"></i></span><b>' + S.stats[st.id] + '</b></div>').join('') + '</div>';
    const acts = '<h2 class="sh2">' + (term.vac ? '이번 방학엔 뭐 하지?' : '이번 학기엔 뭐 하지?') + '</h2><div class="sacts">' + D.SCHOOL_ACTS.map((a) => {
      const k = T.canSchool(S, a), g = Object.keys(a.gain).map((st, i) => statOf(st).name + ' +' + (a.gain[st] + (term.vac && i === 0 ? 1 : 0)));
      if (a.study) g.push('공부 ' + (a.study > 0 ? '+' : '−') + Math.abs(a.study));
      if (a.money) g.push((a.money > 0 ? '+' : '−') + wonS(Math.abs(a.money)));
      if (a.tube) g.push('구독자 ▲');
      return '<button class="sact' + (a.tube ? ' tube' : '') + '" data-act="sdo" data-arg="' + a.id + '"' + (k.ok ? '' : ' disabled') + '><img src="' + icon(a.icon) + '" alt=""><b>' + esc(a.name) + '</b><span class="gl2">' + g.join(' · ') + '</span><span class="dd">' + esc(k.ok ? a.desc : k.why) + '</span></button>';
    }).join('') + '</div>';
    const foot = '<p class="cs snote">' + (term.exam === '수능' ? '이번 학기가 끝나면 수능. 지능과 공부 점수가 크게 들어가고, 멘탈이 30 밑이면 실수가 잦다.' : term.exam ? '학기가 끝나면 내신 시험. 지능과 공부 점수로 본다.' : '방학엔 시험이 없다. 하고 싶은 걸 몰아서 하자.') +
      ' 졸업하면 성적과 스탯, 학생 때 채널을 보고 갈 수 있는 회사가 정해진다.</p><button class="btn wide" data-act="totitle">저장하고 타이틀로</button>';
    const nOk = T.careers(S).filter((c) => c.ok).length;
    const goal = '<button class="btn wide goalb" data-act="goals"><img src="' + icon('compass') + '" alt="">진로 목표 보기<span>조건 채운 곳 ' + nOk + '/' + D.COMPANIES.length + '</span></button>';
    el.innerHTML = head + me + stats + goal + acts + foot;
  }
  async function schoolAct(id) {
    if (busy || !S || !T.inSchool(S)) return;
    busy = true;
    try {
      const r = T.schoolDo(S, id);
      if (r.error) return;
      await showSchoolResult(r);
      const ev = T.pickSchoolEvent(S);
      if (ev) await showEvent(ev);
      const ex = T.schoolExam(S);
      if (ex) await showExam(ex);
      const done = T.schoolNext(S);
      save();
      if (done) await showGraduation();
      renderSchool(); $('school').scrollTop = 0;
    } finally { busy = false; }
  }
  async function showSchoolResult(r) {
    const a = r.act, t = r.tube;
    let note = '';
    if (t) {
      const c = t.cid ? T.CONTENT_BY[t.cid] : null;
      note = '<p class="quote">' + (t.first ? '채널 「' + esc(S.channel) + '」 개설! ' : '') + (c ? '「' + esc(c.name) + '」 영상' : '영상') + ' 세 편을 올렸다.' + (t.viral ? ' 그중 하나가 알고리즘을 탔다!' : '') + ' 구독자 ' + kn(S.subs) + '명.</p>';
    }
    openModal(mdl(band(t && t.viral ? 'up' : 'mid', a.icon, a.name, T.termName(S) + (r.vac ? ' · 방학 보너스' : '')) +
      '<div class="mb"><p>' + esc(pick(a.done || [a.desc])) + '</p>' + fxLines(r.lines) + note + '</div>', '<button class="btn ink wide" data-act="mok">다음</button>'));
    await waitModal(); closeModal();
  }
  // d20을 굴리는 연출 (사건 결과 창과 같다)
  async function spinD20(d) {
    const n = $('d20n'), calc = document.querySelector('.roll .calc'), rr = document.querySelector('.roll .res'), r2 = $('evres'), ok = $('evok');
    if (RM || !n) { if (r2) r2.style.visibility = ''; if (ok) ok.disabled = false; return; }
    calc.style.visibility = 'hidden'; rr.style.visibility = 'hidden';
    for (let i = 0; i < 9; i++) { n.textContent = 1 + Math.floor(Math.random() * 20); await sleep(85); }
    n.textContent = d; calc.style.visibility = ''; rr.style.visibility = '';
    if (r2) r2.style.visibility = '';
    if (ok) { ok.disabled = false; ok.focus({ preventScroll: true }); }
  }
  async function showExam(ex) {
    const sun = ex.kind === '수능', avg = sun ? T.naesin(S) : null;
    const ref = sun ? avg : ex.prev, up = ref && ex.grade <= ref - (sun ? 0.5 : 1), dn = ref && ex.grade >= ref + (sun ? 0.5 : 1);
    const cmp = !ref ? '' : sun ? (up ? ' <i class="p">▲ 내신 ' + ref + '등급보다</i>' : dn ? ' <i class="m">▼ 내신 ' + ref + '등급보다</i>' : ' <i>내신만큼</i>')
      : (up ? ' <i class="p">▲ ' + ref + '등급에서</i>' : dn ? ' <i class="m">▼ ' + ref + '등급에서</i>' : ' <i>그대로</i>');
    const verdict = ex.grade <= 1 ? '만점급' : ex.grade <= 2 ? '대박' : ex.grade <= 4 ? '선방' : ex.grade <= 6 ? '아쉽다' : '망했다';
    const line = sun ? (ex.grade <= 1 ? '전 과목 만점에 가깝다. 교문 앞에서 엄마가 울었다.' : ex.grade <= 2 ? '생각보다 잘 봤다. 가채점하면서 손이 떨렸다.' : ex.grade <= 4 ? '아쉬운 문제가 몇 개 있었지만 이 정도면 잘 본 거다.' : ex.grade <= 6 ? '시간이 모자랐다. 그래도 끝났다는 게 어디야.' : '시험지가 외계어 같았다. 그래도 인생은 길다.')
      : (up ? '지난번보다 올랐다!' : dn ? '지난번보다 떨어졌다...' : ex.grade <= 2 ? '반에서 손꼽히는 성적.' : ex.grade >= 7 ? '성적표를 가방 깊숙이 숨겼다.' : '무난하게 넘겼다.');
    const sub = '지능 ' + S.stats.int + ' · 공부 점수 ' + S.school.study + (ex.low ? ' · 멘탈이 낮아서 실수가 잦았다' : '');
    openModal(mdl(band(ex.grade <= 2 ? 'up' : ex.grade >= 7 ? 'down' : 'mid', sun ? 'paper' : 'notebook', ex.name + ' ' + (sun ? '수능' : '내신 시험'), sub) +
      '<div class="mb">' + (sun ? '<div class="roll">' + d20SVG(RM ? ex.d : '?', true) + '<div><div class="calc">컨디션 주사위 ' + ex.d + ' · 점수 ' + ex.score + '</div><div class="res ' + (ex.grade <= 4 ? 'ok' : 'no') + '">' + verdict + '</div></div></div>' : '') +
      '<div id="evres"' + (sun && !RM ? ' style="visibility:hidden"' : '') + '><div class="grade"><b>' + ex.grade + '</b><span>등급' + cmp + '</span></div><p>' + esc(line) + '</p></div></div>',
      '<button class="btn ink wide" data-act="mok" id="evok"' + (sun && !RM ? ' disabled' : '') + '>확인</button>'));
    if (sun) await spinD20(ex.d);
    await waitModal(); closeModal();
  }
  async function showGraduation() {
    const sc = S.school, top = T.STAT_IDS.slice().sort((a, b) => S.stats[b] - S.stats[a]).slice(0, 3);
    openModal(mdl(band('up', 'paper', '졸업', '고등학교 3년 끝') + '<div class="mb"><p>교복을 벗는 날. 칠판에 친구들이 "꼭 성공해라 유튜버"라고 적어 놨다.</p>' +
      '<div class="kpis"><div class="kpi"><small>내신 평균</small><b>' + gradeTxt(T.naesin(S)) + '</b></div><div class="kpi"><small>수능</small><b>' + gradeTxt(sc.suneung) + '</b></div>' +
      '<div class="kpi"><small>학생 채널</small><b>' + (sc.tube ? kn(S.subs) + '명' : '없음') + '</b></div><div class="kpi"><small>모은 돈</small><b>' + wonS(S.money) + '</b></div></div>' +
      '<p class="who">가장 자란 능력치: ' + top.map((k) => statOf(k).name + ' ' + S.stats[k]).join(' · ') + '</p></div>', '<button class="btn red wide" data-act="mok">진로 고르기</button>'));
    await waitModal(); closeModal();
  }
  // ── 진로 ──
  // 서류 조건 하나. 못 채웠으면 지금 값을, 수능 전이면 '아직'을 붙인다.
  function needChip(n) {
    const now = n.ok || n.pending || n.have == null ? '' : ' · 지금 ' + (n.key === 'subs' ? kn(n.have) + '명' : n.key === 'suneung' ? n.have + '등급' : n.have);
    return '<span class="' + (n.ok ? 'y' : n.pending ? 'w' : 'n') + '">' + (n.ok ? '✓ ' : n.pending ? '… ' : '✗ ') + esc(n.label) + (n.pending ? ' · 고3 끝에' : now) + '</span>';
  }
  // 학생 때 미리 보는 진로. 회사마다 서류 조건과 지금 내 상태.
  async function showGoals() {
    if (busy || !S || !T.inSchool(S)) return;
    busy = true;
    try {
      const list = T.careers(S);
      const cards = list.map((c) => {
        const co = c.co, st = statOf(co.test.stat), short = c.needs.filter((n) => !n.ok && !n.pending).length;
        const tag = c.ok ? '<span class="cst ok">조건 충족</span>' : short ? '<span class="cst lk">' + short + '개 모자람</span>' : '<span class="cst w">수능만 남음</span>';
        return '<div class="corp' + (c.ok ? '' : ' locked') + '"><img src="' + icon(co.icon) + '" alt=""><div class="cn2"><b>' + esc(co.name) + '</b><small>' + esc(co.where) + '</small></div>' + tag +
          '<div class="needs">' + c.needs.map(needChip).join('') + (co.needNote ? '<small>' + esc(co.needNote) + '</small>' : '') + '</div>' +
          '<p class="pk">' + c.perks.good.map((g) => '<span class="pg">' + esc(g) + '</span>').join('') + c.perks.bad.map((b) => '<span class="pb">' + esc(b) + '</span>').join('') + '</p>' +
          '<p class="tst">' + esc(co.test.label) + ' · ' + st.name + ' 판정 · 지금 붙을 확률 ' + Math.round(c.p * 100) + '%</p></div>';
      }).join('');
      openModal(mdl(band('mid', 'compass', '진로 목표', '졸업하면 원서 ' + S.school.tries + '장') +
        '<div class="mb goals"><p>졸업할 때 서류 조건을 다 채운 곳에만 지원할 수 있다. 면접과 오디션은 그때 주사위로 본다.</p>' + cards +
        '<div class="corp solo"><img src="' + icon('tablet') + '" alt=""><div class="cn2"><b>개인 버튜버</b><small>소속 없이 아바타를 사서 시작</small></div><span class="cst w">외모 안 봄</span>' +
        '<p class="ab">조건도 면접도 없다. 졸업할 때 모은 돈과 시작 자금으로 ' + D.AVATARS[1].short + '(' + wonS(D.AVATARS[1].price) + ')나 ' + D.AVATARS[2].short + '(' + wonS(D.AVATARS[2].price) + ') 아바타를 사면 된다. 지금 쓸 수 있는 돈 ' + wonS(T.TUNE.startMoney + S.money) + '.</p></div>' +
        '<p class="disc">회사 이름은 실제 이름을 빌렸지만, 조건과 대우는 전부 게임 속 설정이다. 해당 회사와는 아무 관계가 없다.</p></div>',
        '<button class="btn ink wide" data-act="mok">닫기</button>'));
      await waitModal(); closeModal();
    } finally { busy = false; }
  }
  function corpCard(c) {
    const co = c.co, st = statOf(co.test.stat);
    const right = c.state === 'pass' ? '<button class="btn red" data-act="join" data-arg="' + co.id + '">입사하기</button>'
      : c.state === 'fail' ? '<span class="cst no">불합격</span>'
      : c.state === 'open' ? '<button class="btn ink" data-act="apply" data-arg="' + co.id + '"' + (S.school.tries ? '' : ' disabled') + '>지원</button>'
      : '<span class="cst lk">조건 미달</span>';
    return '<div class="corp ' + c.state + '"><img src="' + icon(co.icon) + '" alt=""><div class="cn2"><b>' + esc(co.name) + '</b><small>' + esc(co.where) + '</small></div>' + right +
      '<p class="ab">' + esc(co.about) + '</p>' +
      '<div class="needs">' + c.needs.map(needChip).join('') + (co.needNote ? '<small>' + esc(co.needNote) + '</small>' : '') + '</div>' +
      '<p class="pk">' + c.perks.good.map((g) => '<span class="pg">' + esc(g) + '</span>').join('') + c.perks.bad.map((b) => '<span class="pb">' + esc(b) + '</span>').join('') + '</p>' +
      (c.state === 'open' ? '<p class="tst">' + esc(co.test.label) + ' · ' + st.name + ' 판정 · 합격 ' + Math.round(c.p * 100) + '%</p>' : c.state === 'pass' ? '<p class="tst ok">합격! 입사하면 다른 곳은 포기한다.</p>' : '') + '</div>';
  }
  function renderCareer() {
    const el = $('school'), sc = S.school, list = T.careers(S);
    const order = { pass: 0, open: 1, fail: 2, locked: 3 };
    list.sort((a, b) => order[a.state] - order[b.state]);
    el.innerHTML = '<div class="stop"><div><p class="who">졸업 · ' + esc(S.name) + '</p><h1 class="ch">이제 어디로 갈까?</h1></div><span class="stag ex">원서 ' + sc.tries + '장</span></div>' +
      '<p class="cs">서류 조건을 채운 곳에만 지원할 수 있다. 면접·오디션은 주사위 판정. 붙은 곳 중 한 곳을 고르거나, 어디에도 속하지 않고 혼자 시작해도 된다.</p>' +
      '<div class="gsum"><span>내신 <b>' + gradeTxt(T.naesin(S)) + '</b></span><span>수능 <b>' + gradeTxt(sc.suneung) + '</b></span><span>학생 채널 <b>' + (sc.tube ? kn(S.subs) + '명' : '없음') + '</b></span><span>모은 돈 <b>' + wonS(S.money) + '</b></span></div>' +
      list.map(corpCard).join('') +
      '<div class="corp solo"><img src="' + icon('backpack') + '" alt=""><div class="cn2"><b>혼자 시작하기</b><small>독립 크리에이터</small></div><button class="btn" data-act="join" data-arg="">혼자 간다</button>' +
      '<p class="ab">어디에도 속하지 않는다. 혜택은 없지만 수익은 전부 내 몫이고, 커지면 MCN에서 먼저 연락이 올 수도 있다.</p></div>' + vtCard() +
      '<p class="disc">회사 이름은 실제 이름을 빌렸지만, 조건과 대우는 전부 게임 속 설정이다. 해당 회사와는 아무 관계가 없다.</p>';
  }
  // 졸업하면서 개인 버튜버로 데뷔하기
  function vtCard() {
    const fund = T.TUNE.startMoney + S.money;
    return '<div class="corp solo vtc"><img src="' + icon('tablet') + '" alt=""><div class="cn2"><b>개인 버튜버로 데뷔</b><small>소속 없이 아바타를 사서 시작</small></div><span class="cst w">외모 안 봄</span>' +
      '<p class="ab">모은 돈과 시작 자금(' + wonS(fund) + ')으로 아바타를 산다. 외모 스탯은 더 쓰지 않고, 학생 채널 구독자는 그대로 따라온다. 라이브 후원 ×' + T.TUNE.vtDono + ', 버튜버 전용 방송이 열린다.</p>' +
      '<div class="vtpick">' + [1, 2].map((t) => { const A = D.AVATARS[t]; return '<button class="btn' + (fund >= A.price ? ' red' : '') + '" data-act="joinvt" data-arg="' + t + '"' + (fund >= A.price ? '' : ' disabled') + '>' + esc(A.short) + ' · ' + wonS(A.price) + '</button>'; }).join('') + '</div></div>';
  }
  async function applyFlow(id) {
    if (busy || !S || !T.inSchool(S)) return;
    busy = true;
    try {
      const r = T.applyCorp(S, id);
      if (r.error) return;
      save();
      const d = r.dice, st = statOf(d.stat), co = r.co;
      const roll = '<div class="roll">' + d20SVG(RM ? d.d : '?', true) + '<div><div class="calc">주사위 ' + d.d + ' + ' + st.name + ' 보너스 ' + d.mod + ' = ' + d.total + ' · 목표 ' + d.dc + '</div>' +
        '<div class="res ' + (r.ok ? 'ok' : 'no') + '">' + (r.ok ? '합격' : '불합격') + (d.d === 20 ? '<span class="crit">대성공</span>' : d.d === 1 ? '<span class="crit">대실패</span>' : '') + '</div></div></div>';
      const text = r.ok ? (co.kind === 'vtuber' ? '오디션 합격 메일이 왔다. 데뷔 준비를 시작할 수 있다.' : co.kind === 'job' ? '최종 합격 메일이 왔다. 출근 날짜를 고르라고 한다.' : '계약하자는 연락이 왔다.')
        : (co.kind === 'vtuber' ? '이번 오디션에서는 떨어졌다. 목소리는 좋았다는 말이 위로가 됐다.' : '아쉽게도 이번엔 인연이 아니었다.');
      openModal(mdl(band(r.ok ? 'up' : 'down', co.icon, co.name + ' ' + co.test.label, co.where) + '<div class="mb">' + roll +
        '<div id="evres"' + (RM ? '' : ' style="visibility:hidden"') + '><p>' + esc(text) + '</p><p class="who">남은 원서 ' + S.school.tries + '장</p></div></div>',
        '<button class="btn ink wide" data-act="mok" id="evok"' + (RM ? '' : ' disabled') + '>확인</button>'));
      await spinD20(d.d);
      await waitModal(); closeModal();
      renderCareer();
    } finally { busy = false; }
  }
  async function joinFlow(id, vt) {
    if (busy || !S || !T.inSchool(S)) return;
    const co = id ? T.CORP_BY[id] : null, A = !co && vt ? D.AVATARS[vt] : null;
    const passed = T.careers(S).filter((c) => c.state === 'pass' && c.id !== id);
    busy = true;
    try {
      const t = co ? T.perkText(co) : null;
      openModal(mdl(band('mid', co ? co.icon : A ? 'tablet' : 'backpack', co ? co.name + '에 간다' : A ? '개인 버튜버로 데뷔' : '혼자 시작한다', co ? co.where : A ? A.name : '독립 크리에이터') + '<div class="mb"><p>' +
        (co ? (co.kind === 'vtuber' ? '아바타를 받아 VTuber로 데뷔한다. 외모 스탯은 더 쓰지 않는다.' : co.kind === 'job' ? '회사에 다니면서 퇴근 후에 내 채널을 키운다.' : '소속 크리에이터로 계약하고 채널을 키운다.')
          : A ? '어디에도 속하지 않고 ' + esc(T.jo(A.name, '을')) + ' 사서 버튜버로 시작한다. 외모 스탯은 더 쓰지 않는다.' : '어디에도 속하지 않고 내 방식대로 간다.') +
        (passed.length ? ' 합격한 ' + passed.map((c) => c.co.name).join(', ') + '은(는) 포기한다.' : '') + '</p>' +
        (t ? '<p class="pk">' + t.good.map((g) => '<span class="pg">' + esc(g) + '</span>').join('') + t.bad.map((b) => '<span class="pb">' + esc(b) + '</span>').join('') + '</p>' : '') +
        '<p class="who">이제 1일차부터 100일 동안 방송한다. 모은 돈 ' + wonS(S.money) + '에 시작 자금 ' + wonS(T.TUNE.startMoney) + '을 더해 시작.' + (A ? ' 아바타 값 ' + wonS(A.price) + '을 내면 ' + wonS(T.TUNE.startMoney + S.money - A.price) + '이 남는다.' : '') + '</p></div>',
        '<div class="two"><button class="btn" data-act="mok" data-arg="no">다시 볼래</button><button class="btn red" data-act="mok" data-arg="yes">결정</button></div>'));
      const ans = await waitModal(); closeModal();
      if (ans !== 'yes') return;
      const r = T.graduate(S, id || null, A ? { vt: A.tier } : null);
      if (r.error) { toast(r.error); return; }
      save(); enterLobby();
      const title = co ? (co.kind === 'vtuber' ? '데뷔!' : co.kind === 'job' ? '첫 출근' : '소속 계약') : A ? '버튜버 데뷔!' : '독립 크리에이터';
      const msg = co ? (co.kind === 'vtuber' ? co.name + ' 소속 VTuber로 데뷔했다. 데뷔 방송 대기실에 벌써 사람이 몰려 있다.' : co.kind === 'job' ? co.name + '에 첫 출근했다. 사원증을 목에 걸고, 밤에는 내 채널.' : co.name + ' 소속 크리에이터가 됐다. 회사에서 보낸 장비 상자가 도착했다.')
        : A ? '개인 버튜버로 데뷔했다. ' + A.name + ' 하나, 마이크 하나. 첫 방송 대기실에 벌써 사람이 모여 있다.' : '혼자 시작한다. 원룸 구석, 마이크 하나. 여기서부터다.';
      const lines = r.lines.concat([{ label: '시작 자금', v: 1, text: wonS(S.money) }]);
      openModal(mdl(band('up', co ? co.icon : A ? 'tablet' : 'backpack', title, '1일차 · 구독자 ' + kn(S.subs) + '명') + '<div class="mb"><p>' + esc(msg) + '</p>' + fxLines(lines) + '</div>', '<button class="btn red wide" data-act="mok">첫 방송 가자</button>'));
      await waitModal(); closeModal();
      if (S.vt) say(LOOK[S.char].vt);
      await progress(); save(); render();
    } finally { busy = false; }
  }

  // ── 엔딩 ──
  function showEnd() {
    closeSheet(); closeModal();
    const e = T.ending(S), c = charOf(S.char), top = statOf(e.top);
    const aw = S.subs >= 1e7 ? 'diamond' : S.subs >= 1e6 ? 'gold' : S.subs >= 1e5 ? 'silver' : null;
    $('end').innerHTML = '<div class="endtop"><div><p class="who">' + (S.day - 1) + '일 결산 · ' + esc(S.channel) + '</p><h1>' + esc(e.title) + '</h1><p class="ep">‘' + esc(e.epithet) + '’ ' + esc(S.name) + '</p></div>' +
      '<img src="' + charImg(S.char) + '" alt="' + esc(c.name) + '" style="--c:' + LOOK[S.char].c + '"></div>' +
      '<div class="endl"><div class="big">' + kn(S.subs) + '<small style="font-size:.4em"> 명</small></div><p>' + esc(e.line) + '</p>' +
      (e.note ? '<p class="quote">' + esc(e.note) + '</p>' : '') + (aw ? plaqueSVG(aw) : '') +
      '<div class="fig" id="endfig"><span class="lab">구독자 추이 <b>최고 ' + kn(S.peak) + '</b></span><svg aria-label="날짜별 구독자 그래프"></svg></div>' +
      '<div class="facts"><div><small>총 조회수</small><b>' + kn(S.views) + '</b></div><div><small>번 돈</small><b>' + wonS(S.earned) + '</b></div>' +
      '<div><small>올린 영상</small><b>' + S.videos + '편</b></div><div><small>레벨</small><b>' + S.level + '</b></div>' +
      '<div><small>떡상 / 떡락</small><b>' + S.counts.up + ' / ' + S.counts.down + '</b></div><div><small>가장 높은 스탯</small><b style="color:' + top.color + '">' + top.name + ' ' + S.stats[e.top] + '</b></div></div>' +
      '<div class="box" style="background:#fff"><h3>지나온 길</h3><p>' + (S.op ? 'OP 모드로 시작 · ' : '') + (e.suneung ? '고교 내신 ' + (e.naesin || '—') + '등급 · 수능 ' + e.suneung + '등급 → ' : '') + (e.corp ? esc(e.corp) + ' 소속' : '독립 크리에이터') + (e.vt ? ' · 버튜버(' + esc(e.vt) + ')' : '') +
        (e.left.length ? '<br>거쳐 간 곳: ' + e.left.map(esc).join(', ') : '') +
        '<br>라이브는 ' + esc(e.plat) + (e.ptn.length ? ' · ' + e.ptn.map(esc).join(', ') : '') +
        (e.game ? '<br>주 종목 ' + esc(e.game) + (e.cups ? ' · 대회 ' + e.cups + '번 출전' + (e.cupWin ? ', 우승 ' + e.cupWin + '번' : '') + (e.prize ? ', 상금 ' + wonS(e.prize) : '') : '') : '') + '</p></div>' +
      (S.best ? '<div class="box" style="background:#fff"><h3>최고의 영상</h3><p>「' + esc(S.best.title) + '」 ' + kn(S.best.views) + '회 · ' + S.best.day + '일차</p></div>' : '') +
      '<button class="btn red wide" data-act="endless">기한 없이 계속 방송하기</button><button class="btn wide" data-act="newgame">새 채널 만들기</button><button class="btn wide" data-act="title">타이틀로</button></div>';
    show('end');
    chart($('endfig'), S.hist.concat([S.subs]));
  }

  // ── 입력 ──
  const ACT = {
    new: () => startCreate(),
    continue: () => { const sv = loadSave(); if (!sv) { showTitle(); return; } S = sv; if (T.inSchool(S)) enterSchool(); else if (S.over && !S.endless) showEnd(); else enterLobby(); },
    title: () => showTitle(),
    pick: (id) => { C.char = id; if (!C.touched) { const c = charOf(id); C.name = c.name; C.channel = c.name + 'TV'; } renderCreate(); },
    step: (n) => {
      if (n === '2') { C.name = ($('f-name').value || '').trim() || charOf(C.char).name; C.channel = ($('f-chan').value || '').trim() || C.name + 'TV'; C.rolled = true; }
      C.step = +n; renderCreate(); $('create').scrollTop = 0;
    },
    reroll: () => { if (C.rerolls <= 0) return; C.rerolls--; C.pool = T.rollPool(); C.trait = T.rollTrait(Math.random, C.trait); T.STAT_IDS.forEach((k) => { C.alloc[k] = 0; }); C.rolled = true; renderCreate(); },
    ap: (k) => { if (C.pool.total - spent() > 0 && C.alloc[k] < allocCap()) { C.alloc[k]++; renderCreate(); } },
    am: (k) => { if (C.alloc[k] > 0) { C.alloc[k]--; renderCreate(); } },
    autoalloc: () => { autoAlloc(); renderCreate(); },
    opmode: () => {
      C.op = !C.op;
      if (C.op && !C.ops) { const ps = T.newGame(Object.assign(createOpts(), { op: false }), () => 0.5); C.ops = {}; T.STAT_IDS.forEach((k) => { C.ops[k] = Math.min(T.TUNE.statMax, ps.stats[k]); }); }
      renderCreate(); $('create').scrollTop = 0;
    },
    opd: (a) => { const [k, d] = a.split(':'); C.ops[k] = Math.max(1, Math.min(T.TUNE.statMax, C.ops[k] + +d)); renderCreate(); },
    opall: (v) => { T.STAT_IDS.forEach((k) => { C.ops[k] = +v; }); renderCreate(); },
    start: () => {
      if (!C.op && C.pool.total - spent() !== 0) return;
      S = T.newSchool(createOpts());
      save(); enterSchool();
    },
    poke: () => poke(),
    menu: () => openSheet('menu'),
    sheet: (k) => { if (!busy) openSheet(k); },
    'close-sheet': () => closeSheet(),
    make: (cid) => act('make', cid),
    rest: () => act('rest'),
    outing: () => act('outing'),
    job: () => act('job'),
    buy: (slot) => {
      const r = T.buy(S, slot);
      if (r.error) { toast(r.error); return; }
      toast(r.tier.name + ' 들였다!'); save(); render(); renderSheet();
      if (slot === 'room') say('방이 달라졌다! 여기서 찍으면 느낌 다르겠다.');
    },
    hire: (id) => hireFlow(id),
    sdo: (id) => schoolAct(id),
    goals: () => showGoals(),
    plats: () => showPlats(),
    vt: (t) => vtFlow(t),
    joinvt: (t) => joinFlow(null, +t),
    people: () => showPeople(),
    games: () => showGames(),
    cups: () => showCups(),
    cup: (id) => act('cup', id),
    moves: () => showMoves(),
    quit: () => quitFlow(),
    prof: (id) => showPeople(id),
    apply: (id) => applyFlow(id),
    join: (id) => joinFlow(id || null),
    fire: () => fireFlow(),
    plus: (k) => { if (T.allocate(S, k, 1)) { refreshAlloc(); if (sheetKind === 'stats') renderSheet(); } },
    mok: (arg) => { const r = modalResolve; modalResolve = null; if (r) r(arg); },
    totitle: () => { save(); showTitle(); },
    wipe: (a, b) => {
      if (b.dataset.armed) { clearSave(); S = null; closeSheet(); startCreate(); return; }
      b.dataset.armed = '1'; b.textContent = '정말 지울까? 한 번 더 누르면 지워진다'; b.classList.add('red');
    },
    endless: () => { S.endless = true; S.over = false; save(); enterLobby(); toast('기한 없이 계속한다. 다이아 버튼까지 가 보자.'); },
    newgame: () => { clearSave(); S = null; startCreate(); }
  };
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && t.dataset.fb && t.src.indexOf(t.dataset.fb) < 0) { t.className = 'mi'; t.src = t.dataset.fb; }
  }, true);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    if (b.id === 'sheet' && e.target !== b) return;
    const f = ACT[b.dataset.act];
    if (f) f(b.dataset.arg, b);
  });
  document.addEventListener('input', (e) => {
    if (!C) return;
    if (e.target.id === 'f-name') { C.name = e.target.value; C.touched = true; }
    if (e.target.id === 'f-chan') { C.channel = e.target.value; C.touched = true; }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('sheet').hidden) closeSheet(); });

  // ── 시작 ──
  function boot(data) {
    data = data || {};
    if (data.S && data.S.stats) {
      S = T.upgrade(data.S);
      if (T.inSchool(S)) enterSchool(); else if (data.cur === 'end' || (S.over && !S.endless)) showEnd(); else enterLobby();
    } else if (data.cur === 'create' && data.C) { C = data.C; show('create'); renderCreate(); }
    else showTitle();
  }
  window.claude?.hot?.snapshot?.(() => ({ S: S, C: C, cur: cur }));
  if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
})();
