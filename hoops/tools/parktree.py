"""공원 나무: 원본 모델을 Blender에 올려 (1) 굽기용 가림, (2) 코트 가운데에서 본 그림(투명 판)으로 만든다.
parktree.py cards <번호들>  ->  bake/tree_<k>.npy(선형 RGBA),  parktree.py atlas -> data/maps/park_trees.webp"""
import sys, os, json, time, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import park as M
SP = M.SP; BK = SP+'/work/bake'; TX = f'{SP}/src/ph/model/tree_small_02/textures/tree_small_02'; EYE = (0., 2.0, 11.)
B = lambda p: np.stack([np.asarray(p, float)[..., 0], -np.asarray(p, float)[..., 2], np.asarray(p, float)[..., 1]], -1)
SUNC = (1., .922, .476); SUNN = 7.413
def world(bpy, sc, strength=1.):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(BK+'/park_env.hdr'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, np.radians(-90+0)); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = strength; return w
def sun(bpy, sc, ang=.53):
    import mathutils; l = bpy.data.lights.new('sun', 'SUN'); l.energy = SUNN; l.color = SUNC; l.angle = np.radians(ang); o = bpy.data.objects.new('sun', l); sc.collection.objects.link(o); o.rotation_euler = mathutils.Vector(B(M.SUN).tolist()).to_track_quat('Z', 'Y').to_euler(); return o
def tree_mesh(bpy):
    P = M.gltf('tree_small_02'); me = bpy.data.meshes.new('tree'); vs, ts, uv, mi, ns = [], [], [], [], []; k = 0
    for i, q in enumerate(P): vs.append(q['p']); ts.append(q['t']+k); uv.append(q['uv']); ns.append(q['n']); mi.append(np.full(len(q['t']), i, np.int32)); k += len(q['p'])
    v, t, u, m, n = np.concatenate(vs), np.concatenate(ts).astype(np.int32), np.concatenate(uv), np.concatenate(mi), np.concatenate(ns); me.vertices.add(len(v)); me.vertices.foreach_set('co', B(v).astype(np.float32).ravel()); me.loops.add(len(t)*3); me.loops.foreach_set('vertex_index', t.ravel()); me.polygons.add(len(t)); me.polygons.foreach_set('loop_start', np.arange(0, len(t)*3, 3, dtype=np.int32)); me.polygons.foreach_set('loop_total', np.full(len(t), 3, np.int32)); me.polygons.foreach_set('material_index', m); me.polygons.foreach_set('use_smooth', np.ones(len(t), bool)); l = me.uv_layers.new(name='uv'); l.data.foreach_set('uv', (np.array([0, 1])+u[t.ravel()]*[1, -1]).astype(np.float32).ravel()); me.update()
    for q in P:
        nm = q['mat']; mt = bpy.data.materials.new(nm); mt.use_nodes = True; nt = mt.node_tree; bs = nt.nodes['Principled BSDF']; kd = 'leaves' if 'leaves' in nm else 'branch' if 'branch' in nm else ''; f = TX+(f'_{kd}' if kd else ''); im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(f+'_diff_1k.jpg'); bs.inputs['Roughness'].default_value = .6 if kd == 'leaves' else .9; bs.inputs['Specular IOR Level'].default_value = .3
        if kd == 'leaves':
            hs = nt.nodes.new('ShaderNodeHueSaturation'); oi = nt.nodes.new('ShaderNodeObjectInfo'); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1.; nt.links.new(im.outputs[0], mx.inputs[6]); nt.links.new(oi.outputs['Color'], mx.inputs[7]); nt.links.new(mx.outputs[2], bs.inputs[0]); tr = nt.nodes.new('ShaderNodeBsdfTranslucent'); ga = nt.nodes.new('ShaderNodeGamma'); ga.inputs[1].default_value = .85; nt.links.new(mx.outputs[2], ga.inputs[0]); nt.links.new(ga.outputs[0], tr.inputs[0]); ms = nt.nodes.new('ShaderNodeMixShader'); ms.inputs[0].default_value = .48; nt.links.new(bs.outputs[0], ms.inputs[1]); nt.links.new(tr.outputs[0], ms.inputs[2]); nt.links.new(ms.outputs[0], nt.nodes['Material Output'].inputs[0])
        else: nt.links.new(im.outputs[0], bs.inputs[0])
        me.materials.append(mt)
    return me, v
TINT = [(1.25, 1.0, .75, 1), (1.05, 1.05, .8, 1), (1.5, .95, .55, 1), (1., 1.05, .85, 1), (1.35, 1.05, .65, 1), (1.0, 1.0, .8, 1), (1.6, .85, .45, 1), (1.1, 1.05, .8, 1), (1.3, 1., .7, 1), (1., 1.05, .8, 1), (1.45, .95, .6, 1), (1.05, 1.05, .85, 1)]
def add_trees(bpy, sc):
    me, v = tree_mesh(bpy); out = []
    for i, (x, z, s, a) in enumerate(M.TREES): o = bpy.data.objects.new(f'tree{i}', me); sc.collection.objects.link(o); o.location = B((x, -.05, z)).tolist(); o.scale = (s, s, s*(1+.08*np.sin(i*2.1))); o.rotation_euler = (0, 0, a); o.color = TINT[i]; out.append(o)
    return out, v
def frame(i, v):
    """나무 i를 담는 판: 줄기를 지나고 눈 쪽을 보는 세로 판. (가운데 밑점, 가로 반폭 좌/우, 높이)"""
    x, z, s, a = M.TREES[i]; c, q = np.cos(a), np.sin(a); p = v*s*[1, 1+.08*np.sin(i*2.1), 1]; p = np.stack([p[:, 0]*c+p[:, 2]*q, p[:, 1]-.05, -p[:, 0]*q+p[:, 2]*c], 1)+[x, 0, z]; e = np.array(EYE); d = np.array([x, 0, z])-[e[0], 0, e[2]]; D = np.hypot(d[0], d[2]); d /= D; r = np.array([-d[2], 0, d[0]]); w = p-e; dp = w@d; sx = (w@r)/dp*D; sy = w[:, 1]/dp*D+e[1]; return dict(D=float(D), l=float(sx.min()-.05), r=float(sx.max()+.05), y0=float(min(sy.min(), -.1)), y1=float(sy.max()+.05), d=d, rt=r)
def cards(ids, px=640, spp=56):
    import bpy, mathutils; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.max_bounces = 6; c.transmission_bounces = 6; sc.render.film_transparent = True; world(bpy, sc); sun(bpy, sc); T, v = add_trees(bpy, sc)
    pl = bpy.data.meshes.new('g'); pl.from_pydata([(-80, -90, -.03), (80, -90, -.03), (80, 70, -.03), (-80, 70, -.03)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('g'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.17, .135, .065, 1); pl.materials.append(m); g = bpy.data.objects.new('g', pl); sc.collection.objects.link(g); g.visible_camera = False
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; co.location = B(EYE).tolist(); cam.clip_end = 300; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.view_settings.view_transform = 'Raw'
    for i in ids:
        t = time.time(); f = frame(i, v)
        for k, o in enumerate(T): o.visible_camera = k == i
        w, h = f['r']-f['l'], f['y1']-f['y0']; d = f['d']; co.rotation_euler = mathutils.Vector(B(d).tolist()).to_track_quat('-Z', 'Z' if 0 else 'Y').to_euler(); W = px if w <= h else px; H_ = int(round(W*h/w)); sc.render.resolution_x, sc.render.resolution_y = W, H_; cam.sensor_fit = 'HORIZONTAL'; cam.angle_x = 2*np.arctan(w/2/f['D']); cam.shift_x = (f['l']+f['r'])/2/w; cam.shift_y = ((f['y0']+f['y1'])/2-EYE[1])/w; sc.render.filepath = f'{BK}/tree_{i}.exr'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(sc.render.filepath); a = np.empty(W*H_*4, np.float32); im.pixels.foreach_get(a); np.save(f'{BK}/tree_{i}.npy', a.reshape(H_, W, 4)[::-1].astype(np.float16)); json.dump({k: (q.tolist() if hasattr(q, 'tolist') else q) for k, q in f.items()}, open(f'{BK}/tree_{i}.json', 'w')); print('나무', i, W, H_, round(time.time()-t, 1), 's', flush=True)
if __name__ == '__main__':
    if sys.argv[1] == 'cards': cards([int(k) for k in sys.argv[2].split(',')], *(int(k) for k in sys.argv[3:5]))
