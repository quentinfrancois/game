// Les questions des trois sages. La première réponse est la bonne ; l'ordre est mêlé au moment de poser la question.
export const THEMES = {
  hesiode: { nom: 'Hésiode', titre: 'Le poète des origines', theme: 'La naissance des dieux', don: 'agedor' },
  homere: { nom: 'Homère', titre: 'L’aède de l’Iliade', theme: 'La guerre de Troie et son histoire', don: 'chant' },
  tiresias: { nom: 'Tirésias', titre: 'Le devin aveugle de Thèbes', theme: 'Les héros et les monstres', don: 'oeil' },
};
export const DONS_SAGE = {
  chant: { nom: 'Le chant de l’aède', court: 'Chant', dit: 'Pendant trente secondes, toutes tes troupes frappent plus fort et courent plus vite.', cd: 120, T: 30, ico: 'lyre' },
  agedor: { nom: 'L’âge d’or', court: 'Âge d’or', dit: 'Pendant une minute, tes villageois rapportent le double.', cd: 230, T: 60, ico: 'epi' },
  oeil: { nom: 'L’œil du devin', court: 'Œil', dit: 'Touche un endroit du noir, ici ou sur la petite carte : la brume s’y lève.', cd: 70, T: 0, ico: 'oeil', vise: 1 },
};
export const QUESTIONS = {
  hesiode: [
    ['Au tout début du monde, selon Hésiode, qu’y avait-il ?', ['Chaos', 'L’Olympe', 'L’Océan'], 'Chaos, c’est le grand vide. Vinrent ensuite Gaïa, la Terre, le Tartare et Éros.'],
    ['Qui est la mère des Titans ?', ['Gaïa, la Terre', 'Héra', 'Déméter'], 'Gaïa les eut avec Ouranos, le Ciel étoilé.'],
    ['Combien Hésiode compte-t-il de Titans et de Titanides ?', ['Douze', 'Sept', 'Trente'], 'Six frères et six sœurs, parmi lesquels Cronos, Rhéa, Océan et Mnémosyne.'],
    ['Quel Titan a renversé Ouranos, son père ?', ['Cronos', 'Prométhée', 'Atlas'], 'Cronos était le plus jeune. Gaïa lui avait donné une faucille.'],
    ['Pourquoi Cronos avalait-il ses enfants ?', ['L’un d’eux devait le renverser', 'Ils faisaient trop de bruit', 'Zeus le lui avait ordonné'], 'Gaïa et Ouranos le lui avaient prédit. Et c’est arrivé : ce fut Zeus.'],
    ['Que donna Rhéa à Cronos à la place du petit Zeus ?', ['Une pierre dans des langes', 'Un agneau', 'Une pomme d’or'], 'Il l’avala sans regarder. Plus tard, on montrait cette pierre à Delphes.'],
    ['Sur quelle île Zeus fut-il caché enfant ?', ['La Crète', 'Ithaque', 'Lemnos'], 'Il grandit dans une grotte. On raconte que la chèvre Amalthée l’y nourrissait.'],
    ['Combien d’années dura la guerre des dieux contre les Titans ?', ['Dix ans', 'Un an', 'Cent ans'], 'C’est la Titanomachie. Les Cent-Bras firent gagner Zeus.'],
    ['Où Zeus enferma-t-il les Titans vaincus ?', ['Dans le Tartare', 'Dans le Labyrinthe', 'Sous la mer Égée'], 'Hésiode dit qu’une enclume de bronze mettrait neuf jours à tomber de la Terre jusque-là.'],
    ['Quel fut le châtiment d’Atlas ?', ['Porter le ciel', 'Pousser un rocher', 'Remplir un tonneau percé'], 'Le rocher, c’est Sisyphe. Le tonneau percé, ce sont les Danaïdes.'],
    ['Qui vola le feu pour le donner aux hommes ?', ['Prométhée', 'Hermès', 'Héraclès'], 'Zeus l’enchaîna, et un aigle venait chaque jour lui dévorer le foie. Héraclès le délivra.'],
    ['Que resta-t-il au fond de la jarre de Pandore ?', ['L’espoir', 'L’or', 'Le sommeil'], 'C’était bien une jarre. La « boîte » vient d’une erreur de traduction, au XVIe siècle.'],
    ['Comment les trois frères se partagèrent-ils le monde ?', ['Zeus le ciel, Poséidon la mer, Hadès les Enfers', 'Zeus la mer, Poséidon le ciel, Hadès la terre', 'Zeus les Enfers, Poséidon la terre, Hadès la mer'], 'Ils tirèrent au sort, raconte l’Iliade. La terre et l’Olympe restèrent à tous.'],
    ['D’où est sortie Athéna à sa naissance ?', ['De la tête de Zeus', 'De l’écume de la mer', 'D’un œuf de cygne'], 'Elle en sortit tout armée. L’écume, c’est Aphrodite. L’œuf, c’est Hélène.'],
    ['Que forgèrent les trois Cyclopes pour Zeus ?', ['La foudre', 'Une couronne', 'Un char d’or'], 'Ils s’appelaient Brontès, Stéropès et Argès : le Tonnerre, l’Éclair et l’Éclat.'],
    ['Combien y a-t-il de Muses ?', ['Neuf', 'Trois', 'Douze'], 'Elles sont filles de Zeus et de Mnémosyne, la Mémoire. Hésiode dit les avoir rencontrées sur l’Hélicon.'],
    ['Quel poème d’Hésiode raconte la naissance des dieux ?', ['La Théogonie', 'L’Odyssée', 'L’Énéide'], '« Théogonie » veut dire naissance des dieux. L’Énéide est romaine : Virgile l’écrivit au Ier siècle avant J.-C.'],
    ['À quelle époque vivait Hésiode ?', ['Vers 700 avant J.-C.', 'Vers 100 après J.-C.', 'Vers 1500 avant J.-C.'], 'Il était paysan en Béotie. C’est le premier poète grec qui parle de lui-même.'],
  ],
  homere: [
    ['Combien d’années dura la guerre de Troie ?', ['Dix ans', 'Trois ans', 'Trente ans'], 'L’Iliade n’en raconte que quelques semaines, pendant la dernière année.'],
    ['Quel est le tout premier mot de l’Iliade ?', ['Colère', 'Troie', 'Zeus'], 'C’est la colère d’Achille, à qui Agamemnon a pris Briséis.'],
    ['Que raconte l’Odyssée ?', ['Le retour d’Ulysse', 'La naissance de Zeus', 'La fondation de Rome'], 'Il erre dix ans avant de revoir Ithaque.'],
    ['Qui eut l’idée du cheval de bois ?', ['Ulysse', 'Achille', 'Pâris'], 'Épéios le construisit, avec l’aide d’Athéna.'],
    ['Quel était le point faible d’Achille ?', ['Son talon', 'Son cœur', 'Ses yeux'], 'Homère n’en dit rien : cette légende a été racontée bien après lui.'],
    ['À quel siècle place-t-on souvent Homère ?', ['Au VIIIe siècle avant J.-C.', 'Au Ier siècle après J.-C.', 'Au XVe siècle avant J.-C.'], 'On ne sait presque rien de lui. Sept villes au moins disaient l’avoir vu naître.'],
    ['En quelle année les Anciens plaçaient-ils la chute de Troie ?', ['1184 avant J.-C.', '776 avant J.-C.', '480 avant J.-C.'], 'C’est le calcul d’Ératosthène, un savant d’Alexandrie.'],
    ['Quand eurent lieu les premiers Jeux olympiques connus ?', ['776 avant J.-C.', '1184 avant J.-C.', '31 avant J.-C.'], 'Les Grecs comptaient ensuite les années par olympiades : une tous les quatre ans.'],
    ['Qui fouilla la colline de Troie à partir de 1871 ?', ['Heinrich Schliemann', 'Jean-François Champollion', 'Howard Carter'], 'Il y trouva plusieurs villes bâties l’une sur l’autre. On y distingue neuf grandes couches.'],
    ['Dans quel pays actuel se trouve le site de Troie ?', ['La Turquie', 'L’Italie', 'L’Égypte'], 'La colline s’appelle Hisarlik, près du détroit des Dardanelles.'],
    ['Quel fleuve coule dans la plaine de Troie ?', ['Le Scamandre', 'Le Nil', 'Le Tibre'], 'Dans l’Iliade, le dieu-fleuve déborde et poursuit Achille.'],
    ['Quelle civilisation bâtit les palais de Mycènes et de Pylos ?', ['Les Mycéniens', 'Les Perses', 'Les Romains'], 'Ils régnaient environ de 1600 à 1100 avant J.-C. On lit leur écriture, le linéaire B, depuis 1952.'],
    ['Qui vint réclamer à Achille le corps d’Hector ?', ['Le vieux roi Priam', 'Pâris', 'Énée'], 'Achille pleure avec lui et lui rend son fils. L’Iliade se termine sur ces funérailles.'],
    ['Qui reconnut Ulysse sans qu’il dise un mot, vingt ans après ?', ['Son chien Argos', 'Un prétendant', 'Le roi de Pylos'], 'Le vieux chien remue la queue, puis meurt.'],
    ['Comment Pénélope faisait-elle attendre ses prétendants ?', ['Elle défaisait la nuit sa toile du jour', 'Elle se cachait dans une grotte', 'Elle changeait de nom'], 'La ruse dura trois ans, jusqu’à ce qu’une servante la trahisse.'],
    ['Quel nom Ulysse donna-t-il au Cyclope ?', ['Personne', 'Achille', 'Ménélas'], 'Quand Polyphème cria que Personne lui faisait du mal, nul ne vint l’aider.'],
    ['Comment appelait-on celui qui chantait ces récits ?', ['Un aède', 'Un hoplite', 'Un archonte'], 'Il chantait de mémoire, en s’accompagnant à la lyre.'],
    ['Combien de navires compte l’Iliade du côté des Grecs ?', ['Plus de mille', 'Une trentaine', 'Plus de dix mille'], 'Le chant II en fait la liste, cité par cité : c’est le Catalogue des vaisseaux.'],
  ],
  tiresias: [
    ['Qui marche à quatre pattes le matin, à deux à midi, à trois le soir ?', ['L’homme', 'Le cheval', 'Le loup'], 'C’est l’énigme du Sphinx : le bébé, l’adulte, puis le vieillard et son bâton. Œdipe la résolut.'],
    ['Combien de travaux Héraclès dut-il accomplir ?', ['Douze', 'Sept', 'Vingt'], 'Le premier fut le lion de Némée, dont il porta ensuite la peau.'],
    ['Quel monstre vivait au fond du Labyrinthe ?', ['Le Minotaure', 'L’Hydre', 'La Chimère'], 'Dédale avait bâti le Labyrinthe pour Minos, roi de Crète.'],
    ['Qui donna à Thésée un fil pour sortir du Labyrinthe ?', ['Ariane', 'Médée', 'Hélène'], 'C’est l’origine de l’expression « fil d’Ariane ».'],
    ['Que se passait-il quand on coupait une tête à l’Hydre de Lerne ?', ['Deux repoussaient', 'Elle s’endormait', 'Elle devenait pierre'], 'Iolaos brûlait chaque cou pour l’empêcher de repousser.'],
    ['Comment Persée regarda-t-il Méduse sans danger ?', ['Dans le reflet de son bouclier', 'Les yeux bandés', 'À travers l’eau d’un lac'], 'Croiser son regard changeait en pierre.'],
    ['Quel cheval naquit du sang de Méduse ?', ['Pégase', 'Bucéphale', 'Xanthos'], 'Bellérophon le monta pour vaincre la Chimère. Bucéphale fut le cheval d’Alexandre.'],
    ['Que cherchaient Jason et les Argonautes ?', ['La Toison d’or', 'Le trident de Poséidon', 'La pomme de Discorde'], 'Elle était gardée en Colchide par un dragon qui ne dormait jamais.'],
    ['Quel chien garde les Enfers ?', ['Cerbère', 'Argos', 'Orthos'], 'On lui donne le plus souvent trois têtes. Orthos est son frère.'],
    ['Qui fait passer aux morts le fleuve des Enfers ?', ['Charon', 'Hermès', 'Morphée'], 'Il demande une pièce, l’obole. Hermès, lui, conduit les âmes jusqu’à la rive.'],
    ['Que fit Orphée, alors qu’on le lui avait interdit ?', ['Il se retourna', 'Il chanta', 'Il but au Léthé'], 'Il perdit ainsi Eurydice une seconde fois, à la sortie des Enfers.'],
    ['Pourquoi Icare est-il tombé ?', ['Le soleil fit fondre la cire de ses ailes', 'Un aigle l’attaqua', 'Zeus le foudroya'], 'Son père Dédale lui avait dit de voler ni trop haut, ni trop bas.'],
    ['Qui était Talos ?', ['Un géant de bronze qui gardait la Crète', 'Un roi changé en statue', 'Un cheval d’Hadès'], 'Une seule veine le parcourait, fermée par un clou à la cheville. Médée le vainquit.'],
    ['Comment Héraclès a-t-il battu Antée ?', ['En le soulevant de terre', 'En le noyant', 'En lui perçant le talon'], 'Antée était fils de Gaïa. Tant qu’il touchait le sol, ses forces revenaient.'],
    ['Sous quel volcan le géant Encelade est-il couché ?', ['L’Etna', 'Le Vésuve', 'Santorin'], 'Athéna lança la Sicile sur lui. Quand l’Etna fume, dit-on, c’est son souffle.'],
    ['Quel vœu le roi Midas regretta-t-il ?', ['Changer en or tout ce qu’il touche', 'Ne jamais vieillir', 'Parler aux oiseaux'], 'Même son pain devenait de l’or. Il s’en délivra en se lavant dans le Pactole.'],
    ['Qui changea en porcs les compagnons d’Ulysse ?', ['Circé', 'Calypso', 'Les Sirènes'], 'Hermès donna à Ulysse une herbe magique, le moly, pour le protéger.'],
    ['Quelle île engloutie Platon a-t-il racontée ?', ['L’Atlantide', 'La Crète', 'Délos'], 'C’était vers 360 avant J.-C., dans le Timée et le Critias.'],
  ],
};
// une série de cinq, sans revoir trop vite les mêmes
export function tirer(q, vues) {
  const L = QUESTIONS[q].map((_, i) => i), M = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }; let P = M(L.filter(i => !vues.has(q + i))); if (P.length < 5) { for (const i of L) vues.delete(q + i); P = P.concat(M(L.filter(i => !P.includes(i)))); } P = P.slice(0, 5); for (const i of P) vues.add(q + i);
  return P.map(i => { const [t, R, d] = QUESTIONS[q][i]; return { q: t, R: M(R.map((r, k) => [r, k === 0])), dit: d }; });
}
