#!/bin/bash
# pis.sh [paso] [all]: piel y armas contra el suelo, 3 procesos
st=${1:-6}; al=${2:-0}; f() { ./run3.sh libd2.js piso.js "{\"step\":$st,\"all\":$al,\"S\":$1}" pv/d0 2>&1 | sed 's/\\n/\n/g' | grep -v cuadros > pv/piso_$2.txt; }
f '[[0,120],[1,102],[2,96],[3,96],[4,96]]' a & f '[[5,120],[6,120],[7,72],[8,120],[9,72]]' b & f '[[10,72],[11,144],[12,84],[13,96],[14,90]]' c & wait; cat pv/piso_a.txt pv/piso_b.txt pv/piso_c.txt
