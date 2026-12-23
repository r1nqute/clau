'use strict';
// 저장되는 것, 뽑기, 밥상, 업경. 화면은 모른다.
(function () {
  const B = window.B, C = B.CAST;

  B.fresh = () => ({
    v: 2, ep: 0, at: null,                    // ep 끝낸 화, at 읽다 만 자리 {e, i}
    coin: 0, rice: 0, pot: 1,                 // 은화(닢), 쌀(되), 밥상의 반찬 수
    own: { dawn: { n: 1, b: 0 } },            // n 울림, b 함께 싸운 횟수, t 사연을 읽었는가, s 새로 왔는가
    party: ['dawn'], face: 'dawn',
    pulls: 0, dry: 0, ten: false,             // 친 횟수, 셋이 안 나온 횟수, 첫 열 번을 썼는가
    bell: 0, lost: [], called: [], named: [], kings: {}, pick: {}, end: null, ends: 0, tips: {}, wins: 0
  });
  B.G = B.fresh();
  B.lost = id => B.G.lost.includes(id);
  B.has = id => !!B.G.own[id];
  B.save = () => B.store.set('run', B.G);
  B.load = () => { const s = B.store.get('run'); if (s && s.v === 2) B.G = Object.assign(B.fresh(), s); return !!(s && s.v === 2); };
  B.opt = Object.assign({ fast: 0, auto: 0, calm: 0, big: 0, cut: 1 }, B.store.get('opt') || {});
  B.setOpt = (k, v) => { B.opt[k] = v; B.store.set('opt', B.opt); };

  // ───── 밥상: 한솥밥을 먹는 사람은 함께 자란다 ─────
  // 반찬이 하나 늘 때마다 모두의 힘과 체력이 7% 오른다
  B.DISH = ['흰밥', '단무지', '김', '달걀 두 개', '콩나물', '신김치', '미역국', '어묵볶음', '말린 물고기', '절인 청어', '감자전', '코코넛 밥', '양고기 조금', '보말죽', '메밀묵', '젖은 만두피로 빚은 만두', '고구마', '렌틸콩 수프', '플랫브레드', '플랜테인 튀김', '떡볶이', '두부조림', '빙떡', '토마토 달걀볶음', '감자 뢰스티', '굴국', '팥죽', '삶은 문어', '잡채', '식혜', '떡국', '달걀 세 개', '올 사람 몫의 밥 한 그릇'];
  B.POTMAX = B.DISH.length;
  B.potCost = L => 20 + 4 * L;
  B.potMul = L => 1 + 0.07 * ((L || B.G.pot) - 1);
  B.feed = () => { const G = B.G, c = B.potCost(G.pot); if (G.pot >= B.POTMAX || G.rice < c) return false; G.rice -= c; G.pot++; B.save(); return true; };
  B.statOf = id => { const o = B.G.own[id] || { n: 1 }, k = B.potMul() * (1 + 0.08 * (o.n - 1)); return { id, pow: C[id].pow * k, hp: C[id].hp * k, n: o.n }; };
  B.teamOf = L => (L || B.G.party).filter(B.has).map(B.statOf);

  // 자리를 알아서 짠다. 힘과 갈래, 그리고 빈 막이를 본다
  B.advise = function (foe) {
    const ids = Object.keys(B.G.own), f = foe || {}, sc = id => { const m = C[id], s = B.statOf(id), sh = m.base.map(b => b[0]); return s.pow * 1.6 + s.hp * 0.5 + (m.ring || 1.4) * 1.5 + ((f.weak || []).includes(m.way) ? 5 : 0) - ((f.stout || []).includes(m.way) ? 4 : 0) + (sh.includes('quick') || sh.includes('draw') ? 1.5 : 0); };
    const L = ids.sort((a, b) => sc(b) - sc(a)), out = []; let wall = 0;
    const guard = id => C[id].base.some(b => ['wall', 'mix', 'heal'].includes(b[0]));
    for (const id of L) { if (out.length >= 5) break; if (out.length >= 3 && wall < 2 && !guard(id) && L.filter(x => !out.includes(x) && guard(x)).length) continue; out.push(id); if (guard(id)) wall++; }
    const order = id => { const k = C[id].base.map(b => b[0]); return (k.includes('open') || k.includes('slow') ? 0 : k.includes('wall') ? 1 : k.includes('draw') || k.includes('bind') ? 2 : k.includes('quick') ? 5 : 3) + C[id].pow / 40; };
    return out.sort((a, b) => order(a) - order(b));
  };

  // 싸우러 나갈 때 다섯이 안 찼으면 채운다
  B.muster = function (foe) { const G = B.G, have = Object.keys(G.own).length; G.party = G.party.filter(B.has); if (G.party.length >= Math.min(5, have)) return; for (const id of B.advise(foe)) if (G.party.length < 5 && !G.party.includes(id)) G.party.push(id); for (const id in G.own) if (G.party.length < 5 && !G.party.includes(id)) G.party.push(id); B.save(); };

  // ───── 종 치기(뽑기) ─────
  B.FARE = 33;                                 // 차비 한 사람 몫
  B.RATE = { 1: 0.60, 2: 0.32, 3: 0.08 };
  B.PITY = 33;                                 // 서른세 번 안에는 반드시 세 번 울린다
  B.RINGMAX = 5;
  // 한 번 친다. 이미 온 사람보다 아직 안 온 사람이 세 배 잘 듣는다
  B.pullOne = function (rnd, min) {
    const G = B.G; rnd = rnd || Math.random; let r = rnd(), ring = r < B.RATE[3] ? 3 : r < B.RATE[3] + B.RATE[2] ? 2 : 1;
    G.dry++; if (G.dry >= B.PITY) ring = 3; if (min && ring < min) ring = min; if (ring === 3) G.dry = 0;
    const P = B.POOL[ring], w = P.map(id => B.has(id) ? 1 : 3), sum = w.reduce((a, b) => a + b, 0); let t = rnd() * sum, id = P[P.length - 1];
    for (let i = 0; i < P.length; i++) { t -= w[i]; if (t < 0) { id = P[i]; break; } }
    G.pulls++; return Object.assign({ ring }, B.gain(id));
  };
  B.gain = function (id) {
    const G = B.G, o = G.own[id];
    if (!o) { G.own[id] = { n: 1, b: 0, s: 1 }; return { id, fresh: true }; }
    if (o.n < B.RINGMAX) { o.n++; return { id, up: o.n }; }
    const back = [0, 11, 22, 66][C[id].ring || 1]; G.coin += back; return { id, back };
  };
  // 열 번에는 두 번 넘게 울리는 사람이 반드시 하나 있다. 맨 처음 열 번에는 세 번 울리는 사람도 하나
  B.pullTen = function (rnd) {
    const G = B.G, first = !G.ten, out = []; G.ten = true;
    for (let i = 0; i < 10; i++) out.push(B.pullOne(rnd, i === 9 ? (first && !out.some(x => x.ring === 3) ? 3 : !out.some(x => x.ring > 1) ? 2 : 0) : 0));
    B.save(); return out;
  };

  // ───── 진짜 시계로 우는 종 ─────
  // 2027년 1월 1일 0시(서울)에 처음 울고, 그 뒤로 서른세 시간마다 운다. 거꾸로도 센다.
  B.ZERO = Date.UTC(2026, 11, 31, 15); B.STEP = 33 * 3600e3;
  B.bellNo = t => Math.floor(((t || Date.now()) - B.ZERO) / B.STEP);
  B.bellAt = n => B.ZERO + n * B.STEP;
  B.bellDue = function () { const n = B.bellNo(); if (!B.G.bell) return 1; return Math.min(3, Math.max(0, n - (B.G.bell - 1e6))); };
  B.bellTake = function () { const d = B.bellDue(); if (!d) return 0; B.G.bell = 1e6 + B.bellNo(); B.G.coin += d * B.FARE; B.save(); return d; };
  B.span = function (ms) { const m = Math.max(0, Math.floor(ms / 60e3)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m % 60}분` : `${m}분`; };

  // ───── 업경 ─────
  B.WGRADE = w => w < 10 ? '깃' : w < 100 ? '낟알' : w < 1000 ? '돌' : w < 10000 ? '쇠' : w < 100000 ? '산' : '별';
  // 새벽의 무게: 312근에서 시작해 이름을 찾아 주고 매듭을 묶을 때마다 는다
  B.weight = () => { const G = B.G; return 312 + G.named.length * 24 + G.ep * 61 + Object.keys(G.kings).length * 900 + (G.end ? 4100 : 0); };
  B.left = () => B.CALLERS.length - B.G.called.length;   // 새벽을 기억하는 사람
  // 쓰러지면 누군가 이름을 불러 준다. 어머니는 맨 마지막이다
  B.callOne = function () { const G = B.G, n = B.CALLERS.length; let L = []; for (let i = 0; i < n; i++) if (!G.called.includes(i)) L.push(i); if (!L.length) return null; const pool = L.length > 6 ? L.filter(i => i < n - 6) : [L[0]]; const i = B.pick(pool.length ? pool : L); G.called.push(i); B.save(); return { i, who: B.CALLERS[i][0], line: B.CALLERS[i][1] }; };

  // ───── 내놓기 ─────
  B.offer = function (n, rnd) {
    const G = B.G, left = B.LOSS_KEYS.filter(k => !G.lost.includes(k) && k !== 'rain' && k !== 'why'), se = B.shuffle(left.filter(k => B.LOSS[k].sense), rnd), me = B.shuffle(left.filter(k => !B.LOSS[k].sense), rnd), out = [];
    for (const l of n % 2 ? [se, me, me] : [se, se, me]) if (l.length) out.push(l.shift());
    while (out.length < 3 && (se.length || me.length)) out.push((se.length ? se : me).shift());
    return B.shuffle(out, rnd);
  };
  B.lose = id => { if (!B.lost(id)) B.G.lost.push(id); B.save(); B.wearLoss && B.wearLoss(); };
})();
