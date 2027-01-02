# L'atelier des personnages

Héros, soldats, Thétis, Idaia et les nymphes : corps, armures, robes et chevelures sont modelés par ces scripts, puis rangés dans `donnees/hommes.*` et `donnees/nymphes.*`. Les visages viennent des têtes de `donnees/tetes`.

Il faut Python avec `bpy`, `numpy`, `scipy`, `pillow` et `meshoptimizer`, et les données libres (CC0) de MakeHuman. Les scripts travaillent dans `/tmp/pj`.

1. `corps.py` : le corps d'homme et le corps de femme, posés sur le squelette du jeu.
2. `robe.py` (commandes : `lot2.sh`) : la robe ionienne et le péplos, tombés par simulation de tissu. `cheveux.py` : les coiffures. `bijoux.py` : les parures et les liserés.
   `pose_robe.py` : la robe que la baigneuse a laissée, tombée sur son rocher.
3. `femme.py ionienne peplos`, puis `exporter.py` : les femmes, les deux baigneuses dans leur drap de bain et la robe posée.
4. `tout_h.sh` : `homme.py` (cuirasse, corselet, tunique, ptéryges, jambières, brassards, sandales, épée), puis `exporter_h.py`. Chaque type de soldat est une tenue partagée suivie de ses pièces à lui (casque, armes, bouclier).
5. `node outils/tasser.mjs nymphes hommes soldats heros`, puis `node outils/versions.mjs`.

6. `tetes-vivantes/tout.sh thetis idaia naiade dryade oreade charite baigneuse ondine` : les femmes d'aujourd'hui. Une seule peau, du front aux pieds, sur le corps MakeHuman (CC0), avec les expressions. Les scripts travaillent dans `/tmp/mh2` et `/tmp/tete3d`. Deux minutes pour les huit.
   - `base2.py`, `reperes2.py`, `marges.py` : une fois pour toutes, le corps de départ et ses repères du visage ;
   - `tete2.py` : la tête, sculptée d'après les 478 repères du portrait, et ses neuf expressions ;
   - dans `tete2.py`, `canons` applique les proportions des dessinateurs : le nez prend un tiers du visage, le bas un tiers, l'aile du nez tombe sous le coin de l'œil. `canon.py <noms>` les mesure ;
   - `mains.py` : une fois pour toutes, des mains détendues (flexion et écart de chaque doigt dans `DOIGTS`), des doigts plus fins, le rose des jointures et l'ombre entre les doigts ;
   - `affiner.py` : une fois pour toutes, resserre la maille autour du nez (les anciens numéros de points ne changent pas) ;
   - `nezsculpt.py` : le nez, sculpté par volumes, avec les réglages de chacune dans `NEZ`. `nez4.sh <noms>` le montre en argile à côté de la photo ;
   - `peau2.py`, `peau3.py` : la peau et le maquillage. Le teint est uni ; le grain, les sourcils et les lèvres viennent du portrait ; la racine des cheveux est peinte fil par fil ;
   - `joyaux.py` (un dossier plus haut) : colliers, boucles d'oreilles, fibules, bracelets. `aTete.w` dit la matière du bijou ;
   - `assemble.py` : robe, cheveux, parures, finesses, puis écriture dans `donnees/nymphes.*`. Il se sert de `chevelures.py` (les mèches, dont la carte graphique dessine les fils), `coiffes.py` (diadème, couronnes), `etoffer.py` (plis de la robe) et de quelques outils de `visages.py`, l'ancienne greffe, qui ne se lance plus ;
   - les Néréides (`galatee glauce cymodoce doris thalie`) sont dans `EAU` (`assemble.py`) : la peau et les mailles d'Ondine, un visage, des cheveux, une couronne et des bijoux à elles, un corselet d'écailles de nacre, rien sous la taille. On ne les voit que dans la mer, jusqu'aux épaules ;
   - `fils.py <noms>` puis `fils.py --ecrire` et `node outils/tasser.mjs chevelures` : les vrais brins des scènes, tirés des mèches modelées (sèches et mouillées). Le jeu les fait vivre dans `jeu/chevelure.js`. À relancer après chaque changement de coupe dans `chevelures.py` ;
   - `fentes.py idaia` : cherche les bords ouverts et les sommets jumeaux qui se sépareraient.
7. `tetes-heros/` : les têtes des dix héros d'aujourd'hui. `node outils/personnages/tetes-heros/casque.mjs` (une fois), puis `python3 heros2.py <noms>` dans `/tmp/mh4`, à côté de `/tmp/mh2` (les scripts de `tetes-vivantes/`), puis `node outils/tasser.mjs tetes`. Une minute pour quatre têtes.
   - `coupes_h.py` : `boucles` (des guides poussent du crâne, montent, se couchent dans le sens du peigne et retombent ; les mèches voisines s'y rassemblent et tournent ensemble), `peignee` pour les cheveux courts, `barbe` poil par poil. `COUPES_H` et `LISIERE_H` règlent chaque héros ;
   - `coiffes_h.py` : la couronne d'Agamemnon, le bandeau de Diomède, les casques d'Hector et d'Énée (la forme vient de `jeu/casque.js`) et leur cimier ;
   - `sans_coiffes.py --ecrire` : a retiré des corps (`donnees/hommes`) les vieux casques, barbes et cheveux. À relancer après chaque `exporter_h.py` ;
   - dans le jeu, `aTete.z` dit la matière : .5 peau, .56 œil, .66 métal et gemmes, .74 cimier, .835 et .91 barbe, .86 cheveux. Tout est dans `COIFFE_H`, `TETE_HEROS` et `BANDES` (`jeu/figures.js`) ;
   - moins de 52 000 points par tête : le corps en a 12 000, et le total doit rester sous 65 536.
   Penthésilée garde encore la tête de `outils/portraits/tetes3d`. Ne jamais lancer deux scripts qui écrivent `tetes.json` en même temps.
8. `tetes-vivantes/col_plein.py` : bouche les trous de peau au ras du col des hommes. Une seule fois, après chaque `exporter_h.py`, puis `node outils/tasser.mjs hommes`.
9. `mouvements/dame.py <prises> donnees` : la marche, l'arrêt et l'attente d'une vraie femme, pris dans la base CMU (licence libre, source citée dans `credits.html`) et posés sur le squelette du jeu. Télécharger `113_25.npz` et `113_21.npz` depuis `huggingface.co/datasets/kakakim/CMU-Mocap-SOMA`, dossier `motions/113/`, puis `node outils/tasser.mjs dame`. Les outils communs sont dans `mouvements/corps.py` : n'importe quelle autre prise de cette base se pose de la même façon. Dans le jeu, `jeu/demarche.js` fait avancer le corps exactement de ce que ses pas avancent.

`voir_f.py` et `voir_h.py` donnent une image de contrôle sans ouvrir le jeu.

À savoir :
- L'ordre et le nombre des os ne changent jamais : les gestes et la monture les appellent par leur numéro.
- `aTete.x` (× 8) dit ce qu'est un sommet : 0 parure ou métal, 1 peau, 2 étoffe teinte, 3 voile, 4 cheveux, 5 pièce d'avant. `aVie.w` vaut 6 pour une jupe ou une robe, 7 pour des cheveux libres.
- La peau de loin est un maillage à part (`peau_loin`) : réduite avec le reste, elle perdrait les pieds et l'encolure.
- Une mèche (classe 4) : `uv.x` = (numéro + travers) / 64, `uv.y` = racine → pointe, `aTete.y` = lumière reçue, `aTete.w` × 3 = sorte (0 fond, 1 mèche, 2 fils fous) ; `aVie` = souplesse, hasard (positif : mèche de devant, qui ne passe jamais d'un côté à l'autre du cou), longueur libre (127 = 60 cm), 7.
- La peau d'une femme : `aTete.xy` est sa place sur l'image, `aTete.z` vaut .36 (jambe), .42 (corps), .50 (tête), .56 (œil), `aTete.w` est l'ombre des creux. `aVie.w` = 8 : un sommet qui suit les expressions, rangé par `aVie.xy`.
- Anciennes têtes : une peau marquée `aTete.y` = 1 est peinte en chiton sous la robe, .75 en bandeau, .30 est une jambe que la robe cache toujours.
- Une tête de portrait porte dans `aTete.w` l'ombre des narines et des lèvres.
