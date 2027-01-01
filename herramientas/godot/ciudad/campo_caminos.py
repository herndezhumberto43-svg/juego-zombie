# carreteras, brechas y vía del tren como cintas con orilla, en tramos; y la tabla para saber a qué altura se pisa
import numpy as np,json; D='/ruta/al/taller/mapa/datos/'; W=json.load(open(D+'k_mundo.json')); H=np.fromfile(D+'k_alto0.bin',np.float32).reshape(2561,2561)
def alto(x,z): a=np.clip((np.asarray(x)+3200)/2.5,0,2559.99); b=np.clip((np.asarray(z)+3200)/2.5,0,2559.99); i=a.astype(int); k=b.astype(int); f=a-i; g=b-k; return (H[k,i]*(1-f)+H[k,i+1]*f)*(1-g)+(H[k+1,i]*(1-f)+H[k+1,i+1]*f)*g
# une los tramos seguidos
L=[]
for q in W['seg']:
    n=len(q['y']); a,b=np.array(q['a'],float),np.array(q['b'],float); t=(np.minimum(np.arange(n)*5.,q['len'])/q['len'])[:,None]; P=np.hstack([a+(b-a)*t,np.array(q['y'],float)[:,None]]); cl=(q['w'],q['dirt'],q['rail'],q['ring'])
    if L and L[-1]['cl']==cl and np.hypot(*(L[-1]['P'][-1,:2]-a))<.01: L[-1]['P']=np.vstack([L[-1]['P'],P[1:]])
    else: L.append(dict(cl=cl,P=P))
print(len(W['seg']),'->',len(L),[(l['cl'][0],len(l['P'])) for l in L][:20])
for l in L: # las que salen de la ciudad empiezan un poco antes; las curvas se redondean
    P=l['P']; c=np.hypot(*(P[0,:2]-P[-1,:2]))<.01; l['cerrado']=c
    for _ in range(6): Q=P.copy(); Q[1:-1,:2]=P[:-2,:2]*.25+P[1:-1,:2]*.5+P[2:,:2]*.25; P=Q
    # la altura se vuelve a leer del camino original: al redondear, los puntos se corren a lo largo
    O=l['P']; A=O[:-1,:2]; AB=O[1:,:2]-A; q=np.clip(((P[:,None,:2]-A[None])*AB[None]).sum(-1)/np.maximum((AB**2).sum(-1),1e-9)[None],0,1); dd=np.hypot(*np.moveaxis(P[:,None,:2]-(A[None]+AB[None]*q[...,None]),-1,0)); w=np.abs(np.arange(len(P))[:,None]-np.arange(len(A))[None]-.5)>12; dd=np.where(w,1e9,dd); m=dd.argmin(1); i=np.arange(len(P)); P[:,2]=O[m,2]+(O[m+1,2]-O[m,2])*q[i,m]
    for k,s in ((0,1),(-1,-2)):
        if max(abs(P[k,0]),abs(P[k,1]))<370: d=P[k,:2]-P[s,:2]; P[k,:2]+=d/np.hypot(*d)*2.2
    l['P']=P; d=np.gradient(P[:,:2],axis=0); l['T']=d/np.hypot(d[:,0],d[:,1])[:,None]; l['s']=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))])
V=[];N=[];U=[];U2=[];IX=[];TR=[]; sub=[]
for j,l in enumerate(L):
    w,ti,ri,an=l['cl']; cl=2 if ri else 1 if ti else 0; P,T,s=l['P'],l['T'],l['s']; n=len(P); h=w/2; lado=np.stack([-T[:,1],T[:,0]],1); off={0:.02,1:-.0,2:.03}[cl]+(.012 if an else .024 if w==12 else 0); py=P[:,2]+off
    # pintura: se borra donde cruza otra
    pin=np.ones(n)
    for k,o in enumerate(L):
        if k==j or o['cl'][1]: continue
        A=o['P'][:-1,:2]; B=o['P'][1:,:2]; AB=B-A; q=((P[:,None,:2]-A[None])*AB[None]).sum(-1)/(AB**2).sum(-1)[None]; q=np.clip(q,0,1); dd=np.hypot(*np.moveaxis(P[:,None,:2]-(A[None]+AB[None]*q[...,None]),-1,0)).min(1); pin=np.minimum(pin,np.clip((dd-o['cl'][0]/2-1.5)/3,0,1))
    sl=np.gradient(py)/np.maximum(np.gradient(s),.1); nv=np.stack([-T[:,0]*sl,np.ones(n),-T[:,1]*sl],1); nv/=np.linalg.norm(nv,axis=1)[:,None]
    X=[-h-1.1,-h,0,h,h+1.1]; 
    for a in range(0,n-1,32):
        b=min(n-1,a+32)
        if n-1-b<8: b=n-1
        m=b-a+1; v0=len(TR); pv=[];nn=[];uu=[];u2=[]
        for i in range(a,b+1):
            for k,x in enumerate(X): p=P[i,:2]+lado[i]*x; pv.append([p[0],py[i]-(.55 if k in(0,4) else 0),p[1]]); q=nv[i]+np.array([lado[i,0],0,lado[i,1]])*(np.sign(x)*.35 if k in(0,4) else 0); nn.append(q/np.linalg.norm(q)); uu.append([x,s[i]]); u2.append([pin[i],cl+.1*(w/20)])
        ix=[]
        for i in range(m-1):
            for k in range(4): a0=i*5+k; ix+=[a0,a0+1,a0+6,a0,a0+6,a0+5]
        pv=np.array(pv,np.float32); t=np.array(ix).reshape(-1,3); nr=np.cross(pv[t[:,1]]-pv[t[:,0]],pv[t[:,2]]-pv[t[:,0]])[:,1]; 
        if (nr>0).mean()>.5: t=t[:,[0,2,1]] # Godot: el frente va al revés
        TR.append(dict(v=[sum(map(len,V)),len(pv)],i=[sum(map(len,IX)),t.size],r=[float(x) for x in (pv[:,0].min(),pv[:,2].min(),pv[:,0].max(),pv[:,2].max())],cl=cl)); V.append(pv);N.append(np.array(nn,np.float32));U.append(np.array(uu,np.float32));U2.append(np.array(u2,np.float32));IX.append(t.ravel().astype(np.int32))
        if b==n-1: break
    for i in range(n-1): sub.append([*P[i,:2],*P[i+1,:2],py[i],py[i+1],h])
sub=np.array(sub,np.float32); C=20.; cel={}
for i,q in enumerate(sub):
    x0,x1=sorted((q[0],q[2])); z0,z1=sorted((q[1],q[3])); r=q[6]
    for a in range(int(np.floor((x0-r+3200)/C)),int(np.floor((x1+r+3200)/C))+1):
        for b in range(int(np.floor((z0-r+3200)/C)),int(np.floor((z1+r+3200)/C))+1):
            c=np.array([(a+.5)*C-3200,(b+.5)*C-3200]); A=q[:2]; AB=q[2:4]-A; t=np.clip(((c-A)@AB)/max(AB@AB,1e-6),0,1); 
            if np.hypot(*(c-A-AB*t))<r+C*.71: cel.setdefault(b*320+a,[]).append(i)
ini=np.zeros(320*320+1,np.int32)
for k,v in cel.items():
    if 0<=k<102400: ini[k+1]=len(v)
ini=np.cumsum(ini).astype(np.int32); li=np.concatenate([np.array(cel[k],np.int32) for k in sorted(cel) if 0<=k<102400])
V,N,U,U2,IX=[np.concatenate(x) for x in (V,N,U,U2,IX)]; ar=[V,N,U,U2,IX,sub,ini,li]; B=b''; of=[]
for a in ar: of.append([len(B),a.nbytes]); B+=a.tobytes()
open(D+'k_caminos.bin','wb').write(B); json.dump(dict(tramos=TR,partes=dict(zip(('v','n','u','u2','ix','sub','ini','li'),of))),open(D+'k_caminos.json','w')); print('tramos',len(TR),'tri',len(IX)//3,len(B)/1e6,'MB; casillas',len(cel),len(li))
p=sub[:,:2]; dh=sub[:,4]-alto(p[:,0],p[:,1]); print('camino sobre terreno, al centro',np.percentile(dh,[0,1,10,50,90,99,100]).round(2))
for s in (-1,1):
    d=sub[:,2:4]-sub[:,:2]; d/=np.hypot(d[:,0],d[:,1])[:,None]; q=p+np.stack([-d[:,1],d[:,0]],1)*(sub[:,6:7]*.97)*s; print(' orilla',np.percentile(sub[:,4]-alto(q[:,0],q[:,1]),[0,1,10,50,90,99,100]).round(2))
