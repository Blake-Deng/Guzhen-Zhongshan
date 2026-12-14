// Local metre layouts prepared by estates.py. Keep each estate in one named
// group so the web map, Blender and glTF all pick the same buildings.
import sites from '../data/estates.json' with {type:'json'}
import {rect,ellipse,shade} from './model.js'

export const estateIDs=new Set(Object.values(sites).flatMap(site=>site.replaced))
export const residences={
  '灯都华庭':['villa',57,692,'沿水岸看红瓦别墅，西侧有灰顶联排，外围是高层住宅。楼层、配色和院落为估绘。'],
  '怡廷豪园':['yiting',58,510,'四排住宅沿道路转向，屋顶分成小瓦顶和露台。楼高与立面为估绘。'],
  '翠盈明珠':['cuiying',66,397,'十字形塔楼围合内院，屋面分为几组坡顶。楼高与立面为估绘。'],
  '江南海岸':['jiangnan',76,621,'两列住宅沿江斜向排列，屋顶布置圆形构件。楼高与立面为估绘。'],
  '六坊花园':['liufang',45,299,'三面围合的住宅与中央庭院。楼高与立面为估绘。']
}
const {sin,cos,hypot,min,max,PI}=Math
const trim=0xffefd5,iron=0x3d4141,wood=0x734731,stone=0xb5967a
const terracotta=[0xd67245,0xc85936,0xe08251,0xc86139,0xc04e32]
function plan(x,z,a){
  const c=cos(a),s=sin(a)
  const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  const box=(u,v,w,d,r=0)=>rect(...at(u,v),w,d,a,r,2)
  return {at,box,c,s,a}
}

// A roof with four independent slopes. Each slope has its own ridge-aligned
// tile coordinates, a pitched normal and a narrow projecting fascia.
function hip({g,clay},p,u,v,w,d,y,rise,col){
  const U=w/2,V=d/2,r=min(U,V),L=hypot(r,rise)
  const corner=[[-U,-V],[U,-V],[U,V],[-U,V]]
  g.block(p.box(u,v,w,d),y-.22,y-.05,0xf2dbc0,0x94472f,true)
  for(let i=0;i<4;i++){
    const [x,z]=corner[i],[X,Z]=corner[(i+1)%4]
    const dx=Math.sign(X-x),dz=Math.sign(Z-z),len=dx?(U*2):(V*2)
    const nx=(p.c*dz+p.s*dx)*rise/L,nz=(p.s*dz-p.c*dx)*rise/L
    const k=clay.pos.length/3
    function vertex(t,across){
      const [A,B]=p.at(u+x+dx*t-dz*across*r,v+z+dz*t+dx*across*r)
      clay.v(A,y+across*rise,B,nx,r/L,nz,col,t/3.6,across*L/4.2)
    }
    vertex(0,0);vertex(len,0);vertex(r,1)
    clay.ind.push(k,k+2,k+1)
    if(len>2*r+.005){
      vertex(len-r,1)
      clay.ind.push(k+1,k+2,k+3)
    }
  }
  if(Math.abs(w-d)>.15)g.block(p.box(u,v,w>d?w-d+.2:.23,d>w?d-w+.2:.23),y+rise-.08,y+rise+.105,shade(col,1.16))
}

// Local +v points out of the main loggia, frequently towards the water.
function villa(m,[x,z,a,w,d,id]){
  const p=plan(x,z,a),{g,wall,glass,lamp}=m,{box}=p
  const stucco=[0xf4e4c9,0xe7c7a5,0xefd7b7,0xf5e5d6][id%4]
  const tile=terracotta[id%5],side=id%2?1:-1
  const H=id%7===0?7.97:11.12,v=d*.31,b=w*.43,u=-side*w*.185
  const slab=(x,z,w,d,lo,hi,col,top=col)=>g.block(box(x,z,w,d),lo,hi,col,top,true)
  const pane=(x,z,w,d,lo,hi)=>glass.shell(box(x,z,w,d),lo,hi,0x97b6b7,.86)
  const face=(X,Z,width,lo,hi,col,mesh=g)=>{
    const k=mesh.pos.length/3,[x0,z0]=p.at(X-width/2,Z),[x1,z1]=p.at(X+width/2,Z)
    for(const [x,y,z] of [[x0,lo,z0],[x1,lo,z1],[x1,hi,z1],[x0,hi,z0]])
      mesh.v(x,y,z,-p.s,0,p.c,col)
    mesh.ind.push(k,k+1,k+2,k,k+2,k+3)
  }
  // Garden, low boundary hedge, stone terrace and path to the garden gates.
  m.garden.block(box(0,0,w+1.2,d+1.2),.68,.97,0x928574,id%2?0x759951:0x85a45f)
  g.block(box(0,0,w+.14,d*.79),.94,1.38,0x947761,0xe5ccb1)
  g.cap(box(u,d*.43,1.8,d*.27),1.01,0xddccae)
  for(const s of [-1,1]){
    m.garden.block(box(s*(w/2+.28),0,.48,d+.35),.94,1.87,0x46643d,0x69974b)
    m.garden.block(box((w*.5+1.1)*s*.5+u*.5,d*.5+.18,w*.5-u*s-1.08,.68),.97,1.66,0x436739,0x79a152)
    g.block(box(u+s*1.02,d*.5+.14,.36,.36),.94,2.04,stone,trim)
    lamp.block(box(u+s*1.02,d*.5+.14,.23,.23),2.05,2.31,0xffc776)
    slab(u+s*1.02,d*.5+.14,.31,.31,2.31,2.36,iron)
    for(const k of [-1,1]){
      const [X,Z]=p.at(s*(w*.5-.14),k*d*.51)
      m.shrub(X,Z,2.45+(id+k+s)%5*.39,id+2*s+k)
    }
  }
  for(let i=0;i<5;i++){
    const [X,Z]=p.at(baySide(i),d*.46)
    m.shrub(X,Z,1.18+((i+id)%3)*.24,id+i)
  }
  function baySide(i){return side*w*(.11+.066*i)}
  if(id%3!==1){
    const [X,Z]=p.at(side*(w*.5+.69),-d*.26)
    m.shrub(X,Z,5.4+id%4,id*11)
  }
  const body=box(0,-.72,w*.93,(v+.72)*2)
  wall.shell(body,1.37,H,stucco,.79,Math.round((H-1.37)/3.23))
  g.cap(body,H,stone)
  for(const y of [4.57,7.78]){
    if(y>=H-.3)break
    slab(0,-.72,w*.93+.29,(v+.72)*2+.28,y-.25,y,trim)
  }
  hip(m,p,0,-.72,w+.86,(v+.72)*2+1.25,H,2.42+(id%3)*.34,tile)
  // A low side annex, with the upper floor set back on alternating homes.
  if(id%3===2){
    slab(-side*w*.34,-d*.37,w*.33,d*.23,1.13,4.39,stone)
    hip(m,p,-side*w*.34,-d*.37,w*.36,d*.27,4.47,1.17,tile)
  }
  // A taller cross wing with its own pitched roof and dark-framed windows.
  const bx=side*w*.255,bw=w*.36,bz=v+.96
  g.block(box(bx,v-.47,bw,2.86),1.36,H+.17,stucco)
  if(id%3===0){
    // Front gable with a cornice, two tiled planes and a round attic vent.
    const R=bw*.5+.52,h=H+2.39,Z=bz+.46,r=hypot(R,2.3)
    for(const side of [-1,1]){
      const k=m.clay.pos.length/3
      for(const [U,V] of [[0,0],[1,0],[1,1],[0,1]]){
        const [X,Y]=p.at(bx+U*side*R,Z-V*5.6)
        m.clay.v(X,h-U*2.3,Y,side*p.c*2.3/r,R/r,side*p.s*2.3/r,tile,V*1.56,U*r/4)
      }
      const idx=side>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]
      m.clay.ind.push(...idx.map(i=>i+k))
    }
    const k=g.pos.length/3
    for(const [dx,y] of [[-R,H+.06],[R,H+.06],[0,h]]){
      const [X,Y]=p.at(bx+dx,Z-.15)
      g.v(X,y,Y,-p.s,0,p.c,stucco)
    }
    g.ind.push(k,k+1,k+2)
    slab(bx,Z-.22,R*2,.44,H-.15,H+.13,trim)
    const hub=g.pos.length/3
    for(let i=0;i<16;i++){
      const angle=i*PI/8,[X,Y]=p.at(bx+.45*cos(angle),Z-.13)
      g.v(X,H+.99+.45*sin(angle),Y,-p.s,0,p.c,iron)
      if(i>1)g.ind.push(hub,hub+i-1,hub+i)
    }
    for(const j of [-2,-1,0,1,2])face(bx,Z-.11,.79-Math.abs(j)*.106,H+.97+j*.15,H+1.02+j*.15,stone)
  }else hip(m,p,bx,v-1.26,bw+.74,5.6,H+.23,1.67,tile)
  for(let f=0;f<(H>9?3:2);f++){
    const y=1.43+3.22*f
    face(bx,bz+.02,bw*.718,y+.51,y+2.75,iron)
    pane(bx,bz+.03,bw*.64,.16,y+.57,y+2.69)
    for(const s of [-1,1]){
      face(bx+s*bw*.158,bz+.14,.044,y+.55,y+2.7,trim)
      face(bx+s*bw*.34,bz+.15,.086,y+.52,y+2.76,trim)
    }
    face(bx,bz+.14,bw*.66,y+2.21,y+2.27,trim)
    if(f>0&&id%2){
      slab(bx,bz+.35,bw*.71,.12,y+.96,y+1.04,iron)
      for(let j=-5;j<=5;j++)face(bx+j*bw*.067,bz+.38,.041,y+.53,y+1,iron)
    }
    slab(bx,bz+.14,bw*.75,.32,y+.45,y+.59,trim)
    slab(bx,bz+.11,bw*.75,.25,y+2.7,y+2.83,trim)
    pane(u,v+.12,b-.45,.27,y+.02,y+2.82)
    for(const s of [-1,1])slab(bx+s*(bw/2-.14),bz+.015,.23,.16,y-.05,y+3.10,trim)
  }
  // Tiled porch, French doors, double columns and a recessed balcony.
  const edge=v+1.72
  slab(u,v+.87,b+.62,2.01,1.05,1.44,stone,trim)
  slab(u,edge+.46,2.16,.58,1,1.23,stone,trim)
  slab(u,v+.83,b+.51,2.07,4.42,4.7,trim,stone)
  for(const s of [-1,1]){
    const X=u+s*(b/2-.14)
    slab(X,edge-.17,.34,.34,1.37,7.76,trim)
    slab(X,edge-.17,.52,.52,1.37,2.06,stone)
    slab(X,edge-.17,.57,.57,4.18,4.4,trim)
    slab(u+s*(b*.5-.31),v+.22,.17,.14,1.4,4.32,wood)
  }
  // Panelled timber entrance, transom and porch ceiling lights.
  face(u,v+.283,1.94,1.44,4.16,wood)
  for(const s of [-1,1]){
    for(const y of [1.62,2.35,3.05])face(u+s*.46,v+.301,.71,y,y+.55,0x553023)
    face(u+s*.047,v+.31,.038,1.44,4.06,0x2e241f)
    face(u+s*.112,v+.34,.038,2.13,2.65,0xffce86)
    slab(u+s*b*.46,edge-.175,.41,.46,4.92,5.08,stone)
    lamp.cap(box(u+s*.97,edge-.62,.39,.17),4.38,0xffd381,true)
  }
  face(u,v+.32,1.69,3.71,4.07,0x986641)
  for(const y of [1.57,4.94,8.14]){
    if(y>H)break
    for(const s of [-1,1])face(u+s*b*.304,v+.28,.058,y,y+2.53,iron)
  }
  // Fine vertical balusters are single two-sided planes.
  for(const y of [4.79,5.63])slab(u,edge,b,.092,y,y+.083,iron)
  for(let i=-6;i<=6;i++){
    const U=u+i*b/14
    g.shell(box(U,edge,.047,.049),4.7,5.68,iron)
  }
  hip(m,p,u,v+.97,b+.65,2.84,7.83,.86,tile)
  if(id%3!==0){
    slab(-bx,-d*.17,.91,1.04,H-.03,H+2.48,stucco)
    slab(-bx,-d*.17,1.15,1.28,H+2.46,H+2.65,wood)
  }
}

function row(m,[x,z,a,w,d,n]){
  const {g,wall,glass}=m,{box,at}=plan(x,z,a)
  const step=w/n,depth=d*.78
  for(let i=0;i<n;i++){
    const u=-w*.5+step*(i+.5),j=2*i/(n-1)-1
    const v=-(j*j-.5)*min(w*.045,2.8)
    const p=plan(...at(u,v),a),h=10.7+(i%2)*.38
    const unit=p.box(0,0,step-.03,depth)
    wall.shell(unit,.89,h,0xe2ceb2,.69,3)
    g.cap(unit,h,0xd7c9b6)
    g.block(p.box(0,depth*.5,step*.54,1.61),.85,4.35,stone,trim)
    glass.shell(p.box(0,depth*.5+.78,step*.44,.19),1.32,3.91,0x99adb1)
    for(const y of [4.36,7.6]){
      g.block(p.box(0,depth*.5+.58,step*.72,1.52),y-.2,y,trim,0xddc5a7,true)
      g.shell(p.box(0,depth*.5+1.29,step*.67,.09),y,y+.83,0x6e8390)
      g.cap(p.box(0,depth*.5+1.29,step*.67,.14),y+.84,iron)
    }
    g.block(p.box(-step*.47,0,.3,depth+.65),.92,h+.15,trim)
    hip(m,p,0,-.31,step,depth+.38,h,1.52,i%2?0x686869:0x786e65)
    hip(m,p,0,depth*.36,step*.55,3.84,h+.07,1.01,0x75706b)
    g.cap(box(u,v+depth*.5+1.77,step*.9,2.2),.96,0xb8b192)
  }
}

function tower(m,[x,z,a,w,d,n],name){
  const {g,wall,glass,lamp}=m,p=plan(x,z,a),{box,at}=p
  const pearl=name==='翠盈明珠',river=name==='江南海岸',court=name==='六坊花园',garden=name==='怡廷豪园'
  const tile=pearl||garden
  const face=pearl?0xe3c592:river?0xe8e0d6:court?0xe3cbbb:garden?0xf0e2cd:0xe7c9aa
  const dark=pearl?0xaa6d50:river?0x7a7874:garden?0x997052:0x8e6656
  const depth=pearl?10.9:d*.72,h=4.39+n*3.1
  const main=box(0,0,w-.67,depth)
  g.block(box(0,0,w,depth+.92),.67,4.41,dark)
  wall.shell(main,4.39,h,face,.73,n)
  g.cap(main,h,0x998d82)
  const cores=river||court?[-w*.265,w*.265]:[0]
  for(const u of cores){
    const bw=pearl?13:8.48
    const rear=box(u,-depth*.46,bw,6.26)
    g.block(rear,.81,h+2.7,face,0xc0b7a8)
    glass.shell(box(u,-depth*.46-3.15,bw*.49,.18),2,h+1,0x79919d,.64,n)
    if(pearl){
      wall.shell(box(u,depth*.48,bw,11),1,h,face,.8,n+1)
      hip(m,p,u,depth*.51,bw+1.2,12.9,h+.36,4.2,0xe78e55)
      hip(m,p,u,-depth*.51,bw+.87,12,h+2.76,3.2,0xcd7348)
    }
    if(river){
      const base=ellipse(...at(u,0),10.4,10.4,0,16)
      g.block(base,h+.37,h+4.34,0xc8c4b7,0x60676a)
      g.block(ellipse(...at(u,0),11.06,11.06,0,16),h+3.9,h+4.23,trim)
      g.cap(ellipse(...at(u,0),7.6,7.6,0,16),h+4.4,0x3e4548)
    }
    if(garden)hip(m,p,u,-depth*.46,9.18,6.97,h+2.87,2.16,0xd97d53)
    if(!pearl){
      glass.shell(box(u,depth*.5,5.24,.34),1.13,4.01,0x9ab9be)
      g.block(box(u,depth*.5+1,7.2,3.45),3.94,4.36,trim,dark,true)
      lamp.cap(box(u,depth*.5+2,4,.25),3.88,0xffcc7b,true)
    }
    // Stacked loggias. The glazing grid, slabs and parapets share the same storey count.
    for(const side of [-1,1]){
      const unit=w/cores.length,bal=unit*(pearl?.215:.30)
      const U=u+side*unit*(pearl?.344:.275),v=depth*.5
      glass.shell(box(U,v+.21,bal,.75),4.4,h,river?0x879fa9:0x92a9ac,.62,n)
      for(const edge of [-1,1])g.block(box(U+edge*bal/2,v+.67,.43,2.27),1,h+.46,face)
      const lip=box(U,v+1.01,bal+.37,1.69)
      for(let f=0;f<n;f++){
        const y=4.4+f*3.1
        g.shell(lip,y,y+.27,trim)
        g.cap(lip,y+.27,0xa99a85)
        g.shell(box(U,v+1.72,bal,.11),y+.23,y+1.09,river?0x506c77:0x788a8f)
        g.cap(box(U,v+1.72,bal,.16),y+1.1,iron)
      }
      if(tile){
        hip(m,p,U,v*.19,bal+1.27,depth+2.1,h+.63,2.44,pearl?0xe4915a:0xca6946)
      }else{
        g.block(box(U,v+.58,bal+1.44,2.85),h,h+.91,face,trim,true)
        g.block(box(U,0,bal-1,depth*.6),h+.73,h+1.4,0xbab6ac,0x978d81)
      }
    }
  }
  if(tile)hip(m,p,0,0,w+.69,depth+.48,h+.06,2.6,garden?0xd77c51:0xc9623e)
  else{
    g.block(box(0,0,w+.04,depth+.47),h,h+.46,trim,0xaea298,true)
    for(const s of [-1,1])g.block(box(0,s*depth*.5,w,.38),h+.45,h+1.04,trim)
  }
  for(const side of [-1,1]){
    wall.shell(box(side*(w/2-.37),0,.59,depth+.18),1,h+.05,face,.72,n+1)
    g.block(box(side*(w/2-.12),0,.37,depth*.32),1,h+.73,dark)
    glass.shell(box(side*(w/2+.07),0,.12,depth*.19),4.4,h-.6,0x86a0ad,.74,n)
    for(const y of [4.26,h-3.22,h-.52])g.block(box(side*(w/2-.29),0,1.14,depth+.51),y,y+.44,trim)
    lamp.shell(box(side*(w/2-.17),depth*.5,.16,.3),h-1.5,h+.1,0xffdbae)
  }
}

function bridge(m,[x,z,a,w]){
  const {box}=plan(x,z,a)
  m.g.block(box(0,0,w,4.2),.67,1.09,0x958378,0xe1d1b6)
  for(const s of [-1,1]){
    for(const y of [1.22,1.98])m.g.block(box(0,s*1.92,w,.12),y,y+.12,wood)
    for(let k=-4;k<=4;k++){
      m.g.block(box(k*w/8,s*1.92,.26,.26),1.08,2.17,0xb9ab9b)
      if(k%2===0)m.lamp.block(box(k*w/8,s*1.92,.22,.22),2.17,2.48,0xffca87)
    }
  }
}

export function estates(d,batch,web){
  if(d.year<2025)return
  for(const [name,site] of Object.entries(sites)){
    const m={g:batch(name),wall:batch(name,'wall'),clay:batch(name,'clay'),
      glass:batch(name,'glass'),lamp:batch(name,'light')}
    // A raised lawn covers the coarse regional hydrography inside the
    // parcel only. Inset ponds have their own banks and island holes.
    const base=batch(name,'ground'),pool=batch(name,'water')
    m.garden=batch(name,'garden')
    const trees=batch(name,web?'grove':'tree')
    m.shrub=(x,z,h,i)=>{
      if(web)trees.grove(x,z,h,i,.83)
      else trees.tree(x,z,h,i%2?0x557941:0x638953,.83)
    }
    m.garden.block([site.ring],.14,.69,0x9b9683,0x95ad71)
    for(const shape of site.water){
      pool.cap(shape,.74,0x588e89)
      for(const ring of shape){
        const loop=ring.concat(ring.slice(0,2))
        base.strip(loop,.87,1.46,0xd0c29f)
        base.strip(loop,.89,.34,0xb2a280)
      }
    }
    if(name==='灯都华庭'){
      // Trim the bank with clustered low planting, leaving bridge landings open.
      for(const polygon of site.water)for(const ring of polygon){
        for(let j=ring.length-2,i=0;i<ring.length;j=i,i+=2){
          const dx=ring[i]-ring[j],dz=ring[i+1]-ring[j+1],n=Math.floor(hypot(dx,dz)/1.4)
          for(let k=0;k<n;k++){
            const x=ring[j]+dx*k/n,z=ring[j+1]+dz*k/n
            if((i+k)%7<3||site.bridges.some(b=>hypot(x-b[0],z-b[1])<11))continue
            m.shrub(x,z,.75+.13*((i+3*k)%5),i+k)
          }
        }
      }
    }
    for(const shape of site.walk)base.cap(shape,.80,0xddd1b9)
    for(const shape of site.lanes)base.cap(shape,.84,0x929693)
    if(name==='灯都华庭'){
      const disk=(w,h)=>ellipse(254,739,w,h,-.28,28)
      m.g.block(disk(48,37),.56,1.7,0xb4a89a,trim)
      m.glass.shell(disk(39,31),1.7,12.5,0x88afb5)
      for(let j=0;j<4;j++)m.g.block(disk(43,34),4.2+3*j,4.6+3*j,trim,0xd0c5b1,true)
      m.g.block(disk(27,22),13.6,15.2,stone,0x857b6b)
      hip(m,plan(254,739,-.28),0,0,19,16,15.33,4.8,0x896e57)
    }
    for(const b of site.villas)villa(m,b)
    for(const b of site.rows)row(m,b)
    for(const b of site.towers)tower(m,b,name)
    for(const b of site.bridges)bridge(m,b)
    for(const [i,[x,z,h]] of site.trees.entries()){
      if(web)trees.grove(x,z,h,i,.69)
      else trees.tree(x,z,h,i%2?0x557941:0x638953,.69)
      base.cap(ellipse(x,z,h*.83,h*.58,0,7),.703,0x789451)
    }
  }
}
