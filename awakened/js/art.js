/* 각성 연대기 — 그림 1: 공용 도구, 인물, 기운(이펙트), 물건.
   그림체: 소년만화 톤. 굵은 먹선, 두 톤 셀 음영, 왼쪽 위에서 오는 빛 하나, 반대편 림라이트, 빛나는 눈.
   인물은 300×360 칸에 그리고, 장면(400×300)에 넣을 때 옮기고 줄인다. */
'use strict';
const Art = (() => {
  let N = 0;
  const uid = p => p + (++N).toString(36);
  const INK = '#0c0b10';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function h2r(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.replace(/./g, c => c + c); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function r2h(a) { return '#' + a.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
  function mix(a, b, t) { const A = h2r(a), B = h2r(b); return r2h(A.map((v, i) => v + (B[i] - v) * t)); }
  const dk = (c, t) => mix(c, '#000000', t), lt = (c, t) => mix(c, '#ffffff', t);
  function hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let s = (seed >>> 0) || 7; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const f1 = n => Math.round(n * 10) / 10;
  // 좌우 뒤집기: 절대좌표 M L C Q Z만 쓰는 경로에서 x만 W-x로.
  const mir = (d, W = 300) => { let i = 0; return d.replace(/-?\d*\.?\d+/g, n => (i++ % 2 === 0) ? String(f1(W - n)) : n); };
  const stops = s => s.map(x => `<stop offset="${x[0]}" stop-color="${x[1]}"${x[2] != null ? ` stop-opacity="${x[2]}"` : ''}/>`).join('');
  const lg = (id, s, x2 = 0, y2 = 1, x1 = 0, y1 = 0) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`;
  const rg = (id, s, cx = .5, cy = .5, r = .5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`;
  const P = (d, fill, ex = '') => `<path d="${d}" fill="${fill}"${ex}/>`;
  const OL = (w = 2.4) => ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const LN = (d, c, w, ex = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${ex}/>`;
  const C = (x, y, r, fill, ex = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}"${ex}/>`;

  const ELEM = {
    phys: { n: '물리', c: '#ece6da' }, fire: { n: '화염', c: '#ff6a2b' }, ice: { n: '빙결', c: '#7fdcff' },
    thunder: { n: '뇌전', c: '#ffe34d' }, water: { n: '수류', c: '#3d9cff' }, wind: { n: '바람', c: '#93f5d0' },
    earth: { n: '대지', c: '#d79a55' }, nature: { n: '생명', c: '#72dd6a' }, light: { n: '신성', c: '#fff0a6' },
    dark: { n: '암흑', c: '#ff3a62' }, mind: { n: '정신', c: '#ff74da' }, space: { n: '시공', c: '#8f8cff' },
    cosmic: { n: '우주', c: '#c8a6ff' }, tech: { n: '기계', c: '#3df0ff' }
  };
  const ec = e => (ELEM[e] || ELEM.phys).c;

  /* ───────────── 기운(이펙트): 인물 뒤/앞, 장면 위 ───────────── */
  function flame(x, y, w, h) {
    return `M${f1(x - w / 2)} ${f1(y)} C${f1(x - w * .55)} ${f1(y - h * .45)} ${f1(x - w * .05)} ${f1(y - h * .55)} ${f1(x + w * .08)} ${f1(y - h)} C${f1(x + w * .2)} ${f1(y - h * .6)} ${f1(x + w * .6)} ${f1(y - h * .4)} ${f1(x + w / 2)} ${f1(y)} Z`;
  }
  function bolt(r, x, y, len, dir = 1) {
    let d = `M${f1(x)} ${f1(y)}`; let cx = x, cy = y;
    const n = 5 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) { cx += (r() - .5) * 38; cy += dir * len / n; d += ` L${f1(cx)} ${f1(cy)}`; }
    return d;
  }
  function star4(x, y, s) { return `M${f1(x)} ${f1(y - s)} Q${f1(x)} ${f1(y)} ${f1(x + s)} ${f1(y)} Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y + s)} Q${f1(x)} ${f1(y)} ${f1(x - s)} ${f1(y)} Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y - s)} Z`; }
  function shard(x, y, w, h, a) {
    const ca = Math.cos(a), sa = Math.sin(a);
    const pt = (u, v) => `${f1(x + u * ca - v * sa)} ${f1(y + u * sa + v * ca)}`;
    return `M${pt(0, -h)} L${pt(w, -h * .2)} L${pt(w * .6, h)} L${pt(-w * .6, h)} L${pt(-w, -h * .2)} Z`;
  }
  function runeGlyph(r, x, y, s) {
    const segs = [];
    segs.push(`M${f1(x)} ${f1(y - s)} L${f1(x)} ${f1(y + s)}`);
    const k = 1 + Math.floor(r() * 3);
    for (let i = 0; i < k; i++) {
      const yy = y - s + r() * s * 1.4, dx = (r() < .5 ? -1 : 1) * s * .7;
      segs.push(`M${f1(x)} ${f1(yy)} L${f1(x + dx)} ${f1(yy + (r() < .5 ? -1 : 1) * s * .45)}`);
    }
    return segs.join(' ');
  }
  // 영역(W×H) 뒤쪽 기운
  function fxBack(el, W, H, seed) {
    if (!el) return '';
    const r = rng(hash(el + seed)), c = ec(el), id = uid('fx');
    let s = '';
    const cx = W / 2;
    switch (el) {
      case 'fire': {
        s += `<defs>${lg(id, [[0, '#fff3b0'], [.35, '#ffb02e'], [.75, c], [1, '#8a1405']], 0, 0, 0, 1)}</defs>`;
        for (let i = 0; i < 9; i++) {
          const x = W * (.05 + r() * .9), h = H * (.35 + r() * .5), w = W * (.12 + r() * .12);
          s += P(flame(x, H + 6, w, h), `url(#${id})`, ` opacity="${f1(.55 + r() * .4)}"`);
        }
        break;
      }
      case 'ice': {
        for (let i = 0; i < 11; i++) {
          const a = -Math.PI / 2 + (r() - .5) * 2.6, d = W * (.3 + r() * .25);
          const x = cx + Math.cos(a) * d, y = H * .45 + Math.sin(a) * d * .8;
          s += P(shard(x, y, 7 + r() * 9, 18 + r() * 30, a + Math.PI / 2), lt(c, .25), ` opacity=".75"${OL(1.4)}`);
        }
        break;
      }
      case 'thunder': {
        for (let i = 0; i < 5; i++) {
          const d = bolt(r, W * (.1 + r() * .8), -4, H * (.5 + r() * .5));
          s += LN(d, c, 7, ' opacity=".35"') + LN(d, '#fffbe0', 2.2);
        }
        break;
      }
      case 'water': {
        for (let i = 0; i < 6; i++) {
          const y = H * (.35 + i * .11), a = 14 + r() * 10;
          s += LN(`M-10 ${f1(y)} Q${f1(W * .25)} ${f1(y - a)} ${f1(W * .5)} ${f1(y)} T${f1(W + 10)} ${f1(y)}`, i % 2 ? c : lt(c, .4), 6 - i * .5, ' opacity=".55"');
        }
        break;
      }
      case 'wind': {
        for (let i = 0; i < 7; i++) {
          const y = H * (.15 + r() * .7), x = W * r() * .5, l = W * (.35 + r() * .4);
          s += LN(`M${f1(x)} ${f1(y)} Q${f1(x + l * .5)} ${f1(y - 30)} ${f1(x + l)} ${f1(y - 6)} Q${f1(x + l * 1.05)} ${f1(y + 12)} ${f1(x + l * .85)} ${f1(y + 10)}`, i % 2 ? c : '#ffffff', 3, ' opacity=".5"');
        }
        break;
      }
      case 'earth': {
        for (let i = 0; i < 9; i++) {
          const x = W * r(), y = H * (.1 + r() * .7), s2 = 8 + r() * 18;
          s += P(shard(x, y, s2, s2 * .9, r() * 6), i % 2 ? c : dk(c, .35), OL(1.6));
        }
        break;
      }
      case 'nature': {
        for (let i = 0; i < 5; i++) {
          const x0 = W * r();
          s += LN(`M${f1(x0)} ${H + 4} C${f1(x0 + 40)} ${f1(H * .6)} ${f1(x0 - 40)} ${f1(H * .4)} ${f1(x0 + 20 * (r() - .5))} ${f1(H * (.05 + r() * .2))}`, dk(c, .3), 5, ' opacity=".8"');
        }
        for (let i = 0; i < 12; i++) { const x = W * r(), y = H * r(); s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="8" ry="3.6" fill="${i % 2 ? c : lt(c, .35)}" transform="rotate(${Math.floor(r() * 180)} ${f1(x)} ${f1(y)})" opacity=".85"/>`; }
        break;
      }
      case 'light': {
        s += `<defs>${rg(id, [[0, '#ffffff', .95], [.4, c, .5], [1, c, 0]])}</defs>`;
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2 + r() * .1;
          s += P(`M${f1(cx)} ${f1(H * .38)} L${f1(cx + Math.cos(a - .05) * W)} ${f1(H * .38 + Math.sin(a - .05) * W)} L${f1(cx + Math.cos(a + .05) * W)} ${f1(H * .38 + Math.sin(a + .05) * W)} Z`, c, ' opacity=".22"');
        }
        s += C(cx, H * .38, W * .42, `url(#${id})`);
        break;
      }
      case 'dark': {
        s += `<defs>${rg(id, [[0, '#000000', .9], [.7, dk(c, .6), .5], [1, '#000', 0]])}</defs>`;
        s += C(cx, H * .55, W * .6, `url(#${id})`);
        for (let i = 0; i < 9; i++) {
          const x0 = W * r(), x1 = x0 + (r() - .5) * 140;
          s += LN(`M${f1(x0)} ${H + 8} C${f1(x0 + 60 * (r() - .5))} ${f1(H * .6)} ${f1(x1)} ${f1(H * .45)} ${f1(x1 + 30 * (r() - .5))} ${f1(H * (.08 + r() * .3))}`, '#0a0006', 9 - i * .5, ' opacity=".85"');
          s += LN(`M${f1(x0)} ${H + 8} C${f1(x0 + 60 * (r() - .5))} ${f1(H * .6)} ${f1(x1)} ${f1(H * .45)} ${f1(x1)} ${f1(H * .2)}`, c, 1.4, ' opacity=".55"');
        }
        break;
      }
      case 'mind': {
        for (let i = 1; i < 6; i++) s += `<circle cx="${f1(cx)}" cy="${f1(H * .38)}" r="${f1(i * W * .09)}" fill="none" stroke="${c}" stroke-width="${f1(3 - i * .4)}" opacity="${f1(.7 - i * .1)}"/>`;
        for (let i = 0; i < 8; i++) { const x = W * r(), y = H * r() * .8; s += P(shard(x, y, 6 + r() * 7, 6 + r() * 9, r() * 6), '#2a2230', ` opacity=".85"${OL(1.2)}`); }
        break;
      }
      case 'space': case 'cosmic': {
        s += `<defs>${rg(id, [[0, lt(c, .4), .7], [.6, c, .25], [1, c, 0]])}</defs>`;
        s += `<ellipse cx="${f1(cx)}" cy="${f1(H * .42)}" rx="${f1(W * .55)}" ry="${f1(H * .28)}" fill="url(#${id})"/>`;
        for (let i = 0; i < 4; i++) s += `<ellipse cx="${f1(cx)}" cy="${f1(H * .42)}" rx="${f1(W * (.2 + i * .12))}" ry="${f1(H * (.06 + i * .04))}" fill="none" stroke="${i % 2 ? '#fff' : c}" stroke-width="1.6" opacity=".6" transform="rotate(${-12 + i * 6} ${f1(cx)} ${f1(H * .42)})"/>`;
        for (let i = 0; i < 26; i++) s += C(W * r(), H * r(), r() * 1.8 + .4, '#ffffff', ` opacity="${f1(.4 + r() * .6)}"`);
        if (el === 'space') {
          const R = W * .32, y0 = H * .38;
          for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; s += LN(`M${f1(cx + Math.cos(a) * R * .88)} ${f1(y0 + Math.sin(a) * R * .88)} L${f1(cx + Math.cos(a) * R)} ${f1(y0 + Math.sin(a) * R)}`, '#fff', 2.4, ' opacity=".7"'); }
          s += `<circle cx="${f1(cx)}" cy="${f1(y0)}" r="${f1(R)}" fill="none" stroke="${c}" stroke-width="3" opacity=".7"/>`;
        }
        break;
      }
      case 'tech': {
        const sz = 18;
        for (let y = 0; y < H; y += sz * 1.5) for (let x = (y / (sz * 1.5)) % 2 ? sz * .87 : 0; x < W; x += sz * 1.74) {
          if (r() < .55) continue;
          const pts = []; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; pts.push(`${f1(x + Math.cos(a) * sz * .9)} ${f1(y + Math.sin(a) * sz * .9)}`); }
          s += `<path d="M${pts.join(' L')} Z" fill="none" stroke="${c}" stroke-width="1" opacity="${f1(.15 + r() * .4)}"/>`;
        }
        for (let i = 0; i < 6; i++) { const y = H * r(), x = W * r() * .4; s += LN(`M${f1(x)} ${f1(y)} L${f1(x + 40)} ${f1(y)} L${f1(x + 56)} ${f1(y - 16)} L${f1(x + 120)} ${f1(y - 16)}`, c, 1.6, ' opacity=".7"') + C(x + 120, y - 16, 2.6, c); }
        break;
      }
      case 'phys': default: {
        for (let i = 0; i < 26; i++) {
          const a = i / 26 * Math.PI * 2 + r() * .1, r0 = W * .34, r1 = W * .9;
          s += P(`M${f1(cx + Math.cos(a) * r0)} ${f1(H * .45 + Math.sin(a) * r0)} L${f1(cx + Math.cos(a - .025) * r1)} ${f1(H * .45 + Math.sin(a - .025) * r1)} L${f1(cx + Math.cos(a + .025) * r1)} ${f1(H * .45 + Math.sin(a + .025) * r1)} Z`, c, ' opacity=".28"');
        }
      }
    }
    return s;
  }
  // 앞쪽 작은 입자
  function fxFront(el, W, H, seed) {
    if (!el) return '';
    const r = rng(hash('f' + el + seed)), c = ec(el);
    let s = '';
    const n = 14;
    for (let i = 0; i < n; i++) {
      const x = W * r(), y = H * (.05 + r() * .9), k = r();
      switch (el) {
        case 'fire': s += P(shard(x, y, 2 + k * 3, 3 + k * 4, r() * 6), i % 3 ? '#ffd06a' : c, ' opacity=".9"'); break;
        case 'ice': s += P(star4(x, y, 3 + k * 4), '#ffffff', ' opacity=".85"'); break;
        case 'thunder': s += LN(`M${f1(x)} ${f1(y)} L${f1(x + 6)} ${f1(y + 5)} L${f1(x + 2)} ${f1(y + 9)} L${f1(x + 9)} ${f1(y + 15)}`, i % 2 ? c : '#fff', 1.6); break;
        case 'water': s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(2 + k * 2)}" ry="${f1(3 + k * 3)}" fill="${lt(c, .5)}" opacity=".8"/>`; break;
        case 'light': case 'cosmic': case 'space': s += P(star4(x, y, 2 + k * 5), i % 2 ? '#fff' : c, ' opacity=".9"'); break;
        case 'dark': s += C(x, y, 1 + k * 2.4, i % 2 ? c : '#120008', ' opacity=".8"'); break;
        case 'mind': s += C(x, y, 1 + k * 2, c, ' opacity=".75"'); break;
        case 'earth': s += P(shard(x, y, 2 + k * 3, 2 + k * 3, r() * 6), dk(c, .2), ' opacity=".8"'); break;
        case 'nature': s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="4" ry="2" fill="${c}" transform="rotate(${Math.floor(k * 180)} ${f1(x)} ${f1(y)})" opacity=".85"/>`; break;
        case 'wind': s += LN(`M${f1(x)} ${f1(y)} q10 -5 20 0`, '#fff', 1.2, ' opacity=".6"'); break;
        case 'tech': s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(2 + k * 5)}" height="2" fill="${c}" opacity=".8"/>`; break;
        default: if (i < 6) s += C(x, y, 1 + k * 2, '#fff', ' opacity=".5"');
      }
    }
    return s;
  }

  /* ───────────── 인물 ───────────── */
  const FACE = {
    m: 'M104 112 C104 132 105 142 107 152 L116 192 L140 219 Q150 226 160 219 L184 192 L193 152 C195 142 196 132 196 112 C196 84 176 70 150 70 C124 70 104 84 104 112 Z',
    f: 'M108 114 C108 132 108 144 110 156 Q116 188 140 212 Q150 220 160 212 Q184 188 190 156 C192 144 192 132 192 114 C192 86 174 72 150 72 C126 72 108 86 108 114 Z'
  };
  const FSHADE = {
    m: 'M166 92 C186 102 196 122 195 150 L186 190 L162 218 Q156 222 151 223 C168 204 178 186 181 160 C184 136 180 110 166 92 Z',
    f: 'M164 92 C184 104 192 124 190 156 Q184 188 160 212 Q155 216 151 218 C166 200 176 184 179 160 C182 136 178 112 164 92 Z'
  };
  const RIM = { m: 'M105 118 L106 150 L114 190 L136 216', f: 'M109 120 L110 156 Q116 186 138 210' };
  const EAR = 'M106 140 C95 136 92 156 99 166 C102 171 107 171 108 166 Z';
  const BODY = 'M14 360 L24 306 C38 282 78 268 118 258 L150 270 L182 258 C222 268 262 282 276 306 L286 360 Z';
  const BODY_SH = 'M156 268 L182 258 C222 268 262 282 276 306 L286 360 L168 360 C176 330 172 296 156 268 Z';
  const NECK = 'M127 186 L173 186 L178 266 Q150 278 122 266 Z';
  const EYE = {
    m: { w: 'M110 153 L119 145 Q132 140 145 146 L143 152 Q131 157 117 156 Z', lash: 'M107 155 L118 144 Q132 138 147 146', crease: 'M118 140 Q132 135 144 140', low: 'M120 157 Q131 158 140 154', ic: [131, 150], ir: 6.4, brow: 'M106 137 L146 139 L144 145 L109 143 Z', angry: 'M105 130 L147 141 L144 147 L107 137 Z' },
    f: { w: 'M110 152 Q121 138 145 145 L144 155 Q127 161 113 157 Z', lash: 'M106 151 Q120 133 148 144', crease: 'M116 138 Q130 131 145 138', low: 'M117 158 Q129 161 141 157', ic: [130, 150], ir: 7.8, brow: 'M109 133 Q126 126 146 134 L146 137 Q126 130 110 136 Z', angry: 'M108 129 Q128 130 147 139 L146 142 Q128 134 109 133 Z' }
  };
  const HAIR = {
    spiky: { f: 'M104 178 L98 132 L70 120 L92 104 L60 80 L98 82 L84 38 L120 64 L120 16 L144 56 L158 6 L166 54 L198 18 L188 64 L234 42 L206 84 L246 86 L208 106 L232 124 L202 132 L196 178 L192 178 L190 120 L184 140 L176 112 L166 144 L156 108 L146 142 L136 110 L124 140 L116 114 L110 134 L108 178 Z',
      hl: 'M98 108 L122 74 L152 64 L184 72 L204 100 L196 102 L180 82 L152 74 L124 84 L106 110 Z', st: 'M120 64 L132 96 M158 6 L156 60 M198 18 L182 76 M60 80 L104 100 M234 42 L196 92 M246 86 L204 108' },
    slick: { f: 'M104 172 L101 122 C100 84 122 60 152 58 C184 58 204 80 206 112 L222 104 L208 126 L200 172 L195 172 L193 128 C183 112 168 104 150 104 C132 104 117 112 110 128 L109 172 Z M140 104 C128 118 126 138 132 152 C134 134 141 120 153 106 Z',
      hl: 'M112 100 C118 78 140 66 162 66 C150 72 132 80 122 100 Z', st: 'M118 110 C130 84 160 74 190 84 M124 118 C140 96 166 88 196 100 M114 96 C132 70 170 66 196 86' },
    long: { b: 'M98 118 C86 160 86 232 72 322 L102 332 L120 252 L122 206 L178 206 L178 252 L198 332 L228 322 C214 232 214 160 202 118 Z',
      f: 'M106 184 L101 124 C100 84 124 62 152 62 C180 62 202 82 200 124 L196 184 L190 184 L188 130 L178 146 L170 112 L158 142 L150 106 L142 142 L130 112 L122 146 L112 130 L111 184 Z',
      lock: 'M104 176 C100 222 96 262 90 306 L106 310 C112 266 114 222 113 184 Z',
      hl: 'M110 98 C122 74 146 68 166 70 C150 76 130 84 118 104 Z', st: 'M120 80 L118 120 M150 66 L150 100 M182 80 L184 120' },
    wild: { b: 'M96 116 L62 160 L80 170 L48 222 L74 222 L56 274 L104 242 L112 202 L188 202 L196 242 L244 274 L226 222 L252 222 L220 170 L238 160 L204 116 Z',
      f: 'M104 180 L96 134 L64 126 L88 106 L54 84 L96 82 L80 34 L118 62 L116 8 L144 52 L160 -2 L168 52 L202 12 L192 62 L238 36 L210 82 L252 82 L212 106 L238 126 L204 134 L196 180 L192 180 L190 118 L182 138 L174 108 L164 140 L154 104 L144 138 L132 106 L122 138 L114 112 L110 136 L108 180 Z',
      hl: 'M96 104 L120 70 L152 60 L186 68 L208 98 L198 100 L182 78 L152 70 L122 80 L104 106 Z', st: 'M116 8 L134 90 M202 12 L180 86 M54 84 L104 104 M252 82 L200 106' },
    short: { f: 'M106 150 L102 118 C102 86 124 68 152 68 C180 68 198 86 198 118 L194 150 L190 124 L182 110 L172 118 L164 104 L154 116 L144 104 L134 116 L124 108 L116 122 L110 150 Z',
      hl: 'M112 98 C122 80 140 74 160 74 C146 80 130 88 120 102 Z', st: 'M130 76 L136 96 M160 72 L158 92 M184 86 L178 104' },
    undercut: { f: 'M108 156 L104 114 C104 80 128 60 160 60 C190 62 212 78 216 104 L230 120 L204 116 L198 138 L190 118 C176 110 154 108 136 116 L120 132 L112 156 Z',
      hl: 'M120 88 C134 70 160 64 186 70 C164 74 144 82 130 96 Z', st: 'M124 104 C150 80 190 80 214 104 M132 94 C158 72 196 76 222 112' },
    pony: { b: 'M186 86 C232 92 254 150 242 236 C238 270 224 300 206 318 C218 272 222 230 214 190 C208 160 196 132 180 116 Z',
      f: 'M106 176 L101 124 C100 84 124 62 152 62 C180 62 202 82 200 124 L196 176 L190 176 L188 128 L176 144 L168 110 L156 140 L148 106 L138 140 L128 112 L118 142 L112 128 L111 176 Z',
      hl: 'M112 96 C124 74 146 68 166 70 C150 76 130 86 120 102 Z', st: 'M120 82 L118 118 M150 66 L150 100 M184 82 L186 118' },
    bob: { f: 'M98 208 C92 158 94 104 118 80 C138 64 164 64 184 80 C208 104 210 158 204 208 L188 208 L186 146 L176 118 L162 134 L150 112 L138 134 L124 118 L114 146 L112 208 Z',
      hl: 'M112 100 C122 80 142 72 162 72 C146 80 130 88 120 106 Z', st: 'M120 120 L116 196 M184 120 L188 196' },
    topknot: { f: 'M104 168 L101 122 C100 86 122 66 152 64 C182 64 202 84 202 120 L198 168 L194 168 L192 126 C182 112 168 106 150 106 C132 106 118 112 110 126 L108 168 Z M134 52 C134 36 166 36 166 52 C166 66 134 66 134 52 Z',
      hl: 'M114 98 C122 80 142 72 162 72 C146 78 130 86 122 102 Z', st: 'M120 112 C134 90 166 84 188 98 M150 64 L150 46' },
    braids: { f: 'M104 172 L101 122 C100 84 122 60 152 58 C184 58 204 80 202 120 L198 172 L195 172 L193 128 C183 112 168 104 150 104 C132 104 117 112 110 128 L109 172 Z',
      hl: 'M112 100 C118 78 140 66 162 66 C150 72 132 80 122 100 Z', st: 'M118 110 C130 84 160 74 190 84' },
    bald: { f: '', hl: '', st: '' }
  };
  const BEARD = {
    full: 'M104 148 L108 176 L116 204 L136 230 L150 236 L164 230 L184 204 L192 176 L196 148 L188 150 L186 180 L174 200 L162 206 L150 204 L138 206 L126 200 L114 180 L112 150 Z',
    long: 'M104 150 L110 184 L120 222 L132 272 L144 330 L150 350 L156 330 L168 272 L180 222 L190 184 L196 150 L188 152 L184 182 L170 202 L150 206 L130 202 L116 182 L112 152 Z',
    goatee: 'M136 206 Q150 214 164 206 L160 224 L150 236 L140 224 Z',
    stubble: 'M106 150 L112 186 L136 214 L150 220 L164 214 L188 186 L194 150 L186 160 L180 190 L162 206 L150 208 L138 206 L120 190 L114 160 Z'
  };
  const STACHE = {
    full: 'M128 192 Q140 185 150 190 Q160 185 172 192 Q164 198 150 195 Q136 198 128 192 Z',
    long: 'M124 196 Q140 183 150 189 Q160 183 176 196 Q180 214 173 224 Q164 204 150 200 Q136 204 127 224 Q120 214 124 196 Z',
    goatee: 'M132 192 Q142 187 150 190 Q158 187 168 192 Q160 196 150 194 Q140 196 132 192 Z'
  };

  function outfit(o, skin, rim) {
    const t = o.t || 'tee', c = o.c || '#30333c', a = o.a || '#c0392b';
    let s = '';
    const sh = (fill = dk(c, .35)) => P(BODY_SH, fill, ' opacity=".6"');
    const base = (fill = c) => P(BODY, fill, OL());
    const rimL = LN('M24 306 C38 282 78 268 118 258', rim, 2.5, ' opacity=".75"');
    switch (t) {
      case 'hoodie':
        s += base() + sh();
        s += P('M96 272 C98 236 122 222 150 222 C178 222 202 236 204 272 C186 260 168 255 150 255 C132 255 114 260 96 272 Z', dk(c, .12), OL(2));
        s += LN('M112 264 Q150 296 188 264', INK, 2.2) + LN('M136 278 L131 322 M164 278 L169 322', lt(c, .55), 3);
        break;
      case 'school':
        s += base('#17181f') + sh('#000');
        s += P('M120 252 L150 266 L180 252 L182 278 L150 288 L118 278 Z', '#17181f', OL(2));
        s += LN('M150 288 L150 360', '#000', 2) + [300, 326, 352].map(y => C(150, y, 4, '#e2b84a', OL(1))).join('');
        break;
      case 'blazer':
        s += base() + sh();
        s += P('M122 258 L150 332 L178 258 Z', '#f1efe9', OL(1.6));
        s += P('M145 266 L155 266 L159 326 L150 340 L141 326 Z', a, OL(1.4));
        s += P('M122 258 L150 332 L132 344 L104 268 Z', dk(c, .18), OL(2)) + P(mir('M122 258 L150 332 L132 344 L104 268 Z'), dk(c, .28), OL(2));
        break;
      case 'coat':
        s += base() + sh();
        s += P('M126 262 L150 360 L174 262 Z', dk(c, .55), OL(1.6));
        s += P('M96 304 L102 230 L134 252 L148 304 Z', dk(c, .12), OL(2)) + P(mir('M96 304 L102 230 L134 252 L148 304 Z'), dk(c, .3), OL(2));
        s += LN('M102 230 L134 252 L148 304', a, 2, ' opacity=".9"') + LN(mir('M102 230 L134 252 L148 304'), a, 2, ' opacity=".9"');
        break;
      case 'armor': {
        s += base(dk(c, .45));
        s += P('M106 268 L194 268 L200 332 L150 360 L100 332 Z', c, OL()) + P('M150 268 L194 268 L200 332 L150 360 Z', dk(c, .25), ' opacity=".7"');
        s += LN('M106 270 L194 270 M150 300 L150 352', a, 3) + C(150, 296, 7, a, OL(1.4)) + C(148, 294, 2.4, '#fff', ' opacity=".8"');
        const pl = 'M16 318 C20 278 58 258 110 262 C110 290 98 316 72 328 C52 334 30 332 16 318 Z';
        s += P(pl, c, OL()) + P(mir(pl), dk(c, .25), OL());
        s += LN('M28 304 C48 284 76 276 104 276', a, 3) + LN(mir('M28 304 C48 284 76 276 104 276'), a, 3);
        s += LN('M26 300 C44 282 70 274 98 272', '#ffffff', 1.6, ' opacity=".5"');
        break;
      }
      case 'robe':
        s += base() + sh();
        s += P('M116 256 L150 314 L184 256 L194 264 L150 336 L106 264 Z', a, OL(2));
        s += P('M30 338 L270 338 L274 356 L26 356 Z', dk(a, .25), OL(1.6));
        break;
      case 'suit': {
        s += base() + sh();
        const pan = 'M24 306 C38 282 78 268 118 258 L134 300 L100 360 L14 360 Z';
        s += P(pan, dk(c, .45), OL(1.6)) + P(mir(pan), dk(c, .55), OL(1.6));
        s += C(150, 316, 22, a, OL(2)) + P('M150 300 L155 311 L167 312 L158 320 L161 332 L150 325 L139 332 L142 320 L133 312 L145 311 Z', '#fff7d6', OL(1.2));
        break;
      }
      case 'pirate':
        s += base() + sh();
        s += P('M120 258 L150 344 L180 258 Z', '#efe6d2', OL(1.6)) + P('M136 262 L150 302 L164 262 Z', skin, OL(1.2));
        s += LN('M120 258 L150 344 L180 258', a, 3);
        s += P('M38 294 C58 274 90 266 114 266 L110 284 C88 286 66 292 50 306 Z', a, OL(1.6)) + P(mir('M38 294 C58 274 90 266 114 266 L110 284 C88 286 66 292 50 306 Z'), dk(a, .2), OL(1.6));
        s += LN('M44 300 L40 318 M54 296 L52 316 M64 292 L64 312 M74 290 L76 310', a, 2) + LN(mir('M44 300 L40 318 M54 296 L52 316 M64 292 L64 312 M74 290 L76 310'), dk(a, .2), 2);
        break;
      case 'cyber':
        s += base('#141821') + sh('#000');
        s += P('M118 254 L182 254 L178 272 L122 272 Z', '#2a3140', OL(1.6));
        s += LN('M58 300 L100 300 L120 330 L120 360 M242 300 L200 300 L180 330 L180 360 M150 284 L150 302', a, 2.4) + C(150, 314, 10, a, OL(1.6)) + C(150, 314, 4, '#fff');
        break;
      case 'toga':
        s += base(skin) + P(BODY_SH, dk(skin, .3), ' opacity=".5"');
        s += LN('M160 300 Q178 312 198 302 M196 330 Q210 336 222 330', dk(skin, .4), 1.6);
        s += P('M18 314 C40 292 78 272 118 262 C152 282 192 304 232 360 L118 360 C108 332 66 316 18 314 Z', c, OL());
        s += LN('M60 304 C90 300 112 312 126 340 M90 290 C118 292 140 312 156 344 M118 274 C146 284 170 306 190 342', dk(c, .25), 1.6) + C(110, 268, 7, a, OL(1.4));
        break;
      case 'viking':
        s += base('#5b402b') + sh('#2a1a10');
        s += LN('M80 300 L196 360 M220 300 L104 360', '#2b1c12', 7);
        s += P('M14 332 L20 300 L34 306 L40 284 L56 292 L66 272 L80 282 L94 264 L106 276 L118 260 L132 276 L150 268 L168 276 L182 260 L194 276 L206 264 L220 282 L234 272 L244 292 L260 284 L266 306 L280 300 L286 332 C220 318 180 312 150 314 C120 312 80 318 14 332 Z', c || '#8a7a68', OL(2));
        s += LN('M40 300 L52 290 M80 290 L90 280 M210 282 L222 292 M250 296 L258 306', lt(c || '#8a7a68', .35), 2) + C(150, 300, 8, a, OL(1.4));
        break;
      case 'martial':
        s += base('#efece4') + sh('#b8b3a8');
        s += P('M126 258 L150 300 L172 258 Z', skin, OL(1.2));
        s += P('M118 256 L170 346 L184 338 L134 256 Z', '#efece4', OL(1.8)) + LN('M118 256 L170 346', a, 3);
        s += LN('M60 300 Q70 330 66 360 M236 300 Q228 330 232 360', '#b8b3a8', 1.6);
        break;
      case 'military':
        s += base() + sh();
        s += P('M120 254 L150 270 L180 254 L184 272 L150 286 L116 272 Z', dk(c, .2), OL(1.8));
        s += P('M40 290 L96 276 L98 288 L44 302 Z', a, OL(1.4)) + P(mir('M40 290 L96 276 L98 288 L44 302 Z'), a, OL(1.4));
        s += [0, 1, 2].map(i => `<rect x="${92 + i * 12}" y="304" width="9" height="13" fill="${['#c0392b', '#e2b84a', '#2e6fd8'][i]}" stroke="${INK}" stroke-width="1"/>`).join('');
        break;
      case 'priest':
        s += base('#1b1b22') + sh('#000');
        s += `<rect x="143" y="256" width="14" height="12" fill="#f4f4f0" stroke="${INK}" stroke-width="1.2"/>`;
        s += P('M118 258 L132 360 L148 360 L136 262 Z', a, OL(1.6)) + P(mir('M118 258 L132 360 L148 360 L136 262 Z'), a, OL(1.6));
        break;
      case 'hanbok': {
        s += base('#f3eee2') + sh('#c9c2b2');
        const cols = ['#d6392f', '#f2c230', '#2f6fd6', '#2f9e5a', '#e86aa6'];
        for (let i = 0; i < 5; i++) {
          s += P(`M${14 + i * 8} 360 L${24 + i * 8} ${306 - i * 4} L${32 + i * 8} ${302 - i * 4} L${22 + i * 8} 360 Z`, cols[i]) + P(mir(`M${14 + i * 8} 360 L${24 + i * 8} ${306 - i * 4} L${32 + i * 8} ${302 - i * 4} L${22 + i * 8} 360 Z`), cols[i]);
        }
        s += P('M118 256 L166 334 L180 326 L134 256 Z', '#22304a', OL(1.6)) + P('M150 300 L120 330 L126 336 L156 306 Z', a);
        break;
      }
      case 'bare':
        s += base(skin) + P(BODY_SH, dk(skin, .32), ' opacity=".55"');
        s += LN('M110 286 Q130 306 150 298 Q170 306 190 286', dk(skin, .45), 2) + LN('M150 302 L150 360 M132 324 L168 324 M134 346 L166 346', dk(skin, .4), 1.6) + LN('M62 296 Q76 302 86 322 M238 296 Q224 302 214 322', dk(skin, .4), 1.6);
        s += LN('M66 292 L234 360', '#3a2a1c', 8) + LN('M66 292 L234 360', '#6b4a30', 3);
        break;
      default: // tee
        s += base() + sh();
        s += LN('M122 258 Q150 292 178 258', INK, 2.2) + LN('M70 300 Q80 330 76 360 M230 300 Q222 330 226 360', dk(c, .35), 1.6);
    }
    return s + rimL;
  }

  // 뒤쪽 장식: 날개, 꼬리, 망토, 무기
  function accBack(acc, sp, id) {
    let s = '';
    const a = (sp.out && sp.out.a) || '#c0392b';
    if (acc.includes('cape')) s += P('M70 276 L16 360 L284 360 L230 276 Z', dk(a, .25), OL(2));
    if (acc.includes('wings')) {
      const wc = sp.wc || '#f4f1ea';
      const w = 'M128 250 C80 220 36 160 10 74 C40 104 64 118 92 134 C64 102 46 70 42 30 C76 72 98 104 118 140 C112 100 112 72 120 40 C134 86 140 140 142 200 Z';
      s += P(w, wc, OL()) + P(mir(w), dk(wc, .12), OL());
      s += LN('M110 220 C70 190 40 140 24 92 M118 200 C90 160 70 110 62 64 M126 186 C118 140 118 100 122 70', dk(wc, .25), 1.4);
      s += LN(mir('M110 220 C70 190 40 140 24 92 M118 200 C90 160 70 110 62 64 M126 186 C118 140 118 100 122 70'), dk(wc, .3), 1.4);
    }
    if (acc.includes('dwings')) {
      const wc = sp.wc || '#3a1020';
      const w = 'M130 240 L40 210 L4 120 L30 140 L22 70 L56 120 L60 40 L88 110 L112 52 L126 150 Z';
      s += P(w, wc, OL()) + P(mir(w), dk(wc, .2), OL());
      s += LN('M130 240 L22 70 M130 240 L60 40 M130 240 L112 52', dk(wc, .5), 3) + LN(mir('M130 240 L22 70 M130 240 L60 40 M130 240 L112 52'), dk(wc, .5), 3);
    }
    if (acc.includes('ewings')) {
      const wc = sp.wc || ec(sp.el || 'light');
      for (let i = 0; i < 4; i++) {
        const w = `M136 ${230 - i * 6} L${30 - i * 6} ${200 - i * 44} L${60 - i * 4} ${214 - i * 40} Z`;
        s += P(w, wc, ` opacity="${f1(.75 - i * .12)}"`) + P(mir(w), wc, ` opacity="${f1(.75 - i * .12)}"`);
      }
    }
    if (acc.includes('tails9')) {
      const tc = sp.wc || '#f3efe6';
      for (let i = 0; i < 9; i++) {
        const ang = -80 + i * 20;
        s += `<g transform="rotate(${ang} 150 300)">${P('M140 300 C120 220 136 150 150 96 C164 150 180 220 160 300 Z', i % 2 ? tc : dk(tc, .08), OL(1.6))}${P('M146 130 C148 116 152 108 150 96 C156 112 156 120 154 132 Z', sp.el ? ec(sp.el) : '#ff8a3a', ' opacity=".9"')}</g>`;
      }
    }
    if (acc.includes('sword')) s += `<g transform="rotate(-28 150 180)">${P('M143 40 L157 40 L158 330 L150 350 L142 330 Z', '#cfd6df', OL(2))}${LN('M150 60 L150 320', '#ffffff', 1.4, ' opacity=".7"')}${P('M120 32 L180 32 L182 42 L118 42 Z', a, OL(1.6))}${P('M145 -10 L155 -10 L155 32 L145 32 Z', '#3a2a1c', OL(1.6))}</g>`;
    if (acc.includes('spear')) s += `<g transform="rotate(24 150 180)">${P('M146 -40 L154 -40 L155 380 L145 380 Z', '#6b4a30', OL(1.6))}${P('M150 -90 L166 -40 L150 -24 L134 -40 Z', '#dfe6ee', OL(2))}</g>`;
    if (acc.includes('trident')) s += `<g transform="rotate(20 150 180)">${P('M146 -20 L154 -20 L155 380 L145 380 Z', '#c9a24a', OL(1.6))}${P('M120 -20 L180 -20 L180 -10 L120 -10 Z', '#e2c060', OL(1.6))}${P('M120 -20 L124 -70 L130 -20 Z M146 -20 L150 -84 L154 -20 Z M170 -20 L176 -70 L180 -20 Z', '#e8d27a', OL(1.6))}</g>`;
    if (acc.includes('staff')) s += `<g transform="rotate(16 150 180)">${P('M146 -10 L154 -10 L156 380 L144 380 Z', '#5a3a22', OL(1.6))}${C(150, -26, 16, ec(sp.el || 'light'), OL(2))}${C(146, -30, 5, '#fff', ' opacity=".8"')}</g>`;
    return s;
  }

  function head(sp, g) {
    const t = sp.head;
    const ey = sp.eye || '#ff3a3a';
    switch (t) {
      case 'skull':
        return P('M104 116 C104 70 196 70 196 116 C198 150 188 170 176 182 L172 210 L128 210 L124 182 C112 170 102 150 104 116 Z', '#e6e0cf', OL()) +
          P('M166 90 C186 100 196 120 194 150 C190 168 182 178 176 182 L172 210 L160 210 C168 180 182 150 166 90 Z', '#b9b19c', ' opacity=".8"') +
          P('M116 132 C120 120 142 120 144 136 C144 150 132 156 120 150 Z', '#120c10', OL(1.4)) + P(mir('M116 132 C120 120 142 120 144 136 C144 150 132 156 120 150 Z'), '#120c10', OL(1.4)) +
          C(131, 140, 4.5, ey) + C(169, 140, 4.5, ey) + P('M146 160 L154 160 L150 174 Z', '#120c10') +
          LN('M132 196 L132 210 M140 196 L140 210 M150 196 L150 210 M160 196 L160 210 M168 196 L168 210 M128 196 L172 196', INK, 1.6);
      case 'robot':
        return P('M104 92 L196 92 L204 150 L190 204 L150 218 L110 204 L96 150 Z', '#5d6878', OL()) +
          P('M150 92 L196 92 L204 150 L190 204 L150 218 Z', '#434c59', ' opacity=".8"') +
          P('M108 140 L192 140 L188 162 L112 162 Z', '#0b0f16', OL(1.6)) + P('M112 146 L188 146 L186 156 L114 156 Z', ey, ' opacity=".95"') +
          LN('M150 92 L150 70 M120 186 L180 186 M126 196 L174 196', INK, 2) + C(150, 66, 5, ey, OL(1.4));
      case 'void':
        return P(FACE[g], '#07060c', OL()) + P(FACE[g], 'none', ` stroke="${ey}" stroke-width="1.2" opacity=".6"`) +
          [0, 1, 2, 3, 4, 5, 6, 7].map(i => C(118 + (i * 37) % 64, 100 + (i * 53) % 100, 1 + (i % 3) * .6, '#fff', ' opacity=".7"')).join('') +
          `<ellipse cx="150" cy="148" rx="20" ry="9" fill="${ey}"/>` + `<ellipse cx="150" cy="148" rx="3" ry="8" fill="#000"/>`;
      case 'jackal':
        return P('M118 120 L104 30 L142 92 Z', '#1a1a20', OL()) + P(mir('M118 120 L104 30 L142 92 Z'), '#1a1a20', OL()) +
          P('M116 40 L134 96 L124 102 Z', '#c9a24a', ' opacity=".9"') +
          P('M108 118 C110 86 190 86 192 118 L190 150 L230 186 L226 204 L170 204 L152 218 L128 196 L110 168 Z', '#22222a', OL()) +
          P('M150 96 C176 96 190 108 190 150 L228 186 L226 204 L170 204 Z', '#121216', ' opacity=".7"') +
          P('M126 134 L156 140 L150 148 L128 144 Z', ey) + C(225, 192, 5, '#000') + LN('M190 150 L228 186', '#c9a24a', 1.4, ' opacity=".6"');
      case 'bull':
        return P('M110 100 C90 94 60 80 48 50 C70 66 92 72 116 80 Z', '#e8dcc2', OL()) + P(mir('M110 100 C90 94 60 80 48 50 C70 66 92 72 116 80 Z'), '#e8dcc2', OL()) +
          P('M108 108 C108 74 192 74 192 108 L188 160 L178 200 C170 222 130 222 122 200 L112 160 Z', '#4a2e22', OL()) +
          P('M150 80 C180 82 192 96 192 108 L188 160 L178 200 C172 214 160 218 150 218 Z', '#2e1c14', ' opacity=".7"') +
          P('M124 184 C124 168 176 168 176 184 C176 210 124 210 124 184 Z', '#7a5a48', OL(1.6)) + C(138, 190, 3.5, '#120c0c') + C(162, 190, 3.5, '#120c0c') +
          P('M118 132 L144 140 L140 148 L120 142 Z', ey) + P(mir('M118 132 L144 140 L140 148 L120 142 Z'), ey) + LN('M136 206 Q150 214 164 206', '#e2b84a', 3);
      case 'wolf':
        return P('M108 116 L96 40 L136 88 Z', '#4a4a56', OL()) + P(mir('M108 116 L96 40 L136 88 Z'), '#4a4a56', OL()) +
          P('M104 120 C104 84 196 84 196 120 L200 150 L188 168 L176 208 L150 228 L124 208 L112 168 L100 150 Z', '#55555f', OL()) +
          P('M150 88 C184 90 196 104 196 120 L200 150 L188 168 L176 208 L150 228 Z', '#3a3a44', ' opacity=".7"') +
          P('M132 170 L150 162 L168 170 L172 200 L150 214 L128 200 Z', '#8a8a96', OL(1.4)) + P('M142 176 L158 176 L150 186 Z', '#111') +
          P('M116 132 L144 142 L140 150 L118 144 Z', ey) + P(mir('M116 132 L144 142 L140 150 L118 144 Z'), ey) +
          P('M136 204 L140 216 L144 204 Z M156 204 L160 216 L164 204 Z', '#fff');
    }
    return '';
  }

  function portrait(sp, seed = '') {
    const id = uid('p');
    const g = sp.g === 'f' ? 'f' : 'm';
    const skin = sp.skin || '#eec3a0';
    const sk2 = dk(skin, .26);
    const hc = (sp.hair && sp.hair.c) || '#1b1a21';
    const hs = (sp.hair && sp.hair.s) || (g === 'f' ? 'long' : 'spiky');
    const eye = sp.eye || '#6b4a2f';
    const acc = sp.acc || [];
    const rim = sp.el ? ec(sp.el) : (sp.rim || '#9fe8ff');
    const H = HAIR[hs] || HAIR.spiky;
    const HT = 'transform="translate(150 236) scale(1.1) translate(-150 -236)"';
    let s = `<defs><clipPath id="${id}c"><path d="${FACE[g]}"/></clipPath>${lg(id + 'h', [[0, lt(hc, .2)], [1, dk(hc, .38)]])}${lg(id + 'v', [[0, '#000', .85], [.55, '#000', .3], [1, '#000', 0]])}</defs>`;
    // 뒤: 장식, 뒷머리
    s += accBack(acc, sp, id);
    let bh = '';
    if (H.b && (!sp.head || sp.head === 'human')) bh += P(H.b, `url(#${id}h)`, OL());
    if (hs === 'braids') for (const side of [0, 1]) for (let i = 0; i < 7; i++) { const y = 182 + i * 18, x = 104 - i * 1.4; bh += `<ellipse cx="${f1(side ? 300 - x : x)}" cy="${y}" rx="9" ry="11" fill="${i % 2 ? hc : dk(hc, .15)}"${OL(1.6)}/>`; }
    if (bh) s += `<g ${HT}>${bh}</g>`;
    // 몸, 목
    s += outfit(sp.out || {}, skin, rim);
    s += P(NECK, skin, OL()) + P('M121 202 L140 222 Q150 228 160 222 L179 202 L178 240 Q150 254 122 240 Z', sk2, ' opacity=".9"') + LN('M172 220 L176 262', dk(skin, .4), 1.2, ' opacity=".6"');
    if (sp.out && ['school', 'military', 'cyber'].includes(sp.out.t)) s += P('M120 252 L150 266 L180 252 L182 272 L150 282 L118 272 Z', sp.out.t === 'school' ? '#17181f' : (sp.out.t === 'cyber' ? '#2a3140' : dk(sp.out.c || '#334', .2)), OL(1.8));
    let hd = '';
    if (sp.head && sp.head !== 'human') {
      hd += head(sp, g);
    } else {
      const ear = acc.includes('elfears') ? 'M106 140 C88 120 70 104 62 96 C78 120 92 150 100 166 C103 171 107 171 108 166 Z' : EAR;
      hd += P(ear, skin, OL(2)) + P(mir(ear), sk2, OL(2)) + LN('M101 150 Q99 158 103 163', dk(skin, .35), 1.2) + LN(mir('M101 150 Q99 158 103 163'), dk(skin, .45), 1.2);
      // 얼굴: 바탕, 그림자 면, 머리카락이 드리운 그늘
      hd += P(FACE[g], skin, OL(2.6));
      hd += `<g clip-path="url(#${id}c)">${P(FSHADE[g], sk2, ' opacity=".92"')}${P('M98 106 C120 132 180 132 202 106 L202 136 C176 148 124 148 98 136 Z', sk2, ' opacity=".5"')}`;
      hd += P('M112 172 L122 168 L120 180 Z', sk2, ' opacity=".5"') + LN('M114 178 Q124 186 128 196', dk(skin, .3), 1, ' opacity=".5"');
      if (sp.shadow) hd += `<rect x="90" y="60" width="120" height="112" fill="url(#${id}v)"/>`;
      hd += `</g>`;
      hd += LN(RIM[g], rim, 2.8, ' opacity=".9"');
      // 수염(아래층)
      const bd = sp.beard;
      if (bd && BEARD[bd.s]) {
        const bc = bd.c || hc;
        hd += bd.s === 'stubble' ? P(BEARD.stubble, bc, ' opacity=".28"') : P(BEARD[bd.s], bc, OL(2)) + P(BEARD[bd.s], dk(bc, .3), ` opacity=".35" clip-path="url(#${id}c)"`);
      }
      // 눈: 흰자 외곽선 없이 윗눈꺼풀 선만 굵게
      const E = EYE[g];
      const glow = !!sp.glow;
      const patch = acc.includes('eyepatch');
      hd += `<defs><clipPath id="${id}e0"><path d="${E.w}"/></clipPath><clipPath id="${id}e1"><path d="${mir(E.w)}"/></clipPath></defs>`;
      const eyeOne = (flip) => {
        const T = d => flip ? mir(d) : d;
        const [ix, iy] = E.ic, X = flip ? 300 - ix : ix;
        let e = '';
        if (glow) e += `<ellipse cx="${X}" cy="${iy}" rx="18" ry="9" fill="${eye}" opacity=".4"/>`;
        e += P(T(E.w), glow ? lt(eye, .6) : '#f7f4ee');
        e += `<g clip-path="url(#${id}e${flip ? 1 : 0})">` + `<ellipse cx="${X}" cy="${iy}" rx="${E.ir}" ry="${f1(E.ir * 1.15)}" fill="${eye}"/>` +
          `<ellipse cx="${X}" cy="${iy - 5}" rx="${E.ir + 2}" ry="${f1(E.ir * .55)}" fill="${glow ? lt(eye, .2) : dk(eye, .55)}" opacity=".85"/>` +
          `<ellipse cx="${X}" cy="${iy + 1}" rx="${f1(E.ir * .38)}" ry="${f1(E.ir * .62)}" fill="${glow ? '#ffffff' : dk(eye, .7)}"/>` + C(X + (flip ? -2.2 : 2.2), iy - 2.6, 1.8, '#fff') + `</g>`;
        e += P(T(E.lash) + ' Z', 'none') + LN(T(E.lash), INK, g === 'f' ? 3.8 : 3.4) + LN(T(E.crease), dk(skin, .45), 1.1) + LN(T(E.low), dk(skin, .5), 1.1, ' opacity=".8"');
        if (g === 'f') e += LN(T('M107 150 L100 144 M110 146 L104 139'), INK, 1.8);
        e += P(T(sp.brow === 'calm' ? E.brow : (sp.brow === 'angry' || sp.shadow ? E.angry : E.brow)), dk(hc, .3), OL(1));
        return e;
      };
      hd += eyeOne(false) + (patch ? '' : eyeOne(true));
      // 코, 입
      hd += LN('M152 158 L146 181 L155 183', INK, 1.6) + P('M153 160 L160 178 L155 183 Z', sk2, ' opacity=".55"');
      const m = sp.mouth || 'calm';
      if (m === 'grin') hd += P('M136 195 Q150 207 165 193 Q150 200 136 195 Z', '#fff', OL(1.6));
      else if (m === 'snarl') hd += P('M134 193 L166 191 L160 205 L140 207 Z', '#3a0d10', OL(1.6)) + P('M138 193 L141 200 L144 193 Z M156 192 L159 199 L162 192 Z', '#fff');
      else if (m === 'shout') hd += P('M136 191 Q150 187 164 191 Q164 211 150 213 Q136 211 136 191 Z', '#3a0d10', OL(1.6)) + P('M138 192 Q150 189 162 192 L161 196 Q150 194 139 196 Z', '#fff');
      else hd += LN('M141 199 Q150 201 159 198', INK, 2) + LN('M144 205 Q150 207 156 205', dk(skin, .35), 1.2);
      if (bd && STACHE[bd.s]) hd += P(STACHE[bd.s], bd.c || hc, OL(1.6));
      // 얼굴 위 장식
      if (acc.includes('scar')) hd += LN('M168 126 L184 172', '#f2a7a0', 3) + LN('M168 126 L184 172', '#7a2a2a', 1) + LN('M172 140 L180 138 M176 152 L184 150', '#7a2a2a', 1.2);
      if (acc.includes('runes')) hd += LN('M116 168 L122 178 L118 186 M184 168 L178 178 L182 186 M150 96 L150 108 M144 102 L156 102', rim, 2.4) + LN('M116 168 L122 178 L118 186 M184 168 L178 178 L182 186', '#ffffff', .8);
      if (acc.includes('third')) hd += P('M150 98 Q158 110 150 122 Q142 110 150 98 Z', '#f6f3ec', OL(1.4)) + `<ellipse cx="150" cy="110" rx="3" ry="7" fill="${eye}"/>`;
      if (patch) hd += P('M158 138 L192 140 L190 158 L162 162 Z', '#111', OL(1.6)) + LN('M104 122 L160 140 M190 142 L198 130', '#111', 2.4);
      if (acc.includes('mask')) hd += `<path d="M104 142 Q130 128 150 144 Q170 128 196 142 L190 164 Q170 168 150 156 Q130 168 110 164 Z M117 150 Q129 142 143 150 Q129 158 117 150 Z M183 150 Q171 142 157 150 Q171 158 183 150 Z" fill="${(sp.out && sp.out.a) || '#111'}" fill-rule="evenodd"${OL(1.8)}/>`;
      if (acc.includes('visor')) hd += P('M102 136 L198 136 L194 162 L106 162 Z', rim, ` opacity=".88"${OL(2)}`) + LN('M108 142 L190 142', '#fff', 1.4, ' opacity=".8"');
      if (acc.includes('oni')) hd += P('M106 108 C106 86 194 86 194 108 L194 170 L170 214 L130 214 L106 170 Z', '#b3261e', OL()) + P('M118 128 L144 140 L138 150 L120 144 Z', '#ffd84d', OL(1.2)) + P(mir('M118 128 L144 140 L138 150 L120 144 Z'), '#ffd84d', OL(1.2)) + P('M126 182 L174 182 L166 204 L134 204 Z', '#1a0606', OL(1.4)) + P('M130 182 L136 198 L142 182 Z M158 182 L164 198 L170 182 Z', '#fff') + P('M116 92 L104 60 L128 86 Z', '#e8dcc2', OL(1.6)) + P(mir('M116 92 L104 60 L128 86 Z'), '#e8dcc2', OL(1.6));
      // 머리카락
      if (H.f) {
        hd += P(H.f, `url(#${id}h)`, OL(2.6));
        if (H.hl) hd += P(H.hl, lt(hc, .5), ' opacity=".55"');
        if (H.st) hd += LN(H.st, dk(hc, .55), 1.4, ' opacity=".8"');
        if (H.lock) hd += P(H.lock, `url(#${id}h)`, OL(2)) + P(mir(H.lock), `url(#${id}h)`, OL(2));
        hd += LN('M98 132 C96 110 106 84 126 70', rim, 2.2, ' opacity=".6"');
      }
    }
    // 머리 위 장식
    if (acc.includes('foxears')) { const fe = 'M112 88 L94 26 L138 68 Z'; hd += P(fe, (sp.wc || hc), OL()) + P('M112 80 L102 42 L128 68 Z', '#f0a0a8', ' opacity=".8"') + P(mir(fe), (sp.wc || hc), OL()) + P(mir('M112 80 L102 42 L128 68 Z'), '#f0a0a8', ' opacity=".8"'); }
    if (acc.includes('horns')) { const hn = 'M114 92 C96 72 88 46 98 18 C106 44 116 62 132 78 Z'; hd += P(hn, '#2a2026', OL()) + P(mir(hn), '#2a2026', OL()) + LN('M100 30 C104 50 112 64 124 76', '#ffffff', 1.2, ' opacity=".4"'); }
    if (acc.includes('nemes')) hd += P('M98 186 L94 110 C96 66 204 66 206 110 L202 186 L222 250 L190 250 L186 150 C176 118 124 118 114 150 L110 250 L78 250 Z', '#2c4fa0', OL()) + LN('M96 130 L204 130 M98 150 L112 150 M188 150 L202 150 M90 200 L110 200 M190 200 L210 200 M84 230 L108 230 M192 230 L216 230', '#e2b84a', 4) + P('M140 76 L150 60 L160 76 L150 92 Z', '#e2b84a', OL(1.4));
    if (acc.includes('helm')) hd += P('M98 70 C110 6 190 6 202 70 C190 44 110 44 98 70 Z', '#b3261e', OL()) + P('M100 124 C98 72 124 54 150 54 C176 54 202 72 200 124 L196 156 L182 132 L118 132 L104 156 Z', '#b48a3a', OL()) + LN('M108 120 L192 120', '#e2c070', 2.4) + P('M144 132 L156 132 L156 168 L144 168 Z', '#b48a3a', OL(1.6));
    if (acc.includes('vhelm')) hd += P('M100 120 C98 76 124 58 150 58 C176 58 202 76 200 120 Z', '#7b8592', OL()) + P('M150 58 C176 58 202 76 200 120 L150 120 Z', '#5d6670', ' opacity=".7"') + `<rect x="98" y="112" width="104" height="12" fill="#a8b0ba"${OL(1.6)}/>` + P('M146 120 L154 120 L153 166 L147 166 Z', '#a8b0ba', OL(1.6)) + P('M100 104 C70 92 54 66 50 36 C70 62 88 74 104 84 Z', '#f2efe6', OL(1.8)) + P(mir('M100 104 C70 92 54 66 50 36 C70 62 88 74 104 84 Z'), '#e2ded2', OL(1.8));
    if (acc.includes('hat')) hd += `<ellipse cx="150" cy="100" rx="86" ry="16" fill="#2b3140"${OL()}/>` + P('M110 100 C110 52 130 36 152 36 C174 36 190 52 190 100 Z', '#363d50', OL()) + LN('M112 90 L188 90', '#8a6a3a', 4);
    if (acc.includes('tricorn')) hd += P('M60 112 Q150 88 240 112 Q216 66 150 48 Q84 66 60 112 Z', '#1d1a22', OL()) + LN('M66 108 Q150 86 234 108', '#e2b84a', 3) + C(150, 76, 9, '#f0ece2', OL(1.4)) + LN('M144 72 L156 80 M156 72 L144 80', INK, 1.6);
    if (acc.includes('crown')) hd += P('M106 92 L110 52 L128 74 L150 40 L172 74 L190 52 L194 92 Z', '#e2b84a', OL()) + C(150, 70, 5, '#d62f4a', OL(1.2)) + LN('M108 86 L192 86', '#fff4c0', 1.6, ' opacity=".7"');
    if (acc.includes('laurel')) for (let i = 0; i < 6; i++) { const a = Math.PI * (1.05 - i * .055), x = 150 + Math.cos(a) * 54, y = 112 - Math.sin(a) * 40; hd += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="9" ry="4" fill="#d9b445" transform="rotate(${f1(-a * 57 + 60)} ${f1(x)} ${f1(y)})"${OL(1)}/><ellipse cx="${f1(300 - x)}" cy="${f1(y)}" rx="9" ry="4" fill="#d9b445" transform="rotate(${f1(a * 57 - 60)} ${f1(300 - x)} ${f1(y)})"${OL(1)}/>`; }
    if (acc.includes('circlet')) hd += LN('M104 116 Q150 106 196 116', '#e2b84a', 4) + P('M144 110 L150 100 L156 110 L150 118 Z', ec(sp.el || 'light'), OL(1.2));
    if (acc.includes('headband')) hd += P('M102 112 Q150 100 198 112 L198 124 Q150 112 102 124 Z', (sp.out && sp.out.a) || '#d62f2f', OL(1.8)) + P('M198 116 L236 126 L226 132 L240 146 L198 124 Z', (sp.out && sp.out.a) || '#d62f2f', OL(1.6));
    if (acc.includes('halo')) hd += `<ellipse cx="150" cy="44" rx="48" ry="11" fill="none" stroke="#fff3a8" stroke-width="9" opacity=".35"/><ellipse cx="150" cy="44" rx="48" ry="11" fill="none" stroke="#ffe680" stroke-width="3.5"/>`;
    if (acc.includes('hood')) hd += P('M86 270 C70 200 80 90 150 54 C220 90 230 200 214 270 L196 268 C198 200 190 140 150 118 C110 140 102 200 104 268 Z', (sp.out && sp.out.c) || '#2b2b33', OL()) + P('M150 54 C220 90 230 200 214 270 L196 268 C198 200 190 140 150 118 Z', '#000', ' opacity=".3"');
    return s + `<g ${HT}>${hd}</g>`;
  }

  /* ───────────── 물건 (200×200 칸) ───────────── */
  function item(kind, col) {
    const c = col || '#e2b84a', id = uid('i');
    let s = `<defs>${rg(id, [[0, lt(c, .5), .8], [.5, c, .25], [1, c, 0]])}${lg(id + 'm', [[0, lt(c, .35)], [1, dk(c, .35)]], 1, 1)}</defs>`;
    s += C(100, 100, 92, `url(#${id})`);
    const M = `url(#${id}m)`;
    switch (kind) {
      case 'hammer': s += P('M92 108 L108 108 L111 190 L89 190 Z', '#5a3a22', OL()) + LN('M90 130 L110 136 M90 146 L110 152 M90 162 L110 168', '#2a1a10', 2) + P('M48 50 L152 50 L156 112 L44 112 Z', '#9aa4b0', OL()) + P('M100 50 L152 50 L156 112 L100 112 Z', '#6d7682', ' opacity=".8"') + LN('M70 66 L70 96 M70 72 L82 80 M126 64 L118 96 M126 64 L136 80', c, 3) + LN('M50 56 L150 56', '#fff', 1.6, ' opacity=".6"'); break;
      case 'spear': s += P('M96 70 L104 70 L106 196 L94 196 Z', '#6b4a30', OL()) + P('M100 4 L122 56 L100 76 L78 56 Z', M, OL()) + LN('M100 12 L100 70', '#fff', 1.4, ' opacity=".7"'); break;
      case 'sword': s += P('M92 20 L108 20 L110 132 L100 146 L90 132 Z', '#d6dde6', OL()) + P('M100 20 L108 20 L110 132 L100 146 Z', '#9aa4b0', ' opacity=".7"') + P('M60 134 L140 134 L142 146 L58 146 Z', c, OL()) + P('M94 146 L106 146 L106 182 L94 182 Z', '#3a2a1c', OL()) + C(100, 188, 8, c, OL()) + C(100, 140, 5, '#4ac0ff', OL(1.2)); break;
      case 'trident': s += P('M96 70 L104 70 L106 196 L94 196 Z', '#b48a3a', OL()) + P('M56 64 L144 64 L144 76 L56 76 Z', c, OL()) + P('M56 64 L60 14 L68 64 Z M94 64 L100 0 L106 64 Z M132 64 L140 14 L144 64 Z', M, OL()); break;
      case 'shield': s += C(100, 100, 70, M, OL()) + C(100, 100, 52, dk(c, .2), OL(2)) + C(100, 100, 18, lt(c, .3), OL(2)) + LN('M100 30 L100 170 M30 100 L170 100', dk(c, .45), 2, ' opacity=".5"'); break;
      case 'fruit': s += P('M100 48 C150 40 174 90 160 136 C148 176 52 176 40 136 C26 90 50 40 100 48 Z', c, OL()) + P('M100 48 C150 40 174 90 160 136 C150 168 120 176 100 176 C130 150 140 90 100 48 Z', dk(c, .3), ' opacity=".6"') + LN('M70 70 C90 100 70 130 90 160 M110 60 C130 90 116 130 132 160 M54 104 C80 112 120 100 150 112', lt(c, .6), 2.4, ' opacity=".8"') + P('M100 48 C96 30 104 18 114 12 C112 26 108 38 104 50 Z', '#3a2a1c', OL(1.6)) + P('M104 34 C124 14 150 18 160 30 C140 36 122 38 104 34 Z', '#2f8a4a', OL(1.6)); break;
      case 'apple': s += P('M100 58 C140 40 172 74 162 118 C154 160 120 178 100 166 C80 178 46 160 38 118 C28 74 60 40 100 58 Z', c, OL()) + P('M100 58 C140 40 172 74 162 118 C154 160 120 178 100 166 C130 140 140 90 100 58 Z', dk(c, .25), ' opacity=".6"') + LN('M100 58 C98 40 104 28 112 22', '#3a2a1c', 3) + P('M106 40 C120 26 140 28 146 36 C132 42 118 44 106 40 Z', '#3a9a4a', OL(1.4)) + `<ellipse cx="72" cy="92" rx="8" ry="14" fill="#fff" opacity=".45"/>`; break;
      case 'peach': s += P('M100 50 C150 46 170 100 154 140 C140 172 60 172 46 140 C30 100 50 46 100 50 Z', '#ffb3a6', OL()) + P('M100 50 C150 46 170 100 154 140 C142 166 112 172 100 170 Z', '#ff8a7a', ' opacity=".6"') + LN('M100 52 C90 90 92 130 100 168', '#e0675a', 2) + P('M100 50 C110 30 140 28 150 40 C130 48 112 50 100 50 Z', '#3a9a4a', OL(1.4)); break;
      case 'vial': s += P('M86 30 L114 30 L114 70 C148 86 152 162 100 172 C48 162 52 86 86 70 Z', '#cfe8f0', ` opacity=".55"${OL()}`) + P('M58 120 C70 104 130 104 142 120 C146 150 128 168 100 170 C72 168 54 150 58 120 Z', c, ' opacity=".95"') + `<rect x="82" y="20" width="36" height="14" rx="3" fill="#6b4a30"${OL(2)}/>` + `<ellipse cx="78" cy="110" rx="6" ry="16" fill="#fff" opacity=".55"/>`; break;
      case 'gem': s += P('M100 20 L150 70 L126 170 L74 170 L50 70 Z', c, OL()) + P('M100 20 L150 70 L126 170 L100 170 Z', dk(c, .3), ' opacity=".6"') + LN('M50 70 L150 70 M100 20 L86 70 L100 170 M100 20 L114 70 L100 170', lt(c, .5), 1.6, ' opacity=".8"') + P(star4(78, 54, 9), '#fff'); break;
      case 'ring': s += `<ellipse cx="100" cy="118" rx="52" ry="44" fill="none" stroke="${INK}" stroke-width="18"/><ellipse cx="100" cy="118" rx="52" ry="44" fill="none" stroke="${c}" stroke-width="12"/>` + P('M80 60 L100 36 L120 60 L100 84 Z', '#4ac0ff', OL()) + LN('M58 110 Q60 90 80 80', '#fff', 2, ' opacity=".6"'); break;
      case 'book': s += P('M40 40 L150 30 L162 160 L52 172 Z', dk(c, .35), OL()) + P('M52 172 L162 160 L166 170 L56 182 Z', '#efe6d2', OL(1.6)) + C(101, 102, 30, 'none', ` stroke="${c}" stroke-width="3"`) + P(star4(101, 102, 22), c) + LN('M150 30 L162 160', lt(c, .4), 2); break;
      case 'chalice': s += P('M54 40 L146 40 C146 92 126 110 100 112 C74 110 54 92 54 40 Z', M, OL()) + P('M94 112 L106 112 L108 150 L92 150 Z', c, OL()) + P('M62 168 C62 148 138 148 138 168 Z', c, OL()) + `<ellipse cx="100" cy="42" rx="46" ry="8" fill="#7a0f1a"${OL(1.6)}/>`; break;
      case 'crown': s += P('M30 140 L40 60 L72 100 L100 40 L128 100 L160 60 L170 140 Z', M, OL()) + LN('M34 128 L166 128', '#fff', 2, ' opacity=".6"') + ['#d62f4a', '#4ac0ff', '#3fcf6a', '#ffffff', '#ff8a3a', '#8a7dff', '#222'].map((g, i) => C(46 + i * 18, 118, 6, g, OL(1.2))).join(''); break;
      case 'feather': s += P('M150 20 C80 50 50 120 56 176 C100 160 150 90 150 20 Z', c, OL()) + LN('M150 20 C110 80 80 130 56 176', dk(c, .4), 2.4) + LN('M120 70 L96 64 M106 100 L80 96 M92 126 L70 122 M128 60 L136 80 M112 92 L124 110', dk(c, .3), 1.4); break;
      case 'scroll': s += `<rect x="46" y="50" width="108" height="100" fill="#efe2c2"${OL()}/>` + `<rect x="38" y="38" width="124" height="16" rx="8" fill="#8a5a2a"${OL()}/><rect x="38" y="146" width="124" height="16" rx="8" fill="#8a5a2a"${OL()}/>` + LN('M62 76 L138 76 M62 92 L130 92 M62 108 L138 108 M62 124 L120 124', '#6a4a2a', 3); break;
      case 'orb': s += C(100, 104, 56, M, OL()) + C(84, 86, 14, '#fff', ' opacity=".55"') + `<ellipse cx="100" cy="168" rx="48" ry="10" fill="#000" opacity=".3"/>`; break;
      case 'mask': s += P('M50 50 C50 30 150 30 150 50 L150 120 L124 170 L76 170 L50 120 Z', c, OL()) + P('M64 78 L94 90 L88 102 L66 96 Z', '#ffd84d', OL(1.2)) + P(mir('M64 78 L94 90 L88 102 L66 96 Z', 200), '#ffd84d', OL(1.2)) + P('M74 132 L126 132 L118 156 L82 156 Z', '#1a0606', OL(1.4)) + P('M60 36 L48 6 L76 32 Z', '#e8dcc2', OL(1.4)) + P(mir('M60 36 L48 6 L76 32 Z', 200), '#e8dcc2', OL(1.4)); break;
      case 'helmet': s += P('M44 120 C40 50 70 26 100 26 C130 26 160 50 156 120 L140 164 L60 164 Z', M, OL()) + P('M60 84 L140 84 L136 110 L64 110 Z', '#0b0f16', OL(1.6)) + P('M66 90 L134 90 L132 102 L68 102 Z', '#3df0ff', ' opacity=".9"') + LN('M100 30 L100 80 M70 130 L130 130', dk(c, .4), 2); break;
      case 'egg': s += P('M100 30 C150 30 164 110 152 140 C140 172 60 172 48 140 C36 110 50 30 100 30 Z', M, OL()) + LN('M64 90 L84 100 L100 86 L118 102 L138 90', dk(c, .4), 2) + LN('M58 124 L80 132 L100 120 L122 134 L144 122', dk(c, .4), 2); break;
      case 'staff': s += P('M94 60 L106 60 L110 196 L90 196 Z', '#5a3a22', OL()) + C(100, 44, 26, M, OL()) + C(92, 36, 7, '#fff', ' opacity=".7"'); break;
      case 'lyre': s += P('M60 170 C40 120 40 60 70 30 L80 40 C64 70 66 120 84 160 Z', c, OL()) + P(mir('M60 170 C40 120 40 60 70 30 L80 40 C64 70 66 120 84 160 Z', 200), c, OL()) + `<rect x="60" y="150" width="80" height="22" fill="${dk(c, .3)}"${OL()}/>` + LN('M86 60 L86 150 M100 56 L100 150 M114 60 L114 150', '#fff', 1.4) + LN('M66 56 L134 56', c, 5); break;
      case 'mirror': s += `<ellipse cx="100" cy="86" rx="54" ry="64" fill="#0d0f18"${OL()}/>` + `<ellipse cx="100" cy="86" rx="54" ry="64" fill="none" stroke="${c}" stroke-width="7"/>` + P('M92 150 L108 150 L112 196 L88 196 Z', c, OL()) + LN('M74 50 L90 70 M80 40 L104 72', '#fff', 2, ' opacity=".5"'); break;
      case 'scale': s += P('M96 30 L104 30 L106 170 L94 170 Z', c, OL()) + LN('M40 60 L160 60', c, 5) + LN('M40 60 L24 120 M40 60 L56 120 M160 60 L144 120 M160 60 L176 120', INK, 1.4) + P('M20 120 C20 140 60 140 60 120 Z', c, OL()) + P('M140 120 C140 140 180 140 180 120 Z', c, OL()) + `<rect x="66" y="168" width="68" height="14" fill="${c}"${OL()}/>` + P(star4(160, 112, 7), '#fff'); break;
      case 'ankh': s += `<ellipse cx="100" cy="54" rx="26" ry="32" fill="none" stroke="${INK}" stroke-width="20"/><ellipse cx="100" cy="54" rx="26" ry="32" fill="none" stroke="${c}" stroke-width="13"/>` + P('M92 84 L108 84 L110 188 L90 188 Z', c, OL()) + P('M44 94 L156 94 L156 112 L44 112 Z', c, OL()); break;
      case 'disc': s += C(100, 100, 64, M, OL()) + C(100, 100, 24, '#0d0f18', OL(2)); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; s += P(`M${f1(100 + Math.cos(a) * 62)} ${f1(100 + Math.sin(a) * 62)} L${f1(100 + Math.cos(a + .14) * 84)} ${f1(100 + Math.sin(a + .14) * 84)} L${f1(100 + Math.cos(a + .2) * 62)} ${f1(100 + Math.sin(a + .2) * 62)} Z`, c, OL(1.2)); } break;
      case 'vajra': s += P('M92 80 L108 80 L108 120 L92 120 Z', c, OL()) + C(100, 100, 12, lt(c, .3), OL(2)) + P('M100 80 C80 60 76 30 100 8 C124 30 120 60 100 80 Z', M, OL()) + P('M100 120 C80 140 76 170 100 192 C124 170 120 140 100 120 Z', M, OL()) + LN('M100 80 C70 60 60 40 70 20 M100 80 C130 60 140 40 130 20 M100 120 C70 140 60 160 70 180 M100 120 C130 140 140 160 130 180', c, 3); break;
      case 'needle': s += `<rect x="40" y="110" width="120" height="70" rx="6" fill="#6b4a30"${OL()}/>` + P('M60 110 L140 110 L130 80 L70 80 Z', '#8a6a40', OL()) + C(100, 60, 22, '#f0e8d8', OL()) + LN('M30 150 L180 60', '#d6dde6', 3) + C(180, 60, 4, ec('dark')); break;
      case 'chip': s += `<rect x="50" y="50" width="100" height="100" rx="8" fill="#1a2230"${OL()}/>` + `<rect x="70" y="70" width="60" height="60" fill="${c}"${OL(1.6)}/>` + LN('M30 70 L50 70 M30 100 L50 100 M30 130 L50 130 M150 70 L170 70 M150 100 L170 100 M150 130 L170 130 M70 30 L70 50 M100 30 L100 50 M130 30 L130 50 M70 150 L70 170 M100 150 L100 170 M130 150 L130 170', '#9aa4b0', 4); break;
      case 'bow': s += LN('M70 20 C150 60 150 140 70 180', INK, 9) + LN('M70 20 C150 60 150 140 70 180', c, 5) + LN('M70 20 L70 180', '#fff', 1.4) + LN('M40 100 L170 100', '#6b4a30', 4) + P('M170 100 L156 92 L156 108 Z', '#d6dde6', OL(1.4)); break;
      case 'sling': s += LN('M40 40 C60 120 140 120 160 40', '#6b4a30', 5) + C(100, 118, 16, '#9aa4b0', OL()); break;
      case 'gourd': s += C(100, 74, 30, c, OL()) + C(100, 136, 46, c, OL()) + `<rect x="94" y="32" width="12" height="16" fill="#6b4a30"${OL(1.6)}/>` + LN('M80 104 L120 104', '#d62f2f', 5); break;
      case 'ark': s += `<rect x="30" y="80" width="140" height="80" fill="${M}"${OL()}/>` + `<rect x="24" y="70" width="152" height="16" fill="${c}"${OL()}/>` + P('M50 70 C40 40 60 30 76 50 L90 70 Z', c, OL(1.6)) + P(mir('M50 70 C40 40 60 30 76 50 L90 70 Z', 200), c, OL(1.6)) + LN('M10 150 L190 150', '#6b4a30', 6); break;
      default: s += C(100, 100, 40, M, OL());
    }
    return s;
  }

  return { uid, INK, mix, dk, lt, hash, rng, f1, mir, lg, rg, P, OL, LN, C, star4, shard, flame, bolt, runeGlyph, ELEM, ec, fxBack, fxFront, portrait, item };
})();
