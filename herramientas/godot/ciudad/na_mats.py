import sys; sys.path.insert(0,'.')
from carga import *
import re
src=open('junta.py').read()
def sig(d,M): t=M['map'] and d['tex'][M['map']['i']]; p=M['piel']; return json.dumps([M['t'][4:9],[round(x,3) for x in (M['col'] or [1,1,1])],t and [t['w'],t['h']],M['vc'],p and [p.get('t'),p.get('modo'),p.get('m')],bool(M['tr']),bool(M['em'])])
if __name__=='__main__':
    k=json.load(open(D+'k0_datos.json')); ks={}
    for i,M in enumerate(k['mats']): ks.setdefault(sig(k,M),[]).append(i)
    ns=dict(re.findall(r"(\d+):(\('[^)]*\)?\)|'[a-z]+'|None)",src.split('if K: # materiales')[1].split('lin=')[0]))
    al={}
    for a in (0,1):
        n=json.load(open(D+f'n{a}_datos.json'))
        for i,M in enumerate(n['mats']): al.setdefault(sig(n,M),[]).append((a,i))
    for s,l in al.items(): print(l,s,'->',ks.get(s),[ns.get(str(q)) for q in ks.get(s,[])])
