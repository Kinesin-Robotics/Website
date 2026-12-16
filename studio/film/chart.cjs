const fs=require('fs')
const {chromium}=require(process.env.HOME+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core')
;(async()=>{
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage()
let css=''
for(const font of ['dm-sans','newsreader']){
 css+='@font-face{font-family:'+font+';font-weight:100 1000;src:url(data:font/woff2;base64,'+fs.readFileSync('fonts/'+font+'.woff2').toString('base64')+')}'
}
await page.setContent('<style>'+css+'</style><canvas width="1600" height="800"></canvas>')
await page.evaluate(async data=>{
 await Promise.all([document.fonts.load('450 64px newsreader'),document.fonts.load('500 36px dm-sans')])
 const c=document.querySelector('canvas').getContext('2d')
 const avg=d=>d.values.reduce((a,b)=>a+b)/d.values.length
 const y=data.map(d=>avg(d)-avg(data[0]))
 const navy='#182436',gray='#506279',blue='#285fc4'
 function type(s,x,t,f,color=navy,align='left'){
  c.font=f;c.textAlign=align;c.fillStyle=color;c.fillText(s,x,t)
 }
 function line(x1,y1,x2,y2,col,w){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 const X=x=>804+x*131,Y=v=>621-v*.00347
 window.draw=t=>{
  c.fillStyle='#f8f9fc';c.fillRect(0,0,1600,800)
  type('Co-Scientist    /    Simulated results',84,157,'550 29px dm-sans',gray)
  type('Double the dye.',80,305,'450 81px newsreader')
  type('How much light?',80,391,'450 81px newsreader')
  const a=Math.max(0,Math.min(1,(t-2.35)*1.8))
  c.globalAlpha=a
  type((y[6]/y[5]).toFixed(2)+'× the signal',80,548,'480 76px newsreader',blue)
  type('From 2.5 to 5 µM fluorescein',84,607,'450 33px dm-sans',gray)
  c.globalAlpha=1
  type('Fluorescence (RFU)',804,150,'500 28px dm-sans',gray)
  for(let i=0;i<5;i++){
   const h=Y(i*30000)
   type(i?i*30+'k':'0',782,h+8,'450 25px dm-sans',gray,'right')
   line(804,h,1460,h,'#d6dfea',2)
  }
  for(let i=0;i<=5;i++)type(String(i),X(i),664,'450 25px dm-sans',gray,'center')
  type('Fluorescein concentration (µM)',1132,725,'500 28px dm-sans',gray,'center')
  const p=Math.min(6,t*2.65)
  for(let i=1;i<=6;i++){
   const u=Math.max(0,Math.min(1,p-i+1))
   if(!u)continue
   line(X(data[i-1].x),Y(y[i-1]),X(data[i-1].x+(data[i].x-data[i-1].x)*u),Y(y[i-1]+(y[i]-y[i-1])*u),blue,5)
  }
  for(let i=0;i<=p;i++){
   c.beginPath();c.arc(X(data[i].x),Y(y[i]),i>4?11:7,0,2*Math.PI)
   c.fillStyle=blue;c.fill()
  }
  c.globalAlpha=a
  for(const i of [5,6])type(Math.round(y[i]).toLocaleString('en-US'),X(data[i].x)-6,Y(y[i])-20,'600 30px dm-sans',blue,'right')
  c.globalAlpha=1
  return c.canvas.toDataURL().split(',')[1]
 }
},JSON.parse(fs.readFileSync('film/curve.json')))
for(let n=353;n<=528;n++){
 const png=await page.evaluate(t=>draw(t),(n-353)/24)
 fs.writeFileSync('/tmp/kcurve/'+String(n).padStart(4,'0')+'.png',Buffer.from(png,'base64'))
}
}finally{await browser.close()}
})()
