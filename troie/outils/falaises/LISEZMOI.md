# Les falaises et les montagnes du pays

- `jeu/parois.js` : le tracé (`TRACE`, un point tous les 30 mètres environ : x, z, hauteur comptée depuis le sol au pied). La plaine est toujours à main droite. Les falaises font 12 à 30 mètres : plus hautes, elles sortent de l'écran et cachent la plaine.
- `node socle.mjs` mesure le sol du jeu au pied du tracé (`socle.json`). À relancer si le relief de la plaine change près des falaises.
- `python3 sculpter.py` lit ce tracé et ce sol, et écrit `donnees/falaises.bin` (maille), `falaises.json` (tailles, végétation des marches), `falaises.webp` (quatre couches de colonnes ; dans chacune : pentes, creux, soleil) et `jeu/parois-pied.js` (pied réel, crête, recul de la crête, sol au pied). La roche : de grands pans fendus de haut en bas, des bancs coupés en blocs, un premier étage raide d'au moins 8 mètres, puis des marches herbues. Option : `apercu` (une image, rien d'écrit).
- `python3 monts.py` écrit `donnees/monts.webp` (hauteur = valeur × 900 − 20 mètres, sur 2,6 kilomètres) et `monts-relief.webp` (pentes, creux).
- Il faut numpy, scipy, numba et Pillow. Compter une demi-minute.
- Le plateau est du vrai terrain (`massif` dans `jeu/monde.js`) : il monte à l'abri de la roche, affleure 5 mètres derrière la crête et roule en collines jusqu'aux montagnes.
- Le soleil est gravé dans la roche : si `SOLEIL` change dans `jeu/lumiere.js`, changer `S` dans `sculpter.py` et relancer.
- Après un changement : augmenter `V` dans `jeu/falaises.js` ou `?v=` dans `image` (`jeu/nature.js`), puis `node outils/versions.mjs`.
- Mines et carrières (`contre` dans `jeu/monde.js`) se posent seules au pied de la roche. `masque` (`jeu/nature.js`) efface la roche, le plateau et ses arbres quand ils cachent la plaine vue du ciel. Dans la campagne, une falaise se découvre avec la terre qui est à son pied (`LIEN` dans `jeu/brume.js`).
- La cascade (`jeu/cascade.js`) part de `h0`, un peu sous la crête : à revoir si la hauteur de la gorge change.
