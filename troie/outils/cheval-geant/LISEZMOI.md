# Le cheval de Troie en marche

Un colosse de planches de seize mètres : chaque planche, chaque clou, chaque collier de bronze est un volume calculé, puis tout est « cuit » en quatre corps légers et deux images.
Les scripts tournent avec Python, numpy, scipy, scikit-image, Pillow et le module `bpy` (Blender), depuis un dossier de travail `/tmp/ch` où l'on copie ce dossier.

1. `corps.py` : le vrai cheval du jeu, remis debout et symétrique ; il donne les proportions. `forme.py` : son volume, dont on mesure la distance en tout point.
2. `pieces.py` : les pièces (tronc bordé comme une coque, encolure en colliers, tête et masque, jambes, sabots, queue articulée, trappe du ventre, cordes, housse) et leurs os. `cuire_vol.py` les calcule et écrit `pieces.pkl`.
3. `matieres.py` : le bois, les joints, les clous, le bronze martelé, l'émail bleu, l'étoffe et son galon grec.
4. `cuire.py 2048` : quatre finesses, dépliage, puis les deux images (une minute). Le bleu de l'image de relief dit la matière, voir l'en-tête de `jeu/troievue.js`.
5. `exporter.py` écrit `donnees/cheval-troie.*`. Puis `node troie/outils/tasser.mjs` et `versions.mjs`.

`voir.py` et `voir2.py cote,trois,tete 900` font des images de contrôle. `planche.sh "tCabre@.4,tCabre@.56" trois 2 sortie.jpg` montre les gestes, écrits dans `jeu/gestestroie.js` ; `essai.mjs` vérifie qu'aucun sabot ne s'enfonce.
Dans le jeu : la conduite est dans `jeu/chevaltroie.js`, l'image dans `jeu/troievue.js`. Il n'est chargé que pour le mode test.
