# L'affineur : comment il apprend

`jeu/affineur.js` dessine la scène en petit puis l'agrandit. `jeu/affineur-poids.js` contient ce que son petit réseau a appris.

1. Servir le dossier qui contient `game/` sur le port 8124 et `game/` sur le port 8123, dans un dossier de travail à part où ces outils sont copiés sous le nom `essai/`.
2. `nav.sh 9401` et `nav.sh 9402` ouvrent deux navigateurs (rendu sans carte graphique, donc lent).
3. `ECH=m50,m65 filmer.cjs pan2 pres2 loin2 zoom2`, puis `avancer.cjs 26` (la bataille avance de 26 secondes) et `filmer.cjs choc choc2` enregistrent les scènes de `scenes.cjs` : petites images (m50 : la moitié de la finesse, m65 : 65 %), profondeur, mouvement, et une référence lissée huit fois. Trois à cinq minutes par scène.
4. `apprendre.py pan2,pres2,loin2,zoom2,choc,choc2 24 res.npz [départ.npz]` entraîne le réseau aux deux finesses (JAX, sans carte graphique, une demi-heure). `galop`, une mêlée filmée avec `ECH=m50,m67`, n'est jamais montrée au réseau : elle sert à le juger. Sans mêlée dans les scènes apprises, le réseau y fait moins bien qu'un simple étirement.
5. `exporter.py res.npz` écrit `jeu/affineur-poids.js`. Lancer ensuite `outils/versions.mjs`.
6. `essayer.cjs` rejoue une scène dans le navigateur avec le vrai code du jeu, `mesurer.py` compare à la référence.

`modele.py` doit rester la copie exacte des calculs de `jeu/affineur.js` : l'écart entre les deux se vérifie avec `essayer.cjs`.
