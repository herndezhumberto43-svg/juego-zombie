#!/bin/bash
cat lib.js grasp.js > libw.js; ./run3.sh libw.js wbake.js '["golpe","corre","cae"]' pv/b > pv/b/w1.log 2>&1 & ./run3.sh libw.js wbake.js '["B","C"]' pv/b > pv/b/w2.log 2>&1 & wait; grep -hE "^@|rror" pv/b/w1.log pv/b/w2.log | cut -c1-300
python3 - <<'P'
import json,re
s=open('grips.js').read(); O=json.loads(s[s.index('{'):s.rindex(';')])
for w in 'w1','w2':
    m=re.search(r'"JSON(.*)"\n',open(f'pv/b/{w}.log').read()); O.update(json.loads(json.loads('"'+m.group(1)+'"')))
open('grips.js','w').write('window.GRIPS = '+json.dumps(O,separators=(',',':'))+';\n')
P
./mk.sh
