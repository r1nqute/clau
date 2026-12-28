"""그림을 모두 그려 게임이 쓰는 파일로 내보낸다.

  python tools/export.py            # 전부
  python tools/export.py foes ui    # 일부만

화면 뒤 그림(배경, 적)은 '먹 농도'를 밝기로 담은 회색 그림이고, 적은 뒤를 가리는 정도를 알파로 함께 담는다.
버튼과 카드 그림은 먹빛에 투명도만 있는 그림이라 HTML에 그대로 얹거나 mask로 쓴다.
"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from ink import *

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
INK = (24, 21, 19)


def alpha_png(D, path, size=None, q=88):
    """HTML에서 쓰는 그림: 먹빛 + 투명도"""
    a = 1 - np.exp(-np.clip(D, 0, 4) * 2.9)
    im = Image.new('RGBA', (D.shape[1], D.shape[0]), INK + (0,))
    im.putalpha(Image.fromarray((np.clip(a * 1.03, 0, 1) * 255).astype(np.uint8)))
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(path, 'WEBP', quality=60, method=6, alpha_quality=q)
    return im.size


def bbox(C, pad=6):
    ys, xs = np.where(C > .02)
    return max(0, xs.min() - pad), max(0, ys.min() - pad), min(C.shape[1], xs.max() + pad), min(C.shape[0], ys.max() + pad)


def layer(I, name, q=80, crop=True):
    """적의 한 층. 있는 데만 잘라 내고 원래 자리를 돌려준다"""
    C = I.cover(); box = bbox(C) if crop else (0, 0, I.W, I.H)
    s = np.s_[box[1]:box[3], box[0]:box[2]]
    g = Image.fromarray((np.clip(I.D[s] / 1.6, 0, 1) ** .75 * 255).astype(np.uint8))
    im = Image.merge('RGBA', (g, g, g, Image.fromarray((np.clip(C[s], 0, 1) * 255).astype(np.uint8))))
    im.save(f'{ART}/foe/{name}.webp', 'WEBP', quality=q, method=6, alpha_quality=80, exact=True)
    return dict(x=round(box[0] / I.W, 4), y=round(box[1] / I.H, 4), w=round((box[2] - box[0]) / I.W, 4), h=round((box[3] - box[1]) / I.H, 4))


def job(t):
    kind, k = t
    if kind == 'paper':
        a, f = hanji(1024, 3)
        g = np.clip(.5 + a * .045 + ndi.gaussian_filter(f, .5) * .34, 0, 1)
        Image.fromarray((g * 255).astype(np.uint8)).save(f'{ART}/paper.webp', 'WEBP', quality=62, method=6)
        # 화면(HTML) 바탕에 까는 빛깔 있는 한지
        base = np.array([238, 231, 217], np.float32)
        rgb = np.clip(base + (g - .5)[..., None] * np.array([44, 46, 52]), 0, 255).astype(np.uint8)
        Image.fromarray(rgb).resize((768, 768), Image.LANCZOS).save(f'{ART}/hanji.webp', 'WEBP', quality=58, method=6)
        return t, {}
    if kind == 'title':
        from paint_title import title
        I = title(.5); alpha_png(I.D, f'{ART}/title.webp'); return t, dict(w=I.W, h=I.H)
    if kind == 'tower':
        import paint_tower as T
        I, marks = T.paint(1.0)
        x0, x1, y0, y1 = 200, 1000, 540, 2720
        D = I.D[y0:y1, x0:x1]
        for m in marks:
            for a in ('y', 'top'): m[a] = round((m[a] * T.H - y0) / (y1 - y0), 4)
            m['r'] = round(m['r'] * T.W / (x1 - x0), 4)
        I.D, I.C, I.W, I.H = D, I.C[y0:y1, x0:x1], x1 - x0, y1 - y0
        layer(I, 'tower', 78, crop=False)
        return t, dict(w=I.W, h=I.H, floors=marks)
    if kind == 'city':
        import paint_city as T
        if k == 'pole': I = T.pole(.9); layer(I, 'pole', 78, crop=False); return t, dict(w=I.W, h=I.H)
        I = T.paint(.9); layer(I, 'city', 76, crop=False)
        seen = lambda x, y, w, h, v: I.D[int((y + h * .22) * I.H):int((y + h * .78) * I.H), int((x + w * .12) * I.W):int((x + w * .88) * I.W)].mean() < .046  # 앞 건물에 가려진 간판은 뺀다
        return t, dict(w=I.W, h=I.H, signs=[g for g in I.signs if seen(*g)])
    if kind == 'bg':
        import paint_rooms as T
        I = T.ALL[k](1.0); I.save(f'{ART}/bg/{k}.webp', q=70); return t, dict(w=I.W, h=I.H)
    if kind == 'foe':
        import paint_foes as T
        name, part, sc = k
        fn = dict(T.__dict__)[name if name != 'palm' else 'palm']
        I = fn(sc, part); m = layer(I, f'{name}_{part}'); return t, dict(m, W=I.W, H=I.H)
    if kind == 'motif':
        import paint_motifs as T
        alpha_png(T.paint(k, .9).D, f'{ART}/m/{k}.webp', q=70); return t, {}
    if kind == 'ui':
        import paint_ui as T
        small = k[:3] in ('el_', 'fx_', 'ic_')
        alpha_png(T.paint(k, .6 if small else 1).D, f'{ART}/ui/{k}.webp', q=80); return t, {}


def main(want):
    import paint_motifs, paint_ui, paint_rooms
    J = [('paper', ''), ('title', ''), ('tower', ''), ('city', ''), ('city', 'pole')]
    J += [('bg', k) for k in paint_rooms.ALL]
    J += [('foe', k) for k in (('king', 'body', .8), ('king', 'hand', .8), ('palm', 'palm', .7), ('echo', 'body', .8), ('echo', 'ridge', .6), ('monk', 'body', .85), ('monk', 'staff', .85))]
    J += [('motif', k) for k in paint_motifs.M] + [('ui', k) for k in paint_ui.U]
    if want: J = [j for j in J if j[0] in want]
    for d in ('', 'bg', 'foe', 'm', 'ui'): os.makedirs(f'{ART}/{d}', exist_ok=True)
    mp = os.path.join(ART, 'art.json')
    meta = json.load(open(mp)) if os.path.exists(mp) else {}
    with ProcessPoolExecutor(4) as ex:
        for (kind, k), m in ex.map(job, J):
            if m: meta[kind if not k else (f'{k[0]}_{k[1]}' if isinstance(k, tuple) else f'{kind}_{k}')] = m
    json.dump(meta, open(mp, 'w'), indent=1, sort_keys=True)
    with open(os.path.join(ART, '..', 'js', 'art.js'), 'w', encoding='utf-8') as f:
        f.write('// tools/export.py가 만든다. 그림마다 크기와, 적의 층이 원래 그림에서 놓이는 자리.\nexport const ART = ' + json.dumps(meta, sort_keys=True, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    main(sys.argv[1:])
