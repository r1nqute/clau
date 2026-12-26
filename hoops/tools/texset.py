"""재질 텍스처를 게임용 WebP로: 이름_a(색×차폐), 이름_n(R,G=노멀 / B=거칠기). texset.py <크기> <이름들>"""
import sys, os, cv2, numpy as np
R = '/tmp/claude-0/s/574339563654/scratchpad/src/ph/tex/'; O = '/home/user/clau/hoops/data/tex/'; os.makedirs(O, exist_ok=True)
def one(n, s, q=84):
    rd = lambda f: cv2.imread(f'{R}{n}/{f}.jpg'); nr = cv2.resize(rd('nor_gl'), (s, s), interpolation=cv2.INTER_AREA); arm = cv2.resize(rd('arm'), (s, s), interpolation=cv2.INTER_AREA).astype(float)/255; o = np.stack([arm[..., 1]*255, nr[..., 1], nr[..., 2]], -1).round().astype(np.uint8); cv2.imwrite(f'{O}{n}_n.webp', o, [cv2.IMWRITE_WEBP_QUALITY, q+4]); k = 0
    if os.path.exists(f'{R}{n}/Diffuse.jpg'): a = cv2.resize(rd('Diffuse'), (s, s), interpolation=cv2.INTER_AREA).astype(float)/255; a = (a**2.2*(arm[..., 2:3]**.8))**(1/2.2); cv2.imwrite(f'{O}{n}_a.webp', (a*255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); m = (a**2.2).reshape(-1, 3).mean(0)[::-1]; k = os.path.getsize(f'{O}{n}_a.webp'); print(n, '평균색', m.round(3).tolist(), '거칠기', arm[..., 1].mean().round(2), k//1024, os.path.getsize(f'{O}{n}_n.webp')//1024, 'KB')
    else: print(n, '색 없음', arm[..., 1].mean().round(2), os.path.getsize(f'{O}{n}_n.webp')//1024, 'KB')
if __name__ == '__main__':
    for n in sys.argv[2:]: one(n, int(sys.argv[1]))
