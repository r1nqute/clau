"""하늘에 문양 43개를 그려 넣는다. 그림 AI 는 같은 무늬를 두 번 그리지 못하므로, 하늘만 골라내 어둡게 하고 그 위에 수식으로 만든 문양을 얹는다.
pack.py 가 손질에 sky 가 적힌 그림에서 부른다. 어디에 어떻게 얹을지는 sky.json 에 그림마다 적는다.

  p      [[x,y],[x,y],[x,y]]  문양이 늘어서는 곡선(2차 베지에). 0~1 은 그림의 가로와 세로
  s      [처음, 끝]            문양 크기(그림 가로에 대한 비율). 지평선에서 멀어질수록 고르게 커진다
  gap    문양 사이(크기의 몇 배, 1.12)      flat  길이 방향으로 눌러 보이는 정도(1)      i0  첫 문양 번호(0)
  seed   [[x,y],…]            하늘인 자리. 여기서 번져 나가며 하늘을 고른다      tol  번지는 정도(3)
  box    [[x0,y0,x1,y1],…]    이 네모 안에서만 하늘을 고른다
  dim    0~1                   하늘을 어둡게(0.55)      tint  어두운 하늘의 색      paint [위, 아래] 하늘을 새 색으로 칠한다
  fade   [y0, y1]              어둡게 하는 정도를 y0 부터 y1 까지 서서히 줄인다(지평선의 빛을 남긴다)
  op, glow                     문양의 진하기(0.95)와 빛(1)      free  하늘 밖에도 그린다"""
import json, os, re
import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
_G = None


def glyphs():
    global _G
    if _G is None:
        s = open(os.path.join(HERE, '../../works/oyeok/glyphs.js'), encoding='utf8').read(); a = json.loads(re.search(r'TOON\.glyphs=(\[.*?\]);', s, re.S)[1])
        _G = [[np.array([[float(v) for v in q.split()] for q in c.strip('Z').split('L')]) for c in g.split('M') if c] for g in a]
    return _G


def rgb(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def area(im, o):
    """하늘인 곳을 1, 아닌 곳을 0 으로"""
    h, w = im.shape[:2]; k = 1000 / max(h, w); small = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); H, W = small.shape[:2]
    m = np.zeros((H + 2, W + 2), np.uint8)
    if o.get('box'):
        m[:] = 1
        for x0, y0, x1, y1 in o['box']: m[1 + int(y0 * H):1 + int(y1 * H), 1 + int(x0 * W):1 + int(x1 * W)] = 0
    wall = m.copy(); t = o.get('tol', 3)
    for x, y in o['seed']:
        cv2.floodFill(small.copy(), m, (min(W - 1, int(x * W)), min(H - 1, int(y * H))), 0, (t,) * 3, (t,) * 3, 4 | cv2.FLOODFILL_MASK_ONLY | (2 << 8))
    a = ((m == 2) & (wall == 0)).astype(np.uint8)[1:-1, 1:-1]
    a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    a = cv2.resize(a * 255, (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
    return np.clip((cv2.GaussianBlur(a, (0, 0), max(.8, .7 / k)) - .25) * 1.7, 0, 1)


def line(w, h, o):
    """곡선 위에 문양을 놓을 자리: (번호, x, y, 크기, 기울기)"""
    P = np.array(o['p'], float) * [w, h]; t = np.linspace(0, 1, 600)[:, None]; C = (1 - t) ** 2 * P[0] + 2 * t * (1 - t) * P[1] + t ** 2 * P[2]
    L = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; s0, s1 = [v * w for v in o['s']]; out, u, i = [], 0, o.get('i0', 0)
    while u <= L[-1] and i < 43:
        f = u / L[-1]; z = s0 + (s1 - s0) * f; j = min(598, int(np.searchsorted(L, u))); d = C[j + 1] - C[j]
        out.append((i, *C[j], z, np.arctan2(d[1], d[0]))); u += z * o.get('gap', 1.12) * o.get('flat', 1); i += 1
    return out


def paint(pil, o):
    im = np.array(pil.convert('RGB')); h, w = im.shape[:2]; a = im.astype(np.float32); m = area(im, o)
    if o.get('paint'):
        c0, c1 = map(rgb, o['paint']); t = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]; a = a * (1 - m[..., None]) + (c0 * (1 - t) + c1 * t) * m[..., None]
    dim = o.get('dim', .55) * m; tint = rgb(o.get('tint', '#4d6fa8')) / 255
    if o.get('fade'): y0, y1 = o['fade']; t = np.clip((y1 - np.linspace(0, 1, h, dtype=np.float32)) / (y1 - y0), 0, 1)[:, None]; dim = dim * t * t * (3 - 2 * t)
    dim = dim[..., None]; a = a * (1 - dim) + a * tint * dim
    q = 4 if w < 1500 else 2; lay = np.zeros((h, w), np.float32); shade = np.zeros((h, w), np.float32); near = np.zeros((h, w), np.float32); far = np.zeros((h, w), np.float32)
    for i, x, y, z, r in line(w, h, o):
        k = z / 200 * 1.05; R = int(z * 1.6) + 4; x0, y0 = int(x) - R, int(y) - R
        if x0 > w or y0 > h or x0 + 2 * R < 0 or y0 + 2 * R < 0: continue
        c, n = np.cos(r), np.sin(r); T = np.zeros((2 * R * q, 2 * R * q), np.uint8); ps = []
        for c_ in glyphs()[i]:
            g = (c_ - 100) * k * [o.get('flat', 1), 1]; g = np.c_[g[:, 0] * c - g[:, 1] * n, g[:, 0] * n + g[:, 1] * c]; ps.append(np.round((g + [x - x0, y - y0]) * q * 16).astype(np.int32))
        if i == 4: cv2.fillPoly(T, ps, 255, cv2.LINE_AA, 4)
        else:
            for p in ps: cv2.fillPoly(T, [p], 255, cv2.LINE_AA, 4)
        T = cv2.resize(T, (2 * R, 2 * R), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        yy = np.linspace(-R / z, R / z, 2 * R, dtype=np.float32)[:, None]; S = T * np.clip(.5 + yy, 0, 1)
        N = cv2.GaussianBlur(T, (0, 0), max(.8, z * .045)); F = cv2.GaussianBlur(T, (0, 0), max(1.5, z * .2))
        X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(w, x0 + 2 * R), min(h, y0 + 2 * R)
        if X1 <= X0 or Y1 <= Y0: continue
        cut = lambda A: A[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
        for A, B in ((lay, T), (shade, S), (near, N), (far, F)): A[Y0:Y1, X0:X1] = np.maximum(A[Y0:Y1, X0:X1], cut(B))
    v = np.ones_like(m) if o.get('free') else m; g = o.get('glow', 1); op = o.get('op', .95)
    halo = np.clip(near * .55 + far * .75, 0, 1) * v * g * op; a = a + (255 - a) * (rgb('#a9cdf2') / 255) * (halo * .75)[..., None]
    f = np.where(lay > .01, shade / np.maximum(lay, .01), 0)[..., None]; ink = rgb('#ffffff') * (1 - f) + rgb('#b9d3ee') * f; k = (lay * v * op)[..., None]; a = a * (1 - k) + ink * k
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def table(): return json.load(open(os.path.join(HERE, 'sky.json'), encoding='utf8'))
