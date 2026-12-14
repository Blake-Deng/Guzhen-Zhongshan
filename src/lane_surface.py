"""Learn a 10 m context filter, then skeletonize 1 m candidate corridors.

Inputs: work/guzhen.tif (sinolc.py), work/history/2026*.tif (SOURCES.md),
work/roads/obstacles.geojson (lane_obstacles.py). Run from the project root.
The fitted score describes resemblance to mapped streets versus background.
It is NOT a probability of a road, an entrance, or a right of way.
"""
import json
from pathlib import Path
import numpy as np
import shapely as s
from shapely.geometry import shape
from affine import Affine
import rasterio
from rasterio.features import rasterize
from rasterio.warp import reproject, Resampling
from scipy import ndimage as nd
from skimage.morphology import skeletonize
from sklearn.ensemble import ExtraTreesClassifier
from sklearn.metrics import roc_auc_score

ROOT=Path('work/roads')
X,Z=-3500,-7300
DIMS=(13400,7100)
GRID=Affine.translation(X,Z)
GEO=Affine(1/102800,0,113.185+X/102800,0,-1/110750,22.62-Z/110750)

def read(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))

def xy(points):
    return np.array(points).reshape(-1,2)

def poly(p):
    return s.Polygon(xy(p[0]),[xy(r) for r in p[1:]]).buffer(0)

def layers():
    raw=read('data/model.json')
    patch=read('data/road-updates.json')
    roads=raw['roads'].copy()
    for i,r in zip(patch['remove'],patch['add']):
        roads[i]=r
    roads.extend(patch['add'][len(patch['remove']):])
    obstacles=[(shape(f['geometry']),f['properties']['type'],f['properties']['name'])
               for f in read(ROOT/'obstacles.geojson')['features']]
    return raw,[(s.LineString(xy(a)),w,k) for k,w,a in roads],obstacles

def raster(pairs):
    return rasterize(pairs,out_shape=DIMS,transform=GRID,dtype='uint8')

def band(path,step=10):
    with rasterio.open(path) as src:
        a=np.zeros((DIMS[0]//step,DIMS[1]//step),'float32' if step>1 else 'uint8')
        reproject(rasterio.band(src,1),a,dst_crs='EPSG:4326',dst_transform=GEO*Affine.scale(step),
                  resampling=Resampling.bilinear if step>1 else Resampling.nearest,num_threads=3)
    return a

def fraction(a):
    return a.reshape(DIMS[0]//10,10,DIMS[1]//10,10).mean(axis=(1,3),dtype=np.float32)

def fit(land,roads,hard):
    # No coordinates, street distances, or mapped widths enter the fitted features.
    # Spatially held-out blocks measure only separation of the two proxy classes.
    built=fraction((land==1)|(land==6))
    vegetation=fraction((land>=2)&(land<=5))
    stack=[built,vegetation,fraction(land==1),fraction(land==9)]
    wet=[]; green=[]
    for date in ['20261007','20261129']:
        r,g,n,b=[band(f'work/history/{date}-{name}.tif')/10000 for name in ('red','green','nir','swir16')]
        ndvi=(n-r)/np.maximum(n+r,.02)
        ndwi=(g-b)/np.maximum(g+b,.02)
        wet.append((ndwi>.11)&(ndvi<.25)&(b<.113))
        green.append(ndvi>.43)
        for m in (r,g,n,b,ndvi,ndwi):
            stack.extend([m,nd.uniform_filter(m,3),nd.maximum_filter(m,3)-nd.minimum_filter(m,3)])
    features=np.stack(stack,axis=-1)
    ok=fraction(land!=0)>.9
    # Mapped minor roads supply positives. Known obstacles, roofs, water and
    # vegetation away from roads supply weak negatives, never all unmapped land.
    near=fraction(raster([g.buffer(w/2+6) for g,w,k in roads]))
    mapped=fraction(raster([g for g,w,k in roads if w<=8 and k<2]))
    cover=fraction(hard>0)
    pos=ok&(mapped>=.06)&(cover<.23)
    neg=ok&(near==0)&((cover>.75)|(vegetation>.85))
    i,j=np.indices(ok.shape)
    split=(i//50+3*(j//50))%5==0
    model=ExtraTreesClassifier(n_estimators=80,min_samples_leaf=14,class_weight='balanced',
                               random_state=2601,n_jobs=3)
    train=(pos|neg)&~split
    test=(pos|neg)&split
    model.fit(features[train],pos[train])
    auc=roc_auc_score(pos[test],model.predict_proba(features[test])[:,1])
    report={'positive':int(pos.sum()),'negative':int(neg.sum()),'holdout':int(test.sum()),
            'proxy_auc':round(float(auc),4)}
    print('Surface filter on weak labels',report,flush=True)
    model.fit(features[pos|neg],pos[pos|neg])
    score=np.zeros(ok.shape,dtype=np.float32)
    score[ok]=model.predict_proba(features[ok])[:,1]
    score[wet[0]&wet[1]]=0
    score[green[0]&green[1]]*=.15
    return score,(wet[0]&wet[1])|(green[0]&green[1]),report

def main():
    raw,roads,obs=layers()
    land=band('work/guzhen.tif',1)
    hard=raster([p for p,t,_ in obs if t!='lot'])
    score,reject,report=fit(land,roads,hard)
    # Traffic and built cover are both *candidate* surfaces. The built class
    # includes roofs and open yards, so use explicit obstacles and network tests.
    support=(land==1)|(land==6)
    good=nd.minimum_filter(nd.maximum_filter(support,7),7)
    good=nd.maximum_filter(nd.minimum_filter(good,3),3)
    good&=~np.repeat(np.repeat(reject,10,axis=0),10,axis=1)
    good&=raster([poly(raw['town'])])>0
    good&=~nd.maximum_filter(hard,3).astype(bool)
    # Use an open-space skeleton even for unlabelled alleys. No direct
    # raster-to-road conversion. Connectivity and coverage are checked later.
    skeleton=skeletonize(good)
    indices=np.flatnonzero(skeleton).astype('i')
    print('Skeleton metres (pixels before filtering)',len(indices),flush=True)
    np.savez(ROOT/'surface.npz',score=score,reject=reject,indices=indices)
    (ROOT/'surface.json').write_text(json.dumps(report,indent=2))
if __name__=='__main__':
    main()
