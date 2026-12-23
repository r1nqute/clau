'use strict';
// 상대들. hp는 매듭(글자) 하나의 체력, atk는 공격 한 번의 크기. 둘 다 밥상 1층을 기준으로 적고 lv만큼 커진다.
// 움직임  a 공격(v 크기, x 번) · w 막이 · g 모으기 · h 되찾기 · s 나쁜 것 걸기 · n 카드 한 장의 이름을 먹는다
(function () {
  const B = window.B;
  const a = (v, x, t, and) => ({ m: 'a', v, x: x || 1, t, and }), w = (v, t) => ({ m: 'w', v, t }), g = t => ({ m: 'g', t }), h = (v, t) => ({ m: 'h', v, t }), s = (k, n, t) => ({ m: 's', s: k, n, t }), n = t => ({ m: 'n', t });

  const F = B.FOES = {
    // ───── 굶은 넋: 매듭 대신 이름이 한 글자씩 드러난다 ─────
    oh: { n: '굶은 넋', letters: '오덕배', img: 'm_neok', bg: 'b_bosingak', lv: 1, knots: 3, hp: 30, atk: 7, weak: ['이름'], moves: [a(1, 1, '긴 팔을 뻗는다'), a(0.6, 2, '문을 두드린다'), s('shake', 1, '누군가의 목소리를 흉내 낸다')], start: '새벽아. 문 좀 열어 봐.', cut: ['……종.', '……기다렸는데.', '……덕배. 오덕배요.'] },
    neoks: { n: '굶은 넋 떼', img: 'm_neoks', bg: 'b_arcade', lv: 3, knots: 3, hp: 40, atk: 14, weak: ['이름'], stout: ['몸'], moves: [a(0.55, 3, '손이 여럿 나온다'), n('이름을 한 입 베어 문다'), a(1.2, 1, '한꺼번에 밀려온다'), w(1.2, '서로 겹쳐 선다')], start: '……이름. 이름 있으면 한 입만.' },
    draugr: { n: '드라우그', letters: '페르올로브', img: 'm_draugr', bg: 'b_ostersund', lv: 9, knots: 5, hp: 30, atk: 16, weak: ['이름'], stout: ['몸'], habits: ['cold'], moves: [a(1, 1, '언 그물을 당긴다'), w(1.2, '서리를 두른다'), a(0.6, 2, '노를 휘두른다'), g('묵묵히 줄을 감는다')], start: '……그물. 아침까지. 다 걷어야.' },
    dokkaebi: { n: '도깨비', img: 'm_dokkaebi', bg: 'b_bosingak', lv: 2, knots: 2, hp: 50, atk: 14, weak: ['끈'], moves: [a(1, 1, '왼쪽으로 메친다'), g('샅바를 고쳐 잡는다'), a(0.8, 1, '오른쪽으로 메친다'), w(1, '버티고 선다')], start: '씨름 한 판! 지면 메밀묵이다!' },
    guard: { n: '음파 경비', img: 'm_guard', bg: 'b_plant', lv: 13, knots: 2, hp: 100, atk: 17, weak: ['몸'], stout: ['소리'], habits: ['hard'], moves: [a(1.1, 1, '창끝을 울린다'), s('hush', 1, '반대 소리를 낸다'), a(0.6, 2, '두 번 찌른다'), w(1.4, '유리벽을 세운다')], start: '등급을 확인할 수 없습니다. 조용히 하십시오.' },
    words: { n: '얼어붙은 말', img: 'm_words', bg: 'b_ferry', lv: 16, knots: 3, hp: 50, atk: 16, weak: ['소리'], stout: ['이름'], habits: ['cold'], moves: [a(0.7, 2, '못 다 한 말이 날아온다'), s('shake', 1, '들은 적 있는 목소리로 말한다'), a(1.3, 1, '문장이 통째로 떨어진다'), w(1.2, '입을 다문다')], start: '「……잘 있으라는 말을. 못 했는데.」' },
    bulgae: { n: '불개', img: 'm_bulgae', y: 100, bg: 'b_steppe', lv: 19, knots: 3, hp: 80, atk: 17, weak: ['끈'], habits: ['fast'], moves: [a(0.6, 2, '덥석 문다'), g('숨을 들이켠다'), a(1, 1, '불을 뱉는다'), s('shake', 1, '낑낑거린다')], start: '컹. ……뜨겁다. 컹.' },

    // ───── 묶인 것들: 매듭 여섯 ─────
    many: {
      n: '여럿', img: 'm_many', bg: 'b_maze', lv: 5, knots: 6, hp: 47, atk: 15.5, boss: 1, weak: ['이름'], stout: [],
      wakes: ['ear', 'fast', 'eat', 'cry', 'mind'],
      moves: [a(1, 1, '한 사람인 척한다'), a(0.5, 3, '여러 손이 나온다'), w(1.4, '겹쳐 선다'), s('shake', 1, '아는 목소리로 부른다')],
      moves2: [a(0.55, 3, '여섯이 한꺼번에 말한다'), n('이름을 한 입 베어 문다'), a(1.25, 1, '바닥에서 솟는다'), w(1.4, '겹쳐 선다')],
      start: '몇 명이 들어왔지? 다시 세어 봐.', cut: ['하나.', '둘.', '셋. 천천히.', '넷. 귀가 아프군.', '다섯. ……우리는 원래 하나였어.', '여섯.']
    },
    bakunawa: {
      n: '바쿠나와', img: 'm_bakunawa', bg: 'b_visayas', lv: 8, knots: 6, hp: 51, atk: 14, boss: 1, weak: ['소리'], stout: ['끈'],
      wakes: ['tide', 'hard', 'fast', 'eat', 'echo'],
      moves: [a(1.1, 1, '꼬리로 바다를 친다'), g('달을 문다'), a(0.8, 1, '물기둥이 선다'), w(1.5, '몸을 감는다')],
      moves2: [a(0.55, 3, '파도가 세 번 온다'), g('입을 크게 벌린다'), a(1, 1, '삼킨다'), h(0.3, '달을 핥는다')],
      start: '……시끄럽구나. 아직 하나 남았는데.', cut: ['달 하나를 뱉었다.', '둘째 달. 바다가 밝아진다.', '셋째 달. 그날 밤의 바람이 분다.', '넷째 달.', '다섯째 달. 어디선가 폭죽이 터진다.', '여섯째 달. ……여름이 끝나던 밤이 돌아왔다.']
    },
    fenrir: {
      n: '펜리르', img: 'm_fenrir', bg: 'b_island', lv: 11, knots: 6, hp: 54, atk: 11.5, boss: 1, weak: ['끈'], stout: ['몸'],
      wakes: ['fast', 'cold', 'mute', 'gap', 'eat'],
      moves: [a(1.15, 1, '앞발로 내리친다'), a(0.6, 2, '두 번 문다'), g('숨을 들이마신다'), a(0.7, 1, '눈보라를 뱉는다', { m: 's', s: 'shake', n: 1 })],
      moves2: [a(0.62, 2, '발소리 없이 온다'), w(1.4, '털을 세운다'), g('턱을 벌린다'), a(1.05, 1, '하늘까지 벌어진 입')],
      start: '……그 냄새를 안다. 끈 냄새다.', cut: ['첫 가닥, 고양이의 발소리.', '둘째 가닥, 여인의 수염.', '셋째 가닥, 산의 뿌리.', '넷째 가닥, 곰의 힘줄.', '다섯째 가닥, 물고기의 숨.', '여섯째 가닥, 새의 침.']
    },
    echo: {
      n: '되울림', img: 'm_echo', bg: 'b_plant', lv: 14, knots: 6, hp: 57, atk: 16, boss: 1, weak: ['이름'], stout: ['소리'],
      wakes: ['echo', 'ear', 'hush', 'mind', 'tide'],
      moves: [a(1, 1, '사라진 메아리가 돌아온다'), a(0.45, 4, '하품이 옮는다'), s('hush', 1, '반대 소리를 낸다'), w(1.5, '겹겹이 울린다')],
      moves2: [a(1.2, 1, '하얀 것이 쏟아진다'), a(0.45, 4, '같은 말이 네 번 온다'), h(0.35, '들은 것을 되씹는다'), a(0.8, 1, '예순 해가 한꺼번에 운다', { m: 's', s: 'shake', n: 1 })],
      start: '……들려? ……들려? ……들려?', cut: ['첫눈이 땅에 닿는 소리.', '하품이 하나 옮았다.', '알프스의 메아리.', '혀끝에서 맴도는 단어.', '거짓말할 때 빨개지는 귀.', '……들렸어.']
    },
    zero: {
      n: '0번', img: 'm_zero', bg: 'b_deadcity', lv: 17, knots: 3, hp: 118, atk: 18.5, boss: 1, offset: 3, weak: ['몸'], stout: ['이름'],
      habits: ['mute'], wakes: ['mind', 'eat'],
      moves: [n('이름표를 한 장 떼어 간다'), a(1.2, 1, '없던 일로 만든다'), w(1.5, '백지를 세운다'), a(0.65, 2, '두 번 지운다')],
      moves2: [a(1.3, 1, '없던 일로 만든다'), n('이름표를 한 장 떼어 간다'), s('hush', 1, '손가락을 입술에 댄다'), a(0.7, 2, '두 번 지운다')],
      start: '세 매듭은 어제 이미 묶으셨습니다. 저는 졌고요. 이어서 하시지요.', cut: ['어제 묶으셨습니다.', '어제 묶으셨습니다.', '어제 묶으셨습니다.', '네 번째. 이건 오늘입니다.', '다섯 번째. 기억하실 필요 없습니다.', '……수고하셨습니다. 내일 뵙지요. 아니, 어제였나.']
    },
    wuzhiqi: {
      n: '무지기', img: 'm_wuzhiqi', bg: 'b_chain', lv: 20, knots: 6, hp: 60, atk: 12, boss: 1, weak: ['끈'], stout: ['몸'],
      wakes: ['hard', 'fast', 'tide', 'echo', 'gap'],
      moves: [a(1.2, 1, '강바닥을 내리친다'), a(0.6, 2, '쇠사슬을 휘두른다'), g('강물을 들이켠다'), a(0.9, 1, '강을 통째로 뱉는다')],
      moves2: [a(0.6, 3, '팔이 파도처럼 온다'), g('쇠사슬이 팽팽해진다'), a(1.1, 1, '강이 일어선다'), w(1.6, '사슬을 감는다')],
      start: '우 임금은 어디 갔느냐. 사천 년이나 늦었구나.', cut: ['왼쪽 앞발.', '오른쪽 앞발.', '목.', '허리.', '꼬리. 있는 줄 몰랐다.', '코에 방울을 달았다. 딸랑.']
    },
    suns: {
      n: '여섯 해', img: 'm_suns', amb: null, bg: 'b_sixsuns', lv: 24, knots: 6, hp: 62, atk: 11.6, boss: 1, stout: ['소리'], habits: ['hush'],
      wakes: ['tide', 'hard', 'fast', 'gap', 'echo'],
      moves: [a(1.1, 1, '바다가 끓는다'), a(0.55, 3, '햇살이 세 갈래로 온다'), w(1.4, '아지랑이가 선다'), g('여섯이 함께 숨을 쉰다')],
      moves2: [a(0.6, 3, '남은 해가 가까워진다'), a(1.35, 1, '하늘이 하얘진다'), h(0.25, '다시 타오른다'), a(0.9, 1, '그림자까지 탄다', { m: 's', s: 'shake', n: 1 })],
      start: '(그들은 말하지 않는다. 처음 떠오르는 것들이라 말을 배운 적이 없다.)', cut: ['몽골이 쏘았다. 다섯 남았다.', '중국이 쏘았다. 넷 남았다.', '서울이 쏘았다. 셋 남았다.', '늑대가 삼켰다. 둘 남았다.', '용이 삼켰다. 하나 남았다.', '섬들이 묶었다. 해가 멈췄다.']
    }
  };

  // ───── 대리인 대전: 일곱 왕 ─────
  Object.assign(F, {
    k_ioane: { n: '이오아네', king: 'ioane', img: 'p_ioane', bg: 'b_deck', lv: 12, knots: 3, hp: 98, atk: 14, boss: 1, weak: ['몸'], stout: ['끈'], habits: ['tide'], wakes: ['hard', 'gap'], moves: [a(0.9, 1, '밀물이 든다'), a(0.6, 2, '파도가 두 번 온다'), g('바다가 물러난다'), a(1.1, 1, '해일이 선다')], start: '이 배에서 가장 낮은 자리가 어딘지 아나.' },
    k_arthur: { n: '아서 펜들', king: 'arthur', img: 'p_arthur', bg: 'b_archive', lv: 14, knots: 3, hp: 100, atk: 17.5, boss: 1, weak: ['소리'], stout: ['이름'], habits: ['mind'], wakes: ['ear', 'mute'], moves: [a(1, 1, '정답을 말한다'), n('까마귀가 카드를 물어 간다'), a(0.6, 2, '까마귀 두 마리'), s('hush', 1, '쉿, 문제를 읽는 중입니다')], start: '이길 방법을 물어보시면 알려 드립니다. 정말로요.' },
    k_saiphon: { n: '싸이폰', king: 'saiphon', img: 'p_saiphon', bg: 'b_visayas', lv: 16, knots: 3, hp: 104, atk: 17, boss: 1, weak: ['끈'], stout: ['소리'], wakes: ['hard', 'eat'], moves: [a(0.5, 3, '비가 쏟아진다'), h(0.35, '비를 맞고 서 있다'), a(1.3, 1, '로켓을 쏜다'), s('shake', 1, '번개가 친다')], start: '비가 오면 다들 집에 가면 되네. 안 가겠나?' },
    k_rustam: { n: '루스탐', king: 'rustam', img: 'p_rustam', bg: 'b_steppe', lv: 18, knots: 3, hp: 104, atk: 13, boss: 1, weak: ['이름'], stout: ['몸', '소리'], habits: ['hard'], wakes: ['fast', 'cry'], moves: [w(1.6, '그냥 서 있는다'), a(1.1, 1, '한 발 다가온다'), a(1.1, 1, '또 한 발 다가온다'), g('숨을 고른다')], start: '때려 보게. 어떤 느낌인지 알려 주면 고맙고.' },
    k_oreum: { n: '오름', king: 'oreum', img: 'p_oreum', bg: 'b_bosingak', lv: 21, knots: 3, hp: 108, atk: 16, boss: 1, weak: ['몸'], stout: ['끈'], wakes: ['fast', 'gap'], moves: [g('무게를 들어 올린다'), a(1, 1, '아파트 한 동을 내려놓는다'), s('shake', 2, '발밑이 가벼워진다'), a(0.6, 2, '계단을 접는다')], start: '무거운 건 내가 다 들었어. 이제 떨어뜨릴 데가 필요해.' },
    k_nadia: { n: '나디아', king: 'nadia', img: 'p_nadia', bg: 'b_archive', lv: 24, knots: 3, hp: 112, atk: 18, boss: 1, weak: ['소리'], stout: ['이름'], habits: ['mind'], wakes: ['echo', 'ear'], moves: [a(1.1, 1, '죄목을 읽는다'), a(0.6, 2, '저울이 기운다'), s('hush', 1, '정숙'), w(1.5, '증거를 쌓는다')], start: '거짓말을 하지 마세요. 저를 이길 수 있다고 생각하십니까?' },
    k_nokjon: { n: '녹존', king: 'nokjon', img: 'p_nokjon', bg: 'b_city', lv: 28, knots: 3, hp: 118, atk: 14, boss: 1, weak: ['몸'], stout: ['이름'], habits: ['eat'], wakes: ['fast', 'tide'], moves: [n('담보로 카드를 맡는다'), a(1.1, 1, '이자를 붙인다'), a(0.55, 3, '독촉장이 온다'), g('만기를 앞당긴다')], start: '이기시면 드리지요. 지시면… 나중에 갚으시고요.' }
  });
  B.KINGS = ['k_ioane', 'k_arthur', 'k_saiphon', 'k_rustam', 'k_oreum', 'k_nadia', 'k_nokjon'];
  for (const k in F) F[k].id = k;
})();
