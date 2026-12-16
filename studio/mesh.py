import struct,base64,gzip,json,xml.etree.ElementTree as ET
from pathlib import Path
root=Path('../../simulation-wet-lab/simulation/assets/robots/ur5e')
data=[]
for body in ET.parse(root/'ur5e.xml').iter('body'):
 parts=[]
 for g in body.findall("geom[@mesh]"):
  vs=[];ns=[];idx=[];pairs={}
  for l in (root/'assets'/(g.get('mesh')+'.obj')).read_text().splitlines():
   if l.startswith('v '): vs.append(tuple(round(float(x)*60000) for x in l.split()[1:]))
   if l.startswith('vn '):ns.append(tuple(round(float(x)*32767) for x in l.split()[1:]))
   if l.startswith('f '):
    for item in l.split()[1:]:
     i,_,j=item.split('/')
     pair=vs[int(i)-1]+ns[int(j)-1]
     idx.append(pairs.setdefault(pair,len(pairs)))
  arr=b''.join(struct.pack('<6h',*p) for p in pairs)+struct.pack('<%dH'%len(idx),*idx)
  parts.append([g.get('material'),len(pairs),base64.b64encode(gzip.compress(arr)).decode()])
 data.append(parts)
Path('robot.json').write_text(json.dumps(data))
Path('licenses.txt').write_text((root/'SOURCE.md').read_text()+'\nConverted to indexed geometry for this viewer.\n'+(root/'LICENSE').read_text()+'\nThree.js\n'+Path('../../Co-scientist/frontend/node_modules/three/LICENSE').read_text())
