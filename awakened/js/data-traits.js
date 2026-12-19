/* 각성 연대기 — 능력의 특색
   같은 '화염 조종'이라도 어떤 길로 얻었는지, 함께 가진 능력이 무엇인지에 따라 싸우는 방식이 달라진다.
   EL_TRAIT: 원소 특성(그 원소의 기술을 쓸 때) · ROUTE_TRAIT: 얻은 길의 특성(그 능력의 기술을 쓸 때)
   COMBOS: 원소 공명(가진 능력의 원소 조합) · AFF: 상성(공격 원소 → 잘 듣는 상대 원소) */
'use strict';

const EL_TRAIT = {
  fire: { n: '연소', d: '화상 입은 적에게 더 큰 피해를 준다' },
  ice: { n: '냉기', d: '공격이 냉기를 남긴다. 냉기가 세 번 쌓이면 적이 얼어붙는다' },
  thunder: { n: '전하', d: '번개 기술을 이어서 쓸수록 위력이 오른다 (세 단계까지)' },
  water: { n: '흐름', d: '기술을 쓸 때마다 체력을 조금 회복한다' },
  wind: { n: '순풍', d: '기술을 쓰면 가끔 바람이 다음 공격을 흘려 낸다' },
  earth: { n: '견고', d: '기술을 쓸 때마다 얇은 바위 보호막이 생긴다' },
  nature: { n: '생장', d: '기술을 쓰면 잠시 상처가 저절로 아문다' },
  light: { n: '광휘', d: '치명타가 조금 더 자주 터지고, 터질 때 빛이 상처를 메운다' },
  dark: { n: '잠식', d: '준 피해의 일부를 빨아들여 체력으로 바꾼다' },
  mind: { n: '정신 압박', d: '가끔 적의 정신을 흔들어 약화시킨다' },
  space: { n: '차원 베기', d: '보호막과 분신을 무시하고, 피할 수 없는 공격이 된다' },
  cosmic: { n: '중력', d: '상대의 덩치가 클수록 더 아픈 중력 피해를 더한다' },
  tech: { n: '분석', d: '같은 적을 공격할수록 약점이 분석되어 위력이 오른다 (다섯 단계까지)' },
  phys: { n: '단련', d: '치명타가 더 자주, 더 아프게 터진다' }
};

const ROUTE_TRAIT = {
  inn: { n: '타고난 감각', d: '태어날 때부터 몸에 익은 힘. 기술에 드는 에너지가 줄어든다' },
  fruit: { n: '열매의 몸', d: '위력이 크지만, 물의 존재 앞에서는 힘이 빠진다' },
  tech: { n: '장비', d: '전투를 에너지가 찬 상태로 시작한다' },
  div: { n: '가호', d: '체력이 절반 아래일 때 쓰면 신의 가호가 상처를 메운다' },
  pact: { n: '계약 조건', d: '약해진 적의 숨통을 끊을 때 훨씬 강해진다' },
  relic: { n: '각인', d: '전투에서 이 능력을 처음 쓰면 반드시 치명타가 터진다' },
  train: { n: '숙련', d: '숙련이 오를수록 다른 길로 얻은 능력보다 더 강해진다' },
  mut: { n: '불안정', d: '위력이 들쭉날쭉하다. 평균은 조금 더 높다' },
  bond: { n: '함께하는 힘', d: '함께 싸우는 동료가 많을수록 강해진다' },
  inh: { n: '이어받은 기억', d: '앞서 이 힘을 쓴 이들의 기억이 리미트를 빨리 채운다' },
  stone: { n: '원초의 공명', d: '위력이 크고, 우주적 존재와 그 전령에게 특히 강하다' },
  sys: { n: '레벨 업', d: '한 전투에서 쓸 때마다 강해진다 (다섯 단계까지)' },
  past: { n: '회귀자의 기억', d: '전투마다 한 번, 쓰러질 일격을 되감는다' },
  blood: { n: '피의 각성', d: '체력이 낮을수록 피가 끓어 강해진다' },
  food: { n: '든든함', d: '전투를 시작할 때 체력을 조금 회복한다' },
  steal: { n: '빼앗은 힘', d: '가끔 적의 강화를 하나 빼앗는다' },
  curse: { n: '저주 전염', d: '적에게 저주를 옮기지만, 내 몸도 조금 갉아먹는다' },
  dream: { n: '몽중', d: '전투를 시작할 때 한 번은 공격을 흘려 낸다' },
  graft: { n: '거부 반응', d: '위력이 강하지만, 가끔 몸이 힘을 거부해 에너지가 샌다' }
};

// 원소 공명: has(원소 목록) → 켜진다
const COMBOS = [
  { id: 'pure', n: '순수한 원소', d: '같은 원소의 능력이 둘 이상이면 그 원소의 기술이 더 강해진다', test: els => Object.values(els).some(n => n >= 2) },
  { id: 'firestorm', n: '열풍', d: '불과 바람: 화상이 한 차례 더 오래, 더 뜨겁게 탄다', test: els => els.fire && els.wind },
  { id: 'shock', n: '감전', d: '물과 번개: 번개 기술이 적을 더 자주 기절시킨다', test: els => els.water && els.thunder },
  { id: 'permafrost', n: '영구 동토', d: '얼음과 물: 냉기가 두 배로 쌓인다', test: els => els.ice && els.water },
  { id: 'breath', n: '대지의 숨결', d: '대지와 자연: 전투를 시작하면 몇 차례 동안 상처가 아문다', test: els => els.earth && els.nature },
  { id: 'twilight', n: '황혼', d: '빛과 어둠: 치명타가 더 자주 터진다', test: els => els.light && els.dark },
  { id: 'thermal', n: '온도차', d: '불과 얼음: 얼어붙은 적에게 불을, 불타는 적에게 얼음을 쓰면 크게 터진다', test: els => els.fire && els.ice },
  { id: 'horizon', n: '사건의 지평', d: '정신과 시공: 차례마다 에너지가 더 많이 돌아온다', test: els => els.mind && els.space },
  { id: 'overcharge', n: '과충전', d: '기술과 번개: 전투를 에너지가 넘치는 상태로 시작한다', test: els => els.tech && els.thunder },
  { id: 'stardust', n: '별의 잔해', d: '우주와 빛·어둠·시공 가운데 하나: 공격할 때 리미트가 더 빨리 찬다', test: els => els.cosmic && (els.light || els.dark || els.space) }
];

// 상성: 공격 원소 → 잘 듣는 상대. 같은 자연 원소끼리는 잘 듣지 않는다
const AFF = {
  fire: ['ice', 'nature'], ice: ['wind', 'water'], water: ['fire', 'earth'], thunder: ['water', 'tech', 'wind'],
  earth: ['thunder', 'fire'], wind: ['earth', 'nature'], nature: ['water', 'earth'], light: ['dark'], dark: ['mind', 'light'],
  mind: ['phys'], space: ['cosmic', 'tech'], cosmic: ['mind', 'space'], tech: ['phys', 'ice'], phys: []
};
const AFF_SAME = ['fire', 'ice', 'water', 'thunder', 'earth', 'wind', 'nature'];
// 1.3 잘 듣는다 · 0.85 잘 듣지 않는다 · 1 보통
function affMul(atkEl, defEl) {
  if (!atkEl || !defEl) return 1;
  if ((AFF[atkEl] || []).includes(defEl)) return 1.3;
  if ((AFF[defEl] || []).includes(atkEl) && !(AFF[atkEl] || []).includes(defEl)) return .85;
  if (atkEl === defEl && AFF_SAME.includes(atkEl)) return .85;
  return 1;
}
function elCounts(pwList) {
  const els = {};
  for (const p of pwList || []) { const P = POWERS[p.id]; if (P) els[P.e] = (els[P.e] || 0) + 1; }
  return els;
}
function activeCombos(pwList) { const els = elCounts(pwList); return COMBOS.filter(c => c.test(els)); }
