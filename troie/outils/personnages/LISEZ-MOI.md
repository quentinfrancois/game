# L'atelier des personnages

Héros, soldats, Thétis, Idaia et les nymphes : corps, armures, robes et chevelures sont modelés par ces scripts, puis rangés dans `donnees/hommes.*` et `donnees/nymphes.*`. Les visages viennent des têtes de `donnees/tetes`.

Il faut Python avec `bpy`, `numpy`, `scipy`, `pillow` et `meshoptimizer`, et les données libres (CC0) de MakeHuman. Les scripts travaillent dans `/tmp/pj`.

1. `corps.py` : le corps d'homme et le corps de femme, posés sur le squelette du jeu.
2. `robe.py` (commandes : `lot2.sh`) : la robe ionienne et le péplos, tombés par simulation de tissu. `cheveux.py` : les coiffures. `bijoux.py` : les parures et les liserés.
   `pose_robe.py` : la robe que la baigneuse a laissée, tombée sur son rocher.
3. `femme.py ionienne peplos`, puis `exporter.py` : les femmes, les deux baigneuses dans leur drap de bain et la robe posée.
4. `tout_h.sh` : `homme.py` (cuirasse, corselet, tunique, ptéryges, jambières, brassards, sandales, épée), puis `exporter_h.py`. Chaque type de soldat est une tenue partagée suivie de ses pièces à lui (casque, armes, bouclier).
5. `node outils/tasser.mjs nymphes hommes soldats heros`, puis `node outils/versions.mjs`.

`voir_f.py` et `voir_h.py` donnent une image de contrôle sans ouvrir le jeu.

À savoir :
- L'ordre et le nombre des os ne changent jamais : les gestes et la monture les appellent par leur numéro.
- `aTete.x` (× 8) dit ce qu'est un sommet : 0 parure ou métal, 1 peau, 2 étoffe teinte, 3 voile, 4 cheveux, 5 pièce d'avant. `aVie.w` vaut 6 pour une jupe ou une robe, 7 pour des cheveux libres.
- La peau de loin est un maillage à part (`peau_loin`) : réduite avec le reste, elle perdrait les pieds et l'encolure.
