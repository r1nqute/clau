"""유니폼 무늬 텍스처: 팀마다 다른 배색 조각, 번호, 이름, 박음질. uniform.py <선수> <출력 폴더>
출력 <선수>_u.webp: R=보조색 비율, G=강조색 비율, B=높이(박음질·덧댄 번호)"""
import sys, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
import garment as G, bake_cloth as BC, cloth_sim as C
from PIL import Image, ImageDraw, ImageFont
SP = '/tmp/claude-0/s/574339563654/scratchpad'; R = 4096; PPM = R/BC.AW; J, S = G.J, G.S
TEAM = {'shooter': dict(team='HANBIT', name='HAN', no='11', font='anton', num='anton', fill='R', style='classic'),
        'dribbler': dict(team='METRO', name='COLE', no='3', font='saira', num='saira', fill='G', style='halftone'),
        'dunker': dict(team='EMBER', name='WELLS', no='8', font='graduate', num='graduate', fill='R', style='retro'),
        'blocker': dict(team='GRANITE', name='KOVAC', no='55', font='squada', num='squada', fill='R', style='facet')}
aa = lambda d: np.clip(.5+d*PPM, 0, 1)            # d(m)>0 이면 안쪽
WIN = [0, 0, R, R]                                 # 지금 그리는 판의 창(px): x0, y0, 폭, 높이
def window(key, poly, m=.02):
    q = (BC.atlas(key, np.asarray(poly, float))*[1, -1]+[0, 1])*R; lo = np.floor(np.maximum(q.min(0)-m*PPM, 0)).astype(int); hi = np.ceil(np.minimum(q.max(0)+m*PPM, R)).astype(int); WIN[:] = [lo[0], lo[1], hi[0]-lo[0], hi[1]-lo[1]]
def fields(key):
    cx, y0, s = BC.SL[key]; c = (np.arange(WIN[2])+WIN[0]+.5)/R*BC.AW; d = (np.arange(WIN[3])+WIN[1]+.5)/R*BC.AW; return ((c-cx)*s)[None].astype(np.float32), (BC.AW-d-y0)[:, None].astype(np.float32)
def topx(key, V): a = BC.atlas(key, np.asarray(V, float)); return np.stack([a[:, 0]*R-WIN[0], (1-a[:, 1])*R-WIN[1]], 1)
def dist(key, curve):
    m = np.full((WIN[3], WIN[2]), 255, np.uint8); cv2.polylines(m, [np.round(topx(key, curve)*16).astype(np.int32)], False, 0, 1, cv2.LINE_8, 4); return cv2.distanceTransform(m, cv2.DIST_L2, 5)/PPM
def region(key, poly, grow=.012):
    m = np.zeros((WIN[3], WIN[2]), np.uint8); cv2.fillPoly(m, [np.round(topx(key, poly)).astype(np.int32)], 255); k = int(grow*PPM)*2+1; return cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))) > 0
def text_sdf(font, s, h, track=0.):
    """글자 높이 h(m)인 부호 거리장 -> (배열, 가로 중심 px, 세로 중심 px)"""
    f0 = ImageFont.truetype(f'{SP}/work/fonts/{font}.ttf', 400); b = f0.getbbox('H'); k = h*PPM/(b[3]-b[1])*400; f = ImageFont.truetype(f'{SP}/work/fonts/{font}.ttf', int(round(k))); bb = f.getbbox('H'); hh = bb[3]-bb[1]; pad = int(.02*PPM); w = [f.getlength(c)+track*PPM for c in s]; W = int(sum(w)-track*PPM)+2*pad; im = Image.new('L', (W, hh+2*pad)); d = ImageDraw.Draw(im); x = pad
    for c, a in zip(s, w): d.text((x, pad-bb[1]), c, 255, font=f); x += a
    a = np.array(im) > 127; sd = cv2.distanceTransform(a.astype(np.uint8), cv2.DIST_L2, 5)-cv2.distanceTransform((~a).astype(np.uint8), cv2.DIST_L2, 5); return (sd/PPM).astype(np.float32), W/2, (hh+2*pad)/2
def put(key, sd, cx, cy, arc=0.):
    """판 좌표 (cx, cy)에 거리장을 놓는다. arc>0이면 위로 볼록한 호(반지름 m)"""
    s, w, h = sd; X, Y = fields(key); X = np.broadcast_to((X-cx)*BC.SL[key][2], (WIN[3], WIN[2])); Y = np.broadcast_to(Y-cy, (WIN[3], WIN[2]))
    if arc: r = np.hypot(X, Y+arc); u = np.arctan2(X, Y+arc)*arc; v = r-arc
    else: u, v = X, Y
    return cv2.remap(s, (u*PPM+w).astype(np.float32), (h-v*PPM).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=-.05)
def jcurves(side):
    j = J; ny = j['nf'] if side == 'F' else j['nb']; cut = (.095, .058) if side == 'F' else (.080, .048); arm = C.bez((j['W'], j['ya']), (j['W']-cut[0], j['ya']+.012), (j['xs']-.030, j['ya']+.12), (j['xs'], j['ys']), 90); d = j['yn']-ny; neck = C.bez((j['xn'], j['yn']), (j['xn']-.012, j['yn']-d*.62), (j['xn']*.62, ny), (0, ny), 60); neck = np.r_[neck, (neck*[-1, 1])[::-1][1:]]; hem = C.bez((-j['W'], 0), (-.12, -.008), (.12, -.008), (j['W'], 0), 40); m = lambda q: q*[-1, 1]
    return dict(arm=arm, neck=neck, hem=hem, poly=np.r_[hem, arm, neck, m(arm)[::-1]], sh=np.array([(j['xs'], j['ys']), (j['xn'], j['yn'])]))
def scurves(side):
    s = S; L = s['L']; inn = L-s['rise']; w, hp, m, c = (s['wf'], s['hf'], s['mf'], s['cf']) if side == 'F' else (s['wb'], s['hb'], s['mb'], s['cb']); top = L if side == 'F' else L+.012; out = np.r_[C.bez((m, 0), (m-.004, L*.35), (hp+.006, L*.55), (hp, L*.70), 30), C.bez((hp, L*.70), (hp-.004, L*.84), (w+.006, L*.95), (w, L), 20)[1:]]; cr = C.bez((0, top), (0, inn+.13), (-.002, inn+.012), (-c, inn), 40)
    return dict(out=out, waist=np.array([(w, L), (0, top)]), crotch=cr, hem=np.array([(-c*.55, 0), (m, 0)]), inseam=np.array([(-c, inn), (-c*.55, 0)]), poly=np.r_[np.array([(-c*.55, 0)]), out, np.array([(0, top)]), cr])
def build(who):
    t = TEAM[who]; st = t['style']; A = np.zeros((R, R), np.float32); B = np.zeros((R, R), np.float32); Hh = np.full((R, R), .5, np.float32); own = np.zeros((R, R), bool); rng = np.random.default_rng(5)
    band = lambda d, a, b: aa(d-a)*aa(b-d)
    def stitch(H, d, at, X, Y, k=.10): dash = .55+.45*np.sin((X*.9+Y*1.1)*2*np.pi/.0036); return H+aa(.0011-np.abs(d-at))*k*dash-aa(.0032-np.abs(d-at))*.05
    fr = lambda x: x-np.floor(x)
    for key in ('jF', 'jB', 'sLF', 'sLB', 'sRF', 'sRB'):
        jer = key[0] == 'j'; side = key[-1]; c = jcurves(side) if jer else scurves(side); window(key, c['poly']); sh = (WIN[3], WIN[2]); W_ = (slice(WIN[1], WIN[1]+WIN[3]), slice(WIN[0], WIN[0]+WIN[2])); X, Y = fields(key); X = np.broadcast_to(X, sh); Y = np.broadcast_to(Y, sh); reg = region(key, c['poly']) & ~own[W_]; own[W_] |= reg; a = np.zeros(sh, np.float32); b = a.copy(); h = np.full(sh, .5, np.float32); ax = np.abs(X); m = lambda q: q*[-1, 1]
        if jer:
            dn = dist(key, c['neck']); da = np.minimum(dist(key, c['arm']), dist(key, m(c['arm']))); dh = dist(key, c['hem']); ds = J['W']-ax; ysn = Y/J['ya']
            if st == 'classic':
                f = .070-.050*np.clip(np.sin(np.clip(ysn, 0, 1)*np.pi), 0, 1)**1.3; v = aa(f-ds); a = np.maximum(a, v); p = aa(.0022-np.abs(ds-f-.0052)); b = np.maximum(b, p)
                for d, w in ((dn, .015), (da, .014)): k = aa(w+.0075-d); a, b = a*(1-k), b*(1-k); a = np.maximum(a, aa(w-d)); b = np.maximum(b, band(d, w+.003, w+.0065))
            elif st == 'halftone':
                g = .0135; gx, gy = X/g, Y/g+.5*(np.floor(X/g) % 2); qx, qy = fr(gx)-.5, fr(gy)-.5; cy = np.floor(gy)*g; edge = np.clip(1.10-cy/.30-ax*.25+.35*np.clip((ax-.17)/.14, 0, 1), 0, 1); rr = .74*edge**.85; v = np.clip(.5+(rr-np.hypot(qx, qy))*g*PPM, 0, 1)*(rr > .06); a = np.maximum(a, v*.92)
                for d, w in ((dn, .011), (da, .011)): k = aa(w+.004-d); a, b = a*(1-k), b*(1-k); a = np.maximum(a, aa(w-d))
                f = .016+.010*np.cos(ysn*3); a = np.maximum(a, aa(f-ds)); b = np.maximum(b, aa(.0016-np.abs(ds-f-.004)))
            elif st == 'retro':
                ps = np.abs(fr(X/.046+.5)-.5)*.046; a = np.maximum(a, aa(.0009-ps)*.85)
                for d in (dn, da): k = aa(.0205-d); a, b = a*(1-k), b*(1-k); a = np.maximum(a, np.maximum(aa(.006-d), band(d, .0125, .0185))); b = np.maximum(b, band(d, .006, .0125))
                k = aa(.034-ds); a, b = a*(1-k), b*(1-k); a = np.maximum(a, np.maximum(aa(.010-ds), band(ds, .021, .031))); b = np.maximum(b, band(ds, .010, .021))
            else:
                q = facet(X, Y, rng, key); w = np.clip((ax-.10)/.20, 0, 1)*.9+np.clip(.30-Y, 0, .3)*1.1; a = np.maximum(a, np.clip(w*q, 0, .62)); f = .022+.03*np.clip(1-ysn, 0, 1); a = np.maximum(a, aa(f-ds)); b = np.maximum(b, aa(.0024-np.abs(ds-f-.005)))
                for d in (dn, da): k = aa(.0175-d); a, b = a*(1-k), b*(1-k); b = np.maximum(b, aa(.0105-d)); a = np.maximum(a, band(d, .0125, .0155))
            for d in (dn, da): h += aa(.0105-d)*.05; h = stitch(h, d, .0118, X, Y); h -= aa(.0012-np.abs(d-.0100))*.10; h += np.where(d < .0095, .035*np.sin(d*2*np.pi/.0019), 0)
            h = stitch(h, dh, .0185, X, Y); h = stitch(h, dh, .0225, X, Y); h += aa(.018-dh)*.03
            dsh = np.minimum(dist(key, c['sh']), dist(key, m(c['sh']))); h -= aa(.0014-dsh)*.25; h = stitch(h, dsh, .0045, X, Y, .07); h -= aa(.0014-ds)*.28; h = stitch(h, ds, .0042, X, Y, .07)
        else:
            do = dist(key, c['out']); dw = dist(key, c['waist']); dh = dist(key, c['hem']); di = dist(key, c['inseam']); dc = dist(key, c['crotch']); yn = Y/S['L']
            if st == 'classic':
                f = .026+.075*np.clip(1-yn/.62, 0, 1)**1.4+.018*np.clip((yn-.62)/.38, 0, 1); a = np.maximum(a, aa(f-do)); b = np.maximum(b, aa(.0022-np.abs(do-f-.0052)))
            elif st == 'halftone':
                g = .0135; gx, gy = X/g, Y/g+.5*(np.floor(X/g) % 2); qx, qy = fr(gx)-.5, fr(gy)-.5; cy = np.floor(gy)*g; edge = np.clip(1.10-cy/.26-np.clip(do-.05, 0, .3)*1.6, 0, 1); rr = .74*edge**.85; a = np.maximum(a, np.clip(.5+(rr-np.hypot(qx, qy))*g*PPM, 0, 1)*(rr > .06)*.92); f = .016+.006*np.cos(yn*5); a = np.maximum(a, aa(f-do)); b = np.maximum(b, aa(.0016-np.abs(do-f-.004)))
            elif st == 'retro':
                ps = np.abs(fr(X/.046+.5)-.5)*.046; a = np.maximum(a, aa(.0009-ps)*.85); k = aa(.040-do); a, b = a*(1-k), b*(1-k); a = np.maximum(a, np.maximum(aa(.011-do), band(do, .024, .036))); b = np.maximum(b, band(do, .011, .024)); k = aa(.026-dh); a, b = a*(1-k), b*(1-k); a = np.maximum(a, np.maximum(aa(.008-dh), band(dh, .017, .024))); b = np.maximum(b, band(dh, .008, .017))
            else:
                q = facet(X, Y, rng, key); w = np.clip((.17-do)/.17, 0, 1)*.9+np.clip(.20-Y, 0, .3)*1.2; a = np.maximum(a, np.clip(w*q, 0, .62)); f = .020+.035*np.clip(1-yn*1.4, 0, 1); a = np.maximum(a, aa(f-do)); b = np.maximum(b, aa(.0024-np.abs(do-f-.005)))
            k = aa(.040-dw); a, b = a*(1-k), b*(1-k); a = np.maximum(a, k*{'classic': 1, 'halftone': 0, 'retro': 1, 'facet': 0}[st]); b = np.maximum(b, k*{'classic': 0, 'halftone': 0, 'retro': 0, 'facet': 0}[st]); b = np.maximum(b, band(dw, .017, .023)*(1 if st != 'retro' else 0)); a = a*(1-b) if st == 'classic' else a; h += np.where(dw < .040, .10*np.sin(dw*2*np.pi/.0078), 0); h -= aa(.0016-np.abs(dw-.040))*.25; h = stitch(h, dh, .0215, X, Y); h = stitch(h, dh, .0255, X, Y); h += aa(.021-dh)*.03; h -= aa(.0014-do)*.28; h = stitch(h, do, .0042, X, Y, .07); h -= aa(.0014-np.minimum(di, dc))*.22; h = stitch(h, dc, .0042, X, Y, .06)
            if side == 'F':      # 허리 끈
                xx = X-.010-.006*np.sin(Y*60); cord = aa(.0026-np.abs(xx))*aa(Y-(S['L']-.112))*aa(S['L']-.036-Y); b = np.where(st in ('classic', 'facet'), np.maximum(b*(1-cord), 0), np.maximum(b, cord)); a = a*(1-cord)+cord*(st in ('retro', 'facet')); h += cord*.30*(1-np.clip(np.abs(xx)/.0026, 0, 1)**2)+cord*.05*np.sin(Y*2*np.pi/.0026)
        # 글자
        def lay(sd, w, raised=True, inv=False):
            nonlocal a, b, h
            fl, ol = aa(sd), aa(sd+w); a, b = a*(1-ol), b*(1-ol); fR = (t['fill'] == 'R') != inv
            if fR: a = np.maximum(a, fl); b = np.maximum(b, ol*(1-fl))
            else: b = np.maximum(b, fl); a = np.maximum(a, ol*(1-fl))
            if raised:
                h = h*(1-ol)+ol*.62; h += fl*.10; e = np.abs(sd-.0022); h += aa(.0010-e)*.11*(.5+.5*np.sin((X-Y)*2*np.pi/.0036)); h -= aa(.0008-np.abs(sd))*.08
        if key == 'jF':
            lay(put(key, text_sdf(t['font'], t['team'], .062, .006), 0, .573, .62), .0042); lay(put(key, text_sdf(t['num'], t['no'], .150, .008), 0, .400), .0058); lay(put(key, text_sdf('barlow', 'HC', .015, .001), .128, .668), .0012, False)
        elif key == 'jB':
            lay(put(key, text_sdf(t['font'], t['name'], .060, .007), 0, .668, 1.3), .0036); lay(put(key, text_sdf(t['num'], t['no'], .225, .010), 0, .455), .0075); lay(put(key, text_sdf('barlow', 'HC', .014, .001), 0, .768), .0010, False)
        elif key == 'sLF': lay(put(key, text_sdf(t['num'], t['no'], .066, .004), .155, .105), .0032)
        elif key == 'sRF': lay(put(key, text_sdf(t['font'], t['team'], .024, .003), .150, .085), .0020)
        A[W_][reg], B[W_][reg], Hh[W_][reg] = a[reg], b[reg], h[reg]
    s = A+B; k = np.maximum(s, 1); A, B = A/k, B/k; out = np.stack([A, B, np.clip(Hh, 0, 1)], -1); return cv2.resize(out, (R//2, R//2), interpolation=cv2.INTER_AREA)
def facet(X, Y, rng, key):
    """각진 돌 무늬: 보로노이 조각마다 다른 밝기"""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(11); P = np.stack([r.uniform(-.4, .4, 260), r.uniform(-.05, .9, 260)], 1); v = r.uniform(.05, 1, 260)**1.5; H_, W0 = X.shape; n = (W0//4, H_//4); q = np.stack([cv2.resize(np.ascontiguousarray(X), n).ravel(), cv2.resize(np.ascontiguousarray(Y), n).ravel()], 1); q[:, 0] = np.abs(q[:, 0])+q[:, 1]*.35; d, i = cKDTree(P*[1, 1]).query(q, 2); g = np.clip((d[:, 1]-d[:, 0])/.004, 0, 1); return cv2.resize((v[i[:, 0]]*(.55+.45*g)).reshape(n[1], n[0]).astype(np.float32), (W0, H_), interpolation=cv2.INTER_LINEAR)
if __name__ == '__main__':
    from PIL import Image as I
    who, out = sys.argv[1:3]; im = build(who); os.makedirs(out, exist_ok=True); p = f'{out}/{who}_u.webp'; I.fromarray((im*255+.5).astype(np.uint8)).save(p, lossless=True, method=6); print(who, os.path.getsize(p)//1024, 'KB')
