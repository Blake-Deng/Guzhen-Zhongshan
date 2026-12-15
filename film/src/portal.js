import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Flared gateway, inspired by the illuminated arches at the May 2026 visit.
// The arch ribs open toward the two large display islands in the main room.
export function makePortal(){
  const root=new T.Group(),{PI,cos,sin}=Math, V=(...a)=>new T.Vector3(...a)
  let seed=818
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const mats={
    shell:new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x4f402b,side:T.DoubleSide}),
    bright:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
    brass:new T.MeshPhongMaterial({vertexColors:true,shininess:67,specular:0xe5af68,side:T.DoubleSide})
  }
  const batches={bright:[],brass:[],shell:[]}
  const tint=new T.Color()
  function put(geo,color,kind='bright',x=0,y=0,z=0,rotation){
    if(rotation)geo.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)))
    geo.translate(x,y,z)
    if(geo.index)geo=geo.toNonIndexed()
    geo.deleteAttribute('uv')
    const a=new Float32Array(geo.attributes.position.count*3)
    tint.set(color)
    for(let i=0;i<a.length;i+=3)tint.toArray(a,i)
    geo.setAttribute('color',new T.BufferAttribute(a,3))
    batches[kind].push(geo)
  }
  const box=(x,y,z,w,h,d,col,kind='shell',ay=0)=>put(new T.BoxGeometry(w,h,d),col,kind,x,y,z,[0,ay,0])
  const curve=(points,r,col,kind='bright')=>put(new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length*2,r,7),col,kind)
  const wire=(x,y0,y1,z,w,col,kind='brass')=>put(new T.CylinderGeometry(w,w,y1-y0,5),col,kind,x,(y0+y1)/2,z)
  const facets=[0xd4c1aa,0xfff6e7,0xba905f,0xffedce,0xffffff,0xf9d090]
  const halo=[]
  function spot(x,y,z,w,h,c,amount,angle=0){
    const plane=new T.PlaneGeometry(w,h)
    plane.rotateY(angle);plane.translate(x,y,z)
    const t=new T.Color(c)
    plane.setAttribute('color',new T.Float32BufferAttribute(Array(4).fill([t.r,t.g,t.b,amount]).flat(),4))
    halo.push(plane)
  }
  // Quarter-round profiles. Add the opaque outer cladding only at the first arch.
  for(let j=0;j<4;j++){
    const w=2.54+j*.25,h=3.55+j*.16,y0=1.86+j*.05,z=.29-j*1.42
    const r=1.35+j*.06,a=w-r
    for(const s of [-1,1]){
      const path=[]
      for(let k=0;k<11;k++)path.push(V(s*w,k*y0/11,z))
      for(let k=0;k<=27;k++){
        const t=k*PI/54
        path.push(V(s*(a+r*cos(t)),y0+(h-y0)*sin(t),z))
      }
      for(let k=1;k<=10;k++)path.push(V(s*a*(1-k/10),h,z))
      curve(path,j===0?.067:.039,j===0?0x795d41:0x5e4232,'brass')
      const strip=path.map(p=>p.clone().add(V(-s*.018,-.011,j===0?.061:.032)))
      curve(strip,j===0?.014:.011,0xfff6de)
      if(j===0){
        const shape=new T.Shape()
        shape.moveTo(s*w,0)
        for(const p of path)shape.lineTo(p.x,p.y)
        shape.lineTo(0,4.91);shape.lineTo(6*s,4.91);shape.lineTo(6*s,0)
        put(new T.ExtrudeGeometry(shape,{depth:.144,bevelEnabled:false}),0x88725b,'shell',0,0,.115)
        box(s*4.05,2.08,.261,.012,4.11,.007,0x3e312b)
        box(s*4.21,.25,.263,3.27,.012,.009,0x4e3d32)
      }
    }
  }
  // Contrasting violet glass organ pipes and faceted amber tile sconces.
  for(const s of [-1,1]){
    const a=-s*.29
    box(s*2.52,1.67,-.89,.08,3.34,2.11,0x261e26,'shell',a)
    box(s*2.43,1.62,.119,.46,3.24,.105,0x302528,'shell')
    if(s<0){
      for(let i=0;i<126;i++){
        const u=random(),z=-.08-u*1.77,x=-2.12-u*.45-.16*random()
        const y=1.54+random()*.55+.24*sin(u*PI),h=.24+random()*.91
        wire(x,y+h*.5,3.12,z,.0029,0x615972)
        wire(x,y-h*.5,y+h*.5,z,.014+random()*.013,[0x431c98,0x9564fd,0x4633f7,0x764ee0,0xa88bff][i%5],'bright')
        wire(x+.018,y-h*.49,y+h*.49,z,.004,0xc8b6ff,'bright')
        if(i%4===0)put(new T.OctahedronGeometry(.041).scale(.64,1.7,.64),0x9451ff,'bright',x,y-h*.52,z)
      }
      spot(-2.06,1.94,-.93,2.47,2.89,0x6421ff,.66,1.25)
    }else{
      for(let i=0;i<10;i++){
        const u=i/9
        for(let j=0;j<7-Math.floor(4*u);j++){
          const x=2.12+u*.48,z=-.12-u*1.85,y=2.32-j*.184+u*.04
          box(x,y,z,.085,.168,.177,0xe59339,'brass',a)
          box(x-.039,y,z,.038,.153,.151,[0xffb232,0xff8714,0xffce45][(j+i)%3],'bright',a)
          put(new T.OctahedronGeometry(.094).scale(.53,.8,.83),j%2?0xffd764:0xffeb93,'bright',x-.074,y,z,[0,a,.2])
          box(x-.087,y+.012,z+.012,.014,.13,.03,0xfff7d1,'bright',a)
        }
      }
      spot(1.96,1.89,-.89,2.4,2.23,0xff7b03,.59,-1.25)
    }
  }
  // Scalloped gold fringe, edge lighting, and individually folded glass leaves.
  for(let j=0;j<3;j++){
    const bottom=[],upper=[]
    for(let i=0;i<=170;i++){
      const x=(i/170-.5)*8.52,z=.81-j*.62+.34*sin(1.48*x+j*2)
      const y=3.30+.17*cos(x*1.72-j*1.13)+.13*cos(x*.64)+.08*j
      bottom.push(V(x,y,z));upper.push(V(x,y+.55,z))
      wire(x,y,y+.56,z,.011+i%3*.0028,[0xc78432,0x996119,0xf5c05b,0xb77e32][i%4],'brass')
      if(i%2)wire(x,y+.07+random()*.1,y+.28+random()*.21,z+.022,.005,0xffdd76,'bright')
      if(i%3===0)put(new T.OctahedronGeometry(.017),0xfffdd8,'bright',x,y+random()*.49,z+.017)
    }
    curve(bottom,.018,0xfff9dc);curve(upper,.024,0xffdb7d)
  }
  for(let i=0;i<619;i++){
    const x=(random()-.5)*7.5,z=1.38-random()*2.74
    const y=3.31+.214*cos(1.68*x+.85*z)+.218*random()+.046*z
    const t=random()*PI,r=.057+.089*random(),half=r*.37,dip=.019+random()*.04
    for(const s of [-1,1]){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute([-r,0,0,0,-dip,0,0,0,half*s,0,0,half*s,0,-dip,0,r,.007,0],3))
      g.computeVertexNormals()
      put(g,(i%11<3?[0xa4bc45,0xe4fc99]:i%7===0?[0x9f7929,0xffdc81]:[0xfff4d1,0xfffef3])[s<0?0:1],'bright',x,y,z,[.4*sin(i*5),t,.54*cos(i*3)])
    }
    if(i%18===0)spot(x,y,z,.44,.31,0xffd969,.26)
  }
  // A spine of hanging crystal flowers recedes along the centre of the shop.
  for(let i=0;i<73;i++){
    const z=-1.32-random()*3.02,x=(random()-.5)*(1.5+.2*sin(z*3)),y=2.81+.42*random()+.18*cos(x*4+z*2)
    wire(x,y,4.31,z,.0025,0x756963)
    put(new T.OctahedronGeometry(.085,1).scale(1,.78,1),facets[i%facets.length],'bright',x,y,z)
    for(let k=0;k<5;k++){
      const a=k*1.2566
      put(new T.OctahedronGeometry(.058).scale(.87,.7,.85),facets[(i+k)%facets.length],'bright',x+.064*cos(a),y+.009,z+.064*sin(a),[.12,a,.3])
    }
    if(i%3===0)spot(x,y,z+.08,.48,.48,0xffebc5,.46)
  }
  for(const k in batches)root.add(new T.Mesh(mergeGeometries(batches[k]),mats[k]))
  const n=64,data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const u=(i%n+.5)/32-1,v=(Math.floor(i/n)+.5)/32-1
    data.set([255,255,255,255*Math.max(0,1-u*u-v*v)**3],4*i)
  }
  const glowMap=new T.DataTexture(data,n,n)
  glowMap.magFilter=T.LinearFilter;glowMap.needsUpdate=true
  const haze=new T.Mesh(mergeGeometries(halo),new T.MeshBasicMaterial({map:glowMap,vertexColors:true,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}))
  haze.renderOrder=3;root.add(haze)
  // Light stone continues through the door. Subtle violet and amber reflections
  // sit below foot contact shadows and dissolve toward the shop interior.
  const floor=new T.MeshPhongMaterial({color:0xd0c3b8,shininess:56,specular:0x4f4945})
  floor.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 marbleP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmarbleP=position;')
    shader.fragmentShader='varying vec3 marbleP;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 q=marbleP.xz;
      vec2 f=abs(fract(q/1.25)-.5);
      float seam=smoothstep(.495,.5,max(f.x,f.y));
      float vein=sin(q.y*5.7+1.3*sin(2.1*q.x)+.25*sin(8.5*q.y+q.x*4.1));
      float k=sin(q.x*48.+q.y+.4*sin(q.y*7.5));
      float strip=exp(-.24*(q.y-.21)*(q.y-.21));
      float offset=q.x+.012*vein;
      outgoingLight*=.94-.40*strip-.13*seam+.014*vein+.055*smoothstep(.97,1.,vein);
      outgoingLight+=(.91+.09*k)*strip*(vec3(.16,.04,.38)*exp(-1.21*pow(abs(offset+2.08),2.))+vec3(.57,.26,.05)*exp(-1.68*pow(abs(offset-2.12),2.)));
      outgoingLight+=vec3(.41,.33,.22)*strip*exp(-18.*pow(abs(abs(offset)-2.55),2.));
      outgoingLight=mix(vec3(.226,.184,.155)*(1.-.2*seam),outgoingLight,smoothstep(-1.8,-.12,q.y));
      #include <opaque_fragment>`)
  }
  const tile=new T.PlaneGeometry(20,10.5).rotateX(-PI/2).translate(0,.0025,3.45)
  const base=new T.Mesh(tile,floor);base.receiveShadow=true;root.add(base)
  return root
}
