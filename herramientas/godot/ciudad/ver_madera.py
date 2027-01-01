import json,numpy as np; from PIL import Image,ImageDraw
A='/ruta/al/taller/arbol/'; I=json.load(open(A+'arboles.json')); b=open(A+'arboles.bin','rb').read(); W=Image.new('RGB',(1500,700),(190,205,225))
for k,(nm,an) in enumerate((('arb0_0a',0),('arb0_0a',90),('arb0_0b',0))):
    o,n=I[nm][0]; P=np.frombuffer(b,'<f4',n*3,o).reshape(-1,3); o,n=I[nm][2]; U=np.frombuffer(b,'<f4',n*2,o).reshape(-1,2); m=((U[:,0]>=.5)&(U[:,1]>=.5)).reshape(-1,3).all(1); T=P.reshape(-1,3,3)[m]; a=np.radians(an); R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); T=T@R.T; d=ImageDraw.Draw(W); nn=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); nn/=np.maximum(np.linalg.norm(nn,axis=1),1e-9)[:,None]
    for t in np.argsort(T[:,:,2].mean(1)): g=int(60+110*abs(nn[t]@[.5,.5,.7])); d.polygon([(250+500*k+p[0]*45,680-p[1]*72) for p in T[t]],fill=(g,int(g*.85),int(g*.7)))
W.save(A+'ver4.jpg')
