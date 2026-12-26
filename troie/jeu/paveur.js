// Paver du doigt : on glisse, les pavés tombent sous le doigt et s'enfoncent dans le sol. Une boucle refermée devient une place.
import * as THREE from '../lib/three.module.min.js';
import { sol, bloque, hauteur, LX, LZ, BX, BZ, TROIE, PJ } from './monde.js';
import { PAVE } from './reseau.js';
import { routes } from './bataille.js';
import { cerner, aire, contour, dedans, PAN } from './places.js';

const NL = LX * 2 + 1, id = (x, z) => (z + LZ) * NL + x + LX, R = Math.random, borne = (v, a, b) => v < a ? a : v > b ? b : v, r1 = v => Math.round(v * 10) / 10, PRIX = .09;
const bande = (a, b, w, f) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1e-6; for (let z = Math.floor(Math.min(a[1], b[1]) - w); z <= Math.max(a[1], b[1]) + w; z++) for (let x = Math.floor(Math.min(a[0], b[0]) - w); x <= Math.max(a[0], b[0]) + w; x++) { const t = borne(((x - a[0]) * dx + (z - a[1]) * dz) / L, 0, 1); if (Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) <= w) f(x, z); } };
export const oublierPaves = () => PJ.fill(0);

/* ----- ce que la partie en sait ----- */
export const Paves = {
  pavableIci(x, z) { return Math.abs(x) < BX && z > -BZ + 4 && Math.abs(z) < LZ - 2 && sol(x, z) > .4 && !(this.grec && Math.hypot(x - TROIE.x, z - TROIE.z) < TROIE.r + 12); },
  // un pas de plus : ce qui est déjà pavé ne coûte rien ; false quand la pierre manque
  poserPas_(a, b, w, gratuit) {
    const N = []; bande(a, b, w, (x, z) => { const k = id(x, z); if (!PAVE[k] && this.pavableIci(x, z) && (gratuit || !bloque(x, z))) N.push(k, x, z); }); if (!gratuit) { const p = (this.pavR || 0) + N.length / 3 * PRIX, n = Math.floor(p); if (n > this.pierre) return false; this.pierre -= n; this.pavR = p - n; }
    for (let i = 0; i < N.length; i += 3) { PAVE[N[i]] = 1; routes.noter(N[i + 1], N[i + 2]); } bande(a, b, w, (x, z) => { if (PAVE[id(x, z)]) PJ[id(x, z)] = 1; });
    if (N.length) { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; for (const q of this.arbresSous(x, z, w + 1)) gratuit === 'net' ? this.effacer(q) : this.abattre(q, true); this.eauSale = true; } return true;
  },
  gommerPas_(a, b, w) { bande(a, b, w, (x, z) => { const k = id(x, z); if (PJ[k]) { PJ[k] = 0; PAVE[k] = 0; } }); this.eauSale = true; },
  poserPan_(P, q, gratuit) { // un carré de la place ; petit, il restera dégagé
    const N = [], garde = aire(P) < 1100; for (let z = q.z0; z < q.z0 + PAN; z++) for (let x = q.x0; x < q.x0 + PAN; x++) if (dedans(P, x, z) && !PAVE[id(x, z)] && this.pavableIci(x, z) && (gratuit || !bloque(x, z))) N.push(x, z); if (!gratuit) { const p = (this.pavR || 0) + N.length / 2 * PRIX, n = Math.floor(p); if (n > this.pierre) return false; this.pierre -= n; this.pavR = p - n; }
    for (let i = 0; i < N.length; i += 2) { PAVE[id(N[i], N[i + 1])] = 1; if (garde) PJ[id(N[i], N[i + 1])] = 1; routes.noter(N[i], N[i + 1]); } for (const t of this.arbresSous(q.x0 + PAN / 2, q.z0 + PAN / 2, PAN * .7)) if (dedans(P, t.x, t.z)) gratuit === 'net' ? this.effacer(t) : this.abattre(t, true); this.eauSale = true; return true;
  },
  // le trait achevé entre dans les annales : sauvegarde et autres joueurs le retrouvent
  paverTrait(T) { if (typeof T === 'string') T = JSON.parse(T); const L = this.paves ??= []; if (L.some(q => q.id === T.id)) return; L.push(T); if (this.pavVu !== T.id) this.rejouerTrait(T, false); },
  rejouerTrait(T, gratuit) {
    const M = this.M, P = []; for (let i = 0; i < T.P.length; i += 2) P.push([T.P[i], T.P[i + 1]]);
    if (T.z) { for (const q of this.pansDe(P)) { if (!this.poserPan_(P, q, gratuit)) break; M.placer((x, z) => contour(P, x, z), q.x0, q.z0, PAN); } return; }
    if (P.length === 1) P.push([P[0][0] + .1, P[0][1]]); for (let i = 1; i < P.length; i++) { if (T.g) { this.gommerPas_(P[i - 1], P[i], T.w); M.depaver(P[i - 1], P[i], T.w); } else { if (!this.poserPas_(P[i - 1], P[i], T.w, gratuit)) { T.P.length = i * 2; break; } M.paver(P[i - 1], P[i], T.w); } }
  },
};

/* ----- sous le doigt ----- */
const TAILLES = { ruelle: ['Ruelle', 1.5, 6], rue: ['Rue', 2.5, 10], avenue: ['Avenue', 4.2, 15] };
export const Paveur = {
  commencerPavage() {
    this.fermerMenu(); this.finPose(); this.finTrace(); this.finPavage(); const N = 520, g = new THREE.CylinderGeometry(.5, .56, .30, 7).translate(0, .15, 0), m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .9 }), N), c = new THREE.Color(); for (let i = 0; i < N; i++) { const k = .80 + R() * .35; m.setColorAt(i, c.setRGB(.27 * k, .245 * k, .195 * k)); } m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; this.jeu.sc.add(m);
    this.pave_ = { outil: this.outilP || 'rue', m, L: [], a: [], auto: [], pans: [], o: new THREE.Object3D(), peint: 0, tS: 0, d0: this.jeu.pierre, T: null }; this.lacher(); this.cam.td = borne(this.cam.td, 34, 74); document.body.classList.add('pose', 'pavage'); $('pose').hidden = false;
    $('pose').innerHTML = `<div><b>Paver</b><small></small></div><span class="calibres">${Object.entries(TAILLES).map(([k, [n, , r]]) => `<button data-p="${k}" aria-label="${n}" title="${n}"><i style="--r:${r}px"></i><span>${n}</span></button>`).join('')}<button data-p="gomme" aria-label="Gomme" title="Gomme">${this.ico('gomme')}<span>Gomme</span></button></span><button data-p="relier" id="pRelie" title="Relier tous les bâtiments">${this.ico('trait')}<span>Relier</span></button><button data-p="fini" id="pOui">${this.ico('valide')}<span>Fini</span></button>`;
    $('pose').onclick = e => { const b = e.target.closest('button[data-p]'), t = this.pave_; if (!b || !t) return; const k = b.dataset.p; if (k === 'fini') { this.son.jouer('valider'); return this.finPavage(); } if (k === 'relier') return this.relierTout(); t.outil = this.outilP = k; this.son.jouer('choix'); this.etatPavage(); }; this.etatPavage();
  },
  etatPavage(mot) { const t = this.pave_; if (!t) return; for (const b of $('pose').querySelectorAll('.calibres button')) b.setAttribute('aria-pressed', b.dataset.p === t.outil); $('pose').querySelector('small').textContent = mot || (t.outil === 'gomme' ? 'Glisse le doigt pour retirer tes pavés' : 'Glisse le doigt : la rue se pave. Referme une boucle : elle devient une place'); },
  finPavage() { const t = this.pave_; if (!t) return; this.finTrait(); for (const q of t.auto) this.jeu.pavVu = 0; t.auto.length = 0; while (t.a.length) this.peindrePas(t.a.shift()); while (t.pans.length) this.poserUnPan(t); this.jeu.sc.remove(t.m); t.m.geometry.dispose(); t.m.material.dispose(); this.pave_ = null; $('pose').hidden = true; $('pose').onclick = null; document.body.classList.remove('pose', 'pavage'); },
  largeur(t) { return t.outil === 'gomme' ? 2.6 : TAILLES[t.outil][1]; },
  // un trait commence, avance, s'achève
  debutTrait(px, py) { const t = this.pave_, p = this.sol(px, py); t.T = { id: Math.floor(R() * 1e9), w: this.largeur(t) * ([...this.touches.values()].some(p => p.stylet && p.couche) ? 1.8 : 1), P: [r1(p[0]), r1(p[1])], ...(t.outil === 'gomme' ? { g: 1 } : {}) }; t.p = p; t.l = 0; this.jeu.pavVu = t.T.id; t.sec = false; this.avancerTrait(p[0] + .05, p[1], true); },
  suiteTrait(px, py) { const t = this.pave_; if (!t?.T) return; const [x, z] = this.sol(px, py); let n = 0; while (t.T && n++ < 14) { const dx = x - t.p[0], dz = z - t.p[1], d = Math.hypot(dx, dz), pas = Math.max(1.0, t.T.w * .42); if (d < pas) break; const k = Math.min(1, pas * 1.25 / d); this.avancerTrait(t.p[0] + dx * k, t.p[1] + dz * k); } },
  avancerTrait(x, z, dab) {
    const t = this.pave_, T = t.T, j = this.jeu, a = t.p, b = [x, z]; if (T.P.length > 800) return this.finTrait(); if (T.g) j.gommerPas_(a, b, T.w); else if (!j.poserPas_(a, b, T.w)) { if (!t.sec) { t.sec = true; this.son.jouer('non'); this.message('Plus assez de pierre : envoie des carriers.'); } return this.finTrait(); }
    if (!dab) { T.P.push(r1(x), r1(z)); t.l += Math.hypot(x - a[0], z - a[1]); } t.p = b; t.a.push({ a, b, w: T.w, g: T.g, t: T.g ? .02 : .20 }); this.semerPaves(a, b, T.w, T.g); if (this.sons_()) this.son.jouer(T.g ? 'pioche' : 'dalle', x, z); if (!T.g && t.l > 26) this.boucler(t, Math.max(3.4, T.w * 1.3));
  },
  sons_() { const n = performance.now(); if (n - (this.tDalle || 0) < 85) return false; this.tDalle = n; return true; },
  // le doigt revient à son départ : la boucle se ferme
  boucler(t, tol) { const T = t.T, P = []; for (let i = 0; i < T.P.length; i += 2) P.push([T.P[i], T.P[i + 1]]); const n = P.length, u = P[n - 1]; let i0 = -1; for (let i = 0; i < n - 8; i++) if (Math.hypot(P[i][0] - u[0], P[i][1] - u[1]) < tol) { const S = aire(P.slice(i)); if (S > 34 && S / (n - i) > 3) { i0 = i; break; } } if (i0 < 0) return false; const Q = cerner(P.slice(i0), 1); if (Q.length < 5) return false; this.finTrait(true); this.remplir(Q); return true; },
  finTrait(sans) { const t = this.pave_, T = t?.T; if (!T) return; if (!sans && !T.g && t.l > 22 && this.boucler(t, 9)) return; t.T = null; this.jeu.paverTrait(JSON.stringify(T)); },
  remplir(Q) { const t = this.pave_, j = this.jeu, T = { id: Math.floor(R() * 1e9), z: 1, P: Q.flat().map(r1) }, P = []; for (let i = 0; i < T.P.length; i += 2) P.push([T.P[i], T.P[i + 1]]); const L = j.pansDe(P); if (L.length > 120) return this.message('Place trop grande : fais-la en deux fois.'); t.pans.push(...L.map(q => ({ q, P, T }))); this.son.jouer('pose'); navigator.vibrate?.(12); const x = P.reduce((s, p) => s + p[0], 0) / P.length, z = P.reduce((s, p) => s + p[1], 0) / P.length; this.fx.onde(x, z, Math.sqrt(aire(P) / 3), [1, .86, .5], 1.1); },
  poserUnPan(t) { const { q, P, T } = t.pans.shift(), j = this.jeu; j.pavVu = T.id; const ok = j.poserPan_(P, q); if (ok) { this.jeu.M.placer((x, z) => contour(P, x, z), q.x0, q.z0, PAN); for (let i = 0; i < 9; i++) { const x = q.x0 + R() * PAN, z = q.z0 + R() * PAN; if (dedans(P, x, z)) this.unPave(x, z, R() * .1, 1.35); } if (this.sons_()) this.son.jouer('dalle', q.x, q.z); } else { this.son.jouer('non'); this.message('Plus assez de pierre pour finir la place.'); t.pans = t.pans.filter(o => o.T !== T); } if (!t.pans.some(o => o.T === T)) j.paverTrait(JSON.stringify(T)); },
  relierTout() { const t = this.pave_, j = this.jeu, M = j.toutRelier('route'); if (!M.length) { this.son.jouer('non'); return this.message('Tous les bâtiments proches ont déjà leur rue.'); } this.son.jouer('ordre'); for (const P of M) t.auto.push({ P, i: 1, u: 0, T: { id: Math.floor(R() * 1e9), w: TAILLES.rue[1], P: [r1(P[0][0]), r1(P[0][1])] } }); const F = M.flat(), x = F.reduce((s, p) => s + p[0], 0) / F.length, z = F.reduce((s, p) => s + p[1], 0) / F.length; this.viser(x, z + 6, Math.max(this.cam.td, 70)); },
  // les pavés qui tombent
  unPave(x, z, att = 0, e = 1) { const L = this.pave_.L; if (L.length > 510) L.shift(); L.push({ x, z, y: hauteur(x, z), t: -att, h: 1.5 + R() * 1.1, r: R() * 6.28, e: (.55 + R() * .5) * e, q: R() - .5 }); },
  semerPaves(a, b, w, g) { if (g) { for (let i = 0; i < 4; i++) this.fx.poussiere(a[0] + (R() - .5) * w * 2, hauteur(...a) + .1, a[1] + (R() - .5) * w * 2, (R() - .5), .8, (R() - .5)); return; } const n = Math.round(3 + w * 2.2); for (let i = 0; i < n; i++) { const u = R(), s = (R() - .5) * 2 * w * .92, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; this.unPave(a[0] + (b[0] - a[0]) * u - (b[1] - a[1]) / l * s, a[1] + (b[1] - a[1]) * u + (b[0] - a[0]) / l * s, R() * .07); } },
  peindrePas(q) { q.g ? this.jeu.M.depaver(q.a, q.b, q.w) : this.jeu.M.paver(q.a, q.b, q.w); },
  majPavage(dt) {
    const t = this.pave_; if (!t) return; const j = this.jeu; for (const q of t.a) q.t -= dt; if ((t.peint -= dt) <= 0) { t.peint = .07; let n = 0; while (t.a.length && t.a[0].t <= 0 && n++ < 12) this.peindrePas(t.a.shift()); }
    if (t.pans.length && (t.tP = (t.tP || 0) - dt) <= 0) { t.tP = .05; this.poserUnPan(t); }
    if (t.auto.length) { let v = dt * 34; while (v > 0 && t.auto.length) { const q = t.auto[0], P = q.P, a = P[q.i - 1], b = P[q.i]; if (!b) { t.auto.shift(); j.pavVu = q.T.id; j.paverTrait(JSON.stringify(q.T)); continue; } const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || .01, s = Math.min(1, q.u + 1.6 / l), A = [a[0] + (b[0] - a[0]) * q.u, a[1] + (b[1] - a[1]) * q.u], B = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]; if (!j.poserPas_(A, B, q.T.w)) { this.son.jouer('non'); this.message('Plus assez de pierre pour tout relier.'); for (const o of t.auto) if (o.T.P.length > 2) { j.pavVu = o.T.id; j.paverTrait(JSON.stringify(o.T)); } t.auto.length = 0; break; } q.T.P.push(r1(B[0]), r1(B[1])); t.a.push({ a: A, b: B, w: q.T.w, t: .2 }); this.semerPaves(A, B, q.T.w); if (this.sons_()) this.son.jouer('dalle', ...B); v -= l * (s - q.u); if (s >= 1) { q.i++; q.u = 0; } else q.u = s; } }
    let k = 0; const o = t.o; t.L = t.L.filter(p => { p.t += dt; const c = p.t; if (c > .95) return false; if (c < 0) return true; const f = c / .20, y = f < 1 ? p.h * (1 - f * f) : c < .30 ? .10 * Math.sin((c - .2) / .1 * Math.PI) : 0, s = c > .5 ? 1 - (c - .5) / .45 : 1; if (f >= 1 && !p.b) { p.b = 1; if (R() < .22) this.fx.poussiere(p.x, p.y + .05, p.z, 0, .3, 0); } o.position.set(p.x, p.y + y - .16 - (1 - s) * .16, p.z); o.rotation.set(f < 1 ? (1 - f) * p.q * 2 : 0, p.r + (f < 1 ? (1 - f) * 2 : 0), f < 1 ? (1 - f) * p.q : 0); o.scale.set(p.e, p.e * (.35 + .65 * s), p.e * .82); o.updateMatrix(); if (k < 520) t.m.setMatrixAt(k++, o.matrix); return true; }); t.m.count = k; t.m.instanceMatrix.needsUpdate = true;
  },
};
const $ = i => document.getElementById(i);
