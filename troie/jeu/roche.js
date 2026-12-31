// Ce que la falaise cache, et ce qu'elle laisse voir. Le fer rouille : il coule en traînées brunes sur la paroi.
// L'or, lui, dort dans les veines de quartz blanc. Mais beaucoup de quartz est stérile : il faut creuser pour savoir.
import * as THREE from '../lib/three.module.min.js';
import { paroi, sol, fleuve, cote, SOURCES, TROIE, ALLIES, PONT, MINES, CARRIERES, BX, BZ, LX, LZ } from './monde.js';
import { CARTE as D, TW, TH, uFi } from './veines.js'; import { ILE } from './chapitre.js'; import { geoRoche, matRoche } from './nature.js'; import { COURBE, hautParoi } from './parois.js';

export const RECUL = 4.4, PORTEE = 11; // du milieu de la mine au pied de la roche, et jusqu'où une galerie va chercher
const TAU = Math.PI * 2, r1 = v => Math.round(v * 10) / 10, borne = (v, a, b) => v < a ? a : v > b ? b : v;
const AFFLEURE = ILE ? [...MINES, ...CARRIERES] : []; // sur l'île, pas de falaise : la roche perce le sol par endroits
const RAYON = 6.6;

const pente = (x, z, e) => { const u = paroi(x + e, z) - paroi(x - e, z), v = paroi(x, z + e) - paroi(x, z - e), l = Math.hypot(u, v) || 1; return [u / l, v / l]; };
// la place d'une mine au pied de la roche, au plus près d'un point : [x, z, angle], l'entrée tournée vers la plaine
export function auRocher(x, z, d = RECUL) {
  if (ILE) { let m = 1e9, o = null; for (const q of AFFLEURE) { const l = Math.hypot(q[0] - x, q[1] - z); if (l < m) { m = l; o = q; } } const a = m < .5 ? Math.atan2(-o[0], -o[1]) : Math.round(Math.atan2(x - o[0], z - o[1]) / (TAU / 16)) * TAU / 16, e = RAYON + d - RECUL; return [r1(o[0] + Math.sin(a) * e), r1(o[1] + Math.cos(a) * e), a]; }
  for (let k = 0; k < 140; k++) { const e = paroi(x, z) - d; if (Math.abs(e) < .12) break; const [u, v] = pente(x, z, 2), q = borne(e * .7, -3, 3); x -= u * q; z -= v * q; } if (Math.abs(paroi(x, z) - d) > .8) return null;
  const [u, v] = pente(x, z, 5); return [r1(x), r1(z), Math.atan2(u, v)];
}
// la falaise est-elle assez haute pour qu'on s'y enfonce ?
export const assezHaut = (x, z) => ILE || hautParoi(x, z) - sol(x, z) > 7;
// un pays où l'on peut aller et creuser
export const creusable = (x, z) => assezHaut(x, z) && Math.abs(x) < BX - 1 && z > -BZ + 8 && z < cote(x) - 15 && Math.hypot(x - TROIE.x, z - TROIE.z) > TROIE.r + 29 && fleuve(x, z) > 13 && Math.hypot(x - PONT.x, z - PONT.z) > 30 && !SOURCES.some(q => Math.hypot(q[0] - x, q[1] - z) < 13) && !ALLIES.some(a => Math.hypot(a.x - x, a.z - z) < 23);

/* ----- la géologie d'une partie, tirée d'une graine ----- */
// un gîte : { x, z, ry } au pied de la roche ; k : 'fer', 'quartz' ou '' ; or, max : ce qu'il reste et ce qu'il y avait ; prof : combien de charges il faut sortir pour l'atteindre ; lx, lz : où passe le filon
export function semer(graine, base) {
  let g = graine >>> 0 || 7; const R = () => { g = g + 0x6D2B79F5 >>> 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const Z = [], nu = (x, z, ry) => Z.push({ x, z, ry, k: '', or: 0, max: 0, prof: 0, lx: x, lz: z, vu: 0, pris: 0, nom: 0 });
  if (ILE) for (const [x, z] of AFFLEURE) { nu(...auRocher(x, z)); Object.assign(Z[Z.length - 1], { lx: x, lz: z }); }
  else { let L = [], l = 0, der = null; const clore = () => { if (l > 15) { const n = Math.max(1, Math.round(l / 27)); for (let i = 0; i < n; i++) { const q = L[Math.min(L.length - 1, Math.round((i + .5) / n * (L.length - 1)))]; nu(...q); } } L = []; l = 0; der = null; }; for (const p of COURBE) { if (Math.abs(p[0]) > BX + 26 || p[1] > 320) continue; const q = auRocher(p[0], p[1]); if (!q || !creusable(q[0], q[1])) { clore(); continue; } const d = der ? Math.hypot(q[0] - der[0], q[1] - der[1]) : 0; if (d > 14) clore(); else if (der && d < 1) continue; else l += d; L.push(q); der = q; } clore(); }
  const n = Z.length, loin = Z.map((q, i) => [Math.hypot(q.x - base[0], q.z - base[1]), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]), tas = Z.map((_, i) => [R(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]), voisin = (i, k) => Z.some((q, j) => j !== i && q.k === k && Math.hypot(q.x - Z[i].x, q.z - Z[i].z) < 32);
  // près de la cité : du fer tout de suite, et une veine d'or modeste et peu profonde, pour apprendre
  if (n) Z[loin[0]].k = 'fer'; { const i = loin.slice(2, 6)[R() * 4 | 0]; if (i !== undefined) { Z[i].k = 'quartz'; filonner(Z[i], .05, R, 520); } }
  let q = Math.round(n * .25) - 1, f = Math.round(n * .30) - 1, s = Math.round(q * .32); for (const i of tas) if (q > 0 && !Z[i].k && !voisin(i, 'quartz')) { Z[i].k = 'quartz'; if (q > s) filonner(Z[i], R(), R); q--; } for (const i of tas) if (f > 0 && !Z[i].k && !voisin(i, 'fer')) { Z[i].k = 'fer'; f--; }
  // deux filons dorment là où rien ne les annonce : très profonds, très riches
  let c = 2; for (const i of tas) if (c > 0 && Z[i].k !== 'quartz' && loin.indexOf(i) > 3) { filonner(Z[i], 1 + R() * .5, R); c--; } return Z;
}
// plus un filon est profond, plus il est riche
export function filonner(Z, t, R = Math.random, or = 0) { Z.max = Z.or = or || Math.round((460 + 640 * t + 160 * R()) / 10) * 10; Z.prof = Math.round(9 + 27 * t + 4 * R()); Z.pris = 0; if (!ILE) { const u = (R() - .5) * 22, q = auRocher(Z.x + Math.cos(Z.ry) * u, Z.z - Math.sin(Z.ry) * u); if (q && creusable(q[0], q[1])) { Z.lx = q[0]; Z.lz = q[1]; } } return Z; }
// la part de fer dans ce que rend une galerie ouverte ici
export function partFer(L, x, z) { let s = .18; for (const q of L) if (q.k === 'fer') s += .44 * Math.exp(-(((q.x - x) ** 2 + (q.z - z) ** 2) / 260)); return Math.min(.62, s); }

/* ----- ce qui se voit ----- */
export function peindreRoche(L) {
  D.fill(0); const tache = (x, z, r, c, f) => { for (let j = Math.max(0, Math.floor((z - r * 2.4 + LZ) / 2)); j <= Math.min(TH - 1, (z + r * 2.4 + LZ) / 2); j++) for (let i = Math.max(0, Math.floor((x - r * 2.4 + LX) / 2)); i <= Math.min(TW - 1, (x + r * 2.4 + LX) / 2); i++) { const d = ((i * 2 + 1 - LX - x) ** 2 + (j * 2 + 1 - LZ - z) ** 2) / (r * r), o = (j * TW + i) * 4 + c; D[o] = Math.min(255, D[o] + 255 * f * Math.exp(-d)); } };
  for (const q of L) { const s = Math.sin(q.ry), c = Math.cos(q.ry), fond = (x, z, r, k, f) => { for (const e of [3, 12, 22]) tache(x - s * e, z - c * e, r, k, f * (e < 10 ? 1 : .8)); }; if (q.k === 'fer') fond(q.x, q.z, 12, 0, .62); if (q.k === 'quartz') { fond(q.x, q.z, 10, 1, .34); if (q.max) fond(q.lx, q.lz, 5.5, 1, .42); } } uFi.value.needsUpdate = true;
}
// les pierres tombées de la paroi : elles disent la même chose, au pied de la roche. mines : là où l'on a creusé, on a déblayé
let tombees = null; const FORMES = [], MR = {};
export function eboulerRoche(sc, L, mines = []) {
  if (tombees) for (const m of tombees) { sc.remove(m); m.dispose(); } tombees = []; const O = new THREE.Object3D(), C = new THREE.Color(), P = { fer: [], quartz: [] };
  L.forEach((q, i) => { if (!q.k) return; let g = 91 + i * 7919; const R = () => (g = (g * 16807) % 2147483647) / 2147483647; R(); const n = q.k === 'fer' ? 11 : 13, c = Math.cos(q.ry), s = Math.sin(q.ry); for (let k = 0; k < n; k++) { const t = q.k === 'quartz' && q.max && k < 4, u = (R() - .5) * (t ? 8 : 22), e = .7 + R() * R() * 5.4, t0 = (q.k === 'fer' ? .46 : .50) + R() * R() * 1.05, a = R() * TAU, h = R(); let x, z; if (ILE) { const w = R() * TAU, d = RAYON - 1.2 + R() * 2.4; x = q.lx + Math.sin(w) * d; z = q.lz + Math.cos(w) * d; } else { const p = auRocher((t ? q.lx : q.x) + c * u, (t ? q.lz : q.z) - s * u, e); if (!p) continue; [x, z] = p; } if (mines.some(m => Math.hypot(m.x - x, m.z - z) < 6.4)) continue; P[q.k].push([x, sol(x, z) - t0 * .22, z, t0, a, h]); } });
  for (const k of ['fer', 'quartz']) { const B = P[k]; if (!B.length) continue; const m = new THREE.InstancedMesh(FORMES[k] ??= geoRoche(k === 'fer' ? 431 : 977, 1), MR[k] ??= matRoche(k === 'fer' ? 0 : 2), B.length); B.forEach(([x, y, z, s, a, h], i) => { O.position.set(x, y, z); O.rotation.set((h - .5) * .5, a, (h * 7 % 1 - .5) * .5); O.scale.set(s, s * (.8 + h * .4), s * (.8 + (h * 3 % 1) * .4)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); k === 'fer' ? C.setRGB(1.45 + h * .3, .66 + h * .2, .36) : C.setRGB(1.55 + h * .2, 1.56 + h * .2, 1.55 + h * .2); m.setColorAt(i, C); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; sc.add(m); tombees.push(m); }
}
// sur l'île, c'est le rocher lui-même qui rouille ou se veine de blanc
const TEINTE = {}; export function teindreRochers(L, Z) { for (const r of L || []) { const k = { quartz: 4, fer: 5 }[Z.find(q => Math.hypot(q.lx - r.x, q.lz - r.z) < 2)?.k] || 0, m = TEINTE[k] ??= matRoche(k); for (const e of r.g.children) e.material = m; } }
