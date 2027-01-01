// Le bilan : ce que la partie compte en silence, et la page qui le raconte à la fin.
import { TYPES } from './bataille.js'; import { TRACES } from './reseau.js'; import { BATIS } from './cite.js';
import { FILONS } from './filons.js'; import { HEROS } from './heros.js'; import { medaille, medailleKleos } from './medailles.js'; import { ILE } from './chapitre.js'; import { NOMS_K, MED_K, MED, rangExploit } from './gloires.js';

const plus = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; }, somme = o => Object.values(o).reduce((s, n) => s + n, 0), BEAUX = ['statue', 'jardin', 'fontaine', 'colosse'];
// eux : ennemis battus, par sorte ; par : qui les a battus ; rec : troupes formées ; res : récoltes ; cite : la cité à son plus beau jour
export const pageBlanche = () => ({ eux: {}, par: {}, rec: {}, troupes: 0, hab: 0, habPerdus: 0, batis: 0, perdus: 0, pris: 0, sauves: 0, murs: 0, eau: 0, res: {}, peuple: 0, cite: null });

export const Bilan = {
  /* ----- compter ----- */
  noterMort_(a, b) { const B = this.bilan; if (this.fin) return; if (a.camp) { if (b.hab) B.habPerdus++; return; } plus(B.eux, b.type); const p = a.parQui; if (p === 'roc' || p === 'dieu') plus(B.par, p); else if (p?.camp && p.T?.hero) plus(B.par, 'heros'); },
  noterRecrue_(b) { const B = this.bilan; if (b.hab) { B.hab++; return; } plus(B.rec, b.type, b.membres.length); B.troupes++; },
  noterRecolte_(k, n) { plus(this.bilan.res, k, n); },
  noterOuvrage_(b) { const B = this.bilan; this.noterEssai_(b.genre); if (!b.trace) { B.batis++; return; } const l = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) || 0; if (b.genre === 'aqueduc') B.eau += l; else if (TRACES[b.genre]?.mur) B.murs += l; },
  noterRuine_(b) { const B = this.bilan; if (b.rase || this.fin) return; if (b.camp) { if (b.pret) B.perdus++; } else B.pris++; },
  // toutes les deux secondes : le peuple, les toits sauvés du feu, et le plus beau jour de la cité
  tenirBilan_(dt) {
    if (this.gb || (this.bilT = (this.bilT || 0) - dt) > 0) return; this.bilT = 2; const B = this.bilan; let n = 0; for (const b of this.bats) if (b.hab && !b.mort) n++; B.peuple = Math.max(B.peuple, n);
    for (const b of this.batis) if (b.camp && !b.trace && b.genre !== 'fort') { if (b.feu > 0) b.flambe = 1; else if (b.flambe) { b.flambe = 0; B.sauves++; } }
    let c = null; for (const q of this.cites || []) if (q.n?.beaute !== undefined && (!c || q.note > c.note)) c = q; if (!c || c.note <= (B.cite?.note ?? 0)) return;
    const L = (c.B || []).filter(b => b.pret && !b.mort), o = B.cite = { note: c.note, beaute: c.n.beaute, eau: c.n.eau, routes: c.n.routes, armee: c.n.armee, batis: L.filter(b => !b.tourDe).length, ors: L.filter(b => b.orne).length + (this.tissu || []).filter(q => q.or && q.c === c.id).length }; for (const k of BEAUX) o[k] = L.filter(b => b.genre === k).length;
  },
};

/* ----- raconter ----- */
const CONSEIL = { battre: 'bats plus d’ennemis', batir: 'bâtis une cité plus grande et plus belle', innover: 'essaie plus de machines et d’ouvrages', or: 'ouvre des mines et trouve l’or' };
const nb = n => Math.round(n).toLocaleString('fr-FR'), acc = (n, un, des) => `${nb(n)} ${n > 1 ? des : un}`;
const liste = (o, nom) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => TYPES[k]?.hero ? nom(k) : `${nom(k)} <b>${nb(n)}</b>`).join(', ');
const ligne = (t, v, d = '') => `<div class="lg"><span>${t}${d && `<small>${d}</small>`}</span><b>${v}</b></div>`, si = (n, ...L) => n > 0 ? ligne(L[0], nb(n), L[1]) : '';
const volet = (t, h) => h && `<section><h3>${t}</h3>${h}</section>`, propre = s => s.replace(/[<>&]/g, '');

export function peindreBilan(j) {
  const B = j.bilan, C = B.cite, F = j.fin, t = Math.floor(F.t), H = HEROS[j.ch.hero], nom = k => TYPES[k]?.nom || k, vifs = j.bats.filter(b => b.camp && !b.civ && !b.decor && !b.mort).reduce((s, b) => s + b.membres.length, 0), rec = somme(B.rec);
  const eux = ILE || j.mi?.eux ? 'Ennemis battus' : j.grec ? 'Troyens battus' : 'Achéens battus', duree = t < 60 ? t + ' s' : t < 3600 ? `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')}` : `${Math.floor(t / 3600)} h ${String(Math.floor(t / 60) % 60).padStart(2, '0')}`;
  const phare = (m, v, t) => `<div>${medaille(m)}<b>${v}</b><span>${t}</span></div>`, filons = j.nFil || 0;
  const P = j.gb ? [['attaque', nb(F.tues), eux], ['defense', nb(F.pertes), F.pertes > 1 ? 'Soldats perdus' : 'Soldat perdu'], ['armee', nb(vifs), 'Encore debout']] : [['attaque', nb(F.tues), eux], ['armee', nb(rec), rec > 1 ? 'Soldats formés' : 'Soldat formé'], ['beaute', C ? Math.round(C.beaute * 100) + '<small> %</small>' : '0', 'Beauté de la cité'], ['or', nb(filons), filons > 1 ? 'Filons d’or trouvés' : 'Filon d’or trouvé']];
  // ce qui compte, en premier et en grand : la médaille, le chiffre rond, ce que chaque exploit a donné, et ce qui manque pour la suivante
  const E = j.exploits_(), nm = j.ch.numero || 0, rg = j.rangK_(), part = k => E.L[k] / E.max, faible = Object.keys(E.L).sort((a, b) => part(a) - part(b))[0], manque = j.ramenes_() - 1 < part(faible) ? 'ramène plus d’hommes vivants' : CONSEIL[faible];
  const kleos = `<div class="kleos">${medailleKleos(rg)}<span>${MED[rg][1] || 'Kléos'}</span><b>${nb(j.kleos())}</b><p>${F.victoire ? `Tes exploits, multipliés par les hommes ramenés${nm > 1 ? ' et par le numéro de la mission' : ''}.` : 'Une défaite ne compte pas dans ta gloire.'}</p><div class="jauges">${Object.keys(E.L).map(k => `<div>${medaille(MED_K[k])}<span>${NOMS_K[k]}<i><u style="width:${Math.round(part(k) * 100)}%"></u></i></span>${medailleKleos(rangExploit(part(k)))}</div>`).join('')}</div>${E.justes ? `<p>${acc(E.justes, 'bonne réponse', 'bonnes réponses')} aux questions : ${nb(E.justes * 50)} points de plus.</p>` : ''}${rg < 4 ? `<p>Pour ${['la médaille de bronze', 'la médaille d’argent', 'la médaille d’or', 'le laurier d’or'][rg]} : ${manque}.</p>` : ''}</div>`;
  const bataille = ligne('Durée', duree) + (j.gb ? '' : ligne('Soldats perdus', nb(F.pertes)) + ligne('Soldats encore debout', nb(vifs))) + si(B.par.heros, 'Battus par ' + H.nom) + si(B.par.roc, 'Écrasés par tes catapultes') + si(B.par.dieu, 'Frappés par les dieux') + si(B.pris, 'Bâtiments ennemis détruits') + (somme(B.eux) ? `<p>Battus : ${liste(B.eux, nom)}</p>` : '');
  if (j.gb) return `${kleos}<div class="phares">${P.map(p => phare(...p)).join('')}</div><div class="volets seul">${volet('La bataille', bataille)}</div>`;
  const axe = (k, n, v) => `<div>${medaille(k)}<span>${n}<i><u style="width:${Math.round(v * 100)}%"></u></i></span><b>${Math.round(v * 100)}</b></div>`;
  const beau = C ? [[C.statue, 'statue', 'statues'], [C.colosse, 'colosse', 'colosses'], [C.jardin, 'jardin', 'jardins'], [C.fontaine, 'fontaine', 'fontaines'], [C.ors, 'bâtiment paré d’or', 'bâtiments parés d’or']].filter(q => q[0] > 0).map(q => acc(...q)).join(', ') : '';
  const cite = C ? `<div class="jauges">${axe('beaute', 'Beauté', C.beaute)}${axe('eau', 'Eau', C.eau)}${axe('route', 'Rues', C.routes)}${axe('armee', 'Défense', C.armee)}</div>` + ligne('Note, à son plus beau jour', Math.round(C.note * 100) + '<small> sur 100</small>', beau) : '';
  const peuple = ligne('Troupes formées', nb(B.troupes), liste(B.rec, nom)) + ligne('Habitants formés', nb(B.hab)) + si(B.peuple, 'Habitants, au plus fort') + si(B.habPerdus, 'Habitants perdus');
  const travaux = ligne('Bâtiments élevés', nb(B.batis)) + si(B.perdus, 'Bâtiments perdus') + si(B.sauves, 'Bâtiments sauvés du feu') + (B.murs >= 1 ? ligne('Murailles', nb(B.murs) + '<small> m</small>') : '') + (B.eau >= 1 ? ligne('Aqueducs', nb(B.eau) + '<small> m</small>') : '');
  const noms = [...new Set(Array.from({ length: filons }, (_, i) => FILONS[i % FILONS.length][0]))].join(', '), tas = [['or', 'Or'], ['fer', 'Fer'], ['pierre', 'Pierre'], ['bois', 'Bois'], ['nour', 'Vivres']].map(([k, n]) => `<div>${medaille(k)}<b>${nb(B.res[k] || 0)}</b><span>${n}</span></div>`).join('');
  return `${kleos}<div class="phares">${P.map(p => phare(...p)).join('')}</div><div class="volets">${volet('La bataille', bataille)}${volet(propre(j.nomC || 'La cité'), cite + travaux)}${volet('L’armée et le peuple', peuple)}${volet('Les richesses', `<div class="tas">${tas}</div><p>${noms ? `Filons d’or : ${noms}` : 'Aucun filon d’or : il se cache derrière les veines de quartz blanc.'}</p>`)}</div>${B.tard ? '<p class="note1">Partie commencée avant ces comptes : le détail part de sa reprise.</p>' : ''}`;
}
