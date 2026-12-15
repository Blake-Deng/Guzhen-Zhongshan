import * as T from 'three'

const {cos,sin,PI,sqrt,round,min}=Math
function sequence(seed){
  let s=seed>>>0
  return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
}

// Four sprays share one cutout atlas. Forks carry pairs of tapered leaves.
// Paint the shaded branches first, then the lighter shoots facing the sky.
let material
export function canopyMaterial(){
  if(material)return material
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const g=canvas.getContext('2d'),random=sequence(37891)
  g.lineCap='round'
  // A faint undercoat keeps transparent texels from turning black in mipmaps.
  g.fillStyle='rgba(171,189,142,.025)'
  g.fillRect(0,0,512,512)
  for(let k=0;k<4;k++){
    g.save()
    g.translate((k%2)*256,(k>>1)*256)
    const shoots=[]
    for(let j=0;j<34;j++){
      const a=j*2.4+k,r=sqrt((j+.5)/34)
      const x=128+93*r*cos(a),y=116+87*r*sin(a)
      const tilt=(x-128)*.011+(random()-.5)*.75
      const l=min(243-y,34+24*random()),u=x-sin(tilt)*l,v=y+cos(tilt)*l
      g.strokeStyle='#938465'
      g.lineWidth=1.7
      g.beginPath()
      g.moveTo(129,211)
      g.quadraticCurveTo(u,v,x,y)
      g.stroke()
      shoots.push({x,y,tilt,l})
    }
    for(const {x,y,tilt,l} of shoots.sort((a,b)=>b.y-a.y)){
      const sun=.86-.29*y/256+random()*.21
      for(let j=0;j<19;j++){
        const t=j/19,side=j%2?1:-1
        const angle=tilt+side*(.24+random()*1.32)
        const len=(14+random()*16)*(1-.19*t),w=len*(.19+random()*.21)
        const light=sun*(.67+random()*.49+.16*t)
        g.save()
        g.translate(x-l*(1-t)*sin(tilt),y+l*(1-t)*cos(tilt))
        g.rotate(angle)
        g.fillStyle='rgb('+round(247*light)+','+round(255*light)+','+round(206*light)+')'
        g.beginPath()
        g.moveTo(0,0)
        g.quadraticCurveTo(-w,-len*.42,side*w*.23,-len)
        g.quadraticCurveTo(w*1.02,-len*.61,0,0)
        g.fill()
        g.restore()
      }
    }
    g.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,
    alphaTest:.42,alphaToCoverage:true})
  return material
}

// Tilt each ring into the next, so the crown has a broken outline from
// above as well as at eye level. The existing solid core stays in shadow.
export function leafSprays(batch,x,y,z,r,h,c,phase){
  const mesh=batch('中兴大道 · 细叶','canopy'),tree=h>1
  const random=sequence(round(x*572891+z*339181+phase*9473))
  const rgb=Array.isArray(c)?c:new T.Color(c).toArray()
  function ring(count,latitude,span){
    const offset=phase+random()*2*PI
    for(let i=0;i<count;i++){
      const a=offset+(i+random()*.34)*2*PI/count,ux=cos(a),uz=sin(a)
      const el=latitude+(random()-.5)*.31,ny=sin(el),out=cos(el)
      const reach=.75+random()*.15,bank=el+(random()-.5)*.68
      const w=span*(.85+.27*random()),d=span*(.81+.32*random())
      const roll=(random()-.5)*.65
      const tile=random()*4|0,flip=random()<.5
      const colour=1.38+.47*ny+random()*.57
      const p=mesh.pos.length/3
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
        const dx=w*(u-.5),dy=d*(v-.5)+dx*roll
        const rho=out*reach-dy*sin(bank),height=ny*reach+dy*cos(bank)
        const nx=ux*rho+uz*dx,nz=uz*rho-ux*dx
        const up=height+.34,inv=1/Math.hypot(nx,up,nz)
        const light=colour*(.8+v*.33)
        const tint=rgb.map(n=>min(1,n*light))
        mesh.v(x+r*nx,y+h*height,z+r*nz,nx*inv,up*inv,nz*inv,tint,
          ((tile%2)+(flip?1-u:u))*.5,1-((tile>>1)+1-v)*.5)
      }
      mesh.ind.push(p,p+1,p+2,p,p+2,p+3)
    }
  }
  if(tree)ring(6,-.68,1.13)
  ring(tree?9:7,tree?.04:.12,tree?1.08:1.34)
  ring(tree?6:5,.79,1.12)
  ring(2,1.48,1.18)
}
