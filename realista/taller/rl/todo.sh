#!/bin/bash
# hornea y empaca una parte: todo.sh k n lista
cd /tmp/claude-0/s/506338123662/scratchpad/gfx; B=$PWD/rl/bk; L=${3:-rl/conf.json}
PG=bake.html timeout 1500 node exp.js bake $L rl/bk $1/$2 > rl/log.bk$1 2>&1
ids=$(python3 -c "import json,sys;print(*[r['id'] for i,r in enumerate(json.load(open('$L'))) if i%$2==$1])")
cd ../real/tool; for i in $ids; do timeout 200 node pack.mjs $B ../glb $i; done > ../../gfx/rl/log.pk$1 2>&1
echo parte $1 lista
