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
    eventChance: 0.42, eventChanceIdle: 0.25
  };

  var STAT_IDS = D.STATS.map(function (x) { return x.id; });
  var CONTENT_BY = {}; D.CONTENT.forEach(function (c) { CONTENT_BY[c.id] = c; });

  function rint(R, a, b) { return a + Math.floor(R() * (b - a + 1)); }
  function pick(R, arr) { return arr[Math.floor(R() * arr.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function gauss(R) { var u = 1 - R(), v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function won(n) { return '₩' + Math.round(n).toLocaleString('ko-KR'); }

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
      counts: { up: 0, down: 0, viral: 0, flop: 0, live: 0, rest: 0, out: 0, job: 0, scandal: 0 },
      lastUpload: 0, lowStreak: 0, shadyMoney: 0, mood: 'base', today: null
    };
    s.energy = maxEnergy(s);
    addLog(s, '채널 「' + s.channel + '」 개설. 구독자 0명에서 시작한다.', 'mid');
    return s;
  }

  // ── 파생 수치 ──
  function maxEnergy(s) { return Math.round(60 + s.stats.hp * 3 + s.gear.room * 8); }
  function costOf(s, c) { return Math.max(4, Math.round(c.cost * D.STAFF_COST[s.gear.staff])); }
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
    return Math.min(TUNE.viralCap, p);
  }
  // 채널이 클수록 구독 전환은 둔해진다(이미 볼 사람은 다 봤다)
  function sizeDamp(s) { return Math.pow(1 + s.subs / TUNE.convS0, -TUNE.convK); }
  function convRate(s, c) {
    return TUNE.conv * c.conv * (1 + s.stats.talk * 0.008 + s.stats.kind * 0.006) * sizeDamp(s);
  }
  // 같은 컨텐츠를 연달아 하면 시청자가 질린다
  function fatigue(s, c) {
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
    if ((c.price || 0) > s.money) return { ok: false, why: '제작비 ' + won(c.price) + ' 필요' };
    return { ok: true };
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
  function makeComments(R, c, rec) {
    var pools = [];
    var tier = rec.viral ? 'viral' : rec.flop ? 'bad' : rec.stars >= 4 ? 'good' : rec.stars <= 1 ? 'bad' : 'mid';
    pools.push(D.COMMENTS[tier], D.COMMENTS[c.id] || D.COMMENTS.mid, rec.stars >= 3 ? D.COMMENTS.good : D.COMMENTS.mid);
    var used = {}, out = [];
    for (var i = 0; i < 3; i++) {
      var t, guard = 0;
      do { t = pick(R, pools[i]); guard++; } while (used[t] && guard < 10);
      used[t] = 1;
      out.push({ nick: pick(R, D.NICKS), text: t, likes: Math.max(1, Math.round(rec.likes * (0.04 / (i + 1)) * (0.5 + R()))) });
    }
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
    var fat = fatigue(s, c);
    var reach = TUNE.baseReach + TUNE.subsReach * Math.pow(s.subs, TUNE.subsExp);
    var noise = Math.exp(gauss(R) * (c.spread || 0.33));
    var pv = viralChance(s, c), pf = Math.max(0.02, TUNE.flopBase - q * TUNE.flopQ);
    var viral = R() < pv, flop = !viral && R() < pf;
    var vm = viral ? 3 + R() * 9 : flop ? 0.25 + R() * 0.25 : 1;
    var views = Math.max(3, Math.round(reach * qm * c.appeal * trend * ctr * buff * fat * noise * vm));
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
    s.mental = clamp(s.mental + (c.mental || 0) + (viral ? 6 : 0) - (flop ? 6 : 0), 0, 100);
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
      viral: viral, flop: flop, live: !!c.live, stars: st, q: Math.round(q * 10) / 10, exp: expGain, cost: cost, buff: buff, trend: trend > 1, fatigue: fat < 1 ? Math.round((1 - fat) * 100) : 0
    };
    rec.comments = makeComments(R, c, rec);
    s.recent.unshift(rec); if (s.recent.length > 12) s.recent.pop();
    if (!s.best || views > s.best.views) s.best = { title: rec.title, views: views, day: s.day, cid: c.id };
    s.mood = viral ? 'up' : flop ? 'down' : 'base';
    addLog(s, (c.live ? '라이브 ' : '업로드 ') + '「' + rec.title + '」 조회수 ' + views.toLocaleString('ko-KR') + (viral ? ' — 떡상!' : flop ? ' — 망했다' : ''), viral ? 'up' : flop ? 'down' : 'mid');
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
    var rate = TUNE.churn * (1 + Math.min(6, Math.max(0, idle - 1)) * 0.5) * Math.max(0.35, 1 - s.stats.kind * 0.012);
    var churn = Math.round(s.subs * rate);
    var before = s.subs;
    s.subs = Math.max(0, s.subs + tsubs - churn);
    s.views += tv; s.money += tmoney; s.earned += tmoney;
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
  function sponsorFee(s) { return Math.round((200000 + s.subs * 6) * (1 + s.stats.int * 0.01) / 10000) * 10000; }

  function fill(str, s, ctx, data) {
    return str.replace(/\{(\w+)\}/g, function (m, k) {
      if (k === 'last') return ctx && ctx.last ? ctx.last.title : (s.recent[0] ? s.recent[0].title : '그 영상');
      if (k === 'name') return s.name;
      if (k === 'fee') return won(data.fee);
      if (k === 'newtrend') return '#' + data.newtrend;
      return m;
    });
  }
  function instance(e, s, ctx, R) {
    var data = { fee: sponsorFee(s), newtrend: null };
    if (e.id === 'trendshift') { var nt; do { nt = pick(R, D.CATS); } while (nt === s.trend); data.newtrend = nt; }
    return {
      id: e.id, tone: e.tone, title: e.title, icon: e.icon, who: e.who || null, data: data,
      text: fill(e.text, s, ctx, data), fx: e.fx || null,
      choices: e.choices ? e.choices.map(function (c) {
        return { label: c.label, check: c.check || null, coin: c.coin || null, cost: c.cost || 0, ok: c.ok, fail: c.fail || null };
      }) : null,
      lastRef: ctx && ctx.last ? ctx.last.day + ':' + ctx.last.title : null
    };
  }
  function pickEvent(s, ctx, R) {
    R = R || Math.random; ctx = ctx || {};
    if (s.flags.shady && s.day - (s.flags.shadyDay || 0) >= 4 && R() < 0.28) { s.seen.exposed = s.day; return instance(D.FORCED.exposed, s, ctx, R); }
    if (s.lowStreak >= 2 && !(s.seen.burnout && s.day - s.seen.burnout < 6) && R() < 0.6) { s.seen.burnout = s.day; return instance(D.FORCED.burnout, s, ctx, R); }
    var chance = ctx.content ? TUNE.eventChance : TUNE.eventChanceIdle;
    if (s.day <= 2 || R() > chance) return null;
    var cands = [], total = 0;
    D.EVENTS.forEach(function (e) {
      if (s.seen[e.id] && s.day - s.seen[e.id] < 9) return;
      if (e.when && !e.when(s, ctx)) return;
      var w = e.weight ? e.weight(s, ctx) : 1;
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

  function chance(s, check) {
    var mod = Math.floor(s.stats[check.stat] / 2);
    var needRoll = check.dc - mod;           // d20이 이 값 이상이면 성공
    var p = (21 - clamp(needRoll, 2, 20)) / 20; // 1은 항상 실패, 20은 항상 성공
    return { mod: mod, p: clamp(p, 0.05, 0.95) };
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
    if (dMoney) { s.money += dMoney; if (dMoney > 0) s.earned += dMoney; add('돈', dMoney, function (v) { return (v > 0 ? '+' : '-') + won(Math.abs(v)); }); }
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
        var cc = chance(s, ch.check);
        var d = rint(R, 1, 20), total = d + cc.mod;
        var ok = d === 20 || (d !== 1 && total >= ch.check.dc);
        res.dice = { d: d, mod: cc.mod, dc: ch.check.dc, total: total, stat: ch.check.stat, p: cc.p };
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
    pickEvent: pickEvent, resolve: resolve, chance: chance, ending: ending, statName: statName, won: won, sponsorFee: sponsorFee
  };
})(typeof window !== 'undefined' ? window : globalThis);
