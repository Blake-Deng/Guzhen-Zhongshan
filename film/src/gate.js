// West entrance close set. Coordinates relative to the glass line, +Z out.
import * as T from 'three'
import {Mesh} from '../../src/model.js'
import {visitors} from '../../src/forecourt-visitors.js'
import {westFace} from '../../src/showrooms.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const {cos,sin,PI}=Math
export function makeGate(){
 const root=new T.Group(),sets=new Map(),doors=[]
 const solid=new T.MeshPhongMaterial({vertexColors:true,specular:0x485766,shininess:42})
 const light=new T.MeshBasicMaterial({vertexColors:true})
 const glass=new T.MeshPhongMaterial({vertexColors:true,opacity:.28,transparent:true,depthWrite:false,shininess:52,specular:0xcfecff})
 function geo(g,x,y,z,color,mat=solid,parent=root,rot=0){
   g.rotateY(rot);g.translate(x,y,z)
   const c=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3)
   for(let k=0;k<rgb.length;k+=3)c.toArray(rgb,k)
   g.setAttribute('color',new T.BufferAttribute(rgb,3))
   if(!sets.has(parent))sets.set(parent,new Map())
   const group=sets.get(parent)
   if(!group.has(mat))group.set(mat,[])
   group.get(mat).push(g)
 }
 function box(x,y,z,w,h,d,c,...args){geo(new T.BoxGeometry(w,h,d),x,y,z,c,...args)}
 function sign(x,y,z,w,h,lines,back='#27272c'){
   const ca=document.createElement('canvas');ca.width=2048;ca.height=Math.round(2048*h/w)
   const ctx=ca.getContext('2d')
   if(back){ctx.fillStyle=back;ctx.fillRect(0,0,2048,ca.height)}
   ctx.textBaseline='middle';ctx.textAlign='center'
   for(const [tx,line,size,col,m=1] of lines){
     ctx.font='700 '+Math.round(size*ca.height)+'px "PingFang SC",sans-serif'
     ctx.fillStyle=col;ctx.shadowColor=col;ctx.shadowBlur=6
     ctx.fillText(tx,1024,ca.height*line,2000*m)
   }
   let tex=new T.CanvasTexture(ca);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
   const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:!back}))
   o.position.set(x,y,z);root.add(o)
 }
 const ink=0x655243,bronze=0xbb9673
 for(let i=-14;i<=14;i++){
   for(let j=0;j<=10;j++)box(i*1.16,-.061,.5+j*1.01,1.156,.12,1.006,[0x8c8f93,0x96979a,0x939ba1,0x979799][(i*881+j*339+25000)%4])
   box(i*1.16,8.5,.16,1.14,6,.13,i%2?0x334555:0x425262)
   box(i*1.16-.49,8.5,.29,.12,6,.34,0xacb6bf)
   box(i*1.16-.455,8.5,.47,.03,6,.012,i%2?0xffc674:0xaadaff,light)
   box(i*1.16,5.74,2.61,1.145,.12,5.68,0x2d363f)
   box(i*1.16,5.66,2.65,.049,.025,5.16,0xffd28c,light)
 }
 box(0,5.99,5.48,36,.59,.18,ink);box(0,6.12,5.585,36,.07,.012,0xffc775,light)
 box(0,4.8,.02,35,1.75,.66,ink)
 box(0,3.9,.16,36,.038,.48,0xfff3d5,light)
 box(0,5.57,.24,36,.028,.28,0xc6e7ff,light)
 sign(0,4.8,.36,8.4,1.49,[['星 光 联 盟',.4,.56,'#ffd66b'],['S T A R    A L L I A N C E',.843,.132,'#ffdda1']])
 box(0,-.023,-.51,34,.043,1.04,0xaaa199)
 box(0,.002,-.03,5.05,.008,1.87,0x424748)
 for(let i=-5;i<=5;i++)box(0,.008,i*.17,5,.006,.012,0x6c7073)
 for(const d of [-1,1]){
   box(7.27*d,4.75,.39,5.4,.035,.018,0xffdc93,light)
   for(let i=0;i<7;i++){
     let x=d*(2.5+i*1.89)
     box(x,1.94,0,.093,3.94,.19,ink);box(x+.022*d,1.94,.1,.02,3.85,.013,0x8998a5)
     box(x+.945*d,1.94,-.044,1.86,3.87,.05,0x6d9ab8,glass)
     box(x+.945*d,1.06,.01,1.86,.11,.022,0xbda177)
     box(x+.945*d,.13,.03,1.86,.23,.085,ink)
     box(x+.945*d,3.21,.03,1.86,.06,.085,ink)
     box(x+.945*d,2.95,-1.58,1.51,.08,.14,0xffe1a7,light)
   }
   const moving=new T.Group();root.add(moving);doors.push([moving,d])
   for(const x of [0,2.456])box(x*d,1.63,.17,.065,3.26,.093,ink,solid,moving)
   box(1.23*d,1.63,.166,2.41,3.23,.026,0x69a9da,glass,moving)
   for(const y of [.065,3.196])box(1.23*d,y,.166,2.45,.13,.098,ink,solid,moving)
   box(1.23*d,1.06,.184,2.42,.135,.017,bronze,solid,moving)
   for(let i=0;i<6;i++)box((i*.397+.2)*d,1.06,.197,.27,.02,.023,0xfff4d8,light,moving)
   box(d*1.25,3.58,.09,2.48,.55,.05,0x476577,glass)
   box(d*2.6,1.94,-.3,.11,3.93,.94,bronze)
   box(d*6.3,2.63,.11,.67,5.3,.73,0x233643)
   for(let i=-4;i<=4;i++)box(d*6.3+i*.074,2.6,.484,.02,5.2,.032,bronze)
   const x=d*3.07
   geo(new T.CylinderGeometry(.35,.245,.66,28),x,.331,.68,0x344454)
   geo(new T.CylinderGeometry(.352,.35,.04,28),x,.641,.68,bronze)
   for(let i=0;i<42;i++){
     let a=i*2.4,r=.12+.36*(i%8)/8,h=1.08+.65*cos(i*1.31)*.52
     let g=new T.SphereGeometry(1,8,6).scale(.102,.47,.035).rotateZ(-.29-r*1.38)
     geo(g,x+r*cos(a),h,.68-r*sin(a),[0x548058,0x749863,0x355d50][i%3],solid,root,a)
   }
 }
 box(0,3.29,.205,5.12,.18,.22,ink);box(0,3.29,.33,.19,.096,.05,0x121923)
 box(0,3.274,.358,.033,.018,.006,0x96ffdf,light)
 box(0,3.52,.135,.066,.77,.16,ink)
 for(const [parent,mats] of sets)for(const [m,gs] of mats)parent.add(new T.Mesh(mergeGeometries(gs),m))
 // Preserve the local town's bystanders and west-door alignment.
 const batch=new Mesh('西门行人','visitor');visitors(()=>batch)
 const {pos,norm,col,ind}=batch.finish(),g=new T.BufferGeometry(),w=westFace
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(norm,3))
 g.setAttribute('color',new T.BufferAttribute(col,4,true));g.setIndex(new T.BufferAttribute(ind,1))
 g.translate(-w.x,-.58,-w.z).rotateY(-w.angle).translate(0,0,-3.08)
 const crowd=new T.Mesh(g,solid);root.add(crowd)
 return {root,update(f){for(const [obj,d] of doors)obj.position.x=d*2.325*f}}
}
