# animaciones de los zombies (con caer, quejarse y una postura propia por modelo) y dónde quedan cabeza, pecho y cadera en cada cuadro
import json,sys,numpy as np
sys.path.insert(0,'/ruta/al/taller/taller'); from mueve import Mod,MOV,HU,mul,rot; from preparar import O
Z=dict(quieto='z.idle',anda='z.walk',anda2='z.walk2',corre='z.run',ataca='z.atk',cae='z.die',cae2='z.die2',dolor='z.idle',dolor2='z.idle')
for k in ('z.die','z.die2','z.atk','z.idle'): print(k,{a:b for a,b in MOV['clips'][k].items() if a!='o'})
def eje(ax,a): a=np.asarray(a,float); q=np.zeros(a.shape+(4,)); q[...,ax]=np.sin(a/2); q[...,3]=np.cos(a/2); return q
# cabeza ladeada, espalda encorvada y torcida: cada modelo camina a su manera
PERS={'1':(.18,.05,.06),'2':(-.26,.14,-.05),'3':(.05,.0,.08),'4':(-.12,.1,-.09),'5':(.28,.16,.03),'7':(-.2,.02,.1),'8':(.1,.07,-.04)}
def uno(z):
    mid='p_z'+z; m=Mod(mid); lad,ag,tor=PERS[z]; filas=[]; info={}; H=[]; y=0
    for k,cl in Z.items():
        c=MOV['clips'][cl]; dur=.36 if k[:5]=='dolor' else c['d']
        def extra(lq,t,F,k=k):
            if k[:3]=='cae': return
            fl=np.zeros(F)
            if k[:5]=='dolor': s=t*dur; fl=.3*np.where(s<.05,s/.05,np.clip(1-(s-.05)/.31,0,1)**1.5); lq[:]=lq[:1]
            sg=-1 if k=='dolor2' else 1; tu=lambda h,ax,a: lq.__setitem__((slice(None),HU[h]),mul(lq[:,HU[h]],eje(ax,np.broadcast_to(a,(F,)))))
            tu('Neck',1,lad*.5); tu('Head',1,lad*.5); tu('Spine1',2,ag-fl*1.6); tu('Spine1',0,tor+fl*sg)
        fps=20 if k[:3]=='cae' else 30
        if k[:5]=='dolor':
            # 11 cuadros de la postura quieta con la sacudida
            old=dict(c); MOV['clips']['tmp']=dict(c,d=dur,loop=False); M,_,wp,wq=m.cuadros('tmp',30,extra)
        else: M,_,wp,wq=m.cuadros(cl,fps,extra)
        F=len(M); info[k]={'y':y,'n':F,'d':dur,'lazo':int(bool(c.get('loop')) and k[:5]!='dolor'),'paso':(c.get('v',0) or 0)*m.s if k[:5]!='dolor' else 0}; filas.append(M); y+=F
        cab=wp[:,HU['Head']]+rot(wq[:,HU['Head']],np.broadcast_to([.07,0,0],(F,3))); H.append(np.stack([cab,wp[:,HU['Spine2']],wp[:,HU['Pelvis']]],1)*m.s)
    T=np.concatenate(filas)*m.s; T.reshape(len(T),-1,4).astype(np.float16).tofile(O+mid+'.mov'); np.concatenate(H).astype(np.float32).tofile(O+mid+'.pts'); json.dump({'ancho':m.nj*3,'alto':len(T),'clips':info,'s':m.s},open(O+mid+'.mov.json','w')); print(mid,len(T),{k:(v['n'],round(v['d'],2)) for k,v in info.items()},'cabeza al morir',H[5][-1][0].round(2),H[6][-1][0].round(2),flush=True)
for z in sys.argv[1]: uno(z)
