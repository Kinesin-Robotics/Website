// Bake a small point set from the master film rig. Run from studio with
// NODE_PATH=../../Co-scientist/frontend/node_modules node film/sample-arm.cjs
const T=require('three')
const fs=require('fs')
const {nodes,meshes}=JSON.parse(fs.readFileSync(process.argv[2]||'/tmp/k-rig.json'))
const transforms=new Map(),faces=[]
let total=0,seed=113
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const base=nodes.find(o=>o.pose[0]===-.585)
for(const o of nodes){
 if(o!==base&&!transforms.has(o.parent))continue
 const P=o.pose
 const M=new T.Matrix4().compose(new T.Vector3().fromArray(P),new T.Quaternion().fromArray(P,3),new T.Vector3().fromArray(P,7))
 if(o!==base)M.premultiply(transforms.get(o.parent))
 transforms.set(o.id,M)
 if(o.geo==null)continue
 const {v,n,f}=meshes[o.geo]
 const vertex=i=>new T.Vector3().fromArray(v,3*i).applyMatrix4(M)
 const normal=i=>new T.Vector3().fromArray(n,3*i).transformDirection(M)
 for(let i=0;i<(f?f.length:v.length/3);i+=3){
   const ids=f?f.slice(i,i+3):[i,i+1,i+2]
   const tri=new T.Triangle(...ids.map(vertex))
   const area=tri.getArea()
   if(area<1e-10)continue
   total+=area
   faces.push({tri,ns:ids.map(normal),area:total,blue:o.mat[0]==='4465bf'})
 }
}
const cloud=[]
let j=0
const count=32768
for(let i=0;i<count;i++){
 const sample=total*(i+random())/count
 while(faces[j].area<sample)j++
 const {tri,ns,blue}=faces[j]
 const u=Math.sqrt(random()),v=random()
 const point=(a,b,c)=>a.clone().multiplyScalar(1-u).addScaledVector(b,u*(1-v)).addScaledVector(c,u*v)
 const p=point(tri.a,tri.b,tri.c),normal=point(...ns).normalize()
 const intensity=.11+.28*(1-Math.abs(normal.y))**3+.15*Math.max(0,normal.z-normal.x*.6)
 cloud.push([p.x,p.y,p.z,blue?-intensity:intensity])
}
// Match the drop from base to tip with limited jitter to keep the flow coherent.
const keys=cloud.map(p=>({p,key:p[2]+random()*.042}))
keys.sort((a,b)=>a.key-b.key)
const out=Buffer.alloc(count*6)
keys.forEach(({p},i)=>{
 out.writeInt16LE(Math.round(32767*p[0]),6*i)
 out.writeInt8(Math.round(240*p[1]),6*i+2)
 out.writeUInt16LE(Math.round(65535*p[2]),6*i+3)
 out.writeInt8(Math.round(195*p[3]),6*i+5)
})
fs.writeFileSync('film/arm.bin',out)

// Rasterize the arm silhouette in frame-one camera space. The shader uses this
// coverage map to resolve the arm before revealing the rest of the shot.
const {deflateSync,crc32}=require('node:zlib')
const W=1440,H=720,stride=W*2+1
const pixels=Buffer.alloc(stride*H)
const yaw=-.23,tilt=.37,dist=4*.488*76/36*1.08
const eye=new T.Vector3(Math.sin(yaw)*Math.cos(tilt),-Math.cos(yaw)*Math.cos(tilt),Math.sin(tilt))
const right=new T.Vector3(Math.cos(yaw),Math.sin(yaw),0)
const up=eye.clone().cross(right)
function project(v){
 const p=v.clone().sub(new T.Vector3(0,0,.286))
 const k=W*76/36/(dist-p.dot(eye))
 return [W/2+k*p.dot(right),H/2-k*p.dot(up)]
}
for(const {tri} of faces){
 const pts=[tri.a,tri.b,tri.c].map(project).sort((a,b)=>a[1]-b[1])
 const [a,b,c]=pts
 const xAt=(a,b,y)=>a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])
 for(let y=Math.ceil(a[1]-.5);y<c[1]-.5;y++){
  const l=xAt(a,c,y+.5),r=y+.5<b[1]?xAt(a,b,y+.5):xAt(b,c,y+.5)
  const offset=stride*y+1
  pixels.fill(255,offset+2*Math.ceil(Math.min(l,r)-.5),offset+2*Math.ceil(Math.max(l,r)-.5))
 }
}
function chunk(type,data){
 const block=Buffer.concat([Buffer.from(type),data])
 const len=Buffer.alloc(4),check=Buffer.alloc(4)
 len.writeUInt32BE(data.length)
 check.writeUInt32BE(crc32(block))
 return Buffer.concat([len,block,check])
}
const header=Buffer.alloc(13)
header.writeUInt32BE(W);header.writeUInt32BE(H,4);header[8]=8;header[9]=4
fs.writeFileSync('film/arm-matte.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]))
