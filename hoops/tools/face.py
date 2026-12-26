"""정면 사진 한 장으로 3D 머리의 모양과 피부를 만든다.
사진의 얼굴 특징점 <-> 머리 렌더의 특징점을 맞추고, 사진을 머리 UV에 투영한 뒤 조명을 걷어낸다."""
import sys, os, numpy as np, numba as nb, cv2
sys.path.insert(0, os.path.dirname(__file__))
import human as H, players as P
SP = '/tmp/claude-0/s/574339563654/scratchpad'; MP = SP+'/src/mp'
CROP = (.64, .17, 1.0, .87)            # 머리 UV 조각(왼, 위, 오른, 아래)

@nb.njit(cache=True)
def raster(P3, F, w, h):
    zb = np.full((h, w), 1e9); tid = np.full((h, w), -1, np.int32); bc = np.zeros((h, w, 2), np.float32)
    for k in range(len(F)):
        a, b, c = P3[F[k, 0]], P3[F[k, 1]], P3[F[k, 2]]
        d = (b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d) < 1e-9: continue
        x0 = max(0, int(min(a[0], b[0], c[0])-.5)); x1 = min(w-1, int(max(a[0], b[0], c[0])+.5)); y0 = max(0, int(min(a[1], b[1], c[1])-.5)); y1 = min(h-1, int(max(a[1], b[1], c[1])+.5))
        for y in range(y0, y1+1):
            for x in range(x0, x1+1):
                px, py = x+.5, y+.5; u = ((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/d; v = ((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/d; q = 1-u-v
                if u < -1e-6 or v < -1e-6 or q < -1e-6: continue
                z = u*a[2]+v*b[2]+q*c[2]
                if z < zb[y, x]: zb[y, x] = z; tid[y, x] = k; bc[y, x, 0] = u; bc[y, x, 1] = v
    return tid, bc, zb
def quads(f): return np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
def bary(tid, bc, F, A):
    m = tid >= 0; o = np.zeros(tid.shape+(A.shape[1],), np.float64); t = F[tid[m]]; u, v = bc[m][:, :1], bc[m][:, 1:]; o[m] = u*A[t[:, 0]]+v*A[t[:, 1]]+(1-u-v)*A[t[:, 2]]; return o, m
def vnorm(v, F):
    a = v[F]; n = np.cross(a[:, 1]-a[:, 0], a[:, 2]-a[:, 0]); N = np.zeros_like(v)
    for k in range(3): np.add.at(N, F[:, k], n)
    return N/np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)

_det = None
def landmarks(img):
    """(478,3) 픽셀 좌표, z도 픽셀 단위"""
    global _det
    import mediapipe as mp
    from mediapipe.tasks import python as T
    from mediapipe.tasks.python import vision as V
    if _det is None: _det = V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=T.BaseOptions(model_asset_path=MP+'/face_landmarker.task'), num_faces=1, min_face_detection_confidence=.2, min_face_presence_confidence=.2))
    r = _det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(img)))
    if not r.face_landmarks: return None
    h, w = img.shape[:2]; return np.array([[p.x*w, p.y*h, p.z*w] for p in r.face_landmarks[0]])
def segment(img):
    """0 배경 1 머리카락 2 몸 피부 3 얼굴 피부 4 옷 5 기타 -> (h,w,6) 확률"""
    import mediapipe as mp
    from mediapipe.tasks import python as T
    from mediapipe.tasks.python import vision as V
    s = V.ImageSegmenter.create_from_options(V.ImageSegmenterOptions(base_options=T.BaseOptions(model_asset_path=MP+'/selfie_multiclass_256x256.tflite'), output_confidence_masks=True, output_category_mask=False))
    r = s.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(img))); return np.stack([np.squeeze(m.numpy_view()) for m in r.confidence_masks], -1)

class Head:
    RES = 1024
    def __init__(s, v, skin):
        s.v = v.copy(); b = H.base(); s.b = b; f = b['f']; ft = b['ft']; g = b['g']
        body = H.body_faces(); s.fb = f[body]; s.ftb = ft[body]
        eye = np.isin(g, ['helper-l-eye', 'helper-r-eye']); s.fe = f[eye]; s.tex = cv2.cvtColor(cv2.imread(skin), cv2.COLOR_BGR2RGB)
        top = v[:13380, 1].max(); s.top = top; ey = v[np.unique(s.fe)]; s.ec = np.array([ey[ey[:, 0] > 0].mean(0), ey[ey[:, 0] < 0].mean(0)]); s.eye = s.ec.mean(0)
        s.cam = np.array([0, s.eye[1]-.02, s.eye[2]+1.25]); s.f = 1024*1.25/.33          # 0.33m가 화면을 채운다
        s.near = np.where((v[:, 1] > s.eye[1]-.24))[0]
    def proj(s, v):
        d = v-s.cam; z = -d[:, 2]; R = s.RES; return np.stack([R/2+d[:, 0]/z*s.f, R/2-d[:, 1]/z*s.f, z], 1)
    def render(s):
        F = np.concatenate([quads(s.fb), quads(s.fe)]); FT = np.concatenate([quads(s.ftb), quads(s.b['ft'][np.isin(s.b['g'], ['helper-l-eye', 'helper-r-eye'])])]); y = s.v[F][:, :, 1].min(1) > s.eye[1]-.22; F, FT = F[y], FT[y]; ne = len(F)
        tid, bc, z = raster(s.proj(s.v), F, s.RES, s.RES); pos, m = bary(tid, bc, F, s.v); nr, _ = bary(tid, bc, F, vnorm(s.v, F))
        t = s.b['vt'][FT]; uv = np.zeros(tid.shape+(2,)); k = tid[m]; u, w = bc[m][:, :1], bc[m][:, 1:]; uv[m] = u*t[k, 0]+w*t[k, 1]+(1-u-w)*t[k, 2]
        h, wd = s.tex.shape[:2]; col = cv2.remap(s.tex, (uv[..., 0]*wd).astype(np.float32), ((1-uv[..., 1])*h).astype(np.float32), cv2.INTER_LINEAR).astype(float)
        isE = np.zeros(len(F), bool); eyeset = set(np.unique(s.fe)); isE = np.array([a in eyeset for a in F[:, 0]]); em = m.copy(); em[m] = isE[tid[m]]
        if em.any():
            q = pos[em]; c = s.ec[(q[:, 0] < 0).astype(int)]; r = np.hypot(q[:, 0]-c[:, 0], q[:, 1]-c[:, 1]); col[em] = np.where(r[:, None] < .0025, 10, np.where(r[:, None] < .0062, np.array([70, 45, 30.]), 225.))
        nr /= np.maximum(np.linalg.norm(nr, axis=-1, keepdims=True), 1e-9); L = .55+.5*np.clip(nr@np.array([.1, .35, .93]), 0, 1); img = np.where(m[..., None], col*L[..., None], 190.); img = np.clip(img, 0, 255).astype(np.uint8)
        return img, tid, bc, F, pos, m, em
STABLE = [33, 133, 362, 263, 168, 6, 197, 195, 5, 4, 1, 2, 98, 327, 61, 291, 0, 17, 199, 152, 234, 454, 10, 151, 9, 70, 300, 105, 334]
IRIS = set(range(468, 478))
def umeyama(a, b):
    ma, mb = a.mean(0), b.mean(0); A, B = a-ma, b-mb; U, S, Vt = np.linalg.svd(B.T@A/len(a)); d = np.sign(np.linalg.det(U@Vt)); D = np.diag([1, d]); R = U@D@Vt; c = np.trace(np.diag(S)@D)/A.var(0).sum(); return c*R, mb-c*R@ma, c
def fit(hd, photo, iters=5, kz=.55, log=True):
    from scipy.interpolate import RBFInterpolator
    from scipy.spatial import cKDTree
    lp = landmarks(photo); v0 = hd.v.copy(); eyeV = np.unique(hd.fe)
    for it in range(iters):
        img, tid, bc, F, pos, m, em = hd.render(); lr = landmarks(img)
        if lr is None: raise SystemExit('렌더에서 얼굴을 찾지 못함')
        A, t, c = umeyama(lp[STABLE, :2], lr[STABLE, :2]); tg = lp[:, :2]@A.T+t; zt = lp[:, 2]*c
        ok = np.array([i for i in range(468)]); xy = np.clip(np.round(lr[ok, :2]-.5).astype(int), 0, hd.RES-1); g = m & ~em; yy, xx = np.where(g); tr = cKDTree(np.stack([xx, yy], 1)); d, j = tr.query(xy); use = d < 4; ok = ok[use]; j = j[use]
        P3 = pos[yy[j], xx[j]]; dep = hd.cam[2]-P3[:, 2]; e = tg[ok]-lr[ok, :2]; dz = -((zt[ok]-lr[ok, 2])-np.median(zt[ok]-lr[ok, 2])); D = np.stack([e[:, 0]*dep/hd.f, -e[:, 1]*dep/hd.f, dz*dep/hd.f*kz], 1); D[:, 2] = np.clip(D[:, 2], -.008, .008)
        if log: print('반복', it, '평균 오차 px', np.abs(e).mean().round(2), 'z', np.abs(D[:, 2]).mean().round(4), flush=True)
        # 같은 자리에 겹치는 점 제거
        k = np.unique(np.round(P3*2000).astype(int), axis=0, return_index=True)[1]; P3, D = P3[k], D[k]
        V = hd.v[hd.near]; dn, _ = cKDTree(P3).query(V); far = V[(dn > .055)]; an = far[::7]
        R = RBFInterpolator(np.r_[P3, an], np.r_[D, np.zeros_like(an)], kernel='thin_plate_spline', smoothing=2e-6, degree=1); dv = R(V); fall = np.clip(1-(dn-.018)/.05, 0, 1); fall = fall*fall*(3-2*fall); hd.v[hd.near] += dv*fall[:, None]
        # 눈알은 모양을 유지하고 위치만 옮긴다
        for sd in (0, 1):
            ii = eyeV[(v0[eyeV, 0] > 0) == (sd == 0)]; x0 = v0[ii]; mv = (hd.v[ii]-x0).mean(0); hd.v[ii] = x0+mv; hd.ec[sd] = hd.v[ii].mean(0)
    img, *_ = hd.render(); return lp, landmarks(img), img
if __name__ == '__main__':
    who, ph, skin, out = sys.argv[1:5]; p = P.PLAYERS[who]; v, _ = H.fit_height(p['t'], p['height']); _, y0 = H.height(v); v[:, 1] -= y0
    photo = cv2.cvtColor(cv2.imread(ph), cv2.COLOR_BGR2RGB); hd = Head(v, skin); im0 = hd.render()[0]; lp, lr, im1 = fit(hd, photo)
    np.savez(out+'.npz', v=hd.v, lp=lp, lr=lr); a = np.concatenate([cv2.resize(x, (640, 640)) for x in (im0, im1, photo)], 1); cv2.imwrite(out+'.png', a[..., ::-1])
