// Les gestes des jours de fête : s'asseoir sur un gradin, battre des mains, danser la ronde la main dans la main, souffler dans l'aulos, lutter, lancer le disque, boire.
// Rien n'est inventé. La ronde est celle du bouclier d'Achille : « jeunes gens et jeunes filles dansaient, se tenant par le poignet » (Iliade, XVIII, 590-606).
// Les lutteurs s'arc-boutent « comme les poutres d'un toit » (XXIII, 712). Le disque se lance comme chez Myron. Les poses suivent les règles d'escrime.js : pm et ps, les mains, en mètres devant l'homme.
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t, lisse = (t, a = 0, b = 1) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, melV = (A, B, k) => A.map((v, i) => mel(v, B[i], k));
const NU = { sans: 1, m: [0, 0, 0], s: [0, 0, 0], a: [60, 20], n: [-60, 10], cm: [-.8, -.5, -.2], cs: [.8, -.5, -.2], k: [0], r: [0], sol: 0 };
const bosse = (u, a, b, c, d) => lisse(u, a, b) * (1 - lisse(u, c, d)); // monte de a à b, redescend de c à d

/* ---------- sur les gradins : les pieds sur la marche d'en dessous ---------- */
export const SIEGE = .49; // de combien descend le bassin d'un homme assis sur un gradin
const ASSIS = { ...NU, b: [0, -SIEGE, 0, 0, -3, 0], t: [0, 5, 0], h: [0, 0], g: [.13, .40, 9, 0, 0], d: [-.13, .40, -9, 0, 0], pm: [-.17, .60, .33], ps: [.17, .60, .33], cm: [-.9, -.25, -.35], cs: [.9, -.25, -.35] };
const assis = u => { const w = TAU * u, r = S(2 * w); return { ...ASSIS, b: [.008 * S(w), -SIEGE, 0, 2 * S(w), -3, 0], t: [4 * S(w - .4), 6 + 1.3 * r, 1.5 * S(w)], h: [13 * S(w - .6) + 5 * S(2 * w), 1 + 2 * S(w + 1)] }; };
// il écoute, le coude sur le genou, le menton dans la main
const ecoute = u => { const w = TAU * u; return { ...ASSIS, b: [.01, -SIEGE, .01, -4, 7, 0], t: [-9 + 1.5 * S(w), 27 + 1.2 * S(2 * w), -4], h: [2 + 5 * S(w - .5), 1], pm: [-.09, .965 - .004 * S(2 * w), .385], ps: [.11, .62, .36], cm: [-.45, -1, .25], cs: [.9, -.3, -.2] }; };
// il bat des mains : deux coups par cycle
const bat = u => { const o = .5 + .5 * C(2 * TAU * u), e = Math.pow(o, .7), w = TAU * u; return { ...ASSIS, b: [0, -SIEGE, .01, 0, 1, 0], t: [3 * S(w), 9 + 1.5 * (1 - e), 0], h: [4 * S(w), -3], pm: [mel(-.022, -.17, e), 1.03 + .03 * e, .36 - .02 * e], ps: [mel(.022, .17, e), 1.00 - .02 * e, .36 - .02 * e], cm: [-.8, -.8, .1], cs: [.8, -.8, .1] }; };
// il acclame, les bras levés
const acclame = u => { const w = TAU * u, a = .5 + .5 * S(w), b = .5 + .5 * S(w + 1.9); return { ...ASSIS, b: [0, -SIEGE + .02, .02, 0, 0, 0], t: [5 * S(w), 2 - 3 * a, 3 * S(w + .8)], h: [3 * S(w), -11], pm: [-.30 - .05 * b, 1.38 + .17 * a, .14 + .10 * b], ps: [.30 + .05 * a, 1.38 + .17 * b, .14 + .10 * a], cm: [-1, -.2, .1], cs: [1, -.2, .1] }; };

/* ---------- à table : assis sur un tabouret ; les héros d'Homère festoient assis, jamais couchés ---------- */
const BAS = .535, TABLE = { ...NU, b: [0, -BAS, 0, 0, 2, 0], t: [0, 8, 0], h: [0, 2], g: [.15, .34, 12, 0, 0], d: [-.15, .30, -12, 0, 0], cm: [-.8, -.6, -.1], cs: [.8, -.6, -.1] };
const boit = u => { const k = bosse(u, .30, .44, .56, .70), w = TAU * u, r = .35 * S(w) + .2 * S(3 * w); return { ...TABLE, t: [9 * r, 8 - 9 * k, 0], h: [22 * r * (1 - k), 1 - 15 * k], pm: melV([-.15, .635, .42], [-.030, .945, .225], k), ps: [.20, .60, .37 + .01 * S(w)], cm: [-.9, -.3 - .4 * k, .1] }; };
const conte = u => { const w = TAU * u, g = .5 + .5 * S(w - .7), h = .5 + .5 * S(2 * w + .6); return { ...TABLE, b: [0, -BAS, .01, 5 * S(w), 3, 0], t: [13 * S(w - .3), 11 - 3 * g, 0], h: [16 * S(w - .1), 1 - 3 * h], pm: [-.17, .635, .42], ps: [.20 + .12 * g, .80 + .22 * g * h, .40 + .04 * h], cs: [.8, -.8, .1] }; };
const batTable = u => { const p = bat(u); return { ...TABLE, t: p.t, h: [6 * S(TAU * u), -2], pm: [p.pm[0], p.pm[1] - .05, p.pm[2]], ps: [p.ps[0], p.ps[1] - .05, p.ps[2]], cm: p.cm, cs: p.cs }; };

/* ---------- la ronde ---------- */
export const PAS_R = .42, MAIN_R = [.478, 1.17, .11]; // un pas de côté ; où sa main rejoint celle du voisin (côté, hauteur, avant)
// c : 1 il va vers sa gauche, -1 vers sa droite. Un pied s'écarte, l'autre le rejoint en passant devant ; au repos entre deux pas, il fléchit et se redresse
const pas = (u, c, L) => { const a = lisse(u, .02, .46), b = lisse(u, .50, .96), A = [.115 + L * a - L * u, 0, 7, .055 * S(Math.PI * borne((u - .02) / .44, 0, 1)), 10 * S(Math.PI * borne((u - .02) / .44, 0, 1))], k = S(Math.PI * borne((u - .5) / .46, 0, 1)), B = [-.115 + L * b - L * u, .10 * k, -7, .05 * k, 16 * k]; return c > 0 ? { g: A, d: B, x: (A[0] + B[0]) / 2 } : { g: [-B[0], B[1], 7, B[3], B[4]], d: [-A[0], A[1], -7, A[3], A[4]], x: -(A[0] + B[0]) / 2 }; };
const ronde = (u, c) => { const p = pas(u, c, PAS_R), w = TAU * u, f = .5 - .5 * C(2 * w); return { ...NU, b: [p.x * .55, -.052 + .030 * f, 0, c * 9, 2, c * 2.5 * S(w)], t: [c * (8 + 4 * S(w)), 1, c * -3 * S(w)], h: [c * 17, 3], g: p.g, d: p.d, pm: [-MAIN_R[0], MAIN_R[1] + .018 * S(2 * w), MAIN_R[2]], ps: [MAIN_R[0], MAIN_R[1] + .018 * S(2 * w), MAIN_R[2]], cm: [-.3, -1, -.3], cs: [.3, -1, -.3] }; };
// le chœur s'arrête : sur place, les mains jointes montent et redescendent, les corps se balancent ensemble
const epode = u => { const w = TAU * u, h = .5 - .5 * C(w), b = S(2 * w); return { ...NU, b: [.045 * b, -.045 - .025 * C(4 * w), .02 * h, 0, 1 - 3 * h, 2 * b], t: [0, 1 - 5 * h, -3 * b], h: [0, 5 - 15 * h], g: [.13, .01, 8, 0, 5 * borne(-b, 0, 1)], d: [-.13, .01, -8, 0, 5 * borne(b, 0, 1)], pm: [-MAIN_R[0], MAIN_R[1] + .40 * h, MAIN_R[2] + .05 * h], ps: [MAIN_R[0], MAIN_R[1] + .40 * h, MAIN_R[2] + .05 * h], cm: [-.4, -1, -.2], cs: [.4, -1, -.2] }; };

/* ---------- le chœur tragique : quinze corps, un seul geste ---------- */
const CHANTE = { ...NU, b: [0, -.045, 0, 0, 2, 0], t: [0, 3, 0], h: [0, 2], g: [.13, .07, 10, 0, 0], d: [-.14, -.05, -14, 0, 0], cm: [-.8, -.6, -.2], cs: [.8, -.6, -.2] };
// les deux bras vont d'un côté à l'autre, et le corps les suit
const choeur = u => { const w = TAU * u, c = S(w), h = .5 - .5 * C(2 * w); return { ...CHANTE, b: [.06 * c, -.06 - .05 * (1 - h), .02, 20 * c, 3, 2.5 * c], t: [36 * c, 7 - 4 * h, -4 * c], h: [28 * c, 2 - 9 * h], g: [.15, .08, 12, 0, 12 * borne(-c, 0, 1)], d: [-.15, -.07, -14, 0, 14 * borne(c, 0, 1)], pm: [-.16 + .30 * c, 1.16 + .30 * h, .45 - .08 * Math.abs(c)], ps: [.16 + .30 * c, 1.16 + .30 * h, .45 - .08 * Math.abs(c)] }; };
// il supplie : les mains montent vers le ciel, puis retombent sur la poitrine
const supplie = u => { const k = bosse(u, .06, .36, .56, .90), w = TAU * u; return { ...CHANTE, b: [0, -.05 - .03 * S(w), .02 * k, 0, 2 - 5 * k, 0], t: [0, 9 - 20 * k, 0], h: [0, 15 - 33 * k], pm: melV([-.06, 1.27, .235], [-.27, 1.80, .25], k), ps: melV([.07, 1.23, .235], [.27, 1.80, .25], k), cm: [-.9, -.7 + .5 * k, .1], cs: [.9, -.7 + .5 * k, .1] }; };
// l'acteur : le masque ne bouge pas, tout passe par le bras, le buste et la tête
const declame = u => { const w = TAU * u, a = bosse(u, .04, .20, .34, .50), b = bosse(u, .52, .66, .80, .96); return { ...CHANTE, b: [.03 * S(w), -.045, .02 * (a + b), -8 + 14 * b, 2, 0], t: [-18 * a + 24 * b, 3 + 4 * b - 6 * a, 0], h: [-12 * a + 20 * b, 2 - 8 * a + 3 * b], g: [.13, .16, 8, 0, 0], d: [-.15, -.12, -26, 0, 8 * b], pm: melV(melV([-.20, 1.06, .26], [-.50, 1.56, .30], a), [-.02, 1.34, .56], b), ps: melV([.16, 1.02, .22], [.44, 1.20, .30], b * .7 + a * .2), cm: [-.8, -.7, 0], cs: [.9, -.6, 0] }; };
const accable = u => { const w = TAU * u, k = .5 - .5 * C(w); return { ...CHANTE, b: [0, -.06 - .03 * k, 0, 6 * S(w), 6 + 3 * k, 0], t: [8 * S(w), 16 + 9 * k, 3 * S(w)], h: [6 * S(w), 20 + 7 * k], pm: [-.05, 1.44 - .06 * k, .275 + .03 * k], ps: [.17, 1.14, .24], cm: [-.7, -.9, .2], cs: [.9, -.5, .1] }; };

/* ---------- les musiciens ---------- */
// l'aulos a deux tuyaux, un dans chaque main ; le pied bat la mesure
const AULOS = [[-.075, 1.445, .345], [.075, 1.445, .345]];
const aulos = u => { const w = TAU * u, c = S(w), t = Math.max(0, S(4 * w)); return { ...NU, b: [.030 * c, -.035 - .008 * S(4 * w), 0, 5 * c, 1, 1.5 * c], t: [7 * c, -2 + 1.5 * S(2 * w), -2 * c], h: [5 * c, 3 + 2.5 * S(2 * w)], g: [.12, .03, 9, 0, 0], d: [-.14, .15, -14, 0, -13 * t], pm: [AULOS[0][0] + .035 * c, AULOS[0][1] + .012 * S(2 * w), AULOS[0][2]], ps: [AULOS[1][0] + .035 * c, AULOS[1][1] + .012 * S(2 * w), AULOS[1][2]], cm: [-.75, -.8, -.1], cs: [.75, -.8, -.1] }; };
// l'aède : la phorminx contre la poitrine, la main droite sur les cordes ; on l'écoute au milieu de la ronde (Iliade, XVIII, 604)
const aede = u => { const w = TAU * u, p = Math.pow(.5 + .5 * S(4 * w), 1.5), c = S(w); return { ...NU, b: [.022 * c, -.035, 0, -6 + 4 * c, 1, 1.2 * c], t: [-8 + 5 * c, 1, -2 * c], h: [14 * S(w - .5) + 4, -2 - 9 * (.5 - .5 * C(w))], g: [.13, .08, 10, 0, 0], d: [-.14, -.05, -16, 0, 0], pm: [mel(.02, .13, p), 1.20 + .04 * S(3 * w), .315], ps: [.265, 1.305, .265], cm: [-.9, -.5, .1], cs: [.9, -.7, -.1] }; };
// le tambourin des ménades : la gauche le tient, la droite le frappe
const tambourin = u => { const w = TAU * u, f = Math.pow(.5 + .5 * C(4 * w), 2), c = S(w), p = pas((2 * u) % 1, u < .5 ? 1 : -1, .16); return { ...NU, b: [.05 * c, -.055 + .02 * S(4 * w), 0, 12 * c, 0, 3 * c], t: [16 * c, -6, -4 * c], h: [-12 * c, -12 + 4 * S(2 * w)], g: p.g, d: p.d, ps: [.27, 1.53, .30], pm: [mel(-.20, .155, f), 1.50, mel(.22, .27, f)], cm: [-.9, -.5, .2], cs: [.8, -.7, .1] }; };

/* ---------- la ménade : la tête renversée, les bras ouverts ---------- */
const menade = u => { const w = TAU * u, c = S(w), d = C(w), p = pas((2 * u) % 1, u < .5 ? 1 : -1, .30), k = .5 + .5 * S(2 * w - .6); return { ...NU, b: [.06 * c, -.075 + .035 * C(4 * w), .02, 26 * c, -3, 5 * c], t: [34 * S(w + .5), -11 - 7 * k, -8 * c], h: [22 * S(w + 1.1), -24 - 10 * k], g: p.g, d: p.d, pm: [-.44 + .10 * d, 1.42 + .26 * S(w), .16 + .16 * c], ps: [.42 + .10 * d, 1.38 - .30 * S(w), .14 - .16 * c], cm: [-.7, -.7, -.3], cs: [.7, -.7, -.3] }; };

/* ---------- le stade ---------- */
export const LUTTE = .98, TOUR_L = .20; // la distance entre deux lutteurs, et de combien ils tournent à chaque cycle (en taille d'homme)
const lutte = u => { const p = pas(u, 1, TOUR_L), w = TAU * u, e = S(w) * .6 + S(2 * w + 1) * .4; return { ...NU, b: [p.x * .4, -.175 - .02 * C(2 * w), -.10 + .035 * e, 6 * S(w), 24, 3 * S(w)], t: [9 * S(w + .6), 47 + 3 * e, 4 * S(w)], h: [-14, 12], g: [p.g[0] + .05, .16 + p.g[1], 14, p.g[3] * .7, p.g[4]], d: [p.d[0] - .06, -.30 + p.d[1], -34, p.d[3] * .7, 16 + p.d[4]], pm: [-.20 + .02 * S(w), 1.16 + .015 * S(2 * w), .58 - .02 * e], ps: [.27, 1.02 + .03 * S(w + 1), .55 - .02 * e], cm: [-1, -.35, .1], cs: [1, -.5, .1] }; };
// le disque : deux balancements, le corps se ramasse et se tord, puis tout se détend
const P0 = { b: [0, -.05, 0, 0, 3, 0], t: [0, 5, 0], h: [0, 4], g: [.13, .10, 10, 0, 0], d: [-.15, -.10, -20, 0, 0], m: [-16, -8, .82], a: [0, 20], s: [14, -6, .82], n: [-60, 10], cm: [-.8, -.5, -.2], cs: [.8, -.5, -.2], k: [0], r: [0] };
const suite = (...K) => { let p = P0; return K.map(([t, o]) => [t, p = { ...p, ...o }]); };
export const LACHER = .70; // l'instant où le disque quitte la main
const DISQUE = { d: 1, sans: 1, K: suite([0, {}],
  [.14, { b: [0, -.03, .03, 8, 0, 0], t: [10, -4, 0], h: [0, -8], m: [6, 34, .92], s: [20, 30, .88] }],
  [.28, { b: [-.03, -.12, -.03, -28, 8, 0], t: [-46, 16, -4], h: [-20, 6], m: [-118, -14, .97], s: [6, -40, .80] }],
  [.38, { b: [0, -.05, .04, 6, 2, 0], t: [8, 0, 0], h: [0, -4], m: [2, 26, .93], s: [26, 16, .85] }],
  [.56, { b: [-.05, -.27, -.02, -46, 24, -3], t: [-84, 46, -14], h: [-62, 18], g: [.10, -.16, -6, .02, 34], d: [-.13, .10, -34, 0, 0], m: [-168, 22, .99], s: [-26, -58, .92], cs: [.6, -.6, .5] }],
  [.62, { b: [-.03, -.25, .02, -36, 22, -3], t: [-66, 42, -10], h: [-44, 12] }],
  [.70, { b: [.02, -.06, .16, 24, 6, 2], t: [38, 6, 6], h: [20, -12], g: [.14, .28, 12, 0, 0], d: [-.12, -.12, -14, 0, 30], m: [-6, 24, 1.0], s: [104, -24, .80], cs: [.8, -.5, -.2] }],
  [.80, { b: [.03, -.10, .20, 40, 10, 3], t: [66, 14, 6], h: [30, -8], m: [62, 12, .90], s: [118, -40, .74], d: [-.10, .12, -4, .05, 30] }],
  [1, { ...P0 }]) };
// au repos après l'effort, les mains sur les cuisses
const souffle = u => { const w = TAU * u, r = S(2 * w); return { ...NU, b: [0, -.10, -.05, 0, 20, 0], t: [3 * S(w), 42 + 2.5 * r, 0], h: [8 * S(w), 4], g: [.17, .05, 14, 0, 0], d: [-.17, .0, -14, 0, 0], pm: [-.18, .66, .22], ps: [.18, .66, .22], cm: [-1, .1, .1], cs: [1, .1, .1] }; };
// les pieds sur la pierre du départ, le corps penché : le départ se donne debout
const pret = u => { const w = TAU * u; return { ...NU, b: [0, -.13 - .006 * S(2 * w), .05, -6, 16, 0], t: [-8, 32 + S(w), 0], h: [0, -12], g: [.10, .20, 4, 0, 0], d: [-.11, -.02, -8, 0, 14], pm: [-.22, 1.02, .50], ps: [.20, .98, .30], cm: [-.8, -.6, -.1], cs: [.8, -.6, -.3] }; };
// le maître du chœur ou des athlètes, appuyé sur son bâton, compte la mesure de la main gauche
const maitre = u => { const w = TAU * u, f = .5 - .5 * C(4 * w); return { ...CHANTE, b: [-.02, -.035, 0, -4, 2, 0], t: [4 * S(w), 5, 0], h: [14 * S(w), 1], pm: [-.30, 1.10, .30], ps: [.24 + .03 * S(w), 1.10 + .20 * f, .42], cm: [-.9, -.5, -.2], cs: [.8, -.8, 0] }; };

const B = (f, n = 40) => ({ loop: 1, n, f });
export const GESTES_F = { fAssis: B(assis, 48), fEcoute: B(ecoute, 40), fBat: B(bat, 28), fAcclame: B(acclame, 30), fBoit: B(boit, 84), fConte: B(conte, 56), fBatTable: B(batTable, 28), fRondeG: B(u => ronde(u, 1), 30), fRondeD: B(u => ronde(u, -1), 30), fEpode: B(epode, 60), fAulos: B(aulos, 48), fLyre: B(aede, 48), fMenade: B(menade, 60), fTambourin: B(tambourin, 48), fChoeur: B(choeur, 60), fSupplie: B(supplie, 60), fDeclame: B(declame, 84), fAccable: B(accable, 48) };
export const GESTES_FH = { fLutte: B(lutte, 40), fSouffle: B(souffle, 36), fPret: B(pret, 30), fMaitre: B(maitre, 48), fDisque: { n: 84, ...DISQUE } };
// des marches et des courses déjà filmées dont on ne refait que le bras droit, qui lève la torche ou le thyrse
const LEVE = { sans: 1, m: [-38, 2, .74], a: [0, 80], cm: [-.8, -.7, -.1], k: [0] }, BRANDIT = { sans: 1, m: [-26, 26, .84], a: [0, 80], cm: [-.9, -.4, .1], k: [0] }, CIVIERE = { sans: 1, m: [-30, -72, .96], a: [0, 0], s: [30, -72, .96], n: [60, 0], cm: [-.5, -.2, -.9], cs: [.5, -.2, -.9], k: [0] };
export const GREFFES_F = { fMarcheT: ['vMarche', LEVE, 2], fReposT: ['vRepos', LEVE, 2], fCourseT: ['vCourse', BRANDIT, 2], fPorte: ['vMarche', CIVIERE, 3], fPorteR: ['vRepos', CIVIERE, 3], fMarcheA: ['vMarche', { sans: 1, m: [14, -2, .86], a: [0, 0], s: [-14, -2, .86], n: [60, 0], cm: [-.75, -.8, -.1], cs: [.75, -.8, -.1], k: [0] }, 3] };
