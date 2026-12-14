import {rect} from './model.js'
import {workshops} from './districts.js'

// Individual factory halls keep a named group for editing and picking.
// The roof array flag records visible panel fields, not their capacity.
export function buildWorkshops(batch,year){
  for(const {name,first,buildings} of workshops){
    if(year<first)continue
    const g=batch(name),shed=batch(name,'shed'),sheet=batch(name,'sheet')
    const glass=batch(name,'glass'),door=batch(name,'shutter')
    for(const [i,[x,z,w,d,a,h,solar]] of buildings.entries()){
      const c=Math.cos(a),s=Math.sin(a)
      const box=(u,v,b,t)=>rect(x+c*u-s*v,z+s*u+c*v,b,t,a)
      const paint=[0xd2d9d7,0xe8e4d8,0xc8d6de,0xd8d9d4][i%4]
      const roof=[0x9ab7c7,0xddd9cd,0x8eacb9,0xb7937f][i%4]
      const hall=box(0,0,w,d)
      shed.shell(hall,0,h,paint,.73,Math.max(1,Math.round(h/4.4)))
      g.block(box(0,0,w+.16,d+.16),0,1.26,0x87959a)
      g.block(box(0,0,w+.7,d+.7),h,h+.37,0x899398,roof)
      const surface=(mesh,v,b,t,y,colour,scale)=>{
        const k=mesh.pos.length/3
        for(const [u,f] of [[0,0],[1,0],[1,1],[0,1]]){
          const U=(u-.5)*b,V=v+(f-.5)*t
          mesh.v(x+c*U-s*V,y,z+s*U+c*V,0,1,0,colour,u*b/scale,f*t/scale)
        }
        mesh.ind.push(k,k+2,k+1,k,k+3,k+2)
      }
      surface(sheet,0,w+.52,d+.52,h+.4,roof,11)
      if(solar){
        const n=Math.max(1,Math.floor((d-2)/4.8))
        for(let j=0;j<n;j++){
          const v=(j-(n-1)/2)*(d-2)/n
          surface(batch(name,'solar'),v,w-2.4,(d-2)*.83/n,h+.56,0xeff5ff,4.2)
        }
      }else{
        for(const side of [-1,1]){
          glass.shell(box(w*.3*side,0,1.5,d*.63),h+.38,h+.89,0xa9c3c6)
          g.cap(box(w*.3*side,0,1.5,d*.63),h+.89,0xc2d9da)
        }
      }
      const bays=Math.max(1,Math.floor(w/19))
      for(let j=0;j<bays;j++){
        const u=(j-(bays-1)/2)*w/bays
        const y=Math.min(4.38,h-.81)
        door.shell(box(u,d/2+.06,Math.min(w*.61,5.1),.23),.3,y,0x8496a0)
        g.block(box(u,d/2+.3,Math.min(w*.72,6.1),.88),y,y+.31,0x4c697a)
      }
    }
  }
}
