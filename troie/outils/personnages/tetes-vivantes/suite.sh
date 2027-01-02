#!/bin/bash
# attend la fin de l'assemblage, range les données et relance le banc
for i in $(seq 1 60); do grep -q "Mo" /tmp/mh2/tout.log && break; sleep 1; done
cd /home/user/game/troie && node outils/tasser.mjs nymphes | tail -1; /tmp/banc/partir2.sh 7712 ipad "$(cat /tmp/t/R.json)" 1
