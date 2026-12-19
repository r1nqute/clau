/* 각성 연대기 — 이야기의 이음매
   장마다 균열 너머로 가는 이유, 지배자가 지닌 혜성 조각, 그리고 한 생의 기록(이야기 탭) */
'use strict';

/* 1장: 진로에 따라 첫 균열에 들어가는 이유 */
const PATH_WHY = {
  hero: '히어로 학교의 첫 현장 실습. 교관이 균열 지도를 펼쳤다. "{city} 상공의 균열은 {realm}에 닿아 있다. 그 세계의 지배자가 혜성 조각을 쥐고 있다. 되찾아 와라."',
  hunter: '헌터 협회의 첫 토벌 의뢰. {city} 근처의 균열에서 괴물이 쏟아지고 있다. 근원은 {realm}의 지배자, 그리고 그 몸에 박힌 혜성 조각.',
  murim: '사부가 하산을 명했다. "균열 너머 {realm}에서 사람들이 울고 있다. 혜성 조각을 삼킨 자가 그 세계를 짓밟고 있지. 네 무공이 쓰일 때다."',
  lab: '연구소의 첫 현장 임무. 균열 너머 {realm}에서 강한 혜성 조각 반응이 잡혔다. 연구원이 덧붙였다. "조각은 지배자가 쥐고 있어. 순순히 내주진 않을 거야."',
  temple: '신전에 신탁이 내렸다. "별의 조각을 삼킨 자가 {realm:을를} 어둠으로 덮었다." 순례의 첫걸음이 정해졌다.',
  mage: '마법 학교의 졸업 과제가 내려왔다. 균열 너머 {realm}에서 별의 조각을 가져올 것. 돌아온 졸업생은 절반뿐이라는 소문이 돈다.',
  pirate: '첫 항해. 해도에 없는 바다 끝에서 균열이 {realm:으로} 열려 있었다. 소문의 보물은 붉게 빛나는 별 조각. 직감이 말한다. 저건 보물 이상이다.',
  free: '누구의 명령도 받지 않는다. 다만 {city} 하늘에 열린 균열이 {realm}에 닿아 있고, 그 너머에서 누군가 도와 달라고 외치고 있었다.'
};
const WHY_DEFAULT = '{city} 하늘에 균열이 열렸다. 그 너머는 {realm}. 혜성 조각을 삼킨 지배자가 이쪽 세계를 넘보고 있다.';
const SHARD_LORE = '당신이 태어난 밤, 혜성은 균열 너머 세계마다 붉은 조각을 떨어뜨렸다. 조각을 삼킨 자는 그 세계의 지배자가 되었다. 조각 하나하나가 혜성을 이 땅으로 끌어당기는 닻이다.';
const SHARD_N = { b: '부숨', a: '흡수', i: '관리국' };

/* 2~4장: 세계를 고를 때 보이는 단서. 만난 사람의 고향이 먼저 */
function realmLeads(ids) {
  const out = {}, used = new Set();
  for (const id of ids) {
    const cast = Object.keys(CAST).find(c => CAST[c].home === id && S.rel[c] && S.rel[c].s && !S.rel[c].dead && !used.has(c));
    if (cast) { used.add(cast); out[id] = { who: cast, t: `${whoShort(cast)}의 고향이다. "조각의 기운이 짙어졌어. 내 세계를 같이 지켜 줘."` }; continue; }
    const x = (S.npcs || []).find(n => COUNTRIES[n.nat].home === id && S.rel[n.id] && S.rel[n.id].b >= 2 && !n.cult && !used.has(n.id));
    if (x) { used.add(x.id); out[id] = { who: x.id, t: `${x.n}의 고향 세계. 그곳 사람들이 지배자에게 시달린다는 소식을 보내왔다.` }; }
  }
  const pool = shuffle([
    S.flags.irb ? '관리국 관측소가 이 세계에서 강한 조각 반응을 잡았다. 정식 의뢰가 들어왔다.' : '이 세계에서 강한 조각 반응이 잡혔다는 소문이 능력자들 사이에 돌고 있다.',
    S.rel.olga && S.rel.olga.s && !S.rel.olga.dead ? '올가의 쪽지: "여기. 조각이 있다. 서둘러."' : '낡은 균열 지도에 누군가 붉은 동그라미를 쳐 두었다.',
    '혜성교 사도들이 이 세계로 들어가는 것을 봤다는 목격담이 있다.',
    '꿈속에서 이 세계의 하늘을 보았다. 붉은 별 하나가 박혀 있었다.',
    '이 세계에서 도망쳐 온 사람들이 도움을 청하고 있다.'
  ]);
  for (const id of ids) if (!out[id]) out[id] = { t: pool.shift() };
  return out;
}

/* 지배자를 쓰러뜨린 뒤: 조각을 어떻게 할 것인가. 선택은 마지막 싸움에 이어진다 */
evs({
  i_shard: {
    t: '혜성 조각', img: 'b_shard', sc: { bg: '@realm', item: ['gem', '#ff4a4a'] },
    x: '{boss:이가} 쓰러진 자리에 주먹만 한 붉은 조각이 남았다. {shardn} 혜성 조각. 아직 뜨겁게 맥박치고 있다. 귀를 기울이면 아주 먼 곳의 숨소리가 들린다. 하늘의 혜성이 조각을 부르고 있다.',
    o: [
      { l: '조각을 부순다', d: '혜성을 붙잡는 닻이 하나 사라진다. 마지막 싸움에서 그것이 약해진다', e: 'shard:b kar+2', x: '당신은 조각을 바닥에 내려놓고 온 힘을 다해 내리쳤다. 유리가 깨지는 소리와 함께 붉은 빛이 흩어졌다. 하늘 어딘가에서, 무언가가 아주 조금 움츠러들었다.' },
      { l: '조각을 흡수한다', d: '지금 바로 강해진다. 하지만 조각은 원래 주인을 기억한다', e: 'shard:a all+2 hp+20', x: '조각을 쥐자 그것이 손바닥으로 녹아들었다. 뜨거운 힘이 혈관을 타고 번진다. 그날 밤 꿈에서, 누군가 아주 다정하게 당신의 이름을 불렀다.' },
      { l: '관리국에 넘긴다', d: '보상을 받는다. 관리국은 조각을 모아 무언가를 만들고 있다', q: 'fl:irb', e: 'shard:i gold+150 fame+5', x: '관리국 회수반이 조각을 납 상자에 담아 갔다. "협조에 감사드립니다. 조각은 결계 연구에 쓰입니다." 담당자는 그 이상은 말해 주지 않았다.' },
      { l: '관리국에 판다', d: '돈을 받는다. 관리국은 조각을 모아 무언가를 만들고 있다', q: '!fl:irb', e: 'shard:i gold+180 fame+2', x: '등록하지 않은 능력자에게도 관리국은 값을 후하게 쳐 주었다. "출처는 묻지 않겠습니다." 담당자가 납 상자를 닫으며 말했다. "어차피 곧 다 쓰일 테니까요."' }
    ]
  }
});

/* 마지막 두 싸움에 조각이 남긴 흔적 */
function shardsOf() { return Object.assign({ b: 0, a: 0, i: 0 }, S.shards || {}); }
function heraldMods() {
  const s = shardsOf(), o = { hpMul: 1.15, atkMul: 1.1 }; // 전령은 마지막 관문: 4장의 지배자보다 버거워야 한다
  if (s.i) { o.hpMul *= 1 - .07 * s.i; o.intro = `관리국이 모은 혜성 조각 ${s.i}개로 결계를 펼쳤다. 전령의 몸이 무겁게 가라앉는다.`; }
  return o;
}
function cosmicMods() {
  const s = shardsOf(), o = {}, t = [];
  if (s.b) { o.hpMul = 1 - .06 * s.b; t.push(`부서진 조각 ${s.b}개만큼 그것의 몸에 금이 가 있다.`); }
  if (s.a) { o.atkMul = 1 + .05 * s.a; t.push('당신 안의 조각들이 원래 주인을 알아보고 떨린다. 그것의 공격이 당신을 더 쉽게 찾는다.'); }
  if (t.length) o.intro = t.join(' ');
  return o;
}

/* 한 생의 기록 */
const JR_MAX = 90;
function jr(t, k = 'ev') {
  if (!S) return;
  const J = S.jr || (S.jr = []);
  if (J.length && J[J.length - 1].t === t) return;
  J.push({ a: S.age, t, k });
  if (J.length > JR_MAX) J.splice(1, J.length - JR_MAX); // 첫 줄(탄생)은 남긴다
}
// 기록할 만한 이야기: 큰 줄기 사건, 주요 인물 이야기
function jrKind(id) { return /^(s_|i_|t_path|c_comet|c_first|c_nopower)/.test(id) ? 'main' : 'ev'; }
function jrWorthy(id) { return !!id && /^(s_|i_|n_|c_first|c_nopower|c_comet|t_path|t_rival|t_friend|h_)/.test(id) && id !== 'h_train' && id !== 'i_shard'; }
