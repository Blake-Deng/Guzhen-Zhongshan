// [east, south, top of model, first available time slice]. Dates describe
// the represented structure, not the opening or closing date of a tenant.
import {rect,ellipse,scale} from './model.js'
export const shops={
  '海都广场':[-951,-4738,59,2020],
  '益华百货':[-175,590,48,2015],
  '古镇国贸酒店':[-282,510,79,2015],
  '世贸新天地':[-136,211,52,2020],
  '万维广场':[1532,1028,32,2020],
  '惠宜美购物广场':[-820,352,69,2020],
  '名古汇':[-1132,-108,16,2020],
  '古四市场':[-1430,-11,15,2015]
}
// Stable indices in data/model.json. Use these plans for the new shells but
// suppress their old extrusions in the neighbourhood mesh, in all years.
const shimao=[398,399,400,401,402,403,404,405,406,407]
export const replaced=[424,7,8,...shimao,4531,4532,3424,3425,3427,3428,3429,12,74,98]

const cream=0xeee4d0,stone=0xd1bda5,bronze=0x9e7651,graphite=0x455967
const amber=0xffc77c,white=0xe8efee,tile=0xbe6341,slate=0x44535b
function local(x,z,angle){
  const c=Math.cos(angle),s=Math.sin(angle)
  return (u,v,w,l,r=0,offset=0)=>rect(x+c*u-s*v,z+s*u+c*v,w,l,angle+offset,r,2)
}
function centre([a]){
  let x=0,z=0
  for(let i=0;i<a.length;i+=2){x+=a[i];z+=a[i+1]}
  return [2*x/a.length,2*z/a.length]
}
export function retail(d,batch){
  for(const [name,[,,height,year]] of Object.entries(shops)){
    if(d.year && d.year<year)continue
    const cl=batch(name),glass=batch(name,'glass'),led=batch(name,'light')
    const plan=i=>d.build[i][2]
    const grow=(p,r)=>scale(p,...centre(p),r)
    const rim=(p,y,t=.35,c=amber)=>led.shell(grow(p,1.003),y,y+t,c)
    function band(p,y,t,c,r=1.012){
      cl.block(grow(p,r),y,y+t,c,c,true)
    }
    function piers([a],lo,hi,spacing,w,c){
      for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
        const dx=a[i]-a[j],dz=a[i+1]-a[j+1],rot=Math.atan2(dz,dx)
        const n=Math.max(1,Math.round(Math.hypot(dx,dz)/spacing))
        for(let k=0;k<n;k++){
          cl.block(rect(a[j]+dx*k/n,a[j+1]+dz*k/n,w,.84,rot),lo,hi,c)
        }
      }
    }
    function store(p,h,tint,facade,spacing=7){
      glass.shell(p,0,h,tint,.62)
      cl.cap(p,h,0xb2b6b3)
      piers(p,0,h,spacing,1.1,facade)
      for(let y=4.65;y<h-2;y+=4.8)band(p,y,1.25,facade)
      band(p,h-1.45,1.6,facade)
      rim(grow(p,1.013),h-.47,.38)
    }
    function wing(p,lo,hi,c,trim=cream){
      batch(name,'wall').shell(p,lo,hi,c,.72)
      cl.cap(p,hi,0xbfc5c2)
      band(p,hi-1.2,1.28,trim,1.018)
      rim(grow(p,1.019),hi-.28,.31)
    }
    // Illuminated aluminium fascia, projecting entrance, paired outer posts.
    function portico(box,x,z,w,l,h){
      const p=box(x,z,w,l,.6)
      cl.block(p,h,h+.64,graphite,0x97bcc4,true)
      rim(p,h+.08,.3,0xffe1a7)
      for(const sign of [-1,1])cl.block(box(x+sign*(w/2-1),z,.65,.65),0,h,stone)
    }
    function rooflight(box,u,v,w,l,y,c){
      cl.block(box(u,v,w,l),y,y+.85,slate,c)
      const n=Math.ceil(w/4.5)
      for(let k=0;k<=n;k++)cl.block(box(u+w*(k/n-.5),v,.36,l),y+.85,y+1.2,white)
      cl.block(box(u,v,w,.35),y+.85,y+1.2,white)
    }
    if(name==='海都广场'){
      // Long diagonal podium, gridded rooftop arrays to the north, a
      // chamfered south-east entrance and a small tower facing the square.
      const box=local(-960,-4772,-.515)
      store(plan(424),22,0x82adb5,0xcab19b)
      for(const u of [-22,16])rooflight(box,u,-29,32,43,22,0x405361)
      cl.block(box(0,-23,10,18),22,25,cream,stone)
      const g=box(-7,35,27,24,2,.76)
      glass.shell(g,22,56,0x819fa5)
      cl.cap(g,56,graphite)
      piers(g,22,56,5.9,1.1,cream)
      for(let j=0;j<9;j++)band(g,25+j*3.71,.64,stone,1.03)
      rim(grow(g,1.032),55.1,.46)
      cl.block(box(-7,35,19,16,1.4,.76),56,height,stone,cream)
      const corner=box(19,41,24,29,5)
      glass.shell(corner,22,28,0xaac6c8)
      cl.cap(corner,28,slate)
      rim(corner,27.35)
      portico(box,7,66.6,24,4.2,5)
    }else if(name==='益华百货'){
      // Split the street level at the mapped service drive. The shops and
      // roof decks continue above it with a six-metre clearance.
      const p=plan(7),box=local(-224,586,.094)
      const west=[[-319,627,-211,637,-203,537,-307,527]]
      const east=[[-203,638,-161,642,-145,637,-138,627,-133,563,-135,552,-143,544,-194,539]]
      for(const part of [west,east]){
        glass.shell(part,0,6,0x7797a5)
        piers(part,0,6,6.5,1,cream)
      }
      glass.shell(p,6,21,0x92b0b9)
      cl.cap(p,6,graphite,true)
      cl.cap(p,21,stone)
      piers(p,6,21,9,1.6,cream)
      for(const y of [6,11,16,20])band(p,y,1.46,0xd6c1a4)
      rim(grow(p,1.013),20.7)
      // Open roof court with two long wings and an angled east end.
      const eastWing=box(56,0,37,80,8)
      wing(eastWing,21,43,0xe0cdb3)
      cl.block(box(56,0,24,34,7),43,height,0xb6a993,cream)
      wing(box(-70,0,21,84),21,35,0xd9c6af)
      wing(box(-11,-34,95,15),21,32,cream)
      cl.block(box(-12,2,80,49),21,21.4,slate,0x637178)
      for(let i=-47;i<=25;i+=6)for(const v of [-13,15]){
        cl.block(box(i,v,.3,13),21.4,21.55,cream)
      }
      cl.block(box(-13,36,77,17),21,21.6,stone,0x719893)
      cl.block(box(14,36,13,13),21.6,21.72,0x6aabba)
    }else if(name==='古镇国贸酒店'){
      const p=plan(8),box=local(-282,510,.089)
      store(p,13,0x71939f,bronze)
      const g=box(0,0,32,23,2)
      wing(g,13,75,0xe9d4b8)
      piers(g,13,75,6,1.12,0xc3a381)
      for(let y of [30,49,68])band(g,y,.8,stone,1.035)
      for(let side of [-1,1]){
        const spine=box(side*13,0,4,24.5)
        glass.shell(spine,13,76,0x779291)
        cl.cap(spine,76,cream)
        rim(spine,75.4)
      }
      cl.block(box(0,0,23,17),75,height,stone,cream)
      rim(box(0,0,23,17),height-.61)
    }else if(name==='世贸新天地'){
      // Two low retail galleries straddle the east-west lane. Upper floors
      // follow the mapped residential outlines and have terracotta caps.
      const north=[[-181,48,-191,150,-100,157,-92,118,-91,56]]
      const south=[[-193,181,-203,305,-169,307,-159,308,-122,322,-111,316,-102,187]]
      for(const q of [north,south])store(q,10,0x8c9e98,0xb78b70,6)
      for(const [j,i] of shimao.entries()){
        const p=plan(i),h=[44,44,46,46,44,48,48,45,43,43][j]
        const [x,z]=centre(p)
        wing(p,10,h,0xedcfac,0xf1dfc4)
        for(let y=18;y<h-3;y+=10)band(p,y,.64,0xac785b,1.025)
        const a=local(x,z,.08),long=i===403
        for(const s of [-1,1]){
          const u=long?0:s*6,v=long?s*12:0
          cl.block(a(u,v,8,8),h,h+1.75,cream)
          for(let k=0;k<3;k++)cl.block(a(u,v,10-2.4*k,10-2.4*k),h+1.75+.75*k,h+2.5+.75*k,tile)
        }
      }
      const gate=ellipse(-125,305,23,23,0,22)
      glass.shell(gate,10,14,0x859a9b)
      cl.cap(gate,14,bronze)
      rim(gate,13.4)
    }else if(name==='万维广场'){
      // Three long shop rows, a glazed spine on Tongxing Road, two alleys.
      const box=local(1532,1025,.082)
      const front=box(0,0,17.5,77,3)
      store(front,29,0x6f9aaa,0xbbb2a8)
      cl.block(box(0,0,12,45),29,height,graphite,stone)
      for(const i of [3424,3425,3427,3428,3429]){
        const p=plan(i),h=i===3429?15:i===3428?16:20
        store(p,h,0x829eab,0xc8c3b1,8)
        if(i===3424||i===3425){
          const [x,z]=centre(p),a=local(x,z,.085)
          rooflight(a,0,0,i===3424?42:33,10,h,0xd4e4e6)
        }
      }
      portico(local(1521,1028,.082+Math.PI/2),0,0,31,6,5)
    }else if(name==='惠宜美购物广场'){
      const box=local(-814,340,.37)
      // Set the east side back from the lane and leave the central garden open.
      const p=scale(plan(12),-814,340,.94)
      store(p,14,0x7397a1,0xbf9774)
      cl.block(box(0,1,36,43,2),14,14.3,stone,0x78905b)
      for(const s of [-1,1])wing(box(s*25,-14,14,60),14,55,0xe9d7ba)
      wing(box(0,-49,54,14),14,55,0xe8d9c2)
      const high=box(-3,39,61,18,1.3,-.077)
      wing(high,14,65,0xe3c8a2)
      piers(high,14,65,7,1,cream)
      for(const v of [26,40,54])band(high,v,.78,cream,1.04)
      for(const u of [-20,1,20]){
        cl.block(box(u,39,9,10,0,-.077),65,height,0x9a9489,cream)
      }
    }else if(name==='名古汇'){
      const box=local(-1132,-108,.78)
      store(plan(74),11,0x779aa8,0xc8b490)
      cl.block(box(-11,-15,41,19),11,height,0xbcbab5,white)
      cl.block(box(20,0,18,47),11,height,0xc9c1af,cream)
      rooflight(box,-12,9,25,16,11,0x84acb7)
      portico(box,-6,29,19,4.6,4.35)
    }else if(name==='古四市场'){
      const box=local(-1430,-11,.315)
      const p=scale(plan(98),-1430,-11,.942)
      store(p,10,0x78a5ab,0xe1d6bd,5.5)
      cl.block(box(18,12,45,30),10,13.2,0xc7b79e,0xe1d2bd)
      cl.block(box(-20,-26,24,37),10,12,stone,0x8cabae)
      for(const u of [4,32])cl.block(box(u,11,8,13),13.2,height,stone,white)
    }
  }
}
