// 내장 단어 사전. Claude를 부를 수 없거나 8초가 넘으면 이걸로 해석한다.
// 낱말 뽑기(말버릇 세기, 금지어)도 여기서 한다.
import { EL, MOTIFS } from './data.js';
import { hash, len } from './util.js';

const L = (s) => s.trim().split(/\s+/).map((w) => w.replace(/_/g, ' ')); // 밑줄은 띄어쓰기

// ── 속성을 부르는 말 ────────────────────────────────────
const EL_WORDS = {
  fire: L(`불 불꽃 불길 불덩이 불씨 불똥 화염 모닥불 장작 성냥 라이터 화산 용암 열기 뜨거 뜨겁 타오르 타오른 타올 타들 태우 태운 태워 불타 불태 끓 녹이 녹여 녹인 녹아 분노 화난 매운 매워 고추 난로 가마 폭발 폭탄 폭죽 숯 연기 여름 붉은 빨간 이글 지글 화로 아궁이 구들 난롯 전자레인지 라면 떡볶이 마그마 횃불 화르르 후끈`),
  water: L(`물 비 빗방울 빗물 소나기 장마 눈물 눈송이 함박눈 첫눈 눈사람 눈보라 눈덩이 성에 서리 얼음 얼어 얼리 얼린 얼려 겨울 고드름 빙하 파도 바다 해일 강물 강 시냇물 개울 폭포 호수 연못 우물 이슬 안개 잉크 먹물 젖은 젖어 적시 적신 우산 차가운 차갑 차가워 시린 고래 물고기 잉어 문어 상어 수영 빨래 비누 목욕 온천 커피 빙수 조개 소금 물결 물살 밀물 썰물 샘 비구름 장화 웅덩이 수도꼭지 냉장고 배 종이배 돛 닻 항구 등대지기 국물`),
  wind: L(`바람 태풍 회오리 폭풍 돌풍 숨 한숨 숨결 입김 날개 깃털 새 참새 까마귀 제비 나비 연 비행기 종이비행기 구름 하늘 날아 날리 날린 날려 흩날 흩어 흔들 떠나 떠난 달려 달리 달린 빠르 빠른 재빨 속도 스치 스친 민들레 홀씨 풍선 낙엽 꽃잎 봄바람 커튼 선풍기 부채 먼지 향기 냄새 그네 자전거 기차 막차 버스 지하철 바람개비 돛단배 휘날 휙 훅 가벼운 가볍 돌아온 돌아오 여행 도망 화살 편지 소문 하품 재채기 회전문`),
  earth: L(`땅 흙 돌 돌멩이 바위 산 언덕 봉우리 절벽 모래 사막 모래성 진흙 늪 지진 뿌리 나무 숲 소나무 대나무 덩굴 씨앗 새싹 싹 꽃 풀 갈대 벽 성벽 담 담장 탑 돌탑 쇠 철 강철 사슬 못 망치 벽돌 콘크리트 아스팔트 길 골목 계단 집 문 대문 뼈 이빨 송곳니 발톱 주먹 근육 무거운 무겁 묵직 무너 산사태 운석 감자 고구마 빵 떡 밥 쌀 된장 의자 책상 단추 열쇠 자물쇠 동전 거북이 곰 코끼리 들판 밭 고향 무덤 동굴 매듭 가위 젓가락 지우개 냄비 뚝배기 항아리 호랑이 늑대 짐승 자갈`),
  light: L(`빛 햇빛 햇살 햇볕 볕 해 태양 달 달빛 보름달 초승달 손톱달 별 별빛 별자리 은하수 별똥별 유성 무지개 새벽 아침 노을 등불 등대 촛불 전구 형광등 가로등 손전등 신호등 반딧불 반딧불이 번개 벼락 전기 거울 유리 그림자 어둠 어두운 밤 빛나 반짝 눈부 희망 기억 추억 꿈 천사 신성 축복 기도 무적 즉사 금빛 황금 사진 카메라 화면 레이저 하얀 새하얀 흰 투명 와이파이 배터리 정답 별표 보석 다이아 창문 눈동자 눈빛 시선 거짓말 진실 시간 미래 생일 약속`),
  sound: L(`소리 종 종소리 방울 북 북소리 천둥 노래 노랫소리 음악 피아노 건반 기타 바이올린 피리 휘파람 자장가 목소리 말 말씀 이름 비명 함성 외침 외치 외친 고함 속삭 귓속말 메아리 울리 울린 울려 울림 알람 벨 벨소리 초인종 전화 전화벨 라디오 이어폰 스피커 박수 발소리 정적 침묵 고요 조용 쉿 웃음 웃음소리 울음 울음소리 방송 랩 잔소리 농담 인사 대답 질문 수다 심장박동 심장 두근 장단 가락 합창 메트로놈 초침 시계 똑딱 수업 종료 시험 강의 연설 사투리 콧노래 풍경 헛기침`),
};
const HEAVY = { 성에: 2, 서리: 2, 얼음: 2, 종: 2, 종소리: 2, 울리: 1, 천둥: 2, 파도: 2, 바다: 2, 태풍: 2, 번개: 2, 별: 1.5, 달: 1.5, 불: 2, 불꽃: 2, 바람: 2, 창문: 0.5, 문: 0.7, 새벽: 1, 밤: 0.7, 시간: 0.7, 겨울: 1.5, 무적: 0.6, 즉사: 0.6, 구름: 1, 말: 0.8, 길: 0.7, 배: 0.8, 약속: 0.6, 시험: 0.8, 종료: 0.8, 비: 2, 우산: 1.5, 심장: 1, 화살: 0.7, 편지: 0.8 };

// ── 효과를 부르는 말 ────────────────────────────────────
const FX_WORDS = {
  dmg: L(`칼 칼날 검 화살 총알 대포 도끼 망치 주먹 발톱 이빨 송곳 가시 바늘 가위 톱 베어 벤다 베고 베인 찌르 찔러 찌른 꿰뚫 뚫 때리 때린 때려 내리치 내리친 내리꽂 꽂 부수 부순 부숴 부서 깨뜨 깨진 깨지 깨부 쪼개 쪼갠 가르 가른 갈라 찢 터뜨 터진 터지 터져 폭발 발사 쏘 쏜 쏴 던지 던진 던져 덮치 덮친 덮쳐 몰아치 몰아친 휩쓸 휩쓴 쏟아 떨어 무너 짓밟 밟 할퀴 할퀸 물어뜯 깨물 삼키 삼킨 삼켜 죽 즉사 처치 공격 벼락 번개 천둥 운석 해일 태풍 폭풍 지진 산사태 파괴 박살 부딪 충돌 쓰러 무찌 끝장 폭탄 폭죽 달려든 덤비 돌진 집어삼 날아가 날아간 찍 긋 그어 튀어 솟구 솟아 꿰 후려 휘두 관통 저격 사냥 사냥개`),
  block: L(`막아 막는 막고 막을 막힌 지키 지킨 지켜 보호 방패 방어 벽 성벽 담장 울타리 우산 이불 담요 감싸 감싼 덮어 덮는 덮인 안아 안는 안긴 품 숨기 숨어 숨는 숨은 가려 가린 가리 가로막 버티 버틴 견디 견딘 무적 튕겨 튕긴 닫힌 닫는 닫혀 닫고 잠근 잠그 잠긴 자물쇠 갑옷 투구 껍데기 껍질 고치 지붕 장막 커튼 결계 요새 성문 단단 방탄 에어백 쿠션 베개 놓는 놓고 내려놓 돌담 창틀 거북이 모래성 뚜껑 등껍질 마스크 장갑`),
  heal: L(`치료 치유 회복 나아 나았 아문 아물 따뜻 따스 포근 쉬는 쉰다 쉬어 쉬고 낮잠 자장가 반창고 밥 국 빵 어루만 쓰다듬 위로 토닥 포옹 안아 엄마 할머니 새싹 싹 봄 봄비 햇볕 피어나 피어난 피어 꽃피 목욕 온천 희망 기도 축복 사랑 괜찮 살아나 살아난 되살 생명 방학 휴식 일요일 미역국 잠든 꿈 고향 다독 웃음 웃는 귤 집밥 새살 숨을_고 손이_풀`),
  burn: L(`불타 불태 타오르 타오른 타올 타들 태우 태운 태워 화상 그을 번지 번진 번져 녹이 녹인 녹여 녹아 용암 끓 지글 이글 장작 모닥불 화염 불길 불씨 뜨거운 매운 독 중독 썩 곪 부식 산성 물들 불꽃`),
  slow: L(`얼리 얼린 얼려 얼어 얼음 성에 서리 고드름 눈송이 함박눈 눈보라 느리 느려 느릿 느린 무거운 무겁 묵직 늪 진흙 졸린 졸려 졸음 하품 멈칫 그물 거미줄 엉키 엉킨 엉켜 묶 덩굴 매듭 사슬 끈적 미끄 지각 월요일 피곤 지친 지쳐 지치 주저앉 머뭇 망설 안개 젖은 달팽이 천천 늦 오르막 발목 붙잡 붙든 껌 숙제 장마 줄을_서 줄을_선`),
  hush: L(`침묵 조용 고요 쉿 멈추 멈춘 멈춰 멈칫 멎 종료 놓는 놓아 다물 다문 말문 정적 음소거 얼어붙 정지 잠잠 꺼진 끈다 꺼지 꺼져 재갈 봉인 잠재우 잠재운 잠들 잠든 자장가 금지 그만 끝난 끝나 끝났 마침표 비밀 귀를_막 방전 숨죽 숨을_참 닥치 닥쳐 입을_막 입을_다 불이_꺼 고개를_숙`),
};

// ── 카드 그림 소재를 부르는 말 ───────────────────────────
const MOTIF_WORDS = {
  moon: L('달 달빛 보름달 초승달 손톱달 밤'), sun: L('해 태양 햇살 햇빛 햇볕 볕 아침 노을 정오'),
  star: L('별 별빛 별자리 은하수 별똥별 유성 우주'), cloud: L('구름 비구름 안개 하늘 연기 한숨 입김'),
  rain: L('비 빗방울 빗물 소나기 장마 봄비 눈물 웅덩이'), snow: L('눈송이 함박눈 첫눈 눈사람 눈보라 성에 서리 얼음 겨울 고드름 빙하'),
  bolt: L('번개 벼락 천둥 전기 배터리 충전기 레이저'), wave: L('파도 바다 해일 물결 밀물 썰물 고래'),
  mountain: L('산 언덕 봉우리 절벽 화산 산사태 메아리'), tree: L('나무 숲 소나무 뿌리 가지'),
  blossom: L('꽃 꽃잎 매화 벚꽃 봄 장미 봄바람'), leaf: L('잎 낙엽 단풍 가을 나뭇잎'),
  bamboo: L('대나무 갈대 풀 들판 대숲'), flame: L('불 불꽃 불길 불덩이 불씨 모닥불 화염 장작 용암 폭발 폭죽 난로'),
  candle: L('촛불 등불 성냥 전구 등대 가로등 형광등 손전등 반딧불 반딧불이 횃불 생일 케이크'),
  bell: L('종 종소리 방울 벨 벨소리 초인종 알람 종료 풍경'), drum: L('북 북소리 장단 박자 발소리'),
  book: L('책 교과서 일기 편지 공책 사전 이야기 글 소설 숙제 수업'), brush: L('붓 펜 연필 먹물 잉크 시험 분필 그림 지우개 정답'),
  sword: L('칼 칼날 검 가위 톱 도끼 송곳'), arrow: L('화살 활 바늘 총알 가시 창끝'),
  door: L('문 대문 성문 벽 성벽 담장 닫힌'), window: L('창문 유리 창틀 유리창 커튼'),
  umbrella: L('우산 양산'), boat: L('배 종이배 돛 돛단배 닻 항구 항해'),
  bird: L('새 참새 까마귀 제비 날개 비둘기 독수리'), butterfly: L('나비 나방 민들레 홀씨'),
  fish: L('물고기 잉어 상어 문어 붕어빵 금붕어'), cat: L('고양이 강아지 개'),
  beast: L('호랑이 늑대 짐승 발톱 이빨 송곳니 곰 사냥개 사자'), dragon: L('용 뱀 이무기 구렁이'),
  web: L('거미줄 거미 그물 실 덩굴'), eye: L('눈동자 눈빛 시선 눈물샘 눈부'),
  hand: L('손 손바닥 주먹 박수 악수 손가락'), heart: L('심장 마음 사랑 두근 심장박동 고백'),
  person: L('사람 친구 그림자 선생님 아이 동생 아빠 엄마 할머니 할아버지 천사 도둑 귀신'), house: L('집 교실 학교 지붕 고향 도시 마을 편의점'),
  key: L('열쇠 자물쇠 비밀 비밀번호'), mirror: L('거울 유리구슬 사진 렌즈'),
  clock: L('시계 시간 초침 모래시계 분침 지각 월요일 내일 어제'), road: L('길 계단 골목 기차 막차 버스 지하철 철길 신호등 횡단보도'),
  cup: L('밥 국 라면 커피 찻잔 차 뚝배기 냄비 그릇 숟가락 젓가락 미역국 귤 빵 떡볶이'), stone: L('돌 돌멩이 바위 돌탑 운석 자갈 모래 흙'),
  whirl: L('바람 태풍 회오리 폭풍 소용돌이 돌풍 세탁기 선풍기'), kite: L('연 바람개비 풍선 종이비행기 비행기 그네'),
  note: L('노래 음악 피아노 건반 기타 바이올린 피리 휘파람 자장가 콧노래 라디오 이어폰'),
  mouth: L('말 목소리 비명 함성 외침 침묵 이름 웃음 하품 입 거짓말 잔소리 농담 대답'), knot: L('매듭 사슬 약속 인연 단추 끈'),
  feather: L('깃털 이불 베개 솜'), crown: L('왕관 왕 여왕 임금'), skull: L('해골 죽음 즉사 무덤 귀신 유령 독'),
  sprout: L('새싹 싹 씨앗 화분'), river: L('강 강물 시냇물 개울 폭포 호수 연못 샘'),
  screen: L('화면 휴대폰 핸드폰 컴퓨터 와이파이 게임 텔레비전 리모컨 영화 냉장고 자판기'),
};

// 욕심(비용 3, 창의성 0), 큰 일, 작은 일, 뻔한 말, 뜻밖의 생활 낱말
const GREED = L('즉사 무적 무한 영원 절대 최강 전능 한방 원킬 치트 만렙 무조건 반드시 필멸 전멸 승리 불사 이긴다 죽인다 죽어라 죽는다 최고 궁극 말살');
const GRAND = L('모두 모든 온통 세상 세계 온세상 하늘 바다 태풍 해일 지진 화산 우주 은하수 태양 거대 거대한 커다란 엄청 폭풍 용 무너 천둥 벼락 운석 끝없 수천 수만 백만 군대 도시 모조리 산사태 천년 만년 전부 무너뜨');
const SMALL = L('작은 조그만 살짝 조금 가볍 한방울 먼지 잠깐 슬쩍 바늘 단추 씨앗 속삭 입김 살며시 콩 톡 가만히 살금');
const STALE = L('불덩이 파이어볼 발사 공격 폭발 번개 검 칼 총 화염 마법 주문 데미지 피해 방어 회복 힐 스킬 필살기 드래곤 레이저');
const HOMELY = L(`시험 펜 숙제 급식 교실 칠판 분필 지우개 연필 교과서 선생님 반장 지각 수업 방학 체육복 버스 막차 지하철 엘리베이터 냉장고 세탁기 전자레인지 라면 김밥 떡볶이 붕어빵 양말 단추 우산 리모컨 알람 와이파이 배터리 충전기 이어폰 택배 영수증 자판기 신호등 횡단보도 편의점 할머니 할아버지 엄마 아빠 동생 고양이 강아지 이불 베개 젓가락 숟가락 미역국 빨래 비누 칫솔 안경 영화 게임 월요일 일요일 퇴근 야근 회의 비밀번호 답장 문자 달력 생일 케이크 사탕 껌 풍선 그네 미끄럼틀 의자 책상 형광등 초인종 우체통 귤 귤껍질 단팥 뚜껑 화분 선풍기 이삿짐 도시락 체온계 반창고 하품 재채기 딸꾹질 잔소리 콧노래 헛기침 종이배 모래성 손톱달 잠꼬대`);

// ── 낱말 뽑기 ─────────────────────────────────────────
const ONE = new Set(L('불 물 달 별 종 북 칼 꽃 눈 비 산 강 해 손 말 글 책 밤 낮 봄 땅 흙 돌 벽 문 창 배 새 용 뱀 곰 피 숨 꿈 빛 금 은 철 탑 성 섬 숲 풀 잎 빵 밥 국 차 잔 병 약 독 실 줄 활 검 총 귀 입 코 발 몸 뼈 살 집 방 길 벌 개 적 왕 신 못 톱 붓 펜 먹 연 재 숯 껌 귤 샘 늪 쇠 담 품 볕 싹 끈 솜 옷 뿔 알 꼬리 벨 랩 콩 점 컵 공 춤 시 돛 닻'));
const JOSA = L('에게서는 에게서 으로부터 으로써 으로서 에서는 에서도 에서의 이라도 이라는 이라고 이라면 처럼 에서 에게 까지 부터 마저 조차 밖에 보다 으로 라도 이나 이여 이란 이랑 한테 께서 마다 만큼 대로 하고 이며 이고 이다 에는 에도 에만 로는 과는 와는 들이 들은 들을 들의 들과 들에 라는 라고 은 는 이 가 을 를 에 의 로 와 과 도 만 나 랑 야 여 들');
const END = L('어버린다 아버린다 여버린다 버린다 하면서 으면서 면서 하더라도 더라도 으려고 려고 하려는 하도록 도록 으로는 했다 였다 었다 았다 해라 어라 아라 하자 한다 하는 하던 하고 하며 하면 해서 해도 하지 하기 할 한 해 는다 은다 습니다 ㅂ니다 으면 면 으며 며 고 지만 지 게 던 기 은 는 을 어서 아서 어 아 니 네 요 다 자 라 서 도');
const STOP = new Set(L('나 너 내 네 그 이 저 것 수 때 우리 너희 그것 이것 저것 여기 거기 저기 되 하 있 없 않 같 보 주 가 오 된 될 되어 되고 된다 한다 하는 하고 그리고 그러나 하지만 그래서 또 더 다시 아주 매우 너무 정말 그냥 모든 모두 온 채 뒤 앞 위 아래 안 밖 속 옆 곳 번 개의 하나 둘 셋 나는 내가 너는 네가 나의 너의 나를 너를 적의 만든 만들 이제 지금 바로 위로 아래로 속으로 마침내 결국 순간 동안 듯 듯이 마치 어느 어떤 무엇 누구 어디 사이 전 후 중 스스로 함께 서로 조금 오래 아직 이미 곧 끝 채로 대신 정도 뿐'));
// 위 목록에는 '태우', '덮어' 같은 풀이말 토막이 섞여 있다. 이름씨만 따로 모은다
const NOUN = new Set([...ONE, ...HOMELY, ...GREED, ...GRAND, ...STALE, ...Object.values(MOTIF_WORDS).flat(), ...L(`
  불똥 라이터 열기 분노 고추 가마 폭탄 여름 화로 아궁이 구들 마그마 눈덩이 우물 이슬 수영 목욕 온천 빙수 조개 소금 물살 장화 수도꼭지 등대지기 국물
  숨결 속도 부채 먼지 향기 냄새 자전거 여행 도망 소문 회전문 사막 진흙 지진 강철 망치 벽돌 콘크리트 아스팔트 근육 감자 고구마 떡 쌀 된장 동전 거북이
  코끼리 밭 동굴 항아리 무지개 새벽 어둠 희망 기억 추억 축복 기도 금빛 황금 카메라 별표 보석 다이아 진실 미래 소리 노랫소리 말씀 고함 귓속말 울림
  전화 전화벨 스피커 정적 고요 웃음소리 울음 울음소리 방송 인사 질문 수다 가락 합창 메트로놈 강의 연설 사투리 대포 파괴 박살 충돌 끝장 돌진 관통
  저격 사냥 보호 방패 울타리 담요 갑옷 투구 껍데기 껍질 고치 장막 결계 요새 에어백 쿠션 돌담 등껍질 마스크 장갑 치료 치유 낮잠 위로 포옹 생명 휴식
  집밥 새살 화상 중독 졸음 피곤 달팽이 오르막 발목 음소거 정지 재갈 봉인 금지 마침표 방전 세상 세계 군대 상처 정류장 발자국 이야기 창고 광고 가게
  무게 독서 장면 수면 가면 바지 강아지 용기 감기 무기 딸기 돼지 아기 효과 사과 포도 지도 가지 휴지 반지 먼길 하루 오늘 겨울밤 손톱 머리 어깨 무릎
  이마 눈썹 숟갈 키보드 마우스 모자 신발 가방 지갑 필통 공부 점수 성적 운동장 복도 창가 옥상 병원 시장 공원 놀이터 도서관 영화관`)]);
for (const w of [...NOUN]) if (/(다|한|진|린|인|른|큰|란|끝없|무너뜨|모두|모든|온통|전부|모조리)$/.test(w) && !/(시간|인연|야근|장단|풍선|회전문|바다|사진|엄마)$/.test(w)) NOUN.delete(w);
const LEX = new Set(NOUN);
for (const o of [EL_WORDS, FX_WORDS, MOTIF_WORDS]) for (const k in o) for (const w of o[k]) if (w.length > 1) LEX.add(w);
for (const w of [...HOMELY, ...GREED, ...GRAND, ...STALE]) LEX.add(w);
for (const w of ONE) LEX.add(w);

const FIN_N = 4, FIN_L = 8; // ㄴ, ㄹ 받침
const jong = (ch) => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? c % 28 : -1; };
const drop = (ch) => { const c = ch.charCodeAt(0) - 0xac00; return String.fromCharCode(0xac00 + c - (c % 28)); };
const tidy = (v) => v.replace(/(어|아|여)$/, (m, _a, i) => (i > 0 ? '' : m));

// 이름씨는 조사만 떼고(성에가 → 성에), 풀이말은 으뜸꼴로(울리면 → 울리다) 돌려준다
export function stem(tok, text = '') {
  if (tok === '종이' && /울|땡|댕|종소리/.test(text)) return '종';
  if (NOUN.has(tok)) return tok;
  let cand = null;
  for (const j of JOSA) {
    if (!tok.endsWith(j) || tok.length <= j.length) continue;
    const r = tok.slice(0, -j.length);
    if (NOUN.has(r) || STOP.has(r)) return r;
    if (!cand && r.length >= 2) cand = r;
  }
  // 풀이말
  let v = null;
  if (/(는|은)다$/.test(tok) && tok.length >= 3 && jong(tok[tok.length - 3]) > 0) v = tok.slice(0, -2); // 놓는다 → 놓
  else if (/다$/.test(tok) && tok.length >= 2) {
    const b = tok.slice(0, -1), last = b[b.length - 1];
    v = jong(last) === FIN_N ? b.slice(0, -1) + drop(last) : b.replace(/(았|었|였|겠)$/, '');
  } else if (tok.length >= 3) {
    for (const e of END) if (tok.endsWith(e) && tok.length > e.length) { v = tidy(tok.slice(0, -e.length)); break; }
    if (!v || cand) { // 태운, 무너진 → 태우다, 무너지다 (바로 뒤에 이름씨가 올 때)
      const last = tok[tok.length - 1];
      if (!cand && (jong(last) === FIN_N || jong(last) === FIN_L)) v = tok.slice(0, -1) + drop(last);
      else if (cand) v = null;
    }
  } else if (LEX.has(tok) || /^.(어|아)$/.test(tok)) { // 삼킨, 덮어, 떠난
    const last = tok[tok.length - 1];
    v = jong(last) === FIN_N ? tok.slice(0, -1) + drop(last) : tidy(tok);
  } else if (/^.(은|는|을)$/.test(tok) && jong(tok[0]) > 0) v = tok[0]; // 젖은
  if (v) return STOP.has(v) ? v : v + '다';
  return cand || tok;
}
const tokens = (text) => text.normalize('NFC').split(/[^가-힣a-zA-Z0-9]+/).filter(Boolean);
// 문장에서 뜻이 있는 낱말만, 조사와 어미를 떼고, 겹치지 않게
export function wordsOf(text) {
  const out = [];
  for (const t of tokens(text)) {
    if (STOP.has(t)) continue;
    const s = stem(t, text);
    if (!s || STOP.has(s) || STOP.has(s.replace(/다$/, '')) || /^\d+$/.test(s)) continue;
    if (s.length === 1 && !ONE.has(s)) continue;
    if (!out.includes(s)) out.push(s);
  }
  return out.slice(0, 8);
}
const isVerb = (w) => /다$/.test(w) && !NOUN.has(w);
// 금지어로 삼을 만한 이름씨인지. 풀이말 줄기(울리, 태우)보다 이름씨를 먼저 고른다
export const nounish = (w) => !isVerb(w);

// 낱말의 인상: 그림이 그려지는 말일수록, 날이 선 말일수록 크다
function weight(w) {
  let n = NOUN.has(w) ? 1 : 0;
  if (HOMELY.includes(w)) n += 1.2;
  for (const m in MOTIF_WORDS) if (MOTIF_WORDS[m].includes(w)) { n += 1; break; }
  if (FX_WORDS.dmg.includes(w) || FX_WORDS.block.includes(w) || FX_WORDS.hush.includes(w)) n += 0.8;
  if (w === '적' || w === '세상' || w === '하늘') n -= 1.5;
  return n;
}
// 속성을 모를 때 그림 소재로 짐작한다
const MOTIF_EL = { cat: 'earth', person: 'light', house: 'earth', key: 'earth', hand: 'earth', heart: 'sound', book: 'light', brush: 'light', screen: 'light', cup: 'earth', road: 'earth', eye: 'light', mouth: 'sound', kite: 'wind', feather: 'wind', beast: 'earth', skull: 'earth', crown: 'light', web: 'wind', clock: 'light', sword: 'earth', arrow: 'wind', door: 'earth', knot: 'earth' };
// 영어로 쓴 문장도 조금은 알아듣는다
const EN = { fire: '불', flame: '불꽃', burn: '불타', ice: '얼음', snow: '함박눈', rain: '소나기', water: '물', sea: '바다', ocean: '바다', wave: '파도', wind: '바람', storm: '폭풍', sky: '하늘', bird: '새', earth: '땅', stone: '돌', rock: '바위', mountain: '산', tree: '나무', light: '빛', sun: '태양', moon: '달', star: '별', thunder: '천둥', lightning: '번개', sound: '소리', music: '음악', song: '노래', bell: '종', silence: '침묵', stop: '멈춰', shield: '방패', wall: '벽', heal: '치유', love: '사랑', sword: '칼', arrow: '화살', kill: '즉사', god: '무적', sleep: '잠든', dream: '꿈', cat: '고양이', time: '시간', book: '책', heart: '심장' };

// ── 사전으로 해석하기 ───────────────────────────────────
const TALK = {
  dmg: ['날이 선 말이다.', '말끝이 뾰족하다.', '맞으면 꽤 아프겠다.'],
  block: ['기댈 만한 말이다.', '말로 쌓은 벽이다.', '이 말 뒤에 숨어도 좋다.'],
  heal: ['읽는 동안 숨이 돌아온다.', '따뜻한 말은 늦게 식는다.'],
  burn: ['오래 남아 타는 말이다.', '한 번 붙으면 잘 안 꺼진다.'],
  slow: ['발목에 감기는 말이다.', '들으면 몸이 무거워진다.'],
  hush: ['이 말 앞에서는 다들 입을 다문다.', '조용히 하라는 말을 이렇게도 하는구나.'],
  greed: ['욕심은 읽었다. 예산만큼만 들어준다.', '말이 크다고 다 이루어지지는 않는다.'],
  blank: ['무슨 말인지 몰라 소리만 받았다.', '뜻은 모르겠지만 힘은 있다.'],
};
const has = (list, text, words) => list.filter((w) => (w.length === 1 ? words.includes(w) : text.includes(w)));

export function interpret(text) {
  const words = wordsOf(text);
  const t = text.normalize('NFC').replace(/[a-zA-Z]+/g, (w) => { const k = EN[w.toLowerCase()]; if (k && k.length === 1) words.push(k); return k ? `${w} ${k}` : w; });
  // 속성
  const score = {}; const first = {};
  for (const e of EL) {
    let s = 0;
    let found = has(EL_WORDS[e], t, words);
    found = found.filter((w) => !found.some((v) => v !== w && v.includes(w))); // 긴 말이 짧은 말을 덮는다
    for (const w of found) { s += (HEAVY[w] || 1) * (w.length > 1 ? 1.15 : 1); const p = t.indexOf(w); if (first[e] === undefined || p < first[e]) first[e] = p; }
    score[e] = s;
  }
  let el = EL.slice().sort((a, b) => score[b] - score[a] || (first[a] ?? 99) - (first[b] ?? 99))[0];
  const known = score[el] > 0;
  if (!known) el = EL[hash(t) % 6];
  // 효과
  const fs = {}, at = {};
  for (const f in FX_WORDS) {
    let found = has(FX_WORDS[f], t, words);
    found = found.filter((w) => !found.some((v) => v !== w && v.includes(w)));
    fs[f] = found.length;
    at[f] = Math.min(...found.map((w) => t.indexOf(w)), 99);
  }
  if (/놓는|놓고|내려놓/.test(t) && fs.hush) fs.hush += 1;
  if (fs.burn && el !== 'fire' && !/독|썩|산성|부식/.test(t)) fs.burn = 0;
  const rank = { hush: 0.3, dmg: 0.25, slow: -0.2, block: 0.1, heal: 0, burn: 0.05 };
  let fx = Object.keys(fs).filter((f) => fs[f] > 0).sort((a, b) => (fs[b] + rank[b]) - (fs[a] + rank[a]) || at[a] - at[b]).slice(0, 2);
  // 비용
  const n = len(t);
  const greed = has(GREED, t, words).length > 0 || /\d{2,}/.test(t);
  const grand = has(GRAND, t, words).length, small = has(SMALL, t, words).length;
  let cost = n <= 8 ? 1 : 2;
  if (n >= 26) cost += 1;
  if (grand) cost += 1;
  if (small) cost -= 1;
  if (greed) cost = 3;
  cost = Math.max(1, Math.min(3, cost));
  if (!fx.length) fx = known ? [['dmg', 'block', 'dmg', 'slow', 'heal', 'dmg'][hash(t) % 6]] : ['dmg'];
  if (cost === 1 && fx[0] === 'hush') fx = ['slow', 'block'];
  // 창의성
  let spark = 0;
  if (!greed) {
    if (words.length >= 3) spark += 1;
    if (/(처럼|같은|같이|마다|만큼|[가이] .{1,8}[이가] 된|으로 변|면 |듯|동안|때까지|대신|때문에|자마자)/.test(t)) spark += 1;
    if (has(HOMELY, t, words).length) spark += 1;
    if (has(STALE, t, words).length && words.length < 4) spark -= 1;
    if (n < 7) spark = Math.min(spark, 1);
    if (!known) spark = Math.min(spark, 1);
  }
  spark = Math.max(0, Math.min(3, spark));
  // 이름, 그림, 한마디
  const h = hash(t);
  const nouns = words.filter((w) => !isVerb(w) && t.includes(w));
  const key = nouns.slice().sort((x, y) => weight(y) - weight(x));
  let name = '';
  if (key.length >= 2) { // 인상이 센 낱말 둘을 문장에 나온 차례로
    const two = [key[0], key[1]].sort((x, y) => t.indexOf(x) - t.indexOf(y));
    name = two.join(' ').length <= 8 ? two.join(' ') : key[0];
  } else name = nouns[0] || (words[0] || '').slice(0, 8);
  if (!name) name = '알 수 없는 말';
  let motif = null, best = 0;
  for (const m in MOTIF_WORDS) {
    let k = 0;
    for (const w of has(MOTIF_WORDS[m], t, words)) k = Math.max(k, w.length + (words.includes(w) ? 1 : 0) + (EL_WORDS[el].includes(w) ? 0.6 : 0));
    if (k > best) { best = k; motif = m; }
  }
  if (!known && motif && MOTIF_EL[motif]) el = MOTIF_EL[motif];
  if (!motif) motif = { fire: 'flame', water: 'wave', wind: 'whirl', earth: 'stone', light: 'moon', sound: 'bell' }[el];
  const pool = greed ? TALK.greed : known || fs[fx[0]] ? TALK[fx[0]] : TALK.blank;
  return { el, fx, cost, spark, name, note: pool[h % pool.length], words, motif, src: 'dict' };
}

// ── 되풀이한 말 ────────────────────────────────────────
// 이번 판에 이미 쓴 낱말이 둘이면 창의성 -1, 셋 이상이면 -2
export function repeated(words, seen) {
  const again = words.filter((w) => seen[w] && seen[w].w > 0);
  let n = 0;
  for (const w of again) n += seen[w].w >= 2 ? 2 : 1;
  return { again, lost: n >= 3 ? 2 : n >= 2 ? 1 : 0 };
}
// 말버릇: 쓴 횟수와 외운 횟수를 더해 가장 많은 낱말 셋
export function habit(seen, n = 3) {
  return Object.entries(seen)
    .filter(([w]) => nounish(w))
    .map(([w, v]) => ({ w, n: v.w + v.c, k: v.w * 2 + v.c + (NOUN.has(w) ? 0.5 : 0) }))
    .sort((a, b) => b.k - a.k || (a.w < b.w ? -1 : 1))
    .slice(0, n);
}
export const motifList = () => Object.keys(MOTIFS);
