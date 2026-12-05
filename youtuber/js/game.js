/* 떡상일지 — 규칙. 화면 코드가 없어서 node로도 돌아간다(밸런스 시뮬레이션용). */
(function (root) {
  'use strict';
  var D = root.TS_DATA;

  var TUNE = {
    days: 100,
    startMoney: 300000,
    statBase: 3, poolBase: 12, poolDice: 3, rerolls: 3, startCap: 15,
    pointsPerLevel: 3,
    baseReach: 300, subsReach: 12.5, subsExp: 0.68, qRef: 16, qExp: 1.6,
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
    mgrApply: 0.5          // 지원서로 오면 계약금 절반
  };

  var STAT_IDS = D.STATS.map(function (x) { return x.id; });
  var CONTENT_BY = {}; D.CONTENT.forEach(function (c) { CONTENT_BY[c.id] = c; });
  var NPC_BY = {}; D.NPCS.forEach(function (n) { NPC_BY[n.id] = n; });
  var MGR_BY = {}; D.MANAGERS.forEach(function (m) { MGR_BY[m.id] = m; });
  // 위기 대응 매니저가 판정을 돕는 사건
  var PR_EVENTS = { past: 1, haters: 1, copyright: 1, wrecker: 1, exposed: 1, collabfire: 1, beef: 1 };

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
      v: 1, day: 1, days: TUNE.days, over: false, endless: false,
      name: o.name || '하나', channel: o.channel || '하나TV', char: o.char || 'hana', trait: o.trait || 'lucky',
      stats: stats, points: 0, level: 1, exp: 0,
      energy: 0, mental: 80,
      subs: 0, peak: 0, views: 0, money: TUNE.startMoney, earned: 0, monetized: false,
      gear: { mic: 0, cam: 0, pc: 0, room: 0, staff: 0 },
      trend: pick(R, D.CATS), trendDay: 1,
      buffs: [], videos: 0, recent: [], best: null, pool: 0,
      hist: [0], log: [], flags: {}, seen: {}, reached: {},
      made: {}, regular: {}, rel: {}, duo: {}, collabWith: null, mgr: null,
      counts: { up: 0, down: 0, viral: 0, flop: 0, live: 0, rest: 0, out: 0, job: 0, scandal: 0, collab: 0 },
      lastUpload: 0, lowStreak: 0, shadyMoney: 0, mood: 'base', today: null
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
    if (s.money < 0) s.money = 0;   // 예전 버전에서 돈이 마이너스로 내려간 저장
    if (s.flags && s.flags.collab) {
      var pool = npcCands(s, 'peer');
      if (pool.length) { var n = pool[s.day % pool.length]; s.collabWith = n.id; s.rel[n.id] = s.rel[n.id] || 0; s.duo[n.id] = s.duo[n.id] || 1; }
      delete s.flags.collab;
    }
    return s;
  }

  // ── 파생 수치 ──
  function maxEnergy(s) { return Math.round(60 + s.stats.hp * 3 + s.gear.room * 8); }
  function costOf(s, c) { return Math.max(4, Math.round(c.cost * D.STAFF_COST[s.gear.staff] * (hasSkill(s, 'sched') ? TUNE.mgrSched : 1))); }
  function skill(s, c) {
    var v = 0; Object.keys(c.w).forEach(function (k) { v += c.w[k] * s.stats[k]; }); return v;
  }
  function traitMult(s, c) {
    var t = s.trait;
    if (t === 'stomach' && (c.id === 'mukbang' || c.id === 'cook')) return 1.25;
    if (t === 'goldhand' && (c.id === 'shorts' || c.id === 'react' || c.id === 'game')) return 1.15;
    if (t === 'otaku' && (c.id === 'game' || c.id === 'horror')) return 1.25;
    if (t === 'nerd' && c.cat === '지식') return 1.2;
    return 1;
  }
  function moodMult(s) { return s.mental >= 70 ? 1.05 : s.mental >= 30 ? 1 : s.mental >= 15 ? 0.85 : 0.7; }
  function quality(s, c) {
    var gear = 1 + D.GEAR_BONUS[s.gear[c.gear]] + D.ROOM_BONUS[s.gear.room] + D.STAFF_Q[s.gear.staff];
    return skill(s, c) * gear * traitMult(s, c) * moodMult(s);
  }
  function trendMult(s, c) { return s.trend === c.cat ? TUNE.trendMult + s.stats.agi * TUNE.trendAgi : 1; }
  function viralChance(s, c) {
    var p = TUNE.viralBase + s.stats.cre * TUNE.viralCre + (c.viral || 0) + (s.trend === c.cat ? TUNE.viralTrend : 0) + (s.trait === 'lucky' ? 0.03 : 0);
    return Math.min(TUNE.viralCap, p) * (isRegular(s, c.id) ? TUNE.regViral : 1);
  }
  // 채널이 클수록 구독 전환은 둔해진다(이미 볼 사람은 다 봤다)
  function sizeDamp(s) { return Math.pow(1 + s.subs / TUNE.convS0, -TUNE.convK); }
  function convRate(s, c) {
    return TUNE.conv * c.conv * (1 + s.stats.talk * 0.008 + s.stats.kind * 0.006) * sizeDamp(s) * (isRegular(s, c.id) ? TUNE.regConv : 1);
  }
  // 같은 컨텐츠를 연달아 하면 시청자가 질린다. 정규 콘텐츠는 시청자가 기다리는 거라 질리지 않는다.
  function fatigue(s, c) {
    if (isRegular(s, c.id)) return 1;
    var n = s.recent.slice(0, 5).filter(function (r) { return r.cid === c.id; }).length;
    return Math.max(0.55, 1 - n * TUNE.fatigue);
  }
  function stars(s, c) {
    var q = quality(s, c);
    var x = Math.pow(q / TUNE.qRef, TUNE.qExp) * c.appeal * trendMult(s, c) * fatigue(s, c);
    return x < 0.3 ? 1 : x < 0.6 ? 2 : x < 1.2 ? 3 : x < 2.4 ? 4 : 5;
  }
  function lacks(s, c) {
    var out = [];
    if (c.need) Object.keys(c.need).forEach(function (k) {
      if (k === 'subs') { if (s.subs < c.need.subs) out.push('구독자 ' + c.need.subs.toLocaleString('ko-KR') + '명'); }
      else if (s.stats[k] < c.need[k]) out.push(statName(k) + ' ' + c.need[k]);
    });
    return out;
  }
  function canMake(s, c) {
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
    var pool = D.NPCS.filter(function (n) { return n.char !== s.char; });
    var met = function (n) { return s.rel && Object.prototype.hasOwnProperty.call(s.rel, n.id); };
    if (sel === 'peer') return pool.filter(function (n) { return !n.big; });
    if (sel === 'friend') return pool.filter(function (n) { return !n.big && relOf(s, n.id) >= 2; });
    if (sel === 'cold') return pool.filter(function (n) { return !n.big && met(n) && relOf(s, n.id) <= 0; });
    if (sel === 'duo') return pool.filter(function (n) { return !n.big && s.duo && s.duo[n.id] > 0; });
    if (sel === 'last') return pool.filter(function (n) { return n.id === s.collabWith; });
    return pool.filter(function (n) { return n.id === sel; });
  }
  function pickNpc(R, list) {
    var tot = 0; list.forEach(function (n) { tot += n.char ? 2 : 1; });
    var r = R() * tot;
    for (var i = 0; i < list.length; i++) { r -= list[i].char ? 2 : 1; if (r <= 0) return list[i]; }
    return list[list.length - 1];
  }
  function npcInfo(s, n) {
    var subs = npcSubs(s, n), met = s.rel && Object.prototype.hasOwnProperty.call(s.rel, n.id);
    return {
      id: n.id, name: n.name, channel: n.channel, char: n.char || null, icon: n.icon || null, subs: subs, rel: relOf(s, n.id), met: !!met,
      who: (n.channel.indexOf(n.name) >= 0 ? '「' + n.channel + '」' : n.name + ' · 「' + n.channel + '」') + ' 구독자 ' + man(subs) + (met ? ' · ' + relLabel(relOf(s, n.id)) : '')
    };
  }
  // 인맥 목록: 만난 적 있는 사람만, 사이 좋은 순
  function mates(s) {
    return D.NPCS.filter(function (n) { return n.char !== s.char && s.rel && Object.prototype.hasOwnProperty.call(s.rel, n.id); })
      .map(function (n) { var i = npcInfo(s, n); i.label = relLabel(i.rel); i.duo = (s.duo && s.duo[n.id]) || 0; return i; })
      .sort(function (a, b) { return b.rel - a.rel || b.duo - a.duo; });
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
    var qm = Math.pow(q / TUNE.qRef, TUNE.qExp);
    var trend = trendMult(s, c);
    var ctr = 1 + s.stats.cre * 0.005 + (s.trait === 'face' ? 0.1 : 0);
    var buff = consumeBuffs(s);
    var reg = isRegular(s, c.id);
    var fat = fatigue(s, c);
    var crew = s.flags.crew ? TUNE.crewMult : 1;
    var reach = TUNE.baseReach + TUNE.subsReach * Math.pow(s.subs, TUNE.subsExp);
    var noise = Math.exp(gauss(R) * (c.spread || 0.33));
    var pv = viralChance(s, c), pf0 = Math.max(0.02, TUNE.flopBase - q * TUNE.flopQ) * (reg ? TUNE.regFlop : 1);
    var pf = pf0 * (hasSkill(s, 'flop') ? TUNE.mgrFlop : 1);
    var rv = R(), rf = R();
    var viral = rv < pv, flop = !viral && rf < pf;
    var saved = !viral && !flop && rf < pf0;   // 매니저 검수가 아니었으면 떡락이었다
    var vm = viral ? 3 + R() * 9 : flop ? 0.25 + R() * 0.25 : 1;
    var views = Math.max(3, Math.round(reach * qm * c.appeal * trend * ctr * buff * fat * crew * noise * vm));
    var conv = convRate(s, c);
    var gained = Math.round(views * conv * (flop ? 0.5 : 1));
    var likes = Math.round(views * (0.025 + s.stats.kind * 0.0006 + (viral ? 0.01 : 0)));
    var cmts = Math.max(1, Math.round(views * 0.0035));
    var ad = s.monetized ? Math.round(views * TUNE.rpm * (1 + s.stats.int * 0.008) * (s.flags.mcn ? 0.7 : 1)) : 0;
    var dono = c.live ? Math.round(Math.pow(views, 0.8) * (8 + s.stats.talk * 1.5 + s.stats.kind * 0.8) * (s.trait === 'owl' ? 1.3 : 1)) : 0;
    if (c.id === 'charity') dono = 0;
    var cost = costOf(s, c), price = c.price || 0;
    var st = stars(s, c);

    s.energy = Math.max(0, s.energy - cost);
    s.money += ad + dono - price;
    s.earned += ad + dono;
    s.mental = clamp(s.mental + (c.mental || 0) + (viral ? 6 : 0) - (flop ? (hasSkill(s, 'cmt') ? TUNE.mgrFlopMental : 6) : 0), 0, 100);
    var expGain = Math.round(14 + c.cost * 0.7 + q * 0.6 + (viral ? 25 : 0));
    s.exp += expGain;
    s.subs += gained; s.views += views;
    s.pool += views * c.tail;
    s.videos += 1; s.lastUpload = s.day;
    if (c.live) s.counts.live++;
    if (viral) { s.counts.viral++; s.counts.up++; }
    if (flop) { s.counts.flop++; s.counts.down++; }

    var rec = {
      day: s.day, cid: c.id, cat: c.cat, title: fillText(R, pick(R, D.TITLES[c.id])), thumb: pick(R, D.THUMB[c.id]),
      views: views, gained: gained, likes: likes, cmts: cmts, ad: ad, dono: dono, price: price, money: ad + dono,
      viral: viral, flop: flop, live: !!c.live, stars: st, q: Math.round(q * 10) / 10, exp: expGain, cost: cost, buff: buff, trend: trend > 1, fatigue: fat < 1 ? Math.round((1 - fat) * 100) : 0,
      regular: reg, crew: crew > 1, regNew: [], regDrop: [], saved: saved, mgr: s.mgr ? mgrOf(s).name : null
    };
    rec.comments = makeComments(R, c, rec, s);
    s.recent.unshift(rec); if (s.recent.length > 12) s.recent.pop();
    if (!s.best || views > s.best.views) s.best = { title: rec.title, views: views, day: s.day, cid: c.id };
    s.mood = viral ? 'up' : flop ? 'down' : 'base';
    addLog(s, (c.live ? '라이브 ' : '업로드 ') + '「' + rec.title + '」 조회수 ' + views.toLocaleString('ko-KR') + (viral ? ' — 떡상!' : flop ? ' — 망했다' : ''), viral ? 'up' : flop ? 'down' : 'mid');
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
    var tmoney = s.monetized ? Math.round(tv * TUNE.rpm * (s.flags.mcn ? 0.7 : 1)) : 0;
    var idle = s.day - s.lastUpload;
    var rate = TUNE.churn * (1 + Math.min(6, Math.max(0, idle - 1)) * 0.5) * Math.max(0.35, 1 - s.stats.kind * 0.012) * (hasSkill(s, 'fans') ? TUNE.mgrFans : 1);
    var churn = Math.round(s.subs * rate);
    var before = s.subs;
    s.subs = Math.max(0, s.subs + tsubs - churn);
    s.views += tv; s.money += tmoney; s.earned += tmoney;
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
    s.stats[k] += 1; s.points -= 1;
    if (k === 'hp') s.energy = Math.min(maxEnergy(s), s.energy + 3);
    return true;
  }

  // ── 사건 ──
  function sponsorFee(s) { return Math.round((200000 + s.subs * 6) * (1 + s.stats.int * 0.01) * (hasSkill(s, 'deal') ? TUNE.mgrDeal : 1) / 10000) * 10000; }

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
      else return m;
      return p ? jo(v, p) : v;
    });
  }
  function mgrInfo(m, fee) { return m ? { id: m.id, name: m.name, role: m.role, icon: m.icon, skills: m.skills.slice(), fee: fee == null ? m.fee : fee, pay: m.pay } : null; }
  // 매니저가 있으면 덜 오거나 안 오는 사건
  function mgrWeight(s, e) {
    if ((e.id === 'haters' || e.id === 'clickbait') && hasSkill(s, 'cmt')) return TUNE.mgrHaters;
    if (e.id === 'shady' && hasSkill(s, 'deal')) return 0;
    return 1;
  }
  function instance(e, s, ctx, R) {
    var n = e.npc ? pickNpc(R, npcCands(s, e.npc)) : null;
    var data = { fee: sponsorFee(s), newtrend: null, npc: n ? npcInfo(s, n) : null, mgr: mgrInfo(mgrOf(s)), cand: null };
    if (e.mgr === 'offer') { var cm = mgrOffer(s); if (cm) data.cand = mgrInfo(cm, Math.round(cm.fee * TUNE.mgrApply / 10000) * 10000); }
    if (e.id === 'trendshift') { var nt; do { nt = pick(R, D.CATS); } while (nt === s.trend); data.newtrend = nt; }
    var f = function (t) { return t ? fill(t, s, ctx, data) : t; };
    var out = function (o) { return o ? { text: f(o.text), fx: o.fx || {} } : null; };
    var text = typeof e.text === 'function' ? e.text(n, s, data) : e.text;
    var choices = typeof e.choices === 'function' ? e.choices(n, s, data) : e.choices;
    return {
      id: e.id, tone: e.tone, title: e.title, icon: e.icon, who: data.npc ? data.npc.who : (e.who ? f(e.who) : null), npc: data.npc, data: data,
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
      if (e.when && !e.when(s, ctx)) return;
      var w = (e.weight ? e.weight(s, ctx) : 1) * mgrWeight(s, e);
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
    var mod = Math.floor(s.stats[check.stat] / 2);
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
        var money = s.monetized ? Math.round(extra * TUNE.rpm * (s.flags.mcn ? 0.7 : 1)) : 0;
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
    if (dSubs) { s.subs = Math.max(0, s.subs + dSubs); add('구독자', dSubs); }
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

  // ── 끝 ──
  function ending(s) {
    var tier = D.ENDINGS.filter(function (e) { return s.subs >= e.min; })[0];
    var top = STAT_IDS.slice().sort(function (a, b) { return s.stats[b] - s.stats[a]; })[0];
    var title = tier.title;
    var note = null;
    if (s.counts.scandal >= 1 && s.subs < 100000) note = '뒷광고 꼬리표는 끝내 떨어지지 않았다.';
    else if (s.stats.kind >= 30 && s.counts.down <= s.counts.up) note = '댓글창이 유난히 다정한 채널로 남았다.';
    return { title: title, line: tier.line, epithet: D.EPITHETS[top], top: top, note: note };
  }

  function addLog(s, text, tone) {
    s.log.unshift({ day: s.day, text: text, tone: tone || 'mid' });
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
    MGR_BY: MGR_BY, mgrOf: mgrOf, hasSkill: hasSkill, mgrOffer: mgrOffer, canHire: canHire, hire: hire, fire: fire
  };
})(typeof window !== 'undefined' ? window : globalThis);
