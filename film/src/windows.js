// A 64 m strip of eight shopfronts. Draw at architectural proportions in cm,
// then pack the bays into equal squares for the concourse UVs.
import * as T from 'three'

export function makeWindows(){
  const canvas=document.createElement('canvas')
  canvas.width=4096;canvas.height=512
  const g=canvas.getContext('2d',{alpha:false})
  let seed=658343
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const {PI,sin,cos}=Math
  const shops=[
    ['现代照明','MODERN LIGHTING','#ede9e1','#534540','#a38368','#201d20',340,470,0],
    ['艺术水晶灯','CRYSTAL CHANDELIERS','#241e1b','#291b19','#ad6d45','#e6bc80',148,412,1],
    ['全屋灯光','HOME LIGHTING','#d8d1c5','#ccc2b1','#ddd2b8','#303032',300,646,2],
    ['智能照明','SMART LIGHTING','#192737','#172331','#475867','#a7d4ea',268,529,3],
    ['新中式灯饰','ORIENTAL LIGHTING','#854f38','#42271e','#b68660','#f7d9a2',93,314,4],
    ['设计师灯具','DESIGN LIGHTING','#f8f5ef','#dfddcf','#ac9c8a','#443a31',440,657,5],
    ['定制吊灯','BESPOKE PENDANTS','#423536','#4b3328','#d69a5b','#ebc88e',205,431,1],
    ['商业照明','ARCHITECTURAL LIGHTING','#c5c4bf','#333138','#9c8876','#181a1b',348,590,0]
  ]
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function grad(x,y,X,Y,...cs){
    const a=g.createLinearGradient(x,y,X,Y)
    cs.forEach((c,i)=>a.addColorStop(i/(cs.length-1),c))
    return a
  }
  function oval(x,y,w,h,c,width=0){
    g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI)
    if(width){g.strokeStyle=c;g.lineWidth=width;g.stroke()}else{g.fillStyle=c;g.fill()}
  }
  function poly(c,...p){
    g.beginPath();g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.closePath();g.fillStyle=c;g.fill()
  }
  function line(x,y,X,Y,c,w=1){
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.stroke()
  }
  function halo(x,y,r,warm=true,h=1){
    g.save();g.translate(x,y);g.scale(1,h)
    const a=g.createRadialGradient(0,0,1,0,0,r)
    a.addColorStop(0,warm?'#fffccfbd':'#e5ffffb0')
    a.addColorStop(.36,warm?'#ffc56e71':'#82cdff55')
    a.addColorStop(1,'#ffa45300')
    rect(-r,-r,2*r,2*r,a)
    g.restore()
  }
  function ringLight(x,y,r,theta,warm){
    g.save();g.translate(x,y);g.rotate(theta)
    oval(0,0,r,.24*r,'#291e15',9)
    oval(0,0,r,.24*r,'#c99e64',7)
    oval(0,1,r,.24*r,warm?'#fffae4':'#e4fcff',5)
    g.restore()
  }
  function fixture(x,y,r,kind,warm=true){
    const light=warm?'#fff4d3':'#dbf7ff'
    line(x,65,x,y,'#1d1817',1.9)
    if(kind===0||kind===3){
      halo(x,y,1.6*r,warm,.76)
      line(x-r*.7,y-10,x-r*.22,80,'#33271f')
      line(x+r*.7,y+10,x+r*.22,80,'#33271f')
      ringLight(x,y,r,-.18,warm)
      ringLight(x,y-19,.8*r,.29,warm)
      if(kind===3)ringLight(x,y+30,.68*r,.1,warm)
    }else if(kind===1){
      halo(x,y+18,r*1.7,warm)
      for(let i=0;i<33;i++){
        const u=(i-16)/16,b=x+r*u
        const tip=y+(1.34-.83*Math.abs(u)**.58)*r+rnd()*6
        line(b,y,b,tip,rnd()>.5?'#c3844f':'#ffe9bd',2.4)
        for(let k=y;k<tip;k+=6+rnd()*4){
          const t=2+1.9*rnd()
          poly(rnd()>.2?'#fffce5':'#c4babe',b,k-t,b-t*.6,k,b,k+t*1.3,b+t*.6,k)
        }
      }
      for(let j=0;j<3;j++){
        const w=r*(1-.25*j)
        rect(x-w,y-j*13-6,w*2,10,'#94623b')
        rect(x-w,y-j*13-3,w*2,5,'#ffedbd')
      }
      for(let j=0;j<7;j++){
        const X=x+(rnd()-.5)*r*1.7,Y=y+r*.57*rnd()
        line(X-8,Y,X+8,Y,'#ffffee',1.4);line(X,Y-9,X,Y+9,'#ffffee',1.4)
        halo(X,Y,23)
      }
    }else if(kind===2||kind===5){
      halo(x,y,r*1.9,warm)
      if(kind===2){
        poly('#342b25',x-15,y-r*.54,x+15,y-r*.54,x+r,y,x-r,y)
        oval(x,y,r,6,'#ffefbf')
      }else{
        for(let j=0;j<10;j++){
          const X=x+cos(j*2.39)*r*(.36+j*.06),Y=y+sin(j*2.39)*r*.6
          line(x,y-20,X,Y,'#725a38',3)
          halo(X,Y,32,warm);oval(X,Y,9+rnd()*6,12,light)
        }
      }
    }else{
      halo(x,y,r*1.7,warm)
      rect(x-r,y-r*.44,r*2,r*.88,'#412c1d')
      rect(x-r+3,y-r*.44+4,r*2-6,r*.88-8,'#fff1cd')
      for(let j=-8;j<=8;j++)rect(x+r*j/9,y-r*.44,1.7,r*.88,'#9e7352')
      rect(x-2,y+r*.44,4,29,'#ad502d')
    }
  }
  function plant(x,y,r){
    oval(x,y,r,.15*r,'#22181157')
    for(let k=0;k<31;k++){
      const t=k*2.4,h=r*(1.1+1.5*rnd()),u=r*sin(t)*.78
      line(x,y-r*.3,x+u,y-h,'#445136',2)
      g.save();g.translate(x+u,y-h);g.rotate(t)
      oval(0,0,r*.096,r*.4,['#202e22','#617044','#3e5134','#8a8955'][k%4])
      g.restore()
    }
    rect(x-r*.29,y-r*.69,.58*r,r*.66,grad(x-r*.29,0,x+r*.29,0,'#604f43','#dad7ca','#9e8e80'))
  }
  shops.forEach(([title,sub,fascia,wall,trim,ink,l,r,type],k)=>{
    g.save();g.translate(512*k,0);g.scale(.625,1)
    const W=819.2,warm=k!==3&&k!==7,lit=warm?'#fff4d9':'#e6f9ff'
    g.beginPath();g.rect(0,0,W,512);g.clip()
    rect(0,0,W,512,grad(0,90,0,456,'#151516',wall,trim))
    // Recessed back and side walls with shelf lighting and slatted screens.
    const left=84+52*rnd(),right=710+24*rnd()
    rect(left,158,right-left,257,wall)
    for(let j=0;j<8;j++){
      const x=left+2+j*(right-left)/8,w=(right-left)/8-4
      rect(x,167,w,241,grad(0,167,0,408,'#0e0e1666',trim,wall))
      if((j+k)%3===0){
        for(let i=0;i<w;i+=4)rect(x+i,167,1.8,241,'#140e0b66')
        halo(x+w/2,212,33,warm,2.7);rect(x+w/2-3,197,6,73,lit)
      }else{
        for(let y=196;y<404;y+=67){
          rect(x,y,w,55,'#160e10aa');rect(x,y,w,3,lit)
          halo(x+w/2,y+22,w*.58,warm,.8)
          rect(x+w/2-1,y+25,2,25,'#cba269')
          if((j+k)%2===1)oval(x+w/2,y+25,w*.18,12,lit)
          else rect(x+w*.29,y+17,w*.42,16,lit)
        }
      }
    }
    for(const side of [0,W]){
      const a=side===0?left:right
      poly(grad(side,0,a,0,'#181213',trim,wall),side,80,a,157,a,416,side,504)
      for(let j=0;j<6;j++){
        const u=j/6
        rect(side+(a-side)*u,83+76*u,3,415-u*158,'#1d1415ab')
      }
    }
    poly(grad(0,82,0,160,wall,'#0e0b105c'),0,84,W,84,right,158,left,158)
    for(let j=0;j<9;j++){
      const X=56+j*89
      line(X,85,406+(X-406)*.72,158,'#151419ad',4)
      for(const u of [.27,.66]){
        const x=X+(406-X)*.28*u,y=85+u*73
        halo(x,y,19,warm);oval(x,y,6,2.6,lit)
      }
    }
    poly(grad(0,410,0,512,trim,'#ddd3c4'),left,410,right,410,W,489,W,512,0,512,0,489)
    for(let j=-4;j<=4;j++)line(410+j*86,410,410+j*153,512,'#57464443')
    for(let j=0;j<6;j++){
      const x=95+j*127
      fixture(x,209+45*rnd(),20+rnd()*24,(k+j)%6,warm)
      halo(x,459,27,warm,1.6)
    }
    // A low consultation area, display plinths and hanging hero pieces.
    const c=(l+r)/2
    oval(c,442,112,13,'#25222258')
    rect(c-90,348,175,68,'#5e493a')
    for(let i=0;i<3;i++)rect(c-87+57*i,351,54,55,grad(0,351,0,406,trim,'#5f554c'))
    rect(c-95,389,185,28,'#b19b83')
    rect(c-26,404,52,34,'#51443b');oval(c,403,71,8,'#d5b497')
    if(k%3!==1)plant(c+78,421,38)
    for(const [a,b] of [[18,l],[r,W-18]]){
      const mid=(a+b)/2,d=b-a,rad=Math.min(d*.32,99)
      oval(mid,476,.53*d,19,'#1c101272')
      rect(a+15,382,d-30,90,grad(a,0,b,0,wall,trim,wall))
      rect(a+14,380,d-28,6,'#f2e2c2')
      rect(a+15,460,d-30,5,lit)
      if(d>230)plant(mid-d*.31,382,30)
      if(type===2||type===4){
        for(let j=-1;j<=1;j++)fixture(mid+d*j*.27,228+37*cos(j*2),rad*.42,type,warm)
      }else fixture(mid,215+32*rnd(),rad,type,warm)
      halo(mid,376,rad,warm,.4)
    }
    // Backlit fascia with narrow reveals, glass mullions and reflected strips.
    for(const [a,b] of [[15,l],[r,W-15]]){
      rect(a,85,b-a,422,grad(a,0,b,0,'#aff1ff21','#cbdfeb08','#f6fcf82d','#9fbcc811'))
      poly('#eff9ff16',a,166,b,124,b,157,a,186)
      poly('#e7f0ff20',a,267,b,255,b,264,a,271)
      const panes=Math.ceil((b-a)/159)
      for(let j=0;j<=panes;j++){
        const x=a+j*(b-a)/panes
        rect(x-3,85,6,424,'#222126');rect(x-2,85,1.4,424,'#fffde8a1')
      }
      rect(a,497,b-a,12,'#282528')
    }
    for(const [x,d] of [[l,1],[r,-1]]){
      rect(x-5,80,10,430,grad(x-5,0,x+5,0,'#423e3c','#d8c2aa','#47403c'))
      rect(x+d*10,303,4,103,'#ccb395')
      rect(x+d*10,305,1.7,100,'#fff4df')
    }
    rect(0,0,W,88,fascia)
    rect(0,0,W,88,grad(0,0,0,88,'#0a0a1359','#ffffff0c','#15171b29'))
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink
    g.font='bold 46px "PingFang SC",sans-serif'
    g.fillText(title.split('').join(' '),W/2,35)
    g.font='bold 13px Arial,sans-serif'
    g.fillText(sub.split('').join(' '),W/2,70)
    rect(0,85,W,3,lit)
    for(const x of [0,W-16])rect(x,0,16,512,grad(x,0,x+16,0,'#887d70','#eee9dd','#afa69a'))
    g.restore()
  })
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  map.anisotropy=8
  return map
}
