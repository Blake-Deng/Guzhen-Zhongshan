// Inferred access paths are a separate display layer. Never pass them to
// traffic routing, named streets or the historical snapshots.
const names=['村镇巷道','厂区通道','小区通道']
const cell=32
const key=(x,z)=>Math.floor(x/cell)+Math.floor(z/cell)*1024

// Check trunks against a small local set of segments rather than every road.
export function laneMask(lines){
  if(!lines?.length)return null
  const grid=new Map()
  for(const [,w,a] of lines)for(let i=2;i<a.length;i+=2){
    const x=a[i-2],z=a[i-1],u=a[i],v=a[i+1],r=w*.5+.63
    const dx=u-x,dz=v-z,len=dx*dx+dz*dz
    if(!len)continue
    const item={x,z,dx,dz,len,rr:r*r}
    for(let j=Math.floor((Math.min(z,v)-r)/cell);j<=Math.floor((Math.max(z,v)+r)/cell);j++)
      for(let k=Math.floor((Math.min(x,u)-r)/cell);k<=Math.floor((Math.max(x,u)+r)/cell);k++){
        const id=k+j*1024
        if(!grid.has(id))grid.set(id,[])
        grid.get(id).push(item)
      }
  }
  return (x,z)=>{
    const group=grid.get(key(x,z))
    if(!group)return false
    for(const s of group){
      const u=x-s.x,v=z-s.z,t=Math.min(1,Math.max(0,(u*s.dx+v*s.dz)/s.len))
      if((u-s.dx*t)**2+(v-s.dz*t)**2<s.rr)return true
    }
    return false
  }
}

export function drawLanes(d,batch){
  if(!d.lanes?.length)return
  const nodes=new Map()
  for(const [type,width,a] of d.lanes){
    const name='支路估绘 · '+names[type]
    const path=batch(name,type===2?'paving':'road'),curb=batch(name,'ground')
    // The raised estate gardens sit above the town base. Elsewhere the
    // existing streets should cover the ends of the new strips.
    const y=type===2?1.16:type===1?.60:.587
    const colour=[0xafa99e,0x8c9090,0xc8b9a6][type]
    curb.strip(a,y-.03,width+.36,[0x908a80,0xbdb9ae,0xe5d8bf][type])
    path.strip(a,y,width,colour)
    // Fill the wedge where two or more flat-ended segments meet.
    for(const i of [0,a.length-2]){
      const x=a[i],z=a[i+1],id=x+','+z
      const node=nodes.get(id)
      if(!node)nodes.set(id,{path,x,z,width,y,colour,branches:1})
      else{
        node.branches++
        if(node.width<width)Object.assign(node,{width,path,colour,y})
      }
    }
  }
  for(const {branches,path,x,z,width,y,colour} of nodes.values()){
    if(branches<2)continue
    const ring=[]
    for(let i=0;i<10;i++){
      const angle=i*Math.PI/5
      ring.push(x+Math.cos(angle)*width*.5,z+Math.sin(angle)*width*.5)
    }
    path.cap([ring],y+.008,colour)
  }
}
