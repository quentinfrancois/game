// La première bataille s'apprend en jouant, et c'est Zeus qui l'enseigne : une consigne à la fois, le geste montré sur le terrain, et l'on n'avance qu'une fois le geste fait.
import { hauteur } from './monde.js';
import { PLAINE } from './grandebataille.js';

const CLE = 'kleos-ecole', $ = id => document.getElementById(id), vit = b => !b.mort && b.membres.length > 0;
const connue = () => { try { return localStorage.getItem(CLE) === '3'; } catch { return false; } }, retenir = () => { try { localStorage.setItem(CLE, '3'); } catch { } };
const soldats = j => j.bats.filter(b => b.camp && !b.civ && !b.decor && !b.haut && !b.deroute && vit(b)), ennemis = j => j.bats.filter(b => !b.camp && !b.haut && !b.decor && !b.deroute && !b.T.creature && vit(b));

// quand : 'avant' ou 'apres' le signal ; fait : le geste est accompli ; doigt : ce que la main montre
const LECONS = [
  { quand: 'avant', t: 'Choisis une troupe', d: 'Je suis Zeus, et je veille sur toi. Nous allons apprendre ensemble, sans nous presser. Touche une de tes troupes : elle se met à tes ordres.', doigt: 'toucher', fait: u => [...u.sel].some(b => b.camp && !b.civ), bravo: 'Très bien. Ces hommes te suivront partout.' },
  { quand: 'avant', t: 'Place-la', d: 'Pose le doigt sur elle, et fais-la glisser. Prends ton temps : l’ennemi ne bougera pas avant ton signal.', doigt: 'glisser', fait: u => u.ecole.geste === 'place', bravo: 'Parfait. Une bonne place vaut cent hommes.' },
  { quand: 'avant', t: 'Regarde autour de toi', d: 'Glisse un doigt sur le terrain : la vue se déplace, tes hommes ne bougent pas. Écarte deux doigts pour t’approcher.', doigt: 'carte', fait: u => u.ecole.geste === 'carte', bravo: 'Voilà. Tu vois la plaine comme je la vois.' },
  { quand: 'avant', t: 'Qui bat qui', d: 'Un secret, rien que pour toi : les lances battent les cavaliers, les cavaliers les archers, les archers les épées, et les épées les lances.', montre: '#tactique .qui', suite: 'Compris' },
  { quand: 'avant', t: 'Lance la bataille', d: 'Respire. Quand tu voudras, touche « Donner le signal » : ils marcheront vers toi, et je serai là.', montre: '#force .signal', fait: u => u.jeu.gbP },
  { quand: 'apres', t: 'Trace sa route', d: 'Je ralentis le temps pour toi. Pose le doigt sur une troupe, et glisse jusqu’où elle doit aller.', doigt: 'fleche', fait: u => u.ecole.geste === 0 || u.ecole.geste === 5, bravo: 'Bien ! Elle y va.' },
  { quand: 'apres', t: 'Attaque', d: 'Glisse de ta troupe jusque sur un ennemi : elle charge, et son premier choc est terrible. Si la flèche est rouge, choisis plutôt un autre ennemi.', doigt: 'viser', fait: u => u.ecole.geste === 5, bravo: 'Quelle charge ! Tu as l’œil.' },
  { quand: 'apres', t: 'Protège les tiens', d: 'Glisse d’une troupe jusque sur une autre des tiennes. La flèche devient bleue : elle l’entoure, boucliers levés, et la suit partout.', doigt: 'proteger', fait: u => u.ecole.geste === 'protege', bravo: 'Beau geste. Ils ne l’oublieront pas.' },
  { quand: 'apres', t: 'Appelle ses semblables', d: 'Touche deux fois de suite une troupe : toutes celles du même type, à l’écran, se joignent à elle.', doigt: 'doubler', fait: u => u.ecole.geste === 'semblables', bravo: 'Les voilà réunies, et toutes à toi.' },
  { quand: 'apres', t: 'Ensemble', d: 'Touche le sol pour tout relâcher. Laisse ensuite le doigt appuyé dessus, et entoure plusieurs troupes : elles partiront ensemble.', doigt: 'entourer', fait: u => u.ecole.geste === 'entoure', bravo: 'C’est ça. Une seule armée, une seule volonté.' },
  { quand: 'apres', t: 'Replie-toi', d: 'Une troupe souffre ? Glisse hors d’elle, puis reviens sur elle : elle recule, serre les rangs, et les coups ricochent sur le bronze.', doigt: 'replier', fait: u => u.ecole.geste === 'replie', bravo: 'Savoir reculer, c’est déjà savoir gagner.' },
  { quand: 'apres', t: 'À toi de mener', d: 'Tu sais tout ce qu’il faut. Le sablier arrête presque le temps, et le drapeau appelle ta réserve, une seule fois. Je suis fier de toi.', montre: '#bataille .sab_, #bataille .res_', suite: 'À moi de jouer' },
];

export const Ecole = {
  ouvrirEcole() { this.ecole = { i: 0, geste: null, t: 0 }; this.choisir([]); this.poserLecon(); },
  finirEcole() { if (!this.ecole) return; const lent = this.ecole.lent; this.ecole = null; retenir(); $('ecole')?.remove(); $('main_')?.remove(); document.body.classList.remove('ecole'); for (const e of document.querySelectorAll('.montre')) e.classList.remove('montre'); if (lent) this.penser(false); },
  penser(v) { this.pense_ = v; $('bataille')?.querySelector('.sab_')?.classList.toggle('on', v); },
  poserLecon() {
    const o = this.ecole, l = LECONS[o.i]; o.geste = null; o.t = 0; o.bravo = 0; let E = $('ecole'); if (!E) { E = document.createElement('div'); E.id = 'ecole'; E.className = 'hud parch'; E.setAttribute('role', 'dialog'); E.setAttribute('aria-label', 'Apprendre la bataille'); $('gauche').prepend(E); E.onclick = e => { const b = e.target.closest('button'); if (!b) return; this.son.jouer('touche'); b.dataset.e === 'passer' ? this.finirEcole() : this.leconSuivante(); }; }
    E.innerHTML = `<img class="tete" src="portraits/zeus.webp" alt="Zeus"><small>Zeus, leçon ${o.i + 1} sur ${LECONS.length}</small><b>${l.t}</b><p>${l.d.replace(/ (?=[:;!?»])/g, '\u00a0')}</p><nav><button data-e="passer">Passer</button>${l.suite ? `<button class="or" data-e="suite">${l.suite}</button>` : ''}</nav>`; document.body.classList.add('ecole');
    for (const e of document.querySelectorAll('.montre')) e.classList.remove('montre'); if (l.montre) for (const e of document.querySelectorAll(l.montre)) e.classList.add('montre');
    if (l.doigt === 'viser') this.viser(PLAINE.x, PLAINE.z + (this.jeu.grec ? 12 : -12), 112); // l'ennemi et les nôtres dans la même vue
    if (l.quand === 'apres' && !o.lent) { o.lent = true; this.penser(true); }
  },
  leconSuivante() { const o = this.ecole; if (!o) return; if (++o.i >= LECONS.length) { this.finirEcole(); this.message('À toi de jouer !', 'or'); return; } this.poserLecon(); },
  // appelée à chaque image
  majEcole() {
    const j = this.jeu, pret = j.gb && !j.demo && !this.intro_ && !j.fin; if (!this.ecole) { if (pret && !j.gbP && !j.ecoleVue) { j.ecoleVue = 1; if (!connue() && !this.enChoeur?.()) this.ouvrirEcole(); } return; }
    if (!pret) { if (j.fin || j.demo) this.finirEcole(); return; } const o = this.ecole; let l = LECONS[o.i]; if (o.bravo) { if (performance.now() > o.bravo) this.leconSuivante(); return; } if (l.quand === 'avant' && j.gbP) { o.i = LECONS.findIndex(q => q.quand === 'apres'); this.poserLecon(); l = LECONS[o.i]; }
    if (l.fait?.(this)) { if (!l.bravo) { this.son.jouer('ordre'); return this.leconSuivante(); } return this.reussirEcole_(l); } this.montrerGeste(l);
  },
  // le geste est bon : Zeus le dit, une couronne de laurier le montre, et la leçon suivante attend qu'on l'ait lu
  reussirEcole_(l) { const o = this.ecole, E = $('ecole'); this.styleG_(); this.son.jouer('pret'); navigator.vibrate?.([14, 60, 22]); this.laurier_('Bien joué !', true); if (E) E.querySelector('p').textContent = l.bravo.replace(/ (?=[:;!?»])/g, '\u00a0'); $('main_')?.remove(); o.bravo = performance.now() + 2300; },
  // la main : posée sur une vraie troupe, elle refait le geste en boucle
  montrerGeste(l) {
    if (l.montre) for (const e of document.querySelectorAll(l.montre)) if (!e.classList.contains('montre')) e.classList.add('montre'); let M = $('main_'); if (!l.doigt || l.montre && this.sel.size) { M?.remove(); return; } if (!M) { M = document.createElement('div'); M.id = 'main_'; M.innerHTML = '<i></i><svg viewBox="0 0 32 40" aria-hidden="true"><path d="M11 21V6.500a3 3 0 0 1 6 0V16l8.200 1.700a4 4 0 0 1 3.200 4.400l-1 8.400A8 8 0 0 1 19.500 37.500h-3.200a8 8 0 0 1-6.300-3.100l-6.400-8.300a2.700 2.700 0 0 1 4-3.600Z" fill="#fffaf0" stroke="#20120a" stroke-width="2" stroke-linejoin="round"/></svg>'; document.body.append(M); }
    const j = this.jeu, o = this.ecole, t = performance.now() / 1000 % 2.4 / 2.4, V = (b, k = 0, q = 0) => { const [x, z] = b.centre(); return this.ecran(x + k, hauteur(x + k, z + q) + 1, z + q); }, vu = e => e && e[0] > 40 && e[0] < this.W * .76 && e[1] > this.H * .24 && e[1] < this.H * .80, S = [...this.sel].filter(b => b.camp && !b.civ && vit(b)), L = soldats(j).filter(b => !b.T.hero), s = j.grec ? -1 : 1;
    const moi = S[0] && vu(V(S[0])) ? S[0] : L.filter(b => vu(V(b))).sort((a, b) => Math.hypot(a.x - PLAINE.x, a.z - PLAINE.z) - Math.hypot(b.x - PLAINE.x, b.z - PLAINE.z))[0]; let e = null, appui = t > .14 && t < .78;
    if (moi) { if (l.doigt === 'toucher' || !S.length && ['glisser', 'fleche', 'viser', 'proteger', 'replier'].includes(l.doigt)) { e = V(moi); appui = t > .35 && t < .55; } else if (l.doigt === 'doubler') { e = V(moi); appui = t > .30 && t < .38 || t > .46 && t < .54; } else if (l.doigt === 'glisser') { const k = Math.min(1, Math.max(0, (t - .3) / .4)); e = V(moi, 14 * k * k * (3 - 2 * k), 0); } else if (l.doigt === 'fleche') { const k = Math.min(1, Math.max(0, (t - .25) / .45)), d = k * k * (3 - 2 * k); e = V(moi, 6 * d, 26 * s * d); } else if (l.doigt === 'replier') { const k = Math.min(1, Math.max(0, (t - .22) / .5)), d = Math.sin(k * Math.PI); e = V(moi, 9 * Math.sin(k * 6.283), 20 * s * d); } else if (l.doigt === 'entourer') { const a = -1.6 + 6.28 * Math.min(1, Math.max(0, (t - .40) / .36)), c = V(moi); e = c && [c[0] + Math.cos(a) * this.W * .13, c[1] + Math.sin(a) * this.H * .11]; } else { const [x, z] = moi.centre(); e = (l.doigt === 'proteger' ? L.filter(b => b !== moi) : ennemis(j)).map(b => [V(b), Math.hypot(b.x - x, b.z - z)]).filter(q => vu(q[0])).sort((a, b) => a[1] - b[1])[0]?.[0]; const o_ = V(moi), k = Math.min(1, Math.max(0, (t - .25) / .45)), d = k * k * (3 - 2 * k); if (e && o_) e = [o_[0] + (e[0] - o_[0]) * d, o_[1] + (e[1] - o_[1]) * d]; } } if (l.doigt === 'carte') { const k = Math.min(1, Math.max(0, (t - .2) / .4)); e = [this.W * (.34 + .20 * k * k * (3 - 2 * k)), this.H * .62]; appui = t > .18 && t < .62; }
    M.hidden = !vu(e) || !!this.mode && this.mode !== 'attente'; if (M.hidden) return; M.style.transform = `translate(${e[0].toFixed(1)}px,${e[1].toFixed(1)}px)`; M.classList.toggle('appui', appui); o.t++;
  },
};
