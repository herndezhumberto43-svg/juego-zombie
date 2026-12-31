import glob,os
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
R='/home/user/microsoft/microsoft-rocketbox/Assets/Avatars/'; O='/tmp/claude-0/s/506338123662/scratchpad/gfx/av/'
os.makedirs(O,exist_ok=True)
def c(f):
    a=f.split('/')[-3]; n=os.path.basename(f)[:-4]; im=Image.open(f); op='opacity' in n or im.mode=='RGBA'
    o=f'{O}{a}__{n}'+('.png' if 'opacity' in n else '.jpg'); s=im.size
    (im if o.endswith('png') else im.convert('RGB')).save(o,quality=93); return a,n,s,im.mode
with ThreadPoolExecutor(4) as e:
    for r in e.map(c,sorted(glob.glob(R+'*/*/Textures/*.tga'))): print(*r)
