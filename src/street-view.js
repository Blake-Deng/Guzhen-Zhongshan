import {origin,westFace} from './showrooms.js'

// A straight, clear strip on the forecourt, between display windows and
// scooter parking. Keep all camera positions in the same frame as the bays.
const eye=.58+1.65
export const walkPoint=u=>origin(westFace,u,10.35)
const walkStops=[
  ['walk','沿街看灯',69,59.8,3.12,3.1],
  ['entrance','西门雨棚',22,-2,5.7,2.8],
  ['treeline','大道树影',-9,-45,3.2,30],
  ['lookback','回望南街',-62,-35,3.9,3.2]
]
// Eye position and sightline in the town's local coordinates. A fixed eye
// lets visitors pan across a shop without orbiting through its wall.
export const viewpoints=[
  ['star','星光联盟',-79,6.55,239,-6,21,129,58,46],
  ['plaza','世贸新天地',-38,5.6,123,-88,12,88,61,48],
  ['shops','灯饰橱窗',-14.1,2.17,156,-4.7,3.32,147,62,49],
  ['road','街上车流',-55.7,5.6,202,-46.3,3.95,91,62,49],
  ['times','时代广场',-521,6,324,-473,31,400,75,59],
  ['yinquan','银泉广场',-465,29,232,-581,31,398,56,43],
  ['huafeng','华丰汇',-355,27,1460,-309,34,1348,65,53],
  ['huayi','华艺广场',-18,24,1851,-122,68,1637,66,59],
  ['park','灯都生态湿地公园',1176,156,218,832,2,-74,61,48,'湿地公园'],
  ['stadium','苏炳添体育馆',268,93,730,71,24,843,58,46,'体育馆'],
  ['wanwei','万维广场',1450,6,1077,1524,11,1022,56,45],
  ['expo','灯都古镇会议展览中心',2276,12,1281,2350,10,1148,57,44,'会展中心'],
  ['lihe','利和中心',1077,91,2300,1332,120,1898,54,44],
  ['rail','古镇站',1553,19,2203,1611,20,2137,58,47],
  ['wanteng','万腾灯博',1168,6.4,2040,1243,14.3,2047,55,41],
  ['river','外海大桥',-1860,70,2253,-1526,5,2002,55,42],
  ['daxin','大信新都汇',1698,14,-2341,1596,11,-2449,53,42],
  ['caoxing','曹兴中路',451,5.4,-947,510,5.6,-966,53,42],
  ['industry','曹三工业大道',1672,5,-689,1683,5,-614,55,45,'工业大道'],
  ['factory','曹三厂区',1290,76,-674,1661,5,-746,48,41],
  ['haidu','海都广场',-892,6,-4672,-923,18,-4719,65,49],
  ['dongan','东岸西路',-535,4.4,-4741,-587,5.1,-4737,59,46],
  ['vanke','万科城',-671,157,-4020,-960,24,-4414,57,44],
  ['haizhou','海洲街巷',-1143,106,-5696,-1382,13,-5860,57,45],
  ['villa','灯都华庭 · 临水别墅',249,8.35,1057,278,5.55,1043,67,37,'临水别墅'],
  ['islands','灯都华庭 · 水岸全景',381,203,1333,292,0,1017,62,49,'水岸全景'],
  ['terrace','灯都华庭 · 联排庭院',230,20,944,242,7,911,65,42,'联排庭院'],
  ['huating','灯都华庭 · 沿街高层',185,47,1197,147,28,1105,65,46,'沿街高层'],
  ['yiting','怡廷豪园',-207,115,376,-322,21,156,59,44],
  ['cuiying','翠盈明珠',26,100,1338,2,28,1176,63,46],
  ['jiangnan','江南海岸',-1850,135,1811,-1637,35,1663,62,46],
  ['liufang','六坊花园',-284,81,432,-178,21,393,58,43],
  ['yuhao','裕豪新村附近',-888,12.9,1369,-900,5.7,1398,66,46,'裕豪新村'],
  ['xinxing','新兴新村附近',-71,11.6,-941,-46.85,5.5,-930,64,42,'新兴新村'],
  ['shoulong','首龙新村附近',1590,10,-1358,1567.6,4.8,-1349,59,42,'首龙新村'],
  ['haizhouhomes','海洲民居',-1544,10,-5469,-1520,5.5,-5466,64,44],
  ['lefeng','乐丰花园附近',-185,61,-51,-149,21,-138,65,46,'乐丰花园'],
  ['jinyu','万科金域国际',885,136,2232,1025,42,1993,62,46,'金域国际'],
  ['xingfu','利和幸福华庭',1783,127,2109,1650,76,1894,67,49,'幸福华庭'],
  ['poly','保利和光尘樾',1328,128,827,1304,39,588,64,45,'保利和光'],
  ['fudu','富都花园',1487,122,-1926,1356,34,-2122,61,46],
  ['daxinnorth','大信北侧住宅',1850,181,-2627,1700,37,-2926,64,48,'大信北侧'],
  ['pondhomes','海洲万科城南侧民居',-833,53,-4094,-898,8,-4209,58,43,'临塘民居'],
  ['weihomes','海洲魏氏宗祠周边民居',-1209,83,-5764,-1307,5,-5875,60,44,'祠堂周边'],
  ['beihai','北海工业区',-2030,111,-5772,-2158,6,-5905,60,46,'北海'],
  ['huanzhen','环镇北路北侧厂区',60,132,-5349,178,7,-5512,63,48,'环镇北路'],
  ['caosan','曹三工业大道厂区',1857,95,-245,1717,7,-337,60,47,'曹三工业'],
  ['caoan','曹安南路东侧厂区',2131,162,-1119,2277,11,-1319,63,48,'曹安南路'],
  ...walkStops.map(([key,name,u,target,h,v])=>{
    const [x,z]=walkPoint(u),[tx,tz]=origin(westFace,target,v)
    return [key,name,x,eye,z,tx,h,tz,key==='walk'?86:69,52]
  })
]
export function streetCamera(stage,cam,controls,icon,redraw,exit){
  const el=id=>document.getElementById(id)
  const panels=el('streetButtons'),play=el('playStreet'),places=el('districts')
  const region=['中兴大道','灯都商圈','公园会展','城南沿江','曹步片区','海洲片区','灯都华庭','住宅小区','村居街巷','楼盘近景','曹步与海洲住宅','海洲与曹步厂区','星光联盟西侧']
  const count=viewpoints.length
  const firstWalk=count-walkStops.length,steps=el('walkSteps')
  const north=el('walkNorth'),south=el('walkSouth')
  let at=0,destination=0,frame=0,last=0
  function halt(){
    cancelAnimationFrame(frame);frame=0;destination=at
  }
  function advance(now){
    const step=Math.min(.1,(now-last)/1000)*2.4
    last=now
    at+=Math.max(-step,Math.min(step,destination-at))
    if(Math.abs(destination-at)<.001)at=destination
    north.disabled=at<=-73;south.disabled=at>=78
    aim()
    frame=at===destination?0:requestAnimationFrame(advance)
  }
  function stride(dir){
    if(current<firstWalk)return
    pause()
    destination=Math.max(-73,Math.min(78,at+dir*4))
    if(!frame){last=performance.now();frame=requestAnimationFrame(advance)}
  }
  north.onclick=()=>stride(-1);south.onclick=()=>stride(1)
  const pad=n=>String(n).padStart(2,'0')
  const pointers=new Map()
  let current=-1,yaw=0,pitch=0,fov=60,timer=0
  function aim(){
    let [, ,x,y,z]=viewpoints[current]
    if(current>=firstWalk)[x,z]=walkPoint(at)
    cam.position.set(x,y,z)
    const len=64*Math.cos(pitch)
    controls.target.set(x+len*Math.sin(yaw),y+64*Math.sin(pitch),z-len*Math.cos(yaw))
    cam.lookAt(controls.target);cam.fov=fov;cam.updateProjectionMatrix();redraw()
  }
  function show(index){
    halt()
    current=index
    steps.hidden=index<firstWalk
    if(!steps.hidden){
      at=destination=walkStops[index-firstWalk][2]
      north.disabled=south.disabled=false
    }
    const group=Math.floor(index/4)
    for(const [i,b] of [...places.children].entries())
      b.setAttribute('aria-pressed',String(i===group))
    const [key,name,x,y,z,u,h,v,tall,wide]=viewpoints[index]
    fov=cam.aspect<.86?tall:wide
    yaw=Math.atan2(u-x,z-v)+(key==='star'&&cam.aspect>1.1?.09:0)
    pitch=Math.atan2(h-y,Math.hypot(u-x,v-z))
    for(const [i,b] of [...panels.children].entries()){
      const j=group*4+i,[slug,title,,,,,,,,,short]=viewpoints[j]
      b.dataset.stop=slug;b.textContent=short||title
      b.setAttribute('aria-label',title)
      b.setAttribute('aria-pressed',String(index===j))
    }
    el('districtLabel').textContent=(index>=firstWalk?'步行 · ':'古镇镇 · ')+region[group]
    el('streetTitle').textContent=name
    el('streetIndex').textContent=pad(index+1)+' / '+count
    aim()
  }
  function pause(){
    clearInterval(timer);timer=0
    play.innerHTML=icon('play',16);play.setAttribute('aria-label','自动切换街景')
    play.title='自动切换街景';play.setAttribute('aria-pressed','false')
  }
  for(const [i,label] of ['中兴','商圈','会展','城南','曹步','海洲','华庭','住宅','村居','楼盘','街坊','厂区','步行'].entries()){
    const btn=document.createElement('button')
    btn.textContent=label;btn.title=region[i];btn.dataset.region=i
    btn.onclick=()=>{pause();show(i*4)}
    places.append(btn)
  }
  for(let i=0;i<4;i++){
    const btn=document.createElement('button')
    btn.onclick=()=>{pause();show(Math.floor(current/4)*4+i)}
    panels.append(btn)
  }
  play.onclick=()=>{
    if(timer)return pause()
    halt()
    play.innerHTML=icon('stop',16);play.setAttribute('aria-label','停止切换')
    play.title='停止切换';play.setAttribute('aria-pressed','true')
    timer=setInterval(()=>{if(!document.hidden&&!el('info').open)show((current+1)%count)},6400)
  }
  pause()
  el('leaveStreet').onclick=exit
  function zoom(factor){
    pause();fov=Math.min(90,Math.max(24,fov*factor));aim()
  }
  function drag(dx,dy){
    const perPixel=fov*Math.PI/(180*innerHeight)
    yaw-=dx*perPixel;pitch=Math.max(-.68,Math.min(1.32,pitch+dy*perPixel))
    aim()
  }
  function distance(){
    const [a,b]=pointers.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  stage.addEventListener('pointerdown',e=>{
    if(current<0)return
    pause();stage.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  })
  stage.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId)
    if(current<0||!p)return
    const before=pointers.size===2?distance():0
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    p.x=e.clientX;p.y=e.clientY
    if(before)zoom(before/Math.max(1,distance()))
    else if(pointers.size===1)drag(dx,dy)
  })
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])
    stage.addEventListener(ev,e=>pointers.delete(e.pointerId))
  stage.addEventListener('wheel',e=>{
    if(current<0)return
    e.preventDefault();zoom(Math.exp(Math.min(.25,Math.max(-.25,e.deltaY*.0012))))
  },{passive:false})
  return {
    get keyName(){return viewpoints[current]?.[0]},
    get centre(){
      if(current>=firstWalk)return walkPoint(at)
      const v=viewpoints[current]
      return v?[v[5],v[7]]:[-42,118]
    },
    get active(){return current>=0},
    open(key){
      pause();controls.enabled=false;document.body.classList.add('onStreet')
      show(Math.max(0,viewpoints.findIndex(s=>s[0]===key)))
    },
    close(){
      if(current<0)return
      halt();pause();current=-1;pointers.clear();document.body.classList.remove('onStreet')
      cam.fov=38;cam.updateProjectionMatrix();controls.enabled=true
    },
    resize(){
      if(current>=0){fov=viewpoints[current][cam.aspect<.86?8:9];aim()}
    },
    key(k){
      if(k==='ArrowUp'||k.toLowerCase()==='w')stride(-1)
      if(k==='ArrowDown'||k.toLowerCase()==='s')stride(1)
      if(k==='Escape')exit()
      if(k==='ArrowRight'||k==='ArrowLeft'){pause();show((current+(k==='ArrowLeft'?count-1:1))%count)}
      if(k==='+'||k==='=')zoom(.82)
      if(k==='-')zoom(1.22)
    }
  }
}
