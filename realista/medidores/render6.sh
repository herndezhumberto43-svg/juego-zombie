#!/bin/bash
d=fr6/v; for w in "0-120 5000-5120 9000-9072 12000-12084 3000-3096" "1000-1102 6000-6120 10000-10072 13000-13096 14000-14090" "2000-2096 4000-4096 7000-7072 8000-8120 11000-11144"; do n=$((n+1)); (for k in 1 2 3; do timeout -s KILL 1500 node an4.js final_run6.js null $d $w > fr6.$n.log 2>&1 && break; done) & done; wait; echo listo > fr6.fin
