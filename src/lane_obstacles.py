"""Project the 2026 web scene's ground obstructions into X/Z metre polygons.

Requirements: Node 22+, npm ci, Python 3.10+, Shapely 2.1+.
Run at repository root: python3 src/lane_obstacles.py [output.geojson].
These are *model* obstacles, not parcel boundaries or evidence of roads.
Building identifiers are indices of the original data/model.json.build list.
"""
import collections
import json
from pathlib import Path
import subprocess
import sys
import shapely as s
# Capture actual shell polygons crossing street level. Do not write or patch
# project sources. Clipping to the source model reproduces building replacement,
# year masks, custom homes, landmark podiums and bridges, retaining interior rings.
capture=r"""
import {readFileSync} from 'node:fs'
import {makeModel,Mesh} from './src/model.js'
import {townAt} from './src/history.js'
import {homeYears} from './src/homes.js'
import {residences} from './src/estates.js'
import {shops} from './src/retail.js'
import {workshops} from './src/districts.js'
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const raw=read('data/model.json')
raw.timeline=read('data/history/timeline.json')
raw.plans=read('data/dwellings.json')
raw.blocks=read('data/blocks.json')
const d=townAt(raw,2026), output=[]
d.lanes=[]
const custom=new Set([...Object.keys(homeYears),...Object.keys(residences),'利和幸福华庭'])
const landmarks=new Set([...Object.keys(d.landmarks),...Object.keys(shops)])
const halls=new Set(workshops.map(s=>s.name))
const ids=new WeakMap(d.build.map(([h,k,p],id)=>[p,id]))
const out=(type,name,p,id=null)=>output.push([type,name,p,id])
for(const p of d.pitches)out('pitch','运动场',p)
Mesh.prototype.cap=function(p,y) {
  if(this.kind==='water')out('water',this.name,p)
}
Mesh.prototype.shell=function(p,lo,hi) {
  const name=this.name
  if(custom.has(name)&&lo<=.3&&hi>=.65&&hi<=1.0)out('lot',name,p)
  const scaffold=custom.has(name)&&lo===.9&&hi===1.2
  if(!(lo<=2.0&&hi>=2.33 || scaffold))return
  if(name.startsWith('建筑 ')&&ids.has(p))return out('building',name,p,ids.get(p))
  if(name.startsWith('影像补充')||halls.has(name))return out('building',name,p)
  if(name.startsWith('广珠城际'))return out('rail',name,p)
  if(['solid','wall','glass','backdrop','shopGlass','village'].includes(this.kind)) {
    if(custom.has(name))out('custom',name,p)
    if(landmarks.has(name))out('landmark',name,p)
  }
}
for(const method of ['v','strip','tree','grove'])Mesh.prototype[method]=function(){}
Mesh.prototype.finish=function(){}
makeModel(d,true)
process.stdout.write(JSON.stringify(output))
"""

def parts(g):
    if g.is_empty:
        return
    if g.geom_type=='Polygon':
        yield g
    elif hasattr(g,'geoms'):
        for p in g.geoms:
            yield from parts(p)

def unflat(a):
    return list(zip(a[::2],a[1::2]))

def polygon(p):
    g=s.Polygon(unflat(p[0]),[unflat(a) for a in p[1:]])
    if not g.is_valid:
        g=g.buffer(0)
    return g

def obstacles():
    out = subprocess.run(['node','--input-type=module'], input=capture, text=True, stdout=subprocess.PIPE,check=True)
    groups=collections.defaultdict(list)
    for t,n,p,i in json.loads(out.stdout):
        g=polygon(p)
        if t in ['building','rail','pitch']:
            yield t,n,i,g
        else:
            groups[t,n].append(g)
    # Drape estates' man-made water over the regional water. The latter is
    # lower than estate gardens and should not block hidden channels.
    lots=s.union_all([g for (t,n),shapes in groups.items() if t=='lot' for g in shapes])
    for (t,n),shapes in groups.items():
        union=s.union_all(shapes)
        if t=='water' and n=='西江与河涌':
            union=union.difference(lots)
        yield t,n,None,union

def main(destination):
    fs=[]
    count=collections.Counter()
    area=collections.Counter()
    for t,n,i,geom in obstacles():
        g=s.set_precision(geom,.001)
        for p in parts(g):
            if p.area<.045: continue
            if not p.is_valid: raise ValueError(f'Invalid {t}, {n}, {i}')
            count[t]+=1
            area[t]+=p.area
            props={'name':n,'type':t}
            if i is not None: props['id']=i
            fs.append({'type':'Feature','properties':props,'geometry':json.loads(s.to_geojson(p))})
    collection={'type':'FeatureCollection','name':'Guzhen 2026 model axes X east, Z south, metres at E113.185 N22.620','features':fs}
    Path(destination).parent.mkdir(parents=True,exist_ok=True)
    Path(destination).write_text(json.dumps(collection,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print('count',count,'area m²',{t:round(a) for t,a in area.items()})
    print('Building IDs',len({f['properties']['id'] for f in fs if 'id' in f['properties']}))
    print('Named models',sorted({f['properties']['name'] for f in fs if f['properties']['type'] in ('custom','landmark')}))
if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv)>1 else 'work/roads/obstacles.geojson')
