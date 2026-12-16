(()=>{var U=document.querySelector(".intro"),y=U.querySelector("canvas"),Q=U.querySelector("#motion"),ie=matchMedia("(prefers-reduced-motion: reduce)"),je=y.getContext("webgl2",{alpha:!0,antialias:!1,premultipliedAlpha:!0}),x=U.closest(".journey");function Se(){x.classList.remove("morph"),y.classList.remove("drawn"),y.classList.add("fallback"),Q.hidden=!0}try{je?ct(je):Se()}catch(e){console.warn("Using static artwork",e),Se()}function ct(e){let t=e.createProgram();function r(o,i){let l=e.createShader(o);if(e.shaderSource(l,`#version 300 es
`+i),e.compileShader(l),!e.getShaderParameter(l,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(l));e.attachShader(t,l),e.deleteShader(l)}if(r(e.VERTEX_SHADER,`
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
 }`),r(e.FRAGMENT_SHADER,`
 precision mediump float;
 in vec4 light;
 out vec4 color;
 void main(){
   vec2 u=gl_PointCoord*2.-1.;
   float k=max(0.,1.-dot(u,u));
   color=vec4(light.rgb,1.)*k*light.a;
 }`),e.linkProgram(t),!e.getProgramParameter(t,e.LINK_STATUS))throw Error(e.getProgramInfoLog(t));e.useProgram(t);let s={};for(let o of["screen","origin","pointer","size","time","pixel","progress","frame"])s[o]=e.getUniformLocation(t,o);let c=4738;function a(){return c=Math.imul(1664525,c)+1013904223>>>0,c/4294967296}let p=[];for(let o=1;o<184;o++){let i=o/184,l=Math.ceil(340*Math.sin(i*Math.PI)*(1-.76*i*i)+4);for(let n=0;n<l;n++)p.push(i+.001*a(),(n+.15*a())/l,a(),0)}let f=p.length/4;for(let o=3;o<208;o++){let i=.009*o+16e-6*o*o,l=Math.min(820,Math.ceil(390*i));for(let n=0;n<l;n++)p.push(i,n/l,a(),1)}for(let o=0;o<1200;o++)p.push(a(),a(),a(),2);e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array(p),e.STATIC_DRAW);let G=e.getAttribLocation(t,"seed");e.enableVertexAttribArray(G),e.vertexAttribPointer(G,4,e.FLOAT,!1,0,0),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE);let S=0,k=0,A=0,Pe=!0,L=ie.matches,ye=0,ve=0,ge=0,we=0,P=0,Ie=!1,M=document.querySelector("#demo"),tt=U.parentElement,I=U.querySelector(".resolve"),ot=M.previousElementSibling,rt=M.nextElementSibling,w=(o,i,l)=>{let n=Math.max(0,Math.min(1,(l-o)/(i-o)));return n*n*(3-2*n)},X=0,se=0,ae=0;function nt(){let o=Ie&&!ie.matches&&!L&&!Q.hidden&&innerHeight>=510;x.classList.toggle("morph",o);let i=x.offsetHeight-tt.offsetHeight,l=o?Math.min(1,Math.max(0,-x.getBoundingClientRect().top/i)):0;return{enabled:o,travel:i,raw:l}}function B(){se||(se=requestAnimationFrame(Be))}function Be(o){se=0;let i=ae?Math.min(.05,(o-ae)/1e3):1/60;ae=o;let l=nt(),n=l.raw-X;!l.enabled||Math.abs(n)>.3||Math.abs(n)<3e-4?X=l.raw:X+=n*(1-Math.exp(-i/.09)),st(l,X),X!==l.raw?se=requestAnimationFrame(Be):ae=0}function st({enabled:o,travel:i,raw:l},n){if(n===P&&n===1)return;let b=l>.36&&l<1?-i*(1-l)*w(.36,.57,l):0;for(let F of[ot,M,rt])F.style.translate=b?"0 "+b+"px":"";if(n>.39&&n<.97){let F=M.getBoundingClientRect(),j=y.getBoundingClientRect(),K=w(.445,.84,n),it=Math.min(j.width*1.22,j.height*1.15)*2.14,N=F.width*Math.pow(it/F.width,1-K),Oe=(j.width*.5+.209*N)*(1-K)+(F.left+F.width/2-j.left)*K,De=(j.height*.51+.033*N)*(1-K)+(F.top+F.width/4-j.top)*K;e.uniform3f(s.frame,Oe,De,N),I.style.transform="translate3d("+(Oe-N/2)+"px,"+(De-N/4)+"px,0) scale("+N/1440+")",I.style.setProperty("--metal",w(.562,.705,n)),I.style.setProperty("--radius",-31+140*w(.6,.84,n)+"%"),I.style.setProperty("--light",.3+.7*w(.62,.86,n)),I.style.opacity=1-w(.9,.965,n),I.style.visibility="visible"}else I.style.visibility="hidden";let D=w(.93,.995,n);M.style.setProperty("--chrome",o?D:1),o&&n>.39&&n<.999&&M.dispatchEvent(new CustomEvent("approach",{detail:n}));let xe=1-w(0,.22,n);x.style.setProperty("--copy",xe),x.style.setProperty("--rise",-52*(1-xe)+"px"),x.style.setProperty("--hero-visibility",xe<.01?"hidden":"visible"),x.style.setProperty("--back",1-w(.86,.95,n)),x.style.setProperty("--glow",1-w(.08,.5,n)),x.style.setProperty("--unmask",w(.025,.34,n)),x.classList.toggle("released",n>=.985);let J=P;P=n,(n!==J||n>0&&n<.79)&&be(),n>=.999&&J<.999&&J>.39&&M.dispatchEvent(new Event("enterbench")),n<=.39&&J>.39&&M.dispatchEvent(new Event("leavebench")),J>=.79!=n>=.79&&_()}function be(){e.uniform1f(s.progress,P),e.uniform1f(s.time,A),e.uniform2f(s.pointer,ye,ve),e.clear(e.COLOR_BUFFER_BIT),P<.79&&e.drawArrays(e.POINTS,0,P>=.69?f:p.length/4)}function _e(){let o=y.clientWidth,i=y.clientHeight,l=Math.min(2,devicePixelRatio,2200/Math.max(o,i));y.width=Math.round(o*l),y.height=Math.round(i*l),e.viewport(0,0,y.width,y.height);let n=o<=800,b=n?Math.max(0,Math.min(o*.83,i*.37,(i-U.querySelector(".hero-copy").offsetHeight-68)/1.29)):Math.min(o*.48,i*.72);e.uniform2f(s.screen,o,i),e.uniform2f(s.origin,o*(n?.51:.751),n?i-b*.28:i*.81),e.uniform1f(s.size,b),e.uniform1f(s.pixel,l*Math.min(1.35,Math.max(.68,b/575))),be()}function Ue(o){o-k>=(y.clientWidth>800?15:32)&&(A+=Math.min((o-k)/1e3,.075),k=o,ye+=(ge-ye)*.07,ve+=(we-ve)*.07,be()),S=requestAnimationFrame(Ue)}function _(){cancelAnimationFrame(S),Q.setAttribute("aria-label",L?"Play artwork":"Pause artwork"),Q.classList.toggle("still",L),!L&&Pe&&!document.hidden&&P<.79&&(S=requestAnimationFrame(Ue))}Q.onclick=()=>{L=!L,B(),_()},ie.onchange=()=>{L=ie.matches,B(),_()},window.addEventListener("pointermove",o=>{let i=y.getBoundingClientRect();ge=(o.clientX-i.left)/i.width*2-1,we=(o.clientY-i.top)/i.height*2-1}),document.addEventListener("pointerleave",()=>{ge=we=0}),document.addEventListener("visibilitychange",_),new IntersectionObserver(([o])=>{Pe=o.isIntersecting,_()}).observe(U),new ResizeObserver(()=>{_e(),B()}).observe(y),y.addEventListener("webglcontextlost",()=>{L=!0,_(),B(),Se()}),_e(),y.classList.add("drawn");async function at(){let o=await fetch(y.dataset.arm);if(!o.ok)throw Error("Missing arm sample");let i=new DataView(await o.arrayBuffer());if(i.byteLength!==32768*6)throw Error("Invalid arm sample");let l=new Float32Array(p.length);for(let b=0;b<f;b++){let D=6*Math.floor(b*32768/f);l.set([i.getInt16(D,!0)/32767,i.getInt8(D+2)/240,i.getUint16(D+3,!0)/65535,i.getInt8(D+5)/195],b*4)}e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,l,e.STATIC_DRAW);let n=e.getAttribLocation(t,"arm");e.enableVertexAttribArray(n),e.vertexAttribPointer(n,4,e.FLOAT,!1,0,0),Ie=!0,B(),window.addEventListener("scroll",B,{passive:!0}),window.addEventListener("resize",B)}at().catch(o=>console.warn("Using droplet without scroll transition",o)),_()}var u=document.querySelector(".stage"),Ne=u.querySelector("canvas"),me=document.querySelector("#menu"),Re=document.querySelector("#links");function fe(e){me.setAttribute("aria-expanded",String(e)),Re.classList.toggle("open",e)}me.onclick=()=>fe(!Re.classList.contains("open"));document.addEventListener("click",e=>{me.contains(e.target)||fe(!1)});document.addEventListener("keydown",e=>{e.key==="Escape"&&(u.classList.remove("big"),Re.classList.contains("open")&&(fe(!1),me.focus()))});var Ge=document.querySelector("#advance");Ge.onclick=()=>Y(g+1);var C=JSON.parse(document.getElementById("states").textContent),Ae=e=>e.values.reduce((t,r)=>t+r,0)/e.values.length,R=C.map(e=>Ae(e)-Ae(C[0])),ke=e=>Math.round(e).toLocaleString("en-US"),Z=6,lt=document.querySelector("#graph");function Te(){let e=c=>66+c*82,t=c=>209-c*.00147,r='<g fill="#536178" font-size="13"><text x="65" y="15">RFU</text>';for(let c=0;c<=4;c++){let a=t(c*3e4);r+='<path stroke="#d6dce3" d="M66 '+a+'H476"/><text x="54" y="'+(a+4)+'" text-anchor="end">'+(c?c*30+"k":0)+"</text>"}for(let c=0;c<=5;c++)r+='<text text-anchor="middle" x="'+e(c)+'" y="230">'+c+"</text>";r+='<text x="271" y="255" text-anchor="middle">Fluorescein (\xB5M)</text></g>',r+='<polyline stroke="#325aaa" stroke-width="2.5" fill="none" points="'+C.map((c,a)=>e(c.x)+","+t(R[a])).join(" ")+'"/>',C.forEach((c,a)=>{let p=a===Z||a===Z-1;p&&(r+='<circle cx="'+e(c.x)+'" cy="'+t(R[a])+'" r="10" fill="#355bcf30"/>'),r+='<circle cx="'+e(c.x)+'" cy="'+t(R[a])+'" r="'+(p?5:3.5)+'" stroke="#fff" fill="#224591"><title>'+c.x+" \xB5M \xB7 "+ke(R[a])+" RFU</title></circle>"}),lt.innerHTML=r;let s=Z;document.querySelector("#pair").textContent=C[s-1].x+" \u2192 "+C[s].x+" \xB5M",document.querySelector("#signal").textContent=ke(R[s-1])+" \u2192 "+ke(R[s])+" RFU \xB7 "+(R[s]/R[s-1]).toFixed(2)+"\xD7",document.querySelector("#decrease").disabled=s===2,document.querySelector("#increase").disabled=s===6}document.querySelector("#decrease").onclick=()=>{Z--,Te()};document.querySelector("#increase").onclick=()=>{Z++,Te()};Te();var dt=C.flatMap(e=>e.wells.map((t,r)=>[t,e.x,e.values[r],(e.values[r]-Ae(C[0])).toFixed(2)].join(",")));document.querySelector("#download").href="data:text/csv;charset=utf-8,"+encodeURIComponent(["well,fluorescein_uM,simulated_RFU,blank_corrected_RFU",...dt].join(`\r
`));var H=[...document.querySelectorAll(".pictures img")],Le=[...document.querySelectorAll(".views button")],ut=document.querySelectorAll(".gallery-text p"),E=document.querySelector("#preview"),g=0;function Y(e){if(g=(e+H.length)%H.length,Ge.textContent=g===H.length-1?"Back to plan \u21BA":"Next step \u2192",Le.forEach((t,r)=>{t.setAttribute("aria-pressed",String(r===g)),H[r].hidden=ut[r].hidden=r!==g}),E.open){let t=E.querySelector("img");t.src=H[g].src,t.alt=H[g].alt,E.querySelector("strong").textContent=Le[g].lastChild.textContent,E.querySelector(".scroll-shot").scrollTo(0,0)}}Le.forEach((e,t)=>e.onclick=()=>Y(t));document.querySelector("#enlarge").onclick=document.querySelector("#expand-shot").onclick=()=>{E.showModal(),Y(g)};document.querySelector("#close").onclick=()=>E.close();document.querySelector("#prev").onclick=()=>Y(g-1);document.querySelector("#next").onclick=()=>Y(g+1);E.onkeydown=e=>{e.target.matches(".scroll-shot")||(e.key==="ArrowRight"||e.key==="ArrowLeft")&&(e.preventDefault(),Y(g+(e.key==="ArrowRight"?1:-1)))};E.onclick=e=>{e.target===E&&E.close()};var h=u.querySelector("video"),W=u.querySelector("#play"),T=u.querySelector("#mode"),le=u.querySelector("input"),V=[...document.querySelectorAll("[data-time]")],He=u.querySelector("output"),$,m=!1,d=!1,de=!1,Me,ce=0,O=0,te=()=>m?O:h.currentTime,Ce=document.querySelector("#markers"),ue=document.querySelector("#narration"),mt=["The pipette arm handles liquids at the bench.","The plate carries samples between stations.","The reader measures light from the plate."],oe=-1;function re(e){oe=e,Ce.querySelectorAll("button").forEach((t,r)=>t.setAttribute("aria-pressed",String(e===r)))}Ce.querySelectorAll("button").forEach((e,t)=>e.onclick=()=>{d=!1,re(oe===t?-1:t),v()});function he(e){let t=m&&oe>=0?mt[oe]:m&&e>=14.67?"The arm returns the plate to the bench.":e<3.5?"A pipette arm works alongside a second arm that moves plates.":e<6.88?"The second arm grips the plate for transfer.":e<10.42?"The arm carries the plate to the reader.":e<14.67?"The virtual reader measures the light from each well.":"The simulated signal rises 1.77\xD7 as the dye concentration doubles from 2.5 to 5 \xB5M.";ue.textContent!==t&&(ue.textContent=t),le.value=e;let r=String(Math.floor(e)).padStart(2,"0"),s="0:"+r+" / 0:22",c=V.findLastIndex(a=>e>=Number(a.dataset.time));He.textContent===s&&V[c]?.getAttribute("aria-pressed")==="true"||(He.textContent=s,le.setAttribute("aria-valuetext",r+" seconds, "+V[c].textContent),V.forEach((a,p)=>a.setAttribute("aria-pressed",String(p===c))))}function Xe(e){if(!(!d||!de)){if(m&&e-ce>1e3/48&&(O=Math.min(22,O+Math.min(e-ce,100)/1e3),ce=e,$.frame(O),O>=22)){d=!1,v();return}he(te()),Me=requestAnimationFrame(Xe)}}function v(){d&&u.classList.add("started"),d&&oe>=0&&re(-1),cancelAnimationFrame(Me),d&&de&&!m?h.play().catch(e=>{e.name!=="AbortError"&&(d=!1,v())}):h.pause(),W.setAttribute("aria-label",d?"Pause simulation":te()>=21.99?"Replay simulation":"Play simulation"),W.classList.toggle("stopped",!d),he(te()),d&&de&&(ce=performance.now(),Me=requestAnimationFrame(Xe))}function ne(e){m?(O=e,$.frame(e)):h.currentTime=e,he(e)}h.onerror=()=>{d=!1,v(),ue.textContent="Video unavailable. Explore the 3D simulation or read the case study below."};var z=!1,ee=0;function Je(){z=!1}for(let e of["pointerdown","keydown","click","input"])u.addEventListener(e,Je,!0);function pe(){!z||d||h.seeking||h.readyState<1||(Math.abs(h.currentTime-ee)>.01&&(h.currentTime=ee),he(ee))}h.addEventListener("loadedmetadata",pe);h.addEventListener("seeked",pe);u.addEventListener("approach",({detail:e})=>{if(m||!z&&(d||u.classList.contains("started")))return;z||(z=!0,h.readyState||(h.preload="auto")),d&&(d=!1,v());let t=Math.max(0,Math.min(1,(e-.901)/.098));ee=Math.round(28*t*t*(2-t))/24,pe()});u.addEventListener("enterbench",()=>{m||d||!z||(ee=28/24,pe(),d=!0,v())});u.addEventListener("leavebench",()=>{z&&(z=!1,d=!1,ne(0),u.classList.remove("started"),v())});h.onended=()=>{m||(d=!1,v())};function Ke(){let e=u.getBoundingClientRect();(e.bottom<e.height*.55||e.top>innerHeight-e.height*.45)&&u.scrollIntoView({block:"center"})}W.onclick=()=>{d||Ke(),te()>=21.99&&ne(0),d=!d,v()};h.onclick=W.onclick;document.querySelector("#start-film").onclick=()=>{W.onclick(),W.focus({preventScroll:!0})};le.oninput=()=>{re(-1),d=!1,ne(+le.value),v()};V.forEach(e=>e.onclick=()=>{Ke(),re(-1),ne(Number(e.dataset.time)),d=!0,v()});T.onclick=async()=>{if(u.classList.add("started"),!$){T.disabled=!0,T.textContent="Loading\u2026";try{window.renderLab||await new Promise((t,r)=>{let s=document.createElement("script");s.src=document.querySelector("#model-src").content.textContent.trim(),s.onload=t,s.onerror=r,document.head.append(s)}),$=await window.renderLab()}catch(t){console.error(t),T.textContent="Retry 3D",T.disabled=!1,ue.textContent="3D requires WebGL. You can still watch the film.";return}T.disabled=!1}let e=te();m=!m,Ne.hidden=!m,h.hidden=m,T.textContent=m?"Watch film":"Explore in 3D",Ce.hidden=!m,re(-1),m&&(d=!1),u.querySelector(".caption").lastChild.textContent=m?"3D simulation \xB7 Drag to rotate":"Workcell simulation",V[3].textContent=m?"Return":"Result",u.classList.toggle("interactive",m),m?(O=e,$.show(e),Ne.focus({preventScroll:!0})):h.currentTime=e,v()};document.querySelector("#expand").onclick=async()=>{if(document.fullscreenElement)return document.exitFullscreen();if(u.classList.contains("big")){u.classList.remove("big");return}if(u.requestFullscreen)try{await u.requestFullscreen();return}catch{}!m&&h.webkitEnterFullscreen?h.webkitEnterFullscreen():u.classList.add("big")};new IntersectionObserver(([e])=>{de=e.isIntersecting,v()},{threshold:.18}).observe(u);v();document.querySelectorAll("[data-jump]").forEach(e=>e.onclick=()=>{Je(),m&&T.click(),ne(Number(e.dataset.jump)),d=!0,v()});var ze=[...document.querySelectorAll(".principles details")],ft=document.querySelectorAll(".nodes circle");function Qe(e){ze.forEach((t,r)=>{t!==e&&(t.open=!1),ft[r].classList.toggle("current",t===e)})}ze.forEach(e=>e.ontoggle=()=>{e.open&&Qe(e)});Qe(ze[0]);var Ve=document.querySelector("#example");function Ze(){if(!location.hash)return;let e=document.getElementById(location.hash.slice(1));e&&Ve.contains(e)&&(Ve.open=!0,e.scrollIntoView())}window.addEventListener("hashchange",Ze);Ze();document.querySelector("header").onfocusout=e=>{e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget)&&fe(!1)};var $e=document.querySelector(".research-index canvas"),q=$e.getContext("2d"),We=2*Math.PI;function Fe(e,t){let{sin:r,cos:s}=Math;q.clearRect(0,0,680,680),q.save(),q.translate(340,340),q.rotate(-.34+t*.28);for(let c=0;c<64;c++){let a=c*We/64;q.beginPath();for(let p=0;p<=180;p++){let f=We*p/180,G=174+85*s(f),S,k,A;switch(e){case 1:S=G*s(a),k=G*r(a),A=86*r(f)+67*s(3*a);break;case 2:S=260*r(f)*s(a*.48),k=230*s(f),A=260*r(f)*r(a*.48)+38*r(f*5+a);break;case 3:S=(180+80*s(a))*s(f),k=(180+80*s(a))*r(f),A=130*r(a)+44*r(f*3+a);break;case 4:S=(170+78*r(3*f+a))*s(2*f),k=(170+78*r(3*f+a))*r(2*f),A=112*s(3*f+a);break;default:S=(176+92*s(f))*s(a),k=(176+92*s(f))*r(a),A=92*r(f)+78*r(a*2)}q.lineTo(S,.76*k+.64*A)}q.lineWidth=c%8===0?2:1.25,q.strokeStyle=c%8===0?"#396d45":"#185a49a6",q.stroke()}q.restore()}var Ye=0,qe;function Ee(e){if(e===Ye||!$e.offsetWidth)return;if(Ye=e,cancelAnimationFrame(qe),matchMedia("(prefers-reduced-motion: reduce)").matches)return Fe(e,0);let t=performance.now();function r(s){let c=Math.min(1,(s-t)/450);Fe(e,(1-c)**3),c<1&&(qe=requestAnimationFrame(r))}qe=requestAnimationFrame(r)}Fe(0,0);document.querySelectorAll("#research details").forEach((e,t)=>{let r=e.querySelector("summary");r.addEventListener("pointerenter",()=>Ee(t)),r.addEventListener("focus",()=>Ee(t)),e.addEventListener("toggle",()=>{e.open&&Ee(t)})});var et=new IntersectionObserver(e=>{for(let t of e)t.isIntersecting&&(t.target.classList.add("arrived"),et.unobserve(t.target))},{rootMargin:"0px 0px -8% 0px"});document.querySelectorAll(".bench,#vision .row,.loop,#company h3,#partner h2").forEach(e=>et.observe(e));})();
