import * as T from 'three'

// Dusk, from the corner of the two shopping streets. The folded screen,
// cut-out rooftop lettering and copper storefronts are three separate layers.
export function makeExterior(){
 const root=new T.Group(),{sin,cos,PI,floor}=Math
 let seed=9733
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=a=>a[floor(rnd()*a.length)]
 const lit=new T.MeshBasicMaterial(),solid=new T.MeshLambertMaterial()
 const block=new T.BoxGeometry(1,1,1),leaf=new T.DodecahedronGeometry(.5,0),groups=new Map()
 const ob=new T.Object3D()
 function box(x,y,z,w,h,d,c,m=solid,a=0,g=block){
   ob.position.set(x,y,z);ob.scale.set(w,h,d);ob.rotation.set(0,a,0);ob.updateMatrix()
   const id=g.id+'-'+m.id
   if(!groups.has(id))groups.set(id,{g,m,list:[]})
   groups.get(id).list.push([ob.matrix.clone(),new T.Color(c)])
 }
 function mesh(g,m,x,y,z,a=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=a;root.add(o);return o
 }
 function tex(w,h,fn){
  const c=document.createElement('canvas');c.width=w;c.height=h
  fn(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
 }
 const paint=(map,transparent=false)=>new T.MeshBasicMaterial({map,transparent,depthWrite:!transparent})
 function plane(x,y,z,w,h,a,map,alpha=false){
   return mesh(new T.PlaneGeometry(w,h),paint(map,alpha),x,y,z,a)
 }
 function flare(g,x,y,r,col,alpha=1){
   const grad=g.createRadialGradient(x,y,0,x,y,r)
   grad.addColorStop(0,col);grad.addColorStop(.14,col+'95');grad.addColorStop(.49,col+'32');grad.addColorStop(1,col+'00')
   g.save();g.globalCompositeOperation='lighter';g.globalAlpha=alpha;g.fillStyle=grad
   g.fillRect(x-r,y-r,r*2,r*2);g.restore()
 }
 const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:`
 varying vec3 pos;
 void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec3 pos;
 void main(){
   vec3 v=normalize(pos);
   float h=smoothstep(-.04,.32,v.y);
   vec3 c=mix(vec3(.035,.085,.143),vec3(.002,.006,.022),pow(h,.56));
   c+=vec3(.079,.018,.014)*exp(-abs(v.y)*12.)*(v.x*.48+.55);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`})
 mesh(new T.SphereGeometry(840,40,20),sky,0,0,0)
 const front=tex(6144,1536,(g,w,h)=>{
  g.fillStyle='#294058';g.fillRect(0,0,w,h)
  const fold=128
  for(let j=0;j<48;j++){
   let x=j*fold
   const grad=g.createLinearGradient(x,0,x+fold,0)
   for(let [k,c] of [[0,'#17283b'],[.095,'#2e5461'],[.3,'#68828e'],[.42,'#708391'],[.47,'#babab0'],[.52,'#3e4852'],[.73,'#162936'],[.93,'#3d5566'],[1,'#1c3949']])grad.addColorStop(k,c)
   g.fillStyle=grad;g.fillRect(x,0,fold,h)
   g.strokeStyle='#cde3df6a';g.lineWidth=2
   for(let y=0;y<h;y+=22){
    g.beginPath();g.moveTo(x,y);g.lineTo(x+60,y+11);g.lineTo(x+1,y+22)
    g.moveTo(x+122,y);g.lineTo(x+62,y+11);g.lineTo(x+122,y+22);g.stroke()
   }
  }
  // Diffuse reflections of signs and upper windows across the crimped glass.
  for(let i=0;i<260;i++){
    const x=rnd()*w,y=h*(.43+.32*rnd())
    const c=pick(['#80cbff','#55c3ec','#f6a052','#ec394a','#fceebd'])
    g.save();g.translate(x,y);g.scale(1,.35)
    flare(g,0,0,45+rnd()*198,c,.56)
    g.globalAlpha=.28;g.fillStyle=c;g.fillRect(-40,-10,rnd()*102+20,20+rnd()*31)
    g.restore()
  }
  for(let i=0;i<450;i++){
    g.fillStyle=rnd()>.5?'#efddbe1b':'#08182427'
    g.fillRect(rnd()*w,rnd()*h,4+rnd()*12,85+rnd()*322)
  }
  for(let j=0;j<48;j++){
    const x=j*128
    for(let k=0;k<2;k++){
      const xx=x+(k?99:37),v=.26+rnd()*.26
      for(let i=0;i<42;i++){
        let y=i*36.3+21
        const a=(.76+.21*sin(i*.54+j*.81)+.14*rnd())*v
        const c=(i>32||j<3||i<3)?'#ffcc82':'#ffe8cd'
        flare(g,xx,y,56,c,a)
        g.fillStyle='#fff8df';g.fillRect(xx-3,y-5,6,10)
      }
    }
    g.fillStyle='#101b2ca3';g.fillRect(x,0,5,h)
  }
  for(let i=0;i<37000;i++){
    g.fillStyle=pick(['#fff9eb4b','#07121f3c']);g.fillRect(rnd()*w,rnd()*h,1+rnd()*5,3)
  }
  const haze=g.createLinearGradient(0,0,0,h)
  for(const [v,c] of [[0,'#aec4ff22'],[.37,'#b994ff16'],[.68,'#ffcc791f'],[1,'#ffb7514f']])haze.addColorStop(v,c)
  g.fillStyle=haze;g.fillRect(0,0,w,h)
  g.fillStyle='#081a252a';g.fillRect(0,0,w,h)
 })
 const shop=tex(4096,256,(g,w,h)=>{
  g.fillStyle='#e7af65';g.fillRect(0,0,w,h)
  for(let j=0;j<24;j++){
    let x=j*w/24,t=w/24
    let bg=pick(['#9c512d','#88543f','#755e45','#55473c','#836348'])
    g.fillStyle=bg;g.fillRect(x,0,t,h)
    g.fillStyle='#ecb36a';g.fillRect(x,6,12,h)
    for(let i=0;i<4;i++){
      const u=x+17+i*38
      g.fillStyle=pick(['#fff4db','#ffd290','#f1cb9c','#bb865c','#ffedb0','#edbb95'])
      g.fillRect(u,70,35,177)
      for(let k=0;k<7;k++){
       g.fillStyle='#53332841';g.fillRect(u,85+rnd()*152,35,4+rnd()*24)
      }
    }
    for(let i=0;i<9;i++){
      g.fillStyle='#ffe5b9';g.fillRect(x+31+i*14,29,10,15)
    }
    flare(g,x+85,110,125,'#ffc56e',.65)
  }
 })
 const mark=tex(1536,420,(g,w,h)=>{
  g.fillStyle='#111626';g.fillRect(0,0,w,h)
  for(let j=0;j<w;j+=7){g.fillStyle=j%2?'#595070':'#514459';g.fillRect(j,0,3,h)}
  g.fillStyle='#213242';g.fillRect(8,12,w-16,h-24)
  g.save();g.translate(w/2,h*.54);g.scale(.918,1.09)
  g.font='1000 377px "Arial Black", sans-serif';g.textAlign='center';g.textBaseline='middle'
  g.lineWidth=26;g.strokeStyle='#0c1826';g.strokeText('S-LIGHT',0,0,1550)
  g.shadowColor='#00bfee';g.shadowBlur=21;g.fillStyle='#25d9fa';g.fillText('S-LIGHT',0,0,1550);g.restore()
  for(let j=0;j<w;j+=7){g.fillStyle='#131f332c';g.fillRect(j,0,2,h)}
 })
 const logo=tex(2048,512,(g,w,h)=>{
    const words='星光联盟'
    g.textBaseline='middle';g.textAlign='center'
    g.font='700 432px "PingFang SC",sans-serif'
    for(let j=0;j<4;j++){
      const x=256+512*j
      g.shadowBlur=0;g.fillStyle='#a1551c';g.fillText(words[j],x-17,274)
      g.shadowColor='#ff6315';g.shadowBlur=29;g.fillStyle='#ffda71';g.fillText(words[j],x,260)
      g.shadowBlur=10;g.fillStyle='#ffe99b';g.fillText(words[j],x,260)
    }
 })
 const title=tex(2048,326,(g,w,h)=>{
    g.textBaseline='middle';g.textAlign='center'
    g.shadowColor='#e38913';g.shadowBlur=16;g.fillStyle='#ffda56'
    g.font='800 182px "PingFang SC",sans-serif';g.fillText('全球品牌灯饰中心',1024,112,2010)
    g.fillStyle='#ffdf80';g.font='900 78px Arial';g.fillText('GLOBAL BRANDS LIGHTING CENTER',1024,262,1940)
 })
 const banner=tex(1024,1024,(g,w,h)=>{
  for(let i=0;i<5;i++){
   const x=205*i
   let grad=g.createLinearGradient(0,0,0,h)
   grad.addColorStop(0,['#33899d','#3b6e8f','#034a66','#395786','#216577'][i])
   grad.addColorStop(.6,'#22adb8');grad.addColorStop(1,'#1d415b')
   g.fillStyle=grad;g.fillRect(x,0,201,h)
   for(let j=0;j<5;j++){
    g.strokeStyle='#b9faf7';g.lineWidth=3;g.beginPath();g.ellipse(x+100,315+j*23,67-j*7,34,.44+j*.1,0,PI*2);g.stroke()
   }
   flare(g,x+100,362,210,'#47eeff')
   g.font='600 63px "PingFang SC"';g.textAlign='center';g.fillStyle='#fffadf'
   for(let j=0;j<4;j++)g.fillText(['现代灯饰','水晶吊灯','艺术照明','灯光设计','家居灯光'][i][j],x+100,599+j*84)
  }
 })
 const gold=0xfcd797,coal=0x253138
 box(0,33,0,202.9,66,147.9,0x242e37)
 box(0,66.8,0,204,1.95,149,0x8d97a3)
 box(0,68.3,-5,186,1.15,126,0x212d3d)
 box(0,69.9,-3,148,2.1,107,0x343c45)
 box(0,9.94,0,206,1.18,152,0x272727)
 box(0,9.32,0,206,.15,152,0xffc571,lit)
 for(const side of [0,1]){
  const a=side?-PI/2:0,W=side?150:204,D=side?102:75
  const pos=(u,y,v)=>side?[-v,y,u]:[u,y,v]
  const panel=(u,y,v,width,height,t,alpha=false)=>plane(...pos(u,y,v),width,height,a,t,alpha)
  const part=(u,y,v,w,h,d,c,m=solid)=>box(...pos(u,y,v),w,h,d,c,m,a)
  panel(0,38.35,D+.16,W,55.64,front)
  panel(0,4.61,D+.19,W,9.22,shop)
  part(0,66.22,D+.19,W,.43,.5,0xc2d2e5)
  part(0,10.73,D+.37,W,.21,.37,0xd6c4ab)
  for(let i=0;i<=(side?36:48);i++){
   let p=-W/2+i*W/(side?36:48)
   part(p,38.32,D+.23,.076,55.45,.24,0x344759)
   if(i%2===0)part(p,4.62,D+.49,1.04,9.26,.95,0xc99556)
   if(i%2===0)part(p-.27,4.72,D+1,.092,8.81,.036,0xffdd94,lit)
  }
  const x=side?-4:7
  for(let i=0;i<17;i++)part(x+2.25*(i-8),71.82,D-1,.124,8.33,.16,0x926e40)
  part(x,68.9,D-1,37,.14,.23,0xb89964)
  panel(x,72.78,D-.74,39.6,11.32,logo,true)
  if(side===0){
   part(-72.5,50.3,D+.47,59.56,14.86,.58,0x182634)
   panel(-72.5,50.3,D+.81,59,14.21,mark)
   part(10,10.76,D+1.65,39.5,6,1.17,0x503718)
   panel(10,10.82,D+2.29,39.1,5.88,title,true)
   part(10,7.33,D+3,28.3,.5,6.3,0xe1b384)
   part(10,7,D+3,28,.17,6.1,0xffe2a5,lit)
  }else{
   part(3,38,D+.51,92,54,.66,0x121e2e)
   panel(3,38,D+.93,91,53.12,banner)
   part(65,50.3,D+.47,19.8,14.86,.58,0x183350)
   panel(65,50.3,D+.81,19.7,14.1,mark)
  }
 }
 // Stepped commercial tower at the far end of the street.
 const tx=145,tz=44
 box(tx,8,tz,48,16,46,0x564741)
 for(let k=0;k<4;k++){
   box(tx,k*4+3.8,tz,48.2,.36,46.21,0xc99e79)
   for(let j=0;j<14;j++){
     box(tx-21+j*3.2,k*4+1.86,tz+23,2.4,2.3,.15,pick([0xceb48b,0x7a5b43,0x966337,0xffdc85,0x3d352f]),lit)
     box(tx-24,k*4+1.86,tz-20+j*3,.16,2.3,2.37,pick([0x6d5849,0x7a5b43,0x3d352f]),lit)
   }
 }
 box(tx,49,tz,36,72,35,0x25353f)
 for(let i=0;i<=22;i++){
  box(tx,16+i*3.1,tz,36.8,.59,35.65,0xaaa195)
  for(let j=0;j<9;j++){
    if(rnd()>.63)box(tx-16+j*4,17.4+i*3.1,tz+17.53,2.5,1.8,.12,pick([0xb3926a,0xf5ddac,0x59636d]),lit)
    if(rnd()>.58)box(tx-18.02,17.4+i*3.1,tz-16+j*4,.08,1.8,2.9,pick([0xffdb9d,0x6b604f,0x665c51]),lit)
  }
 }
 for(let i=-5;i<=5;i++){
  box(tx+3.46*i,51,tz+17.46,1.14,70,1.64,0xcdc0ad)
  box(tx-17.42,51,tz+3.39*i,1.68,70,.99,0xb9ac98)
 }
 for(let j=0;j<4;j++)box(tx,85+j*1.6,tz,36-4*j,1.6,34-4*j,0xbba78d)
 const cone=mesh(new T.ConeGeometry(16.25,9,4),new T.MeshLambertMaterial({color:0x764946}),tx,95,tz,PI/4)
 box(tx,103,tz,.36,14,.36,0xb4c8db);box(tx,110,tz,.45,.45,.45,0xff5739,lit)
 // Neighbourhood silhouettes and illuminated window groups.
 for(let j=0;j<155;j++){
  const x=j<80?-214+rnd()*549:200+rnd()*344,z=j<80?-154-rnd()*321:rnd()*393-230
  const w=18+rnd()*21,d=20+rnd()*23,h=14+rnd()**2*57
  box(x,h/2,z,w,h,d,pick([0x0e1821,0x1e2a35,0x101d27,0x273645]))
  box(x,h+1,z,w*.68,2.6,d*.77,0x2d3242)
  for(let k=0;k<h/3;k++){
   const c=pick([0xede3c5,0xffaf5c,0xa3cadf,0x705d47,0x85673f,0x72818b])
   if(rnd()>.41)box(x+rnd()*(w-10)-w/2+4,1+k*3,z+d/2,3+rnd()*9,1,.21,c,lit)
   if(rnd()>.35)box(x-w/2,1+k*3,z+rnd()*(d-10)-d/2+4,.19,1,3+rnd()*9,c,lit)
  }
 }
 box(0,-1,0,1100,1.7,1100,0x283440)
 box(0,-.11,4,272,.22,215,0x847159)
 function pool(x,z,w,d,c,v){
  const o=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:halo,color:c,transparent:true,opacity:v,blending:T.AdditiveBlending,depthWrite:false}),x,.066,z)
  o.rotation.x=-PI/2
 }
 const halo=tex(128,128,g=>{
   const grad=g.createRadialGradient(64,64,0,64,64,64)
   for(let [v,c] of [[0,'#ffffffff'],[.34,'#ffffffbd'],[.72,'#ffffff47'],[1,'#ffffff00']])grad.addColorStop(v,c)
   g.fillStyle=grad;g.fillRect(0,0,128,128)
 })
 box(0,-.028,129,600,.05,32,0x353d40)
 box(-149,-.028,0,25,.05,625,0x313c43)
 for(let j=-39;j<40;j++)for(let i of [-2,-1,1,2]){
  box(j*7,.01,129+i*4,3.74,.024,.113,0xd3cfb5)
  box(-149+i*4,.01,j*7,.121,.022,3.7,0xd5d4c9)
 }
 for(let j of [-1,1]){
  box(0,.013,129+j*.68,596,.032,.22,0xefbc54)
  box(0,.013,129+j*14.2,596,.032,.21,0xe7d7c7)
  box(-149+j*.39,.013,0,.18,.03,604,0xf3c468)
 }
 function tree(x,z){
  const y=3.8+rnd()*2
  box(x,y/2,z,.29,y,.31,0x523523)
  box(x,.09,z,3,.2,1.62,0x314331)
  for(let i=0;i<24;i++){
    let a=rnd()*PI*2,r=rnd()*2.3
    box(x+r*cos(a),y+rnd()*1.6,z+r*sin(a),1+rnd()*2.41,1+rnd()*2,1.5+rnd()*2.1,pick([0x273d32,0x293f2a,0x44572a,0x4f632b,0x72853f]),solid,a,leaf)
  }
 }
 function light(x,z){
  box(x,4,z,.14,8,.14,0x866f52)
  box(x,7.72,z,.52,.48,.49,0xc9ae76)
  box(x,8,z,1.1,.25,1.1,0xffedbb,lit)
  const b=new T.Sprite(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,depthWrite:false,color:0xffb05c,opacity:.56}))
  b.position.set(x,8,z);b.scale.setScalar(5.9);root.add(b);pool(x,z,27,26,0xffbd6d,.47)
 }
 const hues=[0xdfd7c9,0xf6f1dc,0x132533,0x22282e,0x596870,0xd5d3ca,0xc6b8a3,0x7d3c26,0xccc5bb]
 function car(x,z,a){
  const c=pick(hues),l=4.12+rnd()*.62
  const p=(u,v)=>[x+u*cos(a)+v*sin(a),z+v*cos(a)-u*sin(a)]
  const b=(u,y,v,w,h,d,col,m=solid)=>{let [xx,zz]=p(u,v);box(xx,y,zz,w,h,d,col,m,a)}
  b(0,.16,0,l+.22,.29,2,0x212129)
  b(0,.57,0,l,.63,1.83,c);b(0,.88,0,l-.45,.19,1.78,c)
  b(.11,1.11,0,l*.69,.43,1.67,0x1b2832)
  b(.15,1.39,0,l*.51,.165,1.54,c)
  for(let k of [-1,1]){
   b(-l/2,.73,k*.64,.06,.17,.37,0xeae2ba)
   b(l/2,.72,k*.64,.07,.19,.39,0xcc2410)
  }
 }
 for(let i=-33;i<=33;i++){
   const x=i*3.27
   if(Math.abs(i)%15!==2&&rnd()<.83)car(x,104,1.57+rnd()*.05)
   if((x<-8||x>28)&&rnd()>.27)car(x,85,1.569)
   if(Math.abs(i)<29&&rnd()>.2)car(-111,i*2.96,0)
   if(rnd()>.22)car(-130,i*2.96,0)
   for(let s of [-1,1]){
     box(x+s*1.61,.02,104,.073,.049,5.3,0xd8cfc8)
     box(-111,.02,i*2.96+s*1.44,5.3,.049,.07,0xd8cfc8)
   }
 }
 for(let i=-7;i<8;i++){
  let x=i*18
  if(i%2===0)light(x,111.1)
  if(i%2===1)light(-121,x)
  tree(x-4,111);tree(x+4,146)
  pool(x,80,46,34,0xffaf51,.59)
  pool(-108,x,42,53,0xffbf68,.38)
  if(Math.abs(x)<111){
    for(let s of [-1,1])box(x+s*1.49,5,96,.13,10,.13,0x413a36)
    box(x,7,96,2.89,5,.22,0x305568)
    box(x,7,96.13,.67,4,.05,0x99dbe9,lit)
  }
 }
 for(let i=0;i<110;i++){
   const x=rnd()*206-103,z=78+rnd()*3
   box(x,.44,z,.31,.86,.21,coal)
   box(x,1.17,z,.47,.73,.29,pick([coal,0x8b734a,0xc7b49a,0x536477]))
   box(x,1.61,z,.206,.26,.21,0x483a2b)
 }
 const cars=[]
 for(let j=0;j<18;j++){
   const s=j%2?1:-1,group=new T.Group()
   const part=(x,y,z,w,h,d,c,light=false)=>{
    const o=new T.Mesh(block,light?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c}))
    o.position.set(x,y,z);o.scale.set(w,h,d);group.add(o)
   }
   const c=pick(hues)
   part(0,.54,0,4.63,.84,1.97,c)
   part(0,1.12,0,3.07,.49,1.73,coal)
   part(.12,1.42,0,2.46,.14,1.62,c)
   for(const k of [-1,1]){
    part(2.36*s,.71,k*.62,.16,.22,.53,0xfffce0,true)
    part(-2.36*s,.66,k*.62,.16,.19,.44,0xff321c,true)
   }
   const spot=mesh(new T.PlaneGeometry(9,3.5),new T.MeshBasicMaterial({map:halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xffefc9,opacity:.39}),4*s,.065,0)
   spot.rotation.x=-PI/2;group.add(spot)
   group.position.z=129+s*(2.4+4*(j%3));root.add(group)
   cars.push([group,j*17-146+rnd()*8,s*(10+rnd()*4)])
 }
 for(const {m,g,list} of groups.values()){
  const o=new T.InstancedMesh(g,m,list.length)
  list.forEach(([matrix,c],i)=>{o.setMatrixAt(i,matrix);o.setColorAt(i,c)})
  root.add(o)
 }
 return {root,update(t){for(const [o,x,v] of cars)o.position.x=x+v*t}}
}
