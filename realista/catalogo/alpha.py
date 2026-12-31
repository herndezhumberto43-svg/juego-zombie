import json,urllib.request
def rd(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'texture-fetch/1.0'}),timeout=60).read()
for n in ('grass_medium_01','grass_bermuda_01','weed_plant_02','shrub_04'):
    d=json.loads(rd('https://api.polyhaven.com/files/'+n)); b=rd(d['Alpha']['1k']['png']['url']); open(f'ph/m/{n}/alpha.png','wb').write(b); print(n,len(b)//1024,'dry' if 'dry_diff' in d else '')
    if 'dry_diff' in d: open(f'ph/m/{n}/dry.jpg','wb').write(rd(d['dry_diff']['1k']['jpg']['url']))
