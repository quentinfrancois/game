// L'eau : un seul flot, de la source à la mer. Le courant se fond dans la houle, la houle dans l'écume, l'écume dans le sable.
import * as THREE from '../lib/three.module.min.js'; import { Etale } from './etaler.js';
import { temps } from './troupes.js';
import { MAT, uni, NUAGE, CIEL } from './nature.js';

const MI = { uRe: { value: null }, uReM: { value: new THREE.Matrix4() }, uReA: { value: 0 } };
export const BASSIN = [-199.5, -419]; // là où tombe la grande cascade, au fond de la gorge (cascade.js)
export const NIVEAU = .12; // le plan d'eau passe un peu au-dessus du bord : c'est la transparence qui dessine la rive, jamais une arête

// la dentelle de l'écume : des bulles serrées qui se défont en mailles ; plus la valeur est haute, plus tard elle s'efface
function creerEcume() {
  const S = 512, d = new Uint8Array(S * S * 4); let g = 8191; const A = () => (g = (g * 16807) % 2147483647) / 2147483647, semis = n => { const P = new Float32Array(n * n * 2); for (let i = 0; i < P.length; i++) P[i] = A(); return P; }, G = [[9, semis(9)], [21, semis(21)], [47, semis(47)]];
  const maille = (u, v, n, P) => { const x = u * n, y = v * n, i0 = Math.floor(x), j0 = Math.floor(y); let a = 9, b = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = ((i0 + i) % n + n) % n, q = ((j0 + j) % n + n) % n, o = (q * n + p) * 2, e = Math.hypot(i0 + i + P[o] - x, j0 + j + P[o + 1] - y); if (e < a) { b = a; a = e; } else if (e < b) b = e; } return [a, b - a]; };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let u = i / S, v = j / S; const T = Math.PI * 2, du = .018 * Math.sin(T * (v * 2 + .3 * Math.sin(T * u))) + .008 * Math.sin(T * 5 * v), dv = .018 * Math.sin(T * (u * 2 + .3 * Math.cos(T * v))) + .008 * Math.cos(T * 5 * u); const [a1, f1] = maille(u + du, v + dv, ...G[0]), [, f2] = maille(u + dv * .7, v + du * .7, ...G[1]), [a3, f3] = maille(u, v, ...G[2]); const li = (x, w) => 1 - Math.min(1, x / w), m = .62 * li(f1, .34) + .34 * li(f2, .40) + .16 * li(f3, .5), bu = Math.min(1, a3 * 1.25), o = (j * S + i) * 4; d[o] = Math.min(255, m * 235); d[o + 1] = 255 * (1 - bu); d[o + 2] = 255 * Math.min(1, li(f2, .30) * .7 + li(f3, .32) * .5); d[o + 3] = 255 * Math.min(1, a1); }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export function creerEau(sc, M, LX, LZ, GL_HT, courbe, axe, mer, ile) {
  const fragment = `precision highp sampler2DArray; varying vec3 vW;
#ifdef MARE
varying float vN; varying vec4 vC;
#endif
uniform sampler2D uV, uEc, uRe; uniform highp sampler2D uHt; uniform sampler2DArray uSC; uniform mat4 uReM; uniform float uReA; ${NUAGE}${CIEL}
#include <fog_pars_fragment>
${GL_HT}
vec3 nv(vec2 u){ return texture2D(uV, u).xyz*2.-1.; }
// deux phases qui se relaient : le courant avance sans jamais s'étirer
vec3 vague(vec2 p, vec2 f, float e, float t){ float a = fract(t), b = fract(t+.5); return mix(nv((p-f*(a-.5)*3.2)*e), nv((p-f*(b-.5)*3.2)*e+.37), abs(a*2.-1.)); }
vec3 linh(vec3 c){ c = pow(c, vec3(2.2)); return c/max(vec3(.12), 1.08-c)*.66; }
float h21(vec2 p){ p = fract(p*vec2(.1031,.1197)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
float rivage(float x){ return 273.+5.*sin(x*.031+.6)+2.2*sin(x*.083)+smoothstep(232.,512.,abs(x))*130.; }
${ile || ''}
// le réseau de lumière que le soleil dessine au fond
float resille(vec2 u, float t){ vec2 p = mod(u*6.2831853, 6.2831853)-250., i = p; float c = 1.; for(int n = 0; n < 4; n++){ float k = t*(1.-3.5/float(n+1)); i = p+vec2(cos(k-i.x)+sin(k+i.y), sin(k-i.y)+cos(k+i.x)); c += 1./length(vec2(p.x/(sin(i.x+k)/.005), p.y/(cos(i.y+k)/.005))); } c = 1.17-pow(c*.25, 1.4); return min(1.6, pow(abs(c), 8.)); }
// une houle : crêtes pincées, creux larges
void onde(vec2 p, vec2 d, float L, float A, float v, float ph, inout vec2 g, inout float h){ float k = 6.2831853/L, q = dot(p,d)*k+uT*k*v+ph, e = exp(sin(q)-1.); h += A*e; g += d*A*k*e*cos(q); }
// l'écume : tant qu'il en reste, la dentelle tient ; puis elle se troue et disparaît
float ecume(float reste, float tissu){ float a = 1.-reste; return (smoothstep(a, a+.42, tissu+.04)*.82+smoothstep(a-.30, a+.35, tissu)*.30*reste)*smoothstep(.0,.16,reste); }
void main(){
  vec2 p = vW.xz; float fond = ht(p), mouille = 0.;
#ifdef MARE
#ifdef DOUVE
  // les douves : un petit fleuve qui part de la chute et fait le tour des murs (vN : le chemin depuis la chute ; vC : la chute, le sens du courant, la place entre les deux quais)
  float dRi = -99., me = 0., la = vC.w*6.4, lg = vN*2.2, nivo = vW.y; vec2 chu = p-vC.xy, sor = vec2(sin(vC.z),cos(vC.z)); float rc = length(chu), bouil = exp(-rc*.34);
#else
  float dRi = -99., me = 0., la = 9., pe = 0., nivo = vN; vec2 cc = p-vC.xy, chu = cc-vec2(sin(vC.z),cos(vC.z))*2.75, sor = vec2(sin(vC.w),cos(vC.w)); float rc = length(chu);
#endif
#else
  ${ile ? `float dRi = large(p); if(abs(p.x) > ${LX - 1}. || abs(p.y) > ${LZ - 1}.) fond = -7.; else fond = mix(fond, -7., smoothstep(6.,30.,dRi));` : `float dRi = p.y-rivage(p.x); if(abs(p.x) > ${LX - 1}. || p.y > ${LZ - 1}.) fond = -7.; else fond = mix(fond, -7., smoothstep(${LX - 40}.,${LX - 2}.,abs(p.x))*smoothstep(0.,30.,dRi));`}
  // 0 dans le fleuve, 1 au large : tout ce qui suit passe de l'un à l'autre sans couture
  float nivo = vW.y-${NIVEAU.toFixed(2)}, me = smoothstep(-34., 12., dRi), pe = ${courbe}, cx = ${axe}, la = (p.x-cx)/sqrt(1.+pe*pe), lg = p.y;
  ${ile ? '' : `float rc = 99.; if(p.y < -${LZ - 1}.){ rc = length(p-vec2(${BASSIN})); float lr = 1.+.22*sin(p.y*.041), g = min(mix(-2.3,6.,smoothstep(4.2*lr,19.*lr,abs(la))), mix(-2.6,6.,smoothstep(8.,17.,length(p-vec2(${BASSIN})-vec2(0.,3.))))); fond = mix(fond, g, smoothstep(${LZ - 1}.,${LZ + 14}.,-p.y)); }`} // le fond de la gorge est hors de la grille : on le redit ici
#endif
  float prof = nivo-fond, loin_ = length(cameraPosition-vW), pres = smoothstep(130.,18.,loin_), T6 = 6.2831853;
#ifdef MARE
  if(prof < 0.){ float w = smoothstep(-.26,-.02,prof+(texture2D(uBr, p*.31).g-.5)*.12); if(w < .02) discard; gl_FragColor = vec4(texture(uSC, vec3(p/3.3, 4.)).rgb*vec3(.34,.32,.26)*(1.-.88*uNu)*nuage(p), .62*w);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
    return; }
#endif
  if(prof < 0. && me < .4) discard;
  vec3 b0 = texture2D(uBr, p*.0062).rgb; float ph = b0.g, irr = 0., lam = 0.;
#ifndef MARE
  // la mer respire : la lame monte sur le sable, puis se retire et le laisse mouillé
  if(me > .4){ irr = (texture2D(uBr, vec2(p.x*.0041, .37)).g-.5)*2.1+(texture2D(uBr, vec2(p.x*.019, .71)).b-.5)*.42; lam = dRi/11.5+uT*.155+irr; float bas = (.150-.138*cos((uT*.155+irr)*T6+.7))*smoothstep(8.,1.,dRi)*smoothstep(.4,.8,me); prof -= bas; mouille = bas; }
  if(prof < 0.){ float w = smoothstep(-.24,-.01,prof)*smoothstep(.05,-.05,fond-.02); vec3 sm = mix(vec3(.150,.105,.062), min(ciel(vec3(0.,1.,0.)), vec3(1.))*.30, .22); gl_FragColor = vec4(sm*(1.-.88*uNu), .46*w);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
    return; }
#endif
  vec3 V = normalize(cameraPosition-vW); float fil = smoothstep(9.5,1.5,abs(la)), bord = smoothstep(0.,.55,prof);
#ifdef DOUVE
  vec2 f = sor, lat = vec2(f.y,-f.x); float gue = 0.;
#else
  vec2 f = normalize(vec2(pe, 1.)), lat = vec2(f.y,-f.x); float gue = smoothstep(1.05,.45,prof)*smoothstep(7.,3.,abs(la))*(1.-me);
#endif
  vec2 nn = vec2(0.); float hou = 0., rid = 0., vei = 0., rap = 0.;
  if(me < .995){
#if defined(MARE) && !defined(DOUVE)
    // l'eau file de la chute vers le trop-plein ; des ronds s'élargissent depuis l'endroit où elle tombe
    vec2 fl = normalize(normalize(chu+.001)*exp(-rc*.4)+sor*.8+.001)*(.5+1.3*exp(-rc*.6)); vec3 a1 = vague(p, fl, .30, uT*.42), a2 = vague(p*1.9+3., fl*1.6, .71, uT*.60); float on = sin(rc*6.2-uT*7.5+a1.x*1.3)*exp(-rc*.42)+sin(rc*10.7-uT*11.+a2.x)*exp(-rc*.7)*.5; vec2 nr = a1.xy*.46+a2.xy*.40*mix(.4,1.,pres)+normalize(chu+.001)*on*.62; rid = on*.55+a1.y*.4;
#else
    // le courant : des rides couchées dans le fil de l'eau, plus vives au milieu et sur les hauts-fonds
    vec3 a1 = nv(vec2(la*.105, lg*.040-uT*.100)), a2 = nv(vec2(la*.24+.37, lg*.105-uT*.315)), a3 = vague(p*1.07+9., f*2.0, .52, uT*.62+ph); vec2 q = a1.xy*vec2(1.,.55)*.80+a2.xy*vec2(1.,.75)*.62*mix(.55,1.,pres)+a3.xy*.30*pres; rap = smoothstep(.50,.62, texture2D(uBr, vec2(.37, lg*.0058)).g); q *= mix(.35,1.,bord)*(.80+.45*fil+.75*gue+.55*rap*fil); vec2 nr = q.x*lat+q.y*f;
#ifndef MARE
    ${ile ? '' : `if(rc < 60.){ float on = sin(rc*2.1-uT*5.2+a1.x*1.5)*exp(-max(0.,rc-5.)*.085)+sin(rc*4.3-uT*8.5+a2.x)*exp(-max(0.,rc-4.)*.16)*.6; nr += normalize(p-vec2(${BASSIN})+.001)*on*.50; rap = max(rap, smoothstep(46.,12.,rc)); }`}
#endif
 rid = a1.y*.6+a2.y*.4; vei = (texture2D(uBr, vec2(la*.075+.1, lg*.0105-uT*.0268)).g*.6+texture2D(uBr, vec2(la*.17, lg*.024-uT*.066)).r*.4-.5)*2.; // des veines claires et sombres qui filent : le courant se lit de très haut
#ifdef DOUVE
    { float on = sin(rc*5.2-uT*7.)*exp(-rc*.30)+sin(rc*9.1-uT*10.5+a1.x)*exp(-rc*.55)*.5; nr = nr*1.15+normalize(chu+.001)*on*.60; rid += on*.40; rap = max(rap, bouil); } // les ronds de la chute courent d'un quai à l'autre
#endif

#endif
    nn += nr*(1.-me);
  }
#ifndef MARE
  if(me > .005){
    vec2 g = vec2(0.); float w = (b0.r-.5)*3.4, w2 = (texture2D(uBr, p*.0131+.3).b-.5)*2.8, gr_ = .55+.9*smoothstep(.36,.62, texture2D(uBr, p*.0047+vec2(0.,uT*.0035)).b), lo = smoothstep(1.,26.,dRi), at = mix(1.,.45,smoothstep(260.,900.,loin_));
    lo *= gr_; onde(p, vec2(.13,.991), 23., .80*lo, 4.0, w, g, hou); onde(p, vec2(-.26,.966), 14.5, .56*lo, 3.2, w2, g, hou); onde(p, vec2(.44,.898), 8.6, .32*lo, 2.5, w+w2, g, hou); hou -= .78*lo; onde(p, vec2(-.55,.835), 5.7, .115, 2.0, w2*1.4, g, hou); onde(p, vec2(.72,.694), 3.5, .055*pres, 1.6, w*1.7, g, hou);
    vec3 d1 = vague(p, vec2(.3,-1.5), .115, uT*.30+ph), d2 = vague(p.yx+7., vec2(-1.3,.4), .31, uT*.44+ph), d3 = vague(p*1.13+31., vec2(.2,-1.), .74, uT*.70+ph); vec2 ns = g*1.55*at+d1.xy*.34*mix(1.,.5,smoothstep(80.,400.,loin_))+d2.xy*.26*mix(.35,1.,pres)+d3.xy*.24*pres; nn += ns*me;
  }
#endif
  // le déferlement, parallèle au rivage : la lame se dresse, blanchit d'un trait, et laisse une dentelle qui se troue
  float cre = 0., ec = 0., voile_ = 0., face = 0.;
#ifndef MARE
  if(me > .4 && dRi < 34.){ float s = fract(lam), id = floor(lam), am = smoothstep(.30,.56, texture2D(uBr, vec2(p.x*.0085+id*.317, id*.173)).r*.7+texture2D(uBr, vec2(p.x*.031+id*.71, id*.39)).g*.3)*smoothstep(.4,.85,me), br = smoothstep(24.,11.,dRi)*smoothstep(-.5,1.6,dRi), mo = smoothstep(33.,18.,dRi), av = smoothstep(.36,.47,s)*smoothstep(.60,.49,s);
    cre = am*mo*av; nn.y += am*mo*(smoothstep(.34,.45,s)*smoothstep(.53,.46,s)*1.9-smoothstep(.48,.56,s)*smoothstep(.90,.58,s)*.75); float tr = step(.445,s)*exp(-(s-.445)*3.4); ec = max(ec, am*br*(smoothstep(.420,.450,s)*smoothstep(.565,.465,s)*1.25+tr*.80)); voile_ = am*br*tr*.55; face = am*mo*smoothstep(.27,.42,s)*smoothstep(.455,.43,s); }
  // la frange qui court sur le sable
  { float fr = smoothstep(.4,.8,me)*smoothstep(7.,2.,dRi); ec = max(ec, fr*(smoothstep(.13,.015,prof)*.78+smoothstep(.36,.06,prof)*.34)); }
#endif
  vec3 N = normalize(vec3(nn.x, 2.6, nn.y));
  /* ce qui se voit au travers */
  vec2 rf = p+N.xz*min(prof,1.6)*.9; float pr = max(prof*.4, nivo-ht(rf)-mouille); pr = min(pr, 9.); pr += me*smoothstep(24.,150.,dRi)*9.;
#if defined(MARE) && !defined(DOUVE)
  pr = clamp(pr, 0., 3.)*.72;
#endif
  float ch = pr*(.62+.80/max(.36,V.y)); vec3 lit = vec3(0.); if(me < .995){ vec3 g1 = texture(uSC, vec3(rf/3.3, 4.)).rgb, g2 = texture(uSC, vec3(rf.yx/7.9+.3, 4.)).rgb; lit += mix(g1, g2, .38)*vec3(.72,.70,.60)*(.60+.55*texture2D(uBr, rf*.045).g)*(1.-me); } if(me > .005) lit += texture(uSC, vec3(rf/6.5, 5.)).rgb*vec3(.66,.63,.55)*me;
  float ca = 0.; if(pr < 3.4 && loin_ < 170.) ca = resille(rf*mix(.150,.105,me)+N.xz*.10, uT*.50+23.)*smoothstep(.05,.45,pr)*smoothstep(3.4,.6,pr)*smoothstep(170.,70.,loin_); float nu = nuage(p); lit *= .90+ca*.95*nu*(1.-uNu);
  vec3 si = mix(vec3(.50,.300,.355), vec3(.60,.185,.130), me), Di = mix(mix(vec3(.034,.058,.038), vec3(.016,.036,.031), smoothstep(.6,2.2,pr)), mix(vec3(.012,.092,.122), vec3(.003,.028,.066), smoothstep(1.2,8.,pr)), me); vec3 T = exp(-si*ch);
  vec3 vS_ = normalize(vec3(-uSo.x,.30,-uSo.z)); float dos = .86+.55*max(0., dot(vS_, normalize(vec3(nn.x,.35,nn.y))));
  vec3 eau = lit*T*mix(.92,.72,smoothstep(0.,.5,prof))+Di*(1.-exp(-si.ggg*ch*1.6))*dos*1.35;
#if defined(MARE) && !defined(DOUVE)
  eau *= 1.+rid*.34; eau += vec3(.010,.055,.052)*smoothstep(.2,1.,prof)*(1.-uNu);
#else
  eau *= max(.35, 1.+me*(hou*.66*smoothstep(3.,22.,dRi)-face*.42)+(1.-me)*(rid*1.05+vei*.95)*bord); eau += me*vec3(.004,.050,.048)*smoothstep(.15,.75,hou)*smoothstep(6.,30.,dRi)*(1.-uNu); eau += vec3(.012,.060,.056)*cre*(1.-uNu); eau = mix(eau, vec3(.30,.44,.42), voile_*(1.-uNu*.9)*.70);
#endif
  /* le miroir : ciel, arbres, murs */
  float cv = max(dot(N,V),0.), F = .035+.965*pow(1.-cv, 4.2); vec3 R = reflect(-V,N); R.y = abs(R.y)+.03; vec3 re = min(ciel(normalize(R+vec3(nn.x,0.,nn.y)*.2)), vec3(1.7))*.62; float hy = R.y/length(R);
#if !defined(MARE) || defined(DOUVE)
  hy = .34+.66*hy; F *= mix(1., .60, smoothstep(.55, .08, cv)); // la houle relève le regard : au ras de l'eau, la mer reste bleue
#endif
  vec3 azur = mix(vec3(.46,.55,.60), vec3(.17,.31,.47), smoothstep(.10,.75,hy))*(1.-.92*uNu); azur = mix(azur, mix(vec3(1.02,.60,.34), vec3(.36,.35,.46), smoothstep(.12,.72,hy)), uDo*.72*(1.-uNu)); re = mix(re, azur, smoothstep(.12,.55,hy));
#ifdef DOUVE
  re = mix(re, vec3(.34,.29,.21)*mix(1.,.16,uNu)*(.45+.55*nu), (1.-smoothstep(.40,.92,hy))*.62*(1.-uReA)); // sans miroir, l'eau rase reflète au moins la pierre
#endif
  if(uReA > .01){ // le reflet date de quelques images : on vise le point où le regard, renvoyé par l'eau, passe à hauteur des arbres et des voiles. L'image d'avant glisse alors sans à-coups quand la caméra bouge

#ifdef DOUVE
 vec4 u = uReM*vec4(vW.xz+(vW.xz-cameraPosition.xz)*(5.6/max(cameraPosition.y-vW.y,1.)), vW.y+5.6, 1.).xzyw; // l'eau est plus haute que la mer : on vise le même point du mur, dans la même image
#else
 vec4 u = uReM*vec4(vW.xz+(vW.xz-cameraPosition.xz)*(6./max(cameraPosition.y,1.)), 6., 1.).xzyw;
#endif
 vec2 uv = u.xy/u.w+N.xz*vec2(.050,.075)*mix(1.,.45,smoothstep(30.,140.,loin_)); uv = 1.-abs(1.-abs(uv)); vec3 mi = linh(texture2D(uRe, clamp(uv, .002, .998)).rgb);
#if !defined(MARE) || defined(DOUVE)
    mi = mix(mi, azur, smoothstep(.16,.42,dot(mi, vec3(.33)))*smoothstep(.10,.45,hy)${ile ? '' : '*smoothstep(-300.,-190.,p.y)'}); /* dans la gorge, ce qui est clair est de la roche au soleil, pas du ciel */ re = mix(re, mi, uReA);
#endif
  }
  float jo = 1.-.90*uNu; ${ile ? '' : '\n#ifndef MARE\n jo *= mix(.58, 1., smoothstep(12.,66.,rc));\n#endif\n'} eau *= mix(vec3(1.), vec3(.55,.75,1.), uNu)*jo; vec3 c = mix(eau*mix(nu,1.,me*.4)*1.42, re, clamp(F*bord+.02,0.,1.));
  /* le soleil : une traînée d'or, des paillettes portées par les crêtes */
  vec3 Hh = normalize(V+uSo), so = mix(vec3(1.,.86,.62), vec3(.10,.13,.18), uNu); vec3 nf = nv(p*.83+vec2(uT*.11,-uT*.17)), nf2 = nv(p.yx*1.31+vec2(-uT*.13,uT*.09)); vec3 Nf = normalize(vec3(nn.x+(nf.x+nf2.y)*.55, 2.3, nn.y+(nf.y+nf2.x)*.55)); float gr = pow(max(dot(N,Hh),0.),340.)*2.2+pow(max(dot(Nf,Hh),0.),700.)*9.*smoothstep(260.,40.,loin_), pa = smoothstep(.34,.70, texture2D(uBr, p*.31+vec2(uT*.19,-uT*.13)).g*.6+texture2D(uBr, p.yx*.73-vec2(uT*.23,uT*.17)).b*.5); /* jamais une nappe blanche : la traînée se brise en paillettes */ /* à midi, le soleil est en face : son reflet se fait discret, l'eau garde sa couleur */ so *= 1.-.82*smoothstep(.50,.74,uSo.y)*(1.-uNu); c += so*nu*bord*((1.-exp(-gr*.42))*(.07+.72*pa)+pow(max(dot(N,Hh),0.),42.)*.05); /* la lune : l'eau garde un voile bleu, et de petits éclats sur les rides */ c += uNu*bord*max(vec3(0.), vec3(.017,.037,.050)*(.85+.8*rid+.5*vei)+vec3(.20,.28,.34)*(1.-.45*me)*pa*smoothstep(.10,.42,nn.y*.8+nn.x*.5));
  /* l'écume */
  float tis;
#if defined(MARE) && !defined(DOUVE)
  { vec2 fl = sor*uT*.20+normalize(chu+.001)*-.0; float an = texture2D(uEc, p*.21-fl*.21).r; ec = max(smoothstep(.16,.02,prof)*.34, smoothstep(1.7,.25,rc)*1.05); ec = max(ec, smoothstep(.60,.80,texture2D(uBr, p*.16-fl*.16).g*.6+texture2D(uBr, p*.37-fl*.37).b*.45)*.55*smoothstep(4.6,1.2,rc));
    tis = an*.6+texture2D(uEc, p*.47-fl*.60).r*.5; }
#else
  if(me < .5){ vec2 q = vec2(la, lg); float ti = texture2D(uEc, vec2(q.x*.115, q.y*.052-uT*.125)).r*.62+texture2D(uEc, vec2(q.x*.26+.4, q.y*.13-uT*.34)).r*.48; tis = ti;
    float n1 = texture2D(uBr, vec2(q.x*.055, q.y*.0115-uT*.028)).g, n2 = texture2D(uBr, vec2(q.x*.085+.2, q.y*.17)).r, n3 = texture2D(uBr, vec2(q.x*.19, q.y*.028-uT*.070)).b; float k = 1.-smoothstep(.15,.5,me);
    ec = max(ec, k*smoothstep(.50-.07*rap,.74-.10*rap, n1*.55+n3*.5)*(.56+.22*rap)*bord*fil); // de longs fils au fil du courant, serrés dans les rapides
    ec = max(ec, k*smoothstep(.24,.03,prof)*(.22+.62*smoothstep(.42,.64,n2)));    // la berge, par endroits
    ${ile ? '' : `if(rc < 60.){ float w1 = texture2D(uBr, vec2(p.x*.061, p.y*.043-uT*.055)).g, w2 = texture2D(uBr, vec2(p.x*.17, p.y*.12-uT*.16)).b, w = w1*.55+w2*.45; ec = max(ec, smoothstep(9.5,2.,rc+(w-.5)*11.)*.86); ec = max(ec, smoothstep(.42,.60,w)*smoothstep(44.,7.,rc)*.74); }`} // l'écume de la cascade s'en va au fil de l'eau
    { float n4 = texture2D(uBr, vec2(q.x*.15+.03*sin(q.y*.41), q.y*.058-uT*.060)).g, n5 = texture2D(uBr, vec2(q.x*.047+.3, q.y*.039)).r, n6 = texture2D(uBr, vec2(q.x*.36, q.y*.13-uT*.17)).b; ec = max(ec, k*gue*smoothstep(.47,.72, n4*.42+n5*.30+n6*.34)*.78); } }                     // les hauts-fonds blanchissent en travers
  else { vec2 q = p+vec2(0.,uT*.55); tis = texture2D(uEc, q*.082).r*.60+texture2D(uEc, q.yx*.19+.3).r*.50; float mt = smoothstep(.545,.69, texture2D(uBr, p*.021+vec2(uT*.006,uT*.020)).g*.6+texture2D(uBr, p*.093+vec2(0.,uT*.05)).b*.4); ec = max(ec, mt*smoothstep(.16,.62,hou)*smoothstep(18.,46.,dRi)*.80*smoothstep(560.,200.,loin_)); { float tr_ = smoothstep(.56,.72, texture2D(uBr, vec2(p.x*.030+p.y*.008, p.y*.0085+uT*.011)).g*.6+texture2D(uBr, vec2(p.x*.083, p.y*.021+uT*.027)).b*.42); ec = max(ec, tr_*.36*smoothstep(14.,40.,dRi)*smoothstep(420.,150.,loin_)); } }
#ifdef DOUVE
  { vec2 q = vec2(la, lg); float n1 = texture2D(uBr, vec2(q.x*.21, q.y*.030-uT*.075)).g, n2 = texture2D(uBr, vec2(q.x*.12+.3, q.y*.11-uT*.27)).b; ec = max(ec, smoothstep(.80,.98,abs(vC.w)+(n1-.5)*.30)*.52*smoothstep(.44,.64,n1*.6+n2*.4)); ec = max(ec, smoothstep(3.1,.4,rc+(n2-.5)*2.2)*1.05); ec = max(ec, smoothstep(.40,.62,n1*.55+n2*.45)*smoothstep(13.,2.,rc)*.72); } // le courant frotte les berges ; l'écume de la chute s'en va en se défaisant
#endif
#endif
  float e_ = ecume(min(ec,1.), min(1.,tis)); vec3 bl = vec3(.80,.84,.82)*nu*jo*(.90+.22*dot(N.xz, -uSo.xz)); c = mix(c, bl, e_*mix(.70,.86,me)); 
  float al = smoothstep(0., mix(.26,.10,smoothstep(.4,.8,me)), prof); al = max(al, e_*smoothstep(0.,.03,prof));
#if defined(MARE) && !defined(DOUVE)
  al *= smoothstep(5.4,4.5,length(cc));
#endif
  gl_FragColor = vec4(c, al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
  MAT.ecume ??= creerEcume();
  const U = () => ({ ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: temps, uNu: uni.nuit, uHt: { value: M.tH }, uV: { value: MAT.vagues }, uEc: { value: MAT.ecume }, uCi: uni.ciel, uSo: uni.soleil, uDo: uni.dore, uAu: uni.aube, uBr: uni.bruit, uSC: { value: MAT.sol.c }, ...MI });
  const mat = d => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, defines: { ...d, AUBE: 1 }, uniforms: U(), vertexShader: 'varying vec3 vW;\n#ifdef MARE\nattribute float aN; attribute vec4 aC; varying float vN; varying vec4 vC;\n#endif\n#include <fog_pars_vertex>\nvoid main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz;\n#ifdef MARE\nvN = aN; vC = aC;\n#endif\n vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}', fragmentShader: fragment });
  const pl = (w, h, x, z) => { const g = new THREE.PlaneGeometry(w, h, 1, 1); g.rotateX(-Math.PI / 2); g.translate(x, NIVEAU, z); return g; }, zc = mer - 38, m = mat({}); // le fleuve et la mer partagent la même matière, bord à bord
  const e = new THREE.Mesh(pl(300, zc + LZ + 84, -130, (zc - LZ - 84) / 2), m); e.renderOrder = 2; e.frustumCulled = false; if (!ile) sc.add(e); M.eau = m; const v = new THREE.Mesh(ile ? pl(3000, 3000, 0, 0) : pl(2600, 1180, 0, zc + 590), m); /* l'île baigne dans une seule nappe */ v.renderOrder = 2; v.frustumCulled = false; sc.add(v); M.mer = v; M.fleuve = e;
  // le bassin des sources : une eau claire, que la chute agite et que le ruisseau emporte. La nappe épouse la berge quand le terrain passe au-dessus
  M.matDouve = () => { const m = mat({ MARE: 1, DOUVE: 1 }); m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2; return m; };
  M.mares = L => {
    const P = [], N = [], C = [], I = [], RI = [0, 1, 1.9, 2.7, 3.3, 3.7, 4.1, 4.5, 4.9, 5.4], S = 40, g = new THREE.BufferGeometry(); for (const [x, z, y, am, av] of L) { const j = P.length / 3; RI.forEach((r, q) => { for (let k = 0; k < S; k++) { const a = k / S * 6.28319; P.push(x + Math.sin(a) * r, y, z + Math.cos(a) * r); N.push(y); C.push(x, z, am, av); if (q) { const o = j + (q - 1) * S, e = (k + 1) % S; I.push(o + k, o + S + k, o + S + e, o + k, o + S + e, o + e); } } }); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(N, 1)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); const q = new THREE.Mesh(g, mat({ MARE: 1 })); q.material.polygonOffset = true; q.material.polygonOffsetFactor = q.material.polygonOffsetUnits = -2; q.renderOrder = 2; sc.add(q); M.eauMares = q;
    q.draper = () => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(N[i], M.dessus(p.getX(i), p.getZ(i)) + .035)); p.needsUpdate = true; g.computeBoundingSphere(); }; q.draper();
  };
}

// Les sillages : derrière chaque rocher du fleuve, l'eau s'ouvre en deux moustaches d'écume
export function creerSillages(sc, L) {
  const g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1, 1, 1); g.index = P.index; g.setAttribute('position', P.attributes.position); const D = new Float32Array(L.length * 4), T = new Float32Array(L.length * 2); L.forEach(([x, z, r, a, h], i) => { D.set([x, z, r, a], i * 4); T.set([h, .5 + h % 1 * .5], i * 2); }); g.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 4)); g.setAttribute('aT', new THREE.InstancedBufferAttribute(T, 2)); g.instanceCount = L.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: temps, uBr: uni.bruit, uNu: uni.nuit }, vertexShader: `attribute vec4 aD; attribute vec2 aT; varying vec2 vU; varying vec2 vT; varying float vR;
#include <fog_pars_vertex>
void main(){ float r = aD.z; vU = vec2(position.x*2., position.y+.5); vT = aT; vR = r; vec2 q = vec2(position.x*r*5.2, (position.y+.5)*r*9.5-r*1.7), d = vec2(sin(aD.w), cos(aD.w)); vec4 mvPosition = modelViewMatrix*vec4(aD.x+q.x*d.y+q.y*d.x, .025, aD.y-q.x*d.x+q.y*d.y, 1.); gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`, fragmentShader: `varying vec2 vU; varying vec2 vT; varying float vR; uniform sampler2D uBr; uniform float uT, uNu;
#include <fog_pars_fragment>
void main(){ vec2 q = vec2(vU.x*2.6, vU.y*9.5-1.7); float b = texture2D(uBr, vec2(q.x*.11*vR+vT.x, q.y*.05*vR-uT*.17+vT.x*3.)).g, b2 = texture2D(uBr, vec2(q.x*.30*vR+vT.x*2., q.y*.16*vR-uT*.42)).b, n = b*.55+b2*.45, v = max(0., q.y), w = .82+v*.26+sin(v*1.7-uT*4.+vT.x)*.05*v; float o = abs(q.x);
  float mo = smoothstep(.34,.0,abs(o-w))*smoothstep(6.8,.4,v)*step(-.9,q.y), pr = smoothstep(.45,.0,abs(length(q)-1.02))*smoothstep(1.1,-.4,q.y), tr = smoothstep(w,.1,o)*smoothstep(5.2,.6,v)*step(.3,q.y); float a = mo*smoothstep(.34,.58,n+.06)+pr*smoothstep(.30,.52,n+.1)+tr*smoothstep(.47,.60,n)*.75; a *= smoothstep(1.,.82,abs(vU.x))*smoothstep(1.,.8,vU.y); if(a < .01) discard; gl_FragColor = vec4(vec3(.92,.95,.94)*(1.-.88*uNu), min(1.,a)*.82);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
  const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.renderOrder = 3; sc.add(e); return e;
}

// Le miroir : la scène vue d'en dessous, en petit, recopiée dans une image que l'eau vient lire.
export class Miroir {
  constructor(r, sc, M, coursX, cote, LZ, ile) {
    this.r = r; this.sc = sc; this.M = M; this.cam = new THREE.PerspectiveCamera(); this.actif = true; this.neuf = true; this.rythme = 2; this.k = this.p = 0; this.taille = .5; this.S = []; for (let z = -LZ + 10; z < cote(-130); z += 22) this.S.push(new THREE.Sphere(new THREE.Vector3(coursX(z), 0, z), 17)); for (let x = -300; x <= 300; x += 40) this.S.push(new THREE.Sphere(new THREE.Vector3(x, 0, cote(x) + 24), 26)); if (ile) for (let z = -300; z <= 260; z += 40) for (const s of [-1, 1]) this.S.push(new THREE.Sphere(new THREE.Vector3(s * 246, 0, z), 26)); this.t = null; this.v = new THREE.Vector3(); this.pl = new THREE.Plane(); this.q = new THREE.Vector4();
  }
  voit(fr, cam) { if (cam.position.y > 118) return false; for (const s of this.S) if (!(s.loin && s.center.distanceTo(cam.position) > s.loin) && fr.intersectsSphere(s)) return true; return false; }
  // deux images : l'eau lit l'une pendant que l'autre se dessine, une part à la fois
  tailler(W, H) { this.rts ??= [0, 1].map(() => { const t = new THREE.WebGLRenderTarget(W, H, { generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, colorSpace: this.r.outputColorSpace, internalFormat: 'RGBA8', stencilBuffer: false }); t.isXRRenderTarget = true; return t; }); for (const t of this.rts) if (t.width !== W || t.height !== H) { t.setSize(W, H); this.neuf = true; } this.rt = this.rts[1]; MI.uRe.value = this.rts[0].texture; }
  // au chargement : la scène passe une fois par le reflet, pour que tout y soit prêt
  preparer(cam, cacher) { if (!this.rts) this.tailler(64, 64); this.cote(cam, cacher, () => this.r.render(this.sc, cam)); this.neuf = true; }
  // un dessin dans l'image qui attend, sans l'eau ni ce qui n'a pas à s'y refléter
  cote(c, cacher, dessin) { const r = this.r, au = r.shadowMap.autoUpdate, vus = []; for (const o of cacher) if (o && o.visible) { vus.push(o); o.visible = false; } r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); try { dessin(); } finally { r.setRenderTarget(null); r.shadowMap.autoUpdate = au; for (const o of vus) o.visible = true; } }
  // fige : rien ne bouge dans le reflet que la caméra elle-même ; tant qu'elle se tient, l'image d'avant reste juste
  maj(cam, fr, cacher, fige) {
    const A = MI.uReA; if (!this.actif || !this.voit(fr, cam)) { A.value = Math.max(0, A.value - .05); this.neuf = true; this.p = 0; return; } A.value = this.neuf ? 0 : Math.min(1, A.value + .05); // il paraît et s'efface en douceur, jamais d'un coup, et jamais avant d'être entier
    this.k++; if (!this.p) { const D = this.der ??= { p: new THREE.Vector3(1e9, 0, 0), q: new THREE.Quaternion() }, tient = fige && D.p.distanceToSquared(cam.position) < 1e-4 && Math.abs(D.q.dot(cam.quaternion)) > 1 - 1e-8; if (!this.neuf && this.k < (tient ? 60 : this.rythme)) return; this.k = 0; D.p.copy(cam.position); D.q.copy(cam.quaternion); this.viser_(cam); this.N = Math.min(3, Math.max(1, this.rythme)); (this.et ??= new Etale(this.r)).debut(); }
    const r = this.r, p = this.p++, ac = r.autoClear; r.autoClear = !p; this.cote(this.cam, cacher, () => this.et.part(p, this.N, () => r.render(this.sc, this.cam))); r.autoClear = ac;
    if (p === this.N - 1) { this.p = 0; this.neuf = false; this.rts.reverse(); this.rt = this.rts[1]; MI.uRe.value = this.rts[0].texture; MI.uReM.value.copy(this.vue); }
  }
  // l'oeil passe sous l'eau, une fois pour toutes les parts d'une même image
  viser_(cam) {
    const r = this.r, W = Math.max(64, Math.floor(r.domElement.width * this.taille)), H = Math.max(64, Math.floor(r.domElement.height * this.taille)); this.tailler(W, H);
    const c = this.cam, e = cam.matrixWorld.elements; c.position.set(cam.position.x, -cam.position.y, cam.position.z); c.up.set(e[4], -e[5], e[6]); const d = this.v.set(-e[8], -e[9], -e[10]); c.lookAt(c.position.x + d.x, c.position.y - d.y, c.position.z + d.z); c.far = cam.far; c.near = cam.near; c.projectionMatrix.copy(cam.projectionMatrix); { const P = c.projectionMatrix.elements; P[0] /= 1.08; P[5] /= 1.08; } /* un peu plus large que l'écran : la caméra aura bougé quand on la lira */ c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    (this.vue ??= new THREE.Matrix4()).set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // tout ce qui est sous l'eau est tranché
    this.pl.set(this.d0 ??= new THREE.Vector3(0, 1, 0), -.04).applyMatrix4(c.matrixWorldInverse); const P = c.projectionMatrix.elements, k = this.pl, q = this.q; q.x = (Math.sign(k.normal.x) + P[8]) / P[0]; q.y = (Math.sign(k.normal.y) + P[9]) / P[5]; q.z = -1; q.w = (1 + P[10]) / P[14]; const cp = new THREE.Vector4(k.normal.x, k.normal.y, k.normal.z, k.constant); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }
}
