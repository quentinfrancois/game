// Savoir d'un coup d'œil qui l'on commande : un seul trait d'or cerne la troupe entière, son nom et son nombre au-dessus.
import * as THREE from '../lib/three.module.min.js';
import { hauteur } from './monde.js';
import { uni } from './nature.js';
import { PATHS as FORMES_ } from './etendards.js';

const K = 64, MAX = 30, S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v, U = Array.from({ length: K }, (_, i) => [S(i / K * 6.28319), C(i / K * 6.28319)]);
const matiere = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -14, uniforms: { uN: uni.nuit },
  vertexShader: 'attribute vec4 aC; attribute vec3 aV; varying vec4 vC; varying vec3 vV; void main(){ vC = aC; vV = aV; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  // aV : travers (-2 dedans, -1..1 le trait), longueur, tirets
  fragmentShader: `varying vec4 vC; varying vec3 vV; uniform float uN; void main(){ float v = vV.x, t = 0., o = 0., d = 0.; float w = max(fwidth(v), 1e-4);
 if(v >= -1.02){ float a = abs(v); t = 1.-smoothstep(.40-w*.4, .40+w, a); if(vV.z > .5) t *= smoothstep(.40,.47,abs(fract(vV.y/vV.z)-.5)+.20); o = (1.-smoothstep(.45,1.,a))*(1.-t)*(vV.z > .5 ? .16 : .42); if(v < 0.) d = .17*(1.-t); } else { float k = clamp(v+2., 0., 1.); d = .17*k*k; }
 vec3 c = vC.rgb*mix(1., .74, uN); float a = t+o+d*(1.-o)*(1.-t); if(a*vC.a < .01) discard; vec3 q = (c*t+vec3(.07,.04,.02)*o+c*d*(1.-o)*(1.-t))/max(a,1e-4); gl_FragColor = vec4(q, a*vC.a); }` });

class Contours {
  constructor(sc) {
    this.sc = sc; const n = MAX * (K + 1) * 3, g = this.g = new THREE.BufferGeometry(), ix = []; this.p = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.c = new THREE.BufferAttribute(new Float32Array(n * 4), 4); this.v = new THREE.BufferAttribute(new Float32Array(n * 3), 3); for (const a of [this.p, this.c, this.v]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('aC', this.c); g.setAttribute('aV', this.v);
    for (let l = 0; l < MAX; l++) for (let i = 0; i < K; i++) { const a = (l * (K + 1) + i) * 3; for (const e of [0, 1]) ix.push(a + e, a + e + 1, a + e + 3, a + e + 1, a + e + 4, a + e + 3); } g.setIndex(ix); this.m = new THREE.Mesh(g, matiere()); this.m.frustumCulled = false; this.m.renderOrder = 3; this.m.userData.mobile = true; this.n = 0; sc.add(this.m);
  }
  // P : le tour, dans l'ordre ; w : demi-largeur du trait ; f : largeur du voile intérieur ; tir : longueur des tirets
  tracer(P, w, col, al, f = 1.5, tir = 0) {
    if (this.n >= MAX) return; const o = this.n++ * (K + 1) * 3, p = this.p.array, c = this.c.array, v = this.v.array; let l = 0; for (let i = 0; i <= K; i++) { const q = P[i % K], a = P[(i + K - 1) % K], b = P[(i + 1) % K]; let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const d = Math.hypot(nx, nz); if (d < 1e-4) [nx, nz] = U[i % K]; else { nx /= d; nz /= d; if (nx * U[i % K][0] + nz * U[i % K][1] < 0) { nx = -nx; nz = -nz; } } if (i) { const r = P[i - 1]; l += Math.hypot(q[0] - r[0], q[1] - r[1]); }
      for (let e = 0; e < 3; e++) { const k = (o + i * 3 + e), u = e === 0 ? w : e === 1 ? -w : -w - f, x = q[0] + nx * u, z = q[1] + nz * u; p[k * 3] = x; p[k * 3 + 1] = Math.max(.02, hauteur(x, z)) + .09; p[k * 3 + 2] = z; c[k * 4] = col[0]; c[k * 4 + 1] = col[1]; c[k * 4 + 2] = col[2]; c[k * 4 + 3] = al; v[k * 3] = 1 - e * (e === 2 ? 1.5 : 2); v[k * 3 + 1] = l; v[k * 3 + 2] = tir; if (e === 2) v[k * 3] = -2; } }
  }
  cercle(x, z, r, w, col, al, f, tir) { this.tracer(U.map(([a, b]) => [x + a * r, z + b * r]), w, col, al, f, tir); }
  finir() { this.g.setDrawRange(0, this.n * K * 12); this.m.visible = this.n > 0; if (this.n) for (const a of [this.p, this.c, this.v]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * (K + 1) * 3 * a.itemSize); a.needsUpdate = true; } this.n = 0; }
}

// le tour d'une troupe : ses hommes, un pas plus loin. Les isolés, tombés ou projetés, n'y comptent pas
function entourer(b, G, dt) {
  const l = b.jeu?.loupe || 1, pad = (b.T.titan ? 3.4 : b.T.geant ? 2.2 : b.T.char ? 3.0 : b.cav || b.membres[0]?.monte ? 1.75 : b.membres.length < 2 ? 1.15 : 1.25) * l, M = []; let cx = 0, cz = 0; for (const a of b.membres) if (a.etat === 'vif') M.push(a); if (!M.length) return null; for (const a of M) { cx += a.x / M.length; cz += a.z / M.length; }
  if (M.length > 5) { const D = M.map(a => Math.hypot(a.x - cx, a.z - cz)).sort((p, q) => p - q), m = D[D.length >> 1] * 2.3 + 3; let n = 0, x = 0, z = 0; for (let i = M.length; i--;) { if (Math.hypot(M[i].x - cx, M[i].z - cz) > m) M.splice(i, 1); } for (const a of M) { x += a.x; z += a.z; n++; } cx = x / n; cz = z / n; }
  const T = G.T ??= U.map(() => [0, 0]); for (let k = 0; k < K; k++) { const [u, v] = U[k]; let m = -1e9, r = M[0]; for (const a of M) { const d = a.x * u + a.z * v; if (d > m) { m = d; r = a; } } T[k][0] = r.x + u * pad; T[k][1] = r.z + v * pad; }
  if (!G.P) { G.P = T.map(([x, z]) => [cx + (x - cx) * 1.35, cz + (z - cz) * 1.35]); G.x = cx; G.z = cz; } const dx = cx - G.x, dz = cz - G.z, k = 1 - Math.exp(-dt * 9), loin = Math.hypot(dx, dz) > 14; G.x = cx; G.z = cz; for (let i = 0; i < K; i++) { const p = G.P[i], t = T[i]; if (loin) { p[0] = t[0]; p[1] = t[1]; continue; } p[0] += dx; p[1] += dz; p[0] += (t[0] - p[0]) * k; p[1] += (t[1] - p[1]) * k; } return G.P;
}

const OR = [1.0, .84, .44], BRAISE = [1.0, .43, .16], ROUGE = [.95, .20, .12], PAST = {};
const FONDS = { attaque: ['#ff7a38', '#a02408'], defense: ['#4f93cf', '#1a4368'], explore: ['#8a9c54', '#3c4a20'] }, SIGNE = { attaque: 'glaives', defense: 'boucliers', explore: 'marcheP' };
// la même pastille que sur le bouton : même couleur, même signe
export function pastille(k) { if (PAST[k]) return PAST[k]; const [a, b] = FONDS[k], i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 48 48"><defs><radialGradient id="g" cx="38%" cy="30%" r="70%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><circle cx="24" cy="24" r="23.400" fill="#140b06"/><circle cx="24" cy="24" r="22" fill="#ffd98a"/><circle cx="24" cy="24" r="19.800" fill="#140b06"/><circle cx="24" cy="24" r="18.600" fill="url(#g)"/><g transform="translate(24 24) scale(1.020) translate(-12 -12)" fill="#fff3d6">${FORMES_[SIGNE[k]]}</g></svg>`); return PAST[k] = i; }

export const Selection = {
  contours_() { if (this.cont_?.sc === this.jeu.sc) return this.cont_; if (this.cont_) this.cont_.sc.remove(this.cont_.m); return this.cont_ = new Contours(this.jeu.sc); },
  // largeur du trait : toujours aussi lisible, de près comme de loin
  trait_() { return borne(this.cam.d * .0038, .09, .46) * (this.H < 520 || this.W < 520 ? 1.35 : 1); },
  majContours(dt) {
    const Z = this.contours_(), D = this.dress, w = this.trait_(); if (D) for (const [b, k] of D) { if (b.civ || b.haut || b.mort) { b.elu = 0; continue; } const G = b.tour_ ??= {}; const P = entourer(b, G, dt); if (!P) continue; const t = 1 - (1 - k) ** 3, n = (performance.now() - (b.choisi_ || 0)) / 1000; Z.tracer(P, w, OR, t, 1.6 + w); b.elu = this.sel.has(b) ? Math.max(0, .85 * (1 - n / .7)) : 0; if (k <= 0) b.tour_ = null; }
    const v = this.sousPencil(); if (v && !v.civ && !v.haut && !this.sel.has(v)) { const P = entourer(v, v.tour_ ??= {}, dt); if (P) Z.tracer(P, w * .7, OR, .45, .8); }
    this.zonesPilon?.(Z, w, dt); Z.finir();
  },
  // au-dessus de la troupe choisie : son nom et ce qu'il en reste
  plaque(x, b, px, py, r) {
    const n = b.membres.length, L = this.sel.size, t = b.T.hero ? b.T.nom : L > 4 ? '' + n : `${b.T.nom}  ${n}`; if (b.T.hero && L > 4) return; const f = this.H < 520 ? 13 : 16; x.font = `${f}px Stele,Georgia,serif`; x.textAlign = 'center'; const l = x.measureText(t).width + f * 1.1, h = f * 1.5, y = py - r - h - 5; x.beginPath(); x.roundRect(px - l / 2, y, l, h, h / 2); x.fillStyle = 'rgba(26,12,7,.86)'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = '#ffd98a'; x.stroke(); x.fillStyle = '#ffeec6'; x.fillText(t, px, y + h * .70);
  },
  posturePlace(x, b, px, py, r) { const k = b.fougue > 0 ? 'attaque' : b.mode === 'defense' ? 'defense' : null; if (!k) return; const i = pastille(k); if (i.complete && i.naturalWidth) x.drawImage(i, px - r, py - r, r * 2, r * 2); },
};
export { BRAISE, ROUGE, OR };
