# Le feu du jeu

Deux films de 64 images qui bouclent : `flamme` (haute et étroite) et `nappe` (large, pour les toits et le sol).
`jeu/flammes.js` les affiche, `jeu/lueurs.js` choisit où et éclaire autour.

    gcc -Ofast -march=native -fopenmp -shared -fPIC porter.c -o porter.so
    python3 brasier.py flamme 1 1.5 flamme.npz 4 rx=25 apport=.9 perte=.006 dif=.03 conf=.16
    python3 brasier.py nappe  2 1.3 nappe.npz  4 apport=.9 perte=.006 dif=.03 conf=.16
    python3 planche.py flamme ../../donnees flamme.npz
    python3 planche.py nappe  ../../donnees nappe.npz

Il faut numpy, scipy, numba et Pillow. Compter une dizaine de minutes par film sur quatre cœurs.
Puis changer le `?v=` des films dans `jeu/flammes.js` et relancer `outils/versions.mjs`.
