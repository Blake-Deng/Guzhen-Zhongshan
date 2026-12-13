import {build} from 'esbuild'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {mkdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {PNG} from 'pngjs'
import {validateBytes} from 'gltf-validator'
import {makeModel} from './model.js'
mkdirSync('work',{recursive:true})
const read=p=>readFileSync(p,'utf8')
const input=read('data/model.json'), d=JSON.parse(input)
function facade(glass,light){
  const w=512, img=new PNG({width:w,height:w})
  // A 16×16 grid, aligned to the dimensions of every wall.
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const s=x%32,t=y%32,j=(x>>5),k=(y>>5),hash=(Math.sin(j*19.512+k*32.19+89.22)*49265.123)%1
    let c=[251,249,246]
    const window=glass?(s>1&&t>2&&t<29):(s>6&&s<26&&t>7&&t<24)
    if(light)c=window&&Math.abs(hash)>(glass?.37:.58)?(hash>.72?[177,225,251]:hash<-.52?[255,175,79]:[255,224,161]):[0,0,0]
    else if(window){
      const v=glass?(s===16?201:204+21*hash+t*.55):(t<10?100:s===16?179:128+hash*24+t)
      c=[v*.87,v*1.01,Math.min(255,v*1.14)]
    }else if(glass)c=t>28?[113,136,154]:[234,244,247]
    else if(t>29)c=[224,220,217]
    img.data.set([...c.map(v=>Math.round(v)),255],(y*w+x)*4)
  }
  return PNG.sync.write(img)
}
const textures={wall:facade(false,false),glass:facade(true,false),wallLit:facade(false,true),glassLit:facade(true,true)}
const credits='© OpenStreetMap contributors, Overture Maps Foundation (ODbL). East Asian Buildings 10.5281/zenodo.8174931, CMAB Zhang et al. 10.6084/m9.figshare.27992417.v7, ESA WorldCover 2021 v200 10.5281/zenodo.7254221. CC BY 4.0. Simplified 3D visualization, estimated heights.'
async function glb(){
  const chunks=[],mats={},groups=new Map(),ms=makeModel(d)
  let bytes=0
  const g={asset:{version:'2.0',generator:'Guzhen · Three-dimensional town study',copyright:credits},scene:0,scenes:[{name:'灯都古镇',nodes:[],extras:{WGS84:[113.185,22.620],axes:'+X east, +Y up, +Z south, metres',buildingFootprints:d.count}}],nodes:[],meshes:[],materials:[],textures:[],images:[],accessors:[],bufferViews:[],buffers:[]}
  function store(a,target){
    let b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),id=g.bufferViews.length
    g.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:b.length,target})
    chunks.push(b);bytes+=b.length
    if(bytes%4){chunks.push(Buffer.alloc(4-bytes%4));bytes+=4-bytes%4}
    return id
  }
  function acc(data,w,position=false){
    const id=g.accessors.length,A={bufferView:store(data,w===1?34963:34962),componentType:data instanceof Float32Array?5126:data instanceof Uint32Array?5125:data instanceof Uint16Array?5123:5121,count:data.length/w,type:['','SCALAR','VEC2','VEC3','VEC4'][w]}
    if(w===4)A.normalized=true
    if(position){
      A.min=[Infinity,Infinity,Infinity];A.max=[-Infinity,-Infinity,-Infinity]
      for(let i=0;i<data.length;i++) {A.min[i%3]=Math.min(A.min[i%3],data[i]);A.max[i%3]=Math.max(A.max[i%3],data[i])}
    }
    g.accessors.push(A);return id
  }
  for(let key of ['wall','glass']){
    g.textures.push({source:g.images.length});g.images.push({name:key,mimeType:'image/png',bufferView:store(textures[key])})
  }
  for(let m of ms){
    if(mats[m.kind]===undefined){
      mats[m.kind]=g.materials.length
      const pbr={metallicFactor:0,roughnessFactor:m.kind==='glass'?.32:m.kind==='water'?.28:.85}
      if(m.uv)pbr.baseColorTexture={index:m.kind==='wall'?0:1}
      g.materials.push({name:m.kind,pbrMetallicRoughness:pbr,doubleSided:true})
    }
    let attr={POSITION:acc(m.pos,3,true),NORMAL:acc(m.norm,3),COLOR_0:acc(m.col,4)}
    if(m.uv)attr.TEXCOORD_0=acc(m.uv,2)
    if(!groups.has(m.name))groups.set(m.name,[])
    groups.get(m.name).push({attributes:attr,indices:acc(m.ind,1),material:mats[m.kind]})
  }
  for(let [name,primitives] of groups){
    g.scenes[0].nodes.push(g.nodes.length);g.nodes.push({name,mesh:g.meshes.length})
    g.meshes.push({name,primitives})
  }
  g.buffers=[{byteLength:bytes}]
  let j=Buffer.from(JSON.stringify(g))
  j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)])
  const hd=Buffer.alloc(20),bd=Buffer.alloc(8)
  hd.write('glTF');hd.writeUInt32LE(2,4);hd.writeUInt32LE(28+j.length+bytes,8);hd.writeUInt32LE(j.length,12);hd.write('JSON',16)
  bd.writeUInt32LE(bytes);bd.write('BIN\0',4)
  const data=Buffer.concat([hd,j,bd,...chunks])
  const result=await validateBytes(new Uint8Array(data),{maxIssues:30})
  console.log(result.info,result.issues.numErrors,result.issues.numWarnings,result.issues.messages.slice(0,2))
  writeFileSync('work/validation.json',JSON.stringify(result,null,2))
  if(result.issues.numErrors)throw Error('GLB failed to validate')
  writeFileSync('灯都古镇.glb',data)
}
if(!process.argv.includes('--web'))await glb()
if(existsSync('src/viewer.js')&&existsSync('src/template.html')){
  const {outputFiles}=await build({entryPoints:['src/viewer.js'],format:'iife',target:'es2020',bundle:true,write:false,minify:true,legalComments:'inline'})
  const template=read('src/template.html')
  let payload='const PACK="'+gzipSync(input,{level:9}).toString('base64')+'";const TX='+JSON.stringify(Object.fromEntries(Object.entries(textures).map(([k,v])=>[k,'data:image/png;base64,'+v.toString('base64')])))+';'
  payload+='const STILLS='+JSON.stringify([1,2,3].map(i=>'data:image/jpeg;base64,'+readFileSync('data/备用视图/'+i+'.jpg').toString('base64')))+';'
  const html=template.replace('/*BUNDLE*/',()=>payload+outputFiles[0].text.replace(/<\/script/ig,'<\\/script'))
  writeFileSync('灯都古镇.html',html)
  mkdirSync('dist',{recursive:true});writeFileSync('dist/index.html',html)
  console.log('HTML',Buffer.byteLength(html))
}
