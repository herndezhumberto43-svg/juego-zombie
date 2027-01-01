import sys; sys.path.insert(0,'/ruta/al/taller/mapa')
from carga import *; import collections
TC=collections.Counter(); N=collections.Counter(); G=collections.Counter(); nom={}
for a in (0,1):
    S=Saco(f'n{a}_'); d=S.d
    for q in d['cuadros']:
        for m in q['md']: TC[m[0]]+=1
    for (g,m,gr,v) in S.I:
        M=d['mats'][m]; o=M['piel']; k=(M['t'][4:9],tuple(round(x,2) for x in (M['col'] or [1,1,1])),M['map'] and (d['tex'][M['map']['i']]['w'],d['tex'][M['map']['i']]['h'],d['tex'][M['map']['i']]['src'][-20:]),M['vc'],o and (o.get('t'),o.get('modo'),o.get('m')))
        N[k]+=1; G[k]+=d['geos'][g]['i'][1]//3; nom.setdefault(k,set()).add((a,int(m)))
for k,t in G.most_common(): print(t,N[k],k,sorted(nom[k]))
print('total tri',sum(G.values())); print(TC.most_common(60)); cu=collections.Counter(c['tipo'] for a in (0,1) for q in json.load(open(D+f'n{a}_datos.json'))['cuadros'] for c in q['cuartos']); print(cu)
