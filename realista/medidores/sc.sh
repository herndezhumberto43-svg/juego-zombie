#!/bin/bash
# sc.sh: mide todas las escenas en 3 procesos
st=${1:-6}; f() { ./run3.sh libd2.js scanrun.js "$1" pv/d0 > pv/d2_$2.log 2>&1; }
f "{\"step\":$st,\"S\":[[0,120],[1,102],[2,96],[3,96],[4,96]]}" a & f "{\"step\":$st,\"S\":[[5,120],[6,120],[7,72],[8,120],[9,72]]}" b & f "{\"step\":$st,\"S\":[[10,72],[11,144],[12,84],[13,96],[14,90]]}" c & wait; for x in a b c; do sed 's/\\n/\n/g' pv/d2_$x.log; done
