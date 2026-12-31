// Les grands ouvrages de la forge : pavés, murailles et aqueducs s'embellissent d'un coup, dans toute la cité. Deux degrés : le marbre, puis l'or.
import { hauteur } from './monde.js';
import { uni } from './nature.js';
import { PLANS } from './bati.js';

export const OUVRAGES = {
  pave: { nom: 'Pavés de marbre', noms: ['Pavés de marbre', 'Mosaïques et filets d’or'], roles: ['Toutes les rues en marbre clair : on y marche plus vite, la cité est plus belle', 'Mosaïques sur les places, filets d’or le long des rues'], cout: [{ pierre: 240, fer: 40 }, { pierre: 260, or: 180 }], ouvrage: 1, fini: 'toutes les rues de la cité se transforment.' },
  murs: { nom: 'Murailles de marbre', noms: ['Murailles de marbre', 'Remparts d’apparat'], roles: ['Marbre, pilastres et frise peinte. Murs et tours : dégâts subis -15 %', 'Boucliers d’or, guirlandes et grands vases. Encore -15 %'], cout: [{ pierre: 300, fer: 80 }, { pierre: 320, or: 220 }], ouvrage: 1, fini: 'murs, tours et portes font peau neuve.' },
  aque: { nom: 'Aqueducs de marbre', noms: ['Aqueducs de marbre', 'Aqueducs fleuris d’or'], roles: ['Piles à chapiteaux et arches moulurées : l’eau coule 15 % plus fort', 'Guirlandes, rosaces et palmes d’or. Encore 15 % d’eau'], cout: [{ pierre: 220, fer: 40 }, { pierre: 220, or: 160 }], ouvrage: 1, fini: 'l’eau court sous de nouvelles arches.' },
};
const LOIN = 240, R = Math.random;

export const Ouvrages = {
  /* L'or gagne la cité de proche en proche, depuis la forge. Au chargement d'une partie, tout est déjà en place. */
  suivreOuvrages(dt) {
    const a = this.am; if (!a || !this.donjon) return; const P = uni.pave.value, net = !this.ouv, V = this.ouv ??= { pave: 0, murs: 0, aque: 0, F: [] };
    const f = this.batis.find(b => b.genre === 'forge' && b.camp && b.pret) || this.donjon;
    if (net || V.pave !== (a.pave || 0)) { V.pave = a.pave || 0; P.set(V.pave, f.x, f.z, net ? 1e4 : 0); if (!net) this.son.jouer('pose', f.x, f.z); }
    if (P.w < LOIN) { P.w += dt * 13; if (P.w >= LOIN) P.w = 1e4; else if (R() < dt * 20) { const w = R() * 6.2832, x = P.y + Math.cos(w) * P.w, z = P.z + Math.sin(w) * P.w; if (this.M.dalle(x, z)) this.fx.braise(x, this.M.sol?.(x, z) ?? 3, z, .5); } }
    for (const [k, type] of [['murs', 'rempart'], ['aque', 'aqueduc']]) if (V[k] !== (a[k] || 0)) { V[k] = a[k] || 0; for (const c of this.traces || []) if (c.type === type && (c.nv || 0) !== V[k]) { if (net) this.parer_(c, V[k]); else V.F.push([c, V[k], Math.hypot(c.pas[0].x - f.x, c.pas[0].z - f.z)]); } V.F.sort((p, q) => p[2] - q[2]); V.t = .3; }
    if (V.F.length && (V.t -= dt) <= 0) { V.t = .55; const [c, n] = V.F.shift(); if (this.traces.includes(c)) { this.parer_(c, n); const L = c.pas.filter(s => s.pret && !s.mort); for (let i = 0; i < 70; i++) { const s = L[R() * L.length | 0]; if (s) this.fx.braise(s.a[0] + (s.b[0] - s.a[0]) * R(), s.y + 1 + R() * 4.5, s.a[1] + (s.b[1] - s.a[1]) * R(), .7); } for (let i = 0; i < Math.min(9, L.length); i++) { const s = L[Math.floor((i + .5) * L.length / Math.min(9, L.length))]; this.fx.etoiles?.lancer(s.x, s.y ?? hauteur(s.x, s.z), s.z, 3.4, 7, .55); } if (L[0]) this.son.jouer('eclat', L[0].x, L[0].z); } }
  },
  // une enceinte entière change d'habit : ses pans, ses tours, ses portes
  parer_(c, n) {
    c.nv = n; c.sale = true; if (c.type !== 'rempart') return;
    for (const b of this.batis) { const tour = b.tourDe === c && b.arme !== 'apparat', porte = b.genre === 'porte' && b.trace === c; if (!tour && !porte || !b.mesh || b.mort) continue; const g = porte ? 'portePierre' : b.genre + '_p'; this.habiller_(b.mesh, g, n, b.pret !== false && (b.avance ?? 1) >= 1); }
  },
  habiller_(m, g, n, fixe) { const G = this.geos[g + (n || '')] ??= PLANS[g](n).geo(); if (m.geometry === G) return; if (fixe) this.M.detacher(m); m.geometry = G; if (fixe) this.M.fixer(m); },
  // la solidité des murs parés, le débit des beaux aqueducs, le pas plus vif sur le marbre
  parades() { const a = this.am; return (a.pave || 0) + (a.murs || 0) + (a.aque || 0); },
};
