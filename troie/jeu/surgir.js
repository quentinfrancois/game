// Thétis sort de la mer. « Elle surgit de la mer grise, comme une brume » (Iliade I, 359) ; et quand elle vient avec ses sœurs, « autour d'elles le flot se brise » (XVIII, 66).
// Une lumière monte du fond, l'eau se bombe, puis s'ouvre en deux grandes ailes qui retombent au ralenti. Tout est calculé par la puce graphique à partir de l'instant s : rien à simuler.
import * as THREE from '../lib/three.module.min.js';
import { MAT, uni, CIEL } from './nature.js';
import { temps } from './troupes.js';

const EAU = .12, TAU = Math.PI * 2, doux = (v, a, b) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const H21 = 'float h21(vec2 p){ p = fract(p*vec2(.1031,.1197)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }\n';
const FIN = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// la nuit du jeu ne garde que du bleu ; la lueur d'une déesse, elle, a sa couleur. mer : la part de cette lueur dans la teinte
const LUEUR = '#include <tonemapping_fragment>\n gl_FragColor.rgb *= mix(vec3(1.), vec3(.34,1.26,.93), clamp(mer, 0., 1.));\n#include <colorspace_fragment>\n';

// la hauteur du flot autour d'elle : le dôme qui se lève, puis les anneaux qui s'en vont, et le clapot
const FLOT = `uniform vec4 uA, uB; uniform float uT; uniform sampler2D uBr;
float flot(vec2 q){ float d = length(q), n = texture2D(uBr, q*.045+uT*.011).g-.5, h = uA.x*exp(-.62*pow(d/uA.y, 2.7))*(1.+n*.40);
 for(int i = 0; i < 3; i++){ float s = uB.x-float(i)*1.15, c = .9+3.1*s, w = .55+.16*s, k = (d-c)/w; if(s > 0.) h += .62*exp(-k*k)*exp(-s*.42)*(1.+n*1.1)*(1.-.22*float(i)); }
 return h+(texture2D(uBr, q*.11-uT*.03).b-.5)*.16*smoothstep(0., .6, uA.z); }
`;

export class Surgir {
  constructor(sc, uE, x, z) {
    this.sc = sc; this.x = x; this.z = z; this.s = -9; const g = this.g = new THREE.Group(); g.position.set(x, EAU, z); g.updateMatrixWorld(); sc.add(g);
    // uA : hauteur et largeur du dôme, lumière du fond, hauteur des ailes ; uB : âge des anneaux, trame qui monte puis retombe, usure des ailes, écume
    const U = this.U = { uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uS: { value: 0 }, uT: temps, uBr: uni.bruit, uE, uEc: { value: MAT.ecume }, uV: { value: MAT.vagues }, uCi: uni.ciel, uSo: uni.soleil, uNu: uni.nuit, uDo: uni.dore, uAu: uni.aube };
    const mat = o => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, ...o }), pose = (geo, m, r) => { const e = new THREE.Mesh(geo, m); e.frustumCulled = false; e.renderOrder = r; g.add(e); return e; };
    this.nappe_(pose, mat); this.ailes_(pose, mat); this.gouttes_(pose, mat); this.brume_(pose, mat); this.maj(-9);
  }
  // la mer elle-même, soulevée : mêmes reflets, et la lumière qui vient d'en dessous
  nappe_(pose, mat) {
    const N = 64, K = 96, P = [], I = []; for (let i = 0; i <= N; i++) { const r = 20 * (i / N) ** 1.5; for (let k = 0; k < K; k++) { const a = k / K * TAU; P.push(Math.sin(a) * r, 0, Math.cos(a) * r); if (i) { const o = (i - 1) * K, e = (k + 1) % K; I.push(o + k, o + K + k, o + K + e, o + k, o + K + e, o + e); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
    pose(geo, mat({ defines: { AUBE: 1 }, side: THREE.DoubleSide, depthWrite: true, vertexShader: `${FLOT} varying vec3 vW; varying vec3 vN; varying vec2 vQ; varying float vH;
void main(){ vec2 q = position.xz; float e = .12, h = flot(q); vH = h; vN = vec3(h-flot(q+vec2(e,0.)), e, h-flot(q+vec2(0.,e))); vQ = q; vec4 w = modelMatrix*vec4(position.x, h, position.z, 1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`, fragmentShader: `precision highp float; uniform vec4 uA, uB; uniform float uT, uS; uniform sampler2D uBr, uEc, uV; varying vec3 vW; varying vec3 vN; varying vec2 vQ; varying float vH; ${CIEL}
void main(){ float d = length(vQ), bord = smoothstep(19.5, 9., d); if(bord*uA.z < .02) discard; vec3 V = normalize(cameraPosition-vW), N = normalize(vN); vec2 p = vW.xz; vec3 a = texture2D(uV, p*.15+vec2(uT*.021,-uT*.03)).xyz*2.-1., b = texture2D(uV, p.yx*.41+vec2(-uT*.05,uT*.03)).xyz*2.-1.; N = normalize(N+vec3(a.x+b.x*.7, 0., a.y+b.y*.7)*.20); if(dot(N,V) < 0.) N = reflect(N, V);
 float cv = max(dot(N,V), 0.), F = .03+.97*pow(1.-cv, 4.2); F *= mix(1., .62, smoothstep(.55, .08, cv)); vec3 R = reflect(-V, N); R.y = abs(R.y)+.03; vec3 re = min(ciel(normalize(R)), vec3(1.7))*.62;
 // la lumière du fond : un cœur, et le réseau que les vagues y dessinent
 vec2 fo = vQ+N.xz*1.6; float r1 = texture2D(uEc, fo*.105+vec2(uT*.016,0.)).b, r2 = texture2D(uEc, fo.yx*.083-vec2(0.,uT*.019)).b, re_ = min(r1,r2)*1.9+r1*r2, an = atan(vQ.x, -vQ.y), ru = smoothstep(.34, .70, texture2D(uBr, vec2(an*.9, d*.10-uT*.075)).g*.6+texture2D(uBr, vec2(an*2.3, d*.19-uT*.13)).b*.4), lu = uA.z*(exp(-dot(fo,fo)*.085)*1.25+exp(-length(fo)*.30)*.42), me = exp(-d*.16);
 vec3 c = mix(vec3(.0030,.011,.022), re, clamp(F, 0., 1.)); re_ = mix(re_*re_*1.5, ru*.85, smoothstep(.10, .62, vH)); vec3 gl = mix(vec3(.000,.120,.098), vec3(.060,.400,.320), clamp(lu*.50, 0., 1.))*lu*(.20+re_)*(.45+.55*cv+.5*smoothstep(0.,1.2,vH)); float mer = gl.g/(gl.g+c.g+.004); c += gl;
 vec3 Hh = normalize(V+uSo); c += vec3(.62,.76,.90)*(pow(max(dot(N,Hh),0.), 320.)*.30*smoothstep(.42,.62,texture2D(uBr, p*.9+uT*.05).g)+pow(max(dot(N,Hh),0.), 30.)*.012);
 // l'écume : serrée au pied des ailes, puis en dentelle qui s'élargit
 float f = uB.w, l = .9+2.6*max(0., uB.x), ti = texture2D(uEc, vQ*.15+a.xy*.02).r*.6+texture2D(uEc, vQ.yx*.37+.3).r*.5, no = texture2D(uBr, vQ*.07).g, pr = exp(-pow((d-1.9)/1.1, 2.))*1.2+smoothstep(l, l*.25, d+(no-.5)*3.)*.62+smoothstep(.20,.62,vH)*.5*smoothstep(.2, 1.1, uB.x), k = clamp(f*pr, 0., 1.), ec = smoothstep(1.-k, 1.-k+.45, ti+.05)*smoothstep(0., .2, k);
 c = mix(c, (vec3(.034,.048,.064)+vec3(.006,.075,.072)*lu)*(.55+.9*no), ec*.80); mer *= 1.-.6*ec; gl_FragColor = vec4(c, bord*smoothstep(0., .12, uA.z));
${LUEUR}}` }), 3);
  }
  // les ailes : deux nappes d'eau qui se lèvent de part et d'autre d'elle et s'écartent ; derrière elle, l'ouverture laisse passer la lune ; devant, rien ne la cache.
  // Minces, déchirées, traversées par la lumière. Dessinées deux fois : leurs couleurs, puis leur seule profondeur, pour que l'objectif les voie nettes
  ailes_(pose, mat) {
    const A = 120, V = 40, P = [], I = []; let o0 = 0; for (const c of [-1, 1]) for (const e of [0, 1]) { for (let j = 0; j <= V; j++) for (let i = 0; i <= A; i++) { P.push(i / A, j / V, c * (e + 1)); if (j && i) { const o = o0 + (j - 1) * (A + 1) + i - 1; I.push(o, o + A + 1, o + A + 2, o, o + A + 2, o + 1); } } o0 += (A + 1) * (V + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
    const vertexShader = `${FLOT} varying vec3 vP; varying vec3 vW; varying vec3 vM; varying float vH;
// u : du large (0) vers la plage (1) ; v : du flot à la cime ; c : le côté, et la nappe du dedans ou du dehors
vec3 aile(float u, float v, float c){ float k = sign(c), e = abs(c)-1., a = mix(.20, 2.30, u), pr = pow(sin(3.14159*pow(clamp(u, 0., 1.), .72)), .8), n = texture2D(uBr, vec2(u*.9+e*.37+k*.21, .13+e*.3)).g, h = uA.w*mix(1., .55, e)*pr*(.66+.55*n), r = mix(1.25, 2.3, e)+uB.x*.17, w = v*v;
 // la nappe monte droit, puis s'ouvre vers le dehors et retombe en crosse
 r += h*(.16*v+.46*w+.16*w*w)+.10*sin(u*26.+uT*.6+v*3.)*v; return vec3(k*sin(a)*r*1.18, h*(1.-pow(max(0., 1.-v), 1.35))*(1.-.10*w*w)-.12, cos(a)*r); }
void main(){ vec3 p = aile(position.x, position.y, position.z), q = aile(position.x+.01, position.y, position.z), t = aile(position.x, position.y+.03, position.z); vM = cross(q-p, t-p); vP = position; vH = p.y+.12; p.y += flot(p.xz); vec4 w = modelMatrix*vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
    const matiere = `uniform vec4 uA, uB; uniform float uT; uniform sampler2D uBr; uniform vec3 uSo; varying vec3 vP; varying vec3 vW; varying vec3 vM; varying float vH;
// x : ce qui reste de la nappe ; y : ses fils clairs ; z : le grain
vec3 eau(){ float v = vP.y, x = vP.x*5.+vP.z*1.7, y = vH*.16-uB.y*.16; x += (texture2D(uBr, vec2(x*.21, y*.55)).g-.5)*.55; float n1 = texture2D(uBr, vec2(x*.55, y*.42)).g, n2 = texture2D(uBr, vec2(x*1.7+.4, y*.9)).b, n3 = texture2D(uBr, vec2(x*4.6+.7, y*1.7)).r, n4 = texture2D(uBr, vec2(x*2.3, .37)).g, n = n1*.40+n2*.34+n3*.26;
 float cime = .98-.56*n4*(.55+.45*uB.z)+(n3-.5)*.20, s = mix(.02, .46, smoothstep(0., .85, v))+.40*uB.z*smoothstep(-.1, .5, v), a = smoothstep(s, s+.24, n)*smoothstep(cime, cime-.20, v), f = (smoothstep(.040, .0, abs(n2-.5-.06*sin(x*3.)))*.55+smoothstep(.58, .78, n3)*.55)*smoothstep(.10, .55, v)+smoothstep(cime-.30, cime-.06, v)*.9+smoothstep(.40, .70, n1*.5+n3*.5)*smoothstep(.34, .0, v)*.8; return vec3(a*smoothstep(0., .22, vH), f, n3); }
`;
    this.voiles = pose(geo, mat({ side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader, fragmentShader: matiere + `void main(){ vec3 e = eau(); if(e.x < .01) discard; vec3 V = normalize(cameraPosition-vW), N = normalize(vM+vec3(1e-5)); float ra = pow(1.-abs(dot(N,V)), 1.8), tr = pow(max(0., dot(-V, uSo)), 9.), sp = pow(abs(dot(N, normalize(V+uSo))), 60.), pied = exp(-max(0.,vH)*1.1);
 vec3 c = vec3(.007,.019,.030)+vec3(.030,.050,.070)*(ra*.8+tr*(.35+.9*e.z))+vec3(.085,.112,.140)*e.y*(.22+.50*ra+1.15*tr)+vec3(.40,.50,.60)*sp*.35, gl = vec3(.001,.170,.132)*uA.z*(pied*.7+.26*exp(-max(0.,vH)*.30))*(.35+e.z); float mer = gl.g/(gl.g+c.g+.004); c += gl; float al = e.x*clamp(.46+.32*ra+.30*e.y+.34*pied, 0., .97); gl_FragColor = vec4(c, 1.);
${LUEUR} gl_FragColor.rgb *= al; gl_FragColor.a = al*.80; }` }), 4);
    this.fonds = pose(geo, mat({ side: THREE.DoubleSide, transparent: true, depthWrite: true, colorWrite: false, vertexShader, fragmentShader: matiere + 'void main(){ if(eau().x < .20) discard; gl_FragColor = vec4(0.); }' }), 7);
  }
  // les gouttes : arrachées au bord des ailes, puis celles qui ruissellent d'elle ; au ralenti, chacune garde l'éclat de la lune
  gouttes_(pose, mat) {
    const n = 2600, D = new Float32Array(n * 4), E = new Float32Array(n * 4), R = Math.random, geo = new THREE.InstancedBufferGeometry(); geo.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    for (let i = 0; i < n; i++) { D.set([R(), R(), R(), R()], i * 4); E.set([R(), R(), R() ** 3, i % 9 < 2 ? 1 : 0], i * 4); } geo.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 4)); geo.setAttribute('aE', new THREE.InstancedBufferAttribute(E, 4)); geo.instanceCount = n;
    pose(geo, mat({ blending: THREE.AdditiveBlending, depthWrite: true, vertexShader: `attribute vec4 aD, aE; uniform vec4 uA, uB; uniform float uS; uniform vec3 uSo; varying vec2 vU; varying float vI;
void main(){ float t0, vie; vec3 p, v; float g = 1.9;
 if(aE.w < .5){ float k = aD.x < .5 ? -1. : 1., u = fract(aD.x*2.), a = mix(.20, 2.30, u), pr = pow(sin(3.14159*pow(u, .72)), .8), co = cos(a), si = k*sin(a); t0 = 1.05+4.2*aD.y*aD.y; float e = exp(-max(0., t0-2.6)*.40), vy = (2.1+2.4*aD.z)*(.35+.65*pr)*e, vr = .35+1.15*aD.w; p = vec3(si*1.18, 0., co)*(1.3+.5*aE.x); p.y = .1; v = vec3(si*vr*1.18, vy, co*vr); }
 else { float a = aD.x*6.2831853; t0 = 2.6+7.*aD.y; p = vec3(sin(a)*(.24+.20*aE.x), .3+2.4*aD.z, cos(a)*(.20+.16*aE.x)); p.y *= smoothstep(1.6, 4.6, t0); v = vec3(sin(a)*.10, .05, cos(a)*.10); g = 2.6; }
 float t = uS-t0; p += v*t; p.y -= .5*g*t*t; if(t < 0. || p.y < 0. || uS < .0){ gl_Position = vec4(2.,2.,2.,1.); return; }
 vec4 w = modelMatrix*vec4(p, 1.), m = viewMatrix*w; float r = (.009+.030*aE.z)*(aE.w > .5 ? .8 : 1.); vec2 f = (viewMatrix*vec4(v-vec3(0.,g*t,0.), 0.)).xy; float l = length(f); f = l > .01 ? f/l : vec2(0.,1.); float et = 1.+min(2.6, l*.55); vU = position.xy; r = max(r, -m.z*.0011); m.xy += (f*position.y*et+vec2(-f.y,f.x)*position.x)*r; gl_Position = projectionMatrix*m;
 vec3 V = normalize(cameraPosition-w.xyz); vI = (.10+.75*pow(max(0., dot(-V, uSo)), 7.)+.55*step(.93, fract(aE.x*7.3+uS*.9)))*smoothstep(0., .12, t)*min(1., p.y*5.); }`, fragmentShader: `varying vec2 vU; varying float vI; void main(){ float d = dot(vU,vU); if(d > .8) discard; float a = 1.-d; gl_FragColor = vec4(vec3(.62,.76,.92)*vI*a*1.1, 1.);
${FIN}}` }), 6);
  }
  // la brume : de grands voiles bas que la lune éclaire ; ils s'amassent avant elle, puis s'écartent
  brume_(pose, mat) {
    const L = [[-7, 7.5, 9, 2.4], [6.5, 8.5, 9, 2.6], [0, 11, 12, 3.4], [-13, 12, 12, 3], [13, 13, 12, 3.2], [-3.6, 3.4, 5.6, 1.5], [4.2, 3.8, 5.6, 1.6], [-9.5, 1.5, 7, 1.3], [9.5, 2, 7, 1.4], [1, 17, 18, 4.6], [-19, 18, 16, 4], [20, 19, 16, 4]], n = L.length, D = new Float32Array(n * 4), geo = new THREE.InstancedBufferGeometry(); geo.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); L.forEach((q, i) => D.set(q, i * 4)); geo.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 4)); geo.instanceCount = n;
    pose(geo, mat({ vertexShader: `attribute vec4 aD; uniform vec4 uA, uB; uniform float uS, uT; varying vec2 vU; varying vec2 vO; varying float vI; varying vec3 vW;
void main(){ float ou = smoothstep(.6, 5., uS); vec3 c = vec3(aD.x*(1.+.35*ou), -.25, aD.y*(1.+.12*ou)); c.x += sin(uT*.05+aD.y)*.8; vec4 w = modelMatrix*vec4(c, 1.); vec3 d = normalize(vec3(cameraPosition.x-w.x, 0., cameraPosition.z-w.z)); w.xyz += vec3(d.z,0.,-d.x)*position.x*aD.z+vec3(0.,1.,0.)*position.y*aD.w*(1.+.35*uA.z); vW = w.xyz; vU = position.xy; vO = aD.xy*.37; vI = smoothstep(2.5, 7., length(cameraPosition.xz-w.xz)); gl_Position = projectionMatrix*viewMatrix*w; }`, fragmentShader: `uniform sampler2D uBr; uniform vec4 uA; uniform float uT, uS, uNu; uniform vec3 uSo; varying vec2 vU; varying vec2 vO; varying float vI; varying vec3 vW;
void main(){ vec2 p = vec2(vW.x*.030+vW.z*.011, vW.y*.085)+vO; float n = texture2D(uBr, p+vec2(uT*.006,-uT*.004)).g*.6+texture2D(uBr, p*2.3-vec2(uT*.011,uT*.006)).b*.4, e = (1.-vU.x*vU.x)*(1.-vU.x*vU.x)*pow(1.-vU.y, 1.4)*smoothstep(0., .10, vU.y+.03), a = smoothstep(.34, .78, n+e*.22)*e*vI*.62*smoothstep(-6., -1., uS)*uNu; if(a < .004) discard;
 vec3 V = normalize(vW-cameraPosition); float lu = pow(max(0., dot(V, uSo)), 5.); gl_FragColor = vec4(vec3(.011,.018,.031)+vec3(.030,.044,.062)*lu+vec3(.002,.014,.014)*uA.z, a*.85);
${FIN}}` }), 3.5);
  }
  // s : les secondes depuis que le flot se lève ; avant zéro, la lumière s'éveille au fond
  maj(s) {
    this.s = s; const U = this.U, e = x => x * x * (3 - 2 * x), A = U.uA.value, B = U.uB.value; U.uS.value = s;
    A.x = 1.55 * doux(s, -.4, 1.5) * (1 - .86 * doux(s, 1.5, 3.6)) * (1 - doux(s, 9, 15)); A.y = 1.5 + .5 * doux(s, 1, 4); // le dôme, puis le socle d'eau qui la porte
    A.z = .42 * doux(s, -5, -.5) + .95 * doux(s, -.3, 1.7) - .75 * doux(s, 4.4, 12) - .30 * doux(s, 12, 20); // il en reste une lueur, où ses sœurs se baignent
    const T = 3.1, t = s - 1.05; A.w = t > 0 ? 5.1 * Math.max(0, t < T ? e(Math.min(1, t / T)) : 1 - ((t - T) / 5.8) ** 2) : 0; // l'eau monte d'un élan, s'arrête presque, et retombe
    B.x = Math.max(0, s - 1.1); B.y = t > 0 ? t < T ? 5.2 * (1 - (1 - t / T) ** 2) : 5.2 - .5 * 1.9 * (t - T) ** 2 : 0; B.z = doux(s, 3.9, 9.6); B.w = doux(s, .7, 2.2) * (1 - .9 * doux(s, 7, 17));
    this.voiles.visible = this.fonds.visible = A.w > .02 || s < -8; // gardées visibles tant que l'image est noire : la puce prépare leur matière avant qu'on les voie
  }
  // l'écume blanche, en vraies bouffées : serrée au pied des ailes tant qu'elles tiennent, soulevée là où elles retombent, et qui traîne autour d'elle
  ecumer(fx, s, dt) {
    this.mo = fx.mousse.lueur.value.set(this.x, this.z, 6.5, this.U.uA.value.z); const R = Math.random, un = (r, a, vr, vy, f, plat = R() < .45) => { const x = this.x + Math.sin(a) * r * 1.18, z = this.z + Math.cos(a) * r, vx = Math.sin(a) * vr, vz = Math.cos(a) * vr; fx.ecume(x, EAU, z, vx, vy, vz, f, { t: (.40 + .65 * R() ** 2) * f, vie: .8 + .5 * R(), plat, k: .6 });
      if (R() < .7) fx.grain(x, EAU + .1, z, vx * 1.5 + (R() - .5) * .8, vy * 1.5 + R(), vz * 1.5 + (R() - .5) * .8, .5 + R() * .5, -7, .05 + R() * .05, .03, 1, 1, 1, .8); }; // du blanc serré, et les gouttes qu'il lance
    const de = (k, n, f) => { const d = this.du ??= {}; d[k] = (d[k] || 0) + n * dt; while (d[k] > 1) { d[k]--; f(); } }, cote = () => (R() < .5 ? -1 : 1) * (.2 + R() * 2.1), A = s - 1.05;
    if (A > -.3 && A < 9) de('pied', 64 * Math.min(1, (9 - A) / 3), () => un((R() < .5 ? 1.25 : 2.3) + Math.max(0, A) * .17 + (R() - .5) * .5, cote(), .1 + R() * .5, .25 + R() * .9, .7 + R() * .7));
    if (A > -.3 && A < 2) de('elan', 46, () => un(1.4 + R() * .9, cote(), .5 + R() * 1.1, 1.4 + R() * 2.2, .8 + R() * .8));
    if (A > 4.4 && A < 8.6) de('chute', 42, () => un(2.6 + R() * 2.6 + (A - 4.4) * .22, cote(), .4 + R() * .9, .5 + R() * .9, .7 + R() * .8));
    if (A > 7 && A < 14) de('reste', 9, () => un(1.2 + R() * 4, R() * TAU, .2, .1 + R() * .2, .7 + R() * .6));
  }
  // elle monte avec l'eau : d'abord cachée, puis debout sur le flot
  hauteur(s) { const u = Math.min(1, Math.max(0, (s - .9) / 6.2)); return -3.75 + 3.45 * (1 - (1 - u) ** 2.2) * doux(u, -.25, .35); }
  fermer() { if (this.mo) this.mo.w = 0; this.sc.remove(this.g); this.g.traverse(e => { e.geometry?.dispose(); e.material?.dispose(); }); }
}
