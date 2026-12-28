// Claude를 쓸 수 없을 때 쓰는 글: 보스 대사, 이벤트, 엔딩. 여기서도 내가 쓴 문장을 되도록 넣는다.
import { Rng, hash, josa, cut, len } from './util.js';
import { EL_KO, FOES } from './data.js';
import { written } from './run.js';

const pick = (run, key, list) => list[hash(run.seed + key) % list.length];
const short = (t, n = 18) => (len(t) > n ? cut(t, n - 1) + '…' : t);
const mine = (run, n = 0) => { const l = run.spells.filter((s) => s.text); return l.length ? l[(hash(run.seed + '문장') + n) % l.length] : { text: '불', name: '불', el: 'fire' }; };
// 따옴표로 묶고, 마지막 낱말의 받침에 맞는 토씨를 붙인다
const q = (t, pair, n = 24) => { const c = short(t, n), w = tail(t); return `"${c}"${pair ? josa(w, pair).slice(w.length) : ''}`; };
const jo = (w, pair) => josa(w, pair).slice(w.length);
const times = (n) => (n === 2 ? '두 번이나 ' : n === 3 ? '세 번이나 ' : n === 4 ? '네 번이나 ' : n > 4 ? n + '번이나 ' : '');
const tail = (t) => { const w = t.replace(/[.,!?…~]+/g, ' ').trim().split(/\s+/); return w[w.length - 1] || t; };

// ── 보스 대사: 들어설 때, 절반일 때, 쓰러질 때 ──────────────
export function bossLine(run, foe, when) {
  const s = mine(run, when === 'half' ? 1 : when === 'end' ? 2 : 0), t = tail(s.text), w = (run.banned[0] && run.banned[0].w) || '말', w2 = (run.banned[1] && run.banned[1].w) || '이름';
  if (foe === 'echo') return pick(run, '메아리' + when, {
    start: [`${short(s.text)}… ${t}… ${t}…`, `누구냐… 누구냐… 네가 먼저 말해라… 말해라…`, `들었다, 들었다. "${short(s.text)}" 이제 내 말이다… 말이다…`],
    half: [`더 크게… 더 크게… ${t}… ${t}…`, `네 목소리가 내 안에서 더 크다… 크다…`, `한 번 더 말해 봐… 말해 봐… ${t}…`],
    end: [`조용하다… 조용하다…`, `이제… 네 목소리만… 남는다…`, `${t}… … … 가라… 가라…`],
  }[when]);
  const n = run.banned[0] ? run.banned[0].n : 0;
  return pick(run, '왕' + when, {
    start: [`쉿. '${w}'${jo(w, '은/는')} 이제 내 것이다.`, `'${w}'. 너는 그 말을 ${times(n)}썼지. 맛있더구나.`, `말이 많은 손님이군. '${w}', '${w2}'… 전부 삼켰다.`],
    half: [`아직도 할 말이 남았느냐.`, `네 문장에는 네가 너무 많이 들어 있다.`, `그 입을 다물면 편해진다. 모두 그랬다.`],
    end: [`…그 말은… 어디서 배웠느냐.`, `목이… 메인다. 이렇게 많은 말이…`, `…쉿. 아니다. 말해라. 계속… 말해라.`],
  }[when]);
}

// ── 이벤트: 상황 하나, 고를 길 셋 ───────────────────────────
// 셋의 결은 늘 같다: 안전(회복), 도박(예산 또는 상처), 바치기(체력을 내고 예산)
export function eventTale(run, floor) {
  const c = run.deck[run.event && run.event.card] || written(run)[0] || { text: '불', name: '불', el: 'fire', words: ['불'] };
  const w = (c.words && c.words[0]) || c.name, T = c.text;
  const L = [
    { title: '벽에 걸린 문장', scene: `낯익은 글씨가 벽에 걸려 있다. ${q(T)} 네가 쓴 문장이다. 그런데 마지막 글자가 아직 젖어 있다. 누군가 뒤를 이어 쓰려다 그만둔 모양이다.`,
      choices: [['먹이 마를 때까지 곁에 앉아 쉰다', '젖은 글자가 마르는 소리를 들으며 숨을 골랐다.', ''], ['내가 뒤를 이어 쓴다', '획이 저절로 이어진다. 문장이 한 뼘 자랐다.', '붓이 미끄러졌다. 튄 먹물이 살을 파고든다.'], ['액자를 깨고 문장을 되찾는다', '유리에 손을 베였지만 문장은 돌아왔다.', '']] },
    { title: '주인 없는 필통', scene: `계단참에 필통이 떨어져 있다. 열어 보니 연필 대신 '${w}'라는 말이 웅크리고 있다. 너를 보고 조금 떤다.`,
      choices: [['필통째 품에 안고 잠깐 존다', '따뜻하다. 말에도 체온이 있었다.', ''], ['손바닥에 올려 본다', `'${w}'${jo(w, '이/가')} 네 손금을 따라 걸어 들어왔다.`, '놀란 말이 손가락을 물었다.'], ['내 온기를 나눠 준다', '손끝이 차가워진 만큼 말이 자랐다.', '']] },
    { title: '창밖의 도시', scene: `창밖으로 간판 없는 거리가 보인다. 누군가 유리에 입김을 불어 ${q(T, '이라고/라고')} 적는다. 글자가 금세 흐려진다.`,
      choices: [['커튼을 치고 눈을 붙인다', '아무도 부르지 않는 잠은 깊었다.', ''], ['흐려지기 전에 소리 내어 읽는다', '읽는 순간 유리가 울렸다. 문장이 또렷해졌다.', '유리가 먼저 깨졌다.'], ['유리에 손을 대고 덧쓴다', '손바닥이 얼어붙는 동안 글자는 선명해졌다.', '']] },
    { title: '말을 재는 저울', scene: `양팔 저울 하나가 놓여 있다. 한쪽에는 이미 네 주문 '${c.name}'${jo(c.name, '이/가')} 올라가 있고, 다른 쪽은 비어 있다. 저울은 기다린다.`,
      choices: [['저울을 두고 그늘에서 쉰다', '저울이 심심한 듯 삐걱거렸다.', ''], ['아무 말이나 올려 본다', '저울이 크게 기울었다. 주문이 무거워졌다.', '저울이 뒤집혀 정강이를 때렸다.'], ['피 한 방울을 올린다', '저울이 고개를 끄덕였다.', '']] },
    { title: '책장 속의 방', scene: `책 한 권을 뽑자 뒤에 작은 방이 있다. 방 안의 모든 물건에 ${q(T, '이라는/라는')} 꼬리표가 달려 있다. 네가 그 문장을 쓰던 밤과 닮은 방이다.`,
      choices: [['그 밤의 의자에 앉아 쉰다', '의자가 네 등을 기억하고 있었다.', ''], ['꼬리표를 하나 떼어 읽는다', '뒷면에 네가 지웠던 구절이 있었다. 다시 붙인다.', '꼬리표마다 바늘이 숨어 있었다.'], ['방 전체를 문장 속에 욱여넣는다', '팔이 저리도록 밀어 넣었다. 문장이 넓어졌다.', '']] },
    { title: '받아쓰기 시간', scene: `빈 교실에서 분필이 혼자 움직인다. ${q(T)} 받아쓰기 정답이 네 주문이다. 책상은 하나뿐이고, 의자는 네 쪽으로 빠져 있다.`,
      choices: [['엎드려 잔다', '아무도 깨우지 않는 수업이었다.', ''], ['눈을 감고 받아쓴다', '백 점. 분필이 별을 그려 주었다.', '틀렸다. 분필이 이마로 날아왔다.'], ['칠판 가득 백 번 쓴다', '손목이 붓는 만큼 문장이 단단해졌다.', '']] },
  ];
  const e = L[(hash(run.seed + ' 상황') + floor) % L.length];
  return { title: e.title, scene: e.scene, choices: ['safe', 'gamble', 'offer'].map((type, i) => ({ type, label: e.choices[i][0], good: e.choices[i][1], bad: e.choices[i][2] || e.choices[i][1] })) };
}

// ── 엔딩: 이번 판에 쓴 주문을 엮어서 ─────────────────────────
export function endingTale(run) {
  const R = run.result, r = new Rng(hash(run.id + '끝')), l = r.shuffle(run.spells.filter((s) => s.text)), a = l[0] || mine(run), b = l[1] || a, c = l[2] || b, foe = FOES[R.foe] ? FOES[R.foe].ko : '그림자';
  if (R.won) return `왕이 입을 벌리자 삼켰던 말들이 쏟아져 나왔다. 맨 먼저 나온 것은 ${q(a.text, '이었다/였다', 26)}. 간판이 제 이름을 되찾고, 창문마다 불이 켜졌다. 누군가 길 건너에서 ${q(b.text, '', 26)} 하고 외쳤고, 누군가는 처음으로 네 이름을 불렀다. 도시는 다시 시끄러워졌다. 탑 아래에는 네가 쓰다 만 문장 하나가 남아 있다. 아무도 그것을 지우지 않는다.`;
  return r.pick([
    `${R.floor}층에서 ${foe}${jo(foe, '이/가')} 너의 말을 덮었다. 그래도 탑은 전보다 조금 시끄럽다. 계단 어디쯤에서 ${q(a.text, '이/가', 26)} 아직 울리고 있다. 내려가는 길에 너는 ${q(b.text, '', 26)} 하고 중얼거린다. 다음에는 어떤 문장으로 문을 두드릴까.`,
    `먹이 다 떨어진 자리에서 너는 멈췄다. ${R.floor}층의 벽에는 ${q(a.text, '이라는/라는', 26)} 글씨가 남았다. ${foe}도 그것만은 지우지 못했다. 1층 문 앞에서 누군가 네 ${q(c.text, '을/를', 22)} 따라 읽고 있다. 탑은 무너지지 않았고, 네 문장도 그렇다.`,
  ]);
}
// 카드 평이 비었을 때
export const noteFor = (c) => [`${EL_KO[c.el]}의 결이 느껴진다.`, '먹이 고르게 스몄다.', '탑이 잠깐 귀를 기울였다.'][hash(c.text) % 3];
