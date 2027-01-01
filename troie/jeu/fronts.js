// Les fronts : une troupe à pied est un bloc solide. Deux blocs ne se traversent pas, un seul adversaire tient chaque côté, et l'on s'use rang après rang.
import { bloque } from './monde.js';

const S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v, ecart = (a, b) => Math.atan2(S(a - b), C(a - b)), QUART = Math.PI / 2;
// la distance entre deux premiers rangs, selon la longueur des armes
const garde = (b, c) => borne(Math.min(b.T.portee, c.T.portee) * .85, 1.35, 2.1);
// ce que pèse une troupe dans la poussée
const masse = b => b.membres.length * (b.serre ? 2.6 : 1) * (b.fougue > 0 ? 1.7 : 1);
// deux rectangles : la distance qui les sépare (négative s'ils se mordent) et l'axe pour les écarter
const X_ = [0, 0, 0];
function separation(p, q) {
  const dx = q.x - p.x, dz = q.z - p.z; let m = -1e9; for (let i = 0; i < 4; i++) { const o = i < 2 ? p : q, ux = i & 1 ? o.c : o.s, uz = i & 1 ? -o.s : o.c, d = dx * ux + dz * uz, r = p.hp * Math.abs(ux * p.s + uz * p.c) + p.hl * Math.abs(ux * p.c - uz * p.s) + q.hp * Math.abs(ux * q.s + uz * q.c) + q.hl * Math.abs(ux * q.c - uz * q.s), e = Math.abs(d) - r; if (e > m) { m = e; const k = d < 0 ? -1 : 1; X_[0] = ux * k; X_[1] = uz * k; } } X_[2] = m; return X_;
}

export const Fronts = {
  estBloc(b) { return !b.cav && !b.civ && b.membres.length > 5 && !b.T.geant && !b.T.creature && !b.haut && !b.main && !b.deroute && !b.commando && !b.cerne && !(b.peur > 0) && b.ordre !== 'rempart' && b.ordre !== 'defile'; },
  // le rectangle d'une troupe : son cadre quand elle est posée, ses hommes quand elle marche
  mesurer_(p) {
    const b = p.b, s = p.s = S(b.cap), c = p.c = C(b.cap); if (!b.marche) { const h = b.prof / 2; if (b.T.famille === 'arc' && b.cible && b.ordre !== 'aller') { /* ils se sont arrêtés pour tirer : la troupe est là où sont ses hommes, sinon l'ennemi s'arrête devant une place vide */ const x = p.x + s * h, z = p.z + c * h; if (Math.hypot(x - b.x, z - b.z) > 1.6 && !bloque(x, z)) { b.x = x; b.z = z; } } p.hp = h; p.hl = (Math.min(b.col, b.membres.length) - 1) * b.ecart / 2; p.x = b.x - s * h; p.z = b.z - c * h; this.elargir_(p); return; }
    let u = 0, v = 0; for (const a of b.membres) { const dx = a.x - p.x, dz = a.z - p.z; u += (dx * s + dz * c) ** 2; v += (dx * c - dz * s) ** 2; } const n = b.membres.length; p.hp = Math.sqrt(3 * u / n); p.hl = Math.sqrt(3 * v / n); this.elargir_(p);
  },
  // des amis font cercle autour d'elle : son bloc compte aussi leurs boucliers ; quand elle attaque, l'avant reste libre
  elargir_(p) { const l = this.largeur_(p.b); p.av = l; if (!l) return; p.hl += l; if (p.b.anneau_.ouvert) { p.av = 0; p.hp += l / 2; p.x -= p.s * l / 2; p.z -= p.c * l / 2; } else p.hp += l; },
  /* ----- à chaque instant : les blocs qui se touchent s'arrêtent, s'écartent et se poussent ----- */
  tenirFronts(L, dt) {
    const B = this.blocs_ ??= []; B.length = 0; for (const p of L) if (this.estBloc(p.b)) { this.mesurer_(p); B.push(p); }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const p = B[i], q = B[j], a = p.b, b = q.b, R = p.hl + p.hp + q.hl + q.hp + 3; if (Math.abs(p.x - q.x) > R || Math.abs(p.z - q.z) > R) continue; const [nx, nz, e] = separation(p, q), ami = a.camp === b.camp;
      if (!ami && e < 3.2) { if (a.ordre !== 'aller') a.presse_ = this.t + .3; if (b.ordre !== 'aller') b.presse_ = this.t + .3; }
      const G = ami ? 1.5 : garde(a, b) * .86; if (!ami && e < G + .9) { if (a.marche && S(a.cap) * nx + C(a.cap) * nz > .3) this.heurter_(a, b); if (b.marche && S(b.cap) * -nx + C(b.cap) * -nz > .3) this.heurter_(b, a); }
      if (e >= G || a.marche || b.marche || ami && !a.melee && !b.melee) continue; let w = masse(b) / (masse(a) + masse(b)); if (ami) { const u = a.contact_ > this.t, v = b.contact_ > this.t; if (u !== v) w = u ? 0 : 1; } const l = Math.min(G - e, (ami ? 1 : 1.2 + (G - e) * 1.6) * dt); this.glisser_(a, -nx * l * w, -nz * l * w); this.glisser_(b, nx * l * (1 - w), nz * l * (1 - w));
    }
    // la plus lourde des deux gagne du terrain, pas à pas
    for (const p of B) { const a = p.b, b = a.cible; if (!b?.membres || b.cible !== a || a.id > b.id || !(a.contact_ > this.t && b.contact_ > this.t)) continue; const u = masse(a), v = masse(b), f = borne((u - v) / (u + v) * 1.3, -.42, .42) * dt; if (Math.abs(f) < .04 * dt) continue; const s = S(a.cap) * f, c = C(a.cap) * f; if (this.glisser_(f > 0 ? b : a, s, c)) this.glisser_(f > 0 ? a : b, s, c); }
  },
  glisser_(b, x, z) { if (bloque(b.x + x, b.z + z)) return false; b.x += x; b.z += z; if (b.esp) { b.esp.x += x; b.esp.z += z; } return true; },
  // en travers du chemin, un ennemi : on s'arrête et l'on se bat, la suite attendra
  heurter_(b, e) {
    if (b.cible === e || b.contact_ > this.t || this.t < (b.passeT_ || 0)) return; if (b.ordre === 'aller') b.reprend = { p: b.poste.slice(), cap: b.capFin }; else if (b.ordre === 'attaquer' && b.cible) b.reprend = { c: b.cible }; b.gr = null; b.puis = null; if (b.ordre === 'aller') b.ordre = 'attaquer'; b.cible = e; b.passe = null; b.route = []; b.suivi = 0; b.recaler(); b.marche = false; b.ranger(b.cap); b.x += S(b.cap) * b.prof / 2; b.z += C(b.cap) * b.prof / 2;
  },
  // l'adversaire est tombé : on reprend l'ordre interrompu
  reprendre_(b) { const r = b.reprend; b.reprend = null; if (!r) return false; if (r.p) { const g = b.garde; b.aller(r.p[0], r.p[1], r.cap); b.garde = g; return true; } if (r.c && !r.c.mort && r.c.membres?.length) { b.attaquer(r.c); return true; } return false; },

  /* ----- les quatre côtés : devant, à droite, derrière, à gauche ; une seule troupe sur chacun ----- */
  tient_(q, c) { return q && !q.mort && q.membres.length > 0 && q.cible === c && !q.deroute && q.ordre !== 'aller'; },
  coteDe_(b, c) {
    const L = c.cotes_ ??= [null, null, null, null]; for (let k = 0; k < 4; k++) if (L[k] && !this.tient_(L[k], c)) L[k] = null; const i = L.indexOf(b); if (i >= 0 && (b.contact_ > this.t || b.coT > this.t)) return i; if (i < 0 && b.coT > this.t && b.coN === c) return -1; b.coT = this.t + .5 + (b.id % 7) * .03; b.coN = c;
    const p = b.esp, q = c.esp, w = Math.atan2(p.x - q.x, p.z - q.z); if (i >= 0) L[i] = null; if (!L[0] && this.faceA_(b, c) && this.accessible_(b, c, w)) { L[0] = b; return 0; }
    const O = [0, 1, 2, 3].map(k => [Math.abs(ecart(w, c.cap + k * QUART)), k]).sort((u, v) => u[0] - v[0]); for (const [, k] of O) if (!L[k] && this.accessible_(b, c, c.cap + k * QUART)) { L[k] = b; return k; } return -1;
  },
  // les deux troupes se cherchent et rien ne les a encore fixées : elles se feront face
  faceA_(b, c) { return (c.cible === b || !c.cible || !c.melee) && !(c.contact_ > this.t && c.cible !== b); },
  // la place que b occuperait de ce côté est-elle dégagée ?
  accessible_(b, c, w) {
    const q = c.esp, p = b.esp, s = S(w), k = C(w), ext = q.hp * Math.abs(s * q.s + k * q.c) + q.hl * Math.abs(s * q.c - k * q.s) + garde(b, c), h = b.prof / 2, P = this.essai_ ??= { x: 0, z: 0, s: 0, c: 0, hl: 0, hp: 0 }; P.s = s; P.c = k; P.hp = h; P.hl = (Math.min(b.colMax, b.membres.length) - 1) * b.ecart / 2; P.x = q.x + s * (ext + h); P.z = q.z + k * (ext + h); if (bloque(q.x + s * ext, q.z + k * ext) || bloque(P.x, P.z)) return false;
    for (const o of this.blocs_ || []) { if (o === p || o === q || o.b.marche && o.b.camp === b.camp) continue; if (Math.abs(o.x - P.x) > 26 || Math.abs(o.z - P.z) > 26) continue; if (separation(P, o)[2] < -1.6) return false; } return true;
  },
  coteLibre(b, c) { if (!c.membres || !this.estBloc(b) || !this.estBloc(c) || !b.esp?.hl || !c.esp?.hl) return true; const L = c.cotes_; if (L?.includes(b)) return true; const p = b.esp, q = c.esp, w = Math.atan2(p.x - q.x, p.z - q.z); for (let k = 0; k < 4; k++) if (!(L && this.tient_(L[k], c)) && this.accessible_(b, c, c.cap + k * QUART)) return true; return !(L && this.tient_(L[0], c)) && this.accessible_(b, c, w); },
  // la troupe pivote d'un bloc : chacun prend la place la plus proche, personne ne se croise
  pivoter_(b, cap) {
    const [x, z] = b.centre(); b.cap = cap; b.ranger(cap); const h = b.prof / 2, u = x + S(cap) * h, v = z + C(cap) * h; if (!bloque(u, v)) { b.x = u; b.z = v; } else { b.x = x; b.z = z; } b.trace = []; if (b.esp) this.mesurer_(b.esp); const L = b.cotes_; if (!L) return; const Q = L.filter(q => q && this.tient_(q, b)); L.fill(null); for (const q of Q) { const [m, n] = q.centre(), k = (Math.round(ecart(Math.atan2(m - x, n - z), cap) / QUART) + 4) % 4; if (!L[k]) L[k] = q; }
  },
  /* ----- aller au contact et y rester : le premier rang sur la ligne, les autres derrière ----- */
  // une troupe à pied ne court pas après des chevaux : elle fait front et les attend
  attendreChevaux_(b, c, dt) {
    const [x, z] = c.centre(), p = b.esp, d = Math.hypot(x - p.x, z - p.z); if (d > (b.ordre === 'attaquer' ? 17 : 34)) return false; b.guetC_ = b.ordre === 'assaut' && !(c.v > 1.5) ? (b.guetC_ || 0) + dt : 0; /* des cavaliers arrêtés ne viendront pas : au bout de quelques secondes, l'assaillant marche sur eux, sinon les deux se regardent sans fin */ if (d > 5 && (b.guetC_ > 4 || this.enProie_(b, c))) { b.melee = d < 9; b.suivi = (b.suivi || 0) - dt; if (b.suivi <= 0) this.suivre(b, c, x, z, d); return true; } const e = ecart(Math.atan2(x - p.x, z - p.z), b.cap); b.melee = d < 14; if (b.marche || b.route.length) { b.route = []; b.marche = false; b.recaler(); this.pivoter_(b, b.cap); } if (Math.abs(e) > 1.1 && !(b.pivT > this.t) && d < 24) { b.pivT = this.t + 1.8; this.pivoter_(b, b.cap + e); } else b.cap += borne(e, -.8 * dt, .8 * dt); return true;
  },
  // la charge : on traverse d'un trait, on ressort loin derrière, on se reforme, puis on revient
  charger_(b, c, dt) {
    const [x, z] = c.centre(), d = Math.hypot(x - b.x, z - b.z) || 1; if (b.refT > 0) { b.refT -= dt; if (b.v < 2.2 && !b.refV) { b.refV = 1; const [u, v] = b.centre(); this.volter(b, Math.atan2(x - u, z - v), u, v); } if (b.refT > 0) return null; b.passe = null; }
    b.passeT = (b.passeT || 0) - dt; if (b.passe && Math.hypot(b.passe[0] - b.x, b.passe[1] - b.z) < 5) { b.passe = null; b.refT = 2.6; b.refV = 0; return null; }
    if (!b.passe || b.passeT <= 0) { const ux = (x - b.x) / d, uz = (z - b.z) / d; b.passe = [x + ux * 23, z + uz * 23]; for (let l = 23; l > 6 && bloque(...b.passe); l -= 3) b.passe = [x + ux * l, z + uz * l]; b.passeT = 3 + d / 9; } return b.passe;
  },
  frontal_(b, c, dt) {
    if (c.cav && c.membres && !b.gr && b.T.famille !== 'arc' && this.estBloc(b) && b.esp) return this.attendreChevaux_(b, c, dt);
    if (b.gr || !c.membres || b.T.famille === 'arc' || !this.estBloc(b) || !this.estBloc(c) || !b.esp || !c.esp || c.esp.hl === undefined || b.esp.hl === undefined) return false; const T = b.T, q = c.esp, p = b.esp, k = this.coteDe_(b, c), w0 = Math.atan2(p.x - q.x, p.z - q.z), d0 = Math.hypot(p.x - q.x, p.z - q.z);
    if (k < 0) { b.melee = false; b.attente_ = (b.attente_ || 0) + dt; if (d0 > 23) { b.suivi = (b.suivi || 0) - dt; if (b.suivi <= 0) this.suivre(b, c, q.x, q.z, d0); } else { b.route = []; b.cap += borne(ecart(w0 + Math.PI, b.cap), -.7 * dt, .7 * dt); } return true; } b.attente_ = 0;
    const fixe = b.contact_ > this.t && c.contact_ > this.t && c.cible === b, w = k === 0 && !fixe && this.faceA_(b, c) && Math.abs(ecart(w0, c.cap)) > .7 ? w0 : c.cap + k * QUART, s = S(w), n = C(w), ext = q.hp * Math.abs(s * q.s + n * q.c) + q.hl * Math.abs(s * q.c - n * q.s) + garde(b, c) + (p.av || 0), px = q.x + s * ext, pz = q.z + n * ext, ex = px - b.x, ez = pz - b.z, d = Math.hypot(ex, ez), e = ecart(w + Math.PI, b.cap); b.melee = d < 5 || d0 < 13;
    if (d > (b.contact_ > this.t ? 7 : 4.5)) { b.suivi = (b.suivi || 0) - dt; if (b.suivi <= 0) { const tour = Math.abs(ecart(w0, w)) > .85, l = tour ? ext + 9 : ext; this.suivre(b, c, q.x + s * l, q.z + n * l, d); } return true; }
    if (b.marche) { b.route = []; b.marche = false; b.col = b.colMax; } b.route = []; if (Math.abs(e) > .8) { if (!(b.pivT > this.t)) { b.pivT = this.t + 1.6; this.pivoter_(b, w + Math.PI); } } else b.cap += borne(e, -1.1 * dt, 1.1 * dt);
    if (d < 2.2) { if (b.fougue > 0 && !b.choque) this.heurt_(b, c); b.contact_ = this.t + .5; } const l = Math.min(d, T.vit * (b.serre ? .3 : b.fougue > 0 && !b.choque ? 1.25 : .62) * dt) / (d || 1); if (d > .05) this.glisser_(b, ex * l, ez * l); return true;
  },
};
