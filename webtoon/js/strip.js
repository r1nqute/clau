/* 원고 엔진: 세로로 내려 읽는 웹툰 원고를 데이터로 받아 화면에 앉힌다.
   원고는 너비 720칸짜리 종이라고 생각하고 자리를 적는다. 화면이 좁아지면 그림과 글자가 같은 비율로 줄어든다.
   원고 쓰는 법은 README.md 의 「원고 쓰는 법」 참고. */
(function () {
  'use strict';
  const W = 720, NS = 'http://www.w3.org/2000/svg';
  const F = {
    say: '"T Say","Nanum Gothic",sans-serif', shout: '"T Shout","Nanum Gothic",sans-serif', nar: '"T Nar","Nanum Myeongjo",serif',
    win: '"T Win","Noto Sans KR",sans-serif', hand: '"T Hand","T Say",cursive', big: '"T Big","T Shout",sans-serif', brush: '"T Brush","T Shout",cursive',
    pen: '"T Pen","T Say",cursive', num: '"T Num","Arial Narrow",sans-serif', intl: '"T Win","T Intl","Noto Sans",sans-serif', jp: '"T Win","T JP","T Intl",sans-serif', cute: '"T Cute","T Shout",sans-serif'
  };
  const INK = '#15151a', RED = '#e23a2c', NAVY = '#27508f';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const r1 = n => Math.round(n * 10) / 10;
  const lines = t => Array.isArray(t) ? t : String(t).split('|');

  /* 같은 글이면 언제 그려도 같은 모양이 나오는 난수 */
  function rng(str) {
    let h = 2166136261;
    for (const c of String(str)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return () => { h |= 0; h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  /* ---------- 글자 재기 ---------- */
  const ctx = document.createElement('canvas').getContext('2d');
  const UNIT = 0.94, MS = 1.14;                        // ◈ 표시가 차지하는 너비, 수식 글자를 키우는 비율(글자 크기 대비)
  function measure(text, size, font, ls = 0) {
    ctx.font = `${size}px ${font}`;
    let w = 0;
    for (const part of split(text)) w += part.u ? size * UNIT : part.m ? MATH.width(part.m, size * MS) + size * .1 : ctx.measureText(part.t).width + ls * [...part.t].length;
    return w;
  }
  /* 글 안의 표시: *강조*, ◈, $수식$ */
  function split(text) {
    const out = []; let em = false, buf = '', math = false;
    const flush = () => { if (buf) out.push(math ? { m: buf, em } : { t: buf, em }); buf = ''; };
    for (const c of String(text)) {
      if (c === '$') { flush(); math = !math; } else if (math) buf += c; else if (c === '*') { flush(); em = !em; } else if (c === '◈') { flush(); out.push({ u: 1, em }); } else buf += c;
    }
    flush(); return out;
  }
  /* 한 줄을 (x, y) 에 앉힌다. y 는 글자 밑줄. align: m 가운데, l 왼쪽, r 오른쪽 */
  function row(text, x, y, o) {
    const { size, font, fill = INK, align = 'm', ls = 0, em = {}, extra = '' } = o;
    const w = measure(text, size, font, ls), parts = split(text);
    let cx = align === 'm' ? x - w / 2 : align === 'r' ? x - w : x, s = '';
    for (const p of parts) {
      if (p.u) { s += `<use href="#tu" x="${r1(cx + size * .06)}" y="${r1(y - size * .77)}" width="${r1(size * .82)}" height="${r1(size * .82)}" fill="${p.em && em.fill || fill}"/>`; cx += size * UNIT; continue; }
      if (p.m) { const mw = MATH.width(p.m, size * MS), h = /stroke="(#[0-9a-f]+)"/i.exec(extra); s += MATH.svg(p.m, cx + size * .05, y, size * MS, { fill: p.em && em.fill || fill, halo: h && h[1], hw: h && +(/stroke-width="([\d.]+)"/.exec(extra) || [0, 8])[1] }); cx += mw + size * .1; continue; }
      const pw = measure(p.t, size, font, ls);
      s += `<text x="${r1(cx)}" y="${r1(y)}" font-size="${size}" style="font-family:${esc(font)}" fill="${p.em && em.fill || fill}"${ls ? ` letter-spacing="${ls}"` : ''}${p.em && em.attr ? ' ' + em.attr : ''} ${extra} xml:space="preserve">${esc(p.t)}</text>`;
      cx += pw;
    }
    return s;
  }

  /* ---------- 말풍선 ---------- */
  const K = .68, N = 2.47;                             // 둥근 네모에 가까운 풍선 모양
  const balloon = (cx, cy, rx, ry) => `M${r1(cx - rx)} ${r1(cy)}C${r1(cx - rx)} ${r1(cy - ry * K)} ${r1(cx - rx * K)} ${r1(cy - ry)} ${r1(cx)} ${r1(cy - ry)}S${r1(cx + rx)} ${r1(cy - ry * K)} ${r1(cx + rx)} ${r1(cy)}S${r1(cx + rx * K)} ${r1(cy + ry)} ${r1(cx)} ${r1(cy + ry)}S${r1(cx - rx)} ${r1(cy + ry * K)} ${r1(cx - rx)} ${r1(cy)}Z`;
  /* 글이 넉넉히 들어가는 가장 작은 풍선 */
  function fit(ws, lh, mx, my) {
    const h = ws.length * lh, mw = Math.max(...ws);
    let rx = mw / 2 + mx, ry = h / 2 + my;
    const ok = () => ws.every((w, i) => {
      const y = Math.max(Math.abs(i * lh - h / 2), Math.abs((i + 1) * lh - h / 2)) - lh * .13;
      return Math.pow((w / 2 + mx * .62) / rx, N) + Math.pow((y + my * .4) / ry, N) <= 1;
    });
    for (let k = 0; k < 60 && !ok(); k++) { rx *= 1.012; ry *= 1.02; }
    return [rx, ry];
  }
  function tailPath(cx, cy, rx, ry, tx, ty, wide = 15, bend = .18) {
    const a = Math.atan2((ty - cy) / ry, (tx - cx) / rx), ex = cx + rx * Math.cos(a) * .9, ey = cy + ry * Math.sin(a) * .9;
    let dx = tx - ex, dy = ty - ey; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const nx = -dy, ny = dx, bx = ex + dx * d * .5 + nx * d * bend, by = ey + dy * d * .5 + ny * d * bend;
    return `M${r1(ex + nx * wide)} ${r1(ey + ny * wide)}Q${r1(bx + nx * wide * .45)} ${r1(by + ny * wide * .45)} ${r1(tx)} ${r1(ty)}Q${r1(bx - nx * wide * .45)} ${r1(by - ny * wide * .45)} ${r1(ex - nx * wide)} ${r1(ey - ny * wide)}Z`;
  }
  function burst(cx, cy, rx, ry, seed, k = 1) {
    const rnd = rng(seed), n = Math.round((rx + ry) / 17) + 6; let d = '';
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + .5) / n * Math.PI * 2, a2 = (i + 1) / n * Math.PI * 2, out = 1 + (.13 + rnd() * .2) * k;
      const p = (a, s) => [r1(cx + rx * s * Math.cos(a)), r1(cy + ry * s * Math.sin(a))];
      const s0 = p(a0, 1), tip = p(a1 + (rnd() - .5) * .08, out), s2 = p(a2, 1), c1 = p(a0 + (a1 - a0) * .72, 1.0), c2 = p(a2 - (a2 - a1) * .72, 1.0);
      d += (i ? '' : `M${s0}`) + `Q${c1} ${tip}Q${c2} ${s2}`;
    }
    return d + 'Z';
  }
  function say(it) {
    const kind = it.kind || 'round', size = it.size || (kind === 'shout' ? 36 : 30), font = kind === 'shout' ? F.shout : F.say;
    const main = lines(it.t).map(t => ({ t, s: size, f: font })), sub = it.sub ? lines(it.sub).map((t, i) => ({ t, s: it.subSize || 22, f: F.say, sub: 1, first: !i })) : [];
    const L = main.concat(sub), lh = size * 1.36, ws = L.map(l => measure(l.t, l.s, l.f));
    const hs = L.map(l => l.sub ? l.s * 1.42 + (l.first ? 10 : 0) : lh), H = hs.reduce((a, b) => a + b, 0);
    const dark = it.dark, fill = dark ? '#111319' : '#fff', ink = dark ? '#f3f4f8' : INK, edge = it.edge || (dark ? '#e9ecf5' : INK), sw = it.sw || (kind === 'shout' ? 3.4 : 2.6);
    let [rx, ry] = fit(ws, H / L.length, kind === 'shout' ? 40 : 32, kind === 'shout' ? 30 : 25);
    if (it.rx) rx = it.rx; if (it.ry) ry = it.ry;
    const { x, y } = it; let shape;
    if (kind === 'shout') shape = burst(x, y, rx * 1.02, ry * 1.06, L.map(l => l.t).join(''), it.spk || 1);
    else if (kind === 'tv') { const a = rx * .98, b = ry * .92, c = 12; shape = `M${r1(x - a + c)} ${r1(y - b)}H${r1(x + a - c)}L${r1(x + a)} ${r1(y - b + c)}V${r1(y + b - c)}L${r1(x + a - c)} ${r1(y + b)}H${r1(x - a + c)}L${r1(x - a)} ${r1(y + b - c)}V${r1(y - b + c)}Z`; }
    else shape = balloon(x, y, rx, ry);
    let tail = '';
    if (it.tail) {
      const [tx, ty] = it.tail;
      if (kind === 'tv') {
        const s = Math.sign(tx - x) || 1, vy = ty > y ? y + ry * .9 : y - ry * .9, bx = x + (tx - x) * .45;
        tail = `M${r1(bx - 14)} ${r1(vy)}L${r1(bx + s * 10)} ${r1(vy + (ty - vy) * .6)}L${r1(bx + s * 2)} ${r1(vy + (ty - vy) * .55)}L${r1(tx)} ${r1(ty)}L${r1(bx + s * 24)} ${r1(vy + (ty - vy) * .38)}L${r1(bx + s * 32)} ${r1(vy + (ty - vy) * .42)}L${r1(bx + 20)} ${r1(vy)}Z`;
      } else tail = tailPath(x, y, rx, ry, tx, ty, it.tw || (kind === 'shout' ? 20 : 14), it.bend === undefined ? .16 : it.bend);
    }
    const dash = kind === 'whisper' ? ' stroke-dasharray="7 7" stroke-linecap="round"' : '';
    let s = `<path d="${shape}${tail}" fill="${fill}" stroke="${edge}" stroke-width="${sw * 2}" stroke-linejoin="round"${dash}/><path d="${shape}" fill="${fill}"/>${tail ? `<path d="${tail}" fill="${fill}"/>` : ''}`;
    let ly = y - H / 2;
    L.forEach((l, i) => {
      const mid = ly + (l.first ? 10 : 0) + (hs[i] - (l.first ? 10 : 0)) / 2; ly += hs[i];
      s += row(l.t, x, mid + l.s * .355, { size: l.s, font: l.f, fill: l.sub ? (dark ? '#b9c0cf' : '#6b7280') : it.color || ink, em: { fill: it.em || RED } });
    });
    return s;
  }

  /* 수어 말풍선: 풍선 자체가 꺾쇠 〈 〉 모양이다. who 로 색이 갈린다 */
  function sign(it) {
    const size = it.size || 37, font = F.hand, L = lines(it.t), lh = size * 1.16, ls = it.ls || 0, ws = L.map(l => measure(l, size, font, ls));
    const w = Math.max(...ws) + 44, h = L.length * lh + 30, q = Math.min(34, h * .34), { x, y } = it;
    const c = it.color || (it.who === 'ieon' ? NAVY : RED), l = x - w / 2, r = x + w / 2, t = y - h / 2, b = y + h / 2;
    let s = `<path d="M${r1(l - q)} ${r1(y)}L${r1(l)} ${r1(t)}H${r1(r)}L${r1(r + q)} ${r1(y)}L${r1(r)} ${r1(b)}H${r1(l)}Z" fill="#fffdf6" fill-opacity="${it.op || .96}"/>`;
    const br = (a, d) => `<path d="M${r1(a)} ${r1(t)}L${r1(a + d * q)} ${r1(y)}L${r1(a)} ${r1(b)}" fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`;
    s += br(l, -1) + br(r, 1);
    if (it.move !== 0) {                               // 손이 지나간 자국
      const m = (a, d) => `<path d="M${r1(a + d * (q + 13))} ${r1(y - h * .3)}Q${r1(a + d * (q + 27))} ${r1(y)} ${r1(a + d * (q + 13))} ${r1(y + h * .3)}" fill="none" stroke="${c}" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>`;
      s += m(l, -1) + m(r, 1);
    }
    L.forEach((t2, i) => { s += row(t2, x + ls / 2, y - L.length * lh / 2 + lh * i + lh * .5 + size * .32, { size, font, ls, fill: '#1c1b1f', em: { fill: c } }); });
    return `<g${it.rot ? ` transform="rotate(${it.rot} ${x} ${y})"` : ''}>${s}</g>`;
  }

  /* 내레이션. box: 'w' 흰 상자, 'b' 검은 상자. on: 'dark' 이면 흰 글씨 */
  function nar(it) {
    const size = it.size || 31, font = it.font ? F[it.font] : F.nar, L = lines(it.t), lh = size * (it.lh || 1.62), align = it.align || 'm';
    const dark = it.on === 'dark' || it.box === 'b', fill = it.color || (dark ? '#fff' : '#17171c');
    const ws = L.map(l => measure(l, size, font, it.ls || 0)), mw = Math.max(...ws), top = it.y - L.length * lh / 2;
    let s = '';
    if (it.box) {
      const px = 26, py = 15, x0 = (align === 'm' ? it.x - mw / 2 : align === 'r' ? it.x - mw : it.x) - px;
      s += `<rect x="${r1(x0)}" y="${r1(top - py)}" width="${r1(mw + px * 2)}" height="${r1(L.length * lh + py * 2)}" fill="${it.box === 'w' ? '#fff' : '#0d0e13'}" fill-opacity="${it.op || .94}"${it.box === 'w' ? ` stroke="${INK}" stroke-width="2"` : ''}/>`;
    }
    const halo = it.halo ? `paint-order="stroke" stroke="${it.halo === true ? (dark ? '#000' : '#fff') : it.halo}" stroke-opacity=".85" stroke-width="${it.hw || 8}" stroke-linejoin="round"` : '';
    L.forEach((l, i) => { if (l) s += row(l, it.x, top + lh * i + lh * .5 + size * .34, { size, font, fill, align, ls: it.ls || 0, em: { fill: it.em || (dark ? '#ff8d7e' : '#d42f22') }, extra: halo }); });
    return s;
  }

  /* 시스템 창 */
  function win(it) {
    const base = it.size || 31, L = (Array.isArray(it.t) ? it.t : lines(it.t)).map(l => typeof l === 'string' ? { t: l } : l);
    const rows = L.map(l => ({ size: l.size || base, fill: l.fill || (l.gray ? '#9fb0c4' : '#f2faff'), ...l, font: F[l.font || it.font || 'win'], h: (l.size || base) * (l.lh || 1.6) }));
    const ws = rows.map(l => measure(l.t, l.size, l.font, l.ls || 0)), px = it.px || 40, py = it.py || 30;
    const w = it.w || Math.max(...ws) + px * 2, h = rows.reduce((a, l) => a + l.h, 0) + py * 2, x0 = it.x - w / 2, y0 = it.y - h / 2, c = 18, [grad, line, hot] = { red: ['twr', '#ff9d92', '#ffd66b'], gold: ['twg', '#ffd98a', '#ffe08a'], blue: ['twb', '#8fd3ff', '#ffd66b'] }[it.tone || 'blue'];
    let s = `<g class="t-win"${it.rot ? ` transform="rotate(${it.rot} ${it.x} ${it.y})"` : ''}>`;
    if (it.glow !== 0) s += `<rect x="${r1(x0 - 9)}" y="${r1(y0 - 9)}" width="${r1(w + 18)}" height="${r1(h + 18)}" rx="8" fill="${line}" opacity=".2"/>`;
    s += `<rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(h)}" fill="url(#${grad})" fill-opacity="${it.op || .9}"/><rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(h)}" fill="url(#tws)"/>`;
    s += `<rect x="${r1(x0 + 6)}" y="${r1(y0 + 6)}" width="${r1(w - 12)}" height="${r1(h - 12)}" fill="none" stroke="${line}" stroke-opacity=".4" stroke-width="1.4"/>`;
    const x1 = x0 + w, y1 = y0 + h;
    s += `<path d="M${r1(x0)} ${r1(y0 + c)}V${r1(y0)}H${r1(x0 + c)}M${r1(x1 - c)} ${r1(y0)}H${r1(x1)}V${r1(y0 + c)}M${r1(x1)} ${r1(y1 - c)}V${r1(y1)}H${r1(x1 - c)}M${r1(x0 + c)} ${r1(y1)}H${r1(x0)}V${r1(y1 - c)}" fill="none" stroke="${line}" stroke-width="4"/>`;
    let y = y0 + py;
    rows.forEach((l, i) => {
      const by = y + l.h * .5 + l.size * .35, al = l.align || it.align || 'm', lx = al === 'm' ? it.x : al === 'l' ? x0 + px : x1 - px;
      s += row(l.t, lx, by, { size: l.size, font: l.font, fill: l.fill, align: al, ls: l.ls || 0, em: { fill: l.em || hot } });
      for (const m of [].concat(l.mark || [])) s += mark(l, m, al === 'm' ? it.x - ws[i] / 2 : al === 'l' ? lx : lx - ws[i], by);
      y += l.h;
    });
    return s + '</g>';
  }
  /* 창 글자 위에 긋는 빨간 펜. {on:'낱말', kind:'circle|under|strike|wave'} */
  function mark(l, m, x0, by) {
    const plain = split(l.t).map(p => p.u ? '◈' : p.t).join(''), i = plain.indexOf(m.on); if (i < 0) return '';
    const a = x0 + measure(plain.slice(0, i), l.size, l.font, l.ls || 0), w = measure(m.on, l.size, l.font, l.ls || 0), s = l.size, col = m.color || '#ff4b3a', rnd = rng(m.on + m.kind), j = k => (rnd() - .5) * k;
    const st = `fill="none" stroke="${col}" stroke-width="${m.w || 5}" stroke-linecap="round" stroke-linejoin="round"`;
    if (m.kind === 'under') return `<path d="M${r1(a - 4)} ${r1(by + s * .3 + j(4))}C${r1(a + w * .3)} ${r1(by + s * .22 + j(5))} ${r1(a + w * .7)} ${r1(by + s * .4 + j(5))} ${r1(a + w + 6)} ${r1(by + s * .27)}" ${st}/>`;
    if (m.kind === 'wave') { let d = `M${r1(a)} ${r1(by + s * .32)}`; const n = Math.max(3, Math.round(w / 16)); for (let k = 0; k < n; k++) d += `q${r1(w / n / 2)} ${k % 2 ? -9 : 9} ${r1(w / n)} 0`; return `<path d="${d}" ${st}/>`; }
    if (m.kind === 'strike') return `<path d="M${r1(a - 6)} ${r1(by - s * .22 + j(5))}C${r1(a + w * .4)} ${r1(by - s * .44)} ${r1(a + w * .6)} ${r1(by - s * .24)} ${r1(a + w + 8)} ${r1(by - s * .42 + j(5))}" ${st}/>`;
    const cx = a + w / 2, cy = by - s * .34, rx = w / 2 + s * .42, ry = s * .82;
    return `<path d="M${r1(cx - rx * .55)} ${r1(cy - ry * .98)}C${r1(cx - rx * 1.25)} ${r1(cy - ry * .6)} ${r1(cx - rx * 1.2)} ${r1(cy + ry * .95)} ${r1(cx - rx * .1)} ${r1(cy + ry)}C${r1(cx + rx * 1.15)} ${r1(cy + ry * 1.02)} ${r1(cx + rx * 1.28)} ${r1(cy - ry * .55)} ${r1(cx + rx * .35)} ${r1(cy - ry * 1.02)}C${r1(cx - rx * .1)} ${r1(cy - ry * 1.18)} ${r1(cx - rx * .7)} ${r1(cy - ry * 1.02)} ${r1(cx - rx * .92)} ${r1(cy - ry * .55)}" ${st}/>`;
  }
  /* 이언에게만 보이는 흐린 회색 한 줄 */
  const gray = it => nar({ size: 23, font: 'win', color: it.color || '#a9b3c2', lh: 1.7, ...it });

  /* 효과음: 글자를 하나씩 흔들어 손글씨처럼 놓는다 */
  function sfx(it) {
    const size = it.size || 90, font = F[it.font || 'big'], rnd = rng(it.t + it.x), j = it.j === undefined ? 1 : it.j, L = lines(it.t), lh = size * (it.lh || 1.02), ls = it.ls || 0;
    const fill = it.color || INK, st = it.stroke === 0 ? '' : ` paint-order="stroke" stroke="${it.stroke || '#fff'}" stroke-width="${it.sw || Math.max(6, size * .13)}" stroke-linejoin="round"`;
    let s = '';
    L.forEach((line, k) => {
      const chars = [...line], ws = chars.map(c => measure(c, size, font) + ls), tw = ws.reduce((a, b) => a + b, 0); let x = it.x - tw / 2;
      chars.forEach((c, i) => {
        const cx = x + ws[i] / 2, cy = it.y - (L.length - 1) * lh / 2 + k * lh + (rnd() - .5) * size * .16 * j + (it.step || 0) * (i - (chars.length - 1) / 2), rot = (rnd() - .5) * 13 * j, sc = 1 + (rnd() - .5) * .22 * j + (it.grow || 0) * (i / Math.max(1, chars.length - 1) - .5);
        if (c.trim()) s += `<text transform="translate(${r1(cx)} ${r1(cy)}) rotate(${r1(rot)}) scale(${sc.toFixed(3)})${it.skew ? ` skewX(${it.skew})` : ''}" y="${r1(size * .35)}" text-anchor="middle" font-size="${size}" style="font-family:${esc(font)}" fill="${fill}"${st}>${esc(c)}</text>`;
        x += ws[i];
      });
    });
    return `<g aria-label="효과음 ${esc(it.t.replace(/\|/g, ' '))}"${it.rot || it.op ? ` transform="rotate(${it.rot || 0} ${it.x} ${it.y})" opacity="${it.op || 1}"` : ''}>${s}</g>`;
  }

  /* 머리 위 잔고 */
  function bal(it) {
    const size = it.size || 34, t = String(it.t).replace(/^-/, '−'), w = measure(t, size, F.num) + size * .2 + size * .8, x = it.x - w / 2, col = it.color || '#ff4335', y = it.y;
    const body = `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" style="font-family:${esc(F.num)}" paint-order="stroke" stroke="#2a0307" stroke-width="${r1(size * .2)}" stroke-linejoin="round" fill="${col}">${esc(t)}</text><use href="#tu" x="${r1(x + w - size * .8)}" y="${r1(y - size * .74)}" width="${r1(size * .78)}" height="${r1(size * .78)}" fill="${col}" stroke="#2a0307" stroke-width="3" paint-order="stroke"/>`;
    return `<g class="t-bal" opacity="${it.op || 1}"><ellipse cx="${r1(it.x)}" cy="${r1(y - size * .34)}" rx="${r1(w * .72)}" ry="${r1(size * .95)}" fill="url(#${it.color ? 'tgg' : 'trg'})"/>${body}</g>`;
  }

  /* 이름표: 어느 그림 위에서도 읽히게 어두운 판에 얹고, 왼쪽에 붉은 교정선을 세운다 */
  function tag(it) {
    const size = it.size || 33, sz = size * .7, nm = lines(it.t), sub = it.sub ? lines(it.sub) : [], x0 = it.x, y0 = it.y - size - 12;
    const w = Math.max(...nm.map(n => measure(n, size, F.shout)), ...sub.map(n => measure(n, sz, F.say))) + 50, h = nm.length * size * 1.26 + sub.length * sz * 1.46 + 28;
    let y = y0 + 14 + size * .96, s = `<rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(h)}" fill="#0e1017" fill-opacity=".86"/><rect x="${r1(x0)}" y="${r1(y0)}" width="7" height="${r1(h)}" fill="${RED}"/>`;
    nm.forEach(n => { s += row(n, x0 + 27, y, { size, font: F.shout, fill: '#fff', align: 'l' }); y += size * 1.26; }); y += sz * .1;
    sub.forEach(n => { s += row(n, x0 + 27, y, { size: sz, font: F.say, fill: '#cfd4df', align: 'l' }); y += sz * 1.46; });
    return s;
  }

  /* ---------- 화면 속 화면들 ---------- */
  /* 번역 프로그램. rows: [[원문, 번역문, {on, caret}]] */
  function cat(it) {
    const w = it.w || 648, x0 = it.x - w / 2, cw = w / 2 - 26, size = it.size || 23, lh = size * 1.5; let s = '', y = it.y;
    const rows = it.rows.map(r => ({ a: lines(r[0]), b: lines(r[1]), o: r[2] || {} })), hs = rows.map(r => Math.max(r.a.length, r.b.length) * lh + 34), H = 50 + 38 + hs.reduce((a, b) => a + b, 0) + 46;
    s += `<rect x="${x0}" y="${y}" width="${w}" height="${H}" rx="10" fill="#fff" stroke="#23262e" stroke-width="2.4"/><path d="M${x0} ${y + 50}V${y + 10}a10 10 0 0 1 10-10H${x0 + w - 10}a10 10 0 0 1 10 10V${y + 50}Z" fill="#23262e"/>`;
    s += ['#ff6a5c', '#ffc246', '#4fc46a'].map((c, i) => `<circle cx="${x0 + 26 + i * 22}" cy="${y + 25}" r="6.5" fill="${c}"/>`).join('') + row(it.file || 'patch_0302_KO', it.x, y + 32, { size: 19, font: F.win, fill: '#d6dae3' });
    y += 50; s += `<rect x="${x0 + 1.2}" y="${y}" width="${w - 2.4}" height="38" fill="#eef0f4"/>` + row('원문 EN', x0 + 48, y + 26, { size: 18, font: F.win, fill: '#6a7180', align: 'l' }) + row('번역문 KO', x0 + w / 2 + 22, y + 26, { size: 18, font: F.win, fill: '#6a7180', align: 'l' }); y += 38;
    rows.forEach((r, i) => {
      if (r.o.on) s += `<rect x="${x0 + 1.2}" y="${y}" width="${w - 2.4}" height="${hs[i]}" fill="#fff8df"/><rect x="${x0 + 1.2}" y="${y}" width="6" height="${hs[i]}" fill="${RED}"/>`;
      s += row(String((it.n || 1) + i), x0 + 28, y + 17 + lh * .5 + size * .32, { size: 17, font: F.win, fill: '#6b7383' });
      const ink = r.o.dim ? '#a7adb8' : '#22252c';
      r.a.forEach((l, k) => { s += row(l, x0 + 48, y + 17 + lh * k + lh * .5 + size * .34, { size, font: F.intl, fill: r.o.dim ? '#a7adb8' : '#4a5060', align: 'l' }); });
      r.b.forEach((l, k) => { s += row(l, x0 + w / 2 + 22, y + 17 + lh * k + lh * .5 + size * .34, { size, font: F.win, fill: ink, align: 'l', em: { fill: RED } }); });
      if (r.o.caret) { const l = r.b[r.b.length - 1], cx = x0 + w / 2 + 26 + measure(l, size, F.win); s += `<rect class="t-caret" x="${r1(cx)}" y="${r1(y + 17 + lh * (r.b.length - 1) + 4)}" width="3" height="${r1(lh - 8)}" fill="${RED}"/>`; }
      y += hs[i]; s += `<path d="M${x0 + 1.2} ${y}H${x0 + w - 1.2}" stroke="#dfe3ea" stroke-width="1.6"/>`;
    });
    s += `<path d="M${x0 + w / 2 + 4} ${it.y + 50}V${y}" stroke="#dfe3ea" stroke-width="1.6"/>` + row(it.left || '', x0 + 22, y + 31, { size: 19, font: F.win, fill: '#5b6271', align: 'l', em: { fill: RED } }) + row(it.right || '', x0 + w - 22, y + 31, { size: 19, font: F.win, fill: '#5b6271', align: 'r', em: { fill: RED } });
    return s;
  }
  /* 큰 시계 */
  function clock(it) {
    const c = it.on === 'dark' ? '#fff' : INK;
    return row(it.ap || '오전', it.x, it.y - 92, { size: 26, font: F.nar, fill: c }) + row(it.t, it.x, it.y, { size: it.size || 104, font: F.num, fill: c, em: { fill: RED } }) + `<path d="M${it.x - 34} ${it.y + 27}h68" stroke="${RED}" stroke-width="4"/>` + (it.sub ? lines(it.sub).map((l, i) => row(l, it.x, it.y + 72 + i * 42, { size: 27, font: F.nar, fill: c, em: { fill: it.on === 'dark' ? '#ff8d7e' : '#d42f22' } })).join('') : '');
  }
  /* 게임 속 알림창(세상이 끝나기 전의 시스템 메시지) */
  function toast(it) {
    const size = it.size || 27, L = lines(it.t), lh = size * 1.5, w = Math.max(...L.map(l => measure(l, size, F.win)), it.btn ? 330 : 0) + 84, h = L.length * lh + 40 + (it.btn ? 66 : 0), x0 = it.x - w / 2, y0 = it.y - h / 2;
    let s = `<g${it.rot ? ` transform="rotate(${it.rot} ${it.x} ${it.y})"` : ''}><rect x="${r1(x0)}" y="${r1(y0 + 5)}" width="${r1(w)}" height="${r1(h)}" rx="16" fill="#4d3517" opacity=".32"/><rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(h)}" rx="16" fill="#fdf3d8" stroke="#7d5a2b" stroke-width="4"/><rect x="${r1(x0 + 8)}" y="${r1(y0 + 8)}" width="${r1(w - 16)}" height="${r1(h - 16)}" rx="10" fill="none" stroke="#d9b877" stroke-width="2"/>`;
    L.forEach((l, i) => { s += row(l, it.x, y0 + 20 + lh * i + lh * .5 + size * .34, { size, font: F.win, fill: '#4b3416' }); });
    if (it.btn) it.btn.forEach((b, i) => { const bx = it.x + (i - (it.btn.length - 1) / 2) * 166, by = y0 + h - 50; s += `<rect x="${r1(bx - 72)}" y="${r1(by - 26)}" width="144" height="50" rx="12" fill="${i ? '#e9d7ad' : '#4c7a20'}" stroke="#7d5a2b" stroke-width="3"/>` + row(b, bx, by + 9, { size: 24, font: F.win, fill: i ? '#6b4e22' : '#fff' }); });
    return s + '</g>';
  }
  /* 휴대폰 메시지. msgs: [[글, 시각]] */
  function chat(it) {
    const w = it.w || 470, x0 = it.x - w / 2, size = 26, lh = 38; let y = it.y, body = '', yy = y + 92;
    for (const [t, at] of it.msgs) {
      const L = lines(t), bw = Math.max(...L.map(l => measure(l, size, F.say))) + 40, bh = L.length * lh + 26;
      body += `<rect x="${x0 + 26}" y="${yy}" width="${r1(bw)}" height="${bh}" rx="18" fill="#fff"/>` + L.map((l, i) => row(l, x0 + 46, yy + 13 + lh * i + lh * .5 + size * .34, { size, font: F.say, fill: '#1d1f25', align: 'l' })).join('') + row(at || '', x0 + 34 + bw, yy + bh - 6, { size: 17, font: F.win, fill: '#4a5264', align: 'l' });
      yy += bh + 14;
    }
    const H = yy - y + 18 + (it.foot ? 48 : 0);
    let s = `<rect x="${x0}" y="${y}" width="${w}" height="${H}" rx="26" fill="#c8d4e4" stroke="#1a1c22" stroke-width="6"/><path d="M${x0 + 3} ${y + 72}V${y + 26}a23 23 0 0 1 23-23H${x0 + w - 26}a23 23 0 0 1 23 23V${y + 72}Z" fill="#aebfd4"/>` + row(it.name, it.x, y + 48, { size: 25, font: F.shout, fill: '#1d2430' }) + body;
    if (it.foot) s += `<rect x="${x0 + 3}" y="${y + H - 51}" width="${w - 6}" height="34" fill="#3a3f4b"/>` + row(it.foot, it.x, y + H - 27, { size: 20, font: F.win, fill: '#ffd4ce' });
    return s;
  }
  /* 게시판. rows: [제목, 덧붙임] */
  function board(it) {
    const w = it.w || 640, x0 = it.x - w / 2, size = 25; let y = it.y, s = '';
    const H = 60 + it.rows.length * 92 + 14;
    s += `<rect x="${x0}" y="${y}" width="${w}" height="${H}" rx="14" fill="#fff" stroke="#1a1c22" stroke-width="5"/><path d="M${x0 + 2} ${y + 58}V${y + 14}a12 12 0 0 1 12-12H${x0 + w - 14}a12 12 0 0 1 12 12V${y + 58}Z" fill="#2c3340"/>` + row(it.name, x0 + 26, y + 39, { size: 24, font: F.shout, fill: '#fff', align: 'l' }) + row(it.side || '', x0 + w - 24, y + 38, { size: 19, font: F.win, fill: '#aeb8c8', align: 'r' });
    y += 60;
    it.rows.forEach((r, i) => { s += row(r[0], x0 + 26, y + 41, { size, font: F.say, fill: '#1b1e25', align: 'l', em: { fill: RED } }) + row(r[1] || '', x0 + 26, y + 73, { size: 18, font: F.win, fill: '#667080', align: 'l' }) + (i < it.rows.length - 1 ? `<path d="M${x0 + 20} ${y + 92}H${x0 + w - 20}" stroke="#e4e7ec" stroke-width="1.6"/>` : ''); y += 92; });
    return s;
  }
  /* 나라말 대조표. rows: [말, 문장, 품질] */
  function table(it) {
    const w = it.w || 664, x0 = it.x - w / 2, RH = it.rh || 94; let y = it.y, s = `<rect x="${x0}" y="${y}" width="${w}" height="${it.rows.length * RH + 54}" fill="#fff" stroke="#1a1c22" stroke-width="3"/><rect x="${x0}" y="${y}" width="${w}" height="54" fill="#1f242e"/>`;
    s += row('언어', x0 + 60, y + 36, { size: 21, font: F.win, fill: '#dfe5ee' }) + row('창에 뜬 문장', x0 + 140, y + 36, { size: 21, font: F.win, fill: '#dfe5ee', align: 'l' }) + row('품질', x0 + w - 66, y + 36, { size: 21, font: F.win, fill: '#dfe5ee' }); y += 54;
    it.rows.forEach(r => {
      const L = lines(r[1]), sz = r[3] || 24, jp = /[\u3040-\u30ff]/.test(r[1]);
      s += row(r[0], x0 + 60, y + RH / 2 + 8, { size: 23, font: F.shout, fill: INK });
      L.forEach((l, i) => { s += row(l, x0 + 140, y + RH / 2 + (i - (L.length - 1) / 2) * sz * 1.4 + sz * .34, { size: sz, font: jp ? F.jp : F.intl, fill: '#20242c', align: 'l', em: { fill: RED } }); });
      s += row(r[2], x0 + w - 66, y + RH / 2 + 8, { size: 20, font: jp ? F.jp : F.intl, fill: '#5b6271' }) + `<path d="M${x0} ${y + RH}H${x0 + w}" stroke="#d9dde4" stroke-width="1.6"/>`; y += RH;
    });
    return s + `<path d="M${x0 + 120} ${it.y + 54}V${y}M${x0 + w - 132} ${it.y + 54}V${y}" stroke="#d9dde4" stroke-width="1.6"/>`;
  }
  /* 빨간 펜 메모 */
  const pen = it => nar({ font: 'pen', size: 42, color: '#e0352a', lh: 1.02, ...it });
  /* 빨간 도장 */
  function stamp(it) {
    const size = it.size || 58, w = measure(it.t, size, F.big, 6) + 46, h = size * 1.55, x = it.x, y = it.y, c = it.color || '#e0352a';
    return `<g transform="rotate(${it.rot === undefined ? -11 : it.rot} ${x} ${y})" opacity=".9"><rect x="${r1(x - w / 2)}" y="${r1(y - h / 2)}" width="${r1(w)}" height="${r1(h)}" rx="8" fill="none" stroke="${c}" stroke-width="7"/><rect x="${r1(x - w / 2 + 9)}" y="${r1(y - h / 2 + 9)}" width="${r1(w - 18)}" height="${r1(h - 18)}" rx="4" fill="none" stroke="${c}" stroke-width="2"/>${row(it.t, x + 3, y + size * .345, { size, font: F.big, fill: c, ls: 6 })}</g>`;
  }
  /* 선·도형을 그대로 넣을 때 */
  const raw = it => it.svg;

  const DRAW = { say, sign, nar, win, gray, sfx, bal, tag, cat, clock, toast, chat, board, table, pen, stamp, raw };

  /* ---------- 원고 쓰는 말 ---------- */
  const at = k => (x, y, t, o) => ({ k, x, y, t, ...o });
  const T = {};
  for (const k of ['say', 'sign', 'nar', 'win', 'gray', 'sfx', 'bal', 'tag', 'clock', 'toast', 'pen', 'stamp']) T[k] = at(k);
  T.shout = (x, y, t, o) => ({ k: 'say', kind: 'shout', x, y, t, ...o });
  T.cat = (x, y, o) => ({ k: 'cat', x, y, ...o }); T.chat = (x, y, o) => ({ k: 'chat', x, y, ...o });
  T.board = (x, y, o) => ({ k: 'board', x, y, ...o }); T.table = (x, y, o) => ({ k: 'table', x, y, ...o });
  T.raw = svg => ({ k: 'raw', svg });
  /* 칸: 높이, 그림들, 얹을 것들 */
  T.im = (s, o) => ({ s, x: 0, y: 0, w: W, fx: .5, fy: .5, z: 1, ...o });
  T.box = (h, im, it, o) => ({ h, im: im ? [].concat(im) : [], it: it || [], ...o });
  T.cut = (s, h, it, o) => ({ h, im: [T.im(s, { h, ...o })], it: it || [], bg: o && o.bg });
  T.gap = (h, it, o) => ({ h, im: [], it: it || [], ...o });
  T.title = o => ({ h: 760, title: 1, im: [], it: [], bg: o.dark ? '#0a0c13' : '', ...o });

  /* ---------- 화면에 앉히기 ---------- */
  const pc = (n, d) => (n / d * 100).toFixed(3) + '%';
  function defs() {
    if (document.getElementById('t-defs')) return;
    const d = document.createElement('div'); d.id = 't-defs'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = `<svg xmlns="${NS}" width="0" height="0" style="position:absolute"><defs>
<linearGradient id="twb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b4a80"/><stop offset="1" stop-color="#0b2140"/></linearGradient>
<linearGradient id="twr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b1119"/><stop offset="1" stop-color="#22060a"/></linearGradient>
<linearGradient id="twg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3f10"/><stop offset="1" stop-color="#241704"/></linearGradient>
<pattern id="tws" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="1.6" fill="#bfe6ff" opacity=".055"/></pattern>
<radialGradient id="trg"><stop offset="0" stop-color="#ff2b1c" stop-opacity=".5"/><stop offset=".6" stop-color="#ff2b1c" stop-opacity=".16"/><stop offset="1" stop-color="#ff2b1c" stop-opacity="0"/></radialGradient>
<radialGradient id="tgg"><stop offset="0" stop-color="#22c55e" stop-opacity=".5"/><stop offset=".6" stop-color="#22c55e" stop-opacity=".16"/><stop offset="1" stop-color="#22c55e" stop-opacity="0"/></radialGradient>
<symbol id="tu" viewBox="0 0 40 40"><path d="M20 1.5C24 10 30 16 38.500 20C30 24 24 30 20 38.500C16 30 10 24 1.500 20C10 16 16 10 20 1.500ZM20 8.500C17.500 13.500 13.500 17.500 8.500 20C13.500 22.500 17.500 26.500 20 31.500C22.500 26.500 26.500 22.500 31.500 20C26.500 17.500 22.500 13.500 20 8.500Z" fill-rule="evenodd"/><path d="M20 13.500C21.500 17 23 18.500 26.500 20C23 21.500 21.500 23 20 26.500C18.500 23 17 21.500 13.500 20C17 18.500 18.500 17 20 13.500Z"/></symbol>
</defs></svg>`;
    document.body.append(d);
  }
  const bgOf = b => !b ? '' : Array.isArray(b) ? `linear-gradient(180deg,${b.join(',')})` : b;

  function overlay(b) {
    if (!b.it.length) return '';
    const s = b.it.map(it => { try { return `<g data-k="${it.k}">${DRAW[it.k](it)}</g>`; } catch (e) { console.error('원고 오류', it, e); return ''; } }).join('');
    return `<svg class="t-ov" xmlns="${NS}" viewBox="0 0 ${W} ${b.h}" preserveAspectRatio="xMidYMin meet">${s}</svg>`;
  }
  /* 답 가리개: 답 위에 덮어 둔 김 서린 유리. 누르면 걷히고, 다시 누르면 덮인다. 자리는 720칸 기준 */
  function veil(v, h) {
    const b = document.createElement('button'), i = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V5.500a1.500 1.500 0 0 1 3 0V10m0-5.500a1.500 1.500 0 0 1 3 0V10m0-4a1.500 1.500 0 0 1 3 0v5m0-3a1.500 1.500 0 0 1 3 0v6c0 4-2.500 6.500-6.500 6.500S7.500 18.500 6 16l-2.300-3.800a1.500 1.500 0 0 1 2.500-1.600L7 12"/></svg>';
    b.type = 'button'; b.className = 't-veil' + (v.on === 'light' ? ' lt' : '') + (v.mini ? ' mini' : ''); b.style.cssText = `left:${pc(v.x, W)};top:${pc(v.y, h)};width:${pc(v.w, W)};height:${pc(v.h, h)}`;
    const set = on => { b.classList.toggle('off', on); b.setAttribute('aria-expanded', on); b.innerHTML = v.mini ? `<span>${on ? '' : esc(v.t || '?')}</span>` : on ? '<span>다시 가리기</span>' : `<span>${i}${esc(v.t || '눌러서 답 보기')}</span>`; if (v.mini) b.setAttribute('aria-label', on ? '다시 가리기' : '답 보기'); };
    b.onclick = () => set(!b.classList.contains('off')); set(false); return b;
  }
  /* el 안에 원고를 앉힌다. o.base: 그림 폴더, o.meta: 그림 크기표, o.alt: 그림 설명표, o.title(b): 제목 칸을 만드는 함수 */
  async function mount(el, blocks, o) {
    defs(); el.classList.add('t-strip');
    const meta = o.meta || {}, frag = document.createDocumentFragment(), later = [];
    blocks.forEach((b, i) => {
      const d = document.createElement('div'); d.className = 't-b' + (b.cls ? ' ' + b.cls : ''); d.style.cssText = `aspect-ratio:${W}/${b.h};background:${bgOf(b.bg) || 'transparent'}`; d.dataset.i = i;
      for (const m of b.im) {
        const [iw, ih] = meta[m.s] || [832, 1216], f = document.createElement('div'), img = new Image();
        f.className = 't-f' + (m.bd ? ' bd' : ''); f.style.cssText = `left:${pc(m.x, W)};top:${pc(m.y, b.h)};width:${pc(m.w, W)};height:${pc(m.h, b.h)};${m.clip ? `clip-path:polygon(${m.clip.map(p => pc(p[0], m.w) + ' ' + pc(p[1], m.h)).join(',')});` : ''}${m.mask ? `-webkit-mask-image:${m.mask};mask-image:${m.mask};` : ''}`;
        const k = Math.max(m.w / iw, m.h / ih) * m.z, w = iw * k, h = ih * k;
        img.style.cssText = `width:${pc(w, m.w)};height:${pc(h, m.h)};left:${pc((m.w - w) * m.fx, m.w)};top:${pc((m.h - h) * m.fy, m.h)};${m.flip ? 'transform:scaleX(-1);' : ''}${m.op ? `opacity:${m.op};` : ''}${m.css || ''}`;
        img.width = iw; img.height = ih; img.decoding = 'async'; img.alt = (o.alt && o.alt[m.s]) || ''; img.draggable = false;
        img.loading = i < 6 ? 'eager' : 'lazy'; img.src = o.base + m.s + '.webp' + (o.v ? '?' + o.v : '');
        img.addEventListener('error', () => f.classList.add('miss'), { once: true });
        f.append(img); d.append(f);
      }
      if (b.title && o.title) { const t = o.title(b); t.classList.add('t-title'); d.append(t); }
      for (const v of b.veil || []) d.append(veil(v, b.h));
      if (b.it.length) later.push([d, b]);
      frag.append(d);
    });
    el.replaceChildren(frag);
    await fonts(blocks, o.fonts); if (window.MATH) MATH.clear();
    for (const [d, b] of later) d.insertAdjacentHTML('beforeend', overlay(b));
    el.classList.add('ready');
  }
  /* 읽는 자리 앞쪽 그림을 미리 받는 함수를 만든다. 브라우저에 맡기면 한 화면 남짓만 앞서 받아, 빠르게 넘길 때 빈 칸이 보인다 */
  function ahead(el) {
    let left = [...el.querySelectorAll('img[loading=lazy]')], last = -1e9;
    return () => {
      if (!left.length || Math.abs(scrollY - last) < innerHeight / 3) return; last = scrollY;
      left = left.filter(i => { const t = i.getBoundingClientRect().top, near = t > -innerHeight * 1.5 && t < innerHeight * 6; if (near) i.loading = 'eager'; return !near; });
    };
  }
  /* 글자를 재기 전에 글꼴부터 받는다 */
  const got = {};
  function fonts(blocks, more) {
    if (!document.fonts) return Promise.resolve();
    const want = ['T Say', 'T Shout', 'T Nar', 'T Win', 'T Hand', 'T Big', 'T Brush', 'T Pen', 'T Num', 'T Cute'].map(f => [f, '가']);
    for (const f of more || []) want.push([f, 'a1']);
    if (/[\u3040-\u30ff\u4e00-\u9fff\u0400-\u04ff\u0900-\u097f]/.test(JSON.stringify(blocks || ''))) want.push(['T JP', '日'], ['T Intl', '日Яअ']);
    return Promise.race([
      Promise.all(want.map(([f, c]) => got[f] = got[f] || document.fonts.load(`30px "${f}"`, c).catch(() => { delete got[f]; }))),
      new Promise(r => setTimeout(r, 6000))]);
  }

  window.STRIP = { W, F, T, mount, ahead, esc, lines, measure, DRAW, fonts };
})();
