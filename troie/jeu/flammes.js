// Les flammes et leurs braises. Le feu est calculé en volume (outils/feu) : le gaz monte, rencontre l'air, brûle en nappes fines de suie brûlante. On en a filmé deux : une flamme haute, une nappe large.
// Chaque image dit combien ça brille, à quelle chaleur, et où va la matière : on glisse de l'une à l'autre sans flou, et la couleur est celle d'un corps chauffé.
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js';
import { temps } from './troupes.js';
import { vent, VENT_GLSL } from './vent.js';

const N = 420, CHEMIN = .12, RANGS = 4, FILMS = [['flamme', 1.30, 2.29], ['nappe', 2.80, .756]]; // nom du film, largeur du cadre pour un feu de taille 1, hauteur pour une largeur de 1
const film = (n, mip) => Object.assign(new THREE.TextureLoader().load(new URL(`../donnees/feu-${n}.webp?v=1`, import.meta.url).href), { generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter });
// la couleur d'un corps chauffé, de 1 000 à 2 050 degrés : rouge sombre, orange, or. Le feu garde sa propre courbe de lumière : passé dans celle du jeu, son cœur virait au blanc verdâtre
const CORPS = `vec3 corps(float t){ float k = 1000.+1050.*t; return vec3(1., 1.12*exp(-2573./k), 2.6*exp(-7355./k)); }
vec3 ecran(vec3 c){ return pow(1.-exp(-c), vec3(.4545)); }
`;
const dyn = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
const envoi = (a, n) => { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } };

export class Flammes {
  constructor(sc, uE = { value: 800 }, NB = 1200) {
    const opt = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, P = [], I = []; for (let j = 0; j <= RANGS; j++) { P.push(-1, j / RANGS, 0, 1, j / RANGS, 0); if (j < RANGS) { const o = j * 2; I.push(o, o + 1, o + 3, o, o + 3, o + 2); } }
    this.U = { uT: temps, uN: uni.nuit, uBr: uni.bruit, uE, uAirD: vent.U.uAirD, uAirV: vent.U.uAirV };
    // aF : lieu et taille ; aG : graine et ardeur (négative : un feu du soir, qui prend quand la nuit atteint ce degré), puis la vitesse de qui la porte
    this.lots = FILMS.map(([nom, large, haut], k) => {
      const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); const a = dyn(N, 4), b = dyn(N, 4); G.setAttribute('aF', a); G.setAttribute('aG', b); G.instanceCount = 0;
      const m = new THREE.Mesh(G, new THREE.ShaderMaterial({ ...opt, uniforms: { ...this.U, uF: { value: film(nom, true) }, uM: { value: film(nom + '-sens', false) } }, vertexShader: `attribute vec4 aF, aG; ${VENT_GLSL} uniform float uT, uN; varying vec2 vU; flat varying vec4 vI; flat varying float vA;
void main(){ float g = aG.x, g2 = fract(g*17.31), g3 = fract(g*91.7), y = position.y, ar = aG.y < 0. ? smoothstep(-aG.y, .14-aG.y, uN) : aG.y, w = aF.w*(aG.y < 0. ? sqrt(ar) : 1.)*(1.+.50*smoothstep(45., 135., distance(cameraPosition, aF.xyz))), l = w*${large.toFixed(2)}*(.88+.26*g2), h = w*${(large * haut).toFixed(3)}*(.90+.26*g3)*(1.+.07*sin(uT*2.3+g*40.));
  vU = vec2(position.x*(g3 > .5 ? .5 : -.5)+.5, y); vA = ar; float f = uT*(${k ? '27.+6.' : '31.+8.'}*g2)+g*64.; vI = vec4(floor(mod(f, 64.)), mod(floor(f)+1., 64.), fract(f), g);
  // vue de très haut, un peu plus grande que nature, pour que l'on voie ce qui brûle ; debout face à l'œil ; vue d'en haut, la flamme s'allonge et se couche un peu en arrière pour ne pas s'écraser ; le vent la prend par le haut, par bouffées
  vec3 d = cameraPosition-aF.xyz; vec2 r = normalize(vec2(d.z, -d.x)+vec2(1e-4)); float p = clamp(d.y/length(d), 0., .88), ve = .16+.09*sin(uT*.9+aF.x*.05)+.07*sin(uT*2.3+g*9.); vec3 q = aF.xyz+vec3(r.x, 0., r.y)*position.x*l*.5+vec3(0., (y-.03)*h*(1.+.34*p), 0.)-vec3(-r.y, 0., r.x)*y*h*p*.34+vec3(uAirV.x, 0., uAirV.y)*.78*ve*y*y*h; q.xz -= aG.zw*(.09/(1.+.05*length(aG.zw)))*y*sqrt(y)*h; vec4 v = viewMatrix*vec4(q, 1.); v.z += w*.40; gl_Position = projectionMatrix*v; }`,
        fragmentShader: `varying vec2 vU; flat varying vec4 vI; flat varying float vA; uniform float uN, uT; uniform sampler2D uF, uM, uBr; ${CORPS}
vec2 ou(float i, vec2 u){ return vec2((mod(i, 8.)+u.x)/8., 1.-(floor(i/8.)+1.-u.y)/8.); }
void main(){ const vec2 b = vec2(.006); vec2 u = vU; float s = vI.w*7.; vec2 e = texture2D(uBr, vec2(u.x*${k ? '.90' : '.45'}+s, u.y*.62-uT*.55)).rg-.5; u = clamp(u+e*vec2(.085, .05)*smoothstep(.05, .7, u.y), b, 1.-b); // chaque flamme danse à sa façon, sinon l'œil reconnaît le film
  vec2 c = clamp(u, .05, .95); vec3 m = texture2D(uM, ou(vI.x, c)).rgb, n = texture2D(uM, ou(vI.y, c)).rgb; vec4 p = texture2D(uF, ou(vI.x, clamp(u-(m.rg-.502)*${(2 * CHEMIN).toFixed(3)}*vI.z, b, 1.-b))), q = texture2D(uF, ou(vI.y, clamp(u+(n.rg-.502)*${(2 * CHEMIN).toFixed(3)}*(1.-vI.z), b, 1.-b)));
  float x = p.r*p.r*(1.-vI.z), z = q.r*q.r*vI.z, l = x+z, t = (p.a*x+q.a*z)/(l+1e-5), su = mix(m.b, n.b, vI.z);
  // le pied se perd dans ce qui brûle ; de près, des filets plus fins que le film
  float gr = texture2D(uBr, vec2(vU.x*1.7+s, uT*.35)).g, pi = smoothstep(.0, .16, vU.y-.10*gr*(.4+abs(vU.x-.5))); vec2 fi = texture2D(uBr, vec2(u.x*${k ? '4.2' : '2.0'}+s, u.y*${k ? '1.7' : '2.4'}-uT*${k ? '.9' : '1.2'})).gb; l *= pi*vA*mix(.58, 1.32, smoothstep(.30, .70, .55*fi.x+.45*fi.y)); su *= pi; if(l+su < .006) discard;
  float h = pow(l, 1.25); vec3 o = ecran(corps(clamp(t*.86+.30*(l-.45), 0., 1.))*h*3.0+vec3(.010, .008, .007)*su); gl_FragColor = vec4(o, max(1.-exp(-l*(3.6-1.2*uN)-su*.55), o.r*.93)); }` /* elle cache autant qu'elle brille : deux flammes l'une sur l'autre ne virent pas au jaune citron */ })); m.renderOrder = 4 + k * .01; m.frustumCulled = false; sc.add(m); return { m, G, a, b, n: 0 };
    });
    // le halo : l'air qui rougeoie autour des grands feux
    const H = new THREE.InstancedBufferGeometry(); H.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); H.setIndex([0, 1, 2, 0, 2, 3]); this.h = dyn(48, 4); H.setAttribute('aF', this.h); H.instanceCount = 0; this.gh = H; this.nh = 0;
    this.halo = new THREE.Mesh(H, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: this.U, vertexShader: `attribute vec4 aF; varying vec2 vU; flat varying float vF; uniform float uT; void main(){ vU = position.xy; vF = .86+.09*sin(uT*9.1+aF.x)+.06*sin(uT*21.+aF.z)+.05*sin(uT*3.7+aF.x*3.); vec4 v = viewMatrix*vec4(aF.xyz, 1.); v.xy += position.xy*aF.w; gl_Position = projectionMatrix*v; }`,
      fragmentShader: 'varying vec2 vU; flat varying float vF; uniform float uN; void main(){ float r = dot(vU, vU); if(r > 1.) discard; float k = (1.-r)*(1.-r); gl_FragColor = vec4(vec3(1.,.36,.07)*k*k*vF*(.17+.26*uN), 1.); }' })); this.halo.renderOrder = 4.1; this.halo.frustumCulled = false; sc.add(this.halo);
    // les braises : chacune connaît son foyer, la carte graphique calcule où elle en est. L'air chaud l'emporte, elle tournoie, file dans le vent et s'éteint
    const B = new THREE.InstancedBufferGeometry(); B.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); B.setIndex([0, 1, 2, 0, 2, 3]); this.e = dyn(NB, 4); B.setAttribute('aE', this.e); B.instanceCount = 0; this.ge = B; this.ne = 0; this.NB = NB;
    this.braises = new THREE.Mesh(B, new THREE.ShaderMaterial({ ...opt, uniforms: this.U, vertexShader: `attribute vec4 aE; ${VENT_GLSL} uniform float uT, uE; varying vec2 vU; flat varying vec2 vC; float hz(float n){ return fract(sin(n)*43758.5453); }
vec3 vole(float a, float v, vec3 al, float s, float R){ float m = (1.-exp(-a*.55))/.55, w = 1.-exp(-a*1.1); return vec3(al.x*R+al.z*w*1.5, v*m, al.y*R+al.x*w*1.5)+vec3(uAirV.x, 0., uAirV.y)*a*a*.42+vec3(sin(a*3.1+s)+.5*sin(a*7.3+s*2.), .55*sin(a*4.3+s*3.), cos(a*2.7+s*1.7)+.5*cos(a*6.1+s))*.34*min(a, 2.2); }
void main(){ float id = float(gl_InstanceID), h0 = hz(id*12.9898+.7), h1 = hz(id*78.233+1.3), R = aE.w, vie = 1.1+2.6*h0*h0+.25*min(R, 4.), q = uT/vie+h1, t = fract(q), a = t*vie, s = id*1.731+mod(floor(q), 97.)*5.13; vec3 al = vec3(hz(s), hz(s+3.7), hz(s+9.1))*2.-1.;
  float v = (2.0+3.4*hz(s+5.3))*(.75+.16*min(R, 4.)); vec3 P = aE.xyz+vole(a, v, al, s, R*.55), O = aE.xyz+vole(a-.045, v, al, s, R*.55); vec4 m = viewMatrix*vec4(P, 1.); vec2 d = m.xy-(viewMatrix*vec4(O, 1.)).xy; float L = length(d); vec2 x = L > 1e-4 ? d/L : vec2(0., 1.);
  float px = -m.z/uE, r = (.011+.020*h1*h1)*(1.-.5*t), e = max(r, .60*px); m.xy += x*position.y*(e+min(L*.6, .30))+vec2(x.y, -x.x)*position.x*e; m.z += .3; gl_Position = projectionMatrix*m; vU = position.xy;
  vC = vec2(.66-.52*t, smoothstep(0., .05, t)*(1.-smoothstep(.55, 1., t))*(.55+.45*sin(uT*(13.+17.*h0)+s))*mix(1., .30+.70*min(1., r/e), .8)); if(R <= 0.) gl_Position = vec4(2., 2., 2., 1.); }`,
      fragmentShader: `varying vec2 vU; flat varying vec2 vC; uniform float uN; ${CORPS} void main(){ float r = dot(vU, vU), k = (1.-r)*vC.y; if(k < .02) discard; gl_FragColor = vec4(ecran(corps(vC.x)*k*(2.9+1.2*uN)), min(1., k*1.6)); }` })); this.braises.renderOrder = 5.05; this.braises.frustumCulled = false; sc.add(this.braises);
  }
  get n() { return this.lots[0].n; }
  // n : combien de feux fixes on garde (ils sont toujours les premières flammes hautes)
  vider(n = 0) { this.lots[0].n = n; this.lots[1].n = 0; this.nh = 0; this.ne = n ? this.ne0 || 0 : 0; }
  fixer() { this.ne0 = this.ne; }
  // nappe : 0 pour une flamme, 1 pour une nappe ; graine fixe par foyer, sinon la flamme sauterait d'une image à l'autre
  mettre(x, y, z, t, nappe = 0, g = -1, ardeur = 1, u = 0, w = 0) { const L = this.lots[nappe]; if (L.n >= N || t < .03) return; const s = g < 0 ? Math.sin(x * 12.989 + z * 78.233 + nappe) * 43758.5 : g; L.a.setXYZW(L.n, x, y, z, t); L.b.setXYZW(L.n++, s - Math.floor(s), ardeur, u, w); }
  rougir(x, y, z, r) { if (this.nh < 48) this.h.setXYZW(this.nh++, x, y, z, r); }
  // k braises partent d'ici, à r près
  semer(x, y, z, r, k) { for (; k > 0 && this.ne < this.NB; k--) this.e.setXYZW(this.ne++, x, y, z, r); }
  envoyer() { for (const L of this.lots) { envoi(L.a, L.n); envoi(L.b, L.n); L.G.instanceCount = L.n; } envoi(this.h, this.nh); this.gh.instanceCount = this.nh; envoi(this.e, this.ne); this.ge.instanceCount = this.ne; }
}
