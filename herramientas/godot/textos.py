# saca los textos en español del código que podrían verse en pantalla
import re,glob,json
G='/ruta/al/taller/app10/'; S={}
for f in sorted(glob.glob(G+'*.gd')):
    b=f.split('/')[-1]
    if b in ('idioma.gd','creditos.gd','arranque.gd','prueba.gd'): pass
    s=open(f).read(); i=0; n=len(s)
    while i<n:
        c=s[i]
        if c=='#': i=s.find('\n',i); i=n if i<0 else i; continue
        if c in '"\'':
            k=i+1; t=''
            while s[k]!=c:
                if s[k]=='\\': t+={'n':'\n','t':'\t'}.get(s[k+1],s[k+1]); k+=2
                else: t+=s[k]; k+=1
            S.setdefault(t,(b,s.count('\n',0,i)+1)); i=k+1; continue
        i+=1
def vale(t):
    if not re.search('[A-Za-zÁÉÍÓÚáéíóúñ]',t): return False
    if re.match(r'^(res|user)://',t) or re.match(r'^[a-z0-9_./\-%:*]+$',t) and not re.search('[áéíóúñ]',t): return False
    return True
L=[]
for t,(b,n) in S.items():
    if vale(t): L.append([t,b,n])
json.dump(L,open('/ruta/al/taller/nuevo/textos.json','w'),ensure_ascii=False,indent=0); print(len(S),len(L))
