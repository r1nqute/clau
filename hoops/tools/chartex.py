"""선수 피부·머리·신발·눈썹 등 텍스처. chartex.py skin <선수> <출력> | common <출력>"""
import sys, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
import face as FC, bake_cloth as BC
SP = '/tmp/claude-0/s/574339563654/scratchpad'; X = SP+'/src/mh/x'; A_ = X+'/makehuman_system_assets_cc0'
SKIN = {'shooter': f'{A_}/skins/young_asian_male/young_lightskinned_male_diffuse3.png', 'dribbler': f'{A_}/skins/old_african_male/old_darkskinned_male_diffuse.png', 'dunker': f'{A_}/skins/young_african_male/young_darkskinned_male_diffuse.png', 'blocker': f'{X}/skins02_cc0/skins/jartur69_middleage_slavic_male_with_genitals_and_beard/Jartur_mid_old_Slavic_Male_with_Genitals_and_Beard_lsdif_lighter.png'}
L = lambda x: np.where(x <= .04045, x/12.92, ((np.maximum(x, 0)+.055)/1.055)**2.4)
Gm = lambda x: np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055)
rgb = lambda p: cv2.cvtColor(cv2.imread(p), cv2.COLOR_BGR2RGB)
def save(p, a, q=88, **k): Image.fromarray((np.clip(a, 0, 1)*255+.5).astype(np.uint8)).save(p, quality=q, method=6, **k); print(os.path.basename(p), a.shape[:2], os.path.getsize(p)//1024, 'KB')
def packed(who):
    import zlib, struct, json; b = open(f'{os.path.dirname(__file__)}/../data/char/{who}.png', 'rb').read(); o = 8; d = b''
    while o < len(b):
        n = struct.unpack('>I', b[o:o+4])[0]; t = b[o+4:o+8]
        if t == b'IDAT': d += b[o+8:o+8+n]
        o += 12+n
    r = zlib.decompress(d); W = 4097; r = b''.join(r[i+1:i+W] for i in range(0, len(r), W)); n = struct.unpack('<I', r[:4])[0]; h = json.loads(r[4:4+n]); base = r[4+n:]; T = {'f4': '<f4', 'f2': '<f2', 'u2': '<u2', 'i2': '<i2', 'u1': 'u1', 'i1': 'i1', 'u4': '<u4', 'i4': '<i4'}; out = {}
    for k, e in h['a'].items():
        w = np.dtype(T[e['t']]).itemsize; q = np.frombuffer(base, np.uint8, e['n']*w, e['o']); q = q.reshape(w, -1).T.tobytes() if e['p'] else q.tobytes(); a = np.frombuffer(q, T[e['t']]).reshape(e['s'])
        if 'lo' in e: m = 65535 if e['t'] == 'u2' else 255; a = a/m*(np.array(e['hi'])-e['lo'])+e['lo']
        out[k] = a
    return out, h['m']
def used(uv, tri, R, grow=10):
    m = np.zeros((R, R), np.uint8)
    for t in np.round(uv[tri]*R*16).astype(np.int32): cv2.fillConvexPoly(m, t, 255, cv2.LINE_8, 4)
    return cv2.dilate(m, np.ones((grow*2+1,)*2)) > 0
def texel(p, uv, tri):          # 텍셀 하나의 실제 길이(m, uv 1당)
    a = np.linalg.norm(np.cross(p[tri[:, 1]]-p[tri[:, 0]], p[tri[:, 2]]-p[tri[:, 0]]), axis=1); q = uv[tri]; d1, d2 = q[:, 1]-q[:, 0], q[:, 2]-q[:, 0]; b = np.abs(d1[:, 0]*d2[:, 1]-d1[:, 1]*d2[:, 0]); g = b > 1e-9; return np.sqrt(np.median(a[g]/b[g]))
def legs(pk, body, H0):
    """종아리 색을 팔에 맞춘다: 바탕 그림은 다리가 붉고 어두워 한 사람처럼 보이지 않는다"""
    P, uv, F = pk['body.p'], pk['body.uv'], pk['body.i'].reshape(-1, 3); c = P[F].mean(1); lo = P[:, 1].min(); hi = P[:, 1].max()-lo; y = (c[:, 1]-lo)/hi; lg = (y < .40) & (np.abs(c[:, 0]) < .40); ar = (y > .55) & (np.abs(c[:, 0]) > .30*hi/1.6) & (np.abs(c[:, 0]) < .55*hi/1.6)
    ml, ma = used(uv, F[lg], H0), used(uv, F[ar], H0); a, b = np.median(body[ma], 0), np.median(body[ml], 0); k = np.clip(a/b*np.array([.93, .90, .88]), .8, 2.2); m = cv2.GaussianBlur(cv2.dilate(ml.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32), (0, 0), 3)[..., None]; print('  팔', a.round(3), '다리', b.round(3), '배율', k.round(2), '삼각형', lg.sum(), ar.sum()); return np.clip(body*(1+(k-1)*m), 0, .95)
def skin(who, out):
    os.makedirs(out, exist_ok=True); pk, meta = packed(who); F = f'{SP}/work/face/{who}'; alb = even(rgb(F+'_alb.png')/255., who); alb = brows(alb) if who == 'shooter' else alb; save(f'{out}/{who}_h.webp', alb, 86)
    # 몸 피부: 얼굴과 같은 비율로 색을 맞춘다
    tone = np.load(F+'_tone.npy'); w = np.load(F+'_w.npy'); sk = rgb(SKIN[who]); H0 = sk.shape[0]; x0, y0, x1, y1 = FC.CROP; R = w.shape[0]; gx, gy = np.meshgrid((np.arange(R)+.5)/R*(x1-x0)+x0, (np.arange(R)+.5)/R*(y1-y0)+y0); B = L(cv2.remap(sk, (gx*H0).astype(np.float32), (gy*H0).astype(np.float32), cv2.INTER_CUBIC)/255.); k = tone/np.median(B[w > .5], 0); body = np.clip(L(sk/255.)*k, 0, .95)
    body = legs(pk, body, H0)
    u = used(pk['body.uv'], pk['body.i'].reshape(-1, 3), H0); med = np.median(body[u], 0); f = np.where(u[..., None], body, med).astype(np.float32); s = cv2.GaussianBlur(u.astype(np.float32), (0, 0), 14)[..., None]; bl = cv2.GaussianBlur(np.where(u[..., None], body, 0).astype(np.float32), (0, 0), 14)/np.maximum(s, 1e-3); f = np.where(u[..., None], body, np.where(s > .02, bl, med)); save(f'{out}/{who}_b.webp', Gm(f), 84); print(who, '몸 텍셀/uv', round(texel(pk['body.p'], pk['body.uv'], pk['body.i'].reshape(-1, 3)), 3), '사용', round(u.mean(), 3))
    # 머리 잔주름·모공 노멀: 밝기의 세밀한 변화를 깊이로 본다
    bp = np.load(F+'_bump.npy').astype(np.float32); s = texel(pk['head.p'], pk['head.uv'], pk['head.i'].reshape(-1, 3))/bp.shape[0]; hm = bp*.00055; gx = (np.roll(hm, -1, 1)-np.roll(hm, 1, 1))/(2*s); gy = (np.roll(hm, -1, 0)-np.roll(hm, 1, 0))/(2*s); cav = np.clip(.5+cv2.GaussianBlur(bp, (0, 0), 1.5)*1.1, 0, 1); n = np.stack([.5+gx*.5, .5+gy*.5, cav], -1); save(f'{out}/{who}_hn.webp', cv2.resize(n, (1536, 1536), interpolation=cv2.INTER_AREA), 84); print(who, '머리 텍셀(mm)', round(s*1000, 3), '기울기', np.abs(gx).mean().round(4), np.percentile(np.abs(gx), 99).round(3))
# 얼굴 위 자리(2048 기준, 얼굴을 세워 놓은 좌표 X=오른쪽 Y=아래 -> 그림의 x=Y/.8333+700, y=1480-X/.8333)
FX = lambda X, Y: (Y/.8333+700, 1480-X/.8333)
def blob(H, X, Y, rx, ry):
    cx, cy = FX(X, Y); g = np.arange(H, dtype=np.float32); return np.exp(-((g[None]-cx)/(ry/.8333))**2-((g[:, None]-cy)/(rx/.8333))**2)
def even(alb, who):
    """원본 사진에 남은 빛(콧날의 회색 띠, 얼룩진 밝기)을 지우고 혈색을 넣는다"""
    H = alb.shape[0]; lin = L(alb).astype(np.float32); lm = lin@np.array([.2126, .7152, .0722], np.float32); lg = np.log(np.maximum(lin, 1e-4)); ref = cv2.GaussianBlur(cv2.morphologyEx(cv2.GaussianBlur(lm, (0, 0), 2), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (81, 81))), (0, 0), 18); rat = cv2.GaussianBlur(lm, (0, 0), 1.5)/np.maximum(ref, 1e-4); red = cv2.GaussianBlur(lg[..., 0]-lg[..., 1], (0, 0), 4); med = np.median(red[int(.40*H):int(.58*H), int(.40*H):int(.72*H)])
    m = (np.clip((rat-.62)/.16, 0, 1)*np.clip(1-(red-med-.16)/.10, 0, 1)).astype(np.float32); mouth = np.maximum(blob(H, 388, 700, 78, 105), 0); m *= 1-np.clip(mouth*1.6-.3, 0, 1); eyes = np.maximum(blob(H, 305, 358, 42, 34), blob(H, 470, 356, 42, 34)); m *= 1-np.clip(eyes*1.7-.25, 0, 1)
    nb = lambda x, sg: cv2.GaussianBlur(x*m[..., None], (0, 0), sg)/np.maximum(cv2.GaussianBlur(m, (0, 0), sg), 1e-3)[..., None]
    lo, far = nb(lg, 17), nb(lg, 120); face = np.clip(1.35*blob(H, 390, 500, 285, 420)-.12, 0, 1); d = far-lo; dl = d.mean(-1, keepdims=True); dc = d-dl; cap = lambda x, k: k*np.tanh(x/k); k = np.clip(m, 0, 1)*.9+.1; fix = cap(dl, .45)*.72+cap(dc, .4)*.92; lg = lg+fix*(face*k)[..., None]
    # 혈색: 콧방울·볼·턱은 붉게, 이마는 누렇게, 그 위에 잔 얼룩
    r = np.random.default_rng(7); ns = lambda sg: (lambda q: q/q.std())(cv2.GaussianBlur(r.standard_normal((H, H)).astype(np.float32), (0, 0), sg)); amt = {'shooter': 1., 'dribbler': .8, 'dunker': .45, 'blocker': 1.25}[who]; bl = .95*blob(H, 393, 515, 40, 42)+.75*(blob(H, 268, 470, 62, 66)+blob(H, 520, 470, 62, 66))+.35*blob(H, 388, 850, 60, 40)+.45*(blob(H, 305, 392, 40, 18)+blob(H, 470, 392, 40, 18)); bl = (bl+.10*ns(9)*face+.08*ns(3)*face)*amt*m; lg += bl[..., None]*np.array([.035, -.075, -.050], np.float32); lg += (blob(H, 388, 170, 170, 90)*m*.5*amt)[..., None]*np.array([.0, .008, -.05], np.float32); lg += ((.016*ns(14)+.012*ns(5)+.010*ns(1.6))*face*m)[..., None]
    print(who, '고르게: 밝기', np.abs(dl[..., 0]*face*m).max().round(3), '색', np.abs(dc*(face*m)[..., None]).max().round(3)); return Gm(np.clip(np.exp(lg), 0, 1))
def brows(alb):
    """슈터의 옅은 눈썹에 같은 UV를 쓰는 블로커 눈썹의 털결을 옮겨 심는다"""
    b = L(rgb(f'{SP}/work/face/blocker_alb.png')/255.).mean(-1).astype(np.float32); H = b.shape[0]; ref = cv2.morphologyEx(cv2.GaussianBlur(b, (0, 0), 3), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (91, 91))); ref = cv2.GaussianBlur(ref, (0, 0), 20); r = np.clip(b/ref, .12, 1); dk = (cv2.GaussianBlur(r, (0, 0), 6) < .72).astype(np.uint8); m = np.zeros_like(b); n, lb, st, c = cv2.connectedComponentsWithStats(dk)
    for i in range(1, n):
        x, y = c[i]/H
        if .478 < x < .525 and (.36 < y < .47 or .50 < y < .61) and st[i, 4] > 900: m = np.maximum(m, (lb == i).astype(np.float32)); print('눈썹', c[i].round(), st[i])
    m = cv2.GaussianBlur(cv2.dilate(m, np.ones((21, 21))), (0, 0), 7)
    # 원래 있던 옅은 눈썹은 둘레 피부로 메운다
    a = L(alb).astype(np.float32); g = a.mean(-1); box = np.zeros_like(g)
    for y0, y1 in ((838, 992), (1040, 1196)): box[y0:y1, 1016:1088] = 1
    ref2 = np.percentile(g[box > 0], 80); q = cv2.dilate(((cv2.GaussianBlur(g, (0, 0), 1.2) < ref2*.90) & (box > 0)).astype(np.uint8), np.ones((17, 17))).astype(np.float32); q = cv2.GaussianBlur(q, (0, 0), 2.5).clip(0, 1); ok = ((q < .02) & (g > ref2*.86)).astype(np.float32); f = cv2.GaussianBlur(a*ok[..., None], (0, 0), 20)/np.maximum(cv2.GaussianBlur(ok, (0, 0), 20), 1e-3)[..., None]; n = cv2.GaussianBlur(np.random.default_rng(3).standard_normal(g.shape).astype(np.float32), (0, 0), 1.3); f *= (1+.05*n)[..., None]; a = a*(1-q[..., None])+f*q[..., None]
    # 털 한 올까지 짙게: 옮겨 온 결을 살짝 진하게 하고 갈색 기운을 준다
    hp = b/np.maximum(cv2.GaussianBlur(b, (0, 0), 8), 1e-4); h = np.maximum(np.clip((.66-r)/.42, 0, 1), np.clip((.90-hp)/.40, 0, 1)*np.clip((.95-r)/.12, 0, 1)); k = (m*h*(1-.95*r**.85))[..., None]*np.array([.965, .985, 1.], np.float32); print('눈썹 면적', m.mean(), '메움', q.mean()); return Gm(a*(1-k))
def tile_noise(R, seed, s): r = np.random.default_rng(seed).standard_normal((R, R)); f = np.fft.fft2(r); k = np.hypot(np.fft.fftfreq(R)[:, None], np.fft.fftfreq(R)[None]); return np.real(np.fft.ifft2(f*np.exp(-(k*s*2*np.pi)**2/2)))
def slopes(h, px): return (np.roll(h, -1, 1)-np.roll(h, 1, 1))/(2*px), (np.roll(h, -1, 0)-np.roll(h, 1, 0))/(2*px)
def scatter(R, n, seed, jit=.36):
    """이음매 없는 불규칙 육각 격자 점"""
    r = np.random.default_rng(seed); ny = int(round(n*2/np.sqrt(3)/2))*2; x, y = np.meshgrid(np.arange(n), np.arange(ny)); p = np.stack([(x+.5*(y % 2))/n, y/ny], -1).reshape(-1, 2)*R; return (p+r.uniform(-jit, jit, p.shape)*R/n) % R
def voronoi(R, P):
    from scipy.spatial import cKDTree; Q = np.concatenate([P+[i*R, j*R] for i in (-1, 0, 1) for j in (-1, 0, 1)]); g = np.stack(np.meshgrid(np.arange(R)+.5, np.arange(R)+.5), -1).reshape(-1, 2); d, i = cKDTree(Q).query(g, 2); return d[:, 0].reshape(R, R), d[:, 1].reshape(R, R), (i[:, 0] % len(P)).reshape(R, R)
def common(out):
    os.makedirs(out, exist_ok=True)
    # 피부 미세 요철(한 변 18mm): 다각형 잔금과 모공
    R = 512; d1, d2, i = voronoi(R, scatter(R, 26, 3, .5)); e = np.clip((d2-d1)/7, 0, 1); d1b, d2b, _ = voronoi(R, scatter(R, 58, 4, .5)); e2 = np.clip((d2b-d1b)/4, 0, 1); pore, _, _ = voronoi(R, scatter(R, 15, 5, .5)); po = np.exp(-(pore/5.5)**2); h = (e**.6*.045+e2**.7*.018-po*.075+tile_noise(R, 1, 6)*.0)*1e-3; gx, gy = slopes(h, .018/R); cav = np.clip(.35+.55*e+.15*e2-.7*po, 0, 1); print('피부결 기울기', np.abs(gx).mean()); save(f'{out}/micro.webp', np.stack([.5+gx*.5, .5+gy*.5, cav], -1), 90)
    # 농구공 가죽 돌기(한 변 60mm, 돌기 간격 2.1mm)
    R = 512; d1, d2, i = voronoi(R, scatter(R, 28, 7, .22)); r0 = R/28*.5; b = np.clip(1-(d1/(r0*.93))**2, 0, 1)**.55; rv = np.random.default_rng(2).uniform(.75, 1, 4000)[i]; h = b*rv*.00042+tile_noise(R, 9, 2)*.0002; h = cv2.GaussianBlur(np.pad(h, 8, 'wrap'), (0, 0), 1.0)[8:-8, 8:-8]; gx, gy = slopes(h, .060/R); print('공 기울기', np.abs(gx).mean(), np.abs(gx).max()); save(f'{out}/pebble.webp', np.stack([.5+np.clip(gx, -1, 1)*.5, .5+np.clip(gy, -1, 1)*.5, b*rv], -1), 90)
    # 저지 메시 원단(한 변 24mm): 코가 엇갈린 편물과 작은 구멍. A 대신 B에 구멍 깊이
    R = 512; n = 8; y, x = np.mgrid[0:R, 0:R]/R; ny = 14; row = np.floor(y*ny); u = (x*n+.5*(row % 2)) % 1-.5; v = (y*ny) % 1-.5; hole = np.exp(-((u/.23)**2+(v/.34)**2)**2); loops = np.sin(x*2*np.pi*n*6)*.5*np.cos(y*2*np.pi*ny*3+np.abs(((x*n*6) % 1)-.5)*4); h = (-hole*.00042+loops*.00005*(1-hole)); h = cv2.GaussianBlur(np.pad(h, 8, 'wrap'), (0, 0), 1.2)[8:-8, 8:-8]; gx, gy = slopes(h, .024/R); print('원단 기울기', np.abs(gx).mean()); save(f'{out}/knit.webp', np.stack([.5+np.clip(gx, -1, 1)*.5, .5+np.clip(gy, -1, 1)*.5, 1-.8*hole-.10*(loops < -.2)], -1), 90)
    # 자세별 주름 네 장: 두 장씩 묶어 (기울기x, 기울기y) / 높이
    for p in ('stand', 'crouch', 'reach', 'drive'): save(f'{out}/wr_{p}.webp', rgb(f'{SP}/work/wr/wr_{p}.png')/255., 90)
    # 몸 노멀(공용)
    n = rgb(f'{X}/skins02_cc0/skins/mindfront_skin_male_african_middleage/skin_male_african_middleage_NRM.png')/255.; m = n*2-1; g = -m[..., :2]/np.maximum(m[..., 2:], .3); g[..., 1] *= -1; print('몸 노멀 기울기', np.abs(g).mean((0, 1))); save(f'{out}/body_n.webp', cv2.resize(np.stack([.5+np.clip(g[..., 0], -1, 1)*.5, .5+np.clip(g[..., 1], -1, 1)*.5, np.full(g.shape[:2], .5)], -1), (1536, 1536), interpolation=cv2.INTER_AREA), 84)
    # 속눈썹, 이
    l = cv2.imread(f'{A_}/eyelashes/eyelashes01/eyelashes01.png', -1); print('속눈썹', l.shape); a = l[..., 3]/255. if l.shape[2] == 4 else 1-l.mean(2)/255.; save(f'{out}/lash.webp', np.repeat(cv2.resize(a, (512, 512), interpolation=cv2.INTER_AREA)[..., None], 3, 2), 90)
    import glob; tp = [q for q in glob.glob(f'{A_}/teeth/teeth_base/*.png') if 'thumb' not in q][0]; save(f'{out}/teeth.webp', cv2.resize(rgb(tp), (512, 512), interpolation=cv2.INTER_AREA)/255., 86); shoes(out)
def shoes(out):
    D = f'{X}/shoes02_ccby/clothes/punkduck_tennis_shoes'; im = cv2.imread(D+'/tennisshoes.png', -1); a = im[..., 3] > 8; c = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2RGB)/255.; R = 2048; N = rgb(D+'/tennisshoes_normals.png')/255.; y, x = np.mgrid[0:R, 0:R]/R; k = 700.
    blue = (c[..., 2]-c[..., 0] > .10) & a; sole = (x > .24) & (x < .745) & (y > .14) & (y < .755); lum = c.mean(-1).astype(np.float32); logo = cv2.dilate((blue & ~sole).astype(np.uint8), np.ones((9, 9))); txt = ((lum < .42) & a & sole & (y > .49) & (y < .64) & (np.abs(x-.4925) > .06) & ((x < .40) | (x > .585))).astype(np.uint8); lg = cv2.dilate(logo | cv2.dilate(txt, np.ones((13, 13))), np.ones((3, 3))); base = cv2.inpaint((lum*255).astype(np.uint8), lg, 7, cv2.INPAINT_TELEA)/255.; out_ = cv2.GaussianBlur((blue & sole).astype(np.float32), (0, 0), 1.2); base = np.where(out_ > .2, np.maximum(base, .80), base)
    sm = lambda e0, e1, v: (lambda t: t*t*(3-2*t))(np.clip((v-e0)/(e1-e0), 0, 1)); sec, acc = out_.copy(), np.zeros((R, R), np.float32); e = .0012; X_, Y_ = x*k, y*k; st = np.zeros((R, R), np.float32)
    # 갑피(아래 띠): 뒤꿈치 덧댐, 옆면의 굵은 산등성이 무늬, 끈 구멍 줄
    up = (Y_ > 545) & a; hx = np.abs(X_-350); f1 = 700-Y_                                      # 밑창에서의 높이
    heel = sm(0, 2, 62-hx-np.clip(f1-60, 0, 80)*.55)*sm(0, 2, 112-f1); band = lambda d, w: sm(0, 1.6, w-np.abs(d))
    for sd in (-1, 1):
        t = (X_-350)*sd; s1 = t-104-(f1-8)*.95; s2 = t-104-(f1-8)*.95-34; lim = sm(0, 2, 90-f1)*sm(0, 2, f1-6); w1 = band(s1, 11+f1*.07)*lim; w2 = band(s2, 5.5+f1*.035)*lim; sec = np.where(up, np.maximum(sec, w1), sec); acc = np.where(up, np.maximum(acc, w2), acc); st = np.where(up, np.maximum(st, band(np.abs(s1)-(11+f1*.07)-2.2, .7)*lim), st)
    sec = np.where(up, np.maximum(sec, heel), sec); acc = np.where(up, acc*(1-heel), acc); tab = up*band(X_-350, 12)*sm(0, 2, f1-86)*sm(0, 2, 130-f1); acc = np.maximum(acc, tab); sec = sec*(1-tab)
    # 앞코 덧댐, 혀, 중창 줄
    toe = (X_ > 530) & (Y_ > 170) & (Y_ < 420) & a; rr = np.hypot(X_-632, Y_-296); acc = np.where(toe, 0, acc); mud = toe*sm(0, 2, rr-70-6*np.sin(np.arctan2(Y_-296, X_-632)*3)); sec = np.maximum(sec, mud*.0); st = np.maximum(st, toe*band(rr-68, .8)); ton = (X_ > 600) & (X_ < 690) & (Y_ > 95) & (Y_ < 158) & a; sec = np.where(ton, sm(0, 2, 30-np.abs(Y_-126))*sm(0, 2, 28-np.abs(X_-643)), sec)
    ms = (Y_ < 95) & (X_ > 190) & a; ln = np.where(Y_ < 49, Y_-14, Y_-58); acc = np.where(ms, band(ln-22, 2.6), acc); sock = (X_ < 130) & (Y_ > 165) & (Y_ < 530) & a; sv = Y_-173; sec = np.where(sock, 0, sec); acc = np.where(sock, 0, acc)
    s_ = np.maximum(sec+acc, 1); im2 = np.stack([sec/s_, acc/s_, np.clip(base*(1-.35*st), 0, 1)], -1); im2[~a] = im2[a].mean(0)*[0, 0, 1]; m = N*2-1; g = -m[..., :2]/np.maximum(m[..., 2:], .3); g[..., 1] *= -1; f = lg > 0; g[f] = cv2.GaussianBlur(g.astype(np.float32), (0, 0), 6)[f]*.4; h = cv2.GaussianBlur(np.where(up, sec*.8+acc*.8+heel*.4, 0).astype(np.float32), (0, 0), 1.6)-st*.6; gx, gy = slopes(h, 1.); g[..., 0] += gx*3.2; g[..., 1] += gy*3.2; print('신발 노멀', np.abs(g).mean((0, 1)))
    save(f'{out}/shoe.webp', cv2.resize(im2, (1024, 1024), interpolation=cv2.INTER_AREA), 92); save(f'{out}/shoe_n.webp', cv2.resize(np.stack([.5+np.clip(g[..., 0], -1, 1)*.5, .5+np.clip(g[..., 1], -1, 1)*.5, np.full((R, R), .5)], -1), (1024, 1024), interpolation=cv2.INTER_AREA), 90)
if __name__ == '__main__': skin(sys.argv[2], sys.argv[3]) if sys.argv[1] == 'skin' else common(sys.argv[2])
