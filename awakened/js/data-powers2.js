/* 각성 연대기 — 능력 자료 2: 새 계열·새 세계·초월 등급, 그리고 능력 표 만들기
   새 효과: summon:턴(소환수) · tstop(시간 정지) · reflect:횟수(반사) · rage(분노) · form:턴(변신) · domain:턴(영역)
            echo(메아리) · curse:턴(저주, 갈수록 깊어짐) · clone:횟수(분신) · rob(강화 강탈) · rewind(되감기) · invuln(무적 1턴) */
'use strict';

Object.assign(POWERS_RAW, {
  /* ── 보편: 새로운 계열 ── */
  phase: ['물체 투과', 2, 'space', 'int', 'inn mut', 'gen', 'spd+2 int+2', '벽도 총알도 몸을 그냥 지나간다. 문제는 가끔 바닥도 지나간다는 것.', '투과 일격|1.5|20|pierce', '위상 이탈|0|30|self dodge:2 en+10', '심장 투과|4.4|0|true'],
  density: ['밀도 조절', 2, 'phys', 'str', 'inn mut', 'gen', 'str+2 def+3', '몸을 깃털처럼 가볍게도, 강철보다 무겁게도 만든다.', '중량 강타|1.7|20|stun@.2', '깃털화|0|25|self dodge:1 def+:.4:2', '중성자 낙하|4.5|0|brk:2 stun@.4'],
  glass: ['유리 조종', 1, 'earth', 'psy', 'inn mut', 'gen', 'psy+2 int+1', '깨진 유리 조각을 수천 개의 칼날로 띄운다.', '유리 파편|1.3|15|hits:3 bleed@.3:2', '유리 거울벽|0|30|self shield:.2 reflect:1', '만화경 폭풍|4.1|0|hits:8 bleed:2'],
  crystal: ['수정 생성', 2, 'earth', 'psy', 'inn train', 'gen', 'def+2 psy+2', '공기 속 먼지를 단단한 수정으로 바꾼다. 반짝이는 건 덤이다.', '수정 창|1.5|20|pierce', '수정 갑옷|0|30|self shield:.3 def+:.3:2', '수정 감옥|4.3|0|stun brk:2'],
  plasma: ['플라스마', 3, 'fire', 'psy', 'inn mut tech', 'gen', 'psy+5 spd+1', '불도 번개도 아닌, 둘을 합친 네 번째 상태의 물질을 다룬다.', '플라스마탄|1.7|20|burn@.4:2 stun@.15', '초고열 채찍|2.2|40|burn:2 echo', '항성의 핵|4.8|0|burn:3 true'],
  smoke: ['연기 체질', 1, 'wind', 'int', 'inn mut', 'gen', 'spd+2 int+1', '몸을 연기로 흩었다가 다시 모은다. 화재경보기와 사이가 나쁘다.', '연막 기습|1.4|15|weak@.4:2', '연기의 몸|0|25|self dodge:2', '질식의 안개|4.0|0|weak:3 slow:2'],
  memory: ['기억 조작', 3, 'mind', 'int', 'inn mut', 'gen', 'int+5 wil+1', '눈을 마주친 상대의 기억을 지우거나 바꾼다. 자기 기억도 가끔 헷갈린다.', '망각의 시선|1.3|20|seal@.5:2', '방금 일은 없던 일|0|35|self rewind', '자아 붕괴|4.6|0|stun weak:3'],
  emotion: ['감정 조작', 2, 'mind', 'psy', 'inn', 'gen', 'psy+3 wil+1', '분노, 공포, 행복. 남의 감정을 볼륨처럼 올리고 내린다.', '공포 증폭|1.3|20|fear@.6:2', '분노 주입|0|25|self atk+:.4:3', '감정 폭주|4.2|0|fear:2 weak:2'],
  portal: ['차원문', 3, 'space', 'int', 'inn tech', 'gen', 'int+4 spd+2', '두 곳을 문으로 잇는다. 날아온 공격을 쏜 사람 등 뒤로 돌려보낼 수도 있다.', '차원 기습|1.6|20|pierce', '되돌리는 문|0|35|self reflect:1 dodge:1', '차원 단절|4.7|0|true'],
  puppet: ['실 인형술', 2, 'mind', 'int', 'train inh', 'gen', 'int+3 spd+1', '보이지 않는 실로 인형도, 사람도 움직인다.', '실 묶기|1.3|20|slow@.6:2', '인형 부대|0|35|summon:3', '꼭두각시의 춤|4.3|0|stun seal:2'],
  cards: ['카드 마술', 1, 'mind', 'int', 'train', 'gen', 'int+2 spd+1', '트럼프 한 벌이 무기다. 마술사는 비밀을 밝히지 않는다.', '카드 투척|1.3|15|hits:3', '조커|0|25|self crit+.4 dodge:1', '로열 플러시|4.0|0|luck crit+.5'],
  song: ['노래하는 힘', 1, 'mind', 'psy', 'inn train', 'gen', 'wil+2 psy+1', '노래에 힘이 실린다. 듣는 사람의 심장이 박자에 맞춰 뛴다.', '음표 탄환|1.3|15|echo', '응원가|0|30|self atk+:.35:3 heal:.1', '앙코르|4.0|0|echo heal:.2'],
  cooking: ['요리의 신', 1, 'nature', 'int', 'train food', 'gen', 'hp+15 int+1', '먹으면 힘이 나는 요리를 만든다. 비유가 아니라 진짜로.', '뜨거운 국자|1.3|15|burn@.3:2', '특제 도시락|0|30|self heal:.3 regen:.05:3', '만한전석|3.8|0|heal:.4 atk+:.3:2'],
  painting: ['그림 실체화', 3, 'mind', 'int', 'inn train', 'gen', 'int+5 psy+1', '그린 것이 종이 밖으로 걸어 나온다. 손이 느리면 반쯤 그린 용이 나온다.', '먹선 칼날|1.5|20|bleed@.4:2', '그려 낸 맹수|0|35|summon:3', '천지창조 두루마리|4.6|0|summon:3 hits:3'],
  kotodama: ['언령', 4, 'mind', 'psy', 'inn blood', 'gen', 'psy+6 wil+3', '말한 대로 이루어진다. 그래서 함부로 말하지 않는다.', '"무너져라"|1.7|20|brk@.6:2', '"멈춰라"|0|45|tstop', '"사라져라"|5.2|0|true seal:2'],
  rules: ['규칙 강제', 4, 'mind', 'int', 'inn pact', 'gen', 'int+6 wil+2', '내 영역 안에서 정한 규칙은 누구도 어길 수 없다.', '벌칙|1.5|20|curse@.5:3', '규칙 선포|0|40|domain:3', '절대 규칙|5.0|0|seal:3 curse:3'],
  summoner: ['소환술', 3, 'space', 'int', 'train pact', 'gen', 'int+4 wil+2', '계약한 이계의 짐승을 부른다. 사룟값이 만만치 않다.', '소환수 돌격|1.5|20|bleed@.3:2', '이계의 문|0|35|summon:4', '대소환|4.7|0|summon:3 stun@.4'],
  bone: ['뼈 조종', 2, 'dark', 'str', 'inn mut', 'gen', 'str+3 def+1', '자기 뼈를 칼날과 방패로 뽑아낸다. 우유를 많이 마신다.', '뼈 창|1.6|20|bleed@.4:2', '갈비뼈 방패|0|25|self def+:.4:2 counter:1', '백골 난무|4.4|0|hits:6 bleed:2'],
  hair: ['머리카락 조종', 1, 'phys', 'psy', 'inn', 'gen', 'psy+2 spd+1', '머리카락이 자라고, 묶고, 찌른다. 미용실 가는 날이 제일 무섭다.', '머리카락 채찍|1.3|15|slow@.4:2', '머리카락 고치|0|25|self shield:.25', '천 갈래 바늘|4.0|0|hits:10'],
  echoes: ['메아리', 2, 'wind', 'psy', 'inn mut', 'gen', 'psy+3 spd+1', '모든 충격이 한 번 더 울린다. 주먹도, 비명도.', '메아리 주먹|1.4|20|echo', '울림 방벽|0|25|self counter:2', '끝나지 않는 메아리|4.3|0|echo hits:3'],
  mirrorw: ['거울 세계', 3, 'light', 'int', 'inn relic', 'gen', 'int+4 def+2', '거울 속 세계를 드나든다. 거울에 비친 공격은 주인에게 돌아간다.', '거울 파편|1.5|20|bleed@.3:2', '반사의 거울|0|35|self reflect:2', '거울 감옥|4.6|0|stun seal:2'],
  rewindp: ['시간 되감기', 4, 'space', 'int', 'inn past', 'gen', 'int+6 spd+3', '딱 10초. 세상을 10초 전으로 되돌린다. 하루에 몇 번이고.', '이미 본 공격|1.6|20|crit+.4', '10초 전으로|0|40|self rewind en+10', '되감긴 시간의 일격|5.0|0|true rewind'],
  karma: ['업보 반사', 3, 'light', 'int', 'inn div', 'gen', 'wil+3 int+3', '남에게 준 고통은 반드시 돌아간다. 이 사람 앞에서는 그 자리에서 바로.', '인과응보|1.4|20|weak@.4:2', '업보의 거울|0|35|self reflect:1 counter:1', '심판의 날|4.6|0|exec'],
  ragebody: ['분노 체질', 1, 'phys', 'str', 'inn mut blood', 'gen', 'str+2 hp+10', '맞을수록 세진다. 그래서 자꾸 맞고 다닌다.', '분노의 주먹|1.5|15|rage', '이를 악문다|0|25|self def+:.3:2 en+15', '폭발하는 분노|4.2|0|rage'],
  lucky: ['럭키 체질', 1, 'cosmic', 'int', 'inn', 'gen', 'spd+2 wil+1', '떨어뜨린 동전은 늘 앞면이다. 날아오는 돌멩이는 늘 빗나간다.', '요행 펀치|1.2|15|luck', '운 좋은 날|0|25|self dodge:2 crit+.3', '일생일대의 행운|4.0|0|luck crit+.6'],
  dreamw: ['꿈 조종', 3, 'mind', 'int', 'dream inn', 'gen', 'int+4 wil+2', '잠든 사람의 꿈에 들어가고, 깨어 있는 사람을 꿈으로 끌어들인다.', '악몽|1.4|20|fear@.5:2', '자장가|1.0|35|stun@.6 slow:2', '깨지 않는 꿈|4.6|0|stun:2 weak:2'],
  insect: ['벌레 군단', 2, 'nature', 'int', 'inn bond', 'gen', 'int+3 hp+10', '수만 마리 벌레가 내 말을 듣는다. 모기만 빼고.', '독침 떼|1.3|20|poison@.6:3', '벌레 군단|0|35|summon:3', '메뚜기 재앙|4.3|0|hits:8 poison:2'],
  weather: ['날씨 조종', 4, 'wind', 'psy', 'inn div', 'gen', 'psy+6 wil+2 hp+10', '맑음, 흐림, 폭풍, 우박. 하늘이 내 기분을 따라 바뀐다.', '벼락|1.7|20|stun@.25', '우박 폭풍|2.4|45|freeze@.3 hits:3', '하늘의 분노|5.0|0|stun freeze@.5 burn@.5:2'],
  lava: ['용암 체질', 3, 'fire', 'str', 'inn mut', 'gen', 'str+4 hp+20', '피 대신 용암이 흐른다. 껴안으면 큰일 난다.', '용암 주먹|1.7|20|burn@.5:2', '마그마 갑옷|0|30|self shield:.3 counter:2', '화산 폭발|4.8|0|burn:3 brk:2'],
  mercury: ['액체 금속', 3, 'tech', 'mix', 'mut tech', 'gen', 'def+3 str+2 int+2', '몸이 은빛 액체 금속으로 바뀐다. 칼이 되었다가 방패가 된다.', '액체 칼날|1.5|20|hits:2 bleed@.3:2', '금속 변형|0|30|form:3', '은빛 폭풍|4.6|0|hits:6'],
  absorb: ['에너지 흡수', 3, 'cosmic', 'psy', 'inn mut', 'gen', 'psy+4 hp+20', '맞은 만큼 강해진다. 상대의 힘을 마셔 버린다.', '흡수 일격|1.5|20|drain:.4', '에너지 저장|0|25|self en+35 shield:.2', '방출|4.6|0|drain:.4 rage'],
  ghostbody: ['유령화', 2, 'dark', 'int', 'inn curse', 'gen', 'spd+2 int+2', '몸이 반쯤 유령이 된다. 맞아도 아프지 않지만 밥맛도 없다.', '서늘한 손|1.4|20|weak@.4:2', '유령의 몸|0|40|self invuln', '빙의|4.3|0|stun seal:2'],
  chain: ['사슬 조종', 2, 'phys', 'str', 'inn train', 'gen', 'str+3 def+1', '손목에서 끝없이 사슬이 풀려 나온다. 묶는 데는 일가견이 있다.', '사슬 채찍|1.5|20|slow@.5:2', '사슬 속박|1.0|30|stun@.6 seal@.4:2', '천 개의 사슬|4.4|0|stun seal:2'],
  reverse: ['방향 반전', 5, 'space', 'int', 'inn', 'gen', 'int+8 spd+4 def+4 hp+20', '닿는 모든 힘의 방향을 뒤집는다. 날아온 것은 그대로 돌아간다.', '반전 타격|1.8|20|pierce', '전방위 반사|0|40|self reflect:3', '방향의 지배자|6.0|0|true stun'],
  ki: ['기공', 1, 'phys', 'str', 'train', 'gen', 'str+2 wil+1', '몸속의 기를 모아 쏜다. 기합 소리가 크다.', '기공탄|1.4|15|', '기 집중|0|25|self atk+:.3:2 en+15', '전력 기공포|4.2|0|pierce'],
  clairvoy: ['천리안', 2, 'mind', 'int', 'inn train', 'gen', 'int+3 spd+1', '벽 너머, 산 너머, 약점 너머까지 본다.', '약점 간파|1.5|20|crit+.4', '전장 투시|0|25|self dodge:1 crit+.4 en+10', '꿰뚫어 본 일격|4.3|0|pierce crit+.6'],
  animaltalk: ['동물과 말하기', 1, 'nature', 'int', 'inn bond', 'gen', 'wil+2 int+1', '동물들이 친구다. 도시 비둘기 정보망은 생각보다 넓다.', '까마귀 떼|1.3|15|hits:2', '숲의 친구들|0|30|summon:3', '야생의 왕국|4.0|0|summon:3 hits:4'],
  shapeshift: ['변신술', 2, 'mind', 'mix', 'inn train', 'gen', 'str+2 int+2', '누구로든 변한다. 거울 앞에서 가끔 자기 얼굴을 잊는다.', '변신 기습|1.5|20|crit+.3', '맹수의 모습|0|30|form:3', '천의 얼굴|4.4|0|hits:3 weak:2'],
  paper: ['종이 조종', 1, 'mind', 'int', 'inn train', 'gen', 'int+2 def+1', '종이 한 장이 칼도, 새도, 방패도 된다. 시험지만 빼고.', '종이 표창|1.3|15|bleed@.3:2', '종이 갑옷|0|25|self shield:.25', '종이학 천 마리|4.0|0|hits:8'],

  /* ── 초월: 세계의 규칙 바깥에 있는 힘 ── */
  causality: ['인과율 조작', 6, 'cosmic', 'int', 'inn past', 'beyond', 'int+10 wil+6 spd+4 hp+30', '원인과 결과의 순서를 바꾼다. 쓰러뜨렸다는 결과를 먼저 정하고, 이유는 나중에 붙인다.', '결과 선취|2.0|25|true', '원인 삭제|0|45|tstop en+15', '결과만 남은 세계|6.6|0|true exec tstop'],
  conceptdel: ['개념 삭제', 6, 'cosmic', 'psy', 'pact inn', 'beyond', 'psy+10 int+6 hp+30', '이름 붙은 것은 무엇이든 지운다. 고통도, 거리도, 방어도.', '방어라는 개념|1.9|25|true brk:2', '고통이라는 개념|0|40|self heal:.35 cleanse', '존재 말소|6.8|0|true seal:3'],
  omniscience: ['전지', 6, 'mind', 'int', 'inn div', 'beyond', 'int+12 wil+6 hp+20', '모든 것을 안다. 다음 공격도, 그다음 공격도, 그 사람의 첫사랑도.', '정답|1.8|20|crit+1', '이미 아는 미래|0|35|self reflect:1 dodge:2', '모든 답|6.4|0|crit+1 exec'],
  genesis: ['창세', 6, 'light', 'psy', 'div inn', 'beyond', 'psy+10 wil+8 hp+60', '빛이 있으라 하면 빛이 생긴다. 무엇이든 처음부터 만든다.', '빛의 창조|1.9|25|bane:dark', '새 생명|0|40|self heal:.5 regen:.06:3 summon:3', '천지개벽|6.6|0|summon:3 heal:.3'],
  author: ['운명 집필', 6, 'mind', 'int', 'pact relic', 'beyond', 'int+11 wil+5 spd+4 hp+20', '펜으로 쓴 문장이 현실이 된다. 오늘의 결말은 이미 써 두었다.', '복선|1.6|20|curse@.7:3', '퇴고|0|40|self rewind cleanse', '마지막 장|6.5|0|tstop exec'],
  worldedit: ['세계 편집', 6, 'space', 'int', 'sys past', 'beyond', 'int+10 spd+6 def+4 hp+20', '세계의 설정 창이 보인다. 중력 값을 고치고, 적의 체력 칸을 지운다.', '수치 조작|1.8|25|weak:2 brk:2', '설정 변경|0|40|domain:3 form:3', '삭제 키|6.4|0|true'],
  eternity: ['영원', 6, 'space', 'mix', 'inn div', 'beyond', 'hp+80 wil+8 def+6', '끝나지 않는다. 시간이 이 사람만 비켜 간다.', '영겁의 일격|1.8|25|', '멈춘 상처|0|40|self invuln regen:.08:3', '영원의 끝|6.2|0|rewind true'],
  sunyata: ['공(空)의 경지', 6, 'cosmic', 'mix', 'train', 'beyond', 'str+6 psy+6 int+6 wil+6', '모든 것이 비어 있음을 깨달은 무인의 경지. 비어 있으니 아무것도 닿지 않는다.', '무념|1.8|20|true', '무아|0|40|self invuln cleanse', '공|6.4|0|true seal:2'],
  stareater: ['별을 삼킨 자', 6, 'cosmic', 'str', 'mut graft', 'beyond', 'str+12 hp+80 def+4', '떨어진 혜성 조각을 삼켰다. 배 속에서 별이 탄다.', '항성 주먹|2.0|25|burn@.5:2 rage', '별의 심장|0|35|form:3 heal:.2', '초신성|6.8|0|rage burn:3 true'],

  /* ── 장르의 원형: 이야기 속에서 자주 본 그 힘 ── */
  magicgirl: ['마법소녀 계약', 3, 'light', 'psy', 'pact', 'genre', 'psy+4 wil+3', '하늘에서 반짝이는 브로치가 떨어졌다. 변신 주문은 조금 부끄럽다.', '하트 빔|1.5|20|bane:dark', '변신!|0|35|form:3 heal:.15', '희망의 피날레|4.6|0|true'],
  mecha: ['거대 로봇 조종', 4, 'tech', 'int', 'tech', 'genre', 'int+5 def+4 hp+30', '부르면 하늘에서 거대 로봇이 내려온다. 주차가 문제다.', '로켓 주먹|1.8|20|pierce', '합체!|0|40|form:3 shield:.2', '필살 거대 검|5.2|0|giant brk:2'],
  ninja: ['닌자 인술', 2, 'phys', 'mix', 'train inh', 'genre', 'spd+3 int+1', '그림자에서 그림자로. 연막과 분신, 그리고 수리검.', '수리검|1.3|15|hits:3', '분신의 술|0|30|self clone:2', '그림자 꿰매기|4.3|0|stun bleed:2'],
  scythe: ['사신의 낫', 4, 'dark', 'str', 'pact inh', 'genre', 'str+5 spd+3', '죽음을 관리하는 사신의 일을 떠맡았다. 낫은 생각보다 무겁다.', '혼 베기|1.7|20|drain:.3', '사신의 그림자|0|35|self dodge:2 crit+.4', '명부 집행|5.0|0|exec drain:.3'],
  jujutsu: ['주술', 3, 'dark', 'int', 'train inh curse', 'genre', 'int+4 wil+2', '저주를 다루는 오래된 기술. 저주로 저주를 막는다.', '저주 못|1.4|20|curse@.6:3', '저주 되돌리기|0|35|self reflect:1 cleanse', '저주 해방|4.7|0|curse:4 weak:2'],
  guardian: ['수호령', 4, 'mind', 'mix', 'inn blood', 'genre', 'str+4 int+3 wil+2', '등 뒤에 나만 보이는 거인이 서 있다. 내가 맞으면 같이 아파한다.', '수호령의 연타|1.6|20|hits:5', '수호령 방어|0|30|self def+:.5:2 counter:2', '끝없는 연타|5.0|0|hits:12'],
  cardsum: ['카드 소환사', 2, 'mind', 'int', 'relic', 'genre', 'int+3 wil+1', '카드에 봉인된 괴물을 불러낸다. 덱은 매일 밤 다시 짠다.', '드로우|1.3|15|en+10', '몬스터 소환|0|35|summon:3', '전설의 카드|4.4|0|summon:3 hits:3'],
  idol: ['아이돌의 무대', 2, 'light', 'psy', 'train', 'genre', 'psy+2 wil+2 hp+10', '무대에서 노래하면 관객의 마음이 힘이 된다.', '팬 서비스|1.3|15|weak@.3:2', '앙코르 무대|0|35|self heal:.25 atk+:.35:3', '라이브 피날레|4.2|0|echo heal:.2'],
  detective: ['명탐정의 추리', 2, 'mind', 'int', 'train', 'genre', 'int+4', '범인은 바로 너다. 약점도, 다음 수도 다 보인다.', '모순 지적|1.4|20|brk@.5:2', '추리 완료|0|25|self crit+.6 en+10', '사건 종결|4.4|0|exec crit+.4'],
  isekai: ['이세계 용사', 4, 'light', 'mix', 'past sys', 'genre', 'str+4 int+3 wil+2 hp+20', '트럭에 치일 뻔한 순간 이세계에 다녀왔다. 거기서 마왕을 잡고 돌아왔다.', '용사의 검|1.7|20|bane:dark', '레벨 업|0|35|self atk+:.4:3 heal:.2', '용사의 일격|5.2|0|bane:dark true'],
  demonking: ['마왕의 계승', 5, 'dark', 'mix', 'inh pact', 'genre', 'str+6 int+6 hp+40', '이세계 마왕이 죽기 전에 힘을 넘겼다. 부하들이 자꾸 찾아온다.', '마왕의 위압|1.8|25|fear@.6:2', '마왕군 소환|0|40|summon:4 domain:3', '세계 정복|6.0|0|fear:3 hits:4'],
  slime: ['슬라임 체질', 1, 'water', 'str', 'inn mut', 'genre', 'hp+25 def+1', '몸이 말랑하다. 칼에 베여도 다시 붙는다. 가끔 녹는다.', '몸통 박치기|1.3|15|slow@.3:2', '말랑한 몸|0|25|self def+:.4:2 regen:.05:3', '왕 슬라임|4.0|0|giant heal:.2'],
  possess: ['빙의', 3, 'mind', 'psy', 'curse pact', 'genre', 'psy+4 int+2', '내 몸에 다른 혼이 들어와 산다. 둘이 싸우면 두 배다.', '빙의 일격|1.5|20|fear@.3:2', '혼 교대|0|30|self cleanse heal:.2 en+15', '둘이서 하나|4.6|0|hits:2 echo'],
  demonarm: ['악마의 팔', 4, 'dark', 'str', 'graft pact', 'genre', 'str+6 hp+20', '봉인된 악마의 팔을 이식받았다. 가끔 혼자 움직인다.', '악마의 손아귀|1.8|20|drain:.3', '팔의 폭주|0|30|self atk+:.6:2 sac:.08', '봉인 해제|5.3|0|rage drain:.3'],

  /* ── 괴담·도시 전설 ── */
  vampire: ['흡혈귀의 피', 3, 'dark', 'str', 'curse blood', 'legend', 'str+4 spd+2 hp+20', '밤에만 강하다는 건 옛말이다. 선크림이 많이 좋아졌다.', '흡혈|1.5|20|drain:.5', '박쥐 떼|0|30|self clone:2', '피의 만찬|4.8|0|drain:.6 fear:2'],
  zombie: ['좀비 바이러스', 2, 'nature', 'str', 'mut curse', 'legend', 'hp+40 str+1', '물렸는데 좀비가 되다 말았다. 대신 잘 죽지 않는다. 늘 배가 고프다.', '물어뜯기|1.4|15|poison@.5:3 drain:.2', '썩지 않는 몸|0|30|self regen:.07:3', '좀비 떼|4.2|0|summon:3 poison:3'],
  doppel: ['도플갱어', 3, 'mind', 'mix', 'curse inn', 'legend', 'int+3 str+2 spd+2', '나와 똑같은 내가 어딘가 있다. 만나면 둘 중 하나가 사라진다고 한다.', '거울 같은 일격|1.5|20|foeatk', '또 하나의 나|0|30|self clone:3', '자리 바꾸기|4.5|0|foeatk stun'],
  cursedoll: ['저주 인형', 2, 'dark', 'int', 'curse relic', 'legend', 'int+3 wil+1', '버려도 돌아오는 인형. 이제는 내 편이다. 아마도.', '바늘|1.3|20|curse@.6:3', '대신 맞는 인형|0|30|self clone:1 shield:.15', '저주 전이|4.4|0|curse:4 weak:2'],
  headless: ['목 없는 기사', 3, 'dark', 'str', 'curse pact', 'legend', 'str+4 def+2', '목을 잃고 떠도는 기사의 갑옷을 입었다. 거울을 보면 머리가 없다.', '망령의 돌격|1.6|20|fear@.4:2', '유령 말|0|30|self dodge:2 atk+:.3:2', '목을 거두는 밤|4.7|0|exec fear:2'],
  ghosttrain: ['유령 열차', 3, 'dark', 'int', 'curse', 'legend', 'int+4 hp+20', '자정의 마지막 열차가 나를 위해 선다. 종착역은 묻지 않는 게 좋다.', '경적|1.4|20|fear@.5:2', '유령 승객|0|35|summon:3', '종착역|4.7|0|exec stun@.4'],
  abductee: ['외계 납치 생환자', 2, 'tech', 'int', 'mut graft', 'legend', 'int+3 psy+2', '외계인에게 끌려갔다 돌아왔다. 몸 안에 뭔가 심겨 있다.', '광선총|1.4|20|stun@.15', '견인 광선|1.0|30|slow:2 weak@.5:2', '모선 호출|4.5|0|true'],

  /* ── 핀란드 신화 ── */
  sampo: ['삼포', 5, 'light', 'int', 'relic', 'finn', 'int+7 wil+5 hp+30', '곡식과 소금과 금화를 끝없이 갈아 낸다는 마법의 맷돌.', '풍요의 맷돌|1.8|25|gold', '끝없는 곡식|0|35|self heal:.4 regen:.06:3 en+15', '삼포의 회전|6.0|0|gold heal:.3 true'],
  kantele: ['칸텔레의 노래', 3, 'mind', 'psy', 'relic train', 'finn', 'psy+4 wil+2', '노래 하나로 숲을 춤추게 하고 적을 늪에 가라앉혔다는 현자의 악기.', '마법의 노래|1.4|20|stun@.3', '늪의 노래|1.0|35|slow:3 weak:2', '세계를 노래하다|4.7|0|stun echo'],
  smith: ['하늘의 대장장이', 3, 'fire', 'str', 'train', 'finn', 'str+3 def+3', '하늘의 둥근 지붕을 두드려 만들었다는 대장장이의 기술.', '망치질|1.6|20|brk@.4:2', '즉석 단조|0|30|self def+:.4:3 atk+:.3:3', '천공 단조|4.6|0|brk:3'],
  louhi: ['북쪽 마녀의 계약', 4, 'ice', 'int', 'pact', 'finn', 'int+6 wil+2', '어둠의 땅 포욜라를 다스리는 마녀와 거래했다. 해와 달을 숨긴 적도 있다고 한다.', '서리 주문|1.6|20|freeze@.3', '해를 숨기다|0|40|self dodge:2 weak:2 slow:2', '포욜라의 겨울|5.0|0|freeze curse:3'],
  kullervo: ['저주받은 검', 3, 'dark', 'str', 'curse relic', 'finn', 'str+5 hp+10 wil-1', '불행한 영웅의 손에 있던 검. 말을 한다. 피를 원한다.', '피를 원하는 검|1.7|20|bleed@.5:2 sac:.03', '검의 속삭임|0|25|self atk+:.5:3 sac:.06', '비극의 끝|5.0|0|rage bleed:3'],

  /* ── 페르시아 신화 ── */
  simurgh: ['시무르그의 깃털', 4, 'light', 'psy', 'relic bond', 'persia', 'psy+5 wil+4 hp+20', '태우면 거대한 지혜의 새가 날아와 상처를 고쳐 준다는 깃털.', '깃털 폭풍|1.6|20|hits:3', '치유의 날개|0|35|self heal:.45 cleanse', '시무르그 강림|5.0|0|heal:.3 stun'],
  rostam: ['영웅 로스탐의 힘', 4, 'phys', 'str', 'blood train', 'persia', 'str+7 hp+30', '일곱 과업을 이겨 낸 영웅의 피와 호랑이 가죽 갑옷.', '철퇴 강타|1.8|20|stun@.25', '일곱 과업|0|30|self atk+:.4:3 def+:.3:3', '애마와 함께 돌격|5.2|0|stun brk:2'],
  zahhak: ['뱀 어깨의 저주', 3, 'dark', 'str', 'curse pact', 'persia', 'str+5 hp+20', '양어깨에서 뱀이 자랐다. 뱀들은 늘 배가 고프다.', '뱀의 이빨|1.5|20|poison@.6:3', '뱀의 식사|1.4|30|drain:.5', '사악한 왕의 저주|4.8|0|curse:4 drain:.3'],
  jamcup: ['세상을 비추는 잔', 4, 'mind', 'int', 'relic', 'persia', 'int+6 wil+3', '들여다보면 온 세상이 보인다는 옛 왕의 잔.', '예견|1.5|20|crit+.5', '일곱 하늘을 보다|0|30|self dodge:2 reflect:1', '모든 것을 비추다|5.0|0|exec crit+.5'],
  divpact: ['디브와의 계약', 2, 'dark', 'str', 'pact', 'persia', 'str+3 hp+15', '산의 거인 마귀와 계약했다. 힘을 빌리는 대신 수수께끼를 하나씩 풀어 줘야 한다.', '마귀의 주먹|1.6|20|stun@.2', '거인화|0|30|form:3', '흰 마귀의 분노|4.4|0|giant rage'],

  /* ── 폴리네시아 신화 ── */
  hook: ['반신의 낚싯바늘', 4, 'water', 'str', 'relic div', 'poly', 'str+5 spd+3 hp+20', '바다 밑에서 섬을 끌어올렸다는 반신의 낚싯바늘.', '바늘 휘두르기|1.6|20|bleed@.3:2', '태양 붙잡기|0|35|self atk+:.35:3 slow:2', '섬 낚기|5.0|0|giant stun'],
  wayfinder: ['별의 항해술', 2, 'water', 'int', 'train', 'poly', 'int+2 spd+3', '별과 파도와 바람만 보고 대양을 건너는 옛 항해자의 기술.', '파도 읽기|1.4|20|crit+.3', '항로 변경|0|25|self dodge:2 en+15', '대항해|4.3|0|hits:3 crit+.3'],

  /* ── 아프리카 신화·민담 ── */
  anansi: ['거미 이야기꾼', 3, 'mind', 'int', 'relic bond', 'africa', 'int+5 spd+1', '세상의 모든 이야기를 하늘에게서 사 왔다는 꾀 많은 거미의 지혜.', '거미줄|1.3|20|slow@.6:2', '이야기 덫|1.0|30|seal:2 weak:2', '모든 이야기의 주인|4.6|0|stun curse:3'],
  impundulu: ['번개새의 깃', 3, 'thunder', 'psy', 'bond pact', 'africa', 'psy+4 spd+2', '날개를 치면 천둥이 운다는 번개새와 엮였다.', '번개 깃|1.6|20|stun@.25', '날개 폭풍|2.2|40|hits:3 stun@.3', '천둥의 새|4.7|0|stun burn@.5:2'],
  ninki: ['강의 용 비늘', 3, 'water', 'str', 'relic blood', 'africa', 'str+4 hp+20 def+1', '강 깊은 곳에 산다는 용의 비늘. 몸에 붙이면 강물처럼 단단해진다.', '비늘 칼날|1.5|20|bleed@.4:2', '용의 피부|0|30|self shield:.3 def+:.3:2', '강의 용|4.6|0|giant brk:2'],
  lionking: ['사자왕의 혈통', 4, 'phys', 'str', 'blood', 'africa', 'str+6 wil+4 hp+20', '걷지 못하던 아이가 일어나 제국을 세웠다는 옛 사자왕의 피.', '사자의 일격|1.8|20|fear@.3:2', '일어서는 자|0|30|self heal:.3 atk+:.4:3', '제국의 군세|5.2|0|hits:4 fear:2'],
  serpentgem: ['동굴 뱀의 보석', 3, 'earth', 'int', 'relic', 'africa', 'int+3 def+3', '동굴의 거대한 뱀이 지키던 보석. 욕심을 부리면 뱀이 찾아온다.', '보석 광선|1.5|20|pierce', '보석 방벽|0|30|self shield:.35', '뱀의 굴|4.5|0|poison:3 stun@.4'],

  /* ── 원래 세계에 더해진 힘 ── */
  draupnir: ['아홉 밤의 반지', 3, 'light', 'int', 'relic', 'norse', 'int+3 wil+2', '아홉 밤마다 똑같은 반지 여덟 개를 낳는 황금 반지.', '황금 일격|1.4|20|gold', '반지의 복제|0|30|self clone:2', '아홉 개의 고리|4.5|0|hits:9'],
  einherjar: ['전사의 연회', 3, 'phys', 'str', 'div train', 'norse', 'str+4 hp+20', '쓰러진 용사들의 연회장에 초대받았다. 매일 싸우고 매일 되살아난다.', '용사의 일격|1.6|20|', '전사의 연회|0|30|self heal:.3 atk+:.3:3', '마지막 전쟁의 용사|4.8|0|rage hits:2'],
  midas: ['황금 손', 3, 'earth', 'int', 'curse div', 'greek', 'int+3 def+2', '닿는 모든 것이 금이 된다. 밥 먹을 때가 제일 곤란하다.', '황금화|1.5|20|slow@.5:2 gold', '황금 갑옷|0|30|self shield:.35', '황금 조각상|4.6|0|stun:2'],
  heel: ['불사의 몸, 하나의 약점', 4, 'phys', 'str', 'div blood', 'greek', 'str+6 def+4 hp+20', '저승의 강물에 몸을 담가 어떤 칼도 들지 않는다. 단 한 곳만 빼고.', '영웅의 창|1.8|20|pierce', '불사의 몸|0|40|self invuln', '분노한 영웅|5.2|0|rage pierce'],
  ladder: ['하늘 사다리', 3, 'light', 'psy', 'div', 'bible', 'psy+4 wil+3', '꿈속에서 본, 하늘까지 닿는 사다리. 오르내리는 빛이 힘이 된다.', '빛의 계단|1.5|20|bane:dark', '밤새 버틴 씨름|0|30|self def+:.4:2 counter:2', '열린 하늘|4.7|0|bane:dark heal:.2'],
  chariot: ['불 수레', 4, 'fire', 'psy', 'div relic', 'bible', 'psy+6 wil+3', '회오리바람과 함께 하늘로 올라갔다는 예언자의 불 수레.', '하늘의 불|1.7|20|burn@.5:2', '회오리 승천|0|35|self dodge:2 heal:.2', '불의 전차|5.0|0|burn:3 stun@.4'],
  willring: ['의지의 반지', 4, 'light', 'psy', 'relic', 'hero', 'psy+5 wil+5', '의지가 곧 힘이 되는 반지. 떠올린 것을 빛으로 빚는다.', '의지의 광선|1.6|20|', '빛의 구조물|0|30|self shield:.4', '빛으로 빚은 거대 망치|5.0|0|giant'],
  wings: ['날개 변이', 2, 'wind', 'mix', 'mut', 'hero', 'spd+3 str+2', '사춘기에 등에서 하얀 날개가 돋았다. 셔츠를 전부 새로 샀다.', '급강하|1.6|20|crit+.3', '날갯짓|0|25|self dodge:2', '하늘의 돌격|4.4|0|stun@.4'],
  bubblefruit: ['거품 열매', 2, 'water', 'psy', 'fruit', 'sea', 'psy+3 def+1', '무엇이든 비누 거품으로 씻어 낸다. 힘도, 능력도.', '거품탄|1.3|20|weak@.5:2', '거품 막|0|25|self shield:.25 cleanse', '대세탁|4.3|0|weak:3 seal:2'],
  threadfruit: ['실 열매', 3, 'mind', 'int', 'fruit', 'sea', 'int+4 spd+2', '손끝에서 강철보다 질긴 실이 뿜어져 나온다.', '실 베기|1.6|20|bleed@.4:2', '꼭두각시|1.0|35|stun@.5 seal@.4:2', '실의 감옥|4.8|0|bleed:3 hits:5'],
  tail: ['꼬리', 1, 'phys', 'str', 'inn', 'acad', 'str+2 spd+1', '굵은 꼬리가 하나 있다. 무술에 쓰면 손이 셋인 셈이다.', '꼬리 채찍|1.4|15|stun@.15', '꼬리 방어|0|25|self def+:.3:2 counter:1', '꼬리 난무|4.0|0|hits:5'],
  sticker: ['스티커 부착', 1, 'mind', 'int', 'inn', 'acad', 'int+2 spd+1', '붙인 스티커에 적힌 말대로 된다. "멈춤"을 붙이면 멈춘다. 잠깐 동안.', '"느림" 스티커|1.2|15|slow@.6:2', '"단단함" 스티커|0|25|self def+:.4:2', '"끝" 스티커|4.0|0|stun seal:2'],
  haetae: ['해태의 가호', 3, 'fire', 'psy', 'bond div', 'east', 'psy+3 wil+3 def+1', '불을 먹고 옳고 그름을 가린다는 영물 해태가 곁에 있다.', '정의의 뿔|1.5|20|bane:dark', '화마 잡기|0|30|self shield:.3 cleanse', '해태의 심판|4.6|0|exec burn:2'],
  tengu: ['텐구의 부채', 2, 'wind', 'psy', 'relic', 'east', 'psy+2 spd+2', '산의 요괴 텐구가 쓰던 깃털 부채. 한 번 부치면 돌풍이 인다.', '돌풍 부채|1.4|20|weak@.4:2', '깃털 비행|0|25|self dodge:2', '천구 폭풍|4.4|0|hits:4 slow:2'],
  baekho: ['백호의 혈통', 4, 'wind', 'str', 'blood', 'east', 'str+5 spd+4 hp+10', '서쪽 하늘을 지킨다는 흰 호랑이의 피가 흐른다.', '백호 발톱|1.7|20|bleed@.5:2', '서방의 위엄|0|30|form:3', '백호 강림|5.0|0|bleed:3 fear:2'],
  bastet: ['고양이 여신의 축복', 2, 'light', 'mix', 'div bond', 'egypt', 'spd+3 str+1 int+1', '고양이들이 늘 따라다닌다. 집을 지키는 여신이 보낸 호위다.', '고양이 발톱|1.4|15|hits:2 bleed@.3:2', '아홉 목숨|0|35|self heal:.3 dodge:1', '고양이 군단|4.3|0|summon:3 hits:4'],
  heka: ['헤카 마법', 3, 'mind', 'int', 'train relic', 'egypt', 'int+4 wil+2', '말과 이름에 깃든 힘을 다루는 고대 이집트의 마법.', '이름 부르기|1.5|20|seal@.4:2', '보호의 주문|0|30|self shield:.3 cleanse', '진정한 이름|4.7|0|seal:3 exec'],
  selkie: ['물개 가죽', 2, 'water', 'mix', 'relic blood', 'celt', 'spd+2 hp+15 wil+1', '입으면 물개가 되는 가죽. 바다가 부를 때마다 마음이 흔들린다.', '파도 박치기|1.4|20|slow@.3:2', '바다로|0|30|form:3', '바다의 노래|4.3|0|stun heal:.2'],
  silverarm: ['은으로 만든 팔', 4, 'light', 'str', 'graft relic', 'celt', 'str+5 def+3 hp+20', '잃은 팔 대신 의술사가 은으로 만들어 붙인 팔. 왕의 자격을 되찾아 준다.', '은팔 강타|1.7|20|brk@.4:2', '은빛 수복|0|30|self heal:.3 def+:.3:2', '돌아온 왕|5.0|0|true'],
  xolo: ['저승 개의 안내', 2, 'dark', 'int', 'bond', 'aztec', 'int+2 wil+2 hp+10', '죽은 자를 저승까지 데려다준다는 털 없는 개가 따라다닌다.', '그림자 물기|1.4|20|weak@.3:2', '길잡이|0|30|summon:3', '아홉 강을 건너다|4.3|0|exec'],
  domovoi: ['집 요정 도모보이', 1, 'nature', 'int', 'bond', 'slav', 'wil+2 def+1', '난로 뒤에 사는 작은 수염 요정. 집과 주인을 지킨다.', '난로 불씨|1.3|15|burn@.3:2', '집의 수호|0|25|self shield:.25 heal:.1', '온 집안의 분노|4.0|0|summon:3'],
  bogatyr: ['보가티르의 힘', 3, 'phys', 'str', 'blood train', 'slav', 'str+5 hp+20', '서른세 해를 앓아누웠다가 일어나 괴물을 때려잡았다는 용사의 힘.', '철퇴|1.7|20|stun@.25', '용사의 기상|0|30|self atk+:.4:3 cleanse', '대지를 울리다|4.8|0|stun brk:2'],
  cuneiform: ['쐐기문자 주술', 2, 'mind', 'int', 'train relic', 'meso', 'int+3 wil+1', '점토판에 새긴 글자가 그대로 주문이 된다.', '새겨진 저주|1.4|20|curse@.5:3', '점토 방벽|0|30|self shield:.3', '운명의 점토판|4.4|0|seal:2 curse:3'],
  wildman: ['들의 사람', 3, 'nature', 'str', 'blood bond', 'meso', 'str+4 spd+2 hp+15', '짐승들과 함께 자란 들사람. 영웅왕의 단 하나뿐인 친구였다.', '야생의 주먹|1.6|20|stun@.2', '짐승들의 친구|0|30|summon:3', '야성의 포효|4.7|0|stun fear:2'],
  mindswap: ['정신 교환', 4, 'mind', 'int', 'curse', 'cthulhu', 'int+7 wil-1', '먼 과거의 정신이 내 몸을 빌려 쓰고 돌려줬다. 그들의 지식이 남았다.', '정신 교환|1.5|20|stun@.3', '시간 너머의 지식|0|35|self rewind en+15', '정신 추방|5.0|0|stun seal:3'],
  outcolor: ['우주에서 온 색', 3, 'cosmic', 'psy', 'mut curse', 'cthulhu', 'psy+5 hp+10', '운석과 함께 떨어진, 이름 붙일 수 없는 색에 물들었다.', '말라붙는 빛|1.5|20|curse@.5:3', '색의 번짐|1.2|35|weak:2 curse:2', '모든 것을 잿빛으로|4.8|0|curse:4 drain:.3'],
  hidden: ['히든 클래스', 4, 'cosmic', 'mix', 'sys', 'gate', 'str+3 int+4 spd+3', '아무도 모르는 직업이 상태창에 떴다. 설명란이 비어 있다.', '???|1.7|20|luck', '숨겨진 기술|0|35|self atk+:.4:3 crit+.4', '해금|5.2|0|true luck'],
  returnee: ['탑의 귀환자', 3, 'phys', 'str', 'past sys', 'gate', 'str+4 spd+2 wil+1', '탑 꼭대기에서 백 년을 버티고 돌아왔다. 지구 시간으로는 사흘이었다.', '탑에서 배운 검|1.6|20|crit+.3', '백 년의 감|0|25|self dodge:1 counter:2', '탑의 끝|4.8|0|pierce hits:3'],
  cyberarm: ['군용 의수', 2, 'tech', 'str', 'graft tech', 'cyber', 'str+3 def+2', '팔 하나를 군용 의수로 바꿨다. 악수할 때 조심한다.', '유압 펀치|1.6|20|brk@.3:2', '과부하|0|25|self atk+:.4:2 sac:.04', '로켓 의수|4.4|0|pierce stun@.3'],
  neuralchip: ['신경 칩', 3, 'tech', 'int', 'graft', 'cyber', 'int+4 spd+3', '뇌에 심은 칩이 반사 신경을 끌어올린다. 업데이트가 잦다.', '반사 가속|1.5|20|crit+.3 hits:2', '예측 회로|0|30|self dodge:2 en+15', '처리 한계 돌파|4.7|0|hits:5'],
  grafteye: ['이식된 마안', 3, 'mind', 'psy', 'graft', 'cyber', 'psy+4 int+2', '죽은 능력자의 눈을 이식받았다. 가끔 그 사람의 기억이 보인다.', '마안 응시|1.5|20|seal@.4:2', '꿰뚫는 눈|0|25|self crit+.5 en+10', '마안 개방|4.7|0|stun weak:2']
});

/* ── 새 세계의 능력과 모자라던 계열(얼음·번개·대지·물·기술)을 채우는 능력 ── */
Object.assign(POWERS_RAW, {
  /* 닌자 활극 */
  katon: ['화둔술', 2, 'fire', 'psy', 'train inh', 'shinobi', 'psy+3 spd+1', '인을 맺고 숨을 불어 넣으면 입에서 불길이 쏟아진다. 생선 굽기에도 쓴다.', '화둔 · 불새|1.5|20|burn@.4:2', '화둔 · 불꽃 장벽|0|30|self shield:.25 counter:1', '화둔 · 홍련 회오리|4.5|0|burn:3 hits:2'],
  suiton: ['수둔술', 2, 'water', 'psy', 'train inh', 'shinobi', 'psy+2 wil+2', '물 위를 걷고, 물속에서 숨 쉬고, 물을 칼날로 바꾼다. 비 오는 날의 닌자는 무섭다.', '수둔 · 물 수리검|1.5|20|hits:2 slow@.3:2', '수둔 · 안개 숨기|0|25|self dodge:2 en+10', '수둔 · 대폭포|4.4|0|weak:2 slow:2'],
  doton: ['토둔술', 2, 'earth', 'str', 'train inh', 'shinobi', 'def+3 str+1', '땅속으로 숨어들고 땅을 벽으로 세운다. 두더지와 사이가 좋다.', '토둔 · 바위 창|1.5|20|brk@.4:2', '토둔 · 흙벽|0|25|self shield:.3', '토둔 · 대지 함몰|4.4|0|stun@.5 brk:2'],
  utsusemi: ['공선술', 2, 'phys', 'mix', 'train', 'shinobi', 'spd+3 int+1', '매미가 허물을 벗듯, 맞는 순간 통나무와 자리를 바꾼다. 통나무는 늘 품에 있다.', '배후 기습|1.5|20|crit+.3', '매미 허물|0|20|self dodge:2 counter:1', '허물 연환격|4.5|0|hits:4 crit+.3'],
  kousi: ['강사술', 3, 'phys', 'int', 'train inh', 'shinobi', 'spd+3 int+3', '머리카락보다 가는 강철 실을 손가락으로 다룬다. 실에 걸리면 바위도 잘린다.', '강철 실 베기|1.6|20|bleed@.5:3', '거미줄 결박|1.0|30|slow@.8:2 stun@.3', '천라지망|4.7|0|hits:5 bleed:3'],
  kagenui: ['그림자 꿰매기', 3, 'dark', 'int', 'train inh', 'shinobi', 'int+3 spd+3', '그림자에 쿠나이를 꽂으면 그 주인도 움직이지 못한다. 해가 지면 더 강해진다.', '그림자 쿠나이|1.5|20|stun@.3', '그림자 꿰매기|0.8|30|stun@.7 seal@.4:2', '만영 봉쇄|4.6|0|stun seal:2'],
  reiju: ['영수 계약', 4, 'nature', 'mix', 'pact inh', 'shinobi', 'str+3 wil+3 hp+20', '피로 서명한 두루마리 너머에서 집채만 한 늑대와 매가 불려 나온다. 둘 다 말이 많다.', '영수의 발톱|1.7|20|bleed@.4:2', '영수 소환|0|35|summon:3', '대영수 강림|5.0|0|giant stun@.4'],
  kuji: ['구자인', 3, 'light', 'psy', 'train div', 'shinobi', 'wil+3 psy+3', '아홉 글자의 인을 맺으면 몸과 마음이 하나로 모인다. 손가락이 꼬이면 처음부터 다시 한다.', '구자 · 파사|1.5|20|bane:dark', '구자 · 호신|0|30|self shield:.25 cleanse en+10', '구자 · 전인 결집|4.6|0|true seal:2'],

  /* 퇴마·음양사 */
  shikigami: ['식신술', 2, 'mind', 'int', 'train pact', 'onmyo', 'int+3 wil+1', '종이를 접어 숨을 불어 넣으면 학이 되고 여우가 된다. 가끔 말을 안 듣는다.', '종이학 떼|1.4|20|hits:3', '식신 호위|0|30|summon:3', '십이신장 강림|4.6|0|summon:4 hits:4'],
  ofuda: ['파마 부적', 1, 'light', 'int', 'train relic', 'onmyo', 'int+2 wil+1', '붓으로 쓴 부적 한 장이 요괴를 태운다. 글씨가 엉망이면 효과도 엉망이다.', '부적 투척|1.4|15|bane:dark', '봉인부|0.8|30|seal@.6:2', '만장 부적|4.0|0|seal:2 hits:3'],
  gomang: ['오망성 봉인', 3, 'space', 'int', 'train inh', 'onmyo', 'int+4 def+2', '다섯 꼭짓점의 별을 그리면 그 안의 모든 것이 멈춘다. 별을 그리는 속도가 곧 실력이다.', '별 긋기|1.5|20|slow@.4:2', '오망 결계|0|30|self shield:.3 reflect:1', '오망 대봉인|4.7|0|seal:3 stun@.5'],
  hyoi: ['빙의술', 4, 'mind', 'mix', 'pact inh', 'onmyo', 'psy+3 wil+3 str+2', '옛 무사의 혼을 몸에 받아들인다. 빙의한 동안의 기억은 없는데, 손바닥의 굳은살은 남는다.', '빙의 일격|1.7|20|crit+.3', '혼 받아들이기|0|35|form:3', '영혼 합일|5.0|0|true hits:2'],
  hanyo: ['반요의 피', 3, 'dark', 'str', 'blood curse', 'onmyo', 'str+3 spd+2 hp+15', '몸속 절반이 요괴다. 달이 차면 손톱이 길어지고 눈이 금빛으로 변한다.', '요괴 손톱|1.6|20|bleed@.5:2', '요괴화|0|25|form:3', '백귀 해방|4.7|0|drain:.3 fear@.5:2'],
  taimaken: ['퇴마검', 2, 'light', 'str', 'train relic', 'onmyo', 'str+2 wil+2', '천 년 동안 요괴를 베어 온 칼. 요괴가 가까이 오면 칼집이 운다.', '파사 일섬|1.5|20|bane:dark', '칼의 울음|0|25|self crit+.4 atk+:.3:2', '퇴마 일도|4.5|0|pierce bane:dark'],
  kitsunebi: ['여우불', 2, 'fire', 'psy', 'blood pact', 'onmyo', 'psy+3 int+1', '푸르스름한 도깨비불이 주위를 맴돈다. 불에 홀린 사람은 길을 잃는다.', '여우불 떼|1.4|20|hits:3 burn@.3:2', '홀림|0.6|25|fear@.6:2 weak@.4:2', '천호의 불꽃|4.5|0|burn:3 fear:2'],
  raifu: ['뇌부술', 2, 'thunder', 'int', 'train relic', 'onmyo', 'int+2 spd+2', '번개를 가둔 부적. 던지면 벼락이 떨어진다. 비 오는 날엔 젖지 않게 품에 넣고 다닌다.', '뇌부 투척|1.5|20|stun@.2', '뇌부 연쇄|2.1|40|hits:3 stun@.15', '천뢰 부적진|4.5|0|stun@.5 hits:3'],
  kimon: ['귀문 개방', 5, 'dark', 'psy', 'pact curse', 'onmyo', 'psy+5 wil+3 int+2', '귀신이 드나드는 북동쪽 문을 몸 안에 열었다. 문 너머의 것들이 밤마다 당신 이름을 부른다.', '귀문의 손|1.8|25|curse@.5:3', '백귀야행|0|40|summon:4 fear:2', '귀문 완전 개방|5.4|0|fear:2 curse:3 drain:.3'],

  /* 거대 로봇 */
  acepilot: ['에이스의 감', 3, 'tech', 'int', 'train bond', 'mecha', 'int+3 spd+3', '수백 번의 출격이 남긴 감각. 적이 방아쇠를 당기기 전에 이미 피하고 있다.', '선회 사격|1.5|20|hits:2 crit+.2', '배럴 롤|0|20|self dodge:2 counter:1', '에이스 기동|4.7|0|hits:4 crit+.4'],
  pilebunker: ['파일 벙커', 2, 'tech', 'str', 'tech graft', 'mecha', 'str+3 def+1', '팔뚝에 단 강철 말뚝을 화약으로 박아 넣는다. 한 발 쏠 때마다 어깨가 빠질 것 같다.', '말뚝 사출|1.7|25|brk@.5:2 sac:.03', '재장전|0|20|self atk+:.4:2 en+10', '전탄 사출|4.6|0|pierce brk:3'],
  plasmablade: ['플라스마 블레이드', 2, 'thunder', 'str', 'tech', 'mecha', 'str+2 spd+2', '손잡이에서 뻗어 나온 수천 도의 칼날. 장갑판도 버터처럼 잘린다.', '플라스마 베기|1.5|20|burn@.3:2', '이도류 전개|1.9|35|hits:2 pierce', '출력 한계 일섬|4.5|0|pierce burn:2'],
  bitdrone: ['원격 무장 드론', 3, 'tech', 'int', 'tech bond', 'mecha', 'int+4 spd+2', '생각만으로 조종하는 작은 무장 드론 여섯 기. 하나하나 이름을 붙여 줬다.', '전방위 사격|1.4|20|hits:4', '드론 방진|0|30|self shield:.25 dodge:1', '전기 일제 사격|4.7|0|hits:6'],
  gattai: ['합체 기동', 4, 'tech', 'mix', 'tech bond', 'mecha', 'str+4 def+3 hp+20', '흩어져 있던 기체들이 하나로 합쳐진다. 합체 구호를 생략하면 합체가 안 된다.', '합체 펀치|1.7|20|stun@.2', '합체!|0|35|form:3', '최종 합체 일격|5.0|0|giant stun@.5'],
  reactorheart: ['반응로 심장', 3, 'fire', 'str', 'graft tech', 'mecha', 'str+3 hp+20 wil+1', '심장 대신 소형 반응로가 뛴다. 열이 오르면 등에서 증기가 뿜어진다.', '과열 주먹|1.6|20|burn@.4:2', '노심 개방|0|25|self atk+:.5:2 sac:.05', '멜트다운 블로|4.7|0|burn:3 sac:.08'],
  gravcannon: ['중력 붕괴포', 4, 'space', 'psy', 'tech', 'mecha', 'psy+5 int+3', '작은 블랙홀을 포탄으로 쏜다. 쏠 때마다 반동으로 몸이 뒤로 밀린다.', '중력탄|1.6|20|slow@.5:2', '사상의 지평|1.2|35|brk@.6:2 slow:2', '중력 붕괴포 발사|5.1|0|pierce slow:3'],
  alloyarmor: ['특수 합금 장갑', 2, 'earth', 'str', 'tech graft', 'mecha', 'def+4 hp+10', '전함 장갑을 몸에 두른다. 문을 지날 때는 옆으로 걷는다.', '장갑 돌진|1.5|20|stun@.15', '전면 장갑|0|25|self def+:.5:3 counter:1', '장갑 파쇄탄|4.4|0|brk:3'],

  /* 이세계 판타지 */
  appraise: ['감정', 2, 'mind', 'int', 'sys past', 'isekai', 'int+4', '눈앞의 모든 것에 설명 창이 뜬다. 적의 약점도, 오늘 점심의 열량도.', '약점 간파|1.4|20|brk@.5:2', '정밀 감정|0|20|self crit+.5 en+15', '약점 일점 돌파|4.4|0|true crit+.3'],
  herogift: ['용사의 가호', 4, 'light', 'str', 'div sys', 'isekai', 'str+3 wil+3 psy+2', '이 세계의 여신이 내린 가호. 용사만 뽑을 수 있다는 성검이 손에 꼭 맞는다.', '성검 베기|1.7|20|bane:dark', '용사의 결의|0|30|self atk+:.4:3 cleanse', '성검 해방|5.0|0|pierce bane:dark'],
  maouheir: ['마왕의 혈통', 5, 'dark', 'mix', 'blood past', 'isekai', 'str+4 psy+4 wil+2', '전생에 마왕이었다. 이번 생에는 착하게 살려는데, 마력이 자꾸 새어 나온다.', '마왕의 손짓|1.8|25|fear@.5:2', '마왕의 위압|0|35|domain:3 fear:1', '멸망의 마도|5.4|0|curse:3 drain:.3'],
  seirei: ['정령 마법', 2, 'water', 'psy', 'pact bond', 'isekai', 'psy+2 wil+2', '물의 정령과 계약했다. 정령은 당신의 말보다 기분을 더 잘 알아듣는다.', '정령의 물살|1.4|20|slow@.4:2', '정령의 치유|0|30|self heal:.25 cleanse', '대정령 소환|4.4|0|summon:3 weak:2'],
  holymaiden: ['성녀의 기도', 3, 'light', 'psy', 'div bond', 'isekai', 'wil+4 hp+20', '기도하면 상처가 닫히고 마물이 물러난다. 성녀라고 불리는 게 아직 어색하다.', '정화의 빛|1.3|20|cleanse bane:dark', '성역|0|35|self heal:.35 regen:.06:3', '대성녀의 기적|4.4|0|heal:.4 bane:dark'],
  dragonrider: ['용기사', 4, 'fire', 'str', 'bond pact', 'isekai', 'str+4 spd+3 hp+15', '알에서 깨어날 때부터 키운 붉은 용과 함께 싸운다. 용은 당신을 엄마로 안다.', '용의 숨결|1.7|20|burn@.5:2', '용과 함께 비상|0|30|self dodge:2 atk+:.3:2', '용기사 급강하|5.0|0|burn:3 stun@.4'],
  farmer: ['최강 농부', 2, 'earth', 'str', 'sys past', 'isekai', 'str+3 def+1 hp+10', '이세계에서 받은 직업이 [농부]였다. 괭이질 한 번에 언덕 하나가 갈아엎어진다.', '괭이질|1.5|20|brk@.4:2', '수확의 기쁨|0|25|self heal:.2 regen:.05:3', '대지 개간|4.4|0|stun@.4 brk:2'],
  itembox: ['아이템 박스', 2, 'space', 'int', 'sys past', 'isekai', 'int+3 spd+1', '허공에 손을 넣으면 뭐든 들어가고 뭐든 나온다. 안에서는 시간이 멈춰 있어 빵이 안 상한다.', '꺼내서 던지기|1.4|20|hits:3', '비상 물자|0|30|self heal:.2 en+20', '창고 대방출|4.4|0|hits:6'],
  frostmage: ['빙결 마법', 2, 'ice', 'psy', 'train sys', 'isekai', 'psy+3 int+1', '마법 학원 수석의 빙결 마법. 영창을 한 줄로 줄이는 데 삼 년을 썼다.', '얼음 창|1.5|20|freeze@.25', '빙벽|0|25|self shield:.3', '영구 동토|4.5|0|freeze@.6 slow:3'],

  /* 보편: 얼음·번개·대지·물·기술 */
  glacier: ['빙하의 심장', 3, 'ice', 'str', 'inn mut', 'gen', 'def+4 hp+20', '심장이 얼음처럼 차갑고 단단하다. 맞을수록 몸이 얼어붙어 더 단단해진다.', '빙하 주먹|1.6|20|freeze@.25', '빙하 갑주|0|30|self shield:.3 counter:2', '빙하기|4.7|0|freeze@.6 brk:2'],
  blizzard: ['눈보라 군주', 4, 'ice', 'psy', 'inn blood', 'gen', 'psy+5 wil+3', '지나간 자리에 한겨울이 남는다. 한여름에 태어났는데도.', '눈보라|1.5|20|hits:3 slow@.4:2', '백색 장막|0|30|self dodge:2 def+:.3:2', '절대 한파|5.0|0|freeze@.7 slow:3'],
  icesculpt: ['얼음 조각가', 2, 'ice', 'int', 'inn train', 'gen', 'int+2 psy+2', '얼음으로 무엇이든 조각한다. 늑대를 깎으면 늑대가 일어나 달린다.', '얼음 늑대|1.4|20|freeze@.2', '얼음 기사단|0|30|summon:3', '빙결 정원|4.4|0|freeze@.5 hits:3'],
  stormcall: ['폭풍 소환', 3, 'thunder', 'psy', 'inn mut', 'gen', 'psy+4 spd+2', '하늘을 올려다보면 구름이 모인다. 소풍 가는 날엔 꼭 비가 온다.', '낙뢰|1.6|20|stun@.25', '뇌운|1.0|30|stun@.4 slow:2', '천둥의 심판|4.8|0|stun@.6 pierce'],
  plasmabody: ['플라스마 체질', 2, 'thunder', 'str', 'mut tech', 'gen', 'str+2 spd+2', '몸이 번개로 바뀐다. 주먹이 곧 벼락이다. 머리는 늘 정전기로 서 있다.', '뇌격 주먹|1.5|20|stun@.15', '번개 몸|0|20|self dodge:2 en+10', '뇌신 돌진|4.5|0|stun@.5 hits:2'],
  seismic: ['지진 발생', 3, 'earth', 'psy', 'inn mut', 'gen', 'psy+3 def+3', '발을 구르면 땅이 운다. 건물 안에서는 발소리를 죽인다.', '진동파|1.5|20|stun@.2', '단층 붕괴|2.3|40|brk@.6:2 slow@.4:2', '대지진|4.7|0|stun@.5 brk:2'],
  golemcall: ['골렘 창조', 2, 'earth', 'int', 'inn train', 'gen', 'int+2 def+2', '진흙 인형에 숨을 불어 넣으면 일어선다. 일은 잘하는데 융통성이 없다.', '골렘의 주먹|1.5|20|stun@.15', '골렘 방벽|0|30|summon:2 shield:.15', '거대 골렘|4.5|0|giant stun@.4'],
  magma: ['용암 조종', 3, 'earth', 'psy', 'inn mut', 'gen', 'psy+3 str+3', '땅 밑의 용암을 불러 올린다. 신발이 남아나질 않는다.', '용암탄|1.6|20|burn@.5:2', '용암 해자|0|30|self shield:.2 counter:2', '분화|4.8|0|burn:3 brk:2'],
  tide: ['조수 조종', 3, 'water', 'psy', 'inn blood', 'gen', 'psy+3 wil+3', '달처럼 물을 끌어당긴다. 밀물과 썰물이 당신 숨소리에 맞춰 움직인다.', '밀물|1.5|20|slow@.4:2', '썰물의 장벽|0|30|self shield:.3 regen:.04:3', '대해일|4.7|0|weak:2 slow:2 hits:2'],
  rainmaker: ['비를 부르는 자', 1, 'water', 'psy', 'inn mut', 'gen', 'wil+2 psy+1', '마음이 울적하면 비가 온다. 그래서 늘 웃으려고 애쓴다.', '빗줄기 화살|1.3|15|hits:2', '단비|0|25|self heal:.2 regen:.04:3', '장대비|3.9|0|slow:2 weak@.5:2'],
  botmaster: ['기계 군단', 3, 'tech', 'int', 'inn tech', 'gen', 'int+4 def+2', '근처의 기계가 전부 당신 편이 된다. 자판기가 공짜로 음료를 내준다.', '드론 돌격|1.5|20|hits:3', '기계 호위대|0|30|summon:3', '기계 대행진|4.7|0|hits:5 brk:2'],
  inventor: ['천재 발명가', 2, 'tech', 'int', 'inn train', 'gen', 'int+3 def+1', '고물상에서 주운 부품으로 무엇이든 만든다. 가끔 폭발한다.', '즉석 발명품|1.5|20|luck', '자동 포탑|0|30|summon:2', '시제품 대폭발|4.5|0|burn:2 luck']
});

/* 원래 능력에 새 효과와 새 길을 덧붙인다 */
(() => {
  const set = (id, i, v) => { if (POWERS_RAW[id]) POWERS_RAW[id][i] = v; };
  const addSrc = (id, r) => { if (POWERS_RAW[id] && !POWERS_RAW[id][4].split(' ').includes(r)) POWERS_RAW[id][4] += ' ' + r; };
  set('clone', 9, '분신 방벽|0|25|self clone:2 shield:.1');
  set('timestop', 9, '멈춘 시간|0|45|tstop en+10');
  set('timestop', 10, '시간이 멈춘 세계|5.0|0|true tstop');
  set('copy', 9, '거울 반사|0|30|self reflect:1 counter:1');
  set('stoneTime', 9, '시간 되감기|0|40|self rewind heal:.3');
  set('titanTime', 9, '시간 역행|0|40|self rewind heal:.25');
  set('shadowarmy', 9, '일어나라|0|35|summon:4');
  set('tamer', 9, '펫 소환|0|30|summon:3 shield:.15');
  set('gamma', 8, '분노의 강타|1.8|20|sac:.03 rage');
  set('berserk', 8, '광전사의 도끼|1.7|15|sac:.05 rage');
  set('beast', 9, '야성 해방|0|30|form:3');
  set('oniblood', 9, '오니화|0|25|form:3 regen:.04:3');
  set('volkodlak', 9, '달의 포효|0|20|form:3');
  set('mystic', 9, '거울 차원|0|30|self reflect:1 shield:.15');
  set('aegis', 9, '절대 방패|0|30|self shield:.3 reflect:1');
  set('conqueror', 9, '패왕의 영역|0|30|domain:3 fear@.5:1');
  set('heavendemon', 9, '천마군림|0|30|domain:3 fear:1');
  set('babayaga', 9, '마녀의 저주|1.1|30|curse:3 weak:2');
  set('mummy', 10, '왕가의 저주|4.2|0|weak:3 curse:3');
  set('seventytwo', 9, '털 분신|0|25|self clone:3');
  set('trickster', 9, '거짓 분신|0|25|self clone:3');
  set('maya', 9, '거짓 세계|0|30|self clone:2 dodge:1');
  set('plunder', 8, '빼앗기|1.6|25|drain:.4 rob');
  set('deathless', 9, '죽음 숨기기|0|35|self invuln regen:.05:3');
  set('quantum', 8, '양자 중첩 타격|1.5|20|echo');
  set('necro', 8, '금단의 주문|1.8|25|fear@.5:2 curse@.4:2');
  for (const [id, r] of [['dreamer', 'dream'], ['precog', 'dream'], ['maya', 'dream'], ['madness', 'dream'], ['evileye', 'graft'], ['symbiote', 'graft'], ['cyborg', 'graft'], ['nanomachine', 'graft'], ['mummy', 'curse'], ['babayaga', 'curse'], ['gorgon', 'curse'], ['banshee', 'curse'], ['volkodlak', 'curse'], ['necro', 'curse'], ['legion', 'curse']]) addSrc(id, r);
})();

// 무능력자가 쓰는 인간의 기술
const HUMAN_KIT = { n: '인간의 기술', sk: ['급소 찌르기|1.5|20|crit+.3', '간파|0|20|self dodge:1 crit+.4 en+10'], u: '한계 돌파|4.8|0|true' };

const POWERS = {};
for (const [id, a] of Object.entries(POWERS_RAW)) {
  const sk = s => { const [n, m, c, ...fx] = s.split('|'); return { n, m: +m, c: +c, fx: (fx.join('|') || '').trim() }; };
  POWERS[id] = { id, n: a[0], r: a[1], e: a[2], t: a[3], src: a[4].split(' '), w: a[5], st: a[6], d: a[7], s1: sk(a[8]), s2: sk(a[9]), u: sk(a[10]) };
}
