import * as T from 'three'
// Single photography pass. The camera depth buffer determines focus spread.
export function lens(renderer,w,h){
 const target=new T.WebGLRenderTarget(w,h,{samples:4,depthTexture:new T.DepthTexture(w,h)})
 target.texture.colorSpace=T.SRGBColorSpace
 const post=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={frame:{value:target.texture},distanceMap:{value:target.depthTexture},focus:{value:2},strength:{value:0},sec:{value:0},gain:{value:1}}
 const shader=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 xy;void main(){xy=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 xy;
 uniform sampler2D frame,distanceMap;
 uniform float focus,strength,sec,gain;
 float depth(vec2 p){return .025*120./(120.-texture2D(distanceMap,p).x*119.975);}
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 void main(){
   float z=depth(xy);
   float r=min(.015,abs(1.-focus/z)*strength);
   vec3 c=texture2D(frame,xy).rgb;
   vec3 bloom=vec3(0.);
   vec2 v=vec2(.79,.61);
   vec2 ar=vec2(.5625,1.);
   float n=1.;
   for(int i=0;i<20;i++) {
     float a=sqrt((float(i)+.5)/20.);
     vec2 u=ar*v*a;
     vec2 uv=xy+u*r;
     vec3 sampleC=texture2D(frame,uv).rgb;
     float weight=smoothstep(.02,.7,depth(uv)/min(focus,z))*1.1;
     c+=sampleC*weight;
     n+=weight;
     bloom+=max(vec3(0.),texture2D(frame,xy+u*.022).rgb-.58);
     v=mat2(-.73737,.67549,-.67549,-.73737)*v;
   }
   c=(c/n+bloom*.025)*gain;
   float lum=dot(c,vec3(.23,.68,.09));
   c=mix(vec3(lum),c,1.065);
   float vig=smoothstep(.05,.76,length(xy-.5));c*=1.-.28*vig*vig;
   c=pow(max(c,vec3(0.)),vec3(1.053))+vec3(.003,.005,.009);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(hash(gl_FragCoord.xy+fract(sec*.862)*82.)-.5)*.018;
 }`})
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 return (scene,camera,t,f,s,e)=>{
   uniforms.focus.value=f;uniforms.strength.value=s;uniforms.sec.value=t;uniforms.gain.value=e
   renderer.setRenderTarget(target);renderer.render(scene,camera)
   renderer.setRenderTarget(null);renderer.render(post,screen)
 }
}
