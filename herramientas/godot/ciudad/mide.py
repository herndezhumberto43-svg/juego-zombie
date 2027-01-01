import sys; sys.path.insert(0,'/ruta/al/taller/mapa')
from carga import *; import collections
s=Saco('c_'); d=s.d; tam=np.zeros(len(s.I)); tri=np.zeros(len(s.I),int); cen=np.zeros((len(s.I),3))
for k,(g,m,gr,v) in enumerate(s.I):
    G=s.geo(g); M=s.M[k]; lo=G['p'].min(0); hi=G['p'].max(0); c=(lo+hi)/2; h=(hi-lo)/2; e=np.abs(M[:3,:3])@h; tam[k]=2*e.max(); tri[k]=len(G['i']); cen[k]=M[:3,:3]@c+M[:3,3]
np.savez('med.npz',tam=tam,tri=tri,cen=cen)
gr=np.array([x.startswith('dentro') for x in d['grupos']])[s.I[:,2]]; W=np.array([x.startswith('world') or x.startswith('mundo') for x in d['grupos']])[s.I[:,2]]
for n,q in (('fuera',W),('dentro',gr)):
    print(n,tri[q].sum()); 
    for a,b in ((0,.3),(.3,.8),(.8,1.5),(1.5,3),(3,6),(6,15),(15,1e9)): z=q&(tam>=a)&(tam<b); print('  ',a,b,z.sum(),tri[z].sum())
# piezas por material: tamaño típico, para clasificar
for m in range(len(d['mats'])):
    z=W&(s.I[:,1]==m)
    if z.any(): print(m,z.sum(),'tri',tri[z].sum(),'tam %.2f-%.2f'%(tam[z].min(),tam[z].max()),'y %.1f..%.1f'%(cen[z,1].min(),cen[z,1].max()),'geos',len(set(s.I[z,0])),collections.Counter(d['geos'][g]['t'] for g in s.I[z,0]).most_common(2))
