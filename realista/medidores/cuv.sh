#!/bin/bash
# cuv.sh nombre json escala "A" "B" "C": acercamientos y hoja
n=$1; j="$2"; e=$3; shift 3; d=pv/z_$n; mkdir -p $d; for x in $d/*.jpg; do [ -e "$x" ] && mv "$x" pv/old/ ; done; ./cu.sh $d "$j" libd2.js "$@"; python3 - $d $n $e <<'P'
import glob,sys
from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'/*.jpg')); I=[Image.open(x) for x in f]; w,h=I[0].size; e=float(sys.argv[3])
m=Image.new('RGB',(w,h*len(I))); [m.paste(x,(0,i*h)) for i,x in enumerate(I)]; m=m.resize((int(w*e),int(h*len(I)*e))); m.save(f'pv/x/{sys.argv[2]}.jpg',quality=86); print(m.size)
P
