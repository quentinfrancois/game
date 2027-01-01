// Le vent : un seul pour tout le jeu. Il forcit, faiblit, tourne, et pousse à la fois l'herbe, les arbres, les drapeaux, les flammes et la fumée.
// Il vit par épisodes d'une à deux minutes. Quand il doit beaucoup tourner, il tombe d'abord, comme un vrai vent, puis se relève ailleurs.
import * as THREE from '../lib/three.module.min.js';

const R = Math.random, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, tour = a => a - Math.round(a / TAU) * TAU;
export const VENT_ROC = 1.7, VENT_TRAIT = 3.4; // prise au vent d'un rocher, d'une flèche : la flèche est légère, elle s'écarte davantage
export const BRISE = 4.9; // mètres par seconde quand la force vaut 1 : une bonne brise
const CAP0 = Math.atan2(.94, .34), PAS = .25, NH = 80, AGES = 9; // mémoire du vent : un point tous les quarts de seconde, sur vingt secondes
// bruit doux : passe par des hauteurs tirées au sort, une par unité de temps
const has = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }, onde = t => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return has(i) + (has(i + 1) - has(i)) * u; };

export const vent = {
  cap: CAP0, f: 1, dx: .94, dz: .34, x: .94 * BRISE, z: .34 * BRISE, // d'où il pousse, sa force, sa direction, sa vitesse
  vers: CAP0, vc: 0, but: 1, niv: 1, reste: 14 + R() * 12, creux: 0, suite: null, t: R() * 900, fige: 0,
  // ce que lisent les matières. uAirD : le chemin parcouru par les rafales dans le bruit de la prairie. uAirV : direction, pliée par la force, puis la force. uAirM : le chemin en mètres. uAirA : le vent moyen depuis tant de secondes, pour la fumée
  U: { uAirD: { value: new THREE.Vector2(R(), R()) }, uAirV: { value: new THREE.Vector4(.94, .34, 1, 0) }, uAirM: { value: new THREE.Vector2() }, uAirA: { value: Array.from({ length: AGES }, () => new THREE.Vector2(.75, .22)) } },
  hx: new Float64Array(NH), hz: new Float64Array(NH), ih: 0, th: 0, mx: 0, mz: 0, bruit: null,
  maj(dt) {
    if (!(dt > 0)) return; dt = Math.min(dt, .1); this.t += dt; const t = this.t;
    if (!this.fige && (this.reste -= dt) <= 0) this.tourner_();
    if (this.creux > 0 && (this.creux -= dt) <= 0 && this.suite) { this.vers = this.suite[0]; this.but = this.suite[1]; this.suite = null; }
    this.niv += (this.but - this.niv) * Math.min(1, dt / (this.creux > 0 ? 2.2 : 5)); { const e = tour(this.vers - this.cap); this.vc += (borne(e * .5, -.26, .26) - this.vc) * Math.min(1, dt * .8); this.cap += this.vc * dt; }
    // par-dessus, les bouffées : la force respire et la direction hésite
    const f = this.f = Math.max(.16, this.niv * (1 + .30 * onde(t / 5.3) + .15 * onde(t / 1.9 + 40))), c = this.cap + (.17 * onde(t / 7.1 + 80) + .06 * onde(t / 1.7 + 120)) / Math.max(.6, f); this.dx = Math.sin(c); this.dz = Math.cos(c); this.x = this.dx * f * BRISE; this.z = this.dz * f * BRISE;
    const U = this.U, d = U.uAirD.value; d.x = (d.x + this.x * .012 * dt) % 1; d.y = (d.y + this.z * .012 * dt) % 1; const pli = Math.min(1.7, .28 + .72 * f); U.uAirV.value.set(this.dx * pli, this.dz * pli, f, pli); U.uAirM.value.x += this.x * dt; U.uAirM.value.y += this.z * dt;
    this.mx += this.dx * f * .78 * dt; this.mz += this.dz * f * .78 * dt; this.th += dt; while (this.th >= PAS) { this.th -= PAS; this.ih = (this.ih + 1) % NH; this.hx[this.ih] = this.mx; this.hz[this.ih] = this.mz; }
    for (let i = 0; i < AGES; i++) { const [a, b] = this.passe(i * 2 + .3); U.uAirA.value[i].set(a, b); }
  },
  // un nouvel épisode : le plus souvent la même brise à peu de chose près, parfois une saute de vent
  tourner_() {
    const h = R(), n = h < .16 ? .34 : h < .52 ? .74 : h < .84 ? 1.12 : h < .97 ? 1.55 : 1.95, grand = R() < .42, c = this.cap + (grand ? (R() < .5 ? -1 : 1) * (1.0 + R() * 1.5) : (R() - .5) * .9); this.reste = 45 + R() * 55;
    if (grand) { this.but = Math.min(this.niv, .34); this.creux = 5 + R() * 4; this.suite = [c, Math.max(.6, n)]; } else { this.vers = c; this.but = n; }
  },
  // le vent moyen depuis a secondes : une bouffée de fumée se trouve là où l'air l'a portée depuis sa naissance. Rend [x, z], .78 pour une bonne brise
  passe(a) { a = borne(a, .3, (NH - 2) * PAS); const u = (a - this.th) / PAS; if (u <= 0) return [this.dx * this.f * .78, this.dz * this.f * .78]; const i = Math.floor(u), k = u - i, p = (this.ih - i + NH * 2) % NH, q = (p - 1 + NH) % NH, x = this.hx[p] + (this.hx[q] - this.hx[p]) * k, z = this.hz[p] + (this.hz[q] - this.hz[p]) * k; return [(this.mx - x) / a, (this.mz - z) / a]; },
  // ce que l'air ajoute à un projectile, en m/s², tant qu'il vole : la brise des trois dernières secondes, celle que montrent les drapeaux, pas la bouffée de l'instant. k : sa prise au vent
  pousse(k) { const [x, z] = this.passe(3), q = k / .78 * Math.min(1, 1.5 / Math.max(.01, Math.hypot(x, z))); return [x * q, z * q]; },
  // de combien il s'écarte en T secondes ; part : ce que le tireur n'a pas su corriger
  ecart(k, T, part = 1) { const [x, z] = this.pousse(k), q = .5 * T * T * part; return [x * q, z * q]; },
  // à plusieurs, le vent de l'hôte souffle chez tous
  suivre([cap, niv, but, vers, t]) { this.fige = 0; this.reste = 30; this.creux = 0; this.suite = null; if (Math.abs(tour(cap - this.cap)) > .5) this.cap = cap; this.vers = vers; this.niv += (niv - this.niv) * .3; this.but = but; if (Math.abs(t - this.t) > 1.5) this.t = t; },
  etat() { return [this.cap, this.niv, this.but, this.vers, this.t].map(v => Math.round(v * 100) / 100); },
  // les rafales que l'on voit courir sur l'herbe passent aussi sur les drapeaux : même bruit, même endroit, même instant
  rafale(x, z) { const b = this.bruit; if (!b) return 1; const d = this.U.uAirD.value, S = b.S, u = ((x * .012 - d.x) % 1 + 1) % 1 * S - .5, v = ((z * .012 - d.y) % 1 + 1) % 1 * S - .5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = (a, e) => b.d[(((e % S) + S) % S * S + ((a % S) + S) % S) * 4], r = ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g) / 255, k = borne((r - .35) / .4, 0, 1); return .66 + .68 * k * k * (3 - 2 * k); },
  // pour les essais : un vent tenu à ce cap et à cette force ; sans rien, il reprend sa liberté
  tenir(cap, f) { this.fige = cap === undefined ? 0 : 1; if (this.fige) { this.cap = this.vers = cap; this.vc = 0; this.niv = this.but = f; this.creux = 0; this.suite = null; } },
};
{ const n = NH; for (let i = 0; i < n; i++) { vent.hx[i] = -(n - 1 - i) * PAS * .73; vent.hz[i] = -(n - 1 - i) * PAS * .27; } vent.ih = n - 1; } // avant le premier instant, la même brise soufflait déjà

// ce que lisent les plantes, d'une seule lecture du bruit, qui avance avec le vent. RAFALE(p).r : où l'air souffle fort, par nappes de vingt mètres. vague : dans une rafale, l'air roule, par bouffées
// de cinq à dix mètres, jamais régulières (des sinus feraient un damier). souffle : la clarté qui court sur l'herbe couchée. pli : jusqu'où une tige penche sans s'allonger
export const VENT_GLSL = `
#ifndef VENT_
#define VENT_
uniform vec2 uAirD; uniform vec4 uAirV;
#define RAFALE(p) texture2D(uBr, (p)*.012-uAirD).rgb
float vague(vec3 r){ return clamp((r.g*.9+r.b*1.1-1.)*3.8, -1., 1.); }
float souffle(float r1, float va){ return .945+.15*r1+(.045+.15*r1)*va*min(1.2, uAirV.w); }
vec3 pli(vec2 l){ float k = 1./sqrt(1.+.9*dot(l,l)); return vec3(l*k, k); }
#endif
`;
