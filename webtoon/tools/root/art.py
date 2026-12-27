#!/usr/bin/env python3
"""그림 AI 가 지키지 못하는 것(시곗바늘의 시각, 나무 키의 비율)을 받은 그림 위에 고쳐 그린다.

쓰는 법: python3 tools/root/art.py <받은그림폴더들(쉼표)> <내보낼폴더> <글꼴폴더> [이름…]
  g15x  은빛 나무에 박힌 시계: 숫자판을 새로 그려 열두 시에 멈추고, 한가운데에 열쇠 구멍을 낸다
  a13x  뽑힌 나무에 달려 나온 뿌리 뭉치를 걷어 낸다(대사가 ‘뿌리가 없어?’다)
  a02x  민아의 안경테를 8화와 같은 굵기로 덧그린다
  c10x c14x c16x d08x  홀이의 머리끈은 노란색, 짝이의 머리는 하늘색으로 맞춘다. c10x 는 잘못 꽂힌 핀도 지운다
  f12x  보랏빛이 돈 유리의 머리를 은빛으로
  f14x  나무 밑의 사람 그림자를 마이로 바꾼다
  a01x … h18x(PINS)  컷마다 다르게 나온 지수의 머리핀을 가운데가 뚫린 노란 세모 핀으로 맞춘다. a11x a30x 는 보이지 않아야 할 핀을 지운다
  k01x k02x k03x p-jisux  사이트에 쓰는 그림: 핀을 본편과 맞추고, 표지는 노랗게 물든 안쪽 머리와 유리 덮개의 파란 얼룩을 고친다
  b01x b14x d06y d13x f06y  깃 없이 나온 지수의 셔츠에 깃을 그린다
  b04z e01x h01y f08x  유리의 뒷모습: 초록 머리끈을 묶고, 짧은 소매를 걷은 긴 소매로 잇는다. b04z 는 그늘에 묻힌 은발을 밝히고 계단에 잘못 들어간 사람을 지운다
  a10x  작은 뒷모습의 지수에게 다른 컷과 같은 체육복 긴바지를 입힌다
  b05x  화분에 걸린 이름표의 가짜 글씨를 걷어 내고 놋쇠 이름표를 새로 그린다
  c05x d15x d16x g16x  비옷의 상표, 이름표의 가짜 글씨, 유리 머리에 꽂힌 핀을 지운다
  g12x  공책의 가짜 글씨를 지운다
  b17x  네 뿌리의 빛깔을 셈과 맞춘다: 금빛 하나, 파란빛 하나, 보라색 둘
  h01x  배경에 잘못 들어간 작은 사람을 지운다
  h12x  이름표 옆에 하나 더 걸린 원판을 걷어 낸다
  h10x  검은 나무의 옹이가 눈처럼 그려진 것을 나무껍질로 덮는다
  g04x g05x g07x  씨앗 마이: 컷마다 다르게 나온 몸을 손바닥 컷(g03)의 생김새와 색으로 맞춘다. g05x 는 부호를 잃어 금빛이 된 모습
  a23x  반만 살아난 나무: 마른 나무의 왼쪽 가지에 잎을 달고, 오른쪽에는 시든 잎만 몇 장 남긴다
  a32x  온실 시계: 네 시를 가리키던 바늘을 지우고 열두 시에 포갠다
  h15x  새벽 시계: 바늘을 지우고 열두 시 1분으로 다시 그린다
  c06x  연못의 나무들: 나무 하나를 오려 키가 자리의 제곱이 되도록 늘어세운다
  f07x  유리 덮개 안의 유리 덮개: 덮개 그림을 줄여 자기 안에 넣는다
  s1x … s8x  정리 노트 바탕: 식물 표본 카드를 종이 왼쪽에 모으고, 글이 놓일 오른쪽을 비운다"""
import os, sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SRC, OUT, FONTS = sys.argv[1].split(','), sys.argv[2], sys.argv[3]
ONLY = sys.argv[4:]
os.makedirs(OUT, exist_ok=True)


def take(name):
    for d in SRC:
        p = os.path.join(d, name + '.webp')
        if os.path.exists(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
    sys.exit('없는 그림: ' + name)


def save(a, name): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(OUT, name + '__1.webp'), 'WEBP', lossless=True); print(name, a.shape)


def put(a, layer, M):
    """단위 원(반지름 500, 가운데 600,600)에 그린 RGBA 를 그림의 기운 숫자판 위에 얹는다"""
    h, w = a.shape[:2]; q = 3; L = np.asarray(layer).astype(np.float32); L[..., :3] *= L[..., 3:] / 255
    M2 = np.float32(M) * q; b = cv2.warpAffine(L, M2, (w * q, h * q), flags=cv2.INTER_AREA); b = cv2.resize(b, (w, h), interpolation=cv2.INTER_AREA)
    return a * (1 - b[..., 3:] / 255) + b[..., :3]


def frame(c, u, v):
    """숫자판의 가운데 c, 세 시 쪽 벡터 u, 열두 시 쪽 벡터 v → 도화지 좌표에서 그림 좌표로 가는 행렬"""
    ux, uy, vx, vy = u[0] / 500, u[1] / 500, -v[0] / 500, -v[1] / 500
    return [[ux, vx, c[0] - 600 * (ux + vx)], [uy, vy, c[1] - 600 * (uy + vy)]]


def polar(deg, r): t = np.deg2rad(deg); return 600 + r * np.sin(t), 600 - r * np.cos(t)


def hand(d, deg, length, wide, color, spade=0, back=70):
    """바늘 하나. spade 는 끝 쪽의 마름모 장식"""
    t = np.deg2rad(deg); ux, uy, nx, ny = np.sin(t), -np.cos(t), np.cos(t), np.sin(t)
    P = lambda r, s: (600 + ux * r + nx * s, 600 + uy * r + ny * s)
    d.polygon([P(-back, wide * .9), P(length * .7, wide * .55), P(length, 0), P(length * .7, -wide * .55), P(-back, -wide * .9)], fill=color)
    if spade: k = length * .66; d.polygon([P(k - spade * 1.2, 0), P(k, spade * .62), P(k + spade * 1.9, 0), P(k, -spade * .62)], fill=color); d.ellipse([*np.subtract(P(k - spade * 1.35, 0), spade * .3), *np.add(P(k - spade * 1.35, 0), spade * .3)], fill=color)


def silver():
    a = take('g15__1'); S = 1200; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    R = 536; d.ellipse([600 - R, 600 - R, 600 + R, 600 + R], fill=(168, 180, 200, 255))
    sh = Image.new('L', (S, S), 0); ImageDraw.Draw(sh).ellipse([600 - R, 600 - R, 600 + R, 600 + R], fill=255); ImageDraw.Draw(sh).ellipse([600 - R - 46, 600 - R + 92, 600 + R - 74, 600 + R + 130], fill=0)
    im.paste((86, 96, 122, 255), (0, 0), sh); d = ImageDraw.Draw(im); ink = (22, 24, 34, 255)
    d.ellipse([600 - 506, 600 - 506, 1106, 1106], outline=ink, width=4); d.ellipse([600 - 474, 600 - 474, 1074, 1074], outline=ink, width=3)
    for i in range(60):
        x, y = polar(i * 6, 474); z, t = polar(i * 6, 506); d.line([x, y, z, t], fill=ink, width=5 if i % 5 else 12)
    f = ImageFont.truetype(os.path.join(FONTS, 'stixtwotext__STIXTwoText[wght].ttf'), 128)
    try: f.set_variation_by_axes([700])
    except Exception: pass
    for i in range(1, 13): d.text(polar(i * 30, 392), str(i), font=f, fill=ink, anchor='mm')
    hand(d, 0, 455, 13, (30, 26, 34, 255)); hand(d, 0, 300, 21, (30, 26, 34, 255), spade=52)
    d.line([polar(0, 120), polar(0, 420)], fill=(120, 124, 146, 255), width=3)
    for r, c in ((118, (54, 36, 20, 255)), (108, (176, 126, 58, 255)), (92, (222, 178, 98, 255)), (80, (150, 100, 42, 255))): d.ellipse([600 - r, 600 - r, 600 + r, 600 + r], fill=c)
    d.pieslice([600 - 92, 600 - 92, 692, 692], 200, 290, fill=(246, 220, 156, 255)); d.ellipse([522, 522, 678, 678], fill=(168, 116, 52, 255))
    d.ellipse([572, 540, 628, 596], fill=(14, 10, 14, 255)); d.polygon([(588, 584), (612, 584), (630, 656), (570, 656)], fill=(14, 10, 14, 255))
    a = put(a, im, frame((425, 529), (250.5, 14), (4.5, -249)))
    # 유리에 비친 빛
    g = np.zeros(a.shape[:2], np.uint8); cv2.fillPoly(g, [np.int32([[560, 352], [606, 382], [644, 440], [650, 470], [606, 452], [560, 404], [540, 366]])], 255, cv2.LINE_AA); g = cv2.GaussianBlur(g, (0, 0), 2.2)[..., None] / 255 * .55
    save(a * (1 - g) + 255 * g, 'g15x')


def glasses():
    a = take('a02__1'); h, w = a.shape[:2]; q = 4; m = np.zeros((h * q, w * q), np.uint8); P = lambda x, y: (round(x * q), round(y * q))
    for c, rx, ry, t in (((267.5, 332), 37.4, 37.2, 12), ((361, 355), 35, 37.4, 14)): cv2.ellipse(m, P(*c), P(rx, ry), t, 0, 360, 255, round(2.6 * q), cv2.LINE_AA)
    cv2.polylines(m, [np.int32([P(303.5, 332), P(310, 328.5), P(319, 329.5), P(328, 337)])], False, 255, round(3 * q), cv2.LINE_AA); m = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)[..., None].astype(np.float32) / 255 * .9
    save(a * (1 - m) + np.float32([44, 30, 32]) * m, 'a02x')


def cover(a, box, dx, dy, soft=5, up=0):
    """box(왼, 위, 오, 아래) 안을 (dx, dy)만큼 떨어진 곳의 그림으로 부드럽게 덮는다. up 은 위쪽을 서서히 풀 높이"""
    h, w = a.shape[:2]; x0, y0, x1, y1 = box; m = np.zeros((h, w), np.float32); m[y0:y1, x0:x1] = 1
    if up: m[y0 - up:y0, x0:x1] = np.linspace(0, .5, up)[:, None]
    m = np.clip(cv2.GaussianBlur(m, (0, 0), soft, borderType=cv2.BORDER_REPLICATE) * 2, 0, 1)[..., None]
    return a * (1 - m) + cv2.warpAffine(a, np.float32([[1, 0, -dx], [0, 1, -dy]]), (w, h), borderMode=cv2.BORDER_REPLICATE) * m


def halo(): a = take('h01b__1'); a = cover(cover(a, (316, 1304, 354, 1384), -48, 0, 3, 60), (355, 1304, 396, 1384), 46, 0, 3, 60); save(cover(cover(a, (296, 1376, 354, 1408), -60, 0, 3), (354, 1376, 412, 1408), 60, 0, 3), 'h01x')


def knot(): save(cover(take('h10__3'), (62, 96, 136, 250), -14, 212, 5), 'h10x')


def mai(gold=0):
    """손바닥 컷에서 마이를 오려 낸 RGBA. gold 는 부호를 잃은 금빛 마이: 몸의 밝기를 금빛으로 옮기고 눈을 비운다"""
    a = take('g03__1'); u = a.astype(np.uint8); hsv = cv2.cvtColor(u, cv2.COLOR_RGB2HSV); H, S_, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    def big(m): k, l, s, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); return (l == 1 + np.argmax(s[1:, 4])).astype(np.uint8)
    body = big((H > 85) & (H < 118) & (S_ > 60) & (V > 70)); leaf = np.zeros_like(body); y0, y1, x0, x1 = 330, 450, 480, 760
    leaf[y0:y1, x0:x1] = ((H > 32) & (H < 85) & (S_ > 50) & (V > 50))[y0:y1, x0:x1]
    K = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); m = cv2.morphologyEx(body | leaf, cv2.MORPH_CLOSE, K(7))
    c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); full = np.zeros_like(m); cv2.drawContours(full, [q for q in c if cv2.contourArea(q) > 600], -1, 1, -1)
    # 테두리는 배경의 선이 섞이지 않게 새로 두른다
    lum = a.mean(2); smooth = lambda q, r: np.clip((cv2.GaussianBlur(q.astype(np.float32), (0, 0), r) - .5) * 2.2 + .5, 0, 1)
    top = cv2.morphologyEx(leaf, cv2.MORPH_CLOSE, K(9)) & full; core = np.maximum(smooth(cv2.erode(full, K(3)) & (1 - top), 2.2), smooth(cv2.dilate(top, K(3)), 1.3)); core[cv2.erode(full, K(9)) > 0] = 1
    al = np.maximum(smooth(cv2.dilate(full & (1 - top), K(7)), 2.2), smooth(cv2.dilate(top, K(9)), 1.3)); al[cv2.erode(full, K(3)) > 0] = 1; ink = np.float32([16, 14, 20]); rgb = a * core[..., None] + ink * (1 - core[..., None])
    if gold:
        g = np.stack([np.interp(lum, [0, 20, 92, 165, 255], [int(p[i:i + 2], 16) for p in ('1a0f04', '2a1908', 'b9822f', 'f3cd5c', 'fffdf0')]) for i in (0, 2, 4)], -1).astype(np.float32); gg = g * core[..., None] + np.float32([30, 17, 6]) * (1 - core[..., None]); rgb = np.where(((cv2.dilate(top, K(9)) > 0) & (cv2.dilate(body, K(5)) == 0))[..., None], rgb, gg)
        q = 4; big_ = cv2.resize(rgb, None, fx=q, fy=q, interpolation=cv2.INTER_CUBIC); im = Image.fromarray(np.clip(big_, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); P = lambda x, y: ((480 + x / 3) * q, (380 + y / 3) * q)
        d.rectangle([*P(380, 462), *P(512, 512)], fill=(243, 205, 92))
        for x in (268, 628): y = 410 if x < 400 else 421; d.ellipse([*P(x - 84, y - 101), *P(x + 84, y + 101)], fill=(243, 205, 92)); d.ellipse([*P(x - 62, y - 70), *P(x + 62, y + 70)], fill=(255, 253, 244), outline=(34, 20, 8), width=round(6.5 / 3 * q))
        d.ellipse([*P(431, 486), *P(465, 524)], fill=(120, 58, 30), outline=(34, 20, 8), width=round(5 / 3 * q)); rgb = np.asarray(im.resize((a.shape[1], a.shape[0]), Image.LANCZOS)).astype(np.float32)
    ys, xs = np.nonzero(al > .02); b = (ys.min() - 2, ys.max() + 3, xs.min() - 2, xs.max() + 3); return np.dstack([rgb, al * 255])[b[0]:b[1], b[2]:b[3]]


def stick(a, rgba, cx, bottom, sc):
    """오려 낸 그림을 가운데 cx, 바닥 bottom 자리에 sc 배로 얹는다"""
    L = rgba.astype(np.float32).copy(); L[..., :3] *= L[..., 3:] / 255; h, w = L.shape[:2]; L = cv2.resize(L, (round(w * sc), round(h * sc)), interpolation=cv2.INTER_AREA); h, w = L.shape[:2]; x, y = round(cx - w / 2), round(bottom - h)
    t = max(0, -y); r = a[y + t:y + h, x:x + w]; r[:] = r * (1 - L[t:, :, 3:] / 255) + L[t:, :, :3]; return a


def wipe(a, box, keep):
    """box 안에서 keep(HSV) 이 참인 점들을 둘레 색으로 메운다"""
    x0, y0, x1, y1 = box; u = np.clip(a, 0, 255).astype(np.uint8); hsv = cv2.cvtColor(u, cv2.COLOR_RGB2HSV); m = np.zeros(u.shape[:2], np.uint8); m[y0:y1, x0:x1] = keep(hsv)[y0:y1, x0:x1]
    return cv2.inpaint(u, cv2.dilate(m, np.ones((9, 9), np.uint8)), 5, cv2.INPAINT_TELEA).astype(np.float32)


def climb(): a = wipe(take('g04__2'), (326, 96, 512, 158), lambda q: (q[..., 0] > 30) & (q[..., 0] < 75) & (q[..., 1] > 90)); save(stick(a, mai(), 421, 334, .8), 'g04x')


def lost():
    a = wipe(take('g05b__1'), (430, 466, 600, 560), lambda q: q[..., 2] > 60); m = np.zeros(a.shape[:2], np.float32); cv2.ellipse(m, (482, 727), (176, 15), 0, 0, 360, 1, -1, cv2.LINE_AA); m = cv2.GaussianBlur(m, (0, 0), 1.6)[..., None] * .9
    save(stick(a * (1 - m) + np.float32([5, 9, 30]) * m, mai(1), 503, 737, .92), 'g05x')


def glad():
    a = take('g07__1'); u = a.astype(np.uint8); hsv = cv2.cvtColor(u, cv2.COLOR_RGB2HSV); H, S_, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]; m = ((H > 104) & (H < 128) & (S_ > 40) & (V > 104)).astype(np.uint8)
    k, l, s, _ = cv2.connectedComponentsWithStats(m); y, x = np.mgrid[:a.shape[0], :a.shape[1]]; near = ((x - 620) / 262.) ** 2 + ((y - 380) / 230.) ** 2 < 1; m = np.isin(l, [i for i in range(1, k) if s[i, 4] > 60 and near[l == i].mean() > .9]).astype(np.uint8); m = cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), .8)[..., None]
    q = hsv.astype(np.float32); q[..., 0] = np.clip(q[..., 0] - 9, 0, 179); q[..., 1] = np.clip(q[..., 1] * 1.12 + 4, 0, 255); q[..., 2] = q[..., 2] * .95; n = cv2.cvtColor(np.clip(q, 0, 255).astype(np.uint8), cv2.COLOR_HSV2RGB); save(a * (1 - m) + n * m, 'g07x')


def badge():
    """빛나는 이름표 말고 하나 더 걸린 갈색 원판을 걷어 낸다: 앞치마 주머니의 왼쪽 모서리를 뒤집어 덮는다"""
    a = take('h12__1'); x0, x1, y0, y1 = 440, 526, 654, 752; c = 846; p = a[y0:y1, c - x1:c - x0][:, ::-1].copy(); m = np.zeros((y1 - y0, x1 - x0), np.float32); cv2.ellipse(m, (485 - x0, 706 - y0), (39, 45), 0, 0, 360, 1, -1, cv2.LINE_AA); m = cv2.GaussianBlur(m, (0, 0), 2)[..., None]
    a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - m) + p * m; save(a, 'h12x')


def rootless():
    """뽑힌 나무에 뿌리가 달려 나온 그림: 뿌리 뭉치를 걷어 내고 옷의 세로 결을 이어 바른 뒤, 단추와 단춧구멍을 제자리에 놓는다"""
    a = take('a13__1'); q = .69848; X = lambda x: round(256 + q * x); b = a.copy(); y0, y1, x0, x1 = X(640), X(819), X(290), X(482)
    # 옷깃의 선 네 줄이 위아래에서 어긋나지 않게, 아래 결을 조금씩 밀며 올린다
    low, high, row = np.float32([476.3, 503.1, 551.6, 579.2]), np.float32([479.2, 503.1, 544.9, 571.2]), a[y1:y1 + 2].mean(0); at = np.arange(a.shape[1], dtype=np.float32)
    for y in range(y0, y1):
        t = np.clip((y1 - y) / (824 - 711), 0, 1); go = low + (high - low) * t; src = at + np.interp(at, go, low - go); b[y, x0:x1] = np.stack([np.interp(src, at, row[:, c]) for c in range(3)], -1)[x0:x1]
    for (sx0, sx1, sy0, sy1), tops in (((420, 466, 824, 866), (742, 663)), ((314, 350, 838, 864), (758, 678))):
        p = a[X(sy0):X(sy1), X(sx0):X(sx1)]; m = np.zeros(p.shape[:2], np.float32); m[3:-3, 3:-3] = 1; m = cv2.GaussianBlur(m, (0, 0), 1.4)[..., None]
        for t in tops: r = b[X(t):X(t) + p.shape[0], X(sx0):X(sx1)]; r[:] = r * (1 - m) + p * m
    m = np.zeros(a.shape[:2], np.float32); cv2.ellipse(m, (X(386), X(737)), (round(90 * q), round(86 * q)), 0, 0, 360, 1, -1, cv2.LINE_AA); m = cv2.GaussianBlur(m, (0, 0), 1.6)[..., None]; a = a * (1 - m) + b * m
    k = 4; im = Image.fromarray(np.clip(cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); P = lambda x, y: ((256 + q * x) * k, (256 + q * y) * k)
    L = [(374, 645), (375, 662), (378, 657), (381, 672), (384, 659), (387, 666), (391, 645)]
    d.polygon([P(*p) for p in L], fill=(74, 58, 52)); d.line([P(*p) for p in L], fill=(20, 16, 18), width=round(2.4 * k * q), joint='curve')
    save(np.asarray(im.resize((a.shape[1], a.shape[0]), Image.LANCZOS)).astype(np.float32), 'a13x')


def tint(a, box, hue, dh=0, to=None, sat=1., val=1., smin=40, vmin=60):
    """box(비율) 안에서 색상이 hue 범위(0~179)인 점만 색을 옮긴다. 같은 인물의 머리색과 머리끈이 컷마다 다른 것을 맞춘다"""
    h, w = a.shape[:2]; x0, y0, x1, y1 = [round(v * k) for v, k in zip(box, (w, h, w, h))]; r = a[y0:y1, x0:x1]; q = cv2.cvtColor(np.clip(r, 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    m = ((q[..., 0] >= hue[0]) & (q[..., 0] <= hue[1]) & (q[..., 1] > smin) & (q[..., 2] > vmin)).astype(np.float32); m = cv2.GaussianBlur(m, (0, 0), .7)[..., None]
    q[..., 0] = (q[..., 0] + dh) % 180 if to is None else to; q[..., 1] = np.clip(q[..., 1] * sat, 0, 255); q[..., 2] = np.clip(q[..., 2] * val, 0, 255); n = cv2.cvtColor(q.astype(np.uint8), cv2.COLOR_HSV2RGB); r[:] = r * (1 - m) + n * m; return a


def clips():
    """3화 가운데 컷: 짝이의 머리에 잘못 꽂힌 핀 두 쌍을 지우고, 두 아이의 머리색을 다른 컷과 맞춘다"""
    a = tint(take('c10__5'), (.72, .2, .94, .5), (106, 126), -8, sat=1.25, vmin=118)
    for L in (([(954.5, 263), (952, 280), (951, 292), (952.5, 304)], [(966.5, 266), (955, 278), (948, 290), (942, 303)]), ([(1054.5, 267), (1060, 278), (1064.5, 290), (1069.5, 306)], [(1068, 266), (1066.5, 278), (1064, 290), (1058.5, 306)])):
        m = np.zeros(a.shape[:2], np.uint8)
        for l in L: cv2.polylines(m, [np.int32(np.float32(l) * 16)], False, 255, 7, cv2.LINE_8, 4)
        near = (cv2.dilate(m, np.ones((17, 17), np.uint8)) > 0) & (cv2.dilate(m, np.ones((3, 3), np.uint8)) == 0) & (a[..., 2] > 190) & (a[..., 2] > a[..., 0] + 40); k = cv2.GaussianBlur(m, (0, 0), .8)[..., None] / 255
        ys, xs = np.nonzero(near); f_ = np.zeros_like(a); w_ = np.zeros(a.shape[:2], np.float32); f_[near] = a[near]; w_[near] = 1; f_, w_ = cv2.GaussianBlur(f_, (0, 0), 6), cv2.GaussianBlur(w_, (0, 0), 6); a = a * (1 - k) + f_ / np.maximum(w_, 1e-4)[..., None] * k
    # 홀이의 분홍빛 도는 머리는 다른 컷처럼 진한 주황으로(눈과 입은 건너뛴다)
    r = a[200:390, 118:340]; q = cv2.cvtColor(np.clip(r, 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32); m = (((q[..., 0] > 165) | (q[..., 0] < 15)) & (q[..., 1] > 92) & (q[..., 2] > 70)).astype(np.float32); [cv2.ellipse(m, (x - 118, y - 200), r_, 0, 0, 360, 0, -1) for x, y, r_ in ((183, 312, (23, 20)), (238, 312, (20, 20)), (211, 344, (23, 21)))]; m = cv2.GaussianBlur(m, (0, 0), .6)[..., None]
    q[..., 0] = np.where((q[..., 0] > 165) | (q[..., 0] < 9), 9, q[..., 0]); q[..., 1] = np.clip(q[..., 1] * 1.52, 0, 224); q[..., 2] *= .98; r[:] = r * (1 - m) + cv2.cvtColor(q.astype(np.uint8), cv2.COLOR_HSV2RGB) * m; save(a, 'c10x')


def sob():
    """은빛 나무 밑에서 우는 이가 사람 모양으로 그려진 것을, 7화의 씨앗 마이로 바꾼다"""
    a = wipe(take('f14__2'), (322, 1160, 396, 1246), lambda q: (q[..., 2] > 70) & (q[..., 0] > 80) & (q[..., 0] < 125)); g = np.zeros(a.shape[:2], np.float32); cv2.circle(g, (358, 1200), 34, 1, -1); k = lambda r: cv2.GaussianBlur(g, (0, 0), r)[..., None]
    a = 255 - (255 - a) * (1 - k(26) * np.float32([40, 130, 235]) / 255 * .95); save(stick(a, mai(), 358, 1243, .235), 'f14x')


class Pen:
    """그림 위에 만화 선과 면을 덧그리는 붓: 네 배로 키워 그린 뒤 줄여 얹는다"""
    def __init__(self, shape, q=4): self.h, self.w, self.q = shape[0], shape[1], q; self.im = Image.new('RGBA', (self.w * q, self.h * q), (0, 0, 0, 0)); self.d = ImageDraw.Draw(self.im)

    def curve(self, P, closed=False, n=14):
        """점들을 지나는 부드러운 곡선(캣멀롬)"""
        P = [np.float32(p) for p in P]; m = len(P); out = []
        for i in range(m if closed else m - 1):
            a, b, c, d = (P[(i + k) % m] if closed else P[min(max(i + k, 0), m - 1)] for k in (-1, 0, 1, 2))
            for t in np.linspace(0, 1, n, endpoint=False): out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        return out if closed else out + [P[-1]]

    def fill(self, P, color, closed=True): self.d.polygon([tuple(p * self.q) for p in (self.curve(P, True) if closed else np.float32(P))], fill=(*color, 255))

    def line(self, P, color, w=1.6, closed=False, taper=0):
        L = self.curve(P, closed); L = L + L[:1] if closed else L; n = len(L)
        for i, p in enumerate(L if n else []):
            r = w * self.q / 2 * (1 if not taper else max(.18, min(1, min(i, n - 1 - i) / (n * taper)))); x, y = p * self.q; self.d.ellipse([x - r, y - r, x + r, y + r], fill=(*color, 255))
            if i: self.d.line([tuple(L[i - 1] * self.q), tuple(p * self.q)], fill=(*color, 255), width=max(1, round(r * 2)))

    def on(self, a, keep=None):
        b = np.asarray(self.im).astype(np.float32); b[..., :3] *= b[..., 3:] / 255; b = cv2.resize(b, (self.w, self.h), interpolation=cv2.INTER_AREA)
        if keep is not None: b = b * (1 - keep[..., None])
        return a * (1 - b[..., 3:] / 255) + b[..., :3]


def bow(a, cx, cy, s, deg=0, fill=(58, 96, 66), dark=(38, 66, 48), ink=(20, 26, 24), w=1.5):
    """유리의 초록 머리끈: 고리 둘과 꼬리 둘"""
    t = np.deg2rad(deg); R = np.float32([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]); T = lambda P: [np.float32((cx, cy)) + R @ (np.float32(p) * s) for p in P]; p = Pen(a.shape)
    for k in (-1, 1):
        tail = T([(0, .02), (k * .2, .3), (k * .3, .62), (k * .5, .92), (k * .24, .86), (k * .1, .5)]); p.fill(tail, dark); p.line(tail, ink, w, True)
    for k in (-1, 1):
        loop = T([(0, 0), (k * .3, -.3), (k * .62, -.3), (k * .66, .02), (k * .4, .2)]); p.fill(loop, fill); p.fill(T([(k * .06, .02), (k * .32, -.02), (k * .52, .06), (k * .36, .15)]), dark); p.line(loop, ink, w, True)
    knot = T([(-.11, -.1), (.11, -.1), (.13, .1), (-.13, .1)]); p.fill(knot, fill); p.line(knot, ink, w, True); return p.on(a)


def pin(a, gone, p0, p1):
    """지수의 머리핀: 컷마다 다르게 나온 핀(gone 의 선과 면)을 지우고, 가운데가 뚫린 노란 세모 핀을 넓은 끝 p0 에서 뾰족한 끝 p1 로 그린다. 빛깔은 지운 핀에서 가져온다"""
    m = np.zeros(a.shape[:2], np.uint8)
    for g in gone:
        if len(g) == 3 and np.isscalar(g[2]): cv2.line(m, tuple(map(round, g[0])), tuple(map(round, g[1])), 255, g[2])
        else: cv2.fillPoly(m, [np.int32(g)], 255)
    q = a[m > 0]; y = q[(q[:, 0] > q[:, 2] * 1.45) & (q.sum(1) > 240)]; gold = np.median(y, 0) if len(y) > 20 else np.float32((222, 164, 48)); gold = np.maximum(np.float32([gold[0], min(gold[1], gold[0] * .8), min(gold[2], gold[0] * .36)]), (208, 152, 44))
    b = cv2.inpaint(a.astype(np.uint8), m, 5, cv2.INPAINT_TELEA); k = cv2.GaussianBlur(cv2.dilate(m, np.ones((5, 5), np.uint8)), (0, 0), 1.5)[..., None] / 255; a = a * (1 - k) + cv2.medianBlur(b, 15) * k
    if p0 is None: return a
    p0, p1 = np.float32(p0), np.float32(p1); L = float(np.hypot(*(p1 - p0))); u = (p1 - p0) / L; n = np.float32([-u[1], u[0]]); n = -n if n[1] > 0 else n; p = Pen(a.shape, 6); r = .075 * L; A, B, T = p0 + n * .2 * L + u * r, p0 - n * .2 * L + u * r, p1 - u * r
    def blob(P, rad, c):
        P = [np.float32(x) * p.q for x in P]; c = (*(int(np.clip(v, 0, 255)) for v in c), 255); p.d.polygon([tuple(x) for x in P], fill=c)
        for i_ in range(len(P)): p.d.line([tuple(P[i_ - 1]), tuple(P[i_])], fill=c, width=max(1, round(rad * 2 * p.q))); p.d.ellipse([*(P[i_] - rad * p.q), *(P[i_] + rad * p.q)], fill=c)
    C = (A * 1.1 + B * 1.1 + T * .8) / 3; H = [C + (x - C) * .4 for x in (A, B, T)]; w = max(1.1, L * .034); ink = (48, 26, 18); gap = a[int(C[1]), int(C[0])] * .92
    blob([A, B, T], r + w, ink); blob([A, B, T], r, gold); blob([A + (T - A) * .06 + n * r * .3, A + (T - A) * .82 + n * r * .3], r * .42, gold * np.float32((1.16, 1.24, 1.9)) + np.float32((14, 16, 30))); blob(H, r * .55 + w * .75, ink); blob(H, r * .55, gap); return p.on(a)


PINS = {   # 이름: (받은 그림, 지울 곳, 새 핀의 넓은 끝, 뾰족한 끝)
    'a01x': ('a01__1', [((239, 137), (232, 193), 15), ((269.5, 137), (265.5, 193), 15)], (244, 188), (258, 140)), 'a06x': ('a06b__2', [((495, 111), (515, 82), 14), ((514, 122), (528, 92), 14)], (502, 118), (524, 84)),
    'a13y': ('a13x__1', [((589, 150), (619, 134.5), 14), ((599, 166), (628, 149), 14)], (593, 163), (631, 141)), 'a15x': ('a15__2', [((484, 144), (494, 144), 20)], (479, 149), (509, 139)),
    'a18x': ('a18__4', [((402, 174), (426, 164.5), 19)], (400, 175), (429, 163)), 'a25x': ('a25b__4', [[(531, 284), (538, 262), (549, 262), (556, 256), (573, 264), (569, 285), (556, 283), (546, 297), (533, 292)]], (533, 285), (574, 264)),
    'a27x': ('a27__1', [[(499, 372), (522, 360), (526, 374), (512, 392), (500, 388)]], (497, 386), (531, 365)), 'b09x': ('b09__1', [[(523, 446), (561, 446), (563, 463), (535, 480), (524, 476)]], (526, 466), (562, 453)),
    'b16x': ('b16__3', [[(411, 198), (424, 192), (434, 197), (434, 207), (414, 215)]], (410, 208), (436, 197)), 'c14y': ('c14x__1', [((667, 138), (701, 129), 10), ((669, 159), (701, 151.5), 10)], (668, 151), (704, 138)),
    'd06x': ('d06__1', [[(478, 401), (508, 382), (521, 402), (515, 414), (497, 433), (489, 428), (487, 415), (480, 411)]], (486, 417), (521, 395)), 'e10x': ('e10__2', [((487, 143), (524, 116), 15), ((499, 167), (531, 136), 15)], (490, 158), (533, 128)),
    'f06x': ('f06__1', [[(488, 132), (494, 155), (507, 150), (517, 121), (513, 114), (502, 120)]], (495, 148), (515, 116)), 'g06x': ('g06__1', [[(571, 113), (601, 102), (611, 110), (602, 127), (583, 137)]], (576, 124), (611, 109)),
    'h02x': (lambda: take('h02b__4')[:, ::-1].copy(), [((499, 272), (499, 272), 42), ((499, 272), (553, 254), 17)], (490, 280), (549, 257)), 'h14x': ('h14b__5', [[(301, 251), (324, 252), (327, 268), (302, 270)]], (300, 265), (326, 257)),
    'h18x': ('h18__1', [((467, 166), (504, 140), 10), ((478, 177), (510, 150), 10)], (471, 172), (510, 147)), 'c15x': ('c15__1', [[(488, 152), (500, 172), (512, 165), (533, 130), (527, 124), (494, 143)]], (495, 161), (531, 131)),
    'k01x': ('k01__5', [((685, 208), (703, 189), 6), ((690, 218), (707, 196), 6)], (685, 215), (708, 190)), 'k02x': ('k02__3', [[(198, 227), (212, 225), (222, 221), (235, 231), (233, 248), (222, 251), (211, 242), (199, 240)]], (326, 251), (352, 236)),
    'p-jisux': ('p-jisu__3', [((600, 164), (652, 139), 10), ((608, 180), (657, 151), 10)], (601, 173), (658, 144)),
    'a11x': ('a11__1', [((394, 177), (419, 213), 22)], None, None), 'a30x': ('a30__2', [((303, 258), (331, 282), 17)], None, None)}


def sleeves():
    """8화 시계 앞 뒷모습: 짧은 소매를 다른 컷처럼 팔꿈치까지 걷은 긴 소매로 잇고, 머리끈을 초록으로 묶는다"""
    a = take('h01x__1'); p = Pen(a.shape); base, lite, dark, ink = (92, 99, 111), (226, 222, 221), (68, 73, 88), (30, 32, 44)
    keep = (a.min(2) > 150).astype(np.float32); keep[:, :655] = 0; keep = cv2.GaussianBlur(cv2.dilate(keep, np.ones((3, 3))), (0, 0), .6)
    L = [(463, 720), (456, 744), (451, 770), (448, 796), (444, 818), (445, 832), (472, 842), (501, 836), (506, 822), (508, 802), (513, 784), (520, 768), (521, 742), (508, 730), (485, 726)]; p.fill(L, base)
    p.fill([(463, 711), (456, 744), (451, 770), (448, 796), (445, 818), (446, 830), (453, 832), (452, 818), (458, 806), (457, 790), (463, 772), (465, 754), (468, 738), (472, 720), (473, 711)], lite, False)
    for q_ in ([(513, 776), (497, 792), (478, 818), (470, 826), (484, 798), (499, 780)], [(505, 812), (492, 822), (480, 836), (497, 834)], [(456, 800), (468, 812), (478, 814), (466, 804)]): p.fill(q_, dark)
    p.line([(461, 726), (456, 744), (451, 770), (448, 796), (444, 818), (445, 832)], ink, 1.7); p.line([(521, 768), (513, 784), (508, 802), (506, 822), (502, 836)], ink, 1.7); p.line([(519, 744), (520, 768)], ink, 1.5)
    p.line([(498, 780), (483, 800), (470, 826)], ink, 1.2, taper=.5); p.line([(454, 798), (468, 810), (482, 814)], ink, 1.2, taper=.5)
    c = [(442, 831), (471, 842), (505, 835), (506, 856), (472, 866), (441, 854)]; p.fill(c, base, False); p.fill([(442, 831), (452, 835), (451, 858), (441, 854)], lite, False); p.fill([(484, 852), (505, 846), (506, 856), (478, 865)], dark, False); p.line(c + c[:1], ink, 1.7) if 0 else [p.d.line([tuple(np.float32(x) * p.q) for x in c + c[:1]], fill=(*ink, 255), width=round(1.7 * p.q), joint='curve')]
    R = [(637, 782), (631, 798), (625, 812), (622, 832), (629, 848), (646, 852), (661, 846), (661, 828), (664, 814), (668, 803), (664, 784), (650, 776)]; p.fill(R, base); p.fill([(664, 800), (648, 816), (634, 838), (640, 846), (652, 826), (662, 814)], dark); p.line([(668, 803), (664, 814), (661, 828), (661, 846)], ink, 1.7); p.line([(631, 798), (625, 812), (622, 832), (629, 848)], ink, 1.7); p.line([(663, 806), (648, 818), (636, 840)], ink, 1.2, taper=.5)
    c = [(629, 849), (646, 853), (663, 847), (664, 868), (647, 874), (628, 867)]; p.fill(c, base, False); p.fill([(650, 864), (664, 860), (664, 868), (647, 874)], dark, False); p.d.line([tuple(np.float32(x) * p.q) for x in c + c[:1]], fill=(*ink, 255), width=round(1.7 * p.q), joint='curve')
    save(bow(p.on(a, keep), 566, 612, 34, 18), 'h01y')


def erase(name, polys, out, dark=150):
    """종이에 적힌 가짜 글씨의 획만 지운다(종이 가장자리와 줄은 남긴다)"""
    a = take(name); z = np.zeros(a.shape[:2], np.uint8)
    for p in polys: cv2.fillPoly(z, [np.int32(p)], 255)
    m = cv2.dilate(((a.mean(2) < dark) & (z > 0)).astype(np.uint8) * 255, np.ones((5, 5), np.uint8)); save(cv2.inpaint(a.astype(np.uint8), cv2.bitwise_and(m, z), 4, cv2.INPAINT_TELEA).astype(np.float32), out)


def collar(a, neck, left, right, base, shade, ink=(44, 32, 40), w=1.7, line=None, dots=(), keep=None):
    """깃 없는 옷으로 나온 컷에 흰 셔츠의 깃을 그린다. neck: 깃 아래로 덮을 살갗, left·right: 깃 두 장, line: 앞섶의 선, dots: 단추"""
    p = Pen(a.shape); base = base if isinstance(base, list) else [base, base]
    if neck: p.fill(neck, base[0], False)
    for P, c in ((left, base[0]), (right, base[1])): p.fill([(x, y + 4.5) for x, y in P], shade, False)
    if line: p.line(line, shade if len(line) > 2 else ink, w * .8, taper=.3)
    for x, y, r in dots: p.d.ellipse([(x - r - w * .7) * p.q, (y - r - w * .7) * p.q, (x + r + w * .7) * p.q, (y + r + w * .7) * p.q], fill=(*ink, 255)); p.d.ellipse([(x - r) * p.q, (y - r) * p.q, (x + r) * p.q, (y + r) * p.q], fill=(*base[1], 255))
    for P, c in ((left, base[0]), (right, base[1])): p.fill(P, c, False); p.d.line([tuple(np.float32(x) * p.q) for x in [*P, P[0], P[1]]], fill=(*ink, 255), width=round(w * p.q), joint='curve')
    return p.on(a, None if keep is None else cv2.GaussianBlur(keep.astype(np.float32), (0, 0), .7))


def shirts(name):
    if name == 'b01x': a = take('b01__1'); save(collar(a, [(580, 206), (598, 196), (613, 214), (634, 196), (646, 203), (636, 214), (609, 220), (586, 214)], [(597, 190), (612, 217), (592, 236), (581, 222), (578, 207), (586, 200)], [(634, 190), (613, 217), (628, 232), (640, 214), (646, 204), (640, 198)], (178, 182, 220), (134, 138, 184), w=1.3), name)
    if name == 'd06y': a = take('d06x__1'); save(collar(a, [(368, 622), (388, 606), (420, 640), (451, 606), (473, 622), (473, 660), (420, 676), (367, 660)], [(388, 582), (420, 640), (394, 674), (368, 642), (367, 604), (375, 590)], [(450, 582), (421, 640), (449, 674), (473, 642), (473, 604), (463, 590)], (240, 232, 226), (186, 176, 186), line=[(421, 645), (422, 700), (420, 800)], dots=[(427, 690, 3.4), (427, 738, 3.4), (426, 786, 3.4)]), name)
    if name == 'd13x': a = take('d13__1'); save(collar(a, [(458, 352), (486, 344), (518, 374), (552, 344), (581, 352), (581, 380), (518, 396), (456, 380)], [(489, 322), (518, 376), (491, 410), (456, 380), (457, 352), (472, 340)], [(549, 322), (519, 376), (548, 410), (580, 380), (581, 352), (566, 340)], (176, 174, 188), (128, 128, 146), line=[(519, 380), (520, 440), (518, 520)], dots=[(526, 426, 3.6), (526, 470, 3.6), (525, 514, 3.6)]), name)
    if name == 'f06y':
        a = take('f06x__1'); h = cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV); k = ((h[..., 0] > 26) & (h[..., 0] < 50) & (h[..., 1] > 90)).astype(np.uint8); k = cv2.dilate(cv2.morphologyEx(k, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), np.ones((3, 3), np.uint8)); k[:372] = 0
        save(collar(a, [(363, 354), (392, 346), (420, 356), (462, 344), (494, 346), (490, 372), (420, 378), (360, 372)], [(393, 326), (420, 357), (396, 388), (360, 372), (362, 353), (382, 341)], [(466, 324), (421, 357), (452, 388), (490, 368), (494, 344), (480, 336)], [(150, 142, 138), (246, 236, 230)], (112, 100, 100), line=[(421, 360), (422, 420), (420, 520)], dots=[(428, 424, 3.4), (428, 470, 3.4)], keep=k), name)
    if name == 'b14x':
        a = take('b14__1'); k = np.zeros(a.shape[:2], np.uint8); cv2.fillPoly(k, [np.int32([(440, 440), (486, 446), (497, 470), (503, 500), (501, 520), (497, 545), (491, 566), (440, 600)]), np.int32([(620, 440), (570, 442), (563, 466), (559, 500), (563, 520), (569, 545), (577, 570), (640, 600)])], 1)
        save(collar(a, [(496, 510), (530, 524), (568, 510), (574, 560), (530, 566), (490, 560)], [(498, 482), (530, 525), (508, 560), (486, 556), (490, 520)], [(562, 482), (531, 525), (555, 560), (580, 556), (574, 520)], (150, 140, 170), (106, 96, 130), ink=(28, 14, 26), w=2, line=[(531, 528), (532, 590), (530, 660)], dots=[(538, 590, 3.6), (538, 640, 3.6)], keep=k), name)


def cave():
    a = take('b04b__1')   # 계단 위의 작은 사람 둘을 지운다: 줄마다 바로 오른쪽의 단 빛깔로 메우고, 단이 시작하기 전은 어둠으로 둔다
    left = [(885, 379), (895, 371), (904, 362), (914, 346), (924, 337), (934, 318), (947, 306)]
    for x0, x1, y0, y1, ref in ((349, 369, 869, 950, 371), (315, 334, 896, 962, 336)):
        for y in range(y0, y1):
            edge = [x for t, x in left if t <= y][-1] if y >= 885 else 999
            for x in range(x0, x1): a[y, x] = a[y, ref] if x >= edge + 1.5 else (6, 12, 14) if x >= edge - .5 else (2, 2, 3)
    def up(poly, gain, lo, hi):   # 그늘에 묻힌 은발과 흰 셔츠를 밝힌다. 검은 선은 그대로
        nonlocal a; m = np.zeros(a.shape[:2], np.float32); cv2.fillPoly(m, [np.int32(poly)], 1.); g = a.mean(2); cool = a[..., 2] - a[..., 0]
        m *= np.clip((g - lo) / 10, 0, 1) * np.clip((hi - g) / 14, 0, 1) * (cool > 2); m = cv2.GaussianBlur(m, (0, 0), .5)[..., None]; a = a * (1 - m) + np.minimum(a * gain, 236) * m
    hair = [(418, 836), (428, 806), (452, 790), (478, 786), (500, 796), (512, 822), (511, 846), (501, 862), (497, 872), (502, 900), (506, 922), (510, 947), (519, 950), (526, 1000), (520, 1060), (500, 1056), (484, 1010), (483, 945), (482, 885), (478, 876), (468, 880), (448, 872), (432, 856)]
    up(hair, 2., 34, 96)
    save(bow(a, 488, 862, 17, 4), 'b04z')


def legs():
    a = take('a10__1'); p = Pen(a.shape); ink = (26, 22, 34)   # 작은 뒷모습도 다른 컷처럼 남색 체육복 긴바지로
    for P, st in (([(338.6, 1265.6), (352, 1265.6), (351.4, 1303), (342.4, 1303)], [(340, 1267), (343.5, 1302.4)]), ([(351.8, 1265.6), (365, 1265.6), (361, 1305), (352.4, 1305)], [(363.6, 1267), (360, 1304.4)])):
        p.fill(P, (37, 39, 57), closed=False); p.line(st, (150, 146, 156), .7)
        for q in ((P[0], P[3]), (P[3], P[2]), (P[1], P[2])): p.line(q, ink, .8)
    p.line([(338.4, 1266), (365.2, 1266)], (70, 40, 20), .8); save(p.on(a), 'a10x')


def brass():
    a = take('b05__3'); p = Pen(a.shape); cx, cy, r = 355.6, 675.5, 47   # 가짜 글씨가 박힌 이름표를 깨끗한 놋쇠 이름표로
    ring = lambda r, a0=0, a1=360, ox=0, oy=0: [(cx + ox + r * np.cos(np.deg2rad(t)), cy + oy + r * np.sin(np.deg2rad(t))) for t in np.linspace(a0, a1, 40)]
    p.fill(ring(r), (150, 104, 50), closed=False); p.fill(ring(r - 3, ox=-2, oy=-2), (186, 136, 68), closed=False); p.fill(ring(r - 9), (172, 122, 60), closed=False)
    p.line(ring(r - 8), (112, 74, 32), 1.6); p.line(ring(r - 4.5, 188, 262), (240, 204, 130), 2.6, taper=.4); p.line(ring(r), (34, 22, 14), 2.4)
    p.fill(ring(4.2, oy=-39), (60, 40, 22), closed=False); save(p.on(a), 'b05x')


def blank(name, out, *patch):
    """상표나 가짜 글씨를 그 자리 빛깔로 덮는다. patch: (덮을 다각형, 빛깔을 재는 곳)"""
    a = take(name); p = Pen(a.shape)
    for P, (x, y) in patch: p.fill(P, tuple(int(v) for v in np.median(a[y - 2:y + 3, x - 2:x + 3].reshape(-1, 3), 0)), closed=False)
    save(p.on(a), out)


def plate():
    a = take('d16__1'); y0, y1 = 980, 1005   # 이름표의 가짜 글씨판: 위아래 빛깔을 이어 메운다
    for x in range(510, 591):
        u, v = a[y0 - 3:y0, x].mean(0), a[y1:y1 + 3, x].mean(0)
        for y in range(y0, y1): a[y, x] = u + (v - u) * (y - y0) / (y1 - y0)
    a[y0:y1, 508:593] = cv2.GaussianBlur(a, (0, 0), 1.6)[y0:y1, 508:593]; save(a, 'd16x')


def cover_art():
    """표지: 노랗게 물든 안쪽 머리를 짙은 갈색으로, 유리 덮개에 뜬 파란 얼룩은 옷 빛깔로, 핀은 세모 핀으로"""
    a = take('k03__2'); m = np.zeros(a.shape[:2], np.float32)
    for P in ([(342, 284), (350, 290.5), (358, 301), (379, 317), (380.5, 321), (380, 346), (308, 352), (308, 288)], [(465, 318), (484.5, 304.5), (496, 289.5), (502.5, 280.5), (510, 284), (529, 267), (536, 272), (536, 350), (463, 350)]): cv2.fillPoly(m, [np.int32(np.round(P))], 1.)
    m *= np.clip((a[..., 0] - a[..., 2] - 26) / 22, 0, 1); m = cv2.GaussianBlur(m, (0, 0), .45)[..., None]; a = a * (1 - m) + (a * np.float32((.2, .2, .36)) + 6) * m; p = Pen(a.shape)
    for cx, cy, rx, ry, at in ((477.5, 595.7, 19, 16.5, (477, 616)), (460, 606.3, 4.5, 5, (453, 607)), (501.8, 599.3, 5, 5, (502, 608)), (484, 580, 6, 4, (474, 573))):
        p.fill([(cx + rx * np.cos(t), cy + ry * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 30)], tuple(int(v) for v in np.median(a[at[1] - 2:at[1] + 3, at[0] - 2:at[0] + 3].reshape(-1, 3), 0)), closed=False)
    save(pin(p.on(a), [[(511, 177), (518, 192), (524, 187), (541, 163), (537, 151), (529, 153)]], (515, 183), (538, 156)), 'k03x')


def half():
    a = take('a23b__1'); h, w = a.shape[:2]; R = np.random.default_rng(11); leaves = []
    # 앞쪽 풀에서 잎을 오려 낸다: (둘레 네모, 잎자루 쪽 끝, 잎 끝)
    for (x0, y0, x1, y1), b, t in (((402, 372, 478, 442), (416, 441), (474, 376)), ((497, 407, 551, 464), (505, 462), (549, 409)), ((505, 460, 590, 507), (508, 503), (588, 476)), ((311, 402, 380, 444), (313, 441), (377, 418)), ((255, 388, 311, 433), (308, 431), (258, 390)), ((334, 431, 412, 479), (411, 452), (336, 476))):
        p = a[y0:y1, x0:x1].copy(); r_, g_, b_ = p[..., 0], p[..., 1], p[..., 2]; m = ((g_ > 58) & (g_ > b_ * 1.55) & (g_ > r_ * .92)).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(m); m = (lab == 1 + st[1:, 4].argmax()).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)); leaves.append((p, cv2.GaussianBlur(m.astype(np.float32), (0, 0), .7), np.float32(b) - (x0, y0), np.float32(t) - (x0, y0)))
    def stamp(P, deg, size, tint):
        nonlocal a
        p, m, b, t = leaves[R.integers(len(leaves))]; d = t - b; n = np.hypot(*d); k = size / n; c0 = np.arctan2(d[1], d[0]); c1 = np.deg2rad(deg); c, q = np.cos(c1 - c0) * k, np.sin(c1 - c0) * k
        M = np.float32([[c, -q, P[0] - c * b[0] + q * b[1]], [q, c, P[1] - q * b[0] - c * b[1]]]); L = cv2.warpAffine(np.dstack([p * m[..., None], m]), M, (w, h), flags=cv2.INTER_LINEAR); L[..., :3] = np.clip(L[..., :3] @ np.float32(tint).T, 0, 255); edge = cv2.dilate(L[..., 3], np.ones((3, 3), np.uint8)); a *= 1 - edge[..., None] * .72; a = a * (1 - L[..., 3:]) + L[..., :3]
    left = [(598, 70), (637, 72), (662, 88), (598, 125), (694, 55), (736, 44), (688, 75), (556, 160), (610, 157), (541, 219), (552, 203), (555, 276), (488, 284), (511, 278), (537, 282), (496, 322), (651, 196), (684, 280), (735, 293), (803, 68), (787, 88), (640, 140), (680, 175), (715, 210), (760, 240), (745, 150), (775, 210), (815, 150), (832, 185), (600, 200), (640, 215), (690, 240), (600, 262), (642, 290), (684, 322), (560, 322), (600, 342), (650, 360), (700, 368), (755, 374), (770, 335), (590, 292), (625, 105), (720, 95), (700, 130), (655, 240), (725, 180), (800, 235)]
    G = lambda k: np.diag([k, k, k]); spots = [(P, j) for j in range(5) for P in left]; R.shuffle(spots)
    for j, tone in ((0, .52), (1, .68), (2, .86), (3, 1), (4, 1.1)):
        for P, i in spots:
            if i != j: continue
            out = np.rad2deg(np.arctan2(P[1] - 400, P[0] - 850)); stamp((P[0] + R.normal(0, 9), P[1] + R.normal(0, 8)), out + R.normal(0, 52), R.uniform(38, 58), G(tone * R.uniform(.92, 1.06)))
    brown = np.float32([[.62, .34, .1], [.36, .2, .06], [.16, .1, .06]])
    for P in ((872, 30), (966, 52), (1022, 152), (1092, 118), (1142, 200), (1155, 222), (1200, 243), (1006, 196), (956, 186), (1188, 308), (1080, 205)): stamp(P, 92 + R.normal(0, 26), R.uniform(30, 44), brown)
    glow = np.zeros((h, w), np.float32); cv2.ellipse(glow, (650, 215), (190, 150), 0, 0, 360, 1, -1); L = cv2.GaussianBlur(glow, (0, 0), 70)[..., None] * np.float32([70, 62, 22]); save(255 - (255 - a) * (255 - L) / 255, 'a23x')


def noon():
    a = take('a32b__1'); h, w = a.shape[:2]; c = np.float32([614.7, 276.3]); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); X, Y = (xx - c[0]) / 110, (yy - c[1]) / 110; r = np.hypot(X, Y)
    g = a.mean(2); base = cv2.medianBlur(np.clip(g, 0, 255).astype(np.uint8), 41).astype(np.float32); flat = (r < .62) & (g > base - 4); A = np.stack([np.ones_like(X), X, Y, X * X, X * Y, Y * Y], 2)
    fit = np.stack([A @ np.linalg.lstsq(A[flat], a[..., i][flat], rcond=None)[0] for i in range(3)], 2); m = np.zeros((h, w), np.uint8)
    P = lambda x, y: (round((440 + x / 4) * 16), round((100 + y / 4) * 16))
    cv2.fillPoly(m, [np.int32([P(700, 690), P(740, 700), P(845, 772), P(900, 780), P(952, 850), P(958, 893), P(948, 902), P(868, 884), P(822, 846), P(700, 745)])], 255, cv2.LINE_AA, 4)
    k = cv2.GaussianBlur(m, (0, 0), .9)[..., None].astype(np.float32) / 255; a = a * (1 - k) + fit * k
    im = Image.new('RGBA', (1200, 1200), (0, 0, 0, 0)); d = ImageDraw.Draw(im); ink = (3, 4, 7, 255); hand(d, 1.2, 268, 17, ink, spade=62, back=40); d.ellipse([570, 570, 630, 630], fill=ink); save(put(a, im, frame(c, (110, 0), (0, -110))), 'a32x')


def dawn():
    a = take('h15__1'); h, w = a.shape[:2]; c = np.float32([612.5, 437]); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); X, Y = (xx - c[0]) / 196, (yy - c[1]) / 178; r = np.hypot(X, Y)
    # 숫자 안쪽의 밋밋한 판을 매끈한 면으로 맞춰, 바늘이 있던 자리를 그 색으로 채운다
    g = a.mean(2); base = cv2.medianBlur(np.clip(g, 0, 255).astype(np.uint8), 61).astype(np.float32); flat = (r < .74) & (g > base - 5); A = np.stack([np.ones_like(X), X, Y, X * X, X * Y, Y * Y], 2)
    fit = np.stack([A @ np.linalg.lstsq(A[flat], a[..., i][flat], rcond=None)[0] for i in range(3)], 2)
    m = np.zeros((h, w), np.uint8)
    for x, y, wd in ((432 + 85, 380 - 5, 30), (735, 362, 34), (708, 494, 16), (612, 300, 26)): cv2.line(m, (int(c[0]), int(c[1])), (x, y), 255, wd, cv2.LINE_AA)
    cv2.circle(m, (int(c[0]), int(c[1])), 22, 255, -1, cv2.LINE_AA); cv2.circle(m, (540, 404), 24, 255, -1, cv2.LINE_AA); num = np.zeros_like(m); cv2.rectangle(num, (588, 278), (640, 331), 255, -1); m[num > 0] = 0
    k = cv2.GaussianBlur(m, (0, 0), 1.6)[..., None].astype(np.float32) / 255; a = a * (1 - k) + fit * k
    # XII 위로 지나가던 바늘은 숫자를 다시 그려 덮는다
    im = Image.new('RGBA', (1200, 1200), (0, 0, 0, 0)); d = ImageDraw.Draw(im); ink = (38, 24, 34, 255)
    hand(d, 6, 452, 11, ink, spade=40); hand(d, .5, 286, 17, ink, spade=50)
    d.ellipse([556, 556, 644, 644], fill=ink); d.ellipse([570, 570, 630, 630], fill=(112, 84, 84, 255)); d.ellipse([584, 584, 616, 616], fill=ink)
    save(put(a, im, frame(c, (196, 0), (0, -178))), 'h15x')


def pond():
    bg, one = take('c06__2'), take('c06__1'); h, w = bg.shape[:2]; line = 460
    for y in range(330, 590):                                    # 있던 나무를 지운다: 줄마다 어두운 쪽 색으로
        row = bg[y]; lum = row.mean(1); lo = row[lum <= np.percentile(lum, 35)].mean(0); k = min(1, (y - 330) / 24, (590 - y) / 24); bg[y] = row * (1 - k) + lo * k
    bg[line - 1:line + 1] = bg[line - 1:line + 1] * .5 + np.float32([60, 74, 92]) * .5
    y0, y1, x0, x1 = 92, 507, 398, 614; tree = np.clip(one[y0:y1, x0:x1] - np.float32([16, 15, 17]), 0, 255); sx = np.linspace(-1, 1, x1 - x0); tree *= np.clip((1 - np.abs(sx)) * 9, 0, 1)[None, :, None]
    light, mir = np.zeros_like(bg), np.zeros_like(bg); unit = 41
    for i in range(-6, 7):
        v = i / 2; hh = max(9, v * v * unit); ww = max(8, hh * .52 * (.98 if hh < 120 else .84)); cx = w / 2 + v * 176; t = cv2.resize(tree, (max(5, round(ww)), round(hh)), interpolation=cv2.INTER_AREA)
        if hh < 60: t = np.clip(t * (1.9 if hh < 20 else 1.35), 0, 255)
        X0, Y0 = round(cx - t.shape[1] / 2), line - t.shape[0]; a0, a1 = max(0, X0), min(w, X0 + t.shape[1])
        light[Y0:line, a0:a1] = np.maximum(light[Y0:line, a0:a1], t[:, a0 - X0:a1 - X0]); f = t[::-1]; b = min(h, line + f.shape[0]); mir[line:b, a0:a1] = np.maximum(mir[line:b, a0:a1], f[:b - line, a0 - X0:a1 - X0])
        glow = np.zeros((h, w), np.float32); cv2.ellipse(glow, (round(cx), round(line - hh * .5)), (round(max(16, ww * .55)), round(max(18, hh * .6))), 0, 0, 360, 1, -1); light += cv2.GaussianBlur(glow, (0, 0), max(9, ww * .3))[..., None] * np.float32([92, 52, 14]) * (.55 if hh > 30 else .9)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); d = np.clip(yy - line, 0, None); wave = np.sin(d * .3) * (1 + d * .014) + np.sin(d * .11 + xx * .01) * 2.6
    mir = cv2.remap(mir, xx + wave, yy, cv2.INTER_LINEAR); cut = .74 + .26 * np.sin(d * .23 + np.sin(xx * .012) * 1.4); mir = cv2.GaussianBlur(mir, (0, 0), 1.3); mir *= (np.clip(cut, .3, 1) * np.clip(1 - d / 430, 0, 1) * .66)[..., None]
    L = np.clip(light + mir, 0, 255); save(255 - (255 - bg) * (255 - L) / 255, 'c06x')


def warp(rgba, w, h, cx, cy, sc, deg):
    """rgba 조각을 sc 배로 줄이고 deg 만큼 기울여 (cx, cy) 를 가운데로 놓은 w×h 판"""
    H, W = rgba.shape[:2]; q = 2; M = cv2.getRotationMatrix2D((W / 2, H / 2), deg, sc * q); M[:, 2] += (cx * q - W / 2, cy * q - H / 2)
    p = rgba.copy(); p[..., :3] *= p[..., 3:]; b = cv2.warpAffine(p, M, (w * q, h * q), flags=cv2.INTER_AREA if sc < .5 else cv2.INTER_LINEAR); return cv2.resize(b, (w, h), interpolation=cv2.INTER_AREA)


def paper(w, h):
    """크림색 종이: 넓은 얼룩, 고운 결, 어두워지는 가장자리"""
    R = np.random.default_rng(6); a = np.full((h, w, 3), (236, 226, 204), np.float32)
    for n, k in ((5, 7), (14, 4), (60, 2)): a += cv2.resize(R.normal(0, 1, (n * h // w, n)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)[..., None] * k * np.float32([.8, 1, 1.25])
    a += cv2.GaussianBlur(R.normal(0, 1, (h, w)).astype(np.float32), (0, 0), .8)[..., None] * 3
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); d = np.minimum(np.minimum(xx, w - xx), np.minimum(yy, h - yy)); return a - (np.clip(1 - d / 130, 0, 1) ** 2)[..., None] * np.float32([26, 34, 48])


def sheet(name, cards):
    """cards: (그림, 왼쪽 끝, 오른쪽 끝, 위, 아래 (0~1), 가운데 x, 가운데 y, 배율, 기울기)"""
    w, h = 832, 1216; a = paper(w, h)
    for src, x0, x1, y0, y1, cx, cy, sc, deg in cards:
        p = take(src); H, W = p.shape[:2]; p = p[round(y0 * H):round(y1 * H), round(x0 * W):round(x1 * W)]; e = np.ones(p.shape[:2], np.float32); p = np.dstack([p, e]); b = warp(p, w, h, cx, cy, sc, deg)
        sh = cv2.GaussianBlur(np.roll(b[..., 3], (9, 6), (0, 1)), (0, 0), 9); a *= 1 - sh[..., None] * .42; a = a * (1 - b[..., 3:]) + b[..., :3]
        # 종이테이프 한 조각
        t = np.zeros((34, 104, 4), np.float32); t[..., :3] = (226, 206, 166); t[..., 3] = .82; t[:, ::9, 3] = .74; n = np.deg2rad(deg); k = p.shape[0] * sc / 2 - 6
        b = warp(t, w, h, cx - np.sin(n) * k, cy - np.cos(n) * k, 1, deg - 5); a = a * (1 - b[..., 3:]) + b[..., :3]
    save(a, name)


def nest():
    a = take('f07__2'); h, w = a.shape[:2]; c = 417; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    m = np.zeros((h, w), np.uint8)                              # 덮개 하나의 테두리: 꼭지, 목, 유리, 받침
    cv2.circle(m, (c, 126), 90, 255, -1, cv2.LINE_AA); cv2.rectangle(m, (c - 72, 196), (c + 72, 262), 255, -1)
    cv2.ellipse(m, (c, 452), (293, 232), 0, 180, 360, 255, -1, cv2.LINE_AA); cv2.rectangle(m, (c - 293, 450), (c + 293, 900), 255, -1); cv2.fillPoly(m, [np.int32([(100, 872), (734, 872), (768, 990), (742, 1062), (640, 1096), (196, 1096), (90, 1062), (64, 990)])], 255, cv2.LINE_AA)
    one = np.dstack([a, cv2.GaussianBlur(m, (0, 0), 1.6).astype(np.float32) / 255]); b = a.copy()
    # 안을 비운다: 유리 안쪽의 어두운 바탕을 세로로 이어 바른다
    box = ((np.abs(xx - c) / 236) ** 4 + (np.abs(yy - 690) / 262) ** 4 < 1).astype(np.float32); k = cv2.GaussianBlur(box, (0, 0), 7)[..., None]
    side = np.stack([np.concatenate([b[y, 172:186], b[y, 648:662]]).mean(0) for y in range(h)]); side = cv2.GaussianBlur(side.astype(np.float32)[:, None], (1, 81), 0)[:, 0]; dark = np.minimum(side, np.float32([44, 30, 24]))
    b = b * (1 - k) + dark[:, None] * k; sc = .56; cy = 924 + (h / 2 - 1096) * sc; p = warp(one, w, h, c + (w / 2 - c) * sc, cy, sc, 0)
    glow = cv2.GaussianBlur((p[..., 3] > .5).astype(np.float32), (0, 0), 34)[..., None] * np.float32([92, 52, 16]) * .55; b = 255 - (255 - b) * (255 - glow) / 255; save(b * (1 - p[..., 3:]) + p[..., :3], 'f07x')


JOB = {'g15x': silver, 'h01x': halo, 'h10x': knot, 'a02x': glasses, 'a23x': half, 'a32x': noon, 'h15x': dawn, 'c06x': pond, 'f07x': nest, 'g04x': climb, 'g05x': lost, 'g07x': glad, 'g12x': lambda: erase('g12__1', [[(20, 1055), (34, 1042), (112, 1098), (100, 1116)], [(106, 1134), (126, 1110), (244, 1178), (218, 1208)]], 'g12x'), 'h01y': sleeves, 'f08x': lambda: save(bow(take('f08b__4'), 525, 562, 30, 12), 'f08x'), 'f14x': sob, 'f12x': lambda: save(tint(take('f12b__1'), (.2, 0, 1, .55), (118, 172), sat=.3, smin=8, vmin=96), 'f12x'), 'c10x': clips, 'c14x': lambda: save(tint(take('c14__4'), (.62, .19, .86, .69), (106, 128), -10, sat=1.5, vmin=118), 'c14x'),
       'c16x': lambda: save(tint(take('c16__1'), (.58, .05, .68, .16), (70, 106), to=25, sat=1.35, val=1.95), 'c16x'), 'd08x': lambda: save(tint(take('d08__1'), (.58, .1, .78, .3), (38, 88), to=26, sat=1.2, val=1.3), 'd08x'),
       'b17x': lambda: save(tint(take('b17b__1'), (.1, .34, .42, .56), (100, 128), 24, sat=.9, smin=60), 'b17x'), 'a13x': rootless, 'h12x': badge,
       **{k: (lambda k=k, v=v: save(pin(take(v[0]) if isinstance(v[0], str) else v[0](), v[1], v[2], v[3]), k)) for k, v in PINS.items()}, **{k: (lambda k=k: shirts(k)) for k in ('b01x', 'd06y', 'd13x', 'f06y', 'b14x')},
       'k03x': cover_art, 'c05x': lambda: blank('c05__3', 'c05x', ([(621, 245), (641, 246), (640, 260), (622, 258)], (616, 252))), 'd16x': plate,
       'd15x': lambda: blank('d15__3', 'd15x', ([(573, 1030), (602, 1026), (608, 1050), (612, 1068), (584, 1106), (574, 1062), (571, 1045)], (592, 1021)), ([(610, 1062), (617, 1094), (613, 1105.5), (602, 1110), (590, 1112.5), (584.2, 1105.6)], (586, 1115))),
       'g16x': lambda: blank('g16b__4', 'g16x', ([(299, 243), (328, 243), (326, 257), (299, 256)], (312, 262))), 'b05x': brass, 'b04z': cave, 'a10x': legs, 'e01x': lambda: save(bow(take('e01b__1'), 821, 140, 27), 'e01x'),
       's1x': lambda: sheet('s1x', [('s1__1', .025, .478, .02, .98, 112, 330, .47, 2.5), ('s1__1', .505, .985, .012, .972, 252, 862, .47, -3)]),
       's2x': lambda: sheet('s2x', [('s2__2', 0, .492, .005, .985, 184, 600, .84, 1.2)]),
       's3x': lambda: sheet('s3x', [('s3__2', .02, .455, .03, .965, 112, 330, .48, 2), ('s3__2', .565, .985, .03, .965, 254, 862, .48, -2.5)]),
       's5x': lambda: sheet('s5x', [('s5__1', .006, .49, .02, .96, 112, 330, .47, -2.5), ('s5__1', .51, .99, .02, .96, 252, 862, .47, 2.5)]),
       's6x': lambda: sheet('s6x', [('s6__2', .0, .49, .005, .985, 184, 600, .84, -1.2)]),
       's8x': lambda: sheet('s8x', [('s8__1', .505, .99, .01, .985, 184, 600, .84, 1.2)])}
for k in ONLY or JOB: JOB[k]()
