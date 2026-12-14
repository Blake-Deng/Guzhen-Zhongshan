import * as T from 'three'

// Fixed-world grain at two scales. Distant planting fades to the vertex colour.
export function gardenMaterial(params){
  const m=new T.MeshLambertMaterial(params)
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 gardenP;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ngardenP=position;')
    s.fragmentShader=`
      varying vec3 gardenP;
      float grain(vec3 p){
        p=fract(p*.1031);
        p+=dot(p,p.yxz+33.33);
        return fract((p.x+p.y)*p.z);
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float dist=length(vViewPosition);
        float close=1.-smoothstep(40.,130.,dist);
        float g=grain(floor(gardenP*18.))-.5;
        float a=grain(floor(gardenP*7.))-.5;
        float b=sin(gardenP.x*.47+sin(gardenP.z*1.6))*cos(gardenP.z*.8);
        float hedge=smoothstep(1.,1.6,gardenP.y);
        diffuseColor.rgb*=1.+(.29*g+.24*a)*close+.085*b+hedge*.19*g*close;
      `)
  }
  return m
}

// Only the lakeside close-up needs a second pass. Reflect the estate layer
// at reduced resolution, reusing it until the camera or illumination changes.
export function canalReflection(renderer,scene,cam,sun,sky,dome,mobile){
  const camera=new T.PerspectiveCamera(),dir=new T.Vector3(),size=new T.Vector2()
  const layer=2
  camera.layers.set(layer)
  for(const ob of [sun,sky,dome])ob.layers.enable(layer)
  let target,signature=''
  const level=.74
  return (active,night,water)=>{
    if(!water)return
    const uniforms=water.userData
    uniforms.canals.value=0
    if(!active)return
    renderer.getDrawingBufferSize(size)
    const ratio=Math.min(.75,(mobile?768:1152)/Math.max(size.x,size.y))
    const w=Math.ceil(size.x*ratio),h=Math.ceil(size.y*ratio)
    if(!target)target=new T.WebGLRenderTarget(w,h)
    if(target.width!==w||target.height!==h)target.setSize(w,h)
    cam.getWorldDirection(dir)
    const key=[...dir.toArray(),cam.fov,night,w,h].join(',')
    if(key!==signature){
      camera.position.copy(cam.position)
      camera.position.y=2*level-cam.position.y
      dir.y*=-1
      camera.lookAt(dir.add(camera.position))
      camera.projectionMatrix.copy(cam.projectionMatrix)
      camera.projectionMatrixInverse.copy(cam.projectionMatrixInverse)
      const saved=renderer.getRenderTarget(),refresh=renderer.shadowMap.needsUpdate
      renderer.shadowMap.needsUpdate=false
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      renderer.setRenderTarget(saved)
      renderer.shadowMap.needsUpdate=refresh
      signature=key
    }
    uniforms.reflection.value=target.texture
    uniforms.pixels.value.copy(size)
    uniforms.canals.value=1
  }
}
