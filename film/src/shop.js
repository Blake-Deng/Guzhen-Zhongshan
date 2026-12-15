// An original lighting showroom. Distances are metres, front entrance at z=0.
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const {PI,cos,sin,sqrt}=Math, tau=PI*2
const V=(...args)=>new T.Vector3(...args)
const gold=0xd39c50,satin=0xebc785,black=0x292221,walnut=0x604031,oak=0x976448,
      plaster=0xbba994,ivory=0xe8d9c6,amber=0xffda8a,milk=0xffedc6
export function makeShop(){
  const root=new T.Group(),pendant=new T.Group()
  root.name='灯饰体验馆';root.add(pendant)
  const c=new T.Color(),groups=new Map(), glints=[]
  const materials={
    body:new T.MeshPhongMaterial({vertexColors:true,shininess:25,specular:0x241d16}),
    gold:new T.MeshPhongMaterial({vertexColors:true,shininess:72,specular:0xe5c394}),
    lit:new T.MeshBasicMaterial({vertexColors:true}),
    gem:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
    wood:new T.MeshPhongMaterial({vertexColors:true,shininess:30,specular:0x342219}),
    floor:new T.MeshPhongMaterial({vertexColors:true,shininess:38,specular:0x3d342d}),
    glass:new T.MeshPhongMaterial({vertexColors:true,shininess:88,specular:0xfff4ee,transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide})
  }
  // Fresnel falloff and a soft white core retain shape on opal glass.
  materials.lit.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 lampNormal;varying vec3 lampEye;\n'+s.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\nlampNormal=normalMatrix*normal;lampEye=-(modelViewMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 lampNormal;varying vec3 lampEye;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float face=clamp(abs(dot(normalize(lampNormal),normalize(lampEye))),0.,1.);
      outgoingLight *= .59+.56*sqrt(face);
      outgoingLight += vec3(.28,.235,.157)*face*face;
      #include <opaque_fragment>`)
  }
  // Broad light panels and dark reveals reflected in spun brass. The finish
  // follows the surface normal even when the camera walks around the fixture.
  for(const k of ['gold','wood','floor']) {
    const mat=materials[k]
    mat.customProgramCacheKey=()=>k
    mat.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 pointP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npointP=position;')
      s.fragmentShader='varying vec3 pointP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',(k==='gold'?`
        vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float light=abs(dot(R,normalize(vec3(.82,.12,.5))));
        float band=smoothstep(.56,.63,light)-smoothstep(.7,.75,light);
        float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
        outgoingLight=outgoingLight*.57+diffuseColor.rgb*(.14+.44*abs(R.y)+.8*band+.4*edge)
          +vec3(1.,.86,.58)*(.54*pow(light,17.)+.5*pow(edge,4.));
      `:k==='wood'?`
        float x=pointP.x+pointP.z*.76,y=pointP.y;
        float grain=sin(x*83.+sin(y*3.+x*5.)*.8+sin(x*2.1)*14.);
        outgoingLight*=.95+.034*grain+.17*sin(x*14.+sin(y*1.2+x)*.6)+.055*cos(x*31.-y*1.1);
      `:`
        vec2 p=pointP.xz;
        vec2 d=abs(fract(p/1.25)-.5);
        float seams=smoothstep(.496,.5,max(d.x,d.y));
        float vein=sin(1.2*p.y+cos(p.x*2.)+.35*cos(p.x*5.+2.*p.y)+sin(p.y*4.)*.18);
        float light=exp(-.18*((abs(p.x)-4.7)*(abs(p.x)-4.7))-.18*(p.y+6.)*(p.y+6.));
        float streak=exp(-.99*((abs(p.x)-4.7)*(abs(p.x)-4.7))-.046*(p.y+5.)*(p.y+5.));
        float wall=smoothstep(7.,10.,abs(p.x))+1.-smoothstep(-22.,-19.,p.y);
        outgoingLight*=.88-.25*seams+.029*vein+.06*smoothstep(.93,1.,vein)-.39*wall;
        outgoingLight+=vec3(.35,.19,.058)*light+vec3(.24,.13,.075)*streak;
      `)+ '\n#include <opaque_fragment>')
    }
  }
  function add(geo,x,y,z,tint,k='body',rotation){
    if(rotation?.isQuaternion)geo.applyQuaternion(rotation)
    else if(rotation)geo.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)))
    geo.translate(x,y,z)
    if(geo.index)geo=geo.toNonIndexed()
    geo.deleteAttribute('uv')
    const col=new Float32Array(geo.attributes.position.count*3)
    c.set(tint)
    for(let i=0;i<col.length;i+=3)c.toArray(col,i)
    geo.setAttribute('color',new T.BufferAttribute(col,3))
    if(!groups.has(k))groups.set(k,[])
    groups.get(k).push(geo)
  }
  const box=(x,y,z,w,h,d,color,k,r=0,a)=>add(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),x,y,z,color,k,a)
  const drum=(x,y,z,r,h,color,k='body',rt=r,n=32)=>add(new T.CylinderGeometry(rt,r,h,n),x,y,z,color,k)
  const orb=(x,y,z,r,color,k='lit',height=1)=>add(new T.SphereGeometry(r,18,12).scale(1,height,1),x,y,z,color,k)
  const ring=(x,y,z,r,w,color,k='gold',rx=PI/2,ry=0,rz=0)=>add(new T.TorusGeometry(r,w,9,84),x,y,z,color,k,[rx,ry,rz])
  function bar(a,b,w,color,k='gold'){
    const v=V(...b).sub(V(...a)),m=V(...a).lerp(V(...b),.5)
    add(new T.CylinderGeometry(w,w,v.length(),7),...m,color,k,new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()))
  }
  function wire(x,y,z,w=.009,end=6.34){bar([x,y,z],[x,end,z],w,black,'body')}
  function line(points,w,col,k='gold'){
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),22,w,7),0,0,0,col,k)
  }
  // Analytic soft shadows and pooled light. One buffer per blend mode.
  const pools={shadow:[],halo:[]}
  function pool(x,y,z,w,h,intensity,color=0x211207,axis=0,kind='shadow'){
    const geo=new T.PlaneGeometry(w,h)
    if(!axis)geo.rotateX(-PI/2)
    else if(axis!==1)geo.rotateY(axis*PI/4)
    geo.translate(x,y,z);c.set(color)
    geo.setAttribute('color',new T.Float32BufferAttribute(Array(4).fill([c.r,c.g,c.b,intensity]).flat(),4))
    pools[kind].push(geo)
  }
  const glow=(x,y,z,w,h,amt,axis=0,col=0xffae4f)=>pool(x,y,z,w,h,amt,col,axis,'halo')
  // Envelope, fluted walnut piers, skirting and luminous coves.
  box(0,-.06,-11,20,.12,22,0x918579,'floor')
  box(0,6.56,-11,20,.12,22,0x463b36)
  box(0,3.25,-22,20,6.5,.1,plaster)
  for(const s of [-1,1]){
    box(10*s,3.25,-11,.18,6.5,22,0x826e60)
    box(9.85*s,.14,-11,.23,.28,22,black)
    box(9.71*s,.25,-11,.025,.032,22,amber,'lit')
    box(9.6*s,6.05,-11,.92,.46,22,walnut,'wood')
    box(9.12*s,6.245,-11,.04,.08,22,milk,'lit')
    box(s*6.3,2.48,0,7.4,4.96,.024,0xa0ebfa,'glass')
    for(let i=0;i<=4;i++)box(s*(2.65+i*1.82),2.5,0,.087,5,.13,gold,'gold')
    box(s*6.3,.12,0,7.4,.24,.16,black)
    box(s*6.32,1.13,.036,7.31,.022,.02,milk,'lit')
    box(s*2.75,2.46,0,.27,4.9,.34,walnut,'wood')
    box(s*2.615,2.44,.16,.021,4.83,.027,milk,'lit')
    for(let j=0;j<5;j++){
      const z=-2.25-4.35*j
      box(9.83*s,3,z,.18,5.85,3.96,j%2?0x6b413a:0x363c3a,'wood')
      for(let i=-4;i<=4;i++)box(s*9.64,3,z+1.93+.05*i,.27,5.76,.033,oak,'wood')
      for(const y of [.84,2.61]){
        box(9.34*s,y,z,.92,.14,3.48,walnut,'wood',.03)
        box(8.86*s,y,z,.035,.029,3.45,amber,'lit')
        for(let i=-1;i<=1;i++){
          const h=.38+.14*((j+i+2)%3),u=z+i*1.09,p=9.25*s
          drum(p,y+.124,u,.21,.102,gold,'gold')
          wire(p,y+.14,u,.025,y+h)
          if((i+j)%2)orb(p,y+h+.17,u,.196,milk)
          else drum(p,y+h+.14,u,.32,.32,amber,'lit',.19)
          glow(s*9.725,y+h,u,1.36,1.64,.8,s*-2)
        }
      }
    }
    for(let i=0;i<6;i++){
      let z=-1.58-i*3.64
      box(2.45*s,6.445,z,.15,.11,3.45,black)
      for(let j of [-1,1]){
        drum(2.45*s,6.245,z+j*.46,.092,.34,black)
        drum(2.45*s,6.067,z+j*.46,.077,.019,milk,'lit')
      }
    }
  }
  box(0,5.7,0,20,1.6,.84,walnut,'wood')
  box(0,4.92,.43,20,.04,.02,amber,'lit')
  box(0,6.39,.43,20,.04,.02,gold,'gold')
  // Generic lettering, typeset locally rather than using a store logo.
  function label(words,x,y,z,w,h,color){
    if(typeof document==='undefined')return
    const cv=document.createElement('canvas');cv.width=1536;cv.height=256
    const ctx=cv.getContext('2d')
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color
    ctx.font='600 160px "Songti SC","SimSun",serif';ctx.fillText(words,768,128,1490)
    const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}))
    m.position.set(x,y,z);root.add(m)
  }
  label('灯 饰 · 生 活 馆',0,5.66,.442,6.6,1.1,'#ffe6b9')
  // Two contrasting display islands. Floor-level dark bases lend scale.
  for (const x of [-4.7,4.7]){
    const z=-6
    drum(x,.11,z,2,.21,black,'body',2,80)
    drum(x,.221,z,2,.035,amber,'lit',2,80)
    drum(x,.275,z,2.05,.1,x<0?0x7b5643:0xcfc5ac,'body',2.05,80)
    ring(x,.332,z,1.88,.011,satin)
    pool(x,.01,z,6.4,6.4,1)
    glow(x,.34,z,4.32,4.32,.43)
    for(let s of [-1,1])pool(x+s*.85,.344,z-.94,2.35,1.76,.96)
    // Low slatted plinth shadows and soft light spill into the aisle.
    pool(x,.014,z,5.36,5.36,.85)
    glow(x*.54,.008,z,1.85,4.5,.16)
    for(let j=0;j<10;j++){
      const a=j*tau/10
      drum(x+2.25*cos(a),6.34,z+2.25*sin(a),.066,.049,milk,'lit',.066,12)
    }
    drum(x,6.42,z,2.87,.14,walnut,'wood',2.87,92)
    ring(x,6.315,z,2.77,.052,milk,'lit')
    ring(x,6.31,z,2.61,.022,gold)
    ring(x,6.316,z,2.4,.014,amber,'lit')
    drum(x,6.27,z,.48,.15,gold,'gold')
    for(let s of [-1,1]){
      // Two shallow seats on the back edge of each island.
      box(x+s*.85,.51,z-.94,1.1,.35,.7,0x654a36,'wood',.08)
      box(x+s*.85,.734,z-.94,1.2,.21,.78,0xd7b898,'body',.095)
    }
  }
  // Three asymmetrically suspended concentric satin-brass rings.
  for(const [r,y,ax,az] of [[1.73,3.47,.32,-.24],[1.38,2.88,-.19,.42],[.99,2.29,.24,-.28]]){
    const x=4.7,z=-6
    const q=new T.Quaternion().setFromEuler(new T.Euler(PI/2+ax,0,az,'ZXY'))
    for(const [off,w,tint,k] of [[.055,.063,gold,'gold'],[-.023,.042,milk,'lit']]){
      const center=V(0,0,-off).applyQuaternion(q).add(V(x,y,z))
      add(new T.TorusGeometry(r,w,12,112),...center,tint,k,q)
    }
    for(let j=0;j<3;j++){
      const p=V(r*cos(j*tau/3),r*sin(j*tau/3),0).applyQuaternion(q).add(V(x,y,z))
      wire(...p,.006)
    }
  }
  // The chandelier is suspended from a central turned column. Each drop
  // has independently oriented brilliant, crown and pavilion facets.
  let seed=649
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const vertices=[],colors=[]
  function crystal(x,y,z,r,len){
    const rot=random()*tau,pts=[]
    for(const [f,h] of [[.09,0],[.81,-.28],[1,-.52],[.65,-.79],[.04,-1]]){
      let row=[]
      for(let j=0;j<6;j++){
        const a=rot+j*PI/3+h*.56
        row.push([x+f*r*cos(a),y+len*h,z+f*r*sin(a)])
      }
      pts.push(row)
    }
    const facets=[0xf3ce95,0xfff1d4,0xffdea2,0xffffff,0x97725d,0xbad3eb,0xfffbf3,0xffe7b9,0x935f35]
    for(let i=0;i<4;i++)for(let j=0;j<6;j++){
      const a=pts[i],b=pts[i+1],k=(j+1)%6
      vertices.push(...a[j],...a[k],...b[k],...a[j],...b[k],...b[j])
      for(let t=0;t<2;t++){
        c.set(facets[Math.floor(random()*facets.length)])
        for(let n=0;n<3;n++)colors.push(c.r,c.g,c.b)
      }
    }
  }
  {
    const x=-4.7,z=-6
    drum(x,4.15,z,.065,4.12,gold,'gold')
    for(let i=0;i<6;i++)orb(x,2.1+i*.56,z,.26-i*.017,satin,'gold',1.5)
    for(const [r,y,n] of [[.42,5.56,16],[.96,4.94,28],[1.38,4.32,40],[1.91,3.54,58],[1.61,3.19,52],[1.31,2.84,45],[.98,2.49,34],[.68,2.12,24],[.36,1.78,16]]){
      ring(x,y,z,r,.049,gold)
      ring(x,y-.075,z,r-.038,.024,milk,'lit')
      for(let j=0;j<n;j++){
        const a=j*tau/n,u=x+cos(a)*r,v=z+sin(a)*r
        const len=.32+.11*sin(a*6)+random()*.11
        crystal(u,y-.035,v,.078,len)
        crystal(u,y+len*.17,v,.039,.12)
        if(j%8===0)glints.push([u,y-.11,v])
        if(j%5===0)bar([x,y+.23,z],[u,y,v],.013,satin)
      }
    }
    for(let j=0;j<18;j++){
      const a=tau*j/18,at=(r,y)=>[x+r*cos(a),y,z+r*sin(a)]
      line([at(.1,3.35),at(1.7,3.25),at(2.05,3.52),at(2.05,3.95)],.026,gold)
      drum(x+2.05*cos(a),3.97,z+2.05*sin(a),.065,.09,gold,'gold',.165,12)
      orb(...at(2.05,4.17),.077,milk,'lit',2.2)
      for(let i=0;i<16;i++){
        const t=i/15
        crystal(...at(.31+1.65*t,5.61-1.65*sqrt(t)),.049,.096)
      }
    }
    crystal(x,1.64,z,.17,.61)
  }
  const gems=new T.BufferGeometry()
  gems.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  gems.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  root.add(new T.Mesh(gems,materials.gem))
  // Back wall, recessed cabinet with curated glass and ceramic specimens
  // and a full-scale dining demonstration framed by a warm coved arch.
  box(0,3,-21.85,19.95,6,.24,walnut,'wood')
  for(let i=-48;i<=48;i++)box(i*.2,2.9,-21.6,.075,5.8,.21,oak,'wood')
  box(0,2.84,-21.3,8.5,5.76,.24,0x776354,'body',.105)
  box(0,2.48,-21.1,6.18,4.97,.32,0x8e7261,'body',.15)
  label('全 屋 灯 光 定 制',0,3.33,-20.92,3.9,.67,'#ffeece')
  for(const s of [-1,1]){
    for(const r of [2.94,3.18]){
      box(s*r,1.21,-20.86,.045,2.42,.08,amber,'lit')
      if(s===1)add(new T.TorusGeometry(r,.034,8,72,PI),0,2.42,-20.86,milk,'lit')
    }
    box(6.65*s,2.23,-21.1,3.4,4.5,.97,black,'body',.082)
    for(let j=0;j<3;j++){
      const h=1.26+j*1.02
      box(6.65*s,h,-20.61,3.24,.086,.66,oak,'wood')
      box(6.65*s,h+.91,-20.27,3.21,.041,.04,milk,'lit')
      for(let k=0;k<4;k++){
        const x=s*(5.6+k*.69)
        drum(x,h+.15,-20.53,.143,.23,brassColor(k),'gold')
        orb(x,h+.47,-20.53,.185,j%2?amber:milk,'lit',1+.16*k)
      }
    }
    for(let j=0;j<3;j++){
      const x=s*(4.45+j*1.3),y=2.04+.69*j,z=-15.65+(j%2)*1.38
      wire(x,y,z,.009)
      drum(x,y+.42,z,.24,.12,gold,'gold')
      orb(x,y,z,.5,j===1?0xf9b969:milk,'lit',.86)
      for(let k=0;k<8;k++)ring(x,y,z,.512,.011,satin,'gold',0,k*PI/8,0)
      glow(x,.005,z,3,3,.25)
    }
    box(s*5.92,.53,-15.82,4.6,.97,1.7,0x4d3828,'wood',.074)
    box(s*5.92,1.041,-15.82,4.76,.088,1.83,ivory,'body',.034)
    for(let j=0;j<5;j++){
      const x=s*(4.1+j*.88)
      box(x,.52,-14.945,.85,.75,.034,oak,'wood',.015)
      box(x,.81,-14.919,.23,.028,.038,gold,'gold')
    }
    pool(s*5.92,.008,-15.82,7.65,3.62,.85)
  }
  function brassColor(k){return [gold,oak,satin,black][k%4]}
  for(let j=0;j<7;j++)glow(.83*(j-3),1.43,-20.921,1.32,1.58,.24,1)
  pool(0,.012,-20.56,11,3.42,.81)
  box(0,.44,-20.56,8,.87,.73,walnut,'wood',.043)
  box(0,.92,-20.56,8.16,.09,.8,ivory,'body',.034)
  for(let i=-3;i<=3;i++){
    const x=i*.83
    drum(x,1.16,-20.47,.075,.37,black,'body')
    drum(x,1.35,-20.47,.207,.19,i%2?amber:milk,'lit',.16)
  }
  // Hand-rubbed walnut, floating brass reveal and marble inset.
  pool(0,.008,-14,4.9,3.27,.83)
  for(let s of [-1,1]){
    drum(s*.91,.35,-14,.28,.69,walnut,'wood',.205)
    drum(s*.91,.035,-14,.294,.06,gold,'gold')
    pool(s*.91,.012,-14,1.3,1.3,.89)
  }
  box(0,.666,-14,2.72,.086,1.16,walnut,'wood',.035)
  box(0,.708,-14,2.76,.029,1.19,gold,'gold',.014)
  box(0,.74,-14,2.8,.04,1.25,0xd1b996,'body',.019)
  for(let s of [-1,1]){
    const x=.773*s
    pool(x,.762,-14,.71,.64,.82)
    drum(x,.768,-14,.229,.01,0x594138,'wood')
    drum(x,.785,-14,.105,.03,ivory,'body',.168)
    drum(x,.803,-14,.168,.006,0xfff9f3)
    ring(x,.807,-14,.164,.003,satin)
    drum(x-.27,.844,-14.18,.044,.164,0xc3ced1,'glass',.057)
    ring(x-.27,.927,-14.18,.057,.003,ivory)
    for(let k=0;k<2;k++)box(x+.206+k*.022,.78,-14,.008,.012,.276,black,'wood')
  }
  drum(0,.79,-14,.156,.06,ivory,'body',.202)
  for(let i=0;i<6;i++){
    const a=tau*i/5,x=i===5?0:.114*cos(a),y=i===5?.961:.872,z=i===5?-14:-14+.1*sin(a)
    orb(x,y,z,.064,0xda351e,'body',.9)
    for(let j=0;j<4;j++)box(x,y+.055,z,.068,.006,.012,0x4a652e,'body',0,[0,j*.78,.16])
  }
  for(let i=0;i<7;i++){
    box(.09*i-.27,.774,-13.64,.085,.023,.176,[0xe9dcc3,0xa16b42,0xcba777,0x6f4338,0xb97662,0x3c5758,0x303439][i],'body',.009)
  }
  // Pendant cord contracts with the rise of the lamp. The bottom diffuser
  // is the height reference, independent from the housing and ceiling.
  drum(0,6.435,-14,.232,.13,gold,'gold')
  const cord=new T.Mesh(new T.CylinderGeometry(.007,.007,1,9),new T.MeshBasicMaterial({color:black}))
  root.add(cord)
  const shade=new T.MeshPhongMaterial({color:0x594d3f,emissive:amber,shininess:46,specular:0x978670,side:T.DoubleSide})
  const metal=new T.MeshPhongMaterial({color:0xcd9957,shininess:86,specular:0xffefd9})
  function attach(geo,mat,y){
    const ob=new T.Mesh(geo,mat)
    ob.position.y=y;pendant.add(ob);return ob
  }
  const profile=[[.001,0],[.28,0],[.367,.018],[.399,.06],[.396,.111],[.355,.19],[.272,.256],[.18,.286],[.086,.301],[.001,.302]]
  attach(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),80),shade,0)
  attach(new T.CylinderGeometry(.047,.078,.125,32),metal,.361)
  for(let j=0;j<6;j++)attach(new T.CylinderGeometry(.081-.004*j,.082-.004*j,.013,32),metal,.316+j*.018)
  for(const [y,r,w] of [[.067,.399,.012],[.099,.399,.005],[.299,.118,.017]]){
    attach(new T.TorusGeometry(r,w,10,80),metal,y).rotation.x=PI/2
  }
  const main=new T.PointLight(0xffb966,3,4,1.8)
  root.add(main)
  const pendantGlow=new T.Mesh(new T.PlaneGeometry(1.65,1.25),new T.MeshBasicMaterial({color:0xffbb77,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}))
  pendantGlow.position.set(0,.07,.02)
  pendant.add(pendantGlow)
  // Soft radial falloff with transparent corners, generated in memory.
  const N=128,data=new Uint8Array(N*N*4),spark=new Uint8Array(N*N*4)
  for(let i=0;i<N*N;i++){
    const u=(i%N+.5)/N*2-1,v=(Math.floor(i/N)+.5)/N*2-1,r2=u*u+v*v
    const a=Math.max(0,1-r2)
    data.set([255,255,255,255*a*a*a],i*4)
    const star=a*(Math.exp(-16*r2)+Math.exp(-3500*u*u)+Math.exp(-3500*v*v))
    spark.set([255,255,255,255*Math.min(1,star)],i*4)
  }
  function texture(d){
    const m=new T.DataTexture(d,N,N)
    m.magFilter=m.minFilter=T.LinearFilter;m.needsUpdate=true;return m
  }
  const spot=texture(data),shine=texture(spark)
  pendantGlow.material.map=spot
  for(const [kind,list] of Object.entries(pools)){
    if(!list.length)continue
    const mat=new T.MeshBasicMaterial({map:spot,transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,
      blending:kind==='shadow'?T.NormalBlending:T.AdditiveBlending})
    mat.forceSinglePass=true
    const ob=new T.Mesh(mergeGeometries(list),mat)
    ob.renderOrder=kind==='shadow'?1:2;root.add(ob)
  }
  const bloomPoints=[]
  for(let j=0;j<18;j++){
    const a=tau*j/18
    bloomPoints.push(V(-4.7+2.05*cos(a),4.16,-6+2.05*sin(a)))
  }
  for(let s of [-1,1])for(let i=0;i<3;i++)
    bloomPoints.push(V(s*(4.45+i*1.3),2.04+.69*i,-15.65+(i%2)*1.38))
  const halos=new T.Points(new T.BufferGeometry().setFromPoints(bloomPoints),new T.PointsMaterial({
    map:spot,color:0xffb243,blending:T.AdditiveBlending,transparent:true,depthWrite:false,size:1.76,opacity:.42}))
  halos.renderOrder=4;root.add(halos)
  // Groups of sparkle sprites vary independently. Keep them in world units.
  const glitter=[]
  for(let j=0;j<4;j++){
    const points=new T.BufferGeometry().setFromPoints(glints.filter((_,i)=>i%4===j).map(p=>V(...p)))
    const m=new T.PointsMaterial({map:shine,size:.53,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xfff1dc})
    const sparkle=new T.Points(points,m)
    sparkle.renderOrder=4;root.add(sparkle);glitter.push(m)
  }
  for(const [k,list] of groups){
    const merged=mergeGeometries(list)
    const mesh=new T.Mesh(merged,materials[k])
    mesh.name='体验馆 · '+k;root.add(mesh)
  }
  const hues={warm:0xffb76c,neutral:0xffedd5,cool:0x75baff,off:0x000000}
  function update({t=0,mode='warm',power=1,height=1.64}={}){
    height=T.MathUtils.clamp(height,1.45,2.18)
    const intensity=mode==='off'?0:T.MathUtils.clamp(power,0,1)
    const color=hues[mode]??hues.warm
    shade.emissive.set(color);shade.emissiveIntensity=intensity*1.16
    pendant.position.set(0,height,-14)
    const span=6.37-height-.415
    cord.position.set(0,6.37-span*.5,-14);cord.scale.y=span
    main.position.set(0,height-.085,-14);main.color.set(color);main.intensity=3.5*intensity
    pendantGlow.material.color.set(color);pendantGlow.material.opacity=.26*intensity
    glitter.forEach((m,j)=>{const f=.5+.5*cos(t*(1.82+j*.35)+j*2.5);m.opacity=.24+.74*f*f;m.size=.29+.54*f*f})
  }
  update();return {root,update}
}
