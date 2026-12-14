import {rect,ellipse,scale} from './model.js'

// The podium retains the source footprint. Position the skylight, north
// wing and planted deck relative to the two long sides of the block.
export function daxin(batch,[x,z,h,p]){
  const name='大信新都汇',g=batch(name),glass=batch(name,'glass'),lamp=batch(name,'light')
  const a=-.30,c=Math.cos(a),s=Math.sin(a)
  const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  const box=(u,v,w,d,r=0)=>rect(...at(u,v),w,d,a,r,3)
  const ivory=0xf4e7d4,bronze=0x9f7857
  glass.shell(p,0,h,0x83a7b2,.61,5)
  g.cap(p,h,0xdad5c9)
  for(const y of [6.4,12.7,19.1,25.5,31]){
    g.block(scale(p,x,z,1.008),y-.7,y+.36,ivory,0xd1ba9d,true)
    lamp.shell(scale(p,x,z,1.009),y+.03,y+.27,0xffdb95)
  }
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const u=side*(19+i*8.5)
      g.block(box(u,119.5,1,1.9),13,h+.6,bronze)
      g.block(box(u+side*1.7,119.38,.71,1.5),13,h+.6,ivory)
    }
  }
  const wing=box(0,-77,168,32,4)
  glass.shell(wing,h,61,0x698b9e,.7,8)
  g.cap(wing,61,ivory)
  for(const v of [-93,-61]){
    for(let k=-78;k<=78;k+=6)g.block(box(k,v,.77,1.4),h,61.8,ivory)
    lamp.shell(box(0,v+Math.sign(v+77)*.52,158,.32),59.6,60,0xffdaa2)
  }
  for(let k=-63;k<=63;k+=21)g.block(box(k,-77,12,9),61,62.4,0xa6aaa3,0xc9cbc6)
  // Radial steel ribs and three annular panes around the atrium.
  const [u,v]=at(27,29)
  const ring=r=>ellipse(u,v,2*r,2*r,0,48)
  g.block(ring(35),h,h+3,ivory)
  glass.shell(ring(32),h+3,h+5,0x7995a4)
  g.block(ring(32),h+5,h+5.22,ivory,0x89a6ad)
  for(const r of [32,23,14]){
    g.cap([ring(r)[0],ring(r-.78)[0]],h+5.35,ivory)
  }
  g.block(ring(4.9),h+5.26,h+6.08,bronze,ivory)
  for(let k=0;k<24;k++){
    const a=k*Math.PI/12
    g.block(rect(u+18*Math.cos(a),v+18*Math.sin(a),28.2,.48,a),h+5.24,h+5.64,ivory)
  }
  for(const [dx,dz,w,t] of [[57,-33,42,20],[7,-35,45,15],[-54,55,28,19],[11,87,68,17],[68,65,26,24]])
    g.block(box(dx,dz,w,t,6),h,h+4.5,0xc8b79f,0xf7f0df)
  for(const [dx,dz,w,t] of [[-52,-17,62,64],[-31,32,35,46],[-15,66,47,12]]){
    const lawn=box(dx,dz,w,t,5)
    g.block(lawn,h,h+.68,ivory,0x88a965)
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6
      g.tree(...at(dx+w*.34*Math.cos(angle),dz+t*.34*Math.sin(angle)),3+i%3,i%2?0x5c895c:0x76964e,h+.68)
    }
  }
  const forecourt=[[1500,-2450,1520,-2495,1676,-2510,1680,-2440,1717,-2414,1565,-2368]]
  g.cap(forecourt,.46,0xd8cbb5)
  for(let k=-36;k<=54;k+=6)g.cap(box(k,144,.28,41),.48,0xb5a893)
  for(const side of [-1,1]){
    const [X,Z]=at(12+side*56,143)
    g.block(ellipse(X,Z,20,31,a),.41,.73,0xebe0c8,0x7d985e)
    for(let k=-1;k<=1;k++)g.tree(X+k*2.1,Z+k*7,5.8+k,0x539055,.73)
  }
  const pond=[[1693,-2686,1734,-2702,1777,-2568,1806,-2485,1748,-2469,1731,-2523,1715,-2606]]
  const loop=pond[0].concat(pond[0].slice(0,2))
  g.strip(loop,.41,6,0x7f9c5f)
  batch(name,'water').cap(pond,.47,0x5e998d)
  for(let i=0;i<loop.length-2;i+=2){
    const [X,Z,U,V]=loop.slice(i,i+4),n=Math.ceil(Math.hypot(U-X,V-Z)/8)
    for(let j=0;j<n;j++)g.tree(X+(U-X)*j/n,Z+(V-Z)*j/n,5+(i+j)%5,j%2?0x587d52:0x719352,.42)
  }
}
