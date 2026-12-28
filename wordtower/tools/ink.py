"""먹 엔진: 붓털, 마른 붓(비백), 물 번짐, 담묵을 흉내 내어 먹의 농도(0~)를 그린다.

그림은 모두 이 엔진으로 좌표를 적어 그렸다. 결과는 '먹 농도'만 담은 회색 이미지이고,
한지와 합치는 일은 게임 안에서 한다.
"""
import numpy as np
from scipy import ndimage as ndi
from numba import njit, prange
from PIL import Image, ImageDraw, ImageFont


# ── 잡음 ──────────────────────────────────────────────
def noise(shape, sigma, seed, stretch=(1, 1)):
    """0~1 사이로 고르게 편 부드러운 잡음"""
    rng = np.random.default_rng(seed)
    f = max(1, int(sigma / 4))
    h, w = shape[0] // f + 8, shape[1] // f + 8
    a = rng.standard_normal((h, w)).astype(np.float32)
    a = ndi.gaussian_filter(a, (sigma / f * stretch[0], sigma / f * stretch[1]), mode='wrap')
    if f > 1:
        a = ndi.zoom(a, f, order=1)
    a = a[:shape[0], :shape[1]]
    a = (a - a.mean()) / (a.std() + 1e-9)
    return np.clip(0.5 + a * 0.2, 0, 1).astype(np.float32)


def fbm(shape, sigma, seed, octaves=4):
    out = np.zeros(shape, np.float32)
    amp = 1.0
    tot = 0
    for i in range(octaves):
        out += amp * noise(shape, max(0.6, sigma / 2 ** i), seed + i * 101)
        tot += amp
        amp *= 0.55
    out /= tot
    m, s = out.mean(), out.std()
    return np.clip(0.5 + (out - m) / s * 0.2, 0, 1)


# ── 곡선 ──────────────────────────────────────────────
def curve(pts, step=1.5):
    """(x, y[, 굵기]) 점들을 지나는 매끈한 곡선"""
    P = np.array([(p[0], p[1], p[2] if len(p) > 2 else 1.0) for p in pts], float)
    if len(P) == 2:
        n = max(2, int(np.hypot(*(P[1, :2] - P[0, :2])) / step))
        t = np.linspace(0, 1, n)[:, None]
        return P[0] * (1 - t) + P[1] * t
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        n = max(2, int(np.hypot(*(p2[:2] - p1[:2])) / step))
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-1:])
    return np.vstack(out)


@njit(cache=True, parallel=False)
def _param(px, py, pr, ps, H, W, x0, y0, pad, flat):
    """붓길 둘레 화소마다 (길이 위치 S, 옆 위치 V)를 구한다"""
    S = np.full((H, W), -1.0, np.float32)
    V = np.full((H, W), 9.0, np.float32)
    n = len(px)
    for i in range(n - 1):
        ax, ay, bx, by = px[i], py[i], px[i + 1], py[i + 1]
        dx, dy = bx - ax, by - ay
        L2 = dx * dx + dy * dy
        if L2 < 1e-9:
            continue
        L = np.sqrt(L2)
        r = max(pr[i], pr[i + 1]) + pad
        ix0 = max(0, int(min(ax, bx) - r - x0)); ix1 = min(W - 1, int(max(ax, bx) + r - x0) + 1)
        iy0 = max(0, int(min(ay, by) - r - y0)); iy1 = min(H - 1, int(max(ay, by) + r - y0) + 1)
        for yy in range(iy0, iy1 + 1):
            for xx in range(ix0, ix1 + 1):
                qx, qy = xx + x0 - ax, yy + y0 - ay
                t = (qx * dx + qy * dy) / L2
                if i == n - 2 and t > 1.0 and flat:
                    continue
                tt = 0.0 if t < 0 else (1.0 if t > 1 else t)
                ex, ey = qx - dx * tt, qy - dy * tt
                rr = pr[i] + (pr[i + 1] - pr[i]) * tt
                d = np.sqrt(ex * ex + ey * ey) / max(rr, 0.3)
                if d < abs(V[yy, xx]):
                    side = 1.0 if (dx * qy - dy * qx) >= 0 else -1.0
                    V[yy, xx] = d * side
                    S[yy, xx] = ps[i] + (ps[i + 1] - ps[i]) * tt
    return S, V


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a + 1e-9), 0, 1)
    return t * t * (3 - 2 * t)


class Ink:
    def __init__(self, w, h, scale=1.0, seed=1):
        self.w, self.h, self.k = w, h, scale
        self.W, self.H = int(round(w * scale)), int(round(h * scale))
        self.D = np.zeros((self.H, self.W), np.float32)
        self.C = np.zeros((self.H, self.W), np.float32)   # 뒤를 가리는 정도(층을 겹칠 때 쓴다)
        self.seed = seed
        self.n = 0
        self.tooth = noise((self.H, self.W), 0.9, seed + 7) * 0.55 + noise((self.H, self.W), 2.4, seed + 8, (0.7, 1.6)) * 0.45
        self.sorb = fbm((self.H, self.W), 9 * scale + 3, seed + 9, 3)
        self.fib = noise((self.H, self.W), 14 * scale + 4, seed + 10) * np.pi * 4

    def _next(self):
        self.n += 1
        return self.seed * 1000 + self.n * 17

    # ── 붓질 하나 ──
    def brush(self, pts, w, ink=1.0, dry=0.15, end=None, taper=(0.12, 0.3), edge=0.25, rough=0.10,
              streak=0.6, wet=0.0, bristles=None, fade=0.25, seed=None, mask=None, cut=None, ret=False, lift=0.0, tail=None):
        """pts: (x, y[, 굵기 배율]) · w: 굵기 · dry: 시작의 마른 정도 · end: 끝의 마른 정도 · wet: 번짐 폭"""
        sd = self._next() if seed is None else seed
        rng = np.random.default_rng(sd)
        k = self.k
        C = curve([(p[0] * k, p[1] * k, p[2] if len(p) > 2 else 1.0) for p in pts], 1.5)
        seg = np.hypot(np.diff(C[:, 0]), np.diff(C[:, 1]))
        s = np.concatenate([[0], np.cumsum(seg)])
        L = max(s[-1], 1e-6)
        u = s / L
        e_dry = dry if end is None else end
        if tail is None:      # 붓털마다 다른 자리에서 종이를 떠난다
            tail = min(.45, .9 * w * k / L) * smooth(.18, .5, e_dry) if taper[1] < .2 else 0
        if tail > .05:        # 갈라지며 끝나는 획은 끝까지 굵기를 지킨다
            taper = (taper[0], 0)
        prof = np.ones_like(u)
        if taper[0] > 0:
            prof *= np.clip(u / taper[0], 0, 1) ** 0.55 * 0.94 + 0.06
        if taper[1] > 0:
            prof *= np.clip((1 - u) / taper[1], 0, 1) ** 0.6 * 0.95 + 0.05
        # 손의 떨림
        wob = ndi.gaussian_filter1d(rng.standard_normal(len(u)), max(2, 26 * k), mode='nearest')
        wob = wob / (np.abs(wob).max() + 1e-9)
        r = np.maximum(0.45, w * k / 2 * C[:, 2] * prof * (1 + 0.07 * wob))
        pad = 3 + wet * k
        x0 = int(max(0, C[:, 0].min() - r.max() - pad - 2)); y0 = int(max(0, C[:, 1].min() - r.max() - pad - 2))
        x1 = int(min(self.W, C[:, 0].max() + r.max() + pad + 3)); y1 = int(min(self.H, C[:, 1].max() + r.max() + pad + 3))
        if x1 <= x0 or y1 <= y0:
            return None
        S, V = _param(C[:, 0], C[:, 1], r, s, y1 - y0, x1 - x0, x0, y0, pad, tail > 0.001)
        ok = S >= 0
        U = np.where(ok, S / L, 0)
        R = np.interp(U.ravel() * L, s, r).reshape(U.shape)
        av = np.abs(V)
        # 가장자리의 거친 결
        m = 512
        e1 = ndi.gaussian_filter1d(rng.standard_normal((2, m)), 1.6, axis=1, mode='wrap')
        e2 = ndi.gaussian_filter1d(rng.standard_normal((2, m)), 9, axis=1, mode='wrap')
        e = e1 / e1.std() * 0.35 + e2 / e2.std() * 0.65
        idx = (S * 0.55).astype(int) % m
        en = np.where(V > 0, e[0][idx], e[1][idx])
        px = 1.0 / np.maximum(R, 0.6)
        lim = 1 - rough * np.clip(0.5 + en * 0.5, 0, 1.6) * np.minimum(1, R / 5)
        inside = 1 - smooth(lim - 1.1 * px, lim + 0.6 * px, av)
        # 붓털 결: 옆 방향으로 촘촘하고 길이 방향으로 길다
        nb = int(bristles or max(6, w * k / 2.2))
        B = ndi.gaussian_filter(rng.standard_normal((40, nb * 2 + 4)), (3.2, 0.75), mode='nearest')
        B = np.clip(0.5 + (B - B.mean()) / (B.std() + 1e-9) * 0.24, 0, 1).astype(np.float32)
        bv = ndi.map_coordinates(B, [np.clip(U * 39, 0, 39).ravel(), np.clip((V * 0.5 + 0.5), 0, 1).ravel() * (nb * 2 + 3)], order=1, mode='nearest').reshape(U.shape)
        tooth = self.tooth[y0:y1, x0:x1]
        f = streak * bv + (1 - streak) * tooth
        d = dry + (e_dry - dry) * U ** 1.4
        # 가장자리는 먼저 마른다
        d = d + 0.16 * smooth(0.55, 1.0, av) * (dry + e_dry)
        cov = smooth(d - 0.10, d + 0.10, f + 0.02) if (dry > 0 or e_dry > 0) else 1.0
        if tail > 0.001:
            q = rng.random(nb * 3 + 4) * .55 + ndi.gaussian_filter1d(rng.standard_normal(nb * 3 + 4), max(1, nb * .3), mode='nearest') * .9
            q = np.clip(q, 0, 1) * tail
            off = q[np.clip(((V * .5 + .5) * (nb * 3 + 3)), 0, nb * 3 + 3).astype(int)]
            cov = cov * (1 - smooth(1 - off - .02, 1 - off + .004, U))
        den = ink * (1 - fade * U) * (0.80 + 0.40 * bv) * (1 + edge * np.exp(-np.maximum(0, lim - av) * R / (2.2 + 1.2 * k)))
        A = np.where(ok, den * cov * inside, 0).astype(np.float32)
        if wet > 0:
            A = self._bleed(A, wet * k, (y0, y1, x0, x1), sd)
        if cut is not None:
            A *= cut[y0:y1, x0:x1]
        if ret:
            out = np.zeros_like(self.D); out[y0:y1, x0:x1] = A
            return out
        T = self.D if mask is None else mask
        if lift:  # 먹을 걷어 내는 붓질(지우개, 물붓)
            T[y0:y1, x0:x1] *= 1 - np.clip(A * lift, 0, 1)
        else:
            T[y0:y1, x0:x1] = self._over(T[y0:y1, x0:x1], A)

    @staticmethod
    def _over(D, A):
        # 진한 먹 위에 먹을 더해도 끝없이 진해지지 않는다
        return D + A * np.exp(-0.45 * D)

    def _bleed(self, A, r, box, sd):
        y0, y1, x0, x1 = box
        so = self.sorb[y0:y1, x0:x1]
        b1 = ndi.gaussian_filter(A, r * 0.35)
        b2 = ndi.gaussian_filter(A, r * 0.9)
        g = smooth(0.35, 0.75, so)
        halo = b1 * 0.62 * (1 - g * 0.4) + b2 * 0.55 * g
        return np.maximum(A * 0.92, halo)

    # ── 먹물 바림(담묵) ──
    def shape(self, pts, closed=True, soft=0.0, wob=0.0, seed=None):
        """점들로 둘러싼 넓은 면의 가림막(0~1)"""
        k = self.k
        P = [(p[0], p[1]) for p in pts]
        C = curve(P + ([P[0]] if closed else []), 3)
        im = Image.new('L', (self.W, self.H), 0)
        ImageDraw.Draw(im).polygon([(x * k, y * k) for x, y, _ in C], fill=255)
        M = np.asarray(im, np.float32) / 255
        if wob:
            M = self.warp(M, wob, 26, self._next() if seed is None else seed)
        M = ndi.gaussian_filter(M, 0.7 + soft * k)
        return M

    def poly(self, pts, soft=0.0, wob=0.0):
        k = self.k
        im = Image.new('L', (self.W, self.H), 0)
        ImageDraw.Draw(im).polygon([(p[0] * k, p[1] * k) for p in pts], fill=255)
        M = np.asarray(im, np.float32) / 255
        if wob:
            M = self.warp(M, wob, 26, self._next())
        return ndi.gaussian_filter(M, 0.7 + soft * k)

    def warp(self, M, amp, size, seed):
        a = amp * self.k
        nx = (fbm(M.shape, size * self.k, seed, 4) - 0.5) * 2 * a * 2
        ny = (fbm(M.shape, size * self.k, seed + 5, 4) - 0.5) * 2 * a * 2
        yy, xx = np.mgrid[0:M.shape[0], 0:M.shape[1]].astype(np.float32)
        return ndi.map_coordinates(M, [yy + ny, xx + nx], order=1, mode='constant')

    def wash(self, M, ink=0.3, edge=0.35, grain=0.35, flow=0.35, grad=None, feather=0.0, size=60, seed=None, mask=None):
        """가림막 M에 물 많은 먹을 바른다. 가장자리에 먹이 고이고 안쪽은 얼룩진다"""
        sd = self._next() if seed is None else seed
        k = self.k
        if feather:
            soft = ndi.gaussian_filter(M, feather * k)
            g = smooth(0.4, 0.62, self.sorb)
            M = np.maximum(M * (1 - g * 0.2), soft * g)
        inside = ndi.distance_transform_edt(M > 0.5) / k
        rim = np.exp(-inside / 3.0) * (M > 0.05)
        blot = fbm(M.shape, size * k, sd, 4)
        gr = self.tooth
        A = M * ink * (1 - flow + 2 * flow * blot) * (1 - grain * 0.5 + grain * gr) * (1 + edge * rim)
        if grad is not None:
            A = A * grad
        T = self.D if mask is None else mask
        T[:] = self._over(T, A.astype(np.float32))

    # 면 하나를 제자리에서만 칠한다(빠르다). grad: (p0, p1, a, b[, pw])
    def fill(self, pts, ink=0.3, edge=0.3, grain=0.35, flow=0.35, soft=0.6, wob=0.0, grad=None, erase=0.0,
             smooth_edge=False, closed=True, feather=0.0, seed=None, mask=None, cut=None):
        sd = self._next() if seed is None else seed
        k = self.k
        if not hasattr(self, 'blot'):
            self.blot = [fbm(self.D.shape, 60 * k, self.seed + 31, 4), fbm(self.D.shape, 26 * k, self.seed + 32, 3)]
            self.wx = (fbm(self.D.shape, 24 * k, self.seed + 33, 4) - .5) * 4 * k
            self.wy = (fbm(self.D.shape, 24 * k, self.seed + 34, 4) - .5) * 4 * k
        P = [(p[0] * k, p[1] * k) for p in pts]
        if smooth_edge:
            P = [(x, y) for x, y, _ in curve(P + ([P[0]] if closed else []), 3)]
        X, Y = [p[0] for p in P], [p[1] for p in P]
        pad = int(6 + (soft * 3 + wob * 3 + feather * 3) * k)
        x0, x1 = max(0, int(min(X)) - pad), min(self.W, int(max(X)) + pad + 1)
        y0, y1 = max(0, int(min(Y)) - pad), min(self.H, int(max(Y)) + pad + 1)
        if x1 - x0 < 2 or y1 - y0 < 2:
            return
        w = (slice(y0, y1), slice(x0, x1))
        ss = 2
        im = Image.new('L', ((x1 - x0) * ss, (y1 - y0) * ss), 0)
        ImageDraw.Draw(im).polygon([((x - x0) * ss, (y - y0) * ss) for x, y in P], fill=255)
        M = np.asarray(im.resize((x1 - x0, y1 - y0), Image.BOX), np.float32) / 255
        if wob:
            yy, xx = np.mgrid[0:y1 - y0, 0:x1 - x0].astype(np.float32)
            M = ndi.map_coordinates(M, [yy + self.wy[w] * wob, xx + self.wx[w] * wob], order=1, mode='constant')
        if soft:
            M = ndi.gaussian_filter(M, soft * k)
        if feather:
            g = smooth(0.4, 0.62, self.sorb[w])
            M = np.maximum(M * (1 - g * 0.2), ndi.gaussian_filter(M, feather * k) * g)
        if cut is not None:
            M = M * cut[w]
        T = self.D if mask is None else mask
        if erase:
            T[w] *= 1 - erase * M
            if mask is None:
                self.C[w] = np.maximum(self.C[w], erase * M)
        if ink:
            rim = np.exp(-ndi.distance_transform_edt(M > 0.5) / k / 3.0) * (M > 0.05) if edge else 0
            off = (sd * 37 % max(1, self.H), sd * 91 % max(1, self.W))
            b = self.blot[0 if max(x1 - x0, y1 - y0) > 160 * k else 1]
            tri = lambda i, n: np.abs((i + n) % (2 * n - 2) - (n - 1))   # 거울처럼 되접어 이음매를 없앤다
            blot = b[np.ix_(tri(np.arange(y0, y1) + off[0], self.H), tri(np.arange(x0, x1) + off[1], self.W))]
            A = M * ink * (1 - flow + 2 * flow * blot) * (1 - grain * 0.5 + grain * self.tooth[w]) * (1 + edge * rim)
            if grad is not None:
                (gx0, gy0), (gx1, gy1), ga, gb = grad[:4]
                pw = grad[4] if len(grad) > 4 else 1.0
                yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
                dx, dy = (gx1 - gx0) * k, (gy1 - gy0) * k
                t = np.clip(((xx - gx0 * k) * dx + (yy - gy0 * k) * dy) / (dx * dx + dy * dy), 0, 1) ** pw
                A = A * (ga + (gb - ga) * t)
            T[w] = self._over(T[w], A.astype(np.float32))

    def frame(self, pts, w, over=1.5, close=True, **k):
        """모서리가 살아 있는 외곽선: 변마다 따로 긋고 끝을 조금 넘긴다"""
        n = len(pts)
        for i in range(n if close else n - 1):
            a, b = pts[i], pts[(i + 1) % n]
            L = max(1e-6, np.hypot(b[0] - a[0], b[1] - a[1]))
            ux, uy = (b[0] - a[0]) / L * over, (b[1] - a[1]) / L * over
            self.brush([(a[0] - ux, a[1] - uy), (b[0] + ux, b[1] + uy)], w, **k)

    def grad(self, p0, p1, a=1.0, b=0.0, pw=1.0):
        """p0에서 a, p1에서 b가 되는 바림"""
        k = self.k
        yy, xx = np.mgrid[0:self.H, 0:self.W].astype(np.float32)
        dx, dy = (p1[0] - p0[0]) * k, (p1[1] - p0[1]) * k
        t = np.clip(((xx - p0[0] * k) * dx + (yy - p0[1] * k) * dy) / (dx * dx + dy * dy), 0, 1) ** pw
        return a + (b - a) * t

    def radial(self, c, r, a=1.0, b=0.0, pw=1.0, sy=1.0):
        k = self.k
        yy, xx = np.mgrid[0:self.H, 0:self.W].astype(np.float32)
        t = np.clip(np.hypot(xx - c[0] * k, (yy - c[1] * k) / sy) / (r * k), 0, 1) ** pw
        return a + (b - a) * t

    # ── 점과 튀긴 먹 ──
    def dot(self, x, y, r, ink=1.0, wet=0.0, rough=0.18, seed=None, mask=None):
        rng = np.random.default_rng(self._next() if seed is None else seed)
        k = self.k
        R = r * k
        pad = int(R * 1.6 + 4 + wet * k)
        cx, cy = x * k, y * k
        x0, x1 = max(0, int(cx - pad)), min(self.W, int(cx + pad) + 1)
        y0, y1 = max(0, int(cy - pad)), min(self.H, int(cy + pad) + 1)
        if x1 <= x0 or y1 <= y0:
            return
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        dx, dy = xx - cx, yy - cy
        a = np.arctan2(dy, dx)
        rr = np.ones_like(a)
        for h in range(2, 7):
            rr += rough / h * np.sin(a * h + rng.uniform(0, 6.28)) * rng.uniform(0.4, 1)
        d = np.hypot(dx, dy) - R * rr
        A = ink * (1 - smooth(-0.9, 0.9, d)) * (1 + 0.25 * np.exp(-np.maximum(0, -d) / (1.5 + k)))
        if wet:
            A = self._bleed(A.astype(np.float32), wet * k, (y0, y1, x0, x1), 0)
        T = self.D if mask is None else mask
        T[y0:y1, x0:x1] = self._over(T[y0:y1, x0:x1], A.astype(np.float32))

    def splat(self, x, y, spread, n=30, size=(0.6, 5), ang=None, cone=6.28, ink=0.9, seed=None, mask=None):
        rng = np.random.default_rng(self._next() if seed is None else seed)
        for _ in range(n):
            a = rng.uniform(0, 6.28) if ang is None else ang + rng.normal(0, cone / 3)
            d = spread * rng.random() ** 0.7
            s = size[0] + (size[1] - size[0]) * rng.random() ** 4 * (1 - 0.6 * d / spread)
            self.dot(x + np.cos(a) * d, y + np.sin(a) * d, s, ink * rng.uniform(0.6, 1), rough=0.25, seed=int(rng.integers(1 << 30)), mask=mask)

    # ── 종이 결을 따라 번지기 ──
    def feather(self, r=2.2, amt=0.7):
        """젖은 획의 가장자리가 닥 섬유를 타고 가늘게 스민다"""
        k = self.k
        if not hasattr(self, 'hair'):
            f = _fibres(1024, 9000, self.seed + 77)
            f = np.clip(np.abs(ndi.gaussian_filter(f, 0.6)) * 3.2, 0, 1)
            ry, rx = self.H // 1024 + 1, self.W // 1024 + 1
            self.hair = np.tile(f, (ry, rx))[:self.H, :self.W].astype(np.float32)
        near = ndi.gaussian_filter(self.D, r * k)
        self.D = np.maximum(self.D, near * (0.18 + 0.82 * self.hair) * amt * smooth(0.3, 0.7, self.sorb))

    def text(self, s, xy, size, font, ink=1.0, dry=0.2, vertical=False, gap=1.0, mask=None, rot=0, wob=0.6):
        """활자가 아니라 붓으로 쓴 듯이 글자를 찍는다"""
        k = self.k
        f = ImageFont.truetype(font, int(size * k))
        im = Image.new('L', (self.W, self.H), 0)
        dr = ImageDraw.Draw(im)
        x, y = xy[0] * k, xy[1] * k
        if vertical:
            for ch in s:
                dr.text((x, y), ch, font=f, fill=255, anchor='mm')
                y += size * k * gap
        else:
            dr.text((x, y), s, font=f, fill=255, anchor='mm')
        if rot:
            im = im.rotate(rot, center=(xy[0] * k, xy[1] * k), resample=Image.BICUBIC)
        M = np.asarray(im, np.float32) / 255
        if wob:
            M = self.warp(M, wob, 6, self._next())
        n = noise(M.shape, 3.0 * max(0.6, k), self._next(), (0.8, 2.6)) * 0.6 + self.tooth * 0.4
        cov = smooth(dry - 0.12, dry + 0.12, n)
        A = M * cov * ink
        T = self.D if mask is None else mask
        T[:] = self._over(T, A.astype(np.float32))

    # ── 내보내기 ──
    def cover(self):
        return np.maximum(self.C, smooth(0.03, 0.55, self.D))

    def over(self, base):
        """이 층을 base 위에 얹은 농도"""
        return base * (1 - self.cover()) + self.D

    def save(self, path, layer=False, q=82, top=1.6, size=None):
        """먹 농도를 webp로. layer면 가림막을 알파로 넣는다"""
        im = self.image(top=top)
        if layer:
            im = Image.merge('RGBA', (im, im, im, Image.fromarray((np.clip(self.cover(), 0, 1) * 255).astype(np.uint8))))
        if size:
            im = im.resize(size, Image.LANCZOS)
        im.save(path, 'WEBP', quality=q, method=6, alpha_quality=80)

    def image(self, D=None, top=1.6):
        """먹 농도 0~top을 0~255로"""
        D = self.D if D is None else D
        return Image.fromarray((np.clip(D / top, 0, 1) ** 0.75 * 255).astype(np.uint8))

    def preview(self, paper=None, D=None):
        """한지에 얹어 보기(확인용)"""
        D = self.D if D is None else D
        base = np.array([238, 232, 219], np.float32) if paper is None else paper
        inkc = np.array([0.92, 0.96, 1.0], np.float32)
        T = np.exp(-np.clip(D, 0, 4)[..., None] * 2.9 * inkc[::-1] ** 0.5)
        dark = np.array([22, 20, 19], np.float32)
        out = dark + (base - dark) * T
        return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


# ── 한지 ──────────────────────────────────────────────
def hanji(n=1024, seed=3):
    """이어 붙일 수 있는 한지. 닥 섬유가 비친다"""
    rng = np.random.default_rng(seed)
    a = np.zeros((n, n), np.float32)
    big = ndi.gaussian_filter(rng.standard_normal((n, n)), 60, mode='wrap'); big /= big.std()
    mid = ndi.gaussian_filter(rng.standard_normal((n, n)), 9, mode='wrap'); mid /= mid.std()
    fine = ndi.gaussian_filter(rng.standard_normal((n, n)), 0.8, mode='wrap'); fine /= fine.std()
    laid = ndi.gaussian_filter(rng.standard_normal((n, n)), (0.9, 40), mode='wrap'); laid /= laid.std()
    a += big * 0.9 + mid * 0.8 + fine * 0.9 + laid * 0.6
    fib = _fibres(n, 2600, seed)
    return a, fib


@njit(cache=True)
def _fibres(n, count, seed):
    np.random.seed(seed)
    F = np.zeros((n, n), np.float32)
    for _ in range(count):
        x, y = np.random.random() * n, np.random.random() * n
        a = np.random.random() * 6.283
        ln = int(20 + 150 * np.random.random() ** 2)
        th = 0.25 + 0.75 * np.random.random() ** 3
        sg = 1.0 if np.random.random() < 0.55 else -1.0
        da = np.random.normal(0, 0.012)
        for i in range(ln * 2):
            a += da + np.random.normal(0, 0.03)
            x += np.cos(a) * 0.5; y += np.sin(a) * 0.5
            e = min(i, ln * 2 - i) / 12.0
            v = sg * th * min(1.0, e) * 0.5
            ix, iy = int(np.floor(x)), int(np.floor(y))
            fx, fy = x - ix, y - iy
            F[iy % n, ix % n] += v * (1 - fx) * (1 - fy)
            F[iy % n, (ix + 1) % n] += v * fx * (1 - fy)
            F[(iy + 1) % n, ix % n] += v * (1 - fx) * fy
            F[(iy + 1) % n, (ix + 1) % n] += v * fx * fy
    return F
