// 선수 네 명. 능력치 0~100. 이름과 이력은 모두 지어낸 것이다.
export const CHARS = {
  shooter: { id: 'shooter', name: '한서준', en: 'HAN', no: 11, arm: 1.02, role: '슈팅', h: 191, tag: '핫핸드', desc: '공이 손을 떠나는 순간 이미 결과를 안다. 한 걸음만 비워 주면 끝.', special: '잠시 동안 퍼펙트 구간이 크게 넓어지고 먼 거리에서도 흔들리지 않는다.',
    s: { three: 95, mid: 93, layup: 72, dunk: 40, handle: 74, speed: 75, accel: 76, steal: 60, block: 42, reb: 46, str: 54, vert: 66, def: 60, stam: 82 }, col: ['#f3f1ea', '#1d2b52', '#e0602a'] },
  dribbler: { id: 'dribbler', name: '제이든 콜', en: 'COLE', no: 3, arm: 1.04, role: '드리블', h: 184, tag: '앵클 브레이커', desc: '낮고 빠르다. 수비수의 무게중심이 흔들리는 소리를 듣는다.', special: '크로스오버와 스텝백에 걸린 수비수가 균형을 잃고 넘어진다.',
    s: { three: 82, mid: 88, layup: 90, dunk: 30, handle: 97, speed: 93, accel: 96, steal: 87, block: 32, reb: 44, str: 54, vert: 66, def: 79, stam: 90 }, col: ['#14161a', '#17b6a7', '#f2f2f2'] },
  dunker: { id: 'dunker', name: '다리우스 웰스', en: 'WELLS', no: 8, arm: 1.07, role: '덩크', h: 201, tag: '포스터라이즈', desc: '림까지 두 걸음. 앞에 누가 있든 상관없다.', special: '먼 거리에서도 날아올라 막는 손 위로 내리꽂는다.',
    s: { three: 62, mid: 73, layup: 87, dunk: 97, handle: 74, speed: 85, accel: 83, steal: 58, block: 67, reb: 80, str: 79, vert: 97, def: 73, stam: 80 }, col: ['#8d1420', '#f4efe6', '#16171b'] },
  blocker: { id: 'blocker', name: '이반 코바치', en: 'KOVAC', no: 55, arm: 1.07, role: '블락', h: 213, tag: '철벽', desc: '그의 머리 위로 던진 공은 대부분 돌아오지 않는다.', special: '도약과 손 뻗기가 빨라지고 골밑 슛을 모조리 쳐낸다.',
    s: { three: 48, mid: 75, layup: 84, dunk: 88, handle: 60, speed: 72, accel: 71, steal: 50, block: 97, reb: 95, str: 96, vert: 78, def: 92, stam: 78 }, col: ['#12325e', '#cfe3f2', '#e8b23a'] },
};
export const ORDER = ['shooter', 'dribbler', 'dunker', 'blocker'];
