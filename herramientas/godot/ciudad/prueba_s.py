import numpy as np, io; from PIL import Image
D='/ruta/al/taller/mapa/datos/'; Z=np.load(D+'k_mapas.npz'); ks=sorted(Z.files,key=int); import json; I=json.load(open('/ruta/al/taller/mapa/zonas_campo/indice.json'))
con={int(k.split('_')[2])*40+int(k.split('_')[1]) for k in I if k[0]=='l'}; print('con construcciones',len(con),'de',len(ks))
def w(a,**k): b=io.BytesIO(); Image.fromarray(a).save(b,'WEBP',**k); return len(b.getvalue())
for nom,S in (('construidos',[k for k in ks if int(k) in con][::4]),('solo piedras',[k for k in ks if int(k) not in con][::30])):
    r=dict(tal=0,cuant=0,gris=0,casi=0)
    for k in S:
        a=Z[k]; r['tal']+=w(a,lossless=True,method=4); q=a.astype(int); q[...,0]=255-((255-q[...,0]+1)//3*3); q[...,2]=255-((255-q[...,2]+1)//3*3); q[...,1]=np.round(q[...,1]/10)*10; q=q.clip(0,255).astype(np.uint8); r['cuant']+=w(q,lossless=True,method=4); r['gris']+=w(np.concatenate([a[...,i] for i in range(3)],0),quality=82,method=4); r['casi']+=w(a,lossless=True,near_lossless=40,method=4) if False else 0
    print(nom,len(S),{x:round(y/len(S)) for x,y in r.items()}, 'media canales',np.mean([Z[k].reshape(-1,3).mean(0) for k in S],0).round(1))
