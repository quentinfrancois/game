// Les forts : une enceinte, une porte, des tours, et des emplacements où l'on installe les bâtiments de l'armée.
import { PLANS, Bati, matBati, trepied, aspis, PIERRE2, CALC, CALC2, MARBRE, BLANC, BRIQUE, BOIS, BOISC, OR, BLEU, ROUGE, TERRE, TUILE } from './bati.js';

const S = Math.sin, C = Math.cos;
export const PAS_F = 14.4; // d'un emplacement à l'autre
// taille et emplacements : trois de front, deux rangs, puis trois quand le fort est amélioré
export const planFort = n => { const rg = n > 6 ? 3 : 2, W = PAS_F * 3 + 9, D = rg * PAS_F + 15, E = []; for (let r = 0; r < rg; r++) for (let c = -1; c <= 1; c++) E.push([c * PAS_F, D / 2 - 13 - PAS_F * (r + .5), c < 0 ? 0 : c > 0 ? 0 : 0]); return { W, D, E, rg }; };
const pan = (B, x0, z0, x1, z1, H, nv) => { const L = Math.hypot(x1 - x0, z1 - z0), P = nv ? [1.12, 1.07, .97] : CALC, n = Math.round(L / 1.5); B.repere((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)); B.q = .72; B.boite(0, -1.6, 0, L, 2.9, 2.5, CALC2, 7, .94); B.q = 1; B.boite(0, 1.3, 0, L, H - 1.3, 1.9, P, 7).boite(0, H - .55, 0, L, .20, 2.2, nv ? OR : BLANC, 3).boite(0, H - .30, 0, L, .30, 2.6, CALC2, 7); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = -L / 2 + (i + .5) * L / n; if (s > 0) B.boite(x, H, 1.08, L / n * .60, .95, .42, nv ? MARBRE : BRIQUE, nv ? 3 : 9).boite(x, H + .95, 1.08, L / n * .70, .13, .52, nv ? OR : CALC2, 3); else if (i % 2) B.boite(x, H, -1.12, L / n * .34, .55, .26, CALC2, 3); } for (let i = 1; i < L / 9; i++) aspis(B, -L / 2 + i * 9 - (L % 9) / 2, H - 1.5, 1.02, 0, .62, i % 2 ? BLEU : ROUGE, 0); return B.fin(); };
export const fort = (n = 6, nv = 0, pris = []) => {
  const { W, D, E } = planFort(n), B = new Bati(), H = 4.7, w = W / 2, d = D / 2, g = 4.1;
  // la cour, dallée, et ses allées plus claires
  B.boite(0, -.9, 0, W - 1, 1.02, D - 1, PIERRE2, 7); B.boite(0, -.8, d - 7.5, W - 6, .98, 6.0, CALC2, 7);
  pan(B, w, -d, -w, -d, H, nv); pan(B, -w, -d, -w, d, H, nv); pan(B, w, d, w, -d, H, nv); pan(B, -w, d, -g, d, H, nv); pan(B, g, d, w, d, H, nv);
  const T = PLANS.t_guet_p(nv), G = PLANS.portePierre(nv); for (const [x, z] of [[-w, -d], [w, -d], [-w, d], [w, d]]) B.joindre(T, x, 0, z, Math.atan2(x, z), 1.08); B.joindre(G, 0, 0, d, 0, 1.12); if (n > 6) for (const s of [-1, 1]) B.joindre(T, s * w, 0, 0, s * Math.PI / 2, .96);
  E.forEach(([x, z], i) => { // un socle par bâtiment ; vide, il attend, entouré de bornes
    B.boite(x, -.7, z, PAS_F - 2.6, .98, PAS_F - 2.6, nv ? MARBRE : CALC, 7).boite(x, .24, z, PAS_F - 3.4, .06, PAS_F - 3.4, nv ? [.80, .76, .68] : [.66, .56, .42], 7); if (pris[i]) return; for (const a of [-1, 1]) for (const b of [-1, 1]) B.boite(x + a * 5.2, .2, z + b * 5.2, .55, 1.1, .55, MARBRE, 3).fut(x + a * 5.2, 1.3, z + b * 5.2, .16, .30, .32, OR, 3, 10); B.fut(x, .28, z, 1.5, 1.5, .10, MARBRE, 3, 26).fut(x, .38, z, 1.15, 1.15, .05, BLEU, 3, 26); for (const q of [0, Math.PI / 2]) B.repere(x, .44, z, q).boite(0, 0, 0, 1.3, .06, .28, OR, 3).fin(); });
  for (const s of [-1, 1]) { B.repere(s * 6.2, .2, d - 4.6); trepied(B, 0, 0, 0, 1.5); B.fin(); B.fut(s * 5.6, 0, d + 2.6, .11, .09, 8.4, BOISC, 1, 8).fut(s * 5.6, 8.4, d + 2.6, .14, .02, .6, OR, 3, 8).boite(s * 5.6 + s * 1.15, 5.6, d + 2.6, 2.2, 2.5, .07, BLEU, 10).boite(s * 5.6 + s * 1.15, 5.9, d + 2.66, 1.0, 1.0, .05, OR, 3); }
  return B;
};
// une petite palissade ronde autour d'un seul bâtiment, avec sa tour
export const garnison = () => { const B = new Bati(), r = 11.2; for (let k = 0; k < 44; k++) { const a = k / 44 * Math.PI * 2; if (Math.abs(Math.atan2(S(a), C(a))) < .27) continue; B.fut(S(a) * r, -1, C(a) * r, .42, .36, 4.4 + .25 * S(k * 5), BOIS, 1, 7, false).fut(S(a) * r, 3.4 + .25 * S(k * 5), C(a) * r, .36, .02, .8, BOISC, 1, 7, false); } for (const s of [-1, 1]) aspis(B, S(s * .42) * (r + .45), 2.5, C(s * .42) * (r + .45), s * .42, .75, s > 0 ? BLEU : ROUGE, 0); B.joindre(PLANS.t_guet_b(), S(2.5) * r, 0, C(2.5) * r, 2.5, 1.05); return B; };
// un terrain de manœuvre à ciel ouvert : sable, bornes, mannequins et trophée
export const champMars = () => { const B = new Bati(); B.boite(0, -.8, 0, 44, .94, 26, [.74, .60, .40], 7).boite(0, -.8, 0, 46.4, .86, 28.4, CALC2, 7); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B.boite(-20 + i * 8, .1, s * 13.6, .5, 1.0, .5, MARBRE, 3).fut(-20 + i * 8, 1.1, s * 13.6, .15, .28, .3, OR, 3, 10); for (let i = 0; i < 7; i++) B.repere(-13.5 + i * 4.5, .1, 9.5).fut(0, 0, 0, .10, .09, 2.2, BOIS, 1, 6).boite(0, 1.5, 0, 1.4, .11, .11, BOIS, 1).fut(0, .8, 0, .34, .40, 1.0, [.60, .45, .22], 6, 9).boite(0, 1.1, -.38, .7, .7, .07, BLEU, 3).fin(); for (const s of [-1, 1]) { B.repere(s * 21, .1, 0); trepied(B, 0, 0, 0, 1.5); B.fin(); } return B; };
void matBati; void TERRE; void TUILE;
