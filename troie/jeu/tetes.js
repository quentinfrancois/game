// De vraies têtes humaines sur les corps du jeu : peau photographiée, yeux, mèches, et le même teint sur tout le corps.
// Chaque personnage reçoit une tête, une couleur de cheveux et, s'il le faut, un hâle.
import * as THREE from '../lib/three.module.min.js';
import { prendre } from './donnees.js'; import { NUQUE } from './regards.js'; import { FILS, MECHE } from './figures.js'; import { NYMPHES } from './chapitre.js';
const CH = { blond: [.24, .105, .024, .96, .66, .26, 5.], roux: [.15, .036, .010, .78, .30, .09, 4.5], chatain: [.050, .021, .009, .42, .20, .086, 4.], brun: [.018, .009, .005, .21, .105, .052, 4.], noir: [.007, .006, .006, .052, .041, .037, 4.], gris: [.10, .095, .09, .62, .60, .56, 3.4], blanc: [.30, .29, .27, .95, .92, .86, 3.2] };
// les héros de la bataille ont la tête de leur portrait : peau, barbe et chevelure en vraies couleurs (outils/portraits/tetes3d)
const HEROS = (n, cl = 1.46, poil = [1, 1, 1], hale = [1, 1, 1]) => ['H_' + n, null, hale, cl, poil];
// les femmes de la campagne aussi ; leurs cheveux, des mèches modelées avec le corps, vont d'une teinte sombre à une teinte claire ; boucles : combien d'ondulations de la racine à la pointe
const FEMME = (n, sombre, clair, boucles = 0, cl = 1.30) => ['H_' + n, [...sombre, ...clair, boucles], [1, 1, 1], cl];
export const TETES = {
  // les Achéens
  achille: HEROS('achille', 1.66, [1.62, 1.16, .66], [1.05, .97, .82]), ulysse: HEROS('ulysse'), agamemnon: HEROS('agamemnon'), menelas: HEROS('menelas', 1.46, [1.28, .98, .62]), ajax: HEROS('ajax'), diomede: HEROS('diomede'), patrocle: HEROS('patrocle'), nestor: ['m05', 'blanc'], idomenee: ['sm04', 'noir'], calchas: ['boucle', 'blanc'], helene: ['fp1', 'blond'],
  // les Troyens
  hector: HEROS('hector', 1.75), paris: HEROS('paris'), enee: HEROS('enee', 1.75), priam: ['m05', 'blanc'], cassandre: ['f08', 'noir'], penthesilee: HEROS('penthesilee'),
  // les dieux
  zeus: ['boucle', 'gris'], poseidon: ['boucle', 'brun'], athena: ['f17', 'chatain'], hera: ['mf2', 'brun'], apollon: ['m16', 'blond'], artemis: ['f09', 'chatain'], ares: ['p06', 'noir'], aphrodite: ['f15', 'blond'], hermes: ['m08', 'chatain'], hephaistos: ['barbu', 'brun'], demeter: ['sf01', 'blond'], dionysos: ['m06', 'noir'], hades: ['boucle', 'noir'],
  // le peuple
  villageois: ['sm04', 'brun'], ouvrier: ['m20', 'brun'], ancien: ['m05', 'blanc'], villageoise: ['f09', 'brun'], paysanne: ['sf02', 'brun'], matrone: ['f02', 'gris'], cocher: ['m08', 'brun'], garcon: ['gar', 'brun'], fille: ['fil', 'chatain'],
  // les soldats
  hoplite: ['p06', 'brun'], myrmidon: ['m20', 'brun'], archer: ['m02', 'brun'], cavalier: ['bm06', 'brun'], garde: ['p07', 'noir'], dardanien: ['sm01', 'noir'], archerTroyen: ['sm04', 'noir'], amazone: ['f01', 'chatain'],
  // les nymphes
baigneuse: FEMME('baigneuse', [.020, .0085, .0042], [.190, .088, .042], 4), ondine: FEMME('ondine', [.020, .0072, .0042], [.190, .066, .032], 5), naiade: FEMME('naiade', [.0095, .0062, .0052], [.088, .058, .046]), dryade: FEMME('dryade', [.0100, .0060, .0044], [.105, .062, .040], 4.5),
  oreade: FEMME('oreade', [.070, .0135, .0040], [.560, .150, .036], 5), charite: FEMME('charite', [.165, .070, .018], [.880, .500, .170], 4), robe: ['f15', 'roux'],
  thetis: FEMME('thetis', [.036, .0140, .0062], [.260, .112, .048], 3.2), idaia: FEMME('idaia', [.050, .0125, .0045], [.420, .135, .042], 8),
  // les Néréides de l'ouverture, filles de Nérée nommées par Homère (Iliade, XVIII)
  galatee: FEMME('galatee', [.170, .125, .078], [.520, .420, .300], 3.4), glauce: FEMME('glauce', [.0060, .0052, .0056], [.054, .045, .047]), cymodoce: FEMME('cymodoce', [.0100, .0076, .0066], [.070, .050, .042]), doris: FEMME('doris', [.026, .0120, .0072], [.165, .080, .046], 5), thalie: FEMME('thalie', [.060, .0150, .0060], [.330, .095, .034], 6),
  // les poètes et le devin
  homere: ['boucle', 'blanc'], hesiode: ['m05', 'gris'], tiresias: ['m03', 'blanc'],
  // d'autres visages dans les mêmes rangs, visibles de près
  'archer~1': ['p06', 'brun'], 'archer~2': ['sm04', 'noir'], 'cavalier~1': ['p06', 'chatain'], 'cavalier~2': ['m02', 'brun'], 'garde~1': ['bm06', 'noir'], 'garde~2': ['m20', 'brun'], 'dardanien~1': ['p07', 'noir'], 'dardanien~2': ['bm06', 'noir'], 'archerTroyen~1': ['bm06', 'noir'], 'archerTroyen~2': ['m20', 'brun'],
  'villageois~1': ['m13', 'brun'], 'villageois~2': ['m08', 'chatain'], 'ouvrier~1': ['sm01', 'brun'], 'ouvrier~2': ['med1', 'noir'], 'ancien~1': ['m03', 'blanc'], 'villageoise~1': ['f17', 'chatain'], 'villageoise~2': ['f01', 'blond'], 'paysanne~1': ['f11', 'noir'], 'paysanne~2': ['f08', 'brun'], 'garcon~1': ['gar2', 'noir'], 'fille~1': ['fil2', 'blond'], 'amazone~1': ['sf02', 'noir'], 'amazone~2': ['f11', 'noir'],
};
export const VISAGES = {}; for (const k in TETES) { const i = k.indexOf('~'); if (i > 0) (VISAGES[k.slice(0, i)] ??= []).push(k); }
export const DECL_TETE = `
varying vec4 vTete; uniform sampler2D uTPeau, uTRel, uTMec; uniform vec3 uTon, uHale, uChA, uChB; uniform vec4 uTete; uniform vec3 uOeil; uniform vec3 uFiA, uFiB; float gTe = 0., gHum = 0., gF9 = 1.; vec4 gFil = vec4(0.); vec3 gTL = vec3(0.);
vec3 cheveu(vec3 c){ return uTete.x > .5 ? mix(uChA, uChB, clamp(dot(c, vec3(.3,.5,.2))*uTete.z, 0., 1.)) : c; }`;
// ce qui bouge dans un visage : 1 paupières, 2 yeux, 3 bouche et joues, 4 sourcils ; chacun à son rythme, tiré de son numéro
export const VIVRE = (meches = true) => `
{ int kV = int(aVie.w + .5); if(kV > 0){ float hV = fract(sin(floor(iVar.w)*12.9898 + dot(iPos.xz, vec2(.0)) + 4.1)*43758.5453), tV = uT + hV*61.; vec3 dV = aVie.xyz*(.024/127.);
 if(kV == 1){ float per = 3.1 + hV*2.4, c = mod(tV, per), n = floor(tV/per), b = smoothstep(0., .08, c)*(1. - smoothstep(.11, .28, c)); float c2 = c - .36; if(fract(n*.61803) > .88) b = max(b, smoothstep(0., .08, c2)*(1. - smoothstep(.11, .28, c2))); float lR = floor(iReg.w + .5); b = max(b, min(lR/63., 1.)); pR.xyz += dV*mix(.24 + .05*smoothstep(.1, .8, sin(tV*.43 + hV*9.)) + clamp((lR - iReg.w)*.7, -.12, .09), .99, b); }
 else if(kV == 2){ float per = 1.7 + hV*1.3, k = floor(tV/per), f = smoothstep(0., .09, tV - k*per); vec2 a0 = fract(sin(vec2(k - 1., k + 40.)*vec2(78.23, 39.42) + hV*50.)*9871.3) - .5, a1 = fract(sin(vec2(k, k + 41.)*vec2(78.23, 39.42) + hV*50.)*9871.3) - .5; vec2 g = mix(a0, a1, f); g = g*vec2(.13, .07) + vec2(iReg.z, floor(iReg.w + .5) - iReg.w); vec3 cO = vec3(sign(pR.x)*uOeil.x, uOeil.yz), q = pR.xyz - cO; float ca = cos(g.x), sa = sin(g.x), cb = cos(g.y), sb = sin(g.y); q = vec3(ca*q.x + sa*q.z, q.y, -sa*q.x + ca*q.z); q = vec3(q.x, cb*q.y - sb*q.z, sb*q.y + cb*q.z); pR.xyz = cO + q; }
 ${meches ? 'else if(kV == 7) ' + MECHE : ''}
 else if(kV == 5){ float a = aVie.x/127., s = pR.y*14. - tV*2.1; pR.xyz += a*vec3(.0055*sin(s + pR.z*9.) + .003*sin(s*1.9 + 1.3), 0., .0065*sin(s*.8 + pR.x*11.)); }
 else if(kV == 3) pR.xyz += dV*(.16*smoothstep(.55, .95, sin(tV*.23 + hV*12.))); else pR.xyz += dV*(.65*smoothstep(.45, .95, sin(tV*.61 + hV*21.)) - .10); } }`;
// leur visage garde ses ombres et ses joues roses, mais prend exactement la teinte du corps
export const VIVRE_MECHES = `{ if(int(aVie.w + .5) == 7) ${MECHE} }`; // les nouvelles têtes des héros : seuls leurs cheveux prennent le vent ici, le reste vient de paroles.js
export const POSER_NYMPHE = p => p.replace('mix(vec3(1.06), vec3(.78,.71,.66), pow(hs(has+7.), 2.))', 'vec3(1.)').replace(': t*va,', ': uTete.x < -.5 ? t*va : uTon*uHale*mix(vec3(pow(clamp(l/dot(uTon, vec3(.3,.5,.2)), .0, 1.7), .86)), clamp(t/uTon, 0., 1.5), vec3(.34,.30,.16)),');
// de près, l'œil d'un portrait est redessiné : iris aux fibres fines, cerclé de sombre, pupille nette, blanc ombré par la paupière. Et rien ne luit entre les lèvres closes
const OEIL = `if(vTete.x < .125 && vTete.y > .705) t *= mix(vec3(.16, .07, .06), vec3(.46, .42, .37), smoothstep(.22, .50, dot(t, vec3(.3, .5, .2))));
 else { vec2 eO = (vTete.xy-vec2(CXO, CYO))/vec2(RXO, RYO); float rO = length(eO); if(rO < 3.4 && vTete.y > .86){ float aO = atan(eO.y, eO.x), fO = fwidth(rO), hO = smoothstep(-.0015, .0052, vRepos.y-uOeil.y); vec3 iO = texture2D(uTPeau, vec2(CXO+.62*RXO, CYO+.30*RYO), 1.5).rgb;
  float nO = .5+.25*sin(aO*23.+1.7*sin(aO*5.))+.25*sin(aO*41.+2.3*sin(aO*7.+1.)); iO *= (.50+.55*mix(.5, nO, smoothstep(.9, .15, fO*6.)))*mix(1.18, .80, smoothstep(.42, .85, rO)); iO = mix(iO*vec3(1.30,1.08,.72), iO, smoothstep(.36, .60, rO)); iO *= 1.-.82*smoothstep(.76, 1.0, rO); iO *= smoothstep(.34-fO, .40+fO, rO);
  vec3 bO = mix(vec3(.50,.44,.40), vec3(.34,.22,.19), smoothstep(1.5, 2.9, rO)); t = mix(iO, bO, smoothstep(.97-fO, 1.05+fO, rO))*mix(1., .42, hO)*mix(1., .80, smoothstep(1.3, 2.4, abs(eO.x))); gHum = 1.; } }`.replace(/CXO/g, '.1707').replace(/CYO/g, '.9505').replace(/RXO/g, '.0168').replace(/RYO/g, '.0153');
export const POSER = `
if(vTete.z > .3){ vec3 va = uTete.x < -.5 ? uHale : mix(vec3(1.06), vec3(.78,.71,.66), pow(hs(has+7.), 2.))*uHale;
 if(vTete.z > .8 && vTete.z < .95){ ${FILS('vTete.x', 'vTete.y', '(nF > 47. ? 2. : 1.)')} gTe = 2.; diffuseColor.a = cvF; diffuseColor.rgb = mix(uFiA, uFiB, toF)*uTete.y*vTete.w*(gl_FrontFacing ? 1. : .55); } // les mèches des héros, posées sur la masse de leurs cheveux
 else if(vTete.z > .8){ if(uTete.x < -.5 && vRepos.y < 1.585 && !gl_FrontFacing) discard; /* le revers des pointes, au ras des épaules, faisait des éclats noirs */ vec4 h = texture2D(uTMec, vTete.xy); if(h.a < .42) discard; gTe = 2.; float tH = h.g; diffuseColor.rgb = (uTete.x > .5 ? mix(uChA, uChB, tH) : uTete.x < -.5 ? h.rgb*uChA*(vTete.w > .5 ? 1. : mix(.46, 1., smoothstep(9., 24., length(vViewPosition)))) : h.rgb)*uTete.y; if(vTete.w > .5 && uTete.x < -.5) gTe = 3.; }
 else { gTe = 1.; vec3 t = texture2D(uTPeau, vTete.xy).rgb; float l = dot(t, vec3(.3,.5,.2)), k = vTete.w*(1.-smoothstep(.05,.20,l)); t = mix(vTete.y > .80 && vTete.x < .36 ? t*(uTete.x < -.5 ? mix(1.05, .58, smoothstep(.12, .45, l)) : 1.05) : t*va, cheveu(t), k); t = mix(uTon*va, t, smoothstep(uTete.w, uTete.w+.035, vRepos.y)); if(uTete.x < -.5) { gF9 = .45; if(!gl_FrontFacing && dot(normalize(vNormal), normalize(vViewPosition)) < -.25) t *= .04; t *= mix(vec3(1.), vec3(.36,.20,.17), vTete.w); gHum = -smoothstep(.45, .85, vTete.w)*step(vTete.y, .80); ${OEIL} } diffuseColor.rgb = t*uTete.y; } }`;
export const RELIEF_TETE = `
if(gTe > 1.5) normal = normalize(vNormal); 
#ifndef LOIN
else if(gTe > .5){ vec3 r = texture2D(uTRel, vTete.xy).xyz*2.-1.; r.y = -r.y; mat3 b = getTangentFrame(-vViewPosition, nonPerturbedNormal, vTete.xy); normal = normalize(b*r); }
#endif
 // ce qui tourne le dos à l'œil (le bord des lèvres, le creux d'un pli) ne doit pas prendre le soleil qui vient de derrière
 if(gTe < 1.5 && gF9 < .999){ float fN = dot(normalize(vNormal), normalize(vViewPosition)); if(!gl_FrontFacing){ if(fN < -.25) fN = -fN; else normal = normalize(vNormal); } diffuseColor.rgb *= mix(.05, 1., smoothstep(-.30, .02, fN)); }
`;
// casques, bonnets et voiles : [largeur, hauteur ajoutée, recul], mesurés sur chaque coiffe pour qu'elle emboîte la vraie tête
const COIFFES = { hoplite: { s: .91, dz: .016, n: 1 }, myrmidon: { s: .91, dz: .016, n: 1 }, archer: { s: .93 }, cavalier: { s: .92, b: .86 }, garde: { s: .90, n: 1 }, dardanien: { s: .93, n: 1 }, archerTroyen: { s: .92, n: 1 }, idomenee: { s: .94, b: 1 }, hector: { s: .93, n: 1 }, enee: { s: .95, dy: -.058, dz: -.012, n: 1 }, priam: { s: .90, n: 1 }, ares: { s: .95, dy: -.058, dz: -.012, n: 1 }, hermes: { s: .94, b: 1 }, hephaistos: { s: .94, b: 1 }, athena: { s: .95, dy: -.062, dz: -.012, n: 1 }, helene: { s: 1, voile: 1 }, hera: { s: .86, voile: 1 }, demeter: { s: .86, voile: 1 }, tiresias: { s: .90, voile: 1 } };
function coiffer(n, p, I, ote, N, ey, h) {
  const { s, dy = 0, dz = 0, voile, b: bord } = COIFFES[n], m = new Map(), id = new Int32Array(N), pa = []; for (let i = 0; i < N; i++) { const k = Math.round(p[i * 3] * 2500) * 73856093 ^ Math.round(p[i * 3 + 1] * 2500) * 19349663 ^ Math.round(p[i * 3 + 2] * 2500) * 83492791; let v = m.get(k); if (v === undefined) { v = pa.length; m.set(k, v); pa.push(v); } id[i] = v; }
  const ra = i => { while (pa[i] !== i) i = pa[i] = pa[pa[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { const a = ra(id[I[i]]); pa[ra(id[I[i + 1]])] = a; pa[ra(id[I[i + 2]])] = a; }
  const B = new Map(); for (let i = 0; i < N; i++) { if (ote[i]) continue; const k = ra(id[i]), y = p[i * 3 + 1], d = Math.hypot(p[i * 3], p[i * 3 + 2] + .02); let b = B.get(k); if (!b) B.set(k, b = [9, -9, 0, 0, 0]); if (y < b[0]) b[0] = y; if (y > b[1]) b[1] = y; b[2] += p[i * 3]; b[3] += p[i * 3 + 2]; b[4]++; if (y > ey && d > (b[5] || 0)) b[5] = d; }
  const zc = h ? -.034 : -.038, prof = Math.min(1, s * 1.09);
  for (let i = 0; i < N; i++) { if (ote[i]) continue; const b = B.get(ra(id[i])); if (b[1] < ey + (bord ? .01 : .05) || Math.abs(b[2] / b[4]) > (bord ? .24 : .10) || (b[5] || 0) > .34 || b[0] < (voile ? .3 : ey - .22)) continue; const an = voile || b[1] - b[0] >= (bord ? .095 : .075) ? 1 : bord || .945, y = p[i * 3 + 1] - ey, w = voile ? Math.max(0, Math.min(1, (y + .42) / .30)) : 1; p[i * 3] *= 1 + (s * an - 1) * w; p[i * 3 + 2] += ((p[i * 3 + 2] - .003) * (prof * an - 1) + zc - .003 + .006 + dz) * w; p[i * 3 + 1] += (dy + Math.max(0, y) * .05 + (voile || bord ? 0 : b[1] - b[0] < .075 ? .004 : b[0] > ey + .02 ? -.010 : 0)) * w; }
}
// bandeaux, lauriers et couronnes se resserrent sur les vrais cheveux
const NUS = new Set('achille ulysse menelas diomede patrocle paris penthesilee'.split(' '));
const CERCLES = new Set('nestor calchas cassandre zeus poseidon apollon artemis aphrodite demeter dionysos agamemnon hades hera amazone cocher ouvrier villageoise fille baigneuse ondine naiade dryade oreade charite galatee glauce cymodoce doris thalie'.split(' '));
function resserrer(p, ote, N, q, z, M, ey, te, sc) {
  const B = 28, cz = -.022, tt = new Float32Array(B), ce = new Float32Array(B).fill(9), ha = new Float32Array(B), nb = new Float32Array(B), sect = (x, z) => ((Math.atan2(z - cz, x) / Math.PI / 2 + 1) * B | 0) % B, L = [];
  for (let i = 0; i < N; i++) { const y = p[i * 3 + 1] - ey, d = Math.hypot(p[i * 3], p[i * 3 + 2] - cz); if (ote[i] || y < .012 || y > .20 || d > .20 || d < .05 || z(i)) continue; L.push(i); if (y < .10) { const k = sect(p[i * 3], p[i * 3 + 2]); if (d < ce[k]) ce[k] = d; ha[k] += y; nb[k]++; } }
  if (L.length < 12) return; let hm = 0, hn = 0; for (let k = 0; k < B; k++) if (nb[k]) { ha[k] /= nb[k]; hm += ha[k]; hn++; } if (!hn) return; hm /= hn; for (let k = 0; k < B; k++) if (!nb[k]) ha[k] = hm;
  for (let i = 0; i < M; i++) { if (!sc && te[i * 4 + 2] > 52000) continue; const y = q[i * 3 + 1] - ey, k = sect(q[i * 3], q[i * 3 + 2]), d = Math.hypot(q[i * 3], q[i * 3 + 2] - cz); for (const o of [-1, 0, 1]) { const m = (k + o + B) % B; if (Math.abs(y - ha[m] - .010) < .017 && d > tt[m]) tt[m] = d; } }
  const e = new Float32Array(B); for (let k = 0; k < B; k++) e[k] = ce[k] > 8 || !tt[k] ? NaN : Math.max(-.06, Math.min(.055, tt[k] - .002 - ce[k])); let m = 0, n = 0; for (const v of e) if (v === v) { m += v; n++; } if (!n) return; m /= n; for (let k = 0; k < B; k++) if (e[k] !== e[k]) e[k] = m;
  { const c = e.slice(); for (let k = 0; k < B; k++) e[k] = (c[(k + B - 1) % B] + 2 * c[k] + c[(k + 1) % B]) / 4; }
  for (const i of L) { const x = p[i * 3], zz = p[i * 3 + 2] - cz, d = Math.hypot(x, zz), u = (Math.atan2(zz, x) / Math.PI / 2 + 1) * B - .5, k = Math.floor(u), w = u - k, v = e[(k + B) % B] * (1 - w) + e[(k + 1) % B] * w, s = (d + v) / d; p[i * 3] = x * s; p[i * 3 + 2] = zz * s + cz; p[i * 3 + 1] += .010; }
}
const rien = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); rien.needsUpdate = true; const vide = new THREE.DataTexture(new Uint8Array([150, 105, 80, 255]), 1, 1); vide.needsUpdate = true; const plat = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); plat.needsUpdate = true;
// en attendant ses images, un héros a la peau et les cheveux unis
const uni = c => { const x = new THREE.DataTexture(new Uint8Array([...c.map(v => 255 * Math.pow(v, 1 / 2.2)), 255]), 1, 1); x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true; return x; };
const tl = new THREE.TextureLoader(), cache = {};
let T = null, B = null;
export async function chargerTetes(base, suivi) { [T, B] = await Promise.all([fetch(new URL('tetes.json?v=50', base)).then(r => r.json()), prendre('tetes', suivi)]); T.base = base;
  // la tête des enfants, un peu plus petite sur leurs épaules
  for (const k in T) if (T[k].rig === 'f' && T[k].p) { const q = lire(T[k].p), te = lire(T[k].t), U = 32767 / 3.2; for (let i = 0, v = 0; i < q.length; i += 3, v++) { const y = q[i + 1] / U; if (te[v * 4 + 2] > 50000 || y > 1.515) continue; const x = q[i] / U, z = q[i + 2] / U + .03, r = Math.hypot(x, z), e = r - .070; if (e <= 0) continue; const f = (.070 + e * .45) / r; q[i] = x * f * U; q[i + 2] = (z * f - .03) * U; q[i + 1] = (y - e * .55) * U; } }
  for (const [k, c] of [['gar', 1.53], ['gar2', 1.53], ['fil', 1.485], ['fil2', 1.485]]) { const q = lire(T[k].p), U = 32767 / 3.2, s = .87; for (let i = 0; i < q.length; i += 3) { const y = q[i + 1] / U, w = Math.max(0, Math.min(1, (y - c + .05) / .06)), f = 1 + (s - 1) * w; q[i] *= f; q[i + 1] = (c + (y - c) * f) * U; q[i + 2] = (-.02 + (q[i + 2] / U + .02) * f) * U; } const o = T[k].o; T[k].o = [o[0] * s, c + (o[1] - c) * s, -.02 + (o[2] + .02) * s]; }
 
  // un visage de chaque sorte tout de suite ; les autres arrivent en douceur, avant qu'on en ait besoin
  defaut.h = await charge_('m20-peau', true); defaut.f = await charge_('f17-peau', true); setTimeout(avancer, 0); }
const defaut = { h: null, f: null };
// les visages de la troupe et du peuple : tous en place avant de jouer. Envoyés au premier zoom, chacun arrêtait l'image le temps d'être décodé
const COMMUNS = new Set(Object.keys(TETES).filter(k => /^(hoplite|myrmidon|archer|cavalier|garde|dardanien|archerTroyen|amazone|cocher|villageois|ouvrier|ancien|villageoise|paysanne|matrone|garcon|fille)/.test(k)).map(k => TETES[k][0]));
const lot = k => [charge_(k + '-peau', true), charge_(k + '-relief'), ...(T[k].meches ? [charge_(k + '-meches', true)] : [])];
async function avancer() { await Promise.all([...COMMUNS].filter(k => T[k]).flatMap(lot)); for (const k of Object.keys(TETES).map(k => TETES[k][0]).filter(k => k.startsWith('H_') && T[k] && (T[k].p || NYMPHES))) await Promise.all(lot(k)); }
// les images des visages communs, et de ces personnages-là, dès qu'elles sont arrivées
export const visagesPrets = async (noms = null) => (await Promise.all((noms ? noms.filter(n => TETES[n]).map(n => TETES[n][0]) : [...COMMUNS]).filter(k => T?.[k]).flatMap(lot))).filter(Boolean);
const Ty = { Int16Array, Int8Array, Uint16Array, Uint8Array }, lire = ([o, n, c]) => new Ty[c](B, o, n);
// une image n'est demandée qu'à la première apparition du personnage
// un soldat n'est jamais vu d'assez près pour montrer plus de trente points de visage : la moitié de la taille suffit, et pèse quatre fois moins
const reduire = i => { const L = i.width >> 1, H = i.height >> 1, c = document.createElement('canvas'); c.width = L; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, L, H); const t = new THREE.DataTexture(new Uint8Array(x.getImageData(0, 0, L, H).data.buffer), L, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
const charge_ = (nom, srgb) => cache[nom] ??= new Promise(ok => tl.load(new URL('tetes/' + nom + '.webp?v=50', T.base).href, t => { if (COMMUNS.has(nom.slice(0, nom.lastIndexOf('-'))) && !nom.endsWith('-meches')) t = reduire(t.image); t.flipY = false; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, () => ok(null)));
function image(u, k, quoi, srgb) { charge_(k + '-' + quoi, srgb).then(t => { if (t) u.value = t; }); }
export const gestesDe = t => lire(t.m); // les expressions sculptées d'un héros (paroles.js)
export function teteDe(n) { return T && TETES[n] && T[TETES[n][0]] ? T[TETES[n][0]] : null; }
export function matiereTete(n) {
  const [k, ch, dore = [1, 1, 1], cl = 1.10, poil = [1, 1, 1]] = TETES[n], t = T[k], vrai = k.startsWith('H_'), hale = (vrai ? [1, 1, 1] : t.rig === 'h' ? [.80, .68, .55] : [.92, .82, .71]).map((v, i) => v * dore[i]), c = Array.isArray(ch) ? ch : CH[ch], ton = new THREE.Vector3(...t.ton), u = { uTPeau: { value: vrai ? uni(t.ton) : defaut[t.rig] || vide }, uTRel: { value: plat }, uTMec: { value: t.poil ? uni(t.poil) : rien }, uTon: { value: ton }, uHale: { value: new THREE.Vector3(...hale) }, uChA: { value: new THREE.Vector3(...(c ? c.slice(0, 3) : poil)) }, uChB: { value: new THREE.Vector3(...(c ? c.slice(3, 6) : [0, 0, 0])) }, uTete: { value: new THREE.Vector4(vrai ? -1 : c ? 1 : 0, vrai && t.rig === 'h' && t.neuve ? 1.22 : cl, c ? c[6] : t.boucles || 0, t.rig === 'h' ? 1.515 : 1.462) } };
  { let f = (t.poil || [.05, .03, .02]).map((v, i) => v * poil[i]); const g = (f[0] + f[1] + f[2]) / 3; f = f.map((v, i) => v * .76 + g * [.30, .24, .15][i]); const cB = Math.min(2.3, .25 / ((f[0] * .3 + f[1] * .5 + f[2] * .2) * u.uTete.value.y)); u.uFiA = { value: new THREE.Vector3(...f).multiplyScalar(Math.min(.50, cB * .35)) }; u.uFiB = { value: new THREE.Vector3(...f).multiplyScalar(cB) }; // des mèches blondes, pas blanches, en plein soleil
   } if (t.neuve) { u.uTete.value.y = 1.12; u.uChA.value.set(...t.poils.slice(0, 3)); u.uChB.value.set(...t.poils.slice(3, 6)); } u.uNuque = { value: new THREE.Vector3(...NUQUE[t.rig]) }; u.uOeil = { value: new THREE.Vector3(...(t.o || [.03, 1.65, .045])) }; u.montrer = () => { u.montrer = null; image(u.uTPeau, k, 'peau', true); image(u.uTRel, k, 'relief'); if (t.meches) image(u.uTMec, k, 'meches', true); }; return u;
}
// l'encolure : une courbe lisse autour du cou, ajustée sur le haut de l'étoffe de chaque tunique
export const COLS = {};
function encolure(n, p, uv, ote, N) { const n0c = n.split('~')[0];
  const B = 24, h = new Float32Array(B), C = COLS[n] = new Float32Array(7); for (let i = 0; i < N; i++) { const x = uv[i * 2] / 65535 * 2048, y = uv[i * 2 + 1] / 65535 * 2048, py = p[i * 3 + 1], px = p[i * 3], pz = p[i * 3 + 2] + .02; if (ote[i] || py < 1.24 || py > 1.575 || !(x >= 1024 && x < 1536 && y >= 512 && y < 1024 || x >= 512 && x < 1024 && y >= 1024 && y < 1536)) continue; const d = Math.hypot(px, pz); if (d > (n0c === 'paysanne' ? .26 : .20) || d < .03) continue; const k = Math.floor((Math.atan2(px, pz) / Math.PI / 2 + .5) * B) % B; if (py > h[k]) h[k] = py; }
  let v = 0; for (const a of h) if (!a) v++; if (v > 4) return; for (let k = 0; k < B; k++) if (!h[k]) h[k] = h[(k + 1) % B] || h[(k + B - 1) % B] || 1.45;
  for (let o = 0; o < 4; o++) { let a = 0, b = 0; for (let k = 0; k < B; k++) { const t = ((k + .5) / B - .5) * Math.PI * 2; a += h[k] * Math.cos(o * t); b += h[k] * Math.sin(o * t); } if (o) { C[o * 2 - 1] = a * 2 / B; C[o * 2] = b * 2 / B; } else C[0] = a / B; }
  let m = 0; for (let k = 0; k < B; k++) { const t = ((k + .5) / B - .5) * Math.PI * 2; let y = C[0]; for (let o = 1; o < 4; o++) y += C[o * 2 - 1] * Math.cos(o * t) + C[o * 2] * Math.sin(o * t); m = Math.max(m, h[k] - y); } C[0] += m * 1.0 + .010;
}
// le cou et le buste sont deux peaux qui se croisent : là où elles se touchent, elles prennent le même relief, sinon la rencontre se lit en dents de scie au soleil
function fondreCou(nT, p, cl, ote, pT, te) {
  const N = p.length / 3, A = [], lisse = (a, b, v) => { const q = Math.max(0, Math.min(1, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
  for (let i = 0; i < N; i++) { const y = p[i * 3 + 1]; if (!ote[i] && Math.abs(cl[i * 4] - 8192) < 2000 && y > 1.36 && y < 1.62 && Math.hypot(p[i * 3], p[i * 3 + 2] + .03) < .20) A.push([p[i * 3], y, p[i * 3 + 2], i, 0]); }
  for (let i = 0; i < pT.length / 3; i++) { const y = pT[i * 3 + 1]; if (te[i * 4 + 2] > 29000 && te[i * 4 + 2] < 36000 && y < 1.62) A.push([pT[i * 3], y, pT[i * 3 + 2], N + i, 1]); }
  const neuf = A.map(a => { let x = 0, y = 0, z = 0, d = 1; for (const b of A) { const q = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (b[4] !== a[4] && q < d) d = q; if (q > .006) continue; const k = Math.exp(-q / .0012), o = b[3] * 4; x += nT[o] * k; y += nT[o + 1] * k; z += nT[o + 2] * k; } const w = 1 - lisse(.022, .060, Math.sqrt(d)), o = a[3] * 4, l = Math.hypot(x, y, z) || 1; x = nT[o] / 127 * (1 - w) + x / l * w; y = nT[o + 1] / 127 * (1 - w) + y / l * w; z = nT[o + 2] / 127 * (1 - w) + z / l * w; return [x, y, z, Math.hypot(x, y, z) || 1, Math.sqrt(d)]; });
  A.forEach((a, k) => { const [x, y, z, l] = neuf[k], o = a[3] * 4; nT[o] = x / l * 127; nT[o + 1] = y / l * 127; nT[o + 2] = z / l * 127; if (!a[4]) { const r = .014 * lisse(1.47, 1.515, a[1]) * (1 - lisse(.03, .07, neuf[k][4])), i = a[3] * 3; p[i] -= x / l * r; p[i + 1] -= y / l * r; p[i + 2] -= z / l * r; } }); // et le haut du buste passe d'un cheveu sous le cou : sans cela les deux scintillent
}
// la tête d'origine s'efface, la vraie prend sa place sur la même nuque
export function poserTete(n, at, idx) {
  const n0 = n.split('~')[0], t = teteDe(n), h = t.rig === 'h', p = at.position.array, uv = at.uv.array, N = p.length / 3, ote = new Uint8Array(N), cou = h ? 1.528 : 1.480, cl = at.aTete?.array; // un corps neuf dit lui-même ce qu'il est : seules ses vieilles pièces (casque, armes) se trient encore
  for (let i = 0; i < N; i++) { if (cl && cl[i * 4] < 36000) continue; const x = uv[i * 2] / 65535 * 2048, y = uv[i * 2 + 1] / 65535 * 2048, ax = Math.abs(p[i * 3]), py = p[i * 3 + 1]; const oeil2 = x >= 1536 && x < 1664 && y >= 1920; const peau = x < 1024 && y < 1024 || x < 512 && y >= 1024 && y < 1536, yeux = x >= 1792 && y >= 1280 && y < 1536, poil = x >= 1536 && y >= 1024 && y < 1536 && !yeux || x >= 1024 && x < 1536 && y >= 1920; if (n0 === 'paysanne' && py > 1.585 && !peau) { ote[i] = 1; continue; } if (n === 'dionysos' && ax > .08 && py > 1.60 && py < 1.74 || peau && (ax < (n0 === 'garcon' || n0 === 'fille' ? .20 : .12) && py > cou + .034 || ax < .066 && py > cou + (p[i * 3 + 2] < -.06 ? .036 : 0)) || (yeux || oeil2) && py > 1.4 || poil && (py > (h ? 1.40 : 1.05) && ax < .3 || h && py > 1.18 && ax < .13 && p[i * 3 + 2] > .05)) ote[i] = 1; }
  if (!cl) encolure(n, p, uv, ote, N);
  // les pointes de l'ancien cou rentrent dans le nouveau
  for (let i = 0; i < N; i++) { const x = uv[i * 2] / 65535 * 2048, v = uv[i * 2 + 1] / 65535 * 2048, y = p[i * 3 + 1]; if (!ote[i] || y < cou - .01 || y > cou + .20 || Math.abs(p[i * 3]) > .14 || !(x < 1024 && v < 1024 || x < 512 && v >= 1024 && v < 1536)) continue; const z = p[i * 3 + 2], q = Math.max(0, Math.min(1, (z + .075) / .035)), k = 1 - .45 * q; p[i * 3] *= k; p[i * 3 + 1] = y + (Math.min(y, cou + .012) - y) * q; p[i * 3 + 2] = -.035 + (z + .035) * k; }
  // une seule couche à la fois : la cuirasse cachée d'Ulysse et la tunique sous le manteau de Pâris ne percent plus, l'égide d'Athéna passe par-dessus
  if (!cl) { const nr = at.normal.data.array; for (let i = 0; i < N; i++) { const x = uv[i * 2] / 65535 * 2048, y = uv[i * 2 + 1] / 65535 * 2048, py = p[i * 3 + 1], ax = Math.abs(p[i * 3]); if (ax > .26 || py < 1.02 || py > 1.56) continue; if (n === 'ulysse' && x >= 1408 && x < 1536 && y >= 1536 && y < 1664) ote[i] = 1; if (n === 'paris' && py > 1.12 && x >= 1024 && x < 1280 && y >= 512 && y < 768) ote[i] = 1; if (n === 'athena' && x >= 1152 && x < 1280 && y >= 1536 && y < 1664) for (let k = 0; k < 3; k++) p[i * 3 + k] += nr[i * 4 + k] / 127 * .017; } }
  const q = lire(t.p), no = lire(t.no), te = lire(t.t), j = lire(t.j), w = lire(t.w), M = t.n, joindre = (A, a, b) => { const r = new A(a.length + b.length); r.set(a); r.set(b, a.length); return r; };
  const nu = at.normal.data.array, uvT = new Uint16Array(M * 2).fill(300), pT = new Float32Array(M * 3), aT = new Uint16Array((N + M) * 4); for (let i = 0; i < M * 3; i++) pT[i] = q[i] / 32767 * 3.2; aT.set(te, N * 4); if (cl) aT.set(cl); const aV = new Int8Array((N + M) * 4); if (cl) aV.set(at.aVie.array); if (t.v) aV.set(lire(t.v), N * 4);
  const eyT = /^garcon/.test(n) ? 1.7066 : /^fille/.test(n) ? 1.6594 : h ? 1.70 : 1.6555, dome = !t.neuve && COIFFES[n0] && !COIFFES[n0].voile && !NUS.has(n0), nuque = dome && COIFFES[n0].n; if (!t.neuve && COIFFES[n0] && !NUS.has(n0)) coiffer(n0, p, idx[0], ote, N, eyT, h);
  // le portrait est tête nue : bandeau ou bonnet s'en vont
  if (NUS.has(n0)) for (let i = 0; i < N; i++) { const y = p[i * 3 + 1] - eyT, ax = Math.abs(p[i * 3]), d = Math.hypot(ax, p[i * 3 + 2]); if (y > -.03 && d < .19 || n0 === 'diomede' && y > -.13 && (d < .15 || ax < .05 && d < .42) || n0 === 'paris' && y > -.125 && d < .16) ote[i] = 1; }
  if (CERCLES.has(n0)) { const etoffe = i => { const x = uv[i * 2] / 65535 * 2048, y = uv[i * 2 + 1] / 65535 * 2048; return x >= 1024 && x < 1536 && y >= 512 && y < 1024 || x >= 512 && x < 1024 && y >= 1024 && y < 1536; }; resserrer(p, ote, N, pT, etoffe, M, eyT, te, t.sc); }
  const nT = joindre(Int8Array, nu, no); if (cl && h) fondreCou(nT, p, cl, ote, pT, te);
  const g = { position: new THREE.BufferAttribute(joindre(Float32Array, p, pT), 3), normal: new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nT, 4), 3, 0, true), uv: new THREE.BufferAttribute(joindre(Uint16Array, uv, uvT), 2, true), aOs: new THREE.BufferAttribute(joindre(Uint8Array, at.aOs.array, j), 4), aPoids: new THREE.BufferAttribute(joindre(Uint8Array, at.aPoids.array, w), 4, true), aTete: new THREE.BufferAttribute(aT, 4, true), aVie: new THREE.BufferAttribute(aV, 4) };
  return [g, idx.map((I, l) => { if (!I) return null; const K = lire(t.i[l]), R = N + M > 65535 ? new Uint32Array(I.length + K.length) : new Uint16Array(I.length + K.length); let k = 0; for (let i = 0; i < I.length; i += 3) { if (ote[I[i]] && ote[I[i + 1]] && ote[I[i + 2]]) continue; R[k++] = I[i]; R[k++] = I[i + 1]; R[k++] = I[i + 2]; } for (let i = 0; i < K.length; i += 3) { if (!h) { let c = 0; for (let e = 0; e < 3; e++) { const v = K[i + e]; if (te[v * 4 + 2] < 50000 && pT[v * 3 + 1] < 1.495 && Math.hypot(pT[v * 3], pT[v * 3 + 2] + .03) > .074) c++; } if (c) continue; } const u = K[i], y = pT[u * 3 + 1] - eyT, z = pT[u * 3 + 2]; if (dome && te[u * 4 + 2] > 52000 && y > .012 || nuque && (y > .075 || z < -.088 && y > -.055 || te[u * 4 + 2] > 52000 && z < -.02 && y > -.06)) continue; R[k++] = K[i] + N; R[k++] = K[i + 1] + N; R[k++] = K[i + 2] + N; } return R.slice(0, k); })];
}
