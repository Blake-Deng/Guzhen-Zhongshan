// Local building axes: u along the facade, v out towards the road.
// Siting comes from blocks.py. Every random choice depends on the original
// footprint index, so year changes and revisiting a street give the same result.
import {rect,ellipse,shade,tile} from './model.js'
import edits from '../data/road-updates.json' with {type:'json'}
const {cos,sin,hypot,min,max,round,ceil,PI}=Math
const coal=0x344650,steel=0x81929d,cream=0xe1d9c4,amber=0xffe1a3
const tileColours=[0x905c4e,0xab6852,0x875b4c,0x9f5740,0x63686b,0x747c7b,0x627582,0xa27356]
const zinc=[0x66889a,0x5385a8,0x9eb7be,0x4c88ac,0xb0b9b6,0x81969e,0xb6c2c0,0x608299]
const palette=[0x44505b,0x985044,0xd5c6aa,0x205560,0x85483b,0x754c33]
const choose=(a,i)=>a[(Math.imul(i+151,16048113)>>>12)%a.length]
function axes([x,z,a]){
  const c=cos(a),s=sin(a)
  const pt=(u,v)=>[x+u*c-v*s,z+u*s+v*c]
  const box=(u,v,w,d)=>rect(...pt(u,v),w,d,a)
  box.pt=pt
  return box
}
export const aligns=(d,i)=>!d.timeline||Boolean(d.timeline.build[i]&d.bit)
export const roadName=j=>edits.tags[j]?.replace('環','环')||''

function pitched(surface,base,frame,h,factory,c){
  const [x,z,a,w,d]=frame,forward=axes(frame),rise=min(factory?3.8:2.85,d*(factory?.081:.205))
  const l=w*.5+.16,r=d*.5+.13,normal=hypot(r,rise)
  // The hip of a tiled roof is inset from the ends. Sheeting runs from
  // eaves to ridge, with a pair of skylight strips on wide industrial bays.
  const inset=factory?0:min(r*.73,l*.46)
  for(const sign of [-1,1]){
    const i=surface.pos.length/3
    const at=(u,v,y)=>{
      const [X,Z]=forward.pt(u,v)
      surface.v(X,y,Z,-sin(a)*sign*rise/normal,r/normal,cos(a)*sign*rise/normal,c,
        (u+l)/(factory?10:3.5),v===0?0:(factory?1:r/3.5))
    }
    at(-l,sign*r,h);at(l,sign*r,h);at(l-inset,0,h+rise);at(-l+inset,0,h+rise)
    if(sign>0)surface.ind.push(i,i+1,i+2,i,i+2,i+3)
    else surface.ind.push(i,i+2,i+1,i,i+3,i+2)
    const end=base.pos.length/3,n=hypot(inset,rise)
    for(const [u,v,y] of [[l,r,h],[l,-r,h],[l-inset,0,h+rise]]){
      const [X,Z]=forward.pt(sign*u,v)
      base.v(X,y,Z,cos(a)*sign*rise/n,inset/n,sin(a)*sign*rise/n,factory?0xadb7b6:shade(c,.82))
    }
    if(sign>0)base.ind.push(end,end+1,end+2)
    else base.ind.push(end,end+2,end+1)
  }
}

export function roofDetails(batch,d,i,h,base,sector){
  const style=+d.blocks.styles[i],frame=d.blocks.roofs[i]
  if(!frame)return
  const [x,z,a,w,v,inset]=frame,box=axes(frame),factory=style===1
  if(!inset&&(style===2||factory&&i%4!==0)){
    const m=batch('屋面 '+sector,factory?'sheet':'clay')
    if(base.hits){
      m.hits??=[]
      m.hits.push(m.ind.length/3,i)
    }
    pitched(m,base,frame,h,factory,choose(factory?zinc:tileColours,i))
    if(factory&&w>18){
      const level=h+min(3.8,v*.081)
      base.block(box(0,0,w,.57),level-.03,level+.16,0xc1c6c8)
    }
    return
  }
  const w0=min(w*.3,7.3),d0=min(v*.48,5.8)
  const y=h+min(h*.185,2.7)
  base.block(box(-w*.22,0,w0,d0),h,y,0x9a9c99,0xe9e6db)
  if((factory||w>18)&&v>7&&i%3!==2){
    // Roof plant and rows of PV panels on a small proportion of flat decks.
    const g=batch('屋面 '+sector,'solar')
    if(base.hits){
      g.hits??=[]
      g.hits.push(g.ind.length/3,i)
    }
    const p=box(w*.17,.03*v,w*.43,v*.69)
    const o=g.pos.length/3
    for(const [u,t] of [[1,1],[0,1],[0,0],[1,0]]){
      const [X,Z]=box.pt(w*(.17+(u-.5)*.43),v*(.03+(t-.5)*.69))
      g.v(X,h+.28+(1-t)*.52,Z,0,1,0,0xffffff,u*max(1,round(w*.43/5)),t*max(1,round(v*.69/3)))
    }
    g.ind.push(o,o+1,o+2,o,o+2,o+3)
    base.shell(p,h,h+.27,0x737e81)
  }else if(w>9&&i%4===1){
    const [X,Z]=box.pt(.21*w,0)
    base.block(ellipse(X,Z,1.42,1.42,0,8),h,h+1.7,0x8298a1,0xb6c2c3)
  }
}

// Additional modules along mapped frontages. Category labels are drawn
// separately in the viewer, without implying that a named tenant is present.
export function* shopRows(d){
  for(const [id,pose] of Object.entries(d.blocks.fronts)){
    const i=+id
    if(!aligns(d,i))continue
    const [x,z,a,w]=pose,box=axes(pose),kind=+d.blocks.styles[i]
    const factory=kind===1,n=max(1,round(w/(factory?19:11))),span=w/n
    for(let j=0;j<n;j++){
      const u=(j+.5)*span-w*.5
      const k=i*13+j*5
      const category=factory?16+(k%6):[0,1,3,5,6,7,8,9,14,15,22,23,24,25,26,27,28,29][k%18]
      const pos=(v)=>box.pt(u,v)
      yield {span,a,x,z,u,box,pos,category,factory,i,k,j,n}
    }
  }
}
function shopfronts(batch,d){
  for(const {span:w,a,x,z,u,box,category,factory,i,k,j,n} of shopRows(d)){
    const t=tile(x,z),m=batch('沿街门面 '+t),led=batch('沿街门面 '+t,'display')
    const glass=batch('沿街门面 '+t,'glass')
    const edge=choose(palette,k),post=k%2?cream:steel
    const B=(v,width,depth,lo,hi,col,mesh=m,offset=0)=>mesh.block(box(u+offset,v,width,depth),lo,hi,col,col,true)
    B(.21,w-.04,.45,3.78,5.04,edge)
    B(.48,w,.96,3.58,3.78,coal)
    B(.91,w-.25,.05,3.59,3.66,k%4?amber:0xb3ddff,led)
    B(.24,.28,.5,.21,3.6,post,m,-w*.5+.14)
    if(j===n-1)B(.24,.28,.5,.21,3.6,post,m,w*.5-.14)
    B(.35,w-.05,.81,.1,.53,0xb4b3ad)
    if(factory){
      const shutter=batch('沿街门面 '+t,'shutter')
      shutter.shell(box(u,.14,w-.68,.17),.49,3.59,k%3?0xacbec3:0x78939e)
      B(.21,1.68,.13,.5,3.53,coal,m,-w*.33)
      B(.31,1.53,.11,1.25,3.3,0x7293a0,glass,-w*.33)
      for(const s of [-1,1])B(.33,.28,.19,.48,3.5,steel,m,s*w*.23)
    }else{
      glass.shell(box(u,.13,w-.46,.16),.53,3.57,k%3?0x69969c:0xa3b4bc)
      for(const s of [-1,1])B(.27,.1,.13,.55,3.58,coal,m,s*1.15)
      B(.26,w-.6,.1,3.02,3.12,coal)
      if(k%3===0)B(.56,w-.18,.86,5,5.22,post)
      if(j===0&&d.build[i][0]>9){
        const count=min(5,Math.floor((d.build[i][0]-5.2)/3.45))
        for(let l=0;l<count;l++){
          const y=5.34+l*3.45
          B(.45,w*.76,.94,y,y+.21,post)
          m.shell(box(u,.87,w*.75,.09),y+.2,y+1,0x748d94)
          m.cap(box(u,.87,w*.75,.12),y+1,coal)
        }
      }
    }
  }
}
export function signPose([j,x,z,a,side]){
  // Face approaching vehicles. The panel runs across the footway.
  const angle=a+(side>0?-PI/2:PI/2)
  return {x,z,angle,name:roadName(j)}
}
export function* lanterns(d){
  for(const [j,x,z,a,side] of d.blocks.lamps){
    const h=d.roads[j]?.[0]===3?10.8:8.45
    yield [x+sin(a)*1.84*side,h,z-cos(a)*1.84*side,x,z,a,side]
  }
}
function streetKit(d,batch){
  for(const [X,h,Z,x,z,a,side] of lanterns(d)){
    const t=tile(x,z),m=batch('街灯 '+t),led=batch('街灯 '+t,'display')
    m.shell(rect(x,z,.18,.18,a),.25,h+.31,0x475764)
    m.shell(rect((X+x)*.5,(Z+z)*.5,.17,1.94,a),h+.1,h+.28,steel)
    led.cap(rect(X,Z,.52,1.14,a),h,0xffebb8,true)
    m.cap(rect(X,Z,.54,1.19,a),h+.11,0x405665)
  }
  const sign=batch('街巷 · 路名牌')
  for(const row of d.blocks.signs){
    const {x,z,angle}=signPose(row)
    sign.block(rect(x,z,.16,.16,angle),.28,3.4,steel)
    sign.block(rect(x,z,3.65,.11,angle),3.12,4.13,0x245673)
  }
  // Edge rails only on the clipped portion of the actual road over water.
  const rail=batch('河涌 · 桥栏'),light=batch('河涌 · 桥栏','light')
  for(const [j,path] of d.blocks.bridges){
    const [k,w]=d.roads[j]
    for(const side of [-1,1]){
      const off=(w/2+.17)*side
      rail.strip(path,.86,.56,0xc0c4bb,off)
      rail.strip(path,1.82,.28,0x727f80,off)
      if(k>=2)light.strip(path,1.835,.085,0xffda8b,off)
      for(let i=2;i<path.length;i+=2){
        const x=path[i-2],z=path[i-1],dx=path[i]-x,dz=path[i+1]-z,L=hypot(dx,dz)
        if(!L)continue
        const n=ceil(L/(k>=2?4:3))
        const a=Math.atan2(dz,dx)
        for(let q=0;q<n;q++){
          const f=(q+.5)/n
          rail.shell(rect(x+dx*f-dz*off/L,z+dz*f+dx*off/L,.21,.3,a),.64,1.82,0xa8b0ac)
        }
      }
    }
  }
}
function courts(d,batch){
  const court=batch('运动场 · 场地'),mark=batch('运动场 · 标线','line')
  for(const [i,frame] of Object.entries(d.blocks.fields)){
    const [x,z,a,w,h]=frame,box=axes(frame),big=w>55
    const l=w*.454,r=h*.436,white=0xedeee8
    const line=(u,v,p,q)=>mark.cap(box(u,v,p,q),.411,white)
    court.cap(box(0,0,w*.973,h*.973),.36,big?0x648952:0xb76950)
    court.cap(box(0,0,2*l,2*r),.372,big?0x649457:i%3?0x4a8888:0x54859c)
    for(const s of [-1,1]){
      line(0,r*s,l*2,.14);line(s*l,0,.14,2*r)
      const depth=big?l*.29:l*.36
      const width=big?r*.93:r*.68
      line((l-depth)*s,0,.14,width)
      for(const side of [-1,1])line((l-depth*.5)*s,width*.5*side,depth,.14)
      if(!big)court.cap(box(s*(l-depth*.5),0,depth-.24,width-.28),.394,0xb96856)
    }
    line(0,0,.14,r*2)
    const dia=h*.23
    mark.cap([...ellipse(x,z,dia,dia,0,22),...ellipse(x,z,dia-.29,dia-.29,0,22)],.417,white)
  }
}
export function neighbourhood(d,batch){
  shopfronts(batch,d)
  streetKit(d,batch)
  courts(d,batch)
}
