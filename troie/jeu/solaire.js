// Le cadran solaire : rien n'y est animé. Une boule d'or en haut d'une aiguille, le vrai soleil du jeu, et l'ombre qui passe d'une heure à l'autre.
// Les lignes se déduisent de la course du soleil (lumiere.js) : si elle change, le cadran se retrace tout seul. Il ne se tourne donc pas : l'aiguille au sud, les heures au nord (voir « orienter » dans polis.js).
import * as THREE from '../lib/three.module.min.js';
import { PLANS, Bati, cratere, CALC2, MARBRE, PIERRE2, BRONZE, OR, ROUGE, BLEU } from './bati.js';
import { course } from './lumiere.js';
import { JOUR, SOMBRE, TOUR } from './saisons.js';

const TAU = Math.PI * 2, S = Math.sin, C = Math.cos, H = Math.hypot;
// E : l'échelle du tout ; HB : la boule au-dessus du marbre, telle que son ombre la voit ; LU : la carte des ombres est lue vingt centimètres au-dessus du sol (ombres.js), la boule monte d'autant pour que son ombre tombe juste ; PZ : le pied de l'aiguille ; SOL : le dessus du marbre ; RX, RZ : son ovale ; NET : un marbre que l'on balaie, la neige n'y tient pas (bati.js)
const E = 1.06, HB = 3.6, LU = .2 / E, PZ = -2.3, SOL = .17, RX = 9.0, RZ = 6.1, NET = 14;
// ce que l'on ne traverse pas, en mètres : l'aiguille, puis le banc en arc et son soleil. Le marbre, lui, se foule
export const PLEINS = [[0, PZ * E, .8], ...[-2, -1, 0, 1, 2].map(k => [S(k * .42) * RX * .88 * E, -C(k * .42) * RZ * .84 * E, k ? 1.1 : 1.5])];

/* ---------- où tombe l'ombre ---------- */
// pour une boule à 1 au-dessus du sol. Au même moment du jour, l'ombre s'éloigne de l'été à l'hiver le long d'une courbe : c'est la ligne d'une heure. « part » : 0 à l'aube, 1 au couchant
const v = new THREE.Vector3(), soleil = (part, saison) => course(v, null, part * JOUR, JOUR, SOMBRE, saison, false, false);
const cotan = part => { const s = soleil(part, 0); return -s.x / H(s.y, s.z); }, loin = saison => { const s = soleil(.5, saison); return -s.z / s.y; };
export const ombreDe = (part, saison) => { const s = soleil(part, saison); return [-s.x / s.y, -s.z / s.y]; };
// les trois lignes des cadrans antiques : solstice d'été, équinoxe, solstice d'hiver. Le printemps passe juste en deçà de l'équinoxe, l'automne juste au-delà
const jours = () => { const [p, e, a, h] = [0, 1, 2, 3].map(loin); return [e, Math.tan((Math.atan(p) + Math.atan(a)) / 2), h]; };

/* ---------- graver le marbre ---------- */
// un ovale plein, sa tranche et son dessus
function ovale(B, a, b, y0, y1, col, m, n = 44) {
  const P = k => [S(k / n * TAU) * a, C(k / n * TAU) * b]; for (let k = 0; k < n; k++) { const [x, z] = P(k), [u, w] = P(k + 1); B.quad([x, y0, z], [u, y0, w], [u, y1, w], [x, y1, z], col, m === NET ? 3 : m); }
  B.graine(); const c = B.v([0, y1, 0], [0, 1, 0], [a, b], col, m); for (let k = 0; k < n; k++) { const [x, z] = P(k); B.v([x, y1, z], [0, 1, 0], [x + a, b - z], col, m); } for (let k = 0; k < n; k++) B.i.push(c, c + 1 + k, c + 1 + (k + 1) % n); return B;
}
// un trait incrusté, à plat, le long d'une suite de points [x, z]
function trait(B, P, l, y, col, m = NET) {
  const N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = H(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / d * l / 2, -(b[0] - a[0]) / d * l / 2]; });
  for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], [p, q] = [N[i], N[i + 1]]; B.quad([a[0] - p[0], y, a[1] - p[1]], [b[0] - q[0], y, b[1] - q[1]], [b[0] + q[0], y, b[1] + q[1]], [a[0] + p[0], y, a[1] + p[1]], col, m); } return B;
}
// les chiffres des Grecs étaient leurs lettres : de 1 à 10, puis 10 et 1, 10 et 2. Chaque lettre en traits droits, comme au ciseau, dans un carré de 1
const ROND = Array.from({ length: 13 }, (_, k) => [.5 + .5 * S(k / 12 * TAU), .5 + .5 * C(k / 12 * TAU)]);
const TAILLE = {
  Α: [[[0, 0], [.5, 1]], [[.5, 1], [1, 0]], [[.22, .36], [.78, .36]]], Β: [[[.05, 0], [.05, 1]], [[.05, 1], [.66, 1], [.86, .88], [.86, .66], [.66, .54], [.05, .54]], [[.66, .54], [.95, .40], [.95, .14], [.70, 0], [.05, 0]]],
  Γ: [[[.1, 0], [.1, 1]], [[.1, .94], [.9, .94]]], Δ: [[[0, .05], [.5, 1]], [[.5, 1], [1, .05]], [[0, .05], [1, .05]]], Ε: [[[.1, 0], [.1, 1]], [[.1, .94], [.9, .94]], [[.1, .5], [.74, .5]], [[.1, .06], [.9, .06]]],
  Ϛ: [[[.95, .84], [.72, .98], [.36, .98], [.10, .78], [.10, .50], [.34, .32], [.70, .30], [.84, .14], [.74, -.06], [.46, -.14]]], Ζ: [[[.05, .94], [.95, .94]], [[.90, .94], [.10, .06]], [[.05, .06], [.95, .06]]], Η: [[[.08, 0], [.08, 1]], [[.92, 0], [.92, 1]], [[.08, .5], [.92, .5]]],
  Θ: [ROND, [[.28, .5], [.72, .5]]], Ι: [[[.5, 0], [.5, 1]]],
};
export const CHIFFRES = ['Α', 'Β', 'Γ', 'Δ', 'Ε', 'Ϛ', 'Ζ', 'Η', 'Θ', 'Ι', 'ΙΑ', 'ΙΒ'];
// un nombre couché sur le marbre, son haut vers l'aiguille
function graver(B, t, x, z, h, y, col) {
  const K = .62, L = [...t], w = c => c === 'Ι' ? .26 : K, W = L.reduce((s, c) => s + w(c), 0) + (L.length - 1) * .17; let u = -W / 2; for (const c of L) { const l = w(c), g = c === 'Ι' ? .5 - l / 2 / K : 0; for (const T of TAILLE[c]) trait(B, T.map(([a, b]) => [x + (u + (a - g) * K) * h, z + (.5 - b) * h]), .125 * h, y, col); u += l + .17; } return B;
}

/* ---------- le monument ---------- */
const NUIT_ = [.085, .070, .060], ETE = [.50, .25, .05], HIVER = [.045, .13, .32];
Object.assign(PLANS, {
  solaire(B = new Bati().echelle(E)) {
    ovale(B, RX + .55, RZ + .55, -.8, .07, CALC2, 7); ovale(B, RX, RZ, .0, SOL, [.34, .285, .195], NET); const y = SOL + .012, bord = (k, n = 56) => Array.from({ length: n + 1 }, (_, i) => [S(i / n * TAU) * RX * k, C(i / n * TAU) * RZ * k]); trait(B, bord(.965), .16, y, OR, 3);
    // où une ligne d'heure, qui part vers le nord, rencontre un ovale
    const ligne = part => { const c = cotan(part); return w => [c * H(HB, w), PZ + w]; }, jusqua = (f, k) => { let a = 0, b = 12; for (let i = 0; i < 24; i++) { const w = (a + b) / 2, [x, z] = f(w); H(x / RX, z / RZ) < k ? a = w : b = w; } return a; };
    const J = jours().map(q => q * HB), w0 = J[0] - .42; for (let i = 1; i < 12; i++) { const f = ligne(i / 12), w1 = jusqua(f, .68), n = 7; if (w1 > w0) trait(B, Array.from({ length: n + 1 }, (_, k) => f(w0 + (w1 - w0) * k / n)), i === 6 ? .17 : .09, y, i === 6 ? ROUGE : NUIT_); }
    for (const [k, w] of J.entries()) { const a = ligne(0)(w)[0], b = ligne(1)(w)[0], m = Math.sqrt(Math.max(0, .8836 - ((PZ + w) / RZ) ** 2)) * RX; trait(B, [[Math.min(a, m), PZ + w], [Math.max(b, -m), PZ + w]], .11, y + .004, [ETE, NUIT_, HIVER][k]); }
    // de la septième à la dixième heure, les lettres peintes en rouge se lisent ΖΗΘΙ : « vis ! » (Anthologie palatine, X, 43)
    for (let i = 0; i < 12; i++) { const f = ligne((i + .5) / 12), [x, z] = f(jusqua(f, .835)); graver(B, CHIFFRES[i], x, z, 1.28, y + .004, i > 5 && i < 10 ? ROUGE : NUIT_); }
    // au pied de l'aiguille, un soleil d'or
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, r = k % 2 ? 1.16 : 1.42, l = k % 2 ? .10 : .15; B.quad([S(a - l) * .78, y, PZ + C(a - l) * .78], [S(a + l) * .78, y, PZ + C(a + l) * .78], [S(a) * r, y, PZ + C(a) * r], [S(a) * r, y, PZ + C(a) * r], k % 2 ? ROUGE : OR, 3); }
    B.repere(0, 0, PZ); B.fut(0, SOL - .05, 0, .70, .66, .16, MARBRE, 3, 20).fut(0, SOL + .10, 0, .50, .46, .34, MARBRE, 3, 18).fut(0, SOL + .44, 0, .54, .54, .07, OR, 3, 18).fut(0, SOL + .50, 0, .40, .30, .16, BRONZE, 3, 14).fut(0, SOL + .62, 0, .26, .15, HB + LU - .92, BRONZE, 3, 12).fut(0, SOL + HB + LU - .50, 0, .23, .23, .07, OR, 3, 12);
    { const r = .46, n = 7, p = k => -Math.cos(k / n * Math.PI) * r, q = k => Math.max(.004, S(k / n * Math.PI) * r); for (let k = 0; k < n; k++) B.fut(0, SOL + HB + LU + p(k), 0, q(k), q(k + 1), p(k + 1) - p(k), OR, 3, 16, false); } B.fin();
    // au fond, un banc en arc où l'on attend l'heure, et un soleil d'or au milieu. Trop loin au sud pour que leur ombre atteigne jamais les heures
    for (let k = -7; k <= 7; k++) { if (!k) continue; const a = k * .150, x = S(a) * RX * .90, z = -C(a) * RZ * .88, t = Math.atan2(S(a) * RZ, C(a) * RX), l = H(C(a) * RX * .90, S(a) * RZ * .88) * .150 + .10; B.repere(x, 0, z, -t); B.boite(0, .05, .10, l, .52, .74, CALC2, 7).boite(0, .57, .12, l, .09, .84, MARBRE, 3).boite(0, .05, -.36, l, 1.12, .26, PIERRE2, 7).boite(0, 1.17, -.36, l, .11, .38, MARBRE, 3).fin(); }
    B.repere(0, 0, -RZ * .88); B.boite(0, -.3, -.10, 2.5, .62, 1.3, CALC2, 7).boite(0, .32, -.10, 1.9, 1.30, .62, MARBRE, 3).boite(0, 1.62, -.10, 2.15, .14, .80, MARBRE, 3).boite(0, .42, -.10, 1.96, .08, .68, OR, 3);
    B.repere(0, 2.42, -.10, 0, Math.PI / 2).fut(0, -.10, 0, .56, .56, .20, OR, 3, 22).fut(0, .10, 0, .42, .30, .07, OR, 3, 18).fin(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; B.repere(S(a) * .58, 2.42 + C(a) * .58, -.10, 0, 0, -a).fut(0, 0, 0, .085, .012, k % 2 ? .24 : .44, OR, 3, 5, false).fin(); } B.fin();
    for (const s of [-1, 1]) cratere(B, s * RX * .86, .10, -RZ * .36, 1.05); return B;
  },
});

/* ---------- la fiche ---------- */
const RANG = ['Première', 'Deuxième', 'Troisième', 'Quatrième', 'Cinquième', 'Sixième', 'Septième', 'Huitième', 'Neuvième', 'Dixième', 'Onzième', 'Douzième'];
const LIGNE = ['Au printemps, elle court au milieu du cadran.', 'En été, le soleil est haut : elle reste tout près de l’aiguille.', 'En automne, elle s’éloigne de l’aiguille.', 'En hiver, le soleil est bas : elle suit la ligne bleue, la plus lointaine.'];
// Anthologie palatine X, 43 ; Iliade XXI, 111 ; Hérodote II, 109 ; Aristophane, L'Assemblée des femmes, 652 ; scholie des Oiseaux, 997 ; Pline, Histoire naturelle XXXVI, 72
const DITS = ['Les lettres servaient de chiffres. De la septième à la dixième heure, elles forment ΖΗΘΙ : « Vis ! ». Un poème grec le dit : six heures pour peiner, les suivantes pour vivre.', 'Dans l’Iliade, personne ne compte les heures : Achille ne connaît que l’aurore, le milieu du jour et l’après-midi.', 'Selon Hérodote, les Grecs ont appris des Babyloniens l’aiguille d’ombre et les douze parties du jour.', 'Chez Aristophane, on va dîner quand l’ombre mesure dix pieds.', 'À Athènes, l’astronome Méton fit dresser un cadran sur la Pnyx, en 433 avant J.-C., bien après Troie.', 'Pourquoi une boule ? Pline raconte qu’à Rome on en posa une, dorée, sur un obélisque, pour rassembler l’ombre de sa pointe.'];
// l'heure qu'il est, de 0 à 11 ; -1 la nuit, ou quand le soleil ne bouge plus
export const heureSolaire = j => j.demo || j.acte >= 4 || j.heure >= JOUR ? -1 : Math.min(11, Math.floor(j.heure / JOUR * 12));
const reste = j => Math.max(1, Math.ceil(((j.heure >= JOUR ? TOUR : JOUR) - j.heure) / 60));
export const VueSolaire = {
  cleSolaire_(j) { return 'h' + heureSolaire(j) + reste(j) + j.iSaison + (j.t / 45 | 0) % DITS.length; },
  ficheSolaire_(j) {
    const n = heureSolaire(j), heures = `<p style="display:flex;justify-content:space-between;gap:2px;margin:.5em 0" aria-hidden="true">${CHIFFRES.map((c, i) => `<span style="flex:1;text-align:center;border-bottom:2px solid ${i === n ? 'var(--or)' : 'transparent'};${i === n ? 'color:var(--or);font-weight:700' : 'opacity:' + (i > 5 && i < 10 ? .85 : .5)}">${c}</span>`).join('')}</p>`;
    return (n < 0 ? j.acte >= 4 ? '<p>Le soleil s’est arrêté sur la ville.</p>' : `<p><b>Il fait nuit.</b> La lune aussi porte une ombre, mais elle ne dit pas l’heure. L’aube dans <b>${reste(j)} min</b>.</p>` : `<p><b>${RANG[n]} heure du jour.</b> La nuit dans <b>${reste(j)} min</b>.</p>${heures}<p>L’ombre de la boule d’or montre l’heure. ${LIGNE[j.iSaison]}</p>`) + `<p class="conte">${DITS[(j.t / 45 | 0) % DITS.length]}</p>`;
  },
};
