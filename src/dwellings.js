// One frontage choice per source footprint. Positive v faces the street or
// the largest gap between neighbours. Shape and height stay in model.json.
import {Mesh,rect,shade,ellipse} from './model.js'
import {estateIDs} from './estates.js'
import {replacements} from './districts.js'
import {replaced} from './retail.js'
const {sin,cos,abs,round,min,max,hypot,atan2,floor,PI}=Math
export const bespoke=new Set([...estateIDs,...replaced,...replacements.keys()])
export const isCustom=(id,year)=>replacements.has(id)?year>=replacements.get(id).first:bespoke.has(id)
export const forms=['平顶民居','厂房','坡屋顶民居','住宅楼','公共建筑','临街楼房','窄面民居','庭院民居']
const colours=[
  [0xe6d8c3,0xe8e0d8,0xcdb09d,0xb9c9c2,0xddc9be,0xc0c4bd],
  [0xc0ced5,0xdcc9b6,0xe1e3da,0xa4b6c2],
  [0xf3d9b9,0xe7d3b5,0xf5ead6,0xc6baaa],
  [0xe8dec7,0xd1bda2,0xe3d3bf,0xe7e4db],
  [0xebe1d6,0xf3e9dc,0xe3d2b7],
  [0xcbcbc8,0xdaba95,0xded8d1,0xb5bfca],
  [0xe5d3c3,0xe8e5da,0xbabcb6,0xd4b899,0xdcc9b8],
  [0xf0d5b3,0xe1af86,0xf5e4d4,0xf0e2c5]
]
const fascias=[0x695246,0x704335,0x41555d,0x785e4e,0x606660]
const cream=0xe9dfcc,black=0x363d40,slate=0x728186,glass=0x547683
const pick=(palette,key)=>palette[(Math.imul(key+315,1680719)>>>7)%palette.length]
export function profile(d,i){
  const [h,,[p]]=d.build[i],[edge,gap,form]=d.plans[i]
  const j=(abs(edge)-1)*2,k=(j+2)%p.length,dir=edge>0?1:-1
  const X=p[j],Z=p[j+1],U=p[k],V=p[k+1],x=(X+U)/2,z=(Z+V)/2
  const a=atan2((V-Z)*dir,(U-X)*dir),w=hypot(X-U,Z-V)
  const floors=max(1,round(h/(form===1?4.64:form===4?3.95:3.34)))
  const palette=colours[form]
  const tone=form===3?abs(floor(x/240)+floor(z/220)*7):i
  const paint=pick(palette,tone),trim=pick(fascias,tone+form)
  return {x,z,a,w,h,gap,floors,form,paint,trim}
}

// Far-view features retain the actual polygon, including inner courts.
// The service-room footprint fits the inscribed roof circle computed offline.
export function skyline(cap,d,i,p,h,form){
  const ridge=d.blocks.roofs[i],plan=d.plans[i]
  const style=+d.blocks.styles[i]
  const slope=ridge&&!ridge[5]&&(style===2||style===1&&i%4!==0)
  if(!slope){
    cap.shell(p,h-.13,h+(form===1?.28:.63),i%3?0xd6d0c1:0xbeb7ae,.71)
    if(!ridge){
      const [,,,x,z,a,r]=plan
      const w=min(r*1.32,6.14),depth=min(r*.96,4.9)
      const y=h+min(2.43,r*.52,h*.205)
      cap.block(rect(x,z,w,depth,a),h,y,pick([0xb2b2aa,0xc5bead,0xa5b2b8],i),0xe1ded4)
    }
  }
}

function local(b){
  const {x,z,a}=b,c=cos(a),s=sin(a)
  const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c]
  const box=(u,v,w,d)=>rect(...at(u,v),w,d,a)
  return {c,s,at,box}
}

// Planar panels keep shutters, infill, individual railings and window frames
// economical. Solid projecting slabs still have full thickness and shadows.
function frontage(d,i,m,near,b=profile(d,i),secondary=false){
  const {h,w,form,gap,floors,trim,paint}=b
  const {g,lit,panes,plant,paving}=m,{box,at,c,s}=local(b)
  const warehouse=form===1,block=form===3,civic=form===4,shop=form===5
  const oldFront=Boolean(d.blocks.fronts[i]),unit=h/floors
  const width=min(w*.88,37.7),projection=min(gap*.52,warehouse?2.92:block?1.67:1.32)
  const bayDepth=max(.035,projection)
  const base=oldFront?5.28:0
  function face(u,v,W,y,t,col,mesh=g){
    if(t<=y||W<=0)return
    const k=mesh.pos.length/3,[x1,z1]=at(u-W/2,v),[x2,z2]=at(u+W/2,v)
    const U=(i%16)/16,V=((i>>4)%16)/16
    const WN=max(1,round(W/2.35))/16,HN=max(1,round((t-y)/3.32))/16
    mesh.v(x1,y,z1,-s,0,c,col,U,V+HN);mesh.v(x2,y,z2,-s,0,c,col,U+WN,V+HN)
    mesh.v(x2,t,z2,-s,0,c,col,U+WN,V);mesh.v(x1,t,z1,-s,0,c,col,U,V)
    mesh.ind.push(k,k+1,k+2,k,k+2,k+3)
  }
  function ledge(u,y,W,D,T,col){
    const r=box(u,D/2,W,D)
    g.cap(r,y,col)
    face(u,D,W,y-T,y,shade(col,.88))
    if(near){
      g.cap(r,y-T,shade(col,.7),true)
      for(const k of [-1,1])g.shell(box(u+k*W*.5,D/2,.05,D),y-T,y,col)
    }
  }
  // Door surround with a covered landing, wood or metal leaves, threshold,
  // handles, divided transom, gate piers and a light under the awning.
  if(!oldFront&&!secondary){
    const opening=min(width*.76,warehouse?8.4:shop?9.4:block||civic?5.41:2.72)
    const u=(width-opening)*(warehouse||civic?0:((i%3)-1)*.34)
    const lintel=min(h-.38,warehouse?4.26:unit*.915)
    if(near&&gap>1.25){
      const pad=min(gap*.46,3.18)
      paving.block(box(0,pad/2,width,pad),.11,.204,0x746f69,pick([0xb0a79a,0xc3b5a9,0xaaa7a2],i))
      paving.block(box(0,pad-.07,width,.16),.16,.239,0xa6a095,0xddd0ba)
      if(width>5.7&&gap>2.42&&!warehouse){
        for(const sign of [-1,1]){
          const U=sign*(width*.5-.57)
          if(Math.abs(U-u)<opening*.5+.7)continue
          const [X,Z]=at(U,pad*.67)
          g.block(box(U,pad*.67,.96,.82),.2,.71,trim,0x5a4d39)
          for(const V of [-.18,.21]){
            const [A,B]=at(U+V,pad*.67+V)
            plant.grove(A,B,1.46+(i%4)*.186,i,.61)
          }
          if(sign>0&&pad>2){
            g.shell(box(U,pad*.67,.18,.18),.53,3.68,0x634f40)
            plant.grove(X,Z,4.73+i%3,i+5,.66)
          }
        }
      }
    }
    face(0,.024,width,.06,min(1.07,unit*.3),trim)
    face(u,.057,opening+.28,.12,lintel,trim)
    face(u,.082,opening,.22,lintel-.18,warehouse?0x849497:shop?0x92aaad:0x6a8a94,warehouse?g:panes)
    ledge(u,lintel+.1,opening+.47,bayDepth,.19,warehouse?0x62737b:cream)
    if(near){
      if(warehouse){
        for(let y=.38;y<lintel-.22;y+=.24)face(u,.095,opening,y,y+.042,0x475561)
      }else{
        if(!shop&&!block&&!civic)face(u,.103,min(1.63,opening*.73),.24,lintel-.69,i%3?0x694739:0x3e494e)
        face(u,.13,.065,.24,lintel-.2,black)
        face(u,.14,opening,lintel-.77,lintel-.68,cream)
        for(const k of [-1,1]){
          face(u+k*.106,.16,.041,.88,1.51,0xf9c982)
          face(u+k*(opening*.5+.065),.133,.14,.22,lintel,cream)
        }
      }
      if(!warehouse&&width>6.4){
        const side=u>0?-1:1,span=(width-opening)*.5+abs(u)-.61
        const a=side*(width*.5-.24-span*.5)
        if(span>1.1){
          face(a,.04,span,.44,lintel-.11,0x59554f)
          if(i%4===1&&span>2.18){
            face(a,.082,span-.2,.47,lintel-.27,0xbfc2bb)
            for(let y=.56;y<lintel-.37;y+=.13)face(a,.10,span-.23,y,y+.034,0x5e6769)
          }else{
            face(a,.11,span-.3,1.17,lintel-.29,0x8daaae,panes)
            for(let k=0;k<span-.3;k+=.21)face(a+k-span*.5+.14,.14,.03,1.1,lintel-.24,cream)
            ledge(a,1.14,span,min(.28,gap*.38),.09,cream)
          }
        }
      }
      if(gap>.88)g.block(box(u,.36,opening+.36,.72),.11,.26,slate,0xc8c1b5)
      if(gap>.65){
        lit.cap(box(u,bayDepth*.68,min(1.35,opening*.6),.13),lintel-.12,0xffcc85,true)
        face(u,projection+.044,min(1.6,opening*.47),lintel-.008,lintel+.056,0xffbd7b,lit)
      }
    }
  }
  // Upper galleries are kept off existing commercial shop signs.
  if(warehouse){
    const posts=max(2,round(width/5))
    for(let j=0;j<=posts;j++){
      const u=(j/posts-.5)*width
      face(u,.043,.16,base,h,0x7c8d94)
      if(near&&j%2===0&&abs(u)>4.2&&gap>.6)g.block(box(u,.13,.27,.27),.2,h+.13,0x9aabae)
    }
    ledge(0,h-.05,width,min(.62,bayDepth),.38,i%2?0x577386:0x884937)
  }else{
    const count=min(4,max(1,round(width/(block?9.4:11.3))))
    for(let j=0;j<count;j++){
      const step=width/count,ratio=civic?.94:block?.76:shop?.83:[.54,.62,.71,.59,.79,.57][i%6]
      const u=step*(j+.5-count/2)+(block||civic?0:(i%2?1:-1)*step*(1-ratio)*.24),bw=step*ratio
      const start=max(1,Math.ceil((base+.06)/unit))
      if(start>=floors)break
      if(near){
        if(!block&&!civic&&step>5.4){
          const X=u-(i%2?1:-1)*(bw*.5+step*(1-ratio)*.34)
          const stripWidth=step*(1-ratio)*.50
          face(X,.032,stripWidth,start*unit,h,trim)
          for(let n=start;n<floors;n++){
            const y=n*unit
            face(X,.064,stripWidth*.84,y+.51,y+unit-.57,0x8da5b1,panes)
            if(i%3===1)for(let k=0;k<4;k++)face(X,.092,stripWidth*.93,y+.52+k*.135,y+.57+k*.135,cream)
            ledge(X,y+.48,stripWidth+.16,min(.34,bayDepth),.13,cream)
          }
        }
        face(u,.045,bw,start*unit,h-.24,0x88a4ae,panes)
        for(const sign of [-1,1]){
          const U=u+sign*(bw/2+.023)
          g.block(box(U,bayDepth*.41,min(.32,step*.044),bayDepth*.78),start*unit,h,paint)
        }
      }
      for(let f=start;f<floors;f++){
        const y=f*unit
        const dark=pick([0x5d737c,0x697b78,0x426372,0x5d676c],i)
        const protrudes=projection>.39
        const end=protrudes?bayDepth:.20
        ledge(u,y+.14,bw+.22,end,.17,cream)
        const open=near&&i%3!==2&&protrudes&&!civic
        if(!open)face(u,end-.014,bw,y+.14,y+.88,protrudes?dark:trim)
        else face(u,end-.012,bw,y+.14,y+.41,cream)
        if(!near)continue
        face(u,end+.014,bw+.04,y+.83,y+.96,black)
        face(u,end+.02,bw,y+.21,y+.29,trim)
        const rails=max(2,round(bw/(open?.27:1.28)))
        for(let k=0;k<=rails;k++)face(u+(k/rails-.5)*bw,end+.025,.047,y+.17,y+.87,cream)
        if(protrudes&&((i+f)%3===1||f===1&&i%2===1)){
          if(bayDepth>.74){
            const [X,Z]=at(u-bw*.19,end*.76)
            plant.grove(X,Z,.79+(i%4)*.08,i+f,y+1)
          }
          g.block(box(u-bw*.19,end*.76,bw*.33,.21),y+.86,y+1.12,0xb07455)
          g.block(box(u-bw*.19,end*.76,bw*.38,.26),y+1.11,y+1.33,0x537842)
        }
        if(gap>.71&&bw>3.6&&(i+f)%3===0&&!civic){
          const X=u+bw*.38
          g.block(box(X,.23,.82,.43),y+1.23,y+1.79,0xddd8c7,cream,true)
          for(let k=0;k<4;k++)face(X,.46,.59,y+1.33+.089*k,y+1.37+.089*k,0x627577)
        }
      }
    }
    ledge(0,h-.05,width+.12,min(.83,bayDepth),.21,trim)
    if(near&&gap>.38&&h>6){
      g.block(box(-width*.497,.13,.117,.151),max(.31,base),h-.24,0x9b998e)
      for(let j=max(1,base+.3);j<h;j+=3.5)face(-width*.497,.23,.18,j,j+.09,black)
    }
  }
  if(secondary)return
  // In linked apartment blocks each stair core can have its own front.
  // Keep shallow side galleries on parallel edges of the original outline.
  if(block){
    const p=d.build[i][2][0],main=(Math.abs(d.plans[i][0])-1)*2
    const sign=d.plans[i][0]>0?1:-1
    let left=5
    for(let j=0;j<p.length&&left;j+=2){
      if(j===main)continue
      const k=(j+2)%p.length,dx=(p[k]-p[j])*sign,dz=(p[k+1]-p[j+1])*sign
      const width=hypot(dx,dz)
      if(width<8.7||(dx*c+dz*s)/width<.76)continue
      frontage(d,i,m,near,{...b,x:(p[k]+p[j])*.5,z:(p[k+1]+p[j+1])*.5,w:width,a:atan2(dz,dx),gap:.67},true)
      left--
    }
  }
  if(!near)return
  const ridge=d.blocks.roofs[i]
  const pitched=ridge&&!ridge[5]&&(+d.blocks.styles[i]===2||warehouse&&i%4!==0)
  if(!oldFront&&gap>2.46&&width>5&&!warehouse&&!shop&&!civic&&i%3!==0){
    const U=(i%3-1)*width*.23,D=min(.95,projection)
    g.block(box(U,D*.5,h>8?width*.52:width*.65,D),h-.49,h-.21,0xeee0be,trim,true)
    if(form===2||form===7){
      for(let k=0;k<4;k++){
        const W=width*(.55-.028*k)
        g.block(box(U,D*.42,W,1.41-.26*k),h-.22+k*.14,h-.08+k*.14,0xa45135,0xc46142)
      }
    }
  }
  if(pitched){
    const [x,z,a,w,D]=ridge
    const R=warehouse?min(3.8,D*.081):min(2.85,D*.205)
    if(!warehouse){
      const ridgeLength=w-2*min((D*.5+.13)*.73,(w*.5+.16)*.46)
      g.block(rect(x,z,ridgeLength+.2,.26,a),h+R-.07,h+R+.13,0x7d5040)
    }
  }else if(!ridge){
    const [,,,x,z,a,r]=d.plans[i]
    const H=h+min(2.43,r*.52,h*.205)
    if(r>2.6){
      const tank=ellipse(x,z,min(1.55,r*.35),min(1.55,r*.35),0,9)
      g.block(tank,H,H+1.29,0x9faeb2,0xd2dad9)
      g.shell(ellipse(x,z,min(1.55,r*.35)+.04,min(1.55,r*.35)+.04,0,9),H+.86,H+.93,0x637682)
    }
    g.block(rect(x,z,min(r*1.35,6.35),min(r,5.04),a),H-.16,H+.04,0xb2aea4,cream)
  }else if(ridge[3]>12&&ridge[4]>7){
    const [x,z,a,L,D]=ridge
    const U=x-cos(a)*L*.22,V=z-sin(a)*L*.22,H=h+min(h*.185,2.7)
    g.block(rect(U,V,min(L*.18,3.76),min(D*.25,2.92),a),H,H+.85,0x839394,0xcacbc2)
    g.cap(ellipse(U,V,.94,.94,0,10),H+.86,0x455053)
  }
  // A garden gate is only placed in a tested free strip with a deep setback.
  if(form===7&&gap>4.5&&width>5.8&&!oldFront){
    const D=min(gap*.47,2.78)
    for(const sign of [-1,1]){
      const U=sign*(width*.25+.55)
      g.block(box(U,D,width*.5-1.12,.28),.25,1.04,0xb39f82,cream)
      g.block(box(sign*1.22,D,.35,.41),.22,1.98,trim,cream)
      lit.block(box(sign*1.22,D,.24,.23),1.99,2.23,0xffd092)
    }
  }
}

// Low-detail exports group by sector. Web close-ups use a small moving grid
// with exactly the same edge alignment and extra 3D fittings.
export function fittings(d,ids,near=true,name='住宅近景'){
  const m={g:new Mesh(name,'solid'),panes:new Mesh(name,'glass'),lit:new Mesh(name,'light'),paving:new Mesh(name,'paving'),plant:new Mesh(name,'grove')}
  for(const i of ids)frontage(d,i,m,near)
  return Object.values(m).filter(m=>m.ind.length).map(m=>m.finish())
}
export function detailsGrid(d,size=112){
  const grid=new Map()
  if(d.year<2025||!d.plans)return grid
  for(let i=0;i<d.build.length;i++){
    if(isCustom(i,d.year)||!(d.timeline.build[i]&d.bit))continue
    const {x,z}=profile(d,i),key=floor(x/size)+','+floor(z/size)
    if(!grid.has(key))grid.set(key,[])
    grid.get(key).push(i)
  }
  return grid
}
