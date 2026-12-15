// The west entrance is the origin. Positive u runs towards the south corner,
// positive v towards the street. Leave the through path at v=9–11 clear.
import {westFace as west,origin} from './showrooms.js'
import {shade} from './model.js'

const {sin,cos,PI,hypot,abs}=Math
const rad=PI/180,ground=.58
const ink=0x303441,denim=0x465e76,sand=0xd7c4ac,ivory=0xf1eadb,tea=0x955335
// u, v, heading from outward normal, half stride, height, haircut,
// shirt, trousers, activity, head turn relative to shoulders.
const people=[
  // Two customers looking up at the pendants. The nearer one is pointing.
  [58.65,6.04,136,.058,1.64,'tail',0xd26146,ivory,'show',-8],
  [57.73,6.66,113,-.077,1.78,'crop',0x567983,ink,'bag',14],
  [46.42,6.93,94,-.234,1.66,'bob',0xf2d69b,denim,'bag',-21],
  [46.69,7.93,84,.26,1.73,'wave',ivory,0x535449,'talk',24],
  [33.8,14.7,-78,-.241,1.71,'bun',0x60846f,0x513941,'walk',-8],
  // A pause under the portico, a couple leaving and a group meeting up.
  [14.69,6.39,27,.061,1.75,'crop',0xe6dcc5,denim,'phone',-10],
  [3.65,7.35,31,.22,1.62,'bun',0x85688b,0xe5d8be,'bag',23],
  [4.62,7.02,23,-.264,1.76,'grey',0x395269,sand,'walk',-16],
  [-10.6,6.24,-45,.065,1.63,'bob',0x42857e,0x413843,'talk',-5],
  [-11.86,6.76,135,-.046,1.8,'wave',0xb86a44,ink,'wait',-8],
  [-10.86,7.57,-153,.053,1.67,'tail',ivory,denim,'bag',11],
  [-25.7,15.63,84,.262,1.8,'crop',0x8397a2,0x3f474b,'walk',15],
  [-38.2,6.37,167,-.07,1.59,'bun',0xd59c50,ink,'wait',10],
  [-39.12,6.72,140,.037,1.74,'grey',ivory,0x584637,'show',17],
  [-58.49,19.38,-102,-.224,1.69,'bob',0xa95b5b,0x394558,'bag',6],
  // Stagger the groups across the open plaza and around the corner.
  [21.25,23.1,147,-.273,1.77,'wave',0x446768,denim,'walk',17],
  [22.12,23.92,158,.229,1.67,'tail',0xf0ae59,ink,'walk',-16],
  [67.44,20.24,-56,.082,1.7,'grey',0xb8cecc,0x6b5544,'phone',-9],
  [78.78,6.54,-84,.233,1.71,'wave',0xb77143,ink,'walk',-13],
  [82.22,16.05,102,-.23,1.61,'bob',ivory,0x7e4342,'bag',-19],
  [82.63,16.94,97,.26,1.74,'crop',0x465b74,sand,'talk',21],
  [99.28,18.4,-125,.224,1.67,'bun',0x647464,denim,'walk',13],
  [111.23,2.24,-161,-.252,1.78,'crop',0x875041,ink,'walk',-24],
  [111.62,3.35,-154,.208,1.66,'tail',0xe3c185,denim,'bag',25]
]
// Initialised with the mesh, after showrooms and model have both loaded.
export const feet=[]

const add=([x,y,z],[a,b,c])=>[x+a,y+b,z+c]
const sub=([x,y,z],[a,b,c])=>[x-a,y-b,z-c]
const mul=([x,y,z],n)=>[x*n,y*n,z*n]
const mix=(a,b,t)=>add(a,mul(sub(b,a),t))
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unit=v=>mul(v,1/hypot(...v))
const up=[0,1,0],right=[1,0,0]

// Skin an ordered series of elliptical cross-sections. Swept sleeves follow
// the bent elbow, while trouser hems, shoe soles and the waist stay level.
// Differences on the actual surface give smooth normals across each bend.
function figure(mesh,index){
  const [, ,heading,stride,height,hair,shirt,pants,action,turn]=people[index]
  const [x,z]=feet[index],angle=heading*rad+west.angle
  const c=cos(angle),s=sin(angle),scale=height/1.72
  const slim=['tail','bun','bob'].includes(hair),moving=abs(stride)>.15
  const skin=[0xe7ad84,0xce8e67,0xe6b593,0xd39b79,0xdfa17a][index%5]
  const dark=hair==='grey'?0x696362:[0x2e2222,0x252025,0x453027,0x222329][index%4]
  const shoe=index%3===1?0x4f3d32:index%3===2?0x464850:0xe8dfd1
  const steps=10
  function vertex([a,y,b],[nx,ny,nz],color){
    mesh.v(x+(c*a+s*b)*scale,ground+y*scale,z+(c*b-s*a)*scale,c*nx+s*nz,ny,c*nz-s*nx,color)
  }
  // Each row holds centre, half width, half depth and optional colour.
  function loft(rows,tint,n=steps,swept=false,form=null){
    const last=rows.length-1,base=mesh.pos.length/3
    const rings=rows.map(([centre,w,d],j)=>{
      const axis=swept?unit(sub(rows[Math.min(j+1,last)][0],rows[Math.max(0,j-1)][0])):up
      const forward=unit(cross(right,axis)),across=cross(axis,forward)
      return Array.from({length:n},(_,i)=>{
        const t=2*PI*i/n,dx=cos(t),dz=sin(t)
        const point=add(centre,add(mul(across,w*dx),mul(forward,d*dz)))
        return form?form(point,j,dx,dz):point
      })
    })
    for(let j=0;j<=last;j++){
      for(let i=0;i<n;i++){
        const next=(i+1)%n,p=base+j*n+i,q=base+j*n+next
        const vertical=sub(rings[Math.min(last,j+1)][i],rings[Math.max(0,j-1)][i])
        const around=sub(rings[j][next],rings[j][(i+n-1)%n])
        vertex(rings[j][i],unit(cross(vertical,around)),rows[j][3]??tint)
        if(j<last)mesh.ind.push(p,p+n,q,q,p+n,q+n)
      }
    }
    for(const j of [0,last]){
      const end=mesh.pos.length/3,ring=rings[j]
      const centre=mul(ring.reduce(add),1/n)
      const out=unit(sub(centre,mul(rings[j?last-1:1].reduce(add),1/n)))
      vertex(centre,out,rows[j][3]??tint)
      for(let i=0;i<n;i++){
        const p=base+j*n+i,q=base+j*n+(i+1)%n
        mesh.ind.push(end,j?q:p,j?p:q)
      }
    }
  }
  const line=(a,b,r,tint)=>loft([[a,r,r],[b,r,r]],tint,5,true)
  const blob=([a,h,b],w,d,r,tint,n=7,form=null)=>loft(
    [-.9,-.43,.32,.89].map(t=>{
      const k=Math.sqrt(1-t*t)
      return [[a,h+r*t,b],w*k,d*k]
    }),tint,n,false,form)

  const hip=moving?0:.018*Math.sign(stride)
  const drop=moving?.029:0
  // The rear heel lifts around the ball of the foot. The knee travels
  // forward as the other leg bears weight and the opposite arm swings.
  for(const side of [-1,1]){
    const step=side*stride,back=moving&&step<0
    const ankle=side*(moving?.081:.119),heel=back?.065:0
    const knee=step*.48+(back?.1:moving?.024:.036)
    const sideK=side*.09+hip*.42
    const cuff=.112+heel
    loft([
      [[ankle,cuff,step],.059,.061,shade(pants,.63)],
      [[ankle,cuff+.04,step],.065,.069],
      [[(ankle+sideK)/2,.315+heel*.45,(step+knee)/2-.019],.067,.082],
      [[sideK,.47,knee],.066,.076,shade(pants,.8)],
      [[sideK,.519,knee+.008],.068,.079],
      [[side*.085+hip*.76,.72-drop,knee*.34],.084,.103],
      [[side*.078+hip,.853-drop,-.011],.09,.115],
      [[side*.068+hip,.922-drop,-.006],.072,.099]
    ],pants,8)
    const sole=shoe===0x4f3d32?0x342e29:0xe9e3d5
    loft([[[0,0,.048],.053,.135,shade(sole,.65)],
      [[0,.025,.048],.057,.14,sole],[[0,.033,.048],.056,.137,shoe],
      [[0,.071,.047],.054,.13],[[0,.11,-.004],.049,.076],[[0,.148,-.007],.043,.056]],
      shoe,10,false,([a,h,b])=>[a+ankle+side*b*.109,h+(back?Math.max(0,.164-b)*.36:0),b+step])
  }

  const lean=moving?.044:action==='phone'?.046:.018
  const spine=hip*.53,width=slim?.184:.208
  const body=(a,y,b)=>[a+spine,y-drop,b+lean*(y-.94)*2]
  const shadow=shade(shirt,.63),fold=shade(shirt,.84)
  loft([[body(0,.862,0),.163,.114],[body(0,.94,0),.142,.1]],pants)
  loft([
    [body(0,.901,0),.182,.134,shadow],[body(0,.924,0),.184,.136],
    [body(0,.986,-.006),.178,.13,fold],[body(0,1.063,0),slim?.149:.169,.115],
    [body(0,1.16,0),slim?.155:.175,.118],[body(0,1.269,.008),width*.93,.137],
    [body(0,1.35,0),width,.116],[body(0,1.391,-.007),width,.097],
    [body(0,1.424,0),.113,.08],[body(0,1.432,0),.075,.066,shadow]
  ],shirt,12,false,([a,y,b],j,dx,dz)=>[a,y+sin(j*1.23+dx*4)*.004,b+dx*stride*(y-.93)*.28+dz*.005*sin(dx*9+j*.7)])
  loft([[body(0,1.414,0),.059,.056],[body(0,1.547,.003),.049,.05]],shade(skin,.78),8)
  loft([[body(0,1.416,0),.089,.077],[body(0,1.444,0),.073,.065]],fold,10)
  if(index%3!==0){
    // A contrasting placket runs down from the open shirt collar.
    line(body(0,1.419,.079),body(0,1.336,.123),.008,shadow)
    for(const side of [-1,1])
      line(body(side*.064,1.431,.048),body(side*.025,1.376,.103),.015,fold)
  }

  for(const side of [-1,1]){
    const bag=action==='bag'&&side===-1,point=action==='show'&&side===1
    const phone=action==='phone'&&side===-1,talk=action==='talk'&&side===1
    const swing=side*stride,arm=width+.004
    const shoulder=body(side*arm,1.36,side*stride*.13)
    let elbow=body(side*(arm+.05),1.087,-swing*.47-.042)
    let wrist=body(side*(arm+.049),.843,.043-swing*.77)
    if(bag){
      elbow=body(-arm-.056,1.092,-.055)
      wrist=body(-arm-.109,.835,.027)
    }
    if(point){
      elbow=body(.218,1.314,.288)
      wrist=body(.163,1.458,.508)
    }
    if(phone||talk){
      elbow=body(side*.245,1.091,.067)
      wrist=phone?body(-.12,1.202,.295):body(.179,1.14,.322)
    }
    const hand=unit(sub(wrist,elbow))
    const sleeve=index%4===1||hair==='grey'
    const cuff=sleeve?mix(elbow,wrist,.72):mix(shoulder,elbow,.61)
    const bare=[[wrist,.027,.033],[mix(wrist,sleeve?cuff:elbow,.63),.043,.044]]
    if(!sleeve)bare.push([mix(wrist,elbow,.88),.042,.045],[elbow,.045,.046],[mix(elbow,cuff,.26),.048,.049])
    bare.push([mix(cuff,shoulder,.08),.051,.052,shade(skin,.68)])
    loft(bare,skin,7,true)
    const cloth=[[cuff,.061,.064,fold],[mix(cuff,sleeve?elbow:shoulder,.12),.063,.065]]
    if(sleeve)cloth.push([elbow,.064,.065,fold])
    cloth.push([mix(shoulder,elbow,.28),.074,.077],[shoulder,.065,.071],
      [body(side*(arm-.036),1.377,side*stride*.13),.05,.058],
      [body(side*(arm-.081),1.387,side*stride*.13),.03,.041])
    loft(cloth,shirt,8,true)
    const palm=add(wrist,mul(hand,bag?.042:.066))
    loft([[add(palm,mul(hand,point?.053:bag?.031:.07)),.018,.02],
      [palm,.033,.043],[add(wrist,mul(hand,-.009)),.026,.03]],skin,7,true)
    if(point)line(palm,add(palm,mul(hand,.121)),.011,skin)
    if(phone){
      const [a,h,b]=palm
      loft([[[a+.016,h-.033,b],.046,.012],[[a+.016,h+.117,b+.045],.046,.012]],0x232934,6)
    }
    if(bag){
      const [a,h,b]=palm
      const paper=index%2?0xc69153:0x87513a
      for(const dir of [-1,1]){
        line(palm,[a,h-.133,b+dir*.082],.007,tea)
      }
      const top=[a,h-.125,b]
      // Angular paper gussets, folded rim and contrasting print stripe.
      loft([[[a,h-.397,b],.093,.197,shade(paper,.7)],[[a,h-.368,b],.095,.199],
        [[a,h-.212,b],.084,.199],[[a,h-.201,b],.084,.199,ivory],
        [[a,h-.192,b],.084,.199,ivory],[top,.081,.199,tea]],paper,4,false,
        ([u,y,v])=>[a+((u-a)+(v-b)*.45)*.82,y,b+((v-b)-(u-a)*2.18)*.8])
    }
  }

  // Head turns and nods are independent of the shoulders. The hairline
  // drops behind the ears, exposing the forehead and the cheek profile.
  const yaw=turn*rad,pitch=action==='phone'?-.43:action==='show'?.222:index===1?.18:.02
  const neck=body(0,1.589,.029)
  function head([a,h,b]){
    const y=h*cos(pitch)+b*sin(pitch),f=b*cos(pitch)-h*sin(pitch)
    return add(neck,[a*cos(yaw)+f*sin(yaw),y,f*cos(yaw)-a*sin(yaw)])
  }
  loft([[[0,-.112,.051],.032,.038,shade(skin,.8)],[[0,-.087,.026],.061,.069],
    [[0,-.052,.012],.073,.087],[[0,-.016,.006],.081,.094],
    [[0,.042,0],.082,.1],[[0,.086,-.009],.071,.077],[[0,.107,-.011],.043,.052]],
    skin,12,false,head)
  blob([0,-.033,.099],.015,.018,.027,skin,6,head)
  for(const side of [-1,1]){
    blob([side*.08,-.022,.001],.012,.017,.028,skin,5,head)
    blob([side*.033,-.009,.092],.011,.004,.004,0x523529,5,head)
    blob([side*.034,.006,.091],.018,.004,.004,dark,5,head)
  }
  blob([0,-.066,.096],.019,.004,.004,0xb66c55,6,head)
  const volume=hair==='wave'||hair==='bob'
  loft([[[0,-.057,-.009],.079,.096],[[0,.004,-.009],.09,.11],
    [[0,.062,-.012],volume?.102:.092,.109],[[0,.099,-.009],.077,.086,shade(dark,1.16)],
    [[0,.126,-.008],.038,.041]],dark,14,false,([a,h,b],j,dx,dz)=>{
    const rise=Math.max(0,dz)*(.105+.009*sin(dx*7+index))
    return head([a,h+rise*(j===0?1:j===1?.64:j===2?.14:0),b])
  })
  if(hair==='bob')blob([0,-.044,-.072],.101,.062,.124,dark,10,head)
  if(hair==='bun'||hair==='tail'){
    blob([0,.052,-.113],.052,.054,.051,dark,8,head)
    if(hair==='tail'){
      loft([[[.028,-.151,-.168],.022,.028],[[.018,-.071,-.156],.044,.045],
        [[0,.016,-.141],.048,.043],[[0,.053,-.122],.033,.039]],dark,8,false,head)
      blob([0,.033,-.14],.047,.031,.016,tea,7,head)
    }
  }
}

export function visitors(batch){
  if(!feet.length)for(const [u,v] of people)feet.push(origin(west,u,v))
  const mesh=batch('星光联盟 · 逛街行人','visitor')
  for(let i=0;i<people.length;i++)figure(mesh,i)
}
