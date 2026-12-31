import sys; sys.path.insert(0,'/tmp/claude-0/s/506338123662/scratchpad/gfx')
import json,struct,io,os
from final2 import C
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
def w(im,mx=1024): im=im.convert('RGBA' if im.mode in('RGBA','LA','P') else 'RGB'); im.thumbnail((mx,mx)); o=io.BytesIO(); im.save(o,'WEBP',quality=78); return len(o.getvalue())
def go(f):
    if not f.endswith('.glb'):
        d=os.path.dirname(f); q=[os.path.join(r,x) for r,_,fs in os.walk(d if 'ph/m' in f else os.path.dirname(d)) for x in fs if x.lower().endswith(('.png','.jpg')) and 'thumb' not in x and 'spec' not in x.lower() and 'tree_small' not in r]
        return os.path.basename(f),sum(w(Image.open(x)) for x in q),60000
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]; t=0
    for i in j.get('images',[]):
        v=j['bufferViews'][i['bufferView']]; s=v.get('byteOffset',0)
        try: t+=w(Image.open(io.BytesIO(B[s:s+v['byteLength']])))
        except Exception as e: print(f,e)
    g=0; seen=set()
    for m in j['meshes']:
        for p in m['primitives']:
            for k in('POSITION',):
                a=p['attributes'][k]
                if a not in seen: seen.add(a); g+=j['accessors'][a]['count']*16
            if 'indices' in p and p['indices'] not in seen: seen.add(p['indices']); g+=j['accessors'][p['indices']]['count']*2
    return os.path.basename(f),t,g*.6
if __name__=='__main__':
    T=0
    for s in 'aonf':
        P=sorted({x['path'] for x in C[s] if x['n'] not in('Árbol chico','Muro vial','Matas')})
        with ProcessPoolExecutor(4) as e: r=list(e.map(go,P))
        q=sum(a+b for _,a,b in r)/1e6; print(s,len(P),round(q,1),'MB'); T+=q
    print('suma con repetidos',round(T,1))
