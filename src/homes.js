// Model coordinates in metres. The floor counts and positions represent
// design massing, not surveyed heights, building numbers or delivery status.
import {rect,scale,rng} from './model.js'
import {districtHomes} from './districts.js'
import {compactHomes} from './haizhou.js'
import {fuduGarden} from './fudu.js'

export const housing={
  '万科金域国际':[1031,1995,107],
  '央园华府':[438,492,101],
  '龙光天禧':[-760,-2190,85],
  '万科城':[-978,-4390,98],
  '中山古镇雅居乐花园':[888,-2528,88],
  '万科中央公园':[283,-210,98],
  '保利和光尘樾':[1300,586,101]
}
// First visible model snapshot, including a construction site. For sources
// and the distinction between capture, publication and delivery, see data/homes-notes.md.
export const homeYears={
  '万科城':2020,'龙光天禧':2020,'湿地公园北侧住宅':2020,
  '万科金域国际':2025,'央园华府':2025,'中山古镇雅居乐花园':2025,
  '万科中央公园':2025,'保利和光尘樾':2025
}
// Each site specifies orientation, stone, spandrels, tinted balcony
// glazing, courtyard boundary and [east, south, width, floors, rotation?].
// The optional works[year] gives unfinished storeys in tower order.
// Zero leaves the plot vacant. Omitted entries show the full envelope.
const parkPalette=[0xe8e2d4,0x526271,0x7793ac]
const sites={
  '万科金域国际':{
    yaw:.475,colours:[0xe6e2d9,0x535e67,0x64889a],
    lot:[1088,2150,853,2029,974,1794,1209,1915],
    works:{2025:{0:0,1:0},2026:{0:24,1:23}},
    towers:[
      [1055,1865,42,33],[1111,1894,47,33],
      [967,1894,40,33],[1024,1924,40,33],
      [936,1955,40,33],[993,1984,41,33],[1050,2013,41,33],[1116,2016,48,32],
      [906,2014,38,27],[957,2055,40,32],[1014,2085,49,32],[1083,2081,48,32]
    ]
  },
  '央园华府':{
    yaw:.09,colours:[0xc6ae91,0x68584a,0x8faab3],
    lot:[383,373,369,387,352,576,484,602,502,594,522,395,500,384],
    towers:[[401,451,29,31],[436,454,29,31],[475,496,28,30],[428,559,29,31],[466,562,29,31]]
  },
  '龙光天禧':{
    yaw:-.435,colours:[0xdac6ac,0x716556,0x79979e],
    lot:[-916,-2240,-705,-2358,-601,-2145,-635,-2112,-801,-2034],
    clearing:2020,works:{2020:[0,0,0,0,12,10,15,10,0,0,10,0,0,0,0,0,0]},
    towers:[
      [-868,-2210,22,26,1.15],[-849,-2249,24,26],[-814,-2254,24,26],
      [-785,-2274,23,26],[-751,-2315,21,26],[-694,-2297,21,26],
      [-684,-2246,26,26],[-647,-2191,24,26],[-838,-2156,22,26,1.15],[-821,-2119,22,26,1.15],
      [-681,-2128,22,26],[-710,-2110,24,26],[-745,-2092,24,26],[-776,-2077,24,26],
      [-807,-2171,26,26],[-759,-2190,29,26],[-716,-2210,28,26]
    ]
  },
  '中山古镇雅居乐花园':{
    yaw:.03,colours:[0xe4ddcc,0x827568,0x8fb8b7],
    lot:[777,-2585,815,-2640,922,-2626,1001,-2507,919,-2426],
    towers:[[815,-2594,27,27,.79],[880,-2583,36,27],[846,-2538,35,27],
      [915,-2532,38,27],[890,-2496,36,27],[933,-2468,29,26,-.702],[963,-2493,28,26,-.705]]
  },
  '万科中央公园':{
    yaw:.06,colours:parkPalette,
    lot:[239,-277,342,-270,329,-105,265,-111,254,-166,231,-184],
    towers:[[257,-254,35,30],[308,-250,36,30],[256,-195,35,30],
      [307,-191,36,30],[278,-140,30,30],[311,-136,31,30]]
  },
  '万科中央公园南侧':{
    project:'万科中央公园',centre:[275,175],
    yaw:.075,colours:parkPalette,
    lot:[205,34,233,23,371,33,348,327,185,323],
    towers:[[231,56,38,30],[338,67,38,30],[276,82,39,30],
      [225,127,36,30],[333,133,36,30],[219,200,37,30],[270,169,39,30],
      [328,208,38,30],[265,235,34,30],[324,268,37,30],[213,263,36,28],
      [210,309,35,26],[262,304,40,26],[320,314,36,26]]
  },
  // Existing footprints in these two blocks are retained. Lay down
  // individual foundations without paving over the mapped buildings.
  '万科城':{
    yaw:-.565,colours:[0xd6ccbc,0x675f57,0x759098],
    works:{2020:{0:15,1:19,10:14,11:18}},
    towers:[[-1162,-4295,34,29],[-1100,-4320,34,29],[-992,-4379,44,30],
      [-945,-4430,51,30],[-875,-4456,49,30],[-827,-4503,35,30],
      [-796,-4455,43,27,1.04],[-822,-4399,48,30],[-884,-4360,52,30],
      [-949,-4321,50,30],[-1019,-4304,31,27,1.05],[-1091,-4228,44,29]]
  },
  '湿地公园北侧住宅':{
    centre:[810,-875],yaw:-.503,colours:[0xe1d1b7,0x736a62,0x789597],
    works:{2020:{2:17,3:19,6:17,7:18,8:20}},
    towers:[[747,-904,45,28],[802,-942,49,28],[872,-882,34,28],
      [911,-904,35,28],[786,-850,31,27],[779,-776,44,27,.095],
      [833,-797,30,27],[880,-823,30,27],[929,-841,30,27]]
  },
  '保利和光尘樾':{
    yaw:.065,colours:[0xdccbad,0x574f47,0x627b88],
    works:{2025:{4:25,5:24,9:23}},
    lot:[1169,495,1436,521,1484,552,1471,650,1420,688,1137,662,1133,625],
    towers:[[1185,520,37,31,-.445],[1231,519,38,31],[1278,528,36,31],[1320,530,36,31],
      [1373,550,33,29],[1415,553,33,29],[1173,570,36,31,-.42],[1266,587,38,31],
      [1330,590,38,31],[1443,599,36,30],[1185,642,36,28],[1230,644,36,28],
      [1354,651,36,28],[1396,654,36,28]]
  }
}
for(const site of districtHomes){
  sites[site.name]=site
  housing[site.name]=[...site.centre,site.roof]
  homeYears[site.name]=site.first
}
const parcels=Object.entries(sites).map(([key,site])=>{
  const name=site.project||key
  const [x,z]=site.centre||housing[name]
  return {name,x,z,...site}
})
// Keep old planting points and new courtyard trees out of all building bays.
export function insideHome(x,z,year){
  for(const site of parcels){
    if(year&&year<homeYears[site.name])continue
    if(Math.abs(x-site.x)>225||Math.abs(z-site.z)>210)continue
    for(let i=0;i<site.towers.length;i++){
      if(site.works?.[year]?.[i]===0)continue
      const [u,v,w,,angle=site.yaw,depth=20]=site.towers[i]
      const dx=x-u,dz=z-v
      if(Math.abs(dx)>w/2+depth/2+3||Math.abs(dz)>w/2+depth/2+3)continue
      const c=Math.cos(angle),s=Math.sin(angle)
      if(Math.abs(dx*c+dz*s)<w/2+3&&Math.abs(dz*c-dx*s)<depth/2+3)return true
    }
  }
  return false
}

function courtyard(g,lot,cx,cz,year,trees){
  // A landscaped podium covers the older pond mask on reclaimed lots.
  g.block([lot],0,.94,0xadb7ae,0xd3cdc1)
  const lawn=scale([lot],cx,cz,.94)
  g.cap(lawn,1.04,0x91b27d)
  const path=scale([lot],cx,cz,.87)[0]
  g.strip(path.concat(path.slice(0,2)),1.12,3.5,0xe1dbca)
  if(year>=2025){
    const loop=scale([lot],cx,cz,.66)[0]
    g.strip(loop.concat(loop.slice(0,2)),1.13,2.3,0xe2d3b5)
    // Small, unevenly spaced planting groups along the garden walks.
    for(let j=loop.length-2,i=0;i<loop.length;j=i,i+=2){
      const dx=loop[i]-loop[j],dz=loop[i+1]-loop[j+1],n=Math.round(Math.hypot(dx,dz)/6.7)
      for(let k=0;k<n;k++){
        const X=loop[j]+dx*k/n,Z=loop[j+1]+dz*k/n
        for(let side of [-1,1]){
          const x=X+side*3.7+rng()*1.3,z=Z+side*4.2+rng()*1.2
          if(!insideHome(x,z,year))trees(x,z,side<0?5+rng()*4:2.5+rng()*3,i+k)
        }
      }
    }
  }
  if(year>=2025){
    const [x0,z0]=[cx,cz]
    // Short garden paths and shade trees, respecting the lot edges and the
    // construction frame clearance at each year.
    const inside=(x,z)=>{
      let odd=false
      for(let j=lot.length-2,i=0;i<lot.length;j=i,i+=2){
        if((lot[j+1]>z)!==(lot[i+1]>z)&&x<(lot[i]-lot[j])*(z-lot[j+1])/(lot[i+1]-lot[j+1])+lot[j])odd=!odd
      }
      return odd
    }
    for(let j=-12;j<=12;j++)for(let i=-11;i<=11;i++){
      const x=x0+j*12+7*rng()-3,z=z0+i*12+7*rng()-3
      if(!inside(x,z)||insideHome(x,z,year)||rng()>.51)continue
      const id=(i+12)*26+j+12
      trees(x,z,4.4+rng()*5.1,id)
      if(inside(x-4,z-4)&&inside(x+4,z+4))g.cap(rect(x,z,5.7,4.3,.04,1.6,2),1.063,0x809c64)
    }
  }
  const border=lawn[0]
  for(let j=border.length-2,i=0;i<border.length;j=i,i+=2){
    const x=border[j],z=border[j+1],dx=border[i]-x,dz=border[i+1]-z
    const n=Math.round(Math.hypot(dx,dz)/8)
    for(let k=0;k<n;k++){
      const f=(k+rng()*.5)/n,X=x+dx*f,Z=z+dz*f
      if(!insideHome(X,Z,year))trees(X,Z,5+rng()*4,j+k)
    }
  }
}

// Bare floor plates, open concrete frame and green perimeter safety screens.
function frame(g,box,w,levels){
  const top=1+levels*3.1
  g.block(box(0,0,w+1,19.5),.9,1.2,0xbda989)
  g.block(box(0,-2,w*.27,7),1,top+3.5,0xb1a99d)
  for(const v of [-6,6]){
    for(let i=0;i<5;i++)g.block(box((i-2)*(w-2)/4,v,.85,.85),1,top+1.3,0xbdb6ac)
  }
  for(let i=0;i<levels;i++){
    const y=1+i*3.1
    g.block(box(0,0,w,14),y,y+.38,0x928c83,0xccc5b8,true)
  }
  g.block(box(0,0,w,14),top,top+.4,0xb6a999,0xd3bd9a,true)
  g.shell(box(0,0,w+.55,14.6),top-4.1,top+1.8,0x568a7e)
  g.shell(box(0,0,w+.6,14.7),top+1.6,top+1.95,0xeeb451)
}

export function homes(d,batch,web){
  const year=d.year||2026
  for(const site of parcels){
    const {name,x:cx,z:cz,towers,lot,colours,yaw,works,clearing}=site
    if(d.year&&d.year<homeYears[name])continue
    if(site.compact){compactHomes(site,batch,web,year);continue}
    const [stone,trim,tint]=colours,shadeRail=tint===0x8fb8b7?0x527979:0x546e7b
    const g=batch(name),wall=batch(name,'wall'),windows=batch(name,'glass'),lamp=batch(name,'light')
    const trees=(x,z,h,i)=>{
      if(web&&year>=2025)batch(name,'grove').grove(x,z,h,i,1.04)
      else g.tree(x,z,h,rng()>.5?0x447d5f:0x719552,1.04)
    }
    const stage=works?.[year]
    if(lot){
      if(year===clearing)g.block([lot],0,.94,0xaba59c,0xbda989)
      else if(name==='富都花园'){
        if(year===2015)g.block([lot],0,.94,0xafa188,0xc2b293)
        else{
          // Leave the play court and the shop arcade clear of planting.
          const plant=(x,z,h,i)=>{
            if(z<-2203||Math.abs(x-1327)<15&&Math.abs(z+2040)<18)return
            trees(x,z,h,i)
          }
          courtyard(g,lot,cx,cz,year,plant)
          fuduGarden(g,windows,lamp,trees)
        }
      }else courtyard(g,lot,cx,cz,year,trees)
    }
    for(const [index,[x,z,w,floors,a=yaw]] of towers.entries()){
      if(stage?.[index]===0)continue
      const H=4.5+floors*3.1,half=w/2,c=Math.cos(a),s=Math.sin(a)
      const box=(u,v,b,d)=>rect(x+c*u-s*v,z+s*u+c*v,b,d,a)
      if(!lot)g.block(box(0,0,w+1,19.5),0,.95,0xb5aca2)
      if(stage?.[index]){
        frame(g,box,w,stage[index])
        continue
      }
      const plan=box(0,0,w,14)
      g.block(box(0,0,w+.8,15),.9,4.5,trim)
      wall.shell(plan,4.5,H,stone,.65,floors)
      g.cap(plan,H,0xa6afad)
      if(year>=2025){
        // A glazed lobby under the canopy and a recessed roof parapet.
        windows.shell(box(0,7.5,5.8,.25),1.11,3.77,0x95abae)
        g.block(box(0,8.4,6.6,2.3),.91,1.17,trim,0xd2cebd)
        for(const s of [-1,1]){
          g.block(box(3.13*s,9,.44,.47),1,3.86,stone)
          g.block(box(0,s*8.12,w+.76,.38),H+.56,H+1.27,stone)
          g.block(box(s*half,0,.35,16.6),H+.58,H+1.26,stone)
        }
        if(lot){
          g.cap(box(0,11.1,4.8,4.4),1.16,0xd5c6ac)
          for(const k of [-1,1])for(const f of [.15,.32]){
            const X=x+c*k*w*f-s*12.2,Z=z+s*k*w*f+c*12.2
            if(!insideHome(X,Z,year))trees(X,Z,3.68+f*9,index*5+Math.round(f*10))
          }
        }
        lamp.cap(box(0,8.85,3.9,.21),3.77,0xffdba3,true)
        g.block(box(0,1.3,w*.18,3.4),H+.6,H+1.82,0x8c9594,0xddd7cc)
      }
      // Exposed stair core, rooftop plant and a projecting entry canopy.
      g.block(box(0,-7,w*.32,5),1,H+3.1,stone,0xd6d5cc)
      windows.shell(box(0,-9.4,w*.18,.4),4.5,H,0x87999f,.75,floors)
      g.block(box(0,-2,w*.28,6),H,H+2.5,0xb3bab7,0xdedfd9)
      g.block(box(0,8,7,3),3.8,4.45,stone,trim,true)
      for(const sign of [-1,1]){
        // Two recessed glazed loggias with pale slab edges facing the court.
        const u=sign*half*.53,b=w*.31
        const bay=box(u,7.5,b,1.25)
        windows.shell(bay,4.5,H,tint,.58,floors)
        for(const side of [-1,1])g.block(box(u+side*b*.5,7.8,.73,2.2),1,H+.46,stone)
        const lip=box(u,8.5,b+.4,1.3)
        for(let f=0;f<floors;f++){
          const y=4.5+f*3.1
          g.shell(lip,y,y+.36,stone)
          g.cap(lip,y+.36,trim)
          if(year<2025)continue
          const rail=box(u,9.04,b,.11)
          g.shell(rail,y+.34,y+1.18,shadeRail)
          g.cap(rail,y+1.18,trim)
        }
        const edge=sign*(half-.53)
        if(year>=2025){
          wall.shell(box(edge,0,1.18,14.4),1,H+.55,stone,.72,floors+1)
          windows.shell(box(sign*(half+.085),0,.13,3.27),4.5,H,tint,.75,floors)
          for(const v of [-6.84,6.84])g.block(box(edge,v,1.53,1.13),1,H+.84,trim)
          for(const k of [-1,0,1])g.block(box(u+k*b*.238,9,.086,.21),4.5,H,stone)
          for(const y of [4.4,H-6.2,H-3.1])g.block(box(edge,0,1.66,14.91),y,y+.36,trim)
          if(name==='富都花园'){
            // Stepped end bays and ochre pilasters frame the lighter loggias.
            const bay=box(u,5.25,b+.9,6.1)
            g.block(bay,H+.61,H+1.8,stone,0xf1ddbd)
            for(const v of [-5.4,5.4])g.block(box(edge,v,1.92,1.07),1,H+1.37,0xa47352)
          }
          if(name==='保利和光尘樾'||name==='央园华府'){
            g.block(box(u,6.3,b+.78,4.52),H+.64,H+1.45,stone,trim)
          }
        }else g.block(box(edge,0,1.18,14.4),1,H+.55,stone)
      }
      g.block(box(0,0,w+.95,16.8),H,H+.6,trim,0xe2ded3,true)
      lamp.shell(box(0,0,w+1,16.85),H+.08,H+.32,0xffd595)
    }
  }
}
