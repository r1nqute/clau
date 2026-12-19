/* 각성 연대기 — 인물: 이야기의 주요 인물(CAST)과 판마다 새로 생기는 능력자들(NPC)
   CAST: n 이름 · t 별칭 · nat 나라 · home 자주 마주치는 세계 · img AI 초상 · d 소개
         as 동료 지원 기술 · pa 합류 효과 · p 그림 대체용 초상 · epi 결말 뒤 이야기 { hi 가까운 사이, lo 먼 사이, dead 잃었을 때 }
   인연: S.rel[id] = { s 단계(0 모름, 1 만남, 2 가까워짐, 3 이야기 끝), b 친밀도, dead } */
'use strict';

const CAST = {
  friend: {
    n: '소꿉친구', t: '소꿉친구', nat: '@', home: '@', img: '@',
    d: '여덟 살 때 만난 단짝. 손끝에서 작은 별꽃을 피운다. 왼쪽 손목에 별 모양 자국이 있다.',
    as: ['별꽃 치유', 'heal:.4 regen:.06:3 cleanse'], pa: 'wil+3 hp+20',
    p: { g: 'f', hair: { s: 'bob', c: '#4a2e1c' }, eye: '#6b4a2f', out: { t: 'hoodie', c: '#e8dcc2' }, el: 'nature', glow: true },
    epi: { hi: '{fr:은는} 별꽃 가게를 열었다. 손님이 오면 꽃을 피워 주고, 당신이 오면 아무 말 없이 차를 내준다. 왼쪽 손목의 별 자국은 이제 그냥 흉터다.', lo: '{fr:은는} 고향으로 돌아갔다. 가끔 별꽃 사진이 메시지로 온다. 답장은 늘 조금 늦다.' }
  },
  rei: {
    n: '아마츠 레이', t: '번개의 라이벌', nat: 'jp', home: 'acad', img: 'n_rei',
    d: '일본에서 온 전학생. 은발에 금빛 눈. 누구에게도 지지 않으려는 번개 같은 성격이다. 진 날은 밤새 혼자 수련한다.',
    as: ['뇌신 일섬', 'ad:2.6 stun@.45'], pa: 'spd+3 psy+2',
    p: { g: 'm', hair: { s: 'slick', c: '#d8dbe2' }, eye: '#ffe34d', out: { t: 'school', c: '#1c2236' }, el: 'thunder', glow: true },
    epi: { hi: '레이는 영웅 랭킹 1위가 되었다. 인터뷰마다 같은 말을 한다. "진짜 1위는 따로 있다. 언젠가 그 녀석을 이긴다."', lo: '레이는 혼자 세계를 떠돌며 수련한다. 번개가 치는 밤이면, 어딘가에서 그가 싸우고 있다는 뜻이다.' }
  },
  olga: {
    n: '올가 볼코바', t: '얼음의 스승', nat: 'ru', home: 'slav', img: 'n_olga',
    d: '균열 관리국 최강의 요원이었던 사람. 지금은 관리국을 떠나 혼자 균열을 닫으며 다닌다. 왼쪽 눈의 흉터에 대해서는 말하지 않는다.',
    as: ['절대 영도', 'ad:2.4 freeze@.6'], pa: 'def+3 wil+3',
    p: { g: 'f', hair: { s: 'short', c: '#e8eef4' }, eye: '#7fdcff', out: { t: 'military', c: '#4a4f58' }, acc: ['scar'], el: 'ice' },
    epi: { hi: '올가는 관리국 국장 자리를 거절하고 작은 수련장을 열었다. 첫날 온 제자 셋을 하루 만에 울렸다. 당신에게는 매주 같은 문자를 보낸다. "밥은 먹었냐."', lo: '올가는 다시 혼자가 되었다. 북쪽 어딘가의 균열이 하나씩 닫히고 있다는 소식만 들린다.', dead: '올가가 쓰러진 자리에는 지금도 녹지 않는 얼음꽃이 핀다. 당신은 해마다 그곳에 간다. 그녀가 좋아하던 독한 차를 한 잔 놓고 온다.' }
  },
  aster: {
    n: '예언자 아스테르', t: '혜성교의 교주', nat: '-', home: '-', img: 'n_aster',
    d: '혜성의 목소리를 듣는다는 남자. 혜성이 거두러 오는 날을 ‘승천’이라 부르며 신도들을 모은다. 언제나 다정하게 웃는다.',
    p: { g: 'm', hair: { s: 'long', c: '#f0ead8' }, eye: '#ff3a62', out: { t: 'robe', c: '#f4f1ea', a: '#c0392b' }, el: 'cosmic', glow: true }
  },
  sua: {
    n: '이수아', t: '해커 ‘픽셀’', nat: 'kr', home: 'gate', img: 'n_sua',
    d: '전자 기기와 대화하는 능력자. 장난으로 관리국 서버를 뚫었다가 수배당했다. 에너지 음료와 컵라면으로 산다.',
    as: ['시스템 해킹', 'seal:2 weak:3 en+40'], pa: 'int+4',
    p: { g: 'f', hair: { s: 'bob', c: '#ff74b8' }, eye: '#3df0ff', out: { t: 'hoodie', c: '#16161c' }, el: 'tech', glow: true, mouth: 'grin' },
    epi: { hi: '수아는 관리국 보안 책임자가 되었다. 첫 업무는 자기 수배 기록을 지우는 일이었다. 지금도 당신 휴대폰 배경 화면을 몰래 바꾼다.', lo: '‘픽셀’이라는 이름은 이제 전설적인 해커의 이름으로만 남았다. 그녀가 어디 있는지는 아무도 모른다.' }
  },
  marcus: {
    n: '마커스 그랜트', t: '바위 거인', nat: 'us', home: 'hero', img: 'n_marcus',
    d: '몸을 바위로 바꾸는 소방관 출신 히어로. 무너지는 건물을 혼자 떠받친 적이 있다. 말보다 몸이 먼저 나간다.',
    as: ['바위 방패', 'shield:.5 counter:2'], pa: 'def+4 hp+30',
    p: { g: 'm', hair: { s: 'short', c: '#1b1a21' }, eye: '#6b4a2f', out: { t: 'suit', c: '#8a5a2a', a: '#e2b84a' }, skin: '#7a4a2a', el: 'earth' },
    epi: { hi: '마커스는 소방서로 돌아갔다. 아이들이 바위 팔에 매달려 노는 게 그의 낙이다. 당신 생일마다 직접 구운, 돌처럼 딱딱한 쿠키를 보낸다.', lo: '마커스는 여전히 뉴욕의 무너지는 것들을 떠받치고 있다. 뉴스에서 가끔 그를 본다.' }
  },
  ananya: {
    n: '아나냐 샤르마', t: '연꽃 치유사', nat: 'in', home: 'india', img: 'n_ananya',
    d: '바라나시의 강가에서 사람들을 공짜로 치료하는 치유 능력자. 웃는 얼굴로 아주 무서운 말을 한다.',
    as: ['연꽃 치유', 'heal:.45 cleanse regen:.05:3'], pa: 'wil+3 hp+20',
    p: { g: 'f', hair: { s: 'braids', c: '#1b1a21' }, eye: '#6b4a2f', out: { t: 'robe', c: '#f0a030', a: '#e2b84a' }, skin: '#a86a4a', el: 'light', glow: true },
    epi: { hi: '아나냐는 세계 곳곳에 무료 치료소를 세웠다. 첫 번째 치료소 문에는 당신 이름이 새겨져 있다. 당신이 다쳐서 오면 웃으면서 혼낸다.', lo: '강가의 치유사는 오늘도 줄 선 사람들을 고친다. 당신을 기억하느냐고 물으면, 웃기만 한다.' }
  },
  seolin: {
    n: '설린', t: '운무문의 검객', nat: 'cn', home: 'east', img: 'n_seolin',
    d: '구름과 안개의 검법을 잇는 문파의 마지막 제자. 사부의 원수를 찾아 강호를 떠돈다. 칼보다 말이 짧다.',
    as: ['운무검 칠식', 'ad:2.4 hits:4 bleed@.5:2'], pa: 'spd+3 str+2',
    p: { g: 'f', hair: { s: 'long', c: '#16151b' }, eye: '#9aa4b0', out: { t: 'martial', c: '#e8eef4', a: '#3a7ad8' }, acc: ['sword'], el: 'wind' },
    epi: { hi: '설린은 운무문을 다시 열었다. 첫 제자를 받던 날 당신에게 편지를 보냈다. 한 줄이었다. "고맙다. 사부님도 그렇게 말씀하셨을 거다."', lo: '안개 낀 산에 검을 든 여인이 산다는 소문이 있다. 아무도 그 문파의 이름을 모른다.' }
  },
  calavera: {
    n: '칼라베라', t: '망령 레슬러', nat: 'mx', home: 'aztec', img: 'n_calavera',
    d: '해골 가면을 쓴 프로 레슬러. 초록색 망령의 불꽃을 두르고 싸운다. 가면 아래 얼굴은 아무도 모른다. 본인 말로는 아주 잘생겼다.',
    as: ['망령 수플렉스', 'ad:2.4 stun@.5 burn@.5:2'], pa: 'str+4',
    p: { g: 'm', hair: { s: 'short', c: '#16151b' }, eye: '#3fcf6a', out: { t: 'bare', c: '#2a2a33' }, acc: ['mask'], el: 'fire', glow: true },
    epi: { hi: '칼라베라는 은퇴 경기에서 가면을 벗었다. 관중석의 당신만 그 얼굴을 알아봤다. 정말로 잘생겼다는 게 제일 놀라웠다.', lo: '멕시코시티의 링 위에서는 오늘도 초록 불꽃이 탄다. 해골 가면은 여전히 무패다.' }
  },
  ellie: {
    n: '엘리 페어팩스', t: '요정의 피', nat: 'uk', home: 'celt', img: 'n_ellie',
    d: '요정과 사람 사이에서 태어난 아이. 거짓말을 못 한다. 대신 진실을 아주 교묘하게 말한다. 우유에 꿀을 타 주면 웬만한 부탁은 들어준다.',
    as: ['요정의 장난', 'dodge:2 slow:3 heal:.15'], pa: 'int+2 psy+2',
    p: { g: 'f', hair: { s: 'long', c: '#f0d27a' }, eye: '#3fcf6a', out: { t: 'robe', c: '#3a7a4a', a: '#f0d27a' }, acc: ['elfears'], el: 'nature', glow: true },
    epi: { hi: '엘리는 요정 나라와 사람 나라 사이의 대사가 되었다. 공식 문서에 당신을 ‘가장 정직한 인간’이라고 적었다. 그건 요정식 최고의 칭찬이다.', lo: '안개 낀 숲에서 길을 잃은 아이들이 이상하게 무사히 돌아온다. 금발 소녀가 길을 알려 줬다고 한다.' }
  },
  bjorn: {
    n: '비요른 하랄드센', t: '서리 거인의 후예', nat: 'no', home: 'norse', img: 'n_bjorn',
    d: '서리 거인의 피를 이은 거구의 어부. 화가 나면 키가 두 배로 커진다. 다행히 화를 잘 안 낸다. 생선 요리를 아주 잘한다.',
    as: ['서리 거인의 주먹', 'ad:2.8 brk:2 freeze@.3'], pa: 'str+3 hp+30',
    p: { g: 'm', hair: { s: 'long', c: '#e8c35a' }, beard: { s: 'full', c: '#e8c35a' }, eye: '#7fdcff', out: { t: 'viking', c: '#5a4a3a', a: '#9fd8f0' }, el: 'ice' },
    epi: { hi: '비요른은 피오르로 돌아가 다시 그물을 던진다. 해마다 겨울이면 소금에 절인 생선 한 통이 당신 집 앞에 놓인다. 쪽지에는 삐뚤빼뚤한 글씨로 "친구"라고 적혀 있다.', lo: '북쪽 바다에는 배보다 큰 어부가 산다는 이야기가 있다. 그는 폭풍이 오면 혼자 바다를 막는다.' }
  },
  nadia: {
    n: '나디아 세케트', t: '태양의 무녀', nat: 'eg', home: 'egypt', img: 'n_nadia',
    d: '카이로의 고고학자이자 태양의 힘을 다루는 무녀. 두아트의 문이 열린 날부터 잠을 거의 자지 않는다. 커피를 물처럼 마신다.',
    as: ['태양의 창', 'ad:2.3 bane:dark burn@.6:2'], pa: 'psy+3 wil+1',
    p: { g: 'f', hair: { s: 'bob', c: '#16151b' }, eye: '#e2b84a', out: { t: 'robe', c: '#f4f1ea', a: '#e2b84a' }, skin: '#b07a50', el: 'light', glow: true },
    epi: { hi: '나디아는 혜성교의 기록을 모두 해독해 책으로 냈다. 헌사에는 이렇게 쓰여 있다. "해가 지지 않게 해 준 사람에게."', lo: '나디아는 다시 사막의 발굴 현장으로 돌아갔다. 가끔 학술지에서 그녀의 이름을 본다.' }
  },
  zero: {
    n: '제로', t: '코드 07', nat: 'de', home: 'cyber', img: 'n_zero',
    d: '관리국 연구소에서 만들어진 인공 능력자. 몸속의 나노머신이 무엇이든 분해하고 다시 짓는다. 이름도 생일도 없다. 웃는 법을 배우는 중이다.',
    as: ['나노 분해', 'ad:2.5 echo brk:2'], pa: 'int+2 def+2 spd+1',
    p: { g: 'm', hair: { s: 'short', c: '#e8eef4' }, eye: '#3df0ff', out: { t: 'cyber', a: '#3df0ff' }, el: 'tech', glow: true },
    epi: { hi: '제로는 이름을 하나 골랐다. 당신이 처음 웃겨 준 날의 날짜다. 지금은 아이들에게 고장 난 장난감을 고쳐 주며 산다. 웃는 연습은 거의 끝났다.', lo: '연구소 기록에서 코드 07은 ‘폐기’로 처리되었다. 하지만 베를린의 고물상에 은발 청년이 일한다는 소문이 있다.' }
  },
  luana: {
    n: '루아나 실바', t: '폭풍의 선장', nat: 'br', home: 'sea', img: 'n_luana',
    d: '리우 항구에서 태어난 해적선 선장. 바람과 번개를 부리고, 빚은 절대 잊지 않는다. 받은 은혜도 절대 잊지 않는다.',
    as: ['폭풍 포격', 'ad:2.3 hits:3 slow@.6:2'], pa: 'spd+2 str+2',
    p: { g: 'f', hair: { s: 'long', c: '#3a2416' }, eye: '#3aa0ff', out: { t: 'pirate', c: '#22406e', a: '#e2b84a' }, skin: '#b07a50', el: 'thunder', mouth: 'grin' },
    epi: { hi: '루아나의 배 뱃머리에는 새 깃발이 걸렸다. 당신 이름 첫 글자다. "평생 공짜로 태워 준다. 그게 내가 갚는 방식이야."', lo: '그랜드 오션의 폭풍은 요즘 조금 얌전해졌다. 루아나 선장이 바다를 길들이는 중이라고 한다.' }
  },
  theo: {
    n: '테오 파파스', t: '날개 신발 배달부', nat: 'gr', home: 'greek', img: 'n_theo',
    d: '날개 달린 신발로 세계 어디든 하루 만에 배달하는 청년. 신들의 편지도 배달한다고 허풍을 떤다. 아마 진짜다.',
    as: ['날개 신발 배달', 'en+40 lim+30 dodge:2'], pa: 'spd+4',
    p: { g: 'm', hair: { s: 'wild', c: '#3a2416' }, eye: '#3aa0ff', out: { t: 'hoodie', c: '#f4f1ea', a: '#3aa0ff' }, el: 'wind', mouth: 'grin' },
    epi: { hi: '테오는 ‘세계 어디든 하루 배송’ 회사를 차렸다. 당신 주소만은 무료다. 가끔 아무것도 없는 상자가 온다. 안에 "그냥 보고 싶어서"라는 쪽지가 있다.', lo: '세계 어딘가에서 오늘도 날개 신발이 달린다. 소포에는 언제나 올리브 한 알이 덤으로 들어 있다.' }
  },
  hayate: {
    n: '카자마 하야테', t: '바람의 닌자', nat: 'jp', home: 'shinobi', img: 'n_hayate',
    d: '가스미 골짜기 바람 가문의 닌자. 붉은 목도리를 휘날리며 늘 웃는다. 마을에서 쫓겨난 이야기도 웃으면서 한다.',
    as: ['질풍 수리검', 'ad:2.3 hits:3 bleed@.4:2'], pa: 'spd+4',
    p: { g: 'm', hair: { s: 'wild', c: '#3a2416' }, eye: '#3ad07a', out: { t: 'martial', c: '#1c2236', a: '#c83a2a' }, el: 'wind', mouth: 'grin' },
    epi: { hi: '하야테는 골짜기로 돌아가 바람 가문을 다시 세웠다. 새 가훈은 한 줄이다. "친구를 버리는 임무는 받지 않는다." 얼마 뒤 당신 집으로 붉은 목도리 한 장이 배달됐다.', lo: '골짜기의 안개가 걷히는 날이면, 붉은 목도리를 두른 닌자가 능선을 달린다는 소문이 돈다.' }
  },
  tsukuyo: {
    n: '시라누이 츠쿠요', t: '견습 음양사', nat: 'jp', home: 'onmyo', img: 'n_tsukuyo',
    d: '음양료의 막내 견습생. 종이학 식신을 날려 요괴를 찾는다. 겁이 많지만, 겁먹은 채로 끝까지 간다.',
    as: ['종이학 결계', 'shield:.35 seal@.5:2'], pa: 'int+3 wil+1',
    p: { g: 'f', hair: { s: 'long', c: '#16151b' }, eye: '#8a5aff', out: { t: 'robe', c: '#f4f1ea', a: '#2a3a7a' }, el: 'light' },
    epi: { hi: '츠쿠요는 음양료 역사상 가장 어린 음양두가 되었다. 취임식 날 종이학 천 마리가 하늘을 덮었다. 그중 한 마리는 지금도 당신 창가에 앉아 있다.', lo: '제도의 밤은 이제 조용하다. 가끔 종이학 한 마리가 가스등 사이를 날아간다.' }
  },
  nova: {
    n: '노바 하트웰', t: '붉은 기체의 에이스', nat: 'us', home: 'mecha', img: 'n_nova',
    d: '강철 방위선 1번 기체의 파일럿. 출격 삼백 번에 한 번도 격추당한 적이 없다. 기체 밖에서는 지독한 길치다.',
    as: ['엄호 포격', 'ad:2.5 brk@.6:2'], pa: 'spd+2 int+2',
    p: { g: 'f', hair: { s: 'bob', c: '#c83a2a' }, eye: '#3a7ad8', out: { t: 'cyber', a: '#c83a2a' }, el: 'tech', glow: true },
    epi: { hi: '노바는 방위군 교관이 되었다. 신병에게 가장 먼저 가르치는 건 비행이 아니라 길 찾기다. 붉은 기체 조종석에는 당신과 찍은 사진이 붙어 있다.', lo: '붉은 기체는 오늘도 해안선을 지킨다. 침략자는 더 오지 않지만, 노바는 출격을 멈추지 않는다.' }
  },
  linnea: {
    n: '린네아 실버리프', t: '숲의 궁수', nat: '-', home: 'isekai', img: 'n_linnea',
    d: '베리타스 왕국 변경 숲의 엘프 궁수. 이백 살이 넘었지만 엘프로서는 아직 어리다. 인간이 만든 단것에 몹시 약하다.',
    as: ['바람을 탄 화살', 'ad:2.4 pierce slow@.5:2'], pa: 'spd+2 int+2',
    p: { g: 'f', hair: { s: 'braids', c: '#f0e6c8' }, eye: '#3ad07a', out: { t: 'robe', c: '#2f5a3a', a: '#c8a060' }, acc: ['elfears', 'hood'], el: 'nature' },
    epi: { hi: '린네아는 숲과 왕국 사이에 길을 냈다. 그 길 끝에 작은 과자 가게가 생겼다. 주인은 엘프이고, 단골은 한 명뿐이다.', lo: '변경의 숲에서는 지금도 바람을 타고 화살이 난다. 길 잃은 사람 앞에는 꼭 사탕 하나가 떨어져 있다.' }
  },
  luca: {
    n: '루카 벨리니', t: '퇴마 기사', nat: 'it', home: 'bible', img: 'n_luca',
    d: '로마 지하에 숨은 퇴마 기사단의 막내 기사. 은빛 장검과 짧은 기도 한 줄로 악령을 쫓는다. 커피에 설탕을 네 개 넣는다.',
    as: ['정화의 일격', 'ad:2.4 bane:dark cleanse'], pa: 'wil+3 str+1',
    p: { g: 'm', hair: { s: 'short', c: '#3a2416' }, eye: '#6b4a2f', out: { t: 'coat', c: '#16161c', a: '#c8ccd4' }, acc: ['sword'], el: 'light' },
    epi: { hi: '루카는 기사단장이 되었다. 첫 명령은 "커피 머신 교체"였다. 해마다 같은 날 당신에게 짧은 안부 편지가 온다. 설탕 네 봉지가 함께 들어 있다.', lo: '로마의 밤거리에는 지금도 은빛 장검을 든 기사가 걷는다. 그가 지나간 골목은 이상하게 따뜻하다.' }
  },
  amira: {
    n: '아미라 하산', t: '점토판의 고고학자', nat: 'iq', home: 'meso', img: 'n_amira',
    d: '바그다드 출신 고고학자. 쐐기 문자를 소리 내어 읽으면 점토판이 빛난다는 걸 발견했다. 그 뒤로 발굴 현장마다 괴물이 따라온다.',
    as: ['점토판 낭독', 'weak:3 brk:2 en+30'], pa: 'int+4',
    p: { g: 'f', hair: { s: 'long', c: '#16151b' }, eye: '#9a7a4a', out: { t: 'coat', c: '#b8a070', a: '#5a3a24' }, skin: '#b07a50', el: 'earth' },
    epi: { hi: '아미라의 논문은 학계를 뒤집었다. 감사의 글 첫 줄에 당신 이름이 있다. "점토판보다 단단했던 동료에게."', lo: '아미라는 오늘도 사막 어딘가를 파고 있다. 가끔 소포로 오래된 토기 조각이 온다. "이건 그냥 예뻐서."' }
  },
  elias: {
    n: '엘리아스 콜', t: '등대지기', nat: 'us', home: 'cthulhu', img: 'n_elias',
    d: '안개 낀 해안 바위섬의 등대지기. 바다에서 올라오는 것들을 등불 하나로 쫓아 왔다. 십 년째 잠을 제대로 자지 못했다.',
    as: ['등대의 빛', 'cleanse fear:2 shield:.25'], pa: 'wil+4 hp+10',
    p: { g: 'm', hair: { s: 'short', c: '#8a8a8a' }, eye: '#5a7a8a', out: { t: 'coat', c: '#e8c35a', a: '#3a3a44' }, el: 'light' },
    epi: { hi: '엘리아스는 등대를 떠나지 않았다. 다만 이제는 밤에 잠을 잔다. 등대 꼭대기 방 창문에 당신이 준 부적이 걸려 있다.', lo: '그 등대의 불은 오늘 밤에도 켜져 있다. 바다에서 올라오는 것은 이제 없다.' }
  }
};
const CAST_ARC = ['sua', 'marcus', 'ananya', 'seolin', 'calavera', 'ellie', 'bjorn', 'nadia', 'zero', 'luana', 'theo', 'hayate', 'tsukuyo', 'nova', 'linnea', 'luca', 'amira', 'elias']; // 세 단계 이야기가 있는 인물

/* ── 판마다 생기는 능력자들 ── */
const NPC_TR = {
  kind: { n: '다정한', hi: '"반가워요! 다친 데는 없어요?"' },
  proud: { n: '콧대 높은', hi: '"흥, 네가 그 소문의 능력자야?"' },
  quiet: { n: '말수 적은', hi: '"…안녕."' },
  loud: { n: '목소리 큰', hi: '"오오! 너 능력자지? 딱 보니까 알겠다!"' },
  greedy: { n: '셈이 빠른', hi: '"공짜는 없어. 그래도 이야기는 공짜로 해 줄게."' },
  brave: { n: '겁 없는', hi: '"균열? 좋지. 같이 갈래?"' },
  timid: { n: '소심한', hi: '"저, 저기… 혹시 능력자세요?"' },
  nerd: { n: '능력 덕후', hi: '"잠깐, 방금 그 기술 원리 좀 설명해 줄 수 있어?"' },
  joker: { n: '장난기 많은', hi: '"짠! 놀랐지? 놀랐다고 해 줘."' },
  cold: { n: '냉소적인', hi: '"영웅 놀이라면 사양할게."' },
  just: { n: '정의감 넘치는', hi: '"도움이 필요하면 언제든 불러!"' },
  lazy: { n: '귀찮음 많은 천재', hi: '"…하암. 용건만 짧게."' }
};
const NPC_JOB = ['대학생', '헌터', '배달원', '요리사', '경찰', '간호사', '편의점 알바생', '방송인', '소방관', '기자', '프로게이머', '화가', '택시 기사', '선생님', '바리스타', '고등학생', '무명 배우', '수리공', '사서', '소설가', '빵집 주인', '체육관 관장'];
const NPC_HAIR = { m: ['spiky', 'wild', 'slick', 'short', 'undercut'], f: ['long', 'pony', 'bob', 'braids'] };
const NPC_HC = ['#1b1a21', '#3a2416', '#5a3a24', '#c8a060', '#d8dbe2', '#c83a2a', '#3a6ad8', '#8a5ad0', '#2f8a5a', '#e8c35a'];
const NPC_OUT = ['hoodie', 'coat', 'school', 'suit', 'martial', 'military'];
// 일반 능력자 초상: 성별과 원소로 고른다
// 능력 계열 → 초상 무리. '|' 뒤는 앞 무리 그림이 없거나 다 썼을 때 빌려 쓸 비슷한 무리
const NPC_IMG = {
  m: { fire: 'fire', ice: 'ice', water: 'ice', thunder: 'thunder', tech: 'thunder', dark: 'dark', cosmic: 'dark', space: 'dark', mind: 'mind|dark', earth: 'earth|phys', phys: 'phys|earth', wind: 'wind', nature: 'nature|wind', light: 'light|wind' },
  f: { fire: 'fire|phys', phys: 'phys|fire', water: 'water', ice: 'water', light: 'light', cosmic: 'light', mind: 'mind', dark: 'dark|mind', space: 'mind', nature: 'nature', earth: 'nature', wind: 'wind|nature', tech: 'tech', thunder: 'tech' }
};
const NPC_N = 30;
// 같은 판에서 같은 얼굴이 겹치지 않게 고른다: 제 무리의 안 쓴 그림 → 비슷한 무리의 안 쓴 그림 → 제 무리의 그림
// 무리마다 g_m_fire, g_m_fire2, g_m_fire3 처럼 여러 장이 있을 수 있다
function npcImg(g, e, usedImg) {
  const has = k => typeof IMGS === 'undefined' || IMGS.has(k);
  const names = (NPC_IMG[g][e] || 'fire').split('|');
  const groups = names.map(gr => ['', '2', '3'].map(n => `g_${g}_${gr}${n}`).filter(has));
  const fresh = list => list.filter(k => !usedImg.has(k));
  const own = fresh(groups[0]), near = fresh(groups.slice(1).flat()), any = groups.find(x => x.length);
  let k;
  if (own.length) k = pick(own);
  else if (near.length) k = pick(near);
  else if (any) k = pick(any);
  else k = `g_${g}_${names[0]}`; // 그림이 하나도 없으면 그린 초상으로 대신한다
  usedImg.add(k);
  return k;
}
function genNpcs() {
  const L = [], used = new Set([S.name, S.fr && S.fr.n]), usedImg = new Set();
  const nats = Object.keys(COUNTRIES);
  const byR = {}; for (const P of Object.values(POWERS)) if (P.w !== 'beyond' && !P.src.includes('stone')) (byR[P.r] = byR[P.r] || []).push(P.id);
  for (let i = 0; i < NPC_N; i++) {
    const nat = rnd() < .35 ? S.nat : pick(nats), C = COUNTRIES[nat], g = rnd() < .5 ? 'm' : 'f';
    let n = '', tries = 0;
    do { n = (pick(C.s) + pick(C[g])).trim(); } while (used.has(n) && ++tries < 12);
    used.add(n);
    const pw = pick(byR[+wpick({ 1: 34, 2: 36, 3: 21, 4: 8, 5: 1 })]);
    L.push({ id: 'npc' + i, n, nat, g, pw, tr: pick(Object.keys(NPC_TR)), job: pick(NPC_JOB), img: npcImg(g, POWERS[pw].e, usedImg), hs: pick(NPC_HAIR[g]), hc: pick(NPC_HC), out: pick(NPC_OUT) });
  }
  return L;
}
const npcOf = id => S && S.npcs ? S.npcs.find(x => x.id === id) : null;

/* 인연 */
function relOf(id) { if (!S.rel) S.rel = {}; return S.rel[id] || (S.rel[id] = { s: 0, b: 0 }); }
function bondWord(b) { return b >= 8 ? '둘도 없는 사이' : b >= 5 ? '전우' : b >= 3 ? '친구' : b >= 1 ? '아는 사이' : '스친 사이'; }
function whoName(id) {
  if (id === 'friend') return S.fr ? S.fr.n : '소꿉친구';
  if (/^npc\d+$/.test(id)) { const x = npcOf(id); return x ? x.n : '능력자'; }
  return CAST[id] ? CAST[id].n : id;
}
// 짧게 부를 때: 서양식 이름은 앞(이름), 동양식·칭호가 붙은 이름은 뒤를 쓴다. 이야기 속 호칭과 맞춘다
const GIVEN_FIRST = new Set(['olga', 'marcus', 'ananya', 'ellie', 'bjorn', 'nadia', 'luana', 'theo', 'nova', 'linnea', 'luca', 'amira', 'elias']);
function whoShort(id) { const n = whoName(id); if (!CAST[id] || id === 'friend') return n; const t = n.split(' '); return GIVEN_FIRST.has(id) ? t[0] : t[t.length - 1]; }
function whoImg(id) {
  if (id === 'friend') return S.fr ? 'n_friend_' + S.fr.g : 'n_friend_f';
  if (/^npc\d+$/.test(id)) { const x = npcOf(id); return x ? x.img : null; }
  return CAST[id] ? CAST[id].img : null;
}
function whoSpec(id) {
  if (id === 'friend') return Object.assign({}, CAST.friend.p, { g: S.fr ? S.fr.g : 'f', hair: { s: S.fr && S.fr.g === 'm' ? 'wild' : 'bob', c: '#4a2e1c' } });
  if (/^npc\d+$/.test(id)) { const x = npcOf(id); if (!x) return { g: 'm' }; const P = POWERS[x.pw]; return { g: x.g, hair: { s: x.hs, c: x.hc }, eye: Art.ec(P.e), out: { t: x.out, c: '#2a2a33' }, el: P.e, glow: true }; }
  return CAST[id] ? CAST[id].p : { g: 'm' };
}

/* 한 판에 필요한 인물들을 동료·적 목록에 올린다. 새 판, 이어하기, 다시 불러오기 때마다 부른다 */
function registerRun() {
  if (!S) return;
  if (!S.rel) S.rel = {};
  if (!S.fr) { const C = COUNTRIES[S.nat], g = rnd() < .5 ? 'm' : 'f'; let n; do { n = (pick(C.s) + pick(C[g])).trim(); } while (n === S.name); S.fr = { n, g }; }
  if (!S.npcs) S.npcs = genNpcs();
  for (const [id, c] of Object.entries(CAST)) {
    if (!c.as) continue;
    ALLIES[id] = { n: id === 'friend' ? S.fr.n : c.n, r: c.home, img: whoImg(id), d: c.d, as: c.as, pa: c.pa, p: whoSpec(id), cast: 1 };
  }
  for (const x of S.npcs) {
    const P = POWERS[x.pw], s1 = P.s1, st = s1.fx.split(/\s+/).filter(t => /^(burn|poison|bleed|stun|freeze|weak|brk|slow|seal|fear|curse)(@[\d.]+)?(:\d+)?$/.test(t)).join(' ');
    ALLIES[x.id] = { n: x.n, r: '', img: x.img, d: `${NPC_TR[x.tr].n} ${x.job}. ${COUNTRIES[x.nat].n} 출신 · ${P.n}`, as: [s1.n, `ad:${Math.max(1.9, +(s1.m + .7).toFixed(1))} ${st}`.trim()], pa: P.st.split(' ').slice(0, 1).join(' ').replace(/\+(\d+)/, (_, v) => '+' + Math.max(1, Math.ceil(v / 2))), p: whoSpec(x.id), npc: 1 };
    FOES[x.id] = { n: x.n, t: P.n, k: 'ev', e: P.e, img: x.img, a: { p: whoSpec(x.id) }, m: [.95, .92, .9, 1.05], mv: [`${s1.n}|a|1.1|${st}|3`, `${P.u.n}|h|1.8||1`, P.s2.m > 0 ? `${P.s2.n}|a|1.3||1` : `${P.s2.n}|b|0|atk+:.3:2|1`], d: NPC_TR[x.tr].hi, npc: 1 };
  }
  FOES.keyfriend.n = S.fr.n;
  FOES.keyfriend.img = whoImg('friend');
  FOES.keyfriend.a = { p: Object.assign({}, whoSpec('friend'), { el: 'cosmic', eye: '#ff3a62' }) };
}

/* 이야기 전용 적 */
Object.assign(FOES, {
  olgaspar: { n: '올가 볼코바', t: '얼음의 스승', k: 'ev', e: 'ice', img: 'n_olga', a: { p: CAST.olga.p }, m: [1.15, .8, 1.25, 1.1], mv: ['얼음 창|a|1|freeze@.15|3', '서리 장막|b|0|def+:.4:2|1', '빙하 낙하|h|1.8|freeze@.3|1'], d: '봐주지 않아. 그게 내 방식이야.' },
  reispar: { n: '아마츠 레이', t: '번개의 라이벌', k: 'ev', e: 'thunder', img: 'n_rei', a: { p: CAST.rei.p }, m: [.95, 1, .9, 1.25], mv: ['뇌광 주먹|a|1.1|stun@.12|3', '뇌신 일섬|h|1.9|pierce|1', '전류 가속|b|0|atk+:.35:2|1'], d: '이번엔 진짜 결판이다.' },
  apostle: { n: '혜성교 사도', t: '별을 삼킨 신도', k: 'elite', e: 'cosmic', a: { p: { g: 'm', hair: { s: 'long', c: '#e8e2d4' }, eye: '#ff3a62', out: { t: 'robe', c: '#f4f1ea', a: '#c0392b' }, acc: ['mask'], el: 'cosmic', glow: true } }, m: [1.2, 1.05, 1, 1], mv: ['별빛 낫|a|1.1|bleed@.3:2|3', '혜성의 축복|b|0|atk+:.4:2 regen:.05:2|1', '낙성|c|2.4||1'], d: '승천을 거부하는 자에게 별의 낫을.' },
  cultguard: { n: '혜성교 신도들', t: '붉은 옷의 무리', k: 'ev', e: 'fire', a: { p: { g: 'm', hair: { s: 'short', c: '#1b1a21' }, eye: '#ff3a62', out: { t: 'robe', c: '#8a1f1f', a: '#f4f1ea' }, acc: ['mask'], el: 'fire' } }, m: [1, .9, .9, 1], mv: ['불붙은 지팡이|a|1|burn@.3:2|3', '합창|d|0|fear:2|1', '집단 돌격|m|1.4|hits:3|1'], d: '승천! 승천! 승천!' },
  seolinspar: { n: '설린', t: '운무문의 검객', k: 'ev', e: 'wind', img: 'n_seolin', a: { p: CAST.seolin.p }, m: [.95, 1.05, .9, 1.25], mv: ['운무검 일식|a|1.1|bleed@.3:2|3', '안개 걸음|b|0|dodge:1|1', '운무검 칠식|h|1.9|hits:3|1'], d: '검으로 말하겠다.' },
  calspar: { n: '칼라베라', t: '망령 레슬러', k: 'ev', e: 'fire', img: 'n_calavera', a: { p: CAST.calavera.p }, m: [1.2, .95, 1, .9], mv: ['망령 드롭킥|a|1.1|burn@.3:2|3', '관중의 함성|b|0|atk+:.35:2|1', '해골 파일드라이버|h|1.9|stun@.3|1'], d: '링 위에서는 모두가 평등하다!' },
  irbagent: { n: '관리국 요원', t: '검은 정장의 능력자', k: 'ev', e: 'tech', a: { p: { g: 'm', hair: { s: 'slick', c: '#1b1a21' }, eye: '#3df0ff', out: { t: 'suit', c: '#16161c', a: '#3df0ff' }, acc: ['mask'], el: 'tech' } }, m: [1.05, 1, 1.05, 1.05], mv: ['제압 사격|a|1|slow@.3:2|3', '능력 억제기|d|0|seal:2|1', '집중 포화|h|1.8|hits:3|1'], d: '혜성 계획은 인류를 위한 것이다.' },
  keyfriend: { n: '소꿉친구', t: '혜성의 열쇠', k: 'ev', e: 'cosmic', img: 'n_friend', a: { p: CAST.friend.p }, m: [1.45, 1, 1.1, 1], mv: ['별꽃 가시|a|1.1|bleed@.3:2|3', '붉은 별빛|d|0|weak:2 curse@.5:3|1', '혜성의 개화|c|2.4||1', '흐느낌|r|0|heal:.1|1'], d: '…도와줘.' }
});

/* 열다섯 살의 라이벌은 레이다 */
Object.assign(FOES.rival, { n: '아마츠 레이', t: '번개의 전학생', img: 'n_rei', a: { p: CAST.rei.p } });

/* 적 그림 열쇠: f_<적 이름>. 우주적 존재(c_)와 인물 초상(n_)은 그대로 */
for (const [id, f] of Object.entries(FOES)) if (f.k !== 'cosmic' && !(f.img && /^[cn]_/.test(f.img))) f.img = 'f_' + id;
