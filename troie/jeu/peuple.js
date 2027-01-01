// Le peuple : qui travaille à quoi, les maisons du peuple que l'on embellit, et les pinceaux pour parer ou raser un quartier.
import * as THREE from '../lib/three.module.min.js';
import { hauteur } from './monde.js';
import { matDore, matMontee } from './bati.js';
import { parure } from './modeles.js';
import { medaille } from './medailles.js';
import { METIER } from './cite.js';

const $ = i => document.getElementById(i), R = Math.random, K5 = ['nour', 'bois', 'mine', 'eau'], NOM = { nour: 'Vivres', bois: 'Bois', mine: 'Mine', eau: 'Eau' };
const dans = (q, x, z, m = 0) => { const c = Math.cos(q.ry), s = Math.sin(q.ry), u = (x - q.x) * c - (z - q.z) * s, v = (x - q.x) * s + (z - q.z) * c; return Math.abs(u) < q.w / 2 + m && Math.abs(v) < q.d / 2 + m; };
const metier = b => b.tache?.k === 'recolte' ? METIER[b.tache.type]?.q : b.avant?.k === 'recolte' ? METIER[b.avant.type]?.q : null;

export const Peuple = {
  /* ----- les maisons du peuple comptent comme les demeures ----- */
  foyer(q) { return q.k === 'i' ? Math.max(1, Math.round(q.w * q.d / 26)) : 0; },
  get nbMaisons() { let n = 0; for (const b of this.batis) if (b.genre === 'maison' && b.camp && b.pret) n++; for (const q of this.tissu || []) if (q.k === 'i' && q.age >= 1) n++; return n; },
  tissuA(x, z, m = .6) { return (this.tissu || []).find(q => dans(q, x, z, m)); },
  prixOrTissu(q) { return { or: q.k === 'i' ? Math.round((16 + q.w * q.d * .22) / 5) * 5 : 15 }; },
  ornerTissu(q, gratuit) {
    if (!q || q.or || q.age < 1 || q.k !== 'i') return false; if (!gratuit) { const p = this.prixOrTissu(q); if (this.manque(p)) return false; this.payer(p); } q.or = 1; q.mesh = q.m; q.r = Math.max(q.w, q.d) / 2; const M = gratuit ? matDore : matMontee(); q.m.material = M; const m = q.parure = new THREE.Mesh(parure('maison', q.r, 6, q.m.geometry, q.w, q.d).geo(), M); m.castShadow = m.receiveShadow = true; m.position.set(q.x, q.y + .02, q.z); m.rotation.y = q.ry; this.sc.add(m); this.M.fixer(m); if (!gratuit) { (this.montees ??= []).push({ b: q, m: M, y: q.y - .6, h: 11, t: 0 }); this.fx.onde(q.x, q.z, q.r + 2, [1, .80, .32], 1.4); this.son.jouer('pieces', q.x, q.z); } this.tisV = (this.tisV || 0) + 1; return true;
  },
  /* ----- les deux pinceaux, un geste à la fois ----- */
  ornerIci(x, z) { const b = this.batis.find(b => b.camp && this.ornable(b) && Math.hypot(b.x - x, b.z - z) < b.r * .95); if (b) return this.orner(b); return this.ornerTissu(this.tissuA(x, z)); },
  raserLot(s) {
    let L; try { L = JSON.parse(s); } catch { return 0; } let n = 0; for (const [k, x, z] of L) { if (k === 'r') { const g = this.trouees().find(g => Math.hypot(g.x - x, g.z - z) < 1); if (g) { this.oublierRuine(g.c, g.K); n++; } } else if (k === 't') { const q = (this.tissu || []).find(q => Math.hypot(q.x - x, q.z - z) < .6); if (!q) continue; for (let i = 0; i < 14; i++) this.fx.poussiere(q.x + (R() - .5) * q.w, q.y + R() * 3, q.z + (R() - .5) * q.d, (R() - .5) * 3, (R() - .5) * 3, 1.5); (this.friches ??= []).push({ x: q.x, z: q.z, r: Math.max(q.w, q.d) * .62 + 1, t: this.t + 300 }); this.oterTissu(q); n++; } else { const b = this.batis.find(b => b.camp && b.genre !== 'donjon' && !b.mort && Math.hypot(b.x - x, b.z - z) < .6); if (!b) continue; if (!b.trace) (this.friches ??= []).push({ x: b.x, z: b.z, r: b.r + 1, t: this.t + 300 }); if (b.genre === 'ferme' || b.genre === 'champ') this.M.peindreZone(b.x, b.z, b.r); this.demolir(b); n++; } } if (n) this.son.jouer('chute'); return n;
  },

  /* ----- à chacun sa tâche ----- */
  bras() { const n = { nour: 0, bois: 0, mine: 0, eau: 0, chantier: 0, libre: 0 }; for (const b of this.bats) if (b.hab && !b.mort) { const k = metier(b); if (b.tache?.k === 'batir') n.chantier++; else if (k) n[k]++; else if (!b.tache) n.libre++; else n.chantier++; } return n; },
  // ce dont la cité a besoin, en parts de ses bras
  voeux(sauf) {
    const n = { nour: 0, bois: 0, mine: 0, eau: 0 }, G = this.batis.filter(b => b.genre === 'mine' && b.camp && b.pret); let t = 1; for (const q of this.bats) if (q.hab && q !== sauf && q.tache?.k === 'recolte') { n[METIER[q.tache.type]?.q || 'bois']++; t++; } const V = { nour: this.nour < 80 ? .55 : .36, bois: .28, mine: .30, eau: Math.min(.36, (this.batis.reduce((s, q) => s + (this.soif(q) && !q.relie ? .34 : 0), 0) + this.porteursVoulus_()) / Math.max(4, t)) }; for (const k of ['nour', 'bois', 'mine']) V[k] *= Math.max(.15, 1.7 - this.reserve_(k) / 420); if (G.some(b => b.mi.e)) V.mine = Math.max(V.mine * 1.4, .34); V.mine = Math.min(V.mine, G.reduce((s, b) => s + this.placesMine(b), 0) / Math.max(4, t)); return { V, n, t };
  },
  // il faut des porteurs quand les sources ne suffisent pas, et plus encore quand la citerne se vide
  porteursVoulus_() { const m = this.besoinEau - this.debitEau; return !(m > 0) ? 0 : this.eau > this.cuve * .9 ? 1 : Math.min(7, Math.ceil(m / .3) + (this.eau < this.cuve * .2 ? 1 : 0) + (this.eau <= 0 ? 1 : 0)); },
  // ce qu'il reste d'une récolte ; pour la mine, c'est la pierre ou le fer, selon ce qui manque le plus
  reserve_(k) { return k === 'mine' ? Math.min(this.pierre, this.fer) : this[k]; },
  affecter(k, d) {
    const V = this.bats.filter(b => b.hab && !b.mort && !b.cache && b.tache?.k !== 'seau' && b.tache?.k !== 'fuit'), n = this.bras();
    if (d > 0) { const note = b => (b.tache ? 0 : 1000) + (b.tache?.k === 'batir' ? -400 : 0) + (b.spec === k ? 300 : 0) + (n[metier(b)] || 0) * 10 - (b.spec && b.spec === metier(b) ? 80 : 0) - (b.part ? 25 : 0), b = V.filter(b => metier(b) !== k).sort((p, q) => note(q) - note(p))[0], s = b && this.source(k, b.x, b.z); if (!s) return false; b.part = k; b.ordre = 'garder'; b.route = []; b.avant = null; this.recolter(b, k, s); return true; }
    const b = V.filter(b => metier(b) === k).sort((p, q) => (p.spec === k) - (q.spec === k) || (q.part ? 0 : 1) - (p.part ? 0 : 1))[0]; if (!b) return false; b.part = null; b.ordre = 'garder'; b.route = []; b.tache = b.avant = null; this.auto(b, k); if (b.tache) b.part = metier(b); return true;
  },
  // tout le monde est réparti selon les besoins du moment, les spécialistes d'abord
  repartirTout() {
    const L = this.bats.filter(b => b.hab && !b.mort && !b.cache && b.tache?.k !== 'seau' && b.tache?.k !== 'fuit' && b.tache?.k !== 'batir'); for (const b of L) b.part = null; const { V } = this.voeux(), T = K5.reduce((s, k) => s + V[k], 0) || 1, but = {}, n = {}; for (const k of K5) { but[k] = V[k] / T * L.length; n[k] = 0; } const reste = [];
    for (const b of L) if (b.spec && n[b.spec] < but[b.spec] + .5 && this.source(b.spec, b.x, b.z)) { n[b.spec]++; if (metier(b) !== b.spec) this.changer_(b, b.spec); } else reste.push(b);
    for (const b of reste) { const k = K5.slice().sort((p, q) => but[q] - n[q] + (metier(b) === q ? .4 : 0) - (but[p] - n[p] + (metier(b) === p ? .4 : 0))).find(k => this.source(k, b.x, b.z)); if (!k) continue; n[k]++; if (metier(b) !== k) this.changer_(b, k); } return L.length;
  },
  changer_(b, k) { const s = this.source(k, b.x, b.z); if (!s) return; b.ordre = 'garder'; b.route = []; b.avant = null; this.recolter(b, k, s); b.libre = true; },
  // personne ne reste les bras croisés ; et si un métier déborde, l'un de ses ouvriers va où l'on manque de monde
  equilibrer(dt) {
    if ((this.eqT = (this.eqT ?? 4) - dt) > 0 || this.auFeu || this.veille > .5) return; this.eqT = 2.5; for (const b of this.bats) if (b.hab && !b.mort && !b.cache) { if (b.tache || b.ordre === 'aller') { b.vide = 0; continue; } b.vide = (b.vide || 0) + 2.5; if (b.vide >= (b.pause_ ? 40 : 7)) { b.vide = 0; b.pause_ = 0; this.auto(b); } }
    if ((this.eqN = (this.eqN || 0) + 1) % 3) return; const { V, n, t } = this.voeux(), T = K5.reduce((s, k) => s + V[k], 0) || 1; let hi = null, lo = null, a = 1.6, c = 1.2; for (const k of K5) { const e = n[k] - V[k] / T * (t - 1); if (e > a) { a = e; hi = k; } if (-e > c) { c = -e; lo = k; } } if (!hi || !lo) return; const trop = this.reserve_(hi) > 1100 && this.reserve_(lo) < 260, b = this.bats.find(b => b.hab && !b.part && (b.spec !== hi || trop) && metier(b) === hi && !(b.membres[0]?.charge > 0)); if (b) this.changer_(b, lo);
  },
};

/* ----- à l'écran : la répartition, les maisons, les pinceaux ----- */
const OUTIL = { reparer: ['Réparer', 'Passe sur ce qui est tombé ou abîmé'], embellir: ['Améliorer', 'Passe sur les toits à parer de marbre et d’or'], demolir: ['Démolir', 'Passe sur ce qu’il faut raser, puis valide'] };
export const Pinceaux = {
  cleRepartir(j) { const n = j.bras(); return Object.values(n).join('.') + K5.map(k => j.reserve_(k) / 50 | 0).join('.'); },
  ficheRepartir(j) {
    const n = j.bras(), N = Object.values(n).reduce((s, v) => s + v, 0); return `<div class="bras"><h3>Répartir le peuple <em>${N} habitants</em></h3>${K5.map(k => `<div><span class="coin">${medaille(k)}</span><b>${NOM[k]}</b><button data-a="part:-1:${k}" aria-label="Un de moins : ${NOM[k]}"${n[k] ? '' : ' disabled'}>−</button><em>${n[k]}</em><button data-a="part:1:${k}" aria-label="Un de plus : ${NOM[k]}">+</button></div>`).join('')}<p>${n.libre ? `<b>${n.libre} sans tâche</b>` : 'Personne n’est inoccupé'}${n.chantier ? `, ${n.chantier} sur les chantiers` : ''}.</p>${this.lignesVitales(j)}<button class="grandeur" data-a="repartir">Répartir selon les besoins</button></div>`;
  },
  ficheFoyer(j, q, ligne) { const n = j.foyer(q), p = j.prixOrTissu(q); return [q.k === 'i' ? 'Maisons du peuple' : 'Placette', 'F' + q.x + q.z + !!q.or + !!j.manque(p), q.k === 'i' ? `<p><b>${n} habitant${n > 1 ? 's' : ''}</b> logé${n > 1 ? 's' : ''} ici, comme dans une demeure.</p>` + (q.or ? `<p class="dore">${this.ico('laurier')}Marbre et or${this.ico('laurier')}</p>` : ligne('perle', 'Améliorer', 'Murs de marbre, toits d’or, guirlandes et massifs de fleurs', p, 'ornerFoyer', j.manque(p)).replace('<button ', '<button class="embellir" ')) + ligne('croix', 'Démolir', 'La place reste libre cinq minutes pour tes propres plans', null, 'raserFoyer', '') : '<p>Un coin d’ombre entre les maisons.</p>']; },
  agirPeuple(a, b) {
    const j = this.jeu; if (a.startsWith('part:')) { const [, d, k] = a.split(':'); const ok = j.affecter(k, +d); this.son.jouer(ok ? 'ordreCiv' : 'non'); if (!ok) this.message(k === 'eau' ? 'Aucun point d’eau où puiser : bâtis une prise d’eau ou une citerne.' : k === 'mine' && d > 0 && !j.mineLibre(0, 0) ? 'Plus de place dans tes mines : ouvres-en une autre, au pied d’une falaise.' : 'Personne à déplacer pour le moment.'); } else if (a === 'repartir') { j.repartirTout(); this.son.jouer('ordreCiv'); this.message('Chacun rejoint la tâche où la cité a besoin de bras.', 'or'); }
    else if (a === 'ornerFoyer') { if (!j.ornerIci(b.foyer.x, b.foyer.z)) this.son.jouer('non'); } else if (a === 'raserFoyer') { j.raserLot(JSON.stringify([['t', b.foyer.x, b.foyer.z]])); this.fermerMenu(); return true; } else return false; this.cleMenu = ''; this.peindreMenu(); return true;
  },

  /* ----- un pinceau pour réparer, un pour embellir, un pour démolir ----- */
  commencerBrosse(k) {
    this.fermerMenu(); this.finPose(); this.rangerPinceau_(); this.choisir([]); this.lacher(); this.brosse_ = { k, L: [], n: 0, or: 0, m: null }; document.body.classList.add('brosse'); document.body.dataset.brosse = k; this.son.jouer('ordre'); const b = (q, n, i, plus = '') => `<button data-b="${q}" aria-label="${n}" title="${n}" ${plus}>${this.ico(i)}<span>${n}</span></button>`;
    this.barrePinceau_(k, OUTIL[k][0], k === 'demolir' ? b('non', 'Tout retirer', 'gomme') + b('oui', 'Raser', 'valide', 'class="plein"') : k === 'reparer' ? b('tout', 'Tout réparer', 'marteau', 'class="plein"') : '', e => this.agirBrosse_(e.dataset.b)); this.peindreBrosse();
  },
  agirBrosse_(k) {
    const t = this.brosse_, j = this.jeu; if (!t) return; if (k === 'non') { t.L = []; this.son.jouer('choix'); } if (k === 'tout') return this.toutReparer_();
    if (k === 'oui') { const n = j.raserLot(JSON.stringify(t.L.map(q => [q.t, q.o.x, q.o.z]))); t.L = []; if (n) this.message(`${n} bâtiment${n > 1 ? 's' : ''} rasé${n > 1 ? 's' : ''}. La place reste libre cinq minutes.`, 'or'); } this.peindreBrosse();
  },
  peindreBrosse() {
    const t = this.brosse_; if (!t) return; const d = OUTIL[t.k][1], q = k => $('pose').querySelector(`[data-b=${k}]`), s = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`; if (t.k === 'demolir') { q('oui').disabled = q('non').disabled = !t.L.length; return this.direPinceau_(t.L.length ? `${t.L.length} à raser, touche encore pour retirer` : d); } if (t.k === 'embellir') return this.direPinceau_(t.n ? `${s(t.n, 'paré')}, ${t.or} d’or offert${t.or > 1 ? "s" : ""}` : d);
    const R = this.jeu.trouees(), A = this.abimes_(), en = this.jeu.batis.filter(b => b.aRefaire).length; q('tout').disabled = !R.length && !A.length; this.direPinceau_(!R.length && !A.length ? en ? s(en, 'réparation') + ' en cours' : 'Rien à réparer, tout est debout' : [R.length && s(R.length, 'brèche'), A.length && `${s(A.length, 'bâtiment')} abîmé${A.length > 1 ? 's' : ''}`].filter(Boolean).join(', ') + '. Passe le doigt dessus');
  },
  finBrosse() { if (!this.brosse_) return; this.brosse_ = null; this.fermerBarre_(); },
  abimes_() { const j = this.jeu; return j.batis.filter(b => j.abime_(b) && !b.aRefaire && !(b.feu > 0)); },
  toutReparer_() {
    const j = this.jeu, G = j.trouees().filter(g => !g.danger), A = this.abimes_(); let n = 0, non = ''; for (const g of G) { const N = this.releverRuine_(g, true); if (N) n += N.length; else non ||= j.manque(g.prix); } if (A.length) n += j.reparerLot(JSON.stringify(A.map(b => [b.x, b.z]))); this.son.jouer(n ? 'chantier' : 'non'); this.message(n ? non ? `Les bras s’y mettent. ${non} pour le reste.` : 'Les bras s’y mettent, l’un après l’autre.' : (non || 'L’ennemi est trop près') + '.', n && !non ? 'or' : undefined); this.peindreBrosse();
  },
  // ce que touche le pinceau : un bâtiment, un pan de mur ou une maison du peuple
  sousBrosse(px, py) {
    const j = this.jeu, [x, z] = this.sol(px, py), k = this.brosse_.k, dem = k === 'demolir', rep = k === 'reparer'; if (!rep || !this.ruineSous(px, py)) { let r = null, m = 1; for (const b of j.batis) { if (!b.camp || b.mort || b.genre === 'route' || b.genre === 'place' || (rep ? !j.abime_(b) : dem ? b.genre === 'donjon' : b.trace)) continue; const d = Math.hypot(b.x - x, b.z - z) / (b.trace ? 2.6 : b.tourDe ? 2.2 : b.r * (rep ? 1.1 : .92)); if (d < m) { m = d; r = { t: 'b', o: b }; } } if (r) return r; }
    if (rep || dem) { const g = this.ruineSous(px, py, true); if (g) return { t: 'r', o: g, cle: g.cle }; if (rep) return null; } const q = j.tissuA(x, z); return q && (dem || q.k === 'i') ? { t: 't', o: q } : null;
  },
  brosser(px, py, seul) {
    const t = this.brosse_, j = this.jeu; if (!t) return; t.p = [px, py]; const q = this.sousBrosse(px, py); if (!q) { t.der = null; return; } if ((q.cle || q.o) === t.der) return; t.der = q.cle || q.o; if (t.k === 'reparer') return this.reparerSous_(q);
    if (t.k === 'demolir') { const i = t.L.findIndex(p => p.o === q.o || q.cle && p.cle === q.cle); if (i >= 0) { if (seul) t.L.splice(i, 1); else return; } else t.L.push(q); navigator.vibrate?.(8); this.son.jouer('choix'); return this.peindreBrosse(); }
    const o = q.o, p = q.t === 't' ? j.prixOrTissu(o) : j.prixOr(o); if (q.t === 't' ? o.or || o.age < 1 : !j.ornable(o)) return; if (j.manque(p)) { if (!t.dit || performance.now() - t.dit > 2500) { t.dit = performance.now(); this.son.jouer('non'); this.message(`Il te faut ${p.or} d’or pour parer ce bâtiment.`); } return; } if (j.ornerIci(o.x, o.z)) { t.n++; t.or += p.or; navigator.vibrate?.(12); this.peindreBrosse(); }
  },
  // une brèche se relève aussitôt ; un bâtiment abîmé attend qu'un bras se libère
  reparerSous_(q) {
    const t = this.brosse_, j = this.jeu, o = q.o; if (q.t === 'r') { if (this.releverRuine_(o)) t.n++; return this.peindreBrosse(); } if (o.feu > 0) { this.son.jouer('non'); return this.message('Éteins d’abord le feu.'); } if (o.aRefaire) return; if (j.reparerLot(JSON.stringify([[o.x, o.z]]))) { t.n++; this.son.jouer('chantier'); navigator.vibrate?.(10); this.fx.onde(o.x, o.z, Math.min(9, (o.r || 3) + 2), [1, .82, .35], .8); } this.peindreBrosse();
  },
  cerclesBrosse(n) { const t = this.brosse_; if (!t) return n; if (t.k === 'reparer') { if ((t.tR = (t.tR || 0) + 1) % 30 === 0) this.peindreBrosse(); for (const b of this.jeu.batis) if (this.jeu.abime_(b) && n < 160) this.fx.anneau(b.x, b.z, b.trace ? 2.6 : b.r + .6, b.feu > 0 ? [1.2, .3, .1] : b.aRefaire ? [.55, 1, .6] : [1.1, .82, .36], n++); return n; } if (t.k === 'demolir') { t.L = t.L.filter(q => q.t === 'r' ? this.jeu.trouees().some(g => g.cle === q.cle) : q.t === 't' ? this.jeu.tissu.includes(q.o) : !q.o.mort); for (const q of t.L) this.fx.anneau(q.o.x, q.o.z, q.t === 'r' ? 3 : q.t === 't' ? Math.max(q.o.w, q.o.d) * .62 : q.o.trace ? 2.4 : q.o.r, [1.2, .16, .06], n++); } return n; },
  dessinerBrosse(x) { const t = this.brosse_; if (!t) return; const dem = t.k === 'demolir'; if (dem) for (const q of t.L) { const e = this.ecran(q.o.x, hauteur(q.o.x, q.o.z) + 5, q.o.z); if (!e) continue; x.beginPath(); x.arc(e[0], e[1], 13, 0, 7); x.fillStyle = 'rgba(120,18,8,.92)'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#ffd9b0'; x.stroke(); x.beginPath(); x.moveTo(e[0] - 4.5, e[1] - 4.5); x.lineTo(e[0] + 4.5, e[1] + 4.5); x.moveTo(e[0] + 4.5, e[1] - 4.5); x.lineTo(e[0] - 4.5, e[1] + 4.5); x.lineWidth = 2.6; x.lineCap = 'round'; x.stroke(); } if (this.mode === 'brosse' && t.p) { x.beginPath(); x.arc(t.p[0], t.p[1], 24, 0, 7); x.lineWidth = 2.4; x.strokeStyle = dem ? 'rgba(255,120,80,.9)' : 'rgba(255,221,140,.95)'; x.stroke(); x.fillStyle = dem ? 'rgba(180,30,10,.14)' : 'rgba(255,205,96,.16)'; x.fill(); } },
};
