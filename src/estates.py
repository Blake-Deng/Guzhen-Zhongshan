"""Prepare local housing layouts with Shapely 2.1. See data/homes-notes.md.
All measurements here are illustrative. No online imagery is read at build time.
"""
import json
from math import sin, cos, atan2, pi, hypot, radians
from pathlib import Path
from random import Random

import shapely as s
from shapely.affinity import rotate

data = Path('data')
raw = json.loads((data/'model.json').read_text())
places = json.loads((data/'places.json').read_text())
rng = Random(2387)


def polygon(a):
    return s.Polygon(list(zip(a[::2], a[1::2])))


def strip(points, r):
    return s.LineString(list(zip(points[::2], points[1::2]))).buffer(r, quad_segs=4)


def flatten(ring):
    return [round(c, 2) for p in list(ring.coords)[:-1] for c in p]


def polygons(shape):
    return [[flatten(p.exterior)] + [flatten(r) for r in p.interiors if s.Polygon(r).area > .5]
            for p in s.get_parts(shape.simplify(.19)) if p.geom_type == 'Polygon' and p.area > 3]


def pose(i):
    p = footprints[i].minimum_rotated_rectangle
    v = list(p.exterior.coords)
    edges = [(x2-x, z2-z) for (x,z),(x2,z2) in zip(v, v[1:])]
    u, v = max(edges, key=lambda e: hypot(*e))
    a = (atan2(v, u) + pi/2) % pi - pi/2
    width = hypot(u, v)
    return p.centroid.x, p.centroid.y, a, width, p.area/width


def box(x, z, a, w, d, *rest):
    return rotate(s.box(x-w/2,z-d/2,x+w/2,z+d/2), a, use_radians=True)


def local(x,z,a,u,v):
    return x+cos(a)*u-sin(a)*v, z+sin(a)*u+cos(a)*v


def tower(x,z,angle,w,d,f):
    return [x,z,radians(angle),w,d,f]


def clean(item):
    return [round(v, 5 if i==2 else 2) for i,v in enumerate(item)]


footprints = [polygon(p[0]).buffer(0) for h,k,p in raw['build']]
index = s.STRtree(footprints)
estates = {}


def estate(name):
    global site, lot
    ring = next(p['ring'] for p in places if p['name']==name)
    lot = polygon(ring)
    replaced = sorted(int(i) for i in index.query(lot) if lot.contains(footprints[i].centroid))
    site = dict(ring=ring, replaced=replaced, villas=[], rows=[], towers=[], bridges=[])
    estates[name] = site


def landscape(water, lanes, extra=()):
    # The map's river polygon includes narrow channels and interior rings.
    # Create an independent inset water surface, trimmed back from foundations.
    houses = [box(*b) for k in ['towers','rows','villas'] for b in site[k]]
    for i, p in enumerate(houses):
        for j,q in enumerate(houses[:i]):
            if p.intersection(q).area > .4:
                raise ValueError(f"Overlapping buildings {i}, {j}")
    blocks = s.union_all(houses+list(extra))
    lake = water.intersection(lot).difference(blocks.buffer(1.9,quad_segs=3))
    lake = lake.buffer(-1.25,quad_segs=3).buffer(1.25,quad_segs=3)
    site['water'] = polygons(lake)
    paths = s.union_all([strip(line,width/2) for width,line in lanes])
    paths = paths.intersection(lot).difference(blocks.buffer(.46,quad_segs=2)).difference(lake.buffer(.75))
    site['lanes'] = polygons(paths)
    walk = paths.buffer(1.1,quad_segs=3).difference(blocks.buffer(.26)).difference(lake.buffer(.38)).intersection(lot)
    site['walk'] = polygons(walk)
    free = lot.buffer(-1.8).difference(blocks.buffer(1.95)).difference(lake.buffer(.86)).difference(paths.buffer(1.35))
    for x,z,a,w in site['bridges']:
        free = free.difference(box(x,z,a,w+6,8))
    # Keep the camera and the sightline over the water clear.
    if site is estates['灯都华庭']:
        free = free.difference(strip([253,1051,271,1044],5.1))
    trees=[]
    s.prepare(free)
    x1,z1,x2,z2=free.bounds
    for ix in range(round((x2-x1)/4.9)):
        for iz in range(round((z2-z1)/4.9)):
            x,z=x1+ix*4.9+rng.uniform(-1.4,1.4),z1+iz*4.9+rng.uniform(-1.4,1.4)
            if s.contains_xy(free,x,z) and rng.random()<.39:
                trees.append([round(x,1),round(z,1),round(rng.uniform(3.4,8.6),1)])
    site['trees']=trees
    print(list(estates)[-1],len(site['replaced']),'originals,',len(site['villas']),'detached,',
          len(site['rows']),'rows,',len(site['towers']),'towers,',len(trees),'trees')
    for k in ['rows','villas','towers','bridges']:
        site[k]=[clean(b) for b in site[k]]


estate('灯都华庭')
# Preserve the axes of individual mapped villa footprints. Orient the main
# terrace towards the nearer channel when it is alongside a bank.
creek = s.union_all([
    polygon([261,733,301,731,324,738,308,768,298,792,311,825,342,836,333,852,296,855,287,837,239,797,232,779]),
    strip([286,822,303,853,294,922,282,972,266,1018,260,1060,260,1102,255,1146,263,1195,259,1241,235,1287,209,1316,202,1364],7.3),
    polygon([258,1091,278,1135,266,1165,296,1202,270,1223,259,1241,237,1144,211,1130,238,1118]),
    strip([316,843,354,850,350,887,369,910,389,920,390,965,399,1018,422,1084,391,1128,319,1198,261,1224],6.8),
    polygon([367,907,416,907,397,954,390,971,375,954,384,922]),
    strip([337,849,350,863,342,889,353,896],6.0)])
exclusions = {280,283,285,2670,2672,2673,2674,2654,2668,2669}
villas = [i for i in site['replaced'] if (237<=i<=352) and i not in exclusions]
for i in villas:
    x,z,a,depth,width=pose(i)
    a+=pi/2
    t1,t2=[s.Point(*local(x,z,a,0,v)).distance(creek) for v in (depth*.6,-depth*.6)]
    if t2<t1:a+=pi
    if min(t1,t2)>12 and i%2:a+=pi
    w=min(12.65,width*.854)
    d=min(15.4,depth*.79)
    site['villas'].append([x,z,a,w,d,i])
for i in [227,228,230,231,233,234,235,236,280,283,2668,2669,2670,2672,2673,2674,2654]:
    x,z,a,w,d=pose(i)
    site['rows'].append([x,z,a,w*.965,min(12,d*.9),max(2,round(w/11.6))])
# West / north perimeter towers and the diagonal pair by the north entrance.
for x,z,a,n in [(170,660,43,13),(213,712,-40,14),(258,668,-42,14),(307,663,13,15),
                (364,675,13,15),(422,691,29,15),(460,727,42,15),(171,769,5,15),
                (165,820,5,15),(161,878,5,16),(156,933,5,16),(170,985,35,15),
                (166,1043,30,15),(142,1104,4,16),(138,1159,4,16),(133,1210,4,16),
                (128,1262,4,15),(137,1309,30,14)]:
    site['towers'].append(tower(x,z,a,27,20,n))
site['bridges']=[[263,1021,.07,22],[366,1153,.73,24],[211,1315,.68,19]]
lanes=[
 (5.8,[146,702,189,680,233,637,278,640,391,656,448,680,476,722,462,836,450,944,435,1118,414,1154,352,1210,293,1278,268,1315,257,1340,205,1323,159,1292,152,1252,158,1144,168,1090,194,1018,194,965,177,910,184,839,189,789,197,745,188,708]),
 (5,[485,862,430,868,397,837,368,780,353,730,328,712]),
 (4.8,[475,751,450,758,417,783,387,720,333,687,298,685,240,699]),
 (4.8,[179,902,230,926,279,968]),(5,[180,861,229,891,284,927]),
 (4.6,[186,810,236,836,290,884]),(5,[188,990,231,1019,263,1021,301,1024,316,1004,330,929,325,897]),
 (5,[179,1055,235,1070,249,1065]),(4.7,[153,1267,184,1284,209,1277,220,1257,209,1208,164,1171]),
 (4.8,[301,1025,301,1075,302,1108,316,1146,350,1137,384,1169,417,1149]),
 (4.2,[328,1005,335,1020,336,1088,352,1104]),(4.2,[388,902,410,925,430,966,451,985]),
 (5,[458,1015,426,1020,393,1044,363,980,348,933,327,904]),
 (4.4,[451,1042,408,1109,389,1136]),(5,[262,1297,315,1315,373,1312,424,1276]),
 (4.2,[380,1189,422,1235]),(4.2,[353,1210,405,1268]),(4.2,[317,1246,363,1292])]
landscape(creek,lanes,[s.Point(254,740).buffer(20)])

estate('怡廷豪园')
# Retain four rows, with the south row following the change of road angle.
for i in range(49,73):
    x,z,a,w,d=pose(i)
    if abs(a)>1:a+=pi/2
    if a>pi/2:a-=pi
    count=round(w/30)
    for k in range(count):
        u,v=local(x,z,a,((k+.5)/count-.5)*w,0)
        site['towers'].append([u,v,a,min(26 if i>=66 else 28,w/count-1.35),17.5,16 if i<55 or i>=66 else 14])
for x,z in [(-216,151),(-226,230)]:
    site['towers'].append(tower(x,z,94,21,13,13))
landscape(s.Point(-302,148).buffer(16,quad_segs=6),[
    (5.4,[-451,76,-352,82,-213,95,-216,193,-229,248,-403,196,-442,190,-436,78]),
    (4,[-411,137,-356,144,-326,159,-276,155,-224,150]),
    (4,[-349,32,-348,109,-371,178,-399,245])])

estate('六坊花园')
for i in [408,409,410]:
    x,z,a,w,d=pose(i)
    if i==409:a+=pi
    if i==410:a+=pi
    site['towers'].append([x,z,a,62,16,12])
landscape(s.Point(-186,393).buffer(8),[(4.5,[-233,381,-194,371,-163,381,-166,406,-197,410,-225,397,-233,381])])

estate('翠盈明珠')
for x,z,a in [(-63,1141,4),(-21,1137,4),(18,1140,4),(57,1143,4),
              (-49,1179,5),(58,1189,4),(0,1210,5),(45,1241,7)]:
    site['towers'].append(tower(x,z,a,29,23,18))
landscape(s.Point(2,1176).buffer(14,quad_segs=6),[(4,[82,1165,36,1161,-30,1159,-76,1161]),
    (4,[-42,1163,-23,1180,27,1211,58,1212,77,1209])])

estate('江南海岸')
for x,z in [(-1733,1561),(-1694,1624),(-1652,1692),(-1610,1760),(-1659,1521),(-1607,1601),(-1565,1669),(-1522,1736)]:
    site['towers'].append(tower(x,z,58,57,21,21))
landscape(s.Point(-1617,1650).buffer(14,quad_segs=6),[
    (5,[-1772,1529,-1749,1608,-1615,1823,-1568,1791,-1537,1768,-1668,1552,-1719,1552]),
    (4,[-1698,1544,-1641,1634,-1607,1638,-1590,1675,-1604,1691,-1550,1779])])

(data/'estates.json').write_text(json.dumps(estates,ensure_ascii=False,separators=(',',':'))+'\n')
