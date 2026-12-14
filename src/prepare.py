"""Create the local metre-space model from WGS84 source layers. Run from the project root."""
import os, json, math, random, collections, xml.etree.ElementTree as ET
import shapely as s, numpy as np, rasterio, rasterio.features
from shapely.ops import polygonize, linemerge
def gaussian_filter(arr,sigma):
    k=np.exp(-np.arange(-5.,6.)**2/(2*sigma*sigma));k/=k.sum()
    for i in (0,1):arr=np.apply_along_axis(lambda x:np.convolve(x,k,"same"),i,arr)
    return arr
from shapely.geometry import shape, mapping
from pathlib import Path
R=random.Random(2318)
def proj(c):
    a=np.array(c,dtype=float)
    return (a-[113.185,22.620])*[102800.,-110750.]
def loc(g):return s.transform(g,proj)
def geo(g):return s.transform(g,lambda a:np.round(a/[102800.,-110750.]+[113.185,22.620],7))
def flat(c):
    return np.round(np.array(c).ravel(),1).tolist()
def poly(g):
    return [flat(r.coords[:-1]) for r in [g.exterior,*g.interiors]]
def parts(g):
    if g.is_empty:return
    if hasattr(g,'geoms'):
        for k in g.geoms:yield from parts(k)
    elif isinstance(g,s.Polygon):yield g
def lines(g):
    if hasattr(g,'geoms'):
        for k in g.geoms: yield from lines(k)
    elif isinstance(g,s.LineString) and g.length>1:yield g
def coords(geom,small=10,tol=.6):
    return [poly(p) for p in parts(geom.simplify(tol)) if p.area>small]
def jswrite(name,d):
    Path('data/'+name).write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'),allow_nan=False))
def tags(x):return {k.get('k'):k.get('v') for k in x.findall('tag')}
ways={}; relations={}
for part in ['town','south']:
    rt=ET.parse('work/'+part+'.osm').getroot()
    nodes={k.get('id'):[float(k.get('lon')),float(k.get('lat'))] for k in rt.findall('node')}
    for w in rt.findall('way'):
        c=proj([nodes[n.get('ref')] for n in w.findall('nd')])
        if len(c)>1: ways[int(w.get('id'))]=(tags(w),s.LineString(c))
    relations.update({int(r.get('id')):r for r in rt.findall('relation')})
def ringrel(n):
    r=relations[n]
    def getrings(role):return list(polygonize([ways[int(k.get('ref'))][1] for k in r.findall('member') if k.get('role')==role and int(k.get('ref')) in ways]))
    return s.union_all(getrings('outer')).difference(s.union_all(getrings('inner')))
town=ringrel(5668294)
print('boundary',town.bounds,town.area*1e-6,flush=True)
jswrite('古镇镇界.geojson',{'type':'Feature','properties':{'name':'古镇镇','source':'© OpenStreetMap contributors, relation 5668294, ODbL 1.0'},'geometry':mapping(geo(town))})
s.prepare(town)
D={'town':poly(town.simplify(.8)),'area':round(town.area/1e6,2),'roads':[],'parks':[],'water':[],'bg':[],'build':[],'trees':[],'named':[]}
road_widths={'motorway':12,'trunk':12,'primary':12,'secondary':10,'tertiary':8,'unclassified':5,'residential':4.5,'living_street':4.5,'pedestrian':5,'service':4,'footway':2.4,'steps':2.4,'path':2.2,'track':3}
waters=[ringrel(11516229),ringrel(18084149),ringrel(66266)]
gardens=[];reserve=[];blocks=[];roadbits=[];streettrees=[];osmb=[];fields=[];names=collections.defaultdict(list)
for wid,(t,l) in ways.items():
    if not town.intersects(l):continue
    hn=t.get('highway','');rd=hn.split('_')[0]
    if rd in road_widths and t.get('area')!='yes' and t.get('tunnel')!='yes':
        w=road_widths[rd]
        if w>=8 and t.get('oneway')!='yes':w*=1.55
        if '_link'in hn:w=min(w,6.6)
        typ=3 if rd in ('motorway','trunk') else 2 if w>=9 else 1 if w>3 else 0
        for g in lines(l.intersection(town)):
            g=g.simplify(.55)
            D['roads'].append([typ,round(w,1),flat(g.coords)])
            if t.get('name'):names[t['name']].append(g)
            roadbits.append(g.buffer(w*.51,quad_segs=2))
            if typ==2 and g.length>40:
                for dist in np.arange(11,g.length-5,15):
                    x,z=g.interpolate(dist).coords[0]
                    a,b=g.interpolate(dist+2).coords[0]
                    ang=math.atan2(b-z,a-x)
                    for j in (-1,1):
                        if R.random()>.77:continue
                        streettrees.append([x-math.sin(ang)*j*(w/2+2.7),z+math.cos(ang)*j*(w/2+2.7)])
    if t.get('waterway') in ('stream','canal','ditch'):
        waters.append(l.buffer(6.4 if t.get('waterway')=='canal' else 3.2,quad_segs=2))
    if not l.is_closed or len(l.coords)<4: continue
    a=s.Polygon(l).buffer(0)
    if t.get('natural')=='water' or t.get('waterway')=='riverbank':waters.append(a)
    if t.get('leisure') in ('park','garden','nature_reserve') or t.get('landuse') in ('grass','forest'):gardens.append(a)
    elif t.get('landuse') in ('residential','industrial','retail','commercial') or t.get('amenity') in ('hospital','school'):blocks.append((a,t.get('landuse','civic')))
    if t.get('leisure')=='pitch':fields.append(a)
    if 'building'in t and town.contains(a.centroid):
        if a.area>15:osmb.append((a,t,wid))
rail=linemerge([ways[i][1] for i in (154395104,1355579061,1355579059,164295942,164295944,161234151,161234149)]).intersection(town)
rail=max(lines(rail),key=lambda l:l.length)
if rail.coords[0][0]>rail.coords[-1][0]:rail=s.reverse(rail)
D['rail']=flat(rail.coords)
print('rail',rail.length,rail.bounds)
roadbits.append(rail.buffer(7))
D['named']=[[key,flat(max(val,key=lambda l:l.length).interpolate(.5,normalized=True).coords)] for key,val in names.items() if sum(v.length for v in val)>260]
# ESA WorldCover class masks. Preserve mapped shorelines and use additional small water polygons away from them.
with rasterio.open('work/esa.tif') as f:
    land=f.read(1);transform=f.transform
def cover(n,min_area,blur,th):
    grid=(gaussian_filter(np.isin(land,n).astype('float32'),blur)>th).astype('uint8')
    g=[]
    for obj,val in rasterio.features.shapes(grid,mask=grid.astype(bool),transform=transform):
        p=loc(shape(obj))
        if p.area<min_area or not town.intersects(p):continue
        p=p.simplify(9).buffer(9,quad_segs=2).buffer(-9,quad_segs=2).simplify(4)
        if not p.is_empty:g.append(p)
    return s.union_all(g).intersection(town)
park=s.union_all(gardens).intersection(town)
water=s.union_all(waters).intersection(town)
ponds=cover([80],680,.85,.48)
extra=s.union_all([p for p in parts(ponds) if p.area<115000 and not p.intersects(water)])
water=water.union(extra)
D['water']=coords(water,20,1.2)
D['parks']=coords(park)
D['pitches']=coords(s.union_all(fields).intersection(town))
trees=cover([10],1350,1.35,.50)
D['wood']=coords(trees,500,3.5)
D['grass']=coords(cover([30,40,10,90],1800,1.45,.44),800,3.5)
for a,k in blocks:
    for p in coords(a.intersection(town),500,2):D['bg'].append([k,p])
print('green and water',len(D['wood']),len(D['water']),water.area,flush=True)
# Reserve the two rows of Xingfu Huating for the separate housing model.
court=s.Polygon([(1456,1815),(1845,1849),(1835,1986),(1445,1949)])
# Align mapped buildings to OSM first, then use Overture for other roofs.
special={653918494:('利和中心',305),653918495:('万腾灯博',42),653918493:('利和南楼',121),653918492:('利和北楼',121),164295945:('古镇站',24),404101061:('星光联盟',64),404101058:('苏炳添体育馆',33),404101059:('光立方',36),635151228:('古镇灯饰大厦',98),642087269:('华艺广场',53),1418716102:('灯都古镇会议展览中心',15),636475525:('大信新都汇',32),161234138:('古镇镇政府',28),127530815:('时代广场',86),635151303:('银泉广场',106),635151275:('华丰汇',108)}
def features(name):
    fs=json.loads(Path('work/'+name+'.geojson').read_bytes())['features']
    gs=s.transform(s.from_geojson(json.dumps({'type':'FeatureCollection','features':fs})),proj)
    geoms=s.get_parts(gs);mask=s.contains(town,s.centroid(geoms)) & (s.area(geoms)>=22)
    for i in np.flatnonzero(mask): yield geoms[i],fs[i]['properties']
# Height field. Keep the footprint layer independent of the optional estimate layer.
est=[(g,float(t['height']),t['id']) for g,t in features('cmab') if t.get('height') and float(t['height'])>=2.0]
D['heightSrc']='CMAB'
ht=s.STRtree([k[0] for k in est])
keepout=s.STRtree([*roadbits,water,court,*[k[0].buffer(.9) for k in osmb]])
bdata=[];stats=collections.Counter()
for a,t,wid in osmb:
    for p in parts(a.intersection(town)):
        if p.area>18:bdata.append((p,t.get('building',''),wid,'osm'))
print('OSM',len(bdata),flush=True)
for geom,t in features('overture'):
    if 'openstreetmap'in t['source'].lower() or t['source']=='OpenStreetMap': continue
    if not geom.is_valid:geom=geom.buffer(0)
    no=keepout.query(geom,predicate='intersects')
    if len(no):geom=geom.difference(s.union_all(keepout.geometries[no]))
    for p in parts(geom):
        if p.area<24 or p.area/p.length<1.0:continue
        p=p.simplify(.65)
        if not town.contains(p):
            p=max(parts(town.intersection(p)),key=lambda g:g.area,default=None)
            if not p: continue
        bdata.append((p,t.get('class') or '',t['id'],'overture'))
# Use only separate building masses where no footprint is present in OSM or Overture.
seen=s.STRtree([g for g,*_ in bdata])
for a,h,ref in est:
    for p in parts(a):
        if p.area<120 or p.area/p.length<2 or not town.covers(p):continue
        if len(seen.query(p,predicate="dwithin",distance=2.0)):continue
        if len(keepout.query(p,predicate="intersects")):continue
        bdata.append((p.simplify(.85),'',ref,'cmab'))
print("layer counts",collections.Counter(b[3] for b in bdata),flush=True)
s.prepare(park)
source=[];heightList=[];D['landmarks']={}
for p,k,wid,src in bdata:
    area=p.area
    cx,cz=p.centroid.coords[0]
    sample=p.representative_point()
    i=ht.nearest(sample)
    dist=sample.distance(est[i][0])
    h=est[i][1];method='sample'
    if dist>7:
        h=(R.randint(2,5)*3.4 if area<330 else R.randint(3,7)*3.8)
        method='typical'
    if k=='apartments' and (h<15 or method=='typical'):
        h=R.choice([21,27,30,36,42]);method='typical'
    if k=='office' and h<10:h=18;method='typical'
    if wid in special:
        key,h=special[wid]
        D['landmarks'][key]=[round(cx,2),round(cz,2),h,poly(p)]
        method='reported' if wid==653918494 else 'design'
    else:
        h=round(max(3.4,min(130,h)),1)
        cls=2 if h>37 else (1 if area>850 and h<23 else 0)
        D['build'].append([h,cls,poly(p)])
    stats[method]+=1
    source.append({'type':'Feature','properties':{'source':src,'id':wid,'type':k,'name':special.get(wid,[''])[0]},'geometry':mapping(geo(p))})
    heightList.append([wid,h,method])
print('heights',D['heightSrc'],stats,flush=True)
jswrite('建筑轮廓.geojson',{'type':'FeatureCollection','attribution':'© OpenStreetMap contributors and Overture Maps Foundation. ODbL 1.0. Includes East Asian Buildings, doi:10.5281/zenodo.8174931. Includes CMAB, Zhang et al., 2025, doi:10.6084/m9.figshare.27992417.v7, CC BY 4.0. Clipped and simplified.','features':source})
jswrite('楼高估计.json',{'source':D['heightSrc'],'columns':['footprint_id','height_m','method'],'heights':heightList})
D['count']=len(bdata);D['stats']=dict(stats)
# Trees are decorative. Keep paths, rail, water and building outlines clear.
obstacles=s.STRtree([water,court,*roadbits,*[p for p,*_ in bdata]])
pts=streettrees
for zone,spacing in ((trees,19),(park,12.3)):
    for p in parts(zone):
        x,y,u,v=p.bounds;s.prepare(p)
        for _ in range(int((u-x)*(v-y)/spacing**2)):
            a,b=R.uniform(x,u),R.uniform(y,v)
            if s.contains_xy(p,a,b):pts.append([a,b])
pts=s.points(pts);keep=s.contains(town,pts);keep[obstacles.query(pts,predicate='dwithin',distance=1.6)[0]]=False
D['trees']=np.round(s.get_coordinates(pts[keep]),1).ravel().tolist()
print('trees',len(D['trees'])//2,'roads',len(D['roads']),'reference',[(k,*v[:3]) for k,v in D['landmarks'].items()],flush=True)
jswrite('model.json',D)
