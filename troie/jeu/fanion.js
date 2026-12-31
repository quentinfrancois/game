// Le fanion de la cité : un tissu, une bordure, un motif brodé, et ce que le joueur dessine dessus.
// Une seule fiche (`fanion`) habille tout : les drapeaux, les boucliers et les capes. Ce module n'importe rien du jeu.
import * as THREE from '../lib/three.module.min.js';
import { DESSINS, MOTIFS } from './motifs.js';

const CLE = 'kleos-fanion', borne = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
// deux couleurs qui servent de noms : les corps des troupes et des chefs du joueur les reçoivent, et le shader y met l'étoffe du fanion
export const JOUEUR = [.030, .125, .46], CHEF = [.090, .125, .46];
export const LARG = 768, HAUT = 512; // le drapeau : 3 de large pour 2 de haut, hampe à gauche
/* ---------- ce que l'on peut choisir ---------- */
// des teintes que les Anciens savaient faire ; le rouge franc est celui de l'ennemi, il ne sert qu'aux motifs et au dessin
export const TEINTES = { azur: ['Bleu d’Égypte', '#1b4a8f'], nuit: ['Bleu nuit', '#15213f'], mer: ['Mer', '#16697a'], malachite: ['Malachite', '#22603f'], olive: ['Olive', '#5f682a'], pourpre: ['Pourpre de Tyr', '#50204f'], ocre: ['Ocre jaune', '#c4952e'], ivoire: ['Lin', '#e9dcb8'], noir: ['Noir de fumée', '#191512'], or: ['Or', '#f0c660'], craie: ['Craie', '#fbf5e4'], argent: ['Argent', '#b4bbc4'], argile: ['Terre cuite', '#c06436'], garance: ['Garance', '#a5261a'] };
export const FONDS = ['azur', 'nuit', 'mer', 'malachite', 'olive', 'pourpre', 'ocre', 'ivoire', 'noir'], ENCRES = Object.keys(TEINTES);
// la même teinture sur une armée, au soleil : plus vive que sur le drapeau, et toujours loin du rouge de l'ennemi
const ETOFFES = { azur: JOUEUR, nuit: [.024, .040, .135], mer: [.004, .205, .275], malachite: [.004, .150, .048], olive: [.165, .205, .012], pourpre: [.185, .024, .215], ocre: [.72, .39, .035], ivoire: [.80, .72, .52], noir: [.030, .027, .027] };
export const FORMES_F = { droit: 'Droit', aronde: 'Queue d’aronde', pointe: 'Pointe', flamme: 'Flamme' };
export const BORDS = { grecque: 'Grecque', vagues: 'Vagues', filet: 'Filet', perles: 'Perles', lauriers: 'Feuilles', sans: 'Sans' };
export const PARTAGES = { uni: 'Uni', deux: 'Deux', bande: 'Bande', croix: 'Croix', quartiers: 'Quartiers', chevron: 'Chevron', rayons: 'Rayons', raies: 'Raies' };
export const CADRES = { rien: 'Seul', disque: 'Disque', anneau: 'Anneau', couronne: 'Couronne' };
// la toile fait 1500 sur 1000 ; le motif tient dans un cercle, et ce même cercle passe sur les boucliers et les capes
const TOILE = { droit: { P: [[0, 0], [1500, 0], [1500, 1000], [0, 1000]], c: [750, 500, 345] }, aronde: { P: [[0, 0], [1500, 0], [1190, 500], [1500, 1000], [0, 1000]], c: [630, 500, 345] }, pointe: { P: [[0, 0], [1080, 0], [1500, 500], [1080, 1000], [0, 1000]], c: [660, 500, 345] }, flamme: { P: [[0, 0], [1500, 500], [0, 1000]], c: [475, 500, 232] } };
export const centreDe = f => TOILE[f]?.c || TOILE.droit.c;
export const DEFAUT = { v: 1, forme: 'droit', fond: 'azur', second: 'nuit', partage: 'uni', bord: 'grecque', trait: 'or', motif: 'soleil', encre: 'or', cadre: 'rien', l: '', T: [] };
export const ENNEMI = { ...DEFAUT, forme: 'aronde', fond: 'garance', second: 'noir', bord: 'filet', motif: 'cheval', encre: 'or', trait: 'or' };

// une fiche venue du stockage ou d'un autre joueur est relue morceau par morceau : rien d'inattendu n'entre dans le jeu
export function relire(o) {
  const F = { ...DEFAUT, T: [] }; if (!o || typeof o !== 'object') return F; const un = (k, T) => { if (typeof o[k] === 'string' && Object.hasOwn(T, o[k])) F[k] = o[k]; };
  un('forme', FORMES_F); un('bord', BORDS); un('partage', PARTAGES); un('cadre', CADRES); un('motif', MOTIFS); for (const k of ['fond', 'second', 'trait', 'encre']) un(k, TEINTES); if (F.fond === 'garance') F.fond = 'azur'; if (F.second === 'garance') F.second = 'noir'; if (typeof o.l === 'string' && /^\p{Lu}$/u.test(o.l)) F.l = o.l;
  let n = 0; if (Array.isArray(o.T)) for (const t of o.T) { if (!t || !Array.isArray(t.P) || t.P.length < 3 || n + t.P.length > 24000) continue; const P = t.P.slice(0, t.P.length - t.P.length % 3).map(v => borne(Math.round(+v) || 0, -6000, 6000)); n += P.length; F.T.push({ c: Object.hasOwn(TEINTES, t.c) ? t.c : 'or', g: t.g ? 1 : 0, m: borne(t.m | 0, 0, 12), P }); }
  return F;
}
const lire = () => { try { return relire(JSON.parse(localStorage.getItem(CLE))); } catch { return relire(null); } };
export const copier = F => ({ ...F, T: F.T.map(t => ({ ...t, P: t.P.slice() })) });

/* ---------- peindre ---------- */
const P2 = {}, chemin = k => P2[k] ??= new Path2D(DESSINS[k][0]), T_ = k => TEINTES[k][1];
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const poly = (x, P) => { x.beginPath(); P.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); };
// le même contour, rentré de d
function rentrer(P, d) { const n = P.length, L = P.map((p, i) => { const q = P[(i + 1) % n], ux = q[0] - p[0], uy = q[1] - p[1], l = Math.hypot(ux, uy); return [p[0] - uy / l * d, p[1] + ux / l * d, ux / l, uy / l]; }); return L.map((b, i) => { const a = L[(i + n - 1) % n], k = a[2] * b[3] - a[3] * b[2]; if (Math.abs(k) < 1e-4) return [b[0], b[1]]; const t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / k; return [a[0] + a[2] * t, a[1] + a[3] * t]; }); }
// le partage des couleurs, autour du centre du motif : le même sur la toile, le bouclier et la cape
function partager(x, F, cx, cy, r) {
  const G = 4000, w = r * .62; x.fillStyle = T_(F.second); const B = (a, b, c, d) => x.fillRect(a, b, c, d);
  switch (F.partage) {
    case 'deux': B(cx, cy - G, G, 2 * G); break; case 'bande': B(cx - G, cy - w * .8, 2 * G, w * 1.6); break; case 'croix': B(cx - G, cy - w * .5, 2 * G, w); B(cx - w * .5, cy - G, w, 2 * G); break;
    case 'quartiers': B(cx, cy - G, G, G); B(cx - G, cy, G, G); break; case 'chevron': poly(x, [[cx - r * 3, cy + r * 3], [cx, cy - r * .1], [cx + r * 3, cy + r * 3], [cx + r * 3, cy + r * 1.9], [cx, cy - r * 1.2], [cx - r * 3, cy + r * 1.9]]); x.fill(); break;
    case 'rayons': for (let i = 0; i < 12; i++) { const a = (i + .25) / 12 * TAU, b = a + TAU / 24; poly(x, [[cx, cy], [cx + Math.cos(a) * G, cy + Math.sin(a) * G], [cx + Math.cos(b) * G, cy + Math.sin(b) * G]]); x.fill(); } break;
    case 'raies': for (let i = -9; i < 9; i++) if (i & 1) B(cx - G, cy + (i - .5) * r * .5, 2 * G, r * .5); break;
  }
}
// une frise qui suit le bord : chaque côté reçoit un nombre entier de dessins
function border(x, F, P) {
  if (F.bord === 'sans') return; x.save(); x.strokeStyle = x.fillStyle = T_(F.trait); x.lineJoin = 'miter'; x.lineCap = 'butt'; const trait = (d, w) => { x.lineWidth = w; poly(x, rentrer(P, d)); x.stroke(); };
  if (F.bord === 'filet') { trait(30, 26); trait(66, 9); x.restore(); return; } trait(14, 16); trait(112, 9);
  const Q = rentrer(P, 62), u = { grecque: 74, vagues: 84, perles: 58, lauriers: 82 }[F.bord], n = Q.length; for (let i = 0; i < n; i++) {
    const a = Q[i], b = Q[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = 40, N = Math.max(1, Math.round((l - 2 * g) / u)), s = (l - 2 * g) / N / u; x.save(); x.translate(...a); x.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); x.fillRect(-13, -13, 26, 26); x.translate(g, 0); x.scale(s, 1);
    for (let k = 0; k < N; k++) {
      if (F.bord === 'grecque') { x.lineWidth = 9.5; x.beginPath(); x.moveTo(0, 28); x.lineTo(0, -28); x.lineTo(56, -28); x.lineTo(56, 12); x.lineTo(24, 12); x.lineTo(24, -8); x.lineTo(38, -8); x.moveTo(-4.7, 28); x.lineTo(u + 4.7, 28); x.stroke(); }
      else if (F.bord === 'vagues') { x.beginPath(); x.moveTo(-1, 32); x.bezierCurveTo(24, 30, 18, -30, 58, -28); x.bezierCurveTo(88, -24, 80, 16, 54, 8); x.bezierCurveTo(70, 4, 66, -14, 50, -10); x.bezierCurveTo(34, -4, 48, 30, u + 1, 32); x.closePath(); x.fill(); }
      else if (F.bord === 'perles') { x.beginPath(); x.ellipse(u / 2, 0, 17 / s, 17, 0, 0, TAU); x.fill(); }
      else for (const e of [-1, 1]) { x.beginPath(); x.moveTo(6, 0); x.quadraticCurveTo(26, e * 38, 74, e * 27); x.quadraticCurveTo(54, e * 2, 6, 0); x.fill(); }
      x.translate(u, 0);
    } x.restore();
  } x.restore();
}
function couronne(x, r) { for (const e of [-1, 1]) { x.lineWidth = r * .035; x.beginPath(); x.arc(0, 0, r, Math.PI / 2, Math.PI / 2 - e * 2.62, e > 0); x.stroke(); for (let i = 0; i < 13; i++) { const a = Math.PI / 2 - e * (.20 + i * .195); for (const s of [-1, 1]) { x.save(); x.translate(Math.cos(a) * r, Math.sin(a) * r); x.rotate(a - e * Math.PI / 2 + s * .52); x.scale(r * .0105, r * .0105); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(9, -8, 25, 0); x.quadraticCurveTo(9, 8, 0, 0); x.fill(); x.restore(); } } } }
// un trait de la main : la pression fait l'épaisseur, le tracé passe en douceur par le milieu des points
export function tracer(x, t, de = 0) {
  const P = t.P, n = P.length / 3; x.globalCompositeOperation = t.g ? 'destination-out' : 'source-over'; x.strokeStyle = x.fillStyle = T_(t.c); x.lineCap = x.lineJoin = 'round'; const V = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], un = f => {
    if (n < 2) { const [a, b, w] = V(0); x.beginPath(); x.arc(...f(a, b), w / 2, 0, TAU); x.fill(); return; }
    for (let i = Math.max(1, de); i < n; i++) { const a = V(i - 1), b = V(i), c = i > 1 ? V(i - 2) : a, m0 = i > 1 ? [(c[0] + a[0]) / 2, (c[1] + a[1]) / 2] : a, m1 = i === n - 1 ? b : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; x.lineWidth = (a[2] + b[2]) / 2; x.beginPath(); x.moveTo(...f(m0[0], m0[1])); x.quadraticCurveTo(...f(a[0], a[1]), ...f(m1[0], m1[1])); x.stroke(); }
  };
  un((a, b) => [a, b]); if (t.m === 1) un((a, b) => [-a, b]); else if (t.m > 1) for (let k = 1; k < t.m; k++) { const c = Math.cos(k / t.m * TAU), s = Math.sin(k / t.m * TAU); un((a, b) => [a * c - b * s, a * s + b * c]); } x.globalCompositeOperation = 'source-over';
}
// motif, cadre et dessin, à plat, autour de (0, 0) ; le motif tient dans un rayon de 1000
export function motifPlat(x, F, sans) {
  const D = DESSINS[F.motif], e = T_(F.encre); x.fillStyle = x.strokeStyle = e; let k = 1;
  if (F.cadre === 'disque') { x.fillStyle = T_(F.trait); x.beginPath(); x.arc(0, 0, 1040, 0, TAU); x.fill(); x.fillStyle = e; k = .76; } else if (F.cadre === 'anneau') { x.lineWidth = 62; x.beginPath(); x.arc(0, 0, 1000, 0, TAU); x.stroke(); x.lineWidth = 22; x.beginPath(); x.arc(0, 0, 905, 0, TAU); x.stroke(); k = .74; } else if (F.cadre === 'couronne') { couronne(x, 980); k = .66; }
  if (F.motif === 'lettre') { x.save(); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `${1900 * k}px Stele, Georgia, serif`; const l = F.l || 'Κ', m = x.measureText(l), h = m.actualBoundingBoxAscent - m.actualBoundingBoxDescent; x.fillText(l, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, h / 2); x.restore(); }
  else if (D) { x.save(); x.rotate((D[1] || 0) * Math.PI / 180); const s = k * (F.motif === 'soleil' || F.motif === 'triskele' ? 4 : 3.8); x.scale(s, s); x.translate(-256, -256); x.fill(chemin(F.motif)); x.restore(); }
  if (!sans) for (const t of F.T) tracer(x, t);
}
// du fil sur du tissu : une ombre dessous, une arête claire en haut, une sombre en bas, et les points de broderie
const CA = {}, tampon = (k, w, h) => { const c = CA[k + w + 'x' + h] ??= toile(w, h), x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w, h); return [c, x]; };
const fil = (() => { let c; return () => { if (c) return c; c = toile(12, 12); const x = c.getContext('2d'); for (let i = -12; i < 24; i += 4) { x.lineWidth = 1.3; x.strokeStyle = 'rgba(20,8,0,.30)'; x.beginPath(); x.moveTo(i, 12); x.lineTo(i + 12, 0); x.stroke(); x.lineWidth = 1; x.strokeStyle = 'rgba(255,250,230,.26)'; x.beginPath(); x.moveTo(i + 1.8, 12); x.lineTo(i + 13.8, 0); x.stroke(); } return c; }; })();
export function broder(x, W, H, dessiner) {
  const [a, xa] = tampon('a', W, H), [b, xb] = tampon('b', W, H), e = Math.max(.8, H / 420); xa.save(); dessiner(xa); xa.restore(); const teint = c => { xb.setTransform(1, 0, 0, 1, 0, 0); xb.globalCompositeOperation = 'source-over'; xb.clearRect(0, 0, W, H); xb.drawImage(a, 0, 0); xb.globalCompositeOperation = 'source-in'; xb.fillStyle = c; xb.fillRect(0, 0, W, H); };
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); teint('rgba(14,6,0,.55)'); for (const [u, v, o] of [[2.2, 2.6, .45], [1.2, 3.4, .3], [3.2, 1.4, .3]]) { x.globalAlpha = o; x.drawImage(b, u * e, v * e); } x.globalAlpha = 1; teint('rgba(30,12,0,.8)'); x.drawImage(b, e, e); teint('rgba(255,248,222,.75)'); x.drawImage(b, -e * .8, -e * .8);
  xa.globalCompositeOperation = 'source-atop'; xa.setTransform(1, 0, 0, 1, 0, 0); xa.fillStyle = xa.createPattern(fil(), 'repeat'); xa.fillRect(0, 0, W, H); x.drawImage(a, 0, 0); x.restore();
}
const trame = (() => { let c; return () => { if (c) return c; c = toile(8, 8); const x = c.getContext('2d'); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = (i + j) & 1; x.fillStyle = v ? `rgba(255,250,235,${.05 + .035 * ((i * 7 + j * 3) % 5) / 4})` : `rgba(10,4,0,${.07 + .05 * ((i * 3 + j * 5) % 5) / 4})`; x.fillRect(i, j, 1, 1); } return c; }; })();
// l'atelier se ferme : les grandes toiles de travail sont rendues à l'appareil
export const ranger = () => { for (const k in CA) { CA[k].width = CA[k].height = 1; delete CA[k]; } };
export const tisser = (x, W, H) => { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = x.createPattern(trame(), 'repeat'); x.fillRect(0, 0, W, H); x.restore(); };

/* le drapeau entier, dans W × H (rapport 3:2) ; hors de la forme, rien */
export function peindreToile(x, W, H, F) {
  const k = H / 1000, { P, c: [cx, cy, r] } = TOILE[F.forme]; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.scale(k, k); x.fillStyle = T_(F.fond); x.fillRect(0, 0, 1500, 1000); partager(x, F, cx, cy, r); x.restore();
  broder(x, W, H, y => { y.scale(k, k); border(y, F, P); y.translate(cx, cy); y.scale(r / 1000, r / 1000); if (!F.T.some(t => t.g)) return motifPlat(y, F); const [m, z] = tampon('m', W, H); z.save(); z.setTransform(y.getTransform()); motifPlat(z, F); z.restore(); y.setTransform(1, 0, 0, 1, 0, 0); y.drawImage(m, 0, 0); }); tisser(x, W, H); // la gomme n'enlève que le motif et le dessin, jamais la bordure
  x.save(); x.setTransform(k, 0, 0, k, 0, 0); const g = x.createLinearGradient(0, 0, 44, 0); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(.7, 'rgba(0,0,0,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 44, 1000); x.globalCompositeOperation = 'destination-in'; x.fillStyle = '#000'; poly(x, P); x.fill(); x.restore();
}
/* le bouclier : le même cercle, plein cadre, avec un liseré ; peint, pas brodé */
export function peindreEcu(x, W, F, rond) {
  const k = W / 2, [m, z] = tampon('e', W, W); z.save(); z.setTransform(k * .00075, 0, 0, k * .00075, k, k); motifPlat(z, F); z.restore(); x.save(); x.setTransform(k, 0, 0, k, k, k); x.fillStyle = T_(F.fond); x.fillRect(-1, -1, 2, 2); partager(x, F, 0, 0, .74); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(m, 0, 0); x.restore();
  x.save(); x.setTransform(k, 0, 0, k, k, k); x.strokeStyle = T_(F.trait); x.lineWidth = .045; x.beginPath(); x.arc(0, 0, .945, 0, TAU); x.stroke(); if (rond) { x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); } x.restore();
}
/* la cape : tout le drap, motif au milieu du dos */
export function peindreCape(x, W, H, F) {
  const r = W * .36, cy = H * .40; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = T_(F.fond); x.fillRect(0, 0, W, H); partager(x, F, W / 2, cy, r); x.restore(); broder(x, W, H, y => { y.translate(W / 2, cy); y.scale(r / 1000, r / 1000); motifPlat(y, F); });
}

/* ---------- ce que le jeu en voit : des textures qui changent sur place ---------- */
export let fanion = lire();
const tex = (w, h) => { const c = toile(w, h), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.x = c.getContext('2d'); return t; };
const TX = {}; export const couleursFanion = { fond: new THREE.Color(), second: new THREE.Color(), trait: new THREE.Color() };
// camp 1 : la cité du joueur ; 0 : l'ennemi. Hampe à u = 0, haut à v = 1, la forme dans l'alpha
export function texDrapeau(camp) { const k = camp ? 'mien' : 'sien'; if (!TX[k]) { TX[k] = tex(LARG, HAUT); peindreToile(TX[k].x, LARG, HAUT, camp ? fanion : ENNEMI); } return TX[k]; }
export function texEcu() { if (!TX.ecu) { TX.ecu = tex(512, 512); TX.ecu.flipY = false; peindreEcu(TX.ecu.x, 512, fanion); } return TX.ecu; }
export function texCape() { if (!TX.cape) { TX.cape = tex(384, 512); TX.cape.flipY = false; peindreCape(TX.cape.x, 384, 512, fanion); } return TX.cape; }
// l'habit de l'armée : la tunique et le tapis de selle, celui du chef, le panache (la seconde couleur si le fanion en montre deux), le liseré
export const habits = { tenue: new THREE.Vector3(), chef: new THREE.Vector3(), panache: new THREE.Vector3(), lis: new THREE.Vector3() };
const vetir = () => { const e = ETOFFES[fanion.fond] || JOUEUR, H = habits, c = couleursFanion.trait; H.tenue.set(...e); H.chef.set(...(e === JOUEUR ? [.10, .24, .62] : e)).multiplyScalar(e === JOUEUR ? 1 : 1.18); H.panache.set(...(fanion.partage === 'uni' ? e : ETOFFES[fanion.second] || e)); H.lis.set(c.r, c.g, c.b).multiplyScalar(.8); };
export const uHabits = { uMien: { value: new THREE.Vector3(...JOUEUR) }, uChef: { value: new THREE.Vector3(...CHEF) }, uHab: { value: habits.tenue }, uHabC: { value: habits.chef }, uPan: { value: habits.panache }, uLis: { value: habits.lis } };
export const DECL_HABITS = 'uniform vec3 uMien, uChef, uHab, uHabC, uPan, uLis;', LIRE_HABITS = 'vec3 eq = vec3(vInst.z, floor(vInst.y)/255., fract(vInst.y)), pan = eq; bool mien = distance(eq, uMien) < .012, chef = distance(eq, uChef) < .012; if(mien || chef){ eq = mien ? uHab : uHabC; pan = uPan; }';
const suivis = new Set();
function rafraichir() {
  if (TX.mien) { peindreToile(TX.mien.x, LARG, HAUT, fanion); TX.mien.needsUpdate = true; } if (TX.ecu) { peindreEcu(TX.ecu.x, 512, fanion); TX.ecu.needsUpdate = true; } if (TX.cape) { peindreCape(TX.cape.x, 384, 512, fanion); TX.cape.needsUpdate = true; }
  couleursFanion.fond.set(T_(fanion.fond)); couleursFanion.second.set(T_(fanion.second)); couleursFanion.trait.set(T_(fanion.trait)); vetir(); ranger(); for (const f of suivis) f(fanion);
}
export const suivreFanion = f => { suivis.add(f); return () => suivis.delete(f); };
// hisser un fanion : il devient celui de la cité, partout et tout de suite ; `garder` l'écrit sur l'appareil
export function hisser(F, garder) { fanion = relire(F); rafraichir(); if (garder) try { localStorage.setItem(CLE, JSON.stringify(fanion)); } catch { } return fanion; }
// après une partie chez un ami, chacun retrouve le sien
export const reprendreFanion = () => { fanion = lire(); rafraichir(); };
rafraichir(); if (typeof document !== 'undefined') document.fonts?.load('80px Stele', 'ΚΩ').then(() => { if (fanion.motif === 'lettre') rafraichir(); }).catch(() => { });
