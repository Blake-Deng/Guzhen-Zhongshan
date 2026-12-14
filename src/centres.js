// Sketches of the upper storeys above three mapped podiums.
// Coordinates in the plans below are local metres, heights are illustrative.
import {crown,rooftopDiamond} from './diamond.js'
import {rect,ellipse,scale} from './model.js'

export function centre(id,[x,z,h,p],batch){
  const stone=batch(id),pane=batch(id,'glass'),led=batch(id,'light'),wall=batch(id,'wall')
  const champagne=0xe0c5a5,cream=0xeae3d4,sand=0xb18a6d,amber=0xffcc79,steel=0x415967
  function trim(plan,y,t,c=amber,mesh=led){
    const r=plan[0]
    mesh.strip(r.concat(r.slice(0,2)),y,t,c)
  }
  function cornice(plan,y,t,c,mesh=stone){
    mesh.block(scale(plan,x,z,1.016),y,y+t,c,c,true)
  }
  // Narrow pilasters following the actual polygon, including chamfered edges.
  function fins([r],lo,hi,step,width,c,mesh=stone){
    for(let j=r.length-2,i=0;i<r.length;j=i,i+=2){
      const dx=r[i]-r[j],dz=r[i+1]-r[j+1],a=Math.atan2(dz,dx)
      const count=Math.max(1,Math.round(Math.hypot(dx,dz)/step))
      for(let k=0;k<count;k++)mesh.block(rect(r[j]+k/count*dx,r[j+1]+k/count*dz,width,1.15,a),lo,hi,c)
    }
  }
  function podium(top,tint,cladding){
    pane.shell(p,0,top,tint,.68)
    stone.cap(p,top,0xb5b6ae)
    fins(p,0,top,8,1.65,cladding)
    for(let y=6;y<top-2;y+=6)cornice(p,y,1.3,cladding)
    cornice(p,top-1.6,1.7,cladding)
    led.shell(scale(p,x,z,1.018),top-.45,top+.04,amber)
    trim(p,top+.15,1,cream,stone)
  }
  if(id==='时代广场'){
    podium(32,0xcadce1,0xb78d73)
    // U-shaped wings framing the roof court. The NW corner faces the intersection.
    const wing=[[-493,403,-468,385,-406,409,-416,471,-433,468,-424,421,-460,407,-475,417,-477,464,-495,461]]
    wall.shell(wing,32,61,0xead8c2);stone.cap(wing,61,cream)
    fins(wing,32,62,8,1.1,champagne)
    trim(wing,62,1.6)
    stone.block(rect(-455,439,24,21,.15,3),32,33,steel,0x6ca5ac)
    const a=crown.angle
    const corner=(w,d,r)=>rect(crown.x,crown.z,w,d,a,r,1)
    for(const [lo,hi,w,d,r] of [[31,66,34,30,6],[66,76,27,25,5],[76,82,22,20,4]]){
      const g=corner(w,d,r)
      pane.shell(g,lo,hi,0xb7cbd6)
      fins(g,lo,hi,6,1.2,cream)
      stone.block(corner(w+1.7,d+1.7,r),hi-.9,hi+.3,champagne)
      led.shell(corner(w+1.8,d+1.8,r),hi-.6,hi,amber)
    }
    stone.block(corner(16,15,4),82,h-1,champagne,steel)
    stone.block(corner(13,12,4),h-1,h,champagne,steel)
    stone.block(corner(4,4,.65),h,h+.78,steel)
    rooftopDiamond(h,batch(id,'diamond'))
    // Recessed glass entrance and stone arch on the diagonal frontage.
    const cx=-481.65,cz=391.8
    pane.shell(rect(cx-1.2,cz-1.7,11.7,1.3,a),0,11,0x668592)
    stone.block(rect(cx-1.6,cz-2.4,14,5.3,a),5.4,5.85,sand,0x8fa6af,true)
    led.shell(rect(cx-1.6,cz-2.4,14.1,5.4,a),5.12,5.42,amber)
    for(let sign of [-1,1]){
      stone.block(rect(cx+sign*7*Math.cos(a),cz+sign*7*Math.sin(a),1.85,3,a),0,13,sand)
    }
    for(let i=0;i<18;i++){
      const t=(i+.5)*Math.PI/18,u=7*Math.cos(t),y=13+6*Math.sin(t)
      stone.block(rect(cx+u*Math.cos(a),cz+u*Math.sin(a),1.7,3,a),y-1,y+1,champagne)
    }
  }else if(id==='银泉广场'){
    podium(27,0x88bbbe,0xd2b494)
    const wing=[[-607,358,-554,362,-534,393,-541,454,-559,450,-554,401,-567,383,-612,377]]
    pane.shell(wing,27,68,0x77a4ac)
    fins(wing,27,68,5,1.25,cream)
    for(let y=30;y<68;y+=4.1)stone.shell(scale(wing,x,z,1.016),y,y+.9,champagne)
    stone.cap(wing,68,steel)
    trim(wing,68.1,1.4)
    const top=rect(-550,428,17,40,.1,3)
    stone.block(top,68,71,0x93b2b5,0xadd1d8)
    pane.shell(rect(-531,426,2,27,.094),0,9,0x7396a0)
    stone.block(rect(-529,426,7,30,.094,1),6.3,7.1,sand,cream,true)
    led.shell(rect(-529,426,7.1,30.1,.094,1),6,6.36,amber)
    const ax=-582,az=383,tower=(w,d)=>rect(ax,az,w,d,.31,5,1)
    wall.shell(tower(41,34),27,83,0xe4ccab)
    fins(tower(41,34),27,84,8,1.3,cream)
    for(let y of [44,64,80,83])stone.block(tower(42,35),y,y+1.2,0xbb9267)
    for(let n=0;n<3;n++){
      const g=tower(37-6*n,31-4*n)
      pane.shell(g,84+n*2,86+n*2,0x7697a3);stone.cap(g,86+n*2,cream)
      trim(g,86.1+n*2,.85)
    }
    for(let i=0;i<14;i++){
      const d=20*Math.pow(1-i/14,1.53)+.5,g=ellipse(ax,az,d,d,0,24)
      stone.block(g,90+i,91+i,i%2?0xd2a043:0xe0b556,0xffdb87)
      if(i%3===0)trim(g,91+i,.45)
    }
    led.block(rect(ax,az,.6,.6),104,h,0xffe497)
    stone.block(rect(-586,443,73,16,.315),27,29,0xb6b7a9,0x607778)
    for(let j=-30;j<=30;j+=5)stone.block(rect(-586+j*.951,443+j*.31,1,16,.315),29,29.5,cream)
  }else if(id==='华丰汇'){
    podium(29,0x6d9ba7,0xd7c8ae)
    // Western skylight and a diagonally oriented tower above the eastern entrance.
    const a=-.574,cx=-266,cz=1309
    const deck=rect(-344,1316,76,62,.077)
    stone.block(deck,29,31,cream,0x466675)
    for(let i=-36;i<=36;i+=4)stone.block(rect(-344+i*.997,1316+i*.077,.42,62,.077),31,31.4,0x8fa8b1)
    for(let i=-30;i<=30;i+=6)stone.block(rect(-344-i*.077,1316+i*.997,76,.46,.077),31,31.4,0x8fa8b1)
    trim(deck,31.45,1.6)
    const g=rect(cx,cz,40,34,a,2,1)
    pane.shell(g,29,100,0x6096a6,.63)
    stone.cap(g,100,steel)
    for(let y=32;y<100;y+=3.8)stone.shell(rect(cx,cz,40.8,34.8,a,2,1),y,y+.86,0xd9d6c9)
    for(let j of [-1,1]){
      for(let t of [-18,-8,8,18]){
        const u=cx+t*Math.cos(a)-17*j*Math.sin(a),v=cz+t*Math.sin(a)+17*j*Math.cos(a)
        stone.block(rect(u,v,1.4,1.8,a),29,102,cream)
        led.shell(rect(u,v,.43,1.95,a),31,101,0xb3ebfc)
      }
    }
    stone.block(rect(cx,cz,41,35,a),100,102,champagne,steel)
    for(let i of [-1,1])stone.block(rect(cx+i*11,cz-i*7,8,28,a),102,h-1,0xc4b8a7,cream)
    led.block(rect(cx,cz,39,34,a),h-1,h,amber,steel,true)
    for(let i=0;i<5;i++)stone.block(rect(-298,1280+i*5.4,10,4,.074),29,31,0x8c9393,0xd0d4cb)
    const canopy=ellipse(-236,1334,48,14,a)
    pane.shell(canopy,0,11,0x87bdc7);stone.cap(canopy,11,0xa2c6c8);trim(canopy,11.1,1)
  }
}
