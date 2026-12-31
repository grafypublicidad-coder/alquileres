"""Calles, avenidas y recorridos de Charata y Villa Ángela para el video "Alquilar en Charata y Villa Ángela".
Entrada: calles de OpenStreetMap con nombre, bajadas de Overture Maps (release 2026-12-16.0), como
{pueblo: {calles: [{n: nombre, c: clase, g: LineString}]}}. Salida en metros desde el centro de cada pueblo.
Uso: python3 herramientas/preparar-alquilar.py overture.json public/data"""
import json, math, heapq, sys
from collections import defaultdict
from shapely.geometry import LineString, Point, Polygon
ENT, SAL = sys.argv[1:]
CENTRO = {'charata': (-61.1872, -27.2141), 'villaangela': (-60.7165, -27.5738)}
CLASES = ('residential', 'unclassified', 'tertiary', 'secondary', 'primary', 'trunk', 'living_street')
o = json.load(open(ENT))
mz = json.load(open(f'{SAL}/manzanas.geojson'))['features']
# Recorridos: puntos por los que pasa (en metros). El de la terminal sale de la terminal de ómnibus; los demás son ilustrativos.
RUTAS = {
    'charata': {'mono': [(-760, 640), (-365, 335)], 'terminal': [(-514, -668), (-250, -330)], 'mascotas': [(-80, -330), (330, -650)]},
    'villaangela': {'mono': [(-560, 200), (20, 250)], 'duplex': [(1300, 500), (720, 420)]},
}
res = {}
for t, (lo, la) in CENTRO.items():
    kx, ky = math.cos(math.radians(la)) * 111320, 110540
    ida = lambda p: (round((p[0] - lo) * kx, 1), round((p[1] - la) * ky, 1))
    cs = [(c['n'], c['c'], [ida(p) for p in c['g']['coordinates']]) for c in o[t]['calles'] if c['c'] in CLASES and c['g']['type'] == 'LineString']
    calles = [[CLASES.index(c) > 1 and c != 'living_street', [round(v) for q in p for v in q]] for _, c, p in cs if min(math.hypot(*q) for q in p) < 2300]
    av = defaultdict(list)
    for n, c, p in cs:
        if n and n.startswith(('Avenida', 'Bulevar')): av[n].append([round(v) for q in p for v in q])
    g = defaultdict(list)
    for _, _, p in cs:
        for a, b in zip(p, p[1:]):
            d = math.dist(a, b); g[a].append((d, b)); g[b].append((d, a))
    cerca = lambda q: min(g, key=lambda n: math.dist(n, q))
    def camino(a, b):
        d, pr, h = {a: 0}, {}, [(0, a)]
        while h:
            k, n = heapq.heappop(h)
            if n == b: break
            if k > d[n]: continue
            for w, m in g[n]:
                giro = 60 if n in pr and abs(math.sin(math.atan2(m[1]-n[1], m[0]-n[0]) - math.atan2(n[1]-pr[n][1], n[0]-pr[n][0]))) > .5 else 0
                if k + w + giro < d.get(m, 1e9): d[m] = k + w + giro; pr[m] = n; heapq.heappush(h, (k + w + giro, m))
        r = [b]
        while r[-1] != a: r.append(pr[r[-1]])
        return r[::-1]
    rutas = {}
    for k, ps in RUTAS[t].items():
        r = camino(cerca(ps[0]), cerca(ps[1])); rutas[k] = r
    if t == 'villaangela':  # San Lorenzo, la calle verdadera, de oeste a este (el tramo de corrido)
        q = sorted({p for n, _, l in cs if n == 'San Lorenzo' for p in l if p[0] < 1000}); rutas['sanlorenzo'] = q
    ms = []
    for f in mz:
        if f['properties']['t'] != t: continue
        p = [ida(q) for q in f['geometry']['coordinates'][0]]
        ms.append([round(v, 1) for q in p[:-1] for v in q])
    for k, r in rutas.items():
        l = LineString(r); fin = Point(r[-1]) if k != 'sanlorenzo' else l.interpolate(0.62, normalized=True)
        m = min(ms, key=lambda m: Polygon(list(zip(m[::2], m[1::2]))).centroid.distance(fin))
        print(t, k, round(l.length), len(r), r[0], r[-1], 'manzana a', round(Polygon(list(zip(m[::2], m[1::2]))).centroid.distance(fin)))
    print({n: round(sum(LineString(list(zip(l[::2], l[1::2]))).length for l in ls)) for n, ls in av.items()}, len(calles), len(ms))
    res[t] = {'calles': [[int(a), b] for a, b in calles], 'avenidas': av, 'rutas': rutas, 'manzanas': ms}
json.dump(res, open(f'{SAL}/alquilar.json', 'w'), separators=(',', ':'), ensure_ascii=False)
