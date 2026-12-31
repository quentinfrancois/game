# L'eau qui tombe

`donnees/chute.webp` contient une vraie nappe d'eau qui tombe, calculée une fois pour toutes.

1. `python nappe.py sortie.npz [grains par case = 4] [graine = 5]` : deux millions de grains quittent une lèvre de 1,6 m pendant 1,6 s. Ils tombent, s'attirent (tension de surface), se rassemblent en cordes, se déchirent, puis deviennent gouttes. Demande numpy, scipy, numba et pillow. Compter quelques minutes.
2. `python planche.py sortie.npz ../../donnees/chute.webp` : range le résultat en 16 âges empilés (de 0 à 1,3 s), 256 × 256 chacun. Rouge : la nappe et ses cordes. Vert : les gouttes. Bleu : la pente en travers, pour la lumière.

Dans le jeu (`jeu/cataractes.js`), chaque point de la chute sait depuis combien de temps son eau a quitté la lèvre. Il lit donc le dessin à l'heure de départ de cette eau, dans la couche de son âge. L'accélération, l'étirement et la déchirure viennent tout seuls, sans rien faire glisser.

- `tomber(E, {...})` (`jeu/reseau.js`) : une chute libre. `Onde.voile` (`jeu/conduites.js`) : une eau qui dévale sur la pierre.
- `jeu/cascade.js` lit la même planche en plus grand pour la cascade du Scamandre.
- Si `chute.webp` change, augmenter le numéro `?v=` dans `chargerChutes`.
