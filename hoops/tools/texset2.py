"""공원용 텍스처: 높이가 필요한 아스팔트, 모델 전용 텍스처. texset2.py"""
import cv2, numpy as np, os
P = '/tmp/claude-0/s/574339563654/scratchpad/src/ph/'; O = '/home/user/clau/hoops/data/tex/'
def save(n, a, nr, b, s, q=84):
    a, nr, b = (cv2.resize(x, (s, s), interpolation=cv2.INTER_AREA) for x in (a, nr, b)); cv2.imwrite(f'{O}{n}_n.webp', np.stack([b, nr[..., 1], nr[..., 2]], -1).round().clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q+3]); cv2.imwrite(f'{O}{n}_a.webp', a.round().clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); m = ((a/255.)**2.2).reshape(-1, 3).mean(0)[::-1]; print(n, '평균색', m.round(3).tolist(), '밝기', round(float(m@[.2126, .7152, .0722]), 3), 'B', (b.mean()/255).round(2), [os.path.getsize(f'{O}{n}_{k}.webp')//1024 for k in 'an'], 'KB')
rd = lambda f, m=1: cv2.imread(P+f, m).astype(np.float32)
# 아스팔트: B = 높이(페인트가 돌 윗면부터 벗겨진다)
h = rd('tex/asphalt_floor/Displacement.jpg', 0); h = (h-np.percentile(h, 1))/(np.percentile(h, 99)-np.percentile(h, 1)); hl = h-cv2.GaussianBlur(h, (0, 0), 40)+.5; save('asphalt_floor', rd('tex/asphalt_floor/Diffuse.jpg'), rd('tex/asphalt_floor/nor_gl.jpg'), np.clip(hl, 0, 1)*255, 1024)
for m in ('boulder_01', 'painted_wooden_bench', 'metal_trash_can', 'street_lamp_01'):
    f = f'model/{m}/textures/{m}_'; a, arm = rd(f+'diff_1k.jpg'), rd(f+'arm_1k.jpg')/255; a = 255*((a/255)**2.2*(arm[..., 2:3]**.8))**(1/2.2); save(m, a, rd(f+'nor_gl_1k.jpg'), arm[..., 1]*255, 1024 if m == 'boulder_01' else 512)
