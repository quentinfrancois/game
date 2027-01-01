// Bâtir du bout du doigt : tracer un mur, une voie ou un aqueduc, couronner une enceinte, appeler les siens d'un appui long.
import { ILE } from './chapitre.js';
import { TYPES, BATIS } from './bataille.js';
import { RES } from './cite.js';
import { TRACES, TOURS } from './reseau.js';
import { METIERS } from './polis.js';
import { medaille } from './medailles.js';
import { hauteur, SOURCES, BASE } from './monde.js';

const $ = i => document.getElementById(i), mel = (a, b, t) => a + (b - a) * t;
export const RAYONS = [
  ['cite', 'Cité', 'maison', ['maison', '~pave', '~demolir', 'ecole', 'agora']], ['eau', 'Eau', 'goutte', ['captage', 'citerne', '~aqueduc', 'vigie', '~pave', 'dessalement']], ['vivres', 'Récolte', 'ble', ['mine', 'meule', 'ferme', 'bergerie', 'entrepot']], ['murs', 'Murs', 'rempart', ['~palissade', '~rempart', 'tourGuet', 'tourCatapulte']],
  ['armee', 'Guerre', 'epee', ['fort', 'siege', 'hospice', 'atelier']], ['mer', 'Mer', 'nef', ['port']], ['culte', 'Cultes', 'temple', ['autel', 'tholos', 'temple']], ['fete', 'Fêtes', 'masque', ['taverne', 'theatre', 'stade']], ['beau', 'Beauté', 'laurier', ['~embellir', '~pave', 'jardin', 'fontaine', 'statue', 'solaire']],
];
const DIT = { cite: 'Quand les lits manquent, une maison se glisse d’elle-même entre tes bâtiments. Les champs, eux, restent libres.', eau: 'La source, le grand aqueduc, la citerne : ensuite l’eau court sous les rues et sert seule toute la cité.', vivres: 'La falaise donne la pierre et le fer. L’or s’y cache, là où le quartz blanc affleure.', murs: 'Trace du doigt, ou ceinture la cité d’un geste. Touche ensuite le mur pour y dresser tours et portes.', armee: 'L’armée vit hors de la cité. Élève un fort, puis installe dedans casernes, archers, écuries et forge. L’atelier de siège construit des catapultes qui roulent avec elle. Soigneurs et réparateurs sortent de l’hôpital et de l’atelier.', mer: 'Le port se pose sur le rivage. Sa cale construit les navires : ils portent tes troupes, commercent au loin et se battent.', culte: 'Le peuple devient solidaire : tous accourent aux incendies, mais on travaille un peu moins.', fete: 'Le peuple travaille plus vite, mais la moitié s’enfuit au premier incendie.', beau: 'Une belle cité donne du cœur à l’ouvrage.' };
const OUTILS_ = { embellir: { nom: 'Améliorer du doigt', role: 'Passe sur les toits : marbre, or et fleurs. Les maisons du peuple aussi', cout: {} }, demolir: { nom: 'Démolir du doigt', role: 'Passe sur un quartier à refaire, puis valide', cout: {} } };
const PAVE_ = { nom: 'Paver du doigt', role: 'Glisse le doigt : la rue naît dessous. Referme une boucle : c’est une place', cout: { pierre: 1 } };
const VOIX = { nour: 'Vivres', eau: 'Eau', bois: 'Bois', pierre: 'Pierre', fer: 'Fer', or: 'Or' };

export const Chantier = {
  /* ----- le grand livre des constructions ----- */
  faits(k) { // ce qu'il faut savoir avant de bâtir
    if (k === 'pave') return 'prix pour 11 mètres carrés, posé aussitôt'; if (OUTILS_[k]) return k === 'embellir' ? 'prix selon la taille de chaque toit' : 'la moitié du prix est rendue'; const D = BATIS[k], F = []; if (k === 'vigie') F.push('une équipe offerte'); if (D.debit) F.push(`${Math.round(D.debit * 60)} d’eau par minute`); if (D.revenu) F.push(`${D.revenu * 60} vivres par minute`); if (D.beau) F.push('beauté ' + '★'.repeat(Math.max(1, Math.min(3, Math.round(D.beau)))).replace(/★/g, '•')); if (D.zone) F.push('prix pour un carré de 8 mètres'); else if (D.trace) F.push(`prix pour ${Math.round(D.pas)} mètres`); else F.push(`${D.temps} s à un bâtisseur`); return F.join(' · ');
  },
  livre(j, ligne) {
    const r = this.rayon ??= 'cite', R = RAYONS.find(q => q[0] === r), L = R[3]; let h = `<div class="rayons">${RAYONS.map(([k, n, i]) => `<button data-a="rayon" data-k="${k}" aria-pressed="${k === r}">${this.ico(i)}<span>${n}</span></button>`).join('')}</div><p class="dit">${DIT[r]}</p>`;
    if (!ILE && j.grec && j.acte === 2 && r === 'armee') h += ligne('cheval', BATIS.cheval.nom, BATIS.cheval.role, BATIS.cheval.cout, 'poser', j.manqueRang('ruse') ? 'Il te faut d’abord ' + j.manqueRang('ruse') : j.manque(BATIS.cheval.cout), this.faits('cheval'));
    if (r === 'armee') for (const f of j.forts) h += ligne('fort', f.nom, `L’ouvrir : ses unités, ses ${j.garnisonDe(f).length} bâtiments sur ${f.nf > 2 ? 8 : 6}, ses ${j.troupesDe(f).length} troupes`, null, 'fort:ouvrir' + j.forts.indexOf(f), ''); if (r === 'mer') for (const b of j.ports?.() || []) h += ligne('port', b.pret ? 'Ouvrir le port' : 'Port en chantier', b.cale?.length ? `${b.cale.length} navire${b.cale.length > 1 ? 's' : ''} en commande` : 'Sa cale est libre : construis un navire', null, 'port:' + j.batis.indexOf(b), ''); for (const q of L) { if (q === 'fort' && j.forts.length) continue; const tr = q[0] === '~', k = tr ? q.slice(1) : q, D = BATIS[k] || OUTILS_[k] || PAVE_; h += ligne({ embellir: 'perle', demolir: 'croix' }[k] || k, D.nom, D.role, D.cout, tr ? 'tracer' : 'poser', j.manque(D.cout), this.faits(k)); } return h;
  },
  cleLivre(j) { return 'c' + this.rayon + j.acte + (this.rayon === 'armee' ? j.forts.map(f => f.pret + '' + f.nf + j.garnisonDe(f).length + j.troupesDe(f).length).join() : '') + (this.rayon === 'mer' ? (j.ports?.() || []).map(b => j.batis.indexOf(b) + '.' + b.pret + (b.cale?.length || 0)).join() : '') + RAYONS.find(q => q[0] === (this.rayon || 'cite'))[3].map(k => { const D = BATIS[k.replace('~', '')] || OUTILS_[k.replace('~', '')] || PAVE_; return Object.keys(D.cout).map(c => j[c] < D.cout[c] ? 1 : 0).join(''); }).join(); },

  /* ----- le carnet du fondateur : quatre gestes pour une cité qui vit ----- */
  carnet() {
    const j = this.jeu, S = j.sourceProche(), puise = () => j.debitEau > 0 || j.batis.some(b => b.camp && BATIS[b.genre]?.debit), C = [ ...(j.debarque ? [['Ouvre ta première mine', () => 'Tout se bâtit en pierre. « Bâtir », puis « Récolte » : pose une mine au pied de la falaise. Là où la roche rouille, il y a aussi du fer.', () => j.batis.some(b => b.genre === 'mine' && b.camp), j.lieuMine(j.donjon.x, j.donjon.z)]] : []),
      ['Cherche une source', () => this.indiceEau_(), () => !!S || puise(), null],
      ['L’eau d’abord', '« Bâtir », puis « Eau » : pose une prise d’eau contre le bassin que tes hommes ont trouvé' + (S ? ' : la ' + S[2] + '.' : '.'), puise, S],
      ['La citerne centrale', '« Eau », puis « Citerne » : bâtis-la au cœur du camp. Toute l’eau de la cité partira d’elle.', () => j.batis.some(b => b.camp && b.genre === 'citerne'), j.devant(24)],
      ['Relie la source', '« Eau », puis « Grand aqueduc » : le tracé se propose seul, de la source à la citerne. Valide : dès qu’il touche la citerne, toute la cité est servie.', () => j.debitEau > 0, S],
      ['Loge ton peuple', '« Cité », puis « Pâté de maisons » : bâtis-en deux, tout près des autres bâtiments. Les vides se rempliront de maisons.', () => j.batis.filter(b => b.genre === 'maison' && b.pret).length >= (j.debarque ? 0 : j.mai0 ?? 4) + 2, j.devant(22)], ...(j.debarque ? [['Élève ton palais', 'Touche la tente d’Agamemnon, puis « Élever le palais » : une vraie cité a un roi sous un vrai toit.', () => !j.campe, [j.donjon.x, j.donjon.z]]] : []), ['Lève ta première troupe', 'Ton fort est déjà debout, devant la cité. Touche-le, puis sa caserne, et forme des hoplites.', () => j.forts.some(f => j.garnisonDe(f).some(b => b.file?.length)) || j.bats.filter(b => b.camp && !b.civ && !b.haut && !b.T.hero).length > 2, j.forts[0] ? [j.forts[0].x, j.forts[0].z] : null]], FIN = C.length - 1;
    let n = j.carnet_ || 0; if (n > FIN) return null; const de = n; while (n <= FIN && C[n][2]()) n++; if (n !== de) { j.carnet_ = n; this.son.jouer('pret'); if (n > FIN) this.message('Ta cité est fondée. Fais-la belle, et prépare tes armées.', 'or'); }
    if (n > FIN) { j.dire('objectif'); return null; } const c = C[n]; this.pingC = (this.pingC ?? 2) - .2; if (this.pingC <= 0 && c[3]) { this.pingC = 14; this.pings.push({ p: c[3], t: 0 }); } return { titre: c[0], texte: c[1].call ? c[1]() : c[1], p: n / C.length };
  },
  // la source reste à trouver : le conseil se précise peu à peu, sans jamais montrer l'endroit trop tôt
  indiceEau_() {
    const j = this.jeu, t0 = this.eauT0 ??= j.t, d = j.t - t0, v = j.versSource(), s = 'Les sources se cachent dans les bois. Envoie des hommes en éclaireurs et tends l’oreille : on entend l’eau avant de la voir.'; if (!v || d < 75) return s;
    if (!this.eauDit) { this.eauDit = 1; if (!j.sourceProche()) this.message(`J’entends couler l’eau ${v.vent} de ta cité.`, 'or'); } if (d > 260 && !(this.eauP > j.t)) { this.eauP = j.t + 40; if (!j.sourceProche()) this.pings.push({ p: [v.x, v.z], t: 0 }); }
    return `L’eau chante ${v.vent} de ta cité. Envoie des hommes de ce côté : si tu croises un ruisseau, remonte-le.`;
  },
  // la place la plus proche où l'on peut puiser
  lieuEau(genre) { const j = this.jeu, [a, b] = BASE.donjon; if (genre === 'captage') for (const i of j.parDistance_()) { const q = j.sourceVue(i) && !j.batis.some(b => b.camp && b.genre === 'captage' && Math.hypot(b.x - SOURCES[i][0], b.z - SOURCES[i][1]) < 12) && j.autourSource(i, j.donjon); if (q) return q; } let m = 1e9, r = null; for (let z = -240; z < 290; z += 4) for (let x = -200; x <= 200; x += 4) { const d = Math.hypot(x - a, z - b); if (d + (genre === 'captage' && !SOURCES.some(q => Math.hypot(q[0] - x, q[1] - z) < 11) ? 500 : 0) < m && (genre !== 'captage' || j.eauConnue(x, z)) && !j.peutBatir(genre, x, z)) { m = d + (genre === 'captage' && !SOURCES.some(q => Math.hypot(q[0] - x, q[1] - z) < 11) ? 500 : 0); r = [x, z]; } } return r; },
  batisseurs(x, z, n) { return this.miens('civ').filter(b => b.tache?.k !== 'batir' && b.tache?.k !== 'seau' && b.tache?.k !== 'fuit').sort((a, b) => Math.hypot(a.x - x, a.z - z) - (a.tache ? 0 : 50) - Math.hypot(b.x - x, b.z - z) + (b.tache ? 0 : 50)).slice(0, n); },

  /* ----- le menu d'une enceinte ----- */
  menuMur(j, s, ligne) {
    const T = TRACES[s.trace.type], libre = j.noeudProche(s, s.tx ?? s.x, s.tz ?? s.z), A = this.miens().filter(b => !b.cav && !b.T.hero && b.ordre !== 'rempart'), arc = A.filter(b => b.T.famille === 'arc').length, inf = A.filter(b => b.T.famille === 'inf').length; let h = ''; if (!s.pret) return `<p>En construction : envoie-y des habitants.</p>`; h += this.ligneBreche(j, s, ligne) + j.ditMur(s);
    h += '<h3>Faire monter</h3>' + ligne('arc', 'Archers', arc ? 'Les plus proches montent et tirent deux fois plus fort' : '', null, 'garnir:arc', arc ? '' : 'Aucun archer libre') + ligne('casque', 'Fantassins', inf ? 'Ils jettent leurs lances sur l’assaillant' : '', null, 'garnir:inf', inf ? '' : 'Aucun fantassin libre');
    if (s.genre !== 'porte') { h += '<h3>Couronner ce mur</h3>' + Object.entries(TOURS).map(([k, D]) => ligne('t_' + k, D.nom, D.role, D.cout, 'tour:' + k, !libre ? 'Une tour s’élève déjà ici' : j.manque(D.cout), `${D.temps} s à un bâtisseur`)).join('') + ligne('porte', 'Porte', BATIS.porte.role, BATIS.porte.cout, 'percer', j.manque(BATIS.porte.cout)); }
    h += ligne('croix', 'Démolir ce pan', 'La moitié du prix est rendue', null, 'raser', ''); return h;
  },
  ligneBreche(j, s, ligne) { const n = j.breches(s.trace).length; return n ? ligne('marteau', n > 1 ? 'Relever les brèches' : 'Relever la brèche', n > 1 ? n + ' morceaux sont tombés' : 'Un morceau est tombé', j.prixBreches(s.trace), 'relever', j.manque(j.prixBreches(s.trace))) : ''; },
  // l'eau d'un bâtiment, en une ligne
  ficheEau(j, b) {
    if (BATIS[b.genre]?.cuve) return `<p class="${j.eau <= 0 ? 'alerte' : ''}">Réserve : <b>${Math.floor(j.eau)} sur ${j.cuve}</b>. ${j.debitEau > 0 ? `La source apporte ${Math.round(j.debitEau * 60)} par minute, la cité en boit ${Math.round((j.besoinEau || j.soifPeuple) * 60)}, dont ${Math.round(j.soifPeuple * 60)} pour les habitants et les soldats.` : 'Aucun aqueduc ne la remplit : les porteurs vont à la rivière.'}</p>`;
    if (!j.soif(b)) return ''; const v = b.jarre ?? 1; return `<p class="${v <= 0 ? 'alerte' : ''}">${v <= 0 ? 'À sec : le travail y est dix fois plus lent. ' : `Eau : <b>${Math.round(v * 100)} %</b>. `}${b.relie ? 'Servi par la citerne, sous les rues.' : 'Trop loin de la citerne : les porteurs d’eau font le trajet. Une rue ou une seconde citerne les libérerait.'}</p>`;
  },
  /* ----- la fiche de la cité ----- */
  ficheCite(j, c) {
    const B = [['beaute', 'Beauté', c.n.beaute < .4 ? 'Statues, jardins et parures d’or' : 'Un régal pour les yeux'], ['eau', 'Eau', c.debit > 0 ? `${c.nR} bâtiment${c.nR > 1 ? 's' : ''} sur ${c.nW} relié${c.nR > 1 ? 's' : ''}${c.nS ? `, ${c.nS} à sec` : ''}. ${j.debitEau < j.besoinEau ? 'La source ne suffit plus : ajoute-en une' : 'La source suffit'}` : 'Aucune eau courante : prise d’eau, citerne et grand aqueduc'], ['route', 'Rues', c.n.routes < .5 ? 'Relie tes bâtiments par des rues pavées' : 'On circule vite'], ['armee', 'Armée', c.n.armee < .5 ? 'La cité se sent peu protégée' : 'Bien gardée']], V = [c.n.beaute, c.n.eau, c.n.routes, c.n.armee], N = Math.round(c.note * 100), d = j.culte - j.fete, p = Math.round(((.82 + .5 * c.note) * j.ardeur * (c.or ? 1.3 : 1) - 1) * 100);
    return `<div class="cite"><div class="note"><b>${N}</b><span>sur 100</span></div><div class="axes">${B.map(([k, n, t], i) => `<div>${medaille(k)}<span><b>${n}</b><i><u style="width:${Math.round(V[i] * 100)}%"></u></i><small>${t}</small></span></div>`).join('')}</div></div><p>Travail des habitants : <b>${p >= 0 ? '+' : ''}${p} %</b>. ${d > 0 ? 'Les cultes dominent : tous accourent en cas d’incendie.' : d < 0 ? 'Les fêtes dominent : on travaille vite, mais la moitié s’enfuit si la ville brûle.' : 'Ni les cultes ni les fêtes ne l’emportent.'}${c.B && c.B.length < 22 ? ' Une cité plus grande est aussi mieux notée.' : ''}</p><p>Marbre et or : <b>${c.ornes} sur ${c.aOrner}</b>${c.or ? '. Toute la cité resplendit : +30 % partout !' : '. Améliore tous les bâtiments, sans exception : +30 % partout.'}</p><p class="conte">${c.conte}</p>`;
  },
  /* ----- l'académie ----- */
  menuEcole(j, b, ligne) { const bl = j.bloqueMetier(b); return Object.entries(METIERS).map(([k, m]) => { const n = j.bats.filter(q => q.civ && q.spec === k).length; return ligne('@' + k, m.nom, m.role, TYPES.villageois.cout, 'metier:' + k, bl, `${n} en service · +50 % dans son métier`); }).join(''); },

  /* ----- appui long : appeler les siens ici ----- */
  ouvrirAppel(x, z) { this.appel = [x, z]; this.menu = { appel: 1 }; this.cleMenu = ''; navigator.vibrate?.(18); this.fx.onde(x, z, 3, [.95, .82, .5], .8); this.son.jouer('choix'); this.peindreMenu(); $('menu').hidden = false; document.body.classList.add('menu'); },
  menuAppel(j, ligne) {
    const [x, z] = this.appel, G = [['inf', 'casque', 'L’infanterie la plus proche'], ['arc', 'arc', 'Les archers les plus proches'], ['cav', 'cheval', 'La cavalerie la plus proche'], ['hero', 'couronne', 'Le héros'], ['', 'tous', 'Toutes les troupes']], d = b => { const [u, v] = b.centre(); return Math.round(Math.hypot(u - x, v - z)); }; let h = table(x, z)[0] > .6 ? '<p>Une hauteur : les archers y tirent deux fois plus fort.</p>' : ''; const V = this.batisseurs(x, z, 1)[0]; h += ligne('marteau', 'Un bâtisseur, pour construire ici', V ? `à ${d(V)} pas` : '', null, 'appel:batir', V ? '' : 'Aucun habitant libre');
    for (const [f, i, n] of G) { const L = this.miens(f || null).filter(b => !b.haut); if (!L.length) continue; const m = Math.min(...L.map(d)); h += ligne(i, n, f ? `à ${m} pas` : `${L.length} troupes`, null, 'appel:' + (f || 'tous'), ''); } return h;
  },
  repondreAppel(q) {
    const j = this.jeu, [x, z] = this.appel; this.fermerMenu(); if (q === 'batir') { const V = this.batisseurs(x, z, 2); if (!V.length) return; this.choisir(V); for (const v of V) { v.avant = v.tache; v.tache = null; v.aller(x, z); v.neuf = true; } this.amener(x, z); this.lieu_ = [x, z]; this.son.jouer('ordreCiv'); return this.ouvrirBatir(); }
    let L = this.miens(q === 'tous' ? null : q).filter(b => !b.haut); const d = b => { const [u, v] = b.centre(); return Math.hypot(u - x, v - z); }; if (q !== 'tous') L = L.sort((a, b) => d(a) - d(b)).slice(0, 1); if (!L.length) return; this.choisir(L); this.envoyer(L, x, z);
  },
};
export { VOIX, METIERS };
