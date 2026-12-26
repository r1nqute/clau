"""사진 -> 머리 UV 피부 텍스처(알베도). face_tex.py <선수> <사진> <기본 피부> <출력 폴더> [피부색 r,g,b]"""
import sys, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
import face as FC, human as H, players as P
L = lambda x: np.where(x <= .04045, x/12.92, ((np.maximum(x, 0)+.055)/1.055)**2.4)
G = lambda x: np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055)
def nblur(x, w, s):
    k = lambda a: cv2.GaussianBlur(a, (0, 0), s); W = k(w); r = k(x*w[..., None] if x.ndim == 3 else x*w); return r/np.maximum(W, 1e-4)[..., None] if x.ndim == 3 else r/np.maximum(W, 1e-4)
def head_uv(hd, R=2048):
    """머리 UV 조각의 텍셀 -> (표면 위치, 법선, 원본 UV)"""
    x0, y0, x1, y1 = FC.CROP; vt = hd.b['vt']; F = FC.quads(hd.fb); FT = FC.quads(hd.ftb); uv = vt[FT]; row = 1-uv[..., 1]; keep = (uv[..., 0].min(1) > x0-.002) & (row.min(1) > y0) & (row.max(1) < y1) & (hd.v[F][..., 1].min(1) > hd.eye[1]-.30)
    F, FT = F[keep], FT[keep]; n = len(FT); P3 = np.zeros((n*3, 3)); u = vt[FT].reshape(-1, 2); P3[:, 0] = (u[:, 0]-x0)/(x1-x0)*R; P3[:, 1] = ((1-u[:, 1])-y0)/(y1-y0)*R; T = np.arange(n*3).reshape(-1, 3)
    tid, bc, _ = FC.raster(P3, T, R, R); N = FC.vnorm(hd.v, FC.quads(hd.fb)); pos, m = FC.bary(tid, bc, T, hd.v[F].reshape(-1, 3)); nr, _ = FC.bary(tid, bc, T, N[F].reshape(-1, 3)); return pos, nr/np.maximum(np.linalg.norm(nr, axis=-1, keepdims=True), 1e-9), m, F
def grid_fill(img, m):
    """빈 텍셀을 가장 가까운 값으로"""
    from scipy.ndimage import distance_transform_edt
    i = distance_transform_edt(~m, return_distances=False, return_indices=True); return img[i[0], i[1]]
def flip_rows(hd, R):
    x0, y0, x1, y1 = FC.CROP; v = hd.v[:13380]; F, FT = hd.fb.ravel(), hd.ftb.ravel(); k = (np.abs(hd.b['v'][F][:, 0]) < 1e-3) & (hd.b['vt'][FT][:, 0] > .8); c = np.median(1-hd.b['vt'][FT][k][:, 1]); c = (c-y0)/(y1-y0)*R
    ys = (2*c-np.arange(R)-1).astype(np.float32); my = np.repeat(ys[:, None], R, 1); mx = np.repeat(np.arange(R, dtype=np.float32)[None], R, 0); return lambda a: cv2.remap(a.astype(np.float32), mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
def build(who, photo_path, skin, v, lp, target=None, R=2048):
    from scipy.interpolate import RBFInterpolator
    hd = FC.Head(v, skin); img, tid, bc, F, pos, m, em = hd.render(); lr = FC.landmarks(img); ph = cv2.cvtColor(cv2.imread(photo_path), cv2.COLOR_BGR2RGB); seg = FC.segment(ph)
    A, t, c = FC.umeyama(lr[FC.STABLE, :2], lp[FC.STABLE, :2]); res = lp[:468, :2]-(lr[:468, :2]@A.T+t)      # 남은 어긋남은 2D로 보정
    rb = RBFInterpolator(lr[:468:2, :2], res[::2], kernel='thin_plate_spline', smoothing=1.5)
    P_, N_, M, _ = head_uv(hd, R); q = hd.proj(P_[M]); xy = q[:, :2]@A.T+t; e = rb(np.clip(q[:, :2], 0, hd.RES)); inside = np.exp(-(np.maximum(0, np.abs(q[:, 0]-lr[:, 0].mean())-np.ptp(lr[:, 0])/2)**2+np.maximum(0, np.abs(q[:, 1]-lr[:, 1].mean())-np.ptp(lr[:, 1])/2)**2)/60**2); xy += e*inside[:, None]
    mx = np.zeros((R, R), np.float32); my = np.zeros((R, R), np.float32); mx[M] = xy[:, 0]; my[M] = xy[:, 1]
    # 가려짐 검사
    z = np.zeros((R, R)); zbuf = np.where(tid >= 0, 0, 1e9); d = np.full(tid.shape, 1e9); d[m] = hd.cam[2]-pos[m][:, 2]; qi = np.clip(q[:, :2].astype(int), 0, hd.RES-1); vis = q[:, 2] < d[qi[:, 1], qi[:, 0]]+.004
    view = hd.cam-P_[M]; view /= np.linalg.norm(view, axis=1, keepdims=True); nv = (N_[M]*view).sum(1)
    phl = L(ph/255.); S = lambda a: cv2.remap(a.astype(np.float32), mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    skinP = np.clip(seg[..., 3]*1.2, 0, 1); hair = seg[..., 1]; lum = ph.mean(2)/255.
    w = np.zeros((R, R), np.float32); w[M] = np.clip((nv-.30)/.30, 0, 1)*vis; faceW = S(cv2.GaussianBlur(skinP, (0, 0), 3)); hairW = S(cv2.GaussianBlur(hair, (0, 0), 3)); w *= np.clip((faceW-.45)/.4, 0, 1)*np.clip(1-hairW*1.6, 0, 1); w = cv2.erode(w, np.ones((9, 9))); w = cv2.GaussianBlur(w, (0, 0), 9)*np.where(M, 1, 0)
    T = np.clip(S(phl), 1e-4, 1)
    # 기본 피부를 같은 UV로
    sk = cv2.cvtColor(cv2.imread(skin), cv2.COLOR_BGR2RGB); h0 = sk.shape[0]; x0, y0, x1, y1 = FC.CROP; gx, gy = np.meshgrid((np.arange(R)+.5)/R*(x1-x0)+x0, (np.arange(R)+.5)/R*(y1-y0)+y0); B = L(cv2.remap(sk, (gx*h0).astype(np.float32), (gy*h0).astype(np.float32), cv2.INTER_CUBIC)/255.)
    bm = np.zeros(ph.shape[:2], np.float32)
    for ids in ((70, 63, 105, 66, 107, 55, 65, 52, 53, 46), (300, 293, 334, 296, 336, 285, 295, 282, 283, 276)): cv2.fillPoly(bm, [cv2.convexHull(np.round(lp[list(ids), :2]).astype(np.int32))], 1.)
    brow = np.clip(S(cv2.GaussianBlur(cv2.dilate(bm, np.ones((9, 9))), (0, 0), 6)), 0, 1)
    # 1) 번들거림 분리: 픽셀 = 확산(피부 고유 색조) + 반사(흰색). 반사 성분을 뺀다
    lumT = T.mean(-1); fm = w > .5; lo, hi_ = np.percentile(lumT[fm], [30, 60]); mid = fm & (lumT > lo) & (lumT < hi_); cd = np.median(T[mid]/lumT[mid][:, None], 0); cd /= cd.mean(); wh = np.ones(3)
    Gm = np.array([[cd@cd, cd@wh], [cd@wh, wh@wh]]); sol = np.stack([T@cd, T@wh], -1)@np.linalg.inv(Gm).T; sp = np.clip(sol[..., 1], 0, None); sp = np.minimum(sp, lumT*.8); sp = cv2.GaussianBlur(sp.astype(np.float32), (0, 0), 1.2); ref = nblur(cv2.medianBlur((np.clip(lumT, 0, 1)*255).astype(np.uint8), 41).astype(np.float32)/255, np.maximum(w, 1e-3), 30); br = np.clip((lumT/np.maximum(ref, 1e-3)-.62)/.3, 0, 1)*(1-brow); sp = sp*br      # 눈썹·수염(주변보다 어두운 곳)은 반사로 보지 않는다
    frac = sp/np.maximum(lumT, 1e-3); T = np.clip(T-sp[..., None]*.92, 1e-4, 1)
    # 하얗게 날아간 자리는 주변의 깨끗한 피부로 메운다 (빼기만 하면 회색 얼룩이 남는다)
    q = np.clip((cv2.GaussianBlur(frac.astype(np.float32), (0, 0), 5)-.10)/.22, 0, 1); q = q*q*(3-2*q)*cv2.GaussianBlur(br.astype(np.float32), (0, 0), 1.5); wd = np.maximum(w*(1-np.clip(frac/.30, 0, 1))**2, 1e-4).astype(np.float32); loc = nblur(T.astype(np.float32), wd, 26); far = nblur(T.astype(np.float32), wd, 60); cw = np.clip(cv2.GaussianBlur(wd, (0, 0), 26)/.06, 0, 1)[..., None]; loc = loc*cw+far*(1-cw)
    fine = np.log(np.maximum(lumT, 1e-3)); fine = fine-cv2.GaussianBlur(fine.astype(np.float32), (0, 0), 6); fill = loc*np.exp(np.clip(fine, -.5, .12)*.6)[..., None]; T = T*(1-q[..., None])+fill*q[..., None]
    lumT = T.mean(-1); base = nblur(lumT.astype(np.float32), np.maximum(w, 1e-3), 42); hi = np.clip(lumT/np.maximum(base, 1e-4)-1.05, 0, 2); T = T/(1+hi*.9)[..., None]
    # 2) 넓은 명암은 기본 피부의 명암으로 바꾼다
    ww = np.maximum(w, 1e-3).astype(np.float32); face = w > .5; tone = np.median(T[face], 0); tone = tone if target is None else np.array(target); Bc = B*(tone/np.median(B[face], 0))
    # 1.5) 좌우 비교: 한쪽에만 있는 그림자·반사를 지운다 (왼쪽, 오른쪽, 기본 피부 셋의 중앙값)
    fl = flip_rows(hd, R); Tf, wf, Bn = fl(T), fl(w), Bc
    for s0, s1, k in ((26, 90, .9), (9, 26, .75), (3.5, 9, .35)):
        a0, a1 = nblur(T.astype(np.float32), ww, s0), nblur(T.astype(np.float32), ww, s1); wfm = np.maximum(wf, 1e-3).astype(np.float32); f0, f1 = nblur(Tf.astype(np.float32), wfm, s0), nblur(Tf.astype(np.float32), wfm, s1); b0, b1 = nblur(Bn.astype(np.float32), np.ones_like(ww), s0), nblur(Bn.astype(np.float32), np.ones_like(ww), s1)
        ra, rf, rb_ = a0/a1, f0/f1, b0/b1; med = np.median(np.stack([ra, np.where(wf[..., None] > .3, rf, ra), rb_]), 0); T = np.clip(T*(med/ra)**k, 1e-4, 1)
    lt = nblur(T.astype(np.float32), ww, 34); lb = nblur(Bc.astype(np.float32), ww, 34); ll, lbl = lt.mean(-1, keepdims=True), lb.mean(-1, keepdims=True)
    flat = .35*lbl/lbl[face].mean()+.65; wantL = tone.mean()*flat; ct = tone/tone.mean(); lg = lambda x: np.log(np.maximum(x, 1e-4)); cp = T/np.maximum(T.mean(-1, keepdims=True), 1e-4); lc = lt/ll; bc_ = lb/lbl
    lt2 = nblur(T.astype(np.float32), ww, 15).mean(-1, keepdims=True); lb2 = nblur(Bc.astype(np.float32), ww, 15).mean(-1, keepdims=True); fine = (lt2/ll)/np.maximum(lb2/lbl, .2); fine = np.clip(fine, .55, 1.25)**(.55+.45*brow[..., None])      # 중간 크기 얼룩은 절반만 남긴다
    lum = T.mean(-1, keepdims=True)/lt2*fine*np.clip(lb2/lbl, .3, 1.5)*wantL
    chroma2 = np.exp(.15*lg(lc)+.35*lg(bc_)+.5*lg(ct)+.45*(lg(cp)-lg(lc))); D = lum*chroma2/chroma2.mean(-1, keepdims=True)
    D = np.clip(D, .002, .92); out = D*w[..., None]+Bc*(1-w[..., None])
    return dict(albedo=out, w=w, mask=M, tone=tone, base=Bc, pos=P_, nor=N_, hd=hd, photo=T, xy=(mx, my))
if __name__ == '__main__':
    who, ph, skin, out = sys.argv[1:5]; d = np.load(f'{out}/{who}.npz'); r = build(who, ph, skin, d['v'], d['lp']); a = grid_fill(r['albedo'], r['mask']); hh = np.log(np.maximum(r['albedo'].mean(-1), 1e-3)); hh = grid_fill(hh, r['mask']); bp = cv2.GaussianBlur(hh, (0, 0), .8)-cv2.GaussianBlur(hh, (0, 0), 7); bp = np.clip(bp, -.35, .22); np.save(f'{out}/{who}_bump.npy', bp.astype(np.float16)); np.save(f'{out}/{who}_w.npy', r['w'].astype(np.float16)); np.save(f'{out}/{who}_tone.npy', r['tone'])
    cv2.imwrite(f'{out}/{who}_alb.png', (G(a)[..., ::-1]*255).clip(0, 255).astype(np.uint8)); print('피부색', (G(r['tone'])*255).round())
    # 확인용 렌더: 균일한 빛
    hd = r['hd']; x0, y0, x1, y1 = FC.CROP; tex = cv2.cvtColor(cv2.imread(skin), cv2.COLOR_BGR2RGB); big = cv2.resize(tex, (4096, 4096)); X0, Y0, X1, Y1 = [int(q*4096) for q in FC.CROP]; big[Y0:Y1, X0:X1] = cv2.resize((G(a)*255).clip(0, 255).astype(np.uint8), (X1-X0, Y1-Y0), interpolation=cv2.INTER_AREA); hd.tex = big; im = hd.render()[0]; p = cv2.cvtColor(cv2.imread(ph), cv2.COLOR_BGR2RGB)
    cv2.imwrite(f'{out}/{who}_chk.png', np.concatenate([im[150:850, 200:830], cv2.resize(p, (700, 700)), cv2.resize((G(a)*255).clip(0, 255).astype(np.uint8), (700, 700))], 1)[..., ::-1])
