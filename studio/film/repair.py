import bpy as b
sc=b.context.scene
sc.frame_set(54)
target=[o for o in sc.objects if o.parent==b.data.objects['plate'] and abs(o.location.x-.0045)<.0001 and abs(o.location.y-.0045)<.0001 and abs(o.location.z-.004)<.0001]
assert len(target)==1, target
o=target[0]
print('Correcting',o.name)
o.animation_data_clear()
for t,z in [(1,.004),(66,.004),(69,.00828),(528,.00828)]:
 o.location.z=z
 o.keyframe_insert('location',frame=t)
for t in [1,55,77,295,319,423,528]:
 sc.frame_set(t)
 print(t,o.location.z)
 assert (o.location.z>.008)==(t>=69)
sc.frame_set(1)
sc.cycles.denoising_use_gpu=True
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=b.data.filepath)
