"""공원 배경: 노을 직전 공원 HDRI를 돌리고, 코트 자리와 겹치는 어린 나무를 지운 뒤 게임용으로 저장. parkbg.py"""
import os; os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import cv2, numpy as np
SP = '/tmp/claude-0/s/574339563654/scratchpad'; OUT = '/home/user/clau/hoops/data/maps'; W, H = 8192, 4096
# 서쪽 산 능선(1600폭 좌표): 원래 능선과 가져올 곳의 능선. 가져온 산을 세로로 늘려 원래 능선에 맞춘다
RT = ((578, 358.4), (590, 355), (600, 351), (610, 346.4), (620, 345.5), (632, 345.6), (641, 346.5), (646, 347.4), (652, 346.7), (660, 345.2), (672, 345.4)); RS = ((652, 346.5), (660, 345.2), (672, 345.2), (685, 345.4), (692, 343), (700, 340), (710, 338), (722, 337.8), (735, 339), (744, 340.7))
def ridge(s, X, Y, D, foot=392.):
    x = X/5.12; rt = np.interp(x, *zip(*RT)); rs = np.interp(x+D, *zip(*RS)); y = (Y/5.12)[:, None]; q = np.where(y < rt, y-rt+rs, np.where(y < foot, rs+(y-rt)*(foot-rs)/(foot-rt), y)); return cv2.remap(s, np.tile(np.arange(len(X), dtype=np.float32), (len(Y), 1)), ((q-Y[0]/5.12)*5.12).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
def rag(sh):
    r = np.random.default_rng(3); q = sum(k*(lambda v: v/v.std())(cv2.GaussianBlur(r.standard_normal(sh).astype(np.float32), (0, 0), sigmaX=sx, sigmaY=sy)) for k, sx, sy in ((16, 22, 60), (12, 6, 26), (8, 2.2, 9))); return np.clip(q, -46, 46)
def load():
    a = cv2.imread(f'{SP}/src/ph/hdri/sisulu_8k.hdr', cv2.IMREAD_UNCHANGED)[..., :3].astype(np.float32)
    # 지울 나무(1600폭 미리보기 좌표): 왼쪽, 오른쪽, 위, 아래, 가져올 곳(가로, 세로). 가로 0 = 양옆 하늘을 잇기
    for x0, x1, y0, y1, dx, dy, *lim in ((664, 716, 372, 470, 48, 0), (586, 664, 290, 470, 74, 0, 'hill'), (606, 636, 440, 560, -30, 0), (852, 922, 362, 474, 78, 2), (1084, 1150, 322, 388, 0, 0), (1092, 1146, 376, 480, -56, 4), (1398, 1482, 330, 482, 88, 0), (484, 508, 380, 455, 26, 0), (770, 782, 420, 450, 14, 0)):
        X0, X1, Y0, Y1, D, Dy = [int(round(v*5.12)) for v in (x0, x1, y0, y1, dx, dy)]; l = np.log(a[Y0:Y1, X0-40:X1+40]+.02); w = X1-X0+80; e = 36; g = lambda q: cv2.blur(q.reshape(-1, 1, 3), (1, 81)).reshape(-1, 3); t = np.linspace(0, 1, w)[None, :, None]; t = t*t*(3-2*t)
        if dx: s = np.log(a[Y0+Dy:Y1+Dy, X0-40+D:X1+40+D]+.02); s = ridge(s, np.arange(X0-40, X1+40), np.arange(Y0, Y1), dx) if lim else s; d = l-s; dl, dr = [np.clip(g(np.median(q, 1)), -.5, .5) for q in (d[:, :e], d[:, -e:])]; r = s+dl[:, None]*(1-t)+dr[:, None]*t
        else: dl, dr = [cv2.GaussianBlur(np.median(q, 1).reshape(-1, 1, 3), (1, 0) if 0 else (1, 61), 0, sigmaY=14).reshape(-1, 3) for q in (l[:, :e], l[:, -e:])]; r = dl[:, None]*(1-t)+dr[:, None]*t
        if lim:      # 산 능선: 산은 오른쪽 산을 이어 붙이고, 하늘은 양옆 하늘을 잇는다
            lm = np.exp(s).mean(-1); k = np.clip((lm-.30)/.35, 0, 1)[..., None]; k = k*k*(3-2*k); c = int(44*5.12); f = lambda q: (lambda v: np.concatenate([v[:c], np.repeat(v[c-1:c], len(v)-c, 0)]))(cv2.GaussianBlur(np.median(q, axis=1).astype(np.float32).reshape(-1, 1, 3), (1, 61), 0, sigmaY=16).reshape(-1, 3)); r = (s+np.clip(np.median(dr[300:], 0), -.25, .25))*(1-k)+(f(l[:, :60])[:, None]*(1-t)+f(l[:, -60:])[:, None]*t)*k
        mx = np.clip(np.minimum(np.arange(w), w-1-np.arange(w))/36, 0, 1); my = np.clip(np.minimum(np.arange(Y1-Y0), Y1-Y0-1-np.arange(Y1-Y0))/(36 if dx else 50), 0, 1); m = (mx[None]*my[:, None])[..., None]
        if x0 == 1398: q = rag((Y1-Y0, w)); m = np.minimum(mx[None], np.clip((np.arange(Y1-Y0)[:, None]-52+q)/16, 0, 1))[..., None]*np.clip((Y1-Y0-1-np.arange(Y1-Y0))/36, 0, 1)[:, None, None]      # 위쪽은 나뭇가지처럼 들쭉날쭉하게 섞는다
        m = m*m*(3-2*m); a[Y0:Y1, X0-40:X1+40] = np.exp(l*(1-m)+r*m)-.02
    l = cv2.GaussianBlur(a.mean(-1), (0, 0), 3); y, x = np.unravel_index(l.argmax(), l.shape); el = 90-180*(y+.5)/H; az = np.degrees(np.arctan2(-.55, .8)); roll = int(round((.5+az/360)*W-x)); a = np.roll(a, roll, 1); x = (x+roll) % W; return a, x, y, el
def sun(a, x, y):
    """해 원반을 떼어내고(주변 하늘로 채움) 해의 수직 조도를 구한다"""
    r = 90; yy, xx = np.mgrid[y-r*2:y+r*2, x-r*3:x+r*3]; dl = (np.pi/H)*(2*np.pi/W)*np.cos((.5-(yy+.5)/H)*np.pi); p = a[y-r*2:y+r*2, x-r*3:x+r*3]; d = np.hypot((yy-y), (xx-x)*np.cos(np.radians(15))); ring = np.median(p[(d > 80) & (d < 100)], 0); m = d < 80; E = ((p[m]-ring).clip(0)*dl[m][:, None]).sum(0); lim = ring*1.4; k = np.clip((80-d)/25, 0, 1)[..., None]; p[:] = np.minimum(p, lim)*k+np.minimum(p, np.maximum(lim*6*np.exp(-np.clip(d-60, 0, None)/60.)[..., None]+lim, 0))*(1-k); return E[::-1], ring[::-1]
def air(a):
    """나무와 산을 메운 매끈한 하늘색(고도 -6..90도)을 12비트로 담는다. 위 절반은 높은 여덟 자리, 아래 절반은 낮은 네 자리. 8비트 하늘의 계단과 압축 얼룩을 지울 때 쓴다"""
    r1 = int(96/180*H)//4*4; c = np.clip(cv2.resize(a[:r1], (W//4, r1//4), interpolation=cv2.INTER_AREA)/14, 0, 1)**(1/3); n = 160; P = np.concatenate([c[:, -n:], c, c[:, :n]], 1); l = P.mean(-1); G = lambda q, s: cv2.GaussianBlur(q, (0, 0), s)
    hi = G(cv2.dilate(cv2.medianBlur((l*255).astype(np.uint8), 5).astype(np.float32)/255, np.ones((41, 61))), 12); w = np.clip((G(l, 1)/hi-.79)/.08, 0, 1)*np.clip((.020-G(np.abs(l-G(l, 4)), 3))/.012, 0, 1); w = cv2.erode(w.astype(np.float32), np.ones((5, 5)))*G((P[..., 0] > P[..., 2]*.96).astype(np.float32), 2); w = np.clip((w-.35)*1.6, 0, 1); w *= np.clip(np.minimum.accumulate(cv2.dilate(w, np.ones((25, 25))), 0)*1.5-.3, 0, 1)      # 꼭대기부터 이어진 하늘만
    o = None
    for s in (1.6, 4, 10, 26, 70, 160): k = G(w, s); v = G(P*w[..., None], s)/np.maximum(k, 1e-6)[..., None]; o, m = (v, np.clip((k-.45)/.4, 0, 1)) if o is None else (o*m[..., None]+v*(1-m[..., None]), np.maximum(m, np.clip((k-.05)/.25, 0, 1)))
    v = np.clip(np.round(cv2.resize(o[:, n:-n], (512, 136), interpolation=cv2.INTER_AREA)*4095), 0, 4095).astype(np.uint16); f = f'{OUT}/park_air.webp'; cv2.imwrite(f, np.concatenate([v >> 4, (v & 15) << 4], 0).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 101]); print('하늘색', os.path.getsize(f)//1024, 'KB')
if __name__ == '__main__':
    a, x, y, el = load(); E, ring = sun(a, x, y); v, u = np.mgrid[0:H, 0:W]; th = (.5-(v+.5)/H)*np.pi; dw = np.cos(th)*(np.pi/H)*(2*np.pi/W); up = th > 0; Es = (a*(dw*np.sin(th).clip(0))[..., None]).sum((0, 1))[::-1]; print('해 칸', x, '고도', round(el, 2), '해 조도(수직)', E.round(3), '하늘 조도(수평)', Es.round(3), '해 주변', ring.round(2), '최대', a.max())
    np.save(f'{SP}/work/bake/park_bg.npy', a[..., ::-1].astype(np.float16)); s = cv2.resize(a, (4096, 2048), interpolation=cv2.INTER_AREA); cv2.imwrite(f'{SP}/work/bake/park_env.hdr', s)
    air(a); mx = 14.; enc = lambda q: (np.clip(q/mx, 0, 1)**(1/3)*255+np.random.default_rng(0).random(q.shape)-.5).clip(0, 255).round().astype(np.uint8)
    # 띠: 고도 -26..34도는 8192폭(고품질)과 4096폭, 하늘 전체는 1024폭
    r0, r1 = int((90-34)/180*H), int((90+26)/180*H); b = a[r0:r1]; os.makedirs(OUT, exist_ok=True)
    cv2.imwrite(f'{OUT}/park_band8.webp', enc(b), [cv2.IMWRITE_WEBP_QUALITY, 82]); cv2.imwrite(f'{OUT}/park_band4.webp', enc(cv2.resize(b, (4096, (r1-r0)//2), interpolation=cv2.INTER_AREA)), [cv2.IMWRITE_WEBP_QUALITY, 84]); cv2.imwrite(f'{OUT}/park_sky.webp', enc(cv2.resize(a[:H//2+600], (2048, 662), interpolation=cv2.INTER_AREA)), [cv2.IMWRITE_WEBP_QUALITY, 92]); print('띠', b.shape, [os.path.getsize(f'{OUT}/park_{k}.webp')//1024 for k in ('band8', 'band4', 'sky')], 'KB', r0, r1)
    q = cv2.resize(a[r0-200:r1+100], (2000, int((r1-r0+300)*2000/W)), interpolation=cv2.INTER_AREA); q = q*1.6; q = (np.clip(q/(1+q*.6), 0, 1)**(1/2.2)*255).astype(np.uint8); cv2.imwrite(f'{SP}/shots/bg.jpg', q, [1, 86]); z = a[1700:2500]; z = z*1.6; z = (np.clip(z/(1+z*.6), 0, 1)**(1/2.2)*255).astype(np.uint8); c = lambda x0: cv2.resize(z[:, int((x0*5.12)-885):int((x0*5.12)-885)+1000], (900, 720)); cv2.imwrite(f'{SP}/shots/bgz.jpg', np.concatenate([c(530), c(1020)], 1), [1, 88])
