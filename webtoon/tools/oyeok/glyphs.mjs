// 하늘에 걸린 은빛 문양 43개를 만든다. (그림 AI 는 같은 무늬를 두 번 그리지 못해서, 문양만은 수식으로 만든다)
// 쓰는 법: node tools/oyeok/glyphs.mjs   → works/oyeok/glyphs.js
// 문양 하나는 200×200 칸. 한 점에서 뻗는 휘어진 갈래들과, 갈래가 지나간 자국(호), 받치는 획으로 이루어진다.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), R = Math.PI / 180, r1 = n => Math.round(n * 10) / 10;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// 갈래 하나: 뿌리에서 a 방향으로 len 만큼 뻗으며 curl 만큼 휜다. 끝은 둥글다.
function limb(x, y, a, len, curl, w, late = 1.4) {
  const n = 22, L = [], S = [], pts = []; let px = x, py = y;
  for (let i = 0; i <= n; i++) {
    const t = i / n, an = (a + curl * Math.pow(t, late)) * R;
    if (i) { px += Math.cos(an) * len / n; py -= Math.sin(an) * len / n; }
    const wd = w * (.2 + .8 * Math.sin(Math.PI * Math.min(1, .05 + t * .8))) / 2;
    pts.push([px, py, an, wd]);
  }
  for (const [qx, qy, an, wd] of pts) { L.push([qx - Math.sin(an) * wd, qy - Math.cos(an) * wd]); S.push([qx + Math.sin(an) * wd, qy + Math.cos(an) * wd]); }
  const [tx, ty, ta, tw] = pts[n], cap = [];
  for (let k = 1; k < 7; k++) { const b = ta + Math.PI / 2 - Math.PI * k / 7; cap.push([tx + Math.cos(b) * tw, ty - Math.sin(b) * tw]); }
  return [...L, ...cap, ...S.reverse()];
}
// 지나간 자국: 가늘어지는 호
function arc(cx, cy, r, a0, a1, w) {
  const n = 26, O = [], I = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = (a0 + (a1 - a0) * t) * R, h = w * Math.sin(Math.PI * (.08 + .84 * t)) / 2; O.push([cx + Math.cos(a) * (r + h), cy - Math.sin(a) * (r + h)]); I.push([cx + Math.cos(a) * (r - h), cy - Math.sin(a) * (r - h)]); }
  return [...O, ...I.reverse()];
}
const dot = (x, y, r) => Array.from({ length: 16 }, (_, i) => [x + Math.cos(i / 8 * Math.PI) * r, y + Math.sin(i / 8 * Math.PI) * r]);
const flip = P => P.map(s => s.map(([x, y]) => [200 - x, y]));
const turn = (P, deg, cx = 100, cy = 100) => P.map(s => s.map(([x, y]) => { const c = Math.cos(deg * R), n = Math.sin(deg * R); return [cx + (x - cx) * c - (y - cy) * n, cy + (x - cx) * n + (y - cy) * c]; }));

// 열한 번째 문양. t 가 0→1 로 가는 동안 아주 조금 움직인다
export const eleven = t => {
  const m = (a, b) => a + (b - a) * t;
  return [
    limb(100, 176, m(178, 172), 90, m(-50, -32), 17, 1.5), limb(100, 176, 138, 134, m(-40, -22), 16, 3), limb(100, 176, 108, 156, m(24, 11), 16.5, 3),
    limb(100, 176, 80, 150, m(-46, -30), 16, 3), limb(100, 176, m(44, 47), 120, m(-60, -42), 15, 2.2), dot(100, 176, 7.5)];
};
function make(i) {
  if (i === 11) return eleven(0);
  if (i === 28) return flip(eleven(0));                                      // 열한 번째를 뒤집은 것: ‘아니다’
  if (i === 27) return [limb(20, 34, 4, 160, -58, 17, 1.2), limb(20, 168, -4, 160, 58, 17, 1.2), dot(171, 101, 9.5), arc(166, 101, 30, -58, 58, 8)];   // 도착: 두 줄기가 한 점으로 모인다
  if (i === 29) return [arc(100, 100, 70, 70, 262, 21), arc(100, 100, 70, 242, 454, 21), dot(100, 100, 8)];            // 닫힌 고리: 끝과 끝이 맞물린다
  if (i === 5) {                                                             // 돈 단위 ◈ 가 된 문양
    const star = (r, q, back) => { const P = []; for (let k = 0; k < 4; k++) for (let j = 0; j < 14; j++) { const t = j / 14, u = 1 - t, a0 = k * Math.PI / 2, a1 = a0 + Math.PI / 2, am = a0 + Math.PI / 4, cx = Math.cos(am) * r * q, cy = Math.sin(am) * r * q; P.push([100 + u * u * Math.cos(a0) * r + 2 * u * t * cx + t * t * Math.cos(a1) * r, 100 + u * u * Math.sin(a0) * r + 2 * u * t * cy + t * t * Math.sin(a1) * r]); } return back ? P.reverse() : P; };
    return [star(96, .5), star(62, .5, 1), star(34, .34)];
  }
  const r = rng(i * 7919 + 13), P = [], n = [1, 2, 2, 3, 3, 4, 5][Math.floor(r() * 7)], base = 60 + r() * 60, span = 26 + r() * 20, bx = 78 + r() * 44, by = 150 + r() * 22;
  for (let k = 0; k < n; k++) P.push(limb(bx, by, base + (k - (n - 1) / 2) * -span + (r() - .5) * 14, 70 + r() * 66, (r() - .5) * 150, 13 + r() * 5, 1 + r()));
  P.push(dot(bx, by, 9 + r() * 3));
  const kind = Math.floor(r() * 4);
  if (kind === 0) P.push(arc(bx, by - 20, 92 + r() * 14, 20 + r() * 30, 110 + r() * 50, 8));
  if (kind === 1) P.push(limb(34 + r() * 20, 176, 4 + r() * 10, 96 + r() * 30, (r() - .5) * 50, 12));
  if (kind === 2) P.push(arc(60 + r() * 80, 58 + r() * 20, 26 + r() * 10, 0 + r() * 90, 230 + r() * 100, 10), dot(150 - r() * 100, 40 + r() * 24, 6));
  if (kind === 3) P.push(limb(160 - r() * 30, 70 + r() * 30, 200 + r() * 60, 54 + r() * 30, (r() - .5) * 120, 11));
  return turn(P, (r() - .5) * 46);
}
// 칸 한가운데로 옮기고 크기를 맞춘다
function norm(P, size = 184) {
  const xs = P.flat().map(p => p[0]), ys = P.flat().map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.min(1.25, size / Math.max(x1 - x0, y1 - y0));
  return P.map(s => s.map(([x, y]) => [100 + (x - (x0 + x1) / 2) * k, 100 + (y - (y0 + y1) / 2) * k]));
}
// 겹친 자리에 구멍이 나지 않게 도는 방향을 맞춘다(다섯 번째만 일부러 구멍을 낸다)
const area = s => s.reduce((a, p, i) => { const q = s[(i + 1) % s.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
const wind = P => P.map(s => area(s) < 0 ? [...s].reverse() : s);
const d = P => P.map(s => 'M' + s.map(p => p.map(r1).join(' ')).join('L') + 'Z').join('');
export const G = Array.from({ length: 43 }, (_, i) => norm(i === 4 ? make(5) : wind(make(i + 1))));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = path.join(here, '../../works/oyeok/glyphs.js');
  fs.writeFileSync(out, `/* tools/oyeok/glyphs.mjs 가 만든 파일. 하늘의 문양 43개 */\nTOON.glyphs=${JSON.stringify(G.map(d))};\nTOON.glyph11b=${JSON.stringify(d(norm(eleven(1).map((s, k) => area(eleven(0)[k]) < 0 ? [...s].reverse() : s))))};\n`);
  console.log(out, fs.statSync(out).size);
}
