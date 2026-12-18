/* 각성 연대기 — 그림 2: 배경(나라 랜드마크, 세계), 괴물, 우주적 존재, 장면 합성.
   장면은 400×300. 땅은 y=300 쪽, 빛은 왼쪽 위. 좌우대칭 괴물은 반쪽을 그리고 mir로 뒤집는다. */
'use strict';
const World = (() => {
  const { uid, INK, dk, lt, mix, hash, rng, f1, mir, lg, rg, P, OL, LN, C, star4, ec } = Art;
  const R = (x, y, w, h, fill, ex = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}"${ex}/>`;
  const E = (cx, cy, rx, ry, fill, ex = '') => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}"${ex}/>`;
  // 지역 좌표(원점=땅 가운데, 위가 음수) 경로를 옮기고 키운다.
  const tf = (d, x, y, s = 1, fx = 1) => { let i = 0; return d.replace(/-?\d*\.?\d+/g, n => (i++ % 2 === 0) ? String(f1(x + n * s * fx)) : String(f1(y + n * s))); };
  const M4 = d => mir(d, 400);

  /* ───────────── 공용 층 ───────────── */
  function sky(top, bot, mid) { const id = uid('sk'); return `<defs>${lg(id, mid ? [[0, top], [.62, mid], [1, bot]] : [[0, top], [1, bot]])}</defs>` + R(0, 0, 400, 300, `url(#${id})`); }
  function glow(x, y, r, col, op = .6) { const id = uid('gl'); return `<defs>${rg(id, [[0, col, op], [1, col, 0]])}</defs>` + C(x, y, r, `url(#${id})`); }
  function stars(r, n, col = '#ffffff', ymax = 190) {
    let s = '';
    for (let i = 0; i < n; i++) { const x = r() * 400, y = r() * ymax, z = r(); s += z > .94 ? P(star4(x, y, 2.4 + z * 3), col) : C(x, y, .5 + z * 1.1, col, ` opacity="${f1(.3 + z * .6)}"`); }
    return s;
  }
  function moon(x, y, r0, col = '#f4ecd2', bgc) {
    let s = glow(x, y, r0 * 3.2, col, .32) + C(x, y, r0, col);
    if (bgc) s += C(x + r0 * .42, y - r0 * .18, r0 * .9, bgc);
    else s += C(x - r0 * .3, y + r0 * .2, r0 * .22, dk(col, .14), ' opacity=".55"') + C(x + r0 * .32, y - r0 * .24, r0 * .14, dk(col, .14), ' opacity=".55"');
    return s;
  }
  function sun(x, y, r0, col = '#fff1b8', rays = 0) {
    let s = glow(x, y, r0 * 4, col, .5);
    for (let i = 0; i < rays; i++) { const a = i / rays * Math.PI * 2; s += P(`M${f1(x + Math.cos(a - .05) * r0 * 1.3)} ${f1(y + Math.sin(a - .05) * r0 * 1.3)} L${f1(x + Math.cos(a) * r0 * 3.2)} ${f1(y + Math.sin(a) * r0 * 3.2)} L${f1(x + Math.cos(a + .05) * r0 * 1.3)} ${f1(y + Math.sin(a + .05) * r0 * 1.3)} Z`, col, ' opacity=".5"'); }
    return s + C(x, y, r0, col);
  }
  function aurora(r, cols, y = 50) {
    let s = '';
    cols.forEach((c, i) => {
      const id = uid('au'), yy = y + i * 16; let d = `M-10 ${yy}`;
      for (let x = -10; x < 410; x += 42) d += ` Q${f1(x + 21)} ${f1(yy + (r() - .5) * 56)} ${f1(x + 42)} ${f1(yy + (r() - .5) * 22)}`;
      s += `<defs>${lg(id, [[0, c, 0], [.25, c, .55], [1, c, 0]])}</defs><path d="${d} L410 ${yy + 96} L-10 ${yy + 96} Z" fill="url(#${id})"/>`;
    });
    return s;
  }
  function cloud(x, y, s, col, sh) {
    const cs = [[0, 0, 20], [22, -10, 24], [46, -2, 19], [-20, 4, 15], [30, 8, 17], [8, 9, 16]], id = uid('cl');
    let a = '', b = '';
    for (const [dx, dy, rr] of cs) { a += C(x + dx * s, y + dy * s, rr * s + 2.2, INK); b += C(x + dx * s, y + dy * s, rr * s, col); }
    return a + b + `<defs><clipPath id="${id}">${b}</clipPath></defs><g clip-path="url(#${id})">${E(x + 20 * s, y + 22 * s, 60 * s, 16 * s, sh)}</g>`;
  }
  function clouds(r, n, y0, y1, col, sh, s0 = .7, s1 = 1.2) { let s = ''; for (let i = 0; i < n; i++) s += cloud(r() * 440 - 40, y0 + r() * (y1 - y0), s0 + r() * (s1 - s0), col, sh); return s; }
  function mist(y, col, op = .55, h = 70) { const id = uid('ms'); return `<defs>${lg(id, [[0, col, 0], [.5, col, op], [1, col, 0]])}</defs>` + R(-5, y - h / 2, 410, h, `url(#${id})`); }
  function ridge(r, y, amp, col, o = {}) {
    const st = o.step || 46; let d = `M-10 305 L-10 ${f1(y - amp * r() * .4)}`, x = -10; const pk = [];
    while (x < 410) { const nx = x + st * (.6 + r() * .8), px = x + (nx - x) * (.3 + r() * .4), py = y - amp * (.35 + r() * .65); d += ` L${f1(px)} ${f1(py)} L${f1(nx)} ${f1(y - amp * r() * (o.jag ?? .35))}`; pk.push([px, py]); x = nx; }
    d += ' L410 305 Z';
    let s = P(d, col, o.ol ? OL(o.ol) : '');
    if (o.snow) { const id = uid('rd'); let sn = ''; for (const [px, py] of pk) { const w = 16 + r() * 10; sn += P(`M${f1(px - w * 2)} ${f1(py + w * 2)} L${f1(px)} ${f1(py - 2)} L${f1(px + w * 2)} ${f1(py + w * 2)} L${f1(px + w * .7)} ${f1(py + w * .8)} L${f1(px + w * .2)} ${f1(py + w * 1.2)} L${f1(px - w * .4)} ${f1(py + w * .7)} L${f1(px - w)} ${f1(py + w * 1.1)} Z`, o.snow); } s += `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})">${sn}</g>`; }
    if (o.rim) s += LN(d.replace(/^M-10 305 L/, 'M').replace(/ L410 305 Z$/, ''), o.rim, 1.3, ' opacity=".7"');
    return s;
  }
  function hills(r, y, amp, col, n = 4, ex = '') { let d = `M-10 305 L-10 ${f1(y)}`; const st = 420 / n; for (let i = 0; i < n; i++) { const x0 = -10 + i * st; d += ` Q${f1(x0 + st / 2)} ${f1(y - amp * (.5 + r() * .8))} ${f1(x0 + st)} ${f1(y + (r() - .5) * amp * .3)}`; } return P(d + ' L410 305 Z', col, ex); }
  function skyline(r, y, col, o = {}) {
    let s = '', x = -6; const w0 = o.wmin || 16, w1 = o.wmax || 38, h0 = o.hmin || 26, h1 = o.hmax || 110;
    while (x < 406) {
      const w = w0 + r() * (w1 - w0), h = h0 + Math.pow(r(), 1.3) * (h1 - h0), t = y - h, v = r();
      let d = `M${f1(x)} 305 L${f1(x)} ${f1(t)} L${f1(x + w)} ${f1(t)} L${f1(x + w)} 305 Z`;
      if (v < .18) d += ` M${f1(x + w / 2 - 1.2)} ${f1(t)} L${f1(x + w / 2 + 1.2)} ${f1(t)} L${f1(x + w / 2)} ${f1(t - 10 - r() * 16)} Z`;
      else if (v < .34) d += ` M${f1(x + w * .2)} ${f1(t)} L${f1(x + w * .2)} ${f1(t - 7)} L${f1(x + w * .8)} ${f1(t - 7)} L${f1(x + w * .8)} ${f1(t)} Z`;
      else if (v < .42) d += ` M${f1(x)} ${f1(t)} L${f1(x + w / 2)} ${f1(t - w * .5)} L${f1(x + w)} ${f1(t)} Z`;
      s += P(d, col);
      if (o.win) for (let yy = t + 5; yy < 300; yy += 9) for (let xx = x + 3; xx < x + w - 4; xx += 6) if (r() < (o.lit || .16)) s += R(xx, yy, 2.4, 3.6, o.win, ' opacity=".9"');
      x += w + r() * 3 - .5;
    }
    return s;
  }
  function sea(r, y, top, bot, line, n = 26) {
    const id = uid('se'); let s = `<defs>${lg(id, [[0, top], [1, bot]])}</defs>` + R(-5, y, 410, 305 - y, `url(#${id})`);
    for (let i = 0; i < n; i++) { const yy = y + 3 + Math.pow(r(), 1.5) * (300 - y), w = 10 + (yy - y) * .6 * r(), x = r() * 400; s += LN(`M${f1(x)} ${f1(yy)} Q${f1(x + w / 2)} ${f1(yy - 2.4)} ${f1(x + w)} ${f1(yy)}`, line, f1(.8 + (yy - y) / 70), ' opacity=".55"'); }
    return s;
  }
  function pine(x, y, h, col) { const w = h * .34; return P(`M${f1(x)} ${f1(y - h)} L${f1(x + w * .55)} ${f1(y - h * .62)} L${f1(x + w * .3)} ${f1(y - h * .62)} L${f1(x + w * .8)} ${f1(y - h * .28)} L${f1(x + w * .45)} ${f1(y - h * .28)} L${f1(x + w)} ${f1(y)} L${f1(x - w)} ${f1(y)} L${f1(x - w * .45)} ${f1(y - h * .28)} L${f1(x - w * .8)} ${f1(y - h * .28)} L${f1(x - w * .3)} ${f1(y - h * .62)} L${f1(x - w * .55)} ${f1(y - h * .62)} Z`, col); }
  function pines(r, y, col, n, h0, h1) { let s = ''; for (let i = 0; i < n; i++) s += pine(r() * 430 - 15, y + r() * 10, h0 + r() * (h1 - h0), col); return s; }
  function tree(x, y, h, col, trunk) { const w = h * .45; return P(`M${f1(x - 3)} ${f1(y)} L${f1(x - 2)} ${f1(y - h * .5)} L${f1(x + 2)} ${f1(y - h * .5)} L${f1(x + 3)} ${f1(y)} Z`, trunk || dk(col, .3)) + C(x, y - h * .62, w * .55, col) + C(x - w * .4, y - h * .5, w * .4, col) + C(x + w * .42, y - h * .52, w * .42, col) + C(x + w * .1, y - h * .82, w * .4, col); }
  function trees(r, y, col, n, h0, h1) { let s = ''; for (let i = 0; i < n; i++) s += tree(r() * 430 - 15, y + r() * 10, h0 + r() * (h1 - h0), col); return s; }
  function palm(x, y, h, col, lean = 1) {
    const tx = x + 18 * lean, ty = y - h;
    let s = LN(`M${f1(x)} ${f1(y)} Q${f1(x + 2 * lean)} ${f1(y - h * .6)} ${f1(tx)} ${f1(ty)}`, col, 5);
    for (let i = 0; i < 6; i++) { const a = -Math.PI * (.05 + i * .18), ex = tx + Math.cos(a) * h * .5, ey = ty + Math.sin(a) * h * .25 + 12; s += P(`M${f1(tx)} ${f1(ty)} Q${f1((tx + ex) / 2)} ${f1(ty - 14)} ${f1(ex)} ${f1(ey)} Q${f1((tx + ex) / 2)} ${f1(ty - 4)} ${f1(tx)} ${f1(ty + 3)} Z`, col); }
    return s;
  }
  function parts(r, kind, col, n = 30) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = r() * 400, y = r() * 300, z = .4 + r() * .8;
      switch (kind) {
        case 'ember': s += C(x, y, 1.1 * z + .4, col, ` opacity="${f1(.5 + r() * .5)}"`); break;
        case 'snow': s += C(x, y, 1.5 * z, col, ` opacity="${f1(.45 + r() * .5)}"`); break;
        case 'petal': case 'leaf': s += E(x, y, 3.4 * z, 1.7 * z, col, ` transform="rotate(${f1(r() * 180)} ${f1(x)} ${f1(y)})" opacity=".85"`); break;
        case 'mote': s += C(x, y, 2.2 * z, col, ' opacity=".3"') + C(x, y, .8 * z, '#ffffff', ' opacity=".85"'); break;
        case 'rain': s += LN(`M${f1(x)} ${f1(y)} L${f1(x - 6)} ${f1(y + 18 * z)}`, col, .9, ' opacity=".5"'); break;
        case 'bubble': s += C(x, y, 2.6 * z, 'none', ` stroke="${col}" stroke-width=".9" opacity=".6"`); break;
        case 'spark': s += P(star4(x, y, 3 * z), col, ' opacity=".85"'); break;
        case 'sand': s += LN(`M${f1(x)} ${f1(y)} L${f1(x + 16 * z)} ${f1(y + 1)}`, col, .8, ' opacity=".5"'); break;
        case 'ash': s += R(x, y, 2 * z, 2 * z, col, ` opacity=".5" transform="rotate(${f1(r() * 90)} ${f1(x)} ${f1(y)})"`); break;
        case 'wisp': s += P(`M${f1(x)} ${f1(y)} Q${f1(x - 5 * z)} ${f1(y - 8 * z)} ${f1(x)} ${f1(y - 16 * z)} Q${f1(x + 5 * z)} ${f1(y - 8 * z)} ${f1(x)} ${f1(y)} Z`, col, ' opacity=".7"'); break;
      }
    }
    return s;
  }
  function focus(r, col = '#000', n = 64, inner = 120) {
    let s = '';
    for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, w = .007 + r() * .018, r1 = inner + r() * 70; s += P(`M${f1(200 + Math.cos(a - w) * 420)} ${f1(150 + Math.sin(a - w) * 420)} L${f1(200 + Math.cos(a) * r1)} ${f1(150 + Math.sin(a) * r1 * .72)} L${f1(200 + Math.cos(a + w) * 420)} ${f1(150 + Math.sin(a + w) * 420)} Z`, col, ' opacity=".75"'); }
    return s;
  }
  function finish(tone = .12) {
    const id = uid('fn');
    return `<defs>${rg(id + 'v', [[0, '#000', 0], [.6, '#000', 0], [1, '#000', .6]], .5, .5, .78)}<pattern id="${id}h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="2.5" cy="2.5" r="1.05" fill="#000"/></pattern>${lg(id + 't', [[0, '#fff', 0], [.55, '#fff', 0], [1, '#fff', 1]])}<mask id="${id}m"><rect width="400" height="300" fill="url(#${id}t)"/></mask></defs>` +
      (tone ? `<rect width="400" height="300" fill="url(#${id}h)" opacity="${tone}" mask="url(#${id}m)"/>` : '') + R(0, 0, 400, 300, `url(#${id}v)`);
  }
  function rays(x, y, col, n = 7, op = .22, spread = 1.2, len = 420) {
    let s = '';
    for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (i / (n - 1) - .5) * spread, w = .03 + (i % 3) * .015; s += P(`M${f1(x)} ${f1(y)} L${f1(x + Math.cos(a - w) * len)} ${f1(y + Math.sin(a - w) * len)} L${f1(x + Math.cos(a + w) * len)} ${f1(y + Math.sin(a + w) * len)} Z`, col, ` opacity="${op}"`); }
    return s;
  }
  function floor(y, col, line, n = 8) { let s = R(-5, y, 410, 305 - y, col); for (let i = 0; i <= n; i++) { const x = -200 + i * 800 / n; s += LN(`M200 ${f1(y)} L${f1(x)} 300`, line, 1, ' opacity=".35"'); } for (let k = 1; k < 5; k++) { const yy = y + (300 - y) * Math.pow(k / 5, 1.6); s += LN(`M0 ${f1(yy)} L400 ${f1(yy)}`, line, 1, ' opacity=".3"'); } return s; }
  function chain(x1, y1, x2, y2, n, col = '#8a8f98') {
    let s = '';
    for (let i = 0; i <= n; i++) { const t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * 18, a = Math.atan2(y2 - y1, x2 - x1) * 57.3 + (i % 2 ? 90 : 0); s += E(x, y, 9, 5, 'none', ` stroke="${INK}" stroke-width="6" transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})"`) + E(x, y, 9, 5, 'none', ` stroke="${col}" stroke-width="3" transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})"`); }
    return s;
  }
  function crack(r, x, y, len, col, w = 3) { let d = `M${f1(x)} ${f1(y)}`, cx = x, cy = y; for (let i = 0; i < 6; i++) { cx += (r() - .5) * len * .5; cy += len / 6; d += ` L${f1(cx)} ${f1(cy)}`; } return LN(d, col, w * 2.4, ' opacity=".35"') + LN(d, col, w) + LN(d, '#ffffff', w * .35); }

  /* ───────────── 랜드마크: 지역 좌표 실루엣 ───────────── */
  const LMK = {
    seoul: (x, y, s, c, l) => P(tf('M-96 0 Q-36 -44 0 -48 Q36 -46 104 0 Z', x, y, s), c) + P(tf('M-5 -46 L-3 -128 L3 -128 L5 -46 Z M-12 -126 L12 -126 L10 -146 L-10 -146 Z M-8 -146 L8 -146 L7 -152 L-7 -152 Z M-2 -152 L2 -152 L0 -204 Z', x, y, s), c) + P(tf('M-11 -137 L11 -137 L11 -133 L-11 -133 Z', x, y, s), l) + C(x, y - 204 * s, 1.8 * s, '#ff5a5a'),
    tokyo: (x, y, s, c, l) => P(tf('M-36 0 L-15 -72 L-9 -112 L-5 -152 L-2 -192 L0 -220 L2 -192 L5 -152 L9 -112 L15 -72 L36 0 L24 0 Q0 -60 -24 0 Z', x, y, s), c) + P(tf('M-17 -70 L17 -70 L16 -78 L-16 -78 Z M-9 -128 L9 -128 L8 -136 L-8 -136 Z', x, y, s), l) + LN(tf('M-15 -72 L9 -112 M15 -72 L-9 -112 M-9 -112 L5 -152 M9 -112 L-5 -152 M-5 -152 L2 -192 M5 -152 L-2 -192', x, y, s), l, 1.1, ' opacity=".7"'),
    torii: (x, y, s, c, l) => P(tf('M-32 0 L-28 -70 L-21 -70 L-24 0 Z M32 0 L28 -70 L21 -70 L24 0 Z M-40 -56 L40 -56 L40 -49 L-40 -49 Z M-46 -70 L46 -70 L46 -77 L-46 -77 Z', x, y, s), c) + P(tf('M-56 -80 Q0 -72 56 -80 L58 -89 Q0 -80 -58 -89 Z', x, y, s), l),
    gatecn: (x, y, s, c, l) => P(tf('M-118 0 L-110 -52 L110 -52 L118 0 Z M-84 -52 L-84 -80 L84 -80 L84 -52 Z M-112 -76 Q-60 -86 0 -88 Q60 -86 112 -76 L126 -68 Q100 -92 84 -98 L-84 -98 Q-100 -92 -126 -68 Z M-92 -96 Q-72 -104 -62 -124 L62 -124 Q72 -104 92 -96 Q50 -101 0 -101 Q-50 -101 -92 -96 Z M-62 -124 L62 -124 L60 -129 L-60 -129 Z', x, y, s), c) + P(tf('M-12 0 L-12 -24 Q0 -36 12 -24 L12 0 Z M-56 0 L-56 -20 Q-46 -30 -36 -20 L-36 0 Z M56 0 L56 -20 Q46 -30 36 -20 L36 0 Z', x, y, s), l) + LN(tf('M-70 -54 L-70 -78 M-46 -54 L-46 -78 M-22 -54 L-22 -78 M22 -54 L22 -78 M46 -54 L46 -78 M70 -54 L70 -78', x, y, s), l, 1.4, ' opacity=".6"'),
    liberty: (x, y, s, c, l) => P(tf('M-24 0 L-19 -42 L19 -42 L24 0 Z M-14 -42 L-12 -62 L12 -62 L14 -42 Z M-10 -62 Q-14 -92 -8 -118 L8 -118 Q12 -96 12 -62 Z M-6 -124 Q-6 -131 0 -131 Q6 -131 6 -124 Q6 -117 0 -117 Q-6 -117 -6 -124 Z M6 -112 L12 -152 L16 -152 L10 -110 Z M10 -152 L18 -152 L16 -159 L12 -159 Z M-8 -128 L-15 -137 L-5 -132 L-4 -142 L0 -133 L4 -142 L5 -132 L15 -137 L8 -128 Z M-8 -104 L-17 -95 L-12 -89 L-6 -96 Z', x, y, s), c) + P(tf('M14 -159 Q8 -167 14 -176 Q20 -167 14 -159 Z', x, y, s), l),
    bigben: (x, y, s, c, l) => P(tf('M-12 0 L-12 -140 L12 -140 L12 0 Z M-15 -140 L15 -140 L15 -171 L-15 -171 Z M-13 -171 L13 -171 L13 -187 L-13 -187 Z M-14 -187 L14 -187 L0 -236 Z M12 -62 L130 -62 L130 0 L12 0 Z', x, y, s), c) + P(tf('M-9 -155 Q-9 -164 0 -164 Q9 -164 9 -155 Q9 -146 0 -146 Q-9 -146 -9 -155 Z', x, y, s), l) + Array.from({ length: 9 }, (_, i) => P(tf(`M${16 + i * 13} -62 L${19 + i * 13} -74 L${22 + i * 13} -62 Z`, x, y, s), c)).join('') + Array.from({ length: 16 }, (_, i) => R(x + (18 + (i % 8) * 14) * s, y - (48 - Math.floor(i / 8) * 22) * s, 4 * s, 9 * s, l, ' opacity=".7"')).join(''),
    stave: (x, y, s, c, l) => P(tf('M-30 0 L-30 -30 L30 -30 L30 0 Z M-42 -28 L0 -54 L42 -28 Z M-22 -50 L22 -50 L22 -46 L-22 -46 Z M-30 -48 L0 -74 L30 -48 Z M-14 -70 L14 -70 L14 -66 L-14 -66 Z M-20 -70 L0 -96 L20 -70 Z M-6 -92 L0 -122 L6 -92 Z M-38 -30 Q-50 -40 -46 -50 Q-42 -42 -34 -38 Z M38 -30 Q50 -40 46 -50 Q42 -42 34 -38 Z M-26 -50 Q-38 -60 -34 -70 Q-30 -62 -22 -58 Z M26 -50 Q38 -60 34 -70 Q30 -62 22 -58 Z', x, y, s), c) + P(tf('M-6 0 L-6 -18 Q0 -24 6 -18 L6 0 Z', x, y, s), l),
    parthenon: (x, y, s, c, l) => P(tf('M-104 0 L104 0 L102 -6 L-102 -6 Z M-98 -6 L98 -6 L96 -12 L-96 -12 Z M-96 -64 L96 -64 L96 -76 L-96 -76 Z M-98 -76 L98 -76 L0 -102 Z', x, y, s), c) + Array.from({ length: 9 }, (_, i) => { const cx = -86 + i * 21.5; return P(tf(`M${cx - 5.5} -12 L${cx - 4.4} -64 L${cx + 4.4} -64 L${cx + 5.5} -12 Z`, x, y, s), c) + LN(tf(`M${cx - 1.5} -14 L${cx - 1.2} -62`, x, y, s), l, 1, ' opacity=".5"'); }).join(''),
    colosseum: (x, y, s, c, l) => { let o = P(tf('M-124 0 L-124 -74 Q0 -92 112 -74 L112 -46 L124 -34 L124 0 Z', x, y, s), c); for (let t = 0; t < 3; t++) for (let i = 0; i < 14; i++) { const ax = -116 + i * 17, ay = -8 - t * 24; if (t === 2 && i > 11) continue; o += P(tf(`M${ax} ${ay} L${ax} ${ay - 11} Q${ax + 5.5} ${ay - 18} ${ax + 11} ${ay - 11} L${ax + 11} ${ay} Z`, x, y, s), l, ' opacity=".55"'); } return o; },
    pyramids: (x, y, s, c, l) => P(tf('M-150 0 L-80 -72 L-10 0 Z M-40 0 L50 -112 L140 0 Z', x, y, s), c) + P(tf('M-80 -72 L-10 0 L-60 0 Z M50 -112 L140 0 L70 0 Z', x, y, s), l, ' opacity=".45"') + P(tf('M-150 0 L-150 -14 Q-134 -20 -112 -18 L-106 -28 Q-102 -40 -92 -40 Q-82 -40 -80 -28 L-80 -16 Q-72 -14 -64 -6 L-60 0 Z', x, y, s), dk(c, .15)),
    shikhara: (x, y, s, c, l) => P(tf('M-36 0 L-36 -42 L36 -42 L36 0 Z M-28 -40 Q-30 -92 0 -134 Q30 -92 28 -40 Z M-8 -134 L8 -134 L6 -140 L-6 -140 Z M-1.5 -140 L1.5 -140 L0 -156 Z M-64 0 L-64 -24 Q-64 -60 -50 -70 Q-36 -60 -36 -24 Z M64 0 L64 -24 Q64 -60 50 -70 Q36 -60 36 -24 Z', x, y, s), c) + LN(tf('M-14 -42 Q-15 -90 0 -128 M14 -42 Q15 -90 0 -128 M-26 -60 L26 -60 M-22 -80 L22 -80 M-16 -100 L16 -100', x, y, s), l, 1.2, ' opacity=".55"') + P(tf('M-8 0 L-8 -18 Q0 -26 8 -18 L8 0 Z', x, y, s), l),
    steppyr: (x, y, s, c, l) => P(tf('M-120 0 L-104 -26 L104 -26 L120 0 Z M-96 -26 L-84 -50 L84 -50 L96 -26 Z M-76 -50 L-66 -72 L66 -72 L76 -50 Z M-58 -72 L-50 -92 L50 -92 L58 -72 Z M-26 -92 L-26 -110 L26 -110 L26 -92 Z', x, y, s), c) + P(tf('M-12 0 L-9 -92 L9 -92 L12 0 Z', x, y, s), l, ' opacity=".5"') + LN(tf('M-104 -26 L104 -26 M-84 -50 L84 -50 M-66 -72 L66 -72', x, y, s), l, 1.2, ' opacity=".5"'),
    onion: (x, y, s, c, l, a = ['#d0453a', '#2f8a5a', '#e2b84a', '#3a6ad0']) => { let o = P(tf('M-90 0 L-90 -50 L90 -50 L90 0 Z M-10 -50 L-10 -150 L10 -150 L10 -50 Z M-12 -150 L0 -200 L12 -150 Z', x, y, s), c); [[-60, -70, 1], [60, -74, 1], [-30, -100, 1.1], [30, -96, 1.05], [0, -210, .7]].forEach(([dx, dy, k], i) => { const d = `M${dx - 12 * k} ${dy} Q${dx - 22 * k} ${dy - 16 * k} ${dx} ${dy - 34 * k} Q${dx + 22 * k} ${dy - 16 * k} ${dx + 12 * k} ${dy} Z`; o += P(tf(`M${dx - 9 * k} ${dy + 30} L${dx - 9 * k} ${dy} L${dx + 9 * k} ${dy} L${dx + 9 * k} ${dy + 30} Z`, x, y, s), c) + P(tf(d, x, y, s), a[i % 4], OL(1.4)) + LN(tf(`M${dx - 14 * k} ${dy - 8 * k} Q${dx} ${dy - 2 * k} ${dx + 14 * k} ${dy - 8 * k} M${dx - 16 * k} ${dy - 18 * k} Q${dx} ${dy - 12 * k} ${dx + 16 * k} ${dy - 18 * k}`, x, y, s), '#fff', 1.2, ' opacity=".6"') + P(tf(`M${dx - 1.5} ${dy - 34 * k} L${dx} ${dy - 48 * k} L${dx + 1.5} ${dy - 34 * k} Z`, x, y, s), c); }); return o; },
    sugarloaf: (x, y, s, c, l) => P(tf('M-40 0 Q-48 -82 -10 -120 Q22 -128 38 -82 Q46 -40 62 0 Z M-180 0 Q-150 -60 -120 -64 Q-96 -62 -70 0 Z', x, y, s), c) + LN(tf('M-118 -62 L-8 -118', x, y, s), l, 1, ' opacity=".7"') + R(x - 66 * s, y - 92 * s, 7 * s, 5 * s, l),
    brandenburg: (x, y, s, c, l) => { let o = P(tf('M-66 -6 L66 -6 L66 0 L-66 0 Z M-66 -56 L66 -56 L66 -72 L-66 -72 Z M-40 -72 L40 -72 L40 -80 L-40 -80 Z M-14 -80 L-12 -94 L-6 -90 L-2 -102 L4 -96 L8 -104 L12 -94 L14 -80 Z', x, y, s), c); for (let i = 0; i < 6; i++) { const cx = -58 + i * 23.2; o += P(tf(`M${cx - 4} -6 L${cx - 3.4} -56 L${cx + 3.4} -56 L${cx + 4} -6 Z`, x, y, s), c); } return o + P(tf('M150 0 L152 -150 L156 -150 L158 0 Z M142 -160 Q142 -174 154 -174 Q166 -174 166 -160 Q166 -148 154 -148 Q142 -148 142 -160 Z M152.5 -174 L155.5 -174 L154 -222 Z', x, y, s), c) + R(x + 144 * s, y - 162 * s, 20 * s, 3 * s, l);
    },
    ziggurat: (x, y, s, c, l) => P(tf('M-104 0 L-94 -30 L94 -30 L104 0 Z M-72 -30 L-64 -56 L64 -56 L72 -30 Z M-44 -56 L-38 -78 L38 -78 L44 -56 Z M-16 -78 L-16 -94 L16 -94 L16 -78 Z', x, y, s), c) + P(tf('M-8 0 L-6 -78 L6 -78 L8 0 Z', x, y, s), l, ' opacity=".5"') + LN(tf('M-94 -30 L-8 0 M94 -30 L8 0', x, y, s), l, 2, ' opacity=".4"'),
    ishtar: (x, y, s, c, l) => { let o = P(tf('M-56 0 L-56 -82 L-44 -82 L-44 -90 L-34 -90 L-34 -82 L-22 -82 L-22 -96 L-12 -96 L-12 -88 L12 -88 L12 -96 L22 -96 L22 -82 L34 -82 L34 -90 L44 -90 L44 -82 L56 -82 L56 0 Z', x, y, s), '#2f5fb0', OL(1.6)) + P(tf('M-18 0 L-18 -40 Q0 -64 18 -40 L18 0 Z', x, y, s), INK); for (const [ax, ay] of [[-50, -22], [26, -22], [-50, -56], [26, -56]]) o += P(tf(`M${ax} ${ay} L${ax + 8} ${ay - 7} L${ax + 13} ${ay - 4} L${ax + 18} ${ay - 8} L${ax + 22} ${ay - 2} L${ax + 18} ${ay + 1} L${ax + 4} ${ay + 1} Z`, x, y, s), '#e2b84a'); return o + LN(tf('M-56 -14 L-22 -14 M22 -14 L56 -14 M-56 -70 L-22 -70 M22 -70 L56 -70', x, y, s), '#e2b84a', 1.4, ' opacity=".7"'); },
    ship: (x, y, s, c, l, sail = '#e9e0c8') => P(tf('M-96 -12 L96 -12 Q90 10 62 22 L-72 22 Q-90 10 -96 -12 Z M-96 -12 L-96 -38 L-62 -38 L-58 -12 Z M96 -12 L138 -34 L136 -29 L98 -6 Z M-34 -12 L-32 -146 L-28 -146 L-29 -12 Z M28 -12 L30 -158 L34 -158 L33 -12 Z', x, y, s), c) + P(tf('M-66 -132 Q-32 -116 4 -132 L2 -84 Q-32 -72 -64 -84 Z M-60 -74 Q-32 -60 0 -74 L-2 -32 Q-30 -22 -58 -32 Z M-6 -144 Q30 -128 66 -144 L64 -96 Q30 -84 -4 -96 Z M0 -86 Q30 -72 62 -86 L60 -40 Q30 -30 2 -40 Z M36 -30 L92 -14 L38 -14 Z', x, y, s), sail, OL(1.6)) + P(tf('M34 -158 L58 -154 L56 -140 L34 -144 Z', x, y, s), INK) + C(x + 45 * s, y - 149 * s, 3 * s, '#f0ece2') + LN(tf('M-90 2 L84 2', x, y, s), l, 1.6, ' opacity=".6"') + Array.from({ length: 6 }, (_, i) => C(x + (-60 + i * 22) * s, y + 8 * s, 2.2 * s, l)).join(''),
    pagoda: (x, y, s, c, l) => { let o = ''; for (let i = 0; i < 5; i++) { const w = 46 - i * 7, b = -i * 30; o += P(tf(`M${-w * .62} ${b} L${-w * .62} ${b - 18} L${w * .62} ${b - 18} L${w * .62} ${b} Z M${-w - 10} ${b - 14} Q0 ${b - 22} ${w + 10} ${b - 14} L${w - 2} ${b - 28} L${-w + 2} ${b - 28} Z`, x, y, s), c); } return o + P(tf('M-2 -150 L2 -150 L0 -178 Z', x, y, s), c) + Array.from({ length: 5 }, (_, i) => R(x - 6 * s, y - (12 + i * 30) * s, 12 * s, 5 * s, l, ' opacity=".7"')).join(''); },
    hanok: (x, y, s, c, l) => P(tf('M-60 0 L-60 -26 L60 -26 L60 0 Z M-78 -22 Q-60 -32 -44 -46 L44 -46 Q60 -32 78 -22 Q40 -30 0 -30 Q-40 -30 -78 -22 Z', x, y, s), c) + P(tf('M-50 -4 L-50 -22 L-30 -22 L-30 -4 Z M30 -4 L30 -22 L50 -22 L50 -4 Z M-12 0 L-12 -22 L12 -22 L12 0 Z', x, y, s), l, ' opacity=".8"'),
    castle: (x, y, s, c, l) => { let o = P(tf('M-90 0 L-90 -60 L90 -60 L90 0 Z M-110 0 L-110 -96 L-80 -96 L-80 0 Z M80 0 L80 -96 L110 -96 L110 0 Z M-20 -60 L-20 -126 L20 -126 L20 -60 Z M-116 -96 L-95 -134 L-74 -96 Z M74 -96 L95 -134 L116 -96 Z M-26 -126 L0 -170 L26 -126 Z', x, y, s), c); for (let i = 0; i < 9; i++) o += R(x + (-88 + i * 20) * s, y - 68 * s, 10 * s, 8 * s, c); return o + P(tf('M-12 0 L-12 -24 Q0 -36 12 -24 L12 0 Z', x, y, s), INK) + R(x - 4 * s, y - 112 * s, 8 * s, 14 * s, l) + R(x - 99 * s, y - 84 * s, 6 * s, 10 * s, l) + R(x + 93 * s, y - 84 * s, 6 * s, 10 * s, l); },
    dome: (x, y, s, c, l) => P(tf('M-110 0 L-110 -50 L110 -50 L110 0 Z M-50 -50 L-50 -84 L50 -84 L50 -50 Z M-44 -84 Q-44 -136 0 -140 Q44 -136 44 -84 Z M-8 -140 L8 -140 L7 -156 L-7 -156 Z M-2 -156 L2 -156 L0 -172 Z M-30 -50 L0 -66 L30 -50 Z', x, y, s), c) + LN(tf('M-30 -84 Q-28 -124 0 -138 M30 -84 Q28 -124 0 -138 M0 -84 L0 -138', x, y, s), l, 1.2, ' opacity=".5"') + Array.from({ length: 10 }, (_, i) => R(x + (-100 + i * 21) * s, y - 40 * s, 5 * s, 32 * s, l, ' opacity=".35"')).join(''),
    henge: (x, y, s, c, l) => P(tf('M-120 0 L-118 -50 L-104 -50 L-102 0 Z M-80 0 L-78 -58 L-64 -58 L-62 0 Z M-84 -58 L-58 -58 L-58 -68 L-84 -68 Z M-24 0 L-22 -66 L-8 -66 L-6 0 Z M10 0 L12 -66 L26 -66 L28 0 Z M-28 -66 L32 -66 L32 -78 L-28 -78 Z M64 0 L66 -56 L80 -56 L82 0 Z M104 0 L108 -44 L122 -40 L118 0 Z', x, y, s), c) + LN(tf('M-20 -60 L-12 -20 M16 -56 L22 -14', x, y, s), l, 1.2, ' opacity=".5"'),
    tower: (x, y, s, c, l) => P(tf('M-16 0 L-14 -150 L14 -150 L16 0 Z M-22 -150 L22 -150 L22 -162 L-22 -162 Z M-18 -162 L-18 -172 L-12 -172 L-12 -166 L-4 -166 L-4 -172 L4 -172 L4 -166 L12 -166 L12 -172 L18 -172 L18 -162 Z', x, y, s), c) + R(x - 3 * s, y - 130 * s, 6 * s, 10 * s, l) + R(x - 3 * s, y - 90 * s, 6 * s, 10 * s, l),
    ruins: (x, y, s, c, l) => P(tf('M-130 0 L-128 -70 L-116 -70 L-114 0 Z M-100 0 L-98 -44 L-86 -40 L-84 0 Z M60 0 L62 -90 L76 -90 L78 0 Z M56 -90 L112 -90 L112 -98 L56 -98 Z M98 0 L100 -60 L114 -64 L114 0 Z M-50 0 L-40 -12 L-20 -10 L-14 0 Z', x, y, s), c),
    lab: (x, y, s, c, l) => P(tf('M-120 0 L-120 -60 L-60 -60 L-60 -90 L40 -90 L40 -50 L120 -50 L120 0 Z M-4 -90 L-4 -132 L4 -132 L4 -90 Z M-30 -132 Q0 -150 30 -132 Z', x, y, s), c) + Array.from({ length: 14 }, (_, i) => R(x + (-114 + (i % 7) * 32) * s, y - (50 - Math.floor(i / 7) * 24) * s, 18 * s, 6 * s, l, ' opacity=".8"')).join('') + C(x, y - 142 * s, 3 * s, '#ff4a4a'),
    academy: (x, y, s, c, l) => P(tf('M-140 0 L-140 -64 L-40 -64 L-40 -96 L40 -96 L40 -64 L140 -64 L140 0 Z M-48 -96 L0 -124 L48 -96 Z', x, y, s), c) + P(tf('M-9 -104 Q-9 -114 0 -114 Q9 -114 9 -104 Q9 -95 0 -95 Q-9 -95 -9 -104 Z', x, y, s), l) + Array.from({ length: 24 }, (_, i) => R(x + (-132 + (i % 12) * 23) * s, y - (54 - Math.floor(i / 12) * 24) * s, 12 * s, 14 * s, l, ' opacity=".75"')).join('') + P(tf('M-14 0 L-14 -30 L14 -30 L14 0 Z', x, y, s), INK)
  };
  const lm = (k, x, y, s, c, l, ...a) => LMK[k](x, y, s, c, l, ...a);

  /* ───────────── 배경 ───────────── */
  const NIGHT = ['#0d1024', '#3a2a4e', '#1a1838'];
  const BG = {
    // 나라
    kr: r => sky('#141836', '#e0705a', '#5a3a6a') + stars(r, 50, '#fff', 120) + moon(320, 60, 16) + ridge(r, 220, 40, '#2a2440') + lm('seoul', 270, 244, 1, '#17142a', '#ffd27a') + skyline(r, 300, '#100e1e', { hmin: 20, hmax: 80, win: '#ffcf70', lit: .22 }) + lm('hanok', 70, 300, .9, '#0b0a14', '#ffb860'),
    jp: r => sky('#1a1a3a', '#f08a7a', '#6a4a7a') + moon(90, 70, 20, '#ffe9e0') + ridge(r, 230, 30, '#3a2a4a') + skyline(r, 290, '#1c1630', { hmin: 30, hmax: 90, win: '#ffd6a0', lit: .2 }) + lm('tokyo', 300, 290, .95, '#e0542f', '#fff2e0') + lm('torii', 90, 300, 1.15, '#c8322a', '#1a1014') + parts(r, 'petal', '#ffb7c9', 34),
    cn: r => sky('#2a1430', '#f3a35a', '#8a3a4a') + sun(300, 110, 22, '#ffe2a0') + ridge(r, 200, 70, '#5a3a50', { step: 70 }) + mist(210, '#f0b080', .4) + ridge(r, 240, 40, '#3a2438', { step: 60 }) + lm('gatecn', 200, 300, 1.05, '#2a1018', '#ffcf6a') + parts(r, 'ember', '#ffd27a', 20),
    us: r => sky('#0c1430', '#3a5a8a', '#1a2a50') + stars(r, 40, '#fff', 110) + skyline(r, 300, '#16223e', { hmin: 50, hmax: 190, win: '#ffe7a0', lit: .2 }) + skyline(r, 300, '#0c1428', { hmin: 20, hmax: 110, win: '#bfe0ff', lit: .18 }) + sea(r, 268, '#1a2a50', '#0c1428', '#5a7ab0', 10) + lm('liberty', 330, 270, 1.05, '#3a8a7a', '#ffd86a'),
    uk: r => sky('#2a3040', '#9aa4b0', '#5a6270') + clouds(r, 4, 30, 90, '#c8ccd4', '#8a909a', .8, 1.3) + parts(r, 'rain', '#d0d6e0', 40) + skyline(r, 300, '#3a3f4c', { hmin: 20, hmax: 70, win: '#ffd890', lit: .12 }) + sea(r, 262, '#4a5260', '#2a2f3a', '#9aa4b0', 8) + lm('bigben', 110, 262, 1, '#232733', '#ffe9a8'),
    no: r => sky('#06121e', '#1c4a5a', '#0c2a3a') + stars(r, 60, '#fff', 140) + aurora(r, ['#4dffb0', '#5ac8ff', '#b07aff'], 30) + ridge(r, 200, 110, '#14283a', { step: 90, snow: '#dceaf2' }) + sea(r, 236, '#0e2a3a', '#06121c', '#6ab0d0', 14) + ridge(r, 270, 50, '#0a1620', { step: 120 }) + lm('stave', 120, 272, .9, '#1a1210', '#ffb860'),
    gr: r => sky('#2a5a9a', '#f6d6a0', '#8ab0d8') + sun(320, 70, 20, '#fff7d0') + sea(r, 230, '#2a6ab0', '#123a6a', '#cfe8ff', 18) + hills(r, 250, 40, '#c8a070', 3) + lm('parthenon', 180, 236, .95, '#f0e6d0', '#b89a70'),
    it: r => sky('#3a2a4a', '#f2b070', '#b05a5a') + sun(90, 150, 18, '#ffe0a0') + ridge(r, 220, 20, '#7a4a4a') + lm('dome', 300, 250, .9, '#4a2e30', '#ffd890') + lm('colosseum', 120, 300, 1, '#a8704a', '#3a1e16') + R(0, 296, 400, 4, '#3a1e16'),
    eg: r => sky('#3a5aa0', '#ffd29a', '#f0a060') + sun(110, 90, 24, '#fff2c0', 14) + hills(r, 268, 26, '#e0a860', 3) + lm('pyramids', 230, 270, 1.1, '#d8984a', '#7a4a20') + hills(r, 290, 14, '#c88848', 4) + parts(r, 'sand', '#fff0c0', 26),
    in: r => sky('#3a1a3a', '#ffb070', '#d0604a') + sun(300, 120, 20, '#ffe6a0') + lm('shikhara', 200, 230, 1.05, '#5a2a2a', '#ffd27a') + lm('shikhara', 70, 236, .7, '#4a2228', '#ffc060') + lm('shikhara', 330, 236, .75, '#4a2228', '#ffc060') + R(0, 228, 400, 10, '#3a1a20') + sea(r, 238, '#7a3a3a', '#2a1020', '#ffb070', 14) + Array.from({ length: 12 }, () => C(r() * 400, 246 + r() * 50, 2.2, '#ffcf6a') + C(0, 0, 0, 'none')).join(''),
    mx: r => sky('#1a3a3a', '#f0c080', '#5a8a6a') + sun(300, 80, 18, '#fff0b0') + ridge(r, 220, 40, '#2a4a3a') + lm('steppyr', 200, 270, 1.05, '#a87a50', '#f0d0a0') + trees(r, 300, '#1e3a24', 14, 30, 60) + parts(r, 'leaf', '#5aa050', 16),
    ru: r => sky('#1a2234', '#8aa0c0', '#4a5a78') + parts(r, 'snow', '#ffffff', 60) + ridge(r, 240, 20, '#5a6478') + lm('onion', 200, 280, 1, '#e8e2d4') + R(0, 278, 400, 22, '#e8eef4') + pines(r, 300, '#2a3a44', 10, 30, 60),
    br: r => sky('#1a3a6a', '#ffb880', '#ff7a6a') + sun(80, 130, 18, '#fff0c0') + sea(r, 236, '#2a6a9a', '#0e3050', '#ffd0a0', 16) + lm('sugarloaf', 260, 238, 1, '#1e3a34', '#ffe6a0') + palm(40, 300, 110, '#10241e', 1) + palm(370, 300, 90, '#10241e', -1) + skyline(r, 300, '#14262a', { hmin: 6, hmax: 36, win: '#ffe08a', lit: .3 }),
    de: r => sky('#1a1e30', '#7a6a8a', '#3a3a58') + moon(320, 50, 12) + skyline(r, 300, '#1a1c2c', { hmin: 20, hmax: 70, win: '#ffe0a0', lit: .14 }) + lm('brandenburg', 140, 300, 1.15, '#2a2a38', '#ffd890'),
    iq: r => sky('#2a2050', '#ff9a6a', '#a04a6a') + sun(320, 140, 20, '#ffe0a0') + hills(r, 268, 18, '#b07a4a', 3) + lm('ziggurat', 230, 270, 1.05, '#8a5a3a', '#e8c08a') + lm('ishtar', 70, 300, .95, '', '') + parts(r, 'sand', '#ffe0b0', 18),
    sea: r => sky('#0e2a4a', '#6ab0d0', '#2a6a9a') + clouds(r, 3, 30, 90, '#f4f0e6', '#b8c4d0', .8, 1.2) + sea(r, 210, '#1a5a8a', '#062038', '#bfe8ff', 30) + lm('ship', 210, 250, 1.05, '#3a2414', '#ffd27a') + parts(r, 'spark', '#ffffff', 8),
    // 세계 (북유럽)
    yggdrasil: r => sky('#06101e', '#1a3a4a', '#0e2234') + stars(r, 90, '#dff6ff', 300) + glow(200, 70, 160, '#6af0c0', .3) + LN('M200 300 C190 220 210 180 196 120 M196 120 C150 90 90 90 40 60 M196 120 C250 90 300 70 370 50 M200 170 C150 160 90 170 30 150 M200 170 C260 160 320 160 390 140', '#0a1410', 16) + LN('M200 300 C190 220 210 180 196 120', '#2a3a2a', 10) + P('M150 300 C176 260 186 240 186 200 L214 200 C214 240 224 260 250 300 Z', '#1a241c', OL(2)) + Array.from({ length: 26 }, () => C(40 + r() * 320, 30 + r() * 120, 10 + r() * 22, '#1e5a4a', ' opacity=".6"')).join('') + parts(r, 'mote', '#9affd8', 24),
    asgard: r => sky('#1a2a5a', '#ffd88a', '#8a7ac8') + sun(200, 60, 16, '#fff6d0', 16) + clouds(r, 5, 160, 260, '#fff4e0', '#d8c0a0', .9, 1.5) + lm('castle', 200, 180, 1.05, '#c8a050', '#fff2c0') + P('M0 300 Q200 100 400 300 L370 300 Q200 136 30 300 Z', 'none') + ['#ff5a5a', '#ffb05a', '#ffe85a', '#5aff8a', '#5ab0ff', '#9a6aff'].map((c, i) => LN(`M${-20 + i * 6} 300 Q200 ${120 + i * 6} ${420 - i * 6} 300`, c, 5, ' opacity=".65"')).join(''),
    jotun: r => sky('#0a1a2a', '#9ac8e0', '#3a6a8a') + parts(r, 'snow', '#ffffff', 70) + ridge(r, 170, 120, '#4a7a98', { step: 70, snow: '#eaf6ff', rim: '#ffffff' }) + ridge(r, 240, 70, '#2a4a62', { step: 60, snow: '#dceef8' }) + R(0, 280, 400, 20, '#dfeef6'),
    muspel: r => sky('#1a0606', '#ff7a2a', '#a02a0a') + glow(200, 250, 220, '#ffb02e', .45) + parts(r, 'ember', '#ffb05a', 50) + ridge(r, 214, 80, '#2a0a06', { step: 60, rim: '#ff7a2a' }) + R(0, 250, 400, 50, '#ff6a1a') + Array.from({ length: 6 }, () => crack(r, r() * 400, 252, 60, '#ffe07a', 2)).join('') + ridge(r, 280, 30, '#140404', { step: 50 }),
    // 그리스
    olympus: r => sky('#3a6ac0', '#fff2d0', '#a8c8f0') + sun(320, 60, 18, '#fffbe0', 12) + clouds(r, 6, 190, 270, '#ffffff', '#c8d4e8', 1, 1.6) + lm('parthenon', 200, 190, 1.1, '#f6f0e2', '#c0a880') + rays(320, 60, '#fffbe0', 6, .15),
    hades: r => sky('#06060c', '#1a2a2a', '#0c1214') + parts(r, 'wisp', '#7affd8', 20) + ridge(r, 150, 80, '#0e1418', { step: 50 }) + sea(r, 220, '#123a3a', '#040a0a', '#4affc8', 16) + P('M120 232 L260 232 L250 246 L130 246 Z', '#2a1e16', OL(1.6)) + LN('M240 232 L280 176', '#2a1e16', 3) + P('M180 232 L184 206 L196 202 L200 232 Z', '#0a0a0e'),
    labyrinth: r => sky('#1a140e', '#5a4a30', '#3a2e20') + floor(220, '#5a4630', '#2a2014') + P('M0 0 L130 90 L130 220 L0 300 Z', '#7a6040', OL(2)) + P(M4('M0 0 L130 90 L130 220 L0 300 Z'), '#5a4630', OL(2)) + R(130, 90, 140, 130, '#0a0806') + LN('M20 60 L110 110 M20 140 L110 160 M20 220 L110 210', '#3a2e1e', 2) + C(100, 120, 4, '#ffb050') + glow(100, 120, 24, '#ffb050', .5),
    // 성서
    heaven: r => sky('#fff6d8', '#ffffff', '#ffeab0') + rays(200, -20, '#ffe680', 11, .3, 1.6) + clouds(r, 7, 180, 280, '#ffffff', '#f0e2c0', 1, 1.6) + P('M150 200 L150 120 Q200 80 250 120 L250 200 Z', 'none', ` stroke="#e2b84a" stroke-width="5"`) + LN('M160 200 L160 126 M176 200 L176 112 M192 200 L192 106 M208 200 L208 106 M224 200 L224 112 M240 200 L240 126', '#e2b84a', 2.4),
    abyss: r => sky('#0a0204', '#8a1a0a', '#3a0606') + glow(200, 260, 200, '#ff4a1a', .4) + parts(r, 'ember', '#ff5a3a', 40) + ridge(r, 190, 70, '#140204', { step: 40, jag: .8, rim: '#ff3a2a' }) + R(0, 240, 400, 60, '#8a1a0a') + Array.from({ length: 8 }, () => crack(r, r() * 400, 244, 50, '#ff9a3a', 2)).join('') + ridge(r, 270, 40, '#0a0204', { step: 30, jag: .9 }),
    wild: r => sky('#3a2a4a', '#f0b070', '#a05a50') + sun(300, 150, 16, '#ffe2a0') + hills(r, 230, 50, '#8a5a3a', 3) + hills(r, 270, 30, '#5a3a24', 4) + parts(r, 'sand', '#ffd8a0', 20),
    vatican: r => sky('#1a1a3a', '#f0a070', '#6a4a6a') + lm('dome', 200, 290, 1.25, '#2a1e28', '#ffd890') + R(0, 288, 400, 12, '#140e14'),
    // 히어로 도시
    city: r => sky('#070a1a', '#2a1a4a', '#121034') + stars(r, 30, '#fff', 100) + skyline(r, 300, '#141a34', { hmin: 70, hmax: 220, win: '#9ae0ff', lit: .24 }) + skyline(r, 300, '#0a0e1e', { hmin: 40, hmax: 140, win: '#ffd890', lit: .2 }) + rays(200, 300, '#9ae0ff', 3, .08, .5),
    rooftop: r => sky('#0a0c20', '#3a2a5a', '#1a1840') + moon(310, 60, 22, '#fff0d8') + skyline(r, 300, '#141a34', { hmin: 40, hmax: 160, win: '#ffd890', lit: .2 }) + P('M0 230 L400 230 L400 300 L0 300 Z', '#1a1a22', OL(2)) + R(0, 226, 400, 6, '#2a2a34') + P('M300 230 L300 180 L340 180 L340 230 Z M296 180 L344 180 L320 166 Z', '#22222c', OL(1.6)),
    street: r => sky('#120a1e', '#3a1a3a', '#22122e') + skyline(r, 270, '#1a1222', { hmin: 60, hmax: 180, win: '#ff7ac8', lit: .15 }) + floor(250, '#16121c', '#ff4ab0') + R(40, 120, 50, 18, '#ff3a8a', OL(1.4)) + R(290, 100, 60, 20, '#3df0ff', OL(1.4)) + parts(r, 'rain', '#c0a0ff', 30),
    labin: r => sky('#0a1418', '#14262c') + floor(220, '#0e1a1e', '#3df0ff') + [70, 200, 330].map(x => P(`M${x - 30} 220 L${x - 30} 70 Q${x} 50 ${x + 30} 70 L${x + 30} 220 Z`, '#1a3a40', ` opacity=".55"${OL(2)}`) + LN(`M${x - 22} 80 L${x - 22} 210`, '#ffffff', 2, ' opacity=".3"') + E(x, 220, 34, 8, '#2a3a40', OL(1.6))).join('') + parts(r, 'bubble', '#7af0ff', 22),
    // 그랜드 오션
    ocean: r => sky('#1a4a7a', '#bfe8ff', '#5aa0d0') + clouds(r, 4, 40, 110, '#ffffff', '#c0d4e4', .9, 1.4) + sea(r, 200, '#2a7ab0', '#08304e', '#d8f4ff', 34) + parts(r, 'spark', '#ffffff', 10),
    storm: r => sky('#0a1018', '#3a4a58', '#1a2430') + clouds(r, 6, 10, 80, '#3a4450', '#1e242c', 1, 1.6) + LN('M260 40 L240 100 L262 104 L232 180', '#fff6a0', 4) + LN('M260 40 L240 100 L262 104 L232 180', '#ffffff', 1.4) + sea(r, 190, '#1a3a4a', '#04121a', '#8ab0c0', 36) + P('M0 300 Q60 200 140 240 Q200 270 260 210 Q320 160 400 230 L400 300 Z', '#0c2a38', OL(2)) + parts(r, 'rain', '#c0d0e0', 60),
    island: r => sky('#3a9ad0', '#fff0c0', '#9ad8f0') + sun(320, 60, 18, '#fffbe0') + sea(r, 200, '#3ab0d0', '#0a5a8a', '#ffffff', 22) + P('M60 240 Q200 200 340 240 Z', '#f0d8a0', OL(2)) + palm(150, 236, 90, '#1e4a2a', -1) + palm(240, 232, 110, '#1e4a2a', 1) + hills(r, 230, 40, '#2a6a3a', 2, ' opacity=".0"'),
    port: r => sky('#2a2a4a', '#ffb880', '#9a5a6a') + sun(90, 140, 16, '#ffe2a0') + sea(r, 220, '#3a5a8a', '#10203a', '#ffd0a0', 16) + lm('ship', 280, 248, .7, '#2a1a10', '#ffd27a') + P('M0 240 L170 240 L170 300 L0 300 Z', '#3a2414', OL(2)) + LN('M10 240 L10 300 M50 240 L50 300 M90 240 L90 300 M130 240 L130 300', '#1e120a', 3) + skyline(r, 240, '#2a1e1a', { hmin: 10, hmax: 50, wmax: 30, win: '#ffd890', lit: .3 }),
    // 영웅 사회
    academy: r => sky('#3a7ad0', '#d8f0ff', '#8ac0f0') + clouds(r, 4, 30, 90, '#ffffff', '#c8dcf0', .8, 1.2) + lm('academy', 200, 250, 1, '#e8e4dc', '#3a6aa0') + R(0, 250, 400, 50, '#5a9a4a') + parts(r, 'petal', '#ffc0d0', 12),
    classroom: r => R(0, 0, 400, 300, '#d8cfc0') + R(0, 220, 400, 80, '#8a6a4a') + R(30, 40, 200, 110, '#22382c', OL(3)) + LN('M50 70 L120 70 M50 90 L160 90 M50 110 L100 110', '#f0f0e8', 2.4, ' opacity=".7"') + R(260, 30, 120, 140, '#9ad0f0', OL(3)) + LN('M320 30 L320 170 M260 100 L380 100', INK, 3) + R(40, 220, 90, 40, '#c09a6a', OL(2)) + R(250, 220, 90, 40, '#c09a6a', OL(2)),
    arena: r => sky('#1a2a5a', '#7ab0f0', '#3a6ab0') + rays(80, -10, '#fff', 5, .12) + rays(320, -10, '#fff', 5, .12) + P('M0 120 Q200 80 400 120 L400 210 L0 210 Z', '#2a2a3a', OL(2)) + Array.from({ length: 60 }, () => C(r() * 400, 110 + r() * 90, 2.4, ['#ff5a5a', '#5ab0ff', '#ffe05a', '#fff'][Math.floor(r() * 4)], ' opacity=".7"')).join('') + floor(210, '#c8b89a', '#8a7a5a'),
    // 동방
    wuxia: r => sky('#e8e0cc', '#c8c0aa', '#f2ecdc') + ridge(r, 150, 100, '#9a9a8a', { step: 60, jag: .2 }) + mist(170, '#f2ecdc', .8, 60) + ridge(r, 220, 80, '#5a5a50', { step: 50, jag: .2 }) + lm('pagoda', 290, 160, .6, '#2a2420', '#e05a3a') + mist(240, '#f2ecdc', .7, 50) + ridge(r, 290, 40, '#2a2a26', { step: 40 }) + P('M20 40 Q60 30 70 50', 'none') + C(330, 60, 18, '#d23a2a', ' opacity=".85"'),
    bamboo: r => sky('#cfe8c0', '#6a9a5a', '#9ac08a') + Array.from({ length: 22 }, () => { const x = r() * 410, w = 4 + r() * 7, c = mix('#2a5a2a', '#9ad07a', r()); return R(x, -5, w, 310, c) + Array.from({ length: 6 }, (_, k) => R(x - 1, 20 + k * 50 + r() * 10, w + 2, 2.4, dk(c, .3))).join('') + P(`M${f1(x + w)} ${f1(40 + r() * 200)} q20 -6 34 4 q-20 2 -34 -4 Z`.replace(/q(-?\d+) (-?\d+) (-?\d+) (-?\d+)/g, (m, a, b, c2, d) => `Q${f1(x + w + +a)} ${f1(+b)} ${f1(x + w + +c2)} ${f1(+d)}`), c); }).join('') + parts(r, 'leaf', '#6ab04a', 16),
    hanokv: r => sky('#1a1838', '#f08a5a', '#6a3a5a') + moon(300, 60, 16) + ridge(r, 210, 50, '#2a2040', { step: 80, jag: .1 }) + lm('hanok', 100, 260, 1.2, '#1a1424', '#ffb860') + lm('hanok', 290, 270, 1.4, '#120e1a', '#ffb860') + R(0, 268, 400, 32, '#100c16') + parts(r, 'mote', '#ffcf6a', 14),
    jeoseung: r => sky('#020408', '#1a1a2e', '#0a0c18') + parts(r, 'wisp', '#a8b8ff', 26) + ridge(r, 170, 50, '#0c0e1a', { step: 40 }) + sea(r, 220, '#141a30', '#020408', '#8aa0ff', 14) + Array.from({ length: 7 }, (_, i) => P(`M${40 + i * 52} 230 L${46 + i * 52} 180 L${52 + i * 52} 230 Z`, '#2a1a1a') + C(46 + i * 52, 176, 4, '#ff6a4a')).join(''),
    shrine: r => sky('#2a1a3a', '#ff9a6a', '#8a3a5a') + sun(200, 140, 26, '#ffe0a0') + lm('torii', 200, 290, 1.6, '#c8322a', '#1a1014') + trees(r, 300, '#1a1420', 10, 70, 130) + R(0, 288, 400, 12, '#140e14') + parts(r, 'petal', '#ffb7c9', 20),
    // 이집트, 인도
    duat: r => sky('#04060e', '#1a1440', '#0a0a20') + stars(r, 80, '#ffe9a8', 200) + sea(r, 210, '#1a1a4a', '#04040e', '#ffd27a', 18) + P('M110 214 Q200 232 290 214 L300 200 Q200 214 100 200 Z', '#c8a040', OL(2)) + sun(200, 176, 18, '#ffcf5a') + LN('M120 202 L110 176 M280 202 L290 176', '#c8a040', 3),
    tomb: r => R(0, 0, 400, 300, '#2a1e12') + floor(230, '#4a3620', '#1a1208') + R(60, 30, 280, 190, '#7a5a34', OL(3)) + Array.from({ length: 16 }, (_, i) => P(`M${80 + (i % 8) * 32} ${50 + Math.floor(i / 8) * 80} l10 0 l0 20 l-10 0 Z`.replace(/l(-?\d+) (-?\d+)/g, (m, a, b) => ` L${80 + (i % 8) * 32 + +a} ${50 + Math.floor(i / 8) * 80 + +b}`), '#3a2a16')).join('') + C(200, 120, 30, 'none', ` stroke="#e2b84a" stroke-width="4"`) + E(200, 120, 14, 8, '#e2b84a') + C(200, 120, 5, '#1a1208'),
    desert: r => sky('#4a7ac0', '#ffe2a8', '#ffc070') + sun(300, 70, 22, '#fffbe0', 10) + hills(r, 220, 40, '#e8b070', 3) + hills(r, 260, 30, '#d89a58', 3) + hills(r, 290, 20, '#c08048', 4) + parts(r, 'sand', '#fff0c8', 30),
    jungle: r => sky('#1a3a2a', '#8ac07a', '#3a6a4a') + rays(260, -10, '#f6ffd0', 6, .15) + Array.from({ length: 10 }, () => { const x = r() * 400; return R(x, 0, 10 + r() * 12, 300, '#1a2a18'); }).join('') + Array.from({ length: 30 }, () => { const x = r() * 400, y = r() * 300, a = r() * 360; return E(x, y, 30, 10, mix('#1e4a22', '#5a9a3a', r()), ` transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})"`); }).join('') + parts(r, 'mote', '#e8ff9a', 16),
    ghat: r => BG.in(r),
    // 켈트, 아즈텍, 슬라브, 메소포타미아
    celtic: r => sky('#2a3a3a', '#a8c0b0', '#5a7a6a') + mist(200, '#d8e8e0', .7, 80) + hills(r, 230, 40, '#3a5a3a', 3) + lm('henge', 200, 270, 1, '#5a5e5a', '#8a908a') + R(0, 268, 400, 32, '#2a4a2a') + mist(280, '#d8e8e0', .5, 60),
    avalon: r => sky('#1a2a4a', '#c8d0f0', '#6a7ab0') + moon(80, 60, 18) + mist(200, '#e0e8ff', .7, 60) + lm('castle', 280, 200, .8, '#3a4060', '#ffe6a0') + sea(r, 210, '#3a4a7a', '#0e1630', '#c8d8ff', 16) + P('M130 300 L150 240 L156 300 Z', '#cfd8e8', OL(1.4)) + R(140, 236, 26, 4, '#e2b84a', OL(1)),
    aztec: r => BG.mx(r),
    mictlan: r => sky('#06040a', '#3a1a3a', '#1a0c1e') + parts(r, 'ember', '#ff7ac8', 20) + ridge(r, 200, 60, '#1a0c1a', { step: 40, jag: .6 }) + lm('steppyr', 200, 270, .9, '#2a1626', '#ff6aa8') + Array.from({ length: 9 }, (_, i) => C(30 + i * 42, 286, 6, '#e8e2d4', OL(1.2)) + C(28 + i * 42, 285, 1.6, INK) + C(32 + i * 42, 285, 1.6, INK)).join(''),
    taiga: r => sky('#14202c', '#5a7088', '#2a3a4c') + parts(r, 'snow', '#ffffff', 50) + pines(r, 240, '#1e2c34', 22, 40, 90) + R(0, 248, 400, 52, '#dce6ee') + pines(r, 300, '#0e161c', 10, 60, 130),
    darkwood: r => sky('#0a0c0a', '#2a3a2a', '#141c14') + mist(220, '#5a7a5a', .4, 80) + Array.from({ length: 9 }, () => { const x = r() * 400; return LN(`M${f1(x)} 300 C${f1(x - 20)} 200 ${f1(x + 30)} 140 ${f1(x - 10)} 40 M${f1(x)} 160 C${f1(x + 40)} 140 ${f1(x + 60)} 120 ${f1(x + 80)} 130 M${f1(x - 6)} 110 C${f1(x - 40)} 90 ${f1(x - 60)} 96 ${f1(x - 80)} 80`, '#050605', 9 + r() * 8); }).join('') + Array.from({ length: 6 }, () => { const x = r() * 400, y = 120 + r() * 120; return C(x, y, 2, '#d8ff6a') + C(x + 6, y, 2, '#d8ff6a'); }).join(''),
    babylon: r => BG.iq(r),
    cedar: r => sky('#1a2a1a', '#a0b878', '#4a6a3a') + rays(200, -10, '#f6ffd0', 7, .12) + Array.from({ length: 7 }, () => { const x = r() * 400, h = 200 + r() * 80; return R(x - 8, 300 - h, 16, h, '#2a1e12') + E(x, 300 - h, 60, 16, '#1e3a1e') + E(x, 300 - h * .7, 70, 14, '#1a321a') + E(x, 300 - h * .4, 76, 12, '#162c16'); }).join('') + parts(r, 'mote', '#f0ffb0', 18),
    // 크툴루
    rlyeh: r => sky('#020a0c', '#1a4a4a', '#0a2224') + parts(r, 'bubble', '#7affe0', 26) + P('M20 300 L60 90 L120 130 L100 300 Z M140 300 L180 40 L260 70 L230 300 Z M260 300 L300 120 L370 100 L390 300 Z', '#0c2a2a', OL(2)) + LN('M70 140 L96 160 M190 90 L240 110 M300 160 L350 150 M70 200 L90 220 M190 180 L230 170', '#3affc8', 1.6, ' opacity=".5"') + sea(r, 260, '#0c3a3a', '#020a0c', '#3affc8', 12),
    innsmouth: r => sky('#0c1418', '#5a6a6a', '#2a3438') + mist(200, '#8aa0a0', .6, 90) + skyline(r, 260, '#141e22', { hmin: 20, hmax: 70, wmin: 26, wmax: 44, win: '#c8ff9a', lit: .06 }) + sea(r, 258, '#1e2c30', '#0a1214', '#8aa0a0', 14),
    // 게이트, 사이버
    gate: r => sky('#0a0a18', '#2a1a4a', '#140e2a') + skyline(r, 300, '#121224', { hmin: 50, hmax: 160, win: '#8a7aff', lit: .1 }) + glow(200, 150, 150, '#8a5aff', .5) + E(200, 150, 70, 100, '#0a0418', ` stroke="#b08aff" stroke-width="6"`) + E(200, 150, 56, 84, 'none', ` stroke="#ff4af0" stroke-width="2" opacity=".7"`) + parts(r, 'spark', '#d0b0ff', 20),
    dungeon: r => R(0, 0, 400, 300, '#1a1820') + floor(220, '#24222a', '#0a0a10') + Array.from({ length: 40 }, (_, i) => R((i % 8) * 52 - (Math.floor(i / 8) % 2) * 26, Math.floor(i / 8) * 44, 50, 42, '#2a2832', ` stroke="#121016" stroke-width="3"`)).join('').replace(/^/, '') + R(150, 90, 100, 130, '#06050a', OL(3)) + [70, 330].map(x => R(x - 3, 100, 6, 20, '#4a3020') + glow(x, 96, 30, '#ffb050', .6) + P(`M${x} 84 Q${x - 6} 94 ${x} 100 Q${x + 6} 94 ${x} 84 Z`, '#ffd27a')).join(''),
    redgate: r => sky('#1a0408', '#5a0a1a', '#2a0610') + skyline(r, 300, '#14060a', { hmin: 50, hmax: 160, win: '#ff5a5a', lit: .08 }) + glow(200, 150, 150, '#ff2a3a', .6) + E(200, 150, 70, 100, '#120004', ` stroke="#ff4a4a" stroke-width="6"`) + parts(r, 'ember', '#ff6a6a', 30),
    station: r => sky('#02030a', '#0a1430') + stars(r, 120, '#ffffff', 300) + glow(320, 260, 200, '#3a8aff', .35) + C(320, 300, 140, '#1a4a8a') + P('M180 300 Q320 120 460 300 Z', '#2a6ab0', ' opacity=".5"') + R(40, 110, 200, 14, '#9aa4b0', OL(2)) + R(120, 80, 40, 80, '#c8d0d8', OL(2)) + R(48, 90, 60, 50, '#2a4a8a', OL(1.6)) + R(172, 90, 60, 50, '#2a4a8a', OL(1.6)) + LN('M48 115 L108 115 M172 115 L232 115', '#9ae0ff', 1, ' opacity=".6"') + C(140, 120, 6, '#3df0ff'),
    cyber: r => sky('#06020e', '#3a0a4a', '#1a0626') + skyline(r, 300, '#14081e', { hmin: 80, hmax: 240, wmin: 20, wmax: 50, win: '#3df0ff', lit: .2 }) + skyline(r, 300, '#0a0410', { hmin: 30, hmax: 120, win: '#ff4af0', lit: .2 }) + LN('M0 200 L400 160', '#3df0ff', 2, ' opacity=".5"') + parts(r, 'rain', '#ff7af0', 40),
    void: r => sky('#020108', '#0a0420') + stars(r, 140, '#e8e0ff', 300) + glow(120, 90, 140, '#7a3aff', .35) + glow(300, 220, 160, '#ff3a8a', .25) + C(330, 70, 20, '#2a1a4a', OL(1.6)) + E(330, 70, 34, 6, 'none', ` stroke="#c8a6ff" stroke-width="2" opacity=".7"`),
    // 생활
    home: r => R(0, 0, 400, 300, '#e8dcc8') + R(0, 230, 400, 70, '#a87a52') + R(240, 40, 120, 110, '#9ad0f0', OL(3)) + LN('M300 40 L300 150 M240 95 L360 95', INK, 3) + R(30, 180, 140, 60, '#5a7ab0', OL(2.4)) + R(30, 170, 140, 16, '#f0f0f0', OL(2)) + R(200, 200, 30, 40, '#7a5a3a', OL(2)),
    hospital: r => R(0, 0, 400, 300, '#dfe8e8') + R(0, 230, 400, 70, '#b8c8c8') + R(40, 40, 120, 90, '#a8d8f0', OL(3)) + R(200, 170, 170, 50, '#f4f8f8', OL(2.4)) + R(330, 60, 6, 110, '#8a9aa0') + R(320, 60, 26, 30, '#cfe8f0', OL(1.6)) + LN('M60 160 L80 160 L86 146 L94 176 L100 160 L130 160', '#2ac07a', 2.4),
    school: r => BG.classroom(r),
    village: r => sky('#5aa0e0', '#fff0d0', '#a8d0f0') + hills(r, 220, 40, '#7ab05a', 3) + lm('hanok', 120, 250, .8, '#5a3a2a', '#ffe0a0') + tree(300, 250, 90, '#3a7a3a') + R(0, 248, 400, 52, '#9ac07a'),
    forest: r => sky('#3a6a4a', '#d8f0c0', '#8ac08a') + rays(140, -10, '#fffbe0', 6, .12) + trees(r, 220, '#2a5a32', 12, 70, 130) + R(0, 220, 400, 80, '#3a6a3a') + trees(r, 300, '#1a3a1e', 6, 120, 200) + parts(r, 'leaf', '#8ad06a', 14),
    mountain: r => sky('#3a6ab0', '#e8f0ff', '#9ac0e8') + ridge(r, 160, 100, '#6a7a98', { step: 80, snow: '#ffffff' }) + ridge(r, 230, 60, '#3a4a5a', { step: 60 }) + ridge(r, 290, 30, '#1a2430', { step: 50 }),
    plain: r => sky('#2a2a3a', '#6a6a7a'),
    title: r => sky('#04030c', '#3a0a1a', '#120826') + stars(r, 110, '#ffffff', 260) + glow(200, 96, 170, '#c8a6ff', .28) + LN('M120 14 L170 60 L152 80 L226 132 L206 150 L270 206', '#ff3a4a', 9, ' opacity=".3"') + LN('M120 14 L170 60 L152 80 L226 132 L206 150 L270 206', '#ffd0d0', 2.2) + glow(190, 104, 46, '#ff3a62', .8) + E(190, 104, 26, 9, '#f6f1e6', OL(2)) + C(190, 104, 7, '#ff3a62') + C(190, 104, 2.6, INK) + P('M300 36 L396 6 L384 20 Z', '#ff3a3a', ' opacity=".85"') + glow(300, 38, 30, '#ff3a3a', .9) + C(300, 38, 5, '#fff') + lm('pyramids', 46, 300, .42, '#0c0814', '#1a1224') + lm('tokyo', 128, 300, .5, '#0c0814', '#1a1224') + lm('bigben', 196, 300, .5, '#0c0814', '#ffd890') + lm('liberty', 300, 300, .62, '#0c0814', '#ff6a5a') + lm('onion', 360, 300, .42, '#0c0814') + skyline(r, 300, '#07050c', { hmin: 6, hmax: 46, win: '#ffd890', lit: .18 }),
    comet: r => sky('#04030c', '#3a1020', '#14081e') + stars(r, 100, '#ffffff', 240) + P('M60 60 L330 120 L326 128 Z', '#ff5a4a', ' opacity=".5"') + glow(330, 124, 40, '#ff3a3a', .9) + C(330, 124, 7, '#fff') + skyline(r, 300, '#0c0a14', { hmin: 10, hmax: 70, win: '#ffd890', lit: .2 })
  };
  function bg(key, seed = 1) {
    const f = BG[key] || BG.plain;
    return f(rng(hash(key + ':' + seed)));
  }

  /* ───────────── 괴물 ───────────── */
  // 반쪽 윤곽(가운데 위→가운데 아래)을 대칭으로: 칠하고, 바깥선만 긋고, 오른쪽(빛 반대) 반에 그늘.
  function sym(d, fill, shade = .22, w = 2.6) {
    return P(d + ' Z', fill) + P(M4(d) + ' Z', fill) + P(M4(d) + ' Z', '#000', ` opacity="${shade}"`) + LN(d, INK, w) + LN(M4(d), INK, w);
  }
  function eyesSym(d, col, glowOn = true) { return (glowOn ? P(d, col, ' opacity=".35" transform="translate(0 0) scale(1)"') : '') + P(d, col, OL(1.6)) + P(M4(d), col, OL(1.6)); }
  function wolfHead(col, eye, o = {}) {
    const sh = dk(col, .3);
    let s = '';
    if (o.mane) s += sym('M200 40 L170 36 L150 14 L140 50 L104 30 L110 76 L64 70 L86 110 L40 124 L78 150 L40 186 L84 196 L60 236 L110 236 L104 274 L150 262 L200 292', o.mane, .25);
    s += sym('M200 92 C186 88 168 86 156 90 L128 28 L112 108 C100 120 90 128 76 132 L94 146 L66 164 L92 174 L74 196 L106 202 L96 226 L136 230 C150 248 170 262 200 268', col, .26);
    s += P('M150 92 L130 44 L121 104 Z', mix(col, '#ff8aa0', .35)) + P(M4('M150 92 L130 44 L121 104 Z'), mix(sh, '#ff8aa0', .3));
    s += LN('M200 112 L188 102 M178 122 L160 112 M108 160 L128 166 M96 190 L118 192', dk(col, .45), 1.8) + LN(M4('M200 112 L188 102 M178 122 L160 112 M108 160 L128 166 M96 190 L118 192'), dk(col, .6), 1.8);
    s += sym('M200 150 C186 152 176 170 172 196 C170 206 176 214 188 216 L200 218', lt(col, .08), .18, 2);
    s += P('M188 196 Q200 190 212 196 Q210 208 200 211 Q190 208 188 196 Z', INK);
    s += glowE(eye, [[156, 138, 188, 148, 182, 157, 162, 153]]);
    s += P('M178 216 Q200 226 222 216 Q218 246 200 254 Q182 246 178 216 Z', '#3a0a10', OL(2)) + P('M182 216 L186 236 L191 218 Z M209 218 L214 236 L218 216 Z M188 250 L191 238 L195 251 Z M205 251 L209 238 L212 250 Z', '#f4efe4', OL(1.2));
    s += LN('M156 136 L192 144', INK, 3.4) + LN(M4('M156 136 L192 144'), INK, 3.4);
    return s;
  }
  // 빛나는 눈: [x1 y1 x2 y2 x3 y3 x4 y4] 왼쪽 눈 사각형, 오른쪽은 대칭.
  function glowE(eye, list, pupil = true) {
    let s = '';
    for (const q of list) {
      const d = `M${q[0]} ${q[1]} L${q[2]} ${q[3]} L${q[4]} ${q[5]} L${q[6]} ${q[7]} Z`;
      const cx = (q[0] + q[2] + q[4] + q[6]) / 4, cy = (q[1] + q[3] + q[5] + q[7]) / 4;
      s += glow(cx, cy, 26, eye, .55) + glow(400 - cx, cy, 26, eye, .55) + P(d, lt(eye, .45), OL(1.6)) + P(M4(d), lt(eye, .45), OL(1.6));
      if (pupil) s += E(cx, cy, 1.8, 4.4, INK) + E(400 - cx, cy, 1.8, 4.4, INK);
    }
    return s;
  }
  function body(col, w = 1) { return sym(`M200 230 C170 228 120 226 ${f1(200 - 130 * w)} 250 C${f1(200 - 170 * w)} 262 ${f1(200 - 190 * w)} 284 ${f1(200 - 196 * w)} 306 L200 306`, col, .3); }
  function snakeHead(col, eye, o = {}) {
    let s = '';
    if (o.hood) s += sym('M200 50 C160 50 128 86 132 132 C136 156 166 170 200 172', dk(col, .1), .3);
    if (o.horns) s += P('M182 56 C170 34 160 22 136 12 C154 30 162 44 172 62 Z', o.horns, OL(2)) + P(M4('M182 56 C170 34 160 22 136 12 C154 30 162 44 172 62 Z'), dk(o.horns, .2), OL(2));
    s += sym('M200 40 C184 40 170 46 164 60 C156 78 154 96 166 108 C176 118 188 124 200 126', col, .26);
    s += LN('M200 52 L190 62 L200 72 M176 60 L186 70', dk(col, .35), 1.6);
    s += glowE(eye, [[170, 76, 190, 82, 186, 89, 172, 86]], true);
    s += P('M180 104 Q200 112 220 104 Q216 124 200 128 Q184 124 180 104 Z', '#3a0a10', OL(1.8)) + P('M184 104 L188 120 L192 106 Z M208 106 L212 120 L216 104 Z', '#f4efe4', OL(1));
    if (o.fork !== false) s += LN('M200 124 L200 144 M200 144 L194 152 M200 144 L206 152', '#d23a4a', 2);
    return s;
  }
  function serpentBody(d, col, w = 44) { return LN(d, INK, w + 7) + LN(d, col, w) + LN(d, dk(col, .35), w * .9, ` stroke-dasharray="3 10" opacity=".55"`) + LN(d, lt(col, .4), w * .22, ' opacity=".45"'); }
  function wingHalf(col, bone, feather) {
    if (feather) {
      let s = '';
      for (let i = 0; i < 7; i++) { const a = -2.7 + i * .24, x = 170 + Math.cos(a) * 165, y = 150 + Math.sin(a) * 120; s += P(`M172 150 Q${f1((172 + x) / 2)} ${f1((150 + y) / 2 - 18)} ${f1(x)} ${f1(y)} Q${f1((172 + x) / 2 + 8)} ${f1((150 + y) / 2 + 10)} 172 162 Z`, i % 2 ? col : dk(col, .1), OL(1.8)); }
      return s;
    }
    return P('M172 152 C120 60 60 40 8 58 C30 78 38 90 42 110 C58 100 70 104 76 122 C90 112 104 116 110 132 C124 126 140 132 150 152 Z', col, OL(2.4)) + LN('M172 152 L8 58 M168 146 L42 110 M166 146 L76 122 M164 148 L110 132', bone, 2.6);
  }
  const CR = {
    wolf: o => body(o.col, 1.1) + wolfHead(o.col, o.eye || '#ffd84d') + (o.chain ? chain(-10, 250, 160, 262, 9) + chain(240, 262, 410, 250, 9) : ''),
    lion: o => body(o.col, 1.1) + wolfHead(o.col, o.eye || '#ffd84d', { mane: o.mane || dk(o.col, .35) }),
    cerberus: o => body(o.col, 1.4) + `<g transform="translate(-92 56) scale(.74)">${wolfHead(o.col, o.eye)}</g><g transform="translate(196 56) scale(.74)">${wolfHead(o.col, o.eye)}</g>` + `<g transform="translate(20 -16) scale(.9)">${wolfHead(o.col, o.eye)}</g>`,
    serpent: o => serpentBody('M-30 320 C40 250 20 190 110 196 C200 202 250 270 320 214 C370 170 300 120 240 136 C200 146 196 130 200 112', o.col) + snakeHead(o.col, o.eye || '#ffd84d', { hood: o.hood, horns: o.horns }),
    hydra: o => { let s = ''; const ends = [[90, 120], [150, 70], [250, 70], [310, 120], [200, 50]]; ends.forEach(([x, y]) => { s += serpentBody(`M200 300 C200 240 ${f1((200 + x) / 2)} ${f1(y + 90)} ${x} ${y + 40}`, o.col, 28); }); ends.forEach(([x, y]) => { s += `<g transform="translate(${f1(x - 200 * .55)} ${f1(y - 40 * .55 - 10)}) scale(.55)">${snakeHead(o.col, o.eye, { horns: o.horns })}</g>`; }); return s + sym('M200 250 C160 250 110 270 90 306 L200 306', o.col, .3); },
    dragon: o => wingHalf(o.wing || dk(o.col, .2), dk(o.col, .5)) + P(M4(wingHalf(o.wing || dk(o.col, .2), dk(o.col, .5)).match(/d="([^"]+)"/)[1]), dk(o.wing || dk(o.col, .2), .25), OL(2.4)) + LN(M4('M172 152 L8 58 M168 146 L42 110 M166 146 L76 122 M164 148 L110 132'), dk(o.col, .55), 2.6) + serpentBody('M200 320 C190 270 230 230 210 180 C196 150 196 130 200 112', o.col, 56) + sym('M200 200 C180 200 166 214 162 236 L200 244', lt(o.col, .2), .2, 2) + snakeHead(o.col, o.eye || '#ffb02e', { horns: o.horns || '#e8dcc2', fork: false }) + (o.fire ? P('M180 124 Q200 170 170 230 Q200 200 230 230 Q200 170 220 124 Z', '#ffb02e', ' opacity=".85"') : ''),
    giant: o => {
      const c = o.col, sh = dk(c, .3);
      let s = sym('M200 58 C178 58 162 72 160 94 C158 112 164 126 172 134 L152 148 C110 152 70 162 48 192 C32 216 26 252 22 306 L200 306', c, .3, 3);
      s += LN('M200 170 C176 190 140 192 120 176 M200 222 L200 300 M150 214 C160 240 168 262 170 300', dk(c, .4), 2) + LN(M4('M200 170 C176 190 140 192 120 176 M150 214 C160 240 168 262 170 300'), dk(c, .5), 2);
      s += P('M172 96 L200 104 L228 96 L226 108 L200 116 L174 108 Z', sh, ' opacity=".7"');
      if (o.n === 1) s += glow(200, 104, 40, o.eye, .7) + E(200, 104, 15, 10, lt(o.eye, .4), OL(2)) + E(200, 104, 4, 8, INK);
      else s += glowE(o.eye, [[176, 100, 193, 104, 191, 109, 178, 107]], false);
      if (o.beard) s += P('M172 124 L178 160 L188 150 L194 176 L200 160 L206 176 L212 150 L222 160 L228 124 Q200 136 172 124 Z', o.beard, OL(2));
      if (o.hair === 'flame') s += P('M164 92 C150 60 168 50 162 20 C182 36 186 26 192 6 C200 26 214 20 216 0 C224 30 240 30 240 56 C248 70 238 84 236 92 C226 70 174 70 164 92 Z', '#ff6a2b', OL(2)) + P('M180 80 C176 60 190 52 188 34 C200 46 206 40 210 28 C216 50 224 60 220 80 Z', '#ffe07a');
      if (o.hair === 'ice') s += P('M162 90 L150 40 L172 70 L176 20 L192 64 L200 10 L208 64 L224 20 L228 70 L250 40 L238 90 C226 70 174 70 162 90 Z', '#dff4ff', OL(2));
      if (o.crown) s += P('M168 70 L172 40 L186 56 L200 30 L214 56 L228 40 L232 70 Z', '#e2b84a', OL(2));
      if (o.horns) s += P('M170 78 C150 60 140 36 150 10 C160 34 172 52 186 66 Z', o.horns, OL(2)) + P(M4('M170 78 C150 60 140 36 150 10 C160 34 172 52 186 66 Z'), dk(o.horns, .2), OL(2));
      if (o.cracks) s += LN('M120 200 L140 230 L130 260 M90 230 L110 250 M240 190 L260 220 L250 250 M290 230 L300 260 M196 140 L204 170', o.cracks, 3);
      if (o.scythe) s += LN('M340 300 L300 40', '#5a4a3a', 8) + P('M300 40 C340 30 380 60 392 110 C370 80 340 66 304 64 Z', '#c8ccd4', OL(2));
      if (o.club) s += LN('M60 300 L80 120', '#6a4a2a', 18) + LN('M60 300 L80 120', INK, 1);
      return s;
    },
    golem: o => {
      const c = o.col;
      let s = sym('M200 70 L170 70 L166 120 L120 126 L70 140 L56 200 L60 306 L200 306', c, .3, 3);
      s += sym('M200 60 L176 60 L172 96 L178 116 L200 120', lt(c, .1), .25, 2.4);
      s += P('M180 84 L220 84 L218 94 L182 94 Z', o.eye, OL(1.4)) + glow(200, 89, 40, o.eye, .6);
      s += C(200, 190, 20, o.eye, OL(2)) + glow(200, 190, 50, o.eye, .5) + LN('M120 160 L180 170 M220 170 L280 160 M100 220 L140 240 M260 240 L300 220', dk(c, .45), 2.4);
      if (o.mech) s += P('M64 140 L30 120 L36 176 L70 180 Z', dk(c, .2), OL(2)) + P(M4('M64 140 L30 120 L36 176 L70 180 Z'), dk(c, .35), OL(2)) + R(30, 104, 30, 14, '#3a3f4a', OL(1.6)) + C(60, 111, 3, o.eye);
      return s;
    },
    angel: o => {
      let s = '';
      const wc = o.wing || '#fff6e0';
      s += wingHalf(wc, dk(wc, .2), true) + `<g transform="translate(400 0) scale(-1 1)">${wingHalf(dk(wc, .08), dk(wc, .25), true)}</g>`;
      s += `<g transform="rotate(180 200 150)" opacity=".85">${wingHalf(dk(wc, .05), dk(wc, .2), true)}</g><g transform="translate(400 0) scale(-1 1) rotate(180 200 150)" opacity=".85">${wingHalf(dk(wc, .12), dk(wc, .25), true)}</g>`;
      const rc = o.ring || '#e2b84a';
      [[0, 100, 40], [60, 96, 38], [-60, 96, 38]].forEach(([a, rx, ry]) => { s += `<g transform="rotate(${a} 200 150)">${E(200, 150, rx, ry, 'none', ` stroke="${INK}" stroke-width="14"`)}${E(200, 150, rx, ry, 'none', ` stroke="${rc}" stroke-width="8"`)}</g>`; for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2 + .3, x = 200 + Math.cos(t) * rx, y = 150 + Math.sin(t) * ry, ca = Math.cos(a / 57.3), sa = Math.sin(a / 57.3), X = 200 + (x - 200) * ca - (y - 150) * sa, Y = 150 + (x - 200) * sa + (y - 150) * ca; s += E(X, Y, 7, 4.4, '#fffaf0', OL(1.2)) + C(X, Y, 2.6, o.eye || '#3aa0ff'); } });
      s += glow(200, 150, 50, o.eye || '#fff6c0', .8) + E(200, 150, 16, 10, '#fffaf0', OL(2)) + C(200, 150, 6, o.eye || '#3aa0ff') + C(200, 150, 2.4, INK);
      return s;
    },
    eldritch: o => {
      const c = o.col;
      let s = wingHalf(dk(c, .35), dk(c, .6)) + P(M4(wingHalf(dk(c, .35), dk(c, .6)).match(/d="([^"]+)"/)[1]), dk(c, .45), OL(2.4));
      s += sym('M200 30 C160 30 136 60 134 100 C132 130 144 150 156 166 C164 176 180 184 200 186', c, .3, 3);
      s += LN('M200 50 C186 60 172 80 170 110 M152 70 C150 90 152 110 160 130', dk(c, .4), 2);
      for (let i = 0; i < 6; i++) { const x = 156 + i * 17.6, d = `M${f1(x)} 170 C${f1(x + (i < 3 ? -20 : 20))} 220 ${f1(x + (i % 2 ? 24 : -24))} 250 ${f1(x + (i < 3 ? -30 : 30))} 300`; s += LN(d, INK, 15 - Math.abs(i - 2.5) * 1.5) + LN(d, i > 2 ? dk(c, .2) : c, 10 - Math.abs(i - 2.5) * 1.5); }
      s += glowE(o.eye || '#ffe34d', [[160, 120, 186, 124, 184, 134, 162, 131]], true);
      if (o.sea) s += sea(rng(7), 268, '#0c3a3a', '#02080a', '#3affc8', 10);
      return s;
    },
    kraken: o => {
      const c = o.col; let s = '';
      [[40, 300, 60, 60], [110, 300, 120, 30], [300, 300, 280, 40], [370, 300, 350, 70], [180, 300, 170, 90], [230, 300, 250, 100]].forEach(([x0, y0, x1, y1], i) => { const d = `M${x0} ${y0} C${x0 + (i % 2 ? 40 : -40)} ${y0 - 120} ${x1 + (i % 2 ? -50 : 50)} ${y1 + 60} ${x1} ${y1}`; s += LN(d, INK, 28) + LN(d, c, 22) + LN(d, lt(c, .3), 7, ` stroke-dasharray="2 9"`); });
      s += glow(200, 250, 70, o.eye || '#ffe34d', .7) + E(200, 250, 30, 18, lt(o.eye || '#ffe34d', .3), OL(2.4)) + E(200, 250, 6, 15, INK);
      return s + sea(rng(9), 262, '#0e3a5a', '#02101a', '#9ad8ff', 14);
    },
    bird: o => {
      const c = o.col;
      let s = wingHalf(c, dk(c, .3), true) + `<g transform="translate(400 0) scale(-1 1)">${wingHalf(dk(c, .15), dk(c, .4), true)}</g>`;
      s += sym('M200 90 C182 90 172 104 172 122 C172 140 160 160 162 196 C164 230 180 260 200 280', o.belly || lt(c, .2), .2, 2.6);
      s += sym('M200 70 C188 70 178 80 178 94 C178 108 188 116 200 118', c, .25, 2.4) + P('M192 100 L200 122 L208 100 Z', o.beak || '#e2b84a', OL(1.6));
      if (o.crest) s += P('M196 72 C190 50 200 36 194 16 C210 30 214 50 206 72 Z', o.crest, OL(1.6));
      s += glowE(o.eye || '#ffd84d', [[182, 88, 194, 90, 193, 96, 183, 95]], true);
      if (o.flame) s += P('M180 270 C170 290 186 300 176 320 L224 320 C214 300 230 290 220 270 Z', '#ffb02e', OL(2));
      return s;
    },
    swarm: o => {
      const r = rng(hash('sw' + (o.seed || 0))); let s = '', a = '', b = '';
      for (let i = 0; i < 34; i++) { const x = 60 + r() * 280, y = 60 + r() * 220, rr = 18 + r() * 34; a += C(x, y, rr + 2.4, INK); b += C(x, y, rr, i % 3 ? o.col : dk(o.col, .2)); }
      s += a + b;
      for (let i = 0; i < 26; i++) { const x = 70 + r() * 260, y = 70 + r() * 200; s += C(x, y, 2.4, o.eye) + C(x + 7, y, 2.4, o.eye); }
      return s + glowE(o.eye, [[150, 150, 186, 160, 182, 172, 154, 166]], false) + P('M160 220 Q200 250 240 220 Q230 256 200 262 Q170 256 160 220 Z', INK);
    },
    blob: o => {
      const r = rng(hash('bl' + (o.seed || 0))); let a = '', b = '', s = '';
      for (let i = 0; i < 16; i++) { const x = 90 + r() * 220, y = 130 + r() * 150, rr = 34 + r() * 40; a += C(x, y, rr + 3, INK); b += C(x, y, rr, o.col); }
      s = a + b;
      for (let i = 0; i < 9; i++) { const x = 100 + r() * 200, y = 140 + r() * 120, rr = 5 + r() * 10; s += C(x, y, rr, '#f6f1e6', OL(1.4)) + C(x, y, rr * .45, o.eye); }
      return s + P('M150 250 Q200 280 250 250 Q240 286 200 290 Q160 286 150 250 Z', '#1a0a10', OL(2)) + LN('M160 256 L166 270 M180 262 L184 276 M200 264 L200 280 M220 262 L216 276 M240 256 L234 270', '#f4efe4', 2.4);
    },
    spider: o => {
      let s = '';
      for (let i = 0; i < 4; i++) { const d = `M180 ${170 + i * 12} C${120 - i * 10} ${110 + i * 20} ${70 - i * 6} ${140 + i * 30} ${30 + i * 16} ${300}`; s += LN(d, INK, 13) + LN(d, o.col, 8) + LN(M4(d), INK, 13) + LN(M4(d), dk(o.col, .2), 8); }
      s += sym('M200 120 C160 120 140 150 140 190 C140 240 170 280 200 290', o.col, .3) + sym('M200 100 C180 100 166 112 166 130 C166 150 180 162 200 164', lt(o.col, .1), .25);
      for (const [x, y, rr] of [[188, 122, 5], [176, 132, 4], [190, 140, 3.4], [178, 116, 2.6]]) s += glow(x, y, 10, o.eye, .6) + C(x, y, rr, o.eye) + C(400 - x, y, rr, o.eye);
      return s + LN('M190 160 L186 176 M210 160 L214 176', '#f4efe4', 3);
    },
    // 우주적 존재
    azathoth: o => { const r = rng(31); let s = glow(200, 150, 190, '#ff4ab0', .35), a = '', b = ''; for (let i = 0; i < 40; i++) { const x = 200 + (r() - .5) * 300, y = 150 + (r() - .5) * 220, rr = 14 + r() * 36; a += C(x, y, rr + 3, INK); b += C(x, y, rr, mix('#3a0a4a', '#ff4ab0', r() * .6)); } s += a + b; for (let i = 0; i < 18; i++) { const x = 200 + (r() - .5) * 280, y = 150 + (r() - .5) * 200, rr = 4 + r() * 9; s += C(x, y, rr, '#fff6c0', OL(1.2)) + C(x, y, rr * .4, INK); } return s + glow(200, 150, 60, '#ffffff', .8) + C(200, 150, 18, '#fff', OL(2)) + C(200, 150, 7, '#ff3a8a'); },
    chaos: o => { const r = rng(41); let s = ''; for (let i = 0; i < 14; i++) { const x = r() * 400, y = r() * 300, w = 40 + r() * 70; s += P(`M${f1(x)} ${f1(y)} L${f1(x + w)} ${f1(y + w * .3)} L${f1(x + w * .6)} ${f1(y + w)} L${f1(x - w * .3)} ${f1(y + w * .6)} Z`, ['#ff3a62', '#3df0ff', '#ffe34d', '#8f8cff', '#72dd6a', '#fff'][i % 6], ` opacity=".28"${OL(2)}`); } return s + glow(200, 150, 120, '#000', .9) + E(200, 150, 70, 46, '#000', OL(3)) + crack(r, 200, 60, 180, '#ffffff', 2) + E(200, 150, 30, 18, '#f6f1e6', OL(2)) + C(200, 150, 12, '#ff3a62') + C(200, 150, 5, INK); },
    ginnunga: o => R(0, 0, 200, 300, '#7fdcff', ' opacity=".35"') + R(200, 0, 200, 300, '#ff6a2b', ' opacity=".35"') + Art.fxBack('ice', 200, 300, 3) + `<g transform="translate(200 0)">${Art.fxBack('fire', 200, 300, 4)}</g>` + P('M200 0 C170 80 230 150 186 300 L214 300 C260 150 200 80 216 0 Z', '#000', OL(2)) + glow(202, 150, 70, '#fff', .5) + E(202, 150, 12, 44, '#fff6e0', OL(2)) + E(202, 150, 5, 30, INK),
    apophis: o => sun(200, 150, 56, '#1a0a00') + C(200, 150, 56, 'none', ` stroke="#ffb02e" stroke-width="6"`) + serpentBody('M60 300 C20 200 80 60 200 70 C320 80 360 180 300 240 C240 290 140 270 120 200 C104 150 150 110 200 112', '#3a2a5a', 40) + `<g transform="translate(0 0)">${snakeHead('#3a2a5a', '#ffb02e', { hood: true })}</g>` + stars(rng(5), 30, '#fff', 300),
    tiamat: o => { let s = ''; const id = uid('tm'); const cl = `<defs><pattern id="${id}" width="400" height="300" patternUnits="userSpaceOnUse">${R(0, 0, 400, 300, '#1a1060')}${stars(rng(11), 90, '#e8e0ff', 300)}</pattern></defs>`; s += cl; s += CR.hydra({ col: `url(#${id})`, eye: '#3df0ff', horns: '#c8a6ff' }); return s.replace(/stroke="url\(#[^)]+\)"/g, m => m); },
    omega: o => C(330, 60, 46, '#2a6ab0', OL(2)) + P('M300 40 Q330 30 360 50', 'none', ` stroke="#9ad8ff" stroke-width="3"`) + glow(200, 170, 160, '#ff6a2b', .4) + C(200, 170, 110, '#0a0408', OL(3)) + Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2, x = 200 + Math.cos(a) * 110, y = 170 + Math.sin(a) * 110, x2 = 200 + Math.cos(a) * 78, y2 = 170 + Math.sin(a) * 78; return P(`M${f1(x + Math.cos(a + 1.57) * 9)} ${f1(y + Math.sin(a + 1.57) * 9)} L${f1(x2)} ${f1(y2)} L${f1(x - Math.cos(a + 1.57) * 9)} ${f1(y - Math.sin(a + 1.57) * 9)} Z`, '#f4efe4', OL(1.4)); }).join('') + glow(200, 170, 50, '#ff6a2b', .9) + E(200, 60, 40, 14, '#ff6a2b', OL(2)) + E(200, 60, 8, 12, INK),
    entropy: o => { let s = glow(200, 150, 180, '#8f8cff', .3); for (let i = 0; i < 3; i++) s += E(200, 150, 150 - i * 30, 40 - i * 8, 'none', ` stroke="#c8a6ff" stroke-width="2" opacity=".6" transform="rotate(${-20 + i * 20} 200 150)"`); s += sym('M200 30 C170 30 150 56 150 90 L140 150 C120 200 100 250 90 306 L200 306', '#14121e', .25, 3); s += P('M180 150 L220 150 L204 180 L220 210 L180 210 L196 180 Z', '#f4efe4', OL(1.6)) + P('M186 196 L214 196 L220 210 L180 210 Z', '#c8a6ff'); s += parts(rng(3), 'ash', '#c8a6ff', 40); return s + E(186, 92, 6, 3, '#c8a6ff') + E(214, 92, 6, 3, '#c8a6ff'); }
  };
  function creature(f) { const fn = CR[f.c] || CR.blob; return fn(f); }

  /* ───────────── 합성 ───────────── */
  function figure(f, seed) {
    if (!f) return '';
    if (f.c) return creature(f);
    if (f.pp) return f.pp.map((sp, i) => `<g transform="translate(${i ? 196 : -6} 54) scale(.7)">${Art.fxBack(sp.el, 300, 360, seed + i)}${Art.portrait(sp, seed + 'x' + i)}</g>`).join('');
    const sp = f.p, k = f.k || .86, x = (400 - 300 * k) / 2 + (f.dx || 0), y = 300 - 360 * k + (f.dy || 0);
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${k})">${f.nofx ? '' : Art.fxBack(sp.el, 300, 360, seed)}${Art.portrait(sp, seed)}${f.nofx ? '' : Art.fxFront(sp.el, 300, 360, seed)}</g>`;
  }
  function itemAt(kind, col, x, y, k) { return glow(x, y, 80 * k, col || '#ffe9a8', .5) + `<g transform="translate(${f1(x - 100 * k)} ${f1(y - 100 * k)}) scale(${k})">${Art.item(kind, col)}</g>`; }
  function scene(o = {}) {
    const seed = o.seed ?? 1;
    let s = bg(o.bg || 'plain', seed);
    if (o.tint) s += R(0, 0, 400, 300, o.tint, ' opacity=".28"');
    if (o.focus) s += focus(rng(hash('f' + seed)), o.focus === true ? '#ffffff' : o.focus, 70);
    if (o.fx && !(o.fig && o.fig.p)) s += Art.fxBack(o.fx, 400, 300, seed);
    if (o.fig) s += figure(o.fig, seed);
    if (o.item) s += itemAt(o.item[0], o.item[1], o.fig ? 318 : 200, o.fig ? 210 : 150, o.fig ? .5 : .9);
    if (o.fx && !(o.fig && o.fig.p)) s += Art.fxFront(o.fx, 400, 300, seed);
    s += finish(o.tone ?? .12);
    return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${s}</svg>`;
  }
  // 얼굴만 잘라낸 작은 초상
  function face(sp, seed = 'f') { return `<svg viewBox="72 40 156 156" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="0" y="0" width="300" height="360" fill="${sp.el ? dk(ec(sp.el), .7) : '#2a2a34'}"/>${Art.portrait(sp, seed)}</svg>`; }
  function figSvg(f, seed = 'g') { return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${figure(f, seed)}</svg>`; }
  return { bg, scene, face, figure, figSvg, creature, BG, CR, LMK, glow, focus, finish };
})();
