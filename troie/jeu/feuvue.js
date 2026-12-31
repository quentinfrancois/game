// Le feu vu par le joueur : un médaillon de flamme au-dessus de ce qui brûle. On le touche, les pompiers y courent. La fiche du poste explique d'où vient la pression.
import { hauteur } from './monde.js';
import { HAUT_V } from './modeles.js';
import { PRIX_V, G } from './pompiers.js';

const borne = (v, a, b) => v < a ? a : v > b ? b : v, sommet = c => (c.y ?? c.mesh?.position.y ?? hauteur(c.x, c.z)) + (c.h || 5.2 * (c.ech || 1)) + 2.6, ACTIF = new Set(['branche', 'deroule', 'arrose']);
// des faits vrais, un par étage du château d'eau
const SAVOIR = [
  'Le savais-tu ? À Cnossos, des tuyaux de terre cuite emboîtés conduisaient déjà l’eau, des siècles avant la guerre de Troie.',
  'Le savais-tu ? La pompe à deux pistons du chariot est attribuée à Ctésibios d’Alexandrie, près de mille ans après Troie. Héron la décrit « pour les incendies ».',
  'Le savais-tu ? L’ingénieur Apollodore de Damas décrit des tuyaux en boyau de bœuf contre le feu. Rome, elle, avait ses vigiles : sept mille hommes, créés par Auguste en l’an 6.'];

export const VueFeu = {
  // le feu que montre le doigt : son médaillon, puis l'édifice lui-même
  feuSous(px, py) {
    const F = this.jeu.feux_(); if (!F.length) return null; let r = null, m = 34; for (const q of this.medF_ || []) { const d = Math.hypot(q[0] - px, q[1] - py); if (d < m && F.includes(q[2])) { m = d; r = q[2]; } } if (r) return r;
    const q = this.batiSous(px, py); if (q && q.feu > 0) return q; if (q?.pans) { const [x, z] = this.sol(px, py), p = F.filter(p => p.fort === q).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (p) return p; } return this.jeu.feuPres(...this.sol(px, py), 1.5);
  },
  // un doigt sur le feu : la meilleure équipe y court ; un second ouvre la fiche. Vrai si le geste a servi
  alerterFeu(c) {
    const j = this.jeu, choisis = [...this.sel].filter(b => b.T.equipe && !b.mort), q = choisis.length ? (choisis.every(b => b.m?.c === c && b.m.ph !== 'roule') ? 1 : j.ordonnerPompiers(choisis, c.x, c.z) && choisis[0]) : j.alerterPompiers(c.x, c.z);
    if (q === 1 || !q && j.seaux) return c.genre ? (this.ouvrirBati(c.fort || c), true) : true; this.fx.onde(c.x, c.z, (c.r || 3) + 2, [.40, .72, 1], .9); if (q) { const [x, z] = q.centre(); this.son.unite?.('o', q, x, z) || this.son.jouer('ordreCiv', x, z); this.dirait('feu1', 'Les pompiers se branchent sur l’eau de la cité la plus proche. Plus cette eau est haute, plus leur jet est fort.'); return true; }
    if (!j.seaux) j.leverSeaux(true, false, 9); this.dirait('feu2', j.batis.some(b => b.genre === 'vigie') ? 'Toutes les équipes sont prises : les voisins font la chaîne avec des seaux.' : 'Les voisins font la chaîne avec des seaux. Un poste des pompiers, au livre « Eau », ira bien plus vite.'); return true;
  },
  // le bouton « Incendie » : on regarde le pire feu, sans changer de hauteur, et l'on y envoie du monde ; un autre appui montre le suivant
  montrerFeu() {
    const F = this.jeu.feux_().sort((p, q) => q.feu - p.feu), G_ = []; for (const c of F) if (!G_.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 16)) G_.push(c); if (!G_.length) return; const n = performance.now(); this.iFeu_ = n - (this.tFeu_ || 0) < 6000 ? (this.iFeu_ + 1) % G_.length : 0; this.tFeu_ = n; const c = G_[this.iFeu_]; this.lacher(); this.viser(c.x, c.z); if (!this.jeu.equipes_().some(b => b.m?.c === c && b.m.ph !== 'roule')) this.alerterFeu(c);
  },
  // au-dessus de chaque feu : la couronne dit sa force ; une goutte remplace la flamme dès qu'on l'arrose
  dessinerFeux(V_, jeton) {
    const j = this.jeu, M = this.medF_ = [], E = j.equipes_(), V = []; for (const c of j.feux_()) { if (c.eteint !== undefined && !c.genre && V.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 14)) continue; V.push(c); }
    for (const c of V) { const e = this.ecran(c.x, sommet(c), c.z); if (!e || e[0] < -30 || e[0] > this.W + 30 || e[1] > this.H) continue; const r = borne(30 - this.cam.d * .10, 17, 26) * (this.H < 520 ? .85 : 1), py = Math.max(e[1], r + 58), eq = E.filter(b => b.m && (b.m.c === c || !c.genre && b.m.c?.eteint !== undefined && Math.hypot(b.m.c.x - c.x, b.m.c.z - c.z) < 14) && b.m.ph !== 'roule'), eau = eq.some(b => ACTIF.has(b.m.ph)); M.push([e[0], py, c]);
      if (!eq.length && !j.seaux) { const k = Math.floor((j.t * .8) % 1 * 36) / 36, a = r * 1.65 + 3; V_.poser('onde', c, k + '|' + r.toFixed(1), e[0], py, a, a, a, x => { x.beginPath(); x.arc(0, 0, r * (.9 + .75 * k), 0, 7); x.lineWidth = 2.5; x.strokeStyle = `rgba(255,150,60,${.75 * (1 - k)})`; x.stroke(); }); } this.couronner_('feu', c, e[0], py, r, borne(c.feu, .06, 1), jeton(eau ? 'goutte' : 'flamme'), { perte: !eau, n: eq.length > 1 ? eq.length : 0 }); }
    return M;
  },
  // les équipes de soutien choisies, et un doigt qui montre où aller : au feu, ou monter la garde là
  ordonnerSoutien(P, px, py) {
    const j = this.jeu, f = this.feuSous(px, py), [x, z] = f ? [f.x, f.z] : this.sol(px, py), M = new Map(); for (const b of P) (M.get(b.T.ordre) || M.set(b.T.ordre, []).get(b.T.ordre)).push(b); for (const [k, L] of M) j[k]?.(L, x, z); this.fx.onde(x, z, f ? (f.r || 3) + 2 : 3, f ? [.40, .72, 1] : [1, .82, .35], .8); const [u, v] = P[0].centre(); this.son.unite?.('o', P[0], u, v) || this.son.jouer('ordreCiv', u, v);
  },
  // dans la fiche de ce qui brûle : les pompiers d'abord, les seaux des voisins sinon
  lignesFeu(j, ligne) { return (j.equipes_().length ? ligne('goutte', 'Envoyer les pompiers', 'L’équipe la plus proche court s’y brancher', null, 'pompiers', '') : '') + ligne('seau', j.seaux ? 'Les seaux sont levés' : 'Appeler les seaux', 'Les habitants font la chaîne depuis le point d’eau', null, 'seaux', ''); },
  /* ----- la fiche du poste ----- */
  clePompiers(b) { if (b.genre !== 'vigie') return ''; const j = this.jeu; return 'v' + (b.niv || 0) + b.relie + j.bloqueHausse(b) + j.equipes_().map(q => q.m ? q.m.ph[0] : '-').join(''); },
  fichePompiers(j, b, ligne) {
    if (b.genre !== 'vigie') return ''; const n = b.niv || 0, h = Math.round(HAUT_V[n]), v = H => Math.round(Math.sqrt(2 * G * H) * 3.6), E = j.equipes_(), feu = E.filter(q => q.m && q.m.ph !== 'roule').length;
    let s = b.relie ? `<p>L’eau est à <b>${h} mètres</b> : son poids la chasse hors de la lance à <b>${v(HAUT_V[n])} km/h</b>. Elle pousse aussi dans la citerne et les fontaines voisines, où les pompiers se branchent.</p>` : '<p class="alerte">Trop loin de la citerne : le château d’eau reste vide. Rapproche-les, ou relie-les par une rue.</p>'; s += `<p>${E.length ? `${E.length} équipe${E.length > 1 ? 's' : ''}, ${feu ? feu + ' au feu' : 'prête' + (E.length > 1 ? 's' : '') + ' à partir'}.` : 'Aucune équipe : forme-en une.'}</p>`;
    if (n < 2) s += ligne('goutte', 'Surélever le château d’eau', `De ${h} à ${Math.round(HAUT_V[n + 1])} mètres : le jet part à ${v(HAUT_V[n + 1])} km/h, plus haut et plus loin`, PRIX_V[n], 'hausser', j.bloqueHausse(b)); return s;
  },
  savoirPompiers(b) { return b.genre === 'vigie' ? `<p class="conte">${SAVOIR[Math.min(2, b.niv || 0)]}</p>` : ''; }
};
