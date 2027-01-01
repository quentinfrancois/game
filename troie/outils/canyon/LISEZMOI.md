# La gorge aux colosses

Les images de l'accueil (`troie/canyon/`) viennent de ces scripts Blender (module `bpy` 5.x, avec numpy, scipy, scikit-image, pillow et OpenEXR).
Ils lisent et écrivent tous dans `/tmp/st` : y copier ce dossier avant de commencer.

1. Le visage : `Plato.fbx` et `Plato_normals.png`, du dépôt public keijiro/ThreeDScans, dans `/tmp/scan/f`, puis `plato.py` et `tete.py`.
2. Les mains : corps MakeHuman (CC0), fichiers du dépôt public makehumancommunity/mpfb2 dans `/tmp/mh/src` : `base.obj`, `rig.game_engine.json` sous le nom `rig.json`, `weights.game_engine.json` sous le nom `weights.json`, et les cibles `caucasian-male-young`, `universal-male-young-maxmuscle-averageweight`, `[lr]-lowerarm-muscle-incr`, `[lr]-hand-fingers-diameter-incr` décompressées. `mains.py` referme les doigts un à un jusqu'au contact, `prises.py` tient la hampe et pose l'autre main sur le bord du bouclier ; `batir.py` les soude aux poignets.
3. Les statues : `batir.py g` et `batir.py t` (corps, bouclier, lance), puis `cape.py g` et `cape.py t` (drapé simulé).
4. La gorge : `falaise.py 1.4` (la variable d'environnement `Q=1.4` doit valoir la même chose pour la suite).
5. Les calques, chacun avec la lumière du ciel et celle du soleil à part :
   `scene.py /tmp/st/f_g.exr 4300 2098 56 g`, puis `f_d … d`, puis `scene.py /tmp/st/f_decor.exr 3440 1678 44 decor`.
6. Les nefs et les nuages : `nef.py`, puis `nuages.py troie/canyon/nuages.webp`.
7. Les fichiers du jeu : `calques.py /tmp/st troie/canyon f_`, puis `node troie/outils/versions.mjs`.

`jeu/canyon.js` place chaque calque à sa vraie profondeur et dessine l'eau, la brume, les rayons, les nefs et les oiseaux en direct.

## Retoucher un détail sans refaire l'image

La scène est reproductible au pixel près. Pour changer un seul endroit d'une statue, on ne recalcule que son cadre : `cadre.sh Fgr g 340,470,540,690 40` (cadre en pixels du calque publié, environ une minute), puis `poser.py troie/canyon troie/canyon`, qui fond les cadres listés dans `CADRES` à l'intérieur de leurs masques. Tout le reste garde sa lumière et sa couleur. Ensuite, refaire `fixe.webp` : la page d'ouverture sans le menu, en 1600 × 1112.
