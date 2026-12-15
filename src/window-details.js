// Illustrative retail fit-out on the west frontage. All offsets use the
// existing shop axes and the actual sill, door and paving elevations.
import {rect,ellipse,shade} from './model.js'
import {bays,star,origin} from './showrooms.js'

const {cos,sin,PI,hypot}=Math
const bronze=0xa77844,brass=0xd4ac70,slate=0x363835,cream=0xe6d7bc

// A turned profile, in [height, radius] pairs. Each change of slope has
// its own normals to keep the rims crisp under grazing light.
function turn(mesh,[x,z],profile,tint,n=12){
  for(let j=1;j<profile.length;j++){
    const [y,r]=profile[j-1],[Y,R]=profile[j]
    const len=hypot(Y-y,R-r),h=(r-R)/len,w=(Y-y)/len
    const start=mesh.pos.length/3
    for(let i=0;i<n;i++){
      const a=i*2*PI/n,u=cos(a),v=sin(a)
      mesh.v(x+r*u,y,z+r*v,w*u,h,w*v,tint)
      mesh.v(x+R*u,Y,z+R*v,w*u,h,w*v,tint)
      const p=start+i*2,q=start+((i+1)%n)*2
      if(r)mesh.ind.push(p,p+1,q)
      if(R)mesh.ind.push(q,p+1,q+1)
    }
  }
}

function displayLamp(solid,lit,pt,base,variant){
  turn(solid,pt,[[base,.14],[base+.035,.14],[base+.046,.11],[base+.046,.019],[base+.32,.019]],brass)
  if(variant===0){
    // A ceramic spindle and a silk shade.
    turn(solid,pt,[[base+.045,.08],[base+.18,.114],[base+.24,.07],[base+.26,.021]],0x427975)
    turn(lit,pt,[[base+.27,0],[base+.27,.235],[base+.54,.163],[base+.54,0]],0xffdda0,16)
    turn(solid,pt,[[base+.265,.236],[base+.282,.236]],bronze,16)
  }else{
    // Frosted globe or a low, mushroom-shaped reading light.
    const profile=variant===1
      ?[[.22,0],[.245,.091],[.306,.143],[.37,.16],[.45,.139],[.503,.085],[.526,0]]
      :[[.28,0],[.28,.221],[.31,.221],[.41,.182],[.466,.109],[.49,0]]
    turn(lit,pt,profile.map(([y,r])=>[y+base,r]),variant===1?0xfff6dd:0xffaf5b,16)
  }
}

function planter(mesh,[x,z],phase){
  // Matte, tapered stoneware pots and individually curved, folded leaves.
  const clay=phase%2?0xb58668:0x797775
  turn(mesh,[x,z],[[.58,.205],[.64,.211],[1.15,.307],[1.195,.304],[1.195,.272],[1.14,.266]],clay,16)
  mesh.cap(ellipse(x,z,.54,.54,0,16),1.15,0x493c2c)
  for(let i=0;i<19;i++){
    const a=i*2.4+phase,c=cos(a),s=sin(a),t=i/18
    const reach=.23+.55*t+.06*sin(i*8),height=1.18-.69*t+.15*sin(i*2)
    const color=[0x5a8444,0x477451,0x326246,0x85974a][i%4]
    const start=mesh.pos.length/3
    for(let k=0;k<=6;k++){
      const f=k/6,r=.065+reach*f*f,y=1.145+height*f+.31*sin(f*PI)
      const width=k<=1?.009:.012+.109*sin((f-.17)*PI*1.19)
      const tilt=1.24*f-.46,roll=.37*sin(i+f*3)
      for(let side=-1;side<=1;side++){
        const d=side*width,ny=cos(tilt),nr=sin(tilt)
        mesh.v(x+c*r-s*d,y+roll*d-.3*Math.abs(d),z+s*r+c*d,
          c*nr,ny,s*nr,shade(color,(.52+.7*f)*(side===1?.72:1)))
      }
      if(k)for(let side=0;side<2;side++){
        const p=start+k*3+side
        mesh.ind.push(p-3,p-2,p,p,p-2,p+1)
      }
    }
  }
}

export const planterFeet=[]
export function windowDetails(batch){
  planterFeet.length=0
  const solid=batch(star),lit=batch(star,'display')
  let index=0
  for(const b of bays){
    if(b.name!==star||b.s>-.99)continue
    const i=index++,entry=b.id===11,gap=entry?3.35:2.08
    const box=(u,v,w,d,lo,hi,color)=>solid.block(rect(...origin(b,u,v),w,d,-b.angle),lo,hi,color)
    // Rubber-backed entrance runner on the raised threshold. The opening
    // and the accessible route across the plaza remain unobstructed.
    box(0,3.42,gap-.09,.64,.68,.693,0x252728)
    box(0,3.42,gap-.17,.55,.693,.698,i%3===1?0x70423a:0x464b4b)
    for(const side of [-1,1]){
      for(const y of [1.56,2.21])box(side*gap*.062,3.136,.04,.16,y,y+.043,bronze)
      // Short frost bands on both door leaves, set just outside the glass.
      box(side*gap*.29,3.09,gap*.33,.007,1.69,1.735,0xcbd6d5)
      box(side*gap*.29,3.09,gap*.33,.007,1.75,1.761,brass)
      if(entry)continue
      const u=side*(gap+b.w-.58)/4
      if(b.id===3&&side===1){
        // A circular, stepped plinth beneath the existing crystal drops.
        const pt=origin(b,u,2.02)
        turn(solid,pt,[[1.02,.78],[1.12,.78],[1.12,.71],[1.29,.71],[1.29,0]],cream,24)
        turn(lit,pt,[[1.105,.784],[1.126,.784]],0xffce83,24)
        turn(solid,pt,[[1.29,.51],[1.345,.51],[1.345,0]],bronze,20)
        continue
      }
      if((i+side)%4===0)continue
      const offset=side*(i%2?.88:-.78)
      for(let j=0;j<(i%3===0?1:2);j++){
        const top=1.02+(j===0?.37:.18),x=u+offset+side*j*.64
        const pt=origin(b,x,2.56-.13*j)
        turn(solid,pt,[[1.02,.24],[1.08,.24],[1.08,.28],[top,.28],[top,0]],j===0?slate:cream)
        turn(solid,pt,[[top-.04,.282],[top-.016,.282]],brass)
        displayLamp(solid,lit,pt,top,(i+j+(side===1?1:0))%3)
      }
    }
    if([1,4,6,9,11,12,14].includes(i)){
      const pos=origin(b,b.w/2-.33,4.15)
      planterFeet.push(pos);planter(solid,pos,i)
    }
  }
}
