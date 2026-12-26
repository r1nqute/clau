"""농구 저지와 반바지: 패턴 정의, 초기 배치, 시뮬레이션."""
import numpy as np
import human as H, skel as K, cloth_sim as C

# 기준 치수(201cm 덩커, m). 다른 선수는 sx(품) sy(길이)로 비례 확대한다. UV는 기준 패턴 좌표라 네 명이 공유한다.
J = dict(W=.310, ya=.505, xs=.185, ys=.815, xn=.090, yn=.850, nf=.690, nb=.805)          # 저지
S = dict(L=.560, rise=.300, wf=.265, wb=.275, hf=.300, hb=.318, mf=.292, mb=.312, cf=.050, cb=.105)   # 반바지

def jersey_panels(sx, sy, h):
    j = J; P = {}
    for side, ny in (('F', j['nf']), ('B', j['nb'])):
        cut = (.095, .058) if side == 'F' else (.080, .048)
        arm = C.bez((j['W'], j['ya']), (j['W']-cut[0], j['ya']+.012), (j['xs']-.030, j['ya']+.12), (j['xs'], j['ys']), 60)
        d = j['yn']-ny
        neck = C.bez((j['xn'], j['yn']), (j['xn']-.012, j['yn']-d*.62), (j['xn']*.62, ny), (0, ny), 40)
        P[side] = dict(hem=np.array([(-j['W'], 0), (0, -.012), (j['W'], 0)]) if 0 else C.bez((-j['W'], 0), (-.12, -.008), (.12, -.008), (j['W'], 0), 40),
                       sideR=np.array([(j['W'], 0), (j['W'], j['ya'])]), armR=arm, shR=np.array([(j['xs'], j['ys']), (j['xn'], j['yn'])]),
                       neck=np.r_[neck, (neck*[-1, 1])[::-1][1:]])
    out = []
    cnt = lambda s: max(3, int(round(C.length(s*[sx, sy])/h))+1)
    ids = {}; verts2 = []; tri = []; uvt = []; nv = 0
    # 봉제선 점 개수는 앞판 기준
    n = dict(side=cnt(P['F']['sideR']), sh=cnt(P['F']['shR']))
    for side in 'FB':
        p = P[side]; q = dict(hem=C.resample(p['hem'], cnt(p['hem'])), sideR=C.resample(p['sideR'], n['side']), armR=C.resample(p['armR'], cnt(p['armR'])), shR=C.resample(p['shR'], n['sh']), neck=C.resample(p['neck'], cnt(p['neck'])))
        q['shL'] = (q['shR']*[-1, 1])[::-1]; q['armL'] = (q['armR']*[-1, 1])[::-1]; q['sideL'] = (q['sideR']*[-1, 1])[::-1]
        order = ['hem', 'sideR', 'armR', 'shR', 'neck', 'shL', 'armL', 'sideL']; B = []; tag = []
        for o in order:
            for i, a in enumerate(q[o][:-1]): B.append(a); tag.append((o, i))
        B = np.array(B); V, T = C.triangulate(B*[sx, sy], h, 3 if side == 'F' else 4); V = V/[sx, sy]
        gid = np.full(len(V), -1)
        for i, (o, k) in enumerate(tag):
            key = None; m = len(q[o])-1
            if o == 'sideR': key = ('sR', k)
            elif o == 'armR' and k == 0: key = ('sR', n['side']-1)
            elif o == 'shR': key = ('hR', k)
            elif o == 'neck' and k == 0: key = ('hR', n['sh']-1)
            elif o == 'shL': key = ('hL', n['sh']-1-k)
            elif o == 'armL' and k == 0: key = ('hL', 0)
            elif o == 'sideL': key = ('sL', n['side']-1-k)
            elif o == 'hem' and k == 0: key = ('sL', 0)
            if key is None: continue
            if key in ids: gid[i] = ids[key]
            else: ids[key] = nv; gid[i] = nv; nv += 1
        r = gid < 0; gid[r] = nv+np.arange(r.sum()); nv += r.sum()
        out.append(dict(side=side, V=V, T=T, gid=gid, tag=tag))
    return out, nv

def body_profile(sk, v, W, legs=False):
    """몸통만의 높이별 반폭/앞/뒤 (legs=True면 다리까지 포함)"""
    ix = sk.ix; tor = [ix[b] for b in ix if b.startswith(('spine', 'root', 'pelvis', 'clavicle', 'neck01')+(('upperleg', 'lowerleg') if legs else ()))]
    m = W[:13380][:, tor].sum(1) > .55; q = v[:13380][m]; ys = np.arange(.6, 2.2, .02); R = []
    for y in ys:
        s = q[np.abs(q[:, 1]-y) < .025]; R.append((np.abs(s[:, 0]).max(), s[:, 2].max(), s[:, 2].min()) if len(s) > 6 else (np.nan,)*3)
    R = np.array(R)
    for k in range(3): g = ~np.isnan(R[:, k]); R[:, k] = np.interp(ys, ys[g], R[g, k])
    return ys, R, q

def dress_jersey(sk, v, W, h, sx=1, sy=1):
    pan, nv = jersey_panels(sx, sy, h); ys, R, tq = body_profile(sk, v, W); x3 = np.zeros((nv, 3)); cnt = np.zeros(nv)
    allb = v[:13380]; notneck = W[:13380][:, [sk.ix[b] for b in ('neck01', 'neck02', 'neck03', 'head', 'jaw')]].sum(1) < .35
    def ysh(x): s = allb[notneck & (np.abs(allb[:, 0]-x) < .018) & (np.abs(allb[:, 2]-.01) < .05)]; return s[:, 1].max() if len(s) else allb[notneck][:, 1].max()
    gx = np.linspace(-.3, .3, 61); gy = np.array([ysh(x) for x in gx]); gy = np.convolve(np.pad(gy, 2, 'edge'), np.ones(5)/5, 'valid')
    j = J; xm = (j['xs']+j['xn'])/2*sx; ytop = np.interp(xm, gx, gy)+.022; y0 = ytop-j['ys']*sy*.985
    tris, uvt = [], []
    ya = y0+j['ya']*sy
    for p in pan:
        V = p['V']*[sx, sy]; sg = 1 if p['side'] == 'F' else -1; X = np.zeros((len(V), 3))
        for i, (px, py) in enumerate(V):
            y = y0+py; yy = min(y, ya); a = np.interp(yy, ys, R[:, 0]); zf = np.interp(yy, ys, R[:, 1]); zb = np.interp(yy, ys, R[:, 2]); zc = (zf+zb)/2; a = max(a, .16)+.02; b = (zf-zb)/2+.03
            per = np.pi*(3*(a+b)-np.sqrt((3*a+b)*(a+3*b))); k = max(1.02, 4*j['W']*sx/per); a *= k; b *= k**1.0
            ph = np.linspace(0, np.pi/2, 40); arc = np.r_[0, np.cumsum(np.hypot(np.diff(a*np.sin(ph)), np.diff(b*np.cos(ph))))]; f = np.interp(abs(px)/(j['W']*sx)*arc[-1], arc, ph)
            z = zc+sg*b*np.cos(f); x = np.sign(px)*a*np.sin(f)
            t = np.clip((py-(j['ys']*sy-.15))/.15, 0, 1)
            if py > j['ya']*sy:
                tt = np.clip((py-j['ya']*sy)/((j['ys']-j['ya'])*sy), 0, 1); x = x*(1-tt)+px*tt    # 어깨 쪽은 패턴 x 그대로
            z = z*(1-t**2.2)+.0*t**2.2; cap = np.interp(x, gx, gy)+.02; y = y if t == 0 else min(y+0.0, cap) if t > .55 else y
            X[i] = (x, y, z)
        g = p['gid']; np.add.at(x3, g, X); np.add.at(cnt, g, 1); tris.append(g[p['T']][:, ::1] if sg > 0 else g[p['T']][:, ::-1]); u = V[p['T']] if sg > 0 else V[p['T']][:, ::-1]; uvt.append(u)
    x3 /= cnt[:, None]; T = np.concatenate(tris); U = np.concatenate(uvt)
    return x3, T, U, pan

def shorts_panels(sx, sy, h):
    s = S; L = s['L']; inn = L-s['rise']; P = {}
    for side in 'FB':
        w, hp, m, c = (s['wf'], s['hf'], s['mf'], s['cf']) if side == 'F' else (s['wb'], s['hb'], s['mb'], s['cb'])
        top = L if side == 'F' else L+.012
        P[side] = dict(hem=np.array([(-c*.55, 0), (m, 0)]), out=np.r_[C.bez((m, 0), (m-.004, L*.35), (hp+.006, L*.55), (hp, L*.70), 30), C.bez((hp, L*.70), (hp-.004, L*.84), (w+.006, L*.95), (w, L), 20)[1:]],
                       waist=np.array([(w, L), (0, top)]), crotch=C.bez((0, top), (0, inn+.13), (-.002, inn+.012), (-c, inn), 40), inseam=np.array([(-c, inn), (-c*.55, 0)]))
    cnt = lambda q: max(3, int(round(C.length(q*[sx, sy])/h))+1)
    n = {k: cnt(P['F'][k]) for k in ('out', 'crotch', 'inseam', 'waist', 'hem')}
    pan = []; ids = {}; nv = 0
    for leg in 'LR':
        for side in 'FB':
            p = P[side]; nn = dict(n)
            if side == 'B': nn['crotch'] = cnt(p['crotch']); nn['hem'] = cnt(p['hem']); nn['waist'] = n['waist']
            q = {k: C.resample(p[k], nn[k]) for k in ('hem', 'out', 'waist', 'crotch', 'inseam')}
            B, tag = [], []
            for o in ('hem', 'out', 'waist', 'crotch', 'inseam'):
                for i, a in enumerate(q[o][:-1]): B.append(a); tag.append((o, i))
            V, T = C.triangulate(np.array(B)*[sx, sy], h, 5+(side == 'B')); V = V/[sx, sy]; gid = np.full(len(V), -1)
            for i, (o, k) in enumerate(tag):
                key = None
                if o == 'out': key = ('out', leg, k)
                elif o == 'waist' and k == 0: key = ('out', leg, nn['out']-1)
                elif o == 'crotch': key = ('cr', side, k) if k < nn['crotch']-1 else None
                elif o == 'inseam': key = ('ins', leg, k) if k else ('cp', 0)      # 네 판이 만나는 가랑이 점
                elif o == 'hem' and k == 0: key = ('ins', leg, nn['inseam']-1)
                if key is None: continue
                if key in ids: gid[i] = ids[key]
                else: ids[key] = nv; gid[i] = nv; nv += 1
            r = gid < 0; gid[r] = nv+np.arange(r.sum()); nv += r.sum(); pan.append(dict(leg=leg, side=side, V=V, T=T, gid=gid, tag=tag))
    return pan, nv

def dress_shorts(sk, v, W, h, sx=1, sy=1, waist_y=None):
    pan, nv = shorts_panels(sx, sy, h); s = S; ys, R, _ = body_profile(sk, v, W, True); x3 = np.zeros((nv, 3)); cnt = np.zeros(nv); L = s['L']*sy; inn = (s['L']-s['rise'])*sy
    hipj = sk.r['upperleg01.L']['head']; kn = sk.r['lowerleg01.L']['head']; yw = waist_y or hipj[1]+.055*sy; pin = np.zeros(nv, bool)
    b = v[:13380]; ring = b[(np.abs(b[:, 1]-yw) < .02) & (np.abs(b[:, 0]) < .24)]
    ang = np.arctan2(ring[:, 0], ring[:, 2]-ring[:, 2].mean()); zc0 = ring[:, 2].mean(); o = np.argsort(ang); A = ang[o]; Rr = np.hypot(ring[:, 0], ring[:, 2]-zc0)[o]
    nbn = 72; bins = np.linspace(-np.pi, np.pi, nbn+1); rr = np.array([Rr[(A >= bins[i]-.09) & (A < bins[i+1]+.09)].max() if ((A >= bins[i]-.09) & (A < bins[i+1]+.09)).any() else np.nan for i in range(nbn)]); g = ~np.isnan(rr); ca = (bins[1:]+bins[:-1])/2; rr = np.interp(ca, ca[g], rr[g])
    tris, uvt = [], []
    for p in pan:
        V = p['V']*[sx, sy]; ls = 1 if p['leg'] == 'L' else -1; sg = 1 if p['side'] == 'F' else -1; X = np.zeros((len(V), 3)); c = (s['cf'] if sg > 0 else s['cb'])*sx
        hp = (s['hf'] if sg > 0 else s['hb'])*sx; w = (s['wf'] if sg > 0 else s['wb'])*sx; m = (s['mf'] if sg > 0 else s['mb'])*sx
        for i, (px, py) in enumerate(V):
            y = yw-(L-py)
            # 골반 쪽 배치
            yy = max(y, yw-.16); a = np.interp(yy, ys, R[:, 0])+.02; zf = np.interp(yy, ys, R[:, 1])+.02; zb = np.interp(yy, ys, R[:, 2])-.02; zc = (zf+zb)/2; bb = (zf-zb)/2; wd = np.interp(py, [0, L*.7, L], [m, hp, w]); k = max(1, np.interp(py, [L-.05, L], [wd/(np.pi/4*(a+bb)), 1.]))
            f = np.clip(px/wd, 0, 1)*np.pi/2; Xa = np.array([ls*a*k*np.sin(f), y, zc+sg*bb*k*np.cos(f)])
            # 다리 쪽 배치
            t = np.clip((hipj[1]-y)/(hipj[1]-kn[1]), 0, 1.1); cx = hipj[0]+(kn[0]-hipj[0])*t; cz = hipj[2]+(kn[2]-hipj[2])*t+.005; xi = -c*np.interp(py, [0, inn], [.55, 1]); th = -np.pi/2+np.clip((px-xi)/(wd-xi), 0, 1)*np.pi
            half = (wd-xi); r0 = half/np.pi*1.02; rx = min(r0*1.08, cx-.004) if 0 else r0*1.02; rx_in = min(rx, cx-.006)
            sx_ = np.sin(th); Xb = np.array([ls*(cx+(rx if sx_ > 0 else rx_in)*sx_), y, cz+sg*r0*1.05*np.cos(th)])
            t2 = np.clip((py-(inn-.03))/.10, 0, 1); t2 = t2*t2*(3-2*t2); X[i] = Xb*(1-t2)+Xa*t2
        g = p['gid']; np.add.at(x3, g, X); np.add.at(cnt, g, 1); flip = (ls*sg) < 0
        tris.append(g[p['T']][:, ::-1] if flip else g[p['T']]); uvt.append(V[p['T']][:, ::-1] if flip else V[p['T']])
        # 허리 밴드 고정점
        for i, (o_, k) in enumerate(p['tag']):
            if o_ == 'waist' or (o_ == 'crotch' and k == 0): pin[g[i]] = True
    x3 /= cnt[:, None]; T = np.concatenate(tris); U = np.concatenate(uvt)
    for i in np.where(pin)[0]:
        a = np.arctan2(x3[i, 0], x3[i, 2]-zc0); r = np.interp(a, ca, rr, period=2*np.pi)+.007; x3[i] = (r*np.sin(a), yw, zc0+r*np.cos(a))
    return x3, T, U, pan, pin
