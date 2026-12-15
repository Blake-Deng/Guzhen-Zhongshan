import {makeExterior} from './exterior.js'
import {makePortal} from './portal.js'
import * as T from 'three'
import {makeGate} from './gate.js'
import {makeShop} from './shop.js'
import {makeAtrium} from './atrium.js'
import {makeActor} from './actors.js'
import {makePhone} from './prop.js'
import {lens} from './lens.js'
import lips from './lips.json'
const {PI,sin,cos,min,max,abs,exp}=Math
const clamp=x=>min(1,max(0,x))
const mix=(a,b,p)=>a+(b-a)*p
const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,16/9,.025,120)
const renderer=new T.WebGLRenderer({powerPreference:'high-performance',preserveDrawingBuffer:true})
const w=Number(new URL(location.href).searchParams.get('width'))||1920,h=Math.round(w*9/16)
renderer.setSize(w,h)
const shoot=lens(renderer,w,h)
document.body.append(renderer.domElement)
const room=makeShop(),hall=makeAtrium(),gate=makeGate(),K=makeActor('K'),L=makeActor('L'),phone=makePhone()
const portal=makePortal();room.root.add(phone.root,portal);hall.bake(renderer)
scene.background=new T.Color(0x586673)
const ambient=new T.HemisphereLight(0xfff7eb,0xe2c6b0,1.38),key=new T.DirectionalLight(0xfff5e9,1.48)
const edge=new T.DirectionalLight(0xb4d7ff,.84)
key.position.set(-3,6,5);edge.position.set(3,3,-5)
scene.add(ambient,key,edge,room.root,hall.root,gate.root,K.root,L.root)
function shade(obj){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,1,64,64,64)
 for(const [a,b] of [[0,.88],[.28,.63],[.6,.23],[1,0]])g.addColorStop(a,'rgba(0,0,0,'+b+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(c)
 for(let j=0;j<2;j++){
  let o=new T.Mesh(new T.PlaneGeometry(j?1.93:.76,j?1.47:.8),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:j?.53:.68,depthWrite:false}))
  o.position.set(0,.023,-j*.23);o.rotation.x=-PI/2;o.renderOrder=5;obj.add(o)
 }
}
shade(K.root);shade(L.root)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
key.castShadow=true;key.shadow.mapSize.set(2048,2048)
Object.assign(key.shadow.camera,{left:-6,right:6,bottom:-6,top:6,near:.5,far:26})
key.shadow.camera.updateProjectionMatrix()
key.shadow.normalBias=.008;key.shadow.bias=-.0003
scene.add(key.target)
for(let actor of [K,L])actor.root.traverse(o=>{if(o.isSkinnedMesh){o.castShadow=true;o.receiveShadow=true}})
for(let set of [room,gate])set.root.traverse(o=>{if(o.isMesh&&o.material.isMeshPhongMaterial&&!o.material.transparent)o.receiveShadow=true})
renderer.localClippingEnabled=true
const cut=new T.Plane(new T.Vector3(0,0,-1),0)
hall.root.traverse(o=>{if(o.material)o.material.clippingPlanes=[cut]})
const existing=gate.root.children.at(-1).geometry
function extras(lo,hi,bx,bz,ex,ez,a){
 const g=existing.clone(),indices=[]
 for(let k=0;k<g.index.count;k+=3){
   let i=g.index.getX(k),px=g.attributes.position.getX(i)
   if(px<lo||px>hi)continue
   indices.push(i,g.index.getX(k+1),g.index.getX(k+2))
 }
 g.setIndex(indices);g.translate(-bx,0,-bz);g.rotateY(a)
 const obj=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true}));obj.position.set(ex,.001,ez);hall.root.add(obj)
 const inv=obj.clone();inv.scale.y=-1;inv.position.y=-.002;hall.root.add(inv)
 const base=new T.Group();base.position.set(ex,0,ez);hall.root.add(base);shade(base)
}
extras(-13,-9,-11.18,3.74,-6.9,5.24,.77)
extras(2,6,4.1,4.13,6.14,2.49,-2.68)
extras(56,60,58.14,3.33,9.11,9.7,-1.4)
extras(45,48,46.55,4.3,-6.41,-1.29,.88)
extras(-40,-36,-38.8,3.32,2.56,-6.18,.66)
extras(-13,-9,-11.18,3.74,16.08,-10.99,1.11)
extras(2,6,4.1,4.13,-11.9,-10.18,-.52)
extras(45,48,46.55,4.3,19.8,7.1,1.48)
extras(-38.4,-37.7,-38.22,3.32,-6.2,12.3,2.38)
extras(-13,-9,-11.18,3.74,-12.7,13.25,2.71)
const shopper=makeActor('L')
shopper.root.traverse(o=>{
 if(!o.isSkinnedMesh)return
 const a=o.geometry.attributes.color
 for(let i=0;i<a.count;i++)if(a.getX(i)>a.getY(i)*2.8&&a.getX(i)<.49){
  const v=a.getX(i)
  a.setXYZ(i,v*.16,v*.78,v*.71)
 }
})
shopper.root.rotation.y=1.53
hall.root.add(shopper.root);shade(shopper.root)
const V=(...p)=>new T.Vector3(...p)
function reflectedPerson(actor,parent){
 const body=actor.root.children[0],copy=new T.SkinnedMesh(body.geometry,body.material)
 copy.skeleton=body.skeleton;copy.bindMode=T.DetachedBindMode
 copy.frustumCulled=false;copy.matrixAutoUpdate=false
 copy.onBeforeRender=()=>{copy.bindMatrixInverse.copy(body.bindMatrixInverse)}
 parent.add(copy)
 return (visible,y)=>{
   copy.visible=visible
   if(visible){
     actor.root.updateMatrixWorld(true)
     copy.matrix.makeScale(1,-1,1).setPosition(0,y*2,0).multiply(body.matrixWorld)
     copy.matrixWorldNeedsUpdate=true
   }
 }
}
const buyerMirror=reflectedPerson(K,scene),shopperMirror=reflectedPerson(shopper.root?shopper:K,hall.root)
const dusk=new T.Scene(),district=makeExterior()
const sky=new T.HemisphereLight(0xfff8ee,0xd5c5be,1.36),sun=new T.DirectionalLight(0xffeed7,1.43)
sun.position.set(-5,8,6);dusk.add(district.root,sky,sun)
const flying=new T.PerspectiveCamera(34.5,16/9,.5,1500)
function frame(now){
 const n=Math.round(now*24)
 const t=now+(n<23?0:n<52?4:n<93?8:n<371?30:36)/24
 if(n<23){
   district.update(t)
   flying.position.set(-176+10*t,54-1.3*t,213-4*t)
   flying.lookAt(-26+4*t,30,36)
   shoot(dusk,flying,t,201,0,.90)
   return renderer.domElement
 }

 const p=(a,b)=>clamp((t-a)/(b-a)),s=(a,b)=>{let v=p(a,b);return v*v*(3-2*v)}
 const gateShot=n<52,atrium=n<93,entering=t<6.25
 portal.visible=!atrium&&entering; gate.root.visible=gateShot;hall.root.visible=atrium;room.root.visible=!atrium
 hall.root.position.set(0,gateShot?-.03:0,gateShot?-18.84:0)
 cut.constant=gateShot?-.17:33; if(atrium){
   hall.update(t)
   shopper.root.position.set(-1.84+t*1.28,.001,7.94+t*.056)
   shopper.pose({t,walk:.99,look:.19,tilt:.07})
 }
 gate.update(s(1.167,2.11))
 const lamp=s(7.55,7.96)
 room.update({t,mode:t<7.75?'cool':'warm',power:1-.73*sin(lamp*PI),height:1.66})
 phone.update(t)
 const talk=x=>lips[x]?.[Math.round(now*48)]||0
 // A delayed double take, an annoyed glance back at the counter and
 // two sharply accented syllables after the audio cuts.
 const beat=(a,b)=>Math.exp(-(((now-a)/b)**2))
 const glare=s(19.13,19.58),swear=s(20.76,20.96)
 const recoil=beat(17.59,.118)
 const stress=beat(19.465,.083)+.86*beat(19.718,.101)
 const angle=s(10.435,10.9),back=s(12.58,13.28)
 const walk=s(10.49,10.8)*(1-s(12.45,12.92))
 const dist=1.37*(min(12.68,max(10.66,t))-10.66)
 const z=gateShot?3.12-1.48*t:atrium?12.48-1.41*(t-2.5):entering?1.55-1.49*(t-4.875):-13.42+dist
 const x=gateShot?-.49+.153*t:atrium?-2.01:entering?-.39:-1.76+.23*angle-.078*dist
 K.root.position.set(x,.002,z)
 K.root.rotation.y=entering?PI-(gateShot?.118:0):1.24-1.38*angle+2.19*back-.24*s(18.47,19.07)+.17*s(19.88,20.58)
 key.target.position.set(0,.87,z)
 key.position.set(-3,7.5,z+5)
 const lz=-13.31
 L.root.visible=!atrium
 L.root.position.set(1.69,.002,lz)
 L.root.rotation.y=-1.16+.37*s(10.7,12.69)-.41*s(14.5,15.24)
 const gest=(name,a,b)=>({gesture:name,phase:p(a,b)})
 const hand=t<7.96?gest('point',6.04,7.93):t<10.48?gest('speak',9.08,10.48):t<13?{}:t<15.3?gest('show',13.02,15.13):t<18.7?gest('think',16.6,18.63):gest('speak',19.69,21.93)
 const reaction=t<9.23?gest('show',7.22,9.23):t<11?gest('no',9.91,10.87):t<14?gest('wave',11.75,13.81):t<16.9?gest('point',14.15,16.9):gest('yes',18.18,19.5)
 K.pose({t,walk:entering?1:walk,talk:Math.min(1,talk('K')*(1+.29*glare)),irritated:glare,outburst:stress,surprise:recoil,
    look:entering?.18*sin(t*1.6)+(t>4.875?.34*s(4.88,5.78):0):.29+.39*s(6.14,6.73)*(1-s(7.85,8.56))-.29*angle+.62*s(12.08,12.84)-.31*back+.35*s(14.79,15.45)-.53*s(16.95,17.54)-.72*s(18.25,18.81)+.16*recoil+.32*glare+.115*Math.sin(9.8*(now-17.83))*glare*(1-swear)-.23*swear+.11*stress,
    tilt:entering?.07+.23*s(2.8,4.1):-.029+.15*s(6.08,6.64)*(1-s(7.91,8.7))-.33*s(14.72,15.39)+.28*s(16.85,17.72)-.1*s(18.5,19.12)+.075*recoil-.11*glare-.06*beat(18.45,.098)+.075*beat(18.85,.098)-.102*stress,...entering?{}:hand})
 L.pose({t,talk:talk('L'),look:-.37+.29*s(10.84,12.45)-.28*s(14.65,15.15),tilt:.042-.28*s(14.39,14.95)+.26*s(16.52,17.3),...reaction})
 buyerMirror(atrium&&(!gateShot||z<.25),gateShot?-.03:0)
 shopperMirror(atrium,0)
 let focus=3,blur=.005,bright=1.12
 const sw=sin(t*6.03),bob=-cos(t*12.07)
 function cam(pos,target,fov,r=0,b=.006,e=1.09,d=null){
   camera.position.set(...pos)
   const a=V(...target)
   camera.lookAt(a);camera.rotateZ(r)
   camera.fov=fov;camera.updateProjectionMatrix()
   focus=camera.position.distanceTo(d?V(...d):a);blur=b;bright=e
 }
 if(gateShot){
   let u=p(1.125,2.5)
   cam([-.98+u*.83+.026*sw,1.4+.15*u+.023*bob,z+4.23-2.14*u],[.32-.43*u,2.64-1.35*u,-.32-4.65*u],60-4*u,.006*sw,.00094,.99,[x,1.45,z])
 }else if(atrium){
   let u=p(2.5,4.21),a=s(2.71,4.11)
   cam([x+.45+.76*u+.028*sw,1.53+.087*u+.022*bob,z+2.72+.7*u],[.47+8.96*a,2.98+17.83*a,-3.84+1.03*a],63+13*a,.003*sw,.00006,.97)
 }else if(entering){
   let u=p(4.875,6.25)
   cam([.49+.038*sw-.14*u,1.46+.087*u+.02*bob,z+2.95-.61*u],[-.19-.64*s(4.88,6.25),2.11+.19*u,-5.38],56+.8*u,.004*sw,.001,.955,[x,1.4,z])
 }else if(t<7.5){
   let u=p(6.25,7.5)
   cam([-.46+.45*u,1.46+.04*u,-9.59-.24*u],[0,1.26,-13.6],39,.001,.003,1.28)
 }else if(t<8.25){
   let u=p(7.5,8.25)
   cam([-1.61+u*.47,1.24+.12*u,-12.46],[0,1.85,-14],24,.012,.014,1.14)
 }else if(t<9.20833){
   let u=p(8.25,9.21)
   cam([.18+.13*u,1.48,-11.93-.14*u],[1.495,1.377,-13.36],29,.001,.014,1.22,[1.68,1.45,lz])
 }else if(t<10.0833){
   let u=p(9.20833,10.0833)
   cam([-.25-.28*u,1.55,-11.95-.12*u],[-1.562,1.457,-13.38],26,.006,.012,1.23,[x,1.51,z])
 }else if(t<10.6666){
   cam([.125,1.59,-12.11],[1.566,1.465,lz],21.5-1.1*p(10,10.667),.0,.018,1.23,[1.69,1.5,lz])
 }else if(t<13.125){
   let u=p(10.667,13.125)
   cam([-.64-1.32*u+.016*sw,1.38+.12*u+.011*bob,-9.41+1.21*u],[.12-1.33*u,1.26+.15*u,-13.18+dist*.71],39-9*u,.002*sw,.0022,1.21,[x,1.45,z])
 }else if(t<14.4583){
   let snap=s(13.12,13.33)
   cam([.022,1.57,-11.10+.16*p(13.12,14.46)],[x+.084,1.56,z-.042],29-7*snap,-.017*snap,.021,1.29,[x,1.58,z])
 }else if(t<15.54166){
   let u=p(14.458,15.54)
   cam([-.07-.21*u,1.4,-11.77],[1.43,1.355,-13.29],27,.006,.013,1.16,[1.69,1.46,lz])
 }else if(t<16.95833){
   let u=p(15.542,16.958)
   cam([-1.046+.026*u,1.148-.09*u,-13.421-.029*u],[-1.08,.772,-13.59],33-.8*u,.023,.014,1.14)
 }else{
   let u=p(16.958,19.5)
   // The HUD clears before the push-in. The final snap is a real lens change.
   const push=s(19.12,19.52),snap=s(20.802,20.96)
   cam([-.056-.26*u-.133*push,1.605+.018*push,-11.17+.45*u+.1*push],
       [x+.155-.106*push,1.51+.058*u+.063*push-.022*stress,z-.021],
       29-5*u-4.3*push-3.1*snap,-.007+.012*push-.008*stress,.015,1.32,[x,1.6,z])
 }
 shoot(scene,camera,t,focus,blur,bright)
 return renderer.domElement
}
window.frame=frame
