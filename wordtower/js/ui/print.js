// 도감을 한 장짜리 그림으로 옮긴다. 화면의 카드와 같은 모양을 캔버스에 다시 그린다.
import { picture, sizeOf } from './card.js';
import { EL_HEX, FX } from '../data.js';
import { chars, len, today } from '../util.js';

const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const memo = new Map(), pic = (src) => { if (!memo.has(src)) memo.set(src, img(src).catch(() => null)); return memo.get(src); };
// 알파만 있는 붓 자국에 빛깔을 입힌다
const tint = (im, color, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, w, h); return c; };
const H = "'East Sea Dokdo'", S = "'Song Myung', serif", B = "'Gowun Batang', serif", INK = '#1c1a18';
const mark = (g, im, color, x, y, w, h) => { if (im) g.drawImage(tint(im, color, Math.ceil(w), Math.ceil(h)), x, y, w, h); };

async function card(g, c, x, y, w) {
  const h = w * 1.4, n = len(c.text), fz0 = { xl: 0.215, l: 0.17, m: 0.142, s: 0.122 }[sizeOf(n)] * w, ui = (k) => pic(`art/ui/${k}.webp`), [paper, frame, drop, sl, el, motif] = await Promise.all([pic('art/hanji.webp'), ui('frame'), ui('drop'), ui('seal'), ui('el_' + c.el), pic(picture(c))]);
  g.save(); g.shadowColor = '#1c1a1866'; g.shadowBlur = 16; g.shadowOffsetY = 7; g.fillStyle = '#f1ebde'; g.fillRect(x, y, w, h); g.restore(); if (paper) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(paper, x - 40, y - 60, Math.max(w, h) * 1.4, Math.max(w, h) * 1.4); g.restore(); } if (frame) { g.globalAlpha = 0.74; const f = 30, d = w * 0.048, a = x + w * 0.018, b = y + w * 0.018, W = w * 0.964, Hh = h - w * 0.036, s = frame.width; for (const [sx, sw, dx, dw] of [[0, f, a, d], [f, s - 2 * f, a + d, W - 2 * d], [s - f, f, a + W - d, d]]) for (const [sy, sh, dy, dh] of [[0, f, b, d], [f, s - 2 * f, b + d, Hh - 2 * d], [s - f, f, b + Hh - d, d]]) if (!(sx === f && sy === f)) g.drawImage(frame, sx, sy, sw, sh, dx, dy, dw, dh); g.globalAlpha = 1; }
  if (motif) { g.globalAlpha = n > 15 ? 0.42 : 1; g.drawImage(motif, x + w * 0.05, y + h * 0.73 - w * 0.6, w * 0.6, w * 0.6); g.globalAlpha = 1; }
  for (let i = 0; i < c.cost; i++) mark(g, drop, INK, x + w * (0.085 + i * 0.103), y + h * 0.06, w * 0.097, w * 0.124); mark(g, sl, EL_HEX[c.el], x + w * 0.765, y + h * 0.06, w * 0.16, w * 0.16); mark(g, el, '#f5efe3', x + w * 0.787, y + h * 0.06 + w * 0.022, w * 0.116, w * 0.116);
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + w * 0.925, y + h * 0.215 + i * w * 0.075, w * 0.024, 0, 7); g.lineWidth = w * (i < c.spark ? 0.017 : 0.008); g.strokeStyle = i < c.spark ? '#ad2d1b' : '#ad2d1b77'; g.stroke(); }
  // 세로로 쓴 문장: 오른쪽 줄부터
  const top = y + h * 0.2, room = h * 0.53, pack = (step) => { const L = []; let cur = [], used = 0; for (const word of c.text.split(' ')) { const k = chars(word), need = k.reduce((a, ch) => a + (',.'.includes(ch) ? 0.4 : 1), 0); if (cur.length && (used + 0.35 + need) * step > room) { L.push(cur); cur = []; used = 0; } if (cur.length) { cur.push(' '); used += 0.35; } cur.push(...k); used += need; } if (cur.length) L.push(cur); return L; };
  let fz = fz0, lines = pack(fz); while (lines.length * fz * 1.04 > w * 0.78 && fz > w * 0.085) { fz *= 0.96; lines = pack(fz); } const step = fz; g.font = `${fz}px ${H}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK;
  g.save(); g.shadowColor = '#f5efe3'; g.shadowBlur = 9; for (let pass = 0; pass < 2; pass++) lines.forEach((ln, i) => { let yy = top; for (const ch of ln) { if (ch === ' ') { yy += step * 0.35; continue; } const low = ',.'.includes(ch); g.fillText(ch, x + w * 0.87 - fz * 0.5 - i * fz * 1.04 + (low ? fz * 0.3 : 0), yy + step * (low ? 0.1 : 0.5)); yy += low ? step * 0.4 : step; } }); g.restore();
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `${w * 0.108}px ${S}`; g.fillText(c.name, x + w * 0.09, y + h * 0.845); let px = x + w * 0.09; g.font = `700 ${w * 0.102}px ${B}`; for (const f of FX) { const v = c.out[f]; if (!v) continue; mark(g, await pic(`art/ui/fx_${f}.webp`), INK, px, y + h * 0.872, w * 0.125, w * 0.125); px += w * 0.145; if (!(f === 'hush' || (f === 'slow' && v === 1))) { g.fillText(String(v), px, y + h * 0.938); px += g.measureText(String(v)).width; } px += w * 0.05; }
}
export async function poster(cards, total) {
  const n = cards.length, cols = n <= 2 ? 2 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), W = 1200, w = cols === 2 ? 420 : 318, gap = 40, top = 300, hh = top + rows * (w * 1.4 + gap) + 110; await Promise.all([document.fonts.load(`40px ${H}`, cards.map((c) => c.text).join('')), document.fonts.load("30px 'Song Myung'", cards.map((c) => c.name).join('') + '나의주문도감'), document.fonts.load("700 30px 'Gowun Batang'", '0123')]).catch(() => {});
  const c = document.createElement('canvas'); c.width = W; c.height = hh; const g = c.getContext('2d'), paper = await pic('art/hanji.webp'); g.fillStyle = '#eee7d9'; g.fillRect(0, 0, W, hh); if (paper) for (let y = 0; y < hh; y += 768) for (let x = 0; x < W; x += 768) g.drawImage(paper, x, y, 768, 768);
  const stroke = await pic('art/ui/stroke1.webp'); mark(g, stroke, INK, 70, 60, 700, 150); g.fillStyle = '#f5efe3'; g.font = `74px ${S}`; g.textBaseline = 'middle'; g.fillText('나의 주문 도감', 120, 134); g.fillStyle = '#554e46'; g.font = `30px ${B}`; g.textAlign = 'right'; g.fillText(total > n ? `모두 ${total}개 가운데 ${n}개` : `주문 ${n}개`, W - 80, 110); g.fillText(today().replace(/-/g, '. '), W - 80, 156); g.textAlign = 'left';
  const x0 = (W - cols * w - (cols - 1) * gap) / 2; for (let i = 0; i < n; i++) await card(g, cards[i], x0 + (i % cols) * (w + gap), top + Math.floor(i / cols) * (w * 1.4 + gap), w);
  g.fillStyle = INK; g.font = `44px ${H}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('언령탑, 내가 쓴 문장이 마법이 된다', W / 2, hh - 62); return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('blob'))), 'image/png'));
}
