"""농구대. 백보드 앞면 z=1.2, 림 중심 (0,3.05,1.575). 게임 좌표."""
import numpy as np
from geo import A, Geo
def goal(g, kind='gym', dyn=True):
    """dyn: 림·유리는 게임에서 따로 움직이므로 태그를 단다"""
    i0 = len(g.parts); W, Hh, y0, zf = 1.8, 1.05, 2.9, 1.2; t = .018
    # 유리판 (앞·뒤·옆면)
    g.quad((-W/2, y0, zf), (W, 0, 0), (0, Hh, 0), 'board', 1, 1, uvs=1, lm=False, tag='glass'); g.parts[-1]['uv'] = np.array([[0, 0], [1, 0], [0, 1], [1, 1]], float)
    g.quad((W/2, y0, zf-t), (-W, 0, 0), (0, Hh, 0), 'boardback', 1, 1, lm=False, tag='glass'); g.parts[-1]['uv'] = np.array([[1, 0], [0, 0], [1, 1], [0, 1]], float)
    # 알루미늄 테두리
    f = .032
    for lo, hi in (((-W/2-.008, y0-.008, zf-t-.03), (W/2+.008, y0+f, zf-t+.002)), ((-W/2-.008, y0+Hh-f, zf-t-.03), (W/2+.008, y0+Hh+.008, zf-t+.002)), ((-W/2-.008, y0+f, zf-t-.03), (-W/2+f, y0+Hh-f, zf-t+.002)), ((W/2-f, y0+f, zf-t-.03), (W/2+.008, y0+Hh-f, zf-t+.002))): g.box(lo, hi, 'alu', lm=False, div=.3)
    for lo, hi in (((-W/2-.008, y0-.008, zf-t), (W/2+.008, y0-.0, zf+.001)), ((-W/2-.008, y0+Hh, zf-t), (W/2+.008, y0+Hh+.008, zf+.001)), ((-W/2-.008, y0, zf-t), (-W/2, y0+Hh, zf+.001)), ((W/2, y0, zf-t), (W/2+.008, y0+Hh, zf+.001))): g.box(lo, hi, 'alu', lm=False)
    # 아래쪽 보호 패드
    pad = 'padhoop'
    g.rbox((-W/2-.03, y0-.055, zf-.075), (W/2+.03, y0+.012, zf+.022), .018, pad)
    for sx in (-1, 1): g.rbox((sx*(W/2+.032), y0-.055, zf-.075), (sx*(W/2-.012), y0+.36, zf+.022), .018, pad)
    # 림: 링, 받침, 버팀쇠, 그물 고리
    R, r, c = .2286+.009, .009, A(0, 3.05, 1.575); a = np.linspace(0, 2*np.pi, 73)[:-1]
    g.tube(c+np.stack([np.cos(a), 0*a, np.sin(a)], 1)*R, r, 'rim', 12, closed=True, tag='rim')
    g.box((-.075, 2.975, zf+.001), (.075, 3.075, zf+.012), 'rim', lm=False, tag='rim'); g.box((-.055, 2.985, zf+.012), (.055, 3.055, zf+.105), 'rim', lm=False, tag='rim'); g.box((-.062, 3.044, zf+.012), (.062, 3.052, c[2]-R+.004), 'rim', lm=False, tag='rim')
    for sx in (-1, 1):
        g.tube([(sx*.05, 2.992, zf+.02), (sx*.075, 3.0, zf+.09), (sx*.175, 3.036, c[2]-.150)], .0065, 'rim', 8, tag='rim')
        for y in (2.99, 3.06): g.tube([(sx*.062, y, zf+.011), (sx*.062, y, zf+.02)], .008, 'steel', 6, tag='rim')
    for k in range(12):
        q = (k+.5)/12*2*np.pi; p = c+A(np.cos(q)*R, -r, np.sin(q)*R); tn = A(-np.sin(q), 0, np.cos(q)); g.tube([p-tn*.012+A(0, .003, 0), p-tn*.010-A(0, .012, 0), p-A(0, .018, 0), p+tn*.010-A(0, .012, 0), p+tn*.012+A(0, .003, 0)], .0024, 'rim', 5, caps=False, tag='rim')
    # 뒤쪽 골조
    zb = zf-t-.055; S = 'hoopsteel'
    for sx in (-1, 1): g.box((sx*.62-.025, y0+.02, zb-.025), (sx*.62+.025, y0+Hh-.02, zb+.025), S, lm=False, div=.4)
    for y in (y0+.06, y0+.30, y0+Hh-.06): g.box((-.62, y-.02, zb-.02), (.62, y+.02, zb+.02), S, lm=False, div=.4)
    g.box((-.11, y0+.02, zb-.012), (.11, y0+.30, zf-t), S, lm=False)
    if kind == 'gym':
        for sx in (-1, 1):
            x = sx*.62; g.tube([(x, 2.98, zb-.07), (x, 4.6, zb-.07), (x, 8.15, zb-.07)], .038, S, 12); g.tube([(x, 4.3, zb-.09), (x, 8.12, -2.35)], .030, S, 10); g.tube([(x, 6.2, zb-.07), (x, 8.12, zb+1.3)], .022, S, 8)
            for y in (3.0, 3.9): g.box((x-.05, y-.04, zb-.10), (x+.05, y+.04, zb-.02), 'steel', lm=False)
        for y, z in ((4.3, zb-.07), (6.2, zb-.07), (8.0, zb-.07)): g.tube([(-.62, y, z), (.62, y, z)], .024, S, 10)
        g.tube([(-.62, 4.35, zb-.07), (.62, 6.15, zb-.07)], .014, S, 8); g.tube([(.62, 4.35, zb-.075), (-.62, 6.15, zb-.075)], .014, S, 8)
        g.box((-.9, 8.10, zb-.13), (.9, 8.20, zb-.01), S, lm=False, div=.5); g.box((-.9, 8.08, -2.42), (.9, 8.16, -2.30), S, lm=False, div=.5)
        # 접이식 백스톱 케이블과 모터
        g.tube([(0, 6.2, zb-.07), (0, 8.7, -1.4)], .005, 'cable', 5); g.rbox((-.16, 8.35, -1.62), (.16, 8.62, -1.25), .03, 'steel')
    else:
        # 공원: 굵은 기둥과 팔
        P = A(0, 0, -.55); g.tube([P, P+A(0, 2.4, 0), P+A(0, 2.95, .03), P+A(0, 3.28, .20), P+A(0, 3.46, .52), P+A(0, 3.50, zb-.55-.55+.52)], [.084]*6, S, 20); g.box((-.17, 3.36, zb-.055), (.17, 3.62, zb-.02), S, lm=False)
        for sx in (-1, 1): g.tube([(sx*.07, 2.62, -.50), (sx*.40, 3.02, zb-.03)], .021, S, 10); g.tube([(sx*.07, 3.30, -.32), (sx*.46, 3.78, zb-.03)], .021, S, 10)
        g.lathe([(0, .036), (.17, .036), (.18, .03), (.18, 0)], S, 28, o=P+A(0, .002, 0)); [g.lathe([(0, .062), (.013, .062), (.015, .058), (.015, .034)], 'steel', 8, o=P+A(.14*np.cos(q), .002, .14*np.sin(q))) for q in np.arange(6)*np.pi/3+.3]
        # 기둥 보호 패드(끈 달린 비닐)
        g.lathe([(.088, 2.02), (.128, 2.02), (.138, 2.00), (.140, 1.0), (.139, .26), (.128, .235), (.088, .235)], 'padpole', 28, o=P)
    return i0
