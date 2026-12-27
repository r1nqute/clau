"""선수 한 명을 게임용 파일로 묶는다: 몸·머리·눈·속눈썹·이·신발·유니폼 메시, 표정, 뼈대. char.py geo <선수> <출력폴더>"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import human as H, players as P, skel as K, face as FC, garment as G, dress as D, bake_cloth as BC
from pack import Pack
from scipy.spatial import cKDTree
SP = '/tmp/claude-0/s/574339563654/scratchpad'; X = SP+'/src/mh/x'
MORPH = dict(blink=['eyeBlinkLeft', 'eyeBlinkRight'], jaw=['jawOpen'], smile=['mouthSmileLeft', 'mouthSmileRight'], browDown=['browDownLeft', 'browDownRight'], browUp=['browInnerUp', 'browOuterUpLeft', 'browOuterUpRight'], sneer=['noseSneerLeft', 'noseSneerRight'], stretch=['mouthStretchLeft', 'mouthStretchRight'], frown=['mouthFrownLeft', 'mouthFrownRight'], press=['mouthPressLeft', 'mouthPressRight'], squint=['eyeSquintLeft', 'eyeSquintRight'], wide=['eyeWideLeft', 'eyeWideRight'], puff=['cheekPuff'])
def read_obj(p):
    V, VT, F, FT = [], [], [], []
    for l in open(p):
        q = l.split()
        if not q: continue
        if q[0] == 'v': V.append([float(x) for x in q[1:4]])
        elif q[0] == 'vt': VT.append([float(x) for x in q[1:3]])
        elif q[0] == 'f':
            c = [r.split('/') for r in q[1:]]; a = [int(r[0])-1 for r in c]; t = [int(r[1])-1 for r in c]
            for i in range(1, len(a)-1): F.append((a[0], a[i], a[i+1])); FT.append((t[0], t[i], t[i+1]))
    return np.array(V), np.array(VT), np.array(F), np.array(FT)
def fit_clo(v, W, path):
    """MakeClothes 파일을 몸 v(m)에 맞춘다 -> 위치, 가중치, UV, 면"""
    R, sc, obj, go = [], {}, None, False
    for l in open(path):
        q = l.split()
        if not q or q[0] == '#': continue
        if q[0] in ('x_scale', 'y_scale', 'z_scale'): sc['xyz'.index(q[0][0])] = (int(q[1]), int(q[2]), float(q[3]))
        elif q[0] == 'obj_file': obj = q[1]
        elif q[0] == 'verts': go = True
        elif go and (q[0].lstrip('-').isdigit()): R.append([float(z) for z in q] if len(q) > 1 else [float(q[0])]*1)
        elif go: go = False
    n = len(R); I = np.zeros((n, 3), int); w = np.zeros((n, 3)); d = np.zeros((n, 3))
    for i, r in enumerate(R):
        if len(r) == 1: I[i] = int(r[0]); w[i, 0] = 1
        else: I[i] = [int(z) for z in r[:3]]; w[i] = r[3:6]; d[i] = r[6:9] if len(r) >= 9 else 0
    s = np.array([abs(v[sc[k][0], k]-v[sc[k][1], k])/sc[k][2] if k in sc else .1 for k in range(3)]); p = np.einsum('nk,nkc->nc', w, v[I])+d*s; ww = np.clip(np.einsum('nk,nkb->nb', w, W[I]), 0, None); ww /= np.maximum(ww.sum(1, keepdims=True), 1e-9)
    _, VT, F, FT = read_obj(os.path.join(os.path.dirname(path), obj)); return p, ww, VT, F, FT
def top4(W):
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w = w/np.maximum(w.sum(1, keepdims=True), 1e-9); q = np.round(w*255).astype(int); q[:, 0] += 255-q.sum(1); i = np.where(q > 0, i, 0); return i.astype(np.uint8), q.clip(0, 255).astype(np.uint8)
def soup(F, FT):
    """(정점, UV) 쌍을 하나의 렌더 정점으로"""
    k = F.astype(np.int64)*100000+FT; u, inv = np.unique(k.ravel(), return_inverse=True); return u//100000, u % 100000, inv.reshape(-1, 3)
def put(pk, pre, p, n, uv, tri, W, lo, hi, vi=None):
    pk.quant(pre+'.p', p, 16, lo, hi); pk.add(pre+'.n', np.round(np.c_[n, np.zeros(len(n))]*127).astype(np.int8)); pk.quant(pre+'.uv', uv, 16, (0, 0), (1, 1)); pk.add(pre+'.i', tri.astype(np.uint16 if len(p) < 65536 else np.uint32)); a, b = top4(W); pk.add(pre+'.si', a); pk.add(pre+'.sw', b)
    if vi is not None: pk.add(pre+'.vi', vi.astype(np.uint16))
def subdiv(Q, nv):
    """사각형 메시를 한 번 매끄럽게 나누는 행렬(원래 점을 지나도록 보정)과 새 면. 열린 가장자리는 그대로 둔다"""
    import scipy.sparse as sp
    used = np.unique(Q); ren = np.full(nv, -1); ren[used] = np.arange(len(used)); q = ren[Q]; n, m = len(used), len(q); E = np.sort(np.stack([q, np.roll(q, -1, 1)], -1).reshape(-1, 2), 1); ue, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.reshape(m, 4); cnt = np.bincount(inv.ravel(), minlength=len(ue)); ne = len(ue)
    fr = np.arange(m).repeat(4); Fp = sp.csr_matrix((np.full(4*m, .25), (fr, q.ravel())), (m, n)); Mid = sp.csr_matrix((np.full(2*ne, .5), (np.arange(ne).repeat(2), ue.ravel())), (ne, n)); EF = sp.csr_matrix((np.ones(4*m), (inv.ravel(), fr)), (ne, m)); inner = cnt == 2
    Ep = sp.diags(np.where(inner, .5, 1.))@Mid+sp.diags(np.where(inner, .25, 0))@EF@Fp; bv = np.zeros(n, bool); bv[ue[~inner].ravel()] = True; val = np.bincount(ue.ravel(), minlength=n).astype(float); VF = sp.csr_matrix((np.ones(4*m), (q.ravel(), fr)), (n, m)); VE = sp.csr_matrix((np.ones(2*ne), (ue.ravel(), np.arange(ne).repeat(2))), (n, ne)); iv = 1/val
    Vp = sp.diags(np.where(bv, 0, iv*iv))@VF@Fp+sp.diags(np.where(bv, 0, 2*iv*iv))@VE@Mid+sp.diags(np.where(bv, 1, (val-3)*iv)); S = sp.vstack([Vp, Ep, Fp]).tocsr(); I = sp.identity(n, format='csr'); C_ = I
    for _ in range(3): C_ = C_+(I-Vp@C_)*.9
    fc = n+ne+np.arange(m); ed = n+inv; nq = np.stack([np.stack([q[:, k], ed[:, k], fc, ed[:, k-1]], 1) for k in range(4)], 1).reshape(-1, 4); return used, (S@C_).tocsr(), S, nq
def subuv(QT, vt):
    """UV는 조각마다 곧게 나눈다"""
    n, m = len(vt), len(QT); E = np.sort(np.stack([QT, np.roll(QT, -1, 1)], -1).reshape(-1, 2), 1); ue, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.reshape(m, 4); V = np.concatenate([vt, vt[ue].mean(1), vt[QT].mean(1)]); fc = n+len(ue)+np.arange(m); ed = n+inv; return V, np.stack([np.stack([QT[:, k], ed[:, k], fc, ed[:, k-1]], 1) for k in range(4)], 1).reshape(-1, 4)
def occl(p, n, V, F, rays=112, far=.24, eps=.0022):
    """정점마다 반구로 광선을 쏘아 얼마나 트였는지 잰다(가까이 막힐수록 어둡다)"""
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    t = BVHTree.FromPolygons(V.tolist(), F.tolist()); k = np.arange(rays)+.5; r = np.sqrt(k/rays); a = k*2.399963; D = np.stack([r*np.cos(a), r*np.sin(a), np.sqrt(1-k/rays)], 1); n = n/np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); h = np.where(np.abs(n[:, :1]) < .9, np.array([[1., 0, 0]]), np.array([[0, 1., 0]])); x = np.cross(h, n); x /= np.linalg.norm(x, axis=1, keepdims=True); y = np.cross(n, x); o = np.zeros(len(p)); rc = t.ray_cast
    for i in range(len(p)):
        s = Vector(p[i]+n[i]*eps); d = D@np.stack([x[i], y[i], n[i]]); q = 0.
        for j in range(rays):
            l = rc(s, Vector(d[j]), far)[3]; q += 1. if l is None else (l/far)**.6*.55
        o[i] = q/rays
    return o
def geo(who, out):
    p = P.PLAYERS[who]; v0, _ = H.fit_height(p['t'], p['height']); _, y0 = H.height(v0); v0[:, 1] -= y0; fd = np.load(f'{SP}/work/face/{who}.npz'); v = fd['v']; sk = K.Skel(v0); W = H.weights(); b = H.base(); pk = Pack(); lo, hi = np.array([-1.35, -.05, -.45]), np.array([1.35, 2.35, .55])
    body = H.body_faces(); Q, QT = b['f'][body], b['ft'][body]; F = FC.quads(Q); FT = FC.quads(QT); vt = b['vt']; N = FC.vnorm(v, F); tri2 = lambda q: q[:, [0, 1, 2, 0, 2, 3]].reshape(-1, 3)
    # 머리 UV 조각
    x0, y0_, x1, y1 = FC.CROP; uvf = vt[QT]; row = 1-uvf[..., 1]; head = (uvf[..., 0].min(1) > x0-.002) & (row.min(1) > y0_) & (row.max(1) < y1) & (v[Q][..., 1].min(1) > sk.r['head']['head'][1]-.16)
    # 옷·신발 아래 가려지는 면 제거
    bd, rt = BC.runtime_mesh(who); hide = np.zeros(13380, bool); vb = v[:13380]; nb_ = N[:13380]; cov = np.zeros(13380)
    for kind, pans in (('j', bd['pj']), ('s', bd['pan'])):
        c = bd['cj'] if kind == 'j' else bd['cs']; open_ = {'j': {'hem': .17, 'neck': .055, 'armR': .06, 'armL': .06}, 's': {'hem': .13, 'waist': .02}}[kind]; dist = np.full(len(c.x), 9.); dop = dist.copy(); sc = D.scale(sk, who, v)['jersey' if kind == 'j' else 'shorts']
        for q in pans:
            Vp = q['V']*sc; nb = len(q['tag'])
            for name, marg in open_.items():
                k = [i for i in range(nb) if q['tag'][i][0] == name]
                if k: d, _ = cKDTree(Vp[k]).query(Vp); dist[q['gid']] = np.minimum(dist[q['gid']], d-marg); dop[q['gid']] = np.minimum(dop[q['gid']], d)
        deep = dist > 0; d, i = cKDTree(c.x).query(vb); out_ = ((c.x[i]-vb)*nb_).sum(1) > -.004; arm = W[:13380][:, [j for n, j in sk.ix.items() if any(z in n for z in ('lowerarm', 'wrist', 'finger', 'metacarpal'))]].sum(1) > .3; hide |= deep[i] & (d < .11) & out_ & ~arm; cov = np.maximum(cov, np.clip((dop[i]+.007)/.030, 0, 1)*((d < .07) & out_ & ~arm)*np.clip((.030-np.maximum(d-.012, 0))/.030, 0, 1))
    sp, sw, sVT, sF, sFT = fit_clo(v0, W, f'{X}/shoes02_ccby/clothes/punkduck_tennis_shoes/punkduck_tennis_shoes.mhclo'); stop = sp[:, 1].max(); foot = W[:13380][:, [j for n, j in sk.ix.items() if n.startswith(('foot', 'toe', 'lowerleg'))]].sum(1) > .5; hide |= foot & (vb[:, 1] < stop-.022)
    ground = sp[:, 1].min(); keep = ~hide[Q].all(1); print(who, '신발 위', round(stop, 3), '바닥', round(ground, 4), '남긴 면', keep.sum(), '/', len(Q))
    # 옷에 덮인 피부는 안쪽으로 살짝 넣어 천을 뚫고 나오지 않게 한다
    adj = [[] for _ in range(0)]; e_ = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); cv_ = np.zeros(len(v)); cv_[:13380] = cov
    for _ in range(2): s_ = np.zeros(len(v)); c_ = np.zeros(len(v)); np.add.at(s_, e_[:, 0], cv_[e_[:, 1]]); np.add.at(s_, e_[:, 1], cv_[e_[:, 0]]); np.add.at(c_, e_.ravel(), 1); cv_ = np.minimum(cv_, .5*cv_+.5*s_/np.maximum(c_, 1))
    vin = v-N*cv_[:, None]*.013
    ring = np.isin(Q, np.unique(Q[~head & keep])).any(1) & head; sel = keep & (~head | ring); vi, ti, tri = soup(tri2(Q[sel]), tri2(QT[sel])); uv = vt[ti]; uv = np.stack([uv[:, 0], 1-uv[:, 1]], 1); inner = np.isin(vi, np.setdiff1d(np.unique(Q[ring]), np.unique(Q[~head]))); put(pk, 'body', vin[vi]-N[vi]*inner[:, None]*.0012, N[vi], uv.clip(0, 1), tri, W[vi], lo, hi)
    ec = [v[np.unique(b['f'][b['g'] == f'helper-{s}-eye'])] for s in 'lr']; EV, EF = [], []; sy, sx = np.mgrid[0:13, 0:20]; sph = np.stack([np.sin(sy*np.pi/12)*np.cos(sx*np.pi/10), np.cos(sy*np.pi/12), np.sin(sy*np.pi/12)*np.sin(sx*np.pi/10)], -1).reshape(-1, 3); sf = np.array([[a_*20+c_, a_*20+(c_+1) % 20, (a_+1)*20+(c_+1) % 20, (a_+1)*20+c_] for a_ in range(12) for c_ in range(20)]); sf = sf[:, [0, 1, 2, 0, 2, 3]].reshape(-1, 3)
    for e in ec: c_ = e.mean(0); EF.append(sf+len(EV)*len(sph)); EV.append(c_+sph*np.linalg.norm(e-c_, axis=1).mean())
    oc = [(vin[:13380], tri2(Q))]+[(q, f) for q, f in zip(EV, [sf, sf])]+[(sp, sF)]; OV = np.concatenate([q for q, _ in oc]); OF = np.concatenate([f+n for (_, f), n in zip(oc, np.cumsum([0]+[len(q) for q, _ in oc[:-1]]))]); ub, ib = np.unique(vi, return_inverse=True); ao = occl(v[ub], N[ub], OV, OF); pk.add('body.ao', np.round(ao[ib]*255).astype(np.uint8))
    # 머리는 한 번 더 나눠 윤곽을 매끄럽게 한다
    used, SC, S0, nq = subdiv(Q[head], len(v)); hp = SC@v[used]; hW = S0@W[used]; uvN, nqt = subuv(QT[head], vt); hn = FC.vnorm(hp, tri2(nq)); bn = np.isin(np.arange(len(used)), np.where(np.isin(used, np.unique(Q[~head])))[0]); hn[:len(used)][bn] = N[used[bn]]; vi, ti, tri = soup(tri2(nq), tri2(nqt)); uv = uvN[ti]; uv = np.stack([(uv[:, 0]-x0)/(x1-x0), ((1-uv[:, 1])-y0_)/(y1-y0_)], 1); put(pk, 'head', hp[vi], hn[vi], uv.clip(0, 1), tri, hW[vi], lo, hi, vi); hv = used; HV = np.concatenate([OV, hp]); fq = [(vin[:13380], tri2(Q[~head]))]+oc[1:]+[(hp, tri2(nq))]; HF = np.concatenate([f+n for (_, f), n in zip(fq, np.cumsum([0]+[len(q) for q, _ in fq[:-1]]))]); HV = np.concatenate([q for q, _ in fq]); ub, ib = np.unique(vi, return_inverse=True); ao = occl(hp[ub], hn[ub], HV, HF); pk.add('head.ao', np.round(ao[ib]*255).astype(np.uint8)); print(who, '차폐', np.percentile(ao, [1, 10, 50, 90]).round(2))
    # 표정: 머리 정점만, 희소 저장
    hs = p['height']/1.75*.1; hi_ = []; nm = []
    for m, names in MORPH.items():
        dl = np.zeros((len(v), 3))
        for q in names: i, d = H.target('faceunits/'+q); np.add.at(dl, i, d*hs)
        dn = SC@dl[used]; i = np.where(np.abs(dn).max(1) > 6e-5)[0]; pk.add('m.'+m+'.i', i.astype(np.uint16)); pk.quant('m.'+m+'.d', dn[i], 16, (-.045,)*3, (.045,)*3)
    # 속눈썹, 이, 혀
    A_ = X+'/makehuman_system_assets_cc0'
    for pre, path in (('lash', 'eyelashes/eyelashes01/eyelashes01.mhclo'), ('teeth', 'teeth/teeth_base/teeth_base.mhclo'), ('tongue', 'tongue/tongue01/tongue01.mhclo')):
        q, w, VT, f, ft = fit_clo(v, W, f'{A_}/{path}'); vi, ti, tri = soup(f, ft); n = FC.vnorm(q, f); uv = np.stack([VT[ti][:, 0] % 1.0001, 1-VT[ti][:, 1] % 1.0001], 1); put(pk, pre, q[vi], n[vi], uv.clip(0, 1), tri, w[vi], lo, hi)
        if pre == 'lash':      # 눈을 감을 때 같이 내려오도록 표정 변위를 옮긴다
            i, d = H.target('faceunits/eyeBlinkLeft'); i2, d2 = H.target('faceunits/eyeBlinkRight'); dl = np.zeros((len(v), 3)); np.add.at(dl, i, d*hs); np.add.at(dl, i2, d2*hs); _, j = cKDTree(v[:13380][hv[hv < 13380]]).query(q[vi], 3); pk.quant('lash.blink', dl[hv[hv < 13380][j]].mean(1), 16, (-.045,)*3, (.045,)*3)
    # 신발
    vi, ti, tri = soup(sF, sFT); put(pk, 'shoe', sp[vi], FC.vnorm(sp, sF)[vi], np.stack([sVT[ti][:, 0], 1-sVT[ti][:, 1]], 1).clip(0, 1), tri, sw[vi], lo, hi)
    # 옷: 시뮬레이션 정점 + 렌더 정점
    for kind in 'js':
        r = rt[kind]; pre = 'c'+kind; pk.quant(pre+'.x', r['x'], 16, lo, hi); pk.add(pre+'.n', np.round(np.c_[BC.vnormal(r['x'], r['t']), np.zeros(len(r['x']))]*127).astype(np.int8)); a, w = top4(D.weights_at(bd, r['x'], tris=r['t'])); pk.add(pre+'.si', a); pk.add(pre+'.sw', w); pk.add(pre+'.tm', r['tmax'].astype(np.float32)); pk.add(pre+'.e', r['e'].astype(np.uint16)); pk.add(pre+'.L', r['L'].astype(np.float32)); pk.add(pre+'.q', r['q'].astype(np.uint16)); pk.quant(pre+'.uv', np.stack([r['uv'][:, 0], 1-r['uv'][:, 1]], 1), 16, (0, 0), (1, 1)); pk.add(pre+'.i', r['tri'].astype(np.uint16)); pk.add(pre+'.g', r['gid'].astype(np.uint16)); pk.add(pre+'.bd', r['bd'].astype(np.uint16)); pk.add(pre+'.pin', r['pin'].astype(np.uint8))
        # 몸까지의 여유(뒤로 파고들 수 있는 한계)
        S_ = D.C.sample_surface(vb, b['f'][body]); Pp, Nn, T_ = D.C.eval_samples(vb, S_); d, i = T_.query(r['x']); pk.add(pre+'.back', np.clip(((r['x']-Pp[i])*Nn[i]).sum(1), 0, .2).astype(np.float32)); si_, sb_, st_ = S_; wa = np.einsum('nk,nkb->nb', sb_[i], W[:13380][st_[si_[i]]]); a, w = top4(wa); pk.quant(pre+'.ap', Pp[i], 16, lo, hi); pk.add(pre+'.an', np.round(np.c_[Nn[i], np.zeros(len(i))]*127).astype(np.int8)); pk.add(pre+'.ai', a); pk.add(pre+'.aw', w)
    ec = [v[np.unique(b['f'][b['g'] == f'helper-{s}-eye'])] for s in 'lr']; ctr = [e.mean(0) for e in ec]; rad = [np.linalg.norm(e-c, axis=1).mean() for e, c in zip(ec, ctr)]
    pk.meta = dict(who=who, height=p['height'], names=sk.names, par=sk.par.tolist(), p=np.round(sk.p, 6).tolist(), qA=np.round(sk.qA, 7).tolist(), hip=np.round(sk.hip, 6).tolist(), b0={k: np.round(q, 7).tolist() for k, q in sk.b0.items()}, finger={f'{k}{i}': {a: np.round(q, 6).tolist() for a, q in f.items()} for (k, i), f in sk.finger.items()}, eye=dict(c=np.round(ctr, 6).tolist(), r=float(np.mean(rad))), sole=float(-ground), morph=list(MORPH), tips={f'{k}{i}': np.round(sk.r[f'finger{i}-3.{k}']['tail'], 6).tolist() for k in 'LR' for i in range(1, 6)}, toe={k: np.round(sk.r[f'toe1-1.{k}']['tail'], 5).tolist() for k in 'LR'})
    os.makedirs(out, exist_ok=True); n = pk.save(f'{out}/{who}.png'); print(who, '파일', n//1024, 'KB', {k: q['s'][0] for k, q in pk.d.items() if k.endswith('.p') or k.endswith('.x')})
if __name__ == '__main__':
    if sys.argv[1] == 'geo': geo(sys.argv[2], sys.argv[3])
