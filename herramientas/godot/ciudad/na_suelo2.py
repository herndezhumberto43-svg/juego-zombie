import sys; sys.path[:0]=['.']
import numpy as np,json,collections; import cuenta_na as cn; from PIL import Image
D='datos/'; X0,Z0=-2860,620; P=.25; Q=np.load(D+'n_suelo.npz'); h=Q['h']; c=Q['c']; H,W=h.shape; x=(np.arange(W)+.5)*P+X0; z=(np.arange(H)+.5)*P+Z0; X,Z=np.meshgrid(x,z)
na=json.load(open(D+'n0_datos.json'))['na']; AVE=np.array(na['ave']); STR=np.array(na['str']); AW,SW=18,12; gv=na['gv']; pk=na['pk']
ib=np.searchsorted(AVE,X,side='right')-1; jb=np.searchsorted(STR,Z,side='right')-1; ok=(ib>=0)&(ib<len(AVE)-1)&(jb>=0)&(jb<len(STR)-1); i=ib.clip(0,len(AVE)-2); j=jb.clip(0,len(STR)-2)
b=ok&(X>=AVE[i]+AW/2)&(X<=AVE[i+1]-AW/2)&(Z>=STR[j]+SW/2)&(Z<=STR[j+1]-SW/2)
d=np.array([gv['bx']-gv['ax'],gv['bz']-gv['az']]); L=np.hypot(*d); d/=L; t=np.clip((X-gv['ax'])*d[0]+(Z-gv['az'])*d[1],0,L); g=np.hypot(X-gv['ax']-d[0]*t,Z-gv['az']-d[1]*t); park=(X>pk['x0'])&(X<pk['x1'])&(Z>pk['z0'])&(Z<pk['z1']); cu=np.where(park,.18,np.where(b&(g>=gv['w']/2),.18,0))
ro=np.zeros(h.shape,bool)
for q in cn.Cu: ro[int((q['z0']-Z0)/P):int((q['z1']-Z0)/P)+1,int((q['x0']-X0)/P):int((q['x1']-X0)/P)+1]=1
e=np.where(h>0,h,3.0)-(3+cu); 
for n,m in (('cuartos',ro),('parque',park&~ro),('manzanas',b&~park&~ro),('calles',~b&~park&~ro&(X>-2689)&(X<-1571)&(Z>774)&(Z<2726)),('afuera',~ro&~((X>-2689)&(X<-1571)&(Z>774)&(Z<2726)))): print(n,m.sum(),collections.Counter(np.round(e[m],2).tolist()).most_common(14))
im=np.zeros(h.shape+(3,),np.uint8); im[...,0]=np.clip(128+e*400,0,255); im[...,1]=np.where(ro,160,60); im[...,2]=np.clip(h-2.9,0,1)*255; Image.fromarray(im[::4,::4]).save('/ruta/al/taller/nuevo/suelo_na.png')
from scipy.ndimage import label,find_objects
m=(h==0)&(X>-2680)&(X<-1600)&(Z>800)&(Z<2720); la,n=label(m); print('huecos en la cuadrícula',m.sum(),n); sz=np.bincount(la.ravel())[1:]
for k in np.argsort(-sz)[:12]: s=find_objects(la)[k]; print(sz[k]*P*P,'m2 x',s[1].start*P+X0,s[1].stop*P+X0,'z',s[0].start*P+Z0,s[0].stop*P+Z0)
m=(h==0)&(X>-2689)&(X<-1571)&(Z>774)&(Z<2726)&~((X>-2680)&(X<-1600)&(Z>800)&(Z<2720)); print('huecos en la orilla',m.sum()*P*P)
