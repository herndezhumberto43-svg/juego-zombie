# animaciones de mov.bin -> matrices de cada hueso por cuadro (textura de movimiento), igual que cuerpo.js
import json,struct,sys
import numpy as np
sys.path.insert(0,'/ruta/al/taller/taller'); from preparar import Glb,P,O
b=open('/home/user/juego-zombie/juego/real/mov.bin','rb').read(); n=struct.unpack('<I',b[:4])[0]; MOV=json.loads(b[4:4+n]); D=np.frombuffer(b[4+n:],np.int16).astype(np.float64); PAR=MOV['par']; NB=52; FS=18+NB*4
HU={k:i for i,k in enumerate(MOV['bones'])}; EXTRA=[1,6,25,44,48]
ART=[]
for s in 'LR':
    for c,p,nx,t in (('UpperArm','Clavicle','Forearm',1),('Forearm','UpperArm','Hand',2),('Hand','Forearm',0,0),('Thigh',0,'Calf',1),('Calf','Thigh','Foot',2),('Foot','Calf',0,0)): ART.append(dict(c=HU[f'{s}_{c}'],p=HU[f'{s}_{p}'] if p else 0,n=HU[f'{s}_{nx}'] if nx else -1,t=t))
nrm=lambda q:q/np.linalg.norm(q,axis=-1,keepdims=True)
def mul(a,b): ax,ay,az,aw=np.moveaxis(a,-1,0); bx,by,bz,bw=np.moveaxis(b,-1,0); return np.stack([ax*bw+aw*bx+ay*bz-az*by,ay*bw+aw*by+az*bx-ax*bz,az*bw+aw*bz+ax*by-ay*bx,aw*bw-ax*bx-ay*by-az*bz],-1)
inv=lambda q:q*np.array([-1,-1,-1,1.])
def rot(q,v): u=q[...,:3]; t=2*np.cross(u,v); return v+q[...,3:]*t+np.cross(u,t)
def mix(a,b,t): s=np.where((a*b).sum(-1,keepdims=True)<0,-t,t); return nrm(a*(1-t)+b*s)
def mat(q): x,y,z,w=np.moveaxis(q,-1,0); return np.stack([np.stack([1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],-1),np.stack([2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],-1),np.stack([2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)],-1)],-2)
class Mod:
    def __init__(s,mid):
        j=Glb(P+mid+'.glb').j; x=j['scenes'][0]['extras']; B=np.array(x['bind'],float); s.s=x['s']; s.lo=x['lo']; s.bp=B[:NB,:3]; s.bq=nrm(B[:NB,3:7]); s.nj=NB+len(x['helpers']); s.off=np.zeros((NB,3))
        for i in range(1,NB): s.off[i]=rot(inv(s.bq[PAR[i]]),s.bp[i]-s.bp[PAR[i]])
        h=NB; s.art=[]
        for a in ART:
            r=dict(a,h=[h,h+1,h+2],rest=mul(inv(s.bq[a['p']]),s.bq[a['c']])); h+=3
            if a['t']: r['tw']=[h,h+1,h+2,h+3]; h+=4
            if a['n']>=0: r['nr']=mul(inv(s.bq[a['c']]),s.bq[a['n']])
            s.art.append(r)
        assert h==s.nj,(h,s.nj)
    def cuadros(s,clip,fps=30,extra=None):
        c=MOV['clips'][clip]; N=c['f']-1; F=max(1,round(c['d']*fps)) if N else 1; t=np.arange(F)/F if c.get('loop') else np.linspace(0,1,F); u=t*N; i=np.minimum(N,np.floor(u)).astype(int); f=(u-i)[:,None]; d=D[c['o']:c['o']+c['f']*FS].reshape(c['f'],FS); A=d[i]; B=d[np.minimum(N,i+1)]
        lp=(A[:,:18]*(1-f)+B[:,:18]*f)/8000; qa=A[:,18:].reshape(F,NB,4)/32767; qb=B[:,18:].reshape(F,NB,4)/32767; lq=mix(qa,qb,f[:,:,None])
        if extra: extra(lq,t,F)
        wq=np.zeros((F,NB,4)); wp=np.zeros((F,NB,3)); wq[:,0]=lq[:,0]; wp[:,0]=lp[:,:3]
        for k in range(1,NB): p=PAR[k]; o=lp[:,3+EXTRA.index(k)*3:6+EXTRA.index(k)*3] if k in EXTRA else np.broadcast_to(s.off[k],(F,3)); wq[:,k]=mul(wq[:,p],lq[:,k]); wp[:,k]=wp[:,p]+rot(wq[:,p],o)
        M=np.zeros((F,s.nj,3,4),np.float32)
        def put(j,c,q): R=mat(mul(q,inv(np.broadcast_to(s.bq[c],q.shape)))); M[:,j,:,:3]=R; M[:,j,:,3]=wp[:,c]-np.einsum('fij,j->fi',R,s.bp[c])
        for k in range(NB): put(k,k,wq[:,k])
        an={}; ejeX=lambda g:np.stack([np.sin(g),0*g,0*g,np.cos(g)],-1)
        for pas in (0,1):
            for a in s.art:
                if bool(a['t'])==bool(pas): continue
                c=a['c']; base=mul(wq[:,a['p']],np.broadcast_to(a['rest'],(F,4))); C0=wq[:,c]
                if a['t']:
                    q=mul(inv(base),wq[:,c]) if a['t']==1 else mul(mul(inv(wq[:,c]),wq[:,a['n']]),inv(np.broadcast_to(a['nr'],(F,4))))
                    x,w=q[:,0],q[:,3]; l=np.hypot(x,w); x=np.where(l<1e-5,0,x/np.maximum(l,1e-9)); w=np.where(l<1e-5,1,w/np.maximum(l,1e-9)); sg=np.where(w<0,-1,1); x=x*sg; w=w*sg; A_=2*np.arctan2(x,w); an[c]=A_
                    if a['t']==1: C0=mul(wq[:,c],np.stack([-x,0*x,0*x,w],-1))
                    for k in range(4): g=(-(1-k/3) if a['t']==1 else k/3)*A_/2; put(a['tw'][k],c,mul(wq[:,c],ejeX(g)))
                elif a['p'] in an: base=mul(mul(wq[:,a['p']],ejeX(an[a['p']]/2)),np.broadcast_to(a['rest'],(F,4)))
                for k in range(3): put(a['h'][k],c,mix(base,C0,(k+1)/4))
        return M,c,wp,wq
def hornea(mid,clips,extra=None):
    m=Mod(mid); filas=[]; info={}; y=0
    for k,cl in clips.items():
        M,_,_,_=m.cuadros(cl,30,extra); c=MOV['clips'][cl]; F=len(M); info[k]={'y':y,'n':F,'d':c['d'],'lazo':int(c.get('loop',0)),'paso':c.get('v',0)*m.s}; filas.append(M); y+=F
    T=np.concatenate(filas); T[:,:,:,3]*=m.s; T[:,:,:,:3]*=m.s  # ya en metros
    alt=T.shape[0]; np.concatenate([T.reshape(alt,-1,4)],0).astype(np.float16).tofile(O+mid+'.mov'); json.dump({'ancho':m.nj*3,'alto':alt,'clips':info,'s':m.s},open(O+mid+'.mov.json','w')); print(mid,m.nj*3,alt,{k:(v['n'],round(v['paso'],2)) for k,v in info.items()})
def verifica(mid,k):
    j=json.load(open(O+mid+'.json')); B=open(O+mid+'.bin','rb').read(); i=json.load(open(O+mid+'.mov.json')); T=np.fromfile(O+mid+'.mov',np.float16).reshape(i['alto'],-1,3,4).astype(float); c=i['clips'][k]; R=[]
    for s in j['sup'][:1]:
        g=lambda n,t,w:np.frombuffer(B[s['datos'][n][0]:sum(s['datos'][n])],t).reshape(-1,w)
        p=g('p',np.float32,3); J=g('j',np.uint8,4); W=g('w',np.uint8,4)/255.
        for f in (0,c['n']//3,c['n']*2//3,c['n']-1): X=np.einsum('vj,vjab,vb->va',W,T[c['y']+f][J],np.c_[p,np.ones(len(p))]); R.append((X.min(0).round(2).tolist(),X.max(0).round(2).tolist()))
    print(mid,k,R)
if __name__=='__main__':
    hornea('p_m',dict(quieto='m.idle',anda='m.walk',corre='m.run')); Z=dict(quieto='z.idle',anda='z.walk',anda2='z.walk2',corre='z.run',ataca='z.atk')
    for z in '123457': hornea('p_z'+z,Z)
    for k in ('quieto','anda','corre'): verifica('p_m',k)
    for k in Z: verifica('p_z1',k)
