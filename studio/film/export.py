from pathlib import Path
s=Path('scene.js').read_text()
s=s[:s.index('const stage=')]+'''async function renderLab(){
 const scene=new T.Scene()
'''+s[s.index(' const material='):]
a=s.index(' const texture=')
s=s[:a]+s[s.index(' const ramp=',a):]
s=s[:s.index(' const center=new')]+'''
 const nodes=[],meshes={},frames=[],cameras=[]
 const keep=[]
 scene.traverse(m=>{
   if(m===scene||m.isLight)return
   keep.push(m)
   const node={id:m.id,parent:m.parent.id}
   for(let [name,ref] of Object.entries({plate,tray,reader,glow,slit,led,optics,droplet,wells,floor,wellNest:pickup}))if(m===ref)node.name=name
   if(indicators.includes(m.material))node.name='status'+indicators.indexOf(m.material)
   if(m.isMesh){
     const g=m.geometry
     node.geo=g.id
     node.mat=[m.material.color.getHexString(),m.material.metalness,m.material.roughness]
     if(!meshes[g.id])meshes[g.id]={v:Array.from(g.attributes.position.array),n:Array.from(g.attributes.normal.array),f:g.index?Array.from(g.index.array):null}
   }
   nodes.push(node)
 })
 for(let i=0;i<528;i++){
   const t=i/24
   animate(t)
   keep.forEach((m,k)=>{
     const data=[...m.position,...m.quaternion,...m.scale]
     const node=nodes[k]
     if(!node.pose)node.pose=data
     if(!node.keys&&data.some((v,j)=>Math.abs(v-node.pose[j])>.00000001))node.keys=[[1,node.pose],[i,node.pose]]
     if(node.keys)node.keys.push([i+1,data])
   })
   film(t)
 }
 function shot(...args){cameras.push(args)}
 console.log(JSON.stringify({meshes,nodes,cameras}))
'''+s[s.index(' function film(t)'):s.index(' let angle=')]+'}\nrenderLab()'
Path('rig-temp.js').write_text(s)
