// Les fêtes : ce qui se passe au théâtre, au stade et à la maison de Dionysos, du matin à la nuit.
// Le jour, le chœur répète et les athlètes s'exercent. Le soir, la cité vient s'asseoir : tragédie masquée à la lumière d'or, puis, la nuit, la ronde autour de l'autel, la course aux flambeaux, le banquet et le cortège dans les rues.
// Tout est écrit : les éphèbes menaient Dionysos « de l'autel au théâtre, à la lumière des torches » (IG II² 1006) ; la ronde est celle du bouclier d'Achille (Iliade, XVIII, 590-606) ; la course aux flambeaux finit à l'autel, et qui laisse mourir sa flamme a perdu (Pausanias, I, 30, 2).
// Rien n'est gardé en mémoire : la place et le geste de chacun se calculent à partir de l'heure. On peut donc quitter le théâtre des yeux, ou sauter d'une heure à l'autre, et tout y est à sa place.
import { TYPES, chemin } from './bataille.js';
import { hauteur } from './monde.js';
import { PAS_R, MAIN_R, LUTTE, TOUR_L, LACHER } from './gestesfetes.js';

const DETAIL = matchMedia('(pointer:coarse)').matches ? .66 : 1; // moins de monde sur un écran tactile
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t, lisse = (t, a = 0, b = 1) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, hz = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, tour = a => { let e = (a + Math.PI) % TAU; if (e < 0) e += TAU; return e - Math.PI; };
const TAILLE = 1.42, VITE = 1.35, ESP = .88, PAS_M = 1.31, PAS_C = 2.54, PAS_S = 5.0; // un pas de marche, de course, de sprint, en taille d'homme
export const FETES = new Set(['theatre', 'stade', 'taverne']);
const SC = new WeakMap(), ROUTES = new WeakMap(), monde = (b, u, v) => { const c = C(b.ry || 0), s = S(b.ry || 0); return [b.x + u * c + v * s, b.z - u * s + v * c]; };

/* ---------- les gens ---------- */
// des laines teintes : ivoire, safran, garance pâle, bleu de guède, vert d'herbe, brun
const ETOFFES = [[.60, .55, .45], [.56, .36, .10], [.46, .21, .13], [.14, .24, .38], [.26, .30, .15], [.38, .25, .14], [.52, .47, .40], [.34, .20, .28]];
const quidam = (jeu, geo, k, teinte, e = .95 + hz(k) * .07) => ({ T: TYPES[geo] || TYPES.villageois, geo, camp: jeu.grec ? 1 : 0, x: 0, y: 0, z: 0, cap: 0, etat: 'vif', pv: 1, ty: 0, tang: 0, roul: 0, ech: TAILLE * e, eclat: 0, v: 0, id: 9000 + k * 7, clA: 'vRepos', clB: 'vRepos', phA: 0, phB: 0, mx: 1, seul: false, teinte: teinte || ETOFFES[k * 5 % ETOFFES.length], sou: [hz(k + .3) * 6, 0, 0, 0], al: 'idle', alA: 'idle', chA: 0, chB: 0, chM: 1, objets: null, range: true, torche: null, vu: 0, k });
const PUBLIC = ['ancien', 'villageoise', 'ancien', 'paysanne', 'villageois', 'matrone', 'ancien', 'villageoise', 'ouvrier', 'ancien', 'paysanne'];

/* ---------- les chemins : de la maison à sa place ---------- */
// P : des points [x, z, y] ; y absent, c'est la terre
function mesurer(P) { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, L, l: L[L.length - 1], i: 1 }; }
const O = { x: 0, y: 0, z: 0, cap: 0 };
function suivre(T, s) { const { P, L } = T; let i = T.i; while (i > 1 && s < L[i - 1]) i--; while (i < P.length - 1 && s > L[i]) i++; T.i = i; const a = P[i - 1], b = P[i], t = borne((s - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1); O.x = mel(a[0], b[0], t); O.z = mel(a[1], b[1], t); const h = a[2] === undefined || b[2] === undefined ? hauteur(O.x, O.z) : 0; O.y = mel(a[2] ?? h, b[2] ?? h, t); O.cap = Math.atan2(b[0] - a[0], b[1] - a[1]); /* il tourne avant le coin, pas d'un coup */ const r = L[i] - s; if (r < .5 && i < P.length - 1) { const c = P[i + 1]; O.cap += tour(Math.atan2(c[0] - b[0], c[1] - b[1]) - O.cap) * .5 * (1 - r / .5); } else if (s - L[i - 1] < .5 && i > 1) { const c = P[i - 2]; O.cap -= tour(O.cap - Math.atan2(a[0] - c[0], a[1] - c[1])) * .5 * (1 - (s - L[i - 1]) / .5); } return O; }
// d'où l'on vient : la porte de maisons voisines
// ce chemin passe-t-il au travers d'un bâtiment, d'une porte de la ville ou d'un champ ?
function coupe(jeu, P, b) {
  const L = jeu.batis.filter(q => q.mesh?.geometry && !q.mort && q !== b).map(q => { const g = q.mesh.geometry; if (!g.boundingBox) g.computeBoundingBox(); const B = g.boundingBox, e = q.mesh.scale.x; return [q, B.min.x * e, B.max.x * e, B.min.z * e, B.max.z * e, B.max.y * e, C(q.ry || 0), S(q.ry || 0)]; }).filter(q => q[5] > 1.2);
  for (const q of jeu.tissu || []) if (q.k === 'i' && !q.mort) L.push([q, -q.w / 2, q.w / 2, -q.d / 2, q.d / 2, 6, C(q.ry || 0), S(q.ry || 0)]);
  for (let i = 1; i < P.length; i++) { const [x0, z0] = P[i - 1], [x1, z1] = P[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .8)); for (let j = 0; j <= n; j++) { const x = mel(x0, x1, j / n), z = mel(z0, z1, j / n); for (const [q, x0_, x1_, z0_, z1_, , c, s] of L) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) + Math.abs(dz) > 26) continue; const u = dx * c - dz * s, w = dx * s + dz * c; if (u > x0_ + .6 && u < x1_ - .6 && w > z0_ + .6 && w < z1_ - .6) return true; } } }
  return false;
}
function rues(jeu, b, u, v, n = 2) {
  const [x, z] = monde(b, u, v), T = (jeu.lieux_?.().toits || []).map(q => [Math.hypot(q.x - x, q.z - z), q]).filter(q => q[0] > 9 && q[0] < 64).sort((p, q) => p[0] - q[0]), R = [];
  // une maison voisine par chemin, un peu espacées ; jamais par un détour, ni au travers d'une porte ou d'un champ
  for (let k = 0, essais = 0; k < T.length && R.length < n && essais < 14; essais++) { const q = T[k][1], d = (q.d || q.r || 6) / 2 + 1.4, P = chemin(x, z, q.x + S(q.ry || 0) * d, q.z + C(q.ry || 0) * d, 1), W = P?.length && [[x, z], ...P.map(p => [p[0], p[1]])]; const bon = W && mesurer(W).l < T[k][0] * 1.7 + 8 && !coupe(jeu, W, b); if (bon) R.push(W.reverse()); k += bon && T.length > 8 ? 3 : 1; }
  if (!R.length) { const [a, c] = monde(b, u * 1.9, v * 1.5); R.push([[a, c], [x, z]]); } ROUTES.get(b)?.push(...R); return R;
}

/* ---------- une scène ---------- */
class Scene {
  constructor(jeu, b) { this.jeu = jeu; this.b = b; this.y = b.mesh?.position.y ?? b.y ?? 0; this.gens = []; this.objets = []; this.n = 0; this.graine = Math.round(Math.abs(b.x * 13 + b.z * 7)) % 997; this.peur = null; this.calme = null; this.h = null; this.flux = {}; }
  // un point du bâtiment, en mètres du monde
  p(u, v, y) { const [x, z] = monde(this.b, u, v); return y === undefined ? [x, z] : [x, z, this.y + y]; }
  // o.de : par où il entre (une rue, ou une liste de points) ; o.par : les points du bâtiment ; o.tours : quand il vient et s'en va ; o.jouer : ce qu'il fait une fois en place
  ajouter(geo, o) { const k = this.graine + this.n++, a = quidam(this.jeu, geo, k, o.teinte, o.e); Object.assign(a, o.plus); a.T_ = mesurer([...o.de, ...o.par]); a.D = mesurer(o.de).l + Math.hypot(o.par[0][0] - o.de[o.de.length - 1][0], o.par[0][1] - o.de[o.de.length - 1][1]); a.tours = o.tours; a.rang = o.rang || 0; a.esp = o.esp ?? ESP; a.vite = o.vite || VITE; a.jouer = o.jouer; a.marche = o.marche; a.leger = o.leger; this.gens.push(a); return a; }
  // une file : chacun a son rang, le premier entré va le plus loin et sort le dernier
  rangs(L, cle) { const n = {}; for (const a of L) { a.rang = n[cle(a)] = (n[cle(a)] ?? -1) + 1; } for (const a of L) a.max = n[cle(a)]; }
  // un jeu ne commence que si tous sont en place, et seulement s'ils ont le temps de le finir
  prets(G, c, CY) { return this.peur === null && G.every(a => a.depuis > c && a.reste > CY - c - 1.5); }
  passe(t) { return this.h !== null && this.h < t && this.jeu.heure >= t && this.jeu.heure - this.h < 2; } // cet instant vient d'arriver
  son(k) { if (!this.jeu.muet_) this.jeu.son.jouer(k, this.b.x, this.b.z); }
  bruit(k, v = 1, ton = 1) { const s = this.jeu.son; if (this.jeu.muet_ || !s.c || s.muet) return; const f = s.vol(this.b.x, this.b.z) * v; if (f > .02) s.echantillon(k, f, ton, s.pan(this.b.x, this.b.z)); }
  maj(dt, out, loin) {
    const h = this.jeu.heure, t = this.jeu.t; this.dt = dt; this.avant?.(h, dt, out);
    for (const a of this.gens) {
      let s = -1, sens = 1, arr = 0, dep = 0; for (const [t0, t1] of a.tours) { const e = (h - t0 - a.rang * a.esp) * a.vite + a.D, q = (t1 + ((a.max || 0) - a.rang) * a.esp - h) * a.vite + a.D, m = Math.min(e, q); if (m > s) { s = m; sens = q < e ? -1 : 1; arr = e; dep = q; } }
      if (this.peur === null) a.Tf = null; let T = a.T_; let l = T.l, court = false;
      // l'ennemi approche : on se lève et l'on court chez soi
      if (this.peur !== null) { const d = (t - this.peur - .2 - hz(a.k + .7) * .9) * 3.5; if (a.sP === undefined) { a.sP = Math.min(s, l); if (s >= l && a.vu) { a.Tf = mesurer([...T.P, [a.x, a.z, a.y]]); a.sP = a.Tf.l; } } /* il part de là où il est */ if (a.Tf) { T = a.Tf; l = T.l + .01; if (s >= a.T_.l) s = l; } if (a.sP - d < s) { s = Math.min(a.sP, a.sP - d); sens = -1; court = d > 0; } } else a.sP = undefined;
      if (this.calme !== null) { const e = (t - this.calme - a.rang * a.esp) * a.vite + a.D; if (e < s) { s = e; sens = 1; } arr = Math.min(arr, e); }
      a.depuis = (arr - l) / a.vite; a.reste = (dep - l) / a.vite; // en place depuis, et encore pour
      if (s <= 0) { a.vu = 0; a.torche = null; continue; }
      a.court = court; if (a.mx < 1) a.mx = Math.min(1, a.mx + dt * (a.fondu || 3.4));
      if (s < l) { suivre(T, s); this.placer(a, O.x, O.y, O.z, sens > 0 ? O.cap : O.cap + Math.PI, dt, 7); a.v = court ? 3.5 : a.vite; if (court) this.geste(a, 'vCourse', s / (PAS_C * a.ech) * sens); else if (a.marche) a.marche(a, s * sens, h, dt); else this.geste(a, 'vMarche', s / (PAS_M * a.ech) * sens); }
      else { a.v = 0; a.jouer(a, h, (s - l) / a.vite, dt, sens); }
      if (loin < 75 && !a.assis) this.jeu.souffler(a, dt); a.vu = 1; out.push(a);
    }
    this.apres?.(h, dt, out); this.h = h;
  }
  placer(a, x, y, z, cap, dt, k = 5) { a.x = x; a.y = y; a.z = z; a.cap = a.vu ? a.cap + tour(cap - a.cap) * Math.min(1, dt * k) : cap; }
  geste(a, c, ph) { if (a.clB !== c) { if (a.vu) { a.clA = a.clB; a.phA = a.phB; a.mx = 0; } a.clB = c; } a.phB = ph; }
  feu(a, on) { a.range = !on; /* sa torche remplace l'arme */ if (!on) { if (a.torche) a.torche = null; return; } const T = a.torche ??= { v: a.vu ? 0 : 1, k: 0, t: -1, x: 0, z: 0, u: 0, w: 0 }; T.v = Math.min(1, T.v + this.dt * 1.4); }
  // assis : il arrive au bord de la marche, se tourne, et s'assied
  asseoir(a, h, t, dt, G) { const k = lisse(t, .15, 1.0), [x, z, y] = a.place, P = a.T_.P[a.T_.P.length - 1]; a.assis = t > 1.4; this.placer(a, mel(P[0], x, k), mel(P[2] ?? y, y, k), mel(P[1], z, k), a.face, dt, 6); a.fondu = 2.2; if (t < .3) this.geste(a, 'vRepos', 0); else this.geste(a, G[0], G[1]); }
}

/* ================= LE THÉÂTRE ================= */
// O, le centre de l'orchestre, est à 1,5 m devant le centre du bâtiment ; un angle de 0 regarde la scène depuis le milieu des gradins
const OZ = 1.5, EDGE = 3.95, ALLEES = [-1.29, -.43, .43, 1.29], R_RONDE = 2.6, N_RONDE = 12, SOL_O = .12, ESTRADE_Y = .9;
const T_ = { rep: [22, 322], public: [352, 672], choeur: [392, 540], acteurs: [404, 534], dieu: [548, 664], ronde: [563, 660] }, CYCLE_R = 39.6, PAS_T = 1.2;
function theatre(jeu, b) {
  const F = new Scene(jeu, b), Q = (a, r, y) => F.p(S(a) * r, OZ - C(a) * r, y), cap = a => (b.ry || 0) + a, detail = DETAIL;
  const porte = e => [F.p(e * 13.4, 4.1), F.p(e * 8, 3.95), F.p(e * 4.9, 3.75)], R = { 1: rues(jeu, b, 13.4, 4.1), '-1': rues(jeu, b, -13.4, 4.1) }, rue = (e, k) => R[e][k % R[e].length];
  /* ----- le public : les premiers gradins se remplissent d'abord, et le fond de chaque rangée avant le bord de l'allée ----- */
  { const L = []; for (let k = 0; k < 6; k++) { const r = 4.6 + k * 1.05 + .32, da = .82 / r; for (let a = -1.58; a <= 1.58; a += da) { const al = ALLEES.reduce((m, q) => Math.abs(q - a) < Math.abs(m - a) ? q : m), e = Math.abs(al - a); if (k && e < .086 + .30 / r) continue; L.push({ k, a, r, al, e, n: k * .26 + Math.abs(a) * .42 + hz(L.length + F.graine) * .9 }); } }
    L.sort((p, q) => p.n - q.n); L.length = Math.min(L.length, Math.round(58 * detail)); L.sort((p, q) => p.k - q.k || q.e - p.e);
    L.forEach((q, i) => {
      const e = q.al > 0 ? 1 : -1, y = q.k ? q.k * .52 : .06, rs = q.k ? 4.6 + q.k * 1.05 - .27 : 4.12, arc = [], dep = 2.0 * e; const but = q.k ? q.al : q.a; for (let a = dep, n = Math.max(1, Math.ceil(Math.abs(dep - but) / .24)), j = 0; j <= n; j++) arc.push(Q(mel(a, but, j / n), EDGE, SOL_O));
      if (q.k) { arc.push(Q(q.al, 4.4, SOL_O)); for (let j = 1; j < q.k; j++) arc.push(Q(q.al, 4.6 + (j - 1) * 1.05 + .5, j * .52)); for (let n = Math.max(1, Math.ceil(q.e / .2)), j = 0; j <= n; j++) arc.push(Q(mel(q.al, q.a, j / n), rs, y)); } else arc.push(Q(q.a, rs, SOL_O));
      const matin = i % 7 === 3 && q.k < 3, g = PUBLIC[(i * 3 + F.graine) % PUBLIC.length], a = F.ajouter(q.k ? g : i % 2 ? 'ancien' : 'matrone', { de: rue(e, i >> 1), par: [...porte(e), ...arc], tours: matin ? [[40 + i * .3, 300], T_.public] : [T_.public], leger: 2.2, marche: retour, jouer: public_ }); a.e_ = e; a.place = Q(q.a, q.r, y); a.face = cap(-q.a); a.h_ = hz(i + .5); a.lampe = i % 7 === 0;
    }); F.rangs(F.gens, a => a.e_); }
  // ceux qui rentrent la nuit portent une torche pour tout le groupe
  function retour(a, s, h) { const nuit = a.lampe && h > 560; F.feu(a, nuit); F.geste(a, nuit ? 'fMarcheT' : 'vMarche', s / (PAS_M * a.ech)); }
  function public_(a, h, t, dt) {
    const q = a.h_, u = h * .17 + q * 7, fete = F.joie || 0; let G; F.feu(a, false); if (fete > q * .9) G = q < .30 ? ['fAcclame', h * .95 + q] : ['fBat', h * 1.15 + q]; else if ((Math.floor(h / 17 + q * 9) + (q * 10 | 0)) % 3 === 0) G = ['fEcoute', h * .16 + q]; else G = ['fAssis', h * .13 + q]; F.asseoir(a, h, t, dt, G);
  }
  /* ----- le chœur tragique : deux demi-chœurs entrent chacun par son côté ----- */
  const MAITRE = [0, -1.55], voile = [.47, .30, .10];
  for (const e of [-1, 1]) for (const [i, [u, v]] of [[2.15, 2.75], [.98, 2.75], [2.15, 1.5], [1.02, 1.5], [2.1, .25], [.95, .25]].sort((p, q) => p[0] - q[0]).entries()) { const a = F.ajouter('ancien', { de: rue(e, 0), par: [...porte(e), F.p(e * 3.3, 3.45, SOL_O), F.p(e * u, v, SOL_O)], tours: [T_.rep, T_.choeur], rang: i, teinte: voile, e: 1, jouer: choriste }); a.max = 5; a.masque = ['masqueF']; }
  function choriste(a, h, t, dt) {
    const P = a.T_.P[a.T_.P.length - 1], rep = h < 350; a.objets = rep ? null : a.masque; const c = (h % 48) / 48, ode = rep ? c < .8 : F.ode; const face = rep || F.ode ? Math.PI : F.parle ?? 0; F.placer(a, P[0], P[2], P[1], cap(0) + (rep ? Math.PI : F.ode && F.vers < .5 ? Math.PI : 0), dt, 3.2); a.fondu = 2.2;
    if (!ode || t < .6) F.geste(a, 'vRepos', h * .15 + a.k * .13); else if (c % .4 < .24) F.geste(a, 'fChoeur', h / 4.2); else F.geste(a, 'fSupplie', h / 4.8);
  }
  F.ajouter('ancien', { de: rue(1, 0), par: [...porte(1), F.p(3.6, 2.4, SOL_O), F.p(2.9, -.9, SOL_O), F.p(...MAITRE, SOL_O)], tours: [[16, 336]], e: 1.02, plus: { objets: ['baton'] }, jouer: (a, h, t, dt) => { const [x, z, y] = F.p(...MAITRE, SOL_O); F.placer(a, x, y, z, cap(0), dt, 4); F.geste(a, h % 48 < 38 ? 'fMaitre' : 'vParle', h / 4.2); } });
  // le joueur d'aulos mène le chœur, puis se tient entre l'autel et la scène
  F.ajouter('ouvrier', { de: rue(-1, 0), par: [...porte(-1), F.p(-3.3, 3.5, SOL_O), F.p(-.2, 3.75, SOL_O), F.p(0, 3.05, SOL_O)], tours: [[18, 330], [388, 544]], e: 1, teinte: [.30, .10, .20], plus: { objets: ['aulos'] }, marche: (a, s) => F.geste(a, 'fMarcheA', s / (PAS_M * a.ech)), jouer: (a, h, t, dt) => { const [x, z, y] = F.p(0, 3.05, SOL_O); F.placer(a, x, y, z, cap(Math.PI), dt, 4); F.geste(a, 'fAulos', h / 4.2); } });
  /* ----- trois acteurs, jamais plus (Aristote, Poétique, 1449a) : Dionysos, le roi Penthée, le vieux devin Tirésias ; ils montent sur l'estrade par les marches du côté ----- */
  for (const [i, [e, u, masque, teinte, objets]] of [[1, 1.95, 'masqueD', [.62, .40, .08], ['masqueD', 'thyrse']], [-1, -1.95, 'masqueR', [.16, .22, .42], ['masqueR']], [-1, -.15, 'masqueV', [.60, .57, .50], ['masqueV', 'baton']]].entries()) {
    const a = F.ajouter('ancien', { de: rue(e, 1), par: [F.p(e * 13.4, 4.1), F.p(e * 9.2, 4.6), F.p(e * 8.3, 7.9), F.p(e * 7.55, 7.9, 0), F.p(e * 6.45, 7.9, ESTRADE_Y), F.p(e * 6.15, 7.5, ESTRADE_Y), F.p(e * 6.1, 5.95, ESTRADE_Y), F.p(e * 3.3, 5.15, ESTRADE_Y), F.p(u, 5.1, ESTRADE_Y)], tours: [T_.acteurs], rang: i === 1 ? 2 : i, teinte, e: 1.03, plus: { objets }, marche: objets.includes('thyrse') ? (a, s) => F.geste(a, 'fMarcheT', s / (PAS_M * a.ech)) : null, jouer: acteur }); a.max = 2; a.i_ = i; a.u_ = u; a.baton = objets.includes('thyrse');
  }
  const PARLE = [0, 1, 0, 2, 1, 0, 1, 2];
  function acteur(a, h, t, dt) { // un seul parle à la fois ; les autres le regardent, et le chœur répond entre deux scènes
    const n = Math.floor(h / 7.5), qui = F.ode ? -1 : PARLE[n % PARLE.length], [x, z, y] = F.p(a.u_, 5.1, ESTRADE_Y), U = [1.95, -1.95, -.15], vers = qui < 0 ? Math.PI : qui === a.i_ ? Math.PI + S(n * 2.1) * .35 : Math.PI - Math.sign(U[qui] - a.u_) * .95; F.placer(a, x, y, z, cap(vers), dt, 3); a.fondu = 2;
    if (a.baton) F.geste(a, 'fReposT', h * .15); else if (qui === a.i_) F.geste(a, a.objets.includes('baton') ? 'fMaitre' : 'fDeclame', h / (a.objets.includes('baton') ? 5 : 7.5)); else if (a.i_ === 1 && n % 5 === 2) F.geste(a, 'fAccable', h * .18); else F.geste(a, 'vRepos', h * .15 + a.i_ * .3);
  }
  /* ----- la nuit : Dionysos entre aux flambeaux ; deux éphèbes devant, deux derrière ----- */
  const EPH = [[-.86, 3.72], [.86, 3.72], [-1.98, 3.55], [1.98, 3.55]], lin = [.62, .58, .50];
  const ephebes = EPH.map(([an, r], i) => { const arc = []; for (let n = Math.max(1, Math.ceil(Math.abs(2.0 - an) / .24)), j = 0; j <= n; j++) arc.push(Q(mel(2.0, an, j / n), r, SOL_O)); const a = F.ajouter(i % 2 ? 'ouvrier' : 'villageois', { de: rue(1, 0), par: [...porte(1), ...arc], tours: [T_.dieu], rang: 0, teinte: lin, e: 1, marche: (a, s) => { F.feu(a, true); F.geste(a, 'fMarcheT', s / (PAS_M * a.ech)); }, jouer: (a, h, t, dt) => { const P = a.T_.P[a.T_.P.length - 1]; F.feu(a, true); F.placer(a, P[0], P[2], P[1], cap(-an), dt, 4); F.geste(a, 'fReposT', h * .15 + i * .21); } }); a.rang = [0, 1.3, 5.2, 6.5][i]; a.max = 6.5; return a; });
  const DIEU = [0, 2.95], porteurs = [-1, 1].map(e => { const a = F.ajouter('ouvrier', { de: rue(1, 0), par: [...porte(1), F.p(3.2, 3.2, SOL_O), F.p(DIEU[0] + e * 1.35, DIEU[1], SOL_O)], tours: [T_.dieu], teinte: lin, e: 1, marche: (a, s) => F.geste(a, 'fPorte', s / (PAS_M * a.ech)), jouer: (a, h, t, dt) => { const [x, z, y] = F.p(DIEU[0] + e * 1.35, DIEU[1], SOL_O); F.placer(a, x, y, z, cap(t < 1.2 ? -Math.PI / 2 : -e * Math.PI / 2), dt, 3.4); F.geste(a, t < 1.1 ? 'fPorteR' : 'vPrie', t < 1.1 ? 0 : h * .22 + e * .2); } }); a.rang = e < 0 ? 2.4 : 2.4 + 2.7 / VITE / ESP; a.max = 6.5; return a; });
  const statue = { x: 0, y: 0, z: 0, cap: 0, ech: 1.15 }; F.objets.push(['xoanon', statue]);
  F.apres = h => { // la statue est portée par les deux hommes, puis posée à terre devant l'autel, face au public
    const [p, q] = porteurs; statue.vu = !!(p.vu && q.vu) && !p.court; if (!statue.vu) return; const t = p.v ? 0 : 1, [x, z, y] = F.p(...DIEU, SOL_O), bas = F.bas = borne((F.bas ?? (t ? 1 : 0)) + (t && !p.v && !q.v ? .02 : -.03), 0, 1), k = lisse(bas); statue.x = (p.x + q.x) / 2; statue.z = (p.z + q.z) / 2; statue.y = mel((p.y + q.y) / 2 + .78 * TAILLE, y, k); const c = Math.atan2(p.x - q.x, p.z - q.z); statue.cap = mel(0, 1, 1) * (c - Math.PI / 2); if (k > .5) statue.cap = cap(Math.PI); if (k > .98) { statue.x = x; statue.z = z; }
  };
  /* ----- la ronde : jeunes filles et jeunes gens, la main dans la main ; l'aède au milieu ----- */
  const ROBES = [[.66, .62, .54], [.60, .40, .10], [.62, .52, .44]]; for (let i = 0; i < N_RONDE; i++) {
    const f = i % 2, n0 = i / N_RONDE * TAU, arc = []; for (let n = Math.max(1, Math.ceil((TAU - n0) / .26)), j = 0; j <= n; j++) { const q = 1.55 + (TAU - n0) * j / n; arc.push(F.p(S(q) * R_RONDE, OZ + C(q) * R_RONDE, SOL_O)); }
    const a = F.ajouter(f ? (i % 4 === 1 ? 'villageoise' : i === 3 ? 'matrone' : 'villageoise') : 'ouvrier', { de: rue(1, 1), par: [...porte(1), ...arc], tours: [T_.ronde], rang: i, teinte: ROBES[(i >> 1) % 3], e: 1, jouer: danseur }); a.max = N_RONDE - 1; a.n0 = 1.55 - n0;
  }
  function danseur(a, h, t, dt) {
    const c = h - DEBUT_R, q = ((c % CYCLE_R) + CYCLE_R) % CYCLE_R, on = c >= 0 && h < FIN_R, L = PAS_R * TAILLE / R_RONDE; let d = 0, clip = 'fEpode', ph = 0;
    if (on && q < 14.4) { ph = q / PAS_T; d = -L * ph; clip = 'fRondeG'; } else if (on && q < 28.8) { ph = (q - 14.4) / PAS_T; d = -L * (12 - ph); clip = 'fRondeD'; } else if (on) ph = (q - 28.8) / 3.6; const an = a.n0 + d, [x, z, y] = F.p(S(an) * R_RONDE, OZ + C(an) * R_RONDE, SOL_O); F.placer(a, x, y, z, cap(0) + an + Math.PI, dt, t < 1 ? 5 : 40); a.v = on && q < 28.8 ? .5 : 0; a.fondu = 4; F.geste(a, clip, ph);
  }
  const DEBUT_R = T_.ronde[0] + N_RONDE * ESP + 9, FIN_R = DEBUT_R + 2 * CYCLE_R;
  F.ajouter('villageois', { de: rue(1, 0), par: [...porte(1), F.p(2.9, 2.4, SOL_O), F.p(1.25, 1.35, SOL_O)], tours: [[546, 667]], e: 1, teinte: [.50, .30, .08], plus: { objets: ['phorminx'] }, jouer: (a, h, t, dt) => { const [x, z, y] = F.p(1.25, 1.35, SOL_O); F.placer(a, x, y, z, cap(Math.PI * .86), dt, 4); F.geste(a, 'fLyre', h / 4.8); } });
  /* ----- ce que tout le monde partage : quand le chœur chante, quand le public applaudit ----- */
  F.avant = h => {
    const c = h % 48, b_ = (x, d) => h > x && h < x + d ? 1 - lisse(h, x + d * .6, x + d) : 0; F.ode = h > T_.choeur[0] + 8 && c > 26; F.vers = c > 37 ? 1 : 0; F.joie = Math.max(b_(398, 6), b_(440, 5), b_(488, 5), b_(530, 12), b_(558, 7), b_(DEBUT_R + 29, 9), b_(FIN_R - 2, 12), h > DEBUT_R && h < FIN_R ? .30 : 0);
    if (F.passe(531) || F.passe(FIN_R - 1)) F.son('hourra');
    if (h > DEBUT_R && h < FIN_R) { const n = Math.floor((h - DEBUT_R) / (PAS_T / 2)); if (n !== F.note) { F.note = n; corde(F, n); } }
  };
  return F;
}
// la phorminx : une vraie harpe, cinq cordes ; une phrase qui monte et redescend, sur le pas des danseurs
const AIR = [0, -1, 2, 1, 3, -1, 2, -1, 4, -1, 3, 2, 1, -1, 2, -1, 0, -1, 2, 3, 4, -1, 6, -1, 4, 3, 2, -1, 1, -1, 0, -1];
function corde(F, n) { const i = AIR[n % AIR.length], s = F.jeu.son; if (i < 0 || F.jeu.muet_ || !s.c || s.muet) return; const v = s.vol(F.b.x, F.b.z); if (v > .04) s.echantillon('corde' + (1 + i % 5), .34 * v, i > 4 ? 2 : 1, s.pan(F.b.x, F.b.z)); }

/* ================= LE STADE ================= */
const Y_P = .08, DEPART = -9.0, BUT = 6.2, ARRET = 8.1, COULOIRS = [-2.1, -.7, .7, 2.1], V_S = 5.6, AUTEL_S = [8.95, 0];
const S_ = { jour: [26, 372], public: [384, 684], course: [404, 532], flambeaux: [548, 676] }, CY_C = 40, CY_F = 41;
function stade(jeu, b) {
  const F = new Scene(jeu, b), cap = a => (b.ry || 0) + a, detail = DETAIL, EST = Math.PI / 2, OUEST = -Math.PI / 2;
  const R = { 1: rues(jeu, b, -13, 3.1), '-1': rues(jeu, b, -13, -3.1) }, rue = (e, k) => R[e][k % R[e].length], porte = e => [F.p(-13, e * 3.1), F.p(-11.2, e * 3.2, Y_P)];
  /* ----- le public : chaque rangée se remplit par le haut, en montant les degrés comme des marches ----- */
  { const L = []; for (const e of [-1, 1]) for (let k = 0; k < 4; k++) for (let x = -8.6 + (k % 2) * .4; x < 8.4; x += .84) L.push({ e, k, x, n: Math.abs(x) * .05 + (3 - k) * .10 + hz(L.length * 1.7 + F.graine) }); L.sort((p, q) => p.n - q.n); L.length = Math.min(L.length, Math.round(56 * detail)); L.sort((p, q) => q.k - p.k || q.x - p.x);
    L.forEach((q, i) => { const { e, k, x } = q, z = 3.91 + k * .95 + .34, y = k ? k * .55 : .03, P = [...porte(e), F.p(x - .3, e * 3.3, Y_P)]; for (let j = 0; j < k; j++) P.push(F.p(x, e * (3.91 + j * .95 + .42), .55 + j * .55)); if (!k) P.push(F.p(x, e * 3.5, Y_P)); const a = F.ajouter(PUBLIC[(i * 3 + F.graine) % PUBLIC.length], { de: rue(e, i >> 1), par: P, tours: i % 6 === 2 ? [[50, 352], S_.public] : [S_.public], leger: 2.2, marche: retour, jouer: public_ }); a.e_ = e; a.place = F.p(x, e * z, y); a.face = cap(e > 0 ? Math.PI : 0); a.h_ = hz(i + .31); a.lampe = i % 7 === 1; }); F.rangs(F.gens, a => a.e_); }
  function retour(a, s, h) { const nuit = a.lampe && h > 560; F.feu(a, nuit); F.geste(a, nuit ? 'fMarcheT' : 'vMarche', s / (PAS_M * a.ech)); }
  function public_(a, h, t, dt) { const q = a.h_, j = F.joie || 0; let G; F.feu(a, false); if (j > q * .95) G = q < .5 ? ['fAcclame', h * (1 + .2 * q) + q] : ['fBat', h * 1.2 + q]; else G = (Math.floor(h / 15 + q * 9) + (q * 10 | 0)) % 3 ? ['fAssis', h * .14 + q] : ['fEcoute', h * .16 + q]; F.asseoir(a, h, t, dt, G); }
  /* ----- le jour : deux lutteurs, un lanceur de disque, deux coureurs, le maître avec son bâton ----- */
  const ocre = [.50, .34, .18], LU = [-1.2, -.9], LUT = []; for (const e of [-1, 1]) (LUT.push(F.ajouter('ouvrier', { de: rue(-1, 0), par: [...porte(-1), F.p(LU[0] + e * .7, LU[1] - .1 * e, Y_P)], tours: [S_.jour], rang: e > 0 ? 0 : 1, teinte: ocre, e: 1, jouer: (a, h, t, dt) => { const c = F.prets(LUT, h % 34, 34) ? h % 34 : 30, on = c < 25, d = LUTTE * TAILLE / 2, w = -TOUR_L * TAILLE / d * (c / 2.1), th = on ? w : w * 0; const q = e > 0 ? 0 : Math.PI, k = on ? lisse(c, 0, 1) : 0, u = S(th + EST + q) * mel(.7, d, k), v = C(th + EST + q) * mel(.7, d, k), fin = lisse(c, 25, 26.5), [x, z, y] = F.p(LU[0] + (on ? u : mel(S(w + EST + q) * d, e * .7, fin)), LU[1] + (on ? v : mel(C(w + EST + q) * d, 0, fin)), Y_P); F.placer(a, x, y, z, cap((on ? th : w * (1 - fin)) + EST + q + Math.PI), dt, on ? 30 : 5); a.fondu = 3; F.geste(a, on && c > .5 ? 'fLutte' : 'fSouffle', on ? c / 2.1 : h * .3 + e * .2); } })), LUT.at(-1).max = 1);
  const DQ = [-7.6, 2.45], disque = { x: 0, y: 0, z: 0, cap: 0, ech: TAILLE }; F.objets.push(['disque', disque]); const lanceur = F.ajouter('ouvrier', { de: rue(1, 0), par: [...porte(1), F.p(...DQ, Y_P)], tours: [S_.jour], teinte: [.40, .22, .12], e: 1.03, jouer: (a, h, t, dt) => { // il lance, suit le disque des yeux, va le chercher et revient
    const c = F.prets([a], h % 30, 30) ? h % 30 : 29.5, T1 = 3.0, L = 11.2, va = 5.2, dm = L / 1.5; let u = 0, sens = 1; const [x0, z0, y] = F.p(...DQ, Y_P); a.objets = c < T1 * LACHER || c > va + dm ? ['disque'] : null; a.c_ = c; if (c > va) { const q = c - va; u = q < dm ? q * 1.5 : Math.max(0, L - (q - dm) * 1.5); sens = q < dm ? 1 : -1; } const [x, z] = F.p(DQ[0] + u, DQ[1]); const marche = c > va && u > 0; F.placer(a, x, y, z, cap(marche && sens < 0 ? OUEST : EST), dt, 5); a.v = marche ? 1.5 : 0; a.fondu = 4; if (c < T1) F.geste(a, 'fDisque', c / T1); else if (marche) F.geste(a, 'vMarche', u * sens / (PAS_M * a.ech)); else F.geste(a, 'vRepos', h * .15); } });
  const COU = []; for (const [i, v] of [-3.0, -2.3].entries()) (COU.push(F.ajouter(i ? 'villageois' : 'ouvrier', { de: rue(-1, 1), par: [...porte(-1), F.p(DEPART, v, Y_P)], tours: [S_.jour], rang: i, teinte: [[.20, .28, .40], [.54, .50, .40]][i], e: .98 + .03 * i, jouer: (a, h, t, dt) => { const c = (h + 11) % 26; courir(a, h, F.prets(COU, c, 26) ? c : 0, v, 3.5 + i * .25, i, dt, 26); } })), COU.at(-1).max = 1);
  F.ajouter('ancien', { de: rue(-1, 0), par: [...porte(-1), F.p(-3.9, -1.9, Y_P)], tours: [S_.jour], rang: 2, e: 1.02, teinte: [.56, .36, .10], plus: { objets: ['baton'] }, jouer: (a, h, t, dt) => { const [x, z, y] = F.p(-3.9, -1.9, Y_P); F.placer(a, x, y, z, cap(1.15), dt, 3); F.geste(a, 'fMaitre', h / 5); } });
  // une course : le départ debout, l'élan, la ligne, on souffle, on revient en marchant
  function courir(a, h, c, v, duree, rang, dt, CY, gagne) {
    const T0 = 4, y = Y_P, D = BUT - DEPART, k = (c - T0) / duree, T1 = T0 + duree, T2 = T1 + .75, frein = ARRET - BUT - (rang % 3) * .35, retour = (D + frein) / VITE, T3 = CY - retour - .6; let u = 0, clip = 'fPret', ph = h * .3 + a.k * .2, sens = 1; a.v = 0;
    if (c < T0) clip = c < 1.6 ? 'vRepos' : 'fPret'; else if (c < T1) { const e = k < .14 ? k * k / .28 : k - .07; u = D * e / .93; clip = 'sprint'; ph = u / (PAS_S * a.ech); a.v = D / duree; } else if (c < T2) { const q = (c - T1) / .75; u = D + frein * (1 - (1 - q) ** 2); clip = 'vCourse'; ph = (u - D) / (PAS_C * a.ech); a.v = 3; } else if (c < T3) { u = D + frein; clip = gagne ? 'vCri' : 'fSouffle'; ph = h * (gagne ? .9 : .33) + a.k * .1; } else { const q = Math.min(retour, c - T3); u = (D + frein) * (1 - q / retour); sens = q < retour ? -1 : 1; clip = q < retour ? 'vMarche' : 'vRepos'; ph = q < retour ? q * VITE / (PAS_M * a.ech) : 0; a.v = q < retour ? VITE : 0; }
    const [x, z] = F.p(DEPART + u, v); F.placer(a, x, F.y + y, z, cap(sens < 0 ? OUEST : EST), dt, 5); a.fondu = 5; F.geste(a, clip, ph);
  }
  /* ----- le soir : la course du stade, quatre coureurs de front ----- */
  const N_C = Math.floor((S_.course[1] - S_.course[0] - 8) / CY_C), LAINES = [[.56, .50, .38], [.16, .26, .42], [.26, .34, .14], [.58, .36, .08]];
  const SOIR = []; COULOIRS.forEach((v, i) => { const a = F.ajouter(i % 2 ? 'villageois' : 'ouvrier', { de: rue(i < 2 ? -1 : 1, 0), par: [...porte(i < 2 ? -1 : 1), F.p(DEPART, v, Y_P)], tours: [[S_.course[0], S_.course[1] + 14]], rang: i % 2, teinte: LAINES[i], e: .98 + .02 * i, jouer: (a, h, t, dt) => { const d = h - S_.course[0] - 8, n = Math.floor(d / CY_C), c = d - n * CY_C; if (!i) F.okC = n >= 0 && n < N_C && F.prets(SOIR, c, CY_C); if (!F.okC) return courir(a, h, 0, v, 3, i, dt, CY_C); const r = (i * 3 + n * 5 + F.graine) % 4; courir(a, h, c, v, 2.95 + r * .17, i, dt, CY_C, r === 0); } }); a.max = 1; SOIR.push(a); });
  /* ----- la nuit : trois équipes de trois ; la torche passe de main en main, et le premier allume l'autel ----- */
  const PISTES = [-2.1, 0, 2.1], X0 = -8.3, X1 = 6.9, V_F = 4.9, LEG = (X1 - X0) / V_F, N_F = Math.floor((S_.flambeaux[1] - S_.flambeaux[0] - 5) / CY_F);
  const RELAIS = []; PISTES.forEach((v, q) => { for (let j = 0; j < 3; j++) { const est = j === 1, x0 = est ? X1 + .35 : X0 - (j ? .35 : 0), dz = j === 1 ? .55 : j === 2 ? -.55 : 0, e = v < 0 || !v && j % 2 ? -1 : 1; const a = F.ajouter(j % 2 ? 'villageois' : 'ouvrier', { de: rue(e, j), par: [...porte(e), F.p(x0, v + dz, Y_P)], tours: [[S_.flambeaux[0] - 15, S_.flambeaux[1] + 18]], rang: j + (v ? 0 : 3), teinte: LAINES[q + (q > 1 ? 1 : 0)], e: 1, jouer: (a, h, t, dt) => relais(a, h, q, j, v, dz, x0, dt) }); a.max = 5; RELAIS.push(a); } });
  function relais(a, h, q, j, v, dz, x0, dt) {
    const d = h - S_.flambeaux[0] - 7, n = Math.floor(d / CY_F), c = n < 0 || n >= N_F || !(F.okF = F.prets(RELAIS, d - n * CY_F, CY_F)) ? -1 : d - n * CY_F, r = (q * 2 + n * 7 + F.graine) % 3, leg = LEG * (1 + r * .045), T0 = 3.5, dep = T0 + j * leg, arr = dep + leg, mort = r === 2 && n % 2 === 1, tM = T0 + 2.45 * leg; // à une course sur deux, la torche des derniers s'éteint : ils ont perdu
    let u = x0, w = v + dz, clip = 'vRepos', ph = h * .15 + a.k * .13, torche = false, face = j === 1 ? OUEST : EST; a.v = 0; const Xf = j === 1 ? X0 + .1 : j === 2 ? r ? 6.9 - r * .8 : AUTEL_S[0] - .82 : X1 - .1, W1 = j === 2 && !r ? AUTEL_S[1] : v, lg = Math.hypot(Xf - x0, W1 - w), fin = CY_F - 2, rt = lg / VITE;
    if (c >= 0) { if (c < dep) { clip = c > dep - 2.2 ? 'fPret' : 'vRepos'; torche = j === 0; if (torche) clip = 'fReposT'; } else if (c < arr + .3) { const k = borne((c - dep) / (leg - .15), 0, 1), e = (k < .12 ? k * k / .24 : k - .06) / .94; u = mel(x0, Xf, e); w = mel(w, W1, lisse(e, 0, .25) * (W1 === v ? 1 : 0) + (W1 === v ? 0 : lisse(e, .55, 1))); clip = k < 1 ? 'fCourseT' : 'fReposT'; ph = k < 1 ? e * lg / (PAS_C * a.ech) : 0; torche = true; a.v = k < 1 ? V_F : 0; if (mort && j === 2 && c > tM) torche = false; } else if (c < fin - rt) { u = Xf; w = W1; const g = j === 2 && !r; clip = g ? c < arr + 1.6 ? 'fReposT' : 'vCri' : mort && j === 2 ? 'fAccable' : 'fSouffle'; torche = j === 2 && !mort && c < arr + (g ? 1.6 : 6); if (torche && !g) clip = 'fReposT'; ph = h * (clip === 'vCri' ? .9 : .3) + a.k * .1; if (g) face = EST; } else { const k = borne((c - fin + rt) / rt, 0, 1); u = mel(Xf, x0, k); w = mel(W1, v + dz, lisse(k, .6, 1)); clip = k < 1 ? 'vMarche' : 'vRepos'; ph = k < 1 ? k * lg / (PAS_M * a.ech) : 0; if (k < 1) { face = face === EST ? OUEST : EST; a.v = VITE; } } }
    else if (j === 0) { torche = true; clip = 'fReposT'; }
    const [x, z] = F.p(u, w); F.placer(a, x, F.y + Y_P, z, cap(face), dt, 6); a.fondu = 6; F.feu(a, torche); F.geste(a, clip, ph);
  }
  // quatre éphèbes tiennent la lumière au bord de la piste
  for (const [i, [u, v]] of [[-4.6, 3.42], [3.8, 3.42], [-4.6, -3.42], [3.8, -3.42]].entries()) { const e = Math.sign(v); F.ajouter(i % 2 ? 'villageois' : 'ouvrier', { de: rue(e, 1), par: [...porte(e), F.p(u, v, Y_P)], tours: [[534, 690]], rang: i % 2 ? 0 : 1, teinte: [.62, .58, .50], e: 1, marche: (a, s) => { F.feu(a, true); F.geste(a, 'fMarcheT', s / (PAS_M * a.ech)); }, jouer: (a, h, t, dt) => { const [x, z] = F.p(u, v); F.feu(a, true); F.placer(a, x, F.y + Y_P, z, cap(e > 0 ? Math.PI : 0), dt, 4); F.geste(a, 'fReposT', h * .15 + i * .2); } }).max = 1; }
  const flamme = { flamme: 0, x: 0, y: 0, z: 0, id: 3 };
  F.avant = h => { let j = h > S_.public[0] && h < S_.public[1] ? .12 : 0; F.feuA = 0; const course = (ok, t0, N, CY, a, b, dur) => { const d = h - t0, n = Math.floor(d / CY), c = d - n * CY; if (!ok || n < 0 || n >= N) return -1; if (c > a && c < b + dur) j = Math.max(j, .35 + .65 * lisse(c, a, b) - .9 * lisse(c, b + dur * .5, b + dur)); if (F.passe(t0 + n * CY + b)) F.son('hourra'); return c; }; course(F.okC, S_.course[0] + 8, N_C, CY_C, 4, 7, 9); const c = course(F.okF, S_.flambeaux[0] + 7, N_F, CY_F, 3.5, 3.5 + 3 * LEG + .4, 10), A = 3.5 + 3 * LEG + .7; F.feuA = c > A ? lisse(c, A, A + 1.2) * (1 - lisse(c, CY_F - 3, CY_F - .5)) : 0; F.joie = borne(j, 0, 1); };
  F.apres = (h, dt, out) => {
    if (F.feuA > .02 && F.peur === null) { const [x, z] = F.p(...AUTEL_S); flamme.x = x; flamme.z = z; flamme.y = F.y + 1.12; flamme.flamme = 1.15 * F.feuA; out.push(flamme); }
    // le disque en vol, puis dans le sable
    const c = lanceur.c_ ?? 0, T0 = 3 * LACHER, vol = 1.5; disque.vu = lanceur.vu && !lanceur.objets && lanceur.depuis > 0 && lanceur.reste > 0 && c >= T0; if (disque.vu) { const k = (c - T0) / vol, q = Math.min(1, k), [x, z] = F.p(DQ[0] + .9 + 10.0 * q + (k > 1 ? .5 * lisse(k, 1, 1.5) : 0), DQ[1] + .1); disque.x = x; disque.z = z; disque.y = F.y + (k < 1 ? 2.1 + 6.6 * q - 8.6 * q * q + .03 : .11); disque.cap = h * 9 * (k < 1.4 ? 1 : 0); disque.roul = k < 1 ? .25 * (1 - q) : 0; }
  };
  return F;
}

/* ================= LA MAISON DE DIONYSOS ================= */
const E_T = 1.12, TABLES = [[-2.5, 2.6], [.2, 3.0], [2.8, 2.5]];
const VOIES = [[[[-3.5, 5.0], [-3.75, 2.9]], [[-3.4, 5.0]], [[-1.0, 5.0], [-1.1, 3.4]]], [[[.9, 5.0]], [[1.15, 5.0], [1.35, 3.2]], [[-.75, 5.0], [-.8, 3.6]]], [[[4.7, 4.6], [4.65, 2.5], [3.75, 2.0]], [[1.5, 5.0], [1.6, 3.5]], [[3.4, 5.0]]]];
function taverne(jeu, b) {
  const F = new Scene(jeu, b), cap = a => (b.ry || 0) + a, q = (u, v, y = 0) => F.p(u * E_T, v * E_T, y), R = rues(jeu, b, 0, 7.6, 4), rue = k => R[k % R.length], seuil = [F.p(0, 7.6)];
  /* ----- neuf tabourets autour de trois tables ; les plus au fond s'installent les premiers ----- */
  const ORD = [[0, 0], [2, 0], [1, 1], [0, 2], [1, 2], [2, 1], [2, 2], [0, 1], [1, 0]], GENS = ['ancien', 'villageois', 'villageoise', 'ancien', 'paysanne', 'ouvrier', 'matrone', 'ancien', 'villageoise'];
  ORD.forEach(([t, k], i) => { const [x, z] = TABLES[t], an = k * 2.1 + x, P = q(x + S(an) * 1.1, z + C(an) * 1.1), a = F.ajouter(GENS[i], { de: rue(i), par: [...seuil, ...VOIES[t][k].map(p => q(...p)), q(x + S(an) * 1.42, z + C(an) * 1.42)], tours: i < 4 ? [[62, 330], [388, 668]] : [[388, 668]], rang: i, jouer: convive }); a.max = 8; a.place = P; a.face = cap(an + Math.PI); a.h_ = hz(i + .77); a.objets = ['coupe']; a.sexe = i; });
  function convive(a, h, t, dt) { const s = a.h_, n = Math.floor(h / 12 + s * 5) % 4, bat = h > 420 && n === 3; a.objets = bat ? null : ['coupe']; F.asseoir(a, h, t, dt, bat ? ['fBatTable', h * .85] : n === 1 ? ['fConte', h * .17 + s] : ['fBoit', h / 11 + s]); }
  /* ----- le soir : une joueuse d'aulos, un tambourin, deux danseuses ; au banquet de Callias aussi, on dansait au son de l'aulos (Xénophon, Banquet, II) ----- */
  const poste = (geo, u, v, c, o, rang, jouer) => { const a = F.ajouter(geo, { de: rue(rang), par: [...seuil, F.p(u, v)], tours: [[410, 660]], rang, e: 1, ...o, jouer: (a, h, t, dt) => { const [x, z] = F.p(u, v); F.placer(a, x, hauteur(x, z), z, cap(c), dt, 4); jouer(a, h, t); } }); a.max = 3; return a; };
  poste('villageoise', -4.3, 6.1, 2.5, { teinte: [.60, .40, .10], plus: { objets: ['aulos'] } }, 0, (a, h) => F.geste(a, 'fAulos', h / 4)); poste('paysanne', 4.5, 6.2, -2.4, { teinte: [.46, .22, .14], plus: { objets: ['tambourin'] } }, 1, (a, h) => F.geste(a, 'fTambourin', h / 4));
  poste('villageoise', -1.55, 6.9, Math.PI, { teinte: [.64, .58, .48] }, 2, (a, h) => F.geste(a, h % 24 < 15 ? 'fMenade' : 'vDanse', h / 3)); poste('villageoise', 1.55, 6.9, Math.PI, { teinte: [.16, .26, .40] }, 3, (a, h) => F.geste(a, h % 24 < 15 ? 'fMenade' : 'vDanse', h / 3 + .5));
  /* ----- tard dans la nuit, le cômos : on sort en chantant, torches et thyrses levés, et l'on traverse la cité (Platon, Banquet, 212c et 223b) ----- */
  { const T = jeu.batis.filter(x => x !== b && x.camp && x.pret && !x.mort && !x.trace && (x.genre === 'theatre' || x.genre === 'agora' || x.genre === 'donjon' || x.genre === 'temple' || x.genre === 'stade')).map(x => [Math.hypot(x.x - b.x, x.z - b.z), x]).filter(x => x[0] > 20 && x[0] < 120).sort((p, r) => p[0] - r[0]).slice(0, 2).map(x => x[1]), faire = T => { const P = [...rue(1), F.p(0, 7.8)]; let [x, z] = F.p(0, 7.8);
      for (const t of [...T, b]) { const d = (t.r || 8) + 1.8, l = Math.hypot(x - t.x, z - t.z) || 1, B = t === b ? F.p(1.2, 8.2) : [t.x + (x - t.x) / l * d, t.z + (z - t.z) / l * d], c = chemin(x, z, ...B, 1); if (c?.length) { P.push(...c.map(p => [p[0], p[1]])); [x, z] = P[P.length - 1]; } } P.push(...[...rue(2)].reverse()); return P; };
    let P = null; for (const E of [T, T.slice(0, 1), T.slice(1), []]) { P = faire(E); if (mesurer(P).l < 172 && !coupe(jeu, P, b)) break; } ROUTES.get(b)?.push(P); // deux étapes au plus, et tous rentrés avant l'aube
    const L = mesurer(P).l, t0 = 576, COMOS = [['ouvrier', 'fMarcheT', 1], ['villageoise', 'fMarcheA', 0, ['aulos']], ['villageoise', 'fMarcheT', 0, ['thyrse']], ['ancien', 'vMarche', 0], ['villageois', 'fMarcheT', 1], ['paysanne', 'fMarcheT', 0, ['thyrse']], ['ouvrier', 'vMarche', 0], ['villageoise', 'fMarcheT', 1]];
    F.comos = COMOS.map(([geo, clip, feu, objets], i) => { const a = quidam(jeu, geo, F.graine + 60 + i, ETOFFES[[0, 1, 6, 2, 4, 7, 0, 3][i]], 1); a.T_ = mesurer(P); a.clip = clip; a.porte = feu; a.objets = objets || null; a.i_ = i; return a; });
    F.apres = (h, dt, out) => { if (F.peur !== null) return; for (const a of F.comos) { const s = (h - t0) * 1.3 - (a.i_ >> 1) * 1.55 - (a.i_ % 2) * .35; if (s <= 0 || s >= L) { a.vu = 0; a.torche = null; continue; } suivre(a.T_, s); const c = (a.i_ % 2 ? .48 : -.48), x = O.x + C(O.cap) * c, z = O.z - S(O.cap) * c; F.placer(a, x, hauteur(x, z), z, O.cap, dt, 7); a.v = 1.3; a.mx = 1; F.feu(a, !!a.porte); F.geste(a, a.clip, s / (PAS_M * a.ech)); jeu.souffler(a, dt); a.vu = 1; out.push(a); } }; }
  F.avant = h => { if (h > 420 && h < 655) { const n = Math.floor(h / .5); if (n !== F.note) { F.note = n; if (n % 16 < 12 && n % 2 === 0) F.bruit('tambour', n % 8 ? .035 : .06, 1.9); } } };
  return F;
}

/* ================= CHAQUE IMAGE ================= */
const MONTER = { theatre, stade, taverne };
export const Spectacles = {
  // les scènes que l'on regarde vivent ; les autres ne coûtent rien
  fetes(dt) {
    const out = this.artistes ??= []; out.length = 0; const ob = this.accessoires_ ??= []; ob.length = 0; if (dt < 0 || this.demo || !this.batis || this.heure === undefined) return; const o = this.son.oreille || [0, 0, 40];
    this.fetT = (this.fetT || 0) - dt; if (this.fetT <= 0) { this.fetT = .5; const L = []; for (const b of this.batis) { if (!FETES.has(b.genre) || !b.camp || !b.pret || b.mort || b.trace) continue; const d = Math.hypot(b.x - o[0], b.z - o[1]); if (d < 34 + o[2] * 1.1) L.push([d, b]); } L.sort((p, q) => p[0] - q[0]); this.fetL = L.slice(0, 4).map(q => q[1]); for (const b of this.fetL) { const F = SC.get(b); if (!F) continue; const n = this.batis.length * 1000 + (this.tisV || 0); if (F.bati !== n) { F.bati = n; F.barre = ROUTES.get(b).some(P => coupe(this, P, b)); /* une maison s'est bâtie sur le chemin : on en prendra un autre dès que plus personne ne marche */ } const mal = b.feu > 0 || this.bats.some(q => !q.camp && !q.cache && q.membres.length && !q.haut && Math.hypot(q.x - b.x, q.z - b.z) < b.r + 26); if (mal) { F.calme = null; F.peur ??= this.t; F.sur = this.t; } else if (F.peur !== null && this.t - F.sur > 20) { F.peur = null; F.calme = this.t; } } }
    let neuf = 0; for (const b of this.fetL || []) { if (b.mort) continue; let F = SC.get(b); if (!F) { if (neuf++) continue; /* une seule scène montée par image */ ROUTES.set(b, []); SC.set(b, F = MONTER[b.genre](this, b)); F.bati = this.batis.length * 1000 + (this.tisV || 0); } if (F.b.x !== b.x || F.jeu !== this) { SC.delete(b); continue; } F.maj(dt, out, o[2]); if (F.barre && !neuf && F.peur === null && !F.gens.some(a => a.vu && a.v) && !F.comos?.some(a => a.vu)) { neuf++; SC.delete(b); } for (const q of F.objets) if (q[1].vu) ob.push(q); }
  },
  // les habitants qui sortent le soir prennent place dans le public : on ne les voit plus debout devant les acteurs
  auSpectacle(b) { return FETES.has(b?.genre); },
  entreeFete(b, k) { const e = k % 2 ? 1 : -1; return b.genre === 'theatre' ? monde(b, e * 13.8, 4.1) : b.genre === 'stade' ? monde(b, -13.4, e * 3.1) : monde(b, e * 2, 8.2); },
};
