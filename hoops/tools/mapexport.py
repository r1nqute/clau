"""구운 맵을 게임 자료로: mapexport.py <맵>  ->  data/maps/<맵>.png(형상), <맵>_lm.webp(라이트맵)"""
import sys, os, json, numpy as np, cv2, numba as nb
sys.path.insert(0, os.path.dirname(__file__))
import mapkit as K
from pack import Pack
OUT = '/home/user/clau/hoops/data/maps'
@nb.njit(parallel=True, cache=True)
def bil(a, g, m, R, ss, sr):
    """로그 밝기 기준 양방향 필터(차트 밖은 무시)"""
    h, w, _ = a.shape; o = a.copy(); G = np.exp(-(np.arange(-R, R+1)**2)/(2*ss*ss))
    for y in nb.prange(h):
        for x in range(w):
            if not m[y, x]: continue
            s0 = s1 = s2 = sw = 0.; c = g[y, x]
            for j in range(max(0, y-R), min(h, y+R+1)):
                for i in range(max(0, x-R), min(w, x+R+1)):
                    if not m[j, i]: continue
                    d = (g[j, i]-c)/sr; k = G[j-y+R]*G[i-x+R]*np.exp(-.5*d*d); sw += k; s0 += k*a[j, i, 0]; s1 += k*a[j, i, 1]; s2 += k*a[j, i, 2]
            o[y, x, 0] = s0/sw; o[y, x, 1] = s1/sw; o[y, x, 2] = s2/sw
    return o
def denoise(a):
    a = a.astype(np.float32); m = a.sum(-1) > 1e-6; med = np.stack([cv2.medianBlur(a[..., c], 3) for c in range(3)], -1); l = a.mean(-1); lm = med.mean(-1); hot = m & (l > lm*1.6+.02) & (lm > 0); a[hot] = med[hot]     # 튀는 점 제거
    f = m.astype(np.float32); 
    for ss, sr in ((2.2, .22), (3., .09)):
        pre = cv2.GaussianBlur(a.mean(-1)*f, (0, 0), 1.3)/np.maximum(cv2.GaussianBlur(f, (0, 0), 1.3), 1e-3); g = np.log(pre+.01).astype(np.float32); a = bil(a, g, m, 6, ss, sr)
    # 차트 바깥으로 번지게 채운다(밉맵 이음새 방지)
    for _ in range(6): k = cv2.blur(f, (3, 3)); b = cv2.blur(a*f[..., None], (3, 3)); fill = (f == 0) & (k > 0); a[fill] = b[fill]/k[fill][:, None]; f[fill] = 1
    return a, m
def sh9(n): x, y, z = n.T; return np.stack([.282095+0*x, .488603*y, .488603*z, .488603*x, 1.092548*x*y, 1.092548*y*z, .315392*(3*z*z-1), 1.092548*x*z, .546274*(x*x-y*y)], 1)
def main(name):
    os.makedirs(OUT, exist_ok=True); mod, g, meta = K.load(name); lm, vc, sp = K.split(g); P = Pack(); mats = []; mid = lambda n: mats.index(n) if n in mats else (mats.append(n) or len(mats)-1)
    A = lambda p, w: np.load(f'{K.BK}/{name}_{p}_{w}.npy').astype(np.float32); passes = getattr(mod, 'PASSES', 'ab'); vcl = sum(A(p, 'vc') for p in passes); SC = getattr(mod, 'SUNPI', None); vs = np.clip(A('c', 'vc')@np.array([.2126, .7152, .0722])/SC, 0, 1) if SC else np.ones(len(vcl)); vcl = np.concatenate([vcl, vs[:, None]], 1); FV = getattr(mod, 'FLIPV', ()); 
    allp = np.concatenate([q['p'] for q in g.parts]); lo, hi = allp.min(0)-.01, allp.max(0)+.01; print('범위', lo.round(2), hi.round(2))
    def mesh(nm, parts, light=None, lmuv=False):
        if not parts: return
        p, n, t, M, U = K.merge(parts); uv = np.concatenate([np.asarray(q['uv'])*[1, -1]+[0, 1] if q['mat'] in FV else q['uv'] for q in parts]); mi = np.zeros(len(p), np.int8); k = 0
        for q in parts: mi[k:k+len(q['p'])] = mid(q['mat']); k += len(q['p'])
        P.quant(nm+'.p', p, 16, lo, hi); P.add(nm+'.n', np.concatenate([np.round(np.clip(n, -1, 1)*127).astype(np.int8), mi[:, None]], 1)); ul, uh = uv.min(0), uv.max(0); P.quant(nm+'.uv', uv, 16, ul, uh+1e-6); P.add(nm+'.i', t.astype(np.uint32 if len(p) > 65535 else np.uint16).ravel())
        if lmuv: P.quant(nm+'.uv2', U, 16, (0, 0), (1, 1))
        if light is not None: P.add(nm+'.c', np.concatenate([np.clip(light[:, :3], 0, 30), light[:, 3:]], 1).astype(np.float16))
        print(f'  {nm}: 정점 {len(p)} 삼각형 {len(t)}')
    FL = [q for q in lm if q['tag'] == 'floor']; mesh('floor', FL, lmuv=True); mesh('lm', [q for q in lm if q['tag'] != 'floor'], lmuv=True)
    k = 0; rim, rest, ri, re = [], [], [], []
    for q in vc: n = len(q['p']); (rim if q['tag'] == 'rim' else rest).append(q); (ri if q['tag'] == 'rim' else re).append(np.arange(k, k+n)); k += n
    mesh('vc', rest, vcl[np.concatenate(re)]); mesh('rim', rim, vcl[np.concatenate(ri)] if ri else None)
    for q in {(q['mat'], (q['tag'] or '').startswith('far_')) for q in sp}: mesh(('far_' if q[1] else '')+q[0], [r for r in sp if r['mat'] == q[0] and (r['tag'] or '').startswith('far_') == q[1]])
    # 빛 탐침: 방향별 값 -> 2차 구면조화(직접광은 빼고 주변광만)
    b, pp = K.probes(meta); V, _ = K.ico(); pr = sum(A(p, 'pr') for p in passes).reshape(len(pp), len(V), 3); 
    if hasattr(mod, 'direct'): d = mod.direct(pp, V); print('탐침 위쪽 전체/직접', pr[:, V[:, 1].argmax()].mean(0).round(2), d[:, V[:, 1].argmax()].mean(0).round(2)); pr = np.maximum(pr-d, pr*.04)
    Y = sh9(V); c = np.einsum('ij,pjc->pic', np.linalg.pinv(Y), pr); e = np.abs(np.einsum('ji,pic->pjc', Y, c)-pr).mean(); print('SH 오차', e.round(3), '평균', pr.mean().round(3)); P.add('probe', c.astype(np.float32))
    # 라이트맵
    if lm:
        L = sum(A(p, 'lm') for p in passes); L, m = denoise(L); mx = float(np.percentile(L[m].max(-1), 99.95)); im = (np.clip(L/mx, 0, 1)**(1/3)*255+np.random.default_rng(0).random(L.shape)-.5).clip(0, 255).round().astype(np.uint8)[::-1]; cv2.imwrite(f'{OUT}/{name}_lm.webp', im[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 96]); meta['lmMax'] = mx; print('라이트맵 최대', round(mx, 2), os.path.getsize(f'{OUT}/{name}_lm.webp')//1024, 'KB')
    # 해가 닿는 정도(정적 물체용)와 바닥 그늘 지도
    if SC:
        S = A('c', 'lm')@np.array([.2126, .7152, .0722])/SC; S3, _ = denoise(np.repeat(np.maximum(S, 2e-6*m)[..., None], 3, 2)); cv2.imwrite(f'{OUT}/{name}_sun.webp', (np.clip(S3[..., 0], 0, 1)*255+.5).astype(np.uint8)[::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])
        for nm, f, q in (('mask', 'court', 88), ('lawn', 'lawn', 84)): a = np.load(f'{K.BK}/{name}_{f}.npy').astype(np.float32); a = cv2.GaussianBlur(cv2.medianBlur(a, 3), (0, 0), .8); cv2.imwrite(f'{OUT}/{name}_{nm}.webp', (np.clip(a, 0, 1)*255+.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); print(nm, a.shape, os.path.getsize(f'{OUT}/{name}_{nm}.webp')//1024, 'KB')
        meta['mask'] = mod.MASK; meta['lawn'] = mod.LAWN
    P.meta = dict(meta=meta, mats=mats, probe={k: list(map(float, v)) if k != 'n' else list(v) for k, v in b.items()}); print(name, '저장', P.save(f'{OUT}/{name}.png')//1024, 'KB', '재질', len(mats))
if __name__ == '__main__': main(sys.argv[1])
