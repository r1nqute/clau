"""버튼 획, 원, 낙관, 테두리, 속성·효과 아이콘"""
import sys
import numpy as np
from ink import *
from paint_foes import oval

U = {}


def ui(w, h):
    def d(f):
        U[f.__name__] = (f, w, h)
        return f
    return d


def b(I, pts, w, ink=1.4, **k):
    I.brush(pts, w, **{**dict(ink=ink, dry=.04, end=.3, taper=(.04, .12), rough=.10, streak=.7, edge=.1, fade=.05), **k})


@ui(640, 150)
def stroke1(I, r): b(I, [(22, 80), (170, 70), (330, 74), (500, 70), (622, 78)], 112, 1.5, dry=.03, end=.62, taper=(.02, .03), rough=.16, streak=.85)

@ui(640, 150)
def stroke2(I, r): b(I, [(20, 70), (160, 78), (330, 72), (480, 78), (620, 70)], 104, 1.5, dry=.10, end=.45, taper=(.03, .05), rough=.2, streak=.85)

@ui(800, 40)
def line(I, r): b(I, [(8, 20), (220, 18), (470, 22), (792, 19)], 13, 1.3, dry=.06, end=.55, taper=(.03, .25))

@ui(400, 400)
def ring(I, r): b(I, [(200 + 158 * np.cos(a), 200 + 156 * np.sin(a)) for a in np.linspace(-1.9, 4.2, 44)], 42, 1.5, dry=.02, end=.95, taper=(.02, .06), rough=.14, streak=.9)

@ui(360, 360)
def frame(I, r):
    for P in ([(14, 17), (180, 15), (346, 17)], [(344, 12), (345, 180), (343, 350)], [(348, 343), (180, 345), (12, 343)], [(16, 348), (15, 180), (17, 12)]):
        b(I, P, 9, 1.25, dry=.12, end=.2, taper=(.01, .01), rough=.22, streak=.6)

@ui(500, 500)
def blot(I, r):
    I.fill([(250 + (150 + 34 * np.sin(5 * a + 1) + 20 * np.sin(9 * a)) * np.cos(a), 250 + (140 + 30 * np.sin(4 * a) + 18 * np.sin(11 * a + 2)) * np.sin(a)) for a in np.linspace(0, 6.28, 60, endpoint=False)], ink=1.6, edge=.2, flow=.2, soft=1, wob=2, smooth_edge=True)
    for _ in range(60):
        a, d = r.uniform(0, 6.28), 150 + 90 * r.random() ** 1.6
        I.dot(250 + d * np.cos(a), 250 + d * np.sin(a), 2 + 15 * r.random() ** 3, 1.5)
    for _ in range(9):
        a = r.uniform(0, 6.28); b(I, [(250 + 130 * np.cos(a), 250 + 130 * np.sin(a)), (250 + 215 * np.cos(a), 250 + 215 * np.sin(a))], r.uniform(8, 20), end=.2, taper=(.02, .7))

@ui(120, 150)
def drop(I, r): I.fill([(60, 12), (78, 50), (100, 86), (98, 118), (60, 138), (22, 118), (20, 86), (42, 50)], ink=1.6, edge=.2, flow=.12, soft=.8, smooth_edge=True)

@ui(260, 260)
def seal(I, r):
    I.fill([(22, 30), (120, 22), (236, 26), (240, 130), (234, 236), (130, 240), (26, 234), (20, 130)], ink=1.5, edge=.25, flow=.3, grain=.5, soft=.8, wob=1.2)

# ── 아이콘: 작게 줄여도 읽히게 굵고 단순하게 ──
@ui(120, 120)
def el_fire(I, r):
    b(I, [(60, 110), (26, 90), (28, 56), (48, 38), (44, 12)], 23, end=.1, taper=(.1, .5)); b(I, [(60, 110), (96, 92), (94, 60), (74, 44), (80, 26)], 23, end=.1, taper=(.1, .5)); b(I, [(60, 104), (54, 78), (66, 58)], 17, end=.1, taper=(.1, .6))

@ui(120, 120)
def el_water(I, r):
    I.fill([(60, 8), (76, 42), (94, 70), (90, 98), (60, 112), (30, 98), (26, 70), (44, 42)], ink=1.5, flow=.1, smooth_edge=True); I.brush([(42, 74), (46, 92), (60, 98)], 8, ink=1, dry=0, end=0, lift=1, taper=(.2, .2))

@ui(120, 120)
def el_wind(I, r):
    b(I, [(8, 44), (56, 44), (86, 38), (90, 20), (74, 14), (66, 24)], 13, end=.1); b(I, [(4, 66), (70, 66), (106, 62), (112, 44), (98, 40)], 13, end=.1); b(I, [(16, 88), (62, 88), (86, 94), (82, 110), (66, 108)], 13, end=.1)

@ui(120, 120)
def el_earth(I, r):
    I.fill([(8, 104), (40, 44), (56, 62), (76, 22), (112, 104)], ink=1.5, flow=.1, soft=.8); I.brush([(76, 30), (70, 52), (82, 66), (76, 84)], 7, ink=1, dry=0, end=.1, lift=1); I.brush([(40, 54), (36, 72), (44, 86)], 6, ink=1, dry=0, end=.1, lift=1)

@ui(120, 120)
def el_light(I, r):
    I.dot(60, 60, 21, 1.5, rough=.05)
    for a in np.linspace(0, 6.28, 9)[:-1]: b(I, [(60 + 32 * np.cos(a), 60 + 32 * np.sin(a)), (60 + 54 * np.cos(a), 60 + 54 * np.sin(a))], 11, dry=0, end=.05, taper=(.1, .4))

@ui(120, 120)
def el_sound(I, r):
    I.fill([(8, 44), (28, 44), (52, 20), (52, 100), (28, 76), (8, 76)], ink=1.5, flow=.1, soft=.8); b(I, [(68, 40), (78, 60), (68, 80)], 11, end=.05); b(I, [(84, 24), (102, 60), (84, 96)], 12, end=.05)

@ui(120, 120)
def fx_dmg(I, r):
    b(I, [(106, 12), (72, 48), (38, 84)], 17, dry=0, end=0, taper=(.4, .02)); b(I, [(22, 66), (40, 80), (56, 98)], 13, dry=0, end=0); b(I, [(36, 84), (14, 106)], 14, dry=0, end=0)

@ui(120, 120)
def fx_block(I, r):
    I.fill([(60, 8), (104, 24), (102, 62), (84, 94), (60, 112), (36, 94), (18, 62), (16, 24)], ink=1.5, flow=.1, soft=.8); I.brush([(60, 24), (60, 94)], 8, ink=1, dry=0, end=0, lift=1); I.brush([(32, 48), (88, 48)], 8, ink=1, dry=0, end=0, lift=1)

@ui(120, 120)
def fx_heal(I, r): b(I, [(60, 12), (60, 108)], 27, dry=0, end=.05, taper=(.02, .04)); b(I, [(12, 60), (108, 60)], 27, dry=0, end=.05, taper=(.02, .04))

@ui(120, 120)
def fx_burn(I, r):
    b(I, [(60, 88), (30, 72), (34, 44), (52, 28), (50, 8)], 19, end=.05, taper=(.1, .5)); b(I, [(60, 88), (90, 72), (86, 46), (72, 34)], 19, end=.05, taper=(.1, .5)); b(I, [(10, 108), (60, 102), (110, 108)], 12, end=.1)

@ui(120, 120)
def fx_slow(I, r):
    b(I, [(60 + (38 - 5 * a) * np.cos(a), 52 + (38 - 5 * a) * np.sin(a)) for a in np.linspace(0, 6.6, 26)][::-1], 11, dry=0, end=.05, taper=(.05, .02)); b(I, [(96, 50), (92, 92), (50, 100), (8, 100)], 15, dry=0, end=.1, taper=(.05, .2)); b(I, [(12, 98), (4, 78)], 6, dry=0, end=0); b(I, [(22, 96), (20, 76)], 6, dry=0, end=0)

@ui(120, 120)
def fx_hush(I, r):
    I.fill([(8, 60), (34, 38), (50, 34), (60, 40), (70, 34), (86, 38), (112, 60), (86, 82), (60, 88), (34, 82)], ink=1.5, flow=.1, soft=.8, smooth_edge=True); I.brush([(14, 60), (60, 58), (106, 60)], 6, ink=1, dry=0, end=0, lift=1)
    for x in (32, 52, 72, 90): I.brush([(x, 46), (x, 74)], 5, ink=1, dry=0, end=0, lift=1)

@ui(120, 120)
def ic_draw(I, r): I.frame([(22, 22), (74, 14), (88, 96), (36, 104)], 10, ink=1.4, dry=0, end=.05); b(I, [(84, 34), (104, 40), (94, 100)], 9, dry=0, end=.1)

@ui(120, 120)
def ic_erase(I, r):
    I.fill([(14, 74), (62, 18), (104, 52), (58, 106)], ink=1.5, flow=.1, soft=1); I.brush([(38, 46), (80, 82)], 7, ink=1, dry=0, end=0, lift=1); b(I, [(60, 112), (112, 110)], 8, dry=0, end=.3)

@ui(120, 120)
def ic_copy(I, r):
    for q, s in ((14, 1.0), (32, .85), (50, .7)): b(I, [(60 + q * np.cos(a), 60 + q * np.sin(a)) for a in np.linspace(-1.1, 1.1, 9)], 11 * s, dry=0, end=.05); b(I, [(60 - q * np.cos(a), 60 + q * np.sin(a)) for a in np.linspace(-1.1, 1.1, 9)], 11 * s, dry=0, end=.05)

@ui(120, 120)
def ic_more(I, r):
    for x, y in ((30, 34), (60, 34), (90, 34), (30, 64), (60, 64), (90, 64), (45, 94), (75, 94)): I.dot(x, y, 10, 1.5, rough=.1)


def paint(k, sc=1.0):
    f, w, h = U[k]
    I = Ink(w, h, sc, seed=500 + sum(map(ord, k)))
    f(I, np.random.default_rng(sum(map(ord, k))))
    if not k.startswith(('el_', 'fx_', 'ic_')): I.feather(1.6, .4)
    return I


if __name__ == '__main__':
    out = sys.argv[1]
    ks = list(U); S = Image.new('RGB', (1560, 900), (120, 110, 100)); x = y = 4; rowh = 0
    for k in ks:
        p = paint(k).preview(); p.thumbnail((250, 190))
        if x + p.width > 1550: x, y, rowh = 4, y + rowh + 6, 0
        S.paste(p, (x, y)); x += p.width + 6; rowh = max(rowh, p.height)
    # 작은 크기로도 읽히는지
    y += rowh + 10; x = 4
    for k in ks:
        if k[:3] in ('el_', 'fx_', 'ic_'): S.paste(paint(k).preview().resize((22, 22), Image.LANCZOS), (x, y)); x += 28
    S.save(out + '/ui.png')
