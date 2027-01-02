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
export const FILS = (x, y, sorte) => `float cF = ${x}*64., nF = floor(cF), xF = clamp((cF-nF-.02)/.96, 0., 1.), vF = ${y}, sF = ${sorte}, aF = sF > 1.5 ? 6. : 14., oF = uTete.z*6.2832, bF = oF > 0. ? smoothstep(.10, .34, vF) : 0., pnF = vF*oF+nF*1.7; xF = (xF-.5-.19*bF*sin(pnF))/(1.-.36*bF)+.5; if(xF < 0. || xF > 1.) discard; float lF = fwidth(xF), eF = 1.-smoothstep(.20, .62, lF*aF);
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
// Le bord du vêtement : positif, l'étoffe couvre ; négatif, la peau se voit. Un décolleté en V jusqu'au haut de la taille, des bretelles fines, le dos nu, et une fente qui laisse voir la jambe gauche.
// La même courbe coupe la robe, peint l'étoffe sous la robe et pose le galon d'or
export const ENCOLURE = `float gFen = 9., gLe = 0., leP_ = 0.; uniform float uLev;
float grain(vec2 p, float n){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec4 x = mod(vec4(i.x, i.x+1., i.x, i.x+1.), n)*12.9898+vec4(i.y, i.y, i.y+1., i.y+1.)*78.233; x = fract(sin(x)*43758.5453); return mix(mix(x.x, x.y, f.x), mix(x.z, x.w, f.x), f.y); }
 float encolure(vec3 p){ float x = abs(p.x), d = smoothstep(.020, -.020, p.z), y = mix(1.322+.66*x+4.2*x*x, 1.150+24.*x*x, d), e = (y-p.y)/sqrt(1.+pow(mix(.66+8.4*x, 48.*x, d), 2.)); e = max(e, x-.112); e = min(e, length(vec2(x-.195, p.y-1.445))-.071); gFen = 9.; if(p.z > -.16 && p.y < .80){ float u = p.x-.018, k = 13.5, b = .80-k*u*u; gFen = (p.y-b)/sqrt(1.+4.*k*k*u*u); } return e; }
 // deux fils d'or et un rang de losanges : x, la force du galon ; y, l'or
 vec2 galon(vec3 p, float e, float f){ float g = max(1.-smoothstep(.0105, .0120, e), 1.-smoothstep(.0060, .0072, f)); if(g <= 0.) return vec2(0.); float u = abs(fract((f < e ? p.y : p.x+p.y*.6)*64.)-.5)*2., t = f < e ? abs(f/.0066-.5)*2. : abs(e/.0112-.5)*2.; return vec2(g, p.y > 1.385 && abs(p.x) > .100 ? 1. : max(smoothstep(.62, .72, t), 1.-smoothstep(.72, .88, u+t*1.1))); }
 const float HAUT = 1.345; // au-dessus, l'étoffe est tendue sur la peau elle-même : aucun pli ne peut s'y déchirer
`;
export const FIGURE = `if(vTete.z < .3){ int kC = int(vTete.x*8.+.5); vec3 q = c; gRu = ma.g; gMe = ma.b;
 if(kC == 1){ q = mix(c/vec3(.431,.184,.078), vec3(1.), .5)*uTon*uHale*uTete.y*.95; gRu = .52; gMe = 0.; gF9 = .45; gE += q*vec3(.085,.030,.014); }
 else if(kC == 4){ ${FILS('vMapUv.x', 'vMapUv.y', 'vTete.w*3.')} q = mix(uChA, uChB, toF)*uTete.y*vTete.y*(gl_FrontFacing ? 1. : .55); gRu = .68+.12*hF.x; gMe = 0.; gF9 = .28; gE += q*.10; }
 else if(kC > 1){ float hT = 0., te = ma.r, eY = uTete.w > .5 ? encolure(vRepos) : 9., fY = uTete.w > .5 ? gFen : 9.; if(kC == 2){ if(eY < 0. || fY < 0. || uTete.w > .5 && vRepos.y > HAUT) discard; c = min(c, vec3(.60)); hT = uTete.w > .5 ? smoothstep(HAUT-.05, HAUT, vRepos.y) : 0.; c = mix(c, vec3(.5), hT); float ha = smoothstep(.15, .19, vRepos.y); te = mix(te, 1., ha); gMe = mix(gMe, 0., ha); gRu = mix(gRu, .88, ha); } gF9 = .10; c *= mix(.60, 1., max(vTete.y, hT)); te = mix(te, 1., hT); gRu = mix(gRu, .88, hT); q = mix(c*(1.+.5*ma.b), c*1.2*pow(eq, vec3(1.7)), te); gE += q*.035*te;
  if(kC == 2 && gl_FrontFacing){ vec2 ga = galon(vRepos, eY, fY); q = mix(q, mix(q*.55, vec3(.66,.43,.15), ga.y), ga.x); gRu = mix(gRu, .48, ga.x*ga.y); gMe = mix(gMe, .45, ga.x*ga.y); gE += q*ga.x*.08; } }
 else { q = c*(1.+.5*ma.b); gE += q*.10*ma.b; }
 gE += uLune*(q*.11+vec3(.006,.010,.018)); diffuseColor.rgb = q; }`; // la nuit, les filles de l'eau gardent une lueur : on les voit venir
// une seule peau, du front aux orteils : même teint, même grain, même lumière (vTete.z : .36 jambe, .42 corps, .50 tête, .56 œil ; vTete.w : le creux des plis)
export const PEAU = `if(vTete.z > .3){ if(!gl_FrontFacing && vTete.z > .45 && vTete.z < .53 && vTete.y > .885) discard; /* le dedans de la bouche ne se voit que par la bouche : de loin, il perçait la joue d'un point noir */ gTe = 1.; gF9 = .5; gMe = 0.; vec3 t; float drap_ = 0.;
vec3 vO = normalize(vViewPosition);
 // l'œil : l'iris est au fond de la cornée et se décale quand on tourne autour ; fibres, collerette, cerne sombre, pupille qui s'ouvre la nuit, reflet de la lumière
 if(vTete.z > .53){ gHum = 1.; vec3 nO = normalize(vNormal), pX = dFdx(-vViewPosition), pY = dFdy(-vViewPosition); vec2 eO = (vTete.xy-.5)*6., sX = dFdx(eO), sY = dFdy(eO); float fO = length(fwidth(eO))*.7, r0 = length(eO), sg = sX.x*sY.y-sX.y*sY.x < 0. ? -1. : 1.; vec3 tO = normalize(pX*sY.y-pY*sX.y+1e-9)*sg, bO = normalize(pY*sX.x-pX*sY.x+1e-9)*sg;
  vec2 dO = vec2(dot(vO, tO), dot(vO, bO))/max(dot(vO, nO), .35), eI = eO-dO*.30*(1.-smoothstep(.55, 1.05, r0)); float rO = length(eI), aO = atan(eI.y, eI.x)/6.2832+.5, pu = mix(.345, .47, uLune), net = smoothstep(.16, .03, fO), ph = vRepos.x > 0. ? 7. : 0.;
  float f1 = grain(vec2(aO*56., rO*2.2+ph), 56.), f2 = grain(vec2(aO*132.+f1, rO*3.4+ph), 132.), f3 = grain(vec2(aO*17., rO*3.+ph+4.), 17.), fi = mix(.5, .50*f1+.50*f2, net), co = smoothstep(pu+.02, pu+.10, rO)*(1.-smoothstep(pu+.15, pu+.30, rO+.10*(f3-.5)));
  vec3 iO = uIris*(.34+1.45*fi*fi+.35*f3)*mix(1.10, .72, smoothstep(.55, .95, rO)); iO = mix(iO, iO*vec3(1.55,1.12,.62)+uIris.r*vec3(.10,.05,.012), co*.75); iO *= 1.+.55*clamp(-eI.y*.9+.15, -.35, .9)*smoothstep(1., .5, rO); iO *= 1.-.86*smoothstep(.72, .99, rO+.05*(f1-.5)); iO *= smoothstep(pu-.035-fO, pu+.035+fO, rO+.018*(f1-.5));
  // le blanc n'est pas blanc : il s'arrondit, rosit vers les coins, et la paupière y pose son ombre
  float xO = abs(vRepos.x)-uOeil.x, hO = vRepos.y-uOeil.y, ve = grain(vec2(eO.x*3.2+grain(eO*2.3, 999.)*1.6, eO.y*9.), 999.); vec3 wO = mix(vec3(.58,.545,.52), vec3(.50,.36,.32), smoothstep(1.25, 2.3, abs(eO.x))); wO = mix(wO, vec3(.47,.20,.16), smoothstep(-.0098, -.0128, xO)); wO *= 1.-vec3(.02,.13,.13)*smoothstep(.62, .80, ve)*smoothstep(1.2, 2., r0)*net; wO *= mix(1., .74, smoothstep(1.2, 2.5, r0));
  t = mix(iO, wO, smoothstep(.90-fO, 1.10+fO, r0))*mix(1., .30, smoothstep(.0002, .0060, hO+.05*abs(xO)))*mix(.80, 1., smoothstep(-.0062, -.0040, hO))*uTete.y; gRu = .07;
  // la fenêtre de lumière, sur la cornée bombée : c'est elle qui fait vivre le regard
  vec3 nC = normalize(nO+(tO*eO.x+bO*eO.y)*.20*(1.-smoothstep(.8, 1.15, r0))), rC = reflect(-vO, nC), lC = uPc.g > 0. ? normalize(mat3(viewMatrix)*uPde+vec3(0.,.25,.9)) : normalize(vec3(-.34,.62,.72)); float re = smoothstep(.945, .966, dot(rC, lC))+.16*smoothstep(.80, .99, dot(rC, normalize(vec3(-lC.x, -lC.y*.8, lC.z)))); gE += vec3(1.,.96,.90)*re*mix(.62, .26, uLune)*(1.-smoothstep(1.5, 2.2, r0)); }
 else { t = (vTete.z < .45 ? textureLod(uTPeau, vTete.xy, 0.) : texture2D(uTPeau, vTete.xy)).rgb*uTete.y; /* le corps lit sa teinte dans une petite palette : floutée, elle prendrait la couleur d'à côté */ float tG = t.g/max(t.r, .001)*uTon.r/uTon.g, leP = vTete.z > .45 && vRepos.z > .03 && vTete.y < .885 ? smoothstep(.72, .60, tG) : 0.; t *= mix(vec3(1.), vec3(.44,.25,.20), vTete.w); gRu = .50;
  #ifndef LOIN
  if(vTete.z > .45){ vec3 cO = vec3(vRepos.x < 0. ? -uOeil.x : uOeil.x, uOeil.yz), qO = vRepos-cO; float pi = length(vec2(fwidth(vRepos.x), fwidth(vRepos.y)));
   // le bord humide de la paupière du bas, et le coin rose de l'œil
   float bo = (1.-smoothstep(.0146, .0156, length(qO)))*step(0., qO.z)*smoothstep(.0012, -.0010, qO.y); t = mix(t, vec3(.60,.33,.28)*uTete.y*.9, bo*.55); gRu = mix(gRu, .14, bo);
   // les lèvres : de fines stries en éventail, plus pleines au milieu, un peu de brillant
   if(leP > .01){ float ev = vRepos.x*(1.-3.*abs(vRepos.y-uLev)*8.), st = grain(vec2(ev*1150.+2.*grain(vRepos.xy*260., 9999.), vRepos.y*150.), 9999.)*.62+grain(vec2(ev*2300., vRepos.y*260.+5.), 9999.)*.38, n_ = smoothstep(.0011, .00025, pi); leP_ = 1.; gLe = (st-.5)*leP*n_; t *= 1.+gLe*.34; t *= mix(vec3(1.), vec3(1.10,1.14,1.12), leP*exp(-pow(vRepos.x/.011, 2.)-pow((vRepos.y-uLev+.0055)/.0035, 2.))); gRu = mix(gRu, .27-.10*gLe, leP); }
   else if(vTete.y < .885){ vec3 pP = vRepos*(vRepos.y > 0. ? 1. : 1.); float g1 = grain(vec2(atan(pP.x, pP.z+.02)*.075, pP.y)*1350., 99999.), g2 = grain(vec2(atan(pP.x, pP.z+.02)*.075, pP.y)*420.+7., 99999.); gLe = ((g1-.5)*.55*smoothstep(.0009, .0003, pi)+(g2-.5)*.42*smoothstep(.0026, .0009, pi))*.55; gRu += (g2-.5)*.20+(g1-.5)*.12*smoothstep(.0009, .0003, pi); } }
  else { float pi = length(vec2(fwidth(vRepos.x), fwidth(vRepos.y))), g2 = grain(vec2(vRepos.x+vRepos.z, vRepos.y)*420., 99999.), g3 = grain(vec2(vRepos.x+vRepos.z, vRepos.y-vRepos.z)*60., 99999.); gLe = (g2-.5)*.5*smoothstep(.0026, .0009, pi); gRu += (g2-.5)*.18; t *= 1.+vec3(.05,.07,.08)*(g3-.5); }
  #endif
  { float so = max(vTete.w, leP*smoothstep(.34, .20, t.r/max(uTon.r*uTete.y, .01))); gHum = -so*.8; gRu = mix(gRu, 1., so); gF9 = .5*(1.-so); } gE += t*vec3(.120,.050,.026)*(vTete.y < .885 || vTete.z < .45 ? 1. : .3)+uLune*t*.16; if(vTete.z > .45 && vTete.y > .885){ gLe = 0.; gRu = vTete.x > .41 ? .30 : .55; gF9 = .25*(1.-vTete.w); }
  // sous la robe, la peau porte la même étoffe : rien ne se devine par l'emmanchure
  if(uTete.w > .5 && vTete.z < .45 && vTete.z > .39){ float x = abs(vRepos.x), eY = encolure(vRepos), hC = step(HAUT, vRepos.y); if(eY > mix(.0060, 0., hC) && x < .165 && vRepos.y < 1.47 && (hC > .5 || length(vec2(x-.195, vRepos.y-1.445)) > .080)){ float pl = cos(atan(x-.112, 1.47-vRepos.y)*44.); t = .60*pow(eq, vec3(1.7))*(1.-.13*smoothstep(.1, 1., pl)*smoothstep(HAUT, HAUT+.022, vRepos.y)*smoothstep(.006, .022, eY)); gRu = .88; gF9 = .10; gLe = 0.; gHum = 0.; drap_ = 1.; gE = t*.035; if(hC > .5){ vec2 ga = galon(vRepos, eY, 9.); t = mix(t, mix(t*.55, vec3(.66,.43,.15), ga.y), ga.x); gRu = mix(gRu, .48, ga.x*ga.y); gMe = .45*ga.x*ga.y; gE += t*ga.x*.08; } } }
  // les baigneuses portent un drap noué sous les bras, des seins aux hanches
  else if(uTete.w < .5 && vTete.z < .45 && vTete.z > .34){ float x = abs(vRepos.x), eY = min(1.382-.9*x*x-vRepos.y, vRepos.y-.72); if(eY > 0. && x < .165+.5*max(0., 1.25-vRepos.y)){ float pl = cos(vRepos.x*210.+vRepos.y*9.); t = .60*pow(eq, vec3(1.7))*(1.-.14*smoothstep(.1, 1., pl)); gRu = .55; gF9 = .10; gLe = 0.; gHum = 0.; drap_ = 1.; gE = t*.035; vec2 ga = galon(vec3(0., vRepos.y, x), eY, 9.); t = mix(t, vec3(.66,.43,.15), ga.x*step(eY, .012)*.9); } } }
 if(!gl_FrontFacing && vTete.z > .45 && dot(normalize(vNormal), normalize(vViewPosition)) < -.25) t *= .05; if(drap_ > .5) gE += uLune*(t*.11+vec3(.006,.010,.018)); diffuseColor.rgb = t*mix(1., .78, uLune*(1.-drap_)); }`; // sur le corps, une facette minuscule peut être retournée : elle garde la couleur de ses voisines
// la peau garde la courbe du corps, sans image de relief ; ce qui tourne le dos à l'œil (le bord des lèvres, le creux d'un pli) ne prend pas le soleil qui vient de derrière
export const RELIEF_PEAU = `if(gTe > .5){ normal = normalize(vNormal); if(!gl_FrontFacing && vTete.z > .45 && dot(normal, normalize(vViewPosition)) < -.25) normal = -normal; /* une facette minuscule, vue par la tranche, n'est pas un envers : elle faisait un point noir sur la joue */  if(gLe != 0.){ vec3 pX = dFdx(-vViewPosition), pY = dFdy(-vViewPosition), a = cross(pY, normal), b = cross(normal, pX); float de = dot(pX, a), h = gLe*(leP_ > .5 ? .00085 : .00030)*1.9*smoothstep(.12, .55, dot(normal, normalize(vViewPosition))); normal = normalize(abs(de)*normal-sign(de)*(dFdx(h)*a+dFdy(h)*b)); } diffuseColor.rgb *= mix(.05, 1., smoothstep(-.30, .02, dot(normal, normalize(vViewPosition)))); } else if(vTete.x > .2 && vTete.x < .42 && vTete.z < .3){ vec3 vE = normalize(vViewPosition); float d0 = dot(normalize(vNormal), vE); if((gl_FrontFacing ? d0 > -.35 : d0 > .15) != gl_FrontFacing) normal = -normal; float nV = dot(normal, vE); if(nV < .12) normal = normalize(normal+vE*(.12-nV)); } // au bord d'un pli, l'étoffe vue par la tranche ne prend pas le soleil qui est derrière elle
`;
// Une mèche garde sa longueur : elle se couche dans le vent et monte d'autant, par vagues qui courent de la nuque à la pointe ; elle glisse le long du cou sans y entrer
export const MECHE = `{ float s = aVie.x/127., ph = iAnim.w*40., el = fract(iVar.w), na = nappe(iPos.xz); vec2 n = pR.xz+vec2(0.,.03); n /= max(length(n), .05); float l = aVie.z*(.60/127.), h = aVie.y/127.; vec2 w = ventDe()*(.11+.40*na)*(iSou.x == 0. ? .22 : 1.)*(h > 0. ? .6 : 1.); w.y -= el*1.5; if(iSou.x != 0.) w += iSou.zw*1.1; float F = length(w); vec2 d = w/max(F, .001), c = vec2(-d.y, d.x); float o = uT*(1.7+1.5*min(F, 1.5))+ph-l*8.+dot(pR.xz, vec2(7.,5.));
  float t = s*min(F*(.62+.42*sin(o*.63+h*.9)+.18*sin(o*1.9+h*2.4))+.07*sin(o*.9+h*1.6), 1.15); vec2 q = d*l*sin(t)+c*l*s*((.07+.15*min(F, 1.3))*sin(o*1.15+h*2.1)+.05*sin(o*2.3-l*9.+h*3.)); float re = dot(q, n); if(re < 0.) q -= n*re*.97; if(h > 0.){ float cx = pR.x < 0. ? -1. : 1.; q.x = (cx*max(cx*(pR.x+q.x), min(abs(pR.x), .055))-pR.x)*smoothstep(.012, .050, abs(pR.x)); } /* h > 0 : une mèche de devant reste de son côté, rien ne barre la gorge */ pR.xz += q; pR.y += l*(1.-cos(t))*.9; }`;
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
 if(kC == 1){ gPe = 1.; float to = hs(has+7.); x = mix(c, vec3(.431,.184,.078), smoothstep(1.37, 1.47, vRepos.y)*step(abs(vRepos.x), .15))*uTonK*(uTete.x < -.5 ? vec3(1.) : mix(vec3(1.06), vec3(.78,.71,.66), to*to)); } // vers le cou, le corps prend la teinte exacte de la tête
 else { x = mix(c*mix(.92+.10*gr, 1., ma.b), c*uMt*mix(1., uSty.x, .6), ma.b); x = mix(x, c*1.18*eq*uSty.y*(.90+.16*gr), ma.r); gSt = 1.; gRs = ma.g; gMs = ma.b; gM = ma.b; if(!gl_FrontFacing) x *= .45; }
 if(uStat > .5){ float l = clamp(dot(c, vec3(.3,.5,.2))*2.2, .55, 1.2); gPe = 0.; gSt = 1.; x = (uStat < 1.5 ? vec3(.66,.61,.53) : uStat < 2.5 ? mix(vec3(.62,.36,.12), vec3(.155,.325,.26), .45) : vec3(.84,.70,.48))*l; gRs = uStat < 1.5 ? .55 : .36; gMs = uStat < 1.5 ? 0. : uStat < 2.5 ? .9 : .35; }
 if((mien || chef) && ma.r > .5) gMi = 1.; else if(chef) gMi = .6;`;
// un type = une tenue partagée (corps, cuirasse, tunique) suivie de ses pièces à lui ; les soldats prennent le corps plus léger
export function vetir(lire, n, T) {
  const N = lire(T.tenue + '_p').length / 4;
  return k => { const i = k[1] === 'i', a = lire(T.tenue + (T.s && k === '_i0' ? '_is' : k)), b = lire(n + k), r = new a.constructor(a.length + b.length); r.set(a); if (i) for (let q = 0; q < b.length; q++) r[a.length + q] = b[q] + N; else r.set(b, a.length); return r; };
}
