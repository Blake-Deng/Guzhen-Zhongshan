import * as T from 'three'
import {makeWindows} from './windows.js'
import {makeLifts} from './lifts.js'
// Photographic references: s-light.world, Jingsourcing's Guzhen guide.
// Aperture and gallery lengths are estimates, not a survey.
export function makeAtrium(){
  const root=new T.Group(),hall=new T.Group()
  root.name='灯饰商场 · 星河中庭'
  root.add(hall)
  const {PI,sin,cos,atan2,hypot}=Math,TAU=PI*2
  let state=31971
  const rnd=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const vec=(...p)=>new T.Vector3(...p)
  function texture(w,h,draw){
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    draw(c.getContext('2d'),w,h)
    const t=new T.CanvasTexture(c)
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
    return t
  }
  function mesh(geo,mat,x=0,y=0,z=0,parent=hall){
    const o=new T.Mesh(geo,mat)
    o.position.set(x,y,z);parent.add(o);return o
  }
  const flat=(color,params={})=>new T.MeshBasicMaterial({color,...params})
  const lit=new T.MeshPhongMaterial({specular:0x4f473b,shininess:42})
  const glow=flat(0xffffff),glass=flat(0x9db7c0,{opacity:.32,transparent:true,depthWrite:false,side:T.DoubleSide})
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,24,16),pearl=new T.SphereGeometry(1,7,5),pipe=new T.CylinderGeometry(1,1,1,6)
  const groups=new Map(),dummy=new T.Object3D()
  function instance(geo,mat,p,scale,color,q){
    let sets=groups.get(geo)
    if(!sets)groups.set(geo,sets=new Map())
    if(!sets.has(mat))sets.set(mat,[])
    dummy.position.set(...p);dummy.scale.set(...scale)
    if(typeof q==='number')dummy.rotation.set(0,q,0)
    else if(q)dummy.quaternion.copy(q)
    else dummy.rotation.set(0,0,0)
    dummy.updateMatrix()
    sets.get(mat).push([dummy.matrix.clone(),new T.Color(color)])
  }
  const box=(p,s,c,m=lit,q=0)=>instance(cube,m,p,s,c,q)
  const bead=(p,r,c,m=glow)=>instance(r<.35?pearl:ball,m,p,[r,r,r],c)
  const line=(a,b,r,c,m=lit)=>{
    const u=vec(...a),v=vec(...b),d=v.clone().sub(u)
    instance(pipe,m,u.lerp(v,.5).toArray(),[r,d.length(),r],c,new T.Quaternion().setFromUnitVectors(vec(0,1,0),d.normalize()))
  }
  const H=5.45,N=11,roof=H*N,aisle=makeWindows()
  hall.add(makeLifts())
  const stripsets=new Map()
  // One continuous profile wrapped around four radiused corners.
  function band(radius,y,delta,dy,mat,rep=0,offset=0){
    if(!stripsets.has(mat))stripsets.set(mat,{p:[],uv:[],idx:[]})
    const {p,uv,idx}=stripsets.get(mat)
    let L=0,last=null
    for(let k=0;k<=4;k++){
      let a=k*PI/2
      const x=k%4===0||k===3?26:-26,z=k%4<2?15:-15
      for(let m=0;m<=(k===4?0:9);m++){
        let ang=a+m*PI/18,c=cos(ang),s=sin(ang)
        const X=x+c*(3+radius),Z=z+s*(3+radius)
        let v=p.length/3
        if(last){L+=Math.hypot(X-last[0],Z-last[1]);idx.push(v-2,v-1,v,v,v-1,v+1)}
        for(let j=0;j<2;j++){
          p.push(X+c*delta*j,y+dy*j,Z+s*delta*j)
          uv.push(rep?offset+L/rep:0,j)
        }
        last=[X,Z]
      }
    }
  }
  const retail=flat(0xffffff,{map:aisle,side:T.DoubleSide})
  const mass=flat(0xe5e2da,{side:T.DoubleSide}),white=flat(0xfff8e6,{side:T.DoubleSide})
  const inset=flat(0x837f7c,{side:T.DoubleSide}),rail=flat(0x70777a,{side:T.DoubleSide})
  const underside=flat(0x88847e,{side:T.DoubleSide}),top=flat(0xeee9e1,{side:T.DoubleSide})
  const iron=flat(0xa1a6a9,{side:T.DoubleSide})
  const pane=flat(0x6c8791,{transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide})
  for(let f=0;f<N;f++){
    let y=H*f
    band(6.5,y,0,H-.6,retail,62+2*(f%3),f%2?.61:.07*(f%5))
    band(.025,y+H-1.12,6.7,0,underside)
    band(.015,y+H-1.12,0,1.13,mass)
    band(.005,y+H-.98,0,.06,iron)
    band(.002,y+H-.81,0,.135,white)
    band(-.005,y+H-.25,0,.035,top)
    band(.019,y+H-.063,0,.06,inset)
    band(.04,y+H,6.54,0,top)
    band(.41,y+H-1.123,.17,0,white)
    band(3.35,y+H-1.126,.093,0,white)
    band(5.6,y+H-1.12,.016,.57,inset)
    if(f){
      band(.01,y,0,1.16,pane)
      band(.003,y+.015,0,.17,iron)
      band(0,y+1.12,0,.066,rail)
      band(-.003,y+1.18,.11,0,top)
    }
    for(let side of [-1,1])for(let axis=0;axis<2;axis++){
      let R=axis?29:18,b=axis?15:26
      const loc=(u,Y,r)=>axis?[(R+r)*side,y+Y,u]:[u,y+Y,(R+r)*side]
      const sz=(x,Y,z)=>axis?[z,Y,x]:[x,Y,z]
      if(f)for(let u=-b;u<=b;u+=1.735)box(loc(u,.61,.051),sz(.038,1.11,.05),0xb7bcc0)
      for(let u=-b;u<b;u+=2.07){
        box(loc(u,H-1.14,1.32),sz(.173,.032,.195),0xfffef7,glow)
        box(loc(u,H-1.14,5.1),sz(.155,.035,.135),0xffedc5,glow)
      }
      for(let u=-b;u<=b;u+=8.08){
        box(loc(u,2.21,5.8),sz(.66,4.42,.72),0xe8e2d6)
        box(loc(u,2.19,5.4),sz(.055,4.4,.03),0xfff4d8,glow)
        if(!f){
          box(loc(u,.27,5.79),sz(.7,.54,.759),0x746554)
          box(loc(u,3.84,5.4),sz(.46,.34,.08),0x584f44)
        }
      }
    }
  }
  for(const [m,{p,uv,idx}] of stripsets){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);mesh(g,m)
  }
  const font=' "PingFang SC","Hiragino Sans GB",sans-serif'
  function banner(x,y,z,w,h,label,id,angle,scheme){
    const map=texture(384,1080,(g,W,D)=>{
      const gd=g.createLinearGradient(0,0,0,D)
      gd.addColorStop(0,scheme?'#391946':'#08204c');gd.addColorStop(.38,scheme?'#98325b':'#085b90');gd.addColorStop(1,scheme?'#422641':'#103c75')
      g.fillStyle=gd;g.fillRect(0,0,W,D)
      g.strokeStyle='#f5faff7a';g.lineWidth=2
      for(let i=-5;i<=5;i++){
        g.beginPath();g.ellipse(W/2,235,52,162,i*.29,0,TAU);g.stroke()
      }
      g.textAlign='center';g.fillStyle='#fff';g.font='bold 28px Arial';g.fillText('STAR ALLIANCE',192,66)
      g.font='bold 44px'+font;g.fillText('星 光 联 盟',192,477)
      g.font='bold 67px'+font;g.fillText(label,192,623,345)
      g.font='bold 35px Arial';g.fillText('LIGHTING  MALL',192,701)
      g.fillRect(68,778,248,3);g.font='bold 112px Arial';g.fillText(id,192,931)
      g.font='bold 25px Arial';g.fillText('GUZHEN    CHINA',192,1011)
    })
    let o=mesh(new T.PlaneGeometry(w,h),flat(0xffffff,{map,side:T.DoubleSide}),x,y,z)
    o.rotation.y=angle
    box([x,y+h/2,z],[w+.12,.094,.119],0x525960,lit,angle)
    box([x,y-h/2,z],[w+.12,.125,.119],0x39383d,lit,angle)
    for(let s of [-1,1]){
      let X=x+s*w*.38*cos(angle),Z=z-s*w*.38*sin(angle)
      line([X,y+h/2,Z],[X,roof,Z],.016,0x32353a)
    }
  }
  for(let i of [-1,1]){
    banner(10.4*i,13.9,-8.9,3.04,8.55,i>0?'艺术水晶':'家居照明',i>0?'8F':'5F',-i*.09,0)
    banner(21*i,10.9,-10.83,2.16,7.4,i>0?'原创灯饰':'灯光设计',i>0?'3F':'6F',-i*.34,1)
    banner(13.9*i,23.4,9.55,2.77,8.05,'国际灯饰','9F',-i*1.34,0)
  }
  // Long LED sky with scalloped edges and the illuminated spiral inlays.
  const sky=texture(3072,1792,(g,w,h)=>{
    g.fillStyle='#999ca4';g.fillRect(0,0,w,h)
    g.strokeStyle='#e8f4fc';g.lineWidth=4;g.strokeRect(24,24,w-48,h-48)
    g.save();g.translate(0,h/2)
    for(let side of [-1,1]){
      g.save();g.scale(1,side)
      for(let k=0;k<5;k++){
        let a=294-k*23
        g.fillStyle=['#414f67','#b9eaff','#749fca','#8fe7ff','#56aaec'][k]
        g.beginPath()
        g.moveTo(0,0)
        for(let x=0;x<=w;x+=4)g.lineTo(x,a+32*sin(x/170+k*.6)+9*cos(x/57))
        g.lineTo(w,0);g.closePath();g.fill()
      }
      for(let x=130;x<w-100;x+=450){
        for(let j=0;j<260;j++){
          let a=j*.033,r=20+j*.89
          g.fillStyle='#e2f7ff';g.fillRect(x+r*cos(a),570+r*sin(a),4,4)
        }
        let d=g.createRadialGradient(x+10,566,1,x+10,566,73)
        d.addColorStop(0,'#fcffff');d.addColorStop(.38,'#59d9ff');d.addColorStop(1,'#4184dc00')
        g.fillStyle=d;g.fillRect(x-70,492,157,151)
      }
      g.restore()
    }
    g.fillStyle='#2569b4';g.fillRect(0,-167,w,334)
    for(let j=0;j<98;j++){
      let x=rnd()*w,y=rnd()*300-150,r=84+rnd()*109
      let gd=g.createRadialGradient(x,y,0,x,y,r);gd.addColorStop(0,'#d2fbffbf');gd.addColorStop(1,'#50cbff00')
      g.fillStyle=gd;g.fillRect(x-r,y-r,2*r,2*r)
    }
    g.restore()
  })
  const ceiling=mesh(new T.PlaneGeometry(62,38),flat(0xffffff,{map:sky}),0,roof-.01,0);ceiling.rotation.x=PI/2
  // Silver discs and suspended lighting instruments at different levels.
  for(let i=-4;i<=4;i++)for(let s of [-1,1]){
    const x=i*5.71,z=9.54*s,y=roof-3.75-.83*cos(i+.3*s)
    line([x,roof,z],[x,y,z],.03,0x242128)
    bead([x,y,z],.49,0x737370,lit)
    box([x,y-.46,z],[.36,.06,.32],0xffeac4,glow)
  }
  const mirrored=new T.Group()
  hall.add(mirrored)
  const env=new T.WebGLCubeRenderTarget(512,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
  const sphereMat=new T.MeshBasicMaterial({color:0xcbcfd5,envMap:env.texture,reflectivity:1})
  const chrome=flat(0x292c30),bronze=flat(0xa29275),edge=flat(0xffefd7)
  function disc(x,y,z,r,h,m,parent=hall){
    return mesh(new T.CylinderGeometry(r,r,h,72),m,x,y,z,parent)
  }
  for(const [x,z,r] of [[0,-1.01,2.38],[-1.94,1.4,1.29],[1.91,1.46,1.14]]){
    disc(x,.126,z,r*1.08,.25,chrome)
    disc(x,.256,z,r*1.055,.032,bronze)
    disc(x,.275,z,r*1.028,.04,chrome)
    disc(x,.34,z,r*.61,.1,edge)
    mesh(new T.SphereGeometry(r,88,52),sphereMat,x,r+.31,z,mirrored)
    for(let j=0;j<15;j++){
      let a=j*TAU/15
      bead([x+r*.93*cos(a),.32,z+r*.93*sin(a)],.028,0xffcc75)
    }
  }
  for(let j=0;j<24;j++){
    const a=j*TAU/24,dx=7.26*cos(a),dz=7.26*sin(a)
    disc(dx,.012,dz,.35,.024,bronze)
    disc(dx,.024,dz,.285,.01,edge)
  }
  // Small pools of light from the overhead sky and the display cases.
  const marble=texture(3072,2048,(g,w,h)=>{
    g.fillStyle='#dbd5c7';g.fillRect(0,0,w,h)
    for(let i=0;i<64;i++)for(let j=0;j<42;j++){
      let x=i*48,y=j*49
      g.fillStyle='rgba(143,128,113,'+rnd()*.16+')';g.fillRect(x,y,48,49)
      g.lineWidth=.62;g.strokeStyle='#846e584c';g.strokeRect(x,y,48,49)
      for(let k=0;k<3;k++){
        let q=rnd()*40+y
        g.beginPath();g.moveTo(x,q);g.bezierCurveTo(x+6,q-3,x+12,q+6,x+48,q+4)
        g.lineWidth=2*rnd();g.strokeStyle=rnd()>.5?'#8677581a':'#ffffff26';g.stroke()
      }
    }
    let d=g.createRadialGradient(w/2,h/2,40,w/2,h/2,210)
    d.addColorStop(0,'#211d17af');d.addColorStop(.68,'#49392955');d.addColorStop(1,'#24191200')
    g.fillStyle=d;g.fillRect(0,0,w,h)
    for(let i of [-1,1]){
      let a=g.createLinearGradient(0,h/2+i*526,0,h/2+i*990)
      a.addColorStop(0,'#241f1100');a.addColorStop(.78,'#5c524852');a.addColorStop(1,'#ffdfa677')
      g.fillStyle=a;g.fillRect(0,h/2,w,i*h/2)
    }
  })
  const floor=mesh(new T.PlaneGeometry(73,50),flat(0xffffff,{map:marble,transparent:true,opacity:.735,depthWrite:false}),0,0,0,root)
  floor.rotation.x=-PI/2;floor.renderOrder=2
  // A column of reflected warm downlights under each lift landing.
  for(const d of [-1,1])for(const f of [3,4,7,8]){
    for(let side of [-1,1]){
      let x=d*25.4,z=side*15.64,y=f*H
      if((d>0&&(f===4||f===8))||(d<0&&(f===3||f===7)))continue
      box([x,y-.67,z],[4.4,.052,4.82],0xb8b1a4)
      for(let k=0;k<3;k++)box([x,y-.71,z+(k-1)*1.61],[3.5,.044,.061],0xffecce,glow)
    }
  }
  // Recessed seats and a second line of signs beyond the sculpture.
  for(let s of [-1,1]){
    for(let z of [-7,5]){
      let x=16*s
      box([x,.175,z],[2.53,.35,1.44],0x544e4c)
      box([x,.392,z],[2.6,.125,1.46],0x977964)
      for(let i=-1;i<2;i++)box([x+i*.841,.501,z],[.805,.126,1.45],0x867264)
    }
  }
  for(const [geo,sets] of groups)for(const [m,items] of sets){
    const o=new T.InstancedMesh(geo,m,items.length)
    items.forEach(([matrix,color],i)=>{o.setMatrixAt(i,matrix);o.setColorAt(i,color)})
    hall.add(o)
  }
  const reflection=hall.clone()
  reflection.scale.y=-1;root.add(reflection)
  let ready=false
  function bake(renderer){
    // Capture our own gallery and gallery lights, not a photographic backdrop.
    const tmp=new T.Scene(),probe=new T.CubeCamera(.15,105,env)
    const hidden=reflection.children[hall.children.indexOf(mirrored)]
    mirrored.visible=hidden.visible=false
    tmp.background=new T.Color(0xbab4ad)
    tmp.add(root,new T.HemisphereLight(0xfff8ef,0xcccccc,2.5),probe)
    const old=renderer.localClippingEnabled
    renderer.localClippingEnabled=false;probe.position.set(0,2.48,0);probe.update(renderer,tmp)
    renderer.localClippingEnabled=old
    mirrored.visible=hidden.visible=true
    tmp.remove(root);ready=true
  }
  return {root,bake,update(t){if(ready)sky.offset.x=0}}
}
