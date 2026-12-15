import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export function makePhone(){
 const root=new T.Group()
 const body=new T.Mesh(new RoundedBoxGeometry(.082,.013,.168,5,.006),new T.MeshPhongMaterial({color:0x344349,specular:0xb1b5ad,shininess:44}))
 root.add(body)
 const c=document.createElement('canvas');c.width=512;c.height=1060
 const ctx=c.getContext('2d')
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const screen=new T.Mesh(new T.PlaneGeometry(.075,.156),new T.MeshBasicMaterial({map,transparent:true}))
 screen.rotation.x=-Math.PI/2;screen.position.y=.00665;root.add(screen)
 const shade=new T.Mesh(new RoundedBoxGeometry(.085,.0005,.171,3,.00021),new T.MeshBasicMaterial({color:0x281b12,transparent:true,opacity:.5}))
 shade.position.set(.001,-.0064,-.001);root.add(shade)
 root.position.set(-1.08,.767,-13.59);root.rotation.y=.26
 const draw=(ring)=>{
   ctx.clearRect(0,0,512,1060);ctx.save()
   ctx.beginPath();ctx.roundRect(0,0,512,1060,34);ctx.clip()
   let g=ctx.createLinearGradient(62,0,321,1060)
   g.addColorStop(0,'#142034');g.addColorStop(.6,ring?'#088a83':'#185676');g.addColorStop(1,'#08161f')
   ctx.fillStyle=g;ctx.fillRect(0,0,512,1060)
   for(let i=0;i<14;i++){
     ctx.strokeStyle='#8acdda42';ctx.lineWidth=4
     ctx.beginPath();ctx.arc(523,518+i*12,208+i*11,0,7);ctx.stroke()
   }
   function label(s,y,size){ctx.font='600 '+size+'px "PingFang SC",sans-serif';ctx.textAlign='center';ctx.fillStyle='white';ctx.fillText(s,256,y)}
   label(ring?'来电':'中山 · 古镇',149,32)
   label(ring?'砍价教练':'16:28',258,ring?78:108)
   ctx.beginPath();ctx.fillStyle='#030912';ctx.roundRect(189,11,133,30,15);ctx.fill()
   if(ring)for(const k of [-1,1]){
     ctx.save();ctx.translate(256+k*131,884);ctx.fillStyle=k>0?'#23bc71':'#fc524d'
     ctx.beginPath();ctx.arc(0,0,55,0,7);ctx.fill()
     ctx.rotate(k>0?.9:0);ctx.lineWidth=16;ctx.lineCap='round';ctx.strokeStyle='#fff'
     ctx.beginPath();ctx.moveTo(-28,8);ctx.lineTo(-28,-2);ctx.quadraticCurveTo(0,-21,28,-2);ctx.lineTo(28,8);ctx.stroke();ctx.restore()
   }
   ctx.fillStyle='#ffffffe0';ctx.fillRect(165,1032,182,6);ctx.restore();map.needsUpdate=true
 }
 let current=false;draw(false)
 return {root,update(t){const ring=t>15.05;if(ring!==current){current=ring;draw(ring)}root.position.x=-1.08+(ring?.0014*Math.sin(t*106):0)}}
}
