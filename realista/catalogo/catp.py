import glob,os,numpy as np
from PIL import Image,ImageDraw
R='/home/user/microsoft/microsoft-rocketbox/Assets/Avatars/'
for tag,g in (('H',['Adults/Male_Adult*','Professions/Construction_Male*','Professions/Wood*','Professions/Sports_Male*','Professions/Military_Male*','Professions/Gardener*']),('M',['Adults/Female_[AP]*','Professions/*Female*'])):
    F=[f for p in g for f in sorted(glob.glob(f'{R}{p}/*.png'))]; n=14; W,H=130,330
    m=Image.new('RGB',(n*W,((len(F)+n-1)//n)*H),'#444')
    for i,f in enumerate(F):
        a=Image.open(f).convert('RGB').crop((0,0,1280,720)); a=a.crop((470,40,810,720)) if 0 else a
        b=np.asarray(a.convert('L')).astype(int); e=np.abs(b-b[5,5])>14; xs=np.where(e.sum(0)>25)[0]; 
        a=a.resize((int(1280*305/720),305)); 
        cx=a.width//2; a=a.crop((cx-W//2,0,cx+W//2,305)); x,y=i%n*W,i//n*H; m.paste(a,(x,y+22)); ImageDraw.Draw(m).text((x+4,y+4),os.path.basename(f)[:-4],fill='white')
    m.save(f'cat_{tag}.jpg',quality=88)
Image.open(f'{R}Adults/Male_Adult_07/Male_Adult_07.png').convert('RGB').resize((640,360)).save('v.jpg')
