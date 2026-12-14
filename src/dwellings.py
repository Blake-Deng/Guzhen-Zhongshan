"""Derive a frontage and usable depth for each 2025–26 ordinary footprint.

Run after blocks.py. Uses Shapely 2.1 and local layers only. A signed one-based
edge number orients the local +v axis outwards. Form codes describe the model
treatment, never a verified address, use or number of floors.
"""
import json
from collections import Counter
from math import atan2, hypot
from pathlib import Path

import shapely as s

data = Path("data")
def load(path):
    return json.loads((data/path).read_text())

def pairs(a):
    return list(zip(a[::2], a[1::2]))

def poly(p):
    return s.Polygon(pairs(p[0]), [pairs(r) for r in p[1:]]).buffer(0)

raw,blocks,timeline = load("model.json"),load("blocks.json"),load("history/timeline.json")
updates=load("road-updates.json")
for i,line in zip(updates["remove"],updates["add"]):
    raw["roads"][i]=line
raw["roads"].extend(updates["add"][len(updates["remove"]):])
frame=timeline['frames']['2026']
plans=[poly(p) for h,k,p in raw['build']]
routes=[s.LineString(pairs(a)).buffer(w*.5+.28,quad_segs=2) for k,w,a in raw['roads']]
streets=s.STRtree(routes)
obstacles=s.STRtree(plans+[poly(p) for x,z,h,p in raw['landmarks'].values()]+routes+
                    [poly(raw['water'][i]) for i in frame['water']]+[poly(p) for p in frame['ponds']]+
                    [poly(p) for year,p in timeline['roofs']])
tags=[f['properties']['type'] for f in load('建筑轮廓.geojson')['features'] if not f['properties']['name']]


def entrance(i,p,shape):
    a=pairs(p[0])
    sign=-1 if s.LinearRing(a).is_ccw else 1
    # Check several sides instead of assuming a fixed south-facing front.
    lines=[]
    for j,((x,z),(X,Z)) in enumerate(zip(a,a[1:]+a[:1])):
        length=hypot(X-x,Z-z)
        if length<.1:continue
        u,v=sign*(X-x)/length,sign*(Z-z)/length
        x,z=(x+X)/2,(z+Z)/2
        w=min(length*.45,19)
        def pt(d,t=0):
            return x+u*t-v*d,z+v*t+u*d
        base=s.LineString([pt(.03,-w),pt(.03,w)])
        bay=s.Polygon([pt(.02,-w),pt(.02,w),pt(6.5,w),pt(6.5,-w)])
        ids=obstacles.query(bay,predicate='intersects')
        if len(ids):
            depth=max(0,min(6.5,float(s.distance(base,obstacles.geometries[ids]).min())-.13))
        else:depth=6.5
        ray=s.LineString([pt(.1),pt(28)])
        road=bool(len(streets.query(ray,predicate='intersects')))
        score=min(18,length)*.42+min(depth,3)*2.3+road*4.4+min(6,depth)*.22
        if str(i) in blocks['fronts']:
            bx,bz=blocks['fronts'][str(i)][:2]
            if hypot(x-bx,z-bz)<.04:score+=100
        lines.append((score,(j+1)*sign,round(depth,1)))
    if not lines:raise ValueError(f'Unusable footprint {i}')
    _,edge,depth=max(lines)
    return edge,depth


def rooftop(shape):
    # Keep the penthouse inside concave outlines. Pitched roofs and existing
    # rooftop plant are handled by the original neighbourhood layer.
    rect=shape.minimum_rotated_rectangle
    points=list(rect.exterior.coords)
    dx,dz=max(((X-x,Z-z) for (x,z),(X,Z) in zip(points,points[1:])),key=lambda e:hypot(*e))
    c=s.maximum_inscribed_circle(shape,tolerance=.48)
    if c.length<1.1:return []
    x,z=c.coords[0]
    return [round(x,1),round(z,1),round(atan2(dz,dx),4),round(c.length,2)]


def style(i,shape,h,tag):
    old=int(blocks['styles'][i])
    if old==4 or tag in ('school','hospital'):return 4
    if old==1 or tag=='industrial':return 1
    if tag in ('office','commercial','retail','hotel'):return 5
    if old==3 or tag=='apartments':return 3
    if str(i) in blocks['fronts']:return 5
    if old==2:return 2
    street=shape.area/max(shape.length,.01)
    if street<2.48:return 6
    if h<=14.5 and shape.area<=390 and i%4==0:return 7
    return 0


out=[]
for i,((h,k,p),shape,tag) in enumerate(zip(raw['build'],plans,tags)):
    edge,depth=entrance(i,p,shape)
    form=style(i,shape,h,tag)
    roof=[] if str(i) in blocks['roofs'] else rooftop(shape)
    out.append([edge,depth,form,*roof])
assert len(out)==len(raw['build'])==len(tags)
print(len(out),Counter(b[2] for b in out),Counter(b[1]>=1.4 for b in out),flush=True)
(data/'dwellings.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
