'use strict';
// 숫자와 설정. 계산식은 기획서의 값을 그대로 쓰고, 줄인 곳은 TUNE에 모아 두었다.
const TUNE = { mobHp: .62, bossHp: { doll: .5, deer: .62, mask: 1, clock: 1.1, guardian: 1.4, heart: 1 }, mobExp: 3, mobGold: 5 };
const stdAtk = l => 20 * 1.045 ** (l - 1);
const mobHp = l => stdAtk(l) * 1.5 * 2.5 * TUNE.mobHp;
const mobExp = l => (10 + 4 * l) * TUNE.mobExp;
const needExp = l => (10 + 4 * l) * (40 + 6 * l);
const mobGold = l => (5 + l) * TUNE.mobGold;
const baseHp = l => 200 * 1.045 ** (l - 1);
const enhCost = l => Math.round(50 * l / 10) * 10 + 50;
const ENH = [[1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [.7, 3], [.5, 4], [.4, 5], [.3, 6], [.2, 8]];
const SLOTS = { weapon: '무기', helm: '투구', armor: '갑옷', glove: '장갑', boot: '신발' };
const GRADES = [{ n: '일반', c: '#c9c4b8', f: .9 }, { n: '희귀', c: '#6fb7ff', f: 1 }, { n: '유일', c: '#c78bff', f: 1 }, { n: '전설', c: '#ffc23d', f: 1 }];
const ATKW = { weapon: .5, glove: .2, helm: .1, armor: .1, boot: .1 }, HPW = { armor: .4, helm: .25, boot: .25, glove: .05, weapon: .05 };
const TIERN = ['새벽빛', '유리결', '모래달', '태엽서리', '대성당', '울림석'];
const actOf = l => l >= 90 ? 5 : l >= 75 ? 4 : l >= 55 ? 3 : l >= 35 ? 2 : l >= 15 ? 1 : 0;
const ACTLV = [[1, 15], [15, 35], [35, 55], [55, 75], [75, 90], [90, 100]];

// 직업 --------------------------------------------------------------
// k: arc 앞을 벤다 / proj 쏜다 / zone 자리에 여러 번 / rain 하늘에서 / dash 돌진 / rune / det / buff / heal / ult
const CLASSES = {
  novice: { n: '빈 그릇', spr: 'h_novice', hp: 1, w: 'i_sword', atk: { k: 'arc', r: 86, h: 74, m: .74, cd: .46, fx: 'fx_slash', c: '#fff2b0' }, col: '#fff2b0', sk: [] },
  knight: {
    n: '종검사', role: '근접 · 버티기', spr: 'h_knight', hp: 1.3, w: 'i_sword', col: '#ffd45e', pw: 1.12, tip: '맞울림이나 종 방패로 막은 피해를 모았다가 다음 공격에 얹는다.', t2: '종탑의 기사', t3: '만종의 수호자',
    atk: { k: 'arc', r: 102, h: 82, m: .8, cd: .48, fx: 'fx_slash', c: '#ffe08a' },
    sk: [
      { n: '종베기', d: '크게 세 번 베어 올린다.', k: 'arc', r: 150, h: 110, m: .85, hits: 3, cd: 4, fx: 'fx_slash', c: '#ffe08a', lunge: 160 },
      { n: '종 방패', d: '2.5초 동안 모든 피해를 막고, 막은 만큼 다음 공격이 세진다.', k: 'buff', b: 'shield', dur: 2.5, cd: 10, fx: 'fx_bell', c: '#ffd45e' },
      { n: '울림 돌진', d: '종소리를 두르고 돌진해 모두 꿰뚫는다.', k: 'dash', dist: 330, m: 2.1, cd: 6, fx: 'fx_slash', c: '#9fd8ff' },
      { n: '대종 낙하', d: '하늘에서 커다란 종이 떨어진다.', k: 'zone', at: 170, w: 260, h: 240, m: 1.05, hits: 4, gap: .13, cd: 9, fx: 'fx_bell', drop: 1, c: '#ffd45e', shake: 9 },
      { n: '종의 맹세', d: '12초 동안 화력 12% 증가, 받는 피해 30% 감소.', k: 'buff', b: 'atk', dur: 12, v: .12, def: .3, cd: 24, fx: 'fx_holy', c: '#ffe9a8' },
      { n: '만종', d: '필살기. 다섯 종이 한꺼번에 울려 화면 전체를 뒤흔든다.', k: 'ult', m: 1.35, hits: 14, cd: 55, fx: 'fx_bell', c: '#ffd45e' }]
  },
  archer: {
    n: '바람궁수', role: '원거리 · 꾸준함', spr: 'h_archer', hp: .9, w: 'i_bow', col: '#7df0b0', pw: .96, tip: '움직이면서 쏠수록 화살이 빨라진다. (최대 5단계)', t2: '돌풍의 사수', t3: '바람새의 주인',
    atk: { k: 'proj', sp: 780, range: 430, m: .74, cd: .46, fx: 'fx_arrow', c: '#8affc0', w: 74 },
    sk: [
      { n: '세 갈래 화살', d: '부채꼴로 화살 다섯 대를 쏜다.', k: 'proj', num: 5, spread: .13, sp: 820, range: 460, m: .62, pierce: 1, cd: 4, fx: 'fx_arrow', c: '#8affc0', w: 86 },
      { n: '회오리 걸음', d: '뒤로 물러나며 회오리를 남긴다.', k: 'zone', at: 60, w: 170, h: 190, m: .5, hits: 5, gap: .14, back: 230, cd: 7, fx: 'fx_wind', c: '#8affc0' },
      { n: '돌풍 화살비', d: '넓은 곳에 화살비가 쏟아진다.', k: 'rain', w: 480, num: 14, m: .5, cd: 9, fx: 'fx_arrow', c: '#a8ffd0', rot: 1.35 },
      { n: '매의 눈', d: '12초 동안 화력 14%, 이동 속도 20% 증가.', k: 'buff', b: 'atk', dur: 12, v: .14, spd: .2, cd: 24, fx: 'fx_wind', c: '#8affc0' },
      { n: '폭풍 관통', d: '모든 것을 꿰뚫는 거대한 화살.', k: 'proj', num: 1, sp: 1100, range: 900, m: 3.6, pierce: 1, cd: 11, fx: 'fx_arrow', c: '#b8ffe0', w: 300, h: 110, shake: 7 },
      { n: '바람새', d: '필살기. 거대한 바람새가 화면을 가로지른다.', k: 'ult', m: 1.3, hits: 14, cd: 55, fx: 'fx_phoenix', c: '#7df0b0' }]
  },
  mage: {
    n: '성문술사', role: '마법 · 넓은 범위', spr: 'h_mage', hp: .8, w: 'i_staff', col: '#c79bff', pw: 1.04, tip: '바닥에 문장을 새겨 두었다가 한꺼번에 터뜨린다.', t2: '별문의 술사', t3: '성좌를 여는 자',
    atk: { k: 'proj', sp: 560, range: 360, m: .8, cd: .5, fx: 'orb', c: '#c79bff', w: 34, aoe: 70 },
    sk: [
      { n: '문장 새기기', d: '발밑에 문장을 새긴다. 다섯 개까지. 밟은 적은 조금씩 다친다.', k: 'rune', m: .3, cd: 1.1, fx: 'fx_circle', c: '#c79bff' },
      { n: '문장 폭발', d: '새겨 둔 문장을 모두 터뜨린다. 많을수록 화려하다.', k: 'det', m: 1.75, r: 130, cd: 5, fx: 'fx_boom', c: '#e0a8ff', shake: 7 },
      { n: '별무리', d: '적들의 머리 위로 별이 떨어진다.', k: 'rain', w: 520, num: 12, m: .6, cd: 8, fx: 'fx_boom', c: '#ffd9ff', star: 1 },
      { n: '서리 문장', d: '얼음 가시가 솟아 적을 느리게 한다.', k: 'zone', at: 150, w: 340, h: 150, m: .62, hits: 5, gap: .13, slow: 3, cd: 9, fx: 'fx_ice', c: '#a8ecff' },
      { n: '마력 순환', d: '12초 동안 화력 12% 증가, 기술 재사용이 25% 빨라진다.', k: 'buff', b: 'atk', dur: 12, v: .12, haste: .25, cd: 26, fx: 'fx_circle', c: '#c79bff' },
      { n: '성좌 개문', d: '필살기. 하늘에 문장이 열리고 별이 쏟아진다.', k: 'ult', m: 1.35, hits: 14, cd: 55, fx: 'fx_boom', c: '#c79bff' }]
  },
  drum: {
    n: '그림자북', role: '근접 · 순간 폭딜', spr: 'h_drum', hp: .85, w: 'i_drum', col: '#ff6a7a', pw: 1.18, tip: '박자에 맞춘 네 번째 공격이 두 배 넘게 들어간다.', t2: '붉은 장단', t3: '천둥을 치는 그림자',
    atk: { k: 'arc', r: 84, h: 72, m: .4, hits: 2, cd: .44, fx: 'fx_slashb', c: '#ff8a90' },
    sk: [
      { n: '쌍북 난타', d: '빠르게 여섯 번 두드린다.', k: 'arc', r: 120, h: 90, m: .46, hits: 6, cd: 4, fx: 'fx_slashb', c: '#ff8a90', lunge: 90 },
      { n: '그림자 걸음', d: '적을 통과해 뒤로 돌아간다. 잠깐 무적.', k: 'dash', dist: 260, m: 1.7, cd: 5, fx: 'fx_slashb', c: '#d08aff' },
      { n: '붉은 파문', d: '북소리가 둥글게 퍼진다.', k: 'zone', at: 0, w: 380, h: 220, m: .72, hits: 5, gap: .12, cd: 8, fx: 'fx_drum', c: '#ff6a7a', shake: 5 },
      { n: '그림자 분신', d: '12초 동안 분신이 함께 때려 화력 16% 증가.', k: 'buff', b: 'atk', dur: 12, v: .16, clone: 1, cd: 25, fx: 'fx_fire', c: '#b07aff' },
      { n: '천고 내려치기', d: '뛰어올라 북을 내려친다.', k: 'zone', at: 90, w: 300, h: 200, m: 3.4, hits: 1, gap: .1, cd: 10, fx: 'fx_drum', c: '#ff6a7a', shake: 13, hop: 1 },
      { n: '천둥북', d: '필살기. 붉은 천둥이 박자마다 떨어진다.', k: 'ult', m: 1.45, hits: 14, cd: 55, fx: 'fx_drum', c: '#ff6a7a' }]
  },
  priest: {
    n: '울림사제', role: '회복 · 강화', spr: 'h_priest', hp: 1, w: 'i_bell', col: '#a8e0ff', pw: .984, tip: '박자에 맞춰 치유하면 회복량이 크게 늘어난다. 혼자일 때 화력 20% 보너스.', t2: '새벽 성가대장', t3: '여명을 울리는 이',
    atk: { k: 'proj', sp: 620, range: 340, m: .78, cd: .48, fx: 'orb', c: '#ffe9a8', w: 32, aoe: 60 },
    sk: [
      { n: '울림 파동', d: '종소리가 둘레로 퍼진다.', k: 'zone', at: 0, w: 340, h: 200, m: .7, hits: 3, gap: .14, cd: 4, fx: 'fx_bell', c: '#ffe9a8' },
      { n: '치유의 박자', d: '체력 25% 회복. 박자에 맞추면 45%.', k: 'heal', v: .25, v2: .45, cd: 10, fx: 'fx_holy', c: '#b8ffd8' },
      { n: '빛기둥', d: '앞쪽에 빛기둥이 차례로 솟는다.', k: 'rain', w: 420, num: 6, m: 1.25, cd: 8, fx: 'fx_holy', c: '#d8f0ff', pillar: 1 },
      { n: '축복', d: '15초 동안 화력 13% 증가, 체력이 조금씩 찬다.', k: 'buff', b: 'atk', dur: 15, v: .13, regen: .015, cd: 26, fx: 'fx_holy', c: '#ffe9a8' },
      { n: '성가의 종', d: '커다란 빛의 종이 내려와 울린다.', k: 'zone', at: 160, w: 300, h: 240, m: .95, hits: 4, gap: .15, drop: 1, cd: 11, fx: 'fx_bell', c: '#ffffff', shake: 8 },
      { n: '새벽 미사', d: '필살기. 새벽빛이 내려 적을 태우고 나를 살린다.', k: 'ult', m: 1.3, hits: 14, cd: 55, fx: 'fx_holy', c: '#a8e0ff', heal: .5 }]
  },
};
const SKLV = [5, 5, 35, 35, 35, 75];

// 몬스터 -----------------------------------------------------------
const MOBS = {
  clam: { n: '조개모자', lv: 3, h: 46, mv: 'walk', sp: 45, mem: '“내일은 꼭 엄마한테 조개 목걸이를 줘야지.” 새벽여울의 누군가가 잃어버린 여름.' },
  kite: { n: '헌 연', lv: 7, h: 60, mv: 'fly', sp: 60, shot: 1, mem: '연줄을 놓친 날의 바람 냄새. 울지 않으려고 하늘만 보았다.' },
  rat: { n: '등대쥐', lv: 11, h: 50, mv: 'hop', sp: 80, mem: '등대지기가 매일 밤 창가에 두던 치즈 한 조각. 누구 몫이었는지는 잊었다.' },
  squirrel: { n: '유리다람쥐', lv: 19, h: 56, mv: 'hop', sp: 95, mem: '유리공이 처음 만든 구슬. 비뚤어졌지만 스승이 웃어 주었다.' },
  moth: { n: '거울나방', lv: 27, h: 58, mv: 'fly', sp: 75, shot: 1, mem: '거울 앞에서 연습하던 고백. 끝내 하지 못했고, 이제는 상대도 떠오르지 않는다.' },
  mask: { n: '떠도는 가면', lv: 40, h: 58, mv: 'fly', sp: 85, shot: 1, mem: '축제에서 가면을 바꿔 쓴 친구. 가면은 기억나는데 얼굴이 없다.' },
  lizard: { n: '동전도마뱀', lv: 48, h: 48, mv: 'walk', sp: 100, mem: '첫 장사에서 번 동전 세 닢. 하나는 스승께, 하나는 배에, 하나는 바다에.' },
  snowman: { n: '태엽눈사람', lv: 60, h: 64, mv: 'walk', sp: 60, mem: '아이와 함께 태엽을 감던 겨울. 아이가 몇 살이었더라.' },
  book: { n: '서리책', lv: 69, h: 54, mv: 'fly', sp: 80, shot: 1, mem: '스승이 여백에 적어 준 말. “틀린 기록보다 빈 기록이 낫다.”' },
  guard: { n: '종지기 병사', lv: 80, h: 68, mv: 'walk', sp: 85, mem: '임명식 날의 행진. 발을 맞추던 동료의 이름이 빠져 있다.' },
  bird: { n: '대리석 새', lv: 86, h: 60, mv: 'fly', sp: 110, shot: 1, mem: '정원사가 새에게 붙여 준 이름들. 새는 날아갔고 이름도 날아갔다.' },
  shade: { n: '이름 없는 그림자', lv: 93, h: 62, mv: 'walk', sp: 90, mem: '120년 전, 섬에 오르지 못한 사람. 배웅하던 손만 남았다.' },
  beast: { n: '돌이 된 짐승', lv: 97, h: 66, mv: 'hop', sp: 120, mem: '고요가 덮치던 날에도 주인을 기다렸다. 지금도 기다린다.' },
};
const BOSSES = {
  doll: { n: '고장 난 종지기 인형', lv: 15, hp: 10000, h: 210, act: 0, spr: 'b_doll', pat: '쿵 — 쿵', beats: [1, 0, 1, 0], tip: '팔을 두 번 내려친다. 노란 고리가 줄어들어 딱 겹칠 때 맞울림(C)!', bg: 'bg1_b' },
  deer: { n: '유리사슴', lv: 35, hp: 24100, h: 230, act: 1, spr: 'b_deer', pat: '쿵 — — 딱', beats: [1, 0, 0, 1], tip: '셋으로 갈라진다. 바닥에 그림자가 있는 쪽이 진짜.', bg: 'bg2_b' },
  mask: { n: '천 개의 가면', lv: 55, hp: 58200, h: 230, act: 2, spr: 'b_mask', pat: '딱 딱 — 쿵', beats: [1, 1, 0, 1], tip: '붉게 빛나면 왼쪽으로, 푸르게 빛나면 오른쪽으로 피한다.', bg: 'bg3_b' },
  clock: { n: '시계태엽 거인', lv: 75, hp: 140300, h: 260, act: 3, spr: 'b_clock', pat: '째 깍 째 깍', beats: [1, 1, 1, 1], tip: '시간이 멈추면 금빛으로 빛나는 발판으로 올라선다.', bg: 'bg4_b' },
  guardian: { n: '의회 수호자', lv: 90, hp: 271500, h: 260, act: 4, spr: 'b_guard', pat: '댕 — 댕 댕', beats: [1, 0, 1, 1], tip: '바닥이 기울어진다. 미끄러지는 반대쪽으로 버티며 떨어지는 종을 피한다.', bg: 'bg5_b' },
  heart: { n: '멎은 심장', lv: 100, hp: 702600, h: 270, act: 5, spr: 'b_heart', pat: '두 근 두 근', beats: [1, 0, 0, 1], tip: '앞선 다섯 박자가 차례로 돌아온다. 이미 다 배운 박자다.', bg: 'bg6_b' },
};

// 지역 -------------------------------------------------------------
const REGIONS = [
  { n: '새벽여울', sub: '해안 초원의 작은 어촌', bgm: 'a1', gim: 'bob', gn: '종소리에 맞춰 뜨고 가라앉는 발판', p: 'petal', tint: '#ffd9c8' },
  { n: '유리숲', sub: '투명한 나무가 빛을 되비추는 숲', bgm: 'a2', gim: 'light', gn: '수정을 때리면 빛이 들어 길이 드러난다', p: 'spark', tint: '#c8fff0' },
  { n: '모래시장', sub: '사막 위의 밤시장', bgm: 'a3', gim: 'wind', gn: '모래바람을 타고 높이 오른다', p: 'sand', tint: '#ffcf8a' },
  { n: '눈시계', sub: '눈 덮인 시계탑 도시', bgm: 'a4', gim: 'freeze', gn: '시간이 멈추는 구역. 멈춘 적은 더 아프게 맞는다', p: 'snow', tint: '#dceeff' },
  { n: '수도 아르카', sub: '공중 정원과 큰 종탑', bgm: 'a5', gim: 'tilt', gn: '섬이 기울어 발이 미끄러진다', p: 'feather', tint: '#fff6d8' },
  { n: '고요의 땅', sub: '소리 없는 회색 폐허', bgm: 'a6', gim: 'fog', gn: '맞울림을 울리면 안개가 걷히고 길이 드러난다', p: 'ash', tint: '#c8d0d8' },
];
const FIELDN = [['여울 초원', '등대 언덕'], ['유리 잎 오솔길', '거울 가지 숲'], ['달빛 모래언덕', '동전 골짜기'], ['태엽 거리', '얼어붙은 서고 길'], ['공중 정원', '대종 회랑'], ['재의 들판', '뿌리 골짜기']];
const FMOBS = [['clam', 'kite', 'rat'], ['squirrel', 'moth'], ['mask', 'lizard'], ['snowman', 'book'], ['guard', 'bird'], ['shade', 'beast']];
const HIDDEN = [
  ['바닷속 종소리', '역사 기록 1 — 300년 전, 사람들은 땅에서 노래하는 돌을 캤다. 돌은 빛나고 따뜻했고, 캔 자리마다 땅이 조금씩 조용해졌다.'],
  ['거울 뒤의 길', '역사 기록 2 — 땅속에는 심장이 있었다. 이름은 모루. 울림석은 돌이 아니라 심장에서 떨어진 살이었다.'],
  ['바람 우물', '역사 기록 3 — 120년 전 고요가 번졌다. 종지기 다섯이 심장의 큰 조각을 떼어 종을 만들었고, 섬은 떠올랐고, 심장은 멎었다.'],
  ['멈춘 초침', '역사 기록 4 — 60년 전 조각의 힘이 다했다. 종은 멈추지 않았다. 그날부터 주민들은 자꾸 무언가를 잊기 시작했다.'],
  ['기운 첨탑', '역사 기록 5 — 의회 비밀 회의록. “다른 방법이 없다면 알리는 것은 혼란뿐이다. 우리가 대신 기억하자.” 서명한 이는 열둘, 지금 기억하는 이는 하나.'],
  ['심장의 틈', '역사 기록 6 — 고요 속에는 120년 치 잔향이 갇혀 있다. 심장이 다시 뛰면 풀려날 것이다. 그것은 재앙이 아니라, 돌아오는 것이다.'],
];

// 막마다 시드로 지형을 만든다. 2단 점프로 모든 층에 닿는다.
function makeMap(id) {
  const m = id.match(/^([tfhb])(\d)(\w*)$/), k = m[1], a = +m[2] - 1, sub = m[3], R = REGIONS[a];
  const r = rng(a * 977 + (k.charCodeAt(0) * 31) + (sub ? sub.charCodeAt(0) * 7 : 0) + 5);
  const M = { id, k, act: a, plats: [], ladders: [], portals: [], npcs: [], spawns: [], props: [], crystals: [], winds: [], zones: [], bgm: R.bgm, p: R.p };
  const plat = (x, y, w, o) => { const p = Object.assign({ x, y, w, y0: y, x0: x }, o); M.plats.push(p); return p; };
  if (k === 't') {
    Object.assign(M, { name: R.n, w: 1900, h: 900, bg: 'bg' + (a + 1) + '_t' }); const g = M.h - 150; M.g = g;
    plat(0, g, M.w, { ground: 1 }); plat(330, g - 105, 260); plat(1190, g - 105, 300); plat(700, g - 190, 360); M.ladders.push({ x: 880, y1: g - 190, y2: g });
    const P = 'pr' + (a + 1) + '_'; // 소품은 역할 이름으로 부른다
    [['house', 230], ['tree', 80], ['deco1', 470], ['house', 1330], ['lamp', 620], ['tree', 1090], ['deco2', 1180], ['lamp', 1530], ['deco1', 1650], ['tree', 1790]].forEach(([n, x]) => M.props.push({ s: P + n, x, y: g }));
    M.props.push({ s: P + 'deco2', x: 420, y: g - 105 }, { s: P + 'deco1', x: 1400, y: g - 105 });
    M.bell = { x: 880, y: g - 190 };
    M.npcs.push({ id: 'smith', x: 1200, y: g }, { id: 'shop', x: 520, y: g }, { id: 'vill', x: 1420, y: g }); M.board = { x: 1010, y: g };
    M.portals.push({ x: 1830, y: g, to: 'f' + (a + 1) + 'a', at: 'L', n: FIELDN[a][0] });
    M.start = { x: 760, y: g };
  } else if (k === 'f') {
    const second = sub === 'b';
    Object.assign(M, { name: FIELDN[a][second ? 1 : 0], w: second ? 2500 : 2200, h: 1050, bg: 'bg' + (a + 1) + '_f' }); const g = M.h - 150; M.g = g; plat(0, g, M.w, { ground: 1 });
    const mobs = second ? [FMOBS[a][FMOBS[a].length - 1]] : FMOBS[a].slice(0, -1); if (!second && mobs.length === 0) mobs.push(FMOBS[a][0]);
    let under = [M.plats[0]];
    for (let t = 1; t <= 4; t++) {
      const y = g - 108 * t, row = []; let x = 90 + r() * 160;
      while (x < M.w - 260) {
        const w = Math.round(200 + r() * 260); if (x + w > M.w - 60) break;
        const o = {}; if (second && t > 1 && r() < .42) { if (R.gim === 'bob') o.bob = r() < .5 ? 1 : -1; if (R.gim === 'light' || R.gim === 'fog') o.hide = 1; if (R.gim === 'freeze') o.move = 60; }
        row.push(plat(x, y, w, o)); x += w + 80 + r() * 130;
      }
      row.forEach((p, i) => { if (p.hide || p.bob || p.move) return; if (r() < .55 || i === 0) { const lx = p.x + 40 + r() * (p.w - 80), u = under.filter(q => !q.hide && !q.bob && !q.move && lx > q.x + 14 && lx < q.x + q.w - 14)[0]; if (u) M.ladders.push({ x: lx, y1: y, y2: u.y }); else M.ladders.push({ x: lx, y1: y, y2: g }); } });
      under = row;
    }
    const lv = second ? MOBS[mobs[0]].lv : 0;
    for (const p of M.plats) { const n = p.ground ? 5 : p.w > 280 ? 2 : 1; for (let i = 0; i < n; i++) if (!p.hide) { const mb = mobs[M.spawns.length % mobs.length]; M.spawns.push({ m: mb, x: p.x + p.w * (i + .6) / (n + .2), y: p.y, p }); } }
    M.spawns = M.spawns.filter((s, i) => s.p.ground || i % 2 === 0).slice(0, 16);
    const P = 'pr' + (a + 1) + '_'; for (let i = 0; i < 9; i++) M.props.push({ s: P + pick2(r, ['tree', 'deco1', 'deco2', 'tree', 'lamp']), x: 120 + r() * (M.w - 240), y: g });
    for (const p of M.plats) if (!p.ground && !p.hide && !p.bob && !p.move && r() < .5) M.props.push({ s: P + pick2(r, ['deco1', 'deco2']), x: p.x + 50 + r() * (p.w - 100), y: p.y, sm: 1 });
    if (second) {
      if (R.gim === 'light') for (const x of [420, 1250, 2050]) M.crystals.push({ x, y: g });
      if (R.gim === 'wind') for (const x of [560, 1500, 2200]) M.winds.push({ x, w: 110, y1: g - 470, y2: g });
      if (R.gim === 'freeze') { M.zones.push({ x: 500, w: 520 }, { x: 1500, w: 560 }); }
      if (R.gim === 'tilt') M.tilt = 1; if (R.gim === 'fog') M.fog = 1;
      M.portals.push({ x: 90, y: g, to: 'f' + (a + 1) + 'a', at: 'R', n: FIELDN[a][0] }, { x: M.w - 100, y: g, to: 'b' + (a + 1), at: 'L', n: '보스의 방', boss: 1 });
      const top = M.plats.filter(p => p.y0 === g - 432 && !p.hide).pop() || M.plats.filter(p => !p.hide && !p.ground).pop(); M.portals.push({ x: top.x + top.w / 2, y: top.y, to: 'h' + (a + 1), at: 'L', n: '???', secret: 1, p: top });
    } else M.portals.push({ x: 90, y: g, to: 't' + (a + 1), at: 'R', n: R.n }, { x: M.w - 100, y: g, to: 'f' + (a + 1) + 'b', at: 'L', n: FIELDN[a][1] });
    M.start = { x: 130, y: g }; const top = M.plats.filter(p => !p.ground && !p.hide && !p.bob && !p.move); const tp = top[Math.floor(top.length * .7)]; M.spot = { x: tp.x + tp.w / 2, y: tp.y };
  } else if (k === 'h') {
    Object.assign(M, { name: HIDDEN[a][0], w: 1500, h: 1580, bg: 'bg' + (a + 1) + '_f', dark: 1 }); const g = M.h - 150; M.g = g; plat(0, g, M.w, { ground: 1 });
    let x = 260, dir = 1, y = g; const gim = R.gim;
    for (let i = 1; i <= 11; i++) {
      y -= 96; const w = 130 + r() * 50, o = {};
      if (i % 3 !== 0) { if (gim === 'bob') o.bob = i % 2 ? 1 : -1; if ((gim === 'light' || gim === 'fog') && i % 3 === 2) o.hide = 1; if (gim === 'freeze') o.move = 70; }
      plat(x, y, w, o); if ((gim === 'light') && i % 3 !== 2) M.crystals.push({ x: x + w - 26, y });
      x += dir * (165 + r() * 45); if (x > M.w - 260) { x = M.w - 300; dir = -1; } if (x < 90) { x = 130; dir = 1; }
    }
    y -= 96; plat(clamp(x - 60, 40, M.w - 300), y, 260); M.chest = { x: clamp(x - 60, 40, M.w - 300) + 150, y };
    if (gim === 'wind') { M.winds.push({ x: 90, w: 120, y1: g - 420, y2: g }, { x: 1250, w: 120, y1: g - 980, y2: g - 380 }); } if (gim === 'freeze') M.zones.push({ x: 0, w: 1500 }); if (gim === 'tilt') M.tilt = 1; if (gim === 'fog') M.fog = 1;
    M.portals.push({ x: 100, y: g, to: 'f' + (a + 1) + 'b', at: 'S', n: FIELDN[a][1] }); M.start = { x: 150, y: g };
  } else {
    const b = Object.keys(BOSSES)[a]; Object.assign(M, { name: BOSSES[b].n, w: 1500, h: 850, bg: BOSSES[b].bg, boss: b, bgm: a === 5 ? 'last' : 'boss' }); const g = M.h - 150; M.g = g; plat(0, g, M.w, { ground: 1 });
    if (a !== 0) { plat(150, g - 112, 200); plat(1150, g - 112, 200); } if (a === 3 || a === 5) plat(650, g - 190, 200);
    M.portals.push({ x: 70, y: g, to: 'f' + (a + 1) + 'b', at: 'R', n: FIELDN[a][1] }); M.start = { x: 160, y: g };
  }
  return M;
}
const pick2 = (r, a) => a[Math.floor(r() * a.length)];
const COSTUMES = [
  { id: 0, n: '처음 모습', hue: 0, src: '처음부터' }, { id: 1, n: '새벽 바다', hue: -35, sat: 1.1, src: '새벽여울 기억 의뢰' }, { id: 2, n: '유리 잎', hue: 55, src: '유리숲 기억 의뢰' }, { id: 3, n: '밤시장 노을', hue: 175, sat: 1.2, src: '모래시장 기억 의뢰' },
  { id: 4, n: '첫눈', hue: 15, sat: .35, br: 1.2, src: '눈시계 기억 의뢰' }, { id: 5, n: '대성당의 밤', hue: 95, src: '아르카 기억 의뢰' }, { id: 6, n: '고요를 걷는 이', hue: 0, sat: 0, br: .95, src: '고요의 땅 기억 의뢰' }, { id: 7, n: '황금 종', hue: 220, sat: 1.4, br: 1.1, src: '도감 완성' },
  { id: 8, n: '새벽 달력', hue: 130, sat: .8, br: 1.15, src: '오늘의 부탁 도장 3개' }, { id: 9, n: '무지개 종소리', hue: 290, sat: 1.5, br: 1.2, src: '오늘의 부탁 도장 14개' }];
const TITLES = [['빈 그릇', () => 1], ['잔향을 듣는 자', s => codexCount(s) >= 5], ['기억 수집가', s => codexCount(s) >= 10], ['모두의 일기장', s => codexCount(s) >= 13], ['박자를 아는 자', s => (s.stat.perfect || 0) >= 100], ['맞울림의 달인', s => (s.stat.parry || 0) >= 50], ['숨은 길의 발견자', s => s.hidden.length >= 6], ['심장을 깨운 이', s => s.flags.end], ['망치와 불꽃', s => Object.values(s.eq).some(g => g && g.e >= 10)], ['매일 울리는 종', s => (s.stamp || 0) >= 7], ['백 번째 아침', s => (s.stamp || 0) >= 30]];
const codexCount = s => Object.keys(MOBS).filter(m => (s.kills[m] || 0) >= 10).length;
