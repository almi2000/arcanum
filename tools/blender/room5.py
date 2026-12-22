import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib
reset(); lib.set_room('r5'); S = std(); pi = math.pi; sr = random.Random(21)
WALL = mat('mauer5', 'grey_plaster_03', tile=2.2, tint=(.40, .42, .46), rough=.9, normal=1.5); CUT = mat('stein5', 'grey_plaster_03', tile=1.4, tint=(.56, .57, .60), rough=.8, normal=1.6); FLOOR = mat('boden5', 'slate_floor_02', tile=2.4, tint=(.46, .48, .54), rough=.75); WOOD = mat('holz5', 'dark_wood', tile=1.3, tint=(.36, .66, .70)); DARK = mat('holz5d', 'dark_wood', tile=1.7, tint=(.22, .42, .46), normal=1.3)
INK = mat('schwarzstein', 'grey_plaster_03', tile=.9, tint=(.085, .085, .11), rough=.55, normal=1.2); IRON = S['iron']; RUG = mat('teppich5', 'velour_velvet', tile=.5, tint=(.10, .16, .40), rough=1); B = Books([mat(f'bk{i}', color=c, rough=.6) for i, c in enumerate([(.15, .025, .02), (.03, .075, .04), (.028, .042, .095), (.13, .055, .022), (.25, .14, .045), (.42, .35, .23)])], S['gold'])
R0, N, H, HB = 5.2, 10, 4.4, 1.0

# ---------------- Rundbau mit zehn Bögen, Süden (Bucht 0) ist der Aufgang
chord = 2 * R0 * math.sin(pi / N)
for i in range(N):
    a = -pi / 2 + i * 2 * pi / N; c = Vector((math.cos(a), math.sin(a), 0)); rz = a - pi / 2; ap = R0 * math.cos(pi / N); p = c * (ap + .25)
    w, h = (1.35, 2.5) if i == 0 else (2.15, 2.52)
    o = box('wand', (chord + .34, .5, H), (p.x, p.y, H / 2), WALL, (0, 0, rz), bevel=0); bpy.context.view_layer.update(); cutwall(o, [arch_cut(w, h, (p.x, p.y, -.01 if i == 0 else HB), rz)])
    arch_stones(f'bogen_{i}', w, h - w / 2 + (0 if i == 0 else HB), .30, .24, (c.x * ap, c.y * ap, 0), CUT, rz, n=9 if i == 0 else 13, bevel=.02)
    if i: box('sims', (2.6, .72, .10), (c.x * (ap + .22), c.y * (ap + .22), HB - .03), CUT, (0, 0, rz), .022)
    b = a + pi / N; q = Vector((math.cos(b), math.sin(b), 0)) * 4.94
    lathe('dienst', [(0, 0), (.27, 0), (.27, .12), (.21, .20), (.17, .26), (.165, 3.30), (.20, 3.36), (.18, 3.42), (.25, 3.62), (.30, 3.70), (.30, 3.80), (0, 3.80)], (q.x, q.y, 0), CUT, 20)
    tube('rippe', [(q.x * k, q.y * k, 3.72 + 3.75 * math.sin(math.acos(min(1, k))) ** 1.15) for k in np.linspace(1, .10, 18)], .085, CUT, seg=8)
def dome(u, v): k = 1.045 * (1 - v) + .02; return (4.94 * k * math.cos(2 * pi * u), 4.94 * k * math.sin(2 * pi * u), 3.84 + 3.75 * math.sin(math.acos(min(1, k / 1.045))) ** 1.15)
surface('kuppel', dome, 60, 22, mat('kuppel5', 'grey_plaster_03', tile=2.6, tint=(.20, .23, .33), rough=.95), flip=True)
ring('schluss', .16, .50, .30, (0, 0, 7.42), CUT, 24, bevel=.03); ring('kranz', 4.76, 5.25, .16, (0, 0, 4.0), CUT, 60, bevel=.03)

# ---------------- Boden, Bannkreis, Podest
surface('boden', lambda u, v: (5.6 * math.sqrt(u) * math.cos(2 * pi * v), 5.6 * math.sqrt(u) * math.sin(2 * pi * v), .006 * noise.noise(Vector((u * 14, v * 20, 0)))), 14, 60, FLOOR, flip=False)
ring('kreis_stein', .46, 2.12, .05, (0, 0, .008), INK, 96, bevel=.006)
for r, k in ((2.08, .016), (1.42, .010), (.62, .010)): torus('kreis_messing', r, k, (0, 0, .034), S['brass'], seg=96, seg2=8)
for k in range(4): a = k * pi / 2; tube('kreis_steg', [(.62 * math.cos(a + pi / 4), .62 * math.sin(a + pi / 4), .034), (2.08 * math.cos(a + pi / 4), 2.08 * math.sin(a + pi / 4), .034)], .008, S['brass'], seg=6)
for k in range(12): a = k * pi / 6 + pi / 12; tube('kreis_strahl', [(.66 * math.cos(a), .66 * math.sin(a), .034), (1.38 * math.cos(a), 1.38 * math.sin(a), .034)], .004, S['brass'], seg=5)
ring('stumpf', .40, .52, .16, (0, 0, .08), CUT, 40, bevel=.02)
for k, (w, y0, z) in enumerate(((3.9, 3.18, .15), (3.2, 3.48, .30))):
    n = 6
    for i in range(n): box('podest', (w / n - .012, 4.75 - y0, .15), (-w / 2 + (i + .5) * w / n, (y0 + 4.75) / 2, z - .075), CUT, bevel=.016, jitter=.004)

# ---------------- Der Ring
RZ, RY, RI, RA = 2.06, 4.05, 1.30, 1.70
for k in range(12):
    a0, a1 = pi / 2 - pi / 12 + k * pi / 6 + .012, pi / 2 + pi / 12 + k * pi / 6 - .012; am = (a0 + a1) / 2; e = sr.uniform(-.015, .02)
    pts = [((RI) * math.cos(a), (RI) * math.sin(a)) for a in np.linspace(a0, a1, 7)] + [((RA + e) * math.cos(a), (RA + e) * math.sin(a)) for a in np.linspace(a1, a0, 7)]
    prism('ringstein', pts, .44, (0, RY + .22, RZ), INK, rot=FR, bevel=.022); m = empty(f'ringglyph_{k}', (1.50 * math.cos(am), RY - .226, RZ + 1.50 * math.sin(am)))
torus('ringfassung', RI - .012, .020, (0, RY - .2, RZ), S['brass'], rot=FR, seg=80, seg2=8); torus('ringfassung', RI - .012, .020, (0, RY + .2, RZ), S['brass'], rot=FR, seg=80, seg2=8)
for s in (-1, 1): prism('ringfuss', [(s * x, z) for x, z in ((.92, 0), (1.95, 0), (1.95, .16), (1.80, .22), (1.72, .95), (1.45, 1.02), (1.15, .60), (.92, .34))][::s], .66, (0, RY + .33, .30), INK, rot=FR, bevel=.025)
box('ringsockel', (2.5, .62, .16), (0, RY, .30 + .07), INK, bevel=.02); empty('ring_plaque', (0, RY - .325, .385)); empty('veil', (0, RY, RZ))
for i in range(4): x, z = (-.505 if i % 2 == 0 else .505), (.345 if i < 2 else -.345); empty(f'past_{i}', (x, RY - .10, RZ + z)); empty(f'cam_past_{i}', (x * .55, RY - 1.28, RZ + z * .8)); empty(f'tgt_past_{i}', (x, RY - .10, RZ + z))

# ---------------- Pult mit vier Walzen und Fassung
PY = 2.72
box('pult_fuss', (2.10, .30, .10), (0, PY + .06, .05), INK, bevel=.02); [box('pult_bein', (.18, .24, .62), (s * .88, PY + .06, .38), INK, bevel=.02) for s in (-1, 1)]; [box('pult_bein', (.12, .20, .62), (s * .12 if s else 0, PY + .06, .38), INK, bevel=.02) for s in (0,)]
box('pult_boden', (2.16, .40, .05), (0, PY + .04, .70), INK, bevel=.012); box('pult_rueck', (2.16, .06, .30), (0, PY + .21, .86), INK, bevel=.012); box('pult_decke', (2.16, .17, .04), (0, PY + .16, 1.015), INK, bevel=.010)
for i in range(5): box('pult_steg', (.05 if i in (0, 4) else .04, .34, .27), ((i - 2) * .525, PY + .05, .85), INK, bevel=.010)
for i in range(4): x = (i - 1.5) * .525; empty(f'dial_{i}', (x, PY + .02, .855)); empty(f'dialnum_{i}', (x, PY + .16, 1.0365), (-pi / 2, 0, 0)); prism('d_zeiger', [(-.018, 0), (.018, 0), (0, .03)], .012, (x - .232, PY - .125, .852), S['gold'], rot=(pi / 2, 0, -pi / 2) if False else FR, bevel=.002)
lathe('fassung', [(.115, 0), (.135, 0), (.135, .03), (.115, .045), (.100, .045), (.092, .015), (.060, .004), (0, 0)], (0, PY + .16, 1.035), S['brass'], 40); empty('lens_socket', (0, PY + .16, 1.075), (-pi / 2, 0, 0)); [tube('kralle', [(.125 * math.cos(a), PY + .16 + .125 * math.sin(a), 1.06), (.12 * math.cos(a), PY + .16 + .12 * math.sin(a), 1.10), (.092 * math.cos(a), PY + .16 + .092 * math.sin(a), 1.105)], .007, S['brass'], seg=6) for a in (pi / 4, 3 * pi / 4, 5 * pi / 4, 7 * pi / 4)]

# ---------------- Namenssäule in der Mitte (steigt aus dem Boden)
g = group('pillar', (0, 0, 0)); PZ = 1.0
box('ps_schaft', (.52, .40, PZ - .16), (0, 0, (PZ - .16) / 2), INK, bevel=.02, kind='dyn', parent=g); box('ps_boden', (.72, .50, .05), (0, 0, PZ - .15), INK, bevel=.012, kind='dyn', parent=g); box('ps_rueck', (.72, .10, .30), (0, .20, PZ + .02), INK, bevel=.012, kind='dyn', parent=g); [box('ps_seite', (.05, .46, .26), (s * .335, .02, PZ), INK, bevel=.012, kind='dyn', parent=g) for s in (-1, 1)]
for i in range(5): e = empty(f'letter_{i}', ((i - 2) * .122, .0, PZ - .02)); e.parent = g
for i in range(6): box('ps_steg', (.010, .30, .20), ((i - 2.5) * .122, .01, PZ - .02), S['brass'], bevel=.003, kind='dyn', parent=g)

# ---------------- Reliquiar im Osten
qx, qy = 3.45, .55
box('rq_fuss', (.74, .74, .12), (qx, qy, .06), CUT, bevel=.025); box('rq_schaft', (.50, .50, .80), (qx, qy, .52), CUT, bevel=.03); box('rq_kopf', (.70, .70, .10), (qx, qy, .96), CUT, bevel=.025); cyl('rq_dreh', .20, .04, (qx, qy, 1.03), S['brass'], 40); e = empty('rq_plaque', (qx - .252, qy, .60), (0, 0, -pi / 2))
g = group('relic_box', (qx, qy, 1.05), (0, 0, -pi / 2)); BS = .62; bz = .06 + BS / 2
box('rb_kern', (.54, .07, .54), (0, 0, bz), mat('samt', 'velour_velvet', tile=.4, tint=(.10, .10, .22), rough=1), bevel=0, kind='dyn', parent=g)
for sx, sz, x, z in ((BS, .07, 0, bz + BS / 2 - .035), (BS, .07, 0, bz - BS / 2 + .035), (.07, BS, bz * 0 + BS / 2 - .035, bz), (.07, BS, -BS / 2 + .035, bz)): box('rb_rahmen', (sx, .19, sz), (x, 0, z), WOOD, bevel=.012, kind='dyn', parent=g)
box('rb_fuss', (.70, .26, .05), (0, 0, .035), WOOD, bevel=.014, kind='dyn', parent=g); box('rb_dach', (.68, .25, .04), (0, 0, bz + BS / 2 + .018), WOOD, bevel=.014, kind='dyn', parent=g)
for x in (-1, 1):
    for z in (-1, 1):
        for y in (-1, 1): box('rb_ecke', (.10, .012, .10), (x * (BS / 2 - .05), y * .096, bz + z * (BS / 2 - .05)), S['darkbrass'], bevel=.005, kind='dyn', parent=g); sphere('rb_niete', .010, (x * (BS / 2 - .03), y * .103, bz + z * (BS / 2 - .03)), S['gold'], 'dyn', 10, parent=g)
g2 = group('relic_turn', (0, 0, bz + BS / 2 + .04), parent=g); lathe('rb_knauf', [(0, 0), (.05, 0), (.05, .012), (.016, .022), (.014, .05), (.034, .07), (.038, .09), (.026, .11), (0, .115)], (0, 0, 0), S['brass'], 24, 'dyn', parent=g2); e = empty('maze', (0, 0, bz)); e.parent = g

# ---------------- Schreibplatz im Westen
dx, dy = -3.75, .1; rz = pi / 2
box('t_platte', (.86, 1.75, .06), (dx, dy, .76), WOOD, bevel=.014); [box('t_bein', (.09, .09, .73), (dx + a * .34, dy + b * .77, .365), WOOD, bevel=.012) for a in (-1, 1) for b in (-1, 1)]; box('t_zarge', (.70, 1.55, .10), (dx, dy, .69), DARK, bevel=.008)
g = group('doc_tagebuch', (dx + .10, dy - .05, .792), (0, 0, pi / 2 + .10)); box('einband', (.50, .35, .018), (0, 0, .008), S['leather'], bevel=.005, kind='dyn', parent=g)
for s in (-1, 1): prism('seiten', [(0, 0), (s * .24, 0), (s * .24, .012), (s * .11, .032), (s * .02, .027), (0, .010)][::s], .325, (0, .163, .017), S['paper'], 'dyn', FR, .001, parent=g)
empty('tagebuch_schrift', (dx + .10, dy - .05, .835), (-pi / 2, 0, 0))
B.stack(Matrix.Translation((dx - .16, dy + .62, .79)), 4, sr); B.stack(Matrix.Translation((dx + .20, dy - .70, .79)), 2, sr); B.stack(Matrix.Translation((-4.15, 1.55, 0)), 7, sr); B.stack(Matrix.Translation((-3.85, 1.75, 0)), 4, sr); B.stack(Matrix.Translation((-4.3, -1.25, 0)), 5, sr); B.build()
candle((dx - .22, dy + .28, .79), .22, .026, S['brass'], power=15); candle((dx - .26, dy - .48, .79), .13, .026, S['brass'], power=12); candle((dx + .24, dy + .52, .79), .09, .024, S['brass'], power=8)
for i in range(6): a = sr.uniform(-.6, .6); box('blatt', (.21, .29, .002), (dx + sr.uniform(.35, 1.0), dy + sr.uniform(-1.0, .9), .012 + i * .002), S['paper'], (0, 0, a), 0)
ph('ArmChair_01', (-2.72, .35, 0), pi / 2 + .5, maxtris=6000); ph('brass_goblets', (dx - .22, dy + .02, .79), .4, scale=.8, maxtris=5000, pick=None)
ph('GothicCabinet_01', (-3.35, -2.95, 0), -pi / 2 + .05 + math.atan2(-2.95, -3.35) * 0 + (pi - .72) - pi / 2 + pi, scale=.86, maxtris=12000); ph('gothic_statue', (3.55, -2.75, 0), pi / 4 + .1 + pi, maxtris=14000)
ph('treasure_chest', (4.05, -1.35, 0), -pi / 2 + .2, maxtris=9000)

# ---------------- Kerzen am Boden, Leuchter
for (x, y, h) in ((-1.95, 3.42, .30), (-2.10, 3.28, .18), (-1.78, 3.26, .11), (1.95, 3.42, .26), (2.12, 3.30, .14), (1.80, 3.24, .20), (-1.72, 4.45, .20), (1.72, 4.45, .26)): candle((x, y, .15 if abs(x) < 1.95 and y > 3.2 else .0), h, .036, power=9)
for a in (pi * .15, pi * .85, -pi * .22, -pi * .78): x, y = 2.55 * math.cos(a), 2.55 * math.sin(a); candle((x, y, .0), .16 + .1 * abs(math.sin(a * 3)), .034, power=6)
for i in (2, 4, 6, 8):  # Wandleuchter an den Diensten
    b = -pi / 2 + i * 2 * pi / N + pi / N; x, y = 4.60 * math.cos(b), 4.60 * math.sin(b); tube('arm', curve([(4.80 * math.cos(b), 4.80 * math.sin(b), 1.80), (4.68 * math.cos(b), 4.68 * math.sin(b), 1.72), (x, y, 1.90)], 12), .012, IRON, seg=6); cyl('arm_t', .06, .012, (x, y, 1.905), IRON, 16, bevel=.003); candle((x, y, 1.912), .14, .026, power=13)
# Himmelskugel unter der Kuppel
g = group('sphere', (0, 0, 5.05)); 
for k, (r, rx, ry) in enumerate(((1.02, 0, 0), (.94, pi / 2, 0), (.86, pi / 2 - .41, .5), (.70, .9, .8))):
    h = group(f'sphere_{k}', (0, 0, 0), (rx, ry, 0), parent=g); ring('sr', r - .035, r + .035, .014, (0, 0, 0), S['brass'], 72, 'dyn', bevel=.003, parent=h); [box('strich', (.05, .005, .018), (r * math.cos(a), r * math.sin(a), 0), S['darkbrass'], (0, 0, a), 0, 'dyn', parent=h) for a in np.linspace(0, 2 * pi, 24, endpoint=False)]
sphere('sr_kern', .13, (0, 0, 0), S['gold'], 'dyn', 28, parent=g); tube('sr_achse', [(0, 0, -1.02), (0, 0, 1.02)], .010, S['brass'], 'dyn', 8, parent=g); tube('sr_kette', [(0, 0, 6.06), (0, 0, 7.4)], .018, IRON, seg=8)
box('teppich', (1.5, 2.4, .012), (-3.1, .15, .008), RUG, (0, 0, .05), .004)

# ---------------- Aufgang im Süden
ys = -R0 * math.cos(pi / N) - .5
for i in range(6): box('stufe', (1.5, .36, .22), (0, ys - .14 - i * .33, -.12 - i * .20), CUT, bevel=.015)
box('a_l', (.3, 2.8, 5), (-.86, ys - 1.35, .8), WALL, bevel=0); box('a_r', (.3, 2.8, 5), (.86, ys - 1.35, .8), WALL, bevel=0); box('a_h', (2.2, .3, 5), (0, ys - 2.7, .8), WALL, bevel=0); box('a_d', (2.2, 3.0, .3), (0, ys - 1.35, 2.75), WALL, bevel=0)

# ---------------- Figur hinter dem Schleier
def robe(u, v):
    a = 2 * pi * u; z = 1.40 * v; r = float(np.interp(z, (0, .12, .5, .9, 1.12, 1.26, 1.34, 1.40), (.40, .35, .27, .200, .195, .160, .100, .060))); k = max(0, 1 - z / 1.25); r *= 1 + .075 * k * math.sin(11 * a + 1.3 * math.sin(3 * a)) + .03 * k * math.sin(23 * a)
    return (r * math.cos(a), r * (.62 + .25 * k) * math.sin(a), z)
def cloak(u, v): # offener Umhang über dem Kleid, vorn ein Spalt
    z = .015 + 1.35 * v; gap = float(np.interp(v, (0, .55, .8, 1), (.62, .42, .30, .16))); a = -pi / 2 + gap + (2 * pi - 2 * gap) * u; r = float(np.interp(z, (0, .12, .5, .9, 1.12, 1.25, 1.32, 1.37), (.455, .41, .325, .250, .222, .190, .152, .104))); k = max(0, 1 - z / 1.3)
    r *= 1 + .085 * k ** .7 * (abs(math.sin(5.5 * a + .7 * math.sin(2 * a))) * 2 - 1) + .02 * k * math.sin(27 * a); return (r * math.cos(a), r * (.66 + .22 * k) * math.sin(a), z)
def hood(u, v): # Kapuze: vom Rand der Öffnung über den Kopf nach hinten
    a = 2 * pi * u; s = float(np.interp(v, (0, .07, .35, .65, .86, 1), (.80, .98, 1.16, 1.05, .70, .02))); c, t = math.cos(a), math.sin(a); return (.112 * s * c * (1 - .16 * max(0, t)), -.135 + .30 * v + .035 * max(0, t) * (1 - v) * -1 + (.03 * v if t < 0 else 0), 1.535 - .03 * v + (.175 if t > 0 else .165) * s * t)
def rim(t): x, y, z = hood(t, 0); return (x, y - .002, z)
def face(u, v):
    a, b = 2 * pi * u, pi * (v - .5); d = Vector((math.cos(b) * math.cos(a), math.cos(b) * math.sin(a), math.sin(b))); p = Vector((d.x * .066, d.y * .078, d.z * .098)); g = lambda x, z, sx, sz: math.exp(-((p.x - x) / sx) ** 2 - ((p.z - z) / sz) ** 2) if d.y < 0 else 0
    p.y -= .020 * g(0, -.008, .011, .028) + .006 * g(0, -.046, .022, .006) + .010 * g(0, -.075, .020, .016) + .006 * g(0, .032, .045, .010) - .013 * (g(-.026, .014, .015, .011) + g(.026, .014, .015, .011)) + .004 * (g(-.036, -.022, .018, .018) + g(.036, -.022, .018, .018)); return (p.x, p.y, p.z)
for nm, x, y in (('echo_a', 0, 4.72), ('echo_b', .62, 5.0)):
    g = group(nm, (x, y, .32)); ST = mat('gestalt', 'velour_velvet', tile=.45, tint=(.055, .055, .13), rough=1, double=True); KL = mat('kleid', color=(.13, .10, .085), rough=.9, double=True); HA = mat('haut', color=(.20, .125, .09), rough=.7); GO = S['gold']
    for n_, fn, a_, b_, m_ in (('umhang', cloak, 120, 30, ST), ('kleid', robe, 88, 24, KL), ('kapuze', hood, 44, 20, ST), ('gesicht', face, 48, 40, HA)): o = surface(n_, fn, a_, b_, m_, 'dyn'); o.parent = g; o.location = (0, -.030, 1.520) if n_ == 'gesicht' else (0, 0, 0)
    tube('borte', [rim(k / 40) for k in range(40)], .0055, GO, 'dyn', 6, closed=True, parent=g); [tube('saum', [Vector(cloak(e, k / 24)) for k in range(25)], .006, GO, 'dyn', 6, parent=g) for e in (0, 1)]; torus('guertel', .150, .011, (0, -.004, .97), GO, 'dyn', parent=g).scale = (1.36, .92, 1); sphere('fibel', .020, (0, -.150, 1.33), GO, 'dyn', 14, (1, .5, 1), parent=g)
    lathe('licht', [(0, 0), (.040, 0), (.052, .016), (.030, .022), (.017, .024), (.017, .062), (0, .060)], (0, -.262, 1.012), S['brass'], 24, 'dyn', parent=g); empty(f'{nm}_licht', (0, -.262, 1.078)).parent = g
    for s in (-1, 1): h_ = sphere('hand', .034, (s * .036, -.246, 1.012), HA, 'dyn', 14, (.8, 1.25, .62), parent=g); h_.rotation_euler = (.2, 0, -s * .5)
    for s in (-1, 1): tube('aermel', curve([(s * .105, .005, 1.255), (s * .185, -.01, 1.13), (s * .195, -.07, 1.00), (s * .125, -.165, .965), (s * .052, -.222, .995)], 24), .066, ST, 'dyn', 16, taper=.78, parent=g)

# ---------------- Kameras
cam('ring', (0, .92, 1.78), (0, RY, 1.74)); cam('box', (qx - 1.12, qy, 1.52), (qx, qy, 1.05 + bz)); cam('circle', (0, -2.45, 2.75), (0, -.10, 0)); cam('name', (0, -.86, 1.50), (0, .0, PZ + .02))
for k in range(4): a = (pi / 2, 0, -pi / 2, pi)[k]; empty(f'cam_seal_{k}', (.40 * math.cos(a), .40 * math.sin(a), 1.62)); empty(f'tgt_seal_{k}', (1.75 * math.cos(a), 1.75 * math.sin(a), .03))
# ---------------- Licht: A Kerzen, B Sturmhimmel und Blitz, C der Ring
world((.20, .27, .42), .55)
light('blitz', 'SPOT', (13, 9, 13), 60000, (.72, .82, 1), .6, grp='B', rt=True, target=(0, 0, 1.0), spot=.75, blend=.3)
light('kerzen_mitte', 'POINT', (0, 0, 3.2), 26, (1, .62, .32), .5); light('aufgang', 'POINT', (0, ys - 1.3, 1.5), 16, (1, .62, .32), .2)
light('ring_vorn', 'AREA', (0, RY - .30, RZ), 95, (.52, .55, 1), 2.0, grp='C', target=(0, 0, 1.2)); light('ring_hinten', 'POINT', (0, RY + .4, RZ), 16, (.52, .55, 1), .5, grp='C'); light('kreis_glut', 'AREA', (0, 0, .12), 24, (.45, .62, 1), 3.0, grp='C', target=(0, 0, 3))
if 'figur' in ARGS:
    light('f1', 'POINT', (0, 4.72 - .27, 1.45), 3, (1, .6, .3), .03); light('f2', 'POINT', (-.6, 3.3, 2.6), 20, (.55, .6, 1), .3); preview('fig_a', (0, 3.0, 1.75), (0, 4.72, 1.35), 32, 64, (700, 800), 1.2); preview('fig_b', (-.6, 3.95, 1.75), (0, 4.6, 1.70), 34, 64, (700, 800), 1.2)
if 'preview' in ARGS:
    preview('r5_a', (0, -4.2, 1.65), (0, 3, 1.75), 16, exposure=1); preview('r5_b', (-1.5, 3.0, 1.65), (2.4, -3, 1.3), 16, exposure=1); preview('r5_c', (2.2, -1.6, 1.65), (-3.5, .8, 1.2), 17, exposure=1); preview('r5_d', (qx - 1.12, qy, 1.52), (qx, qy, 1.4), 24, exposure=1); preview('r5_e', (0, .92, 1.78), (0, RY, 1.74), 21, exposure=1); preview('r5_f', (0, -2.45, 2.75), (0, 0, 0), 20, exposure=1)
if 'bake' in ARGS: bake(['A', 'B', 'C'], 2048, 256, env_group='B'); export()
