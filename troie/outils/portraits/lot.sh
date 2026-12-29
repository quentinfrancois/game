#!/bin/bash
# lot.sh vite|beau noms… : deux portraits à la fois
cd /tmp/vi; M=$1; shift; printf '%s\n' "$@" | setsid xargs -P 2 -I{} sh -c "/tmp/vb/bin/python -u persos.py {} $([ $M = vite ] && echo vite) $(cat VIF 2>/dev/null) > {}.log 2>&1" > /dev/null 2>&1 &
