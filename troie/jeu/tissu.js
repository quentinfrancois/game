// Le tissu de la ville : entre les bâtiments du joueur, les maisons, les étals et les jardins poussent tout seuls.
import * as THREE from '../lib/three.module.min.js';
import { plan } from './monde.js'; import { sol, hauteur, bloque, poser, couvrir, decouvrir, cote, BASE, FORT, TROIE, dansEnceinte, BX, BZ, MOULINS, SOURCES, PONT, GUES, LX, LZ, PJ } from './monde.js';
import { majPassages } from './bataille.js';
import { matBati, BLEU, ROUGE } from './bati.js';
import { ilot, echoppe, placette } from './ville.js';

const CHAMPS = ['ferme', 'champ', 'bergerie', 'meule']; // la campagne : les maisons n'y poussent pas
const TAILLES = [[15.5, 12.5], [14, 11.5], [13, 11], [12, 10], [10.5, 9], [9, 8], [7.6, 6.8]], MENUES = [[9.6, 8], [8, 7], [7.2, 6], [6.2, 5.6], [5.4, 5], [4.6, 4.4]], R = Math.random, RUE = 2.3, QT = Math.PI / 2;
// les coins où l'on vit et les cheminées, dans le repère du monde
export const habiter = (x, y, z, ry, V = [], F = []) => { const c = Math.cos(ry), s = Math.sin(ry); return { vies: V.map(([u, h, w, a, g]) => [x + u * c + w * s, y + h, z - u * s + w * c, a + ry, g]), fumees: F.map(([u, h, w]) => [x + u * c + w * s, y + h, z - u * s + w * c]) }; };
const ouvrage = (k, w, d, g, o) => k === 'e' ? echoppe(g, o) : k === 'p' ? placette(g) : ilot(w, d, g, o);
export const tailleIlot = b => b.w ? [b.w, b.d] : null;
// le rectangle d'un bâtiment dans le plan : demi-largeurs et angle
const dansRect = (q, x, z, m = 0) => { const c = Math.cos(q.ry), s = Math.sin(q.ry), u = (x - q.x) * c - (z - q.z) * s, v = (x - q.x) * s + (z - q.z) * c; return Math.abs(u) < q.w / 2 + m && Math.abs(v) < q.d / 2 + m; };

export const Tissu = {
  auTissu(x, z) { for (const q of this.tissu || []) if (Math.abs(q.x - x) < 10 && Math.abs(q.z - z) < 10 && dansRect(q, x, z, 1.4)) return q; return null; },
  // la plus grande demeure qui tienne ici sans toucher ses voisines
  taillerDemeure(x, z, ry) {
    const V = this.batis.filter(b => b.camp && !b.trace && !b.mort && Math.hypot(b.x - x, b.z - z) < 24 && !(b.x === x && b.z === z)); for (const [w, d] of [[13.6, 11.4], [12.4, 10.4], [11, 9.6], [9.6, 8.6], [8.4, 7.6], [7.2, 6.8]]) { const q = { x, z, ry, w, d }; let ok = true; for (const b of V) { const r = b.genre === 'donjon' ? 13 : b.r * .86; for (let k = 0; k < 12 && ok; k++) { const a = k / 12 * Math.PI * 2; if (b.w ? false : dansRect(q, b.x + Math.cos(a) * r, b.z + Math.sin(a) * r, .9)) ok = false; } if (b.w) for (let i = -2; i <= 2 && ok; i++) for (let j = -2; j <= 2 && ok; j++) { const u = i / 4 * b.w, v = j / 4 * b.d, c = Math.cos(b.ry), s = Math.sin(b.ry); if (dansRect(q, b.x + u * c + v * s, b.z - u * s + v * c, 1.3)) ok = false; const u2 = i / 4 * w, v2 = j / 4 * d, c2 = Math.cos(ry), s2 = Math.sin(ry); if (dansRect(b, x + u2 * c2 + v2 * s2, z - u2 * s2 + v2 * c2, 1.3)) ok = false; } if (!ok) break; } if (ok) return [w, d]; } return [7.2, 6.8];
  },
  semerArbres(L, x, y, z, ry, s = 1) { const c = Math.cos(ry), w = Math.sin(ry); return L.map(([u, v, e, t]) => this.M.foret.ajouter(x + u * c + v * w, y - .1, z - u * w + v * c, e, (e[0] === 'c' ? .50 : e[0] === 'p' ? .62 : .58) * s + t * .16, { rot: t * 6.28, tein: t, decor: 1 })); },
  oterArbres(L) { const F = this.M.foret.liste; for (const a of L || []) { const i = F.indexOf(a); if (i >= 0) F.splice(i, 1); } },
  occuper(q, v) { const c = Math.cos(q.ry), s = Math.sin(q.ry), r = q.k === 'e' ? 1.1 : q.k === 'p' ? 1.9 : 2.2; q.occ ??= (() => { if (q.k === 'p') return [[q.x, q.z]]; const L = [], n = Math.max(1, Math.round((q.w - r * 2) / 2.6) + 1), m = Math.max(1, Math.round((q.d - r * 2) / 2.6) + 1); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = n > 1 ? -q.w / 2 + r + i * (q.w - r * 2) / (n - 1) : 0, w = m > 1 ? -q.d / 2 + r + j * (q.d - r * 2) / (m - 1) : 0; L.push([q.x + u * c + w * s, q.z - u * s + w * c]); } return L; })(); for (const [x, z] of q.occ) poser(x, z, r, v); },

  /* ----- planter et ôter ----- */
  planter(k, x, z, w, d, ry, g, muet) {
    const q = { k, x, z, w, d, ry, g, age: muet ? 1 : 0 }, l = Math.max(w, d); if (k === 'i') for (const a of this.arbresSous(x, z, l * .62)) if (dansRect(q, a.x, a.z, 1.2)) this.abattre(a, true); q.y = k === 'e' ? sol(x, z) : this.M.preparer(x, z, l * .50); const { B, arbres, vies, fumees } = ouvrage(k, w, d, g, { accent: this.grec ? BLEU : ROUGE }), m = q.m = new THREE.Mesh(B.geo(), matBati); m.castShadow = m.receiveShadow = true; m.position.set(x, q.y, z); m.rotation.y = ry; this.sc.add(m); q.arb = arbres; Object.assign(q, habiter(x, q.y, z, ry, vies, fumees)); if (muet) this.asseoir(q); else m.scale.y = .02;
    this.occuper(q, 1); if (k === 'i') couvrir(x, z, l * .46, q.y + 6.5); this.M.ruelle(x, z, w / 2 + (k === 'i' ? 2.1 : 1.2), d / 2 + (k === 'i' ? 2.1 : 1.2), ry); (this.tissu ??= []).push(q); this.tisV = (this.tisV || 0) + 1; majPassages(x, z, l); return q;
  },
  asseoir(q) { q.age = 1; q.m.scale.y = 1; q.pieds = this.semerArbres(q.arb, q.x, q.y, q.z, q.ry); this.M.fixer(q.m); },
  oterTissu(q, doux) {
    const i = this.tissu.indexOf(q); if (i < 0) return; this.tissu.splice(i, 1); this.tisV++; this.oterArbres(q.pieds); if (q.age >= 1) this.M.detacher(q.m); this.sc.remove(q.m); q.mort = true; if (q.parure) { this.M.detacher(q.parure); this.sc.remove(q.parure); q.parure.geometry.dispose(); } q.m.geometry.dispose(); this.occuper(q, -1); if (q.k === 'i') decouvrir(q.x, q.z); majPassages(q.x, q.z, Math.max(q.w, q.d)); this.carteT = null;
    if (!doux) for (let k = 0; k < 10; k++) this.fx.poussiere(q.x + (R() - .5) * q.w, q.y + R() * 2, q.z + (R() - .5) * q.d, 0, 0, 1.2);
  },
  // un chantier du joueur passe toujours avant : les maisons voisines lui cèdent la place
  faireplace(x, z, r, w, d, ry) { for (const q of [...this.tissu || []]) { const l = Math.hypot(q.w, q.d) / 2 + (w ? Math.hypot(w, d) / 2 : r) + 1; if (Math.hypot(q.x - x, q.z - z) > l) continue; let t = false; if (w) { const b = { x, z, w, d, ry }; for (let i = -3; i <= 3 && !t; i++) for (let j = -3; j <= 3 && !t; j++) { const c = Math.cos(q.ry), s = Math.sin(q.ry), u = i / 6 * q.w, v = j / 6 * q.d; t = dansRect(b, q.x + u * c + v * s, q.z - u * s + v * c, 1.6); } } else for (let k = 0; k < 16 && !t; k++) { const a = k / 16 * Math.PI * 2; t = dansRect(q, x + Math.cos(a) * r, z + Math.sin(a) * r, .4) || dansRect(q, x, z); } if (t) this.oterTissu(q); } },

  // dans la cité, chaque bâtiment se relie tout seul : un parvis, puis une venelle vers ses plus proches voisins
  relierVille(b) {
    if (b.trace || b.tourDe || !b.camp || b.fo || ['fort', 'captage', 'dessalement', 'avantposte', 'cheval', 'tourGuet', 'tourCatapulte', 'champ', 'mine', 'port'].includes(b.genre)) return; const M = this.M, r = b.w ? Math.max(b.w, b.d) / 2 : b.r; if (['caserne', 'archerie', 'haras', 'entrepot'].includes(b.genre)) M.ruelle(b.x, b.z, b.r * .86 + 1, b.r * .86 + 1.4, b.ry); else if (b.genre === 'ferme' || b.genre === 'bergerie') { const [u, v] = [b.x - Math.sin(b.ry) * 6.2, b.z - Math.cos(b.ry) * 6.2]; M.ruelle(u, v, 4.6, 3.8, b.ry); }
    const p = b.genre === 'ferme' || b.genre === 'bergerie' ? [b.x - Math.sin(b.ry) * 6.2, b.z - Math.cos(b.ry) * 6.2] : [b.x, b.z], V = this.batis.filter(q => q !== b && q.camp && q.pret && !q.mort && !q.trace && !q.tourDe && !['captage', 'dessalement', 'avantposte', 'cheval', 'tourGuet', 'tourCatapulte', 'champ', 'mine', 'port'].includes(q.genre)).map(q => { const f = q.genre === 'ferme' || q.genre === 'bergerie', x = f ? q.x - Math.sin(q.ry) * 6.2 : q.x, z = f ? q.z - Math.cos(q.ry) * 6.2 : q.z, s = q.genre === 'donjon' ? 13 : q.w ? Math.max(q.w, q.d) / 2 : f ? 4 : q.r; return [Math.hypot(x - p[0], z - p[1]) - r - s, x, z, s]; }).filter(q => q[0] < 24).sort((a, c) => a[0] - c[0]);
    let n = 0; for (const [, x, z] of V) { if (n >= 2) break; const l = Math.hypot(x - p[0], z - p[1]) || 1, a = Math.min(r * .7, l / 3); M.venelle([p[0] + (x - p[0]) / l * a, p[1] + (z - p[1]) / l * a], [x, z], n ? 2.9 : 3.2); n++; } this.eauSale = true;
  },
  // les maisons du peuple logent des bras et des boucliers
  get logeTissu() { let n = 0; for (const q of this.tissu || []) if (q.age >= 1) n += this.foyer(q); return n; },

  /* ----- où pousser ----- */
  carteVille(c) {
    const D = this.donjon, L = c.id === 0 ? 108 : 46, x0 = Math.round(c.x) - L, z0 = Math.round(c.id === 0 ? D.z : c.z) - L, n = L * 2, O = new Uint8Array(n * n), P = new Float32Array(n * n).fill(1e3), B = this.batis.filter(b => b.camp && !b.mort && !b.trace && !b.tourDe && Math.hypot(b.x - c.x, b.z - c.z) < L + 20), rond = (x, z, r) => { for (let j = Math.max(0, Math.floor(z - r - z0)); j <= Math.min(n - 1, z + r - z0); j++) for (let i = Math.max(0, Math.floor(x - r - x0)); i <= Math.min(n - 1, x + r - x0); i++) if (Math.hypot(x0 + i - x, z0 + j - z) <= r) O[j * n + i] = 1; };
    const civ = B.filter(b => b.pret && !['tourGuet', 'tourCatapulte', 'captage', 'dessalement', 'avantposte', 'cheval', 'mine', 'port', ...CHAMPS].includes(b.genre)), base0 = c.id === 0, dehors = civ.filter(b => !dansEnceinte(b.x, b.z, this.grec));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + i, z = z0 + j, o = j * n + i, h = sol(x, z); let m = 99, m2 = 99; for (const b of civ) { const d = Math.max(0, Math.hypot(x - b.x, z - b.z) - (b.genre === 'donjon' ? 12 : b.r)); if (d < m) { m2 = m; m = d; } else if (d < m2) m2 = d; } const m1 = m; m = m * .55 + m2 * .45; P[o] = m; if (PJ[(z + LZ) * (LX * 2 + 1) + x + LX] || m1 > 22 || m2 > 44 || h < 1.1 || z > cote(x) - 15 || Math.abs(x) > BX - 6 || z < -BZ + 8 || bloque(x, z)) { O[o] = 1; continue; } if (base0 && !dansEnceinte(x, z, this.grec, 5.2)) { if (dansEnceinte(x, z, this.grec) || Math.min(...dehors.map(b => Math.hypot(b.x - x, b.z - z)), 99) > 20) { O[o] = 1; continue; } } if (Math.hypot(x - TROIE.x, z - TROIE.z) < TROIE.r + (this.grec ? 40 : 7)) O[o] = 1; }
    for (const q of this.tissu || []) for (let j = -Math.ceil(q.d); j <= q.d; j++) for (let i = -Math.ceil(q.w); i <= q.w; i++) { const x = Math.round(q.x) + i, z = Math.round(q.z) + j, a = x - x0, b = z - z0; if (a >= 0 && b >= 0 && a < n && b < n) { const t = dansRect(q, x, z); if (t) O[b * n + a] = 1; } }
    for (const b of B) { const fx = Math.sin(b.ry || 0), fz = Math.cos(b.ry || 0); if (b.genre === 'donjon') { for (const e of [-1, 0, 1]) rond(b.x + e * 6, b.z, 11.4); continue; } if (b.genre === 'port') { for (const e of [-1, 0, 1]) rond(b.x + fz * e * 14, b.z - fx * e * 14, 15); continue; } if (b.w) { for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) if (dansRect(b, b.x + i, b.z + j, .3)) { const a = Math.round(b.x + i) - x0, e = Math.round(b.z + j) - z0; if (a >= 0 && e >= 0 && a < n && e < n) O[e * n + a] = 1; } rond(b.x + fx * (b.d / 2 + 1), b.z + fz * (b.d / 2 + 1), 1.6); continue; } rond(b.x, b.z, b.r * .92 + (['statue', 'fontaine', 'autel', 'tholos', 'jardin', 'citerne'].includes(b.genre) ? 1.8 : .5)); const mil = ['caserne', 'archerie', 'haras', 'cheval'].includes(b.genre); rond(b.x + fx * (b.r + 2.5), b.z + fz * (b.r + 2.5), mil ? 5.5 : 2.4); }
    for (const t of this.traces || []) for (const s of t.pas) { if (!s || s.mort || t.type === 'place') continue; const r = t.type === 'route' ? 3.0 : t.type === 'aqueduc' ? 2.4 : 4.4; for (let k = 0; k <= 4; k++) rond(s.a[0] + (s.b[0] - s.a[0]) * k / 4, s.a[1] + (s.b[1] - s.a[1]) * k / 4, r); }
    for (const f of this.forts) this.reserverFort_(f, x0, z0, n, O);
    // autour des champs, des enclos et du moulin : de l'herbe, rien d'autre
    for (const b of B) if (CHAMPS.includes(b.genre)) rond(b.x, b.z, b.r + 11);
    // la grand-place que le joueur a pavée garde son coeur dégagé
    for (const t of this.traces || []) if (t.type === 'place' && t.pans?.length > 5) { const V = t.pans; rond(V.reduce((s, q) => s + q.x, 0) / V.length, V.reduce((s, q) => s + q.z, 0) / V.length, Math.min(15, 5 + Math.sqrt(V.length) * 1.6)); }
    if (base0) { const [, z1] = this.devant(20), f = Math.sign(z1 - D.z); for (let d = 10; d < 92; d += 2) rond(D.x, D.z + f * d, d < 18 ? 9.5 : d < 24 ? 8 : this.plan ? 6.4 : 5.0); for (const f of this.friches || []) if (f.t > this.t) rond(f.x, f.z, f.r); if (this.plan) { const P = plan(this); for (let x = P.x[0]; x <= P.x[1]; x += 2) rond(x, P.vz, 6.3); rond(0, P.vz, 12); this.horsPlan((a, b, e, g) => { for (let j = Math.max(0, e - z0); j <= Math.min(n - 1, g - z0); j++) for (let i = Math.max(0, a - x0); i <= Math.min(n - 1, b - x0); i++) O[j * n + i] = 1; }); } if (!this.grec) for (let d = 10; d < 40; d += 2) rond(D.x, D.z - f * d, 6.5); } else rond(c.x, c.z, 15);
    for (const m of this.M.mines) rond(m.x, m.z, 9); for (const m of this.M.carrieres) rond(m.x, m.z, 8); for (const [a, b] of MOULINS) rond(a, b, 15); for (const q of SOURCES) rond(q[0], q[1], 11); rond(PONT.x, PONT.z, 24); for (const g of GUES) rond(g.x, g.z, 18);
    const S = new Int32Array((n + 1) * (n + 1)); for (let j = 0; j < n; j++) { let l = 0; for (let i = 0; i < n; i++) { l += O[j * n + i]; S[(j + 1) * (n + 1) + i + 1] = S[j * (n + 1) + i + 1] + l; } } return { x0, z0, n, S, P, c };
  },
  // la meilleure place pour un ouvrage de cette taille, au plus près de la vie
  chercherPlace(K, w, d, rue, G, serre) {
    const { x0, z0, n, S, P, c } = K; let m = 1e9, r = null; for (const [a, b, tour] of w === d ? [[w, d, 0]] : [[w, d, 0], [d, w, 1]]) { const h = Math.ceil(a / 2 + rue), v = Math.ceil(b / 2 + rue); for (let j = v; j < n - v; j += 1) for (let i = h; i < n - h; i += 1) { const t = (j + v + 1) * (n + 1), u = (j - v) * (n + 1); if (S[t + i + h + 1] - S[u + i + h + 1] - S[t + i - h] + S[u + i - h]) continue; const x = x0 + i, z = z0 + j, s = Math.max(0, P[j * n + i] - a * .5) * 1.0 + Math.hypot(x - c.x, z - c.z) * .42 + ((x * 73 + z * 179 + G) % 97) * .012; if (s < m) { let lo = 99, hi = -99; for (const [p, q] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5], [0, 0]]) { const e = sol(x + p * a, z + q * b); lo = Math.min(lo, e); hi = Math.max(hi, e); } if (hi - lo > 2.1 || serre && !this.laissePasser(x, z, a, b)) continue; m = s; r = [x, z, tour]; } } }
    if (!r) return null; const dx = c.x - r[0], dz = c.z - r[1], k = r[2] ? (dx > 0 ? 1 : 3) : (dz > 0 ? 0 : 2); return [r[0], r[1], k * QT];
  },
  // de loin, les pots, le linge et les paniers ne se dessinent pas
  detailler(cam) { const p = cam.position, k = cam.fov > 45 ? .8 : 1; for (const L of [this.tissu || [], this.batis]) for (const q of L) for (const g of [(q.m || q.mesh)?.geometry, q.parure?.geometry]) { if (!g?.userData.gros) continue; const loin = Math.hypot(p.x - q.x, p.y - (q.y || 0), p.z - q.z) * k > 92; if (loin !== !!g.userData.loin) { g.userData.loin = loin; g.setDrawRange(0, loin ? g.userData.gros : Infinity); } } },
  // une maison de plus ne doit jamais murer une ruelle : autour d'elle, tout ce qui communiquait communique encore
  laissePasser(x, z, a, b) {
    const L = 17, n = L * 2 + 1, F = new Uint8Array(n * n), h = a / 2 + .2, v = b / 2 + .2; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = x + i - L, Z = z + j - L; F[j * n + i] = Math.abs(X - x) <= h && Math.abs(Z - z) <= v || bloque(X, Z) ? 0 : 1; }
    // un passage d'un seul pas ne compte pas
    const Q = new Uint8Array(n * n); for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const o = j * n + i; if (F[o] && F[o + 1] && F[o + n] && F[o + n + 1]) Q[o] = Q[o + 1] = Q[o + n] = Q[o + n + 1] = 1; }
    const A = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = Math.abs(i - L) - h, dz = Math.abs(j - L) - v; if (Q[j * n + i] && Math.max(dx, dz) < 3.4) A.push(j * n + i); } if (!A.length) return true; const pile = [A[0]]; Q[A[0]] = 2; while (pile.length) { const o = pile.pop(), i = o % n, j = o / n | 0; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + p, w = j + q; if (u < 0 || w < 0 || u >= n || w >= n) continue; const k = w * n + u; if (Q[k] === 1) { Q[k] = 2; pile.push(k); } } } let perdus = 0; for (const o of A) if (Q[o] !== 2) perdus++; return perdus < 5;
  },
  viseVille(c) { const L = this.batis.filter(b => b.camp && b.pret && !b.mort && !b.trace && !b.tourDe && Math.hypot(b.x - c.x, b.z - c.z) < c.r + 8), n = L.filter(b => b.genre === 'maison').length; return Math.min(this.tisMax ?? 64, (c.id === 0 ? 24 : 6) + n * 3.4 + (L.length - n) * 1.2 + (this.palier || 0) * 8); },
  // au premier jour, un vrai bourg ; ensuite, une maison ne naît que lorsque les lits viennent à manquer
  manqueLits() { return this.habitants >= this.logements * .86 - 1; },
  // les maisons que d'anciennes parties avaient semées au milieu des champs s'en vont sans bruit
  degagerChamps() { const F = this.batis.filter(b => b.camp && !b.mort && CHAMPS.includes(b.genre)); let n = 0; for (const q of [...this.tissu || []]) if (F.some(b => Math.hypot(b.x - q.x, b.z - q.z) < b.r + Math.max(q.w, q.d) / 2 + 5)) { this.oterTissu(q, true); n++; } return n; },
  pousser(muet) {
    if (!muet && !this.manqueLits()) return false;
    for (const c of this.cites || []) { if (c.bati?.mort) continue; const T_ = (this.tissu || []).filter(q => q.c === c.id), N = T_.reduce((s, q) => s + (q.k === 'i' ? q.w * q.d > 70 ? 1 : .55 : .3), 0); if (N >= this.viseVille(c) || c.plein === this.batV) continue; const K = this.carteVille(c), G = R() * 9999 | 0, petit = T_.length % 5 === 4; let L = null, w = 0, d = 0, k = 'i';
      if (petit) { k = R() < .62 ? 'e' : 'p'; [w, d] = k === 'e' ? [3.9, 2.6] : [4.2, 4.2]; L = this.chercherPlace(K, w, d, .7, G); } if (!L) { k = 'i'; for (let i = R() < .55 ? R() * 3 | 0 : 2 + (R() * 3 | 0); i < TAILLES.length && !L; i++) { [w, d] = TAILLES[i]; L = this.chercherPlace(K, w, d, RUE, G); } } if (!L) for (let i = R() * 3 | 0; i < MENUES.length && !L; i++) { [w, d] = MENUES[i]; L = this.chercherPlace(K, w, d, .35, G, true); } if (!L) { c.plein = this.batV; continue; }
      const q = this.planter(k, L[0], L[1], w, d, L[2], 1 + (R() * 9000 | 0), muet); q.c = c.id; if (!muet) { if (k === 'i') this.dire('gain', { x: q.x, y: q.y + 7, z: q.z, n: Math.max(1, Math.round(w * d / 150)), q: 'pop' }); for (let i = 0; i < 6; i++) this.fx.poussiere(q.x + (R() - .5) * w, q.y + .3, q.z + (R() - .5) * d, 0, 0, 1); } return true; } return false;
  },
  tisser(dt) {
    for (const q of this.tissu || []) if (q.age < 1) { q.age = Math.min(1, q.age + dt / 2.6); const t = 1 - (1 - q.age) ** 3; q.m.scale.y = .02 + .98 * t; if (R() < dt * 7) this.fx.poussiere(q.x + (R() - .5) * q.w, q.y, q.z + (R() - .5) * q.d, 0, 0, 1); if (q.age >= 1) this.asseoir(q); }
    if (this.tisFige) return; this.batV = this.batis.length + (this.palier || 0) * 1000 + (this.traces?.length || 0) * 37; if (!this.tisDebut) { this.tisDebut = true; for (let i = 0; i < 120 && this.pousser(true); i++); this.eauSale = true; return; } this.tisT = (this.tisT ?? 14) - dt; if (this.tisT > 0) return; this.tisT = 13 + R() * 9; this.pousser(false);
  },
  photoTissu() { return (this.tissu || []).map(q => [q.k, q.x, q.z, q.w, q.d, Math.round(q.ry / QT), q.g, q.c || 0, q.or ? 1 : 0]); },
  recevoirTissu(L, muet) { const cle = l => l.slice(0, 8).join(), V = new Set(L.map(cle)); for (const q of [...this.tissu || []]) { const k = [q.k, q.x, q.z, q.w, q.d, Math.round(q.ry / QT), q.g, q.c || 0].join(); if (!V.delete(k)) this.oterTissu(q, muet); } for (const l of L) if (V.has(cle(l))) { const q = this.planter(l[0], l[1], l[2], l[3], l[4], l[5] * QT, l[6], muet); q.c = l[7]; } for (const l of L) if (l[8]) { const q = this.tissu.find(q => !q.or && q.x === l[1] && q.z === l[2]); if (q && q.age >= 1) this.ornerTissu(q, true); } },
};
void FORT; void hauteur;
