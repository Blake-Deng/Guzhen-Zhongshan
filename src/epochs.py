"""Rebuild the town time slices. Input references in data/history/sources.json.
Run from repo root with numpy scipy rasterio shapely>=2 pillow.
Coordinates in the output are metres in the same local frame as prepare.py.
"""
from pathlib import Path
import json
import numpy as np
import shapely as s
from shapely.geometry import shape
from PIL import Image
from scipy import ndimage as nd
import rasterio as rio
from rasterio.features import rasterize,shapes
from rasterio.warp import reproject,Resampling
from affine import Affine
root=Path('work/history')
out=Path('data/history')
out.mkdir(exist_ok=True)
D=json.loads(Path('data/model.json').read_text())
X,Z=-3800,-7400
dims=(1360,760)
grid=Affine(10,0,X,0,10,Z)
geo=Affine(10/102800,0,113.185+X/102800,0,-10/110750,22.62-Z/110750)
years=[2000,2005,2010,2015,2020,2025,2026]
def load(name,band=1,discrete=False):
    with rio.open(root/(name+'.tif')) as src:
        dst=np.zeros(dims,'float32')
        reproject(rio.band(src,band),dst,dst_crs='EPSG:4326',dst_transform=geo,
                  resampling=Resampling.nearest if discrete else Resampling.bilinear)
    return dst
def polygon(p):
    a=[np.array(r).reshape(-1,2) for r in p]
    return s.Polygon(a[0],a[1:]).buffer(0)
def parts(g):
    if g.is_empty:return
    if g.geom_type=='Polygon':yield g
    elif hasattr(g,'geoms'):
        for a in g.geoms:yield from parts(a)
def encode(poly):
    return [np.round(np.array(r.coords[:-1]).ravel(),1).tolist() for r in [poly.exterior,*poly.interiors] if len(r.coords)>3]
def dump(filename,obj):
    (out/filename).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
def mask(geoms):
    return rasterize(geoms,out_shape=dims,transform=grid,dtype='uint8').astype(bool)
def sample(field,pts):
    i,j=np.floor((np.array(pts)-[X,Z])/10).astype(int).T
    return field[j.clip(0,dims[0]-1),i.clip(0,dims[1]-1)]
def patches(field,threshold,minsize,radius):
    a=(nd.gaussian_filter(field.astype('f'),radius)>threshold)&townmask
    for obj,value in shapes(a.astype('uint8'),mask=a,transform=grid):
        g=shape(obj)
        if g.area<minsize:continue
        g=g.simplify(8).buffer(6,quad_segs=2).buffer(-6,quad_segs=2).simplify(4)
        for poly in parts(g.intersection(town)):
            if poly.area>minsize*.6:yield poly
town=polygon(D['town'])
townmask=mask([town])
water=[polygon(g) for g in D['water']]
footprints=[polygon(p) for _,_,p in D['build']]
centres=np.array([p.representative_point().coords[0] for p in footprints])
treepoints=np.array(D['trees']).reshape(-1,2)
wsf=load('wsf22',discrete=True)
assert wsf.max()==2015
def spectral(year):
    if year<2020:
        name='gzlandsat'+str(year)
        red,green,blue,nir,swir=[load(name,b)*.0000275-.2 for b in range(1,6)]
        rgb=np.stack([red,green,blue],axis=-1)
        lo,hi=np.percentile(rgb[townmask],[.6,99.82],axis=0)
        rgb=255*np.clip((rgb-lo)/(hi-lo),0,1)**.68
    else:
        name=str({2020:20201205,2025:20251129,2026:20261129}.get(year,year))
        red,green,nir,swir=[load(name+'-'+k)/10000 for k in ['red','green','nir','swir16']]
        rgb=None if year==20261007 else np.stack([load(name+'-visual',k) for k in [1,2,3]],axis=-1)
    ndvi=(nir-red)/np.maximum(nir+red,.02)
    mndwi=(green-swir)/np.maximum(green+swir,.02)
    wet=(mndwi>.11)&(ndvi<.25)&(swir<.113)
    if rgb is not None:
        im=Image.fromarray(rgb.clip(0,255).astype('uint8'))
        if year<2020:im=im.resize((380,680),Image.Resampling.LANCZOS)
        im.save(out/(str(year)+'.webp'),quality=89)
    return wet,ndvi,red,swir,rgb
sat={y:spectral(y) for y in years+[20261007]}
for y,(wet,veg,r,sw,_) in sat.items():
    print(y,'water ha',np.sum(wet&townmask)//100,'green ha',np.sum((veg>.42)&townmask)//100,'wet at houses',sample(wet,centres).sum())

# Keep river geometry and mapped canals. Only retire broad isolated pond
# polygons when the prior-year water evidence and two dry observations agree.
pond_map=rasterize([(g,i+1) for i,g in enumerate(water)],out_shape=dims,transform=grid)
def cover_fraction(field):
    return np.bincount(pond_map.ravel(),field.ravel(),minlength=len(water)+1)[1:]/np.maximum(np.bincount(pond_map.ravel(),minlength=len(water)+1)[1:],1)
fractions={y:cover_fraction(sat[y][0]) for y in sat}
disappeared=[]
stable=[]
for i,g in enumerate(water):
    broad=g.area>1400 and g.area/g.length>7 and g.area<120000
    if not broad:stable.append(i);continue
    if max(fractions[2020][i],fractions[2025][i])>.27 and max(fractions[20261007][i],fractions[2026][i])<.15:
        pt=g.representative_point()
        disappeared.append(dict(i=i,x=round(pt.x),z=round(pt.y),area=round(g.area),
             water=[int(round(100*fractions[y][i])) for y in [2020,2025,20261007,2026]]))
print('Dry observations:',disappeared)
patch=json.loads(Path('data/road-updates.json').read_bytes())
roads=D['roads'][:]
for i,row in zip(patch['remove'],patch['add']):roads[i]=row
roads+=patch['add'][len(patch['remove']):]
tags=patch.get('tags',['']*len(D['roads']))+['']*(len(roads)-len(D['roads']))
roadshapes=[s.LineString(np.array(a).reshape(-1,2)) for _,_,a in roads]
samples=[s.get_coordinates(g.interpolate(.5,normalized=True)) if g.length<30 else
         s.get_coordinates(s.line_interpolate_point(g,np.linspace(0,1,2+int(g.length/35)),normalized=True)) for g in roadshapes]
rdmask=mask([l.buffer(r[1]/2+3) for l,r in zip(roadshapes,roads)])
treeMask=np.zeros(len(treepoints),'uint8')
buildingMask=np.zeros(len(centres),'uint8')
epochs={}
# Cover for previously unmodelled LARGE roofs only. The footprints are
# estimated blocks. Avoid inferring individual residences from 10 m data.
existing=mask(footprints+[polygon(r[3]) for r in D['landmarks'].values()])
housingAreas=mask([polygon([p['ring']]) for p in json.load(open('data/places.json')) if p['category']=='楼盘' and 'ring'in p])
for x,z,rx,rz in [(1670,1900,225,98),(300,0,156,300),(1280,598,210,130),(-745,-2205,190,190),
                  (897,-2540,150,150),(-975,-4410,160,180),(1712,-3042,180,180),(810,-896,145,145)]:
    housingAreas|=mask([s.box(x-rx,z-rz,x+rx,z+rz)])
# A raster veto can miss a narrow street or a wall between pixels.
# Reject candidate footprints against original geometry before export.
avoid=s.STRtree(footprints+[polygon(r[3]) for r in D['landmarks'].values()]+water+
                [g.buffer(row[1]/2) for g,row in zip(roadshapes,roads)]+
                [s.LineString(np.array(D['rail']).reshape(-1,2)).buffer(7)]+
                [polygon(p) for p in D['parks']+D['pitches']])
blocked=nd.binary_dilation(existing|rdmask|housingAreas,iterations=1)|mask(water)
def bright(y):
    wet,veg,red,sw,rgb=sat[y]
    return (red>.206)&(sw>.154)&(veg<.22)&(~wet)
possible=bright(2026)&bright(20261007)&~blocked
roofs=[]
for p in patches(possible,.57,950,.68):
    if p.area>18000 or p.area/p.minimum_rotated_rectangle.area<.47:continue
    g=p.simplify(7).buffer(-2).simplify(4)
    if g.geom_type!='Polygon' or g.area<640:continue
    if len(avoid.query(g.buffer(.5),predicate="intersects")):continue
    pts=mask([g])
    first=next((y for y in [2020,2025] if bright(y)[pts].mean()>.44),2026)
    roofs.append([first,encode(g)])
print('Additional roof clusters',len(roofs),[sum(r[0]==y for r in roofs) for y in [2020,2025,2026]])
# Reconstruct at the level of settlement patches. WSF is not a building register.
for bit,y in enumerate(years):
    wet,veg,red,sw,rgb=sat[y]
    greenCut=np.percentile(veg[townmask],93)*.64
    farm=nd.gaussian_filter((veg>greenCut).astype('f'),1.3)>.51
    built=(wsf>0)&(wsf<=y)
    if y>=2020:built|=(veg<greenCut*.74)&(sw>.115)&~wet
    urban=nd.gaussian_filter(built.astype('f'),1.8)
    present=sample(urban,centres)>.45
    if y>=2025:present[:]=True
    if y<=2020:present &= ~sample(farm,centres)
    if y==2025:
        # Avoid retroactively adding present buildings on unambiguous pools.
        present &= ~sample(nd.gaussian_filter(wet.astype('f'),1.1)>.68,centres)
    if y==2026:present[:]=True
    keep=[]
    for i,((k,w,a),pts,tag) in enumerate(zip(roads,samples,tags)):
        if y>=2025:keep.append(i);continue
        if i>=len(D['roads']):
            if y>=2020:keep.append(i)
            continue
        tag=tag.replace('環','环')
        if i in (1198,1199,1203,1204,1205,1206,1218,1242,1243,1244,1245,1246,1247,1248,1249):tag='广佛江珠高速'
        if i in (1339,1340,1341,1342,1350,1425,1426,1430,1431,1432,1433,1435,1438,1441,1442,1443,1444,1447,1448):tag='中山西环高速'
        minyear=next((v for n,v in [('古镇快线',2015),('中山西环',2025),('广佛江珠',2020),('珠三角环线',2005),('深岑高速',2005),('古镇站',2015),('荷塘大桥',2000),('外海大桥',2000),('岐江公路',2000)] if n in tag),None)
        if minyear is not None:
            if y>=minyear:keep.append(i)
            continue
        # Unnamed motorway ramps near the new ring roads follow their corridor.
        mx,mz=np.mean(pts,axis=0)
        if k==3 and not tag and ((mx>2200 and -3400<mz<1850)or(mx< -1980 and mz<0 and y<2020)):continue
        developed=sample(urban,pts).mean()
        if developed>(.13 if k>=2 else .25 if k==1 else .39) or (y>=2020 and k>0):
            keep.append(i)
    # Use contemporaneous water pixels for historical ponds. Retain mapped
    # narrow channels that the sensor cannot resolve. Water takes priority.
    missing={p['i'] for p in disappeared if y==2026 or (y==2025 and p['water'][1]<15)}
    kept=[i for i in range(len(water)) if i not in missing and (i in stable or y>=2025 or fractions[y][i]>.19)]
    base=mask([water[i] for i in kept])
    detected=wet.copy()
    if y==2026:detected &= sat[20261007][0]
    if y>=2020:
        occupied=existing.copy()
        # Keep the former ponds at future developments until a site appears.
        if y>=2025:occupied|=housingAreas
        occupied|=mask([polygon(rings) for since,rings in roofs if since<=y])
        detected &= ~occupied
    elif y>=2015:detected &= ~existing
    extras=list(patches(detected&~nd.binary_dilation(base,iterations=1),.54,3400 if y<2020 else 1550,1.35 if y<2020 else .86))
    if y>=2020:extras=[p for p in extras if p.area/p.length>5.5]
    watermask=base|mask(extras)
    if y<=2025:present &= ~sample(watermask,centres)
    buildingMask|=present.astype('uint8')<<bit
    green=list(patches(farm&~watermask,.51,3300 if y<2020 else 1850,1.35))
    greenmask=mask(green)
    edges=mask([roadshapes[i].buffer(roads[i][1]/2+6) for i in keep if roads[i][0]>=2])
    treePresent=sample(~possible&(greenmask|edges|(veg>greenCut))&~watermask,treepoints)
    treeMask|=treePresent.astype('uint8')<<bit
    epochs[y]=dict(roads=keep,water=kept,ponds=[encode(g) for g in extras],green=[encode(g) for g in green],
                   wetHa=int(round(np.sum(townmask&wet)/100)))
    print(y,'blocks',int(present.sum()),'roads',len(keep),'green',len(green),'trees',int(treePresent.sum()),'extra water',len(extras))
dump('timeline.json',dict(tree=treeMask.tolist(),build=buildingMask.tolist(),roofs=roofs,changes=disappeared,frames=epochs))
