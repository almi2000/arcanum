from lib import *
def petal_fn(L, W, cup, droop):
    def fn(u, v):  # u entlang, v quer
        w = W * math.sin(math.pi * min(1, u * .92 + .06)) ** .75 * (1 - .25 * u); s = (v - .5) * 2; x = L * u; return (x, w * s, cup * math.sin(u * 2.2) * L * .5 - droop * u * u * L + .22 * w * s * s)
    return fn
def hexrgb(h): return tuple((((h >> k) & 255) / 255) ** 2.2 for k in (16, 8, 0))
def flower_head(tag, n, color, r=.075, parent=None, loc=(0, 0, 0), kind='dyn', glow=1.6):
    c = hexrgb(color); m = mat('petal_' + tag, color=tuple(.25 + .6 * k for k in c), rough=.55, emit=c, power=glow, double=True); y = mat('pollen', color=(.9, .7, .25), rough=.6, emit=(1, .75, .3), power=1.2)
    g = group('head_' + tag, loc, parent=parent)
    for i in range(n):
        o = surface('petal', petal_fn(r, r * .36, .55, .35), 9, 6, m, kind); o.rotation_euler = (rnd.uniform(-.06, .06), rnd.uniform(-.08, .05), 2 * math.pi * i / n); o.location = (.010 * math.cos(2 * math.pi * i / n), .010 * math.sin(2 * math.pi * i / n), 0); o.parent = g
    sphere('mitte', .017, (0, 0, .008), y, kind, 14, (1, 1, .7), parent=g)
    for i in range(7): a = i * 2.4; tube('staub', [(0, 0, .01), (.012 * math.cos(a), .012 * math.sin(a), .028), (.02 * math.cos(a), .02 * math.sin(a), .04)], .0014, y, kind, 5, parent=g)
    return g
