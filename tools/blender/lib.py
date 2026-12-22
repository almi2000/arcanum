"""Baukasten für die Räume: Materialien, Geometrie, Poly-Haven-Import, Licht backen, Export."""
import bpy, bmesh, math, os, random, sys, time
import numpy as np
from mathutils import Vector, Matrix, Euler, noise

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PH = os.path.join(ROOT, '.cache', 'polyhaven')
OUT = os.path.join(ROOT, '.cache', 'build')
os.makedirs(OUT, exist_ok=True)
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
rnd = random.Random(5)
T0 = time.time()
def log(*a): print(f'[{time.time()-T0:6.1f}s]', *a, flush=True)

# ---------------------------------------------------------------- Szene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    s.cycles.device = 'GPU'; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPTIX'
    if 'cpu' in ARGS: # nebenher rechnen, ohne die Grafikkarte zu belegen: niedrigste Priorität, halber Prozessor
        s.cycles.device = 'CPU'; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.render.threads_mode = 'FIXED'; s.render.threads = max(1, (os.cpu_count() or 8) // 2)
        if os.name == 'nt': import ctypes; k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x40)
    s.cycles.max_bounces = 6; s.cycles.diffuse_bounces = 5; s.cycles.sample_clamp_indirect = 8
    s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
    s.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.new('W'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)

def world(color, strength=1.0, hdri=None, rot=0):
    nt = bpy.context.scene.world.node_tree; bg = nt.nodes['Background']
    bg.inputs[1].default_value = strength
    if hdri:
        env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(PH, 'hdris', hdri + '.hdr'))
        mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = rot
        nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], env.inputs[0]); nt.links.new(env.outputs[0], bg.inputs[0])
    else: bg.inputs[0].default_value = (*color, 1)

# ---------------------------------------------------------------- Material
_img = {}
def image(path, data=False):
    k = path
    if k not in _img:
        _img[k] = bpy.data.images.load(path); _img[k].colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    return _img[k]

def _noise_maps():
    """Kachelbare Gebrauchsspuren für Metall und Glasur (Rauheit in G, Metall in B)."""
    path = os.path.join(OUT, 'wear.png')
    if not os.path.exists(path):
        n = 512; r = np.random.default_rng(3); f = np.fft.fftfreq(n) * n
        k = np.sqrt(f[:, None] ** 2 + f[None, :] ** 2); k[0, 0] = 1
        def field(p, sx=1, sy=1):
            kk = np.sqrt((f[:, None] * sy) ** 2 + (f[None, :] * sx) ** 2); kk[0, 0] = 1
            z = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) / kk ** p).real; return (z - z.mean()) / z.std()
        v = .72 + .13 * field(1.4) + .05 * field(.8, 1, 6)
        a = np.ones((n, n, 4), np.float32); a[..., 1] = np.clip(v, .3, 1)
        im = bpy.data.images.new('wear', n, n); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(a.ravel()); im.filepath_raw = path; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
    return path

def healed(tex):
    """Die Löcher im Putz wiederholen sich beim Kacheln als schwarze Flecken: Sie werden mit Putz von nebenan geflickt."""
    src = os.path.join(PH, 'textures', tex)
    if tex != 'grey_plaster_03': return src
    dst = os.path.join(OUT, 'heil_' + tex)
    if os.path.exists(os.path.join(dst, 'fertig')): return dst
    os.makedirs(dst, exist_ok=True); load = {}
    for k in ('diff', 'nor', 'arm'):
        im = bpy.data.images.load(os.path.join(src, k + '.jpg')); im.colorspace_settings.name = 'Non-Color'; a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); load[k] = a.reshape(im.size[1], im.size[0], 4); bpy.data.images.remove(im)
    n = load['diff'].shape[0]; f = np.fft.fftfreq(n)
    def blur(a, s): g = np.exp(-2 * (math.pi * s) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2)); return np.fft.ifft2(np.fft.fft2(a) * g).real
    d = load['diff']; bad = np.zeros((n, n))
    for c in range(3): bad = np.maximum(bad, np.abs(blur(d[..., c], 2.5) - blur(d[..., c], 70)))
    m = np.clip(blur((bad > .13).astype(float), 9) * 9, 0, 1); m = np.clip(blur(m, 5) * 1.15, 0, 1); best = None
    for dy in range(150, n - 100, 190): # Verschiebung suchen, bei der unter den Löchern heiler Putz liegt
        for dx in range(150, n - 100, 190):
            q = float((m * np.roll(m, (dy, dx), (0, 1))).sum())
            if best is None or q < best[0]: best = (q, dy, dx)
    log('Putz geflickt', round(float(m.mean()) * 100, 2), '% der Fläche, Rest', round(best[0], 1))
    for k, a in load.items():
        for c in range(3):
            r = np.roll(a[..., c], best[1:], (0, 1)); good = 1 - m; w = blur(good, 60)
            low = lambda x: blur(x * good, 60) / np.maximum(w, .05)
            a[..., c] = np.clip(a[..., c] * (1 - m) + (r - blur(r, 60) + low(a[..., c])) * m, 0, 1)
        im = bpy.data.images.new('heil', n, n); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(a.ravel()); im.filepath_raw = os.path.join(dst, k + '.jpg'); im.file_format = 'JPEG'; im.save(); bpy.data.images.remove(im)
    open(os.path.join(dst, 'fertig'), 'w').close(); return dst

_mats = {}
def mat(name, tex=None, tile=2.0, tint=None, rough=None, metal=0.0, color=(.8, .8, .8), normal=1.0, emit=None, power=0, wear=False, alpha=1.0, double=False):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m['grain'] = {'dark_wood': 1, 'old_wood_floor': 1, 'wood_floor_worn': 1, 'medieval_wood': 2}.get(tex, 0); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; m['tile'] = tile
    m.use_backface_culling = not double
    def img(path, data=False):
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = image(path, data); return n
    if tex:
        d = healed(tex)
        c = img(os.path.join(d, 'diff.jpg'))
        if tint:
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
            nt.links.new(c.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*tint, 1); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
        else: nt.links.new(c.outputs[0], b.inputs['Base Color'])
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = normal; nt.links.new(img(os.path.join(d, 'nor.jpg'), True).outputs[0], nm.inputs[1]); nt.links.new(nm.outputs[0], b.inputs['Normal'])
        arm = img(os.path.join(d, 'arm.jpg'), True); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(arm.outputs[0], sp.inputs[0])
        if rough is None: nt.links.new(sp.outputs[1], b.inputs['Roughness'])
        else:
            mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; nt.links.new(sp.outputs[1], mu.inputs[0]); mu.inputs[1].default_value = rough; nt.links.new(mu.outputs[0], b.inputs['Roughness'])
        if metal: nt.links.new(sp.outputs[2], b.inputs['Metallic'])
    else:
        b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = .5 if rough is None else rough
        if wear:
            sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(img(_noise_maps(), True).outputs[0], sp.inputs[0])
            mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; nt.links.new(sp.outputs[1], mu.inputs[0]); mu.inputs[1].default_value = rough or .5; nt.links.new(mu.outputs[0], b.inputs['Roughness'])
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = power
    if alpha < 1: b.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    _mats[name] = m; return m

def std():
    """Häufig gebrauchte Oberflächen."""
    return dict(
        brass=mat('brass', color=(.74, .50, .20), metal=1, rough=.42, wear=True, tile=.6), darkbrass=mat('darkbrass', color=(.36, .24, .11), metal=1, rough=.6, wear=True, tile=.6),
        gold=mat('gold', color=(1, .70, .26), metal=1, rough=.3, wear=True, tile=.6), silver=mat('silver', color=(.86, .87, .9), metal=1, rough=.32, wear=True, tile=.6),
        iron=mat('iron', color=(.13, .13, .14), metal=1, rough=.72, wear=True, tile=.6), glass=mat('glass', color=(.75, .88, .85), rough=.06, alpha=.22, double=True),
        wax=mat('wax', color=(.86, .78, .60), rough=.55), paper=mat('paper', color=(.72, .62, .44), rough=.9), black=mat('black', color=(.015, .015, .018), rough=.5),
        wood=mat('wood', 'dark_wood', tile=1.2, tint=(.5, .8, .8)), oldwood=mat('oldwood', 'dark_wood', tile=1.0, tint=(.30, .60, .66), rough=1.1), leather=mat('leather', 'brown_leather', tile=.6))

# ---------------------------------------------------------------- Geometrie
def link(o, kind='static', parent=None):
    bpy.context.collection.objects.link(o); o['kind'] = kind
    if parent: o.parent = parent
    return o
def _apply(o, m):
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=m.name)
def finish(o, bevel=0, seg=2, smooth=35):
    if bevel:
        m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(40); _apply(o, m)
    me = o.data
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(smooth))
    return o
def mesh(name, verts, faces, material, loc=(0, 0, 0), rot=(0, 0, 0), kind='static', bevel=0, seg=2, smooth=35, parent=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces]); me.validate(); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = rot; me.materials.append(material); link(o, kind, parent)
    return finish(o, bevel, seg, smooth)
def box(name, size, loc, material, rot=(0, 0, 0), bevel=.01, kind='static', jitter=0, parent=None, seg=2):
    x, y, z = (s / 2 for s in size); v = [Vector((a * x, b * y, c * z)) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    if jitter: v = [p + Vector([rnd.uniform(-jitter, jitter) for _ in 'xyz']) for p in v]
    return mesh(name, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], material, loc, rot, kind, bevel, seg, parent=parent)
def lathe(name, profile, loc, material, seg=48, kind='static', rot=(0, 0, 0), arc=2 * math.pi, smooth=40, parent=None):
    """profile: [(Radius, Höhe), ...]"""
    full = arc > 6.28; n = seg if full else seg + 1; v = [(r * math.cos(arc * i / seg), r * math.sin(arc * i / seg), z) for i in range(n) for r, z in profile]; k = len(profile)
    f = [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1) for i in range(seg) for j in range(k - 1)]
    o = mesh(name, v, f, material, loc, rot, kind, smooth=smooth, parent=parent)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return finish(o, 0, smooth=smooth)
def cyl(name, r, h, loc, material, seg=32, kind='static', rot=(0, 0, 0), bevel=.01, r2=None, parent=None):
    r2 = r if r2 is None else r2; b = min(bevel, h / 3, min(x for x in (r, r2) if x > 0) / 3)
    return lathe(name, [(0, -h / 2), (r - b, -h / 2), (r, -h / 2 + b), (r2, h / 2 - b), (max(r2 - b, 0), h / 2), (0, h / 2)], loc, material, seg, kind, rot, parent=parent)
def ring(name, r_in, r_out, h, loc, material, seg=64, kind='static', rot=(0, 0, 0), bevel=.01, parent=None):
    b = bevel; return lathe(name, [(r_in, -h / 2), (r_out - b, -h / 2), (r_out, -h / 2 + b), (r_out, h / 2 - b), (r_out - b, h / 2), (r_in + b, h / 2), (r_in, h / 2 - b), (r_in, -h / 2)], loc, material, seg, kind, rot, parent=parent)
def torus(name, R, r, loc, material, kind='static', rot=(0, 0, 0), seg=48, seg2=12, parent=None):
    return lathe(name, [(R + r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, seg2 + 1)], loc, material, seg, kind, rot, smooth=80, parent=parent)
def sphere(name, r, loc, material, kind='static', seg=32, scale=(1, 1, 1), parent=None):
    o = lathe(name, [(max(0, r * math.sin(a)), -r * math.cos(a)) for a in np.linspace(0, math.pi, seg // 2 + 1)], loc, material, seg, kind, smooth=80, parent=parent); o.scale = scale; return o
def prism(name, pts, h, loc, material, kind='static', rot=(0, 0, 0), bevel=.005, parent=None):
    """Polygon in XY, nach oben gezogen."""
    n = len(pts); v = [(x, y, 0) for x, y in pts] + [(x, y, h) for x, y in pts]
    return mesh(name, v, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], material, loc, rot, kind, bevel, parent=parent)
def tube(name, path, r, material, kind='static', seg=10, closed=False, taper=None, parent=None, loc=(0, 0, 0)):
    P = [Vector(p) for p in path]; n = len(P); v = []; prev = None
    for i, p in enumerate(P):
        t = ((P[(i + 1) % n] - P[i - 1]) if closed else (P[min(i + 1, n - 1)] - P[max(i - 1, 0)])).normalized()
        if prev is None: prev = t.orthogonal().normalized()
        prev = (prev - t * prev.dot(t)).normalized(); b = t.cross(prev); rr = r if taper is None else r * (1 + (taper - 1) * i / (n - 1))
        v += [p + (prev * math.cos(a) + b * math.sin(a)) * rr for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
    f = [(i * seg + j, i * seg + (j + 1) % seg, ((i + 1) % n) * seg + (j + 1) % seg, ((i + 1) % n) * seg + j) for i in range(n if closed else n - 1) for j in range(seg)]
    if not closed: f += [tuple(range(seg))[::-1], tuple(range((n - 1) * seg, n * seg))]
    return mesh(name, v, f, material, loc, kind=kind, smooth=60, parent=parent)
def curve(pts, n=24):
    """Catmull-Rom durch Stützpunkte."""
    P = [Vector(p) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []; m = len(P) - 3
    for i in range(m):
        a, b, c, d = P[i:i + 4]
        for k in range(n // m + (i == m - 1)):
            t = k / (n // m); out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out
def surface(name, fn, nu, nv, material, kind='static', flip=False, smooth=60):
    v = [fn(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]; k = nv + 1
    f = [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1) for i in range(nu) for j in range(nv)]
    if flip: f = [q[::-1] for q in f]
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], f); me.update(); o = bpy.data.objects.new(name, me); me.materials.append(material); link(o, kind); return finish(o, 0, smooth=smooth)
def roughen(o, amount, scale=1.5, cuts=0):
    if cuts:
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=cuts, use_grid_fill=True); bm.to_mesh(o.data); bm.free()
    M = o.matrix_world.copy() if o.parent is None else o.matrix_basis.copy()
    for v in o.data.vertices: v.co += noise.noise_vector((M @ v.co) * scale) * amount
    return finish(o)
def empty(name, loc, rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); o.location = loc; o.rotation_euler = rot; link(o, 'dyn'); return o
def cam(name, eye, target): empty('cam_' + name, eye); empty('tgt_' + name, target)
def group(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    o = empty(name, loc, rot); o.parent = parent; return o

# ---- Mauerwerk aus einzelnen Steinen
def arch_stones(name, w, h_spring, depth, thick, loc, material, rotz=0, n=11, pointed=0.0, bevel=.02, legs=True, kind='static'):
    """Bogen (Öffnung w breit, Kämpferhöhe h_spring) aus Keilsteinen, Achse entlang lokal Y."""
    R = w / 2; objs = []; M = Matrix.Translation(loc) @ Matrix.Rotation(rotz, 4, 'Z')
    def pt(a, r):
        # Spitzbogen: Kreismittelpunkte nach außen verschoben
        s = pointed * R; side = 1 if a < math.pi / 2 else -1; rad = r + s; ca = math.acos(min(1, s / rad)) if s else math.pi / 2
        t = (a if side > 0 else math.pi - a) / (math.pi / 2) * ca
        return (side * (math.cos(t) * rad - s), h_spring + math.sin(t) * rad)
    for i in range(n):
        a0, a1 = math.pi * i / n, math.pi * (i + 1) / n; g = .006; e = .012 * rnd.random(); p = [pt(a0 + g, R), pt(a1 - g, R), pt(a1 - g, R + thick + e), pt(a0 + g, R + thick + e)]; d = depth / 2 + rnd.uniform(-.012, .012)
        v = [M @ Vector((x, y, z)) for y in (-d, d) for x, z in p]
        objs.append(mesh(f'{name}_{i}', v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], material, bevel=bevel, kind=kind))
    if legs:
        k = max(2, round(h_spring / .42)); hh = h_spring / k
        for sx in (-1, 1):
            for j in range(k):
                ww = thick + (.05 if j % 2 else 0) + rnd.uniform(-.01, .01)
                objs.append(box(f'{name}_l{sx}{j}', (ww, depth + rnd.uniform(-.02, .02), hh - .01), M @ Vector((sx * (R + ww / 2), 0, hh * (j + .5))), material, (0, 0, rotz), bevel, kind))
    return objs
def slabs(name, x0, y0, x1, y1, z, material, size=(.9, .6), h=.12, gap=.012, tilt=.006, inside=None, bevel=.012):
    """Bodenplatten im Verband, leicht verkippt."""
    row = 0; y = y0
    while y < y1 - .05:
        d = min(size[1] * rnd.uniform(.85, 1.15), y1 - y); d = y1 - y if y1 - y - d < .2 else d; x = x0; first = True
        while x < x1 - .05:
            w = size[0] * rnd.uniform(.7, 1.3) * (.5 if first and row % 2 else 1); first = False; w = x1 - x if x1 - x - w < .25 else w
            c = (x + w / 2, y + d / 2)
            if inside is None or inside(*c): box(f'{name}', (w - gap, d - gap, h), (*c, z - h / 2 + rnd.uniform(-.006, .006)), material, (rnd.uniform(-tilt, tilt), rnd.uniform(-tilt, tilt), 0), bevel)
            x += w
        y += d; row += 1
def gear(name, r, teeth, h, loc, material, kind='dyn', rot=(0, 0, 0), hole=.3, tooth=.16, parent=None):
    pts = []; 
    for i in range(teeth):
        for f, rr in ((-.32, 1 - tooth), (-.18, 1), (.18, 1), (.32, 1 - tooth)): a = (i + f) * 2 * math.pi / teeth; pts.append((math.cos(a) * r * rr, math.sin(a) * r * rr))
    n = len(pts); inner = [(math.cos(math.atan2(y, x)) * r * hole, math.sin(math.atan2(y, x)) * r * hole) for x, y in pts]
    v = [(x, y, z) for z in (-h / 2, h / 2) for x, y in pts + inner]; f = []
    for i in range(n):
        j = (i + 1) % n; a, b = 0, 2 * n
        f += [(i, j, b + j, b + i), (n + j, n + i, b + n + i, b + n + j), (b + i, b + j, b + n + j, b + n + i), (j, i, n + i, n + j)]
    return mesh(name, v, f, material, loc, rot, kind, bevel=h * .1, seg=1, parent=parent)

# ---- Öffnungen, Türen, Kleinteile
FR = (math.pi / 2, 0, 0)
def arch_cut(w, h, loc, rz=0, depth=1.2, arched=True):
    n = 14; p = [(-w / 2, 0), (w / 2, 0)] + ([(math.cos(a) * w / 2, h - w / 2 + math.sin(a) * w / 2) for a in np.linspace(0, math.pi, n)] if arched else [(w / 2, h), (-w / 2, h)])
    o = prism('cut', p, depth, (0, 0, 0), std()['black'], bevel=0); o.data.transform(Matrix.Rotation(math.pi / 2, 4, 'X')); o.data.transform(Matrix.Translation((0, depth / 2, 0))); o.rotation_euler = (0, 0, rz); o.location = loc; bpy.context.view_layer.update(); return o
def cutwall(o, cutters):
    for c in cutters:
        m = o.modifiers.new('c', 'BOOLEAN'); m.object = c; m.solver = 'EXACT'; _apply(o, m); bpy.data.objects.remove(c)
    return finish(o)
def at(loc, rz, v): return Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ Vector(v)
def door(name, w, h, loc, rz, wood, iron, arched=True, planks=6, knob=None):
    """Türblatt, Drehpunkt links (lokal -X), Vorderseite zeigt nach lokal -Y."""
    g = group(name, at(loc, rz, (-w / 2, 0, 0)), (0, 0, rz)); pw = w / planks
    top = lambda x: h - w / 2 + math.sqrt(max(0, (w / 2) ** 2 - x * x)) if arched else h
    for i in range(planks):
        a, b = -w / 2 + i * pw + .003, -w / 2 + (i + 1) * pw - .003; xs = np.linspace(a, b, 5); p = [(a, .01), (b, .01)] + [(x, top(x) - .01) for x in xs[::-1]]
        o = prism('planke', [(x + w / 2, y) for x, y in p], .07 + rnd.uniform(-.004, .004), (0, .035, 0), wood, 'dyn', FR, .006, parent=g)
    for z in ((.35, h * .5, h - w / 2 - .02) if arched else (.3, h * .5, h - .3)):
        box('band', (w - .06, .016, .075), (w / 2, -.044, z), iron, bevel=.004, kind='dyn', parent=g)
        for x in np.linspace(.08, w - .08, 7): sphere('niete', .013, (x, -.053, z), iron, 'dyn', 8, parent=g)
    return g
_cn = 0
def candle(loc, h=.12, r=.022, holder=None, power=9, lit=True, grp='A'):
    global _cn; x, y, z = loc; S = std()
    lathe('kerze', [(0, 0), (r, 0), (r * rnd.uniform(.98, 1.08), h * .5), (r, h - .006), (r * .86, h), (r * .5, h - .006), (0, h - .008)], loc, S['wax'], 14)
    if holder: lathe('teller', [(0, -.012), (r * 2.4, -.012), (r * 2.7, .004), (r * 2.5, .004), (r * 1.4, -.004), (0, -.004)], loc, holder, 20)
    if lit:
        empty(f'flame_{_cn}', (x, y, z + h + .008)); light(f'kerze_{_cn}', 'POINT', (x, y, z + h + .05), power, (1, .56, .24), .03, grp=grp); _cn += 1
def bottle(loc, h=.25, r=.045, color=(.03, .10, .05), cork=True, kind='static', fat=1.0):
    m = mat('flasche_%d_%d_%d' % tuple(int(c * 255) for c in color), color=color, rough=.12)
    lathe('flasche', [(0, 0), (r * .92, 0), (r, .012), (r * fat, h * .30), (r * .96, h * .52), (r * .42, h * .70), (r * .34, h * .74), (r * .32, h * .93), (r * .44, h * .94), (r * .44, h * .97), (r * .28, h * .98), (0, h * .96)], loc, m, 14, kind)
    if cork: cyl('korken', r * .30, h * .09, (loc[0], loc[1], loc[2] + h * .99), std()['wood'], 10, kind, bevel=.002)
def jar(name, r, h, loc, fill, level=.7, kind='deco', parent=None, lid=True, seg=28):
    S = std(); x, y, z = loc
    lathe('glas', [(0, 0), (r * .94, 0), (r, .01), (r, h * .82), (r * .82, h * .92), (r * .82, h), (r * .76, h), (r * .76, h * .92), (r * .94, h * .81), (r * .94, .014), (0, .012)], loc, S['glass'], seg, kind, parent=parent)
    if fill: lathe(name + '_pulver', [(0, .014), (r * .92, .014), (r * .92, h * .82 * level), (r * .5, h * .82 * level + r * .16), (0, h * .82 * level + r * .22)], loc, fill, seg, kind, parent=parent)
    if lid: cyl('deckel', r * .74, h * .11, (x, y, z + h * 1.02), S['oldwood'], 20, kind, bevel=.004, parent=parent)
def join(objs, name, kind='dyn'):
    _select(objs)
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o['kind'] = kind; return o
class Books:
    """Sammelt viele Bücher in einem Netz. Rücken zeigt nach lokal -Y."""
    def __init__(s, mats, gold): s.v, s.f, s.m, s.mats = [], [], [], mats + [gold]
    def _prism(s, M, p, h, k):
        n = len(p); b = len(s.v); s.v += [M @ Vector((x, y, 0)) for x, y in p] + [M @ Vector((x, y, h)) for x, y in p]
        s.f += [tuple(b + i for i in range(n))[::-1], tuple(b + n + i for i in range(n))] + [(b + i, b + (i + 1) % n, b + n + (i + 1) % n, b + n + i) for i in range(n)]; s.m += [k] * (n + 2)
    def row(s, M, x0, x1, h, depth=.19, back=0.0, gap=.05, lean=.06, r=rnd):
        x = x0
        while x < x1 - .025:
            if r.random() < gap: x += r.uniform(.04, .16); continue
            w = min(r.uniform(.024, .062), x1 - x); hh = h * r.uniform(.68, .95); d = depth * r.uniform(.78, 1); a = r.uniform(.05, .13) if r.random() < lean else 0; k = r.randrange(len(s.mats) - 1); q = w - .003
            N = M @ Matrix.Translation((x, back, 0)) @ Matrix.Rotation(a, 4, 'Y'); s._prism(N, [(0, 0), (0, -d + .007), (q * .5, -d), (q, -d + .007), (q, 0)], hh, k)
            if r.random() < .55:
                for z in ((.16, .84) if r.random() < .6 else (.12, .3, .7, .88)): s._prism(N @ Matrix.Translation((0, 0, hh * z)), [(-.0006, -d + .012), (-.0006, -d + .0063), (q * .5, -d - .001), (q + .0006, -d + .0063), (q + .0006, -d + .012)], .005, len(s.mats) - 1)
            x += w + (.03 if a else 0)
    def stack(s, M, n, r=rnd):
        z = 0
        for _ in range(n): h = r.uniform(.025, .055); w, d = r.uniform(.15, .20), r.uniform(.21, .27); s._prism(M @ Matrix.Translation((0, 0, z)) @ Matrix.Rotation(r.uniform(-.35, .35), 4, 'Z'), [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], h, r.randrange(len(s.mats) - 1)); z += h + .001
    def build(s, name='buecher', kind='static', parent=None):
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in s.v], [], s.f); [me.materials.append(m) for m in s.mats]; me.polygons.foreach_set('material_index', s.m); me.update(); o = bpy.data.objects.new(name, me); link(o, kind, parent); o['vtx'] = 1; return finish(o, 0, smooth=30)
def bookcase(books, loc, rz, w, h, wood, n=6, d=.36, plinth=.14, crown=True, kind='static', parent=None, fill=1.0, r=rnd, inv=None, wood2=None):
    """Regal, Rückwand an der Wand, Vorderseite nach lokal -Y. Bücher landen im Sammler."""
    M = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z'); t = .035; out = []
    def b(nm, size, c, m=wood, bev=.006): o = box(nm, size, (0, 0, 0), m, bevel=bev, kind=kind); o.matrix_world = M @ Matrix.Translation(c) if parent is None else Matrix.Translation(c) if False else M @ Matrix.Translation(c); out.append(o); return o
    b('r_rueck', (w, .02, h), (0, -.01, h / 2), wood2 or wood, 0); [b('r_seite', (t, d, h), (sx * (w / 2 - t / 2), -d / 2, h / 2)) for sx in (-1, 1)]
    b('r_sockel', (w, d + .02, plinth), (0, -d / 2 - .01, plinth / 2)); top = h - .10
    if crown: b('r_sims', (w + .06, d + .07, .05), (0, -d / 2 - .02, h + .02), bev=.014); b('r_blende', (w, d + .015, .10), (0, -d / 2 - .005, h - .05))
    step = (top - plinth) / n
    for i in range(n):
        z = plinth + i * step
        if i: b('r_brett', (w - 2 * t, d - .02, .024), (0, -d / 2, z), bev=.004)
        if r.random() < fill: books.row(M @ Matrix.Translation((0, -.03, z + .013)), -w / 2 + t + .005, w / 2 - t - .005, step - .05, r=r)
    return out

# ---------------------------------------------------------------- Poly Haven
_ph = {}
def ph(id, loc=(0, 0, 0), rotz=0, height=None, scale=1, kind='static', maxtris=14000, pick=None, name=None, rot=None, tint=None):
    """Importiert ein Modell, fasst es zusammen, Ursprung unten in der Mitte. pick: Teilnamen auswählen."""
    key = (id, pick, maxtris)
    if key not in _ph:
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(PH, 'models', id, id + '.gltf')); new = [o for o in bpy.data.objects if o not in before]
        names = [o.name for o in new]; ms = [o for o in new if o.type == 'MESH' and (pick is None or (pick[1:] not in o.name if pick[0] == '!' else pick in o.name))]
        if not ms: raise RuntimeError(f'{id}: {[o.name for o in new]}')
        bpy.ops.object.select_all(action='DESELECT')
        for o in ms: o.shape_key_clear() if o.data.shape_keys else None
        for o in ms: o.data = o.data.copy(); o.data.transform(o.matrix_world); 
        for o in ms: o.parent = None; o.matrix_world = Matrix(); o.select_set(True)
        bpy.context.view_layer.objects.active = ms[0]
        if len(ms) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; me = o.data; tris = sum(len(p.vertices) - 2 for p in me.polygons)
        if tris > maxtris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = maxtris / tris; _apply(o, m); me = o.data
        c = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', c); c = c.reshape(-1, 3); lo, hi = c.min(0), c.max(0)
        me.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
        for u in list(me.uv_layers)[1:]: me.uv_layers.remove(u)
        me.uv_layers[0].name = 'UVMap'
        for a in list(me.color_attributes): me.color_attributes.remove(a)
        for x in names:
            if x in bpy.data.objects and x != o.name: bpy.data.objects.remove(bpy.data.objects[x])
        me.use_fake_user = True; bpy.data.objects.remove(o)
        _ph[key] = (me, hi - lo); log('PH', id, 'Dreiecke', tris, 'Maße', np.round(hi - lo, 2))
    me, dim = _ph[key]; o = bpy.data.objects.new(name or id, me.copy() if kind == 'static' else me); s = scale * (height / dim[2] if height else 1)
    o.location = loc; o.rotation_euler = rot or (0, 0, rotz); o.scale = (s, s, s); o['ph'] = 1; link(o, kind); return o

# ---------------------------------------------------------------- UV
def box_uv(o, use_world=True):
    if o.get('ph') or o.type != 'MESH': return
    me = o.data; uv = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap'); M = o.matrix_world if use_world else Matrix.Diagonal((*o.scale, 1)); N = M.to_3x3()
    off = Vector((rnd.random() * 4, rnd.random() * 4)) if use_world and o.get('uvjit', 1) else Vector((0, 0)); co = [M @ v.co for v in me.vertices]; B = [Vector(c) for c in o.bound_box]; dim = [(B[4] - B[0]).length * N.col[0].length, (B[3] - B[0]).length * N.col[1].length, (B[1] - B[0]).length * N.col[2].length]; ax = N.col[dim.index(max(dim))].normalized()
    for p in me.polygons:
        n = N @ p.normal; a = max(range(3), key=lambda i: abs(n[i])); mt = me.materials[p.material_index] if me.materials else {}; t = 1 / mt.get('tile', 2); gr = mt.get('grain', 0); i, j = ((1, 2), (0, 2), (0, 1))[a]; sw = gr and (abs(ax[i]) > abs(ax[j])) == (gr == 2)
        for li in p.loop_indices:
            c = co[me.loops[li].vertex_index]; u = (c[j], c[i]) if sw else (c[i], c[j]); uv.data[li].uv = (Vector(u) * t + off * (.37 if o.data.materials[0].get('tile', 2) else 1))

# ---------------------------------------------------------------- Licht
def light(name, kind, loc, power, color=(1, 1, 1), size=.1, grp='A', rt=False, target=None, spot=1.0, blend=.5, size_y=None, bake=True):
    d = bpy.data.lights.new(name, kind); d.energy = power; d.color = color
    if kind == 'AREA':
        d.size = size
        if size_y: d.shape = 'RECTANGLE'; d.size_y = size_y
    elif kind == 'SUN': d.angle = size
    else: d.shadow_soft_size = size
    if kind == 'SPOT': d.spot_size = spot; d.spot_blend = blend
    o = bpy.data.objects.new(name, d); o.location = loc
    if target is not None: o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    link(o, 'light'); o['grp'] = grp; o['rt'] = rt; o['bake'] = bake; return o

# ---------------------------------------------------------------- Vorschau
_uvdone = False
def preview(name, eye, target, lens=20, samples=96, size=(960, 600), exposure=0):
    global _uvdone
    if not _uvdone:
        _uvdone = True; bpy.context.view_layer.update()
        for o in bpy.data.objects:
            if o.type == 'MESH': box_uv(o, o['kind'] == 'static')
    s = bpy.context.scene; c = bpy.data.objects.get('_cam') or link(bpy.data.objects.new('_cam', bpy.data.cameras.new('_cam')), 'cam')
    c.data.lens = lens; c.data.clip_start = .02; c.location = eye; c.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler(); s.camera = c
    s.cycles.samples = samples; s.render.resolution_x, s.render.resolution_y = size; s.render.resolution_percentage = 100; s.view_settings.exposure = exposure
    s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 88; s.render.filepath = os.path.join(OUT, name + '.jpg'); bpy.ops.render.render(write_still=True); log('Vorschau', name)

def past(n, eye, target, lens=24, exposure=0, samples=512):
    """Bild eines Raums, wie er früher war (für das Finale)."""
    global _uvdone
    preview(f'past{n}', eye, target, lens, samples, (1152, 768), exposure)
# ---------------------------------------------------------------- Backen
def _select(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
def _lights(fn):
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.hide_render = not (o['bake'] and fn(o))
LM_RANGE = 8.0
def prepare(tex_max_face=.03):
    """Statische Objekte zu zwei Netzen zusammenfassen: 'st_tex' (Lichtkarte) und 'st_vtx' (Licht je Eckpunkt)."""
    bpy.context.view_layer.update(); st = [o for o in bpy.data.objects if o.type == 'MESH' and o['kind'] == 'static']; deco = [o for o in bpy.data.objects if o.type == 'MESH' and o['kind'] == 'deco']
    for o in bpy.data.objects:
        if o.type == 'MESH': box_uv(o, o['kind'] == 'static')
    if deco: join(deco, 'deco')
    tex, vtx = [], []
    for o in st:
        for a in o.data.uv_layers: a.active = a.name == 'UVMap'
        s = o.matrix_world.median_scale ** 2; dense = o.get('ph') and max(p.area for p in o.data.polygons) * s < tex_max_face; (vtx if dense or o.get('vtx') else tex).append(o)
    res = {}
    for nm, objs in (("st_tex", tex), ("st_vtx", vtx)):
        if not objs: continue
        _select(objs)
        if len(objs) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.name = nm; o.data.name = nm; o['kind'] = 'static'; res[nm] = o; log(nm, len(objs), 'Teile', len(o.data.polygons), 'Flächen')
    return res
def bake(groups, size=2048, samples=384, env_group='A'):
    """Lichtgruppen getrennt backen. Direktes Licht von rt-Lampen kommt erst im Browser dazu."""
    res = prepare(); s = bpy.context.scene; s.cycles.use_adaptive_sampling = False; bg = s.world.node_tree.nodes['Background']; env = bg.inputs[1].default_value
    dyn = [o for o in bpy.data.objects if o['kind'] == 'dyn' and o.type == 'MESH' and not o.get('solid')]
    for o in dyn: o.hide_render = True
    if 'st_tex' in res:
        o = res['st_tex']; _select([o]); lm = o.data.uv_layers.new(name='LM'); o.data.uv_layers.active = lm
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.0, area_weight=0, correct_aspect=False, scale_to_bounds=False)
        bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=1.5 / size, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); log('Lichtkarten-UV fertig')
    emi = [(m, m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']) for m in bpy.data.materials if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes and m.get('grp')]
    emi = [(m, i, i.default_value) for m, i in emi]
    for g in groups:
        bg.inputs[1].default_value = env if g == env_group else 0
        for m, i, v in emi: i.default_value = v if m['grp'] == g else 0
        for nm, o in res.items():
            total = None
            for passes, sel in (({'INDIRECT'}, lambda l: l['grp'] == g), ({'DIRECT'}, lambda l: l['grp'] == g and not l['rt'])):
                _lights(sel); _select([o]); s.cycles.samples = min(samples, 192) if 'cpu' in ARGS else samples
                if nm == 'st_tex':
                    im = bpy.data.images.new('bake', size, size, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
                    for m in o.data.materials:
                        nt = m.node_tree; n = nt.nodes.get('_bake') or nt.nodes.new('ShaderNodeTexImage'); n.name = '_bake'; n.image = im; nt.nodes.active = n; un = nt.nodes.get('_bakeuv') or nt.nodes.new('ShaderNodeUVMap'); un.name = '_bakeuv'; un.uv_map = 'LM'; nt.links.new(un.outputs[0], n.inputs[0])
                    o.data.uv_layers.active = o.data.uv_layers['LM']; o.data.uv_layers['UVMap'].active_render = True
                    bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes, target='IMAGE_TEXTURES', margin=6, margin_type='EXTEND', uv_layer='LM')
                    a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(size, size, 4)[..., :3]; bpy.data.images.remove(im)
                else:
                    ca = o.data.color_attributes.get('tmp') or o.data.color_attributes.new('tmp', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = ca
                    bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes, target='VERTEX_COLORS'); a = np.empty(len(ca.data) * 4, np.float32); ca.data.foreach_get('color', a); a = a.reshape(-1, 4)[:, :3]
                total = a if total is None else total + a
            total = np.nan_to_num(total, nan=0, posinf=LM_RANGE)
            if nm == 'st_tex':
                total = denoise(total, size); enc = np.sqrt(np.clip(total / LM_RANGE, 0, 1)); im = bpy.data.images.new('enc', size, size, alpha=False); im.colorspace_settings.name = 'Non-Color'
                px = np.ones((size, size, 4), np.float32); px[..., :3] = enc; im.pixels.foreach_set(px.ravel()); im.filepath_raw = os.path.join(OUT, f'{ROOM}_{g}.png'); im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
            else:
                at = o.data.attributes.new('_LM' + g, 'FLOAT_VECTOR', 'CORNER'); at.data.foreach_set('vector', np.sqrt(np.clip(total / LM_RANGE, 0, 1)).astype(np.float32).ravel())
            log('gebacken', g, nm, 'Mittel', round(float(total.mean()), 4), 'Max', round(float(total.max()), 2))
    for m, i, v in emi: i.default_value = v
    bg.inputs[1].default_value = env
    for o in dyn: o.hide_render = False
    for o in res.values():
        t = o.data.color_attributes.get('tmp')
        if t: o.data.color_attributes.remove(t)
    for m in bpy.data.materials:
        if m.use_nodes:
            for k in ('_bake', '_bakeuv'):
                n = m.node_tree.nodes.get(k)
                if n: m.node_tree.nodes.remove(n)
def denoise(a, size):
    """Kantenerhaltender Filter gegen Restrauschen."""
    out = a.copy(); w = np.ones(a.shape[:2] + (1,), np.float32); base = a.mean(-1, keepdims=True) + .004
    ring = ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1))
    for dy, dx in ring + (tuple((2 * y, 2 * x) for y, x in ring) if 'cpu' in ARGS else ()):
        s = np.roll(a, (dy, dx), (0, 1)); k = np.exp(-(np.abs(s.mean(-1, keepdims=True) - base) / base * 5) ** 2); out += s * k; w += k
    return out / w

# ---------------------------------------------------------------- Export
ROOM = 'room'
def set_room(n): 
    global ROOM; ROOM = n
def export():
    bpy.context.view_layer.update()
    for o in list(bpy.data.objects):
        if o['kind'] in ('light', 'cam'): o.hide_set(False)
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        if o['kind'] in ('static', 'dyn'): o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, ROOM + '.glb'), export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_attributes=True, export_vertex_color='NONE', export_image_format='AUTO', export_animations=False, export_skins=False, export_morph=False, export_extras=False, export_lights=False, export_cameras=False)
    log('exportiert', os.path.getsize(os.path.join(OUT, ROOM + '.glb')) // 1000000, 'MB')
