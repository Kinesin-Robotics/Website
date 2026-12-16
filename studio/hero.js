// A meridian surface for the drop and a polar sample grid for its wave field.
// Project all points in the same coordinate system so the two stay registered.
const panel=document.querySelector('.intro')
const surface=panel.querySelector('canvas')
const motion=panel.querySelector('#motion')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const context=surface.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true})
const journey=panel.closest('.journey')
function fallback(){
 journey.classList.remove('morph')
 surface.classList.remove('drawn')
 surface.classList.add('fallback')
 motion.hidden=true
}
try{
 if(context) mount(context)
 else fallback()
}catch(error){
 console.warn('Using static artwork',error)
 fallback()
}

function mount(gl){
 const program=gl.createProgram()
 function compile(type,source){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,'#version 300 es\n'+source)
  gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
  gl.deleteShader(shader)
 }
 compile(gl.VERTEX_SHADER,`
 precision highp float;
 in vec4 seed,arm;
 uniform float progress;
 uniform vec3 frame;
 uniform vec2 screen,origin,pointer;
 uniform float size,time,pixel;
 out vec4 light;
 const float tau=6.2831853;
 void main(){
   float a=seed.x, b=seed.y, n=seed.z;
   vec3 p;
   float dotSize=1.4;
   vec3 mint=vec3(.49,.97,.74),gold=vec3(.88,1.,.47);
   if(seed.w==0.){
     // Rounded lower hemisphere narrowing into the neck under surface tension.
     float t=a*3.141593;
     float y=-.50+.345*cos(t)-.165*pow(a,6.);
     float r=.32*sin(t)*(1.-.975*a*a);
     float phi=b*tau+time*.105+1.1*a+.07*sin(time+13.*a);
     float drift=sin(time*.94)*.012;
     float dx=.026*sin(time*.68)+pointer.x*.048;
     y+=drift*(1.-a);
     r*=1.-drift+.013*cos(13.*a-time);
     vec3 v=vec3(cos(phi),0.,sin(phi));
     p=vec3(dx,y,pointer.y*.06)+v*r;
     float edge=pow(1.-abs(v.z),2.4);
     float focus=pow(max(0.,cos(phi+2.45-.55*a)),35.)*smoothstep(.1,.35,a);
     float glint=pow(max(0.,cos(phi-.54)),15.);
     float lum=(.095+edge*.49+focus*.31+glint*.21+.15*pow(1.-a,4.))*(.4+n);
     float fleck=pow(n,40.)*.42;
     lum+=fleck;
     dotSize+=n*.8+fleck*3.;
     light=vec4(mix(mint,gold,clamp(.68+v.x*.38-.42*a,0.,1.)),lum);
   }else if(seed.w==1.){
     float r=a;
     float theta=b*tau;
     float z=r*sin(theta);
     float x=r*cos(theta);
     float phase=23.*r-1.9*time;
     float height=.054*sin(phase)*exp(-1.12*r)+.009*cos(38.*r-time)*exp(-2.*r);
     height+=smoothstep(.35,1.6,r)*(.06*sin(x*4.+time*.45+z*3.)+.038*cos(6.*z-time*.5));
     float q=length(vec2(x,z)-pointer*.52);
     height+=.028*cos(q*14.-time*1.5)*exp(-q*3.);
     p=vec3(x,height,z);
     float beam=exp(-abs(x)*6.);
     float glow=.21+.67*pow(.5+.5*sin(phase),4.)+.48*beam;
     glow*=smoothstep(-1.4,-.1,z)*(1.-smoothstep(1.45,2.85,r));
     dotSize=(1.25+n*.65)*clamp(1.+z*.38,.45,1.75);
     light=vec4(mix(mint,gold,beam*.84),glow*(.28+n)*smoothstep(.035,.23,r));
   }else{
     p=vec3((a-.5)*3.35,-1.28+1.6*b+.054*sin(time*.27+n*72.),sin(n*762.));
     p.x+=.035*cos(time*.46+n*120.)+pointer.x*.06;
     dotSize=.9+pow(n,7.)*2.;
     light=vec4(mix(mint,gold,n),(.09+.36*n)*(.68+.32*sin(time+a*338.)));
   }
   float lens=1./(1.-.16*p.z);
   vec2 projected=vec2(p.x,p.y+.245*p.z)*lens;
   vec2 pos=origin+size*projected;
   float sweep=.145*(1.-a)+.028*n;
   float shape=smoothstep(.022+sweep,.335+sweep,progress);
   float pull=smoothstep(.40,.62,progress);
   if(progress>0. && seed.w==0.){
     // Orbit the sampled arm, ending at the Blender overview camera.
     float yaw=mix(-.84,-.23,smoothstep(.26,.622,progress));
     float elevation=mix(.18,.37,pull);
     vec3 local=arm.xyz-vec3(-.429,.14,.35);
     float c=cos(yaw),s=sin(yaw);
     vec3 axis=vec3(c,s,0.);
     vec3 eye=vec3(s*cos(elevation),-c*cos(elevation),sin(elevation));
     vec3 up=cross(eye,axis);
     vec3 world=arm.xyz-vec3(0.,0.,.286);
     float distanceToLens=4.*.488*76./36.*1.08;
     float focal=frame.z*76./36.;
     vec2 film=frame.xy+vec2(dot(world,axis),-dot(world,up))*focal/(distanceToLens-dot(world,eye));
     float scale=min(screen.x*1.19,screen.y*1.09);
     vec2 closeup=screen*vec2(.5,.52)+vec2(dot(local,axis),-dot(local,up))*scale;
     vec2 goal=mix(closeup,film,pull);
     float swirl=sin(shape*3.141593);
     vec2 flow=vec2(cos(b*tau+shape*3.),sin(b*tau+shape*3.));
     pos=mix(pos,goal,shape)+flow*size*swirl*(.025+n*.048);
     float strength=abs(arm.w)*(.94+n*.91);
     vec3 metal=mix(mint,gold,.5+.48*sin(arm.z*6.+time*.6));
     light=mix(light,vec4(arm.w<0.?mint*.46:metal,strength),shape);
     light.a*=1.+1.35*swirl;
     dotSize=mix(dotSize,1.95+n*.75,shape);
     // A soft travelling edge turns each point into the corresponding metal surface.
     float edgeTime=.575+.086*(1.-arm.z)+.028*n;
     light*=(1.-smoothstep(edgeTime,edgeTime+.095,progress))*(1.-.22*pull);
   }else if(seed.w!=0.){
     light*=1.-smoothstep(.12,.69,progress);
   }
   gl_Position=vec4(pos/screen*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
   gl_PointSize=max(1.,dotSize*pixel);
 }`)
 compile(gl.FRAGMENT_SHADER,`
 precision mediump float;
 in vec4 light;
 out vec4 color;
 void main(){
   vec2 u=gl_PointCoord*2.-1.;
   float k=max(0.,1.-dot(u,u));
   color=vec4(light.rgb,1.)*k*light.a;
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const uniforms={}
 for(const name of ['screen','origin','pointer','size','time','pixel','progress','frame'])uniforms[name]=gl.getUniformLocation(program,name)
 let state=4738
 function rand(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
 const points=[]
 for(let i=1;i<184;i++){
  const u=i/184
  const count=Math.ceil(340*Math.sin(u*Math.PI)*(1-.76*u*u)+4)
  for(let j=0;j<count;j++)points.push(u+.001*rand(),(j+.15*rand())/count,rand(),0)
 }
 const dropCount=points.length/4
 for(let i=3;i<208;i++){
  const radius=.009*i+.000016*i*i
  const count=Math.min(820,Math.ceil(390*radius))
  for(let j=0;j<count;j++)points.push(radius,j/count,rand(),1)
 }
 for(let i=0;i<1200;i++)points.push(rand(),rand(),rand(),2)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW)
 const loc=gl.getAttribLocation(program,'seed')
 gl.enableVertexAttribArray(loc)
 gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0)
 gl.enable(gl.BLEND)
 gl.blendFunc(gl.ONE,gl.ONE)
 let timer=0,previous=0,elapsed=0,visible=true,paused=reduced.matches
 let x=0,y=0,px=0,py=0
 let progress=0,ready=false
 const stage=document.querySelector('#demo')
 const hold=panel.parentElement
 const resolve=panel.querySelector('.resolve')
 const bench=stage.previousElementSibling
 const credit=stage.nextElementSibling
 const ease=(lo,hi,v)=>{
  const f=Math.max(0,Math.min(1,(v-lo)/(hi-lo)))
  return f*f*(3-2*f)
 }
 // Wheels and keys move the page in coarse steps. The artwork follows the
 // scroll position with a short exponential ease, one update per frame.
 // The media frame itself stays locked to the real scroll position.
 let shown=0,settling=0,lastFrame=0
 function readScroll(){
  const enabled=ready&&!reduced.matches&&!paused&&!motion.hidden&&innerHeight>=510
  journey.classList.toggle('morph',enabled)
  const travel=journey.offsetHeight-hold.offsetHeight
  const raw=enabled?Math.min(1,Math.max(0,-journey.getBoundingClientRect().top/travel)):0
  return {enabled,travel,raw}
 }
 function sampleScroll(){
  if(!settling)settling=requestAnimationFrame(settle)
 }
 function settle(now){
  settling=0
  const dt=lastFrame?Math.min(.05,(now-lastFrame)/1000):1/60
  lastFrame=now
  const view=readScroll()
  const gap=view.raw-shown
  if(!view.enabled||Math.abs(gap)>.3||Math.abs(gap)<.0003)shown=view.raw
  else shown+=gap*(1-Math.exp(-dt/.09))
  apply(view,shown)
  if(shown!==view.raw)settling=requestAnimationFrame(settle)
  else lastFrame=0
 }
 function apply({enabled,travel,raw},next){
  if(next===progress&&next===1)return
  // Keep the media frame stationary during the reveal, even on a reverse scroll.
  const shift=raw>.36&&raw<1?-travel*(1-raw)*ease(.36,.57,raw):0
  for(const el of [bench,stage,credit])el.style.translate=shift?'0 '+shift+'px':''
  if(next>.39&&next<.97){
   const rect=stage.getBoundingClientRect()
   const box=surface.getBoundingClientRect()
   // Move the projected camera and the frame together. Log interpolation
   // gives the same perceived dolly speed on tall and wide displays.
   const pull=ease(.445,.84,next)
   const close=Math.min(box.width*1.22,box.height*1.15)*2.14
   const width=rect.width*Math.pow(close/rect.width,1-pull)
   const x=(box.width*.5+.209*width)*(1-pull)+(rect.left+rect.width/2-box.left)*pull
   const y=(box.height*.51+.033*width)*(1-pull)+(rect.top+rect.width/4-box.top)*pull
   gl.uniform3f(uniforms.frame,x,y,width)
   resolve.style.transform='translate3d('+(x-width/2)+'px,'+(y-width/4)+'px,0) scale('+width/1440+')'
   resolve.style.setProperty('--metal',ease(.562,.705,next))
   resolve.style.setProperty('--radius',(-31+140*ease(.6,.84,next))+'%')
   // Bring the bench up from shadow instead of cutting to full brightness.
   resolve.style.setProperty('--light',.3+.7*ease(.62,.86,next))
   // Cross-fade to the real player only once the frame sits exactly on it.
   resolve.style.opacity=1-ease(.9,.965,next)
   resolve.style.visibility='visible'
  }else resolve.style.visibility='hidden'
  const chrome=ease(.93,.995,next)
  stage.style.setProperty('--chrome',enabled?chrome:1)
  // Let the film own the timeline only after the scroll-driven approach.
  if(enabled&&next>.39&&next<.999){
   stage.dispatchEvent(new CustomEvent('approach',{detail:next}))
  }
  const copy=1-ease(0,.22,next)
  journey.style.setProperty('--copy',copy)
  journey.style.setProperty('--rise',(-52*(1-copy))+'px')
  journey.style.setProperty('--hero-visibility',copy<.01?'hidden':'visible')
  journey.style.setProperty('--back',1-ease(.86,.95,next))
  journey.style.setProperty('--glow',1-ease(.08,.50,next))
  journey.style.setProperty('--unmask',ease(.025,.34,next))
  journey.classList.toggle('released',next>=.985)
  const before=progress
  progress=next
  if(next!==before||next>0&&next<.79)paint()
  if(next>=.999&&before<.999&&before>.39)stage.dispatchEvent(new Event('enterbench'))
  if(next<=.39&&before>.39)stage.dispatchEvent(new Event('leavebench'))
  if((before>=.79)!==(next>=.79))sync()
 }
 function paint(){
   gl.uniform1f(uniforms.progress,progress)
   gl.uniform1f(uniforms.time,elapsed)
   gl.uniform2f(uniforms.pointer,x,y)
   gl.clear(gl.COLOR_BUFFER_BIT)
   if(progress<.79)gl.drawArrays(gl.POINTS,0,progress>=.69?dropCount:points.length/4)
 }
 function resize(){
  const w=surface.clientWidth,h=surface.clientHeight
  const d=Math.min(2,devicePixelRatio,2200/Math.max(w,h))
  surface.width=Math.round(w*d)
  surface.height=Math.round(h*d)
  gl.viewport(0,0,surface.width,surface.height)
  const mobile=w<=800
  const unit=mobile?Math.max(0,Math.min(w*.83,h*.37,(h-panel.querySelector(".hero-copy").offsetHeight-68)/1.29)):Math.min(w*.48,h*.72)
  gl.uniform2f(uniforms.screen,w,h)
  gl.uniform2f(uniforms.origin,w*(mobile?.51:.751),mobile?h-unit*.28:h*.81)
  gl.uniform1f(uniforms.size,unit)
  gl.uniform1f(uniforms.pixel,d*Math.min(1.35,Math.max(.68,unit/575)))
  paint()
 }
 function tick(now){
  if(now-previous>=(surface.clientWidth>800?15:32)){
   elapsed+=Math.min((now-previous)/1000,.075)
   previous=now
   x+=(px-x)*.07;y+=(py-y)*.07
   paint()
  }
  timer=requestAnimationFrame(tick)
 }
 function sync(){
  cancelAnimationFrame(timer)
  motion.setAttribute('aria-label',paused?'Play artwork':'Pause artwork')
  motion.classList.toggle('still',paused)
  if(!paused&&visible&&!document.hidden&&progress<.79)timer=requestAnimationFrame(tick)
 }
 motion.onclick=()=>{paused=!paused;sampleScroll();sync()}
 reduced.onchange=()=>{paused=reduced.matches;sampleScroll();sync()}
 window.addEventListener('pointermove',e=>{
   const box=surface.getBoundingClientRect()
   px=(e.clientX-box.left)/box.width*2-1
   py=(e.clientY-box.top)/box.height*2-1
 })
 document.addEventListener('pointerleave',()=>{px=py=0})
 document.addEventListener('visibilitychange',sync)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(panel)
 new ResizeObserver(()=>{resize();sampleScroll()}).observe(surface)
 surface.addEventListener('webglcontextlost',()=>{paused=true;sync();sampleScroll();fallback()})
 resize()
 surface.classList.add('drawn')
 async function prepare(){
  const response=await fetch(surface.dataset.arm)
  if(!response.ok)throw Error('Missing arm sample')
  const data=new DataView(await response.arrayBuffer())
  if(data.byteLength!==32768*6)throw Error('Invalid arm sample')
  const targets=new Float32Array(points.length)
  for(let i=0;i<dropCount;i++){
   const j=6*Math.floor(i*32768/dropCount)
   targets.set([data.getInt16(j,true)/32767,data.getInt8(j+2)/240,
    data.getUint16(j+3,true)/65535,data.getInt8(j+5)/195],i*4)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,targets,gl.STATIC_DRAW)
  const attribute=gl.getAttribLocation(program,'arm')
  gl.enableVertexAttribArray(attribute)
  gl.vertexAttribPointer(attribute,4,gl.FLOAT,false,0,0)
  ready=true
  sampleScroll()
  window.addEventListener('scroll',sampleScroll,{passive:true})
  window.addEventListener('resize',sampleScroll)
 }
 prepare().catch(error=>console.warn('Using droplet without scroll transition',error))
 sync()
}
