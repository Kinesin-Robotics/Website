import "./hero.js"
const stage=document.querySelector('.stage'), canvas=stage.querySelector('canvas')
const menu=document.querySelector('#menu'), links=document.querySelector('#links')
function menuOpen(open){
 menu.setAttribute('aria-expanded',String(open))
 links.classList.toggle('open',open)
}
menu.onclick=()=>menuOpen(!links.classList.contains('open'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))menuOpen(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  stage.classList.remove('big')
  if(links.classList.contains('open')){menuOpen(false);menu.focus()}
 }
})
const advance=document.querySelector('#advance')
advance.onclick=()=>selectView(activeView+1)
const data=JSON.parse(document.getElementById('states').textContent)
const avg=point=>point.values.reduce((a,b)=>a+b,0)/point.values.length
const signal=data.map(point=>avg(point)-avg(data[0]))
const format=v=>Math.round(v).toLocaleString('en-US')
let indexPair=6
const graph=document.querySelector('#graph')
function chart(){
 const x=v=>66+v*82,y=v=>209-v*.00147
 let marks='<g fill="#536178" font-size="13"><text x="65" y="15">RFU</text>'
 for(let i=0;i<=4;i++){
  const h=y(i*30000)
  marks+='<path stroke="#d6dce3" d="M66 '+h+'H476"/><text x="54" y="'+(h+4)+'" text-anchor="end">'+(i?i*30+'k':0)+'</text>'
 }
 for(let i=0;i<=5;i++)marks+='<text text-anchor="middle" x="'+x(i)+'" y="230">'+i+'</text>'
 marks+='<text x="271" y="255" text-anchor="middle">Fluorescein (µM)</text></g>'
 marks+='<polyline stroke="#325aaa" stroke-width="2.5" fill="none" points="'+data.map((p,i)=>x(p.x)+','+y(signal[i])).join(' ')+'"/>'
 data.forEach((p,i)=>{
  const active=i===indexPair||i===indexPair-1
  if(active)marks+='<circle cx="'+x(p.x)+'" cy="'+y(signal[i])+'" r="10" fill="#355bcf30"/>'
  marks+='<circle cx="'+x(p.x)+'" cy="'+y(signal[i])+'" r="'+(active?5:3.5)+'" stroke="#fff" fill="#224591"><title>'+p.x+' µM · '+format(signal[i])+' RFU</title></circle>'
 })
 graph.innerHTML=marks
 const i=indexPair
 document.querySelector('#pair').textContent=data[i-1].x+' → '+data[i].x+' µM'
 document.querySelector('#signal').textContent=format(signal[i-1])+' → '+format(signal[i])+' RFU · '+(signal[i]/signal[i-1]).toFixed(2)+'×'
 document.querySelector('#decrease').disabled=i===2
 document.querySelector('#increase').disabled=i===6
}
document.querySelector('#decrease').onclick=()=>{indexPair--;chart()}
document.querySelector('#increase').onclick=()=>{indexPair++;chart()}
chart()
const rows=data.flatMap(point=>point.wells.map((well,i)=>[well,point.x,point.values[i],(point.values[i]-avg(data[0])).toFixed(2)].join(',')))
document.querySelector('#download').href='data:text/csv;charset=utf-8,'+encodeURIComponent(['well,fluorescein_uM,simulated_RFU,blank_corrected_RFU',...rows].join('\r\n'))

const screens=[...document.querySelectorAll('.pictures img')]
const viewButtons=[...document.querySelectorAll('.views button')]
const descriptions=document.querySelectorAll('.gallery-text p')
const preview=document.querySelector('#preview')
let activeView=0
function selectView(i){
 activeView=(i+screens.length)%screens.length
 advance.textContent=activeView===screens.length-1?"Back to plan ↺":"Next step →"
 viewButtons.forEach((btn,j)=>{
  btn.setAttribute('aria-pressed',String(j===activeView))
  screens[j].hidden=descriptions[j].hidden=j!==activeView
 })
 if(preview.open){
  const zoom=preview.querySelector('img')
  zoom.src=screens[activeView].src
  zoom.alt=screens[activeView].alt
  preview.querySelector('strong').textContent=viewButtons[activeView].lastChild.textContent
  preview.querySelector('.scroll-shot').scrollTo(0,0)
 }
}
viewButtons.forEach((btn,i)=>btn.onclick=()=>selectView(i))
document.querySelector('#enlarge').onclick=document.querySelector('#expand-shot').onclick=()=>{
 preview.showModal()
 selectView(activeView)
}
document.querySelector('#close').onclick=()=>preview.close()
document.querySelector('#prev').onclick=()=>selectView(activeView-1)
document.querySelector('#next').onclick=()=>selectView(activeView+1)
preview.onkeydown=e=>{
 if(e.target.matches(".scroll-shot"))return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault()
  selectView(activeView+(e.key==='ArrowRight'?1:-1))
 }
}
preview.onclick=e=>{if(e.target===preview)preview.close()}
const video=stage.querySelector('video')
const toggle=stage.querySelector('#play')
const mode=stage.querySelector('#mode')
const seek=stage.querySelector('input')
const chapters=[...document.querySelectorAll('[data-time]')]
const clock=stage.querySelector('output')
let model,live=false,playing=false
let visible=false,frameId,previous=0,simTime=0
const readTime=()=>live?simTime:video.currentTime
const markers=document.querySelector('#markers')
const narration=document.querySelector('#narration')
const parts=['The pipette arm handles liquids at the bench.','The plate carries samples between stations.','The reader measures light from the plate.']
let selected=-1
function selectPart(i){
 selected=i
 markers.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
}
markers.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
 playing=false
 selectPart(selected===i?-1:i)
 refresh()
})
function display(t){
 const cue=live&&selected>=0?parts[selected]:live&&t>=14.67?'The arm returns the plate to the bench.':
  t<3.5?'A pipette arm works alongside a second arm that moves plates.':
  t<6.88?'The second arm grips the plate for transfer.':
  t<10.42?'The arm carries the plate to the reader.':
  t<14.67?'The virtual reader measures the light from each well.':
  'The simulated signal rises 1.77× as the dye concentration doubles from 2.5 to 5 µM.'
 if(narration.textContent!==cue)narration.textContent=cue
 seek.value=t
 const seconds=String(Math.floor(t)).padStart(2,'0')
 const stamp='0:'+seconds+' / 0:22'
const index=chapters.findLastIndex(b=>t>=Number(b.dataset.time))
 if(clock.textContent===stamp&&chapters[index]?.getAttribute('aria-pressed')==='true')return
 clock.textContent=stamp
 seek.setAttribute('aria-valuetext',seconds+' seconds, '+chapters[index].textContent)
 chapters.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
}
function step(now){
 if(!playing||!visible)return
 if(live&&now-previous>1000/48){
   simTime=Math.min(22,simTime+Math.min(now-previous,100)/1000)
   previous=now
   model.frame(simTime)
   if(simTime>=22){playing=false;refresh();return}
 }
 display(readTime())
 frameId=requestAnimationFrame(step)
}
function refresh(){
 if(playing)stage.classList.add("started")
 if(playing&&selected>=0)selectPart(-1)
 cancelAnimationFrame(frameId)
 if(playing&&visible&&!live)video.play().catch(err=>{
   if(err.name!=='AbortError'){playing=false;refresh()}
 })
 else video.pause()
 toggle.setAttribute('aria-label',playing?'Pause simulation':readTime()>=21.99?'Replay simulation':'Play simulation')
 toggle.classList.toggle('stopped',!playing)
 display(readTime())
 if(playing&&visible){previous=performance.now();frameId=requestAnimationFrame(step)}
}
function jump(t){
 if(live){simTime=t;model.frame(t)}
 else video.currentTime=t
 display(t)
}
video.onerror=()=>{playing=false;refresh();narration.textContent='Video unavailable. Explore the 3D simulation or read the case study below.'}
// The opening GOP has a keyframe for each frame. Coalesce requests while the
// decoder is busy, and give manual video / 3D controls priority over scrolling.
let guided=false,requested=0
function takeControl(){guided=false}
for(const type of ['pointerdown','keydown','click','input'])stage.addEventListener(type,takeControl,true)
function seekOpening(){
 if(!guided||playing||video.seeking||video.readyState<1)return
 if(Math.abs(video.currentTime-requested)>.01)video.currentTime=requested
 display(requested)
}
video.addEventListener('loadedmetadata',seekOpening)
video.addEventListener('seeked',seekOpening)
stage.addEventListener('approach',({detail:p})=>{
 if(live||(!guided&&(playing||stage.classList.contains('started'))))return
 if(!guided){
  guided=true
  if(!video.readyState)video.preload='auto'
 }
 if(playing){playing=false;refresh()}
 // Accelerate gently out of the matched shot, then hand off at normal speed.
 const t=Math.max(0,Math.min(1,(p-.901)/.098))
 requested=Math.round(28*t*t*(2-t))/24
 seekOpening()
})
stage.addEventListener('enterbench',()=>{
 if(live||playing||!guided)return
 requested=28/24
 seekOpening()
 playing=true
 refresh()
})
stage.addEventListener('leavebench',()=>{
 if(!guided)return
 guided=false
 playing=false
 jump(0)
 stage.classList.remove('started')
 refresh()
})
video.onended=()=>{if(!live){playing=false;refresh()}}
function revealFilm(){
 const area=stage.getBoundingClientRect()
 if(area.bottom<area.height*.55||area.top>innerHeight-area.height*.45)
  stage.scrollIntoView({block:'center'})
}
toggle.onclick=()=>{
 if(!playing)revealFilm()
 if(readTime()>=21.99)jump(0)
 playing=!playing
 refresh()
}
video.onclick=toggle.onclick
document.querySelector('#start-film').onclick=()=>{
 toggle.onclick()
 toggle.focus({preventScroll:true})
}
seek.oninput=()=>{selectPart(-1);playing=false;jump(+seek.value);refresh()}
chapters.forEach(b=>b.onclick=()=>{
 revealFilm()
 selectPart(-1)
 jump(Number(b.dataset.time))
 playing=true
 refresh()
})
mode.onclick=async()=>{
 stage.classList.add("started")
 if(!model){
   mode.disabled=true
   mode.textContent='Loading…'
   try{
     if(!window.renderLab)await new Promise((resolve,reject)=>{
       const script=document.createElement('script')
       script.src=document.querySelector('#model-src').content.textContent.trim()
       script.onload=resolve
       script.onerror=reject
       document.head.append(script)
     })
     model=await window.renderLab()
   }
   catch(e){console.error(e);mode.textContent='Retry 3D';mode.disabled=false;narration.textContent='3D requires WebGL. You can still watch the film.';return}
   mode.disabled=false
 }
 const t=readTime()
 live=!live
 canvas.hidden=!live
 video.hidden=live
 mode.textContent=live?'Watch film':'Explore in 3D'
 markers.hidden=!live
 selectPart(-1)
 if(live)playing=false
 stage.querySelector('.caption').lastChild.textContent=live?'3D simulation · Drag to rotate':'Workcell simulation'
 chapters[3].textContent=live?'Return':'Result'
 stage.classList.toggle('interactive',live)
 if(live){simTime=t;model.show(t);canvas.focus({preventScroll:true})}
 else video.currentTime=t
 refresh()
}
document.querySelector('#expand').onclick=async()=>{
 if(document.fullscreenElement)return document.exitFullscreen()
 if(stage.classList.contains('big')){stage.classList.remove('big');return}
 if(stage.requestFullscreen){
   try{await stage.requestFullscreen();return}catch{/* Try the native video player below. */}
 }
 if(!live&&video.webkitEnterFullscreen)video.webkitEnterFullscreen()
 else stage.classList.add('big')
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()},{threshold:.18}).observe(stage)
refresh()
document.querySelectorAll('[data-jump]').forEach(link=>link.onclick=()=>{
 takeControl()
 if(live)mode.click()
 jump(Number(link.dataset.jump));playing=true;refresh()
})

const cycle=[...document.querySelectorAll('.principles details')]
const dots=document.querySelectorAll('.nodes circle')
function updateCycle(current){
 cycle.forEach((item,i)=>{
   if(item!==current)item.open=false
   dots[i].classList.toggle('current',item===current)
 })
}
cycle.forEach(item=>item.ontoggle=()=>{if(item.open)updateCycle(item)})
updateCycle(cycle[0])
const example=document.querySelector('#example')
function showExample(){
 if(!location.hash)return
 const target=document.getElementById(location.hash.slice(1))
 if(target&&example.contains(target)){
   example.open=true
   target.scrollIntoView()
 }
}
window.addEventListener('hashchange',showExample)
showExample()
document.querySelector('header').onfocusout=e=>{
 if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))menuOpen(false)
}

// Distinct projected line studies for each research theme.
const paper=document.querySelector('.research-index canvas')
const ink=paper.getContext('2d')
const tau=2*Math.PI
function study(theme,phase){
 const {sin,cos}=Math
 ink.clearRect(0,0,680,680)
 ink.save()
 ink.translate(340,340)
 ink.rotate(-.34+phase*.28)
 for(let i=0;i<64;i++){
  const a=i*tau/64
  ink.beginPath()
  for(let j=0;j<=180;j++){
   const b=tau*j/180
   const ring=174+85*cos(b)
   let x,y,z
   switch(theme){
    case 1:
     x=ring*cos(a);y=ring*sin(a);z=86*sin(b)+67*cos(3*a)
     break
    case 2:
     x=260*sin(b)*cos(a*.48);y=230*cos(b);z=260*sin(b)*sin(a*.48)+38*sin(b*5+a)
     break
    case 3:
     x=(180+80*cos(a))*cos(b);y=(180+80*cos(a))*sin(b);z=130*sin(a)+44*sin(b*3+a)
     break
    case 4:
     x=(170+78*sin(3*b+a))*cos(2*b);y=(170+78*sin(3*b+a))*sin(2*b);z=112*cos(3*b+a)
     break
    default:
     x=(176+92*cos(b))*cos(a);y=(176+92*cos(b))*sin(a);z=92*sin(b)+78*sin(a*2)
   }
   ink.lineTo(x,.76*y+.64*z)
  }
  ink.lineWidth=i%8===0?2:1.25
  ink.strokeStyle=i%8===0?'#396d45':'#185a49a6'
  ink.stroke()
 }
 ink.restore()
}
let studyId=0,studyFrame
function drawStudy(index){
 if(index===studyId||!paper.offsetWidth)return
 studyId=index
 cancelAnimationFrame(studyFrame)
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return study(index,0)
 const start=performance.now()
 function draw(now){
  const t=Math.min(1,(now-start)/450)
  study(index,(1-t)**3)
  if(t<1)studyFrame=requestAnimationFrame(draw)
 }
 studyFrame=requestAnimationFrame(draw)
}
study(0,0)
document.querySelectorAll('#research details').forEach((item,i)=>{
 const title=item.querySelector('summary')
 title.addEventListener('pointerenter',()=>drawStudy(i))
 title.addEventListener('focus',()=>drawStudy(i))
 item.addEventListener('toggle',()=>{if(item.open)drawStudy(i)})
})
const arrival=new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  entry.target.classList.add('arrived')
  arrival.unobserve(entry.target)
 }
},{rootMargin:'0px 0px -8% 0px'})
document.querySelectorAll('.bench,#vision .row,.loop,#company h3,#partner h2').forEach(el=>arrival.observe(el))
