# piezas del refugio que aparecen con la misión: cerca, carpas, mesa y provisiones (del mapa del juego original)
import json, collections
D = json.load(open('datos/c_datos.json')); G = collections.OrderedDict()
for m in D['modelos']:
    tag = next((x for x in m if isinstance(x, str) and x.startswith('refugio:')), None)
    if not tag: continue
    k = tag.split(':')[1]; M = next(x for x in m if isinstance(x, list) and len(x) == 16)
    G.setdefault(k, []).append([m[0], m[1]] + [round(v, 4) for c in range(4) for v in M[c*4:c*4+3]])
for k, L in G.items(): print(k, len(L), collections.Counter((q[0], q[1]) for q in L), [round(x, 2) for x in L[0][2:]])
print({k: (v if k != 'modelos' else '') for k, v in D.items() if k in ('cerca', 'escombros', 'carpas', 'refugio', 'provisiones', 'mesa')})
S = [(q[0], [round(x, 2) for x in q[11:]], [round(x,2) for x in q[2:5]]) for q in G['supplies']]
for s in S: print(s)
