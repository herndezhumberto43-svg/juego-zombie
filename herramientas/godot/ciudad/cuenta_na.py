import sys; sys.path[:0]=['.']
from carga import *; capas=json.load(open('capas.json'))['capas']; nc={v['i']:k for k,v in capas.items()}
Cu=[c for a in (0,1) for q in json.load(open(D+f'n{a}_datos.json'))['cuadros'] for c in q['cuartos']]
def casa(p,m=.05):
    o=np.full(len(p),-1); oz=np.argsort(p[:,0]); x=p[oz,0]
    for n,c in enumerate(Cu):
        a,b=np.searchsorted(x,c['x0']+m),np.searchsorted(x,c['x1']-m); k=oz[a:b]; q=p[k]; k=k[(q[:,2]>c['z0']+m)&(q[:,2]<c['z1']-m)&(q[:,1]>c['y0']+.03)&(q[:,1]<c['h']-.03)]; o[k]=n
    return o
if __name__=='__main__':
    for f in ('n_tri_op','n_luz_op'):
        R=dict(np.load(D+f+'.npz')); c=R['p'].mean(1); de=casa(c)>=0; t=np.linalg.norm(R['p'].max(1)-R['p'].min(1),axis=1); q=(c[:,0]+3200)//160*40+(c[:,2]+3200)//160; print(f,len(c),'dentro',de.sum(),'por cuadro afuera: media',(~de).sum()/160,'max',np.unique(q[~de],return_counts=True)[1].max())
        for nm,w in (('dentro',de),('fuera',~de)): u,n=np.unique(R['capa'][w],return_counts=True); print(nm,sorted([(int(b),nc[int(a)]) for a,b in zip(u,n)],reverse=True)[:14])
        h=c[~de][:,1]-3; print('fuera por altura',np.histogram(h,[-9,1,4,9,20,50,100,300])[0], 'por tamaño',np.histogram(t[~de],[0,.3,1,2,5,10,30,1e9])[0])
