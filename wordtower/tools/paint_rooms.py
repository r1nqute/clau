"""층마다 다른 배경. 적이 설 가운데는 비워 두고 옅은 먹으로 그린다."""
import sys
import numpy as np
from ink import *

W, H = 1600, 1000


class Room:
    """한 점 투시. x 오른쪽, y 위, z 앞(멀수록 큼)"""
    def __init__(self, scale, seed, f=900, eye=1.7, vp=(800, 440)):
        self.I = Ink(W, H, scale, seed=seed)
        self.r = np.random.default_rng(seed)
        self.f, self.eye, self.vp = f, eye, vp

    def p(self, x, y, z):
        return (self.vp[0] + self.f * x / z, self.vp[1] - self.f * (y - self.eye) / z)

    def far(self, z, k=.085, z0=4):
        return float(np.exp(-max(0, z - z0) * k))

    def ln(self, a, b, w, ink=1.0, **k):
        z = (a[2] + b[2]) / 2
        P, Q = self.p(*a), self.p(*b)
        self.I.brush([(P[0], P[1], 4.5 / a[2]), (Q[0], Q[1], 4.5 / b[2])], w, **{**dict(ink=ink * self.far(z), dry=.12, end=.3, taper=(.02, .04), rough=.14, streak=.5, edge=.1, fade=.12), **k})

    def quad(self, pts, ink, line=0, lk=None, **k):
        P = [self.p(*q) for q in pts]
        z = np.mean([q[2] for q in pts])
        self.I.fill(P, ink=ink * self.far(z), **{**dict(edge=.3, flow=.4, grain=.4), **k})
        if line:
            self.I.frame(P, line * 4.5 / z, over=1, **{**dict(ink=.95 * self.far(z), dry=.12, end=.28, taper=(.02, .03), rough=.12), **(lk or {})})

    def mist(self, c, r, amt, sy=.7, sz=120, sd=9):
        I = self.I
        yy, xx = np.mgrid[0:I.H, 0:I.W].astype(np.float32)
        n = fbm(I.D.shape, sz * I.k, I.seed + sd, 4)
        d = np.hypot(xx - c[0] * I.k, (yy - c[1] * I.k) / sy) / (r * I.k)
        I.D *= 1 - amt * smooth(1.0, .25, d + (n - .5) * .7)


def shelves(scale=1.0):
    """1~4층: 글이 사라진 서가. 먹힌 간판이 천장에 걸려 있다"""
    R = Room(scale, 31); r = R.r; I = R.I
    X, HH = 4.3, 5.9
    # 바닥과 천장
    I.fill([R.p(-X, 0, 2.3), R.p(X, 0, 2.3), R.p(X, 0, 17), R.p(-X, 0, 17)], ink=.16, edge=0, flow=.5, soft=2, grad=((0, 1000), (0, 520), 1.3, .1))
    for x in np.arange(-X, X + .1, .62):
        z = 17.0
        while z > 2.4:
            z2 = max(2.3, z - r.uniform(2, 5))
            R.ln((x, 0, z), (x, 0, z2), 3.2, .62, fade=0)
            if z2 > 3 and r.random() < .8:
                R.ln((x, 0, z2), (x + .62, 0, z2), 2.8, .5)
            z = z2
    for z in np.arange(16, 3.4, -1.55):          # 천장 들보
        R.quad([(-X, HH, z), (X, HH, z), (X, HH - .34, z), (-X, HH - .34, z)], .55, 2.6)
    # 서가: 뒤에서 앞으로
    for z0 in np.arange(15.2, 1.6, -1.55):
        z1 = z0 + 1.50
        for s in (-1, 1):
            x = X * s
            R.quad([(x, 0, z0), (x, 0, z1), (x, HH - .4, z1), (x, HH - .4, z0)], .46, 0, edge=0)
            rows = 7
            sh = (HH - .5) / rows
            for q in range(rows):
                y = .10 + q * sh
                z = z0 + .06
                if z0 > 11.5:                    # 먼 칸은 획만
                    R.ln((x, y, z0), (x, y, z1), 3.4, .9)
                    continue
                while z < z1 - .08:
                    t = r.uniform(.07, .17); h = sh * r.uniform(.60, .86)
                    if r.random() < .20:
                        z += t * r.uniform(.8, 2.4); continue
                    z2 = min(z + t, z1 - .04)
                    lean = 0 if r.random() < .86 else r.uniform(-.07, .07)
                    P = [(x, y + .04, z), (x, y + .04, z2), (x, y + h, z2 + lean), (x, y + h, z + lean)]
                    R.quad(P, r.choice([.02, .05, .10, .22]), 1.25, dict(ink=.8 * R.far(z), dry=.05), erase=.97, soft=.4)
                    if r.random() < .35 and z0 < 9:   # 제목이 있던 빈 딱지
                        R.quad([(x, y + h * .5, z + t * .22), (x, y + h * .5, z2 - t * .22), (x, y + h * .84, z2 - t * .22), (x, y + h * .84, z + t * .22)], .0, .8, dict(ink=.55 * R.far(z)), erase=1, soft=.3)
                    z = z2 + .008
                R.ln((x, y, z0), (x, y, z1), 5.2, 1.0)
            R.ln((x, 0, z0), (x, HH - .4, z0), 8, 1.1)
            R.ln((x, 0, z1), (x, HH - .4, z1), 5, .9)
    # 걸린 간판: 크기도 모양도 제각각인데 글자만 없다
    signs = [(-1.7, 4.55, 11.8, 1.5, .62, 2), (1.9, 4.75, 10.6, 1.7, .55, -2), (-2.9, 4.05, 8.6, 1.3, .8, 3), (2.95, 4.35, 8.1, .52, 1.55, -1),
             (-1.15, 5.0, 8.9, 1.2, .42, -2), (.7, 5.2, 9.6, .9, .5, 3), (-2.45, 4.7, 5.9, 1.55, .62, -2), (2.5, 4.62, 5.6, 1.6, .74, 2), (-3.1, 3.55, 5.2, .5, 1.45, 1), (3.2, 3.25, 5.0, .72, .72, -3)]
    for x, y, z, w, h, a in sorted(signs, key=lambda t: -t[2]):
        an = np.radians(a)
        def c(u, v):
            return (x + (u * w / 2) * np.cos(an) - (v * h / 2) * np.sin(an), y + (u * w / 2) * np.sin(an) + (v * h / 2) * np.cos(an), z)
        for u in (-.62, .62):
            t = c(u, 1); R.ln(t, (t[0], HH - .1, z), 1.6, .9, dry=0, end=.05)
        R.quad([c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)], .06, 5.2, dict(dry=.08), erase=1)
        R.quad([c(-.86, -.70), c(.86, -.70), c(.86, .70), c(-.86, .70)], 0, 1.5, dict(ink=.6 * R.far(z)))
    # 바닥에 떨어진 책과 간판
    for x, z, w in ((-3.2, 4.6, 1.1), (3.3, 5.2, .9), (2.6, 4.0, .8), (-2.4, 6.6, .7)):
        R.quad([(x, 0, z), (x + w, 0, z + .1), (x + w, .0, z + .62), (x, 0, z + .55)], .05, 3.4, erase=1)
        R.quad([(x + w * .5, .02, z + .05), (x + w * .5, .02, z + .58), (x + w * .52, .02, z + .58), (x + w * .52, .02, z + .05)], .5, 0)
    R.mist((800, 470), 470, .82, .82)
    R.mist((800, 760), 620, .5, .35, sd=12)
    return I


def ridge_line(r, x0, x1, y, amp, n, rough=.5, peaks=()):
    """뾰족하고 울퉁불퉁한 산등성이"""
    xs = np.linspace(x0, x1, n)
    ys = np.full(n, float(y))
    for cx, hgt, wd in peaks:
        ys -= hgt * np.exp(-np.abs((xs - cx) / wd) ** 1.5)
    a = amp
    f = 3
    while f < n / 2:
        k = r.standard_normal(f + 3)
        ys += np.interp(np.linspace(0, f, n), np.arange(f + 3), k) * a
        a *= rough; f *= 2
    return list(zip(xs, ys))


def pine(I, x, y, s, r, ink=1.1, lean=0.0):
    """바위에 매달린 소나무"""
    T = [(x, y, 1.2), (x + 6 * s + lean * 20, y - 38 * s, 1.0), (x - 4 * s + lean * 60, y - 80 * s, .8), (x + 10 * s + lean * 110, y - 122 * s, .5)]
    I.brush(T, 13 * s, ink=ink, dry=.18, end=.35, rough=.3, streak=.6)
    C = curve(T, 2)
    for t, sd, ln_ in ((.42, 1, 60), (.55, -1, 66), (.72, 1, 50), (.80, -1, 44), (.98, 1, 26), (.98, -1, 22)):
        b = C[int(t * (len(C) - 1))]
        ex, ey = b[0] + sd * ln_ * s + lean * 14, b[1] - r.uniform(4, 16) * s
        I.brush([(b[0], b[1]), ((b[0] + ex) / 2, (b[1] + ey) / 2 + 5 * s), (ex, ey)], 5 * s, ink=ink, dry=.1, end=.3)
        for q in np.linspace(.35, 1.05, 4):      # 솔잎 뭉치
            cx, cy = b[0] + (ex - b[0]) * q, b[1] + (ey - b[1]) * q - 5 * s
            I.fill([(cx + np.cos(a) * 21 * s, cy + np.sin(a) * 8.5 * s) for a in np.linspace(0, 6.28, 12)], ink=.36 * ink, edge=.1, flow=.5, soft=2.2 * s, wob=.8, smooth_edge=True)
            for _ in range(11):
                a = r.uniform(np.pi * 1.04, np.pi * 1.96)
                l = r.uniform(10, 19) * s
                ox = r.uniform(-15, 15) * s
                I.brush([(cx + ox, cy + 3 * s), (cx + ox + np.cos(a) * l, cy + 3 * s + np.sin(a) * l * .8)], 1.7 * s, ink=ink * r.uniform(.8, 1.1), dry=0, end=.1, taper=(.1, .5))


def crag(I, P, r, ink=.5, n=90, down=(-.12, 1.0), ln_=70):
    """바위 면: 먹 바탕에 도끼로 찍은 듯한 준(부벽준)"""
    base = max(p[1] for p in P) + 10
    poly = P + [(P[-1][0], base + 240), (P[0][0], base + 240)]
    top = min(p[1] for p in P)
    I.fill(poly, ink=ink * .62, edge=.4, flow=.5, soft=.8, erase=.95, grad=((0, top), (0, base + 160), 1.15, .15))
    xs = np.array([p[0] for p in P]); ys = np.array([p[1] for p in P])
    for _ in range(n):
        x = r.uniform(xs.min() + 5, xs.max() - 5)
        y = np.interp(x, xs, ys) + r.random() ** 1.6 * (base + 120 - top) * .8 + 4
        fall = 1 - np.clip((y - top) / (base + 150 - top), 0, 1)
        l = ln_ * r.uniform(.35, 1.0)
        w = r.uniform(5, 17)
        dx = down[0] * l + r.normal(0, 7)
        I.brush([(x, y, .5), (x + dx * .5 + r.normal(0, 3), y + l * .5, 1.1), (x + dx, y + l, .5)], w, ink=ink * (1.0 + .5 * r.random()) * (.25 + .75 * fall), dry=.34, end=.62, rough=.35, streak=.75, taper=(.1, .4))
    I.brush([(x, y + 1) for x, y in P[::2]], 6.5, ink=ink * 1.9, dry=.16, end=.3, rough=.3, taper=(.02, .02), fade=.05)


def peak(scale=1.0):
    """5층: 탑 안에 산이 들어 있다"""
    I = Ink(W, H, scale, seed=41); r = np.random.default_rng(41)
    # 먼 산: 겹겹이 옅게
    for y, ink, pk, a in ((420, .10, [(330, 190, 120), (620, 90, 160), (1130, 170, 130), (1420, 110, 130)], 16),
                          (520, .15, [(120, 210, 120), (460, 80, 140), (1290, 240, 120), (1540, 120, 100)], 18),
                          (640, .20, [(20, 210, 170), (300, 120, 120), (1420, 230, 140), (1180, 70, 110)], 20)):
        P = ridge_line(r, -40, 1640, y, a, 220, .55, pk)
        I.fill(P + [(1640, y + 260), (-40, y + 260)], ink=ink, edge=.55, flow=.45, soft=1.0, erase=.85, grad=((0, y - 220), (0, y + 170), 1.2, 0))
    # 폭포 한 줄기
    # 앞 벼랑 둘: 화면 양옆을 막아선다
    step = lambda x, c, w: smooth(c - w, c + w, x)
    L = ridge_line(r, -40, 470, 600, 15, 130, .68, [(50, 330, 130), (236, 80, 46)])
    L = [(x, y + 150 * step(x, 290, 14) + 130 * step(x, 352, 12) + 170 * step(x, 410, 16) + max(0, x - 270) * .9) for x, y in L]
    crag(I, L, r, .66, 230, (.10, 1), 104)
    Rr = ridge_line(r, 1130, 1640, 620, 15, 130, .68, [(1566, 360, 130), (1370, 80, 46)])
    Rr = [(x, y + 160 * step(-x, -1316, 14) + 120 * step(-x, -1252, 12) + 170 * step(-x, -1190, 16) + max(0, 1330 - x) * .9) for x, y in Rr]
    crag(I, Rr, r, .66, 230, (-.10, 1), 104)
    for P, x, k, ink, ln_ in ((L, 236, 1.15, 1.15, .55), (L, 66, .9, 1.1, .3), (Rr, 1372, 1.05, 1.15, -.5), (Rr, 1548, .82, 1.05, -.3)):
        y = np.interp(x, [q[0] for q in P], [q[1] for q in P])
        pine(I, x, y + 14, k, r, ink, ln_)
    # 새 떼
    for x, y in ((1010, 170), (1046, 156), (1080, 176), (520, 210), (548, 202)):
        I.brush([(x - 13, y - 5, .5), (x - 5, y - 9, 1), (x, y, 1), (x + 6, y - 10, 1), (x + 15, y - 6, .4)], 3.4, ink=1.0, dry=0, end=.1)
    yy, xx = np.mgrid[0:I.H, 0:I.W].astype(np.float32)
    n = fbm(I.D.shape, 120 * I.k, 5, 4)
    I.D *= 1 - .9 * smooth(1, .3, np.hypot(xx - 800 * I.k, (yy - 610 * I.k) / .62) / (520 * I.k) + (n - .5) * .7)
    I.D *= 1 - .85 * smooth(800 * I.k, 990 * I.k, yy + (n - .5) * 220 * I.k)
    I.feather(2, .5)
    return I


def jamo(R, c, s, ink, r):
    """활자 면에 새겨진 글자 비슷한 획"""
    (x0, y0), (ux, uy), (vx, vy) = c
    q = lambda u, v: (x0 + ux * u + vx * v, y0 + uy * u + vy * v)
    for pts in [[(.25, .3), (.75, .3)], [(.5, .3), (.5, .72)], [(.25, .72), (.78, .72)], [(.3, .3), (.3, .55), (.72, .55)], [(.78, .22), (.78, .8)]]:
        if r.random() < .62:
            R.I.brush([q(*p) for p in pts], s, ink=ink, dry=0, end=.1, taper=(.05, .1))


def foundry(scale=1.0):
    """6~8층: 활자 주조소. 벽 전체가 활자 서랍이다"""
    R = Room(scale, 53, vp=(800, 430)); r = R.r; I = R.I
    X, HH = 4.5, 6.0
    I.fill([R.p(-X, 0, 2.3), R.p(X, 0, 2.3), R.p(X, 0, 15), R.p(-X, 0, 15)], ink=.2, edge=0, flow=.5, soft=2, grad=((0, 1000), (0, 520), 1.3, .1))
    for z in np.arange(14, 2.3, -.9):
        R.ln((-X, 0, z), (X, 0, z), 2.4, .42, dry=.3, end=.4)
    for i, x in enumerate(np.arange(-X, X + .1, 1.0)):
        R.ln((x, 0, 15), (x, 0, 2.3), 2.4, .42, fade=0, dry=.3, end=.4)
    # 벽: 칸칸이 활자
    c = .60
    for z0 in np.arange(13.4, 2.2, -c):
        for s in (-1, 1):
            x = X * s
            R.quad([(x, 0, z0), (x, 0, z0 + c), (x, .13, z0 + c), (x, .13, z0)], .9, 0, edge=0)
            for q in range(int(HH / c)):
                y = .12 + q * c
                far = R.far(z0)
                R.quad([(x, y, z0), (x, y, z0 + c), (x, y + c, z0 + c), (x, y + c, z0)], r.uniform(.42, .66), 0, edge=0, soft=.4)
                if z0 < 10.5 and r.random() < .86:      # 활자 하나
                    m = .10
                    A = [(x, y + m, z0 + m), (x, y + m, z0 + c - m), (x, y + c - m, z0 + c - m), (x, y + c - m, z0 + m)]
                    R.quad(A, r.choice([.03, .06, .13]), 1.5, dict(ink=.9 * far, dry=.05), erase=.97, soft=.4)
                    if z0 < 8.4:
                        a, b, d = R.p(*A[0]), R.p(*A[1]), R.p(*A[3])
                        if s > 0: a, b, d = R.p(*A[1]), R.p(*A[0]), R.p(*A[2])
                        jamo(R, (d, (b[0] - a[0], b[1] - a[1]), (a[0] - d[0], a[1] - d[1])), 17 / z0, .8 * far, r)
                R.ln((x, y, z0), (x, y, z0 + c), 3.4, 1.0)
            R.ln((x, 0, z0), (x, HH, z0), 3.8, 1.0)
    # 천장 들보와 도르래 줄
    for z in np.arange(13, 3.4, -2.2):
        R.quad([(-X, HH, z), (X, HH, z), (X, HH - .4, z), (-X, HH - .4, z)], .62, 2.8)
    # 안쪽 벽의 커다란 활판 인쇄기
    z = 12.5
    k = .92
    B = lambda x0, x1, y0, y1, ink, ln=3.0: R.quad([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], ink * 1.9, ln, dict(ink=1.6 * R.far(z)))
    B(-2.3, -1.75, 0, 4.7, .62); B(1.75, 2.3, 0, 4.7, .62)
    B(-2.7, 2.7, 4.5, 5.2, .66); B(-.24, .24, 2.7, 4.5, .55); B(-1.5, 1.5, 2.25, 2.72, .75); B(-1.75, 1.75, 1.1, 1.4, .7)
    for y in np.arange(2.8, 4.45, .17):
        R.ln((-.3, y, z), (.3, y + .09, z), 4, 1.6)
    R.ln((.1, 3.5, z), (3.4, 3.05, z), 9, 1.7); a = R.p(3.4, 3.05, z); I.dot(a[0], a[1], 9, 1.2)
    # 갓등
    for x, y, z in ((-2.3, 4.5, 7.6), (2.3, 4.5, 7.6), (-2.8, 4.1, 5.0), (2.8, 4.1, 5.0)):
        a = R.p(x, y, z); s = 100 / z
        lt = I.radial((a[0], a[1] + s * 3.5), s * 7.0, 1, 0, .8, 1.1)
        I.D *= 1 - .72 * lt ** 1.5
        R.ln((x, HH - .2, z), (x, y, z), 2, 1.0, dry=0, end=0)
        I.fill([(a[0] - s * .5, a[1]), (a[0] + s * .5, a[1]), (a[0] + s * 1.9, a[1] + s * 1.2), (a[0] - s * 1.9, a[1] + s * 1.2)], ink=1.3 * R.far(z), soft=.5, edge=.2)
        I.dot(a[0], a[1] + s * 1.45, s * .42, .25)
    # 바닥에 흩어진 활자
    for _ in range(34):
        s = r.choice([-1, 1]); x = s * r.uniform(1.9, 4.1); z = r.uniform(3.6, 8); w = r.uniform(.16, .26)
        a = [(x, 0, z), (x + w, 0, z), (x + w, w * 1.5, z), (x, w * 1.5, z)]
        R.quad([(x, w * 1.5, z), (x + w, w * 1.5, z), (x + w, w * 1.5, z + w), (x, w * 1.5, z + w)], .03, 2, dict(dry=0), erase=1, soft=.4)
        R.quad(a, .16, 2, dict(dry=0), erase=1, soft=.4)
    R.mist((800, 480), 440, .84, .85)
    R.mist((800, 780), 620, .45, .35, sd=12)
    return I


def bamboo(I, x, y0, y1, r, w=9, ink=.5, lean=0.0, cut=None, leaves=16):
    n = int((y0 - y1) / 62)
    for i in range(n):
        a, b = y0 - i * 62, y0 - (i + 1) * 62 + 5
        I.brush([(x + lean * (y0 - a), a), (x + lean * (y0 - b), b)], w, ink=ink, dry=.12, end=.2, taper=(.02, .02), cut=cut, rough=.15)
        I.brush([(x + lean * (y0 - b) - w * .62, b - 2), (x + lean * (y0 - b) + w * .62, b - 3)], 3, ink=ink * 1.5, dry=0, end=.1, cut=cut)
    for _ in range(leaves):
        t = r.random() ** .7
        yy = y0 + (y1 - y0) * (.35 + .62 * t); xx = x + lean * (y0 - yy)
        s = r.choice([-1, 1])
        for _ in range(4):
            a = r.uniform(.15, 1.15); l = r.uniform(42, 88)
            I.brush([(xx, yy, .3), (xx + s * np.cos(a) * l * .45, yy + np.sin(a) * l * .4, 1.2), (xx + s * np.cos(a) * l, yy + np.sin(a) * l, .1)], 12, ink=ink * r.uniform(.9, 1.6), dry=.02, end=.25, taper=(.1, .4), cut=cut, rough=.05)


def rest(scale=1.0):
    """9층: 달창이 난 쉼터"""
    I = Ink(W, H, scale, seed=61); r = np.random.default_rng(61)
    c, rad = (800, 372), 268
    yy, xx = np.mgrid[0:I.H, 0:I.W].astype(np.float32)
    d = np.hypot(xx - c[0] * I.k, yy - c[1] * I.k) / I.k
    inn = smooth(rad + 1.2, rad - 1.2, d)
    # 벽
    n = fbm(I.D.shape, 90 * I.k, 7, 4)
    wall = np.clip(.40 + .20 * (n - .5) * 2, 0, 1) * smooth(760 * I.k, 690 * I.k, yy)
    side = np.clip(.72 + np.abs(xx / I.k - 800) / 800 * .55, 0, 1.4)
    I.D += (wall * side * (1 - inn) * (.85 + .3 * I.tooth)).astype(np.float32)
    # 달과 대숲
    moon = smooth(74, 70, np.hypot(xx / I.k - 872, yy / I.k - 300))
    sky = .20 * (1 - moon) * (.6 + .8 * n) * smooth(0, 200, np.hypot(xx / I.k - 872, yy / I.k - 300) - 40)
    I.D += (sky * inn).astype(np.float32)
    P = ridge_line(r, 500, 1100, 560, 8, 90, .55, [(620, 60, 70), (960, 90, 80)])
    I.fill(P + [(1100, 700), (500, 700)], ink=.22, edge=.4, soft=1, cut=inn, grad=((0, 450), (0, 640), 1, .1))
    for x, w, a, l in ((596, 8, .55, .03), (640, 11, .95, .05), (690, 7, .45, .02), (1000, 9, .7, -.05), (1034, 12, 1.0, -.03)):
        bamboo(I, x, 660, 90, r, w, a, l, cut=inn, leaves=12)
    # 창틀
    for rr, w, k in ((rad + 14, 24, 1.05), (rad + 34, 6, .8), (rad - 2, 5, 1.1)):
        I.brush([(c[0] + rr * np.cos(a), c[1] + rr * np.sin(a)) for a in np.linspace(-1.9, 4.5, 60)], w, ink=k, dry=.12, end=.35, taper=(.01, .03), rough=.12, streak=.6, fade=.1)
    # 바닥
    I.fill([(-20, 716), (1620, 716), (1620, 1010), (-20, 1010)], ink=.20, edge=0, flow=.5, grad=((0, 716), (0, 1000), .8, 1.5))
    I.brush([(-20, 714), (800, 717), (1620, 713)], 9, ink=1.0, dry=.14, end=.3, taper=(.01, .01))
    for i in range(-9, 10):
        I.brush([(800 + i * 92, 720), (800 + i * 205, 1010)], 3, ink=.55, dry=.2, end=.3, taper=(.02, .02))
    lt = smooth(1, .1, np.hypot((xx / I.k - 820) / 520, (yy / I.k - 850) / 130))
    I.D *= 1 - .75 * lt * smooth(712, 730, yy / I.k)
    # 화로와 주전자
    bx, by = 470, 800
    I.fill([(bx - 88, by - 44), (bx + 88, by - 44), (bx + 74, by + 18), (bx + 46, by + 38), (bx - 46, by + 38), (bx - 74, by + 18)], ink=1.25, edge=.2, flow=.35, smooth_edge=True, erase=.9)
    I.brush([(bx - 96, by - 46), (bx, by - 37), (bx + 96, by - 46)], 13, ink=1.4, dry=.04, end=.12)
    I.fill([(bx + 84 * np.cos(a), by - 48 + 14 * np.sin(a)) for a in np.linspace(0, 6.28, 20)], ink=.5, edge=.4, erase=1)
    for x in (-56, 0, 56):
        I.brush([(bx + x, by + 30), (bx + x * 1.12, by + 62)], 13, ink=1.4, dry=.02, end=.1)
    for _ in range(26):
        I.dot(bx + r.normal(0, 38), by - 50 + r.normal(0, 5), r.uniform(4, 9), r.uniform(.5, 1.3))
    kx, ky = bx, by - 96
    I.fill([(kx - 50, ky + 40), (kx - 58, ky + 6), (kx - 30, ky - 24), (kx + 30, ky - 24), (kx + 58, ky + 6), (kx + 50, ky + 40)], ink=1.1, edge=.3, smooth_edge=True, erase=1)
    I.brush([(kx + 50, ky + 14), (kx + 84, ky - 4), (kx + 96, ky - 28)], 13, ink=1.3, dry=.03, end=.12, taper=(.05, .15))
    I.brush([(kx - 40, ky - 18), (kx - 34, ky - 66), (kx + 34, ky - 66), (kx + 40, ky - 18)], 7, ink=1.3, dry=.05, end=.2)
    I.brush([(kx - 26, ky - 26), (kx, ky - 32), (kx + 26, ky - 26)], 8, ink=1.4); I.dot(kx, ky - 38, 6, 1.4)
    # 낮은 상: 벼루와 붓과 종이
    tx, ty = 1150, 786
    I.fill([(tx - 170, ty), (tx + 170, ty), (tx + 196, ty + 34), (tx - 196, ty + 34)], ink=.5, edge=.3, erase=1)
    I.frame([(tx - 170, ty), (tx + 170, ty), (tx + 196, ty + 34), (tx - 196, ty + 34)], 6, ink=1.2, dry=.08, end=.2)
    for x in (-184, 184):
        I.brush([(tx + x, ty + 36), (tx + x * .96, ty + 104)], 12, ink=1.2, dry=.08, end=.25)
    I.fill([(tx - 116, ty + 6), (tx + 40, ty + 4), (tx + 52, ty + 27), (tx - 124, ty + 28)], ink=.0, erase=1)
    I.frame([(tx - 116, ty + 6), (tx + 40, ty + 4), (tx + 52, ty + 27), (tx - 124, ty + 28)], 2.4, ink=.9)
    I.fill([(tx + 76, ty + 4), (tx + 138, ty + 4), (tx + 150, ty + 26), (tx + 80, ty + 26)], ink=1.4, erase=1)
    I.brush([(tx - 70, ty + 20), (tx + 10, ty - 2), (tx + 64, ty - 16)], 6, ink=1.2, dry=.02, end=.08)
    I.brush([(tx - 70, ty + 20), (tx - 92, ty + 26)], 11, ink=1.5, taper=(.02, .6))
    # 방석
    for sx, sy in ((700, 880), (940, 890)):
        P = [(sx + 104 * np.cos(a), sy + 25 * np.sin(a)) for a in np.linspace(0, 6.28, 24)]
        I.fill(P, ink=.55, edge=.4, flow=.4, erase=1, smooth_edge=True); I.brush(P, 5, ink=1.1, taper=(.02, .02))
    I.D *= 1 - .8 * smooth(925, 1000, yy / I.k + (n - .5) * 80)
    I.feather(2, .45)
    return I


def hall(scale=1.0):
    """10층: 아무것도 쓰여 있지 않은 흰 방"""
    R = Room(scale, 71, f=860, eye=1.5, vp=(800, 500)); r = R.r; I = R.I
    X, HH = 5.2, 9.5
    for z in np.arange(19, 3.9, -2.5):          # 희미한 기둥
        for s in (-1, 1):
            x = X * s; w = .42
            A = [(x - w, 0, z), (x + w, 0, z), (x + w, HH, z), (x - w, HH, z)]
            P = [R.p(*q) for q in A]
            f = R.far(z, .10)
            I.fill(P, ink=.20 * f, edge=.6, flow=.5, soft=1.2, grad=((P[0][0] if s < 0 else P[1][0], 0), (P[1][0] if s < 0 else P[0][0], 0), .5, 1.5))
            for q in (0, 1):
                a, b = P[q], P[3 - q]
                I.brush([a, b], 30 / z, ink=.62 * f, dry=.30, end=.62, taper=(.01, .2), rough=.2, streak=.7)
            R.quad([(x - w * 1.35, 0, z), (x + w * 1.35, 0, z), (x + w * 1.35, .34, z), (x - w * 1.35, .34, z)], .28, 2.4, dict(ink=.7 * f), erase=1)
    # 바닥 이음새
    for z in (16, 11, 8, 6, 4.7, 3.8):
        R.ln((-X * 1.6, 0, z), (X * 1.6, 0, z), 2.0, .5, dry=.42, end=.6)
    for x in np.arange(-8, 8.1, 2):
        R.ln((x, 0, 18), (x, 0, 3), 2, .42, dry=.42, end=.6, fade=0)
    # 옥좌로 오르는 계단
    for i in range(5):
        z = 9.6 - i * .55; y = 1.25 - i * .25; w = 1.9 + i * .34
        R.quad([(-w, y - .25, z), (w, y - .25, z), (w, y, z), (-w, y, z)], .13, 2.4, dict(ink=.75), erase=1)
        R.quad([(-w, y, z), (w, y, z), (w, y, z + .55), (-w, y, z + .55)], .03, 0, erase=1)
    # 늘어진 빈 족자
    for x, z, h in ((-2.9, 9, 4.6), (2.9, 9, 4.6), (-3.6, 6.4, 3.8), (3.6, 6.4, 3.8)):
        A = [(x - .42, HH - 1.8 - h, z), (x + .42, HH - 1.8 - h, z), (x + .42, HH, z), (x - .42, HH, z)]
        R.quad(A, .06, 2.6, dict(ink=.62, dry=.22), erase=1)
        a, b = R.p(*A[0]), R.p(*A[1])
        I.brush([(a[0] - 7, a[1]), (b[0] + 7, b[1])], 40 / z, ink=.95, dry=.04, end=.12)
    n = fbm(I.D.shape, 140 * I.k, 5, 4)
    yy, xx = np.mgrid[0:I.H, 0:I.W].astype(np.float32)
    I.D *= (.62 + .38 * smooth(.35, .65, n)) * (1 - .8 * smooth(820 * I.k, 990 * I.k, yy))
    I.feather(2, .45)
    return I


ALL = dict(shelves=shelves, peak=peak, foundry=foundry, rest=rest, hall=hall)
if __name__ == '__main__':
    out, sc = sys.argv[1], float(sys.argv[2])
    for k in sys.argv[3:]:
        I = ALL[k](sc)
        np.save(f'{out}/bg_{k}.npy', I.D)
        I.preview().save(f'{out}/bg_{k}.png')
