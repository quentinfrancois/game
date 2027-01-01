// Le Kléos : ce que l'on chantera de toi. Pendant la partie, une médaille : bronze, argent, or, puis le laurier d'or. À la fin, la médaille et un grand chiffre rond.
// Kléos = exploits × hommes ramenés × numéro de la mission. Quatre exploits de 250 points au plus : se battre, bâtir, innover, chercher l'or.
import { TYPES } from './bataille.js';

const MAX = 250, monte = (v, d) => MAX * (1 - Math.exp(-v / d)), somme = o => Object.values(o || {}).reduce((s, n) => s + n, 0);
// ce que vaut un ennemi abattu : un homme, un cavalier, un chef, un monstre
const poids = k => { const T = TYPES[k]; return !T ? 1 : T.titan || T.boss ? 150 : T.hero ? 45 : T.geant || T.creature ? 30 : T.cheval ? 2 : 1; };
// ce qui compte comme une nouveauté : les machines, les armes, les ouvrages et les ruses, chacun une seule fois
const ESSAIS = new Set(['siege', 'tourCatapulte', 'forge', 'fort', 'port', 'cheval', 'mine', 'captage', 'citerne', 'aqueduc', 'rempart', 'vigie', 'hospice', 'temple', 'colosse', 'theatre', 'agora']), ARMES = new Set(['catapulte', 'helepole', 'char', 'pompier', 'soigneur', 'macon']);
export const NOMS_K = { battre: 'Se battre', batir: 'Bâtir', innover: 'Innover', or: 'Chercher l’or' }, MED_K = { battre: 'attaque', batir: 'beaute', innover: 'armee', or: 'or' };

// les médailles : ce qu'il faut de gloire pour chacune, quelle que soit la mission
export const MED = [
  ['', ''], ['Bronze', 'Kléos de bronze', 'Médaille de bronze : on commence à dire ton nom.', 300], ['Argent', 'Kléos d’argent', 'Médaille d’argent : les aèdes apprennent ton nom.', 700],
  ['Or', 'Kléos d’or', 'Médaille d’or : on te chantera longtemps.', 1100], ['Laurier d’or', 'Kléos au laurier d’or', 'Laurier d’or : ta gloire ne mourra pas.', 1500],
];
// la médaille d'un seul exploit, selon la part de ses points
export const rangExploit = p => p >= .95 ? 4 : p >= .75 ? 3 : p >= .5 ? 2 : p >= .25 ? 1 : 0;

export const Gloires = {
  noterEssai_(k) { const N = this.bilan.neuf ??= {}; if (!N[k]) N[k] = 1; },
  // les quatre exploits. Une mission sans chantier ou sans or partage leurs points entre les autres
  exploits_() {
    const B = this.bilan, V = this.ch.vise || {}, L = { battre: monte(Object.entries(B.eux).reduce((s, [k, n]) => s + n * poids(k), 0), V.battre || 300) }; if (!this.gb && !V.sansCite) L.batir = MAX * Math.min(1, (B.cite?.note || 0) * 1.15);
    if (!this.gb) { let n = 0; for (const k in B.neuf || {}) if (ESSAIS.has(k)) n++; for (const k in B.rec) if (ARMES.has(k)) n++; for (const k in this.am || {}) n += Math.min(2, this.am[k] || 0); for (const k of ['transport', 'marchand', 'assaut', 'geante']) if (B.neuf?.['nef_' + k]) n++; L.innover = monte(n, V.innover || 5); } if (!this.gb && !V.sansOr) L.or = monte((this.nFil || 0) + (B.res.or || 0) / 700, V.or || 1.6);
    const n = Object.keys(L).length; for (const k in L) L[k] = Math.round(L[k]); return { L, max: MAX, total: Math.round(somme(L) * 4 / n) + Math.min(150, 50 * (this.justes || 0)), justes: Math.min(3, this.justes || 0) };
  },
  // tous perdus : une fois ; tous revenus : deux fois
  ramenes_() { let v = 0; for (const b of this.bats) if (b.camp && !b.civ && !b.decor && !b.mort) v += b.membres.length; const p = this.fin?.pertes ?? this.pertes; return v + p > 0 ? 1 + v / (v + p) : 1; },
  // un chiffre rond : la gloire ne se compte pas à l'unité
  kleos() { return Math.round(this.exploits_().total * this.ramenes_() * (this.ch.numero || 1) / 50) * 50; },
  // la médaille du moment. Gagnée, elle ne se perd que si l'on retombe franchement : elle ne clignote jamais
  rangK_() { const v = this.exploits_().total * this.ramenes_(), m = this.medK || 0; let n = 0; while (n < 4 && v >= MED[n + 1][3]) n++; if (n > m || n < m && v < MED[m][3] - 80) this.medK = n; return this.medK || 0; },
};
