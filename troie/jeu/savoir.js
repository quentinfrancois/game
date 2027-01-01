// Apprendre en jouant : le livre de Troie (héros, dieux, histoire, lieux) et les énigmes du Sphinx.
import { HEROS, LIEUX } from './heros.js';

const $ = i => document.getElementById(i), tete = k => `<img class="tete" src="portraits/${k}.webp" alt="" draggable="false">`;
const fine = t => t.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
// la guerre de Troie dans l'ordre où les Anciens la racontent
export const FRISE = [
  ['La pomme de Discorde', 'Aux noces de Thétis, tous les dieux sont invités, sauf Éris. Vexée, elle jette une pomme d’or : « À la plus belle ».'],
  ['Le jugement de Pâris', 'Héra, Athéna et Aphrodite veulent la pomme. Pâris choisit Aphrodite, qui lui promet Hélène.'],
  ['Hélène quitte Sparte', 'Pâris l’emmène à Troie. Tous les rois de Grèce avaient juré de défendre son mari, Ménélas.'],
  ['Le vent d’Aulis', 'La flotte ne peut pas partir. Agamemnon sacrifie sa fille Iphigénie. On dit qu’Artémis la sauva.'],
  ['Neuf ans sur la plage', 'Les Achéens campent près de leurs nefs et prennent une à une les villes alliées de Troie.', 'Achéens, premier acte'],
  ['La colère d’Achille', 'Agamemnon lui prend Briséis. Achille refuse de combattre : l’Iliade commence ici, la dernière année.'],
  ['Le feu aux nefs', 'Hector enfonce la porte du camp et brûle la nef de Protésilas.', 'Troyens, dernier acte'],
  ['La mort de Patrocle', 'Il part au combat sous l’armure d’Achille. Apollon le frappe, Hector l’achève.', 'Troyens, deuxième acte'],
  ['Achille contre Hector', 'Achille venge son ami au pied des murs. La nuit, le vieux Priam vient lui réclamer le corps de son fils.', 'Achéens, deuxième acte'],
  ['La reine des Amazones', 'Penthésilée vient secourir Troie avec ses cavalières. Achille la tue et la pleure.'],
  ['La flèche de Pâris', 'Guidée par Apollon, elle touche Achille au talon, le seul endroit où il peut mourir.'],
  ['Le cheval de bois', 'Épéios le bâtit avec l’aide d’Athéna, Ulysse s’y cache avec ses hommes. Cassandre et Laocoon préviennent les Troyens, en vain. Plus de mille ans après, le voyageur Pausanias y voyait plutôt une machine à percer les murs.', 'Achéens, troisième acte'],
  ['La chute de Troie', 'La ville brûle. Énée s’enfuit, son père sur les épaules : ses descendants fonderont Rome.', 'Achéens, dernier acte'],
  ['Le long retour', 'Ulysse mettra dix ans à revoir Ithaque et Pénélope. C’est l’Odyssée.'],
];
// ce que le mode test emprunte à une autre guerre, et d'où on le tient : Diodore (XX, 91 et 96), Plutarque (Démétrios, 21), Vitruve (X, 16), Pline (XXXIV, 41)
export const APRES = [
  ['L’hélépole, « la preneuse de villes »', 'En 305 avant J.-C., Démétrios assiège Rhodes avec une tour roulante de neuf étages, couverte de plaques de fer. Diodore compte 3 400 hommes pour la mouvoir. Plutarque écrit qu’elle avançait droite, sans vaciller, dans un grand bruit.', 'Mode test'],
  ['Comment Rhodes lui a tenu tête', 'Une nuit, les Rhodiens font tomber des plaques à coups de machines et lancent du feu sur le bois mis à nu : Démétrios doit la reculer. Vitruve raconte aussi qu’ils inondèrent son chemin, et qu’elle s’embourba.'],
  ['Le Colosse de Rhodes', 'Le siège levé, Rhodes vend les machines abandonnées, trois cents talents dit Pline, et bâtit avec cet argent sa statue géante du Soleil.'],
  ['La catapulte sur roues', 'La première catapulte connue naît à Syracuse en 399 avant J.-C. ; la nôtre lance des pierres d’un seul bras, avec une fronde, comme celle que décrit Ammien Marcellin (XXIII, 4). Végèce écrit que chaque légion en emmenait dix, une par cohorte, tirées tout armées par des bœufs (II, 25).', 'L’atelier de siège'],
  ['Le théâtre et le dieu', 'À Athènes, les jeunes gens amenaient la statue de Dionysos au théâtre, de nuit, à la lueur des torches : une inscription du IIe siècle avant J.-C. les en remercie (IG II² 1006). Le chœur et les acteurs portaient des masques, et trois acteurs se partageaient tous les rôles (Aristote, Poétique, 1449a).', 'Le théâtre'],
  ['La course aux flambeaux', 'À Athènes, on courait depuis l’autel de Prométhée jusqu’à la ville, une torche à la main : celui dont la flamme s’éteignait avait perdu (Pausanias, I, 30). La course se donnait aussi le soir, avant une fête de nuit (Platon, République, 328a).', 'Le stade'],
  ['La trirème', 'Elle vient cinq siècles après Troie : Thucydide écrit que les premières de Grèce sortirent des chantiers de Corinthe (I, 13). Trois rangs de rames de chaque côté, et un éperon de bronze à la proue pour ouvrir les coques.', 'Le port'],
  ['La Syracusaine, le navire géant', 'Au IIIe siècle avant J.-C., Hiéron de Syracuse fait bâtir un navire comme on n’en avait jamais vu : huit tours, une catapulte d’Archimède, un gymnase, des bains, des jardins. Archimède seul sut la mettre à l’eau. Trop grande pour la plupart des ports, elle fut offerte au roi d’Égypte (Athénée, V, 206 à 209).'],
];
const PARTI = { zeus: 'Il pèse les destins et change souvent d’avis.', hera: 1, athena: 1, poseidon: 1, hephaistos: 1, hermes: 1, apollon: 0, aphrodite: 0, ares: 0, artemis: 0, demeter: 'Elle ne prend pas parti.', dionysos: 'Il ne prend pas parti.', hades: 'Il attend les ombres des deux camps.' };
const DITS = {
  olympe: 'La demeure des dieux, au-dessus des nuages.', phthie: 'Le royaume de Pélée et d’Achille, en Thessalie.', delphes: 'L’oracle d’Apollon. Les Grecs y plaçaient le centre du monde.', thebes: 'La ville aux sept portes, fondée par Cadmos.', aulis: 'Le port où la flotte attendit le vent.', athenes: 'La ville d’Athéna, qui y fit pousser l’olivier.', mycenes: 'La cité d’Agamemnon, « riche en or » selon Homère.', argos: 'Le royaume de Diomède.', sparte: 'Le palais de Ménélas et d’Hélène.', pylos: 'La cité du vieux Nestor.', ithaque: 'L’île d’Ulysse, de Pénélope et de Télémaque.', crete: 'L’île de Minos, du Labyrinthe et du Minotaure.', troie: 'La ville aux murs bâtis par Poséidon et Apollon.', lemnos: 'L’île où tomba Héphaïstos quand Zeus le jeta de l’Olympe.', ephese: 'Le grand sanctuaire d’Artémis.', naxos: 'Là, Dionysos trouva Ariane, abandonnée par Thésée.', styx: 'Au bord de l’Achéron, on venait interroger les morts.', amazones: 'Le royaume de Penthésilée, au bord de la mer Noire.',
};
const REGNE = { achille: 'phthie', ulysse: 'ithaque', agamemnon: 'mycenes', menelas: 'sparte', diomede: 'argos', nestor: 'pylos', idomenee: 'crete', priam: 'troie', penthesilee: 'amazones' };
const compte = v => { try { const n = +localStorage.getItem('kleos-savoir') || 0; if (v) localStorage.setItem('kleos-savoir', n + v); return n + (v || 0); } catch { return 0; } };

/* ----- le livre ----- */
export class Livre {
  constructor(son) { this.son = son; this.o = 'heros'; this.k = 'achille'; const E = $('livre'); E.onclick = e => { const b = e.target.closest('button'); if (!b) return e.target === E && this.fermer(); this.son?.jouer?.('touche'); if (b.classList.contains('clore')) return this.fermer(); if (b.dataset.o) { this.o = b.dataset.o; this.k = { heros: 'achille', dieux: 'zeus' }[this.o]; return this.peindre(true); } if (b.dataset.h) { this.k = b.dataset.h; this.peindre(); } }; }
  ouvrir() { $('livre').hidden = false; this.peindre(true); }
  fermer() { $('livre').hidden = true; }
  peindre(haut) {
    const O = [['heros', 'Héros'], ['dieux', 'Dieux'], ['histoire', 'Histoire'], ['lieux', 'Lieux']], n = compte(), C = $('livreCorps'), y = C?.scrollTop || 0; let h = '';
    const rang = L => `<div class="rangee">${L.map(k => `<button data-h="${k}" aria-pressed="${k === this.k}" title="${HEROS[k].nom}">${tete(k)}<span>${HEROS[k].nom}</span></button>`).join('')}</div>`, K = HEROS[this.k];
    if (this.o === 'heros') { const L = c => Object.keys(HEROS).filter(k => !HEROS[k].dieu && HEROS[k].camp === c), l = REGNE[this.k]; h = `<h3>Les Achéens</h3>${rang(L(1))}<h3>Les Troyens</h3>${rang(L(0))}<div class="fiche">${tete(this.k)}<div><b>${K.nom}</b><i>${K.titre}</i><p>${fine(K.bio)}</p>${K.don ? `<p class="don"><b>${K.don}</b> ${fine(K.donTexte)}</p>` : ''}${l ? `<p class="don"><b>${LIEUX[l].nom}</b> ${fine(DITS[l])}</p>` : ''}</div></div>`; }
    if (this.o === 'dieux') { const p = PARTI[this.k]; h = `${rang(Object.keys(HEROS).filter(k => HEROS[k].dieu))}<div class="fiche">${tete(this.k)}<div><b>${K.nom}</b><i>${K.titre}</i><p>${fine(K.bio)}</p><p class="don"><b>Dans la guerre</b> ${typeof p === 'string' ? p : p ? 'du côté des Achéens.' : 'du côté des Troyens.'}</p></div></div>`; }
    if (this.o === 'histoire') h = `<p class="chapo">Homère ne raconte que quelques semaines de la dixième année. Le reste vient d’autres poètes. Les étapes en bronze se jouent dans ce chapitre.</p><ol class="frise2">${FRISE.map(([t, d, j]) => `<li class="${j ? 'joue' : ''}"><b>${t}</b><p>${fine(d)}</p>${j ? `<small>${j}</small>` : ''}</li>`).join('')}</ol><h3>Des siècles après Troie</h3><ol class="frise2">${APRES.map(([t, d, j]) => `<li class="${j ? 'joue' : ''}"><b>${t}</b><p>${fine(d)}</p>${j ? `<small>${j}</small>` : ''}</li>`).join('')}</ol>`;
    if (this.o === 'lieux') h = `<ul class="lieux2">${Object.keys(DITS).map(k => `<li><b>${LIEUX[k].nom}</b><p>${fine(DITS[k])}</p></li>`).join('')}</ul>`;
    $('livre').firstElementChild.innerHTML = `<h2>Le livre de Troie</h2><button class="clore" aria-label="Fermer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.500 5.500 18.500 18.500M18.500 5.500 5.500 18.500" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg></button><nav class="onglets">${O.map(([k, t]) => `<button data-o="${k}" aria-pressed="${k === this.o}">${t}</button>`).join('')}</nav><div id="livreCorps">${h}</div>${n ? `<p class="sphinx">${n} énigme${n > 1 ? 's' : ''} du Sphinx résolue${n > 1 ? 's' : ''}</p>` : ''}`; const c = $('livreCorps'); c.scrollTop = haut ? 0 : y; for (const r of c.querySelectorAll('.rangee')) { const b = r.querySelector('[aria-pressed=true]'); if (b) r.scrollLeft = b.offsetLeft - r.offsetWidth / 2 + b.offsetWidth / 2; }
  }
}

/* ----- les énigmes ----- */
const melange = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; }, un = L => L[Math.random() * L.length | 0];
export function enigme(vues = new Set()) {
  const H = Object.keys(HEROS), h = H.filter(k => !HEROS[k].dieu), J = h.filter(k => HEROS[k].don), D = H.filter(k => HEROS[k].dieu), P = D.filter(k => typeof PARTI[k] === 'number');
  const G = [
    () => { const k = un(h), o = melange(h.filter(q => q !== k && HEROS[q].titre !== HEROS[k].titre)).slice(0, 2); return [`Qui porte ce titre : ${HEROS[k].titre} ?`, melange([k, ...o]).map(q => [HEROS[q].nom, q === k, q]), HEROS[k].bio, k]; },
    () => { const k = un(J), o = melange(J.filter(q => q !== k)).slice(0, 2); return [`Quel est le don de ${HEROS[k].nom} ?`, melange([k, ...o]).map(q => [HEROS[q].don, q === k]), `${HEROS[k].don} : ${HEROS[k].donTexte}`, k]; },
    () => { const k = un(Object.keys(REGNE)), l = REGNE[k], o = melange(Object.values(REGNE).filter(q => q !== l)).slice(0, 2); return [`D’où vient ${HEROS[k].nom} ?`, melange([l, ...o]).map(q => [LIEUX[q].nom, q === l]), DITS[l], k]; },
    () => { const k = un(P), v = PARTI[k]; return [`Dans la guerre, ${HEROS[k].nom} soutient…`, [['Les Achéens', !!v], ['Les Troyens', !v]], HEROS[k].bio, k]; },
    () => { const k = un(D), o = melange(D.filter(q => q !== k)).slice(0, 2); return [`Qui est ${HEROS[k].nom} ?`, melange([k, ...o]).map(q => [HEROS[q].titre, q === k]), HEROS[k].bio, k]; },
    () => { const i = Math.random() * (FRISE.length - 3) | 0, a = [i, i + 1 + (Math.random() * 2 | 0)]; a.push(Math.min(FRISE.length - 1, a[1] + 1 + (Math.random() * 3 | 0))); return ['Qu’est-ce qui arrive en premier ?', melange([...new Set(a)]).map(q => [FRISE[q][0], q === i]), FRISE[i][1], null]; },
  ];
  for (let n = 0; n < 30; n++) { const q = un(G)(), c = q[0] + q[1].filter(r => r[1])[0][0]; if (vues.has(c)) continue; vues.add(c); return { q: q[0], R: q[1], dit: q[2], k: q[3] }; } vues.clear(); return enigme(vues);
}
const DONS = [['or', 50], ['fer', 90], ['bois', 110], ['pierre', 90], ['nour', 120]], NOMS = { or: 'or', fer: 'fer', bois: 'bois', pierre: 'pierre', nour: 'nourriture' };
export const Sphinx = {
  majSphinx(dt) {
    const j = this.jeu, b = $('sphinx'); if (j.demo || j.fin || j.cine || j.acte > 3 || j.carnet_ < 1) { if (!b.hidden) b.hidden = true; return; } this.sphT = (this.sphT ?? 70) - dt; if (this.sphT > 0) return; if (b.hidden && !this.menu?.enigme) { b.hidden = false; this.sphT = 50; this.son.jouer('choix'); if (!this.sphDit) { this.sphDit = 1; this.message('Le Sphinx a une énigme pour toi. Une bonne réponse vaut un cadeau.', 'or'); } } else { b.hidden = true; this.sphT = 130; }
  },
  ouvrirSphinx() { $('sphinx').hidden = true; this.sphT = 130; this.vuesS ??= new Set(); this.ouvrirFiche({ enigme: enigme(this.vuesS), fait: null }); },
  peindreEnigme(m) {
    const e = m.enigme, f = m.fait; return ['L’énigme du Sphinx', 'S' + e.q + f, `<p class="enigme">${fine(e.q)}</p><div class="reponses">${e.R.map(([t, ok], i) => `<button data-a="repondre" data-k="${i}" ${f !== null ? 'disabled' : ''} class="${f === null ? '' : ok ? 'juste' : i === f ? 'faux' : ''}">${t}</button>`).join('')}</div>${f === null ? '' : `<div class="fiche">${e.k ? tete(e.k) : ''}<div><b>${e.R[f][1] ? 'Bien répondu' : 'Pas cette fois'}</b><p>${fine(e.dit)}</p>${m.don ? `<p class="don"><b>Présent du Sphinx</b> ${m.don[1]} ${m.don[0] === 'or' ? 'd’' : 'de '}${NOMS[m.don[0]]}</p>` : ''}</div></div>`}`];
  },
  repondre(i) { const m = this.menu, e = m.enigme; if (m.fait !== null) return; m.fait = i; if (e.R[i][1]) { m.don = un(DONS); this.jeu[m.don[0]] += m.don[1]; this.jeu.gloire = Math.min(100, this.jeu.gloire + 8); compte(1); this.son.jouer('pret'); } else this.son.jouer('non'); this.cleMenu = ''; this.peindreMenu(); },
};
