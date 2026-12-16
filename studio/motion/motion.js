import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import parts from '../robot.json'

const stage=document.querySelector('.stage'), canvas=stage.querySelector('canvas')
async function renderLab(){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.05,20)
 camera.up.set(0,0,1)
 const pmrem=new T.PMREMGenerator(renderer)
 const room=new RoomEnvironment()
 scene.environment=pmrem.fromScene(room,.04).texture
 scene.environmentIntensity=.68
 room.dispose()
 pmrem.dispose()
 const light=new T.DirectionalLight(0xfff6e8,1.7)
 light.position.set(2,-3,6)
 light.castShadow=true
 light.shadow.mapSize.set(2048,2048)
 Object.assign(light.shadow.camera,{left:-1,right:1,top:1,bottom:-1,near:.1,far:10})
 light.shadow.normalBias=.001
 light.shadow.bias=-.00015
 light.shadow.radius=5
 scene.add(light)
 const material=(color,metalness=.25,roughness=.36)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const black=material(0x242321,.46), blue=material(0xbe4c28,.27), white=material(0xe7e4dc,.31), steel=material(0xbebbb5,.84,.26)
 const colors={black,urblue:blue,jointgray:white,linkgray:steel}
 function add(parent,node,x=0,y=0,z=0){
   node.position.set(x,y,z)
   parent.add(node)
   if(node.isMesh)node.castShadow=node.receiveShadow=true
   return node
 }
 function box(parent,mat,x,y,z,w,d,h,r=.003){
  return add(parent,new T.Mesh(new RoundedBoxGeometry(w,d,h,2,r),mat),x,y,z)
 }
 const models=await Promise.all(parts.map(async group=>{
  const obj=new T.Group()
  await Promise.all(group.map(async ([key,n,encoded])=>{
   const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
   const buffer=await new Response(stream).arrayBuffer()
   const geo=new T.BufferGeometry(), data=new Int16Array(buffer,0,n*6)
   for(let k=0;k<2;k++){
    const a=new Float32Array(n*3)
    for(let i=0;i<n*3;i++)a[i]=data[6*Math.floor(i/3)+k*3+i%3]/(k?32767:60000)
    geo.setAttribute(k?'normal':'position',new T.BufferAttribute(a,3))
   }
   geo.setIndex(new T.BufferAttribute(new Uint16Array(buffer,n*12),1))
   add(obj,new T.Mesh(geo,colors[key]))
  }))
  return obj
 }))
 const tau=2*Math.PI
 const graphite=material(0x484644,.67), porcelain=material(0xf6f4e9,.18)
 const amber=material(0xbf3c0a,.12,.12), aluminum=material(0xaaa79e,.68)
 function cyl(parent,mat,x,y,z,r,h){
   const mesh=add(parent,new T.Mesh(new T.CylinderGeometry(r,r,h,48),mat),x,y,z)
   mesh.rotation.x=Math.PI/2
   return mesh
 }
 const baseX=-.318,baseY=.071
 const base=add(scene,models[0],baseX,baseY,.013)
 const shoulder=add(base,models[1],0,0,.163)
 const upper=add(shoulder,models[2],0,.138,0)
 const fore=add(upper,models[3],0,-.131,.425)
 const wrist=add(fore,models[4],0,0,.392)
 const roll=add(wrist,models[5],0,.127,0)
 roll.rotation.z=-Math.PI/2
 const tool=add(roll,models[6],0,0,.1)
 const grip=add(tool,new T.Group(),0,.1,0)
 // Rotate the fixture into the horizontal plane. The flange's +Y axis points down.
 // Fixture X maps to local Z, Y to -X, Z to -Y.
 grip.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(
   new T.Vector3(0,0,1),new T.Vector3(-1,0,0),new T.Vector3(0,-1,0)))
 cyl(grip,steel,0,0,-.006,.038,.012)
 cyl(grip,black,0,0,-.019,.036,.016)
 box(grip,graphite,0,0,-.052,.066,.136,.053,.008)
 box(grip,steel,0,0,-.082,.064,.131,.008)
 box(grip,black,0,0,-.087,.041,.127,.006)
 box(grip,black,0,-.068,-.05,.046,.003,.026)
 box(grip,blue,0,-.070,-.05,.028,.001,.004)
 const jaws=[]
 for(const s of [-1,1]){
   const jaw=add(grip,new T.Group())
   jaws.push(jaw)
   box(jaw,steel,0,0,-.094,.046,.022,.014)
   box(jaw,graphite,0,0,-.135,.043,.01,.072)
   box(jaw,black,0,-s*.007,-.17,.047,.005,.012,.001)
   for(const x of [-.013,.013]){
    const pin=cyl(jaw,steel,x,s*.005,-.116,.003,.002)
    pin.rotation.x=Math.PI/2
   }
 }
 // Analytic two-link solve in the shoulder plane, accounting for wrist offsets.
 function positionTool(x,y,z,opening){
   const dx=x-baseX,dy=y-baseY
   const radial=Math.sqrt(dx*dx+dy*dy-.134**2)
   const yaw=Math.atan2(dy,dx)-Math.atan2(.134,radial)
   const u=radial-.1,v=z+.27-.176
   const elbow=Math.acos((u*u+v*v-.425**2-.392**2)/(2*.425*.392))
   const pitch=Math.atan2(u,v)-Math.atan2(.392*Math.sin(elbow),.425+.392*Math.cos(elbow))
   shoulder.rotation.z=yaw
   upper.rotation.y=pitch
   fore.rotation.y=elbow
   wrist.rotation.y=Math.PI/2-pitch-elbow
   tool.rotation.y=yaw
   jaws.forEach((jaw,i)=>jaw.position.y=(i?1:-1)*(.0525+opening))
 }
 // Machined deck with a moving reader carriage.
 const A=new T.Vector3(-.014,-.184,.078),B=new T.Vector3(.253,-.043,.078)
 box(scene,aluminum,-.015,0,-.047,.944,.655,.036,.024)
 box(scene,graphite,-.015,0,-.031,.94,.651,.01,.005)
 box(scene,white,-.015,0,-.014,.95,.66,.028,.014)
 cyl(scene,graphite,baseX,baseY,.005,.113,.01)
 cyl(scene,steel,baseX,baseY,.011,.106,.006)
 for(let i=0;i<8;i++)cyl(scene,black,baseX+.09*Math.sin(i*tau/8),baseY+.09*Math.cos(i*tau/8),.015,.004,.003)
 for(let x of [-.444,.414])for(let y of [-.286,.286]){
  cyl(scene,black,x,y,-.075,.029,.024)
  cyl(scene,steel,x,y,0,.009,.002)
  cyl(scene,graphite,x,y,.001,.004,.001)
 }
 for(let i=0;i<6;i++)for(let j=0;j<4;j++){
  cyl(scene,aluminum,-.424+.042*i,-.255+.042*j,.0003,.004,.0006)
 }
 function nest(parent){
  box(parent,graphite,0,0,.051,.166,.124,.027,.007)
  box(parent,steel,0,0,.067,.145,.094,.006)
  for(const s of [-1,1])box(parent,black,s*.068,0,.072,.005,.072,.007)
 }
 const pickup=add(scene,new T.Group(),A.x,A.y,0)
 box(pickup,white,0,0,.02,.193,.159,.04,.008)
 nest(pickup)
 const reader=add(scene,new T.Group(),B.x,B.y,0)
 box(reader,white,0,.114,.018,.253,.407,.037,.011)
 box(reader,graphite,0,.107,.036,.192,.36,.006)
 for(const s of [-1,1]){
  box(reader,steel,s*.067,.115,.039,.01,.343,.008)
  box(reader,white,s*.111,.206,.096,.033,.185,.14,.008)
  box(reader,black,s*.093,.206,.096,.005,.18,.126)
 }
 box(reader,graphite,0,.209,.156,.215,.186,.041,.008)
 box(reader,porcelain,0,.209,.189,.258,.209,.066,.014)
 box(reader,black,0,.103,.186,.185,.005,.019,.002)
 const led=material(0x7fcc9b)
 box(reader,led,-.069,.1,.186,.022,.002,.006)
 for(let i=0;i<14;i++)box(reader,graphite,.129,.158+i*.008,.181,.0015,.003,.022)
 const tray=add(reader,new T.Group())
 nest(tray)
 const plate=add(scene,new T.Group())
 box(plate,porcelain,0,0,0,.128,.086,.016,.002)
 box(plate,white,0,0,-.006,.129,.086,.003,.001)
 const wells=new T.InstancedMesh(new T.CylinderGeometry(.00375,.00375,.0011,18),amber,96)
 const matrix=new T.Matrix4().makeRotationX(Math.PI/2)
 for(let i=0;i<96;i++){
   wells.setMatrixAt(i,matrix.setPosition((i%12-5.5)*.009,(Math.floor(i/12)-3.5)*.009,.0081))
   wells.setColorAt(i,new T.Color().setHSL(.042,.73,.43+.13*Math.cos(i*1.34)))
 }
 plate.add(wells)
 // A feathered contact shadow keeps the paper background uninterrupted.
 const texture=document.createElement('canvas')
 texture.width=texture.height=512
 const ctx=texture.getContext('2d')
 ctx.filter='blur(22px)';ctx.fillStyle='#372c1e';ctx.fillRect(49,48,414,416)
 const tex=new T.CanvasTexture(texture)
 const shadow=add(scene,new T.Mesh(new T.PlaneGeometry(1.15,.819),new T.MeshBasicMaterial({map:tex,opacity:.25,transparent:true,depthWrite:false})), -.035,.021,-.089)
 shadow.castShadow=shadow.receiveShadow=false
 const ramp=(t,a,b)=>{
  const v=T.MathUtils.clamp((t-a)/(b-a),0,1)
  return v**3*(10+v*(-15+6*v))
 }
 const toolPoint=new T.Vector3()
 const duration=20
 const optics=add(reader,new T.Group(),0,.205,.122)
 box(optics,black,0,0,.006,.022,.097,.015)
 const slit=material(0x31322f)
 box(optics,slit,0,0,-.003,.006,.085,.004)
 const glow=add(optics,new T.PointLight(0x64bfed,0,.085),0,0,-.016)
 const indicators=Array.from({length:12},(_,i)=>{
   const lamp=material(0x393931)
   box(reader,lamp,-.039+i*.0105,.10,.186,.007,.002,.005,.001)
   return lamp
 })
 const scanButton=stage.querySelector('#scan')
 const title=stage.querySelector('.model figcaption')
 function animate(t){
  // The return trip reverses the exact same path after the reader ejects the tray.
  const p=Math.min(t,duration-t)
  const r=(a,b)=>ramp(p,a,b)
  const slide=.205*r(6.55,7.95)
  tray.position.y=slide
  const scanning=p>=8
  const fraction=ramp(t,8.15,11.85)
  optics.position.x=-.052+fraction*.104
  glow.intensity=.032*r(8,8.3)
  slit.emissive.setHex(scanning?0x78cfff:0)
  led.emissive.setHex(scanning?0x47ff96:0x143525)
  indicators.forEach((lamp,i)=>lamp.emissive.setHex(scanning && i<=fraction*12?0x80dfff:0))
  const transfer=r(2.45,4.22)
  toolPoint.lerpVectors(A,B,transfer)
  toolPoint.z+=.14*(1-r(.12,1.16))+.168*(r(1.58,2.6)-r(4.1,5.18))+.146*r(5.64,6.57)
  toolPoint.x-=.087*r(6.15,7.45)
  toolPoint.y-=.083*r(6.15,7.45)
  const opening=.014*(1-r(1.18,1.55)+r(5.21,5.59))
  positionTool(toolPoint.x,toolPoint.y,toolPoint.z,opening)
  if(p<1.58)plate.position.copy(A)
  else if(p<5.18)plate.position.copy(toolPoint)
  else {plate.position.copy(B);plate.position.y+=slide}
 }
 let angle=-.37,elevation=.46,time=0,previous=0,drag,raf=0,visible=true
 let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
 const play=stage.querySelector('#play'),seek=stage.querySelector('input'),zoom=stage.querySelector('#zoom')
 let close=false
 const center=new T.Vector3()
 function draw(){
   animate(time)
   const aspect=canvas.clientWidth/canvas.clientHeight
   const size=close?.236:Math.max(.555+.047*Math.sin(elevation*2),.709/aspect)
   if(close){
     center.lerpVectors(A,B,ramp(Math.min(time,duration-time),2.45,4.22))
     center.y+=tray.position.y*.65
     center.z=.163-.048*ramp(Math.min(time,duration-time),6.6,8)
   }else center.set(-.043,.01,.277)
   Object.assign(camera,{left:-size*aspect,right:size*aspect,top:size,bottom:-size})
   camera.position.set(4*Math.sin(angle),-4*Math.cos(angle),4*Math.tan(elevation)).add(center)
   camera.lookAt(center)
   camera.updateProjectionMatrix()
   renderer.render(scene,camera)
   seek.value=time
   const p=Math.min(time,duration-time)
   const reading=p>=6.55
   const caption=reading?'Optical scan simulation':'Plate transfer simulation'
   if(title.lastChild.textContent.trim()!==caption){
     title.lastChild.textContent=' '+caption
     title.firstElementChild.textContent=reading?'Fig. 2':'Fig. 1'
     scanButton.textContent=reading?'Transfer':'Scan'
   }
   seek.setAttribute('aria-valuetext',reading?'Reader tray':p<1.6?'Pickup station':'Plate transfer')
 }
 function resize(){
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
  draw()
 }
 new ResizeObserver(resize).observe(canvas)
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,angle,elevation];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!drag)return
  angle=drag[2]+(drag[0]-e.clientX)*.006
  elevation=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.005,.1,1.3)
  draw()
 }
 canvas.onlostpointercapture=()=>drag=null
 canvas.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();angle+=e.key==='ArrowRight'?.15:-.15;draw()}
 }
 function frame(now){
  if(!playing||!visible)return
  if(now-previous>=1000/45){
    time=(time+Math.min(now-previous,100)*.001)%duration
    previous=now
    draw()
  }
  raf=requestAnimationFrame(frame)
 }
 function refresh(){
   cancelAnimationFrame(raf)
   play.setAttribute('aria-label',playing?'Pause animation':'Play animation')
   play.classList.toggle('paused',!playing)
   if(playing&&visible){previous=performance.now();raf=requestAnimationFrame(frame)}
 }
 scanButton.onclick=()=>{
   const reading=Math.min(time,duration-time)>=6.55
   time=reading?0:6.6
   close=!reading
   zoom.textContent=close?'Full view':'Close-up'
   angle=close?.17:-.37
   elevation=close?.24:.46
   playing=true
   draw()
   refresh()
 }
 play.onclick=()=>{playing=!playing;refresh()}
 stage.querySelector('#replay').onclick=()=>{time=0;angle=close?.29:-.37;elevation=close?.52:.46;playing=true;draw();refresh()}
 seek.oninput=()=>{playing=false;time=Number(seek.value);refresh();draw()}
 zoom.onclick=()=>{
   close=!close
   zoom.textContent=close?'Full view':'Close-up'
   angle=close?.29:-.37
   elevation=close?.52:.46
   draw()
 }
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(canvas)
 stage.classList.add('ready')
 resize()
 refresh()
}
renderLab().catch(e=>{console.error(e);stage.classList.add('fallback')})
