import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib
reset(); lib.set_room('r1'); S = std()
WALL = mat('wall1', 'castle_wall_slates', tile=2.2, tint=(.62, .66, .70), rough=.8)
STONE = mat('stone1', 'medieval_blocks_02', tile=2.4, tint=(.66, .68, .70), rough=.75)
CUT = mat('cut1', 'grey_plaster_03', tile=1.3, tint=(.60, .60, .57), rough=.8, normal=1.6)
FLOOR = mat('floor1', 'monastery_stone_floor', tile=1.9, tint=(.50, .53, .56), rough=.42)
VAULT = mat('vault1', 'castle_brick_07', tile=2.0, tint=(.60, .60, .62))
X = [-4.75, -2.25, 2.25, 4.75]; Y = [0, 3, 7.5, 10.5]; SP, H = 2.15, 1.65

# ---------------- Gewölbe
def zv(x, y):
    def local(v, B):
        for a, b in zip(B, B[1:]):
            if v <= b or b == B[-1]: return max(-1, min(1, (v - (a + b) / 2) / ((b - a) / 2)))
    u, v = local(x, X), local(y, Y); return SP + H * max(math.sqrt(max(0, 1 - u * u)), math.sqrt(max(0, 1 - v * v)))
for a, b in zip(X, X[1:]):
    for c, d in zip(Y, Y[1:]):
        mid = (a, c) == (-2.25, 3); cx, cy = (a + b) / 2, (c + d) / 2
        def fn(u, v):
            uu, vv = (.5 - .5 * math.cos(math.pi * u)), (.5 - .5 * math.cos(math.pi * v)); x, y = a + (b - a) * uu, c + (d - c) * vv; return (x, y, SP + H * max(math.sqrt(max(0, 1 - (2 * uu - 1) ** 2)), math.sqrt(max(0, 1 - (2 * vv - 1) ** 2))))
        o = surface('vault', fn, 28, 28, VAULT, flip=True, smooth=50)
        if mid:  # Lichtschacht über dem Brunnen
            bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if math.hypot(f.calc_center_median().x, f.calc_center_median().y - 5.25) < .62], context='FACES'); bm.to_mesh(o.data); bm.free()
        for sx in (1, -1):  # Diagonalrippen
            pts = [((cx + sx * (b - a) / 2 * t), cy + (d - c) / 2 * t, SP + H * math.sqrt(max(0, 1 - t * t)) - .03) for t in np.sin(np.linspace(-math.pi / 2, math.pi / 2, 25))]
            if mid: continue
            tube('rib', pts, .075, CUT, seg=8)
if True:
    for s in (1, -1):
        for e in (1, -1):
            tube('rib', [(s * e * 2.25 * t, 5.25 + e * 2.25 * t, SP + H * math.sqrt(max(0, 1 - t * t)) - .03) for t in np.sin(np.linspace(.36, math.pi / 2, 14))], .085, CUT, seg=8)
ring('oculus', .6, .84, .3, (0, 5.25, SP + H - .06), CUT, seg=24, bevel=.03); ring('schacht', .74, .8, 2.4, (0, 5.25, SP + H + 1.2), WALL, seg=24)
def rib_arch(p, q):
    p, q = Vector(p), Vector(q); m = (p + q) / 2; r = (q - p) / 2; tube('gurt', [(*(m + r * t).xy, SP + H * math.sqrt(max(0, 1 - t * t)) - .05) for t in np.sin(np.linspace(-math.pi / 2, math.pi / 2, 25))], .13, CUT, seg=8)
for x in X[1:3]:
    for a, b in zip(Y, Y[1:]): rib_arch((x, a, 0), (x, b, 0))
for y in Y[1:3]:
    for a, b in zip(X, X[1:]): rib_arch((a, y, 0), (b, y, 0))
for x in X[1:3]:
    for y in Y[1:3]:
        box('basis', (.86, .86, .22), (x, y, .11), CUT, bevel=.03, jitter=.008); lathe('basis2', [(.40, .22), (.42, .26), (.40, .32), (.34, .36), (.36, .41), (.30, .46)], (x, y, 0), CUT, 28)
        for k in range(4): cyl('trommel', .275 + rnd.uniform(-.006, .006), .385, (x, y, .46 + .39 * (k + .5)), CUT, 28, bevel=.018)
        lathe('kapitell', [(.27, 2.0), (.31, 2.03), (.28, 2.06), (.30, 2.10), (.42, 2.24)], (x, y, 0), CUT, 28); box('deckplatte', (.92, .92, .12), (x, y, 2.28), CUT, bevel=.025)
for x in X[1:3]:
    for y in (0, 10.5): lathe('konsole', [(.02, 1.7), (.14, 1.85), (.22, 2.02), (.30, 2.16), (.30, 2.24)], (x, y, 0), CUT, 20)
for y in Y[1:3]:
    lathe('konsole', [(.02, 1.7), (.14, 1.85), (.22, 2.02), (.30, 2.16), (.30, 2.24)], (X[0], y, 0), CUT, 20)
    lathe('konsole', [(.02, 2.02), (.09, 2.06), (.15, 2.13), (.20, 2.20), (.20, 2.26)], (X[3], y, 0), CUT, 20)  # kurz, damit die Nischen frei bleiben

# ---------------- Wände
def cutwall(o, cutters):
    for c in cutters:
        m = o.modifiers.new('c', 'BOOLEAN'); m.object = c; m.solver = 'EXACT'; lib._apply(o, m); bpy.data.objects.remove(c)
    return finish(o)
def niche(w, h, loc, rz, depth=1.2):
    n = 14; p = [(-w / 2, 0), (w / 2, 0)] + [(math.cos(a) * w / 2, h - w / 2 + math.sin(a) * w / 2) for a in np.linspace(0, math.pi, n)]
    o = prism('cut', p, depth, (0, 0, 0), CUT, bevel=0); o.data.transform(Matrix.Rotation(math.pi / 2, 4, 'X')); o.data.transform(Matrix.Translation((0, depth / 2, 0))); o.rotation_euler = (0, 0, rz); o.location = loc; bpy.context.view_layer.update(); return o
TY = [7.95, 6.6, 5.25, 3.9, 2.55]
cutwall(box('wand_r', (.6, 11.6, 4.2), (5.05, 5.25, 2.0), WALL, bevel=0), [niche(.86, 1.25, (4.75, y, .85), math.pi / 2) for y in TY])
for y in TY:
    box('n_rueck', (.1, 1.0, 1.4), (5.30, y, 1.45), CUT, bevel=0)
    arch_stones('n_bogen', .86, .82, .16, .13, (4.73, y, .85), CUT, math.pi / 2, n=7, bevel=.012, legs=True)
    box('n_bank', (.62, 1.14, .13), (4.90, y, .80), CUT, bevel=.02, jitter=.004); box('n_konsole', (.16, .30, .30), (4.68, y, .60), CUT, bevel=.03)
    lathe('n_urne', [(0, 0), (.15, 0), (.16, .03), (.10, .07), (.09, .10), (.19, .22), (.215, .34), (.19, .45), (.11, .50), (.115, .53), (.13, .55), (.06, .60), (.03, .64), (.035, .67), (0, .69)], (5.05, y, .86), CUT, 28)
box('wand_l', (.6, 11.6, 4.2), (-5.05, 5.25, 2.0), WALL, bevel=0); box('wand_s', (10.4, .6, 4.2), (0, -.3, 2.0), WALL, bevel=0)
cutwall(box('wand_n', (10.4, .6, 4.2), (0, 10.8, 2.0), WALL, bevel=0), [niche(2.0, 2.75, (0, 10.8, -.01), 0)])
arch_stones('torbogen', 2.0, 1.75, .34, .26, (0, 10.42, 0), CUT, 0, n=11, bevel=.025)
# Treppenschacht hinter dem Gitter
for i in range(7): box('stufe', (2.0, .34, .22), (0, 11.25 + i * .32, .02 + i * .21), CUT, bevel=.015, jitter=.004)
o = door('treppentuer', .98, 2.02, (0, 13.86, 1.47), 0, S['oldwood'], S['iron']); lib.arch_stones('t_bogen', .98, 1.53, .2, .16, (0, 13.84, 1.47), CUT, 0, n=9, bevel=.015); box('t_absatz', (2.0, .7, .22), (0, 13.55, 1.37), CUT, bevel=.015)
box('sch_l', (.3, 3.4, 5), (-1.15, 12.7, 2), WALL, bevel=0); box('sch_r', (.3, 3.4, 5), (1.15, 12.7, 2), WALL, bevel=0); box('sch_h', (2.6, .3, 5), (0, 14.0, 2), WALL, bevel=0); box('sch_d', (2.6, 3.4, .3), (0, 12.7, 4.3), WALL, bevel=0)

# ---------------- Boden
pit = lambda x, y: math.hypot(x, y - 5.25) < .95 or (-3.45 < x < -2.65 and 4.9 < y < 5.6)
box('untergrund', (11, 12, .1), (0, 5.25, -.32), STONE, bevel=0)
slabs('platte', -4.75, 0, 4.75, 11.1, 0, FLOOR, (.95, .72), inside=lambda x, y: not pit(x, y) and not (math.hypot(x, y - 5.25) < 1.2) and not (-3.6 < x < -2.5 and 4.75 < y < 5.75))
# Fassung um Brunnen und Geheimfach
ring('b_boden', 1.0, 1.62, .1, (0, 5.25, -.045), FLOOR, 40, bevel=.012)
box('fach_wand1', (.06, .8, .5), (-3.48, 5.25, -.25), CUT, bevel=0); box('fach_wand2', (.06, .8, .5), (-2.62, 5.25, -.25), CUT, bevel=0); box('fach_wand3', (.9, .06, .5), (-3.05, 4.86, -.25), CUT, bevel=0); box('fach_wand4', (.9, .06, .5), (-3.05, 5.64, -.25), CUT, bevel=0); box('fach_boden', (.9, .8, .06), (-3.05, 5.25, -.42), CUT, bevel=0)
for a, b, c, d in ((-3.62, 5.25, .24, 1.0), (-2.48, 5.25, .24, 1.0), (-3.05, 4.78, .92, .12), (-3.05, 5.72, .92, .12)): box('fach_rahmen', (c, d, .1), (a, b, -.045), FLOOR, bevel=.012)
box('fach_deckel', (.84, .72, .08), (-3.05, 5.25, -.04), CUT, kind='dyn', bevel=.015)

# ---------------- Brunnen mit zwölf Steinen
ring('brunnen', .78, 1.10, .62, (0, 5.25, .31), CUT, 48, bevel=.03); ring('b_tiefe', .78, .84, 3, (0, 5.25, -1.2), WALL, 32); ring('b_fuss', 1.08, 1.20, .16, (0, 5.25, .08), CUT, 48, bevel=.03)
for i in range(12):
    a0, a1 = [math.pi / 2 - 2 * math.pi * (i + k) / 12 for k in (-.47, .47)]; p = [(r * math.cos(a), r * math.sin(a)) for r, aa in ((1.16, (a0, a1)), (.72, (a1, a0))) for a in np.linspace(*aa, 5)]
    am = math.pi / 2 - 2 * math.pi * i / 12; c = Vector((.94 * math.cos(am), .94 * math.sin(am)))
    o = prism(f'wellstone_{i}', [(x - c.x, y - c.y) for x, y in p], .13, (c.x, 5.25 + c.y, .62), CUT, kind='dyn', bevel=.014)
    e = empty(f'wellglyph_{i}', (0, 0, .133), (-math.pi / 2, 0, 0)); e.parent = o; e.rotation_euler = Euler((-math.pi / 2, 0, 0)).to_matrix().to_euler(); e.rotation_euler = (Matrix.Rotation(am - math.pi / 2, 4, 'Z') @ Matrix.Rotation(-math.pi / 2, 4, 'X')).to_euler()
# ---------------- Drei Becken, eine Einheit = 7,5 cm
U = .075
for i, (cap, y) in enumerate(((12, 6.45), (7, 5.25), (5, 4.05))):
    h = cap * U; x = -4.15; z0 = .22
    box('b_sockel', (1.02, 1.0, z0), (x, y, z0 / 2), CUT, bevel=.03, jitter=.006)
    lathe('becken', [(0, z0), (.44, z0), (.45, z0 + .05), (.42, z0 + .09), (.42, z0 + h), (.46, z0 + h + .03), (.46, z0 + h + .11), (.45, z0 + h + .12), (.36, z0 + h + .12), (.35, z0 + h + .10), (.35, z0 + .06), (0, z0 + .06)], (x, y, 0), CUT, 40)
    box('mess_stab', (.03, .09, h + .04), (x + .425, y, z0 + .06 + h / 2), S['darkbrass'], bevel=.006, kind='static')
    for k in range(cap + 1): box('kerbe', (.012, .12 if k % 5 == 0 else .075, .006), (x + .445, y, z0 + .06 + k * U), S['brass'], bevel=.002, seg=1)
    b = empty(f'basin_{i}', (x, y, z0 + .06)); sphere(f'schwimmer_{i}', .026, (x + .455, y, z0 + .06), mat('koralle', color=(.62, .10, .05), rough=.3), kind='dyn', seg=16)
    empty(f'basinsign_{i}', (-4.735, y, 1.86 if i == 0 else 1.55), (0, 0, math.pi / 2)); box('tafel', (.05, .52, .52), (-4.735, y, 1.86 if i == 0 else 1.55), CUT, bevel=.02)
    if i < 2:
        y2 = (5.25, 4.05)[i]; tube('rinne', curve([(x, y - .40, z0 + h + .09), (x, y - .55, z0 + h + .02), (x, y2 + .5, (z0 + .16 + (7, 5)[i] * U))], 10), .05, S['darkbrass'], seg=8)
empty('plaque_becken', (-4.73, 7.12, 1.35), (0, 0, math.pi / 2)); box('t_becken', (.04, .50, .36), (-4.74, 7.12, 1.35), S['darkbrass'], bevel=.008)
lion = ph('lion_head', (-4.60, 5.25, 2.02), math.pi / 2, height=.42); cyl('abfluss', .07, .05, (-3.62, 6.98, .95), S['brass'], 24, kind='dyn', rot=(0, math.pi / 2, 0)); lib.bpy.data.objects['abfluss'].name = 'basin_reset'
box('abfluss_stein', (.3, .3, .95), (-3.8, 7.02, .47), CUT, bevel=.02)

# ---------------- Haken, Reliefs
for i, (p, rz, side) in enumerate((((-4.74, 1.55, 1.45), math.pi / 2, 1), ((-4.74, 9.05, 1.45), math.pi / 2, -1), ((3.45, .01, 1.45), math.pi, 1), ((4.74, 9.62, 1.45), -math.pi / 2, 1))):
    M = Matrix.Translation(p) @ Matrix.Rotation(rz, 4, 'Z'); o = box('relief', (1.22, .08, .92), (0, 0, 0), CUT, bevel=.03); o.matrix_world = M; empty(f'relief_{i}', M @ Vector((0, -.046, 0)), (0, 0, rz))
    for dx, dz, w, h in ((0, .50, 1.38, .1), (0, -.50, 1.38, .1), (.66, 0, .1, .92), (-.66, 0, .1, .92)): o = box('r_rahmen', (w, .13, h), (0, 0, 0), CUT, bevel=.02); o.matrix_world = M @ Matrix.Translation((dx, 0, dz))
    hx = side * .98; pts = [M @ Vector(v) for v in ((hx, .05, .62), (hx, -.16, .66), (hx, -.27, .60), (hx, -.29, .50), (hx, -.24, .47))]; tube('haken', curve(pts, 16), .014, S['iron'], seg=8); empty(f'hook_{i}', M @ Vector((hx, -.26, .49)), (0, 0, rz))
# ---------------- Laterne (selbst gebaut)
L = group('lantern', (.55, 1.35, .848)); z = -.36 # Ursprung am Griff, der Boden steht auf der Truhe
for a, b, c in ((.10, .03, 0), (.085, .02, .03)): cyl('l_boden', a, b, (0, 0, z + c), S['darkbrass'], 24, 'dyn', parent=L)
for k in range(6): a = k * math.pi / 3; cyl('l_stab', .006, .2, (.082 * math.cos(a), .082 * math.sin(a), z + .14), S['darkbrass'], 8, 'dyn', parent=L)
lathe('l_dach', [(.10, .24), (.105, .25), (.075, .28), (.045, .30), (.045, .33), (.055, .335), (.02, .36), (0, .362)], (0, 0, z), S['darkbrass'], 24, 'dyn', parent=L)
cyl('l_glas', .072, .19, (0, 0, z + .14), S['glass'], 24, 'dyn', parent=L); cyl('l_kerze', .022, .07, (0, 0, z + .075), S['wax'], 16, 'dyn', parent=L); torus('l_ring', .035, .004, (0, 0, -.0), S['darkbrass'], 'dyn', (math.pi / 2, 0, 0), parent=L); e = empty('lantern_flame', (0, 0, z + .135)); e.parent = L

# ---------------- Gitter mit Räderschloss
G = group('gate', (0, 10.55, 0))
for x in np.linspace(-.9, .9, 8): cyl('g_stab', .022, 2.75, (x, 0, 1.40), S['iron'], 10, 'dyn', parent=G)
for z in (.3, .95, 1.6, 2.2): box('g_quer', (1.96, .045, .06), (0, .01, z), S['iron'], bevel=.006, kind='dyn', parent=G)
cyl('schloss_platte', .74, .05, (0, -.09, 1.45), S['darkbrass'], 64, 'dyn', rot=(math.pi / 2, 0, 0), parent=G); o = ring('schloss_rand', .70, .78, .09, (0, -.10, 1.45), S['brass'], 64, 'dyn', rot=(math.pi / 2, 0, 0), parent=G)
for i in range(5):
    a = math.pi / 2 - i * 2 * math.pi / 5; x, z = .40 * math.cos(a), 1.45 + .40 * math.sin(a)
    g = group(f'gear_{i}', (x, -.16, z), parent=G); o = gear('rad', .245, 20, .035, (0, 0, 0), S['brass'], rot=(math.pi / 2, 0, 0), hole=.10, tooth=.13, parent=g); cyl('rad_f', .185, .02, (0, -.022, 0), S['darkbrass'], 48, 'dyn', rot=(math.pi / 2, 0, 0), parent=g); cyl('rad_n', .035, .05, (0, -.04, 0), S['iron'], 20, 'dyn', rot=(math.pi / 2, 0, 0), parent=g)
    for k in range(5): b = math.pi / 2 - k * 2 * math.pi / 5; e = empty(f'gearface_{i}_{k}', (.118 * math.cos(b), -.034, .118 * math.sin(b)), (0, b - math.pi / 2, 0)); e.rotation_euler = (0, -(b - math.pi / 2), 0); e.parent = g
    torus('fenster', .056, .007, (x, -.20, z + .118), S['silver'], 'dyn', (math.pi / 2, 0, 0), parent=G, seg=32)
cyl('schloss_mitte', .10, .06, (0, -.15, 1.45), S['iron'], 32, 'dyn', rot=(math.pi / 2, 0, 0), parent=G); bpy.data.objects['schloss_mitte'].name = 'gear_reset'
empty('plaque_tor', (0, 10.22, 3.02), (0, 0, 0)); box('t_tor', (1.5, .06, .3), (0, 10.26, 3.02), CUT, bevel=.02)

# ---------------- Siegel, Buchpult, Kleinzeug
g = group('seal', (0, 0, -5)); cyl('siegel', .125, .032, (0, 0, 0), S['brass'], 40, 'dyn', rot=(math.pi / 2, 0, 0), parent=g); torus('siegel_r', .115, .009, (0, -.016, 0), S['gold'], 'dyn', (math.pi / 2, 0, 0), parent=g)
for i, y in enumerate(TY): empty(f'tomb_{i}', (4.60, y, 1.02), (0, 0, -math.pi / 2)); box('tomb_halter', (.05, .34, .34), (4.67, y, 1.02), CUT, bevel=.02); cyl('tomb_mulde', .14, .012, (4.642, y, 1.02), S['iron'], 40, rot=(0, math.pi / 2, 0))
empty('seals_pit', (-3.05, 5.25, -.34)); lathe('schale', [(0, 0), (.10, 0), (.22, .05), (.27, .12), (.26, .12), (.20, .06), (.0, .015)], (-3.05, 5.25, -.39), S['brass'], 40)
empty('plaque_nische', (4.62, 5.25, .60), (0, 0, -math.pi / 2)); box('t_nische', (.03, .52, .16), (4.60, 5.25, .60), S['darkbrass'], bevel=.006)
box('pult_f', (.34, .34, .95), (1.71, 9.5, .47), CUT, bevel=.03); o = box('pult', (.62, .52, .06), (1.68, 9.5, 1.02), S['oldwood'], (0, -.32, 0), bevel=.01)
o = box('doc_chronik', (.34, .46, .07), (1.66, 9.5, 1.075), S['leather'], (0, -.32, 0), kind='dyn', bevel=.012); o = box('c_seiten', (.32, .44, .05), (1.66, 9.5, 1.095), S['paper'], (0, -.32, 0), kind='dyn', bevel=.004)
empty('plaque_haken', (-2.25, 2.70, 1.35), (0, 0, 0)); box('t_haken', (.46, .05, .32), (-2.25, 2.735, 1.35), S['darkbrass'], bevel=.008)
box('plinthe', (.5, .5, .95), (-3.55, 10.0, .475), CUT, bevel=.03); box('plinthe2', (.6, .6, .08), (-3.55, 10.0, .97), CUT, bevel=.02); empty('past_bueste', (-3.55, 10.0, 1.01))
ph('wooden_barrels_01', (1.36, .50, 0), .2, scale=.98, pick='barrel01'); ph('wooden_barrels_01', (2.08, .46, 0), 1.7, scale=.84, pick='barrel01'); ph('wooden_crate_01', (.55, 1.35, 0), .25, height=.47); ph('wooden_bucket_01', (-3.4, 3.55, 0), 1.0); ph('boulder_01', (-1.7, .55, -.1), 1.2, height=.7); ph('boulder_01', (-2.7, .35, -.05), 2.6, height=.4);
ph('brass_goblets', (4.0, 9.3 + .55, 0), 0, height=.01) if False else None
box('regalbrett', (.9, .34, .07), (-2.05, 10.36, 1.10), CUT, bevel=.02); [box('regalkonsole', (.10, .2, .2), (x, 10.40, .98), CUT, bevel=.02) for x in (-2.35, -1.75)]; ph('brass_goblets', (-2.05, 10.36, 1.135), 0, height=.27)
box('statue_sockel', (1.12, 1.06, .26), (2.72, 9.96, .13), CUT, bevel=.03); box('statue_sockel2', (1.0, .96, .08), (2.72, 9.97, .29), CUT, bevel=.02); ph('gothic_statue', (2.72, 9.95, .33), math.radians(0), height=1.32)
o = box('doc_brief', (.2, .28, .006), (.38, 1.22, .478), S['paper'], (0, 0, .5), kind='dyn', bevel=.001, seg=1)
for (x, y, r, s) in ((-4.4, .4, .3, .8), (4.45, 3.2, 1.2, .5), (-4.45, 8.1, 2, .6)): ph('rock_moss_set_01', (x, y, -.02), r, height=.22 * s + .1)

# ---------------- Kameras
cam('basins', (-1.42, 5.25, 1.95), (-4.2, 5.25, 1.08)); cam('tombs', (1.22, 5.25, 1.7), (4.7, 5.25, 1.2)); cam('gate', (0, 8.75, 1.55), (0, 10.5, 1.45)); cam('well', (0, 3.35, 2.35), (0, 5.2, .7)); 
for i, (e, t) in enumerate((((-2.6, 1.7, 1.5), (-4.74, 1.65, 1.5)), ((-2.6, 8.95, 1.5), (-4.74, 8.95, 1.5)), ((3.3, 2.2, 1.5), (3.3, 0, 1.5)), ((2.95, 9.25, 1.5), (4.74, 9.52, 1.5)))): cam(f'relief_{i}', e, t)

# ---------------- Licht
world((.10, .16, .22), .10)
light('mond', 'SPOT', (0, 5.25, 6.2), 2400, (.62, .80, 1), .25, rt=True, target=(0, 5.25, 0), spot=.62, blend=.55)
light('brunnen_glimm', 'POINT', (0, 5.25, .1), 34, (.25, .85, .75), .35)
light('treppe', 'POINT', (0, 12.2, 3.0), 70, (.55, .72, 1), .3)
light('spalt', 'AREA', (0, .45, 3.3), 45, (.55, .72, 1), .9, target=(0, 3.5, 0))
for x, y in ((-3.5, 1.5), (3.5, 5.25), (-3.5, 9), (3.5, 9)): light('fuell', 'POINT', (x, y, 2.9), 7, (.45, .66, .85), .5)
light('lat', 'POINT', (.55, 1.35, .75), 60, (1, .58, .25), .05, grp='P', rt=True)
if 'preview' in ARGS:
    bpy.context.scene.view_settings.exposure = 0
    preview('r1_a', (0.4, .7, 1.65), (-.2, 8, 1.35), 17, exposure=1.2); preview('r1_b', (2.9, 8.9, 1.65), (-3.6, 3.6, 1.0), 17, exposure=1.2); preview('r1_c', (-1.5, 6.6, 1.65), (4.75, 4.6, 1.2), 17, exposure=1.2)
if 'past' in ARGS:
    ph('marble_bust_01', (-3.55, 10.0, 1.01), math.radians(38), height=.66); light('p1', 'POINT', (.6, 7.6, 2.0), 160, (1, .62, .30), .15); light('p2', 'POINT', (-3.2, 7.4, 2.6), 60, (1, .7, .4), .2); lib.past(1, (2.7, 5.3, 1.6), (-3.6, 7.85, 1.35), 25, .9)

if 'bake' in ARGS:
    bpy.data.objects.remove(bpy.data.objects['lat']); bake(['A'], 2048, 512); export()
