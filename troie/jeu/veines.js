// La couleur que la falaise prend là où elle cache quelque chose : une carte du pays vue de haut, deux mètres par case.
// Rouge : le fer qui rouille et coule en traînées. Vert : les veines de quartz. Remplie par roche.js, lue par falaises.js.
import * as THREE from '../lib/three.module.min.js';
const LX = 262, LZ = 356; export const TW = LX, TH = LZ, CARTE = new Uint8Array(TW * TH * 4); // la moitié du pays, de part et d'autre du milieu
export const uFi = { value: new THREE.DataTexture(CARTE, TW, TH) }; uFi.value.magFilter = uFi.value.minFilter = THREE.LinearFilter; uFi.value.needsUpdate = true;
// les deux faces de la roche se mêlent dans les angles : sans cela, un trait de points clairs marque chaque arête
export const VEINES = `uniform sampler2D uFi;
float rouiller(float t, vec3 w, float q){ float a = texture2D(uBr, vec2(t*.050, w.y*.0045)).g, b = texture2D(uBr, vec2(t*.21+.4, w.y*.012)).b; return smoothstep(.42,.66, a*.62+b*.38+.24*(q-.5))*(.55+.75*b); }
float quartz(float t, float y, float q){ vec2 p = vec2(t,y); vec2 z = texture2D(uBr, p*.017).rg-.5, f = texture2D(uBr, p*.11).rb-.5; float l = .5+1.1*texture2D(uBr, p*.045+.3).g;
 float a = dot(p, vec2(.86,-.51))*.135+z.x*2.3+f.x*.22, b = dot(p, vec2(.50,.87))*.21+z.y*2.6+f.y*.30, ea = (.030+.075*q)*l, eb = (.012+.045*q)*l; a = abs(fract(a)-.5); b = abs(fract(b)-.5);
 return max(1.-smoothstep(ea*.55, ea, a), .85*(1.-smoothstep(eb*.5, eb, b)))*smoothstep(.36,.52, texture2D(uBr, p*.013+.7).b+.30*q); }
vec3 veiner(vec3 c, vec3 w, vec3 n){ vec2 q = texture2D(uFi, (w.xz+vec2(${LX}.,${LZ}.))/vec2(${LX * 2}.,${LZ * 2}.)).rg; if(q.x+q.y < .02) return c;
 float k = smoothstep(.38,.62, abs(n.x)/max(.001,abs(n.x)+abs(n.z))), l = dot(c, vec3(.33));
 float r = mix(rouiller(w.x, w, q.x), rouiller(w.z, w, q.x), k)*q.x; c = mix(c, vec3(.47,.150,.058)*(.46+1.05*l), clamp(r*1.35, 0., .90));
 // le quartz traverse un schiste gris-bleu, feuilleté, qui le fait ressortir en plein soleil comme à l'ombre
 float o = texture2D(uBr, vec2(w.x+w.z, w.y*1.4)*.021).r, fe = texture2D(uBr, vec2((w.x+w.z)*.035, w.y*.33+(w.x-w.z)*.05)).g, sc = smoothstep(.12,.34, q.y+.40*(o-.5)); c = mix(c, vec3(.265,.305,.355)*(.34+1.0*l)*(.62+.76*fe), sc*.93);
 float v = mix(quartz(w.x, w.y, q.y), quartz(w.z, w.y, q.y), k)*smoothstep(.06,.34,q.y); return mix(c, vec3(.94,.92,.87)*(.50+.80*sqrt(max(l,.02))), v*.95); }
`;
