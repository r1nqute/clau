"""MakeHuman/MPFB CC0 기본 몸체를 numpy로 변형해 선수 체형을 만든다.
단위는 m, Y가 위, +Z가 앞(three.js와 같다)."""
import gzip, json, os, re
import numpy as np

DATA = os.environ.get('MHDATA', '/tmp/claude-0/s/574339563654/scratchpad/work/mhdata')
FACEUNITS = os.environ.get('MHFACE', os.path.join(os.path.dirname(DATA), '../src/mh/x/faceunits01/targets/faceunits'))
_cache = {}

def base():
    if 'base' in _cache: return _cache['base']
    V, VT, F, FT, G, g = [], [], [], [], [], None
    for l in open(f'{DATA}/3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f':
            c = [q.split('/') for q in p[1:]]
            F.append([int(q[0]) - 1 for q in c]); FT.append([int(q[1]) - 1 for q in c]); G.append(g)
    b = dict(v=np.array(V), vt=np.array(VT), f=np.array(F), ft=np.array(FT), g=np.array(G))
    b['groups'] = json.load(open(f'{DATA}/mesh_metadata/basemesh_vertex_groups.json'))
    _cache['base'] = b
    return b

def target(name):
    """name 예: arms/l-upperarm-muscle-incr  -> (idx, delta)"""
    if name in _cache: return _cache[name]
    p = f'{DATA}/targets/{name}.target.gz'
    if name.startswith('faceunits/'): t = open(f'{FACEUNITS}/{name[10:]}.target').read()
    else: t = gzip.open(p, 'rt').read()
    I, D = [], []
    for l in t.splitlines():
        q = l.split()
        if len(q) == 4 and not l.startswith('#'): I.append(int(q[0])); D.append([float(x) for x in q[1:]])
    r = (np.array(I, int), np.array(D, float).reshape(-1, 3))
    _cache[name] = r
    return r

def macro(muscle=.5, weight=.5, height=.5, prop=.5, race=(1, 0, 0)):
    """남성·청년 기준 매크로 조합"""
    seg = lambda x, a, m, b: [(n, w) for n, w in ((a, 1 - 2 * x), (m, 1 - abs(2 * x - 1)), (b, 2 * x - 1)) if w > 1e-6]
    M = seg(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle'); W = seg(weight, 'minweight', 'averageweight', 'maxweight')
    H = seg(height, 'minheight', None, 'maxheight'); P = seg(prop, 'uncommonproportions', None, 'idealproportions')
    out = {}
    for n, w in zip(('african', 'asian', 'caucasian'), race):
        if w > 0: out[f'macrodetails/{n}-male-young'] = w
    for m, wm in M:
        for w, ww in W:
            out[f'macrodetails/universal-male-young-{m}-{w}'] = wm * ww
            for h, wh in H:
                if h: out[f'macrodetails/height/male-young-{m}-{w}-{h}'] = wm * ww * wh
            for p, wp in P:
                if p: out[f'macrodetails/proportions/male-young-{m}-{w}-{p}'] = wm * ww * wp
    return out

def morph(targets):
    v = base()['v'].copy()
    for n, w in targets.items():
        names = [n] if not n.startswith('*') else []
        if '/l-' in n: names = [n, n.replace('/l-', '/r-')]   # 왼쪽만 적으면 오른쪽도 같이
        for k in names:
            i, d = target(k); v[i] += d * w
    return v * 0.1

def cube(v, name):
    r = base()['groups'][name]; idx = np.concatenate([np.arange(a, b + 1) for a, b in r]); return v[idx].mean(0)

def rig(v):
    r = json.load(open(f'{DATA}/rigs/standard/rig.default_no_toes.json')); r = r.get('bones', r)
    B = {}
    for n, b in r.items():
        e = {}
        for k in ('head', 'tail'):
            s = b[k]; st = s['strategy']
            e[k] = cube(v, s['cube_name']) if st == 'CUBE' else v[s['vertex_index']] if st == 'VERTEX' else v[s['vertex_indices']].mean(0)
        B[n] = dict(parent=b['parent'], **e)
    return B

# ---- 게임용 뼈대: 원본 163개 뼈를 76개로 줄인다 -------------------------------------------------
def reduced_name(n):
    if n.startswith(('levator', 'special01', 'special03', 'special05', 'special06', 'temporalis', 'risorius', 'oculi', 'orbicularis', 'oris03', 'oris04', 'oris05')) or n == 'oris06': return 'head'
    if n.startswith(('special04', 'oris01', 'oris02', 'oris06.', 'oris07', 'tongue')): return 'jaw'
    if n.startswith('breast'): return 'spine02'
    m = re.match(r'toe\d-\d\.(L|R)', n)
    if m: return f'toe1-1.{m[1]}'
    return n

BONES = ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'head', 'jaw', 'eye.L', 'eye.R']
for _s in 'LR':
    BONES += [f'{b}.{_s}' for b in ('clavicle', 'shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist',
              'metacarpal1', 'metacarpal2', 'metacarpal3', 'metacarpal4')]
    BONES += [f'finger{i}-{j}.{_s}' for i in range(1, 6) for j in range(1, 4)]
    BONES += [f'{b}.{_s}' for b in ('pelvis', 'upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02', 'foot', 'toe1-1')]
PARENT = {'eye.L': 'head', 'eye.R': 'head', 'jaw': 'head'}

def weights():
    """(19158, len(BONES)) 가중치 행렬"""
    if 'w' in _cache: return _cache['w']
    W = np.zeros((19158, len(BONES)), np.float32); ix = {b: i for i, b in enumerate(BONES)}
    for n, l in json.load(open(f'{DATA}/rigs/standard/weights.default.json'))['weights'].items():
        if not l: continue
        a = np.array(l); W[a[:, 0].astype(int), ix[reduced_name(n)]] += a[:, 1]
    s = W.sum(1, keepdims=True); W = np.divide(W, s, out=W, where=s > 0)
    _cache['w'] = W
    return W

def body_faces(kind='body'):
    b = base(); return np.where(b['g'] == kind)[0]

def height(v):
    i = np.unique(base()['f'][body_faces()]); return v[i, 1].max() - v[i, 1].min(), v[i, 1].min()

def fit_height(targets, h):
    """키(신발 벗은 m)에 맞춰 전체 비율을 살짝 보정. 매크로 키가 닿지 않는 부분만 균일 확대한다."""
    v = morph(targets); hh, _ = height(v); return v * (h / hh), h / hh
