import {daxin} from './daxin.js'
import {centre} from './centres.js'
// The named shells start with OSM footprints. Roofs, bands, fenestration and
// massing above podiums are interpretations of public exterior photographs.
import {rect,ellipse,scale,rng} from './model.js'
const {sin,cos,PI}=Math
const cream=0xead8bd,bronze=0xc68c58,white=0xe6e6db,dark=0x38566d,roof=0xd5dcd9,gold=0xffc570,glass=0x86b2c5
export function landmarks(d,batch){
  for(const [id,[x,z,h,p]] of Object.entries(d.landmarks)){
    if(id==='大信新都汇'&&d.year>=2025){daxin(batch,d.landmarks[id]);continue}
    if(['时代广场','银泉广场','华丰汇'].includes(id)){centre(id,d.landmarks[id],batch);continue}
    const solid=batch(id),windows=batch(id,'glass'),lamp=batch(id,'light'),wall=batch(id,'wall')
    const band=(y,t,c=gold,r=1.004,b=p,m=lamp)=>m===lamp?m.shell(scale(b,x,z,r),y,y+t,c):m.block(scale(b,x,z,r),y,y+t,c,c,true)
    function pt(a,b,ang=0){return [x+cos(ang)*a-sin(ang)*b,z+sin(ang)*a+cos(ang)*b]}
    const box=(a,b,w,l,ang=0,r=0,N)=>rect(...pt(a,b,ang),w,l,ang,r,N)
    const rim=(g,y,th,c=gold)=>{const a=g[0];lamp.strip(a.concat(a.slice(0,2)),y,th,c)}
    function tower(a,b,w,l,ang,lo,hi){
      let g=box(a,b,w,l,ang,3,1)
      windows.shell(g,lo,hi,0x719aae,.45)
      solid.cap(g,hi,dark)
      for(const f of [.23,.47,.71,.94]){
        let y=lo+(hi-lo)*f,bg=box(a,b,w+.9,l+.9,ang,3,1)
        solid.block(bg,y-2,y+.26,0x3a505d)
        lamp.shell(bg,y+.28,y+.84,0xffcf87)
      }
      for(let i of [-1,1])for(let j of [-1,1]){
        solid.block(box(a+i*(w/2-2),b+j*(l/2-.52),2.6,1.5,ang),lo,hi+.6,0x9bb6bd)
        lamp.shell(box(a+i*(w/2-1.75),b+j*(l/2-.96),1.45,1.45,ang),lo,hi+.7,0xffcb7c)
      }
    }
    if(id==='利和中心'){
      const a=.457
      solid.block(box(0,0,55,67,a,4),0,7.5,dark)
      tower(0,0,38,50,a,7,281)
      for(const side of [-1,1]){
        for(let k=-15;k<=15;k+=3)solid.block(box(k,25.2*side,.58,.66,a),8,303,0xb8cdd0)
        for(let k=-21;k<=21;k+=3)solid.block(box(19.2*side,k,.65,.56,a),8,303,0xa5c0c8)
      }
      let top=box(0,0,37.5,49.8,a,2.6,1)
      windows.shell(top,281,305,0xc0dfe0);solid.cap(top,305,0xabc0c5)
      for(let v of [281,302.6,304])lamp.shell(box(0,0,39,51,a,3,1),v,v+1,0xffe5aa)
      solid.cap(box(0,0,31,43,a),305.08,0x637987)
      for(let j of [-1,1])solid.cap(box(0,9*j,24,14,a),305.15,0x9eb2b6)
      // Mixed-use podium around the tower
      const base=[[1279,1938,1349,1798,1440,1806,1435,1964]]
      windows.shell(base,0,22,0x7198a8);solid.cap(base,22,roof)
      for(let v of [6,10,16,20])band(v,.7,0xffd190,1.005,base)
    }else if(id.startsWith('利和')&&id.endsWith('楼')){
      wall.shell(p,0,h,0xe5cfb1)
      solid.cap(p,h,roof);solid.block(scale(p,x,z,.76),h,h+3,0xcbc9be)
      for(let f of [30,60,90,118])band(f,.8,0xffce80)
    }else if(id==='古镇站'){
      const a=-.367
      if(d.year>=2025){
        // Station concourse, platform edge, paired supports and fascia.
        windows.shell(box(0,10.4,103,3.9,a),1.1,11.52,0x79a0ab)
        solid.block(box(0,13.4,104,7,a),6.76,7.42,dark,white,true)
        lamp.shell(box(0,13.41,104.1,7.12,a),6.98,7.18,gold)
        for(let i=-48;i<=48;i+=6){
          solid.block(box(i,13,.48,.68,a),.18,11.7,white)
          lamp.block(box(i,13.36,.18,.12,a),1.22,6.5,0xffce96)
          solid.block(box(i,10.3,.38,2.73,a),14.1,21.1,0xcbd5cf)
        }
        solid.block(box(0,17.88,15,.9,a),22.12,24.91,0x304452,white,true)
      }
      solid.block(p,0,12,0xb9b7b0,white)
      for(let i=-108;i<=108;i+=12)
        for(let j of [-9,9])solid.block(box(i,j,1.1,1.1,a),12,22,white)
      for(let j of [-1,1])solid.block(box(0,j*8.5,233,5.4,a),14.1,15.1,0xebe2ca)
      solid.block(box(0,0,234,23.7,a),21,22.4,0xbccecf,0xecf2f1,true)
      solid.block(box(0,0,105,36,a,2),22.4,24.5,white,white,true)
      for(let i=-49;i<=49;i+=4)solid.block(box(i,0,.34,35,a),24.5,24.98,0x9eb3bc)
      for(let j of [-1,1])lamp.block(box(0,j*18,102,.62,a),23,24,0xffc784)
    }else if(id==='万腾灯博'){
      windows.shell(p,0,h,0x809eac)
      solid.cap(p,h,roof)
      for(let y of [8,20,31])band(y,8.2,bronze,1.004,p,solid)
      for(let y of [7.3,17,29.4,39])band(y,.78)
      for(let q=0;q<9;q++){
        let b=rect(1267+q*16,2090-q*5,12,77,-.35)
        solid.block(b,h,h+1.1,q%2?0xbacbc9:0xcad3d2)
      }
      for(let j of [-1,1])solid.block(rect(1406+j*23,2012,36,45,.09),42,45,0xb5bdba,0xd0d9da)
      let hotel=rect(1625,2018,83,19,.09,1)
      windows.shell(hotel,42,95,0xb4cbce);solid.cap(hotel,95,0xd6e0d9);rim(hotel,95.2,.85)
    }else if(id==='星光联盟'){
      const a=.084, mall=box(0,0,159,205,a,10,1)
      windows.shell(mall,0,64,0xe5eff3)
      solid.cap(mall,64,0xdbe1de)
      for(let j of [-1,1]){
        for(let i=-72;i<=72;i+=6)solid.block(box(i,102.7*j,1.6,1.2,a),9,64,white)
        for(let i=-90;i<=90;i+=10)solid.block(box(79.7*j,i,1.4,3.5,a),9,64,0xe6e8e1)
        for(let i=-90;i<=90;i+=30)lamp.block(box(80.45*j,i,.82,1,a),9,64,0xffd080)
      }
      for(let v of [8,13,62])band(v,1.1,0xffd69e,1.01,mall)
      let skylight=box(0,0,79,131,a,21,6)
      solid.block(skylight,64,68,0x6c858a,0x7da8b9)
      for(let i=-40;i<=40;i+=5)solid.block(box(0,i,79,.85,a),68,68.45,white)
      for(let i=-20;i<=20;i+=5)solid.block(box(i,0,.74,130,a),68,68.5,white)
      rim(skylight,68.4,.98)
    }else if(id==='华艺广场'){
      const a=.366
      const podium=box(0,2,183,166,a,26,6)
      solid.block(p,0,9,0x738995,roof)
      windows.shell(podium,9,52,0x99b9bd); solid.cap(podium,52,0x7d9f6a)
      for(let y of [12,24,34,45]){
        const layer=box(0,2,185,168,a,25,7)
        solid.block(layer,y,y+5,0x9d8b7e,0xcdb69d)
        band(y+5.05,.81,0xffbf4f,1.003,layer)
      }
      for(let j of [-1,1]){
        let slab=box(0,j*54,113,17,a,6)
        solid.block(slab,52,55,0xb9c2ba,0x8aabb2)
        rim(slab,55.18,.83)
      }
      for(let i=0;i<34;i++)solid.tree(...pt(-72+rng()*144,69,a),7,0x558063,52)
      // Garden planting uses an absolute roof datum.
      tower(-33,-17,51,44,a,52,185)
      const crown=box(-33,-17,50,43,a,6)
      windows.shell(crown,185,198,0xc7d0c9);solid.cap(crown,198,roof);rim(crown,198.2,1.44)
    }else if(id==='苏炳添体育馆'){
      const a=.082,oval=ellipse(x,z,79,121,a)
      windows.shell(oval,0,15,0xacced6)
      solid.cap(oval,15,roof)
      for(let i=0;i<40;i++){
        let q=PI*i/20
        solid.block(box(39*cos(q),61*sin(q),.95,1.16,a),0,16,white)
      }
      for(let i=0;i<16;i++){
        const q=i*PI/32
        const dome=ellipse(x,z,82*cos(q),124*cos(q),a,48)
        solid.block(dome,14+18*sin(q),14+18*sin(q+PI/32),i%2?0xcbd8db:0xd5dfe1,0xecf1f1)
      }
      for(let y of [9,14])band(y,.82,0xffd48c,1.024,oval)
      solid.block(box(0,-55,50,23,a),0,10,0xc7c8c2,white)
    }else if(id==='古镇灯饰大厦'){
      const a=.094
      windows.shell(p,0,22,0xb2cbce);solid.cap(p,22,roof)
      for(let j of [-1,1]){
        let g=box(41*j,0,42,38,a,5,2)
        windows.shell(g,22,h,0x779ead)
        solid.cap(g,h,roof)
        solid.block(box(41*j,0,29,28,a,5),h,h+4,0xbcc6c6)
        for(let v of [24,49,73,95])band(v,1,0xffc264,1.006,g)
      }
    }else if(id==='灯都古镇会议展览中心'){
      const a=.082
      windows.shell(p,0,15,0x7aa7b3);solid.cap(p,15,white)
      for(let i of [-1,0,1]){
        const g=box(46*i,0,44.6,220,a,1.2)
        solid.block(g,9,15.65,0xccd2d2,white)
        for(let u=-20;u<=20;u+=4)solid.block(box(46*i+u,0,.42,216,a),15.65,16,0xc1cfd0)
      }
      const [cx,cz]=pt(-84,-70,a),hall=ellipse(cx,cz,61,82,a)
      windows.shell(hall,0,12.8,glass)
      solid.cap(hall,12.8,white);solid.block(ellipse(cx,cz,43,55,a),12.8,14.8,white,0xaabdc4)
      rim(hall,13,1.5)
      band(7,1.2,0xffbb55)
    }else{
      windows.shell(p,0,h,0xbcd0d2)
      solid.cap(p,h,roof)
      for(let v=5;v<h-1;v+=7)band(v,2.1,id==='古镇镇政府'?0xe2ddd1:0xccbda8,1.008,p,solid)
      band(h-.88,.92,0xffc06c,1.01)
      solid.block(scale(p,x,z,.68),h,h+2.5,0xccd3d1,0xe6e9df)
      if(id==='光立方'){
        const g=box(0,0,93,87,.085,8)
        solid.block(g,h,h+5,0x98abaa,0x94b8bf)
        for(let i=-36;i<=36;i+=6)solid.block(box(i,0,1.1,86,.085),h+5,h+5.35,white)
      }
    }
  }

  if(d.showCourt===false)return
  // Two approximate residential rows. The assignment of the two low-rise
  // heights to individual buildings is illustrative.
  const name='利和幸福华庭',a=.084,g=batch(name),win=batch(name,'wall'),lt=batch(name,'light')
  const origin=(x,v)=>[x,1838+(x-1490)*.084+v]
  const lot=rect(...origin(1646,45),374,127,a)
  g.block(lot,0,.9,0xbbbfa9,0xc5c6b5)
  g.cap(rect(...origin(1646,45),344,48,a,19),1.1,0x9ac386)
  for(let i=0;i<135;i++)g.tree(...origin(1480+rng()*337,24+rng()*43),6+rng()*5,0x588a6c)
  for(let row of [0,1]){
    let xs=row?[1482,1514,1546,1594,1626,1676,1708,1755,1787,1819]:[1490,1540,1590,1640,1713,1763,1813]
    for(let [i,x] of xs.entries()){
      let [u,v]=origin(x,row?84:0),H=row?([0,1,4,5,8,9].includes(i)?71.65:87.4):168
      let raw=row?[-14,-9,-6,-9,-6,-13,6,-13,6,-9,14,-9,14,12,4,12,4,9,-4,9,-4,12,-14,12]:[-21,-10,-7,-7,-7,-13,7,-13,7,-7,21,-10,21,10,9,12,0,7,-9,12,-21,10]
      let b=[[]];for(let j=0;j<raw.length;j+=2)b[0].push(u+raw[j]*cos(a)-raw[j+1]*sin(a),v+raw[j]*sin(a)+raw[j+1]*cos(a))
      const levels=Math.round((H-4.2)/3.12)
      win.shell(b,.9,H,0xf0d9bd,.64,d.year>=2025?levels+1:0);g.cap(b,H,0xb7bbb2)
      if(d.year>=2025){
        const bay=(X,Z,w,d)=>rect(u+X*cos(a)-Z*sin(a),v+Z*cos(a)+X*sin(a),w,d,a)
        const panels=batch(name,'glass')
        panels.shell(bay(0,9.18,6.81,.46),1,4.07,0x879da4)
        g.block(bay(0,10.14,7.78,3.36),3.9,4.27,white,bronze,true)
        g.block(bay(0,10,7.2,3.55),.84,1.18,bronze,white)
        for(let k of [-1,1]){
          const X=(row?8.9:12.3)*k,W=row?7.7:9.5
          panels.shell(bay(X,11.99,W,.75),4.2,H-.62,0x86a3ae,.72,levels)
          for(const side of [-1,1])g.block(bay(X+side*W/2,11.55,.53,2.88),1,H,cream)
          for(let f=0;f<levels;f++){
            const y=4.2+f*(H-4.82)/levels
            const edge=bay(X,12.57,W,.94)
            g.shell(edge,y,y+.23,cream)
            g.cap(edge,y+.23,bronze)
            const rail=bay(X,12.96,W,.12)
            g.shell(rail,y+.24,y+1.03,0x5f7377)
            g.cap(rail,y+1.04,white)
          }
          g.block(bay(X,10.91,W+1.38,4.6),H-.4,H+.57,cream,white,true)
          g.block(bay(3.54*k,11.54,.37,.42),1.1,4,bronze)
        }
      }else for(let y=4;y<H-3;y+=7.3)g.shell(scale(b,u,v,1.035),y,y+.72,0xdbc9b5)
      for(let k of [-1,1])g.block(rect(u+(row?10:16)*k,v+10+k,1.4,3.5,a),1,H+1,0xebe1cb)
      g.block(rect(u,v-1,12,13,a),H,H+3,0xada79e,0xd7d5cd)
      lt.shell(scale(b,u,v,1.05),H-1.5,H-.18,0xffcc84)
    }
  }
}
