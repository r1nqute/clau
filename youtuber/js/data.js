/* 떡상일지 — 숫자와 글 전부. 밸런스는 이 파일과 game.js 맨 위 TUNE에서 만진다. */
(function (root) {
  'use strict';

  var STATS = [
    { id: 'hp', name: '체력', color: '#ff7a59', desc: '최대 컨디션과 회복량이 오른다. 먹방·챌린지·운동의 기본기.' },
    { id: 'int', name: '지능', color: '#3f7cff', desc: '지식·리뷰·실험 콘텐츠. 저작권·해킹 같은 함정을 피하고 협찬 단가가 오른다.' },
    { id: 'talk', name: '화술', color: '#f5a524', desc: '라이브와 토크. 구독 전환율과 후원이 오르고, 해명할 때 말이 꼬이지 않는다.' },
    { id: 'agi', name: '순발력', color: '#12b5a6', desc: '게임·리액션. 트렌드를 빨리 타고 방송 사고를 웃음으로 넘긴다.' },
    { id: 'cre', name: '창의력', color: '#9b5cf6', desc: '기획과 썸네일. 떡상(알고리즘 간택) 확률과 클릭률이 오른다.' },
    { id: 'kind', name: '인성', color: '#ff5d8f', desc: '팬이 잘 떠나지 않는다. 논란이 덜 터지고, 터져도 덜 아프다.' },
    { id: 'look', name: '외모', color: '#d23fc0', desc: '화면발. 썸네일 클릭률이 오르고 뷰티·브이로그·댄스처럼 얼굴이 나오는 콘텐츠가 산다.' },
    { id: 'sing', name: '노래', color: '#2f9e44', desc: '음색과 음정. 노래 커버와 노래 방송의 기본기. 버튜버 기획사 오디션에서 본다.' }
  ];

  // w: 스탯 비중(합 1) / cost: 컨디션 / appeal: 조회수 배율 / conv: 구독 전환 배율 / tail: 다음 날부터 붙는 꼬리 조회수
  var CONTENT = [
    { id: 'chat', name: '저스트 채팅', icon: 'mic', cat: '토크', live: true, w: { talk: 0.65, kind: 0.35 }, cost: 14, appeal: 0.85, conv: 1.15, tail: 0.15, gear: 'mic', face: 'talk', desc: '시청자랑 수다 떨기. 화술이 전부다.' },
    { id: 'game', name: '게임 방송', icon: 'gamepad', cat: '게임', live: true, gm: 1, lp: 1, gw: 1, w: { agi: 0.6, talk: 0.4 }, cost: 18, appeal: 1.1, conv: 1.05, tail: 0.3, gear: 'pc', face: 'focus', desc: '손이 빠르면 하이라이트가, 입이 살면 클립이 나온다.' },
    { id: 'mukbang', name: '먹방', icon: 'bowl', cat: '먹방', w: { hp: 0.6, talk: 0.2, kind: 0.2 }, cost: 24, appeal: 1.1, conv: 1.0, tail: 0.35, gear: 'cam', face: 'eat', desc: '위장이 곧 장비다. 체력 소모가 크다.' },
    { id: 'eatlive', name: '먹방 라이브', icon: 'teapot', cat: '먹방', live: true, w: { hp: 0.5, talk: 0.3, kind: 0.2 }, cost: 26, appeal: 1.0, conv: 1.0, tail: 0.2, gear: 'cam', face: 'eat', desc: '채팅이랑 수다 떨면서 먹는다. 다시보기는 덜 남지만 후원이 들어온다.' },
    { id: 'vlog', name: '일상 브이로그', icon: 'camcorder', cat: '일상', w: { cre: 0.35, kind: 0.4, look: 0.25 }, cost: 14, appeal: 0.8, conv: 1.3, tail: 0.3, gear: 'cam', face: 'smile', desc: '조회수는 잔잔해도 팬이 단단해진다.' },
    { id: 'beauty', name: '뷰티·패션', icon: 'brushes', cat: '뷰티', noVt: true, w: { look: 0.6, cre: 0.25, talk: 0.15 }, cost: 24, appeal: 1.0, conv: 1.15, tail: 0.5, need: { look: 12 }, gear: 'cam', face: 'smile', desc: '메이크업과 코디. 따라 하려고 저장해 두는 사람이 많아서 꼬리가 길다.' },
    { id: 'shorts', name: '쇼츠', icon: 'phone', cat: '쇼츠', w: { cre: 0.6, agi: 0.4 }, cost: 8, appeal: 1.35, conv: 0.45, tail: 0.1, viral: 0.05, gear: 'pc', face: 'smile', desc: '싸고 빠르고 복불복. 구독으로는 잘 안 이어진다.' },
    { id: 'dance', name: '댄스 커버', icon: 'mp3', cat: '음악', vtNeed: 3, w: { agi: 0.45, look: 0.4, hp: 0.15 }, cost: 22, appeal: 1.35, conv: 1.1, tail: 0.45, viral: 0.04, need: { agi: 10, look: 10 }, gear: 'cam', face: 'happy', desc: '유행 안무를 따라 춘다. 잘 추면 챌린지 영상으로 퍼진다.' },
    { id: 'react', name: '리액션', icon: 'tablet', cat: '예능', w: { agi: 0.5, talk: 0.5 }, cost: 12, appeal: 0.95, conv: 0.9, tail: 0.25, risk: 'copyright', gear: 'pc', face: 'wow', desc: '남의 영상에 내 반응 얹기. 저작권을 조심.' },
    { id: 'study', name: '공부·지식', icon: 'book-red', cat: '지식', w: { int: 0.7, talk: 0.3 }, cost: 24, appeal: 0.9, conv: 1.35, tail: 0.8, need: { int: 12 }, gear: 'mic', face: 'talk', desc: '천천히 오래 간다. 검색으로 꾸준히 들어온다.' },
    { id: 'cook', name: '요리', icon: 'pot', cat: '요리', w: { cre: 0.5, int: 0.3, hp: 0.2 }, cost: 22, appeal: 1.05, conv: 1.1, tail: 0.5, need: { cre: 10 }, gear: 'cam', face: 'smile', desc: '레시피 영상은 저장각. 꼬리가 길다.' },
    { id: 'challenge', name: '챌린지·몰카', icon: 'cam-compact', cat: '예능', w: { hp: 0.4, agi: 0.3, cre: 0.3 }, cost: 34, appeal: 1.45, conv: 0.9, tail: 0.3, need: { hp: 12 }, risk: 'scandal', spread: 0.55, gear: 'cam', face: 'wow', desc: '크게 터지거나 크게 욕먹거나. 인성이 낮으면 위험.' },
    { id: 'cover', name: '노래 커버', icon: 'headphones', cat: '음악', w: { sing: 0.65, cre: 0.2, talk: 0.15 }, cost: 24, appeal: 1.1, conv: 1.1, tail: 0.6, need: { sing: 12 }, risk: 'copyright', gear: 'mic', face: 'happy', desc: '음색이 좋으면 반복 재생된다. 저작권 주의.' },
    { id: 'singlive', name: '노래 방송', icon: 'mixer', cat: '음악', live: true, w: { sing: 0.55, talk: 0.3, kind: 0.15 }, cost: 18, appeal: 0.95, conv: 1.2, tail: 0.25, need: { sing: 10 }, gear: 'mic', face: 'happy', desc: '신청곡을 받아 부르는 라이브. 노래 실력이 곧 후원이다.' },
    { id: 'horror', name: '공포게임', icon: 'joystick', cat: '게임', live: true, w: { agi: 0.5, talk: 0.3, hp: 0.2 }, cost: 24, appeal: 1.35, conv: 1.05, tail: 0.3, need: { agi: 12 }, gear: 'pc', face: 'scared', desc: '비명이 곧 콘텐츠. 클립이 잘 나온다.' },
    { id: 'review', name: '리뷰·시사', icon: 'newspaper', cat: '지식', w: { int: 0.5, talk: 0.5 }, cost: 24, appeal: 1.15, conv: 1.15, tail: 0.5, need: { int: 15, talk: 12 }, risk: 'scandal', gear: 'mic', face: 'talk', desc: '정리 잘하면 신뢰가 쌓인다. 말 한마디로 논란도 난다.' },
    { id: 'science', name: '과학 실험', icon: 'flask', cat: '지식', w: { int: 0.5, cre: 0.5 }, cost: 30, appeal: 1.2, conv: 1.2, tail: 0.7, need: { int: 18, cre: 15 }, gear: 'cam', face: 'wow', desc: '보는 맛과 배우는 맛을 동시에.' },
    { id: 'fitness', name: '운동·홈트', icon: 'bottle', cat: '스포츠', w: { hp: 0.7, kind: 0.3 }, cost: 32, appeal: 1.0, conv: 1.25, tail: 0.6, need: { hp: 15 }, gear: 'cam', face: 'focus', desc: '따라 하는 사람이 많을수록 꼬리가 길다.' },
    { id: 'charity', name: '기부 방송', icon: 'firstaid', cat: '토크', live: true, w: { kind: 0.7, talk: 0.3 }, cost: 18, price: 100000, appeal: 0.75, conv: 1.6, tail: 0.2, mental: 10, need: { kind: 15 }, gear: 'mic', face: 'happy', desc: '후원금 전액 기부. 돈은 들지만 팬과 멘탈이 남는다.' },
    { id: 'travel', name: '여행 브이로그', icon: 'luggage', cat: '일상', w: { cre: 0.35, hp: 0.25, kind: 0.2, look: 0.2 }, cost: 40, price: 300000, appeal: 1.35, conv: 1.2, tail: 0.5, mental: 8, need: { subs: 10000 }, gear: 'cam', face: 'happy', desc: '경비가 들지만 그림이 산다.' },
    { id: 'project', name: '대형 기획', icon: 'cam-cinema', cat: '기획', w: { cre: 0.4, int: 0.3, hp: 0.3 }, cost: 55, price: 1500000, appeal: 1.45, conv: 1.15, tail: 0.6, need: { cre: 25, int: 20 }, spread: 0.45, gear: 'cam', face: 'focus', desc: '제작비 백오십만 원. 한 방이 크다.' },
    // ◆ 플랫폼 전용 라이브 (plat: 그 플랫폼에서 생방송할 때만 켤 수 있다)
  // gm: 주 종목으로 하는 게임 콘텐츠(티어 능력이 붙는다) / lp: 랭크 점수가 오르는 배수 / gw: 콘텐츠 스탯 대신 주 종목의 스탯을 쓴다
    { id: 'watchparty', name: 'e스포츠 같이 보기', icon: 'monitor-wide', cat: '게임', live: true, plat: 'chzzk', gm: 1, w: { talk: 0.5, int: 0.3, agi: 0.2 }, cost: 12, appeal: 1.05, conv: 0.9, tail: 0.05, gear: 'mic', face: 'wow', desc: '대회 중계를 틀어 놓고 같이 응원한다. 중계권 때문에 다시보기는 거의 안 남는다.' },
    { id: 'viewerplay', name: '시청자 참여 게임', icon: 'joystick', cat: '게임', live: true, plat: 'chzzk', gm: 1, lp: 0.5, w: { kind: 0.4, agi: 0.3, talk: 0.3 }, cost: 16, appeal: 0.95, conv: 1.35, tail: 0.1, gear: 'pc', face: 'happy', desc: '시청자랑 한 팀으로 게임한다. 같이 놀아 본 사람은 잘 안 떠난다.' },
    { id: 'global', name: '영어 방송', icon: 'passport', cat: '토크', live: true, plat: 'twitch', w: { int: 0.5, talk: 0.3, kind: 0.2 }, cost: 18, appeal: 1.25, conv: 0.95, tail: 0.2, viral: 0.03, need: { int: 14 }, gear: 'mic', face: 'talk', desc: '해외 시청자와 영어로 수다를 떤다. 한국 문화 질문이 쏟아진다. 영어 실력은 지능으로 본다.' },
    { id: 'irl', name: '야외 IRL 방송', icon: 'phone-old', cat: '일상', live: true, plat: 'twitch', w: { agi: 0.4, talk: 0.4, hp: 0.2 }, cost: 24, appeal: 1.3, conv: 0.9, tail: 0.1, risk: 'scandal', spread: 0.5, gear: 'cam', face: 'wow', desc: '폰 하나 들고 서울 거리를 걸으며 방송한다. 무슨 일이 생길지 모른다.' },
    { id: 'radio', name: '보이는 라디오', icon: 'cassette', cat: '토크', live: true, plat: 'soop', w: { talk: 0.45, sing: 0.3, kind: 0.25 }, cost: 14, appeal: 0.9, conv: 1.1, tail: 0.2, gear: 'mic', face: 'talk', desc: '사연을 읽고 신청곡을 부르는 심야 방송. 애청자들이 별풍선으로 사연을 보낸다.' },
    { id: 'match', name: '멸망전 팀 대결', icon: 'arcade', cat: '게임', live: true, plat: 'soop', gm: 1, lp: 1.2, w: { agi: 0.5, talk: 0.3, hp: 0.2 }, cost: 26, appeal: 1.4, conv: 1.0, tail: 0.3, spread: 0.5, need: { agi: 12 }, gear: 'pc', face: 'focus', desc: '스트리머 여럿이 팀을 짜서 붙는 대회. 지면 벌칙, 이기면 상금.' },
    // ◆ 버튜버 전용 (vt: 있어야 하는 아바타 등급)
    { id: 'asmr', name: 'ASMR 방송', icon: 'headphones', cat: '음악', live: true, vt: 1, w: { sing: 0.45, kind: 0.35, talk: 0.2 }, cost: 12, appeal: 0.85, conv: 1.1, tail: 0.7, gear: 'mic', face: 'smile', desc: '속삭이는 목소리와 빗소리. 잠들기 전에 틀어 두는 사람이 많아서 꼬리가 길다.' },
    { id: 'outfit', name: '신의상 공개 방송', icon: 'palette', cat: '뷰티', live: true, vt: 2, w: { cre: 0.4, talk: 0.3, look: 0.3 }, cost: 20, price: 800000, appeal: 1.5, conv: 1.3, tail: 0.3, gear: 'cam', face: 'happy', desc: '새 의상을 입은 아바타를 처음 공개한다. 의상 제작비 팔십만 원.' },
    { id: 'live3d', name: '3D 라이브 무대', icon: 'discs', cat: '음악', live: true, vt: 3, w: { sing: 0.45, agi: 0.3, look: 0.25 }, cost: 30, appeal: 1.6, conv: 1.25, tail: 0.4, need: { sing: 14 }, gear: 'cam', face: 'happy', desc: '3D 아바타로 무대에 올라 노래하고 춤춘다. 버튜버의 꿈.' }
  ];

  var CATS = ['토크', '게임', '먹방', '일상', '쇼츠', '예능', '지식', '요리', '음악', '스포츠', '뷰티'];

  // ── 생방송 플랫폼 ── 라이브 콘텐츠를 켜는 곳. 영상은 늘 유튜브 채널에 올라가고, 라이브 다시보기와 클립도 채널로 모인다.
  // cats: 분야별 품질 배수 / viral: 떡상 확률에 더한다 / flop: 떡락 확률 배수 / dono: 후원 배수 / conv: 라이브 → 구독 전환 배수
  // partner: 그 플랫폼에서 인정받으면(사건) 그곳 방송에 붙는 혜택
  // 플랫폼 이름만 빌렸다. 수치와 성격은 게임 속 설정이다.
  var PLATFORMS = [
    { id: 'yt', name: '유튜브 라이브', short: '유튜브', unit: '구독자', cur: '슈퍼챗', color: '#ff3355',
      about: '채널 구독자가 그대로 들어온다. 다시보기가 채널에 바로 남아서 구독 전환이 가장 좋다. 분야 보정은 없다.',
      cats: {}, viral: 0, flop: 1, dono: 1, conv: 1 },
    { id: 'chzzk', name: '치지직', short: '치지직', unit: '팔로워', cur: '치즈', color: '#00a87e',
      about: '게임 스트리머가 많이 모이는 곳. 신입 방송도 추천 칸에 잘 걸려서 떡상이 잦지만, 방송이 많아서 묻히기도 쉽다. 노래 방송은 잘 안 본다.',
      cats: { '게임': 1.07, '음악': 0.95 }, viral: 0.012, flop: 1.1, dono: 1.1, conv: 0.9,
      partner: { name: '파트너 스트리머', viral: 0.01, dono: 1.1 } },
    { id: 'twitch', name: '트위치', short: '트위치', unit: '팔로워', cur: '비트', color: '#8a5cf6',
      about: '해외 시청자가 많은 곳. 게임·노래 클립이 해외로 퍼지면 크게 뜨지만, 한국어 토크만으로는 사람이 잘 안 모여서 떡락도 잦다.',
      cats: { '게임': 1.04, '음악': 1.07, '토크': 0.93 }, viral: 0.02, flop: 1.35, dono: 0.85, conv: 0.95,
      partner: { name: '트위치 파트너', viral: 0.01, flop: 0.85 } },
    { id: 'soop', name: '숲', short: '숲', unit: '애청자', cur: '별풍선', color: '#1f8fff',
      about: '애청자 문화가 강한 곳. 먹방과 토크가 잘 되고 별풍선 후원이 크다. 떡락은 적지만 새 시청자가 잘 안 들어와서 떡상은 드물다.',
      cats: { '먹방': 1.1, '토크': 1.05, '음악': 1.03, '게임': 0.95 }, viral: -0.005, flop: 0.65, dono: 1.6, conv: 0.95,
      partner: { name: '베스트 스트리머', dono: 1.2, flop: 0.9 } }
  ];

  // ── 버튜버 아바타 ── 버튜버가 되면 외모 대신 아바타 값(look)을 쓴다. 외모 스탯은 더는 아무 데도 들어가지 않는다.
  var AVATARS = [null,
    { tier: 1, name: '2D 일러스트 아바타', short: '2D', price: 400000, look: 10, desc: '그림 한 장에 표정 몇 개. 입만 뻐끔뻐끔 움직인다.' },
    { tier: 2, name: 'Live2D 아바타', short: 'Live2D', price: 1500000, look: 18, desc: '눈 깜빡임, 머리카락 흔들림까지. 버튜버의 기본.' },
    { tier: 3, name: '3D 아바타', short: '3D', price: 6000000, look: 26, desc: '전신이 움직인다. 3D 라이브와 댄스 커버를 할 수 있다.' }
  ];

  // ── 게임 종목 ── 게임 방송·시청자 참여 게임·멸망전·e스포츠 같이 보기는 '주 종목'으로 한다.
  // w: 게임 방송 품질에 들어가는 스탯(게임 방송은 콘텐츠 대신 종목의 스탯을 쓴다) / plat: 그 플랫폼에서 라이브할 때 게임 콘텐츠 품질 배수
  // top: 다이아몬드 위 두 티어 이름 / solo: 1대1 게임이라 대회에 팀원이 없다
  // 게임 이름만 빌렸다. 티어 구간, 수치, 대회는 모두 게임 속 설정이다.
  var GAMES = [
    { id: 'lol', name: '리그 오브 레전드', short: '롤', icon: 'compass', w: { int: 0.4, agi: 0.4, talk: 0.2 }, plat: { chzzk: 1.06, soop: 1.03 }, top: ['마스터', '챌린저'],
      about: '5대5 팀 전략 게임. 판단과 손이 반반이다. 국내에서 가장 많이 보는 게임이라 치지직에서 잘 된다.' },
    { id: 'valo', name: '발로란트', short: '발로', icon: 'crosshair', w: { agi: 0.6, int: 0.2, talk: 0.2 }, plat: { chzzk: 1.04, twitch: 1.08 }, top: ['불멸', '레디언트'],
      about: '5대5 전술 슈팅. 에임이 전부다. 해외 시청자가 많이 봐서 트위치와 궁합이 좋다.' },
    { id: 'pubg', name: '배틀그라운드', short: '배그', icon: 'backpack', w: { agi: 0.5, int: 0.3, hp: 0.2 }, plat: { soop: 1.06, twitch: 1.03 }, top: ['마스터', '서바이버'],
      about: '백 명이 떨어져 한 명이 남는 배틀로얄. 한 판이 길어서 오래 버티는 체력도 실력이다.' },
    { id: 'ow', name: '오버워치 2', short: '옵치', icon: 'joystick', w: { agi: 0.5, talk: 0.3, kind: 0.2 }, plat: { twitch: 1.06 }, top: ['그랜드마스터', '챔피언'],
      about: '5대5 영웅 슈팅. 팀원과 말이 잘 통하면 이긴다. 친절하면 트롤이 덜 나온다.' },
    { id: 'sc', name: '스타크래프트', short: '스타', icon: 'keyboard', w: { int: 0.5, agi: 0.5 }, plat: { soop: 1.1 }, top: ['마스터', '그랜드마스터'], solo: true,
      about: '1대1 실시간 전략. 숲에서 오래 사랑받는 종목이다. 대회에 팀원 없이 혼자 나간다.' }
  ];
  // 티어 여덟 단계. 아래 여섯은 종목 공통, 위 둘은 종목마다 이름이 다르다(GAMES.top).
  // 티어 능력은 주 종목 게임 콘텐츠에 붙는다. q: 품질 배수 / viral: 떡상 확률 +%p / flop: 떡락 확률 배수 / dono: 후원 배수 / cup: 대회 판정 보너스
  var TIER_NAMES = ['아이언', '브론즈', '실버', '골드', '플래티넘', '다이아몬드'];
  var TIERS = [
    { color: '#6f6a64', q: 0.95, viral: 0.005, cup: -2, note: '못해서 웃긴 클립이 가끔 돈다' },
    { color: '#a86b3c', q: 1, cup: -1 },
    { color: '#8e9aa6', q: 1.02, cup: 0 },
    { color: '#d9a400', q: 1.04, cup: 0, note: '치지직컵 신청 자격이 생긴다' },
    { color: '#2fa58c', q: 1.06, viral: 0.005, flop: 0.95, cup: 1 },
    { color: '#3f7cff', q: 1.08, viral: 0.01, flop: 0.9, dono: 1.1, cup: 1 },
    { color: '#9b5cf6', q: 1.11, viral: 0.015, flop: 0.85, dono: 1.15, cup: 2, note: '객원 해설 섭외가 온다' },
    { color: '#ff3355', q: 1.14, viral: 0.02, flop: 0.8, dono: 1.2, cup: 2, note: '프로팀 스카우트가 지켜본다' }
  ];

  // ── 대회 ── 해마다 같은 날 열린다(연장 방송이면 100일마다 다시). 열리기 열흘 전부터 하루 전까지 신청하고, 그날 출전하면 하루를 쓴다.
  // host: 그 플랫폼에서 라이브해야 신청할 수 있다 / invite: 구독자가 이만큼 넘으면 다른 플랫폼이어도 초청 / games: 나갈 수 있는 종목(null이면 아무거나)
  // need: 주 종목 티어·구독자 조건 / prize: 우승·준우승·4강·8강 상금 / fame: 구독자 보상 배수 / dc: 라운드마다 이겨야 하는 목표값 / team: 팀전
  // 대회 이름은 플랫폼 이름을 빌렸고, 날짜·상금·규칙은 모두 게임 속 설정이다.
  var TOURNEYS = [
    { id: 'pcbang', name: '동네 PC방 대회', icon: 'keyboard', host: null, days: [12, 47, 82], games: null, need: { tier: 1 }, team: false,
      prize: [500000, 200000, 100000], fame: 0.4, dc: [10, 12, 14],
      about: '단골 PC방 사장님이 여는 작은 대회. 상금은 작아도 첫 대회로 딱이다. 종목은 아무거나.' },
    { id: 'soopmj', name: '숲 멸망전', icon: 'arcade', host: 'soop', invite: 30000, days: [25, 55, 85], games: ['lol', 'pubg', 'sc'], need: { tier: 2, subs: 3000 }, team: true,
      prize: [15000000, 6000000, 2000000, 800000], fame: 1.3, dc: [12, 14, 16, 18],
      about: '숲 스트리머들이 팀을 짜서 붙는 멸망전. 지면 벌칙, 이기면 상금. 애청자 응원이 뜨겁다.' },
    { id: 'chzzkcup', name: '치지직컵', icon: 'gamepad', host: 'chzzk', invite: 50000, days: [30, 60, 90], games: ['lol', 'valo'], need: { tier: 3, subs: 5000 }, team: true,
      prize: [20000000, 8000000, 3000000, 1000000], fame: 1.6, dc: [13, 15, 17, 19],
      about: '치지직 스트리머 팀 대항전. 중계 시청자가 많아서 잘하면 크게 뜬다.' },
    { id: 'twinv', name: '트위치 인비테이셔널', icon: 'passport', host: 'twitch', invite: 80000, days: [35, 70], games: ['valo', 'ow', 'pubg'], need: { tier: 4, subs: 8000 }, team: true,
      prize: [25000000, 10000000, 4000000, 1500000], fame: 1.5, dc: [14, 16, 18, 20],
      about: '해외 스트리머까지 부르는 국제 초청전. 클립이 해외 커뮤니티로 퍼진다.' },
    { id: 'creleague', name: '크리에이터 e스포츠 리그', icon: 'monitor-wide', host: null, days: [50, 95], games: null, need: { tier: 4, subs: 30000 }, team: true,
      prize: [30000000, 12000000, 5000000, 2000000], fame: 2, dc: [15, 17, 19, 21],
      about: '구독자 3만 명이 넘는 크리에이터만 나오는 큰 리그. 플랫폼 상관없이 누구나 신청할 수 있다.' }
  ];
  // 스탯 대회: 게임이 아니라 스탯 하나로 겨루는 개인전. 주 종목이 없어도 된다. 입상하면 며칠 동안 그 스탯 콘텐츠가 화제가 된다(떡상 확률 +).
  // stat: 겨루는 스탯 / need.stat: 그 스탯 조건. 대회 이름과 내용은 전부 게임 속 설정이다.
  var STAT_CUP = { need: { stat: 16, subs: 1000 }, team: false, prize: [5000000, 2000000, 800000], fame: 0.7, dc: [13, 16, 19], cost: 25 };
  [
    { id: 'ironrace', stat: 'hp', name: '크리에이터 철인 레이스', icon: 'bottle', days: [18, 58], about: '달리기, 자전거, 수영을 하루에 끝내는 체력 대회. 숨이 턱까지 차오르는 모습이 그대로 생중계된다.' },
    { id: 'quizking', stat: 'int', name: '크리에이터 퀴즈왕', icon: 'book-open', days: [22, 64], about: '시사부터 잡학까지 묻는 퀴즈 토너먼트. 정답 하나에 채팅창이 "와 이걸 아네"로 도배된다.' },
    { id: 'talkbattle', stat: 'talk', name: '입담 배틀 토너먼트', icon: 'mic', days: [28, 68], about: '주제 하나로 3분씩 말로 붙는 토크 배틀. 명대사 하나면 클립이 온 커뮤니티에 돈다.' },
    { id: 'reflex', stat: 'agi', name: '순발력 챌린지 대회', icon: 'hourglass', days: [40, 78], about: '반응 속도, 리듬 게임, 몸으로 하는 미션까지. 손이 빠른 사람이 이긴다.' },
    { id: 'shortsfest', stat: 'cre', name: '쇼츠 영상제', icon: 'phone', days: [20, 44, 74], about: '1분짜리 영상 하나로 겨루는 영상제. 심사위원 앞에서 기획 의도를 발표한다.' },
    { id: 'charity', stat: 'kind', name: '자선 방송 페스티벌', icon: 'coin', days: [33, 88], about: '하루 동안 모금 방송을 하는 축제. 시청자 마음을 가장 많이 움직인 사람이 상을 받고, 상금은 이름을 걸고 쓴다.' },
    { id: 'fashionweek', stat: 'look', name: '크리에이터 패션위크', icon: 'brushes', days: [38, 76], noVt: true, about: '크리에이터들이 런웨이에 서는 날. 사진 한 장이 썸네일 백 장보다 세다.' },
    { id: 'singking', stat: 'sing', name: '스트리머 노래왕', icon: 'headphones', days: [42, 80], about: '예선 녹음, 본선 라이브, 결승 무반주. 마지막 소절에서 채팅창이 멈춘다.' }
  ].forEach(function (k) { Object.keys(STAT_CUP).forEach(function (x) { if (k[x] == null) k[x] = STAT_CUP[x]; }); k.host = null; k.games = null; TOURNEYS.push(k); });
  // 상대 팀 이름이 모자랄 때 쓴다
  var CUP_FOES = ['팀 고인물', '팀 새벽세시', '치킨은반반', '민초연합', '랭크 지박령', '피지컬 괴물들', '퇴근하고싶다', '탕수육부먹파', '팀 에임핵아님', '버스기사 협회'];
  var GAME_BY = {}; GAMES.forEach(function (g) { GAME_BY[g.id] = g; });

  var GEAR = {
    mic: { name: '마이크', icon: 'mic', tiers: [
      { name: '폰 이어폰 마이크', price: 0 },
      { name: 'USB 마이크', price: 150000 },
      { name: '콘덴서 마이크', price: 900000 },
      { name: '방송용 오디오 세트', price: 4000000 }] },
    cam: { name: '카메라', icon: 'cam-mirrorless', tiers: [
      { name: '폰 카메라', price: 0 },
      { name: '웹캠', price: 120000 },
      { name: '미러리스', price: 1200000 },
      { name: '시네마 카메라', price: 5000000 }] },
    pc: { name: '컴퓨터', icon: 'monitor', tiers: [
      { name: '낡은 노트북', price: 0 },
      { name: '중고 데스크톱', price: 500000 },
      { name: '게이밍 PC', price: 2000000 },
      { name: '편집용 워크스테이션', price: 6000000 }] },
    room: { name: '작업실', icon: 'keys', tiers: [
      { name: '원룸 구석', price: 0 },
      { name: '꾸민 방', price: 800000 },
      { name: '방음 작업실', price: 3500000 },
      { name: '개인 스튜디오', price: 12000000 }] },
    staff: { name: '편집자', icon: 'folder', tiers: [
      { name: '혼자 다 함', price: 0 },
      { name: '알바 편집자', price: 1000000 },
      { name: '전담 편집팀', price: 5000000 }] }
  };
  // 같은 장비 태그 콘텐츠 품질 보너스, 작업실은 모든 콘텐츠에 조금씩
  var GEAR_BONUS = [0, 0.15, 0.3, 0.5];
  var ROOM_BONUS = [0, 0.05, 0.1, 0.16];
  var ROOM_REST = [1, 1.15, 1.3, 1.45];
  var STAFF_COST = [1, 0.8, 0.65];
  var STAFF_Q = [0, 0.03, 0.1];

  // ── 매니저 ── 한 번에 한 명. 계약금을 내고 고용하면 매일 일당이 나간다. 일당을 못 주면 그만둔다.
  var SKILLS = {
    cmt: { name: '댓글 관리', desc: '악플을 지우고 고정 댓글로 분위기를 잡는다. 악플 테러와 어그로 논란이 덜 오고, 망한 영상에도 멘탈이 덜 깎인다.' },
    flop: { name: '떡락 방지', desc: '올리기 전에 썸네일과 제목을 검수한다. 떡락 확률이 절반.' },
    sched: { name: '일정 관리', desc: '촬영 동선을 짜 준다. 방송 컨디션 소모 −20%, 번아웃이 덜 온다.' },
    fans: { name: '팬 관리', desc: '커뮤니티 탭과 팬카페를 챙긴다. 구독자 이탈 −30%.' },
    deal: { name: '협찬 영업', desc: '광고주를 물어 온다. 협찬 단가 +30%. 뒷광고 제안은 알아서 거른다.' },
    pr: { name: '위기 대응', desc: '논란이 터지면 대응을 같이 짠다. 논란·악플·저작권 사건 판정 +3.' }
  };
  var MANAGERS = [
    { id: 'saebom', name: '박새봄', role: '새내기 매니저', icon: 'clipboard', need: 1000, fee: 300000, pay: 10000, skills: ['cmt', 'fans'],
      hello: '"댓글창은 제가 지킬게요! 악플은 보이는 족족 지웁니다."' },
    { id: 'doyun', name: '최도윤', role: '경력 매니저', icon: 'briefcase', need: 10000, fee: 1500000, pay: 50000, skills: ['flop', 'sched'],
      hello: '"썸네일은 올리기 전에 저한테 먼저 보여 주세요. 망할 영상은 딱 보면 압니다."' },
    { id: 'jiseok', name: '한지석', role: '영업 팀장', icon: 'calculator', need: 30000, fee: 3000000, pay: 100000, skills: ['deal', 'pr', 'fans'],
      hello: '"광고는 제가 물어 오고, 불은 제가 끕니다. 이상한 광고는 제 선에서 자릅니다."' },
    { id: 'sera', name: '오세라', role: '전설의 매니저', icon: 'lanyard', need: 100000, fee: 12000000, pay: 300000, skills: ['cmt', 'flop', 'sched', 'pr'],
      hello: '"골드 버튼 셋을 만들어 본 사람이에요. 다음은 이 채널 차례예요."' }
  ];
  var MGR_BY = {}; MANAGERS.forEach(function (m) { MGR_BY[m.id] = m; });
  function mgrSkill(s, k) { var m = s.mgr && MGR_BY[s.mgr.id]; return !!(m && m.skills.indexOf(k) >= 0); }
  // 댓글 관리 매니저가 영상마다 박아 두는 고정 댓글
  var PINS = ['오늘도 끝까지 봐 주셔서 감사합니다! 다음 편도 기대해 주세요.', '악플은 보이는 대로 정리하고 있어요. 예쁜 말만 남겨 주세요!',
    '타임라인 정리해 뒀어요. 좋아요 한 번씩 부탁드려요!', '채널 공지: 비방·도배 댓글은 바로 정리합니다. 즐겁게 봐 주세요.', '다음 영상 주제는 댓글로 받습니다. 많이 남겨 주세요!'];

  var TRAITS = [
    { id: 'stomach', name: '강철 위장', desc: '먹방·요리 품질 +25%' },
    { id: 'glass', name: '유리 멘탈', desc: '멘탈 피해 +40%. 대신 창의력 +3' , mod: { cre: 3 } },
    { id: 'insider', name: '인싸', desc: '합방·협찬 연락이 자주 온다. 화술 +1', mod: { talk: 1 } },
    { id: 'goldhand', name: '금손 편집', desc: '쇼츠·리액션·게임 품질 +15%' },
    { id: 'lucky', name: '운수대통', desc: '떡상 확률 +3%p' },
    { id: 'face', name: '화면발', desc: '모든 조회수 +10%' },
    { id: 'chill', name: '느긋함', desc: '휴식·외출 효과 +40%. 순발력 -1', mod: { agi: -1 } },
    { id: 'otaku', name: '찐덕후', desc: '게임·공포게임 품질 +25%' },
    { id: 'nerd', name: '공부벌레', desc: '지식 콘텐츠 품질 +20%. 지능 +2, 화술 -1', mod: { int: 2, talk: -1 } },
    { id: 'owl', name: '올빼미', desc: '라이브 후원 +30%. 컨디션 회복 -10%' },
    { id: 'voice', name: '꿀성대', desc: '노래 커버·노래 방송 품질 +20%. 노래 +2', mod: { sing: 2 } },
    { id: 'visual', name: '비주얼 담당', desc: '뷰티·브이로그·댄스 품질 +15%. 외모 +2', mod: { look: 2 } }
  ];

  // 캐릭터 그림: img/chars/<id>-<face>.webp , face = base | up | down
  var CHARS = [
    { id: 'hana', name: '하나', tag: '다정한 수다쟁이', hair: '#f49bb3', lines: ['오늘도 와 줬네? 고마워!', '구독자분들이랑 수다 떠는 게 제일 좋아.', '라면 먹을까 말까... 아니야 참자.', '썸네일 글씨체 바꿔 볼까?'], school: ['쉬는 시간에 수다 떠는 게 제일 좋아!', '급식 오늘 뭐더라?', '나중에 꼭 내 채널 만들 거야.'] },
    { id: 'rin', name: '린', tag: '쿨한 게이머', hair: '#2b2d42', lines: ['...왔어? 한 판만 하고 갈게.', '이번 시즌 랭크는 무조건 올린다.', '키보드 축 바꿨어. 손맛 좋다.', '채팅 읽고 있어. 다 보여.'], school: ['...수업 끝나면 랭크 돌릴 거야.', '시험? 벼락치기면 돼.', '방송은... 언젠가 할 거야.'] },
    { id: 'yuna', name: '유나', tag: '차분한 지식인', hair: '#a7c7e7', lines: ['오늘 주제는 뭘로 할까요?', '자료 조사만 세 시간 했어요.', '틀린 정보는 바로 정정합니다.', '커피가 떨어졌네요...'], school: ['오늘 배운 거 정리해 둘게요.', '도서관 자리 맡아 놨어요.', '진로 상담 신청했어요.'] },
    { id: 'sora', name: '소라', tag: '에너지 폭발 먹방러', hair: '#ff9f43', lines: ['밥 먹었어? 나는 두 번 먹었어!', '오늘은 매운 거 간다!', '스쿼트 100개 하고 왔어!', '컨디션 최고! 뭐든 찍자!'], school: ['체육 시간이 제일 좋아!', '매점 가자! 빵 사 줄게!', '끝나고 떡볶이 먹으러 가자!'] }
  ];

  // ── 다른 스트리머들 (합방 상대) ──
  // char가 있으면 그 캐릭터 그림이, img가 있으면 img/people/<img>.webp가 얼굴로 나온다. 내가 고른 캐릭터는 다른 인물로 나오지 않는다.
  // k: 내 구독자 대비 체급(비슷하게 같이 큰다) / stat: 그 사람 주력 합방에서 판정하는 스탯 / go: 수락 버튼
  // plat: 주로 방송하는 플랫폼 / vt: 버튜버 / face: 얼굴이 나와야 하는 합방(버튜버인 나와는 안 한다) / prof: 프로필
  var NPCS = [
    { id: 'hana', char: 'hana', name: '하나', channel: '하나랑 수다', plat: 'yt', cat: '토크', k: 1.0, stat: 'talk', go: '수다 합방 콜!',
      offer: '"안녕하세요, 「하나랑 수다」 하나예요! 우리 같이 수다 합방 해요. 풀 썰이 산더미예요!"',
      again: '"지난번에 진짜 재밌었어! 우리 또 하자. 이번엔 밤새 토크 어때?"',
      ok: '두 시간 내내 웃음이 끊이지 않았다. 「하나랑 수다」 시청자들이 우르르 넘어왔다.',
      fail: '둘 다 말이 많아서 서로 말을 자꾸 끊었다. 채팅창: "한 명씩 말해 주세요 ㅋㅋ"',
      prof: { tag: '다정한 수다쟁이', line: '오늘도 와 줬네? 고마워!', like: '라면, 썸네일 글씨체 고르기', bio: '구독자 닉네임을 하나하나 기억하는 토크 유튜버. 댓글 읽다가 방송 시간을 넘기기 일쑤다.' } },
    { id: 'rin', char: 'rin', name: '린', channel: 'RIN', plat: 'chzzk', cat: '게임', game: 'lol', gtier: 5, k: 1.6, stat: 'agi', go: '랭크 듀오 간다',
      offer: '"...「RIN」 린이야. 랭크 듀오 할래? 못하면 버스 태워 줄게."',
      again: '"오늘 듀오 돼? ...딱히 기다린 건 아니고."',
      ok: '마지막 판, 둘이서 1대3 역전승. 하이라이트가 양쪽 채널에서 동시에 돌았다.',
      fail: '내가 계속 먼저 죽었다. 린이 조용히 말했다. "...괜찮아. 연습하자." 그 장면이 클립으로 박제됐다.',
      prof: { tag: '쿨한 게이머', line: '...한 판만 하고 갈게.', like: '랭크 게임, 기계식 키보드', bio: '치지직에서 게임 방송을 하는 실력파. 말수는 적지만 채팅은 다 읽는다.' } },
    { id: 'yuna', char: 'yuna', name: '유나', channel: '유나의 노트', plat: 'yt', cat: '지식', k: 0.8, stat: 'int', go: '토론에 나간다',
      offer: '"「유나의 노트」 유나입니다. 이번 주 이슈로 같이 토론 방송을 해 보면 어떨까요?"',
      again: '"지난번 토론 반응이 정말 좋았어요. 이번엔 다른 주제로 한 번 더 해요."',
      ok: '논리 대 논리. "이게 진짜 토론이지" 댓글이 쏟아졌다.',
      fail: '자료 조사가 모자랐다. "그건 사실이 아니에요." 유나의 정정이 세 번이나 나왔다.',
      prof: { tag: '차분한 지식인', line: '틀린 정보는 바로 정정합니다.', like: '도서관, 아메리카노', bio: '시사와 과학을 쉽게 풀어 주는 지식 유튜버. 자료 조사에만 세 시간을 쓴다.' } },
    { id: 'sora', char: 'sora', name: '소라', channel: '소라는 배고파', plat: 'soop', cat: '먹방', k: 1.3, stat: 'hp', go: '먹방 대결 수락!',
      offer: '"안녕! 나 「소라는 배고파」 소라! 우리 먹방 대결 하자! 지는 사람이 계산하기!"',
      again: '"리매치다!! 이번엔 매운 걸로! 도망가기 없기!"',
      ok: '라면 열두 봉지 앞에서 끝까지 버텼다. 소라가 엄지를 번쩍 들었다.',
      fail: '세 그릇 만에 항복. 계산서는 내 몫이었다.', failMoney: -60000,
      prof: { tag: '에너지 폭발 먹방러', line: '밥 먹었어? 나는 두 번 먹었어!', like: '매운 음식, 스쿼트', bio: '숲에서 먹방을 하는 스트리머. 라면 열 봉지는 몸풀기라고 우긴다.' } },
    { id: 'lulu', img: 'lulu', name: '루루', channel: '버튜버 루루', plat: 'yt', vt: true, cat: '음악', k: 0.7, stat: 'sing', go: '듀엣 커버 콜',
      offer: '"버튜버 루루예요~ 우리 듀엣 커버 같이 불러요! 화음은 제가 맞출게요~"',
      again: '"듀엣 2탄 가요~ 이번엔 발라드로!"',
      ok: '화음이 생각보다 잘 맞았다. 듀엣 영상이 반복 재생되고 있다.',
      fail: '음이 반 키 엇나갔다. 루루 아바타가 웃음을 참느라 흔들렸다.',
      prof: { tag: '노래하는 버튜버', line: '화음은 제가 맞출게요~', like: '듀엣 커버, 고양이', bio: '보랏빛 트윈테일의 노래 버튜버. 고음을 낼 때마다 고양이 귀 헤드폰이 반짝인다.' } },
    { id: 'chef', img: 'chef', name: '셰프킴', channel: '자취요리 셰프킴', plat: 'yt', cat: '요리', k: 0.9, stat: 'cre', go: '요리 대결 수락',
      offer: '"자취요리 셰프킴입니다. 남은 재료로 요리 대결 한번 하실래요? 심사는 시청자들이."',
      again: '"지난번 승부는 무효로 하죠. 재대결입니다."',
      ok: '김치 하나로 세 가지 요리를 만들었다. 셰프킴이 진지하게 레시피를 물어봤다.',
      fail: '달걀을 태웠다. 셰프킴이 말없이 프라이팬을 가져갔다.',
      prof: { tag: '자취요리 고수', line: '남은 재료로 됩니다.', like: '냉장고 털기, 무쇠 팬', bio: '원룸 부엌에서 식당 맛을 내는 요리 유튜버. 달걀 태우는 사람을 못 참는다.' } },
    { id: 'gym', img: 'gym', name: '근육곰', channel: '근육곰의 홈트', plat: 'yt', face: true, cat: '스포츠', k: 0.6, stat: 'hp', go: '하체 루틴 도전',
      offer: '"근육곰입니다! 같이 하체 루틴 한번 해 봅시다! 끝까지 따라오면 인정!"',
      again: '"오늘 하체 하는 날입니다! 도망 금지!"',
      ok: '마지막 세트까지 따라갔다. "같이 운동했어요" 인증 댓글이 줄줄이 달렸다.',
      fail: '스쿼트 서른 개에서 주저앉았다. 근육곰이 업어서 소파에 눕혀 줬다.',
      prof: { tag: '다정한 근육', line: '끝까지 따라오면 인정!', like: '하체 운동, 닭가슴살', bio: '홈트 영상으로 유명한 운동 유튜버. 무서워 보이지만 초보에게는 한없이 다정하다.' } },
    { id: 'mimi', img: 'mimi', name: '밈밈', channel: '밈밈TV', plat: 'soop', cat: '예능', k: 1.2, stat: 'agi', go: '웃참 챌린지 콜',
      offer: '"밈밈TV 밈밈입니다!! 웃참 챌린지 합방 콜? 웃으면 벌칙!"',
      again: '"2차전 가자!! 이번엔 내가 안 웃는다!!"',
      ok: '서로 웃음을 참다가 동시에 터졌다. 그 장면이 그대로 밈이 됐다.',
      fail: '첫 판에 바로 웃어서 벌칙 풀코스. 얼굴에 밀가루를 뒤집어썼다.',
      prof: { tag: '밈 장인', line: '웃으면 벌칙!!', like: '웃참 챌린지, 밀가루 벌칙', bio: '숲에서 예능 방송을 하는 스트리머. 요즘 도는 밈은 다 이 방송에서 시작됐다는 소문이 있다.' } },
    { id: 'dodo', img: 'dodo', name: '도도', channel: '도도한 FPS', plat: 'chzzk', cat: '게임', game: 'pubg', gtier: 6, k: 1.4, stat: 'agi', go: '스크림 간다',
      offer: '"치지직에서 FPS 하는 도도예요. 이번 주 스트리머 스크림에 한 자리 비는데, 올래요?"',
      again: '"자리 하나 비워 뒀어요. 이번엔 캐리해 줘요."',
      ok: '마지막 라운드 클러치. 도도가 처음으로 마이크에 대고 소리를 질렀다.',
      fail: '첫 교전에서 바로 죽었다. 도도: "...관전 잘 봤어요."',
      prof: { tag: '냉정한 에임', line: '말보다 킬로 보여 줄게요.', like: '에임 연습, 민트초코', bio: '치지직의 FPS 스트리머. 표정이 잘 안 바뀌어서 "도도"라는 별명이 붙었다.' } },
    { id: 'byeolha', img: 'byeolha', name: '별하', channel: '별하의 밤 라디오', plat: 'soop', cat: '토크', k: 0.9, stat: 'talk', go: '라디오 게스트 출연',
      offer: '"숲에서 심야 라디오 하는 별하예요. 다음 주 게스트로 나와 줄래요? 사연 같이 읽어요."',
      again: '"청취자분들이 또 불러 달래요. 이번 주도 와 줄 거죠?"',
      ok: '사연 하나에 둘 다 울컥했다. 애청자들이 별풍선으로 박수를 보냈다.',
      fail: '긴장해서 사연 보낸 분 닉네임을 잘못 읽었다. 별하가 웃으며 다시 읽어 줬다.',
      prof: { tag: '새벽 감성 라디오', line: '오늘 밤도 별 하나 띄워 둘게요.', like: '사연, 캐모마일 차', bio: '숲에서 보이는 라디오를 하는 스트리머. 목소리 하나로 새벽 두 시를 책임진다.' } },
    { id: 'mia', img: 'mia', name: '미아', channel: 'Mia Plays', plat: 'twitch', cat: '게임', game: 'valo', gtier: 6, k: 1.1, stat: 'int', go: '영어 합방 도전',
      offer: '"Hi! 트위치에서 해외 시청자랑 방송하는 미아예요. 같이 영어 합방 해요! 통역은 반반!"',
      again: '"My chat misses you! 또 해요!"',
      ok: '어설픈 영어에도 해외 채팅이 터졌다. "KOREAN FRIEND!!" 클립이 돌았다.',
      fail: '영어가 안 나와서 "예스"만 열두 번 했다. 그 장면이 밈이 됐다.',
      prof: { tag: '두 나라 말 게이머', line: 'Chat, say hi!', like: '인디 게임, 떡볶이', bio: '미국에서 자라 서울로 온 트위치 스트리머. 해외 시청자에게 한국을 소개하는 게 취미다.' } },
    { id: 'nabi', img: 'nabi', name: '나비', channel: '나비 NABI', plat: 'chzzk', vt: true, cat: '게임', game: 'ow', gtier: 4, k: 1.2, stat: 'agi', go: '버튜버 합방 콜',
      offer: '"치지직 버튜버 나비예요! 같이 공포게임 해요! 저 혼자는 무서워요..."',
      again: '"또 무서운 거 나왔어요... 같이 해 줄 거죠?"',
      ok: '비명 합창 두 시간. 아바타 둘이 동시에 튀어 오르는 클립이 퍼졌다.',
      fail: '내가 너무 무서워해서 나비가 오히려 달래 줬다.',
      prof: { tag: '겁 많은 버튜버', line: '으앗! 지금 뭐가 지나갔어요?!', like: '공포게임(무서워함), 딸기우유', bio: '민트색 트윈테일의 치지직 버튜버. 무서워하면서도 공포게임을 놓지 못한다.' } },
    { id: 'haru', img: 'haru', name: '하루', channel: '하루의 자장가', plat: 'twitch', vt: true, cat: '음악', k: 0.8, stat: 'sing', go: '자장가 듀엣',
      offer: '"...안녕하세요, 하루예요. 잠 못 드는 분들을 위해 같이 자장가 불러 줄래요?"',
      again: '"오늘 밤도... 같이 불러 줄래요?"',
      ok: '둘의 목소리가 포개지자 채팅창이 "zzz"로 가득 찼다. 칭찬이다.',
      fail: '내가 먼저 졸아 버렸다. 하루의 아바타가 조용히 이불을 덮어 줬다.',
      prof: { tag: '졸린 목소리', line: '...자장자장...', like: '베개, 빗소리', bio: '트위치에서 ASMR과 자장가를 하는 버튜버. 해외 팬들이 잠들기 전에 틀어 둔다.' } },
    { id: 'jun', img: 'jun', name: '준', channel: '캐스터 준', plat: 'chzzk', cat: '게임', game: 'sc', gtier: 6, k: 1.5, stat: 'talk', go: '같이 중계한다',
      offer: '"치지직에서 e스포츠 같이 보기를 하는 캐스터 준입니다. 결승전 날 해설로 모시고 싶습니다!"',
      again: '"이번 시즌도 같이 중계하시죠. 자리는 비워 뒀습니다."',
      ok: '역전승 순간 둘이 동시에 소리쳤다. 그 중계 클립이 커뮤니티 1위에 올랐다.',
      fail: '선수 이름을 세 번 틀렸다. 준이 매끄럽게 정정해 줬다.',
      prof: { tag: '목청 큰 캐스터', line: '이게 되네요오오!', like: 'e스포츠, 목캔디', bio: '치지직에서 대회를 같이 보며 중계하는 캐스터. 결승전 날엔 시청자가 수만 명이다.' } },
    { id: 'haneul', img: 'haneul', name: '하늘', channel: '하늘 지구여행', plat: 'yt', face: true, cat: '일상', k: 1.0, stat: 'hp', go: '같이 떠난다',
      offer: '"여행 유튜버 하늘이에요! 이번에 제주도 한 바퀴 도는데 같이 갈래요? 경비는 반반!"',
      again: '"다음 여행지 정했어요! 이번엔 강원도!"',
      ok: '한라산 정상에서 둘이 찍은 영상이 여행 추천에 올랐다.',
      fail: '배멀미로 하루 종일 누워 있었다. 하늘이 혼자 찍어 왔다.', failMoney: -80000,
      prof: { tag: '배낭 하나 여행가', line: '일단 가 보면 알아요!', like: '기차 여행, 시장 구경', bio: '배낭 하나로 전국을 도는 여행 유튜버. 길을 잃는 것도 콘텐츠라고 생각한다.' } },
    { id: 'chaea', img: 'chaea', name: '채아', channel: '채아 댄스', plat: 'yt', face: true, cat: '음악', k: 1.3, stat: 'agi', go: '챌린지 같이 춘다',
      offer: '"안녕하세요, 채아 댄스 채아예요! 이번 유행 챌린지 같이 춰요! 안무는 제가 알려 드릴게요."',
      again: '"새 챌린지 나왔어요! 연습실 잡아 둘게요!"',
      ok: '칼군무가 맞아떨어졌다. 챌린지 영상이 쇼츠 인기 목록에 올랐다.',
      fail: '박자를 반 박자씩 놓쳤다. 채아가 웃으며 "다시 한 번!"을 외쳤다.',
      prof: { tag: '연습벌레 댄서', line: '한 번만 더 맞춰 봐요!', like: '연습실, 이온음료', bio: '유행하는 챌린지는 하루 만에 따는 댄스 유튜버. 연습실 거울 앞이 제일 편하다.' } },
    { id: 'soeun', img: 'soeun', name: '소은', channel: '소은 메이크업', plat: 'yt', face: true, cat: '뷰티', k: 1.1, stat: 'look', go: '메이크업 합방',
      offer: '"뷰티 유튜버 소은이에요. 서로 메이크업 해 주기 합방 해요! 어울리는 색 찾아 드릴게요."',
      again: '"이번엔 가을 메이크업으로 해 봐요!"',
      ok: '서로 해 준 메이크업이 의외로 찰떡이었다. 저장 수가 계속 오른다.',
      fail: '아이라인이 짝짝이가 됐다. 소은이 조용히 클렌징 티슈를 내밀었다.',
      prof: { tag: '퍼스널 컬러 장인', line: '이 색 진짜 잘 어울려요.', like: '립 발색, 필름 카메라', bio: '피부 톤만 보고 어울리는 색을 맞히는 뷰티 유튜버. 리뷰는 솔직하게 하는 게 원칙이다.' } },
    { id: 'gom', img: 'gom', name: '곰곰', channel: '먹방대장 곰곰', plat: 'yt', cat: '먹방', big: true, subs: 3200000, stat: 'talk',
      prof: { tag: '먹방계 큰손', line: '다들 가서 봐 봐.', like: '국밥, 신인 발굴', bio: '구독자 320만의 먹방 유튜버. 곰돌이 모자가 트레이드마크이고, 신인 채널을 언급해 주는 걸로 유명하다.' } },
    { id: 'aria', img: 'aria', name: '아리아', channel: 'ARIA Ch.', plat: 'twitch', vt: true, cat: '음악', big: true, subs: 1800000, stat: 'sing',
      prof: { tag: '버튜버계 디바', line: '무대는 함께라서 빛나요.', like: '3D 라이브, 오페라', bio: '팔로워 180만의 버튜버. 신인 버튜버를 자기 무대에 불러 주는 걸로 유명하다.' } }
  ];

  var MILESTONES = [
    { subs: 100, title: '첫 100명', text: '구독자 100명. 이제 댓글에 모르는 사람 이름이 보이기 시작한다.', points: 1, mental: 10 },
    { subs: 1000, title: '수익 창출 승인', text: '구독자 1,000명 돌파! 오늘부터 조회수가 돈이 된다.', points: 2, mental: 15, monetize: true },
    { subs: 10000, title: '구독자 1만', text: '만 명이 이 채널을 기다린다. 팬카페가 생겼다.', points: 2, mental: 15 },
    { subs: 100000, title: '실버 버튼', text: '10만 구독. 반짝이는 은색 상패가 택배로 왔다.', points: 2, mental: 20, award: 'silver' },
    { subs: 1000000, title: '골드 버튼', text: '100만 구독. 진짜로 해냈다. 금색 상패를 들고 한참 웃었다.', points: 3, mental: 30, award: 'gold' },
    { subs: 10000000, title: '다이아 버튼', text: '1,000만 구독. 이제 전설이다.', points: 3, mental: 30, award: 'diamond' }
  ];

  var ENDINGS = [
    { min: 10000000, title: '다이아 버튼 레전드', line: '이름만 대면 모두가 아는 사람이 됐다.' },
    { min: 1000000, title: '골드 버튼 유튜버', line: '100만 명이 다음 영상을 기다린다.' },
    { min: 100000, title: '실버 버튼 유튜버', line: '어엿한 직업 유튜버. 다음 목표는 골드다.' },
    { min: 10000, title: '떠오르는 신예', line: '알아보는 사람이 생겼다. 이제 시작이다.' },
    { min: 1000, title: '새싹 크리에이터', line: '작지만 단단한 채널. 댓글 하나하나가 소중하다.' },
    { min: 0, title: '취미 유튜버', line: '숫자는 작아도 즐거웠다. 그거면 됐다.' }
  ];
  var EPITHETS = { hp: '강철 체력', int: '지식 장인', talk: '토크의 신', agi: '피지컬 괴물', cre: '밈 제조기', kind: '국민 호감', look: '얼굴 천재', sing: '음색 깡패' };

  // ── 영상 제목 ──
  var FILL = {
    game: ['배틀로얄', '리듬게임', '레트로 게임', '모바일 RPG', '격투 게임', '생존 게임', '퍼즐 게임'],
    food: ['마라탕', '떡볶이', '치킨', '짜장면', '라면', '곱창', '탕후루', '김밥', '족발', '돈가스'],
    place: ['카페 투어', '한강', '전시회', '전통시장', '바다', '동네 서점'],
    subject: ['경제', '세계사', '수학', '심리학', '천문학', '코딩', '철학', '뇌과학'],
    dish: ['파스타', '김치볶음밥', '카레', '계란말이', '떡볶이', '토스트', '된장찌개'],
    genre: ['발라드', '아이돌 노래', '시티팝', 'OST', '밴드 곡', '동요'],
    thing: ['무선 이어폰', '키보드', '노트북', '전기자전거', '공기청정기', '캠핑 의자', '태블릿'],
    exp: ['화산', '슬라임', '번개', '얼음', '물로켓', '자석'],
    part: ['복근', '하체', '어깨', '전신', '거북목 교정'],
    city: ['제주', '부산', '강릉', '여수', '경주', '속초'],
    big: ['무인도 탈출', '방탈출 직접 만들기', '단편 영화', '구독자 오디션', '24시간 생방송'],
    style: ['꾸안꾸', '스트릿', '빈티지', '캠퍼스룩', '데이트룩', '여름 쿨톤', '가을 웜톤']
  };
  var TITLES = {
    chat: ['오늘 진짜 별일 다 있었음 (수다)', '구독자랑 밸런스 게임 하기', '새벽 수다방, 아무 얘기나', '고민 상담 해 드립니다', 'TMI 대방출 Q&A'],
    game: ['{game} 랭크 {n}연승 도전', '구독자랑 {game} 내전 ㅋㅋㅋ', '[{game}] {tier} 구간 솔랭 실화냐', '이 판은 진짜 레전드였다', '{tier} 탈출할 때까지 안 끕니다 ({game})', '{game} 장인 되는 법 ({tier} 시점)'],
    eatlive: ['[먹방 라이브] {food} 같이 먹어요', '{food} {n}인분 라이브로 도전', '야식 {food} 라이브 (채팅 읽음)', '시청자 추천 {food} 먹방 라이브'],
    mukbang: ['{food} {n}인분 혼자 다 먹기', '편의점 신상 전부 먹어 봄', '맵기 {n}단계 {food} 도전', '{food} 먹방 (소리 주의)', '치팅데이 {food} 폭식'],
    beauty: ['데일리 메이크업 {n}분 컷', '{style} 코디 일주일', '자취생 저렴이 화장품 추천', '{n}만 원으로 {style} 완성하기', '퍼스널 컬러 진단 받아 봄'],
    dance: ['요즘 유행 챌린지 다 춰 봄', '아이돌 노래 안무 커버', '안무 {n}시간 만에 외우기', '거울 모드 안무 커버', '댄스 챌린지 {n}연속'],
    singlive: ['신청곡 받아요 (노래 방송)', '새벽 감성 노래방 라이브', '{genre} 메들리 라이브', '구독자 신청곡 {n}곡 연속'],
    vlog: ['평범한 하루 브이로그', '혼자 {place} 다녀옴', '자취방 대청소 브이로그', '새벽 5시 갓생 루틴', '택배 언박싱하고 노는 날'],
    shorts: ['이거 아는 사람?', '3초 만에 기분 좋아지는 법', '10년 차만 아는 꿀팁', '이게 된다고?', '#밈 #챌린지'],
    react: ['요즘 난리 난 영상 리액션', '{genre} 뮤비 첫 감상', '시청자 추천 영상 리액션', '옛날 내 영상 보기 (흑역사)', '반전 영상 모음 보다가 소리 지름'],
    study: ['{subject} 10분 만에 정리', '{subject}, 아무도 안 알려 주는 원리', '시험 전날 보는 {subject} 총정리', '{subject}를 게임으로 배우면'],
    cook: ['자취생 {n}천 원 {dish}', '{dish} 황금 레시피', '냉장고 털어서 {dish} 만들기', '전자레인지로 {dish} 가능?'],
    challenge: ['{n}시간 동안 말 안 하기 챌린지', '친구 몰카 ㅋㅋㅋ (합의함)', '1만 원으로 하루 버티기', '계단 {n}0층 오르기 도전', '눈 가리고 요리하기'],
    cover: ['{genre} 커버 (라이브 버전)', '새벽 감성 어쿠스틱 커버', '요청곡 메들리', '{genre} 한 소절 챌린지'],
    horror: ['공포게임 {n}개 연속 (비명 주의)', '혼자 하면 안 되는 게임', '새벽 3시 공포게임', '점프 스케어 없다면서요'],
    review: ['요즘 논란 총정리', '{thing} 솔직 리뷰', '내 돈 주고 산 {thing} 한 달 후기', '이 {thing} 사지 마세요'],
    science: ['{exp} 실험 (따라 하지 마세요)', '집에서 만드는 {exp}', '물리 법칙으로 {exp} 만들기', '{exp}의 원리, 직접 보여 드림'],
    fitness: ['{n}0일 홈트 챌린지', '하루 10분 {part} 루틴', '운동 싫어하는 사람의 홈트', '{part} 운동, 이것만 하세요'],
    charity: ['후원금 전액 기부 방송', '보호소 봉사 다녀왔어요', '구독자와 함께하는 기부 라이브'],
    travel: ['{city} {n}박 {m}일 여행', '혼자 {city} 가기', '{city} 현지인 맛집 투어'],
    project: ['[대형기획] 구독자 {n}0명과 {big}', '제작비 몰빵한 {big}', '한 달 준비한 {big}'],
    watchparty: ['결승전 같이 보기 (화면은 중계 채널에서)', '{game} 리그 같이 응원해요', '오늘 경기 예측 맞히면 이벤트', '역전승 나오면 소리 지름 주의'],
    viewerplay: ['시청자랑 {game} 한 판 (선착순 참여)', '시청자 팀 vs 내 팀 {game} 대결', '참여하신 분 전원 칭호 드림 ({game})', '시참 {n}판 연속', '{tier} 스트리머랑 {game} 한 판'],
    global: ['Korean streamer talks with world chat', '영어로 한국 문화 Q&A', 'Teaching Korean slang to chat', '해외 시청자랑 {food} 얘기'],
    irl: ['서울 밤거리 IRL 산책', '{place} IRL 라이브', '폰 하나 들고 {city} 걷기', '편의점 신상 털기 IRL'],
    radio: ['[보이는 라디오] 오늘 밤의 사연', '새벽 두 시, 사연 읽어 드려요', '신청곡 받는 심야 라디오', '[라디오] {genre} 특집'],
    match: ['[멸망전] {game} 팀 대결 {n}일차', '멸망전 결승 (벌칙 걸림)', '스트리머 {n}명 {game} 대전', '멸망전 연습 경기'],
    asmr: ['[ASMR] 빗소리와 속삭임', '[ASMR] 연필 사각사각 공부 소리', '잠 안 올 때 듣는 {genre} 허밍', '[ASMR] {n}시간 타이핑 소리'],
    outfit: ['[신의상] 드디어 공개합니다!!', '여름 신의상 공개 방송', '{style} 신의상 최초 공개', '신의상 기념 {n}시간 방송'],
    live3d: ['[3D LIVE] 첫 3D 무대', '3D 라이브 {genre} 메들리', '3D 아바타로 {n}곡 연속 라이브', '[3D] 춤추고 노래하는 날']
  };
  var THUMB = {
    chat: ['TMI 주의', '썰 풀이', 'Q&A'], game: ['역대급 판', '이게 되네?', '랭크 박살'], mukbang: ['10인분?!', '맵기 5단계', '완뚝'], eatlive: ['같이 먹자', '야식 라이브', '완뚝'],
    vlog: ['갓생', '하루 순삭', '브이로그'], shorts: ['3초 컷', '이거 뭐야', '반전'], react: ['충격', '실화냐', '소름'],
    study: ['10분 정리', '총정리', '원리'], cook: ['황금 레시피', '자취 요리', '3천 원'], challenge: ['도전!', '몰카 ㅋㅋ', '24시간'],
    cover: ['음색 주의', '라이브', '커버'], singlive: ['신청곡', '노래방', '음색 주의'], beauty: ['데일리', '코디', '꿀팁'], dance: ['안무 커버', '챌린지', '거울 모드'], horror: ['비명 주의', '새벽 3시', '소리 X'], review: ['솔직 리뷰', '사지 마세요', '정리'],
    science: ['따라 하지 마', '실험', '원리'], fitness: ['-5kg', '30일', '홈트'], charity: ['기부', '함께', '따뜻'],
    travel: ['여행', '맛집', '1박 2일'], project: ['대형 기획', '역대급', '한 달 준비'],
    watchparty: ['같이 응원', '결승전', '역전!'], viewerplay: ['시참', '참여 환영', '내전'], global: ['ENGLISH', 'Hello!', '해외 반응'],
    irl: ['IRL', '거리 방송', '돌발'], radio: ['사연', '심야 라디오', '신청곡'], match: ['멸망전', '팀 대결', '벌칙'],
    asmr: ['ASMR', '꿀잠', '속삭임'], outfit: ['신의상', '최초 공개', '두근두근'], live3d: ['3D LIVE', '첫 무대', '무대 장인']
  };

  // ── 댓글 ──
  var NICKS = ['치킨은반반', '퇴근하고싶다', '구독자1호', '새벽세시', '민초단장', '탕수육부먹파', '고양이집사', 'ㅇㅇ', '알고리즘의노예',
    '출근길요정', '시험기간', '라면은꼬들면', '야근요정', '배고픈하마', '곰돌이푸딩', '도토리묵', '만두러버', '편의점알바생', '고3수험생',
    '대학원생', '말년병장', '주말농장', '고구마맛탕', '말랑콩떡', '감자튀김', '흑당버블티', '와이파이요정', '고등어조림', '오늘만산다',
    '이불밖은위험해', '자취3년차', '댓글요정', '눈팅만10년', '햄버거세트', '귤까먹는중'];
  var COMMENTS = {
    good: ['와 이 채널 왜 이제 알았지', '편집 미쳤다', '구독 박고 갑니다', '텐션 너무 좋아요', '알고리즘이 일 했네', '시간 순삭', '이건 떡상각이다',
      '목소리 왜 이렇게 좋음?', '지하철에서 웃음 참느라 혼났어요', '다음 편 언제 나와요?', '정주행 시작합니다', '퀄리티 무슨 일'],
    mid: ['오늘도 잘 보고 가요', '무난무난', '썸네일 보고 들어왔어요', '브금 정보 좀요', '광고 몇 개냐 ㅋㅋ', '다음엔 합방 해 주세요', '첫 댓글!', '잘 보고 갑니다'],
    bad: ['음... 이건 좀', '어그로 그만 끌어요', '썸네일이랑 내용 다르잖아', '마이크 소리 너무 작아요', '중간에 껐음', '초반 3분 늘어짐', '예전이 더 재밌었는데'],
    viral: ['인급동 보고 왔습니다', '이게 왜 이제 떴지?', '레전드 박제', '알고리즘아 고맙다', '벌써 다섯 번째 보는 중', '이거 밈 된다 ㅋㅋㅋ'],
    chat: ['수다 들으면서 공부함', '목소리가 ASMR', '썰 진짜 잘 푸신다'], game: ['피지컬 무엇?', '훈수 금지 ㅋㅋ', '그 판 클립 따 놨어요'],
    mukbang: ['보다가 배달 시킴', '위장 공유 좀', '먹는 소리 미쳤다'], eatlive: ['같이 먹는 기분', '채팅 읽어 주는 먹방 최고', '배달 시키러 감'], vlog: ['브이로그 감성 좋다', '방 꾸민 거 예뻐요', '저도 저렇게 살고 싶다'],
    shorts: ['무한 반복 중', '쇼츠 장인', '마지막 반전 뭐야'], react: ['리액션 장인', '반응 보려고 봄', '같이 놀람'],
    study: ['학교 선생님보다 설명 잘함', '시험 전날 보는 중', '필기하면서 봤어요'], cook: ['따라 했는데 망함 ㅋㅋ', '간장 몇 숟갈이에요?', '레시피 저장'],
    challenge: ['다치지 마세요 ㅠㅠ', '이걸 진짜 하네', '다음 도전은 뭐예요?'], cover: ['음색 미쳤다', '원곡보다 좋아요', '음원 내 주세요'],
    singlive: ['라이브인데 음원 같음', '신청곡 불러 주셔서 감사해요', '노래 들으면서 잠들었어요'], beauty: ['제품 정보 좀요', '코디 그대로 따라 했어요', '피부 왜 이렇게 좋아요?'],
    dance: ['춤선 미쳤다', '거울 모드 감사해요', '저도 따라 춰 봄'],
    horror: ['비명 때문에 볼륨 줄임', '나였으면 기절', '같이 소리 지름'], review: ['정리 깔끔하다', '광고 아니라서 믿음 감', '덕분에 안 샀어요'],
    science: ['과학 시간보다 재밌음', '집에서 하면 안 되겠죠?', '원리 설명 최고'], fitness: ['운동 자극 받고 갑니다', '보기만 해도 땀남', '같이 했어요!'],
    charity: ['마음 따뜻해지는 방송', '저도 조금 보탰어요', '이런 유튜버가 떠야 함'], travel: ['대리만족하고 갑니다', '여기 어디예요?', '저도 가고 싶다'],
    project: ['이건 방송국 퀄인데?', '제작비 얼마 들었어요?', '레전드 기획'],
    watchparty: ['해설보다 리액션이 더 재밌음', '같이 보니까 두 배로 떨림', '예측 맞혔다!!'], viewerplay: ['저 참여했어요!!', '스트리머랑 같은 팀 영광', '다음 판도 끼워 주세요'],
    global: ['Hello from Brazil!', '영어 생각보다 잘하시네요', 'Korean food talk pls'], irl: ['거기 우리 동네!', '길거리 사람들 반응 웃김', '안전 방송하세요'],
    radio: ['사연 읽어 주셔서 울었어요', '목소리가 라디오 DJ 그 자체', '새벽 두 시의 친구'], match: ['팀워크 미쳤다', '벌칙 걸려라 ㅋㅋ', '멸망전 레전드 경기'],
    asmr: ['듣다가 잠들었어요', '목소리 꿀', '자장가 대신 틀어요'], outfit: ['신의상 너무 예뻐요!!', '의상 디자인 누가 했어요?', '기다린 보람 있다'],
    live3d: ['3D 움직임 미쳤다', '첫 무대 축하해요!!', '이게 버튜버지']
  };

  // ── 이벤트 ──
  // fx 키: subsPct, subsMin, subs, money, moneySubs(구독자당 원), moneyMin, mental, energy, exp, points,
  //        boost:[a,b](직전 영상 추가 조회 배수), buff:{mult,uses,label}, flag, unflag, skip(쉬는 날), removeLast, unpaid, gearUp, staff, trend, sponsor(배수)
  //        hire(지원한 매니저 고용), fire(매니저가 떠남), mgrRaise(일당 인상 비율)
  // 매니저 사건: mgr:'offer'는 지금 고를 수 있는 가장 좋은 후보를 {cand}로, mgr:'cur'는 지금 매니저를 {mgr}로 넣는다.
  // check: {stat, dc} → d20 + floor(stat/2) ≥ dc. coin: 확률.
  var EVENTS = [
    // ▲ 떡상 쪽
    { id: 'algo', tone: 'up', title: '알고리즘의 간택', icon: 'cursor', who: '알고리즘',
      when: function (s, c) { return c.content && c.last && !c.last.flop; }, weight: function (s) { return 1 + s.stats.cre / 25; },
      text: '새벽 4시. 알 수 없는 알고리즘이 「{last}」를 추천 피드 맨 위에 꽂아 넣었다. 새로고침할 때마다 조회수가 뛴다.',
      fx: { boost: [3, 9] } },
    { id: 'reverse', tone: 'up', title: '역주행', icon: 'disc',
      when: function (s) { return s.videos >= 6; },
      text: '올린 지도 잊었던 옛날 영상이 갑자기 다시 돈다. 댓글창에 "알고리즘 타고 왔습니다"가 줄을 섰다.',
      fx: { subsPct: 0.08, subsMin: 40 } },
    { id: 'mention', tone: 'mid', title: '대형 스트리머의 언급', icon: 'bell', npc: 'big',
      when: function (s) { return s.subs >= 1000; }, weight: function (s) { return s.trait === 'insider' ? 2 : 1; },
      text: '"요즘 이 채널 재밌더라? 다들 가서 봐 봐." {npcunit} {npcsubs}명 {npc:이} 라이브 도중 이 채널 이름을 불렀다.',
      choices: [
        { label: '감사 댓글 남기기', check: { stat: 'talk', dc: 13 },
          ok: { text: '센스 있는 댓글에 좋아요가 만 개 넘게 달렸다.', fx: { subsPct: 0.12, subsMin: 120, met: 1 } },
          fail: { text: '너무 길게 쓴 댓글이 "아부 오지네"로 박제됐다.', fx: { subsPct: 0.03, mental: -5, met: 1 } } },
        { label: '합방하자고 DM 보내기', check: { stat: 'kind', dc: 15 },
          ok: { text: '"좋아요! 다음 주에 같이 해요." 합방이 성사됐다.', fx: { subsPct: 0.22, subsMin: 300, rel: 1, collab: 1, exp: 30 } },
          fail: { text: '읽씹당했다. 1이 사라졌는데 답이 없다.', fx: { mental: -8, met: 1 } } }] },
    { id: 'meme', tone: 'mid', title: '밈 탄생', icon: 'tablet',
      when: function (s) { return s.videos >= 2; }, weight: function (s) { return 0.6 + s.stats.cre / 20; },
      text: '영상 속 표정 한 컷이 커뮤니티에서 짤로 돌기 시작했다. 벌써 합성본만 수십 개.',
      choices: [
        { label: '밈에 올라타기', check: { stat: 'cre', dc: 15 },
          ok: { text: '직접 만든 패러디가 원본보다 더 떴다.', fx: { subsPct: 0.25, subsMin: 200, exp: 30 } },
          fail: { text: '"억지 밈 그만" 반응이 베스트 댓글이 됐다.', fx: { subsPct: 0.02, mental: -6 } } },
        { label: '조용히 즐기기', ok: { text: '저절로 퍼져서 구독자가 슬금슬금 늘었다.', fx: { subsPct: 0.07, subsMin: 60 } } }] },
    { id: 'hotboard', tone: 'up', title: '커뮤니티 핫게 등극', icon: 'newspaper',
      when: function (s) { return s.videos >= 3; },
      text: '대형 커뮤니티에 「이 유튜버 뭔데 이렇게 웃기냐」 글이 올라왔다. 추천 수가 심상치 않다.',
      fx: { subsPct: 0.1, subsMin: 80 } },
    { id: 'fanletter', tone: 'up', title: '손편지', icon: 'paper',
      when: function (s) { return s.subs >= 300; },
      text: '택배 상자 안에 손편지 한 통. "힘들 때마다 영상 보면서 버텼어요." 몇 번이고 다시 읽었다.',
      fx: { mental: 20 } },
    { id: 'gift', tone: 'up', title: '깜짝 선물', icon: 'box',
      when: function (s) { return s.subs >= 2000; },
      text: '팬이 보낸 상자에 간식이랑 영양제가 한가득. 쪽지에는 "밥 잘 챙겨 드세요".',
      fx: { mental: 10, energy: 20 } },
    { id: 'sponsor', tone: 'mid', title: '협찬 제의', icon: 'briefcase', who: '광고대행사 김 대리',
      when: function (s) { return s.subs >= 2000; }, weight: function (s) { return s.trait === 'insider' ? 1.8 : 1; },
      text: '"저희 신제품 한 번 소개해 주실 수 있을까요?" 제시 금액은 {fee}.',
      choices: [
        { label: '유료광고 표기하고 진행', ok: { text: '깔끔하게 표기하고 찍었다. 광고인데 재밌다는 댓글이 달렸다.', fx: { sponsor: 1, subsPct: -0.005 } } },
        { label: '단가 협상하기', check: { stat: 'int', dc: 14 },
          ok: { text: '조회수 데이터를 보여 주자 단가가 올랐다.', fx: { sponsor: 1.5, subsPct: -0.005 } },
          fail: { text: '"그럼 없던 일로 하시죠." 너무 세게 나갔다.', fx: { mental: -4 } } },
        { label: '정중히 거절', ok: { text: '채널 색깔과 안 맞는 광고는 받지 않기로 했다.', fx: { mental: 3 } } }] },
    { id: 'shady', tone: 'mid', title: '수상한 협찬', icon: 'cash', who: '광고대행사 박 실장',
      when: function (s) { return s.subs >= 5000 && !s.flags.shady; },
      text: '"광고 표기 없이 자연스럽게만 써 주시면 두 배 드릴게요." 계약서에 「유료광고 표기 금지」 조항이 있다.',
      choices: [
        { label: '표기 없이 진행 (두 배)', ok: { text: '돈은 두둑하게 들어왔다. 찜찜함도 같이.', fx: { sponsor: 2, flag: 'shady' } } },
        { label: '표기 조건으로 다시 제안', check: { stat: 'int', dc: 13 },
          ok: { text: '"표기하고 1.3배로 하죠." 법 얘기를 꺼내자 상대가 물러섰다.', fx: { sponsor: 1.3 } },
          fail: { text: '대행사가 연락을 끊었다.', fx: {} } },
        { label: '거절', ok: { text: '이런 건 결국 들킨다. 그냥 안 하는 게 답.', fx: { mental: 5 } } }] },
    { id: 'tv', tone: 'mid', title: '방송국 섭외', icon: 'cam-cinema', who: '예능국 PD',
      when: function (s) { return s.subs >= 50000; },
      text: '"다음 주 녹화에 게스트로 나와 주실 수 있을까요?" 공중파 예능에서 연락이 왔다.',
      choices: [
        { label: '출연한다', check: { stat: 'talk', dc: 17 },
          ok: { text: '방송 다음 날, 검색어에 이름이 올랐다.', fx: { subsPct: 0.3, moneySubs: 2, exp: 50 } },
          fail: { text: '긴장해서 대본만 읽다 왔다. 편집으로 살려 주긴 했는데...', fx: { subsPct: 0.04, mental: -10 } } },
        { label: '아직은 유튜브에 집중', ok: { text: '지금은 내 채널이 먼저다.', fx: { mental: 3 } } }] },
    { id: 'trending', tone: 'up', title: '인기 급상승 1위', icon: 'bell',
      when: function (s, c) { return c.content && c.last && c.last.viral; },
      text: '「{last}」가 인기 급상승 동영상 1위에 올랐다. 휴대폰 알림이 멈추지 않는다.',
      fx: { subsPct: 0.15, subsMin: 200 } },
    { id: 'donation', tone: 'up', title: '후원 폭탄', icon: 'cash',
      when: function (s, c) { return c.content && c.last && c.last.live; },
      text: '라이브 도중 익명의 시청자가 큰 금액을 후원했다. "항상 응원합니다! 밥 맛있는 거 드세요!"',
      fx: { moneySubs: 1.5, moneyMin: 50000, mental: 8 } },
    { id: 'clip', tone: 'up', title: '클립 확산', icon: 'phone',
      when: function (s, c) { return c.content && c.last && c.last.live; },
      text: '시청자가 딴 라이브 클립이 숏폼에서 퍼지고 있다. "원본 어디서 봐요?"',
      fx: { subsPct: 0.06, subsMin: 50 } },
    { id: 'giveaway', tone: 'mid', title: '구독자 이벤트 요청', icon: 'box',
      when: function (s) { return s.subs >= 3000; },
      text: '팬카페에 "구독자 이벤트 해 주세요!" 글이 하루에 열 개씩 올라온다.',
      choices: [
        { label: '굿즈 나눔 (₩300,000)', cost: 300000, ok: { text: '손글씨 카드까지 넣어서 보냈다. 인증 글이 줄줄이 올라왔다.', fx: { money: -300000, subsPct: 0.08, mental: 5 } } },
        { label: '다음에 할게요', ok: { text: '"다음은 언제..." 아쉬운 댓글이 달렸다.', fx: { subsPct: -0.01 } } }] },
    // 외모·노래
    { id: 'songreq', tone: 'mid', title: '신청곡 폭주', icon: 'mixer',
      when: function (s, c) { return c.content && c.last && c.last.live; }, weight: function (s) { return 0.5 + s.stats.sing / 20; },
      text: '채팅창이 "노래 한 곡만!"으로 도배됐다. 신청곡이 줄줄이 올라온다.',
      choices: [
        { label: '한 곡 뽑는다', check: { stat: 'sing', dc: 13 },
          ok: { text: '마지막 고음까지 깔끔했다. 노래 클립이 따로 돌기 시작했다.', fx: { subsPct: 0.05, subsMin: 40, exp: 20 } },
          fail: { text: '음이탈이 클립으로 박제됐다. 그래도 웃기다는 반응.', fx: { subsPct: 0.015, mental: -5 } } },
        { label: '"노래는 다음에!" 넘긴다', ok: { text: '채팅창이 "ㅠㅠ"로 가득 찼다.', fx: { mental: -1 } } }] },
    { id: 'thumbface', tone: 'mid', title: '썸네일 고민', icon: 'cam-mirrorless',
      when: function (s) { return s.videos >= 4 && !s.vt; }, weight: function (s) { return 0.4 + s.stats.look / 25; },
      text: '편집하던 친구가 말했다. "썸네일에 네 얼굴을 크게 넣어 봐. 클릭률 달라질걸?"',
      choices: [
        { label: '얼굴을 크게 넣는다', check: { stat: 'look', dc: 14 },
          ok: { text: '클릭률이 눈에 띄게 올랐다. "썸네일 보고 들어왔어요" 댓글이 늘었다.', fx: { buff: { mult: 1.3, uses: 3, label: '얼굴 썸네일' } } },
          fail: { text: '"썸네일 보고 깜짝 놀람" 댓글이 달렸다. 조용히 원래대로 돌렸다.', fx: { mental: -5 } } },
        { label: '글씨로 승부한다', ok: { text: '깔끔한 글씨 썸네일도 나쁘지 않다.', fx: { exp: 8 } } }] },
    { id: 'ost', tone: 'mid', title: 'OST 제안', icon: 'headphones', who: '웹드라마 음악감독',
      when: function (s) { return s.subs >= 10000 && s.stats.sing >= 14; },
      text: '"웹드라마 OST 한 곡 불러 주실 수 있을까요? 크레딧에 채널 이름도 올라갑니다."',
      choices: [
        { label: '녹음실로 간다', check: { stat: 'sing', dc: 16 },
          ok: { text: '음원 사이트 OST 차트에 이름이 올랐다.', fx: { subsPct: 0.1, subsMin: 300, moneySubs: 1, moneyMin: 300000, exp: 40 } },
          fail: { text: '녹음이 밤새 끝나지 않았다. 결국 코러스로만 실렸다.', fx: { money: 200000, mental: -6 } } },
        { label: '아직은 자신 없다', ok: { text: '다음 기회를 기약했다.', fx: { mental: 2 } } }] },
    { id: 'shoot', tone: 'mid', title: '화보 촬영 섭외', icon: 'cam-dark', who: '패션 매거진 에디터',
      when: function (s) { return s.subs >= 20000 && s.stats.look >= 14 && !s.vt; },
      text: '"다음 달 호에 크리에이터 특집이 있어요. 화보 촬영 와 주실래요?"',
      choices: [
        { label: '촬영장에 간다', check: { stat: 'look', dc: 16 },
          ok: { text: '화보 컷이 SNS에서 돌았다. "유튜버 맞아? 모델인 줄."', fx: { subsPct: 0.08, subsMin: 300, moneySubs: 1.5, moneyMin: 400000, exp: 30 } },
          fail: { text: '표정이 굳어서 몇 시간이나 다시 찍었다. 그래도 한 컷은 건졌다.', fx: { subsPct: 0.02, mental: -6 } } },
        { label: '정중히 거절', ok: { text: '콘텐츠에 집중하기로 했다.', fx: { mental: 2 } } }] },
    // 실제 MCN 이름을 쓰지만 조건은 게임 속 설정. corp:'offer'면 지금 조건이 맞는 MCN 하나를 {corp}로 넣는다.
    { id: 'mcn', tone: 'mid', title: 'MCN 영입 제안', icon: 'idcard', corp: 'offer', who: '{corp} · {corpwhere}',
      when: function (s) { return s.subs >= 30000 && !s.corp && !s.flags.mcn; },
      text: '{corp}에서 영입 제안 메일이 왔다. 게임 속 계약 조건은 {corpgood}, 대신 광고 수익의 {corpcut}는 회사 몫.',
      choices: [
        { label: '{corp:과} 계약한다', ok: { text: '계약서에 사인했다. 이제 {corp} 소속 크리에이터다.', fx: { corp: 1 } } },
        { label: '독립 크리에이터로 남는다', ok: { text: '천천히 가도 내 방식대로.', fx: { mental: 5 } } }] },
    // ◆ 합방과 인맥 (npc: 상대를 고르는 방식. text/choices가 함수면 상대에 맞춰 만든다)
    { id: 'collab', tone: 'mid', title: '합방 제안', icon: 'gamepad', npc: 'peer',
      when: function (s) { return s.subs >= 200 && s.videos >= 3; }, weight: function (s) { return s.trait === 'insider' ? 2.6 : 1.4; },
      text: function (n, s) { return (s.rel[n.id] || 0) >= 1 ? n.again : n.offer; },
      choices: function (n) { return [
        { label: n.go, check: { stat: n.stat, dc: 14 },
          ok: { text: n.ok, fx: { npcSubs: 0.1, subsMin: 60, rel: 1, collab: 1, exp: 30 } },
          fail: { text: n.fail, fx: { npcSubs: 0.02, mental: -6, collab: 1, money: n.failMoney || 0 } } },
        { label: '가볍게 저챗만 하자', check: { stat: 'talk', dc: 11 },
          ok: { text: '부담 없이 수다만 떨었는데 반응이 괜찮았다.', fx: { npcSubs: 0.04, subsMin: 25, rel: 1, collab: 1, exp: 15 } },
          fail: { text: '어색한 침묵 3분... 그 부분만 클립으로 박제됐다.', fx: { mental: -6, collab: 1 } } },
        { label: '이번엔 거절', ok: { text: '일정이 안 맞는다고 정중히 답장했다.', fx: { met: 1 } } }]; } },
    { id: 'guest', tone: 'up', title: '깜짝 게스트', icon: 'bell', npc: 'friend',
      when: function (s, c) { return c.content && c.last && c.last.live; }, weight: function () { return 1.5; },
      text: '라이브 도중 채팅창에 낯익은 닉네임이 떴다. {npc:이다}! "나 잠깐 들어가도 돼?"',
      choices: [
        { label: '바로 초대한다', check: { stat: 'talk', dc: 12 },
          ok: { text: '예고 없는 합방에 채팅창이 터졌다. 다시보기가 계속 돈다.', fx: { boost: [1.6, 3], rel: 1, collab: 1 } },
          fail: { text: '연결이 자꾸 끊겼다. 그래도 {npc:이} 끝까지 웃어 줬다.', fx: { rel: 1, mental: 4 } } },
        { label: '"다음에 제대로 하자!"', ok: { text: '{npc:이} 하트를 남기고 나갔다.', fx: { mental: 3 } } }] },
    { id: 'crew', tone: 'mid', title: '크루 결성 제안', icon: 'keys', npc: 'friend',
      when: function (s) { return !s.flags.crew && s.subs >= 2000; }, weight: function () { return 1.6; },
      text: '{npc:이} 단톡방을 하나 팠다. "우리 크루 만들자. 합방도 자주 하고, 영상 끝에 서로 소개도 해 주고. 이름은 떡상즈 어때?"',
      choices: [
        { label: '크루에 들어간다', ok: { text: '크루 「떡상즈」 결성. 이제 서로의 영상 끝에 서로가 나온다.', fx: { crew: 1, rel: 1, mental: 8 } } },
        { label: '혼자가 편하다', ok: { text: '"그래, 아쉽네." 단톡방이 조용해졌다.', fx: { rel: -1 } } }] },
    { id: 'crewfight', tone: 'down', title: '크루 불화', icon: 'paper', npc: 'friend',
      when: function (s) { return s.flags.crew; },
      text: '크루 단톡방 분위기가 싸하다. {npc:이} 다른 멤버와 방송 일정 문제로 크게 다퉜다.',
      choices: [
        { label: '중재한다', check: { stat: 'kind', dc: 15 },
          ok: { text: '양쪽 얘기를 다 들어 주고 화해 자리를 만들었다. 크루가 더 단단해졌다.', fx: { rel: 1, mental: 5, buff: { mult: 1.25, uses: 2, label: '크루 합동 영상' } } },
          fail: { text: '말리다가 나까지 싸움에 휘말렸다. 크루는 결국 해체됐다.', fx: { uncrew: 1, rel: -1, mental: -12 } } },
        { label: '모른 척한다', ok: { text: '단톡방 알림을 꺼 버렸다. 크루 활동이 뜸해졌다.', fx: { rel: -1, mental: -3 } } }] },
    { id: 'beef', tone: 'down', title: '저격 방송', icon: 'mic', npc: 'cold',
      when: function (s) { return s.subs >= 1000; }, weight: function (s) { return Object.keys(s.rel).some(function (k) { return s.rel[k] < 0; }) ? 1.6 : 0.6; },
      text: '{npc:이} 방송 중에 대놓고 {name:을} 저격했다. "요즘 뜬다는 그 채널? 솔직히 거품이지."',
      choices: [
        { label: '맞저격 영상', check: { stat: 'talk', dc: 16 },
          ok: { text: '조목조목 받아친 영상이 화제가 됐다. 구경 온 사람들이 구독을 눌렀다.', fx: { subsPct: 0.06, subsMin: 60, rel: -1 } },
          fail: { text: '감정적으로 받아쳤다가 "둘 다 똑같다" 소리를 들었다.', fx: { subsPct: -0.05, mental: -10, rel: -1 } } },
        { label: '먼저 화해 DM', check: { stat: 'kind', dc: 13 },
          ok: { text: '"...내가 말이 심했어. 미안." 의외로 금방 풀렸다.', fx: { mend: 1, mental: 6 } },
          fail: { text: '읽씹당했다. 1이 사라졌는데 답이 없다.', fx: { mental: -6 } } },
        { label: '무시한다', ok: { text: '신경 안 쓰려 해도 자꾸 생각난다.', fx: { mental: -6 } } }] },
    { id: 'rewind', tone: 'up', title: '합방 영상 역주행', icon: 'disc', npc: 'duo',
      text: '예전에 {npc:과} 함께 찍은 영상이 다시 돌고 있다. 댓글창: "둘이 또 합방 해 주세요!"',
      fx: { subsPct: 0.05, subsMin: 40, rel: 1 } },
    { id: 'jointcharity', tone: 'mid', title: '합동 자선 방송', icon: 'firstaid', npc: 'peer',
      when: function (s) { return s.subs >= 3000; },
      text: '{npc:이} 스트리머 여럿이 함께하는 12시간 자선 방송에 {name:을} 초대했다.',
      choices: [
        { label: '참여한다', check: { stat: 'kind', dc: 13 },
          ok: { text: '밤새 릴레이로 방송했다. 목표 모금액을 넘기자 다 같이 울었다.', fx: { subsPct: 0.06, subsMin: 60, mental: 12, rel: 1, collab: 1 } },
          fail: { text: '새벽 4시에 졸다가 화면에 잡혔다. 그래도 좋은 일은 했다.', fx: { subsPct: 0.01, mental: 4, rel: 1, collab: 1 } } },
        { label: '후원금만 보낸다 (₩200,000)', cost: 200000, ok: { text: '이름 없이 후원금만 보냈다. 나중에 알게 된 {npc:이} 고맙다고 연락해 왔다.', fx: { money: -200000, mental: 6, rel: 1 } } },
        { label: '이번엔 어렵다', ok: { text: '"다음엔 꼭 같이 해요!"', fx: { met: 1 } } }] },
    { id: 'bigcollab', tone: 'mid', title: '대형 스트리머의 초대', icon: 'cam-cinema', npc: 'big',
      when: function (s) { return s.subs >= 20000 && !s.duo[s.vt ? 'aria' : 'gom']; },
      text: '{npcunit} {npcsubs}명 {npc:이} 자기 채널 합방에 {name:을} 불렀다. "요즘 제일 재밌는 신인이라서요!"',
      choices: [
        { label: '출연한다', check: { stat: 'talk', dc: 17 },
          ok: { text: '대선배 앞에서도 할 말 다 했다. "신인 맞아?" 댓글이 베스트에 올랐다.', fx: { subsPct: 0.22, subsMin: 2000, rel: 1, collab: 1, exp: 40 } },
          fail: { text: '긴장해서 고개만 끄덕이다 왔다. 그래도 얼굴은 알렸다.', fx: { subsPct: 0.04, mental: -8, collab: 1 } } },
        { label: '아직은 부담스럽다', ok: { text: '"언제든 연락 줘요." 명함을 받았다.', fx: { met: 1 } } }] },
    { id: 'viewerduo', tone: 'mid', title: '시청자 참여 신청', icon: 'joystick',
      when: function (s) { return s.subs >= 500; },
      text: '오래된 구독자에게서 메일이 왔다. "딱 한 판만 같이 해 주실 수 있나요? 1년째 보고 있어요."',
      choices: [
        { label: '시청자 참여 방송', check: { stat: 'kind', dc: 12 },
          ok: { text: '구독자와 함께한 한 판. "이런 유튜버 처음 봐요" 댓글이 쏟아졌다.', fx: { subsPct: 0.03, subsMin: 30, mental: 12 } },
          fail: { text: '긴장한 구독자가 한마디도 못 했다. 그래도 고맙다는 메일이 왔다.', fx: { mental: 5 } } },
        { label: '정중히 거절', ok: { text: '답장을 쓰는 데만 한 시간이 걸렸다.', fx: { mental: -2 } } }] },
    { id: 'idea', tone: 'up', title: '샤워하다 떠오른 기획', icon: 'pencils',
      weight: function (s) { return 0.5 + s.stats.cre / 25; },
      text: '머리에 샴푸 거품을 단 채로 기막힌 아이디어가 떠올랐다. 젖은 손으로 메모장에 적었다.',
      fx: { buff: { mult: 1.4, uses: 1, label: '번뜩이는 기획' }, exp: 15 } },
    { id: 'senior', tone: 'up', title: '선배 유튜버의 조언', icon: 'cup',
      when: function (s) { return s.day >= 10; },
      text: '10년 차 선배와 밥을 먹었다. "결국 꾸준한 사람이 이겨. 그리고 썸네일은 글자 세 개."',
      fx: { exp: 40 } },
    { id: 'recognized', tone: 'up', title: '길에서 알아봄', icon: 'wallet',
      when: function (s) { return s.subs >= 10000; },
      text: '편의점에서 "혹시... 유튜버 {name} 맞죠?" 처음으로 사인을 해 줬다. 손이 떨렸다.',
      fx: { mental: 15 } },
    { id: 'mom', tone: 'mid', title: '엄마의 전화', icon: 'phone-old', who: '엄마',
      text: '"너 그거 해서 밥은 먹고 사니?"',
      choices: [
        { label: '영상 보여 드리기', check: { stat: 'talk', dc: 12 },
          ok: { text: '"어머, 이게 다 너 보는 사람이야?" 엄마가 구독을 눌렀다. 좋아요도.', fx: { mental: 15, subs: 1 } },
          fail: { text: '"그래... 건강만 해라." 통화가 길게 끝났다.', fx: { mental: -5 } } },
        { label: '"잘 지내요~" 하고 끊기', ok: { text: '반찬 택배가 올 것 같은 예감.', fx: { energy: 10 } } }] },
    { id: 'editor', tone: 'mid', title: '편집자 지원서', icon: 'folder',
      when: function (s) { return s.subs >= 3000 && s.gear.staff === 0; },
      text: '"편집 해 드리고 싶어요." 포트폴리오가 첨부된 메일이 왔다. 컷 편집이 꽤 맛있다.',
      choices: [
        { label: '채용한다 (₩800,000)', cost: 800000, ok: { text: '이제 촬영만 하면 된다. 컨디션 소모가 줄었다.', fx: { money: -800000, staff: 1 } } },
        { label: '아직은 혼자 할게요', ok: { text: '조금만 더 버텨 보자.', fx: {} } }] },
    { id: 'mgrapply', tone: 'mid', title: '매니저 지원서', icon: 'clipboard', mgr: 'offer', who: '{candrole} {cand}',
      when: function (s) { return !s.mgr && s.subs >= 1000 && s.day >= 10; }, weight: function () { return 1.1; },
      text: '"채널 관리, 제가 같이 해 보고 싶어요." {cand:이} 보낸 이력서가 메일로 왔다. 이 채널이 좋아서 계약금은 반만 받겠다고 한다.',
      choices: function (n, s, d) {
        return [
          { label: '계약한다 ({candfee})', cost: d.cand.fee, ok: { text: '{cand:이} 오늘부터 출근한다. "잘 부탁드려요!"', fx: { hire: 1 } } },
          { label: '아직은 혼자 할게요', ok: { text: '정중하게 답장을 보냈다. 상점에서 언제든 다시 부를 수 있다.', fx: {} } }];
      } },
    { id: 'mgrdeal', tone: 'up', title: '매니저가 잡아 온 광고', icon: 'cash', mgr: 'cur', who: '{mgrrole} {mgr}',
      when: function (s) { return s.subs >= 5000 && mgrSkill(s, 'deal'); }, weight: function () { return 1.2; },
      text: '{mgr:이} 계약서를 들고 왔다. "브랜드 쪽에서 먼저 연락 왔어요. 유료광고 표기도 확실히 하기로 했고, 단가도 좋습니다."',
      choices: [
        { label: '진행해요', ok: { text: '깔끔한 광고 하나로 통장이 두둑해졌다.', fx: { sponsor: 1.2 } } },
        { label: '이번엔 쉬어 갈게요', ok: { text: '"알겠습니다. 다음 건도 물어 올게요."', fx: { mental: 2 } } }] },
    { id: 'mgrcare', tone: 'up', title: '매니저의 챙김', icon: 'cup', mgr: 'cur', who: '{mgrrole} {mgr}',
      when: function (s) { return !!s.mgr; }, weight: function () { return 0.8; },
      text: '촬영이 끝나자 {mgr:이} 따뜻한 국밥을 사 왔다. "오늘 진짜 고생 많으셨어요. 내일 일정은 제가 다 짜 놨어요."',
      fx: { mental: 10, energy: 15 } },
    { id: 'mgrpoach', tone: 'mid', title: '매니저 스카우트', icon: 'briefcase', mgr: 'cur', who: '{mgrrole} {mgr}',
      when: function (s) { return s.mgr && s.day - s.mgr.since >= 12; }, weight: function () { return 0.7; },
      text: '큰 기획사가 {mgr}에게 지금의 두 배를 주겠다고 했다. {mgr:이} 머뭇거리며 말을 꺼냈다. "저... 어떻게 할까요?"',
      choices: [
        { label: '일당을 올려 준다 (+50%)', ok: { text: '"의리, 잊지 않을게요." {mgr:이} 남기로 했다.', fx: { mgrRaise: 0.5, mental: 3 } } },
        { label: '진심으로 붙잡는다', check: { stat: 'kind', dc: 14 },
          ok: { text: '"돈보다 이 채널이 좋아서요." {mgr:이} 제안을 거절했다.', fx: { mental: 8 } },
          fail: { text: '"죄송해요. 이번 기회는 놓칠 수가 없어서..." {mgr:이} 떠났다.', fx: { fire: 1, mental: -8 } } },
        { label: '좋은 기회니까 보내 준다', ok: { text: '마지막 날 {mgr:이} 손편지를 두고 갔다.', fx: { fire: 1, mental: -3 } } }] },
    { id: 'trendshift', tone: 'mid', title: '트렌드 급변', icon: 'compass',
      text: '갑자기 「{newtrend}」 콘텐츠가 뜨기 시작했다. 다들 비슷한 영상을 올리는 중.',
      fx: { trend: 1 } },

    // ▼ 떡락 쪽
    { id: 'past', tone: 'down', title: '과거 발언 논란', icon: 'newspaper',
      when: function (s) { return s.subs >= 3000; }, weight: function (s) { return Math.max(0.2, 1.5 - s.stats.kind / 30); },
      text: '3년 전 영상 속 한마디가 앞뒤 잘린 채 돌고 있다. 제목은 「유튜버 {name}의 충격 과거」.',
      choices: [
        { label: '진심으로 사과한다', check: { stat: 'kind', dc: 15 },
          ok: { text: '변명 없는 사과에 "오히려 좋아" 여론이 생겼다.', fx: { subsPct: 0.02, mental: -5 } },
          fail: { text: '사과문이 복붙 같다는 지적. 불이 더 붙었다.', fx: { subsPct: -0.12, mental: -20 } } },
        { label: '해명 영상을 올린다', check: { stat: 'talk', dc: 17 },
          ok: { text: '원본 맥락을 보여 주자 여론이 돌아섰다.', fx: { subsPct: 0.03 } },
          fail: { text: '해명이 변명처럼 들렸다. 싫어요 폭탄.', fx: { subsPct: -0.18, mental: -20 } } },
        { label: '무대응', coin: 0.5,
          ok: { text: '다행히 금방 묻혔다.', fx: { subsPct: -0.02 } },
          fail: { text: '침묵이 인정으로 받아들여졌다.', fx: { subsPct: -0.15, mental: -15 } } }] },
    { id: 'haters', tone: 'down', title: '악플 테러', icon: 'tablet',
      when: function (s) { return s.subs >= 500; }, weight: function (s) { return Math.max(0.3, 1.2 - s.stats.kind / 50); },
      text: '하룻밤 사이에 악플이 400개. 똑같은 문장이 복사 붙여넣기로 달려 있다.',
      choices: function (n, s) {
        var out = [
          { label: '고소한다 (₩500,000)', cost: 500000, check: { stat: 'int', dc: 14 },
            ok: { text: '"선처 없습니다" 공지 하나에 악플이 싹 사라졌다.', fx: { money: -500000, mental: 12 } },
            fail: { text: '절차가 길고 복잡해서 지쳐 버렸다.', fx: { money: -500000, mental: -10 } } },
          { label: '악플 읽기 콘텐츠로 승화', check: { stat: 'talk', dc: 16 },
            ok: { text: '악플 읽으며 받아치는 영상이 오히려 떴다.', fx: { subsPct: 0.06, subsMin: 50, mental: 5 } },
            fail: { text: '웃으면서 읽다가 결국 울었다.', fx: { mental: -20 } } },
          { label: '못 본 척한다', ok: { text: '안 보려고 해도 자꾸 눈에 밟힌다.', fx: { mental: -12 } } }];
        if (mgrSkill(s, 'cmt')) out.unshift({ label: '매니저에게 맡긴다', ok: { text: '{mgr:이} 밤새 신고하고 차단했다. 아침에 보니 댓글창이 조용하다. "보지 마세요. 제가 다 봤어요."', fx: { mental: 4 } } });
        return out;
      } },
    { id: 'copyright', tone: 'down', title: '저작권 경고', icon: 'disc',
      when: function (s, c) { return c.content && c.last && (c.last.cid === 'react' || c.last.cid === 'cover'); },
      weight: function (s) { return Math.max(0.4, 2.2 - s.stats.int / 15); },
      text: '「{last}」에 저작권 경고가 날아왔다. 영상이 내려갈 수도 있다.',
      choices: [
        { label: '이의 제기한다', check: { stat: 'int', dc: 15 },
          ok: { text: '공정 이용으로 인정받았다. 휴.', fx: { mental: 3 } },
          fail: { text: '경고가 확정됐다. 영상이 내려갔다.', fx: { removeLast: 1, subsPct: -0.04, mental: -10 } } },
        { label: '그냥 비공개로 돌린다', ok: { text: '아깝지만 깔끔하게 내렸다.', fx: { removeLast: 1, subsPct: -0.01 } } }] },
    { id: 'yellow', tone: 'down', title: '노란 딱지', icon: 'idcard',
      when: function (s, c) { return s.monetized && c.content && c.last && c.last.money > 0; },
      text: '「{last}」에 노란 딱지가 붙었다. 이번 영상 광고 수익은 없던 걸로.',
      fx: { unpaid: 1, mental: -5 } },
    { id: 'accident', tone: 'down', title: '방송 사고', icon: 'mic',
      when: function (s, c) { return c.content && c.last && c.last.live; },
      text: '라이브 도중 개인 메신저 알림이 화면에 그대로 떴다. 채팅창이 폭주한다.',
      choices: [
        { label: '재치 있게 넘긴다', check: { stat: 'agi', dc: 15 },
          ok: { text: '"방금 그거 광고 아닙니다" 한마디에 채팅창이 뒤집어졌다. 레전드 클립 탄생.', fx: { subsPct: 0.1, subsMin: 80, exp: 20 } },
          fail: { text: '말을 더듬다가 방송을 꺼 버렸다.', fx: { subsPct: -0.05, mental: -12 } } },
        { label: '바로 방송을 끈다', ok: { text: '조용히 사과 공지를 올렸다.', fx: { subsPct: -0.01, mental: -5 } } }] },
    { id: 'hack', tone: 'down', title: '해킹 시도', icon: 'keys',
      when: function (s) { return s.subs >= 1000; }, weight: function (s) { return Math.max(0.3, 1.4 - s.stats.int / 30); },
      text: '「새로운 기기에서 로그인했습니다」 알림. 나는 로그인한 적이 없는데?',
      choices: [
        { label: '바로 보안 조치', check: { stat: 'int', dc: 12 },
          ok: { text: '비밀번호 바꾸고 2단계 인증까지 마쳤다.', fx: { exp: 10 } },
          fail: { text: '하루 동안 채널이 코인 광고로 도배됐다.', fx: { subsPct: -0.08, skip: 1, mental: -15 } } }] },
    { id: 'shadowban', tone: 'down', title: '알고리즘의 외면', icon: 'cursor',
      when: function (s) { return s.videos >= 4; },
      text: '아무 이유 없이 노출이 뚝 끊겼다. 다음 영상 몇 개는 조회수가 반토막 날 것 같다.',
      fx: { buff: { mult: 0.55, uses: 3, label: '알고리즘 외면' }, mental: -6 } },
    { id: 'wrecker', tone: 'down', title: '사이버 렉카', icon: 'steering',
      when: function (s) { return s.subs >= 20000; }, weight: function (s) { return Math.max(0.3, 1.3 - s.stats.kind / 40); },
      text: '렉카 채널이 {name}에 대한 자극적인 영상을 올렸다. 하루 만에 조회수 80만.',
      choices: [
        { label: '법적 대응 (₩1,000,000)', cost: 1000000, check: { stat: 'int', dc: 16 },
          ok: { text: '정정 영상과 사과문을 받아 냈다.', fx: { money: -1000000, subsPct: 0.05 } },
          fail: { text: '소송은 길어지고 여론은 식지 않았다.', fx: { money: -1000000, subsPct: -0.1, mental: -15 } } },
        { label: '해명 라이브', check: { stat: 'talk', dc: 18 },
          ok: { text: '조목조목 짚은 해명 라이브가 오히려 떡상했다.', fx: { subsPct: 0.08 } },
          fail: { text: '해명 라이브가 또 다른 클립 소재가 됐다.', fx: { subsPct: -0.15, mental: -20 } } },
        { label: '팬들을 믿는다', check: { stat: 'kind', dc: 16 },
          ok: { text: '팬들이 먼저 나서서 팩트 체크를 해 줬다.', fx: { subsPct: 0.02, mental: 5 } },
          fail: { text: '팬들끼리 싸움이 났다.', fx: { subsPct: -0.12, mental: -10 } } }] },
    { id: 'broken', tone: 'down', title: '장비 고장', icon: 'wrench',
      text: '작업하던 컴퓨터가 퍽 소리를 내며 꺼졌다. 타는 냄새가 난다.',
      choices: [
        { label: '바로 수리 (₩200,000)', cost: 200000, ok: { text: '수리비가 아프지만 일정은 지켰다.', fx: { money: -200000 } } },
        { label: '그냥 버틴다', ok: { text: '렉 걸리는 컴퓨터로 버티는 중.', fx: { buff: { mult: 0.8, uses: 3, label: '고장 난 장비' } } } }] },
    { id: 'cold', tone: 'down', title: '감기 몸살', icon: 'thermometer',
      text: '목이 칼칼하더니 열이 오른다.',
      choices: [
        { label: '버텨 본다', check: { stat: 'hp', dc: 12 },
          ok: { text: '생강차 한 잔에 털고 일어났다.', fx: { energy: -10 } },
          fail: { text: '하루를 꼬박 앓아누웠다.', fx: { skip: 1, energy: -20, mental: -8 } } }] },
    { id: 'rival', tone: 'mid', title: '경쟁 채널 등장', icon: 'gamepad',
      when: function (s, c) { return c.content && c.sameCat >= 3; },
      text: '똑같은 컨셉의 신생 채널이 무섭게 크고 있다. 썸네일까지 비슷하다.',
      choices: [
        { label: '차별화 기획을 짠다', check: { stat: 'cre', dc: 16 },
          ok: { text: '새 코너가 대박. 원조의 품격을 보여 줬다.', fx: { buff: { mult: 1.35, uses: 3, label: '원조의 품격' }, exp: 20 } },
          fail: { text: '아이디어가 안 떠오른다. 머리만 아프다.', fx: { mental: -8 } } },
        { label: '신경 쓰지 않는다', ok: { text: '시청자가 조금 나뉘었다.', fx: { buff: { mult: 0.85, uses: 2, label: '시청자 분산' } } } }] },
    { id: 'clickbait', tone: 'down', title: '어그로 논란', icon: 'cursor',
      when: function (s, c) { return c.content && c.last && (c.last.cid === 'shorts' || c.last.cid === 'challenge') && c.last.stars <= 2; },
      text: '"썸네일이랑 내용이 다르잖아요." 이 댓글이 좋아요 2천 개로 맨 위에 박혔다.',
      fx: { subsPct: -0.04, mental: -8 } },
    { id: 'collabfire', tone: 'down', title: '합방 상대 논란', icon: 'newspaper', npc: 'last',
      text: '지난번 합방했던 {npc:이} 논란에 휘말렸다. {name}의 이름도 같이 오르내린다.',
      choices: [
        { label: '선을 긋는다', ok: { text: '"개인적인 친분은 없습니다." 조용히 지나갔다. {npc:과}는 서먹해졌다.', fx: { subsPct: -0.02, mental: -5, rel: -2, uncollab: 1 } } },
        { label: '의리를 지킨다', check: { stat: 'kind', dc: 17 },
          ok: { text: '"의리 있다"는 반응이 더 많았다. {npc:이} 고맙다고 연락해 왔다.', fx: { subsPct: 0.06, rel: 1, uncollab: 1 } },
          fail: { text: '결국 같이 욕을 먹었다. 그래도 {npc:과}는 더 가까워졌다.', fx: { subsPct: -0.12, mental: -12, rel: 1, uncollab: 1 } } }] },
    // ◆ 생방송 플랫폼 (방금 켠 라이브가 그 플랫폼일 때)
    { id: 'p_main', tone: 'up', title: '추천 칸에 걸렸다', icon: 'gamepad', who: '치지직',
      when: function (s, c) { return s.plat === 'chzzk' && c.content && c.last && c.last.live; }, weight: function () { return 1.3; },
      text: '방금 켠 방송이 치지직 추천 칸에 걸렸다. 처음 보는 닉네임들이 줄줄이 들어온다.',
      choices: [
        { label: '처음 온 분들께 한 명씩 인사한다', check: { stat: 'kind', dc: 12 },
          ok: { text: '"인사해 주는 스트리머 처음 봐요." 팔로우 알림이 쉬지 않고 울렸다.', fx: { subsPct: 0.05, subsMin: 50, mental: 4 } },
          fail: { text: '인사하다가 정작 방송 흐름을 놓쳤다. 그래도 몇 명은 남았다.', fx: { subsMin: 15 } } },
        { label: '평소처럼 실력으로 보여 준다', check: { stat: 'agi', dc: 13 },
          ok: { text: '하필 오늘 손이 제대로 풀렸다. 하이라이트 클립이 따로 돌았다.', fx: { boost: [1.6, 2], subsMin: 30 } },
          fail: { text: '긴장해서 연달아 졌다. 추천 칸 손님들이 조용히 나갔다.', fx: { mental: -4 } } }] },
    { id: 'p_clip', tone: 'up', title: '해외 클립 역주행', icon: 'passport', who: '트위치',
      when: function (s, c) { return s.plat === 'twitch' && c.content && c.last && c.last.live; }, weight: function () { return 1.2; },
      text: '방송 클립에 누가 영어 자막을 달아 해외 커뮤니티에 올렸다. 조회수가 수십만을 넘었다.',
      choices: [
        { label: '영어로 감사 인사 영상을 올린다', check: { stat: 'int', dc: 13 },
          ok: { text: '"Our Korean friend speaks English!!" 해외 팬들이 몰려왔다.', fx: { subsPct: 0.08, subsMin: 80, exp: 20 } },
          fail: { text: '번역기 돌린 문장이 이상했다. 그것마저 밈이 됐다.', fx: { subsPct: 0.03, subsMin: 30 } } },
        { label: '조용히 즐긴다', ok: { text: '알아서 퍼지는 걸 지켜봤다.', fx: { subsPct: 0.03, subsMin: 30 } } }] },
    { id: 'p_raid', tone: 'up', title: '레이드가 들어왔다', icon: 'bell', who: '트위치',
      when: function (s, c) { return s.plat === 'twitch' && s.subs >= 500 && c.content && c.last && c.last.live; },
      text: '방송을 마친 해외 스트리머가 시청자 수천 명을 그대로 내 방송으로 보냈다. 채팅창이 영어로 뒤덮였다.',
      choices: [
        { label: '영어로 환영한다', check: { stat: 'int', dc: 12 },
          ok: { text: '"Welcome raiders!" 한마디에 채팅이 폭발했다.', fx: { subsPct: 0.06, subsMin: 60, boost: [1.4, 2] } },
          fail: { text: '"웰... 웰컴?" 그래도 다들 웃어 줬다.', fx: { subsMin: 20 } } },
        { label: '한국어로 텐션을 밀어붙인다', check: { stat: 'talk', dc: 15 },
          ok: { text: '말은 안 통해도 텐션은 통했다.', fx: { subsPct: 0.04, subsMin: 40 } },
          fail: { text: '번역을 기다리던 시청자들이 하나둘 나갔다.', fx: { mental: -4 } } }] },
    { id: 'p_quiet', tone: 'down', title: '텅 빈 채팅창', icon: 'tablet', who: '트위치',
      when: function (s, c) { return s.plat === 'twitch' && c.content && c.last && c.last.live && !c.last.viral; },
      text: '해외 시청자들 시간대와 안 맞아서 채팅창이 한 시간째 조용하다. 혼잣말만 늘었다.',
      choices: [
        { label: '그래도 끝까지 한다', check: { stat: 'kind', dc: 12 },
          ok: { text: '끝까지 남은 열 명이 진짜 팬이 됐다.', fx: { subsMin: 10, mental: 2 } },
          fail: { text: '방송을 끄고 한숨을 쉬었다.', fx: { mental: -6 } } },
        { label: '방송 시간을 해외에 맞춘다', ok: { text: '새벽 방송으로 바꾸기로 했다. 피곤하지만 사람은 늘 것이다.', fx: { energy: -10, buff: { mult: 1.25, uses: 2, label: '해외 시간대' } } } }] },
    { id: 'p_balloon', tone: 'up', title: '별풍선 폭탄', icon: 'coin', who: '숲',
      when: function (s, c) { return s.plat === 'soop' && s.subs >= 300 && c.content && c.last && c.last.live; }, weight: function () { return 1.3; },
      text: '애청자 한 명이 별풍선을 한꺼번에 터뜨렸다. 화면이 풍선으로 뒤덮였다.',
      choices: [
        { label: '감사 리액션을 크게 한다', check: { stat: 'talk', dc: 11 },
          ok: { text: '"리액션 맛집" 소문이 났다. 다른 애청자들도 지갑을 열었다.', fx: { moneySubs: 25, moneyMin: 500000, subsMin: 30, mental: 6 } },
          fail: { text: '너무 놀라서 굳어 버렸다. 그래도 별풍선은 그대로다.', fx: { moneySubs: 15, moneyMin: 300000 } } },
        { label: '"너무 많아요" 절반은 돌려주겠다고 한다', check: { stat: 'kind', dc: 13 },
          ok: { text: '"이런 스트리머 처음 봐" 미담이 퍼졌다.', fx: { moneySubs: 8, moneyMin: 150000, subsPct: 0.04, subsMin: 40 } },
          fail: { text: '애청자가 서운해했다. 분위기가 어색해졌다.', fx: { moneySubs: 15, moneyMin: 300000, mental: -4 } } }] },
    { id: 'p_report', tone: 'down', title: '신고 폭탄', icon: 'newspaper', who: '숲',
      when: function (s, c) { return s.plat === 'soop' && s.subs >= 1000 && c.content && c.last && c.last.live; },
      text: '방송 중 한 장면이 앞뒤 잘려서 퍼졌고, 신고가 몰려 방송이 잠시 멈췄다.',
      choices: [
        { label: '앞뒤 맥락을 차분히 설명한다', check: { stat: 'int', dc: 13 },
          ok: { text: '전체 영상을 본 사람들이 오해를 풀어 줬다.', fx: { subsPct: 0.02, mental: -2 } },
          fail: { text: '설명이 길어질수록 말꼬리가 잡혔다.', fx: { subsPct: -0.04, mental: -8 } } },
        { label: '애청자들에게 먼저 사과한다', check: { stat: 'kind', dc: 12 },
          ok: { text: '애청자들이 먼저 감싸 줬다.', fx: { mental: 3 } },
          fail: { text: '사과문이 또 캡처돼서 돌았다.', fx: { subsPct: -0.03, mental: -6 } } }] },
    { id: 'p_partner', tone: 'up', title: '파트너 제안', icon: 'idcard', who: '{myplat} 운영팀',
      when: function (s) { return s.plat !== 'yt' && s.subs >= 5000 && !(s.ptn && s.ptn[s.plat]) && s.platLive && (s.platLive[s.plat] || 0) >= 8; }, weight: function () { return 2; },
      text: '{myplat}에서 연락이 왔다. 꾸준히 방송해 줘서 고맙다며 {ptn} 자격을 주겠다고 한다. {ptnperk}',
      choices: [
        { label: '감사 방송을 켠다', check: { stat: 'talk', dc: 12 },
          ok: { text: '{ptn} 배지가 붙은 첫 방송. 축하 채팅이 끝도 없이 올라왔다.', fx: { partner: 1, subsPct: 0.03, mental: 6 } },
          fail: { text: '감격해서 말을 잇지 못했다. 그래도 배지는 붙었다.', fx: { partner: 1, mental: 3 } } },
        { label: '조용히 배지만 단다', ok: { text: '{ptn} 배지가 붙었다.', fx: { partner: 1 } } }] },
    { id: 'p_offer', tone: 'mid', title: '이적 제안', icon: 'briefcase', plat: 'offer', who: '{plat} 제휴팀',
      when: function (s) { return s.subs >= 3000 && s.day >= 8 && !s.flags.platoffer; },
      text: '{plat}에서 연락이 왔다. 생방송을 {plat:으로} 옮겨 오면 계약금 ₩1,000,000을 주겠다고 한다. {platabout}',
      choices: [
        { label: '{plat:으로} 옮긴다', ok: { text: '이제 생방송은 {plat}에서 켠다. 처음 몇 번은 시청자가 덜 올 것이다.', fx: { plat: 1, money: 1000000, flag: 'platoffer' } } },
        { label: '{myplat}에 남는다', ok: { text: '"지금 플랫폼이 편해요." 정중히 거절했다.', fx: { flag: 'platoffer', mental: 2 } } }] },
    // ◆ 버튜버
    { id: 'vt_3d', tone: 'up', title: '3D 데뷔 쇼케이스', icon: 'discs', who: '{mycorp}',
      when: function (s) { return s.vt && s.corp && CORP_AV[s.corp.id] && s.vt.tier < 3 && s.subs >= 50000; }, weight: function () { return 3; },
      text: '{mycorp}에서 3D 아바타를 만들어 준다는 연락이 왔다. 쇼케이스 날짜가 잡혔다.',
      choices: [
        { label: '무대에서 노래한다', check: { stat: 'sing', dc: 15 },
          ok: { text: '첫 3D 무대. 아바타가 무대 위로 걸어 나오자 채팅창이 멈췄다.', fx: { vtTier: 3, subsPct: 0.15, subsMin: 1000, exp: 50 } },
          fail: { text: '음이 몇 번 흔들렸지만, 다들 3D로 움직이는 모습에 감동했다.', fx: { vtTier: 3, subsPct: 0.06, subsMin: 300 } } },
        { label: '토크와 게임으로 꾸민다', check: { stat: 'talk', dc: 13 },
          ok: { text: '3D로 할 수 있는 장난을 다 해 봤다. 클립이 쏟아졌다.', fx: { vtTier: 3, subsPct: 0.1, subsMin: 600 } },
          fail: { text: '진행이 늘어졌다. 그래도 3D 아바타는 남았다.', fx: { vtTier: 3, subsPct: 0.03 } } }] },
    { id: 'vt_past', tone: 'down', title: '예전 영상 발굴', icon: 'newspaper', who: '커뮤니티',
      when: function (s) { return s.vt && s.subs >= 3000 && s.videos >= 10; },
      text: '커뮤니티에 "이 버튜버 예전 채널 찾았다"는 글이 올라왔다. 버튜버가 되기 전 영상이 돌고 있다.',
      choices: [
        { label: '"예전 영상도 저 맞아요" 웃으며 인정한다', check: { stat: 'kind', dc: 13 },
          ok: { text: '"솔직해서 더 좋다"는 반응이 많았다.', fx: { subsPct: 0.03, mental: 4 } },
          fail: { text: '"캐릭터 붕괴"라며 몇몇이 떠났다.', fx: { subsPct: -0.04, mental: -8 } } },
        { label: '개인 신상 이야기는 삼가 달라고 부탁한다', check: { stat: 'talk', dc: 12 },
          ok: { text: '팬들이 먼저 나서서 글을 내려 달라고 신고해 줬다.', fx: { mental: 2 } },
          fail: { text: '부탁이 오히려 불을 붙였다.', fx: { subsPct: -0.03, mental: -6 } } },
        { label: '모른 척한다', ok: { text: '며칠 시끄럽다가 잠잠해졌다.', fx: { mental: -5 } } }] },
    { id: 'vt_glitch', tone: 'mid', title: '아바타 방송 사고', icon: 'cursor', who: '라이브 중',
      when: function (s, c) { return s.vt && c.content && c.last && c.last.live; },
      text: '방송 도중 얼굴 인식이 풀리면서 아바타 목이 한 바퀴 돌아갔다. 채팅창: "ㅋㅋㅋㅋㅋㅋ"',
      choices: [
        { label: '웃음으로 승화한다', check: { stat: 'talk', dc: 11 },
          ok: { text: '"버튜버 방송 사고 레전드" 클립이 퍼졌다.', fx: { boost: [1.5, 2], subsMin: 30 } },
          fail: { text: '수습하려다 더 꼬였다. 방송을 일찍 껐다.', fx: { mental: -5 } } },
        { label: '모델을 다시 손본다 (₩100,000)', cost: 100000, ok: { text: '리깅을 손봤다. 이제 목은 안 돌아간다.', fx: { money: -100000, mental: 2 } } }] },
    { id: 'vt_goods', tone: 'up', title: '굿즈 제작 제안', icon: 'box', who: '굿즈 제작사',
      when: function (s) { return s.vt && s.subs >= 10000; },
      text: '아바타로 아크릴 스탠드와 키링을 만들어 팔자는 연락이 왔다.',
      choices: [
        { label: '같이 디자인한다', check: { stat: 'cre', dc: 13 },
          ok: { text: '선주문이 하루 만에 마감됐다.', fx: { moneySubs: 15, moneyMin: 1200000, subsPct: 0.02 } },
          fail: { text: '디자인이 늦어져 배송이 밀렸다. 그래도 팔리긴 했다.', fx: { money: 400000, mental: -4 } } },
        { label: '아직은 이르다', ok: { text: '팬이 더 모이면 하기로 했다.', fx: { mental: 2 } } }] },
    // ◆ 게임 종목·티어 ({game} 주 종목 줄임말 · {gamefull} 정식 이름 · {tier} 지금 티어 · {next} 다음 티어)
    { id: 'g_season', tone: 'mid', title: '새 시즌 개막', icon: 'gamepad', who: '{gamefull}',
      when: function (s) { return gTier(s) >= 0 && s.day >= 15 && gPlayed(s) >= 4; }, weight: function () { return 0.8; },
      text: '{gamefull} 새 시즌이 열렸다. 시즌 첫 판들이 이번 시즌 출발점을 정한다. 채팅창: "이번 시즌 목표 티어는?"',
      choices: function (n, s) { return [
        { label: '시즌 첫 판을 방송으로 켠다', check: { stat: gStats(s)[0], dc: 13 },
          ok: { text: '첫 다섯 판 중 네 판을 이겼다. "출발 좋다!" 채팅창이 축제다.', fx: { lp: 40, subsPct: 0.015, subsMin: 30, mental: 4 } },
          fail: { text: '시즌 첫날부터 연패했다. 이번 시즌도 험난하다.', fx: { lp: -25, mental: -5 } } },
        { label: '조용히 손만 푼다', ok: { text: '방송은 쉬고 연습만 했다. 감은 확실히 올라왔다.', fx: { lp: 12, energy: -8 } } }]; } },
    { id: 'g_patch', tone: 'mid', title: '대규모 패치', icon: 'wrench', who: '{gamefull}',
      when: function (s) { return gTier(s) >= 0 && gPlayed(s) >= 3; },
      text: '{game} 대규모 패치가 떴다. 메타가 통째로 바뀌어서 다들 우왕좌왕이다.',
      choices: function (n, s) { return [
        { label: '패치 노트 정리 방송을 한다', check: { stat: 'int', dc: 13 },
          ok: { text: '"이 사람 설명 듣고 이해했다" 패치 정리 다시보기가 검색 상위에 걸렸다.', fx: { buff: { mult: 1.3, uses: 2, label: '패치 분석' }, subsMin: 20, lp: 10 } },
          fail: { text: '분석이 다 틀렸다. 다음 날 바로 핫픽스가 나왔다.', fx: { mental: -4 } } },
        { label: '새 메타를 남들보다 먼저 탄다', check: { stat: gStats(s)[0], dc: 14 },
          ok: { text: '하루 먼저 새 메타를 탔다. 연승이다.', fx: { lp: 30, mental: 4 } },
          fail: { text: '아직 손에 안 익었다. 연패.', fx: { lp: -15, mental: -4 } } }]; } },
    { id: 'g_tilt', tone: 'down', title: '연패의 늪', icon: 'joystick', who: '{game} 랭크',
      when: function (s, c) { return gTier(s) >= 0 && c.content && c.last && !!LP_CIDS[c.last.cid]; },
      text: '오늘따라 팀운이 없다. 다섯 판 내리 졌다. 채팅창에 "오늘은 그만 ㄱㄱ"가 올라온다.',
      choices: [
        { label: '"한 판만 더" 이를 악문다', check: { stat: 'hp', dc: 13 },
          ok: { text: '여섯 번째 판에서 캐리했다. 연패를 끊는 장면이 클립으로 돌았다.', fx: { lp: 10, boost: [1.2, 1.6] } },
          fail: { text: '결국 일곱 연패. 방송을 끄고 한참 천장만 봤다.', fx: { lp: -25, mental: -8 } } },
        { label: '웃으면서 접는다', check: { stat: 'kind', dc: 11 },
          ok: { text: '"졌잘싸!" 시청자들이 오히려 위로해 줬다.', fx: { lp: -10, mental: 3 } },
          fail: { text: '웃으려 했는데 표정이 굳어 있었다.', fx: { lp: -10, mental: -4 } } }] },
    { id: 'g_duo', tone: 'up', title: '랭크 듀오 신청', icon: 'gamepad', npc: 'gamer',
      when: function (s) { return gTier(s) >= 1 && gPlayed(s) >= 2; },
      text: '{npc:이} 연락해 왔다. "{game} {tier}라며? 같이 랭크 올려 보자. 듀오 방송 어때?"',
      choices: function (n, s) { return [
        { label: '듀오 방송을 켠다', check: { stat: gStats(s)[0], dc: 13 },
          ok: { text: '호흡이 척척 맞았다. 연승 행진에 양쪽 채팅창이 동시에 터졌다.', fx: { npcSubs: 0.05, subsMin: 40, lp: 30, rel: 1, collab: 1, exp: 20 } },
          fail: { text: '서로 탓하다가 연패했다. 그래도 그 티격태격이 웃겼다는 반응.', fx: { npcSubs: 0.015, lp: -10, collab: 1 } } },
        { label: '오늘은 솔로 랭크만', ok: { text: '"다음에 꼭 하자!"', fx: { met: 1 } } }]; } },
    { id: 'g_cheat', tone: 'down', title: '핵 의심 글', icon: 'newspaper', who: '커뮤니티',
      when: function (s) { return gTier(s) >= 5 && s.subs >= 3000; },
      text: '"{name} {tier} 이거 프로그램 쓰는 거 아님?" 내 플레이를 프레임 단위로 뜯어본 글이 올라왔다.',
      choices: [
        { label: '손 캠 켜고 풀 방송한다', check: { stat: 'agi', dc: 14 },
          ok: { text: '손이 화면보다 빨랐다. "의심해서 죄송합니다" 댓글이 줄을 이었다.', fx: { subsPct: 0.04, subsMin: 60, mental: 6 } },
          fail: { text: '긴장해서 평소만큼 안 됐다. "역시 수상하다"는 소리까지 들었다.', fx: { subsPct: -0.02, mental: -10 } } },
        { label: '전적과 다시보기를 차분히 공개한다', check: { stat: 'int', dc: 12 },
          ok: { text: '몇 달 치 다시보기를 정리해서 올렸다. 의심하던 사람들이 조용해졌다.', fx: { subsPct: 0.01, mental: 4 } },
          fail: { text: '정리하는 동안 일주일 내내 욕을 먹었다.', fx: { mental: -8 } } }] },
    { id: 'g_pro', tone: 'up', title: '프로팀 입단 테스트', icon: 'idcard', who: '프로게임단 스카우트',
      when: function (s) { return gTier(s) >= 7 && !s.flags.proTest; }, weight: function () { return 3; },
      text: '{game} 프로게임단에서 연락이 왔다. {tier} 스트리머가 있다는 소문을 듣고 입단 테스트를 보러 오라고 한다.',
      choices: function (n, s) { return [
        { label: '테스트 과정을 방송으로 공개한다', check: { stat: gStats(s)[0], dc: 17 },
          ok: { text: '테스트 통과. "방송이 더 좋다"며 입단은 정중히 거절했다. 그 장면 하나로 레전드가 됐다.', fx: { subsPct: 0.08, subsMin: 2000, exp: 50, mental: 10, flag: 'proTest' } },
          fail: { text: '프로의 벽은 높았다. 그래도 끝까지 해낸 모습에 응원이 쏟아졌다.', fx: { subsPct: 0.03, subsMin: 500, mental: -2, flag: 'proTest' } } },
        { label: '방송이 좋다며 사양한다', ok: { text: '"저는 방송하는 게 좋아요." 시청자들이 안도했다.', fx: { subsPct: 0.01, mental: 4, flag: 'proTest' } } }]; } },
    // ◆ 대회와 구독자 이벤트 ({cup} 신청할 수 있는 대회 · {cupday} 그 날짜 · {lastcup} 마지막으로 나간 대회 · {signcup} 신청해 둔 대회)
    { id: 'cup_scout', tone: 'up', title: '대회 팀 합류 제안', icon: 'trophy', npc: 'gamer', cup: 'open',
      text: '{npc:이} 연락해 왔다. "{cup} 같이 나갈래? 우리 팀에 {game} 잘하는 사람이 필요해." 대회는 {cupday}.',
      choices: [
        { label: '같이 나간다 (참가 신청)', ok: { text: '{cup} 참가 신청 완료. {npc:과} 한 팀이다.', fx: { cupSign: 1, rel: 1 } } },
        { label: '이번엔 쉰다', ok: { text: '"다음 대회 때는 꼭 같이 하자!"', fx: { met: 1 } } }] },
    { id: 'cup_pledge', tone: 'mid', title: '우승 공약', icon: 'trophy', who: '{signcup} · {signday}',
      when: function (s) { return !!signedSoon(s); }, weight: function () { return 2.5; },
      text: '{signcup} 출전 소식에 채팅창이 들썩인다. "우승하면 뭐 해 줄 거예요? 공약 걸어 주세요!"',
      choices: [
        { label: '"우승하면 상금 절반 구독자 나눔!"', ok: { text: '공약이 퍼지면서 응원하러 오겠다는 시청자가 늘었다. 대회 날 응원 +1.', fx: { pledge: 'share', subsMin: 30 } } },
        { label: '"우승 못 하면 벌칙 방송!"', ok: { text: '"벌칙 보려고 응원 안 함 ㅋㅋ" 그래도 다들 기대 중이다. 대회 날 응원 +1.', fx: { pledge: 'penalty', subsMin: 20 } } },
        { label: '공약은 부담스럽다', ok: { text: '"실력으로 보여 드릴게요."', fx: { mental: 2 } } }] },
    { id: 'cup_clip', tone: 'up', title: '대회 명장면 역주행', icon: 'cam-cinema', who: '{lastcup}',
      when: function (s) { var L = s.cups && s.cups.last; return !!L && L.wins >= 1 && s.day - L.day <= 4; }, weight: function () { return 2; },
      text: '{lastcup}에서 나온 내 플레이가 하이라이트 영상으로 돌고 있다. 조회수가 계속 오른다.',
      choices: [
        { label: '본인 등판, 리뷰 영상을 올린다', check: { stat: 'cre', dc: 12 },
          ok: { text: '"본인 등판" 리뷰 영상이 원본보다 더 떴다.', fx: { subsPct: 0.035, subsMin: 100, exp: 20 } },
          fail: { text: '편집이 늦어서 화제가 식은 뒤에 올라갔다.', fx: { subsMin: 30 } } },
        { label: '고정 댓글로 감사 인사만', ok: { text: '"채널 구독하고 왔습니다" 댓글이 줄줄이 달렸다.', fx: { subsPct: 0.012, subsMin: 40 } } }] },
    { id: 'cup_cast', tone: 'up', title: '객원 해설 섭외', icon: 'mic', who: 'e스포츠 중계진',
      when: function (s) { return gTier(s) >= 6 || (gTier(s) >= 4 && s.subs >= 20000); },
      text: '{game} 대회 중계진에서 연락이 왔다. {tier} 스트리머의 눈으로 객원 해설을 해 달라고 한다.',
      choices: [
        { label: '해설석에 앉는다', check: { stat: 'talk', dc: 14 },
          ok: { text: '"이 해설 누구야?" 중계 채팅창에 내 채널 링크가 돌았다.', fx: { subsPct: 0.04, subsMin: 150, money: 800000, exp: 25 } },
          fail: { text: '말이 꼬여서 선수 이름을 두 번 틀렸다. 출연료는 받았다.', fx: { money: 800000, mental: -5 } } },
        { label: '방송 일정이 있어서 거절한다', ok: { text: '"다음 시즌에 다시 연락드릴게요."', fx: { mental: 2 } } }] },
    { id: 'cup_host', tone: 'up', title: '시청자 대회 열기', icon: 'trophy', who: '구독자 이벤트',
      when: function (s) { return gTier(s) >= 0 && s.subs >= 2000 && gPlayed(s) >= 3; },
      text: '채팅창에 "구독자 대회 열어 주세요!" 요청이 쏟아진다. 상금을 걸고 시청자끼리 {game} 대회를 열어 볼까?',
      choices: [
        { label: '상금 걸고 크게 연다 (₩1,000,000)', cost: 1000000, check: { stat: 'cre', dc: 13 },
          ok: { text: '참가 신청이 수백 명. 결승전은 동시 시청자 기록을 갈아 치웠다.', fx: { money: -1000000, subsPct: 0.06, subsMin: 300, mental: 8, exp: 30 } },
          fail: { text: '진행이 늘어져 새벽까지 갔다. 그래도 참가자들은 즐거워했다.', fx: { money: -1000000, subsPct: 0.02, subsMin: 100, energy: -15 } } },
        { label: '문화상품권 걸고 작게 연다 (₩200,000)', cost: 200000, check: { stat: 'kind', dc: 11 },
          ok: { text: '소소하지만 따뜻했다. 참가자들이 단골 시청자가 됐다.', fx: { money: -200000, subsPct: 0.025, subsMin: 60, mental: 5 } },
          fail: { text: '참가자가 생각보다 적었다. 그래도 온 사람들은 즐거워했다.', fx: { money: -200000, subsMin: 15 } } },
        { label: '다음에 열기로 한다', ok: { text: '"구독자 더 모이면 꼭 열게요!"', fx: { mental: 1 } } }] },
    // ◆ 소속사 ({corp} 제안한 회사 · {mycorp} 지금 회사)
    { id: 'corp_poach', tone: 'mid', title: '이적 제안', icon: 'briefcase', corp: 'poach', who: '{corp} · {corpwhere}',
      when: function (s) { return !!s.corp && s.subs >= 20000 && s.day - (s.corp.since || 1) >= 10; },
      text: function (n, s) {
        return CORP_KIND[s.corp.id] === 'job' ? '{corp}에서 연락이 왔다. 회사를 그만두고 전업 크리에이터로 넘어오면 바로 계약하겠다고 한다. 게임 속 조건은 {corpgood}, 광고 수익의 {corpcut}는 회사 몫.'
          : '{corp}에서 조용히 연락이 왔다. {mycorp:과}의 계약을 정리하고 넘어오라고 한다. 위약금은 회사가 대신 내 준다. 게임 속 조건은 {corpgood}, 광고 수익의 {corpcut}는 회사 몫.';
      },
      choices: [
        { label: '{corp:으로} 옮긴다', ok: { text: '{mycorp}에 작별 인사를 하고 {corp:과} 새 계약서에 사인했다.', fx: { corpMove: 1 } } },
        { label: '{mycorp}에 남는다', ok: { text: '"지금 자리가 좋아요." 정중히 거절했다. 소문을 들은 회사가 보너스를 챙겨 줬다.', fx: { mental: 4, money: 500000 } } }] }
  ];
  // 사건 조건에 쓰는 작은 도우미
  function gTier(s) { var e = s.game && s.tiers && s.tiers[s.game]; return e ? e.t : -1; }   // 주 종목 티어(주 종목이 없으면 -1)
  function gStats(s) { var g = GAME_BY[s.game] || GAMES[0]; return Object.keys(g.w).sort(function (a, b) { return g.w[b] - g.w[a]; }); }   // 주 종목에서 많이 쓰는 스탯 순
  function gPlayed(s) { return (s.made.game || 0) + (s.made.viewerplay || 0) + (s.made.match || 0); }
  var LP_CIDS = { game: 1, viewerplay: 1, match: 1 };
  // 신청해 둔 대회 중 이레 안에 열리고 아직 공약이 없는 것
  function signedSoon(s) {
    var sg = s.cups && s.cups.signed, best = null;
    if (!sg) return null;
    Object.keys(sg).forEach(function (id) { var x = sg[id], d = x.day - s.day; if (d >= 1 && d <= 7 && !x.pledge && (!best || x.day < best.day)) best = { id: id, day: x.day }; });
    return best;
  }
  function wonD(n) { return '₩' + Math.round(n).toLocaleString('ko-KR'); }
  var PROMO_GO = { agi: '피지컬로 찍어 누른다', int: '운영으로 천천히 굴린다', talk: '콜로 팀을 이끈다', hp: '끝까지 버틴다', kind: '팀 분위기부터 살린다' };

  // ── 학창 시절 ── 고1 1학기부터 고3 2학기까지 11번 고른다. 학기 끝엔 내신 시험, 고3 2학기 끝엔 수능.
  var TERMS = [
    { name: '고1 1학기', exam: '내신' }, { name: '고1 여름방학', vac: true }, { name: '고1 2학기', exam: '내신' }, { name: '고1 겨울방학', vac: true },
    { name: '고2 1학기', exam: '내신' }, { name: '고2 여름방학', vac: true }, { name: '고2 2학기', exam: '내신' }, { name: '고2 겨울방학', vac: true },
    { name: '고3 1학기', exam: '내신' }, { name: '고3 여름방학', vac: true }, { name: '고3 2학기', exam: '수능' }
  ];
  // gain: 스탯(방학엔 첫 스탯 +1) / study: 공부 점수(시험에 들어간다) / money: 돈 / mental / tube: 학생 채널에 영상 올리기
  var SCHOOL_ACTS = [
    { id: 'study', name: '공부', icon: 'book-open', gain: { int: 2 }, study: 16, mental: -7, desc: '학원, 자습, 인강. 성적이 오르는 대신 지친다.', done: ['독서실 마감까지 버텼다.', '인강을 2배속으로 한 학기 내내 돌렸다.', '오답 노트가 두 권이 됐다.'] },
    { id: 'sport', name: '운동', icon: 'bottle', gain: { hp: 2, agi: 1 }, mental: 4, desc: '농구, 헬스, 줄넘기. 몸이 가벼워진다.', done: ['농구 골대 밑에서 해 질 때까지 뛰었다.', '줄넘기 2단 뛰기 100개를 찍었다.', '헬스장 아저씨들이 인사를 받아 주기 시작했다.'] },
    { id: 'singing', name: '노래 연습', icon: 'headphones', gain: { sing: 2, talk: 1 }, mental: 3, desc: '코인노래방과 보컬 학원. 음색이 트인다.', done: ['코인노래방 사장님이 얼굴을 외웠다.', '보컬 학원 선생님이 "호흡이 좋아졌네" 하셨다.', '고음에서 목이 덜 잠긴다.'] },
    { id: 'style', name: '꾸미기', icon: 'brushes', gain: { look: 2, cre: 1 }, money: -50000, mental: 4, desc: '피부 관리, 옷, 머리. 용돈이 든다.', done: ['퍼스널 컬러를 찾았다.', '머리를 바꿨더니 다들 한 번씩 돌아봤다.', '옷장 정리부터 새로 했다.'] },
    { id: 'club', name: '방송부', icon: 'mic', gain: { talk: 2, cre: 1 }, study: 3, desc: '점심시간 교내 방송. 말이 트이고 생기부도 챙긴다.', done: ['점심 방송 신청곡 코너가 인기다.', '마이크 앞에서 덜 떨린다.', '방송부 선배가 진행을 맡겼다.'] },
    { id: 'gaming', name: '게임', icon: 'gamepad', gain: { agi: 2 }, mental: 10, study: -3, desc: '랭크 올리기. 스트레스가 확 풀린다.', done: ['티어가 한 단계 올랐다.', '밤새 랭크를 돌렸다. 손이 빨라졌다.', '친구들이랑 내전에서 이겼다.'] },
    { id: 'edit', name: '영상 편집 독학', icon: 'laptop', gain: { cre: 2, agi: 1 }, desc: '편집 프로그램을 익힌다. 기획 감각이 늘고 손이 빨라진다.', done: ['편집 단축키를 다 외웠다.', '자막 효과 하나에 세 시간을 썼다.', '친구 생일 축하 영상이 반응 좋았다.'] },
    { id: 'volunteer', name: '봉사 활동', icon: 'firstaid', gain: { kind: 2, talk: 1 }, study: 3, mental: 3, desc: '복지관과 유기견 보호소. 생기부에도 좋다.', done: ['보호소 강아지들이 이름을 알아본다.', '복지관 할머니들께 귤을 잔뜩 받았다.', '봉사 시간이 쌓였다.'] },
    { id: 'parttime', name: '아르바이트', icon: 'cash', gain: { hp: 1, kind: 1 }, money: 350000, mental: -4, study: -3, desc: '편의점과 카페. 첫 장비값을 모은다.', done: ['편의점 진열 장인이 됐다.', '카페 라떼 아트가 조금 그럴듯해졌다.', '첫 월급으로 부모님께 밥을 샀다.'] },
    { id: 'tube', name: '유튜브 해 보기', icon: 'phone', gain: { cre: 1, talk: 1 }, study: -6, mental: 2, tube: true, desc: '몰래 채널을 열고 영상을 올린다. 구독자가 생기지만 성적은 떨어진다.', done: ['몰래 영상을 세 편 올렸다.', '편집하다가 새벽 두 시가 됐다.', '댓글 하나에 하루 종일 기분이 좋았다.'] }
  ];
  // 학교 사건. fx에 stats(스탯), study(공부 점수), tubeSubs·tubeSubsPct(학생 채널이 있을 때만 구독자)를 더 쓴다.
  var SCHOOL_EVENTS = [
    { id: 's_festival', tone: 'mid', title: '학교 축제', icon: 'ticket', who: '축제 준비위원회',
      when: function (s) { var t = s.school.term; return t === 2 || t === 6 || t === 10; },
      text: '축제 무대 신청서가 반에 돌았다. 다들 너를 쳐다본다.',
      choices: [
        { label: '노래로 무대에 선다', check: { stat: 'sing', dc: 13 },
          ok: { text: '마지막 소절에서 함성이 터졌다. 다음 날 복도에서 다들 알아봤다.', fx: { stats: { sing: 1, look: 1 }, mental: 10, tubeSubs: 80 } },
          fail: { text: '첫 소절부터 음이 떨렸다. 그래도 끝까지 불렀다고 박수는 받았다.', fx: { stats: { sing: 1 }, mental: -6 } } },
        { label: '춤으로 무대에 선다', check: { stat: 'agi', dc: 13 },
          ok: { text: '안무를 하나도 안 틀렸다. 직캠이 학교 단톡방을 돌았다.', fx: { stats: { agi: 1, look: 1 }, mental: 10, tubeSubs: 80 } },
          fail: { text: '중간에 동선이 꼬였다. 웃으면서 마무리했다.', fx: { stats: { agi: 1 }, mental: -5 } } },
        { label: '사회를 본다', check: { stat: 'talk', dc: 12 },
          ok: { text: '애드리브가 터질 때마다 강당이 뒤집어졌다.', fx: { stats: { talk: 1, kind: 1 }, mental: 8 } },
          fail: { text: '대본을 잃어버려서 잠깐 정적이 흘렀다.', fx: { stats: { talk: 1 }, mental: -5 } } },
        { label: '구경만 한다', ok: { text: '친구들이랑 떡볶이 사 먹으면서 실컷 놀았다.', fx: { mental: 8 } } }] },
    { id: 's_present', tone: 'mid', title: '수행평가 발표', icon: 'notebook', who: '국어 선생님',
      when: function (s) { return !TERMS[s.school.term].vac; },
      text: '조별 발표 날. 조원들이 슬금슬금 너를 앞으로 민다.',
      choices: [
        { label: '내가 발표한다', check: { stat: 'talk', dc: 12 },
          ok: { text: '"발표 잘하네?" 선생님이 생기부에 한 줄 더 적어 주셨다.', fx: { stats: { talk: 1 }, study: 8 } },
          fail: { text: '말이 빨라져서 3분 만에 끝나 버렸다.', fx: { study: 2, mental: -4 } } },
        { label: '자료 조사를 맡는다', check: { stat: 'int', dc: 12 },
          ok: { text: '자료가 탄탄해서 조 전체가 만점을 받았다.', fx: { stats: { int: 1 }, study: 8 } },
          fail: { text: '출처를 잘못 달아서 감점됐다.', fx: { study: 2, mental: -3 } } }] },
    { id: 's_sports', tone: 'mid', title: '체육대회', icon: 'bottle', who: '담임 선생님',
      when: function (s) { var t = s.school.term; return t === 0 || t === 4 || t === 8; },
      text: '반 대항 계주 마지막 주자 자리가 비었다. "네가 뛰어!"',
      choices: [
        { label: '바통을 받는다', check: { stat: 'agi', dc: 13 },
          ok: { text: '마지막 코너에서 두 명을 제쳤다. 우리 반이 우승했다.', fx: { stats: { hp: 1, agi: 1 }, mental: 10 } },
          fail: { text: '결승선 앞에서 넘어졌다. 무릎은 까졌지만 다들 박수를 쳐 줬다.', fx: { stats: { hp: 1 }, mental: -4 } } },
        { label: '응원단장을 맡는다', check: { stat: 'talk', dc: 11 },
          ok: { text: '목이 쉬도록 응원했다. 응원상은 우리 반 차지.', fx: { stats: { talk: 1, kind: 1 }, mental: 8 } },
          fail: { text: '구호를 혼자 틀렸다. 그래도 즐거웠다.', fx: { mental: 3 } } }] },
    { id: 's_friend', tone: 'mid', title: '친구의 고민', icon: 'mug', who: '단짝 친구',
      text: '야자 끝나고 친구가 붙잡았다. "나 요즘 진짜 힘들어..."',
      choices: [
        { label: '끝까지 들어 준다', check: { stat: 'kind', dc: 12 },
          ok: { text: '새벽까지 통화했다. "고마워, 너밖에 없다."', fx: { stats: { kind: 1, talk: 1 }, mental: 5 } },
          fail: { text: '위로한다는 게 말실수를 했다. 다음 날 조금 어색했다.', fx: { mental: -6 } } },
        { label: '맛있는 거 사 준다', cost: 20000, ok: { text: '마라탕 앞에서 둘 다 웃었다.', fx: { money: -20000, stats: { kind: 1 }, mental: 6 } } }] },
    { id: 's_ucc', tone: 'mid', title: '영상 공모전', icon: 'cam-compact', who: '교육청 공모전',
      when: function (s) { return s.stats.cre >= 6; },
      text: '「우리 학교를 소개합니다」 영상 공모전. 상금도 있다.',
      choices: [
        { label: '출품한다', check: { stat: 'cre', dc: 14 },
          ok: { text: '최우수상! 상금이 들어왔고 생기부에 수상 실적이 남았다.', fx: { stats: { cre: 1 }, money: 300000, study: 5, tubeSubs: 60 } },
          fail: { text: '입상은 못 했다. 그래도 편집 실력은 늘었다.', fx: { stats: { cre: 1 }, mental: -3 } } },
        { label: '공부에 집중한다', ok: { text: '이번엔 넘어가기로 했다.', fx: { study: 4 } } }] },
    { id: 's_caught', tone: 'mid', title: '선생님께 들킨 채널', icon: 'phone', who: '담임 선생님',
      when: function (s) { return s.school.tube; },
      text: '"너 유튜브 하더라?" 쉬는 시간에 담임 선생님이 휴대폰 화면을 보여 주셨다. 내 채널이다.',
      choices: [
        { label: '솔직하게 설명한다', check: { stat: 'talk', dc: 13 },
          ok: { text: '"공부도 놓지 마라." 선생님이 구독 버튼을 누르셨다.', fx: { mental: 8, tubeSubs: 30 } },
          fail: { text: '부모님께 연락이 갔다. 한동안 휴대폰을 뺏겼다.', fx: { mental: -10, study: 4 } } },
        { label: '"제 거 아닌데요?"', check: { stat: 'agi', dc: 15 },
          ok: { text: '능청스럽게 넘어갔다. 선생님은 끝까지 의심하는 눈치였다.', fx: { mental: 2 } },
          fail: { text: '영상 속 목소리가 너무 똑같았다. 반 전체가 알게 됐다.', fx: { mental: -6, tubeSubs: 40 } } }] },
    { id: 's_casting', tone: 'mid', title: '길거리 캐스팅', icon: 'idcard', who: '연예기획사 캐스팅 담당',
      when: function (s) { return s.stats.look >= 10; }, weight: function (s) { return s.stats.look / 12; },
      text: '학원 가는 길에 누가 명함을 내밀었다. "오디션 한번 보실래요?"',
      choices: [
        { label: '오디션을 본다', check: { stat: 'sing', dc: 15 },
          ok: { text: '최종까지 갔다. 연습생 제안을 받았지만 고민 끝에 내 채널을 하기로 했다.', fx: { stats: { look: 1, sing: 1 }, mental: 10 } },
          fail: { text: '긴장해서 가사를 까먹었다. 그래도 좋은 경험이었다.', fx: { stats: { sing: 1 }, mental: -4 } } },
        { label: '공손히 거절한다', ok: { text: '명함은 지갑 속에 고이 넣어 뒀다.', fx: { mental: 3 } } }] },
    { id: 's_trip', tone: 'mid', title: '수학여행', icon: 'luggage', who: '고2 수학여행',
      when: function (s) { return s.school.term === 4 || s.school.term === 6; },
      text: function (n, s) { return s.school.tube ? '제주도 수학여행. 친구들이 "브이로그 찍어!"라며 카메라를 쥐여 줬다.' : '제주도 수학여행. 버스 안에서부터 다들 들떠 있다.'; },
      choices: function (n, s) {
        return s.school.tube ? [
          { label: '브이로그를 찍는다', check: { stat: 'cre', dc: 12 },
            ok: { text: '친구들 반응이 다 살아 있는 영상이 나왔다. 조회수가 평소의 다섯 배.', fx: { tubeSubs: 150, mental: 10 } },
            fail: { text: '촬영하느라 정작 여행을 못 즐겼다.', fx: { tubeSubs: 30, mental: -2 } } },
          { label: '카메라는 넣어 둔다', ok: { text: '밤새 베개 싸움을 했다. 평생 갈 추억.', fx: { mental: 14, stats: { kind: 1 } } } }]
          : [
          { label: '실컷 논다', ok: { text: '밤새 베개 싸움을 했다. 평생 갈 추억.', fx: { mental: 14, stats: { kind: 1 } } } },
          { label: '장기자랑에 나간다', check: { stat: 'talk', dc: 12 },
            ok: { text: '성대모사로 숙소가 뒤집어졌다.', fx: { mental: 12, stats: { talk: 1 } } },
            fail: { text: '아무도 안 웃었다. 선생님만 웃으셨다.', fx: { mental: -3 } } }];
      } },
    { id: 's_leader', tone: 'mid', title: '반장 선거', icon: 'paper', who: '학급 회의',
      when: function (s) { var t = s.school.term; return t === 0 || t === 4 || t === 8; },
      text: '반장 후보 추천에 네 이름이 나왔다.',
      choices: [
        { label: '출마한다', check: { stat: 'talk', dc: 13 },
          ok: { text: '당선! 생기부에 한 줄이 늘었다.', fx: { stats: { talk: 1, kind: 1 }, study: 6 } },
          fail: { text: '두 표 차이로 떨어졌다.', fx: { mental: -4 } } },
        { label: '고사한다', ok: { text: '반장은 다른 애가 됐다. 마음은 편하다.', fx: { mental: 2 } } }] },
    { id: 's_pc', tone: 'mid', title: '시험 기간의 유혹', icon: 'keyboard', who: '친구들 단톡방',
      when: function (s) { return !TERMS[s.school.term].vac; },
      text: '시험 일주일 전. 단톡방: "오늘만 PC방 ㄱ? 딱 한 판만"',
      choices: [
        { label: '간다', ok: { text: '한 판이 다섯 판이 됐다. 재밌긴 했다.', fx: { stats: { agi: 1 }, mental: 10, study: -6 } } },
        { label: '참고 공부한다', ok: { text: '독서실에서 문제집 한 권을 끝냈다.', fx: { study: 6, mental: -4 } } }] },
    { id: 's_hit', tone: 'up', title: '첫 떡상', icon: 'bell',
      when: function (s) { return s.school.tube && s.school.tubes >= 1; },
      text: '자기 전에 올린 영상이 아침에 보니 조회수 3만을 넘었다. 반 애들이 다 봤다.',
      fx: { tubeSubsPct: 0.5, tubeSubs: 120, mental: 12 } },
    { id: 's_parents', tone: 'mid', title: '성적표', icon: 'paper', who: '부모님',
      when: function (s) { return s.school.exams.length > 0; },
      text: function (n, s) {
        var g = s.school.exams[s.school.exams.length - 1].grade;
        return g <= 2 ? '성적표를 보신 부모님이 활짝 웃으셨다. "하고 싶은 거 있으면 말해 봐."' : g >= 6 ? '성적표를 보신 부모님 표정이 굳었다. "요즘 뭐 하고 다니니?"' : '성적표를 보신 부모님이 고개를 끄덕이셨다. "조금만 더 해 보자."';
      },
      choices: function (n, s) {
        var g = s.school.exams[s.school.exams.length - 1].grade;
        if (g <= 2) return [
          { label: '"장비 사고 싶어요"', ok: { text: '용돈을 두둑이 받았다.', fx: { money: 300000, mental: 6 } } },
          { label: '"괜찮아요"', ok: { text: '부모님이 더 뿌듯해하셨다.', fx: { mental: 10, stats: { kind: 1 } } } }];
        return [
          { label: '유튜브 얘기를 꺼낸다', check: { stat: 'talk', dc: g >= 6 ? 15 : 12 },
            ok: { text: '"성적 지키면 해도 돼." 조건부 허락을 받았다.', fx: { mental: 10 } },
            fail: { text: '"대학부터 가." 대화가 거기서 끝났다.', fx: { mental: -8 } } },
          { label: '"더 열심히 할게요"', ok: { text: '책상에 문제집이 한 권 늘었다.', fx: { study: 6, mental: -3 } } }];
      } },
    { id: 's_band', tone: 'mid', title: '밴드부 보컬 모집', icon: 'mixer', who: '밴드부 부장',
      when: function (s) { return s.stats.sing >= 8; },
      text: '"우리 보컬이 전학 갔어. 한 번만 와서 불러 봐 줄래?"',
      choices: [
        { label: '합주실에 간다', check: { stat: 'sing', dc: 12 },
          ok: { text: '합격! 매주 합주하면서 목이 트였다.', fx: { stats: { sing: 2 }, mental: 6 } },
          fail: { text: '기타 소리에 목소리가 묻혔다. 연습이 더 필요하다.', fx: { stats: { sing: 1 }, mental: -3 } } },
        { label: '공부할 시간이 없다', ok: { text: '아쉽지만 거절했다.', fx: { study: 3 } } }] },
    { id: 's_lecture', tone: 'mid', title: '방학 특강', icon: 'book-blue', who: '학원 상담실',
      when: function (s) { return !!TERMS[s.school.term].vac; },
      text: '"이번 방학에 집중 특강 들으면 등급 올라요." 특강비는 ₩200,000.',
      choices: [
        { label: '듣는다', cost: 200000, ok: { text: '방학 내내 학원에서 살았다.', fx: { money: -200000, stats: { int: 1 }, study: 10, mental: -5 } } },
        { label: '혼자 한다', check: { stat: 'int', dc: 12 },
          ok: { text: '인강과 기출로 혼자 버텼다. 오히려 잘 맞았다.', fx: { study: 8 } },
          fail: { text: '계획표만 세 번 다시 짰다.', fx: { study: 2, mental: -3 } } }] }
  ];

  // ── 진로 ── 실제 회사 이름만 빌렸다. 조건과 대우는 전부 게임 속 설정이고, 해당 회사와는 아무 관계가 없다.
  // kind: mcn(소속 크리에이터) / vtuber(오디션, 아바타로 방송) / job(직원으로 일하면서 퇴근 후 방송)
  // need: 서류 조건. subs는 학생 때 채널 구독자, suneung은 수능 등급(이 숫자 이내), 나머지는 스탯
  // move: 방송하다가 옮겨 갈 때(소속사 변경 신청) 서류 조건. 회사원(job)은 방송 중에 지원할 수 없다.
  // test: 면접·오디션 (d20 + 스탯/2 ≥ dc). 옮겨 갈 때는 구독자 3만 명부터 +1, 10만 명부터 +2
  // perk: cut(광고 수익 배율) cats(분야별 품질) collab(합방 연락) deal(협찬 단가) dealW(협찬 연락) tv(방송 섭외)
  //       gear(장비 지원 단계) staff(편집자 지원) debut(데뷔 구독자) dono(라이브 후원) salary(일당) tired(컨디션 소모) viral(떡상 +%p) flop(떡락 배율)
  var COMPANIES = [
    { id: 'sandbox', name: '샌드박스 네트워크', where: '한국 · MCN', kind: 'mcn', icon: 'gamepad',
      about: '국내 대표 MCN 가운데 하나. 게임·예능 크리에이터가 많다.',
      need: { subs: 500, cre: 12, agi: 12 }, move: { subs: 10000, cre: 14, agi: 14 }, test: { stat: 'cre', dc: 13, label: '기획 면접' },
      perk: { cut: 0.8, cats: { '게임': 1.06, '예능': 1.06 }, collab: 1.4, gear: 1 } },
    { id: 'treasure', name: '트레져헌터', where: '한국 · MCN', kind: 'mcn', icon: 'joystick',
      about: '국내 MCN. 게임·엔터테인먼트 크리에이터가 소속돼 있다.',
      need: { subs: 300, talk: 12, agi: 10 }, move: { subs: 5000, talk: 13, agi: 12 }, test: { stat: 'talk', dc: 13, label: '면접' },
      perk: { cut: 0.8, cats: { '게임': 1.05, '토크': 1.05 }, collab: 1.3, staff: 1 } },
    { id: 'diatv', name: 'CJ ENM DIA TV', where: '한국 · MCN', kind: 'mcn', icon: 'cam-cinema',
      about: 'CJ ENM의 MCN 사업 브랜드.',
      need: { subs: 1000, talk: 12, cre: 10 }, move: { subs: 20000, talk: 14, cre: 12 }, test: { stat: 'talk', dc: 14, label: '면접' },
      perk: { cut: 0.8, deal: 1.4, dealW: 1.6, tv: 2.5, gear: 1 } },
    { id: 'leferi', name: '레페리', where: '한국 · 뷰티 MCN', kind: 'mcn', noVt: true, icon: 'brushes',
      about: '뷰티·라이프스타일 크리에이터 중심의 MCN.',
      need: { look: 15, cre: 10 }, move: { subs: 10000, look: 16, cre: 12 }, test: { stat: 'look', dc: 14, label: '카메라 테스트' },
      perk: { cut: 0.8, cats: { '뷰티': 1.08, '일상': 1.04 }, deal: 1.2, dealW: 1.3 } },
    { id: 'hololive', name: 'hololive production', where: '일본 · VTuber 기획사', kind: 'vtuber', icon: 'headphones',
      about: '커버 주식회사(도쿄)의 VTuber 기획사. 얼굴 대신 아바타로 방송한다.',
      need: { sing: 16, talk: 13, int: 10 }, move: { subs: 15000, sing: 18, talk: 14, int: 10 }, needNote: '일본어 실력은 지능으로 본다', test: { stat: 'sing', dc: 17, label: '오디션' },
      perk: { cut: 0.7, debut: 12000, avatar: 2, cats: { '음악': 1.08, '게임': 1.04 }, dono: 1.3 } },
    { id: 'nijisanji', name: 'NIJISANJI', where: '일본 · VTuber 기획사', kind: 'vtuber', icon: 'tablet',
      about: 'ANYCOLOR 주식회사(도쿄)의 VTuber 기획사. 얼굴 대신 아바타로 방송한다.',
      need: { talk: 16, agi: 12, int: 10 }, move: { subs: 15000, talk: 18, agi: 13, int: 10 }, needNote: '일본어 실력은 지능으로 본다', test: { stat: 'talk', dc: 17, label: '오디션' },
      perk: { cut: 0.7, debut: 10000, avatar: 2, cats: { '토크': 1.08, '게임': 1.04 }, collab: 1.5 } },
    { id: 'stellive', name: '스텔라이브', where: '한국 · VTuber 기획사', kind: 'vtuber', icon: 'mp3',
      about: '한국의 VTuber 기획사. 노래와 게임 방송을 하는 버튜버들이 소속돼 있다. 얼굴 대신 아바타로 방송한다.',
      need: { sing: 14, talk: 13, agi: 10 }, move: { subs: 10000, sing: 16, talk: 14, agi: 11 }, test: { stat: 'sing', dc: 16, label: '오디션' },
      perk: { cut: 0.7, debut: 8000, avatar: 2, cats: { '음악': 1.06, '게임': 1.06 }, dono: 1.25 } },
    { id: 'ytkr', name: '유튜브 코리아', where: '한국 · 구글코리아', kind: 'job', icon: 'laptop',
      about: '구글코리아 안의 유튜브 팀. 대학을 마치고 들어가 크리에이터 파트너 업무를 한다. 방송은 퇴근 후에.',
      need: { suneung: 2, int: 16 }, test: { stat: 'int', dc: 15, label: '직무 면접' },
      perk: { salary: 100000, tired: 1.2, viral: 0.01, flop: 0.85 } },
    { id: 'ythq', name: 'YouTube 본사', where: '미국 · 캘리포니아 샌브루노', kind: 'job', icon: 'passport',
      about: '유튜브 본사. 유학을 마치고 제품 팀에 들어간다. 방송은 퇴근 후에.',
      need: { suneung: 1, int: 20, cre: 10 }, needNote: '영어 실력은 지능으로 본다', test: { stat: 'int', dc: 17, label: '영어 면접' },
      perk: { salary: 200000, tired: 1.3, viral: 0.02, flop: 0.8 } }
  ];

  var CORP_KIND = {}, CORP_AV = {};
  COMPANIES.forEach(function (c) { CORP_KIND[c.id] = c.kind; if (c.perk.avatar) CORP_AV[c.id] = c.perk.avatar; });

  // 스탯 만렙(50) 사건. 처음 찍으면 칭호가 붙는다: 그 스탯 비중이 큰 콘텐츠 떡상 +1%p, 그 스탯 대회 판정 +2
  var MAXSTAT = {
    hp: { title: '강철 체력', icon: 'bottle', text: '아침 운동을 마치고 거울을 봤다. 지쳤다는 느낌이 뭔지 기억이 안 난다. 커뮤니티에 「{name} 체력은 버그다」라는 글이 올라왔다.',
      a: ['24시간 연속 생방송에 도전한다', '하루 종일 버틴 방송이 클립으로 쪼개져 사방에 돌았다.'], b: ['구독자들과 홈트 챌린지를 연다', '수천 명이 따라 하고 인증을 올렸다.'] },
    int: { title: '걸어 다니는 백과사전', icon: 'book-open', text: '시청자 질문에 출처까지 달아 답했다. 「{name}한테 물어보면 다 나옴」이라는 말이 밈이 됐다.',
      a: ['구독자 질문 1000개 답변 방송', '여덟 시간 동안 질문 천 개에 답했다. 검색으로 들어오는 사람이 늘었다.'], b: ['공부법 강의 영상을 올린다', '시험 기간마다 다시 찾아오는 영상이 됐다.'] },
    talk: { title: '입담의 신', icon: 'mic', text: '말 한마디 한마디가 클립이 된다. 다른 방송인들이 「{name} 말투」를 따라 하기 시작했다.',
      a: ['게스트 없이 혼자 3시간 토크쇼', '혼자서 세 시간을 채웠는데 아무도 나가지 않았다.'], b: ['명대사 모음집을 직접 고른다', '「명대사 모음」이 쇼츠로 퍼졌다.'] },
    agi: { title: '반응속도 0.1초', icon: 'hourglass', text: '반응 속도 측정 사이트에서 말도 안 되는 기록이 나왔다. 채팅창: "핵 아님?"',
      a: ['반응 속도 챌린지 생방송', '시청자 도전자들을 전부 이겼다. 「인간 맞냐」 클립이 돌았다.'], b: ['손 캠을 켜고 방송한다', '손만 보여 주는 방송인데 시청자가 몰렸다.'] },
    cre: { title: '알고리즘의 총아', icon: 'pencils', text: '기획 노트 한 권이 아이디어로 꽉 찼다. 「{name} 썸네일 따라 하기」가 유행이 됐다.',
      a: ['구독자 아이디어로 영상 열 편 기획', '구독자 아이디어로 만든 시리즈가 다 잘됐다.'], b: ['기획 비법을 공개한다', '다른 크리에이터들이 영상에서 이 채널 이름을 말하기 시작했다.'] },
    kind: { title: '국민 호감', icon: 'bell', text: '악플을 단 사람이 스스로 사과 댓글을 남겼다. 「{name}은 욕할 데가 없다」는 말이 돈다.',
      a: ['구독자 이름으로 기부 방송', '모금액이 목표를 세 배 넘겼다. 기사도 났다.'], b: ['구독자 고민 상담 방송', '"덕분에 버텼어요" 댓글이 수백 개 달렸다.'] },
    look: { title: '화면 찢는 비주얼', icon: 'brushes', text: '방송 캡처 한 장이 커뮤니티 인기글에 올랐다. 「{name} 실물 궁금하다」는 댓글이 줄을 잇는다.',
      a: ['화보 촬영 비하인드를 공개한다', '비하인드 영상 썸네일만으로 클릭이 쏟아졌다.'], b: ['구독자 코디 추천 방송', '추천 코디가 저장되고 공유됐다.'] },
    sing: { title: '천상의 목소리', icon: 'headphones', text: '노래 클립 하나가 반복 재생 기록을 세웠다. 「{name} 음원 내 주세요」 댓글이 쌓인다.',
      a: ['신청곡 100곡 라이브', '목이 쉴 때까지 불렀다. 다시보기가 플레이리스트처럼 돌았다.'], b: ['첫 자작곡을 공개한다', '자작곡이 쇼츠 배경음으로 쓰이기 시작했다.'] }
  };

  // 따로 굴리는 사건: 뒷광고 폭로, 번아웃, 승급전, 대회 뒤 구독자 이벤트
  var FORCED = {
    exposed: { id: 'exposed', tone: 'down', title: '뒷광고 폭로', icon: 'newspaper',
      text: '「{name}, 표기 없는 광고 의혹」 커뮤니티에 계약서 캡처가 올라왔다. 지난번 그 협찬이다.',
      choices: [
        { label: '전액 환불하고 사과한다', check: { stat: 'kind', dc: 16 },
          ok: { text: '빨리 인정하자 여론이 조금 누그러졌다.', fx: { subsPct: -0.08, mental: -15, unflag: 'shady', refund: 1 } },
          fail: { text: '"걸려서 하는 사과"라는 반응이 대부분.', fx: { subsPct: -0.22, mental: -25, unflag: 'shady', refund: 1 } } },
        { label: '모르는 척한다', ok: { text: '구독 취소 행렬이 이어졌다.', fx: { subsPct: -0.3, mental: -30, unflag: 'shady' } } }] },
    burnout: { id: 'burnout', tone: 'down', title: '번아웃 신호', icon: 'hourglass',
      text: '모니터를 보는데 글자가 눈에 안 들어온다. 손끝이 차갑다.',
      choices: [
        { label: '버틴다', check: { stat: 'hp', dc: 13 },
          ok: { text: '하룻밤 푹 자고 겨우 정신을 차렸다.', fx: { energy: 30 } },
          fail: { text: '결국 쓰러졌다. 이틀은 쉬어야 한다.', fx: { skip: 2, mental: -10, energy: 60 } } },
        { label: '이틀 쉬겠다고 공지한다', ok: { text: '"푹 쉬고 오세요!" 응원 댓글이 달렸다.', fx: { skip: 2, mental: 10, energy: 80 } } }] },
    // 주 종목 LP가 100이 되면 다음 게임 콘텐츠 뒤에 바로 온다. 목표값은 지금 티어 + 9
    promo: { id: 'promo', tone: 'up', title: '{next} 승급전', icon: 'gamepad', who: '{gamefull} · {tier} 100LP',
      text: '{tier} 100LP. 다음 판은 {next} 승급전이다. 채팅창이 "승급전 브금 틀어 주세요"로 도배됐다.',
      choices: function (n, s) {
        var ks = gStats(s), t = gTier(s), dc = 8 + 2 * t;
        var win = { text: '{next} 승급! 화면에 새 엠블럼이 떴다. 채팅창이 축하로 뒤덮였다.', fx: { tierUp: 1, subsPct: 0.012 + 0.006 * t, subsMin: 20 + 30 * t, mental: 8, exp: 25 } };
        var lose = { text: '마지막 판에서 밀렸다. 승급 실패, LP가 깎였다.', fx: { lp: -30, mental: -6 } };
        return [
          { label: PROMO_GO[ks[0]] || '정면 승부', check: { stat: ks[0], dc: dc }, ok: win, fail: lose },
          { label: PROMO_GO[ks[1]] || '머리 싸움', check: { stat: ks[1], dc: dc + 1 }, ok: win, fail: lose },
          { label: '오늘은 접고 맑은 정신으로 다시', ok: { text: '승급전은 다음 게임 방송으로 미뤘다.', fx: { mental: 2 } } }];
      } },
    // 대회에서 상금을 받으면 그날 바로 (우승 공약으로 나눔을 약속했으면 대회 결과에서 이미 나눴다)
    cupfan: { id: 'cupfan', tone: 'up', title: '{lastplace} 기념 구독자 이벤트', icon: 'trophy', who: '{lastcup}',
      text: '"{lastplace} 축하해요!" 채팅창이 난리다. 상금은 {lastprize}. 응원해 준 구독자들한테 뭘 해 줄까?',
      choices: function (n, s) {
        var L = s.cups.last, a = Math.round(L.prize * 0.3 / 10000) * 10000, b = Math.round(L.prize * 0.1 / 10000) * 10000, team = L.mates && L.mates.length;
        return [
          { label: '상금 30%로 구독자 추첨 이벤트 (' + wonD(a) + ')', cost: a,
            ok: { text: '추첨 방송에 사람이 몰렸다. "이 스트리머는 의리가 있다"는 소문이 났다.', fx: { money: -a, subsPct: 0.035, subsMin: 100, mental: 8 } } },
          { label: (team ? '팀원들과 회식' : '나한테 주는 선물') + ' (' + wonD(b) + ')', cost: b,
            ok: { text: team ? '고기 굽는 소리와 함께 다음 대회 각오를 다졌다.' : '갖고 싶던 키보드를 샀다. 손맛이 다르다.', fx: { money: -b, mental: 10, mateRel: 1 } } },
          { label: '감사 소감 방송만 한다', check: { stat: 'talk', dc: 12 },
            ok: { text: '진심이 담긴 소감이 클립으로 돌았다.', fx: { subsPct: 0.012, subsMin: 40, mental: 4 } },
            fail: { text: '소감이 너무 길었다. 그래도 축하는 잔뜩 받았다.', fx: { mental: 2 } } }];
      } }
  };

  Object.keys(MAXSTAT).forEach(function (k) {
    var M = MAXSTAT[k], nm = STATS.filter(function (x) { return x.id === k; })[0].name;
    FORCED['max_' + k] = { id: 'max_' + k, tone: 'up', title: nm + ' 만렙! 「' + M.title + '」', icon: M.icon, who: nm + ' 50 · 칭호 「' + M.title + '」',
      text: M.text + ' (칭호: ' + nm + ' 콘텐츠 떡상 +1%p, ' + nm + ' 대회 판정 +2)',
      choices: [
        { label: M.a[0], ok: { text: M.a[1], fx: { subsPct: 0.025, subsMin: 300, energy: -20, buff: { mult: 1.3, uses: 3, label: '만렙 화제' } } } },
        { label: M.b[0], ok: { text: M.b[1], fx: { subsPct: 0.015, subsMin: 150, mental: 12, exp: 40 } } }] };
  });

  root.TS_DATA = {
    STATS: STATS, CONTENT: CONTENT, CATS: CATS, GEAR: GEAR, GEAR_BONUS: GEAR_BONUS, ROOM_BONUS: ROOM_BONUS, ROOM_REST: ROOM_REST,
    STAFF_COST: STAFF_COST, STAFF_Q: STAFF_Q, SKILLS: SKILLS, MANAGERS: MANAGERS, PINS: PINS, TRAITS: TRAITS, CHARS: CHARS, NPCS: NPCS, MILESTONES: MILESTONES, ENDINGS: ENDINGS, EPITHETS: EPITHETS,
    FILL: FILL, TITLES: TITLES, THUMB: THUMB, NICKS: NICKS, COMMENTS: COMMENTS, EVENTS: EVENTS, FORCED: FORCED,
    TERMS: TERMS, SCHOOL_ACTS: SCHOOL_ACTS, SCHOOL_EVENTS: SCHOOL_EVENTS, COMPANIES: COMPANIES,
    PLATFORMS: PLATFORMS, AVATARS: AVATARS, GAMES: GAMES, TIER_NAMES: TIER_NAMES, TIERS: TIERS, TOURNEYS: TOURNEYS, CUP_FOES: CUP_FOES, MAXSTAT: MAXSTAT
  };
})(typeof window !== 'undefined' ? window : globalThis);
