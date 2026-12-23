#!/usr/bin/env python3
"""그림 생성기가 간판에 그려 넣은 엉터리 글자를 고친다. python3 retouch.py <받은 그림 폴더>
버스 전광판: 뜻 없는 글자를 지우고 '막차'라고 적는다 → n2_01__1r.webp
역 간판: 뜻 없는 글자를 지우고 '4번 출구'라고 적는다 → n3_02__1r.webp"""
import os, sys, tempfile
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from fontTools.ttLib import TTFont
SRC = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__))
f = TTFont(os.path.join(HERE, '..', 'assets', 'fonts', 'Sans-600.woff2')); f.flavor = None
ttf = os.path.join(tempfile.mkdtemp(), 'a.ttf'); f.save(ttf)

im = Image.open(os.path.join(SRC, 'n2_01__1.webp')).convert('RGB')
ImageDraw.Draw(im).polygon([(836, 381), (959, 390), (959, 417), (836, 408)], fill=(17, 13, 19))
S = 4; t = Image.new('L', (130 * S, 40 * S), 0)
ImageDraw.Draw(t).text((65 * S, 20 * S), '막  차', font=ImageFont.truetype(ttf, 23 * S), fill=255, anchor='mm')
t = t.rotate(-4.5, Image.BICUBIC, expand=False).resize((130, 40), Image.LANCZOS)
at = (833, 379); glow = t.filter(ImageFilter.GaussianBlur(3))
im.paste((190, 92, 30), (at[0], at[1]), glow.point(lambda v: int(v * .55))); im.paste((250, 186, 110), (at[0], at[1]), t)
im.save(os.path.join(SRC, 'n2_01__1r.webp'), 'WEBP', quality=95); print('n2_01__1r')

im = Image.open(os.path.join(SRC, 'n3_02__1.webp')).convert('RGB'); px = im.load(); a, b = 556, 680
for y in range(76, 119):                                                 # 글자 자리를 양옆의 빛깔로 잇는다
    l, r = px[a - 1, y], px[b + 1, y]
    for x in range(a, b + 1): k = (x - a) / (b - a); m = 1 + .05 * (1 - abs(2 * k - 1)); px[x, y] = tuple(min(255, int((l[c] * (1 - k) + r[c] * k) * m)) for c in range(3))
t = Image.new('L', (200 * S, 44 * S), 0); ImageDraw.Draw(t).text((100 * S, 21 * S), '4번 출구', font=ImageFont.truetype(ttf, 31 * S), fill=235, anchor='mm')
im.paste((62, 62, 40), (518, 75), t.resize((200, 44), Image.LANCZOS)); im.save(os.path.join(SRC, 'n3_02__1r.webp'), 'WEBP', quality=95); print('n3_02__1r')
