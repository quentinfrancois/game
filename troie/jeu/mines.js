// La mine : une entrée de gros blocs dressée contre la falaise, à la manière de Mycènes, et tout ce qui en sort posé devant.
// Quand un filon est trouvé, la même mine s'habille : colonnes rouges, or au fronton, et les toisons où se prend la poussière d'or.
import { Bati, PLANS, colonne, amphore, PIERRE, PIERRE2, TAILLE, CALC2, MARBRE, BOIS, BOISC, RONDIN, CHAUME, TUILE, ROUGE, BLEU, OR, BRONZE, TOILE, TOILE2 } from './bati.js';

const ROUILLE = [.40, .15, .06], GRIS = [.40, .37, .32], TERRE_ = [.33, .25, .17], LAINE = [.80, .72, .54], EAU_ = [.10, .26, .34];
// un panier tressé, plein à ras bord
const panier = (B, x, z, r, c, n = 7, k = 3) => { B.fut(x, 0, z, r * .74, r, r * 1.15, CHAUME, 6, 10); for (let i = 0; i < n; i++) B.repere(x + Math.sin(i * 2.4) * r * .52 * (i ? 1 : 0), r * 1.02 + (i ? 0 : r * .28), z + Math.cos(i * 2.4) * r * .52 * (i ? 1 : 0), i * 1.7, i * .9, i * .6).boite(0, 0, 0, r * .56, r * .46, r * .52, c[i % c.length], k, .62).fin(); };
const pic = (B, x, z, a, rx = -.30) => B.repere(x, 0, z, a, rx).fut(0, 0, 0, .05, .045, 1.75, BOISC, 1, 6).boite(0, 1.62, 0, .95, .13, .13, [.20, .20, .21], 3).fin();
// l'entrée : deux murs de blocs qui s'enfoncent dans la roche, un linteau d'une seule pierre, et l'ombre derrière
const entree = (B, pierre, m) => {
  for (const s of [-1, 1]) { B.boite(s * 2.85, -.8, -6.4, 3.3, 4.7, 5.8, pierre, m, .92); B.boite(s * 4.9, -.8, -6.2, 1.9, 3.1, 4.6, pierre, m, .84); } B.boite(0, 3.0, -6.5, 2.7, 1.55, 5.6, pierre, m, .94).boite(0, 2.86, -3.72, 4.5, .66, .95, CALC2, 7);
  B.quad([-1.24, .02, -3.5], [1.24, .02, -3.5], [1.24, .02, -5.2], [-1.24, .02, -5.2], TERRE_, 3); B.fenetre(0, 0, -4.7, 2.5, 2.95, 0, { g: 4, nu: true });
};
// le chemin de rondins par où glissent les paniers
const glissoire = (B, x1, z1) => { for (let i = 0; i < 8; i++) { const t = i / 7; B.repere(x1 * t * t, .02, -3.0 + (z1 + 3.0) * t, Math.atan2(x1, z1 + 3) * t).boite(0, 0, 0, 1.35, .09, .17, RONDIN, 1).fin(); } };
const deblais = (B, x, z, r) => { B.fut(x, -.15, z, r, r * .22, r * .62, GRIS, 0, 11).fut(x + r * .7, -.12, z + r * .5, r * .55, r * .1, r * .36, TERRE_, 0, 9); for (let i = 0; i < 9; i++) { const a = i * 2.1, d = r * (.7 + .5 * (i * .37 % 1)); B.repere(x + Math.sin(a) * d, 0, z + Math.cos(a) * d, a).boite(0, -.05, 0, .34, .26, .30, i % 3 ? GRIS : ROUILLE, 3, .7).fin(); } };

export const mine = (B = new Bati()) => {
  entree(B, PIERRE2, 0); for (const z of [-3.05, -1.75]) { for (const s of [-1, 1]) B.repere(s * 1.42, -.1, z, 0, 0, s * .05).fut(0, 0, 0, .17, .15, 2.95, RONDIN, 1, 8).fin(); B.repere(-1.85, 2.86, z, 0, 0, -Math.PI / 2).fut(0, 0, 0, .15, .14, 3.7, RONDIN, 1, 8).fin(); }
  B.repere(0, 3.18, -2.25, 0, .20).boite(0, 0, 0, 3.7, .11, 2.5, BOIS, 1); for (let i = 0; i < 6; i++) B.boite(-1.55 + i * .62, .11, 0, .10, .07, 2.5, BOISC, 1); B.fin();
  glissoire(B, 1.9, 1.5); deblais(B, -4.4, 1.5, 1.35);
  // la pierre taillée, prête à partir, et le minerai couleur de rouille
  for (const [x, y, z, a] of [[3.1, 0, 2.7, .1], [4.35, 0, 2.5, -.12], [3.2, 0, 3.7, -.06], [3.65, .66, 2.7, .3]]) B.repere(x, y, z, a).boite(0, 0, 0, 1.15, .64, .78, CALC2, 7).fin();
  panier(B, 1.75, 3.3, .46, [ROUILLE, [.30, .12, .06], [.24, .20, .18]]); panier(B, 2.1, 4.2, .40, [ROUILLE, GRIS]); pic(B, -1.9, -3.0, .2); pic(B, 2.25, -3.05, -.3, -.24); amphore(B, -2.5, 0, -2.7, .8); return B;
};
export const mineOr = (B = new Bati()) => {
  entree(B, TAILLE, 7); for (const s of [-1, 1]) { colonne(B, s * 1.75, 0, -2.5, .25, 3.05, 'rouge'); B.boite(s * 1.75, -.3, -2.5, .95, .36, .95, CALC2, 7); }
  // le fronton : un toit de tuiles, et le soleil d'or que l'on voit de loin
  B.boite(0, 3.05, -2.95, 4.9, .42, 1.75, CALC2, 7).boite(0, 3.47, -2.95, 5.1, .10, 1.9, OR, 3); B.repere(0, 3.57, -2.95).toit(0, 0, 0, 4.7, 1.25, 1.7, TUILE, .28, ROUGE).fin(); B.repere(0, 3.62, -1.92, 0, Math.PI / 2).fut(0, 0, -.42, .40, .40, .07, OR, 3, 18).fut(0, .07, -.42, .22, .12, .06, OR, 3, 12).fin(); for (let i = -3; i <= 3; i++) if (i) B.repere(i * .68, 3.26, -2.05, 0, Math.PI / 2).fut(0, 0, 0, .15, .15, .05, i % 2 ? OR : BLEU, 3, 10).fin();
  for (const x of [-2.65, 0, 2.65]) B.fut(x, x ? 3.55 : 4.95, -2.0, .12, .02, .5, OR, 3, 7); glissoire(B, 1.9, 1.5);
  // le lavoir : l'eau descend de marche en marche sur des toisons, et la poussière d'or s'y accroche
  B.repere(-4.1, 0, .9, .35); for (let i = 0; i < 3; i++) { const y = 1.15 - i * .42, z = -1.7 + i * 1.7; B.boite(0, y - .12, z, 1.5, .14, 1.8, BOISC, 1); for (const s of [-1, 1]) { B.boite(s * .74, y, z, .10, .26, 1.8, BOIS, 1); for (const e of [-.75, .75]) B.boite(s * .66, -.3, z + e, .13, y + .25, .13, RONDIN, 1); } B.repere(0, y + .05, z, i * .2).boite(0, 0, 0, 1.05, .15, 1.25, LAINE, 8, .84).fin(); for (let k = 0; k < 7; k++) B.boite(-.38 + (k * .37 % .8), y + .17, z - .45 + (k * .53 % .95), .10, .06, .09, OR, 3); B.quad([-.68, y + .10, z + .9], [.68, y + .10, z + .9], [.68, y + .10, z - .9], [-.68, y + .10, z - .9], EAU_, 3); }
  B.fut(0, -.3, 3.9, .95, 1.05, .75, PIERRE2, 0, 12, false).fut(0, .28, 3.9, .88, .88, .06, EAU_, 3, 12).fin();
  // deux toisons qui sèchent
  B.repere(-2.7, 0, 4.4, -.5); for (const s of [-1, 1]) B.boite(s * 1.15, 0, 0, .12, 1.9, .12, RONDIN, 1); B.boite(0, 1.85, 0, 2.6, .11, .11, RONDIN, 1); for (const x of [-.56, .56]) { B.boite(x, .62, .02, .86, 1.28, .13, LAINE, 8, .8); for (let k = 0; k < 8; k++) B.boite(x - .28 + (k * .31 % .58), .75 + (k * .43 % .95), .10, .09, .09, .05, OR, 3); } B.fin();
  // l'or
  const T = [OR, OR, [.80, .52, .12]]; panier(B, 2.5, 2.5, .62, T, 9); panier(B, 3.7, 2.2, .52, T, 8); panier(B, 3.2, 3.4, .50, T, 8); panier(B, 4.4, 3.2, .42, [ROUILLE, GRIS]); amphore(B, 4.6, 0, 1.2, 1.0); pic(B, 2.35, -3.0, -.3, -.24); return B;
};
PLANS.mine = mine; PLANS.mineOr = mineOr;
