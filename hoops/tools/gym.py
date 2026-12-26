"""체육관 모델. 게임 좌표(m): x ±12, z -4..32, 높이 9."""
import numpy as np, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from geo import A, Geo
import hoop
X0, X1, Z0, Z1, HT = -12., 12., -4., 32., 9.
WIN = dict(y0=5.0, y1=7.9, z0=.8, w=2.6, step=3.3, n=9)
SUN = (-.77, .60, .22)      # 해가 있는 방향(창문 쪽)
LAMPX, LAMPZ, LAMPY = (-7., -2.4, 2.4, 7.), tuple(2.+4*k for k in range(7)), 7.45
def build():
    g = Geo(); rng = np.random.default_rng(3)
    # 바닥
    g.quad((X0, 0, Z1), (24, 0, 0), (0, 0, -36), 'floor', 1, 1, dens=1.25, tag='floor')
    # 벽: 아래 2.4m는 유광 페인트, 위는 무광
    def wall(o, eu, L):
        o = A(*o); eu = A(*eu); g.quad(o, eu*L, A(0, 2.4, 0), 'walllo', 1, 1, dens=1); g.quad(o+A(0, 2.4, 0), eu*L, A(0, HT-2.4, 0), 'wallhi', 1, 1, uv0=(0, 2.4), dens=.8); n = np.cross(eu, A(0, 1, 0)); g.quad(o+n*.012, eu*L, A(0, .11, 0), 'rubber', int(L/2), 1, lm=False); g.quad(o+n*.012+A(0, .11, 0), eu*L, -n*.012, 'rubber', int(L/2), 1, lm=False)
        g.quad(o+n*.004+A(0, 2.36, 0), eu*L, A(0, .09, 0), 'stripe', 1, 1, dens=1)
    wall((X0, 0, Z0), (1, 0, 0), 24); wall((X1, 0, Z1), (-1, 0, 0), 24); wall((X1, 0, Z0), (0, 0, 1), 36)
    # 창문 벽(x=-12)
    o = A(X0, 0, Z1); eu = A(0, 0, -1); g.quad(o, eu*36, A(0, 2.4, 0), 'walllo', 1, 1, dens=1); g.quad(o+A(0, 2.4, 0), eu*36, A(0, WIN['y0']-2.4, 0), 'wallhi', 1, 1, uv0=(0, 2.4), dens=.8); g.quad(o+A(0, WIN['y1'], 0), eu*36, A(0, HT-WIN['y1'], 0), 'wallhi', 1, 1, uv0=(0, WIN['y1']), dens=.8); g.quad(o+A(.004, 2.36, 0), eu*36, A(0, .09, 0), 'stripe', dens=1); g.quad(o+A(.012, 0, 0), eu*36, A(0, .11, 0), 'rubber', 18, 1, lm=False)
    ed = [Z0]+[v for k in range(WIN['n']) for v in (WIN['z0']+k*WIN['step'], WIN['z0']+k*WIN['step']+WIN['w'])]+[Z1]; H2 = WIN['y1']-WIN['y0']
    for a, b in zip(ed[::2], ed[1::2]): g.quad((X0, WIN['y0'], b), (0, 0, -(b-a)), (0, H2, 0), 'wallhi', uv0=(Z1-b, WIN['y0']), dens=.8)
    D = .34
    for k in range(WIN['n']):
        z0 = WIN['z0']+k*WIN['step']; z1 = z0+WIN['w']; y0, y1 = WIN['y0'], WIN['y1']; xo = X0-D
        g.quad((xo, y0, z1), (D, 0, 0), (0, 0, z0-z1), 'sill', dens=1.2); g.quad((xo, y1, z0), (D, 0, 0), (0, 0, z1-z0), 'wallhi', dens=1); g.quad((xo, y0, z0), (D, 0, 0), (0, H2, 0), 'wallhi', dens=1.0); g.quad((X0, y0, z1), (-D, 0, 0), (0, H2, 0), 'wallhi', dens=1.0)
        g.quad((xo-.03, y0, z1), (0, 0, z0-z1), (0, H2, 0), 'winglass', lm=False, tag='window'); g.parts[-1]['uv'] = np.array([[0, 0], [1, 0], [0, 1], [1, 1]], float)+[k, 0]
        fr = 'frame'; b = .028
        for z in np.linspace(z0, z1, 5): g.box((xo-.02, y0, z-(b if z0 < z < z1 else .035)), (xo+.05, y1, z+(b if z0 < z < z1 else .035)), fr, 'XzZ', lm=False, div=.7)
        for y in np.linspace(y0, y1, 4): g.box((xo-.02, y-(b if y0 < y < y1 else .035), z0), (xo+.045, y+(b if y0 < y < y1 else .035), z1), fr, 'XyY', lm=False, div=.7)
    # 천장: 골강판, 트러스, 도리
    g.quad((X0, HT, Z0), (24, 0, 0), (0, 0, 36), 'deck', 1, 1, dens=.55)
    for x in np.arange(-10, 11, 2.): g.box((x-.045, HT-.16, Z0), (x+.045, HT-.01, Z1), 'steelw', 'xXy', lm=False, div=2)
    for z in np.arange(-2, 31, 4.):
        yt, yb = HT-.24, HT-1.02
        for y in (yt, yb):
            for s in (-1, 1): g.box((X0, y-.035, z+s*.012), (X1, y+.035, z+s*.05), 'steelw', 'yYzZ', lm=False, div=1.2)
        n = 20; xs = np.linspace(X0+.3, X1-.3, n+1)
        for i in range(n): a, b = (yb, yt) if i % 2 else (yt, yb); g.tube([(xs[i], a, z), (xs[i+1], b, z)], .016, 'steelw', 6, caps=False)
    # 조명: 원판형 고천장등
    for x in LAMPX:
        for z in LAMPZ:
            y = LAMPY; o = A(x, y, z); g.lathe([(.0, .20), (.055, .20), (.07, .185), (.075, .12), (.10, .095), (.155, .085), (.185, .055), (.19, .02), (.186, 0), (.172, 0), (.170, .012)], 'lampbody', 24, o=o)
            for q in np.arange(12)*np.pi/6: c, s = np.cos(q), np.sin(q); g.box(o+A(.10*c-.004, .085, .10*s-.004), o+A(.10*c+.004, .15, .10*s+.004), 'lampbody', 'xXzZY', lm=False)
            a = np.linspace(0, 2*np.pi, 25)[:-1]; p = np.r_[[o+A(0, .012, 0)], o+np.stack([np.cos(a)*.171, 0*a+.012, np.sin(a)*.171], 1)]; g.add(p, np.tile([0, -1., 0], (25, 1)), np.r_[[[.5, .5]], np.stack([.5+.5*np.cos(a), .5+.5*np.sin(a)], 1)], [(0, 1+i, 1+(i+1) % 24) for i in range(24)], 'lamp', None, 'lamp')
            g.tube([(x, y+.20, z), (x, HT-1.02, z)], .006, 'cable', 5, caps=False); g.tube([(x+.02, y+.16, z), (x+.10, y+.45, z), (x+.03, HT-1.0, z)], .005, 'cable', 5, caps=False)
    # 덕트
    zz = np.arange(Z0+.5, Z1-.4, .5); g.tube([(9.4, 7.55, z) for z in zz], np.where(np.arange(len(zz)) % 4 == 0, .372, .36), 'galv', 28, uvs=1)
    for z in np.arange(0, 31, 4.): g.tube([(9.4+.38*np.cos(q), 7.55+.38*np.sin(q), z) for q in np.linspace(0, 2*np.pi, 25)[:-1]], .008, 'steel', 5, closed=True); g.tube([(9.4, 7.93, z), (9.4, HT-1, z)], .006, 'cable', 5, caps=False); g.box((9.0, 7.12, z+1.2), (9.5, 7.26, z+1.75), 'galv', lm=False)
    # 소방 배관과 스프링클러
    for x in (-4.7, 4.7):
        g.tube([(x, HT-1.18, Z0), (x, HT-1.18, 14), (x, HT-1.18, Z1)], .024, 'redpipe', 8)
        for z in np.arange(-2, 31, 3.): g.tube([(x, HT-1.18, z), (x, HT-1.27, z)], .012, 'steel', 6); g.lathe([(0, 0), (.022, .002), (.024, .006)], 'steel', 8, o=(x, HT-1.285, z))
    # 관중석(접이식)
    zA, zB, n, dx, dy = 3., 25., 6, .52, .33; xb = 9.05
    for i in range(n):
        x = xb+i*dx; y = (i+1)*dy; g.quad((x, y-.02, zA), (0, 0, zB-zA), (dx+.02, 0, 0), 'bleachtread', 1, 1, dens=1.1); g.quad((x+.03, y-dy, zA), (0, 0, zB-zA), (0, dy-.03, 0), 'bleachriser', 1, 1, dens=1.0)
        for (a, b) in ((zA, 9.6), (10.8, 17.2), (18.4, zB)):
            m = int(np.ceil((b-a)/2.4)); e = np.linspace(a, b, m+1)
            for u, w in zip(e[:-1], e[1:]):
                g.box((x-.02, y+.055, u+.004), (x+.235, y+.095, w-.004), 'bleachwood', dens=1.6, faces='xXzZY', uvs=1); g.quad((x-.02, y+.055, u), (.255, 0, 0), (0, 0, w-u), 'bleachwood', lm=False)
                for zc in (u+.3, w-.3): g.box((x+.02, y-.02, zc-.02), (x+.20, y+.055, zc+.02), 'steelg', lm=False)
        for a, b in ((9.6, 10.8), (17.2, 18.4)): g.box((x-.01, y-.17, a+.05), (x+.24, y-.02, b-.05), 'bleachtread', 'xYzZ', lm=False, div=.4)
    for z, s in ((zA, 1), (zB, -1)):
        q = [(xb, 0, z)]+[p for i in range(n) for p in ((xb+i*dx, (i+1)*dy-.02, z), (xb+(i+1)*dx, (i+1)*dy-.02, z))]+[(xb+n*dx, 0, z)]
        for i in range(n): lo = A(xb+i*dx, 0, z); g.quad(lo if s < 0 else lo+A(dx, 0, 0), A(dx*(1 if s < 0 else -1), 0, 0), A(0, (i+1)*dy-.02, 0), 'bleachriser', dens=.7)
        for i in (0, 2, 4, 5): g.tube([(xb+i*dx+.1, (i+1)*dy, z-s*.0+s*.03), (xb+i*dx+.1, (i+1)*dy+.95, z+s*.03)], .019, 'steelg', 8)
        g.tube([(xb+.1, dy+.95, z+s*.03), (xb+5*dx+.1, 6*dy+.95, z+s*.03)], .021, 'steelg', 8); g.tube([(xb+.1, dy+.5, z+s*.03), (xb+5*dx+.1, 6*dy+.5, z+s*.03)], .015, 'steelg', 8)
    # 벽 보호 매트
    for zw, s in ((Z0, 1), (Z1, -1)):
        for k in range(6): x = -3.6+k*1.2; g.rbox((x+.004, .12, zw), (x+1.196, 2.02, zw+s*.055), .022, 'wallpad', seg=3)
    # 문(왼쪽 앞), 비상구 표시등
    def door(xc, zw, s):
        w, h = .96, 2.12; F = 'doorframe'
        for sx in (-1, 1): g.box((xc+sx*(w+.02), 0, zw), (xc+sx*(w+.09), h+.09, zw+s*.06), F, lm=False, div=.5)
        g.box((xc-w-.09, h+.02, zw), (xc+w+.09, h+.09, zw+s*.06), F, lm=False, div=.5)
        for sx in (-1, 1):
            a, b = sorted((xc+sx*.006, xc+sx*w)); g.box((a, .01, zw), (b, h+.01, zw+s*.028), 'door', dens=1.5); hx = xc+sx*.30; g.box((hx-.09, 1.05, zw+s*.028), (hx+.09, 1.85, zw+s*.032), 'doorglass', lm=False); fr = .02
            for lo, hi in (((hx-.11, 1.03), (hx+.11, 1.05)), ((hx-.11, 1.85), (hx+.11, 1.87)), ((hx-.11, 1.03), (hx-.09, 1.87)), ((hx+.09, 1.03), (hx+.11, 1.87))): g.box((lo[0], lo[1], zw+s*.028), (hi[0], hi[1], zw+s*.038), 'steelg', lm=False)
            g.rbox((a+.08, .92, zw+s*.05), (b-.08, .985, zw+s*.085), .012, 'steel'); [g.box((u-.03, .91, zw+s*.028), (u+.03, .995, zw+s*.06), 'steelg', lm=False) for u in (a+.10, b-.10)]; g.box((a+.02, .02, zw+s*.028), (b-.02, .24, zw+s*.031), 'steel', lm=False)
        g.box((xc-.19, h+.22, zw), (xc+.19, h+.42, zw+s*.07), 'steelw', lm=False); i = len(g.parts); a, b = ((xc-.18, h+.23, zw+s*.071), (.36, 0, 0)) if s > 0 else ((xc+.18, h+.23, zw+s*.071), (-.36, 0, 0)); g.quad(a, b, (0, .18, 0), 'exitsign', lm=False); g.parts[-1]['uv'] = np.array([[0, 0], [1, 0], [0, 1], [1, 1]], float)
    door(-9.3, Z0, 1); door(9.0, Z1, -1)
    # 전광판, 현수막, 시계, 스피커
    def panel(c, w, h, zw, s, mat, thick=.12, frame='steelk'):
        x, y = c; g.box((x-w/2-.05, y-h/2-.05, zw), (x+w/2+.05, y+h/2+.05, zw+s*thick), frame, lm=False, div=1.); a, b = ((x-w/2, y-h/2, zw+s*(thick+.002)), (w, 0, 0)) if s > 0 else ((x+w/2, y-h/2, zw+s*(thick+.002)), (-w, 0, 0)); g.quad(a, b, (0, h, 0), mat, lm=False, tag=mat); g.parts[-1]['uv'] = np.array([[0, 0], [1, 0], [0, 1], [1, 1]], float)
    panel((6.35, 5.05), 3.2, 1.6, Z0, 1, 'score'); panel((-6.35, 5.05), 3.2, 1.6, Z1, -1, 'score')
    def banner(x, y, w, h, zw, s, k):
        nx, ny = 10, 12; a, b = np.meshgrid(np.linspace(0, 1, nx+1), np.linspace(0, 1, ny+1)); a, b = a.ravel(), b.ravel(); wv = .018*np.sin(a*9+k*2)*(1-b)**.6+.012*np.sin(a*17+k)*(1-b); p = np.stack([x+(a-.5)*w*s, y+(b-.5)*h, zw+s*(.05+wv)], 1); t = [q for j in range(ny) for i in range(nx) for q in ((j*(nx+1)+i, j*(nx+1)+i+1, (j+1)*(nx+1)+i+1), (j*(nx+1)+i, (j+1)*(nx+1)+i+1, (j+1)*(nx+1)+i))]; e = p.reshape(ny+1, nx+1, 3); n = np.cross(np.gradient(e, axis=1), np.gradient(e, axis=0)); n = n/np.linalg.norm(n, axis=-1, keepdims=True); g.add(p, n.reshape(-1, 3), np.stack([(a+k)/6, b], 1), t, 'banner', None, 'banner'); g.tube([(x-w/2-.06, y+h/2, zw+s*.05), (x+w/2+.06, y+h/2, zw+s*.05)], .014, 'steel', 8)
    for k in range(4): banner(-9.6+k*1.55, 5.1, 1.15, 2.1, Z0, 1, k)
    banner(-3.0, 5.6, 1.15, 2.1, Z1, -1, 4); banner(3.0, 5.6, 1.15, 2.1, Z1, -1, 5)
    g.lathe([(0, .03), (.20, .03), (.215, .035), (.225, .02), (.225, 0)], 'steelk', 32, o=(3.55, 6.9, Z0), axis='z'); g.quad((3.35, 6.7, Z0+.032), (.4, 0, 0), (0, .4, 0), 'clock', lm=False); g.parts[-1]['uv'] = np.array([[0, 0], [1, 0], [0, 1], [1, 1]], float)
    for x, zw, s in ((-11.2, Z0, 1), (11.2, Z0, 1), (-11.2, Z1, -1), (11.2, Z1, -1)): g.rbox((x-.24, 6.3, zw+s*.10), (x+.24, 7.05, zw+s*.46), .02, 'speaker'); g.box((x-.03, 6.6, zw), (x+.03, 6.75, zw+s*.10), 'steel', lm=False)
    # 배선관, 콘센트, 배전함
    for pts in ([(-7.7, 2.6, Z0+.02), (-7.7, 3.5, Z0+.02), (-7.7, 8.2, Z0+.02)], [(4.4, .4, Z0+.02), (4.4, 2.6, Z0+.02), (4.4, 4.2, Z0+.02), (5.0, 4.25, Z0+.02)]): g.tube(pts, .012, 'steelg', 8)
    g.rbox((10.0, 1.2, Z0), (10.55, 2.0, Z0+.10), .01, 'steelg'); [g.rbox((x-.04, .36, Z0), (x+.04, .48, Z0+.012), .004, 'plastw') for x in (4.4, -5.4)]
    # 공 거치대
    bx, bz = 8.0, -3.25
    for sx in (-1, 1):
        for sz in (-1, 1): g.tube([(bx+sx*.62, .10, bz+sz*.20), (bx+sx*.62, 1.12, bz+sz*.20)], .014, 'steelk', 8); g.lathe([(0, -.03), (.03, -.03), (.035, 0), (.03, .03), (0, .03)], 'rubber', 12, o=(bx+sx*.62, .04, bz+sz*.20), axis='x')
        for y in (.30, .66, 1.02): g.tube([(bx+sx*.62, y, bz-.20), (bx+sx*.62, y, bz+.20)], .011, 'steelk', 6)
    for y in (.30, .66, 1.02):
        for sz in (-1, 1): g.tube([(bx-.62, y, bz+sz*.075), (bx+.62, y, bz+sz*.075)], .011, 'steelk', 8)
    balls = [(bx-.45+.26*i, y+.105, bz) for y in (.30, .66, 1.02) for i in range(4) if not (y > 1 and i == 2)]
    # 선수 벤치와 소품
    sx0, z0, z1 = -10.4, 5.2, 9.2; g.rbox((sx0-.17, .43, z0), (sx0+.17, .47, z1), .012, 'bleachwood')
    for z in (z0+.3, (z0+z1)/2, z1-.3): g.tube([(sx0-.14, .02, z), (sx0-.10, .42, z)], .017, 'steelk', 8); g.tube([(sx0+.14, .02, z), (sx0+.10, .42, z)], .017, 'steelk', 8); g.tube([(sx0-.13, .15, z), (sx0+.13, .15, z)], .013, 'steelk', 8)
    def bottle(x, y, z, m): g.lathe([(0, 0), (.032, 0), (.036, .006), (.036, .07), (.033, .085), (.036, .10), (.036, .15), (.030, .175), (.016, .19), (.014, .20)], m, 18, o=(x, y, z)); g.lathe([(0, .222), (.015, .222), (.017, .218), (.017, .198)], 'plastw', 14, o=(x, y, z))
    for x, z, m in ((sx0+.05, 5.62, 'bottleb'), (sx0-.06, 5.78, 'bottleb'), (sx0+.08, 8.75, 'bottlec')): bottle(x, .47, z, m)
    bottle(sx0+.42, 0, 6.3, 'bottlec')
    # 수건: 벤치 위에 걸친 천
    nx, ny = 26, 16; a, b = np.meshgrid(np.linspace(0, 1, nx+1), np.linspace(0, 1, ny+1)); u = (a.ravel()-.32)*.62; w = (b.ravel()-.5)*.36; ed = .175; h = np.where(u > ed, -(u-ed), 0); xx = np.where(u > ed, ed+.012, u); p = np.stack([sx0+xx+.010*np.sin(w*34+1)*(h < 0), .482+h+.006*np.sin(u*40+w*18)+.007*np.sin(w*30)*(h == 0), 7.35+w+.03*np.sin(u*7)], 1); e = p.reshape(ny+1, nx+1, 3); n = np.cross(np.gradient(e, axis=0), np.gradient(e, axis=1)); n /= np.linalg.norm(n, axis=-1, keepdims=True); t = [q for j in range(ny) for i in range(nx) for q in ((j*(nx+1)+i, (j+1)*(nx+1)+i+1, j*(nx+1)+i+1), (j*(nx+1)+i, (j+1)*(nx+1)+i, (j+1)*(nx+1)+i+1))]; g.add(p, n.reshape(-1, 3), np.stack([a.ravel()*.62, b.ravel()*.36], 1), t, 'towel')
    # 운동 가방
    g.rbox((sx0-.45, .0, 8.0), (sx0-.10+.02, .30, 8.62), .10, 'bag', seg=4); g.tube([(sx0-.30, .28, 8.15), (sx0-.28, .40, 8.25), (sx0-.28, .41, 8.36), (sx0-.30, .28, 8.46)], .011, 'steelk', 6)
    # 원뿔 표지
    for x, z in ((-10.9, 2.2), (-10.75, 2.55)): g.lathe([(.022, .30), (.028, .30), (.105, .02), (.15, .018), (.15, 0)], 'cone', 20, o=(x, 0, z))
    hoop.goal(g, 'gym'); i1 = len(g.parts); hoop.goal(g, 'gym'); g.xform(i1, np.diag([-1., 1, -1]), (0, 0, 28.))
    for q in g.parts[i1:]: q['tag'] = 'far_'+(q['tag'] or '')
    return g, dict(balls=balls, lamps=[(x, LAMPY, z) for x in LAMPX for z in LAMPZ], win=WIN, sun=SUN)
def direct(P, V):
    """천장등의 직접광(방향별 복사조도/π). 등은 아래를 보는 원판"""
    L = np.array([(x, LAMPY, z) for x in LAMPX for z in LAMPZ]); d = L[None]-P[:, None]; r2 = (d**2).sum(-1); d = d/np.sqrt(r2)[..., None]; k = 560*np.pi*.171**2*np.maximum(d[..., 1], 0)/(np.pi*r2); return np.einsum('pl,pln->pn', k, np.maximum(np.einsum('plc,nc->pln', d, V), 0))[..., None]*np.array([1, .93, .84])
if __name__ == '__main__':
    g, m = build(); print('부품', len(g.parts), '정점', sum(len(q['p']) for q in g.parts), '삼각형', sum(len(q['t']) for q in g.parts)); print('라이트맵 채움', g.pack(4096, 58.)); import collections; c = collections.Counter(); [c.update({q['mat']: len(q['t'])}) for q in g.parts]; print(c.most_common(12))
