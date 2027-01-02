// Les nouveautés à tester, à droite du menu. À chaque mise en ligne, ajoute UNE ligne en haut de la liste :
// [le jour, un titre court, ce qu'il y a à essayer en une phrase, où l'essayer : 'essai', 'libre' ou 'campagne']
// Une ligne par nouveauté, jamais coupée : deux branches peuvent ajouter la leur sans se gêner (voir .gitattributes).
export const NOUVEAUTES = [
  ['2027-01-02', 'Thétis marche hors de la mer', 'L’ouverture est refaite : la mer se tait au couchant, cinq Néréides paraissent une à une, puis Thétis sort de l’eau dans la brume, à pas lents : ses mouvements sont ceux d’une vraie femme, filmés pas à pas. L’image part avec la musique. Et la flotte grecque porte partout le même fanion. Relance la première mission.', 'campagne'],
  ['2027-01-02', 'À cheval, des médailles pour agir', 'Le pouce gauche mène le cheval, un doigt à droite tourne la caméra. En bas à droite, quatre médailles de bronze gravées d’après Achille : frapper, jeter la lance, se couvrir, sauter. Pose le doigt sur la première et glisse : la lance le suit et renverse tout.', 'essai'],
  ['2027-01-02', 'Sauvegarde quand tu veux', 'Touche « pause », puis « Sauvegarder » : ta partie est gardée avec son image, même en pleine bataille. Tu la reprends depuis « Mes parties », à l’accueil.', 'essai'],
  ['2027-01-02', 'Gare à tes propres hommes', 'En selle, ta lance renverse aussi les tiens quand aucun ennemi n’est proche. Et la nuit, l’herbe ne luit plus comme du givre.', 'essai'],
  ['2027-01-02', 'Dix héros fidèles à leur portrait', 'Achille, Ulysse, Hector et les autres : visages, boucles et barbes refaits d’après leur portrait, couronne d’or d’Agamemnon, casques à grand cimier de ta couleur, cuirasses de bronze aux ornements dorés. Incarne un héros, ou relance la première mission.', 'essai'],
  ['2027-01-02', 'Athéna a sa voix', 'Pendant toute la première mission, elle te dit chaque consigne d’une voix douce et posée. Relance la mission et réponds « Oui, guide-moi ».', 'campagne'],
  ['2027-01-02', 'Huit femmes fidèles à leur portrait', 'Thétis, Idaia et les nymphes : nez, yeux, lèvres et cheveux refaits d’après leur portrait, mains souples, diadèmes et bijoux ciselés, maquillage léger, robes fendues. Relance la première mission.', 'campagne'],
  ['2027-01-02', 'Athéna te guide pas à pas', 'La première mission apprend tout, une chose à la fois : se battre, bâtir ta cité, mener Achille à cheval. Athéna montre le geste, attend, et te le dit quand c’est réussi.', 'campagne'],
  ['2027-01-02', 'Thétis surgit de la mer', 'La première scène s’ouvre dans le noir, l’orchestre monte, et la mer se soulève, luit et s’ouvre en deux ailes d’eau. Les Néréides, ses sœurs, l’entourent. Relance la première mission.', 'campagne'],
  ['2027-01-02', 'Ta lance renverse tout', 'En selle, la lance est ta seule arme : elle fait tomber tout ce qu’elle touche, hommes, bêtes et murs. Lance-la, le temps se retient. À l’arrêt, caresse ton cheval ; et « Bâtir » reste à portée.', 'essai'],
  ['2027-01-02', 'Une nature qui ne change plus à ton passage', 'Arbres, buissons, herbe et fleurs refaits rameau par rameau : la même forme de loin comme de près. Incarne un héros et galope vers un olivier ou un champ de lavande.', 'essai'],
  ['2027-01-02', 'Les personnages ont une voix', 'Thétis, Achille, Ulysse et les autres disent leurs répliques, chacun avec sa voix. Pour les couper : pause, « Voix des personnages ». Relance la première mission.', 'campagne'],
  ['2027-01-02', 'L’eau écume, gronde et tombe des falaises', 'Quatorze cascades autour de la plaine et sur la mer, de l’écume blanche partout où l’eau se brise, et chaque vague a son bruit. Promène-toi le long du rivage et des falaises.', 'essai'],
  ['2027-01-02', 'Des médaillons qui ne sautent plus', 'Le portrait de celui qui parle apparaît en fondu, bien cadré, et reste à sa place du premier au dernier mot. Relance la première mission.', 'campagne'],
  ['2027-01-02', 'Un vrai ciel au-dessus du héros', 'Incarne un héros et lève les yeux : le soleil, les nuages et la lune changent avec l’heure.', 'essai'],
  ['2027-01-02', 'De vrais visages en 3D', 'Thétis, Idaia, les nymphes et les héros ont le visage de leur portrait : ils parlent, sourient et se regardent, cheveux et habits flottent au vent. Relance la première mission.', 'campagne'],
  ['2027-01-01', 'Thétis, les nymphes et Ulysse', 'Des plans plus proches, une lumière sur les visages, et une image bien plus nette sur iPhone. Ulysse débarque avec toi et se bat. Relance la première mission.', 'campagne'],
  ['2027-01-01', 'Cape au vent et grand galop', 'Incarne un héros : casque à cimier à ta couleur, cape, crinière et queue en vrai tissu dans le vent, et un cheval bien plus rapide.', 'essai'],
  ['2027-01-01', 'La flotte à l’aube', 'Plus de mille nefs devant Troie, une volée de flèches, toute une armée qui débarque. Relance la première mission.', 'campagne'],
  ['2027-01-01', 'Une vraie chevauchée', 'Le héros vit avec son cheval : il penche dans les virages, se tasse au galop, flatte l’encolure à l’arrêt. L’herbe est déjà là, haute, au loin. Touche « Incarner ».', 'essai'],
  ['2027-01-01', 'Deviens ton héros, à cheval', 'En haut, touche « Incarner » : ton héros monte à cheval. Galope dans l’herbe haute, fonce sur l’ennemi et frappe au passage.', 'essai'],
  ['2027-01-01', 'Des scènes comme au cinéma', 'Image 16/9, arrière-plans flous, 24 images par seconde et grain de pellicule. Lance la première mission.', 'campagne'],
  ['2027-01-01', 'Des armures et des robes neuves', 'Héros, soldats et nymphes ont un nouveau corps : cuirasses gravées, lanières, vraies robes drapées.', 'campagne'],
  ['2027-01-01', 'La campagne commence', 'Achille choisit son destin, puis prend la plage de Troie. Une nymphe t’attend à sa source.', 'campagne'],
  ['2027-01-01', 'La petite carte dorée', 'En bas à droite, claire et serrée sur ce que tu connais. Touche-la : la vue y va.', 'essai'],
  ['2027-01-01', 'L’armée au milieu', 'Tes troupes sur une ligne fine, leurs ordres juste dessous, et les rayons de Bâtir toujours en vue.', 'essai'],
  ['2027-01-01', 'Une tenue par métier', 'Chapeau de paille aux champs, bonnet de feutre au bois, cuir à la mine, jarre à la fontaine.', 'essai'],
  ['2027-01-01', 'Les médailles du Kléos', 'Bronze, argent, or, puis le laurier d’or : ta gloire se lit d’un coup d’œil.', 'essai'],
  ['2027-01-01', 'Relever une brèche', 'Aqueduc, mur, porte ou tour tombés : touche la pièce au marteau.', 'essai'],
  ['2027-01-01', 'Les pinceaux réunis', 'Bâtir, puis Outils : paver, aqueduc, mur, réparer, améliorer, démolir.', 'essai'],
  ['2027-01-01', 'Théâtre et jeux, le soir', 'Chœur masqué, courses aux flambeaux, cortège de Dionysos : va les voir à la nuit.', 'essai'],
  ['2027-01-01', 'Le vent dans les tirs', 'Il emporte rochers et flèches. Lis-le sur les drapeaux du fort, puis vise un peu contre lui.', 'essai'],
  ['2027-01-01', 'Ligne au stylet', 'Avec le Pencil, un trait au sol range tes troupes en ligne.', 'essai'],
  ['2027-01-01', 'Le cadran solaire', 'Un bâtiment dont l’ombre montre l’heure de la journée.', 'essai'],
  ['2027-01-01', 'Des navires au doigt', 'Trace leur route sur l’eau : ils suivent ton trait, sans tourner en rond.', 'libre'],
  ['2027-01-01', 'Un siège sans trêve', 'Les colonnes troyennes se suivent ; des renforts sortent de ta cité.', 'essai'],
  ['2027-01-01', 'Histoire libre', 'Choisis le jeu, le héros, les armées, les monstres, le décor et l’heure.', 'libre'],
  ['2027-01-01', 'Seul ou à plusieurs', 'Un ami à tes côtés ou en face. L’ordinateur joue les places vides.', 'libre'],
  ['2027-01-01', 'Archers prudents', 'Ils tirent de loin et se tiennent à l’écart de la mêlée.', 'essai'],
  ['2027-01-01', 'Point de ralliement', 'Une flèche montre où iront les troupes d’un bâtiment.', 'essai'],
  ['2027-01-01', 'L’atelier de siège', 'Ses catapultes sur roues suivent ton armée jusqu’aux murs.', 'essai'],
  ['2027-01-01', 'Le Kléos', 'Un seul nombre dit ce que vaut ta partie. Il monte pendant que tu joues.', 'essai'],
  ['2027-01-01', 'Une cité plus grande', 'En mode test : une seconde rue, un stade et six tours sur le rempart.', 'essai'],
  ['2027-01-01', 'Des fiches plus claires', 'Un rond pour former, un carreau pour bâtir, un losange pour améliorer.', 'essai'],
  ['2027-01-01', 'Le port et ses navires', 'Bâtis un port sur la plage : transport, marchand, trirème et géante.', 'libre'],
  ['2026-12-31', 'Le soleil tourne', 'Du matin au soir, les ombres s’allongent sur la plaine.', 'essai'],
];

const CLE = 'kleos-nouveautes', lues = () => { try { return new Set(JSON.parse(localStorage.getItem(CLE)) || []); } catch { return new Set(); } };
const jour = d => { const [, m, j] = d.split('-').map(Number); return `${j === 1 ? '1er' : j} ${['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][m - 1]}`; };
// le panneau du menu : les jours les plus récents d'abord, un point d'or devant ce qu'on n'a pas encore vu
export function peindreNouveautes(max = 10) {
  const L = lues(); let d = ''; return `<aside class="nouv f"><h3>À tester</h3><div>${NOUVEAUTES.slice(0, max).map(([j, t, x, a]) => { const h = j === d ? '' : `<i>${jour(d = j)}</i>`; return `${h}<button data-a="${a}"${L.has(t) ? '' : ' class="neuf"'}><b>${t}</b><span>${x}</span></button>`; }).join('')}</div></aside>`;
}
export const nbNouvelles = () => { const L = lues(); return NOUVEAUTES.filter(q => !L.has(q[1])).length; };
// on part jouer : ce qui était à l'écran est vu
export const marquerLues = () => { try { localStorage.setItem(CLE, JSON.stringify(NOUVEAUTES.map(q => q[1]))); } catch { } };
