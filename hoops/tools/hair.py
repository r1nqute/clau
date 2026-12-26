"""머리카락: 두피 껍질(길이·밀도·결 방향)과 긴 머리 다발(리본). hair.py <선수> <출력 폴더>"""
import sys, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
import chartex as CT, face as FC, bake_cloth as BC
from pack import Pack
from scipy.spatial import cKDTree
SP = CT.SP; ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def region():
    """머리 UV에서 머리털이 나는 자리: 어두운 피부 원본 텍스처의 두피 그림에서 뽑아 네 명이 함께 쓴다"""
    a = CT.L(CT.rgb(f'{SP}/work/face/dribbler_alb.png')/255.).mean(-1).astype(np.float32); t = np.load(f'{SP}/work/face/dribbler_tone.npy').mean(); a = cv2.GaussianBlur(a, (0, 0), 9)/t; m = 1-ss(.34, .80, a); n, lb, st, _ = cv2.connectedComponentsWithStats((m > .35).astype(np.uint8)); big = 1+np.argmax(st[1:, 4]); g = cv2.GaussianBlur(cv2.dilate((lb == big).astype(np.float32), np.ones((25, 25))), (0, 0), 5); return cv2.resize(m*np.clip(g, 0, 1), (1024, 1024), interpolation=cv2.INTER_AREA)
def samp(img, uv): h, w = img.shape[:2]; return cv2.remap(img.astype(np.float32), (uv[:, 0]*w-.5).astype(np.float32)[None], (uv[:, 1]*h-.5).astype(np.float32)[None], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[0]
def smooth3(x, T, it):
    e = BC.edges(T); y = x.copy(); c = np.zeros(len(x)); np.add.at(c, e.ravel(), 1)
    for _ in range(it): s = np.zeros_like(y); np.add.at(s, e[:, 0], y[e[:, 1]]); np.add.at(s, e[:, 1], y[e[:, 0]]); y = .5*y+.5*s/np.maximum(c, 1).reshape((-1,)+(1,)*(y.ndim-1))
    return y
def build(who, out):
    pk, me = CT.packed(who); p, uv, T = pk['head.p'], pk['head.uv'], pk['head.i'].reshape(-1, 3).astype(int); n = pk['head.n'][:, :3]/127.; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6); eye = np.array(me['eye']['c']); ec = eye.mean(0); top = p[:, 1].max(); q = p-ec; H = top-ec[1]; rng = np.random.default_rng(7)
    R = samp(region(), uv); ear = np.abs(q[:, 0]) > .058; R = R*ss(-.045, -.005, q[:, 1]+.02*(q[:, 2] < -.05)); bk = q[:, 2] < -.02; R = np.where(bk, np.maximum(R*0, samp(region(), uv))*ss(-.092, -.012, q[:, 1]), R)
    isear = (np.abs(q[:, 0]) > np.percentile(np.abs(q[:, 0]), 99.2)*.93) & (q[:, 1] < .03) & (q[:, 1] > -.06); R[isear] = 0
    up = ss(.15, .85, q[:, 1]/H+.10*np.clip(-q[:, 2]/.12, 0, 1)); L = np.zeros(len(p)); D = R.copy(); F = np.zeros_like(p); back = np.array([0, -.75, -.5]); tn = lambda d: (lambda g: g/np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6))(d-n*(d*n).sum(1, keepdims=True))
    alb = CT.L(CT.rgb(f'{SP}/work/face/{who}_alb.png')/255.).mean(-1); tone = np.load(f'{SP}/work/face/{who}_tone.npy').mean(); dark = 1-ss(.45, .85, cv2.resize(cv2.GaussianBlur((alb/tone).astype(np.float32), (0, 0), 6), (1024, 1024), interpolation=cv2.INTER_AREA)); B = samp(dark, uv)*(q[:, 1] < -.040)*(q[:, 2] > -.075)*ss(-.20, -.165, q[:, 1]+.0*q[:, 2]); mouth = q-[0, -.068, .02]; lip = (np.abs(q[:, 0]) < .030) & (np.abs(q[:, 1]+.0665) < .0105) & (q[:, 2] > 0); B[lip] = 0
    if who == 'dribbler': L = .0012+.0105*ss(.02, .62, up)*R; F = tn(np.tile([0., -.4, -.6], (len(p), 1)))*.15; B *= .7; Lb = .0032
    elif who == 'dunker': L = .0010+.0156*ss(.05, .72, up)*R; F = n*0; Lb = .0050
    elif who == 'blocker': L = np.full(len(p), .0026); F = tn(np.tile(back, (len(p), 1)))*.45; Lb = .0046; D = R*.92
    else: L = (.0030+.0095*ss(.05, .55, up))*(.35+.65*R); F = tn(np.tile(back, (len(p), 1))*[1, 1, 1]+np.array([0, 0, .9])*ss(.5, .9, up)[:, None])*.75; B *= .25; Lb = .0012
    face_ = (q[:, 2] > -.035) & (q[:, 1] < .030) & (np.abs(q[:, 0]) < .062); D[face_] = 0; use = np.maximum(D, 0); bd = (B > .12) & (use < .3); L = np.where(bd, Lb*(.5+.5*B), L); D = np.where(bd, B, use); F = np.where(bd[:, None], tn(np.tile([0, -1., .15], (len(p), 1)))*.7, F); D = smooth3(D, T, 1); L = smooth3(L, T, 2)
    if who == 'shooter': D = np.where(bd, 0, D)
    t = (D[T].max(1) > .05); idx = T[t]; k = Pack(); k.add('l', np.round(np.clip(L/.03, 0, 1)*255).astype(np.uint8)); k.add('d', np.round(np.clip(D, 0, 1)*255).astype(np.uint8)); k.add('f', np.round(np.c_[np.clip(F, -1, 1), np.zeros(len(F))]*127).astype(np.int8)); k.add('i', idx.astype(np.uint16)); k.add('b', (bd*255).astype(np.uint8)); print(who, '껍질 삼각형', len(idx), '최대 길이(mm)', round(L[D > .1].max()*1000, 1))
    if who == 'shooter': ribbons(k, p, n, uv, T, q, up, R, H, ec, rng)
    k.meta = dict(who=who); sz = k.save(f'{out}/{who}_hair.png'); print(who, sz//1024, 'KB')
def ribbons(k, p, n, uv, T, q, up, R, H, ec, rng):
    """윗머리: 두피 위 점에서 자란 다발. 앞으로 빗어 옆으로 살짝 넘긴 짧은 머리"""
    w = (up*R); tw = w[T].mean(1)*(w[T].min(1) > .28); a = np.linalg.norm(np.cross(p[T[:, 1]]-p[T[:, 0]], p[T[:, 2]]-p[T[:, 0]]), axis=1)*tw; N = 1500; ti = rng.choice(len(T), N*3, p=a/a.sum()); r1, r2 = rng.random(N*3), rng.random(N*3); s = np.sqrt(r1); bc = np.stack([1-s, s*(1-r2), s*r2], 1); P0 = np.einsum('nk,nkc->nc', bc, p[T[ti]]); N0 = np.einsum('nk,nkc->nc', bc, n[T[ti]]); W0 = np.einsum('nk,nk->n', bc, w[T[ti]])
    keep = []; tr = cKDTree(P0); used = np.zeros(len(P0), bool)
    for i in range(len(P0)):      # 고르게 뿌리기
        if used[i]: continue
        keep.append(i); used[tr.query_ball_point(P0[i], .0021)] = True
        if len(keep) >= N: break
    P0, N0, W0 = P0[keep], N0[keep], W0[keep]; N0 /= np.linalg.norm(N0, axis=1, keepdims=True); m = len(P0); tree = cKDTree(p); q0 = P0-ec; cl = cKDTree(P0[:: 9]); ci = cl.query(P0)[1]; cr = rng.random((len(P0[::9]), 6)); SEG = 7; Pt = np.zeros((m, SEG+1, 3)); Pt[:, 0] = P0-N0*.0015
    part = .012; side = np.tanh((q0[:, 0]-part)/.02); fr = ss(-.06, .055, q0[:, 2])                             # 앞쪽일수록 앞으로 빗는다
    comb = np.stack([.20*side*(1-.35*fr)+.30*(cr[ci, 0]-.5), np.full(m, .10), .35+.75*fr+.4*(cr[ci, 1]-.5)-.9*(1-fr)*(q0[:, 2] < -.055)], 1); comb /= np.linalg.norm(comb, axis=1, keepdims=True); LEN = (.023+.021*fr*ss(.2, .8, up_of(q0, H)))*(.62+.55*cr[ci, 2])*(.85+.3*rng.random(m))*np.clip(.35+W0*.75, 0, 1); lift = .62+.62*cr[ci, 3]; d = N0*lift[:, None]+comb*.75+rng.normal(0, .10, (m, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
    for j in range(SEG):
        t = (j+1)/SEG; dd = d*(1-t*.74)+comb*(t*1.05)+np.array([0, -1, 0])*t*t*.80+(cr[ci][:, 3:6]-.5)*.38*t; dd /= np.linalg.norm(dd, axis=1, keepdims=True); x = Pt[:, j]+dd*(LEN/SEG)[:, None]; di, ii = tree.query(x); h = ((x-p[ii])*n[ii]).sum(1); mn = .0025+.0060*np.minimum(t*2, 1)*(.4+.8*rng.random(m)); x = x+n[ii]*np.clip(mn-h, 0, .03)[:, None]; Pt[:, j+1] = x
    Tn = np.gradient(Pt, axis=1); Tn /= np.maximum(np.linalg.norm(Tn, axis=2, keepdims=True), 1e-9); up_ = np.repeat(N0[:, None], SEG+1, 1); ii = tree.query(Pt.reshape(-1, 3))[1]; up_ = n[ii].reshape(m, SEG+1, 3); up_ = up_*.8+rng.normal(0, .35, (m, 1, 3)); S = np.cross(Tn, up_); S /= np.maximum(np.linalg.norm(S, axis=2, keepdims=True), 1e-9); wd = (.0030+.0022*rng.random(m))[:, None, None]*(1-.55*np.linspace(0, 1, SEG+1)[None, :, None]**2); A, B = Pt-S*wd, Pt+S*wd; V = np.stack([A, B], 2).reshape(-1, 3); Nn = np.cross(S, Tn); Nn *= np.sign((Nn*n[ii].reshape(m, SEG+1, 3)).sum(2, keepdims=True)); Nn = Nn*.45+n[ii].reshape(m, SEG+1, 3)*.55; Nn = np.repeat(Nn[:, :, None], 2, 2).reshape(-1, 3); Nn /= np.linalg.norm(Nn, axis=1, keepdims=True); Tg = np.repeat(Tn[:, :, None], 2, 2).reshape(-1, 3); lane = rng.integers(0, 8, m); U = np.zeros((m, SEG+1, 2, 2)); U[..., 0, 0] = lane[:, None]/8+.004; U[..., 1, 0] = (lane[:, None]+1)/8-.004; U[..., 1] = np.linspace(0, 1, SEG+1)[None, :, None]; sh = np.repeat((.65+.7*rng.random(m))[:, None], (SEG+1)*2, 1).ravel()
    b = np.arange(m)[:, None]*(SEG+1)*2; j = np.arange(SEG)[None]*2; I = np.stack([b+j, b+j+1, b+j+2, b+j+1, b+j+3, b+j+2], -1).reshape(-1, 3); h0 = ((V-p[tree.query(V)[1]])*n[tree.query(V)[1]]).sum(1); k.quant('r.p', V, 16); k.add('r.n', np.round(np.c_[Nn, np.zeros(len(Nn))]*127).astype(np.int8)); k.add('r.t', np.round(np.c_[Tg, np.zeros(len(Tg))]*127).astype(np.int8)); k.quant('r.uv', U.reshape(-1, 2), 16, (0, 0), (1, 1)); k.add('r.s', np.round(np.clip(sh/1.5, 0, 1)*255).astype(np.uint8)); k.add('r.h', np.round(np.clip(h0/.03, 0, 1)*255).astype(np.uint8)); k.add('r.i', I.astype(np.uint16)); print('다발', m, '정점', len(V), '높이(mm)', np.percentile(h0*1000, [50, 95]).round(1))
def up_of(q0, H): return ss(.15, .85, q0[:, 1]/H+.10*np.clip(-q0[:, 2]/.12, 0, 1))
def strands(out):
    """다발 텍스처: 가로 8칸, 칸마다 가는 머리카락 여러 가닥"""
    W, Hh = 512, 256; rng = np.random.default_rng(3); a = np.zeros((Hh*2, W*2), np.float32); g = np.zeros_like(a)
    for lane in range(8):
        x0 = lane*128
        for _ in range(26):
            c = x0+64+rng.normal(0, 21); w = rng.uniform(1.6, 3.2); end = rng.uniform(.55, 1.0); am = rng.uniform(0, 9); f = rng.uniform(.5, 1.6); ph = rng.uniform(0, 6.3); conv = rng.uniform(.25, .75); y = np.arange(Hh*2)/(Hh*2); xc = x0+64+(c-x0-64)*(1-conv*y**1.5)+am*np.sin(y*f*6.28+ph)*y; b = rng.uniform(.55, 1.)
            xx = np.arange(max(0, x0+2), x0+126); wv = w*np.clip((end-y)/.18, 0, 1)**.6; m = np.clip(wv[:, None]-np.abs(xx[None]-xc[:, None])+.5, 0, 1); r = a[:, xx]; g[:, xx] = g[:, xx]*(1-m)+b*m; a[:, xx] = np.maximum(r, m)
    im = np.stack([a, g, a*0], -1); im = cv2.resize(im, (W, Hh), interpolation=cv2.INTER_AREA); CT.save(f'{out}/strand.webp', im, 92)
if __name__ == '__main__': build(sys.argv[1], sys.argv[2]) if len(sys.argv) > 2 else strands(sys.argv[1])
