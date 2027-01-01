# junta lo que se mueve o espera (vehículos, animales, infectados encerrados, cuerpos) y acomoda los vehículos donde de verdad caben
import json,math
D='/ruta/al/taller/mapa/datos/'
A=[json.load(open(D+f'vivos{i}_datos.json')) for i in (0,1)]; S=json.load(open(D+'k_sitios.json')); c=S['cajas']; B=[]
L=[(k,v) for k,v in c.items()] if isinstance(c,dict) else list(enumerate(c))
for k,v in L:
    if isinstance(v,dict): v=v.get('c',v)
    for b in (v if v and isinstance(v[0],list) else [v[i:i+6] for i in range(0,len(v),6)]): B.append(b)
print('cajas',len(B),B[0]); T={'sedan':(4.5,1.78),'suv':(4.7,1.92),'pickup':(5.3,1.92),'van':(4.9,1.92)}
def libre(x,z,ry,hl,hw):
    u=(math.cos(ry),-math.sin(ry)); w=(math.sin(ry),math.cos(ry))
    for b in B:
        cx,cz,hx,hz=(b[0]+b[1])/2,(b[2]+b[3])/2,abs(b[1]-b[0])/2,abs(b[3]-b[2])/2; dx,dz=x-cx,z-cz
        if abs(dx)>hx+4 or abs(dz)>hz+4 or b[4]-b[5]<.5: continue
        if abs(dx*u[0]+dz*u[1])<hl+hx*abs(u[0])+hz*abs(u[1]) and abs(dx*w[0]+dz*w[1])<hw+hx*abs(w[0])+hz*abs(w[1]) and abs(dx)<hx+hl*abs(u[0])+hw*abs(w[0]) and abs(dz)<hz+hl*abs(u[1])+hw*abs(w[1]): return False
    return True
C=[]
for d in A:
    for _,k,t,x,z,ry,o in d['carros']:
        for dx,dz in [(0,0),(4,0),(-4,0),(0,4),(0,-4),(7,3),(-7,-3),(3,-7),(-3,7),(10,0),(0,10)]:
            if libre(x+dx,z+dz,ry,T[t][0]/2+.3,T[t][1]/2+.3): break
        else: print('sin lugar',k); continue
        C.append([k,t,round(x+dx,2),round(z+dz,2),round(ry,3),round(o['fuel'],3),o.get('col',-1)]); print(k,t,(dx,dz),C[-1][2:5])
V={'carros':C,'esperan':[e[1:] for d in A for e in d['esperan']],'cuerpos':[e[1:] for d in A for e in d['cuerpos']],'bichos':[b[1:] for d in A for b in d['bichos']]}
json.dump(V,open(D+'vivos.json','w')); print({k:len(v) for k,v in V.items()}, V['bichos'][:2])
