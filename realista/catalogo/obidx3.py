import gzip,json,re,urllib.request,sys
from concurrent.futures import ThreadPoolExecutor
KW=re.compile(r'\b(shotgun|revolver|crossbow|bow|sniper|rifle|ak ?47|m4|ar ?15|pistol|handgun|smg|uzi|molotov|grenade|spear|katana|sledgehammer|shovel|pickaxe|flashlight|chainsaw|gas ?mask|deer|stag|cow|bull|pig|boar|dog|german shepherd|wolf|rabbit|hare|chicken|hen|rooster|crow|raven|horse|fox|bear|goat|sheep|rat|vulture|coyote|tent|campfire|bonfire|sleeping bag|sandbags?|watchtower|guard tower|workbench|generator|jerry ?can|fuel can|gas ?can|vending|gas ?pump|shopping cart|dumpster|trash|garbage|fridge|refrigerator|medkit|first aid|canned|ammo|barbed wire|barricade|traffic light|street ?light|phone booth|airplane|plane crash|crashed plane|military crate|bunk bed|radio|canoe|boat)\b',re.I)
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
        o.append(dict(u=k,n=v.get('name'),t=tg,l=v['license'],f=v.get('faceCount') or 0,tc=g.get('textureCount') or 0,tr=g.get('textureMaxResolution') or 0,s=g.get('size') or 0,lk=v.get('likeCount') or 0,vw=v.get('viewCount') or 0,sp=bool(v.get('staffpickedAt')),us=(v.get('user') or {}).get('username'),d=(v.get('description') or '')[:400],an=v.get('animationCount') or 0,c=[c['name'] for c in v.get('categories',[])],i=i))
    return i,'',o,len(d)
a,b=int(sys.argv[1]),int(sys.argv[2]); R=[]; n=0
with ThreadPoolExecutor(6) as e:
    for i,err,o,m in e.map(one,range(a,b)):
        R+=o; n+=m
        if err: print(i,err)
json.dump(R,open(f'ob3/ix{a}.json','w')); print(a,b,n,len(R))
