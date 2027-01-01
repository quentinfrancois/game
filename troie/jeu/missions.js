// La campagne : quinze missions qui se suivent, et cinq légendes à côté. La carte du monde lit tout ici : rien n'est écrit en dur ailleurs.
// k : son nom court · n : son numéro (une légende n'en a pas, mais dit « apres » quelle mission elle s'ouvre) · lieu : une clé de lieux.js
// jeu : ce que le jeu reçoit pour démarrer, comme choixDe() dans mission.js ({ mode, depart, mi… }) ; null tant que la mission n'est pas construite
// nymphes : 1 si l'on y voit des nymphes ou des déesses, dont les corps pèsent lourd à charger
export const MISSIONS = [
  { k: 'plage', n: 1, nom: 'Le premier à terre', lieu: 'troie', hero: 'achille', txt: 'Prends la plage, bâtis le camp, trouve ton premier or et ouvre la palissade troyenne.', nymphes: 1, jeu: { depart: 'nefs' } },
  { k: 'villes', n: 2, nom: 'Vingt-trois villes', lieu: 'lyrnessos', hero: 'achille', txt: 'Bâtis un port, débarque derrière Lyrnessos et prends la ville.', jeu: null },
  { k: 'colere', n: 3, nom: 'La colère', lieu: 'troie', hero: 'ulysse', txt: 'Achille ne combat plus. Élève le mur et tiens jusqu’au soir contre tout Troie.', jeu: null },
  { k: 'feu', n: 4, nom: 'Le feu aux nefs', lieu: 'troie', hero: 'hector', txt: 'Change de camp : enfonce la porte des Achéens et brûle une nef.', jeu: null },
  { k: 'armure', n: 5, nom: 'L’armure', lieu: 'troie', hero: 'patrocle', txt: 'Sauve les nefs sous l’armure d’Achille. Et reviens, si tu peux.', jeu: null },
  { k: 'fleuve', n: 6, nom: 'Le fleuve et la lance', lieu: 'troie', hero: 'achille', txt: 'Repousse les Troyens dans le Scamandre, puis va trouver Hector.', jeu: null },
  { k: 'amazones', n: 7, nom: 'La reine des Amazones', lieu: 'troie', hero: 'penthesilee', txt: 'Traverse la plaine au galop et brise la ligne grecque.', jeu: null },
  { k: 'cheval', n: 8, nom: 'Le cheval', lieu: 'troie', hero: 'ulysse', txt: 'Bâtis le cheval, cache tes hommes, et ouvre la porte de nuit.', jeu: null },
  { k: 'cicones', n: 9, nom: 'Les Cicones', lieu: 'ismaros', hero: 'ulysse', txt: 'Prends la ville, puis rembarque avant que les voisins n’arrivent.', jeu: null },
  { k: 'personne', n: 10, nom: 'Personne', lieu: 'cyclope', hero: 'ulysse', txt: 'Crève l’œil du géant, et sors vivant de son île.', jeu: null },
  { k: 'port', n: 11, nom: 'Le port fermé', lieu: 'telepyle', hero: 'ulysse', txt: 'Un abri trop parfait. Sors-en ce que tu peux.', jeu: null },
  { k: 'magicienne', n: 12, nom: 'La magicienne', lieu: 'aiaie', hero: 'ulysse', txt: 'Circé a changé tes hommes. Va seul lui tenir tête.', jeu: null },
  { k: 'ombres', n: 13, nom: 'Les ombres', lieu: 'enfers', hero: 'ulysse', txt: 'Parle aux morts, à tous ceux que tu as perdus.', jeu: null },
  { k: 'detroit', n: 14, nom: 'Le détroit', lieu: 'charybde', hero: 'ulysse', txt: 'Écoute les Sirènes, puis tiens la barre entre Skylla et Charybde.', jeu: null },
  { k: 'arc', n: 15, nom: 'L’arc', lieu: 'ithaque', hero: 'ulysse', txt: 'Tends l’arc que nul autre ne tend, et reprends ta maison.', jeu: null },
  { k: 'toison', apres: 'villes', nom: 'La Toison d’or', lieu: 'iolcos', hero: null, txt: 'Avec Jason et Médée, passe Talos, le géant de bronze.', jeu: null },
  { k: 'hydre', apres: 'feu', nom: 'L’Hydre', lieu: 'lerne', hero: null, txt: 'Coupe, puis brûle : chaque cou repousse sinon.', jeu: null },
  { k: 'sanglier', apres: 'armure', nom: 'Le sanglier', lieu: 'calydon', hero: null, txt: 'Chasse avec Atalante la bête envoyée par Artémis.', jeu: null },
  { k: 'minotaure', apres: 'cheval', nom: 'Le Minotaure', lieu: 'crete', hero: null, txt: 'Entre dans le Labyrinthe, et ressors-en par le fil d’Ariane.', jeu: null },
  { k: 'geants', apres: 'arc', nom: 'La guerre des Géants', lieu: 'phlegra', hero: null, txt: 'Les dieux ne gagneront pas sans un mortel.', jeu: null },
];
// ce que l'on dit de toi, selon le Kléos de toute la campagne
export const TITRES = [[0, 'Sans nom'], [5000, 'On te nomme'], [25000, 'On te craint'], [80000, 'On te chante'], [160000, 'Ta gloire ne mourra pas']];

const CLE = 'kleos-campagne', lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } }, de = k => MISSIONS.find(m => m.k === k);
// le meilleur Kléos d'une mission gagnée ; null si elle ne l'est pas encore
export const resultat = k => lire()[k] ?? null;
// une victoire : on garde le meilleur résultat. Rend vrai si c'est un nouveau record
export function noter(k, kleos) { const L = lire(), n = Math.max(0, Math.round(kleos) || 0); if (!de(k) || L[k] >= n) return false; L[k] = n; try { localStorage.setItem(CLE, JSON.stringify(L)); } catch { } return true; }
export const total = () => { const L = lire(); return MISSIONS.reduce((s, m) => s + (L[m.k] || 0), 0); };
export const titreDe = n => TITRES.filter(t => n >= t[0]).at(-1)[1];
// finie, ouverte (on peut la jouer), fermee (la précédente n'est pas gagnée), bientot (elle n'est pas encore construite)
export const avant = m => m.apres ? de(m.apres) : MISSIONS.find(q => q.n === m.n - 1);
export function etat(m) { if (resultat(m.k) !== null) return 'finie'; const a = avant(m); return a && resultat(a.k) === null ? 'fermee' : m.jeu ? 'ouverte' : 'bientot'; }
// l'histoire se découvre pas à pas : ce qui est gagné, ce qui se joue, et la suivante. Rien tant qu'aucune mission n'est construite : la carte reste alors comme avant
export function visibles() {
  if (!MISSIONS.some(m => m.jeu)) return []; const S = MISSIONS.filter(m => m.n), i = S.findIndex(m => etat(m) !== 'finie');
  return [...(i < 0 ? S : S.slice(0, i + (etat(S[i]) === 'ouverte' ? 2 : 1))), ...MISSIONS.filter(m => !m.n && (etat(m) === 'finie' || etat(m) === 'ouverte'))];
}
// ce que le jeu reçoit. Le numéro multiplie le Kléos ; une légende compte comme la dernière mission gagnée
export const choixDeMission = (m, niv = 1) => ({ chap: 1, camp: 1, depart: 'cite', dieu: 'zeus', niv, ...(m.hero ? { hero: m.hero } : {}), ...m.jeu, histoire: m.k, numero: m.n || Math.max(1, ...MISSIONS.filter(q => q.n && etat(q) === 'finie').map(q => q.n)) });
