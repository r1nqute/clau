"""선수에게 옷을 입혀 (1) 게임용 옷 메시 (2) 자세별 주름 자료를 만든다.
dress.py bind <선수> | pose <선수> <자세이름>  -> $OUT/*.npz"""
import sys, os, time, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import human as H, players as P, skel as K, cloth_sim as C, garment as G
from scipy.spatial import cKDTree
SP = '/tmp/claude-0/s/574339563654/scratchpad'; OUT = os.environ.get('OUT', SP+'/work/dress'); CMU = SP+'/src/cmu'
REF = 2.01
# 주름을 구울 자세: (클립, 초)
POSES = dict(stand=('06_02', 1.6), crouch=('78_01', 2.0), reach=('124_05', 3.45), drive=('78_32', 1.55))

def body(who):
    p = P.PLAYERS[who]; v, _ = H.fit_height(p['t'], p['height']); _, y0 = H.height(v); v[:, 1] -= y0
    return v, K.Skel(v), H.weights(), H.base()['f'][H.body_faces()]
def scale(sk, who, v):
    """기준(덩커) 대비 품·길이 배율"""
    s = P.PLAYERS[who]['height']/REF; return dict(jersey=(s**.9, s), shorts=(s**.9, s))
def collider(v, smp, extra=None):
    P0, N0, T0 = C.eval_samples(v, smp)
    if extra is None: return P0, N0, T0
    x, s2 = extra; Q, M, _ = C.eval_samples(x, s2); PP = np.r_[P0, Q+M*.0015]; NN = np.r_[N0, M]; return PP, NN, cKDTree(PP)
def build(who, h, settle=(45, 60), sub=10):
    v, sk, W, fi = body(who); sc = scale(sk, who, v); vb = v[:13380]; smp = C.sample_surface(vb, fi)
    x, T, U, pan, pin = G.dress_shorts(sk, v, W, h, *sc['shorts']); cs = C.Cloth(x, T, U, h); cs.w[pin] = 0; col = collider(vb, smp)
    for k in range(settle[0]): cs.step(col, sub=sub)
    s2 = C.sample_surface(cs.x, T, 1.2e-4); col2 = collider(vb, smp, (cs.x, s2))
    xj, Tj, Uj, pj = G.dress_jersey(sk, v, W, h, *sc['jersey']); cj = C.Cloth(xj, Tj, Uj, h)
    for k in range(settle[1]): cj.step(col2, sub=sub)
    return dict(v=v, sk=sk, W=W, fi=fi, smp=smp, s2=s2, cs=cs, cj=cj, pan=pan, pj=pj, pin=pin, U=U, Uj=Uj)
def weights_at(b, x, k=8, smooth=6, tris=None):
    """옷 정점의 뼈 가중치: 가까운 몸 정점들의 평균을 옷 위에서 부드럽게"""
    vb = b['v'][:13380]; WB = b['W'][:13380]; arm = [i for n, i in b['sk'].ix.items() if any(q in n for q in ('lowerarm', 'wrist', 'finger', 'metacarpal'))]; ok = WB[:, arm].sum(1) < .2
    idx = np.where(ok)[0]; d, i = cKDTree(vb[idx]).query(x, k); w = 1/(d+.004)**2; w /= w.sum(1, keepdims=True); W = np.einsum('nk,nkb->nb', w, WB[idx[i]])
    e = np.unique(np.sort(np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]]), 1), axis=0); n = len(x)
    for _ in range(smooth):
        S = np.zeros_like(W); c = np.zeros(n); np.add.at(S, e[:, 0], W[e[:, 1]]); np.add.at(S, e[:, 1], W[e[:, 0]]); np.add.at(c, e[:, 0], 1); np.add.at(c, e[:, 1], 1); W = .5*W+.5*S/c[:, None]
    return W/W.sum(1, keepdims=True)
def tether(pan, sc, n, kind):
    """패턴 좌표로 정하는 이탈 허용 거리(m): 어깨·목은 거의 고정, 밑단은 자유롭다"""
    m = np.zeros(n)
    for p in pan:
        x, y = p['V'][:, 0], p['V'][:, 1]
        if kind == 'j': d = np.interp(y, [0, .25, .505, .66, .74, .85], [.20, .15, .075, .030, .014, .010]); d = np.where((np.abs(x) > .16) & (y > .45) & (y < .66), np.maximum(d, .045), d)
        else: d = np.interp(y, [0, .2, .4, .5, .56], [.15, .12, .06, .02, .004])
        m[p['gid']] = d
    return m
def pose_of(name):
    import retarget as R
    c, t = POSES[name]; m = R.load(f'{CMU}/{c}.bvh'); f = min(int(t*m['fps']), len(m['L'])-1); L = m['L'][f].copy(); r = m['root'][f].copy()
    h = L[0]; y = np.degrees(2*np.arctan2(h[1], h[3])); L[0] = K.qmul(K.qaxis((0, 1, 0), -y), h); r[[0, 2]] = 0; return L, r
def sim_pose(who, name, h=.013, h2=.0072, move=46, hold=26, fine=34):
    t0 = time.time(); b = build(who, h, (30, 40)); sk, v, W = b['sk'], b['v'], b['W']; L1, r1 = pose_of(name); L0 = sk.bind_pose(); leg = sk.hip[1]-.0; r0 = sk.hip.copy(); r1 = r1*np.array([1, 1, 1])*(np.linalg.norm(sk.r['upperleg01.L']['head']-sk.r['lowerleg01.L']['head'])+np.linalg.norm(sk.r['lowerleg01.L']['head']-sk.r['foot.L']['head']))
    r1[0] = r0[0]; r1[2] = r0[2]
    def pv(t):
        t = np.clip(t, 0, 1); t = t*t*(3-2*t); L = K.qslerp(L0, L1, t); GQ, GP = sk.fk(sk.bones_from_joints(L), r0*(1-t)+r1*t); return sk.skin(v, W, GQ, GP)[0]
    # 허리 밴드는 몸을 따라간다
    ws = weights_at(b, b['cs'].x, tris=b['cs'].t)
    def pinpos(t, x0, w):
        t = np.clip(t, 0, 1); t = t*t*(3-2*t); L = K.qslerp(L0, L1, t); GQ, GP = sk.fk(sk.bones_from_joints(L), r0*(1-t)+r1*t); return sk.skin(x0, w, GQ, GP)[0]
    wj = weights_at(b, b['cj'].x, tris=b['cj'].t); jx0 = b['cj'].x.copy(); b['cs'].tmax = tether(b['pan'], None, len(b['cs'].x), 's'); b['cj'].tmax = tether(b['pj'], None, len(b['cj'].x), 'j')
    def run(cs, cj, s2, n0, n1, dn, pinx, pinw, pin, sub):
        for k in range(n0, n1):
            t = (k+1)/dn; vv = pv(t)[:13380]; col = collider(vv, b['smp']); cs.tgt = pinpos(t, pinx, pinw); cj.tgt = pinpos(t, jx0, wj); cs.x[pin] = cs.tgt[pin]; cs.step(col, sub=sub); cj.step(collider(vv, b['smp'], (cs.x, s2)), sub=sub)
    x0 = b['cs'].x.copy(); run(b['cs'], b['cj'], b['s2'], 0, move+hold, move, x0, ws, b['pin'], 12)
    # 촘촘한 천으로 옮겨 잔주름을 만든다
    f = {}
    for key, c0, mk in (('s', b['cs'], G.dress_shorts), ('j', b['cj'], G.dress_jersey)):
        sc = scale(sk, who, v)['shorts' if key == 's' else 'jersey']; r = mk(sk, v, W, h2, *sc); pc = b['pan'] if key == 's' else b['pj']; x = np.zeros((len(r[0]), 6)); n = np.zeros(len(x))
        for A, B in zip(pc, r[3]):
            q = transfer(A['V']*sc, A['T'], np.c_[c0.x, c0.tgt][A['gid']], B['V']*sc); np.add.at(x, B['gid'], q); np.add.at(n, B['gid'], 1)
        x /= n[:, None]; f[key] = (C.Cloth(x[:, :3], r[1], r[2], h2), r); f[key][0].tgt = x[:, 3:]; f[key][0].tmax = tether(r[3], None, len(x), key)
    cs, rs = f['s']; cj, rj = f['j']; pin = rs[4]; cs.w[pin] = 0; s2 = C.sample_surface(cs.x, cs.t, 1.2e-4); vv = pv(1)[:13380]; col = collider(vv, b['smp'])
    print(name, '촘촘한 천', len(cs.x), len(cj.x), round(time.time()-t0, 1), 's', flush=True)
    for k in range(fine): cs.step(col, sub=16)
    c2 = collider(vv, b['smp'], (cs.x, C.sample_surface(cs.x, cs.t, 1.2e-4)))
    for k in range(fine): cj.step(c2, sub=16)
    os.makedirs(OUT, exist_ok=True); d = dict(v=vv, sx=cs.x, sT=cs.t, sU=rs[2], jx=cj.x, jT=cj.t, jU=rj[2])
    for key, r in (('s', rs), ('j', rj)):
        for i, p in enumerate(r[3]): d[f'{key}V{i}'] = p['V']; d[f'{key}T{i}'] = p['T']; d[f'{key}G{i}'] = p['gid']
    np.savez(f'{OUT}/{who}_{name}.npz', **d); print(name, '끝', round(time.time()-t0, 1), 's', flush=True)
def transfer(V, T, X, Q):
    """패턴 평면(V,T)의 값 X를 새 점 Q로 무게중심 보간"""
    import matplotlib.tri as mt
    tr = mt.Triangulation(V[:, 0], V[:, 1], T); fi = tr.get_trifinder()(Q[:, 0], Q[:, 1]); bad = fi < 0
    if bad.any(): fi[bad] = cKDTree(V[T].mean(1)).query(Q[bad])[1]
    a, b, c = V[T[fi, 0]], V[T[fi, 1]], V[T[fi, 2]]; d = (b[:, 0]-a[:, 0])*(c[:, 1]-a[:, 1])-(b[:, 1]-a[:, 1])*(c[:, 0]-a[:, 0])
    u = ((Q[:, 0]-a[:, 0])*(c[:, 1]-a[:, 1])-(Q[:, 1]-a[:, 1])*(c[:, 0]-a[:, 0]))/d; w = ((b[:, 0]-a[:, 0])*(Q[:, 1]-a[:, 1])-(b[:, 1]-a[:, 1])*(Q[:, 0]-a[:, 0]))/d
    B = np.stack([1-u-w, u, w], 1); B = np.clip(B, -.3, 1.3); B /= B.sum(1, keepdims=True); return np.einsum('nk,nkc->nc', B, X[T[fi]])
if __name__ == '__main__':
    if sys.argv[1] == 'pose': sim_pose(sys.argv[2], sys.argv[3])
