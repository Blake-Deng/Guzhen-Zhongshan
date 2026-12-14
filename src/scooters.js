// Illustrative parking bays on the paved forecourt opposite 世贸新天地.
// The kerb, tactile paving, shop doors and main entrances stay clear.
import {rect,ellipse} from './model.js'

const ground=.58
const enamel=[0x8cafa9,0xe2daca,0x9e4945,0x526576,0xc5cbcf,0x546966,0xd3a773]
const rubber=0x202329,steel=0xa1acb1,frame=0x39424a
const {sin,cos,PI,hypot}=Math

function scooter(g,x,z,a,id){
  const c=cos(a),s=sin(a),body=enamel[id%enamel.length]
  const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  const vertex=(u,y,v,n,h,m,tint)=>
    g.v(x+c*u-s*v,ground+y,z+s*u+c*v,n*c-m*s,h,n*s+m*c,tint)
  const box=(u,y,v,l,h,w,tint,r=0,top=tint)=>
    g.block(rect(...point(u,v),l,w,a,r,1),ground+y,ground+y+h,tint,top,true)

  // Thin square tubing, including the tilted forks and mirror stalks.
  function tube([u,y,v],[U,Y,V],r,tint=frame){
    const dx=U-u,dy=Y-y,dz=V-v,len=hypot(dx,dy,dz),d=hypot(dx,dy)
    const nx=d?-dy/d:1,ny=d?dx/d:0
    const mx=-dz*ny/len,my=dz*nx/len,mz=d/len
    const base=g.pos.length/3
    for(const [p,q,b] of [[u,y,v],[U,Y,V]]){
      for(const [i,j] of [[1,0],[0,1],[-1,0],[0,-1]]){
        const n=i*nx+j*mx,h=i*ny+j*my,m=j*mz
        vertex(p+r*n,q+r*h,b+r*m,n,h,m,tint)
      }
    }
    for(let i=0;i<4;i++){
      const p=base+i,q=base+(i+1)%4
      g.ind.push(p,q,p+4,q,q+4,p+4)
    }
  }

  // Twelve sectors around an open, metal-rimmed tyre. The hub is connected
  // to the rim by three crossed pairs of spokes.
  function wheel(u){
    const base=g.pos.length/3
    const rim=[[.146,-.035,-.8,-.6,steel],[.172,-.049,0,-1,steel],
      [.222,-.037,.8,-.6,rubber],[.222,.037,.8,.6,rubber],
      [.172,.049,0,1,steel],[.146,.035,-.8,.6,steel]]
    for(let i=0;i<12;i++){
      const t=i*PI/6,p=cos(t),q=sin(t)
      for(const [r,v,n,m,color] of rim)vertex(u+p*r,.222+q*r,v,p*n,q*n,m,color)
      for(let j=0;j<6;j++){
        const A=base+i*6,B=base+(i+1)%12*6,k=(j+1)%6
        g.ind.push(A+j,B+j,A+k,A+k,B+j,B+k)
      }
    }
    for(let i=0;i<3;i++){
      const t=i*PI/3+.19,p=.152*cos(t),q=.152*sin(t)
      tube([u-p,.222-q,0],[u+p,.222+q,0],.018,steel)
    }
    box(u,.174,0,.095,.096,.13,frame,.03)
  }

  wheel(-.54)
  wheel(.54)
  for(const side of [-1,1]){
    const v=.071*side
    tube([.54,.222,v],[.413,.608,v],.028,steel)
    tube([-.54,.222,v],[-.12,.347,v],.037)
    tube([-.07,.22,v],[-.18,.011,side*.132],.023)
    tube([.29,.975,side*.19],[.31,1.21,side*.313],.012,steel)
    box(.31,1.172,side*.313,.053,.087,.132,frame,.019)
    box(.281,1.183,side*.313,.009,.064,.102,0xb2cfda)
    box(.278,.957,side*.282,.057,.051,.15,rubber)
  }
  tube([.278,.982,-.31],[.278,.982,.31],.026,steel)
  tube([.43,.536,0],[.278,.982,0],.053)
  box(.3,.918,0,.195,.123,.24,body,.046)
  box(.403,.934,0,.034,.083,.17,0xffefd1,.011)
  box(.52,.456,0,.334,.049,.135,body,.059)
  box(.054,.19,0,.51,.089,.327,frame,.046,rubber)
  tube([.29,.24,0],[.427,.61,0],.115,body)
  box(.39,.535,0,.196,.163,.32,body,.068)
  box(-.213,.267,0,.284,.306,.318,body,.063)
  box(-.373,.49,0,.655,.182,.377,body,.089)
  box(-.377,.66,0,.644,.106,.351,rubber,.097,0x413f41)
  box(-.71,.528,0,.041,.063,.209,0xb63632)
  if(id%3!==1){
    // Rear rack and two-tone removable case.
    box(-.727,.607,0,.335,.045,.273,frame)
    box(-.792,.65,0,.314,.225,.368,id%2?frame:body,.063)
    box(-.792,.869,0,.33,.061,.38,frame,.068)
    box(-.951,.777,0,.013,.035,.298,0xc04d37)
  }else{
    // Open front basket.
    box(.59,.588,0,.26,.028,.322,frame)
    for(const side of [-1,1]){
      for(const t of [-1,0,1])box(.59+t*.121,.61,side*.154,.017,.185,.017,frame)
    }
    const rail=rect(...point(.59,0),.26,.326,a)
    for(const y of [.693,.784])g.shell(rail,ground+y,ground+y+.019,frame)
  }
}

export function parkedBikes(d,batch){
  if(d.year&&d.year<2025)return
  const g=batch('中兴大道 · 停放的电动车','solid')
  let id=0
  for(const [x,z,count,heading] of [[-13,55,3,.25],[-17.5,126,5,PI+.3],[-15,177,4,.2]]){
    // Align the parking rows to the mall frontage, with small differences
    // in steering angle and how far each rider pulled into the bay.
    const pos=t=>[x-.084*t,z+t]
    for(let i=0;i<=count;i++){
      g.cap(rect(...pos(i-count/2),2.04,.047,.084),ground+.012,0xe8e6d7)
    }
    for(let i=0;i<count;i++){
      const [u,v]=pos(i-(count-1)/2),a=heading+.125*sin(id*2.3)
      const X=u+.13*cos(id*1.8)
      g.cap(ellipse(X,v,1.65,.46,a,10),ground+.016,0x8b8a83)
      scooter(g,X,v,a,id++)
    }
  }
}
