// Le sol déjà peint : à lui seul, il prenait les deux tiers du travail de la puce graphique, pour refaire à chaque image la même peinture.
// On garde donc sa couleur et son relief dans deux images de la taille de l'écran ; la lumière, les ombres, le vent et la brume restent calculés à chaque fois.
// Deux exemplaires : l'un se lit pendant que l'autre se repeint, par bandes. Caméra immobile, il se relit au point près ; quand la carte bouge, il se relit à travers l'ancienne vue.
// Ce qui manque (un bord découvert, une dalle qui brille) est peint tout de suite, comme avant.
import * as THREE from '../lib/three.module.min.js';

// deux images de plus pèsent dans la mémoire d'une tablette : si l'écran s'y est coupé en jouant, on s'en passe pendant trois jours
const CLE = 'kleos-sol'; let coupe = 0; try { coupe = +localStorage.getItem(CLE) || 0; } catch { }
// Éteint : ses deux images portent à dix-huit celles que lit la matière du sol, et une puce Apple n'en accepte que seize. Le sol n'y était plus dessiné du tout
export const RELIT = false && Date.now() - coupe > 3 * 864e5, sansSol = () => { try { localStorage.setItem(CLE, Date.now()); } catch { } };
export const PEINT = { uPc: { value: null }, uPn: { value: null }, uPm: { value: new THREE.Matrix4() }, uPg: { value: 0 } }; // couleur, relief, vue où il a été peint ; 0 : rien de gardé, 1 : la carte bouge, 2 : au point près
const LENT = 16, VITE = 4, FILE = 2, CLAIR = '1.7'; // bandes : une image sur seize quand rien ne bouge (l'herbe foulée, un chantier), sur quatre quand la carte bouge, sur deux dans un zoom ou un élan rapide : la peinture n'a jamais le temps de vieillir, et l'on n'a plus à refaire tout le sol d'un coup en plein geste

// à lire par le sol lui-même. Les quatre points d'un même carré prennent toujours la même décision, sinon leurs textures se brouillent
export const PEINT_GLSL = `
uniform sampler2D uPc, uPn; uniform mat4 uPm; uniform float uPg;
vec4 lireNet(sampler2D t, vec2 u){ vec2 s = vec2(textureSize(t, 0)), x = u*s, c = floor(x-.5)+.5, f = x-c, w0 = f*(-.5+f*(1.-.5*f)), w1 = 1.+f*f*(-2.5+1.5*f), w2 = f*(.5+f*(2.-1.5*f)), w3 = f*f*(-.5+.5*f), w = w1+w2, a = (c-1.)/s, b = (c+w2/w)/s, d = (c+2.)/s;
 vec4 r = textureLod(t, b, 0.)*w.x*w.y+textureLod(t, vec2(b.x,a.y), 0.)*w.x*w0.y+textureLod(t, vec2(a.x,b.y), 0.)*w0.x*w.y+textureLod(t, vec2(d.x,b.y), 0.)*w3.x*w.y+textureLod(t, vec2(b.x,d.y), 0.)*w.x*w3.y; return max(r/(w.x*w.y+w.x*w0.y+w0.x*w.y+w3.x*w.y+w.x*w3.y), 0.); }
bool dejaPeint(vec3 P, out vec3 C, out vec3 N, out float ve){ C = vec3(0.); N = vec3(0.,1.,0.); ve = 0.; if(uPg < .5) return false; vec4 q = uPm*vec4(P, 1.); vec2 f = gl_FragCoord.xy, u = uPg > 1.5 ? f/vec2(textureSize(uPc, 0)) : q.xy/q.w*.5+.5, d = 2.*floor(f*.5)+1.-f, m = u+dFdx(u)*d.x+dFdy(u)*d.y;
 if(m.x < .003 || m.y < .003 || m.x > .997 || m.y > .997 || q.w < 0. || textureLod(uPc, m, 0.).a < .98) return false;
 vec3 c = uPg > 1.5 ? texelFetch(uPc, ivec2(f), 0).rgb : lireNet(uPc, u).rgb, n = textureLod(uPn, u, 0.).rgb; C = c*c*${CLAIR}; n.xy = n.xy*2.-1.; N = vec3(n.x, sqrt(max(0., 1.-dot(n.xy,n.xy))), n.y); ve = n.z; return true; }
`;
// à écrire quand on le peint : une dalle qui brille ou une braise change avec le regard, elle reste à peindre à chaque image
export const PEINDRE_GLSL = `gl_FragColor = vec4(sqrt(clamp(diffuseColor.rgb/${CLAIR}, 0., 1.)), max(max(luit.r, luit.b), braise) < .003 ? 1. : 0.); oN = vec4(gN.xz*.5+.5, vent_, 1.); return;`;

const pareil = (a, b) => { const x = a.elements, y = b.elements; for (let i = 0; i < 16; i++) if (Math.abs(x[i] - y[i]) > 1e-7 * (1 + Math.abs(x[i]))) return false; return true; };

export class SolPeint {
  constructor(r, tuiles, matiere) {
    this.r = r; this.sc = new THREE.Scene(); this.sc.matrixWorldAutoUpdate = false; for (const t of tuiles) { const m = new THREE.Mesh(t.geometry, matiere); m.matrixAutoUpdate = false; this.sc.add(m); }
    this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.t = new THREE.Vector2(); this.vue = new THREE.Matrix4(); this.der = new THREE.Matrix4(); this.L = this.H = 0; this.E = null; this.k = -1; this.N = VITE; this.actif = true;
  }
  tailler(L, H) {
    this.liberer(); this.L = L; this.H = H; const z = this.z = new THREE.DepthTexture(L, H, THREE.UnsignedIntType);
    this.E = [0, 1].map(() => { const t = new THREE.WebGLRenderTarget(L, H, { count: 2, format: THREE.RGBAFormat, type: 'UNSIGNED_INT_2_10_10_10_REV', internalFormat: 'RGB10_A2', minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthTexture: z }); t.scissorTest = true; return { t, m: new THREE.Matrix4(), p: new THREE.Vector3(), ok: false }; });
  }
  liberer() { if (this.E) { for (const e of this.E) { e.t.depthTexture = null; e.t.dispose(); } this.z.dispose(); this.E = null; } this.L = this.H = 0; this.k = -1; PEINT.uPg.value = 0; PEINT.uPc.value = PEINT.uPn.value = null; }
  // avant de dessiner la scène : une bande de plus, puis on dit au sol ce qu'il peut relire
  maj(cam, permis = true) {
    if (!this.actif || !permis) { if (this.E) this.liberer(); return; } const r = this.r, T = r.getDrawingBufferSize(this.t); if (this.L !== T.x || this.H !== T.y) this.tailler(T.x, T.y);
    const v = this.vue.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), tient = pareil(v, this.der); this.der.copy(v); let [A, B] = this.E; const vif = !(tient && A.ok && pareil(A.m, v));
    const o = cam.position, d = this.oeil ??= o.clone(), file = Math.abs(Math.log(Math.max(1, o.y) / Math.max(1, d.y))) > .018 || d.distanceTo(o) > o.y * .03; d.copy(o);
    // un bond de la caméra, un écran neuf : l'ancienne peinture serait floue. On repeint tout le sol, une seule fois, à la place de le faire dans la scène tant que les bandes ne sont pas prêtes
    const h = A.p.y / Math.max(1, o.y); if (A.ok && (h < .66 || h > 1.5 || A.p.distanceToSquared(o) > (o.y * .8) ** 2)) A.ok = false;
    if (this.k < 0 || !A.ok || vif && this.N > VITE || tient && !pareil(B.m, v)) { B.m.copy(v); B.p.copy(o); const c = this.cam; c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.matrixWorld.copy(cam.matrixWorld); c.matrixWorldInverse.copy(cam.matrixWorldInverse); c.near = cam.near; c.far = cam.far; this.k = 0; this.N = !A.ok ? 1 : !vif ? LENT : file ? FILE : VITE; }
    this.bande(B); if (++this.k === this.N) { this.k = -1; B.ok = true; this.E.reverse(); A = B; }
    PEINT.uPg.value = this.dit_ = !A.ok ? 0 : pareil(A.m, v) ? 2 : 1; PEINT.uPm.value.copy(A.m); PEINT.uPc.value = A.t.textures[0]; PEINT.uPn.value = A.t.textures[1];
  }
  bande(B) {
    const r = this.r, a = Math.floor(this.H * this.k / this.N), b = Math.floor(this.H * (this.k + 1) / this.N), alpha = r.getClearAlpha(), auto = r.autoClear, om = r.shadowMap.autoUpdate; PEINT.uPg.value = 0; PEINT.uPc.value = PEINT.uPn.value = null;
    B.t.scissor.set(0, a, this.L, b - a); r.autoClear = true; r.shadowMap.autoUpdate = false; r.setClearAlpha(0); r.setRenderTarget(B.t); r.render(this.sc, this.cam); r.setRenderTarget(null); r.setClearAlpha(alpha); r.autoClear = auto; r.shadowMap.autoUpdate = om;
  }
  // tout autre dessin (le reflet, une vignette) regarde d'ailleurs : il repeint
  fin() { PEINT.uPg.value = 0; }
}
