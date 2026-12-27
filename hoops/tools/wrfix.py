# 구운 잔주름 그림에서 잘게 부서진 잡티만 골라 부드러운 주름으로: wrfix.py <원본 폴더> <결과 폴더>
import sys, numpy as np, cv2
from PIL import Image
src, dst = sys.argv[1:3]; ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
for k in ('stand', 'crouch', 'reach', 'drive'):
    im = np.asarray(Image.open(f'{src}/wr_{k}.webp').convert('RGB')).astype(np.float32)/255; h = im.shape[0]; u = h/1024
    g = lambda x, s: cv2.GaussianBlur(x, (0, 0), s*u, borderType=cv2.BORDER_REPLICATE)
    hf = np.abs(im-g(im, 3)).sum(2); e = g(hf, 14); w = ss(.055, .12, e)[..., None]; big = g(im, 9); big = .5+(big-.5)*1.25      # 큰 주름은 조금 더 또렷하게
    # 상의 앞뒤 판은 좌우가 비슷하므로, 반대쪽이 깨끗하면 뒤집어 가져온다(가로 기울기는 부호를 바꾼다)
    W = im.shape[1]; fill = big.copy()
    for x0, x1 in ((0, .3605), (.3625, .7205)):
        a, b_ = int(x0*W), int(x1*W); y1 = int(.507*h); m = im[:y1, a:b_][:, ::-1].copy(); m[..., 0] = 1-m[..., 0]; mw = w[:y1, a:b_][:, ::-1]; q = g(1-mw[..., 0], 8)[..., None]**2; fill[:y1, a:b_] = fill[:y1, a:b_]*(1-q)+m*q
    out = im*(1-w)+fill*w; b = out[..., 2]; out[..., 2] = np.where(b < .5, .5+(b-.5)*.92, b)
    Image.fromarray((np.clip(out, 0, 1)*255+.5).astype(np.uint8)).save(f'{dst}/wr_{k}.webp', quality=88, method=6); print(k, h, '손본 비율', round(float((w > .5).mean()), 3))
