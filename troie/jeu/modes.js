// La parade d'une charge, l'escorte d'une troupe amie, et l'alerte quand des chevaux arrivent. L'attaque et le repli sont dans elans.js.
import { brume } from './brume.js';

const COURT = 3.6, ALERTE = 4.6, borne = (v, a, b) => v < a ? a : v > b ? b : v, vivant = b => !b.mort && b.membres.length > 0;

/* ----- côté bataille ----- */
export const Parades = {
  // la charge qui arrive sur cette troupe : l'assaillant et le temps qu'il reste, ou rien
  chargeSur(b) {
    if (b.cav || b.haut || b.T.geant || !vivant(b)) return null; const [x, z] = b.centre(); let r = null;
    for (const e of this.bats) {
      if (!!e.camp === !!b.camp || !e.cav || e.cache || e.dort || e.paix || e.deroute || e.haut || !vivant(e)) continue; let u = 0, v = 0, w = 0, m = 0; for (const a of e.membres) { u += a.x; v += a.z; if (a.v > 3.4) { w += a.v; m++; } } if (m < e.membres.length * .5) continue; const n = e.membres.length; u /= n; v /= n; w /= m;
      const dx = x - u, dz = z - v, d = Math.hypot(dx, dz) || 1, s = Math.sin(e.cap), c = Math.cos(e.cap), av = dx * s + dz * c, la = Math.abs(dx * c - dz * s); if (d > 56 || av < d * .6 || la > 9 && e.cible !== b) continue;
      const t = Math.max(0, d - 6.5) / w; if (t < ALERTE && (!r || t < r.t)) r = { e, t, x: u, z: v };
    } return r;
  },
  // bouclier levé au dernier moment : les hommes se tournent vers la charge et l'arrêtent net
  parer(b) { const c = this.chargeSur(b); if (!c || c.t > COURT) return; const [x, z] = b.centre(); b.parade = this.t + c.t + 3.2; b.pareDit = 0; b.cap = Math.atan2(c.x - x, c.z - z); b.capFin = b.cap; },
  parade_(b, a) { if (!(b.parade > this.t)) return false; if (!b.pareDit) { b.pareDit = 1; const [x, z] = b.centre(); this.fx.onde(x, z, 9, [1, .84, .42], 1); this.son.jouer('bouclier', x, z); this.secousse = Math.max(this.secousse, .3); if (b.camp) this.dire('parade', [x, z]); } for (let i = 0; i < 3; i++) this.fx.eclat(a.x, a.y + 1.1, a.z); return true; },
};

/* ----- protéger une troupe amie : la rejoindre, l'entourer (ronde.js), boucliers levés, et la suivre ; les archers restent derrière ----- */
export const Escortes = {
  proteger(L, ami) { if (!ami || ami.mort || ami.civ) return 0; let n = 0; for (const b of L || []) { if (!b || b === ami || b.mort || b.civ || b.haut || !vivant(b)) continue; if (ami.garde === b) ami.garde = null; b.elanV = b.repli = null; b.repliT = 0; b.garde = ami; b.gardeT = 0; b.gardeB = 0; if (b.fougue > 0) this.prendrePosture(b, '', true); this.veillerSur(b, true); n++; } return n; },
  // où se tenir : devant l'amie, face à l'ennemi le plus proche ; les suivants couvrent les côtés, les archers restent derrière.
  // Rend le lieu, le cap, la distance de l'ennemi, et si la troupe fait déjà rempart là où elle est
  placeGarde(b) {
    const c = b.garde, [x, z] = c.centre(), [p, q] = b.centre(); let m = 95 * 95, pres = 1e9, cap = c.cap, E = null; for (const e of this.bats) { if (!!e.camp === !!b.camp || e.cache || e.dort || e.decor || e.deroute || e.haut || !vivant(e)) continue; const [u, v] = e.centre(), d = (u - x) ** 2 + (v - z) ** 2; pres = Math.min(pres, Math.hypot(u - p, v - q) - this.terrain(e) - this.terrain(b)); if (d < m) { m = d; E = e; cap = Math.atan2(u - x, v - z); } }
    const arc = b.T.famille === 'arc', R_ = this.bats.filter(o => o.garde === c && (o.T.famille === 'arc') === arc).sort((o, w) => o.id - w.id), i = R_.indexOf(b), a = cap + (i ? (i % 2 ? 1 : -1) * Math.min(2.4, .95 * Math.ceil(i / 2)) : 0) + (arc ? Math.PI : 0), s = Math.sin(a), k = Math.cos(a), r = this.terrain(c) + this.terrain(b) + .8, loin = Math.sqrt(m);
    const av = (p - x) * s + (q - z) * k, la = Math.abs((p - x) * k - (q - z) * s), t = b.gardeOk ? 1.6 : 1; const D = Math.max(r, Math.min(av, 30, loin * .7)); return [x + s * D, z + k * D, arc ? cap : a, loin, av > r * .3 && av < Math.max(r + 12, 34) * t && av < loin + 8 && la < (4 + r * .62) * t, pres, av, E];
  },
  veillerSur(b, neuf) {
    const c = b.garde; if (!c) return; if (b.mort || !vivant(b)) { b.garde = null; return; } if (!vivant(c) || c.deroute || c.cache || b.deroute) { b.garde = null; if (b.mode === 'defense') this.prendrePosture(b, '', true); return; } if (neuf) b.gardeOk = false;
    // assez près : la troupe entoure l'amie et ne la quitte plus
    if (this.peutCerner_(b, c)) { if (b.cerne !== c) { this.cerner_(b, c); if (b.camp) { const [x, z] = c.centre(); this.son.jouer('bouclier', x, z); } } if (b.mode !== 'defense') this.prendrePosture(b, 'defense', true); return; } if (b.cerne) this.decerner_(b);
    if (neuf) b.garN = this.t + 3; let [x, z, cap, loin, tient, pres, av, E] = this.placeGarde(b); if (this.saitCerner_(b, c)) { [x, z, cap] = this.approche_(b, c); if (pres > 5) { tient = false; av = 0; } } const [u, v] = b.centre(), leve = () => { if (b.mode !== 'defense' && b.T.famille !== 'arc') this.prendrePosture(b, 'defense', !b.camp || !!b.gardeB); b.gardeB = this.t; };
    // l'ennemi a passé le rempart et frappe l'amie : on lui tombe dessus, puis on reprend sa garde
    if (E && !tient && loin < 21 && !b.cav && b.T.famille !== 'arc') { if (b.cible !== E && !(b.garT > this.t && !neuf)) { b.garT = this.t + 2.4; if (b.mode === 'defense') this.prendrePosture(b, '', true); b.attaquer(E); b.garde = c; b.gardeOk = false; b.garP = null; } return; }
    if (b.melee && !neuf) return leve(); // au contact, on ne tourne pas le dos : on tient, boucliers levés
    // l'ennemi est sur nous, ou des amis barrent la route : on fait rempart ici
    if (tient || !neuf && this.t > b.garN && b.T.famille !== 'arc' && av > 0 && (pres < 5 || b.route.length && b.att_ > 2.5)) { b.gardeOk = true; if (b.route.length || b.ordre !== 'garder') { b.ordre = 'garder'; b.route = []; b.cible = null; b.reprend = null; b.gr = null; if (!b.cav) { b.recaler(); b.marche = false; } b.poste = [u, v]; } b.capFin = cap; return leve(); }
    const [px, pz] = b.garP || [1e9, 0]; if (!neuf && !b.gardeOk && b.route.length && Math.hypot(px - x, pz - z) < 7) return; b.gardeOk = false; if (!neuf && this.t < (b.garT || 0)) return; b.garT = this.t + 1.6;
    if (b.mode === 'defense') this.prendrePosture(b, '', true); b.garP = [x, z]; b.aller(x, z, cap); b.garde = c;
  },
  majEscortes(dt) { for (const b of this.bats) if (b.garde && (b.gardeT = (b.gardeT || 0) - dt) <= 0) { b.gardeT = .45; this.veillerSur(b); } },
};

/* ----- côté écran ----- */
export const VueModes = {
  // rien n'est posé sur les troupes ni sur l'écran : la flèche donne l'attaque et la défense.
  // Quand une charge arrive sur l'une des nôtres, on l'entend venir
  majModes(dt) {
    const j = this.jeu; if (j.demo || j.cine || j.fin || this.intro_ || (this.chT = (this.chT || 0) - dt) > 0) return; this.chT = .2; if (j.t - (this.chDit ?? -9) < 4) return;
    for (const b of j.bats) { if (!b.camp || b.civ || b.decor || b.cache || b.main || b.mode === 'defense') continue; const c = j.chargeSur(b); if (c && brume.vu(c.x, c.z)) { this.chDit = j.t; const [x, z] = b.centre(); this.son.jouer('ordreCheval', x, z); return; } }
  },
};
