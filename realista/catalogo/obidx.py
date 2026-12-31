import gzip,json,re,urllib.request,sys
from concurrent.futures import ThreadPoolExecutor
KW=re.compile(r'\b(cars?|sedan|pickup|pick-up|truck|van|minivan|suv|jeep|bus|ambulance|police|firetruck|vehicles?|motorcycle|motorbike|wreck\w*|crash\w*|rust\w*|burn\w*|abandon\w*|destroy\w*|damag\w*|ruin\w*|apocaly\w*|collaps\w*|derelict|building|house|apartments?|skyscraper|store|shop|gas ?station|warehouse|hospital|motel|backpack|rucksack|survivor|zombie|rubble|debris|beanie|garage|trailer|rv|camper|tank|humvee|helicopter|hatchback|coupe|taxi)\b',re.I)
UA={'User-Agent':'model-index/1.0'}
def one(i):
    u=f'https://huggingface.co/datasets/allenai/objaverse/resolve/main/metadata/{i//1000:03d}-{i%1000:03d}.json.gz'
    for t in range(3):
        try: d=json.loads(gzip.decompress(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=50).read())); break
        except Exception as e:
            if t==2: return i,repr(e)[:90],[],0
    o=[]
    for k,v in d.items():
        if v.get('license') not in('by','cc0') or v.get('isAgeRestricted'): continue
        tg=[t['name'] for t in v.get('tags',[])]; s=(v.get('name') or '')+' '+' '.join(tg)
        if not KW.search(s.replace('-',' ').replace('_',' ')): continue
        g=(v.get('archives') or {}).get('glb') or {}
        o.append(dict(u=k,n=v.get('name'),t=tg,l=v['license'],f=v.get('faceCount') or 0,tc=g.get('textureCount') or 0,tr=g.get('textureMaxResolution') or 0,s=g.get('size') or 0,lk=v.get('likeCount') or 0,vw=v.get('viewCount') or 0,sp=bool(v.get('staffpickedAt')),us=(v.get('user') or {}).get('username'),d=(v.get('description') or '')[:400],c=[c['name'] for c in v.get('categories',[])],i=i))
    return i,'',o,len(d)
a,b=int(sys.argv[1]),int(sys.argv[2]); R=[]; n=0
with ThreadPoolExecutor(6) as e:
    for i,err,o,m in e.map(one,range(a,b)):
        R+=o; n+=m
        if err: print(i,err)
json.dump(R,open(f'ob/ix{a}.json','w')); print(a,b,n,len(R))
