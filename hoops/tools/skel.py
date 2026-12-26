"""표준 관절 22개 <-> 게임용 뼈 76개.
표준 자세는 T자, 모든 관절 회전 = 단위행렬(월드축). 런타임(js/anim/skeleton.js)도 같은 규칙을 쓴다."""
import numpy as np
import human as H

JOINTS = ['hips', 'spineA', 'spineB', 'chest', 'neck', 'head',
          'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR',
          'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR']
JPAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20]
JI = {n: i for i, n in enumerate(JOINTS)}

# ---- 사원수 (x,y,z,w) ----
def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz], -1)
def qinv(q): return q * np.array([-1, -1, -1, 1.])
def qrot(q, v):
    u = q[..., :3]; w = q[..., 3:]; t = 2 * np.cross(u, v); return v + w * t + np.cross(u, t)
def qnorm(q): return q / np.linalg.norm(q, axis=-1, keepdims=True)
def qfrommat(M):
    M = np.asarray(M); m = M.reshape(-1, 3, 3); q = np.empty((len(m), 4))
    t = np.stack([1+m[:,0,0]-m[:,1,1]-m[:,2,2], 1-m[:,0,0]+m[:,1,1]-m[:,2,2], 1-m[:,0,0]-m[:,1,1]+m[:,2,2], 1+m[:,0,0]+m[:,1,1]+m[:,2,2]], 1)
    k = t.argmax(1)
    for i in range(4):
        s = k == i; a = m[s]
        if not len(a): continue
        if i == 0: v = [t[s,0], a[:,0,1]+a[:,1,0], a[:,0,2]+a[:,2,0], a[:,2,1]-a[:,1,2]]
        elif i == 1: v = [a[:,0,1]+a[:,1,0], t[s,1], a[:,1,2]+a[:,2,1], a[:,0,2]-a[:,2,0]]
        elif i == 2: v = [a[:,0,2]+a[:,2,0], a[:,1,2]+a[:,2,1], t[s,2], a[:,1,0]-a[:,0,1]]
        else: v = [a[:,2,1]-a[:,1,2], a[:,0,2]-a[:,2,0], a[:,1,0]-a[:,0,1], t[s,3]]
        q[s] = np.stack(v, 1)
    return qnorm(q).reshape(M.shape[:-2] + (4,))
def qmat(q):
    x, y, z, w = np.moveaxis(q, -1, 0)
    return np.stack([1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w), 2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w), 2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)], -1).reshape(q.shape[:-1] + (3, 3))
def qslerp(a, b, t):
    d = (a * b).sum(-1, keepdims=True); b = np.where(d < 0, -b, b); d = np.clip(np.abs(d), 0, 1); th = np.arccos(d); s = np.sin(th)
    t = np.asarray(t, float); f = s > 1e-5
    return qnorm(np.where(f, np.sin((1-t)*th)/np.where(f, s, 1), 1-t) * a + np.where(f, np.sin(t*th)/np.where(f, s, 1), t) * b)
QI = np.array([0, 0, 0, 1.])
def qpow(q, t): return qslerp(np.broadcast_to(QI, q.shape), q, t)
def qaxis(ax, deg):
    a = np.asarray(ax, float); a = a / np.linalg.norm(a); r = np.radians(deg) / 2; return np.append(a * np.sin(r), np.cos(r))
def twist(q, ax):
    """축 ax 둘레의 비틀림 성분"""
    p = (q[..., :3] * ax).sum(-1, keepdims=True) * ax; t = np.concatenate([p, q[..., 3:]], -1); n = np.linalg.norm(t, axis=-1, keepdims=True)
    return np.where(n > 1e-6, t / np.maximum(n, 1e-9), QI)

def _frame(d, a):
    d = d / np.linalg.norm(d); a = a - d * (a @ d); a = a / np.linalg.norm(a); return np.stack([d, a, np.cross(d, a)], 1)

class Skel:
    """선수 하나의 뼈대. v: MakeHuman 전체 정점(m)"""
    def __init__(s, v):
        r = H.rig(v); s.r = r; s.names = H.BONES; s.ix = {b: i for i, b in enumerate(H.BONES)}
        s.p = np.array([r[b]['head'] for b in H.BONES])
        # 줄인 뼈대의 부모
        par = {}
        for b in H.BONES:
            q = H.PARENT.get(b) or r[b]['parent']
            while q and q not in s.ix: q = r[q]['parent']
            par[b] = q
        s.par = np.array([s.ix[par[b]] if par[b] else -1 for b in H.BONES])
        hip = (r['upperleg01.L']['head'] + r['upperleg01.R']['head']) / 2
        s.p[0] = r['root']['tail']                      # 골반 중심
        s.hip = hip
        R = {b: np.eye(3) for b in H.BONES}
        X = np.array([1., 0, 0]); Y = np.array([0, 1., 0]); Z = np.array([0, 0, 1.])
        for k, sg in (('L', 1), ('R', -1)):
            g = lambda b: r[f'{b}.{k}']['head']
            up = g('lowerarm01') - g('upperarm01'); fo = g('wrist') - g('lowerarm01'); ax = np.cross(up, fo)
            Tf = _frame(X * sg, -Y * sg)
            Ru = _frame(up, ax) @ Tf.T; Rf = _frame(fo, ax) @ Tf.T
            f1 = g('finger2-1'); f4 = g('finger5-1'); f3 = g('finger3-1'); hd = f3 - g('wrist'); un = f1 - f4
            Rh = _frame(hd, un) @ _frame(X * sg, Z).T
            cl = g('upperarm01') - g('clavicle'); a = np.degrees(np.arctan2(cl[1], abs(cl[0]))); t = np.radians((a - 9.7) * .7) * sg
            Rc = np.array([[np.cos(t), -np.sin(t), 0], [np.sin(t), np.cos(t), 0], [0, 0, 1]])
            for b in ('clavicle', 'shoulder01'): R[f'{b}.{k}'] = Rc
            for b in ('upperarm01', 'upperarm02'): R[f'{b}.{k}'] = Ru
            for b in ('lowerarm01', 'lowerarm02'): R[f'{b}.{k}'] = Rf
            for b in ['wrist'] + [f'metacarpal{i}' for i in range(1, 5)]: R[f'{b}.{k}'] = Rh
            for i in range(1, 6):
                for j in range(1, 4): R[f'finger{i}-{j}.{k}'] = Rh
            th = g('lowerleg01') - g('upperleg01'); sh = g('foot') - g('lowerleg01')
            for b, d in (('upperleg01', th), ('upperleg02', th), ('lowerleg01', sh), ('lowerleg02', sh)): R[f'{b}.{k}'] = _frame(d, X) @ _frame(-Y, X).T
            ft = g('toe1-1') - g('foot'); y = np.arctan2(ft[0], ft[2]); Ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
            R[f'foot.{k}'] = Ry; R[f'toe1-1.{k}'] = Ry
        s.RA = np.array([R[b] for b in H.BONES]); s.qA = qfrommat(s.RA)
        # 손가락 굽힘축 (손 표준 좌표계 기준)과 마디 방향
        s.finger = {}
        for k in 'LR':
            w = r[f'wrist.{k}']['head']; f1 = r[f'finger2-1.{k}']['head']; f4 = r[f'finger5-1.{k}']['head']
            n = np.cross(f1 - w, f4 - w); n /= np.linalg.norm(n); n = -n if k == 'L' else n   # 손등 쪽 법선
            RT = s.RA[s.ix[f'wrist.{k}']].T
            for i in range(1, 6):
                pts = [r[f'finger{i}-{j}.{k}']['head'] for j in (1, 2, 3)] + [r[f'finger{i}-3.{k}']['tail']]
                d = pts[3] - pts[0]; d /= np.linalg.norm(d)
                if i > 1: a = np.cross(d, n)       # 손바닥 쪽으로 굽는 축
                else:                               # 엄지는 마디가 이루는 평면을 따른다
                    a = np.cross(d, n) * .55 + np.cross(d, (f4 - f1) / np.linalg.norm(f4 - f1)) * -.85
                a /= np.linalg.norm(a); s.finger[(k, i)] = dict(axis=RT @ a, dir=RT @ d, normal=RT @ n)
        # 바인드 자세에서 이미 들어 있는 팔 스윙·비틀림 (분배는 이 값과의 차이로 한다)
        X = np.array([1., 0, 0]); Y = np.array([0, 1., 0]); s.b0 = {}; q = s.qA; ix = s.ix
        for k in 'LR':
            a = qmul(qinv(q[ix['clavicle.'+k]]), q[ix['upperarm01.'+k]]); tw = twist(a, X); s.b0['sw'+k] = qmul(a, qinv(tw)); s.b0['tw'+k] = tw
            h = qmul(qinv(q[ix['lowerarm01.'+k]]), q[ix['wrist.'+k]]); s.b0['ht'+k] = twist(h, X); s.b0['tt'+k] = twist(q[ix['upperleg01.'+k]], Y)
        # 바인드 기준 로컬 오프셋(부모의 표준 좌표계)
        s.off = np.array([s.p[i] if s.par[i] < 0 else s.RA[s.par[i]].T @ (s.p[i] - s.p[s.par[i]]) for i in range(len(s.p))])

    def bones_from_joints(s, L, fingers=None):
        """표준 관절 로컬 회전 (22,4) -> 뼈 로컬 회전 (76,4)"""
        q = np.tile(QI, (len(s.names), 1)); ix = s.ix; J = {n: L[i] for n, i in JI.items()}
        q[0] = J['hips']
        q[ix['spine05']] = q[ix['spine04']] = qpow(J['spineA'], .5); q[ix['spine03']] = J['spineB']
        q[ix['spine02']] = qpow(J['chest'], .6); q[ix['spine01']] = qpow(J['chest'], .4)
        for n in ('neck01', 'neck02', 'neck03'): q[ix[n]] = qpow(J['neck'], 1/3)
        q[ix['head']] = J['head']
        X = np.array([1., 0, 0]); Y = np.array([0, 1., 0])
        for k in 'LR':
            q[ix[f'clavicle.{k}']] = J['clav'+k]
            a = J['arm'+k]; tw = twist(a, X); sw = qmul(a, qinv(tw)); tw0 = s.b0['tw'+k]; tr = qmul(tw, qinv(tw0)); sh = qpow(qmul(sw, qinv(s.b0['sw'+k])), .18)
            q[ix[f'shoulder01.{k}']] = sh; q[ix[f'upperarm01.{k}']] = qmul(qinv(sh), qmul(sw, qmul(tw0, qpow(tr, .35)))); q[ix[f'upperarm02.{k}']] = qpow(tr, .65)
            h = J['hand'+k]; ht = twist(h, X); hs = qmul(qinv(ht), h); h0 = s.b0['ht'+k]; hr = qmul(ht, qinv(h0))   # 손 비틀림은 아래팔 두 뼈가 나눠 받는다
            q[ix[f'lowerarm01.{k}']] = qmul(J['fore'+k], qpow(hr, .30)); q[ix[f'lowerarm02.{k}']] = qpow(hr, .45); q[ix[f'wrist.{k}']] = qmul(qpow(hr, .25), qmul(h0, hs))
            t = J['thigh'+k]; tw = twist(t, Y); sw = qmul(t, qinv(tw)); t0 = s.b0['tt'+k]; tr = qmul(tw, qinv(t0)); q[ix[f'upperleg01.{k}']] = qmul(sw, qmul(t0, qpow(tr, .5))); q[ix[f'upperleg02.{k}']] = qpow(tr, .5)
            q[ix[f'lowerleg01.{k}']] = J['shin'+k]; q[ix[f'foot.{k}']] = J['foot'+k]; q[ix[f'toe1-1.{k}']] = J['toe'+k]
        if fingers:
            for (k, i, j), deg in fingers.items(): q[ix[f'finger{i}-{j}.{k}']] = qaxis(s.finger[(k, i)]['axis'], deg)
        return q

    def fk(s, qb, root):
        """뼈 로컬 회전 -> 전역 회전/위치. root: 엉덩이 관절 중점의 위치"""
        n = len(s.names); GQ = np.zeros((n, 4)); GP = np.zeros((n, 3))
        for i in range(n):
            if s.par[i] < 0: GQ[i] = qb[i]; GP[i] = root + qrot(qb[i], s.p[0] - s.hip)
            else: p = s.par[i]; GQ[i] = qmul(GQ[p], qb[i]); GP[i] = GP[p] + qrot(GQ[p], s.off[i])
        return GQ, GP

    def skin(s, v, W, GQ, GP):
        S = qmat(GQ) @ np.transpose(s.RA, (0, 2, 1)); T = GP - np.einsum('bij,bj->bi', S, s.p)
        M = np.concatenate([S, T[:, :, None]], 2).reshape(len(S), 12); m = (W @ M).reshape(-1, 3, 4)
        return np.einsum('nij,nj->ni', m[:, :, :3], v) + m[:, :, 3], m

    def bind_pose(s):
        """A자 바인드 자세를 표준 관절 로컬 회전으로"""
        G = {n: QI for n in JOINTS}; m = {'clav': 'clavicle', 'arm': 'upperarm01', 'fore': 'lowerarm01', 'hand': 'wrist', 'thigh': 'upperleg01', 'shin': 'lowerleg01', 'foot': 'foot', 'toe': 'toe1-1'}
        for k in 'LR':
            for j, b in m.items(): G[j+k] = s.qA[s.ix[f'{b}.{k}']]
        return np.array([G[n] if JPAR[i] < 0 else qmul(qinv(G[JOINTS[JPAR[i]]]), G[n]) for i, n in enumerate(JOINTS)])
