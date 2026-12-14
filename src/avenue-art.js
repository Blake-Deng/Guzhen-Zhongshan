import * as T from 'three'
import {signPose,shopRows} from './neighbourhood.js'
import {bays,fronts,catalog,origin,streetPosts} from './showrooms.js'
const {PI,sin,cos}=Math
// All Chinese lettering and showroom advertising is typeset here, not
// downloaded as bitmaps. Use a shared atlas to keep draw calls low on mobile.
export function avenueArt(scene,d){
  const canvas=document.createElement('canvas')
  const W=canvas.width=2048,H=canvas.height=2048
  const c=canvas.getContext('2d'),pos=[],uv=[],ind=[]
  function place(tile,x,y,z,w,h,a){
    const [left,top,width,height]=tile,i=pos.length/3
    for(const [s,t] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(x+cos(a)*(s-.5)*w,y+(t-.5)*h,z-sin(a)*(s-.5)*w)
      uv.push((left+2+s*(width-4))/W,1-(top+2+(1-t)*(height-4))/H)
    }
    ind.push(i,i+1,i+2,i,i+2,i+3)
  }
  function paint([x,y,w,h],draw){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
    c.textAlign='center';c.textBaseline='middle'
    draw(w,h);c.restore()
  }
  function text(label,x,y,px,color,width,weight=600,font='sans-serif'){
    c.fillStyle=color;c.font=weight+' '+px+'px '+font
    c.fillText(label,x,y,width)
  }
  function spaced(label,x,y,px,spread,color,font){
    Array.from(label).forEach((letter,i)=>text(letter,x+spread*(i-(label.length-1)/2),y,px,color,spread*.97,700,font))
  }
  function backdrop(w,h,base){
    c.fillStyle=base;c.fillRect(0,0,w,h)
    const gradient=c.createLinearGradient(0,0,0,h)
    gradient.addColorStop(0,'#0006');gradient.addColorStop(.36,'#ffffff04');gradient.addColorStop(1,'#0002')
    c.fillStyle=gradient;c.fillRect(0,0,w,h)
  }
  function wave(x,y,r,color,n){
    c.strokeStyle=color;c.lineWidth=2
    for(let i=0;i<n;i++){
      c.beginPath();c.ellipse(x,y,r*.32,r,i*PI/n,0,2*PI);c.stroke()
    }
  }
  function panel(id){
    const area=[id%2*1024,Math.floor(id/2)*122,1024,120]
    const [name,sub,bg,ink]=catalog[id]
    paint(area,(w,h)=>{
      backdrop(w,h,bg)
      c.shadowColor='#0007';c.shadowBlur=4;c.shadowOffsetY=2
      const split=id%3===1&&id!==10
      wave(split?149:190,60,36,ink,3+id%5)
      if(split){
        spaced(name,402,63,65,84,ink,'serif')
        text(sub,755,63,28,ink,284,500)
      }else{
        spaced(name,514,46,62,Math.min(92,497/name.length),ink,id%3?'sans-serif':'serif')
        text(sub,514,96,20,ink,410,500)
      }
      c.fillStyle=ink;c.globalAlpha=.7
      c.fillRect(814,58,111,1.8);c.fillRect(33,58,48,1.8)
    })
    return area
  }
  const tiles=catalog.map((_,i)=>panel(i))
  for(let i=0;i<bays.length;){
    const b=bays[i]
    let n=1
    while(bays[i+n]?.id===b.id&&bays[i+n].angle===b.angle)n++
    // One inscription spans a run of entrance bays. A long canopy still
    // uses letters at pedestrian scale.
    const [x,z]=origin(b,b.w*(n-1)/2,3.439)
    place(tiles[b.id],x,5.205,z,Math.min(b.w*n-.52,14),1.36,b.angle)
    i+=n
  }
  const title=(area,name,english,background)=>{
    paint(area,(w,h)=>{
      backdrop(w,h,background)
      c.shadowColor='#ffda8150';c.shadowBlur=8
      spaced(name,w*.5,h*.41,h*.55,Math.min((w*.76)/(name.length-1),h*1.1),'#fff3d4')
      text(english,w*.5,h*.822,h*.147,'#e9c58c',w*.72,600)
    })
    return area
  }
  const main=title([0,980,1024,152],'星光联盟','STAR ALLIANCE   /   GLOBAL BRAND LIGHTING CENTER','#142834')
  const shimao=title([1024,980,1024,152],'世贸新天地','SHIMAO  PLAZA    ·    世贸商业广场  1区','#4b3427')
  const door=title([0,1138,2048,198],'星光联盟全球品牌灯饰中心','STAR  ALLIANCE     ·     WEST  ENTRANCE','#203643')
  place(main,-.57,56,86.78,54,8,-PI/2-.084)
  place(door,-.57,10.55,86.78,37,3.7,-PI/2-.084)
  place(shimao,-89.78,8.48,87,25,2.65,PI/2-Math.atan(1/62))
  function halo(x,y,r,core){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,core);g.addColorStop(.33,'#ffc66342');g.addColorStop(1,'#e58d3700')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  // Original backlit campaign artwork: brushed brass, glowing glass and
  // staggered pendant sets designed for the two corner displays.
  const square=[0,1340,832,490],wide=[840,1340,1208,378]
  paint(square,(w,h)=>{
    backdrop(w,h,'#17171d')
    halo(236,224,358,'#ff9e6575')
    for(const [x,y,r] of [[86,118,32],[286,109,56],[156,212,52],[332,247,68],[212,346,77]]){
      c.fillStyle='#dbac71';c.fillRect(x-1,0,2,y)
      halo(x,y,r*2.45,'#ffbf91')
      const g=c.createRadialGradient(x-.37*r,y-.42*r,0,x,y,r)
      g.addColorStop(0,'#fff');g.addColorStop(.23,'#fff8de');g.addColorStop(.88,'#ebae71');g.addColorStop(1,'#ffc771')
      c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()
      c.fillStyle='#705438';c.fillRect(x-r*.18,y-r-13,r*.36,15)
    }
    spaced('星光联盟',605,180,78,94,'#ffe9b8','serif')
    text('全球品牌灯饰中心',606,266,38,'#ffffff',365)
    text('S T A R    A L L I A N C E',606,323,20,'#ebbe93',360)
  })
  paint(wide,(w,h)=>{
    backdrop(w,h,'#123441')
    halo(933,241,442,'#ffb04a88')
    for(let i=0;i<4;i++){
      const x=923,y=63+i*69
      c.strokeStyle='#ffeeba';c.lineWidth=7;c.shadowColor='#ffa646';c.shadowBlur=20
      c.beginPath();c.ellipse(x,y,206-i*18,52,i%2?.25:-.23,0,2*PI);c.stroke()
    }
    c.shadowBlur=0
    spaced('灯都古镇',346,159,110,132,'#fff6df','serif')
    text('G U Z H E N    ·    C I T Y    O F    L I G H T S',346,265,24,'#edd4a2',540)
  })
  place(square,-2.88,19,186.99,17,10,-PI/4-.084)
  place(wide,-5.43,19,144.56,32,10,-PI/2-.084)
  // Street name plates on the paired footways, orientated to each direction.
  const street=[0,1840,720,196]
  paint(street,(w,h)=>{
    backdrop(w,h,'#0c557b');c.lineWidth=5;c.strokeStyle='#e4f3ed';c.strokeRect(8,8,w-16,h-16)
    spaced('中兴大道中',w/2,79,75,96,'#fff')
    text('ZHONGXING DADAO ZHONG',w/2,149,26,'#f3fbff',524)
  })
  for(const [x,z,a] of streetPosts)place(street,x+.09*sin(a),4.11,z+.09*cos(a),3.98,1.08,a)
  const mesh=new T.BufferGeometry(),map=new T.CanvasTexture(canvas)
  map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
  mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.setIndex(ind)
  const panels=new T.Mesh(mesh,new T.MeshBasicMaterial({map}))
  panels.name='中兴大道 · 店铺与灯箱'
  scene.add(panels)
  const district=d.blocks&&districtArt(scene,d)
  return night=>{district?.(night);panels.material.color.setScalar(night?1.22:.94)}
}

// The second atlas carries the rest of town. Share one tile per label
// and a single draw call across the small street signs and shopfascias.
export function districtArt(scene,d){
  const canvas=document.createElement('canvas')
  const W=canvas.width=2048,H=canvas.height=2048
  const c=canvas.getContext('2d'),pos=[],uv=[],ind=[]
  const texts=[
    '灯饰配件','五金加工','灯具展厅','照明电器','灯饰包装','灯饰五金',
    '茶餐厅','便利店','茶庄','面包坊','五金店','小食店','杂货铺','家居生活'
  ]
  const colours=['#2b4358','#9b362b','#34504e','#d9c7a4','#324759','#6f3729']
  function write(tile,label,mode,id){
    const [x,y,w,h]=tile
    const base=mode===0?'#08618d':mode===1?colours[id%6]:['#194253','#573d30','#233342'][id%3]
    const ink=base==='#d9c7a4'?'#41301e':mode===0?'#fff':'#fff1cd'
    c.save();c.translate(x,y)
    const grad=c.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,base);grad.addColorStop(1,mode===0?'#0b4c73':base)
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    c.lineWidth=mode===0?2:1.4;c.strokeStyle=ink
    c.strokeRect(5,5,w-10,h-10)
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
    const px=h*(mode===0?.55:mode===1?.58:.65)
    c.font='bold '+px+'px sans-serif'
    const dx=Math.min(w*.85/label.length,px*(mode===2?1.68:1.35))
    for(const [k,ch] of [...label].entries())
      c.fillText(ch,w*.5+dx*(k-(label.length-1)*.5),h*.531,dx*.98)
    if(mode===1){
      const r=Math.round(h*.14)
      for(const x of [w*.095,w*.905]){
        c.beginPath();c.arc(x,h*.5,r,0,PI*2);c.stroke()
        c.fillRect(x-3,h*.5-3,6,6)
      }
    }
    c.restore()
    return tile
  }
  function place(tile,x,y,z,w,h,a){
    const [u,v,l,r]=tile,i=pos.length/3
    for(const [s,t] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(x+cos(a)*(s-.5)*w,y+(t-.5)*h,z-sin(a)*(s-.5)*w)
      uv.push((u+2+s*(l-4))/W,1-(v+2+(1-t)*(r-4))/H)
    }
    ind.push(i,i+1,i+2,i,i+2,i+3)
  }
  const cache=new Map()
  for(const s of d.blocks.signs){
    const {name,x,z,angle}=signPose(s)
    const i=cache.size
    if(!cache.has(name))cache.set(name,write([256*(i%8),64*Math.floor(i/8),256,64],name,0,i))
    for(const a of [angle,-PI+angle])
      place(cache.get(name),x+.065*sin(a),3.625,z+.065*cos(a),3.61,.987,a)
  }
  const rows=catalog.map(a=>a[0]).concat(texts).map((label,i)=>write([512*(i%4),1024+62*Math.floor(i/4),512,62],label,1,i))
  for(const {span,a,pos,category} of shopRows(d)){
    const [x,z]=pos(.449)
    place(rows[category],x,4.398,z,Math.min(span-.19,14),1.195,-a)
  }
  for(const [i,b] of fronts.entries()){
    const [x,z]=origin(b,0,2.86)
    const title=write([682*(i%3),1520+88*Math.floor(i/3),682,88],b.name,2,i)
    place(title,x,b.y,z,b.width,3.65,b.angle)
  }
  const mesh=new T.BufferGeometry(),map=new T.CanvasTexture(canvas)
  map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
  mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.setIndex(ind)
  const panels=new T.Mesh(mesh,new T.MeshBasicMaterial({map}))
  panels.name='灯都 · 临街招牌与路名'
  scene.add(panels)
  return night=>panels.material.color.setScalar(night?1.22:.91)
}
