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
vec3 linh(vec3 c){ c = pow(c, vec3(2.2)); return c/max(vec3(.12), 1.08-c)*.66; }
// le réseau de lumière que le soleil dessine au fond
float resille(vec2 u, float t){ vec2 p = mod(u*6.2831853, 6.2831853)-250., i = p; float c = 1.; for(int n = 0; n < 4; n++){ float k = t*(1.-3.5/float(n+1)); i = p+vec2(cos(k-i.x)+sin(k+i.y), sin(k-i.y)+cos(k+i.x)); c += 1./length(vec2(p.x/(sin(i.x+k)/.005), p.y/(cos(i.y+k)/.005))); } c = 1.17-pow(c*.25, 1.4); return min(1.6, pow(abs(c), 8.)); }
void main(){
  vec2 p = vW.xz; float fond = ht(p); if(uMer > .5 && (abs(p.x) > ${LX - 1}. || p.y > ${LZ - 1}.)) fond = -7.; if(uMer < .5 && p.y > ${mer + 2}.) discard; if(fond > .03) discard; float prof = -fond, loin_ = length(cameraPosition-vW), pres = smoothstep(150., 24., loin_);
  float pe = ${courbe}, cx = ${axe}, la = (p.x-cx)/sqrt(1.+pe*pe); vec2 f = uMer > .5 ? vec2(.10,-.55) : normalize(vec2(pe, 1.)); float fil = 1.-min(1., la*la/170.), bord = smoothstep(.0,.40,prof), vit = uMer > .5 ? 1. : (.45+.75*fil)*mix(1.9, 1., smoothstep(.35,.95,prof)); f *= mix(.30,1.,bord);
  float ph = texture2D(uBr, p*.05).g; vec3 V = normalize(cameraPosition-vW);
  // le relief de l'eau : houle, vaguelettes, frissons, et les veines du courant
  vec3 n1 = vague(p, f*1.5*vit, .085, uT*.24+ph), n2 = vague(p.yx+7., f.yx*2.0*vit, .23, uT*.38+ph), n3 = vague(p*1.13+31., f*1.2*vit, .61, uT*.62+ph*1.7); vec2 nn = n1.xy*.60+n2.yx*.50+n3.xy*.42*pres; vec2 riv = vec2(la, p.y);
  if(uMer < .5){ vec3 v1 = texture2D(uV, vec2(riv.x*.17, riv.y*.034-uT*.115)).xyz*2.-1., v2 = texture2D(uV, vec2(riv.x*.34+.3, riv.y*.071-uT*.21)).xyz*2.-1.; nn += (vec2(v1.x, v1.y*.35)*.85+vec2(v2.x, v2.y*.35)*.55*pres)*fil*bord; nn *= mix(.72, 1.55, smoothstep(1.1,.35,prof)); }
  else { vec3 n4 = vague(p.yx*vec2(1.,.6)+3., vec2(-.6,.1), .020, uT*.055), n5 = vague(p+20., vec2(.1,-.7), .050, uT*.10); nn = nn*mix(.75,.16,smoothstep(40.,280.,loin_))+(n4.xy*1.05+n5.xy*.9)*mix(1.,.55,smoothstep(120.,700.,loin_)); }
  vec3 N = normalize(vec3(nn.x, uMer > .5 ? 2.7 : 2.9, nn.y));
  // ce qui se voit au travers : les galets, tordus par les vagues, dorés près du bord, verts puis bleus au fond
  vec2 rf = p+N.xz*min(prof,1.8)*1.05; float pr = -ht(rf); if(pr < .02){ rf = p; pr = prof; } if(uMer > .5) pr = min(pr, 9.); float ch = pr/max(.42, V.y); vec3 lit = uMer > .5 ? texture(uSC, vec3(rf/6.5, 5.)).rgb*.60 : mix(texture(uSC, vec3(rf/3.4, 4.)).rgb, texture(uSC, vec3(rf.yx/7.9+.3, 4.)).rgb, .35)*(.55+.55*texture2D(uBr, rf*.045).g);
  float ca = 0.; if(pr < 3.6 && loin_ < 190.) ca = resille(rf*(uMer > .5 ? .115 : .15)+N.xz*.12, uT*.55+23.)*smoothstep(.04,.35,pr)*smoothstep(uMer > .5 ? 3.6 : 2.6,.45,pr)*smoothstep(190.,90.,loin_); float nu = nuage(p); lit *= .92+ca*1.15*nu*(1.-uNu);
  vec3 ab = uMer > .5 ? exp(-vec3(.92,.150,.105)*ch*1.6) : exp(-vec3(.98,.31,.33)*ch*1.18), dif = uMer > .5 ? mix(vec3(.012,.088,.104), vec3(.004,.034,.078), smoothstep(1.0,6.,pr)) : mix(vec3(.022,.072,.058), vec3(.007,.040,.045), smoothstep(.4,2.3,pr)); float dos = max(0., dot(normalize(vec3(-uSo.x,.35,-uSo.z)), vec3(N.x,.0,N.z)))*.9+.75; vec3 eau = mix(dif*dos*1.25, lit*.92, ab);
  // le miroir : ciel, arbres, murs
  float cv = max(dot(N,V),0.), F = .075+.925*pow(1.-cv, uMer > .5 ? 3.4 : 2.7); vec3 R = reflect(-V,N); R.y = abs(R.y)+.03; vec3 re = min(ciel(normalize(R)), vec3(1.9))*.62; if(uReA > .01){ vec4 u = uReM*vec4(vW.x, 0., vW.z, 1.); vec2 uv = u.xy/u.w+N.xz*vec2(.050,.075)*mix(1.,.45,smoothstep(30.,140.,loin_)); vec2 bo = smoothstep(vec2(0.),vec2(.05),uv)*smoothstep(vec2(1.),vec2(.95),uv); vec3 mi = linh(texture2D(uRe, clamp(uv, .002, .998)).rgb); re = mix(re, mi, uReA*bo.x*bo.y); }
  float jo = 1.-.90*uNu; eau *= mix(vec3(1.), vec3(.55,.75,1.), uNu)*jo; vec3 c = mix(eau*nu*1.42, re, clamp(F,0.,1.));
  // le soleil : une traînée d'or et des éclats
  vec3 Hh = normalize(V+uSo), so = mix(vec3(1.,.84,.58), vec3(.10,.13,.18), uNu); vec3 Nf = normalize(vec3(nn+n3.yx*.9*pres, 2.3).xzy); float s0 = max(dot(N,Hh),0.), s1 = max(dot(Nf,Hh),0.); c += so*nu*(pow(s0,420.)*5.+pow(s1,900.)*13.*pres+pow(s0,48.)*.055);
  // l'écume : dentelle au bord, remous sur les galets, fils d'argent dans le courant
  vec2 q = p-f*uT*.95*vit; float d1 = texture2D(uBr, q*.19).b, d2 = texture2D(uBr, q*.47+.5).g, d3 = texture2D(uBr, p*1.13+vec2(uT*.03,-uT*.02)).r, den = d1*.42+d2*.38+d3*.30, ri;
  if(uMer < .5){ float va = .035*sin(uT*1.15+ph*24.+p.y*.35); ri = smoothstep(.60,.76, den+(.13-prof+va)*1.5)*smoothstep(-.02,.05,prof)*smoothstep(.40,.10,prof)*.80; float rap = smoothstep(.85,.28,prof); ri += rap*smoothstep(.60,.84, texture2D(uBr, vec2(riv.x*.21, riv.y*.085-uT*.30)).g*.60+d2*.45)*.42; float fi = texture2D(uBr, vec2(riv.x*.155+.2, riv.y*.018-uT*.060)).b*.62+texture2D(uBr, vec2(riv.x*.39, riv.y*.041-uT*.125)).g*.42; ri += smoothstep(.60,.80,fi)*.16*fil*bord*smoothstep(.30,.75,d3+.12); }
  else { float hou = texture2D(uBr, p*vec2(.012,.006)+vec2(0.,uT*.004)).g*2.6, t = fract(prof*.42-(-uT*.105)+hou), cr = smoothstep(.78,.965,t)*smoothstep(1.,.985,t)+.34*smoothstep(.30,.95,t); ri = cr*smoothstep(2.2,.15,prof)*smoothstep(.46,.72,den+.10*cr)*.8+smoothstep(.13+.08*sin(uT*.8+hou*6.),.0,prof)*smoothstep(.40,.68,den+.10)*.8; ri += smoothstep(.735,.80, texture2D(uBr, p*.035+vec2(uT*.006,-uT*.012)).b*.55+texture2D(uBr, p*.13+vec2(0.,uT*.02)).g*.5)*.35*smoothstep(3.,5.,prof); }
  c = mix(c, vec3(.93,.95,.93)*nu*jo*(.80+.35*d3), clamp(ri,0.,1.)*.80);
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
