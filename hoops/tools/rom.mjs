// 팔 관절이 사람의 가동 범위를 벗어나는 순간 찾기: node tools/rom.mjs [경기 수] [초] [씨앗] [가장 심한 장면 수]
import { game } from './simlib.mjs'; import { angles, excess } from '../js/anim/rom.js';
const [, , N = '4', sec = '60', s0 = '1', top = '3'] = process.argv, K = ['shooter', 'dribbler', 'dunker', 'blocker'], T = { back: '어깨 뒤로', med: '어깨 안쪽', tau: '위팔 돌림', flex: '팔꿈치', pron: '아래팔 돌림', wflex: '손목 꺾임', dev: '손목 옆꺾임' }, G = {}, W = {}, OF = { n: 0, s: 0, m: 0 }; let n = 0, any = 0, mv = {};
for (let i = 0; i < +N; i++) {
  const seed = +s0 + i, a = K[seed % 4], b0 = K[(seed * 3 + 1 + Math.floor(seed / 4)) % 4], b = b0 === a ? K[(K.indexOf(a) + 1) % 4] : b0;
  game(a, b, { seed, la: 1 + seed % 3, lb: 1 + (seed + 1) % 3, max: +sec, rule: { target: 99 }, each: (m, f) => { for (const p of m.P) for (const k of 'LR') {
    const g = angles(p.rig, k), e = excess(g), c = p.act ? p.act.type + (p.act.style ? ':' + p.act.style : '') : p.has ? (p.hd.mode === 'hold' ? '잡기' : '드리블') : p.stealT >= 0 ? '스틸' : p.rg > .1 ? '공 줍기' : p.up > .1 ? '손 들기' : m.ballOwner ? '수비 자세' : '그 밖'; n++; mv[c] = (mv[c] || 0) + 1; let bad = false; if (g.flex > 25) { OF.n++; OF.s += Math.abs(g.off); OF.m += g.off; }
    for (const q in e) if (e[q] > 3) { const key = c + '|' + q, w = G[key] ||= { n: 0, s: 0, mx: 0, ex: '' }; w.n++; w.s += e[q]; if (e[q] > 8) bad = true; if (e[q] > w.mx) { w.mx = e[q]; w.ex = `${a}-${b} 씨앗 ${seed} f${f} 선수 ${p.id}${k} t${p.act ? p.act.t.toFixed(2) : '-'}`; } } if (bad) { any++; W[c] = (W[c] || 0) + 1; } } } });
}
console.log(`팔 ${n}번 가운데 8도 넘게 벗어난 것 ${(100 * any / n).toFixed(1)}%`); console.log(`뼈대 비틀림과 실제 굽힘 평면의 어긋남: 평균 ${(OF.m / OF.n).toFixed(1)}도, 크기 ${(OF.s / OF.n).toFixed(1)}도`); console.log('동작별: ' + Object.entries(W).sort((x, y) => y[1] - x[1]).map(([c, v]) => `${c} ${(100 * v / mv[c]).toFixed(0)}% (${v})`).join(', '));
for (const [k, g] of Object.entries(G).sort((x, y) => y[1].s - x[1].s).slice(0, 26)) { const [c, q] = k.split('|'); console.log(`  ${c} ${T[q]}: ${(100 * g.n / mv[c]).toFixed(0)}%, 평균 ${(g.s / g.n).toFixed(0)}도 최대 ${g.mx.toFixed(0)}도 (${g.ex})`); }
