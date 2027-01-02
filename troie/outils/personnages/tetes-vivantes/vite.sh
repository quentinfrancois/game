#!/bin/bash
# vite.sh noms : assemble seulement, mesure le temps
cd /tmp/mh2; python3 assemble.py "$@" > tout.log 2>&1; grep -av "^ongles\|^buste\|^toile\|^décol" tout.log | cut -c1-220 | tail -12
