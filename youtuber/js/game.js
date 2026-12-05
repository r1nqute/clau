/* 떡상일지 — 규칙. 화면 코드가 없어서 node로도 돌아간다(밸런스 시뮬레이션용). */
(function (root) {
  'use strict';
  var D = root.TS_DATA;

  var TUNE = {
    days: 100,
    startMoney: 300000,
    statBase: 2, poolBase: 10, poolDice: 3, rerolls: 3, startCap: 12,   // 열일곱 살: 기본 2에 10+3d6을 8개 스탯에 나눈다
    pointsPerLevel: 3,
    baseReach: 300, subsReach: 12.5, subsExp: 0.68, qRef: 26, qExp: 1.6,   // qRef: 별 세 개쯤 되는 품질. 학창 시절이 생기기 전 저장은 16
    conv: 0.035, convS0: 10000, convK: 0.2, fatigue: 0.1,
    rpm: 1.8,
    viralBase: 0.03, viralCre: 0.0016, viralTrend: 0.02, viralCap: 0.3,
    flopBase: 0.17, flopQ: 0.004,
    trendMult: 1.5, trendAgi: 0.008,
    churn: 0.004,
    tailShare: 0.16,
    eventChance: 0.42, eventChanceIdle: 0.25,
    regShare: 0.3, regMin: 6, regDrop: 0.2,   // 정규 콘텐츠: 채널 영상의 30% 이상(6편 이상)이면 편성, 20% 밑이면 빠짐
    regViral: 0.5, regFlop: 0.5,               // 정규는 고정 시청자가 받쳐 줘서 떡락이 덜하고, 새로울 게 없어서 떡상도 덜하다
    regConv: 0.9,                              // 볼 사람은 이미 구독했다: 정규 콘텐츠는 새 구독 전환 ×0.9
    crewMult: 1.1,                             // 크루에 들면 서로 홍보해 줘서 조회수 ×1.1
    // 매니저 능력
    mgrFlop: 0.5,          // 떡락 방지: 떡락 확률 ×0.5
    mgrFlopMental: 2,      // 댓글 관리: 망한 영상 멘탈 −6 → −2
    mgrHaters: 0.35,       // 댓글 관리: 악플 테러·어그로 논란 빈도 ×0.35
    mgrSched: 0.8,         // 일정 관리: 방송 컨디션 소모 ×0.8
    mgrBurnout: 0.4,       // 일정 관리: 번아웃 확률 ×0.4
    mgrFans: 0.7,          // 팬 관리: 이탈 ×0.7
    mgrDeal: 1.3,          // 협찬 영업: 협찬 단가 ×1.3
    mgrPr: 3,              // 위기 대응: 논란 사건 판정 +3
    mgrApply: 0.5,         // 지원서로 오면 계약금 절반
    // 학창 시절
    allowance: 50000,      // 학기마다 용돈
    termMental: 3,         // 학기마다 멘탈 회복
    schoolEvent: 0.6,      // 학기마다 학교 사건이 생길 확률
    studyMin: -20,         // 공부 점수 바닥
    examBase: 20, examInt: 2.5, examStudy: 0.5, examNoise: 1.5, examLow: -8, sunNoise: 1.4,
    examCut: [95, 80, 66, 54, 42, 31, 21, 12],   // 시험 점수가 이 이상이면 1, 2, … 등급. 모자라면 9등급
    tubeBase: 60, tubeQ: 12,                    // 학생 채널: 영상 몇 편에 60~120명 × (실력/12)^1.6 × 할수록 +50%
    tries: 3,              // 진로 지원 기회
    // 생방송 플랫폼·버튜버
    platRamp: [0.7, 0.8, 0.9],   // 플랫폼을 옮기면 첫 라이브 세 번은 시청자가 덜 온다(×0.7, ×0.8, ×0.9)
    vtDono: 1.2,                 // 버튜버 라이브 후원 ×1.2
    vtDaily: 0.85,               // 버튜버의 일상 콘텐츠는 얼굴이 안 나와서 품질 ×0.85
    vtLossBase: 0.03, vtLossLook: 0.004, vtLossMax: 0.2   // 얼굴 방송하다 버튜버가 되면 구독자 3% + 외모×0.4%가 떠난다(최대 20%)
  };

  var STAT_IDS = D.STATS.map(function (x) { return x.id; });
  var CONTENT_BY = {}; D.CONTENT.forEach(function (c) { CONTENT_BY[c.id] = c; });
  var NPC_BY = {}; D.NPCS.forEach(function (n) { NPC_BY[n.id] = n; });
  var MGR_BY = {}; D.MANAGERS.forEach(function (m) { MGR_BY[m.id] = m; });
  var CORP_BY = {}; D.COMPANIES.forEach(function (c) { CORP_BY[c.id] = c; });
  var ACT_BY = {}; D.SCHOOL_ACTS.forEach(function (a) { ACT_BY[a.id] = a; });
  var PLAT_BY = {}; D.PLATFORMS.forEach(function (p) { PLAT_BY[p.id] = p; });
  // 소속사가 있으면 연락이 더 자주 오는 합방 사건
  var COLLAB_EVENTS = { collab: 1, guest: 1, crew: 1, rewind: 1, jointcharity: 1, bigcollab: 1 };
  // 위기 대응 매니저가 판정을 돕는 사건
  var PR_EVENTS = { past: 1, haters: 1, copyright: 1, wrecker: 1, exposed: 1, collabfire: 1, beef: 1, p_report: 1, vt_past: 1 };

  function rint(R, a, b) { return a + Math.floor(R() * (b - a + 1)); }
  function pick(R, arr) { return arr[Math.floor(R() * arr.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function gauss(R) { var u = 1 - R(), v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function won(n) { return '₩' + Math.round(n).toLocaleString('ko-KR'); }
  function man(n) {
    n = Math.round(n);
    if (n < 1e4) return n.toLocaleString('ko-KR');
    if (n < 1e8) { var v = n / 1e4; return (v < 100 ? Math.floor(v * 10) / 10 : Math.floor(v)).toLocaleString('ko-KR') + '만'; }
    return (Math.floor(n / 1e7) / 10).toLocaleString('ko-KR') + '억';
  }
  // 받침 보고 조사 붙이기: jo('린', '이') → 린이, jo('하나', '이') → 하나가
  var JOSA = { '이': ['이', '가'], '은': ['은', '는'], '을': ['을', '를'], '과': ['과', '와'], '아': ['아', '야'], '이다': ['이다', '다'], '이랑': ['이랑', '랑'] };
  function jo(w, p) {
    w = String(w);
    var code = w.charCodeAt(w.length - 1) - 0xAC00, jong = code >= 0 && code < 11172 ? code % 28 : 0;
    if (p === '으로') return w + (jong && jong !== 8 ? '으로' : '로');
    var pair = JOSA[p]; if (!pair) return w + p;
    return w + (jong ? pair[0] : pair[1]);
  }

  // ── 시작 ──
  function rollPool(R) {
    R = R || Math.random;
    var dice = [];
    for (var i = 0; i < TUNE.poolDice; i++) dice.push(rint(R, 1, 6));
    return { dice: dice, total: TUNE.poolBase + dice.reduce(function (a, b) { return a + b; }, 0) };
  }
  function rollTrait(R, not) {
    R = R || Math.random;
    var t; do { t = pick(R, D.TRAITS).id; } while (t === not && D.TRAITS.length > 1);
    return t;
  }
  function traitOf(id) { for (var i = 0; i < D.TRAITS.length; i++) if (D.TRAITS[i].id === id) return D.TRAITS[i]; return null; }

  function newGame(o, R) {
    R = R || Math.random;
    var stats = {};
    STAT_IDS.forEach(function (k) { stats[k] = TUNE.statBase + ((o.alloc && o.alloc[k]) || 0); });
    var t = traitOf(o.trait);
    if (t && t.mod) Object.keys(t.mod).forEach(function (k) { stats[k] = Math.max(1, stats[k] + t.mod[k]); });
    var s = {
      v: 1, qRef: TUNE.qRef, day: 1, days: TUNE.days, over: false, endless: false,
      name: o.name || '하나', channel: o.channel || '하나TV', char: o.char || 'hana', trait: o.trait || 'lucky',
      stats: stats, points: 0, level: 1, exp: 0,
      energy: 0, mental: 80,
      subs: 0, peak: 0, views: 0, money: TUNE.startMoney, earned: 0, monetized: false,
      gear: { mic: 0, cam: 0, pc: 0, room: 0, staff: 0 },
      trend: pick(R, D.CATS), trendDay: 1,
      buffs: [], videos: 0, recent: [], best: null, pool: 0,
      hist: [0], log: [], flags: {}, seen: {}, reached: {},
      made: {}, regular: {}, rel: {}, duo: {}, collabWith: null, mgr: null, corp: null,
      counts: { up: 0, down: 0, viral: 0, flop: 0, live: 0, rest: 0, out: 0, job: 0, scandal: 0, collab: 0 },
      lastUpload: 0, lowStreak: 0, shadyMoney: 0, mood: 'base', today: null,
      plat: 'yt', platN: 3, platDay: 0, platLive: {}, ptn: {}, vt: null
    };
    s.energy = maxEnergy(s);
    addLog(s, '채널 「' + s.channel + '」 개설. 구독자 0명에서 시작한다.', 'mid');
    return s;
  }
  // 예전 저장에 없던 칸 채우기 (여러 번 불러도 같다)
  function upgrade(s) {
    if (!s) return s;
    if (!s.made) { s.made = {}; (s.recent || []).forEach(function (r) { s.made[r.cid] = (s.made[r.cid] || 0) + 1; }); }
    if (!s.regular) s.regular = {};
    if (!s.rel) s.rel = {};
    if (!s.duo) s.duo = {};
    if (s.collabWith === undefined) s.collabWith = null;
    if (!s.counts.collab) s.counts.collab = 0;
    if (s.mgr === undefined || (s.mgr && !MGR_BY[s.mgr.id])) s.mgr = null;
    if (s.corp === undefined || (s.corp && !CORP_BY[s.corp.id])) s.corp = null;
    if (!s.qRef) s.qRef = 16;   // 학창 시절이 생기기 전 저장: 스탯이 낮게 시작했으니 예전 눈금 그대로
    if (s.stats.look == null || s.stats.sing == null) {   // 외모·노래가 생기기 전 저장
      if (s.stats.look == null) s.stats.look = 3;
      if (s.stats.sing == null) s.stats.sing = 3;
      if (s.phase !== 'school') { s.points += 4; addLog(s, '새 능력치 외모·노래가 생겼다. 스탯 포인트 +4', 'up'); }
    }
    if (s.phase === 'school' && !s.school) s.phase = null;
    if (s.money < 0) s.money = 0;   // 예전 버전에서 돈이 마이너스로 내려간 저장
    if (!s.plat || !PLAT_BY[s.plat]) s.plat = 'yt';   // 플랫폼이 생기기 전 저장: 유튜브 라이브
    if (s.platN == null) s.platN = 3;
    if (!s.platLive) s.platLive = {};
    if (!s.ptn) s.ptn = {};
    if (s.vt === undefined) s.vt = null;
    var vc = corpOf(s);   // 버튜버 기획사 소속이던 예전 저장: 기획사가 준 아바타로 방송하고 있었던 셈
    if (vc && vc.perk.avatar && !s.vt) s.vt = { tier: vc.perk.avatar, since: s.corp.since || 1, agency: vc.id };
    if (s.flags && s.flags.collab) {
      var pool = npcCands(s, 'peer');
      if (pool.length) { var n = pool[s.day % pool.length]; s.collabWith = n.id; s.rel[n.id] = s.rel[n.id] || 0; s.duo[n.id] = s.duo[n.id] || 1; }
      delete s.flags.collab;
    }
    return s;
  }

  // ── 파생 수치 ──
  function maxEnergy(s) { return Math.round(60 + s.stats.hp * 3 + s.gear.room * 8); }
  function costOf(s, c) { return Math.max(4, Math.round(c.cost * D.STAFF_COST[s.gear.staff] * (hasSkill(s, 'sched') ? TUNE.mgrSched : 1) * perk(s, 'tired', 1))); }
  // 버튜버는 외모 대신 아바타 값을 쓴다. 외모 스탯은 더는 아무 데도 들어가지 않는다.
  function avatarOf(s) { return s.vt ? D.AVATARS[s.vt.tier] || null : null; }
  function sv(s, k) { return k === 'look' && s.vt ? avatarOf(s).look : s.stats[k]; }
  function skill(s, c) {
    var v = 0; Object.keys(c.w).forEach(function (k) { v += c.w[k] * sv(s, k); }); return v;
  }
  function traitMult(s, c) {
    var t = s.trait;
    if (t === 'stomach' && (c.id === 'mukbang' || c.id === 'eatlive' || c.id === 'cook')) return 1.25;
    if (t === 'goldhand' && (c.id === 'shorts' || c.id === 'react' || c.id === 'game')) return 1.15;
    if (t === 'otaku' && (c.id === 'game' || c.id === 'horror')) return 1.25;
    if (t === 'nerd' && c.cat === '지식') return 1.2;
    if (t === 'voice' && (c.id === 'cover' || c.id === 'singlive')) return 1.2;
    if (t === 'visual' && (c.id === 'beauty' || c.id === 'vlog' || c.id === 'dance')) return 1.15;
    return 1;
  }
  function qref(s) { return s.qRef || TUNE.qRef; }
  function moodMult(s) { return s.mental >= 70 ? 1.05 : s.mental >= 30 ? 1 : s.mental >= 15 ? 0.85 : 0.7; }
  function quality(s, c) {
    var gear = 1 + D.GEAR_BONUS[s.gear[c.gear]] + D.ROOM_BONUS[s.gear.room] + D.STAFF_Q[s.gear.staff];
    return skill(s, c) * gear * traitMult(s, c) * moodMult(s) * catMult(s, c) * platCat(s, c) * (s.vt && c.cat === '일상' ? TUNE.vtDaily : 1);
  }
  // ── 생방송 플랫폼 ── 라이브 콘텐츠만 지금 플랫폼의 영향을 받는다
  function platOf(s) { return PLAT_BY[s.plat] || PLAT_BY.yt; }
  function ptnOf(s) { var P = platOf(s); return s.ptn && s.ptn[P.id] && P.partner ? P.partner : null; }
  function platCat(s, c) { if (!c.live) return 1; var m = platOf(s).cats; return (m && m[c.cat]) || 1; }
  function platViral(s, c) { if (!c.live) return 0; var pt = ptnOf(s); return platOf(s).viral + (pt && pt.viral || 0); }
  function platFlop(s, c) { if (!c.live) return 1; var pt = ptnOf(s); return platOf(s).flop * (pt && pt.flop || 1); }
  function platDono(s) { var pt = ptnOf(s); return platOf(s).dono * (pt && pt.dono || 1); }
  function platRamp(s) { var r = TUNE.platRamp; return s.platN < r.length ? r[s.platN] : 1; }
  // 파트너 혜택 한 줄
  function ptnText(P) {
    var pt = P.partner, t = [];
    if (!pt) return '';
    if (pt.viral) t.push('떡상 확률 +' + Math.round(pt.viral * 1000) / 10 + '%p');
    if (pt.flop) t.push('떡락 확률 ×' + pt.flop);
    if (pt.dono) t.push(P.cur + ' ×' + pt.dono);
    return t.join(', ');
  }
  function switchPlat(s, id) {
    var P = PLAT_BY[id];
    if (!P) return { error: '그런 플랫폼은 없다' };
    if (s.plat === id) return { error: '이미 ' + P.name + '에서 방송하고 있다' };
    var old = platOf(s);
    s.plat = id; s.platN = 0; s.platDay = s.day;
    addLog(s, '생방송을 ' + old.short + '에서 ' + jo(P.short, '으로') + ' 옮겼다. 처음 몇 번은 시청자가 덜 온다.', 'mid');
    return { ok: true, plat: P, old: old };
  }
  // 플랫폼·아바타 때문에 못 켜는 콘텐츠면 그 이유
  function gate(s, c) {
    if (c.plat && c.plat !== s.plat) return PLAT_BY[c.plat].short + ' 전용';
    if (c.vt && !s.vt) return '버튜버 전용';
    if (c.vt && s.vt.tier < c.vt) return D.AVATARS[c.vt].short + ' 아바타 필요';
    if (c.noVt && s.vt) return '버튜버는 못 한다';
    if (c.vtNeed && s.vt && s.vt.tier < c.vtNeed) return D.AVATARS[c.vtNeed].short + ' 아바타 필요';
    return null;
  }
  // 콘텐츠 목록에 보일지: 다른 플랫폼 전용, 버튜버가 아닐 때 버튜버 콘텐츠, 버튜버일 때 얼굴 콘텐츠는 숨긴다
  function visible(s, c) {
    if (c.plat && c.plat !== s.plat) return false;
    if (c.vt && !s.vt) return false;
    if (c.noVt && s.vt) return false;
    return true;
  }
  // ── 버튜버 ──
  function vtLoss(s) { return Math.min(TUNE.vtLossMax, TUNE.vtLossBase + s.stats.look * TUNE.vtLossLook); }
  function canVt(s, tier) {
    var A = D.AVATARS[tier];
    if (!A) return { ok: false, why: '그런 아바타는 없다' };
    if (s.vt && s.vt.tier >= tier) return { ok: false, why: '이미 있다' };
    if (s.money < A.price) return { ok: false, why: '돈이 부족하다' };
    return { ok: true };
  }
  // 버튜버 데뷔, 또는 아바타 업그레이드. o.free: 돈을 안 낸다 / o.fresh: 처음부터 버튜버라 떠나는 구독자가 없다 / o.agency: 기획사
  function vtDebut(s, tier, o) {
    o = o || {};
    var A = D.AVATARS[tier];
    if (!A) return { error: '그런 아바타는 없다' };
    if (s.vt && s.vt.tier >= tier) return { error: '이미 ' + A.short + ' 아바타가 있다' };
    if (!o.free && s.money < A.price) return { error: '돈이 부족하다' };
    if (!o.free) s.money -= A.price;
    var first = !s.vt, lost = 0;
    if (first && !o.fresh && s.subs > 0) { lost = Math.round(s.subs * vtLoss(s)); s.subs -= lost; }
    if (first) s.vt = { tier: tier, since: s.day, agency: o.agency || null };
    else s.vt.tier = tier;
    addLog(s, first ? jo(A.name, '으로') + ' 버튜버 데뷔!' + (lost ? ' 얼굴 보던 구독자 ' + lost.toLocaleString('ko-KR') + '명이 떠났다.' : '') : A.name + ' 완성!', 'up');
    return { ok: true, first: first, tier: tier, avatar: A, lost: lost, price: o.free ? 0 : A.price };
  }
  function trendMult(s, c) { return s.trend === c.cat ? TUNE.trendMult + s.stats.agi * TUNE.trendAgi : 1; }
  function viralChance(s, c) {
    var p = TUNE.viralBase + s.stats.cre * TUNE.viralCre + (c.viral || 0) + (s.trend === c.cat ? TUNE.viralTrend : 0) + (s.trait === 'lucky' ? 0.03 : 0) + perk(s, 'viral', 0) + platViral(s, c);
    return clamp(p, 0, TUNE.viralCap) * (isRegular(s, c.id) ? TUNE.regViral : 1);
  }
  // 채널이 클수록 구독 전환은 둔해진다(이미 볼 사람은 다 봤다)
  function sizeDamp(s) { return Math.pow(1 + s.subs / TUNE.convS0, -TUNE.convK); }
  function convRate(s, c) {
    return TUNE.conv * c.conv * (1 + s.stats.talk * 0.008 + s.stats.kind * 0.006) * sizeDamp(s) * (isRegular(s, c.id) ? TUNE.regConv : 1) * (c.live ? platOf(s).conv : 1);
  }
  // 같은 컨텐츠를 연달아 하면 시청자가 질린다. 정규 콘텐츠는 시청자가 기다리는 거라 질리지 않는다.
  function fatigue(s, c) {
    if (isRegular(s, c.id)) return 1;
    var n = s.recent.slice(0, 5).filter(function (r) { return r.cid === c.id; }).length;
    return Math.max(0.55, 1 - n * TUNE.fatigue);
  }
  function stars(s, c) {
    var q = quality(s, c);
    var x = Math.pow(q / qref(s), TUNE.qExp) * c.appeal * trendMult(s, c) * fatigue(s, c);
    return x < 0.3 ? 1 : x < 0.6 ? 2 : x < 1.2 ? 3 : x < 2.4 ? 4 : 5;
  }
  function lacks(s, c) {
    var out = [];
    if (c.need) Object.keys(c.need).forEach(function (k) {
      if (k === 'subs') { if (s.subs < c.need.subs) out.push('구독자 ' + c.need.subs.toLocaleString('ko-KR') + '명'); }
      else if (sv(s, k) < c.need[k]) out.push((k === 'look' && s.vt ? '아바타 ' : '') + statName(k) + ' ' + c.need[k]);
    });
    return out;
  }
  function canMake(s, c) {
    var g = gate(s, c);
    if (g) return { ok: false, why: g, locked: true, gate: true };
    var l = lacks(s, c);
    if (l.length) return { ok: false, why: l.join(', ') + ' 필요', locked: true };
    if (costOf(s, c) > s.energy) return { ok: false, why: '컨디션 부족' };
    if (c.price && c.price > s.money) return { ok: false, why: '제작비 ' + won(c.price) + ' 필요' };
    return { ok: true };
  }
  // ── 매니저 ──
  function mgrOf(s) { return s.mgr ? MGR_BY[s.mgr.id] || null : null; }
  function hasSkill(s, k) { var m = mgrOf(s); return !!(m && m.skills.indexOf(k) >= 0); }
  // 지금 부를 수 있는 가장 좋은 후보 (지금 매니저는 빼고)
  function mgrOffer(s) {
    var c = null;
    D.MANAGERS.forEach(function (m) { if (s.subs >= m.need && !(s.mgr && s.mgr.id === m.id)) c = m; });
    return c;
  }
  function canHire(s, id, fee) {
    var m = MGR_BY[id];
    if (!m) return { ok: false, why: '그런 사람은 없다' };
    if (s.mgr && s.mgr.id === id) return { ok: false, why: '이미 함께 일하는 중' };
    if (s.subs < m.need) return { ok: false, locked: true, why: '구독자 ' + m.need.toLocaleString('ko-KR') + '명부터' };
    if (s.money < (fee == null ? m.fee : fee)) return { ok: false, why: '계약금이 모자라다' };
    return { ok: true };
  }
  function hire(s, id, fee) {
    var chk = canHire(s, id, fee);
    if (!chk.ok) return { error: chk.why };
    var m = MGR_BY[id], old = mgrOf(s);
    fee = fee == null ? m.fee : fee;
    s.money -= fee;
    s.mgr = { id: id, since: s.day, pay: m.pay };
    addLog(s, m.role + ' ' + jo(m.name, '과') + ' 계약했다. 계약금 ' + won(fee) + ', 일당 ' + won(m.pay) + '.' + (old ? ' ' + jo(old.name, '은') + ' 떠났다.' : ''), 'up');
    return { ok: true, m: m, old: old, fee: fee };
  }
  function fire(s, why, tone) {
    var m = mgrOf(s);
    if (!m) return { error: '매니저가 없다' };
    s.mgr = null;
    addLog(s, why || (jo(m.name, '과') + ' 계약을 끝냈다.'), tone || 'mid');
    return { ok: true, m: m };
  }

  // ── 소속 ── (실제 회사 이름, 게임 속 조건)
  function corpOf(s) { return s.corp ? CORP_BY[s.corp.id] || null : null; }
  function perk(s, k, def) { var c = corpOf(s); return c && c.perk[k] != null ? c.perk[k] : def; }
  function adCut(s) { return s.flags.mcn ? 0.7 : perk(s, 'cut', 1); }   // 예전 저장의 이름 없는 MCN은 30%
  function catMult(s, c) { var m = perk(s, 'cats', null); return m && m[c.cat] ? m[c.cat] : 1; }
  function perkText(co) {
    var p = co.perk, good = [], bad = [];
    if (p.avatar) good.push(D.AVATARS[p.avatar].short + ' 아바타 지원 (버튜버 데뷔)');
    if (p.debut) good.push('데뷔하자마자 구독자 +' + man(p.debut));
    if (p.salary) good.push('월급 하루 ' + won(p.salary));
    if (p.cats) {
      var up = {}, dn = {};
      Object.keys(p.cats).forEach(function (cat) { var k = Math.round((p.cats[cat] - 1) * 100), g = k >= 0 ? up : dn; (g[k] = g[k] || []).push(cat); });
      Object.keys(up).sort(function (a, b) { return b - a; }).forEach(function (k) { good.push(up[k].join('·') + ' 품질 +' + k + '%'); });
      Object.keys(dn).sort(function (a, b) { return a - b; }).forEach(function (k) { bad.push(dn[k].join('·') + ' 품질 −' + Math.abs(k) + '% (아바타 방송)'); });
    }
    if (p.collab) good.push('합방 연락 ×' + p.collab);
    if (p.deal) good.push('협찬 단가 ×' + p.deal);
    if (p.dealW) good.push('협찬 연락 ×' + p.dealW);
    if (p.tv) good.push('방송 섭외 ×' + p.tv);
    if (p.dono) good.push('라이브 후원 ×' + p.dono);
    if (p.viral) good.push('떡상 확률 +' + Math.round(p.viral * 1000) / 10 + '%p');
    if (p.flop) good.push('떡락 확률 ×' + p.flop);
    if (p.gear) good.push('장비 한 단계 지원');
    if (p.staff) good.push('편집자 지원');
    if (p.cut && p.cut < 1) bad.push('광고 수익 ' + Math.round((1 - p.cut) * 100) + '% 회사 몫');
    if (p.tired) bad.push('퇴근 후 촬영: 컨디션 소모 ×' + p.tired);
    return { good: good, bad: bad };
  }
  // 소속되면 바로 받는 것: 장비, 편집자, 데뷔 구독자
  function joinCorp(s, co) {
    var lines = [], p = co.perk;
    s.corp = { id: co.id, since: s.day };
    for (var i = 0; i < (p.gear || 0); i++) {
      var sl = ['mic', 'cam', 'pc'].sort(function (a, b) { return s.gear[a] - s.gear[b]; })[0];
      if (s.gear[sl] < 3) { s.gear[sl] += 1; lines.push({ label: D.GEAR[sl].name, v: 1, text: D.GEAR[sl].tiers[s.gear[sl]].name }); }
    }
    if (p.staff && s.gear.staff < p.staff) { s.gear.staff = p.staff; lines.push({ label: '편집자', v: 1, text: D.GEAR.staff.tiers[s.gear.staff].name }); }
    if (p.debut) { s.subs += p.debut; s.peak = Math.max(s.peak, s.subs); lines.push({ label: '데뷔 구독자', v: 1, text: '+' + p.debut.toLocaleString('ko-KR') }); }
    addLog(s, co.name + ' 소속이 됐다.', 'up');
    if (p.avatar && !s.vt) { var vr = vtDebut(s, p.avatar, { free: true, fresh: true, agency: co.id }); if (vr.ok) lines.push({ label: '아바타', v: 1, text: vr.avatar.name }); }
    return lines;
  }
  // 방송 중에 영입 제안을 할 수 있는 MCN: 스탯 조건이 맞는 곳
  function corpOffers(s) {
    return D.COMPANIES.filter(function (co) {
      return co.kind === 'mcn' && !(s.vt && co.noVt) && Object.keys(co.need).every(function (k) { return k === 'subs' || k === 'suneung' || s.stats[k] >= co.need[k]; });
    });
  }
  function corpInfo(co) {
    var t = perkText(co);
    return { id: co.id, name: co.name, where: co.where, good: t.good.slice(0, 2).join(', '), cut: Math.round((1 - (co.perk.cut || 1)) * 100) + '%' };
  }
  function corpWeight(s, e) {
    if (!corpOf(s)) return 1;
    if (COLLAB_EVENTS[e.id]) return perk(s, 'collab', 1);
    if (e.id === 'sponsor') return perk(s, 'dealW', 1);
    if (e.id === 'tv') return perk(s, 'tv', 1);
    return 1;
  }

  // ── 정규 콘텐츠 ──
  function madeTotal(s) { var t = 0; for (var k in s.made) t += s.made[k]; return t; }
  function shareOf(s, cid) { var t = madeTotal(s); return t ? (s.made[cid] || 0) / t : 0; }
  function isRegular(s, cid) { return !!(s.regular && s.regular[cid]); }
  // 지금부터 이 콘텐츠만 올리면 몇 편 뒤에 정규가 되나
  function toRegular(s, cid) {
    if (isRegular(s, cid)) return 0;
    var n = s.made[cid] || 0, t = madeTotal(s), r = TUNE.regShare;
    return Math.max(1, TUNE.regMin - n, Math.ceil((r * t - n) / (1 - r) - 1e-9));
  }
  function updateRegular(s) {
    var out = { added: [], dropped: [] }, t = madeTotal(s);
    Object.keys(s.made).forEach(function (cid) {
      var sh = s.made[cid] / t, c = CONTENT_BY[cid];
      if (!c) return;
      if (!s.regular[cid] && s.made[cid] >= TUNE.regMin && sh >= TUNE.regShare) {
        s.regular[cid] = s.day; out.added.push(cid);
        addLog(s, '「' + c.name + '」 정규 편성! 채널 영상의 ' + Math.round(sh * 100) + '%. 이제 식상하지 않다.', 'up');
      } else if (s.regular[cid] && sh < TUNE.regDrop) {
        delete s.regular[cid]; out.dropped.push(cid);
        addLog(s, '「' + c.name + '」 정규 편성이 끝났다. (비중 ' + Math.round(sh * 100) + '%)', 'mid');
      }
    });
    return out;
  }
  // 채널 구성: 많이 올린 순
  function mix(s) {
    var t = madeTotal(s);
    return Object.keys(s.made).filter(function (cid) { return CONTENT_BY[cid]; }).map(function (cid) {
      return { cid: cid, n: s.made[cid], share: t ? s.made[cid] / t : 0, regular: isRegular(s, cid) };
    }).sort(function (a, b) { return b.n - a.n; });
  }

  // ── 다른 스트리머들 ──
  function relOf(s, id) { return (s.rel && s.rel[id]) || 0; }
  function relLabel(r) { return r <= -2 ? '앙숙' : r === -1 ? '서먹함' : r === 0 ? '아는 사이' : r === 1 ? '합방 동료' : r === 2 ? '친구' : '절친'; }
  function npcSubs(s, n) { return n.subs || Math.max(300, Math.round(s.subs * n.k / 10) * 10); }
  // 사건이 상대를 고르는 방식: peer(아무나) friend(친구 이상) cold(만났지만 사이가 안 좋음) duo(합방해 본 사람) last(마지막 합방 상대) 또는 id
  function npcCands(s, sel) {
    var pool = D.NPCS.filter(function (n) { return n.char !== s.char && !(s.vt && n.face); });   // 얼굴 합방은 버튜버와 안 한다
    var met = function (n) { return s.rel && Object.prototype.hasOwnProperty.call(s.rel, n.id); };
    if (sel === 'peer') return pool.filter(function (n) { return !n.big; });
    if (sel === 'friend') return pool.filter(function (n) { return !n.big && relOf(s, n.id) >= 2; });
    if (sel === 'cold') return pool.filter(function (n) { return !n.big && met(n) && relOf(s, n.id) <= 0; });
    if (sel === 'duo') return pool.filter(function (n) { return !n.big && s.duo && s.duo[n.id] > 0; });
    if (sel === 'last') return pool.filter(function (n) { return n.id === s.collabWith; });
    if (sel === 'big') return pool.filter(function (n) { return n.big && !n.vt === !s.vt; });   // 버튜버면 버튜버 선배가 부른다
    return pool.filter(function (n) { return n.id === sel; });
  }
  // 주인공 캐릭터, 같은 플랫폼 사람, (내가 버튜버면) 버튜버끼리 더 자주 엮인다
  function npcW(s, n) { return (n.char ? 2 : 1) * (s && n.plat === s.plat ? 1.5 : 1) * (s && s.vt && n.vt ? 2 : 1); }
  function pickNpc(R, list, s) {
    var tot = 0; list.forEach(function (n) { tot += npcW(s, n); });
    var r = R() * tot;
    for (var i = 0; i < list.length; i++) { r -= npcW(s, list[i]); if (r <= 0) return list[i]; }
    return list[list.length - 1];
  }
  function npcInfo(s, n) {
    var subs = npcSubs(s, n), met = s.rel && Object.prototype.hasOwnProperty.call(s.rel, n.id), P = PLAT_BY[n.plat] || PLAT_BY.yt;
    return {
      id: n.id, name: n.name, channel: n.channel, char: n.char || null, icon: n.icon || null, img: n.img || null, subs: subs, rel: relOf(s, n.id), met: !!met,
      plat: P.id, platName: P.short, unit: P.unit, vt: !!n.vt, face: !!n.face, big: !!n.big, cat: n.cat, stat: n.stat, prof: n.prof || null,
      who: (n.channel.indexOf(n.name) >= 0 ? '「' + n.channel + '」' : n.name + ' · 「' + n.channel + '」') + ' ' + (P.id === 'yt' ? '' : P.short + ' ') + P.unit + ' ' + man(subs) + (met ? ' · ' + relLabel(relOf(s, n.id)) : '')
    };
  }
  // 인맥 목록: 만난 적 있는 사람만, 사이 좋은 순
  function mates(s) {
    return D.NPCS.filter(function (n) { return n.char !== s.char && s.rel && Object.prototype.hasOwnProperty.call(s.rel, n.id); })
      .map(function (n) { var i = npcInfo(s, n); i.label = relLabel(i.rel); i.duo = (s.duo && s.duo[n.id]) || 0; return i; })
      .sort(function (a, b) { return b.rel - a.rel || b.duo - a.duo; });
  }
  // 방송인 목록: 만난 사람 먼저(사이 좋은 순), 나머지는 모르는 사이
  function roster(s) {
    return D.NPCS.filter(function (n) { return n.char !== s.char; }).map(function (n) {
      var i = npcInfo(s, n); i.label = i.met ? relLabel(i.rel) : '모르는 사이'; i.duo = (s.duo && s.duo[n.id]) || 0; i.noCollab = !!(s.vt && n.face); return i;
    }).sort(function (a, b) { return (b.met - a.met) || (b.rel - a.rel) || (b.duo - a.duo); });
  }

  function statName(k) { for (var i = 0; i < D.STATS.length; i++) if (D.STATS[i].id === k) return D.STATS[i].name; return k; }

  // ── 영상 한 편 ──
  function fillText(R, str) {
    return str.replace(/\{(\w+)\}/g, function (m, k) {
      if (k === 'n') return String(rint(R, 2, 9));
      if (k === 'm') return String(rint(R, 2, 4));
      return D.FILL[k] ? pick(R, D.FILL[k]) : m;
    });
  }
  function makeComments(R, c, rec, s) {
    var pools = [];
    var tier = rec.viral ? 'viral' : rec.flop ? 'bad' : rec.stars >= 4 ? 'good' : rec.stars <= 1 ? 'bad' : 'mid';
    pools.push(D.COMMENTS[tier], D.COMMENTS[c.id] || D.COMMENTS.mid, rec.stars >= 3 ? D.COMMENTS.good : D.COMMENTS.mid);
    var clean = s && hasSkill(s, 'cmt');
    var used = {}, out = [];
    rec.cleaned = 0;
    for (var i = 0; i < 3; i++) {
      var pool = pools[i];
      if (clean && pool === D.COMMENTS.bad) { pool = D.COMMENTS.mid; rec.cleaned += 1 + Math.floor(R() * 3); }
      var t, guard = 0;
      do { t = pick(R, pool); guard++; } while (used[t] && guard < 10);
      used[t] = 1;
      out.push({ nick: pick(R, D.NICKS), text: t, likes: Math.max(1, Math.round(rec.likes * (0.04 / (i + 1)) * (0.5 + R()))) });
    }
    if (clean) out.unshift({ nick: s.channel, text: pick(R, D.PINS), likes: Math.max(1, Math.round(rec.likes * 0.06)), pinned: true, by: mgrOf(s).name });
    return out;
  }

  function consumeBuffs(s) {
    var m = 1;
    s.buffs.forEach(function (b) { m *= b.mult; b.uses -= 1; });
    s.buffs = s.buffs.filter(function (b) { return b.uses > 0; });
    return m;
  }

  function produce(s, cid, R) {
    R = R || Math.random;
    var c = CONTENT_BY[cid];
    var chk = canMake(s, c);
    if (!chk.ok) return { error: chk.why };
    var q = quality(s, c) * (0.85 + R() * 0.3);
    var qm = Math.pow(q / qref(s), TUNE.qExp), qn = q * 16 / qref(s);   // qn: 예전 눈금(16)으로 맞춘 품질
    var trend = trendMult(s, c);
    var ctr = 1 + s.stats.cre * 0.005 + sv(s, 'look') * 0.004 + (s.trait === 'face' ? 0.1 : 0);
    var P = c.live ? platOf(s) : null, ramp = P ? platRamp(s) : 1;
    var buff = consumeBuffs(s);
    var reg = isRegular(s, c.id);
    var fat = fatigue(s, c);
    var crew = s.flags.crew ? TUNE.crewMult : 1;
    var reach = TUNE.baseReach + TUNE.subsReach * Math.pow(s.subs, TUNE.subsExp);
    var noise = Math.exp(gauss(R) * (c.spread || 0.33));
    var pv = viralChance(s, c), pf0 = Math.max(0.02, TUNE.flopBase - qn * TUNE.flopQ) * (reg ? TUNE.regFlop : 1) * perk(s, 'flop', 1) * platFlop(s, c);
    var pf = pf0 * (hasSkill(s, 'flop') ? TUNE.mgrFlop : 1);
    var rv = R(), rf = R();
    var viral = rv < pv, flop = !viral && rf < pf;
    var saved = !viral && !flop && rf < pf0;   // 매니저 검수가 아니었으면 떡락이었다
    var vm = viral ? 3 + R() * 9 : flop ? 0.25 + R() * 0.25 : 1;
    var views = Math.max(3, Math.round(reach * qm * c.appeal * trend * ctr * buff * fat * crew * noise * vm * ramp));
    var conv = convRate(s, c);
    var gained = Math.round(views * conv * (flop ? 0.5 : 1));
    var likes = Math.round(views * (0.025 + s.stats.kind * 0.0006 + (viral ? 0.01 : 0)));
    var cmts = Math.max(1, Math.round(views * 0.0035));
    var ad = s.monetized ? Math.round(views * TUNE.rpm * (1 + s.stats.int * 0.008) * adCut(s)) : 0;
    var dono = c.live ? Math.round(Math.pow(views, 0.8) * (8 + s.stats.talk * 1.5 + s.stats.kind * 0.8 + (c.cat === '음악' ? s.stats.sing : 0)) * (s.trait === 'owl' ? 1.3 : 1) * perk(s, 'dono', 1) * platDono(s) * (s.vt ? TUNE.vtDono : 1)) : 0;
    if (c.id === 'charity') dono = 0;
    var cost = costOf(s, c), price = c.price || 0;
    var st = stars(s, c);

    s.energy = Math.max(0, s.energy - cost);
    s.money += ad + dono - price;
    s.earned += ad + dono;
    s.mental = clamp(s.mental + (c.mental || 0) + (viral ? 6 : 0) - (flop ? (hasSkill(s, 'cmt') ? TUNE.mgrFlopMental : 6) : 0), 0, 100);
    var expGain = Math.round(14 + c.cost * 0.7 + qn * 0.6 + (viral ? 25 : 0));
    s.exp += expGain;
    s.subs += gained; s.views += views;
    s.pool += views * c.tail;
    s.videos += 1; s.lastUpload = s.day;
    if (c.live) { s.counts.live++; s.platN++; s.platLive[s.plat] = (s.platLive[s.plat] || 0) + 1; }
    if (viral) { s.counts.viral++; s.counts.up++; }
    if (flop) { s.counts.flop++; s.counts.down++; }

    var rec = {
      day: s.day, cid: c.id, cat: c.cat, title: fillText(R, pick(R, D.TITLES[c.id])), thumb: pick(R, D.THUMB[c.id]),
      views: views, gained: gained, likes: likes, cmts: cmts, ad: ad, dono: dono, price: price, money: ad + dono,
      viral: viral, flop: flop, live: !!c.live, stars: st, q: Math.round(q * 10) / 10, exp: expGain, cost: cost, buff: buff, trend: trend > 1, fatigue: fat < 1 ? Math.round((1 - fat) * 100) : 0,
      regular: reg, crew: crew > 1, regNew: [], regDrop: [], saved: saved, mgr: s.mgr ? mgrOf(s).name : null,
      plat: P ? P.id : null, ramp: ramp < 1 ? ramp : 0, vt: s.vt ? s.vt.tier : 0
    };
    rec.comments = makeComments(R, c, rec, s);
    s.recent.unshift(rec); if (s.recent.length > 12) s.recent.pop();
    if (!s.best || views > s.best.views) s.best = { title: rec.title, views: views, day: s.day, cid: c.id };
    s.mood = viral ? 'up' : flop ? 'down' : 'base';
    addLog(s, (c.live ? P.short + ' 라이브 ' : '업로드 ') + '「' + rec.title + '」 조회수 ' + views.toLocaleString('ko-KR') + (viral ? ' — 떡상!' : flop ? ' — 망했다' : ''), viral ? 'up' : flop ? 'down' : 'mid');
    s.made[c.id] = (s.made[c.id] || 0) + 1;
    var rg = updateRegular(s);
    rec.regNew = rg.added; rec.regDrop = rg.dropped;
    var same = s.recent.slice(0, 6).filter(function (r) { return r.cat === c.cat; }).length;
    return { rec: rec, ctx: { content: true, last: rec, sameCat: same } };
  }

  // ── 다른 하루 ──
  function rest(s) {
    var k = (s.trait === 'chill' ? 1.4 : 1);
    var gain = Math.round((40 + s.stats.hp * 1.5) * D.ROOM_REST[s.gear.room] * k * (s.trait === 'owl' ? 0.9 : 1));
    var before = s.energy;
    s.energy = Math.min(maxEnergy(s), s.energy + gain);
    s.mental = clamp(s.mental + Math.round(8 * k), 0, 100);
    s.exp += 4; s.counts.rest++; s.mood = 'base';
    addLog(s, '하루 푹 쉬었다.', 'mid');
    return { energy: s.energy - before, mental: Math.round(8 * k), exp: 4, ctx: { content: false } };
  }
  function outing(s) {
    var k = (s.trait === 'chill' ? 1.4 : 1);
    var price = 30000;
    if (s.money < price) return { error: '외출할 돈이 없다' };
    s.money -= price;
    var m = Math.round(25 * k);
    s.mental = clamp(s.mental + m, 0, 100);
    s.energy = Math.min(maxEnergy(s), s.energy + 10);
    s.exp += 6; s.counts.out++; s.mood = 'up';
    addLog(s, '바람 쐬러 나갔다 왔다.', 'mid');
    return { mental: m, energy: 10, money: -price, exp: 6, ctx: { content: false } };
  }
  function job(s) {
    var cost = 22;
    if (s.energy < cost) return { error: '컨디션 부족' };
    var pay = 60000 + s.stats.int * 1500 + s.stats.hp * 1000;
    s.money += pay; s.energy -= cost; s.mental = clamp(s.mental - 3, 0, 100);
    s.exp += 12; s.counts.job++; s.mood = 'base';
    addLog(s, '편의점 알바로 ' + won(pay) + '을 벌었다.', 'mid');
    return { money: pay, energy: -cost, mental: -3, exp: 12, ctx: { content: false } };
  }

  // ── 장비 ──
  function gearNext(s, slot) {
    var g = D.GEAR[slot]; var lv = s.gear[slot];
    return lv + 1 < g.tiers.length ? g.tiers[lv + 1] : null;
  }
  function buy(s, slot) {
    var nx = gearNext(s, slot);
    if (!nx) return { error: '이미 최고 등급' };
    if (s.money < nx.price) return { error: '돈이 부족하다' };
    s.money -= nx.price; s.gear[slot] += 1;
    if (slot === 'room') s.energy = Math.min(maxEnergy(s), s.energy + 8);
    addLog(s, nx.name + ' 들였다. (' + won(nx.price) + ')', 'mid');
    return { ok: true, tier: nx };
  }

  // ── 하루 끝 ──
  function endDay(s, R) {
    R = R || Math.random;
    var out = { day: s.day };
    var tv = Math.round(s.pool * TUNE.tailShare);
    s.pool = Math.max(0, s.pool - tv);
    var tsubs = Math.round(tv * TUNE.conv * 0.5 * (1 + s.stats.kind * 0.005) * sizeDamp(s));
    var tmoney = s.monetized ? Math.round(tv * TUNE.rpm * adCut(s)) : 0;
    var idle = s.day - s.lastUpload;
    var rate = TUNE.churn * (1 + Math.min(6, Math.max(0, idle - 1)) * 0.5) * Math.max(0.35, 1 - s.stats.kind * 0.012) * (hasSkill(s, 'fans') ? TUNE.mgrFans : 1);
    var churn = Math.round(s.subs * rate);
    var before = s.subs;
    s.subs = Math.max(0, s.subs + tsubs - churn);
    s.views += tv; s.money += tmoney; s.earned += tmoney;
    // 회사원이면 월급(일당으로 계산)
    var sal = perk(s, 'salary', 0);
    if (sal) { s.money += sal; s.earned += sal; out.salary = sal; }
    // 매니저 일당. 못 주면 그만둔다.
    var M = mgrOf(s);
    if (M) {
      if (s.money >= s.mgr.pay) { s.money -= s.mgr.pay; out.mgrPay = s.mgr.pay; }
      else { out.mgrQuit = { name: M.name, role: M.role, icon: M.icon }; fire(s, '일당이 밀려서 ' + M.role + ' ' + jo(M.name, '이') + ' 그만뒀다.', 'down'); }
    }
    var regen = Math.round((8 + s.stats.hp * 0.25) * (s.trait === 'owl' ? 0.9 : 1));
    s.energy = Math.min(maxEnergy(s), s.energy + regen);
    s.mental = clamp(s.mental + 2, 0, 100);
    s.lowStreak = s.energy < maxEnergy(s) * 0.2 ? s.lowStreak + 1 : 0;
    s.peak = Math.max(s.peak, s.subs);
    s.hist.push(s.subs);
    out.tailViews = tv; out.tailSubs = tsubs; out.churn = churn; out.tailMoney = tmoney; out.delta = s.subs - before;
    out.idle = idle;
    s.day += 1;
    if ((s.day - 1) % 7 === 0) {
      var old = s.trend, nt;
      do { nt = pick(R, D.CATS); } while (nt === old);
      s.trend = nt; s.trendDay = s.day; out.trend = nt;
    }
    if (s.day > s.days && !s.endless) s.over = true;
    s.today = null;
    return out;
  }

  // 멘탈이 바닥나면 강제 휴방
  function breakdown(s, R) {
    if (s.mental > 0) return null;
    var lost = Math.round(s.subs * 0.05);
    s.subs -= lost; s.mental = 45; s.energy = maxEnergy(s);
    s.counts.down++;
    addLog(s, '멘탈이 무너져 휴방했다. 구독자 -' + lost.toLocaleString('ko-KR'), 'down');
    var days = [];
    for (var i = 0; i < 2 && !s.over; i++) days.push(endDay(s, R));
    return { lost: lost, days: days };
  }

  function skipDays(s, n, R) {
    var days = [];
    for (var i = 0; i < n && !s.over; i++) days.push(endDay(s, R));
    if (n > 0) addLog(s, n + '일 동안 방송을 쉬었다.', 'down');
    return days;
  }

  // ── 레벨, 마일스톤 ──
  function need(L) { return Math.round(30 + 12 * L + 1.2 * L * L); }
  function levelUps(s) {
    var n = 0;
    while (s.exp >= need(s.level)) { s.exp -= need(s.level); s.level++; s.points += TUNE.pointsPerLevel; n++; }
    if (n) addLog(s, '레벨 ' + s.level + ' 달성! 스탯 포인트 +' + n * TUNE.pointsPerLevel, 'up');
    return n;
  }
  function milestones(s) {
    var got = [];
    D.MILESTONES.forEach(function (m) {
      if (s.subs >= m.subs && !s.reached[m.subs]) {
        s.reached[m.subs] = s.day;
        s.points += m.points; s.mental = clamp(s.mental + m.mental, 0, 100);
        if (m.monetize) s.monetized = true;
        addLog(s, m.title + '! 스탯 포인트 +' + m.points, 'up');
        got.push(m);
      }
    });
    return got;
  }
  function allocate(s, k, d) {
    if (d > 0 && s.points <= 0) return false;
    if (d < 0) return false;
    if (k === 'look' && s.vt) return false;   // 버튜버는 외모를 안 쓴다
    s.stats[k] += 1; s.points -= 1;
    if (k === 'hp') s.energy = Math.min(maxEnergy(s), s.energy + 3);
    return true;
  }

  // ── 사건 ──
  function sponsorFee(s) { return Math.round((200000 + s.subs * 6) * (1 + s.stats.int * 0.01) * (hasSkill(s, 'deal') ? TUNE.mgrDeal : 1) * perk(s, 'deal', 1) / 10000) * 10000; }

  // {name} {last} {fee} {newtrend} {npc} {npcch} {npcsubs} {mgr} {mgrrole} {cand} {candrole} {candfee}, 조사는 {npc:이} {name:을} 처럼
  function fill(str, s, ctx, data) {
    return str.replace(/\{(\w+)(?::([^}]+))?\}/g, function (m, k, p) {
      var v;
      if (k === 'last') v = ctx && ctx.last ? ctx.last.title : (s.recent[0] ? s.recent[0].title : '그 영상');
      else if (k === 'name') v = s.name;
      else if (k === 'fee') v = won(data.fee);
      else if (k === 'newtrend') v = '#' + data.newtrend;
      else if (k === 'npc' && data.npc) v = data.npc.name;
      else if (k === 'npcch' && data.npc) v = data.npc.channel;
      else if (k === 'npcsubs' && data.npc) v = man(data.npc.subs);
      else if (k === 'mgr' && data.mgr) v = data.mgr.name;
      else if (k === 'mgrrole' && data.mgr) v = data.mgr.role;
      else if (k === 'cand' && data.cand) v = data.cand.name;
      else if (k === 'candrole' && data.cand) v = data.cand.role;
      else if (k === 'candfee' && data.cand) v = won(data.cand.fee);
      else if (k === 'corp' && data.corp) v = data.corp.name;
      else if (k === 'corpwhere' && data.corp) v = data.corp.where;
      else if (k === 'corpgood' && data.corp) v = data.corp.good;
      else if (k === 'corpcut' && data.corp) v = data.corp.cut;
      else if (k === 'npcunit' && data.npc) v = (data.npc.plat === 'yt' ? '' : data.npc.platName + ' ') + data.npc.unit;
      else if (k === 'plat' && data.plat) v = data.plat.name;
      else if (k === 'platabout' && data.plat) v = data.plat.about;
      else if (k === 'myplat') v = platOf(s).name;
      else if (k === 'ptn' && platOf(s).partner) v = platOf(s).partner.name;
      else if (k === 'ptnperk' && platOf(s).partner) v = '붙으면 ' + platOf(s).short + ' 라이브 ' + ptnText(platOf(s)) + '.';
      else if (k === 'mycorp' && corpOf(s)) v = corpOf(s).name;
      else return m;
      return p ? jo(v, p) : v;
    });
  }
  // 이적 제안을 할 수 있는 플랫폼: 지금 플랫폼과 유튜브 말고
  function platOffers(s) { return D.PLATFORMS.filter(function (p) { return p.id !== s.plat && p.id !== 'yt'; }); }
  function mgrInfo(m, fee) { return m ? { id: m.id, name: m.name, role: m.role, icon: m.icon, skills: m.skills.slice(), fee: fee == null ? m.fee : fee, pay: m.pay } : null; }
  // 매니저가 있으면 덜 오거나 안 오는 사건
  function mgrWeight(s, e) {
    if ((e.id === 'haters' || e.id === 'clickbait') && hasSkill(s, 'cmt')) return TUNE.mgrHaters;
    if (e.id === 'shady' && hasSkill(s, 'deal')) return 0;
    return 1;
  }
  function instance(e, s, ctx, R) {
    var n = e.npc ? pickNpc(R, npcCands(s, e.npc), s) : null;
    var data = { fee: sponsorFee(s), newtrend: null, npc: n ? npcInfo(s, n) : null, mgr: mgrInfo(mgrOf(s)), cand: null, corp: null, plat: null };
    if (e.plat === 'offer') data.plat = pick(R, platOffers(s));
    if (e.mgr === 'offer') { var cm = mgrOffer(s); if (cm) data.cand = mgrInfo(cm, Math.round(cm.fee * TUNE.mgrApply / 10000) * 10000); }
    if (e.corp === 'offer') { var co = corpOffers(s); if (co.length) data.corp = corpInfo(pick(R, co)); }
    if (e.id === 'trendshift') { var nt; do { nt = pick(R, D.CATS); } while (nt === s.trend); data.newtrend = nt; }
    var f = function (t) { return t ? fill(t, s, ctx, data) : t; };
    var out = function (o) { return o ? { text: f(o.text), fx: o.fx || {} } : null; };
    var text = typeof e.text === 'function' ? e.text(n, s, data) : e.text;
    var choices = typeof e.choices === 'function' ? e.choices(n, s, data) : e.choices;
    return {
      id: e.id, tone: e.tone, title: f(e.title), icon: e.icon, who: data.npc ? data.npc.who : (e.who ? f(e.who) : null), npc: data.npc, data: data,
      text: f(text), fx: e.fx || null,
      choices: choices ? choices.map(function (c) {
        return { label: f(c.label), check: c.check || null, coin: c.coin || null, cost: c.cost || 0, ok: out(c.ok), fail: out(c.fail) };
      }) : null,
      lastRef: ctx && ctx.last ? ctx.last.day + ':' + ctx.last.title : null
    };
  }
  function pickEvent(s, ctx, R) {
    R = R || Math.random; ctx = ctx || {};
    if (s.flags.shady && s.day - (s.flags.shadyDay || 0) >= 4 && R() < 0.28) { s.seen.exposed = s.day; return instance(D.FORCED.exposed, s, ctx, R); }
    if (s.lowStreak >= 2 && !(s.seen.burnout && s.day - s.seen.burnout < 6) && R() < 0.6 * (hasSkill(s, 'sched') ? TUNE.mgrBurnout : 1)) { s.seen.burnout = s.day; return instance(D.FORCED.burnout, s, ctx, R); }
    var chance = ctx.content ? TUNE.eventChance : TUNE.eventChanceIdle;
    if (s.day <= 2 || R() > chance) return null;
    var cands = [], total = 0;
    D.EVENTS.forEach(function (e) {
      if (s.seen[e.id] && s.day - s.seen[e.id] < 9) return;
      if (e.npc && !npcCands(s, e.npc).length) return;
      if (e.mgr === 'offer' && !mgrOffer(s)) return;
      if (e.mgr === 'cur' && !mgrOf(s)) return;
      if (e.corp === 'offer' && !corpOffers(s).length) return;
      if (e.plat === 'offer' && !platOffers(s).length) return;
      if (e.when && !e.when(s, ctx)) return;
      var w = (e.weight ? e.weight(s, ctx) : 1) * mgrWeight(s, e) * corpWeight(s, e);
      if (w <= 0) return;
      cands.push([e, w]); total += w;
    });
    if (!cands.length) return null;
    var r = R() * total;
    for (var i = 0; i < cands.length; i++) {
      r -= cands[i][1];
      if (r <= 0) { s.seen[cands[i][0].id] = s.day; return instance(cands[i][0], s, ctx, R); }
    }
    var last = cands[cands.length - 1][0]; s.seen[last.id] = s.day;
    return instance(last, s, ctx, R);
  }

  function chance(s, check, ev) {
    var mod = Math.floor(sv(s, check.stat) / 2);
    var bonus = ev && PR_EVENTS[ev.id] && hasSkill(s, 'pr') ? TUNE.mgrPr : 0;   // 위기 대응 매니저
    var needRoll = check.dc - mod - bonus;   // d20이 이 값 이상이면 성공
    var p = (21 - clamp(needRoll, 2, 20)) / 20; // 1은 항상 실패, 20은 항상 성공
    return { mod: mod, bonus: bonus, p: clamp(p, 0.05, 0.95) };
  }

  function lastRec(s) { return s.recent[0] || null; }

  function applyFx(s, fx, mult, ev, R) {
    var lines = []; mult = mult || 1; fx = fx || {};
    function add(label, v, fmt) { if (v) lines.push({ label: label, v: v, text: fmt ? fmt(v) : (v > 0 ? '+' : '') + Math.round(v).toLocaleString('ko-KR') }); }
    function m(v) { return v * mult; }
    var dSubs = 0;
    if (fx.subsPct) {
      dSubs = Math.round(s.subs * m(fx.subsPct));
      if (fx.subsPct > 0 && fx.subsMin) dSubs = Math.max(dSubs, Math.round(m(fx.subsMin)));
    }
    if (fx.subs) dSubs += Math.round(m(fx.subs));
    if (fx.boost) {
      var L = lastRec(s);
      if (L) {
        var k = fx.boost[0] + R() * (fx.boost[1] - fx.boost[0]);
        var extra = Math.round(L.views * (k - 1) * mult);
        var g = Math.round(extra * convRate(s, CONTENT_BY[L.cid]));
        var money = s.monetized ? Math.round(extra * TUNE.rpm * adCut(s)) : 0;
        L.views += extra; L.gained += g; L.viral = true; s.views += extra; s.money += money; s.earned += money;
        s.pool += extra * CONTENT_BY[L.cid].tail;
        if (s.best && L.views > s.best.views) s.best = { title: L.title, views: L.views, day: L.day, cid: L.cid };
        dSubs += g;
        add('조회수', extra);
        if (money) add('수익', money, won);
      }
    }
    var N = ev && ev.npc;
    if (fx.npcSubs && N) {
      var gN = Math.round(N.subs * m(fx.npcSubs));
      if (fx.subsMin) gN = Math.max(gN, Math.round(m(fx.subsMin)));
      dSubs += gN;
    }
    if ((fx.tubeSubs || fx.tubeSubsPct) && (!s.school || s.school.tube)) dSubs += Math.round(m(fx.tubeSubs || 0) + s.subs * m(fx.tubeSubsPct || 0));
    if (dSubs) { s.subs = Math.max(0, s.subs + dSubs); s.peak = Math.max(s.peak, s.subs); add('구독자', dSubs); }
    var dMoney = 0;
    if (fx.money) dMoney += fx.money;
    if (fx.moneySubs) dMoney += Math.max(Math.round(s.subs * m(fx.moneySubs)), fx.moneyMin || 0);
    if (fx.sponsor) {
      var fee = Math.round(ev.data.fee * fx.sponsor);
      dMoney += fee;
      if (fx.flag === 'shady') s.shadyMoney += fee;
    }
    if (fx.refund) { dMoney -= s.shadyMoney; s.shadyMoney = 0; }
    if (fx.unpaid) { var U = lastRec(s); if (U && U.ad) { dMoney -= U.ad; U.money -= U.ad; U.ad = 0; } }
    if (dMoney) {
      var mb = s.money; s.money = Math.max(0, s.money + dMoney);   // 빚은 지지 않는다: 있는 만큼만 나간다
      if (dMoney > 0) s.earned += dMoney;
      add('돈', s.money - mb, function (v) { return (v > 0 ? '+' : '-') + won(Math.abs(v)); });
    }
    if (fx.mental) {
      var dm = Math.round(m(fx.mental) * (fx.mental < 0 && s.trait === 'glass' ? 1.4 : 1));
      var b = s.mental; s.mental = clamp(s.mental + dm, 0, 100); add('멘탈', s.mental - b);
    }
    if (fx.energy) { var be = s.energy; s.energy = clamp(s.energy + Math.round(m(fx.energy)), 0, maxEnergy(s)); add('컨디션', s.energy - be); }
    if (fx.exp) { s.exp += Math.round(m(fx.exp)); add('경험치', Math.round(m(fx.exp))); }
    if (fx.points) { s.points += fx.points; add('스탯 포인트', fx.points); }
    if (fx.stats) Object.keys(fx.stats).forEach(function (k) { var v = Math.max(1, Math.round(m(fx.stats[k]))); s.stats[k] += v; add(statName(k), v); });
    if (fx.study && s.school) { var sv = Math.round(m(fx.study)), s0 = s.school.study; s.school.study = Math.max(TUNE.studyMin, s0 + sv); add('공부 점수', s.school.study - s0); }
    if (fx.buff) {
      s.buffs.push({ mult: fx.buff.mult, uses: fx.buff.uses, label: fx.buff.label });
      lines.push({ label: fx.buff.label, v: fx.buff.mult >= 1 ? 1 : -1, text: '다음 ' + fx.buff.uses + '편 조회수 ×' + fx.buff.mult });
    }
    if (fx.flag) { s.flags[fx.flag] = true; if (fx.flag === 'shady') s.flags.shadyDay = s.day; }
    if (fx.unflag) { delete s.flags[fx.unflag]; if (fx.unflag === 'shady') s.counts.scandal++; }
    if (fx.removeLast) { var Rm = lastRec(s); if (Rm) { Rm.removed = true; s.pool *= 0.8; lines.push({ label: '영상', v: -1, text: '비공개 처리' }); } }
    if (fx.gearUp) {
      var slots = ['mic', 'cam', 'pc'].sort(function (a, b) { return s.gear[a] - s.gear[b]; });
      var sl = slots[0];
      if (s.gear[sl] < 3) { s.gear[sl] += 1; lines.push({ label: D.GEAR[sl].name, v: 1, text: D.GEAR[sl].tiers[s.gear[sl]].name }); }
    }
    if (fx.staff) { s.gear.staff = Math.max(s.gear.staff, fx.staff); lines.push({ label: '편집자', v: 1, text: D.GEAR.staff.tiers[s.gear.staff].name }); }
    if (fx.trend) { s.trend = ev.data.newtrend; s.trendDay = s.day; lines.push({ label: '트렌드', v: 1, text: '#' + s.trend }); }
    if (fx.skip) lines.push({ label: '휴방', v: -1, text: fx.skip + '일' });
    if (N && (fx.rel || fx.mend || fx.met || fx.collab)) {
      var r0 = relOf(s, N.id), r1 = r0;
      if (fx.rel) r1 = clamp(r0 + fx.rel, -3, 5);
      if (fx.mend) r1 = Math.max(r1, 0);
      s.rel[N.id] = r1;
      if (fx.collab) { s.duo[N.id] = (s.duo[N.id] || 0) + 1; s.collabWith = N.id; s.counts.collab = (s.counts.collab || 0) + 1; }
      if (r1 !== r0) lines.push({ label: jo(N.name, '과') + ' 사이', v: r1 > r0 ? 1 : -1, text: (r1 > r0 ? '▲ ' : '▼ ') + relLabel(r1) });
    }
    if (fx.uncollab) s.collabWith = null;
    if (fx.hire && ev && ev.data && ev.data.cand) {
      var hr = hire(s, ev.data.cand.id, ev.data.cand.fee);
      if (hr.ok) { add('돈', -hr.fee, function (v) { return '-' + won(Math.abs(v)); }); lines.push({ label: hr.m.role, v: 1, text: hr.m.name + ' 고용' }); }
    }
    if (fx.mgrRaise && s.mgr) {
      var p0 = s.mgr.pay; s.mgr.pay = Math.round(p0 * (1 + fx.mgrRaise) / 1000) * 1000;
      lines.push({ label: '매니저 일당', v: -1, text: won(p0) + ' → ' + won(s.mgr.pay) });
    }
    if (fx.fire && s.mgr) {
      var fm = mgrOf(s); fire(s, jo(fm.name, '이') + ' 떠났다.');
      lines.push({ label: '매니저', v: -1, text: fm.name + ' 떠남' });
    }
    if (fx.corp && ev && ev.data && ev.data.corp && !s.corp) lines = lines.concat(joinCorp(s, CORP_BY[ev.data.corp.id]), [{ label: '소속', v: 1, text: ev.data.corp.name }]);
    if (fx.plat && ev && ev.data && ev.data.plat) { var sp = switchPlat(s, ev.data.plat.id); if (sp.ok) lines.push({ label: '생방송', v: 1, text: jo(sp.plat.short, '으로') + ' 이적' }); }
    if (fx.partner) { var PP = platOf(s); if (PP.partner && !s.ptn[PP.id]) { s.ptn[PP.id] = s.day; lines.push({ label: PP.short, v: 1, text: PP.partner.name }); } }
    if (fx.vtTier) { var vr = vtDebut(s, fx.vtTier, { free: true }); if (vr.ok) lines.push({ label: '아바타', v: 1, text: vr.avatar.name }); }
    if (fx.crew) { s.flags.crew = true; lines.push({ label: '크루', v: 1, text: '떡상즈 결성' }); }
    if (fx.uncrew) { delete s.flags.crew; lines.push({ label: '크루', v: -1, text: '해체' }); }
    return lines;
  }

  function resolve(s, ev, idx, R) {
    R = R || Math.random;
    var res = { ok: true, crit: null, dice: null, text: null, lines: [], skip: 0 };
    if (!ev.choices) {
      res.lines = applyFx(s, ev.fx, 1, ev, R);
      res.skip = (ev.fx && ev.fx.skip) || 0;
    } else {
      var ch = ev.choices[idx], out;
      if (ch.check) {
        var cc = chance(s, ch.check, ev);
        var d = rint(R, 1, 20), total = d + cc.mod + cc.bonus;
        var ok = d === 20 || (d !== 1 && total >= ch.check.dc);
        res.dice = { d: d, mod: cc.mod, bonus: cc.bonus, dc: ch.check.dc, total: total, stat: ch.check.stat, p: cc.p };
        res.crit = d === 20 ? 'crit' : d === 1 ? 'fumble' : null;
        res.ok = ok; out = ok ? ch.ok : ch.fail;
      } else if (ch.coin) {
        res.ok = R() < ch.coin; out = res.ok ? ch.ok : ch.fail;
      } else out = ch.ok;
      res.text = out.text;
      res.lines = applyFx(s, out.fx, res.crit ? 1.5 : 1, ev, R);
      res.skip = (out.fx && out.fx.skip) || 0;
    }
    var tone = ev.tone;
    if (ev.choices) tone = res.lines.some(function (l) { return l.label === '구독자' && l.v < 0; }) ? 'down' : res.lines.some(function (l) { return l.label === '구독자' && l.v > 0; }) ? 'up' : 'mid';
    if (tone === 'up') { s.counts.up++; s.mood = 'up'; } else if (tone === 'down') { s.counts.down++; s.mood = 'down'; }
    res.tone = tone;
    addLog(s, ev.title + (res.text ? ' — ' + res.text : ''), tone);
    return res;
  }


  // ── 학창 시절 ── s.phase가 'school'인 동안. 학기마다 활동 하나, 학교 사건, 학기 끝엔 시험.
  function newSchool(o, R) {
    var s = newGame(o, R);
    s.phase = 'school'; s.money = TUNE.allowance; s.log = [];   // 첫 학기 용돈
    s.school = { term: 0, study: 0, exams: [], suneung: null, sunRoll: null, tube: false, tubes: 0, apps: {}, tries: TUNE.tries, did: {} };
    addLog(s, '고등학교 입학. 꿈은 유튜버.', 'mid');
    return s;
  }
  function inSchool(s) { return s.phase === 'school'; }
  function termOf(s) { return D.TERMS[Math.min(s.school.term, D.TERMS.length - 1)]; }
  function termName(s) { return s.school.term < D.TERMS.length ? D.TERMS[s.school.term].name : '졸업'; }
  function canSchool(s, a) {
    if (a.money < 0 && s.money < -a.money) return { ok: false, why: '용돈이 모자라다 (' + won(-a.money) + ')' };
    return { ok: true };
  }
  function schoolDo(s, id, R) {
    R = R || Math.random;
    if (!inSchool(s) || s.school.term >= D.TERMS.length) return { error: '학창 시절은 끝났다' };
    var a = ACT_BY[id];
    if (!a) return { error: '그런 활동은 없다' };
    var k = canSchool(s, a);
    if (!k.ok) return { error: k.why };
    var term = termOf(s), lines = [];
    Object.keys(a.gain).forEach(function (st, i) {
      var v = a.gain[st] + (term.vac && i === 0 ? 1 : 0);   // 방학엔 시간이 많다
      s.stats[st] += v; lines.push({ label: statName(st), v: 1, text: '+' + v });
    });
    if (a.study) { var s0 = s.school.study; s.school.study = Math.max(TUNE.studyMin, s0 + a.study); if (s.school.study !== s0) lines.push({ label: '공부 점수', v: a.study, text: (a.study > 0 ? '+' : '') + (s.school.study - s0) }); }
    if (a.money) { var mb = s.money; s.money = Math.max(0, s.money + a.money); lines.push({ label: '돈', v: a.money, text: (a.money > 0 ? '+' : '-') + won(Math.abs(s.money - mb)) }); }
    if (a.mental) { var m0 = s.mental; s.mental = clamp(s.mental + a.mental, 0, 100); if (s.mental !== m0) lines.push({ label: '멘탈', v: s.mental - m0, text: (s.mental > m0 ? '+' : '') + (s.mental - m0) }); }
    var tube = a.tube ? schoolTube(s, R) : null;
    if (tube) lines.push({ label: '구독자', v: 1, text: '+' + tube.gained.toLocaleString('ko-KR') });
    s.school.did[id] = (s.school.did[id] || 0) + 1;
    addLog(s, a.name + (tube ? ' — 영상 3편, 구독자 +' + tube.gained.toLocaleString('ko-KR') : ''), tube && tube.viral ? 'up' : 'mid');
    return { act: a, lines: lines, tube: tube, vac: !!term.vac };
  }
  // 학생 채널: 가장 자신 있는 콘텐츠로 영상 몇 편. 할수록 쌓인다.
  function schoolTube(s, R) {
    var first = !s.school.tube, best = null, bq = 0;
    s.school.tube = true; s.school.tubes += 1;
    D.CONTENT.forEach(function (c) {
      if (c.price || (c.need && c.need.subs) || lacks(s, c).length || gate(s, c)) return;
      var q = quality(s, c) * c.appeal; if (q > bq) { bq = q; best = c; }
    });
    var viral = R() < 0.06 + s.stats.cre * 0.004;
    var gained = Math.max(5, Math.round(TUNE.tubeBase * (1 + R()) * Math.pow(bq / TUNE.tubeQ, TUNE.qExp) * (1 + (s.school.tubes - 1) * 0.5) * (viral ? 3 : 1)));
    s.subs += gained; s.peak = Math.max(s.peak, s.subs); s.videos += 3; s.views += gained * 40;
    if (first) addLog(s, '몰래 채널 「' + s.channel + '」을 열었다.', 'mid');
    return { gained: gained, cid: best ? best.id : null, first: first, viral: viral };
  }
  function pickSchoolEvent(s, R) {
    R = R || Math.random;
    if (!inSchool(s) || R() > TUNE.schoolEvent) return null;
    var cands = [], total = 0;
    D.SCHOOL_EVENTS.forEach(function (e) {
      if (s.seen[e.id] != null && s.school.term - s.seen[e.id] < 3) return;
      if (e.when && !e.when(s)) return;
      var w = e.weight ? e.weight(s) : 1;
      if (w > 0) { cands.push([e, w]); total += w; }
    });
    if (!cands.length) return null;
    var r = R() * total, e = cands[cands.length - 1][0];
    for (var i = 0; i < cands.length; i++) { r -= cands[i][1]; if (r <= 0) { e = cands[i][0]; break; } }
    s.seen[e.id] = s.school.term;
    return instance(e, s, {}, R);
  }
  function examGrade(score) { var c = TUNE.examCut; for (var i = 0; i < c.length; i++) if (score >= c[i]) return i + 1; return 9; }
  function examScore(s, d, sun) {
    return TUNE.examBase + s.stats.int * TUNE.examInt + s.school.study * TUNE.examStudy + (d - 10.5) * TUNE.examNoise * (sun ? TUNE.sunNoise : 1) + (s.mental < 30 ? TUNE.examLow : 0);
  }
  // 학기 끝 시험. 내신이면 기록에 쌓이고, 수능이면 한 번뿐이다.
  function schoolExam(s, R) {
    R = R || Math.random;
    var term = termOf(s);
    if (!term.exam) return null;
    var sun = term.exam === '수능', d = rint(R, 1, 20), score = examScore(s, d, sun), g = examGrade(score);
    var prev = s.school.exams.length ? s.school.exams[s.school.exams.length - 1].grade : null;
    var rec = { term: s.school.term, name: term.name, kind: term.exam, grade: g, d: d, score: Math.round(score), prev: prev, low: s.mental < 30 };
    if (sun) { s.school.suneung = g; s.school.sunRoll = d; } else s.school.exams.push(rec);
    addLog(s, term.name + ' ' + (sun ? '수능' : '시험') + ' — ' + g + '등급', g <= 2 ? 'up' : g >= 7 ? 'down' : 'mid');
    return rec;
  }
  function naesin(s) {
    var e = s.school ? s.school.exams : [];
    return e.length ? Math.round(e.reduce(function (a, x) { return a + x.grade; }, 0) / e.length * 10) / 10 : null;
  }
  // 다음 학기로. 용돈이 들어오고 멘탈이 조금 돌아온다. 졸업하면 true.
  function schoolNext(s) {
    s.school.term += 1;
    s.money += TUNE.allowance;
    s.mental = clamp(s.mental + TUNE.termMental, 0, 100);
    return s.school.term >= D.TERMS.length;
  }

  // ── 진로 ──
  function corpNeeds(s, co) {
    return Object.keys(co.need).map(function (k) {
      var v = co.need[k];
      if (k === 'subs') return { key: k, ok: s.subs >= v, have: s.subs, label: '학생 채널 구독자 ' + v.toLocaleString('ko-KR') + '명' };
      if (k === 'suneung') {   // 수능 전이면 아직 모른다
        var sg = s.school ? s.school.suneung : null;
        return { key: k, ok: !!(sg && sg <= v), have: sg, pending: !sg, label: '수능 ' + v + '등급' + (v > 1 ? ' 이내' : '') };
      }
      return { key: k, ok: s.stats[k] >= v, have: s.stats[k], label: statName(k) + ' ' + v };
    });
  }
  function careers(s) {
    return D.COMPANIES.map(function (co) {
      var needs = corpNeeds(s, co), ok = needs.every(function (n) { return n.ok; });
      return { id: co.id, co: co, needs: needs, ok: ok, state: (s.school && s.school.apps[co.id]) || (ok ? 'open' : 'locked'), p: chance(s, co.test).p, perks: perkText(co) };
    });
  }
  function applyCorp(s, id, R) {
    R = R || Math.random;
    var co = CORP_BY[id];
    if (!co || !inSchool(s)) return { error: '지원할 수 없다' };
    if (s.school.apps[id]) return { error: '이미 지원했다' };
    if (s.school.tries <= 0) return { error: '지원 기회를 다 썼다' };
    if (!corpNeeds(s, co).every(function (n) { return n.ok; })) return { error: '서류 조건이 모자라다' };
    var cc = chance(s, co.test), d = rint(R, 1, 20), total = d + cc.mod;
    var ok = d === 20 || (d !== 1 && total >= co.test.dc);
    s.school.tries -= 1; s.school.apps[id] = ok ? 'pass' : 'fail';
    addLog(s, co.name + ' ' + co.test.label + ' — ' + (ok ? '합격' : '불합격'), ok ? 'up' : 'down');
    return { ok: ok, co: co, dice: { d: d, mod: cc.mod, bonus: 0, dc: co.test.dc, total: total, stat: co.test.stat, p: cc.p } };
  }
  // 졸업: 소속을 정하고 1일차로. id가 없으면 혼자 시작한다.
  // o.vt: 소속 없이 개인 버튜버로 시작할 때 아바타 등급(모은 돈으로 산다)
  function graduate(s, id, o) {
    o = o || {};
    if (!inSchool(s)) return { error: '이미 졸업했다' };
    var co = id ? CORP_BY[id] : null;
    if (id && (!co || s.school.apps[id] !== 'pass')) return { error: '합격한 곳만 갈 수 있다' };
    var A = !co && o.vt ? D.AVATARS[o.vt] : null;
    if (!co && o.vt && (!A || TUNE.startMoney + s.money < A.price)) return { error: '아바타 살 돈이 모자라다' };
    var saved = s.money;
    s.phase = null; s.day = 1; s.over = false;
    s.money = TUNE.startMoney + saved; s.mental = 80; s.mood = 'base';
    s.counts = { up: 0, down: 0, viral: 0, flop: 0, live: 0, rest: 0, out: 0, job: 0, scandal: 0, collab: 0 };
    s.seen = {};
    var lines = co ? joinCorp(s, co) : [];
    if (!co) addLog(s, '어디에도 속하지 않고 혼자 시작한다.', 'mid');
    if (A) { var vr = vtDebut(s, A.tier, { fresh: true }); lines.push({ label: '아바타', v: 1, text: A.name }, { label: '돈', v: -1, text: '-' + won(A.price) }); }
    s.energy = maxEnergy(s);
    s.peak = Math.max(s.peak, s.subs); s.hist = [s.subs];
    addLog(s, '채널 「' + s.channel + '」 본격 시작. 구독자 ' + s.subs.toLocaleString('ko-KR') + '명.', 'mid');
    return { ok: true, co: co, lines: lines, saved: saved, vt: A };
  }

  // ── 끝 ──
  function ending(s) {
    var tier = D.ENDINGS.filter(function (e) { return s.subs >= e.min; })[0];
    var top = STAT_IDS.filter(function (k) { return !(k === 'look' && s.vt); }).sort(function (a, b) { return s.stats[b] - s.stats[a]; })[0];
    var title = tier.title;
    var note = null;
    if (s.counts.scandal >= 1 && s.subs < 100000) note = '뒷광고 꼬리표는 끝내 떨어지지 않았다.';
    else if (s.stats.kind >= 30 && s.counts.down <= s.counts.up) note = '댓글창이 유난히 다정한 채널로 남았다.';
    var co = corpOf(s);
    return { title: title, line: tier.line, epithet: D.EPITHETS[top], top: top, note: note, corp: co ? co.name : null, naesin: naesin(s), suneung: s.school ? s.school.suneung : null,
      vt: s.vt ? D.AVATARS[s.vt.tier].name : null, plat: platOf(s).name, ptn: Object.keys(s.ptn || {}).filter(function (k) { return PLAT_BY[k] && PLAT_BY[k].partner; }).map(function (k) { return PLAT_BY[k].short + ' ' + PLAT_BY[k].partner.name; }) };
  }

  function addLog(s, text, tone) {
    var e = { day: s.day, text: text, tone: tone || 'mid' };
    if (s.phase === 'school' && s.school) e.term = termName(s);
    s.log.unshift(e);
    if (s.log.length > 80) s.log.pop();
  }

  root.TS = {
    TUNE: TUNE, STAT_IDS: STAT_IDS, CONTENT_BY: CONTENT_BY,
    rollPool: rollPool, rollTrait: rollTrait, traitOf: traitOf, newGame: newGame,
    maxEnergy: maxEnergy, costOf: costOf, quality: quality, stars: stars, fatigue: fatigue, canMake: canMake, lacks: lacks, viralChance: viralChance, trendMult: trendMult,
    produce: produce, rest: rest, outing: outing, job: job, gearNext: gearNext, buy: buy,
    endDay: endDay, breakdown: breakdown, skipDays: skipDays, need: need, levelUps: levelUps, milestones: milestones, allocate: allocate,
    pickEvent: pickEvent, resolve: resolve, chance: chance, ending: ending, statName: statName, won: won, sponsorFee: sponsorFee,
    upgrade: upgrade, jo: jo, man: man, isRegular: isRegular, shareOf: shareOf, toRegular: toRegular, mix: mix,
    relOf: relOf, relLabel: relLabel, mates: mates, NPC_BY: NPC_BY,
    MGR_BY: MGR_BY, mgrOf: mgrOf, hasSkill: hasSkill, mgrOffer: mgrOffer, canHire: canHire, hire: hire, fire: fire,
    CORP_BY: CORP_BY, ACT_BY: ACT_BY, corpOf: corpOf, perkText: perkText, adCut: adCut,
    newSchool: newSchool, inSchool: inSchool, termName: termName, canSchool: canSchool, schoolDo: schoolDo, pickSchoolEvent: pickSchoolEvent,
    schoolExam: schoolExam, examGrade: examGrade, naesin: naesin, schoolNext: schoolNext, careers: careers, applyCorp: applyCorp, graduate: graduate,
    PLAT_BY: PLAT_BY, platOf: platOf, ptnOf: ptnOf, ptnText: ptnText, platRamp: platRamp, platCat: platCat, switchPlat: switchPlat, gate: gate, visible: visible,
    avatarOf: avatarOf, sv: sv, vtLoss: vtLoss, canVt: canVt, vtDebut: vtDebut, roster: roster, npcInfo: npcInfo
  };
})(typeof window !== 'undefined' ? window : globalThis);
