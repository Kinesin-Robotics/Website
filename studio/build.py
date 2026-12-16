from pathlib import Path
from base64 import b64encode
s=Path('page.html').read_text()
import json
from html import escape
rows=[]
for person in json.loads(Path('founders.json').read_text()):
 name=escape(person['name'])
 links=[]
 for key,label in [('linkedin','LinkedIn'),('twitter','Twitter (X)'),('discord','Discord')]:
  icon=f'<svg width="20" height="20" aria-hidden="true"><use href="#social-{key}" width="20" height="20"/></svg>'
  url=person[key]
  if url:
   assert url.startswith('https://')
   links.append(f'<a href="{escape(url)}" aria-label="{name} on {label}" title="{label}" target="_blank" rel="noopener noreferrer">{icon}</a>')

 rows.append(f'<div class="founder"><div><strong>{name}</strong><small>{escape(person["bio"])}</small></div><span>{escape(person["role"])}</span><div class="socials" role="group" aria-label="{name} social profiles">{"".join(links)}</div></div>')
s=s.replace('@@founders','\n'.join(rows))
import os, hashlib, re
out=Path('../site')
out.mkdir(exist_ok=True)
base=os.environ.get('SITE_URL','').rstrip('/')
if base and not re.fullmatch(r'https://[a-zA-Z0-9.-]+',base):
 raise ValueError('Use an HTTPS origin for SITE_URL')
people=[dict(zip(('@type','name','jobTitle','sameAs'),('Person',p['name'],p['role'],p['linkedin']))) for p in json.loads(Path('founders.json').read_text())]
s=s.replace('@@people',json.dumps(people)).replace('@@states',Path('film/curve.json').read_text())
assets={'matte':('png','image/png',Path('film/arm-matte.png').read_bytes()),'arm':('bin','application/octet-stream',Path('film/arm.bin').read_bytes()),'field':('webp','image/webp',Path('film/field.webp').read_bytes())}
for logo in ['Horizontal','Stacked','Symbol']:
 svg=Path('../../Assets/Classic-Lichen-'+logo+'.svg').read_text()
 if logo=='Symbol':svg=svg.replace('</title>','</title><rect width="200" height="202" fill="#183830" rx="36"/>')
 assets[logo]=('svg','image/svg+xml',svg.encode())
for name in ['cover','tip','read']:
 assets[name]=('jpg','image/jpeg',Path('film/'+name+'.jpg').read_bytes())
for name in ['protocol','run','results','chart']:
 assets[name]=('png','image/png',Path('platform/'+name+'.png').read_bytes())
for name in ['newsreader','dm-sans']:
 assets[name]=('woff2','font/woff2',Path('fonts/'+name+'.woff2').read_bytes())
licenses=Path('licenses.txt').read_text()+''.join(Path('fonts/'+f+'-LICENSE').read_text() for f in ['newsreader','dm-sans'])
(out/'licenses.txt').write_text(licenses)
generated=set()
families=set()
def save(name,ext,data):
 path='assets/'+name+'-'+hashlib.sha256(data).hexdigest()[:12]+'.'+ext
 (out/path).parent.mkdir(exist_ok=True)
 (out/path).write_bytes(data)
 generated.add(out/path)
 families.add((name,ext))
 return path
def build(web):
 def asset(name,ext,mime,data):
  return save(name,ext,data) if web else 'data:'+mime+';base64,'+b64encode(data).decode()
 page=s
 css=Path('style.css').read_text()
 markers=Path('markers.css')
 if markers.exists(): css+='\n'+markers.read_text()
 for name,(ext,mime,data) in assets.items():
  url=asset(name,ext,mime,data)
  token='data:'+mime+';base64,@@'+name
  page=page.replace(token,url)
  css=css.replace(token,url.removeprefix('assets/') if web else url)
  if name=='cover': cover=url
 sources=''
 for width in ([800,1440] if web else [1440]):
  url=asset('workcell-'+str(width),'mp4','video/mp4',Path(f'film/workcell-{width}.mp4').read_bytes())
  media=' media="(max-width: 650px)"' if width==800 else ''
  sources+=f'<source{media} type="video/mp4" src="{url}">'
 page=page.replace('@@sources',sources)
 model=asset('scene','js','text/javascript',Path('scene.min.js').read_bytes())
 script='<template id="model-src">'+model+'</template>'
 ui=Path('ui.min.js').read_text()
 if web:
  script+='<script src="'+save('ui','js',ui.encode())+'"></script>'
  style='<link rel="stylesheet" href="'+save('style','css',css.encode())+'">'
 else:
  script+='<script>'+ui+'</script>'
  style='<style>'+css+'</style>'
 social=f'<meta property="og:image" content="{base}/{cover}"><meta property="og:image:alt" content="Two simulated robotic arms on a shared lab bench">' if web else ''
 if base and web:social+=f'<link rel="canonical" href="{base}/"><meta property="og:url" content="{base}/">'
 page=page.replace('@@social',social).replace('<style>@@style.css</style>',style).replace('<script>@@scene.min.js</script>',script).replace('@@licenses.txt','See licenses.txt' if web else licenses)
 assert not re.search(r'@@[a-zA-Z]',page)
 (out/'index.html' if web else Path('../Kinesin-Lab.html')).write_text(page)
build(True)
build(False)
(out/'robots.txt').write_text('User-agent: *\nAllow: /\n'+(f'Sitemap: {base}/sitemap.xml\n' if base else ''))
if base:(out/'sitemap.xml').write_text(f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{base}/</loc></url></urlset>')
else:(out/'sitemap.xml').unlink(missing_ok=True)
(out/'_headers').write_text('/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/\n  Cache-Control: no-cache\n')

# Remove superseded bundles only after both outputs have been written.
# Leave hand-edited and unrelated files in the output folder alone.
for path in (out/'assets').iterdir():
 if path in generated or path.is_symlink() or not path.is_file():
  continue
 match=re.fullmatch(r'(.+)-([0-9a-f]{12})\.([a-z0-9]+)',path.name)
 if match and (match[1],match[3]) in families:
  if hashlib.sha256(path.read_bytes()).hexdigest()[:12]==match[2]:
   path.unlink()
