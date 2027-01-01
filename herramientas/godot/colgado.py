import re,glob
for f in glob.glob('/ruta/al/taller/app48/**/*.gd',recursive=True):
    L=open(f).read().split('\n')
    for i in range(len(L)-1):
        m=re.match(r'(\t*)(if|elif|for|while)\b',L[i]); k=L[i+1]
        if m and re.match(r'(\t*)(elif|else)\b',k) and len(re.match(r'\t*',k)[0])==len(m[1]) and re.search(r'[:;] *(if|for) ',L[i]): print(f.split('/')[-1],i+1,L[i].strip()[:110],'->',k.strip()[:40])
