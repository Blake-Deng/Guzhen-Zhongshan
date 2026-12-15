// Metres along the mall frontage (u) and out into the forecourt (v).
// Both the exported shop geometry and the browser lettering use these bays.
import {rect,ellipse} from './model.js'
const {cos,sin,PI}=Math
export const trade='世贸新天地',star='星光联盟'
export const catalog=[
  ['现代照明','MODERN LIGHTING','#273a44','#ffe8bb'],
  ['水晶灯饰','CRYSTAL LIGHTS','#723e32','#fbe6c3'],
  ['智能灯光','SMART LIGHTING','#e7e8df','#223a40'],
  ['艺术吊灯','PENDANT LIGHTS','#323138','#fff4dd'],
  ['全屋灯饰','HOME LIGHTING','#ccbea2','#32231e'],
  ['中式灯饰','ORIENTAL LIGHTS','#74291e','#fff0c8'],
  ['商业照明','COMMERCIAL LIGHTS','#182d41','#d7f5ff'],
  ['庭院灯饰','OUTDOOR LIGHTS','#244b42','#ffecc6'],
  ['灯光设计','LIGHTING DESIGN','#f0ebdf','#333337'],
  ['家居照明','INTERIOR LIGHTS','#41342d','#f4d6ab'],
  ['麦当劳','McDonald’s','#8a2319','#ffdd81'],
  ['星光联盟  西门','WEST ENTRANCE','#1e3544','#fff4d9'],
  ['世贸新天地','SHIMAO PLAZA','#53332a','#ffe2ae'],
  ['星光联盟  南门','SOUTH ENTRANCE','#1e3544','#fff4d9'],
  ['光影展厅','LIGHT GALLERY','#484642','#faf3de'],
  ['灯饰体验馆','LIGHTING SHOWROOM','#c9ad82','#252624']
]
export const streetPosts=[[-47.35,195,.086],[-71,76,PI+.086]]
export const bays=[]
function row(name,x,z,angle,w,ids){
  const c=cos(angle),s=sin(angle)
  ids.forEach((id,i)=>{
    const u=w*(i-(ids.length-1)/2)
    bays.push({name,x:x+c*u,z:z-s*u,c,s,angle,w,id})
  })
}
const a=.084
// Tangent lines of the three visible outside faces of the rounded plan.
export const westFace={x:82.3-79.5*cos(a),z:93.75-79.5*sin(a),angle:-PI/2-a,c:-sin(a),s:-cos(a)}
row(star,westFace.x,westFace.z,westFace.angle,12,
    [6,7,1,0,3,4,11,11,11,9,5,8,3,2,14])
row(star,82.3-102.5*sin(a),93.75+102.5*cos(a),-a,12.5,
    [9,1,6,7,2,13,13,8,0,3,4])
row(star,82.3-74.5*cos(a)-97.5*sin(a),93.75-74.5*sin(a)+97.5*cos(a),-PI/4-a,13.9,[15])
// Street-facing edges of the two blocks and the lane between them.
function edge(x,z,X,Z,ids){
  row(trade,(x+X)/2,(z+Z)/2,Math.atan2(z-Z,X-x),Math.hypot(X-x,Z-z)/ids.length,ids)
}
edge(-92,118,-91,56,[5,8,12,12,2,1])
edge(-100,157,-92,118,[7,4,0,9])
edge(-191,150,-100,157,[9,1,2,10,10,10,5,3,6])
edge(-111,316,-102,187,[4,6,2,1,5,7,9,14,3,0,8,4])
edge(-102,187,-193,181,[2,3,14,8,0,9,4,5,1])
// [mall, tangent endpoints, elevation, title width, window sequence].
// Read clockwise outline segments in the same axes as the base plans.
// Do not block the recessed entries on Times Square and Yinquan Plaza.
export const fronts=[
  ['时代广场',-404,406.8,-465,383.5,12,27,[6,0,1,8,4]],
  ['银泉广场',-605,465.5,-550,483.4,11,26,[8,2,5,7]],
  ['华丰汇',-396,1360.8,-282,1371.3,12,34,[6,1,4,8,3,0,5,9]],
  ['华艺广场',-173,1731.5,-91,1763.5,8.3,32,[0,5,6,3,9,1]],
  ['光立方',-88,1053,-80,951,12,29,[5,9,2,4,3,6,0]],
  ['古镇灯饰大厦',-5,279.8,114,291.2,12.8,36,[9,7,6,5,8,1,4,0]],
  ['大信新都汇',1574,-2421.6,1665,-2448.8,11.5,41,[]],
  ['海都广场',-907,-4746,-950,-4833,11.5,30,[]],
  ['海都广场',-935,-4710,-908,-4726.7,10,22,[]],
  ['益华百货',-135.5,624,-131.2,571,13.5,26,[]],
  ['古镇国贸酒店',-303,523.3,-264,527,9.5,28,[]],
  ['万维广场',1525.1,992,1519.9,1057,13,26,[1,4,9,6,2]],
  ['惠宜美购物广场',-795,389,-762,307,9.6,34,[]],
  ['名古汇',-1175,-110.3,-1129,-66.2,8,23,[]],
  ['古四市场',-1468,-5.2,-1398,36.8,7.5,21,[]],
  ['灯都古镇会议展览中心',2285,1145.7,2416,1156.3,10.5,54,[]],
  ['万腾灯博',1288,1963,1204,2132,13,28,[8,3,0,14,7,2,6,5,4,9,1,15]]
].map(([name,x,z,X,Z,y,width,ids])=>{
  const angle=Math.atan2(z-Z,X-x),w=Math.hypot(X-x,Z-z)
  const b={name,x:(x+X)*.5,z:(z+Z)*.5,angle,w,y,width,c:cos(angle),s:sin(angle)}
  if(ids.length)row(name,b.x,b.z,angle,w/ids.length,ids)
  return b
})
function entrances(batch){
  for(const b of fronts){
    const {name,width,w,angle,y}=b
    const m=batch(name),led=batch(name,'light'),windows=batch(name,'glass')
    const apron=batch('商街 · 门前铺地','paving')
    apron.cap(rect(...origin(b,0,5.1),w+2,12.8,-angle),.56,0xbdb5a5)
    const box=(u,v,l,d)=>rect(...origin(b,u,v),l,d,-angle)
    m.block(box(0,1.43,width+.71,2.8),y-2.03,y+2.03,0x384651,0xa5a796,true)
    for(const s of [-1,1])led.block(box(0,2.82,width+.67,.15),y+s*1.93-.044,y+s*1.93+.044,0xffdc9d)
    if(name==='万腾灯博'){
      // Folded returns stand proud of the bronze ribbons, leaving the
      // retail glazing, title and vertical circulation bays unobstructed.
      const stone=0xb7966e,trim=0x4b4945
      for(const [lo,hi] of [[8.1,16.1],[20.1,28.1],[31.1,39.1]]){
        for(let j=-31;j<=31;j++){
          const u=j*2.98
          if(lo<16&&Math.abs(u)<16)continue
          const projection=j%4===0?1.48:1.23
          m.block(box(u,.56,.18,projection),lo,hi,j%4===0?stone:trim)
          if(j%4===0)led.block(box(u,1.32,.073,.084),lo+.42,hi-.42,0xffd7a0)
        }
        for(let j=1;j<=5;j++)m.shell(box(0,.62,w,.89),lo+1.29*j,lo+1.29*j+.067,0x85583c)
      }
      for(const sign of [-1,1]){
        const u=sign*16.3
        windows.shell(box(u,.8,2.5,1.99),7,39.7,0x598697)
        for(const t of [-1,1])m.block(box(u+1.3*t,1.8,.26,.74),7,39.85,stone)
        led.block(box(u,1.855,.085,.18),7.3,39.4,0xffcf77)
        m.block(box(sign*13.5,6.35,.47,.47),.55,6.68,trim)
        led.block(box(sign*13.5,6.61,.105,.06),.8,5.91,0xffedc3)
      }
      m.block(box(0,4.14,32,6.9),6.52,7.14,trim,0x87a6aa,true)
      for(let i=-7;i<=7;i++){
        m.block(box(i*2,4.15,.14,6.93),6.34,6.53,stone)
        led.block(box(i*2+.7,4.15,.09,6.33),6.43,6.52,0xffeac8)
      }
      led.block(box(0,7.59,32.04,.1),6.61,6.75,0xffd28b)
    }
    if(['海都广场','大信新都汇','惠宜美购物广场','古镇国贸酒店','益华百货','名古汇','古四市场','灯都古镇会议展览中心'].includes(name)){
      // Projecting entrance porch, metal sash, inset double doors.
      const length=Math.min(w-.8,72),n=Math.floor(length/4.4)
      windows.shell(box(0,1.11,length,1.7),.3,5.6,0x7f999e)
      m.block(box(0,1.54,length,3.12),5.35,5.79,0x6a6055,0xb5afa0,true)
      led.shell(box(0,1.54,length+.05,3.2),5.46,5.57,0xffc679)
      for(let i=0;i<=n;i++){
        const u=length*(i/n-.5)
        m.block(box(u,2.04,.22,.39),.25,5.45,0x58595b)
        if(i%3===0)led.block(box(u,2.24,.07,.08),.96,4.81,0xffcf81)
        else m.shell(box(u-.5*length/n,2,.083,.18),.32,4.4,0xbb925d)
      }
      m.block(box(0,2.015,length,.13),3.61,3.77,0x323e46)
      m.cap(box(0,1.56,length,3.25),.57,0xc0b9ab)
    }
  }
}
export function origin(b,u,v){
  return [b.x+b.c*u+b.s*v,b.z-b.s*u+b.c*v]
}
// A group of faceted drops on a brass fitting for the pendant showroom.
function chandelier(b,u,v,base,solid,lamp){
  const pt=origin(b,u,v)
  solid.block(ellipse(...pt,1.17,1.17,0,20),4.2,4.32,0xb08146,0xb08146,true)
  for(let k=0;k<14;k++){
    const t=k*2.4,r=.136*Math.sqrt(k)
    const [x,z]=origin(b,u+r*cos(t),v+r*sin(t))
    const y=base+k*.082+.14*sin(k*.93),brass=0xd6af6c
    solid.shell(ellipse(x,z,.022,.022,0,5),y+.12,4.22,brass)
    lamp.block(ellipse(x,z,.092,.092,0,7),y+.1,y+.21,brass)
    const start=lamp.pos.length/3
    const tones=[0xffd791,0xfff9df,0xffe9c6,0xe9a561]
    for(let j=0;j<8;j++){
      const a=j*PI*.25,c=cos(a),s=sin(a)
      lamp.v(x+c*.059,y+.1,z+s*.059,.8*c,.6,.8*s,tones[(j+k)%4])
      lamp.v(x+c*.125,y-.038,z+s*.125,c,0,s,tones[(j+k+1)%4])
      lamp.v(x,y-.23,z,.8*c,-.6,.8*s,tones[(2*j+k)%4])
      const i=start+j*3,n=start+(j+1)%8*3
      lamp.ind.push(i,n,i+1,n,n+1,i+1,i+1,n+1,i+2)
    }
  }
}
function forecourt(batch){
  const stone=batch('星光联盟 · 入口设施'),led=batch('星光联盟 · 入口设施','display')
  const shrubs=batch('星光联盟 · 入口设施','tree')
  for(const z of [18,42,69,108,138,163,191]){
    const x=-19.5-.086*z
    const box=(dx,dz,w,h)=>rect(x+dx-.086*dz,z+dz+.086*dx,w,h,.086)
    // Planters with a wood seat along the footway, clear of the drop-off.
    stone.block(box(0,0,1.78,5.6),.58,1.14,0x736f68,0xbcada2)
    stone.block(box(0,0,1.9,5.7),1.14,1.23,0xdbcebd)
    stone.cap(box(0,0,1.68,5.42),1.24,0x635040)
    for(let i=-5;i<=5;i++){
      const t=i*.455,offset=.28*cos(i*2.45)
      shrubs.block(ellipse(x+offset-t*.086,z+t,1.12,.83,i*.26,7),1.23,1.63+.23*sin(i+z),0x47623d,0x76935b)
    }
    for(const side of [-1,1]){
      stone.block(box(side*1.05,0,.41,4.25),.65,.92,0x313337)
      for(const dx of [.91,1.12,1.33])
        stone.block(box(side*dx,0,.184,4.35),.92,1.02,0x965538,0xb47951)
      led.block(box(side*1.26,0,.04,4.05),.815,.854,0xffdfa7)
    }
  }
  for(let z=6;z<194;z+=3.35){
    if((z>69&&z<104)||Math.abs(z-140)<5)continue
    const x=-25.7-.086*z
    stone.block(ellipse(x,z,.22,.22,0,8),.58,1.37,0x424c50)
    led.shell(ellipse(x,z,.225,.225,0,8),1.2,1.27,0xffd996)
  }
}
// A small amount of light scatters around each west-facing pendant.
// Store the actual centres for a single additive batch in the web viewer.
export const pendantPoints=[]
export function showrooms(batch){
  pendantPoints.length=0
  entrances(batch)
  forecourt(batch)
  const plaza=batch('星光联盟 · 广场','paving'),posts=batch('中兴大道 · 路牌')
  plaza.cap([[-26.5,-30,181,-12,160,229,-48,211]],.58,0xc7bfb1)
  plaza.cap([[-99,35,-60,38,-83,319,-128,316]],.58,0xb2a796)
  for(const [x,z,a] of streetPosts){
    posts.block(ellipse(x,z,.38,.38,0,8),.78,1.32,0x485969)
    posts.block(ellipse(x,z,.14,.14,0,8),1.32,4.01,0x849499)
    posts.block(rect(x,z,4.05,.15,-a),3.54,4.68,0x4b6372)
  }
  const trim=0x3b4245,brass=0xc49d64
  for(const [i,b] of bays.entries()){
    const {name,w,angle,id}=b
    const structure=batch(name),lamp=batch(name,'display'),window=batch(name,'shopGlass'),wall=batch(name,'backdrop')
    const box=(u,v,W,D,lo,hi,col,m=structure)=>m.block(rect(...origin(b,u,v),W,D,-angle),lo,hi,col,col,true)
    const warm=[0xffefbf,0xffda8f,0xe6f7ff,0xfff6d7][id%4],stone=[0xc4b49c,0x716455,0xc0bfb5,0x606669][id%4]
    const entry=id>=11&&id<=13,lining=[0x776450,0x564339,0x364552,0x5a574d][id%4]
    // Recessed display, metal transoms and a projecting backlit fascia.
    box(0,1.98,w,3.55,.25,.68,0xb4afa3)
    box(0,.78,w,.22,.65,4.63,lining,wall)
    // Shadow gap around a recessed door, with a lit threshold.
    box(0,.93,1.94,.08,.68,3.6,0x282b33)
    box(0,1,1.82,.09,.69,3.53,0x4e565e,wall)
    box(0,1.06,.074,.09,.68,3.5,brass)
    box(0,2.99,2,.08,.68,.72,brass)
    box(0,1.95,w,2.66,4.34,4.52,0x8d8577)
    box(0,1.98,w,2.88,4.52,5.93,trim)
    box(0,2.05,w,3.31,5.91,6.07,stone)
    box(0,3.42,w,.48,4.32,4.5,trim)
    box(0,3.66,w-.12,.04,4.34,4.401,warm,lamp)
    box(0,2.68,w-.4,.07,4.27,4.34,warm,lamp)
    for(const side of [-1,1]){
      box(side*(w*.5-.13),2.12,.26,2.59,.67,5.94,stone)
      box(side*(w*.5-.23),3.45,.074,.08,.72,4.31,brass)
    }
    const gap=entry?3.35:2.08
    for(const side of [-1,1]){
      const span=(w-.58-gap)/2,u=side*(gap+span)/2
      box(u,2.08,span,1.89,.68,.92,trim)
      box(u,2.08,span,1.89,.92,1.02,stone,wall)
      box(u,2.99,span-.12,.08,.93,.972,warm,lamp)
      for(const k of [-1,1])box(u+k*span*.455,1,.06,.11,1.06,4.23,brass)
      if(!entry&&id!==10){
        box(u,1.38,span*.65,.12,1.08,1.64,stone,wall)
        box(u,1.5,span*.68,.32,1.61,1.68,brass)
        box(u,1.55,span*.65,.22,1.58,1.617,warm,lamp)
      }
      for(const d of [-1,0,1])box(u+d*span*.5,3.11,.077,.12,.7,4.34,trim)
      box(side*gap*.062,3.22,.042,.08,1.49,2.28,brass)
      box(side*.50*gap,3.13,.09,.15,.68,3.69,brass)
      if(entry||id===10){
        box(u,.94,span*.9,.06,1.12,3.95,0x243540)
        box(u,1,span*.81,.05,1.22,3.81,0x6893a6,lamp)
        for(let j=-1;j<=1;j++)box(u+j*.26*span,1.06,.07,.04,1.22,3.81,warm,lamp)
        continue
      }
      // Hanging clusters of glass globes, linear pendants and pleated shades.
      if(id===3&&side===1){
        chandelier(b,u,2.04,2.22,structure,lamp)
        if(name===star&&b.s<-.99){
          for(let k=0;k<14;k++){
            const r=.136*Math.sqrt(k),a=k*2.4
            const [x,z]=origin(b,u+r*cos(a),2.19+r*sin(a))
            pendantPoints.push(x,2.18+k*.082+.14*sin(k*.93),z)
          }
        }
        box(u,1.07,span*.95,.15,1.11,1.15,warm,lamp)
        continue
      }
      const design=(id+(side===1?1:0))%3
      for(let j=-1;j<=1;j++){
        const U=u+j*span*.255,V=2.01+(j===0?.19:0)
        const h=2.28+Math.abs(j)*.32+(i*5+id+j+3)%4*.14
        const pt=origin(b,U,V)
        if(name===star&&b.s<-.99){
          const [x,z]=origin(b,U,V+.26)
          pendantPoints.push(x,h,z)
        }
        box(U,V,.038,.038,h,4.34,brass,wall)
        box(U,V,.18,.18,4.26,4.34,brass)
        if(design===0){
          box(U,V,.52,.17,h+.08,h+.17,brass,wall)
          box(U,V,.25,.08,h+.16,h+.33,brass,wall)
          box(U,V,.63,.17,h,h+.08,warm,lamp)
          box(U,V,.08,.11,h-.3,h,brass,wall)
          box(U,V,.42,.16,h-.39,h-.3,warm,lamp)
        }else if(design===1){
          lamp.block(ellipse(...pt,.47,.47,0,8),h-.2,h+.16,warm,warm,true)
          structure.block(ellipse(...pt,.57,.57,0,8),h+.14,h+.26,brass)
        }else{
          box(U,V,.32,.32,h-.09,h+.14,0xf4fbff,lamp)
          for(const d of [-1,1])box(U+d*.22,V,.038,.32,h-.17,h+.26,brass,wall)
          box(U,V,.45,.32,h-.2,h-.16,brass,wall)
          box(U,V,.12,.13,h+.11,h+.31,brass)
        }
      }
      box(u,1.07,span*.95,.15,1.11,1.15,warm,lamp)
    }
    box(0,3.14,w-.46,.13,3.54,3.64,trim)
    box(0,3.14,.056,.12,.68,3.58,trim)
    // One thin pane, with no overlapping transparent back faces.
    window.shell([origin(b,-w*.48,3.06).concat(origin(b,w*.48,3.06),origin(b,w*.48,3.08),origin(b,-w*.48,3.08))],.72,4.34,0x72a5b1)
  }
}
