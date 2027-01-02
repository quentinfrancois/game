// Galéné, « la mer calme » : c'est aussi le nom d'une des filles de Nérée. L'eau d'une scène, vue de tout près.
// Trois choses la font vivre, et rien n'y est une image que l'on fait glisser :
//  - les vagues : près de cent trains d'ondes, chacun à sa vraie vitesse (une onde longue court plus vite qu'une courte), additionnés par la puce à chaque image ;
//  - les rides : autour des corps, l'eau est calculée pas à pas, comme une peau tendue que l'on touche ; les cercles s'élargissent, se croisent et meurent ;
//  - le reflet : la scène est vue d'en dessous, et chaque point de l'eau y cherche ce que son propre penchant lui montre.
import * as THREE from '../lib/three.module.min.js';
import { LX, LZ, uHt, HT_GLSL } from './bati.js';
import { MAT, uni, NUAGE, CIEL, DENTELLE } from './nature.js';
import { temps } from './troupes.js';

const NIV = .12, TAU = Math.PI * 2, S = Math.sin, C = Math.cos, LA = 31, LB = 4.7, NO = 256, NR = 384, LR = 44, CEL = 1.55, SOURCES = 28, CORPS = 6, PAS = 1 / 72;
const f = v => { const s = (+v).toFixed(5); return s.includes('.') ? s : s + '.'; };
// la longue houle, la même ici et dans la puce : elle porte aussi les nageuses. [x, z, longueur, hauteur]
const HOULE = [[-.10, -.995, 21, .060], [.34, -.94, 12.7, .036], [-.47, -.88, 7.9, .021]].map(([x, z, L, a]) => { const k = TAU / L; return [x * k, z * k, Math.sqrt(9.81 * k), a]; });
// un hasard toujours pareil : la mer d'une scène est la même à chaque fois
const hasard = g => () => { g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// des ondes qui tiennent un nombre entier de fois dans le carreau : il se répète sans couture. Chacune garde la même part de pente
function trains(n, L, a, b, graine, large) {
  const R = hasard(graine), O = []; while (O.length < n) { const m = a * Math.pow(b / a, (O.length + R()) / n), t = -Math.PI / 2 + (R() + R() + R() - 1.5) * large, i = Math.round(m * C(t)), j = Math.round(m * S(t)); if (!i && !j) continue; const q = Math.hypot(i, j), k = TAU * q / L; O.push([i, j, Math.sqrt(9.81 * k * (1 + k * k * 7.4e-5)), R() * TAU, i / q, j / q]); }
  const e = Math.sqrt(2 / n); return O.map(([i, j, w, p, x, z]) => `vec4(${f(i)},${f(j)},${f(w)},${f(p)}), vec2(${f(x * e)},${f(z * e)})`);
}
const ondes = (L, nom) => L.map(o => `${nom} += onde(${o});`).join('\n ');
const PLEIN = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const passe = (frag, u) => new THREE.ShaderMaterial({ vertexShader: PLEIN, fragmentShader: 'precision highp float; varying vec2 vU; ' + frag, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
const HOULE_G = `uniform float uHo; void houle(vec2 p, float t, inout float h, inout vec2 g){ float q; ${HOULE.map(([x, z, w, a]) => `q = dot(p, vec2(${f(x)},${f(z)}))-t*${f(w)}; h += ${f(a)}*sin(q); g += vec2(${f(x * a)},${f(z * a)})*cos(q);`).join(' ')} h *= uHo; g *= uHo; }`;
const RIVAGE = 'float rivage(float x){ return 273.+5.*sin(x*.031+.6)+2.2*sin(x*.083)+smoothstep(232.,512.,abs(x))*130.; }';

export class Galene {
  // centre : le milieu des eaux où l'on nage
  constructor(j, [cx, cz]) {
    this.j = j; this.cx = cx; this.cz = cz; this.L = []; this.reste = 0; this.agite = 1; this.corps = []; this.M = j.M; this.vu = 0;
    const V4 = () => new THREE.Vector4(), Q = this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); Q.frustumCulled = false; this.pc = new THREE.Scene(); this.pc.add(Q); this.po = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mo = passe(`uniform float uT; vec2 onde(vec4 o, vec2 d){ return d*cos(6.2831853*dot(o.xy, vU)+o.w-o.z*uT); }
void main(){ vec2 a = vec2(0.), b = vec2(0.);
 ${ondes(trains(44, LA, 2, 15, 7, 1.25), 'a')}
 ${ondes(trains(48, LB, 2, 24, 23, 1.9), 'b')}
 gl_FragColor = vec4(a, b); }`, { uT: temps });
    // h : la hauteur, v : sa vitesse, e : l'écume. Le rappel vient des huit voisins, pour que les cercles soient ronds
    this.mr = passe(`uniform sampler2D uE; uniform vec4 uS[${SOURCES}]; uniform float uM[${SOURCES}]; uniform vec4 uK; uniform int uN;
void main(){ float p = ${f(1 / NR)}; vec4 c = texture2D(uE, vU); float n = texture2D(uE, vU+vec2(0.,p)).r, s = texture2D(uE, vU-vec2(0.,p)).r, e = texture2D(uE, vU+vec2(p,0.)).r, o = texture2D(uE, vU-vec2(p,0.)).r, d = texture2D(uE, vU+p).r+texture2D(uE, vU-p).r+texture2D(uE, vU+vec2(p,-p)).r+texture2D(uE, vU+vec2(-p,p)).r, l = (4.*(n+s+e+o)+d-20.*c.r)/6.;
 float h = c.r, v = (c.g+l*uK.x)*uK.y, m = c.b*uK.z+(texture2D(uE, vU+vec2(p,0.)).b+texture2D(uE, vU-vec2(p,0.)).b+texture2D(uE, vU+vec2(0.,p)).b+texture2D(uE, vU-vec2(0.,p)).b-4.*c.b)*.02;
 for(int i = 0; i < ${SOURCES}; i++){ if(i >= uN) break; vec2 q = (vU-uS[i].xy)/uS[i].z; float g = dot(q,q); if(g < 9.){ g = exp(-g); h += uS[i].w*g; m += uM[i]*g; } }
 h = (h+v*uK.w)*.998; vec2 b = smoothstep(vec2(0.), vec2(.07), vU)*smoothstep(vec2(0.), vec2(.07), 1.-vU); float a = mix(.90, 1., b.x*b.y); gl_FragColor = vec4(h*a, v*a, clamp(m, 0., 1.5), 1.); }`, { uE: { value: null }, uS: { value: Array.from({ length: SOURCES }, V4) }, uM: { value: new Float32Array(SOURCES) }, uN: { value: 0 }, uK: { value: new THREE.Vector4(CEL * CEL / ((LR / NR) ** 2) * PAS, .9965, .9915, PAS) } });
    // la voûte du ciel, une fois pour toutes les rides : près de l'horizon, là où la mer regarde, elle est la plus fine ; le soleil lui-même n'y est pas
    this.mv = passe(`${NUAGE}${CIEL} void main(){ float a = (vU.x-.5)*6.2831853, y = vU.y*vU.y, c = sqrt(max(0., 1.-y*y)); gl_FragColor = vec4(min(ciel(vec3(sin(a)*c, max(y,.004), cos(a)*c)), vec3(1.25)), 1.); }`, { uT: temps, uBr: uni.bruit, uCi: uni.ciel, uSo: uni.soleil, uNu: uni.nuit, uDo: uni.dore, uAu: uni.aube }); this.mv.defines = { AUBE: 1 };
    const U = this.U = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: temps, uHt, uBr: uni.bruit, uEc: { value: MAT.ecume }, uSC: { value: MAT.sol.c }, uVo: { value: null }, uSo: uni.soleil, uNu: uni.nuit, uAu: uni.aube, uOn: { value: null }, uRi: { value: null }, uRe: { value: null }, uReM: { value: new THREE.Matrix4() }, uReA: { value: 0 }, uC: { value: new THREE.Vector3(cx, cz, LR) }, uAg: { value: 1 }, uHo: { value: 1 }, uCo: { value: Array.from({ length: CORPS }, V4) }, uOr: { value: new THREE.Vector3(1.9, .74, .20) }, uFo: { value: new THREE.Vector3(.010, .034, .042) } };
    const g = new THREE.PlaneGeometry(2, 2, 190, 190), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = (P.getY(i) + 1) / 2; P.setXYZ(i, u * 15 + Math.sign(u) * Math.pow(Math.abs(u), 6) * 1300, 0, -18 + v * 46 + Math.pow(v, 7) * 1150); } // serrée là où l'on nage, large au loin
    for (let i = 0, I = g.index.array; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
    const m = this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, uniforms: U, vertexShader: `uniform vec3 uC; uniform float uT; uniform sampler2D uRi; varying vec3 vW; ${HOULE_G}
#include <fog_pars_vertex>
void main(){ vec2 p = position.xz+uC.xy, g = vec2(0.); float h = 0.; houle(p, uT, h, g); vec2 r = (p-uC.xy)/uC.z+.5, k = step(abs(r-.5), vec2(.5)); h += texture2D(uRi, r).r*k.x*k.y; vW = vec3(p.x, ${f(NIV)}+h, p.y); vec4 mvPosition = viewMatrix*vec4(vW, 1.); gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`, fragmentShader: `precision highp sampler2DArray; varying vec3 vW; uniform vec3 uC, uOr, uFo; uniform vec4 uCo[${CORPS}]; uniform float uAg, uReA; uniform sampler2D uOn, uRi, uRe, uEc; uniform sampler2DArray uSC; uniform mat4 uReM; uniform sampler2D uBr; uniform float uT, uNu, uAu; uniform vec3 uSo;
#include <fog_pars_fragment>
${HT_GLSL}
${DENTELLE}${HOULE_G}${RIVAGE}
uniform sampler2D uVo; vec3 linh(vec3 c){ c = pow(c, vec3(2.2)); return c/max(vec3(.12), 1.08-c)*.66; }
vec3 voute(vec3 d, float l){ return textureLod(uVo, vec2(atan(d.x,d.z)*.15915494+.5, sqrt(clamp(d.y,0.,1.))), l).rgb; }
void main(){
 vec2 p = vW.xz; vec3 vv = cameraPosition-vW; float di = length(vv), T6 = 6.2831853; vec3 V = vv/di; float dR = p.y-rivage(p.x), fond = abs(p.x) > ${f(LX - 1)} || p.y > ${f(LZ - 1)} ? -7. : ht(p);
 // la mer respire sur le sable : elle monte, puis se retire et le laisse mouillé
 float irr = texture2D(uBr, vec2(p.x*.0091, .37)).g*3.+texture2D(uBr, vec2(p.x*.043, .71)).b*.7, re_ = uT*.13+irr, bas = (.085-.080*cos(re_*T6))*smoothstep(9.,1.,dR), prof = vW.y-fond-bas;
 // jusqu'où un point de l'image couvre la mer : ce qu'il ne peut montrer devient du lustre
 vec2 dx = dFdx(p), dy = dFdy(p); float px = sqrt(max(dot(dx,dx), dot(dy,dy)));
 float plage = mix(.30, 1., smoothstep(.40,.60, texture2D(uBr, p*.0071+vec2(uT*.0016,0.)).g*.65+texture2D(uBr, p*.027-vec2(0.,uT*.004)).b*.35)), sA = .040*(.25+.75*uAg), sB = .088*plage*(.16+.84*uAg);
 float h = 0.; vec2 s = vec2(0.); houle(p, uT, h, s); vec2 a = texture2D(uOn, p/${f(LA)}).xy, b = texture2D(uOn, p/${f(LB)}).zw, c_ = texture2D(uOn, (p*mat2(.819,.574,-.574,.819))/${f(LB * 2.83)}).zw*mat2(.819,-.574,.574,.819);
 s += a*sA+(b*.62+c_*.78)*sB; float perdu = sB*sB*(1.-exp(-px*px/.05))+sA*sA*(1.-exp(-px*px/6.));
 vec2 r = (p-uC.xy)/uC.z+.5, k_ = step(abs(r-.5), vec2(.497)); float mou = 0.; if(k_.x*k_.y > 0.){ float e = ${f(1 / NR)}; vec4 q0 = texture2D(uRi, r); s += vec2(texture2D(uRi, r+vec2(e,0.)).r-texture2D(uRi, r-vec2(e,0.)).r, texture2D(uRi, r+vec2(0.,e)).r-texture2D(uRi, r-vec2(0.,e)).r)*${f(NR / LR / 2)}; mou = q0.b; }
 s *= smoothstep(-.02,.30,prof);
 // vue rasante : on ne voit que les pentes tournées vers soi
 float sg = sqrt(perdu+6e-5), mu = max(V.y, .001); vec2 av = normalize(V.xz+1e-5); s -= av*sg*.95*smoothstep(sg*3.4, 0., mu);
 vec3 N = normalize(vec3(-s.x, 1., -s.y)); float cv = max(dot(N,V), .0); vec3 R = reflect(-V, N); R.y = abs(R.y)+.004; R = normalize(R);
 float lo = clamp(log2(sg*130.), 0., 5.), F = .021+.979*pow(1.-cv, 5.*exp(-2.69*sg))/(1.+22.7*pow(sg, 1.5));
 if(prof < 0.){ float w = smoothstep(-.22,-.015,prof)*smoothstep(.02,-.05,fond-.20); if(w < .01) discard; vec3 cs = voute(R, 3.)*.80; gl_FragColor = vec4(mix(vec3(.030,.024,.020), cs, .08+.75*F), w*.80);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
 return; }
 // ce que le regard renvoyé rencontre : le ciel, ou un corps, à la distance où il se tient
 vec3 re = voute(R, lo); float tra = 0., pied = 0.; { float W = 1e-3, D = 0.; vec2 u = normalize(R.xz), w = -V.xz/max(length(V.xz), 1e-4); for(int i = 0; i < ${CORPS}; i++){ vec4 o = uCo[i]; if(o.w <= 0.) continue; vec2 q = o.xy-p; float l = dot(q,u), c = abs(q.x*u.y-q.y*u.x), k = exp(-c*c/(o.z*o.z*2.2))*step(-o.z, l)/(1.+max(l,0.)*.05); W += k; D += k*max(l-o.z*1.05, .02); float lv = dot(q,w), cv_ = abs(q.x*w.y-q.y*w.x); tra = max(tra, o.w*step(0., lv)*smoothstep(o.z*1.9, o.z*.7, cv_)*exp(-max(0., lv-o.z)*2.1)); pied = max(pied, smoothstep(o.z*2.3, o.z*.8, length(q))); } float pr = smoothstep(.002, .06, W); D = mix(500., D/W, pr)/max(.05, length(R.xz));
  // ce qui se tient entre l'œil et ce point n'a rien à faire dans son reflet
  float ga = 1.; { vec2 Q = vW.xz+R.xz*D-cameraPosition.xz; float dq = length(vW.xz-cameraPosition.xz); Q = normalize(Q); for(int i = 0; i < ${CORPS}; i++){ vec4 o = uCo[i]; if(o.w <= 0.) continue; vec2 q = o.xy-cameraPosition.xz; float l = dot(q,Q); if(l > 0. && l < dq-o.z*.6) ga = min(ga, smoothstep(o.z*1.7, o.z*2.6, abs(q.x*Q.y-q.y*Q.x))); } }
  vec4 q = uReM*vec4(vW+R*D, 1.); vec2 uv = q.xy/max(q.w, .01); vec4 m = vec4(0.); { vec2 e = vec2(.0011,.0016)*(1.+min(D,14.)*.14); uv = clamp(uv, .003, .997); m = texture2D(uRe, uv)*.28+(texture2D(uRe, uv+e)+texture2D(uRe, uv-e)+texture2D(uRe, uv+vec2(e.x,-e.y))+texture2D(uRe, uv+vec2(-e.x,e.y)))*.18; } float bo = smoothstep(0.,.03,uv.x)*smoothstep(1.,.97,uv.x)*smoothstep(0.,.02,uv.y)*smoothstep(1.,.98,uv.y); vec3 mi = linh(m.rgb/max(m.a,.02)); mi = mix(mix(mi, voute(normalize(vec3(R.x,.03*length(R.xz),R.z)), 4.), .62), mi, pr); /* un mont qui se reflète a toute la brume du lointain devant lui */ re = mix(re, mi, m.a*bo*ga*uReA); }
 // le corps de l'eau : sombre et verte, plus claire là où une crête laisse passer le soleil
 float jour = 1.-uNu*(1.-min(1., uAu)); vec3 haut = voute(vec3(0.,1.,0.), 7.), eau = uFo*(.55+haut*2.4); float so = max(0., dot(-V.xz, normalize(uSo.xz))); eau += vec3(.10,.085,.030)*so*so*max(0., h*3.+length(s)*.55)*jour;
 { vec2 rf = p-s*min(prof,1.)*.5; float ch = max(0., prof)*(1.+.75/max(.30, V.y)); vec3 Ti = exp(-vec3(1.15,.62,.55)*ch); vec3 lit = texture(uSC, vec3(rf/6.5, 5.)).rgb*(haut*.55+vec3(.16,.085,.045)); eau = eau*(1.-Ti.g)+lit*Ti; }
 vec3 c = mix(eau, re, clamp(F, 0., 1.));
 // le soleil couchant : chaque ride en garde un éclat ; au loin, les éclats se fondent en une traînée
 { vec3 H = normalize(V+uSo); vec2 z = -H.xz/max(H.y,.02)-s; float s2 = perdu*1.15+9e-5, E = exp(-dot(z,z)/(2.*s2))/(6.2831853*s2*pow(H.y,4.)), fs = .021+.979*pow(1.-max(dot(V,H),0.), 5.); float L = E*fs/(4.*max(mu, .035))*.0060; c += uOr*min(L, 7.)*smoothstep(0.,.25,prof)*jour; }
 // l'écume : au bord, en un liseré qui se troue ; autour des corps, en dentelle
 { float n1 = texture2D(uBr, p*.23).g-.5, la = fract(re_-.18), fr = smoothstep(7.,2.,dR)*(smoothstep(.060+n1*.07,.004,prof)*.80+smoothstep(.34,.05,prof)*(.22+n1*.7)*smoothstep(1.,.3,la)); float l2 = dR/8.5+uT*.13+irr*.8, s_ = fract(l2); fr = max(fr, smoothstep(.40,.46,s_+n1*.06)*smoothstep(.72,.47,s_)*smoothstep(10.,5.,dR)*smoothstep(.8,2.5,dR)*(.30+n1)); float ec = clamp(max(fr*(.5+.5*uAg), mou*.9), 0., 1.); vec3 ti = dentelle(p*.17+s*.25, p.yx*.43+.3); float e_ = ecume(ec, ti.r, smoothstep(.05,.45,px)); vec3 bl = haut*.75+vec3(.34,.20,.12)*(.35+.65*so)+vec3(.06); c = mix(c, bl*(.72+.4*ti.b), e_*.80); tra *= 1.-e_; }
 c *= 1.-.30*pied*(1.-F*.5);
 float al = smoothstep(0.,.055,prof)*(1.-tra*(1.-F)*.45);
 gl_FragColor = vec4(c, al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
    const e = this.e = new THREE.Mesh(g, m); e.frustumCulled = false; e.renderOrder = 2; j.sc.add(e); this.perles_();
    this.eux = [j.M.mer, j.M.fleuve].map(o => { const v = o.visible; o.visible = false; return [o, v]; }); // la mer du jeu se retire le temps de la scène
  }
  // ce qui ruisselle d'un corps sorti de l'eau : des perles qui tombent, chacune à sa vraie vitesse, prises dans le soleil
  perles_() {
    const n = 2200, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), R = hasard(5), D = new Float32Array(n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); for (let i = 0; i < n * 4; i++) D[i] = R(); g.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 4)); g.instanceCount = n;
    const U = this.up = { uT: temps, uSo: uni.soleil, uP: { value: new THREE.Vector4() }, uQ: { value: new THREE.Vector4(0, 2.5, .5, 0) } };
    this.pe = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute vec4 aD; uniform vec4 uP, uQ; uniform float uT; uniform vec3 uSo; varying vec2 vU; varying float vA; float h(float n){ return fract(sin(n)*43758.5453); }
void main(){ vU = position.xy; float T = .55+aD.x*.75, u = uT/T+aD.y*7., k = floor(u), a = fract(u)*T, s = aD.z*91.7+k*3.17, an = h(s)*6.2831853, w = h(s+1.3), yb = max(uP.y, .12), y0 = yb-uP.y+.04+max(0., uP.y+uQ.y-yb)*w, ra = uQ.z*(w > .80 ? .48 : .62+.38*h(s+2.1)), y = uP.y+y0-4.9*a*a, v = 9.8*a; float av = cos(an); if(y0 > uQ.y*.80) av = abs(av); /* jamais devant le visage */ vec3 c = vec3(uP.x+sin(an)*ra, y, uP.z+av*ra*.8); vA = step(aD.w, uQ.x)*step(${f(NIV)}, y)*smoothstep(0., .08, a);
 vec3 re = normalize(cross(cameraPosition-c, vec3(0.,1.,0.))); float l = .006+v*.0105, e = .0024+.0026*h(s+4.); c += re*position.x*e*2.+vec3(0.,1.,0.)*position.y*l*2.; float d = max(0., dot(normalize(c-cameraPosition), uSo)); vA *= .45+1.9*pow(d, 6.); gl_Position = vA < .01 ? vec4(2.,2.,2.,1.) : projectionMatrix*viewMatrix*vec4(c, 1.); }`, fragmentShader: `varying vec2 vU; varying float vA; void main(){ vec2 q = vU*2.; float a = max(0., 1.-q.x*q.x)*max(0., 1.-q.y*q.y); if(a < .02) discard; gl_FragColor = vec4(mix(vec3(.42,.22,.13), vec3(2.2,1.65,1.15), smoothstep(-.2,.5,q.x*.5+q.y*.4+a*.5)), min(1., a*1.5)*min(1., vA)*.72); // une goutte porte le ciel à l'envers : claire d'un bord, sombre de l'autre
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.pe.frustumCulled = false; this.pe.renderOrder = 3; this.pe.visible = false; this.j.sc.add(this.pe);
  }
  // la hauteur de la houle à cet endroit : ce qui flotte la suit
  niveau(x, z) { const t = temps.value; let h = 0; for (const [a, b, w, A] of HOULE) h += A * S(a * x + b * z - t * w); return h * this.U.uHo.value; }
  // toucher l'eau : en (x, z), sur r mètres ; f la soulève ou l'enfonce, e la blanchit
  toucher(x, z, r, f, e = 0) { if (this.L.length < SOURCES) this.L.push([x, z, r, f, e]); }
  // f : la figure, r : sa largeur à fleur d'eau, t : si l'on devine le reste de son corps sous la surface
  suivre(F) { const L = this.U.uCo.value; for (let i = 0; i < CORPS; i++) F[i] ? L[i].set(...F[i]) : L[i].set(0, 0, 1, 0); }
  ruisseler(x, y, z, q, h, r) { this.pe.visible = q > .004; this.up.uP.value.set(x, y, z, 0); this.up.uQ.value.set(q, h, r, 0); }
  ouvrir_(r) {
    this.pret = true; const ok = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'), P = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false }; this.calcule = ok; const V = new THREE.DataTexture(new Uint8Array(4), 1, 1); V.needsUpdate = true; this.vide = V; this.U.uOn.value = this.U.uRi.value = this.U.uRe.value = V; this.tv = new THREE.WebGLRenderTarget(1024, 256, { ...P, type: ok ? THREE.HalfFloatType : THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); this.U.uVo.value = this.tv.texture; if (!ok) return;
    this.to = new THREE.WebGLRenderTarget(NO, NO, { ...P, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8 }); this.ri = [0, 1].map(() => new THREE.WebGLRenderTarget(NR, NR, { ...P, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); for (const t of this.ri) { r.setRenderTarget(t); r.clear(); } r.setRenderTarget(null); this.U.uOn.value = this.to.texture; this.U.uVo.value = this.tv.texture;
  }
  // le temps passe sur l'eau : les vagues, puis les rides
  avancer(r, tout = true) {
    if (!this.pret) this.ouvrir_(r); const U = this.U, u = r.shadowMap.autoUpdate, t = temps.value, dt = Math.min(.1, Math.max(0, t - (this.t0 ?? t))); this.t0 = t; U.uAg.value = this.agite; r.shadowMap.autoUpdate = false;
    const tirer = (m, v) => { this.quad.material = m; r.setRenderTarget(v); r.render(this.pc, this.po); };
    if (tout && !(this.vu++ % 8)) tirer(this.mv, this.tv); if (this.calcule) { if (tout) tirer(this.mo, this.to); this.reste += dt; let n = Math.min(7, Math.floor(this.reste / PAS)); this.reste = Math.min(PAS, this.reste - n * PAS); if (n) { const m = this.mr.uniforms; this.L.forEach((s, i) => { m.uS.value[i].set((s[0] - this.cx) / LR + .5, (s[1] - this.cz) / LR + .5, s[2] / LR, s[3]); m.uM.value[i] = s[4]; }); m.uN.value = this.L.length; this.L.length = 0; while (n--) { m.uE.value = this.ri[0].texture; tirer(this.mr, this.ri[1]); this.ri.reverse(); m.uN.value = 0; } U.uRi.value = this.ri[0].texture; } }
    r.setRenderTarget(null); r.shadowMap.autoUpdate = u;
  }
  // avant chaque image ; le reflet en dernier, vu exactement d'où l'on regarde
  dessiner(r, sc, cam, cacher, lent = false) {
    this.avancer(r); if (lent && this.nr_ && (this.nr_ = 0, 1)) return; this.nr_ = 1; /* une puce qui peine ne refait le reflet qu'une image sur deux */ const U = this.U, u = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    { const m = this.M.miroir, T = m.taille, C0 = this.cc ??= new THREE.Color(), a0 = r.getClearAlpha(); r.getClearColor(C0); m.actif = false; m.taille = .55; m.viser_(cam); r.setClearColor(0, 0); const ac = r.autoClear; r.autoClear = true; m.cote(m.cam, [...cacher, this.e, this.pe, this.M.ciel, this.ligne], () => r.render(sc, m.cam)); r.autoClear = ac; r.setClearColor(C0, a0); m.taille = T; U.uRe.value = m.rt.texture; U.uReM.value.copy(m.vue); U.uReA.value = 1; }
    r.setRenderTarget(null); r.shadowMap.autoUpdate = u;
  }
  fermer() { const sc = this.j.sc; for (const o of [this.e, this.pe]) { sc.remove(o); o.geometry.dispose(); o.material.dispose(); } for (const [o, v] of this.eux) o.visible = v; for (const t of [this.to, this.tv, ...this.ri || []]) t?.dispose(); this.vide?.dispose(); this.mo.dispose(); this.mv.dispose(); this.mr.dispose(); this.quad.geometry.dispose(); }
}
