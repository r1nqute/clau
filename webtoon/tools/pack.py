#!/usr/bin/env python3
"""고른 그림을 손질해서 사이트에 싣는 크기로 만든다.

쓰는 법: python3 pack.py <고른표.tsv> <받은그림폴더들(쉼표)> <내보낼폴더> <img.js 경로> [--draft]
  --draft 는 확대 프로그램 없이 빨리 만드는 시험판이다.

고른표 한 줄: 열쇠 <탭> 몇 번째 장 <탭> 손질 <탭> 그림 설명
  다른 열쇠로 다시 부탁한 그림을 쓸 때는 둘째 칸에 a09r:2 처럼 적는다. =../img/a09 처럼 적으면 내보낼폴더에서 본 그 완성본을 잘라 쓴다.
  손질은 빈칸으로 띄어 적는다.
    paste=열쇠:장@x0,y0,x1,y1@네 꼭짓점 여덟 수@k,R,G,B[@가려야 할 다각형]
                         다른 그림의 네모를 이 그림의 네 꼭짓점(왼위, 오위, 오아래, 왼아래)에 끼운다. k 는 진하기, 나머지는 섞을 색. 가려야 할 곳이 여럿이면 ; 로 잇는다
    ink=다각형[@차이]     다각형 안에서 바탕색과 다른 획만 지운다. 간판이나 상표의 가짜 글자에 쓴다 (; 로 여러 곳)
    veil=다각형@k,R,G,B  다각형 안을 그 색으로 부드럽게 가라앉힌다. 어두운 곳에 잘못 그려진 것에 쓴다 (; 로 여러 곳)
    crop=왼,위,오,아래   0~1 비율로 잘라 낸다
    fix=왼,위,오,아래    네모 안의 가짜 글자를 둘레 색으로 메운다 (; 로 여러 곳)
    flat=왼,위,오,아래   네모를 통째로 둘레 색으로 메운다 (; 로 여러 곳)
    flip                 좌우를 뒤집는다
    bri= con= sat=       밝기, 대비, 채도(1이 그대로)
    w=640                내보낼 가로 크기(적지 않으면 1200)
    sky                  고른표 옆 sky.py 로 하늘에 문양을 넣는다. 자리는 sky.json 의 같은 열쇠에 적는다
받은 그림은 <폴더>/<열쇠>__<장>.webp 이다. 이미 만든 것은 손질이 바뀌었을 때만 다시 만든다."""
import hashlib, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
DRAFT = '--draft' in sys.argv
PICKS, SRC, OUT, JS = args[0], args[1].split(','), args[2], args[3]
UP = os.environ.get('CUGAN')                     # realcugan_ncnn_py 가 풀려 있는 폴더
if UP: sys.path.insert(0, UP)
import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageOps
sys.path.insert(0, os.path.dirname(os.path.abspath(PICKS)))
try: import sky; skies = sky.table()             # 작품마다 다른 특수 손질(없으면 건너뛴다)
except ImportError: sky, skies = None, {}
os.makedirs(OUT, exist_ok=True)
WIDE = 760 if DRAFT else 1200                    # 화면 너비를 꽉 채우는 그림의 가로 크기
up = None


def find(k, t):
    if t.startswith('='):
        p = os.path.join(OUT, t[1:] + '.webp'); return p if os.path.exists(p) else None
    if ':' in t: k, t = t.split(':')
    for d in SRC:
        p = os.path.join(d, f'{k}__{t}.webp')
        if os.path.exists(p): return p


def boxes(v, w, h):
    for b in v.split(';'):
        x0, y0, x1, y1 = [float(n) for n in b.split(',')]
        yield round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h)


def heal(im, how, v):
    a = cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR); h, w = a.shape[:2]
    for x0, y0, x1, y1 in boxes(v, w, h):
        m = np.zeros((h, w), np.uint8)
        if how == 'flat': m[y0:y1, x0:x1] = 255
        else:
            c = a[y0:y1, x0:x1]; k = max(9, (min(c.shape[:2]) // 2) | 1)
            base = cv2.medianBlur(c, min(k, 99)); d = np.abs(c.astype(int) - base.astype(int)).max(2)
            m[y0:y1, x0:x1] = (d > 14).astype(np.uint8) * 255
            m = cv2.dilate(m, np.ones((5, 5), np.uint8)); keep = np.zeros_like(m); keep[y0:y1, x0:x1] = 1; m *= keep
        a = cv2.inpaint(a, m, 5, cv2.INPAINT_TELEA)
    return Image.fromarray(cv2.cvtColor(a, cv2.COLOR_BGR2RGB))


def paste(im, v):
    """다른 그림을 네 꼭짓점에 맞춰 끼운다(액자 속 사진처럼)"""
    a = np.array(im).astype(np.float32); h, w = a.shape[:2]; p = v.split('@'); nums = lambda t: [float(n) for n in t.split(',')]
    s = Image.open(find('', p[0])).convert('RGB'); s = np.array(s.crop(next(boxes(p[1], *s.size)))).astype(np.float32); sh, sw = s.shape[:2]
    Q = np.float32(nums(p[2])).reshape(4, 2) * np.float32([w, h]); q = 3; M = cv2.getPerspectiveTransform(np.float32([[0, 0], [sw, 0], [sw, sh], [0, sh]]), Q * q)
    k, *c = nums(p[3]); b = cv2.warpPerspective(cv2.GaussianBlur(s, (0, 0), max(.1, sw / np.ptp(Q[:, 0]) / 3)), M, (w * q, h * q)); m = np.zeros((h * q, w * q), np.uint8)
    cv2.fillConvexPoly(m, np.int32(np.round(Q * q)), 255, cv2.LINE_AA)
    for t in p[4].split(';') if len(p) > 4 else []: cv2.fillPoly(m, [np.int32(np.float32(nums(t)).reshape(-1, 2) * [w * q, h * q])], 0, cv2.LINE_AA)
    b = cv2.resize(b, (w, h), interpolation=cv2.INTER_AREA) * k + np.float32(c) * (1 - k); m = (cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255)[..., None]
    return Image.fromarray(np.clip(a * (1 - m) + b * m, 0, 255).astype(np.uint8))


def area(t, w, h, soft=0):
    m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.int32(np.round(np.float32([float(n) for n in t.split(',')]).reshape(-1, 2) * [w, h]))], 255, cv2.LINE_AA)
    return cv2.GaussianBlur(m, (0, 0), soft) if soft else m


def ink(im, v):
    """다각형 안에서 바탕색과 다른 획만 지운다(간판·상표의 가짜 글자)"""
    a = np.array(im); h, w = a.shape[:2]
    for one in v.split(';'):
        t, _, d = one.partition('@'); m = area(t, w, h) > 127; px = a[m].astype(np.float32); c = px[(px // 24 == max(set(map(tuple, px // 24)), key=list(map(tuple, px // 24)).count)).all(1)].mean(0)
        bad = m & (np.abs(a.astype(np.float32) - c).max(2) > float(d or 34)); bad = cv2.dilate(bad.astype(np.uint8), np.ones((5, 5), np.uint8)) & m.astype(np.uint8)
        a = cv2.inpaint(a, bad * 255, 4, cv2.INPAINT_TELEA); s = cv2.GaussianBlur(a, (0, 0), 3); a = np.where((bad > 0)[..., None], s, a)
    return Image.fromarray(a)


def veil(im, v):
    """다각형 안을 부드럽게 한 색으로 가라앉힌다(어둠 속에 잘못 그려진 것)"""
    a = np.array(im).astype(np.float32); h, w = a.shape[:2]
    for one in v.split(';'):
        t, c = one.split('@'); k, *c = [float(n) for n in c.split(',')]; m = area(t, w, h, w * .008)[..., None] / 255 * k; a = a * (1 - m) + np.float32(c) * m
    return Image.fromarray(a.astype(np.uint8))


def make(path, opt, key):
    global up
    im = Image.open(path).convert('RGB')
    for how, f in (('paste', paste), ('ink', ink), ('veil', veil)):
        if opt.get(how): im = f(im, opt[how])
    for how in ('fix', 'flat'):
        if opt.get(how): im = heal(im, how, opt[how])
    if opt.get('crop'): im = im.crop(next(boxes(opt['crop'], *im.size)))
    if 'flip' in opt: im = ImageOps.mirror(im)
    w = min(int(opt.get('w') or WIDE), WIDE if DRAFT else 9999, im.width * 2)
    if not DRAFT and im.width < w * .98:
        if up is None:
            from realcugan_ncnn_py import Realcugan
            up = Realcugan(gpuid=-1, scale=2, noise=0, num_threads=4)
        im = up.process_pil(im)
    if 'sky' in opt: im = sky.paint(im, skies[key])
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    for k, f in (('bri', ImageEnhance.Brightness), ('con', ImageEnhance.Contrast), ('sat', ImageEnhance.Color)):
        if opt.get(k): im = f(im).enhance(float(opt[k]))
    return im


memo_path = os.path.join(OUT, '.made.json')
try: memo = json.load(open(memo_path))
except Exception: memo = {}
meta, alt, miss, total = {}, {}, [], 0
for ln in open(PICKS, encoding='utf8').read().split('\n'):
    if not ln.strip() or ln.startswith('#'): continue
    p = (ln + '\t\t\t').split('\t'); k, t, how, desc = p[0], p[1].strip(), p[2].strip(), p[3].strip()
    src = find(k, t)
    if not src: miss.append(t if ':' in t else f'{k}__{t}'); continue
    opt = {a.split('=')[0]: (a.split('=') + [''])[1] for a in how.split()}
    out = os.path.join(OUT, k + '.webp'); sig = hashlib.md5(f'{src}{os.path.getsize(src)}{how}{WIDE}{skies.get(k) if "sky" in opt else ""}'.encode()).hexdigest()
    if memo.get(k) != sig or not os.path.exists(out):
        im = make(src, opt, k); im.save(out, 'WEBP', quality=78 if DRAFT else 84, method=4 if DRAFT else 6); memo[k] = sig; json.dump(memo, open(memo_path, 'w'))
        if not DRAFT: print(k, im.size, os.path.getsize(out) // 1024, 'KB', flush=True)
    with Image.open(out) as im: meta[k] = list(im.size)
    if desc: alt[k] = desc
    total += os.path.getsize(out)
with open(JS, 'w', encoding='utf8') as f:
    f.write('/* tools/pack.py 가 만든 그림 목록: 크기와 설명 */\nTOON.imgs = ' + json.dumps({'meta': meta, 'alt': alt}, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(meta), '장', round(total / 1048576, 1), 'MB', '| 빠진 것:', ' '.join(miss) or '없음')
