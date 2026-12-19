/* 각성 연대기 — 세계 자료: 나라, 출생 배경, 세계(영역), 동료, 물건, 주인공 초상.
   img: AI 일러스트 열쇠(있으면 사진, 없으면 bg/p로 그린 그림). */
'use strict';

const COUNTRIES = {
  kr: { n: '대한민국', city: '서울', img: 'k_kr', bg: 'kr', home: 'gate', d: '30년 전 세계 최초의 게이트가 열린 나라. 헌터 협회와 오래된 무당 집안이 한 도시에 산다.', m: ['도윤', '하준', '서준', '이안', '시우'], f: ['서아', '지유', '하린', '윤슬', '다온'], s: ['김', '이', '박', '최', '강', '한', '윤'] },
  jp: { n: '일본', city: '도쿄', img: 'k_jp', bg: 'jp', home: 'acad', d: '능력자를 ‘히어로 면허’로 관리하는 나라. 요괴와 음양사의 전통도 여전하다.', m: ['렌', '하루토', '소타', '카이토', '유마'], f: ['히나', '유이', '아오이', '사쿠라', '리코'], s: ['사토 ', '쿠로사와 ', '타카하시 ', '스즈키 '] },
  cn: { n: '중국', city: '베이징', img: 'k_cn', bg: 'cn', home: 'east', d: '무림 문파가 아직도 산에 있다. 천마신교의 부활 소문이 돈다.', m: ['하오란', '위천', '쯔쉬안', '롱', '진'], f: ['메이린', '시아', '링', '유에', '루오시'], s: ['리 ', '왕 ', '장 ', '천 '] },
  us: { n: '미국', city: '뉴욕', img: 'k_us', bg: 'us', home: 'hero', d: '히어로 팀 ‘파라곤 이니셔티브’의 본거지. 빌런의 수도 세계 최고다.', m: ['제이크', '노아', '일라이', '루카스', '마커스'], f: ['에이바', '매디', '클로이', '제시', '노라'], s: ['', '', ''] },
  uk: { n: '영국', city: '런던', img: 'k_uk', bg: 'uk', home: 'celt', d: '호수의 안개 너머에 아발론이 있다는 나라. 원탁의 후예들이 비밀 결사를 이끈다.', m: ['아서', '올리버', '해리', '에드먼드'], f: ['엘리', '그레이스', '이모젠', '로즈'], s: [''] },
  no: { n: '노르웨이', city: '베르겐', img: 'k_no', bg: 'no', home: 'norse', d: '피오르 위로 비프로스트가 걸리는 밤이 있다. 룬을 읽는 노인들이 산다.', m: ['에이릭', '시구르드', '비요른', '라그나르'], f: ['잉그리드', '솔베이그', '아스트리드', '시그리드'], s: [''] },
  gr: { n: '그리스', city: '아테네', img: 'k_gr', bg: 'gr', home: 'greek', d: '올림포스의 신들이 다시 인간사에 끼어들기 시작했다. 신탁이 또 맞았다.', m: ['니코스', '레안드로스', '테오', '디미트리스'], f: ['엘레니', '다프네', '이오', '칼리아'], s: [''] },
  it: { n: '이탈리아', city: '로마', img: 'k_it', bg: 'it', home: 'bible', d: '콜로세움 지하에 천사와 악마의 전쟁 기록이 잠들어 있다. 퇴마사 기사단의 나라.', m: ['마르코', '레오나르도', '로렌초', '다리오'], f: ['줄리아', '비앙카', '키아라', '소피아'], s: [''] },
  eg: { n: '이집트', city: '카이로', img: 'k_eg', bg: 'eg', home: 'egypt', d: '피라미드 아래 두아트로 가는 길이 열렸다. 밤마다 태양선이 지하의 강을 건넌다.', m: ['오마르', '카림', '세티', '유세프'], f: ['나디아', '라일라', '누르', '아마니'], s: [''] },
  in: { n: '인도', city: '바라나시', img: 'k_in', bg: 'in', home: 'india', d: '갠지스의 등불 사이로 나가와 락샤사가 오간다. 차크라 수행자들이 강가에 앉아 있다.', m: ['아르준', '라훌', '비크람', '데브'], f: ['프리야', '아나냐', '메에라', '이샤'], s: [''] },
  mx: { n: '멕시코', city: '멕시코시티', img: 'k_mx', bg: 'mx', home: 'aztec', d: '태양의 피라미드가 다시 맥박친다. 재규어 전사단이 도시의 밤을 지킨다.', m: ['마테오', '디에고', '산티아고', '이스칼리'], f: ['시메나', '루시아', '이찰', '발레리아'], s: [''] },
  ru: { n: '러시아', city: '모스크바', img: 'k_ru', bg: 'ru', home: 'slav', d: '옛 초능력 연구소의 실험체들이 아직 숲에 숨어 산다. 닭다리 오두막을 봤다는 사람도.', m: ['이반', '드미트리', '알렉세이', '미하일'], f: ['아나스타샤', '나타샤', '예카테리나', '마리나'], s: [''] },
  br: { n: '브라질', city: '리우데자네이루', img: 'k_br', bg: 'br', home: 'sea', d: '그랜드 오션으로 가는 항로가 시작되는 항구. 아마존 깊은 곳에선 열매가 열린다.', m: ['카이우', '하파엘', '티아구', '브루누'], f: ['이자벨라', '루아나', '마리아나', '카밀라'], s: [''] },
  de: { n: '독일', city: '베를린', img: 'k_de', bg: 'de', home: 'norse', d: '니벨룽의 보물과 용의 피 전설이 살아 있는 나라. 브란덴부르크 문 위로 오로라가 뜬 적이 있다.', m: ['지크프리트', '레온', '루카스', '펠릭스'], f: ['한나', '미아', '리나', '클라라'], s: [''] },
  iq: { n: '이라크', city: '바빌론', img: 'k_iq', bg: 'iq', home: 'meso', d: '인류 최초의 도시들이 있던 땅. 운명의 서판 조각이 사막에서 발굴되었다.', m: ['아미르', '사밀', '하이다르', '자이드'], f: ['레일라', '야스민', '사나', '누르'], s: [''] },
  sea: { n: '해상(무국적)', city: '그랜드 오션', img: 'k_sea', bg: 'sea', home: 'sea', d: '해적선 갑판에서 태어났다. 국적은 없고 현상금만 있다.', m: ['레드', '노아', '키드', '바다'], f: ['마린', '코랄', '루나', '스톰'], s: [''] }
};

// 출생 배경: w=가중치(합 100). fx=시작 보정. pool=선천 능력이 끌리는 출처.
const FAMILIES = [
  { id: 'plain', n: '평범한 가정', w: 30, d: '평범한 부모님. 대신 사랑은 넘쳤다.', fx: 'wil+3 hp+10' },
  { id: 'orphan', n: '보육원 출신', w: 10, d: '기댈 곳은 자신뿐. 그래서 더 단단해졌다.', fx: 'wil+5 spd+2' },
  { id: 'hero', n: '히어로 가문', w: 8, d: '부모 둘 다 현역 히어로. 기대가 무겁다.', fx: 'fame+10 str+2 psy+2', pool: 'hero acad' },
  { id: 'villain', n: '빌런의 자식', w: 6, d: '아버지는 수배 중인 빌런이다. 학교에서 다들 안다.', fx: 'kar-8 int+3 spd+1', pool: 'dark' },
  { id: 'lab', n: '연구소 태생', w: 6, d: '인공 자궁에서 태어났다. 이름 대신 번호로 불렸다.', fx: 'int+4 psy+2', pool: 'mut tech' },
  { id: 'rich', n: '재벌가', w: 6, d: '돈으로 살 수 있는 건 다 있다. 능력만 빼고.', fx: 'gold+300 int+2', pool: 'tech' },
  { id: 'martial', n: '무가(武家)', w: 6, d: '대대로 무술을 이어온 집안. 걸음마보다 마보가 먼저였다.', fx: 'str+3 def+3', pool: 'train' },
  { id: 'divine', n: '신의 혈통', w: 5, d: '먼 조상이 신이었다고 한다. 피가 남들보다 뜨겁다.', fx: 'hp+20 wil+2', pool: 'div' },
  { id: 'shaman', n: '무당 집안', w: 5, d: '할머니가 큰무당이다. 어릴 때부터 귀신이 보였다.', fx: 'wil+3 int+2', pool: 'bond' },
  { id: 'pirate', n: '해적 가문', w: 5, d: '바다 사나이의 피. 현상금이 대물림된다.', fx: 'spd+3 gold+80 kar-3', pool: 'sea' },
  { id: 'mage', n: '마법사 가문', w: 5, d: '서재에 금서가 굴러다니는 집.', fx: 'int+4 psy+2', pool: 'train' },
  { id: 'nephil', n: '천사의 후손', w: 3, d: '천사와 인간의 피가 섞였다는 가문. 등에 날개 자국이 있다.', fx: 'str+3 hp+20', pool: 'bible' },
  { id: 'alien', n: '외계 혼혈', w: 3, d: '어머니가 별에서 왔다. 햇빛을 받으면 힘이 난다.', fx: 'str+3 psy+3', pool: 'cosmic' },
  { id: 'dragon', n: '용의 혈족', w: 2, d: '몸 어딘가에 비늘이 있다. 화가 나면 눈동자가 세로로 선다.', fx: 'hp+30 def+3', pool: 'dragon' }
];

// 세계(영역). 각 세계: 잡몹 3, 강적 1, 보스 1, 고유 사건.
const REALMS = {
  norse: { n: '아홉 세계', u: '북유럽 신화', d: '이그드라실의 가지 끝. 신들의 황혼이 다가오고, 사슬에 묶인 늑대가 이빨을 간다.', img: 'r_norse', bg: 'asgard', mimg: 'm_norse', mob: ['draugr', 'frostwolf', 'darkelf'], elite: 'hrungnir', boss: 'fenrir', ev: ['no1', 'no2', 'no3', 'no4'] },
  greek: { n: '올림포스', u: '그리스·로마 신화', d: '구름 위의 신전과 땅 밑의 명계. 신들은 변덕스럽고, 티탄의 왕이 타르타로스를 부수고 나왔다.', img: 'r_greek', bg: 'olympus', mimg: 'm_greek', mob: ['harpy', 'spartoi', 'gorgon'], elite: 'minotaur', boss: 'kronos', ev: ['gr1', 'gr2', 'gr3', 'gr4'] },
  bible: { n: '천계와 심연', u: '성서', d: '빛의 문과 불타는 심연 사이. 타락한 천사들이 군단을 모으고, 바다 깊은 곳에서 리바이어던이 깨어난다.', img: 'r_bible', bg: 'heaven', mimg: 'm_bible', mob: ['fallen', 'locust', 'giantnephil'], elite: 'legion', boss: 'leviathan', ev: ['bi1', 'bi2', 'bi3', 'bi4'] },
  hero: { n: '엠파이어 시티', u: '히어로 코믹스', d: '하늘을 나는 영웅과 슈트를 입은 악당의 도시. 파라곤 이니셔티브가 원초석을 쫓고 있다.', img: 'r_hero', bg: 'city', mimg: 'm_hero', mob: ['merc', 'mutant', 'drones'], elite: 'helix', boss: 'werk', ev: ['he1', 'he2', 'he3', 'he4'] },
  sea: { n: '그랜드 오션', u: '해적 모험', d: '마해의 열매와 기백이 지배하는 바다. 해군과 해적, 그리고 해왕류가 섬마다 싸운다.', img: 'r_sea', bg: 'ocean', mimg: 'm_sea', mob: ['marine', 'seaking', 'fishpirate'], elite: 'grave', boss: 'helgard', ev: ['se1', 'se2', 'se3', 'se4'] },
  acad: { n: '영웅 사회', u: '히어로 아카데미', d: '능력자 열에 여덟이 사는 사회. 영웅 면허를 가진 자와 빼앗으려는 자.', img: 'r_acad', bg: 'academy', mimg: 'm_acad', mob: ['thug', 'kaijin', 'escapee'], elite: 'herokiller', boss: 'thiefking', ev: ['ac1', 'ac2', 'ac3', 'ac4'] },
  east: { n: '동방 무림', u: '무협·요괴·저승', d: '안개 낀 산의 문파, 밤의 요괴, 저승사자의 명부. 천마가 다시 강호에 나타났다.', img: 'r_east', bg: 'wuxia', mimg: 'm_east', mob: ['jiangshi', 'yogoe', 'demonsect'], elite: 'gumiho', boss: 'cheonma', ev: ['ea1', 'ea2', 'ea3', 'ea4'] },
  egypt: { n: '두아트', u: '이집트 신화', d: '태양선이 밤마다 건너는 지하의 강. 심장을 저울에 다는 심판이 기다린다.', img: 'r_egypt', bg: 'duat', mimg: 'm_egypt', mob: ['mummyw', 'scarabs', 'jackalguard'], elite: 'sphinx', boss: 'set', ev: ['eg1', 'eg2', 'eg3'] },
  india: { n: '랑카와 성스러운 강', u: '인도 서사시', d: '라마야나의 전장. 열 개의 머리를 가진 마왕의 황금 성이 바다 건너에 있다.', img: 'r_india', bg: 'ghat', mimg: 'm_india', mob: ['rakshasa', 'nagaw', 'asuraw'], elite: 'kumbha', boss: 'ravana', ev: ['in1', 'in2', 'in3'] },
  celt: { n: '아발론', u: '켈트·아서왕 전설', d: '안개의 섬, 호수의 검, 성배. 바다 건너 포모르의 외눈 왕이 눈꺼풀을 들어 올리려 한다.', img: 'r_celt', bg: 'avalon', mimg: 'm_celt', mob: ['faeknight', 'banshee', 'fomorian'], elite: 'greenknight', boss: 'balor', ev: ['ce1', 'ce2', 'ce3'] },
  aztec: { n: '믹틀란', u: '아즈텍 신화', d: '다섯 번째 태양의 시대. 흑요석 거울 속 밤의 신이 세계를 다시 끝내려 한다.', img: 'r_aztec', bg: 'mictlan', mimg: 'm_aztec', mob: ['jaguarw', 'eaglew', 'skullpriest'], elite: 'tzitzimitl', boss: 'tezca', ev: ['az1', 'az2', 'az3'] },
  slav: { n: '검은 숲', u: '슬라브 민담', d: '닭다리 오두막과 불새, 그리고 죽지 않는 왕. 그의 죽음은 바늘 속에, 바늘은 알 속에 있다.', img: 'r_slav', bg: 'darkwood', mimg: 'm_slav', mob: ['leshy', 'rusalka', 'volkodlak'], elite: 'zmey', boss: 'koschei', ev: ['sl1', 'sl2', 'sl3'] },
  meso: { n: '우루크', u: '메소포타미아 신화', d: '최초의 영웅왕의 도시와 백향목 숲. 숲의 수호자가 일곱 광휘를 두르고 기다린다.', img: 'r_meso', bg: 'cedar', mimg: 'm_meso', mob: ['anzu', 'gallu', 'scorpionman'], elite: 'bullheaven', boss: 'humbaba', ev: ['me1', 'me2', 'me3'] },
  cthulhu: { n: '르뤼에', u: '크툴루 신화', d: '별이 바로 서면 가라앉은 도시가 떠오른다. 꿈을 꾸는 자가 깨어나기 직전이다.', img: 'r_cthulhu', bg: 'rlyeh', mimg: 'm_cthulhu', mob: ['deepone', 'cultist', 'migo'], elite: 'shoggoth', boss: 'cthulhu', ev: ['ct1', 'ct2', 'ct3'] },
  gate: { n: '붉은 게이트', u: '헌터 웹툰', d: '도시 한복판에 열린 차원문. 헌터 등급과 시스템 메시지가 지배하는 던전의 세계.', img: 'r_gate', bg: 'gate', mimg: 'm_gate', mob: ['goblins', 'orc', 'lich'], elite: 'antqueen', boss: 'gatelord', ev: ['ga1', 'ga2', 'ga3', 'ga4'] },
  cyber: { n: '궤도 도시', u: 'SF·사이버펑크', d: '지구 궤도의 거대 정거장. 의체와 나노머신, 그리고 스스로 신이 된 인공지능.', img: 'r_cyber', bg: 'station', mimg: 'm_cyber', mob: ['cdrone', 'cyborgm', 'nanoswarm'], elite: 'alienknight', boss: 'omnibus', ev: ['cy1', 'cy2', 'cy3'] },
  shinobi: { n: '가스미 골짜기', u: '닌자 활극', d: '안개에 잠긴 산골짜기의 숨은 마을들. 닌자 가문들이 그림자 속에서 서로를 감시하고, 골짜기 밑바닥에 봉인된 여덟 머리의 뱀이 눈을 뜨려 한다.', img: 'r_shinobi', bg: 'bamboo', mimg: 'm_shinobi', mob: ['shadownin', 'kugutsu', 'karasu'], elite: 'mukuro', boss: 'orochi', ev: ['sh1', 'sh2', 'sh3', 'sh4'] },
  onmyo: { n: '백귀야행의 제도', u: '퇴마·음양사', d: '가스등이 꺼지면 요괴의 행렬이 큰길을 지나는 옛 도읍. 음양료의 결계가 하나씩 깨지고, 산 위의 오니 왕이 술잔을 든다.', img: 'r_onmyo', bg: 'shrine', mimg: 'm_onmyo', mob: ['oniw', 'nekomata', 'kasa'], elite: 'gasha', boss: 'shuten', ev: ['on1', 'on2', 'on3', 'on4'] },
  mecha: { n: '강철 방위선', u: '거대 로봇', d: '궤도의 균열에서 내려오는 침략자와 맞서는 해안 요새 도시. 거대 인형 병기가 출격하고, 바다 밑의 모함이 새끼들을 쏟아 낸다.', img: 'r_mecha', bg: 'port', mimg: 'm_mecha', mob: ['invader', 'rogueframe', 'kaijuling'], elite: 'siege', boss: 'mother', ev: ['mc1', 'mc2', 'mc3', 'mc4'] },
  isekai: { n: '베리타스 왕국', u: '이세계 판타지', d: '트럭이 아니라 균열을 넘어 도착한 검과 마법의 왕국. 모험가 길드와 상태 창이 있고, 북쪽 성에서 마왕이 깨어났다.', img: 'r_isekai', bg: 'avalon', mimg: 'm_isekai', mob: ['mimic', 'skelknight', 'wyvern'], elite: 'vargas', boss: 'nocturne', ev: ['is1', 'is2', 'is3', 'is4'] }
};

// 동료: 세계에서 만나 합류. as=전투 지원(전투당 1회), pa=상시 보정
const ALLIES = {
  brunhild: { n: '발키리 브륀힐드', r: 'norse', img: 'a_brunhild', d: '전사자의 영혼을 고르는 방패 처녀. 당신을 ‘쓸 만한 영혼’이라고 불렀다.', as: ['전사의 축복', 'heal:.3 atk+:.3:3'], pa: 'str+3', p: { g: 'f', hair: { s: 'long', c: '#f0d27a' }, eye: '#7fdcff', out: { t: 'armor', c: '#c8ccd4', a: '#e2b84a' }, acc: ['wings', 'vhelm'], el: 'light' } },
  heracles: { n: '헤라클레스', r: 'greek', img: 'a_heracles', d: '열두 과업을 끝낸 반신. 이번엔 열세 번째라며 웃었다.', as: ['열두 과업의 일격', 'ad:2.6 stun@.4'], pa: 'str+4 hp+20', p: { g: 'm', hair: { s: 'wild', c: '#3a2416' }, beard: { s: 'full', c: '#3a2416' }, eye: '#6b4a2f', out: { t: 'toga', c: '#e8dcc2', a: '#c8a040' }, acc: ['laurel'], skin: '#c98e62', el: 'phys' } },
  michael: { n: '대천사 미카엘', r: 'bible', img: 'a_michael', d: '불의 검을 든 천군의 장수. 말수가 적고 검이 빠르다.', as: ['심판의 검', 'ad:2.4 cleanse true'], pa: 'wil+4', p: { g: 'm', hair: { s: 'long', c: '#c8642a' }, eye: '#ffd84d', out: { t: 'armor', c: '#e2b84a', a: '#ffffff' }, acc: ['wings', 'halo'], el: 'light', glow: true } },
  atlas: { n: '캡틴 아틀라스', r: 'hero', img: 'a_atlas', d: '파라곤 이니셔티브의 리더. 육각 에너지 방패 하나로 도시를 지켜 왔다.', as: ['방패 전개', 'shield:.45 counter:2'], pa: 'def+4', p: { g: 'm', hair: { s: 'short', c: '#e8c35a' }, eye: '#3a7ad8', out: { t: 'suit', c: '#22406e', a: '#e8eef6' }, el: 'phys' } },
  redfin: { n: '레드 핀', r: 'sea', img: 'a_redfin', d: '쌍검을 쓰는 해적 검사. 술값은 늘 당신이 낸다.', as: ['쌍검 기백', 'ad:2.2 pierce bleed'], pa: 'spd+3 str+2', p: { g: 'm', hair: { s: 'wild', c: '#c83a2a' }, eye: '#6b4a2f', out: { t: 'pirate', c: '#8a1f1f', a: '#e2b84a' }, acc: ['eyepatch'], mouth: 'grin', el: 'phys' } },
  amane: { n: '시라누이 아마네', r: 'acad', img: 'a_amane', d: '영웅 아카데미 수석. 얼음벽을 세우는 속도가 말보다 빠르다.', as: ['빙벽', 'shield:.4 freeze@.5'], pa: 'def+2 psy+2', p: { g: 'f', hair: { s: 'bob', c: '#9fd8f0' }, eye: '#3aa0ff', out: { t: 'school', c: '#22304a' }, el: 'ice' } },
  wukong: { n: '제천대성 손오공', r: 'east', img: 'a_wukong', d: '하늘에 맞섰던 원숭이 왕. 당신의 털 한 가닥을 뽑아 가더니 분신을 만들었다.', as: ['털 분신 난무', 'ad:2.4 hits:6'], pa: 'spd+3 str+2', p: { g: 'm', hair: { s: 'wild', c: '#d8a040' }, eye: '#ffd84d', out: { t: 'armor', c: '#b3261e', a: '#e2b84a' }, acc: ['circlet', 'staff'], el: 'earth', mouth: 'grin' } },
  yeonhwa: { n: '구미호 연화', r: 'east', img: 'a_yeonhwa', d: '천 년을 산 여우. 인간이 되는 것엔 흥미를 잃었고, 당신에겐 흥미가 생겼다.', as: ['여우 구슬', 'heal:.25 stun@.5'], pa: 'psy+3', p: { g: 'f', hair: { s: 'long', c: '#e8e2d4' }, eye: '#ffd84d', out: { t: 'hanbok', c: '#f4f1ea', a: '#d23a5a' }, acc: ['foxears', 'tails9'], wc: '#f0e6d0', el: 'mind', glow: true } },
  merlin: { n: '마법사 멀린', r: 'celt', img: 'a_merlin', d: '시간을 거꾸로 사는 마법사. 당신의 결말을 이미 안다고 했다.', as: ['시간 봉인', 'seal:3 slow:3'], pa: 'int+4', p: { g: 'm', hair: { s: 'long', c: '#d6d6dc' }, beard: { s: 'long', c: '#e6e6ea' }, eye: '#7fd4ff', out: { t: 'robe', c: '#22306a', a: '#c8a040' }, acc: ['hat'], el: 'space' } },
  gilgamesh: { n: '영웅왕 길가메시', r: 'meso', img: 'a_gilgamesh', d: '삼분의 이가 신인 우루크의 왕. 불사의 풀을 잃고 나서야 웃는 법을 배웠다.', as: ['우루크의 왕권', 'ad:2.8 pierce'], pa: 'str+3 wil+2', p: { g: 'm', hair: { s: 'long', c: '#1b1a21' }, beard: { s: 'full', c: '#1b1a21' }, eye: '#6b4a2f', out: { t: 'armor', c: '#c8a040', a: '#2a4fa0' }, acc: ['crown'], skin: '#b97e55', el: 'phys' } },
  seojin: { n: 'S급 헌터 한서진', r: 'gate', img: 'a_seojin', d: '게이트 브레이크를 혼자 막아 낸 헌터. 단검 두 자루와 무표정이 전부다.', as: ['그림자 베기', 'ad:2.4 crit+.5'], pa: 'spd+3 str+2', p: { g: 'f', hair: { s: 'short', c: '#16151b' }, eye: '#8a5aff', out: { t: 'coat', c: '#16161c', a: '#8a5aff' }, el: 'dark' } },
  iris: { n: '인공지능 아이리스', r: 'cyber', img: 'a_iris', d: '기계신에게서 떨어져 나온 작은 인공지능. 당신의 전투를 0.01초 단위로 분석한다.', as: ['전술 분석', 'brk:3 weak:3 en+30'], pa: 'int+3 spd+1', p: { g: 'f', hair: { s: 'bob', c: '#e8eef4' }, eye: '#3df0ff', out: { t: 'cyber', a: '#3df0ff' }, acc: ['visor'], el: 'tech', glow: true } },
  howard: { n: '탐정 하워드 웨이트', r: 'cthulhu', img: 'a_howard', d: '르뤼에를 보고도 미치지 않은 몇 안 되는 인간. 대신 잠을 못 잔다.', as: ['옛 표식', 'cleanse seal:2 shield:.2'], pa: 'wil+3 int+2', p: { g: 'm', hair: { s: 'short', c: '#4a3a2a' }, beard: { s: 'stubble', c: '#4a3a2a' }, eye: '#4a6a4a', out: { t: 'coat', c: '#4a4036', a: '#c8b080' }, acc: ['hat'], el: 'light' } },
  itzli: { n: '재규어 전사 이츠틀리', r: 'aztec', img: 'a_itzli', d: '밤의 신을 섬기다 등을 돌린 전사. 흑요석 날 끝에 별빛이 맺힌다.', as: ['재규어 도약', 'ad:2.3 bleed crit+.3'], pa: 'str+2 spd+2', p: { g: 'm', hair: { s: 'long', c: '#16151b' }, eye: '#e2b84a', out: { t: 'bare', c: '#d8a040' }, acc: ['headband'], skin: '#a86a44', el: 'phys' } },
  vasilisa: { n: '바실리사', r: 'slav', img: 'a_vasilisa', d: '바바야가의 시험을 통과한 소녀. 주머니 속 인형이 길을 알려 준다.', as: ['인형의 조언', 'heal:.3 dodge:2'], pa: 'wil+2 int+2', p: { g: 'f', hair: { s: 'braids', c: '#c8a060' }, eye: '#3a7ad8', out: { t: 'robe', c: '#b3261e', a: '#e8dcc2' }, el: 'nature' } },
  arjuna: { n: '궁수 아르주나', r: 'india', img: 'a_arjuna', d: '서사시 속 최고의 궁수. 새의 눈만 보인다던 집중력으로 적의 약점을 꿰뚫는다.', as: ['간디바의 화살', 'ad:2.5 true'], pa: 'spd+2 int+2', p: { g: 'm', hair: { s: 'long', c: '#1b1a21' }, eye: '#6b4a2f', out: { t: 'martial', c: '#e8dcc2', a: '#e2b84a' }, acc: ['circlet'], skin: '#b07a4e', el: 'light' } },
  nefer: { n: '사제 네페르', r: 'egypt', img: 'a_nefer', d: '토트 신전의 서기 사제. 당신 심장의 무게를 재 보고 싶어 한다.', as: ['마아트의 깃털', 'heal:.35 cleanse'], pa: 'wil+2 int+2', p: { g: 'f', hair: { s: 'bob', c: '#16151b' }, eye: '#3aa0ff', out: { t: 'robe', c: '#f4f1ea', a: '#e2b84a' }, acc: ['circlet'], skin: '#b97e55', el: 'light' } },
  kaede: { n: '그림자 가문의 카에데', r: 'shinobi', img: 'a_kaede', d: '그림자 가문의 후계자. 가문의 명령보다 자기 눈을 믿기로 했다. 웃을 때만 나이가 보인다.', as: ['그림자 꿰매기', 'ad:2.0 stun@.6 seal:2'], pa: 'spd+3 int+1', p: { g: 'f', hair: { s: 'pony', c: '#16151b' }, eye: '#8a5aff', out: { t: 'martial', c: '#2a1f3a', a: '#8a5aff' }, acc: ['mask'], el: 'dark' } },
  kagetora: { n: '퇴마 무사 카게토라', r: 'onmyo', img: 'a_kagetora', d: '부적을 감은 칼 한 자루로 요괴를 베는 떠돌이 무사. 요괴에게는 무자비하고, 골목 아이들에게는 사탕을 준다.', as: ['부적 일섬', 'ad:2.5 bane:dark seal@.5:2'], pa: 'str+3 wil+1', p: { g: 'm', hair: { s: 'short', c: '#16151b' }, eye: '#e8a030', out: { t: 'military', c: '#1c2236', a: '#f4f1ea' }, acc: ['scar', 'sword'], el: 'light' } },
  kai: { n: '라이벌 파일럿 카이', r: 'mecha', img: 'a_kai', d: '방위군 2번 기체의 파일럿. 1번 기체의 에이스에게 언제나 한 끗 차로 진다. 요즘은 당신에게도 지는 중이다.', as: ['엄호 사격', 'ad:2.2 hits:3 weak@.5:2'], pa: 'spd+2 int+2', p: { g: 'm', hair: { s: 'short', c: '#d8dbe2' }, eye: '#9aa4b0', out: { t: 'military', c: '#1c2a4a', a: '#3a7ad8' }, mouth: 'grin', el: 'tech' } },
  akira: { n: '소환된 용사 아키라', r: 'isekai', img: 'a_akira', d: '고등학교 수업 중에 이 세계로 소환된 용사. 삼 년째 마왕을 쫓고 있다. 교복 넥타이를 아직도 맨다.', as: ['용사의 일격', 'ad:2.6 bane:dark'], pa: 'str+2 wil+2', p: { g: 'm', hair: { s: 'short', c: '#16151b' }, eye: '#6b4a2f', out: { t: 'armor', c: '#c8ccd4', a: '#1c2236' }, acc: ['sword'], el: 'light', glow: true } }
};

// 물건. b=전투 중 사용, p=먹으면 영구 효과, pa=소지 효과
const ITEMS = {
  potion: { n: '회복약', d: '체력을 꽤 회복한다', fx: 'heal:.4', b: 1, price: 40 },
  hipotion: { n: '고급 회복약', d: '체력을 크게 회복한다', fx: 'heal:.75', b: 1, price: 90 },
  elixir: { n: '엘릭서', d: '체력 전부 회복, 상태 이상 해제', fx: 'heal:1 cleanse', b: 1, price: 200 },
  ether: { n: '에너지 드링크', d: '에너지 60 회복', fx: 'en+60', b: 1, price: 40 },
  bomb: { n: '능력자용 수류탄', d: '적에게 큰 고정 피해', fx: 'fixed:1', b: 1, price: 60 },
  smoke: { n: '연막탄', d: '다음 공격 두 번 회피', fx: 'dodge:2', b: 1, price: 40 },
  limit: { n: '한계 돌파약', d: '리미트 게이지 +60', fx: 'lim+60', b: 1, price: 120 },
  ankh: { n: '생명의 열쇠', d: '체력을 크게 회복하고 상태 이상을 푼다', fx: 'heal:.6 cleanse', b: 1, price: 150 },
  antidote: { n: '해독제', d: '상태 이상을 풀고 체력을 조금 회복한다', fx: 'cleanse heal:.15', b: 1, price: 30 },
  ambrosia: { n: '암브로시아', d: '신들의 음식. 최대 체력 +40', fx: 'hp+40', p: 1, price: 300 },
  apple: { n: '이둔의 황금 사과', d: '모든 능력치 +3', fx: 'str+3 psy+3 int+3 def+3 spd+3 wil+3', p: 1, price: 400 },
  peach: { n: '반도 복숭아', d: '삼천 년에 한 번 열리는 복숭아. 최대 체력 +30, 의지 +3', fx: 'hp+30 wil+3', p: 1, price: 350 },
  manual: { n: '비급서', d: '가진 능력 하나의 숙련도 +1', fx: 'mas+1', p: 1, price: 250 },
  phoenix: { n: '불사조의 깃털', d: '소지 시: 전투에서 한 번 쓰러져도 다시 일어난다(사용하면 사라짐)', pa: 'revive', price: 500 },
  needle: { n: '코셰이의 바늘', d: '불사신 코셰이의 죽음이 담긴 바늘. 이것이 있으면 그는 되살아나지 못한다.', pa: 'needle', price: 0 },
  stone: { n: '원초석 파편', d: '우주가 처음 생길 때 떨어져 나온 조각. 쥐면 손이 떨린다.', pa: 'shard', price: 0 }
};

// 고를 수 있는 주인공 초상. img 없으면 p로 그린다.
const HEROES = [
  { id: 'm1', g: 'm', img: 'h_m1', t: '불꽃 주먹', p: { g: 'm', hair: { s: 'spiky', c: '#1b1a21' }, eye: '#d6402a', out: { t: 'hoodie', c: '#1d1d24' }, el: 'fire', glow: true } },
  { id: 'm2', g: 'm', img: 'h_m2', t: '서리 코트', p: { g: 'm', hair: { s: 'wild', c: '#d8dbe2' }, eye: '#7fdcff', out: { t: 'coat', c: '#16161c', a: '#7fdcff' }, el: 'ice', glow: true } },
  { id: 'm3', g: 'm', img: 'h_m3', t: '번개 권사', p: { g: 'm', hair: { s: 'spiky', c: '#5a3a24' }, eye: '#6b4a2f', out: { t: 'martial', c: '#1d1d24', a: '#ffe34d' }, acc: ['scar'], mouth: 'grin', skin: '#d9a47c', el: 'thunder' } },
  { id: 'm4', g: 'm', img: 'h_m4', t: '전술 슈트', p: { g: 'm', hair: { s: 'slick', c: '#e8c35a' }, eye: '#3df0ff', out: { t: 'cyber', a: '#3df0ff' }, el: 'tech', glow: true } },
  { id: 'f1', g: 'f', img: 'h_f1', t: '붉은 검객', p: { g: 'f', hair: { s: 'pony', c: '#16151b' }, eye: '#c0392b', out: { t: 'school', c: '#1c2236' }, acc: ['sword'], el: 'dark' } },
  { id: 'f2', g: 'f', img: 'h_f2', t: '빛의 기사', p: { g: 'f', hair: { s: 'long', c: '#f2efe6' }, eye: '#ffd84d', out: { t: 'armor', c: '#f4f1ea', a: '#e2b84a' }, acc: ['halo'], el: 'light', glow: true } },
  { id: 'f3', g: 'f', img: 'h_f3', t: '염동 소녀', p: { g: 'f', hair: { s: 'bob', c: '#8a5ad0' }, eye: '#ff74da', out: { t: 'hoodie', c: '#16161c' }, el: 'mind', glow: true, mouth: 'grin' } },
  { id: 'f4', g: 'f', img: 'h_f4', t: '숲의 탐험가', p: { g: 'f', hair: { s: 'braids', c: '#1b1a21' }, eye: '#3fcf6a', out: { t: 'coat', c: '#5a4a32', a: '#c8a040' }, skin: '#8a5a3a', el: 'nature' } }
];

// 우주적 존재: 마지막 결투 상대. 셋 중 하나가 아니라 일곱 중 하나가 깨어난다.
const COSMIC = {
  azathoth: { n: '아자토스', t: '눈먼 백치신', img: 'c_azathoth', herald: 'nyarla', omen: '꿈속에서 플루트 소리가 들린다. 단조롭고, 끝나지 않는다.', d: '우주의 중심에서 끝없이 꿈을 꾸는 혼돈. 그가 깨어나면 꿈인 이 우주가 사라진다.', mech: 'doom' },
  chaos: { n: '카오스', t: '태초의 혼돈', img: 'c_chaos', herald: 'typhon', omen: '거울 속 내가 한 박자 늦게 움직였다.', d: '모든 것이 생기기 전의 틈. 법칙이라는 것을 견디지 못한다.', mech: 'invert' },
  ginnunga: { n: '긴눙가가프', t: '불과 얼음 사이의 심연', img: 'c_ginnunga', herald: 'surtr', omen: '한쪽 뺨은 얼고, 다른 쪽 뺨은 탄다.', d: '무스펠의 불과 니플헤임의 서리가 만나는 원초의 틈. 그 속에서 첫 거인이 다시 태어나려 한다.', mech: 'phase' },
  apophis: { n: '아포피스', t: '태양을 삼키는 뱀', img: 'c_apophis', herald: 'apepp', omen: '정오인데 해가 검게 보였다.', d: '태양선을 밤마다 습격하던 혼돈의 뱀. 이번엔 우주의 모든 별을 삼키려 한다.', mech: 'devour' },
  tiamat: { n: '티아마트', t: '원초의 바다', img: 'c_tiamat', herald: 'kingu', omen: '수돗물에서 짠맛이 난다. 별이 비친다.', d: '신들을 낳고 신들에게 찢긴 어머니. 몸에서 끝없이 괴물을 낳는다.', mech: 'brood' },
  omega: { n: '오메가', t: '별을 먹는 자', img: 'c_omega', herald: 'lumen', omen: '밤하늘에서 별 하나가 사라졌다. 어제도 하나.', d: '은하를 돌며 행성을 먹어 치우는 거신. 그에게 지구는 간식이다.', mech: 'charge' },
  entropy: { n: '엔트로피', t: '열죽음의 신', img: 'c_entropy', herald: 'chronova', omen: '시계가 조금씩 느려진다. 모든 시계가.', d: '모든 것이 식어 멈추는 우주의 끝 그 자체. 싸우는 동안에도 당신은 식어 간다.', mech: 'decay' }
};
