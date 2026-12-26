// Les troupes choisies se reconnaissent à un signe d'or, au choix : flamme, enseigne, bannière, laurier ou lumière.
import * as THREE from '../lib/three.module.min.js';
import { Bati, matDore, matBati, OR } from './bati.js';
import { hauteur } from './monde.js';
import { uni } from './nature.js';
import { temps } from './troupes.js';

const MAX = 22, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v;
const V = new THREE.Vector3(), W = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), EU = new THREE.Euler();
export const SIGNE = { v: 'lumiere' }; try { const v = localStorage.getItem('kleos-signe'); if (v) SIGNE.v = v; } catch { }

/* ----- les étoffes, brodées sur une toile puis pliées par le vent et éclairées par le soleil ----- */
const matOr = matBati.clone(); matOr.onBeforeCompile = matDore.onBeforeCompile; matOr.customProgramCacheKey = matBati.customProgramCacheKey; matOr.emissive.setRGB(.30, .165, .030); // un or qui garde sa lumière, même à l'ombre
const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
const soleil = (x, u, v, r, c) => { x.fillStyle = c; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, l = i % 2 ? r * .74 : r; x.beginPath(); x.moveTo(u + Math.sin(a - .115) * r * .42, v - Math.cos(a - .115) * r * .42); x.lineTo(u + Math.sin(a) * l, v - Math.cos(a) * l); x.lineTo(u + Math.sin(a + .115) * r * .42, v - Math.cos(a + .115) * r * .42); x.fill(); } x.beginPath(); x.arc(u, v, r * .34, 0, TAU); x.fill(); };
const fils = (x, w, h) => { x.globalAlpha = .07; for (let i = 0; i < w; i += 3) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect(i, 0, 1, h); } for (let j = 0; j < h; j += 3) { x.fillStyle = j % 2 ? '#000' : '#fff'; x.fillRect(0, j, w, 1); } x.globalAlpha = 1; };
const grecque = (x, u, v, w, p, c) => { x.strokeStyle = c; x.lineWidth = p * .13; x.beginPath(); for (let i = 0; i < Math.round(w / p); i++) { const a = u + i * p; x.moveTo(a, v + p * .8); x.lineTo(a, v + p * .1); x.lineTo(a + p * .78, v + p * .1); x.lineTo(a + p * .78, v + p * .58); x.lineTo(a + p * .36, v + p * .58); x.lineTo(a + p * .36, v + p * .36); x.moveTo(a, v + p * .8); x.lineTo(a + p, v + p * .8); } x.stroke(); };
const etoffe = (t, onde) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { uMa: { value: t }, uT: temps, uP: { value: 0 }, uK: { value: 1 }, uS: uni.soleil, uN: uni.nuit, uD: uni.dore }, vertexShader: `uniform float uT, uP; varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vec3 p = position; float t = uT+uP; ${onde} vec4 w = modelMatrix*vec4(p,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform sampler2D uMa; uniform vec3 uS; uniform float uN, uD, uK; varying vec2 vU; varying vec3 vP; void main(){ vec4 m = texture2D(uMa, vU); if(m.a < .45) discard; vec3 n = normalize(cross(dFdx(vP), dFdy(vP))), v = normalize(cameraPosition-vP); float f = dot(n, uS)*sign(dot(n, v)), l = .80+.42*max(f,0.)+.16*max(-f,0.), or = smoothstep(.16,.42,m.r-m.b)*smoothstep(.40,.62,m.g); vec3 h = normalize(uS+v); float s = pow(abs(dot(n,h)), 26.)*or; vec3 c = m.rgb*l*mix(vec3(1.), vec3(1.10,.92,.72), uD*.8)*mix(vec3(1.), vec3(.56,.60,.84), uN*.8)+vec3(1.,.90,.62)*s*.55*(1.-.5*uN); c = mix(c, c*vec3(.75,.38,.32), (1.-uK)*.7); gl_FragColor = vec4(c, 1.); }` });
const peindre = m => function () { m.uniforms.uK.value = this.userData.e.vie; m.uniforms.uP.value = this.userData.e.ph; m.uniformsNeedUpdate = true; };

/* ----- les cinq signes ----- */
const G = {}; // géométries et matières, faites une seule fois
const hampe = (H, tete) => { const B = new Bati(); B.fut(0, -.5, 0, .036, .030, H + .5, OR, 3, 10); for (const y of [H * .52, H - .02]) B.fut(0, y - .05, 0, .034, .062, .05, OR, 3, 12).fut(0, y, 0, .062, .034, .05, OR, 3, 12); tete(B, H + .03); return B.geo(); };
const fer = (B, y) => B.fut(0, y, 0, .026, .075, .14, OR, 3, 8, true).fut(0, y + .14, 0, .075, .002, .36, OR, 3, 8, true);
const astre = (B, y, r) => { B.repere(0, y, 0, 0, Math.PI / 2, 0).fut(0, -.035, 0, r * .52, r * .52, .07, OR, 3, 26).fut(0, .035, 0, r * .40, r * .30, .035, OR, 3, 24).fin(); for (let i = 0; i < 16; i++) { const l = i % 2 ? r * .52 : r * .78; B.repere(0, y, 0, 0, 0, i * TAU / 16).quad([-r * .10, r * .54, .02], [r * .10, r * .54, .02], [.004, r * .54 + l, .01], [-.004, r * .54 + l, .01], OR, 3).fin(); } };
const feuille = (B, x, y, a, l, p) => { const w = l * .27; B.repere(x, y, 0, 0, 0, a).quad([0, 0, 0], [w, l * .45, p], [0, l, p * .4], [0, l * .5, -.02], OR, 3).quad([0, 0, 0], [0, l * .5, -.02], [0, l, p * .4], [-w, l * .45, p], OR, 3).fin(); };
const laurier = (B, y0, r, l) => { for (const s of [-1, 1]) { const P = []; for (let i = 0; i <= 13; i++) { const a = .16 + i / 13 * 2.55; P.push([s * Math.sin(a) * r, y0 - Math.cos(a) * r, a]); } for (let i = 0; i < 13; i++) { const [x, y, a] = P[i], [u, v] = P[i + 1], d = Math.hypot(u - x, v - y); B.repere(x, y, 0, 0, 0, -Math.atan2(u - x, v - y)).fut(0, 0, 0, .016, .015, d, OR, 3, 6).fin(); const c = -Math.atan2(u - x, v - y), k = 1 - .35 * i / 13; feuille(B, u, v, c - .62, l * k, .05); feuille(B, u, v, c + .62, l * k, .05); if (i === 12) feuille(B, u, v, c, l * k, .05); } } B.fut(0, y0 - r * 1.05, 0, .04, .04, .08, OR, 3, 8); };
const mesh = (g, m, e, vent) => { const o = new THREE.Mesh(g, m); o.castShadow = true; if (vent) { o.userData.e = e; o.onBeforeRender = peindre(m); } return o; };

const SIGNES = {
  // une longue flamme de soie, à la pointe d'une lance
  flamme: { h: 5.3, face: 0, faire(e) {
    G.fl ??= hampe(5.2, fer); G.flT ??= toile(1024, 200, (x, w, h) => { x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h * .30); x.lineTo(w * .80, h * .5); x.lineTo(w, h * .70); x.lineTo(0, h); x.closePath(); x.save(); x.clip(); const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#ffdf7c'); g.addColorStop(.55, '#ffc84c'); g.addColorStop(1, '#f0a02c'); x.fillStyle = g; x.fillRect(0, 0, w, h); fils(x, w, h); x.restore(); x.lineJoin = 'round'; x.strokeStyle = '#8e1f16'; x.lineWidth = 17; x.stroke(); x.strokeStyle = '#ffe9a8'; x.lineWidth = 5; x.stroke(); soleil(x, 118, h / 2, 66, '#8e1f16'); });
    G.flG ??= (() => { const g = new THREE.PlaneGeometry(3.3, .80, 34, 3); g.translate(1.65, 4.58, 0); return g; })(); G.flM ??= etoffe(G.flT, 'float k = uv.x; p.y += sin(k*5.6-t*3.6)*.13*k-k*k*.20; p.z += sin(k*7.4-t*5.2)*.24*k+sin(k*13.-t*8.1+uv.y*2.)*.05*k; p.x -= k*k*.10;'); return [mesh(G.fl, matOr, e), mesh(G.flG, G.flM, e, 1)]; } },
  // une enseigne de bronze doré : le soleil dans sa couronne, deux rubans pourpres
  enseigne: { h: 5.0, face: 1, faire(e) {
    G.en ??= hampe(4.2, (B, y) => { astre(B, y + .62, .40); laurier(B, y + .62, .66, .22); B.repere(0, y - .16, 0, 0, 0, Math.PI / 2).fut(0, -.62, 0, .022, .022, 1.24, OR, 3, 8).fin(); for (const s of [-1, 1]) B.fut(s * .64, y - .21, 0, .012, .042, .05, OR, 3, 8).fut(s * .64, y - .16, 0, .042, .012, .05, OR, 3, 8); });
    G.enT ??= toile(64, 512, (x, w, h) => { x.beginPath(); x.moveTo(3, 0); x.lineTo(w - 3, 0); x.lineTo(w - 3, h - 4); x.lineTo(w / 2, h - 46); x.lineTo(3, h - 4); x.closePath(); x.fillStyle = '#8c1c18'; x.fill(); x.strokeStyle = '#f2c65a'; x.lineWidth = 7; x.stroke(); });
    G.enG ??= [-1, 1].map(s => { const g = new THREE.PlaneGeometry(.19, 1.35, 2, 14); g.translate(s * .50, 4.2 - .13 - .675, .01); return g; }); G.enM ??= etoffe(G.enT, 'float k = 1.-uv.y; p.x += sin(k*4.2-t*2.6+position.x*3.)*.13*k; p.z += sin(k*5.-t*3.1+position.x*5.)*.12*k;'); return [mesh(G.en, matOr, e), ...G.enG.map(g => mesh(g, G.enM, e, 1))]; } },
  // la bannière pourpre brodée d'or
  banniere: { h: 5.2, face: 1, faire(e) {
    G.ba ??= hampe(4.75, (B, y) => { fer(B, y); B.repere(0, y - .22, .05, 0, 0, Math.PI / 2).fut(0, -.72, 0, .024, .024, 1.44, OR, 3, 8).fin(); for (const s of [-1, 1]) B.repere(s * .72, y - .22, .05, 0, 0, -s * Math.PI / 2).fut(0, 0, 0, .024, .056, .06, OR, 3, 8).fut(0, .06, 0, .056, .004, .13, OR, 3, 8).fin(); });
    G.baT ??= toile(512, 768, (x, w, h) => { const b = 640; const g = x.createLinearGradient(0, 0, 0, b); g.addColorStop(0, '#6d1512'); g.addColorStop(.5, '#8f211a'); g.addColorStop(1, '#6a1411'); x.fillStyle = g; x.fillRect(0, 0, w, b); fils(x, w, b); x.strokeStyle = '#f0c45a'; x.lineWidth = 12; x.strokeRect(14, 10, w - 28, b - 22); x.lineWidth = 4; x.strokeRect(32, 28, w - 64, b - 58); soleil(x, w / 2, 232, 158, '#f3c95e'); x.fillStyle = '#6d1512'; x.beginPath(); x.arc(w / 2, 232, 34, 0, TAU); x.fill(); x.fillStyle = '#f3c95e'; x.beginPath(); x.arc(w / 2, 232, 17, 0, TAU); x.fill(); grecque(x, 46, 470, w - 92, 60, '#f0c45a'); for (let i = 0; i < 64; i++) { x.fillStyle = i % 2 ? '#f4cf6c' : '#c98f2e'; const l = 84 + 12 * Math.sin(i * 1.7); x.fillRect(i * 8 + 1, b - 4, 5.4, l); } });
    G.baG ??= (() => { const g = new THREE.PlaneGeometry(1.26, 1.92, 12, 18); g.translate(0, 4.56 - .96, .08); return g; })(); G.baM ??= etoffe(G.baT, 'float k = 1.-uv.y; p.z += (sin(uv.x*4.8+t*1.9+k*1.6)*.075+sin(uv.x*9.6-t*2.6+k*3.)*.028)*(.3+k)+sin(t*1.5+k*2.4)*.13*k*k; p.x += sin(t*1.1+k*2.)*.05*k;'); return [mesh(G.ba, matOr, e), mesh(G.baG, G.baM, e, 1)]; } },
  // une couronne de laurier, suspendue au-dessus du chef
  laurier: { h: 0, face: 1, air: 1, faire(e) { G.la ??= (() => { const B = new Bati(); laurier(B, 0, .60, .36); return B.geo(); })(); return [mesh(G.la, matOr, e)]; } },
  // rien qu'une lumière chaude tombée sur la troupe
  lumiere: { h: 0, face: 0, sol: 1, faire() {
    G.luM ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { uT: temps, uN: uni.nuit }, vertexShader: 'varying vec2 vU; attribute float aK; varying float vK; void main(){ vU = uv*2.-1.; vK = aK; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; varying float vK; uniform float uT, uN; void main(){ float r = length(vU), a = pow(max(0.,1.-r), 1.35); gl_FragColor = vec4(vec3(1.,.66,.20)*a*vK*mix(.60,.34,uN)*(.93+.07*sin(uT*1.7)), 1.); }' });
    const g = new THREE.PlaneGeometry(1, 1, 14, 14); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(225), 1)); const o = new THREE.Mesh(g, G.luM); o.frustumCulled = false; o.renderOrder = 3; return [o]; } },
};

export const EtendardOr = {
  lever_(b) {
    const k = SIGNE.v in SIGNES ? SIGNE.v : (SIGNE.v = 'lumiere'), R = (this.reserveE ??= {})[k] ??= []; let e = R.pop(); if (!e) { e = { type: k, S: SIGNES[k], g: new THREE.Group() }; e.g.add(...e.S.faire(e)); e.g.userData.mobile = true; }
    const [x, z] = b.centre(); e.k = 0; e.x = x; e.z = z; e.vie = 1; e.ph = (b.id * 1.7) % 6.28; e.sc = this.jeu.sc; e.sc.add(e.g); return e;
  },
  majEtendards(dt) {
    const D = this.dress ??= new Map(), cam = this.camera, civils = [...this.sel].filter(b => b.civ).length, vise = this.sousPencil(), n = performance.now(); for (const b of this.sel) if (!b.mort && !D.has(b) && D.size < MAX && (!b.civ || civils <= 5) && b.membres.length) D.set(b, this.lever_(b));
    const E = this.elus_ ??= new Set(), max = SIGNE.v === 'lumiere' ? 2.2 : 1; for (const b of E) if (!this.sel.has(b) && b !== vise) { b.elu = Math.max(0, (b.elu || 0) - dt * 5); if (!b.elu) E.delete(b); } for (const b of this.sel) { E.add(b); b.elu = Math.min(max, (b.elu || 0) + dt * 5); } if (vise) { E.add(vise); vise.elu = Math.min(.8, (vise.elu || 0) + dt * 6); }
    for (const [b, e] of D) {
      const oui = this.sel.has(b) && !b.mort && b.membres.length && (!b.civ || civils <= 5) && e.sc === this.jeu.sc && !b.cache && e.type === SIGNE.v; e.k += ((oui ? 1 : 0) - e.k) * Math.min(1, dt * (oui ? 7 : 11)); if (!oui && e.k < .04) { e.sc.remove(e.g); D.delete(b); this.reserveE[e.type].push(e); continue; }
      const M = b.membres, a = M[0]; if (M.length) { let [x, z] = b.centre(); if (!e.S.air && !e.S.sol && M.length < 3) { const r = b.T.char ? 2.3 : b.cav ? 1.5 : .75; x += Math.cos(a.cap) * r; z -= Math.sin(a.cap) * r; } const q = 1 - Math.exp(-dt * (e.S.air ? 12 : 7)); e.x += (x - e.x) * q; e.z += (z - e.z) * q; e.vie += (borne(b.pv ?? 1, 0, 1) - e.vie) * q; }
      if (e.S.sol) { this.eclairer_(b, e, dt); continue; }
      const g = e.g, k = e.k, d = cam.position.distanceTo(g.position), s = (b.civ ? .56 : b.T.titan || b.T.geant ? 1.7 : b.cav ? 1.06 : .92) * borne(d / 38, .95, 2.6), y = hauteur(e.x, e.z);
      if (e.S.air) { const t = (b.T.titan ? 9 : b.T.geant ? 5.4 : b.cav && !b.T.char ? 3.5 : b.T.char ? 3.0 : 2.5) * (a?.ech || 1); g.position.set(e.x, (a?.y ?? y) + t + .55 * s + .07 * Math.sin(n / 620 + e.ph) - (1 - k) * .8, e.z); g.scale.setScalar(s * 1.25 * Math.max(.01, k)); }
      else { g.position.set(e.x, y - (1 - k) * e.S.h * s * .55, e.z); g.scale.set(s, s * (.35 + .65 * k), s); }
      const cap = Math.atan2(cam.position.x - e.x, cam.position.z - e.z); g.quaternion.setFromEuler(EU.set(Math.sin(n / 900 + e.ph) * .018, e.S.air ? cap + Math.sin(n / 1500 + e.ph) * .28 : e.S.face ? cap : cap + .30 + .10 * Math.sin(n / 2100 + e.ph), Math.sin(n / 1300 + e.ph) * .022, 'YXZ'));
      // au bord de l'écran, la hampe se redresse : elle paraît toujours droite
      V.copy(g.position).sub(cam.position); W.set(0, 1, 0).applyQuaternion(cam.quaternion); V.cross(W).normalize(); W.copy(HAUT).addScaledVector(V, -.85 * V.y).normalize(); g.quaternion.premultiply(Q.setFromUnitVectors(HAUT, W));
    }
  },
  // la nappe de lumière épouse le terrain, sans bord
  eclairer_(b, e, dt) {
    let r = 1.6; for (const a of b.membres) r = Math.max(r, Math.hypot(a.x - e.x, a.z - e.z) + (b.cav ? 2.6 : 1.7)); e.r = (e.r || r) + (r - (e.r || r)) * Math.min(1, dt * 5); const m = e.g.children[0], P = m.geometry.attributes.position, K = m.geometry.attributes.aK, R = e.r * 1.45; for (let i = 0; i < 225; i++) { const u = (i % 15) / 7 - 1, v = Math.floor(i / 15) / 7 - 1, x = e.x + u * R, z = e.z - v * R; P.setXYZ(i, x, hauteur(x, z) + .10, z); K.array[i] = e.k; } P.needsUpdate = K.needsUpdate = true;
    if (Math.random() < dt * 3.2 * e.k) { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * e.r, x = e.x + Math.sin(a) * q, z = e.z + Math.cos(a) * q; this.fx.un(x, hauteur(x, z) + .2, z, 0, .55 + Math.random() * .5, 0, 1.6, 0, .035, .012, 3.0, 1.9, .62, .9); }
  },
};
