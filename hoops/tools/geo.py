"""맵 모델링 도구. 게임 좌표(m, Y 위). 재질별 정점 버퍼를 만들고 라이트맵 UV를 직접 배치한다."""
import numpy as np
A = lambda *x: np.array(x, float)
def norm(v): v = np.asarray(v, float); return v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

class Geo:
    def __init__(s): s.parts = []          # dict(p, n, uv, t, mat, lm=(차트 w,h, 좌표 0..1) 또는 None)
    def add(s, p, n, uv, t, mat, lm=None, tag=None): s.parts.append(dict(p=np.asarray(p, float), n=np.asarray(n, float), uv=np.asarray(uv, float), t=np.asarray(t, int), mat=mat, lm=lm, tag=tag)); return s.parts[-1]
    def quad(s, o, eu, ev, mat, nu=1, nv=1, uvs=1., uv0=(0, 0), dens=1., rot=False, tag=None, lm=True):
        """o에서 eu(가로), ev(세로)로 펼친 판. 법선 = eu x ev. dens: 라이트맵 밀도 배율(0이면 정점 굽기)"""
        o, eu, ev = map(lambda x: np.asarray(x, float), (o, eu, ev)); W, Hh = np.linalg.norm(eu), np.linalg.norm(ev); a, b = np.meshgrid(np.linspace(0, 1, nu+1), np.linspace(0, 1, nv+1)); a, b = a.ravel(), b.ravel()
        p = o+a[:, None]*eu+b[:, None]*ev; n = np.tile(norm(np.cross(eu, ev)), (len(p), 1)); uv = np.stack([a*W, b*Hh], 1)*uvs+np.array(uv0)
        if rot: uv = uv[:, ::-1]
        t = []
        for j in range(nv):
            for i in range(nu): k = j*(nu+1)+i; t += [(k, k+1, k+nu+2), (k, k+nu+2, k+nu+1)]
        return s.add(p, n, uv, t, mat, (W, Hh, np.stack([a, b], 1), dens) if (lm and dens > 0) else None, tag)
    def box(s, lo, hi, mat, faces='xXyYzZ', uvs=1., dens=1., div=None, tag=None, lm=True):
        lo, hi = np.minimum(lo, hi).astype(float), np.maximum(lo, hi).astype(float); d = hi-lo; X, Y, Z = np.eye(3)*d; c = lambda L: max(1, int(np.ceil(L/div))) if div else 1; k = dict(uvs=uvs, dens=dens, tag=tag, lm=lm)
        if 'x' in faces: s.quad(lo, Z, Y, mat, c(d[2]), c(d[1]), uv0=(lo[2], lo[1]), **k)
        if 'X' in faces: s.quad(lo+X+Z, -Z, Y, mat, c(d[2]), c(d[1]), uv0=(-hi[2], lo[1]), **k)
        if 'z' in faces: s.quad(lo+X, -X, Y, mat, c(d[0]), c(d[1]), uv0=(-hi[0], lo[1]), **k)
        if 'Z' in faces: s.quad(lo+Z, X, Y, mat, c(d[0]), c(d[1]), uv0=(lo[0], lo[1]), **k)
        if 'Y' in faces: s.quad(lo+Y+Z, X, -Z, mat, c(d[0]), c(d[2]), uv0=(lo[0], -hi[2]), **k)
        if 'y' in faces: s.quad(lo, X, Z, mat, c(d[0]), c(d[2]), uv0=(lo[0], lo[2]), **k)
    def rbox(s, lo, hi, r, mat, seg=2, uvs=1., tag=None):
        """모서리를 둥글린 상자(정점 굽기)"""
        lo, hi = np.minimum(lo, hi).astype(float), np.maximum(lo, hi).astype(float); c, h = (lo+hi)/2, (hi-lo)/2; r = min(r, h.min()*.98); g = []
        for i in range(3): e = np.r_[-h[i], -h[i]+r*(1-np.cos(np.linspace(0, np.pi/2, seg+1)[1:])), h[i]-r*(1-np.cos(np.linspace(np.pi/2, 0, seg+1)[:-1])), h[i]] if 0 else None
        k = seg*2+2
        for ax in range(3):
            for sg in (-1, 1):
                u, w = (ax+1) % 3, (ax+2) % 3; an = np.r_[np.linspace(-np.pi/4, 0, seg+1), np.linspace(0, np.pi/4, seg+1)]; tu = np.r_[np.full(seg+1, -1.), np.full(seg+1, 1.)]; a, b = np.meshgrid(np.arange(k), np.arange(k)); a, b = a.ravel(), b.ravel()
                d = np.zeros((k*k, 3)); d[:, ax] = sg; d[:, u] = np.tan(an[a]); d[:, w] = np.tan(an[b]); d = norm(d); core = np.zeros((k*k, 3)); core[:, ax] = sg*(h[ax]-r); core[:, u] = tu[a]*(h[u]-r); core[:, w] = tu[b]*(h[w]-r); p = c+core+d*r; uv = np.stack([p[:, u], p[:, w]], 1)*uvs; t = []
                for j in range(k-1):
                    for i in range(k-1): q = j*k+i; f = [(q, q+1, q+k+1), (q, q+k+1, q+k)]; t += f if sg > 0 else [x[::-1] for x in f]
                s.add(p, d, uv, t, mat, None, tag)
    def tube(s, pts, r, mat, seg=10, uvs=1., caps=True, tag=None, closed=False):
        """점들을 잇는 관. r은 수 또는 점마다"""
        P = np.asarray(pts, float); n = len(P); R = np.broadcast_to(np.asarray(r, float), (n,)); T = norm(np.roll(P, -1, 0)-np.roll(P, 1, 0)) if closed else norm(np.gradient(P, axis=0)); up = A(0, 1, 0) if abs(T[0][1]) < .9 else A(1, 0, 0); N = norm(np.cross(T[0], up)); p, nn, uv, t = [], [], [], []; L = 0; m = n+1 if closed else n
        for i in range(m):
            k = i % n
            if i: L += np.linalg.norm(P[k]-P[(i-1) % n]); N = norm(N-T[k]*(N@T[k]))
            B = np.cross(T[k], N); a = np.linspace(0, 2*np.pi, seg+1); d = np.cos(a)[:, None]*N+np.sin(a)[:, None]*B; p.append(P[k]+d*R[k]); nn.append(d); uv.append(np.stack([a/(2*np.pi)*2*np.pi*R[k], np.full(seg+1, L)], 1)*uvs)
        for i in range(m-1):
            for j in range(seg): q = i*(seg+1)+j; t += [(q, q+1, q+seg+2), (q, q+seg+2, q+seg+1)]
        p, nn, uv = np.concatenate(p), np.concatenate(nn), np.concatenate(uv); t = np.array(t)
        e = p[t]; fl = (np.cross(e[:, 1]-e[:, 0], e[:, 2]-e[:, 0])*nn[t[:, 0]]).sum(1).mean() < 0
        s.add(p, nn, uv, t[:, ::-1] if fl else t, mat, None, tag)
        if caps and not closed:
            for i, sg in ((0, -1), (n-1, 1)):
                if R[i] < 1e-4: continue
                a = np.linspace(0, 2*np.pi, seg+1); B = np.cross(T[i], norm(np.cross(T[i], A(.3, .8, .5)))); N2 = np.cross(B, T[i]); c = P[i]+R[i]*(np.cos(a)[:, None]*N2+np.sin(a)[:, None]*B); q = np.r_[[P[i]], c]; tt = [(0, j+1, j+2) for j in range(seg)]; e = q[tt[0][1]]-q[0]; f = q[tt[0][2]]-q[0]
                if np.cross(e, f)@(T[i]*sg) < 0: tt = [x[::-1] for x in tt]
                s.add(q, np.tile(T[i]*sg, (len(q), 1)), np.r_[[[0, 0]], np.stack([np.cos(a), np.sin(a)], 1)*R[i]]*uvs, tt, mat, None, tag)
    def lathe(s, prof, mat, seg=32, o=(0, 0, 0), axis='y', uvs=1., tag=None, arc=2*np.pi):
        """(반지름, 높이) 단면을 돌린다"""
        q = np.asarray(prof, float); d = np.gradient(q, axis=0); nr = norm(np.stack([d[:, 1], -d[:, 0]], 1)); a = np.linspace(0, arc, seg+1); p, n, uv = [], [], []; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
        for i in range(len(q)):
            c, sn = np.cos(a), np.sin(a); p.append(np.stack([q[i, 0]*c, np.full(seg+1, q[i, 1]), q[i, 0]*sn], 1)); n.append(np.stack([nr[i, 0]*c, np.full(seg+1, nr[i, 1]), nr[i, 0]*sn], 1)); uv.append(np.stack([a*max(q[:, 0].max(), .01), np.full(seg+1, L[i])], 1)*uvs)
        t = []
        for i in range(len(q)-1):
            for j in range(seg): k = i*(seg+1)+j; t += [(k, k+seg+1, k+seg+2), (k, k+seg+2, k+1)]
        p, n = np.concatenate(p), np.concatenate(n)
        if axis == 'x': p, n = p[:, [1, 0, 2]]*[1, -1, 1], n[:, [1, 0, 2]]*[1, -1, 1]
        if axis == 'z': p, n = p[:, [0, 2, 1]]*[1, -1, 1], n[:, [0, 2, 1]]*[1, -1, 1]
        t = np.array(t); e = p[t]; c = np.cross(e[:, 1]-e[:, 0], e[:, 2]-e[:, 0]); fl = (c*n[t].mean(1)).sum() < 0; s.add(p+np.asarray(o), n, np.concatenate(uv), t[:, ::-1] if fl else t, mat, None, tag)
    def xform(s, i0, M, tr=(0, 0, 0)):
        for q in s.parts[i0:]: q['p'] = q['p']@np.asarray(M).T+np.asarray(tr); q['n'] = norm(q['n']@np.linalg.inv(np.asarray(M)))
    # ---- 라이트맵 배치 ----
    def pack(s, size, dens, pad=2):
        """dens: m당 텍셀. 선반 방식으로 차트를 놓고 uv2(0..1)를 만든다"""
        ch = [(i, q) for i, q in enumerate(s.parts) if q['lm']]; R = []
        for i, q in ch: w, h, _, k = q['lm']; R.append([max(3, int(np.ceil(w*dens*k)))+pad*2, max(3, int(np.ceil(h*dens*k)))+pad*2, i])
        for r in R:
            r.append(r[1] > r[0])
            if r[3]: r[0], r[1] = r[1], r[0]
        R.sort(key=lambda r: (-r[1], -r[0])); x = y = sh = 0
        for w, h, i, rot in R:
            if w > size: raise SystemExit(f'차트가 너무 큼 {w}')
            if x+w > size: x = 0; y += sh; sh = 0
            sh = max(sh, h); ab = s.parts[i]['lm'][2]; ab = ab[:, ::-1] if rot else ab; s.parts[i]['uv2'] = np.stack([(x+pad+.5+ab[:, 0]*(w-2*pad-1))/size, (y+pad+.5+ab[:, 1]*(h-2*pad-1))/size], 1); x += w
        return (y+sh)/size
