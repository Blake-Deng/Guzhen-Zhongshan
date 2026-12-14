// District supplements use the same metre grid as model.json. Preserve the
// source indices so links, time masks and older scenes keep their old meaning.
import fudu from '../data/fudu.json' with {type:'json'}
import caobu from '../data/caobu-homes.json' with {type:'json'}
import haizhou from '../data/haizhou-homes.json' with {type:'json'}
import workshops from '../data/district-workshops.json' with {type:'json'}

export const districtHomes=[
  ...[fudu,...caobu].map(site=>({...site,district:'曹步'})),
  ...haizhou.map(site=>({...site,district:'海洲'}))
]
export {workshops}
export const replacements=new Map(districtHomes.flatMap(site=>
  (site.replaced||[]).map(id=>[id,site])))
