// Les conseils du début de partie, dits par le dieu que le joueur a choisi : chacun a sa façon de parler, la consigne reste la même.
const DITS = {
  'Cherche une source': {
    zeus: 'L’eau se cache, mais elle chante. Cherche-la : je te guide.', poseidon: 'Je l’ai bien cachée, mais je suis sûr que tu la trouveras.', athena: 'Suis un ruisseau : il mène toujours à sa source.',
    apollon: 'Écoute… quelque part, une source chante.', aphrodite: 'Les plus belles se font désirer. Cherche-la !' },
  'L’eau d’abord': {
    zeus: 'Un roi commence par donner à boire aux siens.', poseidon: 'L’eau, c’est mon affaire. Écoute-moi bien.', athena: 'Commençons par l’eau : avec elle, tout pousse.',
    apollon: 'Toute belle chanson commence près d’une source.', aphrodite: 'Je suis née de l’écume, mon cœur : l’eau d’abord !' },
  'La citerne centrale': {
    zeus: 'Bien. Rassemble cette eau au cœur de ton peuple.', poseidon: 'Une source qui s’échappe ne sert à personne. Retiens-la !', athena: 'Bon travail. Il nous faut maintenant une réserve.',
    apollon: 'La source chante. Offre-lui une maison.', aphrodite: 'Joli début ! Gardons cette eau tout près de nous.' },
  'Relie la source': {
    zeus: 'Trace-lui un chemin, comme je trace l’éclair.', poseidon: 'Ouvre la voie, et mes eaux viendront à toi.', athena: 'Un aqueduc bien tracé vaut cent porteurs.',
    apollon: 'Il manque une ligne entre les deux. Dessine-la.', aphrodite: 'Unis-les donc, ces deux-là : ils s’attendent.' },
  'Loge ton peuple': {
    zeus: 'Vois tous ces gens qui te suivent. Donne-leur un toit.', poseidon: 'Un équipage dort au sec, ou il s’en va.', athena: 'Une cité, ce sont d’abord des habitants.',
    apollon: 'J’entends des voix sous les tentes. Donne-leur des murs.', aphrodite: 'Un foyer, une porte, une lampe allumée : voilà ce qui les retient.' },
  'Élève ton palais': {
    zeus: 'Il est temps que tu règnes sous un vrai toit.', poseidon: 'Tu as jeté l’ancre. Montre à tous que tu restes.', athena: 'Il te faut un lieu d’où commander.' },
  'Élève un fort': {
    zeus: 'Tes guerriers méritent un toit à eux. Bâtis-leur un fort.', poseidon: 'À chaque flotte son port, à chaque armée son fort.', athena: 'Sépare l’armée de la cité : chacune travaillera mieux.',
    apollon: 'Le fracas des armes couvre ma lyre. Éloigne-le un peu.', aphrodite: 'Que les soldats vivent un peu plus loin, mon cœur : ils ronflent.' },
  'Fais-en un bourg': {
    zeus: 'Ton camp grandit, et cela me plaît.', poseidon: 'La marée monte. Continue !', athena: 'Voici ton plan pour les jours qui viennent.',
    apollon: 'On commence à parler de toi. Chante plus haut.', aphrodite: 'Oh, cela devient charmant. Encore un effort.' },
  'Fais-en une cité': {
    zeus: 'Un bourg, déjà ! Regarde tout ce que tu as fait.', poseidon: 'Bon vent ! Prochain cap.', athena: 'Tu apprends vite. Voyons plus grand.',
    apollon: 'Il y manque encore quelques accords.', aphrodite: 'Fais-la si belle que nul ne veuille la quitter.' },
  'Fais-en une polis': {
    zeus: 'Des lois, un temple, un théâtre : voilà un vrai royaume.', poseidon: 'Pense à remercier les dieux. Moi, par exemple.', athena: 'Une polis se reconnaît à ses temples et à ses débats.',
    apollon: 'Un théâtre ! Enfin, on va m’entendre.', aphrodite: 'Il leur faut du beau et du sacré, pas seulement du pain.' },
  'Fais-en une merveille': {
    zeus: 'Même l’Olympe se penche pour te regarder.', poseidon: 'Qu’on la voie du large, de très loin.', athena: 'Plus que l’excellence, à présent.',
    apollon: 'Couvre-la d’or, qu’elle réponde au soleil.', aphrodite: 'De l’or, des fleurs. Éblouis-moi !' },
  'Tiens la plage': {
    zeus: 'Le sort de Troie se joue sur ce sable.', poseidon: 'Cette plage est à moi, et je te la confie.', athena: 'Prends ton temps, et frappe au bon moment.' },
  'Hector attend': {
    zeus: 'Il t’observe du haut de ses murs.', poseidon: 'La mer se retire toujours avant la vague.', athena: 'Il viendra. Prépare-toi, je reste à tes côtés.' },
  'Hector': {
    zeus: 'Le moment est venu. Je crois en toi.', poseidon: 'Le voilà ! Pas un pas vers mes navires.', athena: 'N’y va pas avec une seule troupe : envoie-les toutes ensemble.' },
  'La ruse d’Ulysse': {
    zeus: 'La force a échoué. J’ai hâte de voir la suite.', poseidon: 'Un cheval : mon animal sacré. Le choix me flatte.', athena: 'Cette idée-là, je l’ai soufflée à Ulysse.' },
  'Dans le ventre du cheval': {
    zeus: 'Choisis des hommes qui savent se taire.', poseidon: 'Fais-les monter à bord, et silence !', athena: 'Trois troupes suffiront, si elles sont bien choisies.' },
  'Ouvre les portes': {
    zeus: 'La nuit te cache. Avance, je veille.', poseidon: 'La brèche est là. Engouffre-toi !', athena: 'Sans bruit. Une porte ouverte vaut une armée.' },
  'Prends Troie': {
    zeus: 'Dix ans pour cette nuit. Tu y es presque.', poseidon: 'J’ai bâti ces murs autrefois. Fais-les tomber.', athena: 'Le palais est tout droit. Garde tes troupes ensemble.' },
  'Défends Troie': {
    zeus: 'J’aime cette ville. Merci de la garder avec moi.', apollon: 'Tant que je chante, Troie tient debout.', aphrodite: 'Protège-les, veux-tu ? Mon fils Énée est parmi eux.' },
  'Achille boude sous sa tente': {
    zeus: 'Sa colère te laisse du temps. Sers-t’en.', apollon: 'Le lion dort. Travaille sans bruit.', aphrodite: 'Un cœur blessé… Profitons de ce répit.' },
  'Les armes d’Achille': {
    zeus: 'Regarde bien qui se cache sous le casque.', apollon: 'Ce n’est pas lui. Je te le dis tout bas.', aphrodite: 'Même armure, autre regard. Ne t’y trompe pas.' },
  'Prépare le feu': {
    zeus: 'La foudre, je m’en charge. Les torches, c’est toi.', apollon: 'Un peu de mon soleil au bout de tes flèches.', aphrodite: 'La passion brûle. Le bois aussi.' },
  'Brûle les nefs': {
    zeus: 'Va. Ce soir, le vent souffle pour toi.', apollon: 'Tends l’arc : je guide la flèche.', aphrodite: 'Sans navires, ils cesseront peut-être de se battre.' },
};
export const conseil = (dieu, titre) => DITS[titre]?.[dieu] || '';
