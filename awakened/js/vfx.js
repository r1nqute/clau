/* 각성 연대기 — 공격 연출: 원소마다 다른 타격 효과
   VFX.hit(side, el, o): side 'e' 적이 맞음 · 'p' 내가 맞음. o = { crit, hits, weak, ult, big }
   VFX.status(side, k): 상태 이상이 걸릴 때 작은 효과
   그림은 화면에 잠깐 붙였다가 지운다. 움직임 줄이기 설정이면 아무것도 하지 않는다. */
'use strict';

const VFX = (() => {
  const R = (a, b) => a + Math.random() * (b - a);
  const RMo = () => typeof RM === 'function' && RM();
  const layer = side => document.getElementById(side === 'e' ? 'eFl' : 'pFl');

  function put(L, html, ms, cls, x, y, s, delay = 0) {
    const d = document.createElement('div');
    d.className = 'vfx ' + cls;
    d.style.left = x + '%'; d.style.top = y + '%';
    d.style.setProperty('--s', s.toFixed(2));
    if (delay) d.style.animationDelay = delay + 'ms';
    d.innerHTML = html;
    const go = () => { L.appendChild(d); setTimeout(() => d.remove(), ms); };
    if (delay) setTimeout(go, delay); else go();
  }
  // 흩어지는 입자
  function parts(n, c, o = {}) {
    let h = '';
    for (let i = 0; i < n; i++) {
      const a = ((o.a0 || 0) + (o.spread || 360) * (i / n) + R(-14, 14)) * Math.PI / 180;
      const d = R(o.d0 || 34, o.d1 || 86);
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d + (o.fall || 0);
      const w = R(o.s0 || 6, o.s1 || 12) * 1.25, hgt = o.long ? w * 2.6 : w;
      h += `<i class="vp ${o.k || ''}" style="--dx:${dx.toFixed(0)}px;--dy:${dy.toFixed(0)}px;--c:${c};--r:${(a * 180 / Math.PI + 90).toFixed(0)}deg;width:${w.toFixed(0)}px;height:${hgt.toFixed(0)}px;animation-delay:${R(0, o.delay || 50).toFixed(0)}ms"></i>`;
    }
    return h;
  }
  const svg = inner => `<svg class="vs" viewBox="-100 -100 200 200" aria-hidden="true">${inner}</svg>`;
  // 그어지는 선: 참격, 발톱, 번개
  const path1 = (d, c, w, cls, extra) => `<path class="${cls}" d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="100" ${extra}/>`;
  const line = (d, c, w, cls = 'dash', extra = '') => (w >= 5 ? path1(d, '#16151b', w + 5, cls + ' ink', extra) : '') + path1(d, c, w, cls, extra);
  const arc = (rot, c, w = 8, r = 78, cls = 'dash') => line(`M${-r} 12 Q0 ${-r * .55} ${r} 12`, c, w, cls, `transform="rotate(${rot.toFixed(0)})"`);
  const ring = (c, w, cls = 'ring', r = 40) => `<circle class="${cls}" r="${r}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
  const star = (n, r1, r2, c, cls = 'pop', stroke = '#16151b') => {
    let p = '';
    for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n - Math.PI / 2, r = i % 2 ? r2 : r1; p += `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)} `; }
    return `<polygon class="${cls}" points="${p}" fill="${c}" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/>`;
  };
  const glow = (c1, c2, r = 60, cls = 'pop') => { const id = 'g' + Math.random().toString(36).slice(2, 8); return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${c1}"/><stop offset=".75" stop-color="${c2}" stop-opacity=".55"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></radialGradient></defs><circle class="${cls}" r="${r}" fill="url(#${id})"/>`; };
  function bolt(x0, y0, x1, y1, seg = 6, j = 18) {
    let d = `M${x0} ${y0}`;
    for (let i = 1; i < seg; i++) { const t = i / seg; d += ` L${(x0 + (x1 - x0) * t + R(-j, j)).toFixed(0)} ${(y0 + (y1 - y0) * t + R(-j * .3, j * .3)).toFixed(0)}`; }
    return d + ` L${x1} ${y1}`;
  }
  function shards(n, c, len = 34) {
    let h = '';
    for (let i = 0; i < n; i++) {
      const a = 360 * i / n + R(-10, 10);
      h += `<g transform="rotate(${a.toFixed(0)})"><polygon class="shard" points="0,${-58 - len} 7,-56 0,-44 -7,-56" fill="${c}" stroke="#16151b" stroke-width="2.5" style="animation-delay:${R(0, 60).toFixed(0)}ms"/></g>`;
    }
    return h;
  }

  // 원소마다 한 번 맞는 그림. 돌려준 값: [html, 유지 시간]
  const EL = {
    phys: () => [svg(star(9, 62, 26, '#fff', 'pop') + arc(R(-40, -20), '#fff', 9) + arc(R(20, 40), '#ffe14d', 6)) + parts(9, '#ffe14d', { s0: 3, s1: 7 }), 520],
    fire: () => [svg(glow('#ffd34d', '#ff4a1a', 64) + ring('#ff7a2a', 7)) + parts(12, '#ff9a2a', { fall: -30, d0: 30, d1: 70, k: 'ember' }) + parts(6, '#ffe14d', { fall: -50, s0: 3, s1: 6, k: 'ember' }), 650],
    ice: () => [svg(shards(7, '#dff6ff') + ring('#9fe0ff', 5) + star(6, 26, 10, '#ffffff', 'pop', '#3aa0ff')) + parts(8, '#e8fbff', { s0: 3, s1: 6, k: 'spark' }), 620],
    thunder: () => { const b = bolt(R(-30, 30), -190, 0, 0); return [svg(line(b, '#ffe14d', 14, 'zap') + line(b, '#ffffff', 5, 'zap') + glow('#fff6a0', '#ffd400', 46) ) + parts(10, '#fff27a', { s0: 2, s1: 5, long: 1, k: 'spark' }), 560]; },
    water: () => [svg(ring('#3aa0ff', 8, 'ring') + ring('#bfe8ff', 4, 'ring r2', 30) + arc(R(-15, 15), '#7fd0ff', 10)) + parts(12, '#5ab8ff', { fall: 40, d0: 26, d1: 64, k: 'drop' }), 640],
    wind: () => [svg(arc(R(-50, -30), '#e6fff4', 6, 86) + arc(R(-10, 10), '#9ff0c8', 8, 90) + arc(R(25, 45), '#ffffff', 5, 80)) + parts(6, '#dfffee', { s0: 2, s1: 4, long: 1, d0: 50, d1: 100 }), 520],
    earth: () => [svg(line('M-80 40 L-30 22 L-12 48 L20 18 L46 44 L84 30', '#5a3a1c', 7) + star(7, 44, 20, '#c89a5a', 'pop')) + parts(10, '#8a6a3a', { fall: 30, s0: 6, s1: 12, k: 'rock' }) + parts(8, '#d8c09a', { fall: -10, s0: 8, s1: 14, k: 'dust' }), 680],
    nature: () => [svg(line('M-80 60 C-40 -20 20 40 70 -50', '#3aa04a', 8) + ring('#9fe05a', 5)) + parts(11, '#5ad06a', { k: 'leaf', s0: 7, s1: 11, d0: 40, d1: 90 }) + parts(5, '#ff9ad0', { k: 'leaf', s0: 5, s1: 8 }), 700],
    light: () => [svg(`<rect class="pillar" x="-22" y="-200" width="44" height="240" fill="#fff6c8"/>` + glow('#fff6a0', '#ffd84d', 58) + star(4, 40, 8, '#ffffff', 'pop', '#e2b84a')) + parts(8, '#fff3a0', { k: 'spark', s0: 4, s1: 7 }), 640],
    dark: () => [svg(`<g class="spin">${line('M-60 0 A60 60 0 0 1 60 0', '#6a2ad0', 9, 'dash')}${line('M50 20 A54 54 0 0 1 -40 36', '#2a1040', 9, 'dash')}${line('M-30 -46 A50 50 0 0 1 44 -24', '#b06aff', 5, 'dash')}</g>` + line('M-50 -60 L-10 60', '#b06aff', 6) + line('M-20 -66 L18 58', '#7a3ad8', 6) + line('M10 -62 L44 50', '#b06aff', 6)) + parts(8, '#7a3ad8', { d0: 50, d1: 20 }), 680],
    mind: () => [svg(ring('#ff7ad8', 6, 'ring') + ring('#c08aff', 5, 'ring r2', 30) + ring('#ffd0f4', 4, 'ring r3', 22)) + parts(6, '#ffb0ec', { k: 'spark', s0: 3, s1: 6 }), 700],
    space: () => [svg(`<ellipse class="portal" rx="70" ry="26" fill="#120a2e" stroke="#b8a6ff" stroke-width="6"/>` + line('M-90 -20 L90 -20', '#ffffff', 3, 'cut') + line('M-90 14 L90 14', '#8a7aff', 3, 'cut')) + parts(6, '#cfc4ff', { s0: 6, s1: 16, k: 'glitch', d0: 20, d1: 60 }), 640],
    tech: () => [svg(line('M-200 -60 L0 0', '#3df0ff', 5, 'beam') + line('M200 -40 L0 0', '#3df0ff', 5, 'beam') + line('M0 -200 L0 0', '#9ff8ff', 3, 'beam') + `<polygon class="pop" points="0,-34 30,-17 30,17 0,34 -30,17 -30,-17" fill="none" stroke="#3df0ff" stroke-width="6"/>`) + parts(9, '#9ff8ff', { s0: 3, s1: 5, k: 'spark' }), 560],
    cosmic: () => [svg(glow('#d8b8ff', '#5a3ad8', 66) + star(8, 58, 18, '#fff3c0', 'pop', '#5a3ad8') + ring('#ffd84d', 4)) + parts(10, '#fff3c0', { k: 'spark', s0: 3, s1: 7, d0: 50, d1: 110 }), 720]
  };
  // 적이 나를 칠 때: 붉은 발톱 자국과 충격
  const CLAW = () => [svg(line('M-70 -50 L-20 60', '#e5322d', 9) + line('M-35 -60 L15 55', '#e5322d', 9) + line('M0 -64 L48 46', '#e5322d', 9) + star(8, 40, 18, '#ffffff', 'pop')), 520];

  function hit(side, el, o = {}) {
    if (RMo()) return;
    const L = layer(side); if (!L) return;
    const make = side === 'p' ? CLAW : (EL[el] || EL.phys);
    const n = Math.min(4, Math.max(1, o.hits || 1));
    const base = side === 'p' ? .7 : (o.ult ? 2.1 : o.crit ? 1.35 : 1) * (o.big ? 1.25 : 1);
    for (let i = 0; i < n; i++) {
      const [h, ms] = make();
      const x = side === 'p' ? R(30, 70) : 50 + (n > 1 ? R(-18, 18) : R(-6, 6));
      const y = side === 'p' ? 50 : 46 + (n > 1 ? R(-14, 14) : R(-5, 5));
      put(L, h, ms, `el-${side === 'p' ? 'claw' : el}${o.crit ? ' crit' : ''}${o.ult ? ' ult' : ''}`, x, y, base * (n > 1 ? .82 : 1), i * 95);
    }
    if (o.crit || o.ult) put(L, '', 420, 'flashv', 50, 50, 1); // 화면 번쩍
    if (o.weak && side === 'e') put(L, svg(ring('#ffe14d', 6, 'ring')), 520, 'weakv', 50, 46, 1.5, 60);
  }

  // 상태 이상: 걸리는 순간 작은 그림
  const ST = {
    burn: () => parts(12, '#ff8a2a', { fall: -50, k: 'ember', s0: 8, s1: 14 }) + parts(6, '#ffe14d', { fall: -70, k: 'ember', s0: 5, s1: 9 }),
    freeze: () => svg(shards(6, '#dff6ff', 20)),
    stun: () => svg(`<g class="orbit"><g transform="translate(0 -30)">${star(5, 22, 9, '#ffe14d', '', '#16151b')}</g><g transform="translate(44 -10)">${star(5, 18, 7, '#ffe14d', '', '#16151b')}</g><g transform="translate(-44 -10)">${star(5, 18, 7, '#ffe14d', '', '#16151b')}</g></g>`),
    poison: () => parts(12, '#7ad04a', { fall: -40, k: 'drop', s0: 8, s1: 14 }),
    bleed: () => parts(10, '#c81e1e', { fall: 50, k: 'drop', s0: 7, s1: 12 }),
    curse: () => svg(ring('#7a3ad8', 5, 'ring') + ring('#2a1040', 4, 'ring r2', 30)),
    fear: () => svg(ring('#5a4a7a', 5, 'ring')),
    weak: () => parts(8, '#9a9aa8', { fall: 40, s0: 7, s1: 11 }),
    brk: () => svg(line('M-40 -30 L-6 0 L-30 30 M6 -36 L-6 0 L34 22', '#ffffff', 5)),
    slow: () => svg(ring('#7fb0ff', 4, 'ring')),
    seal: () => svg(`<rect class="pop" x="-34" y="-20" width="68" height="40" fill="none" stroke="#e2b84a" stroke-width="6"/>` + line('M-34 -20 L34 20 M34 -20 L-34 20', '#e2b84a', 4))
  };
  function status(side, k) {
    if (RMo() || !ST[k]) return;
    const L = layer(side); if (!L) return;
    put(L, ST[k](), 700, 'stv st-' + k, side === 'p' ? R(35, 65) : 50 + R(-10, 10), side === 'p' ? 45 : 40 + R(-8, 8), side === 'p' ? .6 : .85);
  }
  return { hit, status };
})();
