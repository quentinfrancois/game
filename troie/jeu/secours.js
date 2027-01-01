// Ceux qui ne se battent pas et sans qui tout s'écroule : les soigneurs sortent de l'hôpital, les réparateurs de l'atelier.
// Une troupe de soutien garde `civ` (l'ennemi la dédaigne, elle ne prend jamais part au combat) mais marche en rangs comme une troupe ;
// les travaux des champs ne la concernent pas : voir `hab` dans bataille.js. Un nouveau métier s'ajoute dans TYPES_S et dans SOUTIENS.
import { BATIS } from './cite.js'; import { pied } from './fort.js'; import { bloque } from './monde.js'; import { frole } from './empreintes.js'; import { TRACES } from './reseau.js';
import { chemin, droit, pointLibre, separes } from './bataille.js';

const R = Math.random, S = Math.sin, C = Math.cos, H = Math.hypot, TAU = Math.PI * 2, borne = (v, a, b) => Math.max(a, Math.min(b, v));
const LIN = [[.66, .63, .56], [.62, .60, .54], [.64, .60, .50]], OCRE = [[.60, .35, .12], [.52, .29, .10], [.62, .40, .17]];

export const TYPES_S = {
  soigneur: { nom: 'Soigneurs', pop: 2, famille: 'civ', soutien: 1, soin: 1, geo: 'ancien', geos: ['ancien', 'villageoise', 'ancien', 'paysanne', 'matrone'], teintes: LIN, n: 5, cout: { nour: 70, bois: 25 }, cmd: 0, pv: 100, deg: 4, vit: 6.0, portee: 1.6, cad: 1.4, temps: 10, role: 'La bataille finie, ils soignent les blessés et relèvent les hommes à terre' },
  macon: { nom: 'Réparateurs', pop: 2, famille: 'civ', soutien: 1, outil: 1, geo: 'ouvrier', geos: ['ouvrier'], teintes: OCRE, n: 5, cout: { nour: 60, bois: 50 }, cmd: 0, pv: 110, deg: 6, vit: 5.0, portee: 1.6, cad: 1.4, temps: 10, role: 'Réparent les bâtiments, les murs et le fort, et relèvent les brèches' },
};
Object.assign(BATIS.hospice, { nom: 'Hôpital d’Asclépios', forme: ['soigneur'], role: 'Forme les soigneurs, guérit les troupes postées alentour et complète leurs rangs' });
Object.assign(BATIS, { atelier: { nom: 'Atelier des réparateurs', cout: { bois: 130, pierre: 80 }, pv: 1800, temps: 24, r: 7.0, h: 7, forme: ['macon'], cat: 'armee', role: 'Forme les réparateurs, qui remettent debout bâtiments, murs et fort' } });
// ce que disent les textes : l'Iliade (IV, 210 ; V, 59 ; XIII, 598), l'Odyssée (VIII, 492), les stèles d'Épidaure
const SAVOIR = {
  hospice: [['Dans l’Iliade, Machaon, fils d’Asclépios, retire la flèche de Ménélas et couvre la plaie de baumes.', 'À Épidaure, on dormait dans le sanctuaire d’Asclépios pour guérir. Une stèle cite Gorgias, blessé au poumon par une flèche.'], ['Dans l’Iliade, Agénor bande la main percée d’Hélénos avec la laine d’une fronde.', 'À Épidaure, on dormait dans le sanctuaire d’Asclépios pour guérir. Une stèle cite Gorgias, blessé au poumon par une flèche.']],
  siege: [['Ammien Marcellin décrit la machine : deux poutres de chêne, un seul bras, une fronde au bout, et un coussin de crin pour l’arrêter.', 'La première catapulte connue naît à Syracuse en 399 avant J.-C., bien après Troie. À l’époque d’Achille, on ouvrait les murs au bélier.'], ['Ammien Marcellin décrit la machine : deux poutres de chêne, un seul bras, une fronde au bout, et un coussin de crin pour l’arrêter.', 'La première catapulte connue naît à Syracuse en 399 avant J.-C., bien après Troie. À l’époque d’Achille, on ouvrait les murs au bélier.']],
  atelier: [['Dans l’Odyssée, le charpentier du cheval de Troie s’appelle Épéios. Athéna guidait sa main.'], ['Dans l’Iliade, Phéréclos, aimé d’Athéna, construisit les navires qui emmenèrent Pâris vers Hélène.']],
};
export const savoir = (g, grec, n = 0) => { const L = SAVOIR[g]?.[grec ? 0 : 1]; return L ? `<p class="dit">${L[n % L.length]}</p>` : ''; };

// chaque métier : ce qu'il cherche toutes les demi-secondes, et ce qu'il fait à chaque pas
export const SOUTIENS = { soigneur: { juger: 'jugerSoins_', agir: 'soignerPas_' }, macon: { juger: 'jugerTravaux_', agir: 'reparerPas_' } };
const LOIN_SOIN = 190, LOIN_OUVRAGE = 130, vif = a => a.etat === 'vif' && a.pv > 0;

export const Secours = {
  // « va t'occuper de celui-ci » : une troupe à suivre et à soigner, un bâtiment à réparer
  mander(b, c, k) { if (!b || b.mort || !b.T.soutien || b.T.equipe || !c) return; b.suit = c; b.voulu = k !== undefined && c.genre === 'fort' && c.pret ? this.pansFort(c)[k] : null; b.ordre = 'garder'; b.cible = null; b.route = []; b.jug = b.routeT = 0; b.rates = null; b.fuite = 0; this.lacherOuvrage_(b); },
  lacherOuvrage_(b) { b.soigne = b.ouvrage = b.places_ = b.tombe_ = b.morc = null; for (const a of b.membres) a.job = a.but_ = null; },
  soutenir(b, dt) {
    const M = SOUTIENS[b.type]; b.fuite = Math.max(0, (b.fuite || 0) - dt); if (!M || !b.membres.length) return; for (const a of b.membres) { a.versX = a.geste = null; a.phGeste = undefined; }
    if (b.ordre !== 'aller' && b.ordre !== 'garder') { b.ordre = 'garder'; b.cible = null; } if (b.ordre === 'aller' && b.type === 'soigneur' && b.nid === undefined && this.enGuerre_(b, ...(b.route.at(-1) || [b.x, b.z]))) { b.ordre = 'garder'; b.route = []; b.routeT = 0; b.suit = null; this.dire('info', 'Les soigneurs attendent la fin de la bataille.'); } if (b.ordre === 'aller') { b.suit = null; b.va = true; if (b.soigne || b.ouvrage) this.lacherOuvrage_(b); } else if (b.va) { b.va = false; b.campe = true; b.poste = [b.x, b.z]; }
    if (b.nid === undefined && (b.suit?.mort || b.suit?.membres && !b.suit.membres.length)) { b.suit = null; b.poste = [b.x, b.z]; }
    b.jug = (b.jug || 0) - dt; if (b.jug <= 0) { b.jug = .4 + R() * .1; const e = this.dangerPres_(b, b.x, b.z, 5.5); if (e && b.ordre !== 'aller') this.fuirDe_(b, e); if (!(b.fuite > 0) && b.ordre !== 'aller') this[M.juger](b); }
    this[M.agir](b, dt); for (const a of b.membres) if (a.job) { a.mince = true; a.minceT = this.t + .5; }
  },
  // l'ennemi le plus proche, dans un rayon
  dangerPres_(b, x, z, r) { let e = null, m = r * r; this.autour(x, z, r, (q, d) => { if (q.camp !== b.camp && d < m && vif(q) && !q.bat.paix && !q.bat.dort && !q.bat.deroute) { m = d; e = q; } }); return e; },
  // sans arme, on recule vers les siens, on ne traverse pas la mêlée
  fuirDe_(b, e) {
    const a0 = Math.atan2(b.x - e.x, b.z - e.z); let r = null, m = -1e9; for (const k of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9]) { const x = b.x + S(a0 + k) * 15, z = b.z + C(a0 + k) * 15; if (bloque(x, z) || !droit(b.x, b.z, x, z)) continue; let s = -Math.abs(k); this.autour(x, z, 10, q => { if (q.camp !== b.camp && vif(q)) s -= 1.5; }); if (s > m) { m = s; r = [x, z]; } }
    b.route = r ? [r] : chemin(b.x, b.z, ...b.poste, b.camp); b.fuite = 1.6; b.routeT = 0; for (const a of b.membres) if (!a.job || this.dangerPres_(b, a.x, a.z, 3.4)) { a.job = a.but_ = null; a.recul = this.t + 1; } // celui qui est à l'abri finit ce qu'il a commencé
  },
  // aller se placer là ; on ne recalcule pas son chemin à chaque pas
  rejoindre_(b, x, z, tol) { if (b.nid !== undefined) return; const f = b.route.at(-1), d = H(x - b.x, z - b.z); if (d < tol && !f) return; if (f ? H(f[0] - x, f[1] - z) < Math.max(2.5, d * .12) : false) return; if (b.routeT > this.t) return; b.routeT = this.t + 1.1; [x, z] = pointLibre(x, z); b.route = droit(b.x, b.z, x, z) ? [[x, z]] : chemin(b.x, b.z, x, z, b.camp); },
  rentrer_(b, p = b.poste) { if (H(p[0] - b.x, p[1] - b.z) > 5) this.rejoindre_(b, ...p, 3); },

  /* ----- les soigneurs ----- */
  mal_(u) { let s = 0; for (const a of u.membres) if (a.pv < a.T.pv * .94) s += 1 - a.pv / a.T.pv; return u.T.hero || u.T.geant ? s * 4 : s; },
  // à terre, mais pas mort : six hommes sur dix, si leur troupe les attend encore
  relevable_(c, b) { const u = c.bat; return c.camp === b.camp && c.etat === 'mort' && u && !u.mort && !u.cav && !u.T.soutien && !c.seul && !c.T.hero && !c.T.geant && !c.T.creature && !c.T.char && !(c.culb) && c.id % 10 < 6 && u.membres.length < u.N && u.N > 1 && c.t < 9 && !((c.tenu || 0) > 75); },
  // on se bat là : la bataille annoncée à l'écran dure encore, ou l'ennemi tient le terrain
  enGuerre_(b, x, z) { const B = this.bat_; return !!B && (B.tout || H(B.x - x, B.z - z) < 130) || this.ennemiPres_(b, x, z, 90); },
  ennemiPres_(b, x, z, r) { for (const v of this.bats) if (v.camp !== b.camp && !v.cache && !v.paix && !v.dort && !v.decor && !v.deroute && v.membres.length) { const p = v.centre(); if (H(p[0] - x, p[1] - z) < (v.ordre === 'garder' && !v.cible && !v.melee ? Math.min(r, 40) : r)) return true; } /* un monstre dans son antre n'est pas une bataille */ return false; },
  // les soigneurs n'ont rien à faire dans la mêlée : ils attendent devant l'hôpital, sinon devant le palais
  abri_(b) {
    if (b.abri && b.abriT > this.t) return b.abri; b.abriT = this.t + 2; let m = 1e9, h = null; for (const c of this.batis) if (c.genre === 'hospice' && c.camp === b.camp && c.pret && !c.mort && !(c.feu > 0)) { const d = H(c.x - b.x, c.z - b.z) + (c.fo ? 80 : 0) + (this.ennemiPres_(b, c.x, c.z, 40) ? 300 : 0); if (d < m) { m = d; h = c; } }
    h ??= b.camp && this.donjon && !this.donjon.mort ? this.donjon : null; if (!h) return b.abri = b.poste; const k = this.bats.filter(q => q.type === b.type && q.camp === b.camp).indexOf(b), u = (k % 2 ? 1 : -1) * (k + 1 >> 1) * 5.5, s = S(h.ry || 0), c = C(h.ry || 0), e = h.r + 3; return b.abri = pointLibre(h.x + s * e + c * u, h.z + c * e - s * u);
  },
  // ceux que l'on pourra relever restent étendus jusqu'à la fin de la bataille : dix au plus
  aRelever_(b) {
    if (this.gisantsT > this.t) return this.gisants_; this.gisantsT = this.t + .5; const K = this.corps, L = this.gisants_ = (this.gisants_ || []).filter(c => K.includes(c) && this.relevable_(c, b)); for (let i = K.length - 1; i >= 0 && L.length < 10; i--) if (!L.includes(K[i]) && this.relevable_(K[i], b)) L.push(K[i]);
    if (K.length > 60 && L.length) this.corps = [...K.filter(c => !L.includes(c)), ...L]; /* les plus anciens s'effacent d'abord : pas ceux-là */ return L;
  },
  jugerSoins_(b) {
    const T = this.aRelever_(b), abri = this.abri_(b), autres = this.bats.filter(q => q !== b && q.type === b.type && q.camp === b.camp), pris = new Set(); for (const q of autres) for (const a of q.membres) if (a.job) pris.add(a.job.c || a.job.m);
    // la bataille finie, ils vont partout ; avant, ils ne soignent que les troupes revenues à l'hôpital
    const calme = (x, z) => !this.enGuerre_(b, x, z) || H(x - abri[0], z - abri[1]) < 24 && !this.ennemiPres_(b, x, z, 40), ok = q => q && !q.mort && q.membres.length && calme(...q.centre());
    let u = b.suit?.membres && !b.suit.T.tour && ok(b.suit) ? b.suit : null, f = null; const reste = T.includes(b.tombe_) && !pris.has(b.tombe_) && calme(b.tombe_.x, b.tombe_.z) ? b.tombe_ : null;
    if (!u && ((b.choixT || 0) <= this.t || !(reste || ok(b.soigne)))) {
      b.choixT = this.t + 2; let m = .3; for (const c of T) { if (pris.has(c) || H(c.x - abri[0], c.z - abri[1]) > LOIN_SOIN || !calme(c.x, c.z)) continue; let n = 0; for (const o of T) if (!pris.has(o) && H(o.x - c.x, o.z - c.z) < 14) n++; const s = 8 + n * 1.2 + (c === reste ? 2 : 0) - H(c.x - b.x, c.z - b.z) / 24 - autres.filter(o => o.tombe_ && H(o.tombe_.x - c.x, o.tombe_.z - c.z) < 14).length * 3; if (s > m) { m = s; f = c; } }
      for (const q of this.bats) { if (q === b || q.camp !== b.camp || q.cache || q.haut || q.decor || q.dort || q.main || q.T.tour || !q.membres.length) continue; const n = this.mal_(q); if (n < .15) continue; const [x, z] = q.centre(); if (H(x - abri[0], z - abri[1]) > LOIN_SOIN || !calme(x, z)) continue; const s = 1 + Math.min(n, 7) + (q === b.soigne ? 1.2 : 0) - H(x - b.x, z - b.z) / 24 - (q.hab ? 1 : 0) - autres.filter(o => o.soigne === q).length * 3; if (s > m) { m = s; u = q; f = null; } }
    } else if (!u) { f = reste; u = f ? null : b.soigne; }
    if (u !== b.soigne || f !== b.tombe_) { this.lacherOuvrage_(b); b.soigne = u; b.tombe_ = f; } if (!u && !f) return this.rentrer_(b, b.campe && !this.enGuerre_(b, ...b.poste) ? b.poste : abri);
    // près d'une troupe : dans son dos, vu de l'ennemi ; près des hommes à terre : parmi eux
    const [x, z] = u ? u.centre() : [f.x, f.z], d = u ? this.dosA_(u, x, z) : [S(b.cap), C(b.cap)], l = u ? this.terrain(u) + 3.4 : 4; if (u) this.rejoindre_(b, x - d[0] * l, z - d[1] * l, b.route.length ? 1 : 4); else this.rejoindre_(b, x, z, b.route.length ? 1 : 5); if (H(x - b.x, z - b.z) > l + 9) { for (const a of b.membres) a.job = a.but_ = null; return; }
    if (u && !b.route.length) b.capFin = b.cap = Math.atan2(d[0], d[1]);
    for (const a of b.membres) {
      if (!vif(a)) { a.job = a.but_ = null; continue; } let J = a.job; if (J?.c && (!this.corps.includes(J.c) || !this.relevable_(J.c, b))) J = null; if (J?.m && (!vif(J.m) || J.m.pv > J.m.T.pv * .97 || J.m.sur || H(J.m.x - x, J.m.z - z) > l + 10)) J = null; if (J && this.dangerPres_(b, a.x, a.z, 2.8)) { J = null; a.job = a.but_ = null; a.recul = this.t + 1.5; continue; }
      if (!J && !(a.recul > this.t)) {
        let m = 1e9, r = null; for (const c of T) { if (pris.has(c)) continue; const e = H(c.x - a.x, c.z - a.z); if (e < m && H(c.x - x, c.z - z) < 28 && !this.dangerPres_(b, c.x, c.z, 3.6)) { m = e; r = { c, t: 0 }; } }
        if (!r) { m = 1e9; const voir = q => { if (q === a || pris.has(q) || !vif(q) || q.pv > q.T.pv * .9 || q.sur) return; const e = q.pv / q.T.pv * 12 + H(q.x - a.x, q.z - a.z) * .5; if (e < m && !this.dangerPres_(b, q.x - d[0] * 2.2, q.z - d[1] * 2.2, 2.8)) { m = e; r = { m: q, t: 0 }; } }; if (u) for (const q of u.membres) voir(q); if (!r) for (const q of this.bats) if (q !== u && q.camp === b.camp && !q.cache && !q.haut && H(q.x - b.x, q.z - b.z) < 22) for (const p of q.membres) voir(p); }
        J = r;
      }
      if (a.job !== J) { a.job = J; a.but_ = null; a.pl = false; } if (J) { pris.add(J.c || J.m); this.placerSoin_(a, J, d); }
    }
  },
  // vers où regarde le danger, vu d'ici : les troupes ennemies d'alentour, les plus proches comptant le plus
  dosA_(u, x, z) { let X = 0, Z = 0; for (const v of this.bats) if (v.camp !== u.camp && !v.cache && !v.paix && !v.dort && v.membres.length) { const p = v.centre(), a = p[0] - x, c = p[1] - z, d = H(a, c); if (d > 60) continue; const k = Math.sqrt(v.membres.length) * (v.T.geant ? 3 : 1) / Math.max(16, d * d) / (d || 1); X += a * k; Z += c * k; } const l = H(X, Z); return l > 1e-5 ? [X / l, Z / l] : [S(u.cap), C(u.cap)]; },
  // près d'un homme debout : un pas derrière lui, entre deux files ; près d'un homme à terre : à son côté
  placerSoin_(a, J, d) {
    const q = J.c || J.m, r = J.c ? 1.25 : q.T.geant ? (q.T.corps || 1) + 1.2 : q.bat?.cav ? 2.3 : 1.7, k = a.i % 2 ? 1 : -1; let x, z; if (J.c) { const l = H(a.x - q.x, a.z - q.z) || 1; if (a.but_ && l < 2) return; x = q.x + (a.x - q.x) / l * r; z = q.z + (a.z - q.z) / l * r; } else { x = q.x - d[0] * r + d[1] * k * .95; z = q.z - d[1] * r - d[0] * k * .95; }
    if (bloque(x, z)) { x = q.x; z = q.z; } if (!a.but_ || H(a.but_[0] - x, a.but_[1] - z) > .7) { a.but_ = [x, z]; a.pl = false; }
  },
  soignerPas_(b, dt) {
    if (this.gisantsP !== this.t) { this.gisantsP = this.t; const fini = !this.bat_; for (const c of this.gisants_ || []) { c.t = Math.min(c.t, 7.5); if (fini) c.tenu = (c.tenu || 0) + dt; } }
    for (const a of b.membres) {
      const J = a.job; if (!J || !vif(a)) continue; const q = J.c || J.m, d = H(q.x - a.x, q.z - a.z); if (J.c) {
        if (d > 2 || a.v > .9) { if ((J.va = (J.va || 0) + dt) > 11 && d < 30) q.tenu = 99; /* sous une machine, hors d'atteinte */ continue; } a.versX = q.x; a.versZ = q.z; a.geste = 'vDepecer'; J.t += dt; if (R() < dt * 2.2) this.fx.soin(q.x, q.y + .5, q.z); if (J.t > 2.6) { a.job = a.but_ = null; b.jug = 0; if (b.nid === undefined) this.relever_(q); }
      } else {
        if (d > (q.T.geant ? (q.T.corps || 1) + 3 : q.bat?.cav ? 4.6 : 4)) continue; a.versX = q.x; a.versZ = q.z; if (a.v < 1) a.geste = 'vPasse'; const T = q.T, k = T.hero ? .028 : T.geant ? .008 : q.bat?.cav ? .12 : .2; q.pv = Math.min(T.pv, q.pv + T.pv * k * dt); if ((J.t += dt) > .34) { J.t = 0; this.fx.soin(q.x, q.y + (q.bat?.cav ? 2 : 1.2), q.z); }
      }
    }
  },
  // il n'était que tombé : il se relève et reprend sa place au dernier rang
  relever_(c) {
    const i = this.corps.indexOf(c), u = c.bat; if (i < 0 || !u || u.mort || u.membres.length >= u.N) return false; this.corps.splice(i, 1); Object.assign(c, { pv: c.T.pv * .45, cible: null, frappe: null, fleche: null, coup: 0, touche: 0, ty: 0, v: 0, vx: 0, vz: 0, pl: false, dm: 1e9, det: null, suite: null, tenu: 0, tang: 0, roul: 0, i: u.membres.length }); u.membres.push(c); if (c.camp) this.pertes = Math.max(0, this.pertes - 1);
    const r = c.rag; if (r && r.mode < 2) { r.vie = true; r.dort = false; r.calme = 0; r.leve = null; c.etat = 'terre'; this.lever_(c, r); } else { if (r) this.finirChute(c); c.etat = 'terre'; c.clB = ''; this.anim(c, 'releve', .2); c.t = .7; } for (let k = 0; k < 4; k++) this.fx.soin(c.x, c.y + .9, c.z); this.releves = (this.releves || 0) + 1; return true;
  },

  /* ----- les réparateurs ----- */
  jugerTravaux_(b) {
    const s = b.suit; if (s?.T?.tour && this.jugerTour_(b, s)) return; if (s?.membres) { const [x, z] = s.centre(), d = this.dosA_(s, x, z), l = this.terrain(s) + 4; if (b.ouvrage) this.lacherOuvrage_(b); return this.rejoindre_(b, x - d[0] * l, z - d[1] * l, 5); }
    let c = b.ouvrage; const fini = q => !q || q.mort || q.pret && q.pv >= q.max || q.feu > 0 && q !== s; if (s && fini(s)) { if (!s.mort && s.pret) this.dire('info', s.nom + ' : comme neuf.'); b.suit = null; b.poste = [b.x, b.z]; }
    if (b.suit && c !== b.suit) { this.lacherOuvrage_(b); c = b.suit; } else if (!b.suit && (fini(c) || (b.choixT || 0) <= this.t && (!c || !b.membres.some(a => a.geste)))) { b.choixT = this.t + 3; const n = this.choisirOuvrage_(b); if (n !== c) { this.lacherOuvrage_(b); c = n; } }
    if (!c) { b.ouvrage = null; return this.rentrer_(b); } if (c === b.ouvrage && b.places_?.length) { const p = this.morceau_(b, c); if (p === b.morc && (p || c.genre !== 'fort')) return this.surPlace_(b); }
    b.ouvrage = c; b.morc = this.morceau_(b, c); b.debut = this.t; for (const a of b.membres) a.job = a.but_ = null; b.places_ = b.morc ? this.placesMorceau_(b, b.morc) : c.genre === 'fort' && c.pret ? [] : this.placesOuvrage_(b, c); if (!b.places_.length) { (b.rates ??= new Map()).set(c, this.t + (c.genre === 'fort' ? 6 : 25)); b.ouvrage = null; b.choixT = 0; if (c === b.suit) b.suit = null; return; } this.surPlace_(b);
  },
  // réparer un bâtiment noirci le nettoie : la suie part à mesure du travail, et les murs retrouvent leur couleur
  laver_(b, avant) { const but = b.max * .97, r = but - avant; b.suie = Math.max(.011, b.suie * (r > 0 ? borne((but - b.pv) / r, 0, 1) : 0)); if (b.mesh?.material.u) b.mesh.material.u.value = b.suie; },
  // un fort se répare morceau par morceau
  morceau_(b, c) {
    if (c.genre !== 'fort' || !c.pret) return null; const L = this.partiesAbimees(c).filter(p => !(p.feu > 0) && !(p.geneT > this.t)), bon = p => p && L.includes(p) && !this.dangerPres_(b, p.x, p.z, 9); if (bon(b.morc)) return b.morc; if (b.voulu?.fort === c) { if (bon(b.voulu)) return b.voulu; b.voulu = null; }
    let m = 1e9, r = null; L.forEach((p, i) => { let n = 0; for (const v of this.bats) if (v !== b && (v.morc === p || v.tache?.partie === p)) n += v.membres.length > 1 ? 2 : 1; const s = i * .5 + n * 1.5 + H(p.x - b.x, p.z - b.z) * .03; if (s < m && bon(p)) { m = s; r = p; } }); return r;
  },
  // dans la cour, côte à côte au pied du mur, et jamais là où il doit se relever
  placesMorceau_(b, p) {
    const [x, z] = this.placePartie_(p.fort, p), d = Math.max(.1, H(p.x - x, p.z - z)), s = (p.x - x) / d, c = (p.z - z) / d, P = [], n = b.membres.length;
    for (const e of [0, 1.8, 3.6]) for (const u of [0, 1.8, -1.8, 3.6, -3.6]) { const X = x + c * u - s * e, Z = z - s * u - c * e; if (P.length < n && !bloque(X, Z) && !frole(X, Z, .42) && !this.prise_(b, X, Z) && !p.occ?.some(o => H(o[0] - X, o[1] - Z) < o[2] + .9) && (!P.length || droit(x, z, X, Z))) P.push([X, Z, s, c]); } return P;
  },
  surPlace_(b) {
    const P = b.places_, [x, z, s, c] = P[0]; let u = x - s * 1.9, w = z - c * 1.9; if (bloque(u, w)) { u = x; w = z; } this.rejoindre_(b, u, w, 3); const pres = H(b.x - u, b.z - w) < 9; b.membres.forEach((a, i) => { const p = pres && vif(a) ? P[i % P.length] : null, J = p && i < P.length + 2 ? p : null; if (a.job !== J) { a.job = J; a.but_ = J ? [J[0], J[1]] : null; a.pl = false; } });
    if (pres || b.nid !== undefined) b.debut = this.t; else if (this.t - b.debut > 75) { (b.rates ??= new Map()).set(b.ouvrage, this.t + 30); if (b.suit === b.ouvrage) b.suit = null; this.lacherOuvrage_(b); }
  },
  choisirOuvrage_(b) {
    const [px, pz] = b.poste, autres = new Map(); for (const q of this.bats) if (q !== b && q.type === b.type && q.ouvrage) autres.set(q.ouvrage, (autres.get(q.ouvrage) || 0) + 1); let m = -1e9, r = null;
    for (const c of this.batis) {
      if (!c.camp || c.mort || c.genre === 'route' || c.feu > 0) continue; const av = c.pret ? 1 - c.pv / c.max : 0; if (c.pret && av < .03 || b.rates?.get(c) > this.t) continue; const p = c.genre === 'fort' ? pied(c, b.x, b.z) : c; if (H(p.x - px, p.z - pz) > LOIN_OUVRAGE) continue;
      const s = av * 34 + (c.suie > .1 ? 4 : 0) + (c.pret ? 0 : -14) + (c.genre === 'fort' || c.genre === 'porte' ? 5 : 0) + (c === b.ouvrage ? 4 : 0) - H(p.x - b.x, p.z - b.z) * .17 - (autres.get(c) || 0) * 9; if (s > m && !this.dangerPres_(b, p.x, p.z, (c.genre === 'fort' ? 3 : p.r || 2) + 12)) { m = s; r = c; }
    }
    if ((!r || m < 12) && (b.brecheT || 0) <= this.t) { b.brecheT = this.t + 6; r = this.releverBreche_(b) || r; } return r;
  },
  // le calme revenu, ils relèvent les pans tombés, si les réserves le permettent
  releverBreche_(b) {
    if (b.nid !== undefined) return null; for (const q of this.traces || []) { if (!TRACES[q.type]?.mur) continue; const L = this.breches(q); if (!L.length || L.some(s => s.rase || H(s.x - b.poste[0], s.z - b.poste[1]) > LOIN_OUVRAGE || this.dangerPres_(b, s.x, s.z, 24))) continue; const p = this.prixBreches(q); if (Object.keys(p).some(k => this[k] < p[k] + 80)) continue; const N = this.relever(q); if (N?.length) { this.dire('info', N.length > 1 ? 'Les réparateurs relèvent ' + N.length + ' pans de mur.' : 'Les réparateurs relèvent une brèche.'); return N.find(Boolean) || null; } } return null;
  },
  // une place où se tient déjà une troupe au repos n'en est pas une
  prise_(b, x, z) { let p = false; this.autour(x, z, 1.35, m => { if (m.bat !== b && m.v < 1.3 && H(m.x - x, m.z - z) < 1.3) p = true; }); return p; },
  // où se tenir : au ras du mur, côte à côte, du côté d'où ils viennent
  placesOuvrage_(b, c) {
    const p = c.genre && (c.genre === 'fort' || c.genre === 'porte') ? pied(c, b.x, b.z) : c, r = p.r || 1.4, L = [], N = r > 5 ? 40 : 26; for (let k = 0; k < N; k++) { const s = S(k / N * TAU), q = C(k / N * TAU); let ok = 0; for (let d = r + 3.6; d > .6; d -= .3) { const x = p.x + s * d, z = p.z + q * d; if (bloque(x, z) || frole(x, z, .42)) { if (ok) break; } else ok = d; } if (!ok) continue; const d = Math.max(ok, 1); if (this.prise_(b, p.x + s * d, p.z + q * d) || separes(b.x, b.z, p.x + s * d, p.z + q * d, b.camp)) continue; L.push([p.x + s * d, p.z + q * d, -s, -q, H(p.x + s * d - b.x, p.z + q * d - b.z)]); }
    if (!L.length) return L; L.sort((u, v) => u[4] - v[4]); const P = [L.find(q => droit(b.x, b.z, q[0], q[1])) || L[0]], n = b.membres.length; for (let t = 0; t < 3 && P.length < n; t++) for (const q of L) { if (P.length >= n) break; if (P.every(o => H(o[0] - q[0], o[1] - q[1]) > 1.7) && P.some(o => { const e = H(o[0] - q[0], o[1] - q[1]); return e < 3.4 || e < 7 && droit(o[0], o[1], q[0], q[1]); })) P.push(q); } return P;
  },
  reparerPas_(b, dt) {
    if (b.suit?.T?.tour) return this.taperTour_(b, dt); const c = b.ouvrage; if (!c || c.mort) return; let n = 0; for (const a of b.membres) {
      const J = a.job; if (!J || !vif(a) || a.v > .9 || H(J[0] - a.x, J[1] - a.z) > 1.5) continue; n++; a.versX = a.x + J[2] * 3; a.versZ = a.z + J[3] * 3; a.geste = 'vBatir'; if (!b.morc) (c.ouvriers ??= new Set()).add(a); a.tape = (a.tape ?? R()) - dt; if (a.tape > 0) continue; a.tape = 1.0 + R() * .25; const x = a.x + J[2] * .8, z = a.z + J[3] * .8, bois = c.genre === 'palissade' || !c.pret;
      if (R() < .7) this.son.jouer('marteau', a.x, a.z); bois || R() < .4 ? this.fx.copeaux(x, a.y + 1.1, z) : this.fx.gravats(x, a.y + 1.1, z); if (R() < .3) this.fx.poussiere(x, a.y + .4, z, 0, 0, .7);
    }
    // gênés par une troupe venue se poster là, ils cherchent d'autres places
    if (n * 2 > Math.min(b.membres.length, b.places_?.length || 0) || !b.membres.some(a => a.job)) b.gene = 0; else if ((b.gene = (b.gene || 0) + dt) > 6) { b.gene = 0; b.places_ = null; b.jug = 0; }
    if (n && b.morc) { const o = this.reparerPartie(c, b.morc, 38 * Math.pow(n, .8) * dt * (this.dons.batir || 1)); if (o === 'gene') b.morc.geneT = this.t + 4; if (o) { b.morc = b.places_ = null; b.jug = 0; } }
  },
};

/* ----- au doigt : la flèche des soigneurs va vers une troupe, celle des réparateurs vers un bâtiment ----- */
export const VueSecours = {
  // la fiche d'un bâtiment abîmé : « Réparer », et la suie s'en va avec les fissures
  reparateurs_(x, z) { const l = b => (b.suit ? 60 : 0) + H(b.x - x, b.z - z); return this.miens('soutien').filter(b => b.T.outil && !b.mort).sort((a, b) => l(a) - l(b)); },
  aReparer_(b) { return b.camp && b.pret && !b.mort && !(b.feu > 0) && b.pv < b.max * .97; },
  cleReparer_(b) { return this.aReparer_(b) ? 'R' + (b.pv / b.max * 50 | 0) + (b.suie > .1) + this.jeu.bats.some(q => q.ouvrage === b || q.tache?.bati === b) : ''; },
  ligneReparer_(b, ligne) {
    if (!this.aReparer_(b)) return ''; const n = Math.round(b.pv / b.max * 100), J = this.jeu.bats, la = J.some(q => q.ouvrage === b || q.tache?.bati === b), M = this.reparateurs_(b.x, b.z);
    return ligne('marteau', la ? 'On le répare' : 'Réparer', `Solide à ${n} %` + (b.suie > .1 ? '. Réparé, il ne sera plus noirci' : la ? '' : M.length ? '. Les réparateurs s’en chargent' : '. Tes habitants s’en chargent'), null, 'reparer', la || M.length || this.batisseurs(b.x, b.z, 1).length ? '' : 'Il te faut un habitant');
  },
  envoyerReparer_(b) { const M = this.reparateurs_(b.x, b.z), V = M.length ? M.slice(0, 1) : this.batisseurs(b.x, b.z, 3); for (const v of V) { v.ordre = 'garder'; v.route = []; this.jeu.batir(v, b); } this.son.jouer(V.length ? 'chantier' : 'non'); if (V.length) this.fermerMenu(); },
  // ce que la flèche vise pour elles : le trait bleuit, comme pour une troupe à protéger
  aideSous(t, px, py) { if (!t.L.some(b => b.T.soutien)) return null; if (t.L.every(b => b.T.equipe)) return this.feuSous(px, py); const u = this.mienSous(px, py, 44, 1); if (u && !u.civ && !t.L.includes(u)) return u; const c = t.L.some(b => b.T.outil) && this.batiSous(px, py); return c && c.genre !== 'route' && (!c.pret || c.pv < c.max) ? c : null; },
  travailSoutien(V, px, py) {
    const j = this.jeu; if (!V.length) return; const s = this.sol(px, py), u = this.mienSous(px, py, 44, 1), c = this.batiSous(px, py); let fait = 0; const L = [];
    for (const b of V) { if (u && !V.includes(u) && !u.civ) { j.mander(b, u); fait = u; } else if (b.T.outil && c?.camp && c.genre !== 'route' && !(c.pret && c.pv >= c.max)) { j.mander(b, c); fait = c; } else L.push(b); }
    if (fait) { const [x, z] = fait.membres ? fait.centre() : [fait.x, fait.z]; this.fx.onde(x, z, Math.min(9, fait.r || j.terrain(fait) + 1), [.30, .62, 1], .9); this.son.jouer('ordre'); this.message(fait.T?.tour ? V[0].T.outil ? fait.T.cata ? 'Réparateurs : ils remettent la catapulte en état dès qu’elle s’arrête.' : 'Réparateurs : ils reclouent les plaques de la tour dès qu’elle s’arrête.' : fait.T.cata ? 'Une catapulte ne saigne pas : ce sont les réparateurs qui la remettent en état.' : 'Une tour ne saigne pas : ce sont les réparateurs qui la remettent en état.' : fait.membres ? !V[0].T.outil && j.enGuerre_(V[0], x, z) ? `Soigneurs : ils iront vers ${fait.T.hero ? fait.T.nom : 'cette troupe'} dès la fin de la bataille.` : `${V[0].T.nom} : ils suivent ${fait.T.hero ? fait.T.nom : 'cette troupe'}${V[0].T.outil ? '.' : ' et la soignent.'}` : `Réparateurs : en route vers ${fait.nom.toLowerCase()}.`, 'or'); } if (!L.length) return;
    L.forEach((b, i) => b.aller(s[0] + (i - (L.length - 1) / 2) * 7, s[1])); this.fx.onde(s[0], s[1], 2.2, [.55, .85, 1], .6); if (!fait) this.son.jouer('ordreCiv');
  },
};
