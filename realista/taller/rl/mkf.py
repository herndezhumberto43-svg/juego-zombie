import json,sys
C={r['id']:r for r in json.load(open('rl/conf.json'))}; PAL=['#5b6a58','#8a8d92','#1f3a5a','#7a1a16','#b8a27a','#1c1d20','#d9d7cf','#6a3a22']
ids=sys.argv[2:]; json.dump([{'id':i,'archivo':f'/tmp/claude-0/s/506338123662/scratchpad/real/glb/{i}.glb','color':PAL[j%8] if C[i].get('tint') else '#fff'} for j,i in enumerate(ids)],open(sys.argv[1],'w'))
