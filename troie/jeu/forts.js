// Les forts, en trois niveaux : un petit fort de pierre à une porte, un grand fort à quatre portes, puis la forteresse, son donjon et ses machines de guerre. Les emplacements des bâtiments ne bougent jamais.
import { PLANS, Bati, trepied, aspis, colonne, amphore, PIERRE2, CALC, CALC2, MARBRE, BLANC, BRIQUE, BOIS, BOISC, OR, BRONZE, BLEU, ROUGE, TERRE, TUILE, CHAUME } from './bati.js';

const S = Math.sin, C = Math.cos, PI = Math.PI, T_ = 10;
// d'un emplacement à l'autre, le côté d'un socle, la rue entre les portes de côté, la place d'armes, le chemin du fond. Partout, six mètres au moins entre deux murs : une troupe passe sans se défaire
export const PAS_F = 19, SOC = 12.1, RUE = 5, AV = 14, AR = 6;
export const HM = 7.6, CH = 7.1; // haut des murs, chemin de ronde
export const HT = [0, 0, 11.2, 16.6], HK = 21.4; // tours d'angle (par niveau), terrasse du donjon
export const PETIT = { w: 32, d: 27, z0: -29.5, h: 4.7 }; // l'enceinte du premier niveau
export const planFort = n => { const rg = n > 6 ? 3 : 2, W = PAS_F * 3 + 8, D = rg * PAS_F + RUE + AV + AR + (rg > 2 ? 1.2 : 0), E = []; for (let r = 0; r < rg; r++) for (let c = -1; c <= 1; c++) E.push([c * PAS_F, D / 2 - AV - PAS_F * (r + .5) - (r ? RUE : 0) - (r > 1 ? 1.2 : 0)]); return { W, D, E, rg, zp: D / 2 - AV - PAS_F - RUE / 2 }; };
const pierre = nv => nv ? [1.10, 1.05, .95] : [.90, .79, .60], pied = nv => nv ? [.98, .93, .83] : CALC2, lis = nv => nv ? OR : BLANC;

/* ----- une bannière : toile, pointe et soleil d'or ----- */
const banniere = (B, x, y, z, w, h, c, ry = 0) => { B.repere(x, y, z, ry); B.repere(0, 0, 0, 0, 0, PI / 2).fut(0, -w * .62, 0, .07, .07, w * 1.24, OR, 3, 7).fin(); B.quad([-w / 2, -h, .06], [w / 2, -h, .06], [w / 2, 0, .06], [-w / 2, 0, .06], c, T_).quad([-w / 2, -h, .06], [0, -h - w * .5, .06], [w / 2, -h, .06], [0, -h, .06], c, T_); for (const s of [-1, 1]) B.boite(s * (w / 2 - .06), -h, .08, .09, h, .03, OR, 3); B.repere(0, -h * .42, .08, 0, PI / 2).fut(0, 0, 0, w * .27, w * .27, .05, OR, 3, 16).fut(0, .05, 0, w * .15, w * .13, .03, c, 3, 14).fin(); for (let k = 0; k < 8; k++) { const a = k * PI / 4; B.repere(S(a) * w * .34, -h * .42 + C(a) * w * .34, .09, 0, 0, -a).boite(0, -.02, 0, w * .07, w * .12, .03, OR, 3, .3).fin(); } B.fin(); };
const fanion = (B, x, y, z, h, c, l = 2.2) => { B.fut(x, y, z, .09, .05, h, BOISC, 1, 7).fut(x, y + h, z, .15, .02, .42, OR, 3, 8); for (let i = 0; i < 5; i++) { const a = i / 5, b = (i + 1) / 5, f = t => .22 * S(t * 7) * t, e = t => .62 * (1 - t * .85); B.quad([x + a * l, y + h - .75 - e(a), z + f(a)], [x + b * l, y + h - .75 - e(b), z + f(b)], [x + b * l, y + h - .75 + e(b), z + f(b)], [x + a * l, y + h - .75 + e(a), z + f(a)], c, T_); } };

/* ----- un mur : base évasée, contreforts, encorbellement, merlons ----- */
const courtine = (B, x0, z0, x1, z1, nv) => {
  const L = Math.hypot(x1 - x0, z1 - z0), P = pierre(nv), Q = pied(nv), a = L / 2; if (L < 1) return; B.repere((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)); B.q = .62;
  B.quad([-a, -1.8, 2.5], [a, -1.8, 2.5], [a, 2.5, 1.45], [-a, 2.5, 1.45], Q, 7).quad([-a, 2.5, 1.25], [a, 2.5, 1.25], [a, HM - 1, 1.18], [-a, HM - 1, 1.18], P, 7).quad([a, -1.8, -1.35], [-a, -1.8, -1.35], [-a, CH, -1.35], [a, CH, -1.35], P, 7); B.q = 1;
  B.boite(0, 2.35, 1.28, L, .34, .5, lis(nv), 3).boite(0, CH - .22, .05, L, .22, 3.2, CALC2, 7).boite(0, HM - 1.05, 1.5, L, 1.55, .75, P, 7).boite(0, HM + .42, 1.5, L, .16, .95, lis(nv), 3);
  const nb = Math.max(1, Math.round(L / 6.4)); for (let i = 0; i < nb; i++) B.boite(-a + (i + .5) * L / nb, -1.8, 1.95, 1.5, 7.2, 1.7, P, 7, .68);
  const n = Math.max(2, Math.round(L / 1.95)); for (let i = 0; i < n; i++) { const x = -a + (i + .5) * L / n; B.boite(x, HM + .56, 1.5, L / n * .62, 1.05, .78, P, 7).boite(x, HM + 1.6, 1.5, L / n * .70, .30, .9, lis(nv), 3, .45); }
  B.petit?.(true); const m = Math.round(L / 1.0); for (let i = 0; i < m; i++) B.boite(-a + (i + .5) * L / m, HM - 1.72, 1.42, .40, .72, .62, Q, 7, .8); const e = Math.round(L / 3.2); for (let i = 0; i < e; i++) { const x = -a + (i + .5) * L / e; B.boite(x, 4.0, 1.24, .16, 1.15, .06, [.05, .04, .035], 3); } for (let i = 1; i < L / 1.9 - 1; i++) B.boite(-a + i * 1.9, CH, -1.28, .14, .85, .14, BOIS, 1); B.boite(0, CH + .80, -1.28, L, .10, .14, BOISC, 1).boite(0, CH + .42, -1.28, L, .07, .09, BOISC, 1); B.petit?.(false);
  for (let i = 1; i < nb; i++) { const x = -a + i * L / nb; aspis(B, x, HM - .28, 1.93, 0, .66, i % 2 ? BLEU : ROUGE, 0); } B.fin();
};

/* ----- une tour ronde ----- */
const tour = (B, x, z, r, h, nv, o = {}) => {
  const P = pierre(nv), Q = pied(nv), n = 24, { ry = 0, toit = false, drap = null } = o; B.repere(x, 0, z, ry); B.q = .62; B.fut(0, -2.2, 0, r * 1.30, r * 1.06, 4.8, Q, 7, n, false).fut(0, 2.9, 0, r * 1.03, r * .95, h - 3.1, P, 7, n, false); B.q = 1;
  B.fut(0, 2.55, 0, r * 1.11, r * 1.11, .40, lis(nv), 3, n).fut(0, h * .56, 0, r * 1.02, r * 1.02, .22, lis(nv), 3, n).fut(0, h * .56 + .22, 0, r * 1.005, r * 1.0, .85, BLEU, 3, n, false).fut(0, h * .56 + 1.07, 0, r * 1.02, r * 1.02, .22, lis(nv), 3, n);
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * 2 * PI; B.repere(S(a) * r * 1.01, h * .56 + .64, C(a) * r * 1.01, a, PI / 2).fut(0, 0, 0, .20, .16, .06, OR, 3, 8).fin(); }
  // l'encorbellement et sa couronne
  B.fut(0, h - .9, 0, r * .96, r * 1.20, .95, Q, 7, n, false).fut(0, h + .05, 0, r * 1.22, r * 1.22, 1.0, P, 7, n).fut(0, h + 1.05, 0, r * 1.26, r * 1.26, .18, lis(nv), 3, n).fut(0, h + 1.14, 0, r * 1.10, r * 1.10, .16, [.70, .62, .48], 3, n); const m = Math.round(r * 3.4); for (let i = 0; i < m; i++) { const a = i / m * 2 * PI; B.repere(S(a) * r * 1.16, h + 1.2, C(a) * r * 1.16, a).boite(0, 0, 0, r * 1.16 * 2 * PI / m * .60, 1.05, .74, P, 7).boite(0, 1.03, 0, r * 1.16 * 2 * PI / m * .68, .28, .84, lis(nv), 3, .45).fin(); }
  for (const [a, y] of [[0, h * .34], [.9, h * .78], [-.9, h * .78], [0, h * .80], [PI, h * .5], [2.2, h * .34], [-2.2, h * .34]]) B.fenetre(S(a) * r * 1.02, y, C(a) * r * 1.02, .62, 1.35, a, { g: 5, cadre: nv ? OR : BLANC });
  if (toit) { const y = h + 1.1, R_ = r * 1.36; for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 2 * PI; B.fut(S(a) * r * .98, y, C(a) * r * .98, .19, .16, 2.5, nv ? MARBRE : BOIS, nv ? 3 : 1, 9); } B.fut(0, y + 2.45, 0, r * 1.10, r * 1.10, .28, nv ? MARBRE : BOIS, nv ? 3 : 1, n).fut(0, y + 2.55, 0, R_ * 1.02, R_ * 1.05, .20, BOISC, 1, n); B.fut(0, y + 2.75, 0, R_ * 1.05, R_ * .62, r * .62, TUILE, 2, n, false).fut(0, y + 2.75 + r * .62, 0, R_ * .62, R_ * .06, r * 1.35, TUILE, 2, n, false); const s = y + 2.75 + r * 1.97; B.fut(0, s - .15, 0, .22, .42, .35, OR, 3, 12).fut(0, s + .2, 0, .42, .20, .35, OR, 3, 12); fanion(B, 0, s + .5, 0, 2.6, o.c || BLEU, 2.4); }
  if (drap) banniere(B, 0, h * .53, r * 1.06, r * .52, h * .26, drap); B.fin();
};

/* ----- une arche : le mur au-dessus d'un passage en plein cintre ----- */
const arche = (B, e, h, yT, l, p, col, nv) => { // demi-ouverture, naissance de l'arc, haut du mur, demi-largeur, demi-profondeur
  const n = 14, P = i => { const a = PI - i / n * PI; return [C(a) * e, h + S(a) * e]; }; B.q = .62; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const [xa, ya] = P(i), [xb, yb] = P(i + 1), z = s * p; s > 0 ? B.quad([xa, ya, z], [xb, yb, z], [xb, yT, z], [xa, yT, z], col, 7) : B.quad([xb, yb, z], [xa, ya, z], [xa, yT, z], [xb, yT, z], col, 7); }
  for (let i = 0; i < n; i++) { const [xa, ya] = P(i), [xb, yb] = P(i + 1); B.quad([xa, ya, -p], [xb, yb, -p], [xb, yb, p], [xa, ya, p], CALC2, 7); } B.q = 1; if (l > e) for (const s of [-1, 1]) { const w = l - e; B.boite(s * (e + w / 2), -1.8, 0, w, yT + 1.8, p * 2, col, 7); }
  for (const s of [-1, 1]) { for (let i = 0; i < 11; i++) { const a = PI * (i + .5) / 11, k = i === 5; B.repere(C(a) * (e + .42), h + S(a) * (e + .42), s * (p + .06), 0, 0, a - PI / 2).boite(0, -.46, 0, (e + .4) * PI / 11 * .93, k ? 1.35 : .92, .34, k ? (nv ? OR : MARBRE) : i % 2 ? CALC2 : MARBRE, 3).fin(); } for (const q of [-1, 1]) B.boite(q * (e + .42), 0, s * (p + .04), .82, h, .34, CALC2, 7).boite(q * (e + .42), h - .34, s * (p + .08), 1.05, .34, .48, lis(nv), 3); }
};
const frise = (B, y, w, z, nv) => { B.boite(0, y, z, w, .22, .3, lis(nv), 3).boite(0, y + .22, z - .06, w, .85, .2, BLEU, 3).boite(0, y + 1.07, z, w, .22, .3, lis(nv), 3); const n = Math.round(w / .95); for (let i = 0; i < n; i++) B.repere(-w / 2 + (i + .5) * w / n, y + .64, z + .06, 0, PI / 2).fut(0, 0, 0, .22, .17, .05, OR, 3, 8).fin(); };
const merlonsX = (B, w, y, z, nv) => { const n = Math.max(2, Math.round(w / 1.8)), P = pierre(nv); for (let i = 0; i < n; i++) B.boite(-w / 2 + (i + .5) * w / n, y, z, w / n * .62, 1.05, .74, P, 7).boite(-w / 2 + (i + .5) * w / n, y + 1.03, z, w / n * .70, .28, .84, lis(nv), 3, .45); };

/* ----- la grande porte, entre ses deux tours ----- */
export const EC = 4.4, ECS = 3.6, EP = 3.4, HE = 3.6, HS = 3.0, HP = 2.2; // demi-largeurs des passages (grande porte, côtés, petit fort) et naissance de leurs arcs
export const KZ = 3.4, TP = nv => nv ? 8.8 : 8.6; // de combien le donjon déborde du mur du fond, place des tours de la grande porte
const grandePorte = (B, nv, eau) => {
  const P = pierre(nv), yT = 12.4, l = EC + 1.65, H = 2.9, hw = l - .4; arche(B, EC, HE, yT, l, 2.6, P, nv); frise(B, 9.5, l * 2 - .2, 2.72, nv); for (const s of [-1, 1]) tour(B, s * TP(nv), .5, 3.7, nv ? 18.3 : 16.2, nv, { toit: true, drap: s > 0 ? BLEU : ROUGE, c: s > 0 ? BLEU : ROUGE });
  B.boite(0, yT, 0, l * 2, .5, 5.8, CALC2, 7); B.mp = 3; B.toit(0, yT + .5, 0, hw * 2, H, 5.2, TUILE, .5, BLEU); B.mp = 1; for (const s of [-1, 1]) { const z = s * 2.72, a = Math.atan2(H, hw); for (const q of [-1, 1]) B.repere(q * (hw / 2 + .1), yT + .55 + H / 2, z, 0, 0, -q * a).boite(0, -.14, 0, Math.hypot(H, hw) + .45, .30, .36, lis(nv), 3).fin(); aspis(B, 0, yT + 1.5, z + s * .1, s > 0 ? 0 : PI, .92, OR, 0); B.fut(0, yT + H + .55, z, .22, .46, .5, OR, 3, 10).fut(0, yT + H + 1.05, z, .46, .04, .55, OR, 3, 10); }
  // un grand bouclier de bronze au-dessus de l'arche, des marches, et deux gardiens de bronze : devant la porte, ou dans la cour quand l'eau entoure les murs
  aspis(B, 0, 8.55, 2.95, 0, .66, BRONZE, 0); for (const s of [-1, 1]) { const x = s * (eau ? 10.6 : 8.2), z = eau ? -5.6 : 7.4; B.boite(x, -.6, z, 2.4, 1.9, 2.4, pied(nv), 7).boite(x, 1.3, z, 2.8, .24, 2.8, lis(nv), 3); B.repere(x, 1.54, z, eau ? PI : 0).echelle(1.32); try { B.modele('athena', nv ? OR : BRONZE, 3); } catch { aspis(B, 0, 1.2, 0, 0, .8, BRONZE, 0); } B.fin(); B.fin(); trepied(B, s * 5.3, 0, 5.3, 1.5); }
};
/* ----- la porte du grand fort : la même arche, plus simple, entre deux tours sans toit ----- */
const porteSimple = (B, nv) => {
  const P = pierre(nv), yT = 10.9, l = EC + 1.45, x = TP(nv); arche(B, EC, HE, yT, l, 2.4, P, nv); frise(B, 8.75, l * 2 - .8, 2.52, nv); B.boite(0, yT, 0, l * 2 - .6, .3, 5.3, CALC2, 7); for (const s of [-1, 1]) { merlonsX(B, l * 2 - 1.4, yT + .3, s * 2.3, nv); tour(B, s * x, .3, 3.3, 12.6, nv, { drap: s > 0 ? BLEU : ROUGE }); fanion(B, s * x, 13.7, .3, 5.2, s > 0 ? BLEU : ROUGE, 2.6); trepied(B, s * 5.3, 0, 5.2, 1.4); }
};
/* ----- une porte de côté, entre deux tours carrées ----- */
const portePetite = (B, nv) => {
  const P = pierre(nv), yT = 9.9; arche(B, ECS, HS, yT, ECS + .3, 2.3, P, nv); frise(B, 7.75, 7.5, 2.42, nv); B.boite(0, yT, 0, 7.9, .3, 5.2, CALC2, 7); for (const s of [-1, 1]) merlonsX(B, 7.4, yT + .3, s * 2.3, nv);
  for (const s of [-1, 1]) { const x = s * 5.8; B.q = .62; B.boite(x, -1.8, 0, 4.3, 5.2, 6.4, pied(nv), 7, .88).boite(x, 3.2, 0, 3.75, 9.2, 5.6, P, 7, .96); B.q = 1; B.boite(x, 3.15, 0, 4.0, .32, 5.9, lis(nv), 3).boite(x, 12.0, 0, 4.2, .9, 6.0, P, 7).boite(x, 12.9, 0, 4.5, .16, 6.3, lis(nv), 3); for (const e of [-1, 1]) { B.repere(x, 0, 0); merlonsX(B, 4.2, 13.0, e * 2.75, nv); B.fin(); B.fenetre(x, 5.0, e * 2.86, .62, 1.35, e > 0 ? 0 : PI, { g: 5, cadre: lis(nv) }).fenetre(x, 8.6, e * 2.84, .72, 1.45, e > 0 ? 0 : PI, { g: 5, cadre: lis(nv) }); } B.repere(x, 14.5, 0, PI / 4); B.fut(0, 0, 0, 3.3, .20, 3.6, TUILE, 2, 4, true, true).fin(); for (const a of [-1, 1]) for (const b of [-1, 1]) B.boite(x + a * 1.55, 13.0, b * 1.55, .26, 1.7, .26, BOIS, 1); B.fut(x, 17.9, 0, .18, .34, .3, OR, 3, 10).fut(x, 18.2, 0, .34, .03, .7, OR, 3, 10); banniere(B, x, 7.9, 2.96, 1.35, 3.0, s > 0 ? ROUGE : BLEU); }
};
/* ----- la porte du petit fort : un arc bas, deux piles carrées, des merlons ----- */
const porteBasse = B => {
  const yT = 7.1, l = 5.2; arche(B, EP, HP, yT, l, 1.7, CALC, 0); B.boite(0, yT, 0, l * 2 + .5, .28, 4.0, BLANC, 3).boite(0, yT + .28, 0, l * 2 + .1, .2, 3.7, CALC2, 7);
  for (const s of [-1, 1]) { merlonsX(B, l * 2 - .4, yT + .48, s * 1.42, 0); for (const q of [-1, 1]) { B.q = .74; B.boite(q * 4.55, -1.8, s * 1.62, 1.35, 4.3, .8, CALC2, 7, .84); B.q = 1; aspis(B, q * 4.55, 4.5, s * 1.76, s > 0 ? 0 : PI, .72, q > 0 ? BLEU : ROUGE, 0); } }
};
/* ----- le donjon : la porte du fond passe dessous ----- */
export const KP = 5.6, KL = 7.8; // demi-profondeur, demi-largeur
const donjon = (B, nv) => {
  const P = pierre(nv), Q = pied(nv), h = HS, y1 = 13.2, y2 = HK; arche(B, ECS, h, y1, KL, KP, P, nv); for (const s of [-1, 1]) { B.q = .62; B.quad(...(s > 0 ? [[KL + 1.1, -1.8, KP], [KL + 1.1, -1.8, -KP], [KL, 4.2, -KP], [KL, 4.2, KP]] : [[-KL - 1.1, -1.8, -KP], [-KL - 1.1, -1.8, KP], [-KL, 4.2, KP], [-KL, 4.2, -KP]]), Q, 7); B.q = 1; frise(B, 10.6, KL * 2 + .1, s * KP + (s > 0 ? .12 : -.12), nv); for (const q of [-1, 1]) { B.boite(q * 5.75, -1.8, s * (KP + .35), 1.5, 9.6, 1.5, Q, 7, .74); B.fenetre(q * 5.6, 8.1, s * (KP + .04), .95, 1.9, s > 0 ? 0 : PI, { g: 5, cadre: lis(nv) }).fenetre(q * 2.3, 8.2, s * (KP + .04), .8, 1.7, s > 0 ? 0 : PI, { g: 5, cadre: lis(nv) }); } for (const z of [-3, 0, 3]) B.fenetre(s * (KL + .04), 6.6, z, .85, 1.8, s * PI / 2, { g: 5, cadre: lis(nv) }); }
  B.boite(0, y1, 0, KL * 2 + 1.1, .45, KP * 2 + 1.1, lis(nv), 3); // la loggia : des colonnes autour d'une salle éclairée
  B.boite(0, y1 + .45, 0, KL * 2 - 3.6, 5.6, KP * 2 - 3.4, BLANC, 8); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) B.fenetre(-4.2 + i * 2.8, y1 + 1.1, s * (KP - 1.66), 1.15, 3.2, s > 0 ? 0 : PI, { g: 2, cadre: OR }); for (let i = 0; i < 3; i++) B.fenetre(s * (KL - 1.76), y1 + 1.1, -2.5 + i * 2.5, 1.1, 3.2, s * PI / 2, { g: 2, cadre: OR }); for (let i = 0; i < 7; i++) colonne(B, -KL + .5 + i * (KL * 2 - 1) / 6, y1 + .45, s * (KP - .45), .36, 5.5, nv ? 'dorique' : 'rouge'); for (let i = 1; i < 5; i++) colonne(B, s * (KL - .5), y1 + .45, -KP + .45 + i * (KP * 2 - .9) / 5, .36, 5.5, nv ? 'dorique' : 'rouge'); }
  B.boite(0, y1 + 5.95, 0, KL * 2 + .5, .55, KP * 2 + .5, MARBRE, 3).boite(0, y1 + 6.5, 0, KL * 2 + .3, .75, KP * 2 + .3, BLEU, 3).boite(0, y1 + 7.25, 0, KL * 2 + 1.7, .35, KP * 2 + 1.7, lis(nv), 3); const n = 15; for (let i = 0; i < n; i++) for (const s of [-1, 1]) B.repere(-KL + (i + .5) * KL * 2 / n, y1 + 6.88, s * (KP + .16), 0, PI / 2).fut(0, -.06, 0, .24, .24, .12, OR, 3, 8).fin(); B.boite(0, y1 + 7.6, 0, KL * 2 + 1.2, y2 - y1 - 7.6, KP * 2 + 1.2, P, 7);
  for (const s of [-1, 1]) { merlonsX(B, KL * 2 - 2.4, y2, s * (KP + .25), nv); B.repere(0, 0, 0, PI / 2); merlonsX(B, KP * 2 - 2.4, y2, s * (KL + .25), nv); B.fin(); }
  // quatre échauguettes coiffées de tuiles, et le grand étendard
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * (KL + .1), z = b * (KP + .1), r = 1.75, y = 8.6, t = y2 + 2.6; B.fut(x, y - 2.6, z, .25, r, 2.6, Q, 7, 16, false).fut(x, y, z, r, r * .96, t - y, P, 7, 16, false).fut(x, y1, z, r * 1.08, r * 1.08, .45, lis(nv), 3, 16).fut(x, t, z, r * 1.12, r * 1.12, .3, lis(nv), 3, 16).fut(x, t + .3, z, r * 1.42, r * .84, 1.1, TUILE, 2, 16, false).fut(x, t + 1.4, z, r * .84, .08, 2.6, TUILE, 2, 16, false).fut(x, t + 3.9, z, .16, .30, .28, OR, 3, 9).fut(x, t + 4.18, z, .30, .03, .7, OR, 3, 9); const q = Math.atan2(a, b); for (const yy of [y + 2, y2 + .3]) B.fenetre(x + S(q) * r * 1.0, yy, z + C(q) * r * 1.0, .5, 1.1, q, { g: 5, cadre: lis(nv) }); }
  banniere(B, 0, 10.4, KP + .5, 1.9, 1.7, BLEU); fanion(B, 0, y2, -KP + 1.6, 9.5, nv ? OR : BLEU, 5.2); for (const s of [-1, 1]) trepied(B, s * 4.6, y2, KP - 1.6, 1.7);
};

/* ----- des pieux sur leur levée de terre, tout autour ----- */
const pieux = (B, x, z, ry, L) => { B.repere(x, 0, z, ry); B.repere(-L / 2, -1.02, 0, 0, 0, -PI / 2).fut(0, 0, 0, 1.45, 1.45, L, [.30, .23, .13], 3, 12).fin(); const n = Math.round(L / .95); for (let i = 0; i < n; i++) { const u = -L / 2 + (i + .5) * L / n; B.repere(u, .1, .35 + .25 * S(i * 3.1), .10 * S(i * 7), .82 + .10 * S(i * 5)).fut(0, -.5, 0, .19, .15, 2.5 + .3 * S(i * 4), BOIS, 1, 7, false).fut(0, 2.0 + .3 * S(i * 4), 0, .15, .01, .75, BOISC, 1, 7, false).fin(); } B.fin(); };

// les socles des bâtiments, les mêmes à chaque niveau
const socles = (B, E, nv) => E.forEach(([x, z]) => B.boite(x, -.7, z, SOC, .96, SOC, nv ? MARBRE : CALC, 7).boite(x, .20, z, SOC - .9, .10, SOC - .9, nv ? [.80, .76, .68] : [.68, .58, .43], 7));

/* ----- niveau 1 : le petit fort, une enceinte basse, quatre tours de guet et une seule porte ----- */
const pan = (B, x0, z0, x1, z1, H) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.5); B.repere((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)); B.q = .72; B.boite(0, -1.6, 0, L, 2.9, 2.5, CALC2, 7, .94); B.q = 1; B.boite(0, 1.3, 0, L, H - 1.3, 1.9, CALC, 7).boite(0, H - .55, 0, L, .20, 2.2, BLANC, 3).boite(0, H - .30, 0, L, .30, 2.6, CALC2, 7); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = -L / 2 + (i + .5) * L / n; if (s > 0) B.boite(x, H, 1.08, L / n * .60, .95, .42, BRIQUE, 9).boite(x, H + .95, 1.08, L / n * .70, .13, .52, CALC2, 3); else if (i % 2) B.boite(x, H, -1.12, L / n * .34, .55, .26, CALC2, 3); } for (let i = 1; i < L / 9; i++) aspis(B, -L / 2 + i * 9 - (L % 9) / 2, H - 1.5, 1.02, 0, .62, i % 2 ? BLEU : ROUGE, 0); return B.fin(); };
const petitFort = () => {
  const { E, zp } = planFort(6), B = new Bati(), { w, d, z0, h: H } = PETIT, zm = (d + z0) / 2, g = 5.0;
  // la cour, dallée, la place d'armes et l'allée plus claires
  B.boite(0, -.9, zm, w * 2 - 1, 1.02, d - z0 - 1, PIERRE2, 7).boite(0, -.8, d - 3.4, w * 2 - 5, .97, 4.4, CALC2, 7).boite(0, -.8, zp, w * 2 - 4, .97, RUE + 3.0, CALC2, 7).boite(0, -.8, d + 2.2, 7.4, .92, 5.6, CALC2, 7);
  pan(B, w, z0, -w, z0, H); pan(B, -w, z0, -w, d, H); pan(B, w, d, w, z0, H); pan(B, -w, d, -g, d, H); pan(B, g, d, w, d, H);
  const T = PLANS.t_guet_p(0); for (const [x, z] of [[-w, z0], [w, z0], [-w, d], [w, d]]) B.joindre(T, x, 0, z, Math.atan2(x, z), 1.08); B.repere(0, 0, d); porteBasse(B); B.fin(); socles(B, E, 0);
  // deux escaliers le long du mur, des vasques, et les étendards de la porte
  for (const s of [-1, 1]) { const m = 11, l = 6.6, x0 = s * 14.6; for (let i = 0; i < m; i++) B.boite(x0 - s * (l - (i + .5) * l / m), 0, d - 1.95, l / m + .03, H * (i + 1) / m, 1.5, i % 2 ? CALC2 : CALC, 7); trepied(B, s * 5.6, .12, d - 2.7, 1.4); B.fut(s * 6.3, 0, d + 2.4, .11, .09, 8.4, BOISC, 1, 8).fut(s * 6.3, 8.4, d + 2.4, .14, .02, .6, OR, 3, 8).boite(s * 7.45, 5.6, d + 2.4, 2.2, 2.5, .07, BLEU, 10).boite(s * 7.45, 5.9, d + 2.46, 1.0, 1.0, .05, OR, 3); }
  B.petit?.(true); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) amphore(B, s * (w - 1.9), .12, d - 3.4 - i * .8, .9 + .15 * S(i * 3), i % 2 ? TERRE : BRIQUE); B.repere(s * 18.6, .12, d - 1.7); B.boite(0, .95, 0, 3.0, .10, .10, BOIS, 1).boite(0, .35, 0, 3.0, .08, .08, BOIS, 1); for (const q of [-1, 1]) B.boite(q * 1.4, 0, 0, .13, 1.1, .13, BOIS, 1); for (let i = 0; i < 6; i++) B.repere(-1.2 + i * .47, 0, -.12, 0, .16).boite(0, 0, 0, .05, 2.4, .05, BOISC, 1).fut(0, 2.4, 0, .08, .004, .4, BRONZE, 3, 5).fin(); B.fin(); } B.petit?.(false); return B;
};

// niveau 2 : le grand fort ; niveau 3 : la forteresse
export const fort = (etape, eau = false) => {
  if (etape < 2) return petitFort(); const n = etape > 2 ? 9 : 6, nv = etape > 2 ? 1 : 0, { W, D, E, zp } = planFort(n), B = new Bati(), w = W / 2, d = D / 2, P = pierre(nv), dalle = nv ? [.86, .82, .73] : [.72, .64, .50];
  // la cour : de grandes dalles jointives, plus claires sur la place d'armes et dans la rue des portes
  B.boite(0, -.9, 0, W - 1, 1.0, D - 1, [.40, .35, .27], 3); const G = [.90, 1.0, .95, 1.06, .98, 1.03, .93], paver = (x0, z0, x1, z1, p, y, c) => { const nx = Math.max(1, Math.round((x1 - x0) / p)), nz = Math.max(1, Math.round((z1 - z0) / p)), a = (x1 - x0) / nx, b = (z1 - z0) / nz, j = .05; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const X = x0 + i * a, Z = z0 + k * b, g = G[(i * 5 + k * 3 + (i * k) % 4) % 7], u = c.map(v => v * g); B.quad([X + j, y, Z + b - j], [X + a - j, y, Z + b - j], [X + a - j, y, Z + j], [X + j, y, Z + j], u, 3); } }; const terne = nv ? [.70, .66, .58] : [.56, .49, .37];
  paver(-w + 1.4, -d + 1.2, w - 1.4, d - 1.2, 2.5, .125, terne); paver(-w + 2, d - AV + .4, w - 2, d - 2.2, 2.0, .15, dalle); paver(-w + 1, zp - RUE / 2 - 1.6, w - 1, zp + RUE / 2 + 1.6, 1.8, .16, dalle); const zk = -d - (nv ? KZ + KP + 2.6 : 5.6), av = eau ? 6 : 6.6, terre = [.40, .35, .27]; B.boite(0, -.8, d + av / 2 - .8, EC * 2 + 1.0, .90, av + 1.6, terre, 3).boite(0, -.8, (zk - d) / 2 + .4, ECS * 2 + .8, .90, -d - zk + 1.2, terre, 3); paver(-EC - .3, d - 2.0, EC + .3, d + av, 1.55, .14, dalle); paver(-ECS - .2, zk, ECS + .2, -d + (nv ? 2.6 : 4.2), 1.5, .15, dalle); for (const s of [-1, 1]) { const a = s * (w - 1), b = s * (w + 5.8); B.boite(s * (w + 2.2), -.8, zp, 7.2, .90, ECS * 2 + .8, terre, 3); paver(Math.min(a, b), zp - ECS - .2, Math.max(a, b), zp + ECS + .2, 1.5, .14, dalle); }
  // au milieu de la place d'armes, un cercle de marbre et le soleil d'or
  if (nv) B.fut(0, .1, d - 7.2, 3.9, 3.9, .10, MARBRE, 3, 32).fut(0, .2, d - 7.2, 3.4, 3.4, .03, BLEU, 3, 32).fut(0, .23, d - 7.2, 1.25, 1.2, .04, OR, 3, 24); if (nv) for (let k = 0; k < 16; k++) { const a = k * PI / 8, l = k % 2 ? 1.15 : 1.75; B.repere(S(a) * (1.4 + l / 2), .23, d - 7.2 + C(a) * (1.4 + l / 2), a).boite(0, 0, 0, .34, .035, l, OR, 3).fin(); }
  // les murs, coupés aux quatre portes
  const g = 7.25, c = 2.6, k = nv ? KL : g, gt = TP(nv) + (nv ? 3.3 : 2.95); courtine(B, w - c, -d, k, -d, nv); courtine(B, -k, -d, -w + c, -d, nv); courtine(B, -w + c, d, -gt, d, nv); courtine(B, gt, d, w - c, d, nv); courtine(B, -w, -d + c, -w, zp - g, nv); courtine(B, -w, zp + g, -w, d - c, nv); courtine(B, w, d - c, w, zp + g, nv); courtine(B, w, zp - g, w, -d + c, nv);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tour(B, a * w, b * d, nv ? 4.3 : 4.0, HT[etape], nv, { ry: Math.atan2(a, b), drap: a * b > 0 ? BLEU : ROUGE });
  if (nv) for (const s of [-1, 1]) tour(B, s * w, zp - PAS_F - RUE / 2 - 1.6, 3.7, HT[3] - 1.4, nv, { ry: s * PI / 2, drap: BLEU });
  B.repere(0, 0, d); (nv ? grandePorte : porteSimple)(B, nv, eau); B.fin(); for (const s of [-1, 1]) { B.repere(s * w, 0, zp, s * PI / 2); portePetite(B, nv); B.fin(); } if (nv) { B.repere(0, 0, -d - KZ); donjon(B, nv); B.fin(); } else { B.repere(0, 0, -d, PI); portePetite(B, nv); B.fin(); }
  // les escaliers du chemin de ronde
  for (const s of [-1, 1]) { const m = 15, l = 9.6, x0 = s * 23.5; for (let i = 0; i < m; i++) { const y = CH * (i + 1) / m, x = x0 - s * (l - (i + .5) * l / m); B.boite(x, 0, d - 2.35, l / m + .03, y, 1.9, i % 2 ? CALC2 : P, 7); } }
  // les socles des bâtiments
  socles(B, E, nv);
  // râteliers d'armes, vasques, jarres et ballots
  // tout est rangé contre les murs : rien ne traîne dans les passages
  const ratelier = (x, z, ry) => { B.repere(x, .15, z, ry); B.boite(0, .95, 0, 3.4, .10, .10, BOIS, 1).boite(0, .35, 0, 3.4, .08, .08, BOIS, 1); for (const q of [-1, 1]) B.boite(q * 1.6, 0, 0, .13, 1.1, .13, BOIS, 1); for (let i = 0; i < 7; i++) B.repere(-1.4 + i * .47, 0, -.12, 0, .16).boite(0, 0, 0, .05, 2.5, .05, BOISC, 1).fut(0, 2.5, 0, .08, .004, .4, BRONZE, 3, 5).fin(); B.fin(); };
  B.petit?.(true); for (const s of [-1, 1]) { ratelier(s * 25.4, d - 1.85, PI); ratelier(s * (w - 1.85), d - 15.4, -s * PI / 2); trepied(B, s * (eau && nv ? 7.6 : 9.4), .12, d - 5.0, 1.7); trepied(B, s * (nv ? 9.4 : 6.2), .12, -d + (nv ? 2.0 : 3.9), 1.5); for (let i = 0; i < 5; i++) amphore(B, s * (w - 1.95), .12, d - 6.4 - i * .8, 1.0 + .15 * S(i * 3), i % 2 ? TERRE : BRIQUE); for (let i = 0; i < 3; i++) B.repere(s * (w - 2.0), .55 + (i > 1 ? .8 : 0), d - 11.2 - (i % 2) * 1.2 - (i > 1 ? .6 : 0), 0, PI / 2).fut(0, -.5, 0, .5, .5, 1.0, CHAUME, 6, 12).fin(); } B.petit?.(false);
  // les défenses du dehors
  const e = 6.2; if (nv && !eau) for (const s of [-1, 1]) { pieux(B, s * 20.8, d + e, 0, 12); pieux(B, s * (w + e), zp + 15.5, s * PI / 2, 13); pieux(B, s * (w + e), zp - 13.4, s * PI / 2, 9); pieux(B, s * 20.8, -d - e, PI, 14); pieux(B, s * (w + e), zp - 36, s * PI / 2, 14); }
  return B;
};
// un emplacement libre : quatre bornes d'or et le soleil, qui s'effacent dès qu'on bâtit
export const emplacement = () => { const B = new Bati(); for (const a of [-1, 1]) for (const b of [-1, 1]) B.boite(a * 5.2, 0, b * 5.2, .60, 1.0, .60, MARBRE, 3).fut(a * 5.2, 1.0, b * 5.2, .18, .33, .34, OR, 3, 12).fut(a * 5.2, 1.34, b * 5.2, .33, .05, .3, OR, 3, 12); B.fut(0, 0, 0, 1.9, 1.9, .12, MARBRE, 3, 30).fut(0, .12, 0, 1.55, 1.55, .04, BLEU, 3, 30); for (const q of [0, PI / 2]) B.repere(0, .16, 0, q).boite(0, 0, 0, 1.7, .07, .36, OR, 3).fin(); return B; };
// un battant de bronze et de bois, arrondi comme l'arche ; la charnière est en x = 0
export const battantFort = (e, h) => { const B = new Bati(), n = 8, y = x => h + Math.sqrt(Math.max(0, e * e - (e - x) * (e - x))) - .06; for (let i = 0; i < n; i++) { const a = i / n * e, b = (i + 1) / n * e; for (const s of [-1, 1]) B.quad(...(s > 0 ? [[a, .05, .13], [b, .05, .13], [b, y(b), .13], [a, y(a), .13]] : [[b, .05, -.13], [a, .05, -.13], [a, y(a), -.13], [b, y(b), -.13]]), i % 2 ? BOIS : [.29, .18, .10], 1); } for (const v of [.5, h * .55, h * .98]) for (const s of [-1, 1]) B.boite(e / 2, v, s * .17, e * .96, .30, .08, BRONZE, 3); for (const v of [.65, h * .55 + .15, h * .98 + .15]) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) B.repere(e * (.12 + i * .19), v, s * .2, 0, s * PI / 2).fut(0, 0, 0, .09, .05, .07, OR, 3, 8).fin(); B.repere(e * .86, h * .36, .16, 0, PI / 2).fut(0, 0, 0, .20, .20, .08, OR, 3, 14).fin(); return B; };
