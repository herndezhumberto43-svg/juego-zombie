import json,zlib,numpy as np
Z='zonas_campo/'; I=json.load(open(Z+'indice.json')); ks=[k for k in json.load(open(Z+'nuevas.json'))]
def arr(k):
    b=open(Z+k+'.bin','rb').read(); d=I[k]['d']; f=lambda n,t,w:np.frombuffer(b,t,d[n][1]//np.dtype(t).itemsize,d[n][0]).reshape(-1,w); return dict(p=f('p','<f4',3),n=f('n','<f4',3),t=f('t','<f4',4),uv=f('uv','<f4',2),c=f('c','<f4',4),e=f('e','u1',4),i=f('i','<i4',3))
z=lambda b:len(zlib.compress(b,9))
if __name__=='__main__':
    for pre in 'gdi':
        T={}; nt=nv=0
        for k in [k for k in ks if k[0]==pre][5::40]:
            a=arr(k); P=a['p']; lo,hi=P.min(0),P.max(0); u=a['uv']; s=np.abs(u).max(0); nt+=len(a['i']); nv+=len(P)
            o=lambda v:(v*.5+.5)
            q={'pos':np.round((P-lo)/(hi-lo)*65535).astype('<u2'),'nor':np.round(o(a['n'])*255).astype('u1')[:,:2],'tan':np.round(o(a['t'])*255).astype('u1')[:,:2],'uv':np.round((u/s*.5+.5)*65535).astype('<u2'),'col':np.round(a['c'][:,:3]*255).astype('u1'),'ao':np.round(a['c'][:,3:]*255).astype('u1'),'e':a['e'],'ix':a['i'].astype('<u2')}
            for n,v in q.items(): T[n]=T.get(n,0)+z(v.tobytes())
        print(pre,nt,'tri %.2f v/t'%(nv/nt),{n:'%.2f'%(v/nt) for n,v in T.items()},'suma %.1f'%(sum(T.values())/nt))
