'use strict';
// 마지막 밤. 서른세 자리가 제 번호를 한 번씩 친다.
(function () {
  const B = window.B, h = B.h, C = B.CAST;
  const TOTAL = 10108000000;                       // 2086년에 사는 사람. 모두 이름이 있다

  // 치면서 하는 말. 셋째 칸은 치고 난 뒤의 한 줄
  const SAY = {
    adebayo: ['손녀 생일이 1월 9일입니다. 정시에 가겠습니다. ……약속해 버렸네요.', '벼락은 치지 않았다.'],
    ioane: ['고향이 그립다. 이 말을 하는 데 오래 걸렸다.'],
    abeba: ['하늘에 해가 없으니 오늘은 앞줄에 서도 되겠군요.'],
    arthur: ['아무도 안 물어보셨지만 말씀드리겠습니다. 저는 지금 기쁩니다.'],
    shirin: ['종은 달궈서 세게 때려야 소리가 나요. 사람도 조금은 그렇고요.'],
    courier: ['어머니, 저 잘 지내요. ……방금 들리셨어요?', '이번에는 모두가 들었다.'],
    lucia: ['딸, 이건 광고 아니야. 건너뛰지 마.'],
    mustafa: ['이거 치고 나면 자도 됩니까. 스물여덟 해 만입니다.'],
    mio: ['적어 두었어요. 1월 1일, 열 번째는 제가 쳤다고. 내일의 저에게.'],
    hangyeol: ['안 보고 칠게요. ……들어갔어요?'],
    junjun: ['앙코르가 스물한 번 남았습니다!'],
    sri: ['볍씨도 이 소리를 듣고 있을 거예요. 막내 논이 제일 좋아하겠네요.'],
    ganbat: ['발은 붙이고 친다. 그래야 땅까지 간다.'],
    oreum: ['신발 좀 빌려줘. ……땅이 차네. 좋다.', '오름이 맨발로 땅에 섰다.'],
    hwadeok: ['쳤으니까 갈게요. 떡볶이 불어요.'],
    zhou: ['오늘이 보름째입니다. 하루만 더 있다 가겠습니다.'],
    saiphon: ['이 잔, 이제 마셔도 되겠나. 혼자는 말고. 같이 드세.'],
    nurse: ['오늘 밤에는 저도 꿈을 꾸면 좋겠어요. 종 치는 꿈이요.'],
    fates: ['(할머니) 실이 안 보인다. (대학생) 저희 거요? (재단사) 모두의 것이요. 잘된 거예요.'],
    marama: ['방금 태어났네, 새해. 잘 우는구나. 그럼 됐어.'],
    nasrin: ['맥박 좋습니다. 이 종, 건강해요.'],
    emilia: ['길 잃은 분들, 이 소리를 따라오세요. 여기예요.'],
    akua: ['이건 이야기 아니고 진짜야. 우리 다 살았어. ……봐, 안 꿰매지지?'],
    caster: ['내일은 맑습니다. 안 믿으셔도 괜찮습니다.', '십만 명이 믿는다고 손을 들었다.'],
    kadri: ['뒤를 안 봐도 알아요. 다들 숨 쉬었죠? 자.'],
    nino: ['이건 안 무겁네요. 같이 들어서 그런가.'],
    rustam: ['손바닥이 얼얼하군. ……이거였지. 아프다는 게.'],
    nadia: ['이 종소리에는 거짓이 없습니다. 제가 보증하지요.'],
    vera: ['받을 빚은 다 받았어. 이제 한 사람한테 미안하다고 하면 끝나. ……갔다 올게.'],
    nokjon: ['이번은 공짜로 치겠습니다. 영수증은… 됐습니다.', '서기가 끊어 주었다.'],
    seogi: ['3청 서기입니다. 대신 치겠습니다. 영수증은 나중에 끊지요.'],
    ingrid: ['바닥으로 들었다. 크다.', '고양이가 놀라서 뛰었다. 발소리가 났다.'],
    tiare: ['섬 이름 아흔여섯 개, 전부 실었어. 나머지 네 개는 다음 바퀴에.'],
    otgon: ['팔꿈치 들었어요. 봤죠? 방금 봤죠?'],
    kai: ['늦으면 반값인데, 이건 안 늦었다.'],
    sundeok: ['사천 명, 하나도 안 빼고 불렀주.'],
    josele: ['무거운 것부터 하겠습니다. ……가볍습니다. 이름은 여럿이 들수록 그렇습니다.']
  };
  const KNOW = { laugh: 3, house: 4, why: 2, letter: 1 };
  const NAMES = '덕배 순덕 스틸레 리가야 하신토 달리사이 마테오 하늘 은솔 도윤 가람 민재 시그리드 하콘 페르 바다 산 이네스 아마 라일라 준 하루 미르 소라 테오 엘리 노라 카림 유나 디에고 아냐 타오 마리 응우옌 파티마 레오 지우 서연 민준 이반 올가 사미 엠마 후안 치카 아르준 프리야 콰메 제이 봄 여름 가을 겨울'.split(' ');

  B.ROOM.last = function (el, arg) {
    arg = arg || {}; const G = B.G; let n = 0, rem = TOTAL, shown = TOTAL, auto = false, dead = false, tm = 0, step = null;
    const kind = [], tally = { on: 0, fr: 0, me: 0, no: 0 };
    const friends = B.FRIENDS.filter(B.has).sort((a, b) => (a === 'seogi') - (b === 'seogi')), keeps = B.LOSS_KEYS.filter(k => !B.lost(k) && !B.LOSS[k].world), calls = B.CALLERS.map((c, i) => ({ who: c[0], line: c[1], i })).filter(c => !G.called.includes(c.i));
    // 새벽을 오래 안 사람부터 온다
    calls.sort((a, b) => b.i - a.i); for (const x of ['광화문 해치', '사라진 노인']) { const i = calls.findIndex(c => c.who === x); if (i >= 0) calls.splice(i, 1); }

    const stage = h('div.stage'), cnt = h('div.cnt'), remB = h('b'), seats = h('div.seats33', { 'aria-hidden': 'true' }), body = h('div.lbody', { 'aria-live': 'polite' }), fly = h('div.fly', { 'aria-hidden': 'true' }), flash = h('div.lflash');
    for (let i = 0; i < 33; i++) seats.appendChild(h('i'));
    const autoB = B.btn('fsw', () => { auto = !auto; autoB.classList.toggle('on', auto); autoB.setAttribute('aria-pressed', auto); if (auto && step) step(); }, '잇따라 친다');
    B.put(el, [stage, fly, flash, h('header.lhead', cnt, h('div.rem', '아직 부르지 못한 이름', remB)), body]);
    const wait = ms => new Promise(r => { tm = setTimeout(r, B.quick ? 4 : ms); });

    function look(key, crop) { const im = B.fill(key, '', crop); im.style.opacity = 0; stage.appendChild(im); requestAnimationFrame(() => requestAnimationFrame(() => { im.style.opacity = 1; })); const old = [...stage.children].slice(0, -1); setTimeout(() => old.forEach(x => x.remove()), 950); }
    function head() { B.clear(cnt).append(B.N(Math.min(34, n)), h('small', '번 울렸다')); }
    function count(to, ms) { rem = to; const from = shown, t0 = performance.now(); const run = t => { if (dead) return; const k = Math.min(1, (t - t0) / (ms || 700)), e = 1 - (1 - k) ** 3; shown = k === 1 ? to : Math.round(from + (to - from) * e); remB.textContent = B.N(shown.toLocaleString('ko-KR')); if (k < 1) requestAnimationFrame(run); }; if (B.quick) { shown = to; remB.textContent = B.N(to.toLocaleString('ko-KR')); } else requestAnimationFrame(run); }
    function mark(i, k) { kind[i] = k; tally[k]++; const x = seats.children[i - 1]; x.className = k; }
    const boom = v => { B.audio.bell(v); B.ripple(el, 4); if (!B.calm()) { flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); } };

    function page(o) { // {title, sub, line, note, act:[[글,함수]…], list}
      B.clear(body); if (o.title) body.appendChild(h('h2', o.title)); if (o.sub) body.appendChild(h('p.lk', o.sub)); if (o.line) body.appendChild(h('p.lq', o.line)); if (o.list) body.appendChild(o.list);
      if (n < 32 && !o.end) body.appendChild(seats); if (o.act) body.appendChild(B.btn('main', o.act[1], o.act[0])); if (n < 32 && !o.end) body.appendChild(h('div.lsw', autoB, arg.back ? B.btn('fsw', () => arg.back(), '나중에') : B.btn('fsw', () => B.go('lobby'), '그만둔다')));
    }

    // 한 번 친다
    async function strike(i, k, know, after) {
      step = null; n = i; head(); mark(i, k); boom(0.55 + i * 0.01); if (know) count(Math.max(0, rem - know)); const b = body.querySelector('.main'); if (b) b.disabled = true; const L = body.querySelector('.empt'); if (L) for (const x of L.children) x.disabled = true;
      if (after) { body.querySelector('.lq').append(h('span.lafter', after)); await wait(auto ? 1500 : 1300); } await wait(auto ? 650 : 520); if (!dead) next();
    }
    function person(i, id, k) { const m = C[id], s = SAY[id] || [m.quote]; look('p_' + id); page({ title: m.name, sub: B.T(`${k === 'on' ? `${i}번 ${m.seatName}` : `${i}번 자리를 대신`} · 떠올린 이름 ${m.know[0].toLocaleString('ko-KR')}`) + ` · ${m.know[1]}`, line: m.sign ? `『${s[0]}』` : `“${s[0]}”`, act: ['친다', step = () => strike(i, k, m.know[0], s[1])] }); }

    function next() {
      const i = n + 1; if (auto) tm = setTimeout(() => { if (auto && step) step(); }, B.quick ? 4 : 1700);
      if (i === 33) return final();
      if (i === 5) { look('b_bosingak'); page({ title: '\u2003', sub: B.T('5번 자리'), line: '누가 앞으로 나왔다. 본 적이 있는 사람 같았다.', act: ['지켜본다', step = () => strike(5, 'no', 98, '종이 울렸다. 누가 쳤는지는 아무도 기억하지 못했다. 서기의 장부에는 ‘확인함’이라고만 적혀 있었다.')] }); return; }
      if (i === 29) { look('x_old_strike'); page({ title: '노인', sub: B.T('29번 문지기') + ' · 떠올린 이름은 말해 주지 않았다', line: '“지난번 서른세 번째는 내가 쳤지. 이번에는 내 번호만 친다.”', act: ['친다', step = () => strike(29, 'on', 0)] }); return; }
      const id = B.SEATS[i]; if (B.has(id)) return person(i, id, 'on');
      // 빈자리
      look('g_bell'); const L = [], f = friends[0], c = calls[0], m = keeps[0];
      if (f) L.push([`${C[f].name}`, C[f].job, () => { friends.shift(); person(i, f, 'fr'); }]);
      if (c) L.push([c.who, `“${c.line}”`, () => { calls.shift(); stand(i, c.who, `“${c.line}”`, 30 + c.i * 53 % 270, '새벽을 기억하는 사람'); }]);
      if (m) L.push([B.LOSS[m].t, '내놓지 않은 것', () => { keeps.shift(); look('x_dawn_bell'); page({ title: B.LOSS[m].t, sub: '새벽이 아직 가지고 있는 것', line: `‘${B.LOSS[m].keep}’. 그것을 떠올리며 내가 쳤다.`, act: ['친다', step = () => strike(i, 'me', KNOW[m] || 1)] }); again(); }]);
      if (!L.length) L.push(['종로에 온 사람', '줄 맨 앞에서 손을 들었다', () => stand(i, '종로에 온 사람', '“저도 쳐도 돼요?”', 61, '이름은 치고 나서 물어보기로 했다')]);
      const go = x => { step = null; x[2](); }; step = () => go(L[0]);
      page({ title: B.T(`${i}번 ${C[id].seatName}`), line: '의자가 비어 있다. 누가 대신 칠까?', list: h('div.empt', L.map(x => h('button', { type: 'button', onclick: () => { B.audio.wake(); B.tap(); go(x); } }, h('b', x[0]), h('span', x[1])))) });
    }
    const again = () => { if (auto) { clearTimeout(tm); tm = setTimeout(() => { if (auto && step) step(); }, B.quick ? 4 : 1500); } };
    function stand(i, who, line, know, sub) { look('b_square'); page({ title: who, sub: B.T(`${i}번 자리를 대신 · 떠올린 이름 ${know}`) + ' · ' + sub, line, act: ['친다', step = () => strike(i, 'me', know)] }); again(); }
    { const p0 = person; person = function (i, id, k) { p0(i, id, k); if (k === 'fr') again(); }; }

    // 서른세 번째
    function final() {
      auto = false; autoB.classList.remove('on'); clearTimeout(tm); look('x_dawn_bell');
      page({ end: 1, title: '윤새벽', sub: B.T('33번 자리. 이름이 없다'), line: '마지막 자리에는 이름도 힘도 적혀 있지 않았다. 종 치는 사람의 자리라서 그렇다고, 노인이 말했다.', act: ['친다', crack] });
    }
    async function crack() {
      n = 33; head(); mark(33, 'on'); B.audio.bell(0.5, { dur: 0.3 }); B.audio.play('tear', { vol: 1 }); if (!B.calm()) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } look('x_dawn_shock');
      page({ end: 1, line: '가지가 부러졌다. 서른세 번째는 반만 울렸다.' }); await wait(2600); if (dead) return;
      look('b_square'); page({ end: 1, line: '조용했다.' }); await wait(2200); if (dead) return;
      page({ end: 1, line: '그때 네거리 어디쯤에서, 누가 옆 사람의 이름을 불렀다.' }); names(3); await wait(2600); if (dead) return;
      let k = 0; const all = tally.on === 32 && tally.no === 1, cut = [0.72, 0.5, 0.3, 0.12, all ? 0 : 0.35], T = ['종때에는 이름을 부르지 않는다. 저승이 들으니까.', '그날은 저승도 같이 불렀다.', '굶은 넋들도 불렀다. 이제 제 이름을 아니까.', '한 사람이 떠올릴 이름에는 끝이 있다. 옆 사람 이름 하나는 누구나 안다.', all ? '종로에서 시작한 소리가 나라마다 다른 말로 번졌다. 한 바퀴를 기다릴 것도 없었다.' : '종로에서 시작한 소리가 나라마다 다른 말로 번졌다.'];
      const call = async () => { const b = body.querySelector('.main'); if (b) b.disabled = true; names(10 + k * 9); B.audio.play('named', { vol: 0.25 + k * 0.1 }); B.audio.pluck(k * 2, 0.4); count(Math.floor(rem * cut[k]), 1300); const t = T[k++]; page({ end: 1, line: t }); await wait(1900); if (dead) return; if (k < cut.length) body.appendChild(B.btn('main', call, '옆 사람의 이름을 부른다')); else theName(all); };
      body.appendChild(B.btn('main', call, '옆 사람의 이름을 부른다'));
    }
    async function theName(all) {
      if (B.lost('mate')) {
        look('x_dawn_bell'); page({ end: 1, line: '나도 누군가를 부르려고 했다. 부를 이름이 있었던 것 같은데 떠오르지 않았다. 입을 벌린 채로 서 있었다.' }); await wait(3600); if (dead) return;
        look('x_seogi_bare'); B.audio.play('named', { vol: 0.6 }); page({ end: 1, line: '“윤새벽.”' }); body.appendChild(h('p.lk', '갓을 벗은 서기가 내 이름을 불렀다. 직함도, 존칭도 없이.')); body.appendChild(B.btn('main', () => ring34(all, '나는 돌아보았다.'), '돌아본다'));
      } else {
        look('x_dawn_shout'); page({ end: 1, line: '나도 불러야 할 이름이 하나 있었다.' }); body.appendChild(B.btn('main', async () => {
          B.audio.play('named', { vol: 0.9 }); names(4); look('x_seogi_bare'); page({ end: 1, line: '나는 그 이름을 불렀다.' }); await wait(1700); if (dead) return; body.appendChild(h('p.lq', '이번에는 소리가 났다.')); await wait(2300); if (dead) return;
          page({ end: 1, line: '서기가 갓을 벗고 돌아보았다. 십만 명이 그 이름을 들었다. 들었으니 이제 모두가 안다.' }); body.appendChild(B.btn('main', () => ring34(all), '숨을 들이쉰다'));
        }, '그 이름을 부른다'));
      }
    }
    async function ring34(all, pre) {
      if (pre) { look('x_dawn_cry'); page({ end: 1, line: pre }); await wait(1900); if (dead) return; }
      n = 34; head(); look('c_strike'); B.clear(body); B.audio.bell(1); if (!B.lost('echo')) B.audio.bell(0.5, { at: 0.9 }); B.ripple(el, 8); names(40); flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); if (all) count(0, 500);
      el.appendChild(h('div.sfx34', B.T('덩'))); await wait(3400); if (dead) return; const s = el.querySelector('.sfx34'); if (s) s.remove();
      page({ end: 1, line: '서른네 번째 종이 울렸다. 이번에는 모두가 들었다.' }); await wait(2600); if (dead) return; result(all);
    }
    function result(all) {
      const near = tally.on + tally.fr, k = all ? 'all' : near >= 22 ? 'next' : 'small'; G.end = { k, on: tally.on, fr: tally.fr, me: tally.me }; G.ends = (G.ends || 0) + 1; if (all) G.crown = 1; B.save();
      look({ all: 'c_all', next: 'b_dawn', small: 'c_few' }[k]); B.audio.amb('final'); const T = { all: ['모두의 소리', '서른세 자리가 빠짐없이 제 번호를 쳤다. 이름은 하나도 남지 않고 모두 불렸다.'], next: ['다음 종', `나머지 이름은 종이 지구를 한 바퀴 도는 동안 하나씩 불렸다. 서른세 시간이 걸렸다.`], small: ['작은 종', '종은 작게 울렸다. 그래도 울렸다. 사람들이 따라 부르는 동안 조금씩 커졌다.'] }[k];
      B.clear(body); B.put(body, [h('h2', T[0]), h('p.lq', T[1]), seats, h('p.lk', B.T(`제 자리에서 친 사람 ${tally.on}명` + (tally.fr ? `, 대신 친 길동무 ${tally.fr}명` : '') + (tally.me ? `, 새벽이 대신 채운 자리 ${tally.me}곳` : '') + ', 그리고 아무도 기억하지 못하는 한 사람')), all ? null : h('p.lk', '빈자리는 종 치기와 대리인 대전에서 채울 수 있다. 종은 언제든 다시 친다.'), B.btn('main', () => arg.done ? arg.done() : B.go('lobby'), arg.done ? '아침이 온다' : '보신각으로')]);
    }
    function names(c) {
      const pool = NAMES.concat(G.named.map(x => x.n), Object.keys(G.own).map(B.nick)); for (let i = 0; i < c; i++) { const x = h('b', { style: { left: 4 + Math.random() * 84 + '%', top: 22 + Math.random() * 56 + '%', fontSize: 16 + Math.random() * 26 + 'px', animationDelay: Math.random() * 0.9 + 's' } }, B.pick(pool)); fly.appendChild(x); setTimeout(() => x.remove(), 3400); }
    }
    head(); count(TOTAL, 1); look('g_bell');
    return { enter() { B.audio.amb(null); page({ title: B.T('0시 30분'), line: '의자는 서른세 개. 종도 서른세 번. 온 사람들이 차례대로 섰다.', act: ['첫 번째', () => next()] }); }, leave() { dead = true; clearTimeout(tm); }, step: () => step && step() };
  };
})();
