// Le firmament : le vrai ciel, celui que l'on voit à hauteur d'homme quand on incarne un héros.
// L'air est calculé comme dans la nature (la lumière du soleil se disperse dans soixante kilomètres d'atmosphère : bleu au zénith, blanc à l'horizon, or puis pourpre quand l'astre est bas).
// Les nuages sont des volumes traversés pas à pas par la lumière ; on les peint par petits carreaux, quelques milliers de points par image, et deux états se fondent l'un dans l'autre.
// Vu du ciel, en bataille, on garde l'ancienne voûte (nature.js) : rien ne change.
import * as THREE from '../lib/three.module.min.js';
import { course } from './lumiere.js';

const PI = Math.PI, D = PI / 180, S = Math.sin, C = Math.cos, borne = (x, a, b) => Math.min(b, Math.max(a, x)), li = (t, a, b) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let BM = .0052, BMA = .0058; // la poussière dans l'air : peu à midi, plus quand le soleil est bas, et le couchant s'embrase
// l'air : rayon de la Terre et du haut de l'air (km), ce que les molécules, les poussières et l'ozone dispersent ou retiennent par kilomètre
const RT = 6360, RA = 6420, BR = [.005802, .013558, .0331], BO = [.00065, .001881, .000085], G = .78, ALT = .25;
const CT = 900, HN = 2.1; // les nuages : la courbure qui les couche sur l'horizon, et leur hauteur moyenne

const AIR = `uniform float uBm;
const float PI = 3.14159265, RT = ${RT}., RA = ${RA}.; const vec3 BR = vec3(${BR}), BO = vec3(${BO});
float sortie(vec3 p, vec3 d, float R){ float b = dot(p,d), c = dot(p,p)-R*R; return -b+sqrt(max(0., b*b-c)); }
vec3 dens(float h){ return vec3(exp(-h/8.), exp(-h/1.2), max(0., 1.-abs(h-25.)/15.)); }
vec3 passe(vec3 p, vec3 d){ float T = sortie(p,d,RA), a = 0.; vec3 o = vec3(0.); float sol = 1e3; for(int i = 0; i < 10; i++){ float u = (float(i)+1.)/10., t = T*u*u, m = (a+t)*.5; vec3 q = p+d*m; float h = length(q)-RT; sol = min(sol, h); o += dens(max(h,0.))*(t-a); a = t; } return exp(-(BR*o.x+vec3(uBm*1.12)*o.y+BO*o.z))*smoothstep(-9.,1.,sol); }
vec3 air(vec3 d, vec3 s){ vec3 p = vec3(0., RT+${ALT}, 0.), o = vec3(0.), L = vec3(0.); float T = sortie(p,d,RA), a = 0., m = dot(d,s), pr = .0596831*(1.+m*m), pm = .1193662*(1.-${G * G})*(1.+m*m)/((2.+${G * G})*pow(max(1e-3, 1.+${G * G}-2.*${G}*m), 1.5)), ps = .055*smoothstep(-.20,.30,s.y);
 for(int i = 0; i < 20; i++){ float u = (float(i)+1.)/20., t = T*u*u, h = t-a; vec3 q = p+d*(a+h*.5); float r = length(q); vec3 n = dens(max(r-RT,0.)); vec3 dt = n*h; vec3 e = exp(-(BR*(o.x+dt.x*.5)+vec3(uBm*1.12)*(o.y+dt.y*.5)+BO*(o.z+dt.z*.5))), f = passe(q, s); L += e*((BR*n.x*pr+uBm*n.y*pm)*f+(BR*n.x+uBm*n.y)*ps*vec3(.80,.90,1.))*h; o += dt; a = t; } return L*vec3(1.09,.965,1.06); }
`;
// la même chose en clair, pour teinter la terre : la couleur de l'horizon, du soleil, de la voûte
const sortie = (p, d, R) => { const b = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], c = p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - R * R; return -b + Math.sqrt(Math.max(0, b * b - c)); };
function passe(p, d, o = [0, 0, 0]) { const T = sortie(p, d, RA); let a = 0, x = 0, y = 0, z = 0, sol = 1e3; for (let i = 1; i <= 10; i++) { const t = T * (i / 10) ** 2, m = (a + t) / 2, h = Math.hypot(p[0] + d[0] * m, p[1] + d[1] * m, p[2] + d[2] * m) - RT, k = Math.max(h, 0), e = t - a; sol = Math.min(sol, h); x += Math.exp(-k / 8) * e; y += Math.exp(-k / 1.2) * e; z += Math.max(0, 1 - Math.abs(k - 25) / 15) * e; a = t; } const f = li(sol, -9, 1); for (let c = 0; c < 3; c++) o[c] = Math.exp(-(BR[c] * x + BMA * y + BO[c] * z)) * f; return o; }
export function air(d, s) {
  const p = [0, RT + ALT, 0], T = sortie(p, d, RA), m = d[0] * s[0] + d[1] * s[1] + d[2] * s[2], pr = .0596831 * (1 + m * m), pm = .1193662 * (1 - G * G) * (1 + m * m) / ((2 + G * G) * Math.max(1e-3, 1 + G * G - 2 * G * m) ** 1.5), ps = .055 * li(s[1], -.20, .30), MS = [.80, .90, 1], L = [0, 0, 0], f = [0, 0, 0]; let a = 0, x = 0, y = 0, z = 0;
  for (let i = 1; i <= 20; i++) { const t = T * (i / 20) ** 2, h = t - a, q = p.map((v, k) => v + d[k] * (a + h / 2)), k = Math.max(0, Math.hypot(...q) - RT), n = Math.exp(-k / 8), u = Math.exp(-k / 1.2), w = Math.max(0, 1 - Math.abs(k - 25) / 15); passe(q, s, f); for (let c = 0; c < 3; c++) L[c] += Math.exp(-(BR[c] * (x + n * h / 2) + BMA * (y + u * h / 2) + BO[c] * (z + w * h / 2))) * ((BR[c] * n * pr + BM * u * pm) * f[c] + (BR[c] * n + BM * u) * ps * MS[c]) * h; x += n * h; y += u * h; z += w * h; a = t; } L[0] *= 1.09; L[1] *= .965; L[2] *= 1.06; return L;
}

/* ---------- le grain des nuages : un cube de bruit qui se répète sans couture ---------- */
const GRAIN = `
uniform float uK; vec3 h3(vec3 p, float n){ p = mod(p, n); uvec3 q = uvec3(ivec3(p))*uvec3(1597334673u,3812015801u,2798796415u); uint h = (q.x^q.y^q.z); q = h*uvec3(1597334673u,3812015801u,2798796415u); return vec3(q)*(1./4294967295.); }
float perl(vec3 x, float n){ vec3 p = floor(x), w = fract(x), u = w*w*w*(w*(w*6.-15.)+10.); float r = 0.; vec4 a, b; for(int i = 0; i < 8; i++){ vec3 o = vec3(float(i&1), float((i>>1)&1), float(i>>2)); float v = dot(h3(p+o,n)*2.-1., w-o); if(i < 4) a[i] = v; else b[i-4] = v; } a = mix(a, b, u.z); vec2 c = mix(a.xy, a.zw, u.y); return mix(c.x, c.y, u.x); }
float cell(vec3 x, float n){ vec3 p = floor(x), f = fract(x); float m = 1e3; for(int i = -1; i <= 1; i++) for(int j = -1; j <= 1; j++) for(int k = -1; k <= 1; k++){ vec3 o = vec3(float(i),float(j),float(k)), q = o+h3(p+o,n)-f; m = min(m, dot(q,q)); } return 1.-min(1., m); }
void main(){ vec3 u = vec3(gl_FragCoord.xy/64., uK); float p = 0., a = 1.; for(int i = 0; i < 4; i++){ float n = 4.*exp2(float(i)); p += perl(u*n, n)*a; a *= .55; } p = clamp(p*.62+.5, 0., 1.);
 float w1 = cell(u*4.,4.), w2 = cell(u*8.,8.), w3 = cell(u*16.,16.), f = w1*.625+w2*.25+w3*.125, t = clamp((p-(1.-f)*.62)/(1.-(1.-f)*.62), 0., 1.); float b = 0.; a = 1.; for(int i = 0; i < 3; i++){ float n = 3.*exp2(float(i)); b += perl(u*n+.5, n)*a; a *= .5; }
 gl_FragColor = vec4(t, w2*.62+w3*.38, w3, clamp(b*.75+.5, 0., 1.)); }`;

/* ---------- les nuages, peints par carreaux dans une carte du ciel ---------- */
// la carte : tout l'horizon en largeur ; en hauteur, plus de points près de l'horizon. r lumière du soleil, v lumière du ciel, b voiles d'altitude, a ce que le nuage cache
const NUAGES = `
precision highp sampler3D; uniform sampler3D uG; uniform vec2 uTa; uniform vec3 uS, uDe; uniform float uCo; const float PI = 3.14159265, R = ${CT}., B = 1.25, H = 4.0;
float coq(float y, float h){ return -R*y+sqrt(R*R*y*y+2.*R*h+h*h); }
float dens(vec3 p, float fin){ float h = (length(p+vec3(0.,R,0.))-R-B)/(H-B); if(h < 0. || h > 1.) return 0.; vec3 w = vec3(p.x+uDe.x, h*(H-B), p.z+uDe.y); float c = texture(uG, vec3(w.x, uDe.z*.6, w.z)*.0147).a*.66+texture(uG, vec3(w.z*.9+w.x*.3, uDe.z+3.1, w.x-w.z*.3)*.0415).a*.34; c = smoothstep(.60-uCo*.34, .86-uCo*.30, c); if(c < .01) return 0.;
 float ht = mix(.34, 1., c), g = smoothstep(0.,.07,h)*(1.-smoothstep(ht*.45, ht, h)); float n = texture(uG, w*vec3(.118,.150,.118)+vec3(0.,uDe.z,0.)).r; float d = clamp((n*g-(1.-c*.78))/(c*.78), 0., 1.); if(d <= 0.) return 0.;
 vec3 e = texture(uG, w*.47+vec3(0.,uDe.z*2.,0.)).rgb; float det = mix(1.-e.g, e.g, clamp(h*5.,0.,1.)); if(fin > .5){ vec3 k = texture(uG, w.zxy*1.31).rgb; det = det*.68+mix(1.-k.g, k.g, clamp(h*5.,0.,1.))*.32; } d = clamp((d-det*.34)/(1.-det*.34), 0., 1.); return d*(.35+.65*h)*smoothstep(0.,.25,d+.10); }
float hg(float m, float g){ return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*m, 1.5); }
void main(){ vec2 u = gl_FragCoord.xy/uTa; float el = u.y*u.y*PI*.5, az = u.x*2.*PI; vec3 d = vec3(cos(az)*cos(el), sin(el), sin(az)*cos(el)); float t0 = coq(d.y,B), t1 = min(coq(d.y,H), t0+16.), m = dot(d,uS);
 float gr = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))), n = mix(64., 44., smoothstep(0.,.5,d.y)), pas = (t1-t0)/n, t = t0+pas*gr, T = 1., L = 0., A = 0.; const float X = 26.;
 vec3 ph = vec3(hg(m,.72)*.62+hg(m,-.18)*.38, hg(m,.40)*.7+hg(m,-.10)*.3, hg(m,.15)); ph.x = min(ph.x, 1.6);
 float fi = 0., lg = pas; for(int i = 0; i < 120; i++){ if(t > t1 || T < .012) break; vec3 p = d*t; float q = dens(p, step(t, 26.)); if(q > .002 && fi < .5 && i > 0){ /* on entre dans un nuage : un pas en arrière, puis à petits pas */ t = max(t0, t-pas*.75); fi = 7.; lg = pas*.27; continue; } if(q > .002) fi = 7.; else { fi -= 1.; if(fi < .5) lg = pas; } if(q > .002){ float o = 0., e = .05, a = 0.; for(int j = 0; j < 6; j++){ float k = a+e*.5; o += dens(p+uS*k, 0.)*e; a += e; e *= 1.75; } o *= X; float h = clamp((length(p+vec3(0.,R,0.))-R-B)/(H-B), 0., 1.), x = q*X, dT = exp(-x*lg);
   float s = exp(-o)*ph.x+.62*exp(-o*.32)*ph.y+.44*exp(-o*.09)*ph.z; s *= mix(1., 1.-exp(-(o*.7+x*.12)*2.), .42*smoothstep(.9,-.2,m)); float am = mix(.34,1.,pow(h,.7))*mix(1.,.55,smoothstep(0.,.7,q)); L += T*(1.-dT)*s; A += T*(1.-dT)*am; T *= dT; } t += lg; }
 // les voiles d'altitude, étirés par le vent des hauteurs
 float tc = coq(d.y, 9.); vec2 c = d.xz*tc+uDe.xy*.55, k = vec2(c.x*.83+c.y*.56, c.y*.83-c.x*.56); float f1 = texture(uG, vec3(k.x*.0052, .31+uDe.z*.3, k.y*.0190)).a, f2 = texture(uG, vec3(k.x*.021+f1*.35, .7, k.y*.085+f1*.2)).a, f3 = texture(uG, vec3(k.x*.060, .2, k.y*.33+f2*.4)).g; float ci = smoothstep(.50,.80,f1)*smoothstep(.34,.74,f2)*(.45+.55*f3); ci *= smoothstep(.0,.07,d.y)*.50;
 gl_FragColor = vec4(sqrt(clamp(L*2.2,0.,1.)), A, ci, 1.-T)+(gr-.5)/255.; }`;

/* ---------- la voûte ---------- */
const VOUTE_V = 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position = p.xyww; gl_Position.z = p.w*.999995; }';
const COULEUR = `
uniform sampler2D uAir, uN0, uN1, uBr; uniform vec3 uSa, uEc, uAm, uDq, uNz; uniform vec4 uDk; uniform float uF, uNu, uEx;
vec3 lair(vec3 d){ float a = acos(clamp(dot(normalize(d.xz+1e-5), normalize(uSa.xz)), -1., 1.))/3.14159265, v = sqrt(asin(clamp(d.y,0.,1.))/1.5707963); return texture2D(uAir, vec2(a,v)).rgb; }
vec2 ou(vec3 q){ q = normalize(q); return vec2(atan(q.z,q.x)*.15915494, sqrt(asin(clamp(q.y,0.,1.))/1.5707963)); }
vec3 firmament(vec3 d, out float cache){ vec3 c = lair(d)*uEx, h0 = c; float y = max(d.y,.0008), t = -${CT}.*y+sqrt(${CT * CT}.*y*y+${(2 * CT * HN + HN * HN).toFixed(2)}); vec3 p = d*t; vec4 n = mix(texture2D(uN0, ou(p+vec3(uDk.x,0.,uDk.y))), texture2D(uN1, ou(p+vec3(uDk.z,0.,uDk.w))), uF);
 // l'air de la nuit, plus sombre au zénith
 c += uNz*mix(1.9, .75, smoothstep(0.,.5,d.y));
 float l = n.r*n.r/2.2, a = n.a; vec2 w = p.xz+uDk.xy; float g = texture2D(uBr, w*.33).r*.6+texture2D(uBr, w.yx*.91+.3).g*.4-.5; float e = 4.*a*(1.-a); float a2 = clamp(a+g*e*.62, 0., 1.), k = a2/max(a,.02)*(1.+g*.16*a); l *= k; float am = n.g*k;
 float m = max(dot(d,uSa),0.); vec3 ci = mix(uEc, vec3(dot(uEc, vec3(.3,.55,.15))), .5*smoothstep(.05,.3,uSa.y))*(.080+.10*pow(m,6.)+.16*pow(m,90.))+uAm*.80; c = mix(c, ci*uEx, n.b*(1.-.35*smoothstep(.30,.02,d.y))); cache = a2+(1.-a2)*n.b*.55;
 vec3 nu = (uEc*l+uAm*am)*uEx+uNz*am*2.4; float loin = 1.-exp(-t/34.); nu = mix(nu, h0*a2, loin*.86); return c*(1.-a2)+nu; }`;
const VOUTE_F = `varying vec3 vD; uniform vec3 uLu; uniform float uK, uT; ${COULEUR}
float hci(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
void main(){ vec3 d = normalize(vD), v = normalize(vec3(d.x, max(d.y,.0012), d.z)); float ca; vec3 c = firmament(v, ca), c0 = c; float m = dot(d,uSa), cl = 1.-ca;
 // le disque du soleil, son bord qui s'assombrit, et l'éblouissement autour
 if(m > 0.){ float r = acos(min(m,1.))/.0142, di = smoothstep(1.06,.94,r); c += uDq*(di*(.55+.45*sqrt(max(0.,1.-r*r)))*26.*cl*cl+(exp(-r*.50)*4.2+exp(-r*.13)*.34+exp(-r*.030)*.020)*(.25+.75*cl)); }
 if(uNu > .02){ vec3 g = d*190., i = floor(g), f = fract(g)-.5; float h = hci(i), e = smoothstep(.986,1.,h)*smoothstep(.34,.04,length(f+.5*(vec3(hci(i+3.),hci(i+5.),hci(i+9.))-.5))); vec3 gt = mix(vec3(1.,.86,.72), vec3(.78,.88,1.), fract(h*531.)); float vl = exp(-pow(dot(d,normalize(vec3(.52,.46,-.72)))*3.6,2.))*(.55+.9*texture2D(uBr, d.xz*1.3+d.y).g); c += (gt*e*(1.3+2.2*fract(h*917.))*(.75+.25*sin(uT*2.+h*4000.))+vec3(.030,.036,.055)*vl)*smoothstep(.0,.16,d.y)*uNu*cl*cl;
  float q = dot(d,uLu)*smoothstep(.45,.85,uNu), dL = 0.; if(q > .9993){ /* la lune : ses mers sombres, et le bord qui s'éteint un peu */ vec3 a = normalize(cross(uLu, vec3(0.,1.,0.))); vec2 k = vec2(dot(d,a), dot(d,cross(a,uLu)))/.0235; float me = exp(-dot(k-vec2(-.34,.36),k-vec2(-.34,.36))*7.)+.9*exp(-dot(k-vec2(.10,.42),k-vec2(.10,.42))*13.)+.8*exp(-dot(k-vec2(.36,.14),k-vec2(.36,.14))*15.)+.7*exp(-dot(k-vec2(-.50,-.10),k-vec2(-.50,-.10))*9.)+.5*exp(-dot(k-vec2(-.16,-.38),k-vec2(-.16,-.38))*16.), r2 = dot(k,k); dL = smoothstep(1.,.90,r2)*smoothstep(.45,.85,uNu); c = mix(c, c0, dL); c += vec3(1.,.90,.74)*dL*(.95-.22*r2)*(1.-.58*min(1.,me))*cl; } c += vec3(.70,.82,1.)*(pow(max(q,0.),1400.)*.34*(1.-.9*dL)+pow(max(q,0.),60.)*.055)*uNu*(.3+.7*cl); }
 c = mix(c, lair(vec3(d.x,.03,d.z))*uEx+uNz*1.9, smoothstep(.002,-.02,d.y)); gl_FragColor = vec4(c, uK);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }`;
// le même ciel, en petit, dans le format que lit l'eau (CIEL dans nature.js)
const MIROIR_F = `uniform vec2 uTm; ${COULEUR} void main(){ vec2 u = gl_FragCoord.xy/uTm; float az = (u.x-.594)*6.2831853+atan(uSa.z,uSa.x), v = (1.-u.y)*560./1024.*3.14159265; vec3 d = vec3(sin(v)*cos(az), max(cos(v),.004), sin(v)*sin(az)); float k; vec3 c = firmament(d,k)/vec3(1.75,1.68,1.60); gl_FragColor = vec4(pow(c/(1.+c), vec3(1./2.2)), 1.); }`;

const plein = f => new THREE.ShaderMaterial({ glslVersion: null, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy,0.,1.); }', fragmentShader: f });
export class Firmament {
  constructor(r, sc, bruit, petit) {
    this.r = r; this.K = 0; this.pret = 0; this.tc = petit ? [2048, 512] : [4096, 768]; this.car = 128; this.vent = [0, 0, 0]; this.bruit = bruit; this.soleil = new THREE.Vector3(0, 1, 0); this.astre = new THREE.Vector3(); this.lune = new THREE.Vector3(0, 1, 0); this.T = 0; this.n = 0;
    this.q = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); this.q.frustumCulled = false; this.s2 = new THREE.Scene(); this.s2.add(this.q); this.c2 = new THREE.Camera();
    const cible = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
    this.g3 = new THREE.WebGL3DRenderTarget(64, 64, 64, { depthBuffer: false }); { const t = this.g3.texture; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; }
    this.la = cible(96, 64, { type: THREE.HalfFloatType }); this.cartes = [0, 1, 2].map(() => cible(...this.tc, { wrapS: THREE.RepeatWrapping })); this.mi = cible(256, 140, { wrapS: THREE.RepeatWrapping });
    this.mG = plein(GRAIN); this.mG.uniforms = { uK: { value: 0 } }; this.mL = plein(`uniform vec3 uS; ${AIR} void main(){ vec2 u = gl_FragCoord.xy/vec2(96.,64.); u = (gl_FragCoord.xy-.5)/vec2(95.,63.); float a = u.x*PI, e = u.y*u.y*PI*.5; vec3 s = vec3(sqrt(max(0.,1.-uS.y*uS.y)), uS.y, 0.); gl_FragColor = vec4(air(vec3(cos(a)*cos(e), sin(e), sin(a)*cos(e)), s), 1.); }`); this.mL.uniforms = { uS: { value: this.soleil }, uBm: { value: BM } };
    this.mN = plein(NUAGES); this.mN.uniforms = { uG: { value: this.g3.texture }, uTa: { value: new THREE.Vector2(...this.tc) }, uS: { value: new THREE.Vector3(0, 1, 0) }, uDe: { value: new THREE.Vector3() }, uCo: { value: .5 } };
    const U = this.U = { uAir: { value: this.la.texture }, uN0: { value: this.cartes[0].texture }, uN1: { value: this.cartes[1].texture }, uBr: { value: bruit }, uSa: { value: this.soleil }, uLu: { value: this.lune }, uEc: { value: new THREE.Vector3() }, uAm: { value: new THREE.Vector3() }, uDq: { value: new THREE.Vector3() }, uNz: { value: new THREE.Vector3() }, uDk: { value: new THREE.Vector4() }, uF: { value: 0 }, uNu: { value: 0 }, uEx: { value: 9 }, uK: { value: 0 }, uT: { value: 0 }, uTm: { value: new THREE.Vector2(256, 140) } };
    this.mM = plein(MIROIR_F); this.mM.uniforms = U; this.dec = [[0, 0], [0, 0], [0, 0]]; this.ca = 0; this.nc = 0;
    const d = this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, transparent: true, fog: false, uniforms: U, vertexShader: VOUTE_V, fragmentShader: VOUTE_F })); d.frustumCulled = false; d.renderOrder = -2; d.visible = false; sc.add(d);
    this.brume = new THREE.Color(); this.or = new THREE.Vector3(1, 1, 1);
  }
  peindre_(m, rt, k, x, y, w, h) { const r = this.r, av = r.getRenderTarget(), ac = r.autoClear; this.q.material = m; r.autoClear = false; if (w) { rt.viewport.set(x, y, w, h); rt.scissor.set(x, y, w, h); rt.scissorTest = true; } r.setRenderTarget(rt, k || 0); r.render(this.s2, this.c2); r.setRenderTarget(av); r.autoClear = ac; }
  // où est le soleil dans le ciel : il sort de l'horizon à l'aube, culmine au milieu du jour, se couche le soir. Il reste du côté d'où vient la lumière ; un peu plus bas qu'elle, pour qu'un cavalier le voie
  ou(h, J, N, saison, jours) {
    const fin = J + 4, x0 = jours ? 0 : .17, x = x0 + (1 - x0) * h / fin, top = [30, 34, 27, 23][saison]; let e; if (h > J + N - 22 && jours !== -1) e = -11 * (J + N - h) / 22 - .5; else if (h > fin) e = Math.max(-17, -(h - fin) * .42); else e = top * Math.pow(Math.max(0, S(PI * Math.min(1, x))), .8) - (jours ? .5 * (1 - li(h, 0, 9)) : 0);
    const h2 = h > J + N - 22 ? 0 : Math.min(h, J); course(this.astre, null, h2, J, N, saison, false, false); const a = Math.atan2(this.astre.z, this.astre.x) + (h > J ? .10 * Math.min(1, (h - J) / 40) : 0); this.soleil.set(C(a) * C(e * D), S(e * D), S(a) * C(e * D)); this.haut = e; return e;
  }
  // une image : voulu vaut vrai quand on est à cheval parmi les hommes ; o = { h, J, N, saison, jours, nuit, vent: [x, z] }
  maj(dt, voulu, o) {
    if (this.fige) return;
    this.T += dt; if (this.ng === undefined) this.ng = 0; if (this.ng < 64) { for (let i = 0; i < 4; i++) { this.mG.uniforms.uK.value = (this.ng + .5) / 64; this.peindre_(this.mG, this.g3, this.ng++); } return; }
    const pret = this.nc > 1, actif = voulu || this.K > 0; this.K = borne(this.K + (voulu && pret ? dt : -dt) * 1.4, 0, 1); this.dome.visible = this.K > .001; this.U.uK.value = this.K * this.K * (3 - 2 * this.K); if (!actif && pret) return;
    const v = this.vent; v[0] -= o.vent[0] * dt * .016; v[1] -= o.vent[1] * dt * .016; v[2] += dt * .0011; const U = this.U; this.ou(o.h, o.J, o.N, o.saison, o.jours); { const l = this.lune; course(l, null, o.h, o.J, o.N, o.saison, true, false); l.y *= .48; l.normalize(); } U.uNu.value = o.nuit; U.uT.value = this.T % 1000;
    if ((this.tL = (this.tL || 0) - dt) <= 0) { this.tL = .4; this.teintes_(o.nuit); this.peindre_(this.mL, this.la); }
    // un carreau de nuages ; quand la carte est finie, elle entre en scène
    const [W, H] = this.tc, c = this.car, nx = Math.ceil(W / c), ny = Math.ceil(H / c), cible = this.nc < 2 ? this.nc : this.lib; if (!this.ca) { const m = this.mN.uniforms, s = m.uS.value; s.copy(this.soleil); if (o.nuit > .6) s.copy(this.lune); s.y = Math.max(s.y, .035); s.normalize(); m.uDe.value.set(v[0], v[1], v[2]); m.uCo.value = [.68, .54, .74, .84][o.saison] + .10 * S(v[2] * 9 + 1); this.dec[cible] = [v[0], v[1]]; }
    if (dt > .024 && this.nc > 1 && (this.saut = !this.saut)) return; // l'appareil peine : deux fois moins de travail
    const i = this.ca % nx, j = this.ca / nx | 0; this.peindre_(this.mN, this.cartes[cible], 0, i * c, j * c, Math.min(c, W - i * c), Math.min(c, H - j * c)); this.ca++;
    if (this.ca >= nx * ny) { this.ca = 0; if (this.nc < 2) { this.nc++; if (this.nc === 2) { this.a = 0; this.b = 1; this.lib = 2; } } else { const a = this.a; this.a = this.b; this.b = this.lib; this.lib = a; } this.reflet_ = 1; }
    if (this.nc > 1) { const A = this.dec[this.a], B = this.dec[this.b]; U.uN0.value = this.cartes[this.a].texture; U.uN1.value = this.cartes[this.b].texture; U.uDk.value.set(v[0] - A[0], v[1] - A[1], v[0] - B[0], v[1] - B[1]); U.uF.value = this.ca / (nx * ny); if (this.reflet_ && (this.tM = (this.tM || 0) - dt) <= 0) { this.tM = 1.5; this.peindre_(this.mM, this.mi); } }
  }
  teintes_(nuit) { // ce que la terre reçoit du ciel
    const s = [this.soleil.x, this.soleil.y, this.soleil.z], U = this.U; BM = this.mL.uniforms.uBm.value = .0026 + .0034 * (1 - li(s[1], .05, .36)); BMA = BM * 1.12; const E = passe([0, RT + 2.6, 0], s), F = passe([0, RT + ALT, 0], s), z = air([0, 1, 0], s), l = Math.hypot(s[0], s[2]) || 1, h = (k, y = .035) => air([(s[0] * k - s[2] * (1 - Math.abs(k))) / l, y, (s[2] * k + s[0] * (1 - Math.abs(k))) / l].map((v, _, t) => v / Math.hypot(...t)), s), a = h(0), b0 = h(1), b1 = h(1, .24), lu_ = v => .2126 * v[0] + .7152 * v[1] + .0722 * v[2] + 1e-5, y0 = lu_(b0), y1 = lu_(b1), b = b0.map((v, i) => (v / y0 * .55 + b1[i] / y1 * .45) * y1 * .80).map((v, i, t) => v * .72 + lu_(t) * [.30, .285, .25][i]), c = h(-1); /* du côté du soleil, la brume prend la couleur de l'horizon, mais reste un peu plus sombre que le ciel : les crêtes se découpent */
    U.uEc.value.set(...E); U.uDq.value.set(...F); U.uAm.value.set(...[0, 1, 2].map(i => z[i] * .9 + a[i] * .45)); const lu = li(nuit, .55, .9);  U.uNz.value.set(.0095, .0185, .046).multiplyScalar(li(nuit, .1, .8));
    const X = U.uEx.value = 9 * (1 + .12 * li(-s[1], -.20, -.05) + 3.6 * li(-s[1], .015, .12)); { const k = 9 / X; U.uEc.value.x += .030 * lu * k; U.uEc.value.y += .037 * lu * k; U.uEc.value.z += .050 * lu * k; } this.hz = [a, b, c]; const N = U.uNz.value, n = [N.x * 1.9, N.y * 1.9, N.z * 1.9], m = [0, 1, 2].map(i => (a[i] * .65 + c[i] * .35) * X + n[i]); this.brume.setRGB(...m); this.or.set(...m.map((v, i) => Math.min(2.4, (b[i] * X + n[i]) / Math.max(1e-4, v))));
  }
  // au chargement : chaque passe une fois, pour que rien ne se prépare pendant le jeu
  amorcer() { const o = { h: 100, J: 540, N: 180, saison: 0, jours: 1, nuit: 0, vent: [0, 0] }; for (let i = 0; i < 18; i++) this.maj(.016, false, o); this.peindre_(this.mM, this.mi); this.ca = 0; this.nc = 0; this.K = 0; this.dome.visible = true; }
  achever() { for (let i = 0; i < 2000 && this.nc < 2; i++) this.maj(.016, true, this.o_); }
}
