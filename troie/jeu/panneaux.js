// Chaque bâtiment porte son nom, au choix : une plaque de pierre gravée dans la façade, un médaillon d'emblème, ou rien.
import * as THREE from '../lib/three.module.min.js';
import { Bati, matBati, matDore, MARBRE, OR, BOIS } from './bati.js';
import { hauteur } from './monde.js';

// le nom gravé, le vrai mot grec, l'emblème
const NOMS = {
  meule: ['Moulin', 'ΜΥΛΩΝ', 'ble'],  donjon: ['Palais', 'ΑΝΑΚΤΟΡΟΝ', 'couronne'], tente: ['Tente royale', 'ΚΛΙΣΙΗ', 'couronne'], ferme: ['Champ d’orge', 'ΑΓΡΟΣ', 'ble'], bergerie: ['Bergerie', 'ΕΠΑΥΛΙΣ', 'mouton'], entrepot: ['Réserve', 'ΑΠΟΘΗΚΗ', 'entrepot'], caserne: ['Hoplites', 'ΟΠΛΙΤΑΙ', 'casque'], archerie: ['Archers', 'ΤΟΞΟΤΑΙ', 'arc'], haras: ['Écuries', 'ΙΠΠΩΝ', 'cheval'], forge: ['Forge', 'ΧΑΛΚΕΙΟΝ', 'forge'], fort: ['Fort', 'ΦΡΟΥΡΙΟΝ', 'casque'], hospice: ['Hôpital', 'ΑΣΚΛΗΠΙΕΙΟΝ', 'hospice'], atelier: ['Atelier', 'ΕΡΓΑΣΤΗΡΙΟΝ', 'marteau'], siege: ['Siège', 'ΜΗΧΑΝΑΙ', 'roc'], temple: ['Temple', 'ΝΑΟΣ', 'temple'], tourGuet: ['Guet', 'ΣΚΟΠΙΑ', 'oeil'], tourCatapulte: ['Catapulte', 'ΚΑΤΑΠΕΛΤΗΣ', 'tour'],
  agora: ['Agora', 'ΑΓΟΡΑ', 'temple'], avantposte: ['Avant-poste', 'ΦΡΟΥΡΙΟΝ', 'tous'], ecole: ['Académie', 'ΑΚΑΔΗΜΙΑ', 'villageois'], citerne: ['Citerne', 'ΔΕΞΑΜΕΝΗ', '@eau'], vigie: ['Pompiers', 'ΣΙΦΩΝΕΣ', '@eau'], captage: ['Source', 'ΠΗΓΗ', '@eau'], noria: ['Noria', 'ΤΡΟΧΟΣ', '@eau'], dessalement: ['Alambics', 'ΑΛΟΠΗΓΙΟΝ', 'trident'], autel: ['Zeus', 'ΒΩΜΟΣ', 'foudre'], tholos: ['Athéna', 'ΘΟΛΟΣ', 'chouette'], theatre: ['Théâtre', 'ΘΕΑΤΡΟΝ', 'cor'], stade: ['Stade', 'ΣΤΑΔΙΟΝ', 'laurier'], taverne: ['Dionysos', 'ΚΑΠΗΛΕΙΟΝ', '@nour'], fontaine: ['Fontaine', 'ΚΡΗΝΗ', '@eau'],
};
const TROYENS = { caserne: ['Garde', 'ΦΥΛΑΚΕΣ', 'casque'] }, LARG = 512, HAUT = 136, COL = 2, LIG = 18, W = 3.0, H = W * HAUT / LARG, RM = .66;
export const PAN = { marque: null, mode: 'nom' }; // marque : genre -> svg, fournie par l'interface ; mode : nom, icone ou rien
try { const v = localStorage.getItem('kleos-panneaux'); if (v === 'icone' || v === 'rien') PAN.mode = v; } catch { }
let toileM, texM, matM, cercle, nM = 0, pied1; const casesM = {};
let toile, tex, mat, cadre, cadreOr, pieds, n = 0; const cases = {}, geos = {};

function ecrire(cle, [nom, grec, em]) {
  if (cases[cle]) return cases[cle]; if (!toile) { toile = document.createElement('canvas'); toile.width = LARG * COL; toile.height = HAUT * LIG; tex = new THREE.CanvasTexture(toile); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: .10, roughness: .86 }); }
  const k = n++, X = k % COL * LARG, Y = (k / COL | 0) * HAUT, x = toile.getContext('2d'), peindre = () => {
    x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, LARG, HAUT); x.clip(); const g = x.createLinearGradient(0, 0, 0, HAUT); g.addColorStop(0, '#dccda9'); g.addColorStop(.5, '#cdbb92'); g.addColorStop(1, '#bda97f'); x.fillStyle = g; x.fillRect(0, 0, LARG, HAUT); let h = 7 + k * 131; const R = () => (h = (h * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 420; i++) { x.fillStyle = R() < .5 ? 'rgba(90,64,34,.09)' : 'rgba(255,248,226,.12)'; x.fillRect(R() * LARG, R() * HAUT, 1 + R() * 9, 1 + R() * 2); }
    // la moulure creusée, puis le nom en capitales taillées : l'ombre en haut, la lumière en bas
    x.lineWidth = 3; x.strokeStyle = 'rgba(82,54,26,.62)'; x.strokeRect(12, 12, LARG - 24, HAUT - 24); x.strokeStyle = 'rgba(255,248,226,.6)'; x.lineWidth = 1.6; x.strokeRect(14.5, 14.5, LARG - 26, HAUT - 26);
    const T = nom.toLocaleUpperCase('fr'), L = LARG - 62, cx = LARG / 2; let s = 78; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; do { x.font = `${s}px Stele, Georgia, serif`; s -= 2; } while (x.measureText(T).width > L && s > 24); const by = 62 + s * .30; x.fillStyle = 'rgba(255,250,232,.85)'; x.fillText(T, cx + 1.4, by + 2.4); x.fillStyle = '#4a2410'; x.fillText(T, cx, by); x.font = '25px Stele, Georgia, serif'; x.letterSpacing = '5px'; x.fillStyle = 'rgba(255,250,232,.7)'; x.fillText(grec, cx + 3.2, 114.4); x.fillStyle = '#8a4a22'; x.fillText(grec, cx + 2.5, 113); x.letterSpacing = '0px'; x.restore(); tex.needsUpdate = true; };
  peindre(); if (!grave) document.fonts?.load('40px Stele', 'ABÉΩ').then(peindre).catch(() => {});
  const G = new THREE.BoxGeometry(W, H, .10), U = G.attributes.uv, a = X / toile.width, b = 1 - (Y + HAUT) / toile.height, w = LARG / toile.width, h = HAUT / toile.height; for (let i = 0; i < 24; i++) i >= 16 && i < 20 ? U.setXY(i, a + U.getX(i) * w, b + U.getY(i) * h) : U.setXY(i, a + w * .012, b + h * .5); return cases[cle] = G;
}
// Toutes les plaques sont gravées pendant le chargement. Gravée en pleine partie, chacune renvoyait la planche entière à la puce, neuf mégaoctets : un à-coup par bâtiment au début de chaque bataille
// Rend une plaque à dessiner une fois sous terre, pour que sa matière soit prête aussi
let grave = false;
export async function graverPlaques() {
  try { await Promise.race([document.fonts.load('40px Stele', 'ABÉΩ'), new Promise(ok => setTimeout(ok, 1500))]); grave = document.fonts.check('40px Stele', 'ABÉΩ'); } catch { }
  for (const k in NOMS) { const G = ecrire('g' + k, NOMS[k]); TROYENS[k] ? ecrire('t' + k, TROYENS[k]) : cases['t' + k] = G; }
  for (const k in BORNES) plaque('q' + k, BORNES[k]); const m = new THREE.Mesh(cases.gdonjon, mat); m.position.y = -400; m.frustumCulled = false; return m;
}
export const BORNES = { vivres: ['Quartier des vivres', 'ΣΙΤΟΣ'], armes: ['Terrain d’exercice', 'ΠΑΛΑΙΣΤΡΑ'] };
// une inscription gravée, pour les bornes des quartiers
export const plaque = (cle, D) => { const g = ecrire(cle, D); return new THREE.Mesh(g, mat); };
// le médaillon : une pastille d'argile rouge, son emblème noir, cerclée de bronze
function medaillon(em) {
  if (casesM[em]) return casesM[em]; const C = 128, N = 6; if (!toileM) { toileM = document.createElement('canvas'); toileM.width = toileM.height = C * N; texM = new THREE.CanvasTexture(toileM); texM.colorSpace = THREE.SRGBColorSpace; texM.anisotropy = 8; matM = new THREE.MeshStandardMaterial({ map: texM, emissiveMap: texM, emissive: 0xffffff, emissiveIntensity: .16, roughness: .7 }); }
  const k = nM++, X = k % N * C, Y = (k / N | 0) * C, x = toileM.getContext('2d'), im = new Image(), peindre = () => { x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, C, C); x.clip(); const g = x.createRadialGradient(54, 48, 4, 64, 64, 66); g.addColorStop(0, '#e6a262'); g.addColorStop(1, '#bd6a34'); x.fillStyle = g; x.fillRect(0, 0, C, C); x.beginPath(); x.arc(64, 64, 53, 0, 7); x.lineWidth = 2.6; x.strokeStyle = 'rgba(46,20,8,.75)'; x.stroke(); if (im.complete && im.naturalWidth) x.drawImage(im, 25, 25, 78, 78); x.restore(); texM.needsUpdate = true; };
  im.onload = peindre; const svg = PAN.marque?.(em); if (svg) im.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="156" height="156" color="#1f0f07" ')); peindre();
  const G = new THREE.CircleGeometry(RM, 28), U = G.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, (X + (.02 + U.getX(i) * .96) * C) / (C * N), 1 - (Y + (1 - (.02 + U.getY(i) * .96)) * C) / (C * N)); return casesM[em] = G;
}
function cercler() { const B = new Bati(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; B.repere(Math.cos(a) * (RM + .04), Math.sin(a) * (RM + .04), 0, 0, 0, a).boite(0, -.095, 0, .11, .19, .17, OR, 3).fin(); } return B.geo(); }
// la moulure de pierre qui tient la plaque dans le mur
function encadrer() { const B = new Bati(); for (const s of [-1, 1]) B.boite(0, s > 0 ? H / 2 : -H / 2 - .09, 0, W + .18, .09, .16, MARBRE, 3).boite(s * (W / 2 + .045), -H / 2, 0, .09, H, .14, MARBRE, 3); return B.geo(); }
function piquets() { const B = new Bati(); for (const s of [-1, 1]) B.fut(s * (W / 2 - .22), -2.2, -.12, .075, .06, 2.2 + H / 2, BOIS, 1, 7); return B.geo(); }
function piquet() { return new Bati().fut(0, -2.3, -.10, .085, .065, 2.3, BOIS, 1, 7).geo(); }

// où accrocher : on regarde l'ouvrage depuis le sud, et l'on cherche un pan de mur assez plat, assez haut, bien en avant
function facade(geo, ry) {
  const P = geo.attributes.position.array, I = geo.index.array, c = Math.cos(ry), s = Math.sin(ry), E = .4, NX = 40, NY = 26, x0 = -NX * E / 2, y0 = .6, Z = new Float32Array(NX * NY).fill(-99);
  for (let t = 0; t < I.length; t += 3) { const v = [0, 1, 2].map(k => { const i = I[t + k] * 3, x = P[i], z = P[i + 2]; return [(x * c + z * s - x0) / E, (P[i + 1] - y0) / E, -x * s + z * c]; }); const [A, B, C] = v, d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(d) < 1e-4) continue; const i0 = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]) - .5)), i1 = Math.min(NX - 1, Math.floor(Math.max(A[0], B[0], C[0]) - .5)), j0 = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]) - .5)), j1 = Math.min(NY - 1, Math.floor(Math.max(A[1], B[1], C[1]) - .5)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const u = ((B[1] - C[1]) * (i + .5 - C[0]) + (C[0] - B[0]) * (j + .5 - C[1])) / d, w = ((C[1] - A[1]) * (i + .5 - C[0]) + (A[0] - C[0]) * (j + .5 - C[1])) / d; if (u < -.01 || w < -.01 || u + w > 1.01) continue; const z = u * A[2] + w * B[2] + (1 - u - w) * C[2], q = j * NX + i; if (z > Z[q]) Z[q] = z; } }
  // la plaque doit toucher la pierre : on compte, colonne par colonne, ce qui la porte vraiment. Un angle, une colonnade ou un toit n'y suffisent pas
  const lw = Math.ceil(W / E), lh = Math.ceil((H + .1) / E); let best = null, note = -1e9; for (let j = Math.round((2.0 - y0) / E); j + lh <= NY; j++) for (let i = 0; i + lw <= NX; i++) { let a = -99, m = 0, n = 0; for (let v = 0; v < lh; v++) for (let u = 0; u < lw; u++) { const z = Z[(j + v) * NX + i + u]; if (z > a) a = z; } if (a < -90) continue; let seul = 1; for (let u = 0; u < lw; u++) { let q = 0; for (let v = 0; v < lh; v++) { const z = Z[(j + v) * NX + i + u]; if (z > a - .34) { q++; n++; } m += a - Math.max(z, a - 2); } if (u < 2 || u > lw - 3) seul = Math.min(seul, q / lh); } const plein = n / (lw * lh), r = m / (lw * lh); if (plein < .62 || seul < .5) continue; const x = x0 + (i + lw / 2) * E, y = y0 + (j + lh / 2) * E, o = a * .55 - r * 2.2 - Math.abs(x) * .16 - Math.abs(y - 3.3) * .42 + plein * 1.2; if (o > note) { note = o; best = [x, y, a + .16, r]; } }
  if (!best || best[3] > 1.15) return null; best[4] = []; for (const k of [1, 1.25, 1.5]) { let a = best[2] - .16; const cx = (best[0] - x0) / E, cy = (best[1] + (k - 1) * .5 - y0) / E, u = W * k / 2 / E + .5, v = (H / 2 + .25) * k / E; for (let j = Math.max(0, Math.floor(cy - v)); j <= Math.min(NY - 1, cy + v); j++) for (let i = Math.max(0, Math.floor(cx - u)); i <= Math.min(NX - 1, cx + u); i++) a = Math.max(a, Z[j * NX + i]); best[4].push(a + .2 + (k - 1) * .25); } return best;
}
// l'ouvrage a quatre côtés : le panneau va sur celui qui regarde le mieux le sud, à plat contre son mur et jamais en travers d'un angle
function accrocher(geo, ry, R) {
  const T = Math.PI / 2, k0 = -Math.round(ry / T), L = [k0, k0 + (ry + k0 * T > 0 ? -1 : 1)]; let f = null; for (const k of L) { const a = ry + k * T; if (Math.abs(a) > 1.02) continue; if (f = facade(geo, -k * T)) { f.a = a; break; } } return [f, planter(geo, ry, R)];
}
// sans façade : un endroit dégagé, le plus au sud possible, où planter le panneau
function planter(geo, ry, R) {
  const P = geo.attributes.position.array, c = Math.cos(ry), s = Math.sin(ry), n = 24, E = R * 2.2 / n, T = new Float32Array(n * n); for (let i = 0; i < P.length; i += 3) { const x = P[i] * c + P[i + 2] * s, z = -P[i] * s + P[i + 2] * c, a = Math.floor(x / E + n / 2), b = Math.floor(z / E + n / 2); if (a >= 0 && b >= 0 && a < n && b < n) T[b * n + a] = Math.max(T[b * n + a], P[i + 1]); }
  let best = [0, R * .95], note = -1e9; const l = Math.ceil(W / E / 2); for (let b = n - 2; b > n / 2; b--) for (let a = l; a < n - l; a++) { let h = 0; for (let k = -l; k <= l; k++) for (let v = 0; v < n - b && v < 3; v++) h = Math.max(h, T[(b + v) * n + a + k]); const x = (a + .5 - n / 2) * E, z = (b + .5 - n / 2) * E; if (Math.hypot(x, z) > R * 1.02) continue; const o = z - Math.abs(x) * .3 - (h > 1.6 ? h * 2 : 0); if (o > note) { note = o; best = [x, z]; } } return best;
}

export const Panneaux = {
  // pose les panneaux manquants, tous au début puis un par un, et retire ceux des bâtiments tombés
  panneauter(k) {
    const L = this.pans ??= []; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (q.b.mort || q.b.pan !== q || !this.batis.includes(q.b)) { this.sc.remove(q.g); q.b.pan = null; L.splice(i, 1); } else if (q.b.orne && !q.or) { q.or = true; q.c.material = q.ce.material = matDore; } }
    for (const b of this.batis) { if (!b.camp || !b.pret || b.mort || b.trace || b.tourDe || b.pan || b.replie || !b.mesh?.geometry?.index) continue; const ge = this.campe && b.genre === 'donjon' ? 'tente' : b.genre === 'captage' && b.va ? 'noria' : b.genre, D = !this.grec && TROYENS[ge] || NOMS[ge]; if (!D) continue; const cle = (this.grec ? 'g' : 't') + ge, G = ecrire(cle, D), ry = b.mesh.rotation.y, f = geos[cle + (b.va || 0) + Math.round(ry * 20)] ??= accrocher(b.mesh.geometry, ry, b.r || 6), F = f[0]; cadre ??= encadrer(); cercle ??= cercler(); const g = new THREE.Group(), gN = new THREE.Group(), gI = new THREE.Group(), p = new THREE.Mesh(G, mat), c = new THREE.Mesh(cadre, b.orne ? matDore : matBati), m = new THREE.Mesh(medaillon(D[2]), (matM)), ce = new THREE.Mesh(cercle, b.orne ? matDore : matBati); p.position.z = -.01; m.position.z = .03; gN.add(p, c); gI.add(m, ce); g.add(gN, gI); c.castShadow = ce.castShadow = true; c.receiveShadow = p.receiveShadow = m.receiveShadow = true;
      let x, y, z; const y0 = b.mesh.position.y; if (F) { const c = Math.cos(F.a), s = Math.sin(F.a), e = F[2] - .09; x = b.x + F[0] * c + e * s; y = y0 + F[1]; z = b.z - F[0] * s + e * c; g.rotation.set(-.02, F.a, 0, 'YXZ'); } else { x = b.x + f[1][0]; z = b.z + f[1][1]; y = hauteur(x, z) + 2.0; const q = new THREE.Mesh(pieds ??= piquets(), matBati), q1 = new THREE.Mesh(pied1 ??= piquet(), matBati); q.castShadow = q1.castShadow = true; gN.add(q); gI.add(q1); g.rotation.x = -.05; } g.position.set(x, y, z); g.userData.mobile = true; this.sc.add(g); const q = b.pan = { b, g, gN, gI, c, ce, y, z, Z: F?.[4], F, or: !!b.orne, seul: !F, s: 0 }; L.push(q); if (k) return; }
  },
  // de loin, le panneau grandit un peu pour rester lisible ; de très loin, il s'efface
  lirePanneaux(cam, dt) { this.panT = (this.panT || 0) - dt; if (this.panT <= 0) { this.panT = .35; this.panneauter(!!this.pans); } const p = cam.position, k = Math.tan(cam.fov * Math.PI / 360) / .42; for (const q of this.pans || []) { const g = q.g, d = Math.hypot(p.x - g.position.x, p.y - g.position.y, p.z - g.position.z) * k, but = PAN.mode === 'rien' || d > (PAN.mode === 'icone' ? 150 : 120) ? 0 : Math.min(PAN.mode === 'icone' ? 1.45 : 1.28, Math.max(1, .55 + d / 74)); q.s += (but - q.s) * Math.min(1, dt * 7); g.visible = q.s > .02 && !this.cine; q.gN.visible = PAN.mode !== 'icone'; q.gI.visible = PAN.mode === 'icone'; g.scale.setScalar(Math.max(.01, q.s)); g.position.y = q.y + (q.seul ? (q.s - 1) * 1.9 : (q.s - 1) * .3); if (q.Z) { const t = Math.min(1.999, Math.max(0, (q.s - 1) * 4)), i = t | 0; const e = q.Z[i] + (q.Z[i + 1] - q.Z[i]) * (t - i) - .10, F = q.F, c = Math.cos(F.a), s = Math.sin(F.a); g.position.x = q.b.x + F[0] * c + e * s; g.position.z = q.b.z - F[0] * s + e * c; } } },
};
