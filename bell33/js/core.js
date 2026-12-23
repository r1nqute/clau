'use strict';
// 서른세 번째 종 — 공용 기초: 수, 난수, 조사, 저장, 화면 조각
(function () {
  const B = window.B = { VER: 2 };

  // ---------- 수 ----------
  B.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  B.lerp = (a, b, t) => a + (b - a) * t;
  B.wait = ms => new Promise(r => setTimeout(r, B.quick ? 0 : ms));

  // ---------- 난수 ----------
  B.rng = function (a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  B.rnd = Math.random;
  B.pick = (arr, r) => arr[Math.min(arr.length - 1, ((r || B.rnd)() * arr.length) | 0)];
  B.shuffle = function (arr, r) {
    const a = arr.slice(); r = r || B.rnd;
    for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };

  // ---------- 우리말 ----------
  // B.j('서기', '은') → '서기는'
  const PAIR = {
    은: ['은', '는'], 는: ['은', '는'], 이: ['이', '가'], 가: ['이', '가'], 을: ['을', '를'], 를: ['을', '를'],
    과: ['과', '와'], 와: ['과', '와'], 으로: ['으로', '로'], 로: ['으로', '로'], 아: ['아', '야'], 야: ['아', '야'],
    이라: ['이라', '라'], 이에요: ['이에요', '예요'], 이다: ['이다', '다'], 이었다: ['이었다', '였다']
  };
  const DIGIT = { 0: 1, 1: 8, 3: 1, 6: 1, 7: 8, 8: 8 };
  B.fin = function (w) {
    const c = w.charCodeAt(w.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28;
    return DIGIT[w[w.length - 1]] || 0;
  };
  B.j = function (w, p) {
    let f = B.fin(w);
    if ((p === '으로' || p === '로') && f === 8) f = 0;
    return w + PAIR[p][f ? 0 : 1];
  };
  // 세는 말: 하나, 둘 … 서른셋
  const ONES = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
  const TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
  B.count = n => n <= 0 ? '영' : n > 99 ? String(n) : TENS[(n / 10) | 0] + ONES[n % 10];
  B.countOf = n => B.count(n).replace(/하나$/, '한').replace(/둘$/, '두').replace(/셋$/, '세').replace(/넷$/, '네').replace(/스물$/, '스무');
  B.nth = n => n === 1 ? '첫' : B.countOf(n);
  B.comma = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
  // 화면에 적는 모든 숫자는 여기를 지난다. ‘숫자’를 내놓으면 정말로 지워진다.
  B.N = n => B.lost && B.lost('num') ? '○' : (typeof n === 'number' ? B.comma(n) : String(n));
  // 세 칸 넘게 비운 자리는 화면에서도 비어 있어야 한다 (지워진 이름)
  B.T = s => { s = String(s).replace(/ {3,}/g, m => '\u2003'.repeat(Math.min(5, Math.round(m.length / 3)))); return B.lost && B.lost('num') ? s.replace(/\d(?:[\d,.]*\d)?/g, '○') : s; };

  // ---------- 화면 조각 ----------
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  B.esc = s => String(s).replace(/[&<>"]/g, c => ESC[c]);
  // B.h('button.go', {onclick}, '글', 자식…)
  B.h = function (sel, attr) {
    const m = sel.split('.'), el = document.createElement(m[0] || 'div');
    if (m.length > 1) el.className = m.slice(1).join(' ');
    let i = 1;
    if (attr && typeof attr === 'object' && !attr.nodeType && !Array.isArray(attr)) {
      i = 2;
      for (const k in attr) {
        const v = attr[k];
        if (v === undefined || v === null || v === false) continue;
        if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
        else if (k === 'style' && typeof v === 'object') for (const s in v) { if (s[0] === '-') el.style.setProperty(s, v[s]); else el.style[s] = v[s]; }
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'data') for (const d in v) el.dataset[d] = v[d];
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (; i < arguments.length; i++) B.put(el, arguments[i]);
    return el;
  };
  B.put = function (el, c) {
    if (c === null || c === undefined || c === false) return el;
    if (Array.isArray(c)) { for (const x of c) B.put(el, x); return el; }
    el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  };
  B.$ = (q, r) => (r || document).querySelector(q);
  B.clear = el => { while (el.firstChild) el.removeChild(el.firstChild); return el; };
  B.calm = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || (B.opt && B.opt.calm);

  // ---------- 저장 ----------
  const SK = 'bell33.save.', mem = {};
  B.store = {
    ok: true,
    get(k) {
      try { const s = localStorage.getItem(SK + k); if (s) return JSON.parse(s); } catch (e) { /* 막힌 브라우저 */ }
      return mem[k] === undefined ? null : mem[k];
    },
    set(k, v) {
      mem[k] = v;
      try { localStorage.setItem(SK + k, JSON.stringify(v)); return true; } catch (e) { B.store.ok = false; return false; }
    },
    del(k) { delete mem[k]; try { localStorage.removeItem(SK + k); } catch (e) { /* 무시 */ } }
  };
})();
