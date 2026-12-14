// Local axes follow the diagonal street entrance. Only the presence of the
// emblem was confirmed. Dimensions and colours are an architectural sketch.
export const crown={x:-472,z:405,angle:-.603,rise:8.4}
const {sin,cos,PI,hypot}=Math

export function rooftopDiamond(base,gem){
  const {x,z,angle,rise}=crown,c=cos(angle),s=sin(angle)
  const point=(u,y,v)=>[x+c*u-s*v,base+y,z+s*u+c*v]
  function face(mesh,tint,a,b,d,e){
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2]
    const vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2]
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
    const len=hypot(nx,ny,nz),i=mesh.pos.length/3
    for(const p of e?[a,b,d,e]:[a,b,d])mesh.v(...p,nx/len,ny/len,nz/len,tint)
    mesh.ind.push(i,i+1,i+2)
    if(e)mesh.ind.push(i,i+2,i+3)
  }

  // A broad table, triangular crown facets, a narrow girdle and a pointed
  // pavilion. Each face has its own normal so the highlights follow the view.
  const belt=(r,y,n,phase=0)=>Array.from({length:n},(_,i)=>{
    const t=phase+2*PI*i/n
    return point(r*cos(t),y,r*sin(t))
  })
  const rim=belt(6.5,5.9,16),lower=belt(6.5,5.55,16)
  const table=belt(4.05,rise,8,PI/8),stars=belt(4.3,3.78,8,PI/8)
  const tip=point(0,-.12,0),top=point(0,rise,0)
  const whites=[0xf6ffff,0x8edbff,0xeaffff,0x5faadf]
  const blue=[0x559ed3,0xd6faff,0x4276b1,0x98dfff]
  for(let i=0;i<8;i++){
    const j=(i+1)%8,u=i*2,v=(u+2)%16
    face(gem,0xdafbff,top,table[j],table[i])
    face(gem,whites[i%4],table[i],rim[u+1],rim[u])
    face(gem,blue[i%4],table[i],rim[v],rim[u+1])
    face(gem,whites[(i+2)%4],table[i],table[j],rim[v])
    for(const k of [u,u+1]){
      const l=(k+1)%16
      face(gem,0xe5ffff,rim[k],rim[l],lower[l],lower[k])
    }
    face(gem,blue[(i+1)%4],stars[i],lower[u],lower[u+1])
    face(gem,whites[(i+1)%4],stars[i],lower[u+1],lower[v])
    face(gem,blue[(i+2)%4],stars[i],lower[v],stars[j])
    face(gem,blue[i%4],tip,stars[i],stars[j])
  }
}
