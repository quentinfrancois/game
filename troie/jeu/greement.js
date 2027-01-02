// Le gréement des navires : toutes les voiles du port en un seul dessin, les rames d'un seul dessin par genre de coque, et les sillages.
// Les voiles prennent le vent du jeu (vent.js) et portent le fanion de la cité (fanion.js) ; repliées, elles se retroussent sous la vergue par leurs cargues, comme sur les vases.
import * as THREE from '../lib/three.module.min.js';
import { temps } from './troupes.js';
import { MAT, uni, DENTELLE } from './nature.js';
import { ombrer } from './ombres.js';
import { texEcu, couleursFanion } from './fanion.js';

const PI = Math.PI, TAU = PI * 2, dyn = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };

/* ---------- les voiles ---------- */
const MAXV = 24;
// fin : la toile de près ; sinon la même en quelques plis, pour le lointain
function formeVoile(fin = true) {
  const VX = fin ? 16 : 6, VY = fin ? 11 : 4;
  const P = [], K = [], I = []; for (let j = 0; j <= VY; j++) for (let i = 0; i <= VX; i++) { P.push(i / VX - .5, j / VY, 0); K.push(0); } for (let j = 0; j < VY; j++) for (let i = 0; i < VX; i++) { const a = j * (VX + 1) + i, b = a + VX + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const tube = (k, n, s) => { const o = P.length / 3; for (let i = 0; i <= n; i++) for (let a = 0; a <= s; a++) { P.push(i / n - .5, Math.sin(a / s * TAU), Math.cos(a / s * TAU)); K.push(k); } for (let i = 0; i < n; i++) for (let a = 0; a < s; a++) { const p = o + i * (s + 1) + a; I.push(p, p + 1, p + s + 1, p + 1, p + s + 2, p + s + 1); } }; fin ? (tube(1, 8, 7), tube(2, 8, 6)) : tube(1, 2, 3);
  if (fin) for (const e of [-1, 1]) for (const f of [-1, 1]) { const o = P.length / 3; for (let i = 0; i <= 1; i++) for (let a = 0; a <= 3; a++) { P.push(e * (i + 1), Math.sin(a / 3 * TAU), Math.cos(a / 3 * TAU) * f); K.push(f > 0 ? 3 : 4); } for (let a = 0; a < 3; a++) { const p = o + a; I.push(p, p + 1, p + 4, p + 1, p + 5, p + 4); } } // balancines (3) et écoutes (4)
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(.577), 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}
const LIRE_V = `attribute float aK; attribute vec4 iP, iQ, iV, iW; uniform float uT; varying vec2 vS; varying vec2 vR; flat varying vec3 vY;
vec3 vTour(vec3 p){ return p+2.*cross(iQ.xyz, cross(iQ.xyz,p)+iQ.w*p); }
// la toile : u de -.5 à .5, v de la vergue (0) au bas (1). iV : large, haut, gonflée, repliée
vec3 vToile(vec2 q){ float u = q.x, v = q.y, w = iV.x, h = iV.y, b = iV.z, f = iV.w, ph = iW.z, c = 1.-4.*u*u; float H = h*(1.-.80*f)*(1.-.10*abs(b)*v*c+.16*f*(1.-f)*4.*abs(sin(u*18.85)));
 float cr = pow(max(c,0.),.62)*sin(3.1416*min(1.,v*.78+.07)), on = sin(uT*2.3+u*5.+v*3.1+ph)*.55+sin(uT*3.7-u*8.+v*5.+ph*2.)*.3; vec3 p = vec3(u*w*(1.-.05*v*abs(b)), -v*H, (b*w*.235*cr+on*.016*w*v*(1.1-abs(b)*.6))*(1.-.75*f)+.10);
 float a = v*6.2832, r = (.020*w+.10)*(.62+.38*abs(sin(u*25.13))); vec3 k = vec3(u*w, -r*(1.-cos(a))-.12, r*sin(a)*.95); return mix(p, k, smoothstep(.72,1.,f)); }
vec3 vPos(vec2 q){ float w = iV.x, h = iV.y, f = iV.w, e = .075+.0075*w; if(aK < .5) return vToile(q);
 if(aK < 1.5) return vec3(position.x*w*1.10, position.yz*e*(1.-.55*abs(position.x)*2.)+vec2(.04+.018*w*(4.*position.x*position.x),0.));
 if(aK < 2.5){ vec3 b = vToile(vec2(0.,1.)); return vec3(position.x*w*1.02, position.yz*e*.72*iW.w*(1.-.4*abs(position.x)*2.)+b.yz+vec2(-.12-.02*w*(1.-4.*position.x*position.x),-.03*w)); }
 float s = sign(position.x), t = abs(position.x)-1.; if(aK < 3.5) return vec3(s*w*.54*t, 0., 0.)+vec3(0., (1.-t)*.105*w+position.y*.028, position.z*.028);
 vec3 b = vToile(vec2(s*.5,1.)); return mix(b, vec3(s*w*.26, -h*1.18, -h*.85), t*(1.-smoothstep(.5,.8,f)))+vec3(0.,position.yz*.030); }
vec3 vBras(vec3 p){ float a = iW.y, s = sin(a), c = cos(a); return vTour(vec3(p.x*c+p.z*s, p.y, p.z*c-p.x*s)); }`;
const NORM_V = `vec3 objectNormal; { if(aK < .5){ vec2 q = position.xy; vec2 e = vec2(.02,.03); vec3 a = vToile(q+vec2(e.x,0.))-vToile(q-vec2(e.x,0.)), b = vToile(q+vec2(0.,e.y))-vToile(q-vec2(0.,e.y)); objectNormal = vBras(normalize(cross(b,a)+1e-6)); } else objectNormal = vBras(normalize(vec3(.001, position.yz))); }`;
const POSE_V = 'vec3 transformed = vBras(vPos(position.xy))+iP.xyz; vS = position.xy; vR = iV.xy; vY = vec3(iW.x, aK, iP.w);';
const PEINT_V = `varying vec2 vS; varying vec2 vR; flat varying vec3 vY; uniform sampler2D uE, uBr; uniform vec3 uK[6]; uniform vec3 uLin;
vec3 toileDe(vec2 dx, vec2 dy){ float st = vY.x; bool nous = vY.z > .5; vec3 f = nous ? uK[0] : uK[3], s = nous ? uK[1] : uK[4], t = nous ? uK[2] : uK[5], lin = uLin; float u = vS.x+.5, v = vS.y, px = abs(dx.x)+abs(dy.x), py = abs(dx.y)+abs(dy.y); vec2 m = vS*vR;
 vec3 c; if(st < .5) c = mix(f, lin, smoothstep(-px,px, abs(abs(vS.x)-.335)-.072)); else if(st < 1.5){ float k = abs(fract(u*4.5+.25)-.5)*2.; c = mix(lin, f, smoothstep(.5-px*9., .5+px*9., k)); } else if(st < 2.5) c = f; else c = mix(f, lin, smoothstep(-py,py, abs(v-.52)-.17));
 // le galon : il suit les quatre bords
 { float b = min(min(u,1.-u)*vR.x, min(v,1.-v)*vR.y), p = px*vR.x; vec3 g = st < 1.5 ? f : t; if(st < 1.5){ c = mix(c, g, smoothstep(.24+p,.24-p,b)); } else { c = mix(c, t, smoothstep(.10+p,.10-p,abs(b-.42))); c = mix(c, t, smoothstep(.035+p,.035-p,abs(b-.66))); c = mix(c, s, smoothstep(.20+p,.20-p,b)); } }
 // l'emblème de la cité, dans son disque
 if(nous && st != 3.){ float R = min(vR.x,vR.y)*(st < .5 ? .36 : st < 1.5 ? .30 : .385); vec2 d = (m-vec2(0., vR.y*(st < .5 ? .47 : .48)))/R; float l = length(d), e = (px*vR.x+py*vR.y)/R; if(l < 1.1){ vec3 i = textureGrad(uE, d*.5+.5, dx*vR/R*.5, dy*vR/R*.5).rgb; c = mix(i, c, smoothstep(.965-e,.965+e,l)); if(st > 1.5) c = mix(c, t, 0.); } }
 if(!nous && st != 3.){ vec2 d = m-vec2(0.,vR.y*.48); float R = min(vR.x,vR.y)*.30, l = length(d), p = px*vR.x+.02; c = mix(c, t*.9, smoothstep(p,-p,abs(l-R)-.10)); c = mix(c, t*.9, smoothstep(p,-p, max(abs(d.x)*.86+abs(d.y)*.5, abs(d.y))-R*.52)); }
 // les laizes cousues, les bandes de cuir, le fil du lin, l'usure du sel
 float la = abs(fract(u*floor(vR.x*.62+.5))-.5)*2., q = abs(fract(v*5.)-.5)*2.; c *= 1.-.17*smoothstep(1.-px*vR.x*3.-.05,1.,la); c *= 1.-.13*smoothstep(1.-py*14.-.035,1.,q); vec3 b1 = texture2D(uBr, m*.085+vY.x*.3).rgb, b2 = texture2D(uBr, m*.37).rgb; c *= .80+.25*b1.g+.15*b2.r; c = mix(c, c*vec3(.80,.74,.62), smoothstep(.66,1.,v)*b1.b*.8); return c; }`;
function matiereVoile() {
  const U = { uT: temps, uE: { value: null }, uBr: uni.bruit, uLin: { value: new THREE.Color('#d9c8a0') }, uK: { value: [couleursFanion.fond, couleursFanion.second, couleursFanion.trait, new THREE.Color('#4a1410'), new THREE.Color('#1c1512'), new THREE.Color('#c9b48a')] } };
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .88 }), decl = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LIRE_V).replace('#include <begin_vertex>', POSE_V); };
  m.onBeforeCompile = s => { decl(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', NORM_V); ombrer(s, null, true); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PEINT_V)
    .replace('#include <map_fragment>', '{ vec2 a_ = dFdx(vS), b_ = dFdy(vS); diffuseColor.rgb = vY.y < .5 ? toileDe(a_, b_) : vY.y < 2.5 ? vec3(.235,.135,.070)*(.7+.6*texture2D(uBr, vec2(vS.x*3., vS.y*.2)).g) : vec3(.40,.31,.18); }')
    .replaceAll('RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); if(vY.y < .5) reflectedLight.directDiffuse += directLight.color*BRDF_Lambert( material.diffuseColor*(.30+material.diffuseColor) )*max(0., dot(-geometryNormal, directLight.direction))*.80;'); }; m.customProgramCacheKey = () => 'voiles-nefs';
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = decl; d.customProgramCacheKey = () => 'ombre-voiles-nefs'; U.uE.value = texEcu(); return [m, d];
}
export class Voiles {
  constructor(sc, max = MAXV, fin = true) { this.max = max; const g = this.g = formeVoile(fin); this.A = ['iP', 'iQ', 'iV', 'iW'].map(k => { const a = dyn(max, 4); g.setAttribute(k, a); return a; }); g.instanceCount = 0; const [m, d] = matiereVoile(), q = this.mesh = new THREE.Mesh(g, m); q.customDepthMaterial = d; q.castShadow = q.receiveShadow = fin; q.frustumCulled = false; q.userData.mobile = true; sc.add(q); this.n = 0; }
  vider() { this.n = 0; }
  // p : le milieu de la vergue ; q : comment penche le navire ; brasse : l'angle de la vergue ; b : gonflée, f : repliée
  mettre(p, q, w, h, b, f, style, nous, brasse, ph, bome) { const i = this.n; if (i >= this.max) return; this.n++; const [P, Q, V, W] = this.A; P.setXYZW(i, p.x, p.y, p.z, nous ? 1 : 0); Q.setXYZW(i, q.x, q.y, q.z, q.w); V.setXYZW(i, w, h, b, f); W.setXYZW(i, style, brasse, ph, bome ? 1 : 0); }
  envoyer() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const a of this.A) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } }
}

/* ---------- les rames ---------- */
const MATR = { m: null };
function matiereRames() {
  if (MATR.m) return MATR.m; const m = MATR.m = new THREE.MeshLambertMaterial({ vertexColors: true });
  // aP : le tolet ; aO : le bord, la longueur, le retard, le rang. iR : où en est le coup de rame, son ampleur, la part de virage, rames rentrées (0) ou dehors (1)
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 aP; attribute vec4 aO; attribute vec4 iR; vec3 rTour(vec3 p){ float ph = iR.x-aO.z, am = iR.y*(1.+aO.x*iR.z), dehors = iR.w, L = aO.y, eau = asin(min(.95,(aP.y+.42)/L)), th = mix(-1.36, .44*cos(ph)*am-.06, dehors), el = mix(asin(min(.9,(aP.y-.5)/L)), eau-.20*max(0.,-sin(ph*sign(am+.001)))*min(1.,abs(am))-.10*(1.-min(1.,abs(am)*3.)), dehors);
 float c = cos(th), s = sin(th), e = cos(el), f = sin(el); return vec3(aO.x*(p.x*c*e+p.y*c*f-p.z*s), -p.x*f+p.y*e, p.x*s*e+p.y*s*f+p.z*c); }`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = rTour(normal);').replace('#include <begin_vertex>', 'vec3 transformed = rTour(position)+aP;'); }; m.customProgramCacheKey = () => 'rames'; return m;
}
function formeRames(L) {
  const P = [], N = [], C_ = [], A = [], O = [], I = [], bois = [.50, .33, .18], pale = [.06, .20, .40]; L.forEach(([x, y, z, l, r], k) => { for (const c of [1, -1]) {
    const som = (p, n, col) => { P.push(...p); N.push(...n); C_.push(...col); A.push(c * x, y, z); O.push(c, l, .10 * Math.sin(k * 2.4) + r * .16, r); return P.length / 3 - 1; }, gros = l > 8 ? 1.7 : 1, e = .068 * gros, n = 5;
    for (const [a, b, r0, r1] of [[-l * .10, l * .76, e, e * .8]]) { const o = P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n * TAU, q = [Math.cos(t), Math.sin(t)]; som([a, q[0] * r0, q[1] * r0], [0, q[0], q[1]], bois); som([b, q[0] * r1, q[1] * r1], [0, q[0], q[1]], bois); } for (let i = 0; i < n; i++) { const p = o + i * 2; I.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } }
    const w0 = .08 * gros, w1 = .27 * gros, h = .025 * gros, a = l * .68, b = l * .80, d = l; for (const s of [1, -1]) { const q = [[a, w0], [b, w1], [d - .1, w1 * 1.05], [d, w1 * .6]], o = P.length / 3; for (const [u, w] of q) { const col = u > b - .01 && u < d - .12 ? bois : pale; som([u, -w, s * h], [0, 0, s], u < b ? bois : col); som([u, w, s * h], [0, 0, s], u < b ? bois : col); } for (let i = 0; i < 3; i++) { const p = o + i * 2; I.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); } }
  } });
  const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', P, 3); f('normal', N, 3); f('color', C_, 3); f('aP', A, 3); f('aO', O, 4); g.setIndex(I); return g;
}
export class Rames {
  constructor(sc, L, max) { const g = formeRames(L); this.R = dyn(max, 4); g.setAttribute('iR', this.R); const m = matiereRames(); m.side = THREE.DoubleSide; const q = this.mesh = new THREE.InstancedMesh(g, m, max); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; q.castShadow = false; q.receiveShadow = true; q.userData.mobile = true; q.count = 0; sc.add(q); this.n = 0; this.max = max; }
  mettre(mat, ph, am, vi, dehors) { const i = this.n; if (i >= this.max) return; this.n++; this.mesh.setMatrixAt(i, mat); this.R.setXYZW(i, ph, am, vi, dehors); }
  envoyer() { const q = this.mesh; q.count = this.n; q.visible = this.n > 0; if (this.n) { q.instanceMatrix.needsUpdate = true; this.R.needsUpdate = true; } this.n = 0; }
}

/* ---------- les sillages : deux moustaches qui s'ouvrent à l'étrave, un chemin blanc derrière, et un liseré d'écume autour de la coque ---------- */
export class Sillages {
  constructor(sc, max = 16) {
    const g = this.g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1, 6, 24); g.index = P.index; g.setAttribute('position', P.attributes.position); this.max = max; this.A = dyn(max, 4); this.B = dyn(max, 4); g.setAttribute('iA', this.A); g.setAttribute('iB', this.B); g.instanceCount = 0; this.n = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: temps, uBr: uni.bruit, uEc: { value: MAT.ecume }, uNu: uni.nuit },
      // iA : x, z, cap, vitesse (0 à 1) ; iB : demi-longueur, demi-largeur, virage, chemin fait
      vertexShader: `attribute vec4 iA, iB; varying vec2 vU; varying vec4 vI; varying float vD;
#include <fog_pars_vertex>
void main(){ float L = iB.x, l = iB.y; float y = mix(-4.2*L, 1.25*L, position.y+.5), x = position.x*2.*(l*2.2+max(0.,L-y)*.34); vU = vec2(x,y); vI = vec4(L,l,iA.w,0.); vD = iB.w; float d = max(0.,-y-L*.3); vec2 q = vec2(x+iB.z*d*d/L*.30, y), c = vec2(sin(iA.z),cos(iA.z)); vec4 mvPosition = modelViewMatrix*vec4(iA.x+q.x*c.y+q.y*c.x, .17, iA.y-q.x*c.x+q.y*c.y, 1.); gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`, fragmentShader: `varying vec2 vU; varying vec4 vI; varying float vD; uniform sampler2D uBr, uEc; uniform float uT, uNu;
#include <fog_pars_fragment>
${DENTELLE}
// r : la part de l'eau couverte d'écume. L'écume reste où elle est née pendant que le navire avance (q : l'eau, pas la coque), et se troue en vieillissant
void main(){ float L = vI.x, l = vI.y, v = vI.z, y = vU.y; vec2 q = vec2(vU.x, y+vD); float n = texture2D(uBr, q*.055).g*.5+texture2D(uBr, q*.17+vec2(0.,uT*.03)).b*.5-.5, x = abs(vU.x)+n*(.5+.06*max(0.,L-y));
 float t = clamp(y/L,-1.,1.), w = l*pow(max(0.,1.-pow(abs(t),2.7)),.6), dq = abs(y) > L ? length(vec2(x, abs(y)-L)) : x-w; // distance à la coque
 float bord = smoothstep(1.3+v*2.4,.0,dq)*smoothstep(-.9,.0,dq)*(.36+.62*v)*(.72+.28*sin(uT*1.6+y*.5+n*12.));
 float av = L*1.02-y, ou = .7+av*.235, de = ou-x, fu = smoothstep(3.3*L,.25*L,av)*step(0.,av), mo = smoothstep(-.30-av*.010,.10,de)*exp(-max(0.,de)/(.55+av*.055))*fu, mo2 = smoothstep(-.22,.08,de-ou*.34-.4)*exp(-max(0.,de-ou*.34-.4)/(.45+av*.035))*smoothstep(1.9*L,.2*L,av)*step(0.,av);
 float ar = -y-L*.86, tr = smoothstep(l*1.05+ar*.06,l*.35,x)*exp(-max(0.,ar)/(1.25*L))*smoothstep(3.3*L,2.2*L,ar)*step(0.,ar);
 float r = max(bord, max(max(mo*1.05, mo2*.72)*smoothstep(.06,.5,v), tr*smoothstep(.04,.45,v)*.95)); r = min(1., r*(1.+n*.9)); r *= smoothstep(-4.2*L,-3.2*L,y); if(r < .03) discard;
 vec3 ti = dentelle(q*.105, q.yx*.29+.3); float px = length(fwidth(q)), a = ecume(r, ti.r, smoothstep(.05,.45,px)); if(a < .01) discard; gl_FragColor = vec4(vec3(.84,.91,.94)*mix(1., .70+.50*ti.b+.12*ti.g, smoothstep(.30,.05,px))*(1.-.86*uNu), min(1.,a)*.92);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
    const q = this.mesh = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 3; sc.add(q);
  }
  mettre(x, z, cap, v, L, l, vi, ch) { const i = this.n; if (i >= this.max) return; this.n++; this.A.setXYZW(i, x, z, cap, v); this.B.setXYZW(i, L, l, vi, ch); }
  envoyer() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) this.A.needsUpdate = this.B.needsUpdate = true; this.n = 0; }
}
