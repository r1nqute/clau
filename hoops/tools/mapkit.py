"""Geo -> Blender(Cycles)에서 빛 굽기, 미리보기 -> 게임용 바이너리.
mapkit.py preview <맵> <출력.png> [카메라] | bake <맵> <패스> <샘플> | export <맵> <출력폴더>"""
import sys, os, json, time, importlib, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
SP = '/tmp/claude-0/s/574339563654/scratchpad'; BK = SP+'/work/bake'
LMRES = 2048
# 굽기용 알베도(선형)와 방출
GYMC = dict(floor=(.46, .29, .15), walllo=(.075, .115, .19), wallhi=(.62, .60, .54), stripe=(.55, .16, .05), rubber=(.03, .03, .03), sill=(.5, .5, .47), frame=(.10, .105, .11), deck=(.55, .55, .53), steelw=(.60, .60, .58), lampbody=(.35, .35, .36), cable=(.05, .05, .05),
            galv=(.45, .46, .47), steel=(.35, .35, .36), redpipe=(.32, .03, .02), bleachtread=(.13, .13, .135), bleachriser=(.16, .16, .17), bleachwood=(.42, .25, .12), steelg=(.25, .26, .27), wallpad=(.035, .07, .20), door=(.09, .14, .22), doorframe=(.30, .31, .32), doorglass=(.05, .06, .07), steelk=(.035, .035, .037),
            banner=(.35, .10, .08), clock=(.8, .8, .8), speaker=(.03, .03, .03), plastw=(.7, .7, .68), bottleb=(.03, .16, .40), bottlec=(.5, .10, .05), towel=(.72, .72, .70), bag=(.05, .055, .06), cone=(.75, .16, .02), hoopsteel=(.55, .55, .55), alu=(.6, .6, .6), padhoop=(.035, .07, .20), padpole=(.035, .07, .20), rim=(.62, .09, .02), exitsign=(.1, .5, .2), score=(.02, .02, .02))
EMIT = ('lamp', 'winglass', 'exitsign'); SKIP = ('lamp', 'winglass', 'board', 'boardback', 'score', 'exitsign', 'fence', 'sign')
def B(p): p = np.asarray(p, float); return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)
def load(name, size=None, dens=31.):
    m = importlib.import_module(name); size = size or getattr(m, 'LMRES', LMRES); g, meta = m.build(); d = getattr(m, 'LMDENS', dens)
    while True:
        try:
            f = g.pack(size, d)
            if f <= 1: break
        except SystemExit: pass
        d *= .97
    meta['lmdens'] = d; return m, g, meta
def split(g):
    lm = [q for q in g.parts if q.get('uv2') is not None and q['mat'] not in SKIP]; vc = [q for q in g.parts if q.get('uv2') is None and q['mat'] not in SKIP]; sp = [q for q in g.parts if q['mat'] in SKIP]; return lm, vc, sp
def merge(ps):
    k = 0; P, T, M, U2, N = [], [], [], [], []
    for q in ps: P.append(q['p']); N.append(q['n']); T.append(q['t']+k); M += [q['mat']]*len(q['t']); k += len(q['p']); U2.append(q.get('uv2') if q.get('uv2') is not None else np.zeros((len(q['p']), 2)))
    return np.concatenate(P), np.concatenate(N), np.concatenate(T), M, np.concatenate(U2)
def probes(meta):
    b = meta.get('probes') or dict(lo=(-10.5, .35, -2.5), hi=(8.7, 5.5, 26.5), n=(7, 4, 9)); ax = [np.linspace(b['lo'][i], b['hi'][i], b['n'][i]) for i in range(3)]; return b, np.array([(x, y, z) for z in ax[2] for y in ax[1] for x in ax[0]])
def ico():
    f = (1+5**.5)/2; v = np.array([(-1, f, 0), (1, f, 0), (-1, -f, 0), (1, -f, 0), (0, -1, f), (0, 1, f), (0, -1, -f), (0, 1, -f), (f, 0, -1), (f, 0, 1), (-f, 0, -1), (-f, 0, 1)], float); v /= np.linalg.norm(v, axis=1, keepdims=True)
    t = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    V = list(map(tuple, v)); mid = {}; T = []
    def m(a, b):
        k = (min(a, b), max(a, b))
        if k not in mid: q = np.array(V[a])+np.array(V[b]); V.append(tuple(q/np.linalg.norm(q))); mid[k] = len(V)-1
        return mid[k]
    for a, b, c in t: x, y, z = m(a, b), m(b, c), m(c, a); T += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
    return np.array(V), np.array(T)
class Scene:
    def __init__(s, name, textured=False):
        import bpy; s.bpy = bpy; s.mod, s.g, s.meta = load(name); s.name = name; bpy.ops.wm.read_factory_settings(use_empty=True); s.sc = bpy.context.scene; s.sc.render.engine = 'CYCLES'; s.mats = {}; s.col = getattr(s.mod, 'COLORS', GYMC); s.tex = textured
        lm, vc, sp = split(s.g); s.lm = s.obj('lm', lm, True); s.vc = s.obj('vc', vc); s.sp = {}
        for m in {q['mat'] for q in sp}: s.sp[m] = s.obj('sp_'+m, [q for q in sp if q['mat'] == m])
        if hasattr(s.mod, 'extra'): s.mod.extra(s)
    def mat(s, n):
        if n in s.mats: return s.mats[n]
        m = s.bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; c = s.col.get(n, (.4, .4, .4)); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = .6; b.inputs['Specular IOR Level'].default_value = .3; s.mats[n] = m
        if n in EMIT:
            nt.nodes.remove(b); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = {'lamp': (1, .93, .84, 1), 'winglass': (.80, .92, 1.10, 1), 'exitsign': (.1, 1, .35, 1)}[n]; e.inputs[1].default_value = {'lamp': 560, 'winglass': 5.0, 'exitsign': 2.}[n]; nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0])
        return m
    def obj(s, name, parts, uv2=False):
        bpy = s.bpy
        if not parts: return None
        P, N, T, M, U = merge(parts); me = bpy.data.meshes.new(name); me.from_pydata(B(P).tolist(), [], T.tolist()); ns = list(dict.fromkeys(M)); [me.materials.append(s.mat(n)) for n in ns]; ix = {n: i for i, n in enumerate(ns)}; me.polygons.foreach_set('material_index', [ix[n] for n in M]); me.polygons.foreach_set('use_smooth', [True]*len(T)); me.normals_split_custom_set_from_vertices(B(N).tolist())
        if uv2: l = me.uv_layers.new(name='lm'); l.data.foreach_set('uv', (U[T.ravel()]*[1, 1]).ravel())
        o = bpy.data.objects.new(name, me); s.sc.collection.objects.link(o); return o
    def sun(s, d, e, ang=.53):
        import mathutils; l = s.bpy.data.lights.new('sun', 'SUN'); l.energy = e; l.angle = np.radians(ang); o = s.bpy.data.objects.new('sun', l); s.sc.collection.objects.link(o); v = mathutils.Vector(B(d).tolist()); o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); return o
    def bake(s, objs, kind, samples, passes, out):
        bpy = s.bpy; c = s.sc.cycles; c.samples = samples; c.use_adaptive_sampling = False; c.max_bounces = 7; c.diffuse_bounces = 6; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 8; bk = s.sc.render.bake; bk.use_pass_color = False; bk.margin = 3
        for ob, res in objs:
            bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob; t = time.time()
            if kind == 'lm':
                im = bpy.data.images.new('b', res, res, float_buffer=True); 
                for m in ob.data.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
                bk.target = 'IMAGE_TEXTURES'; bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes); a = np.empty(res*res*4, np.float32); im.pixels.foreach_get(a); np.save(out, a.reshape(res, res, 4)[..., :3].astype(np.float16))
                for m in ob.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes.active)
            else:
                at = ob.data.color_attributes.new('lit', 'FLOAT_COLOR', 'POINT'); ob.data.color_attributes.active_color = at; bk.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes); a = np.empty(len(at.data)*4, np.float32); at.data.foreach_get('color', a); np.save(out, a.reshape(-1, 4)[:, :3]); ob.data.color_attributes.remove(at)
            print(out.split('/')[-1], round(time.time()-t, 1), 's', flush=True)
if __name__ == '__main__':
    os.makedirs(BK, exist_ok=True); cmd, name = sys.argv[1:3]
    if cmd == 'preview':
        import bpy, mathutils; s = Scene(name); cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); s.sc.collection.objects.link(co); s.sc.camera = co; ps = {'pa': ((1.0, 2.1, 12.0), (-1.2, 1.9, 0), 22), 'pb': ((-6.5, 1.8, 15), (8, 1.2, 2), 22), 'pc': ((2, 1.7, 2.5), (9, .9, -1.0), 30), 'pd': ((0, 9, 26), (0, 0, 6), 24), 'play': ((1.2, 2.3, 11.5), (0, 2.6, 0), 24), 'side': ((-8.5, 2.2, 13), (4, 2.6, 3), 20), 'hoop': ((1.6, 2.6, 4.4), (0, 3.2, 1.2), 38), 'back': ((-3, 2.0, .5), (3, 3.2, 28), 20)}; e, t, f = ps[sys.argv[4] if len(sys.argv) > 4 else 'play']; e, t = B(e), B(t); co.location = e.tolist(); co.rotation_euler = mathutils.Vector((t-e).tolist()).to_track_quat('-Z', 'Y').to_euler(); cam.lens = f; cam.clip_end = 400
        s.mod.lights(s) if hasattr(s.mod, 'lights') else s.sun(s.meta['sun'], 18.); r = s.sc.render; r.resolution_x, r.resolution_y = 1280, 720; s.sc.cycles.samples = 24; s.sc.cycles.use_denoising = True; s.sc.cycles.max_bounces = 5; s.sc.view_settings.view_transform = 'AgX'; s.sc.view_settings.exposure = float(os.environ.get('EXPO', '0')); r.filepath = sys.argv[3]
        for k in ('winglass', 'fence', 'board', 'boardback'):
            if k in s.sp: s.sp[k].hide_render = k != 'winglass'; s.sp[k].visible_shadow = False
        bpy.ops.render.render(write_still=True)
    if cmd == 'bake':
        # 패스: a = 조명+하늘빛(직접+간접), b = 햇빛의 간접광만
        ps, smp = sys.argv[3], int(sys.argv[4]); s = Scene(name); import bpy; b, P = probes(s.meta); V, T = ico(); n = len(V); pv = (P[:, None]+V[None]*.03).reshape(-1, 3); pt = (T[None]+np.arange(len(P))[:, None, None]*n).reshape(-1, 3); s.mats['probe'] = m = bpy.data.materials.new('probe'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.8, .8, .8, 1); m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
        me = bpy.data.meshes.new('pr'); me.from_pydata(B(pv).tolist(), [], pt.tolist()); me.materials.append(m); me.polygons.foreach_set('use_smooth', [True]*len(pt)); po = bpy.data.objects.new('pr', me); s.sc.collection.objects.link(po); po.visible_diffuse = po.visible_glossy = po.visible_shadow = False
        for k in ('board', 'boardback', 'fence'):
            if k in s.sp: s.sp[k].hide_render = True
        if ps in 'bc' or ps == 'mask':
            for k in ('lamp', 'winglass', 'exitsign'):
                if k in s.sp: s.sp[k].hide_render = True
            s.mod.sunlamp(s) if hasattr(s.mod, 'sunlamp') else s.sun(s.meta['sun'], 18.); pf = {'INDIRECT'} if ps == 'b' else {'DIRECT'}
        else: pf = {'DIRECT', 'INDIRECT'}
        if ps == 'a' and hasattr(s.mod, 'sky'): s.mod.sky(s)
        if ps == 'mask': s.mod.mask(s, smp); sys.exit()
        what = sys.argv[5] if len(sys.argv) > 5 else 'lm,vc,pr'; t = time.time()
        if 'pr' in what: s.bake([(po, 0)], 'vc', smp*2, pf, f'{BK}/{name}_{ps}_pr.npy')
        if 'vc' in what: s.bake([(s.vc, 0)], 'vc', smp, pf, f'{BK}/{name}_{ps}_vc.npy')
        if 'lm' in what: s.bake([(s.lm, getattr(s.mod, 'LMRES', LMRES))], 'lm', smp, pf, f'{BK}/{name}_{ps}_lm.npy')
        print('굽기 끝', ps, round(time.time()-t), 's', flush=True)
