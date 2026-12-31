"""Maqueta de Sáenz Peña alrededor de la UNCAUS para el video "Alquilar cerca de la UNCAUS".
Entrada: carpeta con building.json, segment.json y land_use.json de Overture Maps (release 2026-12-16.0; datos de OpenStreetMap,
Microsoft y Google), cada uno como [{names, class, g: WKT}]. Salida en metros, con origen en la parada "Universidad Nacional del
Chaco Austral" de OpenStreetMap y girada 21,5 grados para que Comandante Fernández vaya derecho hacia +y (casi el norte).
Los recorridos de 3 y 5 cuadras siguen calles verdaderas, pero su destino es ilustrativo.
Uso: python3 herramientas/preparar-uncaus.py carpeta public/data/uncaus.json"""
import json, math, sys
from collections import defaultdict
from shapely import wkt
from shapely.geometry import Point
from shapely.ops import transform
ENT, SAL = sys.argv[1:]
LO, LA, A = -60.4467, -26.8013, math.radians(21.5)
kx, ky, ca, sa = math.cos(math.radians(LA)) * 111320, 110540, math.cos(A), math.sin(A)
def ida(x, y, z=None):
    x, y = (x - LO) * kx, (y - LA) * ky
    return x * ca - y * sa, x * sa + y * ca
leer = lambda n: [(r, transform(ida, wkt.loads(r['g']))) for r in json.load(open(f'{ENT}/{n}.json'))]
nombre = lambda r: (r['names'] or {}).get('primary')
C, RAD = Point(0, 380), 1500
pl = lambda cs: [round(v, 1) for p in cs for v in p]
usos = [(r, g) for r, g in leer('land_use') if g.geom_type == 'Polygon' and g.distance(C) < RAD]
facu = next(g for r, g in usos if r['class'] == 'education' and g.distance(Point(0, 0)) < 200)
seg = [(r, g) for r, g in leer('segment') if g.geom_type == 'LineString' and g.distance(C) < RAD + 500 and r['class'] in ('residential', 'unclassified', 'tertiary', 'secondary', 'primary', 'trunk', 'living_street', 'service')]
ed = []
for r, g in leer('building'):
    if g.geom_type != 'Polygon' or g.distance(C) > RAD: continue
    g = g.simplify(0.6)
    if g.area < 22 or len(g.exterior.coords) < 4: continue
    t = 1 if nombre(r) == 'Arena UNCAUS' or facu.contains(g.centroid) else 0
    ed.append([t, round(g.area), pl(list(g.exterior.coords)[:-1])])
# Esquinas: nodos con tres o más tramos de calle común.
g = defaultdict(set)
for r, l in seg:
    if r['class'] == 'service': continue
    q = [(round(x, 1), round(y, 1)) for x, y in l.coords]
    for a, b in zip(q, q[1:]): g[a].add(b); g[b].add(a)
esq = {n for n in g if len(g[n]) > 2}
def ruta(ps):  # de esquina en esquina, una cuadra por vez
    r = [min(esq, key=lambda e: math.dist(e, p)) for p in ps]
    print([round(math.dist(a, b)) for a, b in zip(r, r[1:])], r)
    return pl(r)
rutas = {'cinco': ruta([(23, 241), (155, 241), (284, 246), (390, 250), (390, 353), (390, 458)]),
         'tres': ruta([(-213, 245), (-213, 341), (-213, 448), (-213, 572)])}
CL = {'primary': 3, 'secondary': 3, 'trunk': 3, 'tertiary': 2, 'service': 0}
json.dump({'edificios': ed, 'calles': [[CL.get(r['class'], 1), pl(l.simplify(0.8).coords)] for r, l in seg],
           'verdes': [pl(list(p.exterior.coords)[:-1]) for r, p in usos if r['class'] in ('park', 'pitch', 'track', 'education', 'garden', 'grass', 'playground', 'recreation_ground')],
           'facu': pl(list(facu.exterior.coords)[:-1]), 'rutas': rutas,
           'ensanche': [round(v) for v in ida(-60.4481313, -26.7935769)]}, open(SAL, 'w'), separators=(',', ':'))
print(len(ed), 'edificios', sum(e[0] for e in ed), 'de la facu', len(seg), 'calles')
print('ensanche', ida(-60.4481313, -26.7935769))
