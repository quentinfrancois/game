// Les bâtiments qui s'écroulent : ce fichier tourne à part du jeu, sur son propre fil, pour ne jamais le ralentir.
// 1. il découpe la vraie forme du bâtiment en blocs ; 2. un moteur physique (Rapier) les fait tomber, rebondir et s'empiler.
import RAPIER from '../lib/rapier.mjs?v=0.21.0';

const pret = RAPIER.init(), T = new Map(), G = -13; let graine = 7;
const R = () => (graine = graine * 16807 % 2147483647) / 2147483647, bas = (v, a, b) => Math.max(a, Math.min(b, v));
// par matière : épaisseur des morceaux, poids, matière et couleur de la cassure
const MAT = k => k === 10 ? [.03, .12, 10, null] : k === 1 ? [.12, .7, 1, [.40, .28, .16]] : k === 2 || k === 6 ? [.14, 1.3, 3, [.40, .20, .11]] : k === 3 ? [.24, 2.1, 0, [.66, .60, .48]] : k === 0 || k === 7 || k === 8 || k === 9 ? [.36, 2.2, 0, [.60, .50, .37]] : [0, 1, 3, null];

/* ---------- découper ---------- */
function couper({ P, N, U, C, M, I, n: vise, sol, pans }) {
  const nt = I.length / 3, A = new Float32Array(nt); let aire = 0; const cen = new Float32Array(nt * 3), ray = new Float32Array(nt), haut = new Float32Array(nt);
  for (let t = 0; t < nt; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], s = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx), wx = vx - ux, wy = vy - uy, wz = vz - uz, l = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(wx, wy, wz));
    A[t] = s / 2; aire += s / 2; haut[t] = l ? s / l : 0; for (let k = 0; k < 3; k++) cen[t * 3 + k] = (P[a + k] + P[b + k] + P[c + k]) / 3; for (const q of [a, b, c]) ray[t] = Math.max(ray[t], Math.hypot(P[q] - cen[t * 3], P[q + 1] - cen[t * 3 + 1], P[q + 2] - cen[t * 3 + 2]));
  }
  // le dallage ne vole pas : il reste au sol, d'un seul tenant
  const plat = new Uint8Array(nt); for (let t = 0; t < nt; t++) { let h = -9; for (let k = 0; k < 3; k++) { const a = I[t * 3 + k] * 3; h = Math.max(h, P[a + 1] - alt(sol, P[a], P[a + 2])); } if (h < .62) { plat[t] = 1; aire -= A[t]; } }
  const nb = bas(Math.round(aire / 3.6), 22, vise), cum = new Float32Array(nt); { let s = 0; for (let t = 0; t < nt; t++) cum[t] = s += plat[t] ? 0 : Math.min(A[t], 40); }
  const tirer = () => { const v = R() * cum[nt - 1]; let a = 0, z = nt - 1; while (a < z) { const m = a + z >> 1; cum[m] < v ? a = m + 1 : z = m; } let p = R(), q = R(); if (p + q > 1) { p = 1 - p; q = 1 - q; } const i = I[a * 3] * 3, j = I[a * 3 + 1] * 3, k = I[a * 3 + 2] * 3; return [0, 1, 2].map(e => P[i + e] + (P[j + e] - P[i + e]) * p + (P[k + e] - P[i + e]) * q); };
  // des germes bien répartis sur les murs et les toits : chaque bloc prend ce qui est le plus près de son germe
  const S = []; for (let i = 0; i < nb; i++) { let q, d = -1; for (let k = 0; k < 7; k++) { const c = tirer(); let m = 1e9; for (const o of S) m = Math.min(m, (o[0] - c[0]) ** 2 + ((o[1] - c[1]) * 1.25) ** 2 + (o[2] - c[2]) ** 2); if (m > d) { d = m; q = c; } } S.push(q); }
  const sp = [], sn = [], su = [], sc = [], sm = [], sb = [], id = [], morceaux = S.map(() => ({ pts: [], poids: 0, aire: 0, bords: new Map(), faces: new Map() })); morceaux.push({ pts: [], poids: 0, aire: 0, bords: new Map(), faces: new Map(), dalle: true });
  const som = (p, n, u, c, m, b) => { sp.push(p[0], p[1], p[2]); sn.push(n[0], n[1], n[2]); su.push(u[0], u[1]); sc.push(c[0], c[1], c[2]); sm.push(m); sb.push(b); return sm.length - 1; }, lire = v => ({ p: [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], n: [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], u: [U[v * 2], U[v * 2 + 1]], c: [C[v * 3], C[v * 3 + 1], C[v * 3 + 2]], m: M[v] });
  const mel = (a, b, t) => { const f = (x, y) => x.map((v, i) => v + (y[i] - v) * t); return { p: f(a.p, b.p), n: f(a.n, b.n), u: f(a.u, b.u), c: f(a.c, b.c), m: a.m }; };
  // coupe un polygone par le plan à mi-chemin de deux germes
  const trancher = (L, s, o) => { const nx = o[0] - s[0], ny = o[1] - s[1], nz = o[2] - s[2], k = (o[0] ** 2 - s[0] ** 2 + o[1] ** 2 - s[1] ** 2 + o[2] ** 2 - s[2] ** 2) / 2, D = L.map(v => v.p[0] * nx + v.p[1] * ny + v.p[2] * nz - k); if (D.every(d => d <= 1e-7)) return L; if (D.every(d => d >= -1e-7)) return null; const Q = []; for (let i = 0; i < L.length; i++) { const j = (i + 1) % L.length, a = D[i], b = D[j]; if (a <= 0) { Q.push(L[i]); if (b > 0 && a < 0) Q.push(mel(L[i], L[j], a / (a - b))); } else if (b < 0) Q.push(mel(L[i], L[j], a / (a - b))); } return Q.length > 2 ? Q : null; };
  // les grandes faces reçoivent une épaisseur ; un mur de moins de trois mètres est plein : ses deux faces se rejoignent au milieu
  const gros = []; for (let t = 0; t < nt; t++) if (haut[t] > .42 && !plat[t]) gros.push(t); const ep = new Float32Array(nt);
  for (const t of gros) {
    const v = I[t * 3], [e] = MAT(Math.floor(M[v] + .5)); if (!e) continue; const nx = -N[v * 3], ny = -N[v * 3 + 1], nz = -N[v * 3 + 2], ox = cen[t * 3], oy = cen[t * 3 + 1], oz = cen[t * 3 + 2]; let d = Math.max(e * 2.1, 3.2), plein = false;
    for (const q of gros) { if (q === t) continue; const a = I[q * 3] * 3, b = I[q * 3 + 1] * 3, c = I[q * 3 + 2] * 3, dx = cen[q * 3] - ox, dy = cen[q * 3 + 1] - oy, dz = cen[q * 3 + 2] - oz; if (dx * dx + dy * dy + dz * dz > (ray[q] + d) ** 2) continue; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2], hx = ny * wz - nz * wy, hy = nz * wx - nx * wz, hz = nx * wy - ny * wx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-7) continue; const f = 1 / det, tx = ox - P[a], ty = oy - P[a + 1], tz = oz - P[a + 2], u = f * (tx * hx + ty * hy + tz * hz); if (u < -.01 || u > 1.01) continue; const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, w = f * (nx * qx + ny * qy + nz * qz); if (w < -.01 || u + w > 1.01) continue; const l = f * (wx * qx + wy * qy + wz * qz); if (l > .02 && l < d) { d = l; plein = true; } }
    ep[t] = plein || d < e * 2.1 ? Math.min(e > .2 ? 1.5 : e, d * .49) : e;
  }
  const poser = (L, b, t) => {
    const m = morceaux[b], e = m.dalle ? 0 : ep[t], k = Math.floor(L[0].m + .5), [, den, km, coul] = MAT(k), i0 = L.map(v => som(v.p, v.n, v.u, v.c, v.m, b)); for (let i = 1; i < L.length - 1; i++) id.push(i0[0], i0[i], i0[i + 1]); let s = 0; for (let i = 1; i < L.length - 1; i++) { const a = L[0].p, p = L[i].p, q = L[i + 1].p, ux = p[0] - a[0], uy = p[1] - a[1], uz = p[2] - a[2], vx = q[0] - a[0], vy = q[1] - a[1], vz = q[2] - a[2]; s += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; } m.aire += s; m.poids += s * den; for (const v of L) m.pts.push(v.p); const fa = L[0].n.map(v => Math.round(v * 1.2)).join(); if (s > .02) { let f = m.faces.get(fa); if (!f) m.faces.set(fa, f = { s: 0, p: [] }); f.s += s; for (const v of L) f.p.push(v.p); if (e >= .025) for (const v of L) f.p.push([v.p[0] - v.n[0] * e, v.p[1] - v.n[1] * e, v.p[2] - v.n[2] * e]); }
    if (e < .025) return; const n = L[0].n, c = coul ? coul.map(v => v * (.86 + .28 * ((b * .618) % 1))) : L[0].c.map(v => v * .8), mk = km + .1, dos = L.map(v => [v.p[0] - n[0] * e, v.p[1] - n[1] * e, v.p[2] - n[2] * e]), nn = n.map(v => -v); for (const p of dos) m.pts.push(p);
    if (e > .10) { const j0 = dos.map((p, i) => som(p, nn, [L[i].u[0] * .9, L[i].u[1] * .9], c, mk, b)); for (let i = 1; i < L.length - 1; i++) id.push(j0[0], j0[i + 1], j0[i]); }
    for (let i = 0; i < L.length; i++) { const j = (i + 1) % L.length, a = L[i].p, p = L[j].p, cle = [0, 1, 2].map(k => Math.round((a[k] + p[k]) * 12)).join() + ',' + n.map(v => Math.round(v * 2)).join(); if (m.bords.has(cle)) m.bords.set(cle, null); else m.bords.set(cle, [a, p, dos[i], dos[j], n, e, c, mk]); }
  };
  for (let t = 0; t < nt; t++) {
    if (A[t] < 1e-6) continue; if (plat[t]) { poser([lire(I[t * 3]), lire(I[t * 3 + 1]), lire(I[t * 3 + 2])], nb, t); continue; } const x = cen[t * 3], y = cen[t * 3 + 1], z = cen[t * 3 + 2]; let b = 0, m = 1e9; const D = S.map(s => (s[0] - x) ** 2 + (s[1] - y) ** 2 + (s[2] - z) ** 2); for (let i = 0; i < nb; i++) if (D[i] < m) { m = D[i]; b = i; } const L = [lire(I[t * 3]), lire(I[t * 3 + 1]), lire(I[t * 3 + 2])];
    if (haut[t] < .22 && ray[t] < 1.2) { poser(L, b, t); continue; } const lim = (2 * ray[t] + Math.sqrt(m)) ** 2, V = []; for (let i = 0; i < nb; i++) if (D[i] <= lim) V.push(i); if (V.length === 1) { poser(L, b, t); continue; } V.sort((i, j) => D[i] - D[j]);
    for (const i of V) { let Q = L; for (const j of V) if (j !== i && !(Q = trancher(Q, S[i], S[j]))) break; if (Q) poser(Q, i, t); }
  }
  // le bord de chaque morceau montre son épaisseur : ce sont les arêtes que rien ne prolonge. Un rien en retrait, pour ne pas se battre avec le mur voisin
  morceaux.forEach((m, b) => { for (const o of m.bords.values()) { if (!o) continue; const [a, p, da, dp, n, e, c, mk] = o, x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2], l = Math.hypot(x, y, z); if (l < .02) continue; const f = [(y * n[2] - z * n[1]) / l, (z * n[0] - x * n[2]) / l, (x * n[1] - y * n[0]) / l], r = v => v.map((w, k) => w - f[k] * .015 - n[k] * .004), q = [som(r(a), f, [0, 0], c, mk, b), som(r(p), f, [l, 0], c, mk, b), som(r(dp), f, [l, e], c, mk, b), som(r(da), f, [0, e], c, mk, b)]; id.push(q[0], q[1], q[2], q[0], q[2], q[3]); } m.bords = null; });
  // chaque bloc : son centre, sa boîte, ses voisins, et s'il touche le sol
  const nm = morceaux.length; for (const m of morceaux) { const a = [1e9, 1e9, 1e9], z = [-1e9, -1e9, -1e9]; for (const p of m.pts) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], p[k]); z[k] = Math.max(z[k], p[k]); } m.a = a; m.z = z; m.c = m.pts.length ? a.map((v, k) => (v + z[k]) / 2) : [0, -50, 0]; m.vide = m.pts.length < 3; m.v = []; }
  for (let i = 0; i < nm; i++) for (let j = 0; j < i; j++) { const p = morceaux[i], q = morceaux[j]; if (p.vide || q.vide || p.dalle || q.dalle) continue; let ok = true; for (let k = 0; k < 3; k++) if (p.a[k] > q.z[k] + .10 || q.a[k] > p.z[k] + .10) ok = false; if (ok) { p.v.push(j); q.v.push(i); } }
  if (pans) for (const m of morceaux) { let d = 1e9; pans.forEach(([x, z], i) => { const e = Math.hypot(m.c[0] - x, m.c[2] - z); if (e < d) { d = e; m.pan = i; } }); }
  for (const m of morceaux) m.sol = !m.vide && !m.dalle && m.a[1] < alt(sol, m.c[0], m.c[2]) + .55;
  return { morceaux, geo: { P: new Float32Array(sp), N: new Float32Array(sn), U: new Float32Array(su), C: new Float32Array(sc), M: new Float32Array(sm), B: new Float32Array(sb), I: sm.length > 65535 ? new Uint32Array(id) : new Uint16Array(id) } };
}
// la hauteur du terrain autour du bâtiment
function alt(s, x, z) { const u = bas((x - s.x0) / s.pas, 0, s.n - 1.001), v = bas((z - s.z0) / s.pas, 0, s.n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, g = s.g, k = j * s.n + i; return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + s.n] * (1 - a) + g[k + s.n + 1] * a) * b; }

/* ---------- faire tomber ---------- */
function monter(o, m, sol, voisins) {
  const w = o.w = new RAPIER.World({ x: 0, y: G, z: 0 }); w.timestep = 1 / 60; w.integrationParameters.numSolverIterations = 3; w.integrationParameters.normalizedMaxCorrectiveVelocity = 1.2; w.integrationParameters.maxCcdSubsteps = 1; o.sol = sol; const n = sol.n, H = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[i * n + j] = sol.g[j * n + i];
  const L = (n - 1) * sol.pas, terre = w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(sol.x0 + L / 2, 0, sol.z0 + L / 2)); w.createCollider(RAPIER.ColliderDesc.heightfield(n - 1, n - 1, H, { x: L, y: 1, z: L }).setFriction(1).setRestitution(.12), terre);
  for (const [x, z, r, h] of voisins || []) w.createCollider(RAPIER.ColliderDesc.cylinder(h / 2, r).setTranslation(x, alt(sol, x, z) + h / 2, z).setFriction(.6));
  o.m = m; o.E = new Float32Array(m.length * 8); for (let i = 0; i < m.length; i++) o.E[i * 8 + 7] = 1;
  for (const q of m) { if (q.vide) { q.parti = true; continue; } if (q.dalle) { q.parti = true; const p = new Float32Array(q.pts.flat()), i = new Uint32Array(q.pts.length); for (let k = 0; k < i.length; k++) i[k] = k; w.createCollider(RAPIER.ColliderDesc.trimesh(p, i).setFriction(1).setRestitution(.12)); continue; } const leger = q.poids / Math.max(.01, q.aire) < .3; q.leger = leger; q.b = w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...q.c)); let n = 0; const mettre = k => { try { w.createCollider(k.setFriction(.85).setRestitution(leger ? 0 : .16).setDensity(leger ? .12 : bas(q.poids / Math.max(.01, q.aire), .4, 2.4)), q.b); n++; } catch { /* un pan trop plat pour une coque */ } }; coques(q).forEach(mettre); if (!n) mettre(RAPIER.ColliderDesc.cuboid(...[0, 1, 2].map(k => Math.max(.06, (q.z[k] - q.a[k]) * .45)))); }
}
// la coque d'un bloc : ses points extrêmes, un rien rentrés pour que les blocs ne se poussent pas au départ
const DIR = []; for (let i = 0; i < 18; i++) { const y = 1 - (i + .5) / 9, r = Math.sqrt(1 - y * y), a = i * 2.39996; DIR.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
// un bloc d'angle a plusieurs pans : une coque par pan, sinon l'angle serait plein et pousserait ses voisins
function coques(q) { const F = [...q.faces.values()].sort((a, b) => b.s - a.s).filter((f, i) => i < 4 && f.s > .35 && f.p.length > 3), L = F.map(f => coque(q, f.p)).filter(Boolean); return L.length ? L : [coque(q, q.pts)].filter(Boolean); }
function coque(q, pts) {
  const V = [], vu = new Set(); for (const d of DIR) { let b = 0, m = -1e9; for (let i = 0; i < pts.length; i++) { const p = pts[i], v = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; if (v > m) { m = v; b = i; } } if (!vu.has(b)) { vu.add(b); V.push(pts[b]); } } const F = [], a = [1e9, 1e9, 1e9], z = [-1e9, -1e9, -1e9]; for (const p of V) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], p[k]); z[k] = Math.max(z[k], p[k]); } for (const p of V) for (let k = 0; k < 3; k++) { const e = (z[k] - a[k]) / 2, m = (a[k] + z[k]) / 2, v = p[k] - m; F.push(m - q.c[k] + (e < .06 ? (F.length % 2 ? .06 : -.06) : v * .94)); }
  return V.length > 3 ? RAPIER.ColliderDesc.convexHull(new Float32Array(F)) : null;
}
function detacher(o, q, v, w) { if (q.libre || q.parti) return; q.libre = true; o.nl++; q.b.setBodyType(RAPIER.RigidBodyType.Dynamic, true); if (q.leger) { q.b.setLinearDamping(1.1); q.b.setAngularDamping(1.5); q.b.setGravityScale(.55, true); } else q.b.setAngularDamping(.25); q.b.setLinvel({ x: v[0], y: v[1], z: v[2] }, true); q.b.setAngvel({ x: w[0], y: w[1], z: w[2] }, true); o.t = 0; o.dort = false; }
const hasard = k => [(R() - .5) * k, (R() - .5) * k, (R() - .5) * k];
// un bloc que plus rien ne porte tombe à son tour
function porter(o) { for (let tour = 0, ch = true; ch && tour < 40; tour++) { ch = false; for (const q of o.m) { if (q.libre || q.parti || q.sol) continue; let dessous = 0, cote = 0; for (const j of q.v) { const p = o.m[j]; if (p.libre || p.parti) continue; const dy = q.c[1] - p.c[1]; if (dy > .25) dessous++; else if (dy > -.4) cote++; } if (!dessous && cote < 2) { detacher(o, q, hasard(.8), hasard(1.2)); ch = true; } } } }
// le coup : les blocs les plus proches se détachent et partent dans le sens du choc
function lacher(o, { x, y, z, dx = 0, dz = 0, n, v = 4, pan }) { const L = o.m.filter(q => !q.libre && !q.parti && q.b && (pan === undefined || q.pan === pan)).map(q => [q, Math.hypot(q.c[0] - x, (q.c[1] - y) * .8, q.c[2] - z)]).sort((a, b) => a[1] - b[1]).slice(0, n); for (const [q, d] of L) { const f = v / (1 + d * .28) * (.7 + .6 * R()), rx = q.c[0] - x, rz = q.c[2] - z, l = Math.hypot(rx, rz) || 1; detacher(o, q, [dx * f + rx / l * f * .35 + (R() - .5), .8 + R() * f * .55, dz * f + rz / l * f * .35 + (R() - .5)], hasard(f * 1.3)); } porter(o); }
// tout s'effondre : le pied cède du côté du coup, le reste suit
function tout(o, { x, y, z, dx = 0, dz = 0, v = 5, pan }) { const M = o.m.filter(q => !q.libre && !q.parti && (pan === undefined || q.pan === pan)); let h = 0, bx = 0, bz = 0, n = 0; for (const q of M) { h = Math.max(h, q.c[1]); bx += q.c[0]; bz += q.c[2]; n++; } if (!n) return; bx /= n; bz /= n; for (const q of M) { const d = Math.hypot(q.c[0] - x, q.c[1] - y, q.c[2] - z), rx = q.c[0] - bx, rz = q.c[2] - bz, l = Math.hypot(rx, rz) || 1, pied = q.sol || q.c[1] < h * .4, f = v / (1 + d * .16) * (.6 + .8 * R()), s = pied ? 1 + R() * 1.6 : .3; detacher(o, q, [dx * f + rx / l * s + (R() - .5), pied ? R() * .8 : 0, dz * f + rz / l * s + (R() - .5)], hasard(pied ? 2.4 : 1)); } if (pan !== undefined) porter(o); }
function pas(o, dt) {
  if (o.dort || !o.nl) return null; const k = Math.max(1, Math.min(3, Math.ceil(dt * 60 - .2))), chocs = []; o.w.timestep = dt / k; o.t += dt; for (const q of o.m) if (q.libre && !q.parti) { const v = q.b.linvel(); q.vx = v.x; q.vy = v.y; q.vz = v.z; } for (let i = 0; i < k; i++) o.w.step(); let actifs = 0; if (o.t > 5 && !o.frein) { o.frein = true; for (const q of o.m) if (q.libre && !q.parti) { q.b.setLinearDamping(1.6); q.b.setAngularDamping(3); } }
  const E = o.E; for (let i = 0; i < o.m.length; i++) {
    const q = o.m[i]; if (!q.libre || q.parti) continue; const p = q.b.translation(), r = q.b.rotation(), v = q.b.linvel(), s = alt(o.sol, p.x, p.z); if (p.y < s - 2.5) { q.parti = true; q.b.setEnabled(false); E[i * 8 + 3] = 1; continue; } if (!q.b.isSleeping()) actifs++;
    const c = q.c, tx = 2 * (r.y * c[2] - r.z * c[1]), ty = 2 * (r.z * c[0] - r.x * c[2]), tz = 2 * (r.x * c[1] - r.y * c[0]), k8 = i * 8; E[k8] = p.x - (c[0] + r.w * tx + r.y * tz - r.z * ty); E[k8 + 1] = p.y - (c[1] + r.w * ty + r.z * tx - r.x * tz); E[k8 + 2] = p.z - (c[2] + r.w * tz + r.x * ty - r.y * tx); E[k8 + 4] = r.x; E[k8 + 5] = r.y; E[k8 + 6] = r.z; E[k8 + 7] = r.w;
    const dv = Math.hypot(v.x - q.vx, v.y - q.vy - G * dt, v.z - q.vz); if (dv > 3.2 && !(q.muet > o.t) && !q.leger) { q.muet = o.t + .5; chocs.push([p.x, Math.max(s, p.y - .4), p.z, dv, Math.hypot(q.vx, q.vy, q.vz), p.y - s, q.aire]); }
  }
  if (!actifs || o.t > 9) o.dort = true; chocs.sort((a, b) => b[3] * b[6] - a[3] * a[6]); return { E: o.E.slice(), chocs: chocs.slice(0, 6), dort: o.dort };
}

self.onmessage = async ({ data: d }) => {
  await pret; if (d.t === 'pas') { const L = [], X = [], h0 = performance.now(); for (const [id, o] of T) { const r = pas(o, d.dt); if (r) { L.push({ id, ...r }); X.push(r.E.buffer); } } self.postMessage({ t: 'etat', L, ms: performance.now() - h0 }, X); return; }
  if (d.t === 'couper') { graine = 1 + (Math.abs(d.g | 0) % 2147483645); const h0 = performance.now(), { morceaux, geo } = couper(d), o = { nl: 0, t: 0, dort: true }; monter(o, morceaux, d.sol, d.voisins); T.set(d.id, o); self.postMessage({ t: 'coupe', ms: performance.now() - h0, id: d.id, geo, n: morceaux.length, C: morceaux.map(q => [...q.c, q.vide ? 1 : 0]) }, Object.values(geo).map(a => a.buffer)); return; }
  const o = T.get(d.id); if (!o) return; if (d.t === 'lacher') lacher(o, d); else if (d.t === 'tout') tout(o, d); else if (d.t === 'oublier') { T.delete(d.id); o.w.free(); }
};
pret.then(() => self.postMessage({ t: 'pret' }), e => self.postMessage({ t: 'panne', e: String(e) }));
