import json, math, sys, hashlib
sys.path.insert(0,'/mnt/project-files/chaco-vende/fuente/planos')
import planos_lib as PL
from shapely.geometry import LineString, Polygon, mapping, shape
from shapely.ops import unary_union, polygonize, transform
OUT='/tmp/cc/proj/public/data/'
P=PL.load()
CENT={"dugraty":(-60.909,-27.682),"villaangela":(-60.7165,-27.5738),"santasylvina":(-61.1352,-27.8321),
 "charata":(-61.1872,-27.2141),"pinedo":(-61.2838,-27.3263),"saenzpena":(-60.4408,-26.792)}
NAMES={"dugraty":"Coronel Du Graty","villaangela":"Villa Ángela","charata":"Charata","saenzpena":"Sáenz Peña","santasylvina":"Santa Sylvina","pinedo":"General Pinedo"}
R={"dugraty":1500,"villaangela":2200,"charata":2000,"saenzpena":2200}
streets=[];blocks=[]
for t,rad in R.items():
    lo0,la0=CENT[t]; kx=math.cos(math.radians(la0))*111320; ky=110540
    fw=lambda x,y,z=None:((x-lo0)*kx,(y-la0)*ky)
    bw=lambda x,y,z=None:(x/kx+lo0,y/ky+la0)
    circ=LineString([(0,0),(1,0)]).buffer(0)  # dummy
    from shapely.geometry import Point
    area=Point(0,0).buffer(rad,64)
    lines=[]
    for code,pts in P[t]:
        if len(pts)<2: continue
        g=transform(fw,LineString(pts))
        if not g.intersects(area.buffer(4500)): continue
        gc=g.intersection(area.buffer(4500))
        if gc.is_empty: continue
        for part in (gc.geoms if hasattr(gc,'geoms') else [gc]):
            if part.geom_type!='LineString': continue
            streets.append({"type":"Feature","properties":{"c":code,"t":t},"geometry":mapping(transform(bw,part.simplify(1.5)))})
            if code in "UREPSTM" and part.intersects(area.buffer(300)): lines.append(part)
    polys=list(polygonize(unary_union(lines)))
    n=0
    for pg in polys:
        a=pg.area
        if a<1500 or a>30000: continue
        if not pg.within(area): continue
        # compacidad: descartar tiras muy finas
        if 4*math.pi*a/(pg.length**2)<0.35: continue
        b=pg.buffer(-7,join_style=2)
        if b.is_empty or b.geom_type!='Polygon': continue
        d=pg.centroid.distance(Point(0,0))
        h=int(hashlib.md5(f"{t}{n}".encode()).hexdigest()[:4],16)/65535
        height=round(4+6*max(0,1-d/rad)+3*h,1)
        blocks.append({"type":"Feature","properties":{"h":height,"t":t},"geometry":mapping(transform(bw,b.simplify(1)))})
        n+=1
    print(t,len(lines),'calles,',n,'manzanas')
json.dump({"type":"FeatureCollection","features":streets},open(OUT+'calles.geojson','w'),separators=(',',':'))
json.dump({"type":"FeatureCollection","features":blocks},open(OUT+'manzanas.geojson','w'),separators=(',',':'))
ch=json.load(open('/mnt/project-files/chaco-vende/fuente/chaco-contorno-naturalearth.json'))
g=shape(ch['geometry']).simplify(0.01)
json.dump({"type":"FeatureCollection","features":[{"type":"Feature","properties":{"name":"Chaco"},"geometry":mapping(g)}]},open(OUT+'chaco.geojson','w'),separators=(',',':'))
pue=[("Coronel Du Graty",-60.909,-27.682),("Villa Ángela",-60.7165,-27.5738),("Santa Sylvina",-61.1352,-27.8321),
 ("Charata",-61.1872,-27.2141),("General Pinedo",-61.2838,-27.3263),("Sáenz Peña",-60.4408,-26.792),
 ("Las Breñas",-61.0817,-27.0897),("Hermoso Campo",-61.3442,-27.6083)]
json.dump([{"nombre":n,"lng":a,"lat":b} for n,a,b in pue],open(OUT+'pueblos.json','w'),ensure_ascii=False,indent=1)
