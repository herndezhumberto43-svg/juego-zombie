# todos los modelos de la ciudad: por pieza y en tres detalles (a cerca, b medio, c lejos); la pintura queda como máscara para dar color a cada carro
import sys,os,json; sys.path.insert(0,'/ruta/al/taller/taller')
import numpy as np, preparar as q
q.T='/ruta/al/taller/app48/tex/'; vieja=q.textura
def textura(nom,im,lado,norm=False):
    for f in (nom+'.webp',nom+'.jpg',nom+'.png'):
        if os.path.exists(q.T+f): return f
    return vieja(nom,im,lado,norm)
q.textura=textura
def punta(f,s,k,w,t=np.float32): b=open(q.O+f+'.bin','rb').read(); a,n=s['datos'][k]; return np.frombuffer(b[a:a+n],t).reshape(-1,w)
for mp in sys.argv[1:]:
    m,p=mp.split(':'); car=m[0] in 'vc'; nom=f'm_{m}_{p}'
    for niv,pre in (('a',(f'S0_{p}',f'C0_{p}',f'G0_{p}')),('b',(f'S1_{p}',f'C1_{p}')),('c',(f'S2_{p}',f'C2_{p}'))):
        q.saca(m,pref=pre,lc=1024,ln=1024 if car or m[0]=='e' else 512,lo=512 if car else 256,sal=nom+niv,filtro='mascara')
    a=json.load(open(q.O+nom+'a.json')); con=[s for s in a['sup'] if 'c' in s['datos']]
    if con:
        A=np.concatenate([punta(nom+'a',s,'p',3) for s in con]); C=np.concatenate([punta(nom+'a',s,'c',4) for s in con])
        for niv in 'bc':
            j=json.load(open(q.O+nom+niv+'.json')); b=open(q.O+nom+niv+'.bin','rb').read()
            for s in j['sup']:
                P=punta(nom+niv,s,'p',3); R=np.zeros((len(P),4),np.float32)
                for i in range(0,len(P),256): d=((P[i:i+256,None]-A[None])**2).sum(2); k=np.argpartition(d,5,1)[:,:5]; R[i:i+256]=np.median(C[k],1)
                s['datos']['c']=[len(b),R.nbytes]; b+=R.tobytes()
            open(q.O+nom+niv+'.bin','wb').write(b); json.dump(j,open(q.O+nom+niv+'.json','w'))
