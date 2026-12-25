// L'eau : le Scamandre, la mer, et le miroir où se reflètent le ciel, les berges et les bâtiments.
import * as THREE from '../lib/three.module.min.js';
import { temps } from './troupes.js';
import { MAT, uni, NUAGE, CIEL } from './nature.js';

const MI = { uRe: { value: null }, uReM: { value: new THREE.Matrix4() }, uReA: { value: 0 } };

export function creerEau(sc, M, LX, LZ, GL_HT, courbe, axe, mer) {
  const fragment = `precision highp sampler2DArray; varying vec3 vW; uniform sampler2D uV; uniform highp sampler2D uHt; uniform sampler2DArray uSC; uniform float uMer; uniform sampler2D uRe; uniform mat4 uReM; uniform float uReA; ${NUAGE}${CIEL}
#include <fog_pars_fragment>
${GL_HT}
// deux phases qui se relaient : le courant avance sans jamais s'étirer
vec3 vague(vec2 p, vec2 f, float e, float t){ float a = fract(t), b = fract(t+.5); vec3 n1 = texture2D(uV, (p-f*(a-.5)*3.2)*e).xyz*2.-1., n2 = texture2D(uV, (p-f*(b-.5)*3.2)*e+.37).xyz*2.-1.; return mix(n1, n2, abs(a*2.-1.)); }
float h21(vec2 p){ p = fract(p*vec2(.1031,.1197)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
// les éclats du soleil : chaque facette s'allume un instant, puis s'éteint
float eclats(vec2 p, float t){ vec2 c = floor(p), q = fract(p)-.5; float h = h21(c), b = sin(t*(1.6+2.6*h)+h*61.); vec2 o = vec2(fract(h*17.3), fract(h*71.7))*.6-.3, d = q-o; return b < .72 ? 0. : smoothstep(.72,1.,b)*(smoothstep(.17,.0,length(d))+.55*smoothstep(.34,.0,abs(d.x))*smoothstep(.055,.0,abs(d.y))); }
float rivage(float x){ return 273.+5.*sin(x*.031+.6)+2.2*sin(x*.083)+smoothstep(232.,512.,abs(x))*130.; }
vec3 linh(vec3 c){ c = pow(c, vec3(2.2)); return c/max(vec3(.12), 1.08-c)*.66; }
// le réseau de lumière que le soleil dessine au fond
float resille(vec2 u, float t){ vec2 p = mod(u*6.2831853, 6.2831853)-250., i = p; float c = 1.; for(int n = 0; n < 4; n++){ float k = t*(1.-3.5/float(n+1)); i = p+vec2(cos(k-i.x)+sin(k+i.y), sin(k-i.y)+cos(k+i.x)); c += 1./length(vec2(p.x/(sin(i.x+k)/.005), p.y/(cos(i.y+k)/.005))); } c = 1.17-pow(c*.25, 1.4); return min(1.6, pow(abs(c), 8.)); }
void main(){
  vec2 p = vW.xz; float fond = ht(p); if(uMer > .5 && (abs(p.x) > ${LX - 1}. || p.y > ${LZ - 1}.)) fond = -7.; if(uMer < .5 && p.y > ${mer + 2}.) discard; if(fond > .03) discard; float prof = -fond, dRi = 0., lam = 0., nIr = 0.;
  // la mer respire : la lame monte sur le sable, puis se retire et le laisse mouillé
  if(uMer > .5){ dRi = p.y-rivage(p.x); nIr = texture2D(uBr, vec2(p.x*.0085, p.y*.004)).g*5.2+texture2D(uBr, p*vec2(.03,.02)+.4).r*.9; lam = dRi/12.5+uT*.155+nIr; if(dRi < 9.){ float bas = (.135-.125*cos((lam-dRi/12.5)*6.2831853+1.1)); prof -= bas*smoothstep(9.,2.,dRi); } if(prof < 0.){ vec3 sm = mix(vec3(.20,.145,.090), vec3(.42,.40,.36), .30*(1.-uNu)); gl_FragColor = vec4(sm*(1.-.88*uNu), smoothstep(.05,-.02,fond)*.40*smoothstep(-.30,-.02,prof));
#include <tonemapping_fragment>
#include <colorspace_fragment>
    return; } }
  float loin_ = length(cameraPosition-vW), pres = smoothstep(150., 24., loin_);
  float pe = ${courbe}, cx = ${axe}, la = (p.x-cx)/sqrt(1.+pe*pe); vec2 f = uMer > .5 ? vec2(.10,-.55) : normalize(vec2(pe, 1.)); float fil = 1.-min(1., la*la/170.), bord = smoothstep(.0,.40,prof), vit = uMer > .5 ? 1. : (.45+.75*fil)*mix(1.9, 1., smoothstep(.35,.95,prof)); f *= mix(.30,1.,bord);
  float ph = texture2D(uBr, p*.05).g; vec3 V = normalize(cameraPosition-vW);
  // le relief de l'eau : houle, vaguelettes, frissons, et les veines du courant
  vec3 n1 = vague(p, f*2.4*vit, .085, uT*.36+ph), n2 = vague(p.yx+7., f.yx*2.4*vit, .23, uT*.52+ph), n3 = vague(p*1.13+31., f*1.3*vit, .61, uT*.82+ph*1.7); vec2 nn = n1.xy*.60+n2.yx*.50+n3.xy*.42*pres; vec2 riv = vec2(la, p.y);
  if(uMer < .5){ vec3 v1 = texture2D(uV, vec2(riv.x*.17, riv.y*.034-uT*.115)).xyz*2.-1., v2 = texture2D(uV, vec2(riv.x*.34+.3, riv.y*.071-uT*.21)).xyz*2.-1.; nn += (vec2(v1.x, v1.y*.5)*1.25+vec2(v2.x, v2.y*.5)*.95*mix(.55,1.,pres))*fil*bord; nn *= mix(.72, 1.55, smoothstep(1.1,.35,prof)); }
  else { vec3 n4 = vague(p.yx*vec2(1.,.6)+3., vec2(-2.6,.4), .020, uT*.13), n5 = vague(p+20., vec2(.5,-2.2), .050, uT*.24); nn = nn*mix(.75,.16,smoothstep(40.,280.,loin_))+(n4.xy*1.05+n5.xy*.9)*mix(1.,.55,smoothstep(120.,700.,loin_)); }
  // la houle : de longues crêtes qui avancent vers la plage, se dressent, puis déferlent
  float s_ = 0., id = 0., haut = 0., cre = 0., mou = 0., hou = 0.;
  if(uMer > .5){ s_ = fract(lam); id = floor(lam); haut = smoothstep(.24,.50, texture2D(uBr, vec2(p.x*.0125+id*.317, id*.173)).r*.62+texture2D(uBr, vec2(p.x*.045+id*.71, id*.39)).g*.38)*smoothstep(-1.,3.,dRi); float pr_ = smoothstep(46.,9.,dRi); cre = haut*pr_; nn.y += cre*(smoothstep(.34,.47,s_)*smoothstep(.56,.48,s_)*2.6-smoothstep(.50,.58,s_)*smoothstep(.95,.60,s_)*1.1);
    float la1 = dot(p, vec2(.17,.98))/19.+uT*.12+texture2D(uBr, p*.0042).b*3.4, la2 = dot(p, vec2(-.42,.91))/8.3+uT*.21+texture2D(uBr, p*.0075+.3).r*3.1, lo = smoothstep(4.,40.,dRi)*mix(1.,.35,smoothstep(300.,800.,loin_)); float g1 = texture2D(uBr, p*.0055+vec2(uT*.0012,-uT*.002)).g; nn.y += (cos(la1*6.2831853)*.62+cos(la2*6.2831853)*.42)*lo*smoothstep(.30,.62,g1); nn.x += cos(la2*6.2831853)*-.20*lo; hou = (cos(la1*6.2831853+1.57)*.60+cos(la2*6.2831853+1.57)*.40)*lo*mix(.45,1.,smoothstep(.30,.62,g1)); mou = smoothstep(.55,1.,sin(la1*6.2831853))*.6+smoothstep(.6,1.,sin(la2*6.2831853))*.4; }
  vec3 N = normalize(vec3(nn.x, uMer > .5 ? 2.7 : 2.9, nn.y));
  // ce qui se voit au travers : les galets, tordus par les vagues, dorés près du bord, verts puis bleus au fond
  vec2 rf = p+N.xz*min(prof,1.8)*1.05; float pr = -ht(rf); if(pr < .02){ rf = p; pr = prof; } if(uMer > .5) pr = min(pr, 9.); float ch = pr/max(.42, V.y); vec3 lit = uMer > .5 ? texture(uSC, vec3(rf/6.5, 5.)).rgb*.60 : mix(texture(uSC, vec3(rf/3.4, 4.)).rgb, texture(uSC, vec3(rf.yx/7.9+.3, 4.)).rgb, .35)*(.55+.55*texture2D(uBr, rf*.045).g);
  float ca = 0.; if(pr < 3.6 && loin_ < 190.) ca = resille(rf*(uMer > .5 ? .115 : .15)+N.xz*.12, uT*.55+23.)*smoothstep(.04,.35,pr)*smoothstep(uMer > .5 ? 3.6 : 2.6,.45,pr)*smoothstep(190.,90.,loin_); float nu = nuage(p); lit *= .92+ca*1.15*nu*(1.-uNu);
  vec3 ab = uMer > .5 ? exp(-vec3(.92,.150,.105)*ch*1.6) : exp(-vec3(.98,.31,.33)*ch*1.18), dif = uMer > .5 ? mix(vec3(.012,.088,.104), vec3(.004,.034,.078), smoothstep(1.0,6.,pr)) : mix(vec3(.022,.072,.058), vec3(.007,.040,.045), smoothstep(.4,2.3,pr)); float dos = max(0., dot(normalize(vec3(-uSo.x,.35,-uSo.z)), vec3(N.x,.0,N.z)))*.9+.75; vec3 eau = mix(dif*dos*1.25, lit*.92, ab);
  // le miroir : ciel, arbres, murs
  float cv = max(dot(N,V),0.), F = .075+.925*pow(1.-cv, uMer > .5 ? 3.4 : 2.7); vec3 R = reflect(-V,N); R.y = abs(R.y)+.03; vec3 rR = normalize(R+vec3(nn.x,0.,nn.y)*.22), re = min(ciel(rR), vec3(1.9))*.62; if(uReA > .01){ vec4 u = uReM*vec4(vW.x, 0., vW.z, 1.); vec2 uv = u.xy/u.w+N.xz*vec2(.050,.075)*mix(1.,.45,smoothstep(30.,140.,loin_)); vec2 bo = smoothstep(vec2(0.),vec2(.05),uv)*smoothstep(vec2(1.),vec2(.95),uv); vec3 mi = linh(texture2D(uRe, clamp(uv, .002, .998)).rgb); re = mix(re, mi, uReA*bo.x*bo.y); } { float lr = dot(re, vec3(.33)); re = mix(re, vec3(.30,.52,.68)*(1.-.92*uNu), .92*smoothstep(.45,.85,rR.y)*smoothstep(.22,.55,lr)); }
  float jo = 1.-.90*uNu; eau *= mix(vec3(1.), vec3(.55,.75,1.), uNu)*jo; float nv = mix(nu, 1., uMer*.45); vec3 c = mix(eau*nv*1.42, re, clamp(F,0.,1.)); if(uMer > .5) c *= 1.-hou*.34, c += vec3(.0,.055,.050)*jo*max(0.,-hou), c += vec3(.02,.17,.145)*jo*cre*smoothstep(.36,.49,s_)*smoothstep(.60,.50,s_)*1.3;
  // le soleil : une traînée d'or et des éclats
  vec3 Hh = normalize(V+uSo), so = mix(vec3(1.,.84,.58), vec3(.10,.13,.18), uNu); vec3 Nf = normalize(vec3(nn+n3.yx*.9*pres, 2.3).xzy); float s0 = max(dot(N,Hh),0.), s1 = max(dot(Nf,Hh),0.); c += so*nu*(pow(s0,420.)*5.+pow(s1,900.)*13.*pres+pow(s0,48.)*.055); { float gr = loin_ > 118. ? .42 : loin_ > 52. ? .85 : 1.7, pl = smoothstep(.46,.66, texture2D(uBr, p*.021-f*uT*.035).g*.6+texture2D(uBr, p*.05+uT*.006).b*.4); vec2 pg = p-f*uT*.8*vit; c += so*nu*eclats(pg*gr, uT*1.5)*pl*(1.-.8*uNu)*bord*smoothstep(700.,160.,loin_)*(uMer > .5 ? .95 : 1.25); }
  // l'écume : dentelle au bord, remous sur les galets, fils d'argent dans le courant
  vec2 q = p-f*uT*.95*vit; float d1 = texture2D(uBr, q*.19).b, d2 = texture2D(uBr, q*.47+.5).g, d3 = texture2D(uBr, p*1.13+vec2(uT*.03,-uT*.02)).r, den = d1*.42+d2*.38+d3*.30, ri;
  if(uMer < .5){ float va = .035*sin(uT*1.15+ph*24.+p.y*.35); ri = smoothstep(.60,.76, den+(.13-prof+va)*1.5)*smoothstep(-.02,.05,prof)*smoothstep(.40,.10,prof)*.80; float rap = smoothstep(.85,.28,prof); ri += rap*smoothstep(.60,.84, texture2D(uBr, vec2(riv.x*.21, riv.y*.085-uT*.30)).g*.60+d2*.45)*.42; float me = (texture2D(uBr, vec2(riv.y*.021-uT*.055, riv.x*.03)).g-.5)*5.; vec2 rm = vec2(riv.x+me, riv.y); float fi = texture2D(uBr, vec2(rm.x*.115+.2, rm.y*.020-uT*.064)).b*.60+texture2D(uBr, vec2(rm.x*.31, rm.y*.052-uT*.165)).g*.44, ve = 1.-abs(fi-.53)*13.; ri += (max(0.,ve)*.62+smoothstep(.62,.78,fi)*.34)*mix(.35,1.,fil)*bord*smoothstep(.30,.62,d2*.55+d3*.45)*.78;
    // de petits tourbillons partent au fil de l'eau
    vec2 pt = vec2(riv.x+me*.5, riv.y-uT*2.5), ce = floor(pt/vec2(5.5,9.)), qe = (fract(pt/vec2(5.5,9.))-.5)*vec2(5.5,9.); float he = h21(ce+3.); if(he > .52){ qe -= vec2(fract(he*13.)-.5, fract(he*37.)-.5)*vec2(2.2,4.); float re_ = length(qe), an = atan(qe.y,qe.x), Rm = .7+.7*fract(he*91.); ri += smoothstep(Rm*1.25,Rm*.35,re_)*smoothstep(.0,.25,re_)*smoothstep(.45,1.,sin(an*2.+re_*5.2/Rm+uT*(he > .76 ? 3.4 : -3.4)))*.52*fil*bord; } }
  else { ri = 0.; vec2 qs = p+vec2(0., uT*.7); float den2 = texture2D(uBr, qs*.21).b*.40+texture2D(uBr, qs*.52+.3).g*.36+d3*.30;
    // le déferlement : une lèvre blanche et nette, puis une traîne de dentelle qui s'efface
    float br = cre*smoothstep(19.,8.,dRi), lev = smoothstep(.425,.475,s_)*smoothstep(.60,.485,s_); ri += br*lev*smoothstep(.30,.50,den2+.12)*1.15; ri += cre*smoothstep(12.,3.5,dRi)*smoothstep(.47,.53,s_)*exp(-(s_-.47)*4.2)*smoothstep(.47,.60,den2)*.85; ri += haut*smoothstep(30.,16.,dRi)*smoothstep(15.,20.,dRi)*lev*smoothstep(.55,.66,den2)*.7;
    ri += smoothstep(.10,.0,prof)*smoothstep(.36,.56,den2+.08)*.95*smoothstep(12.,6.,dRi)+smoothstep(.34,.05,prof)*smoothstep(.52,.62,den2)*.45;
    // au large, les moutons blancs naissent sur les crêtes
    ri += mou*smoothstep(14.,34.,dRi)*smoothstep(.565,.66, texture2D(uBr, p*.028+vec2(uT*.010,uT*.028)).g*.58+texture2D(uBr, p*.17+vec2(0.,uT*.09)).b*.42)*.85; ri += smoothstep(.735,.80, texture2D(uBr, p*.035+vec2(uT*.006,uT*.034)).b*.55+texture2D(uBr, p*.13+vec2(0.,uT*.02)).g*.5)*.35*smoothstep(3.,5.,prof); }
  c = mix(c, vec3(.93,.95,.93)*nu*jo*(.80+.35*d3), clamp(ri,0.,1.)*.86);
  float al = smoothstep(-.03,.07,prof); if(uMer < .5) al *= smoothstep(${mer}.,${mer - 24}.,p.y); gl_FragColor = vec4(c, al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
  const g = new THREE.PlaneGeometry(260, LZ * 2 + 120, 1, 1); g.rotateX(-Math.PI / 2); g.translate(-150, 0, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog), vertexShader: 'varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}', fragmentShader: fragment });
  Object.assign(m.uniforms, { uMer: { value: 0 }, uT: temps, uNu: uni.nuit, uHt: { value: M.tH }, uV: { value: MAT.vagues }, uCi: uni.ciel, uSo: uni.soleil, uBr: uni.bruit, uSC: { value: MAT.sol.c } }, MI);
  const e = new THREE.Mesh(g, m); e.renderOrder = 2; e.frustumCulled = false; sc.add(e); M.eau = m; const n = m.clone(); n.uniforms = { ...m.uniforms, uMer: { value: 1 } }; const h = new THREE.PlaneGeometry(2600, 1180, 1, 1); h.rotateX(-Math.PI / 2); h.translate(0, 0, mer - 36 + 590); const v = new THREE.Mesh(h, n); v.renderOrder = 1; v.frustumCulled = false; sc.add(v); M.mer = v; M.fleuve = e;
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
  constructor(r, sc, M, coursX, cote, LZ) {
    this.r = r; this.sc = sc; this.M = M; this.cam = new THREE.PerspectiveCamera(); this.actif = true; this.rythme = 2; this.k = 0; this.taille = .5; this.S = []; for (let z = -LZ + 10; z < cote(-130); z += 22) this.S.push(new THREE.Sphere(new THREE.Vector3(coursX(z), 0, z), 17)); for (let x = -300; x <= 300; x += 40) this.S.push(new THREE.Sphere(new THREE.Vector3(x, 0, cote(x) + 24), 26)); this.t = null; this.v = new THREE.Vector3(); this.pl = new THREE.Plane(); this.q = new THREE.Vector4();
  }
  voit(fr, cam) { if (cam.position.y > 118) return false; for (const s of this.S) if (fr.intersectsSphere(s)) return true; return false; }
  maj(cam, fr, cacher) {
    const A = MI.uReA; if (!this.actif || !this.voit(fr, cam)) { A.value = 0; return; } if (A.value > 0 && this.k++ % this.rythme) return;
    const r = this.r, dpr = r.getPixelRatio(), W = Math.max(64, Math.floor(r.domElement.width * this.taille)), H = Math.max(64, Math.floor(r.domElement.height * this.taille)); if (!this.t || this.t.image.width !== W || this.t.image.height !== H) { this.t?.dispose(); this.t = new THREE.FramebufferTexture(W, H); this.t.minFilter = this.t.magFilter = THREE.LinearFilter; this.t.generateMipmaps = false; MI.uRe.value = this.t; }
    const c = this.cam, e = cam.matrixWorld.elements; c.position.set(cam.position.x, -cam.position.y, cam.position.z); c.up.set(e[4], -e[5], e[6]); const d = this.v.set(-e[8], -e[9], -e[10]); c.lookAt(c.position.x + d.x, c.position.y - d.y, c.position.z + d.z); c.far = cam.far; c.near = cam.near; c.projectionMatrix.copy(cam.projectionMatrix); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    MI.uReM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // tout ce qui est sous l'eau est tranché
    this.pl.set(this.d0 ??= new THREE.Vector3(0, 1, 0), -.04).applyMatrix4(c.matrixWorldInverse); const P = c.projectionMatrix.elements, k = this.pl, q = this.q; q.x = (Math.sign(k.normal.x) + P[8]) / P[0]; q.y = (Math.sign(k.normal.y) + P[9]) / P[5]; q.z = -1; q.w = (1 + P[10]) / P[14]; const cp = new THREE.Vector4(k.normal.x, k.normal.y, k.normal.z, k.constant); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const vus = []; for (const o of cacher) if (o && o.visible) { vus.push(o); o.visible = false; } const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setViewport(0, 0, W / dpr, H / dpr); r.setScissor(0, 0, W / dpr, H / dpr); r.setScissorTest(true); r.render(this.sc, c); r.copyFramebufferToTexture(this.t); r.setScissorTest(false); r.setViewport(0, 0, r.domElement.width / dpr, r.domElement.height / dpr); r.shadowMap.autoUpdate = au; for (const o of vus) o.visible = true; A.value = 1;
  }
}
