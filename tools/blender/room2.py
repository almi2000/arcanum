import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib
reset(); lib.set_room('r2'); S = std()
WALL = mat('wall2', 'rough_plaster_03', tile=2.8, tint=(.92, .82, .70)); BRICK = mat('brick2', 'castle_brick_01', tile=1.5, tint=(.62, .48, .40)); FLOOR = mat('floor2', 'plastered_stone_wall', tile=1.7, tint=(.92, .84, .76), rough=.62, normal=1.5)
CUT = mat('cut2', 'grey_plaster_03', tile=1.3, tint=(.58, .54, .49), rough=.85, normal=1.6); BEAM = mat('beam2', 'dark_wood', tile=1.6, tint=(.26, .52, .60), normal=1.5); BOARD = mat('board2', 'dark_wood', tile=1.1, tint=(.52, .86, .85)); COPPER = mat('copper', color=(.62, .27, .14), metal=1, rough=.36, wear=True, tile=.5)
W, L, H = 4.4, 7.2, 3.35; pi = math.pi

# ---------------- Hülle
cutwall(box('w_w', (.5, L + 1, H + .6), (-W - .25, L / 2, H / 2), WALL, bevel=0), [])
cutwall(box('w_o', (.5, L + 1, H + .6), (W + .25, L / 2, H / 2), WALL, bevel=0), [arch_cut(1.0, 1.35, (W, 2.0, 1.2), pi / 2)])
cutwall(box('w_s', (2 * W + 1, .5, H + .6), (0, -.25, H / 2), WALL, bevel=0), [arch_cut(1.3, 2.35, (2.9, 0, -.01))])
cutwall(box('w_n', (2 * W + 1, .5, H + .6), (0, L + .25, H / 2), WALL, bevel=0), [arch_cut(1.3, 2.45, (2.9, L, -.01))])
box('decke', (2 * W + .6, L + .6, .12), (0, L / 2, H + .07), mat('decke2', 'old_wood_floor', tile=2, tint=(.62, .52, .44)), bevel=0)
for y in np.arange(.6, L, 1.2): roughen(box('balken', (2 * W + .2, .24, .26), (0, y, H - .12), BEAM, bevel=.03, uvjit=1) if False else box('balken', (2 * W + .2, .24, .26), (0, y, H - .12), BEAM, bevel=.03), .012, 2.2)
for x in (-2.3, 2.0): box('unterzug', (.28, L + .2, .28), (x, L / 2, H - .36), BEAM, bevel=.035)
for x, y in ((-W + .12, .12), (W - .12, .12), (-W + .12, L - .12), (W - .12, L - .12)): box('pfosten', (.26, .26, H), (x, y, H / 2), BEAM, bevel=.03)
slabs('platte', -W, -.4, W, L + .3, 0, FLOOR, (.62, .62), tilt=.008, bevel=.014)
box('grund', (10, 10, .1), (0, L / 2, -.2), FLOOR, bevel=0)
for (y, rz) in ((.0, 0), (L, pi)):
    arch_stones('bogen', 1.3, 1.7 if y == 0 else 1.8, .30, .22, (2.9, y - .02 if y else .02, 0), CUT, 0, n=9, bevel=.02)
for s, y0 in ((-1, -.5), (1, L + .5)):  # Gänge hinter den Türen
    box('g_b', (1.5, 2.4, .1), (2.9, y0 + s * 1.2, -.06), FLOOR, bevel=0); box('g_l', (.2, 2.4, 3), (2.15, y0 + s * 1.2, 1.4), CUT, bevel=0); box('g_r', (.2, 2.4, 3), (3.65, y0 + s * 1.2, 1.4), CUT, bevel=0); box('g_e', (1.7, .2, 3), (2.9, y0 + s * 2.4, 1.4), CUT, bevel=0); box('g_d', (1.7, 2.4, .2), (2.9, y0 + s * 1.2, 2.75), CUT, bevel=0)
    for i in range(6): box('g_stufe', (1.36, .3, .18), (2.9, y0 + s * (.5 + i * .3), s * (.09 + i * .18) - (0 if s > 0 else .02)), CUT, bevel=.012)

door('g_tuer', .92, 1.42, (2.9, L + 2.74, 1.08), 0, BOARD, S['iron'], planks=5); arch_stones('g_tbogen', .92, .96, .16, .13, (2.9, L + 2.74, 1.08), CUT, 0, n=9, bevel=.014)

# ---------------- Fenster mit Laden
arch_stones('f_bogen', 1.0, .85, .20, .15, (W - .03, 2.0, 1.2), CUT, pi / 2, n=9, bevel=.014)
box('f_bank', (.42, 1.4, .10), (W - .02, 2.0, 1.16), CUT, bevel=.02)
for y in (1.75, 2.0, 2.25): cyl('f_stab', .014, 1.4, (W + .30, y, 1.85), S['iron'], 8)
for z in (1.55, 1.95): cyl('f_quer', .012, 1.0, (W + .30, 2.0, z), S['iron'], 8, rot=(pi / 2, 0, 0))
box('himmel', (.02, 7, 5), (W + 3.2, 2.0, 2.6), mat('himmel2', color=(0, 0, 0), emit=(.05, .09, .20), power=.7), bevel=0, kind='dyn')
for s, n in ((1, 'shutter_l'), (-1, 'shutter_r')):
    g = group(n, (W - .10, 2.0 + s * .56, 1.22)); top = lambda t: .85 + math.sqrt(max(0, .5 ** 2 - (.5 - t) ** 2))
    for k in range(4): a, b = .005 + k * .137, .005 + (k + 1) * .137 - .006; prism('l_brett', [(-s * a, 0), (-s * b, 0), (-s * b, top(b) + .06), (-s * a, top(a) + .06)][::s], .035, (.0175, 0, 0), BOARD, 'dyn', (pi / 2, 0, pi / 2), .004, parent=g).rotation_euler = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0))).to_euler()
    for z in (.2, .85): box('l_band', (.012, .5, .05), (-.004, -s * .27, z), S['iron'], bevel=.003, kind='dyn', parent=g)
torus('riegel', .05, .008, (W - .112, 2.0, 1.95), S['iron'], 'dyn', (0, pi / 2, 0)); bpy.data.objects['riegel'].name = 'shutter_ring'

# ---------------- Ofen mit Kolben
fx, fy = -1.2, 6.62
o = box('ofen', (2.5, 1.16, 1.0), (fx, fy, .5), BRICK, bevel=.02); cutwall(o, [arch_cut(.86, .62, (fx, 6.05, .10), 0, .9)])
arch_stones('o_bogen', .86, .19, .16, .15, (fx, 6.03, .10), BRICK, 0, n=9, bevel=.01); box('o_platte', (2.62, 1.26, .08), (fx, fy, 1.04), CUT, bevel=.015)
box('o_innen', (.84, .02, .6), (fx, 6.48, .4), mat('russ', color=(.02, .017, .015), rough=.95), bevel=0); box('o_boden', (.84, .5, .03), (fx, 6.25, .115), mat('russ'), bevel=0)
prism('haube', [(-1.35, 0), (1.35, 0), (1.35, .16), (.5, 1.1), (.5, 1.4), (-.5, 1.4), (-.5, 1.1), (-1.35, .16)], .95, (fx, L, 2.12), BRICK, 'static', FR, .02); box('h_sims', (2.8, 1.02, .1), (fx, L - .49, 2.10), CUT, bevel=.02)
for x in (fx - 1.18, fx + 1.18): box('h_stuetze', (.22, .22, 1.02), (x, L - .16, 1.58), BRICK, bevel=.015)
COAL = mat('glut', color=(.03, .02, .02), rough=1, emit=(1, .22, .03), power=5); COAL['grp'] = 'B'; ASH = mat('kohle', color=(.035, .03, .03), rough=.95)
for i in range(46): r = rnd.uniform(.03, .06); o = sphere('kohle', r, (fx + rnd.gauss(0, .17), 6.26 + rnd.uniform(-.14, .14), .15 + rnd.uniform(0, .07)), COAL if rnd.random() < .5 else ASH, seg=8, kind='deco'); roughen(o, .03, 14)
empty('fire', (fx, 6.24, .18))
for i, x in enumerate((-.24, 0, .24)): cyl('rost', .012, .5, (fx + x, 6.22, .14), S['iron'], 8, rot=FR)
# Kolben auf Dreibein
kx, ky = fx + .05, 6.62
for a in (0, 2.09, 4.19): tube('dreibein', curve([(kx + .20 * math.cos(a), ky + .20 * math.sin(a), 1.08), (kx + .15 * math.cos(a), ky + .15 * math.sin(a), 1.26)], 6), .012, S['iron'], seg=8)
torus('d_ring', .15, .012, (kx, ky, 1.265), S['iron'])
lathe('kolben', [(.02, 1.20), (.10, 1.21), (.165, 1.27), (.19, 1.36), (.17, 1.45), (.11, 1.52), (.055, 1.57), (.045, 1.68), (.06, 1.70), (.052, 1.70), (.038, 1.68), (.048, 1.57), (.10, 1.51), (.16, 1.44), (.18, 1.36), (.155, 1.28), (.10, 1.22), (0, 1.212)], (kx, ky, 0), S['glass'], 40, 'dyn')
lathe('brew_liquid', [(0, 1.215), (.095, 1.222), (.152, 1.28), (.176, 1.36), (.170, 1.40), (0, 1.40)], (kx, ky, 0), mat('sud', color=(.6, .7, .7), rough=.12), 40, 'dyn')
lathe('trichter', [(.02, 1.66), (.022, 1.76), (.10, 1.86), (.105, 1.86), (.028, 1.755), (.027, 1.66)], (kx, ky, 0), COPPER, 28, 'dyn'); bpy.data.objects['trichter'].name = 'funnel'
tube('helm', curve([(kx + .05, ky, 1.63), (kx + .22, ky, 1.72), (kx + .42, ky, 1.62), (kx + .62, ky, 1.36), (kx + .72, ky, 1.27)], 24), .026, COPPER, seg=12, taper=.55)
box('auslauf', (.26, .26, .05), (kx + .74, ky, 1.105), S['oldwood'], bevel=.01); empty('outlet', (kx + .74, ky, 1.19)); cyl('kuehl', .10, .24, (kx + .42, ky, 1.20), COPPER, 28); tube('stuetz', [(kx + .42, ky, 1.3), (kx + .42, ky, 1.62)], .014, S['iron'], seg=8)
lathe('ablass', [(.0, 0), (.03, .0), (.03, .02), (.012, .03), (.012, .07), (.034, .075), (.034, .09), (0, .092)], (kx, 6.10, 1.13), S['brass'], 20, 'dyn', (pi / 2, 0, 0)); bpy.data.objects['ablass'].name = 'flush'; tube('ablassrohr', curve([(kx, 6.10, 1.13), (kx, 6.28, 1.13), (kx, 6.50, 1.20)], 8), .014, S['brass'], seg=8)
JX = [fx - 1.02 + i * .17 for i in range(3)] + [fx + .68 + i * .17 for i in range(3)]
for i, x in enumerate(JX):
    g = group(f'salt_{i}', (x, 6.22, 1.08)); empty(f'saltnum_{i}', (x, 6.150, 1.145)); lathe('topf', [(0, 0), (.055, 0), (.068, .02), (.068, .12), (.055, .14), (.055, .15), (.05, .15), (.05, .135), (0, .12)], (0, 0, 0), mat('ton', 'clay_plaster', tile=.7, tint=(.75, .55, .42)), 24, 'dyn', parent=g); tube('loeffel', [(0, 0, .11), (.05, -.01, .22)], .005, S['brass'], 'dyn', 6, parent=g)
# Feuerhebel mit vier Stufen
qx = fx - .86; cyl('q_platte', .25, .03, (qx, 6.03, .62), S['darkbrass'], 48, rot=FR); torus('q_rand', .245, .011, (qx, 6.015, .62), S['brass'], rot=FR)
g = group('fire_lever', (qx, 6.0, .56)); box('hebel', (.022, .02, .15), (0, -.012, .055), S['brass'], bevel=.005, kind='dyn', parent=g); sphere('knauf', .024, (0, -.02, .125), S['iron'], 'dyn', 16, parent=g); cyl('nabe', .032, .03, (0, -.01, 0), S['iron'], 20, 'dyn', FR, parent=g)
for i in range(4): a = math.radians(66 - i * 44); empty(f'firemark_{i}', (qx - .185 * math.sin(a), 6.012, .56 + .185 * math.cos(a)))
empty('fireplate', (qx, 6.012, .50)); 
# Blasebalg
bx, by = -3.35, 6.35
for s in (-1, 1): box('bb_bock', (.07, .7, .62), (bx + s * .34, by, .31), BEAM, bevel=.015)
for z, r in ((.62, 0), (.98, .12)): prism('bb_brett', [(-.05, -.62), (.05, -.62), (.14, -.44), (.33, .05), (.30, .36), (.14, .48), (-.14, .48), (-.30, .36), (-.33, .05), (-.14, -.44)], .045, (bx, by, z), BOARD, rot=(r, 0, 0), bevel=.012)
for k in range(6): t = k / 5; pts = [(x * (1.0 if k % 2 else .86), y * (1 if k % 2 else .92)) for x, y in ((.05, -.60), (.14, -.44), (.33, .05), (.30, .36), (.14, .48), (-.14, .48), (-.30, .36), (-.33, .05), (-.14, -.44), (-.05, -.60))]; tube('bb_falte', [(bx + x, by + y, .66 + t * (.32 + y * .12)) for x, y in pts], .034, S['leather'], seg=8, closed=True)
cyl('bb_rohr', .035, .9, (bx + .55, 5.98, .60), S['iron'], 16, rot=(0, pi / 2, -.1)); tube('bb_griff', [(bx, by + .46, 1.06), (bx, by + .74, 1.12)], .02, BOARD, seg=8)
box('bellows_note', (.16, .006, .11), (bx + .06, 5.86, .85), S['paper'], (.25, .1, .1), 0, 'dyn', seg=1)
# Pult mit Laborbuch
def lectern(x, y, rz, name):
    M = lambda v: at((x, y, 0), rz, v); box('pult_fuss', (.44, .40, .06), M((0, 0, .03)), BEAM, (0, 0, rz), .015); box('pult_saeule', (.12, .12, .98), M((0, 0, .52)), BEAM, (0, 0, rz), .02); box('pult_platte', (.62, .46, .035), M((0, 0, 1.06)), BOARD, (.42, 0, rz), .008); box('pult_leiste', (.62, .03, .05), M((0, -.21, .985)), BOARD, (.42, 0, rz), .006)
    g = group(name, M((0, -.01, 1.09)), (.42, 0, rz)); box('einband', (.50, .34, .02), (0, 0, 0), S['leather'], bevel=.006, kind='dyn', parent=g)
    for s in (-1, 1): surf = prism('seiten', [(0, 0), (s * .235, 0), (s * .235, .012), (s * .12, .030), (s * .02, .026), (0, .010)][::s], .315, (0, .1575, .010), S['paper'], 'dyn', FR, .001, parent=g)
    return g
lectern(.78, 6.55, 0, 'doc_werk')
for i in range(9): pass

# ---------------- Probenbank an der Westwand
TZ = .88
box('bank_platte', (.86, 3.7, .07), (-W + .44, 3.2, TZ - .035), BOARD, bevel=.014, jitter=.004)
for y in (1.5, 4.9):
    for x in (-W + .12, -W + .76): box('bank_bein', (.10, .10, TZ - .07), (x, y, (TZ - .07) / 2), BEAM, bevel=.014)
box('bank_brett', (.7, 3.4, .04), (-W + .44, 3.2, .24), BOARD, bevel=.01)
POW = {0: (.62, .60, .56), 1: (.70, .69, .66), 2: (.12, .32, .62), 3: (.74, .73, .70), 4: (.72, .72, .74), 5: (.68, .69, .68)}
JY = [1.95 + i * .37 for i in range(6)]
for i, y in enumerate(JY):
    g = group(f'jar_{i}', (-W + .30, y, TZ)); jar('jar', .125, .30, (0, 0, 0), mat(f'pulver{i}', color=POW[i], rough=.95), .62 + .08 * (i % 3), 'dyn', g)
    box('tag_platte', (.012, .30, .10), (-W + .62, y, TZ + .055), S['paper'], (0, .25, 0), .004); box('tag_fuss', (.05, .24, .02), (-W + .60, y, TZ + .01), S['darkbrass'], bevel=.003); e = empty(f'tag_{i}', (-W + .629, y, TZ + .057)); e.rotation_euler = (Matrix.Rotation(.25, 3, 'Y') @ Matrix.Rotation(pi / 2, 3, 'Z')).to_euler(); empty(f'jarnum_{i}', (-W + .428, y, TZ + .155), (0, 0, pi / 2))
bz = TZ; by2 = 4.42
lathe('brenner', [(0, 0), (.10, 0), (.10, .015), (.05, .035), (.028, .06), (.024, .16), (.034, .165), (.034, .19), (.02, .19), (.02, .165), (0, .165)], (-W + .40, by2, bz), S['brass'], 28); empty('burner', (-W + .40, by2, bz + .185))
cyl('k_fuss', .07, .02, (-W + .72, by2, bz + .01), S['iron'], 24); tube('k_stange', [(-W + .72, by2, bz), (-W + .72, by2, bz + .16)], .007, S['iron'], seg=8); torus('clamp', .10, .008, (-W + .72, by2, bz + .275), S['iron'], 'dyn', (0, pi / 2, 0)); empty('clamp_pos', (-W + .72, by2, bz + .275), (0, 0, pi / 2))
cyl('d_fuss', .05, .03, (-W + .42, 4.80, bz + .015), S['darkbrass'], 24); empty('wire_home', (-W + .42, 4.80, bz + .03)); g = group('wire', (-W + .42, 4.80, bz + .03)); cyl('w_griff', .010, .12, (0, 0, .20), S['wood'], 12, 'dyn', parent=g); cyl('w_draht', .003, .15, (0, 0, .075), S['silver'], 8, 'dyn', parent=g); torus('w_oese', .012, .0025, (0, 0, -.004), S['silver'], 'dyn', FR, parent=g, seg=16); sphere('probe', .011, (0, 0, -.004), mat('probe', color=(.7, .7, .7), rough=.9), 'dyn', 10, parent=g); bpy.data.objects['probe'].name = 'wire_sample'
g = group('doc_flammen', (-W + .55, 1.62, TZ + .012), (0, 0, pi / 2 - .1)); box('einband', (.34, .25, .016), (0, 0, 0), S['leather'], bevel=.004, kind='dyn', parent=g)
for s in (-1, 1): prism('seiten', [(0, 0), (s * .16, 0), (s * .16, .010), (s * .08, .024), (0, .006)][::s], .23, (0, .115, .008), S['paper'], 'dyn', FR, .001, parent=g)
for z in (1.72, 2.12): box('regal', (.26, 3.6, .035), (-W + .14, 3.2, z), BOARD, bevel=.008)
for y in (1.55, 3.2, 4.85): box('r_halter', (.22, .04, .5), (-W + .12, y, 1.86), BEAM, bevel=.01)
cols = [(.03, .10, .05), (.14, .06, .015), (.02, .04, .10), (.10, .015, .02), (.06, .06, .055), (.02, .07, .07)]
for z in (1.74, 2.14):
    y = 1.6
    while y < 4.85:
        k = rnd.random(); h = rnd.uniform(.13, .30); r = rnd.uniform(.032, .06)
        if k < .72: bottle((-W + .15 + rnd.uniform(-.03, .03), y, z), h, r, rnd.choice(cols), fat=rnd.uniform(.95, 1.12))
        elif k < .9: jar('rj', r * 1.1, h * .7, (-W + .15, y, z), mat(f'pulver{rnd.randrange(6)}'), rnd.uniform(.3, .8), 'deco', seg=16)
        y += r * 2 + rnd.uniform(.03, .12)
ph('ceramic_vase_01', (-W + .5, 4.4, .26), 0, height=.42); ph('antique_ceramic_vase_01', (-W + .5, 3.75, .26), 1, height=.40); ph('brass_pot_01', (-W + .45, 2.9, .26), .4); ph('wicker_basket_01', (-W + .45, 2.1, .26), 1.4, scale=1.1); ph('jug_01', (-W + .48, 4.95, TZ), 2.2, scale=.8)

# ---------------- Homunkulus an der Ostwand
DZ = .90; hx = W - .42
box('tisch_platte', (.84, 2.2, .07), (hx, 4.75, DZ - .035), BOARD, bevel=.014, jitter=.004); box('tisch_korpus', (.68, 2.0, .62), (hx + .05, 4.75, .46), BEAM, bevel=.015); box('tisch_fuss', (.74, 2.08, .12), (hx + .03, 4.75, .06), BEAM, bevel=.012)
for y in (4.25, 5.25): box('tuer', (.02, .86, .5), (hx - .30, y, .47), BOARD, bevel=.012); sphere('knopf', .022, (hx - .325, y + (.34 if y < 5 else -.34), .52), S['brass'], seg=14)
jy = 5.38; lathe('h_sockel', [(0, 0), (.32, 0), (.32, .03), (.28, .06), (.28, .08), (0, .08)], (hx + .08, jy, DZ), S['darkbrass'], 40)
lathe('h_glas', [(.255, .08), (.265, .10), (.265, .68), (.23, .78), (.14, .84), (.135, .84), (.222, .77), (.257, .67), (.257, .10)], (hx + .08, jy, DZ), S['glass'], 48, 'dyn'); lathe('h_deckel', [(0, .85), (.16, .85), (.17, .87), (.12, .90), (.03, .92), (.03, .98), (0, .985)], (hx + .08, jy, DZ), S['darkbrass'], 32)
lathe('h_saft', [(0, .085), (.25, .085), (.252, .10), (.252, .66), (.243, .70), (0, .70)], (hx + .08, jy, DZ), mat('naehr', color=(.35, .62, .32), rough=.08, alpha=.15, emit=(.10, .30, .08), power=.10), 40, 'dyn'); bpy.data.objects['h_saft'].name = 'homun_fluid'
SKIN = mat('haut', color=(.50, .42, .30), rough=.42, emit=(.20, .28, .08), power=.22); parts = []
def blob(p, r, sc=(1, 1, 1)): parts.append(sphere('b', r, p, SKIN, 'dyn', 18, sc))
for p, r, sc in (((0, 0, .27), .095, (1, .92, 1.05)), ((-.045, 0, .235), .05, (1, 1.1, .8)), ((-.088, 0, .262), .020, (1, 1, 1)), ((0, .088, .265), .026, (.6, .6, 1.3)), ((0, -.088, .265), .026, (.6, .6, 1.3)), ((.01, 0, .13), .062, (1, 1.05, 1.2)), ((.012, 0, .06), .064, (1.1, 1.1, .95)), ((.0, 0, .19), .03, (1, 1, 1))): blob(p, r, sc)
for s in (1, -1):
    for k in range(9): t = k / 8; a = Vector((0, s * .062, .165)).lerp(Vector((-.05, s * .098, .10)), min(1, t * 2)).lerp(Vector((-.12, s * .045, .115)), max(0, t * 2 - 1)); blob(a, .020 - .004 * t)
    for k in range(10): t = k / 9; a = Vector((-.01, s * .045, .04)).lerp(Vector((-.115, s * .075, .055)), min(1, t * 2)).lerp(Vector((-.055, s * .05, -.03)), max(0, t * 2 - 1)); blob(a, .027 - .008 * t)
    blob((-.075, s * .05, -.035), .018, (1.6, .9, .7)); blob((-.13, s * .04, .118), .019)
o = join(parts, 'homunkulus'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0055; lib._apply(o, m); m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 7; m.factor = .6; lib._apply(o, m); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = .35; lib._apply(o, m); finish(o, smooth=80); o.data.materials.clear(); o.data.materials.append(SKIN)
g = group('homun', (hx + .08, jy, DZ + .26)); o.parent = g; o.location = (0, 0, 0); empty('homun_hand', (-.15, 0, .135), (0, 0, -pi / 2)).parent = g
for s in (1, -1): sphere('lid', .024, (-.070, s * .036, .285), mat('auge2', color=(.02, .02, .015), rough=.08), 'dyn', 16, (.6, 1, .8), parent=g)
# Tropfrinne: vier Mulden (links = Norden), sechs Öle
SY = [5.02 - i * .17 for i in range(4)]
box('rinne', (.16, .76, .035), (hx - .28, 4.765, DZ + .018), S['darkbrass'], bevel=.008); tube('rinne_rohr', curve([(hx - .28, 5.12, DZ + .03), (hx - .25, 5.2, DZ + .06), (hx - .1, 5.3, DZ + .11)], 10), .016, S['brass'], seg=8)
for i, y in enumerate(SY): lathe(f'mulde_{i}', [(0, .0), (.035, .0), (.052, .03), (.058, .03), (.040, -.004), (0, -.006)], (hx - .28, y, DZ + .04), S['brass'], 24); empty(f'slot_{i}', (hx - .28, y, DZ + .05)); empty(f'slotnum_{i}', (hx - .362, y, DZ + .018), (0, 0, -pi / 2))
OIL = [(.45, .16, .02), (.30, .10, .03), (.62, .08, .16), (.16, .30, .06), (.40, .52, .05), (.26, .03, .02)]
OY = [5.02 - i * .17 for i in range(6)]
box('oel_stufe', (.17, 1.10, .07), (hx + .13, 4.595, DZ + .035), S['oldwood'], bevel=.008)
for i, y in enumerate(OY):
    g = group(f'oil_{i}', (hx + .13, y, DZ + .07)); lathe('o_glas', [(0, 0), (.040, 0), (.046, .01), (.046, .09), (.018, .125), (.016, .155), (.022, .158), (0, .160)], (0, 0, 0), S['glass'], 20, 'dyn', parent=g); lathe('o_oel', [(0, .006), (.038, .006), (.042, .014), (.042, .082), (0, .082)], (0, 0, 0), mat(f'oel{i}', color=OIL[i], rough=.15, emit=OIL[i], power=.35), 18, 'dyn', parent=g); cyl('o_kork', .013, .03, (0, 0, .165), S['wood'], 10, 'dyn', parent=g); empty(f'oilname_{i}', (hx + .040, y, DZ + .037), (0, 0, -pi / 2))
box('schiefer_r', (.045, .94, .70), (W - .03, 4.45, 1.78), S['oldwood'], bevel=.01); box('schiefer', (.02, .84, .60), (W - .05, 4.45, 1.78), mat('schiefer', color=(.035, .04, .042), rough=.8), bevel=.004); empty('slate', (W - .061, 4.45, 1.78), (0, 0, -pi / 2))
g = group('feed_lever', (hx - .28, 4.03, DZ)); lathe('p_fuss', [(0, 0), (.06, 0), (.06, .02), (.03, .04), (.026, .10), (0, .10)], (0, 0, 0), S['brass'], 24, 'dyn', parent=g); g2 = group('feed_piston', (0, 0, .10), parent=g); cyl('p_stange', .010, .10, (0, 0, .03), S['iron'], 12, 'dyn', parent=g2); sphere('p_knauf', .034, (0, 0, .09), S['wood'], 'dyn', 18, (1, 1, .8), parent=g2)
box('homun_note', (.004, .13, .17), (hx - .245, jy - .02, DZ + .10), S['paper'], (0, -.28, 0), 0, 'dyn', seg=1)

# ---------------- Kreis der Metalle
cx, cy, cz = .85, 3.15, .84
lathe('t_fuss', [(0, 0), (.42, 0), (.42, .05), (.34, .09), (.16, .14), (.12, .30), (.14, .5), (.24, .70), (.40, .77), (0, .77)], (cx, cy, 0), CUT, 40)
lathe('t_platte', [(0, .76), (.80, .76), (.84, .78), (.84, .82), (.81, .84), (.0, .84)], (cx, cy, 0), CUT, 72); ring('t_ring1', .665, .69, .012, (cx, cy, cz + .004), S['brass'], 72, bevel=.003); ring('t_ring2', .335, .352, .012, (cx, cy, cz + .004), S['brass'], 64, bevel=.003)
for i in range(7):
    a = pi / 2 - i * 2 * pi / 7; x, y = cx + .51 * math.cos(a), cy + .51 * math.sin(a)
    cyl(f'metal_{i}', .115, .022, (x, y, cz + .010), {0: mat('m0', color=(.10, .105, .12), metal=1, rough=.6), 1: mat('m1', color=(.55, .56, .55), metal=1, rough=.45), 2: S['iron'], 3: S['gold'], 4: COPPER, 5: mat('m5', color=(.75, .78, .82), metal=1, rough=.10), 6: S['silver']}[i], 40, 'dyn'); empty(f'metalface_{i}', (x, y, cz + .0225), (-pi / 2, 0, 0))
g = group('pointer', (cx, cy, cz + .03)); prism('zeiger', [(-.022, -.10), (.022, -.10), (.014, .33), (.034, .33), (0, .39), (-.034, .33), (-.014, .33)], .014, (0, 0, 0), S['gold'], 'dyn', bevel=.003, parent=g); cyl('z_nabe', .055, .03, (0, 0, .012), S['brass'], 32, 'dyn', parent=g)
cyl('art_reset', .036, .05, (cx, cy, cz + .06), S['iron'], 28, 'dyn', bevel=.008)
lathe('a_bank', [(.86, .60), (1.14, .60), (1.14, .66), (.86, .66), (.86, .60)], (cx, cy, 0), CUT, 48, rot=(0, 0, math.radians(198)), arc=math.radians(144))
for a in (212, 270, 328): b = math.radians(a); box('a_stuetze', (.10, .16, .62), (cx + 1.0 * math.cos(b), cy + 1.0 * math.sin(b), .30), CUT, (0, 0, b - pi / 2), .02)
for i in range(5):
    b = math.radians(214 + i * 28); x, y = cx + 1.0 * math.cos(b), cy + 1.0 * math.sin(b); cyl('s_kragen', .052, .025, (x, y, .67), S['darkbrass'], 28)
    g = group(f'stamp_{i}', (x, y, .67)); cyl('s_stange', .020, .16, (0, 0, .08), S['brass'], 16, 'dyn', parent=g); lathe('s_kopf', [(0, .15), (.045, .15), (.052, .17), (.045, .19), (0, .20)], (0, 0, 0), S['wood'], 24, 'dyn', parent=g); xx, yy = cx + 1.09 * math.cos(b), cy + 1.09 * math.sin(b)
    empty(f'stampname_{i}', (cx + 1.142 * math.cos(b), cy + 1.142 * math.sin(b), .63), (0, 0, b + pi / 2)); e = empty(f'stamptop_{i}', (cx + 1.103 * math.cos(b), cy + 1.103 * math.sin(b), .662)); e.rotation_euler = (Matrix.Rotation(b + pi / 2, 4, 'Z') @ Matrix.Rotation(-pi / 2, 4, 'X')).to_euler()

# ---------------- Metalltafel, Südwand
box('mt', (.66, .03, .90), (1.62, L - .02, 1.75), S['darkbrass'], bevel=.01); empty('metal_chart', (1.62, L - .036, 1.75)); torus('mt_r', .02, .004, (1.62, L - .02, 2.22), S['iron'], rot=FR, seg=20)
box('kredenz', (2.1, .48, .82), (-.55, .28, .41), BEAM, bevel=.016); box('k_platte', (2.2, .54, .05), (-.55, .29, .845), BOARD, bevel=.012)
for x in (-1.22, -.55, .12): box('k_tuer', (.58, .02, .60), (x, .525, .42), BOARD, bevel=.012); sphere('k_knopf', .018, (x + .22, .545, .46), S['brass'], seg=12)
ph('marble_bust_01', (-1.25, .26, .87), pi - .25, height=.56); ph('brass_goblets', (.18, .27, .87), pi, scale=1.0)
cyl('nagel', .008, .05, (-.52, .02, 2.14), S['iron'], 8, rot=FR); empty('mirror_ghost', (-.52, .004, 1.72), (0, 0, pi)); candle((-.72, .36, .87), .13, holder=S['brass']); candle((-.33, .22, .87), .09, holder=S['brass'])
box('stange', (1.9, .03, .03), (-3.1, .10, 1.95), S['iron'], bevel=.006)
for x in (-3.95, -2.25): box('st_h', (.03, .12, .03), (x, .06, 1.95), S['iron'], bevel=.004)
for x, s in ((-3.8, 1.0), (-3.45, .85)): ph('brass_pan_01', (x, .10, 1.93 - .45 * s), 0, scale=s, rot=(pi / 2, 0, 0)).location.z = 1.68
empty('silver_pos', (-2.75, .10, 1.66), (0, 0, pi)); tube('s_draht', [(-2.75, .10, 1.95), (-2.75, .10, 1.80)], .003, S['iron'], seg=6)
ph('wooden_crate_01', (-3.7, .42, 0), .1, scale=1.1); ph('wooden_stool_01', (-2.5, 1.1, 0), .4); ph('wooden_barrels_01', (3.95, .55, 0), .3, height=.96, pick='barrel01'); ph('wooden_bucket_01', (1.55, .4, 0), .5); ph('treasure_chest', (3.98, 3.05, 0), -pi / 2, scale=.8, maxtris=9000)
ph('chemistry_set', (hx + .1, 3.98, DZ), -pi / 2, scale=.0001) if False else None
ph('vintage_oil_lamp', (-W + .25, 1.55, TZ), 0, height=.5, kind='static')
candle((-W + .17, 4.02, TZ), .10, holder=S['brass']); candle((hx + .10, 3.86, DZ), .14, holder=S['brass'], power=4); candle((fx + .95, 6.86, 1.08), .16, holder=S['iron'], power=3.5); candle((fx - .98, 6.86, 1.08), .10, holder=S['iron'], power=3.5); candle((1.12, 6.72, 1.02) if False else (3.98, .75, .97), .12, holder=S['brass'])
# Hängelampe über dem Kreis
torus('lampe_reif', .34, .014, (cx, cy, 2.30), S['iron']); 
for k in range(3): a = k * 2.094 + .5; tube('kette', [(cx + .34 * math.cos(a), cy + .34 * math.sin(a), 2.30), (cx, cy, 2.86)], .005, S['iron'], seg=6)
tube('kette', [(cx, cy, 2.86), (cx, cy, H)], .007, S['iron'], seg=6)
for k in range(6): a = k * pi / 3; candle((cx + .34 * math.cos(a), cy + .34 * math.sin(a), 2.325), .09, holder=S['iron'], power=3)
# Kräuterbündel
HERB = [mat('kraut1', color=(.12, .16, .06), rough=.9, double=True), mat('kraut2', color=(.24, .20, .09), rough=.9, double=True), mat('kraut3', color=(.22, .10, .16), rough=.9, double=True)]
for x, y in ((-3.4, 1.8), (-3.05, 1.8), (-2.75, 1.8), (-3.6, 4.2), (-3.2, 4.2), (3.2, 3.0), (3.55, 3.0), (3.2, 5.4), (-1.0, 1.8), (-.6, 1.8)):
    m = rnd.choice(HERB); z0 = H - .26; tube('faden', [(x, y, z0 + .02), (x, y, z0 - .12)], .003, S['paper'], seg=5)
    for k in range(26):
        a = rnd.uniform(0, 6.28); r = rnd.uniform(.02, .10); l = rnd.uniform(.22, .42); p = Vector((x, y, z0 - .12)); q = p + Vector((math.cos(a) * r, math.sin(a) * r, -l)); o = tube('halm', [p, (p + q) / 2 + Vector((math.cos(a) * .02, math.sin(a) * .02, 0)), q], .0035, m, seg=4); o['vtx'] = 1
        for j in range(3): c = p.lerp(q, .45 + j * .22); s = .03; d = Vector((math.cos(a + j * 2), math.sin(a + j * 2), -.6)) * s; n = d.cross(Vector((0, 0, 1))).normalized() * .011; o = mesh('blatt', [c, c + d * .5 + n, c + d, c + d * .5 - n], [(0, 1, 2, 3)], m); o['vtx'] = 1

# ---------------- Türen
g = door('door2', 1.26, 2.40, (2.9, L + .06, 0), 0, BOARD, S['iron']); cyl('schloss', .12, .03, (1.08, -.06, 1.12), S['gold'], 40, 'dyn', FR, parent=g)
for k in range(12): a = k * pi / 6; tube('strahl', [(1.08 + .12 * math.cos(a), -.066, 1.12 + .12 * math.sin(a)), (1.08 + .165 * math.cos(a), -.062, 1.12 + .165 * math.sin(a))], .009, S['gold'], 'dyn', 8, taper=.2, parent=g)
prism('loch', [(-.012, -.045), (.012, -.045), (.008, 0), (.016, .012), (.012, .028), (0, .034), (-.012, .028), (-.016, .012), (-.008, 0)], .006, (1.08, -.076, 1.12), S['black'], 'dyn', FR, 0, parent=g); torus('zug', .055, .009, (.86, -.075, 1.12), S['iron'], 'dyn', FR, parent=g)

# ---------------- Kameras
cam('bench', (-1.95, 3.25, 1.82), (-4.2, 3.25, 1.02)); cam('still', (fx - .08, 4.62, 1.66), (fx - .08, 6.6, 1.10)); cam('homun', (2.45, 4.72, 1.78), (4.2, 4.72, 1.25)); cam('circle', (cx, 1.35, 2.10), (cx, 2.98, .72))
# ---------------- Licht
world((.10, .10, .12), .05); fire = dict(grp='B')
light('lampe', 'POINT', (cx, cy, 2.62), 95, (1, .62, .32), .22, rt=True)
light('feuer', 'POINT', (fx, 6.02, .42), 95, (1, .42, .12), .12, grp='B', rt=True); light('feuer2', 'AREA', (fx, 6.34, 1.3), 16, (1, .5, .2), .5, grp='B', target=(fx, 6.8, 2.2))
light('mond', 'SPOT', (W + 2.6, .55, 3.0), 2600, (.50, .68, 1), .12, grp='C', rt=True, target=(kx, ky, 1.30), spot=.40, blend=.25)
light('fenster', 'AREA', (W + .1, 2.0, 1.9), 26, (.5, .68, 1), .9, grp='C', target=(0, 2.4, 1.2))
light('gang_s', 'POINT', (2.9, -1.4, 1.9), 9, (.4, .6, .9), .2); light('gang_n', 'POINT', (2.9, L + 1.6, 2.2), 14, (1, .72, .4), .2); light('fuell', 'POINT', (2.6, 1.4, 2.7), 10, (1, .7, .45), .5); light('fuell2', 'POINT', (-2.9, 3.2, 2.7), 14, (1, .66, .4), .5)
MIR = lambda: ph('ornate_mirror_01', (-.52, .03, 1.34), pi, height=.78)
if 'preview' in ARGS:
    preview('r2_a', (2.7, .7, 1.65), (-1.3, 6.4, 1.2), 18, exposure=.6); preview('r2_b', (-2.6, 5.4, 1.65), (3.2, 1.8, 1.2), 17, exposure=.6); preview('r2_c', (1.6, 5.0, 1.65), (-4.2, 2.6, 1.1), 18, exposure=.6)
if 'past' in ARGS: MIR(); lib.past(2, (-.45, 2.9, 1.55), (-.5, 0, 1.25), 24, .9)
if 'bake' in ARGS: bake(['A', 'B', 'C'], 2048, 384); export()
