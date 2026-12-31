// Pilonner un point : archers, scorpions et jarres de feu tirent sur l'endroit montré, jusqu'à nouvel ordre.
import { hauteur } from './monde.js';
import { HTOUR } from './reseau.js';

const R = Math.random, S = Math.sin, C = Math.cos, TAU = 6.28319, $ = id => document.getElementById(id);
export const RAYON = 5.2;
// portée et distance minimale de chaque engin
export const TIR = { guet: [40, 0], scorpion: [52, 0], feu: [30, 0] }; // les catapultes, elles, se visent au doigt (catapultes.js)
const engins = b => b?.genre === 'fort' ? (b.armes || []).filter(a => TIR[a.arme]) : b?.arme && TIR[b.arme] ? [b] : [];
const dans = r => { const a = R() * TAU, l = Math.sqrt(R()) * r; return [S(a) * l, C(a) * l]; };

export const Pilonnage = {
  /* ----- les troupes ----- */
  // un point du sol tient lieu de cible : on s'en approche à portée, puis on tire sans relâche
  pilonner(L, x, z) {
    let n = 0; for (const b of L || []) { if (!b || b.mort || b.T.famille !== 'arc') continue; const c = { genre: 'point', pilon: true, x, z, r: 0, h: 0, pv: 1, max: 1, mort: false, camp: b.camp ? 0 : 1 }; if (b.haut && b.ordre === 'rempart') b.voulu = b.cible = c; else { b.attaquer(c); b.poste = [b.x, b.z]; } for (const a of b.membres) a.chx = R() * .5; n++; } return n;
  },
  cesserFeu(L) { for (const b of L || []) if (b && b.cible?.pilon) { b.cible = b.voulu = null; if (b.ordre !== 'rempart') { b.ordre = 'garder'; b.route = []; b.poste = [b.x, b.z]; } } },
  tirerPoint(a, c) {
    const feu = a.bat?.fougue > 0 ? 2 : false, [u, v] = dans(RAYON), x = c.x + u, z = c.z + v, y = Math.max(0, hauteur(x, z)), d = Math.hypot(x - a.x, z - a.z), T = .55 + d / 30, deg = a.T.deg, camp = a.camp; this.son.jouer('arc', a.x, a.z);
    this.fx.fleche([a.x + S(a.cap) * .7, a.y + 1.5, a.z + C(a.cap) * .7], [x, y + .25, z], T, feu, () => { let m = null, q = 1.5 * 1.5; this.autour(x, z, 2.2, (e, l) => { const k = e.bat?.cav ? l * .45 : e.T.geant ? l * .3 : l; if (k < q && e.etat === 'vif') { q = k; m = e; } }); if (m) { this.blesser(m, deg * (m.camp === camp ? .7 : 1.35), a, S(a.cap) * 1.2, C(a.cap) * 1.2); if (m.camp && camp) this.ami(m); } else if (R() < .4) this.fx.poussiere(x, y, z, 0, 0, .45); if (feu === 2) this.embraser(x, z); });
  },
  /* ----- les engins ----- */
  pilonnerTour(b, x, z) { const E = engins(b); for (const a of E) a.pilon = [x, z]; if (E.length) this.dire('ping', [x, z]); return E.filter(a => this.aPortee(a, x, z)).length; },
  cesserTour(b) { for (const a of engins(b)) a.pilon = null; },
  aPortee(a, x, z) { const d = Math.hypot(a.x - x, a.z - z), [m, n] = TIR[a.arme] || [0, 0]; return d < m && d > n; },
  // la cible d'un engin qui pilonne : le point demandé, avec un peu de dispersion
  viserPilon(a) { if (!a.pilon || !this.aPortee(a, ...a.pilon)) return null; const [u, v] = dans(a.arme === 'scorpion' ? 1.8 : a.arme === 'guet' ? 3.6 : 3.0), x = a.pilon[0] + u, z = a.pilon[1] + v; return { x, z, y: hauteur(x, z), vx: 0, vz: 0, sol: true, bat: { cav: false }, T: {}, etat: 'vif' }; },
};

/* ---------- à l'écran ---------- */
export const ICONE = '<path d="M12 14.500a5 5 0 1 0 0 .01Z" opacity="0"/><path d="M4.200 1.500l1.900 0 0 8.300 2.300 0-3.250 4.700L1.900 9.800l2.300 0ZM11.050 0l1.900 0 0 10.300 2.300 0L12 15 8.750 10.300l2.300 0ZM17.900 1.500l1.900 0 0 8.300 2.300 0-3.250 4.700-3.250-4.700 2.300 0Z"/><path d="M12 17.200c5.200 0 9.400 1.300 9.400 3s-4.200 3-9.400 3-9.400-1.300-9.400-3 4.200-3 9.400-3Zm0 1.700c-3.700 0-6.600.6-6.600 1.300s2.900 1.300 6.600 1.300 6.600-.6 6.600-1.300-2.900-1.300-6.600-1.300Z" fill-rule="evenodd"/>';
const BRAISE = [1.0, .46, .16], IVOIRE = [1.0, .90, .66];
export const VuePilon = {
  tireurs_() { return [...this.sel].filter(b => !b.mort && b.T.famille === 'arc'); },
  boutonPilon(L) { if (!L.some(b => b.T.famille === 'arc')) return ''; const oui = L.some(b => b.cible?.pilon), on = !!this.pilon_; return `<button id="pilon" class="${on ? 'on' : ''}" aria-label="${oui && !on ? 'Cesser le tir' : 'Pilonner un point'}" title="${oui && !on ? 'Cesser le tir' : 'Pilonner un point'}">${this.ico(oui && !on ? 'croix' : 'pilonner')}<span>${oui && !on ? 'Cesser' : 'Pilonner'}</span></button>`; },
  toucherPilon() { const L = this.tireurs_(); if (this.pilon_) return this.finPilon(); if (L.some(b => b.cible?.pilon)) { this.jeu.cesserFeu(L); this.son.jouer('ordre'); return this.dessinerSel(); } this.debutPilon({ L }); },
  debutPilon(o) { this.fermerMenu(); this.pilon_ = o; this.son.jouer('choix'); this.message('Touche l’endroit à pilonner.', 'or'); document.body.classList.add('pilonne'); if (o.L) this.dessinerSel(); else if (this.sel.size) this.choisir([]); if (o.b) this.cam.td = Math.max(this.cam.td, 74); },
  finPilon() { this.pilon_ = null; document.body.classList.remove('pilonne'); this.dessinerSel(); },
  // le doigt posé montre la zone ; on la fait glisser, on lâche pour tirer
  posePilon(px, py, fin) {
    const o = this.pilon_, j = this.jeu; if (!o) return; const [x, z] = this.sol(px, py); o.x = x; o.z = z; if (!fin) return; if (o.b) { const n = j.pilonnerTour(o.b, x, z); if (!n) { j.cesserTour(o.b); this.son.jouer('non'); o.x = undefined; return this.message('Trop loin ou trop près. Vise dans le cercle.', 'rouge'); } this.son.jouer('ordre'); this.message('Feu sur ce point !', 'or'); } else { const L = o.L.filter(b => !b.mort), loin = L.filter(b => b.haut && Math.hypot(b.x - x, b.z - z) > j.portee(b) + 6); if (loin.length === L.length && L.length) { this.son.jouer('non'); o.x = undefined; return this.message('Du haut du mur, leurs flèches ne vont pas si loin.', 'rouge'); } if (!j.pilonner(L, x, z)) return this.finPilon(); this.son.jouer('ordre'); this.voix?.(L[0]); }
    this.fx.onde(x, z, RAYON, [1, .42, .14], .8); this.finPilon();
  },
  lignePilon(j, b, ligne) { if (!b.pret || !engins(b).length) return ''; return engins(b).some(a => a.pilon) ? ligne('croix', 'Cesser de pilonner', 'Tir libre sur tout ennemi à portée', null, 'pilon:fin', '') : ligne('pilonner', 'Pilonner un point', 'Tir continu sur l’endroit que tu montres', null, 'pilon', ''); },
  clePilon(b) { return engins(b).some(a => a.pilon) ? 'P1' : 'P0'; },
  agirPilon(a, b) { if (a === 'pilon') this.debutPilon({ b }); else { this.jeu.cesserTour(b); this.son.jouer('ordre'); this.cleMenu = ''; this.peindreMenu(); } },
  // zones au sol : la portée pendant qu'on vise, le cercle de braise là où ça tombe
  zonesPilon(Z, w) {
    const j = this.jeu, o = this.pilon_, vu = new Set(), zone = (x, z, al) => { const k = Math.round(x) + ',' + Math.round(z); if (vu.has(k)) return; vu.add(k); Z.cercle(x, z, RAYON, w * .85, BRAISE, al, RAYON - w * 1.2); Z.cercle(x, z, RAYON * .46, w * .55, BRAISE, al * .75, RAYON * .4); };
    if (o) { if (o.L) o.L = o.L.filter(b => !b.mort && this.sel.has(b)); if (o.L && !o.L.length || o.b?.mort) return this.finPilon(); if (o.b) { let R_ = 0, m = 0; for (const a of engins(o.b)) { const t = TIR[a.arme]; if (t[0] > R_) { R_ = t[0]; m = t[1]; } } Z.cercle(o.b.x, o.b.z, R_, w * .8, IVOIRE, .8, .1, 3.2); if (m) Z.cercle(o.b.x, o.b.z, m, w * .6, IVOIRE, .5, .1, 2.2); } else for (const b of o.L.slice(0, 6)) { const [x, z] = b.centre(); Z.cercle(x, z, j.portee(b), w * .7, IVOIRE, .6, .1, 3.2); } if (o.x !== undefined) zone(o.x, o.z, 1); }
    for (const b of this.sel) if (b.cible?.pilon) zone(b.cible.x, b.cible.z, .85); const m = this.menu; if (m) for (const a of engins(m)) if (a.pilon) zone(...a.pilon, .85);
  },
};
void $;
