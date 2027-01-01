// Ce que portent les gens de métier. Leur tunique, leur coiffe et leur charge disent ce qu'ils font : rien ne flotte au-dessus d'eux.
// Chapeau de paille à larges bords pour les champs et la chasse (le pétase), bonnet de feutre pour les artisans (le pilos), calotte de cuir
// pour la mine (Homère la nomme kataityx, Iliade X, 258), voile noué pour qui va à la fontaine, comme sur les vases.
import * as THREE from '../lib/three.module.min.js';
import { Bati } from './bati.js';
import { Os } from './chutes.js';
import { uni } from './nature.js';
import { lireOs } from './lances.js';

const TAU = Math.PI * 2, S = Math.sin, C = Math.cos, MAX = 90, VUE = 30000; // au carré : plus loin, une coiffe ne se voit plus
const PAILLE = [.60, .43, .17], PAILLE2 = [.42, .28, .10], FEUTRE = [.15, .085, .045], FEUTRE2 = [.55, .48, .36], CUIR = [.115, .062, .034], CUIR2 = [.055, .032, .020], LIN = [.16, .36, .52], LIN2 = [.60, .58, .50], OSIER = [.34, .21, .09], OSIER2 = [.22, .13, .055], ARGILE = [.48, .19, .085], NOIR = [.035, .028, .025], ECORCE = [.17, .105, .060], COUPE = [.56, .38, .20], ROCHE = [.36, .34, .31], ROCHE2 = [.47, .44, .38], EPI = [.66, .50, .17], CORDE = [.40, .31, .18];

// la tunique de chaque métier, la coiffe, et ce que l'on porte en rentrant
const TENUES = {
  nour: { c: [.62, .41, .10], tete: 'petase', dos: 'gerbe' }, bois: { c: [.085, .185, .055], tete: 'bonnet', dos: 'buches' },
  mine: { c: [.155, .125, .110], tete: 'calotte', dos: 'hotte' }, eau: { c: [.10, .36, .50], tete: 'voile', dos: 'jarre' }, macon: { tete: 'bonnetClair' },
};
const METIER = { champ: 'nour', gibier: 'nour', nour: 'nour', bois: 'bois', mine: 'mine', eau: 'eau' };
const metierDe = b => b.T.outil ? 'macon' : b.hab ? b.role_ = b.spec || METIER[b.tache?.type] || b.role_ : null;
// la couleur de sa tunique ; d'un homme à l'autre, la teinture n'a jamais tout à fait pris pareil
export function teintDe(a) {
  const b = a.bat; if (!b?.hab || b.enfance > 0) return null; const k = metierDe(b), T = TENUES[k]; if (!T) return null; if (a.tenue_ === k) return a.teint_;
  a.tenue_ = k; const v = .84 + (a.id * 37 % 101) / 101 * .34; return a.teint_ = T.c.map((q, i) => q * v * (1 + .07 * S(a.id * 5.1 + i * 2)));
}

/* ----- les formes, dans le repère de l'os au repos ; la tête est à l'origine, le regard vers +z ----- */
const tourner = (b, P, n = 16) => { for (let i = 0; i < P.length - 1; i++) b.fut(0, P[i][0], 0, P[i][1], P[i + 1][1], P[i + 1][0] - P[i][0] || .001, P[i][2], 3, n, i === P.length - 2); return b; };
const FORMES = {
  petase() { // le bord retombe un peu ; un ruban serre la calotte
    const b = new Bati(), n = 22; for (const [r0, y0, r1, y1, c] of [[.335, .004, .245, .034, PAILLE], [.245, .034, .128, .046, PAILLE]]) for (let j = 0; j < n; j++) { const a = j / n * TAU, e = (j + 1) / n * TAU, o = k => .012 * S(k * 2 + .6) + .008 * S(k * 3), p = (k, r, y) => [S(k) * r, y + o(k) * (r > .3 ? 1 : .4), C(k) * r]; b.quad(p(a, r0, y0), p(e, r0, y0), p(e, r1, y1), p(a, r1, y1), c, 3).quad(p(e, r0, y0 - .008), p(a, r0, y0 - .008), p(a, r1, y1 - .008), p(e, r1, y1 - .008), PAILLE2, 3); }
    return tourner(b, [[.040, .138, FEUTRE], [.066, .134, PAILLE], [.120, .112, PAILLE], [.150, .070, PAILLE], [.164, .020, PAILLE]]).geo();
  },
  bonnet() { return tourner(new Bati(), [[-.004, .146, FEUTRE], [.026, .146, [.20, .12, .06]], [.030, .136, FEUTRE], [.085, .122, FEUTRE], [.135, .092, FEUTRE], [.175, .052, FEUTRE], [.196, .014, FEUTRE]]).geo(); },
  bonnetClair() { return tourner(new Bati(), [[-.004, .146, FEUTRE2], [.026, .146, [.42, .35, .24]], [.030, .136, FEUTRE2], [.085, .122, FEUTRE2], [.135, .092, FEUTRE2], [.175, .052, FEUTRE2], [.196, .014, FEUTRE2]]).geo(); },
  calotte() { // des quartiers de cuir cousus, un rabat sur la nuque et un sur chaque oreille
    const b = tourner(new Bati(), [[-.006, .142, CUIR2], [.018, .142, CUIR], [.062, .136, CUIR], [.105, .112, CUIR], [.134, .070, CUIR], [.146, .016, CUIR2]]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.repere(S(a) * .126, .030, C(a) * .126, a, -.42).boite(0, 0, 0, .014, .095, .012, CUIR2, 3).fin(); }
    for (let i = -3; i <= 3; i++) { const a = Math.PI + i * .30; b.repere(S(a) * .126, -.098, C(a) * .126, a, -.10).boite(0, 0, 0, .050, .10, .014, CUIR, 3).fin(); } for (const s of [-1, 1]) b.repere(s * .128, -.10, .012, s * Math.PI / 2, -.04).boite(0, 0, 0, .070, .10, .014, CUIR, 3).fin(); return b.geo();
  },
  voile() { // un lin serré sur les cheveux, noué sur la nuque, les deux pans dans le dos
    const b = tourner(new Bati(), [[-.010, .147, LIN2], [.014, .148, LIN], [.060, .146, LIN], [.105, .126, LIN], [.140, .084, LIN], [.156, .020, LIN]]); b.repere(0, -.020, -.158).boite(0, 0, 0, .062, .050, .050, LIN, 3).fin(); for (const s of [-1, 1]) b.repere(s * .030, -.170, -.176, s * .25, .12, s * .10).boite(0, 0, 0, .056, .17, .014, LIN, 3, .75).boite(0, 0, 0, .070, .018, .016, LIN2, 3).fin(); return b.geo();
  },
  // sur le dos ou l'épaule ; l'origine est entre les omoplates
  hotte() { const b = panier(new Bati(), .150, .215, .34); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? .115 : 0; b.repere(S(a) * r, .27 + (i ? 0 : .05) + .018 * S(i * 3), C(a) * r, i * 1.7, i * .9, i * .6).boite(0, 0, 0, .13, .10, .11, i % 3 ? ROCHE : ROCHE2, 3).fin(); } return sangles(b).geo(); },
  gerbe() { const b = panier(new Bati(), .140, .190, .30); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .018 + .140 * Math.sqrt(i / 26), q = .10 + r * 1.3; b.repere(S(a) * r, .18, C(a) * r, a, q).boite(0, 0, 0, .012, .30 + .05 * S(i * 5), .012, PAILLE, 3).fut(0, .30 + .05 * S(i * 5), 0, .018, .006, .085, EPI, 3, 5).fin(); } return sangles(b).geo(); },
  buches() { const b = new Bati(); [[0, 0, .062, 1.30], [.115, .012, .054, 1.18], [-.108, .016, .056, 1.24], [.055, .100, .052, 1.12], [-.052, .104, .058, 1.28], [.002, .190, .046, 1.06]].forEach(([x, y, r, l], i) => { b.repere(x, y, -l / 2 + .04 * S(i * 3), .02 * S(i * 7), Math.PI / 2).fut(0, 0, 0, r, r * .90, l, ECORCE, 3, 8, false).fut(0, l - .002, 0, r * .90, r * .88, .004, COUPE, 3, 8).fin(); b.repere(x, y, -l / 2 + .04 * S(i * 3), 0, -Math.PI / 2).fut(0, 0, 0, r, r * .98, .004, COUPE, 3, 8).fin(); }); for (const z of [-.30, .30]) b.repere(0, .085, z, 0, Math.PI / 2).fut(0, -.018, 0, .178, .178, .036, CORDE, 3, 12, false).fin(); return b.geo(); },
  jarre() { const b = tourner(new Bati(), [[0, .070, NOIR], [.030, .075, ARGILE], [.120, .165, ARGILE], [.205, .190, NOIR], [.245, .186, ARGILE], [.315, .140, ARGILE], [.355, .070, NOIR], [.415, .062, ARGILE], [.440, .092, NOIR], [.452, .088, NOIR]]); for (const s of [-1, 1]) { b.repere(s * .185, .255, 0, 0, 0, s * -.95).fut(0, -.05, 0, .018, .018, .11, NOIR, 3, 6).fin(); } for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.repere(S(a) * .085, -.022, C(a) * .085, a + Math.PI / 2, 0, 0).boite(0, 0, 0, .034, .034, .066, LIN2, 3).fin(); } return b.geo(); }, // un coussinet de lin la cale sur la tête
};
function panier(b, r0, r1, h) { const n = 14, L = 6; for (let i = 0; i < L; i++) { const a = r0 + (r1 - r0) * i / L, c = r0 + (r1 - r0) * (i + 1) / L; b.fut(0, h * i / L, 0, a + (i & 1) * .006, c + (i & 1) * .006, h / L, i & 1 ? OSIER : OSIER2, 3, n, false); } b.fut(0, h - .012, 0, r1 + .014, r1 + .014, .030, OSIER, 3, n, false).fut(0, 0, 0, r0, r0, .006, OSIER2, 3, n); b.fut(0, h * .80, 0, r1 * .96, r1 * .96, .006, OSIER2, 3, n); return b; }
const sangles = b => { for (const s of [-1, 1]) b.repere(s * .115, .03, .300).boite(0, 0, 0, .030, .30, .010, CUIR, 3).fin().repere(s * .115, .325, .16, 0, .0).boite(0, 0, 0, .030, .010, .30, CUIR, 3).fin(); return b; };

// [os, décalage, inclinaison vers l'avant]
const POSE = { petase: [5, [0, .100, .004], -.07], bonnet: [5, [0, .100, .006], -.10], bonnetClair: [5, [0, .100, .006], -.10], calotte: [5, [0, .100, .006], -.06], voile: [5, [0, .100, .004], -.12], jarre: [5, [0, .222, -.004], 0], hotte: [3, [0, -.17, -.330], -.10], gerbe: [3, [0, -.15, -.310], -.10], buches: [3, [.215, .235, .02], .10] };

// paille, feutre, cuir, osier : mats, et la trame suit la forme
const matiere = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .90, metalness: 0, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uBr = uni.bruit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLo = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLo; uniform sampler2D uBr;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float a = texture2D(uBr, vec2(vLo.x*2.3+vLo.y*.9, vLo.z*2.1+vLo.y*1.7)).g, r = length(vLo.xz), px = fwidth(r)+fwidth(vLo.y), pa = smoothstep(.20,.30, diffuseColor.r-diffuseColor.b); float tr = .5+.5*sin(r*420.+vLo.y*300.); diffuseColor.rgb *= (.70+.60*a)*mix(1., .78+.40*tr, pa*(1.-smoothstep(.002,.007,px))); }'); }; m.customProgramCacheKey = () => 'tenues'; return m; };

const B = new Float64Array(12), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), T = new THREE.Vector3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4();
export class Tenues {
  constructor(sc) { const mat = matiere(); this.L = {}; for (const k in FORMES) { const m = this.L[k] = new THREE.InstancedMesh(FORMES[k](), mat, MAX); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.castShadow = m.receiveShadow = true; sc.add(m); } }
  vider() { for (const k in this.L) this.L[k].n_ = 0; }
  // on vient de dessiner cet homme : sa coiffe suit sa tête, sa charge suit son dos
  porter(a, rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, m) {
    if (m > VUE || a.bat.enfance > 0) return; const t = TENUES[metierDe(a.bat)]; if (!t || !Os[rg]) return; Q.setFromEuler(E.set(tang, cap, roul, 'YXZ')); M.compose(P.set(x, y, z), Q, T.setScalar(ec)); const ph = a.bat.phase, charge = t.dos && a.charge > 0 && (ph === 'rentre' || ph === 'porte') && !a.rag;
    this.poser_(t.tete, rg, f0, f1, mx); if (charge) this.poser_(t.dos, rg, f0, f1, mx);
  }
  poser_(k, rg, f0, f1, mx) {
    const I = this.L[k]; if (I.n_ >= MAX) return; const O = Os[rg], [os, d, r] = POSE[k], o = O.r[os]; lireOs(O.D, os, f0, f1, mx, B); M2.set(B[0], B[1], B[2], B[3], B[4], B[5], B[6], B[7], B[8], B[9], B[10], B[11], 0, 0, 0, 1); I.setMatrixAt(I.n_++, M3.multiplyMatrices(M, M2).multiply(M2.makeRotationX(r).setPosition(o[0] + d[0], o[1] + d[1], o[2] + d[2])));
  }
  envoyer() { for (const k in this.L) { const m = this.L[k]; m.count = m.n_; m.visible = m.n_ > 0; if (m.n_) m.instanceMatrix.needsUpdate = true; } }
}
