// Une mission composée par le joueur : le but, le lieu, l'heure, les deux armées, leurs chefs et leurs monstres. Ici, rien que des choix et des règles ; la bataille les lit, l'accueil les affiche.
import { HEROS } from './heros.js';
import { DIEUX } from './histoire.js';

const borne = (v, a, b) => v < a ? a : v > b ? b : v, R = Math.random, parmi = L => L[R() * L.length | 0];
// où l'on se bat : le centre du champ, et son rayon. chap : le monde à bâtir
export const DECORS = {
  plaine: { nom: 'La plaine', dit: 'L’herbe haute, et Troie au loin sur sa colline', de: 'dans la plaine', chap: 1, x: -14, z: 70, r: 62 },
  murs: { nom: 'Sous les murs', dit: 'Au pied des remparts de Troie, devant la grande porte', de: 'sous les murs de Troie', chap: 1, x: 0, z: -62, r: 60 },
  fleuve: { nom: 'Le Scamandre', dit: 'Le fleuve et son pont sur un flanc', de: 'au bord du Scamandre', chap: 1, x: -44, z: 20, r: 60 },
  nefs: { nom: 'Les nefs', dit: 'Le camp achéen et la mer derrière les lignes', de: 'devant les nefs', chap: 1, x: 0, z: 142, r: 58 },
  ile: { nom: 'L’île du Cyclope', dit: 'Une vallée verte sous la montagne qui fume', de: 'sur l’île du Cyclope', chap: 2, x: -14, z: -32, r: 58 },
  cite: { nom: 'Ta cité', dit: 'Une cité déjà grande, ses murs et sa grande porte', de: 'devant ta cité', chap: 1, x: -20, z: 112, r: 46 },
};
export const HEURES = { matin: ['Matin', 66, 'au matin'], midi: ['Midi', 270, 'en plein midi'], soir: ['Soir', 452, 'au soir'], nuit: ['Nuit', 600, 'de nuit'] };
export const BUTS = {
  bataille: { nom: 'Bataille', dit: 'Deux armées face à face. Brise leurs lignes.' },
  chasse: { nom: 'Monstre', dit: 'Il tombe, ou c’est toi.' },
  tenir: { nom: 'Siège', dit: 'Ils montent à l’assaut de tes murs. Ne cède pas.' },
};
// ce qu'une armée peut aligner : le nom par camp, et combien d'hommes dans une troupe
export const GENRES = {
  lance: { 1: 'Hoplites', 0: 'Gardes troyens', n: 28, ico: 'casque' }, epee: { 1: 'Myrmidons', 0: 'Dardaniens', n: 24, ico: 'epee' }, arc: { 1: 'Archers', 0: 'Archers', n: 20, ico: 'arc' },
  cheval: { 1: 'Cavaliers', 0: 'Amazones', n: 14, ico: 'cheval' }, char: { 1: 'Cavalerie lourde', 0: 'Cavaliers de Troie', n: 10, ico: 'char' },
};
export const TYPE = { 1: { lance: 'hoplite', epee: 'myrmidon', arc: 'archer', cheval: 'cavalier', char: 'char' }, 0: { lance: 'garde', epee: 'dardanien', arc: 'archerTroyen', cheval: 'amazone', char: 'charT' } };
// max : combien on peut en aligner en face, puis chez soi
export const MONSTRES = {
  cyclope: { nom: 'Cyclopes', un: 'un Cyclope', dit: 'Des géants à l’œil unique', max: [3, 0], poids: 1.8 }, minotaure: { nom: 'Minotaure', un: 'le Minotaure', dit: 'Il charge tête baissée', max: [1, 1], poids: 3.4 }, polypheme: { nom: 'Polyphème', un: 'Polyphème', dit: 'Le fils de Poséidon. Il lance des rochers', max: [1, 0], poids: 6 },
  helepole: { nom: 'Hélépole', un: 'l’hélépole', dit: 'La preneuse de villes, une tour de siège géante', max: [0, 1], poids: 4 },
};
export const TROUPES_MAX = 10, GENRE_MAX = 5, DEFAUT = { lance: 3, epee: 2, arc: 2, cheval: 2, char: 0 };
const KG = Object.keys(GENRES), KM = Object.keys(MONSTRES), entier = (v, m) => borne(Math.round(+v) || 0, 0, m);
export const nbTroupes = c => KG.reduce((s, k) => s + (c?.[k] || 0), 0), nbMonstres = c => KM.reduce((s, k) => s + (c?.[k] || 0), 0);
const jouables = camp => Object.keys(HEROS).filter(k => HEROS[k].jouable && HEROS[k].camp === camp), dieux = camp => Object.keys(DIEUX).filter(k => DIEUX[k].camp === undefined || DIEUX[k].camp === camp);

// une armée remise dans les règles : jamais plus d'hommes que l'appareil n'en porte
const armee = (c, moi) => { const o = {}; let n = 0; for (const k of KG) { o[k] = Math.min(entier(c?.[k], GENRE_MAX), TROUPES_MAX - n); n += o[k]; } for (const k of KM) o[k] = entier(c?.[k], MONSTRES[k].max[moi ? 1 : 0]); return o; };
// tout ce qui entre ici ressort jouable : une mission gardée, un ami sur une autre version, un vieux réglage
export function normaliser(q = {}) {
  const but = BUTS[q.but] ? q.but : 'bataille', camp = but === 'tenir' ? 1 : q.camp === 0 ? 0 : 1, lieu = but === 'tenir' ? 'cite' : DECORS[q.lieu] && q.lieu !== 'cite' ? q.lieu : 'plaine', J = jouables(camp), E = jouables(1 - camp), D = dieux(camp), hero = J.includes(q.hero) ? q.hero : J[0];
  const o = { but, camp, lieu, saison: entier(q.saison, 3), heure: HEURES[q.heure] ? q.heure : 'matin', hero, dieu: D.includes(q.dieu) ? q.dieu : D[0], niv: q.niv === undefined ? 1 : entier(q.niv, 2), amis: [...new Set(q.amis || [])].filter(k => J.includes(k) && k !== hero).slice(0, 2), chefs: [...new Set(q.chefs || [])].filter(k => E.includes(k)).slice(0, 3), nous: armee(q.nous || DEFAUT, true), eux: armee(q.eux || DEFAUT, false), assauts: borne(Math.round(+q.assauts) || 2, 1, 4) };
  o.qui = [...new Set(q.qui || [])].filter(k => o.amis.includes(k) || but !== 'tenir' && o.chefs.includes(k)).slice(0, 3); // les héros tenus par un ami ; les autres sont joués par l'ordinateur
  if (!nbTroupes(o.nous)) o.nous.lance = 1; if (but === 'chasse' && !nbMonstres(o.eux)) o.eux.cyclope = 1; if (but === 'tenir') o.eux.polypheme = 0; if (but !== 'chasse' && nbTroupes(o.eux) < 1 && !nbMonstres(o.eux)) o.eux.lance = 1; if (but === 'tenir' && nbTroupes(o.eux) < 1) o.eux.lance = 1;
  if (q.nom) o.nom = String(q.nom).replace(/[<>&"]/g, '').trim().slice(0, 32); if (q.id) o.id = String(q.id).slice(0, 20); return o;
}
// ce que le jeu reçoit pour démarrer
export const choixDe = o => ({ mode: o.but === 'tenir' ? 'essai' : 'bataille', chap: DECORS[o.lieu].chap, camp: o.camp, hero: o.hero, dieu: o.dieu, niv: o.niv, depart: 'cite', mi: o });
export const nomDe = o => o.nom || (o.but === 'chasse' ? `${maj(MONSTRES[KM.find(k => o.eux[k])]?.un || 'le monstre')}, ${HEURES[o.heure][2]}` : o.but === 'tenir' ? `La cité assiégée, ${HEURES[o.heure][2]}` : `Bataille ${DECORS[o.lieu].de}`);
export const maj = t => t.charAt(0).toUpperCase() + t.slice(1);

/* ----- la balance d'or : Zeus y pèse deux sorts avant le combat (Iliade, VIII et XXII) ----- */
const PDS = { lance: 1, epee: 1, arc: .95, cheval: 1, char: 1.05 };
export function peser(o) {
  const p = (c, h) => KG.reduce((s, k) => s + PDS[k] * (c[k] || 0), 0) + KM.reduce((s, k) => s + MONSTRES[k].poids * (c[k] || 0), 0) + .8 * h; let n = p(o.nous, 1 + o.amis.length), e = p(o.eux, o.chefs.length); if (o.but === 'tenir') { n += 7; e *= 1 + .55 * (o.assauts - 1); } e *= [.72, 1, 1.28][o.niv]; const k = borne((n - e) / (n + e) * 2.2, -1, 1);
  return { k, dit: k > .55 ? 'Les dieux sont avec toi' : k > .18 ? 'L’avantage est à toi' : k > -.18 ? 'Les destins s’équilibrent' : k > -.55 ? 'Un combat difficile' : 'Il faudra un exploit' };
}

/* ----- des rangs pour n'importe quelle armée : [genre, hommes, à côté, en retrait] ----- */
export const RANGS = {
  phalange: [['lance', 28, -19, 0], ['lance', 28, 0, 0], ['lance', 28, 19, 0], ['epee', 24, -10, 13], ['epee', 24, 10, 13], ['arc', 20, -11, 25], ['arc', 20, 11, 25], ['cheval', 14, -37, 9], ['cheval', 14, 37, 9]],
  tenaille: [['lance', 28, -10, 4], ['lance', 28, 10, 4], ['lance', 28, 0, 16], ['epee', 24, -30, 0], ['epee', 24, 30, 0], ['arc', 20, -20, 18], ['arc', 20, 20, 18], ['cheval', 14, -50, -4], ['cheval', 14, 50, -4]],
  coin: [['epee', 24, 0, -5], ['lance', 28, -17, 6], ['lance', 28, 17, 6], ['epee', 24, 0, 9], ['lance', 28, 0, 22], ['arc', 20, -21, 21], ['arc', 20, 21, 21], ['cheval', 14, -38, 17], ['cheval', 14, 38, 17]],
};
const memeQue = (c, d) => KG.every(k => (c[k] || 0) === (d[k] || 0));
export function rangs(c, plan) {
  if (!c || memeQue(c, DEFAUT)) return RANGS[plan]; const L = [], n = k => c[k] || 0, ligne = (k, N, pas, v) => { for (let i = 0; i < N; i++) L.push([k, GENRES[k].n, (i - (N - 1) / 2) * pas, v]); return N ? (N - 1) / 2 * pas + 10 : 0; }, ailes = (k, N, u, v) => { for (let i = 0; i < N; i++) { const s = N % 2 && i === N - 1 && N > 1 ? 0 : i % 2 ? 1 : -1; L.push([k, GENRES[k].n, s ? s * (u + (i / 2 | 0) * 17) : 0, s ? v : v + 30]); } };
  let v = 0, w = 0; const rang = (k, pas, d = 13) => { if (!n(k)) return; w = Math.max(w, ligne(k, n(k), pas, v)); v += d; };
  if (plan === 'coin') { const E = n('epee'); if (E) { L.push(['epee', GENRES.epee.n, 0, -5]); for (let i = 1; i < E; i++) L.push(['epee', GENRES.epee.n, i === 1 ? 0 : (i % 2 ? 1 : -1) * 19, i === 1 ? 9 : 20]); } ailes('lance', n('lance'), 17, 6); v = 33; w = 30; rang('arc', 21); }
  else if (plan === 'tenaille') { v = 4; rang('lance', 20); const u = Math.max(w + 10, 20); ailes('epee', n('epee'), u, 0); if (n('epee')) w = u + 10; v = Math.max(v, 18); const W = w; rang('arc', 22); w = Math.max(W, w); }
  else { rang('lance', 19); rang('epee', 20, 12); rang('arc', 22); }
  ailes('cheval', n('cheval'), Math.max(20, w + 10), plan === 'tenaille' ? -4 : 9); ailes('char', n('char'), Math.max(20, w + 10) + (n('cheval') ? 1 : 0), plan === 'tenaille' ? 14 : n('cheval') ? 27 : 9);
  // deux troupes ne partent jamais l'une dans l'autre : la seconde prend la place libre la plus proche
  const P = [], libre = (u, w) => !P.some(p => Math.abs(p[2] - u) < 16 && Math.abs(p[3] - w) < 11.5); for (const q of L) { q[2] = borne(q[2], -58, 58); if (q[3] > 46 || !libre(q[2], q[3])) { let m = 1e9, r = null; for (let u = -58; u <= 58; u += 2) for (let w = -5; w <= 46; w += 3) { const d = Math.abs(u - q[2]) + Math.abs(w - q[3]) * 1.2; if (d < m && libre(u, w)) { m = d; r = [u, w]; } } if (r) [q[2], q[3]] = r; } P.push(q); } return L;
}

// ceux qui arrivent après : une part de l'armée, et de ses propres troupes
export const reserve = (c, part) => { const K = ['cheval', 'char', 'epee', 'lance', 'arc'].filter(k => c[k]), n = K.length ? Math.max(1, Math.round(nbTroupes(c) * part)) : 0; return Array.from({ length: n }, (_, i) => [K[i % K.length], GENRES[K[i % K.length]].n, (i - (n - 1) / 2) * 22]); };

/* ----- ce que l'on dit quand c'est fini ----- */
export const de = n => (/^[AEÉÈIOUYH]/.test(n) ? 'd’' : 'de ') + n;
export function dire(o, v) {
  const c = o.chefs?.length ? HEROS[o.chefs[0]].nom : '', M = KM.find(k => o.eux?.[k]), m = M ? maj(MONSTRES[M].un) : '';
  if (o.but === 'chasse') return v ? [`${m} est tombé`, M === 'polypheme' ? 'La terre tremble une dernière fois. Au large, Poséidon a entendu tomber son fils.' : 'On viendra de loin voir ce que tu as abattu. Et l’on demandera ton nom.'] : [`${m} est resté debout`, 'Tes rangs ont volé comme la paille. Reviens avec des arcs, et moins de hâte.'];
  if (o.but === 'tenir') return v ? ['La cité a tenu', 'Ils ont tout jeté contre tes murs, et tes murs sont debout. Ce soir, les lampes restent allumées.'] : ['Ta cité est tombée', 'Le palais est pris. Une autre fois, garde tes archers sur le mur et ta cavalerie au repos.'];
  if (v && o.eux && !nbTroupes(o.eux)) return [nbMonstres(o.eux) > 1 ? 'Ils sont tombés' : `${m} est tombé`, 'La terre ne tremble plus. On viendra de loin voir ce que tu as abattu. Et l’on demandera ton nom.'];
  const L = { plaine: ['La plaine est à toi', 'La plaine est perdue'], murs: o.camp ? ['Troie ferme ses portes', 'Les murs ont vaincu'] : ['Les murs sont sauvés', 'L’ennemi est à la porte'], fleuve: ['Le gué est à toi', 'Le fleuve emporte tes morts'], nefs: o.camp ? ['Les nefs sont sauvées', 'Les nefs brûlent'] : ['Les nefs brûlent', 'Repoussés des nefs'], ile: ['La vallée est à toi', 'La vallée est perdue'] }[o.lieu] || ['La plaine est à toi', 'La plaine est perdue'];
  return [L[v ? 0 : 1], v ? `${c ? `${c} recule, et les siens avec lui.` : o.lieu === 'ile' ? 'L’ennemi s’enfuit par la vallée.' : o.camp ? 'Les Troyens refluent vers leurs murs.' : 'Les Achéens refluent vers leurs nefs.'} Ce soir, on chantera ton nom autour des feux.` : 'Tes lignes ont cédé. Demain, tu les placeras autrement.'];
}

/* ----- des missions toutes prêtes, prises dans les poèmes ----- */
export const IDEES = [
  { nom: 'Le feu aux nefs', src: 'Iliade, XV', dit: 'Hector est au pied des navires, une torche à la main. Ajax saute de pont en pont pour les sauver.', o: { but: 'bataille', lieu: 'nefs', heure: 'soir', saison: 2, camp: 1, hero: 'ajax', dieu: 'poseidon', amis: [], chefs: ['hector', 'paris'], nous: { lance: 4, epee: 1, arc: 2, cheval: 0, char: 0 }, eux: { lance: 2, epee: 3, arc: 2, cheval: 0, char: 1 } } },
  { nom: 'Le raid de minuit', src: 'Iliade, X', dit: 'Diomède et Ulysse se glissent de nuit vers le camp des Thraces et les chevaux blancs de Rhésos.', o: { but: 'bataille', lieu: 'plaine', heure: 'nuit', saison: 3, camp: 1, hero: 'diomede', dieu: 'athena', amis: ['ulysse'], chefs: [], nous: { lance: 0, epee: 3, arc: 1, cheval: 1, char: 0 }, eux: { lance: 3, epee: 0, arc: 1, cheval: 0, char: 2 } } },
  { nom: 'La reine des Amazones', src: 'Quintus de Smyrne, I', dit: 'Hector est mort. Penthésilée entre en guerre avec ses cavalières. Achille et Ajax l’attendent.', o: { but: 'bataille', lieu: 'murs', heure: 'matin', saison: 1, camp: 1, hero: 'achille', dieu: 'zeus', amis: ['ajax'], chefs: ['penthesilee'], nous: { lance: 4, epee: 2, arc: 1, cheval: 1, char: 0 }, eux: { lance: 1, epee: 1, arc: 1, cheval: 5, char: 0 } } },
  { nom: 'Les chevaux d’Énée', src: 'Iliade, V', dit: 'Diomède, porté par Athéna, blesse Énée, puis Aphrodite accourue pour sauver son fils.', o: { but: 'bataille', lieu: 'fleuve', heure: 'midi', saison: 0, camp: 1, hero: 'diomede', dieu: 'athena', amis: [], chefs: ['enee'], nous: { lance: 2, epee: 1, arc: 1, cheval: 3, char: 2 }, eux: { lance: 2, epee: 3, arc: 1, cheval: 0, char: 3 } } },
  { nom: 'Le Cyclope en plein jour', src: 'D’après l’Odyssée, IX', dit: 'Chez Homère, Ulysse l’aveugle au fond de son antre. Ici, tu l’affrontes dehors.', o: { but: 'chasse', lieu: 'ile', heure: 'midi', saison: 0, camp: 1, hero: 'ulysse', dieu: 'athena', amis: [], chefs: [], nous: { lance: 3, epee: 2, arc: 3, cheval: 0, char: 0 }, eux: { polypheme: 1 } } },
  { nom: 'Hector force le camp', src: 'Iliade, XII', dit: 'Hector soulève un rocher et le jette contre la porte. Les gonds cèdent.', o: { but: 'bataille', lieu: 'nefs', heure: 'midi', saison: 1, camp: 0, hero: 'hector', dieu: 'zeus', amis: ['enee'], chefs: ['ajax', 'menelas'], nous: { lance: 2, epee: 3, arc: 2, cheval: 0, char: 2 }, eux: { lance: 4, epee: 1, arc: 3, cheval: 0, char: 0 } } },
  { nom: 'Tenir jusqu’au soir', src: 'Iliade, VIII', dit: 'Zeus a penché sa balance. Les Troyens repoussent les Achéens jusque derrière leur mur.', o: { but: 'tenir', heure: 'soir', saison: 2, camp: 1, hero: 'agamemnon', dieu: 'zeus', amis: ['ajax'], chefs: ['hector'], nous: { lance: 4, epee: 2, arc: 1, cheval: 1, char: 0 }, eux: { lance: 4, epee: 2, arc: 1, cheval: 1, char: 1 }, assauts: 2 } },
];
// au hasard, mais jamais perdu d'avance
export function auHasard(niv = 1) {
  const camp = R() < .7 ? 1 : 0, comp = n => { const c = { lance: 0, epee: 0, arc: 0, cheval: 0, char: 0 }; while (n-- > 0) { const k = parmi(['lance', 'lance', 'epee', 'epee', 'arc', 'cheval', 'char']); if (c[k] < 4) c[k]++; else n++; } return c; }, but = parmi(['bataille', 'bataille', 'bataille', 'chasse', camp ? 'tenir' : 'bataille']); let m = null, e = 9;
  const base = { but, camp, niv, lieu: parmi(Object.keys(DECORS).filter(k => k !== 'cite')), saison: R() * 4 | 0, heure: parmi(Object.keys(HEURES)), hero: parmi(jouables(camp)), dieu: parmi(dieux(camp)), amis: R() < .6 ? [parmi(jouables(camp))] : [], chefs: [parmi(jouables(1 - camp))] };
  for (let i = 0; i < 40; i++) { const eux = comp(but === 'chasse' ? R() * 4 | 0 : 5 + R() * 5 | 0); if (but === 'chasse') eux[parmi(['cyclope', 'minotaure', 'polypheme'])] = 1; else if (R() < .35) eux[parmi(['cyclope', 'minotaure'])] = 1; const o = normaliser({ ...base, nous: comp(5 + R() * 5 | 0), eux }), k = Math.abs(peser(o).k - .05); if (k < e) { e = k; m = o; } } return m;
}

/* ----- les missions que le joueur garde ----- */
const CLE = 'kleos-missions', COURS = 'kleos-mission', lire = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
export const gardees = () => (Array.isArray(lire(CLE)) ? lire(CLE) : []).slice(0, 12).map(normaliser), garder = o => { const q = { ...o, id: o.id || Date.now().toString(36), nom: nomDe(o) }; ecrire(CLE, [q, ...gardees().filter(m => m.id !== q.id)].slice(0, 12)); return q; }, oublier = id => ecrire(CLE, gardees().filter(m => m.id !== id));
export const enCours = () => normaliser(lire(COURS) || IDEES[0].o), retenir = o => ecrire(COURS, o);
