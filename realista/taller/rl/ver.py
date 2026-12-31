import sys,glob,numpy as np
from PIL import Image
i=sys.argv[1]; W=[]
for k in 'cno':
    f=glob.glob(f'rl/bk/{i}.{k}.*')[0]; S=int(f.split('.')[-1]); a=np.fromfile(f,np.uint8).reshape(S,S,4); W.append(Image.fromarray(a[...,:3]).resize((900,900)))
    if k=='c' and a[...,3].min()<250: W.append(Image.fromarray(a[...,3]).convert('RGB').resize((900,900)))
S=Image.new('RGB',(900*len(W),900)); [S.paste(w,(900*j,0)) for j,w in enumerate(W)]; S.save(f'rl/out/at_{i}.jpg',quality=85)
