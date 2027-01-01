// Les figures : Thétis, Idaia, les nymphes. Corps, robe, chevelure et parures sont modelés d'une pièce (outils/personnages) ;
// chaque sommet dit ce qu'il est dans aTete.x : 0 parure, 1 peau, 2 étoffe teinte, 3 voile teint, 4 cheveux. La tête garde ses propres images.
export const FIGURE = `if(vTete.z < .3){ int kC = int(vTete.x*8.+.5); vec3 q = c; gRu = ma.g; gMe = ma.b;
 if(kC == 1) q = c*uTon*uHale*uTete.y/vec3(.431,.184,.078);
 else if(kC == 4){ if(diffuseColor.a < .38) discard; q = mix(uChA, uChB, clamp(c.g*1.15, 0., 1.))*uTete.y; gRu = .46; gMe = 0.; }
 else if(kC > 1){ q = mix(c*(1.+.5*ma.b), c*1.2*pow(eq, vec3(1.7)), ma.r); gE += q*.035*ma.r; }
 else q = c*(1.+.5*ma.b);
 diffuseColor.rgb = q; }`;
// le vent dans la robe (6) et dans les cheveux (7) : plus on descend, plus l'étoffe est libre ; en courant, tout part vers l'arrière
export const VENT_FIGURE = `{ int kF = int(aVie.w+.5); if(kF > 5){ float s = aVie.x/127., ph = iAnim.w*40., el = fract(iVar.w); vec2 vt = ventDe()*nappe(iPos.xz); float ar = smoothstep(.10,-.16,pR.z);
 if(kF == 6){ vec2 r = pR.xz+vec2(0.,.03), d = r/max(length(r), .05), q = s*vec2(.018*sin(uT*1.6+pR.y*4.+pR.z*7.+ph)+.008*sin(uT*3.3+pR.x*17.+ph)+vt.x*.13, .018*cos(uT*1.35+pR.y*3.6+pR.x*8.+ph)+min(vt.y, .2)*.13-el*mix(.05,.40,ar)); float re = dot(q, d); if(re < 0.) q -= d*re*.9; pR.xz += q; }
 else { float o = uT*1.9+pR.y*9.+ph; pR.x += s*(.011*sin(o+pR.x*12.)+vt.x*.12); pR.z += s*(.010*sin(o*.8+pR.x*7.)-.006+min(vt.y, .05)*.10-el*.16); } } }`;
