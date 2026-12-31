// Un bâtiment qu'on frappe perd ses blocs un à un, puis s'effondre. Le calcul se fait à part (fil-gravats.js) ; ici, on l'affiche.
import * as THREE from '../lib/three.module.min.js';
import { matBati, matPans, suiesLocales, suieDe } from './bati.js'; import { graver } from './empreintes.js';
import { hauteur } from './monde.js';

const R = Math.random, MAX = 8, TIENT = 26, SANS = new Set(['champ', 'route', 'aqueduc', 'captage', 'nef', 'cheval', 'colosse']);
let fil = null, marche = 0, suite = 1; const vivants = new Map(); let patron = null;
// le fil se lance une fois pour toutes, sans bloquer le jeu
function lancer() {
  if (fil || marche < 0) return; try { const u = import.meta.resolve?.('./fil-gravats.js') ?? new URL('./fil-gravats.js', import.meta.url).href; fil = new Worker(u, { type: 'module' }); } catch { marche = -1; return; }
  fil.onerror = () => { marche = -1; fil = null; }; fil.onmessage = ({ data: d }) => { if (d.t === 'pret') marche = 1; else if (d.t === 'panne') { marche = -1; fil = null; } else if (d.t === 'coupe') { mesures.coupe = d.ms; vivants.get(d.id)?.recevoir(d); } else if (d.t === 'pose') { mesures.pose = d.ms; vivants.get(d.id)?.bouger(d); } else if (d.t === 'etat') { enVol = false; mesures.pas = Math.max(mesures.pas * .98, d.ms); for (const e of d.L) vivants.get(e.id)?.bouger(e); } };
}
let enVol = false; export const mesures = { coupe: 0, pas: 0 }; // en millièmes de seconde, pour surveiller le fil
const DEFORME = 'vec4 bA = texelFetch(uBl, ivec2(0,int(aB+.5)), 0), bQ = texelFetch(uBl, ivec2(1,int(aB+.5)), 0);', TOURNE = (v) => `${v}+2.*cross(bQ.xyz, cross(bQ.xyz, ${v})+bQ.w*${v})`;
// la matière des bâtiments, où chaque bloc suit sa propre place ; la pierre garde son grain, il voyage avec elle
const NET = { value: Array.from({ length: 14 }, () => new THREE.Vector4()) }; // rien n'est noirci
function matiere(tex, suies = NET, b = null) {
  const m = matBati.clone(), U = { value: tex }, suie = b && suieDe(b); /* un bâtiment ébréché garde ses traînées de suie, aux mêmes endroits */ m.userData = { lueur: true }; m.customProgramCacheKey = () => matBati.customProgramCacheKey() + '|blocs';
  m.onBeforeCompile = (s, r) => { matBati.onBeforeCompile(s, r); suiesLocales(s, suies); if (b) Object.assign(s.uniforms, suie); s.uniforms.uBl = U; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aB; uniform highp sampler2D uBl;').replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${DEFORME} objectNormal = ${TOURNE('objectNormal')};`).replace('vMo = (modelMatrix*vec4(position,1.)).xyz;', `vMo = (modelMatrix*vec4(position,1.)).xyz; transformed = ${TOURNE('transformed')}+bA.xyz; if(bA.w > .5) transformed = bA.xyz;`); };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.customProgramCacheKey = () => 'ombre-blocs'; d.onBeforeCompile = s => { s.uniforms.uBl = U; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aB; uniform highp sampler2D uBl;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${DEFORME} transformed = ${TOURNE('transformed')}+bA.xyz; if(bA.w > .5) transformed = bA.xyz;`); };
  return [m, d];
}
const texture = n => { const a = new Float32Array(n * 8); for (let i = 0; i < n; i++) a[i * 8 + 7] = 1; const t = new THREE.DataTexture(a, 2, n, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };

// un bâtiment en morceaux
class Tas {
  constructor(G, b, geos) { this.id = suite++; this.G = G; this.b = b; this.x = b.x; this.z = b.z; this.r = b.r || 4; this.y = b.y ?? b.mesh?.position.y ?? hauteur(b.x, b.z); this.n = 0; this.perdus = 0; this.age = 0; this.chocs = []; this.file = []; this.geo0 = b.mesh?.geometry; vivants.set(this.id, this); this.demander(geos); }
  demander(geos) {
    let nv = 0, ni = 0; const L = geos.map(([g, M]) => { const P = g.attributes.position, I = g.index; nv += P.count; ni += I ? I.count : P.count; return [g, M]; }), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Float32Array(nv * 3), Mm = new Float32Array(nv), I = new Uint32Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0, k = 0;
    for (const [g, M] of L) { const A = g.attributes, n = A.position.count; nm.getNormalMatrix(M); for (let i = 0; i < n; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(M); P[(o + i) * 3] = v.x - this.x; P[(o + i) * 3 + 1] = v.y - this.y; P[(o + i) * 3 + 2] = v.z - this.z; v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); N.set([v.x, v.y, v.z], (o + i) * 3); } U.set(A.aUv.array, o * 2); C.set(A.color.array, o * 3); Mm.set(A.aM.array, o); const m = g.index ? g.index.count : n; for (let i = 0; i < m; i++) I[k++] = o + (g.index ? g.index.array[i] : i); o += n; }
    const d = Math.max(16, this.r + 11), pas = d > 30 ? 1.5 : 1, n = Math.ceil(d * 2 / pas) + 1, g = new Float32Array(n * n), sol = { g, n, pas, x0: -d, z0: -d }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) g[j * n + i] = hauteur(this.x - d + i * pas, this.z - d + j * pas) - this.y;
    const voisins = this.G.jeu.batis.filter(q => q !== this.b && !q.trace && q.genre !== 'fort' && q.r && Math.hypot(q.x - this.x, q.z - this.z) < d).map(q => [q.x - this.x, q.z - this.z, q.r * .62, Math.min(8, q.h || 4), q.fo === this.b ? 1 : 0]);
    fil.postMessage({ t: 'couper', id: this.id, g: this.x * 91 + this.z * 17, P, N, U, C, M: Mm, I, n: this.b.nb || (this.b.genre === 'fort' ? 280 : 132), sol, voisins, pans: this.b.pans?.map(p => [p.x - this.x, p.z - this.z]) }, [P.buffer, N.buffer, U.buffer, C.buffer, Mm.buffer, I.buffer, g.buffer]);
  }
  recevoir(d) {
    if (this.fini) return; const g = new THREE.BufferGeometry(), G = d.geo; g.setAttribute('position', new THREE.BufferAttribute(G.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(G.N, 3)); g.setAttribute('aUv', new THREE.BufferAttribute(G.U, 2)); g.setAttribute('color', new THREE.BufferAttribute(G.C, 3)); g.setAttribute('aM', new THREE.BufferAttribute(G.M, 1)); g.setAttribute('aB', new THREE.BufferAttribute(G.B, 1)); g.setIndex(new THREE.BufferAttribute(G.I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, 0), this.r + 16);
    this.n = d.n; this.C = d.C; this.tex = texture(d.n); const [m, o] = matiere(this.tex, this.b.pans?.U, this.b.pans || !this.b.mesh ? null : this.b); this.mat = m; this.ombre = o; const q = this.m = new THREE.Mesh(g, m); q.customDepthMaterial = o; q.position.set(this.x, this.y, this.z); q.castShadow = q.receiveShadow = true; q.userData.mobile = true; q.visible = false; this.G.jeu.sc.add(q); for (const f of this.file) f(); this.file.length = 0;
  }
  // le bâtiment entier laisse la place à ses blocs, au même endroit : l'œil ne voit rien changer
  montrer() { if (this.vu) return; this.vu = true; const b = this.b, J = this.G.jeu; this.m.visible = true; if (b.mesh) { J.M.detacher(b.mesh); b.mesh.visible = false; if (b.pans) graver(b.mesh); /* les murs debout arrêtent toujours les hommes */ } if (b.parure) { J.M.detacher(b.parure); b.parure.visible = false; } }
  envoyer(o) { fil?.postMessage({ id: this.id, ...o }); this.age = 0; this.dort = false; }
  quand(f) { this.m ? f() : this.file.push(f); }
  bouger(e) { if (this.fini || !this.tex) return; this.tex.image.data.set(e.E); this.tex.needsUpdate = true; this.dort = e.dort; this.chocs.push(...e.chocs); }
  oter() { this.fini = true; vivants.delete(this.id); fil?.postMessage({ t: 'oublier', id: this.id }); if (this.m) { this.G.jeu.sc.remove(this.m); this.m.geometry.dispose(); this.mat.dispose(); this.ombre.dispose(); this.tex.dispose(); } if (this.b.gv === this) this.b.gv = null; }
}

export class Gravats {
  constructor(jeu) { this.jeu = jeu; this.L = []; this.dt = 0; this.tS = 0; lancer(); this.eveiller(); }
  // un premier bloc minuscule, sous la terre : la carte graphique prépare la matière pendant le chargement, pas en pleine bataille
  eveiller() { if (patron) return; patron = true; const g = new THREE.BufferGeometry(), z = n => new THREE.BufferAttribute(new Float32Array(3 * n), n); for (const [k, n] of [['position', 3], ['normal', 3], ['aUv', 2], ['color', 3], ['aM', 1], ['aB', 1]]) g.setAttribute(k, z(n)); const [m, d] = matiere(texture(1)), q = new THREE.Mesh(g, m); q.customDepthMaterial = d; q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.userData.mobile = true; q.position.y = -60; const p = new THREE.Mesh(g, matPans(NET)); p.frustumCulled = false; p.receiveShadow = true; p.userData.mobile = true; q.add(p); this.jeu.sc.add(q); this.amorce = [q, 40]; }
  get mesures() { return mesures; }
  get prets() { return marche > 0; }
  formes(b) { const L = [], O = [b.mesh, b.parure]; for (const o of O) { if (!o) continue; o.updateWorldMatrix(true, true); o.traverse(e => { if (e.isMesh && !e.isInstancedMesh && e.visible && e.geometry.attributes.aM && e.geometry.attributes.aUv) L.push([e.geometry, e.matrixWorld.clone()]); }); } return L; }
  preparer(b, geos) { if (b.gv) return b.gv; if (marche < 1 || SANS.has(b.genre)) return null; const F = geos || this.formes(b); if (!F.length) return null; const T = b.gv = new Tas(this, b, F); this.L.push(T); return T; }
  // d'où vient le coup, ramené autour du bâtiment
  coup(T, src) { const b = T.b, h = Math.min(b.h || 5, 14); if (!src || src.x === undefined) { const a = R() * 6.28; return { x: Math.cos(a) * T.r * .5, y: h * (.45 + R() * .5), z: Math.sin(a) * T.r * .5, dx: 0, dz: 0 }; } const x = src.x - T.x, z = src.z - T.z, l = Math.hypot(x, z) || 1, k = Math.min(1, T.r * .85 / l); return { x: x * k, y: l > T.r + 9 ? h * (.25 + R() * .55) : .8 + R() * h * .35, z: z * k, dx: -x / l, dz: -z / l }; }
  // chaque coup use le bâtiment : ses blocs tombent à mesure que sa solidité baisse
  touche(b, src) {
    if (b.trace || b.genre === 'fort' || b.pret === false || b.mort) return; const u = 1 - b.pv / b.max; if (u < .06) return; const T = this.preparer(b); if (!T || !T.m) return; T.calme = 0; const c = T.der = this.coup(T, src), but = T.n * .60 * Math.max(0, (u - .14) / .86) ** 1.25, n = Math.floor(but - T.perdus); if (n < Math.max(2, T.n * .035)) return; T.perdus += n; T.montrer(); T.envoyer({ t: 'lacher', ...c, n, v: src ? 3.2 + R() * 2 : 1 }); this.jeu.son.jouer('chute', b.x, b.z); }
  // un pan de fort : n blocs s'en détachent, ou tout le pan s'il a cédé
  effriter(f, i, n, src, vite) { const T = f.gv; if (!T) return false; T.calme = 0; T.perdus += Math.max(1, n); const p = f.pans[i], c = T.coup_ = this.coup(T, src || { x: p.x + (p.x - f.x) * .3, z: p.z + (p.z - f.z) * .3 }); if (!src) { c.x = p.x - T.x; c.z = p.z - T.z; } T.quand(() => { T.montrer(); T.envoyer(n ? { t: 'lacher', ...c, y: 2 + R() * 4, n, v: 3.4, pan: i } : { t: 'tout', ...c, v: 3, pan: i, vite }); }); return true; }
  // les maçons remontent les pans d'un fort : leurs blocs quittent les décombres et reprennent leur place, du pied vers le haut
  remettre(f) { const T = f.gv; if (!T || !T.perdus) return false; T.calme = 0; T.quand(() => T.envoyer({ t: 'remettre', L: f.pans.map(p => p.pv / p.max) })); return true; }
  // il s'effondre : rend faux si la physique n'est pas là, l'ancien effet prend alors le relais
  ecrouler(b, geos) {
    const T = this.preparer(b, geos); if (!T) return false; const c = T.der || this.coup(T, null), v = b.rase ? 1 : 4; T.mort = true; T.feu = b.brulait ? 14 : 0; T.quand(() => { T.montrer(); if (b.mesh) this.jeu.sc.remove(b.mesh); T.envoyer({ t: 'tout', ...c, v }); }); return true;
  }
  // réparé : le bâtiment retrouve sa forme, les débris sont ramassés
  reparer(T) { const b = T.b, J = this.jeu; for (const p of b.pans || []) p.perdu = 0; if (T.vu && b.mesh) { b.mesh.visible = true; J.M.fixer(b.mesh); if (b.parure) { b.parure.visible = true; J.M.fixer(b.parure); } J.fx.boum(b.x, T.y, b.z, 10); } T.oter(); }
  maj(dt) {
    if (this.amorce && --this.amorce[1] < 0) { this.jeu.sc.remove(this.amorce[0]); this.amorce = null; } for (const f of this.jeu.batis) if (f.pans && f.genre === 'fort' && !f.mort) this.jeu.veillerPans_(f); if (!this.L.length) return; const J = this.jeu, hote = !J.tisFige; this.dt += dt; this.tS -= dt;
    if (!enVol && fil && this.L.some(T => T.vu && !T.dort)) { enVol = true; fil.postMessage({ t: 'pas', dt: Math.min(.06, this.dt) }); this.dt = 0; } else if (this.dt > .1) this.dt = .1;
    let debout = 0; for (let i = this.L.length - 1; i >= 0; i--) if (this.L[i].mort) debout++;
    this.L = this.L.filter(T => {
      if (T.fini) return false; const b = T.b; T.age += dt;
      for (const [x, y, z, f, v, h, a] of T.chocs) { const X = T.x + x, Z = T.z + z, Y = T.y + y; J.fx.boum(X, Y, Z, Math.min(5, 1 + f * a * .25 | 0)); if (this.tS <= 0) { this.tS = .10 + R() * .1; J.son.jouer(a > 2.5 && f > 7 ? 'chute' : 'pierre', X, Z); } if (h < 2.6 && v > 5 && a > .7) { J.secousse = Math.max(J.secousse, Math.min(.35, f * a * .008)); if (hote) J.autour(X, Z, .9 + Math.sqrt(a) * .45, m => { if (!m.T.hero && !m.T.geant && !m.sur) J.blesser(m, 26 + v * 2.4, null, 0, 0); }); } } T.chocs.length = 0;
      if (T.feu > 0) { T.feu -= dt; J.fx.colonne?.(T, T.x, T.y + .8, T.z, 5 + T.r * 1.3, 10 + T.r * 2.2, .85 * Math.min(1, T.feu * .2), [.076, .068, .062], .8); if (R() < dt * 16) { const a = R() * 6.28, q = Math.sqrt(R()) * T.r * .7; J.fx.incendie(T.x + Math.cos(a) * q, T.y + .4, T.z + Math.sin(a) * q, Math.min(1, T.feu * .2)); } }
      if (!T.mort) { T.calme = (T.calme || 0) + dt; if (b.mort) { T.mort = true; return true; } if (b.mesh && b.mesh.geometry !== T.geo0 || T.perdus && (b.pans ? b.pans.every(p => !p.nu && p.pv > p.max * .97) : b.pv > b.max * .97)) { this.reparer(T); return false; } if (!T.perdus && T.calme > 50 && T.m) { T.oter(); return false; } return true; }
      // les ruines restent un moment, puis s'enfoncent ; plus tôt si l'on rebâtit dessus
      if (!T.vu || !T.dort && T.age < 12) return true; if (!T.part && (T.age > TIENT || debout > MAX || J.batis.some(q => q !== b && !q.trace && Math.hypot(q.x - T.x, q.z - T.z) < (q.r || 3) + T.r * .5 && q.genre !== 'fort' && q.fo !== b))) { T.part = 1e-3; debout--; } if (T.part) { T.part += dt; T.m.position.y = T.y - T.part * T.part * .22; if (T.part > 4.5) { T.oter(); return false; } } return true;
    });
  }
  fermer() { for (const T of this.L) T.oter(); this.L = []; }
}

