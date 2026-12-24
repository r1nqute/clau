#!/usr/bin/env python3
"""작품 제목 로고를 만든다. ‘세계는 번역되었다’에서 ‘번’을 빨간 펜으로 긋고 ‘오’를 적어 넣은 모양이다.

쓰는 법: python3 tools/oyeok/logo.py <원본 글꼴 폴더>   → works/oyeok/logo.js
글꼴: Noto Serif KR(굵기 900), 나눔손글씨 펜. 둘 다 SIL OFL 1.1. 글자는 윤곽선으로 바꿔 담는다."""
import json, math, os, sys
from fontTools import subset
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HERE = os.path.dirname(os.path.abspath(__file__)); C = sys.argv[1]
def load(f, w=None):
    t = TTFont(os.path.join(C, f))
    if w:
        o = subset.Options(); o.layout_features = []; s = subset.Subsetter(o); s.populate(text='세계는번역되었다오'); s.subset(t); t = instancer.instantiateVariableFont(t, {'wght': w})
    return t
def text(t, s, x, y, size, ls=0, rot=0):
    gs, cm, k, out, pos = t.getGlyphSet(), t.getBestCmap(), size / t['head'].unitsPerEm, [], []
    c, n = math.cos(rot), math.sin(rot)
    for ch in s:
        g = cm[ord(ch)]; p = SVGPathPen(gs, lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); gs[g].draw(TransformPen(p, (k * c, k * n, k * n, -k * c, x, y))); out.append(p.getCommands()); a = gs[g].width * k; pos.append((x, a)); x += a + ls
    return ''.join(out), pos, x
# 굵기가 살아 있는 펜 자국 하나
def stroke(pts, w):
    n = 40; L, R = [], []
    def at(t):
        q = [p[:] for p in pts]
        while len(q) > 1: q = [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] for a, b in zip(q, q[1:])]
        return q[0]
    for i in range(n + 1):
        t = i / n; x, y = at(t); x1, y1 = at(min(1, t + .01)); x0, y0 = at(max(0, t - .01)); a = math.atan2(y1 - y0, x1 - x0); h = w * (.34 + .66 * math.sin(math.pi * min(1, .12 + t * .82))) / 2
        L.append((x - math.sin(a) * h, y + math.cos(a) * h)); R.append((x + math.sin(a) * h, y - math.cos(a) * h))
    return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in L + R[::-1]) + 'Z'

serif, pen = load('NotoSerifKR[wght].ttf', 900), load('nanumpenscript__NanumPenScript-Regular.ttf')
a, pa, xa = text(serif, '세계는', 146, 96, 104, -5)
b, pb, xb = text(serif, '번역되었다', 0, 214, 104, -5)
o, po, xo = text(pen, '오', 16, 104, 178, 0, -.05)
red = [stroke([[pb[0][0] - 8, 188], [40, 166], [58, 186], [pb[0][0] + pb[0][1] + 6, 160]], 13), stroke([[70, 128], [64, 112], [60, 122], [50, 134]], 8)]
box = [-14, -14, round(xb + 18), 246]
logo = {'box': box, 'ink': a + b, 'red': ''.join(red[:1]) , 'pen': o}
# 한 줄짜리(목록, 머리띠에 쓴다)
a1, p1, x1 = text(serif, '세계는', 0, 100, 104, -5); b1, q1, x2 = text(serif, '오역되었다', x1 + 34, 100, 104, -5)
first, _, _ = text(serif, '오', x1 + 34, 100, 104, -5)
line = {'box': [0, 0, round(x2 + 4), 124], 'ink': a1 + text(serif, '역되었다', q1[1][0], 100, 104, -5)[0], 'red': first}
out = os.path.join(HERE, '../../works/oyeok/logo.js')
open(out, 'w', encoding='utf8').write('/* tools/oyeok/logo.py 가 만든 제목 로고. 글자색은 currentColor 를 따른다 */\nTOON.logo = TOON.logo || {};\nTOON.logo.oyeok = ' + json.dumps({'full': logo, 'line': line}, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(os.path.getsize(out), box)
