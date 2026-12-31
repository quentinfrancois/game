// Les pompiers. Une équipe court au feu avec son chariot, se branche sur l'eau de la cité (citerne, fontaine, aqueduc, mur qui coule) et déroule son tuyau de cuir.
// La pression vient de la hauteur : l'eau du château d'eau, moins la hauteur de la lance, moins ce que le long tuyau use. Plus l'eau est haute, plus le jet est fort et loin.
import { hauteur, bloque } from './monde.js';
import { BATIS } from './cite.js';
import { HAUT_V } from './modeles.js'; import { PLANS } from './bati.js';
import { chemin, pointLibre, longueur, droit } from './bataille.js';

const R = Math.random, S = Math.sin, C = Math.cos, H = Math.hypot, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t, angle = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
export const G = 9.8, LONG = 84, USURE = .045, BRAS = 6.2; // pesanteur, longueur d'un tuyau, hauteur d'eau perdue par mètre de tuyau, et ce que valent deux hommes à la pompe
// le prix des deux surélévations du château d'eau
export const PRIX_V = [{ pierre: 90, bois: 50 }, { pierre: 160, bois: 80 }];
const ATTELAGE = 2.5, RANG = 2.15; // du chariot à celui qui le tire ; d'un homme à l'autre le long du tuyau
const rayon = c => c.r || 1.2, pied_ = c => c.y ?? c.mesh?.position.y ?? hauteur(c.x, c.z), haut = c => c.h || 5.2 * (c.ech || 1), brule = c => c.feu > 0 && !c.mort && !(c.eteint >= 1), arbre = c => c.eteint !== undefined && !c.genre;
// à quelle vitesse un jet éteint : la racine de la hauteur d'eau, comme sa vitesse
export const debitJet = h => .045 * Math.sqrt(Math.max(0, h));

export const Pompiers = {
  /* ----- le réseau : où se brancher, et sous quelle hauteur d'eau ----- */
  surfaceVigie(v) { return (v.y ?? hauteur(v.x, v.z)) + HAUT_V[Math.min(2, v.niv || 0)]; },
  prises_() {
    if (this.prT_ > this.t && this.prL_) return this.prL_; this.prT_ = this.t + 1; const L = [], ok = b => b.camp && b.pret && !b.mort, T = this.batis.filter(b => ok(b) && b.genre === 'vigie'), cit = this.batis.some(b => ok(b) && b.genre === 'citerne'), mets = (x, z, r, y, h, k, b, d) => L.push({ x, z, r, y, h, k, b, d });
    const net = (x, z, y) => { for (const v of T) if (v.relie && H(v.x - x, v.z - z) < 170) y = Math.max(y, this.surfaceVigie(v)); return y; }; // le château d'eau pousse dans toutes les conduites de la cité
    for (const b of this.batis) {
      if (!ok(b)) continue; if (b.genre === 'aqueduc') { if (b.eau && b.k % 2 === 0 && b.trace?.H) mets(b.a[0], b.a[1], .9, hauteur(...b.a) + .9, b.trace.H[b.k], 'aqueduc', b); continue; } const y = b.y ?? hauteur(b.x, b.z);
      if (b.genre === 'vigie') mets(b.x, b.z, b.r * .72, y + .9, this.surfaceVigie(b), 'vigie', b); else if (b.genre === 'citerne') mets(b.x, b.z, b.r * .9, y + .8, net(b.x, b.z, y + 2), 'citerne', b); else if (b.genre === 'fontaine') mets(b.x, b.z, 3.3, y + .7, cit ? net(b.x, b.z, y + 2) : y + 2, 'fontaine', b); else if (BATIS[b.genre]?.debit) mets(b.x, b.z, b.r, y + .8, net(b.x, b.z, y + 2), 'source', b);
    }
    if (cit) for (const [x, z, a] of this.fon?.L || []) mets(x + S(a) * 1.0, z + C(a) * 1.0, .75, hauteur(x + S(a) * 1.4, z + C(a) * 1.4) + .5, net(x, z, hauteur(x, z) + 1), 'fontaine', null, a);
    for (const o of this.noeuds_ || []) if (o.n?.y !== undefined) mets(o.n.x, o.n.z, 2.6, hauteur(o.n.x, o.n.z) + .9, o.n.y, 'mur', null);
    return this.prL_ = L;
  },
  // la pression dont une lance disposerait ici, en mètres d'eau
  pressionEn(x, z) { let m = 0; for (const p of this.prises_()) { const d = H(p.x - x, p.z - z); if (d < LONG * .8) m = Math.max(m, p.h - hauteur(x, z) - 1.5 - d * 1.2 * USURE); } return m; },
  /* ----- les feux et les équipes ----- */
  equipes_() { return this.bats.filter(b => b.camp && b.T.equipe && !b.mort && !b.cache && b.membres.length); },
  feux_() { const F = [...new Set([...this.batis.filter(b => b.feu > 0), ...this.brasiers])].filter(b => b.camp !== 0 && brule(b)), A = this.enFeu; if (A.length) F.push(...A.filter(brule)); return F; },
  // l'endroit d'où arroser : du côté de la prise, à portée de jet, sur un sol libre
  poste_(c, x, z, h, pris) {
    const r = rayon(c), D = r + borne(h * .5, 4, 8.5), a0 = Math.atan2(x - c.x, z - c.z); for (const da of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const a = a0 + da, u = c.x + S(a) * D, v = c.z + C(a) * D; if (bloque(u, v) || bloque(u + S(a) * 1.6, v + C(a) * 1.6) || pris?.some(q => H(q[0] - u, q[1] - v) < 4.5)) continue; const [p, q] = pointLibre(u, v); if (H(p - u, q - v) < 2.5) return [p, q]; } return null;
  },
  plan_(b, c) {
    const autres = this.equipes_().filter(q => q !== b && q.m?.but), pris = autres.map(q => q.m.but), bran = autres.map(q => q.m.S), yc = pied_(c), bas = Math.min(yc, hauteur(c.x, c.z)), L = this.prises_().map(p => ({ p, d: Math.max(0, H(p.x - c.x, p.z - c.z) - rayon(c) - p.r) })).filter(q => q.d < LONG * .8 && q.p.h - bas - 1.5 - q.d * USURE > 4.5).map(q => ({ ...q, s: q.d + .5 * H(q.p.x - b.x, q.p.z - b.z) - 1.1 * (q.p.h - bas) })).sort((p, q) => p.s - q.s).slice(0, 4);
    let mieux = null, note = 1e9, n = 0; if (this.eau > 0) for (const { p } of L) { // le plus court des vrais trajets : la course jusqu'à la prise, puis le tuyau à dérouler
      const vus = [...pris]; for (let k = 0; k < 3 && n < 7; k++) {
        const but = this.poste_(c, p.x, p.z, p.h - bas - 1.5, vus); if (!but) break; vus.push(but); n++; const an = p.d ?? Math.atan2(but[0] - p.x, but[1] - p.z); let A = null; for (const da of p.d === undefined && p.r > 2 ? [0, .7, -.7, 1.4, -1.4] : [0]) { const q = pointLibre(p.x + S(an + da) * (p.r + 1.1), p.z + C(an + da) * (p.r + 1.1)); if (H(q[0] - p.x, q[1] - p.z) < p.r + 5 && !bran.some(s => H(s[0] - q[0], s[1] - q[1]) < 4)) { A = q; break; } } if (!A) continue; /* chacune sa prise */ const P = chemin(...A, ...but, 1), l = longueur(P, ...A), f = P.at(-1); if (!f || H(f[0] - but[0], f[1] - but[1]) > 3 || l > LONG) continue;
        const V = chemin(b.x, b.z, ...A, 1), e = longueur(V, b.x, b.z) + .7 * l - .6 * (p.h - bas); if (e >= note || H(V.at(-1)[0] - A[0], V.at(-1)[1] - A[1]) > 3) continue; note = e; const w = Math.max(.1, H(A[0] - p.x, A[1] - p.z)), t = Math.min(p.r, w - .5) / w; mieux = { c, pr: p, S: A, K: [mel(p.x, A[0], t), mel(p.z, A[1], t), p.y], but };
      } }
    if (mieux) return mieux;
    // aucune prise à portée : la pompe du chariot, à la force des bras, tout près du feu
    const but = this.poste_(c, b.x, b.z, BRAS, pris); if (!but) return null; const P = [[b.x, b.z], ...chemin(b.x, b.z, ...but, 1)], f = P.at(-1); if (P.length < 2 || H(f[0] - but[0], f[1] - but[1]) > 3) return null; let l = 11, i = P.length - 1; while (i > 0) { const s = H(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s >= l) break; l -= s; i--; } const A = i ? (([x, z], [u, v]) => { const t = l / H(x - u, z - v); return [mel(x, u, t), mel(z, v, t)]; })(P[i], P[i - 1]) : [...P[0]];
    return { c, pr: { x: A[0], z: A[1], r: 1, h: 0, k: 'pompe' }, S: A, K: null, but };
  },
  lancerMission_(b, m) { Object.assign(b, { m, ordre: 'garder', poste_: null, pasG: 0 }); Object.assign(m, { ph: 'part', t: 0, P: [], L: 0, eau: 0, on: 0, off: 9, ouvert: 0, vide: 0, soif: 0 }); b.route = []; if (this.essai || !this.tisFige) this.son.unite?.('o', b, b.x, b.z); return b; },
  // la veille : à chaque feu son équipe, la plus proche ; deux si le feu est grand. Sans équipe, les habitants prennent les seaux d'eux-mêmes
  veillerPompiers(dt) {
    this.pomT = (this.pomT || 0) - dt; if (this.pomT > 0) return; this.pomT = .4; const F = this.feux_(), E = this.equipes_();
    if (!F.length) { if (this.pomA_) { this.pomA_ = 0; if (!this.seaux) { this.dire('info', 'Le feu est éteint. Les pompiers roulent leurs tuyaux.'); this.son.jouer('hourra'); } } this.feuT_ = 0; return; } this.feuT_ = (this.feuT_ || 0) + .4;
    const n = new Map(), cle = c => arbre(c) ? 'bois' : c; for (const b of E) if (b.m && b.m.ph !== 'roule') { this.pomA_ = 1; n.set(cle(b.m.c), (n.get(cle(b.m.c)) || 0) + 1); }
    const libres = E.filter(b => (!b.m || b.m.ph === 'roule' && b.m.L > 14) && !(b.fuite > 0) && !(b.repit > this.t)), V = F.filter(c => !(c.nul_ > this.t)).sort((p, q) => (n.get(cle(p)) || 0) * 3 - p.feu * (p.genre === 'donjon' ? 2 : 1) - (n.get(cle(q)) || 0) * 3 + q.feu * (q.genre === 'donjon' ? 2 : 1));
    for (const c of V) { const want = arbre(c) ? 3 : c.feu > .5 ? 2 : 1; if (!libres.length) break; if ((n.get(cle(c)) || 0) >= want) continue; let b = null, m = 1e9; for (const q of libres) { const d = H(q.x - c.x, q.z - c.z); if (d < m && d < (q.poste_ ? 95 : 260)) { m = d; b = q; } } if (!b) continue; if (b.m) { if (!this.enchainer_(b, c)) continue; } else { const p = this.plan_(b, c); if (!p) { c.nul_ = this.t + 6; continue; } this.lancerMission_(b, p); } libres.splice(libres.indexOf(b), 1); n.set(cle(c), (n.get(cle(c)) || 0) + 1); this.pomA_ = 1; break; } // une décision à la fois : les chemins se partagent entre les images
    const seul = F.some(c => !(n.get(cle(c)) > 0)), tot = F.reduce((s, c) => s + c.feu, 0); if (!this.seaux && this.auFeu && (!E.length ? this.feuT_ > .7 : seul && !libres.length && this.feuT_ > 6 && tot > 1)) this.leverSeaux(true, false, 9);
  },
  // le joueur envoie une équipe : au feu qu'il montre, sinon monter la garde là
  feuPres(x, z, marge = 7) { let r = null, m = 1e9; for (const c of this.feux_()) { const d = H(c.x - x, c.z - z) - rayon(c); if (d < marge && d < m) { m = d; r = c; } } return r; },
  ordonnerPompiers(L, x, z) {
    const c = this.feuPres(x, z); L.forEach((b, i) => { if (b.mort) return; b.repit = 0; if (c) return this.envoyerAuFeu_(b, c); const a = i * 2.4, d = i ? 7 : 0; this.posterPompiers(b, x + C(a) * d, z + S(a) * d); }); return !!c;
  },
  envoyerAuFeu_(b, c) { if (b.m?.c === c && b.m.ph !== 'roule') return true; if (b.m && b.m.P.length > 1) { if (this.enchainer_(b, c)) return true; b.m.apres = c; this.rouler_(b); return true; } const p = this.plan_(b, c); if (!p) return false; this.lancerMission_(b, p); this.pomA_ = 1; return true; },
  // toucher un bâtiment qui brûle : l'équipe la mieux placée y court. Rend vrai si quelqu'un y va
  alerterPompiers(x, z) {
    const c = this.feuPres(x, z); if (!c) return 0; let r = null, m = 1e9; for (const b of this.equipes_()) { if (b.fuite > 0) continue; if (b.m?.c === c && b.m.ph !== 'roule') { r ??= 0; continue; } const d = H(b.x - c.x, b.z - c.z) + (b.m && b.m.ph !== 'roule' ? 60 : 0); if (d < m) { m = d; r = b; } } if (r) { r.repit = 0; return this.envoyerAuFeu_(r, c) ? r : 0; } return r === 0 ? 1 : 0;
  },
  posterPompiers(b, x, z) { const q = pointLibre(x, z); if (b.m && b.m.P.length > 1) { b.m.apres = q; return this.rouler_(b); } b.m = null; b.ordre = 'garder'; b.poste_ = [...q, Math.atan2(q[0] - b.x, q[1] - b.z)]; b.route = []; b.enPlace = 0; },
  rouler_(b) { const m = b.m; m.ph = 'roule'; m.t = 0; m.ouvert = 0; b.route = []; },
  // du même branchement, aller arroser un autre feu
  enchainer_(b, c) {
    const m = b.m; if (m.pr.k === 'pompe' && H(c.x - m.S[0], c.z - m.S[1]) > 34) return false; const A = b.membres[0], h = this.charge_(m), D = H(c.x - A.x, c.z - A.z) - rayon(c); if (D < borne(h * .5, 4, 8.5) + 3 && D > 1.5 && m.L > 2) { m.c = c; m.but = [A.x, A.z]; m.ph = 'deroule'; m.t = 0; b.route = []; return true; }
    const but = this.poste_(c, A.x, A.z, h, this.equipes_().filter(q => q !== b && q.m?.but).map(q => q.m.but)); if (!but) return false; const P = chemin(b.x, b.z, ...but, 1), l = longueur(P, b.x, b.z); if (!P.length || H(P.at(-1)[0] - but[0], P.at(-1)[1] - but[1]) > 3 || m.L + l > LONG || m.L + l > 30 + 1.7 * H(but[0] - m.S[0], but[1] - m.S[1])) return false;
    m.c = c; m.but = but; m.ph = 'deroule'; m.t = 0; m.ouvert = 0; m.on = 0; b.route = P; return true;
  },
  // la hauteur d'eau qui reste à la lance
  charge_(m) { const [x, z] = m.but; return m.pr.k === 'pompe' ? BRAS : Math.max(0, m.pr.h - hauteur(x, z) - 1.9 - Math.max(m.L, 4) * USURE); },
  feuSuivant_(b) { const m = b.m, F = this.feux_().filter(c => !(c.nul_ > this.t)), A = b.membres[0]; F.sort((p, q) => H(p.x - A.x, p.z - A.z) - rayon(p) - H(q.x - A.x, q.z - A.z) + rayon(q)); for (const c of F.slice(0, 3)) { if (c === m.c) continue; if (!arbre(c) && this.equipes_().some(q => q !== b && q.m?.c === c && q.m.ph !== 'roule' && c.feu < .5)) continue; if (this.enchainer_(b, c)) return true; } return false; },

  /* ----- la vie d'une équipe : appelée à chaque pas, avant que le meneur n'avance ----- */
  menerPompiers(b, dt) {
    const M = b.membres, A = M[0], N = M.length, V = M[N - 1]; if (!A) return; b.menant = A; b.fuite = Math.max(0, (b.fuite || 0) - dt); for (const a of M) { a.geste = null; a.versX = null; a.tient = 0; a.arme = 0; } if (b.ordre === 'rempart' || b.ordre === 'attaquer') b.ordre = 'garder';
    if (b.ordre === 'aller') { const q = b.route.at(-1) || b.poste; b.ordre = 'garder'; this.posterPompiers(b, ...q); } // un ordre venu d'ailleurs : ralliement, halte
    const ch = b.chariot ??= { x: V.x - S(b.cap) * ATTELAGE, z: V.z - C(b.cap) * ATTELAGE, cap: b.cap, roue: 0, tenu: true, par: V }; if (ch.par !== V) { ch.par = V; ch.tenu = false; }
    let m = b.m; if (m && b.fuite > 0 && this.danger_(b)) { this.lacherTuyau_(b); m = null; b.repit = this.t + 9; b.route = []; b.enPlace = 0; } // l'ennemi est sur eux : on laisse le tuyau et l'on court au poste
    if (m && m.ph !== 'roule' && !brule(m.c)) if (this.tisFige) { if (m.P.length > 1) this.rouler_(b); else { b.m = m = null; b.route = []; } } else { if (m.P.length > 1) { if (m.ph === 'arrose' && (m.fin_ = (m.fin_ || 0) + dt) < 1.1) { /* les dernières braises */ } else { m.fin_ = 0; if (!this.feuSuivant_(b)) this.rouler_(b); } } else if (m.ph !== 'part' && m.ph !== 'va' || !this.autreFeu_(b)) { b.m = m = null; b.route = []; } }
    m = b.m; const L = i => b.derriere(RANG * i), long = m && m.P.length ? i => this.surTuyau_(m, m.L - RANG * i) : null, vanne = N > 2 ? V : null; if (m) m.t += dt;
    if (!m) { // au repos, ou sur le chemin du poste
      if (!ch.tenu) { this.atteler_(b, ch, V, dt); b.x = A.x; b.z = A.z; A.place_ = [A.x, A.z]; for (let i = 1; i < N - 1; i++) M[i].place_ = [M[i].x, M[i].z]; return; }
      const h = this.chezEux_(b), d = H(h[0] - b.x, h[1] - b.z); if (!b.route.length && !b.enPlace) { if (d > 1.6) b.route = chemin(b.x, b.z, h[0], h[1], 1); b.enPlace = 1; }
      if (b.route.length) { b.enPlace = 1; b.arrT = 0; this.enFile_(b, M, L, ch, V, dt); return; }
      b.arrT = (b.arrT || 0) + dt; if (d > 6 && b.arrT > 2) { b.enPlace = 0; b.arrT = 0; } const c = h[2], P = (u, w) => [h[0] + u * C(c) + w * S(c), h[1] - u * S(c) + w * C(c)]; const Q = [P(0, 0), P(2.2, -.5), P(-2.2, -.5)]; for (let i = 0; i < N - 1; i++) M[i].place_ = Q[i] || Q[0]; for (const a of M) if (a.v < .4) { a.versX = a.x + S(c) * 9 + (a === A ? 0 : C(c) * (a.id % 3 - 1) * 3); a.versZ = a.z + C(c) * 9; } this.tirer_(ch, V, dt); if (N > 1) V.place_ = P(0, -2.4); return;
    }
    if (m.ph === 'part') { if (N < 2 || ch.tenu || m.t > 5) { ch.tenu = N > 1; m.ph = 'va'; m.t = 0; b.x = A.x; b.z = A.z; b.route = H(m.S[0] - A.x, m.S[1] - A.z) > 1.4 ? chemin(A.x, A.z, ...m.S, 1) : []; } else { this.atteler_(b, ch, V, dt); for (let i = 0; i < N - 1; i++) M[i].place_ = [M[i].x, M[i].z]; return; } }
    if (m.ph === 'va') {
      this.enFile_(b, M, L, ch, V, dt); if (!b.route.length || H(m.S[0] - A.x, m.S[1] - A.z) < 1.2) { b.route = []; m.ph = 'branche'; m.t = 0; ch.tenu = false; m.ici = [A.x, A.z]; if (m.pr.k === 'pompe') m.K = [ch.x, ch.z, hauteur(ch.x, ch.z) + 1.0]; } else if (m.t > 60) { m.c.nul_ = this.t + 20; b.m = null; b.enPlace = 0; } return;
    }
    // la vanne : un homme reste à la prise (ou deux à la pompe)
    const an = Math.atan2(m.S[0] - m.K[0], m.S[1] - m.K[1]), cote = m.pr.k === 'pompe' ? [ch.x + C(ch.cap) * 1.45, ch.z - S(ch.cap) * 1.45] : [m.K[0] + S(an) * 1.0 + C(an) * .5, m.K[1] + C(an) * 1.0 - S(an) * .5], garde = a => { a.place_ = cote; if (H(a.x - cote[0], a.z - cote[1]) < 1.3) { a.versX = m.K[0]; a.versZ = m.K[1]; a.geste = m.pr.k === 'pompe' ? m.ouvert ? 'pompe' : null : m.t < 1.6 || m.ph === 'branche' ? 'vanne' : null; } }, second = m.pr.k === 'pompe' && N > 3 ? M[N - 2] : null; if (vanne && m.ph !== 'roule' || vanne && m.L > 9) garde(vanne); else if (vanne) this.atteler_(b, ch, V, dt); if (second) { second.place_ = [ch.x - C(ch.cap) * 1.45, ch.z + S(ch.cap) * 1.45]; if (H(second.x - second.place_[0], second.z - second.place_[1]) < 1.3) { second.versX = ch.x; second.versZ = ch.z; second.geste = m.ouvert ? 'pompe' : null; } }
    const aides = M.slice(1, N - (vanne ? 1 : 0) - (second ? 1 : 0));
    if (m.ph === 'branche') {
      A.place_ = m.ici; b.x = m.ici[0]; b.z = m.ici[1]; const c = Math.atan2(m.but[0] - A.x, m.but[1] - A.z); aides.forEach((a, i) => { const p = [m.ici[0] + S(c + 1.9 - i * 3.8) * 2.1, m.ici[1] + C(c + 1.9 - i * 3.8) * 2.1]; a.place_ = bloque(...p) ? [a.x, a.z] : p; a.versX = m.but[0]; a.versZ = m.but[1]; }); const q = vanne || A; if (H(q.x - cote[0], q.z - cote[1]) < 1.6 || m.t > 3.5) { m.br = (m.br || 0) + dt; if (m.br > .8) { m.ph = 'deroule'; m.t = 0; m.P = [[m.K[0], m.K[1], hauteur(m.K[0], m.K[1])]]; m.L = 0; this.son.jouer('fer', ...m.K); this.son.jouer('depose', ...m.K); b.route = chemin(b.x, b.z, ...m.but, 1); } } return;
    }
    if (m.ph === 'roule') { // on revient le long du tuyau, il s'enroule sur le chariot
      m.vide = Math.min(1, m.vide + dt * 1.8); m.eau = m.vide >= 1 ? 0 : m.eau; const Z = this.surTuyau_(m, m.L - 3.4); b.route = []; const v = 6.0 * dt, dx = Z[0] - b.x, dz = Z[1] - b.z, d = H(dx, dz); if (H(b.x - A.x, b.z - A.z) < 2.6 && d > .01) { b.x += dx / d * Math.min(d, v); b.z += dz / d * Math.min(d, v); } A.place_ = [b.x, b.z]; A.tient = 1; aides.forEach((a, i) => { a.place_ = long(i + 1); a.tient = 1; }); this.raccourcir_(m, A);
      if (m.L < 2.6 || m.t > 40) { const q = m.apres; b.m = null; b.enPlace = 0; b.x = A.x; b.z = A.z; m.P = []; if (q) Array.isArray(q) ? this.posterPompiers(b, ...q) : brule(q) && this.envoyerAuFeu_(b, q); } return;
    }
    // dérouler, puis arroser
    A.tient = 1; A.place_ = this.pasDe_(b, A); aides.forEach((a, i) => { a.place_ = m.L > RANG * (i + 1) ? long(i + 1) : [mel(a.x, A.x, .1), mel(a.z, A.z, .1)]; a.tient = 1; }); this.allonger_(m, A); const pres = !b.route.length || H(A.x - m.but[0], A.z - m.but[1]) < 1.1;
    if (m.L > LONG + 6) { m.c.nul_ = this.t + 8; return this.rouler_(b); } if (this.eau > 0 && (m.eau > 0 || pres || m.L > 1 && H(A.x - m.but[0], A.z - m.but[1]) < 9)) m.eau = Math.min(m.L, m.eau + dt * 34); m.vide = 0;
    if (m.ph === 'deroule') { if (pres) { m.ph = 'arrose'; m.t = 0; m.fin_ = 0; b.route = []; b.x = m.but[0] = A.x; b.z = m.but[1] = A.z; m.h = this.charge_(m); } else if (m.t > 30) { m.c.nul_ = this.t + 15; this.rouler_(b); } else if (!b.route.length) b.route = chemin(b.x, b.z, ...m.but, 1); this.viser_P(m, dt); return; }
    A.versX = m.c.x; A.versZ = m.c.z; for (const a of aides) { a.versX = m.c.x; a.versZ = m.c.z; } if (A.v < 1) A.geste = 'jetEau'; for (const a of aides) if (a.v < 1) a.geste = 'tientTuyau'; this.viser_P(m, dt); m.h = this.charge_(m);
    if (this.eau <= 0) { m.ouvert = 0; m.soif += dt; if (m.soif > 1.5 && !(this.secT_ > this.t)) { this.secT_ = this.t + 40; this.dire('alerte', 'La citerne est vide : les lances sont à sec !'); } return; } if (m.eau >= m.L - .2) m.ouvert = 1; if (m.ouvert) this.arroser_(b, m, dt);
  },
  // le premier suit les pas de la troupe : au coin d'un mur, il vise le dernier point qu'il voit encore
  pasDe_(b, A) { b.pasG = H(b.x - A.x, b.z - A.z) > 4.5 ? 1.2 : 0; if (H(b.x - A.x, b.z - A.z) < 1.5 || droit(A.x, A.z, b.x, b.z)) return [b.x, b.z]; const T = b.trace; for (let k = T.length - 1; k >= 0 && k > T.length - 90; k--) if (droit(A.x, A.z, T[k][0], T[k][1])) return [T[k][0], T[k][1]]; const q = chemin(A.x, A.z, b.x, b.z, 1)[0]; return q ? [q[0], q[1]] : [b.x, b.z]; },
  // le cortège : le meneur devant, ses hommes sur ses pas, le chariot en queue
  enFile_(b, M, L, ch, V, dt) { const N = M.length; M[0].place_ = this.pasDe_(b, M[0]); for (let i = 1; i < N; i++) { const g = L(i), o = i === N - 1 ? 0 : i & 1 ? .7 : -.7, x = g[0] + g[3] * o, z = g[1] - g[2] * o; M[i].place_ = bloque(x, z) ? [g[0], g[1]] : [x, z]; } if (N > 1) this.tirer_(ch, V, dt); },
  chezEux_(b) {
    if (b.poste_) return b.poste_; if (!b.base || b.base.mort) { let m = 1e9; b.base = null; for (const v of this.batis) if (v.camp && v.genre === 'vigie' && v.pret && !v.mort) { const d = H(v.x - b.x, v.z - b.z); if (d < m) { m = d; b.base = v; } } } const v = b.base; if (!v) return b.poste_ = [b.x, b.z, b.cap]; b.rangV = this.equipes_().filter(q => q.base === v && !q.poste_).indexOf(b); const k = Math.max(0, b.rangV), u = [-2.4, 3.0, -7.6, 8.2, -2.4, 3.0][k % 6], w = 10.9 + (k > 3 ? 7 : 0), c = v.ry || 0; let P = [v.x + u * C(c) + w * S(c), v.z - u * S(c) + w * C(c)]; if (bloque(...P)) P = pointLibre(...P); return [...P, c];
  },
  danger_(b) { const [x, z] = b.centre(); return this.bats.some(q => !q.camp && !q.cache && !q.mort && q.membres.some(a => a.etat === 'vif' && H(a.x - x, a.z - z) < 13)); },
  autreFeu_(b) { const F = this.feux_(); if (!F.length) return false; F.sort((p, q) => H(p.x - b.x, p.z - b.z) - H(q.x - b.x, q.z - b.z)); const p = this.plan_(b, F[0]); if (p) this.lancerMission_(b, p); return !!p; },
  lacherTuyau_(b) { const m = b.m; if (m?.P.length > 1) (this.tuyauxPerdus ??= []).push({ P: m.P, L: m.L, t: this.t, id: b.id }); b.m = null; b.chariot.tenu = false; },
  atteler_(b, ch, V) { const p = [ch.x + S(ch.cap) * ATTELAGE, ch.z + C(ch.cap) * ATTELAGE]; V.place_ = bloque(...p) ? pointLibre(...p) : p; ch.at = (ch.at || 0) + 1 / 60; if (H(V.x - p[0], V.z - p[1]) < 1.0 || ch.at > 9) { ch.tenu = true; ch.at = 0; } },
  // une remorque : elle suit son timon, et ses roues tournent d'autant
  tirer_(ch, V, dt) { if (!ch.tenu) return; const dx = V.x - ch.x, dz = V.z - ch.z, d = H(dx, dz) || 1; if (d > ATTELAGE) { let k = d - ATTELAGE; if (k > 9 * dt) k = Math.min(k, 13 * dt); const x = ch.x + dx / d * k, z = ch.z + dz / d * k; ch.x = x; ch.z = z; ch.roue += k / .62; } ch.cap += borne(angle(Math.atan2(dx, dz) - ch.cap), -3.4 * dt, 3.4 * dt); },
  /* ----- le tuyau : la trace de celui qui tient la lance ----- */
  allonger_(m, A) { const P = m.P, q = P.at(-1), d = H(A.x - q[0], A.z - q[1]); if (d > .6) { P.push([A.x, A.z, hauteur(A.x, A.z)]); m.S_ = null; } this.mesurerT_(m, A); },
  mesurerT_(m, A) { const P = m.P; if (m.nL !== P.length) { let s = 0; for (let i = 1; i < P.length; i++) s += H(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); m.L0 = s; m.nL = P.length; } const q = P.at(-1); m.L = m.L0 + H(A.x - q[0], A.z - q[1]); },
  raccourcir_(m, A) { const P = m.P; let r = 0, d = 1e9, v = 1; for (let k = P.length - 1; k > 0 && k > P.length - 14; k--) { const [x, z] = P[k - 1], u = P[k][0] - x, w = P[k][1] - z, t = borne(((A.x - x) * u + (A.z - z) * w) / (u * u + w * w || 1), 0, 1), e = H(x + u * t - A.x, z + w * t - A.z); if (e < d - .02) { d = e; r = k; v = t; } } if (r && (r < P.length - 1 || v < .97)) P.length = r; this.mesurerT_(m, A); },
  surTuyau_(m, d) { const P = m.P; if (d <= 0 || P.length < 2) return [P[0][0], P[0][1]]; for (let i = 1; i < P.length; i++) { const l = H(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d <= l || i === P.length - 1) { const t = Math.min(1, d / (l || 1)); return [mel(P[i - 1][0], P[i][0], t), mel(P[i - 1][1], P[i][1], t)]; } d -= l; } },
  /* ----- le jet ----- */
  // le point visé glisse sur la façade, de la base du feu jusqu'aussi haut que la pression le permet
  viser_P(m, dt) {
    const c = m.c, [bx, bz] = m.but, h = Math.max(4, m.h || this.charge_(m)), yb = hauteur(bx, bz) + 1.9, t = this.t, bois = arbre(c), g = bois ? .4 : .5 + .5 * S(t * .85), hc = bois ? 3 : c.fort ? haut(c) : c.h_ ??= (g => { if (!g) return haut(c); g.boundingBox ?? g.computeBoundingBox(); return g.boundingBox.max.y * .94; })(c.mesh?.geometry), an = Math.atan2(bx - c.x, bz - c.z) + S(t * .53) * .45, F = bois ? .3 : this.facade_(c, an), k0 = bois ? 1 : borne((g - .62) / .3, 0, 1), d0 = F * (1 - .55 * k0);
    const tx = c.x + S(an) * d0, tz = c.z + C(an) * d0, D = Math.max(2, H(tx - bx, tz - bz)), max = yb + h * .84 - D * D / (4 * h * .86), ty = Math.min(max, pied_(c) + (bois ? 2.2 + S(t * .93) : mel(hc * .42, hc * 1.02, Math.min(1, g / .62)))); const q = m.vise ??= [tx, ty, tz], k = 1 - Math.exp(-dt * 3.2); q[0] += (tx - q[0]) * k; q[1] += (ty - q[1]) * k; q[2] += (tz - q[2]) * k;
  },
  // du centre à la façade, dans cette direction
  facade_(c, an) { if (!c.w) return rayon(c) * .72; const a = an - (c.ry || 0), u = Math.abs(S(a)), v = Math.abs(C(a)); return Math.min(u > .01 ? c.w / 2 / u : 1e9, v > .01 ? c.d / 2 / v : 1e9) + .15; },
  arroser_(b, m, dt) {
    const h = m.h, c = m.c, k = debitJet(h) * dt, [x, y, z] = m.vise, A = b.membres[0], vol = H(x - A.x, z - A.z) / Math.sqrt(2 * G * h) * 1.15; m.on += dt; m.vol = vol; this.eau = Math.max(0, this.eau - 1.5 * dt); if (m.on < vol) return; if (this.tisFige) { /* l'hôte compte, l'invité montre */ } else {
      if (arbre(c)) { for (const a of this.enFeu) { const d = H(a.x - c.x, a.z - c.z); if (a === c || d < 6.5) a.eteint = Math.min(1, a.eteint + k * (a === c ? 2.4 : 1.1)); } } else { c.feu = Math.max(0, c.feu - k); c.prop = Math.max(c.prop ?? 0, 3.5); if (c.feu <= .006) { c.feu = 0; c.prop = 5; this.son.jouer('pret', c.x, c.z); this.prime_?.(c); } } // sous l'eau, il ne gagne plus ses voisins
      for (const q of this.feux_()) if (q !== c && !arbre(q) && H(q.x - x, q.z - z) < rayon(q) + 4) { q.feu = Math.max(.004, q.feu - k * .3); q.prop = Math.max(q.prop ?? 0, 2); } for (const s of this.sols) if (H(s.x - x, s.z - z) < s.r + 3) s.t += dt * 2.5; }
    // l'eau rejaillit, et le feu siffle en vapeur
    const f = this.fx, feu = borne(c.feu || 0, 0, 1), n = Math.min(3, dt * 46); for (let i = 0; i < n; i++) if (i < n - 1 || R() < n % 1) { const a = R() * 6.28, v = 1 + R() * 2.6; f.un(x + (R() - .5) * .9, y + (R() - .5) * .8, z + (R() - .5) * .9, C(a) * v - (x - A.x) * .06, .6 + R() * 3, S(a) * v - (z - A.z) * .06, .5 + R() * .45, -9, .10, .24, .74, .87, .92, .75); }
    if (R() < dt * (3 + 9 * feu)) f.vol.nuage(x + (R() - .5) * 2.4, y + .3, z + (R() - .5) * 2.4, (R() - .5) * 1.1, 1.8 + R() * 1.8, (R() - .5) * 1.1, 1.8 + R() * 1.4, 0, 1.0, 3.6 + 2.4 * R(), .86, .88, .90, .26 + .2 * feu); m.sif = (m.sif || 0) - dt; if (m.sif <= 0 && feu > 0) { m.sif = .9 + R() * .8; this.son.jouer('vapeur', x, z); }
  },
  /* ----- jouer ensemble : l'hôte décide, l'invité refait les mêmes gestes ----- */
  photoMission_(b) { const m = b.m, r = v => Math.round(v * 10) / 10; if (!m || m.ph === 'roule') return m ? 1 : 0; return [r(m.S[0]), r(m.S[1]), m.K ? m.K.map(r) : 0, r(m.but[0]), r(m.but[1]), m.pr.k, r(m.pr.h || 0), arbre(m.c) ? 0 : m.c.genre || m.c.nom || 1, r(m.c.x), r(m.c.z)]; },
  suivreMission_(b, q) {
    const m = b.m; if (!q || q === 1) { if (m && m.ph !== 'roule') { if (m.P.length > 1) this.rouler_(b); else if (!q) b.m = null; } return; } const [sx, sz, K, bx, bz, k, h, g, cx, cz] = q; if (m && m.ph !== 'roule' && H(m.S[0] - sx, m.S[1] - sz) < 1.5 && H(m.c.x - cx, m.c.z - cz) < 3) return;
    let c = null, e = 6; for (const o of g ? [...this.batis, ...this.brasiers] : this.enFeu) { const d = H(o.x - cx, o.z - cz); if (d < e) { e = d; c = o; } } if (!c) return; if (m && m.ph !== 'roule' && m.P.length > 1 && H(m.S[0] - sx, m.S[1] - sz) < 1.5) { m.c = c; m.but = [bx, bz]; m.ph = 'deroule'; m.t = m.ouvert = m.on = 0; return; }
    this.lancerMission_(b, { c, pr: { x: sx, z: sz, r: 1, y: K ? K[2] : 0, h, k }, S: [sx, sz], K: K || null, but: [bx, bz] });
  },
  /* ----- le château d'eau grandit ----- */
  formeVigie_(n) { return this.geos['vigie' + (n || '')] ??= PLANS.vigie(undefined, n).geo(); },
  bloqueHausse(v) { const n = v.niv || 0; return n > 1 ? 'Au plus haut' : this.manque(PRIX_V[n]); },
  hausserVigie(v) { const n = v.niv || 0; if (!v.pret || n > 1 || this.bloqueHausse(v)) return false; this.payer(PRIX_V[n]); this.eleverVigie_(v, n + 1); this.son.jouer('pose', v.x, v.z); for (let i = 0; i < 16; i++) this.fx.poussiere(v.x + (R() - .5) * 7, v.y + HAUT_V[n] * R(), v.z + (R() - .5) * 7, 0, 0, 1.4); this.dire('info', `Le château d’eau s’élève : ${Math.round(HAUT_V[n + 1])} mètres d’eau poussent dans les lances.`); return true; },
  eleverVigie_(v, n) { if (v.genre !== 'vigie' || (v.niv || 0) === n) return; v.niv = n; this.prT_ = 0; const g = this.formeVigie_(n); if (v.mesh && g) { const f = v.pret; if (f) this.M.detacher(v.mesh); v.mesh.geometry = g; if (f) { this.M.fixer(v.mesh); if (this.nIrr !== undefined) this.irriguer(); } } },
  // les vigiles arrivent avec leur bâtiment
  armerVigie_(v, n = 1) { for (let i = 0; i < n; i++) { const b = this.creer('pompier', 1, v.x, v.z, v.ry || 0); b.base = v; const h = this.chezEux_(b), c = h[2], P = (u, w) => [h[0] + u * C(c) + w * S(c), h[1] - u * S(c) + w * C(c)]; [b.x, b.z] = h; b.cap = c; [P(0, 0), P(2.2, -.5), P(-2.2, -.5), P(0, -2.4)].forEach(([x, z], i) => { const a = b.membres[i]; if (a) Object.assign(a, { x, z, y: hauteur(x, z), cap: c }); }); b.chariot = null; b.enPlace = 1; b.route = []; } },
};
