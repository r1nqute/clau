"""말이 사라진 도시. 간판이 모두 비어 있다. 시작 화면과 지도 맨 아래에 깔린다."""
import sys
import numpy as np
from ink import *

W, H = 2000, 760


def paint(scale=1.0, seed=21):
    I = Ink(W, H, scale, seed=seed)
    rng = np.random.default_rng(seed)
    I.signs = []          # 빈 간판 자리(가로세로 비율로). 이기면 여기에 말이 돌아온다
    sign = lambda x, y, w, h, v: I.signs.append([round(x / W, 4), round(y / H, 4), round(w / W, 4), round(h / H, 4), v])
    J = lambda s=1.5: rng.normal(0, s)
    ln = lambda pts, w, ink=1.0, **k: I.brush(pts, w, **{**dict(dry=.08, end=.3, taper=(.03, .08), rough=.12, streak=.45, edge=.1, fade=.15), 'ink': ink, **k})

    # 먼 건물: 담묵 덩어리
    x = -40
    while x < W + 40:
        w = rng.uniform(70, 170); h = rng.uniform(120, 300)
        g = H - 150 - h
        I.fill([(x, g + J(4)), (x + w, g + J(4)), (x + w, H), (x, H)], ink=rng.uniform(.10, .19), edge=.35, grain=.3, soft=1.5, wob=1.2, grad=((0, g), (0, g + h), 1, .15))
        x += w * rng.uniform(.8, 1.25)

    def box(x, y, w, h, ink=.95, wash=.16, floors=None, signs=3):
        """건물 하나: 외곽선, 창, 빈 간판"""
        I.fill([(x, y), (x + w, y), (x + w, H), (x, H)], ink=wash, edge=.5, flow=.4, erase=.96, grad=((0, y), (0, H - 80), 1.1, .25))
        I.fill([(x + w * .78, y), (x + w, y), (x + w, H), (x + w * .78, H)], ink=wash * 1.2, edge=0, flow=.4, soft=1, grad=((0, y), (0, H - 60), 1, .1))
        ln([(x + J(1), H - 40), (x + J(1), y - 3)], 5, ink)
        ln([(x + w + J(1), y - 2), (x + w + J(1), H - 40)], 5.5, ink)
        ln([(x - 7, y + J(1)), (x + w + 8, y + J(1.5))], 8, ink * 1.15)
        nf = floors or max(2, int((H - 130 - y) / 78))
        fh = 78
        for f in range(nf):
            fy = y + 18 + f * fh
            if fy > H - 130:
                break
            # 간판: 글자가 있던 자리가 하얗게 비었다
            if f > 0 or signs > 2:
                sx, sw = x + w * .06, w * rng.uniform(.66, .86)
                if rng.random() < .82:
                    P = [(sx, fy + 42 + J(1)), (sx + sw, fy + 41 + J(1)), (sx + sw, fy + 66 + J(1)), (sx, fy + 67 + J(1))]
                    I.fill(P, ink=.03, edge=1.5, grain=.4, soft=.4, erase=1)
                    sign(sx, fy + 41, sw, 26, 0)
                    I.frame(P, 3.6, ink=ink, taper=(.02, .02), dry=.10, end=.2, rough=.12)
                    for bx in (sx + sw * .2, sx + sw * .8):
                        ln([(bx, fy + 41), (bx + 2, fy + 34)], 2, ink * .8)
            n = max(2, int(w / 40))
            for c in range(n):
                wx = x + w * (.08 + .84 * c / n); ww = w * .84 / n * .74
                dark = rng.random()
                Q = [(wx, fy + 6), (wx + ww, fy + 6), (wx + ww, fy + 32), (wx, fy + 32)]
                I.fill(Q, ink=.95 if dark < .28 else (.35 if dark < .6 else .08), edge=.2, grain=.4, flow=.4, soft=.5)
                I.frame(Q, 2.2, over=1, ink=ink * .85, taper=(.02, .02), dry=.08, end=.2)
                if rng.random() < .5:
                    ln([(wx + ww / 2, fy + 6), (wx + ww / 2, fy + 32)], 1.6, ink * .7)

    def vsign(x, y, w, h, ink=1.0):
        """세로로 튀어나온 간판. 비어 있다"""
        P = [(x, y), (x + w, y + J(1.5)), (x + w, y + h), (x, y + h + J(1.5))]
        I.fill(P, ink=.05, edge=1.2, grain=.4, soft=.4, erase=1)
        sign(x, y, w, h, 1)
        I.frame(P, 4.4, ink=ink, taper=(.02, .02), dry=.1, end=.2, rough=.12)
        ln([(x + w, y + h * .2), (x + w + 16, y + h * .2)], 3, ink)
        ln([(x + w, y + h * .8), (x + w + 16, y + h * .8)], 3, ink)

    def hanok(x, y, w, h, ink=1.15):
        """기와지붕"""
        E = [(x - w * .13, y + h * .92), (x + w * .1, y + h * 1.04), (x + w * .5, y + h * 1.09), (x + w * .9, y + h * 1.04), (x + w * 1.13, y + h * .92)]
        T = [(x + w * .2, y), (x + w * .5, y + 7), (x + w * .8, y)]
        I.fill([(x + w * .04, y + h * .9), (x + w * .96, y + h * .9), (x + w * .96, H), (x + w * .04, H)], ink=.32, edge=.2, grain=.4, flow=.4, soft=.8, erase=.97, grad=((0, y + h), (0, H - 90), 1.6, .1))
        I.fill([(p[0], p[1]) for p in curve(E, 6)] + [(p[0], p[1]) for p in curve(T, 6)][::-1], ink=.55, edge=.3, grain=.5, flow=.45, erase=.97)
        Ec, Tc = curve(E, 4), curve(T, 4)
        n = int(w / 13)
        for g in range(1, n):
            t = g / n
            a = Ec[int(t * (len(Ec) - 1))]; b = Tc[int(t * (len(Tc) - 1))]
            mid = ((a[0] + b[0]) / 2 + (a[0] - b[0]) * .05, (a[1] + b[1]) / 2 + h * .10)
            ln([(b[0], b[1]), mid, (a[0], a[1])], 4.2, ink * rng.uniform(.6, .95), dry=.2, end=.4, taper=(.06, .03), streak=.6)
            I.dot(a[0], a[1] + 3, 3.4, ink * 1.1)
        ln(E, 8, ink * 1.15, taper=(.03, .03), dry=.05, end=.14)
        ln([(T[0][0] - 9, T[0][1] - 7), T[0], T[1], T[2], (T[2][0] + 9, T[2][1] - 7)], 12, ink * 1.2, taper=(.04, .04), dry=.05, end=.12)
        for a, b in ((T[0], E[0]), (T[2], E[-1])):
            ln([a, ((a[0] * .5 + b[0] * .5), (a[1] + b[1]) / 2 + h * .10), (b[0], b[1] - 5)], 8, ink * 1.2, taper=(.03, .04), dry=.05, end=.14)
        for c in np.linspace(.08, .92, max(3, int(w / 70))):
            ln([(x + w * c, y + h * 1.0), (x + w * c, H - 70)], 6, ink * .9, end=.45)

    # 가운데 건물들
    for a in ((30, 292, 176, 0), (252, 350, 150, 0), (430, 262, 128, 0), (1330, 300, 150, 0), (1512, 236, 160, 0), (1700, 330, 190, 0), (1880, 280, 150, 0)):
        box(*a, ink=.72, wash=.13)
    vsign(404, 330, 34, 168, .8)
    vsign(1486, 300, 36, 190, .85)
    vsign(1690, 372, 30, 140, .8)
    I.D *= I.grad((0, 330), (0, 640), 1, .52)

    # 앞줄: 기와지붕과 낮은 가게들
    hanok(-60, 500, 330, 88)
    box(300, 470, 190, 0, ink=1.0, wash=.20)
    vsign(496, 430, 40, 150, 1.1)
    hanok(560, 560, 300, 78)
    box(1180, 520, 170, 0, ink=1.0, wash=.2)
    hanok(1370, 520, 330, 92)
    box(1745, 452, 200, 0, ink=1.05, wash=.22)
    vsign(1702, 440, 38, 150, 1.1)

    # 전봇대와 늘어진 전선
    poles = [(528, 300), (1160, 330), (1730, 286)]
    for x, y in poles:
        ln([(x, H), (x + 2, y)], 9, 1.2, dry=.08, end=.2, taper=(.01, .03))
        ln([(x - 36, y + 26), (x + 40, y + 24)], 6, 1.2)
        ln([(x - 26, y + 48), (x + 30, y + 46)], 5, 1.1)
        for d in (-32, -12, 14, 36):
            I.dot(x + d, y + 20, 3.4, 1.3)
    def wire(a, b, sag, w=1.7):
        pts = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, 9)]
        ln(pts, w, 1.0, dry=.06, end=.08, taper=(.01, .01), fade=0)
    for d, sg in ((-32, 40), (-12, 48), (14, 44), (36, 52)):
        wire((-20, 330 + d * .3), (528 + d, 320), sg)
        wire((528 + d, 320), (1160 + d, 350), sg * 1.5)
        wire((1160 + d, 350), (1730 + d, 306), sg * 1.4)
        wire((1730 + d, 306), (2030, 340 + d * .3), sg * .8)
    # 전선에 앉은 새 몇 마리: 말을 잃어 울지 않는다
    for x, y in ((760, 409), (792, 414), (902, 424), (1424, 398)):
        I.brush([(x - 9, y - 4, .6), (x, y - 9, 1.2), (x + 8, y - 13, .8)], 11, ink=1.3, dry=.02, end=.1)
        I.brush([(x - 8, y - 4), (x - 17, y + 4)], 4, ink=1.2)

    # 밑단 안개
    yy = np.mgrid[0:I.H, 0:I.W][0].astype(np.float32)
    n1 = fbm(I.D.shape, 80 * I.k, seed + 50, 4)
    I.D *= 1 - smooth(600 * I.k, 752 * I.k, yy + (n1 - .5) * 190 * I.k)
    I.feather(2, .5)
    return I



def pole(scale=1.0, seed=7):
    """도시를 거울처럼 이어 붙인 자리에 세우는 전봇대. 도시 그림과 높이가 같다"""
    I = Ink(170, H, scale, seed=seed); x, y = 85, 312
    ln = lambda pts, w, ink: I.brush(pts, w, dry=.08, end=.2, taper=(.01, .03), rough=.12, streak=.45, edge=.1, fade=.15, ink=ink)
    ln([(x, H), (x + 2, y)], 10, 1.25); ln([(x - 44, y + 24), (x + 46, y + 22)], 6.5, 1.2); ln([(x - 30, y + 48), (x + 34, y + 46)], 5, 1.1); ln([(x + 3, y + 92), (x + 26, y + 60)], 3, 1.0)
    for d in (-38, -14, 16, 40): I.dot(x + d, y + 17, 3.6, 1.3)
    I.fill([(x + 5, y + 96), (x + 27, y + 95), (x + 28, y + 140), (x + 6, y + 141)], ink=.75, edge=.4, grain=.4, soft=.5, erase=.9)
    yy = np.mgrid[0:I.H, 0:I.W][0].astype(np.float32)
    I.D *= 1 - smooth(600 * I.k, 752 * I.k, yy)
    return I


if __name__ == '__main__':
    out = sys.argv[1]
    I = paint(float(sys.argv[2]) if len(sys.argv) > 2 else .5)
    np.save(out + '/city.npy', I.D)
    I.preview().save(out + '/city.png')
