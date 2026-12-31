import re,json,sys,glob
s=open('grips3.js').read(); i=s.index('{'); G,e=json.JSONDecoder().raw_decode(s[i:]); D=json.JSONDecoder(); n0=len(G)
for f in sys.argv[1:]:
    t=open(f).read(); k=t.rfind('\n"'); j=t.find('"{') if k<0 else t.index('"',k)
    raw,_=D.raw_decode(t[j:]); raw=raw[raw.index('{'):]; N=json.loads(raw)
    for a,b in N.items():
        if G.get(a)!=b: print('cambia',a); G[a]=b
open('grips3.js','w').write(s[:i]+json.dumps(G,separators=(',',':'))+s[i+e:]); print(n0,len(G))
