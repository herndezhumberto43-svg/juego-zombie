#!/bin/bash
cat guns.js grips.js rig.js arms.js poses.js scenes.js scenes2.js samp.js grasp.js bakecfg.js > libb.js
b() { ./run3.sh libb.js bake.js "$1" pv/b > pv/b/$2.log 2>&1; }
b '{"w":"ak"}' ak & b '{"w":"pistola"}' pistola & (b '{"w":"escopeta","c":["p2"]}' escopeta; b '{"w":"machete","c":["p1"]}' machete) & b '{"w":"rifle","c":["p2"]}' rifle & wait; grep -hE "^@|ERR" pv/b/{ak,pistola,escopeta,rifle,machete}.log | cut -c1-${1:-260}
python3 - <<'P'
import json,re
O={}
for w in ['ak','pistola','escopeta','rifle','machete']:
    t=open(f'pv/b/{w}.log').read(); m=re.search(r'"JSON(.*)"\n',t); O.update(json.loads(json.loads('"'+m.group(1)+'"')))
open('grips.js','w').write('window.GRIPS = '+json.dumps(O,separators=(',',':'))+';\n')
P
./mk.sh
