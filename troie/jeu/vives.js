// Les eaux vives : la cascade et le ruisseau de chaque source, et tout ce qui jaillit, éclabousse, fume ou dérive sur l'eau.
// Les gouttes ne coûtent rien au processeur : chacune connaît son point de départ et sa vitesse, la carte graphique calcule où elle en est.
import { ILE } from './chapitre.js'; import * as THREE from '../lib/three.module.min.js';
import { sol, LX, LZ, RUS, RUS_, ecueils, GUES, coursX, coursP, cote, large, fleuve, PONT, AXE } from './monde.js';
import { MAT, uni, NUAGE, CIEL, DENTELLE } from './nature.js';
import { NIVEAU } from './eau.js';
import { Onde } from './conduites.js'; import { ROUE_Z } from './modeles.js';
import { temps } from './troupes.js'; import { film, BLANC, IMAGE, PIED } from './mousse.js';

const mel = (a, b, t) => a + (b - a) * t, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, NF = 16; let gr = 9181; const A = () => (gr = (gr * 16807) % 2147483647) / 2147483647, e_ = v => (A() * 2 - 1) * v;

/* ---------- ce que l'on peut faire jaillir : 16 nombres par grain ---------- */
const mettre = (L, x, y, z, vx, vy, vz, vie, genre, taille, etal, pes, op, jeu, fond) => L.push(x, y, z, A(), vx, vy, vz, vie, genre, taille, etal, pes, A() * 90, op, jeu, fond);
export const Jaillir = {
  // des gouttes qui sautent d'un point et retombent sur l'eau (fond)
  gouttes(L, x, y, z, n, o = {}) { const { v = 1.6, r = .2, dx = 0, dz = 0, vie = .7, t = .085, g = -8, op = .85, fond = y - .1, jeu = .7 } = o; for (let i = 0; i < n; i++) mettre(L, x, y, z, dx, v * (.7 + .6 * A()), dz, vie * (.75 + .5 * A()), 0, t * (.7 + .8 * A()), r, g, op, jeu, fond); },
  brume(L, x, y, z, n, o = {}) { const { v = .35, r = .4, dx = 0, dz = 0, vie = 2.4, t = .8, op = .16, jeu = .25 } = o; for (let i = 0; i < n; i++) mettre(L, x, y, z, dx, v, dz, vie * (.8 + .5 * A()), 1, t * (.8 + .5 * A()), r, 0, op, jeu, -99); },
  // une vraie gerbe d'écume (le film du générateur de poussière) qui jaillit, retombe et recommence ; taille en mètres
  ecume(L, x, y, z, n, o = {}) { const { r = .3, dx = 0, dz = 0, vie = 1.2, t = 1.4, op = .8, jeu = .2, plat = 0 } = o; for (let i = 0; i < n; i++) mettre(L, x, y, z, dx, 0, dz, vie * (.8 + .5 * A()), 6, t * (.7 + .6 * A()), r, 0, op, jeu, plat ? -98 : -99); },
  ronds(L, x, y, z, n, o = {}) { const { r = .3, vie = 1.8, t = .8, op = .45 } = o; for (let i = 0; i < n; i++) mettre(L, x, y, z, 0, 0, 0, vie * (.8 + .5 * A()), 2, t * (.8 + .4 * A()), r, 0, op, 0, -99); },
};

/* ---------- l'éclat : un seul dessin pour tous les grains qui sont près du regard ---------- */
const vertex = `attribute vec4 aA, aB, aC, aD; uniform float uE; uniform vec3 uSo; varying vec2 vU; varying vec3 vK; varying vec2 vP; flat varying vec3 vI, vS; ${IMAGE}
#include <fog_pars_vertex>
${NUAGE}
float hz(float n){ return fract(sin(n)*43758.5453); }
void main(){
  float g = aC.x, vie = aB.w, q = uT/vie+aA.w, t = fract(q), age = t*vie, s0 = aD.x+mod(floor(q), 89.)*1.731, ta = aC.y, a = aD.y; vec3 al = vec3(hz(s0*12.9898), hz(s0*78.233+1.7), hz(s0*37.719+4.1))*2.-1., P = aA.xyz, V = vec3(0.,1.,0.); vec2 k = position.xy*2.; vU = k; bool plat = false; float al_ = 1., v_ = -1., im = t, lg_ = 1.; vec3 tg = vec3(0.); vec2 ax = vec2(0.,1.);
  if(g < .5){ P += al*vec3(1.,.25,1.)*aC.z; vec3 v0 = vec3(aB.x, aB.y*(1.+.35*al.y), aB.z)+vec3(al.z, 0., al.x)*aD.z; P += v0*age; P.y += .5*aC.w*age*age; V = v0+vec3(0., aC.w*age, 0.); a *= smoothstep(0.,.06,t)*smoothstep(1.,.82,t)*step(aD.w, P.y); al_ = 1.+min(2.6, length(V)*.32); }
  else if(g < 1.5){ P += al*vec3(1.,.3,1.)*aC.z+(aB.xyz+al.zxy*aD.z)*age; ta *= (.55+1.1*t)*1.55; a *= sin(t*3.1416)*2.4; v_ = step(.5, hz(s0*3.1)); im = .52+.48*t; } // la brume : la fin d'une gerbe, quand il ne reste que les gouttes les plus fines
  else if(g < 2.5){ P.xz += al.xz*aC.z; ta *= .12+.88*t; a *= (1.-t)*smoothstep(0.,.08,t); plat = true; }
  else if(g < 3.5){ // l'écume qui dérive : elle suit le lit du fleuve, tourne un peu, se défait
    vec2 p = vec2(0., aA.z+aB.z*age); float cx = ${AXE}; vec2 p1 = p; p.y += .5; float c1 = ${AXE}; p = p1; float pe = (c1-cx)*2., la = aA.x+al.x*1.4+sin(age*.9+aD.x)*.35; P = vec3(cx+la*sqrt(1.+pe*pe), aA.y, p.y); ax = normalize(vec2(pe, 1.)); al_ = aC.z; a *= smoothstep(0.,.12,t)*smoothstep(1.,.75,t); plat = true; }
  else if(g > 5.5 && g < 6.5){ P += al*vec3(1.,0.,1.)*aC.z+vec3(aB.x+al.y*aD.z, 0., aB.z+al.z*aD.z)*age; v_ = step(.5, hz(s0*3.1))+(aD.w > -98.5 ? 2. : 0.); ta *= 1.5; a *= 2.8*smoothstep(1.,.62,t); al_ = .75+.5*hz(s0*7.7); } // une gerbe qui recommence sans cesse
  else if(g > 6.5 && g < 7.5){ // la lame qui cogne un rocher, un môle, une falaise : elle arrive quand la houle y arrive (aC.z : distance au rivage)
    float irr = (textureLod(uBr, vec2(P.x*.0041,.37), 0.).g-.5)*2.1+(textureLod(uBr, vec2(P.x*.019,.71), 0.).b-.5)*.42, ph = aC.z/11.5+uT*.155+irr-.445, id = floor(ph); s0 = aD.x+mod(id, 89.)*1.731; al = vec3(hz(s0*12.9898), hz(s0*78.233+1.7), hz(s0*37.719+4.1))*2.-1.; age = fract(ph)/.155-aA.w*.8; t = age/vie; im = t; float fo = smoothstep(.10,.75, hz(mod(id, 97.)*7.31+floor(P.x*.11)*3.7)); if(t < 0. || t > 1. || fo < .05){ gl_Position = vec4(2.,2.,2.,1.); vK = vec3(0.); vU = vP = vec2(0.); vI = vS = vec3(0.); return; }
    P += vec3(al.x*.9, 0., al.z*.9)+aB.xyz*age; ta *= 1.1+1.5*fo; a *= (.5+.5*fo)*3.6*smoothstep(1.,.6,t); v_ = step(.5, hz(s0*3.1)); al_ = .8+.6*hz(s0*7.7); }
  else if(g > 7.5){ // au large, une crête qui se renverse : le rouleau naît là où l'eau blanchit (eau.js, mt)
    P.xz += al.xz*aC.z; float mt = textureLod(uBr, P.xz*.021+vec2(uT*.006,uT*.020), 0.).g*.6+textureLod(uBr, P.xz*.093+vec2(0.,uT*.05), 0.).b*.4; P.z -= 1.1*age; a *= smoothstep(.57,.66,mt)*3.2*smoothstep(1.,.6,t); ta *= 1.1+1.1*smoothstep(.57,.70,mt); v_ = 2.+step(.5, hz(s0*3.1)); al_ = .8; }
  else { // le ressac : la crête naît au large, blanchit et court vers le sable ; le grain part de là où elle était à sa naissance
    float tb = uT-age, x = aA.x+al.x*.8, irr = (textureLod(uBr, vec2(x*.0041,.37), 0.).g-.5)*2.1+(textureLod(uBr, vec2(x*.019,.71), 0.).b-.5)*.42, d0 = aC.z; float n = ceil(d0/11.5-.445+tb*.155+irr), dR = 11.5*(n+.445-tb*.155-irr);
    float am = smoothstep(.34,.58, textureLod(uBr, vec2(x*.0085+n*.317, n*.173), 0.).r*.7+textureLod(uBr, vec2(x*.031+n*.71, n*.39), 0.).g*.3)*smoothstep(14.,9.,dR);
    P = vec3(x+aB.x*(dR-.25), ${(NIVEAU + .06).toFixed(2)}, aA.z+aB.z*(dR-.25)); float vi = g > 4.5 ? 1.70+.12*al.z : 1.3+.9*al.z, bas = .150-.138*cos((uT*.155+irr)*6.2832+.7); vec3 v0 = vec3(-aB.x*vi+al.x*(g > 4.5 ? .15 : .6), aB.y*(1.+.5*al.y), -aB.z*vi); P += v0*age; P.y += .5*aC.w*age*age; V = v0+vec3(0.,aC.w*age,0.); a *= am*smoothstep(0.,.08,t)*smoothstep(-.1,1.5,dR-vi*age-aD.w-.5-(bas-.12)*11.5);
    if(g > 4.5){ P.y = ${NIVEAU.toFixed(2)}; ta *= (1.35+.6*t)*mix(.45,1.,smoothstep(.5,5.,dR-aD.w)); a *= 5.*smoothstep(1.,.6,t); v_ = 2.+step(.5, hz(s0*3.1)); tg = vec3(aB.z, 0., -aB.x); al_ = 1.05; } else { a *= smoothstep(1.,.8,t)*step(${NIVEAU.toFixed(2)}, P.y); al_ = 1.+min(2.,length(V)*.3); } }
  vec4 mv = viewMatrix*vec4(P,1.); float z = max(.1,-mv.z), px = ta*uE/z; bool fi = v_ > -.5; float mi = g < .5 || g > 3.5 && g < 4.5 ? 1.7 : 2.4, f = max(1., mi/px); ta *= f; a *= pow(1./f, 1.25)*smoothstep(1.5,4.,z); vK = vec3(g, a, aD.x); vI = vec3(-1.); vS = vec3(0.);
  if(a < .012){ gl_Position = vec4(2.,2.,2.,1.); vP = P.xz; return; }
  vec4 mvPosition;
  if(plat){ vec2 la_ = vec2(ax.y,-ax.x); P.xz += (la_*k.x+ax*k.y*al_)*ta; mvPosition = viewMatrix*vec4(P,1.); }
  else if(fi){ // le film : debout face à l'œil, couché le long de la lame quand elle court en travers de l'écran ; en miroir une fois sur deux
    float s = hz(s0*5.3) < .5 ? -1. : 1., an = 0.; if(dot(tg,tg) > .1){ vec2 d = (viewMatrix*vec4(tg,0.)).xy; float l = length(d); d = d.x < 0. ? -d : d; an = clamp(atan(d.y, max(d.x,1e-3)), -.75, .75)*smoothstep(.1,.5,l); lg_ = mix(.6,1.,l); } float c = cos(an), n = sin(an), h = ta*al_; vec2 q = vec2(k.x*ta*lg_, k.y*h+h*(v_ > 1.5 ? ${2 * PIED[2]} : ${2 * PIED[0]}))*.5; mv.xy += vec2(q.x*c-q.y*n, q.x*n+q.y*c); mv.xyz *= 1.-min(ta*.30, z*.2)/z; vU = vec2(k.x*s, k.y)*.5+.5; vec3 S = (viewMatrix*vec4(uSo,0.)).xyz; vS = vec3((S.x*c+S.y*n)*s, S.y*c-S.x*n, S.z); vI = image_(im, v_); mvPosition = mv; }
  else { vec2 d = (viewMatrix*vec4(V,0.)).xy; d = g < .5 || g > 3.5 && g < 4.5 ? normalize(d+vec2(1e-4)) : vec2(0.,1.); mv.xy += (vec2(d.y,-d.x)*k.x+d*k.y*al_)*ta*(g < .5 ? .5 : 1.); mvPosition = mv; }
  vP = P.xz; gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const fragment = `varying vec2 vU; varying vec3 vK; varying vec2 vP; flat varying vec3 vI, vS; uniform float uDo; ${BLANC}
${NUAGE}
#include <fog_pars_fragment>
void main(){
  if(vI.x > -.5){ float face; vec4 t = matiere(vI.x, vI.y, vI.z, vU, face); float a = 1.-exp(-emietter(uBr, t.a, vU, vK.z)*vK.y); if(a < .008) discard; gl_FragColor = vec4(blanc(t.rgb, face, vS, uNu, uDo)*nuage(vP), a); }
  else {
  float r = length(vU), a = vK.y, g = vK.x; vec3 c = vec3(.90,.95,.97);
  if(g < .5 || g > 3.5 && g < 4.5) a *= smoothstep(1.,.25,r);
  else if(g < 2.5) a *= smoothstep(.16,.0,abs(r-.80))+.35*smoothstep(.12,.0,abs(r-.48));
  else { float n = texture2D(uBr, vU*.09+vK.z*.31).g*.55+texture2D(uBr, vU*.25+vK.z*.53).b*.45; a *= smoothstep(1.,.45,r+(n-.5)*1.3)*smoothstep(.40,.56,n+.05); }
  if(a < .012) discard; c = mix(c, c*vec3(1.05,.88,.68), uDo*.6)*mix(vec3(1.), vec3(.13,.17,.23), uNu)*nuage(vP); gl_FragColor = vec4(c, min(1.,a)); }
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

export class Vives {
  constructor(M, sc, q, uE) {
    this.M = M; this.sc = sc; this.max = q.detail < 1 ? 1700 : 2600; this.lots = new Map(); this.att = 0; this.cle = ''; this.sons = [];
    const P = new THREE.PlaneGeometry(1, 1), g = this.g = new THREE.InstancedBufferGeometry(); g.index = P.index; g.setAttribute('position', P.attributes.position); this.D = new Float32Array(this.max * NF); const ib = this.ib = new THREE.InstancedInterleavedBuffer(this.D, NF); ib.setUsage(THREE.DynamicDrawUsage); ['aA', 'aB', 'aC', 'aD'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, 4, i * 4))); g.instanceCount = 0;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: temps, uE, uBr: uni.bruit, uNu: uni.nuit, uDo: uni.dore, uSo: uni.soleil, ...film() }, vertexShader: vertex, fragmentShader: fragment })); this.m.frustumCulled = false; this.m.renderOrder = 5; sc.add(this.m);
    this.moles = new Map(); this.quais = new Map(); this.sourdre(); this.fleuve(); this.mer(); this.falaises();
  }
  // un lot de grains autour d'un lieu ; rayon : jusqu'où il s'étend, prio : petit = gardé en dernier recours
  poser(cle, x, z, r, L, prio = 1) { if (!L?.length) { this.lots.delete(cle); } else this.lots.set(cle, { x, z, r, D: Float32Array.from(L), prio }); this.cle = '?'; }
  // près du regard seulement, et jamais plus que le tampon : on ne l'envoie que lorsque la liste change
  maj(cam, dt) {
    if ((this.att -= dt) > 0 && this.cle !== '?') return; this.att = .4; this.tarir(); const V = [], R = 78 + Math.min(70, cam.d * .75); for (const [k, l] of this.lots) { const d = Math.hypot(l.x - cam.x, l.z - cam.z) - l.r; if (d < R) V.push([d * .02 + l.prio, k, l]); } V.sort((a, b) => a[0] - b[0]); let n = 0, cle = ''; const G = []; for (const [, k, l] of V) { const m = l.D.length; if (n + m > this.D.length) continue; G.push(l); n += m; cle += k + '|'; } if (cle === this.cle) return; this.cle = cle; let o = 0; for (const l of G) { this.D.set(l.D, o); o += l.D.length; } this.ib.clearUpdateRanges?.(); this.ib.addUpdateRange?.(0, o); this.ib.needsUpdate = true; this.g.instanceCount = o / NF;
  }

  /* ----- les sources : la chute, le bassin, le ruisseau ----- */
  sourdre() {
    const W = new Onde(), B = [], M = this.M; RUS.forEach((r, n) => {
      const a = r.am + Math.PI, L = [], P = (u, h, v) => [r.x + u * C(a) + v * S(a), r.y + h, r.z - u * S(a) + v * C(a)], lat = [C(a), 0, -S(a)]; for (const [T, l0, l1, u] of CHUTES) W.voile(T.map(([h, v]) => P(u, h, v)), lat, l0, l1, -1e3);
      const pt = (u, h, v, f, ...o) => { const q = P(u, h, v); f(L, ...q, ...o); }, J = Jaillir, dx = S(a), dz = C(a); pt(0, 1.02, -4.95, J.gouttes, 24, { v: 1.4, r: .34, dx: dx * .8, dz: dz * .8, fond: r.y + .85, vie: .5, t: .07 }); pt(0, .06, -3.1, J.gouttes, 48, { v: 2.1, r: .55, dx: dx * .5, dz: dz * .5, fond: r.y, vie: .62 }); pt(0, .35, -3.0, J.brume, 10, { t: .8, r: .5, dx: dx * .25, dz: dz * .25, op: .22 }); pt(0, 1.3, -4.9, J.brume, 5, { t: .6, r: .35, op: .16 }); pt(0, .03, -2.5, J.ronds, 9, { t: 1.6, r: .7, vie: 2.4, op: .34 }); pt(0, .03, .4, J.ronds, 7, { t: .55, r: 2.2, vie: 1.6, op: .30 });
      // des bulles qui montent du fond : là où l'eau sourd
      for (const [u, v] of [[-1.1, -.6], [1.3, .2]]) pt(u, .025, v, J.ronds, 8, { t: .16, r: .28, vie: .7, op: .6 }); const [ex, ez, ey] = r.P[2]; J.gouttes(L, ex, ey + .06, ez, 6, { v: .7, r: .3, dx: S(r.av) * .8, dz: C(r.av) * .8, vie: .4, t: .065 });
      this.poser('src' + n, r.x, r.z, 9, L, 0); this.sons.push({ x: r.x, z: r.z, f: 1, r: 62, src: n }); B.push(this.lit(r, n));
    });
    for (const r of RUS_) B.push(this.lit(r));
    this.ch = W.maille(); this.sc.add(this.ch); this.ru = new THREE.Mesh(this.coudre(B), matiereRu()); this.ru.renderOrder = 2; this.sc.add(this.ru); this.rus = B; this.recaler();
  }
  // le ruban du ruisseau : cinq points en travers, posés sur le terrain tel qu'il est dessiné
  lit(r) {
    const n = (r.P.length - 1) * 2, V = [], w = i => (.62 + .30 * S(i * .31 + r.x) + .16 * S(i * .83)) * (1.35 - .55 * i / n) + .55; for (let i = 0; i <= n; i++) { const t = i / 2, k = Math.min(r.P.length - 2, t | 0), f = t - k, a = r.P[k], b = r.P[k + 1], c = r.P[Math.min(r.P.length - 1, k + 2)], z = r.P[Math.max(0, k - 1)], tx = (b[0] - z[0]) * (1 - f) + (c[0] - a[0]) * f, tz = (b[1] - z[1]) * (1 - f) + (c[1] - a[1]) * f, l = Math.hypot(tx, tz) || 1, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, W = w(i); for (let u = -3; u <= 3; u++) V.push(x + tz / l * W * u / 3, y - tx / l * W * u / 3, u / 3, i / 2, W, i / n); } return { V, n, x: r.x, z: r.z, y0: r.y };
  }
  coudre(B) { const p = [], k = [], I = [], f = []; for (const b of B) { const j = p.length / 3; for (let i = 0; i < b.V.length; i += 6) { p.push(b.V[i], 0, b.V[i + 1]); k.push(b.V[i + 2], b.V[i + 3], b.V[i + 4], b.V[i + 5]); f.push(0); } for (let i = 0; i < b.n; i++) for (let u = 0; u < 6; u++) { const o = j + i * 7 + u; I.push(o, o + 1, o + 7, o + 1, o + 8, o + 7); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(k, 4)); g.setAttribute('aF', new THREE.Float32BufferAttribute(f, 1)); g.setIndex(I); return g; }
  // le terrain a bougé (un bâtiment tout près) : la nappe et le ruisseau s'y reposent
  recaler(x, z, r = 0) {
    if (x !== undefined && !RUS.some(q => Math.hypot(q.x - x, q.z - z) < r + 46) && !RUS_.some(q => Math.hypot(q.x - x, q.z - z) < r + 56)) return; this.M.eauMares?.draper?.(); const p = this.ru.geometry.attributes.position, F = this.ru.geometry.attributes.aF; let o = 0; for (const b of this.rus) { const y = []; for (let i = 0; i <= b.n; i++) for (let u = 0; u < 7; u++, o++) { const h = this.M.dessus(p.getX(o), p.getZ(o)) + .05; p.setY(o, i < 5 ? Math.max(h, b.y0 + .012 - i * .02) : h); if (u === 3) y.push(p.getY(o)); } for (let i = 0; i <= b.n; i++) { const d = Math.max(0, (y[Math.max(0, i - 2)] - y[Math.min(b.n, i + 2)]) / 2); for (let u = 0; u < 7; u++) F.setX(o - (b.n + 1 - i) * 7 + u, Math.min(1, d * 2.6)); } } p.needsUpdate = F.needsUpdate = true; this.ru.geometry.computeBoundingSphere();
  }

  // la fontaine de pierre sur la source, ou la noria au bord du fleuve : ce qui y coule tant que l'ouvrage tient
  fontaine(b) {
    const W = new Onde(), L = [], k = 1.1, y = b.mesh.position.y, a = b.ry || 0, P = (u, h, v) => [b.x + (u * C(a) + v * S(a)) * k, y + h * k, b.z + (-u * S(a) + v * C(a)) * k], lat = [C(a), 0, -S(a)], J = Jaillir, dx = S(a), dz = C(a);
    if (!b.va) { const s = RUS.find(r => Math.hypot(r.x - b.x, r.z - b.z) < 13), h0 = 1.62; for (const x of [-1.6, 0, 1.6]) { W.filet(P(x, 2.36, -1.72), P(x, h0, -1.22), .085, -1e3); W.rond(P(x, h0 + .01, -1.24), .34, -1e3); J.gouttes(L, ...P(x, h0, -1.24), 7, { v: 1.2, r: .12, vie: .38, t: .065, fond: y + h0 * k }); }
      W.voile([P(0, 1.68, -.74), P(0, 1.60, -.62), P(0, 1.2, -.54), P(0, .80, -.50)], lat, .42 * k, .45 * k, -1e3); J.gouttes(L, ...P(0, .84, -.42), 10, { v: 1.0, r: .3, dx: dx * .8, dz: dz * .8, vie: .4, t: .07, fond: y + .8 * k });
      // du bec de la rigole jusqu'à la mare
      if (s) { const d = Math.hypot(s.x - b.x, s.z - b.z) / k, z1 = Math.max(3.9, d - 3.1 / k), yb = (s.y + .02 - y) / k; W.voile([P(0, .23, 3.50), P(0, .20, 3.62), P(0, mel(.20, yb, .4), 3.78), P(0, Math.max(yb, .03), 3.92)], lat, .46 * k, .54 * k, -1e3); if (z1 > 4.1) { const n = Math.ceil((z1 - 3.9) * 2), Q = []; for (let i = 0; i <= n; i++) { const q = P(0, 0, 3.9 + (z1 - 3.9) * i / n); q[1] = Math.max(s.y + .03, this.M.dessus(q[0], q[2]) + .07); Q.push(q); } W.voile(Q, lat, .56 * k, .75 * k, -1e3); } J.gouttes(L, ...P(0, yb + .05, 4.0), 16, { v: 1.3, r: .4, dx: dx * .7, dz: dz * .7, vie: .45, t: .08, fond: s.y }); J.brume(L, ...P(0, yb + .3, 4.0), 3, { t: .6, op: .15 }); J.ronds(L, ...P(0, yb + .03, 4.6), 5, { t: .9, r: .5, op: .35 }); } }
    else { W.voile([P(1.95, 3.60, -.95), P(1.95, 3.52, -1.10), P(1.95, 3.0, -1.24), P(1.95, 2.24, -1.32)], lat, .34 * k, .40 * k, -1e3); W.rond(P(1.95, 2.25, -1.36), .55, -1e3); J.gouttes(L, ...P(1.95, 2.26, -1.34), 12, { v: 1.4, r: .3, vie: .45, t: .08, fond: y + 2.2 * k });
      // la roue ruisselle : l'eau s'échappe des godets et retombe dans le courant
      for (let i = 0; i < 26; i++) { const t = i / 26 * TAU, h = 1.73 + S(t) * 2.3; if (h < .6) continue; J.gouttes(L, ...P(1.95 + e_(.6), h, ROUE_Z + C(t) * 2.3), 2, { v: .1, r: .1, vie: Math.sqrt(2 * (h * k + y - NIVEAU) / 8), t: .08, jeu: .25, fond: NIVEAU }); } J.gouttes(L, ...P(1.95, (NIVEAU + .05 - y) / k, ROUE_Z + .7), 22, { v: 1.5, r: .8, vie: .55, t: .10, fond: NIVEAU }); J.brume(L, ...P(1.95, (NIVEAU + .4 - y) / k, ROUE_Z + .7), 4, { t: .8, r: .6, op: .16 }); J.ronds(L, ...P(1.95, (NIVEAU + .03 - y) / k, ROUE_Z + .9), 8, { t: 1.3, r: .9, op: .4 }); }
    const m = W.maille(); this.sc.add(m); this.poser('cap' + b.x + ',' + b.z, b.x, b.z, 6, L, .5); const so = { x: b.x, z: b.z, f: b.va ? .8 : .7, r: 46 }; this.sons.push(so); (this.fo ??= []).push({ b, m, so });
  }
  // l'aqueduc : la pierre suinte sous chaque pilier, et la chute gronde dans la citerne
  // nappes : ce qui déborde dans les douves, [x, y, z, sens] de chaque côté du conduit
  aqueduc(c, L, bouts, nappes = []) {
    const G = new Map(), J = Jaillir, lot = (x, z) => { const k = Math.round(x / 34) + ',' + Math.round(z / 34); return G.get(k) || G.set(k, { L: [], x: Math.round(x / 34) * 34, z: Math.round(z / 34) * 34 }).get(k); };
    for (const s of L) { if (!s.eau) continue; const F = c.F[s.k], h0 = c.H[s.k], h1 = c.H[s.k + 1]; for (const [t, n] of [[.02, 5], [.5, 2]]) { const [x, z] = F.P(t), N = F.N(t), q = A() < .5 ? -1 : 1, X = x + N[0] * q * .80, Z = z + N[1] * q * .80, h = h0 + (h1 - h0) * t - .1, y = sol(X, Z), e = lot(X, Z).L; J.gouttes(e, X, h, Z, n, { v: .05, r: .28, vie: Math.sqrt(2 * Math.max(.5, h - y) / 8), t: .055, jeu: .10, fond: y, op: .8 }); if (n > 2) J.gouttes(e, X, y + .04, Z, 4, { v: .9, r: .16, vie: .3, t: .05, fond: y }); } }
    const S_ = []; for (const [s, k, q, g] of bouts) { if (!s.eau) continue; const F = c.F[s.k], [x, z] = F.P(k), [a, b] = g ? [g.ux, g.uz] : F.V(k), u = g || k ? 1 : -1, l = g ? g.l + .66 : 1.75, X = x + a * u * l, Z = z + b * u * l, y = g ? g.y : sol(X, Z) + .62, e = lot(X, Z).L; J.gouttes(e, X, y, Z, 34, { v: 2.0, r: .34, dx: a * u * .5, dz: b * u * .5, vie: .55, t: .08, fond: y }); J.brume(e, X, y + .3, Z, 6, { t: .8, r: .4, op: .2 }); J.ronds(e, X, y + .03, Z, 5, { t: 1.0, r: .4, op: .4 }); S_.push({ x: X, z: Z, f: .8, r: 44 }); }
    for (const [X, y, Z, a, b] of nappes) { const e = lot(X, Z).L; J.gouttes(e, X, y, Z, 26, { v: 2.0, r: .5, dx: a * .5, dz: b * .5, vie: .55, t: .085, fond: y }); J.brume(e, X, y + .3, Z, 4, { t: .8, r: .4, op: .2 }); J.ronds(e, X, y + .03, Z, 5, { t: 1.1, r: .5, op: .4 }); S_.push({ x: X, z: Z, f: .7, r: 44 }); }
    this.oter('aq' + c.id); let n = 0; for (const e of G.values()) this.poser('aq' + c.id + '_' + n++, e.x, e.z, 24, e.L, 1); for (const s of S_) { s.cle = 'aq' + c.id; this.sons.push(s); }
  }
  // ce que l'on entend d'ici : le murmure des filets d'eau, le grondement des chutes. Une source encore cachée porte plus loin, pour que l'on puisse la chercher à l'oreille
  entendre(son, vue) {
    const O = this.ecoute ??= { s: 0, c: 0, ps: 0, pc: 0, g: 0 }, [u, v, h] = son.oreille; let s = 0, c = 0, ps = 0, pc = 0, gr = 0; for (const q of this.sons) { const loin = q.src !== undefined && !vue(q.src) ? 105 : q.r, d = Math.hypot(q.x - u, q.z - v) + h * .22; if (q.gr && d < loin * 1.3) gr = Math.max(gr, Math.min(1, q.gr / 2.6) * (1 - d / loin / 1.3) ** 1.5); if (d >= loin) continue; const k = q.f * (1 - d / loin) ** 1.35, p = son.pan(q.x, q.z), g = q.src !== undefined || q.gr || q.cle?.startsWith('aq') ? Math.min(q.gr ? 1 : .30, Math.max(0, 1.25 - d / 48 / (q.gr || 1))) : 0, a = k * k * (1 - .55 * g), b = k * k * g; s += a; c += b; ps += p * a; pc += p * b; }
    O.ps = s ? ps / s : 0; O.pc = c ? pc / c : 0; O.s = Math.min(1, Math.sqrt(s)); O.c = Math.min(1, Math.sqrt(c)); O.g = gr; return O;
  }
  oter(p) { for (const k of [...this.lots.keys()]) if (k.startsWith(p + '_')) this.lots.delete(k); for (let i = this.sons.length - 1; i >= 0; i--) if (this.sons[i].cle === p) this.sons.splice(i, 1); this.cle = '?'; }
  // les fontaines des rues et la citerne : [x, y, z, force] là où chaque filet touche l'eau
  rues(P) { this.oter('fo'); const J = Jaillir, G = new Map(); for (const [x, y, z, f] of P) { const k = Math.round(x / 30) + ',' + Math.round(z / 30), e = G.get(k) || G.set(k, { L: [], x: Math.round(x / 30) * 30, z: Math.round(z / 30) * 30 }).get(k); J.gouttes(e.L, x, y + .02, z, Math.round(5 + 5 * f), { v: .9 + .5 * f, r: .07 + .06 * f, vie: .32 + .08 * f, t: .05 + .02 * f, fond: y }); if (f > .8) J.brume(e.L, x, y + .2, z, 1, { t: .45, op: .14 }); } let n = 0; for (const e of G.values()) { this.poser('fo_' + n++, e.x, e.z, 21, e.L, 1.2); } const vus = []; for (const [x, , z, f] of P) if (!vus.some(q => Math.hypot(q.x - x, q.z - z) < 7)) { const s = { x, z, f: .32 + .28 * f, r: 30, cle: 'fo' }; vus.push(s); this.sons.push(s); } }
  // un ouvrage tombé : l'eau s'arrête
  tarir() { for (let i = (this.fo?.length || 0) - 1; i >= 0; i--) { const q = this.fo[i]; if (!q.b.mort) continue; this.sc.remove(q.m); q.m.geometry.dispose(); this.poser('cap' + q.b.x + ',' + q.b.z); this.sons.splice(this.sons.indexOf(q.so), 1); this.fo.splice(i, 1); } }

  /* ----- le fleuve : l'écume qui dérive, les rochers qui éclaboussent, les gués qui blanchissent ----- */
  fleuve() {
    const J = Jaillir, y = NIVEAU + .03; for (let z = -LZ + 20; z < LZ; z += 40) { const L = [], x = coursX(z + 20); if (large(x, z + 34) > 4 || fleuve(x, z) > 30) continue; for (let i = 0; i < 30; i++) mettre(L, e_(6.2), y, z + A() * 40 - 16, 0, 0, 2.3 + A() * .7, 11 + A() * 4, 3, .20 + A() * A() * .42, 1.5 + A() * 2.2, 0, .55, 0, -99); this.poser('fl' + z, x, z + 20, 24, L, 2); }
    const T = new Map(); for (const [x, z, s] of ecueils) { if (s < .45 || large(x, z) > -4 || fleuve(x, z) > 7) continue; const k = Math.round(z / 22), e = T.get(k) || T.set(k, { L: [], x, z: k * 22 }).get(k), pe = coursP(z), l = Math.hypot(pe, 1), fx = pe / l, fz = 1 / l, X = x - fx * s * .85, Z = z - fz * s * .85; J.gouttes(e.L, X, NIVEAU + .05, Z, 8 + Math.round(s * 10), { v: 1.5 + s * .8, r: s * .55, dx: fx * .5, dz: fz * .5, vie: .62, t: .10, fond: NIVEAU, jeu: 1 }); J.ecume(e.L, X, NIVEAU, Z, 2, { t: .7 + s * 1.1, r: s * .6, op: .6, dx: fx * .6, dz: fz * .6, vie: 1.1 }); J.ecume(e.L, X + fx * s, NIVEAU, Z + fz * s, 2, { t: 1.0 + s * 1.2, r: s * .8, op: .55, dx: fx * 1.6, dz: fz * 1.6, vie: 1.4, plat: 1 }); J.brume(e.L, X, NIVEAU + .25, Z, 1, { t: .6 + s * .4, r: s * .5, op: .24, dx: fx * .7, dz: fz * .7, vie: 1.8 }); }
    for (const [k, e] of T) this.poser('ec' + k, e.x, e.z, 16, e.L, 1); GUES.forEach((g, i) => { const L = []; for (let k = 0; k < 26; k++) { const v = g.z + e_(5), u = e_(6.4), x = coursX(v) + u; J.gouttes(L, x, NIVEAU + .04, v, 2, { v: 1.1, r: .5, dx: coursP(v) * .8, dz: .9, vie: .5, t: .08, fond: NIVEAU }); J.ecume(L, x, NIVEAU, v, 1, { t: 1.0 + A() * .7, r: .5, op: .55, dx: coursP(v) * .6, dz: .7, vie: 1.2, plat: 1 }); if (k % 3 === 0) J.brume(L, x, NIVEAU + .2, v, 1, { t: .7, op: .13, dz: .8, vie: 1.8 }); } this.poser('gu' + i, g.x, g.z, 10, L, 1); this.sons.push({ x: g.x, z: g.z, f: .55, r: 40 }); });
    this.gorge();
    { const L = []; for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const v = PONT.z + s * 3 + e_(2), x = coursX(v) + e_(5); J.gouttes(L, x, NIVEAU + .05, v, 3, { v: 1.2, r: .5, dz: .8, vie: .5, fond: NIVEAU }); J.ecume(L, x, NIVEAU, v, 1, { t: 1.3, r: .4, op: .6, dz: .8, plat: 1 }); } this.poser('pont', PONT.x, PONT.z, 9, L, 2); }
  }
  // la grande cascade au fond de la gorge : des paquets d'eau qui sautent des rochers, et la brume qui monte du bassin
  gorge() {
    const c = this.M.cascade; if (!c) return; const J = Jaillir, y = NIVEAU + .05, L = [], B = [], [[px, pz, w, dx, dz], ...petites] = c.pieds, at = (u, v) => [px + dz * u + dx * v, pz - dx * u + dz * v];
    for (let k = 0; k < 24; k++) { const [x, z] = at(e_(w), A() * 1.6); J.gouttes(L, x, y, z, 5, { v: 3.6, r: .8, dx: dx * 1.4, dz: dz * 1.4, vie: .95, t: .17, fond: NIVEAU, jeu: 1.3 }); } for (const [x, h, z, f] of c.jets) J.gouttes(L, x, h + .15, z, 3, { v: 2.6, r: .5, dx: dx * 1.8, dz: dz * 1.8, vie: .8, t: .13, fond: NIVEAU, jeu: 1.2, op: .8 * f });
    for (let k = 0; k < 18; k++) { const [x, z] = at(e_(w * 1.05), A() * 2.4); J.ecume(L, x, NIVEAU, z, 1, { t: 3.4, r: .8, op: 1, dx: dx * 1.6, dz: dz * 1.6, vie: 1.5 }); } for (const [x, z] of petites) J.ecume(L, x, NIVEAU, z, 2, { t: 1.8, r: .4, op: .9 }); for (const [x, z] of petites) J.gouttes(L, x, y, z, 14, { v: 2.0, r: .5, vie: .6, t: .11, fond: NIVEAU }); for (let k = 0; k < 9; k++) J.ronds(L, ...((q => [q[0], y, q[1]])(at(e_(w), 3 + A() * 6))), 1, { t: 2.2, r: 1.2, vie: 2.6, op: .34 }); this.poser('gorge', px, pz, 60, L, 1);
    for (let k = 0; k < 13; k++) { const [x, z] = at(e_(w * .9), .5 + A() * 5); J.brume(B, x, y + .8 + A() * 2, z, 1, { v: 1.1, r: 1.5, dx: dx * 1.5, dz: dz * 1.5, vie: 5.5, t: 4.6, op: .52, jeu: .6 }); } for (let k = 0; k < 7; k++) { const [x, z] = at(e_(w * .6), 1); J.brume(B, x, 11 + A() * 5, z, 1, { v: .5, r: 1.5, dx: dx * .9, dz: dz * .9, vie: 6, t: 4.4, op: .32, jeu: .5 }); } this.poser('gorgeB', px, pz, 70, B, .8);
    for (let z = -LZ - 22; z < -LZ + 4; z += 26) { const E = []; for (let i = 0; i < 26; i++) mettre(E, e_(5.4), y, z + A() * 26 - 13, 0, 0, 2.6 + A() * .8, 9 + A() * 4, 3, .22 + A() * A() * .5, 1.5 + A() * 2.2, 0, .6, 0, -99); this.poser('flg' + z, coursX(z), z, 40, E, 2); }
    this.sons.push({ x: px, z: pz, f: 1.25, r: 170, gr: 2.7 });
  }
  // au pied des cascades des falaises : la gerbe, la brume, les ronds ; et les éclats sur chaque marche
  falaises() {
    const J = Jaillir; (this.M.cascades || []).forEach(({ c, h, y, w, jets, pied: [x, z], dx, dz }, n) => { const L = [], f = Math.min(1.4, h / 20), at = (u, v) => [x + dz * u + dx * v, z - dx * u + dz * v];
      for (let k = 0, m = Math.round(6 + w * 2.5); k < m; k++) { const [a, b] = at(e_(w), A() * 1.0); J.gouttes(L, a, y + .05, b, 4, { v: 2.2 + f, r: .5, dx: dx * .9, dz: dz * .9, vie: .55 + .25 * f, t: .10, fond: y, jeu: 1.1 }); J.ecume(L, a, y, b, 1, { t: 1.5 + .7 * f, r: .5, op: .95, dx: dx * .9, dz: dz * .9, vie: 1.25 }); if (!c.k) J.ecume(L, a + dx * .8, y, b + dz * .8, 2, { t: 2.0, r: 1.0, op: .9, dx: dx * 1.5 + e_(.8), dz: dz * 1.5 + e_(.8), vie: 1.9 }); }
      for (const [a, q, b, k] of jets.slice(0, 9)) { J.gouttes(L, a, q + .1, b, 3, { v: 1.8, r: .35, dx: dx * 1.3, dz: dz * 1.3, vie: .7, t: .09, fond: y, jeu: 1.1, op: .8 * k }); J.ecume(L, a, q - .1, b, 1, { t: 1.2, r: .25, op: .7 * k, dx: dx * .8, dz: dz * .8, vie: 1.0 }); }
      for (let k = 0; k < 4; k++) { const [a, b] = at(e_(w * .8), .3 + A() * 1.6); J.brume(L, a, y + .5 + A() * 1.2, b, 1, { v: .7, r: .8, dx: dx * .7, dz: dz * .7, vie: 4.2, t: 2.2 + f, op: .30, jeu: .5 }); } for (let k = 0; k < 6; k++) { const [a, b] = at(e_(w), 1 + A() * 2.2); J.ronds(L, a, y + .03, b, 1, { t: 1.5, r: .7, vie: 2.2, op: .32 }); }
      this.poser('fal' + n, x, z, 12, L, .7); this.sons.push({ x, z, f: .75 + .35 * f, r: 74 + h * 2, gr: 1.2 + f }); });
  }
  // les ports du jeu : chacun n'est annoncé qu'une fois
  ports_(j, dt) { if ((this.pT = (this.pT || 0) - dt) > 0) return; this.pT = 1; const V = this.pV ??= new Map(), L = new Set(); for (const b of j.batis) if (b.genre === 'port' && b.pret && !b.mort) { L.add(b); if (!V.has(b)) { V.set(b, b); this.port(b, true); } } for (const [id, b] of V) if (!L.has(id)) { V.delete(id); this.port(b, false); } }
  /* ----- la mer : les embruns au bord de chaque lame ----- */
  mer() {
    const B = []; if (!ILE) for (let x = -LX + 6; x < LX - 6; x += .62) B.push([x, cote(x), 0, 1]); else for (let i = 0; i < 1500; i++) { const a = i / 1500 * TAU, u = S(a), v = C(a); let d = 150; while (d < 420 && large(u * d, v * d) < 0) d += 1; const x = u * d, z = v * d, e = 2, nx = large(x + e, z) - large(x - e, z), nz = large(x, z + e) - large(x, z - e), l = Math.hypot(nx, nz) || 1; if (d < 419) B.push([x, z, nx / l, nz / l]); }
    const T = new Map(); for (const [x, z, nx, nz] of B) { const k = Math.round(x / 26) + ',' + Math.round(z / 26), e = T.get(k) || T.set(k, { L: [], x: Math.round(x / 26) * 26, z: Math.round(z / 26) * 26 }).get(k); let sec = 0; while (sec < 14 && sol(x + nx * sec, z + nz * sec) > 0) sec += .5; // sec : où le sable passe sous la mer ; la frange va et vient autour (bas)
      for (let k = 0; k < 2; k++) mettre(e.L, x, 0, z, nx, 1.9 + A() * 1.7, nz, .7 + A() * .5, 4, .07 + A() * A() * .10, sec + A() * 3, -7.5, .95, 0, sec); if (A() < .5) mettre(e.L, x, 0, z, nx, .7, nz, 1.7 + A() * .9, 5, 2.2 + A() * 1.5, sec + A() * 2, 0, .8, 0, sec); }
    for (const [k, e] of T) this.poser('me' + k, e.x, e.z, 16, e.L, 1.5); this.rive = []; for (const q of B) { const a = this.rive[this.rive.length - 1]; if (!a || Math.hypot(a[0] - q[0], a[1] - q[1]) > 26) this.rive.push(q); }
    // là où la houle rencontre la pierre : le pied des caps et les rochers du large
    const R = new Map(), lot = (x, z) => { const k = Math.round(x / 24) + ',' + Math.round(z / 24); return R.get(k) || R.set(k, { L: [], x: Math.round(x / 24) * 24, z: Math.round(z / 24) * 24 }).get(k); }, vus = [], M = ILE ? 440 : LZ + 20;
    for (let x = -LX + 8; x < LX - 8; x += 1.6) for (let z = ILE ? -LZ + 8 : 240; z < M && z < LZ - 4; z += 1.6) { const d = large(x, z); if (d < 1.5 || d > 90 || sol(x, z) > -.35) continue; let nx = 0, nz = 0; for (const [a, b] of [[1.9, 0], [-1.9, 0], [0, 1.9], [0, -1.9]]) if (sol(x + a, z + b) > .7) { nx -= a; nz -= b; } const l = Math.hypot(nx, nz); if (!l || vus.some(q => Math.abs(q[0] - x) < 3.2 && Math.abs(q[1] - z) < 3.2)) continue; vus.push([x, z, d]); this.cogner_(lot(x, z).L, x, z, d, nx / l, nz / l, 1); }
    for (const [k, e] of R) this.poser('cap_' + k, e.x, e.z, 18, e.L, 1.3); this.caps = vus;
    // au large, des crêtes qui se renversent
    for (let x = -LX + 30; x < LX; x += 46) for (const d of [34, 78]) { const L = [], X = x, Z = ILE ? 0 : cote(x) + d; if (ILE || Z > LZ + 90) continue; for (let i = 0; i < 15; i++) mettre(L, X, NIVEAU, Z, 0, 0, 0, 2.2 + A() * 1.2, 8, 2.0 + A() * 1.6, 23, 0, .62, 0, -99); this.poser('lg' + x + '_' + d, X, Z, 24, L, 2.2); }
  }
  // une lame qui se brise sur la pierre : deux gerbes, leurs gouttes, et la brume que le vent emporte. d : distance au rivage, qui dit à quel moment la houle passe ici ; (nx, nz) : vers le large
  cogner_(L, x, z, d, nx, nz, f = 1) { for (let i = 0; i < 2; i++) mettre(L, x + e_(1.3), NIVEAU, z + e_(1.3), nx * .5, 0, nz * .5, 1.5 + A() * .6, 7, (2.5 + A() * 1.8) * f, 0, 0, .9, 0, -99); mettre(L, x - nx * .4, NIVEAU + .5 * f, z - nz * .4, 0, .5, 0, 2.4, 7, 2.4 * f, 0, 0, .30, 0, -99); for (const i of [L.length - NF, L.length - 2 * NF, L.length - 3 * NF]) L[i + 10] = d; }
  // un port vient d'être bâti, ou n'est plus : la houle se brise sur les blocs de son môle, et clapote contre l'appontement
  port(b, la) {
    const k = 'port' + Math.round(b.x) + '_'; if (!la) { this.moles.delete(b); this.quais.delete(b); return this.oter('port' + Math.round(b.x)); } const P = (u, v) => { const c = C(b.ry), s = S(b.ry); v += 9; return [b.x + u * c + v * s, b.z - u * s + v * c]; }, G = [], H = [];
    for (let i = 0; i < 26; i++) { const c = i % 2 ? 1 : -1, [x, z] = i < 18 ? P(-19 + c * 4.3, 12 + (i >> 1) * 4.6) : P(-19 + C((i - 18) / 7 * 4.6 - .73) * 7.6, 52 + S((i - 18) / 7 * 4.6 - .73) * 7.6), [ox, oz] = P(-19, i < 18 ? 12 + (i >> 1) * 4.6 : 52), l = Math.hypot(x - ox, z - oz) || 1; this.cogner_(G, x, z, Math.max(0, large(x, z)), (x - ox) / l, (z - oz) / l, i < 18 ? .8 : 1.15); }
    for (const c of [-1, 1]) for (let i = 1; i < 6; i++) { const [x, z] = P(15.4 + c * 2.15, 5 + i * 4.1); mettre(H, x, NIVEAU, z, 0, 0, 0, 1.3, 7, .9, 0, 0, .55, 0, -99); H[H.length - NF + 10] = Math.max(0, large(x, z)); } const [x, z] = P(-19, 30), [u, v] = P(15, 15), [s, t] = P(-19, 58); this.moles.set(b, [s, t, Math.max(0, large(s, t))]); this.quais.set(b, [u, v]); this.poser(k + 'm', x, z, 32, G, 1.1); this.poser(k + 'a', u, v, 14, H, 1.6);
  }
}
// le chemin de l'eau sur l'éboulis (voir eboulis dans monde.js) : [hauteur, avancée], demi-largeurs, décalage
const CHUTES = [[[[1.93, -7.2], [1.93, -6.6], [1.88, -6.3], [1.78, -6.05], [1.62, -5.7], [1.42, -5.42], [1.18, -5.2], [1.02, -5.0], [.985, -4.5], [.97, -4.1], [.92, -3.8], [.84, -3.6], [.62, -3.46], [.30, -3.36], [-.06, -3.29]], .26, .74, 0], [[[.90, -4.1], [.86, -3.75], [.68, -3.56], [.32, -3.46], [-.05, -3.40]], .10, .20, .98], [[[1.46, -5.2], [1.32, -4.9], [.72, -4.62], [.34, -4.3], [-.04, -4.0]], .08, .17, -.98]];

let mR = null; const matiereRu = () => mR ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: temps, uNu: uni.nuit, uCi: uni.ciel, uSo: uni.soleil, uDo: uni.dore, uBr: uni.bruit, uV: { value: MAT.vagues }, uEc: { value: MAT.ecume }, uSC: { value: MAT.sol.c } }, vertexShader: `attribute vec4 aR; attribute float aF; varying vec4 vR; varying float vF; varying vec3 vW;
#include <fog_pars_vertex>
void main(){ vR = aR; vF = aF; vW = position; vec4 mvPosition = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`, fragmentShader: `precision highp sampler2DArray; varying vec4 vR; varying float vF; varying vec3 vW; uniform sampler2D uV, uEc; uniform sampler2DArray uSC; ${NUAGE}${CIEL}${DENTELLE}
#include <fog_pars_fragment>
void main(){
  float u = vR.x*vR.z, s = vR.y; vec2 p = vW.xz; vec3 b = texture2D(uBr, p*.21).rgb, b2 = texture2D(uBr, p*.67).rgb; float bord = vR.z-.46+(b.g-.5)*.62+(b2.b-.5)*.26, d = bord-abs(u), fin = smoothstep(1.,.80,vR.w+(b.r-.5)*.22), deb = smoothstep(.0,.8,s); float eau = smoothstep(-.03,.10,d-(1.-fin)*.6), gal = smoothstep(-.46,-.16,d)*mix(.5,1.,fin)*smoothstep(1.,.93,vR.w);
  vec3 lit = texture(uSC, vec3(p/3.3, 4.)).rgb, V = normalize(cameraPosition-vW); float nu = nuage(p), jo = 1.-.88*uNu;
  vec2 q = vec2(u*.42, s*.17-uT*.36); vec3 n1 = texture2D(uV, q).xyz*2.-1., n2 = texture2D(uV, vec2(u*.95+.3, s*.42-uT*.95)).xyz*2.-1.; vec3 N = normalize(vec3(n1.x*.55+n2.x*.5, 1.5, n1.y*.55+n2.y*.5)); float pr = smoothstep(0.,.45,d);
  vec3 c = lit*mix(vec3(.44,.42,.36), vec3(.30,.36,.32), pr)*(1.+n1.y*.55*eau+n2.y*.45*eau); c = mix(c, vec3(.03,.10,.10)+c*.55, eau*pr*.45); c *= jo*nu; float F = .05+.75*pow(1.-max(0.,dot(N,V)),3.6); vec3 R = reflect(-V,N); R.y = abs(R.y)+.03; vec3 re = min(ciel(normalize(R)), vec3(1.4))*.55; c = mix(c, re, F*eau);
  vec3 Hh = normalize(V+uSo); c += mix(vec3(1.,.86,.62), vec3(.10,.13,.18), uNu)*pow(max(0.,dot(N,Hh)),220.)*(2.6-2.*smoothstep(.50,.74,uSo.y)*(1.-uNu))*eau*nu; c += uNu*eau*vec3(.020,.042,.056);
  float f1 = texture2D(uBr, vec2(u*.15+vF*.2, s*.050-uT*.20)).g, f2 = texture2D(uBr, vec2(u*.45, s*.14-uT*.50)).b, kE = clamp((.07+.74*vF)*smoothstep(.34,.64,f1*.6+f2*.42)+.34*smoothstep(.20,.02,abs(d-.08))*smoothstep(.44,.66,f2), 0., .84); vec3 de = dentelle(vec2(u*.40+.13, s*.130-uT*.42), vec2(u*.66+.61, s*.215-uT*.74)); float ec = ecume(kE, de.r, smoothstep(50.,150.,distance(cameraPosition,vW))); c = mix(c, vec3(.80,.88,.91)*(.66+.34*de.g)*jo*nu, min(1.,ec)*eau*.92);
  float a = max(gal*.72, eau)*deb; if(a < .01) discard; gl_FragColor = vec4(c, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
