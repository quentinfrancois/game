// Les figures : héros, soldats, Thétis, Idaia, les nymphes. Corps, robe, chevelure et parures sont modelés d'une pièce (outils/personnages) ;
// chaque sommet dit ce qu'il est dans aTete.x : 0 parure, 1 peau, 2 étoffe teinte, 3 voile teint, 4 cheveux, 5 une pièce d'avant (casque, arme, bouclier).
// La tête garde ses propres images.
import * as THREE from '../lib/three.module.min.js';

// Les projecteurs d'une scène filmée, comme sur un plateau : une lumière douce sur les visages (de, c), une autre par derrière qui dessine les cheveux et les épaules (dos, cd). Éteints hors des scènes.
const NUL = [0, 0, 0], v3 = () => ({ value: new THREE.Vector3() });
export const PROJ = { uPde: v3(), uPc: v3(), uPdos: v3(), uPcd: v3() };
export const eclairer = l => { PROJ.uPde.value.set(...(l?.de || NUL)).normalize(); PROJ.uPc.value.set(...(l?.c || NUL)); PROJ.uPdos.value.set(...(l?.dos || NUL)).normalize(); PROJ.uPcd.value.set(...(l?.cd || NUL)); };
export const PROJ_DECL = 'uniform vec3 uPde, uPc, uPdos, uPcd;\n';
export const PROJECTEURS = metal => `if(uPc.g+uPcd.g > 0.){ vec3 nP = normalize(normal), vP = normalize(vViewPosition), aP = mat3(viewMatrix)*uPde, bP = mat3(viewMatrix)*uPdos; float kP = max(0., (dot(nP,aP)+.35)/1.35);
 totalEmissiveRadiance += diffuseColor.rgb*uPc*kP*kP${metal ? '*(1.-.65*metalnessFactor)' : ''} + uPc*.10*pow(max(dot(nP,normalize(aP+vP)),0.), 26.) + uPcd*(.10+diffuseColor.rgb)*pow(1.-max(dot(nP,vP),0.), 2.6)*max(0., dot(nP,bP)*.65+.35); }`;
export const FIGURE = `if(vTete.z < .3){ int kC = int(vTete.x*8.+.5); vec3 q = c; gRu = ma.g; gMe = ma.b;
 if(kC == 1){ q = c*uTon*uHale*uTete.y/vec3(.431,.184,.078); gE += q*vec3(.050,.018,.008); }
 else if(kC == 4){ if(diffuseColor.a < .38) discard; q = mix(uChA, uChB, clamp(c.g*1.15, 0., 1.))*uTete.y; gRu = .46; gMe = 0.; }
 else if(kC > 1){ q = mix(c*(1.+.5*ma.b), c*1.2*pow(eq, vec3(1.7)), ma.r); gE += q*.035*ma.r; }
 else q = c*(1.+.5*ma.b);
 gE += uLune*(q*.11+vec3(.006,.010,.018)); diffuseColor.rgb = q; }`; // la nuit, les filles de l'eau gardent une lueur : on les voit venir
// le vent dans la robe (6) et dans les cheveux (7) : plus on descend, plus l'étoffe est libre ; en courant, tout part vers l'arrière
export const VENT_FIGURE = `{ int kF = int(aVie.w+.5); if(kF > 5){ float s = aVie.x/127., ph = iAnim.w*40., el = fract(iVar.w); vec2 vt = ventDe()*nappe(iPos.xz); float ar = smoothstep(.10,-.16,pR.z);
 if(kF == 6){ vec2 r = pR.xz+vec2(0.,.03), d = r/max(length(r), .05), q = s*vec2(.018*sin(uT*1.6+pR.y*4.+pR.z*7.+ph)+.008*sin(uT*3.3+pR.x*17.+ph)+vt.x*.13, .018*cos(uT*1.35+pR.y*3.6+pR.x*8.+ph)+min(vt.y, .2)*.13-el*mix(.05,.40,ar)); float re = dot(q, d); if(re < 0.) q -= d*re*.9; pR.xz += q; }
 else { float o = uT*1.9+pR.y*9.+ph; pR.x += s*(.011*sin(o+pR.x*12.)+vt.x*.12); pR.z += s*(.010*sin(o*.8+pR.x*7.)-.006+min(vt.y, .05)*.10-el*.16); } } }`;

// les hommes : peau au teint du visage, étoffe teinte par l'armée (rouge de l'image de matière), métal à la couleur de la troupe
export const HOMME = `int kC = int(vTete.x*8.+.5); float gr = hs(has+3.);
 if(kC == 1){ gPe = 1.; float to = hs(has+7.); x = c*uTonK*mix(vec3(1.06), vec3(.78,.71,.66), to*to); }
 else { x = mix(c*mix(.92+.10*gr, 1., ma.b), c*uMt*mix(1., uSty.x, .6), ma.b); x = mix(x, c*1.18*eq*uSty.y*(.90+.16*gr), ma.r); gSt = 1.; gRs = ma.g; gMs = ma.b; gM = ma.b; if(!gl_FrontFacing) x *= .45; }
 if(uStat > .5){ float l = clamp(dot(c, vec3(.3,.5,.2))*2.2, .55, 1.2); gPe = 0.; gSt = 1.; x = (uStat < 1.5 ? vec3(.66,.61,.53) : uStat < 2.5 ? mix(vec3(.62,.36,.12), vec3(.155,.325,.26), .45) : vec3(.84,.70,.48))*l; gRs = uStat < 1.5 ? .55 : .36; gMs = uStat < 1.5 ? 0. : uStat < 2.5 ? .9 : .35; }
 if((mien || chef) && ma.r > .5) gMi = 1.; else if(chef) gMi = .6;`;
// un type = une tenue partagée (corps, cuirasse, tunique) suivie de ses pièces à lui ; les soldats prennent le corps plus léger
export function vetir(lire, n, T) {
  const N = lire(T.tenue + '_p').length / 4;
  return k => { const i = k[1] === 'i', a = lire(T.tenue + (T.s && k === '_i0' ? '_is' : k)), b = lire(n + k), r = new a.constructor(a.length + b.length); r.set(a); if (i) for (let q = 0; q < b.length; q++) r[a.length + q] = b[q] + N; else r.set(b, a.length); return r; };
}
