import bpy as b, json, math, os
from mathutils import Vector
from math import pi,cos,sin
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
prefs=b.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='METAL'
prefs.refresh_devices()
for dev in prefs.devices:dev.use=dev.type=='METAL'
sc.cycles.device='GPU'
sc.cycles.samples=10
sc.cycles.use_animated_seed=False
sc.view_settings.exposure=-.36
b.context.preferences.filepaths.save_version=0
sc.cycles.use_denoising=True
sc.cycles.max_bounces=4
sc.cycles.diffuse_bounces=2
sc.cycles.glossy_bounces=2
sc.cycles.sample_clamp_indirect=3
sc.render.use_persistent_data=True
sc.render.resolution_percentage=100
sc.render.resolution_x=1600
sc.render.resolution_y=800
sc.render.fps=24
sc.frame_start=1;sc.frame_end=528
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.compression=15
sc.render.filepath='/tmp/kframes/'
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
world=b.data.worlds.new('Daylight')
sc.world=world
world.use_nodes=True
world.node_tree.nodes.get('Background').inputs[0].default_value=(.48,.59,.84,1)
world.node_tree.nodes.get('Background').inputs[1].default_value=.48
def add(name,data=None,parent=None):
 o=b.data.objects.new(name,data);sc.collection.objects.link(o);o.parent=parent
 return o
def point(o,p):
 o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,pos,power,w,h,color,at=(0,0,.2)):
 d=b.data.lights.new(name,'AREA')
 d.shape='RECTANGLE';d.size=w;d.size_y=h;d.energy=power;d.color=color
 o=add(name,d);o.location=pos;point(o,at)
 return o
light('Overhead softbox',(-1.5,-1.3,2.95),125,2.7,1.5,(1,.95,.9))
light('Strip',(1.3,1.25,1.6),115,2.4,.48,(.7,.82,1))
light('Edge',(-1.5,.55,.8),42,.26,1.3,(.72,.88,1))
light('Front',(.85,-1.95,.68),36,.54,1.4,(1,.96,.9))
def rgb(col):
 return tuple((int(col[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
mats={}
def material(hexcol,metal=.12,rough=.33,name=None):
 if not name and hexcol in mats:return mats[hexcol]
 m=b.data.materials.new(name or hexcol);m.use_nodes=True
 nod=m.node_tree.nodes
 bs=nod.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=rgb(hexcol)
 bs.inputs['Metallic'].default_value=metal
 bs.inputs['Roughness'].default_value=rough
 if hexcol=='374ec3':
  bs.inputs['Base Color'].default_value=rgb('4165d8')
  bs.inputs['Coat Weight'].default_value=.28
 if hexcol=='c6cbd8':
  bs.inputs['Metallic'].default_value=.94
  bs.inputs['Roughness'].default_value=.235
  bs.inputs['Anisotropic'].default_value=.38
 if not name:mats[hexcol]=m
 return m
def emit(m,col,value):
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Emission Color'].default_value=rgb(col)
 bs.inputs['Emission Strength'].default_value=value
 return bs.inputs['Emission Strength']
def pulse(inp,first,last,power):
 for frame,val in [(first-1,0),(first,power),(last,power),(last+1,0)]:
  inp.default_value=val;inp.keyframe_insert('default_value',frame=frame)
d=json.load(open('/tmp/k-rig.json'))
meshes={};objects={};named={}
def pose(o,p):
 o.location=p[:3];o.rotation_quaternion=(p[6],*p[3:6]);o.scale=p[7:]
for n in d['nodes']:
 name=n.get('name','')
 if name=='wells':continue
 geo=None
 if 'geo' in n:
  k=str(n['geo'])
  if k not in meshes:
   g=d['meshes'][k]
   geo=b.data.meshes.new(name or 'Machined component')
   v=g['v'];f=g['f'] or range(len(v)//3)
   geo.from_pydata(list(zip(*[iter(v)]*3)),[],list(zip(*[iter(f)]*3)))
   geo.validate();geo.update()
   geo.polygons.foreach_set('use_smooth',[True]*len(geo.polygons))
   geo.normals_split_custom_set_from_vertices(list(zip(*[iter(g['n'])]*3)))
   m=material(*n['mat'],name=name or None)
   if name.startswith('status'):pulse(emit(m,'41e5ff',0),300+int(name[6:])*3,339,4)
   if n["mat"][0]=="31322f":pulse(emit(m,'42afff',0),299,338,20)
   if n['mat'][0]=='47e7c6':emit(m,'28ffd1',3)
   if name=='droplet':m=material('e6d957',.1,.08)
   geo.materials.append(m)
   meshes[k]=geo
  geo=meshes[k]
 o=add(name or ('Robot joint' if not geo else 'Component'),geo,objects.get(n['parent']))
 objects[n['id']]=o
 if name:named[name]=o
 o.rotation_mode='QUATERNION'
 pose(o,n['pose'])
 for frame,p in n.get('keys',[]):
  pose(o,p)
  for prop in ['location','rotation_quaternion','scale']:o.keyframe_insert(prop,frame=frame)
def text(label,parent,pos,rot,size,mat,align='CENTER'):
 font=b.data.curves.new(label,'FONT')
 font.body=label;font.size=size;font.align_x=align;font.align_y='CENTER';font.materials.append(mat)
 o=add(label,font,parent);o.location=pos;o.rotation_euler=rot
 return o
ink=material('223551')
text('K I N E S I N    /    0 1',named['reader'],(0,.104,.208),(pi/2,0,0),.012,ink)
text('K I N E S I N     R O B O T I C S',None,(-.62,-.398,.0002),(0,0,0),.021,ink)
text('01   /   PLATE',None,(-.036,-.294,.0002),(0,0,0),.013,ink)
text('02   /   READER',None,(.306,-.373,.0002),(0,0,0),.013,ink)
text('P - 0 1',named['plate'],(-.043,-.0431,0),(pi/2,0,0),.004,ink)
b.ops.mesh.primitive_torus_add(major_radius=.00358,minor_radius=.00049,major_segments=36,minor_segments=10)
ring=b.context.object;ring.parent=named['plate'];ring.data.materials.append(material('ebeff5',.07,.24))
b.ops.object.shade_smooth()
b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=12,radius=.0034)
well=b.context.object;well.parent=named['plate'];well.scale.z=.12
b.ops.object.shade_smooth()
dyes=[material(col,.08,.105) for col in ['cddae0','cbab24','ddc748','ddd064','e8e08e','eae4a0','f0ebbd','a4afbd']]
well.data.materials.append(dyes[0])
for i in range(96):
 x=(i%12-5.5)*.009;y=(i//12-3.5)*.009
 r=ring if i==0 else add('Well rim',ring.data,named['plate'])
 r.location=(x,y,.00831)
 w=well if i==0 else add('Liquid',well.data,named['plate'])
 w.location=(x,y,.00826);w.scale.z=.12
 w.material_slots[0].link='OBJECT';w.material_slots[0].material=dyes[i%12 if i//12>=6 and i%12<=6 else 0 if i==60 else 7]
 if i==78:
  for t,z in [(1,.004),(66,.004),(69,.00828),(528,.00828)]:
   w.location.z=z;w.keyframe_insert('location',frame=t)
for i in range(12):text(str(i+1),named['plate'],((i-5.5)*.009,.0385,.00806),(0,0,0),.0024,ink)
for i in range(8):text('ABCDEFGH'[i],named['plate'],(-.056,(3.5-i)*.009,.00806),(0,0,0),.0026,ink)
# Soft practicals reflected in the machined links and reader.
def block(name,pos,dims,m):
 b.ops.mesh.primitive_cube_add(size=1,location=pos)
 o=b.context.object;o.name=name;o.dimensions=dims;o.data.materials.append(m)
 return o
wall=material("899ab3",.26,.42)
strip=material("f0f6ff");emit(strip,"cbe0ff",3)
for i in range(-4,5):
 block("Back panel",(i*.904,1.82,.81),(.90,.04,1.8),wall)
 block("Diffuser",(i*.904,1.79,.48),(.88,.013,.018),strip)
 block("Kick plate",(i*.904,1.79,.011),(.9,.02,.2),material("5d708d",.56,.32))
for side in [-1,1]:
 block("Side return",(side*2.1,.5,.81),(.03,2.65,1.8),wall)
 block("Window",(side*2.076,.51,.72),(.01,1.87,.86),strip)
# Reader head moves across the microplate.
ld=b.data.lights.new("Blue reader lamp","AREA")
ld.shape='RECTANGLE';ld.size=.005;ld.size_y=.073;ld.color=(.07,.42,1)
lamp=add("Reader lamp",ld,named['optics']);lamp.location=(0,0,-.008)
for f,e in [(298,0),(299,.13),(338,.13),(339,0)]:ld.energy=e;ld.keyframe_insert("energy",frame=f)
drop=named['droplet'];drop.animation_data_clear()
for frame,z,radius,length in [(1,.097,0,0),(55,.097,0,0),(61,.0958,.80,1.1),(64,.094,.99,1.24),(65,.0924,1,1),(67,.0893,1,1),(68,.087,1.11,.49),(69,.086,1.15,.11),(70,.085,0,0)]:
 drop.location=(-.0315,-.1545,z)
 drop.scale=(radius,radius,length)
 drop.keyframe_insert("location",frame=frame);drop.keyframe_insert("scale",frame=frame)
cam=add('Workcell film' ,b.data.cameras.new('Studio camera'));sc.camera=cam
cam.data.clip_start=.002
cam.data.dof.use_dof=True
cam.data.dof.aperture_blades=8
for i,(t,a,e,s,x,y,z) in enumerate(d['cameras'],1):
 lens=76 if s>.15 else 97
 cam.data.lens=lens
 dist=4*s*lens/36
 if s>.42:dist*=1.08;z-=.022
 cam.location=Vector((x,y,z))+dist*Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
 point(cam,(x,y,z))
 cam.data.dof.focus_distance=dist
 cam.data.dof.aperture_fstop=14 if s<.15 else 6.3
 for ob,prop in [(cam,'location'),(cam,'rotation_euler'),(cam.data,'lens'),(cam.data.dof,'focus_distance'),(cam.data.dof,'aperture_fstop')]:ob.keyframe_insert(prop,frame=i)
for t,label in [(0,'Overview'),(1.92,'Plate'),(3.5,'Clearance'),(5.34,'Gripper'),(7.46,'Transport'),(10.42,'Reader'),(12.12,'Optics'),(14.66,'Unload'),(17.53,'Return'),(20.2,'Reset')]:sc.timeline_markers.new(label,frame=math.ceil(t*24)+1)
sc.frame_set(1)
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('film/Standard.blend'))
