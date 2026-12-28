// 숫자와 글감이 모두 여기 있다. 난이도를 고칠 때는 이 파일만 보면 된다.
// 기획서에 적힌 값은 (기획)이라고 표시했다. 나머지는 자동 대전으로 맞춘 값이다.

export const VERSION = 1;

// ── 속성 여섯 가지 (기획) ───────────────────────────────
export const EL = ['fire', 'water', 'wind', 'earth', 'light', 'sound'];
export const EL_KO = { fire: '불', water: '물', wind: '바람', earth: '땅', light: '빛', sound: '소리' };
// 안료 빛깔. 카드 도장과 주문 연출에만 쓴다.
export const EL_HEX = {
  fire: '#d8432a', water: '#2f5fa8', wind: '#1f8f86', earth: '#a8702a', light: '#d99a12', sound: '#8a3f8f',
};

// ── 주문 예산 (기획) ────────────────────────────────────
export const RULES = {
  maxLen: 40,          // 문장 길이
  costPoint: 6,        // 예산 = 비용 × 6 + 창의성 × 2
  sparkPoint: 2,
  price: { dmg: 1, block: 1, heal: 2, burn: 2, slow: 4, hush: 8 },
  hp: 60, mana: 4, hand: 4,
  weak: 1.5, resist: 0.5,
  slow: 0.25,          // 둔화 한 겹은 적의 다음 공격 한 번을 25% 줄인다
  banned: 0.5,         // 침묵의 왕이 금지한 낱말이 든 카드
  restHeal: 0.3, restBudget: 4,
  coop: 1.75,          // 둘이 오를 때 적의 체력
  both: { base: 24, spark: 4, bond: 4 }, // 합체 주문의 예산 = 24 + 창의성 × 4 + 궁합 × 4
  timeout: 8000,       // 해석이 이보다 늦으면 내장 사전
  calls: { spell: 7, improv: 7, boss: 6, event: 2, ending: 1 }, // 합계 23
  burnMax: 10,         // 화상 중첩 한도 (기획에 없던 값: 한도가 없으면 화상 덱만 살아남는다)
  sideSplit: [[1], [0.55, 0.45], [0.45, 0.3, 0.25]], // 효과가 여럿일 때 예산을 나누는 비율
};

export const FX = ['dmg', 'block', 'heal', 'burn', 'slow', 'hush'];
export const FX_KO = { dmg: '피해', block: '방어', heal: '회복', burn: '화상', slow: '둔화', hush: '침묵' };
export const FX_HELP = {
  dmg: '적의 체력을 깎는다',
  block: '다음 적 공격을 막는다. 다음 내 차례에 사라진다',
  heal: '내 체력을 채운다',
  burn: '턴이 끝날 때 쌓인 만큼 피해를 주고 1 줄어든다. 10까지 쌓인다',
  slow: '적의 다음 공격 한 번이 25% 약해진다',
  hush: '적의 특수 행동을 이번 턴 동안 막는다',
};

// ── 층 (기획) ──────────────────────────────────────────
export const FLOORS = ['battle', 'battle', 'event', 'battle', 'boss', 'battle', 'event', 'battle', 'rest', 'boss'];
export const FLOOR_KO = { battle: '전투', event: '이벤트', boss: '보스', rest: '휴식' };

// ── 남아 있던 낱말 일곱 개 = 기본 카드 (기획: 7장) ───────
export const BASICS = [
  { name: '불', el: 'fire', fx: ['dmg'] },
  { name: '비', el: 'water', fx: ['dmg'] },
  { name: '돌', el: 'earth', fx: ['dmg'] },
  { name: '북', el: 'sound', fx: ['dmg'] },
  { name: '벽', el: 'earth', fx: ['block'] },
  { name: '품', el: 'light', fx: ['block'] },
  { name: '숨', el: 'wind', fx: ['block'] },
];

// ── 적 ────────────────────────────────────────────────
// 행동 하나: dmg 한 번 피해, hits 횟수, sp 특수(침묵으로 막힌다), v 특수의 크기
// 층이 오르면 공격이 grow 만큼씩 세진다.
export const FOES = {
  slime: {
    ko: '먹물 슬라임', hp: 30, weak: 'fire', resist: null, floors: [1, 2, 4],
    trait: '맞을 때마다 약점이 다음 속성으로 바뀐다',
    tip: '약점은 불→물→바람→땅→빛→소리 차례로 돈다. 침묵시키면 바뀌지 않는다.',
    grow: 0.7,
    moves: [
      { ko: '덮치기', dmg: 10 },
      { ko: '먹물 튀기기', dmg: 5, hits: 2 },
      { ko: '뭉치기', dmg: 6, sp: 'guard', v: 6 },
    ],
  },
  knight: {
    ko: '종이 기사', hp: 40, weak: 'fire', resist: 'wind', floors: [1, 2, 4],
    trait: '두 턴마다 종이 방패를 접는다',
    tip: '불에 약하다. 방패를 접기 전에 몰아치거나, 침묵으로 접지 못하게 한다.',
    grow: 0.7,
    moves: [
      { ko: '내지르기', dmg: 12 },
      { ko: '방패 접기', dmg: 6, sp: 'guard', v: 10 },
    ],
  },
  swarm: {
    ko: '활자 떼', hp: 55, weak: 'wind', resist: 'sound', floors: [6, 8],
    trait: '약한 공격을 여러 번 한다',
    tip: '바람에 흩어진다. 판을 짜면 공격 횟수가 늘어난다.',
    grow: 0,
    moves: [
      { ko: '쪼아 대기', dmg: 4, hits: 4 },
      { ko: '쏟아지기', dmg: 3, hits: 6 },
      { ko: '판 짜기', dmg: 4, hits: 2, sp: 'swell', v: 1 },
    ],
  },
  monk: {
    ko: '지우개 수도사', hp: 65, weak: 'light', resist: 'earth', floors: [6, 8],
    trait: '손패 1장을 골라 이 전투 동안 지운다',
    tip: '지우려는 카드에 표시가 뜬다. 그 카드를 먼저 쓰면 헛손질한다.',
    grow: 0.4,
    moves: [
      { ko: '문지르기', dmg: 13 },
      { ko: '지우기', dmg: 8, sp: 'erase' },
      { ko: '겹쳐 문지르기', dmg: 7, hits: 2 },
      { ko: '지우기', dmg: 8, sp: 'erase' },
    ],
  },
  echo: {
    ko: '메아리', hp: 90, weak: 'earth', resist: 'sound', boss: true, floors: [5],
    trait: '내가 마지막에 쓴 주문을 따라 한다',
    tip: '되울림 차례에는 마지막에 무엇을 쓸지 골라야 한다. 흙은 소리를 삼킨다.',
    grow: 0,
    moves: [
      { ko: '산울림', dmg: 13 },
      { ko: '되울림', dmg: 4, sp: 'copy', v: 1 },
      { ko: '겹산울림', dmg: 7, hits: 2 },
      { ko: '되울림', dmg: 4, sp: 'copy', v: 1 },
    ],
    // 체력이 절반 아래면 때리면서 따라 한다
    moves2: [
      { ko: '큰 산울림', dmg: 15 },
      { ko: '겹되울림', dmg: 7, sp: 'copy', v: 1 },
    ],
  },
  king: {
    ko: '침묵의 왕', hp: 160, weak: 'sound', resist: 'light', boss: true, floors: [10],
    trait: '내가 가장 자주 쓴 낱말 3개를 금지한다. 그 낱말이 든 카드는 위력이 절반이 된다',
    tip: '왕을 침묵시키면 그 턴 동안은 금지가 풀린다. 소리에 약하다.',
    grow: 0,
    moves: [
      { ko: '손을 얹는다', dmg: 10 },
      { ko: '고요를 내린다', dmg: 5, sp: 'quiet', v: 8 },
      { ko: '이름을 지운다', dmg: 4, hits: 3 },
    ],
    moves2: [
      { ko: '삼킨 말을 토한다', dmg: 5, hits: 3 },
      { ko: '고요를 내린다', dmg: 5, sp: 'quiet', v: 9 },
      { ko: '모두 덮는다', dmg: 15 },
    ],
  },
};
export const SP_KO = {
  guard: '방어막', swell: '공격 횟수 늘리기', erase: '카드 지우기', copy: '따라 하기', quiet: '방어막, 다음 턴 카드 1장 덜 뽑기',
};
// 오래 끌면 적이 거세진다. 이 턴이 지나면 턴마다 피해 +2.
export const RAGE = { normal: 8, boss: 12, add: 2 };

// ── 이벤트 결과 수치 (기획: 수치는 코드가 정한다) ─────────
export const EVENT = {
  safe: { heal: 10 },
  gamble: { odds: 0.55, good: { budget: 6 }, bad: { hp: -9 } },
  offer: { hp: -8, budget: 6 },
};

// ── 점수 ──────────────────────────────────────────────
export const SCORE = { floor: 100, win: 600, hp: 6, spark: 25, turn: -3 };

// ── 카드 그림 소재 ─────────────────────────────────────
// Claude와 내장 사전은 이 가운데 하나를 고른다. 그림은 motif.js가 붓으로 그린다.
export const MOTIFS = {
  moon: '달', sun: '해', star: '별', cloud: '구름', rain: '비', snow: '눈', bolt: '번개', wave: '파도',
  mountain: '산', tree: '나무', blossom: '꽃', leaf: '잎', bamboo: '대나무', flame: '불꽃', candle: '촛불',
  bell: '종', drum: '북', book: '책', brush: '붓', sword: '칼', arrow: '화살', door: '문', window: '창문',
  umbrella: '우산', boat: '배', bird: '새', butterfly: '나비', fish: '물고기', cat: '고양이', beast: '짐승',
  dragon: '용', web: '거미줄', eye: '눈', hand: '손', heart: '심장', person: '사람', house: '집', key: '열쇠',
  mirror: '거울', clock: '시계', road: '길', cup: '그릇', stone: '돌', whirl: '회오리', kite: '연', note: '노래',
  mouth: '입', knot: '매듭', feather: '깃털', crown: '왕관', skull: '해골', sprout: '새싹', river: '강', screen: '화면',
};

// ── 글감 뽑기: 막막할 때 세 낱말을 뽑아 준다 ───────────────
export const SEEDS = {
  when: ['새벽', '첫눈 오는 날', '점심시간', '막차 시간', '장마', '일요일 밤', '시험 전날', '한여름 정오', '노을 질 때', '방학 마지막 날', '불 꺼진 뒤', '안개 낀 아침'],
  what: ['우산', '단추', '냉장고', '이어폰', '할머니의 국', '고양이 하품', '우체통', '젖은 양말', '자판기', '피아노 건반', '모래시계', '빈 의자', '가로등', '종이배', '분필', '창틀의 먼지', '귤껍질', '낡은 지도', '손톱달', '젓가락'],
  verb: ['접힌다', '돌아온다', '새어 나온다', '문을 두드린다', '이름을 부른다', '무너진다', '잠든다', '번진다', '매듭을 푼다', '숨을 참는다', '줄을 선다', '거꾸로 흐른다', '웃음을 참는다', '금이 간다'],
};
// 오늘의 탑 글감: 날짜마다 하나. 이 낱말이 든 문장은 창의성 +1 (한도 3).
export const DAILY_WORDS = ['우산', '열쇠', '달', '편지', '양말', '바다', '시계', '고양이', '계단', '귤', '거울', '기차', '그림자', '이불', '종이', '유리', '숲', '전화', '비누', '의자', '먼지', '단추', '창문', '국', '지도', '나비', '못', '가위', '눈사람', '라디오', '우체통', '별'];

export const INTRO = [
  '어느 아침, 도시에서 말이 사라졌다.',
  '간판도, 이름도, 인사도.',
  '탑 꼭대기에 사는 왕이 전부 먹어 버렸다.',
  '남은 낱말은 일곱 개.',
  '나머지는 네가 써야 한다.',
];
