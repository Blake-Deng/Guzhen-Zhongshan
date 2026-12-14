import first from '../data/landmark-years.json' with {type:'json'}
import updates from '../data/road-updates.json' with {type:'json'}
import lanes from '../data/lanes.json' with {type:'json'}
export const years=[2000,2005,2010,2015,2020,2025,2026]
export const dates=['2000.10.16','2005.11.23','2010 多期合成','2015.10.18','2020.12.05','2025.11.29','2026.11.29']
export const firstYear=name=>first[name]
export function townAt(data,year){
  const frame=data.timeline.frames[year]
  const roads=data.roads.slice()
  updates.remove.forEach((i,j)=>roads[i]=updates.add[j])
  roads.push(...updates.add.slice(updates.remove.length))
  const named=data.named.concat(updates.named)
  const roadNames=new Set(frame.roads.map(i=>updates.tags[i]?.replace('環','环')||''))
  const landmarks=Object.fromEntries(Object.entries(data.landmarks).filter(([name])=>year>=first[name]))
  return {...data,year,landmarks,named,roadNames,bit:1<<years.indexOf(year),
    lanes:year===2026?lanes.lines:[],laneStops:year===2026?lanes.stops:[],laneSamples:year===2026?lanes.samples:[],
    water:frame.water.map(i=>data.water[i]).concat(frame.ponds),
    roads:frame.roads.map(i=>roads[i]),rail:year>=first['古镇站']?data.rail:[],
    grass:frame.green,wood:[],bg:year>=2020?data.bg:[],parks:year>=2020?data.parks:[],
    pitches:year>=2020?data.pitches:[],showCourt:year>=first['利和幸福华庭']}
}
