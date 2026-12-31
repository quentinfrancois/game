# La carte du monde

`troie/monde/` (la carte, son masque, ses nuages et les images des lieux) vient de ces scripts Python.
Ils lisent et écrivent tous dans `/tmp/w` : y copier ce dossier, y lancer les commandes, et donner le dossier du jeu dans la variable `TROIE`.
Il faut `bpy` 5.x, numpy, scipy, opencv-python, pillow, rasterio, OpenEXR, puis torch, diffusers et transformers pour la peinture.

1. Le vrai pays : `relief.py` (hauteurs, Terrain Tiles) et `sat.py` (couleurs vues du ciel, ESA WorldCover).
2. Le terrain de la carte : `sol.py 3600` le déforme pour agrandir la Grèce et poser chaque lieu au bon endroit (`geo.py`, `lieux3d.py`), puis `peindre.py` modèle les collines des lieux (`modeler.py`), enlève les villes d'aujourd'hui et choisit les tons.
3. Le rendu, en douze tuiles : `TUILES=4x3 LAVE=1.1 OBJETS=/tmp/w/objets.py PAS=1 python rendu.py 4096 22 /tmp/w/base`.
   Le masque : la même commande avec `MASQUE=1`, `4` échantillons et `/tmp/w/masq`, puis `masque.py $TROIE/monde/masque.png`.
4. Un gros plan par lieu : `CROPS=/tmp/w/crops.json LAVE=1.1 OBJETS=/tmp/w/objets.py PAS=1 python rendu.py 1024 16 /tmp/w/d`.
5. La peinture, guidée par la profondeur pour ne pas toucher aux formes : `terrain.py 3` refait les montagnes et les côtes par carrés, `decor.py 3` refait chaque lieu à partir de son gros plan.
   Modèles : RealVisXL V5 Lightning dans `/tmp/w/rv`, ControlNet Union SDXL « promax » dans `/tmp/w/cn`.
6. L'assemblage : `choix.json` dit quelle graine garder pour chaque lieu (`0` : garder le rendu), puis `finir.py base $TROIE/monde/carte.webp`.
7. Les images des fiches : `cinema.py 21` les imagine comme des plans de film (essayer plusieurs graines). Quand la composition compte (Troie, Rhodes, Charybde, le Cyclope), `epopee.py 11` repeint l'ancienne illustration (dans `/tmp/w/anc`, à reprendre dans l'historique de git avant le 31 décembre 2026) d'après sa profondeur, tirée par Depth Anything V2 Small. `choix_images.json` dit quelle graine garder, `poser.py` les met dans le jeu.
8. `ancres.py` écrit `jeu/ancres.js`, `nuages.py` les nuages. Finir par `node troie/outils/versions.mjs`.

À savoir :
- `PAS` doit valoir 1 partout : les maisons, les arbres et les nefs sont semés d'après le terrain, un autre pas les déplace.
- La peinture prend 10 Go de mémoire : jamais en même temps qu'un rendu.
- Le masque : rouge, la distance au rivage (racine carrée) ; vert, la lave ; bleu, la mer. `jeu/atlas.js` y dessine la houle, l'écume et les lueurs.
- Quand une image change, augmenter le `?v=` dans `jeu/atlas.js` et `jeu/accueil.js`.
