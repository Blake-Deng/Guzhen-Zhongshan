import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {gunzipSync,strFromU8} from 'fflate'
import {makeModel} from './model.js'
const $=id=>document.getElementById(id),{cos,sin,PI,max,min,abs,round}=Math
const icons={cube:'M12 2 2 7.5v10L12 23l10-5.5v-10L12 2M2 7.5l10 5.4 10-5.4M12 13v10M7 5l10 5.4',sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0',moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',extent:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M8 9h8v6H8Z',map:'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15',info:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 11v5m0-9v.6',search:'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0M15 15l6 6',plus:'M12 4v16M4 12h16',minus:'M4 12h16',pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',play:'M6 4 20 12 6 20Z',stop:'M6 5h12v14H6Z',screen:'M9 3H3v6m18 0V3h-6M3 15v6h6m6 0h6v-6',x:'M5 5 19 19M5 19 19 5'}
const icon=(key,size=17)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(['stop','play'].includes(key)?'currentColor':'none')+'" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="'+icons[key]+'"/></svg>'
document.querySelectorAll('i[data-ic]').forEach(el=>el.outerHTML=icon(el.dataset.ic))
const d=JSON.parse(strFromU8(gunzipSync(Uint8Array.from(atob(PACK),c=>c.charCodeAt(0)))))
$('stats').textContent='镇域模型约 '+d.area+' km²，采用 '+d.count.toLocaleString()+' 个建筑轮廓，另补建幸福华庭两排住宅。'
const pressed=(id,b)=>$(id).setAttribute('aria-pressed',String(b))
$('about').onclick=()=>$('info').showModal();$('closeInfo').onclick=()=>$('info').close()
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<760
const stage=$('stage'),gl=stage.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
if(!gl){
  $('splash').hidden=true;$('ui').hidden=true;$('fallback').hidden=false
  for(let i=1;i<=3;i++)$('image'+i).onclick=()=>$('still').src=STILLS[i-1]
  $('still').src=STILLS[0]
}else init()
function init(){
const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,innerWidth/innerHeight,2,50000),r=new T.WebGLRenderer({canvas:stage,context:gl,antialias:true,alpha:false})
r.setPixelRatio(min(devicePixelRatio,mobile?1.65:2));r.setSize(innerWidth,innerHeight)
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false
const controls=new OrbitControls(cam,stage)
controls.minDistance=80;controls.maxDistance=32000;controls.maxPolarAngle=PI*.471;controls.enableDamping=true;controls.dampingFactor=.14
controls.screenSpacePanning=false;controls.rotateSpeed=.65;controls.zoomSpeed=1.05
const sky=new T.HemisphereLight(0xeaf6ff,0xe3d4cb,1.62),sun=new T.DirectionalLight(0xfff1d7,2.03)
scene.add(sky,sun,sun.target)
sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?2048:4096);sun.shadow.bias=-.00014;sun.shadow.normalBias=.55;sun.shadow.radius=2
const V=T.Vector3,v=new V(),sph=new T.Spherical(),focus=controls.target
let lastShadow=new V(100000,0,0),shadowSpan=0
function skyPosition(force=false){
  const dist=cam.position.distanceTo(focus)
  let span=max(460,min(7600,dist*.86))
  if(!force&&lastShadow.distanceTo(focus)<span*.21&&abs(span-shadowSpan)<span*.34)return
  shadowSpan=span;lastShadow.copy(focus)
  const c=sun.shadow.camera
  c.left=-span;c.right=span;c.top=span;c.bottom=-span;c.near=1;c.far=span*5+3000;c.updateProjectionMatrix()
  sun.position.set(-.87,1.05,.56).multiplyScalar(span*1.36+400).add(focus);sun.target.position.copy(focus)
  r.shadowMap.needsUpdate=true
}
const tex={},materials={},meshByName={},blocks=[]
let needs=true
for(let [key,dat] of Object.entries(TX)){
  const t=new T.TextureLoader().load(dat,()=>{needs=true})
  t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;tex[key]=t
}
function mat(k){
  if(materials[k])return materials[k]
  const par={vertexColors:true,side:T.DoubleSide}
  if(k==='glass'||k==='wall'){par.map=tex[k];par.emissiveMap=tex[k+'Lit']}
  return materials[k]=new T.MeshLambertMaterial(par)
}
let arr=makeModel(d)
for(const m of arr){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(m.pos,3))
  geo.setAttribute('normal',new T.BufferAttribute(m.norm,3))
  geo.setAttribute('color',new T.BufferAttribute(m.col,4,true))
  geo.setIndex(new T.BufferAttribute(m.ind,1))
  if(m.uv)geo.setAttribute('uv',new T.BufferAttribute(m.uv,2))
  const ob=new T.Mesh(geo,mat(m.kind));ob.name=m.name
  ob.castShadow=['wall','glass','tree','solid','roof'].includes(m.kind);ob.receiveShadow=true
  if(ob.castShadow)blocks.push(ob)
  scene.add(ob);(meshByName[m.name]??=[]).push(ob)
}
arr=null
const bg=new T.Color(),haze=new T.Color()
scene.background=bg;scene.fog=new T.Fog(0xd8e7ea,2700,8200)
// Low-intensity pools along mapped primary roads, omitted from the static mesh.
const lightCanvas=document.createElement('canvas')
lightCanvas.width=lightCanvas.height=64
const lightCtx=lightCanvas.getContext('2d'),grad=lightCtx.createRadialGradient(32,32,0,32,32,32)
for(const [stop,color] of [[0,'#ffffee'],[.13,'#ffe5ad'],[.38,'#ffb55688'],[.68,'#ff9d4522'],[1,'#ff923100']])grad.addColorStop(stop,color)
lightCtx.fillStyle=grad;lightCtx.fillRect(0,0,64,64)
const bulbs=[]
for(const [k,w,a] of d.roads){
 if(k<2)continue
 for(let i=2;i<a.length;i+=2){
   let x=a[i-2],z=a[i-1],dx=a[i]-x,dz=a[i+1]-z,l=Math.hypot(dx,dz)
   for(let m=8;m<l;m+=24)bulbs.push(x+(dx*m-dz*w*.39)/l,4.6,z+(dz*m+dx*w*.39)/l)
 }
}
const lightGeo=new T.BufferGeometry()
lightGeo.setAttribute('position',new T.Float32BufferAttribute(bulbs,3))
const dots=new T.Points(lightGeo,new T.PointsMaterial({size:28,map:new T.CanvasTexture(lightCanvas),transparent:true,blending:T.AdditiveBlending,opacity:.93,depthWrite:false}))
scene.add(dots)
let night=false
function lighting(b){
  dots.visible=b;night=b;document.body.classList.toggle('night',b);pressed('night',b);pressed('day',!b)
  bg.set(b?0x0d182e:0xc6dce2);haze.set(b?0x152644:0xd5e8ee);scene.fog.color.copy(haze)
  sky.color.set(b?0x8397e1:0xe5f4ff);sky.groundColor.set(b?0x595481:0xe6d3bf);sky.intensity=b?.39:1.31
  sun.color.set(b?0x9cbfff:0xffeed2);sun.intensity=b?.46:2.48
  for(const [k,m] of Object.entries(materials)){
    m.emissive.set(0);m.color.set(0xffffff)
    if(b){
      if(k==='wall'||k==='glass'){m.emissive.set(0xffffff);m.emissiveIntensity=k==='wall'?.69:.91}
      if(k==='light'){m.emissive.set(0xffb444);m.emissiveIntensity=1.58}
      if(k==='road'){m.emissive.set(0x432a22)}
      if(k==='line'){m.emissive.set(0xffb854);m.emissiveIntensity=.93}
      if(k==='water'){m.color.set(0x548eca);m.emissive.set(0x082643)}
    }else if(k==='light')m.color.set(0xfdf0e0)
  }
  needs=true;updateMini()
}
$('day').onclick=()=>lighting(false);$('night').onclick=()=>lighting(true)
// Reference points use the same projector as the map mesh.
let points=[
 ['利和中心','利和中心',735,-.68,.36,136,'305 米的玻璃主塔，南侧是利和灯博中心，东侧为幸福华庭。'],
 ['华艺广场','华艺广场',680,.96,.47,76,'中兴大道与岐江公路交会处，裙楼用弧形转角和屋顶花园表现。主楼高度为近似值。'],
 ['星光联盟','星光联盟',620,-.74,.58,24,'中兴大道沿线的大型灯饰卖场。浅色竖向立面围合中央采光顶。'],
 ['灯都生态湿地公园','湿地公园',1180,.46,.73,0,'水面、岛屿和步道按公开地图建模，树木为示意布置。',[902,-48,3]],
 ['灯都古镇会议展览中心','会展中心',620,-.92,.59,10,'灯博会主会场。三跨展厅及弧形门厅按公开照片简化。'],
 ['古镇站','古镇站',560,.27,.5,12,'广珠城际江门支线的高架车站。列车动画仅作演示。'],
 ['古镇灯饰大厦','灯饰大厦',480,-.11,.48,40,'与星光联盟相邻的双塔建筑，位于古镇镇政府北面。'],
 ['苏炳添体育馆','苏炳添体育馆',420,.26,.65,15,'沿镇中心公共空间布置，采用椭圆形穹顶表现。'],
 ['大信新都汇','大信新都汇',690,.78,.55,12,'位于古镇镇北部，可从这里观察曹步片区与北侧的工业街区。'],
 ['海都广场周边','海洲',1690,-.7,.74,0,'古镇北部的海洲片区。可沿镇内水道向南探索。',[-975,-4751,15]],
 ['外海大桥','外海大桥',1580,-.69,.76,0,'西江上的公路桥。模型在古镇镇界处截断。',[-1758,2162,4]],
 ['古镇镇政府','古镇镇政府',480,.73,.58,10,'古镇镇中心，附近有灯饰大厦与人民广场。'],
 ['光立方','光立方',520,-.63,.59,13,'与苏炳添体育馆相邻的灯饰商业建筑。'],
 ['利和灯博中心','利和灯博中心',860,-.47,.54,23,'利和广场南侧的大型灯饰商业裙楼，毗邻古镇站。'],
 ['利和幸福华庭','幸福华庭',885,.12,.34,65,'两排住宅按公开楼盘资料估建，楼位和南排逐栋高度有误差。',[1650,1900,155]],
 ['时代广场','时代广场',470,-.57,.57,14,'位于古镇中心老街片区。']
].map(([name,short,dist,yaw,elev,ty,info,xyz],i)=>{
  const [x,z,h]=xyz||d.landmarks[name]
  return {name,short,dist,yaw,elev,ty,info,x,z,h:name==='华艺广场'?198:h,i}
})
const streets=d.named.map(([name,[x,z]])=>({name,short:name,dist:1230,yaw:0,elev:1.11,ty:0,x,z,h:1,i:90,info:'定位到这条道路在模型内最长一段的中点。'}))
const allPoints=points.concat(streets)
const pins=[],buttons=[]
for(const p of points){
  let el=document.createElement('button');el.className='pin';el.textContent=p.name;el.hidden=true
  el.onclick=()=>go(p);$('pinlayer').append(el);pins.push([p,el])
  if(p.i<=5){
    const b=document.createElement('button');b.textContent=p.short;b.onclick=()=>go(p);$('dock').append(b);buttons.push([p,b])
  }
}
const mq=()=>innerWidth<680
function home(){
 return mq()?{x:636,z:1080,ty:40,yaw:.68,elev:.64,dist:5100}:{x:622,z:1365,ty:54,yaw:.36,elev:.49,dist:3530}
}
function whole(){
 const land=cam.aspect>1.1
 return {x:0,z:-610,ty:0,yaw:land?-PI/2:0,elev:land?.94:1.44,dist:land?max(13300,22200/cam.aspect):max(24800,11900/cam.aspect)}
}
let flight=null,viewId='home',selected=null,touring=false,idx=0,tourFrom=0,labels=true
const view=id=>{viewId=id;for(let k of ['home','all','plan'])pressed(k,k===id)}
function pose(){
  sph.setFromVector3(v.copy(cam.position).sub(focus))
  return {x:focus.x,z:focus.z,ty:focus.y,yaw:sph.theta,elev:PI/2-sph.phi,dist:sph.radius}
}
function set(p){
  focus.set(p.x,p.ty,p.z)
  cam.position.setFromSphericalCoords(p.dist,PI/2-p.elev,p.yaw).add(focus)
  cam.lookAt(focus);controls.update();needs=true
}
const easing=t=>t*t*(3-2*t)
function fly(to,ms=1150){
  let from=pose(),dy=to.yaw-from.yaw
  while(dy>PI)dy-=PI*2;while(dy<-PI)dy+=PI*2
  flight={from,to:{...to,yaw:from.yaw+dy},t0:performance.now(),ms};needs=true
}
function updateFlight(t){
  const {from,to,t0,ms}=flight,progress=max(0,min(1,(t-t0)/ms)),mix=easing(progress),p={}
  for(let k of ['x','z','yaw','elev','ty','dist'])p[k]=from[k]+(to[k]-from[k])*mix
  p.dist+=sin(mix*PI)*min(3000,.39*Math.hypot(from.x-to.x,from.z-to.z))
  set(p);if(progress>=1)flight=null
}
function clearSelection(){
  selected=null;$('place').hidden=true
  for(const [p,b] of buttons)b.setAttribute('aria-pressed','false')
  for(const [,el] of pins)el.classList.remove('hot')
  $('query').value='';needs=true
}
function cancel(){
  flight=null;touring=false;$('tour').innerHTML=icon('play')+'自动漫游';$('tick').hidden=true
}
function go(p,auto=false){
  if(!auto)cancel()
  clearSelection();view('');selected=p
  for(const [q,b] of buttons)b.setAttribute('aria-pressed',String(q===p))
  for(const [q,b] of pins)b.classList.toggle('hot',q===p)
  $('place').hidden=false;$('title').textContent=p.name;$('desc').textContent=p.info
  $('matches').hidden=true;$('query').blur()
  const dest={...p,dist:p.dist*(mq()?1.44:1)}
  fly(dest,auto?1950:1200)
}
function reset(which='home'){
  cancel();clearSelection();view(which);fly(which==='all'?whole():home())
}
$('closePlace').onclick=()=>{cancel();clearSelection()}
$('all').onclick=()=>reset('all');$('home').onclick=$('brand').onclick=()=>reset()
$('plan').onclick=()=>{
  cancel();const p=pose(),top=viewId==='plan'
  fly({...p,yaw:top?.25:0,elev:top?.62:1.57055},650);view(top?'':'plan')
}
$('compass').onclick=()=>{cancel();fly({...pose(),yaw:0},600)}
function zoom(f){cancel();fly({...pose(),dist:min(32000,max(80,pose().dist*f))},320);view('')}
$('plus').onclick=()=>zoom(.68);$('minus').onclick=()=>zoom(1.47)
$('labels').onclick=()=>{labels=!labels;pressed('labels',labels);$('pinlayer').hidden=!labels;needs=true}
function clean(){let b=document.body.classList.toggle('clean');$('back').hidden=!b}
$('hide').onclick=$('back').onclick=clean
const tour=[0,5,4,3,2,7,1,10,9]
$('tour').onclick=()=>{
  if(touring){cancel();return}
  cancel();touring=true;idx=0;tourFrom=performance.now();$('tour').innerHTML=icon('stop')+'结束漫游';$('tick').hidden=false;go(points[tour[0]],true)
}
function moveTour(t){
  let progress=(t-tourFrom)/6300
  $('tick').style.transform='scaleX('+min(1,progress)+')'
  if(progress>1){idx++;if(idx===tour.length){reset('all');return}
    tourFrom=t;go(points[tour[idx]],true)
  }else if(!flight){
    const p=points[tour[idx]];set({...pose(),yaw:p.yaw+max(0,progress-.31)*.65})
  }
}
const q=$('query'),results=$('matches')
function find(){
  let str=q.value.trim();results.replaceChildren();results.hidden=false
  let hits=allPoints.filter(p=>p.name.includes(str)||p.short.includes(str)||(str.includes('威斯汀')&&p.i===0))
  for(const p of hits.slice(0,12)){
    const b=document.createElement('button');b.textContent=p.name
    const small=document.createElement('small');small.textContent=p.i===90?'道路':'地标';b.append(small);b.onclick=()=>go(p);results.append(b)
  }
  if(!hits.length){const hint=document.createElement('p');hint.textContent='未找到，试试「中兴大道」';results.append(hint)}
}
q.oninput=q.onfocus=find
q.onkeydown=e=>{if(e.key==='Enter')results.querySelector('button')?.click();if(e.key==='Escape'){q.blur();results.hidden=true}}
document.addEventListener('pointerdown',e=>{if(!$('searchBox').contains(e.target))results.hidden=true})
controls.addEventListener('start',()=>{cancel();view('')})
controls.addEventListener('change',()=>needs=true)
document.addEventListener('keydown',e=>{
  if(document.activeElement===q||$('info').open)return
  if(e.key==='/'){e.preventDefault();q.focus()}
  if(e.key.toLowerCase()==='h')clean()
  if(e.key==='Escape'){cancel();clearSelection();if(document.body.classList.contains('clean'))clean()}
  if(e.key==='+'||e.key==='=')zoom(.68);if(e.key==='-')zoom(1.47)
  if(e.key.startsWith('Arrow')){
    const p=pose(),x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),z=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
    cancel();fly({...p,x:p.x+(x*cos(p.yaw)+z*sin(p.yaw))*p.dist*.12,z:p.z+(z*cos(p.yaw)-x*sin(p.yaw))*p.dist*.12},220)
  }
})
const ray=new T.Raycaster(),mouse=new T.Vector2()
function aim(e){
  mouse.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(mouse,cam)
}
let down
stage.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]})
stage.onclick=e=>{
  if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)return
  aim(e);let hit=ray.intersectObjects(blocks,false)[0]
  let p=points.find(p=>p.name===hit?.object.name);if(p)go(p)
}
stage.ondblclick=e=>{
  aim(e)
  const hit=ray.intersectObjects(blocks,false)[0]?.point||ray.ray.intersectPlane(new T.Plane(new V(0,1,0)),new V())
  if(hit&&abs(hit.x)<4000&&abs(hit.z)<7600){cancel();clearSelection();fly({...pose(),x:hit.x,z:hit.z,ty:0,dist:max(320,pose().dist*.56)},660)}
}
const map=$('map'),ctx=map.getContext('2d'),cache=document.createElement('canvas')
cache.width=map.width;cache.height=map.height
const ct=cache.getContext('2d'),cx=map.width/2,cy=map.height/2+20,ratio=.034
function path(a){ct.beginPath();for(let k=0;k<a.length;k+=2)ct.lineTo(cx+a[k]*ratio,cy+a[k+1]*ratio)}
path(d.town[0]);ct.fillStyle='#aecab6';ct.fill();ct.strokeStyle='#689a84';ct.lineWidth=2;ct.stroke()
ct.fillStyle='#5594ac'
for(let p of d.water){path(p[0]);ct.fill()}
ct.lineWidth=1.4;ct.strokeStyle='#f2f2db'
for(let [k,w,a] of d.roads)if(k>=2){path(a);ct.stroke()}
path(d.rail);ct.strokeStyle='#486770';ct.lineWidth=3;ct.stroke()
function updateMini(){
  if(!map.offsetWidth)return
  ctx.clearRect(0,0,map.width,map.height);ctx.drawImage(cache,0,0)
  ctx.save();ctx.translate(cx+focus.x*ratio,cy+focus.z*ratio);ctx.rotate(pose().yaw)
  ctx.fillStyle='#cc412e41';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-32,-48);ctx.lineTo(32,-48);ctx.closePath();ctx.fill()
  ctx.beginPath();ctx.arc(0,0,10,0,PI*2);ctx.fillStyle='#cb462b';ctx.strokeStyle='white';ctx.lineWidth=4;ctx.fill();ctx.stroke();ctx.restore()
}
map.onclick=e=>{
  cancel();clearSelection();view('')
  fly({...pose(),x:(e.offsetX*3-cx)/ratio,z:(e.offsetY*3-cy)/ratio,dist:2050,ty:0,elev:.83})
}
function updatePins(p){
  const W=innerWidth,H=innerHeight,used=[]
  if(labels)for(let [item,el] of [...pins].sort(([a],[b])=>Number(b===selected)-Number(a===selected))){
    let display=true
    let at=v.set(item.x,item.h+2,item.z).project(cam)
    let x=(at.x+1)*W*.5,y=(1-at.y)*H*.5-49,w=item.name.length*12+20
    if(at.z>=1||at.z<0||x<w*.5+12||x>W-w*.5-12||y<(W<900?121:86)||y>H-142)display=false
    if(x<(W<680?167:260)&&y<155)display=false
    if(y>H-437&&x>W-60-w*.5)display=false
    if(W>900&&x<155&&y>H-285)display=false
    if(selected&&abs(x-W*.5)<235&&y>H-222)display=false
    if(item!==selected&&(item.i>5&&p.dist>1900&&![8,9,10].includes(item.i)||p.dist>9000&&![0,2,8,9,10].includes(item.i)))display=false
    if(used.some(([u,b,t])=>abs(x-u)<(w+t)*.5+12&&abs(y-b)<55))display=false
    el.hidden=!display
    if(display){used.push([x,y,w]);el.style.transform='translate3d('+round(x)+'px,'+round(y)+'px,0) translateX(-50%)'}
  }
  $('north').style.transform='rotate('+p.yaw+'rad)'
  const pix=p.dist*Math.tan(cam.fov*PI/360)*2/H
  const m=[2,5,10,20,50,100,200,500,1000,2000,5000].find(u=>u>pix*35)||5000
  $('scale').style.width=round(m/pix)+'px';$('metric').textContent=m>=1000?(m/1000)+' km':m+' m'
  updateMini()
}
// A train follows the public rail alignment. Skip its animation in a distant view.
const line=[],metres=[0],cars=[]
for(let i=0;i<d.rail.length;i+=2){
  const pt=new V(d.rail[i],16.5,d.rail[i+1]);if(i)metres.push(metres.at(-1)+pt.distanceTo(line.at(-1)));line.push(pt)
}
const railLen=metres.at(-1)
for(let k=0;k<7;k++){
  const car=new T.Group()
  for(let [y,height,col] of [[0,2.9,0xf7f6ea],[.33,1.1,0x275064],[-.73,.29,0x356c92]]){
    let obj=new T.Mesh(new T.BoxGeometry(21,height,y===0?3.5:3.63),new T.MeshLambertMaterial({color:col}));obj.position.y=y;car.add(obj)
  }
  scene.add(car);cars.push(car)
}
function train(t){
  let on=false
  for(let j=0;j<cars.length;j++){
    let f=(t*.033+2950-j*22)%railLen,ob=cars[j],i=1
    while(metres[i]<f)i++
    let a=line[i-1],b=line[i]
    ob.position.lerpVectors(a,b,(f-metres[i-1])/(metres[i]-metres[i-1]));ob.rotation.y=Math.atan2(a.z-b.z,b.x-a.x)
    let m=v.copy(ob.position).project(cam)
    if(abs(m.x)<1.15&&abs(m.y)<1.18&&m.z<1&&pose().dist<5200)on=true
  }
  return on
}
set(home());lighting(false);skyPosition(true)
window.addEventListener('resize',()=>{
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();r.setSize(innerWidth,innerHeight)
  if(viewId==='home')set(home());if(viewId==='all')set(whole());needs=true
})
let lastTrain=0,lastDraw=0
function loop(t){
  requestAnimationFrame(loop)
  if(document.hidden||mobile&&t-lastDraw<30)return
  if(flight)updateFlight(t)
  if(touring)moveTour(t)
  controls.update()
  if(t-lastTrain>100){lastTrain=t;if(train(t))needs=true}
  if(!needs)return
  const p=pose()
  dots.material.size=Math.min(112,Math.max(9,p.dist*.011))
  if(focus.y>p.dist*.72&&focus.y>0){cam.position.y-=focus.y-p.dist*.72;focus.y=p.dist*.72}
  cam.near=max(.65,p.dist*.023);cam.far=max(12000,p.dist+18000);cam.updateProjectionMatrix()
  scene.fog.near=p.dist*.86;scene.fog.far=p.dist+max(3200,min(14000,p.dist*1.5))
  skyPosition();r.render(scene,cam);updatePins(p)
  needs=false;lastDraw=t;$('splash').hidden=true
}
requestAnimationFrame(loop)
}
