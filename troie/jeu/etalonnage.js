// L'étalonnage : la même palette sourde et chaude pour toute l'image, comme un film. Posé à la sortie de chaque matière, il ne demande aucune passe de plus.
// Les verts et les bruns se calment, les ombres se vident de leur couleur, les lumières gardent l'or du soleil ; le rouge et le bleu des deux camps restent francs.
import * as THREE from '../lib/three.module.min.js';
const C = THREE.ShaderChunk, F = 'vec3 ACESFilmicToneMapping(';
if (C.tonemapping_pars_fragment.split(F).length === 2) C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(F, 'vec3 acesBrut(') + `
vec3 ACESFilmicToneMapping( vec3 color ) { vec3 c = acesBrut(color); float L = dot(c, vec3(.2126,.7152,.0722)), h = max(c.r, max(c.g, c.b))+1e-4, ro = clamp((c.r-max(c.g,c.b)*1.9)/h*2.2, 0., 1.), bl = clamp((c.b-max(c.r,c.g)*1.15)/h, 0., 1.);
 c.r += max(0., c.g-max(c.r, c.b))*mix(.12, 1.05, smoothstep(.012, .11, L)); c = mix(vec3(L), c, mix(.72, .92, max(ro, bl*.8))*mix(.78, 1., smoothstep(0., .11, L))); c *= mix(.68, 1.17, smoothstep(.02, .42, L))*mix(vec3(1.,.985,.97), vec3(1.075,1.005,.87), smoothstep(.05,.55,L)); c *= mix(vec3(1.), vec3(.94,.875,.76), smoothstep(.34, .80, min(c.r, min(c.g, c.b)))); return clamp(c+vec3(.0046,.0038,.0030)*(1.-smoothstep(0.,.16,L)), 0., 1.); }`;
