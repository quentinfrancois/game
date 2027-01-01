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
// Les cheveux : chaque carte (uv.x : numéro et travers ; uv.y : de la racine à la pointe) porte une quinzaine de fils qui s'affinent et finissent chacun à sa hauteur. De loin, les fils se fondent en une seule teinte
export const FILS = (x, y, sorte) => `float cF = ${x}*64., nF = floor(cF), xF = clamp((cF-nF-.02)/.96, 0., 1.), vF = ${y}, sF = ${sorte}, aF = sF > 1.5 ? 6. : 14., oF = uTete.z*6.2832, bF = oF > 0. ? smoothstep(.10, .34, vF) : 0., pnF = vF*oF+nF*1.7; xF = (xF-.5-.19*bF*sin(pnF))/(1.-.36*bF)+.5; if(xF < 0. || xF > 1.) discard; float lF = fwidth(xF), eF = 1.-smoothstep(.40, .95, lF*aF);
 float yF = xF*aF+.30*sin(vF*11.+nF*2.7)+.16*sin(vF*27.+nF), kF = clamp(floor(yF), 0., aF-1.), rF = fract(yF)-.5; vec2 hF = fract(sin(vec2(kF*12.9898+nF*78.233, kF*39.346+nF*11.135)+1.3)*vec2(43758.5453, 24634.6345));
 if(vF < .035*hF.y) discard; float fF = sF > 1.5 ? .55+.45*hF.x : sF > .5 ? .74+.26*hF.x : .82+.18*hF.x, pF = clamp((fF-vF)/.17, 0., 1.); if(sF > 1.5) pF *= .62; if(sF > .5) pF *= .55+.45*smoothstep(.0, .10, min(xF, 1.-xF)+hF.y*.06);
 if(mix(pF-.30, pF*1.36-abs(rF)*2., eF) < 0.) discard;
 float gF = floor(xF*aF*5.), mF = fract(sin(gF*7.13+nF*3.77)*9631.7)-.5, toF = clamp(.34+(hF.y-.5)*.62*mix(.5, 1., eF)+mF*.34*(1.-smoothstep(.35, .9, lF*aF*5.))+.20*smoothstep(.15, .9, vF), 0., 1.); gFil = vec4(1., rF*eF, hF.y-.5+mF*.5, .0105*bF*oF*cos(pnF));`;
// la lumière court sur les cheveux en travers des fils, comme sur la soie : la normale se tourne dans le plan du fil
export const LUSTRE = x => `if(gFil.x > .5){ vec3 nL = normalize(vNormal)*(gl_FrontFacing ? 1. : -1.), pL = -vViewPosition, vL = normalize(vViewPosition), dX = dFdx(pL), dY = dFdy(pL); float uX = dFdx(${x}), uY = dFdy(${x}); vec3 tL = dX*uY-dY*uX; float lL = length(tL);
 if(lL > 1e-9){ tL /= lL; if(tL.y > 0.) tL = -tL; tL = normalize(tL-nL*dot(tL, nL)); tL = normalize(tL+cross(tL, nL)*gFil.w+nL*gFil.z*.34); vec3 sL = cross(tL, nL); nL = normalize(nL+sL*gFil.y*.85);
 #if NUM_DIR_LIGHTS > 0
  vec3 hL = normalize(directionalLights[0].direction+vL), kL = hL-tL*dot(hL, tL); float fL = length(kL); if(fL > .05) nL = normalize(mix(nL, kL/fL, .30*smoothstep(-.10, .55, dot(nL, directionalLights[0].direction))));
 #endif
 } normal = nL; }`;
export const FIGURE = `if(vTete.z < .3){ int kC = int(vTete.x*8.+.5); vec3 q = c; gRu = ma.g; gMe = ma.b;
 // l'encolure : une courbe douce bordée d'un galon d'or, la même sur la robe et sur le chiton peint dessous
 float eX = abs(vRepos.x), eY = (vRepos.z > -.005 ? 1.404+4.8*eX*eX : 1.40)-vRepos.y, ga = (1.-smoothstep(.0120, .0135, eY))*step(.0, eY)*step(-.005, vRepos.z)*step(eX, .098)*step(.85, vTete.y + (kC == 2 ? 1. : 0.));
 if(kC == 1 && (vTete.y > .5 && vTete.y < .85 ? vRepos.y < 1.305 : vTete.y > .5 && length(vec2(eX-.195, vRepos.y-1.445)) > .112 && eY > 0.)){ q = .60*pow(eq, vec3(1.7)); gRu = .88; gMe = 0.; gF9 = .10; gE += q*.03; } // sous la robe, un chiton de la même étoffe : rien de la peau ne se voit par l'emmanchure
 else if(kC == 1){ q = mix(c/vec3(.431,.184,.078), vec3(1.), .5)*uTon*uHale*uTete.y*.95; gRu = .52; gMe = 0.; gF9 = .45; gE += q*vec3(.085,.030,.014); }
 else if(kC == 4){ ${FILS('vMapUv.x', 'vMapUv.y', 'vTete.w*3.')} q = mix(uChA, uChB, toF)*uTete.y*vTete.y*(gl_FrontFacing ? 1. : .55); gRu = .60+.12*hF.x; gMe = 0.; gF9 = .5; gE += q*.10; }
 else if(kC > 1){ float te = ma.r; if(kC == 2){ if(eY < 0. && vRepos.z > .0 && eX < .098) discard; c = min(c, vec3(.60)); float ha = smoothstep(.15, .19, vRepos.y); te = mix(te, 1., ha); gMe = mix(gMe, 0., ha); gRu = mix(gRu, .88, ha); } gF9 = .10; c *= mix(.60, 1., vTete.y); q = mix(c*(1.+.5*ma.b), c*1.2*pow(eq, vec3(1.7)), te); gE += q*.035*te; }
 else { q = c*(1.+.5*ma.b); gE += q*.10*ma.b; }
 if(ga > 0. && (kC == 2 || kC == 1)){ float u_ = abs(fract(vRepos.x*64.)-.5)*2., t_ = abs(eY/.0126-.5)*2., fo_ = fwidth(vRepos.x)*128.+.06, o_ = max(smoothstep(.62, .72, t_), 1.-smoothstep(.80-fo_, .80+fo_, u_+t_*1.1)); q = mix(q, mix(q*.55, vec3(.66,.43,.15), o_), ga); gRu = mix(gRu, .48, ga*o_); gMe = mix(gMe, .45, ga*o_); gE += q*ga*.08; } // deux fils d'or et un rang de losanges
 gE += uLune*(kC == 1 && q.b < q.r ? q*.16 : q*.11+vec3(.006,.010,.018)); diffuseColor.rgb = q; }`; // la nuit, les filles de l'eau gardent une lueur : on les voit venir
// Une mèche garde sa longueur : elle se couche dans le vent et monte d'autant, par vagues qui courent de la nuque à la pointe ; elle glisse le long du cou sans y entrer
export const MECHE = `{ float s = aVie.x/127., ph = iAnim.w*40., el = fract(iVar.w), na = nappe(iPos.xz); vec2 n = pR.xz+vec2(0.,.03); n /= max(length(n), .05); float l = aVie.z*(.60/127.), h = aVie.y/127.; vec2 w = ventDe()*(.16+.62*na)*(iSou.x == 0. ? .22 : 1.); w.y -= el*1.5; if(iSou.x != 0.) w += iSou.zw*1.1; float F = length(w); vec2 d = w/max(F, .001), c = vec2(-d.y, d.x); float o = uT*(1.7+1.5*min(F, 1.5))+ph-l*8.+dot(pR.xz, vec2(7.,5.));
  float t = s*min(F*(.80+.38*sin(o*.63+h*.9)+.16*sin(o*1.9+h*2.4))+.07*sin(o*.9+h*1.6), 1.15); vec2 q = d*l*sin(t)+c*l*s*((.07+.15*min(F, 1.3))*sin(o*1.15+h*2.1)+.05*sin(o*2.3-l*9.+h*3.)); float re = dot(q, n); if(re < 0.) q -= n*re*.97; if(h > 0.){ float cx = pR.x < 0. ? -1. : 1.; q.x = (cx*max(cx*(pR.x+q.x), min(abs(pR.x), .055))-pR.x)*smoothstep(.012, .050, abs(pR.x)); } /* h > 0 : une mèche de devant reste de son côté, rien ne barre la gorge */ pR.xz += q; pR.y += l*(1.-cos(t))*.9; }`;
// Le vent dans la robe (6) et dans les cheveux (7). iSou, le balancier de la ceinture, donne les pas, les arrêts et les virages ; en courant, tout part vers l'arrière.
// La robe se gonfle du côté où le vent s'en va, et des plis y voyagent de bas en haut ; du côté d'où il vient, elle ne rentre pas dans les jambes.
export const VENT_FIGURE = (relief = true) => `{ int kF = int(aVie.w+.5); if(kF > 5){ float s = aVie.x/127., ph = iAnim.w*40., el = fract(iVar.w), na = nappe(iPos.xz); vec2 n = pR.xz+vec2(0.,.03); float R = max(length(n), .05); n /= R;
 if(kF == 6 && s > .004){ vec2 w = ventDe()*(.15+.80*na); w.y -= el*1.7; float F = min(length(w), 1.5); vec2 d = w/max(F, .001); float an = atan(n.x, n.y), c = dot(n, d), sous = smoothstep(-.45, .95, c), o = uT*(1.9+1.5*F)+ph, y = pR.y;
  float a1 = an*3.+y*5.-o, a2 = an*5.-y*7.5-o*1.37+1., a3 = an*9.+y*12.-o*1.9, A = s*(.0055+.021*F*mix(.35, 1., sous)), B = s*F*(.20+.06*sin(o*.62-y*3.)+.03*sin(o*1.7+y*6.))*sous*sous;
  vec2 q = n*(A*(sin(a1)+.6*sin(a2)+.35*sin(a3))+B)+d*(s*F*.07)+(iSou.x != 0. ? iSou.zw*(s*.62) : vec2(0.)); float re = dot(q, n); if(re < 0.) q -= n*re*.92; pR.xz += q; pR.y += s*(.05*F*sous+.5*dot(q, q));
  ${relief ? 'float co = dot(nR.xz, n) < 0. ? -1. : 1.; nR.xz -= vec2(n.y, -n.x)*(co*A*(3.*cos(a1)+3.*cos(a2)+3.15*cos(a3))/R); nR.y -= co*(A*(5.*cos(a1)-4.5*cos(a2)+4.2*cos(a3))-B*1.3); nR = normalize(nR);' : ''} }
 else if(kF == 7)${MECHE} } }`;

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
