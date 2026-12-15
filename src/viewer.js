import {nearby,pickedHouse,inspectionPose} from './nearby.js'
import {profile,forms,isCustom} from './dwellings.js'
import {gardenMaterial,canalReflection} from './estate-view.js'
import {residences} from './estates.js'
import {landCover,landMaterial} from './ground.js'
import {canopyMaterial} from './avenue-canopy.js'
import {greenery} from './foliage.js'
import {streetCamera} from './street-view.js'
import {windowMirror} from './shop-reflection.js'
import {streetMaterial,reflectedLight,contactShade,lampGlow} from './avenue-light.js'
import {avenueArt} from './avenue-art.js'
import {crown} from './diamond.js'
import {createTraffic} from './traffic.js'
import {streetLights} from './streets.js'
import {glazing,signs} from './glazing.js'
import {housing,homeYears} from './homes.js'
import {townAt,years,firstYear,dates} from './history.js'
import {shops} from './retail.js'
import basePlaces from '../data/places.json'
import districtPlaces from '../data/district-places.json'
import {districtHomes,workshops,replacements} from './districts.js'
import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {gunzipSync,strFromU8} from 'fflate'
import {makeModel,Mesh} from './model.js'
const $=id=>document.getElementById(id),{cos,sin,PI,max,min,abs,round}=Math
const icons={cube:'M12 2 2 7.5v10L12 23l10-5.5v-10L12 2M2 7.5l10 5.4 10-5.4M12 13v10M7 5l10 5.4',sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0',moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',extent:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M8 9h8v6H8Z',map:'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15',info:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 11v5m0-9v.6',search:'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0M15 15l6 6',plus:'M12 4v16M4 12h16',minus:'M4 12h16',pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',play:'M6 4 20 12 6 20Z',stop:'M6 5h12v14H6Z',screen:'M9 3H3v6m18 0V3h-6M3 15v6h6m6 0h6v-6',x:'M5 5 19 19M5 19 19 5'}
const icon=(key,size=17)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(['stop','play'].includes(key)?'currentColor':'none')+'" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="'+icons[key]+'"/></svg>'
document.querySelectorAll('i[data-ic]').forEach(el=>el.outerHTML=icon(el.dataset.ic))
const source=JSON.parse(strFromU8(gunzipSync(Uint8Array.from(atob(PACK),c=>c.charCodeAt(0)))))
let d=townAt(source,2026)
$('stats').textContent='镇域模型约 '+d.area+' km²，采用 '+d.count.toLocaleString()+' 个建筑轮廓，另补建住宅组团。'
const pressed=(id,b)=>$(id).setAttribute('aria-pressed',String(b))
$('about').onclick=()=>$('info').showModal();$('closeInfo').onclick=()=>$('info').close()
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<760
const stage=$('stage'),gl=stage.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
if(!gl){
  $('splash').hidden=true;$('ui').hidden=true;$('fallback').hidden=false
  for(let i=1;i<=3;i++)$('image'+i).onclick=()=>{
    $('still').src=STILLS[i-1];$('stillLabel').textContent='2026 · 三维模型';$('still').alt='灯都古镇三维渲染图'
    for(const b of $('stillYears').children)b.setAttribute('aria-pressed','false')
  }
  $('still').src=STILLS[0]
  for(const [i,year] of years.entries()){
    const b=document.createElement('button');b.textContent=year
    b.onclick=()=>{
      for(const item of $('stillYears').children)item.setAttribute('aria-pressed',String(item===b))
      $('still').alt=year+' 年古镇卫星图';$('still').src=ARCHIVE[i];$('stillLabel').textContent=dates[i]+' · '+(i<4?'USGS Landsat':'Copernicus Sentinel-2')}
    $('stillYears').append(b)
  }
}else init()
function init(){
const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,innerWidth/innerHeight,2,50000),r=new T.WebGLRenderer({canvas:stage,context:gl,antialias:true,alpha:false})
r.setPixelRatio(min(devicePixelRatio,mobile?1.65:2));r.setSize(innerWidth,innerHeight,false)
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false
const controls=new OrbitControls(cam,stage)
controls.minDistance=42;controls.maxDistance=32000;controls.maxPolarAngle=PI*.471;controls.enableDamping=true;controls.dampingFactor=.14
controls.screenSpacePanning=false;controls.rotateSpeed=.65;controls.zoomSpeed=1.05
const sky=new T.HemisphereLight(0xeaf6ff,0xe3d4cb,1.62),sun=new T.DirectionalLight(0xfff1d7,2.03)
scene.add(sky,sun,sun.target)
sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?2048:4096);sun.shadow.bias=-.00014;sun.shadow.normalBias=.55;sun.shadow.radius=2
const V=T.Vector3,v=new V(),sph=new T.Spherical(),focus=controls.target
let lastShadow=new V(100000,0,0),shadowSpan=0
function skyPosition(force=false){
  const dist=cam.position.distanceTo(focus)
  let span=avenue.active?max(cam.position.y<4?88:155,cam.position.y*3.65):max(460,min(7600,dist*.86))
  sun.shadow.normalBias=avenue.active?.039:.55
  sun.shadow.bias=avenue.active?-.000009:-.00014
  if(!force&&lastShadow.distanceTo(focus)<span*.21&&abs(span-shadowSpan)<span*.34)return
  shadowSpan=span;lastShadow.copy(focus)
  const c=sun.shadow.camera
  c.left=-span;c.right=span;c.top=span;c.bottom=-span;c.near=1;c.far=span*5+3000;c.updateProjectionMatrix()
  sun.position.set(-.87,1.05,.56).multiplyScalar(span*1.36+400).add(focus);sun.target.position.copy(focus)
  r.shadowMap.needsUpdate=true
}
const tex={},materials={},blocks=[]
let needs=true
for(let [key,dat] of Object.entries(TX)){
  const t=new T.TextureLoader().load(dat,()=>{needs=true})
  t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;tex[key]=t
}
function mat(k){
  if(materials[k])return materials[k]
  if(k==='canopy')return materials[k]=canopyMaterial()
  if(k==='grove')return materials[k]=greenery()
  const par={vertexColors:true,side:T.DoubleSide}
  if(k==='garden')return materials[k]=gardenMaterial(par)
  if(k==='base'||k==='ground')return materials[k]=landMaterial(par)
  if(tex[k])par.map=tex[k]
  if(k==='village')par.emissiveMap=tex.wallLit
  if(tex[k+'Lit'])par.emissiveMap=tex[k+'Lit']
  const material=streetMaterial(k,par) || (k==='diamond'
    ?new T.MeshPhongMaterial({...par,specular:0xf7ffff,shininess:52})
    :new T.MeshLambertMaterial(par))
  // Illuminate the facets without flattening the contrast between cuts.
  if(k==='diamond')material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'totalEmissiveRadiance *= vColor.rgb;')
  }
  if(k==='wall'||k==='village'||k==='glass')glazing(material,k==='glass')
  return materials[k]=material
}
const bg=new T.Color(),haze=new T.Color()
const dome=new T.Mesh(new T.SphereGeometry(9000,24,12),new T.ShaderMaterial({
  uniforms:{zenith:{value:bg},horizon:{value:new T.Color()}},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader:`varying vec3 dir;uniform vec3 horizon,zenith;
    float noiseSky(vec2 p){
      vec2 grid=floor(p),s=fract(p);
      s=s*s*(3.-2.*s);
      float n=dot(grid,vec2(1.,113.));
      vec4 values=fract(sin(n+vec4(0.,1.,113.,114.))*7344.67);
      return mix(mix(values.x,values.y,s.x),mix(values.z,values.w,s.x),s.y);
    }
    void main(){
      vec3 ray=normalize(dir);
      float altitude=ray.y;
      vec3 tint=mix(horizon,zenith,smoothstep(-.07,.62,altitude));
      if(altitude>.0){
        vec2 p=ray.xz*vec2(1.8,2.5)/(altitude+.09);
        float field=.52*noiseSky(p)+.26*noiseSky(p*2.35)
                    +.14*noiseSky(p*5.2)+.08*noiseSky(p*11.);
        float haze=smoothstep(.39,.77,field)*smoothstep(.035,.28,altitude);
        tint=mix(tint,horizon,haze*.56);
      }
      gl_FragColor=vec4(tint,1.);
      #include <colorspace_fragment>
    }`
}))
dome.frustumCulled=false;dome.renderOrder=50;scene.add(dome)
scene.background=bg;scene.fog=new T.Fog(0xd8e7ea,2700,8200)
// Low-intensity pools along mapped primary roads, omitted from the static mesh.
const lightCanvas=document.createElement('canvas')
lightCanvas.width=lightCanvas.height=64
const lightCtx=lightCanvas.getContext('2d'),grad=lightCtx.createRadialGradient(32,32,0,32,32,32)
for(const [stop,color] of [[0,'#ffffee'],[.13,'#ffe5ad'],[.38,'#ffb55688'],[.68,'#ff9d4522'],[1,'#ff923100']])grad.addColorStop(stop,color)
lightCtx.fillStyle=grad;lightCtx.fillRect(0,0,64,64)
const mirror=windowMirror(r,scene,cam,sun,sky,dome,mobile)
const reflect=canalReflection(r,scene,cam,sun,sky,dome,mobile)
const city=new T.Group()
scene.add(city)
let loadedYear=0,dots,traffic,art,pools,pendants
function addMesh(m,pick=true){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(m.pos,3))
  geo.setAttribute('normal',new T.BufferAttribute(m.norm,3))
  geo.setAttribute('color',new T.BufferAttribute(m.col,4,true))
  geo.setIndex(new T.BufferAttribute(m.ind,1))
  if(m.uv)geo.setAttribute('uv',new T.BufferAttribute(m.uv,2))
  const ob=new T.Mesh(geo,mat(m.kind));ob.name=m.name
  ob.castShadow=['village','wall','glass','tree','solid','visitor','roof','diamond','grove','canopy','shed','clay','sheet'].includes(m.kind);ob.receiveShadow=true
  if(m.name==='灯都华庭'&&!['water','ground','garden'].includes(m.kind))ob.layers.enable(2)
  if(m.hits)ob.userData.hits=m.hits
  if(pick&&(ob.castShadow||m.hits))blocks.push(ob)
  city.add(ob)
  return ob
}

let closeUp
function install(){
  landCover(ARCHIVE[years.indexOf(d.year)],()=>{needs=true})
  const kept=new Set(Object.values(materials)),disposed=new Set()
  city.traverse(ob=>{
    if(ob.isInstancedMesh)ob.dispose()
    if(ob.geometry&&!disposed.has(ob.geometry)){disposed.add(ob.geometry);ob.geometry.dispose()}
    const m=ob.material
    if(m&&!kept.has(m)&&!disposed.has(m)){disposed.add(m);m.map?.dispose();m.dispose()}
  })
  blocks.length=0;city.clear()
  for(const m of makeModel(d,true))addMesh(m)
  closeUp=d.year>=2025?nearby(d,mobile,m=>addMesh(m,false)):null
  const lights=new T.BufferGeometry()
  const bulbs=streetLights(d)
  lights.setAttribute('position',new T.Float32BufferAttribute(bulbs,3))
  pools=d.year>=2025?reflectedLight(city,bulbs):null
  art=d.year>=2025?avenueArt(city,d):null
  dots=new T.Points(lights,new T.PointsMaterial({size:28,map:new T.CanvasTexture(lightCanvas),transparent:true,blending:T.AdditiveBlending,opacity:.93,depthWrite:false}))
  city.add(dots)
  if(d.year>=2025){signs(city);contactShade(city)}
  traffic=d.year>=2025?createTraffic(city,d,mobile):null
  pendants=d.year>=2025?lampGlow(city):null
  mirror.register(city)
  loadedYear=d.year
}
let night=false
function lighting(b){
  if(dots)dots.visible=b
  if(pools)pools.visible=b
  if(pendants)pendants.material.opacity=b?.64:.18
  art?.(b)
  night=b;document.body.classList.toggle('night',b);pressed('night',b);pressed('day',!b)
  bg.set(b?0x091329:0x529bd2);haze.set(b?0x152644:0xd5e8ee);scene.fog.color.copy(haze)
  dome.material.uniforms.horizon.value.set(b?0x26334d:0xfff4df)
  sky.color.set(b?0x8397e1:0xe5f4ff);sky.groundColor.set(b?0x595481:0xe6d3bf);sky.intensity=b?.39:1.31
  sun.color.set(b?0x9cbfff:0xffeed2);sun.intensity=b?.46:2.48
  for(const [k,m] of Object.entries(materials)){
    m.emissive.set(0);m.color.set(0xffffff)
    if(k==='backdrop'){m.emissive.set(0xffdbb4);m.emissiveIntensity=b?1.8:1.14}
    if(k==='shopGlass'&&b)m.color.set(0x132541)
    if(k==='display'){m.emissive.set(0xffffff);m.emissiveIntensity=b?1.65:.68}
    if(k==='visitor'&&b)m.emissive.set(0x10131d)
    if(k==='paving'&&b){m.emissive.set(0x161924);m.emissiveIntensity=1}
    if(k==='ice'&&b){m.emissive.set(0xa6dbff);m.emissiveIntensity=1.55}
    if(k==='diamond'){m.emissive.set(0xe1faff);m.emissiveIntensity=b?1.36:.19}
    if(b){
      if(k==='shed'){m.emissive.set(0xe5f8ff);m.emissiveIntensity=.56}
      if(k==='wall'||k==='village'||k==='glass'){m.emissive.set(0xffffff);m.emissiveIntensity=k==='glass'?.91:.69}
      if(k==='light'){m.emissive.set(0xffb444);m.emissiveIntensity=1.58}
      if(k==='road'){m.emissive.set(0x24202a)}
      if(k==='line'){m.emissive.set(0xffdfad);m.emissiveIntensity=.10}
      if(k==='grove'||k==='canopy')m.emissive.set(0x08120e)
      if(k==='water'){m.color.set(0x548eca);m.emissive.set(0x082643)}
    }else if(k==='light')m.color.set(0xfdf0e0)
  }
  needs=true;updateMini()
}
$('day').onclick=()=>lighting(false);$('night').onclick=()=>lighting(true)
// Reference points use the same projector as the map mesh.
let points=[
 ['利和中心','利和中心',735,-.68,.36,136,'305 米的玻璃主塔，南侧是万腾灯博，东侧为幸福华庭。'],
 ['华艺广场','华艺广场',680,.96,.47,76,'中兴大道与岐江公路交会处，裙楼用弧形转角和屋顶花园表现。主楼高度为近似值。'],
 ['星光联盟','星光联盟',620,-.74,.58,24,'中兴大道沿线的大型灯饰卖场。浅色竖向立面围合中央采光顶。'],
 ['灯都生态湿地公园','湿地公园',1180,.46,.73,0,'水面、岛屿和步道按公开地图建模，树木为示意布置。',[902,-48,3]],
 ['灯都古镇会议展览中心','会展中心',620,-.92,.59,10,'灯博会主会场。三跨展厅及弧形门厅按公开照片简化。'],
 ['古镇站','古镇站',560,.27,.5,12,'广珠城际江门支线的高架车站。列车动画仅作演示。'],
 ['古镇灯饰大厦','灯饰大厦',480,-.11,.48,40,'与星光联盟相邻的双塔建筑，位于古镇镇政府北面。'],
 ['苏炳添体育馆','苏炳添体育馆',420,.26,.65,15,'沿镇中心公共空间布置，采用椭圆形穹顶表现。'],
 ['大信新都汇','大信新都汇',734,.06,.66,12,'沿新兴大道向西南看，过长安路口就是富都花园。商场北侧隔街还有两片住宅。'],
 ['海洲片区','海洲',2150,-.28,.84,0,'从海洲市场看向北面的沿河村落，南面是东岸西路。点搜索框里的「海洲」浏览更多地点。',[-992,-5120,15]],
 ['外海大桥','外海大桥',1580,-.69,.76,0,'西江上的公路桥。模型在古镇镇界处截断。',[-1758,2162,4]],
 ['古镇镇政府','古镇镇政府',480,.73,.58,10,'古镇镇中心，附近有灯饰大厦与人民广场。'],
 ['光立方','光立方',520,-.63,.59,13,'与苏炳添体育馆相邻的灯饰商业建筑。'],
 ['万腾灯博','万腾灯博',860,-.47,.54,23,'位于利和中心塔楼南侧，毗邻古镇站。点「全镇街景」中的「城南」可看临街入口。'],
 ['利和幸福华庭','幸福华庭',885,.12,.34,65,'两排住宅按公开楼盘资料估建，楼位和南排逐栋高度有误差。',[1650,1900,155]],
 ['时代广场','时代广场',254,-2.56,.24,44,'街角拱门上方的塔冠托着一颗切面钻石。钻石尺寸和配色为估绘。',[crown.x,crown.z,d.landmarks['时代广场'][2]+crown.rise]],
 ['银泉广场','银泉广场',310,2.41,.38,45,'银泉酒店所在的商业楼，金色塔尖与时代广场隔街相望。塔楼高度为估算。',[-582,383,106]],
 ['华丰汇','华丰汇',375,-.16,.39,45,'中山华丰汇购物中心。斜向塔楼落在商业裙楼东侧，西侧设有大面积采光顶。楼高为估算。',[-266,1309,108]],
 ['利和北楼','利和北楼',310,2.51,.42,53,'利和中心东侧的北楼，名称按模型方位标示。'],
 ['利和南楼','利和南楼',310,.41,.39,53,'利和中心东侧的南楼，名称按模型方位标示。'],
 ['中兴大道街景','街景',103,-.092,.116,3.6,'沿中兴大道看车流，左侧为世贸新天地一带，右侧为星光联盟。切换夜景可看车灯。',[-46.5,86,1]],
 ['曹步片区','曹步',2460,.34,.77,0,'从曹一、曹二到曹三，可看大信新都汇附近的住宅和沿路厂房。点搜索框里的「曹步」浏览更多地点。',[1038,-1580,21]]
].map(([name,short,dist,yaw,elev,ty,info,xyz],i)=>{
  const [x,z,h]=xyz||d.landmarks[name]
  return {name,short,dist,yaw,elev,ty,info,x,z,h:name==='华艺广场'?198:h,i}
})
const categories={商场:['时代广场','银泉广场','华丰汇','利和中心','星光联盟','华艺广场','光立方','万腾灯博','大信新都汇'],楼盘:['利和幸福华庭'],办公:['利和北楼','利和南楼','古镇灯饰大厦','古镇镇政府']}
const aliases={'时代广场':'灯都时代广场 钻戒 钻石','星光联盟':'星光联盟全球品牌灯饰中心','华丰汇':'中山华丰汇购物中心','利和中心':'中山利和威斯汀酒店','利和幸福华庭':'利和·幸福华庭','万腾灯博':'利和灯博中心 利和灯博 万腾灯博中心','中兴大道街景':'全镇街景 逛古镇 街上 车辆 汽车 车流'}
for(const p of points){
  p.category=Object.keys(categories).find(k=>categories[k].includes(p.name))||'地标'
  p.alias=aliases[p.name]||''
}
function contains(a,x,z){
  let inside=false
  for(let j=a.length-2,i=0;i<a.length;j=i,i+=2){
    if((a[i+1]>z)!==(a[j+1]>z)&&x<(a[j]-a[i])*(z-a[i+1])/(a[j+1]-a[i+1])+a[i])inside=!inside
  }
  return inside
}

const districtNames={
  '海洲':['海洲片区','海都广场','海洲市场','海洲健身广场','海洲医院','万科城','魏氏宗祠','欧氏宗祠','水月宫'],
  '曹步':['曹步片区','大信新都汇','中山古镇雅居乐花园','中山市曹步初级中学','曹三学校','曹一小学','曹一公园','首龙新村']
}
const locations=[
  ...basePlaces,
  ...districtHomes.map(({name,place,district,first})=>({
    name,category:'街区',note:'按影像估绘的住宅，名称表示方位。',...place,district,first
  })),
  ...workshops.filter(s=>s.name!=='海洲 · 北海工业区').map(({name,first,buildings})=>{
    const mean=k=>buildings.reduce((sum,b)=>sum+b[k],0)/buildings.length
    const x=mean(0),z=mean(1)
    const radius=Math.max(...buildings.map(([u,v,w,h])=>Math.hypot(x-u,z-v)+Math.hypot(w,h)/2))
    return {name,x,z,first,category:'厂区',district:name.startsWith('海洲')?'海洲':'曹步',
      h:Math.max(...buildings.map(b=>b[5])),dist:Math.max(320,radius*3.1),
      note:'按屋顶轮廓和方向补绘的厂房。名称用于方位识别，屋高与外观为估计。'}
  }),
  ...districtPlaces
]
for(const name of Object.keys(housing))if(!locations.some(p=>p.name===name))locations.push({name,category:'楼盘'})
for(const loc of locations){
  const named=points.find(p=>p.name===loc.name)
  if(named){named.ring=loc.ring;continue}
  const {name,category,ring,approx}=loc
  const residence=residences[name]
  const [x,z,roof]=housing[name]||shops[name]||[loc.x,loc.z,residence?.[1]||0]
  let h=roof||loc.h||0,span=0
  if(ring)for(let j=0;j<ring.length;j+=2)span=max(span,Math.hypot(ring[j]-x,ring[j+1]-z))
  if(!h)for(const [height,,[a]] of d.build){
    if(abs(x-a[0])>span+250||abs(z-a[1])>span+250)continue
    if(contains(a,x,z)||(ring&&contains(ring,a[0],a[1])))h=max(h,height)
  }
  if(name==='银泉酒店')h=68
  if(name==='中山利和威斯汀酒店')h=305
  if(name==='中山利和希尔顿花园酒店')h=95
  if(name==='灯都时代酒店')h=61
  const dist=residence?residence[2]:roof?max(610,span*2.9):max(295,span*3.25,h*2.7,approx?480:0)
  const info=loc.district&&loc.note?loc.note:residence?residence[3]:shops[name]?'按街区影像细化的商业建筑，裙楼和塔楼高度为估算。':name==='万科金域国际'?'根据影像估建可辨的住宅，未将所有规划楼栋视为已建成。':
    name==='万科中央公园'?'同益路两侧的住宅组团，楼位和层数为估算。':roof?'按影像和公开资料估建住宅组团，楼高及楼位为示意。':
    loc.note||(approx?'根据公开地点资料估计位置，可查看周边街区。':ring?'按公开地图范围定位，可点选范围内的建筑。':'根据公开地图上的地点标记定位，楼位可能有偏差。')
  points.push({...loc,x,z,h,alias:name==='灯都华庭'?'灯都华庭别墅 临水别墅 灯都华庭联排':name==='世贸新天地'?'世贸商业广场':loc.alias,short:name,dist:loc.dist||dist,yaw:residence?-.16:.32,elev:residence?.76:roof?.48:.66,ty:h*.36,i:points.length,info})
}
for(const p of points){
  p.district??=Object.keys(districtNames).find(k=>districtNames[k].includes(p.name))
  if(p.name==='北海工业区')Object.assign(p,{dist:700,elev:.74})
  if(p.name==='海洲万科城南侧民居')Object.assign(p,{dist:430,elev:.64,yaw:.48})
  if(p.name==='海洲魏氏宗祠周边民居')Object.assign(p,{dist:360,elev:.86,yaw:.3})
  if(p.name==='富都花园')Object.assign(p,{dist:636,yaw:-.36,elev:.68,ty:18})
}
const streets=d.named.map(([name,[x,z]])=>({name,short:name,dist:1230,yaw:0,elev:1.11,ty:0,x,z,h:1,category:'道路',info:'定位到这条道路在模型内最长一段的中点。'}))
const allPoints=points.concat(streets)
const streetView=points.find(p=>p.name==='中兴大道街景')
const pins=[],buttons=[]
for(const p of points){
  let el=document.createElement('button');el.className='pin';el.textContent=p.approx&&!housing[p.name]?p.name+'附近':p.name;el.hidden=true
  el.dataset.kind=p.category
  el.onclick=()=>go(p);$('pinlayer').append(el);pins.push([p,el])
}
for(const p of [streetView,points[13],...points.slice(15,18),...points.slice(0,6)]){
  const b=document.createElement('button')
  b.textContent=p.short;b.onclick=()=>go(p)
  if(p===streetView)b.className='visit'
  $('dock').append(b);buttons.push([p,b])
}
const mq=()=>innerWidth<680
function home(){
 return mq()?{x:224,z:1060,ty:40,yaw:.70,elev:.64,dist:5770}:{x:622,z:1365,ty:54,yaw:.36,elev:.49,dist:3530}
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
const avenue=streetCamera(stage,cam,controls,icon,()=>{needs=true},()=>{
  const [x,z]=avenue.centre
  avenue.close();cancel();clearSelection();view('')
  set({x,z,ty:12,dist:mq()?676:448,elev:.76,yaw:-.43})
})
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
const diamondButton=$('diamondView')
let diamondDetail=false
const extraStops={
  '富都花园':'fudu','大信北侧住宅':'daxinnorth','海洲万科城南侧民居':'pondhomes','海洲魏氏宗祠周边民居':'weihomes',
  '北海工业区':'beihai','海洲 · 环镇北路北侧厂区':'huanzhen','曹步 · 曹三工业大道厂区':'caosan','曹步 · 曹安南路东侧厂区':'caoan',
  '乐丰花园':'lefeng','裕豪新村':'yuhao','首龙新村':'shoulong','新兴新村':'xinxing','万科金域国际':'jinyu','利和幸福华庭':'xingfu','保利和光尘樾':'poly','万科城':'vanke'}
const homeStop=name=>residences[name]?.[0]||extraStops[name]
const neighbours={'大信新都汇':'富都花园','富都花园':'大信新都汇','曹步片区':'大信新都汇','海洲片区':'海洲市场'}
const nearButton=$('nearPlace')
nearButton.onclick=()=>{
  const other=points.find(p=>p.name===neighbours[selected?.name])
  if(other&&isPresent(other))go(other)
}
function syncDetailButtons(){
  const other=points.find(p=>p.name===neighbours[selected?.name])
  nearButton.hidden=!other||!isPresent(other)
  nearButton.textContent=other?'看'+other.name:''
  const home=homeStop(selected?.name)
  $('estateView').hidden=!home||aerial||d.year<2025
  $('estateView').textContent=selected?.name==='灯都华庭'?'看别墅':selected?.category==='厂区'||selected?.category==='工业区'?'看厂房':selected?.approx?'看周边':'看小区'
  diamondButton.hidden=aerial||selected?.name!=='时代广场'
  diamondButton.textContent=diamondDetail?'看全楼':'看钻石'
}
function showDiamond(){
  if(aerial||selected?.name!=='时代广场')return
  stopYears();cancel()
  diamondDetail=true;syncDetailButtons()
  fly({x:crown.x,z:crown.z,ty:selected.h-6.4,dist:mq()?64:46,yaw:-2.42,elev:.106},930)
}
diamondButton.onclick=()=>diamondDetail?go(selected):showDiamond()
$('estateView').onclick=()=>go(streetView)
function clearSelection(){
  closeLanes()
  controls.minDistance=42
  nearButton.hidden=true
  $('estateView').hidden=true
  avenue.close()
  diamondDetail=false;diamondButton.hidden=true
  stop=null
  for(const b of $('years').children)b.classList.remove('suggest')
  pondIndex=-1
  if(marker){scene.remove(marker);marker.geometry.dispose();marker.material.dispose();marker=null}
  selected=null;$('place').hidden=true
  for(const [p,b] of buttons)b.setAttribute('aria-pressed','false')
  for(const [,el] of pins)el.classList.remove('hot')
  $('query').value='';needs=true
}
function cancel(){
  flight=null;touring=false;$('tour').innerHTML=icon('play')+'自动漫游';$('tick').hidden=true
}
function go(p,auto=false){
  if(!auto){stopYears();cancel()}
  const nearby=selected?.name==='万腾灯博'?'wanteng':homeStop(selected?.name)
  clearSelection();view('')
  if(p===streetView&&!auto&&!aerial){
    $('matches').hidden=true;$('query').blur()
    avenue.open(nearby||endpoint.get('stop'));skyPosition(true);return
  }
  selected=p;syncDetailButtons()
  for(const [q,b] of buttons)b.setAttribute('aria-pressed',String(q===p))
  for(const [q,b] of pins)b.classList.toggle('hot',q===p)
  $('place').hidden=false;$('title').textContent=displayName(p);$('desc').textContent=p.name==='富都花园'&&d.year===2015?'按 2011 年地基和 2016 年楼群推演北片施工，进度和楼层为示意。':d.year<2025?'当前为 '+d.year+' 年街区推演。使用现有轮廓示意当期位置，建筑外观与历史名称可能有差异。':p.info
  $('matches').hidden=true;$('query').blur()
  const spacing={'时代广场':1.46,'华丰汇':2.04,'银泉广场':1.74,'万科金域国际':1.75}
  const dest={...p,dist:p.dist*(mq()&&p!==streetView?(spacing[p.name]||1.44):1)}
  if(p.name==='富都花园'&&!aerial){
    dest.z=-2014
    dest.x=1325
    dest.dist=mq()?966:744
    dest.elev=mq()?.59:.64
  }
  if(p.name==='华丰汇')dest.x=-298
  if(p.name==='时代广场'&&mq())dest.ty=33
  if(aerial){previousPose=dest;return fly({...dest,ty:0,elev:PI/2,yaw:0,dist:max(760,dest.dist)},1200)}
  fly(dest,auto?1950:1200)
}
function reset(which='home'){
  cancel();clearSelection();view(which)
  fly(overview(which))
}
function overview(which){
  const target=which==='all'?whole():home()
  if(aerial)Object.assign(target,{ty:0,elev:PI/2,yaw:0,dist:which==='all'?max(25200,11900/cam.aspect):target.dist})
  return target
}
$('closePlace').onclick=()=>{cancel();clearSelection()}
$('all').onclick=()=>reset('all');$('home').onclick=$('brand').onclick=()=>reset()
$('plan').onclick=()=>{
  cancel();const p=pose(),top=viewId==='plan'
  fly({...p,yaw:top?.25:0,elev:top?.62:1.57055},650);view(top?'':'plan')
}
$('compass').onclick=()=>{cancel();fly({...pose(),yaw:0},600)}
function zoom(f){cancel();fly({...pose(),dist:min(32000,max(42,pose().dist*f))},320);view('')}
$('plus').onclick=()=>zoom(.68);$('minus').onclick=()=>zoom(1.47)
$('labels').onclick=()=>{labels=!labels;pressed('labels',labels);$('pinlayer').hidden=!labels;needs=true}
function clean(){let b=document.body.classList.toggle('clean');$('back').hidden=!b}
$('hide').onclick=$('back').onclick=clean
let tour=[]
const route=[15,16,17,2,7,1,0,13,14,5,4,3,10,21,8,points.findIndex(p=>p.name==='富都花园'),9]
for(const name of ['万科城','海都广场']){
  const place=points.find(p=>p.name===name)
  if(place)route.push(place.i)
}
$('tour').onclick=()=>{
  if(touring){cancel();return}
  stopYears();tour=route.filter(i=>isPresent(points[i]));if(!tour.length)return
  cancel();touring=true;idx=0;tourFrom=performance.now();$('tour').innerHTML=icon('stop')+'结束漫游';$('tick').hidden=false;go(points[tour[0]],true)
}
function moveTour(t){
  let progress=(t-tourFrom)/6300
  $('tick').style.transform='scaleX('+min(1,progress)+')'
  if(progress>1){idx++;if(idx===tour.length){reset('all');return}
    tourFrom=t;go(points[tour[idx]],true)
  }else if(!flight&&points[tour[idx]]!==streetView){
    const p=points[tour[idx]];set({...pose(),yaw:p.yaw+max(0,progress-.31)*.65})
  }
}
const q=$('query'),results=$('matches')
const normalize=str=>str.toLowerCase().replace(/[·\s（）()]/g,'')
let group='全部'
function find(){
  const str=normalize(q.value)
  const list=$('resultList')
  list.replaceChildren();results.hidden=false
  for(const b of $('filters').children)b.setAttribute('aria-pressed',String(b.textContent===group))
  let hits=allPoints.filter(p=>{
    if(!isPresent(p))return false
    if(districtNames[group]&&p.district!==group)return false
    if(group==='商场'&&!['商场','市场'].includes(p.category))return false
    if(group==='楼盘'&&p.category!=='楼盘')return false
    if(group==='其他'&&['商场','市场','楼盘','道路'].includes(p.category))return false
    if(group==='道路'&&p.category!=='道路')return false
    return [p.name,displayName(p),p.short,p.alias||'',p.district||'',p.category].some(s=>normalize(s).includes(str))
  })
  const priority=p=>p.name===q.value?2:p.name===group+'片区'||p.short===q.value?1:0
  if(str||districtNames[group])hits.sort((a,b)=>priority(b)-priority(a))
  for(const p of hits){
    const b=document.createElement('button'),label=document.createElement('span')
    label.textContent=displayName(p);b.append(label)
    const small=document.createElement('small');small.textContent=p.approx&&!housing[p.name]?'附近':p.category
    b.append(small);b.onclick=()=>go(p);list.append(b)
  }
  if(!hits.length){const hint=document.createElement('p');hint.textContent=d.year<2026?'本年份未收录，试试 2026 年或附近街道':'未收录匹配地点，试试附近街道';list.append(hint)}
  list.scrollTop=0
}
for(const b of $('filters').children)b.onclick=()=>{group=b.textContent;q.value='';q.blur();find()}
q.oninput=q.onfocus=()=>{group='全部';find()}
q.onkeydown=e=>{if(e.isComposing)return;if(e.key==='Enter')$('resultList').querySelector('button')?.click();if(e.key==='Escape'){q.blur();results.hidden=true}}
document.addEventListener('pointerdown',e=>{if(!$('searchBox').contains(e.target))results.hidden=true})
controls.addEventListener('start',()=>{cancel();view('')})
controls.addEventListener('change',()=>needs=true)
document.addEventListener('keydown',e=>{
  if(document.activeElement===q||$('info').open||$('changesList').open)return
  if(avenue.active&&e.key.toLowerCase()!=='h'){
    if(e.key==='Escape'&&document.body.classList.contains('clean'))clean()
    else if(!e.metaKey&&!e.altKey&&!e.ctrlKey)avenue.key(e.key)
    return
  }
  if(e.key==='/'){e.preventDefault();q.focus()}
  if(e.key.toLowerCase()==='h')clean()
  if(e.key==='Escape'){stopYears();cancel();clearSelection();if(document.body.classList.contains('clean'))clean()}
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
function lookAtHouse(id,instant=false){
  if(!Number.isInteger(id)||!d.build[id]||aerial||d.year<2025)return
  const site=replacements.get(id)
  if(site&&site.first<=d.year)return go(points.find(p=>p.name===site.name))
  if(isCustom(id,d.year)||!(d.timeline.build[id]&d.bit))return
  const b=profile(d,id),{form,floors}=b
  stopYears();cancel();clearSelection();view('')
  $('matches').hidden=true;$('query').blur()
  const label=d.blocks.fronts[id]&&form!==1?'沿街楼房':forms[form]
  $('place').hidden=false
  $('title').textContent=label+' · 约 '+floors+' 层'
  $('desc').textContent='按轮廓和估高生成。拖动画面可看侧面和屋顶，点邻楼可切换。'
  const target=inspectionPose(d,id,b,mobile)
  controls.minDistance=9
  if(instant)set(target)
  else fly(target,870)
}
let down
stage.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]})
stage.onclick=e=>{
  if(e.detail>1||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)return
  if(aerial||avenue.active)return
  if(laneMeshes.size)return pickLane(e)
  aim(e);let hit=ray.intersectObjects(blocks,false)[0]
  if(!hit)return
  const key=hit.object.name==='海洲 · 北海工业区'?'北海工业区':hit.object.name
  const p=points.find(p=>p.name===key)||points.find(p=>isPresent(p)&&p.ring&&contains(p.ring,hit.point.x,hit.point.z))
  if(p&&isPresent(p))return go(p)
  const id=pickedHouse(hit)
  if(id!==undefined&&d.year>=2025)lookAtHouse(id)
}
stage.ondblclick=e=>{
  if(avenue.active)return
  aim(e)
  const hit=(!aerial&&!laneMeshes.size&&ray.intersectObjects(blocks,false)[0]?.point)||ray.ray.intersectPlane(new T.Plane(new V(0,1,0)),new V())
  if(hit&&abs(hit.x)<4000&&abs(hit.z)<7600){
    cancel()
    if(!laneMeshes.size)clearSelection()
    fly({...pose(),x:hit.x,z:hit.z,ty:0,dist:max(laneMeshes.size?100:320,pose().dist*.56)},660)
  }
}
const map=$('map'),ctx=map.getContext('2d'),cache=document.createElement('canvas')
cache.width=map.width;cache.height=map.height
const ct=cache.getContext('2d'),cx=map.width/2,cy=map.height/2+20,ratio=.034
function path(a){ct.beginPath();for(let k=0;k<a.length;k+=2)ct.lineTo(cx+a[k]*ratio,cy+a[k+1]*ratio)}
function refreshMini(){
ct.clearRect(0,0,map.width,map.height)
path(d.town[0]);ct.fillStyle='#aecab6';ct.fill();ct.strokeStyle='#689a84';ct.lineWidth=2;ct.stroke()
ct.fillStyle='#5594ac'
for(let p of d.water){path(p[0]);ct.fill()}
ct.lineWidth=1.4;ct.strokeStyle='#f2f2db'
for(let [k,w,a] of d.roads)if(k>=2){path(a);ct.stroke()}
if(d.rail.length){path(d.rail);ct.strokeStyle='#486770';ct.lineWidth=3;ct.stroke()}
}
function updateMini(){
  if(!map.offsetWidth)return
  ctx.clearRect(0,0,map.width,map.height);ctx.drawImage(cache,0,0)
  ctx.save();ctx.translate(cx+focus.x*ratio,cy+focus.z*ratio);ctx.rotate(pose().yaw)
  ctx.fillStyle='#cc412e41';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-32,-48);ctx.lineTo(32,-48);ctx.closePath();ctx.fill()
  ctx.beginPath();ctx.arc(0,0,10,0,PI*2);ctx.fillStyle='#cb462b';ctx.strokeStyle='white';ctx.lineWidth=4;ctx.fill();ctx.stroke();ctx.restore()
}
map.onclick=e=>{
  cancel()
  if(!laneMeshes.size)clearSelection()
  view('')
  fly({...pose(),x:(e.offsetX*3-cx)/ratio,z:(e.offsetY*3-cy)/ratio,dist:laneMeshes.size?900:2050,ty:0,elev:laneMeshes.size?PI/2:.83})
}
function updatePins(p){
  const W=innerWidth,H=innerHeight,used=[]
  if(labels)for(let [item,el] of [...pins].sort(([a],[b])=>Number(b===selected)-Number(a===selected))){
    if(!isPresent(item)||aerial&&item!==selected){el.hidden=true;continue}
    let display=true
    let at=v.set(item.x,aerial?0:item.h+2,item.z).project(cam)
    let x=(at.x+1)*W*.5,y=(1-at.y)*H*.5-49,w=el.textContent.length*12+20
    if(!Number.isFinite(x+y)||at.z>=1||at.z<0||x<w*.5+12||x>W-w*.5-12||y<(W<900?121:86)||y>H-(H<=650?115:200))display=false
    if(x<(W<680?167:260)&&y<155)display=false
    if(y>H-437&&x>W-60-w*.5)display=false
    if(W>900&&x<155&&y>H-285)display=false
    if(!$('place').hidden&&abs(x-W*.5)<235&&y>H-(H<=650?175:307))display=false
    const limit=[0,2,8,9,10].includes(item.i)?Infinity:[1,3,4,5,15,16,17].includes(item.i)?9000:housing[item.name]||item.i===14?6100:
      ['商场','楼盘','市场'].includes(item.category)?3200:item.i<21?1900:1150
    if(item===streetView||item!==selected&&(p.dist>limit||p.dist<180||Math.hypot(item.x-p.x,item.z-p.z)>p.dist*1.1))display=false
    if(selected&&selected!==item&&neighbours[selected.name]!==item.name&&p.dist<770&&abs(x-W*.5)<min(W*.38,H*.29)&&abs(y-H*.5)<H*.23)display=false
    if(used.some(([u,b,t])=>abs(x-u)<(w+t)*.5+8&&abs(y-b)<(W<680?49:55)))display=false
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
// Georeferenced imagery on the same model plane. The town boundary is
// unchanged across all dates. Only one year's texture is held by the GPU.
const photoShape=new T.Shape()
for(let i=0;i<source.town[0].length;i+=2){
  const a=source.town[0]
  if(i===0)photoShape.moveTo(a[i],-a[i+1]);else photoShape.lineTo(a[i],-a[i+1])
}
const plane=new T.ShapeGeometry(photoShape),pos=plane.attributes.position
for(let i=0;i<pos.count;i++)plane.attributes.uv.setXY(i,(pos.getX(i)+3800)/7600,(pos.getY(i)+6200)/13600)
plane.rotateX(-PI/2)
const photo=new T.Mesh(plane,new T.MeshBasicMaterial({side:T.DoubleSide,fog:false}))
scene.add(photo);photo.visible=false
let imageYear=0,playing=false,nextYear=0,previousPose=null,pondIndex=-1,marker=null
const endpoint=new URLSearchParams(location.search)
if(document.body.dataset.walkPreview&&!location.search&&!location.hash){
  endpoint.set('place','全镇街景');endpoint.set('stop','walk')
}
const referencePoints=source.timeline.changes.slice().sort((a,b)=>b.area-a.area)
const startYear=Number(endpoint.get('year'))
let aerial=endpoint.get('layer')==='satellite'
const isPresent=p=>{
  if(p.category==='道路')return d.year>=2025||d.roadNames.has(p.name)
  if(p===streetView)return d.year>=2025
  if(p.name==='海洲片区'||p.name==='曹步片区')return true
  return d.year>=(p.first||homeYears[p.name]||shops[p.name]?.[3]||firstYear(p.name)||2025)
}
function displayName(p){
  if(p.name==='苏炳添体育馆'&&d.year<=2020)return '古镇体育馆'
  if((p.name==='银泉广场'&&d.year<=2015)||(p.name==='华丰汇'&&d.year<=2020))return p.name+'现址'
  return p.name
}
function captureText(){
  const i=years.indexOf(d.year)
  return aerial?dates[i]+' · '+(d.year<2020?'30':'10')+' m':d.year===2026?'2026 · 现状估建':d.year+' · 历史推演'
}
function showImage(){
  if(imageYear===d.year)return
  imageYear=d.year
  const y=d.year
  $('date').textContent='读取影像…'
  photo.material.map?.dispose()
  const tex=new T.TextureLoader().load(ARCHIVE[years.indexOf(y)],()=>{
    if(y!==imageYear)return
    $('date').textContent=captureText();needs=true
  },undefined,()=>{$('date').textContent='影像未加载'})
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  photo.material.map=tex;photo.material.needsUpdate=true
}
function syncTime(){
  const i=years.indexOf(d.year)
  for(const b of $('years').children)b.setAttribute('aria-pressed',String(Number(b.textContent)===d.year))
  $('date').textContent=captureText()
  $('credit').textContent=aerial?(i<4?'USGS Landsat · © OpenStreetMap contributors':'Copernicus Sentinel-2 · © OpenStreetMap contributors'):'© OpenStreetMap contributors · Overture · CMAB · ESA'
  $('help').textContent=aerial?'拖动平移　滚轮缩放　双击定位':'拖动旋转　右键平移　滚轮缩放　双击定位'
  for(const car of cars)car.visible=!aerial&&d.rail.length>0
  $('stats').textContent='镇域约 '+d.area+' km²。当前影像为 '+dates[i]+'，'+(i<4?'Landsat 30 米':'Sentinel-2 10 米')+'。'
  for(const [p,el] of pins)el.textContent=displayName(p)+(p.approx&&!housing[p.name]?'附近':'')
  for(const [p,b] of buttons){b.hidden=!isPresent(p);b.textContent=p===streetView?'全镇街景':p.short===p.name?displayName(p):p.short}
  $('tour').hidden=aerial||d.year<2015
  $('dock').hidden=aerial||d.year<2015
  syncDetailButtons()
  $('day').disabled=$('night').disabled=aerial
  $('plan').disabled=aerial
  $('lanes').hidden=aerial||d.year!==2026||!d.lanes?.length
  $('aerial').textContent=aerial?'三维图':'卫星图';pressed('aerial',aerial)
  $('matches').hidden=true
  city.visible=!aerial;photo.visible=aerial
  if(aerial)showImage()
  else if(loadedYear!==d.year){install();lighting(night);skyPosition(true)}
  if(pondIndex>=0)describePond()
  refreshMini();needs=true
}
function stopYears(){
  playing=false;$('cycle').innerHTML=icon('play');pressed('cycle',false)
  $('cycle').setAttribute('aria-label','按年份播放')
}
function chooseYear(year,auto=false){
  if(!auto)stopYears()
  if(touring)cancel()
  if(year===d.year)return
  if(pondIndex<0&&!stop)clearSelection()
  d=townAt(source,year)
  syncTime()
  if(playing)nextYear=performance.now()+3300
}
for(const year of years){
  const b=document.createElement('button');b.textContent=year;b.onclick=()=>chooseYear(year);$('years').append(b)
}
$('cycle').onclick=()=>{
  if(playing){stopYears();return}
  playing=true;pressed('cycle',true);$('cycle').innerHTML=icon('stop');$('cycle').setAttribute('aria-label','停止年份播放')
  chooseYear(d.year===2026?2000:years[years.indexOf(d.year)+1],true)
  nextYear=performance.now()+3300
}
function flatControls(on){
  controls.enableRotate=!on
  controls.screenSpacePanning=on
  controls.mouseButtons.LEFT=on?T.MOUSE.PAN:T.MOUSE.ROTATE
  controls.touches.ONE=on?T.TOUCH.PAN:T.TOUCH.ROTATE
}
function switchLayer(on){
  if(flight)set(flight.to)
  cancel();stopYears();closeLanes()
  flatControls(on)
  const p=pose()
  if(on){
    previousPose=p
    controls.maxPolarAngle=.0001
    set({...p,ty:0,yaw:0,elev:PI/2,dist:viewId==='all'?max(25200,11900/cam.aspect):max(700,p.dist)})
  }else{
    controls.maxPolarAngle=PI*.471
    const same=previousPose&&Math.hypot(previousPose.x-p.x,previousPose.z-p.z)<2
    const dist=same&&[700,760].some(r=>abs(p.dist-r)<.1)?min(p.dist,previousPose.dist):p.dist
    set({...p,dist,ty:same?previousPose.ty:0,yaw:same?previousPose.yaw:.16,elev:same?previousPose.elev:.81})
  }
  aerial=on
  view('');syncTime()
}
$('aerial').onclick=()=>switchLayer(!aerial)

// Compare the two road layers without rebuilding the town or moving the camera.
const laneMeshes=new Map(),examples=[...$('laneExamples').children]
const highlight=new T.MeshBasicMaterial({color:0x00d8af,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
let selectedLane=null
function dismissLane(){
  if(selectedLane){
    scene.remove(selectedLane)
    selectedLane.geometry.dispose()
    selectedLane.material.dispose()
    selectedLane=null
    needs=true
  }
  $('laneReadout').hidden=true
}
$('laneDismiss').onclick=dismissLane
function inspectLane(id){
  dismissLane()
  if(!Number.isInteger(id)||!d.lanes[id]||!laneMeshes.size)return
  const [k,w,a]=d.lanes[id]
  const [,signal]=d.laneSamples[id]
  let length=0
  for(let j=2;j<a.length;j+=2)length+=Math.hypot(a[j]-a[j-2],a[j+1]-a[j-1])
  const path=new Mesh('选中的估绘段','road')
  path.strip(a,1.28,w+.42,0xffffff)
  const geometry=new T.BufferGeometry()
  const {pos,ind}=path.finish()
  geometry.setAttribute('position',new T.BufferAttribute(pos,3))
  geometry.setIndex(new T.BufferAttribute(ind,1))
  selectedLane=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0xffac39,side:T.DoubleSide,depthTest:false}))
  selectedLane.renderOrder=4
  scene.add(selectedLane)
  const kind=['村镇巷道','厂区通道','小区通道'][k]
  $('laneName').textContent=kind+' #'+id+'　约 '+round(length)+' 米 · 估宽 '+w.toFixed(1)+' 米'
  $('laneBasis').textContent=signal>0?'附近有交通类像元，走向和通行情况待核实。':'据建筑间隙和硬化地面推断，未确认有路。'
  const ref=$('laneLink')
  ref.href='?lane='+id
  ref.title='打开此路段的独立链接'
  $('laneReadout').hidden=false
  needs=true
}
// Touch hit radius follows the camera scale, with a cap at town scale.
function pickLane(e){
  if($('laneAdded').getAttribute('aria-pressed')!=='true')return
  aim(e)
  const hit=ray.ray.intersectPlane(new T.Plane(new V(0,1,0),-.7),new V())
  if(!hit)return
  let best=min(7,(mq()?10:5)*pose().dist*2*Math.tan(cam.fov*PI/360)/innerHeight),id=-1
  for(const [i,[,w,a]] of d.lanes.entries())for(let j=2;j<a.length;j+=2){
    const x=hit.x-a[j-2],z=hit.z-a[j-1],u=a[j]-a[j-2],v=a[j+1]-a[j-1]
    const t=max(0,min(1,(x*u+z*v)/(u*u+v*v)))
    const distance=Math.hypot(x-u*t,z-v*t)-w/2
    if(distance<best){id=i;best=distance}
  }
  inspectLane(id)
}
function openLane(id){
  if(!Number.isInteger(id)||!d.lanes[id]||$('lanes').hidden)return
  showLanes(-1,true)
  for(const button of examples)button.setAttribute('aria-pressed','false')
  const a=d.lanes[id][2],l=a.length
  const span=Math.hypot(a[l-2]-a[0],a[l-1]-a[1])
  set({x:(a[0]+a[l-2])/2,z:(a[1]+a[l-1])/2,ty:0,yaw:0,elev:PI/2-.0001,dist:max(150,span*(mq()?4.6:2.5))})
  inspectLane(id)
}
function compareLanes(added){
  dismissLane()
  for(const ob of laneMeshes.keys()){ob.material=highlight;ob.visible=added}
  pressed('laneOriginal',!added);pressed('laneAdded',added)
  needs=true
}
function laneControls(on){
  flatControls(on)
  document.body.classList.toggle('onLanes',on)
  $('laneTools').hidden=!on
  pressed('lanes',on);$('lanes').textContent=on?'收起':'路网'
  $('lanes').title=on?'收起路网对比':'对比 2026 年补绘路网'
  $('plan').disabled=on
  $('help').textContent=on?'拖动平移　滚轮缩放　双击定位':'拖动旋转　右键平移　滚轮缩放　双击定位'
  needs=true
}
function closeLanes(){
  if(!laneMeshes.size)return
  dismissLane()
  for(const [ob,material] of laneMeshes){ob.material=material;ob.visible=true}
  laneMeshes.clear()
  laneControls(false)
}
function showLanes(index=-1,instant=false){
  if($('lanes').hidden)return
  const start=flight?.to||pose()
  cancel();stopYears()
  if(!laneMeshes.size){
    clearSelection()
    for(const ob of city.children)if(ob.name.startsWith('支路估绘'))laneMeshes.set(ob,ob.material)
    if(!laneMeshes.size)return
    laneControls(true)
  }
  view('plan')
  // A search or close-up view keeps its centre. A town-wide view opens on a village.
  if(index<0&&start.dist>2200)index=0
  for(const [i,button] of examples.entries())button.setAttribute('aria-pressed',String(index===i))
  const [x,z]=d.laneStops[index]||[start.x,start.z]
  const span=index<0?min(950,max(340,start.dist)):[350,550,430][index]*(mq()?1.45:1)
  const dest={x,z,ty:0,yaw:0,elev:PI/2-.0001,dist:span}
  compareLanes(true)
  if(instant)set(dest)
  else fly(dest,920)
}
for(const [i,button] of examples.entries())button.onclick=()=>showLanes(i)
$('lanes').onclick=()=>laneMeshes.size?closeLanes():showLanes()
$('laneOriginal').onclick=()=>compareLanes(false)
$('laneAdded').onclick=()=>compareLanes(true)

function describePond(){
  const p=referencePoints[pondIndex]
  $('place').hidden=false
  $('title').textContent='水面变化 · '+(pondIndex+1)+' / '+referencePoints.length
  const reads=p.water
  $('desc').textContent='旧水面范围内，2020 年约 '+reads[0]+'% 呈水体信号，2025 年 '+reads[1]+'%，2026 年 11 月 '+reads[3]+'%。可能已转为陆地或暂时干塘。'
}
function nextPond(index){
  stopYears();cancel()
  clearSelection();view('');pondIndex=index
  for(const b of $('years').children)b.classList.toggle('suggest',Number(b.textContent)>=2020)
  const p=referencePoints[index],a=source.water[p.i][0],pts=[]
  for(let i=0;i<a.length;i+=2)pts.push(new V(a[i],2,a[i+1]))
  marker=new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xff752e,depthTest:false,transparent:true}))
  marker.renderOrder=100;scene.add(marker)
  describePond()
  // Irregular former ponds can extend well past their interior sample point.
  const bounds=new T.Box3().setFromPoints(pts),center=bounds.getCenter(new V()),size=bounds.getSize(new V())
  const field=2*Math.tan(cam.fov*PI/360)
  const dist=max(600,Math.sqrt(p.area)*4.6,size.x/(cam.aspect*field*.64),size.z/(field*.43))
  fly({x:center.x,z:center.z,yaw:0,ty:0,dist,elev:aerial?PI/2:1.1},800)
}
$('pond').onclick=()=>nextPond((pondIndex+1)%referencePoints.length)

// All comparison stops remain in a fixed geographic position as the date changes.
const stops=[
  ['万科金域国际',2025,2026,1031,1960,820,'对照北侧亮带和阴影。2026 年的两处施工框架据此估画，具体楼栋和进度待核。'],
  ['保利和光尘樾',2025,2026,1300,586,880,'留意东侧住宅。模型把三处施工框架逐步补成带外墙的塔楼，完工时间为估计。'],
  ['万科中央公园',2020,2025,276,-75,1180,'同益路两侧从空地、绿地逐渐形成住宅组团。可切换卫星图对照。'],
  ['时代广场与银泉广场',2010,2015,-523,400,680,'看这处路口两侧的塔楼。模型按当期可辨认的主体展示，商场名称可能晚于建筑出现。'],
  ['华丰汇商圈',2010,2026,-285,1310,800,'对照商业裙楼、塔楼和周围街巷的变化。早年展示的是华丰汇所在位置。'],
  ['利和中心与古镇站',2000,2026,1320,2020,2140,'沿铁路线观察车站、商业综合体和周围住宅区。可逐档查看水塘与街区的变化。'],
  ['中山西环高速',2020,2025,2589,-487,2380,'看镇域东侧的高速公路走廊。2020 年档不绘制这条高速，2025 年档开始显示。']
]
let stop=null
function compare(s,instant=false){
  stopYears();cancel();clearSelection();view('')
  stop=s
  const [name,from,to,x,z,span,body]=s
  $('place').hidden=false;$('title').textContent=name+' · '+from+' / '+to
  $('desc').textContent=body
  for(const b of $('years').children)b.classList.toggle('suggest', [from,to].includes(Number(b.textContent)))
  const target={x,z,ty:0,yaw:.16,elev:.81,dist:span*(mq()?1.42:1)}
  if(aerial)Object.assign(target,{yaw:0,elev:PI/2})
  if(instant)set(target)
  else fly(target,950)
}
$('changes').onclick=()=>{stopYears();cancel();$('changesList').showModal()}
$('closeChanges').onclick=()=>$('changesList').close()
for(const s of stops){
  const b=document.createElement('button'),tag=document.createElement('span')
  b.textContent=s[0];tag.textContent=s[1]+' → '+s[2]
  b.append(tag);$('stops').append(b)
  b.onclick=()=>{$('changesList').close();compare(s)}
}

if(years.includes(startYear))d=townAt(source,startYear)
if(aerial){
  // Starting on a satellite view should not allocate the full town mesh.
  lighting(false)
  set(home());switchLayer(true)
}else{
  set(home());syncTime()
}
function openLocation(){
  const slug=new URLSearchParams(location.hash.slice(1)).get('place')||endpoint.get('place')
  const homeID=new URLSearchParams(location.hash.slice(1)).get('house')??endpoint.get('house')
  if(!slug&&homeID)return lookAtHouse(Number(homeID),true)
  if(!slug&&endpoint.get('lane')&&d.lanes[Number(endpoint.get('lane'))])return openLane(Number(endpoint.get('lane')))
  if(!slug&&endpoint.has('lanes'))return showLanes(['village','industry','estate'].indexOf(endpoint.get('lanes')),true)
  const key=slug==='灯都华庭别墅'?'灯都华庭':slug==='全镇街景'?'中兴大道街景':['利和灯博中心','利和灯博','万腾灯博中心'].includes(slug)?'万腾灯博':slug
  const p=allPoints.find(p=>p.name===key||p.short===key)
  if(p&&isPresent(p)){
    go(p)
    if(avenue.active)return
    if(!aerial&&d.year>=2025&&homeStop(p.name)&&(slug==='灯都华庭别墅'||endpoint.get('view')==='estate'))return go(streetView)
    if(!location.hash&&['diamond','ring'].includes(endpoint.get('view')))showDiamond()
    set(flight.to);flight=null
  }
}
openLocation()
if(endpoint.get('light')==='night')lighting(true)
const preset=stops.find(s=>s[0]===endpoint.get('focus'))
if(preset)compare(preset,true)
if(endpoint.has('pond'))nextPond(max(0,min(referencePoints.length-1,(parseInt(endpoint.get('pond'))||1)-1)))
window.addEventListener('hashchange',openLocation)
window.addEventListener('resize',()=>{
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();r.setSize(innerWidth,innerHeight,false)
  if(avenue.active)avenue.resize()
  else if(viewId==='home'||viewId==='all')set(overview(viewId))
  needs=true
})
let lastTrain=0,lastDraw=0
function loop(t){
  requestAnimationFrame(loop)
  if(document.hidden||mobile&&t-lastDraw<30)return
  if(playing&&t>=nextYear){
    if(d.year===2026)stopYears()
    else chooseYear(years[years.indexOf(d.year)+1],true)
  }
  if(flight)updateFlight(t)
  if(touring)moveTour(t)
  if(!avenue.active)controls.update()
  const needsUI=needs
  if(t-lastTrain>100){
    lastTrain=t
    if(!aerial&&d.rail.length&&train(t))needs=true
  }
  if(materials.water?.userData.clock)materials.water.userData.clock.value=(t%120000)*.001
  if(!aerial&&traffic?.(t,cam,focus,night,needs))needs=true
  if(!needs)return
  const p=pose()
  if(dots)dots.material.size=avenue.active?5.5:min(112,max(9,p.dist*.011))
  // Keep the roof in frame while orbiting close to its elevated centre.
  const maxFocus=Math.hypot(p.x-crown.x,p.z-crown.z)<18
    ?Math.max(source.landmarks['时代广场'][2]+crown.rise,p.dist*.72):p.dist*.72
  if(!avenue.active&&focus.y>maxFocus){cam.position.y-=focus.y-maxFocus;focus.y=maxFocus}
  cam.near=avenue.active?.29:max(.65,p.dist*.023);cam.far=avenue.active?2400:max(12000,p.dist+18000);cam.updateProjectionMatrix()
  scene.fog.near=p.dist*.86;scene.fog.far=p.dist+max(1150,min(14000,p.dist*1.65))
  if(avenue.active){
    scene.fog.near=134+cam.position.y*.95
    scene.fog.far=(night?1150:1640)+min(530,cam.position.y*3)
  }
  if(!aerial&&closeUp&&!flight&&closeUp(focus,p.dist))r.shadowMap.needsUpdate=true
  skyPosition()
  reflect(avenue.keyName==='villa',night,materials.water)
  if(pendants)pendants.visible=avenue.active&&cam.position.y<10&&Math.abs(cam.position.x)<95&&Math.abs(cam.position.z-90)<170
  mirror.render(avenue.active&&!aerial,night,materials.shopGlass,t)
  r.render(scene,cam);if(needsUI&&!avenue.active)updatePins(p)
  needs=false;lastDraw=t;$('splash').hidden=true
}
requestAnimationFrame(loop)
}
