# Les géants (Cyclope et Minotaure)

Des corps sculptés en millions de facettes, puis « cuits » : le jeu ne garde qu'une trentaine de milliers de triangles et deux images par géant.
Les scripts tournent avec Python, numpy, scipy, scikit-image, Pillow et le module `bpy` (Blender), dans un dossier de travail `/tmp/ge` ; ils s'enchaînent dans cet ordre.

1. `corps.py` : le corps MakeHuman (CC0), déformé en colosse, dans la pose de repos du jeu, le poing fermé sur l'arme. Sources attendues dans `/tmp/mh/src`.
2. `sculpt.py 3` (lit `details.py`) : muscles, veines, cicatrices. `couleur.py` : la peau.
3. Cyclope : `tete1.py`, `tete2.py`, `tete3.py` (tête antique de Neptune, Three D Scans, libre de droits, un seul œil), `monte.py`, `pieces.py` (pagne, corde, disque, massue).
4. Minotaure : `taureau.py .0042` (volumes de la tête), `tau2.py` (pelage, mufle, œil), `cornes.py`, `corpsM.py` (corps velu), `sabots.py`, `pieces.py minotaure` (brassards, anneau, double hache).
5. `cuire.py cyclope 2048`, `cuire.py minotaure 2048` : cinq minutes chacun. `poil.py` et `tau2f.py` sont des outils communs. Puis `ombre.py cyclope minotaure` (deux minutes) : les creux ombrés sans noircir les cuisses sous le pagne, et le pagne attaché aux cuisses.
6. `exporter.py cyclope minotaure` écrit `donnees/geants.*` et `donnees/geant-*.webp`. Puis `node troie/outils/tasser.mjs` et `versions.mjs`.

`rendu.py` fait des images de contrôle. Dans le jeu, tout est lu par `jeu/geantsvue.js`.
