import sys,glob,os
from PIL import Image,ImageDraw
pre,out,cols,sz=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
fs=sorted(f for p in pre.split(',') for f in glob.glob('tx/'+p+'*.jpg'))
R=(len(fs)+cols-1)//cols; S=Image.new('RGB',(cols*sz,R*(sz+14)),'#222'); d=ImageDraw.Draw(S)
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB'); im.thumbnail((sz-4,sz)); x,y=i%cols*sz,i//cols*(sz+14); S.paste(im,(x,y+14)); d.text((x+2,y+1),os.path.basename(f)[:-4],fill='#ff0')
S.save(out,quality=88); print(out,len(fs),S.size)
