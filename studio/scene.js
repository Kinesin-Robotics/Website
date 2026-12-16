import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import parts from './robot.json'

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
 scene.environmentIntensity=.59
 room.dispose()
 pmrem.dispose()
 const light=new T.DirectionalLight(0xfffcfa,1.52)
 light.position.set(2,-3,6)
 light.castShadow=true
 light.shadow.mapSize.set(2048,2048)
 Object.assign(light.shadow.camera,{left:-1.35,right:1.35,top:1.35,bottom:-1.35,near:.1,far:10})
 light.shadow.normalBias=.001
 light.shadow.bias=-.00015
 light.shadow.radius=5
 scene.add(light)
 // A broad cool rim separates the metal links from the deck as the user orbits.
 const rim=new T.DirectionalLight(0xddeaff,.64)
 rim.position.set(-2,3,1.5)
 scene.add(rim)
 const material=(color,metalness=.25,roughness=.36)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const black=material(0x1b2231,.46), blue=material(0x4465bf,.27), white=material(0xd4d8e1,.29,.57), steel=material(0xc6cbd8,.84,.26)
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
 const graphite=material(0x323a48,.67), porcelain=material(0xeeeff4,.18,.67)
 const amber=material(0xe4d952,.12,.39), aluminum=material(0x939eb2,.68)
 function cyl(parent,mat,x,y,z,r,h){
   const mesh=add(parent,new T.Mesh(new T.CylinderGeometry(r,r,h,48),mat),x,y,z)
   mesh.rotation.x=Math.PI/2
   return mesh
 }
 function robot(baseX,baseY,pipette){
 const base=add(scene,models[0].clone(),baseX,baseY,.013)
 const shoulder=add(base,models[1].clone(),0,0,.163)
 const upper=add(shoulder,models[2].clone(),0,.138,0)
 const fore=add(upper,models[3].clone(),0,-.131,.425)
 const wrist=add(fore,models[4].clone(),0,0,.392)
 const roll=add(wrist,models[5].clone(),0,.127,0)
 roll.rotation.z=-Math.PI/2
 const tool=add(roll,models[6].clone(),0,0,.1)
 const grip=add(tool,new T.Group(),0,.1,0)
 // Rotate the fixture into the horizontal plane. The flange's +Y axis points down.
 // Fixture X maps to local Z, Y to -X, Z to -Y.
 grip.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(
   new T.Vector3(0,0,1),new T.Vector3(-1,0,0),new T.Vector3(0,-1,0)))
 cyl(grip,steel,0,0,-.006,.038,.012)
 cyl(grip,black,0,0,-.019,.036,.016)
 const jaws=[]
 if(!pipette){
 box(grip,graphite,0,0,-.052,.066,.136,.053,.008)
 box(grip,steel,0,0,-.082,.064,.131,.008)
 box(grip,black,0,0,-.087,.041,.127,.006)
 box(grip,black,0,-.068,-.05,.046,.003,.026)
 box(grip,blue,0,-.070,-.05,.028,.001,.004)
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
 }else{
  cyl(grip,porcelain,0,0,-.063,.028,.077)
  cyl(grip,blue,0,0,-.085,.029,.012)
  cyl(grip,steel,0,0,-.11,.015,.024)
  const tip=add(grip,new T.Mesh(new T.ConeGeometry(.008,.048,32),steel),0,0,-.146)
  tip.rotation.x=-Math.PI/2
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
 return positionTool
 }
 const positionTool=robot(.585,.112,false)
 const positionPipette=robot(-.585,.112,true)
 // Machined deck with a moving reader carriage.
 const A=new T.Vector3(-.036,-.177,.078),B=new T.Vector3(.306,-.133,.078)
 const floor=add(scene,new T.Mesh(new T.PlaneGeometry(40,40),material(0xb3bece,.05,.8)),0,0,-.089)
 floor.castShadow=false
 box(scene,graphite,0,0,-.055,1.754,.796,.063,.021)
 box(scene,aluminum,0,0,-.029,1.762,.805,.014,.006)
 box(scene,white,0,0,-.012,1.77,.81,.024,.012)
 for(const side of [-1,1]){
  const x=side*.585,y=.112
  cyl(scene,graphite,x,y,.005,.113,.01)
  cyl(scene,steel,x,y,.011,.106,.006)
  for(let i=0;i<8;i++)cyl(scene,black,x+.09*Math.sin(i*tau/8),y+.09*Math.cos(i*tau/8),.015,.004,.003)
  for(let i=0;i<9;i++)for(let j=0;j<5;j++)cyl(scene,aluminum,side*(.476+.041*i),-.313+.043*j,.0003,.004,.0006)
 }
 const rack=add(scene,new T.Group(),-.342,-.159,0)
 box(rack,graphite,0,0,.025,.18,.157,.05,.008)
 box(rack,white,0,0,.056,.167,.14,.017)
 for(let i=0;i<7;i++)for(let j=0;j<5;j++){
  cyl(rack,steel,.019*(i-3),.022*(j-2),.081,.008,.037)
  cyl(rack,blue,.019*(i-3),.022*(j-2),.102,.009,.009)
 }
 box(scene,white,-.205,.187,.073,.31,.224,.146,.017)
 box(scene,graphite,-.205,.074,.071,.276,.006,.089,.006)
 box(scene,steel,-.205,.068,.067,.233,.012,.031)
 box(scene,blue,-.205,.062,.067,.125,.003,.005)
 for(let i=0;i<22;i++)box(scene,aluminum,-.311+i*.01,.2,.146,.003,.104,.001)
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
 const led=material(0x47e7c6)
 box(reader,led,-.069,.1,.186,.022,.002,.006)
 for(let i=0;i<14;i++)box(reader,graphite,.129,.158+i*.008,.181,.0015,.003,.022)
 const tray=add(reader,new T.Group())
 nest(tray)
 const plate=add(scene,new T.Group())
 box(plate,porcelain,0,0,0,.128,.086,.016,.002)
 box(plate,white,0,0,-.006,.129,.086,.003,.001)
 const wells=new T.InstancedMesh(new T.CylinderGeometry(.00375,.00375,.0011,18),porcelain,96)
 const matrix=new T.Matrix4().makeRotationX(Math.PI/2)
 for(let i=0;i<96;i++){
   wells.setMatrixAt(i,matrix.setPosition((i%12-5.5)*.009,(Math.floor(i/12)-3.5)*.009,.0081))
   const col=i%12,row=Math.floor(i/12)
   const dye=[0xcddae0,0xcbab24,0xddc748,0xddd064,0xe8e08e,0xeae4a0,0xf0ebbd]
   wells.setColorAt(i,new T.Color(row>=6&&col<=6?dye[col]:i===60?dye[0]:0xbfc6cc))
 }
 plate.add(wells)
 // A feathered contact shadow keeps the paper background uninterrupted.
 const texture=document.createElement('canvas')
 texture.width=texture.height=512
 const ctx=texture.getContext('2d')
 ctx.filter='blur(22px)';ctx.fillStyle='#372c1e';ctx.fillRect(49,48,414,416)
 const tex=new T.CanvasTexture(texture)
 function contact(x,y,w,h){
  const patch=add(scene,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,opacity:.4,transparent:true,depthWrite:false,color:0x223652})),x,y,.00016)
  patch.castShadow=patch.receiveShadow=false
 }
 contact(A.x,A.y,.255,.21)
 contact(B.x,B.y+.114,.338,.527)
 contact(-.205,.187,.404,.29)
 contact(-.342,-.159,.238,.208)
 const shadow=add(scene,new T.Mesh(new T.PlaneGeometry(2.17,1.04),new T.MeshBasicMaterial({map:tex,opacity:.52,transparent:true,depthWrite:false})), -.012,.021,-.088)
 shadow.castShadow=shadow.receiveShadow=false
 const ramp=(t,a,b)=>{
  const v=T.MathUtils.clamp((t-a)/(b-a),0,1)
  return v**3*(10+v*(-15+6*v))
 }
 const toolPoint=new T.Vector3()
 const duration=22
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
 const pip=new T.Vector3()
 const droplet=add(scene,new T.Mesh(new T.SphereGeometry(.0031,24,16),amber))
 // Five seconds of pipette motion, followed by a transfer, scan and return.
 function animate(t){
  const r=(a,b)=>ramp(t,a,b)
  const approach=r(0,1.85)-r(3.7,5.25)
  const dip=r(1.6,2.35)-r(3,3.82)
  pip.set(-.286+.2545*approach,-.056-.0985*approach,.232-.093*approach-.041*dip)
  positionPipette(pip.x,pip.y,pip.z,0)
  wells.setColorAt(78,new T.Color(0xf7f8fb).lerp(new T.Color(0xf0ebbd),r(2.74,2.92)))
  wells.instanceColor.needsUpdate=true
  droplet.position.copy(pip)
  droplet.position.z-=.002+.011*r(2.5,2.84)
  droplet.scale.setScalar(r(2.24,2.52)-r(2.8,2.91))
  const p=Math.max(0,Math.min(t-4.5,duration-t))
  const f=(a,b)=>ramp(p,a,b)
  const slide=.205*f(6.55,7.95)
  tray.position.y=slide
  const scanning=p>=7.92
  const fraction=r(12.44,14.05)
  optics.position.x=-.052+fraction*.104
  glow.intensity=.024*f(7.9,8.14)
  slit.emissive.setHex(scanning?0x78cfff:0)
  led.emissive.setHex(scanning?0xcef277:0x143525)
  indicators.forEach((lamp,i)=>lamp.emissive.setHex(scanning&&i<=fraction*12?0x80dfff:0))
  const transfer=f(2.45,4.22)
  toolPoint.lerpVectors(A,B,transfer)
  toolPoint.z+=.14*(1-f(0,1.16))+.168*(f(1.58,2.6)-f(4.1,5.18))+.146*f(5.64,6.57)
  toolPoint.x+=.113*f(6.15,7.45)+.237*(1-r(3.9,5.18)+r(20.86,22))
  toolPoint.y-=.088*f(6.15,7.45)
  positionTool(toolPoint.x,toolPoint.y,toolPoint.z,.014*(1-f(1.18,1.55)+f(5.21,5.59)))
  if(p<1.58)plate.position.copy(A)
  else if(p<5.18)plate.position.copy(toolPoint)
  else {plate.position.copy(B);plate.position.y+=slide}
 }
 const center=new T.Vector3()
 function shot(t,angle,elevation,scale,x,y,z){
  const aspect=canvas.width/canvas.height
  const size=scale*Math.max(1,2/aspect)
  center.set(x,y,z)
  Object.assign(camera,{left:-size*aspect,right:size*aspect,top:size,bottom:-size})
  camera.position.set(4*Math.sin(angle),-4*Math.cos(angle),4*Math.tan(elevation)).add(center)
  camera.lookAt(center)
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  // The buttons remain in fixed columns, even when two targets overlap.
  targets[0].copy(pip).z+=.062
  targets[1].copy(plate.position)
  targets[2].set(.306,.05,.21)
  targets.forEach((point,i)=>{
    point.project(camera)
    const x=(1+point.x)*width/2,y=(1-point.y)*height/2
    const end=width*(i+0.5)/3
    leaders[i].setAttribute('d',`M${x} ${y} L${end} ${height} v12`)
    dots[i].setAttribute('cx',x)
    dots[i].setAttribute('cy',y)
  })
 }
 function film(t){
  animate(t)
  const view=(...args)=>shot(t,...args)
  if(t<1.92)view(-.23+.09*t,.37,.488-.013*t,0,0,.308)
  else if(t<3.5)view(-.28+.135*(t-2),.24,.046-(t-2)*.002,A.x,A.y+.018,.105)
  else if(t<5.34)view(.26-.075*(t-3.5),.43,.445,0,0,.278)
  else if(t<7.46)view(.36-.12*(t-5.34),.36,.129,A.x,A.y,.139+.113*ramp(t,6.1,7.38))
  else if(t<10.42)view(-.42+.135*(t-7.46),.48,.197,plate.position.x,plate.position.y,.166+.08*ramp(9.9-t,0,1.2))
  else if(t<12.12)view(.07,.72,.24,.284,-.036,.099)
  else if(t<14.66)view(-.13+.09*(t-12.12),.17,.095,.306,.022,.118)
  else if(t<17.53)view(.39-.08*(t-14.66),.56,.302,.307,-.046,.209)
  else if(t<20.2)view(.005,.78-.12*(t-17.53),.246,.099,-.131,.175)
  else view(-.23+.09*(t-22),.37,.488-.013*(t-22),0,0,.308)
 }
 const markers=stage.querySelector('#markers')
 markers.setAttribute('role','group')
 markers.setAttribute('aria-label','Inspect an instrument')
 const pins=[...markers.querySelectorAll('button')]
 const targets=pins.map(()=>new T.Vector3())
 const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg')
 overlay.setAttribute('aria-hidden','true')
 overlay.innerHTML=pins.map(()=>'<g><path/><circle r="4"/></g>').join('')
 markers.append(overlay)
 const leaders=overlay.querySelectorAll('path'),dots=overlay.querySelectorAll('circle')
 let width,height
 let angle=-.18,elevation=.38,time=0,drag
 function draw(){
  animate(time)
  shot(time,angle,elevation,.53,0,0,.298)
 }
 function resize(){
  width=canvas.clientWidth
  height=canvas.clientHeight
  overlay.setAttribute('height',height+12)
  overlay.style.top=-height+'px'
  renderer.setSize(width,height,false)
  draw()
 }
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,angle,elevation];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!drag)return
  angle=drag[2]+(drag[0]-e.clientX)*.006
  elevation=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.005,.1,1.32)
  draw()
 }
 canvas.onlostpointercapture=()=>drag=null
 canvas.onkeydown=e=>{
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();elevation=T.MathUtils.clamp(elevation+(e.key==='ArrowUp'?.1:-.1),.1,1.32);draw()}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();angle+=e.key==='ArrowRight'?.15:-.15;draw()}
 }
 new ResizeObserver(()=>{if(!canvas.hidden)resize()}).observe(canvas)
 return {
   show(t){time=t; resize()},
   frame(t){time=t;draw()}
 }
}

window.renderLab=renderLab
