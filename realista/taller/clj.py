import re,json
for w in 'mfz':
    t=open(f'pv/cl/{w}.log').read(); j=t.index('"JSON'); raw,_=json.JSONDecoder().raw_decode(t[j:]); J=json.loads(raw[4:]); json.dump(J,open(f'pv/cl/{w}.json','w')); print(w,len(J['clips']))
