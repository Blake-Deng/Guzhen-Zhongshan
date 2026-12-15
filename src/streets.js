// Road classes and widths come from prepare.py. Lane counts, the placement
// of crossings near landmarks and the lights are illustrative, not surveyed.
import {lanterns} from './neighbourhood.js'
import {rect} from './model.js'
import {avenue,avenueLamp} from './avenue-detail.js'

// Both directions use the same three lanes in the markings and traffic.
const avenueStarts=new Set(['21.9,-1159.8','-99.7,510.6','-175.8,1365.3','-85.1,524.4',
  '-160.2,1388.5','-165,1435.6','-90.9,600','-101.5,737.3'])
export function isAvenue(k,w,a){
  if(k!==2||w!==12)return false
  for(let i=0;i<a.length-2;i+=2)
    if(abs(a[i+3]-a[i+1])>abs(a[i+2]-a[i])&&avenueStarts.has(a[i]+','+a[i+1]))return true
  return false
}
// Replacement planting is deliberately kept clear of the central sightline.
export function avenueTree(x,z){
  return z>-265&&z<1355&&abs(x+47+.086*z)<21
}
const {hypot,abs,sqrt,min,max,floor}=Math
const core={west:-750,east:320,north:-350,south:1790}
const white=0xf0eee3,yellow=0xefbd54,metal=0x4b5d66
// Clear paint across the junctions nearest Times, Huafeng and the central
// stretch of Zhongxing Avenue. Each pair of parallel ways shares one gap.
const junctions=[[-516,356,22],[-172,1432,35],[-91,518,25],[-41,-62,24],
  [-121,844,18],[15,-757,19],[-548,811,15],[1564,78,21]]

function split(x,z,dx,dz,len){
  const gaps=[]
  for(const [u,v,r] of junctions){
    const side=(u-x)*dz-(v-z)*dx
    if(abs(side)>=r)continue
    const t=(u-x)*dx+(v-z)*dz,span=sqrt(r*r-side*side)
    if(t+span>0&&t-span<len)gaps.push([t-span,t+span])
  }
  const parts=[]
  let start=0
  for(const [lo,hi] of gaps.sort((a,b)=>a[0]-b[0])){
    if(lo>start)parts.push([start,lo])
    start=max(start,hi)
  }
  if(start<len)parts.push([start,len])
  return parts
}

// A side street may cut through the kerb even outside the major junctions.
function carriageways(roads){
  const segments=[]
  for(const [k,w,a] of roads){
    if(!k)continue
    const r=w/2+.2
    for(let i=2;i<a.length;i+=2){
      const u=a[i-2],v=a[i-1]
      const left=min(u,a[i])-r,right=max(u,a[i])+r,top=min(v,a[i+1])-r,bottom=max(v,a[i+1])+r
      if(right<core.west-12||left>core.east+12||bottom<core.north-12||top>core.south+12)continue
      segments.push({left,right,top,bottom,u,v,dx:a[i]-u,dz:a[i+1]-v,r})
    }
  }
  return (x,z)=>segments.some(({left,right,top,bottom,u,v,dx,dz,r})=>{
    if(x<left||x>right||z<top||z>bottom)return false
    const t=max(0,min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)))
    return (x-u-dx*t)**2+(z-v-dz*t)**2<r*r
  })
}

// Keep lamp positions identical in the web viewer and exported geometry.
function lamps(d,place){
  const inRoad=carriageways(d.roads)
  for(const [k,w,a] of d.roads){
    if(k<2)continue
    const avenueWay=d.year>=2025&&isAvenue(k,w,a)
    let next=14
    for(let i=2;i<a.length;i+=2){
      const x=a[i-2],z=a[i-1],u=a[i]-x,v=a[i+1]-z,len=hypot(u,v)
      if(!len)continue
      const dx=u/len,dz=v/len
      for(;next<len;next+=k===3?42:31){
        const cx=x+dx*next,cz=z+dz*next
        const detail=k===2&&cx>core.west&&cx<core.east&&cz>core.north&&cz<core.south
        if(detail&&junctions.some(([p,q,r])=>hypot(cx-p,cz-q)<r+5))continue
        if(detail&&inRoad(cx-dz*(w/2+.65),cz+dx*(w/2+.65)))continue
        const offset=detail?w/2-1.45:w*.39
        place(cx-dz*offset,detail?8.6:4.6,cz+dx*offset,dx,dz,detail,avenueWay&&cz>-260&&cz<1355)
      }
      next-=len
    }
  }
}

export function streetLights(d){
  const lights=[]
  const modern=d.year>=2025&&d.blocks
  lamps(d,(x,y,z,dx,dz,detail)=>{if(detail||!modern)lights.push(x,y,z)})
  if(modern)for(const [x,y,z] of lanterns(d))lights.push(x,y,z)
  return lights
}

export function streets(d,batch,web){
  const pilot=[],bases=[]
  const kerb=batch('路缘','ground'),road=batch('道路','road'),paint=batch('车道线','line')
  for(const [k,w,a] of d.roads){
    const three=d.year>=2025&&isAvenue(k,w,a)
    if(three)pilot.push([k,w,a])
    kerb.strip(a,.55,w+(k?4.3:1),k?0xb9b4a9:0xeee6d3)
    road.strip(a,.61+k*.042,w,[0xdcd5c7,0x8b8c88,0x676e76,0x666d76][k])
    if(w<8)continue
    // Match the width-based one-way and lane rules of traffic.js.
    const twoWay=w>=12.4,four=w>=15.5,y=.67+k*.042
    const period=k===3?15:10
    let distance=0
    for(let i=2;i<a.length;i+=2){
      const x=a[i-2],z=a[i-1],u=a[i]-x,v=a[i+1]-z,len=hypot(u,v)
      if(!len)continue
      const dx=u/len,dz=v/len
      const mark=(s,t,width,offset=0,color=white)=>
        paint.strip([x+s*dx,z+s*dz,x+t*dx,z+t*dz],y,width,color,offset)
      function zebra(s,dir){
        // Bars run with the traffic, the stop line belongs to the approaching side.
        const count=floor(w-1)
        for(let j=0;j<count;j++)mark(s,s+dir*3.6,.50,j-(count-1)/2)
        if(dir<0||twoWay){
          const side=twoWay?-dir*w/4:0
          mark(s+dir*5,s+dir*5.36,(twoWay?w/2:w)-1,side)
        }
      }
      const parts=k===2?split(x,z,dx,dz,len):[[0,len]]
      for(const [start,end] of parts){
        let lo=start,hi=end
        if(lo>0&&hi-lo>11){zebra(lo,1);lo+=5.9}
        if(hi<len&&hi-lo>11){zebra(hi,-1);hi-=5.9}
        if(hi-lo<.3)continue
        if(k>=2)for(const side of [-1,1])mark(lo,hi,.19,side*(w/2-.43))
        if(twoWay)for(const side of [-1,1])mark(lo,hi,.16,side*.18,yellow)
        if(four||!twoWay){
          // Keep a continuous dash phase across polyline vertices.
          for(let s=floor((distance+lo)/period)*period-distance;s<hi;s+=period){
            const first=max(lo,s),last=min(hi,s+period*.40)
            if(last-first<.1)continue
            if(three){mark(first,last,.16,-1.875);mark(first,last,.16,1.875)}
            else if(four){mark(first,last,.20,-w/4);mark(first,last,.20,w/4)}
            else mark(first,last,.20)
          }
        }
      }
      distance+=len
    }
  }
  const poles=batch('中兴大道周边路灯'),glass=batch('中兴大道周边路灯','light')
  lamps(d,(x,y,z,dx,dz,detail,enhanced)=>{
    if(!detail)return
    if(enhanced){
      bases.push([x-dz*2.1,z+dx*2.1]);avenueLamp(poles,glass,x,y,z,dx,dz);return
    }
    const angle=Math.atan2(dz,dx)
    const part=(s,w,l)=>rect(x-s*dz,z+s*dx,w,l,angle)
    poles.block(part(2.1,.39,.39),.52,1.65,metal)
    poles.shell(part(2.1,.18,.18),1.65,y+.26,0x84939a)
    poles.block(part(1.06,.16,2.31),y+.11,y+.28,metal)
    poles.block(part(0,.49,1.13),y+.02,y+.22,metal,0x96a7ae)
    glass.block(part(0,.41,1.02),y-.14,y+.02,0xffe9b3,0xffe9b3,true)
  })
  if(pilot.length)avenue(batch,pilot,bases,carriageways(d.roads),web)
}
