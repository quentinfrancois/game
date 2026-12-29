# L'affineur : comment il apprend

`jeu/affineur.js` dessine la scène en petit puis l'agrandit. `jeu/affineur-poids.js` contient ce que son petit réseau a appris.

1. Servir le dossier qui contient `game/` sur le port 8124 et `game/` sur le port 8123, dans un dossier de travail à part où ces outils sont copiés sous le nom `essai/`.
2. `nav.sh 9401` et `nav.sh 9402` ouvrent deux navigateurs (rendu sans carte graphique, donc lent).
3. `filmer.cjs pan pres loin zoom` enregistre les scènes de `scenes.cjs` : petites images, profondeur, mouvement, et une référence lissée huit fois. Trois à cinq minutes par scène.
4. `apprendre.py pan,pres,loin 16 res.npz` entraîne le réseau (JAX, sans carte graphique, environ un quart d'heure). `zoom` n'est jamais montrée au réseau : elle sert à le juger.
5. `exporter.py res.npz` écrit `jeu/affineur-poids.js`. Lancer ensuite `outils/versions.mjs`.
6. `essayer.cjs` rejoue une scène dans le navigateur avec le vrai code du jeu, `mesurer.py` compare à la référence.

`modele.py` doit rester la copie exacte des calculs de `jeu/affineur.js` : l'écart entre les deux se vérifie avec `essayer.cjs`.
