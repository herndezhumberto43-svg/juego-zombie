# animales del juego original -> geometría con huesos y sus movimientos ya calculados (los mismos pasos de fauna.js), listos para la tarjeta gráfica
# cada hoja de movimientos mide 360 de ancho: caben 9 animales de 13 huesos, uno al lado del otro
import json,sys,numpy as np
sys.path.insert(0,'/ruta/al/taller/taller'); import preparar as P
from preparar import Glb,O
G=P.G; IDS='dog deer cow bull pig horse goat rooster chicken wolf rabbit rat crow bear fox'.split(); ALTO=477
GRANDE='dog deer cow bull horse wolf bear'.split()
# velocidad andando y corriendo, y galope (de fauna.js y animales.js)
SP=dict(deer=(1.1,9.5,.75),cow=(.8,4,1),bull=(.8,4,1),pig=(.7,4.5,1),dog=(1.3,8.5,1),wolf=(1.3,8.5,1),rabbit=(.6,7,1),chicken=(.5,3.5,1),rooster=(.5,3.5,1),crow=(.4,2,1),horse=(1.3,9,.8),fox=(1.1,6.5,1),goat=(.8,5,1),rat=(.9,4.5,1),bear=(1,7,1))
AVE=('chicken','rooster','crow'); CAZA=('dog','wolf','bear')
POSE={'wolf':{'uFL':(0,0,-.27),'uFR':(0,0,.27),'uBL':(0,0,-.2),'uBR':(0,0,.2)},'horse':{'tail':(-1.05,0,0)}}
def R(x=0,y=0,z=0):
    cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    return np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
def pliegue(): # alas del cuervo pegadas al cuerpo
    n=lambda v:v/np.linalg.norm(v); x=n(np.array([.08,-.2,-.97])); z=np.array([.72,-.7,0]); y=n(np.cross(z,x)); z=np.cross(x,y); l=np.stack([x,y,z],1); m=np.diag([-1.,1,1]); return l,m@l@m
class A:
    def __init__(s,id):
        g=Glb(P.P+'d_'+id+'.glb'); e=g.j['scenes'][0]['extras']; s.id=id; s.n=e['bones']; s.par=e['par']; s.at=np.array(e['at'],float); s.ix={k:i for i,k in enumerate(s.n)}; s.g=g
        s.leg=max(.08,s.at[s.ix.get('uFL',s.ix.get('uL'))][1]); s.r=dict(deer=.6,cow=1,bull=1,pig=.55,dog=.45,wolf=.45,rabbit=.25,chicken=.25,rooster=.25,crow=.25,horse=.9,fox=.4,goat=.5,rat=.2,bear=1)[id]
        nd=[x for x in g.j['nodes'] if x.get('name')=='S1'][0]; tr=np.array(nd.get('translation',[0,0,0])); sc=np.array(nd.get('scale',[1,1,1])); pr=g.j['meshes'][nd['mesh']]['primitives'][0]['attributes']
        s.v=g.acc(pr['POSITION']).astype(float)*sc+tr; s.j=g.acc(pr['JOINTS_0']).astype(int); s.w=g.acc(pr['WEIGHTS_0']).astype(float); s.w/=s.w.sum(1)[:,None]
    def pose(s,f): # f(rot,mueve,esc) pone los giros; devuelve las matrices 3x4 de cada hueso
        n=len(s.n); q=[np.eye(3) for _ in range(n)]; d=np.zeros((n,3)); e=[np.ones(3) for _ in range(n)]
        for k,v in POSE.get(s.id,{}).items(): q[s.ix[k]]=R(*v)
        def rot(k,x=0,y=0,z=0):
            if k in s.ix: q[s.ix[k]]=q[s.ix[k]]@R(x,y,z)
        def mue(k,x=0,y=0,z=0): d[s.ix[k]]+=[x,y,z]
        if s.id=='crow':
            s.alas=lambda kp:[(q.__setitem__(s.ix['w'+l],mezcla(q[s.ix['w'+l]],PL[i],kp)),e.__setitem__(s.ix['w'+l],1+(np.array([.68,1,.42])-1)*kp),mue('w'+l,(.032 if l=='L' else -.032)*kp,-.012*kp)) for i,l in enumerate('LR')]
        f(rot,mue); M=np.zeros((n,3,4)); W=[None]*n
        for i in range(n):
            p=s.par[i]; o=s.at[i]-(s.at[p] if p>=0 else 0)+d[i]; a=np.eye(4); a[:3,:3]=q[i]@np.diag(e[i]); a[:3,3]=o; W[i]=a if p<0 else W[p]@a; M[i,:,:3]=W[i][:3,:3]; M[i,:,3]=W[i][:3,3]-W[i][:3,:3]@s.at[i]
        return M
    def bajo(s,M): # punto más bajo del cuerpo
        y=np.zeros(len(s.v)); h=np.c_[s.v,np.ones(len(s.v))]
        for k in range(4): y+=s.w[:,k]*(M[s.j[:,k],1]*h).sum(1)
        return y.min()
def mezcla(a,b,k): # entre dos giros
    if k<=0: return a
    if k>=1: return b
    u,_,v=np.linalg.svd(a*(1-k)+b*k); return u@v
PL=pliegue(); sin,cos=np.sin,np.cos; PI=np.pi
def clips(a): # nombre, cuadros, segundos, lazo, metros por vuelta, función(u de 0 a 1)
    id=a.id; v0,v1,ga=SP[id]; L=[]
    pl=(lambda: a.alas(1)) if id=='crow' else (lambda: None)
    def reach(sp,rk,amp): return 2*a.leg*sin(amp)*(1.5-rk*.27)
    if id in AVE:
        amp=.7
        def quieto(u):
            def f(rot,mue): pl(); rot('neck',sin(u*2*PI)*.12,sin(u*2*PI*2)*.45); rot('tail',0,sin(u*2*PI*3)*.12); mue('body',0,sin(u*2*PI*5)*.003)
            return f
        def anda(u):
            p=u*2*PI
            def f(rot,mue): pl(); rot('uL',sin(p)*.7); rot('uR',-sin(p)*.7); mue('body',0,abs(cos(p))*.015*min(1,a.leg/.16)); mue('neck',0,0,sin(p*2)*.02*min(1,a.leg/.16))
            return f
        def pica(u):
            k=max(0,sin(u*2*PI*3))
            def f(rot,mue): pl(); rot('body',.5*k); rot('neck',.7*k); rot('uL',-.5*k); rot('uR',-.5*k)
            return f
        L+=[('quieto',80,8,1,0,quieto),('anda',16,1,1,2*reach(v0,0,amp),anda),('corre',16,1,1,2*reach(v1,1,amp),anda),('pasta',48,6,1,0,pica)]
        if id=='crow':
            def vuela(u):
                p=u*2*PI
                def f(rot,mue): a.alas(0); k=sin(p); rot('wL',0,0,k*1.1); rot('wR',0,0,-k*1.1); rot('uL',.9); rot('uR',.9); mue('body',0,-k*.02)
                return f
            L+=[('vuela',16,2*PI/14,1,0,vuela)]
    elif id=='rabbit':
        def salta(u):
            p=u*2*PI; k=sin(p); up=max(0,k)
            def f(rot,mue): mue('body',0,up*.12); rot('body',-k*.25); [rot(n,-k*.9) for n in ('uFL','uFR')]; [rot(n,k*1.1) for n in ('uBL','uBR')]
            return f
        def quieto(u):
            def f(rot,mue): rot('head',sin(u*2*PI*12)*.05); k=np.clip((sin(u*2*PI)-.6)/.15,0,1); rot('body',-.25*k); rot('uBL',.25*k); rot('uBR',.25*k)
            return f
        def come(u):
            def f(rot,mue): rot('neck',.35); rot('head',.3+sin(u*2*PI*8)*.05)
            return f
        L+=[('quieto',110,9,1,0,quieto),('anda',16,1,1,2*PI*v0/(5+v0*1.6),salta),('corre',16,1,1,2*PI*v1/(5+v1*1.6),salta),('pasta',40,2.7,1,0,come)]
    else:
        def camina(sp,rk):
            amp=min(.75+.2*rk,.3+sp*.07); o=dict(FL=0,BR=rk*(PI+.25),FR=PI+rk*(.25-PI),BL=PI)
            def F(u):
                p=u*2*PI
                def f(rot,mue):
                    for k in o:
                        x=p+o[k]; rot('u'+k,-sin(x)*amp); rot('l'+k,(1 if k[0]=='F' else -1)*max(0,cos(x))*amp*1.2)
                    mue('body',0,(abs(sin(p))*.06*rk+abs(sin(p*2))*.02*(1-rk))*(a.r+.3)); rot('body',sin(p)*.08*rk); rot('neck',(.15+sin(p)*.1)*rk+sin(p*2)*.05*(1-rk)); rot('tail',-.8*rk+(-.2+sin(p*2)*.15)*(1-rk))
                return f
            return F,2*reach(sp,rk,amp)/(1+(ga-1)*rk)
        def quieto(u):
            p=u*2*PI
            def f(rot,mue): rot('neck',sin(p)*.1,sin(p+.6)*.5); rot('tail',0,sin(p*3)*.35); mue('body',0,sin(p*4)*.006*min(1,a.leg/.4))
            return f
        def pasta(u):
            p=u*2*PI
            def f(rot,mue): rot('neck',1.05); rot('head',.35+sin(p*3)*.04); rot('tail',0,sin(p)*.4)
            return f
        W,pw=camina(v0,0); C,pc=camina(v1,1); L+=[('quieto',120,12,1,0,quieto),('anda',24,1,1,pw,W),('corre',20,1,1,pc,C),('pasta',36,3,1,0,pasta)]
        if id in CAZA:
            def acecha(u):
                def f(rot,mue): rot('body',.12); rot('neck',.35+sin(u*2*PI)*.03); rot('tail',.5); [rot(n,-.15) for n in ('uFL','uFR')]; [rot(n,-.12) for n in ('uBL','uBR')]
                return f
            def muerde(u):
                k=sin(u*PI)
                def f(rot,mue): rot('neck',.4*k); rot('body',.15*k); rot('head',-.3*k); rot('uFL',-.15*k); rot('uFR',-.15*k); rot('uBL',-.15*k); rot('uBR',-.15*k)
                return f
            def ladra(u):
                k=sin(u*PI)
                def f(rot,mue): rot('neck',-.3*k); rot('head',-.18*k); rot('body',-.05*k); [rot(n,.05*k) for n in ('uFL','uFR','uBL','uBR')]; rot('tail',-.4*k)
                return f
            L+=[('acecha',20,2,1,0,acecha),('muerde',9,.35,0,0,muerde),('ladra',8,.26,0,0,ladra)]
        if id in ('dog','wolf'):
            def sienta(u):
                p=u*2*PI
                def f(rot,mue): rot('uBL',-.9); rot('uBR',-.9); rot('lBL',1.3); rot('lBR',1.3); rot('body',-.35); rot('uFL',.35); rot('uFR',.35); rot('neck',-.1+sin(p)*.06,sin(p)*.35); rot('tail',.5,sin(p*6)*.5)
                return f
            L+=[('sienta',48,4,1,0,sienta)]
    def cae(u):
        k=1-(1-u)**2
        def f(rot,mue):
            rot('root',0,0,k*PI/2*.96)
            if id=='crow': a.alas(.55)
            for n in ('uFL','uFR','uL'): rot(n,-.4*k)
            for n in ('uBL','uBR','uR'): rot(n,.4*k)
            rot('neck',-.3*k); rot('head',.15*k); rot('tail',.3*k)
        return f
    L.append(('cae',13,.5,0,0,cae)); return L
def uno(i,id,hojas):
    a=A(id); capa=i//9; x0=(i%9)*39; nb=len(a.n); y=0; info={}; pts=[]; T=hojas[capa]; txt=''
    for k,n,d,lazo,paso,f in clips(a):
        M=np.stack([a.pose(f(q/n if lazo else q/(n-1))) for q in range(n)]); b=np.array([a.bajo(m) for m in M]); txt+=f' {k} {b.min():+.3f}/{b.max():+.3f}'
        if k in ('anda','quieto','pasta','sienta','acecha','muerde','ladra','cae') and id!='rabbit' or id=='rabbit' and k in ('quieto','pasta','cae'): # siempre hay algo tocando el piso
            s=b.copy()
            if lazo: s=sum(np.roll(b,z)*w for z,w in ((-2,.1),(-1,.2),(0,.4),(1,.2),(2,.1))) if n>6 else b
            M[:,:,1,3]-=s[:,None]
        elif k!='vuela': M[:,:,1,3]-=b.min()
        assert y+n<=ALTO; T[y:y+n,x0:x0+nb*3]=M.reshape(n,nb*3,4); info[k]=dict(y=y,n=n,d=d,lazo=lazo,paso=float(paso)); y+=n
        for m in M:
            for h in ('head','body','tail'): at=a.at[a.ix[h]]; pts.append(m[a.ix[h]]@np.r_[at,1])
    J=a.j[np.arange(len(a.j)),a.w.argmax(1)]; caja=[]
    for g in (('root','body','tail','wL','wR')[:2],('neck','head')): v=a.v[np.isin(J,[a.ix[h] for h in g if h in a.ix])]; lo,hi=np.percentile(v,1,0),np.percentile(v,99,0); caja+=[*((lo+hi)/2).tolist(),*((hi-lo)/2).tolist()]
    nrm='normalTexture' in a.g.j['materials'][0]; P.saca('d_'+id,pref=('S0',),lc=1024 if id in GRANDE else 512,ln=512 if id in GRANDE else 256,lo=256)
    j=json.load(open(O+'d_'+id+'.json')); B=bytearray(open(O+'d_'+id+'.bin','rb').read())
    for s in j['sup']: o,n=s['datos']['j']; B[o:o+n]=(np.frombuffer(bytes(B[o:o+n]),np.uint8)+13*(i%9)).astype(np.uint8).tobytes(); assert s['mat'].get('n') or not nrm
    j.update(clips=info,pts=[round(float(x),4) for p in pts for x in p],capa=capa,caja=[round(x,4) for x in caja],alto=float(a.v[:,1].max())); json.dump(j,open(O+'d_'+id+'.json','w')); open(O+'d_'+id+'.bin','wb').write(B); print('  ',y,'cuadros, pasos',{k:round(v['paso'],2) for k,v in info.items() if v['paso']},'mide',(a.v.max(0)-a.v.min(0)).round(2).tolist(),txt,flush=True)
if __name__=='__main__':
    H=np.zeros((2,ALTO,360,4),np.float32)
    for i,id in enumerate(IDS): uno(i,id,H)
    H.astype(np.float16).tofile(O+'fauna.mov'); print('listo')
