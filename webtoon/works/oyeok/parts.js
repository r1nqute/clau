/* 「세계는 오역되었다」에만 쓰는 원고 부품 */
(function () {
  const { T, DRAW, esc } = STRIP, r1 = n => Math.round(n * 10) / 10;
  const def = () => {
    if (document.getElementById('oy-defs')) return;
    const d = document.createElement('div'); d.id = 'oy-defs'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute"><defs>
<linearGradient id="oys" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#dcebf8"/><stop offset=".75" stop-color="#a9c4dc"/><stop offset="1" stop-color="#eef7ff"/></linearGradient>
<radialGradient id="oyg"><stop offset="0" stop-color="#cfe8ff" stop-opacity=".55"/><stop offset=".5" stop-color="#8fc3f2" stop-opacity=".2"/><stop offset="1" stop-color="#8fc3f2" stop-opacity="0"/></radialGradient>
<filter id="oyb" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter></defs></svg>`;
    document.body.append(d);
  };
  /* 하늘의 문양 하나. n: 몇 번째, size: 크기, move: 열한 번째 문양을 아주 느리게 움직인다 */
  DRAW.glyph = it => {
    def();
    const d = TOON.glyphs[it.n - 1], k = it.size / 200, fill = it.fill || 'url(#oys)';
    const anim = it.move && it.n === 11 ? `<animate attributeName="d" dur="${it.move === true ? 46 : it.move}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".4 0 .6 1;.4 0 .6 1" values="${d};${TOON.glyph11b};${d}"/>` : '';
    return `<g aria-label="하늘의 문양" transform="translate(${r1(it.x)} ${r1(it.y)}) rotate(${it.rot || 0}) scale(${k}) translate(-100 -100)"${it.op ? ` opacity="${it.op}"` : ''}>${it.glow === 0 ? '' : `<circle cx="100" cy="100" r="150" fill="url(#oyg)"/><path d="${d}" fill="#bfe0ff" filter="url(#oyb)" opacity=".9">${anim}</path>`}<path d="${d}" fill="${fill}">${anim}</path></g>`;
  };
  T.glyph = (x, y, n, size, o) => ({ k: 'glyph', x, y, n, size, ...o });

  /* 번역 메모리 일치도 막대. rows: [[퍼센트, 설명, 강조]] */
  DRAW.tm = it => {
    const w = it.w || 600, x0 = it.x - w / 2, rh = 92; let s = '', y = it.y;
    for (const [p, t, hot] of it.rows) {
      const c = hot ? '#e23a2c' : '#4a6fa5', bw = w * p / 100;
      s += `<rect x="${x0}" y="${y + 40}" width="${w}" height="20" rx="10" fill="${it.dark ? '#ffffff22' : '#e7ebf1'}"/><rect x="${x0}" y="${y + 40}" width="${r1(bw)}" height="20" rx="10" fill="${c}"/>`;
      s += DRAW.nar({ x: x0, y: y + 16, t: p + '%', font: 'num', size: hot ? 44 : 34, align: 'l', color: hot ? c : it.dark ? '#cfe0f5' : '#2a3a52' }) + DRAW.nar({ x: x0 + w, y: y + 16, t, size: 26, align: 'r', color: hot ? c : it.dark ? '#e8eef7' : '#22252c' });
      y += rh + (hot ? 10 : 0);
    }
    return s;
  };
  T.tm = (x, y, rows, o) => ({ k: 'tm', x, y, rows, ...o });

  /* 달력 두 장: 기한이 온 날과 오지 않은 날 */
  DRAW.due = it => {
    const page = (x, m, ok) => `<g transform="translate(${x} ${it.y})"><rect x="-120" y="0" width="240" height="250" rx="12" fill="#fff" stroke="#17181d" stroke-width="4"/><path d="M-118 62V14a12 12 0 0 1 12-12H106a12 12 0 0 1 12 12V62Z" fill="${ok ? '#e23a2c' : '#6f7988'}"/></g>` +
      DRAW.nar({ x, y: it.y + 33, t: m, font: 'shout', size: 30, color: '#fff' }) + DRAW.nar({ x, y: it.y + 140, t: '25', font: 'num', size: 108, color: ok ? '#17181d' : '#8791a0' }) + DRAW.nar({ x, y: it.y + 222, t: ok ? '지났다' : '아직', font: 'say', size: 25, color: ok ? '#d42f22' : '#5f6878' });
    return page(it.x - 155, '2월', 1) + page(it.x + 155, '3월', 0);
  };
  T.due = (x, y) => ({ k: 'due', x, y });

  /* 추심귀의 종이 얼굴에 번지는 글자 */
  DRAW.ink = it => {
    const s = DRAW.nar({ font: 'brush', size: 96, color: '#15151a', lh: 1.05, ...it });
    return `<g opacity="${it.op || .92}"><g filter="url(#oyi)">${s}</g>${s}</g>` + (document.getElementById('oy-ink') ? '' : (() => { const d = document.createElement('div'); d.id = 'oy-ink'; d.innerHTML = '<svg width="0" height="0" style="position:absolute"><defs><filter id="oyi" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs></svg>'; document.body.append(d); return ''; })());
  };
  T.ink = (x, y, t, o) => ({ k: 'ink', x, y, t, ...o });
})();
(function () {
  const { T, DRAW } = STRIP, r1 = n => Math.round(n * 10) / 10;
  /* 영어권의 잔고: 머리 위에 뜬 금빛 이삭과 익은 정도 */
  DRAW.ear = it => {
    const s = it.size || 1, grain = (x, y, a) => `<path d="M0 0C5 -6 5 -15 0 -21C-5 -15 -5 -6 0 0Z" transform="translate(${x} ${y}) rotate(${a})"/>`;
    let g = ''; for (let i = 0; i < 5; i++) g += grain(-3, 22 - i * 13, -34) + grain(3, 22 - i * 13, 34);
    return `<g class="${it.cls || 't-ear'}" transform="translate(${it.x} ${it.y}) scale(${s})"><ellipse cx="0" cy="0" rx="86" ry="56" fill="#ffcf5a" opacity=".2"/><g transform="translate(-34 0) rotate(8)" fill="#ffd45e" stroke="#6b4405" stroke-width="2.600" stroke-linejoin="round" paint-order="stroke"><path d="M0 52C2 30 1 10 0 -30" fill="none" stroke="#ffd45e" stroke-width="4"/>${g}${grain(0, -32, 0)}</g>` +
      DRAW.nar({ x: 0, y: 6, t: it.t, font: 'num', size: 36, align: 'l', color: '#ffe08a', halo: '#4a2f03', hw: 8, on: 'dark' }) + '</g>';
  };
  T.ear = (x, y, t, o) => ({ k: 'ear', x, y, t, ...o });

  /* 정부 공지 전광판 */
  DRAW.led = it => {
    const w = it.w || 600, h = it.h || 120, x0 = it.x - w / 2, y0 = it.y - h / 2;
    return `<rect x="${x0 - 10}" y="${y0 - 10}" width="${w + 20}" height="${h + 20}" rx="6" fill="#23262d"/><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#0c0e12"/>` + DRAW.nar({ x: it.x, y: it.y, t: it.t, font: 'win', size: it.size || 28, color: '#ffb44a', lh: 1.5 });
  };
  T.led = (x, y, t, o) => ({ k: 'led', x, y, t, ...o });

  /* 이수의 태블릿 화면: 시간마다 다시 그린 열한 번째 문양. rows: [[시각, 0~1]] */
  const mix = t => {
    const a = TOON.glyphs[10].match(/-?[\d.]+/g).map(Number), b = TOON.glyph11b.match(/-?[\d.]+/g).map(Number); let i = 0;
    return TOON.glyphs[10].replace(/-?[\d.]+/g, () => { const v = a[i] + (b[i] - a[i]) * t; i++; return r1(v); });
  };
  DRAW.tab = it => {
    const w = it.w || 600, h = it.h || 470, x0 = it.x - w / 2, y0 = it.y; let s = '';
    if (it.frame !== 0) s = `<rect x="${x0 - 26}" y="${y0 - 26}" width="${w + 52}" height="${h + 52}" rx="30" fill="#1b1d23"/><rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="6" fill="#fbf9f3"/>`;
    const n = it.rows.length, cols = it.cols || 2, cw = w / cols, ch = h / Math.ceil(n / cols);
    it.rows.forEach(([t, v], i) => {
      const cx = x0 + cw * (i % cols + .5), cy = y0 + ch * (Math.floor(i / cols) + .5) - 12, k = Math.min(cw, ch) / 200 * .62;
      s += `<g transform="translate(${r1(cx)} ${r1(cy)}) scale(${r1(k * 100) / 100}) translate(-100 -100)"><path d="${mix(v)}" fill="none" stroke="#2a2c33" stroke-width="5" stroke-linejoin="round"/></g>`;
      s += DRAW.nar({ x: cx, y: cy + ch * .39, t, font: 'hand', size: 28, color: '#d23a2c' });
      if (i < n - 1 && i % cols < cols - 1) s += `<path d="M${r1(cx + cw * .42)} ${r1(cy)}h${r1(cw * .16)}m-12 -9l12 9l-12 9" fill="none" stroke="#e23a2c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
    });
    return `<g${it.rot ? ` transform="rotate(${it.rot} ${it.x} ${it.y + h / 2})"` : ''}>${s}</g>`;
  };
  T.tab = (x, y, rows, o) => ({ k: 'tab', x, y, rows, ...o });

  /* 형광펜을 그은 종이. rows: 줄. *…* 안쪽에 형광펜이 간다 */
  DRAW.memo = it => {
    const w = it.w || 640, size = it.size || 30, lh = size * 2, L = it.rows, h = L.length * lh + 70, x0 = it.x - w / 2, y0 = it.y; const F = '"T Pen","T Say",cursive';
    const cv = document.createElement('canvas').getContext('2d'); cv.font = `${size * 1.3}px ${F}`; const mw = t => cv.measureText(t).width;
    let s = `<g transform="rotate(${it.rot || 0} ${it.x} ${y0 + h / 2})"><rect x="${x0 + 6}" y="${y0 + 8}" width="${w}" height="${h}" fill="#000" opacity=".16"/><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#fffef9" stroke="#d8d5ca" stroke-width="1.5"/>`;
    L.forEach((l, i) => {
      let x = x0 + 40; const y = y0 + 35 + lh * i + lh * .62;
      l.split('*').forEach((p, j) => { const pw = mw(p); if (j % 2) s += `<path d="M${r1(x - 4)} ${r1(y - size * .32)}h${r1(pw + 8)}" stroke="${it.hue || '#ffe94a'}" stroke-width="${size * 1.05}" opacity=".85"/>`; s += `<text x="${r1(x)}" y="${r1(y)}" font-size="${size * 1.3}" style="font-family:${F.replace(/"/g, '&quot;')}" fill="#1c1d22" xml:space="preserve">${p}</text>`; x += pw; });
    });
    return s + '</g>';
  };
  T.memo = (x, y, rows, o) => ({ k: 'memo', x, y, rows, ...o });
})();
(function () {
  const { T, DRAW } = STRIP;
  /* 끝까지 읽지 못한 손짓: 꺾쇠 안이 뭉개져 보인다 */
  DRAW.lost = it => {
    const w = it.w || 300, h = it.h || 84, { x, y } = it, l = x - w / 2, r = x + w / 2, q = 26, c = it.color || '#a59a98';
    if (!document.getElementById('oy-lost')) { const d = document.createElement('div'); d.id = 'oy-lost'; d.innerHTML = '<svg width="0" height="0" style="position:absolute"><defs><filter id="oyl" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="3.4"/></filter></defs></svg>'; document.body.append(d); }
    let g = ''; const n = it.n || 5, cw = (w - 40) / n;
    for (let i = 0; i < n; i++) { const cx = l + 20 + cw * (i + .5), k = cw * .3; g += `<path d="M${cx - k} ${y - 10 + (i % 2) * 6}q${k} -${14 - i % 3 * 4} ${k * 2} 0M${cx - k * .8} ${y + 4}h${k * 1.6}M${cx - k * .4 + i % 3 * 4} ${y - 16}v${32 - i % 2 * 8}M${cx - k} ${y + 16}q${k} ${10 - i % 2 * 18} ${k * 2} 0"/>`; }
    return `<g aria-label="읽지 못한 손짓"${it.rot ? ` transform="rotate(${it.rot} ${x} ${y})"` : ''} opacity="${it.op || .92}"><path d="M${l - q} ${y}L${l} ${y - h / 2}H${r}L${r + q} ${y}L${r} ${y + h / 2}H${l}Z" fill="#fffdf6" fill-opacity=".9"/><path d="M${l} ${y - h / 2}L${l - q} ${y}L${l} ${y + h / 2}M${r} ${y - h / 2}L${r + q} ${y}L${r} ${y + h / 2}" fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><g fill="none" stroke="#4a4644" stroke-width="5" stroke-linecap="round" filter="url(#oyl)">${g}</g></g>`;
  };
  T.lost = (x, y, o) => ({ k: 'lost', x, y, ...o });
})();
(function () {
  const { T, DRAW, esc } = STRIP;
  /* 메시지 입력 칸. 빈자리는 [ ] 로 적는다 */
  DRAW.typing = it => {
    const w = it.w || 620, L = String(it.t).split('|'), lh = 44, h = L.length * lh + 44, x0 = it.x - w / 2, y0 = it.y - h / 2, cv = document.createElement('canvas').getContext('2d'), F = '"T Say",sans-serif';
    cv.font = `28px ${F}`; let s = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="22" fill="#fff" stroke="#1a1c22" stroke-width="5"/>`, cx = 0, cy = 0;
    L.forEach((l, i) => {
      let x = x0 + 30; const y = y0 + 22 + lh * i + 32;
      l.split(/(\[ +\])/).forEach(p => {
        if (!p) return;
        if (p[0] === '[') { s += `<rect x="${x + 4}" y="${y - 29}" width="86" height="38" rx="6" fill="#ffe3df" stroke="#e23a2c" stroke-width="2.500" stroke-dasharray="6 5"/>`; x += 94; } else { s += `<text x="${x.toFixed(1)}" y="${y}" font-size="28" style="font-family:${esc(F)}" fill="#1d1f25" xml:space="preserve">${esc(p)}</text>`; x += cv.measureText(p).width; }
      }); cx = x; cy = y;
    });
    return s + (it.caret === 0 ? '' : `<rect class="t-caret" x="${(cx + 4).toFixed(1)}" y="${cy - 28}" width="3" height="34" fill="#e23a2c"/>`);
  };
  T.typing = (x, y, t, o) => ({ k: 'typing', x, y, t, ...o });

  /* 휴대폰 위쪽에 내려오는 속보 */
  DRAW.alert = it => {
    const w = it.w || 600, L = String(it.t).split('|'), h = 62 + L.length * 42 + 18, x0 = it.x - w / 2, y0 = it.y - h / 2;
    return `<rect x="${x0}" y="${y0 + 8}" width="${w}" height="${h}" rx="24" fill="#000" opacity=".25"/><rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="24" fill="#f4f5f8"/><rect x="${x0 + 24}" y="${y0 + 20}" width="64" height="30" rx="7" fill="#e23a2c"/>` +
      DRAW.nar({ x: x0 + 56, y: y0 + 35, t: it.label || '속보', font: 'shout', size: 20, color: '#fff' }) + DRAW.nar({ x: x0 + w - 24, y: y0 + 35, t: it.at || '', font: 'win', size: 19, color: '#566072', align: 'r' }) +
      DRAW.nar({ x: x0 + 26, y: y0 + 62 + L.length * 21, t: it.t, font: 'shout', size: 28, color: '#1b1e25', align: 'l', lh: 1.5 });
  };
  T.alert = (x, y, t, o) => ({ k: 'alert', x, y, t, ...o });
})();
