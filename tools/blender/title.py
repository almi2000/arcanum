"""Titelbild: der Turm bei Nacht von außen. Aufruf: tools/blender/run.sh title [entwurf]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib
reset(); S = std(); pi = math.pi; sr = random.Random(4); draft = 'entwurf' in ARGS
ST = mat('t_stein', 'castle_wall_slates', tile=3.2, tint=(.42, .44, .48), rough=.9, normal=1.8); CU = mat('t_quader', 'grey_plaster_03', tile=1.6, tint=(.40, .41, .45), rough=.9, normal=1.6); RO = mat('t_dach', 'patterned_slate_tiles', tile=2.0, tint=(.26, .29, .38), rough=.6); GR = mat('t_gras', 'rock_pitted_mossy', tile=3.0, tint=(.34, .40, .36), rough=1, normal=1.6); IR = mat('t_eisen', color=(.03, .04, .04), rough=.6)
WARM = mat('t_warm', color=(0, 0, 0), emit=(1, .55, .20), power=14); VIO = mat('t_ring', color=(0, 0, 0), emit=(.50, .55, 1), power=26); GLAS = mat('t_glas', color=(.04, .07, .07), rough=.15, emit=(.30, .80, .50), power=.16)
TX, TY = 0, 0
def terrain(u, v):
    x, y = -60 + 120 * u, -34 + 110 * v; d = math.hypot(x, y); h = 9.0 * math.exp(-(d / 15) ** 2) - 9 + 1.6 * noise.fractal(Vector((x * .06, y * .06, 1)), 1, 2, 5) + .35 * noise.noise(Vector((x * .5, y * .5, 2))); return (x, y, h * (1 if d > 5 else 1) - .1)
surface('hang', terrain, 220, 200, GR)
# Turm: leicht verjüngt, mit Strebepfeilern, Gesimsen, Fenstern
def shaft(u, v): a = 2 * pi * u; z = -2 + 21 * v; r = 4.9 - .055 * (z + 2) + (.55 * max(0, 1 - (z + 2) / 5) ** 2); return (r * math.cos(a), r * math.sin(a), z)
surface('schaft', shaft, 96, 60, ST)
for z, r, h in ((6.2, 4.62, .30), (12.4, 4.28, .30), (18.6, 4.35, .5), (19.1, 4.75, .35), (24.0, 4.95, .45)): ring('gesims', r - .8, r + .12, h, (0, 0, z), CU, 72, bevel=.05)
for i in range(18): a = i * 2 * pi / 18; box('kragstein', (.32, .7, .6), (4.28 * math.cos(a), 4.28 * math.sin(a), 18.4), CU, (0, 0, a - pi / 2), .05)
for i in range(6): a = i * pi / 3 + .35; box('strebe', (.9, 1.5, 8.5), (4.9 * math.cos(a), 4.9 * math.sin(a), 1.2), CU, (0, 0, a - pi / 2), .06); box('strebe2', (.8, 1.0, 3), (4.6 * math.cos(a), 4.6 * math.sin(a), 6.2), CU, (0, 0, a - pi / 2), .06)
def window(a, z, w=.62, h=1.5, m=WARM):
    r = 4.9 - .055 * (z + 2) + .02; p = Vector((r * math.cos(a), r * math.sin(a), z)); n = 10; pts = [(-w / 2, 0), (w / 2, 0)] + [(math.cos(t) * w / 2, h - w / 2 + math.sin(t) * w / 2) for t in np.linspace(0, pi, n)]
    prism('fenster', pts, .06, p + Vector((math.cos(a), math.sin(a), 0)) * .04, m, rot=(pi / 2, 0, a + pi / 2), bevel=0); arch_stones('fb', w, h - w / 2, .3, .16, p, CU, a - pi / 2 + pi, n=7, bevel=.02); box('fk', (.04, .1, h), p + Vector((math.cos(a) * .1, math.sin(a) * .1, h / 2)), IR, (0, 0, a + pi / 2), 0)
F0 = -pi / 2
for a, z in ((F0 + .30, 7.6), (F0 - .62, 9.2), (F0 + .30, 13.4), (F0 + .78, 14.0), (F0 - .25, 3.2)): window(a, z)
light('fenster_l', 'POINT', (1.8, -5.6, 8.4), 60, (1, .55, .22), .3); light('fenster_l2', 'POINT', (1.8, -5.4, 14.2), 60, (1, .55, .22), .3)
# Laterne des Turms: offene Bögen mit Licht
N = 10; R0 = 4.45
for i in range(N):
    a = i * 2 * pi / N + pi / N * .0 + F0; c = Vector((math.cos(a), math.sin(a), 0)); rz = a + pi / 2; arch_stones(f'lb_{i}', 1.75, 2.6, .5, .30, (c.x * 4.42, c.y * 4.42, 19.3), CU, rz, n=9, bevel=.03); box('brust', (2.0, .3, .75), (c.x * 4.42, c.y * 4.42, 19.7), CU, (0, 0, rz), .03)
    b = a + pi / N; q = Vector((math.cos(b), math.sin(b), 0)) * 4.62; lathe('pf', [(0, 0), (.34, 0), (.34, .2), (.24, .35), (.22, 3.6), (.34, 3.9), (.34, 4.6), (0, 4.6)], (q.x, q.y, 19.3), CU, 16)
torus('ring', 1.25, .20, (0, .8, 21.35), VIO, rot=FR, seg=48); cyl('schleier', 1.12, .02, (0, .8, 21.35), mat('t_schleier', color=(0, 0, 0), emit=(.55, .62, 1), power=7), 48, rot=FR)
light('oben_v', 'POINT', (0, -.6, 21.4), 1500, (.30, .34, 1), .8); light('oben_w', 'POINT', (0, 0, 20.2), 700, (1, .5, .2), 1.0); light('oben_h', 'POINT', (0, 2.6, 21.6), 1300, (.30, .34, 1), .8)
lathe('dach', [(5.35, 24.1), (5.3, 24.3), (4.3, 25.6), (3.2, 27.4), (2.0, 30.2), (.9, 33.6), (.12, 36.6), (0, 36.7)], (0, 0, 0), RO, 40); tube('spitze', [(0, 0, 36.5), (0, 0, 38.6)], .05, IR); torus('hahn', .28, .03, (0, 0, 37.9), S['gold'], rot=FR)
# Glashaus an der Flanke
gx, gy, gz = 7.0, .4, 9.4
box('gh_boden', (6.4, 6.0, .5), (gx, gy, gz - .25), CU, bevel=.05); [box('gh_stuetze', (.7, .7, 14), (gx + s * 2.6, gy - 2.4, gz - 7.3), CU, bevel=.05) for s in (0, 1)]; arch_stones('gh_b', 3.6, .2, .7, .5, (gx + 1.2, gy - 2.6, gz - 2.6), CU, 0, n=11, legs=False, bevel=.03)
def gh(u, v): a = pi * v; return (gx - 3.1 + 6.2 * u, gy - 2.75 * math.cos(a), gz + 1.6 + 2.4 * math.sin(a))
surface('gh_glas', gh, 1, 24, GLAS); box('gh_f', (6.2, .03, 1.7), (gx, gy - 2.75, gz + .8), GLAS, bevel=0); mesh('gh_g', [(gx + 3.1, gy - 2.75, gz), (gx + 3.1, gy + 2.75, gz)] + [(gx + 3.1, gy + 2.75 * math.cos(t), gz + 1.6 + 2.4 * math.sin(t)) for t in np.linspace(0, pi, 16)], [tuple(range(18))], GLAS)
for x in np.linspace(gx - 3.1, gx + 3.1, 9): tube('gh_r', [(x, gy - 2.8, gz)] + [(x, gy - 2.8 * math.cos(t), gz + 1.6 + 2.45 * math.sin(t)) for t in np.linspace(0, pi, 15)], .05, IR, seg=6)
for z in (.05, .85, 1.6): tube('gh_q', [(gx - 3.1, gy - 2.8, gz + z), (gx + 3.1, gy - 2.8, gz + z)], .045, IR, seg=6)
for t in (.5, 1.05, pi / 2): tube('gh_p', [(gx - 3.1, gy - 2.8 * math.cos(t), gz + 1.6 + 2.45 * math.sin(t)), (gx + 3.1, gy - 2.8 * math.cos(t), gz + 1.6 + 2.45 * math.sin(t))], .045, IR, seg=6)
for k, (px, py, pw) in enumerate(((-1.9, -1.5, .7), (-.6, -1.2, 1.0), (.8, -1.6, .8), (2.1, -1.2, 1.1))): sphere(f'busch{k}', pw, (gx + px, gy + py, gz + .75), mat('t_busch', color=(.01, .03, .02), rough=1), 'dyn', 12)
light('gh_l', 'POINT', (gx, gy, gz + 1.8), 300, (.45, .95, .65), .8)
# Weg, Tor, Bäume, Laternen
arch_stones('tor', 1.6, 2.0, .8, .4, (-1.2, -5.25, -.2), CU, -.22, n=11, bevel=.04); box('torblatt', (1.6, .2, 2.7), (-1.2, -5.12, 1.0), mat('t_holz', 'dark_wood', tile=1.4, tint=(.3, .5, .5)), (0, 0, -.22), 0); light('torlicht', 'POINT', (-2.6, -6.3, 2.2), 55, (1, .6, .28), .12)
bark = mat('t_rinde', color=(.018, .017, .02), rough=1)
def tree(x, y, h, seed):
    r = random.Random(seed); d = math.hypot(x, y); z = 9.0 * math.exp(-(d / 15) ** 2) - 9.4
    def br(p, d, l, rad, dep):
        pts = [p]; q = Vector(p); dd = Vector(d)
        for k in range(5): dd = (dd + Vector((r.uniform(-.28, .28), r.uniform(-.28, .28), r.uniform(-.08, .16)))).normalized(); q = q + dd * l / 5; pts.append(q.copy())
        tube('ast', pts, rad, bark, seg=7 if dep < 2 else 4, taper=.5)
        if dep < 4: [br(pts[-1 - (k % 3)], (dd * .7 + Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-.1, .6))) * .8).normalized(), l * r.uniform(.55, .75), rad * .52, dep + 1) for k in range(4 if dep < 3 else 3)]
    br(Vector((x, y, z)), (0, 0, 1), h, h * .055, 0)
for x, y, h, s in ((-12, -13, 4.4, 1), (12.5, -10, 3.8, 2), (17, -14, 4.6, 3), (-17, -6, 4.0, 4), (9, -17, 3.0, 5)): tree(x, y, h, s)
# Himmel: Wolken im Mondlicht
nt = bpy.context.scene.world.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.2, 1.2, 2.6); mp.inputs['Location'].default_value = (.4, .2, .1); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.7; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = .58; n.inputs['Distortion'].default_value = .5
cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .36; cr.color_ramp.elements[0].color = (.010, .018, .042, 1); cr.color_ramp.elements[1].position = .72; cr.color_ramp.elements[1].color = (.12, .16, .28, 1); e = cr.color_ramp.elements.new(.52); e.color = (.045, .066, .125, 1)
nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs[0]); nt.links.new(n.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .62
light('mond', 'SUN', (20, 20, 40), 1.5, (.60, .74, 1), .02, target=None); bpy.data.objects['mond'].rotation_euler = (Vector((0, 0, 0)) - Vector((13, -3, 11))).to_track_quat('-Z', 'Y').to_euler()
# Dunst
fog = box('dunst', (170, 150, 46), (0, 20, 12), ST, bevel=0); fm = bpy.data.materials.new('dunst'); fm.use_nodes = True; f = fm.node_tree; f.nodes.clear(); out = f.nodes.new('ShaderNodeOutputMaterial'); vs = f.nodes.new('ShaderNodeVolumeScatter'); vs.inputs['Density'].default_value = .0065; vs.inputs['Anisotropy'].default_value = .45; vs.inputs['Color'].default_value = (.72, .80, 1, 1); f.links.new(vs.outputs[0], out.inputs['Volume']); fog.data.materials.clear(); fog.data.materials.append(fm); fm['tile'] = 2
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name.startswith('dunst'): o['ph'] = 1
preview('title', (-10.5, -38, -4.2), (-7.4, 0, 15.6), 25, 48 if draft else 220, (960, 540) if draft else (2240, 1260), .55)
