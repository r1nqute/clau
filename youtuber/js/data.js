/* 떡상일지 — 숫자와 글 전부. 밸런스는 이 파일과 game.js 맨 위 TUNE에서 만진다. */
(function (root) {
  'use strict';

  var STATS = [
    { id: 'hp', name: '체력', color: '#ff7a59', desc: '최대 컨디션과 회복량이 오른다. 먹방·챌린지·운동의 기본기.' },
    { id: 'int', name: '지능', color: '#3f7cff', desc: '지식·리뷰·실험 콘텐츠. 저작권·해킹 같은 함정을 피하고 협찬 단가가 오른다.' },
    { id: 'talk', name: '화술', color: '#f5a524', desc: '라이브와 토크. 구독 전환율과 후원이 오르고, 해명할 때 말이 꼬이지 않는다.' },
    { id: 'agi', name: '순발력', color: '#12b5a6', desc: '게임·리액션. 트렌드를 빨리 타고 방송 사고를 웃음으로 넘긴다.' },
    { id: 'cre', name: '창의력', color: '#9b5cf6', desc: '기획과 썸네일. 떡상(알고리즘 간택) 확률과 클릭률이 오른다.' },
    { id: 'kind', name: '인성', color: '#ff5d8f', desc: '팬이 잘 떠나지 않는다. 논란이 덜 터지고, 터져도 덜 아프다.' }
  ];

  // w: 스탯 비중(합 1) / cost: 컨디션 / appeal: 조회수 배율 / conv: 구독 전환 배율 / tail: 다음 날부터 붙는 꼬리 조회수
  var CONTENT = [
    { id: 'chat', name: '저스트 채팅', icon: 'mic', cat: '토크', live: true, w: { talk: 0.65, kind: 0.35 }, cost: 14, appeal: 0.85, conv: 1.15, tail: 0.15, gear: 'mic', face: 'talk', desc: '시청자랑 수다 떨기. 화술이 전부다.' },
    { id: 'game', name: '게임 방송', icon: 'gamepad', cat: '게임', live: true, w: { agi: 0.6, talk: 0.4 }, cost: 18, appeal: 1.1, conv: 1.05, tail: 0.3, gear: 'pc', face: 'focus', desc: '손이 빠르면 하이라이트가, 입이 살면 클립이 나온다.' },
    { id: 'mukbang', name: '먹방', icon: 'bowl', cat: '먹방', w: { hp: 0.6, talk: 0.2, kind: 0.2 }, cost: 24, appeal: 1.1, conv: 1.0, tail: 0.35, gear: 'cam', face: 'eat', desc: '위장이 곧 장비다. 체력 소모가 크다.' },
    { id: 'vlog', name: '일상 브이로그', icon: 'camcorder', cat: '일상', w: { cre: 0.45, kind: 0.55 }, cost: 14, appeal: 0.8, conv: 1.3, tail: 0.3, gear: 'cam', face: 'smile', desc: '조회수는 잔잔해도 팬이 단단해진다.' },
    { id: 'shorts', name: '쇼츠', icon: 'phone', cat: '쇼츠', w: { cre: 0.6, agi: 0.4 }, cost: 8, appeal: 1.35, conv: 0.45, tail: 0.1, viral: 0.05, gear: 'pc', face: 'smile', desc: '싸고 빠르고 복불복. 구독으로는 잘 안 이어진다.' },
    { id: 'react', name: '리액션', icon: 'tablet', cat: '예능', w: { agi: 0.5, talk: 0.5 }, cost: 12, appeal: 0.95, conv: 0.9, tail: 0.25, risk: 'copyright', gear: 'pc', face: 'wow', desc: '남의 영상에 내 반응 얹기. 저작권을 조심.' },
    { id: 'study', name: '공부·지식', icon: 'book-red', cat: '지식', w: { int: 0.7, talk: 0.3 }, cost: 24, appeal: 0.9, conv: 1.35, tail: 0.8, need: { int: 12 }, gear: 'mic', face: 'talk', desc: '천천히 오래 간다. 검색으로 꾸준히 들어온다.' },
    { id: 'cook', name: '요리', icon: 'pot', cat: '요리', w: { cre: 0.5, int: 0.3, hp: 0.2 }, cost: 22, appeal: 1.05, conv: 1.1, tail: 0.5, need: { cre: 10 }, gear: 'cam', face: 'smile', desc: '레시피 영상은 저장각. 꼬리가 길다.' },
    { id: 'challenge', name: '챌린지·몰카', icon: 'cam-compact', cat: '예능', w: { hp: 0.4, agi: 0.3, cre: 0.3 }, cost: 34, appeal: 1.45, conv: 0.9, tail: 0.3, need: { hp: 12 }, risk: 'scandal', spread: 0.55, gear: 'cam', face: 'wow', desc: '크게 터지거나 크게 욕먹거나. 인성이 낮으면 위험.' },
    { id: 'cover', name: '노래 커버', icon: 'headphones', cat: '음악', w: { cre: 0.4, hp: 0.3, talk: 0.3 }, cost: 24, appeal: 1.1, conv: 1.1, tail: 0.6, need: { cre: 12 }, risk: 'copyright', gear: 'mic', face: 'happy', desc: '음색이 좋으면 반복 재생된다. 저작권 주의.' },
    { id: 'horror', name: '공포게임', icon: 'joystick', cat: '게임', live: true, w: { agi: 0.5, talk: 0.3, hp: 0.2 }, cost: 24, appeal: 1.35, conv: 1.05, tail: 0.3, need: { agi: 12 }, gear: 'pc', face: 'scared', desc: '비명이 곧 콘텐츠. 클립이 잘 나온다.' },
    { id: 'review', name: '리뷰·시사', icon: 'newspaper', cat: '지식', w: { int: 0.5, talk: 0.5 }, cost: 24, appeal: 1.15, conv: 1.15, tail: 0.5, need: { int: 15, talk: 12 }, risk: 'scandal', gear: 'mic', face: 'talk', desc: '정리 잘하면 신뢰가 쌓인다. 말 한마디로 논란도 난다.' },
    { id: 'science', name: '과학 실험', icon: 'flask', cat: '지식', w: { int: 0.5, cre: 0.5 }, cost: 30, appeal: 1.2, conv: 1.2, tail: 0.7, need: { int: 18, cre: 15 }, gear: 'cam', face: 'wow', desc: '보는 맛과 배우는 맛을 동시에.' },
    { id: 'fitness', name: '운동·홈트', icon: 'bottle', cat: '스포츠', w: { hp: 0.7, kind: 0.3 }, cost: 32, appeal: 1.0, conv: 1.25, tail: 0.6, need: { hp: 15 }, gear: 'cam', face: 'focus', desc: '따라 하는 사람이 많을수록 꼬리가 길다.' },
    { id: 'charity', name: '기부 방송', icon: 'firstaid', cat: '토크', live: true, w: { kind: 0.7, talk: 0.3 }, cost: 18, price: 100000, appeal: 0.75, conv: 1.6, tail: 0.2, mental: 10, need: { kind: 15 }, gear: 'mic', face: 'happy', desc: '후원금 전액 기부. 돈은 들지만 팬과 멘탈이 남는다.' },
    { id: 'travel', name: '여행 브이로그', icon: 'luggage', cat: '일상', w: { cre: 0.4, hp: 0.3, kind: 0.3 }, cost: 40, price: 300000, appeal: 1.35, conv: 1.2, tail: 0.5, mental: 8, need: { subs: 10000 }, gear: 'cam', face: 'happy', desc: '경비가 들지만 그림이 산다.' },
    { id: 'project', name: '대형 기획', icon: 'cam-cinema', cat: '기획', w: { cre: 0.4, int: 0.3, hp: 0.3 }, cost: 55, price: 1500000, appeal: 1.45, conv: 1.15, tail: 0.6, need: { cre: 25, int: 20 }, spread: 0.45, gear: 'cam', face: 'focus', desc: '제작비 백오십만 원. 한 방이 크다.' }
  ];

  var CATS = ['토크', '게임', '먹방', '일상', '쇼츠', '예능', '지식', '요리', '음악', '스포츠'];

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
    { id: 'owl', name: '올빼미', desc: '라이브 후원 +30%. 컨디션 회복 -10%' }
  ];

  // 캐릭터 그림: img/chars/<id>-<face>.webp , face = base | up | down
  var CHARS = [
    { id: 'hana', name: '하나', tag: '다정한 수다쟁이', hair: '#f49bb3', lines: ['오늘도 와 줬네? 고마워!', '구독자분들이랑 수다 떠는 게 제일 좋아.', '라면 먹을까 말까... 아니야 참자.', '썸네일 글씨체 바꿔 볼까?'] },
    { id: 'rin', name: '린', tag: '쿨한 게이머', hair: '#2b2d42', lines: ['...왔어? 한 판만 하고 갈게.', '이번 시즌 랭크는 무조건 올린다.', '키보드 축 바꿨어. 손맛 좋다.', '채팅 읽고 있어. 다 보여.'] },
    { id: 'yuna', name: '유나', tag: '차분한 지식인', hair: '#a7c7e7', lines: ['오늘 주제는 뭘로 할까요?', '자료 조사만 세 시간 했어요.', '틀린 정보는 바로 정정합니다.', '커피가 떨어졌네요...'] },
    { id: 'sora', name: '소라', tag: '에너지 폭발 먹방러', hair: '#ff9f43', lines: ['밥 먹었어? 나는 두 번 먹었어!', '오늘은 매운 거 간다!', '스쿼트 100개 하고 왔어!', '컨디션 최고! 뭐든 찍자!'] }
  ];

  // ── 다른 스트리머들 (합방 상대) ──
  // char가 있으면 그 캐릭터 그림이 얼굴로 나온다. 내가 고른 캐릭터는 다른 인물로 나오지 않는다.
  // k: 내 구독자 대비 체급(비슷하게 같이 큰다) / stat: 그 사람 주력 합방에서 판정하는 스탯 / go: 수락 버튼
  var NPCS = [
    { id: 'hana', char: 'hana', name: '하나', channel: '하나랑 수다', cat: '토크', k: 1.0, stat: 'talk', go: '수다 합방 콜!',
      offer: '"안녕하세요, 「하나랑 수다」 하나예요! 우리 같이 수다 합방 해요. 풀 썰이 산더미예요!"',
      again: '"지난번에 진짜 재밌었어! 우리 또 하자. 이번엔 밤새 토크 어때?"',
      ok: '두 시간 내내 웃음이 끊이지 않았다. 「하나랑 수다」 시청자들이 우르르 넘어왔다.',
      fail: '둘 다 말이 많아서 서로 말을 자꾸 끊었다. 채팅창: "한 명씩 말해 주세요 ㅋㅋ"' },
    { id: 'rin', char: 'rin', name: '린', channel: 'RIN', cat: '게임', k: 1.6, stat: 'agi', go: '랭크 듀오 간다',
      offer: '"...「RIN」 린이야. 랭크 듀오 할래? 못하면 버스 태워 줄게."',
      again: '"오늘 듀오 돼? ...딱히 기다린 건 아니고."',
      ok: '마지막 판, 둘이서 1대3 역전승. 하이라이트가 양쪽 채널에서 동시에 돌았다.',
      fail: '내가 계속 먼저 죽었다. 린이 조용히 말했다. "...괜찮아. 연습하자." 그 장면이 클립으로 박제됐다.' },
    { id: 'yuna', char: 'yuna', name: '유나', channel: '유나의 노트', cat: '지식', k: 0.8, stat: 'int', go: '토론에 나간다',
      offer: '"「유나의 노트」 유나입니다. 이번 주 이슈로 같이 토론 방송을 해 보면 어떨까요?"',
      again: '"지난번 토론 반응이 정말 좋았어요. 이번엔 다른 주제로 한 번 더 해요."',
      ok: '논리 대 논리. "이게 진짜 토론이지" 댓글이 쏟아졌다.',
      fail: '자료 조사가 모자랐다. "그건 사실이 아니에요." 유나의 정정이 세 번이나 나왔다.' },
    { id: 'sora', char: 'sora', name: '소라', channel: '소라는 배고파', cat: '먹방', k: 1.3, stat: 'hp', go: '먹방 대결 수락!',
      offer: '"안녕! 나 「소라는 배고파」 소라! 우리 먹방 대결 하자! 지는 사람이 계산하기!"',
      again: '"리매치다!! 이번엔 매운 걸로! 도망가기 없기!"',
      ok: '라면 열두 봉지 앞에서 끝까지 버텼다. 소라가 엄지를 번쩍 들었다.',
      fail: '세 그릇 만에 항복. 계산서는 내 몫이었다.', failMoney: -60000 },
    { id: 'lulu', icon: 'headphones', name: '루루', channel: '버튜버 루루', cat: '음악', k: 0.7, stat: 'cre', go: '듀엣 커버 콜',
      offer: '"버튜버 루루예요~ 우리 듀엣 커버 같이 불러요! 화음은 제가 맞출게요~"',
      again: '"듀엣 2탄 가요~ 이번엔 발라드로!"',
      ok: '화음이 생각보다 잘 맞았다. 듀엣 영상이 반복 재생되고 있다.',
      fail: '음이 반 키 엇나갔다. 루루 아바타가 웃음을 참느라 흔들렸다.' },
    { id: 'chef', icon: 'pot', name: '셰프킴', channel: '자취요리 셰프킴', cat: '요리', k: 0.9, stat: 'cre', go: '요리 대결 수락',
      offer: '"자취요리 셰프킴입니다. 남은 재료로 요리 대결 한번 하실래요? 심사는 시청자들이."',
      again: '"지난번 승부는 무효로 하죠. 재대결입니다."',
      ok: '김치 하나로 세 가지 요리를 만들었다. 셰프킴이 진지하게 레시피를 물어봤다.',
      fail: '달걀을 태웠다. 셰프킴이 말없이 프라이팬을 가져갔다.' },
    { id: 'gym', icon: 'bottle', name: '근육곰', channel: '근육곰의 홈트', cat: '스포츠', k: 0.6, stat: 'hp', go: '하체 루틴 도전',
      offer: '"근육곰입니다! 같이 하체 루틴 한번 해 봅시다! 끝까지 따라오면 인정!"',
      again: '"오늘 하체 하는 날입니다! 도망 금지!"',
      ok: '마지막 세트까지 따라갔다. "같이 운동했어요" 인증 댓글이 줄줄이 달렸다.',
      fail: '스쿼트 서른 개에서 주저앉았다. 근육곰이 업어서 소파에 눕혀 줬다.' },
    { id: 'mimi', icon: 'tablet', name: '밈밈', channel: '밈밈TV', cat: '예능', k: 1.2, stat: 'agi', go: '웃참 챌린지 콜',
      offer: '"밈밈TV 밈밈입니다!! 웃참 챌린지 합방 콜? 웃으면 벌칙!"',
      again: '"2차전 가자!! 이번엔 내가 안 웃는다!!"',
      ok: '서로 웃음을 참다가 동시에 터졌다. 그 장면이 그대로 밈이 됐다.',
      fail: '첫 판에 바로 웃어서 벌칙 풀코스. 얼굴에 밀가루를 뒤집어썼다.' },
    { id: 'gom', icon: 'bowl', name: '곰곰', channel: '먹방대장 곰곰', cat: '먹방', big: true, subs: 3200000, stat: 'talk' }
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
  var EPITHETS = { hp: '강철 체력', int: '지식 장인', talk: '토크의 신', agi: '피지컬 괴물', cre: '밈 제조기', kind: '국민 호감' };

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
    big: ['무인도 탈출', '방탈출 직접 만들기', '단편 영화', '구독자 오디션', '24시간 생방송']
  };
  var TITLES = {
    chat: ['오늘 진짜 별일 다 있었음 (수다)', '구독자랑 밸런스 게임 하기', '새벽 수다방, 아무 얘기나', '고민 상담 해 드립니다', 'TMI 대방출 Q&A'],
    game: ['{game} 랭크 {n}연승 도전', '구독자랑 {game} 내전 ㅋㅋㅋ', '{game} 처음 해 봤는데 재능 있는 듯?', '이 판은 진짜 레전드였다', '{game} 노데스 클리어 도전'],
    mukbang: ['{food} {n}인분 혼자 다 먹기', '편의점 신상 전부 먹어 봄', '맵기 {n}단계 {food} 도전', '{food} 먹방 (소리 주의)', '치팅데이 {food} 폭식'],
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
    project: ['[대형기획] 구독자 {n}0명과 {big}', '제작비 몰빵한 {big}', '한 달 준비한 {big}']
  };
  var THUMB = {
    chat: ['TMI 주의', '썰 풀이', 'Q&A'], game: ['역대급 판', '이게 되네?', '랭크 박살'], mukbang: ['10인분?!', '맵기 5단계', '완뚝'],
    vlog: ['갓생', '하루 순삭', '브이로그'], shorts: ['3초 컷', '이거 뭐야', '반전'], react: ['충격', '실화냐', '소름'],
    study: ['10분 정리', '총정리', '원리'], cook: ['황금 레시피', '자취 요리', '3천 원'], challenge: ['도전!', '몰카 ㅋㅋ', '24시간'],
    cover: ['음색 주의', '라이브', '커버'], horror: ['비명 주의', '새벽 3시', '소리 X'], review: ['솔직 리뷰', '사지 마세요', '정리'],
    science: ['따라 하지 마', '실험', '원리'], fitness: ['-5kg', '30일', '홈트'], charity: ['기부', '함께', '따뜻'],
    travel: ['여행', '맛집', '1박 2일'], project: ['대형 기획', '역대급', '한 달 준비']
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
    mukbang: ['보다가 배달 시킴', '위장 공유 좀', '먹는 소리 미쳤다'], vlog: ['브이로그 감성 좋다', '방 꾸민 거 예뻐요', '저도 저렇게 살고 싶다'],
    shorts: ['무한 반복 중', '쇼츠 장인', '마지막 반전 뭐야'], react: ['리액션 장인', '반응 보려고 봄', '같이 놀람'],
    study: ['학교 선생님보다 설명 잘함', '시험 전날 보는 중', '필기하면서 봤어요'], cook: ['따라 했는데 망함 ㅋㅋ', '간장 몇 숟갈이에요?', '레시피 저장'],
    challenge: ['다치지 마세요 ㅠㅠ', '이걸 진짜 하네', '다음 도전은 뭐예요?'], cover: ['음색 미쳤다', '원곡보다 좋아요', '음원 내 주세요'],
    horror: ['비명 때문에 볼륨 줄임', '나였으면 기절', '같이 소리 지름'], review: ['정리 깔끔하다', '광고 아니라서 믿음 감', '덕분에 안 샀어요'],
    science: ['과학 시간보다 재밌음', '집에서 하면 안 되겠죠?', '원리 설명 최고'], fitness: ['운동 자극 받고 갑니다', '보기만 해도 땀남', '같이 했어요!'],
    charity: ['마음 따뜻해지는 방송', '저도 조금 보탰어요', '이런 유튜버가 떠야 함'], travel: ['대리만족하고 갑니다', '여기 어디예요?', '저도 가고 싶다'],
    project: ['이건 방송국 퀄인데?', '제작비 얼마 들었어요?', '레전드 기획']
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
    { id: 'mention', tone: 'mid', title: '대형 유튜버의 언급', icon: 'bell', npc: 'gom',
      when: function (s) { return s.subs >= 1000; }, weight: function (s) { return s.trait === 'insider' ? 2 : 1; },
      text: '"요즘 이 채널 재밌더라? 다들 가서 봐 봐." 구독자 {npcsubs}명 {npc:이} 라이브 도중 이 채널 이름을 불렀다.',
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
    { id: 'mcn', tone: 'mid', title: 'MCN 영입 제안', icon: 'idcard', who: 'MCN 이사',
      when: function (s) { return s.subs >= 30000 && !s.flags.mcn; },
      text: '"장비는 저희가 지원해 드리고, 광고 수익은 7:3으로 나누죠." 대형 MCN에서 계약서를 내밀었다.',
      choices: [
        { label: '계약한다', ok: { text: '최신 장비가 도착했다. 대신 광고 수익의 30%는 회사 몫.', fx: { gearUp: 1, flag: 'mcn' } } },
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
    { id: 'bigcollab', tone: 'mid', title: '대형 유튜버의 초대', icon: 'cam-cinema', npc: 'gom',
      when: function (s) { return s.subs >= 20000 && !s.duo.gom; },
      text: '구독자 {npcsubs}명 {npc:이} 자기 채널 합방에 {name:을} 불렀다. "요즘 제일 재밌는 신인이라서요!"',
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
          fail: { text: '결국 같이 욕을 먹었다. 그래도 {npc:과}는 더 가까워졌다.', fx: { subsPct: -0.12, mental: -12, rel: 1, uncollab: 1 } } }] }
  ];

  // 따로 굴리는 사건: 뒷광고 폭로, 번아웃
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
        { label: '이틀 쉬겠다고 공지한다', ok: { text: '"푹 쉬고 오세요!" 응원 댓글이 달렸다.', fx: { skip: 2, mental: 10, energy: 80 } } }] }
  };

  root.TS_DATA = {
    STATS: STATS, CONTENT: CONTENT, CATS: CATS, GEAR: GEAR, GEAR_BONUS: GEAR_BONUS, ROOM_BONUS: ROOM_BONUS, ROOM_REST: ROOM_REST,
    STAFF_COST: STAFF_COST, STAFF_Q: STAFF_Q, SKILLS: SKILLS, MANAGERS: MANAGERS, PINS: PINS, TRAITS: TRAITS, CHARS: CHARS, NPCS: NPCS, MILESTONES: MILESTONES, ENDINGS: ENDINGS, EPITHETS: EPITHETS,
    FILL: FILL, TITLES: TITLES, THUMB: THUMB, NICKS: NICKS, COMMENTS: COMMENTS, EVENTS: EVENTS, FORCED: FORCED
  };
})(typeof window !== 'undefined' ? window : globalThis);
