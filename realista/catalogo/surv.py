# ropa gastada y cara con mugre (sin sangre) para los protagonistas
import sys; sys.path.insert(0,'/tmp/claude-0/s/506338123662/scratchpad/gfx')
import numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
from zomb import noise,ss
def go(j):
    a,t,seed=j; r=np.random.default_rng(seed); O='av/'
    for part in('body','head'):
        im=np.asarray(Image.open(f'{O}{a}__{t}_{part}_color.jpg').convert('RGB')).astype(np.float32)/255; n=im.shape[0]; l=(im@[.3,.59,.11])[...,None]
        n1=noise(r,n,5)[...,None]; n2=noise(r,n,26)[...,None]; n3=noise(r,n,90,3)[...,None]
        R,G,B=im[...,0],im[...,1],im[...,2]; sk=(ss(.05,.13,R-G)*ss(-.01,.06,G-B)*ss(.35,.55,R)*(1-ss(.34,.46,R-G)))[...,None]; k=(1-.72*sk)*.9 if part=='body' else .36; out=l+(im-l)*(.80 if part=='body' else .95)
        d=ss(.44,.80,n1*.5+n2*.5)*k; dirt=np.array([.23,.185,.13])*(.6+.8*n3); out=out*(1-.5*d)+dirt*.5*d
        s=ss(.62,.70,n2*.6+n1*.4)*k; out*=1-.24*s; out*=(.93 if part=='body' else .97)
        Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save(f'{O}{a}S__{t}_{part}_color.jpg',quality=93)
    return a
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e: print(*e.map(go,[('Delivery_Male_01','m112',1),('Female_Adult_04','f004',2),('Male_Adult_05','m009',3),('Male_Adult_04','m006',4),('Female_Adult_08','f008',5),('Sports_Female_02','f013',6),('Male_Adult_11','m001',7)]))
