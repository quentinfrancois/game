# La gorge aux colosses

Les images de l'accueil (`troie/canyon/`) viennent de ces scripts Blender (module `bpy` 5.x, avec numpy, scipy, scikit-image, pillow et OpenEXR).
Ils lisent et écrivent tous dans `/tmp/st` : y copier ce dossier avant de commencer.

1. Le visage : `Plato.fbx` et `Plato_normals.png`, du dépôt public keijiro/ThreeDScans, dans `/tmp/scan/f`, puis `plato.py` et `tete.py`.
2. Les statues : `batir.py g` et `batir.py t` (corps, bouclier, lance), puis `cape.py g` et `cape.py t` (drapé simulé).
3. La gorge : `falaise.py 1.4` (la variable d'environnement `Q=1.4` doit valoir la même chose pour la suite).
4. Les calques, chacun avec la lumière du ciel et celle du soleil à part :
   `scene.py /tmp/st/f_g.exr 4300 2098 56 g`, puis `f_d … d`, puis `scene.py /tmp/st/f_decor.exr 3440 1678 44 decor`.
5. Les nefs et les nuages : `nef.py`, puis `nuages.py troie/canyon/nuages.webp`.
6. Les fichiers du jeu : `calques.py /tmp/st troie/canyon f_`, puis `node troie/outils/versions.mjs`.

`jeu/canyon.js` place chaque calque à sa vraie profondeur et dessine l'eau, la brume, les rayons, les nefs et les oiseaux en direct.
