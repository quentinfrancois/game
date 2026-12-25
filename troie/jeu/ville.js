// La ville : des pâtés de maisons mitoyennes, gradins, terrasses et tuiles, serrés le long des ruelles.
import { Bati, colonne, CALC, CALC2, PIERRE, PIERRE2, BLANC, OCRE, ROSE, CREPI, BRIQUE, TUILE, BOIS, BOISC, RONDIN, TOILE, TOILE2, ROUGE, BLEU, BLEU0, ROUGE0, TERRE, MARBRE, OR } from './bati.js';

const mel = (a, b, t) => a + (b - a) * t;
// couleurs d'une ville grecque : chaux, craie, ocre, terre rosée
const MURS = [[1.04, .95, .78], [1.0, .89, .69], [1.03, .93, .75], [.92, .72, .47], [.97, .84, .62], [.92, .67, .50], [1.06, .98, .83], [.86, .63, .39], [1.05, .97, .81]].map(c => [c[0] * 1.10, c[1] * .985, c[2] * .80]);
const TUILES = [[.58, .26, .14], [.52, .22, .12], [.62, .31, .17], [.55, .28, .17]], SOLS = [[.56, .40, .27], [.62, .50, .36], [.52, .36, .25], [.66, .56, .43]];
const TISSUS = [[.72, .20, .12], [.86, .80, .66], [.16, .30, .46], [.80, .56, .20], [.55, .16, .26], [.30, .42, .30]], ROSES = [[.70, .12, .34], [.78, .20, .42], [.60, .10, .40]], FEUILLES = [[.13, .20, .065], [.18, .25, .09], [.10, .165, .06]];

/* ---------- morceaux ---------- */
// un volume aux arêtes adoucies juste ce qu'il faut
const bloc = (B, x0, z0, x1, z1, y0, y1, c, m = 8, r = .15) => { const w = x1 - x0, d = z1 - z0; return Math.min(w, d) > 1.4 ? B.galet((x0 + x1) / 2, y0, (z0 + z1) / 2, w, y1 - y0, d, c, m, 1, r, 1) : B.boite((x0 + x1) / 2, y0, (z0 + z1) / 2, w, y1 - y0, d, c, m); };
// toit de tuiles à deux pentes sur un rectangle, avant-toit, faîtage et rives
function tuiles(B, x0, z0, x1, z1, y, c, mur, axe, pente = .24) {
  const w = x1 - x0, d = z1 - z0, long = axe ?? (w > d), S = long ? d : w, L = long ? w : d, h = S * pente, e = .34, f = c.map(v => v * .70), g = c.map(v => v * .5); B.repere((x0 + x1) / 2, y, (z0 + z1) / 2, long ? Math.PI / 2 : 0); const a = S / 2 + e, b = L / 2 + e * .7, y0 = -e * pente * 2;
  B.quad([a, y0, b], [a, y0, -b], [0, h, -b], [0, h, b], c, 2).quad([-a, y0, -b], [-a, y0, b], [0, h, b], [0, h, -b], c, 2); // pentes
  for (const s of [-1, 1]) { B.quad(...(s > 0 ? [[a, y0 - .13, b], [a, y0 - .13, -b], [a, y0, -b], [a, y0, b]] : [[-a, y0 - .13, -b], [-a, y0 - .13, b], [-a, y0, b], [-a, y0, -b]]), g, 3); // égouts
    for (const q of [-1, 1]) { const P = [q * a, y0, s * b], Q = [0, h, s * b], p = [q * a, y0 - .15, s * b], r = [0, h - .15, s * b]; B.quad(...(q * s > 0 ? [p, r, Q, P].map((v, i, A) => A[(4 - i) % 4]).reverse() : [p, r, Q, P]), g, 3); } }
  for (const s of [-1, 1]) { const n = [0, 0, s], i = B.v([-S / 2, 0, s * L / 2], n, [0, 0], mur, 8); B.v([S / 2, 0, s * L / 2], n, [S, 0], mur, 8); B.v([0, h, s * L / 2], n, [S / 2, h], mur, 8); s > 0 ? B.i.push(i, i + 1, i + 2) : B.i.push(i, i + 2, i + 1); }
  B.boite(0, h - .07, 0, .30, .17, b * 2 + .06, f, 3); return B.fin();
}
// toit à une pente, du haut (côté h) vers le bas ; cote : 0 z-, 1 x+, 2 z+, 3 x-
function appentis(B, x0, z0, x1, z1, y, c, mur, cote) {
  const w = cote % 2 ? z1 - z0 : x1 - x0, d = cote % 2 ? x1 - x0 : z1 - z0, h = d * .26, e = .30, g = c.map(v => v * .5); B.repere((x0 + x1) / 2, y, (z0 + z1) / 2, [Math.PI, Math.PI / 2, 0, -Math.PI / 2][cote]); const a = w / 2 + e, f = d / 2 + e, y0 = -.26 * e, y1 = h + .26 * .1;
  B.quad([-a, y0, f], [a, y0, f], [a, y1, -d / 2 - .1], [-a, y1, -d / 2 - .1], c, 2).quad([-a, y0 - .13, f], [a, y0 - .13, f], [a, y0, f], [-a, y0, f], g, 3).quad([a, y1 - .1, -d / 2 - .1], [-a, y1 - .1, -d / 2 - .1], [-a, y1, -d / 2 - .1], [a, y1, -d / 2 - .1], g, 3); B.quad([w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [-w / 2, h, -d / 2], [w / 2, h, -d / 2], mur, 8);
  for (const s of [-1, 1]) { const n = [s, 0, 0], i = B.v([s * w / 2, 0, d / 2], n, [0, 0], mur, 8); B.v([s * w / 2, 0, -d / 2], n, [d, 0], mur, 8); B.v([s * w / 2, h, -d / 2], n, [d, h], mur, 8); s > 0 ? B.i.push(i, i + 1, i + 2) : B.i.push(i, i + 2, i + 1); } return B.fin();
}
// une baie légère : la pièce éclairée derrière, un linteau, deux volets
function baie(B, x, y, z, w, h, ry, volet, g = 0) { const e = B.k * B.q; B.repere(x, y, z, ry).quad([-w / 2, 0, .015], [w / 2, 0, .015], [w / 2, h, .015], [-w / 2, h, .015], [w * e / 8, h * e / 8, (g + .5) / 10], 11); B.boite(0, h, .04, w + .34, .15, .16, BOIS, 1).boite(0, -.10, .06, w + .26, .10, .20, CALC2, 3); if (volet) for (const s of [-1, 1]) B.boite(s * (w * .75 + .05), 0, .05, w * .5, h, .06, volet, 3); return B.fin(); }
// une jarre en deux tours de main
const jarre = (B, x, y, z, s = 1, c = TERRE) => B.fut(x, y, z, .11 * s, .27 * s, .42 * s, c, 3, 7, false).fut(x, y + .42 * s, z, .27 * s, .07 * s, .34 * s, c, 3, 7, false);
// feuillage : touffes rondes
function touffe(B, x, y, z, r, c, n = 6) {
  B.graine(); const g = B.g, h = k => { const v = Math.sin(g * .137 + k * 12.99) * 43758.5; return v - Math.floor(v); }, b = B.p.length / 3, R_ = [[-.55, .72], [.02, 1], [.55, .74]]; let k = 0;
  B.v([x, y - r * .8, z], [0, -1, 0], [0, 0], c.map(v => v * .5), 3); for (const [e, w] of R_) for (let i = 0; i < n; i++) { const a = (i + (k % 2) * .5) / n * 6.283, q = r * (.80 + h(k++) * .42), t = (.62 + (e + 1) * .30) * (.82 + h(k + 40) * .36); B.v([x + Math.sin(a) * w * q, y + e * q, z + Math.cos(a) * w * q], [Math.sin(a) * w, e + .35, Math.cos(a) * w], [0, 0], c.map(v => v * t), 3); } B.v([x, y + r * .95, z], [0, 1, 0], [0, 0], c.map(v => v * 1.2), 3);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; B.i.push(b, b + 1 + j, b + 1 + i); for (let q = 0; q < 2; q++) { const o = b + 1 + q * n, u = o + n; B.i.push(o + i, o + j, u + i, o + j, u + j, u + i); } B.i.push(b + 1 + 2 * n + i, b + 1 + 2 * n + j, b + 1 + 3 * n); } return B;
}
function treille(B, x0, z0, x1, z1, y, A, fleur) { // poutres, pampres
  const w = x1 - x0, d = z1 - z0, n = Math.max(2, Math.round(w / .9)); for (const z of [z0 + .1, z1 - .1]) B.boite((x0 + x1) / 2, y, z, w + .3, .11, .11, BOIS, 1); for (let i = 0; i <= n; i++) B.boite(x0 + i * w / n, y + .10, (z0 + z1) / 2, .08, .08, d + .5, BOISC, 1);
  for (let i = 0; i < Math.min(9, w * d * .8); i++) touffe(B, mel(x0, x1, A()), y + .16 + A() * .1, mel(z0, z1, A()), .34 + A() * .22, FEUILLES[A() * 3 | 0]); if (fleur) for (let i = 0; i < 5; i++) touffe(B, mel(x0, x1, A()), y + .34 + A() * .1, mel(z0, z1, A()), .20 + A() * .12, fleur, 4);
}
function velum(B, x0, z0, x1, z1, ya, yb, c, sens) { // toile rayée, haute côté z0 et basse côté z1
  const n = Math.max(3, Math.round((x1 - x0) / .75)); void sens; for (let i = 0; i < n; i++) { const a = mel(x0, x1, i / n), b = mel(x0, x1, (i + 1) / n), k = i % 2 ? c : TOILE2, zm = (z0 + z1) / 2, ym = (ya + yb) / 2 - .12; B.quad([a, ym, zm], [b, ym, zm], [b, ya, z0], [a, ya, z0], k, 10).quad([a, yb, z1], [b, yb, z1], [b, ym, zm], [a, ym, zm], k, 10).quad([a, yb - .22, z1 + .02], [b, yb - .22, z1 + .02], [b, yb, z1], [a, yb, z1], k, 10); }
}
// ce qui vit sur une terrasse
function terrasse(B, V, A, accent) {
  const { x0, z0, x1, z1 } = V, y = V.y1, c = V.c, t = .20, p = .55 + A() * .15; B.boite((x0 + x1) / 2, y - .02, (z0 + z1) / 2, x1 - x0 - .1, .07, z1 - z0 - .1, SOLS[A() * 4 | 0], 7); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; for (const s of [-1, 1]) { B.boite(cx, y - .02, cz + s * (d / 2 - t / 2), w, p, t, c, 8); B.boite(cx + s * (w / 2 - t / 2), y - .02, cz, t, p, d - t * 2, c, 8); }
  const X0 = x0 + .4, X1 = x1 - .4, Z0 = z0 + .4, Z1 = z1 - .4, W = X1 - X0, D = Z1 - Z0, k = A(); if (W < 1.2 || D < 1.2) return;
  if (k < .30) { const a = Math.min(W, 3.0), b = Math.min(D, 2.4); for (const u of [0, 1]) for (const v of [0, 1]) B.boite(X0 + .08 + u * (a - .16), y, Z0 + .08 + v * (b - .16), .10, 1.9, .10, BOIS, 1); treille(B, X0, Z0, X0 + a, Z0 + b, y + 1.9, A, A() < .5 ? ROSES[A() * 3 | 0] : null); }
  else if (k < .55) { const a = Math.min(W, 3.4), b = Math.min(D, 2.2), q = TISSUS[A() * 6 | 0]; for (const u of [0, 1]) { B.boite(X0 + .05 + u * (a - .1), y, Z0, .09, 2.15, .09, BOIS, 1).boite(X0 + .05 + u * (a - .1), y, Z0 + b, .09, 1.7, .09, BOIS, 1); } velum(B, X0, Z0, X0 + a, Z0 + b, y + 2.15, y + 1.7, q); }
  else if (k < .78) { for (const u of [X0 + .1, X1 - .1]) B.boite(u, y, cz, .08, 1.65, .08, BOIS, 1); B.boite(cx, y + 1.6, cz, W - .2, .03, .03, BOISC, 1); const n = Math.max(2, W / 1.0 | 0); for (let i = 0; i < n; i++) { const u = X0 + .3 + (i + .5) * (W - .6) / n, h = .7 + A() * .45, q = TISSUS[A() * 6 | 0], l = .36; B.quad([u - l, y + 1.6 - h, cz + .03], [u + l, y + 1.6 - h, cz + .03], [u + l, y + 1.61, cz + .03], [u - l, y + 1.61, cz + .03], q, 10).quad([u + l, y + 1.6 - h, cz - .03], [u - l, y + 1.6 - h, cz - .03], [u - l, y + 1.61, cz - .03], [u + l, y + 1.61, cz - .03], q, 10); } }
  else if (W > 2.6 && D > 2.6) { const a = 1.5, b = 1.7; bloc(B, X0 - .2, Z0 - .2, X0 + a, Z0 + b, y, y + 1.9, c); appentis(B, X0 - .2, Z0 - .2, X0 + a, Z0 + b, y + 1.9, TUILES[A() * 4 | 0], c, 2); B.boite(X0 + a * .45, y + .05, Z0 + b + .02, .7, 1.45, .06, BOIS, 1); }
  const m = 1 + (A() * 3 | 0); for (let i = 0; i < m; i++) jarre(B, X1 - .3 - i * .42, y + .04, Z1 - .3 - A() * .3, .72 + A() * .3, A() < .6 ? TERRE : OCRE); void accent;
}
const escalier = (B, x, z, dir, h, l, c) => { const n = Math.round(h / .34); for (let i = 0; i < n; i++) B.boite(x + dir * (i + .5) * l / n, 0, z, l / n, (i + 1) * h / n, .95, c, 8); };

/* ---------- un pâté de maisons ---------- */
// W le long de la rue, D en profondeur, façade vers +z ; rend l'ouvrage et ses arbres
export function ilot(W, D, graine, o = {}) {
  let g = (graine * 7919 + 13) % 2147483647 || 7; const A = () => (g = (g * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) A(); const B = new Bati(), accent = o.accent || BLEU, arbres = []; B.g = 1 + (graine * 131) % 99991; const pick = L => L[A() * L.length | 0];
  // 1. les parcelles
  const L = [], coupe = (x0, z0, x1, z1) => { const w = x1 - x0, d = z1 - z0, m = 3.7; if (Math.max(w, d) > 7.2 + A() * 1.4 && Math.max(w, d) > m * 2) { const t = .5 + (A() - .5) * .26; if (w > d) { const x = borne(mel(x0, x1, t), x0 + m, x1 - m); coupe(x0, z0, x, z1); coupe(x, z0, x1, z1); } else { const z = borne(mel(z0, z1, t), z0 + m, z1 - m); coupe(x0, z0, x1, z); coupe(x0, z, x1, z1); } } else L.push({ x0, z0, x1, z1, s: w * d }); }, borne = (v, a, b) => Math.max(a, Math.min(b, v)); coupe(-W / 2, -D / 2, W / 2, D / 2);
  if (L.length > 2) { const C = [...L].sort((a, b) => (a.s + Math.abs(a.x0 + a.x1) * .6 - (a.z1 > D / 2 - .1 ? 0 : 6)) - (b.s + Math.abs(b.x0 + b.x1) * .6 - (b.z1 > D / 2 - .1 ? 0 : 6))); C[0].cour = true; if (L.length > 6) C[1].cour = true; }
  // 2. les volumes
  const V = [], T = .10; for (const l of L) { if (l.cour) continue; const r = () => A() < .5 ? 0 : A() * .45, x0 = l.x0 + (l.x0 < -W / 2 + .1 ? r() : 0), x1 = l.x1 - (l.x1 > W / 2 - .1 ? r() : 0), z0 = l.z0 + (l.z0 < -D / 2 + .1 ? r() : 0), z1 = l.z1 - (l.z1 > D / 2 - .1 ? r() : 0), c = pick(MURS), h1 = 2.75 + A() * .55, k = A(), w = x1 - x0, d = z1 - z0, tu = pick(TUILES), q = { c, tu };
    if (k < (o.bas ? .55 : .26)) V.push({ ...q, x0, z0, x1, z1, y0: T, y1: T + h1, toit: A() < .62 ? 'tuile' : 'terrasse', sol: 1 });
    else if (k < .58) V.push({ ...q, x0, z0, x1, z1, y0: T, y1: T + h1 + 2.35 + A() * .4, toit: A() < .72 ? 'tuile' : 'terrasse', sol: 1 });
    else { const t = .52 + A() * .16, s = w > d ? (A() < .5 ? 1 : 3) : (A() < .5 ? 0 : 2), y1 = T + h1, y2 = y1 + 2.45 + A() * .4 + (k > .92 ? 2.3 : 0), U = s === 0 ? [x0, z0, x1, mel(z0, z1, t)] : s === 2 ? [x0, mel(z1, z0, t), x1, z1] : s === 1 ? [mel(x1, x0, t), z0, x1, z1] : [x0, z0, mel(x0, x1, t), z1], R = s === 0 ? [x0, U[3], x1, z1] : s === 2 ? [x0, z0, x1, U[1]] : s === 1 ? [x0, z0, U[0], z1] : [U[2], z0, x1, z1];
      V.push({ ...q, x0, z0, x1, z1, y0: T, y1, toit: null, sol: 1, terr: R }); V.push({ ...q, c: A() < .3 ? pick(MURS) : c, x0: U[0], z0: U[1], x1: U[2], z1: U[3], y0: y1, y1: y2, toit: k > .92 || A() < .6 ? 'tuile' : 'terrasse', haut: 1 }); } }
  // 3. le trottoir et les murs
  B.boite(0, -1.3, 0, W + .7, 1.3 + T, D + .7, [.70, .62, .48], 7); const dans = (x, y, z) => V.some(v => x > v.x0 - .02 && x < v.x1 + .02 && z > v.z0 - .02 && z < v.z1 + .02 && y > v.y0 - .1 && y < v.y1 + .3); let fleurie = 0;
  for (const v of V) { const volet = A() < .55 ? accent : A() < .6 ? [.20, .30, .24] : BOISC; bloc(B, v.x0, v.z0, v.x1, v.z1, v.y0, v.y1, v.c); if (v.sol) { const s = A() < .45 ? accent.map(q => q * 1.1 + .02) : A() < .6 ? [.55, .36, .22] : v.c.map(q => q * .72); B.boite((v.x0 + v.x1) / 2, v.y0 - .05, (v.z0 + v.z1) / 2, v.x1 - v.x0 + .07, .55 + A() * .25, v.z1 - v.z0 + .07, s, 8); }
    if (v.toit === 'tuile') tuiles(B, v.x0, v.z0, v.x1, v.z1, v.y1, v.tu, v.c, undefined, .21 + A() * .07); else if (v.toit === 'terrasse') terrasse(B, v, A, accent); else if (v.terr) { const [x0, z0, x1, z1] = v.terr; terrasse(B, { ...v, x0, z0, x1, z1 }, A, accent); }
    // 4. les ouvertures : partout où le mur donne sur la rue, sur la cour ou par-dessus le voisin
    let porte = v.sol ? 1 : 0; const etages = v.sol ? (v.y1 - v.y0 > 4.4 ? [1.15, v.y1 - v.y0 - 1.75] : [1.15]) : v.y1 - v.y0 > 4 ? [.85, 3.1] : [.85]; for (const cote of [2, 1, 3, 0]) { const hz = cote % 2 === 0, l = hz ? v.x1 - v.x0 : v.z1 - v.z0, n = Math.max(1, Math.floor(l / 2.15)), ry = [Math.PI, Math.PI / 2, 0, -Math.PI / 2][cote], po = (i, q) => { const t = (i + .5) / n, u = hz ? mel(v.x0, v.x1, t) : cote === 1 ? v.x1 + q : v.x0 - q, w = hz ? cote === 2 ? v.z1 + q : v.z0 - q : mel(v.z0, v.z1, t); return [u, w]; };
      for (const [e, dy] of etages.entries()) for (let i = 0; i < n; i++) { const y = v.y0 + dy, [ox, oz] = po(i, .5); if (dans(ox, y, oz) || dans(ox, y + 1.1, oz)) continue; const [x, z] = po(i, .0), bord = Math.abs(ox) > W / 2 - .7 || Math.abs(oz) > D / 2 - .7; if (porte && !e && A() < .6 + (cote === 2 ? .3 : 0)) { porte = 0; baie(B, x, v.y0, z, .95, 1.95, ry, null, 1); B.repere(x, v.y0, z, ry); B.boite(0, 0, .04, .92, 1.92, .05, A() < .5 ? accent : BOIS, 1).boite(0, -.02, .32, 1.35, .14, .62, CALC2, 3); if (bord && A() < .45) { const q = pick(TISSUS); velum(B, -1.05, .05, 1.05, 1.35, 2.55, 2.12, q); } else if (A() < .5) jarre(B, .85, 0, .35, .8 + A() * .3, A() < .5 ? TERRE : OCRE); B.fin(); continue; }
        if (A() < .20) continue; const b = .72 + A() * .20, h = e || v.haut ? 1.05 : .90; baie(B, x, y, z, b, h, ry, A() < .72 ? volet : null); if ((e || v.haut) && A() < .16) { B.repere(x, y - .22, z, ry).boite(0, 0, .30, 1.7, .10, .62, BOIS, 1).boite(0, .1, .58, 1.7, .55, .06, BOISC, 1).fin(); } } }
    // une cascade de fleurs roses à l'angle d'une maison
    if (v.sol && !fleurie && A() < .5) { fleurie = 1; const s = A() < .5 ? -1 : 1, x = s > 0 ? v.x1 : v.x0, z = v.z1 + .12, q = pick(ROSES); for (let i = 0; i < 11; i++) { const y = .3 + i * .24; touffe(B, x - s * (.15 + A() * (.4 + i * .10)), v.y0 + y, z + A() * .15, .22 + A() * .14, i % 3 ? q : FEUILLES[i % 2]); } } }
  // 5. les cours : un mur, une porte, un arbre, de la vie
  for (const l of L) if (l.cour) { const { x0, z0, x1, z1 } = l, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = pick(MURS), h = 1.9 + A() * .4; B.boite(cx, T - .02, cz, x1 - x0, .06, z1 - z0, pick(SOLS), 7); const mur = (a, b, u, v) => { const lx = Math.abs(u - a), lz = Math.abs(v - b); B.boite((a + u) / 2, T, (b + v) / 2, lx || .30, h, lz || .30, c, 8).boite((a + u) / 2, T + h, (b + v) / 2, (lx || .30) + .16, .12, (lz || .30) + .16, pick(TUILES), 3); };
    let ouvert = false; if (z1 > D / 2 - .1) { ouvert = true; mur(x0, z1 - .2, cx - .7, z1 - .2); mur(cx + .7, z1 - .2, x1, z1 - .2); for (const s of [-1, 1]) B.boite(cx + s * .72, T, z1 - .2, .24, h + .35, .42, CALC2, 3); B.boite(cx, T + h + .3, z1 - .2, 1.8, .16, .5, pick(TUILES), 3).boite(cx - .45, T, z1 - .55, .06, 1.8, .8, accent, 1); } if (z0 < -D / 2 + .1) mur(x0, z0 + .2, x1, z0 + .2); if (x0 < -W / 2 + .1) { if (ouvert || z0 < -D / 2 + .1) mur(x0 + .2, z0, x0 + .2, z1); else { mur(x0 + .2, z0, x0 + .2, cz - .7); mur(x0 + .2, cz + .7, x0 + .2, z1); } } if (x1 > W / 2 - .1) mur(x1 - .2, z0, x1 - .2, z1);
    const k = A(); if (Math.min(x1 - x0, z1 - z0) > 3.2) { if (k < .62) arbres.push([mel(x0, x1, .36 + A() * .1), mel(z0, z1, .4), A() < .7 ? 'olivier' + (1 + (A() * 2 | 0)) : 'cypres' + (1 + (A() * 2 | 0)), A()]); else { const a = Math.min(2.8, x1 - x0 - 1), b = Math.min(2.4, z1 - z0 - 1); for (const u of [0, 1]) for (const v of [0, 1]) B.boite(x0 + .5 + u * a, T, z0 + .5 + v * b, .11, 2.2, .11, BOIS, 1); treille(B, x0 + .5, z0 + .5, x0 + .5 + a, z0 + .5 + b, T + 2.2, A, pick(ROSES)); } }
    B.fut(mel(x0, x1, .74), T, mel(z0, z1, .30), .55, .52, .62, CALC2, 7, 10).fut(mel(x0, x1, .74), T + .55, mel(z0, z1, .30), .40, .40, .09, [.03, .10, .12], 5, 10); for (let i = 0; i < 3; i++) jarre(B, mel(x0, x1, .8) - i * .45, T, mel(z0, z1, .72) + A() * .3, .8 + A() * .3, i % 2 ? OCRE : TERRE); }
  return { B, arbres };
}

/* ---------- petites choses de la rue ---------- */
export function echoppe(graine, o = {}) { // un étal : toile rayée, tréteaux, jarres, paniers
  let g = (graine * 6121 + 7) % 2147483647 || 7; const A = () => (g = (g * 16807) % 2147483647) / 2147483647; A(); A(); const B = new Bati(), w = 3.0 + A() * .8, d = 2.0, q = TISSUS[A() * 4 | 0]; for (const u of [-1, 1]) B.boite(u * w / 2, -.4, -d / 2, .11, 2.95, .11, BOIS, 1).boite(u * w / 2, -.4, d / 2, .11, 2.4, .11, BOIS, 1); velum(B, -w / 2 - .15, -d / 2 - .1, w / 2 + .15, d / 2 + .35, 2.55, 1.95, q); B.boite(0, .72, .35, w - .3, .09, 1.0, BOISC, 1); for (const u of [-1, 1]) B.boite(u * (w / 2 - .4), -.2, .35, .12, .92, .8, BOIS, 1);
  for (let i = 0; i < 6; i++) { const x = -w / 2 + .45 + i * (w - .9) / 5, k = A(); if (k < .4) jarre(B, x, .81, .30 + A() * .3, .52, A() < .5 ? TERRE : OCRE); else B.fut(x, .81, .35, .22, .28, .16, BOISC, 1, 8, false).fut(x, .90, .35, .25, .08, .16, [[.62, .14, .08], [.70, .46, .12], [.30, .40, .12], [.80, .70, .50]][A() * 4 | 0], 3, 8); } for (let i = 0; i < 3; i++) jarre(B, -w / 2 + .3 + i * .5, -.05, -.6, 1.0 + A() * .3, i % 2 ? OCRE : TERRE); B.boite(w / 2 - .5, -.05, -.6, .7, .5, .6, BOIS, 1).boite(w / 2 - .45, .45, -.6, .5, .35, .5, BOISC, 1); void o; return { B, arbres: [] };
}
export function placette(graine) { // un arbre, un banc rond, une vasque
  const B = new Bati(); B.fut(0, -.6, 0, 1.95, 1.9, .98, CALC2, 7, 18, false).fut(0, .38, 0, 2.0, 2.0, .10, [.78, .68, .50], 7, 18).fut(0, .50, 0, 1.55, 1.50, .07, [.20, .14, .08], 3, 14); return { B, arbres: [[0, 0, graine % 3 ? 'olivier1' : 'pin1', .5]] };
}

/* ---------- le palais, coeur de la cité ---------- */
// façade vers +z : grand salon à fronton, deux ailes de tuiles, cour à colonnes
export function palais(accent = BLEU, vif = ROUGE) {
  const B = new Bati(), mur = [1.14, .96, .66], tu = [.60, .27, .15], ailes = [1.08, .86, .53]; const A = (() => { let g = 4243; return () => (g = (g * 16807) % 2147483647) / 2147483647; })();
  B.boite(0, -2.0, 0, 27.0, 2.5, 18.4, [.76, .68, .53], 7).boite(0, .5, -.4, 25.6, .55, 16.4, [.80, .72, .57], 7); const y = 1.05; for (let i = 0; i < 4; i++) B.boite(0, -.9 + i * .36, 9.9 - i * .42, 9.6 - i * .5, .62, 1.0, CALC2, 7);
  // le salon du trône
  bloc(B, -5.4, -8.0, 5.4, 3.0, y, y + 6.4, mur, 8, .12); B.boite(0, y, -2.5, 11.0, 1.0, 11.2, accent, 8).boite(0, y + 5.7, -2.5, 11.1, .22, 11.3, OR, 3).boite(0, y + 5.0, -2.5, 11.0, .62, 11.2, vif, 3); for (let i = 0; i < 11; i++) for (const s of [-1, 1]) B.boite(s * 5.53, y + 5.1, -7.6 + i * 1.02, .06, .40, .52, i % 2 ? accent : [.95, .88, .72], 3);
  tuiles(B, -5.7, -8.3, 5.7, 6.6, y + 6.75, tu, [1.0, .93, .78], false, .22); B.boite(0, y + 6.4, -.85, 12.0, .36, 15.4, [.92, .87, .76], 3);
  for (let i = 0; i < 6; i++) colonne(B, -4.9 + i * 1.96, y + .05, 6.1, .34, 6.35, 'rouge'); B.boite(0, y - .02, 4.9, 11.2, .12, 3.9, [.88, .82, .70], 7); B.boite(0, y, 3.04, 2.3, 4.0, .16, OR, 3).boite(0, y, 3.10, 1.9, 3.7, .10, BOIS, 1); for (const s of [-1, 1]) { B.boite(s * .5, y + .3, 3.17, .7, 1.3, .06, OR, 3).boite(s * .5, y + 1.9, 3.17, .7, 1.3, .06, OR, 3); baie(B, s * 3.4, y + 1.3, 3.02, 1.1, 2.0, 0, accent, 2); }
  { const Y = y + 6.75, h = 11.4 * .22; B.repere(0, Y + h * .40, 6.62, 0, Math.PI / 2).fut(0, 0, 0, .80, .80, .10, OR, 3, 18).fut(0, .10, 0, .52, .30, .12, accent, 3, 14).fin(); for (const s of [-1, 1]) B.fut(s * 5.9, Y - .1, 6.7, .16, .34, .5, OR, 3, 8).fut(s * 5.9, Y + .4, 6.7, .34, .04, .5, OR, 3, 8); B.fut(0, Y + h + .02, 6.6, .24, .50, .6, OR, 3, 8).fut(0, Y + h + .62, 6.6, .50, .04, .7, OR, 3, 8); }
  // les deux ailes, à étage, et leur galerie
  for (const s of [-1, 1]) { const x0 = s > 0 ? 6.6 : -12.4, x1 = x0 + 5.8; bloc(B, x0, -7.6, x1, 5.2, y, y + 4.3, ailes, 8, .12); B.boite((x0 + x1) / 2, y, -1.2, 5.88, .85, 12.88, vif.map(v => v * 1.2 + .03), 8).boite((x0 + x1) / 2, y + 3.9, -1.2, 5.95, .18, 12.95, [.95, .88, .72], 3); tuiles(B, x0, -7.6, x1, 5.2, y + 4.3, tu, ailes, false, .24);
    for (let i = 0; i < 5; i++) baie(B, s > 0 ? x1 : x0, y + 1.5, -6.3 + i * 2.5, .95, 1.25, s * Math.PI / 2, i % 2 ? accent : null); for (const u of [-1.4, 1.4]) baie(B, (x0 + x1) / 2 + u, y + 1.5, 5.2, .95, 1.25, 0, accent); for (const u of [-1.4, 1.4]) baie(B, (x0 + x1) / 2 + u, y + 1.5, -7.6, .95, 1.25, Math.PI, accent);
    // belvédère à l'arrière de chaque aile
    bloc(B, x0 + .5, -7.2, x1 - .5, -2.8, y + 4.3, y + 8.0, mur, 8, .12); tuiles(B, x0 + .5, -7.2, x1 - .5, -2.8, y + 8.0, tu, mur, true, .24); for (const u of [-1.1, 1.1]) baie(B, (x0 + x1) / 2 + u, y + 5.6, -2.8, .85, 1.35, 0, vif); for (const u of [-1.1, 1.1]) baie(B, s > 0 ? x1 - .5 : x0 + .5, y + 5.6, -5 + u, .85, 1.35, s * Math.PI / 2, null);
    // bannières, vasques de feu, lauriers
    for (const u of [0]) { B.boite((x0 + x1) / 2 + u, y + 3.75, 5.42, 1.5, .10, .10, BOIS, 1); B.quad([(x0 + x1) / 2 - .62, y + .8, 5.45], [(x0 + x1) / 2 + .62, y + .8, 5.45], [(x0 + x1) / 2 + .62, y + 3.75, 5.45], [(x0 + x1) / 2 - .62, y + 3.75, 5.45], accent, 10); B.fut((x0 + x1) / 2, y + 2.4, 5.46, .001, .001, .001, OR, 3, 3); B.repere((x0 + x1) / 2, y + 2.5, 5.47, 0, Math.PI / 2).fut(0, 0, 0, .36, .36, .03, OR, 3, 14).fin(); }
    B.fut(s * 6.0, -.4, 9.3, .75, .60, 1.5, [.84, .77, .63], 7, 10).fut(s * 6.0, 1.1, 9.3, .28, .66, .55, [.62, .37, .13], 3, 12).fut(s * 6.0, 1.52, 9.3, .50, .10, .60, [1, .30, .04], 4, 8); for (const [u, w] of [[8.2, 7.4], [10.8, 7.4], [12.9, 7.4]]) { B.fut(s * u, .4, w, .34, .50, .62, TERRE, 3, 9); touffe(B, s * u, 1.55, w, .58, FEUILLES[0]); touffe(B, s * u, 2.15, w, .36, FEUILLES[1]); } }
  // jardin suspendu à l'arrière
  for (let i = 0; i < 7; i++) touffe(B, -9 + i * 3, 1.0, -8.6, .55 + A() * .2, i % 3 ? FEUILLES[i % 3] : ROSES[1]); return B;
}
