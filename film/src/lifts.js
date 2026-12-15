import * as T from 'three'

// Two banks, seen end-on down the long axis of the atrium. The storeys
// connect in the pattern described at mixinfo.id-china.com.cn/a-14212-1.html.
export function makeLifts(){
  const root=new T.Group()
  root.name='观光电梯与跨层天梯'
  const h=5.45,H=h*11, {PI,atan2,hypot,sin,cos}=Math
  const mat=new T.MeshPhongMaterial({shininess:72,specular:0x6d767b})
  const glow=new T.MeshBasicMaterial()
  const pane=new T.MeshPhongMaterial({transparent:true,opacity:.31,depthWrite:false,shininess:95,specular:0xd1eeff})
  const frost=new T.MeshBasicMaterial({transparent:true,opacity:.19,depthWrite:false})
  const cube=new T.BoxGeometry(1,1,1),tube=new T.CylinderGeometry(.5,.5,1,10),round=new T.SphereGeometry(.5,10,6)
  const groups=new Map(),obj=new T.Object3D()
  const black=0x172028,dark=0x2d373e,steel=0x8c9a9f,steel2=0xc8d2d6,trim=0xe7e6df,
        blue=0x6896a6,water=0x99c5cf,white=0xe6f7ff
  function add(x,y,z,w,b,d,col,m=mat,angle=0,geometry=cube){
    obj.position.set(x,y,z);obj.scale.set(w,b,d)
    obj.rotation.set(angle,0,0);obj.updateMatrix()
    const key=m.id+'/'+geometry.id
    if(!groups.has(key))groups.set(key,{geometry,m,list:[]})
    groups.get(key).list.push([obj.matrix.clone(),col])
  }
  function shaft(s,k){
    const x=27.4*s,z=15.6*k
    // Steel mullions, open lift well, two guide rails and a glazed car.
    for(const dx of [-1.24,1.24])for(const dz of [-1.41,1.41]){
      add(x+dx,H/2,z+dz,.16,H,.16,steel)
      add(x+dx-.088*s,H/2,z+dz,.022,H,.073,white,glow)
    }
    add(x+1.16*s,H/2,z,.065,H,2.76,0x254555)
    for(const dz of [-1.12,1.12]){
      add(x+.07*s,H/2,z+dz,.16,H,.135,steel2)
      add(x-.09*s,H/2,z+dz,.08,H,.17,dark)
      add(x-1.36*s,H/2,z+dz,.021,H,.115,0xcce8f1,frost)
    }
    for(let j=0;j<11;j++){
      const y=j*h
      for(const f of [0,h/2]){
        add(x,y+f+.095,z,2.66,.15,2.91,steel)
        add(x-1.36*s,y+f+.1,z,.03,.045,2.86,0xdbe5e6,glow)
      }
      add(x-1.335*s,y+h/2,z,.04,h-.045,2.81,j%3===0?0x497788:blue,pane)
      add(x,y+h/2,z-k*1.483,2.54,h-.04,.043,blue,pane)
      add(x-1.373*s,y+h/2,z+.15,.023,h,.042,steel2)
      add(x,y+.19,z,2.77,.12,3.12,steel2)
      if(j%2===0)add(x-1.388*s,y+.38,z,.035,.055,1.98,0x9cddeb,glow)
    }
    const cy=h*(s>0?(k>0?2.47:6.11):(k>0?4.38:.56))
    for(let j=-1;j<=1;j++)add(x,(H+cy+3.12)/2,z+.17*j,.041,H-cy-3.12,.04,black)
    add(x,cy+1.68,z,2,.12,2.1,0x75664a)
    add(x+.72*s,cy+1.58,z,.12,2.82,2,0x927854)
    for(const level of [0,2.82]){
      add(x,cy+level+.09,z,2.18,.24,2.19,dark)
      add(x,cy+level+.205,z,2.19,.051,2.23,0xffe5a9,glow)
    }
    add(x-s*1.06,cy+1.4,z,.06,2.63,2.09,0xd5edfa,pane)
    for(const dz of [-1,0,1])add(x-s*1.075,cy+1.4,z+dz,.08,2.67,.043,steel2)
    add(x,.35,z,2.69,.7,3.03,dark)
    add(x,.72,z,2.79,.074,3.14,steel)
    add(x,H-.43,z,2.63,.85,3.1,steel)
  }
  function platform(s,k,y,express){
    if(!y)return
    const x=s*(express?25.32:28.68),z=k*(express?15.55:6.55)
    const width=express?4.5:2.76,length=express?5.33:3.56
    add(x,y-.32,z,width,.59,length,trim)
    add(x,y-.52,z,width+.035,.075,length+.04,steel)
    add(x,y-.175,z,width+.04,.062,length+.047,white,glow)
    add(x-s*width/2,y+.54,z,.046,1.05,length,water,pane)
    add(x-s*width/2,y+1.063,z,.082,.069,length,steel)
    for(let i=-1;i<=1;i++)add(x-s*width/2,y+.53,z+i*length*.47,.06,1.06,.054,steel2)
    if(!express)add(x,y+.55,z+k*length/2,width,1.09,.045,water,pane)
  }
  function rider(x,y,z,style){
    const jacket=[0x27394a,0x805046,0x293333,0xb8b7ae,0x4b7172][style%5]
    const skin=[0xe6a47f,0x925f45,0xb2816f][style%3]
    const r=style%2?.945:1
    for(const s of [-1,1]){
      add(x+.09*s,y+.415*r,z,.158,.815*r,.21,0x2b303a,mat,0,tube)
      add(x+.211*s,y+1.124*r,z,.104,.584*r,.149,jacket,mat,.047,tube)
    }
    add(x,y+1.106*r,z,.442,.664*r,.28,jacket,mat,0,tube)
    add(x,y+1.548*r,z,.209,.289*r,.223,skin,mat,0,round)
    add(x,y+1.637*r,z,.225,.158*r,.237,black,mat,0,round)
  }
  function flight(s,j,n,k,express){
    const x=s*(express?25.1:28.19),y=h*j,dy=n*h,run=express?26:9.56
    const z=k*run*.5,L=hypot(run,dy),a=k*atan2(dy,run),c=cos(a)
    const width=express?2.8:1.52
    // 'v' is a vertical displacement at a fixed point along the run.
    const beam=(u,v,w,d,mcolor,m=mat)=>add(x+u,y+dy*.5+v,0,w,d,L,mcolor,m,a)
    beam(0,-.636,width,.72,dark)
    beam(0,-.98,width-.09,.084,steel2)
    for(const u of (express?[-width/2,0,width/2]:[-width/2,width/2])){
      const side=Math.sign(u)
      beam(u,-.455,.113,.74,steel)
      beam(u-side*.067,.064,.19,.15,black)
      beam(u+.012*side,.51,.048,.87*c,water,pane)
      beam(u,.986,.121,.091,black)
      beam(u,.882,.083,.052,steel2)
      beam(u+side*.06,-.127,.039,.057,steel2)
      beam(u+side*.076,-.831,.019,.038,0xb4d4e1,glow)
      for(let p=1;p<Math.round(run/2.16);p++){
        const v=p/Math.round(run/2.16)
        add(x+u,y+dy*v+.51,z*(1-2*v),.05,.875,.037,steel)
      }
    }
    const steps=Math.ceil(dy/.204),rise=dy/steps,pitch=run/steps
    for(let i=0;i<steps;i++){
      const stepZ=z-k*(i+.5)*pitch
      add(x,y+rise*i-.152,stepZ,width-.17,.298,pitch+.008,i%2?0x434c53:0x374149)
      if(express)add(x,y+rise*i,stepZ+k*pitch*.43,width-.17,.015,.032,0xbba872,glow)
    }
    for(const t of [0,1]){
      const end=k*(1-2*t),height=y+t*dy
      platform(s,end,height,express)
      add(x,height+.01,end*(run*.5+.63),width,.045,1.3,steel)
      add(x,height+.037,end*(run*.5+.13),width-.24,.021,.09,0xcdb466)
      for(const u of express?[-1.4,0,1.4]:[-.76,.76]){
        add(x+u,height+.477,end*(run*.5+.479),.12,.88,.95,water,pane)
        add(x+u,height+.968,end*(run*.5+.46),.13,.08,1.03,black)
        add(x+u,height+.21,end*(run*.5+.488),.24,.42,1.32,steel)
        add(x+u,height+.29,end*(run*.5+1.16),.137,.128,.028,u>0?0x80f3c4:0xff957a,glow)
        for(let m=0;m<7;m++){
          const p=(m+.5)*1.67/7
          add(x+u,height+.606+.36*cos(p),end*(run*.5+.932+.36*sin(p)),.13,.084,.101,black,m===1?glow:mat,end*p)
        }
      }
    }
    if(express&&j===0)for(const [u,f,i] of [[.64,.108,2],[-.66,.27,4],[.64,.685,0],[-.66,.739,3]]){
      const r=Math.round(steps*(s>0?f:.921-f))
      rider(x+u,y+rise*r,z-k*(r+.5)*pitch,i+(s<0?1:0))
    }
  }
  for(const s of [-1,1]){
    for(const k of [-1,1])shaft(s,k)
    const n=s===1?3:4
    flight(s,0,n,s,true)
    flight(s,n,4,s,true)
    for(let j=0;j<10;j++)flight(s,j,1,s*(j%2?1:-1),false)
  }
  for(const {geometry,m,list} of groups.values()){
    const mesh=new T.InstancedMesh(geometry,m,list.length)
    list.forEach(([mx,col],i)=>{mesh.setMatrixAt(i,mx);mesh.setColorAt(i,new T.Color(col))})
    root.add(mesh)
  }
  return root
}
