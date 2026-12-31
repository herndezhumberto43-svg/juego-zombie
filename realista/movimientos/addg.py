import json,re,sys
s=open('grips.js').read(); O=json.loads(s[s.index('{'):s.rindex(';')]); m=re.search(r'"JSON(.*)"\n',open(sys.argv[1]).read()); N=json.loads(json.loads('"'+m.group(1)+'"')); O.update(N); open('grips.js','w').write('window.GRIPS = '+json.dumps(O,separators=(',',':'))+';\n'); print('ok',list(N))
