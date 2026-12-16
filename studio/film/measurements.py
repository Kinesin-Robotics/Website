"""Export just the simulated standard series and its blank readings."""
import sqlite3,json
from pathlib import Path
db=sqlite3.connect('file:../../Co-scientist/data/cosci.db?mode=ro',uri=True)
protocol,measurement=db.execute('select p.content,m.data from runs r join protocols p on r.protocol_id=p.id join measurements m on m.run_id=r.id where r.id=3 and p.experiment_id=4 and r.status="completed" and m.mode="fluorescence"').fetchone()
values=json.loads(measurement)['values']
data=[]
for row in json.loads(protocol)['plate_layout']:
 wells=row['wells']
 data.append(dict(x=row['variable_value'],wells=wells,values=[values[key] for key in wells]))
data.sort(key=lambda d:d['x'])
assert len(data)==7 and data[-1]['x']==5
Path('film/curve.json').write_text(json.dumps(data,indent=1))
