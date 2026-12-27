"""공원 코트 표면: 갈라짐(거리장), 페인트 벗겨짐, 낮은 자리(물웅덩이), 보수 자국 + 낙엽 그림. courtmap.py"""
import cv2, numpy as np, os
from scipy.spatial import cKDTree
OUT = '/home/user/clau/hoops/data/maps'; X0, Z0, W, L = -10.5, -3.5, 21., 19.5       # 갈라짐 지도의 범위(앞쪽 절반, 뒤쪽은 뒤집어 다시 쓴다)
rng = np.random.default_rng(11)
def fbm(h, w, base, oct=5, gain=.5, seed=0):
    r = np.random.default_rng(seed); o = np.zeros((h, w), np.float32); a = 1.; s = 0
    for k in range(oct): n = base*2**k; g = r.random((max(2, int(np.ceil(n*h/w)))+3, n+3), np.float32); u = cv2.resize(g, None, fx=w/n, fy=w/n, interpolation=cv2.INTER_CUBIC); y, x = int(w/n), int(w/n); o += a*u[y:y+h, x:x+w]; s += a; a *= gain
    return o/s
def cracks():
    PX = 195.05*1.; w, h = 4096, int(round(4096*L/W)); m = np.full((h, w), 255, np.uint8); wd = np.zeros((h, w), np.float32); P = w/W; lines = []
    def walk(p, a, n, th, sp=.045, wig=.46, br=.0085, dep=0):
        q = [p]; b = a; v = 0
        for i in range(n):
            v = v*.72+rng.normal(0, wig)*.45; b = a+(b-a)*.84+v*.80; p = p+sp*rng.uniform(.6, 1.4)*np.array([np.cos(b), np.sin(b)]); q.append(p)
            if rng.random() < br and dep < 2: walk(p, a+rng.choice([-1, 1])*rng.uniform(.8, 1.5), int(n*rng.uniform(.12, .40)), th*rng.uniform(.45, .75), sp, wig, br*.8, dep+1)
            if not (X0-.5 < p[0] < X0+W+.5 and Z0-.5 < p[1] < Z0+L+.5): break
        lines.append((np.array(q), th))
    for p, a, n, th in (((-10.6, 2.2), .10, 420, .0050), ((3.4, -3.6), 1.42, 420, .0062), ((10.6, 9.6), 3.28, 300, .0040), ((-6.2, 16.1), -1.25, 260, .0042), ((-10.6, 12.6), -.35, 150, .0034), ((8.2, -3.6), 1.9, 200, .0034), ((-3.2, -3.6), 1.75, 130, .0036), ((10.6, 3.4), 2.75, 110, .0030)): walk(np.array(p, float), a, n, th)
    for _ in range(20): walk(np.array([rng.uniform(X0, X0+W), rng.uniform(Z0, Z0+L)]), rng.uniform(0, 6.28), int(rng.uniform(12, 46)), rng.uniform(.0012, .0024), br=.02)
    # 거북등 갈라짐: 가장자리와 몇 군데
    pts = rng.uniform([X0, Z0], [X0+W, Z0+L], (int(W*L*30), 2)); 
    from scipy.spatial import Voronoi
    vo = Voronoi(pts); den = lambda p: (np.minimum.reduce([p[0]-X0, X0+W-p[0], p[1]-Z0]) < .55+.5*np.sin(p[0]*1.3+p[1]*2.1)) or min(*[np.hypot((p[0]-a)*k, p[1]-b)/(r*(1+.42*np.sin(3*np.arctan2(p[1]-b, p[0]-a)+a)+.25*np.sin(7*np.arctan2(p[1]-b, p[0]-a)))) for a, b, r, k in ((4.4, 2.6, .95, .7), (-7.6, 2.9, 1.2, 1.5), (1.6, 11.2, .7, .6), (8.6, 9.3, 1.1, 1.3))]) < 1
    for a, b in vo.ridge_vertices:
        if a < 0 or b < 0: continue
        p, q = vo.vertices[a], vo.vertices[b]
        if np.hypot(*(p-q)) < 1.2 and den((p+q)/2) and rng.random() < .82: k = max(2, int(np.hypot(*(p-q))/.03)); t = np.linspace(0, 1, k)[:, None]; r = p+(q-p)*t; r[1:-1] += rng.normal(0, .0035, (k-2, 2)); lines.append((r, rng.uniform(.0010, .0026)))
    # 거리장: 선의 절반 폭을 뺀 거리(m)
    P4 = []
    TH = []
    for q, th in lines:
        for a, b in zip(q[:-1], q[1:]): k = max(1, int(np.hypot(*(b-a))/.0035)); t = np.arange(k)[:, None]/k; P4.append(a+(b-a)*t); TH.append(np.full(k, th))
    P4, TH = np.concatenate(P4), np.concatenate(TH); TH = TH*(.55+.9*np.interp(np.arange(len(TH)), np.arange(0, len(TH)+40, 40), rng.random(len(TH)//40+2)[:len(np.arange(0, len(TH)+40, 40))])); print('선', len(lines), '점', len(P4)); tr = cKDTree(P4); d = np.full((h, w), .05, np.float32); mk = np.zeros((h, w), np.uint8); ix = ((P4-[X0, Z0])*P).astype(int); ok = (ix[:, 0] >= 0) & (ix[:, 0] < w) & (ix[:, 1] >= 0) & (ix[:, 1] < h); mk[ix[ok, 1], ix[ok, 0]] = 1; mk = cv2.dilate(mk, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))); yy, xx = np.nonzero(mk); c = np.stack([(xx+.5)/P+X0, (yy+.5)/P+Z0], 1); dd, i = tr.query(c, workers=-1); d[yy, xx] = np.minimum(dd-TH[i], .05); im = np.clip((d+.010)/.045, 0, 1); return (im*255+.5).astype(np.uint8)
def surface(cr):
    w, h = 1024, int(round(1024*35/21)); x = (np.arange(w)+.5)/w*21-10.5; z = (np.arange(h)+.5)/h*35-3.5; X, Z = np.meshgrid(x, z); zz = np.minimum(Z, 28-Z); big = fbm(h, w, 5, 5, .55, 1); fine = fbm(h, w, 26, 5, .62, 2); med = fbm(h, w, 11, 4, .55, 3)
    traffic = np.exp(-((X/2.6)**2+((zz-3.2)/3.4)**2))*.55+np.exp(-(((np.hypot(X, zz-1.575)-6.9)/1.0)**2))*(zz > 2)*.30+np.exp(-((zz-14)/2.)**2-(X/3)**2)*.2; wear = np.clip(.12+traffic*.55+(big-.5)*1.5+(fine-.5)*1.35, 0, 1); cw = cv2.resize(cr, (w, int(round(w*L/W))), interpolation=cv2.INTER_AREA).astype(np.float32)/255; near = np.zeros((h, w), np.float32); n = min(len(cw), h); near[:n] = 1-cw[:n]; half = h-n; near[n:] = near[:h][::-1, ::-1][n:]; near = cv2.GaussianBlur(near, (0, 0), 2.2); wear = np.clip(wear+near*1.5*(.4+med), 0, 1)
    edge = np.minimum(np.minimum(X+10.5, 10.5-X), np.minimum(Z+3.5, 31.5-Z)); hgt = .5+(fbm(h, w, 6, 3, .42, 9)-.5)*1.5
    for a, b, r, k in ((6.0, 7.3, 1.35, .42), (-7.4, 5.0, 1.5, .46), (2.7, 13.2, 1.0, .36), (-3.6, 1.0, .75, .32), (8.4, 14.8, 1.3, .4), (-8.6, 13.0, 1.2, .4), (-2.4, 20.5, 1.4, .4), (5.5, 23.5, 1.2, .4), (0.6, -2.4, .9, .34)): hgt -= k*np.exp(-(((X-a)/1.35)**2+(Z-b)**2)/r**2)
    hgt = np.clip(hgt+(fine-.5)*.10, 0, 1); patch = np.zeros((h, w), np.float32)
    for a, b, u, v, g in ((-5.2, 9.6, 1.25, .80, .05), (7.2, 1.0, .85, 1.25, -.07), (3.6, 18.6, 1.4, .75, .03), (-8.9, 16.5, .9, 1.5, -.04)): c_, s_ = np.cos(g), np.sin(g); x_, z_ = (X-a)*c_-(Z-b)*s_, (X-a)*s_+(Z-b)*c_; e = (fine-.5)*.10; qx, qz = np.abs(x_)+e-u+.10, np.abs(z_)+e*.8-v+.10; sd = np.hypot(np.maximum(qx, 0), np.maximum(qz, 0))+np.minimum(np.maximum(qx, qz), 0)-.10; patch = np.maximum(patch, np.clip(.5-sd/.05, 0, 1))
    o = np.stack([patch, wear, hgt], -1); return (o*255+.5).astype(np.uint8)
def leaves():
    S = 512; o = np.zeros((S, S*4, 4), np.float32); yy, xx = np.mgrid[0:S, 0:S]; u, v = (xx+.5)/S*2-1, 1-(yy+.5)/S*2; r, a = np.hypot(u, v+.15), np.arctan2(u, v+.15); nz = fbm(S, S, 14, 4, .6, 21); nz2 = fbm(S, S, 40, 3, .6, 22)
    sh = [.74*(.55+.45*np.abs(np.cos(a*2.5))**.55)*(1-.35*(np.abs(a) > 2.5))+.03*np.sin(a*31), .80*np.exp(-(np.abs(a)/.80)**2.3)+.33+.035*np.sin(a*24), None, .60*(.70+.30*np.cos(a*1.0))+.085*np.sin(a*9)*(np.abs(a) < 2.5)]; body = [r < q if q is not None else ((np.abs(a) < 1.15) & (r < .92+.03*np.sin(a*26)-.10*np.exp(-(a/.08)**2)) & (r > .02)) for q in sh]; col = [((.62, .22, .035), (.42, .10, .02)), ((.66, .42, .06), (.40, .20, .04)), ((.74, .56, .07), (.55, .36, .05)), ((.30, .16, .055), (.18, .09, .035))]
    for k in range(4):
        m = cv2.GaussianBlur(body[k].astype(np.float32), (0, 0), 1.1); stem = np.clip((.022-np.abs(u-.04*np.sin(v*5)))/.008, 0, 1)*(v < -.05)*(v > -.93); al = np.maximum(m, stem); rays = [0, .72, -.72, 1.45, -1.45] if k == 0 else np.linspace(-1.1, 1.1, 13) if k == 2 else [0]; ve = np.zeros((S, S), np.float32)
        for q in rays: ve = np.maximum(ve, np.exp(-np.abs(np.sin(a-q)*r)/(.012 if k != 2 else .006))*(np.cos(a-q) > 0))
        if k in (1, 3): ve = np.maximum(ve, np.exp(-np.abs(((np.abs(u)*.85-(v+.15))*7) % 1-.5)/.035*.5)*.0+.7*np.exp(-np.abs((((v+.15)-np.abs(u)*.8)*6.5) % 1-.5)/.05)*(np.abs(u) > .02))
        t = np.clip(nz*1.5-.25+(r-.4)*.5, 0, 1)[..., None]; c = np.array(col[k][0])*(1-t)+np.array(col[k][1])*t; c = c*(.75+.5*nz2[..., None])*(1+.45*ve[..., None]); c = np.where((nz > .67)[..., None], c*.45, c); c = np.where(stem[..., None] > .5, np.array([.25, .14, .05]), c); o[:, k*S:(k+1)*S, :3] = c; o[:, k*S:(k+1)*S, 3] = al
    o[..., :3] = np.clip(o[..., :3], 0, 1)**(1/2.2); o = cv2.resize(o, (1024, 256), interpolation=cv2.INTER_AREA); return (np.clip(o, 0, 1)*255+.5).astype(np.uint8)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); c = cracks(); cv2.imwrite(f'{OUT}/park_crack.webp', c, [cv2.IMWRITE_WEBP_QUALITY, 78]); s = surface(c); cv2.imwrite(f'{OUT}/park_court.webp', s[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 86]); l = leaves(); cv2.imwrite(f'{OUT}/leaf.webp', l[..., [2, 1, 0, 3]], [cv2.IMWRITE_WEBP_QUALITY, 90]); print(c.shape, s.shape, [os.path.getsize(f'{OUT}/{k}.webp')//1024 for k in ('park_crack', 'park_court', 'leaf')], 'KB')
    SP = '/tmp/claude-0/s/574339563654/scratchpad/shots/'; a = cv2.resize(c, (760, 706), interpolation=cv2.INTER_AREA); b = cv2.resize(s[..., ::-1], (424, 706), interpolation=cv2.INTER_AREA); z = c[1100:1500, 2500:3100]; z = cv2.resize(z, (706, 471)); z = np.pad(z, ((0, 706-471), (0, 0))); lf = l[..., [2, 1, 0]]*(l[..., 3:]/255.)+90*(1-l[..., 3:]/255.); im = np.concatenate([np.stack([a]*3, -1), b, np.stack([z]*3, -1)], 1).astype(np.uint8); lf = cv2.resize(lf.astype(np.uint8), (im.shape[1], int(256*im.shape[1]/1024)))[:, :]; cv2.imwrite(SP+'court.png', np.concatenate([im, lf], 0))
