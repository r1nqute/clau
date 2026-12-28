"""10층 탑. 올려다본 팔각 목탑을 먹으로 그린다. 시작 화면과 탑 지도에 쓴다."""
import sys, json
import numpy as np
from ink import *

W, H = 1200, 3000
EYE = 2560            # 보는 사람의 눈높이(y). 이보다 위의 층은 아래에서 올려다보인다
CX = 600


def storeys():
    """아래부터 열 층의 치수"""
    out = []
    y = 2660.0        # 1층 바닥
    R = 232.0
    h = 236.0
    for i in range(10):
        out.append(dict(i=i, y=y, R=R, h=h, body=h * 0.46))
        y -= h
        R *= 0.915
        h *= 0.953
    return out


def ring(y, R, a, tilt):
    """팔각 고리 위의 점. a는 정면에서 잰 각도(도)"""
    t = np.radians(a)
    x = CX + R * np.sin(t)
    z = R * np.cos(t)
    return x, y - z * tilt


def tilt_of(y):
    return np.clip((EYE - y) / 2560 * 0.40 - 0.02, -0.05, 0.40)


CORN = [-67.5, -22.5, 22.5, 67.5]


def paint(scale=1.0, seed=5):
    I = Ink(W, H, scale, seed=seed)
    rng = np.random.default_rng(seed)
    S = storeys()
    marks = []
    ln = lambda pts, w, ink=1.0, **k: I.brush(pts, w, **{**dict(ink=ink, dry=.05, end=.22, taper=(.04, .10), rough=.10, streak=.4, edge=.1, fade=.12), **k})
    J = lambda s=1.5: rng.normal(0, s)

    for s in S:
        i, y0, R, h, body = s['i'], s['y'], s['R'], s['h'], s['body']
        far = i / 9                             # 위로 갈수록 먹이 짙다
        k = 0.80 + 0.35 * far
        ytop = y0 - body                        # 몸체 위(처마 밑)
        Re = R * 1.62                           # 처마 끝
        yeave = ytop - h * 0.02
        yroof = y0 - h * 0.93                   # 지붕 윗선 = 다음 층 난간 아래
        Rn = R * 0.915 * 1.10
        tb, tt, te, tr = tilt_of(y0), tilt_of(ytop), tilt_of(yeave), tilt_of(yroof)
        lift = h * 0.20                          # 추녀 끝이 들리는 정도
        marks.append(dict(y=(y0 - body * 0.55) / H, top=yroof / H, r=R / W))

        # ── 몸체 ──
        P = [ring(y0, R, a, tb) for a in CORN]
        Q = [ring(ytop, R, a, tt) for a in CORN]
        shade = ((0, ytop - 10), (0, y0), 1.0, .30, .8)
        I.fill(P + Q[::-1], ink=.30 * k, edge=.2, flow=.3, grad=shade)
        for f in (0, 2):                         # 옆면은 한 겹 더
            I.fill([P[f], P[f + 1], Q[f + 1], Q[f]], ink=.34 * k, edge=.1, grain=.4, grad=shade)
        # 처마 그늘
        I.fill([(Q[0][0], Q[0][1] - 4), (Q[3][0], Q[3][1] - 4), (Q[3][0], Q[3][1] + body * .30), ((Q[1][0] + Q[2][0]) / 2, Q[1][1] + body * .34), (Q[0][0], Q[0][1] + body * .30)], ink=.62 * k, edge=0, grain=.3, flow=.3, soft=5)
        # 기둥과 인방
        for a, w in zip(CORN, (7, 9, 9, 7)):
            p, q = ring(y0, R, a, tb), ring(ytop, R, a, tt)
            ln([(p[0] + J(.8), p[1]), (q[0], q[1])], w * (1 - .3 * far) + 1, .95 * k, dry=.12, end=.25, taper=(.02, .02))
        for fr, w in ((.16, 4.2), (.80, 4.8), (.98, 6)):
            pts = []
            for a in CORN:
                p, q = ring(y0, R, a, tb), ring(ytop, R, a, tt)
                pts.append((p[0] + (q[0] - p[0]) * fr, p[1] + (q[1] - p[1]) * fr))
            for f in range(3):
                ln([pts[f], pts[f + 1]], w * (1 - .3 * far) + .6, .85 * k, dry=.15, end=.3, taper=(.02, .02))
        # 가운데 문: 아래층은 살창, 위층은 새까만 입
        A = lambda u, v: (P[1][0] + (P[2][0] - P[1][0]) * u + (Q[1][0] - P[1][0]) * v * (1 - u) + (Q[2][0] - P[2][0]) * v * u,
                          P[1][1] + (P[2][1] - P[1][1]) * u + ((Q[1][1] - P[1][1]) * (1 - u) + (Q[2][1] - P[2][1]) * u) * v)
        if i == 9:
            I.fill([A(.12, .02), A(.10, .5), A(.24, .92), A(.5, 1.02), A(.76, .92), A(.90, .5), A(.88, .02)], ink=2.4, edge=.2, grain=.05, flow=.1, soft=.8, smooth_edge=True)
        else:
            I.fill([A(.16, .18), A(.16, .78), A(.84, .78), A(.84, .18)], ink=.07 + .05 * far, edge=.5, grain=.3, flow=.3, soft=.8, erase=.75)
            n = 8
            for g in range(n + 1):
                u = .16 + .68 * g / n
                b = g in (0, n // 2, n)
                ln([A(u, .18), A(u, .78)], (3.6 if b else 1.7), (.95 if b else .7) * k, taper=(.02, .02), dry=.1, end=.2)
            for g in range(4):
                v = .18 + .60 * g / 3
                ln([A(.16, v), A(.84, v)], (3.2 if g in (0, 3) else 1.5), (.9 if g in (0, 3) else .65) * k, taper=(.02, .02), dry=.1, end=.2)
        # 옆면 살창
        for f, (pa, pb, qa, qb) in {0: (P[0], P[1], Q[0], Q[1]), 2: (P[2], P[3], Q[2], Q[3])}.items():
            B = lambda u, v: ((pa[0] + (pb[0] - pa[0]) * u) * (1 - v) + (qa[0] + (qb[0] - qa[0]) * u) * v, (pa[1] + (pb[1] - pa[1]) * u) * (1 - v) + (qa[1] + (qb[1] - qa[1]) * u) * v)
            for g in range(7):
                u = .16 + .68 * g / 6
                ln([B(u, .2), B(u, .78)], 1.6, .62 * k, taper=(.02, .05), dry=.15, end=.35)
        # 공포(처마 밑 까치발)
        for a in np.linspace(-66, 66, 19):
            q = ring(ytop, R * 1.02, a, tt)
            r2 = ring(ytop - h * .035, R * 1.17, a, tt)
            ln([q, r2], 6.5 * (1 - .25 * far), 1.1 * k, taper=(.05, .25), dry=.05, end=.2)

        # ── 서까래: 올려다보이는 처마 밑면 ──
        def eave(a, grow=0.0):
            """처마 끝 선. 모서리마다 들린다"""
            d = min(abs(a - c) for c in CORN + [-112.5, 112.5])
            up = lift * np.exp(-(d / 9.5) ** 1.35)
            t = np.radians(a)
            # 팔각의 변은 곧다
            sec = ((a + 22.5) // 45) * 45
            rr = Re * np.cos(np.radians(22.5)) / np.cos(np.radians(a - sec))
            x = CX + rr * np.sin(t) * (1 + .035 * np.exp(-(d / 8) ** 2))
            z = rr * np.cos(t)
            return x, yeave + h * .05 - z * te - up + grow
        ang = np.linspace(-88, 88, 89)
        E = [eave(a) for a in ang]
        T_ = [ring(ytop - h * .03, R * 1.10, a, tt) for a in ang]
        I.fill(E + T_[::-1], ink=.72 * k, edge=0, flow=.3, soft=1)
        for a in np.linspace(-84, 84, 43):
            p = ring(ytop - h * .03, R * 1.12, a, tt)
            q = eave(a, 4)
            ln([p, q], 3.6 * (1 - .25 * far), 1.0 * k, taper=(.03, .03), dry=.12, end=.3)

        # ── 지붕 윗면 ──
        def ridge(a, v):
            """지붕면. v=0 처마, v=1 위"""
            ex, ey = eave(a)
            ux, uy = ring(yroof, Rn, a * .96, tr)
            w = v ** .80
            return ex + (ux - ex) * w, ey + (uy - ey) * (v ** 1.42)
        top = [ring(yroof, Rn, a * .96, tr) for a in ang]
        I.fill(E + top[::-1], ink=.44 * k, edge=.25, grain=.45, flow=.42, soft=.8, erase=.9, grad=((CX - Re, 0), (CX + Re, 0), .55, 1.25))
        I.fill(E + top[::-1], ink=.16 * k, edge=0, grain=.45, flow=.5, soft=.8, grad=((0, yroof), (0, yeave + 20), .2, 1.4))
        for a in np.linspace(-86, 86, 53):     # 기왓골
            near = min(abs(a - c) for c in CORN)
            if near < 2:
                continue
            v = [ridge(a, t) for t in (1, .72, .45, .2, .02)]
            ln([(x + J(.5), y + J(.5)) for x, y in v], 3.5 * (1 - .2 * far), (.62 + .3 * rng.random()) * k, dry=.24, end=.42, taper=(.1, .04), streak=.6)
        for c in CORN:                          # 추녀마루
            v = [ridge(c, t) for t in (1, .75, .5, .28, .1, 0)]
            e = v[-1]
            sgn = np.sign(c)
            v.append((e[0] + sgn * R * .055, e[1] - h * .055))
            ln([(x, y, 1 + .25 * t) for t, (x, y) in enumerate(v)], 7.5 * (1 - .2 * far) + 1, 1.35 * k, dry=.04, end=.10, taper=(.05, .05))
        # 처마 끝 굵은 선과 막새
        for f in range(-1, 4):
            a0 = max(-88, -67.5 + 45 * (f - 0) if f >= 0 else -88)
            a1 = min(88, a0 + 45 if f >= 0 else -67.5)
            if a1 - a0 < 3:
                continue
            seg = [eave(a, 2) for a in np.linspace(a0, a1, 12)]
            ln(seg, 8.5 * (1 - .2 * far), 1.3 * k, dry=.06, end=.16, taper=(.01, .01))
        for a in np.linspace(-86, 86, 53):
            x, y = eave(a, 7)
            I.dot(x, y, 3.1 * (1 - .2 * far), 1.2 * k)
        # 풍경: 추녀 끝마다 하나
        for c in CORN:
            x, y = eave(c)
            sg = np.sign(c)
            x += sg * R * .05
            ln([(x, y), (x + J(1), y + h * .13)], 1.4, .9 * k, dry=0, end=.1)
            I.dot(x, y + h * .15, 4.6 * (1 - .25 * far), 1.2 * k)
        # ── 다음 층 난간 ──
        if i < 9:
            Rr = Rn * 1.0
            yb = yroof
            for lv, w in ((0, 4.6), (.075, 3.0), (.13, 4.4)):
                pts = [ring(yb - h * lv, Rr, a, tilt_of(yb - h * lv)) for a in [-88] + CORN + [88]]
                for f in range(5):
                    ln([pts[f], pts[f + 1]], w * (1 - .25 * far), 1.0 * k, taper=(.02, .02), dry=.1, end=.22)
            for a in np.linspace(-84, 84, 29):
                p = ring(yb, Rr, a, tilt_of(yb)); q = ring(yb - h * .14, Rr, a, tilt_of(yb - h * .14))
                ln([p, q], 2.4 * (1 - .2 * far), .85 * k, taper=(.03, .03), dry=.08, end=.15)

    # ── 상륜부: 왕관을 닮은 꼭대기 ──
    s = S[-1]
    yt = s['y'] - s['h'] * .93
    I.brush([(CX, yt + 26), (CX + 1, yt - 60), (CX, yt - 172)], 15, ink=1.5, dry=.02, end=.2, taper=(.02, .35))
    for n, (dy, r) in enumerate([(4, 66), (-22, 50), (-46, 40), (-68, 32), (-88, 25), (-106, 18)]):
        t = .26
        up = [(CX + r * np.cos(a), yt + dy - r * t * np.sin(a) * -1) for a in np.linspace(np.pi, 0, 9)]
        I.brush(up, 9.5 - n * .8, ink=1.45, dry=.03, end=.2, taper=(.06, .06))
        if n < 2:
            I.fill(up + [(CX + r * .55, yt + dy - 18), (CX - r * .55, yt + dy - 18)], ink=.9, grain=.2, soft=1)
        for a in (np.pi, np.pi * .75, np.pi * .5, np.pi * .25, 0):   # 구슬 줄
            x, y = CX + r * np.cos(a), yt + dy + r * t * np.sin(a)
            I.brush([(x, y), (x + J(.6), y + 15 - n)], 1.6, ink=1.2, dry=0, end=.05, taper=(.02, .02))
            I.dot(x, y + 17 - n, 2.8, 1.3)
    I.dot(CX, yt - 176, 9, 1.6)

    # ── 꼭대기 입에서 새어 나온 먹 몇 줄기 ──
    top = S[-1]
    for x0, ln_, w in ((-13, 58, 5), (4, 104, 6.5), (18, 40, 4)):
        y = top['y'] - top['body'] * .06
        I.brush([(CX + x0, y - 30), (CX + x0 + J(1), y + ln_ * .4), (CX + x0 + J(2), y + ln_)], w, ink=1.6, dry=0, end=.02, taper=(.05, .02), rough=.05, fade=0, edge=.3)
        I.dot(CX + x0 + J(1), y + ln_, w * .62, 1.7)

    # ── 안개: 층 사이 양옆과 밑단에서 먹을 걷어 낸다 ──
    yy, xx = np.mgrid[0:I.H, 0:I.W].astype(np.float32)
    n1 = fbm(I.D.shape, 90 * I.k, seed + 40, 4)
    n2 = noise(I.D.shape, 60 * I.k, seed + 41, (.5, 2.4))
    base = smooth(2470 * I.k, 2690 * I.k, yy + (n1 - .5) * 260 * I.k)
    I.D *= 1 - base
    for y0, hh, sd, amt in ((2180, 130, 1, .85), (1690, 110, -1, .8), (1250, 90, 1, .7), (980, 70, -1, .5)):
        side = smooth(.10, .62, sd * (xx / I.k - CX) / 420 + (n2 - .5) * 1.1)
        band = np.exp(-(((yy / I.k - y0) + (n1 - .5) * 150) / hh) ** 2)
        I.D *= 1 - amt * side * band
    I.feather(2.0, .45)
    return I, marks


if __name__ == '__main__':
    out = sys.argv[1]
    I, marks = paint(float(sys.argv[2]) if len(sys.argv) > 2 else .5)
    # 그림이 있는 데만 남긴다
    x0, x1, y0, y1 = 200, 1000, 540, 2720
    I.D = I.D[int(y0 * I.k):int(y1 * I.k), int(x0 * I.k):int(x1 * I.k)]
    for m in marks:
        m['y'] = round((m['y'] * H - y0) / (y1 - y0), 4); m['top'] = round((m['top'] * H - y0) / (y1 - y0), 4); m['r'] = round(m['r'] * W / (x1 - x0), 4)
    np.save(out + '/tower.npy', I.D)
    I.preview().save(out + '/tower.png')
    json.dump(marks, open(out + '/tower.json', 'w'))
