/* 「루트 온실」에만 쓰는 원고 부품: 마디 그림, 뿌리, 덮개, 그래프, 표, 풀이, 문제 칸, 이름표 */
(function () {
  const { T, DRAW, W, lines, measure } = STRIP, r1 = n => Math.round(n * 10) / 10;
  /* 어두운 온실 바탕과 밝은 종이 바탕의 색 */
  const C = {
    dark: { bg: '#0c1d1c', ink: '#f4f0e2', sub: '#b3c7bf', line: '#4f8374', pale: '#1b3a35', leaf: '#7fd6a3', ...MATH.HUE.dark },
    light: { bg: '#fbf6e8', ink: '#22302b', sub: '#5d6b64', line: '#9db3a6', pale: '#efe7d1', leaf: '#3f9a68', ...MATH.HUE.light }
  };
  const col = it => C[it.on === 'light' ? 'light' : 'dark'];
  const txt = (x, y, t, o = {}) => DRAW.nar({ x, y, t, font: 'say', size: 28, lh: 1.5, em: C[o.on === 'light' ? 'light' : 'dark'].g, ...o, on: o.on || 'dark' });
  const F = STRIP.F, wide = (t, size, font = 'say') => measure(t, size, F[font]);
  function defs() {
    if (document.getElementById('rt-defs')) return;
    const d = document.createElement('div'); d.id = 'rt-defs'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute"><defs>
<radialGradient id="rtb" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#ffeeb0"/><stop offset=".45" stop-color="#d9a441"/><stop offset="1" stop-color="#8a5a17"/></radialGradient>
<linearGradient id="rtp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3d68a"/><stop offset=".5" stop-color="#c9943a"/><stop offset="1" stop-color="#a06d22"/></linearGradient>
<radialGradient id="rtg"><stop offset="0" stop-color="#ffd873" stop-opacity=".55"/><stop offset="1" stop-color="#ffd873" stop-opacity="0"/></radialGradient>
<radialGradient id="rtu"><stop offset="0" stop-color="#7fbcff" stop-opacity=".55"/><stop offset="1" stop-color="#7fbcff" stop-opacity="0"/></radialGradient>
<radialGradient id="rtv"><stop offset="0" stop-color="#c890ff" stop-opacity=".5"/><stop offset="1" stop-color="#c890ff" stop-opacity="0"/></radialGradient>
<linearGradient id="rtj" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".3" stop-color="#fff" stop-opacity=".05"/><stop offset=".8" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>
<filter id="rtf" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter></defs></svg>`;
    document.body.append(d);
  }
  const GLOW = { g: 'rtg', b: 'rtu', v: 'rtv' };
  const leaf = (x, y, a, s, c) => `<path d="M0 0C${r1(s * .3)} ${r1(-s * .52)} ${r1(s * .9)} ${r1(-s * .46)} ${r1(s * 1.15)} ${r1(-s * .06)}C${r1(s * .76)} ${r1(s * .3)} ${r1(s * .3)} ${r1(s * .3)} 0 0Z" transform="translate(${r1(x)} ${r1(y)}) rotate(${a})" fill="${c}"/>`;

  /* 뿌리 하나. hue: g 양수, b 음수, v 허수(흐릿하게). t 를 적으면 아래에 이름표를 단다 */
  DRAW.root = it => {
    defs(); const c = col(it), h = it.hue || 'g', s = (it.size || 120) / 120, f = c[h], ghost = h === 'v';
    const body = `<path d="M0 -44C5 -26 -5 -8 2 12C6 26 -3 40 1 62M1 -14C-14 -4 -26 2 -34 20M0 2C16 8 24 18 30 34M-1 22C-12 30 -18 38 -20 54M2 32C12 38 17 46 18 60M-22 6C-32 6 -40 10 -46 18M20 14C32 14 38 18 44 26" fill="none" stroke="${f}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"${ghost ? ' stroke-dasharray="2 10"' : ''}/><path d="M0 -46C5 -26 -5 -8 2 12C6 26 -3 40 1 62" fill="none" stroke="${f}" stroke-width="${ghost ? 5 : 11}" stroke-linecap="round" opacity="${ghost ? .55 : 1}"/>`;
    return `<g${it.op ? ` opacity="${it.op}"` : ''}>` + (it.on === 'light' ? '' : `<circle cx="${it.x}" cy="${it.y}" r="${r1(86 * s)}" fill="url(#${GLOW[h]})"/>`) + `<g transform="translate(${it.x} ${it.y}) rotate(${it.rot || 0}) scale(${r1(s * 100) / 100})">${body}</g></g>` +
      (it.t ? txt(it.x, it.y + 98 * s + (it.ty || 0), it.t, { size: it.ts || 38, color: f, on: it.on }) : '');
  };
  T.root = (x, y, hue, t, o) => ({ k: 'root', x, y, hue, t, ...o });

  /* 유리 덮개 = 루트 기호. t 안에 든 것, lab 아래 이름, crack 금 간 덮개 */
  DRAW.jar = it => {
    defs(); const c = col(it), s = (it.size || 200) / 200, k = it.on === 'light' ? '#5f8f82' : '#d8f1e8';
    const dome = 'M-70 78V-26C-70 -74 -40 -100 0 -100S70 -74 70 -26V78Z';
    let g = `<path d="${dome}" fill="${it.on === 'light' ? '#dcebe4' : 'url(#rtj)'}" stroke="${k}" stroke-width="5" stroke-linejoin="round"/><path d="M-12 -101C-12 -118 12 -118 12 -101" fill="none" stroke="${k}" stroke-width="5"/><circle cy="-120" r="9" fill="${k}"/><path d="M-50 -18C-48 -52 -34 -70 -16 -78" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="6" stroke-linecap="round"/><rect x="-88" y="78" width="176" height="17" rx="6" fill="#8a5a2c"/><rect x="-88" y="78" width="176" height="6" rx="3" fill="#b98046"/>`;
    if (it.crack) g += `<path d="M26 -92L8 -58L30 -36L2 -8L22 18L4 44M8 -58L-22 -46M2 -8L-30 6M30 -36L56 -28" fill="none" stroke="${c.r}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
    let s1 = `<g transform="translate(${it.x} ${it.y}) scale(${r1(s * 100) / 100})">${g}</g>`;
    if (it.hue) s1 += DRAW.root({ x: it.x, y: it.y - (it.t ? 34 : 6) * s, hue: it.hue, size: (it.t ? 78 : 104) * s, on: it.on });
    if (it.t) s1 += txt(it.x, it.y + (it.hue ? 46 : 0) * s, it.t, { size: (it.ts || 40) * s, color: it.hue ? c[it.hue] : c.ink, on: it.on, halo: it.on === 'light' ? '#fff' : '#0c1d1c', hw: 7 });
    if (it.lab) s1 += txt(it.x, it.y + 128 * s, it.lab, { size: it.ls || 34, color: c.ink, on: it.on });
    return s1;
  };
  T.jar = (x, y, o) => ({ k: 'jar', x, y, ...o });

  /* 마디 그림: 씨앗 1 에서 시작해 마디마다 mul 을 곱해 자란다. vals: 아래에서 위로. (x, y) 는 씨앗 자리 */
  DRAW.stem = it => {
    defs(); const c = col(it), G = it.gap || 128, n = it.vals.length - 1, R = it.r || 40, { x, y } = it, f = c[it.hue || 'g'], sway = i => (i % 2 ? 1 : -1) * (i && i < n ? 9 : 0), P = it.vals.map((_, i) => [x + sway(i), y - i * G]); let s = '';
    if (it.soil !== 0) s += `<path d="M${x - (it.sw || 150)} ${y + 2}H${x + (it.sw || 150)}" stroke="${c.line}" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 11"/>`;
    for (let i = 0; i < n; i++) {
      const [a, b] = P[i], [e, d] = P[i + 1], m = (b + d) / 2; s += `<path d="M${a} ${b}C${a + 12} ${m + 16} ${e - 12} ${m - 16} ${e} ${d}" fill="none" stroke="${c.leaf}" stroke-width="10" stroke-linecap="round"/>` + leaf((a + e) / 2 - 3, m + 12, i % 2 ? 200 : -22, 34, c.leaf);
    }
    if (it.root) s += DRAW.root({ x, y: y + 92, hue: it.hue || 'g', size: 104, on: it.on }) + txt(x, y + 182, it.root, { size: 38, color: f, on: it.on });
    P.forEach(([a, b], i) => {
      const last = i === n, seed = i === 0; s += `<circle cx="${a}" cy="${b}" r="${last ? R + 7 : seed ? R - 3 : R}" fill="${last ? (it.on === 'light' ? '#fff3cf' : '#3d3413') : it.on === 'light' ? '#fff' : '#12302c'}" stroke="${last ? c.g : seed ? c.leaf : c.line}" stroke-width="${last ? 6 : 4}"/>` + txt(a, b, it.vals[i], { size: it.vs || (last ? 38 : 34), color: last ? c.g : c.ink, on: it.on });
      if (i < n) { const m = (b + P[i + 1][1]) / 2, t = '$×' + (it.mul || 'x') + '$', w = wide(t, 32) + 28; s += `<rect x="${r1(x + 44)}" y="${r1(m - 23)}" width="${r1(w)}" height="46" rx="23" fill="${it.on === 'light' ? '#fff' : '#0f2623'}" stroke="${f}" stroke-width="3"/>` + txt(x + 44 + w / 2, m, t, { size: 30, color: f, on: it.on }); }
    });
    if (it.side) it.side.forEach(([i, t]) => { s += txt(x - 66, P[i][1], t, { size: 26, color: c.sub, align: 'r', on: it.on }); });
    if (it.count) { const x1 = x + (it.cx || 160); s += `<path d="M${x1} ${y - 14}h14V${r1(P[n][1] + 14)}h-14" fill="none" stroke="${c.sub}" stroke-width="3.500" stroke-linejoin="round"/>` + txt(x1 + 30, (y + P[n][1]) / 2, it.count, { size: 28, color: c.ink, align: 'l', on: it.on }); }
    return s;
  };
  T.stem = (x, y, vals, o) => ({ k: 'stem', x, y, vals, ...o });

  /* 뒤집힘 그림: 음수를 곱할 때마다 땅 위아래를 오간다. vals: 값 글자, sg: 부호(+1/-1) */
  DRAW.flip = it => {
    defs(); const c = col(it), n = it.vals.length, w = it.w || 548, h = it.h || 116, x0 = it.x - w / 2, st = w / (n - 1), P = it.vals.map((_, i) => [x0 + st * i, it.y - it.sg[i] * h]); let s = '';
    s += `<rect x="${x0 - 66}" y="${it.y - h - 60}" width="${w + 132}" height="${h + 60}" fill="${c.g}" opacity=".07"/><rect x="${x0 - 66}" y="${it.y}" width="${w + 132}" height="${h + 60}" fill="${c.b}" opacity=".1"/><path d="M${x0 - 66} ${it.y}H${x0 + w + 66}" stroke="${c.line}" stroke-width="4"/>`;
    for (let i = 0; i < n - 1; i++) { const [a, b] = P[i], [e, d] = P[i + 1], a1 = Math.atan2(d - b, e - a), q = 52, ax = a + Math.cos(a1) * q, ay = b + Math.sin(a1) * q, bx = e - Math.cos(a1) * (q + 4), by = d - Math.sin(a1) * (q + 4), k = 13; s += `<path d="M${r1(ax)} ${r1(ay)}L${r1(bx)} ${r1(by)}M${r1(bx - k * Math.cos(a1 - .5))} ${r1(by - k * Math.sin(a1 - .5))}L${r1(bx)} ${r1(by)}L${r1(bx - k * Math.cos(a1 + .5))} ${r1(by - k * Math.sin(a1 + .5))}" fill="none" stroke="${c.sub}" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`; }
    P.forEach(([a, b], i) => { const up = it.sg[i] > 0, f = up ? c.g : c.b; s += `<circle cx="${r1(a)}" cy="${r1(b)}" r="43" fill="${it.on === 'light' ? '#fff' : '#12302c'}" stroke="${f}" stroke-width="5"/>` + txt(a, b, it.vals[i], { size: 34, color: f, on: it.on }); });
    s += txt(P[1][0], it.y - h - 26, '양수', { size: 25, color: c.g, on: it.on }) + txt(P[0][0], it.y + h + 26, '음수', { size: 25, color: c.b, on: it.on });
    if (it.mul) s += txt(it.x, it.y + h + 92, it.mul, { size: 28, color: c.sub, on: it.on });
    return s;
  };
  T.flip = (x, y, vals, sg, o) => ({ k: 'flip', x, y, vals, sg, ...o });

  /* 그래프. xr, yr 눈금 범위. fn: [{n, hue, w, dash, t, at}] 는 y=xⁿ. hl: [{v, t, hue}] 가로줄. pt: [{x, y, t, hue, drop, dx, dy}]. stems: 줄기로 세울 x 들 */
  let uid = 0;
  DRAW.plot = it => {
    defs(); const c = col(it), w = it.w || 600, h = it.h || 520, x0 = it.x - w / 2, y0 = it.y, [xa, xb] = it.xr, [ya, yb] = it.yr, X = v => x0 + (v - xa) / (xb - xa) * w, Y = v => y0 + h - (v - ya) / (yb - ya) * h, id = 'rtc' + ++uid;
    let s = `<clipPath id="${id}"><rect x="${x0}" y="${y0}" width="${w}" height="${h}"/></clipPath>`;
    if (it.box !== 0) s += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="10" fill="${it.on === 'light' ? '#fffdf6' : '#102723'}" stroke="${c.line}" stroke-width="2"/>`;
    if (it.zone) for (const [a, b, u] of it.zone) s += `<rect x="${r1(X(a))}" y="${y0}" width="${r1(X(b) - X(a))}" height="${h}" fill="${c[u]}" opacity=".12"/>`;
    const ah = (x, y, a) => `<path d="M${r1(x)} ${r1(y)}l${a ? '-7 13M' + r1(x) + ' ' + r1(y) + 'l7 13' : '-13 -7M' + r1(x) + ' ' + r1(y) + 'l-13 7'}" stroke="${c.sub}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M${x0 + 12} ${r1(Y(0))}H${x0 + w - 12}M${r1(X(0))} ${y0 + h - 12}V${y0 + 12}" stroke="${c.sub}" stroke-width="3"/>` + ah(x0 + w - 12, Y(0), 0) + ah(X(0), y0 + 12, 1); if (it.ax !== 0) s += txt(x0 + w - 24, Y(0) + 26, '$x$', { size: 27, color: c.sub, on: it.on }) + txt(X(0) + 24, y0 + 26, '$y$', { size: 27, color: c.sub, on: it.on });
    if (it.o !== 0 && it.ax !== 0) s += txt(X(0) - 18, Y(0) + 22, '$O$', { size: 25, color: c.sub, on: it.on });
    const f = (n, v) => typeof n === 'function' ? n(v) : Math.pow(v, n);
    s += `<g clip-path="url(#${id})">`;
    if (it.stems) for (const v of it.stems) { const n = it.fn[0].n, y = f(n, v), hu = v < 0 ? c.b : c.g; if (y > yb || y < ya) continue; s += `<path d="M${r1(X(v))} ${r1(Y(0))}V${r1(Y(y))}" stroke="${c.leaf}" stroke-width="5" stroke-linecap="round" opacity=".85"/><circle cx="${r1(X(v))}" cy="${r1(Y(y))}" r="6.500" fill="${hu}"/>`; }
    for (const g of it.fn || []) { let d = '', on = 0; for (let i = 0; i <= 240; i++) { const v = xa + (xb - xa) * i / 240, y = f(g.n, v); if (y > yb + (yb - ya) * .4 || y < ya - (yb - ya) * .4 || Number.isNaN(y)) { on = 0; continue; } d += (on ? 'L' : 'M') + r1(X(v)) + ' ' + r1(Y(y)); on = 1; } if (it.on !== 'light' && !g.dash) s += `<path d="${d}" fill="none" stroke="${c[g.hue || 'e']}" stroke-width="16" opacity=".16" stroke-linejoin="round"/>`; s += `<path d="${d}" fill="none" stroke="${c[g.hue || 'e']}" stroke-width="${g.w || 6}" stroke-linejoin="round"${g.dash ? ' stroke-dasharray="3 12" stroke-linecap="round"' : ''}/>`; }
    for (const l of it.hl || []) s += `<path d="M${x0} ${r1(Y(l.v))}H${x0 + w}" stroke="${c[l.hue || 'g']}" stroke-width="${l.w || 5}"${l.dash ? ' stroke-dasharray="12 9"' : ''}/>`;
    s += '</g>';
    for (const p of it.pt || []) { const hu = c[p.hue || 'g']; if (p.drop) s += `<path d="M${r1(X(p.x))} ${r1(Y(p.y))}V${r1(Y(0))}" stroke="${hu}" stroke-width="3.500" stroke-dasharray="4 9" stroke-linecap="round"/>`; s += `<circle cx="${r1(X(p.x))}" cy="${r1(Y(p.y))}" r="${p.r || 11}" fill="${hu}" stroke="${it.on === 'light' ? '#fff' : '#0c1d1c'}" stroke-width="4"/>`; if (p.t) s += txt(X(p.x) + (p.dx || 0), (p.drop ? Y(0) : Y(p.y)) + (p.dy === undefined ? (p.drop && p.y < 0 ? -30 : 30) : p.dy), p.t, { size: p.size || 30, color: hu, on: it.on, halo: it.on === 'light' ? '#fffdf6' : '#102723', hw: 8, align: p.al || 'm' }); }
    for (const g of it.fn || []) if (g.t) s += txt(X(g.at[0]) + (g.dx || 0), Y(g.at[1]) + (g.dy || 0), g.t, { size: g.size || 30, color: c[g.hue || 'e'], on: it.on, align: g.al || 'm', halo: it.on === 'light' ? '#fffdf6' : '#102723', hw: 8 });
    for (const l of it.hl || []) if (l.t) s += txt(l.lx !== undefined ? X(l.lx) : x0 + 20, Y(l.v) + (l.dy || -26), l.t, { size: 28, color: c[l.hue || 'g'], on: it.on, align: l.lx !== undefined ? 'm' : 'l', halo: it.on === 'light' ? '#fffdf6' : '#102723', hw: 8 });
    for (const q of it.lab || []) s += txt(X(q.x), Y(q.y), q.t, { size: q.size || 27, color: c[q.hue] || c.ink, on: it.on, align: q.al || 'm', halo: it.on === 'light' ? '#fffdf6' : '#102723', hw: 8 });
    return s;
  };
  T.plot = (x, y, o) => ({ k: 'plot', x, y, ...o });

  /* 표. cols: 칸 너비, rows: [[글…]], head: 첫 줄이 머리글, side: 첫 칸이 머리글. rh: 줄 높이(수나 배열) */
  DRAW.tbl = it => {
    const c = col(it), w = it.cols.reduce((a, b) => a + b, 0), x0 = it.x - w / 2, rh = i => Array.isArray(it.rh) ? it.rh[i] : it.rh || 84, H = it.rows.reduce((a, _, i) => a + rh(i), 0), sz = it.size || 29; let y = it.y, s = `<rect x="${x0}" y="${y}" width="${w}" height="${H}" rx="12" fill="${it.on === 'light' ? '#fffdf6' : '#102723'}" stroke="${c.line}" stroke-width="3"/>`;
    it.rows.forEach((r, i) => {
      let x = x0; const h = rh(i), hd = it.head && !i; if (hd) s += `<path d="M${x0 + 1.5} ${y + h}V${y + 12}a10.500 10.500 0 0 1 10.500 -10.500H${x0 + w - 12}a10.500 10.500 0 0 1 10.500 10.500V${y + h}Z" fill="${c.pale}"/>`;
      r.forEach((t, j) => { const cw = it.cols[j], sd = it.side && !j; if (t !== '') s += txt(x + cw / 2, y + h / 2, t, { size: hd || sd ? sz * .93 : sz, color: hd || sd ? (it.on === 'light' ? '#2f4a40' : '#d6e8df') : c.ink, on: it.on, lh: 1.46 }); x += cw; });
      y += h; if (i < it.rows.length - 1) s += `<path d="M${x0} ${y}H${x0 + w}" stroke="${c.line}" stroke-width="2"${hd ? '' : ' stroke-dasharray="3 7" stroke-linecap="round"'}/>`;
    });
    let x = x0; it.cols.slice(0, -1).forEach((cw, j) => { x += cw; s += `<path d="M${x} ${it.y}V${it.y + H}" stroke="${c.line}" stroke-width="2"${it.side && !j ? '' : ' stroke-dasharray="3 7" stroke-linecap="round"'}/>`; });
    return s;
  };
  T.tbl = (x, y, cols, rows, o) => ({ k: 'tbl', x, y, cols, rows, head: 1, ...o });

  /* 풀이: = 를 맞춰 줄을 쌓는다. rows: [왼쪽, 오른쪽, 곁말]. 왼쪽을 비우면 = 만 온다. 기호를 바꾸려면 넷째 칸에 적는다 */
  DRAW.eqs = it => {
    const c = col(it), sz = it.size || 34, lh = it.lh || 74; let s = '', y = it.y;
    it.rows.forEach(r => {
      const [a, b, n, op = '='] = r, h = r[4] || lh, cy = y + h / 2; if (a) s += txt(it.x - 14, cy, `$${a}$`, { size: sz, align: 'r', color: c.ink, on: it.on }); if (b) s += txt(it.x, cy, `$${op} ${b}$`, { size: sz, align: 'l', color: c.ink, on: it.on });
      if (n) s += txt(it.nx || 684, cy, n, { size: it.ns || 24, align: 'r', color: c.e, on: it.on, lh: 1.35 }); y += h;
    });
    return s;
  };
  T.eqs = (x, y, rows, o) => ({ k: 'eqs', x, y, rows, ...o });

  /* 놋쇠 이름표(나무에 매단 둥근 것)와 놋쇠판 */
  DRAW.brass = it => { defs(); const r = it.r || 46, { x, y } = it; return `<g transform="rotate(${it.rot || 0} ${x} ${y - r})"><path d="M${x} ${y - r + 10}V${y - r - (it.cord || 30)}" stroke="#d8c08a" stroke-width="3.500"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#rtb)" stroke="#5a3a0e" stroke-width="3.500"/><circle cx="${x}" cy="${y}" r="${r - 7}" fill="none" stroke="#5a3a0e" stroke-opacity=".45" stroke-width="2"/><circle cx="${x}" cy="${y - r + 11}" r="4.500" fill="#2b1a05"/>${it.t ? txt(x, y + 4, it.t, { size: it.size || 40, color: '#2b1a05', on: 'light' }) : ''}</g>`; };
  T.brass = (x, y, t, o) => ({ k: 'brass', x, y, t, ...o });
  DRAW.plate = it => { defs(); const L = lines(it.t), sz = it.size || 30, w = it.w || Math.max(...L.map(l => wide(l, sz, 'nar'))) + 76, h = it.h || L.length * sz * 1.62 + 44, x0 = it.x - w / 2, y0 = it.y - h / 2; return `<g transform="rotate(${it.rot || 0} ${it.x} ${it.y})"><rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(h)}" rx="10" fill="url(#rtp)" stroke="#4a2f0b" stroke-width="4"/><rect x="${r1(x0 + 9)}" y="${r1(y0 + 9)}" width="${r1(w - 18)}" height="${r1(h - 18)}" rx="5" fill="none" stroke="#4a2f0b" stroke-opacity=".5" stroke-width="2"/>${[[16, 16], [w - 16, 16], [16, h - 16], [w - 16, h - 16]].map(([a, b]) => `<circle cx="${r1(x0 + a)}" cy="${r1(y0 + b)}" r="4" fill="#4a2f0b"/>`).join('')}${DRAW.nar({ x: it.x, y: it.y, t: it.t, size: sz, color: '#2a1903', em: '#8c1f0c' })}</g>`; };
  T.plate = (x, y, t, o) => ({ k: 'plate', x, y, t, ...o });

  /* 작은 머리글. 칸의 이름을 알린다 */
  DRAW.head = it => { const c = col(it), sz = it.size || 34, w = wide(it.t, sz, 'shout'), x = it.x, y = it.y; return leaf(x - w / 2 - 20, y + 8, 205, 30, c.leaf) + leaf(x + w / 2 + 20, y + 8, -25, 30, c.leaf) + txt(x, y, it.t, { font: 'shout', size: sz, color: c.ink, on: it.on }) + (it.sub ? txt(x, y + 46, it.sub, { size: 25, color: c.sub, on: it.on }) : ''); };
  T.head = (x, y, t, o) => ({ k: 'head', x, y, t, ...o });
  /* 유리판: 설명을 얹는 어두운 판 */
  DRAW.pane = it => { const c = col(it); return `<rect x="${it.x - it.w / 2}" y="${it.y}" width="${it.w}" height="${it.h}" rx="16" fill="${it.fill || (it.on === 'light' ? '#fffdf6' : '#12302c')}" fill-opacity="${it.op || 1}" stroke="${it.edge || c.line}" stroke-width="3"/>`; };
  T.pane = (x, y, w, h, o) => ({ k: 'pane', x, y, w, h, ...o });
  /* 글 한 덩이(대사체). 표나 그림 곁의 설명에 쓴다 */
  DRAW.t = it => txt(it.x, it.y, it.t, { color: col(it).ink, ...it, on: it.on || 'dark', em: it.em || col(it).g });
  T.t = (x, y, t, o) => ({ k: 't', x, y, t, ...o });

  /* 알아낸 것: 이번에 알게 된 사실을 적는 카드 */
  DRAW.key = it => {
    defs(); const c = col(it), L = lines(it.t), sz = it.size || 36, w = it.w || 640, h = it.h || L.length * sz * 1.6 + 96, x0 = it.x - w / 2, y = it.y, lt = it.on === 'light', lab = it.lab || '알아낸 것', lw = wide(lab, 25, 'shout') + 64;
    return `<rect x="${x0}" y="${y}" width="${w}" height="${h}" rx="18" fill="${lt ? '#fffdf6' : '#143a34'}" stroke="${lt ? '#2f7a55' : '#93e6b4'}" stroke-width="4"/><rect x="${x0 + 9}" y="${y + 9}" width="${w - 18}" height="${h - 18}" rx="11" fill="none" stroke="${lt ? '#2f7a55' : '#93e6b4'}" stroke-opacity=".35" stroke-width="2"/><rect x="${r1(it.x - lw / 2)}" y="${y - 23}" width="${r1(lw)}" height="46" rx="23" fill="${lt ? '#2f7a55' : '#93e6b4'}"/>` +
      leaf(it.x - lw / 2 + 32, y + 7, 225, 19, lt ? '#fff' : '#0c1d1c') + txt(it.x + 10, y, lab, { font: 'shout', size: 25, color: lt ? '#fff' : '#0c1d1c' }) + txt(it.x, y + h / 2 + 8, it.t, { size: sz, color: c.ink, em: c.g, on: it.on, lh: it.lh || 1.6 });
  };
  T.key = (x, y, t, o) => ({ k: 'key', x, y, t, ...o });

  /* 두 가지 견주기. a, b: {t 제목, sub 설명, im: 그릴 것들(왼쪽 카드의 가운데가 0,0)} */
  DRAW.cmp = it => {
    const c = col(it), lt = it.on === 'light', w = 322, h = it.h || 420; let s = '';
    [[it.a, 191, it.ca || c.g], [it.b, 529, it.cb || c.e]].forEach(([d, x, u]) => {
      s += `<rect x="${x - w / 2}" y="${it.y}" width="${w}" height="${h}" rx="16" fill="${lt ? '#fffdf6' : '#12302c'}" stroke="${u}" stroke-width="4"/><path d="M${x - w / 2 + 2} ${it.y + 82}V${it.y + 16}a14 14 0 0 1 14 -14H${x + w / 2 - 16}a14 14 0 0 1 14 14V${it.y + 82}Z" fill="${u}" fill-opacity="${lt ? .14 : .2}"/>` + txt(x, it.y + 43, d.t, { font: 'shout', size: d.size || 34, color: c.ink, on: it.on });
      for (const m of d.im || []) s += DRAW[m.k]({ on: it.on, ...m, x: x + m.x, y: it.y + 82 + m.y });
      if (d.sub) s += txt(x, it.y + h - (d.sy || 46), d.sub, { size: d.ss || 27, color: c.ink, em: u, on: it.on, lh: 1.4 });
    });
    return s;
  };
  T.cmp = (y, a, b, o) => ({ k: 'cmp', y, a, b, ...o });

  /* 쪽지 시험지. qs: [{q, a 손글씨 답, x 틀림}] */
  DRAW.exam = it => {
    const w = it.w || 620, x0 = it.x - w / 2, y0 = it.y, h = it.h || 210 + it.qs.length * 168; let s = `<g transform="rotate(${it.rot || 0} ${it.x} ${y0 + h / 2})"><rect x="${x0 + 7}" y="${y0 + 10}" width="${w}" height="${h}" fill="#000" opacity=".13"/><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#fffef9" stroke="#c9c3b2" stroke-width="2"/>`;
    s += txt(x0 + 40, y0 + 56, it.head || '수학 쪽지 시험', { font: 'nar', size: 30, color: '#22252c', align: 'l' }) + txt(x0 + w - 40, y0 + 58, '이름  *한지수*', { font: 'nar', size: 25, color: '#22252c', em: '#22252c', align: 'r' }) + `<path d="M${x0 + 34} ${y0 + 92}H${x0 + w - 34}" stroke="#22252c" stroke-width="2.500"/>`;
    it.qs.forEach((q, i) => {
      const y = y0 + 144 + i * 168; s += txt(x0 + 44, y, `${i + 1}. ${q.q}`, { font: 'nar', size: 31, color: '#22252c', align: 'l' }) + DRAW.nar({ x: x0 + 96, y: y + 70, t: q.a, font: 'pen', size: 56, color: '#3d4350', align: 'l' });
      if (q.x) s += `<path d="M${x0 + 150} ${y - 46}C${x0 + 118} ${y + 6} ${x0 + 84} ${y + 62} ${x0 + 34} ${y + 112}" fill="none" stroke="#e0352a" stroke-width="7" stroke-linecap="round"/>`;
    });
    if (it.score) s += DRAW.nar({ x: x0 + w - 96, y: y0 + h - 78, t: it.score, font: 'pen', size: 92, color: '#e0352a' });
    return s + '</g>';
  };
  T.exam = (x, y, qs, o) => ({ k: 'exam', x, y, qs, ...o });

  /* 작업실 주문표 */
  DRAW.slip = it => {
    const L = lines(it.t), sz = it.size || 40, w = it.w || Math.max(...L.map(l => wide(l, sz, 'nar')), 200) + 90, h = L.length * sz * 1.4 + 104, x0 = it.x - w / 2, y0 = it.y;
    return `<g transform="rotate(${it.rot || 0} ${it.x} ${y0})"><rect x="${r1(x0 + 5)}" y="${y0 + 7}" width="${r1(w)}" height="${r1(h)}" fill="#000" opacity=".25"/><path d="M${r1(x0)} ${y0}H${r1(x0 + w)}V${r1(y0 + h - 8)}${Array.from({ length: Math.round(w / 20) }, (_, i) => `l${r1(-w / Math.round(w / 20) / 2)} 8l${r1(-w / Math.round(w / 20) / 2)} -8`).join('')}Z" fill="#fbf1d6" stroke="#b79a5c" stroke-width="2"/><circle cx="${it.x}" cy="${y0 + 16}" r="8" fill="#b23a2a"/>${txt(it.x, y0 + 50, it.lab || '주문표', { font: 'say', size: 22, color: '#7a5f2a' })}<path d="M${r1(x0 + 26)} ${y0 + 72}H${r1(x0 + w - 26)}" stroke="#c9ad6e" stroke-width="2" stroke-dasharray="5 6"/>${DRAW.nar({ x: it.x, y: y0 + 78 + L.length * sz * .7 + 2, t: it.t, size: sz, lh: 1.4, color: '#2b2412', em: '#a3261a' })}</g>`;
  };
  T.slip = (x, y, t, o) => ({ k: 'slip', x, y, t, ...o });

  /* 기호 뜯어보기: 큰 수식 하나와, 각 부분을 가리키는 말. calls: [{fx, fy 가리킬 곳(수식 가운데 기준), x, y, t, hue}] */
  DRAW.part = it => {
    const c = col(it), mw = MATH.width(it.m, it.size), sz = it.size; let s = MATH.svg(it.m, it.x - mw / 2, it.y, sz, { fill: c.ink });
    for (const p of it.calls) {
      const u = c[p.hue || 'g'], ax = it.x + p.fx, ay = it.y + p.fy, al = p.al || 'm', L = lines(p.t), z = p.size || 28, up = p.y < ay ? 1 : -1, ex = al === 'l' ? p.x - 12 : al === 'r' ? p.x + 12 : p.x, ey = al === 'm' ? p.y + up * (L.length * z * .7 + 8) : p.y;
      s += `<path d="M${r1(ax)} ${r1(ay)}L${r1(ex)} ${r1(ey)}" stroke="${u}" stroke-width="3.500" stroke-linecap="round"/><circle cx="${r1(ax)}" cy="${r1(ay)}" r="6" fill="${u}"/>` + txt(p.x, p.y, p.t, { size: z, color: u, em: u, on: it.on, align: al, lh: 1.4 });
    }
    return s;
  };
  T.part = (x, y, m, size, calls, o) => ({ k: 'part', x, y, m, size, calls, ...o });

  /* 되감기: 위에서 아래로 마디를 하나씩 되감는다. rows: [식, 값]. zero: 씨앗이 놓이는 줄. 그 아래는 땅속 */
  DRAW.rewind = it => {
    defs(); const c = col(it), G = it.gap || 170, x = it.x, y0 = it.y, n = it.rows.length, yz = y0 + it.zero * G; let s = '';
    s += `<rect x="0" y="${yz}" width="720" height="${(n - 1 - it.zero) * G + (it.tail || 110)}" fill="#1c1206"/><path d="M0 ${yz}H720" stroke="#8a6a3a" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round"/>`;
    it.rows.forEach((r, i) => {
      const y = y0 + i * G, seed = i === it.zero, under = i > it.zero, u = seed ? c.g : under ? c.b : c.leaf;
      if (i < n - 1) s += `<path d="M${x} ${y + 48}V${y + G - 60}" stroke="${under || seed ? '#7f6a45' : c.leaf}" stroke-width="${under || seed ? 6 : 10}" stroke-linecap="round"${under || seed ? ' stroke-dasharray="2 13"' : ''}/><path d="M${x - 13} ${y + G - 74}L${x} ${y + G - 58}L${x + 13} ${y + G - 74}" fill="none" stroke="${c.sub}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` + `<rect x="${x + 28}" y="${y + G / 2 - 24}" width="88" height="46" rx="23" fill="#0f2623" stroke="${c.sub}" stroke-width="3"/>` + txt(x + 72, y + G / 2 - 1, it.div || '$÷2$', { size: 29, color: c.ink, on: it.on });
      s += (seed ? `<circle cx="${x}" cy="${y}" r="92" fill="url(#rtg)"/>` : '') + `<circle cx="${x}" cy="${y}" r="${seed ? 52 : 46}" fill="${seed ? '#3d3413' : under ? '#10202f' : '#12302c'}" stroke="${u}" stroke-width="${seed ? 6 : 4}"/>` + txt(x, y, r[1], { size: r[2] || 38, color: seed ? c.g : c.ink, on: it.on }) + txt(x - 86, y, r[0], { size: 40, color: u, align: 'r', on: it.on, halo: seed && '#0c1d1c', hw: 16 });
      if (r[3]) s += txt(x + 86, y, r[3], { size: 26, color: c.sub, align: 'l', on: it.on, lh: 1.35 });
    });
    return s;
  };
  T.rewind = (x, y, rows, zero, o) => ({ k: 'rewind', x, y, rows, zero, ...o });

  /* 맞고 틀림 표시가 붙은 한 줄. ok 1 이면 동그라미, 0 이면 가위표 */
  DRAW.ox = it => { const c = col(it), u = it.ok ? c.e : c.r, x = it.mx || 92, y = it.y; return (it.ok ? `<circle cx="${x}" cy="${y}" r="24" fill="none" stroke="${u}" stroke-width="8"/>` : `<path d="M${x - 21} ${y - 21}L${x + 21} ${y + 21}M${x + 21} ${y - 21}L${x - 21} ${y + 21}" stroke="${u}" stroke-width="8" stroke-linecap="round"/>`) + txt(x + 56, y, it.t, { size: it.size || 36, align: 'l', color: c.ink, on: it.on, lh: 1.45 }) + (it.sub ? txt(x + 56, y + (it.sy || 56), it.sub, { size: it.ss || 26, align: 'l', color: c.sub, on: it.on, lh: 1.45 }) : ''); };
  T.ox = (y, ok, t, sub, o) => ({ k: 'ox', y, ok, t, sub, ...o });

  /* 직접 풀어 보는 칸. list: [{q 문제, a 답, qh, ah}]. 답은 김 서린 유리로 덮어 둔다 */
  T.quiz = (list, o = {}) => {
    const on = o.on || 'dark', c = C[on], it = [], veil = []; let y = 200;
    it.push(T.head(360, 84, o.t || '직접 캐 보기', { on, sub: o.sub || '답은 유리 뒤에 있어요. 먼저 풀고 눌러 보세요.' }));
    list.forEach((p, i) => {
      const Q = lines(p.q), A = lines(p.a), qh = p.qh || Q.length * 52, ah = (p.ah || A.length * 54 + 34) + 30, H = 40 + qh + 18 + ah + 20;
      it.push(T.pane(360, y, 656, H, { on }), T.raw(`<circle cx="74" cy="${y + 40 + 26}" r="23" fill="${on === 'light' ? '#2f7a55' : '#93e6b4'}"/>`), T.t(74, y + 40 + 25, String(i + 1), { size: 29, color: on === 'light' ? '#fff' : '#0c1d1c', on, font: 'shout' }), T.t(112, y + 40 + qh / 2, p.q, { size: p.qs || 31, align: 'l', on, lh: 52 / (p.qs || 31) }), T.t(360, y + 40 + qh + 18 + (ah - 30) / 2, p.a, { size: p.as || 29, on, lh: 54 / (p.as || 29), color: on === 'light' ? '#22302b' : '#f4f0e2' }));
      veil.push({ x: 58, y: y + 40 + qh + 18, w: 604, h: ah, on: on === 'light' ? 'light' : 0 }); y += H + 30;
    });
    return { h: y + 50, im: [], it, bg: o.bg || c.bg, veil };
  };
  /* 지수의 표본첩: 한 화의 정리. 왼쪽에 말린 식물이 붙은 종이 그림 위에, 오른쪽 여백에 적는다. rows: 글 덩이들('|' 줄바꿈) */
  DRAW.sheet = it => {
    const x = it.x, w = it.w; let y = it.y, s = '';
    s += `<rect x="${x - 14}" y="${y - 34}" width="${w}" height="104" fill="#fffdf4" stroke="#8a2f22" stroke-width="3"/><path d="M${x - 6} ${y + 10}H${x + w - 22}" stroke="#8a2f22" stroke-width="1.500"/>` + DRAW.nar({ x: x + w / 2 - 14, y: y - 11, t: `지수의 표본첩 ${it.no}`, font: 'say', size: 21, color: '#8a2f22' }) + DRAW.nar({ x: x + w / 2 - 14, y: y + 40, t: it.t, font: 'shout', size: it.ts || 34, color: '#26352d' });
    y += 118;
    for (const r of it.rows) { const L = lines(r), sz = it.size || 34, lh = 1.42; s += leaf(x - 8, y + sz * .62, -25, 22, '#5d8a5f'); s += DRAW.nar({ x: x + 26, y: y + L.length * sz * lh / 2, t: r, font: 'hand', size: sz, lh, align: 'l', color: '#2b3a31', em: '#a3361f' }); y += L.length * sz * lh + (it.pad || 26); }
    return s;
  };
  T.note = (img, no, t, rows, o = {}) => ({ h: 1052, im: [T.im(img, { h: 1052, ...o.im })], it: [{ k: 'sheet', x: o.x || 318, y: o.y || 120, w: o.w || 372, no, t, rows, ...o }], bg: '#f3ead2' });
  /* 위에 말할 자리를 둔 컷: 그림 위로 top 만큼 바탕을 잇고, 그림의 윗변을 그 바탕으로 스며들게 한다. 얹는 것의 자리는 이은 바탕까지 합쳐서 잰다 */
  T.scene = (s, h, top, it, o = {}) => ({ h: h + top, im: [T.im(s, { y: top, h, mask: o.fade === 0 ? '' : `linear-gradient(#0000,#000 ${r1((o.fade || 80) / h * 100)}%)`, ...o })], it: it || [], bg: o.bg || C.dark.bg });
  /* 바탕색이 바뀌는 자리 */
  T.fade = (h, a, b, it) => ({ h, im: [], it: it || [], bg: [a, b] });
  T.NIGHT = C.dark.bg; T.PAPER = C.light.bg;
})();
