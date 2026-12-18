/* 각성 연대기 — 능력 자료
   [이름, 등급(1 일반·2 희귀·3 영웅·4 전설·5 신화), 원소, 계열(str 힘·psy 초능·int 지능·mix 복합),
    얻는 길(inn 선천·fruit 열매·tech 기술·div 신의 축복·pact 계약·relic 유물·train 수련·mut 변이·bond 유대·
    inh 계승·stone 원초석·sys 시스템·past 회귀/환생·blood 혈통·food 음식·steal 강탈),
    세계, 얻을 때 능력치, 설명, 기술1, 기술2, 궁극기]
   기술: '이름|배율|에너지|효과...'  (궁극기는 각성 뒤 리미트 100으로 쓴다) */
'use strict';

const RARITY = [null,
  { n: '일반', c: '#8b8f98', w: 50 },
  { n: '희귀', c: '#2f7fd8', w: 30 },
  { n: '영웅', c: '#8a3ad8', w: 14 },
  { n: '전설', c: '#e0901a', w: 5 },
  { n: '신화', c: '#e5322d', w: 1 }
];

const ROUTES = {
  inn: '선천', fruit: '마해의 열매', tech: '과학 기술', div: '신의 축복', pact: '계약', relic: '유물', train: '수련',
  mut: '돌연변이', bond: '유대', inh: '계승', stone: '원초석', sys: '시스템', past: '회귀·환생', blood: '혈통 각성',
  food: '신비한 음식', steal: '강탈'
};

const WORLDS = {
  gen: '보편', norse: '북유럽 신화', greek: '그리스·로마 신화', bible: '성서', hero: '히어로 코믹스', sea: '해적 모험',
  acad: '히어로 아카데미', east: '동방', egypt: '이집트 신화', india: '인도 서사시', celt: '켈트·아서왕', aztec: '아즈텍 신화',
  slav: '슬라브 민담', meso: '메소포타미아', cthulhu: '크툴루 신화', gate: '헌터 웹툰', cyber: 'SF·사이버펑크'
};

const POWERS_RAW = {
  /* ── 보편: 누구에게나 생길 수 있는 능력 ── */
  pyro: ['화염 조종', 1, 'fire', 'psy', 'inn mut train', 'gen', 'psy+2 str+1', '손끝에서 불꽃을 피우고 다룬다. 감정이 격해지면 머리카락 끝이 탄다.', '화염구|1.5|20|burn@.4:2', '화염 소용돌이|2.3|40|burn@.7:3', '태양 낙하|4.4|0|burn:3'],
  cryo: ['냉기 조종', 1, 'ice', 'psy', 'inn mut train', 'gen', 'psy+2 def+1', '주변의 열을 빼앗아 얼음을 만든다. 여름에 인기가 많다.', '빙창|1.5|20|freeze@.2', '절대 영도|2.2|40|freeze@.45 slow@.6:2', '빙하기|4.2|0|freeze'],
  electro: ['전격', 1, 'thunder', 'psy', 'inn mut tech', 'gen', 'psy+2 spd+1', '몸에 전기를 모아 쏜다. 휴대폰 충전은 덤.', '방전|1.5|20|stun@.15', '뇌광 연쇄|2.1|40|hits:3 stun@.3', '천뢰|4.3|0|stun'],
  hydro: ['물 조종', 1, 'water', 'psy', 'inn train', 'gen', 'psy+2 wil+1', '물을 칼날로도, 방패로도 만든다.', '물의 칼날|1.4|20|bleed@.3:2', '해일|2.2|40|weak@.5:2', '대홍수|4.1|0|weak:3 heal:.2'],
  aero: ['바람 조종', 1, 'wind', 'psy', 'inn train', 'gen', 'spd+2 psy+1', '공기를 압축해 칼날처럼 날린다.', '진공 칼날|1.3|15|hits:2 bleed@.3:2', '돌풍 장벽|0|30|self dodge:2 en+15', '천공 폭풍|4.0|0|hits:5'],
  geo: ['대지 조종', 1, 'earth', 'psy', 'inn train', 'gen', 'def+2 str+1', '땅을 솟구치게 하고 바위를 부순다.', '암석 창|1.5|20|brk@.3:2', '대지 요새|0|30|self shield:.3', '지각 붕괴|4.2|0|brk:3 stun@.5'],
  flora: ['식물 조종', 1, 'nature', 'psy', 'inn bond', 'gen', 'wil+2 hp+10', '씨앗 한 톨로 숲을 만든다.', '가시 덩굴|1.3|20|poison@.6:3', '생명의 꽃|0|30|self heal:.25 regen:.05:3', '세계수 강림|3.8|0|poison:4 heal:.3'],
  might: ['괴력', 1, 'phys', 'str', 'inn mut blood', 'gen', 'str+3', '맨손으로 자동차를 든다. 문고리를 자주 부순다.', '강타|1.6|20|', '지반 강타|2.4|40|stun@.3', '천지 붕괴권|4.6|0|stun@.6'],
  regen: ['초재생', 2, 'nature', 'str', 'inn mut blood', 'gen', 'hp+30 wil+1', '찢긴 살이 몇 초 만에 붙는다. 그래서 무모하다.', '무모한 돌진|1.6|15|sac:.06', '세포 폭주|0|30|self heal:.35 regen:.06:3', '불사신의 반격|4.0|0|heal:.4'],
  steel: ['강철 피부', 1, 'phys', 'str', 'inn mut', 'gen', 'def+3', '피부를 강철처럼 굳힌다. 총알이 간지럽다.', '강철 주먹|1.5|20|', '경화|0|25|self def+:.4:3 counter:2', '불괴 돌격|4.2|0|def+:.5:2'],
  speed: ['초고속', 2, 'wind', 'str', 'inn mut tech', 'gen', 'spd+4', '세상이 멈춰 보일 만큼 빠르다. 대신 배가 자주 고프다.', '음속 연타|1.4|20|hits:4', '잔상|0|20|self dodge:2 en+20', '광속 돌파|4.3|0|hits:8 crit+.3'],
  tk: ['염동력', 2, 'mind', 'psy', 'inn mut', 'gen', 'psy+4', '생각만으로 물건을 들고 던진다.', '염동 투척|1.6|20|stun@.15', '정신 압쇄|2.4|40|brk@.6:2', '행성 투척|4.5|0|stun@.5'],
  telepath: ['텔레파시', 2, 'mind', 'int', 'inn mut', 'gen', 'int+3 wil+2', '남의 생각이 들린다. 듣고 싶지 않은 것까지.', '정신 침투|1.3|20|fear@.5:2', '생각 읽기|0|25|self dodge:2 crit+.4', '정신 붕괴|4.0|0|stun seal:2'],
  teleport: ['순간이동', 3, 'space', 'int', 'inn mut tech', 'gen', 'spd+3 int+3', '보이는 곳이라면 어디든 한순간에 간다.', '공간 도약 베기|1.7|20|crit+.3', '배후 이동|0|20|self dodge:2 en+20', '차원 단절|4.6|0|true'],
  invis: ['투명화', 1, 'light', 'int', 'inn mut tech', 'gen', 'spd+2 int+1', '빛을 휘게 해 모습을 감춘다.', '그림자 찌르기|1.5|20|crit+.4', '시야 이탈|0|20|self dodge:2', '보이지 않는 처형|4.2|0|exec'],
  clone: ['분신술', 2, 'phys', 'mix', 'inn train', 'gen', 'str+2 spd+2', '자기 자신을 여럿으로 나눈다. 숙제도 나눠서 한다.', '분신 연격|1.5|25|hits:3', '분신 방벽|0|25|self dodge:1 shield:.15', '천인 난무|4.2|0|hits:10'],
  umbra: ['그림자 조종', 2, 'dark', 'psy', 'inn pact', 'gen', 'psy+3 spd+1', '그림자를 칼날과 사슬로 바꾼다.', '그림자 칼날|1.5|20|bleed@.4:2', '그림자 속박|1.0|30|stun@.6', '심연 개방|4.3|0|weak:3 drain:.3'],
  lumen: ['빛 조종', 2, 'light', 'psy', 'inn div', 'gen', 'psy+3 wil+1', '빛을 모아 광선으로 쏜다.', '섬광|1.4|20|weak@.4:2', '광선 포격|2.4|40|pierce', '태양 광륜|4.4|0|pierce burn:2'],
  grav: ['중력 조작', 3, 'space', 'psy', 'inn mut', 'gen', 'psy+4 def+2', '무게를 바꾼다. 적은 바닥에 짓눌리고 나는 날아오른다.', '중력 압착|1.6|20|slow@.6:2', '무중력 낙하|2.4|40|stun@.35', '블랙홀|4.8|0|brk:3'],
  timestop: ['시간 정지', 4, 'space', 'int', 'inn past', 'gen', 'int+5 spd+4', '세상의 시간을 멈춘다. 멈춘 시간 속에서 움직이는 건 나뿐이다.', '정지된 일격|1.8|25|crit+.5', '시간 감속|0|40|self dodge:3 en+20', '시간이 멈춘 세계|5.0|0|stun true'],
  precog: ['예지', 2, 'mind', 'int', 'inn past', 'gen', 'int+3 spd+2', '몇 초 뒤의 미래가 보인다.', '예측 반격|1.4|20|counter:1', '미래 회피|0|25|self dodge:2 crit+.3', '확정된 미래|4.2|0|true crit+.5'],
  beast: ['짐승 변신', 2, 'nature', 'str', 'inn blood mut', 'gen', 'str+3 hp+15', '맹수의 몸으로 변한다. 털 관리가 힘들다.', '맹수의 발톱|1.6|20|bleed@.5:3', '야성 해방|0|30|self atk+:.35:3', '대지의 왕|4.4|0|bleed:3'],
  sonic: ['음파', 1, 'wind', 'psy', 'inn mut', 'gen', 'psy+2 wil+1', '목소리를 무기로 쓴다. 노래방은 금지다.', '음파 충격|1.4|20|stun@.15', '공명 파괴|2.0|35|brk@.7:2', '세계를 울리는 외침|4.0|0|stun@.5 brk:2'],
  venom: ['맹독 체질', 1, 'nature', 'mix', 'inn mut', 'gen', 'wil+2 str+1', '피와 땀에 독이 있다. 모기가 안 문다.', '독침|1.2|15|poison@.8:3', '독무|1.0|30|poison:4 weak@.4:2', '만독불침|3.8|0|poison:5 heal:.25'],
  magnet: ['자력', 3, 'tech', 'psy', 'inn mut', 'gen', 'psy+4 def+2', '금속을 마음대로 끌어당기고 밀어낸다.', '철편 폭풍|1.5|20|hits:3 bleed@.3:2', '자기 방벽|0|30|self shield:.3 counter:1', '철의 왕좌|4.6|0|brk:2 stun@.4'],
  heal: ['치유', 2, 'light', 'psy', 'inn div bond', 'gen', 'wil+3 hp+20', '손을 대면 상처가 아문다. 남의 고통도 조금 느낀다.', '정화의 빛|1.2|15|cleanse', '대치유|0|35|self heal:.45 cleanse', '생명의 기적|3.4|0|heal:.8 cleanse'],
  copy: ['능력 복사', 4, 'mind', 'int', 'inn steal', 'gen', 'int+5 psy+3', '본 능력을 그대로 따라 한다. 적의 기술도.', '모방 일격|1.6|20|foeatk', '거울 반사|0|30|self counter:2 dodge:1', '완전 복제|4.6|0|foeatk true'],
  luck: ['확률 조작', 4, 'cosmic', 'int', 'inn pact', 'gen', 'int+4 spd+4', '운이 좋다. 터무니없이.', '요행의 일격|1.3|15|crit+.6', '행운의 여신|0|30|self dodge:2 crit+.5 en+20', '천문학적 확률|5.0|0|crit+1'],
  blood: ['피 조종', 3, 'dark', 'mix', 'inn blood pact', 'gen', 'str+3 psy+3', '자신과 적의 피를 다룬다.', '혈창|1.6|20|bleed@.6:3 sac:.04', '피의 갈증|1.8|35|drain:.6', '진홍의 축제|4.5|0|bleed:3 drain:.5'],
  barrier: ['결계', 2, 'light', 'int', 'inn train', 'gen', 'def+3 int+2', '보이지 않는 벽을 친다. 비가 와도 안 젖는다.', '결계 압쇄|1.4|20|', '절대 방어|0|30|self shield:.4', '봉인 결계|3.8|0|seal:3 stun'],
  blast: ['폭파 체질', 2, 'fire', 'str', 'inn mut', 'gen', 'str+3 spd+1', '손바닥 땀이 폭약처럼 터진다. 성격도 폭발한다.', '폭파|1.6|20|burn@.3:2', '연쇄 폭파|2.2|40|hits:3', '섬광 대폭발|4.6|0|burn:2 stun@.4'],
  giant: ['거대화', 3, 'phys', 'str', 'inn mut tech', 'gen', 'str+4 hp+30', '빌딩만큼 커진다. 옷이 문제다.', '거인의 발|1.7|25|stun@.2', '거체 압박|2.4|40|brk@.5:2', '거신 강림|4.6|0|stun@.6'],
  alchemy: ['연금술', 3, 'earth', 'int', 'train relic', 'gen', 'int+4 def+2', '물질을 분해하고 다시 만든다. 등가교환은 원칙일 뿐.', '분해|1.5|20|brk@.5:2', '재구축|0|30|self shield:.25 heal:.15', '현자의 돌|4.4|0|true heal:.2'],
  nullify: ['능력 무효화', 4, 'cosmic', 'int', 'inn', 'gen', 'int+4 wil+4', '내 앞에서는 어떤 능력도 꺼진다. 내 것만 빼고.', '무효의 손|1.4|20|seal@.6:2', '능력 말소|0|30|self cleanse shield:.25', '절대 무효|4.0|0|seal:3 true'],

  /* ── 북유럽 신화 ── */
  mjolnir: ['뇌신의 망치', 4, 'thunder', 'str', 'relic blood div', 'norse', 'str+5 psy+3 hp+20', '오직 자격 있는 자만 드는 망치. 던지면 돌아온다.', '망치 투척|1.8|25|stun@.25', '천둥 강림|2.6|45|stun@.4 hits:2', '라그나뢰크 썬더|5.0|0|stun'],
  gungnir: ['절대 관통의 창', 4, 'light', 'str', 'relic div', 'norse', 'str+4 int+4', '던지면 반드시 맞힌다는 주신의 창.', '필중의 투창|1.8|25|pierce', '룬 각인 창|2.4|40|pierce brk@.5:2', '신창 궁니르|5.0|0|true crit+.4'],
  rune: ['룬 마법', 2, 'space', 'int', 'train relic', 'norse', 'int+3 wil+2', '돌과 칼에 새긴 룬 문자에서 힘을 끌어낸다.', '불의 룬|1.5|20|burn@.5:2', '보호의 룬|0|30|self shield:.3 cleanse', '스물네 룬의 원|4.2|0|burn:2 weak:2'],
  berserk: ['베르세르크', 2, 'phys', 'str', 'blood train', 'norse', 'str+4 hp+10', '곰 가죽을 뒤집어쓴 전사의 광기. 아픔을 잊는다.', '광전사의 도끼|1.7|15|sac:.05', '피의 분노|0|20|self atk+:.5:3 sac:.08', '광기의 학살|4.8|0|hits:3 sac:.1'],
  valkyrie: ['발키리의 날개', 3, 'light', 'mix', 'div bond blood', 'norse', 'str+3 wil+3', '전사의 영혼을 고르는 방패 처녀들의 축복.', '창날 강하|1.7|25|pierce', '영혼 수확|1.5|35|drain:.6', '전사의 전당|4.4|0|heal:.4'],
  jotun: ['서리 거인의 피', 3, 'ice', 'str', 'blood', 'norse', 'str+4 hp+30', '요툰헤임 거인의 피가 깨어났다. 체온이 영하다.', '서리 주먹|1.6|20|freeze@.25', '빙하 강타|2.4|40|slow@.7:2', '핌불베트르|4.6|0|freeze slow:3'],
  surtr: ['무스펠의 불꽃', 4, 'fire', 'psy', 'blood pact', 'norse', 'psy+6 str+2', '세계를 태운다는 불의 거인의 불꽃 조각.', '불꽃의 검|1.8|25|burn@.6:3', '무스펠 업화|2.6|45|burn:3', '세계를 태우는 검|5.0|0|burn:4'],
  seidr: ['세이드', 3, 'mind', 'int', 'train pact', 'norse', 'int+4 wil+2', '운명의 실을 엿보고 비트는 여사제의 마법.', '운명의 실|1.3|20|weak@.6:2', '저주의 노래|1.2|35|fear:2 poison:3', '노른의 가위|4.4|0|exec'],
  wolfking: ['늑대의 이빨', 4, 'dark', 'str', 'pact blood', 'norse', 'str+6 spd+2', '신을 삼킨 늑대의 힘. 사슬은 이미 끊어졌다.', '찢어발기기|1.7|20|bleed@.7:3', '사슬 파괴|0|25|self cleanse atk+:.4:3', '신을 삼키는 턱|5.0|0|bleed:3 drain:.3'],
  idun: ['황금 사과의 축복', 2, 'nature', 'psy', 'food div', 'norse', 'hp+30 wil+2', '신들을 늙지 않게 하는 사과를 먹었다.', '생명의 씨앗|1.3|15|regen:.05:3', '젊음의 샘|0|30|self heal:.4', '영원한 봄|3.6|0|heal:.6 regen:.08:3'],
  trickster: ['교활한 변신술', 3, 'mind', 'int', 'pact inn', 'norse', 'int+4 spd+2', '모습도 말도 마음대로 바꾸는 장난의 신의 재주.', '속임수|1.4|20|weak@.5:2 dodge:1', '거짓 분신|0|25|self dodge:3', '신들의 황혼을 부르는 장난|4.4|0|stun seal:2'],
  allfather: ['주신의 눈', 5, 'cosmic', 'int', 'pact', 'norse', 'int+8 wil+6 hp+30', '한쪽 눈을 샘에 바치고 얻은 모든 것을 보는 지혜.', '지혜의 일격|1.8|20|crit+.5', '미미르의 지혜|0|30|self dodge:2 atk+:.4:3 en+20', '흘리드스캴프|5.4|0|true weak:3'],
  mead: ['시인의 꿀술', 3, 'mind', 'int', 'food', 'norse', 'int+4 psy+2', '마시면 누구나 시인이 된다는 꿀술. 말이 곧 주문이 된다.', '언령|1.5|20|weak@.5:2', '영웅의 노래|0|30|self atk+:.35:3 heal:.15', '서사시의 끝|4.3|0|stun@.5'],
  dragonblood: ['용의 피 목욕', 3, 'phys', 'str', 'food blood', 'norse', 'def+5 str+2', '용을 죽이고 그 피로 몸을 씻었다. 칼이 들지 않는다. 어깨 한 곳만 빼고.', '용살 검격|1.7|20|', '불괴의 몸|0|25|self def+:.5:3', '용살자의 일격|4.6|0|pierce'],

  /* ── 그리스·로마 신화 ── */
  keraunos: ['신왕의 번개', 5, 'thunder', 'psy', 'div blood', 'greek', 'psy+8 str+3 hp+30', '올림포스의 왕이 휘두르던 번개 그 자체.', '천벌|2.0|25|stun@.3', '올림포스의 분노|2.8|45|stun@.5 hits:2', '케라우노스|5.6|0|stun brk:2'],
  trident: ['바다 왕의 삼지창', 4, 'water', 'str', 'relic div', 'greek', 'str+5 hp+20', '바다를 가르고 땅을 흔드는 삼지창.', '삼지창 찌르기|1.7|20|bleed@.4:2', '대해일|2.5|45|weak@.6:2', '바다의 왕|5.0|0|stun@.5'],
  helm: ['명계의 투구', 4, 'dark', 'int', 'relic', 'greek', 'int+5 spd+3', '쓰면 누구에게도 보이지 않는 명계 왕의 투구.', '보이지 않는 칼|1.6|20|crit+.5', '어둠의 장막|0|30|self dodge:3', '명계의 문|4.8|0|exec fear:2'],
  apollo: ['태양신의 활', 3, 'light', 'int', 'div', 'greek', 'int+4 psy+2', '역병과 치유를 함께 쏘는 태양의 화살.', '태양 화살|1.6|20|burn@.4:2', '역병의 화살비|1.4|35|hits:4 poison@.5:3', '태양 마차|4.4|0|burn:3 heal:.2'],
  aegis: ['아이기스', 4, 'light', 'int', 'relic div', 'greek', 'def+6 int+3', '지혜의 여신의 방패. 괴물의 얼굴이 새겨져 있다.', '방패 강타|1.5|20|stun@.25', '절대 방패|0|30|self shield:.4 counter:2', '석화의 방패|4.4|0|stun:2'],
  demigod: ['반신의 괴력', 3, 'phys', 'str', 'blood train', 'greek', 'str+5 hp+20', '열두 과업을 해낸 반신의 피가 흐른다.', '사자 조르기|1.7|20|stun@.2', '곤봉 난타|2.3|40|hits:3', '열세 번째 과업|4.8|0|stun@.5'],
  gorgon: ['고르곤의 눈', 3, 'earth', 'psy', 'mut pact', 'greek', 'psy+4 wil+2', '눈이 마주친 것을 돌로 만든다. 선글라스는 필수.', '석화의 시선|1.3|20|stun@.35', '뱀 머리칼|1.4|30|hits:3 poison@.5:3', '영원한 석상|4.2|0|stun:2 brk:2'],
  hermes: ['날개 달린 신발', 2, 'wind', 'mix', 'relic', 'greek', 'spd+5', '전령의 신이 신던 날개 신발. 지각은 없다.', '질풍 차기|1.4|15|hits:2', '신속|0|20|self dodge:2 en+25', '전령의 속도|4.0|0|hits:6'],
  titanTime: ['티탄의 시간', 5, 'space', 'int', 'steal pact', 'greek', 'int+8 spd+5 hp+20', '시간의 티탄이 가졌던 권능. 늙음과 젊음을 다룬다.', '세월의 낫|1.9|25|weak@.5:2', '시간 역행|0|40|self heal:.5 cleanse', '시간의 끝|5.4|0|stun slow:3'],
  ares: ['전쟁신의 광기', 3, 'fire', 'str', 'div', 'greek', 'str+5 spd+1', '전쟁 그 자체의 신이 내린 축복. 싸울수록 강해진다.', '전쟁의 창|1.7|20|bleed@.4:2', '살육의 함성|0|25|self atk+:.45:3', '전장의 신|4.8|0|bleed:2 drain:.2'],
  lyre: ['오르페우스의 리라', 2, 'mind', 'psy', 'relic train', 'greek', 'psy+3 wil+2', '명계의 왕마저 울렸다는 리라.', '매혹의 선율|1.2|20|stun@.35', '치유의 노래|0|30|self heal:.35 regen:.05:2', '명계의 진혼곡|4.0|0|stun fear:2'],
  promethean: ['훔쳐 온 불', 3, 'fire', 'int', 'relic div', 'greek', 'int+4 psy+2', '신에게서 훔쳐 인간에게 준 최초의 불.', '문명의 불|1.6|20|burn@.5:2', '대장간의 열기|0|30|self atk+:.4:3', '인간의 불꽃|4.6|0|burn:3 true'],
  icarus: ['밀랍 날개', 1, 'wind', 'mix', 'tech relic', 'greek', 'spd+3', '발명가가 만든 날개. 태양 가까이는 가지 말 것.', '급강하|1.6|20|sac:.03', '상승 기류|0|20|self dodge:2', '태양을 향한 비행|4.0|0|burn:2'],
  ambro: ['신들의 음식', 2, 'light', 'str', 'food', 'greek', 'str+2 def+2 hp+30', '신들의 음식을 먹은 인간. 몸이 반쯤 신이 됐다.', '신체 강화 타격|1.5|20|', '불멸의 몸|0|30|self heal:.3 def+:.3:2', '반신의 위광|4.2|0|weak:2'],

  /* ── 성서 ── */
  samson: ['삼손의 머리카락', 3, 'phys', 'str', 'blood div', 'bible', 'str+6 hp+10', '머리카락을 자르지 않는 한 무너지지 않는 힘. 미용실은 금지.', '나귀 턱뼈|1.7|20|stun@.2', '신전 기둥 무너뜨리기|2.6|45|brk:2', '천 명을 넘어뜨린 팔|4.8|0|stun@.5'],
  solomon: ['솔로몬의 반지', 4, 'mind', 'int', 'relic', 'bible', 'int+6 wil+3', '일흔두 악마를 부린 지혜의 왕의 반지.', '악마 소환|1.6|20|hits:2 burn@.3:2', '지혜의 명령|1.0|35|seal:2 weak:2', '일흔두 기둥|4.8|0|hits:6'],
  flamesword: ['불타는 검', 4, 'fire', 'str', 'div bond', 'bible', 'str+5 wil+3', '낙원의 문을 지키는 천사가 들던 불꽃의 검.', '화염 참격|1.8|25|burn@.6:2', '낙원의 수호|0|30|self shield:.3 counter:2', '심판의 불꽃|5.0|0|burn:3 bane:dark'],
  nephilim: ['거인족의 피', 3, 'phys', 'str', 'blood inn', 'bible', 'str+5 hp+40', '하늘에서 내려온 자들과 인간 사이에서 태어난 거인의 후손.', '거인의 주먹|1.7|20|', '거인의 포효|0|25|self atk+:.4:3', '고대 거인의 귀환|4.8|0|stun@.5'],
  fallenwing: ['타락천사의 날개', 3, 'dark', 'psy', 'pact', 'bible', 'psy+5 spd+2', '하늘에서 떨어진 자들의 검은 날개.', '검은 깃털|1.4|20|hits:3', '반역의 오만|0|25|self atk+:.5:2 sac:.05', '하늘을 향한 반역|4.8|0|weak:3 drain:.3'],
  ark: ['언약궤', 5, 'light', 'int', 'relic', 'bible', 'int+7 wil+7 hp+30', '함부로 열면 안 되는 상자. 안에서 감당할 수 없는 빛이 쏟아진다.', '성스러운 광휘|1.8|25|bane:dark', '빛의 기둥|0|35|self shield:.4 cleanse heal:.2', '열려서는 안 될 상자|6.0|0|true sac:.2'],
  sling: ['양치기의 물매', 2, 'phys', 'int', 'relic train', 'bible', 'int+3 spd+2', '거인을 쓰러뜨린 양치기 소년의 물매.', '돌팔매|1.4|15|crit+.3', '조준|0|15|self crit+.6 en+15', '거인 쓰러뜨리기|4.2|0|giant'],
  exorcist: ['퇴마술', 2, 'light', 'int', 'train', 'bible', 'wil+3 int+2', '악령을 몰아내는 오래된 기도와 성수.', '성수 세례|1.5|20|bane:dark', '퇴마의 기도|0|25|self cleanse shield:.2', '대퇴마|4.2|0|bane:dark seal:2'],
  staffsea: ['바다를 가른 지팡이', 4, 'water', 'int', 'relic', 'bible', 'int+5 wil+3', '바다를 둘로 갈랐다는 예언자의 지팡이.', '뱀이 된 지팡이|1.6|20|poison@.6:3', '갈라진 바다|0|35|self shield:.4 dodge:1', '다시 닫히는 바다|5.0|0|stun'],
  trumpet: ['일곱 나팔', 5, 'cosmic', 'psy', 'relic', 'bible', 'psy+8 wil+5 hp+20', '세상의 끝을 알린다는 일곱 나팔 가운데 하나.', '첫째 나팔|1.8|25|burn@.6:2', '넷째 나팔|2.4|40|weak:2 slow:2', '일곱째 나팔|6.0|0|stun brk:3'],
  legion: ['군단 빙의', 3, 'dark', 'mix', 'pact', 'bible', 'str+3 psy+3', '내 이름은 군단이다. 우리는 많으니까.', '군단의 손톱|1.4|20|hits:4', '돼지 떼로 몰기|1.2|30|fear:2', '수천의 목소리|4.4|0|hits:8 fear:2'],

  /* ── 히어로 코믹스 (오마주) ── */
  suit: ['강철 심장 슈트', 3, 'tech', 'int', 'tech', 'hero', 'int+4 def+3', '가슴의 소형 원자로로 움직이는 파워드 슈트. 재벌이라면 하나쯤.', '리펄서 광선|1.6|20|', '미사일 일제 사격|2.2|40|hits:4', '유니빔|4.8|0|pierce'],
  serum: ['초인 혈청', 2, 'phys', 'str', 'tech mut', 'hero', 'str+3 def+2 spd+1', '인간 한계까지 몸을 끌어올리는 혈청. 키도 컸다.', '방패술|1.5|20|stun@.15', '전술 지휘|0|25|self atk+:.3:3 def+:.2:3', '불굴의 돌격|4.4|0|stun@.4'],
  gamma: ['감마 폭주', 3, 'phys', 'str', 'mut', 'hero', 'str+6 hp+40', '방사선 사고 뒤로 화가 나면 거대한 녹색 괴물이 된다.', '분노의 강타|1.8|20|sac:.03', '분노 증폭|0|20|self atk+:.6:3', '가장 강한 분노|5.0|0|stun@.5'],
  spider: ['거미 변이', 2, 'nature', 'mix', 'mut', 'hero', 'spd+3 str+2', '이상한 거미에게 물린 뒤 벽을 타고 위험을 느낀다.', '거미줄 사격|1.3|20|slow@.7:2', '위험 감지|0|20|self dodge:2 counter:1', '거미줄 그물 대난타|4.2|0|stun hits:4'],
  shieldv: ['진동 금속 방패', 3, 'phys', 'str', 'relic tech', 'hero', 'def+5 str+2', '어떤 충격도 흡수하는 희귀 금속 방패.', '방패 투척|1.6|20|stun@.2', '진동 흡수|0|25|self shield:.35 counter:2', '반사 충격파|4.4|0|foeatk'],
  claws: ['불괴 합금 손톱', 3, 'phys', 'str', 'mut tech', 'hero', 'str+4 hp+20', '뼈에 입힌 부서지지 않는 합금 손톱과 끝없는 재생력.', '발톱 베기|1.6|20|bleed@.6:3', '광포 재생|0|25|self heal:.3', '광전 난무|4.6|0|hits:6 bleed:3'],
  mystic: ['차원 마술', 3, 'space', 'int', 'train relic', 'hero', 'int+5 wil+2', '거울 차원과 시간을 다루는 신비술사의 마술.', '빛의 채찍|1.5|20|slow@.4:2', '거울 차원|0|30|self dodge:2 shield:.2', '시간의 눈|4.6|0|stun weak:2'],
  cosmicray: ['우주 광선 변이', 3, 'cosmic', 'psy', 'mut', 'hero', 'psy+4 hp+20', '우주 비행 중 쏟아진 광선이 몸을 바꿨다.', '우주 불꽃|1.6|20|burn@.4:2', '분자 재구성|0|30|self heal:.3 def+:.3:2', '초신성 폭발|4.6|0|burn:3'],
  nano: ['나노 입자 슈트', 4, 'tech', 'int', 'tech', 'hero', 'int+6 def+3', '무기와 날개를 순간적으로 만들어 내는 나노 슈트.', '나노 블레이드|1.7|20|bleed@.4:2', '자가 수복|0|30|self heal:.3 shield:.2', '나노 무기고|5.0|0|hits:5'],
  pym: ['입자 크기 조절', 2, 'tech', 'mix', 'tech', 'hero', 'spd+3 int+2', '개미만큼 작아졌다가 건물만큼 커지는 입자 슈트.', '축소 돌파|1.5|20|pierce', '축소 회피|0|20|self dodge:2', '거대화 강타|4.4|0|stun@.5'],
  sunson: ['태양의 아들', 4, 'light', 'str', 'blood', 'hero', 'str+6 spd+3 hp+30', '다른 별에서 온 혈통. 햇빛을 받으면 하늘을 날고 눈에서 열선이 나간다.', '초인의 주먹|1.8|20|', '열선 안광|2.2|35|burn@.6:2 pierce', '태양 충전 일격|5.2|0|stun@.5'],
  stoneSpace: ['공간의 원초석', 5, 'space', 'int', 'stone', 'hero', 'int+8 spd+6', '우주가 처음 생길 때 떨어져 나온 일곱 원초석 가운데 하나. 공간을 접는다.', '공간 절단|2.0|25|true', '차원 문|0|30|self dodge:3 en+30', '우주 접기|6.0|0|true'],
  stoneMind: ['정신의 원초석', 5, 'mind', 'psy', 'stone', 'hero', 'psy+8 wil+6', '원초석 가운데 하나. 모든 정신을 지배한다.', '정신 지배|1.6|25|stun@.6', '의식 확장|0|30|self atk+:.5:3 cleanse', '만물의 의지|6.0|0|stun seal:3'],
  stoneReal: ['현실의 원초석', 5, 'cosmic', 'psy', 'stone', 'hero', 'psy+8 int+6', '원초석 가운데 하나. 현실을 고쳐 쓴다.', '현실 왜곡|2.0|25|weak:2', '현실 수정|0|35|self heal:.5 cleanse', '세계 재작성|6.0|0|brk:3 weak:3'],
  stonePower: ['권능의 원초석', 5, 'cosmic', 'str', 'stone', 'hero', 'str+10 hp+50', '원초석 가운데 하나. 행성을 부술 힘. 쥐는 것만으로도 몸이 타들어 간다.', '권능 폭발|2.4|25|sac:.05', '권능 개방|0|20|self atk+:.7:3 sac:.1', '행성 파괴|6.6|0|sac:.1'],
  stoneTime: ['시간의 원초석', 5, 'space', 'int', 'stone', 'hero', 'int+8 spd+8', '원초석 가운데 하나. 시간을 되감는다.', '시간 가속 연격|1.4|25|hits:4', '시간 되감기|0|40|self heal:.6 cleanse', '시간의 고리|6.0|0|stun:2'],
  stoneSoul: ['영혼의 원초석', 5, 'dark', 'mix', 'stone', 'hero', 'wil+10 hp+40', '원초석 가운데 하나. 가장 소중한 것을 바쳐야 얻는다.', '영혼 찢기|2.0|25|drain:.6', '영혼 보호|0|30|self shield:.5', '영혼 수확|6.0|0|drain:.6 exec'],
  stoneOrigin: ['기원의 원초석', 5, 'light', 'mix', 'stone', 'hero', 'str+5 psy+5 int+5 wil+5', '일곱째 원초석. 다른 여섯이 생겨난 자리, 첫 번째 빛.', '기원의 빛|2.0|25|pierce', '창세|0|35|self heal:.4 atk+:.4:3', '빅뱅|6.4|0|true'],
  symbiote: ['흑색 공생체', 4, 'dark', 'str', 'bond mut', 'cyber', 'str+6 hp+40', '우주에서 온 검은 점액 생명체가 몸에 붙었다. 배가 고프다고 속삭인다.', '공생체 촉수|1.6|20|hits:3', '흑색 갑피|0|25|self shield:.35 regen:.05:3', '우리가 삼킨다|5.0|0|drain:.5'],

  /* ── 해적 모험: 마해의 열매(하나만 먹을 수 있다)·기백 ── */
  rubber: ['탄성 열매', 2, 'phys', 'str', 'fruit', 'sea', 'str+3 hp+20', '몸이 고무처럼 늘어난다. 총알도 튕겨 낸다. 대신 바다에 빠지면 가라앉는다.', '탄성 권총|1.6|20|', '탄성 개틀링|2.2|40|hits:6', '거인 탄성탄|4.8|0|stun@.5'],
  flamefruit: ['작열 열매', 3, 'fire', 'psy', 'fruit', 'sea', 'psy+5 hp+10', '몸 자체가 불꽃이 되는 자연계 열매. 칼이 몸을 통과한다.', '불주먹|1.7|20|burn@.5:2', '불꽃 기둥|2.4|40|burn:3', '대염계|5.0|0|burn:4'],
  lightfruit: ['섬광 열매', 4, 'light', 'psy', 'fruit', 'sea', 'psy+6 spd+4', '빛이 되어 빛의 속도로 움직이는 열매.', '빛의 발차기|1.8|20|crit+.3', '팔척경|0|25|self dodge:2 en+20', '천총운검|5.0|0|pierce hits:3'],
  thunderfruit: ['뇌명 열매', 4, 'thunder', 'psy', 'fruit', 'sea', 'psy+6 int+2', '스스로 번개가 되는 열매. 하늘섬의 신을 자처한 자가 먹었다.', '방전|1.7|20|stun@.3', '천둥 북|2.6|40|stun@.4', '만뢰|5.2|0|stun'],
  quake: ['진동 열매', 5, 'earth', 'str', 'fruit', 'sea', 'str+8 psy+4 hp+30', '세계를 멸망시킬 수 있다는 진동 열매. 공기에 금이 간다.', '진동권|2.0|25|brk@.6:2', '해진|2.8|45|stun@.4 brk:2', '세계 붕괴|6.0|0|stun brk:3'],
  darkfruit: ['흑암 열매', 4, 'dark', 'psy', 'fruit', 'sea', 'psy+6 hp+20', '모든 것을 빨아들이는 어둠. 다른 능력도 삼킨다.', '흑동|1.5|20|seal@.6:2', '해방|2.2|40|drain:.4', '블랙홀 낙하|5.0|0|seal:3 drain:.4'],
  icefruit: ['빙결 열매', 3, 'ice', 'psy', 'fruit', 'sea', 'psy+5 def+2', '바다까지 얼려 버리는 열매.', '빙하 시대|1.6|20|freeze@.3', '얼음 새|2.2|40|slow:2', '빙하 세계|4.8|0|freeze'],
  roomfruit: ['절단 공간 열매', 4, 'space', 'int', 'fruit', 'sea', 'int+6 spd+3', '둥근 공간 안의 모든 것을 자르고 바꾸는 열매. 수술은 덤.', '공간 절개|1.8|20|pierce', '바꿔치기|0|25|self dodge:2 heal:.2', '감마 나이프|5.2|0|true'],
  azuredragon: ['청룡 열매', 4, 'fire', 'str', 'fruit', 'sea', 'str+6 hp+40', '전설의 청룡으로 변신하는 환수종 열매.', '용의 숨결|1.8|20|burn@.5:2', '용 변신|0|25|self atk+:.5:3 def+:.2:3', '열신 화구|5.0|0|burn:3'],
  phoenixfruit: ['불사조 열매', 5, 'fire', 'mix', 'fruit', 'sea', 'hp+50 wil+5 str+3', '푸른 불꽃으로 상처를 태워 되살아나는 불사조로 변한다.', '불사조 발톱|1.7|20|burn@.4:2', '재생의 푸른 불꽃|0|30|self heal:.5 cleanse', '재탄생|4.8|0|heal:.7'],
  sandfruit: ['사막 열매', 2, 'earth', 'psy', 'fruit', 'sea', 'psy+3 def+2', '몸이 모래가 되고, 닿는 것의 물기를 빨아들인다.', '모래 칼날|1.5|20|bleed@.3:2', '건조|1.3|30|drain:.5 weak:2', '사막의 폭풍|4.4|0|weak:3'],
  bloomfruit: ['개화 열매', 2, 'nature', 'mix', 'fruit', 'sea', 'int+3 spd+2', '어디에든 내 몸의 일부를 꽃처럼 피워 낸다.', '천 개의 손|1.4|20|hits:4', '꽃잎 방패|0|20|self dodge:1 shield:.2', '거대 꽃 피우기|4.4|0|stun'],
  poisonfruit: ['맹독 열매', 3, 'nature', 'psy', 'fruit', 'sea', 'psy+4 hp+20', '독을 만들고 먹는 열매. 감옥 소장이 먹었다고 한다.', '독룡|1.5|20|poison:4', '지옥의 독|1.4|35|poison:5 weak:2', '독의 거인|4.6|0|poison:6'],
  armament: ['무장 기백', 2, 'phys', 'str', 'train', 'sea', 'str+3 def+2', '의지를 갑옷처럼 몸에 두른다. 열매 능력자도 때릴 수 있다.', '흑검|1.6|20|pierce', '경화 방어|0|20|self def+:.4:2', '흐름의 일격|4.4|0|true'],
  observation: ['견문 기백', 2, 'mind', 'int', 'train', 'sea', 'int+3 spd+2', '상대의 기척과 의도를 읽는다.', '읽고 때리기|1.4|15|crit+.4', '미래시|0|25|self dodge:2', '완전 간파|4.2|0|crit+.6'],
  conqueror: ['패왕 기백', 4, 'mind', 'psy', 'inn', 'sea', 'psy+5 wil+5', '왕의 자질을 가진 자만 지닌 위압. 약한 자는 서 있지도 못한다.', '위압|1.4|20|fear@.7:2', '패왕의 기운|0|25|self atk+:.4:3', '패왕 강림|5.0|0|stun fear:2'],
  fishman: ['해류 무술', 2, 'water', 'str', 'train', 'sea', 'str+3 wil+2', '물속의 물을 때려 몸속까지 충격을 보내는 무술.', '해류 정권|1.6|20|pierce', '물방울 총알|1.4|30|hits:4', '어인 대권|4.4|0|stun@.5'],
  threeblade: ['삼검류', 3, 'phys', 'str', 'train', 'sea', 'str+5 spd+1', '검 세 자루로 싸우는 검술. 한 자루는 입에 문다.', '귀참|1.7|20|bleed@.4:2', '삼천세계|2.6|45|bleed:3', '구도일섬 아수라|5.0|0|hits:9'],

  /* ── 히어로 아카데미 (오마주) ── */
  legacy: ['계승의 불꽃', 4, 'phys', 'str', 'inh', 'acad', 'str+6 spd+3 hp+20', '여덟 세대가 쌓아 온 힘을 물려받았다. 너무 강해서 뼈가 버티지 못한다.', '스매시|2.0|25|sac:.05', '풀 카울링|0|25|self atk+:.4:3 dodge:1', '대륙을 가르는 스매시|5.6|0|sac:.15 stun'],
  plunder: ['강탈', 5, 'dark', 'int', 'steal inn', 'acad', 'int+7 psy+5 hp+30', '남의 능력을 빼앗고 나눠 준다. 마왕이라 불린 자의 능력.', '빼앗기|1.6|25|drain:.5 seal@.4:2', '다중 능력 융합|2.4|45|hits:3', '모든 것을 가진 자|5.6|0|drain:.6 seal:3'],
  halfhalf: ['반냉반열', 3, 'ice', 'psy', 'inn blood', 'acad', 'psy+5 def+2', '오른쪽은 얼음, 왼쪽은 불. 두 피를 모두 받았다.', '빙벽|1.5|20|freeze@.3', '열과 냉기|2.4|40|burn@.5:2 freeze@.3', '팽열 폭풍|5.0|0|burn:2 freeze'],
  erase: ['말소', 3, 'mind', 'int', 'inn', 'acad', 'int+4 spd+3', '내가 보는 동안 상대의 능력은 사라진다. 눈이 건조하다.', '포박 천|1.3|20|slow@.6:2', '말소 시선|0|25|self dodge:1 en+20', '완전 말소|4.0|0|seal:4'],
  brainwash: ['세뇌', 2, 'mind', 'psy', 'inn', 'acad', 'psy+3 wil+2', '내 말에 대답한 자는 내 뜻대로 움직인다.', '세뇌 질문|1.0|20|stun@.5', '자해 명령|1.6|35|foeatk', '완전 지배|4.0|0|stun:2'],
  decay: ['붕괴', 4, 'dark', 'psy', 'inn mut', 'acad', 'psy+6 str+2', '다섯 손가락이 닿은 것은 무엇이든 부서져 내린다.', '붕괴의 손|1.7|20|brk@.7:3', '붕괴 확산|2.4|45|brk:3 true', '도시 붕괴|5.4|0|true brk:3'],
  hellfire: ['지옥불', 3, 'fire', 'psy', 'inn inh', 'acad', 'psy+5 str+1', '수천 도의 화염을 몸에 두른다. 체온 조절이 과제다.', '지옥불 주먹|1.7|20|burn@.5:2', '불꽃 소용돌이|2.4|40|burn:3', '프로미넌스 번|5.0|0|burn:4 sac:.08'],

  /* ── 동방: 무협·요괴·저승·서유기 ── */
  heavendemon: ['천마신공', 4, 'dark', 'str', 'train pact', 'east', 'str+6 psy+3', '천하제일마가 남긴 절세 마공. 익히는 자는 마도에 빠진다.', '천마혈영장|1.8|25|bleed@.5:2', '천마군림|0|25|self atk+:.5:3 fear:1', '천마신공 극의|5.2|0|fear:2 drain:.3'],
  taichi: ['태극신공', 3, 'phys', 'mix', 'train', 'east', 'def+4 wil+3', '부드러움으로 강함을 이기고, 남의 힘으로 남을 친다.', '사량발천근|1.3|20|counter:2', '태극 순환|0|25|self heal:.25 def+:.3:2', '음양 대반전|4.6|0|foeatk'],
  qinggong: ['초상비 경공', 2, 'wind', 'str', 'train', 'east', 'spd+5', '풀잎 위를 걷고 물 위를 달리는 경공.', '비연각|1.4|15|hits:2', '이형환위|0|20|self dodge:2 en+15', '천리일보|4.2|0|hits:5 crit+.3'],
  swordqi: ['검기 상인', 2, 'phys', 'str', 'train inh', 'east', 'str+3 int+2', '검에 기를 실어 날린다. 경지에 오르면 검강이 된다.', '검기|1.6|20|pierce', '검막|0|20|self shield:.25 counter:1', '심검|4.6|0|true'],
  ruyi: ['여의봉', 4, 'earth', 'str', 'relic', 'east', 'str+6 hp+20', '바다 밑에 박혀 있던 기둥. 마음대로 늘었다 줄었다 한다.', '여의봉 난타|1.6|20|hits:3', '봉 늘리기|2.4|40|stun@.4', '일만 삼천 근|5.2|0|stun brk:2'],
  seventytwo: ['칠십이 변화', 4, 'mind', 'mix', 'train div', 'east', 'int+4 str+3 spd+3', '일흔두 가지 모습으로 변하는 도술. 털 한 가닥이 분신이 된다.', '분신 털|1.4|20|hits:4', '변신 회피|0|25|self dodge:3', '제천대성|5.0|0|hits:8'],
  nimbus: ['근두운', 2, 'wind', 'mix', 'relic bond', 'east', 'spd+4 wil+1', '한 번에 십만 팔천 리를 나는 구름. 마음이 맑아야 탈 수 있다.', '구름 박치기|1.4|15|stun@.15', '구름 위로|0|20|self dodge:2 heal:.1', '십만 팔천 리|4.2|0|hits:4'],
  foxbead: ['여우 구슬', 3, 'mind', 'psy', 'pact bond', 'east', 'psy+4 wil+2', '천 년 묵은 여우의 구슬을 삼켰다. 하늘과 땅의 이치가 보인다.', '여우불|1.5|20|burn@.5:2', '홀리기|1.0|25|stun@.5', '구미호 본색|4.8|0|drain:.5 fear:2'],
  shaman: ['신내림', 2, 'mind', 'int', 'bond inh', 'east', 'wil+3 int+2', '조상신과 장군신이 몸에 깃든다. 작두도 탈 수 있다.', '작두 타기|1.5|20|bleed@.4:2', '조상신의 가호|0|30|self heal:.3 cleanse', '대굿|4.4|0|seal:2 fear:2'],
  reaper: ['저승사자 계약', 3, 'dark', 'int', 'pact', 'east', 'int+4 spd+2', '저승사자와 계약했다. 명부에 이름이 오른 자가 보인다.', '명부 호출|1.5|20|fear@.5:2', '혼 빼기|1.5|35|drain:.5', '저승 문 개방|4.8|0|exec'],
  dokkaebi: ['도깨비 방망이', 2, 'cosmic', 'mix', 'relic', 'east', 'wil+2 str+2 int+1', '금 나와라 뚝딱. 무엇이 나올지는 방망이 마음이다.', '뚝딱|1.5|20|luck', '금 나와라|0|20|self gold heal:.1', '도깨비 대잔치|4.4|0|luck hits:3'],
  onmyo: ['음양술', 2, 'light', 'int', 'train inh', 'east', 'int+3 wil+2', '부적과 식신을 부리는 음양사의 술법.', '부적 폭발|1.5|20|burn@.4:2', '식신 소환|1.3|30|hits:3', '십이천장|4.6|0|hits:6'],
  oniblood: ['오니의 피', 3, 'fire', 'str', 'blood', 'east', 'str+5 hp+30', '이마에 뿔이 돋는다. 요괴의 피가 깨어났다.', '귀신 방망이|1.7|20|stun@.2', '오니화|0|25|self atk+:.5:3 regen:.04:3', '백귀야행|4.8|0|hits:5 fear:2'],
  dragonvein: ['용의 혈맥', 4, 'water', 'mix', 'blood', 'east', 'psy+4 str+4 hp+30', '동방의 용이 조상이다. 비를 부르고 구름을 탄다.', '용조|1.7|20|bleed@.4:2', '여의주의 비|0|30|self heal:.35 cleanse', '승천|5.2|0|stun'],
  phoenix: ['봉황의 깃털', 4, 'fire', 'psy', 'div bond', 'east', 'psy+5 wil+4', '불타서 다시 태어나는 상서로운 새의 축복.', '봉황의 불꽃|1.6|20|burn@.5:2', '열반|0|35|self heal:.5 cleanse', '봉황 강림|5.0|0|burn:3 heal:.3'],

  /* ── 이집트 신화 ── */
  eyeofra: ['태양신의 눈', 4, 'light', 'psy', 'div', 'egypt', 'psy+6 wil+3', '태양신이 세상을 벌할 때 보낸다는 불타는 눈.', '태양 광선|1.8|25|burn@.5:2', '태양 원반|0|30|self shield:.3 cleanse', '세크메트의 분노|5.2|0|burn:4'],
  anubis: ['심판의 저울', 3, 'dark', 'int', 'div pact', 'egypt', 'int+4 wil+3', '심장을 깃털과 함께 저울에 단다. 무거운 자는 먹힌다.', '심장 저울질|1.5|20|weak@.6:2', '방부의 붕대|0|25|self regen:.06:3 def+:.2:3', '삼키는 자|4.6|0|exec'],
  horus: ['매의 날개', 3, 'wind', 'mix', 'div', 'egypt', 'spd+4 str+2', '하늘의 왕인 매 신의 날개와 눈.', '매의 발톱|1.6|20|bleed@.4:2', '하늘의 눈|0|20|self crit+.5 dodge:1', '하늘의 왕|4.8|0|pierce'],
  sandstorm: ['붉은 모래폭풍', 3, 'earth', 'psy', 'pact', 'egypt', 'psy+4 def+2', '사막과 폭풍의 신이 일으키는 붉은 모래.', '모래 칼날|1.5|20|bleed@.4:2', '모래 장막|0|25|self dodge:2', '붉은 땅의 분노|4.6|0|weak:3 hits:3'],
  thoth: ['지혜신의 서판', 3, 'mind', 'int', 'relic train', 'egypt', 'int+5 wil+2', '달과 지혜의 신이 쓴 마법 서판.', '상형 주문|1.5|20|seal@.4:2', '마법 공식|0|30|self atk+:.4:3 en+15', '창세의 말|4.6|0|seal:3'],
  mummy: ['불사의 저주', 2, 'dark', 'str', 'mut pact', 'egypt', 'hp+40 def+1', '파라오의 저주를 받아 죽지 못하는 몸이 됐다.', '붕대 조르기|1.4|20|slow@.6:2', '썩지 않는 몸|0|25|self regen:.07:3', '왕가의 저주|4.2|0|weak:3 poison:3'],
  ankh: ['생명의 열쇠', 3, 'light', 'psy', 'relic', 'egypt', 'wil+4 hp+30', '영원한 생명을 뜻하는 열쇠 모양의 부적.', '생명 강탈|1.4|20|drain:.5', '생명의 숨|0|30|self heal:.45', '영생|3.8|0|heal:.8'],
  scarab: ['풍뎅이 군단', 2, 'nature', 'mix', 'bond', 'egypt', 'int+2 str+2 wil+1', '태양을 굴리는 신성한 풍뎅이 떼가 따른다.', '풍뎅이 떼|1.3|20|hits:4', '갑각 방벽|0|20|self shield:.25', '태양을 굴리는 자|4.2|0|hits:8'],

  /* ── 인도 서사시 ── */
  chakra: ['차크라 각성', 2, 'light', 'mix', 'train', 'india', 'wil+3 psy+2', '몸의 일곱 바퀴가 열린다. 명상 시간이 길어졌다.', '기의 장타|1.5|20|', '일곱 바퀴|0|25|self cleanse atk+:.3:3', '사하스라라|4.4|0|heal:.3'],
  brahmastra: ['브라흐마스트라', 5, 'cosmic', 'int', 'relic div', 'india', 'int+8 psy+5', '서사시 속 최후의 무기. 쏘면 땅이 열두 해 동안 메마른다.', '신의 화살|2.0|25|pierce', '만트라 장전|0|30|self atk+:.6:2 en+30', '브라흐마스트라|6.4|0|true'],
  vajra: ['바즈라', 4, 'thunder', 'str', 'relic', 'india', 'str+6 wil+3', '어떤 것보다 단단하고 어떤 것보다 빠른 금강저.', '금강저 일격|1.8|25|stun@.3', '번개 금강|2.4|40|stun@.4 pierce', '금강불괴|5.0|0|stun def+:.5:2'],
  naga: ['나가의 독', 3, 'nature', 'psy', 'blood bond', 'india', 'psy+4 hp+20', '지하 세계 뱀 일족의 피. 혀끝이 갈라졌다.', '독 이빨|1.4|20|poison:3', '뱀의 똬리|1.2|30|stun@.5 poison:2', '나가 왕의 독|4.6|0|poison:6'],
  garuda: ['가루다의 날개', 4, 'wind', 'str', 'bond div', 'india', 'str+5 spd+4', '뱀을 잡아먹는 거대한 황금 새의 힘.', '황금 날개|1.7|20|hits:2', '질풍 비상|0|25|self dodge:2 atk+:.3:2', '뱀 사냥|5.0|0|bane:nature'],
  maya: ['마야 환영술', 3, 'mind', 'int', 'train', 'india', 'int+5 spd+1', '세상이 환영이라면, 그 환영을 다룬다.', '환영 칼날|1.5|20|weak@.5:2', '거짓 세계|0|30|self dodge:3', '마야의 장막|4.6|0|stun weak:3'],
  asura: ['아수라 변이', 3, 'phys', 'str', 'mut pact', 'india', 'str+5 hp+20', '팔이 여섯으로 늘었다. 셔츠를 맞춰야 한다.', '여섯 팔 연타|1.5|20|hits:6', '아수라의 분노|0|25|self atk+:.5:3', '육비 대난무|4.8|0|hits:12'],

  /* ── 켈트·아서왕 전설 ── */
  excalibur: ['호수의 성검', 4, 'light', 'str', 'relic inh', 'celt', 'str+5 wil+4', '호수의 여인이 내린 성검. 칼집은 상처를 막아 준다.', '성검 일섬|1.8|25|bane:dark', '칼집의 가호|0|30|self regen:.07:3 shield:.2', '약속된 승리의 빛|5.4|0|pierce'],
  druid: ['드루이드 비술', 2, 'nature', 'int', 'train', 'celt', 'int+3 wil+2', '떡갈나무 숲에서 배운 자연의 비술.', '겨우살이 화살|1.4|20|poison@.5:3', '숲의 축복|0|30|self heal:.3 regen:.05:3', '고목의 분노|4.4|0|stun poison:3'],
  gaebolg: ['서른 갈래의 창', 4, 'phys', 'str', 'relic', 'celt', 'str+6 spd+2', '몸에 들어가면 서른 갈래로 갈라지는 영웅의 창.', '심장 꿰뚫기|1.8|25|bleed:3', '도약 투창|2.4|40|pierce bleed:2', '죽음을 부르는 창|5.4|0|exec bleed:3'],
  fae: ['요정과의 계약', 2, 'nature', 'psy', 'pact bond', 'celt', 'psy+3 spd+2', '언덕 아래 요정과 약속했다. 이름은 절대 알려 주면 안 된다.', '요정의 장난|1.3|20|weak@.5:2 slow@.4:2', '요정의 고리|0|25|self dodge:2 heal:.15', '요정 왕국의 문|4.2|0|stun fear:2'],
  banshee: ['반시의 통곡', 2, 'wind', 'psy', 'mut', 'celt', 'psy+3 wil+1', '죽음을 알리는 여인의 비명이 목에 깃들었다.', '통곡|1.4|20|fear@.5:2', '죽음의 예고|1.0|30|weak:2', '마지막 비명|4.4|0|fear:3 stun@.4'],
  merlin: ['대마법사의 비술', 4, 'space', 'int', 'train bond', 'celt', 'int+7 wil+2', '시간을 거꾸로 산다는 마법사에게서 배운 비술.', '별의 화살|1.6|20|hits:2', '시간 역류|0|35|self heal:.4 cleanse', '아발론의 꿈|5.0|0|stun seal:2'],
  grail: ['성배', 5, 'light', 'psy', 'relic', 'celt', 'wil+10 hp+60', '모든 상처를 낫게 한다는 잔. 찾으러 간 기사 대부분은 돌아오지 못했다.', '성배의 빛|1.6|20|heal:.15', '성배의 물|0|35|self heal:.7 cleanse', '성배 강림|5.0|0|heal:1 true'],
  evileye: ['마안', 4, 'fire', 'psy', 'blood steal', 'celt', 'psy+6 wil+2', '눈꺼풀을 들어 올리면 보는 것을 모두 태우는 눈.', '사안|1.6|20|weak@.5:2', '마안 개방|2.6|45|burn:3', '파멸의 시선|5.4|0|burn:3 stun'],

  /* ── 아즈텍 신화 ── */
  obsidian: ['연기 나는 거울', 3, 'mind', 'int', 'relic pact', 'aztec', 'int+5 spd+1', '밤의 신의 흑요석 거울. 들여다보면 상대의 운명이 비친다.', '거울 저주|1.5|20|weak@.6:2', '연기 장막|0|25|self dodge:2', '운명 비추기|4.8|0|exec'],
  feathered: ['깃털 뱀의 축복', 4, 'wind', 'psy', 'div', 'aztec', 'psy+5 int+3', '바람과 지혜의 깃털 달린 뱀이 내린 축복.', '깃털 폭풍|1.6|20|hits:3', '지혜의 바람|0|25|self heal:.25 cleanse', '날개 달린 뱀의 귀환|5.0|0|hits:5'],
  jaguar: ['재규어 전사', 2, 'nature', 'str', 'train bond', 'aztec', 'str+3 spd+2', '재규어 가죽을 입은 최정예 전사의 비술.', '재규어 발톱|1.5|20|bleed@.5:3', '밤의 사냥꾼|0|20|self crit+.5 dodge:1', '재규어의 밤|4.6|0|bleed:3 crit+.4'],
  sunstone: ['태양석', 3, 'fire', 'psy', 'relic', 'aztec', 'psy+4 wil+2', '다섯 태양의 시대가 새겨진 거대한 돌.', '다섯째 태양|1.6|20|burn@.5:2', '태양의 순환|0|30|self heal:.3 atk+:.2:3', '태양의 종말|4.8|0|burn:4'],
  macuahuitl: ['흑요석 검', 1, 'phys', 'str', 'relic train', 'aztec', 'str+3', '나무 날에 흑요석을 박은 무기. 무섭게 잘 든다.', '흑요석 베기|1.5|20|bleed@.5:2', '전사의 함성|0|20|self atk+:.3:3', '꽃의 전쟁|4.2|0|bleed:3'],

  /* ── 슬라브 민담 ── */
  firebird: ['불새의 깃털', 3, 'fire', 'psy', 'relic bond', 'slav', 'psy+4 wil+2', '밤에도 대낮처럼 빛나는 불새의 깃털.', '불새의 빛|1.5|20|burn@.4:2', '빛나는 깃|0|25|self heal:.25 cleanse', '불새 비상|4.6|0|burn:3'],
  babayaga: ['숲 마녀의 저주', 3, 'dark', 'int', 'pact', 'slav', 'int+4 wil+2', '닭다리 오두막의 마녀와 거래했다. 대가는 나중에 받는다고 했다.', '절구 강타|1.5|20|stun@.2', '마녀의 저주|1.1|30|poison:3 weak:2', '뼈 울타리의 문|4.6|0|exec'],
  livingwater: ['생명의 물과 죽음의 물', 3, 'water', 'psy', 'relic food', 'slav', 'hp+30 psy+3', '죽음의 물로 상처를 붙이고 생명의 물로 되살린다.', '죽음의 물|1.5|20|poison@.5:3', '생명의 물|0|30|self heal:.45 cleanse', '두 샘물|4.2|0|heal:.5 poison:3'],
  volkodlak: ['늑대인간', 2, 'nature', 'str', 'mut blood', 'slav', 'str+3 hp+20', '보름달이 뜨면 늑대가 된다. 아니, 요즘은 아무 때나.', '늑대 발톱|1.5|20|bleed@.5:2', '달의 포효|0|20|self atk+:.4:3', '보름달 사냥|4.6|0|bleed:3'],
  deathless: ['불사의 비밀', 4, 'dark', 'str', 'steal pact', 'slav', 'hp+50 str+4', '죽음을 몸 밖 어딘가에 숨겨 두는 비술. 그래서 죽지 않는다.', '해골 손|1.6|20|drain:.4', '죽음 숨기기|0|30|self shield:.4 regen:.05:3', '불사의 왕|5.0|0|drain:.6'],

  /* ── 메소포타미아 ── */
  destiny: ['운명의 서판', 5, 'cosmic', 'int', 'relic', 'meso', 'int+8 wil+6 hp+20', '가진 자가 신들의 왕이 된다는 서판. 운명이 적혀 있다.', '운명 고쳐 쓰기|1.8|25|weak:2', '정해진 승리|0|30|self atk+:.5:3 crit+.3', '천명|6.2|0|true stun'],
  urukking: ['영웅왕의 피', 3, 'phys', 'str', 'blood train', 'meso', 'str+5 wil+2', '삼분의 이가 신인 우루크 왕의 혈통.', '왕의 일격|1.7|20|', '왕의 위엄|0|25|self atk+:.4:3 fear:1', '천지를 가르는 왕권|4.8|0|pierce'],
  enki: ['지혜의 물', 3, 'water', 'int', 'div', 'meso', 'int+4 wil+3', '깊은 담수의 신이 준 지혜와 생명의 물.', '심연의 물|1.5|20|slow@.5:2', '창조의 물|0|30|self heal:.4', '대홍수의 비밀|4.6|0|weak:3 heal:.2'],
  lamassu: ['라마수의 수호', 2, 'earth', 'str', 'bond', 'meso', 'def+4 hp+20', '사람 머리에 날개 달린 황소 수호신이 문을 지킨다.', '황소 돌진|1.5|20|stun@.2', '문의 수호|0|25|self shield:.35', '수호신의 진노|4.2|0|stun'],
  ishtar: ['샛별 여신의 축복', 3, 'light', 'psy', 'div', 'meso', 'psy+4 spd+2', '사랑과 전쟁의 샛별 여신이 내린 빛.', '샛별 화살|1.5|20|crit+.3', '하늘 황소 부르기|1.8|40|stun@.4', '샛별의 전쟁|4.6|0|hits:4'],

  /* ── 크툴루 신화 ── */
  necro: ['죽은 자의 서', 4, 'dark', 'int', 'relic pact', 'cthulhu', 'int+7 wil-1', '미친 시인이 쓴 금서. 읽을수록 무언가가 이쪽을 본다.', '금단의 주문|1.8|25|fear@.5:2', '옛 지배자의 이름|1.6|40|weak:3 sac:.05', '문을 여는 자|5.6|0|true fear:3 sac:.1'],
  deepblood: ['심해의 피', 2, 'water', 'str', 'blood mut', 'cthulhu', 'str+3 hp+20', '어촌의 오래된 피. 언젠가 바다로 돌아가야 한다.', '아가미 숨|1.4|20|', '비늘 갑피|0|20|self def+:.3:3 regen:.04:3', '심해의 부름|4.4|0|stun'],
  madness: ['광기의 계시', 3, 'mind', 'psy', 'mut pact', 'cthulhu', 'psy+5 wil-1', '보지 말아야 할 것을 봤다. 그 뒤로 머릿속에 별이 있다.', '광기 전염|1.5|20|fear@.6:2', '진실의 파편|1.6|35|weak:2 stun@.3', '우주적 공포|4.8|0|fear:3 stun'],
  tentacle: ['촉수 변이', 3, 'dark', 'str', 'mut', 'cthulhu', 'str+4 hp+20', '등에서 촉수가 자란다. 의외로 편하다.', '촉수 채찍|1.4|20|hits:3', '촉수 속박|1.0|30|stun@.6', '심연의 포옹|4.6|0|stun drain:.3'],
  dreamer: ['꿈의 땅 여행자', 3, 'mind', 'int', 'train inn', 'cthulhu', 'int+4 wil+3', '꿈속 세계를 자유롭게 오가는 자. 잠이 곧 수련이다.', '꿈의 칼|1.5|20|weak@.4:2', '자각몽|0|25|self dodge:2 heal:.2', '꿈속으로 끌어들이기|4.6|0|stun:2'],
  eldersign: ['옛 표식', 3, 'light', 'int', 'relic', 'cthulhu', 'wil+5 int+2', '옛것들이 넘지 못한다는 별 모양의 표식.', '표식 각인|1.4|20|seal@.5:2', '봉인의 별|0|30|self cleanse shield:.3', '옛것의 봉인|4.4|0|seal:3 bane:cosmic'],

  /* ── 헌터 웹툰 ── */
  system: ['시스템', 4, 'cosmic', 'mix', 'sys', 'gate', 'str+3 psy+3 int+3 spd+3', '[시스템] 플레이어로 선택되었습니다. 싸울 때마다 강해진다.', '퀘스트: 공격|1.6|20|', '스킬: 질주|0|20|self dodge:1 atk+:.3:3', '권능: 지배자의 손|5.0|0|stun'],
  shadowarmy: ['그림자 군단', 5, 'dark', 'int', 'sys pact', 'gate', 'int+7 str+3 hp+20', '쓰러뜨린 적의 그림자를 일으켜 군단을 만든다. 일어나라.', '그림자 병사|1.4|20|hits:3', '그림자 교환|0|25|self dodge:2 heal:.2', '군단 진격|5.6|0|hits:10'],
  regress: ['회귀', 4, 'space', 'int', 'past', 'gate', 'int+5 wil+5', '죽었다가 10년 전으로 돌아왔다. 앞으로 일어날 일을 안다.', '이미 본 공격|1.5|20|counter:1 crit+.3', '미래의 기억|0|25|self dodge:2 en+20', '회귀자의 일격|5.0|0|true exec'],
  pastlife: ['전생의 기억', 3, 'mind', 'mix', 'past', 'gate', 'str+3 int+3 wil+2', '전생에 대륙 최강의 마법검사였다. 그 기억이 돌아왔다.', '전생의 검술|1.6|20|bleed@.4:2', '마나 회로 개방|0|25|self atk+:.4:3 en+15', '대마검사 귀환|4.8|0|pierce hits:2'],
  manaburst: ['마나 폭주', 3, 'cosmic', 'psy', 'sys inn', 'gate', 'psy+5 hp+10', '각성 등급 측정기가 터졌다. 마나가 넘친다.', '마나탄|1.6|20|', '마나 과부하|2.6|40|sac:.06', '마나 대폭주|5.2|0|sac:.1 brk:2'],
  tanker: ['철벽 탱커', 2, 'earth', 'str', 'sys', 'gate', 'def+5 hp+20', 'S급 탱커의 고유 스킬. 도발하고 버틴다.', '방패 돌진|1.4|20|stun@.25', '도발과 철벽|0|25|self shield:.35 counter:2', '불굴의 성벽|4.2|0|foeatk'],
  saint: ['성녀의 손', 2, 'light', 'psy', 'sys', 'gate', 'wil+3 hp+20', '죽기 직전의 헌터도 살려 낸다는 힐러의 손.', '성광|1.3|20|bane:dark', '대회복|0|30|self heal:.45 cleanse', '부활의 빛|3.6|0|heal:.8'],
  demonsword: ['마검', 3, 'dark', 'str', 'sys relic', 'gate', 'str+5 spd+2', '던전 최하층에서 주운 검. 피를 마시면 강해진다.', '마검 베기|1.7|20|drain:.3', '피의 각성|0|20|self atk+:.5:3 sac:.06', '마검 해방|5.0|0|drain:.5'],
  manaarrow: ['마나 화살', 2, 'light', 'int', 'sys', 'gate', 'int+3 spd+2', '마나로 화살을 만들어 쏜다. 화살 살 돈이 굳었다.', '저격|1.6|20|crit+.3', '화살비|1.3|35|hits:5', '관통 마탄|4.6|0|pierce'],
  tamer: ['몬스터 조련', 2, 'nature', 'int', 'sys bond', 'gate', 'int+3 wil+2', '던전 몬스터를 길들여 동료로 삼는다.', '펫 돌격|1.5|20|bleed@.3:2', '펫의 보호|0|25|self shield:.3', '군주급 소환수|4.6|0|hits:3 stun@.4'],

  /* ── SF·사이버펑크 ── */
  cyborg: ['전투 의체', 2, 'tech', 'str', 'tech', 'cyber', 'str+3 def+2', '팔다리를 군용 의체로 바꿨다. 비 오는 날 관절이 쑤신다.', '의수 펀치|1.6|20|', '과부하 모드|0|25|self atk+:.4:3 sac:.04', '전 출력 방출|4.6|0|brk:2'],
  nanomachine: ['나노머신', 4, 'tech', 'int', 'tech', 'cyber', 'int+5 def+3 hp+20', '혈관 속 수십억 개의 나노머신이 상처를 막고 근육을 강화한다.', '나노 강화 타격|1.7|20|', '나노 수복|0|30|self heal:.4 def+:.3:2', '나노 폭주|5.0|0|true'],
  hacker: ['테크노패시', 3, 'tech', 'int', 'mut inn', 'cyber', 'int+5 spd+1', '기계의 목소리가 들린다. 모든 회로가 친구다.', '회로 장악|1.3|20|seal@.5:2', '방화벽|0|25|self shield:.3', '시스템 강탈|4.6|0|stun seal:3'],
  railgun: ['레일건 팔', 3, 'thunder', 'int', 'tech', 'cyber', 'int+4 str+2', '팔에 내장한 전자기 가속포. 동전이 탄알이다.', '전자기탄|1.7|20|pierce', '충전|0|20|self en+40 atk+:.3:2', '초전자포|5.2|0|pierce stun@.4'],
  cloak: ['광학 위장', 2, 'tech', 'int', 'tech', 'cyber', 'spd+3 int+2', '빛을 굴절시키는 위장막. 투명화의 과학 버전.', '기습|1.6|20|crit+.4', '재위장|0|20|self dodge:2', '암살 프로토콜|4.4|0|exec'],
  quantum: ['양자 도약', 4, 'space', 'int', 'tech', 'cyber', 'int+5 spd+4', '양자 터널로 공간을 건너뛴다. 가끔 두 군데에 동시에 있다.', '양자 중첩 타격|1.5|20|hits:2', '관측 회피|0|25|self dodge:3', '파동 붕괴|5.0|0|true'],
  aibond: ['인공지능 공생', 3, 'tech', 'int', 'bond', 'cyber', 'int+4 wil+2', '머릿속에 인공지능이 산다. 잔소리가 많다.', '전술 예측|1.4|20|crit+.4', '최적해 계산|0|25|self atk+:.35:3 dodge:1', '승률 100%|4.6|0|crit+1'],
  antimatter: ['반물질 코어', 5, 'cosmic', 'psy', 'tech mut', 'cyber', 'psy+8 hp+30', '심장 자리에 반물질 반응로가 있다. 감정이 격해지면 도시가 위험하다.', '쌍소멸 광선|2.0|25|true', '반물질 장벽|0|30|self shield:.45', '쌍소멸|6.4|0|true sac:.1'],

  /* ── 기타 혈통 ── */
  dragonheart: ['용의 심장', 4, 'fire', 'str', 'blood', 'gen', 'str+5 hp+50 def+2', '용의 혈족에게 가끔 나타나는 심장. 숨결이 불이 된다.', '용의 발톱|1.7|20|bleed@.4:2', '용의 숨결|2.4|40|burn:3', '용으로 변하다|5.4|0|burn:3 fear:2'],
  dragonroar: ['용의 포효', 3, 'wind', 'psy', 'blood train', 'gen', 'psy+4 wil+3', '용의 말로 외치면 바람과 땅이 따른다.', '힘의 외침|1.5|20|stun@.3', '불사의 외침|0|30|self def+:.4:2 cleanse', '하늘을 찢는 외침|4.8|0|stun brk:2'],
  mermaid: ['인어의 살', 3, 'water', 'psy', 'food', 'east', 'hp+40 wil+3', '인어의 살을 먹고 늙지 않는 몸이 되었다.', '물의 노래|1.4|20|stun@.25', '불로의 몸|0|30|self regen:.07:3 heal:.2', '팔백 년의 바다|4.2|0|heal:.5'],
  peachimm: ['선도의 기운', 3, 'nature', 'psy', 'food', 'east', 'hp+30 psy+3', '삼천 년에 한 번 열리는 선도 복숭아를 먹었다.', '선기 장타|1.5|20|', '불로장생|0|30|self heal:.4 regen:.05:3', '선계의 문|4.4|0|heal:.3 weak:2']
};

// 무능력자가 쓰는 인간의 기술
const HUMAN_KIT = { n: '인간의 기술', sk: ['급소 찌르기|1.5|20|crit+.3', '간파|0|20|self dodge:1 crit+.4 en+10'], u: '한계 돌파|4.8|0|true' };

const POWERS = {};
for (const [id, a] of Object.entries(POWERS_RAW)) {
  const sk = s => { const [n, m, c, ...fx] = s.split('|'); return { n, m: +m, c: +c, fx: (fx.join('|') || '').trim() }; };
  POWERS[id] = { id, n: a[0], r: a[1], e: a[2], t: a[3], src: a[4].split(' '), w: a[5], st: a[6], d: a[7], s1: sk(a[8]), s2: sk(a[9]), u: sk(a[10]) };
}
