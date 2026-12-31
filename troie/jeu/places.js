// Les places : on entoure une zone du doigt, et tout ce qu'elle contient se pave d'un seul tenant.
import { sol, bloque, BX, BZ, TROIE } from './monde.js';
import { pointLibre } from './bataille.js';

export const PAN = 8; // côté d'un pan de place, en mètres
const borne = (v, a, b) => v < a ? a : v > b ? b : v;
export const dedans = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
// distance signée au contour : négative dedans
export const contour = (P, x, z) => { let m = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i], u = b[0] - a[0], v = b[1] - a[1], t = borne(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1), 0, 1), d = (a[0] + u * t - x) ** 2 + (a[1] + v * t - z) ** 2; if (d < m) m = d; } return dedans(P, x, z) ? -Math.sqrt(m) : Math.sqrt(m); };
const boucle = (P, tours) => { for (let k = 0; k < tours; k++) P = P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return [p[0] * .5 + (a[0] + b[0]) * .25, p[1] * .5 + (a[1] + b[1]) * .25]; }); return P; };
// un contour régulier : un point tous les trois mètres environ, sans boucle inutile
export function cerner(L, tours = 3) {
  if (L.length < 3) return []; let P = L.map(p => [...p]); const n = P.length; if (Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < .5) P.pop(); if (P.length < 3) return [];
  const cum = [0]; for (let i = 1; i <= P.length; i++) { const a = P[i - 1], b = P[i % P.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const tot = cum.at(-1); if (tot < 16) return []; const k = Math.max(8, Math.min(90, Math.round(tot / 3))), Q = [];
  for (let q = 0, i = 0; q < k; q++) { const d = tot * q / k; while (i < P.length - 1 && cum[i + 1] < d) i++; const a = P[i], b = P[(i + 1) % P.length], t = (d - cum[i]) / (cum[i + 1] - cum[i] || 1); Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return boucle(Q, tours).map(p => p.map(v => Math.round(v * 100) / 100));
}
export const aire = P => { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return Math.abs(s) / 2; };

export const Places = {
  // les pans d'une place ne dépendent que de son contour : une partie sauvegardée retrouve les mêmes
  pansDe(P) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const L = [], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, D = [];
    for (let z = Math.floor(z0 / PAN) * PAN; z < z1; z += PAN) for (let x = Math.floor(x0 / PAN) * PAN; x < x1; x += PAN) { let n = 0, sx = 0, sz = 0; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const u = x + (i + .5) * PAN / 5, v = z + (j + .5) * PAN / 5; if (dedans(P, u, v)) { n++; sx += u; sz += v; } } if (n) L.push({ x0: x, z0: z, x: sx / n, z: sz / n, n }); }
    L.sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)); return L;
  },
  // ce pan reste-t-il à paver ? 0 : non, 1 : oui
  panLibre(P, q) {
    if (Math.abs(q.x) > BX || q.z < -BZ + 4 || Math.hypot(q.x - TROIE.x, q.z - TROIE.z) < TROIE.r + (this.grec ? 14 : 2)) return 0; for (const m of [...this.M.mines, ...this.M.carrieres, ...this.moulins]) if (Math.hypot(m.x - q.x, m.z - q.z) < 7) return 0;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const u = q.x0 + (i + .5) * PAN / 5, v = q.z0 + (j + .5) * PAN / 5; if (dedans(P, u, v) && this.M.pavable(u, v)) return 1; } return 0;
  },
  prixPlace(P) { return this.pansDe(P).reduce((n, q) => n + this.panLibre(P, q), 0); },
  bloquePlace(P) { if (P.length < 3 || aire(P) < 24) return 'Entoure une zone plus grande'; const n = this.pansDe(P).length; return n > 110 ? 'Zone trop grande : fais-la en deux fois' : this.prixPlace(P) ? '' : 'Tout est déjà pavé ici'; },
  // tout le coeur de la cité : l'espace entre les bâtiments, refermé d'un seul contour, à la mesure des réserves de pierre
  coeur(pierre, prix) {
    const c = this.batis.find(b => b.camp && b.genre === 'citerne' && b.pret), [dx, dz] = this.devant(17), ox = c ? (c.x + dx) / 2 : dx, oz = c ? (c.z + dz) / 2 : dz, B = this.batis.filter(b => b.camp && b.pret && !b.mort && !b.trace && !b.tourDe && !['captage', 'dessalement', 'avantposte', 'mine'].includes(b.genre)).map(b => [b.x, b.z, b.genre === 'donjon' ? 14 : b.r]);
    for (const R of [70, 60, 52, 45, 38, 32, 26, 21, 16]) { const P = this.enclore(B.filter(b => Math.hypot(b[0] - ox, b[1] - oz) < R).concat([[dx, dz, 5]]), dx, dz); if (P.length < 3) continue; const n = this.prixPlace(P); if (!n) return []; if (n * prix <= pierre || R === 16) return P; } return [];
  },
  enclore(B, sx, sz) {
    if (!B.length) return []; const E = 2, x0 = Math.min(...B.map(b => b[0] - b[2])) - 20, x1 = Math.max(...B.map(b => b[0] + b[2])) + 20, z0 = Math.min(...B.map(b => b[1] - b[2])) - 20, z1 = Math.max(...B.map(b => b[1] + b[2])) + 20, W = Math.ceil((x1 - x0) / E), H = Math.ceil((z1 - z0) / E), F = new Float32Array(W * H), X = i => x0 + (i + .5) * E, Z = j => z0 + (j + .5) * E, G = 7.5;
    // on gonfle les bâtiments, puis on dégonfle : les vides étroits se referment, les bords restent près des murs
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let m = 1e9; for (const [x, z, r] of B) m = Math.min(m, Math.hypot(X(i) - x, Z(j) - z) - r); F[j * W + i] = m; } const plein = o => F[o] < G + 1.6, D = new Float32Array(W * H).fill(1e3); for (let o = 0; o < W * H; o++) if (!plein(o)) D[o] = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = j * W + i; if (!D[o]) continue; let m = 1e3; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= H || !D[v * W + u]) m = Math.min(m, Math.hypot(a, b) * E); } F[o] = m; } const V = new Uint8Array(W * H); for (let o = 0; o < W * H; o++) V[o] = D[o] && F[o] > G && sol(X(o % W), Z(o / W | 0)) > .5 ? 1 : 0;
    const s = borne(Math.floor((sz - z0) / E), 1, H - 2) * W + borne(Math.floor((sx - x0) / E), 1, W - 2); if (!V[s]) return []; const pile = [s]; V[s] = 2; while (pile.length) { const o = pile.pop(), i = o % W, j = o / W | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= H) continue; const q = v * W + u; if (V[q] === 1) { V[q] = 2; pile.push(q); } } }
    const S = new Map(), en = (i, j) => i >= 0 && j >= 0 && i < W && j < H && V[j * W + i] === 2, met = (a, b) => { const k = a.join(); (S.get(k) || S.set(k, []).get(k)).push(b); }; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (en(i, j)) { if (!en(i, j - 1)) met([i, j], [i + 1, j]); if (!en(i + 1, j)) met([i + 1, j], [i + 1, j + 1]); if (!en(i, j + 1)) met([i + 1, j + 1], [i, j + 1]); if (!en(i - 1, j)) met([i, j + 1], [i, j]); }
    let best = []; while (S.size) { const k0 = S.keys().next().value; let k = k0; const L = []; do { const N = S.get(k); if (!N) break; const p = N.pop(); if (!N.length) S.delete(k); L.push(p); k = p.join(); } while (k !== k0); if (L.length > best.length) best = L; } return cerner(best.map(([i, j]) => [x0 + i * E, z0 + j * E]), 8);
  },
  placeDePan(q) { const [x, z] = bloque(q.x, q.z) ? pointLibre(q.x, q.z) : [q.x, q.z]; return Math.hypot(x - q.x, z - q.z) < PAN * 1.5 ? [x, z] : [q.x, q.z]; },
};
