# objetos chicos para recoger: lata, agua, botiquín, munición
import sys,json,re,numpy as np; sys.path.insert(0,'/ruta/al/taller/taller'); import preparar as pr
pr.T='/ruta/al/taller/app48/tex/'; import importlib.util
for m,esc in (('o21',2.6),('o22',1.15),('o20',.95),('o19',.95),('o18',1.25)):
    g=pr.saca(m,pref=('S0','C0','G0'),lc=512,ln=256,lo=256); j=json.load(open(pr.O+m+'.json')); ex=g.j['scenes'][0].get('extras') or {}; print(m,{k:ex[k] for k in ex if k!='bind'},[ (s['nodo'],s['mat'].get('alfa')) for s in j['sup']]); j['esc']=esc; j['cen']=ex.get('cen',[0,0,0]); j['off']=ex.get('off') or [[0,0,0]]; json.dump(j,open(pr.O+m+'.json','w'))
