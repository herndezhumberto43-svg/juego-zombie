# todas las animaciones de mov.bin en arreglos que Godot lee de un jalón (taller/geo/pasos.*), y los datos de hueso de cada persona
import json,sys,numpy as np
sys.path.insert(0,'/ruta/al/taller/taller'); from mueve import MOV,D,PAR,FS,NB; from preparar import O,Glb,P
usa=[k for k in MOV['clips'] if k[:2] in ('m.','f.')]; q=[]; p=[]; C={}; n=0
for k in usa:
    c=MOV['clips'][k]; d=D[c['o']:c['o']+c['f']*FS].reshape(c['f'],FS); p.append(d[:,:18]/8000); x=d[:,18:].reshape(-1,NB,4)/32767
    for i in range(1,len(x)): s=(x[i]*x[i-1]).sum(-1,keepdims=True)<0; x[i]=np.where(s,-x[i],x[i])
    q.append(x); C[k]={'o':n,'f':c['f'],'d':c['d'],'loop':bool(c.get('loop')),'v':c.get('v',0) or 0}; n+=c['f']
np.concatenate(q).astype(np.float32).tofile(O+'pasos.q'); np.concatenate(p).astype(np.float32).tofile(O+'pasos.p'); json.dump({'clips':C,'par':PAR,'agarres':MOV['grips']},open(O+'pasos.json','w')); print(len(usa),'clips',n,'cuadros'); print(usa); print(json.dumps(MOV['grips'])[:900])
for m in ('p_m','p_f'): x=Glb(P+m+'.glb').j['scenes'][0]['extras']; json.dump({'s':x['s'],'lo':x['lo'],'bind':[round(float(v),7) for b in x['bind'][:NB] for v in b[:7]]},open(O+m+'.hueso.json','w')); print(m,len(x['bind'][0]),len(x['helpers']))
