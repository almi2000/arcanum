import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib; from plants import *
reset(); lib.set_room('items'); S = std()
BLUE = mat('kobalt', color=(.02, .08, .62), rough=.05, alpha=.72, double=True); TARN = mat('anlauf', color=(.05, .045, .05), metal=1, rough=.62, wear=True, tile=.3); LEAFY = mat('schote', color=(.22, .26, .10), rough=.7)
FR = (math.pi / 2, 0, 0)
g = group('siegel'); cyl('a', .125, .032, (0, 0, 0), S['brass'], 48, 'dyn', FR, parent=g); torus('b', .115, .009, (0, -.016, 0), S['gold'], 'dyn', FR, parent=g)
g = group('kobaltglas'); cyl('a', .085, .012, (0, 0, 0), BLUE, 48, 'dyn', FR, .003, parent=g); torus('b', .088, .009, (0, 0, 0), S['brass'], 'dyn', FR, parent=g); cyl('c', .009, .05, (0, 0, -.115), S['brass'], 16, 'dyn', parent=g)
def vial(name, liquid, em=None, tall=1.0, crystal=False):
    g = group(name); prof = [(0, -.07), (.034, -.07), (.042, -.055), (.042, .0), (.034, .025), (.014, .045 * tall), (.013, .075 * tall), (.019, .08 * tall)]
    lathe('glas', prof, (0, 0, 0), S['glass'], 8 if crystal else 32, 'dyn', smooth=20 if crystal else 40, parent=g)
    if liquid: lathe('saft', [(0, -.066), (.031, -.066), (.038, -.053), (.038, -.012), (0, -.012)], (0, 0, 0), mat('saft_' + name, color=liquid, rough=.15, emit=em or liquid, power=.0 if em is None else 2.5), 24, 'dyn', parent=g)
    cyl('kork', .0135, .03, (0, 0, .085 * tall), S['oldwood'] if not crystal else S['silver'], 16, 'dyn', parent=g); return g
vial('scheidewasser', (.62, .72, .10)); vial('phiole', None, tall=1.25, crystal=True); vial('traumwasser', (.25, .45, .95), (.25, .5, 1), 1.25, True)
for n, m in (('silberplatte', TARN), ('silber_blank', S['silver'])):
    g = group(n); box('p', (.24, .012, .30), (0, 0, 0), m, bevel=.004, kind='dyn', parent=g)
    for x in (-.105, .105):
        for z in (-.135, .135): cyl('niet', .008, .02, (x, 0, z), S['darkbrass'], 12, 'dyn', FR, .002, parent=g)
def key(name, m, bow):
    g = group(name); cyl('schaft', .008, .16, (0, 0, 0), m, 16, 'dyn', parent=g); [torus('r', .012, .003, (0, 0, z), m, 'dyn', parent=g, seg=20) for z in (.05, .065, -.03)]
    if bow == 'sun':
        torus('griff', .032, .007, (0, 0, .115), m, 'dyn', FR, parent=g)
        for i in range(12): a = i * math.pi / 6; tube('strahl', [(.037 * math.cos(a), 0, .115 + .037 * math.sin(a)), (.052 * math.cos(a), 0, .115 + .052 * math.sin(a))], .004, m, 'dyn', 8, taper=.2, parent=g)
    elif bow == 'moon': tube('griff', [(.04 * math.cos(a), 0, .118 + .04 * math.sin(a)) for a in np.linspace(-2.2, 2.5, 24)], .008, m, 'dyn', 10, parent=g)
    else:
        for i in range(3): a = math.pi / 2 + i * 2.094; torus('blatt', .017, .005, (.02 * math.cos(a), 0, .108 + .02 * math.sin(a)), m, 'dyn', FR, parent=g, seg=24)
    for z, w in ((-.07, .035), (-.052, .024), (-.036, .031)): box('bart', (w, .008, .010), (w / 2, 0, z), m, bevel=.002, kind='dyn', parent=g)
key('goldschluessel', S['gold'], 'sun'); key('mondschluessel', S['silver'], 'moon'); key('gartenschluessel', S['iron'], 'leaf')
for i in range(3):  # Glasplatten mit gebrochener Ecke oben links
    g = group(f'glas{i}'); s = .12; p = [(-s, -s), (s, -s), (s, s), (-s + .055, s), (-s + .035, s - .03), (-s, s - .05)]; prism('scheibe', p, .006, (0, .003, 0), mat('platte', color=(.72, .84, .80), rough=.08, alpha=.34, double=True), 'dyn', FR, .001, parent=g); tube('kante', [(x, 0, z) for x, z in p], .0035, S['silver'], 'dyn', 6, closed=True, parent=g)
g = group('samen'); 
for i in range(5): a = i * 1.257; tube('huelle', curve([(0, 0, -.05), (.03 * math.cos(a), .03 * math.sin(a), 0), (.012 * math.cos(a), .012 * math.sin(a), .055)], 12), .014, LEAFY, 'dyn', 8, taper=.25, parent=g)
sphere('kern', .022, (0, 0, 0), mat('kern', color=(.75, .85, .95), rough=.2, emit=(.5, .7, 1), power=.7), 'dyn', 20, parent=g); tube('stiel', [(0, 0, -.05), (.005, 0, -.08), (.015, 0, -.10)], .004, LEAFY, 'dyn', 8, parent=g)
g = group('kanne'); o = ph('watering_can_metal_01', (0, 0, -.12), kind='dyn', height=.26, maxtris=7000); o.parent = g
g = group('schere')
for s in (1, -1):
    prism('klinge', [(0, 0), (.022 * s, .02), (.012 * s, .13), (0, .15)][::s], .004, (0, .002 * s, 0), S['silver'], 'dyn', FR, .0008, parent=g); torus('griff', .026, .005, (.030 * s, 0, -.085), S['iron'], 'dyn', FR, parent=g, seg=28); tube('arm', curve([(0, 0, .01), (.006 * s, 0, -.03), (.014 * s, 0, -.064)], 10), .006, S['iron'], 'dyn', 8, parent=g)
cyl('niet', .008, .016, (0, 0, .015), S['brass'], 16, 'dyn', FR, .002, parent=g)
g = group('echolinse'); sphere('linse', .07, (0, 0, 0), mat('linse', color=(.55, .85, .95), rough=.03, alpha=.45, double=True), 'dyn', 40, (1, .34, 1), parent=g); torus('fassung', .072, .008, (0, 0, 0), S['gold'], 'dyn', FR, parent=g); sphere('funke', .012, (0, 0, 0), mat('funke', color=(1, 1, 1), emit=(.6, .9, 1), power=6), 'dyn', 14, parent=g)
P = [(5, 0x7fd8ff), (5, 0xff8a5c), (6, 0xffd86b), (6, 0x9dff9a), (5, 0xc9a0ff), (6, 0xff6f91), (6, 0xf2f2ff), (5, 0x5cf0d0)]
for i, (n, c) in enumerate(P): g = group(f'blume{i}'); flower_head(str(i), n, c, .075, g, (0, 0, .05)); tube('st', curve([(0, 0, .05), (.004, 0, 0), (-.006, 0, -.07)], 10), .004, mat('stiel', color=(.10, .22, .08), rough=.6), 'dyn', 8, parent=g)
prepare(); export()
