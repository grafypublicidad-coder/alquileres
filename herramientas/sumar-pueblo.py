"""Suma un pueblo a los planos, con el mismo criterio que sumar-santa-sylvina.py.
Entrada: segmentos de calles de OpenStreetMap (bajados de Overture Maps, release 2026-12-16.0,
theme=transportation, https://overturemaps-us-west-2.s3.amazonaws.com) como GeoJSON con propiedades c (clase), src y n (nombre).
Uso: python3 sumar-pueblo.py segmentos.json public/data las-brenas -61.0817 -27.0897 1900 ["Nombre de calle para resaltar"]"""
import json, math, hashlib, sys
from shapely.geometry import Point, shape, mapping
from shapely.ops import unary_union, polygonize, transform
ENT, SAL, T = sys.argv[1:4]
LO, LA, RAD = map(float, sys.argv[4:7])
RESALTA = sys.argv[7] if len(sys.argv) > 7 else None
CLASES = {'residential': 'U', 'unclassified': 'E', 'service': 'R', 'living_street': 'R', 'tertiary': 'T', 'secondary': 'S', 'primary': 'P', 'trunk': 'M'}
kx, ky = math.cos(math.radians(LA)) * 111320, 110540
ida = lambda x, y, z=None: ((x - LO) * kx, (y - LA) * ky)
vuelta = lambda x, y, z=None: (round(x / kx + LO, 6), round(y / ky + LA, 6))
area = Point(0, 0).buffer(RAD, 64)
calles, lineas, manzanas, resalte = [], [], [], []
for f in json.load(open(ENT))['features']:
    cod = CLASES.get(f['properties']['c'])
    if not cod or f['properties']['src'] != 'OpenStreetMap' or f['geometry']['type'] != 'LineString':
        continue
    g = transform(ida, shape(f['geometry'])).intersection(area.buffer(4500))
    for p in getattr(g, 'geoms', [g]):
        if p.geom_type != 'LineString' or p.is_empty:
            continue
        d = {'type': 'Feature', 'properties': {'c': cod, 't': T}, 'geometry': mapping(transform(vuelta, p.simplify(1.5)))}
        calles.append(d)
        if RESALTA and f['properties'].get('n') == RESALTA:
            resalte.append(d)
        if p.intersects(area.buffer(300)):
            lineas.append(p)
for pg in polygonize(unary_union(lineas)):
    if not 1500 <= pg.area <= 30000 or not pg.within(area) or 4 * math.pi * pg.area / pg.length ** 2 < 0.35:
        continue
    b = pg.buffer(-7, join_style=2)
    if b.is_empty or b.geom_type != 'Polygon':
        continue
    h = int(hashlib.md5(f'{T}{len(manzanas)}'.encode()).hexdigest()[:4], 16) / 65535
    alto = round(4 + 6 * max(0, 1 - pg.centroid.distance(Point(0, 0)) / RAD) + 3 * h, 1)
    manzanas.append({'type': 'Feature', 'properties': {'h': alto, 't': T}, 'geometry': mapping(transform(vuelta, b.simplify(1)))})
salidas = [('calles-' + T, calles), ('manzanas-' + T, manzanas)] + ([('resalte-' + T, resalte)] if RESALTA else [])
for n, d in salidas:
    json.dump({'type': 'FeatureCollection', 'features': d}, open(f'{SAL}/{n}.geojson', 'w'), separators=(',', ':'))
print(len(calles), 'calles,', len(manzanas), 'manzanas,', len(resalte), 'tramos resaltados')
