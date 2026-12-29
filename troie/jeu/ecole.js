// La première bataille s'apprend en jouant, et c'est Zeus qui l'enseigne : une consigne à la fois, le geste montré sur le terrain, et l'on n'avance qu'une fois le geste fait.
import { hauteur } from './monde.js';
import { PLAINE } from './grandebataille.js';

const CLE = 'kleos-ecole', $ = id => document.getElementById(id), vit = b => !b.mort && b.membres.length > 0;
const connue = () => { try { return localStorage.getItem(CLE) === '3'; } catch { return false; } }, retenir = () => { try { localStorage.setItem(CLE, '3'); } catch { } };
const soldats = j => j.bats.filter(b => b.camp && !b.civ && !b.decor && !b.haut && !b.deroute && vit(b)), ennemis = j => j.bats.filter(b => !b.camp && !b.haut && !b.decor && !b.deroute && !b.T.creature && vit(b));

// quand : 'avant' ou 'apres' le signal ; fait : le geste est accompli ; doigt : ce que la main montre
const LECONS = [
  { quand: 'avant', t: 'Choisis une troupe', d: 'Je suis Zeus, et je vais t’apprendre la guerre. Touche un de tes régiments : il est à tes ordres.', doigt: 'toucher', fait: u => [...u.sel].some(b => b.camp && !b.civ) },
  { quand: 'avant', t: 'Place-la', d: 'Bien. Pose le doigt sur elle et fais-la glisser. L’ennemi attend : rien ne bouge avant ton signal.', doigt: 'glisser', fait: u => u.ecole.geste === 'place' },
  { quand: 'avant', t: 'Regarde autour de toi', d: 'Glisse un doigt sur le terrain : la carte bouge, tes hommes non. Écarte deux doigts pour t’approcher.', doigt: 'carte', fait: u => u.ecole.geste === 'carte' },
  { quand: 'avant', t: 'Qui bat qui', d: 'Retiens ma loi : les lances battent les cavaliers, les cavaliers les archers, les archers les épées, et les épées les lances.', montre: '#tactique .qui', suite: 'Compris' },
  { quand: 'avant', t: 'Lance la bataille', d: 'Regarde-les, là-bas. Quand tu es prêt, touche « Donner le signal » : ils marcheront sur toi.', montre: '#force .signal', fait: u => u.jeu.gbP },
  { quand: 'apres', t: 'Trace sa route', d: 'Pour toi, je ralentis le temps. Touche une troupe, puis glisse depuis elle jusqu’où elle doit aller.', doigt: 'fleche', fait: u => u.ecole.geste === 0 || u.ecole.geste === 5 },
  { quand: 'apres', t: 'Attaque', d: 'Glisse maintenant de ta troupe jusque sur un ennemi. Flèche dorée, tu peux y aller. Flèche rouge, danger : cet ennemi-là bat ta troupe.', doigt: 'viser', fait: u => u.ecole.geste === 5 },
  { quand: 'apres', t: 'Ensemble', d: 'Touche le sol pour tout relâcher. Laisse ensuite le doigt appuyé dessus, et entoure plusieurs troupes : elles partiront ensemble.', doigt: 'entourer', fait: u => u.ecole.geste === 'entoure' },
  { quand: 'apres', t: 'Épée ou bouclier', d: 'À droite, l’épée lance la troupe choisie à l’attaque à fond, le bouclier la met en défense. Lève-le juste avant une charge, et les chevaux s’y brisent.', doigt: 'toucher', montre: '#sel .postures', fait: u => u.ecole.geste === 'mode' },
  { quand: 'apres', t: 'À toi de mener', d: '« En avant » lance toute l’armée. Le sablier arrête presque le temps, et le drapeau appelle ta réserve, une seule fois. Montre-toi digne de moi.', montre: '#elan, #force .sab_, #force .res_', suite: 'À moi de jouer' },
];

export const Ecole = {
  // « En avant ! » : chaque troupe marche sur l'adversaire le plus proche, de préférence un qu'elle bat
  enAvant() {
    const j = this.jeu, E = ennemis(j); if (!j.gb || !j.gbP || j.fin || !E.length) return; let L = [...this.sel].filter(b => b.camp && !b.civ && !b.haut && !b.deroute && vit(b)); const tous = !L.length; if (tous) L = soldats(j);
    for (const b of L) { const [x, z] = b.centre(); let m = 1e9, c = null; for (const e of E) { const [u, v] = e.centre(), d = Math.hypot(u - x, v - z) - 16 * j.duel(b, e) + (e.T.geant ? 14 : 0); if (d < m) { m = d; c = e; } } if (c) { b.attaquer(c); j.enMarche([b], c); } }
    this.donne = true; this.son.jouer('cor'); this.son.jouer(L.some(b => b.cav) ? 'ordreCheval' : 'ordre'); this.message(tous ? 'Toute l’armée avance !' : L.length > 1 ? 'Ces troupes avancent !' : `${L[0].nom || L[0].T.nom} : en avant !`, 'or');
  },
  ouvrirEcole() { this.ecole = { i: 0, geste: null, t: 0 }; this.choisir([]); this.poserLecon(); },
  finirEcole() { if (!this.ecole) return; const lent = this.ecole.lent; this.ecole = null; retenir(); $('ecole')?.remove(); $('main_')?.remove(); document.body.classList.remove('ecole'); for (const e of document.querySelectorAll('.montre')) e.classList.remove('montre'); if (lent) this.penser(false); },
  penser(v) { this.pense_ = v; $('force')?.querySelector('.sab_')?.classList.toggle('on', v); },
  poserLecon() {
    const o = this.ecole, l = LECONS[o.i]; o.geste = null; o.t = 0; let E = $('ecole'); if (!E) { E = document.createElement('div'); E.id = 'ecole'; E.className = 'hud parch'; E.setAttribute('role', 'dialog'); E.setAttribute('aria-label', 'Apprendre la bataille'); document.body.append(E); E.onclick = e => { const b = e.target.closest('button'); if (!b) return; this.son.jouer('touche'); b.dataset.e === 'passer' ? this.finirEcole() : this.leconSuivante(); }; }
    E.innerHTML = `<img class="tete" src="portraits/zeus.webp" alt="Zeus"><small>Zeus, leçon ${o.i + 1} sur ${LECONS.length}</small><b>${l.t}</b><p>${l.d}</p><nav><button data-e="passer">Passer</button>${l.suite ? `<button class="or" data-e="suite">${l.suite}</button>` : ''}</nav>`; document.body.classList.add('ecole');
    for (const e of document.querySelectorAll('.montre')) e.classList.remove('montre'); if (l.montre) for (const e of document.querySelectorAll(l.montre)) e.classList.add('montre');
    if (l.doigt === 'viser') this.viser(PLAINE.x, PLAINE.z + (this.jeu.grec ? 12 : -12), 112); // l'ennemi et les nôtres dans la même vue
    if (l.quand === 'apres' && !o.lent) { o.lent = true; this.penser(true); }
  },
  leconSuivante() { const o = this.ecole; if (!o) return; if (++o.i >= LECONS.length) { this.finirEcole(); this.message('À toi de jouer !', 'or'); return; } this.poserLecon(); },
  // appelée à chaque image
  majEcole() {
    const j = this.jeu, pret = j.gb && !j.demo && !this.intro_ && !j.fin; if (!this.ecole) { if (pret && !j.gbP && !j.ecoleVue) { j.ecoleVue = 1; if (!connue() && !this.enChoeur?.()) this.ouvrirEcole(); } return; }
    if (!pret) { if (j.fin || j.demo) this.finirEcole(); return; } const o = this.ecole; let l = LECONS[o.i]; if (l.quand === 'avant' && j.gbP) { o.i = LECONS.findIndex(q => q.quand === 'apres'); this.poserLecon(); l = LECONS[o.i]; }
    if (l.fait?.(this)) { this.son.jouer('ordre'); return this.leconSuivante(); } this.montrerGeste(l);
  },
  // la main : posée sur une vraie troupe, elle refait le geste en boucle
  montrerGeste(l) {
    if (l.montre) for (const e of document.querySelectorAll(l.montre)) if (!e.classList.contains('montre')) e.classList.add('montre'); let M = $('main_'); if (!l.doigt || l.montre && this.sel.size) { M?.remove(); return; } if (!M) { M = document.createElement('div'); M.id = 'main_'; M.innerHTML = '<i></i><svg viewBox="0 0 32 40" aria-hidden="true"><path d="M11 21V6.500a3 3 0 0 1 6 0V16l8.200 1.700a4 4 0 0 1 3.200 4.400l-1 8.400A8 8 0 0 1 19.500 37.500h-3.200a8 8 0 0 1-6.300-3.100l-6.400-8.300a2.700 2.700 0 0 1 4-3.600Z" fill="#fffaf0" stroke="#20120a" stroke-width="2" stroke-linejoin="round"/></svg>'; document.body.append(M); }
    const j = this.jeu, o = this.ecole, t = performance.now() / 1000 % 2.4 / 2.4, V = (b, k = 0, q = 0) => { const [x, z] = b.centre(); return this.ecran(x + k, hauteur(x + k, z + q) + 1, z + q); }, vu = e => e && e[0] > 40 && e[0] < this.W * .76 && e[1] > this.H * .24 && e[1] < this.H * .80, S = [...this.sel].filter(b => b.camp && !b.civ && vit(b)), L = soldats(j).filter(b => !b.T.hero), s = j.grec ? -1 : 1;
    const moi = S[0] && vu(V(S[0])) ? S[0] : L.filter(b => vu(V(b))).sort((a, b) => Math.hypot(a.x - PLAINE.x, a.z - PLAINE.z) - Math.hypot(b.x - PLAINE.x, b.z - PLAINE.z))[0]; let e = null, appui = t > .14 && t < .78;
    if (moi) { if (l.doigt === 'toucher' || !S.length && (l.doigt === 'glisser' || l.doigt === 'fleche' || l.doigt === 'viser')) { e = V(moi); appui = t > .35 && t < .55; } else if (l.doigt === 'glisser') { const k = Math.min(1, Math.max(0, (t - .3) / .4)); e = V(moi, 14 * k * k * (3 - 2 * k), 0); } else if (l.doigt === 'fleche') { const k = Math.min(1, Math.max(0, (t - .25) / .45)), d = k * k * (3 - 2 * k); e = V(moi, 6 * d, 26 * s * d); } else if (l.doigt === 'entourer') { const a = -1.6 + 6.28 * Math.min(1, Math.max(0, (t - .40) / .36)), c = V(moi); e = c && [c[0] + Math.cos(a) * this.W * .13, c[1] + Math.sin(a) * this.H * .11]; } else { const [x, z] = moi.centre(); e = ennemis(j).map(b => [V(b), Math.hypot(b.x - x, b.z - z)]).filter(q => vu(q[0])).sort((a, b) => a[1] - b[1])[0]?.[0]; const o_ = V(moi), k = Math.min(1, Math.max(0, (t - .25) / .45)), d = k * k * (3 - 2 * k); if (e && o_) e = [o_[0] + (e[0] - o_[0]) * d, o_[1] + (e[1] - o_[1]) * d]; } } if (l.doigt === 'carte') { const k = Math.min(1, Math.max(0, (t - .2) / .4)); e = [this.W * (.34 + .20 * k * k * (3 - 2 * k)), this.H * .62]; appui = t > .18 && t < .62; }
    M.hidden = !vu(e) || !!this.mode && this.mode !== 'attente'; if (M.hidden) return; M.style.transform = `translate(${e[0].toFixed(1)}px,${e[1].toFixed(1)}px)`; M.classList.toggle('appui', appui); o.t++;
  },
};
