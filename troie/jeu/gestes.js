// Au doigt et au stylet : toucher choisit, entourer réunit, tracer met en marche.
import * as THREE from '../lib/three.module.min.js';
import { hauteur } from './monde.js'; import { brume } from './brume.js';
import { dansTroie, ville, repartir, chemin, droit } from './bataille.js';

const E = document.documentElement.classList.contains('tel') ? .6 : 1, S = 1 / Math.sqrt(E), MAX = 1400;
const long = P => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };
// des points espacés régulièrement, puis lissés : la main tremble, la route non
export function lisser(P, pas = 2) {
  const Q = [P[0]]; let r = pas; for (let i = 1; i < P.length; i++) { let [x, z] = P[i - 1]; const [u, v] = P[i]; let d = Math.hypot(u - x, v - z); while (d >= r) { const k = r / d; x += (u - x) * k; z += (v - z) * k; Q.push([x, z]); d -= r; r = pas; } r -= d; } const f = P[P.length - 1]; if (Q.length > 1 && Math.hypot(f[0] - Q[Q.length - 1][0], f[1] - Q[Q.length - 1][1]) < pas * .5) Q.pop(); Q.push(f);
  let R = Q; for (let k = 0; k < 3; k++) R = R.map((p, i) => i && i < R.length - 1 ? [(R[i - 1][0] + p[0] * 2 + R[i + 1][0]) / 4, (R[i - 1][1] + p[1] * 2 + R[i + 1][1]) / 4] : p); return R;
}
// on ne garde que les points qui comptent
function epurer(P, tol) { if (P.length < 3) return P; const [a, b] = [P[0], P[P.length - 1]], u = b[0] - a[0], v = b[1] - a[1], n = u * u + v * v || 1; let m = 0, k = 0; for (let i = 1; i < P.length - 1; i++) { const t = Math.min(1, Math.max(0, ((P[i][0] - a[0]) * u + (P[i][1] - a[1]) * v) / n)), d = Math.hypot(a[0] + u * t - P[i][0], a[1] + v * t - P[i][1]); if (d > m) { m = d; k = i; } } return m < tol ? [a, b] : [...epurer(P.slice(0, k + 1), tol).slice(0, -1), ...epurer(P.slice(k), tol)]; }

/* ----- le filet d'or : une lumière qui suit le doigt, puis s'envole en poussière ----- */
const LARGE = 6; // la lueur déborde du fil : demi-largeur du ruban, en épaisseurs de fil
export class Ruban {
  constructor(sc) {
    const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(MAX * 6); this.u = new Float32Array(MAX * 8); this.i = new Uint16Array(MAX * 6); for (const [k, a, n] of [['position', this.p, 3], ['aU', this.u, 4]]) { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } g.setIndex(new THREE.BufferAttribute(this.i, 1)); g.setDrawRange(0, 0);
    const U = this.U = { uT: { value: 0 }, uF: { value: 0 }, uC: { value: .1 }, uR: { value: 0 }, uK: { value: 1 } }, mat = (fort, f) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, depthFunc: f, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, uA: { value: fort } }, vertexShader: 'attribute vec4 aU; varying vec4 vU; void main(){ vU = aU; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec4 vU; uniform float uA, uT, uF, uC, uR, uK;
float hc(float x){ return fract(sin(x*127.1)*43758.5453); }
void main(){ // vU : distance, travers (-1 à 1), longueur, genre (moins de 2 : tracé ; ensuite, contour et blessures)
 float d = vU.x/uC, L = vU.z/uC, e = abs(vU.y)*${LARGE.toFixed(1)}, a; vec3 c, lu = vec3(0.);
 vec3 or1 = vec3(1.,.965,.80), or2 = vec3(1.,.80,.36), or3 = vec3(.80,.48,.10);
 if(vU.w < 2.){ float e0 = e; e /= uK;
  float r = L-d, H = min(15., L*.4), k = r/H, pt = k < 1. ? mix(3.0*smoothstep(0.,.62,k), 1., smoothstep(.62,1.,k)) : 1.; // la pointe, en feuille de lance
  or1 = mix(or1, vec3(1.,.90,.70), uR); or2 = mix(or2, vec3(1.,.44,.20), uR); or3 = mix(or3, vec3(.74,.13,.05), uR);
  float ne = smoothstep(0., min(60., L*.55), d), fil = smoothstep(pt, pt*.45, e)*step(.001,pt), bord = smoothstep(pt+.95, pt*.8, e)*step(.001,k);
  float on = pow(.5+.5*sin(d*.062-uT*5.2), 10.), ec = 0.; // une onde de lumière court vers la pointe
  for(int i=0;i<2;i++){ float l = 17.+float(i)*9., ce = floor(d/l), h = hc(ce+float(i)*57.), v = (h*2.-1.)*3.4, tw = pow(.5+.5*sin(uT*(3.+h*4.)+h*40.), 14.); vec2 q = vec2(d-(ce+.5+(hc(ce+9.)-.5)*.5)*l, vU.y*${LARGE.toFixed(1)}-v); ec += tw*(exp(-dot(q,q)*1.6)+.55*exp(-abs(q.x)*.9-abs(q.y)*7.)+.55*exp(-abs(q.y)*.9-abs(q.x)*7.)); }
  c = mix(or3, mix(or2, or1, clamp(smoothstep(.75,.0,e/max(pt,.01))*.75+on*.5,0.,1.)), fil); a = max(fil*.96, bord*.42); float ha = pow(max(0.,1.-e0/${LARGE.toFixed(1)}), 2.6);
  lu = or2*ha*(.20+.22*on)+or1*ec*.9; float s = d/L, fo = smoothstep(uF*1.35-.35, uF*1.35, s+.06*sin(d*.7))*(1.-uF*uF*uF); a *= ne*fo; lu *= (.25+.75*ne)*fo;
 } else {
  float bl = smoothstep(.45,.85,fract(vU.w)), pa = pow(.5+.5*cos(6.2832*(d/L-uT*.16)), 24.); or2 = mix(or2, vec3(1.,.36,.18), bl); or3 = mix(or3, vec3(.62,.10,.04), bl);
  float fil = smoothstep(1.,.35,e), bord = smoothstep(1.9,.8,e); c = mix(or3, mix(or2, or1, .25+.75*pa), fil); a = max(fil*(.58+.34*pa), bord*.24); lu = or2*pow(max(0.,1.-e/${LARGE.toFixed(1)}),3.)*(.07+.20*pa);
 }
 gl_FragColor = vec4(c*a+lu, a)*uA; }` });
    this.m = [new THREE.Mesh(g, mat(1, THREE.LessEqualDepth)), new THREE.Mesh(g, mat(.22, THREE.GreaterDepth))]; for (const m of this.m) { m.frustumCulled = false; m.renderOrder = 4; m.visible = false; sc.add(m); } this.sc = sc;
  }
  // L : lignes { P, g (0 tracé, 2 contour d'une troupe choisie ; décimales : blessures) } ; w : épaisseur du fil
  tracer(L, w) {
    let n = 0, k = 0; const R = L.reduce((s, l) => s + long(l.P), 0), pas = Math.max(w * 3.2, .35, R / (MAX - L.length * 6)), W = w * LARGE; this.U.uC.value = w;
    for (const l of L) {
      const P = l.P, T = long(P); if (T < .4) continue; const s0 = n; let i = 1, base = 0; const m = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let D = 0, fin = false; !fin && n < MAX; D += pas) {
        if (D >= T) { D = T; fin = true; } while (i < P.length - 1 && base + m(P[i - 1], P[i]) < D) { base += m(P[i - 1], P[i]); i++; } const a = P[i - 1], b = P[i], q = m(a, b) || 1, t = Math.min(1, (D - base) / q), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, u0 = P[Math.max(0, i - 2)], u1 = P[Math.min(P.length - 1, i + 1)]; let nx = -((b[1] - a[1]) / q * 2 + (u1[1] - u0[1]) / (m(u0, u1) || 1)), nz = (b[0] - a[0]) / q * 2 + (u1[0] - u0[0]) / (m(u0, u1) || 1); const nn = Math.hypot(nx, nz) || 1; nx /= nn; nz /= nn; const h = hauteur(x, z);
        for (const e of [-1, 1]) { const o = (n * 2 + (e > 0)) * 3, r = (n * 2 + (e > 0)) * 4, u = x + nx * W * e, v = z + nz * W * e; this.p[o] = u; this.p[o + 1] = Math.max(.02, hauteur(u, v), h - .3) + .12; this.p[o + 2] = v; this.u[r] = D; this.u[r + 1] = e; this.u[r + 2] = T; this.u[r + 3] = l.g; } n++;
        if (n - s0 > 1) { const c = (n - 2) * 2; this.i[k++] = c; this.i[k++] = c + 1; this.i[k++] = c + 2; this.i[k++] = c + 1; this.i[k++] = c + 3; this.i[k++] = c + 2; }
      }
    }
    this.g.setDrawRange(0, k); for (const m of this.m) m.visible = k > 0; if (k) { this.g.attributes.position.needsUpdate = this.g.attributes.aU.needsUpdate = this.g.index.needsUpdate = true; }
  }
  cacher() { if (this.m[0].visible) for (const m of this.m) m.visible = false; }
}
// le contour d'une troupe, d'un seul geste : l'enveloppe de ses hommes, un peu plus large qu'eux
function entourer(b) {
  const M = b.membres.filter(a => a.etat === 'vif'); if (!M.length) return null; const m = b.T.titan ? 5 : b.T.char ? 2.5 : b.cav ? 1.7 : b.T.geant ? 2 : M.length > 1 ? 1.15 : .85, P = [], N = M.length > 1 ? 40 : 26, d = (b.id * 1.7) % 6.28; for (let i = 0; i <= N + 1; i++) { const a = d + i / N * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); let q = null, v = -1e9; for (const w of M) { const s = w.x * x + w.z * z; if (s > v) { v = s; q = w; } } const r = m * (1 + .035 * (i / N - .5)); P.push([q.x + x * r, q.z + z * r]); } return P;
}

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
    const t = this.chemin_; if (!t) return; const [x, z] = this.sol(px, py), P = t.P, q = P[P.length - 1]; t.e = [px, py]; t.fin = [x, z]; t.neuf = true; if (Math.hypot(q[0] - x, q[1] - z) < 1.3) return; t.fin = null;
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
    const t = this.chemin_; this.chemin_ = null; if (!t) return; this.trait_ = t.T; const L = t.L.filter(b => !b.mort), [px, py] = t.e; if (!L.length) return this.majRuban(true); if (t.civ) { this.donne = true; this.travail(L, px, py); return this.majRuban('or'); }
    const P = t.P, [x, z] = P[P.length - 1], c = this.cibleSous(px, py, x, z); if (!c && L.some(b => b.T.famille === 'arc') && this.murSous(px, py)) { this.majRuban('or'); return this.ordonner(px, py); } if (this.interdit(L, x, z, c)) return this.majRuban(true);
    const cap = this.capFin(P), F = this.places(L, x, z, cap), R = epurer(lisser(P), 1.3).slice(0, 60), a = v => Math.round(v * 10) / 10; this.jeu.tracerMarche(F.map(f => f[0]), JSON.stringify({ P: R.map(p => p.map(a)), F: F.map(f => [a(f[1]), a(f[2])]), cap: Math.round(cap * 1000) / 1000 }), c || null);
    if (t.charge) { let k = 0; for (const b of L) if (!b.civ && this.jeu.prendrePosture(b, 'attaque', k > 0)) k++; if (k) this.message('Charge !', 'or'); } this.donne = true; const [ex, ez] = c ? c.membres ? c.centre() : [c.x, c.z] : [x, z]; if (!c && F.length > 1) for (const [, u, v] of F.slice(0, 12)) this.fx.onde(u, v, 2.4, t.charge ? [1, .42, .14] : [1, .80, .36], .8); else this.fx.onde(ex, ez, c ? c.membres ? 3.4 : c.r : 3.0, c ? [1, .16, .05] : [1, .80, .36], .8); this.son.jouer(L.some(b => b.cav) ? 'ordreCheval' : 'ordre'); this.apprendre(0); this.finMulti(); this.majRuban('or');
  },
  interdit(L, x, z, c) {
    const j = this.jeu, [cx, cz] = c ? c.membres ? c.centre() : [c.x, c.z] : [x, z], [mx, mz] = L[0].centre(); if (!ville.fermee || dansTroie(cx, cz) === dansTroie(mx, mz) || c?.haut && L.every(b => b.T.famille === 'arc')) return false;
    this.son.jouer('non'); this.message(!j.grec ? 'Derrière ces murs, ton peuple est à l’abri. La bataille est dans la plaine.' : dansTroie(mx, mz) ? 'La porte est close : il faut d’abord l’ouvrir.' : j.acte < 2 ? 'Les murs de Troie sont imprenables. Bats d’abord ses alliés.' : 'Les murs de Troie sont imprenables. Il faut une ruse…', 'rouge'); return true;
  },
  // le filet d'or sous le doigt ; une fois lâché, il se défait vers sa pointe et rien ne reste au sol
  majRuban(fin) {
    const n = performance.now(), t = this.chemin_, d = this.cam.d; this.cerner(d); const R = this.ruban ??= new Ruban(this.jeu.sc); if (R.sc !== this.jeu.sc) return; const U = R.U; U.uT.value = n / 1000 % 1000; const or = (x, z, f) => { const r = Math.random; this.fx.un(x + (r() - .5) * f, hauteur(x, z) + .2 + r() * .3, z + (r() - .5) * f, (r() - .5) * .7, .5 + r() * 1.1, (r() - .5) * .7, .5 + r() * .6, -.25, .03 + d * .0009, .008, 3.0, 1.9, .62, .95); };
    if (t) { this.viserChemin(t); this.fonte_ = null; U.uF.value = 0; U.uR.value += ((t.cible ? 1 : t.charge ? .82 : 0) - U.uR.value) * .2; const ep = this.epaisseur(t); this.ep_ = Math.abs((this.ep_ ?? ep) - ep) > 1 ? ep : (this.ep_ ?? ep) + (ep - (this.ep_ ?? ep)) * .25; U.uK.value = this.ep_; if (t.neuf) { t.neuf = false; const P = t.fin ? [...t.P, t.fin] : t.P; t.T = lisser(P, Math.max(.7, d * .02)); R.tracer([{ P: t.T, g: 0 }], Math.min(.26, Math.max(.045, d * .0030)) * S); if (t.fin && Math.random() < .55) or(...t.fin, d * .022); } if (t.charge && Math.random() < .5) { const q = t.fin || t.P[t.P.length - 1]; this.fx.braise(q[0], hauteur(...q) + .2, q[1], .7); } return; }
    if (fin && R.m[0].visible && !this.fonte_) this.fonte_ = { t0: n, T: this.trait_, k: 0, vif: fin === 'or' }; const f = this.fonte_; if (!f) return R.cacher();
    const k = U.uF.value = Math.min(1, (n - f.t0) / (f.vif ? 620 : 220)); if (f.vif && f.T) { const N = Math.min(46, f.T.length); while (f.k < k * N) { const q = f.T[Math.floor(f.k++ / N * f.T.length)]; or(q[0], q[1], .5); } } if (k >= 1) { this.fonte_ = this.trait_ = null; R.cacher(); }
  },
  // les troupes choisies : un fil d'or très fin autour d'elles, où glisse un reflet ; il rougit quand elles souffrent
  cerner(d) { const R = this.cerne ??= new Ruban(this.jeu.sc); if (R.sc !== this.jeu.sc) return; R.U.uT.value = performance.now() / 1000 % 1000; const vise = this.sousPencil(); if (!this.sel.size && !vise) return R.cacher(); if (this.sel.size > 9 && (this.tCe = !this.tCe)) return; const L = []; for (const b of this.sel) { if (b.mort) continue; const P = entourer(b); if (P) L.push({ P, g: 2 + Math.min(.95, Math.max(0, 1 - b.pv)) }); } if (vise) { const P = entourer(vise); if (P) L.push({ P, g: vise.camp ? 2 : 2.95 }); } R.tracer(L, Math.min(.16, Math.max(.024, d * .0017)) * S); },
  dessinerLasso(x) {
    const P = this.lasso_; if (!P || P.length < 2) return; x.save(); x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = 'rgba(255,214,120,.07)'; x.fill(); x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.lineJoin = x.lineCap = 'round'; x.lineWidth = 6; x.strokeStyle = 'rgba(255,196,84,.16)'; x.stroke(); x.lineWidth = 3; x.strokeStyle = 'rgba(214,140,36,.38)'; x.stroke(); x.lineWidth = 1.4; x.strokeStyle = 'rgba(255,238,184,.95)'; x.stroke(); x.restore();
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
