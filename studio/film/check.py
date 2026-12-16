"""Check that B7 is the last standard shown on the illustrated plate."""
import bpy, json
from pathlib import Path
scene=bpy.context.scene
plate=bpy.data.objects['plate']
def snapshot(frame):
    scene.frame_set(frame)
    state={}
    for well in plate.children:
        if not (well.name.startswith('Liquid') or well.name=='Sphere'):continue
        x,y,z=well.location
        label=chr(65+round(3.5-y/.009))+str(1+round(5.5+x/.009))
        if z>.008 and well.active_material.name!='a4afbd':state[label]=well.active_material.name
    return state
expected={w for pt in json.loads(Path('film/curve.json').read_text()) for w in pt['wells']}
before=snapshot(55)
after=snapshot(339)
assert set(after)==expected, (set(after),expected)
assert set(after)-set(before)=={'B7'}
assert after==snapshot(528)
print('Verified',len(after),'blank and standard wells, including B7.')
