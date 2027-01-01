# funciones cortas en medio de un renglón: lo que sigue tras ";" queda dentro de ellas. Con "-a" las separa.
import re,glob,sys
arregla='-a' in sys.argv
for f in glob.glob('/ruta/al/taller/app48/**/*.gd',recursive=True):
    L=open(f).read().split('\n'); out=[]; cambio=False
    for n,l in enumerate(L):
        i=0; d=0; q=None; lam=False; corte=None
        while i<len(l):
            c=l[i]
            if q: 
                if c=='\\': i+=1
                elif c==q: q=None
            elif c in '"\'': q=c
            elif c=='#': break
            elif c in '([{': d+=1
            elif c in ')]}': d-=1
            elif d==0 and l.startswith('func(',i) and i>0 and l[:i].strip() and not l.strip().startswith('func'): lam=True
            elif d==0 and c==';' and lam: corte=i; break
            i+=1
        if corte: print(f.split('/')[-1],n+1,l.strip()[:90],' >>> ',l[corte+1:].strip()[:70]); cambio=True
