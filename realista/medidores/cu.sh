#!/bin/bash
# cu.sh carpeta json lib "A" "B" "C"
d=$1; j="$2"; l=$3; shift 3; n=0; for a in "$@"; do n=$((n+1)); (./run3.sh $l cu.js "$j" $d $a > $d.$n.log 2>&1) & done; wait; grep -hE "ERR|Error" $d.*.log | cut -c1-300
