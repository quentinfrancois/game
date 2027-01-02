#!/bin/bash
# tout.sh noms… : assemble, range, relance
cd /tmp/mh2 && python3 assemble.py "$@" > tout.log 2>&1; tail -2 tout.log | cut -c1-200; cd /home/user/game/troie && node outils/tasser.mjs nymphes | tail -1; /tmp/banc/partir2.sh ${PORT:-7712} ipad "$(cat /tmp/t/R.json)" 1
