import gzip,json,os,sys,glob,urllib.request
from concurrent.futures import ThreadPoolExecutor
H='https://huggingface.co/datasets/allenai/objaverse/resolve/main/'; UA={'User-Agent':'model-index/1.0'}
def rd(u): return urllib.request.urlopen(urllib.request.Request(H+u,headers=UA),timeout=70).read()
if not os.path.exists('ob/paths.json.gz'): open('ob/paths.json.gz','wb').write(rd('object-paths.json.gz'))
P=json.load(gzip.open('ob/paths.json.gz')); D={x['u'][:8]:x for f in (glob.glob('ob/ix*.json')+glob.glob('ob3/ix*.json')) for x in json.load(open(f))}
def g(k):
    x=D[k]; f=f'ob/g/{k}.glb'
    try:
        if not os.path.exists(f): b=rd(P[x['u']]); open(f,'wb').write(b)
        return k,os.path.getsize(f)>>20
    except Exception as e: return k,repr(e)[:80]
K=sys.argv[2:]; bad=[k for k in K if k not in D]
if bad: print('no están',bad)
with ThreadPoolExecutor(6) as e: r=list(e.map(g,[k for k in K if k in D]))
print([q for q in r if isinstance(q[1],str)],sum(q[1] for q in r if not isinstance(q[1],str)),'MB')
json.dump([{'id':k,'path':os.path.abspath(f'ob/g/{k}.glb')} for k in K if os.path.exists(f'ob/g/{k}.glb')],open(sys.argv[1],'w'))
