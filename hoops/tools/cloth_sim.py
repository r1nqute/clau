"""유니폼 재단(2D 패턴) -> 몸에 입히기 -> XPBD 천 시뮬레이션. 실제 옷처럼 패턴 길이가 곧 천의 원래 길이가 된다."""
import numpy as np, numba as nb
from scipy.spatial import Delaunay, cKDTree

# ---------------------------------------------------------------- 패턴 삼각화
def bez(p0, p1, p2, p3, n):
    t = np.linspace(0, 1, n)[:, None]; return (1-t)**3*np.array(p0)+3*(1-t)**2*t*np.array(p1)+3*(1-t)*t*t*np.array(p2)+t**3*np.array(p3)
def resample(P, n):
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, d[-1], n); return np.stack([np.interp(t, d, P[:, k]) for k in (0, 1)], 1)
def length(P): return np.linalg.norm(np.diff(np.asarray(P, float), axis=0), axis=1).sum()
def inside(P, q):
    x, y = q[:, 0], q[:, 1]; a = P; b = np.roll(P, -1, 0); c = np.zeros(len(q), bool)
    for (x0, y0), (x1, y1) in zip(a, b):
        k = ((y0 > y) != (y1 > y)); c ^= k & (x < (x1-x0)*(y-y0)/(y1-y0+1e-30)+x0)
    return c
def segdist(P, q):
    a = P; b = np.roll(P, -1, 0); d = np.full(len(q), 1e9)
    for p0, p1 in zip(a, b):
        v = p1-p0; t = np.clip(((q-p0)@v)/(v@v+1e-30), 0, 1); d = np.minimum(d, np.linalg.norm(q-(p0+t[:, None]*v), axis=1))
    return d
def triangulate(poly, h, seed=1):
    """경계점 순서를 유지한 채 안쪽을 육각 격자로 채운다"""
    lo, hi = poly.min(0), poly.max(0); r = np.random.default_rng(seed); G = []
    for j, y in enumerate(np.arange(lo[1], hi[1]+h, h*.866)):
        for x in np.arange(lo[0]+(j % 2)*h/2, hi[0]+h, h): G.append((x, y))
    G = np.array(G)+r.uniform(-.06, .06, (len(G), 2))*h
    G = G[inside(poly, G)]; G = G[segdist(poly, G) > h*.62]; V = np.r_[poly, G]
    T = Delaunay(V).simplices; c = V[T].mean(1); T = T[inside(poly, c)]
    a = V[T]; ar = (a[:, 1, 0]-a[:, 0, 0])*(a[:, 2, 1]-a[:, 0, 1])-(a[:, 1, 1]-a[:, 0, 1])*(a[:, 2, 0]-a[:, 0, 0]); T = T[np.abs(ar) > 1e-9*0+1e-10]; ar = ar[np.abs(ar) > 1e-10]
    T[ar < 0] = T[ar < 0][:, ::-1]
    return V, T

# ---------------------------------------------------------------- 솔버
@nb.njit(cache=True, fastmath=True)
def solve_edges(p, w, e, L, comp, lam, dt):
    a = comp/(dt*dt)
    for k in range(len(e)):
        i, j = e[k, 0], e[k, 1]; dx = p[i, 0]-p[j, 0]; dy = p[i, 1]-p[j, 1]; dz = p[i, 2]-p[j, 2]; d = (dx*dx+dy*dy+dz*dz)**.5
        if d < 1e-9: continue
        ws = w[i]+w[j]
        if ws == 0: continue
        C = d-L[k]; ak = a[k] if C > 0 else a[k]*6   # 눌릴 때는 훨씬 부드럽다(주름이 생기게)
        dl = -C/(ws+ak); s = dl/d
        p[i, 0] += w[i]*s*dx; p[i, 1] += w[i]*s*dy; p[i, 2] += w[i]*s*dz; p[j, 0] -= w[j]*s*dx; p[j, 1] -= w[j]*s*dy; p[j, 2] -= w[j]*s*dz
@nb.njit(cache=True, fastmath=True)
def solve_bend(p, w, q, Q, comp, dt):
    for k in range(len(q)):
        a = comp[k]/(dt*dt); g = np.zeros((4, 3)); C = 0.
        for x in range(4):
            for y in range(4):
                for c in range(3): g[x, c] += Q[k, x]*Q[k, y]*p[q[k, y], c]
        ws = 0.
        for x in range(4):
            i = q[k, x]
            for c in range(3): C += .5*g[x, c]*p[i, c]; ws += w[i]*g[x, c]*g[x, c]
        if ws < 1e-12: continue
        s = -C/(ws+a)
        for x in range(4):
            i = q[k, x]
            for c in range(3): p[i, c] += w[i]*s*g[x, c]
@nb.njit(cache=True, fastmath=True)
def solve_plane(p, x, w, q, n, th, mu):
    for i in range(len(p)):
        if w[i] == 0: continue
        d = (p[i, 0]-q[i, 0])*n[i, 0]+(p[i, 1]-q[i, 1])*n[i, 1]+(p[i, 2]-q[i, 2])*n[i, 2]-th
        if d < 0:
            for c in range(3): p[i, c] -= d*n[i, c]
            dx = p[i, 0]-x[i, 0]; dy = p[i, 1]-x[i, 1]; dz = p[i, 2]-x[i, 2]; dn = dx*n[i, 0]+dy*n[i, 1]+dz*n[i, 2]
            tx = dx-dn*n[i, 0]; ty = dy-dn*n[i, 1]; tz = dz-dn*n[i, 2]; tl = (tx*tx+ty*ty+tz*tz)**.5
            if tl > 1e-9:
                f = min(1., mu*(-d)/tl); p[i, 0] -= f*tx; p[i, 1] -= f*ty; p[i, 2] -= f*tz
@nb.njit(cache=True, fastmath=True)
def solve_pairs(p, w, pr, r):
    for k in range(len(pr)):
        i, j = pr[k, 0], pr[k, 1]; dx = p[i, 0]-p[j, 0]; dy = p[i, 1]-p[j, 1]; dz = p[i, 2]-p[j, 2]; d = (dx*dx+dy*dy+dz*dz)**.5; ws = w[i]+w[j]
        if d < r and d > 1e-9 and ws > 0:
            s = (r-d)/d/ws*.5; p[i, 0] += w[i]*s*dx; p[i, 1] += w[i]*s*dy; p[i, 2] += w[i]*s*dz; p[j, 0] -= w[j]*s*dx; p[j, 1] -= w[j]*s*dy; p[j, 2] -= w[j]*s*dz

@nb.njit(cache=True, fastmath=True)
def solve_tether(p, w, t, m):
    for i in range(len(p)):
        if w[i] == 0: continue
        dx = p[i, 0]-t[i, 0]; dy = p[i, 1]-t[i, 1]; dz = p[i, 2]-t[i, 2]; d = (dx*dx+dy*dy+dz*dz)**.5
        if d > m[i]:
            s = m[i]/d; p[i, 0] = t[i, 0]+dx*s; p[i, 1] = t[i, 1]+dy*s; p[i, 2] = t[i, 2]+dz*s

class Cloth:
    tgt = None; tmax = None      # 피부를 따라가는 위치와 거기서 벗어날 수 있는 거리
    def __init__(s, x, tris, uv_tri, h, stretch=2e-7, bend=2.5e-5, waist=None):
        """x:(n,3) 초기 위치, tris:(m,3) 정점, uv_tri:(m,3,2) 패턴 좌표(m)"""
        s.x = x.astype(np.float64).copy(); s.v = np.zeros_like(s.x); s.t = tris; s.h = h; s.w = np.ones(len(x))
        ed = {}
        for f, u in zip(tris, uv_tri):
            for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
                k = (min(f[a], f[b]), max(f[a], f[b])); ed.setdefault(k, []).append(np.linalg.norm(u[a]-u[b]))
        s.e = np.array(list(ed)); s.L = np.array([np.mean(q) for q in ed.values()])
        r = np.random.default_rng(0); o = r.permutation(len(s.e)); s.e = s.e[o]; s.L = s.L[o]; s.ec = np.full(len(s.e), stretch)
        s._bend_setup(tris, uv_tri); s.bc = np.full(len(s.qi), bend)
        nb_ = [set() for _ in x]
        for i, j in s.e: nb_[i].add(j); nb_[j].add(i)
        s.nbr = nb_; s.pairs = np.zeros((0, 2), int)
    def _bend_setup(s, tris, uv):
        # 등척 굽힘: 두 삼각형을 펼친 상태의 cotan 계수
        E = {}
        for f, u in zip(tris, uv):
            for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
                i, j = f[a], f[b]; pa, pb, pc = u[a], u[b], u[c]
                cot = lambda p, q, r: ((q-p)@(r-p))/(abs((q-p)[0]*(r-p)[1]-(q-p)[1]*(r-p)[0])+1e-12)
                ca, cb = cot(pa, pb, pc), cot(pb, pa, pc); A = abs((pb-pa)[0]*(pc-pa)[1]-(pb-pa)[1]*(pc-pa)[0])/2
                if i > j: i, j, ca, cb = j, i, cb, ca
                E.setdefault((i, j), []).append((f[c], ca, cb, A))
        qi, Q = [], []
        for (i, j), l in E.items():
            if len(l) != 2: continue
            (k1, a1, b1, A1), (k2, a2, b2, A2) = l
            K = np.array([b1+b2, a1+a2, -(a1+b1), -(a2+b2)])*np.sqrt(3/(A1+A2)); Q.append(K*.02); qi.append((i, j, k1, k2))
        s.qi = np.array(qi); s.QK = np.array(Q)
        o = np.random.default_rng(1).permutation(len(qi)); s.qi = s.qi[o]; s.QK = s.QK[o]
    def normals(s, x=None):
        x = s.x if x is None else x; a = x[s.t]; n = np.cross(a[:, 1]-a[:, 0], a[:, 2]-a[:, 0]); N = np.zeros_like(x)
        for k in range(3): np.add.at(N, s.t[:, k], n)
        return N/np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    def step(s, col, dt=1/60, sub=14, g=9.8, damp=.6, th=.004, mu=.45, selfr=None, colevery=4):
        """col: (점, 법선) 콜라이더 표본 또는 그것을 돌려주는 함수(진행률)"""
        d = dt/sub; r = selfr or s.h*.82
        for k in range(sub):
            if k % colevery == 0:
                P, N, tree = col((k)/sub) if callable(col) else col
                dd, i = tree.query(s.x+s.v*d*colevery*.5, workers=-1); s.cq = P[i]; s.cn = N[i]
            if k == 0:
                pr = cKDTree(s.x).query_pairs(r*1.05, output_type='ndarray')
                s.pairs = np.array([(i, j) for i, j in pr if j not in s.nbr[i]], np.int64).reshape(-1, 2)
            s.v[:, 1] -= g*d; s.v *= max(0, 1-damp*d); s.v[s.w == 0] = 0; p = s.x+s.v*d
            solve_edges(p, s.w, s.e, s.L, s.ec, s.L, d); solve_bend(p, s.w, s.qi, s.QK, s.bc, d)
            if len(s.pairs): solve_pairs(p, s.w, s.pairs, r*.8)
            if s.tgt is not None: solve_tether(p, s.w, s.tgt, s.tmax)
            solve_plane(p, s.x, s.w, s.cq, s.cn, th, mu)
            s.v = (p-s.x)/d; sp = np.linalg.norm(s.v, axis=1, keepdims=True); s.v *= np.minimum(1, 6/np.maximum(sp, 1e-9)); s.x = s.x+s.v*d

def sample_surface(v, f, per=1.0e-4, seed=0):
    """삼각/사각면 표본점과 부드러운 법선. per: 표본 하나가 맡는 넓이(m²)"""
    t = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) if f.shape[1] == 4 else f
    a = v[t]; n = np.cross(a[:, 1]-a[:, 0], a[:, 2]-a[:, 0]); ar = np.linalg.norm(n, axis=1)/2; N = np.zeros_like(v)
    for k in range(3): np.add.at(N, t[:, k], n)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); r = np.random.default_rng(seed); c = r.poisson(ar/per); i = np.repeat(np.arange(len(t)), c)
    u = r.random((len(i), 2)); s = np.sqrt(u[:, :1]); b = np.concatenate([1-s, s*(1-u[:, 1:]), s*u[:, 1:]], 1)
    return i, b, t
def eval_samples(v, smp):
    i, b, t = smp; a = v[t]; n = np.cross(a[:, 1]-a[:, 0], a[:, 2]-a[:, 0]); N = np.zeros_like(v)
    for k in range(3): np.add.at(N, t[:, k], n)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    P = np.einsum('nk,nkc->nc', b, v[t[i]]); M = np.einsum('nk,nkc->nc', b, N[t[i]]); M /= np.linalg.norm(M, axis=1, keepdims=True)
    return P, M, cKDTree(P)
