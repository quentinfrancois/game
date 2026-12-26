// Au doigt et au stylet : toucher choisit, entourer réunit, tracer met en marche.
import * as THREE from '../lib/three.module.min.js';
import { hauteur } from './monde.js'; import { brume } from './brume.js';
import { uni } from './nature.js';
import { dansTroie, ville, repartir, chemin, droit } from './bataille.js';

const E = document.documentElement.classList.contains('tel') ? .6 : 1, S = 1 / Math.sqrt(E), MAX = 1400;
const li = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const long = P => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };
// des points espacés régulièrement, puis lissés : la main tremble, la route non
export function lisser(P, pas = 2) {
  const Q = [P[0]]; let r = pas; for (let i = 1; i < P.length; i++) { let [x, z] = P[i - 1]; const [u, v] = P[i]; let d = Math.hypot(u - x, v - z); while (d >= r) { const k = r / d; x += (u - x) * k; z += (v - z) * k; Q.push([x, z]); d -= r; r = pas; } r -= d; } const f = P[P.length - 1]; if (Q.length > 1 && Math.hypot(f[0] - Q[Q.length - 1][0], f[1] - Q[Q.length - 1][1]) < pas * .5) Q.pop(); Q.push(f);
  let R = Q; for (let k = 0; k < 3; k++) R = R.map((p, i) => i && i < R.length - 1 ? [(R[i - 1][0] + p[0] * 2 + R[i + 1][0]) / 4, (R[i - 1][1] + p[1] * 2 + R[i + 1][1]) / 4] : p); return R;
}
// on ne garde que les points qui comptent
function epurer(P, tol) { if (P.length < 3) return P; const [a, b] = [P[0], P[P.length - 1]], u = b[0] - a[0], v = b[1] - a[1], n = u * u + v * v || 1; let m = 0, k = 0; for (let i = 1; i < P.length - 1; i++) { const t = Math.min(1, Math.max(0, ((P[i][0] - a[0]) * u + (P[i][1] - a[1]) * v) / n)), d = Math.hypot(a[0] + u * t - P[i][0], a[1] + v * t - P[i][1]); if (d > m) { m = d; k = i; } } return m < tol ? [a, b] : [...epurer(P.slice(0, k + 1), tol).slice(0, -1), ...epurer(P.slice(k), tol)]; }

/* ----- le crayon : un trait de mine, posé sur le sol, avec sa flèche ----- */
const alea = x => { x = Math.sin(x * 127.1) * 43758.5453; return x - Math.floor(x); }, bruit = x => { const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return alea(i) * (1 - u) + alea(i + 1) * u; };
export class Ruban {
  constructor(sc) {
    const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(MAX * 6); this.u = new Float32Array(MAX * 8); this.i = new Uint16Array(MAX * 6); for (const [k, a, n] of [['position', this.p, 3], ['aU', this.u, 4]]) { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } g.setIndex(new THREE.BufferAttribute(this.i, 1)); g.setDrawRange(0, 0);
    const mat = (fort, f) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, depthFunc: f, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, uniforms: { uA: { value: fort }, uN: uni.nuit }, vertexShader: 'attribute vec4 aU; varying vec4 vU; void main(){ vU = aU; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec4 vU; uniform float uA, uN;
float hc(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float nc(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hc(i),hc(i+vec2(1,0)),f.x),mix(hc(i+vec2(0,1)),hc(i+vec2(1,1)),f.x),f.y); }
void main(){ float ty = floor(vU.w), s = fract(vU.w), e = abs(vU.y); bool ro = ty > 3.5; if(ro) ty -= 4.; vec2 q = vec2(vU.x/vU.z*.55, vU.y*1.7);
 float grain = nc(q*vec2(1.,1.6))*.55+nc(q*vec2(2.7,4.)+7.)*.45, force = .72+.28*nc(vec2(vU.x*.35+3., 1.)); // la mine accroche le grain du sol, la main appuie plus ou moins
 float a = smoothstep(1.,.45,e+(1.-grain)*.42)*force; vec3 c;
 if(ty < 1.5){ c = ro ? vec3(.50,.050,.025) : mix(vec3(.045,.038,.034), vec3(.62,.58,.50), smoothstep(.25,.8,uN)); a *= ty < .5 ? .92 : .62; }
 else { float co = smoothstep(.62,.40,e+(1.-grain)*.22); c = mix(vec3(.05,.035,.02), mix(vec3(1.,.95,.82), vec3(.95,.14,.06), smoothstep(.45,.85,s)), co); a = mix(smoothstep(1.,.5,e)*.22, .74*force, co); }
 gl_FragColor = vec4(c, a*uA);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.m = [new THREE.Mesh(g, mat(1, THREE.LessEqualDepth)), new THREE.Mesh(g, mat(.16, THREE.GreaterDepth))]; for (const m of this.m) { m.frustumCulled = false; m.renderOrder = 4; m.visible = false; sc.add(m); } this.sc = sc;
  }
  // L : lignes { P, w (demi-largeur), g (0 tracé, 1 route suivie, 2 contour d'une troupe choisie ; décimales : blessures), rouge, fleche }
  tracer(L) {
    let n = 0, k = 0; const R = L.reduce((s, l) => s + long(l.P), 0), pas = Math.max(.8, R / (MAX - L.length * 26));
    const coupe = (x, z, nx, nz, w, d, g, l) => { if (n >= MAX) return; for (const e of [-1, 1]) { const o = (n * 2 + (e > 0)) * 3, q = (n * 2 + (e > 0)) * 4, u = x + nx * w * e, v = z + nz * w * e; this.p[o] = u; this.p[o + 1] = Math.max(.02, hauteur(u, v), hauteur(x, z) - .4) + .12; this.p[o + 2] = v; this.u[q] = d; this.u[q + 1] = e; this.u[q + 2] = l; this.u[q + 3] = g; } n++; };
    const trait = (P, w, g, d0, pas, tr) => { // un trait de crayon : il naît fin, s'épaissit, tremble à peine
      const T = long(P); if (T < .05) return; let s0 = n, i = 1, base = 0; const at = D => { while (i < P.length - 1 && base + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) < D) { base += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); i++; } const a = P[i - 1], b = P[i], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(1, (D - base) / m); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -(b[1] - a[1]) / m, (b[0] - a[0]) / m]; };
      const poser = D => { const [x, z, nx, nz] = at(D), o = (bruit((D + d0) * .22) - .5) * w * tr * Math.min(1, D / (w * 12), (T - D) / (w * 12) + .15); coupe(x + nx * o, z + nz * o, nx, nz, w * Math.min(1, .35 + D / (w * 9)) * Math.min(1, .45 + (T - D) / (w * 7)), D + d0, g, w); if (n - s0 > 1 && k < this.i.length - 6) { const a = (n - 2) * 2; this.i[k++] = a; this.i[k++] = a + 1; this.i[k++] = a + 2; this.i[k++] = a + 1; this.i[k++] = a + 3; this.i[k++] = a + 2; } };
      for (let d = 0; d < T; d += pas) poser(d); poser(T);
    };
    for (const l of L) {
      const T = long(l.P); if (T < .5) continue; const g = l.g + (l.rouge ? 4 : 0); trait(l.P, l.w, g, 0, pas, l.g >= 2 ? 1.5 : 2.6);
      if (l.fleche) { // deux coups de crayon pour la pointe
        const [u, v] = l.P[l.P.length - 1]; let q = l.P.length - 2, D = Math.min(T * .45, l.w * 11); while (q > 0 && Math.hypot(l.P[q][0] - u, l.P[q][1] - v) < D * .6) q--; const c = Math.atan2(l.P[q][0] - u, l.P[q][1] - v); for (const s of [1, -1]) { const A = c + s * .50, B = c + s * .60, X = [u + Math.sin(A) * D, v + Math.cos(A) * D], M = [u + Math.sin(B) * D * .5, v + Math.cos(B) * D * .5]; trait(s > 0 ? [X, M, [u, v]] : [[u, v], M, X], l.w * 1.05, g, s * 40 + 90, D / 5, .8); }
      }
    }
    this.g.setDrawRange(0, k); for (const m of this.m) m.visible = k > 0; if (k) { this.g.attributes.position.needsUpdate = this.g.attributes.aU.needsUpdate = this.g.index.needsUpdate = true; }
  }
}
// le contour d'une troupe, d'un seul geste : l'enveloppe de ses hommes, un peu plus large qu'eux
function entourer(b) {
  const M = b.membres.filter(a => a.etat === 'vif'); if (!M.length) return null; const m = b.T.titan ? 5 : b.T.char ? 2.5 : b.cav ? 1.7 : b.T.geant ? 2 : M.length > 1 ? 1.15 : .85, P = [], N = M.length > 1 ? 40 : 26, d = (b.id * 1.7) % 6.28; for (let i = 0; i <= N + 1; i++) { const a = d + i / N * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); let q = null, v = -1e9; for (const w of M) { const s = w.x * x + w.z * z; if (s > v) { v = s; q = w; } } const r = m * (1 + .035 * (i / N - .5)); P.push([q.x + x * r, q.z + z * r]); } return P;
}

const rond = (x, z, r, k) => Array.from({ length: 21 }, (_, i) => { const a = k + i / 19 * Math.PI * 2, q = r * (1 + .06 * (i / 20 - .5)); return [x + Math.sin(a) * q, z + Math.cos(a) * q]; });
export const Gestes = {
  /* ----- qui est sous le doigt ----- */
  // tm : portée du doigt pour une troupe, tc : pour un habitant
  mienSous(px, py, tm, tc) { let r = null, m = 1; for (const b of this.jeu.bats) { if (b.cache || b.decor || !b.camp) continue; const t = b.civ ? tc : tm; for (const a of b.membres) { const e = this.ecran(a.x, a.y + (b.cav ? 1.6 : 1) * a.ech, a.z); if (!e) continue; const d = Math.hypot(e[0] - px, (e[1] - py) * .9) / t; if (d < m) { m = d; r = b; } } } return r; },
  cibleSous(px, py, x, z) { let c = this.batSous(px, py, 0, 34 * S); if (!c) for (const b of this.jeu.batis) if (!b.camp && !brume.vu(b.x, b.z)) continue; else if (!b.camp && Math.hypot(b.x - x, b.z - z) < b.r + 3) c = b; else if (!b.camp) { const e = this.ecran(b.x, hauteur(b.x, b.z) + b.h * .45, b.z); if (e && Math.hypot(e[0] - px, e[1] - py) < 40) c = b; } return c; },
  // la troupe que l'on saisit pour la mettre en marche : déjà choisie, ou n'importe laquelle au stylet
  prise(p) { if (this.pose || this.trace_ || this.vise || this.pave_ || this.brosse_ || p.b) return null; let r = null, m = 1; for (const b of this.sel) for (const a of b.membres) { const e = this.ecran(a.x, a.y + 1, a.z), t = (b.civ ? 30 : 50) * S, d = e ? Math.hypot(e[0] - p.x, e[1] - p.y) / t : 9; if (d < m) { m = d; r = b; } } return r || (p.stylet ? this.mienSous(p.x, p.y, 34 * S, 24 * S) : null); },
  // appui long : on prend la troupe en main, ou l'on commence à entourer
  appuiPris(p) { if (this.mode !== 'attente') return; navigator.vibrate?.(18); if (this.pose || this.vise) return; const b = p.moi || this.mienSous(p.x, p.y, 34 * S, 24 * S); if (b) { p.moi = b; p.pris = 1; if (!this.sel.has(b)) { this.unir(b); this.voix(b); } return; } this.debutLasso(p); },
  annulerGeste() { if (this.chemin_) { this.chemin_ = null; this.majRuban(true); } this.lasso_ = null; },

  /* ----- toucher : choisir ----- */
  // on réunit les troupes une à une, jusqu'à ce qu'un ordre soit donné
  unir(b, plus) { const s = [...this.sel].filter(q => !q.mort); if (s.length && (plus || this.multi || !this.donne) && s.every(q => !!q.civ === !!b.civ)) this.choisir([...s, b]); else this.choisir([b]); },
  toucherMien(b, plus) {
    const t = performance.now(), deux = this.dernU === b && t - this.dernV < 380; this.dernU = b; this.dernV = t; const vu = q => { const e = this.ecran(q.x, hauteur(q.x, q.z) + 1, q.z); return e && e[0] > 0 && e[0] < this.W && e[1] > 0 && e[1] < this.H; };
    if (deux) { this.choisir(this.miens(b.civ ? 'civ' : b.T.famille).filter(q => q === b || vu(q))); if (this.sel.size > 1) navigator.vibrate?.(12); } else if (this.sel.has(b)) this.basculer(b); else this.unir(b, plus); this.voix(b);
  },
  // un simple toucher du sol ne déplace rien quand on préfère tracer
  retenu(px, py) { if (this.ordres !== 'tracer' || ![...this.sel].some(b => !b.civ)) return false; const [x, z] = this.sol(px, py), t = performance.now(); if (this.cibleSous(px, py, x, z) || [...this.sel].some(b => b.T.famille === 'arc') && this.murSous(px, py)) return false; if (this.solT && t - this.solT[0] < 380 && Math.hypot(this.solT[1] - px, this.solT[2] - py) < 40) return false; this.solT = [t, px, py]; clearTimeout(this.solD); this.solD = setTimeout(() => this.dirait('tracer', 'Glisse le doigt depuis la troupe pour tracer sa route, ou touche deux fois le sol.'), 420); return true; },
  dirait(k, t) { this.dits ??= {}; if (this.dits[k]) return; this.dits[k] = 1; this.message(t, 'or'); },

  /* ----- entourer : réunir ----- */
  debutLasso(p) { this.mode = 'lasso'; this.lasso_ = [[p.x0, p.y0]]; this.suiteLasso(p.x, p.y); },
  suiteLasso(x, y) { const L = this.lasso_; if (!L) return; const q = L[L.length - 1]; if (Math.hypot(q[0] - x, q[1] - y) > 4) L.push([x, y]); },
  finLasso(p) {
    const P = this.lasso_; this.lasso_ = null; if (!P) return; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of P) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } if (Math.hypot(c - a, d - b) < 16 / E) { if (!p.souris && performance.now() - p.t > 420 && !this.pose && !this.vise) this.appuiLong(p.x, p.y); else this.toucher(p.x, p.y, p.souris, p.maj); return; }
    const dans = (x, y) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) o = !o; return o || P.some(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 < 420 / E); };
    const pris = q => q.membres.some(m => { const e = this.ecran(m.x, m.y + 1, m.z); return e && dans(e[0], e[1]); }); let l = this.miens().filter(pris); if (!l.length) l = this.miens('civ').filter(pris); if (!l.length) return; navigator.vibrate?.(14); this.choisir(p.maj || this.multi ? [...this.sel, ...l] : l); this.voix(l[0]); this.apprendre(4); this.dirait('lasso', this.sel.size > 1 ? 'Réunis. Glisse depuis la troupe pour tracer sa route.' : 'Choisie. Glisse depuis la troupe pour tracer sa route.');
  },

  /* ----- tracer : mettre en marche ----- */
  debutChemin(p) {
    if (!this.sel.has(p.moi)) this.choisir([p.moi]); const T = [...this.sel].filter(q => !q.mort), M = T.filter(q => !q.civ), L = M.length ? M : T; if (!L.length) { this.mode = 'glisse'; return; } const [x, z] = p.moi.centre(); this.lacher(); this.mode = 'chemin'; this.chemin_ = { L, civ: !M.length, P: [[x, z]], tF: 0 }; this.suiteChemin(p.x, p.y);
  },
  suiteChemin(px, py) {
    const t = this.chemin_; if (!t) return; const [x, z] = this.sol(px, py), P = t.P, q = P[P.length - 1]; t.e = [px, py]; if (Math.hypot(q[0] - x, q[1] - z) < 1.3) return;
    // revenir sur ses pas efface le trait
    if (P.length > 6) { let k = -1; for (let i = P.length - 4; i > 0 && i > P.length - 60; i--) if (Math.hypot(P[i][0] - x, P[i][1] - z) < 2.2) { const a = P[P.length - 1], b = P[P.length - 3], c = [x - a[0], z - a[1]], o = [a[0] - b[0], a[1] - b[1]]; if (c[0] * o[0] + c[1] * o[1] < 0 && long(P.slice(i)) < 40) k = i; break; } if (k > 0) P.length = k; }
    P.push([x, z]); if (P.length > 700) P.splice(1, P.length - 700); t.neuf = t.bouge = true;
  },
  // le but et la place de chacun, relus dix fois par seconde pendant le tracé
  viserChemin(t) { const n = performance.now(); if (!t.bouge || n - t.tF < 95) return; t.tF = n; t.bouge = false; const [x, z] = t.P[t.P.length - 1]; t.cible = t.civ ? null : this.cibleSous(...t.e, x, z); t.F = t.civ || t.cible ? null : this.places(t.L, x, z, this.capFin(t.P)); t.neuf = true; },
  capFin(P) { const [x, z] = P[P.length - 1]; let k = P.length - 2; while (k > 0 && Math.hypot(P[k][0] - x, P[k][1] - z) < 7) k--; return k < 0 ? 0 : Math.atan2(x - P[k][0], z - P[k][1]); },
  // la place de chacun à l'arrivée, selon la formation de l'armée
  places(L, x, z, cap) {
    if (L.length === 1) return [[L[0], x, z]]; const F = this.armeeDe(L)?.forme || (L.every(b => b.forme_ && b.forme_ === L[0].forme_) ? L[0].forme_ : ''); if (F) { const P = this.jeu.placer(L, F, x, z, cap), Q = repartir(x, z, P.map(p => [p[1], p[2]])); return P.map(([b], i) => [b, ...Q[i]]); }
    const s = Math.sin(cap), o = Math.cos(cap), rg = { hero: 0, inf: 1, cav: 2, arc: 3 }, T = L.slice().sort((a, b) => rg[a.T.famille] - rg[b.T.famille]), par = Math.min(4, Math.ceil(Math.sqrt(T.length * 1.6))), Q = repartir(x, z, T.map((b, i) => { const r = i / par | 0, n = Math.min(par, T.length - r * par), lx = ((i % par) - (n - 1) / 2) * 10.5, lz = -r * 11; return [x + lx * o + lz * s, z - lx * s + lz * o]; })); return T.map((b, i) => [b, ...Q[i]]);
  },
  finChemin() {
    const t = this.chemin_; this.chemin_ = null; if (!t) return; const L = t.L.filter(b => !b.mort), [px, py] = t.e; if (!L.length) return this.majRuban(true); if (t.civ) { this.donne = true; this.travail(L, px, py); return this.majRuban(true); }
    const P = t.P, [x, z] = P[P.length - 1], c = this.cibleSous(px, py, x, z); if (!c && L.some(b => b.T.famille === 'arc') && this.murSous(px, py)) { this.majRuban(true); return this.ordonner(px, py); } if (this.interdit(L, x, z, c)) return this.majRuban(true);
    const cap = this.capFin(P), F = this.places(L, x, z, cap), R = epurer(lisser(P), 1.3).slice(0, 60), a = v => Math.round(v * 10) / 10; this.jeu.tracerMarche(F.map(f => f[0]), JSON.stringify({ P: R.map(p => p.map(a)), F: F.map(f => [a(f[1]), a(f[2])]), cap: Math.round(cap * 1000) / 1000 }), c || null);
    this.donne = true; const [ex, ez] = c ? c.membres ? c.centre() : [c.x, c.z] : [x, z]; this.fx.onde(ex, ez, c ? c.membres ? 3.4 : c.r : 3.2, c ? [1, .16, .05] : [1, .82, .42], .7); this.son.jouer(L.some(b => b.cav) ? 'ordreCheval' : 'ordre'); this.apprendre(0); this.finMulti(); this.majRuban(true);
  },
  interdit(L, x, z, c) {
    const j = this.jeu, [cx, cz] = c ? c.membres ? c.centre() : [c.x, c.z] : [x, z], [mx, mz] = L[0].centre(); if (!ville.fermee || dansTroie(cx, cz) === dansTroie(mx, mz) || c?.haut && L.every(b => b.T.famille === 'arc')) return false;
    this.son.jouer('non'); this.message(!j.grec ? 'Derrière ces murs, ton peuple est à l’abri. La bataille est dans la plaine.' : dansTroie(mx, mz) ? 'La porte est close : il faut d’abord l’ouvrir.' : j.acte < 2 ? 'Les murs de Troie sont imprenables. Bats d’abord ses alliés.' : 'Les murs de Troie sont imprenables. Il faut une ruse…', 'rouge'); return true;
  },
  // le trait en cours, sinon la route que suivent les troupes choisies
  majRuban(vite) {
    const n = performance.now(), t = this.chemin_, d = this.cam.d; this.cerner(d); if (t) this.viserChemin(t); if (!vite && !t?.neuf && n - (this.tRu || 0) < (t ? 60 : 160)) return; this.tRu = n; const R = this.ruban ??= new Ruban(this.jeu.sc); if (R.sc !== this.jeu.sc) return; const w = Math.min(.42, Math.max(.075, d * .0046)) * S, L = [];
    if (t) { t.neuf = false; L.push({ P: lisser(t.P, 1.6), w, g: 0, rouge: !!t.cible, fleche: true }); if (t.F && t.F.length > 1) for (const [b, x, z] of t.F) L.push({ P: rond(x, z, b.cav ? 2.4 : 1.7, b.id), w: w * .55, g: 1 }); }
    else for (const b of this.sel) { if (b.civ || b.mort || !b.route.length || L.length > 14) continue; const c = b.ordre === 'attaquer' ? b.cible : b.puis; L.push({ P: [b.cav ? [b.x, b.z] : b.centre(), ...b.route], w: w * .72, g: 1, rouge: !!c, fleche: true }); }
    R.tracer(L);
  },
  // les troupes choisies : un fin trait clair autour d'elles, qui rougit quand elles souffrent
  cerner(d) { const R = this.cerne ??= new Ruban(this.jeu.sc); if (R.sc !== this.jeu.sc) return; if (this.sel.size > 9 && (this.tCe = !this.tCe)) return; const w = Math.min(.30, Math.max(.05, d * .0033)) * S, L = []; for (const b of this.sel) { if (b.mort) continue; const P = entourer(b); if (P) L.push({ P, w, g: 2 + Math.min(.95, Math.max(0, 1 - b.pv)) }); } R.tracer(L); },
  dessinerLasso(x) {
    const P = this.lasso_; if (!P || P.length < 2) return; x.save(); x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = 'rgba(255,240,205,.07)'; x.fill(); x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.lineJoin = x.lineCap = 'round'; x.lineWidth = 3.4; x.strokeStyle = 'rgba(40,26,12,.22)'; x.stroke(); x.lineWidth = 1.7; x.strokeStyle = 'rgba(255,246,222,.86)'; x.stroke(); x.restore();
  },
  // une pointe d'or au-dessus de chaque troupe choisie
  pointe(x, px, py) { const y = py - 3 + Math.sin(performance.now() / 260) * 1.6; x.beginPath(); x.moveTo(px - 8, y - 8); x.quadraticCurveTo(px, y - 5, px + 8, y - 8); x.lineTo(px, y + 5); x.closePath(); x.lineWidth = 3.4; x.lineJoin = 'round'; x.strokeStyle = 'rgba(36,20,6,.78)'; x.stroke(); x.fillStyle = '#ffd98a'; x.fill(); },
};

/* ----- côté bataille : une route imposée, puis un but ----- */
export const Marches = {
  tracerMarche(L, s, cible) {
    let o; try { o = JSON.parse(s); } catch { return; } const T = (L || []).filter(b => b && !b.mort), n = T.length, P = o.P; if (!n || !P?.length) return; const lent = Math.min(...T.map(b => b.T.vit)), par = Math.min(3, Math.ceil(Math.sqrt(n)));
    T.forEach((b, i) => {
      const [fx, fz] = o.F?.[i] || P[P.length - 1]; b.aller(fx, fz, o.cap); const cote = n > 1 ? ((i % par) - (Math.min(par, n - (i / par | 0) * par) - 1) / 2) * 6.5 : 0, [x0, z0] = [b.x, b.z], R = []; let x = x0, z = z0; const va = (u, v) => { for (const q of (droit(x, z, u, v) ? [[u, v]] : chemin(x, z, u, v, b.camp))) { R.push(q); [x, z] = q; } };
      for (let k = 1; k < P.length - 1; k++) { const a = P[k - 1], c = P[k + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; let u = P[k][0] + (c[1] - a[1]) / l * cote * -1, v = P[k][1] + (c[0] - a[0]) / l * cote; if (cote && !droit(P[k][0], P[k][1], u, v)) [u, v] = P[k]; if (Math.hypot(u - x, v - z) > 2.4) va(u, v); } va(...b.poste); if (R.length) b.route = R; b.puis = cible && !cible.mort ? cible : null; if (n > 1) b.pasMax = lent * 1.08;
    });
  },
};
