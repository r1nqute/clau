// 씨앗이 있는 난수, 해시, 자잘한 도구
export function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}
// 상태가 숫자 하나라서 그대로 저장하고 이어 쓸 수 있다
export class Rng {
  constructor(seed) { this.s = seed >>> 0; }
  next() {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n) { return Math.floor(this.next() * n); }
  pick(a) { return a[this.int(a.length)]; }
  range(a, b) { return a + (b - a) * this.next(); }
  shuffle(a) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) { const j = this.int(i + 1); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// 글자 수: 완성형 한글, 이모지 모두 한 글자로 센다
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null;
export const chars = (s) => (seg ? [...seg.segment(s)].map((x) => x.segment) : [...s]);
export const len = (s) => chars(s).length;
export const cut = (s, n) => { const c = chars(s); return c.length <= n ? s : c.slice(0, n).join(''); };

// 받침에 맞는 조사 붙이기: josa('불', '을/를') → '불을'
export function josa(word, pair) {
  const [a, b] = pair.split('/');
  const m = String(word).match(/[가-힣0-9a-zA-Z](?=[^가-힣0-9a-zA-Z]*$)/);
  let has = false;
  if (m) {
    const c = m[0].charCodeAt(0);
    if (c >= 0xac00 && c <= 0xd7a3) {
      const t = (c - 0xac00) % 28;
      has = t > 0;
      if (a === '으로' && t === 8) has = false; // ㄹ 받침 + 로
    } else has = /[013678lmnrLMNR]/.test(m[0]);
  }
  return word + (has ? a : b);
}
// 같은 문장인지 견줄 때 쓰는 꼴
export const norm = (s) => s.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase().replace(/[.!?。…~]+$/g, '').trim();
