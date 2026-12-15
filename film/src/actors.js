// Original characters, in metres. One continuous skinned mesh per performer.
// The rest rig faces +Z. The caller owns all world translation and heading.
import * as T from 'three'

const V=T.Vector3, Q=T.Quaternion, {sin,cos,PI,sqrt,abs,min,max,exp}=Math
const tau=PI*2, clamp=x=>max(0,min(1,x)), mix=(a,b,t)=>a+(b-a)*t
function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const gauss=(x,w)=>exp(-(x*x)/(w*w))
const tint=(c,k)=>new T.Color(c).multiplyScalar(k)
const blend=(a,b,k)=>new T.Color(a).lerp(new T.Color(b),clamp(k))
const seed=i=>{const x=sin(4321+i*345.67)*47618.35;return x-Math.floor(x)}
const sample=(keys,t)=>{
  const p=clamp(t)*(keys.length-1),i=min(keys.length-2,Math.floor(p))
  return keys[i].map((k,j)=>mix(k,keys[i+1][j],p-i))
}

function workshop(){
  const indices=[],coords=[],colors=[],joints=[],weights=[],bones=[],palette=new Map()
  function bone(parent,name,x,y,z=0){
    const b=new T.Bone()
    b.name=name
    b.idx=bones.length
    b.rest=new V(x,y,z)
    b.position.copy(b.rest)
    if(parent){parent.add(b);b.position.sub(parent.rest)}
    bones.push(b)
    return b
  }
  function vert([x,y,z],color,rig){
    coords.push(x,y,z)
    if(!color.isColor){
      if(!palette.has(color))palette.set(color,new T.Color(color))
      color=palette.get(color)
    }
    colors.push(color.r,color.g,color.b)
    const r=typeof rig==='function'?rig(x,y,z):rig
    if(r.isBone){
      joints.push(r.idx,0,0,0);weights.push(1,0,0,0)
    }else{
      const [a,b,t]=r
      joints.push(a.idx,b.idx,0,0);weights.push(1-t,t,0,0)
    }
  }
  // Near the front of a body, increasing u moves right and increasing v up.
  function surface(n,m,point,rig,color,loop=false,reverse=false){
    const start=coords.length/3,stride=loop?n:n+1
    for(let j=0;j<=m;j++)for(let i=0;i<stride;i++){
      const u=i/n,v=j/m,p=point(u,v)
      vert(p,typeof color==='function'?color(u,v,p):color,rig)
      if(j<m&&i<n){
        const a=start+j*stride+i,b=start+j*stride+(i+1)%stride
        if(reverse)indices.push(a,a+stride,b,b,a+stride,b+stride)
        else indices.push(a,b,a+stride,b,b+stride,a+stride)
      }
    }
  }
  function oval(rig,color,x,y,z,w,h,d,n=12,m=7,transform=null){
    surface(n,m,(u,v)=>{
      const a=tau*u,b=(v-.5)*(PI-.012),p=[x+w*sin(a)*cos(b),y+h*sin(b),z+d*cos(a)*cos(b)]
      return transform?transform(p,u,v):p
    },rig,color,true)
  }
  function loft(rig,color,rows,n=20,transform=null){
    surface(n,rows.length-1,(u,v)=>{
      const [y,w,d,x=0,z=0]=rows[Math.round(v*(rows.length-1))],a=u*tau
      const p=[x+sin(a)*w,y,z+cos(a)*d]
      return transform?transform(p,a,v):p
    },rig,color,true)
  }
  // Tapered trim and hair locks, transported along a space curve.
  function cord(rig,color,path,radii,n=5){
    let prev
    const points=path.map(p=>new V(...p))
    const frames=points.map((p,j)=>{
      const axis=points[min(j+1,points.length-1)].clone().sub(points[max(j-1,0)]).normalize()
      if(!prev)prev=abs(axis.x)<.88?new V(1,0,0):new V(0,0,1)
      const z=prev.clone().cross(axis).normalize()
      prev=axis.clone().cross(z).normalize()
      return [prev,z]
    })
    surface(n,points.length-1,(u,v)=>{
      const i=Math.round(v*(points.length-1)),[x,z]=frames[i],r=Array.isArray(radii)?radii[i]:radii
      return points[i].clone().addScaledVector(x,sin(tau*u)*r).addScaledVector(z,cos(tau*u)*r).toArray()
    },rig,color,true)
  }
  function panel(rig,color,rows,n=3){
    surface(n,rows.length-1,(u,v)=>{
      const [a,b]=rows[Math.round(v*(rows.length-1))]
      return a.map((x,i)=>mix(x,b[i],u))
    },rig,color,false,rows[0][0][0]>rows[0][1][0])
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    geo.setIndex(indices);geo.computeVertexNormals()
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:.015,side:T.DoubleSide})
    const actor=new T.SkinnedMesh(geo,mat)
    actor.add(bones[0])
    actor.bind(new T.Skeleton(bones))
    actor.frustumCulled=false
    return actor
  }
  return {bone,surface,oval,loft,cord,panel,finish}
}

function skeleton(w,K){
  const {bone}=w
  const hips=bone(null,'hips',0,.94),spine=bone(hips,'spine',0,1.057)
  const chest=bone(spine,'chest',0,1.286),neck=bone(chest,'neck',0,1.463,.003)
  const head=bone(neck,'head',0,1.57,.021),jaw=bone(head,'jaw',0,1.609,.022)
  const face=bone(head,'lip',0,1.585,.118)
  const arms=[],legs=[],eyes=[]
  for(const s of [-1,1]){
    const x=s*(K?.2:.181),suffix=s===1?'.L':'.R'
    const upper=bone(chest,'upperArm'+suffix,x,1.433)
    const lower=bone(upper,'forearm'+suffix,x,1.124)
    const hand=bone(lower,'wrist'+suffix,x,.855)
    const fingers=bone(hand,'fingers'+suffix,x,.772)
    const tips=bone(fingers,'knuckles'+suffix,x,.733)
    const pointer=bone(hand,'index'+suffix,x,.773,.029)
    const thumb=bone(hand,'thumb'+suffix,x,.815,.032)
    arms.push({s,x,upper,lower,hand,fingers,tips,pointer,thumb})
    const X=s*.094,thigh=bone(hips,'thigh'+suffix,X,.94)
    const knee=bone(thigh,'knee'+suffix,X,.497)
    const foot=bone(knee,'ankle'+suffix,X,.086)
    legs.push({s,x:X,thigh,knee,foot})
    const lid=bone(head,'eye'+suffix,s*.034,1.672,.106)
    const brow=bone(head,'brow'+suffix,s*.036,1.696,.107)
    eyes.push({s,lid,brow})
  }
  return {hips,spine,chest,neck,head,jaw,face,arms,legs,eyes}
}

function clothes(w,b,p){
  const {oval,loft,cord,panel,surface}=w,{K,coat,shirt,trouser,skin}=p
  const body=(x,y)=>y<1.17?[b.hips,b.spine,smooth(.94,1.14,y)]:[b.spine,b.chest,smooth(1.17,1.33,y)]
  const shadow=tint(coat,.56),seam=tint(coat,1.3),button=K?0x313846:0xc3a071
  // Trousers with a shaped seat, pressed crease and folds over the shoes.
  loft(b.hips,trouser,[[.844,.08,.086],[.89,.165,.125,0,-.008],[.956,.176,.123],[1.043,.164,.114],[1.048,.01,.01]])
  for(const {s,x,thigh,knee,foot} of b.legs){
    const leg=(a,y)=>y>.741?[thigh,b.hips,smooth(.784,.954,y)]:y>.27?[knee,thigh,smooth(.42,.576,y)]:[foot,knee,smooth(.085,.152,y)]
    const front=K?.084:.074
    loft(leg,(u,v)=>tint(trouser,.88+.13*cos(u*tau)+.062*cos(v*31+sin(u*tau)*2)),[
      [.104,.045,.047,x],[.116,.071,.074,x],[.14,.077,.083,x,.006],[.158,.07,.071,x],
      [.185,.074,.076,x,-.006],[.23,.066,.071,x],[.33,.069,.085,x,-.01],
      [.415,.068,.071,x],[.453,.073,.076,x,.006],[.472,.072,.078,x,-.004],
      [.493,.076,.084,x,.003],[.53,.074,.082,x],[.615,.081,.095,x],
      [.722,.088,.108,x],[.802,.094,.115,x*.93],[.877,.094,.123,x*.86,-.009],[.953,.083,.113,x*.84]
    ],18,([a,y,z],t,v)=>{
      const fold=.0027*sin(5*t+v*42+s)*(.34+gauss(y-.17,.037)+gauss(y-.49,.035))
      return [a+fold*sin(t),y+.009*sin(2*t+s+v*14),z+fold*cos(t)+.003*gauss(sin(t),.26)]
    })
    cord(leg,tint(trouser,1.23),[[x+s*.067,.135,.011],[x+s*.067,.3,.014],[x+s*.073,.487,.009],[x+s*front,.704,.01],[x+s*.087,.856,.009]],.0018)
    const sole=K?0xd9d4c9:0x222129,shoe=K?0xeeeae1:0x3e3433
    loft(foot,(u,v)=>v<.33?sole:shoe,[[0,.047,.089,x,.038],[.002,.056,.137,x,.05],[.014,.058,.142,x,.05],
      [.032,.058,.142,x,.05],[.035,.057,.14,x,.05],[.061,.055,.137,x,.049],
      [.076,.053,.116,x,.033],[.096,.049,.083,x,.007],[.122,.046,.061,x,-.009],
      [.138,.036,.05,x,-.005],[.139,.002,.002,x]],22,([a,y,z],t)=>[
      a+s*z*.092+sin(t)*.003*cos(t),y+.011*smooth(.132,.19,z),z])
    cord(foot,tint(sole,.67),Array.from({length:23},(_,i)=>{
      const t=i*tau/22,z=.05+.141*cos(t)
      return [x+.059*sin(t)+s*z*.092,.032+.01*smooth(.132,.19,z),z]
    }),.0015)
    if(K){
      for(let j=0;j<4;j++){
        const y=.08+j*.0075,z=.116-.014*j
        cord(foot,0xccc9c0,[[x-.027+s*z*.09,y-.01,z],[x+s*z*.09,y+.002,z+.002],[x+.027+s*z*.09,y-.01,z]],.0022)
      }
      oval(foot,0x9c8264,x,.077,-.082,.027,.021,.006)
    }
  }
  const bust=K?.137:.145,waist=K?.17:.151,shoulder=K?.226:.206
  const rows=[[.898,.183,.128],[.933,.193,.141],[.984,.189,.142],[1.036,waist+.007,.133],
    [1.097,waist,.131],[1.158,waist,.128],[1.241,.186,.134],[1.309,.199,bust,0,.009],
    [1.382,shoulder-.011,.13],[1.428,shoulder,.113],[1.459,shoulder-.018,.093],
    [1.477,.142,.083],[1.494,.083,.072],[1.495,.008,.009]]
  // Undershirt, ribbed crew neck, tailored coat with a real gap in front.
  loft(body,(u,v)=>tint(shirt,.92+.046*sin(v*40+cos(u*tau)*4)),rows.map(([y,a,d,x,z])=>[
    y-.006,min(.136,a-.013),d-.009,0,z||0]).slice(1,-1),28)
  loft((x,y)=>[b.chest,b.neck,smooth(1.47,1.555,y)],(u,v)=>tint(skin,.64+.29*v),[
    [1.421,.085,.069,0,.007],[1.504,.064,.059,0,.004],[1.568,.056,.054,0,.012],[1.629,.059,.054,0,.014]
  ],20)
  const open=y=>K?.084-.026*smooth(1.23,1.5,y):.009+.067*smooth(1.135,1.461,y)
  function edge(i,t){
    const [y,a,d,x=0,z=0]=rows[i],gap=Math.asin(min(.97,open(y)/a))
    const angle=gap+t*(tau-2*gap),side=sin(angle)
    const fold=.004*sin(9*angle+i*1.1)*(.42+gauss(y-1.05,.15))
    return [x+(a+fold)*side,y+.004*sin(angle*4+i),z+(d+fold)*cos(angle)]
  }
  surface(38,rows.length-2,(u,v)=>edge(Math.round(v*(rows.length-2)),u),body,
    (u,v)=>tint(coat,.92+.07*cos(2*tau*u)+.06*sin(37*u+v*10)-.22*gauss(v,.05)))
  for(const s of [-1,1]){
    const rim=rows.slice(0,-1).map((row,i)=>edge(i,s===1?0:1))
    cord(body,shadow,rim,.0045)
    cord(body,seam,rim.map(([x,y,z])=>[x+s*.004,y,z+.003]),.0017)
    const lapel=[
      [[open(1.153)*s,1.153,.119],[open(1.153)*s+s*.006,1.153,.124]],
      [[open(1.291)*s,1.291,.146],[s*.129,1.291,.123]],
      [[s*.078,1.391,.134],[s*.157,1.397,.095]],
      [[s*.073,1.413,.118],[s*.127,1.417,.106]],
      [[s*.066,1.428,.113],[s*.154,1.438,.09]],
      [[s*.06,1.47,.083],[s*.102,1.488,.075]],
      [[s*.055,1.501,.054],[s*.088,1.501,.047]]
    ]
    panel(body,tint(coat,1.16),lapel)
    cord(body,shadow,lapel.map(([a,d])=>d),.003)
    cord(body,seam,lapel.map(([a])=>a),.002)
    const pocket=[[s*.096,1.009,.119],[s*.119,1.021,.106],[s*.139,1.033,K?.087:.073],[s*.15,1.044,K?.07:.052]]
    cord(body,shadow,pocket,.0046)
    cord(body,seam,pocket.map(([x,y,z])=>[x,y+.005,z]),.0021)
  }
  for(let j=0;j<3;j++){
    const y=1.014+.076*j
    oval(body,button,open(y)+.012,y,K?.113:.134,.006,.006,.003,9,4)
  }
  cord(body,tint(shirt,.79),Array.from({length:15},(_,j)=>{
    const a=(j/14-.5)*PI
    return [.075*sin(a),1.499-.036*cos(a),.036+.057*cos(a)]
  }),.004)
  if(!K){
    panel(b.chest,0xd8b97c,[[[.079,1.3,.164],[.163,1.3,.119]],[[.079,1.337,.161],[.163,1.337,.116]]])
    for(let j=0;j<2;j++)cord(b.chest,0x6b3731,[[.091,1.314+j*.009,.159],[.144-j*.021,1.314+j*.009,.131+j*.011]],.0019)
  }
}

function sleeves(w,b,p){
  const {loft,cord,oval}=w,{skin,coat,K}=p
  for(const {s,x,upper,lower,hand,fingers,tips,pointer,thumb} of b.arms){
    const rig=(a,y)=>y<1.284?[lower,upper,smooth(1.07,1.177,y)]:[upper,b.chest,smooth(1.407,1.51,y)*smooth(.249,.144,abs(a))]
    loft(rig,(u,v)=>tint(coat,.89+.12*sin(u*16+1.77*v)+.05*sin(v*37)),[
      [.876,.038,.039,x],[.891,.047,.05,x],[.93,.05,.052,x],[1.004,.056,.062,x],
      [1.066,.064,.067,x,-.004],[1.092,.062,.063,x],[1.117,.069,.071,x,-.009],
      [1.139,.07,.071,x],[1.17,.065,.068,x],[1.26,.073,.077,x],[1.337,.075,.081,x],
      [1.392,.078,.083,x],[1.429,.076,.082,x],[1.459,.06,.065,x*.955],[1.474,.032,.045,x*.91],
      [1.478,.003,.004,x*.91]
    ],16,([a,y,z],t,v)=>{
      const ripple=gauss(y-1.13,.12)*.005*sin(5*t+v*45)
      const taper=1-(K?.083:.139)*smooth(1.22,1.38,y)
      return [x+(a-x)*taper+ripple*sin(t),y+.005*sin(2*t+s+v*33),z*taper+ripple*cos(t)]
    })
    const cuff=tint(coat,.83)
    loft(lower,cuff,[[.869,.022,.03,x],[.867,.044,.046,x],[.898,.05,.053,x],[.902,.047,.049,x]],18)
    oval(lower,0x927951,x+s*.046,.884,-.008,.003,.006,.006,8,4)
    loft((a,y)=>[hand,lower,smooth(.831,.879,y)],skin,[
      [.747,.008,.021,x],[.756,.017,.04,x],[.78,.022,.046,x],[.811,.024,.044,x],
      [.844,.022,.034,x],[.869,.026,.035,x],[.905,.031,.039,x]
    ],14)
    for(let i=0;i<4;i++){
      const z=.031-i*.0206,length=[.074,.083,.077,.061][i],knuckle=i?fingers:pointer
      const joint=(a,y)=>i&&y<.749?[tips,knuckle,smooth(.721,.749,y)]:[knuckle,hand,smooth(.751,.788,y)]
      const path=Array.from({length:6},(_,j)=>{
        const u=j/5
        return [x-s*(.005*u+.011*u*u),.773-length*u,z+(.0015-i*.001)*u]
      })
      cord(joint,(u,v)=>tint(skin,.91+.08*sin(v*14)),path,[.0115,.0106,.0093,.009,.0083,.0068],8)
      oval(joint,skin,...path[5],.0069,.008,.0067,7,5)
      const [tx,ty,tz]=path[5]
      oval(joint,blend(skin,0xe8b6a2,.36),tx+s*.007,ty+.006,tz,.002,.0064,.0047,6,4)
    }
    cord(thumb,skin,[[x,.813,.028],[x-s*.015,.8,.041],[x-s*.029,.784,.049],[x-s*.039,.771,.046]],
      [.017,.015,.012,.009],9)
    oval(thumb,skin,x-s*.039,.771,.046,.01,.012,.01,8,5)
    if(s===1){
      loft(lower,K?0x332b26:0xcca664,[[.844,.033,.039,x],[.865,.033,.039,x]],18)
      oval(lower,0xc7ad89,x+.033,.855,.002,.009,.023,.023,16,8)
      oval(lower,0x25313a,x+.039,.855,.002,.006,.019,.019,16,8)
      cord(lower,0xeee3cc,[[x+.044,.864,-.005],[x+.045,.855,.002],[x+.045,.853,.014]],.0012)
    }
  }
}

function portrait(w,b,p){
  const {surface,oval,cord}=w,{K,skin}=p
  const {head,jaw,face}=b
  const hair=K?0x211b1a:0x211c21,light=K?0x382929:0x383035
  const warm=blend(skin,0xa04232,.25),lip=K?0x99544a:0xb24e4e
  const jawRig=(x,y,z)=>[head,jaw,smooth(1.596,1.55,y)*smooth(.025,.1,z)]
  // Sections run from the chin to the crown. The jaw, cheek pads, nasal
  // bridge and orbit share a surface, including their colour transitions.
  const keys=[[1.536,.009,.076,.061],[1.541,.031,.108,.014],[1.552,.052,.117,-.024],
    [1.567,K?.069:.061,.115,-.044],[1.59,.074,.116,-.061],
    [1.615,.078,.114,-.073],[1.642,.083,.111,-.08],[1.669,.083,.111,-.085],
    [1.691,.084,.113,-.084],[1.715,.084,.11,-.076],[1.74,.078,.1,-.068],
    [1.759,.064,.081,-.054],[1.776,.033,.052,-.027],[1.779,.001,.014,.012]]
  function section(y){
    let i=0
    while(i<keys.length-2&&keys[i+1][0]<y)i++
    return sample([keys[i],keys[i+1]],(y-keys[i][0])/(keys[i+1][0]-keys[i][0]))
  }
  function depth(x,y){
    const [,w,f,r]=section(y),a=abs(x),t=sqrt(max(0,1-x*x/(w*w)))
    const nose=gauss(x,.012)*(gauss(y-1.65,.037)*.014+gauss(y-1.626,.011)*.019)+
      gauss(a-.012,.006)*gauss(y-1.622,.007)*.009
    const cheek=gauss(a-.041,.021)*(.008*gauss(y-1.643,.018)-.004*gauss(y-1.673,.012))
    return (f+r)/2+(f-r)*.5*t**.77+nose+cheek+.003*gauss(y-1.694,.009)*gauss(a-.034,.028)
  }
  function skull(u,v){
    const [y,w,f,r]=sample(keys,v),t=u*tau,x=sin(t)*w
    return [x,y,cos(t)>0?depth(x,y):(f+r)/2+(f-r)*.5*cos(t)]
  }
  surface(104,78,skull,jawRig,(u,v,[x,y,z])=>{
    const a=abs(x),orb=gauss(a-.034,.023)*gauss(y-1.675,.017)
    const blush=gauss(a-.046,.027)*gauss(y-1.636,.019)
    const s=tint(blend(skin,warm,blush),.965-.25*orb-.29*gauss(y-1.614,.005)*gauss(x,.021)+.025*cos(u*39))
    return K&&z>.015?blend(s,hair,.29*smooth(1.62,1.564,y)) :s
  },true)
  for(const {s,lid,brow} of b.eyes){
    oval(head,warm,s*.081,1.635,.005,.016,.031,.014,12,8)
    oval(head,tint(warm,.61),s*.088,1.637,.015,.008,.018,.006)
    cord(head,skin,[[s*.082,1.613,.015],[s*.093,1.626,.018],[s*.095,1.65,.015],[s*.09,1.662,.014],[s*.081,1.662,.014]],.004)
    if(!K)oval(head,0xe1b971,s*.085,1.609,.016,.005,.006,.005)
    const cx=s*.034
    const eye=(u,v)=>{
      const a=2*u-1,x=cx+a*.0155
      const y=1.671+s*a*.002+(v-.39)*(.0102*(1-a*a))
      return [x,y,depth(x,y)+.002+.004*(1-a*a)]
    }
    surface(16,4,eye,lid,0xd8cec1)
    const ez=eye(.5,.52)[2]
    oval(lid,0x513226,cx,1.672,ez,.0066,.0057,.0018,14,7)
    oval(lid,0x251c1d,cx,1.672,ez+.0012,.0041,.0044,.0012)
    oval(lid,0xfff0da,cx-.0017,1.6741,ez+.0023,.0011,.0011,.0007,6,4)
    for(const v of [0,1]){
      const path=Array.from({length:13},(_,j)=>eye(j/12,v))
      cord(lid,v?0x49322c:tint(warm,.89),path,v?.00145:.00096)
      if(v)cord(lid,tint(warm,.84),path.map(([x,y,z])=>[x,y+.0036,z-.001]),.00082)
    }
    const browPath=Array.from({length:12},(_,i)=>{
      const t=i/11,x=s*(.014+t*.046),y=1.687+.005*sin(t*2.97)-.003*t
      return [x,y,depth(x,y)+.0015]
    })
    cord(brow,hair,browPath,browPath.map((_,i)=>(K?.0043:.0031)*(.85+sin(i*.32)*.18-i*.043)))
    oval(head,0x6e392e,s*.0096,1.618,depth(.0096,1.618),.0035,.0013,.0019)
  }
  // Closed corners and weighted lower lip let the teeth remain behind
  // the vermilion line as the actor pronounces a syllable.
  const lips=(u,v)=>{
    const x=(u-.5)*(K?.058:.055),y=1.588+(2*v-1)*.00065+.005*(2*u-1)**2
    return [x,y,depth(x,1.588)+.004]
  }
  const lipRig=x=>[face,jaw,1-smooth(.009,.029,abs(x))]
  for(let k=0;k<5;k++){
    const v=k/5
    surface(20,1,(u,t)=>lips(u,v+t*.2),(x,y)=>{
      const f=(y-1.588-.005*(x/(K?.029:.0275))**2)/.0013+.5
      return [face,jaw,(1-clamp(f))*(1-smooth(.009,.029,abs(x)))]
    },(u,t)=>k===4&&u>.17&&u<.83?0xe6d6bf:0x492421)
  }
  for(const upper of [true,false]){
    const path=Array.from({length:21},(_,j)=>{
      const [x,y,z]=lips(j/20,upper?1:0)
      return [x,y+(upper?.0019+.001*gauss(abs(x)-.007,.005):-.0026),z+.001]
    })
    cord(upper?face:lipRig,upper?lip:tint(lip,1.23),path,path.map((_,i)=>.0005+(upper?.0024:.003)*sin(PI*i/20)))
  }
  if(K){
    surface(64,14,(u,v)=>{
      const a=(u-.5)*PI*1.07,t=abs(a)
      const hi=1.573+.06*smooth(.29,1.39,t)+.061*smooth(1.22,1.59,t)
      const y=mix(1.536,hi,v)
      const [,w,f,r]=section(y),X=w*sin(a)
      const Z=cos(a)>0?depth(X,y):(f+r)/2+(f-r)*.5*cos(a)
      return [X+.002*sin(a),y-.004*(1-v),Z+.003*cos(a)]
    },jawRig,(u,v)=>blend(0x231b1a,0x49302b,.43*v+.1*sin(113*u)))
    for(const s of [-1,1]){
      const path=Array.from({length:10},(_,j)=>{
        const t=j/9,x=s*(.001+.029*t),y=1.603-.012*t*t
        return [x,y,depth(x,y)+.003]
      })
      cord(head,0x2d2020,path,[.002,.004,.005,.005,.005,.0048,.004,.0035,.003,.0017])
    }
  }
  const cap=(u,v)=>{
    const a=u*tau,f=cos(a),h=1.64+.083*smooth(.12,.8,f)+.009*sin(3*a)*max(0,f)-.078*smooth(.08,-.66,f)
    const y=mix(h,1.779,v),[,width,front,back]=section(y)
    const X=width*sin(a),Z=f>0?depth(X,y):(front+back)/2+(front-back)*.5*f
    const amount=K?.0029+.0043*smooth(1.61,1.74,y):.0006
    const wave=amount*(.66+.29*sin(a*20+v*13)*cos(33*v)+.19*sin(a*33-v*51)*cos(a*5+v*18))
    return [X*1.1+wave*sin(a)*(1-v*v),y+v*(.011+wave),Z+f*(.008+wave)*(1-v*v)]
  }
  surface(K?96:58,K?38:22,cap,head,(u,v)=>tint(hair,.93+.13*sin(62*u+23*v)),true)
  if(K){
    for(let i=0;i<259;i++){
      const u=i*.618034%1,v=(i/259)**1.1,[x,y,z]=cap(u,v),r=.011+.005*seed(i)
      if(y<1.657||v>.93)continue
      const rise=smooth(1.66,1.735,y)
      oval(head,tint(i%7?hair:light,.82+seed(i+41)*.37),x*.96,y-.002,z*.96,
        r,r*(.45+.26*rise),r*.94,8,5,([a,h,b])=>[a,h+(a-x)*.29+.002*cos(a*550)*sin(b*240),b])
    }
  }else{
    oval(head,hair,0,1.728,-.1,.065,.061,.061,20,12)
    for(let i=0;i<24;i++){
      const path=Array.from({length:13},(_,j)=>{
        const a=j*PI/12,t=i*tau/24+j*.155
        return [.0645*sin(a)*cos(t),1.728+.061*sin(a)*sin(t),-.1-.061*cos(a)]
      })
      cord(head,i%4?hair:light,path,.0024)
    }
    for(let i=0;i<57;i++){
      const path=Array.from({length:9},(_,j)=>{
        const [x,y,z]=cap(i/57+.046*j/8,j/9)
        return [x*1.02,y+.002,z*1.017]
      })
      cord(head,i%4?hair:tint(light,.77),path,.0012+.0009*seed(i))
    }
    for(const s of [-1,1])cord(head,hair,[[s*.072,1.705,.066],[s*.08,1.672,.05],[s*.079,1.637,.055],[s*.076,1.619,.044]],[.005,.004,.002,.0006])
  }
}

const down=new V(0,-1,0)
function direction(x,y,z){return new Q().setFromUnitVectors(down,new V(x,y,z).normalize())}
function phoneProp(){
  // Raised camera lenses on the back. The inward-facing display shows a
  // short catalogue list when photographed over the owner's shoulder.
  const pos=[],color=[]
  function plate(x,y,z,w,h,d,r,c){
    const a=x-w/2,b=y-h/2,X=x+w/2,Y=y+h/2
    const shape=new T.Shape()
    shape.moveTo(a+r,b);shape.lineTo(X-r,b);shape.quadraticCurveTo(X,b,X,b+r)
    shape.lineTo(X,Y-r);shape.quadraticCurveTo(X,Y,X-r,Y)
    shape.lineTo(a+r,Y);shape.quadraticCurveTo(a,Y,a,Y-r)
    shape.lineTo(a,b+r);shape.quadraticCurveTo(a,b,a+r,b)
    const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:4})
    const data=g.getAttribute('position'),tone=new T.Color(c)
    for(let i=0;i<data.count;i++){
      pos.push(data.getX(i),data.getY(i),data.getZ(i)+z)
      color.push(tone.r,tone.g,tone.b)
    }
    g.dispose()
  }
  plate(0,0,-.005,.076,.153,.01,.008,0x26313d)
  plate(-.017,.054,.005,.032,.033,.002,.007,0x495866)
  for(const y of [.047,.061]){
    plate(-.024,y,.007,.013,.013,.002,.0064,0x15181c)
    plate(-.025,y+.002,.009,.004,.004,.0003,.002,0x6289a8)
  }
  plate(-.011,.061,.007,.007,.007,.0007,.0034,0xffedcf)
  plate(0,0,-.0056,.069,.145,.0006,.006,0xa8d8df)
  for(let i=0;i<4;i++){
    const y=.043-.03*i
    plate(0,y,-.0059,.063,.027,.0003,.002,0xe8e8dc)
    plate(.021,y,-.0062,.016,.018,.0003,.002,i%2?0xc18a4f:0x758c86)
    plate(-.009,y+.005,-.0062,.032,.0025,.0003,.001,0x334b62)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.computeVertexNormals()
  return new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.17}))
}

export function makeActor(role){
  const K=role==='K',root=new T.Group(),w=workshop(),b=skeleton(w,K)
  const p={K,skin:K?0xb97854:0xe9ac8b,coat:K?0x58768b:0x99322f,shirt:K?0xf0ede6:0xe7d4b8,trouser:K?0x2c3440:0x302b31}
  clothes(w,b,p);sleeves(w,b,p);portrait(w,b,p)
  const actor=w.finish(),phone=phoneProp()
  actor.scale.set(K?1:.922,K?1.004:.941,K?1:.93)
  root.name=K?'Karim':'Lin'
  root.add(actor);b.arms[0].hand.add(phone)
  const offset=K?0:1.71
  function pose({t=0,walk=0,talk=0,gesture='idle',phase=.5,look=0,tilt=0,irritated=0,outburst=0,surprise=0}={}){
    const a=t*.96*tau+offset,breath=sin(t*2.32+offset),w=clamp(walk),speak=clamp(talk)
    const g=smooth(0,.14,phase)*smooth(1,.82,phase),beat=sin(phase*tau*1.75)
    const laugh=gesture==='laugh'?g:0,nod=gesture==='yes'?g:0,no=gesture==='no'?g:0
    const thinking=gesture==='think'?g:0,calling=gesture==='phone'?1:0
    const bob=sin(a)**2
    b.hips.position.y=.934+.0016*breath-w*(.012+.042*bob)+laugh*.009*sin(22*t)
    b.hips.position.x=.019*w*cos(a)+.009*(1-w)*sin(t*.91+offset)
    b.hips.rotation.set(0,-w*.082*sin(a),.012*cos(a)*w)
    b.spine.rotation.set(.015+.042*w+.023*thinking,.07*w*sin(a),-.009*breath)
    b.chest.rotation.set(-.016*breath+.03*laugh*sin(20*t)-.024*surprise+.034*outburst,.089*w*sin(a)+.032*beat*g,-.016*cos(a)*w)
    const gaze=look+no*.23*sin(phase*tau*2)+.023*sin(1.72*t+offset)
    const pitch=-tilt+.32*calling-.09*laugh+.16*nod*sin(phase*tau*2)+.018*sin(t*4.6)*speak
    b.neck.rotation.set(pitch*.35,gaze*.34,0)
    b.head.rotation.set(pitch*.65-.02,gaze*.66,.018*sin(t*1.9+offset)+thinking*.073-.058*irritated+.057*outburst)
    b.jaw.rotation.x=.002+.112*speak+.057*laugh+.042*outburst+.03*surprise
    b.face.position.y=b.face.rest.y-b.head.rest.y+.0019*speak
    const blink=(t+offset+.23)%3.94
    for(const {lid,brow,s} of b.eyes){
      lid.scale.y=max(.035,1-.986*gauss(blink-2.68,.057)-.38*laugh-.19*irritated-.08*outburst+.09*surprise)
      brow.position.y=brow.rest.y-b.head.rest.y+.0036*speak+.004*g*(no+nod)+.003*s*thinking+.006*surprise-.0039*irritated+.0018*s*irritated
      brow.rotation.z=s*(-.032*speak-.057*thinking+.127*irritated+.051*outburst)
    }
    for(const {s,thigh,knee,foot} of b.legs){
      const q=((a/tau+(s<0?.5:0)+.75)%1+1)%1
      const stride=q<.5?1-4*q:-cos(tau*(q-.5))
      const swing=q>.5?sin(tau*(q-.5)):0
      const z=w*.354*stride+s*(1-w)*.035
      const ankle=.086+w*(swing*.118+.034*abs(stride)**5)
      const y=b.hips.position.y-ankle
      const flex=Math.acos(max(-1,min(1,(y*y+z*z-.443**2-.411**2)/(2*.443*.411))))
      const theta=-Math.atan2(z,y)-Math.atan2(.411*sin(flex),.443+.411*cos(flex))
      thigh.rotation.set(theta,0,s*(.044-.032*w));knee.rotation.x=flex
      foot.rotation.set(-theta-flex-.23*w*stride**5,s*.105,-s*(.044-.032*w))
    }
    for(const {s,upper,lower,hand,pointer,fingers,tips,thumb} of b.arms){
      const lead=s===-1,sw=s*w*sin(a)
      let u=[s*.131,-1,-.094-sw*.327],f=[s*.04,-1,.181-sw*.483],h=[s*.044,-1,.112-sw*.36]
      let curl=.22,point=false,palm=0
      const raise=(a,d,e,k=g)=>{
        u=u.map((v,i)=>mix(v,a[i],k));f=f.map((v,i)=>mix(v,d[i],k));h=h.map((v,i)=>mix(v,e[i],k))
      }
      if(lead&&gesture==='phone'){
        raise([-.09,-.9,.28],[.43,.57,.86],[.23,.72,.69],1);curl=.62
      }else if(lead&&gesture==='point'){
        raise([-.27,-.33,.91],[.05,.14+.114*beat,1],[.05,.12+.114*beat,1]);point=true;curl=1.16
      }else if(lead&&gesture==='think'){
        raise([.14,-.93,.374],[.58,.896,-.028],[.214,.94,-.16]);curl=.86
      }else if(lead&&gesture==='wave'){
        raise([-.75,-.18,.59],[.18+.37*beat,.91,.33],[.61*beat,1,.29]);palm=-1.16;curl=.038
      }else if(gesture==='show'||gesture==='laugh'||(gesture==='speak'&&(lead||!K))){
        const open=gesture==='show'
        raise([s*(open?.62:.28),-.82,.32],[s*(open?.59:-.24),.24+.238*beat,.84],
          [s*(open?.68:-.16),.37+.31*beat,.74],g*(lead||open?1:.81))
        palm=s*.92;curl=.12
      }
      const arm=direction(...u),fore=direction(...f),wrist=direction(...h)
      wrist.multiply(new Q().setFromAxisAngle(new V(0,1,0),palm*g))
      upper.quaternion.copy(arm);lower.quaternion.copy(arm).invert().multiply(fore)
      hand.quaternion.copy(fore).invert().multiply(wrist)
      fingers.rotation.z=-s*curl;tips.rotation.z=-s*curl*1.12;pointer.rotation.z=point?0:-s*curl*.71
      thumb.rotation.x=.13+curl*.22
      if(lead){
        phone.visible=!!calling
        phone.quaternion.copy(wrist).invert().multiply(new Q().setFromEuler(new T.Euler(.23,-.118,0)))
        phone.position.set(.036,.087,.061).applyQuaternion(wrist.clone().invert())
      }
    }
  }
  pose({})
  return {root,pose}
}
