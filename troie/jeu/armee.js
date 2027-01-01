// L'armée, sous le bouton « Armée », en haut à droite : le don du dieu d'un côté, le héros de l'autre, entre eux une case par sorte de troupe, et dessous le compte de la bataille.
// Dessous, une plaque dit ce que l'on a choisi, troupe, ouvrier ou catapulte, et ce qu'on peut lui demander.
import { CREATURES } from './creatures.js';
import { TRAITS, SEUIL } from './divin.js';
import { HEROS } from './heros.js';

const SIGNE = { zeus: 'foudre', poseidon: 'trident', athena: 'chouette', apollon: 'soleil', aphrodite: 'colombe' };

const $ = i => document.getElementById(i), TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v;
const OEIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"><path d="M2.500 12S6 5.800 12 5.800 21.500 12 21.500 12 18 18.200 12 18.200 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="2.900"/></svg>';
// les sortes de troupes : une médaille chacune, jamais plus
const SORTES = [['tous', 'Tous', 'tous'], ['inf', 'À pied', 'casque'], ['cav', 'À cheval', 'cheval'], ['arc', 'Archers', 'arc'], ['cata', 'Catapultes', 'roc'], ['nefs', 'Navires', 'nef'], ['soutien', 'Secours', 'hospice'], ['civ', 'Ouvriers', 'villageois']];
const CORPS = { inf: 'Toute l’infanterie', cav: 'Toute la cavalerie', arc: 'Tous les archers' };
const tete = k => `<img src="portraits/${k}.webp" alt="" draggable="false">`;
const ecrire = (e, t) => { if (e.textContent !== t) e.textContent = t; }, doser = (e, v) => { v = Math.round(v); if (e.p_ !== v) { e.p_ = v; e.style.setProperty('--p', v); } }, marquer = (e, c, v) => { if (e.classList.contains(c) !== !!v) e.classList.toggle(c, !!v); };
const hommes = L => L.reduce((s, b) => s + b.membres.length, 0), force = L => { let a = 0, n = 0; for (const b of L) { a += b.pv * b.N; n += b.N; } return n ? a / n * 100 : 0; };

export const Armee = {
  /* ----- le panneau, monté une fois ----- */
  monterArmee() {
    $('armee').innerHTML = '<div id="divin" class="buste"></div><div id="cartes" role="group" aria-label="Choisir des troupes"></div><div id="moi" class="buste"></div><div id="bataille" hidden></div>';
    const A = $('armee'), B = $('bataille'); A.insertBefore($('geant'), B); A.insertBefore($('donsSage'), $('moi'));
    B.innerHTML = `<b></b><span><i></i></span><b></b><button class="oeil_" aria-label="Voir la mêlée" title="Voir la mêlée">${OEIL}</button>`; B.lastChild.onclick = () => { this.son.jouer('touche'); this.oeil_ ? this.quitterOeil() : this.ouvrirOeil(); };
    $('divin').onclick = () => { this.son.ouvrir(); this.son.jouer('touche'); this.ouvrirDessin(); };
    $('moi').onclick = e => { const b = e.target.closest('button'); if (!b) return; this.son.ouvrir(); if (b.classList.contains('don')) { this.son.jouer('touche'); return this.devenirHeros(); } this.prendre_('hero', e.shiftKey); };
    $('cartes').onclick = e => { const b = e.target.closest('button'); if (!b) return; this.son.ouvrir(); if (b.dataset.n) return this.toucherBete_(+b.dataset.n, b.classList.contains('don')); this.prendre_(b.dataset.f, e.shiftKey); };
    $('sel').onclick = e => { const b = e.target.closest('button'); if (b) { this.son.ouvrir(); this.agirSel(b.dataset.s || b.id); } };
    // en hauteur, les colonnes commencent sous le panneau
    if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--ha', A.offsetHeight + 'px')).observe(A);
  },
  toucherBete_(n, don) { const c = this.jeu.creatures[n]; if (!c) return; if (!don) { this.son.jouer('choix'); return this.voirBete(n); } if (c.repos > 0) return this.son.jouer('non'); this.son.jouer('touche'); this.jeu.donC(n); },
  /* ----- choisir : une fois, toute la sorte ; encore, ses troupes l'une après l'autre ----- */
  prendre_(f, plus) {
    if (f === 'civ') return this.grouper('civ', plus); if (f === 'cata') return this.prendreMachines_(); if (f === 'nefs') { const L = this.jeu.miennes(), V = this.nav_, d = V && V.length === L.length, i = V?.length === 1 ? L.indexOf(V[0]) + 1 : 0, q = d || V?.length === 1 ? L[i % L.length] : null; if (!q) return this.prendreNefs(L); this.prendreNefs([q]); this.lacher(); return this.viser(q.x, q.z); } if (f[0] === 'a' && f !== 'arc') { const a = this.jeu.bats.find(b => b.armee && 'a' + b.armee.id === f)?.armee; if (a) this.grouper(a.bats, plus); return; } this.grouper(f === 'tous' ? null : f, plus);
  },
  grouper(f, plus) {
    let L = Array.isArray(f) ? f.filter(b => !b.mort) : this.miens(f); if (f === 'civ') { if (!L.length) return this.message(this.jeu.veille ? 'La cité dort. Tes habitants se lèveront à l’aube.' : 'Plus d’habitant disponible : forme-les à l’académie.'); const o = L.filter(q => q.oisif); if (o.length && !(o.length === this.sel.size && o.every(q => this.sel.has(q)))) L = o; } if (!L.length) { if (f === 'hero') this.message(`${HEROS[this.jeu.ch.hero].nom} se repose. Il sera bientôt de retour.`); return; }
    if (plus && f) { const tous = L.every(q => this.sel.has(q)); for (const q of L) tous ? this.sel.delete(q) : this.sel.add(q); this.dessinerSel(); this.voix(L[0]); return; }
    // déjà choisis : on passe de l'un à l'autre, et la vue y va
    const deja = [...this.sel].every(q => L.includes(q)) && L.every(q => this.sel.has(q)), T = this.tour_; if (deja || T && T.f === f && this.sel.size === 1 && this.sel.has(T.b) && L.includes(T.b)) { const i = deja ? 0 : L.indexOf(T.b) + 1, un = f && L.length > 1 && !L[0].armee && !Array.isArray(f); if (un && i >= L.length) { this.tour_ = null; this.choisir(L); return this.voix(L[0]); } const b = un ? L[i] : L[0]; if (un) { this.choisir([b]); this.tour_ = { f, b }; } this.voix(b); this.lacher(); return this.viser(...b.centre()); }
    this.tour_ = null; this.choisir(L); this.voix(L[0]);
  },
  // les catapultes d'un même fort vont ensemble, celles qui roulent aussi ; celles des tours, une à une
  machines_() { const G = new Map(); for (const a of this.jeu.catas()) { const k = a.bat ? 'route' : a.fo_ || a; G.has(k) ? G.get(k).push(a) : G.set(k, [a]); } const c = this.cam, d = L => Math.hypot(L[0].x - c.tx, L[0].z - c.tz); return [...G.values()].map(L => [d(L), L]).sort((a, b) => a[0] - b[0]).map(q => q[1]); },
  prendreMachines_() {
    const G = this.machines_(); if (!G.length) return; const V = this.cata_, i = V ? G.findIndex(L => L.length === V.length && L.every(a => V.includes(a))) : -1; if (i < 0) return this.prendreCatas(G[0]);
    // encore : la vue y va ; quand on y est, le groupe suivant
    const L = G[i], x = L.reduce((s, a) => s + a.x, 0) / L.length, z = L.reduce((s, a) => s + a.z, 0) / L.length, ici = Math.hypot(this.cam.tx - x, this.cam.tz - z) < 12, N = ici && G.length > 1 ? G.find(q => q !== L) : L; if (N !== L) this.prendreCatas(N); else this.son.jouer('choix'); this.lacher(); this.viser(N === L ? x : N[0].x, N === L ? z : N[0].z);
  },
  /* ----- ce que l'on a choisi, et ce qu'on peut lui demander ----- */
  dessinerSel() { this.majSel(); this.cartes(); if (!this.sel.size) this.lacher(); },
  majSel() {
    const S = $('sel'), L = [...this.sel].filter(b => !b.mort), C = this.cata_?.length && (!L.length || this.cata_[0].bat) ? this.cata_ : null, N = !L.length && !C && this.nav_?.length ? this.nav_ : null, on = !!(L.length || C || N); if (S.hidden === on) S.hidden = !on; marquer(document.body, 'choisi', on); if (!on) { this.cleSel = ''; return; }
    const [nom, dit, A] = C ? this.ditCatas_(C) : N ? this.ditNefs_(N) : this.ditTroupes_(L), cle = nom + A.map(a => a.slice(0, 4).join()).join('|');
    if (cle !== this.cleSel) { this.cleSel = cle; S.innerHTML = `<div class="qui"><b>${nom}</b><small></small></div>${A.length ? `<div class="actes">${A.map(([k, n, i, c]) => `<button data-s="${k}" class="${c || ''}">${this.ico(i)}<span>${n}</span></button>`).join('')}</div>` : ''}<button class="clore" data-s="vider" aria-label="Tout relâcher" title="Tout relâcher">${this.ico('ferme')}</button>`; }
    ecrire(S.querySelector('small'), dit); A.forEach((a, i) => { if (a[4] !== undefined) doser(S.children[1].children[i], a[4]); });
  },
  ditTroupes_(L) {
    const j = this.jeu, civ = L.every(b => b.civ), hab = L.every(b => b.hab), t = new Set(L.map(b => b.type)), ar = this.armeeDe(L), tout = ar && L.length === ar.bats.filter(b => !b.mort).length, un = L.length === 1, T = L[0].T, h = un && T.hero, n = hommes(L), F = new Set(L.map(b => b.T.famille));
    const sorte = T.equipe ? 'équipes' : hab ? 'ouvriers' : T.nom.includes(' ') ? 'troupes' : T.nom.toLowerCase(), nom = tout ? ar.nom : h ? HEROS[L[0].type]?.nom || T.nom : un ? T.nom : L.length === this.miens().length && !civ ? 'Toute l’armée' : F.size === 1 && CORPS[T.famille] && L.length === this.miens(T.famille).length ? CORPS[T.famille] : t.size === 1 ? `${L.length} ${sorte}` : `${L.length} ${civ ? 'groupes' : 'troupes'}`;
    const o = hab ? L.filter(b => b.oisif).length : 0, dit = hab ? o ? o === L.length ? un ? 'Ne fait rien' : 'Ne font rien' : `${o} ne ${o > 1 ? 'font' : 'fait'} rien` : un ? 'Au travail' : 'Au travail' : h ? HEROS[L[0].type]?.titre || '' : un && T.tour ? L[0].membres[0]?.batir_ ? 'En chantier' : L[0].membres[0]?.salveT > 0 ? 'Machines en charge' : 'Salve prête' : un && T.creature ? 'Créature amie' : `${n} ${civ ? 'personnes' : 'combattants'}`;
    const A = [], W = L.filter(b => !b.civ), a = ar, f = (a?.forme || W[0]?.forme_) ?? 'ligne';
    if (h && L[0].type === j.ch.hero) A.push(['cri', HEROS[j.ch.hero].don, 'cri', 'jauge' + (j.corT <= 0 ? ' or' : ''), (1 - Math.max(0, j.corT) / 55) * 100]);
    if (W.length && W.length === L.length) { if (W.length > 1) A.push(['forme', 'Rangs', this.icoForme_(f)]); if (a || W.some(b => !b.T.hero && !b.T.creature && !b.T.tour)) A.push(['etendard', a ? 'Étendard' : 'Armée', 'etendard', a ? 'or' : '']); }
    if (L.some(b => b.T.famille === 'arc')) { const oui = L.some(b => b.cible?.pilon), v = !!this.pilon_; A.push(['pilon', oui && !v ? 'Cesser' : 'Pilonner', oui && !v ? 'croix' : 'pilonner', v ? 'on' : '']); }
    if (F.size === 1 && F.has('arc')) { const haut = L.every(b => b.ordre === 'rempart'); A.push(['mur', haut ? 'Descendre' : 'Au mur', haut ? 'descendre' : 'rempart', '']); }
    if (!civ) A.push(['suivre', 'Suivre', 'oeil', this.suivi ? 'on' : '']); A.push(['halte', 'Halte', 'halte', '']); return [nom, dit, A];
  },
  ditCatas_(V) {
    const j = this.jeu, ro = !!V[0].bat, G = ro ? j.catas().filter(a => a.bat) : V[0].fo_ ? j.catas().filter(a => a.fo_ === V[0].fo_) : [], p = V.filter(a => a.ch >= 1).length, n = V.length, dit = ro && V.some(a => a.v > .1) ? n > 1 ? 'Elles roulent' : 'Elle roule' : ro && V.some(a => a.sol_ > 0) ? 'Ses servants se mettent en place' : p === n ? n > 1 ? 'Toutes prêtes à tirer' : 'Prête à tirer' : p ? `${p} prête${p > 1 ? 's' : ''} sur ${n}` : 'Les servants rechargent';
    const A = []; if (G.length > 1) A.push(n < G.length ? ['quatre', G.length === 4 ? 'Les quatre' : 'Ensemble', 'roc', ''] : ['seule', 'Une seule', 'roc', '']); A.push(['viserC', 'Voir', 'oeil', '']); if (ro) A.push(['halte', 'Halte', 'halte', '']); return [n > 1 ? `${n} catapultes` : 'Catapulte', dit, A];
  },
  agirSel(k) {
    const j = this.jeu, L = [...this.sel].filter(b => !b.mort), V = this.cata_;
    if (k.startsWith('nef:')) return this.agirNefs_(k.slice(4)); if (k === 'vider') { this.lacherCata(); this.nav_ = null; this.choisir([]); } else if (k === 'cri') { const h = HEROS[j.ch.hero]; if (j.sonnerCor()) this.message(`${h.don} ! ${h.donTexte}`, 'or'); else this.message(j.corT > 0 ? `${h.nom} reprend son souffle : ${Math.ceil(j.corT)} s.` : `${h.nom} n’est pas là.`); }
    else if (k === 'etendard') return this.toucherEtendard(); else if (k === 'pilon') this.toucherPilon(); else if (k === 'forme') { const a = this.armeeDe(L); return this.ouvrirFiche(a ? { armee: a } : { forme: L.filter(q => !q.civ) }); }
    else if (k === 'suivre') { if (this.suivi) this.lacher(); else { this.suivi = L.find(q => q.cav) || L[0]; this.av_ = [0, 0]; this.cam.td = borne(this.cam.td, 34, 58); } } else if (k === 'mur') this.auMur_(L.filter(q => q.T.famille === 'arc'));
    else if (k === 'halte') { for (const q of L) { if (q.civ) { q.tache = null; q.avant = null; q.part = null; q.pause_ = 1; } const [x, z] = q.cav ? [q.x, q.z] : q.centre(); q.aller(x + Math.sin(q.cap) * q.v * .8, z + Math.cos(q.cap) * q.v * .8); } this.son.jouer('ordre'); }
    else if (k === 'quatre' && V) { if (V[0].bat) this.prendreCatas(j.catas().filter(a => a.bat)); else this.cata_ = j.catas().filter(a => a.fo_ === V[0].fo_); this.son.jouer('ordre'); this.dirait('salve', 'Toutes ensemble ! Elles tireront l’une après l’autre, dans un cercle plus large.'); } else if (k === 'seule' && V) { const c = this.cam, q = V.reduce((m, a) => Math.hypot(a.x - c.tx, a.z - c.tz) < Math.hypot(m.x - c.tx, m.z - c.tz) ? a : m); if (q.bat) this.prendreCatas([q]); else this.cata_ = [q]; this.son.jouer('choix'); }
    else if (k === 'viserC' && V) { this.lacher(); this.viser(V.reduce((s, a) => s + a.x, 0) / V.length, V.reduce((s, a) => s + a.z, 0) / V.length); }
    this.majSel();
  },
  auMur_(A) {
    const H = A.filter(q => q.ordre === 'rempart'); if (H.length === A.length) { for (const q of A) { const e = q.esc?.pied || [q.x, q.z], c = q.ro?.bati || { x: 0, z: 130 }, d = Math.hypot(c.x - e[0], c.z - e[1]) || 1; q.aller(...(q.ro?.bati ? e : [e[0] + (c.x - e[0]) / d * 9, e[1] + (c.z - e[1]) / d * 9])); } this.son.jouer('ordre'); return this.message('Les archers redescendent.'); }
    const [x, z] = A[0].centre(), ro = this.jeu.rondeProche(x, z); if (ro) { const P = ro.P.reduce((m, p) => p[5] && p[1] < m[1] ? p : m, ro.P.find(p => p[5])); this.auxRemparts(A.filter(q => q.ordre !== 'rempart'), { ro, x: P[0], z: P[1] }); }
  },
  /* ----- les médailles ----- */
  rangees_() { // les armées nommées d'abord, puis ce qui reste, par sorte
    const j = this.jeu, R = [], AR = [...new Set(this.miens().map(b => b.armee).filter(Boolean))]; const T = this.miens(); if (T.length) R.push(['tous', T]); for (const a of AR) R.push(['a' + a.id, a.bats.filter(b => !b.mort), a]);
    for (const f of ['inf', 'cav', 'arc']) { const L = this.miens(f); if (L.length) R.push([f, L]); } const C = j.catas?.() || []; if (C.length) R.push(['cata', C]); { const N = j.miennes?.() || []; if (N.length) R.push(['nefs', N]); } for (const f of ['soutien', 'civ']) { const L = this.miens(f); if (L.length) R.push([f, L]); } return R;
  },
  cartes() {
    const j = this.jeu, E = $('cartes'), R = this.rangees_(), K = (j.creatures || []).filter(c => c.etat === 2), cle = R.map(q => q[0]).join() + '/' + K.map(c => c.k + (c.monte ? 1 : 0) + (c.b ? 1 : 0)).join();
    if (cle !== this.cleCartes) {
      this.cleCartes = cle; E.innerHTML = R.map(([f, , a]) => { const [, n, i] = SORTES.find(s => s[0] === f) || [0, HEROS[a.chef].nom, 0]; return `<button class="sceau" data-f="${f}" aria-label="${a ? a.nom : n}" title="${a ? a.nom : n}"><i>${a ? tete(a.chef) : this.ico(i)}</i><span>${n}</span><b class="nb"></b></button>`; }).join('') + K.map(c => `<div class="buste bete"><button class="face" data-n="${c.n}" aria-label="Voir ${CREATURES[c.k].nom}"><i>${tete(c.k)}</i></button><button class="don" data-n="${c.n}"></button></div>`).join(''); for (const e of E.children) e.p_ = undefined;
    }
    const S = this.sel; R.forEach(([f, L], i) => { const e = E.children[i], n = L.length, V = f === 'cata' ? this.cata_ || [] : f === 'nefs' ? this.nav_ || [] : null, k = V ? V.length : L.reduce((s, b) => s + (S.has(b) ? 1 : 0), 0); ecrire(e.lastChild, String(V ? n : hommes(L))); doser(e, V ? (f === 'nefs' ? L.reduce((s, a) => s + a.pv / a.max, 0) / n : Math.max(...L.map(a => a.ch || 0))) * 100 : force(L)); marquer(e, 'on', k === n && (f === 'tous' || V || S.size === n)); marquer(e, 'un', f !== 'tous' && k > 0 && (k < n || !V && S.size !== n)); marquer(e, 'feu', !V && f !== 'tous' && f !== 'civ' && L.some(b => b.melee)); marquer(e, 'oisif', f === 'civ' && L.some(b => b.oisif)); });
    K.forEach((c, i) => { const e = E.children[R.length + i], a = (c.monte ? j.heros : c.b)?.membres?.[0], r = c.repos > 0; doser(e, a ? a.pv / a.T.pv * 100 : 0); marquer(e.lastChild, 'repos', r); ecrire(e.lastChild, r ? Math.ceil(c.repos) + ' s' : c.k === 'pegase' ? c.monte ? 'Descendre' : 'Monter' : CREATURES[c.k].don); marquer(e, 'on', !!c.b && S.has(c.b)); });
  },
  /* ----- la foudre et le héros ----- */
  majBustes() {
    const j = this.jeu, d = j.dieu || 'zeus', h = j.ch?.hero; if (!h) return; const D = $('divin'), M = $('moi'), cle = d + h; if (cle !== this.cleBustes) { this.cleBustes = cle; D.innerHTML = `<button class="face" aria-label="${TRAITS[d].nom}"><i>${this.ico(SIGNE[d])}</i></button><button class="don">${TRAITS[d].nom}</button>`; M.innerHTML = `<button class="face" aria-label="Choisir ${HEROS[h].nom}"><i>${tete(h)}</i></button><button class="don" aria-label="Devenir ${HEROS[h].nom}">Incarner</button>`; }
    const g = Math.min(100, j.gloire || 0), H = j.heros, a = H?.membres?.[0]; doser(D, g); marquer(D, 'pret', g >= SEUIL); marquer(D.lastChild, 'repos', g < SEUIL); doser(M, a ? a.pv / a.T.pv * 100 : 0); marquer(M.lastChild, 'repos', !a); marquer(M, 'on', !!H && this.sel.has(H));
  },
  // cinq fois par seconde
  majArmee() { this.majBustes(); this.cartes(); this.majSel(); },
  /* ----- le compte des combattants ----- */
  // sur le volet fermé : nos hommes, et ceux d'en face quand on se bat
  compterVolet_(B) { const E = $('oArmee').querySelector('em'), [a, b] = E.querySelectorAll('b'), n = B ? B.n : hommes(this.miens()); ecrire(a, String(n)); ecrire(b, B ? String(B.e) : ''); marquer(E, 'duel', B); doser(E, B ? B.n / Math.max(1, B.n + B.e) * 100 : 100); marquer($('oArmee'), 'pret', $('divin').classList.contains('pret')); },
  compter(B) { this.compterVolet_(B); const E = $('bataille'); if (E.hidden === !!B) E.hidden = !B; if (!B) return; const [a, b] = E.querySelectorAll('b'); ecrire(a, String(B.n)); ecrire(b, String(B.e)); E.querySelector('span i').style.width = (B.n / Math.max(1, B.n + B.e) * 100).toFixed(1) + '%'; },
};
