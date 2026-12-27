#!/usr/bin/env python3
"""「루트 온실」 제목 로고를 만든다. 근호(√)를 온실 지붕으로 삼아, 작은 ‘루트’가 지수 자리에, ‘온실’이 근호 안에 들어간다.

쓰는 법: python3 tools/root/logo.py <원본 글꼴 폴더>   → works/root/logo.js
글꼴: Hahmlet(굵기 900), SIL OFL 1.1. 글자는 윤곽선으로 바꿔 담는다."""
import json, math, os, sys
from fontTools import subset
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HERE = os.path.dirname(os.path.abspath(__file__)); C = sys.argv[1]
t = TTFont(os.path.join(C, 'hahmlet__Hahmlet[wght].ttf'))
o = subset.Options(); o.layout_features = []; s = subset.Subsetter(o); s.populate(text='루트온실'); s.subset(t); t = instancer.instantiateVariableFont(t, {'wght': 900})
gs, cm, U = t.getGlyphSet(), t.getBestCmap(), t['head'].unitsPerEm
num = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
def text(s, x, y, size, ls=0):
    k, out = size / U, []
    for ch in s:
        g = cm[ord(ch)]; p = SVGPathPen(gs, num); gs[g].draw(TransformPen(p, (k, 0, 0, -k, x, y))); out.append(p.getCommands()); x += gs[g].width * k + ls
    return ''.join(out), x
def poly(pts): return 'M' + 'L'.join(f'{num(x)} {num(y)}' for x, y in pts) + 'Z'
# 잎 한 장: 뿌리 쪽 (x, y) 에서 a 방향으로 길이 n
def leaf(x, y, n, a, w=.34):
    c, s = math.cos(a), math.sin(a); q = lambda u, v: f'{num(x + (u * c - v * s) * n)} {num(y + (u * s + v * c) * n)}'
    return f'M{q(0, 0)}C{q(.18, -w)} {q(.66, -w * 1.1)} {q(1, 0)}C{q(.7, w * .8)} {q(.24, w * .9)} {q(0, 0)}Z'

small, xs = text('루트', 14, 90, 78, -4)
big, xb = text('온실', 226, 222, 172, -8)
# 근호: 짧은 갈고리 → 굵은 내리막 → 가는 오르막 → 지붕
R = xb + 22
rad = poly([(26, 150), (72, 122), (132, 210), (192, 30), (R, 30), (R, 44), (203, 44), (139, 246), (127, 246), (60, 146), (33, 163)])
# 지붕 위 유리창 살: 처마에서 용마루로 모이는 선
x0, x1, top = 206, R - 10, -36
cxr = (x0 + x1) / 2
roof = poly([(x0, 30), (cxr - 66, top), (cxr + 66, top), (x1, 30), (x1 - 14, 30), (cxr + 60, top + 9), (cxr - 60, top + 9), (x0 + 14, 30)])
for d in (-.5, 0, .5):
    a, b = cxr + d * 92, cxr + d * (x1 - x0) * .56; roof += poly([(a - 2.8, top + 8), (a + 2.8, top + 8), (b + 2.8, 31), (b - 2.8, 31)])
sprout = leaf(R - 5, 40, 50, -.62) + leaf(R - 5, 36, 42, .5)
box = [6, top - 10, round(R + 46), 246 - top + 18]
full = {'box': box, 'ink': small + big + roof, 'red': rad + sprout}
a1, e1 = text('루트', 0, 100, 104, -5); b1, e2 = text('온실', e1 + 30, 100, 104, -5)
line = {'box': [0, -8, round(e2 + 22), 132], 'ink': a1 + b1, 'red': leaf(e2 - 8, 22, 27, -.75)}
out = os.path.join(HERE, '../../works/root/logo.js')
open(out, 'w', encoding='utf8').write('/* tools/root/logo.py 가 만든 제목 로고. 글자색은 currentColor, 근호와 잎은 pen 색을 따른다 */\nTOON.logo = TOON.logo || {};\nTOON.logo.root = ' + json.dumps({'pen': ['#1f8a4c', '#ffd76a'], 'full': full, 'line': line}, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(os.path.getsize(out), box)
