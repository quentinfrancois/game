// La montagne de feu et l'antre de Polyphème : cratère, coulées, panache, et la grotte où dort le Cyclope.
import * as THREE from '../lib/three.module.min.js';
import { Bati, maille, trepied, amphore, PIERRE, PIERRE2, CALC2, BLANC, RONDIN, BOIS, BOISC, FEU } from './bati.js';
import { geoRoche, matRoche, uni } from './nature.js';
import { temps } from './troupes.js';
import { sol, poser, couvrir, TROIE, CRATERE } from './monde.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
const BRUIT = `float h_(vec2 p){ p = fract(p*vec2(.1031,.1197)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
float n_(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f*(3.-2.*f); return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y); }
float f_(vec2 p){ return n_(p)*.55+n_(p*2.1+7.)*.28+n_(p*4.3+3.)*.17; }`;
// la lave : une croûte sombre qui dérive, et le feu dans ses fentes
const lave = coule => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: temps }, vertexShader: 'varying vec2 vU;\n#include <fog_pars_vertex>\nvoid main(){ vU = uv; vec4 mvPosition = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
  fragmentShader: `varying vec2 vU; uniform float uT;\n#include <fog_pars_fragment>\n${BRUIT}
void main(){ ${coule ? 'vec2 q = vec2(vU.x*3.2, vU.y-uT*.55); float b = abs(vU.x*2.-1.), bord = smoothstep(1.,.55, b+.55*(f_(vec2(vU.x*2.+9., vU.y*.5))-.5)), fr = smoothstep(0.,1.4,vU.y);' : 'vec2 c = vU*2.-1.; float r = length(c); vec2 q = c*5.+.35*vec2(sin(uT*.13+c.y*4.), cos(uT*.11+c.x*4.)); float bord = smoothstep(1.,.86, r+.14*(f_(c*6.)-.5)), fr = 1.;'}
 float k = f_(q*1.1+f_(q*.7+uT*.03)*1.6), fe = smoothstep(.10,.0,abs(k-.5)), ch = smoothstep(.52,.80,f_(q*.6-uT*.05+4.)); float e = max(fe, ch*.85)*(.82+.18*sin(uT*1.7+k*9.));
 vec3 col = mix(vec3(.030,.016,.012), mix(vec3(1.5,.20,.02), vec3(2.6,1.05,.22), e*e), smoothstep(.05,.75,e)); gl_FragColor = vec4(col, bord*fr);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
// une coulée épouse la pente, du bord du cratère jusqu'au pied
function coulee(a, d0, d1, w, k) {
  const P = [], U = [], I = [], n = Math.ceil((d1 - d0) / 1.6); for (let i = 0; i <= n; i++) { const t = i / n, d = d0 + (d1 - d0) * t, b = a + .10 * S(d * .11 + k) + .06 * S(d * .27 + k * 2), l = w * (.55 + .45 * S(t * 2.6 + .4)) * (1 - .75 * Math.max(0, t - .72) / .28), X = CRATERE.x + S(b) * d, Z = CRATERE.z + C(b) * d; for (let j = 0; j <= 4; j++) { const e = (j / 4 - .5) * 2 * l, x = X + C(b) * e, z = Z - S(b) * e; P.push(x, sol(x, z) + .16, z); U.push(j / 4, t * (d1 - d0) / 5); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const o = i * 5 + j; I.push(o, o + 5, o + 1, o + 1, o + 5, o + 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
// le panache : de grosses volutes molles qui montent, s'élargissent et se défont dans le vent
function panache(sc) {
  const N = 34, g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); const D = new Float32Array(N * 4); for (let i = 0; i < N; i++) D.set([i / N, Math.random(), Math.random(), Math.random()], i * 4); g.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 4)); g.instanceCount = N;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: temps, uNu: uni.nuit, uO: { value: new THREE.Vector3(CRATERE.x, CRATERE.y - 6, CRATERE.z) } }, vertexShader: `attribute vec4 aD; uniform float uT; uniform vec3 uO; varying vec2 vU; varying float vA, vK, vG; void main(){ float t = fract(aD.x+uT/46.), k = 1.-(1.-t)*(1.-t); vU = position.xy*2.; vK = t; vG = aD.w*40.; vA = smoothstep(0.,.07,t)*smoothstep(1.,.42,t); vec3 c = uO+vec3((aD.y-.5)*10.+34.*t*t, 78.*k, (aD.z-.5)*10.+12.*t*t+3.*sin(uT*.2+aD.w*6.)); float s = mix(11., 46., k)*(.8+.4*aD.w), an = aD.w*6.28+uT*.05*(aD.y-.5); vec2 q = mat2(cos(an),sin(an),-sin(an),cos(an))*position.xy*s; vec4 v = viewMatrix*vec4(c,1.); v.xy += q; gl_Position = projectionMatrix*v; }`,
    fragmentShader: `varying vec2 vU; varying float vA, vK, vG; uniform float uT, uNu;\n${BRUIT}
void main(){ float r = length(vU); if(r > 1.) discard; float f = f_(vU*1.7+vG+uT*.03), a = smoothstep(1.,.15, r+.62*(f-.5))*vA; float l = .5+.5*dot(normalize(vec3(vU, .8)), normalize(vec3(-.6,.7,.3))); vec3 c = mix(vec3(.17,.155,.15), vec3(.66,.62,.59), l*(.55+.6*f)); c = mix(c, vec3(1.7,.46,.10), smoothstep(.16,.0,vK)*.75*(.6+f)); c *= mix(1., .20, uNu*smoothstep(.0,.16,vK)); gl_FragColor = vec4(c, a*.50);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.renderOrder = 6; sc.add(e); return e;
}

export function volcan(sc, M) {
  // ce que la ville de Troie offre ailleurs : ici, ni murs ni portes
  M.rondeT = []; M.maisons = []; M.porte = { x: 0, z: TROIE.porte[1], ouvre: 1, vers: 1, battants: [], fermee: false, basculer(o) { if (o === !this.fermee) return false; this.fermee = !o; this.vers = o ? 1 : 0; return true; } };
  const [X, Z] = TROIE.palais, y = sol(X, Z + 8), g = M.palais = new THREE.Group(), mo = matRoche(3); g.position.set(X, y, Z); M.yPalais = y;
  // la bouche de l'antre, taillée pour un géant
  for (const [u, v, w, s, t, k] of [[0, 3.6, -9.5, 16, 1.0, 1], [-13.5, 1.2, -4.5, 10.5, 1.10, 2], [13.8, 1.4, -5.0, 11, 1.02, 3], [0, 14.5, -8, 11.5, .72, 4], [-9.6, 9.4, -5.6, 6.6, 1.0, 5], [9.8, 9.6, -5.8, 6.8, .95, 6], [-19.5, -.4, 2.6, 5.2, .9, 7], [20.2, -.4, 1.4, 5.6, .9, 8], [-12.0, -.2, 4.4, 2.8, .8, 9], [12.6, -.3, 4.0, 2.6, .8, 10]]) { const m = new THREE.Mesh(geoRoche(1900 + k * 13, 3), mo); m.position.set(u, v, w); m.scale.set(s, s * t, s * .9); m.rotation.y = k * 1.7; m.castShadow = m.receiveShadow = true; g.add(m); }
  const b = new Bati(); for (let i = 0; i < 15; i++) { const t = i / 14 * Math.PI, c = i === 7 ? 1.18 : 1; b.repere(C(t) * 6.4, S(t) * 7.6 + 1.0, 5.0, 0, 0, t - Math.PI / 2).boite(0, -1.0 * c, 0, 1.75, 2.1 * c, 2.8, [.34, .31, .29], 7, .9).fin(); } for (const s of [-1, 1]) b.boite(s * 6.4, -1, 5.0, 2.2, 2.4, 2.9, [.34, .31, .29], 7, .95);
  b.quad([-5.9, -.4, 4.4], [5.9, -.4, 4.4], [5.9, 1.2, 4.4], [-5.9, 1.2, 4.4], [.010, .008, .007], 3).repere(0, 1.1, 4.2, 0, Math.PI / 2).echelle(1).fut(0, 0, 0, 6.2, 6.2, .2, [.010, .008, .007], 3, 28).fin().fin(); // le noir de la grotte
  // le foyer du Cyclope, des os rongés, sa massue contre le roc, et l'enclos des brebis
  b.fut(9.5, 0, 14.5, 1.7, .30, 2.4, FEU, 4, 9); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; b.repere(9.5 + S(t) * 2.3, -.1, 14.5 + C(t) * 2.3, t).boite(0, 0, 0, 1.1, .8, .8, PIERRE2, 3, .7).fin(); } for (let i = 0; i < 4; i++) b.repere(9.5, .2, 14.5, i * 1.57, .95).fut(0, -.4, 0, .20, .16, 2.3, RONDIN, 1, 7).fin();
  for (let i = 0; i < 26; i++) { const t = i * 2.4, r = 1.6 + (i % 6) * .8; b.repere(-8.5 + S(t) * r, .10, 13.5 + C(t) * r, t, Math.PI / 2 + .1 * S(i)).fut(0, -.8, 0, .14, .14, 1.6, BLANC, 3, 6).fut(0, .72, 0, .26, .22, .24, BLANC, 3, 7).fut(0, -.92, 0, .22, .26, .24, BLANC, 3, 7).fin(); } for (const [u, v, k] of [[-5.8, 11, 1.2], [-10.6, 15.4, 1.5], [-3.4, 15.6, 1], [5.2, 10.4, 1.1]]) b.fut(u, 0, v, .5 * k, .58 * k, .42 * k, BLANC, 3, 10).fut(u, .42 * k, v, .58 * k, .22 * k, .40 * k, BLANC, 3, 10).fut(u + .2 * k, .28 * k, v + .5 * k, .12 * k, .12 * k, .06, [.03, .025, .02], 3, 8);
  b.repere(10.8, .2, 7.2, .3, .16, -.20).fut(0, 0, 0, .55, 1.15, 9.5, RONDIN, 1, 12).fut(0, 9.4, 0, 1.15, .7, .8, BOISC, 1, 12); for (let i = 0; i < 9; i++) { const t = i * 2.1; b.repere(S(t) * 1.0, 6.2 + (i % 4) * .8, C(t) * 1.0, t, Math.PI / 2 - .3).fut(0, 0, 0, .16, .02, .7, BLANC, 3, 6).fin(); } b.fin();
  for (let i = 0; i < 17; i++) { const t = -.5 + i / 16 * 4.2, r = 8.2; if (i === 8) continue; b.repere(-23 + S(t) * r, -.4, 15 + C(t) * r, t).boite(0, 0, 0, 2.6, 1.9 + .4 * S(i * 3), 1.3, PIERRE, 7, .85).fin(); if (i % 2) b.repere(-23 + S(t) * r, 1.4, 15 + C(t) * r, t, .1 * S(i)).fut(0, 0, 0, .13, .06, 1.9, BOIS, 1, 6).fin(); }
  for (const s of [-1, 1]) trepied(b, s * 10.5, 0, 22, 2.3); for (const [u, v] of [[6.4, 8.2], [7.6, 8.8]]) amphore(b, u, 0, v, 2.4, CALC2); g.add(maille(b)); sc.add(g);
  for (const [u, v, r] of [[0, -4, 9], [-13, -2, 9.5], [13, -2, 9.5], [-19.5, 2.6, 4.6], [20, 1.6, 5], [-12, 4.4, 2.4], [12.4, 4.2, 2.6], [9.5, 14.5, 2.6], [10.8, 7.2, 1.4], [-10.5, 22, .9], [10.5, 22, .9]]) poser(X + u, Z + v, r); for (let x = -5; x <= 5; x++) for (const v of [3, 4]) poser(X + x, Z + v, .8);
  for (let i = 0; i < 17; i++) { if (i === 8) continue; const t = -.5 + i / 16 * 4.2; poser(X - 23 + S(t) * 8.2, Z + 15 + C(t) * 8.2, 1.2); } couvrir(X, Z, 17, y + 18);
  // le feu de la montagne
  const lac = new THREE.Mesh(new THREE.CircleGeometry(12.5, 40), lave(false)); lac.rotation.x = -Math.PI / 2; lac.position.set(CRATERE.x, CRATERE.y - 6.6, CRATERE.z); lac.renderOrder = 3; sc.add(lac); const mc = lave(true); for (const [a, d1, w, k] of [[.62, 78, 2.6, 1], [-1.05, 70, 2.2, 2.6], [2.2, 84, 3.0, 4.1], [-2.5, 74, 2.4, 5.3]]) { const m = new THREE.Mesh(coulee(a, 9, d1, w, k), mc); m.renderOrder = 3; sc.add(m); }
  M.panache = panache(sc); M.braseros = [-1, 1].map(s => [X + s * 10.5, sol(X + s * 10.5, Z + 22) + 3.7, Z + 22]); M.feux.push([X + 9.5, y + .9, Z + 14.5]); M.feu = [CRATERE.x, CRATERE.y, CRATERE.z]; M.temple = null;
}
