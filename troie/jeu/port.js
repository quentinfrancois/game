// Le port : un quai de pierre, une cale de halage où naissent les navires, deux loges à bateaux, un môle et son feu, et Poséidon qui regarde le large.
// À Kommos, en Crète, vers 1300 avant J.-C., six galeries larges de 5 m ouvraient ainsi sur la mer : sans doute les plus vieilles loges à navires d'Égée. Homère connaît déjà le feu qui guide les marins (Iliade, XIX, 375).
import { Bati, nef, PLANS, BOIS, BOISC, BRONZE, OR, NOIR, BLEU, BLANC, MARBRE, CALC, CALC2, TERRE, TOILE, TOILE2, TUILE } from './bati.js';

const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, mel = (a, b, t) => a + (b - a) * t;
const CORDE = [.46, .36, .21], MUR = [.72, .66, .54], POUTRE = [.22, .125, .065], PLANCHE = [.30, .19, .10];
export const DZ = 9; // le centre du port est à neuf mètres du bord, côté terre ; les modèles comptent depuis le rivage
export const QUAI = 2.3, CALE = { w: 6.4, z0: -24, z1: 27 }, MOLE = { x: -19, z: 52 }; // hauteur du quai au-dessus de l'eau ; la cale ; le bout du môle
// la pente de la cale : hauteur du bois à la distance z du rivage
export const pente = z => mel(2.75, -1.7, (z - CALE.z0) / (CALE.z1 - CALE.z0));
// un bloc d'enrochement : inégal, à facettes, sombre et mouillé au ras de l'eau
const roche = (B, x, y, z, r, k) => {
  const N = 7, h = q => { const v = S(q * 127.1 + k * 311.7) * 43758.55; return v - Math.floor(v); }, sec = [[.37, .34, .29], [.31, .29, .26], [.43, .38, .31]][k % 3], eau = sec.map(v => v * .42), A = [[-.85, .62], [-.10, 1.02], [.42, .82], [.74, .38]], e = .8 + .45 * h(91), P = A.map(([b, a], i) => Array.from({ length: N }, (_, j) => { const t = (j + .7 * h(i * 9 + j)) / N * TAU + k, d = r * a * (.78 + .44 * h(i * 17 + j * 3 + 5)); return [S(t) * d * e, r * (b + .22 * (h(i * 31 + j * 7) - .5)), C(t) * d / e]; }));
  B.repere(x, y, z, k * 2.1, .2 * S(k * 3), .2 * C(k * 5)); for (let i = 0; i < 3; i++) for (let j = 0; j < N; j++) { const n = (j + 1) % N; B.quad(P[i][j], P[i][n], P[i + 1][n], P[i + 1][j], i ? sec.map(v => v * (.86 + .28 * h(i * 5 + j))) : eau, 8); } for (let j = 0; j < N; j += 2) { const a = P[3][j], b = P[3][(j + 1) % N], c = P[3][(j + 2) % N]; B.quad(a, b, j + 2 > N ? b : c, [0, r * .80, 0], sec, 8); } B.fin();
};
const jarre = (B, x, y, z, s, c = TERRE) => B.fut(x, y, z, .07 * s, .26 * s, .34 * s, c, 3, 9, false).fut(x, y + .34 * s, z, .26 * s, .27 * s, .16 * s, c, 3, 9, false).fut(x, y + .50 * s, z, .27 * s, .09 * s, .14 * s, c, 3, 9, false).fut(x, y + .64 * s, z, .085 * s, .12 * s, .14 * s, c, 3, 8);
const borneA = (B, x, z, y = QUAI) => B.fut(x, y, z, .34, .28, .95, CALC2, 0, 10).fut(x, y + .42, z, .40, .40, .22, CORDE, 3, 10, false).fut(x, y + .95, z, .36, .30, .16, CALC2, 0, 10);

PLANS.port = () => {
  const B = new Bati(), Q = QUAI; B.repere(0, 0, DZ);
  // deux blocs de quai, de part et d'autre de la cale ; une assise plus large au ras de l'eau, un couronnement de marbre
  for (const [x, w] of [[-14.2, 14.4], [14.2, 14.4]]) { B.boite(x, -2.4, -8.5, w, 2.4 + Q - .35, 23, CALC, 0).boite(x, -2.4, 2.6, w + .9, 2.9, 2.0, CALC2, 0).boite(x, Q - .35, -8.5, w + .5, .35, 23.5, MARBRE, 7); for (let i = 0; i < 4; i++) B.boite(x - w / 2 + 1.6 + i * (w - 3.2) / 3, Q - 1.5, 3.14, .5, .5, .16, BRONZE, 3).repere(x - w / 2 + 1.6 + i * (w - 3.2) / 3, Q - 1.6, 3.32, 0, PI / 2).fut(0, 0, 0, .30, .30, .10, BRONZE, 3, 12, false).fin(); }
  // des marches descendent à l'eau, à droite et à gauche de la cale
  for (const c of [-1, 1]) for (let i = 0; i < 5; i++) B.boite(c * 9.2, -2, 3.6 + i * .62, 2.6, 2 + Q - .42 * (i + 1), .66, CALC2, 0);
  // la cale : deux longues glissières, des traverses, et le fond de galets serrés
  { const L = CALE.z1 - CALE.z0, a = Math.atan2(pente(CALE.z0) - pente(CALE.z1), L), zm = (CALE.z0 + CALE.z1) / 2, ym = pente(zm), l = L / C(a); B.repere(0, ym, zm, 0, a); B.boite(0, -1.5, 0, CALE.w * 2 - .2, 1.28, l, CALC, 0); for (const c of [-1, 1]) B.boite(c * 1.5, -.22, 0, .46, .40, l, POUTRE, 1).boite(c * 3.9, -.22, 0, .36, .30, l, POUTRE, 1); for (let i = 0; i < 32; i++) B.boite(0, -.24, mel(-l / 2 + .7, l / 2 - .7, i / 31), 9.4, .26, .42, i % 2 ? PLANCHE : BOISC, 1); B.fin(); }
  // les étais qui tiennent la coque debout pendant qu'on la borde
  for (const c of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -15 + i * 7.6, y = pente(z); B.boite(c * 6.0, y - .3, z, .8, .4, 1.1, CALC2, 0); B.tige_([c * 6.0, y, z], [c * 6.3, y + 4.6, z], .15, BOIS).tige_([c * 6.3, y + .2, z + 1.4], [c * 6.3, y + 4.2, z], .10, BOISC); if (i < 4) B.boite(c * 6.3, pente(z + 3.8) + 3.6, z + 3.8, .22, .16, 7.9, PLANCHE, 1).boite(c * 6.62, pente(z + 3.8) + 3.7, z + 3.8, .9, .08, 7.9, PLANCHE, 1); }
  // les deux loges : des colonnes de bois sur des bases de pierre, comme à Mycènes, plus larges en haut
  for (const x of [10.9, 17.4]) {
    for (const c of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -18.6 + i * 4.9; B.fut(x + c * 2.95, Q, z, .46, .42, .30, CALC2, 0, 12).fut(x + c * 2.95, Q + .3, z, .24, .34, 3.3, [.50, .10, .06], 3, 12).fut(x + c * 2.95, Q + 3.6, z, .36, .50, .22, NOIR, 3, 12).fut(x + c * 2.95, Q + 3.82, z, .50, .50, .14, OR, 3, 12); }
    for (const c of [-1, 1]) B.boite(x + c * 2.95, Q + 3.96, -8.8, .62, .34, 21.4, BLEU, 3).boite(x + c * 2.95, Q + 4.24, -8.8, .72, .10, 21.6, OR, 3); B.boite(x, Q + 3.96, 1.6, 6.5, .34, .5, BLEU, 3).boite(x, Q + 3.96, -19.3, 6.5, .34, .5, BLEU, 3).toit(x, Q + 4.34, -8.8, 6.3, 1.9, 21.6, TUILE, .34, MUR);
    for (const c of [-1, 1]) B.boite(x + c * .9, Q - .02, -8, .26, .16, 20, POUTRE, 1); for (let i = 0; i < 12; i++) B.boite(x, Q - .04, -17 + i * 1.7, 3.4, .12, .30, PLANCHE, 1);
  }
  // dans l'une, une barque ; dans l'autre, des mâts, des rames et des voiles roulées
  B.repere(10.9, Q + .62, -8.2).echelle(.66); nef(B, { voile: 0 }); B.fin().fin(); for (let i = 0; i < 7; i++) B.repere(16.0 + (i % 4) * .52, Q + .16 + (i > 3 ? .34 : 0) + .12, -17.5 + (i % 3) * .5, 0, PI / 2).fut(0, 0, 0, .17, .11, 13 - i * .6, i % 2 ? BOIS : BOISC, 1, 8).fin(); for (let i = 0; i < 5; i++) B.repere(18.5 + (i % 2) * .46, Q + .30 + (i >> 1) * .36, -14.5, 0, PI / 2).fut(0, 0, 0, .22, .22, 7.4, i % 2 ? TOILE2 : TOILE, 3, 9).fin();
  // l'entrepôt du port : chaux blanche, bandeau d'azur, auvent de toile
  B.boite(-16.2, Q, -13.6, 8.6, 4.3, 7.4, [.80, .75, .64], 8).boite(-16.2, Q + 3.9, -13.6, 8.8, .28, 7.6, BLEU, 3).boite(-16.2, Q + 4.18, -13.6, 9.0, .12, 7.8, OR, 3).toit(-16.2, Q + 4.3, -13.6, 8.6, 1.7, 7.4, TUILE, .42, MUR, 1).fenetre(-17.8, Q, -9.86, 2.2, 2.9, 0, { g: 6, cadre: POUTRE }).fenetre(-14.1, Q + 1.3, -9.86, 1.1, 1.2, 0, { g: 0, cadre: BLANC, volets: BLEU }).fenetre(-11.86, Q, -14.6, 1.8, 2.8, PI / 2, { g: 6, cadre: POUTRE });
  for (const c of [-1, 1]) B.fut(-17.8 + c * 1.7, Q, -7.5, .10, .08, 2.7, BOIS, 1, 8); for (let i = 0; i < 7; i++) B.repere(-19.45 + i * .55, Q + 3.35, -9.7, 0, PI / 2 + .36).boite(0, 0, 0, .55, 2.5, .05, i % 2 ? TOILE2 : BLEU, 10).fin();
  // ce qui attend d'embarquer, ce qu'on vient de débarquer
  for (let i = 0; i < 14; i++) jarre(B, -12.2 + (i % 5) * .78, Q, -6.9 + (i / 5 | 0) * .72 + (i % 2) * .2, 1.55, i % 4 ? [.44, .21, .11] : [.52, .33, .19]); for (const [x, z, w, h, r] of [[-20.0, -6.2, 1.3, 1.1, .2], [-20.1, -4.5, 1.1, .95, -.15], [-19.9, -5.9, .9, .8, .5]]) B.repere(x, Q + (h === .8 ? 1.1 : 0), z, r).boite(0, 0, 0, w, h, w * .85, PLANCHE, 1).boite(0, h * .42, 0, w * 1.03, .10, w * .88, BOIS, 1).fin();
  for (const [x, z, h] of [[-9.2, -12.5, 0], [-8.6, -14.4, 0], [-8.9, -13.5, .62]]) B.repere(x, Q + .32 + h, z, 1.2 + h, 0, PI / 2).fut(0, -1.4, 0, .34, .30, 2.8, BOISC, 1, 9).fin(); // des billes de cèdre
  // des ancres de pierre percées, comme celles d'Uluburun, et des rouleaux de corde
  for (let i = 0; i < 4; i++) B.repere(8.0 + (i % 2) * .12, Q, -17.2 + i * .8, .2, -.30).boite(0, 0, 0, 1.05, 1.5, .30, i % 2 ? CALC2 : CALC, 0, .62).fut(0, 1.16, -.17, .15, .15, .01, NOIR, 3, 9).fin(); for (const [x, z] of [[-12.4, 1.2], [-20.2, 1.3], [19.9, 1.4]]) for (let i = 0; i < 4; i++) B.fut(x, Q + i * .15, z, .72 - i * .05, .72 - i * .05, .15, CORDE, 3, 14, i === 3);
  for (const [x, z] of [[-8.2, 1.7], [-15.6, 1.9], [8.2, 1.7], [14.2, 1.9], [20.4, 1.7]]) borneA(B, x, z);
  // Poséidon, debout sur son socle, un trident d'or au poing, tourné vers le large
  B.boite(-9.6, Q, -3.6, 3.0, .35, 3.0, CALC2, 0).boite(-9.6, Q + .35, -3.6, 2.5, 1.9, 2.5, MARBRE, 7).boite(-9.6, Q + 1.75, -3.6, 2.6, .30, 2.6, BLEU, 3).boite(-9.6, Q + 2.25, -3.6, 2.9, .28, 2.9, MARBRE, 7).repere(-9.6, Q + 2.53, -3.6).echelle(1.95).modele('poseidon', BRONZE, 3).fin().fin();
  // le môle : des blocs perdus à ses pieds, un pavement clair, et sa tour à feu
  { const { x, z } = MOLE; for (let i = 0; i < 6; i++) { const a = 3 + i * (z - 5) / 6, l = (z - 5) / 6; B.boite(x + .12 * S(i * 4), -3.2, a + l / 2, 5.2, 3.2 + Q - .30, l + .05, i % 2 ? CALC : CALC2, 0).boite(x, Q - .30, a + l / 2, 5.5, .30, l - .03, MARBRE, 7); } for (let i = 0; i < 40; i++) { const c = i % 2 ? 1 : -1; roche(B, x + c * (3.1 + .5 * S(i * 7.3)), .15 + .35 * S(i * 3.7), 4.5 + (i >> 1) * (z - 8) / 20, 1.0 + .35 * S(i * 5.1), i); } for (let i = 0; i < 13; i++) { const a = -.9 + i / 12 * (PI + 1.8); roche(B, x + C(a) * 6.5, .1, z + S(a) * 6.5, 1.15 + .3 * S(i * 4.3), i); }
    B.fut(x, -3.2, z, 6.2, 5.7, 3.2 + Q - .3, CALC, 0, 26).fut(x, Q - .3, z, 5.9, 5.9, .3, MARBRE, 7, 26); for (let i = 0; i < 3; i++) B.fut(x, Q + i * .28, z, 4.0 - i * .35, 4.0 - i * .35, .28, CALC2, 0, 24);
    const y = Q + .84; B.fut(x, y, z, 2.75, 2.25, 6.4, CALC, 0, 20, false).fut(x, y + .2, z, 2.95, 2.80, .5, CALC2, 0, 20).fut(x, y + 3.0, z, 2.62, 2.58, .34, BLEU, 3, 20).fut(x, y + 3.34, z, 2.62, 2.60, .10, OR, 3, 20).fut(x, y + 6.4, z, 2.35, 3.0, .5, CALC2, 0, 20).fut(x, y + 6.9, z, 3.0, 3.0, .24, MARBRE, 7, 20).fenetre(x, y, z - 2.62, 1.3, 2.4, PI, { g: 5, cadre: POUTRE }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; B.repere(x + S(a) * 2.42, y + 4.5, z + C(a) * 2.42, a).boite(0, 0, 0, .42, .95, .12, NOIR, 3).fin(); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.repere(x + S(a) * 2.7, y + 7.14, z + C(a) * 2.7, a).boite(0, 0, 0, .95, .85, .38, CALC2, 0).fin(); } for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .4; B.tige_([x + S(a) * 1.15, y + 7.1, z + C(a) * 1.15], [x + S(a) * .62, y + 8.7, z + C(a) * .62], .10, BRONZE, 3); } B.fut(x, y + 8.45, z, .55, 1.42, .62, BRONZE, 3, 18, false).fut(x, y + 9.02, z, 1.50, 1.50, .14, OR, 3, 18).fut(x, y + 9.10, z, 1.34, 1.34, .08, [.035, .022, .016], 3, 18); for (let i = 0; i < 6; i++) B.repere(x + .25 * S(i * 2.1), y + 9.20 + .08 * (i % 3), z + .25 * C(i * 2.1), i * 1.15, .10 * S(i * 3)).boite(0, 0, 0, .24, .20, 1.9, i % 2 ? [.07, .04, .025] : [.13, .07, .04], 1).fin(); B.feu(x, y + 9.05, z, 1.7);
    for (let i = 0; i < 4; i++) { borneA(B, x + 2.2, 9 + i * 10); } B.hampe(x - 1.9, Q, 6.0, 9.2, 1.5); }
  // l'appontement de bois, sur ses pieux
  for (let i = 0; i < 24; i++) B.boite(15.4, Q - .30 + (i % 3) * .012, 3.9 + i * .92, 4.2, .14, .86, i % 3 ? PLANCHE : BOISC, 1); for (const c of [-1, 1]) { B.boite(15.4 + c * 1.6, Q - .56, 14.4, .26, .28, 22.4, POUTRE, 1); for (let i = 0; i < 6; i++) B.fut(15.4 + c * 2.15, -3.4, 5 + i * 4.1, .24, .21, 3.4 + Q + .95, POUTRE, 1, 9).fut(15.4 + c * 2.15, Q + .78, 5 + i * 4.1, .27, .27, .10, BRONZE, 3, 9); } for (const c of [-1, 1]) B.corde_([[15.4 + c * 2.15, Q + .7, 5], ...[1, 2, 3, 4, 5].map(i => [15.4 + c * 2.15, Q + .7, 5 + i * 4.1])], .05);
  for (let i = 0; i < 6; i++) jarre(B, 16.6 + (i % 2) * .5, Q - .15, 20.5 + (i >> 1) * .7, 1.35, [.44, .21, .11]);
  B.fin(); return B;
};
// une pièce de bois d'un point à un autre ; une corde qui pend entre des pieux
Bati.prototype.tige_ ??= function (a, b, r, col = BOIS, m = 1) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), h = Math.hypot(d[0], d[2]); return this.repere(...a, Math.atan2(d[0], d[2]), Math.atan2(h, d[1])).fut(0, 0, 0, r, r * .85, l, col, m, 8).fin(); };
Bati.prototype.corde_ ??= function (P, r) { for (let i = 1; i < P.length; i++) { let q = P[i - 1]; for (let k = 1; k <= 5; k++) { const t = k / 5, n = P[i - 1].map((v, j) => mel(v, P[i][j], t) - (j === 1 ? .9 * t * (1 - t) * 4 * .45 : 0)); this.tige_(q, n, r, CORDE, 3); q = n; } } return this; };
