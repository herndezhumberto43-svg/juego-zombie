import sys; sys.path.insert(0,'.')
from carga import *; import collections
k0=json.load(open(D+'k0_datos.json')); print(list(k0['cuadros'][0].keys())); KC={tuple(q['c']):q for q in k0['cuadros']}
NC={}
for a in (0,1):
    d=json.load(open(D+f'n{a}_datos.json')); NC.update({tuple(q['c']):q for q in d['cuadros']}); na=d['na']
dif=collections.Counter()
for c,q in NC.items():
    k=KC.get(c); 
    if k is None: dif['sin k0']+=1; continue
    for s in ('ar','md','cajas','cuartos','revisa','cosas'): dif[s+' n']+=len(q[s]); dif[s+' k']+=len(k[s]); 
    dif['ar igual']+=(q['ar']==k['ar']); dif['li n']+=len(q['li'])//6; dif['li k']+=len(k.get('li',[]))//6; dif['tapas']+=len(q['tapas'])
print(dif); S=Saco('k0_'); G=S.d['grupos']; cs={f'campo:{i},{j}' for i,j in NC}; w=np.array([g in cs for g in G])[S.I[:,2]]; print('inst k0 en NA',w.sum(), 'tri',sum(S.d['geos'][g]['i'][1]//3 for g in S.I[w,0]), collections.Counter(S.I[w,1]).most_common(12))
kinds=collections.Counter(p['k'] for p in na['plan']); print(kinds,'edificios',sum(len(p['e']) for p in na['plan']),'casas',len(na['casas'])); print({k:na[k] for k in('y','ave','str','park','pk','aur','circ','gv','lum')}); print(len(na['sub']),na['sub'][:3])
rv=collections.Counter(x[0] for q in NC.values() for x in q['revisa']); print(rv); mx=max(len(q['cajas']) for q in NC.values()); print('max cajas',mx); c=[q for q in NC.values() if q['cuartos']][0]['cuartos'][0]; print(c); print([x for q in NC.values() for x in q['cosas']][:5])
