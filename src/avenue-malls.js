// Street elevations. The folds and colours interpret the exhibition report
// photos (see SOURCES.md). Ground-level shops and sign artwork are separate.
import {rect,ellipse} from './model.js'
const {PI,sin,cos,hypot,atan2}=Math
const pewter=0x8394a0,porcelain=0xe1e5e3,ink=0x233340,brass=0xc6a16e
const amber=0xffd892,blue=0xc4ebff

// x along the face, z positive toward the street.
function axes(x,z,a){
  const c=cos(a),s=sin(a)
  const point=(u,v)=>[x+u*c-v*s,z+u*s+v*c]
  const box=(u,v,w,d,r=0)=>rect(...point(u,v),w,d,a,r)
  box.point=point
  return box
}

// Artwork sits at z=0, slightly proud of the inset dark case. A reveal
// around it catches the light without obscuring the printed area.
function frame(solid,light,box,y,w,h){
  const rail=h>5?.32:.19
  const low=y-h/2,high=y+h/2
  solid.block(box(0,-.92,w+rail*4,1.64),low-rail*2,high+rail*2,ink,pewter,true)
  for(let sign of [-1,1]){
    solid.block(box(sign*(w/2+rail),-.18,rail,.56),low-rail,high+rail,pewter)
    light.block(box(0,-.14,w+rail*2,.49),y+sign*(h/2+rail)-.06,y+sign*(h/2+rail)+.06,amber)
  }
}

function starAlliance([x,z],batch){
  const id='星光联盟',metal=batch(id),pane=batch(id,'glass')
  const glow=batch(id,'light'),ice=batch(id,'ice')
  const a=.084,site=axes(x,z,a)
  const perimeter=off=>rect(x,z,159+off*2,205+off*2,a,10+off*.56,1)
  // Double-height lobby. The projecting dark soffit gives the glass above
  // a distinct lower edge and shelters the west entrance.
  pane.shell(perimeter(1.42),6.02,12.55,0x71909a,.52)
  metal.block(perimeter(2.53),12.48,13.45,ink,pewter,true)
  glow.shell(perimeter(2.56),12.64,12.82,amber)
  pane.shell(perimeter(1.62),13.39,62.83,0xc4d9e3,.72)
  metal.block(perimeter(1.91),62.8,64.25,0xb0bcc0,porcelain)
  ice.shell(perimeter(1.95),63.75,64.02,blue)
  for(const sign of [-1,1]){
    // The four broad sides carry narrow silver flutes with a recessed
    // cooler strip at every fifth joint. The geometry casts real shadows.
    const west=axes(...site.point(sign*79.5,0),a-sign*PI/2)
    const end=axes(...site.point(0,sign*102.5),a+(sign===1?0:PI))
    for(const [box,n] of [[west,30],[end,22]]){
      for(let i=-n;i<=n;i++){
        const u=i*3
        const deep=i%5===0
        const reach=deep?2.8:2.41
        // Triangular folded aluminium blades alternate broad and narrow
        // reflections depending on direction of travel down the avenue.
        const fin=[[...box.point(u-.49,1.55),...box.point(u+.43,1.55),...box.point(u+.23,reach)]]
        metal.block(fin,13.42,62.98,deep?0x768894:porcelain,pewter,true)
        if(deep){
          ice.block(box(u+.21,reach,.14,.16),13.7,62.78,blue)
          metal.block(box(u-1.5,1.68,.22,.3),13.53,62.86,ink)
        }
        if(i%2===0){
          metal.block(box(u,1.42,.49,1.25),6.03,12.49,0x7e8585)
          glow.block(box(u,2.09,.14,.14),6.38,11.98,amber)
        }
      }
      metal.block(box(0,1.56,6*n+2,1.25),6.07,6.44,ink,pewter,true)
    }
  }
  // Four mitred corners. A smooth glass return bridges the pleated sides.
  for(let sx of [-1,1])for(let sz of [-1,1]){
    const corner=axes(...site.point(74.5*sx,97.5*sz),a+atan2(-sx,sz))
    for(let u=-7.5;u<=7.5;u+=2.5){
      metal.block(corner(u,1.93,.32,.6),13.46,62.88,0xb8c7cc)
      if(Math.abs(u)===7.5)ice.block(corner(u,2.3,.13,.18),13.6,62.76,blue)
    }
  }
  // West canopy. Linear downlights alternate with ribs under the fascia.
  const entry=axes(...site.point(-79.5,0),PI/2+a)
  metal.block(entry(0,4.65,43.6,7.9,.65),7.15,8.25,ink,0x778992,true)
  metal.block(entry(0,4.8,43.2,7.1,.55),8.25,8.4,pewter)
  glow.shell(entry(0,4.65,43.68,7.98,.65),7.43,7.62,amber)
  for(let j=-10;j<=10;j++){
    metal.block(entry(j*2,5,.18,6.35),6.95,7.16,0x4d5358,ink,true)
    if(j%2===0)glow.block(entry(j*2+.75,5,.17,5.95),7.04,7.14,amber,amber,true)
  }
  const westSign=axes(...site.point(-83.1,0),a+PI/2)
  frame(metal,glow,westSign,56,54,8)
  frame(metal,glow,westSign,10.55,37,3.7)
  frame(metal,ice,axes(...site.point(-83.1,58),a+PI/2),19,32,10)
  frame(metal,ice,axes(...site.point(-77,100),a+PI/4),19,17,10)
}

function shimao(d,batch){
  const id='世贸新天地',m=batch(id),glow=batch(id,'light'),glass=batch(id,'glass')
  const sand=0xd0b290,ivory=0xf0e2c8,walnut=0x704e40
  // The eastern arcade breaks at a side street. Each section follows its
  // own survey bearing. Front panels sit clear of the existing pilasters.
  for(const [x,z,X,Z] of [[-91,56,-92,118],[-92,118,-100,157],[-102,187,-111,316]]){
    const len=hypot(X-x,Z-z),n=Math.round(len/6)
    const bay=axes((x+X)/2,(z+Z)/2,atan2(z-Z,x-X))
    const front=(v,w)=>bay(0,v,len,w)
    m.block(front(.63,1.76),6.04,6.46,walnut,sand,true)
    glow.shell(front(.66,1.86),6.12,6.23,amber)
    glass.shell(front(.39,.74),6.45,9.94,0x77a6a7,.68)
    m.block(front(.59,1.93),9.9,10.44,sand,ivory,true)
    m.block(front(1.03,1.3),10.44,10.63,walnut)
    glow.shell(front(.71,1.78),10.01,10.16,amber)
    for(let j=0;j<n;j++){
      const u=len*((j+.5)/n-.5)
      if(z!==56||Math.abs(u)>13.5){
        m.block(bay(u,.96,.5,1),6.4,9.92,ivory)
        m.block(bay(u,1.46,.29,.19),6.93,9.28,walnut)
        glow.block(bay(u,1.6,.12,.14),7.25,9,amber)
      }
      // Tinted balustrade, balusters and flower troughs at terrace level.
      m.block(bay(u,.93,len/n-.06,.13),10.65,11.37,0x718e8b)
      m.block(bay(u,1,len/n-.04,.16),11.38,11.5,walnut)
      if(j%3!==1){
        m.block(bay(u,.12,3.9,.94),10.44,11.03,0x9a6849)
        m.block(bay(u,.12,3.7,.81,.38),11.03,11.76,j%2?0x547554:0x71864f)
      }
    }
  }
  frame(m,glow,axes(-90,87,Math.atan(1/62)-PI/2),8.48,25,2.65)

  // Extended balconies on the longest east-facing walls. Keep the original
  // apartment plans, roof profiles and bay setbacks from retail.js.
  for(const [i,top] of [[398,44],[399,44],[400,46],[403,48],[404,48],[406,43]]){
    const r=d.build[i][2][0]
    let best=0,edge
    for(let j=r.length-2,k=0;k<r.length;j=k,k+=2){
      const x=r[j],z=r[j+1],X=r[k],Z=r[k+1]
      const length=hypot(x-X,z-Z)
      if(Math.abs(Z-z)<5||Math.abs(X-x)>Math.abs(Z-z)*.46)continue
      const rank=length+.95*((x+X)*.5+200)
      if(rank>best){
        best=rank
        edge=[axes((x+X)/2,(z+Z)/2,atan2(z-Z,x-X)+(Z<z?PI:0)),length]
      }
    }
    if(!edge)continue
    const [bay,len]=edge,w=len-.85
    const floors=Math.round((top-10)/3.6)
    for(let j=1;j<floors;j++){
      const y=10+j*(top-10)/floors
      m.block(bay(0,.68,w,1.69),y,y+.31,ivory,sand,true)
      m.block(bay(0,1.46,w-.18,.14),y+.31,y+1.24,0x809d9e)
      m.block(bay(0,1.47,w,.17),y+1.24,y+1.34,walnut)
    }
    const count=Math.ceil(w/5)
    for(let n=0;n<=count;n++){
      m.block(bay((w-.24)*(n/count-.5),.69,.27,1.61),11.55,top-.52,sand)
    }
    m.block(bay(0,.78,w+.3,1.84),top-.58,top-.1,0x996048,sand,true)
  }
  // Cylindrical entrance lantern over the southern corner of the gallery.
  const ring=(diameter)=>ellipse(-125,305,diameter,diameter,0,36)
  m.block(ring(25),14,14.61,walnut,brass,true)
  glow.shell(ring(25.16),14.12,14.3,amber)
  for(let i=0;i<22;i++){
    const a=2*PI*i/22
    m.block(rect(-125+11.5*cos(a),305+11.5*sin(a),.46,.26,a),10.01,14.12,brass)
  }
}

function huayi([x,z],batch){
  // Layered brushed metal returns run around the four rounded corners.
  // Leave the east-facing nameplate at 34–40 m proud of the wall.
  const id='华艺广场',metal=batch(id),glow=batch(id,'light')
  const a=.366,plan=axes(x,z,a)
  const belt=r=>rect(...plan.point(0,2),185+2*r,168+2*r,a,25+r,7)
  for(const y of [12,24,45]){
    metal.shell(belt(.21),y+.02,y+4.98,0x909aa0)
    for(let j=1;j<8;j++){
      const h=y+j*.61
      metal.shell(belt(.3),h,h+.12,j%2?0x5f707b:0xc3c5c2)
    }
    metal.block(belt(.6),y-.25,y+.13,0x465765,0xbfc6c6,true)
    glow.shell(belt(.64),y-.16,y-.01,amber)
  }
  // Street-facing glazing with bronze fins set back from the outer trim.
  for(const sign of [-1,1]){
    const wall=axes(...plan.point(sign*91.5,2),a-sign*PI/2)
    for(let i=-11;i<=11;i++){
      for(const [lo,hi] of [[9.08,11.8],[17.14,23.76],[29.1,33.96],[39.9,44.76]]){
        metal.block(wall(5*i,.34,.34,.85),lo,hi,0x867667)
      }
    }
  }
}

export function avenueMalls(d,batch){
  if(d.landmarks['星光联盟'])starAlliance(d.landmarks['星光联盟'],batch)
  shimao(d,batch)
  if(d.landmarks['华艺广场'])huayi(d.landmarks['华艺广场'],batch)
}
