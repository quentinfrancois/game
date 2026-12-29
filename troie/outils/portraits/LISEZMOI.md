# Les portraits (héros, dieux, sages, créatures)

De beaux visages de cinéma, dans la lumière de la page d'accueil. Tout est gratuit et tourne sur la machine, sans service payant. Une image demande environ quatre-vingts secondes sur quatre cœurs.

## 1. La sculpture (dossier de travail `/tmp/vi`)
Python avec `bpy` (Blender), numpy, scipy, Pillow. Sources MakeHuman (CC0) : `/tmp/mh/src/base.obj`, déformations dans `/tmp/mh/makehuman/makehuman/data/targets`, peaux dans `/tmp/mh/peaux/*.png`.
- `persos.py nom vite` : une ébauche du personnage dans sa lumière (trente secondes), qui suffit comme point de départ. Les autres scripts (`tete`, `peau`, `coiffe`, `coiffes`, `objets`, `styles`, `scene`, `fondimg`, `portrait`) lui servent de briques.
- `betes.py` : lion, Cerbère, Pégase (pris dans le jeu par `betes-prise.js`) et géants, posés dans la même gorge ; `minotaure.py` : le Minotaure, tiré de sa sculpture.

## 2. Le visage (dossier de travail `/tmp/gen`)
Python avec torch, diffusers, transformers, safetensors, opencv, onnxruntime. Modèle `SG161222/RealVisXL_V5.0_Lightning` (variante fp16, Open RAIL++) dans `/tmp/dl/rv`.
- `portraits.py graine noms…` (lit `pt.py`) : repeint la sculpture ; le texte de chaque personnage est dans `Q`, la force est de 0,88. `reprises.py` : les visages refaits avec un autre texte. `betes_ia.py` : les créatures (`cerbere_base.py` prépare le montage des trois têtes). Regarder chaque image : le générateur glisse parfois un habit moderne ou une couronne médiévale.

## 3. Les yeux vivants
Code `KwaiVGI/LivePortrait` (MIT) dans `/tmp/dl/lp`, poids `Kijai/LivePortrait_safetensors` dans `/tmp/dl/lpw`.
- `vif.py nom=image …` (lit `regard.py`) : la planche vivante, c'est-à-dire le portrait puis le bandeau des yeux en six états (quatre regards de gauche à droite, paupières à demi, paupières fermées), et ses repères.
- `ranger.py` : écrit `portraits/*.webp`, `portraits/vif/*.webp` et `portraits/vif/visages.json`. Puis `node troie/outils/versions.mjs`.

`jeu/visages.js` passe d'un état à l'autre. Les bouches ne bougent jamais. Si le format des planches change, changer aussi le `?v=` de `vif/` dans `jeu/visages.js`.
