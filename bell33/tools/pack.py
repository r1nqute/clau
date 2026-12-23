#!/usr/bin/env python3
"""고른 그림을 게임에 넣을 크기로 줄인다.
쓰는 법: python3 pack.py <받은 그림 폴더> [이 그림만 다시 만들 열쇠 …]
  picks.tsv 를 읽어 ../img/<열쇠>.webp 와 카드·목록용 작은 얼굴 ../img/s/<이름>.webp 를 만들고
  얼굴 위치를 ../js/art.js 에 적는다. Pillow 가 있어야 한다."""
import os, sys, json
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = sys.argv[1]; ONLY = set(sys.argv[2:]); OUT = os.path.join(HERE, '..', 'img'); os.makedirs(os.path.join(OUT, 's'), exist_ok=True)
SW, SH, SF = 300, 384, 0.5          # 작은 얼굴: 너비, 높이, 얼굴이 차지할 높이
art = {}; size = 0
for line in open(os.path.join(HERE, 'picks.tsv'), encoding='utf8'):
    a = line.rstrip('\n').split('\t')
    if len(a) < 3 or a[0].startswith('#'): continue
    key, take, cut = a[0], a[1], float(a[2]) / 100; f = [float(x) for x in a[3:6]]
    im = Image.open(os.path.join(SRC, take + '.webp')).convert('RGB'); W, H = im.size
    if cut: im = im.crop((0, 0, W, round(H * (1 - cut)))); f = f[:1] + [v / (1 - cut) for v in f[1:]]; H = im.height
    w = 720 if H > W else 1000
    h = round(H * w / W); p = os.path.join(OUT, key + '.webp'); new = not ONLY or key in ONLY
    if new: im.resize((w, h), Image.LANCZOS).save(p, 'WEBP', quality=77, method=6)
    size += os.path.getsize(p); art[key] = [w, h] + [round(x, 3) for x in f]
    if key.startswith('p_'):
        ch = min(H, f[2] * H / SF); cw = ch * SW / SH
        if cw > W: cw = W; ch = cw * SH / SW
        x = min(max(0, f[0] * W - cw / 2), W - cw); y = min(max(0, f[1] * H - ch * 0.44), H - ch)
        p = os.path.join(OUT, 's', key[2:] + '.webp')
        if new: im.crop((round(x), round(y), round(x + cw), round(y + ch))).resize((SW, SH), Image.LANCZOS).save(p, 'WEBP', quality=80, method=6)
        size += os.path.getsize(p)
        art['s/' + key[2:]] = [SW, SH, round((f[0] * W - x) / cw, 3), round((f[1] * H - y) / ch, 3), round(f[2] * H / ch, 3)]
# 한 그림에 셋이 나오는 자리: 같은 그림에서 다른 얼굴을 잡는다
if 'p_fates' in art: w, h = art['p_fates'][:2]; art['p_fates_d'] = [w, h, .335, .245, .15, 'p_fates']; art['p_fates_t'] = [w, h, .7, .205, .16, 'p_fates']
with open(os.path.join(HERE, '..', 'js', 'art.js'), 'w', encoding='utf8') as o:
    o.write("'use strict';\n// 그림마다 [너비, 높이, 두 눈 사이 x, y, 얼굴 높이]. tools/pack.py 가 적는다.\nwindow.B.ART = {\n" + ',\n'.join(f"  {json.dumps(k)}: {json.dumps(v)}" for k, v in art.items()) + '\n};\n')
print(len(art), '장', round(size / 1e6, 1), 'MB')
