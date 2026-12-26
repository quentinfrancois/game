// Au doigt et au stylet : toucher choisit, entourer réunit, tracer met en marche.
import * as THREE from '../lib/three.module.min.js';
import { hauteur } from './monde.js'; import { brume } from './brume.js';
import { temps } from './troupes.js';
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

/* ----- le ruban d'or posé sur le sol ----- */
export class Ruban {
  constructor(sc) {
    const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(MAX * 6); this.u = new Float32Array(MAX * 8); this.i = new Uint16Array(MAX * 6); for (const [k, a, n] of [['position', this.p, 3], ['aU', this.u, 4]]) { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } g.setIndex(new THREE.BufferAttribute(this.i, 1)); g.setDrawRange(0, 0);
    const mat = (fort, f) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, depthFunc: f, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, uniforms: { uT: temps, uA: { value: fort } }, vertexShader: 'attribute vec4 aU; varying vec4 vU; void main(){ vU = aU; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec4 vU; uniform float uT, uA; void main(){ float g = mod(vU.w,4.), e = abs(vU.y), w = vU.z, a; float bord = smoothstep(1.,.80,e);
 if(g < .5){ float p = fract((vU.x+e*w)/(w*3.4)-uT*.62), ch = smoothstep(.0,.05,p)*smoothstep(.34,.28,p)*smoothstep(.92,.80,e); a = .20*bord+.80*ch+.62*smoothstep(.72,.80,e)*bord; a *= smoothstep(0., w*2.4, vU.x); }
 else if(g < 1.5){ float p = fract(vU.x/(w*7.)-uT*.35); a = .85*bord*smoothstep(.0,.08,p)*smoothstep(.58,.50,p); } else a = .95*smoothstep(1.,.9,e);
 vec3 c = vU.w > 3.5 ? vec3(1.1,.13,.04) : vec3(1.05,.60,.15); gl_FragColor = vec4(c, a*uA);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.m = [new THREE.Mesh(g, mat(1, THREE.LessEqualDepth)), new THREE.Mesh(g, mat(.30, THREE.GreaterDepth))]; for (const m of this.m) { m.frustumCulled = false; m.renderOrder = 4; m.visible = false; sc.add(m); } this.sc = sc;
  }
  // L : lignes { P, w (demi-largeur), g (0 tracé, 1 route suivie), rouge, fleche }
  tracer(L) {
    let n = 0, k = 0; const R = L.reduce((s, l) => s + long(l.P), 0), pas = Math.max(.9, R / (MAX - L.length * 8)); const coupe = (x, z, nx, nz, w, d, g) => { if (n >= MAX) return; for (const e of [-1, 1]) { const o = (n * 2 + (e > 0)) * 3, q = (n * 2 + (e > 0)) * 4, u = x + nx * w * e, v = z + nz * w * e; this.p[o] = u; this.p[o + 1] = Math.max(.02, hauteur(u, v), hauteur(x, z) - .4) + .26; this.p[o + 2] = v; this.u[q] = d; this.u[q + 1] = e; this.u[q + 2] = Math.max(.001, w); this.u[q + 3] = g; } n++; };
    for (const l of L) {
      const T = long(l.P); if (T < .5) continue; const g = l.g + (l.rouge ? 4 : 0), tete = l.fleche ? Math.min(T * .5, l.w * 3.4) : 0, fin = T - tete; let d = 0, s0 = n, i = 1, base = 0; const at = D => { while (i < l.P.length - 1 && base + Math.hypot(l.P[i][0] - l.P[i - 1][0], l.P[i][1] - l.P[i - 1][1]) < D) { base += Math.hypot(l.P[i][0] - l.P[i - 1][0], l.P[i][1] - l.P[i - 1][1]); i++; } const a = l.P[i - 1], b = l.P[i], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(1, (D - base) / m); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -(b[1] - a[1]) / m, (b[0] - a[0]) / m]; };
      const lier = () => { if (n - s0 > 1 && k < this.i.length - 6) { const a = (n - 2) * 2; this.i[k++] = a; this.i[k++] = a + 1; this.i[k++] = a + 2; this.i[k++] = a + 1; this.i[k++] = a + 3; this.i[k++] = a + 2; } };
      for (; d < fin; d += pas) { coupe(...at(d), l.w, d, g); lier(); } coupe(...at(fin), l.w, fin, g); lier(); if (tete) { s0 = n; const [x, z, nx, nz] = at(fin), [u, v] = l.P[l.P.length - 1], q = Math.hypot(u - x, v - z) || 1, ax = -(v - z) / q, az = (u - x) / q; coupe(x, z, ax || nx, az || nz, l.w * 2.5, fin, g - l.g + 2); coupe(u, v, ax || nx, az || nz, .02, T, g - l.g + 2); lier(); }
    }
    this.g.setDrawRange(0, k); for (const m of this.m) m.visible = k > 0; if (k) { this.g.attributes.position.needsUpdate = this.g.attributes.aU.needsUpdate = this.g.index.needsUpdate = true; }
  }
}

export const Gestes = {
  /* ----- qui est sous le doigt ----- */
  // tm : portée du doigt pour une troupe, tc : pour un villageois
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
    const n = performance.now(), t = this.chemin_; if (t) this.viserChemin(t); if (!vite && !t?.neuf && n - (this.tRu || 0) < (t ? 60 : 160)) return; this.tRu = n; const R = this.ruban ??= new Ruban(this.jeu.sc); if (R.sc !== this.jeu.sc) return; const w = Math.min(1.5, Math.max(.42, this.cam.d * .0125)), L = [];
    if (t) { t.neuf = false; L.push({ P: lisser(t.P, 1.6), w, g: 0, rouge: !!t.cible, fleche: true }); } else for (const b of this.sel) { if (b.civ || b.mort || !b.route.length || L.length > 14) continue; const c = b.ordre === 'attaquer' ? b.cible : b.puis; L.push({ P: [b.cav ? [b.x, b.z] : b.centre(), ...b.route], w: w * .34, g: 1, rouge: !!c, fleche: false }); }
    R.tracer(L);
  },
  dessinerLasso(x) {
    const P = this.lasso_; if (!P || P.length < 2) return; x.save(); x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = 'rgba(255,214,130,.13)'; x.fill(); x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.lineJoin = x.lineCap = 'round'; x.lineWidth = 6; x.strokeStyle = 'rgba(40,22,6,.45)'; x.stroke(); x.lineWidth = 2.6; x.strokeStyle = '#ffe2a0'; x.stroke(); x.setLineDash([3, 8]); x.beginPath(); x.moveTo(...P[P.length - 1]); x.lineTo(...P[0]); x.lineWidth = 1.8; x.strokeStyle = 'rgba(255,226,160,.8)'; x.stroke(); x.restore();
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
