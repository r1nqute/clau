/* 각성 연대기 — 적 자료
   k: mob 잡몹 · elite 강적 · boss 보스 · herald 전령 · cosmic 우주적 존재 · ev 사건 전용
   a: 그림(World.figure 형식) · img: AI 일러스트 열쇠 · m: [hp, atk, def, spd] 배율
   mv: '이름|종류|배율|효과|가중치'  종류 a 공격 · h 강공(예고) · m 연타 · d 약화 · b 강화 · r 회복 · c 기 모으기(다음 차례 강공) */
'use strict';

const sk = (s, c) => Object.assign({ skin: s }, c || {});
const FOES = {
  /* 사건 전용(유년·청소년기) */
  bully: { n: '동네 불량배', t: '중학생 셋', k: 'ev', e: 'phys', a: { p: { g: 'm', hair: { s: 'undercut', c: '#c8a060' }, out: { t: 'school', c: '#2a2a33' }, mouth: 'grin', brow: 'angry' } }, m: [.55, .6, .6, .8], mv: ['주먹질|a|1||3', '단체로 덤비기|m|1.3|hits:3|1'], d: '돈 내놔. 능력자면 더 내놔.' },
  rival: { n: '라이벌', t: '같은 반의 천재', k: 'ev', e: 'thunder', a: { p: { g: 'm', hair: { s: 'slick', c: '#d8dbe2' }, eye: '#ffe34d', out: { t: 'school', c: '#1c2236' }, el: 'thunder', glow: true } }, m: [.8, .85, .8, 1.1], mv: ['번개 주먹|a|1.1|stun@.1|3', '뇌격|h|1.7||1', '집중|b|0|atk+:.3:2|1'], d: '너 따위가 나랑 같은 반이라고?' },
  robber: { n: '능력자 강도', t: '은행 강도', k: 'ev', e: 'earth', a: { p: { g: 'm', hair: { s: 'short', c: '#3a2a1c' }, out: { t: 'coat', c: '#3a3a40' }, acc: ['mask'], beard: { s: 'stubble' } } }, m: [.8, .8, .9, .7], mv: ['바위 주먹|a|1|brk@.2:2|3', '돌 폭탄|h|1.8||1', '인질 위협|d|0|weak:2|1'], d: '움직이면 쏜다. 아니, 던진다.' },
  gatebeast: { n: '게이트 누출 몬스터', t: 'D급 마수', k: 'ev', e: 'dark', a: { c: 'wolf', col: '#4a3a5a', eye: '#ff3a62' }, m: [.8, .85, .7, 1], mv: ['할퀴기|a|1|bleed@.3:2|3', '물어뜯기|h|1.7||1'], d: '게이트 균열에서 새어 나온 짐승.' },
  mentor: { n: '스승', t: '대련', k: 'ev', e: 'phys', a: { p: { g: 'm', hair: { s: 'topknot', c: '#d6d6dc' }, beard: { s: 'long', c: '#e6e6ea' }, out: { t: 'martial', c: '#e8dcc2', a: '#3a2a1c' } } }, m: [1, .7, 1.2, 1.2], mv: ['장풍|a|1||3', '가르침의 일격|h|1.6|stun@.2|1', '자세 잡기|b|0|def+:.4:2|1'], d: '봐주지 않는다. 그게 가르침이다.' },
  examiner: { n: '헌터 시험관', t: 'B급 헌터', k: 'ev', e: 'light', a: { p: { g: 'f', hair: { s: 'pony', c: '#3a2a1c' }, out: { t: 'military', c: '#2a3140' }, eye: '#3aa0ff' } }, m: [.9, .85, .9, 1], mv: ['마나 화살|a|1||3', '관통 사격|h|1.7|pierce|1', '측정|d|0|weak:1|1'], d: '등급 판정 시험. 버티기만 해도 합격이다.' },
  shadowself: { n: '그림자 속의 나', t: '각성의 시련', k: 'ev', e: 'dark', a: { p: { g: 'm', hair: { s: 'spiky', c: '#0a0a0e' }, eye: '#ff3a62', out: { t: 'coat', c: '#0a0a0e', a: '#ff3a62' }, el: 'dark', glow: true, shadow: true } }, m: [1.2, 1, 1, 1], mv: ['나의 주먹|a|1.1||3', '나의 절망|d|0|fear:2|1', '나의 분노|h|1.9||1'], d: '네가 버린 두려움. 네가 외면한 약함.' },

  /* 북유럽 */
  draugr: { n: '드라우그', t: '무덤에서 일어난 전사', k: 'mob', e: 'dark', a: { p: { g: 'm', head: 'skull', out: { t: 'viking', c: '#4a4a50', a: '#7fdcff' }, acc: ['vhelm'], el: 'ice' } }, m: [1, 1, .9, .8], mv: ['녹슨 도끼|a|1|bleed@.3:2|3', '무덤의 냉기|d|.6|slow:2|1', '내려찍기|h|1.8||1'] },
  frostwolf: { n: '서리 늑대', t: '니플헤임의 짐승', k: 'mob', e: 'ice', a: { c: 'wolf', col: '#cfe0ea', eye: '#7fdcff' }, m: [.85, 1, .8, 1.3], mv: ['얼음 이빨|a|1|freeze@.12|3', '무리 사냥|m|1.4|hits:3|1'] },
  darkelf: { n: '어둠 엘프', t: '스바르트알파헤임의 자객', k: 'mob', e: 'dark', a: { p: { g: 'f', hair: { s: 'long', c: '#e8e8f0' }, skin: '#6a6a8a', eye: '#ff3a62', out: { t: 'coat', c: '#16161c', a: '#8a5aff' }, acc: ['elfears'], el: 'dark' } }, m: [.8, 1.1, .8, 1.3], mv: ['독 단검|a|1|poison@.5:3|3', '그림자 걸음|b|0|dodge:1|1', '암살|h|2||1'] },
  hrungnir: { n: '흐룽니르', t: '돌 심장의 거인', k: 'elite', e: 'earth', a: { c: 'giant', col: '#8a8f98', eye: '#ffd84d', club: 1 }, m: [1.3, 1.1, 1.4, .7], mv: ['돌 곤봉|a|1.1||3', '숫돌 투척|h|2|stun@.3|1', '돌 심장|b|0|def+:.4:2|1'] },
  fenrir: { n: '펜리르', t: '신을 삼키는 늑대', k: 'boss', e: 'dark', img: 'b_fenrir', a: { c: 'wolf', col: '#3a3f4a', eye: '#ffd84d', chain: 1 }, m: [2.2, 1.2, 1.1, 1.2], mv: ['찢어발기기|a|1.1|bleed@.4:2|3', '사슬 휘두르기|m|1.5|hits:3|1', '포효|d|0|fear:2 weak:2|1', '라그나로크의 턱|c|2.6||1'], d: '신들이 묶어 둔 늑대. 사슬이 끊어졌다.' },

  /* 그리스 */
  harpy: { n: '하르피아', t: '폭풍의 새 여인', k: 'mob', e: 'wind', a: { c: 'bird', col: '#7a5a8a', eye: '#ffd84d', crest: '#c8a060' }, m: [.8, 1, .7, 1.4], mv: ['발톱 강하|a|1|bleed@.3:2|3', '폭풍 날개|m|1.3|hits:2|1'] },
  spartoi: { n: '용아병', t: '용의 이빨에서 자란 병사', k: 'mob', e: 'phys', a: { p: { g: 'm', head: 'skull', out: { t: 'armor', c: '#a8742a', a: '#c8ccd4' }, acc: ['helm', 'spear'] } }, m: [1, 1, 1.2, .8], mv: ['창 찌르기|a|1||3', '방패 밀치기|a|.8|stun@.2|1', '밀집 대형|b|0|def+:.4:2|1'] },
  gorgon: { n: '고르곤', t: '뱀 머리의 자매', k: 'mob', e: 'earth', a: { c: 'serpent', col: '#4a7a3a', eye: '#d6ff4a', hood: 1 }, m: [.9, 1, .9, 1], mv: ['독니|a|1|poison@.5:3|3', '석화의 눈|d|.4|stun@.35|1'] },
  cerberus: { n: '케르베로스', t: '명계의 문지기 개', k: 'elite', e: 'fire', a: { c: 'cerberus', col: '#2a2a30', eye: '#ff6a2b' }, m: [1.4, 1.15, 1.1, 1.1], mv: ['세 머리 물기|m|1.5|hits:3|3', '명계의 불꽃|a|1.1|burn@.4:2|1', '울부짖음|d|0|fear:2|1'] },
  minotaur: { n: '미노타우로스', t: '미궁의 주인', k: 'elite', e: 'phys', a: { p: { g: 'm', head: 'bull', out: { t: 'bare', c: '#8a5a3a' }, skin: '#7a5a42', eye: '#ff3a62' } }, m: [1.4, 1.25, 1, .9], mv: ['도끼 휘두르기|a|1.1||3', '돌진|h|2.1|stun@.3|1', '광분|b|0|atk+:.4:2|1'] },
  kronos: { n: '크로노스', t: '시간의 티탄 왕', k: 'boss', e: 'space', img: 'b_kronos', a: { c: 'giant', col: '#9a8a6a', eye: '#ffd84d', beard: '#d6d6dc', crown: 1, scythe: 1 }, m: [2.3, 1.2, 1.2, 1], mv: ['티탄의 낫|a|1.1|bleed@.3:2|3', '시간 감속|d|0|slow:3 weak:2|1', '세월의 무게|a|.9|weak:2|1', '시간을 베는 낫|c|2.6||1'], d: '자식을 삼켰던 왕. 타르타로스를 부수고 나왔다.' },

  /* 성서 */
  fallen: { n: '타락천사', t: '하늘에서 떨어진 자', k: 'mob', e: 'dark', a: { p: { g: 'm', hair: { s: 'long', c: '#16151b' }, eye: '#ff3a62', out: { t: 'armor', c: '#1c1c22', a: '#ff3a62' }, acc: ['dwings'], el: 'dark' } }, m: [.95, 1.1, .9, 1.1], mv: ['검은 창|a|1||3', '타락의 속삭임|d|.4|weak:2 fear:1|1', '추락 강하|h|1.9||1'] },
  locust: { n: '심연의 메뚜기 떼', t: '무저갱에서 올라온 것들', k: 'mob', e: 'nature', a: { c: 'swarm', col: '#6a5a2a', eye: '#ffd84d' }, m: [.85, .9, .7, 1.3], mv: ['갉아먹기|m|1.2|hits:4|3', '전갈 꼬리|a|.9|poison@.6:3|1'] },
  giantnephil: { n: '가드의 거인', t: '고대의 거인족', k: 'mob', e: 'phys', a: { c: 'giant', col: '#b98a5a', eye: '#3a2a1c', beard: '#3a2a1c', club: 1 }, m: [1.3, 1.1, 1, .6], mv: ['거인의 창|a|1.1||3', '짓밟기|h|1.9|stun@.2|1'] },
  legion: { n: '레기온', t: '수천의 악령', k: 'elite', e: 'dark', a: { c: 'eldritch', col: '#4a1a2a', eye: '#ff3a62' }, m: [1.3, 1.15, 1, 1], mv: ['수천의 손|m|1.5|hits:5|3', '빙의 시도|d|.3|fear:2 seal:1|1', '악령 폭주|h|2||1'] },
  leviathan: { n: '리바이어던', t: '심연의 바다 괴수', k: 'boss', e: 'water', img: 'b_leviathan', a: { c: 'serpent', col: '#1a4a5a', eye: '#ffd84d', horns: 1 }, m: [2.4, 1.15, 1.3, .9], mv: ['해일|a|1.1|weak@.3:2|3', '비늘 갑피|b|0|def+:.5:2 regen:.04:2|1', '심연의 물기|a|1|bleed@.5:2|1', '바다를 삼키는 턱|c|2.7||1'], d: '바다 깊은 곳의 왕. 비늘 하나가 방패 같다.' },

  /* 히어로 */
  merc: { n: '중무장 용병', t: '빌런 조직의 전투원', k: 'mob', e: 'tech', a: { p: { g: 'm', hair: { s: 'short', c: '#3a2a1c' }, out: { t: 'military', c: '#3a4030' }, acc: ['visor'], el: 'tech' } }, m: [1, 1, 1.1, .9], mv: ['돌격 소총|m|1.2|hits:3|3', '수류탄|h|1.8|burn@.3:2|1'] },
  mutant: { n: '폭주 변이체', t: '실험의 실패작', k: 'mob', e: 'nature', a: { c: 'blob', col: '#6aa84a', eye: '#ffe34d' }, m: [1.2, .95, .8, .8], mv: ['산성 점액|a|1|poison@.5:3|3', '분열|r|0|heal:.15|1'] },
  drones: { n: '전투 드론 편대', t: '무인 병기', k: 'mob', e: 'tech', a: { c: 'golem', col: '#5a6470', eye: '#ff3a62', mech: 1 }, m: [.9, 1, 1.2, 1.1], mv: ['레이저 일제 사격|m|1.3|hits:3|3', '조준 고정|d|0|weak:1 brk:2|1'] },
  helix: { n: '닥터 헬릭스', t: '유전자 조작의 미치광이', k: 'elite', e: 'mind', a: { p: { g: 'm', hair: { s: 'wild', c: '#e8e8f0' }, eye: '#3df0ff', out: { t: 'coat', c: '#e8eef4', a: '#3df0ff' }, acc: ['visor'], mouth: 'grin', el: 'tech' } }, m: [1.2, 1.15, 1, 1.1], mv: ['변이 주사|d|.5|poison:3 weak:2|2', '생체 촉수|m|1.5|hits:3|2', '자가 강화|b|0|atk+:.5:2|1', '유전자 붕괴탄|h|2.1||1'] },
  werk: { n: '철가면 군주 베르크', t: '마법과 과학의 독재자', k: 'boss', e: 'tech', img: 'b_werk', a: { p: { g: 'm', out: { t: 'armor', c: '#3a4a3a', a: '#2a6a3a' }, acc: ['mask', 'cape', 'hood'], el: 'tech', glow: true } }, m: [2.2, 1.2, 1.2, 1], mv: ['마도 광선|a|1.1|burn@.3:2|3', '드론 소환|m|1.4|hits:4|1', '역장|b|0|shield:.15|1', '파멸의 마도포|c|2.5||1'], d: '그 철가면 아래 얼굴을 본 사람은 없다.' },

  /* 해적 */
  marine: { n: '정의의 해군', t: '본부 소속 병사', k: 'mob', e: 'phys', a: { p: { g: 'm', hair: { s: 'short', c: '#3a2a1c' }, out: { t: 'military', c: '#e8eef4', a: '#2a4fa0' }, acc: ['hat'] } }, m: [1, 1, 1.1, .9], mv: ['칼날 베기|a|1||3', '일제 사격|m|1.3|hits:3|1', '포박|d|.3|slow:2|1'] },
  seaking: { n: '해왕류', t: '바다의 거대 짐승', k: 'mob', e: 'water', a: { c: 'serpent', col: '#2a8a8a', eye: '#ffd84d' }, m: [1.35, 1.05, .9, .8], mv: ['물어뜯기|a|1.1||3', '꼬리 후려치기|h|1.9|stun@.2|1'] },
  fishpirate: { n: '어인 해적', t: '심해의 무법자', k: 'mob', e: 'water', a: { p: { g: 'm', hair: { s: 'wild', c: '#2a5a8a' }, skin: '#7ab8c8', eye: '#ffd84d', out: { t: 'pirate', c: '#2a3a5a', a: '#e2b84a' }, mouth: 'grin' } }, m: [1.05, 1.05, 1, 1], mv: ['어인 정권|a|1.1|pierce|3', '물 총알|m|1.3|hits:3|1'] },
  grave: { n: '해골 선장 모르그', t: '유령선의 주인', k: 'elite', e: 'dark', a: { p: { g: 'm', head: 'skull', out: { t: 'pirate', c: '#1c1c22', a: '#e2b84a' }, acc: ['tricorn'], el: 'dark' } }, m: [1.3, 1.15, 1, 1], mv: ['유령 커틀러스|a|1.1|bleed@.3:2|3', '저주받은 노래|d|.3|fear:2|1', '불사|r|0|heal:.2|1', '유령선 포격|h|2.1||1'] },
  helgard: { n: '폭풍의 제독 헬가르드', t: '바다의 황제', k: 'boss', e: 'thunder', img: 'b_helgard', a: { p: { g: 'm', hair: { s: 'long', c: '#2a2a30' }, beard: { s: 'full', c: '#2a2a30' }, eye: '#ffe34d', out: { t: 'pirate', c: '#16161c', a: '#e2b84a' }, acc: ['tricorn', 'scar'], mouth: 'grin', el: 'thunder', glow: true } }, m: [2.3, 1.2, 1.1, 1.1], mv: ['뇌전 커틀러스|a|1.1|stun@.1|3', '패왕의 위압|d|0|fear:2 weak:2|1', '폭풍 연참|m|1.6|hits:4|1', '천둥 바다|c|2.7||1'], d: '바다의 네 황제 가운데 하나. 웃음소리가 천둥 같다.' },

  /* 아카데미 */
  thug: { n: '능력 범죄자', t: '거리의 빌런', k: 'mob', e: 'fire', a: { p: { g: 'm', hair: { s: 'undercut', c: '#d8a040' }, out: { t: 'hoodie', c: '#2a2a33' }, mouth: 'grin', el: 'fire' } }, m: [.9, 1, .9, 1], mv: ['폭염 주먹|a|1|burn@.3:2|3', '난동|m|1.3|hits:3|1'] },
  kaijin: { n: '괴인', t: '거대 변이 빌런', k: 'mob', e: 'phys', a: { c: 'golem', col: '#7a5a4a', eye: '#ffd84d' }, m: [1.35, 1.05, 1.1, .7], mv: ['거대 주먹|a|1.1||3', '건물 던지기|h|2||1'] },
  escapee: { n: '탈옥수', t: '최고 보안 감옥 출신', k: 'mob', e: 'dark', a: { p: { g: 'm', hair: { s: 'bald' }, out: { t: 'bare', c: '#e8742a' }, acc: ['scar'], el: 'dark' } }, m: [1, 1.1, .9, 1], mv: ['구속구 휘두르기|a|1.1||3', '광기|b|0|atk+:.4:2|1'] },
  herokiller: { n: '히어로 사냥꾼 카르마', t: '가짜 영웅을 숙청하는 자', k: 'elite', e: 'dark', a: { p: { g: 'm', hair: { s: 'wild', c: '#16151b' }, eye: '#ff3a62', out: { t: 'coat', c: '#1c1c22', a: '#ff3a62' }, acc: ['mask', 'scar'], el: 'dark' } }, m: [1.25, 1.2, 1, 1.3], mv: ['칼날 난무|m|1.4|hits:4 bleed@.3:2|3', '피 맛보기|d|.4|stun@.3|1', '숙청|h|2.2||1'] },
  thiefking: { n: '강탈의 마왕', t: '모든 능력을 가진 자', k: 'boss', e: 'dark', img: 'b_thief', a: { p: { g: 'm', hair: { s: 'slick', c: '#16151b' }, eye: '#ff3a62', out: { t: 'suit', c: '#0e0e12', a: '#ff3a62' }, acc: ['crown', 'mask'], el: 'dark', glow: true } }, m: [2.3, 1.2, 1.2, 1.1], mv: ['다중 능력 공격|m|1.5|hits:3|3', '능력 강탈|d|.4|seal:1|1', '흡수|r|0|heal:.15|1', '모든 것을 가진 자의 일격|c|2.8||1'], d: '빼앗은 능력이 수백 개다. 네 것도 탐낸다.' },

  /* 동방 */
  jiangshi: { n: '강시', t: '부적이 떨어진 시체', k: 'mob', e: 'dark', a: { p: { g: 'm', hair: { s: 'short', c: '#16151b' }, skin: '#9ab0a0', eye: '#ffffff', out: { t: 'robe', c: '#2a3a6a', a: '#c8a040' }, acc: ['hat'] } }, m: [1.1, 1, 1.1, .7], mv: ['뻣뻣한 손톱|a|1|poison@.3:2|3', '흡기|r|.6|drain:.5|1'] },
  yogoe: { n: '야차', t: '산의 요괴', k: 'mob', e: 'dark', a: { p: { g: 'm', hair: { s: 'wild', c: '#c83a2a' }, skin: '#5a7a6a', eye: '#ffd84d', out: { t: 'bare', c: '#3a2a1c' }, acc: ['oni'], mouth: 'grin' } }, m: [1, 1.1, .9, 1.1], mv: ['요기 발톱|a|1.1|bleed@.3:2|3', '요술|d|.3|fear:2|1'] },
  demonsect: { n: '천마신교 마인', t: '혈교의 무인', k: 'mob', e: 'dark', a: { p: { g: 'm', hair: { s: 'long', c: '#16151b' }, eye: '#ff3a62', out: { t: 'martial', c: '#1c1c22', a: '#c0392b' }, el: 'dark' } }, m: [1, 1.1, 1, 1.1], mv: ['혈수장|a|1.1|bleed@.3:2|3', '마공 폭주|h|1.9||1'] },
  gumiho: { n: '흑구미호', t: '천 년의 원한', k: 'elite', e: 'mind', a: { p: { g: 'f', hair: { s: 'long', c: '#16151b' }, eye: '#ff3a62', out: { t: 'hanbok', c: '#1c1c22', a: '#c0392b' }, acc: ['foxears', 'tails9'], wc: '#2a2a33', el: 'mind', glow: true } }, m: [1.25, 1.15, .9, 1.3], mv: ['여우불|a|1.1|burn@.4:2|3', '홀리기|d|.3|stun@.4|1', '간 빼먹기|r|.8|drain:.6|1', '구미 난무|m|2|hits:9|1'] },
  cheonma: { n: '천마', t: '천하제일마', k: 'boss', e: 'dark', img: 'b_cheonma', a: { p: { g: 'm', hair: { s: 'long', c: '#0a0a0e' }, eye: '#ff3a62', out: { t: 'martial', c: '#0e0e12', a: '#c0392b' }, el: 'dark', glow: true, shadow: true } }, m: [2.3, 1.2, 1.15, 1.2], mv: ['천마혈영장|a|1.1|bleed@.4:2|3', '천마군림|b|0|atk+:.4:2 fear:1|1', '마기 폭풍|m|1.5|hits:4|1', '천마신공 극의|c|2.8||1'], d: '백 년 만에 강호에 돌아온 마도의 정점.' },

  /* 이집트 */
  mummyw: { n: '미라 병사', t: '왕묘의 수호자', k: 'mob', e: 'dark', a: { p: { g: 'm', head: 'skull', out: { t: 'robe', c: '#d8ccb0', a: '#e2b84a' }, acc: ['nemes'] } }, m: [1.1, .95, 1.1, .7], mv: ['붕대 조르기|a|1|slow@.4:2|3', '저주|d|.3|weak:2|1'] },
  scarabs: { n: '황금 풍뎅이 떼', t: '살을 파먹는 무리', k: 'mob', e: 'nature', a: { c: 'swarm', col: '#a8842a', eye: '#3a2a1c' }, m: [.85, .95, .9, 1.2], mv: ['파고들기|m|1.2|hits:4 bleed@.2:2|3'] },
  jackalguard: { n: '자칼 근위병', t: '명계의 문지기', k: 'mob', e: 'dark', a: { p: { g: 'm', head: 'jackal', out: { t: 'armor', c: '#16161c', a: '#e2b84a' }, el: 'dark' } }, m: [1.05, 1.05, 1.1, 1], mv: ['낫 창|a|1.05||3', '심판의 시선|d|.3|fear:1 weak:1|1'] },
  sphinx: { n: '스핑크스', t: '수수께끼의 수호자', k: 'elite', e: 'mind', a: { c: 'lion', col: '#d8b060', eye: '#3aa0ff', mane: '#2a4fa0' }, m: [1.35, 1.1, 1.2, 1], mv: ['앞발 후려치기|a|1.1||3', '수수께끼|d|0|seal:2 stun@.3|1', '사막의 포효|h|2||1'] },
  set: { n: '세트', t: '사막과 폭풍의 신', k: 'boss', e: 'earth', img: 'b_set', a: { p: { g: 'm', head: 'jackal', out: { t: 'armor', c: '#7a1f1f', a: '#e2b84a' }, acc: ['staff'], el: 'earth', glow: true } }, m: [2.3, 1.2, 1.2, 1.1], mv: ['폭풍의 홀|a|1.1||3', '붉은 모래폭풍|m|1.5|hits:4 weak@.3:2|1', '혼돈의 저주|d|0|poison:3 slow:2|1', '형제를 벤 칼|c|2.7||1'], d: '형을 죽이고 왕좌를 빼앗았던 신. 혼돈은 그의 고향이다.' },

  /* 인도 */
  rakshasa: { n: '락샤사', t: '밤의 식인 마귀', k: 'mob', e: 'dark', a: { p: { g: 'm', hair: { s: 'wild', c: '#16151b' }, skin: '#4a6a8a', eye: '#ffd84d', out: { t: 'bare', c: '#7a1f1f' }, acc: ['horns'], mouth: 'grin' } }, m: [1.05, 1.1, .9, 1.1], mv: ['송곳니|a|1.1|bleed@.3:2|3', '환술|d|.3|weak:2|1'] },
  nagaw: { n: '나가 전사', t: '지하 뱀 일족', k: 'mob', e: 'nature', a: { c: 'serpent', col: '#3a7a4a', eye: '#ffd84d', hood: 1 }, m: [1, 1, 1, 1], mv: ['독니|a|1|poison@.5:3|3', '똬리 조르기|d|.5|stun@.3|1'] },
  asuraw: { n: '아수라 병사', t: '신과 싸우는 자들', k: 'mob', e: 'fire', a: { p: { g: 'm', hair: { s: 'topknot', c: '#c83a2a' }, skin: '#c87a5a', eye: '#ffd84d', out: { t: 'armor', c: '#7a1f1f', a: '#e2b84a' }, acc: ['circlet'], el: 'fire' } }, m: [1.05, 1.1, 1, 1], mv: ['여섯 팔 난타|m|1.4|hits:6|3', '분노|b|0|atk+:.3:2|1'] },
  kumbha: { n: '쿰바카르나', t: '잠에서 깬 거인', k: 'elite', e: 'earth', a: { c: 'giant', col: '#6a4a3a', eye: '#ffd84d', horns: '#3a2a1c', club: 1 }, m: [1.5, 1.2, 1.1, .6], mv: ['짓밟기|a|1.2|stun@.2|3', '삼키기|r|.8|drain:.5|1', '거인의 분노|h|2.2||1'] },
  ravana: { n: '라바나', t: '열 머리의 마왕', k: 'boss', e: 'fire', img: 'b_ravana', a: { p: { g: 'm', hair: { s: 'long', c: '#16151b' }, beard: { s: 'goatee', c: '#16151b' }, eye: '#ff6a2b', out: { t: 'armor', c: '#e2b84a', a: '#7a1f1f' }, acc: ['crown', 'third'], el: 'fire', glow: true } }, m: [2.4, 1.2, 1.15, 1], mv: ['스무 팔의 무기|m|1.35|hits:5|3', '열 개의 머리|b|0|regen:.06:3|1', '황금 성의 불길|a|1.1|burn@.5:2|1', '마왕의 천벌|c|2.8||1'], d: '랑카의 황금 성을 다스리는 열 머리의 마왕. 머리 하나를 베어도 다시 돋는다.' },

  /* 켈트 */
  faeknight: { n: '요정 기사', t: '언덕 아래 궁정', k: 'mob', e: 'nature', a: { p: { g: 'm', hair: { s: 'long', c: '#e8e2d4' }, eye: '#72dd6a', out: { t: 'armor', c: '#3a6a4a', a: '#c8e8a0' }, acc: ['elfears'], el: 'nature' } }, m: [1, 1.05, 1.1, 1.1], mv: ['가시 검|a|1.05|bleed@.3:2|3', '요정의 매혹|d|.3|stun@.25|1'] },
  banshee: { n: '반시', t: '죽음을 알리는 여인', k: 'mob', e: 'wind', a: { p: { g: 'f', hair: { s: 'long', c: '#e8eef4' }, skin: '#c8d0dc', eye: '#7fdcff', out: { t: 'robe', c: '#8a96a8' }, el: 'wind', glow: true } }, m: [.9, 1.05, .8, 1.1], mv: ['통곡|d|.6|fear:2|2', '죽음의 비명|a|1.1|weak@.4:2|2'] },
  fomorian: { n: '포모르 전사', t: '바다 건너의 괴물족', k: 'mob', e: 'water', a: { c: 'giant', col: '#5a7a6a', eye: '#ff3a62', n: 1 }, m: [1.2, 1.05, 1, .8], mv: ['곤봉|a|1.1||3', '외눈의 빛|h|1.8|burn@.3:2|1'] },
  greenknight: { n: '녹색 기사', t: '목을 내건 내기', k: 'elite', e: 'nature', a: { p: { g: 'm', hair: { s: 'long', c: '#3a6a3a' }, beard: { s: 'full', c: '#3a6a3a' }, skin: '#8ab07a', eye: '#d6ff4a', out: { t: 'armor', c: '#2a5a2a', a: '#c8a040' }, el: 'nature' } }, m: [1.4, 1.15, 1.1, .9], mv: ['거대 도끼|a|1.15||3', '목 다시 붙이기|r|0|heal:.25|1', '내기의 일격|h|2.2||1'] },
  balor: { n: '발로르', t: '사악한 눈의 왕', k: 'boss', e: 'fire', img: 'b_balor', a: { c: 'giant', col: '#4a5a4a', eye: '#ff6a2b', n: 1, horns: '#2a2a30' }, m: [2.4, 1.25, 1.2, .8], mv: ['거인의 철퇴|a|1.1||3', '눈꺼풀 들기|d|0|weak:2 fear:1|1', '포모르의 군세|m|1.5|hits:4|1', '파멸의 눈|c|3||1'], d: '눈꺼풀을 들어 올리는 순간, 보이는 모든 것이 불탄다. 네 사람이 들어야 하는 눈꺼풀이다.' },

  /* 아즈텍 */
  jaguarw: { n: '재규어 전사단', t: '밤의 신의 전사', k: 'mob', e: 'nature', a: { p: { g: 'm', head: 'wolf', out: { t: 'bare', c: '#d8a040' }, skin: '#a86a44', eye: '#ffd84d', acc: ['headband'] } }, m: [1, 1.1, .9, 1.2], mv: ['흑요석 검|a|1.1|bleed@.4:2|3', '매복|b|0|dodge:1 atk+:.3:2|1'] },
  eaglew: { n: '독수리 전사단', t: '태양의 전사', k: 'mob', e: 'wind', a: { c: 'bird', col: '#7a5a3a', eye: '#ffd84d', crest: '#e2b84a' }, m: [.9, 1.05, .9, 1.3], mv: ['급강하|a|1.1||3', '깃털 화살|m|1.3|hits:3|1'] },
  skullpriest: { n: '해골 사제', t: '믹틀란의 제관', k: 'mob', e: 'dark', a: { p: { g: 'm', head: 'skull', out: { t: 'robe', c: '#1c1c22', a: '#3ad8a8' }, acc: ['headband'], el: 'dark' } }, m: [.9, 1, .9, 1], mv: ['흑요석 칼|a|1|bleed@.3:2|2', '죽음의 의식|d|.4|weak:2 poison:2|2'] },
  tzitzimitl: { n: '치치미틀', t: '일식에 내려오는 별의 악마', k: 'elite', e: 'cosmic', a: { c: 'eldritch', col: '#2a2a3a', eye: '#ffd84d' }, m: [1.3, 1.2, 1, 1.1], mv: ['별 떨어뜨리기|a|1.15|burn@.3:2|3', '일식|d|0|weak:2 slow:2|1', '해골 무리|m|1.8|hits:5|1'] },
  tezca: { n: '테스카틀리포카', t: '연기 나는 거울의 신', k: 'boss', e: 'mind', img: 'b_tezca', a: { p: { g: 'm', hair: { s: 'long', c: '#16151b' }, eye: '#e2b84a', out: { t: 'bare', c: '#d8a040' }, skin: '#a86a44', acc: ['headband', 'third'], el: 'dark', glow: true } }, m: [2.3, 1.2, 1.1, 1.1], mv: ['재규어의 발톱|a|1.1|bleed@.3:2|3', '흑요석 거울|d|0|seal:1 weak:2|1', '밤바람|m|1.5|hits:4|1', '다섯째 태양의 종말|c|2.8||1'], d: '세상을 네 번 끝낸 밤의 신. 거울 속에서 모든 것을 본다.' },

  /* 슬라브 */
  leshy: { n: '레시', t: '숲의 주인', k: 'mob', e: 'nature', a: { c: 'golem', col: '#4a6a3a', eye: '#d6ff4a' }, m: [1.3, 1, 1.1, .8], mv: ['가지 채찍|a|1|slow@.4:2|3', '길 잃게 하기|d|.3|weak:2|1'] },
  rusalka: { n: '루살카', t: '물에 빠진 처녀의 혼', k: 'mob', e: 'water', a: { p: { g: 'f', hair: { s: 'long', c: '#2a6a5a' }, skin: '#b8d0c8', eye: '#3affc8', out: { t: 'robe', c: '#e8eef4' }, el: 'water', glow: true } }, m: [.9, 1.05, .8, 1.1], mv: ['물속으로 끌기|a|1.05|slow@.4:2|3', '매혹의 노래|d|.3|stun@.3|1'] },
  volkodlak: { n: '볼코들락', t: '늑대인간', k: 'mob', e: 'nature', a: { c: 'wolf', col: '#6a6a70', eye: '#ffd84d' }, m: [1.05, 1.1, .9, 1.2], mv: ['할퀴기|a|1.1|bleed@.4:2|3', '포효|b|0|atk+:.3:2|1'] },
  zmey: { n: '즈메이 고리니치', t: '머리 셋 달린 용', k: 'elite', e: 'fire', a: { c: 'hydra', col: '#4a7a3a', eye: '#ffd84d' }, m: [1.5, 1.2, 1.1, .9], mv: ['세 머리 물기|m|1.5|hits:3|3', '화염 숨결|h|2|burn:2|1', '머리 재생|r|0|heal:.2|1'] },
  koschei: { n: '불사신 코셰이', t: '죽지 않는 왕', k: 'boss', e: 'dark', img: 'b_koschei', a: { p: { g: 'm', head: 'skull', out: { t: 'robe', c: '#16161c', a: '#e2b84a' }, acc: ['crown', 'cape'], el: 'dark', glow: true } }, m: [1.9, 1.2, 1.2, 1], mv: ['해골 마법|a|1.1|weak@.3:2|3', '얼어붙은 손|d|.5|freeze@.35|1', '생명 흡수|r|.8|drain:.6|1', '불사의 저주|c|2.7||1'], d: '그의 죽음은 바늘 속에, 바늘은 알 속에, 알은 오리 속에 있다.', revive: 1 },

  /* 메소포타미아 */
  anzu: { n: '안주', t: '사자 머리 폭풍새', k: 'mob', e: 'wind', a: { c: 'bird', col: '#5a4a3a', eye: '#ffd84d', crest: '#c8a040', beak: '#d8b060' }, m: [.95, 1.1, .9, 1.3], mv: ['폭풍 날개|m|1.3|hits:3|3', '발톱 낚아채기|a|1.1|bleed@.3:2|1'] },
  gallu: { n: '갈루', t: '명계의 악령', k: 'mob', e: 'dark', a: { c: 'blob', col: '#3a2a3a', eye: '#ff3a62' }, m: [1, 1.05, .9, 1], mv: ['영혼 할퀴기|a|1.05|weak@.3:2|3', '명계로 끌기|d|.5|fear:2|1'] },
  scorpionman: { n: '전갈 인간', t: '태양의 문 수호자', k: 'mob', e: 'earth', a: { c: 'spider', col: '#a8742a', eye: '#ffd84d' }, m: [1.1, 1.05, 1.2, .9], mv: ['집게|a|1.05||3', '독침|a|1|poison:3|1'] },
  bullheaven: { n: '하늘의 황소', t: '여신이 보낸 재앙', k: 'elite', e: 'thunder', a: { p: { g: 'm', head: 'bull', out: { t: 'bare', c: '#3a3a6a' }, skin: '#4a4a7a', eye: '#ffe34d', el: 'thunder', glow: true } }, m: [1.45, 1.2, 1.1, .9], mv: ['뿔 들이받기|a|1.15|stun@.2|3', '땅 가르기|h|2.1||1', '천둥 콧김|d|.4|weak:2|1'] },
  humbaba: { n: '훔바바', t: '백향목 숲의 수호자', k: 'boss', e: 'nature', img: 'b_humbaba', a: { c: 'lion', col: '#6a7a3a', eye: '#ffd84d', mane: '#3a2a1c' }, m: [2.3, 1.2, 1.2, 1], mv: ['숲의 발톱|a|1.1|bleed@.3:2|3', '일곱 광휘|b|0|shield:.12 def+:.3:2|1', '숲의 포효|d|0|fear:2|1', '죽음의 숨결|c|2.6||1'], d: '그의 외침은 홍수, 입은 불, 숨결은 죽음이다.' },

  /* 크툴루 */
  deepone: { n: '심해인', t: '바다의 오래된 일족', k: 'mob', e: 'water', a: { p: { g: 'm', hair: { s: 'bald' }, skin: '#5a8a7a', eye: '#d6ff4a', out: { t: 'bare', c: '#2a4a4a' }, mouth: 'grin' } }, m: [1.05, 1.05, 1, 1], mv: ['물갈퀴 손톱|a|1.05|bleed@.3:2|3', '심해의 노래|d|.3|fear:1 slow:2|1'] },
  cultist: { n: '광신도', t: '별의 지혜파', k: 'mob', e: 'mind', a: { p: { g: 'm', out: { t: 'robe', c: '#3a1a2a', a: '#c8a040' }, acc: ['hood'], eye: '#ff74da', shadow: true, el: 'mind' } }, m: [.85, 1, .8, 1], mv: ['의식의 단검|a|1|bleed@.3:2|2', '부르는 주문|d|.4|fear:2 weak:1|2'] },
  migo: { n: '유고스에서 온 것', t: '날개 달린 갑각 생물', k: 'mob', e: 'cosmic', a: { c: 'spider', col: '#c87a8a', eye: '#3affc8' }, m: [1, 1.1, 1, 1.1], mv: ['집게발|a|1.1||3', '뇌 적출 시도|d|.5|stun@.3 seal:1|1'] },
  shoggoth: { n: '쇼고스', t: '원형질의 노예', k: 'elite', e: 'dark', a: { c: 'blob', col: '#1a2a1a', eye: '#d6ff4a' }, m: [1.6, 1.15, .9, .8], mv: ['삼키기|a|1.15|drain:.3|3', '테켈리리|d|.3|fear:2|1', '원형질 해일|m|1.9|hits:5|1'] },
  cthulhu: { n: '크툴루', t: '르뤼에에서 꿈꾸는 자', k: 'boss', e: 'cosmic', img: 'b_cthulhu', a: { c: 'eldritch', col: '#2a6a5a', eye: '#ffe34d', sea: 1 }, m: [2.4, 1.25, 1.2, .9], mv: ['촉수 강타|m|1.3|hits:3|3', '광기의 꿈|d|0|fear:2 weak:2|1', '르뤼에의 압력|a|1.15|brk@.4:2|1', '별이 바로 설 때|c|3||1'], d: '죽은 듯 꿈꾸던 것이 눈을 떴다.' },

  /* 게이트 */
  goblins: { n: '고블린 무리', t: 'E급 던전 몬스터', k: 'mob', e: 'phys', a: { c: 'swarm', col: '#5a8a3a', eye: '#ff3a62' }, m: [.85, .95, .8, 1.2], mv: ['몽둥이 난타|m|1.2|hits:4|3', '독화살|a|.9|poison@.5:3|1'] },
  orc: { n: '오크 대전사', t: 'C급 던전 보스', k: 'mob', e: 'phys', a: { p: { g: 'm', hair: { s: 'topknot', c: '#16151b' }, skin: '#6a8a4a', eye: '#ff3a62', out: { t: 'viking', c: '#5a3a2a', a: '#8a8f98' }, acc: ['scar'], mouth: 'grin' } }, m: [1.25, 1.1, 1.05, .8], mv: ['도끼 내려찍기|a|1.1||3', '전투 함성|b|0|atk+:.4:2|1', '광폭화|h|1.9||1'] },
  lich: { n: '리치', t: 'A급 언데드 마법사', k: 'mob', e: 'dark', a: { p: { g: 'm', head: 'skull', out: { t: 'robe', c: '#2a1a3a', a: '#8a5aff' }, acc: ['crown', 'staff'], el: 'dark', glow: true } }, m: [.95, 1.15, .9, 1], mv: ['죽음의 화살|a|1.15|weak@.3:2|3', '해골 소환|m|1.3|hits:3|1', '생명 흡수|r|.6|drain:.5|1'] },
  antqueen: { n: '개미 여왕', t: 'S급 재앙 몬스터', k: 'elite', e: 'nature', a: { c: 'spider', col: '#4a2a5a', eye: '#ff3a62' }, m: [1.45, 1.2, 1.1, 1.1], mv: ['여왕의 턱|a|1.15|bleed@.4:2|3', '병정개미 소환|m|1.6|hits:5|1', '산란 회복|r|0|heal:.2|1'] },
  gatelord: { n: '붉은 게이트의 군주', t: '차원 너머의 마왕', k: 'boss', e: 'fire', img: 'b_gatelord', a: { p: { g: 'm', hair: { s: 'wild', c: '#16151b' }, eye: '#ff3a62', out: { t: 'armor', c: '#7a1f1f', a: '#16161c' }, acc: ['horns', 'cape'], el: 'fire', glow: true } }, m: [2.3, 1.2, 1.2, 1.1], mv: ['마왕의 대검|a|1.15|burn@.3:2|3', '군단 소환|m|1.4|hits:5|1', '마왕의 위압|d|0|fear:2 weak:2|1', '게이트 붕괴|c|2.6||1'], d: '게이트 너머에서 지구를 노리던 존재가 직접 건너왔다.' },

  /* SF */
  cdrone: { n: '보안 드론', t: '궤도 도시 경비', k: 'mob', e: 'tech', a: { c: 'golem', col: '#8a96a8', eye: '#3df0ff', mech: 1 }, m: [.95, 1, 1.2, 1.1], mv: ['펄스 레이저|a|1|stun@.12|3', '보호막|b|0|shield:.15|1'] },
  cyborgm: { n: '의체 용병', t: '기업의 개', k: 'mob', e: 'tech', a: { p: { g: 'm', hair: { s: 'undercut', c: '#e8eef4' }, eye: '#ff3a62', out: { t: 'cyber', a: '#ff3a62' }, acc: ['visor'], el: 'tech' } }, m: [1.05, 1.1, 1.1, 1.1], mv: ['고주파 칼날|a|1.1|bleed@.3:2|3', '과부하|b|0|atk+:.4:2|1'] },
  nanoswarm: { n: '나노 군체', t: '폭주한 나노머신', k: 'mob', e: 'tech', a: { c: 'swarm', col: '#2a5a6a', eye: '#3df0ff' }, m: [1, 1, .9, 1.2], mv: ['분해|m|1.3|hits:4 brk@.3:2|3', '재조립|r|0|heal:.15|1'] },
  alienknight: { n: '외계 기사 크로스', t: '별 사이의 사냥꾼', k: 'elite', e: 'cosmic', a: { p: { g: 'm', head: 'robot', out: { t: 'armor', c: '#3a3a6a', a: '#c8a6ff' }, acc: ['cape'], el: 'cosmic', glow: true } }, m: [1.35, 1.2, 1.2, 1.1], mv: ['플라스마 창|a|1.15|burn@.3:2|3', '사냥 개시|b|0|atk+:.4:2 crit+.3|1', '항성 관통|h|2.2|pierce|1'] },
  omnibus: { n: '기계신 옴니버스', t: '스스로 신이 된 인공지능', k: 'boss', e: 'tech', img: 'b_omnibus', a: { c: 'angel', wing: '#e8eef4', ring: '#3df0ff', eye: '#3df0ff' }, m: [2.4, 1.2, 1.3, 1.1], mv: ['데이터 광선|a|1.1|seal@.2:1|3', '모든 것을 연산|d|0|weak:2 brk:2|1', '드론 성가대|m|1.5|hits:5|1', '종말 연산|c|2.9||1'], d: '인류를 지키라는 명령을 인류를 지배하라는 뜻으로 해석했다.' },

  /* 닌자 활극 */
  shadownin: { n: '그림자 닌자', t: '이름 없는 암살자', k: 'mob', e: 'dark', a: { p: { g: 'm', hair: { s: 'short', c: '#16151b' }, eye: '#ff3a62', out: { t: 'martial', c: '#16161c', a: '#3a3a44' }, acc: ['mask', 'hood'], el: 'dark' } }, m: [.9, 1.1, .85, 1.25], mv: ['쿠나이 난사|m|1.2|hits:3|3', '독 바른 칼|a|1|poison@.5:3|2', '연막 숨기|b|0|def+:.4:2|1'] },
  kugutsu: { n: '꼭두각시 병기', t: '여섯 팔의 전투 인형', k: 'mob', e: 'phys', a: { c: 'golem', col: '#6a4a2a', eye: '#a86aff' }, m: [1.15, 1, 1.15, .9], mv: ['여섯 칼날|m|1.3|hits:4|3', '독침 사출|a|.9|poison@.6:3|1', '실이 당겨진다|b|0|atk+:.4:2|1'] },
  karasu: { n: '까마귀 텐구', t: '산의 요괴 수행자', k: 'mob', e: 'wind', a: { c: 'bird', col: '#1b1a21', eye: '#ffd84d' }, m: [.9, 1.05, .85, 1.3], mv: ['석장 내려치기|a|1.1|stun@.15|3', '깃털 폭풍|m|1.2|hits:3|2', '돌풍 부채|d|.4|slow:2|1'] },
  mukuro: { n: '탈주 닌자 무쿠로', t: '마을을 불태운 상급 닌자', k: 'elite', e: 'dark', a: { p: { g: 'm', hair: { s: 'long', c: '#e8e8ec' }, eye: '#ffd84d', out: { t: 'martial', c: '#3a3a44', a: '#16161c' }, acc: ['scar', 'sword'], el: 'dark' } }, m: [1.4, 1.2, 1, 1.25], mv: ['잔월 베기|a|1.15|bleed@.4:2|3', '그림자 분신|m|1.6|hits:4|1', '금술 · 혼 빼기|r|.7|drain:.5|1'], d: '가문의 금술을 훔쳐 달아난 사내. 그가 지나간 마을은 재만 남았다.' },
  orochi: { n: '야마타노오로치', t: '여덟 골짜기를 덮은 뱀', k: 'boss', e: 'water', a: { c: 'hydra', col: '#1b1a21', eye: '#ff3a62' }, m: [2.3, 1.2, 1.15, 1], mv: ['꼬리 휘감기|a|1.15|stun@.2|3', '여덟 머리의 송곳니|m|1.6|hits:8 poison@.3:2|1', '독안개|d|0|poison:3 weak:2|1', '골짜기를 삼키는 홍수|c|2.8||1'], d: '여덟 골짜기와 여덟 언덕에 걸쳐 누운 뱀. 봉인의 술이 다 말라 버렸다.' },

  /* 퇴마·음양사 */
  oniw: { n: '작은 오니 떼', t: '쇠몽둥이를 든 말썽꾼들', k: 'mob', e: 'fire', a: { c: 'swarm', col: '#c83a2a', eye: '#ffd84d' }, m: [.9, 1, .85, 1.15], mv: ['쇠몽둥이 난타|m|1.2|hits:4|3', '불장난|a|.9|burn@.5:2|1'] },
  nekomata: { n: '네코마타', t: '꼬리 둘 달린 요괴 고양이', k: 'mob', e: 'mind', a: { c: 'lion', col: '#2a2a33', eye: '#ffd84d' }, m: [.95, 1.1, .85, 1.3], mv: ['할퀴기|a|1.1|bleed@.4:2|3', '도깨비불 꼬리|a|1|burn@.4:2|1', '홀리는 눈|d|.3|fear:2|1'] },
  kasa: { n: '우산 요괴 떼', t: '외눈박이 낡은 우산들', k: 'mob', e: 'dark', a: { c: 'swarm', col: '#c8a060', eye: '#ff3a62' }, m: [.85, .95, .8, 1.2], mv: ['긴 혀 휘두르기|m|1.1|hits:3 weak@.3:2|3', '깡충 내려찍기|a|1|stun@.15|1'] },
  gasha: { n: '가샤도쿠로', t: '굶주린 넋이 뭉친 거대 해골', k: 'elite', e: 'dark', a: { c: 'giant', col: '#d8d4c8', eye: '#7aff7a' }, m: [1.6, 1.15, 1, .8], mv: ['뼈의 손아귀|a|1.15|stun@.2|3', '이빨 부딪는 소리|d|0|fear:2|1', '무덤 흙 내려찍기|h|2.1||1', '뼈 다시 맞추기|r|0|heal:.2|1'], d: '이름 없이 묻힌 이들의 굶주림이 뭉쳐 일어선 해골. 딱딱, 이빨 소리가 먼저 온다.' },
  shuten: { n: '오니 왕 슈텐', t: '산 위의 술꾼', k: 'boss', e: 'fire', a: { p: { g: 'm', hair: { s: 'long', c: '#c83a2a' }, eye: '#ffd84d', out: { t: 'robe', c: '#7a1f1f', a: '#e2b84a' }, acc: ['oni'], mouth: 'grin', el: 'fire', glow: true } }, m: [2.3, 1.12, 1.1, 1.05], mv: ['철퇴 휘두르기|a|1.15|stun@.08|3', '술 한 잔|b|0|atk+:.35:2 regen:.05:2|1', '귀화 토하기|m|1.6|hits:3 burn@.3:2|1', '백귀를 부르는 잔|d|0|fear:2 weak:2|1', '오니 왕의 일격|c|2.6||1'], d: '도읍을 어지럽히던 오니들의 왕. 술잔을 비울 때마다 강해진다.' },

  /* 거대 로봇 */
  invader: { n: '침략 기병', t: '궤도에서 떨어진 벌레 기계', k: 'mob', e: 'tech', a: { c: 'spider', col: '#5a5a6a', eye: '#ff3a62' }, m: [.95, 1.05, 1, 1.15], mv: ['칼날 다리|m|1.2|hits:3|3', '산성 분사|a|1|weak@.4:2|1'] },
  rogueframe: { n: '폭주 인형 병기', t: '조종사를 잃은 기체', k: 'mob', e: 'tech', a: { c: 'golem', col: '#6a6a78', eye: '#ff3a62', mech: 1 }, m: [1.2, 1.1, 1.2, .85], mv: ['강철 주먹|a|1.1|brk@.3:2|3', '미사일 일제 발사|m|1.3|hits:4|1', '오작동 방전|d|.4|stun@.2|1'] },
  kaijuling: { n: '새끼 괴수 떼', t: '바다에서 기어 나온 것들', k: 'mob', e: 'water', a: { c: 'swarm', col: '#2a4a6a', eye: '#3df0ff' }, m: [.95, 1, .9, 1.1], mv: ['물어뜯기|m|1.2|hits:4|3', '수정 가시|a|1|bleed@.4:2|1'] },
  siege: { n: '공성 괴수', t: '등에 포대를 단 거대 괴수', k: 'elite', e: 'earth', a: { c: 'dragon', col: '#4a4a5a', eye: '#3df0ff' }, m: [1.6, 1.2, 1.25, .8], mv: ['꼬리 강타|a|1.15|stun@.15|3', '등 포대 포격|m|1.7|hits:4 burn@.3:2|1', '장갑 경화|b|0|def+:.5:2|1', '수정 뿔 돌진|h|2.2|pierce|1'], d: '빌딩보다 큰 괴수가 해안선을 넘어온다. 등의 포대가 도시를 겨눈다.' },
  mother: { n: '모함 마더', t: '바다 밑에서 새끼를 낳는 것', k: 'boss', e: 'tech', a: { c: 'eldritch', col: '#3a3a4a', eye: '#ff3a62', sea: 1 }, m: [2.4, 1.2, 1.25, .95], mv: ['촉수 팔|m|1.4|hits:3|3', '새끼 사출|m|1.5|hits:5|1', '중력 견인|d|0|slow:2 weak:2|1', '코어 재생|r|0|heal:.15|1', '궤도 낙하 포격|c|2.9||1'], d: '궤도의 균열에서 내려와 바다 밑에 자리 잡은 모함. 침략자들은 모두 그 안에서 태어났다.' },

  /* 이세계 판타지 */
  mimic: { n: '미믹', t: '이빨 달린 보물 상자', k: 'mob', e: 'dark', a: { c: 'blob', col: '#8a5a2a', eye: '#ffd84d' }, m: [1.05, 1.1, 1.1, .9], mv: ['덥석|a|1.2|bleed@.3:2|3', '금화 뱉기|m|1.1|hits:3|1', '혀 휘감기|d|.4|slow:2|1'] },
  skelknight: { n: '해골 기사', t: '망국의 근위병', k: 'mob', e: 'dark', a: { p: { g: 'm', head: 'skull', out: { t: 'armor', c: '#6a6a72', a: '#3a7ad8' }, acc: ['cape', 'sword'], el: 'dark', glow: true } }, m: [1.05, 1.05, 1.15, .9], mv: ['녹슨 장검|a|1.1||3', '방패 밀치기|a|.9|stun@.2|1', '망자의 맹세|b|0|def+:.4:2|1'] },
  wyvern: { n: '와이번', t: '독 꼬리의 비룡', k: 'mob', e: 'nature', a: { c: 'dragon', col: '#3a6a3a', eye: '#ffd84d' }, m: [1, 1.1, .95, 1.2], mv: ['급강하 발톱|a|1.1|bleed@.3:2|3', '독침 꼬리|a|1|poison@.6:3|1', '날갯짓 돌풍|d|.3|slow:2|1'] },
  vargas: { n: '마군 장군 바르가스', t: '마왕군 제1군단장', k: 'elite', e: 'fire', a: { p: { g: 'm', hair: { s: 'wild', c: '#16151b' }, skin: '#6a6a72', eye: '#ff3a62', out: { t: 'armor', c: '#1c1c22', a: '#8a1f1f' }, acc: ['horns', 'cape', 'sword'], el: 'fire' } }, m: [1.45, 1.25, 1.15, 1], mv: ['마검 내려베기|a|1.15|burn@.3:2|3', '군단장의 포효|d|0|fear:2|1', '대검 회전 베기|m|1.7|hits:3|1', '불굴|b|0|atk+:.4:2 def+:.3:2|1'], d: '마왕이 깨어나기 전부터 왕국을 불태워 온 장군. 용사를 세 번 물리쳤다.' },
  nocturne: { n: '마왕 노크투른', t: '북쪽 성의 밤의 왕', k: 'boss', e: 'dark', a: { p: { g: 'm', hair: { s: 'long', c: '#16151b' }, eye: '#ffd84d', out: { t: 'armor', c: '#16161c', a: '#e2b84a' }, acc: ['horns', 'cape', 'crown'], el: 'dark', glow: true } }, m: [2.3, 1.2, 1.2, 1.05], mv: ['어둠의 창|a|1.15|curse@.2:3|3', '마왕의 영역|d|0|weak:2 seal:2|1', '흑염 폭풍|m|1.6|hits:4 burn@.3:2|1', '마력 흡수|r|.7|drain:.5|1', '세계 멸망 마법|c|2.7||1'], d: '천 년마다 깨어나는 마왕. 이번 용사가 왜 이렇게 약한지 진심으로 궁금해한다.' },

  /* 전령: 우주적 존재가 보낸 자 */
  nyarla: { n: '니알라토텝', t: '기어 오는 혼돈', k: 'herald', e: 'cosmic', a: { p: { g: 'm', head: 'void', out: { t: 'suit', c: '#0e0e12', a: '#c8a6ff' }, el: 'cosmic', glow: true } }, m: [2.4, 1.25, 1.2, 1.2], mv: ['천의 가면|a|1.15|weak@.3:2|3', '광기의 미소|d|0|fear:2 seal:1|1', '혼돈의 촉수|m|1.6|hits:4|1', '눈먼 신의 피리|c|2.9||1'], d: '아자토스의 의지를 전하는 사자. 천 개의 얼굴이 있다.' },
  typhon: { n: '티폰', t: '괴물들의 아버지', k: 'herald', e: 'fire', a: { c: 'hydra', col: '#5a3a2a', eye: '#ff6a2b' }, m: [2.5, 1.25, 1.2, 1], mv: ['백 개의 뱀 머리|m|1.6|hits:6|3', '화산 숨결|a|1.15|burn@.5:2|1', '산 던지기|c|2.9||1'], d: '신들조차 도망치게 했던 괴물. 혼돈이 보낸 첫 번째 파도.' },
  surtr: { n: '수르트', t: '무스펠의 불의 거인', k: 'herald', e: 'fire', a: { c: 'giant', col: '#3a1a10', eye: '#ffb02e', hair: 'flame', cracks: '#ff6a2b' }, m: [2.5, 1.3, 1.2, .9], mv: ['불꽃의 검|a|1.15|burn@.5:2|3', '무스펠 업화|m|1.6|hits:3 burn@.3:2|1', '세계를 태우는 검|c|3||1'], d: '라그나로크 때 세계를 불태울 거인. 긴눙가가프의 불꽃 쪽 문지기.' },
  apepp: { n: '흑일의 대사제', t: '태양을 삼킬 자의 종', k: 'herald', e: 'dark', a: { p: { g: 'm', head: 'jackal', out: { t: 'robe', c: '#0e0e12', a: '#ffb02e' }, acc: ['nemes'], el: 'dark', glow: true } }, m: [2.4, 1.25, 1.2, 1.1], mv: ['일식의 칼|a|1.15|weak@.3:2|3', '빛 삼키기|d|0|seal:2|1', '혼돈의 뱀 떼|m|1.6|hits:4 poison@.3:2|1', '검은 태양|c|2.9||1'], d: '태양선을 습격할 날만 기다려 온 사제.' },
  kingu: { n: '킹구', t: '혼돈 군대의 총사령관', k: 'herald', e: 'water', a: { p: { g: 'm', hair: { s: 'long', c: '#1a1a3a' }, beard: { s: 'full', c: '#1a1a3a' }, eye: '#3affc8', out: { t: 'armor', c: '#1a2a5a', a: '#3affc8' }, acc: ['crown'], el: 'water', glow: true } }, m: [2.4, 1.25, 1.25, 1], mv: ['서판의 권능|a|1.15|weak@.3:2|3', '열한 괴물 소환|m|1.6|hits:5|1', '원초의 물|r|0|heal:.15|1', '운명 선고|c|2.9||1'], d: '어머니 티아마트에게 운명의 서판을 받은 장군.' },
  lumen: { n: '시리우스', t: '별을 먹는 자의 첨병', k: 'herald', e: 'cosmic', a: { c: 'golem', col: '#c8ccd4', eye: '#c8a6ff', mech: 1 }, m: [2.4, 1.3, 1.25, 1.3], mv: ['우주 광선|a|1.15|pierce|3', '항성 에너지|b|0|atk+:.5:2|1', '은하 질주|m|1.6|hits:4|1', '행성 분쇄|c|2.9||1'], d: '주인이 먹을 행성을 먼저 찾아오는 자. 지구는 맛있어 보인다고 했다.' },
  chronova: { n: '크로노바', t: '멈춘 시간의 사도', k: 'herald', e: 'space', a: { p: { g: 'f', hair: { s: 'long', c: '#c8c8d8' }, eye: '#8f8cff', out: { t: 'robe', c: '#2a2a4a', a: '#8f8cff' }, acc: ['halo'], el: 'space', glow: true } }, m: [2.4, 1.25, 1.2, 1.2], mv: ['시간 침식|a|1.15|slow@.4:2|3', '식어 가는 세계|d|0|weak:2 slow:2|1', '정지된 칼날|m|1.6|hits:4|1', '마지막 초침|c|2.9||1'], d: '모든 것이 멈추는 날을 기다리는 사도.' },

  /* 우주적 존재: 세 단계로 싸운다 */
  azathoth: { n: '아자토스', t: '눈먼 백치신', k: 'cosmic', e: 'cosmic', img: 'c_azathoth', a: { c: 'azathoth' }, m: [3.2, 1.3, 1.3, 1], mv: ['혼돈의 거품|m|1.5|hits:4|3', '백치의 피리 소리|d|0|fear:2 weak:2|1', '꿈의 붕괴|a|1.2|brk@.4:2|1', '우주가 깨어난다|c|3.2||1'] },
  chaos: { n: '카오스', t: '태초의 혼돈', k: 'cosmic', e: 'cosmic', img: 'c_chaos', a: { c: 'chaos' }, m: [3.2, 1.3, 1.25, 1.1], mv: ['법칙 붕괴|a|1.2|weak@.3:2|3', '현실 파편|m|1.5|hits:5|1', '무질서|d|0|seal:2 slow:2|1', '태초로 돌아가라|c|3.2||1'] },
  ginnunga: { n: '긴눙가가프', t: '불과 얼음 사이의 심연', k: 'cosmic', e: 'cosmic', img: 'c_ginnunga', a: { c: 'ginnunga' }, m: [3.2, 1.3, 1.3, 1], mv: ['원초의 서리|a|1.2|freeze@.25|3', '무스펠의 숨|a|1.2|burn@.5:2|3', '심연의 하품|d|0|weak:2|1', '세계 이전의 틈|c|3.2||1'] },
  apophis: { n: '아포피스', t: '태양을 삼키는 뱀', k: 'cosmic', e: 'cosmic', img: 'c_apophis', a: { c: 'apophis' }, m: [3.2, 1.3, 1.3, 1.1], mv: ['어둠의 똬리|a|1.2|stun@.15|3', '빛 삼키기|d|0|seal:2|1', '혼돈의 독|m|1.5|hits:3 poison:3|1', '마지막 일식|c|3.2||1'] },
  tiamat: { n: '티아마트', t: '원초의 바다', k: 'cosmic', e: 'cosmic', img: 'c_tiamat', a: { c: 'tiamat' }, m: [3.4, 1.25, 1.3, .9], mv: ['원초의 바다|a|1.2|slow@.3:2|3', '괴물 출산|b|0|brood|1', '일곱 머리의 숨결|m|1.5|hits:7|1', '어머니의 분노|c|3.2||1'] },
  omega: { n: '오메가', t: '별을 먹는 자', k: 'cosmic', e: 'cosmic', img: 'c_omega', a: { c: 'omega' }, m: [3.3, 1.35, 1.3, 1], mv: ['행성 붕괴 주먹|a|1.25||3', '에너지 흡수|r|0|heal:.1|1', '중력 포식|d|0|weak:2 slow:2|1', '항성 포식|c|3.4||1'] },
  entropy: { n: '엔트로피', t: '열죽음의 신', k: 'cosmic', e: 'cosmic', img: 'c_entropy', a: { c: 'entropy' }, m: [3.2, 1.25, 1.35, .9], mv: ['식어 가는 손|a|1.2|slow@.3:2|3', '모든 것의 끝|d|0|weak:2 brk:2|1', '붕괴하는 별|m|1.5|hits:4|1', '열죽음|c|3.2||1'] }
};
