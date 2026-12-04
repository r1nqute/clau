'use strict';
// ON AIR! — 기초: 수학, 난수, 입력, 저장, 글자, 트윈
(function () {
  const OA = window.OA = { W: 480, H: 270, t: 0, dt: 0, frame: 0 };

  // ---------- 수학 ----------
  OA.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  OA.lerp = (a, b, t) => a + (b - a) * t;
  OA.approach = (v, to, step) => v < to ? Math.min(to, v + step) : Math.max(to, v - step);
  OA.rng = function (seed) {
    let a = (seed >>> 0) || 1;
    const f = function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    f.int = n => Math.floor(f() * n);
    f.range = (lo, hi) => lo + f() * (hi - lo);
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    f.chance = p => f() < p;
    f.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; };
    return f;
  };
  OA.R = OA.rng((Date.now() ^ 0x5eed) >>> 0);
  OA.hashStr = function (s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  OA.fmt = n => Math.round(n).toLocaleString('ko-KR');
  OA.ease = {
    lin: t => t,
    out: t => 1 - (1 - t) * (1 - t) * (1 - t),
    in: t => t * t * t,
    io: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    back: t => { const c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    elastic: t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1,
    bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; }
  };
  // 한국어 조사: 받침 유무
  OA.josa = function (word, pair) {
    const c = String(word).charCodeAt(String(word).length - 1);
    const has = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 !== 0 : false;
    const [a, b] = pair.split('/');
    return word + (has ? a : b);
  };

  // ---------- 입력 ----------
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    KeyZ: 'a', Space: 'a', Enter: 'a', NumpadEnter: 'a', KeyJ: 'a',
    KeyX: 'b', Escape: 'b', Backspace: 'b', KeyK: 'b',
    KeyC: 'menu', Tab: 'menu', KeyI: 'menu',
    KeyP: 'photo', KeyM: 'map', KeyH: 'chat', KeyQ: 'l', KeyE: 'r', KeyF: 'fs', KeyR: 'x'
  };
  const held = {}, pressed = {}, holdT = {}, repT = {};
  const input = OA.input = {
    device: 'key',
    down: a => !!held[a],
    hit: a => !!pressed[a],
    // 메뉴용 누르고 있으면 반복
    rep: a => !!pressed[a] || !!repT[a + '!'],
    set(a, v) {
      if (v && !held[a]) { pressed[a] = true; holdT[a] = 0; }
      held[a] = !!v;
    },
    update(dt) {
      for (const k in repT) delete repT[k];
      for (const a in held) {
        if (!held[a]) continue;
        const before = holdT[a] || 0;
        holdT[a] = before + dt;
        if (holdT[a] > 0.32) {
          const n0 = Math.floor((before - 0.32) / 0.075), n1 = Math.floor((holdT[a] - 0.32) / 0.075);
          if (n1 > n0 || before <= 0.32) repT[a + '!'] = true;
        }
      }
    },
    endFrame() { for (const k in pressed) delete pressed[k]; },
    clear() { for (const k in held) held[k] = false; for (const k in pressed) delete pressed[k]; },
    any() { for (const k in pressed) if (pressed[k]) return true; return false; },
    ok: () => !!pressed.a,
    back: () => !!pressed.b,
    axis() { return { x: (held.right ? 1 : 0) - (held.left ? 1 : 0), y: (held.down ? 1 : 0) - (held.up ? 1 : 0) }; },
    lastKey: null
  };
  window.addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const a = KEYMAP[e.code];
    input.lastKey = e.code;
    input.device = 'key';
    if (OA.audio) OA.audio.wake();
    if (!a) return;
    e.preventDefault();
    if (!e.repeat) input.set(a, true);
  });
  window.addEventListener('keyup', e => {
    const a = KEYMAP[e.code];
    if (a) { e.preventDefault(); input.set(a, false); }
  });
  window.addEventListener('blur', () => input.clear());

  // 게임패드: 매 프레임 읽는다
  const padPrev = {};
  input.pollPad = function () {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let p = null;
    for (const g of pads) if (g && g.connected) { p = g; break; }
    if (!p) return;
    const b = i => p.buttons[i] && p.buttons[i].pressed;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    const st = {
      up: b(12) || ay < -0.5, down: b(13) || ay > 0.5, left: b(14) || ax < -0.5, right: b(15) || ax > 0.5,
      a: b(0), b: b(1), menu: b(9) || b(3), photo: b(8), l: b(4), r: b(5), x: b(2)
    };
    for (const k in st) {
      if (st[k] !== !!padPrev[k]) { input.set(k, st[k]); if (st[k]) input.device = 'pad'; }
      padPrev[k] = st[k];
    }
  };

  // ---------- 저장 ----------
  OA.store = {
    get(k, def) { try { const v = localStorage.getItem('onair:' + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
    set(k, v) { try { localStorage.setItem('onair:' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem('onair:' + k); } catch (e) { /* 없음 */ } }
  };

  // ---------- 글자 ----------
  // 픽셀 글꼴을 한 글자씩 잘라 문턱값을 먹여 또렷하게 만든 뒤 캐시에 넣어 쓴다.
  const FONTS = {
    m: { css: '12px Galmuri11', h: 12, lh: 14 },
    s: { css: '10px Galmuri9', h: 10, lh: 12 }
  };
  OA.FONTS = FONTS;
  const glyphs = new Map(), widths = new Map();
  let mcx = null;
  function measureCtx() { if (!mcx) mcx = document.createElement('canvas').getContext('2d'); return mcx; }
  function gw(ch, f) {
    const k = f + ch;
    let w = widths.get(k);
    if (w === undefined) {
      const c = measureCtx(); c.font = FONTS[f].css;
      w = Math.round(c.measureText(ch).width);
      if (ch === ' ') w = f === 'm' ? 4 : 3;
      widths.set(k, w);
    }
    return w;
  }
  function glyph(ch, f, color) {
    const k = f + '|' + color + '|' + ch;
    let g = glyphs.get(k);
    if (g) return g;
    if (glyphs.size > 6000) glyphs.clear();
    const F = FONTS[f], w = gw(ch, f) + 2, h = F.h + 4;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d');
    cx.font = F.css; cx.textBaseline = 'top'; cx.fillStyle = '#fff';
    cx.fillText(ch, 0, 1);
    const id = cx.getImageData(0, 0, w, h), d = id.data;
    const col = OA.px ? OA.px.hex(color) : [255, 255, 255];
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (a >= 110) { d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; } else d[i + 3] = 0;
    }
    cx.putImageData(id, 0, 0);
    glyphs.set(k, cv);
    return cv;
  }
  const TAGS = { r: '#ff6b7a', y: '#ffd95e', g: '#7fe08a', b: '#6cc6ff', p: '#ff8fd0', o: '#ffa64d', v: '#b99cff', w: '#ffffff', d: '#8d87a8', c: '#7ff0e8' };
  OA.TAGS = TAGS;
  // {y}노랑{/} {wave}출렁{/} {shake}흔들{/}
  function parse(str, color) {
    const out = [];
    let col = color, fx = 0, i = 0;
    const stack = [];
    str = String(str);
    while (i < str.length) {
      const ch = str[i];
      if (ch === '{') {
        const j = str.indexOf('}', i);
        if (j > i) {
          const tag = str.slice(i + 1, j);
          if (tag === '/') { const s = stack.pop(); if (s) { col = s[0]; fx = s[1]; } else { col = color; fx = 0; } }
          else if (tag === 'wave') { stack.push([col, fx]); fx = 1; }
          else if (tag === 'shake') { stack.push([col, fx]); fx = 2; }
          else if (TAGS[tag]) { stack.push([col, fx]); col = TAGS[tag]; }
          else if (tag[0] === '#') { stack.push([col, fx]); col = tag; }
          i = j + 1; continue;
        }
      }
      const cp = str.codePointAt(i), s = String.fromCodePoint(cp);
      out.push({ ch: s, col, fx });
      i += s.length;
    }
    return out;
  }
  OA.measure = function (str, font) {
    const f = font || 'm';
    let w = 0;
    for (const g of parse(str, '#fff')) w += gw(g.ch, f);
    return w;
  };
  // 줄 바꿈: 공백 우선, 넘치면 글자 단위
  OA.wrap = function (str, maxW, font) {
    const f = font || 'm', lines = [];
    for (const para of String(str).split('\n')) {
      const toks = para.split(/(\s+)/);
      let line = '', lw = 0;
      for (const tk of toks) {
        const w = OA.measure(tk, f);
        if (lw + w <= maxW || !line) {
          if (w > maxW) {
            for (const g of tk) {
              const cw = OA.measure(g, f);
              if (lw + cw > maxW && line) { lines.push(line); line = ''; lw = 0; }
              line += g; lw += cw;
            }
          } else { line += tk; lw += w; }
        } else {
          lines.push(line.replace(/\s+$/, ''));
          line = tk.replace(/^\s+/, ''); lw = OA.measure(line, f);
        }
      }
      lines.push(line);
    }
    // 태그가 줄을 넘어가면 색이 끊기므로 줄마다 열린 태그를 이어 준다
    const fixed = []; let open = [];
    for (const l of lines) {
      fixed.push(open.map(t => '{' + t + '}').join('') + l);
      const re = /\{([^}]*)\}/g; let m;
      while ((m = re.exec(l))) { if (m[1] === '/') open.pop(); else open.push(m[1]); }
    }
    return fixed;
  };
  // 글자 그리기. o: {color, font, align, shadow, outline, limit(보일 글자 수), t}
  OA.text = function (ctx, str, x, y, o) {
    o = o || {};
    const f = o.font || 'm', color = o.color || '#ffffff';
    const gl = parse(str, color);
    let w = 0;
    for (const g of gl) w += gw(g.ch, f);
    let cx = Math.round(o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x);
    const cy = Math.round(y);
    const lim = o.limit === undefined ? Infinity : o.limit;
    const t = OA.t;
    let n = 0;
    for (const g of gl) {
      if (n >= lim) break;
      n++;
      const adv = gw(g.ch, f);
      if (g.ch !== ' ') {
        let dx = 0, dy = 0;
        if (g.fx === 1) dy = Math.round(Math.sin(t * 8 + n * 0.7) * 1.5);
        else if (g.fx === 2) { dx = Math.round((Math.random() - 0.5) * 2); dy = Math.round((Math.random() - 0.5) * 2); }
        if (o.outline) {
          const og = glyph(g.ch, f, o.outline);
          ctx.drawImage(og, cx + dx - 1, cy + dy - 1); ctx.drawImage(og, cx + dx + 1, cy + dy - 1);
          ctx.drawImage(og, cx + dx - 1, cy + dy + 1); ctx.drawImage(og, cx + dx + 1, cy + dy + 1);
          ctx.drawImage(og, cx + dx, cy + dy - 1); ctx.drawImage(og, cx + dx, cy + dy + 1);
          ctx.drawImage(og, cx + dx - 1, cy + dy); ctx.drawImage(og, cx + dx + 1, cy + dy);
        } else if (o.shadow) {
          ctx.drawImage(glyph(g.ch, f, o.shadow), cx + dx, cy + dy + 1);
        }
        ctx.drawImage(glyph(g.ch, f, g.col), cx + dx, cy + dy);
      }
      cx += adv;
    }
    return w;
  };
  OA.textLen = str => parse(str, '#fff').length;

  // ---------- 트윈 / 타이머 ----------
  const tweens = [];
  OA.tween = function (obj, to, dur, ease, done) {
    const from = {};
    for (const k in to) from[k] = obj[k];
    const tw = { obj, from, to, dur: Math.max(0.0001, dur), t: 0, ease: ease || OA.ease.out, done };
    tweens.push(tw);
    return tw;
  };
  const timers = [];
  OA.after = function (sec, fn) { const t = { t: sec, fn }; timers.push(t); return t; };
  OA.cancel = function (t) { let i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); i = tweens.indexOf(t); if (i >= 0) tweens.splice(i, 1); };
  OA.clearTimers = function () { timers.length = 0; tweens.length = 0; };
  OA.tick = function (dt) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur), e = tw.ease(k);
      for (const p in tw.to) tw.obj[p] = tw.from[p] + (tw.to[p] - tw.from[p]) * e;
      if (k >= 1) { tweens.splice(i, 1); if (tw.done) tw.done(); }
    }
    for (let i = timers.length - 1; i >= 0; i--) {
      const t = timers[i];
      t.t -= dt;
      if (t.t <= 0) { timers.splice(i, 1); t.fn(); }
    }
  };

  // ---------- 그리기 도구 ----------
  OA.rect = function (ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  // 도트 창틀: 모서리를 한 칸 깎은 상자
  OA.box = function (ctx, x, y, w, h, o) {
    o = o || {};
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const bg = o.bg || 'rgba(22,16,40,0.92)', line = o.line || '#f6e7ff', dark = o.dark || '#0b0716';
    ctx.fillStyle = dark;
    ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
    ctx.fillStyle = line;
    ctx.fillRect(x + 2, y + 1, w - 4, 1); ctx.fillRect(x + 2, y + h - 2, w - 4, 1);
    ctx.fillRect(x + 1, y + 2, 1, h - 4); ctx.fillRect(x + w - 2, y + 2, 1, h - 4);
    ctx.fillStyle = bg;
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    if (o.accent) { ctx.fillStyle = o.accent; ctx.fillRect(x + 2, y + 2, w - 4, 1); }
  };
  OA.bar = function (ctx, x, y, w, h, v, max, col, back) {
    const k = max > 0 ? OA.clamp(v / max, 0, 1) : 0;
    ctx.fillStyle = back || '#1a1030'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = col; ctx.fillRect(x, y, Math.round(w * k), h);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, y, Math.round(w * k), 1);
  };
})();
