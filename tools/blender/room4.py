import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib; from plants import *
reset(); lib.set_room('r4'); S = std(); pi = math.pi; sr = random.Random(12)
STONE = mat('mauer4', 'mossy_stone_wall', tile=2.0, tint=(.72, .78, .78)); CUT = mat('stein4', 'grey_plaster_03', tile=1.4, tint=(.52, .55, .53), rough=.85, normal=1.6); PATH = mat('weg4', 'grassy_cobblestone', tile=1.9, tint=(.62, .66, .66), rough=.85); SOIL = mat('erde4', 'rock_pitted_mossy', tile=.9, tint=(.30, .22, .17), rough=1, normal=2.2)
IRON = mat('eisen4', color=(.045, .075, .068), metal=.6, rough=.5, wear=True, tile=.6); WOOD = mat('holz4', 'dark_wood', tile=1.3, tint=(.36, .66, .68)); CLAY = mat('topf4', 'clay_plaster', tile=.6, tint=(.78, .50, .36)); BARK = mat('rinde4', color=(.075, .055, .042), rough=.95); GREEN = mat('stiel', color=(.07, .15, .055), rough=.6); LEAF = mat('blatt4', color=(.06, .15, .055), rough=.55, double=True); SNOW = mat('schnee', color=(.46, .53, .66), rough=.8)
W, L, E, R = 5.0, 11.0, 2.9, 5.3

# ---------------- Glashaus
# Giebel folgen dem Bogen des Glasdachs und tragen eine Abdeckung aus Haustein
prof = lambda k: [((W * max(0, math.cos(a)) ** .9 + k) * s, E + (R - E + k) * math.sin(a)) for s, A in ((1, np.linspace(0, pi / 2, 15)), (-1, np.linspace(pi / 2, 0, 15)[1:])) for a in A]
def gable(name, y, cut): cutwall(prism(name, [(-W - .16, -.2), (W + .16, -.2)] + prof(.16), .5, (0, y, 0), STONE, rot=FR, bevel=0), [cut])
gable('w_s', 0, arch_cut(1.3, 2.4, (0, 0, -.01))); gable('w_n', L + .5, arch_cut(1.7, 2.9, (0, L, -.01)))
for y0 in (-.31, L - .05):
    a, b = [(-W + .06, .7)] + prof(-.06)[::-1] + [(W - .06, .7)], [(-W - .26, .7)] + prof(.26)[::-1] + [(W + .26, .7)]; n = len(a); v = [(x, y, z) for q in (a, b) for y in (y0, y0 + .36) for x, z in q]
    mesh('giebelstein', v, [t for i in range(n - 1) for t in ((i, i + 1, n + i + 1, n + i), (2 * n + i + 1, 2 * n + i, 3 * n + i, 3 * n + i + 1), (i + 1, i, 2 * n + i, 2 * n + i + 1), (n + i, n + i + 1, 3 * n + i + 1, 3 * n + i))], CUT, smooth=30)
arch_stones('bogen_s', 1.3, 1.75, .30, .22, (0, .02, 0), CUT, 0, n=9, bevel=.02); arch_stones('bogen_n', 1.7, 2.05, .36, .28, (0, L - .03, 0), CUT, 0, n=11, bevel=.025)
for s in (-1, 1):
    box('sockel', (.36, L, .62), (s * W, L / 2, .31), CUT, bevel=.02); box('sockel_d', (.46, L, .08), (s * W, L / 2, .66), CUT, bevel=.015)
    for i, y in enumerate(np.linspace(.12, L - .12, 11)):
        tube('rippe', [(s * W, y, .66), (s * W, y, E - .25)] + [(s * (W * math.cos(a) ** .9 if a < 1.5 else 0), y, E + (R - E) * math.sin(a)) for a in np.linspace(0, pi / 2, 14)], .040 if i % 2 == 0 else .026, IRON, seg=8)
    for z in (1.4, 2.15, E): tube('riegel', [(s * W, 0, z), (s * W, L, z)], .022 if z < E else .04, IRON, seg=8)
    for a in (.42, .80, 1.18): tube('pfette', [(s * W * math.cos(a) ** .9, 0, E + (R - E) * math.sin(a)), (s * W * math.cos(a) ** .9, L, E + (R - E) * math.sin(a))], .020, IRON, seg=8)
    for y0, y1 in zip(np.linspace(.12, L - .12, 11)[:-1:2], np.linspace(.12, L - .12, 11)[2::2]): ym = (y0 + y1) / 2; tube('zierbogen', [(s * W, ym + math.cos(a) * (y1 - y0) / 2, 2.15 + .62 * math.sin(a)) for a in np.linspace(0, pi, 15)], .014, IRON, seg=6)
tube('first', [(0, 0, R), (0, L, R)], .055, IRON, seg=10)
GL = mat('scheibe', color=(.30, .42, .46), rough=.04, alpha=.07, double=True)
surface('glas_dach', lambda u, v: ((W + .01) * (abs(math.cos(pi * u)) ** .9) * (1 if u < .5 else -1), L * v, E + (R - E + .01) * math.sin(pi * u)), 28, 1, GL, 'dyn')
for s in (-1, 1): mesh('glas_w', [(s * W, 0, .68), (s * W, L, .68), (s * W, L, E), (s * W, 0, E)], [(0, 1, 2, 3)], GL, kind='dyn')
torus('kompass', .34, .018, (.1, 5.9, 4.98), S['brass'], seg=40); prism('kompass_n', [(-.03, -.30), (.03, -.30), (.03, .30), (.12, .30), (0, .56), (-.12, .30), (-.03, .30)], .02, (.1, 5.9, 4.98), S['brass'], bevel=.004); tube('k_seil', [(.1, 5.9, 4.98), (.1, 5.9, 5.28)], .008, IRON, seg=6)

# ---------------- Boden, Beete, Teich
PX, PY, PA, PB = .1, 5.9, 1.62, 1.50
def ground(u, v): x, y = -W + 2 * W * u, -.5 + 12 * v; return (x, y, .012 * noise.noise(Vector((x * 1.3, y * 1.3, 0))) - (.6 if ((x - PX) / PA) ** 2 + ((y - PY) / PB) ** 2 < 1 else 0))
surface('weg', ground, 100, 120, PATH)
def bed(x0, y0, x1, y1, h=.26):
    for (a, b, c, d) in ((x0, y0, x1, y0), (x0, y1, x1, y1), (x0, y0, x0, y1), (x1, y0, x1, y1)):
        n = max(1, round(max(abs(c - a), abs(d - b)) / .42))
        for i in range(n): t = (i + .5) / n; box('kante', ((abs(c - a) / n + .10 if a != c else .14) - .012, (abs(d - b) / n + .10 if b != d else .14) - .012, h + sr.uniform(-.015, .015)), (a + (c - a) * t, b + (d - b) * t, h / 2), CUT, bevel=.018, jitter=.008)
    surface('erde', lambda u, v: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, h - .05 + .05 * noise.noise(Vector((u * 9 * (x1 - x0), v * 9 * (y1 - y0), 3)))), 16, 16, SOIL)
bed(-4.72, 3.5, -3.45, 6.5); bed(-4.72, 7.5, -2.35, 10.7); bed(2.55, 9.35, 4.72, 10.72) if False else bed(2.0, 9.75, 3.55, 10.72); bed(3.0, .22, 4.72, 1.15)
N = 26
for i in range(N):
    a0, a1 = 2 * pi * i / N, 2 * pi * (i + 1) / N; p = [((PA + r) * math.cos(a), (PB + r) * math.sin(a)) for r, a in ((-.05, a0 + .012), (.34, a0 + .008), (.34, a1 - .008), (-.05, a1 - .012))]; prism('teichrand', p, .24 + sr.uniform(-.012, .012), (PX, PY, 0), CUT, bevel=.022)
ell = lambda k, z: [(PX + PA * k * math.cos(a), PY + PB * k * math.sin(a), z) for a in np.linspace(0, 2 * pi, 40, endpoint=False)]
v = ell(.985, .20) + ell(.97, -.35) + ell(.6, -.50) + [(PX, PY, -.52)]; f = [(r * 40 + i, r * 40 + (i + 1) % 40, (r + 1) * 40 + (i + 1) % 40, (r + 1) * 40 + i) for r in range(2) for i in range(40)] + [(80 + i, 80 + (i + 1) % 40, 120) for i in range(40)]; o = mesh('teichgrund', v, f, mat('grund4', 'rock_pitted_mossy', tile=1.4, tint=(.30, .40, .34)), smooth=60); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.reverse_faces(bm, faces=bm.faces) if o.data.polygons[-1].normal.z < 0 else None; bm.to_mesh(o.data); bm.free()
empty('water', (PX, PY, .10)); prism('n_pfeil', [(-.05, -.09), (.05, -.09), (0, .09)], .012, (PX, PY + PB + .16, .246), S['brass'], bevel=.002); empty('pond_plaque', (PX - .02, PY - PB - .345, .13)); box('p_tafel', (.62, .03, .15), (PX - .02, PY - PB - .335, .13), S['darkbrass'], bevel=.006)
# Seerosen: Reihe 0 hinten (Norden), Spalte 0 links (Westen)
PAD = mat('seerosenblatt', color=(.05, .16, .07), rough=.35, double=True); BL = mat('rosenblatt', color=(.86, .62, .74), rough=.5, emit=(.95, .45, .70), power=.55, double=True); BUD = mat('knospe', color=(.10, .22, .09), rough=.5, double=True); D = .78
for i in range(9):
    x, y = PX + (i % 3 - 1) * D, PY - (i // 3 - 1) * D * .92; g = group(f'lily_{i}', (x, y, .112)); q = sr.uniform(0, 6)
    pts = [(0, 0)] + [(.215 * (1 + .02 * math.sin(a * 5)) * math.cos(a + q), .215 * math.sin(a + q)) for a in np.linspace(.16, 2 * pi - .16, 26)]; prism('blatt', pts, .006, (0, 0, 0), PAD, 'dyn', bevel=0, parent=g)
    o = group(f'bloom_{i}', (0, 0, .012), parent=g)
    for ring_, (n, r, up) in enumerate(((8, .125, .35), (7, .10, .85), (5, .07, 1.25))):
        for k in range(n): p = surface('bl', petal_fn(r, r * .34, .5, .0), 6, 4, BL, 'dyn'); p.rotation_euler = (Matrix.Rotation(2 * pi * k / n + ring_ * .4, 3, 'Z') @ Matrix.Rotation(-up, 3, 'Y')).to_euler(); p.parent = o
    sphere('mitte', .022, (0, 0, .028), mat('pollen', color=(.9, .7, .25), rough=.6, emit=(1, .75, .3), power=1.2), 'dyn', 12, parent=o)
    b = group(f'lbud_{i}', (0, 0, .01), parent=g); lathe('kn', [(0, 0), (.026, .012), (.036, .04), (.026, .075), (0, .105)], (0, 0, 0), BUD, 10, 'dyn', parent=b)
STEM = mat('ranke4', color=(.10, .26, .10), rough=.4)
for i in range(9):
    c, r = i % 3, i // 3; x, y = PX + (c - 1) * D, PY - (r - 1) * D * .92
    for dc, dr in ((1, 0), (0, 1)):
        if c + dc < 3 and r + dr < 3: x2, y2 = PX + (c + dc - 1) * D, PY - (r + dr - 1) * D * .92; w = .05 * (1 if (i + dc) % 2 else -1); tube('staengel', curve([(x, y, .106), ((x + x2) / 2 + w * dr, (y + y2) / 2 + w * dc, .085), (x2, y2, .106)], 10), .014, STEM, 'deco', 6)
box('trittstein', (.62, .5, .16), (PX - PA - .56, PY - .1, .08), CUT, bevel=.03, jitter=.01); empty('dip_spot', (PX - PA + .12, PY - .1, .22))

# ---------------- Jahreszeitenrad
wx, wy = -1.75, 2.75
box('rad_fuss', (.62, .44, .16), (wx, wy, .08), CUT, bevel=.025); box('rad_stein', (.40, .28, .74), (wx, wy, .50), CUT, bevel=.03); box('rad_kopf', (.50, .34, .08), (wx, wy, .88), CUT, bevel=.02)
g = group('season_wheel', (wx, wy - .12, 1.42)); torus('reif', .46, .030, (0, 0, 0), S['brass'], 'dyn', FR, parent=g, seg=64); torus('reif2', .22, .014, (0, 0, 0), S['brass'], 'dyn', FR, parent=g, seg=40); cyl('scheibe', .45, .016, (0, .01, 0), S['darkbrass'], 64, 'dyn', FR, parent=g); cyl('nabe', .055, .08, (0, -.02, 0), S['iron'], 24, 'dyn', FR, parent=g)
for k in range(8): a = k * pi / 4 + pi / 8; tube('speiche', [(.05 * math.cos(a), -.012, .05 * math.sin(a)), (.45 * math.cos(a), -.012, .45 * math.sin(a))], .010, S['brass'], 'dyn', 8, parent=g); sphere('griff', .032, (.53 * math.cos(a), 0, .53 * math.sin(a)), WOOD, 'dyn', 14, parent=g)
for k in range(4): a = k * pi / 2; e = empty(f'season_{k}', (-.33 * math.sin(a), -.008, .33 * math.cos(a)), (0, -a, 0)); e.parent = g
tube('rad_buegel', [(wx - .18, wy + .02, .9), (wx - .12, wy + .06, 1.42), (wx, wy + .06, 1.50), (wx + .12, wy + .06, 1.42), (wx + .18, wy + .02, .9)], .022, IRON, seg=8); prism('zeiger', [(-.05, .12), (.05, .12), (0, 0)], .02, (wx, wy - .13, 1.955), S['gold'], rot=FR, bevel=.003); tube('z_arm', [(wx, wy + .06, 1.46), (wx, wy + .05, 2.02), (wx, wy - .13, 2.05)], .014, IRON, seg=8)

# ---------------- Arbeitstisch mit Tagebuch, Pferd, Dolch
bx, by = -3.0, .55
box('at_platte', (2.5, .72, .06), (bx, by, .86), WOOD, bevel=.012, jitter=.004); box('at_brett', (2.3, .6, .04), (bx, by, .28), WOOD, bevel=.01); [box('at_bein', (.09, .09, .84), (bx + a * 1.14, by + b * .28, .42), WOOD, bevel=.012) for a in (-1, 1) for b in (-1, 1)]
g = group('doc_garten', (bx + .72, by - .08, .895), (0, 0, pi + .12)); box('einband', (.44, .31, .018), (0, 0, 0), S['leather'], bevel=.005, kind='dyn', parent=g)
for s in (-1, 1): prism('seiten', [(0, 0), (s * .21, 0), (s * .21, .012), (s * .10, .028), (s * .02, .024), (0, .010)][::s], .285, (0, .143, .009), S['paper'], 'dyn', FR, .001, parent=g)
ph('horse_statue_01', (bx - .05, by + .06, .89), pi + .3, height=.34, maxtris=9000); ph('ornate_medieval_dagger', (bx - .72, by + .02, .985), 0, scale=1.05, pick='!scabbard', rot=(pi / 2 + .02, 0, .9) if False else (0, .16, .5)).location.z = .82
empty('cat_spot', (bx + .30, by + .08, .891), (-pi / 2, 0, 0)); [ph('planter_pot_clay', (bx + dx, by - .05, z), dx, scale=s) for dx, z, s in ((-.8, .30, 1.0), (-.8, .47, .95), (-.35, .30, .9), (.5, .30, 1.1))]; ph('wooden_bucket_01', (-1.35, .5, 0), .6)
candle((bx - 1.02, by + .16, .89), .16, .026, S['brass'], power=16, grp='B'); candle((bx + 1.05, by + .2, .89), .10, .026, S['brass'], power=12, grp='B')
light('sued', 'POINT', (.9, 1.7, 2.5), 46, (1, .66, .36), .3, grp='B'); light('schrank_l', 'POINT', (3.3, 9.1, 1.9), 9, (1, .66, .36), .2, grp='B')
# Kompost
for i in range(70): a, r = sr.uniform(0, 6.28), abs(sr.gauss(0, .26)); z = .44 * math.exp(-(r / .33) ** 2); o = sphere('kompost', sr.uniform(.05, .12), (4.0 + r * math.cos(a), 2.55 + r * math.sin(a), z), SOIL if i % 3 else mat('laub_alt', color=(.16, .09, .035), rough=1), seg=8); roughen(o, .06, 9)
for a in (0, pi / 2, pi): box('k_latte', (1.1, .035, .14), (4.0 + .58 * math.cos(a + pi / 2) * (0 if a == pi / 2 else 1) if False else 4.0, 2.55 + (.6 if a == 0 else -.6), .3 if a != pi / 2 else .12), WOOD, bevel=.008)
[box('k_pfahl', (.07, .07, .6), (4.0 + a * .55, 2.55 + b * .6, .3), WOOD, bevel=.01) for a in (-1, 1) for b in (-1, 1)]

# ---------------- Bohnenbeet mit Rankgitter
tx = -4.55
for y in (3.85, 4.6, 5.35, 6.1): tube('gitter', [(tx, y, .2), (tx, y, 2.5)], .016, WOOD, seg=6)
for z in (.6, 1.1, 1.6, 2.1, 2.45): tube('gitter_q', [(tx + .02, 3.7, z), (tx + .02, 6.25, z)], .012, WOOD, seg=6)
def leafquad(c, d, n, s, acc): d = d.normalized(); n = (n - d * n.dot(d)).normalized(); w = d.cross(n); b = len(acc[0]); acc[0].extend([c, c + d * s * .35 + w * s * .30 + n * s * .05, c + d * s, c + d * s * .35 - w * s * .30 + n * s * .05, c + d * s * .5]); acc[1].extend([(b, b + 1, b + 4), (b + 1, b + 2, b + 4), (b + 2, b + 3, b + 4), (b + 3, b, b + 4)])
def build(acc, name, m, parent=None, kind='dyn'): me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in acc[0]], [], acc[1]); me.materials.append(m); me.update(); o = bpy.data.objects.new(name, me); link(o, kind, parent); return finish(o, 0, smooth=70)
rv = lambda k=1: Vector((sr.uniform(-1, 1), sr.uniform(-1, 1), sr.uniform(-1, 1))) * k
VI = mat('ranke_gruen', color=(.08, .20, .07), rough=.5, double=True); VD = mat('ranke_tot', color=(.17, .11, .05), rough=.95, double=True); VS = mat('ranke_stiel', color=(.09, .14, .05), rough=.7)
for nm, ml, ms, droop in (('vine_green', VI, VS, 0), ('vine_dead', VD, VD, 1)):
    sr.seed(5); g = group(nm, (0, 0, 0)); acc = ([], [])
    for k in range(5):
        y = 5.0 + (k - 2) * .30; pts = [Vector((-4.12 + sr.uniform(-.05, .05), 5.0 + (k - 2) * .05, .22))]
        for j in range(1, 9): t = j / 8; pts.append(Vector((-4.12 + (tx + .05 + 4.12) * min(1, t * 2.2) + sr.uniform(-.03, .05), y + (k - 2) * .16 * t * 3 + sr.uniform(-.14, .14), .22 + 2.15 * t * (1 - .12 * abs(k - 2)))))
        path = curve(pts, 40); tube('v', path, .013, ms, 'dyn', 6, taper=.35, parent=g)
        for p in path[4:]:
            if sr.random() < .85: leafquad(p, Vector((1.0, sr.uniform(-1, 1), sr.uniform(-.6, .7) - droop * 1.4)), Vector((.6, 0, 1)) + rv(.4), sr.uniform(.10, .19) * (.6 if droop else 1), acc)
    build(acc, 'laub_' + nm, ml, g)
g = group('vine_pod', (-4.32, 4.98, 1.34)); tube('schote', curve([(0, 0, .20), (.05, .01, .10), (.05, 0, -.06), (.02, -.01, -.22)], 16), .055, mat('schote_reif', color=(.42, .50, .22), rough=.5, emit=(.55, .75, .25), power=.22), 'dyn', 14, taper=.35, parent=g); tube('ps', curve([(0, 0, .19), (-.05, 0, .29), (-.13, .01, .35), (-.24, .03, .33)], 14), .010, VS, 'dyn', 7, parent=g); acc = ([], []); [leafquad(Vector((-.05 - .05 * k, .01 * (-1) ** k, .29 + .02 * k)), Vector((.7, (-1) ** k * .9, .35 - .3 * k)), Vector((.5, 0, 1)), .15, acc) for k in range(4)]; build(acc, 'ps_laub', VI, g)
[sphere('bohne', .046, (.075, 0, .08 - i * .09), mat('schote_reif'), 'dyn', 12, parent=g) for i in range(3)]
g = group('sprout', (-4.10, 5.0, .22)); acc = ([], []); [leafquad(Vector((0, 0, .09)), Vector((math.cos(a), math.sin(a), .6)), Vector((0, 0, 1)), .10, acc) for a in (.3, 3.4)]; build(acc, 'keim', VI, g); tube('ks', [(0, 0, -.02), (.005, 0, .10)], .006, VS, 'dyn', 6, parent=g); lathe('huegel', [(.16, -.02), (.10, .02), (0, .035)], (0, 0, 0), SOIL, 16, 'dyn', parent=g)
empty('bed_spot', (-4.05, 5.0, .35))
# Mondbohnenstrauch mit Kapseln
g0 = Vector((-3.9, 8.55, .2)); acc = ([], [])
for k in range(9): a = k * .7; q = g0 + Vector((math.cos(a) * .55, math.sin(a) * .62, sr.uniform(.9, 1.35))); pa = curve([g0, g0.lerp(q, .5) + Vector((0, 0, .2)), q], 12); tube('ast', pa, .014, BARK, seg=6, taper=.4); [leafquad(p, rv() + Vector((0, 0, .1)), Vector((0, 0, 1)) + rv(.5), sr.uniform(.09, .15), acc) for p in pa[4:] for _ in range(2)]
build(acc, 'busch_laub', LEAF)
for nm, em in (('pods_green', None), ('pods_ripe', (.45, .65, 1))):
    g = group(nm, (0, 0, 0)); sr.seed(8); m = mat(nm, color=(.12, .22, .08) if not em else (.30, .26, .16), rough=.6)
    for k in range(9): a = k * .7; q = g0 + Vector((math.cos(a) * .55, math.sin(a) * .62, sr.uniform(.72, 1.1))); lathe('kapsel', [(0, -.09), (.030, -.05), (.040, 0), (.024, .05), (0, .07)], q, m, 10, 'dyn', parent=g); em and sphere('korn', .024, q + Vector((.028, 0, -.02)), mat('korn_l', color=(.8, .9, 1), emit=em, power=1.6), 'dyn', 10, parent=g)
empty('seed_spot', (-3.9, 8.55, .95))

# ---------------- Efeu mit Gießkanne
ex, ey, ez = 4.80, 4.1 - .0, 1.35; ey = .16
CX, CY = 1.9, .10; empty('can_spot', (CX, CY + .13, 1.15), (0, 0, pi)); tube('k_haken', [(CX, .0, 1.32), (CX, .16, 1.34), (CX, .18, 1.29)], .010, IRON, seg=6)
for nm, m, n, sc in (('ivy_green', mat('efeu', color=(.035, .11, .035), rough=.4, double=True), 950, 1.0), ('ivy_dead', mat('efeu_tot', color=(.16, .11, .07), rough=.9, double=True), 190, .6)):
    acc = ([], []); g = group(nm, (0, 0, 0))
    for _ in range(n): a, r = sr.uniform(0, 6.28), abs(sr.gauss(0, 1)) ** .8 * .42; x, z = CX + r * math.cos(a) * 1.0, 1.15 + r * math.sin(a) * 1.25; y = .05 + (.30 * math.exp(-(r / .33) ** 2) if nm == 'ivy_green' else .03) + sr.uniform(0, .07); (z > .05) and leafquad(Vector((x, y, z)), Vector((sr.uniform(-1, 1), .35, sr.uniform(-1.2, .3))), Vector((0, 1, .3)) + rv(.4), sr.uniform(.08, .15) * sc, acc)
    build(acc, 'laub_' + nm, m, g)
for k in range(9): x = CX + sr.uniform(-.7, .7); tube('efeu_ast', curve([(x, .03, .0), (x + sr.uniform(-.2, .2), .05, .8), (CX + (x - CX) * .6 + sr.uniform(-.2, .2), .05, 1.5), (x + sr.uniform(-.3, .3), .04, 2.3)], 14), .012, BARK, seg=6, taper=.4)

# ---------------- Acht Töpfe auf zwei Stufen (von Westen gesehen links = Norden)
P = [(5, 0, 1, 0x7fd8ff), (5, 1, 0, 0xff8a5c), (6, 0, 0, 0xffd86b), (6, 1, 1, 0x9dff9a), (5, 0, 0, 0xc9a0ff), (6, 1, 0, 0xff6f91), (6, 0, 1, 0xf2f2ff), (5, 1, 1, 0x5cf0d0)]
box('stufe1', (.52, 3.5, .56), (4.02, 5.9, .28), CUT, bevel=.02); box('stufe2', (.56, 3.5, 1.02), (4.54, 5.9, .51), CUT, bevel=.02); THORN = mat('dorn4', color=(.34, .05, .05), rough=.4); PL = mat('blatt_topf', color=(.075, .20, .075), rough=.45, double=True)
for i, (n, opp, th, col) in enumerate(P):
    x, y, z = (4.02 if i < 4 else 4.50), 7.2 - (i % 4) * .86, .56 if i < 4 else 1.02; sr.seed(20 + i)
    lathe('topf', [(0, 0), (.095, 0), (.125, .17), (.140, .17), (.142, .205), (.120, .205), (.112, .165), (0, .165)], (x, y, z), CLAY, 28); cyl('topf_erde', .114, .01, (x, y, z + .168), SOIL, 20, bevel=.001); e = empty(f'potnum_{i}', (x - .1185, y, z + .085)); e.rotation_euler = (Matrix.Rotation(-pi / 2, 3, 'Z') @ Matrix.Rotation(-.17, 3, 'X')).to_euler()
    g = group(f'plant_{i}', (x, y, z + .165)); H = .40; lean = sr.uniform(-.03, .03); st = lambda t: Vector((-.05 * t * t, lean * t, H * t)); tube('stiel', [st(t) for t in np.linspace(0, 1, 14)], .0085, GREEN, 'dyn', 8, taper=.7, parent=g)
    ts = (.24, .46, .68) if opp else (.20, .34, .48, .62, .76)
    for k, t in enumerate(ts):
        for s in ((1, -1) if opp else ((1,) if k % 2 else (-1,))): lf = surface('bl', petal_fn(.135 * (1.1 - t * .4), .042, .35, .45), 8, 5, PL, 'dyn'); lf.rotation_euler = (Matrix.Rotation(s * pi / 2 + (.0 if s > 0 else 0) + sr.uniform(-.12, .12), 3, 'Z') @ Matrix.Rotation(-.45, 3, 'Y')).to_euler(); lf.location = st(t); lf.parent = g
    if th:
        for k in range(13): t = .10 + k * .062; a = k * 2.4 + .6; c = st(t); d = Vector((math.cos(a), math.sin(a), .25)); o = tube('dorn', [c + d * .005, c + d * .036], .0062, THORN, 'dyn', 6, taper=.08, parent=g)
    c = hexrgb(col); h = flower_head(str(i), n, col, .092, g, st(1), glow=.8); h.name = f'flower_{i}'; h.rotation_euler = (Matrix.Rotation(-.95, 3, 'Y')).to_euler()
    b = group(f'bud_{i}', st(1), parent=g); lathe('kn', [(0, 0), (.018, .01), (.024, .035), (.014, .065), (0, .085)], (0, 0, 0), BUD, 10, 'dyn', parent=b); empty(f'cam_pot_{i}', (x - .74, y, z + .52)); empty(f'tgt_pot_{i}', (x - .02, y, z + .40))
# ---------------- Schrank des Gärtners
sx, sy = 4.52, 9.1; g = group('schrank', (0, 0, 0)); box('s_rueck', (.03, 1.1, 1.95), (sx + .24, sy, 1.0), WOOD, bevel=0); [box('s_seite', (.5, .04, 1.95), (sx, sy + s * .55, 1.0), WOOD, bevel=.008) for s in (-1, 1)]; [box('s_brett', (.48, 1.08, .035), (sx, sy, z), WOOD, bevel=.006) for z in (.10, .72, 1.30, 1.95)]; box('s_sims', (.60, 1.26, .08), (sx, sy, 2.02), WOOD, bevel=.02); box('s_fuss', (.54, 1.16, .10), (sx, sy, .05), WOOD, bevel=.015)
for s, nm in ((1, 'cab_l'), (-1, 'cab_r')):
    g = group(nm, (sx - .265, sy + s * .56, .12)); box('ct', (.03, .55, 1.80), (0, -s * .278, .90), WOOD, bevel=.008, kind='dyn', parent=g); [box('cf', (.012, .40, h), (-.018, -s * .278, z), mat('holz4b', 'dark_wood', tile=1.1, tint=(.5, .84, .84)), bevel=.012, kind='dyn', parent=g) for z, h in ((.48, .74), (1.36, .74))]; sphere('ck', .02, (-.035, -s * .505, .93), S['brass'], 'dyn', 14, parent=g)
box('doc_schluessel', (.20, .30, .05), (sx - .05, sy + .24, 1.345), S['leather'], (0, 0, .15), .008, 'dyn'); o = tube('doc_rezept', [(sx - .06, sy - .38, 1.35), (sx - .06, sy - .08, 1.35)], .032, S['paper'], 'dyn', 14); [ph('planter_pot_clay', (sx + .02, sy + dy, .74), dy, scale=.8) for dy in (-.25, .15)]; [bottle((sx + .05, sy + dy, .12), h, .05, c) for dy, h, c in ((-.3, .3, (.02, .08, .05)), (-.12, .22, (.12, .06, .02)), (.2, .34, (.03, .05, .09)))]

# ---------------- Bäume
def tree(x, y, h, seed, name):
    r = random.Random(seed); tips = []
    def branch(p, d, l, rad, dep):
        pts = [p]; q = Vector(p); dd = Vector(d)
        for k in range(5): dd = (dd + Vector((r.uniform(-.22, .22), r.uniform(-.22, .22), r.uniform(-.05, .18)))).normalized(); q = q + dd * l / 5; pts.append(q.copy())
        tube('stamm', pts, rad, BARK, seg=8 if dep < 2 else 5, taper=.55)
        if dep == 3: tips.extend(pts[1:]); return
        for k in range(3 if dep else 4): a = r.uniform(0, 6.28); nd = (dd * .75 + Vector((math.cos(a), math.sin(a), r.uniform(.0, .5))) * .8).normalized(); branch(pts[-1 if k else -2], nd, l * r.uniform(.55, .72), rad * .52, dep + 1)
    branch(Vector((x, y, .15)), (0, 0, 1), h, .085, 0); return tips
tips = tree(-3.35, 9.5, 1.55, 3, 'a') + tree(2.75, 10.25, 1.35, 9, 'b')
tips = [t for t in tips if abs(t.x) < 4.75 and t.y < 10.85]
def crown(name, m, n, s0, s1, seed):
    q = random.Random(seed); acc = ([], [])
    for _ in range(n): p = q.choice(tips) + Vector((q.gauss(0, .09), q.gauss(0, .09), q.gauss(0, .08))); leafquad(p, Vector((q.uniform(-1, 1), q.uniform(-1, 1), q.uniform(-1, .3))), Vector((q.uniform(-.5, .5), q.uniform(-.5, .5), 1)), q.uniform(s0, s1), acc)
    return build(acc, name, m)
crown('krone', mat('krone', color=(.07, .16, .05), rough=.55, double=True), 2600, .07, .13, 1); crown('krone2', mat('krone2', color=(.10, .19, .05), rough=.55, double=True), 1400, .07, .12, 2); crown('bluetenbaum', mat('bluetenbaum', color=(.85, .62, .70), rough=.6, double=True, emit=(.9, .5, .65), power=.10), 1900, .04, .075, 4)
acc = ([], []); q = random.Random(6)
for _ in range(900):
    x, y = q.uniform(-4.7, 4.7), q.uniform(.2, 10.8)
    if ((x - PX) / (PA + .3)) ** 2 + ((y - PY) / (PB + .3)) ** 2 < 1: continue
    a = q.uniform(0, 6.28); leafquad(Vector((x, y, .03 + (.24 if x < -3.4 and (3.5 < y < 6.5 or y > 7.5) else 0))), Vector((math.cos(a), math.sin(a), .1)), Vector((q.uniform(-.4, .4), q.uniform(-.4, .4), 1)), q.uniform(.07, .13), acc)
build(acc, 'falllaub', mat('falllaub', color=(.42, .16, .035), rough=.85, double=True)); acc = ([], [])
for _ in range(130):  # Grasbüschel aus schmalen, gebogenen Halmen
    x, y = q.uniform(-4.66, -2.42), q.uniform(3.56, 10.6)
    if 6.42 < y < 7.58 or (y < 6.6 and x > -3.52): continue
    for _ in range(q.randint(5, 9)):
        a = q.uniform(0, 6.28); d = Vector((math.cos(a), math.sin(a), 0)); w = Vector((-d.y, d.x, 0)) * q.uniform(.0035, .006); h, l = q.uniform(.06, .15), q.uniform(.02, .08); p = Vector((x, y, .20)) + d * q.uniform(0, .025); b = len(acc[0]); m1, m2 = p + Vector((0, 0, h * .55)) + d * l * .3, p + Vector((0, 0, h)) + d * l
        acc[0].extend([p - w, p + w, m1 + w * .8, m1 - w * .8, m2]); acc[1].extend([(b, b + 1, b + 2), (b, b + 2, b + 3), (b + 3, b + 2, b + 4)])
build(acc, 'gras', mat('halm', color=(.075, .15, .05), rough=.7, double=True))
# Schnee und Eis
def snowbed(x0, y0, x1, y1, z): surface('sch', lambda u, v: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z + .09 * (math.sin(pi * u) * math.sin(pi * v)) ** .4 + .03 * noise.noise(Vector((u * 5, v * 5 + x0, 1)))), 14, 14, SNOW, 'dyn')
before = set(bpy.data.objects)
for b_ in ((-4.72, 3.5, -3.45, 6.5), (-4.72, 7.5, -2.35, 10.7), (2.0, 9.75, 3.55, 10.72), (3.0, .22, 4.72, 1.15)): snowbed(*b_, .20)
surface('sch', lambda u, v: (-W + 2 * W * u, 11 * v, -.022 + .075 * max(0, noise.noise(Vector((u * 6, v * 7, 7))) + .28) + .020 * noise.noise(Vector((u * 34, v * 38, 2))) + .012 * noise.noise(Vector((u * 90, v * 100, 4))) - (.3 if ((-W + 2 * W * u - PX) / (PA + .36)) ** 2 + ((11 * v - PY) / (PB + .36)) ** 2 < 1 else 0)), 130, 142, SNOW, 'dyn')
o = lathe('sch', [(PA - .02, .235), (PA + .10, .275), (PA + .26, .27), (PA + .34, .22)], (PX, PY, 0), SNOW, 40, 'dyn'); o.scale = (1, PB / PA, 1)
box('sch', (2.4, .62, .05), (bx, by - .02, .905), SNOW, bevel=.02, kind='dyn') if False else None; box('sch', (.5, .34, .05), (wx, wy, .94), SNOW, bevel=.02, kind='dyn')
bpy.context.view_layer.update(); sn = [o for o in bpy.data.objects if o not in before]; join(sn, 'schnee')
o = cyl('eis', PA * .985, .02, (PX, PY, .118), mat('eis', color=(.45, .62, .72), rough=.16, alpha=.62), 48, 'dyn', bevel=.002); o.scale = (1, PB / PA, 1)
# ---------------- Schmuckpflanzen
for id, loc, rz, h, pick in (('fern_02', (-4.2, 10.1, .2), 0, .42, 'fern_02_a'), ('fern_02', (-2.9, 8.3, .2), 1.3, .36, 'fern_02_b'), ('fern_02', (4.1, .62, .2), 2.2, .40, 'fern_02_a'), ('calathea_orbifolia_01', (3.4, .66, .2), 0, .42, '01_a'), ('fern_02', (3.2, 10.3, .2), 2, .35, 'fern_02_b'), ('calathea_orbifolia_01', (-2.85, 10.2, .2), 2, .40, '01_b'), ('calathea_orbifolia_01', (-4.2, 6.15, .2), 1, .34, '01_a'), ('anthurium_botany_01', (-2.7, 9.0, .2), 1, .45, '_a')): ph(id, loc, rz, height=h, pick=pick, maxtris=7000)
ph('potted_plant_02', (1.35, .62, 0) if False else (-4.35, 2.35, 0), .5, height=1.0, maxtris=16000); ph('potted_plant_01', (4.35, 3.55, 0), 1.0, height=1.35, maxtris=18000); ph('painted_wooden_bench', (2.55, 8.75, 0) if False else (-4.45, 1.45, 0) if False else (3.0, 3.6, 0) if False else (-2.0, 7.35, 0) if False else (4.3, 7.95, 0), -pi / 2, scale=.0001 if False else .9)
for (x, y) in ((-2.95, 7.0), (1.62, 9.45), (2.6, 1.7)):  # Laternenpfähle
    lathe('lp', [(0, 0), (.11, 0), (.11, .05), (.05, .09), (.028, .16), (.024, 1.55), (.05, 1.58), (.05, 1.62), (0, 1.62)], (x, y, 0), IRON, 14); [tube('lb', [(x + .08 * math.cos(a), y + .08 * math.sin(a), 1.64), (x + .10 * math.cos(a), y + .10 * math.sin(a), 1.90)], .006, IRON, seg=5) for a in np.linspace(0, 2 * pi, 6, endpoint=False)]; lathe('ld', [(.12, 1.90), (.13, 1.91), (.05, 1.98), (.015, 2.03), (0, 2.05)], (x, y, 0), IRON, 12); candle((x, y, 1.63), .12, .028, power=34, grp='B')
# ---------------- Dornen vor dem letzten Tor
TH = mat('dornen', 'rock_pitted_mossy', tile=.35, tint=(.20, .15, .17), rough=.95, normal=2); TS = mat('dornspitze', color=(.16, .045, .05), rough=.6)
for side, nm in ((-1, 'thorns_l'), (1, 'thorns_r')):
    g = group(nm, (side * 1.05, L - .32, 0)); r = random.Random(31 + side)
    for k in range(10):
        z0 = r.uniform(.0, .4); z1 = .25 + k * .27; y0 = r.uniform(-.14, .12); rad = r.uniform(.032, .07)
        pts = curve([(r.uniform(-.1, .2) * -side, y0, z0 * .4), (-side * .25, y0 - .10, z1 * .55), (-side * r.uniform(.7, 1.1), y0 + r.uniform(-.12, .10), z1), (-side * r.uniform(1.2, 1.75), y0 + .05, z1 + r.uniform(-.25, .45))], 26); tube('dv', pts, rad, TH, 'dyn', 8, taper=.35, parent=g)
        for j in range(2, 25): p = Vector(pts[j]); a = r.uniform(0, 6.28); d = Vector((math.cos(a) * .5, -abs(math.sin(a)), math.cos(a))).normalized(); q = 1 - .6 * j / 25; tube('ds', [p + d * rad * q * .7, p + d * (rad * q + .075 * q + .03)], .016 * q + .004, TS, 'dyn', 6, taper=.06, parent=g)
for i in range(7): box('n_stufe', (1.7, .34, .22), (0, L + .75 + i * .32, .02 + i * .21), CUT, bevel=.015)
box('n_l', (.3, 3.2, 5), (-1.0, L + 2.0, 2), CUT, bevel=0); box('n_r', (.3, 3.2, 5), (1.0, L + 2.0, 2), CUT, bevel=0); box('n_h', (2.4, .3, 5), (0, L + 3.4, 2), CUT, bevel=0); box('n_d', (2.4, 3.2, .3), (0, L + 2.0, 4.2), CUT, bevel=0)
box('s_b', (1.5, 2, .1), (0, -1.4, -.06), CUT, bevel=0); box('s_l', (.2, 2, 3), (-.75, -1.4, 1.4), CUT, bevel=0); box('s_r', (.2, 2, 3), (.75, -1.4, 1.4), CUT, bevel=0); box('s_h', (1.7, .2, 3), (0, -2.4, 1.4), CUT, bevel=0); box('s_d', (1.7, 2, .2), (0, -1.4, 2.7), CUT, bevel=0)

# ---------------- Kameras
cam('pond', (PX, 3.55, 2.65), (PX, 5.78, .1)); cam('sky', (.48, 4.96, 1.4), (.48, 4.93, 9)); cam('pots', (2.35, 5.9, 1.72), (4.3, 5.9, 1.10))
# ---------------- Licht
world((.10, .17, .30), .62)
light('mond', 'SPOT', (11, -6.5, 17), 26000, (.58, .74, 1), .25, rt=True, target=(0, 5.6, 0), spot=.62, blend=.2)
light('glanz', 'POINT', (PX, PY, .35), 7, (.35, .75, .9), .6); light('gang_n', 'POINT', (0, L + 2.2, 2.9), 34, (.55, .45, 1), .2); light('gang_s', 'POINT', (0, -1.4, 2.0), 12, (1, .62, .32), .2)
hide = ('schnee', 'falllaub', 'krone', 'krone2', 'bluetenbaum', 'eis', 'vine_', 'ivy_', 'pods_', 'laub_', 'busch')
if 'preview' in ARGS or 'past' in ARGS:
    for o in bpy.data.objects:
        if o.name.startswith(('schnee', 'eis', 'bluetenbaum', 'falllaub')) or 'dead' in o.name or (o.parent and 'dead' in o.parent.name): o.hide_render = True
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = .62
if 'preview' in ARGS:
    preview('r4_a', (0, .5, 1.65), (.2, 7, 1.5), 16, exposure=1.2); preview('r4_b', (-2.2, 9.6, 1.65), (2.4, 3.2, 1.2), 16, exposure=1.2); preview('r4_c', (2.2, 6.1, 1.65), (-4.4, 5.2, 1.2), 17, exposure=1.2); preview('r4_d', (2.35, 5.9, 1.72), (4.3, 5.9, 1.1), 22, exposure=1.2)
if 'past' in ARGS: ph('concrete_cat_statue', (bx + .30, by + .08, .89), pi - .25, height=.40, maxtris=9000); light('p', 'POINT', (bx + .3, 2.4, 1.9), 60, (1, .72, .42), .15); lib.past(4, (bx + .1, 2.55, 1.52), (bx + .0, .4, 1.05), 26, .9)
if 'bake' in ARGS: bake(['A', 'B'], 2048, 256); export()
