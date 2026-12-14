import {detailsGrid,fittings} from './dwellings.js'

// Group houses by the location of their facade. Build each neighbourhood
// only on entry. A wider eviction margin avoids rebuilding at grid boundaries.
export function nearby(d,mobile,add){
  const live=new Map(),size=112,grid=detailsGrid(d,size)
  const radius=mobile?1:2
  let last=''
  return (focus,distance)=>{
    const x=Math.floor(focus.x/size),z=Math.floor(focus.z/size)
    const close=distance<(mobile?610:760)
    const key=close?x+','+z:''
    if(key===last)return false
    last=key
    for(const [cell,{u,v,objects}] of live){
      if(close&&Math.max(Math.abs(u-x),Math.abs(v-z))<=radius+1)continue
      for(const ob of objects){ob.removeFromParent();ob.geometry.dispose()}
      live.delete(cell)
    }
    if(close){
      for(let u=x-radius;u<=x+radius;u++)for(let v=z-radius;v<=z+radius;v++){
        const cell=u+','+v
        if(live.has(cell)||!grid.has(cell))continue
        const objects=fittings(d,grid.get(cell)).map(add)
        live.set(cell,{u,v,objects})
      }
    }
    return true
  }
}

// Return the original footprint for both the walls and the roof. The ranges
// come from merged geometry, so picking needs no scan over 17,000 polygons.
export function pickedHouse(hit){
  const ranges=hit.object.userData.hits
  if(!ranges)return
  let start=0,end=ranges.length/2
  while(start+1<end){
    const mid=(start+end)>>1
    if(ranges[mid*2]<=hit.faceIndex)start=mid
    else end=mid
  }
  return ranges[start*2+1]
}

// Select a clear line of sight for a picked facade. Nearby roof heights
// progressively tilt the view upward in the narrowest lanes.
export function inspectionPose(d,id,b,mobile){
  const {x,z,a,h,w}=b,ty=h*(mobile?.29:.46)
  const dist=Math.max(mobile?32:25,h*(mobile?3.02:2.42),Math.min(50,w)*(mobile?4.05:1.85))
  const nearby=[]
  for(let i=0;i<d.build.length;i++){
    if(i===id||!(d.timeline.build[i]&d.bit))continue
    const [height,,[p]]=d.build[i]
    if(height+4<ty||Math.abs(p[0]-x)>dist+120||Math.abs(p[1]-z)>dist+120)continue
    nearby.push([height+3,p])
  }
  for(const [,,h,[p]] of Object.values(d.landmarks))nearby.push([h+2,p])
  let best
  for(const step of [-.27,.27,0,-.58,.58]){
    const yaw=-a+step,dx=Math.sin(yaw),dz=Math.cos(yaw)
    let tilt=.34
    for(const [top,p] of nearby){
      if(top<=ty)continue
      for(let j=p.length-2,k=0;k<p.length;j=k,k+=2){
        const u=p[k]-p[j],v=p[k+1]-p[j+1],det=dx*v-dz*u
        if(Math.abs(det)<.0001)continue
        const q=p[j]-x,r=p[j+1]-z,L=(q*v-r*u)/det,l=(q*dz-r*dx)/det
        if(l<0||l>1||L<=.03||L>dist)continue
        tilt=Math.max(tilt,Math.atan2(top-ty+1.2,L))
      }
    }
    const score=tilt+Math.abs(Math.abs(step)-.27)*.21
    if(!best||score<best.score)best={x,z,yaw,ty,dist,elev:Math.min(1.22,tilt),score}
  }
  const {score,...result}=best
  return result
}
