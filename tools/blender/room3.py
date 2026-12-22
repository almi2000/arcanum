import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib
reset(); lib.set_room('r3'); S = std(); pi = math.pi
WALL = mat('wall3', 'grey_plaster_03', tile=2.4, tint=(.40, .46, .40), rough=.9); WOOD = mat('holz3', 'dark_wood', tile=1.3, tint=(.44, .78, .78)); DARK = mat('holz3d', 'dark_wood', tile=1.6, tint=(.28, .52, .56), normal=1.3); FLOOR = mat('boden3', 'wood_floor_worn', tile=2.2, tint=(.38, .36, .36), rough=.62)
STONE = mat('stein3', 'grey_plaster_03', tile=1.4, tint=(.56, .54, .50), rough=.85, normal=1.6); NIGHT = mat('himmel3', color=(.018, .030, .075), rough=.75); RUG = mat('teppich', 'velour_velvet', tile=.5, tint=(.42, .34, .30), rough=1); RUG2 = mat('teppich2', 'velour_velvet', tile=.5, tint=(.16, .55, .45), rough=1)
BK = [mat(f'bk{i}', color=c, rough=r) for i, (c, r) in enumerate([((.15, .025, .02), .55), ((.03, .075, .04), .6), ((.028, .042, .095), .55), ((.13, .055, .022), .6), ((.25, .14, .045), .65), ((.05, .03, .018), .6), ((.42, .35, .23), .8), ((.09, .02, .045), .55), ((.05, .085, .085), .6)])]
B = Books(BK, S['gold']); W, L, G = 5.0, 9.0, 3.0

# ---------------- Hülle: Erdgeschoss, Galerie, Tonnengewölbe
cutwall(box('w_s', (11, .5, 6.6), (0, -.25, 3.0), WALL, bevel=0), [arch_cut(1.3, 2.35, (2.9, 0, -.01))])
cutwall(box('w_n', (11, .5, 7.2), (0, L + .25, 3.3), WALL, bevel=0), [arch_cut(1.75, 2.5, (-2.0, L, -.01), arched=False), arch_cut(1.25, 2.35, (2.7, L, G)), cyl('cut', .80, 1.4, (0, L + .25, 4.72), S['black'], 40, rot=FR, bevel=0)])
box('w_w', (.5, 10, 5.6), (-W - .25, L / 2, 2.6), WALL, bevel=0); box('w_o', (.5, 10, 5.6), (W + .25, L / 2, 2.6), WALL, bevel=0)
def vault(u, v): a = pi * u; return (-W * math.cos(a), -.2 + 9.4 * v, 5.1 + 1.65 * math.sin(a))
surface('gewoelbe', vault, 40, 8, NIGHT, flip=False, smooth=60)
for y in (.05, 2.3, 4.5, 6.7, 8.95): tube('gurt', [(-W * math.cos(a), y, 5.08 + 1.63 * math.sin(a)) for a in np.linspace(0, pi, 33)], .10, DARK, seg=8)
for s in (-1, 1): box('gesims', (.22, 9.2, .22), (s * 4.92, L / 2, 5.05), DARK, bevel=.03)
sr = random.Random(9); stars = []
for _ in range(210):
    a, y = sr.uniform(.18, pi - .18), sr.uniform(.2, 8.8); r = sr.choice((.018, .024, .034, .05)); c = Vector((-W * math.cos(a), y, 5.1 + 1.65 * math.sin(a))); n = Vector((math.cos(a) / W, 0, -math.sin(a) / 1.65)).normalized(); u = Vector((0, 1, 0)); w = n.cross(u); q = sr.uniform(0, 1.5)
    stars.append((c + n * .012, u, w, r, q))
v, f = [], []
for c, u, w, r, q in stars: b = len(v); v += [c + (u * math.cos(q + k * pi / 4) + w * math.sin(q + k * pi / 4)) * (r if k % 2 == 0 else r * .3) for k in range(8)]; f.append(tuple(range(b, b + 8))[::-1])
me = bpy.data.meshes.new('sterne'); me.from_pydata(v, [], f); me.update(); me.materials.append(mat('stern3', color=(1, .72, .30), metal=.6, rough=.35, emit=(1, .66, .26), power=.35, double=True)); o = bpy.data.objects.new('sterne', me); link(o, 'dyn')
box('boden', (10.4, 9.8, .1), (0, 4.4, -.05), FLOOR, bevel=0)
for s, x in ((1, 2.9),):
    box('g_b', (1.5, 2.4, .1), (x, -1.4, -.06), STONE, bevel=0); box('g_l', (.2, 2.4, 3), (x - .75, -1.7, 1.4), STONE, bevel=0); box('g_r', (.2, 2.4, 3), (x + .75, -1.7, 1.4), STONE, bevel=0); box('g_e', (1.7, .2, 3), (x, -2.9, 1.4), STONE, bevel=0); box('g_d', (1.7, 2.4, .2), (x, -1.7, 2.75), STONE, bevel=0)
    for i in range(6): box('g_stufe', (1.36, .3, .18), (x, -1.0 - i * .3, -.11 - i * .18), STONE, bevel=.012)
arch_stones('bogen_s', 1.3, 1.7, .30, .20, (2.9, .02, 0), STONE, 0, n=9, bevel=.02); arch_stones('bogen_n', 1.25, 1.72, .26, .18, (2.7, L - .02, G), STONE, 0, n=9, bevel=.018)
# Gang hinter dem Gartentor
box('n_b', (1.6, 2.2, .1), (2.7, 10.3, G - .06), STONE, bevel=0); box('n_l', (.2, 2.2, 3), (1.95, 10.5, G + 1.4), STONE, bevel=0); box('n_r', (.2, 2.2, 3), (3.45, 10.5, G + 1.4), STONE, bevel=0); box('n_e', (1.8, .2, 3), (2.7, 11.5, G + 1.4), STONE, bevel=0); [box('n_stufe', (1.3, .3, .17), (2.7, 10.35 + i * .28, G + .03 + i * .16), STONE, bevel=.012) for i in range(4)]; door('n_tuer', .86, 1.86, (2.7, 11.36, G + .58), 0, WOOD, S['iron'], planks=5); arch_stones('n_bogen', .86, 1.43, .16, .14, (2.7, 11.36, G + .58), STONE, 0, n=9, bevel=.014); box('n_d', (1.8, 2.2, .2), (2.7, 10.5, G + 2.7), STONE, bevel=0)

# ---------------- Galerie
def deck(x0, y0, x1, y1): box('galerie', (x1 - x0, y1 - y0, .10), ((x0 + x1) / 2, (y0 + y1) / 2, G - .05), FLOOR, bevel=.004); box('galerie_u', (x1 - x0 - .02, y1 - y0 - .02, .12), ((x0 + x1) / 2, (y0 + y1) / 2, G - .16), DARK, bevel=.01)
deck(-W, 0, -3.6, 7.6); deck(-W, 7.6, W, L); deck(3.6, 1.2, W, 7.6)
def balk(p, q): box('randbalken', (abs(q[0] - p[0]) + .16, abs(q[1] - p[1]) + .16, .22), ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, G - .10), DARK, bevel=.02)
balk((-3.6, 1.25), (-3.6, 7.6)); balk((-3.6, 7.6), (3.6, 7.6)); balk((3.6, 1.2), (3.6, 7.6)); balk((3.6, 1.2), (5, 1.2))
bal = []
def rail(p, q):
    p, q = Vector(p), Vector(q); d = q - p; n = max(2, round(d.xy.length / .155)); box_l = d.length; rz = math.atan2(d.y, d.x); ry = -math.atan2(d.z, d.xy.length)
    m = (p + q) / 2; box('handlauf', (box_l + .06, .075, .05), m + Vector((0, 0, .95)), WOOD, (0, ry, rz), .014); box('unterholm', (box_l, .05, .035), m + Vector((0, 0, .09)), WOOD, (0, ry, rz), .008)
    for i in range(n + 1):
        c = p + d * i / n; o = lathe('docke', [(.012, .10), (.020, .14), (.012, .20), (.024, .34), (.027, .42), (.015, .54), (.012, .62), (.019, .68), (.012, .74), (.012, .93)], c, WOOD, 7, smooth=60); o['vtx'] = 1
def post(p, h=1.08): x, y, z = p; box('pfosten', (.11, .11, h), (x, y, z + h / 2), DARK, bevel=.012); sphere('kugel', .062, (x, y, z + h + .05), WOOD, seg=14)
rail((-3.6, 1.25, G), (-3.6, 7.6, G)); rail((-3.6, 7.6, G), (3.6, 7.6, G)); rail((3.6, 1.2, G), (3.6, 7.6, G)); rail((3.6, 1.2, G), (4.98, 1.2, G))
for p in ((-3.6, 1.25), (-3.6, 4.4), (-3.6, 7.6), (0, 7.6), (3.6, 7.6), (3.6, 4.4), (3.6, 1.2)): post((*p, G))
for x, y in ((-3.6, 4.4), (-3.6, 7.6), (-.0, 7.6), (3.6, 7.6), (3.6, 4.4), (3.6, 1.2), (-3.6, 1.35)):
    if (x, y) != (0, 7.6): box('stuetze', (.17, .17, G - .3), (x, y, (G - .3) / 2), DARK, bevel=.018); box('st_fuss', (.24, .24, .16), (x, y, .08), DARK, bevel=.02); box('st_kopf', (.26, .26, .12), (x, y, G - .30), DARK, bevel=.02)
# Treppe an der Südwand
N = 17
for i in range(N): x = .2 - 4.0 * (i + .5) / N; z = G * (i + 1) / (N + .0); box('tritt', (4.0 / N + .035, 1.08, .045), (x, .60, z - .022), WOOD, bevel=.01); box('setz', (.02, 1.04, G / N), (x + 2.0 / N, .60, z - G / N / 2 - .02), DARK, bevel=0)
prism('wange', [(.22, 0), (.22, .10), (-3.78, 3.0), (-3.78, 0)], .05, (0, 1.19, 0), DARK, rot=FR, bevel=.004); rail((.1, 1.14, .12), (-3.75, 1.14, 3.0)); post((.18, 1.14, 0), 1.1)
for x in (-.9, -1.9, -2.9): box('kassette', (.72, .02, (.2 - x) * .75 - .45), (x - .1, 1.205, ((.2 - x) * .75 - .45) / 2 + .1), WOOD, bevel=.012)

# ---------------- Regale
for y in (2.15, 3.52, 4.89, 6.26, 7.63): bookcase(B, (-W, y + .1, 0), pi / 2, 1.34, 2.62, WOOD, 6, wood2=DARK)
for x in (-3.72, -.30, 1.06, 2.42, 3.78): bookcase(B, (x, L, 0), 0, 1.34 if x != -3.72 else 1.5, 2.62, WOOD, 6, wood2=DARK)
for y in (2.0, 6.55): bookcase(B, (W, y, 0), -pi / 2, 1.34, 2.62, WOOD, 6, wood2=DARK)
for y in (2.0, 3.36, 5.75, 7.11): bookcase(B, (-W, y, G), pi / 2, 1.32, 2.02, WOOD, 5, wood2=DARK)
for y in (2.1, 3.42, 5.75, 7.07): bookcase(B, (W, y, G), -pi / 2, 1.28, 2.02, WOOD, 5, wood2=DARK)
for x in (-3.75, -2.35): bookcase(B, (x, L, G), 0, 1.36, 2.02, WOOD, 5, wood2=DARK)
# Geheimes Regal auf Schienen
g = group('secret', (-2.0, L - .02, 0)); SB = Books(BK, S['gold']); parts = bookcase(SB, (-2.0, L - .02, 0), 0, 1.86, 2.62, WOOD, 6, kind='dyn', wood2=DARK, r=random.Random(4)); parts.append(SB.build('s_buecher', 'dyn')); sec = join(parts, 'secret_mesh'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); sec['solid'] = 1; sec.data.transform(Matrix.Translation((2.0, -L + .02, 0))); sec.parent = g
for y in (8.38, 8.20): box('schiene', (4.0, .025, .012), (-1.1, y, .004), S['brass'], bevel=.002)
# Kammer dahinter
box('k_b', (2.2, 1.9, .1), (-2.0, 10.2, -.05), STONE, bevel=0); box('k_l', (.2, 1.9, 2.8), (-3.0, 10.4, 1.3), STONE, bevel=0); box('k_r', (.2, 1.9, 2.8), (-1.0, 10.4, 1.3), STONE, bevel=0); box('k_h', (2.2, .2, 2.8), (-2.0, 11.0, 1.3), STONE, bevel=0); box('k_d', (2.2, 1.9, .2), (-2.0, 10.4, 2.6), STONE, bevel=0)
box('k_tisch', (.5, .36, .86), (-2.0, 10.70, .43), DARK, bevel=.015); box('k_platte', (.6, .44, .04), (-2.0, 10.70, .88), WOOD, bevel=.01); empty('glas1_pos', (-2.0, 10.62, 1.02), (-.18, 0, 0)); candle((-2.62, 10.72, 0), .55, .04, power=2); candle((-1.36, 10.72, 0), .42, .04, power=2); candle((-1.50, 10.56, 0), .24, .04, power=1); light('kammer', 'POINT', (-2.0, 9.9, 2.0), 22, (1, .64, .34), .35)

# ---------------- Bildtafeln
def frame(i, loc, rz, w=.62, h=.62):
    M = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z'); o = box('tafel', (w, .02, h), (0, 0, 0), mat('pergament', color=(.60, .49, .32), rough=.9), bevel=0); o.matrix_world = M @ Matrix.Translation((0, -.012, 0))
    for dx, dz, a, b in ((0, h / 2, w + .10, .06), (0, -h / 2, w + .10, .06), (w / 2, 0, .06, h), (-w / 2, 0, .06, h)): o = box('rahmen', (a, .05, b), (0, 0, 0), S['gold'] if False else S['darkbrass'], bevel=.012); o.matrix_world = M @ Matrix.Translation((dx, -.022, dz))
    e = empty(f'tafel_{i}', M @ Vector((0, -.0235, 0)), (0, 0, rz))
frame(1, (W, 4.28, 1.80), -pi / 2, .74, .74); frame(2, (1.25, 0, 1.70), pi, .74, .74); frame(3, (-W, 4.555, G + 1.45), pi / 2, .78, .78); frame(4, (W, 4.585, G + 1.45), -pi / 2, .78, .78); frame(5, (-2.42, 10.9, 1.62), 0, .72, .72); frame(6, (-1.60, 10.9, 1.62), 0, .72, .72)

# ---------------- Rosenfenster
ring('rose', .80, 1.0, .22, (0, L - .02, 4.72), STONE, 48, rot=FR, bevel=.03); disc = cyl('rose_glas', .82, .02, (0, L - .01, 4.72), mat('rosenglas', color=(.02, .03, .05), rough=.2, emit=(.32, .50, 1), power=.75), 48, 'dyn', FR); ring('rose_i', .24, .29, .08, (0, L - .05, 4.72), STONE, 32, rot=FR, bevel=.012)
for k in range(8): a = k * pi / 4; tube('masswerk', [(.27 * math.cos(a), L - .05, 4.72 + .27 * math.sin(a)), (.82 * math.cos(a), L - .05, 4.72 + .82 * math.sin(a))], .026, STONE, seg=8); b = a + pi / 8; torus('pass', .15, .016, (.62 * math.cos(b), L - .05, 4.72 + .62 * math.sin(b)), STONE, rot=FR, seg=24, seg2=8)

# ---------------- Lexikon auf dem Pult, Teppich
lathe('teppich', [(0, 0), (1.72, 0), (1.74, .006), (1.72, .012), (0, .012)], (0, 3.6, 0), RUG, 72); ring('teppich_r', 1.46, 1.56, .004, (0, 3.6, .014), mat('t_gold', color=(.42, .28, .10), rough=.9), 72, bevel=.001); ring('teppich_r2', 1.18, 1.21, .004, (0, 3.6, .014), mat('t_gold'), 72, bevel=.001)
lathe('l_fuss', [(0, 0), (.36, 0), (.37, .04), (.30, .08), (.12, .14), (.08, .22), (.10, .30), (.075, .5), (.085, .62), (.06, .74), (.12, .82), (.14, .90), (0, .90)], (0, 3.6, .01), WOOD, 28)
T = .50; M = Matrix.Translation((0, 3.6, 1.04)) @ Matrix.Rotation(T, 4, 'X'); 
def on(M, o): o.matrix_world = M @ o.matrix_world; return o
on(M, box('l_platte', (1.18, .74, .04), (0, 0, 0), WOOD, bevel=.012)); on(M, box('l_leiste', (1.18, .035, .07), (0, -.37, .03), WOOD, bevel=.01)); on(M, box('l_einband', (1.10, .70, .02), (0, .0, .032), S['leather'], bevel=.006))
def page(u, v, s): x = s * .53 * u; return M @ Vector((x, -.33 + .66 * v, .046 + .034 * math.sin(min(1, u * 3.2) * pi / 2) * (1 - u * .55)))
for s, n in ((-1, 'l'), (1, 'r')): surface('seite', lambda u, v, s=s: page(u, v, s), 14, 2, S['paper'], flip=(s < 0)); prism('block', [(0, 0), (s * .53, 0), (s * .53, .012), (s * .17, .030), (0, .006)][::s], .66, (0, 0, 0), S['paper'], bevel=0).matrix_world = M @ Matrix.Translation((0, .33, .040)) @ Matrix.Rotation(pi / 2, 4, 'X'); empty(f'page_{n}', M @ Vector((s * .275, 0, .074)), (-pi / 2 + T, 0, 0))
for i in range(3): sphere(f'lexlight_{i}', .014, M @ Vector((-.565, .185 - i * .175, .045)), mat(f'lexlicht{i}', color=(.05, .03, .02), rough=.3, emit=(1, .62, .2), power=0.001), 'dyn', 14)
box('lex_note', (.17, .12, .004), M @ Vector((.41, -.43, .035)), S['paper'], (T, 0, -.12), 0, 'dyn', seg=1); candle((-.72, 3.25, 0), .001, .001, lit=False) if False else None
for sx in (-1, 1): lathe('staender', [(0, 0), (.16, 0), (.16, .02), (.03, .05), (.018, .10), (.018, 1.20), (.03, 1.22), (.07, 1.26), (0, 1.26)], (sx * .98, 3.85, .01), S['darkbrass'], 20); candle((sx * .98, 3.85, 1.27), .22, .030, power=16)

# ---------------- Modell mit Schieberegalen
mx, my, mz = -2.35, 5.95, .98; C = .115
box('mt_platte', (1.16, 1.16, .05), (mx, my, mz - .075), WOOD, bevel=.014); [box('mt_bein', (.08, .08, mz - .1), (mx + a * .47, my + b * .47, (mz - .1) / 2), DARK, bevel=.014) for a in (-1, 1) for b in (-1, 1)]; box('mt_zarge', (1.0, 1.0, .10), (mx, my, mz - .14), DARK, bevel=.01)
box('m_boden', (6 * C + .02, 6 * C + .02, .02), (mx, my, mz - .04), mat('m_boden', 'marble_mosaic_tiles', tile=C * 8, tint=(.55, .45, .38), rough=.6), bevel=0)
hw = 3 * C + .016; box('m_w', (.024, 2 * hw + .024, .16), (mx - hw, my, mz + .03), WOOD, bevel=.004); box('m_n', (2 * hw, .024, .16), (mx, my + hw, mz + .03), WOOD, bevel=.004); box('m_s', (2 * hw, .024, .07), (mx, my - hw, mz - .015), WOOD, bevel=.004)
yo = my + (2.5 - 2) * C; box('m_o1', (.024, 2 * C + .016, .12), (mx + hw, my + 2 * C + .008, mz + .01), WOOD, bevel=.004); box('m_o2', (.024, 3 * C + .016, .12), (mx + hw, my - 1.5 * C - .008, mz + .01), WOOD, bevel=.004); box('m_pfeil', (.07, .012, .004), (mx + hw + .06, yo, mz - .047), S['gold'], bevel=0); prism('m_spitze', [(0, -.02), (.035, 0), (0, .02)], .004, (mx + hw + .09, yo, mz - .049), S['gold'], bevel=0)
empty('model_origin', (mx - 3 * C, my + 3 * C, mz - .03))
SH = [[0, 2, 2, 1], [2, 4, 2, 1], [1, 3, 2, 1], [4, 2, 3, 0], [3, 5, 2, 1], [3, 1, 3, 0], [1, 4, 2, 0], [2, 0, 3, 0], [5, 1, 3, 0], [0, 0, 2, 0]]
for i, (x, y, l, h) in enumerate(SH):
    lx, ly = (l * C, C) if h else (C, l * C); g = group(f'mini_{i}', (0, 0, 0)); mt = S['gold'] if i == 0 else WOOD; a, b = lx - .012, ly - .016; hh = .125; long = max(a, b); thin = min(a, b) * .62
    sz = lambda p, q, r: (p, q, r) if h else (q, p, r)
    box('mr', sz(long, .008, hh), (0, thin / 2, hh / 2) if h else (thin / 2, 0, hh / 2), mt, bevel=.002, kind='dyn', parent=g); [box('ms', sz(.008, thin, hh), (sx * (long / 2 - .004), 0, hh / 2) if h else (0, sx * (long / 2 - .004), hh / 2), mt, bevel=.002, kind='dyn', parent=g) for sx in (-1, 1)]
    for z in (.006, .045, .084, hh - .003): box('mb', sz(long, thin, .006 if z < hh - .01 else .010), (0, 0, z), mt, bevel=.001, kind='dyn', parent=g)
    mb = Books(BK, S['gold']); [mb.row((Matrix.Identity(4) if h else Matrix.Rotation(-pi / 2, 4, 'Z')) @ Matrix.Translation((0, thin / 2 - .006, z)) @ Matrix.Scale(.24, 4), (-long / 2 + .01) / .24, (long / 2 - .01) / .24, .145, .19, gap=.02) for z in (.010, .049, .088)]; o = mb.build('mbuch', 'dyn', g); empty(f'miniface_{i}', (0, 0, hh + .003), (-pi / 2, 0, 0)).parent = g
box('model_note', (.20, .13, .003), (mx - .30, my - .50, mz - .047), S['paper'], (0, 0, .12), 0, 'dyn', seg=1); lathe('model_reset', [(0, 0), (.034, 0), (.034, .012), (.014, .022), (.012, .045), (.024, .058), (.018, .074), (0, .078)], (mx + .46, my - .47, mz - .05), S['brass'], 20, 'dyn')
candle((mx + .48, my + .46, mz - .05), .16, holder=S['brass'], power=12)

# ---------------- Leuchttisch
lx, ly, lz = 2.35, 6.45, .92
box('lt_korpus', (1.36, .62, .50), (lx, ly, lz - .27), DARK, bevel=.016); [box('lt_bein', (.09, .09, .5), (lx + a * .6, ly + b * .24, .25), DARK, bevel=.014) for a in (-1, 1) for b in (-1, 1)]; box('lt_platte', (1.44, .70, .05), (lx, ly, lz), WOOD, bevel=.012)
MILK = mat('milchglas', color=(.7, .66, .55), rough=.35, emit=(1, .80, .50), power=.42)
for i in range(3): x = lx - .43 + i * .43; box('lt_licht', (.31, .31, .008), (x, ly, lz + .027), MILK, bevel=0, kind='dyn'); [box('lt_rand', (.37 if d == 0 else .03, .03 if d == 0 else .31, .03), (x + (0 if d == 0 else s * .17), ly + (s * .17 if d == 0 else 0), lz + .036), S['brass'], bevel=.005) for d in (0, 1) for s in (-1, 1)]; empty(f'plate_{i}', (x, ly, lz + .042), (-pi / 2, 0, 0)); cyl(f'flip_{i}', .022, .03, (x + .09, ly - .245, lz + .038), S['brass'], 20, 'dyn'); cyl(f'turn_{i}', .022, .03, (x - .09, ly - .245, lz + .038), S['darkbrass'], 20, 'dyn')
box('lt_note', (.004, .004, .004), (lx, ly - .352, lz - .10), S['brass'], bevel=0); empty('plaque_licht', (lx, ly - .315, lz - .22)); 
box('leinwand_o', (1.5, .05, .06), (lx, 7.42, 2.42), WOOD, bevel=.012); box('leinwand', (1.36, .008, 1.12), (lx, 7.42, 1.84), mat('leinen', color=(.62, .58, .50), rough=.95), bevel=0); box('leinwand_u', (1.42, .03, .035), (lx, 7.42, 1.28), WOOD, bevel=.01); [tube('l_seil', [(lx + s * .66, 7.42, 2.44), (lx + s * .66, 7.52, 2.78)], .006, S['iron'], seg=6) for s in (-1, 1)]; empty('screen', (lx, 7.414, 1.85)); light('lt_glimm', 'AREA', (lx, ly, lz + .06), 9, (1, .80, .5), .9, target=(lx, ly + .3, 3), size_y=.3)

# ---------------- Leseecke
ph('ArmChair_01', (4.15, 5.32, 0), pi / 2 + .75 + pi, maxtris=6000); ph('gothic_coffee_table', (4.33, 4.02, 0), .12, scale=.55, maxtris=9000); ph('chess_set', (4.33, 4.02, .308), .32, scale=.80, maxtris=26000)
lathe('saeule', [(0, 0), (.21, 0), (.21, .07), (.17, .10), (.13, .16), (.125, .90), (.16, .96), (.20, 1.0), (.20, 1.05), (0, 1.05)], (4.62, 3.05, 0), STONE, 32); ph('marble_bust_01', (4.62, 3.05, 1.05), -pi / 2 - .35, height=.52)
box('konsole_p', (.24, .42, .04), (4.88, 5.02, 1.42), WOOD, bevel=.008); box('konsole_h', (.16, .05, .16), (4.92, 5.02, 1.32), WOOD, bevel=.01); empty('horse_spot', (4.88, 5.02, 1.442))
ph('vintage_oil_lamp', (4.70, 5.75, 0), 0, height=.001) if False else None; candle((4.62, 3.82, .308), .10, holder=S['brass'], power=6)
B.stack(Matrix.Translation((3.62, 3.55, 0)), 3); B.stack(Matrix.Translation((-.62, 6.9, 0)), 6); B.stack(Matrix.Translation((-.38, 7.05, 0)), 3); B.stack(Matrix.Translation((4.4, 6.0, 0)) , 7); B.stack(Matrix.Translation((-3.95, 7.2, 0)), 5); B.stack(Matrix.Translation((mx + .28, my + .47, mz - .05)), 3); B.stack(Matrix.Translation((-4.5, 1.25, G)), 6); B.stack(Matrix.Translation((4.5, 7.95, G)), 4); B.stack(Matrix.Translation((lx + 1.1, 6.9, 0)), 5)
ph('wooden_ladder', (-3.95, 5.4, 0), pi / 2, height=1.75); ph('antique_ceramic_vase_01', (4.55, 1.05, 0), 0, height=.62); lathe('gl_fuss', [(0, 0), (.20, 0), (.20, .03), (.04, .07), (.03, .30), (.05, .40), (0, .40)], (-1.2, 1.75, 0) if False else (-4.72, 8.5, G), WOOD, 20); sphere('globus', .24, (-4.72, 8.5, G + .66), mat('globus', color=(.20, .15, .08), rough=.5), seg=28); torus('gl_ring', .275, .012, (-4.72, 8.5, G + .66), S['brass'], rot=(pi / 2 - .4, 0, 0))
B.build()
# Hohles Buch auf der Galerie
g = group('hollow', (-2.02, L - .245, G + .905)); box('hb', (.055, .23, .26), (0, 0, .13), BK[0], bevel=.008, kind='dyn', parent=g)
for z in (.05, .21): box('hbb', (.057, .232, .008), (0, 0, z), S['gold'], bevel=0, kind='dyn', parent=g)
# ---------------- Tor zum Garten
g = door('door3', 1.22, 2.31, (2.7, L + .07, G), 0, WOOD, S['silver'], planks=6); tube('sichel', [(1.03 + .085 * math.cos(a), -.062, 1.10 + .085 * math.sin(a)) for a in np.linspace(.9, 5.4, 26)], .020, mat('sichelsilber', color=(.70, .78, .90), metal=.25, rough=.32, emit=(.6, .75, 1), power=.05), 'dyn', 10, parent=g); cyl('schloss', .045, .03, (1.03, -.05, 1.10), S['darkbrass'], 24, 'dyn', FR, parent=g); box('loch', (.012, .004, .03), (1.03, -.067, 1.10), S['black'], bevel=0, kind='dyn', parent=g)
# ---------------- Kronleuchter
for r, z, n in ((.78, 3.72, 10), (.42, 4.12, 6)):
    torus('kl_reif', r, .020, (0, 4.4, z), S['darkbrass'], seg=56)
    for k in range(n): a = k * 2 * pi / n; candle((r * math.cos(a), 4.4 + r * math.sin(a), z + .035), .12, holder=S['darkbrass'], power=2.5)
    for k in range(3): a = k * 2 * pi / 3 + .3; tube('kl_kette', [(r * math.cos(a), 4.4 + r * math.sin(a), z), (0, 4.4, 5.2)], .006, S['darkbrass'], seg=6)
tube('kl_seil', [(0, 4.4, 5.2), (0, 4.4, 6.75)], .010, S['iron'], seg=6); sphere('kl_kugel', .07, (0, 4.4, 5.2), S['brass'], seg=16)
for p, rz in (((-W + .42, 5.57, 1.75), pi / 2), ((-1.06, L - .42, 1.75), 0)): pass
for p in ((-3.6, 3.0, 2.15), (3.6, 3.0, 2.15), (3.6, 6.2, 2.15), (-3.6, 7.5, 2.1)): pass
for x, y, z in ((-3.42, 4.4, 1.95), (3.42, 4.4, 1.95), (3.42, 7.46, 1.95), (-3.42, 7.46, 1.95), (-3.42, 4.4, G + 1.35), (3.42, 4.4, G + 1.35)):  # Wandarme an den Pfosten
    if z > G: continue
    tube('arm', curve([(x + math.copysign(.10, x), y, z - .10), (x + math.copysign(.02, x), y, z - .14), (x - math.copysign(.03, x), y, z - .03)], 10), .010, S['darkbrass'], seg=8); candle((x - math.copysign(.03, x), y, z), .11, holder=S['darkbrass'], power=12)
for p in ((-4.7, 4.55, G + .98), (4.7, 4.58, G + .98)): box('bord', (.34, .5, .04), (p[0] + math.copysign(.12, p[0]), p[1], p[2] - .03), WOOD, bevel=.008); candle((p[0], p[1] - .14, p[2]), .13, holder=S['brass'], power=9); candle((p[0], p[1] + .16, p[2]), .08, holder=S['brass'], power=6)

# Wandteppich über der Tür
TAP = mat('gobelin', 'velour_velvet', tile=.5, tint=(.10, .62, .80), rough=1); surface('gobelin', lambda u, v: (2.9 + (u - .5) * 1.5, .06 + .018 * math.sin(u * 19) * (1 - v * .6), 2.75 + v * 2.05), 40, 6, TAP, flip=True); box('g_stange', (1.7, .04, .04), (2.9, .07, 4.82), S['brass'], bevel=.01)
for u in (.06, .94): box('g_borte', (.05, .006, 2.0), (2.9 + (u - .5) * 1.5, .085, 3.78), mat('t_gold'), bevel=0)
empty('gobelin_mitte', (2.9, .092, 3.85), (0, 0, pi))
# ---------------- Kameras
cam('lexicon', (0, 2.72, 1.98), (0, 3.60, 1.09)); cam('model', (mx + .05, my - .92, 1.98), (mx + .03, my - .02, .97)); cam('light', (lx, 4.72, 1.98), (lx, 7.0, 1.46))
# ---------------- Licht
world((.06, .08, .14), .05)
light('leuchter', 'POINT', (0, 4.4, 4.02), 190, (1, .64, .34), .30, rt=True)
light('mond', 'SPOT', (0, 14.2, 8.43), 14000, (.52, .70, 1), .06, grp='B', rt=True, target=(0, 9, 4.72), spot=.34, blend=.2)
light('rose', 'AREA', (0, L - .12, 4.72), 60, (.45, .62, 1), 1.4, grp='B', target=(0, 3.2, 1.0)); light('gang_s', 'POINT', (2.9, -1.6, 1.9), 9, (1, .6, .3), .2); light('gang_n', 'POINT', (2.7, 10.5, G + 2.0), 18, (.46, .60, 1), .2); light('treppe_o', 'POINT', (-3.0, .9, 4.5), 26, (1, .66, .36), .3); light('treppe_u', 'POINT', (-1.2, 1.5, 2.3), 12, (1, .64, .34), .3); light('gal_w', 'POINT', (-4.2, 6.2, 4.7), 16, (1, .66, .36), .3); light('gal_o', 'POINT', (4.2, 3.0, 4.7), 16, (1, .66, .36), .3); light('unter_w', 'POINT', (-3.9, 3.4, 2.3), 34, (1, .62, .32), .35); light('unter_w2', 'POINT', (-3.7, 6.6, 2.3), 34, (1, .62, .32), .35); light('unter_n', 'POINT', (-.6, 7.9, 2.35), 34, (1, .62, .32), .35); light('unter_n2', 'POINT', (3.3, 7.0, 2.35), 26, (1, .62, .32), .35); light('unter_o', 'POINT', (4.0, 4.2, 2.35), 30, (1, .62, .32), .35)
if 'preview' in ARGS:
    preview('r3_a', (2.7, .8, 1.65), (-1.5, 6.2, 2.0), 15, exposure=.8); preview('r3_b', (-3.9, 6.6, G + 1.65), (2.6, 2.6, 1.6), 15, exposure=.8); preview('r3_c', (.6, 4.7, 1.65), (4.4, 4.2, 1.3), 20, exposure=.8); preview('r3_d', (.3, 5.0, 1.65), (2.4, 7.4, 1.4), 18, exposure=.8)
if 'past' in ARGS: ph('horse_statue_01', (4.84, 5.02, 1.442), -.66, height=.42, maxtris=9000); lib.past(3, (2.62, 3.42, 1.60), (4.7, 3.97, 1.00), 22, 1.1)
if 'bake' in ARGS: bake(['A', 'B'], 3072, 256); export()
