'use strict';
// 카드. 한 사람이 기본 카드 두 장과 고유 카드 한 장을 들고 온다. 다섯이면 열다섯 장이다.
//   v(배수)  그 사람의 힘에 배수를 곱한 수를 글로 적는다
//   f(x)     실제로 일어나는 일. x는 js/battle.js가 넘겨주는 손잡이다
//   pick(F)  낼 때 무언가를 골라야 하는 카드. 고를 것의 목록을 돌려준다
(function () {
  const B = window.B;

  // ───── 기본 카드의 모양 ─────
  B.SHAPE = {
    hit: { cost: 1, kind: '피해', t: v => `${v(1)} 피해.`, f: x => x.hit(1) },
    hit2: { cost: 1, kind: '피해', t: v => `${v(0.56)} 피해를 두 번.`, f: x => { x.hit(0.56); x.hit(0.56); } },
    quick: { cost: 0, kind: '피해', t: v => `${v(0.5)} 피해.`, f: x => x.hit(0.5) },
    wall: { cost: 1, kind: '막이', t: v => `막이 ${v(1)}.`, f: x => x.wall(1) },
    mix: { cost: 1, kind: '피해·막이', t: v => `${v(0.6)} 피해. 막이 ${v(0.6)}.`, f: x => { x.hit(0.6); x.wall(0.6); } },
    heal: { cost: 1, kind: '회복', t: v => `체력을 ${v(0.6)} 되찾는다.`, f: x => x.heal(0.6) },
    bind: { cost: 1, kind: '피해·조임', t: v => `${v(0.55)} 피해. 조임 ${B.N(2)}.`, f: x => { x.hit(0.55); x.foe('grip', 2); } },
    draw: { cost: 1, kind: '피해·뽑기', t: v => `${v(0.5)} 피해. ${B.N(1)}장 뽑는다.`, f: x => { x.hit(0.5); x.draw(1); } },
    open: { cost: 1, kind: '피해·드러남', t: v => `${v(0.55)} 피해. 드러남 ${B.N(2)}턴.`, f: x => { x.hit(0.55); x.foe('open', 2); } },
    slow: { cost: 1, kind: '피해·느림', t: v => `${v(0.55)} 피해. 느림 ${B.N(2)}턴.`, f: x => { x.hit(0.55); x.foe('slow', 2); } }
  };

  // ───── 고유 카드 ─────
  // up: 울림 셋이 되면 배수에 곱하는 값
  const U = B.UNIQ = {
    dawn: { n: '서른네 번째', cost: 1, kind: '종', t: v => `종때를 한 턴 당긴다. ${v(0.8)} 피해. 지금이 종때라면 세 배.`, f: x => { x.hit(x.F.bellNow ? 2.4 : 0.8); x.pullBell(); }, line: '서른넷.' },
    seogi: { n: '이름의 다리', cost: 1, kind: '피해·장단', t: v => `${v(1.05)} 피해. 장단이 끊기지 않는다.`, bridge: 1, f: x => x.hit(1.05), line: '이쪽으로 건너오십시오.' },
    ingrid: { n: '글레이프니르', cost: 2, kind: '피해·조임', t: v => `${v(1.3)} 피해. 조임 ${B.N(4)}.`, f: x => { x.hit(1.3); x.foe('grip', 4); }, line: '『여섯 가닥이면 된다.』' },
    tiare: { n: '별길', cost: 1, kind: '뽑기', t: () => `${B.N(2)}장 뽑는다. 뽑은 카드는 이번 턴에 숨이 하나 덜 든다.`, f: x => x.draw(2, c => { c.off = 1; }), line: '저기, 저 별만 보고 가.' },
    otgon: { n: '여섯 발', cost: 1, kind: '피해', t: v => `${v(0.3)} 피해를 여섯 번.`, f: x => { for (let i = 0; i < 6; i++) x.hit(0.3); }, line: '맞혔죠? 방금 맞혔죠?' },
    kai: { n: '마지막 배달', cost: 0, kind: '피해·뽑기', t: v => `${v(0.9)} 피해. ${B.N(1)}장 뽑는다.`, f: x => { x.hit(0.9); x.draw(1); }, line: '늦으면 반값. 안 늦어.' },
    sundeok: { n: '숨비소리', cost: 1, kind: '피해', t: (v, c) => `${v(0.9 + 0.55 * Math.min(4, (c && c.held) || 0))} 피해. 손에 쥐고 턴을 넘길수록 세진다.`, f: x => x.hit(0.9 + 0.55 * Math.min(4, x.c.held || 0)), line: '숨은 아껴 쓰는 거주.' },
    josele: { n: '이마의 글자', cost: 2, kind: '막이', t: v => `막이 ${v(1.9)}. 이번 턴에는 쓰러지지 않는다.`, f: x => { x.wall(1.9); x.me('stand', 1); }, line: '무거운 것부터 주십시오.' },

    adebayo: { n: '지연 운행', cost: 1, kind: '늦은 피해', t: v => `벼락이 언젠가는 도착한다. 하나에서 세 턴 뒤에 ${v(2.5)} 피해.`, f: x => x.later(1 + ((x.F.rnd() * 3) | 0), 2.5), line: '언젠가는 도착합니다.' },
    ioane: { n: '제방', cost: 2, kind: '피해·막이', t: v => `막이 ${v(1.5)}. ${v(1.1)} 피해.`, f: x => { x.wall(1.5); x.hit(1.1); }, line: '하나도 빠지면 안 된다.' },
    abeba: { n: '증인 신문', cost: 1, kind: '되풀이', t: v => `이번 턴에 바로 앞에 낸 카드를 한 번 더 부른다. 없으면 ${v(0.8)} 피해.`, f: x => { if (!x.again(0.85)) x.hit(0.8); }, line: '한 번만 더 말씀해 주세요.' },
    arthur: {
      n: '무엇이든 물어보세요', cost: 1, kind: '고르기', t: () => `남은 카드 셋 가운데 하나를 골라 손에 든다. 그 카드는 이번 턴에 숨이 들지 않는다. 드러남 ${B.N(1)}턴.`,
      pick: F => F.peek(3).map(c => ({ card: c })), f: x => { x.foe('open', 1); x.take(x.choice, 9); }, line: '그건 제가 압니다. 물어보셨으니까요.'
    },
    shirin: { n: '다시 벼리기', cost: 1, kind: '벼리기', t: () => `손에 든 카드가 모두 이 싸움이 끝날 때까지 ${B.N(25)}% 세진다.`, f: x => x.temper(0.25), line: '이 정도면 다칠 만하죠.' },
    courier: { n: '', cost: 0, kind: '뽑기', t: () => `${B.N(2)}장 뽑는다.`, f: x => x.draw(2), line: '도착했습니다.' },
    lucia: { n: '지금 안 사면 후회', cost: 1, kind: '느림', t: v => `이번 턴에 상대가 주는 피해가 ${B.N(60)}% 줄어든다. ${v(0.4)} 피해.`, f: x => { x.hit(0.4); x.foe('sold', 1); }, line: '한정 수량입니다. 아마도요.' },
    mustafa: { n: '열두 번째 문', cost: 2, kind: '피해·드러남', t: v => `${v(1.9)} 피해. 드러남 ${B.N(2)}턴. 숨은 움직임이 보인다.`, f: x => { x.hit(1.9); x.foe('open', 2); x.F.lit = 3; }, line: '아침입니다. 억지로요.' },
    mio: { n: '어제의 기록', cost: 0, kind: '되돌리기', t: () => '이번 턴에 맨 처음 낸 카드를 손으로 되돌린다.', f: x => x.rewind(), line: '방금 그 말씀, 여기 적혀 있어요.' },
    hangyeol: { n: '천뢰', cost: 2, kind: '피해', t: v => `${v(2.5)} 피해. 버릇도 막이도 소용없다. 쥐고 턴을 넘기면 저절로 나간다.`, f: x => x.hit(x.auto ? 1.5 : 2.5, { pierce: 1 }), line: '……보셨어요?' },
    junjun: { n: '첫 곡은 서비스', cost: 1, kind: '북돋기', t: () => `우리에게 걸린 나쁜 것을 모두 지운다. 이번 턴에 남은 카드가 ${B.N(40)}% 세진다.`, f: x => { x.clean(); x.me('song', 0.4); }, line: '노래는 되돌릴 수 없지!' },
    sri: { n: '하룻밤 논', cost: 2, kind: '회복', once: 1, t: v => `체력을 ${v(2.6)} 되찾는다. 한 싸움에 한 번.`, f: x => x.heal(2.6), line: '다 익었어요. 어젯밤에요.' },
    ganbat: { n: '지신밟기', cost: 1, kind: '막이', t: v => `막이 ${v(1.6)}. 장단의 첫 박으로 내면 ${v(2.3)}.`, f: x => x.wall(x.step === 1 ? 2.3 : 1.6), line: '밟는다.' },
    oreum: { n: '로열층', cost: 2, kind: '피해', t: v => `${v(2.7)} 피해. 그 무게가 카드 한 장이 되어 남는다.`, f: x => { x.hit(2.7); x.burden(); }, line: '잠깐 들어 올릴게.' },
    hwadeok: { n: '집 안에서는', cost: 1, kind: '막이·회복', t: v => `막이 ${v(0.8)}. 체력을 ${v(0.5)} 되찾는다. 체력이 절반 아래면 두 배.`, f: x => { const k = x.F.hp < x.F.maxhp / 2 ? 2 : 1; x.wall(0.8 * k); x.heal(0.5 * k); }, line: '주문부터 하세요.' },
    zhou: { n: '보름 뒤 이사', cost: 0, kind: '갈아 쥐기', t: () => '손에 든 카드를 모두 내려놓고, 같은 수에 하나를 더해 새로 뽑는다.', f: x => x.redraw(1), line: '바람이 바뀌었네요.' },
    saiphon: { n: '장마', cost: 1, kind: '회복', t: v => `세 턴 동안 턴마다 체력을 ${v(0.75)} 되찾는다. 다음 턴에 숨이 하나 준다.`, f: x => { x.rain(3, 0.75); x.me('debt', 1); }, line: '이번 비는 전결로 하지.' },
    nurse: { n: '깨어 있는 분 계세요', cost: 2, kind: '재우기', once: 1, t: () => '상대가 다음 움직임을 자면서 보낸다. 한 싸움에 한 번.', f: x => x.sleep(), line: '……네, 저만요.' },
    fates: {
      n: '보고 잇고 끊고', cost: 1, kind: '고르기', t: v => `셋 가운데 하나. 보기: ${B.N(2)}장 뽑는다. 잇기: 숨 ${B.N(2)}. 끊기: ${v(1.7)} 피해.`,
      pick: () => [{ t: '본다', s: '두 장 뽑는다' }, { t: '잇는다', s: '숨이 둘 는다' }, { t: '끊는다', s: '크게 친다' }],
      f: x => { if (x.choice === 0) x.draw(2); else if (x.choice === 1) x.breath(2); else x.hit(1.7); }, line: '우리 셋이 정했어요.'
    },
    marama: { n: '첫 숨', cost: 1, kind: '회복·뽑기', t: v => `체력을 ${v(0.6)} 되찾는다. ${B.N(2)}장 뽑는다.`, f: x => { x.heal(0.6); x.draw(2); }, line: '울어도 돼. 그게 숨이야.' },
    nasrin: { n: '설탕 여섯, 소금 반', cost: 1, kind: '회복', t: v => `체력을 ${v(1.4)} 되찾는다. 우리에게 걸린 나쁜 것을 모두 지운다.`, f: x => { x.heal(1.4); x.clean(); }, line: '천천히 드세요. 다 드세요.' },
    emilia: {
      n: '다음 골목까지', cost: 1, kind: '되찾기', t: () => '이미 낸 카드 하나를 골라 손으로 되찾는다. 그 카드는 이번 턴에 숨이 들지 않는다.',
      pick: F => F.disc.filter(c => c.k !== 'dead').slice(-8).reverse().map(c => ({ card: c })), f: x => x.take(x.choice, 9), line: '이쪽이에요. 미끄러우니까 조심하고요.'
    },
    akua: {
      n: '참말이 아닌 말', cost: 1, kind: '흉내', t: () => '우리 편 고유 카드 하나를 골라 흉내 낸다. 거짓말이라 조금 약하다.',
      pick: F => F.team.filter(m => m.id !== 'akua' && !U[m.id].pick).map(m => ({ t: U[m.id].n || '(이름 없음)', s: B.nick(m.id), who: m.id })), f: x => x.mimic(x.choice, 0.85), line: '나 원래 이거 할 줄 알아. …아얏.'
    },
    caster: { n: '올 거라고 했잖아요', cost: 2, kind: '막이', t: () => '이번 턴에 올 공격과 똑같은 만큼 막는다. (아무도 믿지 않는다.)', f: x => x.foresee(), line: '제가 말씀드렸는데요.' },
    kadri: { n: '노래 혁명', cost: 2, kind: '피해', t: v => `이번 턴에 낸 카드 한 장마다 ${v(0.75)} 피해. 이 카드도 센다.`, f: x => { for (let i = 0; i < x.F.played; i++) x.hit(0.75); }, line: '다 같이, 여기서부터.' },
    nino: { n: '들고 나서 말하기', cost: 1, kind: '피해', t: v => `${v(2)} 피해. 금기가 하나 있다. 무엇인지는 본인만 안다.`, f: x => { if (x.F.healed) { x.note('니노의 힘이 빠졌다. 방금 누가 고맙다고 했다.'); x.hit(0.8); } else x.hit(2); }, line: '말하지 마세요. 알아요.' },
    rustam: { n: '맨발로 걷기', cost: 2, kind: '막이', t: v => `다음 공격 한 번을 통째로 막는다. 막이 ${v(0.7)}.`, f: x => { x.me('ward', 1); x.wall(0.7); }, line: '내 발자국만 밟고 오게.' },
    nadia: { n: '사실대로 말씀하세요', cost: 2, kind: '피해·지우기', t: v => `깨어난 버릇 하나를 지우고 ${v(1.4)} 피해. 버릇이 없으면 ${v(2.2)} 피해.`, f: x => { if (x.unhabit()) x.hit(1.4); else x.hit(2.2); }, line: '그 말은 거짓입니다.' },
    vera: { n: '받을 빚', cost: 1, kind: '피해', t: v => `지난 턴에 우리가 입은 피해를 두 배로 돌려준다. 적어도 ${v(0.9)}.`, f: x => x.collect(2, 0.9), line: '이자까지.' },
    nokjon: { n: '갚는 날은 나중', cost: 0, kind: '숨', t: () => `숨이 ${B.N(2)} 는다. 다음 턴에 숨이 하나 준다.`, f: x => { x.breath(2); x.me('debt', 1); }, line: '먼저 쓰시죠.' }
  };
  B.DEAD = { n: '무게', cost: 1, kind: '짐', way: '끈', t: () => '아무 일도 일어나지 않는다. 내려놓으려면 숨이 하나 든다.', once: 1, f: () => { } };

  // 카드 한 장의 생김새
  B.card = function (c) {
    if (c.k === 'dead') return { n: B.DEAD.n, cost: 1, kind: B.DEAD.kind, way: '끈', def: B.DEAD, uni: false };
    const m = B.CAST[c.who];
    if (c.k === 'u') return { n: U[c.who].n, cost: U[c.who].cost, kind: U[c.who].kind, way: m.seat && m.id !== 'dawn' ? '자리' : m.way, def: U[c.who], uni: true };
    const b = m.base[c.k]; return { n: b[1], cost: B.SHAPE[b[0]].cost, kind: B.SHAPE[b[0]].kind, way: m.way, def: B.SHAPE[b[0]], uni: false };
  };

  // 장단: 진양조에서 휘모리로 갈수록 빨라진다
  B.BEAT = ['진양조', '중모리', '중중모리', '자진모리', '휘모리'];
  B.BEATX = [1, 1.2, 1.45, 1.75, 2.2];

  // 상태
  B.STAT = {
    open: { n: '드러남', t: '받는 피해가 절반 더 는다.' }, slow: { n: '느림', t: '주는 피해가 4분의 1 준다.' }, grip: { n: '조임', t: '턴이 끝날 때마다 조인 만큼 다친다.' }, sold: { n: '홀림', t: '이번 턴에 주는 피해가 60% 준다.' }, sleep: { n: '잠', t: '다음 움직임을 자면서 보낸다.' }, gather: { n: '모으기', t: '다음 공격이 두 배로 온다.' },
    shake: { n: '떨림', t: '우리가 주는 피해가 4분의 1 준다.', bad: 1 }, hush: { n: '고요', t: '소리 카드를 낼 수 없다.', bad: 1 }, debt: { n: '숨 빚', t: '다음 턴에 숨이 그만큼 준다.', bad: 1 }, ward: { n: '맨발', t: '다음 공격 한 번을 통째로 막는다.' }, song: { n: '흥', t: '이번 턴에 카드가 세진다.' }, stand: { n: '버팀', t: '이번 턴에는 쓰러지지 않는다.' }, rain: { n: '비', t: '턴마다 체력을 되찾는다.' }
  };
})();
