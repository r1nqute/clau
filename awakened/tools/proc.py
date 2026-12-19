# 받은 그림을 게임 크기로 줄이고, 검토용 한 장짜리 모음(contact sheet)을 만든다
# 사용: python3 -I proc.py [열쇠 ...]  (없으면 out_h의 새 그림 전부)
import sys, os, json
from PIL import Image, ImageDraw
G = os.path.dirname(os.path.abspath(__file__))
OUT, REV = os.path.join(G, 'out_h'), os.path.join(G, 'rev')
kinds = {}
for ln in open(os.path.join(G, 'jobs.tsv'), encoding='utf8'):
    if ln.strip() and not ln.startswith('#'):
        p = ln.split('\t'); kinds[p[0]] = p[1]
keys = sys.argv[1:] or sorted(k[:-5] for k in os.listdir(OUT) if k.endswith('.webp') and os.path.getsize(os.path.join(OUT, k)) > 0 and not os.path.exists(os.path.join(REV, k)))
thumbs = []
for k in keys:
    src = os.path.join(OUT, k + '.webp')
    if not os.path.exists(src) or os.path.getsize(src) == 0: continue
    im = Image.open(src).convert('RGB')
    if kinds.get(k) == 'p': im2 = im.resize((600, round(600 * im.height / im.width)), Image.LANCZOS); q = 74
    else: im2 = im.resize((880, round(880 * im.height / im.width)), Image.LANCZOS); q = 72
    im2.save(os.path.join(REV, k + '.webp'), 'WEBP', quality=q, method=6)
    t = im.copy(); t.thumbnail((300, 300)); thumbs.append((k, t))
if thumbs:
    cols = 4; W = 300; H = 320
    rows = (len(thumbs) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * W, rows * H), (30, 30, 34))
    d = ImageDraw.Draw(sheet)
    for i, (k, t) in enumerate(thumbs):
        x, y = (i % cols) * W, (i // cols) * H
        sheet.paste(t, (x + (W - t.width) // 2, y))
        d.text((x + 6, y + 302), k, fill=(255, 255, 255))
    n = len([f for f in os.listdir(REV) if f.startswith('_sheet')])
    path = os.path.join(REV, f'_sheet{n}.png'); sheet.save(path)
    print(path, len(thumbs), [k for k, _ in thumbs])
else: print('nothing new')
