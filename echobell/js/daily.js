'use strict';
// 오늘의 부탁: 하루 세 가지, 20분 안에 끝난다. 빠진 날의 보상은 3일치까지 쌓인다. 화력 보상은 없다.
const DAY = [
  ['kill', '몬스터 25마리에게서 잔향 거두기', 25, () => 1], ['beat', '박자에 맞춰 40번 공격하기', 40, () => 1], ['parry', '맞울림 5번 성공하기', 5, () => 1],
  ['enh', '모아에게 장비를 한 번 두드려 달라고 하기', 1, () => Object.values(S.eq).some(g => g && g.e < 10)], ['boss', '기억 재현 제단에서 보스 한 번 이기기', 1, () => S.q > Q.findIndex(q => q.t === 'boss')]];
const STAMPS = [[3, '의상 “새벽 달력”', () => gainCos(8)], [7, '칭호 “매일 울리는 종”', 0], [14, '의상 “무지개 종소리”', () => gainCos(9)], [30, '칭호 “백 번째 아침”', 0]];
const dayNo = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); };
const Daily = {
  // 날이 바뀌었으면 새 부탁 세 가지를 고른다. 어제까지 다 못 했으면 그날 몫이 얹힌다
  check() {
    if (!S || !S.flags) return null; const n = dayNo(); let d = S.daily; if (d && d.d === n) return d; const gap = d ? Math.max(1, n - d.d) : 1, left = d && !d.done ? d.x : 0, r = rng(n * 7919), L = DAY.map((q, i) => i).filter(i => DAY[i][3]()); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    S.daily = { d: n, x: Math.min(3, left + gap), q: L.slice(0, 3), n: [0, 0, 0], got: [0, 0, 0], done: 0 }; if (G.mode === 'play' && S.lv > 1) later(4, () => UI.toast(`오늘의 부탁이 도착했다 (${keyLabel(Input.keys.daily[0])})`, 'item')); this.dot(); return S.daily;
  },
  add(k) { const d = this.check(); if (!d) return; const i = d.q.findIndex(q => DAY[q][0] === k); if (i < 0 || d.n[i] >= DAY[d.q[i]][2]) return; if (++d.n[i] >= DAY[d.q[i]][2]) { UI.toast(`오늘의 부탁 완료 — 보상 받기 (${keyLabel(Input.keys.daily[0])})`, 'item'); Snd.fx('item'); this.dot(); } },
  prize() { const d = S.daily; return { gold: enhCost(S.lv) * 2 * d.x, exp: S.lv < 100 ? Math.round(needExp(S.lv) * .08 * d.x) : 0 }; },
  ready() { const d = S && S.daily; return d ? d.q.some((q, i) => !d.got[i] && d.n[i] >= DAY[q][2]) : false; },
  dot() { const b = document.querySelector('[data-w="daily"]'); if (b) b.classList.toggle('dot', this.ready()); },
  take(i) {
    const d = this.check(); if (!d || d.got[i] || d.n[i] < DAY[d.q[i]][2]) return; d.got[i] = 1; const p = this.prize(); S.gold += p.gold; Snd.fx('coin'); if (p.exp) gainExp(p.exp);
    if (d.got.every((g, i) => g || i >= d.q.length)) { d.done = 1; S.pot = Math.min(20, S.pot + 3 * d.x); S.stamp = (S.stamp || 0) + 1; Snd.fx('win'); FX.white(.5, '#fff2c0'); UI.toast(`부탁을 모두 들어주었다 — 물약 ${3 * d.x}병, 도장 하나`, 'item'); const st = STAMPS.find(s => s[0] === S.stamp); if (st) { if (st[2]) st[2](); else UI.toast(st[1] + ' 획득', 'item'); } } this.dot(); save();
  },
  html() {
    const d = this.check(), p = this.prize(), s = S.stamp || 0; return `<p>섬 사람들이 매일 아침 작은 부탁을 세 가지 적어 둔다. 빠진 날의 몫은 3일치까지 쌓인다.${d.x > 1 && !d.done ? ` <b>오늘은 ${d.x}일치를 한꺼번에 받는다.</b>` : ''}</p>${d.q.map((q, i) => { const D = DAY[q], ok = d.n[i] >= D[2]; return `<div class="row"><span class="g"><b>${D[1]}</b><small>${fmt(p.gold)}골드${p.exp ? ` · 경험치 ${fmt(p.exp)}` : ''}</small><span class="pg"><i style="width:${d.n[i] / D[2] * 100}%"></i></span></span><b>${d.n[i]} / ${D[2]}</b><button class="btn" data-d="${i}" ${ok && !d.got[i] ? '' : 'disabled'}>${d.got[i] ? '받았다' : '받기'}</button></div>`; }).join('')}<p>${d.done ? '오늘 부탁은 모두 끝났다. 내일 또 만나자.' : `세 가지를 다 하면 울림 물약 ${3 * d.x}병과 도장 하나를 더 받는다.`}</p><h3>모은 도장 ${s}개</h3><div class="stp">${STAMPS.map(t => `<div class="${s >= t[0] ? 'on' : ''}"><b>${t[0]}</b><small>${t[1]}</small></div>`).join('')}</div>`;
  },
};
