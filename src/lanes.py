"""Turn imagery-supported open-space skeletons into a separate 2026 estimate.

Run lane_obstacles.py, lane_surface.py, then this file from the project root.
Only attached corridors that pass the surface, direction and footprint tests
are exported. The paths do not add traversable edges to the traffic graph.
"""
from collections import Counter
import math,json
import networkx as nx
import numpy as np
import shapely as s
from scipy import ndimage as nd
from shapely.ops import nearest_points
from lane_surface import ROOT,X,Z,DIMS,read,xy,poly,layers,raster,band


def chains(indices):
    # Pixel graph. Suppress diagonal shortcuts at right angles so that
    # intersections do not fragment into clusters of one-pixel edges.
    w=DIMS[1]
    on=np.zeros(DIMS,dtype=bool).ravel()
    on[indices]=True
    conn=np.zeros(len(on),np.uint8)
    steps=[1,w,w-1,w+1,-1,-w,1-w,-w-1]
    for i,d in enumerate(steps[:4]):
        use=on[indices+d]
        if i>=2:use&=~on[indices+w]&~on[indices+(d-w)]
        a=indices[use]
        conn[a]|=1<<i
        conn[a+d]|=16<<i
    deg=np.array([k.bit_count() for k in range(256)],'u1')[conn[indices]]
    lookup=[[steps[i] for i in range(8) if k&(1<<i)] for k in range(256)]
    # Every retained component must attach to a mapped road. Isolated
    # one-pixel loops and unconnected traces do not seed any candidates.
    for start in indices[deg!=2].tolist():
        for d in lookup[conn[start]]:
            a,b=start,start+d
            path=[start,b]
            while len(ns:=lookup[conn[b]])==2:
                a,b=b,b+(ns[0] if b+ns[0]!=a else ns[1])
                path.append(b)
            if start<b:
                pts=np.array(path)
                yield s.LineString(np.column_stack((pts%w+X+.5,pts//w+Z+.5)))

def centerlines(arcs):
    # Remove short isolated burrs, joining genuinely continuous runs before simplification.
    arcs=list(arcs)
    for limit in [6,11,14]:
        deg=Counter(pt for l in arcs for pt in [l.coords[0],l.coords[-1]])
        arcs=[l for l in arcs if l.length>=limit or min(deg[l.coords[0]],deg[l.coords[-1]])>=2]
        arcs=list(s.line_merge(s.MultiLineString(arcs)).geoms)
    return [l.simplify(1.65) for l in arcs if l.length>3]

def trace():
    inputs=np.load(ROOT/'surface.npz')
    arcs=centerlines(chains(inputs['indices']))
    print('Topology',len(arcs),sum(l.length for l in arcs),flush=True)
    (ROOT/'arcs.json').write_text(json.dumps([list(g.coords) for g in arcs],separators=(',',':')))

def pieces(line):
    if line.is_empty:return
    if line.geom_type=='LineString':
        if line.length>3:yield line
    else:
        for g in getattr(line,'geoms',[]):yield from pieces(g)

def package():
    raw,roads,obs=layers()
    area=poly(raw['town'])
    estates=read('data/estates.json')
    # Existing landscaped paths are already part of the base map.
    inside=[poly(p) for v in estates.values() for p in v['lanes']]
    paths=s.STRtree(inside)
    lots=[p for p,t,_ in obs if t=='lot' and p.area>500]
    lots.extend(s.Polygon(xy(u['ring'])) for u in read('data/places.json')
                if u.get('category')=='楼盘' and 'ring' in u and not u.get('approx'))
    avoid=[p for p,t,_ in obs if t!='lot']
    avoid.extend([poly(p) for p in raw['parks']])
    avoid.extend([poly(p) for k,p in raw['bg'] if k=='civic'])
    avoid.append(s.LineString(xy(raw['rail'])).buffer(7))
    # No invented approaches to railway, expressway or construction lanes.
    avoid.extend(g.buffer(w/2+4) for g,w,k in roads if k==3)
    avoid.append(area.boundary)
    buildings=[p for p,t,_ in obs if t in ('custom','building')]
    blocks=s.STRtree(avoid)
    houses=s.STRtree(buildings)
    # Coarse land use is for labelling and indicative width only.
    styles=read('data/blocks.json')['styles']
    factories=[poly(p) for i,(_,_,p) in enumerate(raw['build']) if styles[i]=='1']
    zones=raster([(g.buffer(16),1) for g in factories]+
                 [(poly(p),1) for k,p in raw['bg'] if k=='industrial']+[(p,2) for p in lots])
    old=[g for g,w,k in roads];index=s.STRtree(old)
    cover=[g.buffer(w/2+2.3,quad_segs=3) for g,w,k in roads]
    beds=s.STRtree(cover)
    high=band('work/guzhen.tif',1)
    tr=nd.maximum_filter(high==1,7)
    cache=np.load(ROOT/'surface.npz')
    score=cache['score']; reject=cache['reject']
    def batches():
        # First carve existing alignments out of the skeleton. Suppress near
        # parallel traces in the road verge and respect pre-modelled walks.
        for coords in read(ROOT/'arcs.json'):
            line=s.LineString(coords)
            for j in sorted(beds.query(line,predicate='intersects')):
                line=line.difference(cover[j])
                if line.is_empty:break
            if line.is_empty: continue
            for j in paths.query(line,predicate='dwithin',distance=1.6):
                line=line.difference(inside[j].buffer(1.6))
                if line.is_empty:break
            yield from pieces(line)
    # Snap to mapped roads only at plausible approaches. The anchor is
    # the projected centre point. All tests below include the entire connector.
    def snap(g,reverse):
        if reverse:g=s.reverse(g)
        p=s.Point(g.coords[0]);q=g.interpolate(min(8,g.length))
        i=index.nearest(p)
        ref,w,k=roads[i]
        j=paths.nearest(p)
        if inside[j].distance(p)<=5.5 and ref.distance(p)>w*.5+3:
            t=nearest_points(inside[j],p)[0]
        elif k==3 or ref.distance(p)>w*.5+6.8:return g,False
        else:t=ref.interpolate(ref.project(p))
        if t.distance(q)<p.distance(q)+p.distance(t)*.48:return g,False
        if len(g.coords)>2 and p.distance(s.Point(g.coords[1]))<3.5:
            return s.LineString([t.coords[0],*g.coords[1:]]),True
        return s.LineString([t.coords[0],*g.coords]),True
    reasons=Counter()
    candidates=[]
    for arc in batches():
        if arc.length<5:continue
        if not arc.is_simple or arc.is_ring or arc.length>1.14*math.dist(arc.coords[0],arc.coords[-1]):
            reasons['bent']+=1;continue
        g,a=snap(arc,False)
        g,b=snap(g,True)
        if a and b and arc.length<12:continue
        g=s.set_precision(g,.1)
        if g.is_empty or not g.is_simple or g.is_ring:continue
        coords=np.array(g.coords)
        vec=np.diff(coords,axis=0)
        lens=np.linalg.norm(vec,axis=1)
        vec/=lens[:,None]
        if np.any((vec[1:]*vec[:-1]).sum(1)<.36):continue
        # Measure evidence at ~2 m intervals, including both ends of a gap.
        pts=s.get_coordinates(s.line_interpolate_point(g,np.linspace(.04,.96,2+int(g.length/2)),normalized=True))
        u,v=np.floor(pts-[X,Z]).astype(int).T
        zone=zones[v,u]
        cat=2 if (zone==2).mean()>.26 else int((zone==1).mean()>.38)
        cell_score=score[v//10,u//10]
        support=high[v,u]
        hard=((support==1)|(support==6)).mean()
        seen=tr[v,u].mean()
        if hard<.76 or (support==0).any() or reject[v//10,u//10].any() or cell_score.mean()<(.52 if seen>=.2 else .61):
            reasons['surface']+=1;continue
        # Suppress open squares, loading yards and passages with no roof
        # on the opposite side. Check paired fronts at three cross sections.
        opposing=0;near=0
        radius=(14,19,18)[cat]
        for j in [len(pts)//4,len(pts)//2,len(pts)*3//4]:
            x,y=pts[j]
            dx,dz=pts[min(j+2,len(pts)-1)]-pts[max(j-2,0)]
            mag=math.hypot(dx,dz)
            sides=0
            for sign in (-1,1):
                reach=radius*sign/mag
                ray=s.LineString([(x,y),(x-dz*reach,y+dx*reach)])
                sides+=bool(len(houses.query(ray,predicate='intersects')))
            opposing+=sides==2;near+=sides>=1
        if (opposing<1 or near<2) and not (seen>=.28 and near>=2) and not (cat==2 and a and b and near>=1):
            reasons['unbounded']+=1;continue
        # Estimate width from the tightest point along the whole alignment.
        clearance=g.distance(avoid[blocks.nearest(g)])
        width=min((3.,4.6,3.3)[cat],math.floor((clearance-.5)*16)/10)
        width=round(width,1)
        if width<(1.6,2.6,1.8)[cat] or not area.covers(g):
            reasons['pinch']+=1;continue
        if any(g.intersection(inside[j].buffer(width/2)).length>width+1.5
               for j in paths.query(g,predicate='dwithin',distance=width/2)):
            reasons['old paths']+=1;continue
        candidates.append([cat,width,coords.ravel().tolist(),int(a)+int(b),opposing,
                           round(float(hard),3),round(float(seen),3),round(float(cell_score.mean()),3),bool(b),bool(a)])
    print('Candidates',len(candidates),Counter(row[0] for row in candidates),reasons,flush=True)
    (ROOT/'candidates.json').write_text(json.dumps(candidates,separators=(',',':')))

def select():
    graph=nx.Graph()
    anchors=set()
    rows=read(ROOT/'candidates.json')
    for row in rows:
        k,w,p,n,paired,built,seen,score,start,end=row
        line=s.LineString(xy(p))
        a,b=tuple(p[:2]),tuple(p[-2:])
        if start:anchors.add(a)
        if end:anchors.add(b)
        if not n and paired==1 and score<.68 and not seen:continue
        if graph.has_edge(a,b) and line.length>=graph[a][b]['length']:continue
        graph.add_edge(a,b,row=row,length=line.length)
    graph.remove_nodes_from([p for group in list(nx.connected_components(graph))
                             if not group&anchors for p in group])
    # Tiny cycles around individual roofs are a common skeleton artefact.
    # Remove the weakest link, then prune newly created dead ends below.
    for loop in nx.cycle_basis(graph):
        pairs=list(zip(loop,loop[1:]+loop[:1]))
        if not all(graph.has_edge(u,v) for u,v in pairs):continue
        if sum(graph[u][v]['length'] for u,v in pairs)>105:continue
        def strength(edge):
            u,v=edge
            row=graph[u][v]['row']
            return row[7]+row[6]+.08*row[4]+.4*row[3]
        graph.remove_edge(*min(pairs,key=strength))
    # Preserve connectors. A spur must be long, supported on both sides,
    # and sufficiently straight. Discard little stubs and isolated branches.
    while True:
        remove=[]
        for p,deg in graph.degree:
            if deg!=1 or p in anchors:continue
            cur=p;prev=None;path=[p];length=0
            while True:
                nxt=next(x for x in graph[cur] if x!=prev)
                length+=graph[cur][nxt]['length']
                prev,cur=cur,nxt
                path.append(nxt)
                if graph.degree(cur)!=2 or cur in anchors:break
            terminal=graph[p][path[1]]['row']
            cat,_,_,_,paired,_,seen,score,_,_=terminal
            minimum=(34,42,24)[cat]
            if seen>.18:minimum*=.74
            if length<minimum or math.dist(cur,p)<length*.91 or (paired<2 and seen<.1) or score<.68:
                remove.append(p)
        if not remove:break
        graph.remove_nodes_from(remove)
    kept=[g['row'] for u,v,g in graph.edges(data=True)]
    kept.sort(key=lambda r:(r[0],r[2][1],r[2][0]))
    # Two branches can have the same last few metres after snapping.
    # Store each shared approach only once, at its greater width.
    used=set()
    for row in sorted(kept,key=lambda r:-r[1]):
        pts=list(map(tuple,xy(row[2])))
        def key(a,b):return tuple(sorted((a,b)))
        while len(pts)>1 and key(*pts[:2]) in used:pts.pop(0)
        while len(pts)>1 and key(*pts[-2:]) in used:pts.pop()
        used.update(key(a,b) for a,b in zip(pts,pts[1:]))
        row[2]=np.array(pts).ravel().tolist()
    kept=[row for row in kept if len(row[2])>=4]
    data={'lines':[row[:3] for row in kept], 'stops':[], 'samples':[r[5:8] for r in kept]}
    for k in range(3):
        group=[s.LineString(xy(p)) for cat,w,p in data['lines'] if cat==k]
        pts=[g.interpolate(.5,normalized=True) for g in group]
        if not pts:print('empty!',k);continue
        index=s.STRtree(group)
        def density(p):
            return sum(group[i].intersection(p.buffer(100)).length for i in index.query(p,predicate='dwithin',distance=100))
        best=max(pts,key=density)
        data['stops'].append([round(best.x),round(best.y)])
        print(k,len(group),round(sum(g.length for g in group),2),data['stops'][-1],
              Counter(r[3] for r in kept if r[0]==k),flush=True)
    print('Features with TR hit',sum(r[6]>0 for r in kept),len(kept))
    data['fit']=read(ROOT/'surface.json')
    with open('data/lanes.json','w') as f:json.dump(data,f,separators=(',',':'))
    # In GIS, keep inferred features separate from surveyed alignments.
    features=[]
    for i,((k,w,p),(built,tr,score)) in enumerate(zip(data['lines'],data['samples'])):
        g=s.LineString(xy(p))
        ll=np.round(xy(p)/[102800,-110750]+[113.185,22.62],7)
        features.append({'type':'Feature','id':i,'properties':{
            'kind':['alley','industrial','estate'][k],'width_est_m':w,'length_m':round(g.length,2),
            'status':'estimated','navigation':False,'built_fraction':built,
            'near_traffic_fraction':tr,'surface_score':score},
            'geometry':{'type':'LineString','coordinates':ll.tolist()}})
    collection={'type':'FeatureCollection','name':'Guzhen 2026 inferred lanes, display only',
        'attribution':'© OpenStreetMap contributors and Overture Maps Foundation (ODbL 1.0). Modified SinoLC-1, Li et al. (2023), doi:10.5281/zenodo.7709281; CMAB Zhang et al. and East Asian Buildings (CC BY 4.0). Contains modified Copernicus Sentinel data (2026). See SOURCES.md.',
        'features':features}
    with open('data/支路估绘.geojson','w',encoding='utf-8') as f:
        json.dump(collection,f,ensure_ascii=False,separators=(',',':'))

if __name__=='__main__':
    import sys
    if '--select' not in sys.argv:
        if '--reuse' not in sys.argv:trace()
        package()
    select()
