/* 수식 조판: 거듭제곱근, 지수, 분수를 글자와 선으로 앉힌다. 원고 엔진(strip.js)이 글 속의 $…$ 를 만나면 부른다.
   쓰는 법   x^3   a^{m+n}   √{9}   √[3]{8}   @f{1}{8} 분수   @a{x-3} 절댓값   @p{…} 큰 괄호   @q{} 빈칸   @x{…} 지움표   @o{…} 동그라미
   색        @g{…} 양수(금)  @b{…} 음수(파랑)  @v{…} 허수(보라)  @r{…} 틀림(빨강)  @e{…} 풀이(초록)  @m{…} 흐리게
   빈칸 하나는 좁은 틈, ~ 는 넓은 틈. 한글은 그대로 적는다. */
(function () {
  'use strict';
  const UP = '"T Math","STIX Two Text","Times New Roman",serif', IT = '"T MathI","STIX Two Text","Times New Roman",serif', KO = '"T Say","Nanum Gothic",sans-serif';
  const HUE = {
    dark: { g: '#ffd873', b: '#93caff', v: '#d9b3ff', r: '#ff9a88', e: '#93e6b4', m: '#a3b8b0' },
    light: { g: '#a35200', b: '#1c5fc4', v: '#7a34c2', r: '#d0321f', e: '#14733f', m: '#6a7570' }
  };
  const REL = '=<>≤≥≠≈⇔→⇒∴', BIN = '+-−×÷±·', esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), r1 = n => Math.round(n * 10) / 10;
  const cv = document.createElement('canvas').getContext('2d');

  /* ---------- 글을 나무로 ---------- */
  const known = {};
  function parse(src) {
    if (known[src]) return known[src];
    const s = [...src]; let i = 0;
    const list = end => { const out = []; while (i < s.length && s[i] !== end) { const a = atom(); if (a) out.push(a); } return out; };
    const group = () => { if (s[i] !== '{') return [atom()]; i++; const g = list('}'); i++; return g; };
    const more = a => { for (; s[i] === '^' || s[i] === '_';) { const k = s[i++] === '^' ? 'sup' : 'sub'; a = { k, a, c: group() }; } return a; };
    function atom() {
      const c = s[i];
      if (c === '{') return more({ k: 'g', c: group() });
      if (c === '√') { i++; let n = null; if (s[i] === '[') { i++; n = list(']'); i++; } return more({ k: 'root', n, c: group() }); }
      if (c === '@') {
        const f = s[i + 1]; i += 2; const g = group();
        if (f === 'f') return more({ k: 'frac', a: g, c: group() });
        if (f === 'a' || f === 'p') return more({ k: 'wrap', by: f, c: g });
        if (f === 'q') return more({ k: 'blank', c: g });
        if (f === 'x' || f === 'o') return more({ k: 'mark', by: f, c: g });
        return more({ k: 'hue', by: f, c: g });
      }
      if (c === ' ') { i++; return { k: 'sp', w: .26 }; }
      if (c === '~') { i++; return { k: 'sp', w: .45 }; }
      if (/[0-9.]/.test(c)) { let t = ''; while (i < s.length && /[0-9.]/.test(s[i])) t += s[i++]; return more({ k: 't', t }); }
      if (/[a-zA-Z]/.test(c)) { i++; return more({ k: 't', t: c, it: 1 }); }
      if (/[가-힣ㄱ-ㅎ‘’“”?!]/.test(c)) { let t = ''; while (i < s.length && (/[가-힣ㄱ-ㅎ‘’“”?!]/.test(s[i]) || s[i] === ' ' && /[가-힣‘“]/.test(s[i + 1] || ''))) t += s[i++]; return { k: 'ko', t }; }
      i++;
      if (REL.includes(c)) return { k: 'op', t: c, rel: 1 };
      if (BIN.includes(c)) return { k: 'op', t: c === '-' ? '−' : c };
      if (c === '(') return { k: 't', t: c, open: 1 };
      if (c === ')') return more({ k: 't', t: c });
      if (c === ',') return { k: 't', t: c, comma: 1 };
      return more({ k: 't', t: c });
    }
    return known[src] = list(null);
  }

  /* ---------- 나무를 상자로. 상자: w 너비, a 밑줄 위 높이, d 밑줄 아래 깊이, draw(x, y, c) ---------- */
  function glyph(t, font, s) {
    cv.font = `${s}px ${font}`; const m = cv.measureText(t);
    return { w: m.width, a: m.actualBoundingBoxAscent, d: Math.max(0, m.actualBoundingBoxDescent), draw: (x, y, c) => `<text x="${r1(x)}" y="${r1(y)}" font-size="${r1(s)}" style="font-family:${esc(font)}" fill="${c.fill}"${c.halo ? ` paint-order="stroke" stroke="${c.halo}" stroke-opacity=".9" stroke-width="${c.hw}" stroke-linejoin="round"` : ''} xml:space="preserve">${esc(t)}</text>` };
  }
  const path = (d, w, c, extra = '') => (c.halo ? `<path d="${d}" fill="none" stroke="${c.halo}" stroke-opacity=".9" stroke-width="${r1(w + c.hw)}" stroke-linecap="round" stroke-linejoin="round"/>` : '') + `<path d="${d}" fill="none" stroke="${c.fill}" stroke-width="${r1(w)}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  /* 글꼴에 없는 기호는 선으로 긋는다. 자리는 글자 크기 1 기준(y 는 위가 -) */
  const SIGN = {
    '≤': [.6, 'M.56 -.62L.05 -.38L.56 -.14M.05 .04H.56'], '≥': [.6, 'M.05 -.62L.56 -.38L.05 -.14M.05 .04H.56'], '≠': [.6, 'M.04 -.4H.56M.04 -.2H.56M.44 -.62L.16 .02'], '≈': [.6, 'M.05 -.36Q.18 -.48 .3 -.38T.55 -.4M.05 -.18Q.18 -.3 .3 -.2T.55 -.22'],
    '→': [.86, 'M.03 -.28H.82M.6 -.47L.82 -.28L.6 -.09'], '⇒': [.9, 'M.03 -.38H.72M.03 -.18H.72M.58 -.54L.86 -.28L.58 -.02'], '⇔': [1.06, 'M.18 -.38H.88M.18 -.18H.88M.32 -.54L.04 -.28L.32 -.02M.74 -.54L1.02 -.28L.74 -.02'], '∴': [.62, 'M.31 -.52v.01M.08 -.1v.01M.54 -.1v.01']
  };
  function sym(t, s) {
    const [w, d] = SIGN[t], q = t === '∴' ? .13 : .064;
    return { w: w * s, a: s * .5, d: 0, draw: (x, y, c) => path(d.replace(/([MLHVQTv])([^MLHVQTv]*)/g, (_, k, n) => k + n.trim().split(/[\s,]+|(?=-)/).filter(v => v).map(Number).map((v, i) => k === 'v' ? v * s : k === 'H' ? x + v * s : k === 'V' ? y + v * s : i % 2 ? y + v * s : x + v * s).map(r1).join(' ')), q * s, c) };
  }
  /* 여러 상자를 한 줄로. tight 는 지수처럼 작은 글에서 셈 기호 사이를 띄우지 않는다 */
  function line(nodes, s, tight) {
    const B = []; let w = 0, a = 0, d = 0, prev = null, last = null;
    nodes.forEach((n, i) => {
      let b, pre = 0, post = 0;
      if (n.k === 'op') {
        const un = !n.rel && (!last || last.k === 'op' || last.open || last.comma), g = tight ? (n.rel ? .12 : .06) : n.rel ? .3 : .22;
        b = SIGN[n.t] ? sym(n.t, s) : glyph(n.t, UP, s); if (un) post = .02 * s; else { pre = g * s; post = g * s; if (i === nodes.length - 1) post = .04 * s; if (!prev) pre = 0; }
      } else b = box(n, s, tight);
      if (n.comma) post = .24 * s;
      w += pre; const x = w; B.push(b); b.x = x; w += b.w + post; a = Math.max(a, b.a); d = Math.max(d, b.d); prev = n; if (n.k !== 'sp') last = n;
    });
    const xs = B.map(b => b.x);
    return { w, a, d, draw: (x, y, c) => B.map((b, i) => b.draw(x + xs[i], y, c)).join('') };
  }
  function box(n, s, tight) {
    if (n.k === 't') { const b = glyph(n.t, n.it ? IT : UP, s); if (n.it) b.w += s * (n.t === 'f' ? .1 : .035); return b; }
    if (n.k === 'ko') return glyph(n.t, KO, s * .84);
    if (n.k === 'sp') return { w: n.w * s, a: 0, d: 0, draw: () => '' };
    if (n.k === 'g') return line(n.c, s, tight);
    if (n.k === 'hue') { const b = line(n.c, s, tight); return { ...b, draw: (x, y, c) => b.draw(x, y, { ...c, fill: c.hue[n.by] || c.fill }) }; }
    if (n.k === 'sup' || n.k === 'sub') {
      const b = box(n.a, s, tight), e = line(n.c, s * (tight ? .74 : .66), 1), up = n.k === 'sup', y0 = up ? -Math.max(s * .4, b.a - s * .3) : s * .17 + Math.max(0, b.d - s * .1), gap = s * .035;
      return { w: b.w + gap + e.w, a: Math.max(b.a, e.a - y0), d: Math.max(b.d, e.d + y0), draw: (x, y, c) => b.draw(x, y, c) + e.draw(x + b.w + gap, y + y0, c) };
    }
    if (n.k === 'frac') {
      const k = tight ? .8 : .84, p = line(n.a, s * k, tight), q = line(n.c, s * k, tight), w = Math.max(p.w, q.w) + s * .22, ax = s * .27, g = s * .13, u = -(ax + g + p.d), v = -ax + g + q.a;
      return { w: w + s * .08, a: p.a - u, d: v + q.d, draw: (x, y, c) => p.draw(x + s * .04 + (w - p.w) / 2, y + u, c) + q.draw(x + s * .04 + (w - q.w) / 2, y + v, c) + path(`M${r1(x + s * .04)} ${r1(y - ax)}h${r1(w)}`, s * .055, c) };
    }
    if (n.k === 'root') {
      const b = line(n.c, s, tight), A = Math.max(b.a, s * .5) + s * .14, D = b.d * .85 + s * .03, H = A + D, e = n.n && line(n.n, s * .58, 1), sw = s * (.46 + Math.min(.16, (H / s - .8) * .12)), my = D - H * .43, off = e ? Math.max(0, e.w - s * .2) : s * .02, W = b.w + s * .1;
      return {
        w: off + sw + W + s * .05, a: Math.max(A + s * .03, e ? e.a - (my - s * .15) : 0), d: Math.max(b.d, D), draw: (x, y, c) => {
          const o = x + off, P = (a, z) => `${r1(o + a)} ${r1(y + z)}`;
          return (c.halo ? path(`M${P(s * .02, my + s * .05)}L${P(s * .13, my)}L${P(sw * .56, D)}L${P(sw, -A)}L${P(sw + W, -A)}`, s * .05, c) : '') +
            path(`M${P(s * .02, my + s * .05)}L${P(s * .13, my)}`, s * .05, { ...c, halo: 0 }) + path(`M${P(s * .14, my + s * .01)}L${P(sw * .56, D)}`, s * .1, { ...c, halo: 0 }) + path(`M${P(sw * .56, D)}L${P(sw, -A)}L${P(sw + W, -A)}`, s * .052, { ...c, halo: 0 }) +
            (e ? e.draw(o + s * .2 - e.w, y + my - s * .13, c) : '') + b.draw(o + sw + s * .04, y, c);
        }
      };
    }
    if (n.k === 'wrap') {
      const b = line(n.c, s, tight), a = Math.max(b.a, s * .66) + s * .08, d = Math.max(b.d, s * .06) + s * .08, g = s * (n.by === 'a' ? .16 : .3), h = a + d;
      return {
        w: b.w + g * 2, a, d, draw: (x, y, c) => {
          const l = x + g * .5, r = x + g * 1.5 + b.w, t = y - a, q = s * .16;
          return b.draw(x + g, y, c) + (n.by === 'a' ? path(`M${r1(l)} ${r1(t)}v${r1(h)}M${r1(r)} ${r1(t)}v${r1(h)}`, s * .058, c) : path(`M${r1(l + q * .6)} ${r1(t)}Q${r1(l - q)} ${r1(t + h / 2)} ${r1(l + q * .6)} ${r1(t + h)}M${r1(r - q * .6)} ${r1(t)}Q${r1(r + q)} ${r1(t + h / 2)} ${r1(r - q * .6)} ${r1(t + h)}`, s * .06, c));
        }
      };
    }
    if (n.k === 'blank') { const w = s * .86, a = s * .74, d = s * .12, t = n.c.length ? line(n.c, s, tight) : null; return { w: Math.max(w, t ? t.w + s * .3 : 0) + s * .1, a, d, draw(x, y, c) { const W = this.w - s * .1; return `<rect x="${r1(x + s * .05)}" y="${r1(y - a)}" width="${r1(W)}" height="${r1(a + d)}" rx="${r1(s * .1)}" fill="none" stroke="${c.fill}" stroke-width="${r1(s * .055)}" stroke-dasharray="${r1(s * .14)} ${r1(s * .1)}"/>` + (t ? t.draw(x + s * .05 + (W - t.w) / 2, y, c) : ''); } }; }
    if (n.k === 'mark') {
      const b = line(n.c, s, tight);
      return { ...b, draw: (x, y, c) => b.draw(x, y, c) + (n.by === 'x' ? path(`M${r1(x - s * .06)} ${r1(y + s * .04)}L${r1(x + b.w + s * .06)} ${r1(y - b.a * .86)}`, s * .085, { ...c, fill: c.hue.r, halo: 0 }) : `<ellipse cx="${r1(x + b.w / 2)}" cy="${r1(y - (b.a - b.d) / 2)}" rx="${r1(b.w / 2 + s * .26)}" ry="${r1((b.a + b.d) / 2 + s * .2)}" fill="none" stroke="${c.hue.r}" stroke-width="${r1(s * .07)}"/>`) };
    }
    return { w: 0, a: 0, d: 0, draw: () => '' };
  }

  const memo = new Map();
  const lay = (src, size) => { const k = size + '|' + src; if (!memo.has(k)) memo.set(k, line(parse(src), size, 0)); return memo.get(k); };
  const bright = hex => { const m = /^#([0-9a-f]{3,6})$/i.exec(hex || ''); if (!m) return false; const h = m[1].length === 3 ? [...m[1]].map(c => c + c).join('') : m[1], [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11 > 140; };
  window.MATH = {
    HUE, size: (src, size) => { const b = lay(src, size); return { w: b.w, a: b.a, d: b.d }; }, width: (src, size) => lay(src, size).w,
    /* (x, y) 는 왼쪽 끝과 글자 밑줄. on: 바탕이 'dark' 인지 'light' 인지. 적지 않으면 글자색으로 안다 */
    svg(src, x, y, size, o = {}) { const fill = o.fill || '#15151a'; return `<g role="img" aria-label="${esc(o.alt || src.replace(/@[a-z]/g, '').replace(/[{}]/g, ''))}">${lay(src, size).draw(x, y, { fill, hue: { ...HUE[o.on || (bright(fill) ? 'dark' : 'light')], ...o.hue }, halo: o.halo, hw: o.hw || 8 })}</g>`; },
    clear() { memo.clear(); }
  };
})();
