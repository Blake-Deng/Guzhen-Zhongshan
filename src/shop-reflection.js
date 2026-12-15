import * as T from 'three'
import {westFace} from './showrooms.js'

// The 15 glass fronts are coplanar. Mirror one small view of the opposite
// street, clipping at the outside of the panes, not at the shop's back wall.
const {x,z,s,c}=westFace
const normal=new T.Vector3(s,0,c),offset=s*x+c*z+3.08
const plane=new T.Plane(normal,-offset)
const layer=3
export function attachReflection(m,shader){
  const u=m.userData
  shader.uniforms.streetImage=u.streetImage
  shader.uniforms.mirrorSize=u.mirrorSize
  shader.uniforms.shopPlane={value:new T.Vector4(s,0,c,-offset)}
  shader.vertexShader='varying vec3 paneP;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\npaneP=position;')
  shader.fragmentShader=`
    varying vec3 paneP;
    uniform sampler2D streetImage;
    uniform vec2 mirrorSize;
    uniform vec4 shopPlane;
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(mirrorSize.x>0. && abs(dot(shopPlane,vec4(paneP,1.)))<.04){
      vec2 p=gl_FragCoord.xy/mirrorSize;
      // The up vector is unchanged by reflection in a vertical plane.
      p.x=1.-p.x;
      vec3 reflected=texture2D(streetImage,p).rgb;
      float fresnel=pow(1.-clamp(abs(dot(ray,normal)),0.,1.),3.);
      outgoingLight=reflected*vec3(.78,.94,1.)+mix(vec3(.004,.01,.018),vec3(.025,.038,.045),sunlit);
      diffuseColor.a=mix(.17,.35,sunlit)+.46*fresnel;
    }
    #include <opaque_fragment>`)
}

export function windowMirror(renderer,scene,cam,sun,sky,dome,mobile){
  const camera=new T.PerspectiveCamera(),dir=new T.Vector3(),size=new T.Vector2()
  const localPlane=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4()
  for(const item of [sun,sky,dome])item.layers.enable(layer)
  camera.layers.set(layer)
  let target,previous='',last=-Infinity
  function register(city){
    previous=''
    // Exclude interiors, remote districts, glass and the reflection itself.
    for(const o of city.children){
      if(o.material?.userData?.mirrorSize)continue
      if(/^(中兴大道|车道线|街道车流|道路$|路缘$|灯都 · 临街|世贸新天地|星光联盟 · |建筑 [12]-4$)/.test(o.name))
        o.layers.enable(layer)
    }
  }
  function render(active,night,glass,t){
    if(!glass)return
    const u=glass.userData
    u.mirrorSize.value.set(0,0)
    if(!active||cam.position.y>4||Math.abs(cam.position.z-z)>95)return
    const d=plane.distanceToPoint(cam.position)
    if(d<.35||d>25)return
    cam.getWorldDirection(dir)
    if(dir.dot(normal)>.72)return
    renderer.getDrawingBufferSize(size)
    const ratio=Math.min(.65,(mobile?484:840)/Math.max(size.x,size.y))
    const w=Math.round(size.x*ratio),h=Math.round(size.y*ratio)
    if(!target)target=new T.WebGLRenderTarget(w,h)
    const key=[...cam.position.toArray(),...dir.toArray(),cam.fov,cam.aspect,night,w,h].join(',')
    // Refresh immediately on viewpoint changes. A stationary viewer only
    // needs the passing traffic in the reflection to update periodically.
    if(previous!==key||t-last>(mobile?190:110)){
      target.setSize(w,h)
      camera.position.copy(cam.position).addScaledVector(normal,-2*d)
      camera.lookAt(dir.reflect(normal).add(camera.position))
      camera.updateMatrixWorld()
      const projection=camera.projectionMatrix.copy(cam.projectionMatrix)
      localPlane.copy(plane).applyMatrix4(camera.matrixWorldInverse)
      clip.set(...localPlane.normal.toArray(),localPlane.constant-.015)
      // Oblique near plane, using the opposite corner in camera space.
      corner.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(cam.projectionMatrixInverse)
      const denom=clip.dot(corner)
      if(denom<.001)return
      clip.multiplyScalar(2/denom)
      const p=projection.elements
      p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w
      camera.projectionMatrixInverse.copy(projection).invert()
      const saved=renderer.getRenderTarget(),refresh=renderer.shadowMap.needsUpdate
      try{
        renderer.shadowMap.needsUpdate=false
        renderer.setRenderTarget(target);renderer.render(scene,camera)
      }finally{
        renderer.setRenderTarget(saved);renderer.shadowMap.needsUpdate=refresh
      }
      previous=key;last=t
    }
    u.streetImage.value=target.texture
    u.mirrorSize.value.copy(size)
  }
  return {register,render}
}
