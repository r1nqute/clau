"""붓으로 그린 적 셋: 침묵의 왕, 메아리, 지우개 수도사. 움직일 부분은 층을 나눠 그린다."""
import sys, json
import numpy as np
from ink import *


def oval(cx, cy, rx, ry, n=28, a0=0, a1=2 * np.pi):
    return [(cx + rx * np.cos(a), cy + ry * np.sin(a)) for a in np.linspace(a0, a1, n, endpoint=a1 - a0 < 6.2)]


def pen(I, pts, w, ink=1.2, **k):
    """이목구비와 손을 그리는 마른 데 없는 가는 선"""
    I.brush(pts, w, **{**dict(ink=ink, dry=0, end=.08, taper=(.12, .30), rough=.05, streak=.3, edge=.15, fade=.05), **k})


def finger(I, P, w, line=3.4, cut=None, nail=False):
    """손가락 하나: 흰 살을 비우고 테두리를 긋는다. P: 뿌리에서 끝까지"""
    C = curve([(p[0], p[1], p[2] if len(p) > 2 else 1) for p in P], 3)
    d = np.gradient(C[:, :2], axis=0); d /= np.maximum(1e-6, np.hypot(d[:, 0], d[:, 1]))[:, None]
    n = np.stack([-d[:, 1], d[:, 0]], 1)
    t = np.linspace(0, 1, len(C))
    r = w / 2 * C[:, 2]
    A, B = C[:, :2] + n * r[:, None], C[:, :2] - n * r[:, None]
    e, u = C[-1, :2], d[-1]
    a0 = np.arctan2(n[-1][1], n[-1][0])
    cap = [(e[0] + r[-1] * np.cos(a0 - s) , e[1] + r[-1] * np.sin(a0 - s)) for s in np.linspace(0, np.pi, 9)]
    edge = [tuple(p) for p in A] + cap + [tuple(p) for p in B[::-1]]
    I.fill(edge, ink=.05, edge=1.2, grain=.3, erase=1, soft=.5)
    I.brush(edge[::3] + [edge[-1]], line, ink=1.3, dry=0, end=.05, taper=(.05, .05), rough=.05, fade=0)
    if nail:
        m = C[-1] - 0; q = C[-6]
        I.brush([(q[0] - n[-1][0] * r[-1] * .5, q[1] - n[-1][1] * r[-1] * .5), (e[0] + u[0] * r[-1] * .35, e[1] + u[1] * r[-1] * .35), (q[0] + n[-1][0] * r[-1] * .5, q[1] + n[-1][1] * r[-1] * .5)], line * .6, ink=.9, dry=0, end=.05)


def king(scale=1.0, layer='body'):
    W, H = 1400, 1500
    I = Ink(W, H, scale, seed=91); r = np.random.default_rng(91)
    cx = 700
    if layer == 'body':
        # ── 옷: 큰 붓을 어깨에서 바닥까지 쓸어내린다 ──
        C = lambda P: [(x, y) for x, y, _ in curve(P, 8)]
        left = [(650, 516), (590, 548), (486, 580), (392, 620), (330, 700), (284, 840), (236, 1010), (170, 1180), (104, 1330), (70, 1430)]
        robe = C(left) + C([(2 * cx - x, y) for x, y in left])[::-1]
        I.fill(robe, ink=1.3, edge=.05, flow=.22, soft=2.5, grad=((0, 760), (0, 1420), 1.0, 0, 1.15))
        yy, xx = np.mgrid[0:I.H, 0:I.W].astype(np.float32)
        nn = fbm(I.D.shape, 60 * I.k, 17, 4)
        I.D *= 1 - smooth(1090 * I.k, 1400 * I.k, yy + (nn - .5) * 300 * I.k)
        for s in (-1, 1):
            X = lambda x: cx + s * (x - cx)
            for pts, w in (([(712, 552), (900, 594), (1010, 668), (1080, 860), (1150, 1090), (1246, 1290), (1318, 1452)], 128),
                           ([(716, 570), (880, 650), (980, 860), (1052, 1130), (1150, 1400), (1176, 1478)], 165),
                           ([(712, 600), (820, 770), (890, 1030), (960, 1290), (1010, 1490)], 175),
                           ([(706, 640), (752, 860), (790, 1120), (826, 1330), (846, 1492)], 160)):
                I.brush([(X(x + r.normal(0, 6)), y + r.normal(0, 8)) for x, y in pts], w, ink=1.35, dry=.0, end=1.22, taper=(.03, .06), rough=.10, streak=.85, fade=.12)
        for _ in range(30):                      # 옷자락 끝으로 갈라지는 붓털
            x = r.uniform(190, 1210); t = (x - cx) / 520
            I.brush([(x, 1010 + r.uniform(-90, 60)), (x + t * 46, 1210), (x + t * 118 + r.normal(0, 8), 1400 + r.uniform(-60, 86))], r.uniform(9, 30), ink=1.15, dry=.25, end=1.2, streak=.95, rough=.2, taper=(.4, .2))
        # 비워 둔 옷주름: 소매와 몸판이 갈라지는 자리
        for pts, w in (([(604, 640), (560, 860), (506, 1120), (430, 1400)], 5), ([(796, 640), (846, 860), (900, 1130), (978, 1420)], 5),
                       ([(700, 720), (694, 980), (704, 1260), (698, 1450)], 4), ([(958, 640), (1000, 800), (1034, 960), (1052, 1080)], 6),
                       ([(1052, 1200), (1090, 1300), (1130, 1420)], 5), ([(1010, 700), (1070, 900), (1134, 1050), (1196, 1160)], 4),
                       ([(394, 700), (352, 900), (276, 1110), (180, 1360)], 5), ([(452, 660), (410, 860), (352, 1100), (280, 1380)], 6),
                       ([(860, 1010), (890, 1210), (926, 1420)], 3.4), ([(540, 1040), (508, 1240), (470, 1420)], 3.4)):
            I.brush([(x + r.normal(0, 4), y) for x, y in pts], w, ink=1, dry=.16, end=.6, taper=(.1, .4), lift=.92)
        # 깃: 흰 동정과 겹친 옷깃
        for s in (-1, 1):
            X = lambda x: cx + s * (x - cx)
            I.fill([(X(652), 500), (X(676), 500), (X(712), 640), (X(694), 676)], ink=.04, edge=.8, erase=1, soft=.6)
            pen(I, [(X(652), 500), (X(668), 590), (X(696), 676)], 4)
            I.brush([(X(630), 520), (X(650), 612), (X(688), 716)], 3.6, ink=1, dry=.1, end=.4, lift=.9)
        # 가슴의 둥근 보: 글자가 있어야 할 자리가 비었다
        for rr, w, l in ((92, 7, .95), (76, 3, .8)):
            I.brush([(cx + rr * np.cos(a), 872 + rr * np.sin(a)) for a in np.linspace(-1.6, 4.8, 40)], w, ink=1, dry=.12, end=.45, taper=(.02, .06), lift=l)
        I.brush([(cx + 34, 838), (cx - 34, 906)], 6, ink=1, dry=.2, end=.6, lift=.8)
        # ── 늘어뜨린 팔: 소매 끝에서 긴 손가락이 나온다 ──
        I.fill([(1024, 1066), (1176, 1040), (1206, 1116), (1056, 1150)], ink=1.7, edge=0, smooth_edge=True, soft=2)
        I.fill([(1068, 1110), (1160, 1096), (1158, 1176), (1138, 1200), (1090, 1204), (1072, 1176)], ink=.10, edge=.9, erase=1, soft=.6, smooth_edge=True)
        finger(I, [(1074, 1150, 1.15), (1052, 1196, 1.0), (1044, 1246, .60)], 22, 3.4, nail=True)
        for x, y, ln_, a, b in ((1150, 1180, 142, .10, .26), (1130, 1192, 172, .02, .12), (1108, 1194, 176, -.05, .02), (1087, 1188, 156, -.10, -.12)):
            finger(I, [(x, y - 8, 1.1), (x + a * ln_ * .5, y + ln_ * .45, 1.02), (x + b * ln_ * .5, y + ln_ * .78, .86), (x + b * ln_ * .42, y + ln_, .5)], 21, 3.2, nail=True)
            pen(I, [(x + a * ln_ * .5 - 8, y + ln_ * .42), (x + a * ln_ * .5 + 7, y + ln_ * .43)], 1.8, .7)
        I.brush([(1018, 1078), (1108, 1112), (1206, 1052)], 34, ink=1.6, dry=0, end=.25)
        I.brush([(1016, 1098), (1106, 1132), (1212, 1070)], 4.5, ink=1, dry=.06, end=.4, lift=.95)
        # ── 머리 ──
        for s in (-1, 1):                         # 옆머리
            X = lambda x: cx + s * (x - cx)
            I.brush([(X(772), 290), (X(796), 390), (X(790), 500), (X(812), 596)], 46, ink=1.4, dry=.02, end=.6, taper=(.05, .3))
        face = [(700, 262), (760, 276), (787, 330), (786, 402), (765, 464), (731, 506), (700, 518), (669, 506), (635, 464), (614, 402), (613, 330), (640, 276)]
        I.fill(face, ink=.03, edge=.6, erase=1, soft=.6, smooth_edge=True)
        I.fill(face, ink=.46, edge=0, soft=5, smooth_edge=True, grad=((0, 268), (0, 384), 1, 0, .8))
        for s in (-1, 1):
            X = lambda x: cx + s * (x - cx)
            I.fill([(X(790), 330), (X(766), 372), (X(752), 440), (X(728), 504), (X(766), 470), (X(792), 400)], ink=.26, edge=0, soft=6, smooth_edge=True)
            I.fill(oval(X(742), 388, 34, 19), ink=.42, edge=0, soft=7)
            pen(I, [(X(716), 391, .5), (X(740), 400, 1.1), (X(764), 389, 1), (X(776), 379, .4)], 8, 1.7)
            pen(I, [(X(722), 384, .4), (X(744), 389, .8), (X(762), 380, .5)], 3, .8)
            I.brush([(X(714), 361, .8), (X(742), 346, 1.1), (X(773), 352, .4)], 12, ink=.9, dry=.12, end=.6, taper=(.1, .4))
        pen(I, [(706, 366, .4), (710, 410, .8), (713, 436, 1)], 2.6, .7)
        pen(I, [(686, 441, .5), (700, 448, 1), (714, 441, .5)], 4, 1.0)
        pen(I, [(614, 330), (612, 400), (634, 464), (668, 507), (700, 519), (732, 507), (766, 464), (788, 400), (786, 330)], 5, 1.4, taper=(.02, .02))
        # ── 면류관 ──
        I.fill([(604, 212), (796, 212), (786, 286), (700, 300), (614, 286)], ink=1.7, edge=.1, erase=.6, smooth_edge=False, soft=1.2)
        I.brush([(606, 288), (700, 306), (794, 288)], 15, ink=1.6, dry=.02, end=.1, taper=(.03, .03))
        for y in (230, 252):
            I.brush([(616, y), (700, y + 11), (784, y)], 3, ink=1, dry=.1, end=.3, lift=.85)
        I.brush([(560, 262), (700, 268), (840, 262)], 7, ink=1.5, taper=(.05, .05), dry=0, end=.1)   # 비녀
        I.dot(556, 262, 9, 1.6); I.dot(844, 262, 9, 1.6)
        I.fill([(522, 150), (878, 150), (914, 206), (486, 206)], ink=1.65, edge=.1, erase=.9, soft=.8, wob=.6)
        I.brush([(482, 208), (590, 216), (700, 219), (810, 216), (918, 208)], 22, ink=1.75, dry=.02, end=.10, taper=(.01, .01), rough=.08)
        I.brush([(520, 148), (700, 144), (880, 148)], 6, ink=1.3, dry=.10, end=.3, taper=(.02, .02))
        for y0, x0, x1 in ((162, 520, 880), (190, 502, 898)):
            I.brush([(x0, y0), (700, y0 + 3), (x1, y0)], 2.6, ink=1, dry=.1, end=.3, lift=.8)
        for x in np.linspace(500, 900, 11):
            I.dot(x, 222 + 6 * (1 - ((x - 700) / 200) ** 2), 5, 1.7)
        # 갓끈
        for s in (-1, 1):
            X = lambda x: cx + s * (x - cx)
            pen(I, [(X(842), 268), (X(848), 380), (X(836), 520), (X(826), 640)], 4.4, 1.5)
            I.dot(X(826), 650, 11, 1.6)
            for d in (-7, 0, 7):
                pen(I, [(X(826) + d * .4, 656), (X(826) + d, 712)], 3, 1.4)
        for x in np.linspace(120, 1280, 40):
            I.dot(x + r.normal(0, 16), 1440 + r.normal(0, 26), 1 + 7 * r.random() ** 4, 1.2)
        I.feather(2.4, .5)
        return I
    if layer == 'hand':
        # ── 쉿: 소매째 들어 올린 손 ──
        I.brush([(372, 700), (404, 860), (470, 968), (540, 946)], 170, ink=1.5, dry=0, end=.05, taper=(.1, .1), fade=0)
        I.brush([(452, 958), (548, 850), (628, 730), (662, 664)], 150, ink=1.55, dry=0, end=.12, taper=(.05, .02), fade=0)
        for x0, y0, x1, y1, w in ((560, 850, 520, 1190, 90), (604, 790, 596, 1130, 70), (500, 920, 440, 1210, 90), (640, 730, 654, 980, 48)):
            I.brush([(x0, y0), ((x0 + x1) / 2 - 6, (y0 + y1) / 2), (x1, y1)], w, ink=1.5, dry=0, end=.72, taper=(.05, .2), streak=.85)
        for pts in ([(470, 930), (560, 820), (626, 716)], [(600, 830), (586, 960), (584, 1100)], [(530, 900), (504, 1040), (470, 1170)], [(646, 748), (640, 850), (648, 950)]):
            I.brush(pts, 4.6, ink=1, dry=.12, end=.5, taper=(.1, .35), lift=.92)
        I.fill([(604, 676), (640, 640), (724, 668), (716, 712), (664, 742)], ink=1.75, edge=0, soft=2, smooth_edge=True)
        # 손목과 주먹
        I.fill([(640, 694), (650, 622), (664, 566), (706, 548), (752, 566), (764, 612), (748, 660), (716, 706)], ink=.05, edge=.8, erase=1, soft=.6, smooth_edge=True)
        finger(I, [(684, 604, 1.12), (690, 540, 1.0), (697, 486, .92), (703, 436, .66)], 30, 3.8)     # 세운 집게손가락
        pen(I, [(676, 505), (690, 509), (704, 505)], 2.2, .8); pen(I, [(684, 459), (697, 462), (708, 458)], 2, .7)
        for i, (x, y, l) in enumerate(((742, 572, 56), (752, 602, 62), (746, 632, 56))):              # 접은 손가락 셋
            finger(I, [(x + 12, y - 4, 1.0), (x - 8, y + 2, 1.08), (x - l * .62, y + 7, .92)], 30, 3.4)
        finger(I, [(660, 672, 1.2), (672, 636, 1.1), (704, 606, .9), (724, 594, .66)], 29, 3.6, nail=True)  # 엄지
        pen(I, [(650, 700), (648, 652), (658, 604), (668, 574)], 4, 1.4)
        pen(I, [(762, 640), (748, 672), (724, 706)], 4, 1.4)
        I.brush([(596, 690), (654, 712), (730, 716)], 22, ink=1.7, dry=0, end=.15)
        I.brush([(592, 704), (654, 727), (738, 728)], 4, ink=1, dry=.08, end=.4, lift=.95)
        I.feather(2.2, .4)
        return I


def palm(scale=1.0, layer='palm'):
    """화면을 덮는 왕의 손바닥"""
    I = Ink(1100, 1200, scale, seed=97); r = np.random.default_rng(97)
    I.fill([(330, -40), (790, -40), (800, 150), (764, 250), (560, 300), (360, 250), (318, 150)], ink=1.4, edge=.1, flow=.2, soft=3, smooth_edge=False)
    for x0, x1, w in ((420, 372, 130), (500, 474, 150), (620, 646, 150), (690, 746, 130)):
        I.brush([(x0, -60), ((x0 + x1) / 2 + r.normal(0, 8), 110), (x1, 262)], w, ink=1.4, dry=.04, end=.4, taper=(.01, .3), streak=.8, fade=0)
    for pts in ([(470, -20), (446, 130), (400, 290)], [(610, -20), (640, 140), (700, 300)], [(545, 0), (552, 150), (548, 300)]):
        I.brush(pts, 7, ink=1, dry=.12, end=.6, taper=(.05, .4), lift=.92)
    P = [(430, 250), (690, 250), (742, 380), (752, 520), (722, 640), (640, 690), (540, 700), (440, 676), (384, 600), (372, 470), (392, 350)]
    I.fill(P, ink=.10, edge=1.0, erase=1, soft=.8, smooth_edge=True)
    for (x, y), a, l, w in (((432, 620), 1.86, 400, 78), ((520, 660), 1.66, 480, 82), ((616, 660), 1.47, 476, 80), ((706, 610), 1.27, 386, 72)):
        p = lambda t, d=0: (x + np.cos(a + d) * l * t, y + np.sin(a + d) * l * t)
        finger(I, [(*p(0), 1.08), (*p(.34), 1.0), (*p(.68, -.03 * np.sign(a - 1.57)), .92), (*p(1, -.05 * np.sign(a - 1.57)), .52)], w, 8, nail=False)
        for t in (.36, .68):
            q = p(t); n = (-np.sin(a), np.cos(a))
            for d in (-7, 6):
                pen(I, [(q[0] + n[0] * w * .33 + np.cos(a) * d, q[1] + n[1] * w * .33 + np.sin(a) * d), (q[0] - n[0] * w * .33 + np.cos(a) * d, q[1] - n[1] * w * .33 + np.sin(a) * d)], 4, .7)
    finger(I, [(424, 420, 1.3), (330, 500, 1.1), (262, 600, .95), (222, 706, .55)], 84, 8)
    I.fill([(440, 380), (690, 380), (700, 640), (560, 674), (440, 640)], ink=.05, edge=0, erase=.92, soft=16, smooth_edge=True)
    pen(I, [(398, 330), (378, 440), (372, 470)], 8, 1.3); pen(I, [(692, 256), (744, 382), (754, 520), (742, 600)], 8, 1.4)
    pen(I, [(452, 330), (482, 420), (478, 530), (440, 630)], 6, 1.0)     # 손금
    pen(I, [(452, 600), (560, 606), (660, 566), (722, 500)], 6, 1.0)
    I.fill([(690, 300), (744, 400), (750, 540), (720, 640), (690, 560), (704, 420)], ink=.30, edge=0, soft=14, smooth_edge=True)
    # 손바닥 한가운데 입 없는 자리: 먹으로 막은 동그라미
    I.brush([(560 + 62 * np.cos(a), 480 + 62 * np.sin(a)) for a in np.linspace(-1.2, 4.9, 30)], 16, ink=1.4, dry=.1, end=.7, taper=(.02, .1), streak=.8)
    for pts in ([(372, 236), (556, 292), (752, 232)],):
        I.brush(pts, 62, ink=1.6, dry=0, end=.3); I.brush([(x, y + 40) for x, y in pts], 8, ink=1, dry=.08, end=.4, lift=.95)
    I.feather(3, .4)
    return I


def dome(P, r, amp=9):
    """바위 봉우리의 윤곽: 매끈한 곡선에 모난 턱을 넣는다"""
    C = curve(P, 6)
    n = len(C)
    f = lambda sg, m: (lambda q: q / (np.abs(q).max() + 1e-9) * m)(ndi.gaussian_filter1d(r.standard_normal(n), sg))
    d = np.gradient(C[:, :2], axis=0); d /= np.hypot(d[:, 0], d[:, 1])[:, None] + 1e-9
    off = f(3, amp * .45) + f(11, amp)
    return [(C[i, 0] - d[i, 1] * off[i], C[i, 1] + d[i, 0] * off[i]) for i in range(n)]


def grove(I, x, y, s, r, n=9, ink=1.1):
    """멀리 보이는 솔숲: 기둥 하나에 가로 점을 겹쳐 찍는다"""
    for j in range(n):
        px = x + r.normal(0, 34) * s; py = y + r.uniform(-8, 8) * s
        h = r.uniform(34, 62) * s
        I.brush([(px, py), (px + r.normal(0, 3), py - h)], 3.2 * s, ink=ink, dry=.05, end=.2)
        for q in range(6):
            t = .32 + .68 * q / 5; w = (1.15 - t) * 30 * s + 6
            I.brush([(px - w * r.uniform(.4, .6), py - h * t + r.normal(0, 1)), (px, py - h * t - 3 * s), (px + w * r.uniform(.4, .6), py - h * t + r.normal(0, 1))], 7.5 * s, ink=ink * r.uniform(.75, 1.1), dry=.10, end=.35, taper=(.15, .3))


def echo(scale=1.0, layer='body'):
    W, Ht = 1500, 1300
    I = Ink(W, Ht, scale, seed=83); r = np.random.default_rng(83)
    k = I.k
    yy, xx = np.mgrid[0:I.H, 0:I.W].astype(np.float32); x, y = xx / k, yy / k
    head = [(296, 1230), (352, 1010), (392, 800), (430, 610), (500, 420), (606, 262), (742, 196), (884, 252), (1000, 410), (1070, 600), (1112, 800), (1150, 1010), (1210, 1230)]
    if layer == 'ridge':
        P = dome(head, np.random.default_rng(7), 10)
        I.fill(P, ink=.55, edge=0, flow=.5, soft=1, grad=((0, 200), (0, 640), 1, 0, .6))
        cut = 1 - smooth(20, 260, ndi.distance_transform_edt(np.asarray(I.shape(P, closed=False)) > .5) / k)
        I.D *= cut.astype(np.float32)
        I.brush(P[::4], 8, ink=1.0, dry=.16, end=.35, rough=.25, taper=(.1, .1), fade=0)
        I.D *= 1 - smooth(860, 1200, y)
        I.feather(2.4, .5)
        return I

    def slab(P, wash, strokes, w, ink, cx, y0, y1, lines):
        """봉우리 하나: 옅게 깔고, 꼭대기에서 넓은 붓으로 쓸어내린다"""
        I.fill(P, ink=wash, edge=.3, flow=.5, erase=1, soft=.8, grad=((0, y0), (0, y1), 1.2, .2))
        M = I.shape(P, closed=False)
        X = np.array([p[0] for p in P]); Y = np.array([p[1] for p in P]); m = int(np.argmin(Y))
        def at(t, v):                            # t: -1(왼쪽 끝)~1(오른쪽 끝), v: 0(꼭대기)~1(밑)
            yv = y0 + (y1 - y0) * v
            lx = np.interp(yv, Y[:m + 1][::-1], X[:m + 1][::-1]); rx = np.interp(yv, Y[m:], X[m:])
            c = (lx + rx) / 2 * v + X[m] * (1 - v)
            return (c + (rx - lx) / 2 * t if t >= 0 else c + (rx - lx) / 2 * t, yv)
        for t, v0, v1, ww, ii, dd in strokes:
            q = [at(t * (.74 + .26 * min(1, v * 1.5)), v) for v in np.linspace(v0, v1, 6)]
            q = [(a + r.normal(0, 5), b_) for a, b_ in q]
            I.brush(q, w * ww, ink=ink * ii, dry=.06, end=dd, taper=(.12, .16), rough=.22, streak=.85, cut=M, fade=.2)
        for t, v0, v1, ww in lines:              # 바위가 갈라진 흰 틈
            q = [at(t * (.74 + .26 * min(1, v * 1.5)), v) for v in np.linspace(v0, v1, 6)]
            I.brush([(a + r.normal(0, 4), b_) for a, b_ in q], ww, ink=1, dry=.14, end=.6, taper=(.1, .4), lift=.9)
        I.brush(P[::4], 8, ink=1.35, dry=.10, end=.25, rough=.3, taper=(.06, .06), fade=0)
        return M, at

    # ── 뒤 봉우리 둘 ──
    Lh = dome([(20, 1240), (70, 1080), (120, 930), (196, 806), (282, 770), (372, 836), (440, 960), (500, 1240)], r, 9)
    Rh = dome([(1030, 1240), (1080, 950), (1148, 800), (1238, 716), (1330, 752), (1396, 880), (1440, 1060), (1486, 1240)], r, 9)
    for P, c, y0 in ((Lh, 280, 776), (Rh, 1240, 722)):
        slab(P, .30, [(t, .0, r.uniform(.55, .95), r.uniform(.7, 1.1), r.uniform(.55, .95), r.uniform(.7, 1.0)) for t in (-.86, -.6, -.34, -.1, .16, .42, .68, .9)], 60, .9, c, y0, 1230,
             [(t, .04, .8, 4) for t in (-.48, .04, .54)])
    I.D *= (1 - .8 * smooth(980, 1200, y)).astype(np.float32)

    # ── 얼굴 봉우리 ──
    P = dome(head, r, 8)
    M, at = slab(P, .13, [(-.97, .02, .98, 1.1, 1.25, .9), (.97, .02, .98, 1.15, 1.3, .9), (-.80, .0, .80, 1.05, 1.1, .95), (.80, .0, .84, 1.1, 1.2, .95),
                          (-.60, .0, .42, 1.0, 1.0, 1.0), (.60, .0, .46, 1.05, 1.1, 1.0), (-.40, .0, .25, .95, .95, .9), (.40, .0, .26, .95, 1.05, .9),
                          (-.20, .0, .20, .9, .8, .9), (.20, .0, .21, .9, 1.0, .9), (0, .0, .19, .7, .75, 1.0)], 84, 1.05, 750, 204, 1230,
                 [(-.88, .1, .9, 5), (.88, .1, .9, 5), (-.70, .06, .62, 5), (.70, .06, .6, 5), (-.5, .04, .3, 4), (.5, .04, .3, 4), (-.3, .02, .22, 4), (.3, .02, .22, 4), (-.1, .02, .18, 3.5), (.1, .02, .18, 3.5)])
    # 입에서 퍼지는 지층: 바위 결이 곧 울림이다
    mx, my, rx, ry = 750, 876, 96, 124
    for i in range(1, 12):
        q = 1 + .30 * i ** 1.08
        a = r.uniform(0, 6.28); end = a + 6.28
        n1 = np.interp(np.linspace(0, 24, 400), np.arange(25), np.r_[r.standard_normal(24), 0]); 
        while a < end:
            da = r.uniform(.5, 1.5)
            pts = []
            for t in np.linspace(a, min(end, a + da), 10):
                w = 1 + .035 * n1[int((t % 6.28) / 6.28 * 399)]
                pts.append((mx + rx * q * w * np.cos(t) * 1.06, my + ry * q * w * np.sin(t) * (.94 if np.sin(t) < 0 else .8)))
            ym = np.mean([p[1] for p in pts])
            up = np.clip((ym - 560) / 160, 0, 1)
            if up > .05:
                I.brush(pts, (25 - i * 1.3) * r.uniform(.7, 1.15), ink=(1.15 - .07 * i) * r.uniform(.75, 1.1) * up, dry=.14 + .03 * i, end=.55 + .03 * i, taper=(.15, .3), rough=.25, streak=.8, cut=M, fade=.2)
            a += da + r.uniform(.03, .16)
    # 눈썹 바위와 움푹한 눈: 바깥으로 처져 쓸쓸하다
    for s in (-1, 1):
        X = lambda v: 750 + s * v
        I.fill([(X(52), 500), (X(130), 486), (X(214), 520), (X(238), 590), (X(176), 640), (X(96), 622), (X(52), 566)], ink=.05, edge=0, erase=.9, soft=9, smooth_edge=True)
        I.fill([(X(66), 552), (X(120), 530), (X(186), 548), (X(222), 596), (X(170), 618), (X(108), 606)], ink=1.75, edge=.1, flow=.15, soft=3.4, wob=2, smooth_edge=True)
        I.brush([(X(34), 498), (X(110), 474), (X(196), 500), (X(262), 578)], 46, ink=1.35, dry=.05, end=.75, taper=(.08, .3), rough=.3, streak=.8)
        I.brush([(X(60), 530), (X(130), 512), (X(204), 538)], 5, ink=1, dry=.1, end=.5, lift=.85)
        I.fill(oval(X(136), 580, 13, 11), ink=0, erase=1, soft=1.2)
        I.D *= (1 - .45 * np.exp(-(((x - X(136)) / 34) ** 2 + ((y - 580) / 26) ** 2))).astype(np.float32)
        I.brush([(X(90), 634), (X(150), 648), (X(214), 628)], 7, ink=.7, dry=.2, end=.6)
    # 콧등: 가운데를 희게 남긴다
    I.fill([(728, 470), (772, 470), (790, 690), (750, 716), (710, 690)], ink=.02, edge=0, erase=.86, soft=7, smooth_edge=True)
    I.brush([(778, 500), (786, 600), (806, 688)], 26, ink=1.0, dry=.10, end=.6, rough=.25, streak=.8)
    I.brush([(722, 510), (716, 610), (700, 684)], 9, ink=.95, dry=.10, end=.5, rough=.2)
    I.brush([(696, 700), (724, 722), (750, 716), (780, 724), (808, 702)], 13, ink=1.25, dry=.05, end=.3)
    # 입
    mouth = [(mx + rx * np.cos(t) * (1 + .06 * np.sin(5 * t + 1)), my + ry * np.sin(t) * (1 + .05 * np.sin(4 * t))) for t in np.linspace(0, 6.28, 22, endpoint=False)]
    I.fill(mouth, ink=2.2, edge=.1, flow=.08, soft=2.6, wob=3, smooth_edge=True)
    # 솔숲
    from paint_rooms import pine
    for px, s, l in ((690, .72, -.25), (820, .86, .3), (560, .62, -.35), (948, .62, .3)):
        yt = np.interp(px, [q[0] for q in P], [q[1] for q in P]); pine(I, px, yt + 10, s, r, 1.25, l)
    for gx, gy, s in ((250, 1060, 1.0), (420, 1110, 1.15), (1090, 1104, 1.15), (1270, 1040, 1.0), (170, 1120, .9), (1370, 1110, .9)):
        grove(I, gx, gy, s, r, 10, 1.2)
    # 안개
    n = fbm(x.shape, 90 * k, 15, 4)
    fog = 1 - smooth(1050, 1220, y + (n - .5) * 200 - 40 * np.exp(-((x - 750) / 260) ** 2))
    I.D *= fog.astype(np.float32); I.C *= fog.astype(np.float32)
    side = smooth(10, 130, x) * smooth(1490, 1370, x)
    I.D *= side.astype(np.float32); I.C *= side.astype(np.float32)
    I.feather(2.4, .5)
    return I


def monk(scale=1.0, layer='body'):
    """지우개 수도사: 얼굴부터 지워져 가는 중이다"""
    W, H = 1100, 1400
    I = Ink(W, H, scale, seed=67); r = np.random.default_rng(67)
    k = I.k
    yy, xx = np.mgrid[0:I.H, 0:I.W].astype(np.float32); x, y = xx / k, yy / k
    B = lambda pts, w, ink=1.0, **q: I.brush(pts, w, **{**dict(ink=ink, dry=.06, end=.6, taper=(.06, .16), rough=.16, streak=.8, fade=.15), **q})
    if layer == 'body':
        # ── 장삼: 옅은 먹 덩어리 위에 큰 획 몇 개 ──
        robe = [(448, 520), (380, 552), (316, 640), (290, 800), (276, 980), (246, 1160), (222, 1290), (330, 1316), (470, 1300), (560, 1320), (690, 1300), (820, 1312), (900, 1286),
                (872, 1130), (842, 960), (830, 800), (800, 650), (736, 560), (660, 520)]
        I.fill(robe, ink=.34, edge=.35, flow=.5, erase=1, soft=1.2, smooth_edge=True, grad=((0, 540), (0, 1320), 1.15, .55))
        # 오른쪽(보는 쪽) 소매와 팔: 가슴 앞에 손을 세웠다
        for pts, w, ink in (([(452, 540), (376, 600), (330, 740), (306, 930), (268, 1130), (232, 1296)], 60, 1.15), ([(500, 640), (452, 820), (420, 1020), (380, 1300)], 52, .95),
                            ([(560, 720), (546, 920), (536, 1120), (520, 1310)], 48, .85), ([(672, 540), (764, 606), (822, 740), (850, 930), (872, 1110), (908, 1292)], 60, 1.2),
                            ([(640, 800), (668, 980), (690, 1140), (704, 1306)], 50, .9), ([(742, 860), (776, 1030), (800, 1180), (818, 1300)], 46, .9)):
            B([(a + r.normal(0, 5), b_) for a, b_ in pts], w, ink, end=.95)
        for pts, w in (([(410, 600), (372, 780), (344, 980), (306, 1220)], 5), ([(600, 760), (606, 960), (610, 1180)], 4), ([(716, 640), (782, 800), (812, 980), (846, 1200)], 5), ([(480, 900), (456, 1080), (430, 1260)], 4)):
            I.brush(pts, w, ink=1, dry=.15, end=.6, lift=.9, taper=(.1, .4))
        # 가사: 어깨에서 비스듬히 두른 조각천
        K = [(420, 560), (486, 520), (560, 610), (660, 730), (770, 850), (842, 930), (850, 1060), (800, 1096), (690, 1010), (570, 900), (470, 770), (412, 660)]
        I.fill(K, ink=.98, edge=.3, flow=.45, erase=.9, soft=1, smooth_edge=True)
        M = I.shape(K)
        for d in (0, 1, 2, 3):                    # 조각을 잇는 흰 솔기
            t = (d + .5) / 4
            I.brush([(424 + 66 * t, 640 - 100 * t), (500 + 74 * t, 770 - 130 * t), (640 + 84 * t, 930 - 160 * t), (800 + 50 * t, 1080 - 150 * t)], 4.2, ink=1, dry=.08, end=.35, lift=.9, cut=M, taper=(.02, .05))
        for j, t in enumerate(np.linspace(.06, .95, 9)):
            C = curve([(424, 640), (500, 770), (640, 930), (800, 1080)], 4); D = curve([(490, 540), (574, 640), (724, 770), (850, 930)], 4)
            a, b_ = C[int(t * (len(C) - 1))], D[int(t * (len(D) - 1))]
            I.brush([(a[0], a[1]), (b_[0], b_[1])], 4, ink=1, dry=.08, end=.3, lift=.88, cut=M, taper=(.02, .02))
        B(K + [K[0]], 7, 1.2, dry=.08, end=.3, streak=.5)
        # 목과 깃
        I.fill([(492, 446), (612, 446), (626, 520), (560, 640), (486, 520)], ink=.05, edge=.5, erase=1, soft=1, smooth_edge=True)
        B([(482, 500), (520, 580), (566, 668)], 26, 1.25, end=.3); B([(632, 496), (606, 580), (556, 676)], 26, 1.25, end=.3)
        # 얼굴: 문질러 지웠다
        F = [(452, 330), (650, 330), (654, 400), (630, 462), (590, 500), (552, 510), (512, 498), (474, 460), (454, 400)]
        I.fill(F, ink=.05, edge=.5, erase=1, soft=1, smooth_edge=True)
        I.fill([(440, 318), (664, 318), (660, 392), (556, 414), (446, 392)], ink=1.0, edge=0, soft=10, smooth_edge=True)
        pen(I, [(456, 396), (476, 460), (514, 500), (548, 510)], 5.5, 1.2)
        pen(I, [(652, 392), (642, 430)], 5, 1.0)
        I.brush([(652, 378), (672, 384), (668, 420), (650, 432)], 6, ink=1.1, dry=0, end=.1)          # 귀
        for q in range(7):                        # 지운 자국: 가로로 문지른 흰 결과 번진 먹때
            yq = 412 + q * 15 + r.normal(0, 3)
            I.brush([(476 + r.normal(0, 12), yq + 9), (560, yq), (704 + r.normal(0, 22), yq - 13)], 15, ink=1, dry=.18, end=.75, lift=.9, taper=(.1, .3), rough=.3)
        for q in range(5):
            yq = 422 + q * 19 + r.normal(0, 3)
            I.brush([(500 + r.normal(0, 14), yq + 7), (600, yq), (742 + r.normal(0, 26), yq - 14)], 10, ink=.30, dry=.40, end=.85, taper=(.2, .4), rough=.3, streak=.9)
        # 삿갓
        ax, ay, bx, by, rx, ry = 566, 78, 556, 330, 306, 66
        rim = [(bx + rx * np.cos(a), by + ry * np.sin(a)) for a in np.linspace(np.pi, 0, 30)]
        I.fill([(ax - 12, ay)] + rim + [(ax + 12, ay)], ink=.42, edge=.3, flow=.5, erase=1, soft=.8, grad=((330, 0), (860, 0), .55, 1.5))
        for a in np.linspace(np.pi * .985, np.pi * .015, 46):
            e = (bx + rx * .985 * np.cos(a), by + ry * .985 * np.sin(a)); m = ((ax + e[0]) / 2 + (e[0] - ax) * .05, (ay + e[1]) / 2 + 16)
            dk = .5 + .7 * smooth(300, 860, e[0])
            B([(ax + 10 * np.cos(a), ay + 8), m, e], r.uniform(7, 15), dk * r.uniform(.7, 1.15), dry=.20, end=.55, streak=.9, taper=(.02, .04))
        for t in (.36, .62, .84):
            B([(ax + (bx - ax) * t + rx * t * np.cos(a), ay + (by - ay) * t + ry * t * np.sin(a) * .95) for a in np.linspace(np.pi * .99, np.pi * .01, 16)], 5, 1.0, dry=.18, end=.45, taper=(.03, .03))
        B(rim, 15, 1.4, dry=.05, end=.25, taper=(.03, .03), rough=.2)
        I.fill(oval(ax, ay, 21, 13), ink=1.3, erase=1, soft=1)
        for sx in (-1, 1):
            pen(I, [(556 + sx * 104, 366), (556 + sx * 88, 440), (556 + sx * 30, 528)], 4, 1.2)
        # 염주
        C = curve([(476, 512), (478, 600), (516, 690), (566, 722), (616, 688), (648, 600), (646, 512)], 2)
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(C[:, :2], axis=0).T))]
        for t in np.arange(8, d[-1], 31):
            px, py = np.interp(t, d, C[:, 0]), np.interp(t, d, C[:, 1])
            I.dot(px, py, 16.5, 1.75, rough=.08); I.D *= (1 - .55 * np.exp(-(((x - px + 5) / 4) ** 2 + ((y - py + 6) / 3.4) ** 2))).astype(np.float32)
        I.dot(566, 762, 23, 1.75, rough=.06)
        for q in (-9, 0, 9):
            pen(I, [(566 + q * .5, 784), (566 + q, 812), (566 + q * 1.5, 850)], 4, 1.4)
        # 세운 손(반장)과 소매
        B([(800, 660), (820, 790), (790, 870), (736, 838)], 108, 1.05, dry=.02, end=.15, taper=(.1, .06), fade=0)
        for a, b_, w in (((800, 850), (840, 1060), 74), ((756, 860), (786, 1050), 56), ((840, 800), (884, 1010), 54)):
            B([a, ((a[0] + b_[0]) / 2 - 5, (a[1] + b_[1]) / 2), b_], w, 1.05, end=.95)
        for pts in ([(822, 720), (836, 830), (858, 980)], [(776, 868), (800, 960), (816, 1040)]):
            I.brush(pts, 5, ink=1, dry=.12, end=.6, lift=.9, taper=(.1, .4))
        I.fill([(690, 842), (684, 770), (696, 716), (742, 712), (762, 770), (758, 850)], ink=.05, edge=.8, erase=1, soft=.7, smooth_edge=True)
        for (a, b_, c, w) in (((750, 742), (756, 650), (752, 580), 21), ((732, 732), (736, 626), (734, 544), 22), ((713, 732), (714, 630), (714, 552), 22), ((696, 744), (693, 660), (694, 592), 20)):
            finger(I, [(*a, 1.05), (*b_, 1), (*c, .66)], w, 3.6, nail=False)
        finger(I, [(748, 806, 1.15), (764, 756, 1.0), (766, 706, .66)], 23, 3.6)
        pen(I, [(686, 740), (682, 790), (692, 846)], 4, 1.3)
        B([(676, 838), (720, 862), (776, 852)], 24, 1.35, dry=0, end=.2)
        # 발
        for fx in (420, 690):
            I.fill([(fx - 46, 1330), (fx - 40, 1300), (fx + 40, 1300), (fx + 56, 1334), (fx + 40, 1352), (fx - 34, 1352)], ink=.06, edge=.8, erase=1, soft=.8, smooth_edge=True)
            B([(fx - 50, 1350), (fx, 1359), (fx + 60, 1348)], 11, 1.3, end=.2)
            for q in (-24, 0, 24):
                pen(I, [(fx + q, 1306), (fx + q * 1.2, 1346)], 5, 1.0)
        # 아랫도리도 지워지고 있다: 비스듬히 문지른 흰 자국
        n = noise(x.shape, 18 * k, 8, (.6, 2.4))
        for q, (x0, y0, x1, y1, w) in enumerate(((720, 1290, 980, 1110, 74), (640, 1330, 960, 1190, 60), (760, 1190, 960, 1040, 44), (590, 1350, 760, 1290, 40))):
            I.brush([(x0, y0), ((x0 + x1) / 2 + 8, (y0 + y1) / 2 + 8), (x1, y1)], w, ink=1, dry=.10, end=.5, lift=.97, taper=(.1, .2), rough=.35, streak=.9)
        for q in range(8):
            x0, y0 = r.uniform(650, 800), r.uniform(1180, 1330)
            I.brush([(x0, y0), (x0 + 100, y0 - 58), (x0 + 200, y0 - 112)], r.uniform(6, 16), ink=.34, dry=.45, end=.9, streak=.9, rough=.3)
        for _ in range(46):                       # 지우개 가루
            cx_, cy_ = r.uniform(620, 1010), 1352 + r.normal(0, 17)
            a = r.uniform(-.5, .5); l = r.uniform(5, 15)
            I.brush([(cx_ - l, cy_ - a * l), (cx_, cy_ + 2), (cx_ + l, cy_ + a * l)], r.uniform(3, 7), ink=r.uniform(.5, 1.1), dry=0, end=.2, taper=(.3, .3))
        I.feather(2.2, .45)
        return I
    # ── 지팡이와 쥔 손 ──
    B([(196, 1360), (204, 1000), (196, 640), (190, 262)], 21, 1.15, dry=.10, end=.3, taper=(.02, .02), fade=0)
    I.brush([(189, 1330), (197, 1000), (189, 640), (184, 300)], 3.4, ink=1, dry=.2, end=.5, lift=.8)
    for yk in (1180, 930, 560, 420):
        B([(182, yk), (198, yk + 5), (214, yk - 2)], 8, 1.2, end=.2)
    # 지우개: 모서리가 닳아 둥글고 새까만 때가 탔다
    c, sn = np.cos(-.16), np.sin(-.16)
    R = lambda u, v: (196 + .86 * (u * c - v * sn), 200 + .86 * (u * sn + v * c))
    blk = [(-176, -58), (-160, -84), (40, -90), (160, -88), (178, -60), (180, 50), (160, 76), (-120, 84), (-168, 58), (-182, 0)]
    I.fill([R(*q) for q in blk], ink=.06, edge=.9, erase=1, soft=.8, smooth_edge=True)
    I.fill([R(*q) for q in [(-182, 0), (-176, -58), (-160, -84), (-92, -88), (-100, 84), (-150, 74)]], ink=.95, edge=.2, flow=.6, soft=9, smooth_edge=True)
    band = [(-62, -90), (120, -90), (120, 80), (-62, 84)]
    I.fill([R(*q) for q in band], ink=1.15, edge=.3, flow=.35, erase=.9, soft=.8)
    I.fill([R(*q) for q in [(-62, -44), (120, -44), (120, 36), (-62, 40)]], ink=.03, edge=.7, erase=1, soft=.6)   # 상표도 비었다
    B([R(*q) for q in blk] + [R(*blk[0])], 8.5, 1.35, dry=.05, end=.2, streak=.4, taper=(.02, .02), fade=0)
    for q in (-62, 120):
        B([R(q, -89), R(q, 82)], 6, 1.2, end=.2, dry=.05)
    for q in range(7):
        a = r.uniform(-168, -120); b_ = r.uniform(-40, 66)
        I.brush([R(a, b_), R(a + 44, b_ - 12)], 9, ink=.9, dry=.35, end=.8, streak=.9)
    for q in (-14, 0, 14):                         # 동여맨 끈
        B([R(-8 + q, 88), (190 + q * .5, 300), (204 + q * .4, 330)], 6, 1.2, end=.2, dry=.05)
    B([(176, 312), (196, 320), (218, 310)], 13, 1.4, dry=0, end=.1); B([(178, 330), (198, 338), (216, 328)], 11, 1.4, dry=0, end=.1)
    # 소매와 쥔 손
    B([(452, 640), (394, 700), (330, 748), (268, 772)], 118, 1.05, dry=.02, end=.12, taper=(.10, .03), fade=0)
    for a, b_, w in (((330, 770), (300, 1010), 76), ((390, 740), (384, 960), 60), ((286, 790), (250, 960), 48)):
        B([a, ((a[0] + b_[0]) / 2 - 7, (a[1] + b_[1]) / 2), b_], w, 1.05, end=.95)
    for pts in ([(440, 660), (368, 730), (286, 772)], [(350, 780), (334, 880), (322, 980)], [(300, 800), (276, 900)]):
        I.brush(pts, 5, ink=1, dry=.12, end=.6, lift=.9, taper=(.1, .4))
    I.fill([(262, 724), (284, 760), (276, 822), (240, 838), (206, 824), (190, 770), (206, 728)], ink=.05, edge=.8, erase=1, soft=.7, smooth_edge=True)
    for q, yq in enumerate((742, 768, 793, 816)):
        finger(I, [(252, yq + 2, 1.05), (212, yq - 3, 1.08), (178, yq + 5, .9)], 26, 3.6)
    finger(I, [(262, 736, 1.1), (222, 716, 1), (184, 716, .7)], 25, 3.6)
    B([(258, 716), (290, 766), (266, 840)], 26, 1.35, dry=0, end=.2)
    I.brush([(272, 712), (306, 766), (280, 846)], 5, ink=1, dry=.08, end=.4, lift=.95)
    I.feather(2.2, .4)
    return I


ALL = dict(king=[(king, 'body'), (king, 'hand')], palm=[(palm, 'palm')], echo=[(echo, 'ridge'), (echo, 'body')], monk=[(monk, 'body'), (monk, 'staff')])
if __name__ == '__main__':
    out, sc = sys.argv[1], float(sys.argv[2])
    for k in sys.argv[3:]:
        T = None
        for fn, layer in ALL[k]:
            I = fn(sc, layer)
            np.save(f'{out}/{k}_{layer}.npy', I.D)
            np.save(f'{out}/{k}_{layer}_c.npy', I.cover())
            T = I.D.copy() if T is None else I.over(T)
            last = I
        last.preview(D=T).save(f'{out}/{k}.png')
