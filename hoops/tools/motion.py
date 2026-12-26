"""모션 데이터베이스: 클립 선별 -> 30fps 자세, 발 닿음, 드리블 접촉(잡음·놓음) 시각 -> data/motion.png
   motion.py build <출력폴더>    motion.py ev <클립...>"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import skel as K, motion_scan as M, bvh
from pack import Pack
SP = M.SP
T = []
def add(kind, *names):
    for n in names:
        p = n.split(':'); T.append((p[0], float(p[1]) if len(p) > 1 else 0, float(p[2]) if len(p) > 2 else None, kind))
# D: 공을 튀기며 이동  N: 공 없이 이동·수비  A: 정해진 동작(슛, 점프, 덩크, 넘어짐 …)
add('D', '06_02', '06_03', '06_04', '06_05', '06_06', '06_07', '06_08', '06_09', '06_10:0:8.6', '06_11', '06_12', '06_13:0.3:40.4', '78_01', '78_02', '78_03', '78_04', '78_05', '78_06', '78_07', '78_08', '78_09', '78_10', '78_13', '78_14', '78_15', '78_16', '78_17', '78_18', '78_19', '78_20:0.45', '78_21:0.45', '78_22:2.6', '78_23:2.3', '78_32', '78_33', '78_34', '78_35')
add('N', '78_12', '78_24', '78_25', '78_26', '78_27', '78_28', '78_29', '78_30', '16_08', '16_12', '16_14', '16_15', '16_17', '16_19', '16_21', '16_23', '16_25', '16_27', '16_29', '16_31', '16_32', '16_33', '16_34', '16_35', '16_37', '16_39', '16_41', '16_42', '16_43', '16_44', '16_45', '16_48', '16_49', '16_51', '16_53', '16_54', '16_55', '16_56', '16_57', '127_03:1', '127_04:1.4', '127_05:1', '127_07', '127_09', '127_10', '127_11', '127_12', '127_15', '127_16', '127_17', '127_18', '127_19', '127_20', '143_02', '143_01', '69_34:2:12')
add('A', '06_14', '06_15', '78_20', '78_22', '78_23', '78_31', '124_03:0:6', '124_04:0:5', '124_05:1.8:5.6', '124_06:1.6:5.4', '124_13:4:7', '127_21:0.3:1.9', '127_22:0.3:2', '127_25', '127_26', '127_27', '127_28', '49_04', '49_05', '13_42:0.4:3', '13_41:0.4:2.9', '13_39:0.4:2.7', '13_19:0.6:3.4', '13_13:0.4:3.4', '16_03:0.8:3', '16_05', '16_07', '16_09', '16_10', '118_05:1:4.4', '118_12:1:4', '75_16', '75_07:0:4', '90_18:0.2:1.6', '140_08:1.5:6.2', '104_13')
def clip(name, t0=0, t1=None):
    b = bvh.load(f'{SP}/src/cmu/{name}.bvh'); d, GQ, GP = M.clip(name); fps = d['fps']; LR, GR, G = bvh.fk(b, 4); G = G[1:]; N = {n: i for i, n in enumerate(b.names)}; leg = d['leg']
    an = [G[:, N[s+'Foot']]/leg for s in ('Left', 'Right')]; to = [G[:, N[s+'ToeBase']]/leg for s in ('Left', 'Right')]
    spd = lambda p: np.linalg.norm(np.gradient(p, axis=0)*fps, axis=1); af = [np.percentile(a[:, 1][spd(a) < .35], 12) if (spd(a) < .35).sum() > 5 else np.percentile(a[:, 1], 4) for a in an]; tf = [np.percentile(a[:, 1], 6) for a in to]; A0 = float(np.mean(af))
    ct = np.zeros(len(G), np.uint8)
    for k in (0, 1):
        heel = (an[k][:, 1] < af[k]+.04) & (spd(an[k]) < .55); toe = (to[k][:, 1] < tf[k]+.032) & (spd(to[k]) < .60); c = clean(toe, 2); h = clean(heel & toe, 2); ct |= (c.astype(np.uint8) << (2*k)) | (h.astype(np.uint8) << (2*k+1))
    root = d['root'].copy(); g = d['ground']/leg; root[:, 1] = root[:, 1]+g-A0      # 엉덩이 높이는 평발일 때의 발목에서 잰다
    i0 = int(round(t0*fps)); i1 = len(root) if t1 is None else min(len(root), int(round(t1*fps))); return d, GQ, GP, root, ct, fps, slice(i0, i1)
def clean(x, n):
    from scipy.ndimage import binary_closing, binary_opening
    s = np.ones(n+1, bool); return binary_opening(np.pad(binary_closing(np.pad(x, n+1), s), 0), np.ones(n, bool))[n+1:-n-1]
def palm(GQ, GP, j):
    s = .09 if j == 9 else -.09; return GP[:, j]+K.qrot(GQ[:, j], np.broadcast_to([s, 0, 0], (len(GP), 3))), -K.qrot(GQ[:, j], np.broadcast_to([0, -1., 0], (len(GP), 3)))[:, 1]
# 자동 검출이 놓친 클립은 손 높이 곡선을 보고 직접 적었다 (손, 잡음, 놓음)
FIXED = {'78_35': [(1, 0, .86), (1, 1.06, 1.42)], '78_13': [(1, 0, .34), (0, .60, 1.02)], '78_19': [(0, 0, .50), (1, .72, 1.18)]}
def events(name):
    """60fps로 다시 읽어 공이 손에 닿아 있는 구간을 찾는다 -> [(손 0왼/1오, 잡음 s, 놓음 s, 잡은 높이, 놓은 높이)]"""
    if name in FIXED: return [(h, c, r, .8, .8) for h, c, r in FIXED[name]], 0
    d, GQ, GP = M.clip(name, 2); fps = d['fps']; P = []; n = len(GP); S = {}
    for h, j in ((0, 9), (1, 13)):
        p, pd = palm(GQ, GP, j); y = M.smooth(p[:, 1]*.95, 1.6); v = np.gradient(y)*fps; S[h] = (y, v, pd); i = 2
        while i < n-2:
            if v[i] < -.75 and v[i] <= v[i-1] and v[i] < v[i+1]:
                a = i
                while a > 0 and v[a] < 0: a -= 1
                q = pd[max(a, i-int(.16*fps)):i+1].mean(); amp = y[a]-y[i]
                if q > .52 and amp > .07 and y[a] < 1.62: P.append((i/fps, h, a/fps, y[i], q, amp))
            i += 1
    P.sort(); Q = []
    for e in P:      # 너무 가까운 것은 더 확실한 쪽만
        if Q and e[0]-Q[-1][0] < .24:
            if e[4]*e[5] > Q[-1][4]*Q[-1][5]: Q[-1] = e
        else: Q.append(e)
    E = []; prev = None
    for tr, h, top, yr, q, amp in Q:
        y, v, pd = S[h]; it = int(top*fps)
        if prev is None: c = 0.
        else:
            m = it
            lo = int((prev+.10)*fps)
            seg = y[lo:it+1]; m = lo+int(np.argmin(seg)) if len(seg) > 2 else it; Tf = max(.19, (yr+y[min(m, n-1)]-.24)/6.2); c = max(m/fps, prev+Tf); c = min(c, max(top-.03, prev+.17))
        E.append((h, c, tr, float(y[min(int(c*fps), n-1)]), float(yr))); prev = tr
    return E, n/fps
def build(out):
    pk = Pack(); C = []; Qa = []; R = []; Y = []; CT = []; n0 = 0
    for name, t0, t1, kind in T:
        d, GQ, GP, root, ct, fps, s = clip(name, t0, t1); f = M.facing(GQ); yaw = np.unwrap(np.arctan2(f[:, 0], f[:, 2])); yaw = M.smooth(yaw, 1.2); L = d['L'].copy(); yq = np.stack([0*yaw, np.sin(yaw/2), 0*yaw, np.cos(yaw/2)], -1); L[:, 0] = K.qmul(K.qinv(yq), L[:, 0]); L = L*np.where(L[..., 3:] < 0, -1, 1)
        for i in range(22):
            for t in range(1, len(L)):
                if (L[t, i]*L[t-1, i]).sum() < 0: L[t, i] *= -1
        ref = M.smooth(root[:, [0, 2]], 3.2); L, root, ct, yaw, ref = L[s], root[s], ct[s], yaw[s], ref[s]; o = ref[0].copy(); n = len(L); ev = []
        if kind == 'D' or name in ('06_14', '06_15', '78_20', '78_22', '78_23'):
            E, dur = events(name); ev = [[h, round((c-t0)*fps, 2), round((r-t0)*fps, 2)] for h, c, r, _, _ in E if r-t0 > 0]
        C.append(dict(n=name+('' if kind == 'D' or not any(c['n'] == name for c in C) else '.'+kind), k=kind, s=n0, c=n, ev=ev, t0=t0)); n0 += n
        q = np.round(L*32000).astype(np.int32); dq = np.diff(q, axis=0, prepend=0*q[:1]); Qa.append(dq.astype(np.int16)); R.append(np.c_[ref-o, root[:, 1], root[:, [0, 2]]-ref]); Y.append(yaw); CT.append(ct)
    Qa = np.concatenate(Qa); R = np.concatenate(R); Y = np.concatenate(Y); pk.add('q', Qa.transpose(1, 2, 0)); pk.add('r', np.round(R*2000).astype(np.int16).T); pk.add('y', Y.astype(np.float32)); pk.add('c', np.concatenate(CT)); pk.meta = dict(fps=30, clips=C, frames=n0); os.makedirs(out, exist_ok=True); k = pk.save(f'{out}/motion.png'); print('프레임', n0, '크기', k//1024, 'KB', '최대 위치', np.abs(R).max(0).round(2))
if __name__ == '__main__':
    if sys.argv[1] == 'build': build(sys.argv[2])
    else:
        for n in sys.argv[2:]:
            E, dur = events(n); print(n, f'{dur:.2f}s', ' '.join(f"{'LR'[h]}[{c:.2f}-{r:.2f}|{a:.2f},{b:.2f}]" for h, c, r, a, b in E))
