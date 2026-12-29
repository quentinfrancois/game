# lot.sh nom … : coque, planche des cheveux, quatre à la fois
cd /tmp/tete3d; /tmp/vm/bin/python -I cheveux.py "$@"; printf '%s\n' "$@" | OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 xargs -P 4 -I{} /tmp/vm/bin/python -I peindre.py 2 {}
