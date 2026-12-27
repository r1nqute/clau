"""공원 모델. 게임 좌표(m). 코트판 x ±10.5, z -3.5..31.5, 둘레는 철망 울타리와 잔디밭."""
import numpy as np, sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from geo import A, Geo, norm
import hoop
SP = '/tmp/claude-0/s/574339563654/scratchpad'; X0, X1, Z0, Z1 = -10.5, 10.5, -3.5, 31.5
SUN = (-.55, .2718, -.80); SUNE = 7.0; PASSES = 'ab'; LMDENS = 28.; LMRES = 1024; MASK = (-12., -5., 28., 45.); LAWN = (-45., -31., 90., 90.)      # 해가림 그림: x0, z0, 폭, 길이
SKIP2 = ('fence', 'sign'); SUNPI = float(np.dot([7.413, 6.837, 3.528], [.2126, .7152, .0722])/np.pi); FLIPV = ('rock', 'wood', 'trash', 'lampiron', 'lampglass')
COLORS = dict(floor=(.085, .115, .125), curb=(.33, .32, .30), ground=(.17, .135, .065), stone=(.33, .30, .26), stonecap=(.38, .355, .32), paver=(.30, .285, .26), post=(.36, .37, .37), hoopsteel=(.09, .10, .11), steel=(.3, .3, .3), alu=(.55, .55, .55), padhoop=(.03, .035, .045), padpole=(.03, .035, .045), rim=(.62, .09, .02), wood=(.23, .13, .065), iron=(.04, .042, .045), lampiron=(.035, .04, .04), lampglass=(.7, .7, .68), rock=(.30, .27, .23), trash=(.10, .16, .13), trashrust=(.12, .07, .045), plastw=(.7, .7, .68), bottleb=(.03, .16, .40), bottlec=(.5, .10, .05), towel=(.72, .72, .70), bag=(.05, .055, .06), rubber=(.03, .03, .03), steelk=(.035, .035, .037), signback=(.05, .055, .06), mortar=(.12, .115, .105))
# 나무: 자리, 배율, 방향
TREES = [(-15.5, -8.5, 1.75, .4), (-22., 1.5, 2.0, 2.1), (-4.5, -13.5, 1.65, 3.6), (7.5, -11.5, 1.5, 5.0), (15.5, -5.5, 1.7, 1.2), (17.5, 6.5, 1.8, 2.9), (16.0, 19.5, 1.6, 4.2), (-16., 17., 1.7, 5.6), (-15., 30.5, 1.55, .9), (-3.5, 38., 1.8, 3.1), (9.5, 37.5, 1.6, 1.9), (-29., -12., 2.2, 4.7)]
def sky(s):
    import parktree as PT; PT.world(s.bpy, s.sc)
def sunlamp(s):
    import parktree as PT; return PT.sun(s.bpy, s.sc)
def lights(s): sky(s); sunlamp(s)
def extra(s):
    """굽기용: 나무와 잔디밭"""
    import parktree as PT; bpy = s.bpy; s.trees, _ = PT.add_trees(bpy, s.sc); hx, hz = (X0-.16, X1+.16), (Z0-.16, Z1+.16); me = bpy.data.meshes.new('ground'); R = 85.; V = [(-R, -R), (R, -R), (R, R+14), (-R, R+14), (hx[0], hz[0]), (hx[1], hz[0]), (hx[1], hz[1]), (hx[0], hz[1])]; me.from_pydata([(x, -z, -.02) for x, z in V], [], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); me.materials.append(s.mat('ground')); s.ground = bpy.data.objects.new('ground', me); s.sc.collection.objects.link(s.ground)
def mask(s, smp):
    """바닥에 떨어지는 햇빛(0~1). court: 코트 위(해 쪽 물체만, 선수에게도 쓴다), lawn: 잔디밭까지 넓게"""
    import time; bpy = s.bpy; s.lm.hide_render = True; s.ground.hide_render = True; s.vc.hide_render = True; keep = []
    for q in s.g.parts:
        c = q['p'].mean(0); t = q['tag'] or ''
        if q['mat'] in ('stone', 'stonecap', 'mortar', 'rock', 'fence', 'sign', 'floor', 'curb', 'board', 'boardback', 'bottleb', 'bottlec', 'plastw', 'bag', 'towel') or c[0] > 10.3 or c[2] > 31.2: continue
        keep.append(q)
    occ = s.obj('occ', keep); S = norm(A(*SUN)); c = s.sc.cycles; c.samples = smp; c.use_adaptive_sampling = False; bk = s.sc.render.bake; bk.use_pass_color = False; bk.margin = 0; bk.target = 'IMAGE_TEXTURES'
    for nm, (x0, z0, w, l), W, L in (('court', MASK, 2048, 3072), ('lawn', LAWN, 1536, 1536)):
        occ.hide_render = nm != 'court'; s.vc.hide_render = nm == 'court'; me = bpy.data.meshes.new('mask'); me.from_pydata([(x0, -(z0+l), .004), (x0+w, -(z0+l), .004), (x0+w, -z0, .004), (x0, -z0, .004)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='lm'); u.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); m = bpy.data.materials.new('mask'); m.use_nodes = True; me.materials.append(m); o = bpy.data.objects.new('mask', me); s.sc.collection.objects.link(o); im = bpy.data.images.new('mk', W, L, float_buffer=True); n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; t = time.time(); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT'}); a = np.empty(W*L*4, np.float32); im.pixels.foreach_get(a); a = a.reshape(L, W, 4)[..., 0]/(7.413*S[1]/np.pi); np.save(f'{SP}/work/bake/park_{nm}.npy', a.astype(np.float16)); print('해가림', nm, a.mean().round(3), a.max().round(3), round(time.time()-t), 's', flush=True); bpy.data.objects.remove(o)      # 아래 행 = z가 큰 쪽
def gltf(n, nodes=None):
    d = f'{SP}/src/ph/model/{n}'; g = json.load(open(f'{d}/{n}.gltf')); B = open(f'{d}/{g["buffers"][0]["uri"]}', 'rb').read(); T = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def acc(i): a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0)+a.get('byteOffset', 0); k = K[a['type']]; dt = T[a['componentType']]; st = v.get('byteStride') or np.dtype(dt).itemsize*k; return (np.frombuffer(B, dt, a['count']*k, o) if st == np.dtype(dt).itemsize*k else np.stack([np.frombuffer(B, dt, k, o+st*j) for j in range(a['count'])]).ravel()).reshape(-1, k)
    out = []
    for q in g['nodes']:
        if 'mesh' not in q or (nodes and q['name'] not in nodes): continue
        tr = np.array(q.get('translation', [0, 0, 0]), float); sc = np.array(q.get('scale', [1, 1, 1]), float); x, y, z, w = q.get('rotation', [0, 0, 0, 1]); R = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
        for p in g['meshes'][q['mesh']]['primitives']: a = p['attributes']; out.append(dict(name=q['name'], mat=g['materials'][p['material']]['name'], p=acc(a['POSITION'])*sc@R.T+tr, n=acc(a['NORMAL'])@R.T, uv=acc(a['TEXCOORD_0']).astype(float), t=acc(p['indices']).reshape(-1, 3).astype(int)))
    return out
def simplify(p, n, uv, t, target):
    """꼭짓점 군집으로 줄이기(바위용)"""
    h = (np.ptp(p, 0).prod()/target)**(1/3)*.62
    for _ in range(30):
        k = np.floor(p/h).astype(int); key = k[:, 0]*73856093 ^ k[:, 1]*19349663 ^ k[:, 2]*83492791; sg = (np.floor(uv*2.5).astype(int)*[1, 7]).sum(1); _, inv = np.unique(np.stack([key, sg], 1), axis=0, return_inverse=True); inv = inv.ravel(); T = inv[t]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; T = np.unique(np.sort(T, 1), axis=0, return_index=True)[1]
        if len(T) <= target: break
        h *= 1.08
    m = inv.max()+1; c = np.bincount(inv, minlength=m).astype(float)[:, None]; f = lambda a: np.stack([np.bincount(inv, a[:, j], m) for j in range(a.shape[1])], 1)/c; Tt = inv[t]; Tt = Tt[(Tt[:, 0] != Tt[:, 1]) & (Tt[:, 1] != Tt[:, 2]) & (Tt[:, 0] != Tt[:, 2])]; _, ix = np.unique(np.sort(Tt, 1), axis=0, return_index=True); return f(p), norm(f(n)), f(uv), Tt[ix]
def decimate(name, q, ratio):
    """Blender로 면 수를 줄인다(UV 유지). 결과는 작업 폴더에 저장해 두고 다시 쓴다"""
    f = f'{SP}/work/bake/dec_{name}.npz'
    if not os.path.exists(f):
        import bpy; me = bpy.data.meshes.new('d'); me.from_pydata(q['p'].tolist(), [], q['t'].tolist()); l = me.uv_layers.new(name='uv'); l.data.foreach_set('uv', q['uv'][q['t'].ravel()].astype(np.float32).ravel()); o = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(o)
        import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); b.to_mesh(me); b.free(); md = o.modifiers.new('d', 'DECIMATE'); md.ratio = ratio; ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = ev.to_mesh(); m.calc_loop_triangles(); P = np.array([v.co[:] for v in m.vertices]); N = np.array([v.normal[:] for v in m.vertices]); lt = np.array([t.loops[:] for t in m.loop_triangles]); vi = np.array([l.vertex_index for l in m.loops]); uv = np.array([d.uv[:] for d in m.uv_layers[0].data]); k = np.concatenate([vi[:, None], np.round(uv*4096)], 1); u, ix, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); np.savez(f, p=P[vi[ix]], n=N[vi[ix]], uv=uv[ix], t=inv[lt]); bpy.data.objects.remove(o)
    z = np.load(f); return z['p'], z['n'], z['uv'], z['t']
def noise3(p, seed=0):
    """값 잡음(3차원)"""
    r = np.random.default_rng(seed).random((32, 32, 32)); i = np.floor(p).astype(int); f = p-i; f = f*f*(3-2*f); o = 0
    for k in range(8): a, b, c = k & 1, k >> 1 & 1, k >> 2; w = (f[:, 0] if a else 1-f[:, 0])*(f[:, 1] if b else 1-f[:, 1])*(f[:, 2] if c else 1-f[:, 2]); o = o+w*r[(i[:, 0]+a) % 32, (i[:, 1]+b) % 32, (i[:, 2]+c) % 32]
    return o*2-1
def stone(g, lo, hi, mat, seed, r=.035, amp=.012, n=(7, 5, 5)):
    """쪼갠 돌: 모서리가 둥글고 면이 울퉁불퉁한 덩어리"""
    lo, hi = np.array(lo, float), np.array(hi, float); c, h = (lo+hi)/2, (hi-lo)/2; r = min(r, h.min()*.7); rng = np.random.default_rng(seed); tilt = rng.normal(0, .010, 3)
    for ax in range(3):
        for sg in (-1, 1):
            u, w = (ax+1) % 3, (ax+2) % 3; nu, nw = max(3, int(h[u]*2/.075)+2), max(3, int(h[w]*2/.075)+2); e = lambda k, H: np.r_[-H, -H+r*.45, np.linspace(-H+r, H-r, max(2, k-3)), H-r*.45, H]; a, b = np.meshgrid(e(nu, h[u]), e(nw, h[w])); s0 = a.shape; q = np.zeros((a.size, 3)); q[:, ax] = sg*h[ax]; q[:, u] = a.ravel(); q[:, w] = b.ravel(); core = np.clip(q, -(h-r), h-r); d = norm(q-core); p = core+d*r+c; f = p*[9, 9, 9]+seed*3.1; dis = noise3(p*5.3+seed, 1)*amp*1.2+noise3(p*13+seed, 2)*amp*.6; p = p+d*dis[:, None]; p[:, 1] += (p[:, 0]-c[0])*tilt[0]+(p[:, 2]-c[2])*tilt[2]; k = s0[1]; t = np.array([x for j in range(s0[0]-1) for i in range(k-1) for x in ((j*k+i, j*k+i+1, (j+1)*k+i+1), (j*k+i, (j+1)*k+i+1, (j+1)*k+i))]); t = t if sg > 0 else t[:, ::-1]
            P = p.reshape(*s0, 3); nr = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))*sg; nr = norm(nr.reshape(-1, 3)); ed = np.clip((np.abs(q-core).sum(1)-r)/(r*.5), 0, 1)[:, None]; nr = norm(nr*(1-ed)+d*ed); uv = np.stack([p[:, u], p[:, w]], 1) if ax != 0 else np.stack([p[:, 2], p[:, 1]], 1); g.add(p, nr, uv+seed*.37, t, mat, None, 'stone')
def build():
    g = Geo(); rng = np.random.default_rng(5)
    g.quad((X0, 0, Z1), (X1-X0, 0, 0), (0, 0, Z0-Z1), 'floor', 1, 1, dens=1., tag='floor')
    # 경계석: 콘크리트 턱
    for o, eu, L in (((X0-.16, 0, Z0-.16), (1, 0, 0), X1-X0+.32), ((X1+.16, 0, Z1+.16), (-1, 0, 0), X1-X0+.32), ((X1+.16, 0, Z0-.16), (0, 0, 1), Z1-Z0+.32), ((X0-.16, 0, Z1+.16), (0, 0, -1), Z1-Z0+.32)):
        eu = A(*eu); n = np.cross(eu, A(0, 1, 0)); k = int(L/1.0); s = L/k
        for i in range(k): a = A(*o)+eu*(i*s+.004); lo = a+A(0, -.12, 0); b = a+eu*(s-.008)+n*.15+A(0, .022+rng.normal(0, .0035), 0); g.rbox(np.minimum(lo, b), np.maximum(lo, b), .012, 'curb', seg=1)
    # 울타리: 기둥, 가로대(철망은 셰이더로)
    H = 3.2; xs = np.linspace(X0+.02, X1-.02, 8); zs = np.linspace(Z0+.02, Z1-.02, 12); f = lambda x, z: (g.tube([(x, -.05, z), (x, H*.5, z), (x, H+.03, z)], .030, 'post', 10), g.lathe([(0, .055), (.022, .045), (.036, .018), (.036, 0)], 'post', 10, o=(x, H+.03, z)))
    gate = lambda x, z: x > 9 and 22.9 < z < 26
    for x in xs: f(x, Z0+.02); f(x, Z1-.02)
    for z in zs[1:-1]: f(X0+.02, z); f(X1-.02, z)
    for y, r in ((H, .021), (.10, .012), (H*.5, .016)):
        for z in (Z0+.02, Z1-.02): g.tube([(x, y, z) for x in xs], r, 'post', 8)
        for x in (X0+.02, X1-.02): g.tube([(x, y, z) for z in zs], r, 'post', 8)
    for o, eu, L in (((X0, .02, Z0+.02), (1, 0, 0), X1-X0), ((X1, .02, Z1-.02), (-1, 0, 0), X1-X0), ((X1-.02, .02, Z0), (0, 0, 1), Z1-Z0), ((X0+.02, .02, Z1), (0, 0, -1), Z1-Z0)): g.quad(o, A(*eu)*L, (0, H-.02, 0), 'fence', lm=False, tag='fence'); g.parts[-1]['uv'] = np.array([[0, 0], [L, 0], [0, H-.02], [L, H-.02]], float)
    # 돌담(앉을 수 있는 높이): 오른쪽 옆줄 바깥
    xa, xb = 9.15, 9.72; z = -2.6; k = 0
    while z < 20.5:
        L = rng.uniform(.62, 1.15); y = .02
        for c in range(2): hh = .235; off = L*.0; stone(g, (xa+rng.uniform(-.012, .012), y, z+.006), (xb+rng.uniform(-.012, .012), y+hh-.008, z+L-.006), 'stone', 100+k, amp=.014); y += hh; k += 1
        z += L
    z2 = z; z = -2.66
    while z < z2: L = min(rng.uniform(1.0, 1.55), z2+.06-z); stone(g, (xa-.05, .487, z+.004), (xb+.05, .575, z+L-.004), 'stonecap', 400+k, r=.02, amp=.006); z += L; k += 1
    g.box((xa+.05, 0, -2.55), (xb-.05, .47, z2-.05), 'mortar', 'xXzZ', lm=False, div=.5)
    # 바위: 골대 뒤 양쪽 구석과 울타리 밖
    rk = gltf('boulder_01')[0]; P, N, U, T = decimate('boulder', rk, .085)
    for x, z, s, a, tx in ((8.35, -2.35, .92, .7, 0), (-9.35, -2.45, 1.05, 2.6, .10), (9.5, 21.9, .78, 4.2, 0), (-12.4, 6.2, 1.5, 1.0, 0), (13.0, 12.5, 1.7, 3.3, 0)): c, q = np.cos(a), np.sin(a); R = np.array([[c, 0, q], [0, 1, 0], [-q, 0, c]]); g.add(P@R.T*s+[x, -.05*s, z], N@R.T, U, T, 'rock', None, 'rock')
    # 벤치 둘: 왼쪽 옆줄 바깥
    bn = gltf('painted_wooden_bench')[0]
    for z, a in ((8.2, np.pi/2), (10.6, np.pi/2+.03)): c, q = np.cos(a), np.sin(a); R = np.array([[c, 0, q], [0, 1, 0], [-q, 0, c]]); g.add(bn['p']@(R*[1.45, 1, 1.0]).T+[-9.75, 0, z], norm(bn['n']@R.T), bn['uv'], bn['t'], 'wood', None, 'bench')
    for m in gltf('metal_trash_can', ('metal_trash_can', 'metal_trash_can_lid', 'metal_trash_can_handle_left', 'metal_trash_can_handle_right')):
        p, n, u, t = (m['p'], m['n'], m['uv'], m['t']) if len(m['t']) < 1200 else simplify(m['p'], m['n'], m['uv'], m['t'], 2200); lid = 'lid' in m['name']; o = A(-9.75, 0, 12.4)-[.5, 0, 0]; q = p+o
        if lid: q = (p-[.13, .29, 0])@np.array([[.96, .28, 0], [-.28, .96, 0], [0, 0, 1]]).T+A(-9.75, .90, 12.4)
        g.add(q, n, u, t, 'trash', None, 'trash')
    # 가로등: 울타리 밖 네 곳
    lp = gltf('street_lamp_01')
    for x, z in ((-11.4, 1.0), (-11.4, 21.0), (11.4, 4.5), (11.4, 24.5)):
        for m in lp:
            p, n, u, t = (m['p'], m['n'], m['uv'], m['t']) if len(m['t']) < 900 else simplify(m['p'], m['n'], m['uv'], m['t'], 2600); mt = 'lampiron' if m['mat'] == 'street_lamp_01' else 'lampglass'; g.add(p*1.12+[x, 0, z], n, u, t, mt, None, 'lamp')
    # 점수판: 울타리에 건 넘김식 점수판
    def sign(x, y, z, s):
        w, h = 1.25, .62; g.box((x-w/2-.03, y-h/2-.03, z), (x+w/2+.03, y+h/2+.03, z+s*.03), 'signback', lm=False); a, b = ((x-w/2, y-h/2, z+s*.032), (w, 0, 0)) if s > 0 else ((x+w/2, y-h/2, z+s*.032), (-w, 0, 0)); g.quad(a, b, (0, h, 0), 'sign', lm=False, tag='sign'); g.parts[-1]['uv'] = np.array([[0, 0], [1, 0], [0, 1], [1, 1]], float)
        for sx in (-1, 1): g.tube([(x+sx*.45, y+h/2, z+s*.01), (x+sx*.45, y+h/2+.10, z-s*.015)], .004, 'steel', 5)
    sign(4.6, 2.05, Z0+.05, 1); sign(-4.6, 2.05, Z1-.05, -1)
    # 소품: 물병, 수건, 가방
    import gym as GY
    def bottle(x, y, z, m): g.lathe([(0, 0), (.032, 0), (.036, .006), (.036, .07), (.033, .085), (.036, .10), (.036, .15), (.030, .175), (.016, .19), (.014, .20)], m, 18, o=(x, y, z)); g.lathe([(0, .222), (.015, .222), (.017, .218), (.017, .198)], 'plastw', 14, o=(x, y, z))
    for x, y, z, m in ((9.38, .58, 5.1, 'bottleb'), (9.46, .58, 5.32, 'bottlec'), (-9.45, 0, 9.4, 'bottleb')): bottle(x, y, z, m)
    g.rbox((9.24, .578, 6.4), (9.60, .84, 7.0), .09, 'bag', seg=4); g.tube([(9.42, .82, 6.5), (9.44, .93, 6.62), (9.44, .94, 6.76), (9.42, .82, 6.88)], .011, 'steelk', 6)
    nx, ny = 26, 16; a, b = np.meshgrid(np.linspace(0, 1, nx+1), np.linspace(0, 1, ny+1)); u = (a.ravel()-.45)*.62; w = (b.ravel()-.5)*.36; ed = .13; h = np.where(u > ed, -(u-ed), 0); xx = np.where(u > ed, ed+.012, u); p = np.stack([9.26-xx-.010*np.sin(w*34+1)*(h < 0), .590+h+.006*np.sin(u*40+w*18)+.007*np.sin(w*30)*(h == 0), 3.75+w+.03*np.sin(u*7)], 1); e = p.reshape(ny+1, nx+1, 3); n = -np.cross(np.gradient(e, axis=0), np.gradient(e, axis=1)); n /= np.linalg.norm(n, axis=-1, keepdims=True); t = [q for j in range(ny) for i in range(nx) for q in ((j*(nx+1)+i, j*(nx+1)+i+1, (j+1)*(nx+1)+i+1), (j*(nx+1)+i, (j+1)*(nx+1)+i+1, (j+1)*(nx+1)+i))]; g.add(p, n.reshape(-1, 3), np.stack([a.ravel()*.62, b.ravel()*.36], 1), t, 'towel')
    hoop.goal(g, 'park'); i1 = len(g.parts); hoop.goal(g, 'park'); g.xform(i1, np.diag([-1., 1, -1]), (0, 0, 28.))
    for q in g.parts[i1:]: q['tag'] = 'far_'+(q['tag'] or '')
    return g, dict(sun=SUN, trees=TREES, probes=dict(lo=(-9.8, .35, -2.8), hi=(9.8, 5.5, 30.8), n=(6, 4, 9)))
if __name__ == '__main__':
    g, m = build(); print('부품', len(g.parts), '정점', sum(len(q['p']) for q in g.parts), '삼각형', sum(len(q['t']) for q in g.parts)); import collections; c = collections.Counter(); [c.update({q['mat']: len(q['t'])}) for q in g.parts]; print(c.most_common(14))
