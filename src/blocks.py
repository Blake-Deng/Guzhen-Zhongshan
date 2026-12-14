"""Offline siting for the 2025–26 building and street layers. Shapely 2.1+.
Run in the project root. Only local source layers are needed.
All coordinates are local metres. Types indicate rendering styles, not surveyed uses.
"""
import collections
import json
from math import atan2, hypot, cos, sin, ceil
from pathlib import Path
import shapely as s


def load(name):
    return json.loads(Path('data', name).read_text())


def pairs(a):
    return list(zip(a[::2], a[1::2]))


def poly(p):
    return s.Polygon(pairs(p[0]), [pairs(r) for r in p[1:]]).buffer(0)


def pack(bounds):
    corners = list(bounds.exterior.coords)
    edges = [(u-x, v-z) for (x,z),(u,v) in zip(corners,corners[1:])]
    dx, dz = max(edges, key=lambda e: hypot(*e))
    x,z = bounds.centroid.coords[0]
    return [round(x,2),round(z,2),round(atan2(dz,dx),5),
            round(hypot(dx,dz),2),round(bounds.area/hypot(dx,dz),2)]


raw=load('model.json')
edits=load('road-updates.json')
for i,r in zip(edits['remove'],edits['add']):
    raw['roads'][i]=r
raw['roads'].extend(edits['add'][len(edits['remove']):])
tags=[t.replace('環','环') for t in edits['tags']]+['']
land=[poly(p) for k,p in raw['bg']]
zones=s.STRtree(land)
lines=[s.LineString(pairs(a)) for k,w,a in raw['roads']]
roads=s.STRtree(lines)
beds=[g.buffer(w*.5,cap_style='flat') for g,(_,w,_) in zip(lines,raw['roads'])]
paved=s.STRtree(beds)
water=load('history/timeline.json')['frames']['2026']
lakes=s.STRtree([poly(raw['water'][i]) for i in water['water']]+[poly(p) for p in water['ponds']])
plans=[poly(p) for _,_,p in raw['build']]
houses=s.STRtree(plans+[poly(p) for _,_,_,p in raw['landmarks'].values()])
types=[f['properties']['type'] for f in load('建筑轮廓.geojson')['features']
       if not f['properties']['name']]
assert len(types)==len(plans)
# Skip existing custom buildings, public facilities and sites reserved for
# hand-built groups. Do not derive a shopfront from a building centre.
skip={424,7,8,*range(398,408),4531,4532,3424,3425,3427,3428,3429,12,74,98}
avoid=[s.Point(p['x'],p['z']).buffer(32) for p in load('places.json') if 'x' in p]
protected=s.STRtree(avoid)
def frontage(i,plan):
    if not isinstance(plan,s.Polygon) or len(protected.query(plan,'intersects')):return
    if not len(roads.query(plan,'dwithin',distance=25)):return
    ring=plan.exterior
    win=None
    for (x,z),(X,Z) in zip(ring.coords, list(ring.coords)[1:]):
        w=hypot(X-x,Z-z)
        if w<7.4:continue
        a=atan2(Z-z,X-x)+(3.14159265 if ring.is_ccw else 0)
        x,z=(x+X)*.5,(z+Z)*.5
        ux,uz=cos(a),sin(a)
        def pt(d,t=0):return (x-d*uz+t*ux,z+d*ux+t*uz)
        ray=s.LineString([pt(.1),pt(25)])
        indices=roads.query(ray,'intersects')
        if not len(indices):continue
        j=int(min(indices,key=lambda j:(lines[j].distance(s.Point(x,z)),j)))
        k,b,_=raw['roads'][j]
        if k not in (1,2) or b<5 or not tags[j]:continue
        inter=ray.intersection(lines[j])
        length=inter.distance(s.Point(x,z))
        if length-b/2<1.18 or length-b/2>17:continue
        clear=s.LineString([pt(.05),pt(length-.15)])
        if any(item!=i for item in houses.query(clear,'intersects')):continue
        breadth=min(48,w-.75)
        strip=s.Polygon([pt(d,t*breadth/2) for d,t in [(.05,-1),(.05,1),(1.08,1),(1.08,-1)]])
        if len(paved.query(strip,'intersects')) or len(lakes.query(strip,'intersects')):continue
        if len(houses.query(strip,'intersects')):continue
        score=b+.1*breadth-.22*length
        if not win or score>win[0]:win=(score,[round(x,2),round(z,2),round(a,5),round(breadth,2),j])
    if win:return win[1]


# A local roof frame is saved only when the outline fits a rectangular ridge.
# For other large roofs use an inscribed service zone, never span a courtyard.
styles=[]
ridges={}
fronts={}
for i,((h,k,p),plan,t) in enumerate(zip(raw['build'],plans,types)):
    styles.append(0)
    if i in skip or plan.area<25:continue
    zones_here={raw['bg'][j][0] for j in zones.query(plan.centroid,'within')}
    public='civic' in zones_here or t in ('school','hospital')
    works=t=='industrial' or ('industrial' in zones_here and plan.area>205 and h<30)
    works=works or (k==1 and plan.area>1400 and h<=16 and not zones_here)
    if public or t in ('apartments','hotel','residential','commercial'):works=False
    # 1 works, 2 domestic pitched roof, 3 apartment, 4 public, 5 low-rise
    style=4 if public else 1 if works else 3 if t=='apartments' or h>=19 else 5
    if style==5 and h<=14 and plan.area<400 and (i*37)%100<35:style=2
    if style in (1,2) or plan.area>=460 or (plan.area>=130 and i%3==1):
        frame=plan.minimum_rotated_rectangle
        if plan.area/frame.area>.974:
            vec=pack(frame)
            if vec[4]>=4:ridges[i]=vec
        elif plan.area>560:
            c=s.maximum_inscribed_circle(plan,tolerance=1.)
            r=c.length
            if r>5:
                x,z=c.coords[0]
                ridges[i]=[round(x,2),round(z,2),pack(frame)[2],round(r*1.53,1),round(r,1),1]
    if style==2 and i not in ridges:style=5
    styles[i]=style
    if h>5.3 and not public and t not in ('apartments','hospital','school','residential','hotel'):
        f=frontage(i,plan)
        if f:fronts[i]=f
print('styles',collections.Counter(styles),'roof frames',len(ridges),'facades',len(fronts),flush=True)

# Explicitly carry the underlying road index so year changes and spelling
# correction do not change sign positions. Skip junctions and wet banks.
lamps=[]
signs=[]
bridges=[]
used=collections.defaultdict(list)
for i,(line,(k,w,a),name) in enumerate(zip(lines,raw['roads'],tags)):
    if k<1 or line.length<24:continue
    core=k==2
    if k>=2 or name:
        for j in lakes.query(line,'intersects'):
            cross=line.intersection(lakes.geometries[j])
            for g in s.get_parts(cross):
                if g.length<9 or not isinstance(g,s.LineString):continue
                bridges.append([i, [round(n,2) for pt in g.coords for n in pt]])
    if not name and k<2:continue
    step=43 if k==2 else 63 if k==3 else 90
    count=max(1,round(line.length/step))
    for u in range(count):
        m=line.length*(u+.5)/count
        x,z=line.interpolate(m).coords[0]
        L=line.interpolate(m-3);R=line.interpolate(m+3)
        theta=atan2(R.y-L.y,R.x-L.x)
        c=cos(theta);t=sin(theta)
        for side in ([1,-1] if w>=12.4 or k==1 else [1]):
            X=x-side*t*(w*.5+.78);Z=z+side*c*(w*.5+.78)
            point=s.Point(X,Z)
            if len(houses.query(point,'dwithin',distance=.9)) or len(lakes.query(point,'intersects')):continue
            if len(paved.query(point,'dwithin',distance=.43)):continue
            vec=[i,round(X,2),round(Z,2),round(theta,5),side]
            if k>=2 and not (core and -750<x<320 and -350<z<1790):
                lamps.append(vec)
            if k>=3 or not name or (name=='中兴大道中' and -40<z<240):continue
            if any(hypot(x-X0,z-Z0)<470 for X0,Z0 in used[name]):continue
            if k==1 and side<0 and u%2==0:continue
            # Keep the board on the sidewalk, with a longitudinal offset
            # from a possible lamp at the same sample.
            B=s.Point(X+3*c,Z+3*t)
            if len(houses.query(B,'dwithin',distance=1.9)) or len(paved.query(B,'dwithin',distance=.3)):continue
            if len(lakes.query(B,'intersects')):continue
            signs.append([i,round(B.x,2),round(B.y,2),round(theta,5),side])
            used[name].append((x,z))
            if k==1:break
fields={}
for i,p in enumerate(raw['pitches']):
    g=poly(p)
    if g.area<160:continue
    frame=g.minimum_rotated_rectangle
    if g.area/frame.area<.95:continue
    vec=pack(frame)
    if 1.33<vec[3]/vec[4]<2.25 and vec[4]>9:fields[i]=vec
styles=''.join(map(str,styles))
result=dict(styles=styles,roofs=ridges,fronts=fronts,lamps=lamps,signs=signs,bridges=bridges,fields=fields)
Path('data/blocks.json').write_text(json.dumps(result,separators=(',',':'),allow_nan=False))
print('lamps',len(lamps),'signs',len(signs),'names',len(used),'bridges',len(bridges),'fields',len(fields))
