import json,os,sys,urllib.request,hashlib
from concurrent.futures import ThreadPoolExecutor
UA={'User-Agent':'texture-fetch/1.0'}
def rd(u): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
def save(u,f):
    os.makedirs(os.path.dirname(f),exist_ok=True)
    if not os.path.exists(f): open(f,'wb').write(rd(u))
    return os.path.getsize(f)
J=[]; T=dict(a.split(':') for a in sys.argv[1].split(',') if a); M=dict(a.split(':') for a in sys.argv[2].split(',') if a); HD=dict(a.split(':') for a in sys.argv[3].split(',') if a)
info=json.load(open('ph/mod.json'))
def files(i): return json.loads(rd('https://api.polyhaven.com/files/'+i))
def tex(x):
    i,r=x; d=files(i); o=[]
    for k,n in (('Diffuse','color'),('nor_gl','normal'),('arm','arm'),('Rough','rough'),('AO','ao')):
        if k in d and r in d[k] and 'jpg' in d[k][r] and not(n in('rough','ao') and 'arm' in d): o.append((n,save(d[k][r]['jpg']['url'],f'ph/t/{i}_{n}.jpg')//1024))
    return i,o
def mod(x):
    i,r=x; d=files(i)['gltf'][r]['gltf']; b=os.path.basename(d['url']); s=save(d['url'],f'ph/m/{i}/{i}.gltf')
    for p,v in d['include'].items(): s+=save(v['url'],f'ph/m/{i}/{p}')
    g=json.load(open(f'ph/m/{i}/{i}.gltf')); tri=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
    return i,f'{s//1024}K',f'{tri} tris',len(g['nodes']),[n.get('name') for n in g['nodes']][:14],info[i].get('dimensions')
def hd(x): i,r=x; d=files(i); return i,save(d['hdri'][r]['hdr']['url'],f'ph/h/{i}.hdr')//1024
def safe(fx):
    f,x=fx
    try: return f(x)
    except Exception as e: return x,'ERR',repr(e)[:150]
with ThreadPoolExecutor(8) as e:
    for r in e.map(safe,[(tex,x) for x in T.items()]+[(mod,x) for x in M.items()]+[(hd,x) for x in HD.items()]): print(*r)
