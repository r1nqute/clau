/* 각성 연대기 — 숙련: 능력을 쓸수록 숙련이 오르고, 단계마다 새 기술이 열린다
   ★1 기술1·기술2 · ★2 응용기 · ★3 비기 · ★4 개량(기술1·2가 '개'로 바뀐다) · ★5 극의(각성 전에도, 전투마다 한 번)
   숙련 경험은 전투에서 그 능력의 기술을 쓸 때 쌓이고, 수련·비급서·사건으로 단계를 바로 올릴 수도 있다. */
'use strict';

const MAS_MAX = 5;
const MAS_NEED = [0, 10, 16, 24, 32]; // 지금 단계 → 다음 단계에 드는 숙련 경험
const MAS_STEP = { 2: '응용기', 3: '비기', 4: '개량', 5: '극의' };
const MAS_STEP_D = {
  2: '능력을 다른 방식으로 쓰는 법을 깨친다',
  3: '그 능력만의 숨은 기술이 열린다',
  4: '기술 1·2가 더 세고 가벼워진다',
  5: '각성하지 않아도 전투마다 한 번 궁극의 기술을 쓴다'
};

// 원소마다 응용기(a)·비기(b) 후보: [이름, 효과]. 능력마다 이름으로 정해진 하나가 붙는다
const EL_TECH = {
  phys: {
    a: [['연환격', 'hits:3 crit+.2'], ['붕산격', 'brk@.5:2'], ['질풍 연타', 'hits:4'], ['급소 관통', 'pierce crit+.3']],
    b: [['파천 일격', 'brk:2 stun@.3'], ['무쌍 난무', 'hits:6 crit+.2'], ['산을 쪼개는 주먹', 'pierce brk@.5:2']]
  },
  fire: {
    a: [['홍련 난무', 'hits:3 burn@.5:2'], ['화룡 일섬', 'pierce burn@.4:2'], ['불꽃 발톱', 'bleed@.4:2 burn@.4:2'], ['열파 연탄', 'hits:2 burn@.6:3']],
    b: [['겁화 폭쇄', 'burn:3 brk@.5:2'], ['태양 핵 붕괴', 'burn:3 weak@.4:2'], ['업화의 관', 'burn:3 stun@.3']]
  },
  ice: {
    a: [['빙결 연창', 'hits:3 freeze@.2'], ['서리꽃', 'slow@.6:2 freeze@.15'], ['얼음 거울 베기', 'pierce slow@.5:2'], ['빙하 단층', 'brk@.4:2 freeze@.2']],
    b: [['영구 동토', 'freeze@.5 slow:2'], ['백야의 관', 'freeze@.45 weak@.5:2'], ['빙룡 강림', 'hits:2 freeze@.4 brk@.4:2']]
  },
  thunder: {
    a: [['뇌광 연섬', 'hits:3 stun@.15'], ['전격 쇄도', 'pierce stun@.2'], ['천둥 발구름', 'stun@.25 slow@.4:2'], ['자기장 폭발', 'brk@.4:2 stun@.15']],
    b: [['뇌신 강림', 'hits:2 stun@.4'], ['초전자 관통', 'true stun@.3'], ['천벌의 번개', 'stun@.35 brk@.5:2']]
  },
  water: {
    a: [['수룡 연격', 'hits:3 weak@.3:2'], ['물보라 칼날', 'bleed@.5:2'], ['역류', 'weak@.5:2 en+10'], ['고압 수류', 'pierce weak@.3:2']],
    b: [['해신의 분노', 'hits:2 weak@.5:2'], ['심해 수압', 'brk@.5:2 slow@.5:2'], ['소용돌이 감옥', 'stun@.3 weak@.4:2']]
  },
  wind: {
    a: [['진공 연참', 'hits:4 bleed@.3:2'], ['선풍각', 'hits:2 slow@.4:2'], ['바람 가르기', 'pierce bleed@.4:2'], ['돌풍 연격', 'hits:3 en+10']],
    b: [['천공 난무', 'hits:6 bleed@.4:2'], ['태풍의 눈', 'stun@.3 slow@.5:2'], ['폭풍 단두', 'exec bleed@.4:2']]
  },
  earth: {
    a: [['암석 연타', 'hits:3 brk@.3:2'], ['대지 가르기', 'brk@.5:2'], ['모래 폭풍', 'slow@.5:2 weak@.3:2'], ['강철 바위 주먹', 'pierce brk@.3:2']],
    b: [['지각 변동', 'brk:2 stun@.3'], ['산맥 낙하', 'giant brk@.5:2'], ['대지의 관', 'stun@.35 brk@.4:2']]
  },
  nature: {
    a: [['가시 채찍', 'hits:2 poison@.6:3'], ['포자 폭발', 'poison@.7:3 weak@.3:2'], ['뿌리 속박', 'slow@.6:2 poison@.4:2'], ['꽃잎 폭풍', 'hits:4 poison@.3:2']],
    b: [['고목의 심판', 'poison:4 brk@.4:2'], ['생명 흡수', 'drain:.4 poison@.5:3'], ['원시림 강림', 'hits:3 poison:3 slow@.4:2']]
  },
  light: {
    a: [['섬광 연사', 'hits:3 weak@.2:2'], ['정화의 창', 'pierce bane:dark'], ['빛의 칼날', 'crit+.3 weak@.3:2'], ['눈부신 일격', 'stun@.2 weak@.3:2']],
    b: [['천상의 단죄', 'true bane:dark'], ['광휘 폭발', 'hits:2 stun@.3 bane:dark'], ['일곱 빛줄기', 'hits:7 weak@.4:2']]
  },
  dark: {
    a: [['그림자 송곳', 'pierce curse@.4:2'], ['어둠 발톱', 'hits:3 bleed@.4:2'], ['공포의 손길', 'fear@.4:2 drain:.2'], ['검은 잔상', 'hits:2 weak@.4:2']],
    b: [['심연 개방', 'curse@.6:3 fear@.4:2'], ['그림자 삼키기', 'drain:.4 weak@.5:2'], ['영원한 밤', 'hits:3 curse@.5:3']]
  },
  mind: {
    a: [['정신 파쇄', 'weak@.5:2 seal@.2:1'], ['사념파', 'pierce fear@.3:2'], ['환각의 칼날', 'hits:2 fear@.4:2'], ['기억 절단', 'seal@.3:2']],
    b: [['정신 붕괴', 'stun@.35 fear@.5:2'], ['마음의 감옥', 'seal@.5:2 weak@.4:2'], ['사념 폭주', 'hits:3 true']]
  },
  space: {
    a: [['공간 절단', 'pierce hits:2'], ['차원 비틀기', 'slow@.5:2 brk@.3:2'], ['순간 이동 연격', 'hits:3 crit+.2'], ['중력 압살', 'brk@.5:2 slow@.4:2']],
    b: [['차원 붕괴', 'true brk@.5:2'], ['시간 역행 일격', 'hits:2 stun@.3'], ['특이점', 'giant brk:2']]
  },
  tech: {
    a: [['레이저 연사', 'hits:4'], ['전자기 펄스', 'stun@.25 seal@.2:1'], ['드릴 관통', 'pierce brk@.4:2'], ['나노 칼날', 'bleed@.5:2 hits:2']],
    b: [['궤도 포격', 'brk:2 stun@.25'], ['과부하 레일건', 'true pierce'], ['전술 프로토콜 오메가', 'hits:3 weak@.5:2 brk@.4:2']]
  },
  cosmic: {
    a: [['별똥별 연탄', 'hits:3 burn@.3:2'], ['성운 칼날', 'pierce weak@.3:2'], ['중력파', 'slow@.5:2 brk@.3:2'], ['별빛 폭발', 'stun@.2 burn@.3:2']],
    b: [['초신성', 'burn:3 brk:2'], ['블랙홀 낙하', 'giant slow@.6:2'], ['은하 붕괴', 'hits:5 weak@.5:2']]
  }
};
// ★4 개량 때 기술 1·2에 덧붙는 원소의 맛
const EL_PLUS = { phys: 'crit+.15', fire: 'burn@.3:2', ice: 'slow@.3:2', thunder: 'stun@.1', water: 'weak@.25:2', wind: 'bleed@.25:2', earth: 'brk@.25:2', nature: 'poison@.4:2', light: 'weak@.2:2', dark: 'curse@.25:2', mind: 'fear@.25:2', space: 'slow@.25:2', tech: 'brk@.25:2', cosmic: 'burn@.25:2' };

function hstr(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

// 능력 하나의 숙련 기술 묶음 (늘 같은 능력에는 같은 기술)
const MAS_CACHE = {};
function masTech(id) {
  if (MAS_CACHE[id]) return MAS_CACHE[id];
  const P = POWERS[id]; if (!P) return null;
  const T = EL_TECH[P.e] || EL_TECH.phys, h = hstr(id);
  // 능력이 따로 정해 둔 숙련 기술이 있으면 그것을 쓴다 (P.mx = { a, b })
  const own = P.mx || {};
  const base = Math.max(P.s1.m, P.s2.m, 1.4);
  const mk = (src, m, c) => { const [n, fx] = typeof src === 'string' ? src.split('|') : src; return { n, m: +m.toFixed(2), c, fx: fx || '' }; };
  const a = mk(own.a || T.a[h % T.a.length], base * .95, 30);
  const b = mk(own.b || T.b[(h >>> 3) % T.b.length], base * 1.35, 55);
  const ex = { n: `극의 · ${P.u.n}`, m: +(P.u.m * .85).toFixed(2), c: 40, fx: P.u.fx, ex: 1 };
  const up = s => {
    if (s.m <= 0) return Object.assign({}, s, { n: s.n + ' · 개', c: Math.max(0, s.c - 10) });
    const k = (EL_PLUS[P.e] || '').split(/[@:+]/)[0];
    const fx = k && !new RegExp('(^|\\s)' + k + '[@:+]').test(s.fx) ? (s.fx + ' ' + EL_PLUS[P.e]).trim() : s.fx;
    return { n: s.n + ' · 개', m: +(s.m * 1.2).toFixed(2), c: Math.max(5, s.c - 5), fx };
  };
  return (MAS_CACHE[id] = { a, b, ex, s1: up(P.s1), s2: up(P.s2) });
}

// 이 단계에서 새로 열리는 것의 이름
function masUnlockName(id, lv) {
  const X = masTech(id); if (!X) return '';
  return lv === 2 ? X.a.n : lv === 3 ? X.b.n : lv === 4 ? `${X.s1.n}, ${X.s2.n}` : lv === 5 ? X.ex.n : '';
}

// 숙련 경험을 더한다. 오른 단계마다 결과 칩을 돌려준다
function gainMas(p, n) {
  const chips = [];
  if (!p || n <= 0) return chips;
  p.mas = p.mas || 1; p.xp = (p.xp || 0) + n;
  while (p.mas < MAS_MAX && p.xp >= MAS_NEED[p.mas]) {
    p.xp -= MAS_NEED[p.mas]; p.mas++;
    chips.push(masChip(p.id, p.mas));
  }
  if (p.mas >= MAS_MAX) p.xp = 0;
  return chips;
}
function masChip(id, lv) {
  return { t: `${POWERS[id].n} 숙련 ★${lv} · ${MAS_STEP[lv]} 「${masUnlockName(id, lv)}」`, c: 'power', mas: lv };
}
// 단계를 바로 올린다 (수련·비급서·사건). 쌓인 경험은 그대로 둔다
function raiseMas(p, n) {
  const chips = [];
  for (let i = 0; i < n && (p.mas || 1) < MAS_MAX; i++) { p.mas = (p.mas || 1) + 1; chips.push(masChip(p.id, p.mas)); }
  if (p.mas >= MAS_MAX) p.xp = 0; else p.xp = Math.min(p.xp || 0, MAS_NEED[p.mas] - 1);
  return chips;
}
