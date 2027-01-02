// Ombres du décor : gardées dans une carte pour tout le pays, puis relues telles quelles.
// Quand la caméra bouge, rien n'est recalculé : plus de tremblement, et les ombres lointaines sont toujours là.
// Le soleil tourne : une deuxième carte se prépare en quatre morceaux pendant que la première sert, puis l'une fond dans l'autre. L'ombre glisse, sans saut.
import * as THREE from '../lib/three.module.min.js';
import { NUEE } from './lumiere.js';

export const OMB = { uSt: { value: null }, uOmD: { value: null }, uSd: { value: null }, uMs: { value: new THREE.Matrix4() }, uOmB: { value: new THREE.Matrix4() }, uOmF: { value: 0 }, uTs: { value: new THREE.Vector2(1, 1) }, uCo: { value: .002 } };
// ajoute la lecture des ombres fixes à une matière ; « repos » : position sans le vent, pour que rien ne vacille
// « corps » : un homme ne reçoit pas l'ombre de ses propres membres. La carte est trop large pour elles : à chaque pas, elles clignotaient sur lui
// ombreVive : la carte des unités, neuf lectures filtrées par la puce graphique, un bord large de cinq points, égal partout. Il glisse au lieu de sauter
export function ombrer(s, repos, corps) {
  Object.assign(s.uniforms, OMB);
  s.vertexShader = s.vertexShader.replace('#include <shadowmap_pars_vertex>', '#include <shadowmap_pars_vertex>\n#ifdef USE_SHADOWMAP\nvarying vec3 vOs, vOmB; varying float vNu; uniform mat4 uMs, uOmB;\n#endif' + NUEE)
    .replace('#include <shadowmap_vertex>', `#ifdef USE_SHADOWMAP\n${repos ? `worldPosition.xyz = ${repos};` : ''}\n#endif\n#include <shadowmap_vertex>\n#ifdef USE_SHADOWMAP\n{ vec4 po = vec4(worldPosition.xyz+shadowWorldNormal*.20, 1.); vOs = (uMs*po).xyz; vOmB = (uOmB*po).xyz; } vNu = mix(.42, 1., nuee(worldPosition.xyz));\n#endif`);
  s.fragmentShader = (corps ? '#define CORPS\n' : '') + s.fragmentShader.replace('#include <shadowmap_pars_fragment>', THREE.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow(', 'float getShadowAncien(') + `
#ifdef USE_SHADOWMAP
varying vec3 vOs, vOmB; varying float vNu; uniform highp sampler2DShadow uSt, uOmD, uSd; uniform vec2 uTs; uniform float uCo, uOmF;
#define DANS(c) (c.x > 0. && c.y > 0. && c.x < 1. && c.y < 1. && c.z < 1.)
float ombreFixe(){ vec2 t = uTs; float a = 1., b = 1.; vec3 c = vOs; if(uOmF < 1.) if(DANS(c)) a = (texture(uSt, c+vec3(t.x*.95,t.y*.35,0.))+texture(uSt, c+vec3(-t.x*.75,t.y*.70,0.))+texture(uSt, c+vec3(-t.x*.20,-t.y*1.05,0.)))/3.;
 c = vOmB; if(uOmF > 0.) if(DANS(c)) b = (texture(uOmD, c+vec3(t.x*.95,t.y*.35,0.))+texture(uOmD, c+vec3(-t.x*.75,t.y*.70,0.))+texture(uOmD, c+vec3(-t.x*.20,-t.y*1.05,0.)))/3.; return mix(a, b, uOmF); }
float ombreVive(vec2 ta, float biais, vec4 co){ float s = ombreFixe(); if(s < .02) return s; vec3 p = co.xyz/co.w; p.z += biais;
#ifdef CORPS
 p.z -= uCo;
#endif
 if(p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1. || p.z > 1.) return s;
#ifdef LOIN
 return min(s, texture(uSd, p));
#else
 vec2 g = p.xy*ta-.5, f = fract(g), b = floor(g)+.5, t = 1./ta, w0 = 2.-f, w2 = 1.+f; vec2 a0 = (b-2.+1./w0)*t, a1 = (b+.5)*t, a2 = (b+2.+f/w2)*t;
 float d = w0.y*(w0.x*texture(uSd, vec3(a0.x,a0.y,p.z)) + 2.*texture(uSd, vec3(a1.x,a0.y,p.z)) + w2.x*texture(uSd, vec3(a2.x,a0.y,p.z)))
  + 2.*(w0.x*texture(uSd, vec3(a0.x,a1.y,p.z)) + 2.*texture(uSd, vec3(a1,p.z)) + w2.x*texture(uSd, vec3(a2.x,a1.y,p.z)))
  + w2.y*(w0.x*texture(uSd, vec3(a0.x,a2.y,p.z)) + 2.*texture(uSd, vec3(a1.x,a2.y,p.z)) + w2.x*texture(uSd, vec3(a2,p.z)));
 return min(s, d/25.);
#endif
}
float getShadow(sampler2D m, vec2 ta, float inte, float biais, float ray, vec4 co){ return ombreVive(ta, biais, co)*vNu; }
#endif`).replace('#include <lights_fragment_begin>', LUM);
}
const LUM = THREE.ShaderChunk.lights_fragment_begin.replace('getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, ', 'vNu*ombreVive( directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, ');
// la carte des unités garde sa profondeur, que la puce graphique sait comparer et adoucir toute seule
export function poserCarte(r, sol, taille) {
  const o = sol.shadow; o.mapSize.set(taille, taille); o.map?.dispose(); const d = new THREE.DepthTexture(taille, taille, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
  o.map = new THREE.WebGLRenderTarget(taille, taille, { depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); OMB.uSd.value = d;
  const a = r.getRenderTarget(); r.setRenderTarget(o.map); r.clear(true, true, false); r.setRenderTarget(a); // vide et prête : le reflet peut la lire avant qu'on y dessine
}

// le pays vu du soleil : ses coins, au sol et en haut des falaises
const COINS = []; for (const [x, z] of [[266, 240], [200, 356]]) for (const a of [-1, 1]) for (const b of [-1, 1]) for (const y of [-6, 48]) COINS.push([x * a, y, z * b]);
const MORCEAUX = 8, ECART = 3, FONDU = 2, PAS = Math.cos(.45 * Math.PI / 180), SAUT = Math.cos(4 * Math.PI / 180);
export class OmbresFixes {
  constructor(r, S, taille, foret) {
    this.r = r; this.foret = foret; const W = this.W = Math.min(taille, r.capabilities.maxTextureSize), H = this.H = W * .75;
    this.sc = new THREE.Scene(); this.sc.matrixWorldAutoUpdate = false; this.lot = new THREE.Scene(); this.lot.matrixWorldAutoUpdate = false; this.mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); this.bois = foret.fantomes(this.sc); this.arbre = new Set(Object.values(this.bois));
    // deux cartes en seize bits : ensemble, elles pèsent autant qu'une seule en trente-deux
    this.E = ['uSt', 'uOmD'].map((nom, i) => { const d = new THREE.DepthTexture(W, H, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; const rt = new THREE.WebGLRenderTarget(W, H, { depthTexture: d, format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); OMB[nom].value = d; r.initRenderTarget(rt); const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2); cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false; return { rt, cam, m: OMB[i ? 'uOmB' : 'uMs'].value, S: new THREE.Vector3(), R: new THREE.Vector3(), U: new THREE.Vector3(), sale: null }; });
    OMB.uTs.value.set(1 / W, 1 / H); this.i = 0; this.k = -1; this.f = 0; this.S = S.clone(); this.but = S.clone(); this.att = 0; for (const e of this.E) this.caler(e, S); this.sale = 'tout';
  }
  // toute la carte est à refaire (« tout »), ou rien
  get sale() { return this.E[this.i].sale; } set sale(v) { for (const e of this.E) e.sale = v; if (this.k >= 0) this.k = 0; }
  // une carte regarde le pays depuis le soleil, au plus juste
  caler(e, S) {
    e.S.copy(S); const n = Math.hypot(S.x, S.z), R = e.R.set(S.z / n, 0, -S.x / n), U = e.U.crossVectors(S, R), m = [1e9, 1e9, 1e9], M = [-1e9, -1e9, -1e9]; for (const [x, y, z] of COINS) { const q = [R.x * x + R.z * z, U.x * x + U.y * y + U.z * z, S.x * x + S.y * y + S.z * z]; for (let i = 0; i < 3; i++) { m[i] = Math.min(m[i], q[i]); M[i] = Math.max(M[i], q[i]); } }
    const c = e.cam, a = M[2] + 40, p = a - m[2] + 20; e.c = [(m[0] + M[0]) / 2, (m[1] + M[1]) / 2]; e.h = [(M[0] - m[0]) / 2, (M[1] - m[1]) / 2]; c.left = -e.h[0]; c.right = e.h[0]; c.top = e.h[1]; c.bottom = -e.h[1]; c.near = 0; c.far = p; c.updateProjectionMatrix();
    c.matrixWorld.makeBasis(R, U, S).setPosition(R.x * e.c[0] + U.x * e.c[1] + S.x * a, U.y * e.c[1] + S.y * a, R.z * e.c[0] + U.z * e.c[1] + S.z * a); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    this.vue(e, p);
  }
  // la lecture recule d'un demi-mètre vers le soleil : une surface ne se fait pas d'ombre à elle-même
  vue(e, p) { e.vue = new THREE.Matrix4().makeTranslation(.5, .5, .5 - .57 / p).multiply(new THREE.Matrix4().makeScale(.5, .5, .5)).multiply(e.cam.projectionMatrix).multiply(e.cam.matrixWorldInverse); }
  // un objet du décor ne bouge plus : son ombre entre dans la carte fixe
  fixer(o) { o.updateWorldMatrix(true, true); o.traverse(m => { if (!m.isMesh || !m.castShadow || m.userData.mobile) return; const p = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, this.mat, m.count) : new THREE.Mesh(m.geometry, this.mat); if (m.isInstancedMesh) p.instanceMatrix = m.instanceMatrix; p.frustumCulled = false; p.matrixAutoUpdate = p.matrixWorldAutoUpdate = false; p.matrixWorld.copy(m.matrixWorld); this.sc.add(p); m.castShadow = false; m.userData.fixe = p; }); this.salir(o); }
  liberer(o) { o.traverse(m => { if (m.userData.fixe) { this.sc.remove(m.userData.fixe); m.userData.fixe = null; m.castShadow = true; } }); this.salir(o); }
  salir(o, r = 34) {
    const w = o.matrixWorld?.elements, x = o.x ?? w[12], y = o.y ?? w[13], z = o.z ?? w[14];
    for (const e of this.E) { if (e.sale === 'tout') continue; const u = e.R.x * x + e.R.z * z, v = e.U.x * x + e.U.y * y + e.U.z * z, b = e.sale; e.sale = b ? [Math.min(b[0], u - r), Math.min(b[1], v - r), Math.max(b[2], u + r), Math.max(b[3], v + r)] : [u - r, v - r, u + r, v + r]; }
  }
  // un dessin dans une carte : toute la scène, ou un morceau
  dessiner(e, sc, net) { const r = this.r, a = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, ac = r.autoClear; r.shadowMap.autoUpdate = false; r.setRenderTarget(e.rt); if (net) r.clear(true, true, false); r.autoClear = false; r.render(sc, e.cam); r.autoClear = ac; r.setRenderTarget(a); r.shadowMap.autoUpdate = auto; }
  // d'un seul coup : tout le pays, ou le rectangle où un bâtiment vient de changer
  refaire(e) {
    const rt = e.rt, b = e.sale; e.sale = null; let z = null; if (b !== 'tout') { z = b; const X = v => ((v - e.c[0]) / e.h[0] + 1) / 2 * this.W, Y = v => ((v - e.c[1]) / e.h[1] + 1) / 2 * this.H, x0 = Math.max(0, Math.floor(X(b[0]))), y0 = Math.max(0, Math.floor(Y(b[1]))), x1 = Math.min(this.W, Math.ceil(X(b[2]))), y1 = Math.min(this.H, Math.ceil(Y(b[3]))); if (x1 <= x0 || y1 <= y0) return; rt.scissorTest = true; rt.scissor.set(x0, y0, x1 - x0, y1 - y0); } else rt.scissorTest = false;
    this.foret.semerFantomes(this.bois, z, e.R, e.U); if (z) { const C = this.sc.children; this.lot.children = C.filter(m => this.arbre.has(m) ? m.visible : this.touche(m, e, z)); this.dessiner(e, this.lot, true); } else this.dessiner(e, this.sc, true); rt.scissorTest = false;
  }
  // un bâtiment qui change ne fait redessiner que ses voisins : le pays entier, c'est deux millions de triangles, et cela tombait en pleine bataille
  touche(m, e, z) { const s = m.userData.boule ??= (() => { const b = new THREE.Sphere(); if (m.isInstancedMesh) { m.computeBoundingSphere(); b.copy(m.boundingSphere); } else { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); b.copy(m.geometry.boundingSphere); } return b.applyMatrix4(m.matrixWorld); })(), c = s.center, u = e.R.x * c.x + e.R.z * c.z, v = e.U.x * c.x + e.U.y * c.y + e.U.z * c.z, r = s.radius; return u + r > z[0] && u - r < z[2] && v + r > z[1] && v - r < z[3]; }
  // des morceaux de même poids : les bâtiments d'un côté, les arbres espèce par espèce de l'autre
  partager() {
    const poids = m => { const g = m.geometry; return (g.index ? g.index.count : g.attributes.position.count) * (m.isInstancedMesh ? m.count : 1); }, L = this.sc.children.filter(m => !this.arbre.has(m)).map(m => [m, poids(m)]), nb = {}; for (const a of this.foret.liste) if (!a.mort && !a.sol) { const n = this.foret.vrai(a); nb[n] = (nb[n] || 0) + 1; } for (const n in this.bois) if (nb[n]) L.push([this.bois[n], this.bois[n].geometry.index.count * nb[n], n]);
    const T = this.lots = Array.from({ length: MORCEAUX }, () => ({ p: 0, L: [], esp: [] })); for (const [m, p, n] of L.sort((a, b) => b[1] - a[1])) { const t = T.reduce((a, b) => b.p < a.p ? b : a); t.p += p; t.L.push(m); if (n) t.esp.push(n); }
  }
  morceau(e, k) { const t = this.lots[k]; if (t.esp.length) { const F = {}; for (const n of t.esp) F[n] = this.bois[n]; this.foret.semerFantomes(F); } this.lot.children = t.L.filter(m => m.parent === this.sc); this.dessiner(e, this.lot, !k); }
  // le soleil est en S. Rend la direction que suivent toutes les ombres : elle avance d'un cran quand une carte neuve prend le relais
  maj(dt, S) {
    if (S && !this.gel) this.but.copy(S); const [A, B] = this.i ? [this.E[1], this.E[0]] : this.E, x = OMB.uOmF;
    // un bond (la lune remplace le soleil, une partie qu'on rouvre) : tout de suite, en entier
    if (this.but.dot(this.S) < SAUT) { this.k = -1; this.f = 0; this.caler(A, this.but); A.sale = 'tout'; this.refaire(A); A.m.copy(A.vue); B.m.copy(A.vue); this.S.copy(this.but); x.value = this.i; B.sale = 'tout'; return this.S; }
    if (this.f > 0) { this.f = Math.max(0, this.f - dt / FONDU); const t = 1 - this.f; x.value = this.i ? 1 - t : t; if (t >= .5) this.S.copy(B.S); if (!this.f) this.i = 1 - this.i; }
    else if (this.k < 0 && this.but.dot(A.S) < PAS && A.sale !== 'tout') { this.caler(B, this.but); this.partager(); B.sale = null; this.k = 0; this.n = 0; }
    else if (this.k >= 0 && this.n++ % ECART === 0) { this.morceau(B, this.k++); if (this.k === MORCEAUX) { this.k = -1; this.f = 1; B.m.copy(B.vue); } }
    if ((this.att -= dt) <= 0 || A.sale === 'tout') { this.att = .6; if (A.sale) this.refaire(A), A.m.copy(A.vue); if (this.f > 0 && B.sale) this.refaire(B); }
    return this.S;
  }
}
// la petite carte d'ombres des unités suit la caméra par pas entiers, dans l'axe du soleil : elle ne glisse jamais
// le soleil est bas : vu de lui, le sol est écrasé. La carte prend cette forme, et ses points deviennent presque deux fois plus fins
const NIV = [8, 12, 18, 24, 32, 43, 57, 76, 100];
export function calerSoleil(sol, S, x, y, z, besoin, taille, etat) {
  let l = etat.l || 0; if (!l || besoin > l || besoin < l * .68) l = etat.l = NIV.find(v => v >= besoin * 1.08) || NIV[NIV.length - 1]; OMB.uCo.value = (l < 18 ? 4.5 : 12) * l / taille / 270;
  const h = l * S.y + 9, n = Math.hypot(S.x, S.z), rx = S.z / n, rz = -S.x / n, ux = S.y * rz, uy = S.z * rx - S.x * rz, uz = -S.y * rx, t = 2 * l / taille, k = 2 * h / taille, a = rx * x + rz * z, b = ux * x + uy * y + uz * z, da = Math.round(a / t) * t - a, db = Math.round(b / k) * k - b, X = x + rx * da + ux * db, Y = y + uy * db, Z = z + rz * da + uz * db;
  sol.target.position.set(X, Y, Z); sol.position.set(X + S.x * 150, Y + S.y * 150, Z + S.z * 150); const o = sol.shadow.camera; if (o.right !== l) { o.left = -l; o.right = l; o.bottom = -h; o.top = h; o.near = 20; o.far = 290; o.updateProjectionMatrix(); }
}
