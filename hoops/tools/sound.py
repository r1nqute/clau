"""효과음 묶음(data/snd/fx.mp3 + fx.json), 배경음(gym/park.mp3), 메뉴 음악(menu.mp3)을 만든다.
원본은 Freesound의 CC0 녹음. 없는 소리(휘슬·버저·UI음·림의 울림·음악)는 합성한다."""
import sys, json, subprocess, os
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly, stft
RAW = os.environ.get('SNDRAW', '/tmp/claude-0/s/574339563654/scratchpad/src/snd/raw/')
OUT = '/home/user/clau/hoops/data/snd/'; SR = 44100; rng = np.random.default_rng(7)

def load(i, ss=0, t=None, ch=1):
    c = ['ffmpeg', '-v', 'error', '-ss', str(ss), '-i', f'{RAW}{i}.mp3'] + (['-t', str(t)] if t else []) + ['-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-']
    x = np.frombuffer(subprocess.run(c, capture_output=True).stdout, np.float32).astype(np.float64); return x.reshape(-1, ch) if ch > 1 else x
def flt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x, axis=0)
def T(d): return np.arange(int(d * SR)) / SR
def onset(x, guess, win=.09):          # 추정 시점 근처에서 실제 타격이 시작되는 곳
    a = max(0, int((guess - win) * SR)); s = np.abs(x[a:int((guess + win) * SR)]); pk = s.max(); k = np.argmax(s > pk * .18); return a + max(0, k - int(.0015 * SR))
def cut(x, t, d, fade=.35, hp=45, pre=0.0):
    i = onset(x, t) - int(pre * SR); y = x[max(0, i):max(0, i) + int(d * SR)].copy(); y = np.pad(y, (0, int(d * SR) - len(y))); y = flt(y, 'highpass', hp); n = int(d * fade * SR); y[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; m = int(.0008 * SR); y[:m] *= np.linspace(0, 1, m); return y
def norm(x, db=-3): return x / (np.abs(x).max() + 1e-9) * 10 ** (db / 20)
def env(t, a, d): return np.minimum(t / a, 1) * np.exp(-np.maximum(t - a, 0) / d)
def modes(d, fs, amps, decs, hit=.0025):  # 때린 금속: 고유 진동의 합
    t = T(d); y = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t / q) for f, a, q in zip(fs, amps, decs)); n = rng.normal(size=len(t)) * np.exp(-t / hit); return y * np.minimum(t / .0006, 1) + n * .35
def comp(x, th=.35, r=3.0):              # 가벼운 압축으로 울림을 살린다
    e = np.abs(x) if x.ndim == 1 else np.abs(x).max(1); k = np.exp(-1 / (.004 * SR)), np.exp(-1 / (.09 * SR)); g = np.zeros_like(e); v = 0.
    e2 = np.maximum.reduceat(e, np.arange(0, len(e), 32)); o = np.zeros_like(e2); ka, kr = k[0] ** 32, k[1] ** 32
    for i, q in enumerate(e2): v = q + (v - q) * (ka if q > v else kr); o[i] = v
    g = np.repeat(o, 32)[:len(x)]; w = np.where(g > th, (g / th) ** (1 / r - 1), 1); return x * (w if x.ndim == 1 else w[:, None])

S = {}
def add(n, y, db=-3): S.setdefault(n, []).append(norm(y, db))
def build():
    a = load('262507', t=45)
    b = load('580220', t=15); at = [2.07, 4.02, 5.65, 8.32, 9.90, 4.02, 2.07]                                         # 체육관 드리블: 묵직한 몸통 + 바닥을 치는 '탁'
    for t, u in zip((3.15, 7.91, 9.40, 11.01, 12.59, 14.19, 15.96), at): y = norm(cut(a, t, .42, .5, 55)); k = cut(b, u, .20, .8, 700); y[:len(k)] += norm(k) * .42; add('drib', y)
    a = load('453757', t=24)
    for t in (.20, 1.75, 3.30, 4.85, 6.62, 8.24, 10.09): add('dribo', cut(a, t, .34, .5, 70))                         # 야외 드리블
    a = load('580220', t=15)
    for t in (.56, 2.07, 4.02, 5.65, 8.32, 9.90): add('bounce', cut(a, t, .75, .55, 60))                              # 울리는 바운드
    a = load('518048', t=6)
    for t, d in ((.21, .30), (.90, .28), (1.63, .34), (2.78, .36), (3.57, .24), (4.15, .40)): add('net', cut(a, t, d, .4, 180, .004))
    a = load('788259', t=2.1); add('chain', cut(a, .06, .85, .5, 200)); add('chain', resample_poly(cut(a, .06, .85, .5, 200), 21, 20)); add('chain', resample_poly(cut(a, .16, .70, .5, 300), 19, 20))
    a = load('244348', t=7.3)                                                                                           # 림: 녹음 + 쇠 고리의 울림
    for k, t in enumerate((.17, 1.72, 3.21, 4.56, 5.93)):
        y = cut(a, t, .60, .6, 120); f0 = 1 + .03 * (k - 2); m = modes(.60, np.array([236, 418, 655, 1012, 1490, 2140, 2875, 3920]) * f0, [.5, .9, .8, .65, .42, .30, .18, .10], [.09, .13, .11, .085, .06, .045, .03, .02]); add('rim', norm(y) * .85 + norm(m) * .36)
    a = load('324247', t=.6); b = cut(a, .03, .5, .5, 70)
    for k in range(3): y = resample_poly(b, 20 + k, 20)[:int(.48 * SR)]; m = modes(len(y) / SR, np.array([92, 141, 228, 371, 604]) * (1 - .04 * k), [1, .8, .55, .3, .2], [.10, .09, .07, .05, .035], .004); add('board', norm(y) * .75 + norm(m) * .6)   # 유리 백보드
    a = load('411056', t=20)
    for t in (4.15, 4.93, 5.62, 7.25, 7.99, 14.25, 14.80, 15.46): y = cut(a, t, .16, .6, 90); t_ = T(.16); th = np.sin(2 * np.pi * (118 - 260 * t_) * t_) * np.exp(-t_ / .022); add('step', norm(flt(y, 'lowpass', 5200)) * .55 + th * .8)
    squeaks()
    a = load('810885', t=20)
    for t in (6.85, 7.42, 10.62): add('land', cut(a, t, .34, .6, 45))
    a = load('572459'); add('land', cut(a, .08, .36, .6, 60) * .8)
    f = load('417994'); g = load('810885', ss=13, t=3); y = np.zeros(int(.9 * SR)); q = cut(f, .38, .55, .5, 35); y[:len(q)] += norm(q); q = cut(g, .72, .8, .5, 50); y[:len(q)] += norm(q) * .8; add('fall', y)
    a = load('771247', t=18.4)
    for t in (.60, 7.48, 9.60, 15.65): add('slap', cut(a, t, .16, .6, 120))                                            # 손바닥
    a = load('445673', t=9)
    for t in (2.85, 4.08): add('catch', cut(a, t, .18, .6, 90))
    a = load('514989'); add('catch', cut(a, .02, .18, .6, 60))
    a = load('683101', t=2); add('whoosh', cut(a, .19, .34, .5, 90, .05)); w = T(.42); n = rng.normal(size=len(w)); y = sum(sosfilt(butter(2, [f0, f0 * 1.5], 'bandpass', fs=SR, output='sos'), n) * np.exp(-((w - c) / .06) ** 2) for f0, c in ((500, .10), (900, .15), (1500, .20), (1000, .27))); add('whoosh', y)
    a = load('128233', t=8.5)
    for t in (3.15, 3.52, 4.40, 5.66, 6.32): add('cloth', cut(a, t, .26, .6, 160))
    breaths(); synth()
def squeaks():                          # 경기 녹음에서 농구화 마찰음만 골라낸다: 3.2~9kHz의 또렷한 음
    x = load('719952', t=118); f, t, Z = stft(x, SR, nperseg=1024, noverlap=768); P = np.abs(Z) ** 2; hi = (f > 3400) & (f < 7600); lo = (f > 600) & (f < 2600); H = P[hi]; pk = H.max(0); sm = H.sum(0); ton = pk / (np.median(H, 0) * 60 + 1e-12); score = np.log10(sm + 1e-12) - .55 * np.log10(P[lo].sum(0) + 1e-12); score = score + .3 * np.log10(ton + 1e-9); score = np.convolve(score, np.ones(7) / 7, 'same'); picks = []
    for i in np.argsort(-score):
        if all(abs(t[i] - q) > .6 for q in picks) and 1 < t[i] < 116: picks.append(t[i])
        if len(picks) >= 9: break
    y = sosfiltfilt(butter(4, [3000, 9500], 'bandpass', fs=SR, output='sos'), x)
    for c in picks:
        a = int((c - .10) * SR); s = y[a:a + int(.24 * SR)]; e = np.convolve(np.abs(s), np.ones(300) / 300, 'same'); p = np.argmax(e); th = e[p] * .22; i = p
        while i > 0 and e[i] > th: i -= 1
        j = p
        while j < len(e) - 1 and e[j] > th: j += 1
        s = s[max(0, i - 120):j + 500].copy(); n = len(s); w = np.ones(n); m = min(180, n // 4); w[:m] = np.linspace(0, 1, m); k = min(700, n // 2); w[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2; s *= w
        if .03 < n / SR < .26: add('squeak', s, -4)
    print('마찰음', len(S.get('squeak', [])), [round(p, 2) for p in picks])
def breaths():
    x = load('844843', t=45); e = np.convolve(np.abs(flt(x, 'highpass', 300)), np.ones(2205) / 2205, 'same')[::441]; pk = [i for i in range(20, len(e) - 40) if e[i] == e[i - 20:i + 21].max() and e[i] > np.percentile(e, 80)]; pk = sorted(pk, key=lambda i: -e[i])[:5]
    for i in pk: a = max(0, i * 441 - int(.16 * SR)); y = x[a:a + int(.5 * SR)].copy(); y = flt(y, 'highpass', 220); n = int(.12 * SR); y[:n] *= np.linspace(0, 1, n) ** 2; y[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR)) ** 1.5; add('breath', y, -5)
def synth():
    t = T(.62); v = 1 + .5 * np.sin(2 * np.pi * 27 * t); e = np.minimum(t / .012, 1) * np.where(t > .5, np.exp(-(t - .5) / .02), 1); n = flt(rng.normal(size=len(t)), 'bandpass', [2300, 5200]); f = 2950 + 60 * np.sin(2 * np.pi * 27 * t); ph = np.cumsum(f) / SR * 2 * np.pi; add('whistle', (np.sin(ph) * .7 + np.sin(ph * 1.052) * .5 + n * .35) * v * e, -7)      # 완두콩 휘슬
    t = T(.9); b = sum(np.sign(np.sin(2 * np.pi * f * t)) * a for f, a in ((233, 1), (311, .8), (466, .4))); b = flt(flt(b, 'lowpass', 3400), 'highpass', 150); add('buzzer', b * np.minimum(t / .01, 1) * np.where(t > .72, np.exp(-(t - .72) / .05), 1), -8)
    for n, (f, d, g) in {'ui': (1180, .05, .6), 'uiok': (760, .10, .8), 'uiback': (520, .07, .7)}.items(): t = T(.16); add(n, (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.01 * t)) * env(t, .002, d * .5) * g + flt(rng.normal(size=len(t)), 'highpass', 2500) * env(t, .0005, .006) * .25, -10)
    t = T(.7); y = sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t / q) * a for i, (f, a, q) in enumerate(((1318.5, .8, .20), (1975.5, .7, .24), (2637, .4, .16), (3951, .18, .10)))); add('green', y * np.minimum(t / .003, 1), -8)       # 퍼펙트 릴리스
    t = T(1.1); f = 34 + 90 * np.exp(-t / .055); ph = np.cumsum(f) / SR * 2 * np.pi; y = np.sin(ph) * np.exp(-t / .30) + flt(rng.normal(size=len(t)), 'lowpass', 420) * np.exp(-t / .09) * .7; add('boom', np.tanh(y * 1.6), -2)
    t = T(1.2); n = rng.normal(size=len(t)); y = np.zeros(len(t))
    for i in range(12): f = 260 * 1.36 ** i; c = .12 + i * .075; y += sosfilt(butter(2, [f, f * 1.35], 'bandpass', fs=SR, output='sos'), n) * np.exp(-((t - c) / .085) ** 2)
    add('rise', y, -6)
    t = T(.36); f = 60 + 52 * np.exp(-t / .02); ph = np.cumsum(f) / SR * 2 * np.pi; h1 = np.sin(ph) * np.exp(-t / .055); y = h1.copy(); k = int(.19 * SR); y[k:] += h1[:-k] * .7; add('heart', flt(y, 'lowpass', 180), -3)
    t = T(.55); y = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / .12) * a for f, a in ((392, 1), (587, .7), (784, .5))); add('ready', y * np.minimum(t / .004, 1), -9)
def loopify(x, L, xf):                  # 앞뒤를 겹쳐 이음새 없는 주기 신호로
    n, m = int(L * SR), int(xf * SR); y = x[:n + m].copy(); w = np.sin(np.linspace(0, np.pi / 2, m)); w = w[:, None] if y.ndim > 1 else w; y[:m] = y[:m] * w + y[n:n + m] * w[::-1]; return y[:n]
def ambience():
    a = load('380687', ss=8, t=40, ch=2); b = load('234315', ss=4, t=40, ch=2); c = load('714265', ss=20, t=40, ch=2); n = min(len(a), len(b), len(c)); r = lambda x: x / (np.sqrt((x ** 2).mean()) + 1e-9); y = r(flt(a, 'highpass', 90))[:n] * .55 + r(flt(b, 'highpass', 350))[:n] * .50 + r(flt(c, 'highpass', 120))[:n] * .42; park = loopify(y, 30, 4)
    n = int(27 * SR); w = rng.normal(size=(n, 2)); hv = flt(flt(w, 'lowpass', 420, 1), 'highpass', 50); t = np.arange(n) / SR; hum = sum(np.sin(2 * np.pi * f * t + p) * a for f, a, p in ((60, .30, 0), (120, .55, 1), (180, .12, 2), (240, .20, .5), (360, .07, 1.2)))[:, None]; g = load('381411', ss=8, t=27, ch=2)[:n]; g = flt(flt(np.pad(g, ((0, n - len(g)), (0, 0))), 'lowpass', 850), 'highpass', 140); gym = loopify(r(hv) * .62 + hum * .10 + r(g) * .34, 23, 3.5)
    return {'park': norm(comp(norm(park, -4)), -7), 'gym': norm(comp(norm(gym, -4)), -9)}
def music():                            # 88박자 붐뱁: 일렉트릭 피아노, 베이스, 킥·스네어·하이햇
    bpm = 88; bt = 60 / bpm; bars = 8; n = int(bars * 4 * bt * SR); L = np.zeros((n, 2)); D = np.zeros((n, 2)); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    def put(B, y, t, g=1, pan=0):
        i = int(t * SR) % n; y = y * g; k = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414; idx = (i + np.arange(len(y))) % n; np.add.at(B, idx, y[:, None] * k)
    def ep(m, d, v): t = T(d + .7); f = hz(m); e = np.exp(-t / 1.5) * np.where(t > d, np.exp(-(t - d) / .16), 1) * np.minimum(t / .003, 1); md = np.sin(2 * np.pi * f * t) * (1.3 * v) * np.exp(-t / .7); tine = np.sin(2 * np.pi * f * 14 * t) * np.exp(-t / .055) * .25 * v; return (np.sin(2 * np.pi * f * t + md) + tine * .5 + .25 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t / .4)) * e * v
    def bass(m, d, v): t = T(d + .08); f = hz(m); e = np.minimum(t / .006, 1) * np.where(t > d, np.exp(-(t - d) / .03), 1) * np.exp(-t / 1.4); return np.tanh((np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t)) * 1.4) * e * v
    kick = (lambda t: np.tanh(np.sin(2 * np.pi * np.cumsum(46 + 110 * np.exp(-t / .028)) / SR) * np.exp(-t / .16) * 1.7) + flt(rng.normal(size=len(t)), 'highpass', 1800) * np.exp(-t / .004) * .15)(T(.42)); sn = (lambda t: (np.sin(2 * np.pi * 188 * t) * np.exp(-t / .07) * .6 + flt(rng.normal(size=len(t)), 'bandpass', [900, 7800]) * np.exp(-t / .095) * 1.1))(T(.36)); hat = lambda d: flt(rng.normal(size=int(.2 * SR)), 'highpass', 7600) * np.exp(-T(.2) / d)
    ch = [(38, (57, 60, 64, 65, 69)), (43, (55, 59, 62, 65, 69)), (36, (55, 59, 62, 64, 67)), (45, (55, 60, 61, 64, 69)), (38, (57, 60, 64, 65, 72)), (43, (56, 59, 63, 65, 68)), (36, (55, 58, 62, 64, 69)), (45, (55, 61, 64, 67, 70))]
    sw = lambda s: (s // 2) * bt / 2 + (s % 2) * bt / 4 * 1.17
    for b, (rt, nt) in enumerate(ch):
        t0 = b * 4 * bt
        for st, d, v in ((0, 1.3, .30), (7, .5, .20), (10, 1.2, .24)):
            for i, m in enumerate(nt): put(L, ep(m, d * bt, v * rng.uniform(.85, 1.1)), t0 + sw(st) + i * .009, .55, -.35 + .17 * i)
        for st, m, d, v in ((0, rt, .9, .95), (6, rt, .3, .6), (7, rt + 12, .22, .45), (10, rt + 7, .8, .75), (14, rt + (5 if b % 2 else 10), .4, .6)): put(D, bass(m, d * bt, v), t0 + sw(st), .42)
        for st, v in ((0, 1), (3, .35) if b % 2 else (5, .5), (10, .85)): put(D, kick, t0 + sw(st), v * .85)
        for st, v in ((4, .8), (12, .85)) + (((15, .25),) if b % 4 == 3 else ()): put(D, sn, t0 + sw(st) + .008, v * .42, .05)
        for st in range(16): put(D, hat(.018 if st % 4 != 2 else .055), t0 + sw(st), (.22 if st % 2 == 0 else .12) * rng.uniform(.8, 1.15), .3)
    mel = [(0, 76, 1), (3, 72, .6), (6, 74, 1.4), (17, 71, .5), (19, 69, 1.5), (32, 72, 1), (35, 74, .6), (38, 67, 1.6), (50, 69, .6), (52, 73, 1.6), (66, 77, .7), (69, 76, .6), (72, 72, 1.6), (84, 75, 1.2), (96, 74, .8), (99, 72, .6), (102, 70, 1.4), (114, 76, .5), (117, 73, 1.5)]
    for st, m, d in mel: t = T(d * bt + .5); f = hz(m); e = np.minimum(t / .02, 1) * np.exp(-t / .7); y = (np.sin(2 * np.pi * f * t + .35 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(t / .3, 1)) + .3 * np.sin(4 * np.pi * f * t) * np.exp(-t / .2)) * e; put(L, y, st // 16 * 4 * bt + sw(st % 16), .10, .25)
    ir = rng.normal(size=(int(1.6 * SR), 2)) * np.exp(-T(1.6) / .42)[:, None]; ir = flt(flt(ir, 'lowpass', 4200), 'highpass', 250); wet = fftconvolve(np.vstack([L, L]), ir, axes=0)[n:2 * n]; wet /= np.abs(wet).max() + 1e-9; vin = flt(rng.normal(size=(n, 2)), 'bandpass', [900, 6000]) * .006; cr = np.zeros((n, 2)); k = rng.integers(0, n, 90); cr[k, rng.integers(0, 2, 90)] = rng.uniform(-.16, .16, 90)
    y = flt(L, 'lowpass', 5200) + wet * .22 + D + vin + flt(cr, 'lowpass', 5000); y = np.tanh(y * .95); return norm(y, -3)
def mp3(x, name, br, pad=.5):
    if pad: x = np.concatenate([x, x[:int(pad * SR)]])
    x = np.clip(x, -1, 1); ch = 1 if x.ndim == 1 else 2; p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libmp3lame', '-b:a', br, OUT + name], input=x.astype(np.float32).tobytes(), capture_output=True); assert p.returncode == 0, p.stderr; return os.path.getsize(OUT + name) // 1024
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); what = sys.argv[1:] or ['fx', 'amb', 'music']
    if 'fx' in what:
        build(); t = .5; buf = [np.zeros(int(.5 * SR))]; k = int(.05 * SR); buf[0][k:k + 40] = np.sin(np.arange(40) * .3) * .9; M = {}
        for n, L in S.items():
            M[n] = []
            for y in L: M[n].append([round(t, 4), round(len(y) / SR, 4)]); g = np.zeros(int(.06 * SR)); buf += [y, g]; t += (len(y) + len(g)) / SR
        x = np.concatenate(buf); print('효과음', {k: len(v) for k, v in S.items()}, f'{t:.1f}초', mp3(x, 'fx.mp3', '112k', 0), 'KB'); json.dump(M, open(OUT + 'fx.json', 'w'), separators=(',', ':'))
    if 'amb' in what:
        for n, y in ambience().items(): print(n, f'{len(y)/SR:.1f}초', mp3(y, n + '.mp3', '80k'), 'KB')
    if 'music' in what: y = music(); print('음악', f'{len(y)/SR:.2f}초', mp3(y, 'menu.mp3', '112k'), 'KB')
