// La ronde : une troupe qui en protège une autre l'entoure, épaule contre épaule, tournée vers le dehors, boucliers levés et lances pointées.
// Chacun y va en marchant, par le tour et sans croiser personne ; quand l'amie se déplace, le cercle marche avec elle.
import { bloque } from './monde.js';
import { droit } from './bataille.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, PAS = 64, RANG = 1.5, borne = (v, a, b) => v < a ? a : v > b ? b : v, tour = v => v - Math.round(v);
// un rectangle aux coins ronds : le point du contour à la fraction t (0 devant, puis vers la gauche), et la direction vers le dehors
const O_ = [0, 0, 0];
function bord(G, t, r) {
  const { hp, hl } = G, q = Math.PI / 2 * r, P = 4 * (hp + hl) + 4 * q; let u = (t - Math.floor(t)) * P, f, l, nf, nl; const coin = (f0, l0, a) => { nf = C(a); nl = S(a); f = f0 + nf * r; l = l0 + nl * r; };
  if (u < hl) { f = hp + r; l = u; nf = 1; nl = 0; } else if ((u -= hl) < q) coin(hp, hl, u / r); else if ((u -= q) < 2 * hp) { f = hp - u; l = hl + r; nf = 0; nl = 1; } else if ((u -= 2 * hp) < q) coin(-hp, hl, Math.PI / 2 + u / r); else if ((u -= q) < 2 * hl) { f = -hp - r; l = hl - u; nf = -1; nl = 0; }
  else if ((u -= 2 * hl) < q) coin(-hp, -hl, Math.PI + u / r); else if ((u -= q) < 2 * hp) { f = -hp + u; l = -hl - r; nf = 0; nl = -1; } else if ((u -= 2 * hp) < q) coin(hp, -hl, -Math.PI / 2 + u / r); else { f = hp + r; l = -hl + u - q; nf = 1; nl = 0; }
  O_[0] = G.x + G.s * f + G.c * l; O_[1] = G.z + G.c * f - G.s * l; O_[2] = Math.atan2(G.s * nf + G.c * nl, G.c * nf - G.s * nl); return O_;
}
const perimetre = (G, r) => 4 * (G.hp + G.hl) + TAU * r;

const DEHORS = [1.2, 2.4, 3.6, -.6, -.3, -.02], DEHORS_C = [2.2, 4.4, 6.6, 8.8, -.75, -.6], gene = (x, z, cav) => bloque(x, z) || cav && (bloque(x + 1.1, z) || bloque(x - 1.1, z) || bloque(x, z + 1.1) || bloque(x, z - 1.1));

export const Ronde = {
  // sait-elle entourer celle-ci ? puis : est-elle assez près pour le faire maintenant ?
  saitCerner_(b, c) { return !(b.T.famille === 'arc' || b.T.geant || b.T.creature || b.main || b.haut || b.membres.length < 3 || c.haut || c.cache || c.cerne || c.T.titan || c.T.creature || c.aileC !== undefined || c.cav && c.v > 4.5 && !b.cav); },
  peutCerner_(b, c) { if (!this.saitCerner_(b, c) || b.contact_ > this.t && b.cerne !== c) return false; const [x, z] = c.centre(), [u, v] = b.centre(), d = Math.hypot(u - x, v - z), r = this.terrain(c) + this.terrain(b); return b.cerne === c ? d < r + 13 : d < r + 12 + this.largeur_(c) && droit(u, v, x, z); },
  // en chemin vers l'amie : au plus court, jusqu'à son bord
  approche_(b, c) { const [x, z] = c.centre(), [u, v] = b.centre(), d = Math.hypot(u - x, v - z) || 1, r = Math.min(d, this.terrain(c) + this.terrain(b) + 1); return [x + (u - x) / d * r, z + (v - z) / d * r, Math.atan2(x - u, z - v)]; },
  cerner_(b, c) { if (b.cerne === c) return; b.cerne = c; b.gardeOk = true; b.gr = null; b.route = []; b.cible = null; b.reprend = null; b.passe = null; b.melee = false; b.marche = false; b.ordre = 'garder'; for (const a of b.membres) { a.cible = null; a.vise = null; a.det = null; a.pl = false; a.dm = 1e9; a.dT = this.t; a.faute = 0; } if (c.anneau_) c.anneau_.cle = ''; },
  // l'ordre a changé, ou l'amie n'est plus là : la troupe se reforme en bloc
  decerner_(b) { const c = b.cerne; b.cerne = null; if (c?.anneau_) c.anneau_.cle = ''; for (const a of b.membres) a.vise = null; b.melee = false; if (b.mort || !b.membres.length) return; if (b.mode === 'defense' && b.garde !== c) this.prendrePosture(b, '', true); if (b.cav) { if (!b.route.length) { [b.x, b.z] = b.centre(); b.poste = [b.x, b.z]; } } else if (!b.route.length && b.ordre === 'garder') { b.recaler(); b.marche = false; b.ranger(b.cap); b.poste = [b.x, b.z]; } },
  // le cercle qui protège c : son contour, qui le tient, et la place de chacun
  anneau(c) {
    const G = c.anneau_ ??= { x: 0, z: 0, s: 0, c: 1, hp: 0, hl: 0, v: 0, vx: 0, vz: 0, t: -9, cle: '', T: [], dec: 0, P0: 0 }; if (G.t === this.t) return G; const dt = this.t - G.t, neuf = dt > 1; G.t = this.t;
    const [mx, mz] = c.centre(), n = c.membres.length, s = S(c.cap), k = C(c.cap); let x = mx, z = mz, hp = 0, hl = 0;
    if (n > 2) { if (!c.cav && !c.marche) { hp = c.prof / 2; hl = (Math.min(c.col, n) - 1) * c.ecart / 2; x = c.x - s * hp; z = c.z - k * hp; } else { let u = 0, v = 0; for (const a of c.membres) { const dx = a.x - mx, dz = a.z - mz; u += (dx * s + dz * k) ** 2; v += (dx * k - dz * s) ** 2; } hp = Math.sqrt(3 * u / n); hl = Math.sqrt(3 * v / n); } } else if (n > 1) hp = hl = 1; if (c.cav) hp += 1;
    if (neuf) { Object.assign(G, { x, z, hp, hl, s, c: k, cap: c.cap, v: 0, vx: 0, vz: 0 }); } else { const f = Math.min(1, dt * 5), g = Math.min(1, dt * 2.5), x0 = G.x, z0 = G.z; G.x += (x - G.x) * f; G.z += (z - G.z) * f; G.hp += (hp - G.hp) * g; G.hl += (hl - G.hl) * g; const dc = borne(Math.atan2(S(c.cap - G.cap), C(c.cap - G.cap)), -1.6 * dt, 1.6 * dt); G.cap += dc; if (!G.ouvert) G.dec += dc / TAU; /* l'amie pivote : chacun garde pourtant son côté */ G.s = S(G.cap); G.c = C(G.cap); const h = Math.min(1, dt * 4); G.vx += ((G.x - x0) / (dt || 1) - G.vx) * h; G.vz += ((G.z - z0) / (dt || 1) - G.vz) * h; G.v = Math.hypot(G.vx, G.vz); if (G.v < .35) G.v = G.vx = G.vz = 0; }
    // d'où vient la menace
    if ((G.mT = (G.mT || 0) - dt) <= 0) { G.mT = .4; let m = 1e9; G.mx = null; for (const e of this.bats) { if (!!e.camp === !!c.camp || e.cache || e.dort || e.decor || e.deroute || !e.membres.length) continue; const [u, v] = e.centre(), d = (u - G.x) ** 2 + (v - G.z) ** 2; if (d < m) { m = d; G.mx = u; G.mz = v; } } }
    const L = this.bats.filter(b => b.cerne === c && b.garde === c && b.membres.length).sort((a, b) => a.id - b.id); G.ouvert = c.ordre === 'attaquer' && c.T.famille !== 'arc' && n > 2;
    const cle = L.map(b => b.id + ':' + b.membres.length).join() + (G.ouvert ? 'o' : ''), p0 = G.hp + G.hl; if (cle !== G.cle || Math.abs(p0 - G.P0) > 2.2) { G.cle = cle; G.P0 = p0; G.dec = 0; const m = n > 2 ? 1.75 : c.cav ? 2.9 : 2.3; G.larg = 0; const P = L.filter(b => !b.cav), Q = L.filter(b => b.cav); if (P.length) G.larg = this.placer_(G, P, m, 1.46, 2.5); if (Q.length) this.placer_(G, Q, G.larg + (P.length ? 3.0 : m + 1.7), 3.3, 6); }
    return G;
  },
  // les hommes sont pris dans l'ordre où ils se trouvent autour du cercle, et les places aussi : personne ne se croise
  placer_(G, L, m, serre, large) {
    const A = []; for (const b of L) for (const a of b.membres) if (a.etat === 'vif') A.push(a); if (!A.length) return 0; const T = this.reperer_(G, m), n = A.length; for (const a of A) a.rt0 = this.fraction_(T, a.x, a.z);
    let reste = n, k = 0; const R = []; while (reste > 0) { const r = m + k * RANG * (serre > 3 ? 2.2 : 1), P = perimetre(G, r), f = G.ouvert ? 1 - 2 * (G.hl + r * .5) / P : 1, q = Math.min(reste, Math.max(1, Math.floor(P * f / serre))); R.push({ r, P, f, n: q, u: 0 }); reste -= q; k++; }
    // une coupure là où il n'y a personne ; ouvert vers l'avant quand l'amie attaque
    A.sort((a, b) => a.rt0 - b.rt0); const face = G.ouvert ? .5 : G.mx === null || G.mx === undefined ? 0 : this.fraction_(T, G.mx, G.mz); let c0 = 0, g = -1; const partiel = G.ouvert || R[0].P / R[0].n > large; if (partiel) { c0 = A.findIndex(a => a.rt0 > (face + .5) % 1); if (c0 < 0) c0 = 0; } else for (let i = 0; i < n; i++) { const e = i ? A[i].rt0 - A[i - 1].rt0 : 1 + A[0].rt0 - A[n - 1].rt0; if (e > g) { g = e; c0 = i; } }
    const B = A.slice(c0).concat(A.slice(0, c0)); let av = -1e9; for (const a of B) { let u = a.rt0; while (u < av - 1e-6) u++; a.ru = u; av = u; }
    for (let i = 0; i < n; i++) { let m_ = -1e9, r = null; for (const q of R) { const d = (i + 1) * q.n / n - q.u; if (q.u < q.n && d > m_) { m_ = d; r = q; } } B[i].rq = r; B[i].rj = r.u++; }
    for (const q of R) { const H = B.filter(a => a.rq === q), pas = partiel ? Math.min(large / q.P, q.f / Math.max(1, q.n - (G.ouvert ? 1 : 0))) : 1 / q.n; let ph = 0; if (partiel) ph = face - pas * (q.n - 1) / 2; else { for (const a of H) ph += a.ru - a.rj * pas; ph /= q.n; } for (const a of H) { a.rt = ph + a.rj * pas; a.rr = q.r; a.rang_ = R.indexOf(q); } }
    return R[R.length - 1].r;
  },
  reperer_(G, r) { const T = G.T; for (let i = 0; i < PAS; i++) { const o = bord(G, i / PAS, r); T[i * 2] = o[0]; T[i * 2 + 1] = o[1]; } T.t = this.t; return T; },
  fraction_(T, x, z) { let m = 1e9, k = 0; for (let i = 0; i < PAS; i++) { const d = (T[i * 2] - x) ** 2 + (T[i * 2 + 1] - z) ** 2; if (d < m) { m = d; k = i; } } return k / PAS; },
  // où doit être cet homme à cet instant : [x, z, vers où il regarde] ; s'il est loin de sa place, il fait le tour par le dehors
  placeRonde(b, a) {
    const G = this.anneau(b.cerne); if (G.T.t !== this.t) this.reperer_(G, (G.larg || 0) || 2); const r = a.rr || 2, P = perimetre(G, r), t0 = this.fraction_(G.T, a.x, a.z), but = (a.rt || 0) - G.dec, e = tour(but - t0), l = Math.abs(e) * P, pas = b.cav ? 6 : 3.4; let t = but, w = r, fin = true;
    if (l > pas + 1) { const g = Math.abs(e) > .4 && a.rs ? a.rs : Math.sign(e); a.rs = g; t = t0 + g * pas / P; w = r + (b.cav ? 2.2 : 1.35); fin = false; } else a.rs = 0; const o = bord(G, t, w), Q = this.rQ_ ??= [0, 0, 0, true]; Q[0] = o[0] + G.vx * .4; Q[1] = o[1] + G.vz * .4; Q[2] = o[2]; Q[3] = fin; if (gene(Q[0], Q[1], b.cav)) { /* un rocher tient la place : on passe derrière lui, sinon on se serre contre l'amie */ for (const f of b.cav ? DEHORS_C : DEHORS) { const p = bord(G, t, Math.max(.05, f < 0 ? -w * f : w + f)); Q[0] = p[0]; Q[1] = p[1]; if (!gene(Q[0], Q[1], b.cav)) break; } } return Q;
  },
  // à sa place, on n'en bouge plus tant qu'elle ne s'est pas déplacée ; gêné par les autres, on insiste, on souffle, puis on y retourne
  arriveRonde_(a, d) { const t = this.t; if (a.pl) { if (d < .62 || a.lasT > t) return true; a.pl = false; a.dm = 1e9; a.dT = t; } if (d < .2) { a.dm = 1e9; a.faute = 0; return a.pl = true; } if (d < a.dm - .1) { a.dm = d; a.dT = t; } else if (t - a.dT > 4) { a.pl = true; a.lasT = t + 1.5 + Math.random(); return true; } return false; },
  // la troupe n'a plus de meneur : elle est là où est son amie
  menerRonde(b, dt) {
    const c = b.cerne, G = this.anneau(c); b.x = G.x; b.z = G.z; b.v = G.v; b.mx = b.mz = 0; b.marche = false; b.route = []; b.cible = null; b.poste = [G.x, G.z]; if (b.ordre !== 'garder') b.ordre = 'garder'; if (G.v > 1) b.cap = Math.atan2(G.vx, G.vz); else if (G.mx !== null && G.mx !== undefined) b.cap = Math.atan2(G.mx - G.x, G.mz - G.z); b.capFin = b.cap;
    let k = 0; for (const a of b.membres) if (a.vise || a.coup > 0) k++; b.melee = k > 0; if (!b.cav) this.rangs(b);
  },
  // l'épaisseur du cercle autour d'une troupe : l'ennemi s'arrête devant les boucliers, pas au milieu
  largeur_(c) { const G = c.anneau_; return G && this.t - G.t < .5 && G.larg > 0 && G.cle ? G.larg : 0; },
};
