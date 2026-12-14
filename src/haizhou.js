// Approximate village houses for the three blocks in data/haizhou-homes.json.
// The long axis runs into the lot. Matching the eaves to the narrow front
// keeps a visible alley even where the roofs nearly touch in plan.
function tiledRoof(tiles,solid,at,box,angle,w,d,h,type,paint,frameColour){
  const half=w/2+.19,end=d/2+.23,rise=Math.min(1.81,w*.245)
  const length=Math.hypot(half,rise),c=Math.cos(angle),s=Math.sin(angle)
  const colour=type===2?0xb66852:0x6c777c
  solid.block(box(0,0,.18,d+.52),h+rise-.13,h+rise+.08,frameColour)
  for(const sign of [-1,1]){
    const start=tiles.pos.length/3
    for(const [u,v] of [[0,-end],[0,end],[sign*half,end],[sign*half,-end]]){
      const [x,z]=at(u,v)
      tiles.v(x,h+(u?0:rise),z,c*sign*rise/length,half/length,s*sign*rise/length,
        colour,(v+end)/3.4,u?length/3.4:0)
    }
    const gable=solid.pos.length/3
    for(const u of [-w/2,w/2,0]){
      const [x,z]=at(u,sign*d/2)
      solid.v(x,h+(u?0:rise),z,-s*sign,0,c*sign,paint)
    }
    if(sign>0){
      tiles.ind.push(start,start+1,start+2,start,start+2,start+3)
      solid.ind.push(gable,gable+1,gable+2)
    }else{
      tiles.ind.push(start,start+2,start+1,start,start+3,start+2)
      solid.ind.push(gable,gable+2,gable+1)
    }
  }
}

export function compactHomes(site,batch,web,year){
  if(year<site.first)return
  const {name,colours:[stone,frame,glass]}=site
  const g=batch(name),walls=batch(name,web?'village':'wall')
  for(const [width,path] of site.paths){
    g.strip(path,.53,width+.35,0x928e83)
    g.strip(path,.56,width,0xb5aea1)
  }
  for(const [x,z,w,floors,a,d,type] of site.towers){
    const c=Math.cos(a),s=Math.sin(a)
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
    const box=(u,v,b,t)=>{
      const l=u-b/2,r=u+b/2,front=v+t/2,back=v-t/2
      return [[...at(l,front),...at(r,front),...at(r,back),...at(l,back)]]
    }
    const id=Math.abs(Math.round(x*17+z*31)),side=id%2?1:-1
    const plaster=[stone,0xdddad1,0xe1d4c2,0xd4d0c6,0xf3e9d5][id%5]
    const face=type&&id%3===0?0xafaba0:plaster
    const h=.4+floors*3.2,front=d/2
    g.block(box(0,0,w+.22,d+.24),0,.65,frame,0xc8c2b3)
    walls.shell(box(0,0,w,d),.6,h,face,.7,floors)
    const door=type?0:side*w*.215
    g.block(box(door,front,1.76,.18),.62,2.94,frame)
    g.block(box(door,front+.1,1.5,.08),.62,2.77,type?0x714539:0x425259)
    g.block(box(door,front+.43,2.28,1.11),2.96,3.11,frame,plaster,true)
    if(type){
      tiledRoof(batch(name,'clay'),g,at,box,a,w,d,h,type,face,frame)
      continue
    }
    // A setback rooftop stairwell, open terrace and low perimeter walls.
    g.block(box(0,0,w+.35,d+.32),h-.16,h+.08,plaster,0xa2a6a1)
    for(const k of [-1,1]){
      g.block(box(0,k*(front-.08),w,.16),h+.08,h+.76,plaster)
      g.block(box(k*(w/2-.08),0,.16,d-.32),h+.08,h+.76,plaster)
    }
    g.block(box(door,-d*.24,w*.35,d*.31),h+.08,h+2.35,face,0xe0ded4)
    const bay=-side*w*.179,b=w*.45
    batch(name,'glass').shell(box(bay,front,b,.19),3.6,h-.19,glass,.66,floors-1)
    for(let n=1;n<floors;n++){
      const y=.4+n*3.2
      g.block(box(bay,front+.51,b+.24,1.2),y-.23,y,plaster,0xb6b5ae,true)
      g.block(box(bay,front+1.04,b+.2,.12),y,y+.91,id%3?glass:plaster,frame)
    }
  }
}
