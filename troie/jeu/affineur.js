// L'affineur : la scène est dessinée en plus petit, puis agrandie en se servant des images d'avant, comme le DLSS mais sans puce spéciale.
// À chaque image la caméra bouge d'une fraction de point ; les images successives voient donc des détails différents, et leur somme retrouve la finesse perdue.
// ESSAI : ne s'allume qu'avec ?net=0.5 (ou 0.67, 0.58…) dans l'adresse. Sans cela, rien ne change dans le jeu.
import * as THREE from '../lib/three.module.min.js';

const PHASES = 32, halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = i / b | 0; } return r; };
const SUITE = Array.from({ length: PHASES }, (_, i) => [halton(i + 1, 2) - .5, halton(i + 1, 3) - .5]);

// ---- des textures un peu plus nettes : dessinées en petit, elles choisiraient sinon leur version floue ----
// WebGL n'a pas de réglage pour cela : on passe par une fonction, glissée dans chaque programme au moment où il est compilé
const programmes = new Map(); let biaisCourant = 0;
const AIDE = `
precision highp float; precision highp int;
uniform float uBiaisNet;
vec4 lireNet(highp sampler2D s, highp vec2 u){ return texture(s, u, uBiaisNet); }
vec4 lireNet(highp sampler2D s, highp vec2 u, float b){ return texture(s, u, b+uBiaisNet); }
vec4 lireNet(highp sampler2DArray s, highp vec3 u){ return texture(s, u, uBiaisNet); }
vec4 lireNet(highp samplerCube s, highp vec3 u){ return texture(s, u); }
float lireNet(highp sampler2DShadow s, highp vec3 u){ return texture(s, u); }
vec4 pentesNet(highp sampler2D s, highp vec2 u, highp vec2 x, highp vec2 y){ float k = exp2(uBiaisNet); return textureGrad(s, u, x*k, y*k); }
vec4 pentesNet(highp sampler2DArray s, highp vec3 u, highp vec2 x, highp vec2 y){ float k = exp2(uBiaisNet); return textureGrad(s, u, x*k, y*k); }
layout(location = 1) out highp vec4 oMvNet;
`;
// le programme d'un homme est joué deux fois : avec sa pose d'avant, puis avec celle du moment. L'écart à l'écran est son vrai mouvement, jambes et capes comprises
const deuxFois = t => {
  t = t.replace(PRINCIPAL, 'void corpsNet(){').replace(/(?<!attribute vec4 )\bi(Pos|Rot|Anim|Var|Sou)\b/g, 'g$1').replace(/(?<!uniform float )\buT\b/g, 'gT').replace('attribute vec4 iPos;', 'attribute vec4 iPos, iPosA, iRotA, iAnimA, iSouA; vec4 gPos, gRot, gAnim, gVar, gSou; float gT; varying highp vec2 vMvNet;');
  const T = /uniform float uT\b/.test(t) ? 'uT' : '0.'; return t + `
void main(){
 gPos = iPosA; gRot = vec4(iRotA.xyz, iRot.w); gAnim = vec4(iAnimA.xyz, iAnim.w); gVar = vec4(iRotA.w, iVar.yzw); gSou = iSouA; gT = ${T}-iAnimA.w; corpsNet(); vec4 h = gl_Position;
 gPos = iPos; gRot = iRot; gAnim = iAnim; gVar = iVar; gSou = iSou; gT = ${T}; corpsNet(); vec4 g = gl_Position; vMvNet = g.w > .1 && h.w > .1 ? .5*(g.xy/g.w-h.xy/h.w) : vec2(0.); }`;
}, PRINCIPAL = /void\s+main\s*\(\s*(void)?\s*\)\s*\{/;
export function greffer(gl) {
  const src = gl.shaderSource.bind(gl), lien = gl.linkProgram.bind(gl); let troupe = false; // three compile toujours le sommet, puis le fragment qui va avec
  gl.shaderSource = (sh, t) => {
    if (gl.getShaderParameter(sh, gl.SHADER_TYPE) === gl.VERTEX_SHADER) {
      // les hommes, les chevaux, les capes : leur propre déplacement, vu à l'écran
if (troupe = t.includes('attribute vec4 iPos;') && !t.includes('SHADER_TYPE MeshDepthMaterial')) t = deuxFois(t);
    } else if (t.includes('#define texture2D texture\n')) {
      // après les précisions, avant tout le reste ; les « texture( » écrits à la main suivent aussi
      const i = t.indexOf('#define texture2D texture\n'); t = t.slice(0, i) + AIDE + (troupe ? 'in highp vec2 vMvNet;\n' : '') + '#define texture2D lireNet\n' + t.slice(i + 26).replace(/\btexture\s*\(/g, 'lireNet(').replace(/\btextureGrad\s*\(/g, 'pentesNet(').replace('*262144.)-.25)', '*262144.)-.25+uBiaisNet)').replace(PRINCIPAL, m => m + (troupe ? ' oMvNet = vec4(vMvNet, 0., 1.);' : ' oMvNet = vec4(0.);'));
    }
    src(sh, t);
  };
  gl.linkProgram = p => { lien(p); programmes.set(p, null); };
}
function biaiser(gl, v) {
  let change = v !== biaisCourant; biaisCourant = v; let touche = false;
  for (const [p, l] of programmes) { let u = l; if (u === null) { if (!gl.isProgram(p)) { programmes.delete(p); continue; } u = gl.getUniformLocation(p, 'uBiaisNet') || false; programmes.set(p, u); if (!u) continue; } else if (!u || !change) continue; gl.useProgram(p); gl.uniform1f(u, v); touche = true; }
  return touche;
}

const VERT = `out vec2 vU; void main(){ vU = position.xy*.5+.5; gl_Position = vec4(position.xy, 0., 1.); }`;
const TETE = `precision highp float; precision highp int;
in vec2 vU; layout(location=0) out highp vec4 o;\n`;

// 1. le mouvement : d'où venait ce point à l'image d'avant ? On prend le plus proche des neuf voisins, pour que les contours suivent leur objet
// et l'on compare sa distance à celle d'avant : un sol que l'homme vient de découvrir n'a pas de passé, il ne doit pas en garder la trace
const MOUV = TETE + `uniform highp sampler2D uP, uV, uD; uniform mat4 uAvant; uniform vec2 uL, uJ, uZ;
void main(){ ivec2 c = ivec2(gl_FragCoord.xy), m = ivec2(uL)-1; float d = 1.; ivec2 b = c;
 for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ ivec2 q = clamp(c+ivec2(x,y), ivec2(0), m); float e = texelFetch(uP, q, 0).r; if(e < d){ d = e; b = q; } }
 vec2 u = (vec2(b)+.5)/uL, v = texelFetch(uV, b, 0).xy; vec4 p = uAvant*vec4(u*2.-1., d*2.-1., 1.); vec2 a = p.xy/p.w*.5+.5, w = p.w > 0. ? u-uJ/uL-a+v : vec2(0.);
 float k = 0.; if(uZ.x != 0.){ // la distance, en mètres du jeu
  p /= p.w; vec4 q = p; vec2 h = (vec2(c)+.5-uJ)/uL-w; float av = texelFetch(uD, clamp(ivec2(h*uL), ivec2(0), m), 0).z;float at = uZ.y/(q.z+uZ.x); k = av > 0. ? smoothstep(.4, 1.3, at-av-.004*at) : 0.; }
 o = vec4(w, uZ.y/(d*2.-1.+uZ.x), k); }`;

// 2. le mélange : les neuf points voisins de l'image du moment, pesés selon leur vraie distance, et l'image fine d'avant ramenée à sa place
const MELE = avis => TETE + `uniform sampler2D uI; ${avis ? 'uniform highp sampler2D uS;' : ''} uniform highp sampler2D uM, uH; uniform vec2 uL, uG; uniform vec2 uJ; uniform float uNeuf, uMax, uSer, uC; uniform vec4 uR;
vec3 yc(vec3 c){ return vec3(dot(c, vec3(.25,.5,.25)), dot(c, vec3(.5,0.,-.5)), dot(c, vec3(-.25,.5,-.25))); }
vec3 rv(vec3 c){ float t = c.x-c.z; return vec3(t+c.y, c.x+c.z, t-c.y); }
vec4 passe(vec2 u){ // Catmull-Rom en cinq lectures : relire une image avec un simple lissage la rendrait floue à la longue
 vec2 p = u*uG, c = floor(p-.5)+.5, f = p-c, f2 = f*f, f3 = f2*f; vec2 w0 = uC*(2.*f2-f3-f), w1 = (2.-uC)*f3-(3.-uC)*f2+1., w3 = uC*(f3-f2), w2 = 1.-w0-w1-w3, w12 = w1+w2;
 vec2 a = (c-1.)/uG, b = (c+w2/w12)/uG, d = (c+2.)/uG;
 vec4 s = texture(uH, vec2(b.x,a.y))*w12.x*w0.y + texture(uH, vec2(a.x,b.y))*w0.x*w12.y + texture(uH, b)*w12.x*w12.y + texture(uH, vec2(d.x,b.y))*w3.x*w12.y + texture(uH, vec2(b.x,d.y))*w12.x*w3.y;
 return s/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y); }
void main(){
 vec2 pl = vU*uL+uJ; // où tombe ce point fin dans la petite image, décalage compris
 ivec2 c = ivec2(floor(pl)), m = ivec2(uL)-1; vec2 f = pl-vec2(c)-.5; float K = uG.x/uL.x; ${avis ? 'vec4 av = texture(uS, pl/uL); float ser = .55*exp(clamp(av.z, -1.5, 1.5)), ga = 1.6*exp(clamp(av.y, -2., 2.)), co = clamp(1.13/(1.+exp(-av.x-2.)), 0., 1.);' : 'float ser = uSer, ga = uR.x;'}
 vec3 S = vec3(0.), M1 = vec3(0.), M2 = vec3(0.), lo = vec3(9.), hi = vec3(-9.); float W = 0., wm = 0., P = 0.;
 for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec3 s = yc(texelFetch(uI, clamp(c+ivec2(x,y), ivec2(0), m), 0).rgb); vec2 d = vec2(x,y)-f; float r = dot(d,d);
  float w = exp(-r*ser*K*K), v = exp(-r*1.4); S += s*w; W += w; M1 += s*v; M2 += s*s*v; P += v; lo = min(lo, s); hi = max(hi, s); wm = max(wm, w); }
 S /= W; M1 /= P; M2 /= P; vec3 e = sqrt(max(M2-M1*M1, 0.));
 vec4 mv = texelFetch(uM, clamp(c, ivec2(0), m), 0); vec2 ua = vU-mv.xy;
 if(uNeuf > .5 || ua.x < 0. || ua.y < 0. || ua.x > 1. || ua.y > 1.){ o = vec4(rv(S), wm); return; }
 vec4 h = passe(ua); vec3 H = yc(max(h.rgb, 0.)); float n = clamp(h.a, 0., uMax);
 // l'image d'avant ne peut pas sortir de ce que montrent les voisins : c'est ce qui évite les traînées
 vec3 a = max(lo, M1-e*ga)-uR.w, b = min(hi, M1+e*ga)+uR.w, G = clamp(H, a, b); float ec = length((H-G)*vec3(1.,.6,.6)); n *= ${avis ? 'co' : 'clamp(1.-ec*uR.y, .15, 1.)*(1.-uR.z*clamp(length(mv.xy*uG)*.5, 0., 1.))'};
 float t = wm/(n+wm); o = vec4(max(rv(mix(G, S, t)), 0.), min(n+wm, uMax)); }`;

// 3. la dernière touche : un léger piqué, qui ne dépasse jamais les couleurs voisines
const PIQUE = avis => TETE + `uniform highp sampler2D uI; ${avis ? 'uniform highp sampler2D uS; uniform vec2 uL, uJ;' : 'uniform float uF;'}
void main(){ ${avis ? 'float uF = 1./(1.+exp(-texture(uS, vU+uJ/uL).w-1.5));' : ''} ivec2 c = ivec2(gl_FragCoord.xy), m = textureSize(uI, 0)-1; vec3 e = texelFetch(uI, c, 0).rgb, b = texelFetch(uI, min(c+ivec2(0,1), m), 0).rgb, d = texelFetch(uI, max(c-ivec2(1,0), ivec2(0)), 0).rgb, f = texelFetch(uI, min(c+ivec2(1,0), m), 0).rgb, h = texelFetch(uI, max(c-ivec2(0,1), ivec2(0)), 0).rgb;
 vec3 mn = min(min(b,d),min(f,h)), mx = max(max(b,d),max(f,h)); vec3 a = min(mn, e)/(4.*mx+1e-4), z = (1.-max(mx, e))/(4.*mn-4.-1e-4); vec3 l = max(-a, z); float k = max(-.1875, min(max(l.r, max(l.g, l.b)), 0.))*uF;
 o = vec4(clamp((k*(b+d+f+h)+e)/(4.*k+1.), 0., 1.), 1.); }`;

// 1 bis. le petit réseau de neurones : il regarde la petite image, l'image fine d'avant et le mouvement, et règle le mélange point par point.
// Il a appris sur des batailles de Kléos (outils/affineur). Trois couches de neuf voisins, huit canaux : le moins qu'il faut pour rester léger sur une tablette
const ENTREE = `precision highp float; precision highp int; layout(location=0) out highp vec4 o; layout(location=1) out highp vec4 o1; uniform sampler2D uI; uniform highp sampler2D uM, uH; uniform vec2 uL, uG, uJ;
vec3 yc(vec3 c){ return vec3(dot(c, vec3(.25,.5,.25)), dot(c, vec3(.5,0.,-.5)), dot(c, vec3(-.25,.5,-.25))); }
void main(){ ivec2 c = ivec2(gl_FragCoord.xy); vec3 L = yc(texelFetch(uI, c, 0).rgb); vec4 mv = texelFetch(uM, c, 0); vec4 h = texture(uH, (gl_FragCoord.xy-uJ)/uL-mv.xy); vec3 d = (yc(h.rgb)-L)*4.; vec2 q = abs(mv.xy*uG); o = vec4(L.x, L.y*2., mv.w, d.x); o1 = vec4(d.yz, h.a/14., min((q.x+q.y)/8., 1.)); }`;
const nb = v => { const t = (+v).toFixed(4); return t.includes('.') ? t : t + '.'; }, couche = (k, b, fin) => { // k[voisin][entrée][sortie]
  const S = b.length / 4; let c = `precision highp float; precision highp int; ${Array.from({ length: S }, (_, s) => `layout(location=${s}) out highp vec4 o${s};`).join(' ')} uniform highp sampler2D uA, uB; void main(){ ivec2 c = ivec2(gl_FragCoord.xy), m = textureSize(uA, 0)-1, q; vec4 a, b; ${Array.from({ length: S }, (_, s) => `vec4 r${s} = vec4(${b.slice(s * 4, s * 4 + 4).map(nb)});`).join(' ')}\n`;
  k.forEach((v, i) => { c += `q = clamp(c+ivec2(${i % 3 - 1},${(i / 3 | 0) - 1}), ivec2(0), m); a = texelFetch(uA, q, 0); b = texelFetch(uB, q, 0);`; for (let s = 0; s < S; s++) for (const [n, d] of [['a', 0], ['b', 4]]) c += ` r${s} += mat4(${[0, 1, 2, 3].flatMap(e => v[d + e].slice(s * 4, s * 4 + 4)).map(nb)})*${n};`; c += '\n'; });
  return c + Array.from({ length: S }, (_, s) => `o${s} = ${fin ? `r${s}` : `clamp(r${s}, 0., 4.)`};`).join(' ') + ' }'; };

// l'image telle quelle, étirée s'il le faut : c'est ce que fait le jeu aujourd'hui quand il baisse la finesse
const ETIRE = TETE + `uniform sampler2D uI; void main(){ o = vec4(texture(uI, vU).rgb, 1.); }`;

const image = (w, h, type, format = THREE.RGBAFormat, filtre = THREE.LinearFilter, count = 1) => new THREE.WebGLRenderTarget(w, h, { count, type, format, minFilter: filtre, magFilter: filtre, generateMipmaps: false, depthBuffer: false, stencilBuffer: false });

export class Affineur {
  constructor(r, poids = null) { // poids : ceux du réseau ; sans eux, des réglages fixes
    this.r = r; this.poids = poids; this.i = 0; this.neuf = true; this.pique = .85; this.max = 14; this.serre = .55; this.biais = -.6; this.sc = new THREE.Scene(); this.cam = new THREE.Camera();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.tri = new THREE.Mesh(g); this.tri.frustumCulled = false; this.sc.add(this.tri); this.sc.matrixWorldAutoUpdate = false;
    const mat = (f, u) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float; in vec3 position; ' + VERT, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }), v = value => ({ value });
    this.rejet = new THREE.Vector4(1.6, 6, 0, .004); this.L = new THREE.Vector2(); this.G = new THREE.Vector2(); this.J = new THREE.Vector2(); this.VP = new THREE.Matrix4(); this.VPa = new THREE.Matrix4(); this.IV = new THREE.Matrix4();
    this.mouv = mat(MOUV, { uP: v(null), uV: v(null), uD: v(null), uZ: v(new THREE.Vector2()), uAvant: v(new THREE.Matrix4()), uL: v(this.L), uJ: v(this.J) });
    this.S = v(null); this.C = v(.5); this.mele = this.fairMele(mat, v, false); this.etire = mat(ETIRE, { uI: v(null) }); this.fin = mat(PIQUE(false), { uI: v(null), uF: v(this.pique) });
    if (poids) { this.entree = mat(ENTREE, { uI: v(null), uM: v(null), uH: v(null), uL: v(this.L), uG: v(this.G), uJ: v(this.J) }); this.couches = poids.map(([k, b], i) => mat(couche(k, b, i === poids.length - 1), { uA: v(null), uB: v(null) })); this.meleR = this.fairMele(mat, v, true); this.finR = mat(PIQUE(true), { uI: v(null), uS: this.S, uL: v(this.L), uJ: v(this.J) }); }
  }
  fairMele(mat, v, avis) { return mat(MELE(avis), { uI: v(null), uM: v(null), uH: v(null), uS: this.S, uL: v(this.L), uG: v(this.G), uJ: v(this.J), uNeuf: v(1), uMax: v(this.max), uSer: v(this.serre), uR: v(this.rejet), uC: this.C }); }
  // w, h : la petite image ; W, H : l'écran
  tailler(w, h, W, H) {
    if (this.L.x === w && this.L.y === h && this.G.x === W && this.G.y === H) return; const ecran = this.G.x !== W || this.G.y !== H; this.L.set(w, h); this.G.set(W, H);
    this.rt?.depthTexture.dispose(); this.rt?.dispose(); this.rm?.dispose(); this.rn?.dispose(); const d = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type); d.format = THREE.DepthStencilFormat; d.minFilter = d.magFilter = THREE.NearestFilter;
    this.rt = new THREE.WebGLRenderTarget(w, h, { depthTexture: d, stencilBuffer: true, colorSpace: this.r.outputColorSpace, internalFormat: 'RGBA8', minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, count: 2 }); { const t = this.rt.textures[1]; t.internalFormat = 'RG16F'; t.format = THREE.RGFormat; t.type = THREE.HalfFloatType; t.colorSpace = THREE.NoColorSpace; } this.rt.isXRRenderTarget = true; // marquée comme un écran : mêmes programmes, mêmes couleurs
    [this.rm, this.rn] = [0, 1].map(() => image(w, h, THREE.HalfFloatType, THREE.RGBAFormat, THREE.NearestFilter)); this.vide = true; if (this.poids) { this.r1?.dispose(); this.r2?.dispose(); this.rs?.dispose(); this.r1 = image(w, h, THREE.HalfFloatType, THREE.RGBAFormat, THREE.NearestFilter, 2); this.r2 = image(w, h, THREE.HalfFloatType, THREE.RGBAFormat, THREE.NearestFilter, 2); this.rs = image(w, h, THREE.HalfFloatType); this.S.value = this.rs.texture; }
    if (ecran) { this.ra?.dispose(); this.rb?.dispose(); this.ra = image(W, H, THREE.HalfFloatType); this.rb = image(W, H, THREE.HalfFloatType); this.neuf = true; }
  }
  couper() { this.neuf = true; } // plan changé d'un coup : l'image d'avant ne sert plus
  passe(m, vers) { this.tri.material = m; this.r.setRenderTarget(vers); this.r.render(this.sc, this.cam); }
  dessiner(sc, cam, vers = null) { this.petite(sc, cam); this.agrandir(vers); }
  petite(sc, cam) {
    const r = this.r, gl = r.getContext(), P = cam.projectionMatrix, { x: w, y: h } = this.L; const n = Math.min(PHASES, Math.ceil(8 * (this.G.x / w) ** 2)), j = SUITE[this.i++ % n]; this.J.set(j[0], j[1]);
    this.Z = [P.elements[10], P.elements[14]]; this.VP.multiplyMatrices(P, cam.matrixWorldInverse); const e8 = P.elements[8], e9 = P.elements[9];
    P.elements[8] -= 2 * j[0] / w; P.elements[9] -= 2 * j[1] / h; cam.projectionMatrixInverse.copy(P).invert();
    if (biaiser(gl, this.biais + Math.log2(w / this.G.x))) r.state.reset();
    r.setRenderTarget(this.rt); r.render(sc, cam);
    // le décalage compris dans le retour en arrière : le point lu est celui de la caméra décalée
    this.IV.multiplyMatrices(P, cam.matrixWorldInverse).invert(); P.elements[8] = e8; P.elements[9] = e9; cam.projectionMatrixInverse.copy(P).invert();
  }
  agrandir(vers, image = this.rt.textures[0], prof = this.rt.depthTexture, vit = this.rt.textures[1]) {
    const r = this.r, sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    this.mouv.uniforms.uP.value = prof; this.mouv.uniforms.uV.value = vit; [this.rm, this.rn] = [this.rn, this.rm]; this.mouv.uniforms.uD.value = this.rn.texture; this.mouv.uniforms.uZ.value.set(this.Z[0], this.Z[1]); if (this.neuf || this.vide) this.r.setRenderTarget(this.rn), this.r.clear(true, false, false); this.vide = false; this.mouv.uniforms.uAvant.value.multiplyMatrices(this.neuf ? this.VP : this.VPa, this.IV); this.passe(this.mouv, this.rm);
    const R = this.poids && !this.sansReseau;
    if (R) { const e = this.entree.uniforms; e.uI.value = image; e.uM.value = this.rm.texture; e.uH.value = this.ra.texture; this.passe(this.entree, this.r1); let a = this.r1, b = this.r2; this.couches.forEach((m, i) => { m.uniforms.uA.value = a.textures[0]; m.uniforms.uB.value = a.textures[1]; this.passe(m, i === this.couches.length - 1 ? this.rs : b); [a, b] = [b, a]; }); }
    const mele = R ? this.meleR : this.mele, fin = R ? this.finR : this.fin, u = mele.uniforms; u.uI.value = image; u.uM.value = this.rm.texture; u.uH.value = this.ra.texture; u.uNeuf.value = this.neuf ? 1 : 0; u.uMax.value = this.max; u.uSer.value = this.serre; this.passe(mele, this.rb);
    [this.ra, this.rb] = [this.rb, this.ra]; fin.uniforms.uI.value = this.ra.texture; if (!R) fin.uniforms.uF.value = this.pique; this.passe(fin, vers);
    r.setRenderTarget(null); r.shadowMap.autoUpdate = sm; this.VPa.copy(this.VP); this.neuf = false;
  }
  // ce que le jeu dessine sans l'affineur doit garder ses textures d'origine
  // le rendu d'aujourd'hui (contours lissés quatre fois), pour comparer sur le même écran
  ordinaire(sc, cam, w, h) {
    const r = this.r; if (!this.ro || this.ro.width !== w || this.ro.height !== h) { this.ro?.dispose(); this.ro = new THREE.WebGLRenderTarget(w, h, { samples: 4, stencilBuffer: true, colorSpace: r.outputColorSpace, internalFormat: 'RGBA8', generateMipmaps: false }); this.ro.isXRRenderTarget = true; }
    this.sansBiais(); r.setRenderTarget(this.ro); r.render(sc, cam); const sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; this.etire.uniforms.uI.value = this.ro.texture; this.passe(this.etire, null); r.shadowMap.autoUpdate = sm; this.neuf = true;
  }
  regler(v) { if (biaiser(this.r.getContext(), v)) this.r.state.reset(); }
  sansBiais() { this.regler(0); }
}
