# Les falaises et les montagnes du pays

- `jeu/parois.js` : le tracé (`TRACE`, un point tous les 30 mètres environ : x, z, hauteur). La plaine est toujours à main droite.
- `python3 sculpter.py` lit ce tracé et écrit `donnees/falaises.bin` (maille), `falaises.json` (tailles, végétation), `falaises.webp` (pentes, creux, soleil, quatre bandes grises) et `jeu/parois-pied.js` (où le pied de la roche se trouve vraiment). Même recette de roche que la gorge de l'accueil (`outils/canyon/falaise.py`). Options : `brouillon` (deux fois moins fin), `apercu` (une image, rien d'écrit dans la maille).
- `python3 monts.py` écrit `donnees/monts.webp` (hauteur = valeur × 900 − 20 mètres, sur 2,6 kilomètres) et `monts-relief.webp` (pentes, creux).
- Il faut numpy, scipy, numba et Pillow. Compter une demi-minute.
- Le soleil est gravé dans la roche : si `SOLEIL` change dans `jeu/lumiere.js`, changer `S` dans `sculpter.py` et relancer.
- Après un changement : augmenter `V` dans `jeu/falaises.js` ou `?v=` dans `image` (`jeu/nature.js`), puis `node outils/versions.mjs`.
- Mines, carrières (`contre` dans `jeu/monde.js`) se posent seules au pied de la roche. `masque` (`jeu/nature.js`) efface la roche quand elle cache la plaine vue du ciel.
