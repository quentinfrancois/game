// Bâtir du bout du doigt : tracer un mur, une voie ou un aqueduc, couronner une enceinte, appeler les siens d'un appui long.
import * as THREE from '../lib/three.module.min.js';
import { TYPES, BATIS } from './bataille.js';
import { RES } from './cite.js';
import { TRACES, TOURS } from './reseau.js';
import { METIERS } from './polis.js';
import { medaille } from './medailles.js';
import { hauteur, sol as terrain, HAUTEURS, table, SOURCES, BASE } from './monde.js';

const $ = i => document.getElementById(i), mel = (a, b, t) => a + (b - a) * t;
export const RAYONS = [
  ['cite', 'Cité', 'maison', ['maison', 'ecole', 'agora']], ['eau', 'Eau', 'goutte', ['captage', '~aqueduc', 'citerne', 'dessalement']], ['vivres', 'Vivres', 'ble', ['ferme', 'bergerie', 'entrepot', '~route']], ['murs', 'Murs', 'rempart', ['~palissade', '~rempart', 'tourGuet']],
  ['armee', 'Armée', 'casque', ['caserne', 'archerie', 'haras', 'forge', 'hospice']], ['culte', 'Cultes', 'temple', ['autel', 'tholos', 'temple']], ['fete', 'Fêtes', 'masque', ['taverne', 'theatre', 'stade']], ['beau', 'Beauté', 'laurier', ['jardin', 'fontaine', 'statue']],
];
const DIT = { cite: 'Loger, instruire et étendre ton peuple.', eau: 'Sans eau, les ateliers s’arrêtent. Capte-la, conduis-la, garde-la.', vivres: 'Nourrir et relier. Une voie pavée raccourcit chaque trajet.', murs: 'Trace du doigt, puis touche le mur pour y dresser tours et portes.', armee: 'Former, armer et soigner tes guerriers.', culte: 'Le peuple devient solidaire : tous accourent aux incendies, mais on travaille un peu moins.', fete: 'Le peuple travaille plus vite, mais la moitié s’enfuit au premier incendie.', beau: 'Une belle cité donne du cœur à l’ouvrage.' };
const VOIX = { nour: 'Vivres', eau: 'Eau', bois: 'Bois', pierre: 'Pierre', or: 'Or' };

export const Chantier = {
  /* ----- le grand livre des constructions ----- */
  faits(k) { // ce qu'il faut savoir avant de bâtir
    const D = BATIS[k], F = []; if (D.debit) F.push(`${Math.round(D.debit * 60)} d’eau par minute`); if (D.revenu) F.push(`${D.revenu * 60} vivres par minute`); if (D.beau) F.push('beauté ' + '★'.repeat(Math.max(1, Math.min(3, Math.round(D.beau)))).replace(/★/g, '•')); if (D.trace) F.push(`prix pour ${Math.round(D.pas)} mètres`); else F.push(`${D.temps} s à un bâtisseur`); return F.join(' · ');
  },
  livre(j, ligne) {
    const r = this.rayon ??= 'cite', R = RAYONS.find(q => q[0] === r), L = R[3]; let h = `<div class="rayons">${RAYONS.map(([k, n, i]) => `<button data-a="rayon" data-k="${k}" aria-pressed="${k === r}">${this.ico(i)}<span>${n}</span></button>`).join('')}</div><p class="dit">${DIT[r]}</p>`;
    if (j.grec && j.acte === 2 && r === 'armee') h += ligne('cheval', BATIS.cheval.nom, BATIS.cheval.role, BATIS.cheval.cout, 'poser', j.manque(BATIS.cheval.cout), this.faits('cheval'));
    for (const q of L) { const tr = q[0] === '~', k = tr ? q.slice(1) : q, D = BATIS[k]; h += ligne(k, D.nom, D.role, D.cout, tr ? 'tracer' : 'poser', j.manque(D.cout), this.faits(k)); } return h;
  },
  cleLivre(j) { return 'c' + this.rayon + j.acte + RAYONS.find(q => q[0] === (this.rayon || 'cite'))[3].map(k => { const D = BATIS[k.replace('~', '')]; return Object.keys(D.cout).map(c => j[c] < D.cout[c] ? 1 : 0).join(''); }).join(); },

  /* ----- le carnet du fondateur : quatre gestes pour une cité qui vit ----- */
  carnet() {
    const j = this.jeu, S = j.grec ? SOURCES[0] : SOURCES[2], C = [
      ['Ta cité a soif', 'Le marteau, puis « Eau » : pose une prise d’eau à la source ' + (j.grec ? 'du Scamandre.' : 'des Nymphes.'), () => j.debitEau > 0 || j.batis.some(b => b.camp && BATIS[b.genre]?.debit), S],
      ['Conduis l’eau', 'Encore « Eau » : trace un aqueduc de la prise d’eau jusqu’' + (j.grec ? 'au pavillon.' : 'au mégaron.'), () => j.debitEau > 0, S],
      ['Loge ton peuple', 'Pas de toit, pas de recrue : bâtis deux demeures.', () => j.logements >= 42, j.devant(22)],
      ['Pave une voie', '« Vivres », puis « Voie pavée » : relie ta demeure à tes champs. On y marche bien plus vite.', () => j.traces?.some(c => c.type === 'route' && c.pas.some(s => s.pret)), null]];
    let n = j.carnet_ || 0; if (n > 3) return null; const de = n; while (n < 4 && C[n][2]()) n++; if (n !== de) { j.carnet_ = n; this.son.jouer('pret'); if (n > 3) this.message('Ta cité est fondée. Fais-la belle, et prépare tes armées.', 'or'); }
    if (n > 3) { j.dire('objectif'); return null; } const c = C[n]; this.pingC = (this.pingC ?? 2) - .2; if (this.pingC <= 0 && c[3]) { this.pingC = 14; this.pings.push({ p: c[3], t: 0 }); } return { titre: c[0], texte: c[1], p: n / 4 };
  },
  // la place la plus proche où l'on peut puiser
  lieuEau(genre) { const j = this.jeu, [a, b] = BASE.donjon; let m = 1e9, r = null; for (let z = -240; z < 290; z += 4) for (let x = -200; x <= 200; x += 4) { const d = Math.hypot(x - a, z - b); if (d < m && !j.peutBatir(genre, x, z)) { m = d; r = [x, z]; } } return r; },
  // le tracé conseillé : de la source la plus proche à la cité, en contournant ce qui gêne
  tracerSeul() {
    const j = this.jeu, t = this.trace_, B = j.batis.filter(b => b.camp && !b.mort), S = B.filter(b => BATIS[b.genre]?.debit), D = B.filter(b => BATIS[b.genre]?.cuve || b.genre === 'agora'); let L = []; for (const s of S) for (const d of D) L.push([Math.hypot(s.x - d.x, s.z - d.z) + (s.sert ? 400 : 0), s, d]); L.sort((p, q) => p[0] - q[0]); if (!S.length) { this.son.jouer('non'); return this.message('Pose d’abord une prise d’eau.'); }
    for (const [, s, d] of L.slice(0, 4)) { const l = Math.hypot(d.x - s.x, d.z - s.z), ux = (d.x - s.x) / l, uz = (d.z - s.z) / l, a = [s.x + ux * (s.r + 2), s.z + uz * (s.r + 2)], b = [d.x - ux * (d.r + 3), d.z - uz * (d.r + 3)]; for (const e of [0, 9, -9, 18, -18, 27, -27, 38, -38]) for (const k of [.5, .3, .7]) { const c = [a[0] + (b[0] - a[0]) * k - uz * e, a[1] + (b[1] - a[1]) * k + ux * e], P = []; for (let i = 0; i <= 40; i++) { const u = i / 40, v = 1 - u; P.push([v * v * a[0] + 2 * u * v * c[0] + u * u * b[0], v * v * a[1] + 2 * u * v * c[1] + u * u * b[1]]); } const Q = j.piliers('aqueduc', P); if (Q.length < 2 || Q.some((q, i) => i && j.bloquePas('aqueduc', Q[i - 1], q))) continue; t.L = P; this.apercuTrace(); this.viser((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 8, Math.min(110, Math.max(50, l * 1.05))); this.son.jouer('pose'); return; } }
    this.son.jouer('non'); this.message('Aucun passage direct : trace-le toi-même, en contournant les bâtiments.');
  },

  /* ----- tracer ----- */
  commencerTrace(type) {
    this.fermerMenu(); this.finPose(); const g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: .55, depthWrite: false }), 160); m.count = 0; m.frustumCulled = false; m.renderOrder = 4; this.jeu.sc.add(m); this.trace_ = { type, L: [], Q: [], m, no: '', o: new THREE.Object3D(), c: new THREE.Color() }; this.lacher(); this.cam.td = Math.max(46, Math.min(78, this.cam.td)); document.body.classList.add('pose');
    $('pose').hidden = false; $('pose').innerHTML = `<div><b>${TRACES[type].nom}</b><small>Trace du doigt sur le sol. Deux doigts pour déplacer la vue.</small></div><button id="pTourne" aria-label="Effacer" title="Effacer">${this.ico('gomme')}</button><button id="pNon" aria-label="Annuler" title="Annuler">${this.ico('ferme')}</button><button id="pOui" disabled>${this.ico('valide')}<span>Bâtir</span></button>`; if (type === 'aqueduc') { $('pTourne').insertAdjacentHTML('beforebegin', `<button id="pSeul" aria-label="Tracé conseillé" title="Tracé conseillé">${this.ico('trait')}<span>Tracé</span></button>`); $('pSeul').onclick = () => this.tracerSeul(); const s = this.jeu.batis.filter(b => b.camp && BATIS[b.genre]?.debit && !b.sert).pop(); if (s) this.viser((s.x + BASE.donjon[0]) / 2, (s.z + BASE.donjon[1]) / 2 + 6, 100); } $('pTourne').onclick = () => { this.trace_.L = []; this.apercuTrace(); }; $('pNon').onclick = () => this.finTrace(); $('pOui').onclick = () => this.validerTrace();
  },
  finTrace() { const t = this.trace_; if (!t) return; this.jeu.sc.remove(t.m); t.m.geometry.dispose(); this.trace_ = null; $('pose').hidden = true; document.body.classList.remove('pose'); },
  pointTrace(px, py, fin) { const t = this.trace_, [x, z] = this.sol(px, py), d = t.L.length ? Math.hypot(x - t.L.at(-1)[0], z - t.L.at(-1)[1]) : 9; if (d > (fin ? .3 : 1.1)) { if (t.L.length < 400) t.L.push([x, z]); this.apercuTrace(); } },
  apercuTrace() {
    const t = this.trace_, j = this.jeu, T = TRACES[t.type]; t.Q = j.piliers(t.type, t.L); t.no = ''; t.m.count = 0; const n = t.Q.length - 1; let k = 0; for (let i = 0; i < n && k < 158; i++) { const a = t.Q[i], b = t.Q[i + 1], no = j.bloquePas(t.type, a, b); if (no && !t.no) t.no = no; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = T.mur ? T.h : t.type === 'aqueduc' ? .5 : .12, y = Math.max(terrain(...a), terrain((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), terrain(...b)) + (t.type === 'aqueduc' ? 2.9 : -.1); t.o.position.set((a[0] + b[0]) / 2, y - (T.mur ? .6 : 0), (a[1] + b[1]) / 2); t.o.rotation.set(0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0); t.o.scale.set(T.mur ? (t.type === 'rempart' ? 3.2 : .7) : t.type === 'aqueduc' ? 1.4 : 4, h, l * .96); t.o.updateMatrix(); t.m.setMatrixAt(k, t.o.matrix); t.m.setColorAt(k++, t.c.set(no ? '#c9543a' : '#d9c48a')); if (t.type === 'aqueduc') { t.o.position.set(a[0], terrain(...a) - .2, a[1]); t.o.scale.set(1.2, y - terrain(...a), 1.2); t.o.updateMatrix(); t.m.setMatrixAt(k, t.o.matrix); t.m.setColorAt(k++, t.c.set(no ? '#c9543a' : '#d9c48a')); } }
    t.m.count = k; t.m.instanceMatrix.needsUpdate = true; if (t.m.instanceColor) t.m.instanceColor.needsUpdate = true; const p = j.prixTrace(t.type, t.Q), s = $('pose').querySelector('small'), q = j.manque(p); s.innerHTML = n < 1 ? 'Trace du doigt sur le sol. Deux doigts pour déplacer la vue.' : (t.no || q || Object.keys(p).map(c => `<em>${medaille(c)}${p[c]}</em>`).join(' ') + (t.type === 'aqueduc' ? this.ditEau(t) : '')); $('pOui').toggleAttribute('disabled', n < 1 || !!t.no || !!q);
  },
  // l'aqueduc relie-t-il une source à une cité ?
  ditEau(t) { const j = this.jeu, B = j.batis.filter(b => b.camp), pr = (p, f) => B.some(b => f(b) && Math.hypot(b.x - p[0], b.z - p[1]) < b.r + 7.5), A = t.Q[0], Z = t.Q.at(-1), src = b => BATIS[b.genre]?.debit, dst = b => BATIS[b.genre]?.cuve || b.genre === 'agora' || b.genre === 'fontaine', con = p => j.batis.some(b => b.genre === 'aqueduc' && [b.a, b.b].some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 5)); const s = pr(A, src) || pr(Z, src) || con(A) || con(Z), d = pr(A, dst) || pr(Z, dst) || con(A) || con(Z); return s && d ? ' relie l’eau à la cité' : !s ? ' : pars d’une prise d’eau' : ' : rejoins la citerne ou le pavillon'; },
  validerTrace() {
    const t = this.trace_, j = this.jeu; if (!t || t.Q.length < 2 || t.no) return; let V = [...this.sel].filter(b => b.civ && !b.mort); const q = t.Q[0]; if (V.length < 2) V = this.batisseurs(q[0], q[1], Math.min(4, 2 + t.Q.length / 6 | 0)); if (!V.length) { this.son.jouer('non'); return this.message('Il te faut un villageois : forme-le à l’académie.'); } const c = j.poserTrace(t.type, t.Q); if (!c) { this.son.jouer('non'); return this.message(j.manque(j.prixTrace(t.type, t.Q)) + '.'); } V.forEach((v, i) => { v.ordre = 'garder'; v.route = []; j.batir(v, c.pas[Math.min(c.pas.length - 1, i)]); }); this.son.jouer('chantier'); this.apprendre(2); const ty = t.type; this.finTrace(); if (ty === 'aqueduc' || ty === 'route') return; },
  batisseurs(x, z, n) { return this.miens('civ').filter(b => b.tache?.k !== 'batir' && b.tache?.k !== 'seau' && b.tache?.k !== 'fuit').sort((a, b) => (b.oisif || 0) - (a.oisif || 0) || Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, n); },

  /* ----- le menu d'une enceinte ----- */
  menuMur(j, s, ligne) {
    const T = TRACES[s.trace.type], libre = j.noeudProche(s, s.tx ?? s.x, s.tz ?? s.z), A = this.miens().filter(b => !b.cav && !b.T.hero && b.ordre !== 'rempart'), arc = A.filter(b => b.T.famille === 'arc').length, inf = A.filter(b => b.T.famille === 'inf').length; let h = ''; if (!s.pret) return `<p>En construction : envoie-y des villageois.</p>`;
    h += '<h3>Faire monter</h3>' + ligne('arc', 'Archers', arc ? 'Les plus proches montent et tirent deux fois plus fort' : '', null, 'garnir:arc', arc ? '' : 'Aucun archer libre') + ligne('casque', 'Fantassins', inf ? 'Ils jettent leurs lances sur l’assaillant' : '', null, 'garnir:inf', inf ? '' : 'Aucun fantassin libre');
    if (s.genre !== 'porte') { h += '<h3>Couronner ce mur</h3>' + Object.entries(TOURS).map(([k, D]) => ligne('t_' + k, D.nom, D.role, D.cout, 'tour:' + k, !libre ? 'Une tour s’élève déjà ici' : j.manque(D.cout), `${D.temps} s à un bâtisseur`)).join('') + ligne('porte', 'Porte', BATIS.porte.role, BATIS.porte.cout, 'percer', j.manque(BATIS.porte.cout)); }
    h += this.ligneBreche(j, s, ligne) + ligne('croix', 'Démolir ce pan', 'La moitié du prix est rendue', null, 'raser', ''); return h;
  },
  ligneBreche(j, s, ligne) { const n = j.breches(s.trace).length; return n ? ligne('marteau', 'Relever les brèches', n > 1 ? n + ' pans sont tombés' : 'Un pan est tombé', j.prixBreches(s.trace), 'relever', j.manque(j.prixBreches(s.trace))) : ''; },
  /* ----- la fiche de la cité ----- */
  ficheCite(j, c) {
    const B = [['beaute', 'Beauté', c.n.beaute < .4 ? 'Statues, jardins et parures d’or' : 'Un régal pour les yeux'], ['eau', 'Eau', c.n.eau < .2 ? 'Aucune eau courante : bâtis une prise d’eau et un aqueduc' : c.n.eau < .7 ? 'Le débit est juste : ajoute une source' : 'L’eau coule en abondance'], ['route', 'Voies', c.n.routes < .5 ? 'Relie tes bâtiments par des voies pavées' : 'On circule vite'], ['armee', 'Armée', c.n.armee < .5 ? 'La cité se sent peu protégée' : 'Bien gardée']], V = [c.n.beaute, c.n.eau, c.n.routes, c.n.armee], N = Math.round(c.note * 100), d = j.culte - j.fete, p = Math.round(((.82 + .5 * c.note) * j.ardeur * (c.or ? 1.3 : 1) - 1) * 100);
    return `<div class="cite"><div class="note"><b>${N}</b><span>sur 100</span></div><div class="axes">${B.map(([k, n, t], i) => `<div>${medaille(k)}<span><b>${n}</b><i><u style="width:${Math.round(V[i] * 100)}%"></u></i><small>${t}</small></span></div>`).join('')}</div></div><p>Travail des villageois : <b>${p >= 0 ? '+' : ''}${p} %</b>. ${d > 0 ? 'Les cultes dominent : tous accourent en cas d’incendie.' : d < 0 ? 'Les fêtes dominent : on travaille vite, mais la moitié s’enfuit si la ville brûle.' : 'Ni les cultes ni les fêtes ne l’emportent.'}</p><p>Parures d’or : <b>${c.ornes} sur ${c.aOrner}</b>${c.or ? '. Toute la cité resplendit : +30 % partout !' : '. Orne tous les bâtiments, sans exception : +30 % partout.'}</p><p class="conte">${c.conte}</p>`;
  },
  /* ----- l'académie ----- */
  menuEcole(j, b, ligne) { const bl = j.bloqueMetier(b); return Object.entries(METIERS).map(([k, m]) => { const n = j.bats.filter(q => q.civ && q.spec === k).length; return ligne('@' + k, m.nom, m.role, TYPES.villageois.cout, 'metier:' + k, bl, `${n} en service · +50 % dans son métier`); }).join(''); },

  /* ----- appui long : appeler les siens ici ----- */
  ouvrirAppel(x, z) { this.appel = [x, z]; this.menu = { appel: 1 }; this.cleMenu = ''; navigator.vibrate?.(18); this.fx.onde(x, z, 3, [.95, .82, .5], .8); this.son.jouer('choix'); this.peindreMenu(); $('menu').hidden = false; document.body.classList.add('menu'); },
  menuAppel(j, ligne) {
    const [x, z] = this.appel, G = [['inf', 'casque', 'L’infanterie la plus proche'], ['arc', 'arc', 'Les archers les plus proches'], ['cav', 'cheval', 'La cavalerie la plus proche'], ['hero', 'couronne', 'Le héros'], ['', 'tous', 'Toutes les troupes']], d = b => { const [u, v] = b.centre(); return Math.round(Math.hypot(u - x, v - z)); }; let h = table(x, z)[0] > .6 ? '<p>Une hauteur : les archers y tirent deux fois plus fort.</p>' : ''; const V = this.batisseurs(x, z, 1)[0]; h += ligne('marteau', 'Un bâtisseur, pour construire ici', V ? `à ${d(V)} pas` : '', null, 'appel:batir', V ? '' : 'Aucun villageois libre');
    for (const [f, i, n] of G) { const L = this.miens(f || null).filter(b => !b.haut); if (!L.length) continue; const m = Math.min(...L.map(d)); h += ligne(i, n, f ? `à ${m} pas` : `${L.length} troupes`, null, 'appel:' + (f || 'tous'), ''); } return h;
  },
  repondreAppel(q) {
    const j = this.jeu, [x, z] = this.appel; this.fermerMenu(); if (q === 'batir') { const V = this.batisseurs(x, z, 2); if (!V.length) return; this.choisir(V); for (const v of V) { v.avant = v.tache; v.tache = null; v.aller(x, z); v.neuf = true; } this.viser(x, z); this.lieu_ = [x, z]; this.son.jouer('ordreCiv'); return this.ouvrirBatir(); }
    let L = this.miens(q === 'tous' ? null : q).filter(b => !b.haut); const d = b => { const [u, v] = b.centre(); return Math.hypot(u - x, v - z); }; if (q !== 'tous') L = L.sort((a, b) => d(a) - d(b)).slice(0, 1); if (!L.length) return; this.choisir(L); this.envoyer(L, x, z);
  },
};
export { VOIX, METIERS };
