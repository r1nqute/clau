"""주름 노멀맵과 게임용 옷 메시. bake_cloth.py wrinkle <선수> <출력폴더> | mesh <선수> <출력파일.npz>"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import garment as G, dress as D, cloth_sim as C
from scipy.spatial import cKDTree
AW = 1.80                               # 아틀라스 한 변(m, 기준 패턴)
# 판: (중심 x, 바닥 y, 좌우 뒤집기). 글자가 바로 읽히도록 뒤판은 뒤집는다.
SL = {'jF': (.325, .905, 1), 'jB': (.975, .905, -1), 'sLF': (.06, .02, 1), 'sLB': (.70, .02, -1), 'sRF': (1.125, .02, -1), 'sRB': (1.30, .02, 1)}
def atlas(key, V): cx, y0, s = SL[key]; return np.stack([(cx+s*V[:, 0])/AW, (y0+V[:, 1])/AW], 1)
def keys(kind): return ['jF', 'jB'] if kind == 'j' else ['sLF', 'sLB', 'sRF', 'sRB']
def edges(T): return np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
def smooth(x, T, it):
    e = edges(T); n = len(x); c = np.zeros(n); np.add.at(c, e[:, 0], 1); np.add.at(c, e[:, 1], 1); y = x.copy()
    for _ in range(it):
        s = np.zeros_like(y); np.add.at(s, e[:, 0], y[e[:, 1]]); np.add.at(s, e[:, 1], y[e[:, 0]]); y = .5*y+.5*s/c[:, None]
    return y
def vnormal(x, T):
    a = x[T]; n = np.cross(a[:, 1]-a[:, 0], a[:, 2]-a[:, 0]); N = np.zeros_like(x)
    for k in range(3): np.add.at(N, T[:, k], n)
    return N/np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def wrinkle(path, res=1024, it=46):
    import matplotlib.tri as mt
    d = np.load(path); img = np.zeros((res, res, 3), np.float32); img[..., :2] = .5; img[..., 2] = .5; done = np.zeros((res, res), bool)
    for kind, xk, tk in (('s', 'sx', 'sT'), ('j', 'jx', 'jT')):
        x, T = d[xk], d[tk]; xs = smooth(x, T, it); N, Nb = vnormal(x, T), vnormal(xs, T); h = ((x-xs)*Nb).sum(1)
        for i, key in enumerate(keys(kind)):
            V, Tp, g = d[f'{kind}V{i}'], d[f'{kind}T{i}'], d[f'{kind}G{i}']; uv = atlas(key, V); p = xs[g]
            a = uv[Tp]; q = p[Tp]; du1, du2 = a[:, 1]-a[:, 0], a[:, 2]-a[:, 0]; r = du1[:, 0]*du2[:, 1]-du1[:, 1]*du2[:, 0]; t = ((q[:, 1]-q[:, 0])*du2[:, 1:]-(q[:, 2]-q[:, 0])*du1[:, 1:])/r[:, None]
            Tn = np.zeros_like(p)
            for k in range(3): np.add.at(Tn, Tp[:, k], t)
            n = Nb[g]; Tn -= n*(Tn*n).sum(1, keepdims=True); Tn /= np.linalg.norm(Tn, axis=1, keepdims=True)+1e-12
            b = ((q[:, 2]-q[:, 0])*du1[:, :1]-(q[:, 1]-q[:, 0])*du2[:, :1])/r[:, None]; Bn = np.zeros_like(p)
            for k in range(3): np.add.at(Bn, Tp[:, k], b)
            sg = np.sign((np.cross(n, Tn)*Bn).sum(1)); Bn = np.cross(n, Tn)*sg[:, None]
            val = np.stack([(N[g]*Tn).sum(1), (N[g]*Bn).sum(1), h[g]], 1)
            # 자세마다 큰 기울기는 게임 천이 표현하므로 평균 기울기는 뺀다
            tr = mt.Triangulation(uv[:, 0]*res, (1-uv[:, 1])*res, Tp); x0, x1, y0, y1 = [int(q) for q in (max(0, tr.x.min()-6), min(res, tr.x.max()+7), max(0, tr.y.min()-6), min(res, tr.y.max()+7))]
            X, Y = np.meshgrid(np.arange(x0, x1)+.5, np.arange(y0, y1)+.5); f = tr.get_trifinder()(X.ravel(), Y.ravel()); out = f < 0
            if out.any(): f[out] = 0
            A = np.stack([tr.x, tr.y], 1)[Tp[f]]; Q = np.stack([X.ravel(), Y.ravel()], 1); den = (A[:, 1, 1]-A[:, 2, 1])*(A[:, 0, 0]-A[:, 2, 0])+(A[:, 2, 0]-A[:, 1, 0])*(A[:, 0, 1]-A[:, 2, 1])
            w0 = ((A[:, 1, 1]-A[:, 2, 1])*(Q[:, 0]-A[:, 2, 0])+(A[:, 2, 0]-A[:, 1, 0])*(Q[:, 1]-A[:, 2, 1]))/den; w1 = ((A[:, 2, 1]-A[:, 0, 1])*(Q[:, 0]-A[:, 2, 0])+(A[:, 0, 0]-A[:, 2, 0])*(Q[:, 1]-A[:, 2, 1]))/den; w = np.stack([w0, w1, 1-w0-w1], 1)
            v = np.einsum('nk,nkc->nc', w, val[Tp[f]])
            if out.any(): v[out] = val[cKDTree(np.stack([tr.x, tr.y], 1)).query(Q[out])[1]]      # 가장자리 번짐 방지
            v = v.reshape(X.shape+(3,)); m = ~out.reshape(X.shape); sub = done[y0:y1, x0:x1]; put = m | ~sub
            col = np.stack([.5+.5*np.clip(v[..., 0], -1, 1), .5-.5*np.clip(-v[..., 1], -1, 1), np.clip(.5+v[..., 2]*40, 0, 1)], -1); img[y0:y1, x0:x1][put] = col[put]; done[y0:y1, x0:x1] |= m
    return img, done
def runtime_mesh(who, h=.027):
    b = D.build(who, h, (60, 90), 12); out = {}; sc = D.scale(b['sk'], who, b['v'])
    for kind, c, pans in (('j', b['cj'], b['pj']), ('s', b['cs'], b['pan'])):
        W = D.weights_at(b, c.x, tris=c.t); i4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, i4, 1); w4 /= w4.sum(1, keepdims=True); tm = D.tether(pans, None, len(c.x), kind); uvs, tri, gid, bd = [], [], [], []; nv = 0
        for key, p in zip(keys(kind), pans):
            uvs.append(atlas(key, p['V'])); T = p['T']; g = p['gid']; t3 = T.copy(); X = c.x[g]; n = np.cross(X[T[:, 1]]-X[T[:, 0]], X[T[:, 2]]-X[T[:, 0]])
            # 바깥을 향하도록: 전체 메시 방향과 맞춘다
            tri.append(t3+nv); gid.append(g)
            op = {'j': ('hem', 'armR', 'armL', 'neck'), 's': ('hem', 'waist')}[kind]; nb = len(p['tag'])
            for q in range(nb):
                if p['tag'][q][0] in op: bd.append((q+nv, (q+1) % nb+nv))
            nv += len(p['V'])
        uv, tri, gid = np.concatenate(uvs), np.concatenate(tri), np.concatenate(gid)
        full = {tuple(sorted(t)): t for t in c.t}; fixed = []
        for t in tri:
            s = full[tuple(sorted(gid[t]))]; k = list(s).index(gid[t[0]]); fixed.append(t if s[(k+1) % 3] == gid[t[1]] else t[[0, 2, 1]])
        out[kind] = dict(x=c.x, idx=i4, wt=w4, tmax=tm, e=c.e, L=c.L, q=c.qi, uv=uv, tri=np.array(fixed), gid=gid, bd=np.array(bd), pin=(c.w == 0), t=c.t)
    return b, out
if __name__ == '__main__':
    import cv2
    if sys.argv[1] == 'wrinkle':
        for p in ('stand', 'crouch', 'reach', 'drive'):
            img, done = wrinkle(f'{D.OUT}/{sys.argv[2]}_{p}.npz'); os.makedirs(sys.argv[3], exist_ok=True); cv2.imwrite(f'{sys.argv[3]}/wr_{p}.png', (img[..., ::-1]*255+.5).astype(np.uint8)); print(p, done.mean(), img[done].std(0))
