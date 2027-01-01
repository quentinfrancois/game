// Les drapeaux : ceux des mâts, les bannières pendues aux murs, les longues flammes, et l'étendard de celui qui mène l'armée. Le tissu est calculé (etoffe.js), le vent est celui de tout le jeu (vent.js),
// le motif est le fanion de la cité (fanion.js). Un bâtiment dit seulement où il veut un drapeau (`B.drapeau`, dans bati.js) ; ici, on le hisse, on le fait vivre, et le feu peut le prendre.
import * as THREE from '../lib/three.module.min.js';
import { vent } from './vent.js'; import { brume } from './brume.js'; import { ombrer } from './ombres.js'; import { PORTENT, saisir, saisirGauche, courir } from './torches.js'; import { hauteur, bloque } from './monde.js';
import { Etoffe, FX, FY, NF } from './etoffe.js'; import { envoyerLignes } from './envoi.js';
import { texDrapeau, couleursFanion, suivreFanion, fanion, ENNEMI, TEINTES, peindreCape, broder, tisser } from './fanion.js';

// les étoffes calculées : quelques-unes pour tout le pays, chacune sert à plusieurs drapeaux éloignés. [sorte, combien, taille]
const LOTS = { petit: [0, 4, 1.2], grand: [0, 9, 1.8], mur: [1, 16, 1.1], flamme: [2, 2, 1.5], port: [3, 6, .95] }, MAX = 120, NM = 24, BAS = 1.02, HAUT = 3.30, TE = .92, TAU = Math.PI * 2; let NS = 0; for (const l of Object.values(LOTS)) { l.push(NS); NS += l[1]; }
const enSelle = a => (a.T.cheval || a.monte) && !a.seul && !a.pied, PV = new THREE.Vector3(), PD = new THREE.Vector3(), BOULE = new THREE.Sphere(), jeuPan = (j, b, x, z) => j.panDe ? j.panDe(b, x, z) : null, borne = (v, a, b) => v < a ? a : v > b ? b : v, dyn = k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };

/* ---------- la bannière : plus haute que large, trois pointes au bas, le même motif ---------- */
const BL = 512, BH = 768; function peindreBanniere(x, F) {
  const t = k => TEINTES[k][1], P = [[0, 0], [BL, 0], [BL, 660], [BL * 5 / 6, BH], [BL * 4 / 6, 660], [BL / 2, BH], [BL * 2 / 6, 660], [BL / 6, BH], [0, 660]]; peindreCape(x, BL, BH * .92, F); x.save(); x.fillStyle = t(F.second); x.fillRect(0, 560, BL, BH - 560); x.restore();
  broder(x, BL, BH, y => { y.strokeStyle = y.fillStyle = t(F.trait); y.fillRect(0, 0, BL, 22); y.fillRect(0, 556, BL, 9); y.fillRect(0, 622, BL, 7); y.fillRect(14, 0, 8, 640); y.fillRect(BL - 22, 0, 8, 640); y.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = 24 + i * 38.7; y.beginPath(); y.moveTo(a, 612); y.lineTo(a, 576); y.lineTo(a + 29, 576); y.lineTo(a + 29, 602); y.lineTo(a + 12, 602); y.lineTo(a + 12, 589); y.lineTo(a + 20, 589); y.moveTo(a - 3, 612); y.lineTo(a + 42, 612); y.stroke(); } for (const e of [1, 3, 5]) { y.beginPath(); y.arc(BL * e / 6, 672, 15, 0, TAU); y.fill(); } y.lineWidth = 16; y.lineJoin = 'miter'; y.beginPath(); P.slice(2).forEach((p, i) => i ? y.lineTo(p[0], p[1] - 6) : y.moveTo(p[0], p[1] - 6)); y.stroke(); });
  tisser(x, BL, BH); x.save(); const g = x.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, BL, 60); x.globalCompositeOperation = 'destination-in'; x.fillStyle = '#000'; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); x.restore();
}
function toileMur(camp) { const c = document.createElement('canvas'); c.width = BL; c.height = BH; const t = new THREE.CanvasTexture(c), x = c.getContext('2d'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const f = () => { peindreBanniere(x, camp ? fanion : ENNEMI); t.needsUpdate = true; }; f(); if (camp) suivreFanion(f); return t; }

/* ---------- la matière ---------- */
const LIRE = `attribute float aI; attribute vec4 iA, iB, iC; uniform highp sampler2D uEt; varying vec2 vEt; flat varying vec4 vDr; flat varying float vPr;
mat3 drTour(){ return mat3(iB.y,0.,-iB.z, 0.,1.,0., iB.z,0.,iB.y); }
vec4 drLire(){ return texelFetch(uEt, ivec2(int(aI+.5), int(iB.x+.5)), 0); }
vec3 drNorm(float n){ return vec3(mod(n,256.), mod(floor(n/256.),256.), floor(n/65536.))/127.5-1.; }`;
const PLACE = `vec4 eT = drLire(); vec3 transformed = drTour()*(eT.xyz*iA.w)+iA.xyz; { float i = mod(aI+.5, ${FX}.)-.5, j = floor((aI+.5)/${FX}.); vec2 q = vec2(i/${FX - 1}., j/${FY - 1}.); vEt = iB.w > .5 && iB.w < 1.5 ? vec2(q.y, 1.-q.x) : vec2(q.x, 1.-q.y); vDr = vec4(iB.w, iC.x, iC.y, iC.z); vPr = iC.w; }`;
// ce qui reste de l'étoffe quand le feu la mange, du bord libre vers la hampe
const RESTE = `varying vec2 vEt; flat varying vec4 vDr; flat varying float vPr; uniform sampler2D uF0, uF1, uB0, uB1; uniform vec3 uK[6];
float drH(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
float drN(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f*(3.-2.*f); return mix(mix(drH(i),drH(i+vec2(1.,0.)),f.x),mix(drH(i+vec2(0.,1.)),drH(i+vec2(1.,1.)),f.x),f.y); }
float drReste(){ if(vDr.z < .004) return 1.; vec2 p = vEt*vec2(9.,7.)+vDr.w*37.; return drN(p)*.42+drN(p*2.9)*.16+(vDr.x > .5 && vDr.x < 1.5 ? vEt.y : 1.-vEt.x)*.55-vDr.z*1.16+.02; }
vec4 drToile(vec2 dx, vec2 dy){ if(vDr.x < .5) return vDr.y > .5 ? textureGrad(uF1, vEt, dx, dy) : textureGrad(uF0, vEt, dx, dy); if(vDr.x < 1.5) return vDr.y > .5 ? textureGrad(uB1, vEt, dx, dy) : textureGrad(uB0, vEt, dx, dy);
 vec3 f = vDr.y > .5 ? uK[3] : uK[0], s = vDr.y > .5 ? uK[4] : uK[1], t = vDr.y > .5 ? uK[5] : uK[2]; float v = abs(vEt.y-.5)*2., w = length(vec2(dx.y,dy.y))*2.+.01, u = length(vec2(dx.x,dy.x))+.002; vec3 c = mix(f, s, 1.-smoothstep(.30-w,.30+w,v)); c = mix(c, t, smoothstep(.80-w,.80+w,v)); c = mix(c, t, smoothstep(u, 0., abs(vEt.x-.13)-.012)); return vec4(c*.93, 1.); }`;
// un drapeau juste devant l'œil s'efface, au lieu de cacher la bataille
const PERCE = `if(vPr < .99 && drH(gl_FragCoord.xy) > vPr) discard; float drR = drReste(); if(drR < 0.) discard;`;
const UB = { uEt: { value: null }, uF0: { value: null }, uF1: { value: null }, uB0: { value: null }, uB1: { value: null }, uK: { value: [new THREE.Color(TEINTES.garance[1]), new THREE.Color('#5d130c'), new THREE.Color(TEINTES.or[1]), couleursFanion.fond, couleursFanion.second, couleursFanion.trait] } };
function matiere() {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .82, alphaTest: .5, alphaToCoverage: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, UB); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LIRE).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = drTour()*drNorm(drLire().w);').replace('#include <begin_vertex>', PLACE);
    ombrer(s, null, true); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + RESTE).replace('#include <map_fragment>', `${PERCE} diffuseColor = drToile(dFdx(vEt), dFdy(vEt)); diffuseColor.rgb *= 1.42; { float b = vDr.z < .004 ? 0. : smoothstep(.16, .0, drR); diffuseColor.rgb *= 1.-.93*b; }`)
      .replace('#include <emissivemap_fragment>', 'if(vDr.z > .004) totalEmissiveRadiance += vec3(3.2,.75,.09)*smoothstep(.05, .0, drR)*smoothstep(.0,.02,vDr.z);')
      // le jour passe au travers de la toile : à contre-jour, elle s'allume de sa propre couleur
      .replaceAll('RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); reflectedLight.directDiffuse += directLight.color*BRDF_Lambert( material.diffuseColor*(.25+material.diffuseColor) )*max(0., dot(-geometryNormal, directLight.direction))*(vDr.x > .5 && vDr.x < 1.5 ? .15 : .85);');
  }; m.customProgramCacheKey = () => 'drapeaux';
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.customProgramCacheKey = () => 'ombre-drapeaux';
  d.onBeforeCompile = s => { Object.assign(s.uniforms, UB); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LIRE).replace('#include <begin_vertex>', PLACE); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + RESTE).replace('#include <map_fragment>', 'if(drReste() < 0. || drToile(dFdx(vEt), dFdy(vEt)).a < .5) discard;'); };
  return [m, d];
}

// le mât d'un porte-étendard : du frêne, une douille et une pomme de bronze ; la main est à l'origine
function hampe() {
  const P = [], N = [], C = [], I = [], n = 7, tronc = (R, c) => { const o = P.length / 3; R.forEach(([y, r], j) => { for (let i = 0; i <= n; i++) { const a = i / n * TAU; P.push(Math.cos(a) * r, y, Math.sin(a) * r); N.push(Math.cos(a), j === R.length - 1 ? .6 : 0, Math.sin(a)); C.push(...c); } }); for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const p = o + j * (n + 1) + i; I.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2); } };
  tronc([[-BAS, .022], [HAUT, .020]], [.26, .16, .085]); tronc([[-BAS - .10, .004], [-BAS, .030], [-BAS + .10, .030]], [.50, .34, .14]); tronc([[HAUT - .02, .026], [HAUT + .05, .030], [HAUT + .10, .062], [HAUT + .17, .062], [HAUT + .22, .026], [HAUT + .42, .003]], [.78, .52, .17]);
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); return G;
}
const HAUTY = new THREE.Vector3(0, 1, 0), MA = new THREE.Matrix4(), QA = new THREE.Quaternion(), EC = new THREE.Vector3();

export class Drapeaux {
  constructor(sc) {
    this.sc = sc; this.S = []; for (const [k, [s, n, t]] of Object.entries(LOTS)) for (let i = 0; i < n; i++) { const e = new Etoffe(s, 1 + this.S.length * 1.37); e.racine = 1 / Math.sqrt(t); e.lot = k; e.cap = s === 1 ? (i % 8) * TAU / 8 : 0; e.x = i * 17; e.z = i * 29; this.S.push(e); }
    const D = this.D = new Float32Array(NF * NS * 4), T = this.T = new THREE.DataTexture(D, NF, NS, THREE.RGBAFormat, THREE.FloatType); T.needsUpdate = true; UB.uEt.value = T; UB.uF0.value = texDrapeau(0); UB.uF1.value = texDrapeau(1); UB.uB0.value = toileMur(0); UB.uB1.value = toileMur(1); this.textures = [UB.uF0.value, UB.uF1.value, UB.uB0.value, UB.uB1.value];
    const G = new THREE.InstancedBufferGeometry(), I = [], N = new Float32Array(NF); for (let k = 0; k < NF; k++) N[k] = k; for (let j = 0; j < FY - 1; j++) for (let i = 0; i < FX - 1; i++) { const a = j * FX + i, b = a + FX; I.push(a, b, a + 1, a + 1, b, b + 1); }
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NF * 3), 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(NF * 3).fill(.577), 3)); G.setAttribute('aI', new THREE.BufferAttribute(N, 1)); G.setIndex(I); this.A = dyn(4); this.B = dyn(4); this.C = dyn(4); G.setAttribute('iA', this.A); G.setAttribute('iB', this.B); G.setAttribute('iC', this.C); G.instanceCount = 0; this.G = G;
    const [m, d] = matiere(), q = this.mesh = new THREE.Mesh(G, m); q.customDepthMaterial = d; q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.userData.mobile = true; sc.add(q); this.n = 0; this.tour = 0; this.F = new Map(); this.L = []; this.P = []; const h = this.hampes = new THREE.InstancedMesh(hampe(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .15 }), NM); h.instanceMatrix.setUsage(THREE.DynamicDrawUsage); h.frustumCulled = false; h.castShadow = true; h.userData.mobile = true; h.count = 0; sc.add(h); this.att = 0; this.debut = 2;
    for (const e of this.S) { this.air(e); e.vivre(1 / 60, ...this.v); e.ecrire(D, this.S.indexOf(e) * NF * 4); }
  }
  // l'air qui passe sur cette étoffe : celui du lieu, moins sa propre course ; un mur abrite, et tourne le vent dans son repère
  air(e, u = 0, w = 0) { const k = vent.rafale(e.x, e.z), x = vent.x * k - u, z = vent.z * k - w; if (e.s !== 1) { this.v = [x, 0, z]; return; } const c = Math.cos(e.cap), s = Math.sin(e.cap); this.v = [(x * c - z * s) * .50, 0, (x * s + z * c) * .42]; }
  /* ----- hisser, amener, brûler ----- */
  // tous ceux que réclament les bâtiments, les nefs et les mâts plantés là. Un bâtiment frappé cache sa forme (gravats.js) mais garde ses drapeaux tant qu'ils tiennent
  recenser(jeu) {
    if (jeu !== this.jeu) { this.jeu = jeu; this.F.clear(); this.debut = 2; } const B = new Map(), F = this.F; for (const b of jeu.batis || []) if (b.mesh) B.set(b.mesh, b); if (jeu.donjon?.mesh) B.set(jeu.donjon.mesh, jeu.donjon); const g = ++this.gen || (this.gen = 1);
    const voir = (m, b) => { const L = m.geometry.userData.drapeaux; let T = F.get(m); if (!T || T.geo !== m.geometry) { const h = this.debut > 0 && (!b || b.pret !== false) ? 1 : 0; F.set(m, T = { m, geo: m.geometry, L: L.map(([x, y, z, t, s, q, r, k], i) => ({ x, y, z, t, s, q, r, k, h, f: 0, g: (this.nes = (this.nes || 0) + 1), i })) }); } T.b = b; T.gen = g; };
    const aller = o => { if (!o.visible && !B.get(o)?.gv?.vu) return; if (o.geometry?.userData.drapeaux && !o.material.isMeshBasicMaterial) voir(o, B.get(o)); for (const e of o.children) aller(e); }; aller(this.sc);
    for (const [m, T] of F) if (T.gen !== g) F.delete(m); const P = jeu.donjon?.mesh, T = F.get(P); if (T) { let q = null; for (const f of T.L) if (!f.s && (!q || f.t > q.t)) q = f; if (q?.X !== undefined) jeu.drapeauPalais = { x: q.X, y: q.Y - q.T, z: q.Z }; }
  }
  // un lieu sûr dans la table : les voisins n'ont jamais la même étoffe
  etoffe(f) { const [, n, , o] = f.s === 1 ? LOTS.mur : f.s === 2 ? LOTS.flamme : f.T > 1.55 ? LOTS.grand : LOTS.petit; if (f.s !== 1) return o + f.g % n; const k = Math.round(f.R / (TAU / 8)); return o + ((k % 8) + 8) % 8 + 8 * (f.g % 2); }
  placer(T) {
    const { m, L } = T, e = m.matrixWorld.elements, k = Math.hypot(e[0], e[2]), a = Math.atan2(e[8], e[10]); T.x = e[12]; T.y = e[13]; T.z = e[14]; T.sy = e[5]; T.a = a;
    for (const f of L) { f.X = e[0] * f.x + e[4] * f.y + e[8] * f.z + e[12]; f.Y = e[1] * f.x + e[5] * f.y + e[9] * f.z + e[13]; f.Z = e[2] * f.x + e[6] * f.y + e[10] * f.z + e[14]; f.T = f.t * k; f.R = f.r + a; f.M = f.k * k; f.o = this.etoffe(f); f.pn = null; }
  }
  // vrai s'il est tombé, brûlé, ou pas encore hissé
  suivre(T, f, dt) {
    const b = T.b, N = b?.pans || null; if (N !== f.pn) { f.pn = N; f.p = N && jeuPan(this.jeu, b, f.X, f.Z); } const p = f.p; let feu = 0, la = true; if (p) { la = !p.mort && b.pret !== false && !b.mort; feu = p.feu; } else if (b) { la = b.pret !== false && !b.mort && !(b.gv?.vu && b.pv < b.max * .55); feu = b.feu || 0; } if (T.sy < .97 && b) la = false;
    if (feu > .22) f.f = Math.min(1, f.f + dt * .16 * feu); if (!la) { f.h = Math.max(0, f.h - dt * 1.6); if (!f.h) f.f = 0; } else if (f.f >= 1 || f.f > 0 && !((p || b)?.suie > .12)) { if (feu <= 0) { f.f = 0; f.h = 0; } } // le feu éteint et le mur réparé, on hisse une étoffe neuve
     else if (f.h < 1) f.h = Math.min(1, f.h + dt / 3.2); return f.h <= .02 || f.f >= 1;
  }
  camp(T, f) { const j = this.jeu, c = T.m.userData.camp; return c !== undefined ? c ? 1 : 0 : f.q === 2 ? T.b ? T.b.camp ? 1 : 0 : 1 : (f.q === 1) === !!j.grec ? 1 : 0; }
  /* ----- l'étendard : un seul par armée, porté par celui qui la mène. Une armée est celle que le joueur a fondée ; en face, ce sont tous ceux qui viennent à l'assaut.
     Le héros d'abord. S'il est absent ou blessé, le chef de la troupe la plus nombreuse, au milieu du premier rang ; s'il tombe, le voisin relève l'étendard.
     Le héros que le joueur incarne le confie à ses hommes : sa main gauche a les rênes, le bouclier ou l'arc.
     À cheval, il est dans la main des rênes, l'arme reste dans l'autre. À pied, il est dans la main droite, et le chef le plante à côté de lui pour se battre ----- */
  static digne(b) { const T = b.T; return !b.civ && !b.cache && !b.decor && !b.haut && !b.mort && !(b.main && !b.main.ia) && (T.hero ? b.membres.length > 0 : b.membres.length > 4 && !(T.geant || T.creature || T.char) && PORTENT.has(T.geo)); }
  armees(jeu) { const A = new Map(), met = (k, b) => { const L = A.get(k); L ? L.push(b) : A.set(k, [b]); }; for (const b of jeu.bats) { if (!Drapeaux.digne(b)) continue; if (b.armee) met(b.armee, b); else if (jeu.gb) met(b.camp ? 'nous' : 'eux', b); else if (!b.camp && b.ordre !== 'garder' && b.ordre !== 'rempart') met('eux', b); } return A; }
  // qui mène : le chef que le joueur a nommé, sinon le plus fort des héros présents ; sans héros, la troupe la plus nombreuse
  static mener(k, L) { let q = null; for (const b of L) { const h = b.T.hero ? (k.chef === b.type ? 1e6 : 1e4) + b.T.pv : b.membres.length - (b.T.famille === 'arc' ? 100 : 0); if (!q || h > q[0]) q = [h, b]; } return q[1]; }
  choisir(jeu, dt) {
    if (jeu !== this.jeuP) { this.jeuP = jeu; for (const a of this.L) a.enseigne = null; this.L = []; this.E = new Map(); }
    if (!jeu.demo && (this.attP = (this.attP || 0) - dt) <= 0 && (this.attP = .25)) {
      const A = this.armees(jeu), E = this.E; for (const k of E.keys()) if (!A.has(k)) E.delete(k);
      for (const [k, L] of A) {
        const p = E.get(k), tient = p && p.etat !== 'mort' && p.pv > 0 && p.enseigne && L.includes(p.bat), c = Drapeaux.mener(k, L); if (tient && (p.bat === c || !c.T.hero)) continue; const b = c.T.hero ? c : p && L.includes(p.bat) ? p.bat : c;
        const w = b.cav ? b.membres.length > 9 ? 5 : 4 : b.col || 1, u = (w - 1) / 2; let q = null, d = 1e9; for (const a of b.membres) { if (a.torche || a.etat === 'mort' || a.rag) continue; const e = p?.bat === b ? Math.hypot(a.x - p.x, a.z - p.z) + (b.melee && a.i < w ? 4 : 0) : Math.hypot(a.i % w - u, a.i / w | 0); if (e < d) { d = e; q = a; } }
        if (q) { E.set(k, q); if (!q.enseigne) { q.enseigne = { v: 0, k: 0, t: -1, x: 0, z: 0, u: 0, w: 0, o: -1, s: 0, p: null, c: 0, a: true, g: false, d: p?.etat === 'mort' ? .8 : 0 }; this.L.push(q); } }
      }
      this.P_ = new Set(E.values());
    }
    let n = 0; for (const a of this.L) { const t = a.enseigne; if (!t) continue; const mort = a.etat === 'mort', on = !mort && a.pv > 0 && this.P_?.has(a) && !jeu.demo; if (t.d > 0) t.d -= dt; else if (!mort || t.k >= 1) t.v = borne(t.v + dt * (on ? 1.4 : -1.1), 0, 1); t.k = borne(t.k + dt * (mort || a.rag ? 1.35 : -3), 0, 1); this.planter(a, t, dt, mort); if (!on && !t.v) { if (t.o >= 0) this.S[t.o].a = null; if (!mort) a.enseigne = null; continue; } this.L[n++] = a; } this.L.length = n;
  }
  // à pied, celui qui se bat plante l'étendard derrière lui, du côté de l'arme ; il le reprend quand c'est fini, ou s'il s'éloigne. S'il tombe, la hampe bascule sur son pied et se couche sur la pente
  planter(a, t, dt, mort) {
    const bas = mort || !!a.rag, lutte = !bas && !enSelle(a) && a.bat?.melee && (a.v || 0) < 1.6; t.c = borne(t.c + (lutte ? dt : -dt), 0, .8); if (t.p) { if (!bas && (!t.c || Math.hypot(a.x - t.p[0], a.z - t.p[2]) > 1.5 * a.ech)) t.p[3] = 1; t.s = borne(t.s + dt * (t.p[3] ? -3 : 3), 0, 1); if (!t.s && t.p[3]) t.p = null; }
    else if (bas || t.c > .35) { const c = Math.cos(a.cap), s = Math.sin(a.cap), e = a.ech, L = 4 * e, k = bas && t.g ? 1 : -1; for (const [u, w] of k > 0 ? [[.62, .25]] : [[-.36, -.32], [.36, -.36], [-.45, .05]]) { const X = a.x + (u * c + w * s) * e, Z = a.z + (w * c - u * s) * e; if (!bas && bloque(X, Z)) continue; const h = hauteur(X, Z), y = Math.abs(h - a.y) < .7 ? h : a.y; t.p = [X, y, Z, 0, c * k, -s * k, Math.PI / 2 - Math.atan2(borne(hauteur(X + c * k * L, Z - s * k * L) - y, -L, L), L)]; break; } }
  }
  // cet homme vient d'être dessiné : l'étendard est dans sa main, bien droit, ou planté près de lui. Rend faux s'il garde son arme en main
  porter(a, rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, m) {
    const t = a.enseigne, i = this.nm, ch = a.etat === 'mort' || a.rag ? t.g : t.g = enSelle(a), arme = a.etat === 'mort' ? t.a : t.a = !(ch || t.s > .5); if (t.v < .02 || i >= NM) return arme; const [V, D] = ch ? saisirGauche(rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, .06, .06, t.k) : saisir(rg, x, y, z, cap, tang, roul, ec, f0, f1, mx, -.05, .07, .05, t.k);
    const e = ec * (.3 + .7 * t.v) * (1 + .45 * borne((Math.sqrt(m) - 50) / 85, 0, 1)); this.nm++; V.addScaledVector(D, BAS * e - (ch ? .30 : BAS) * ec); // vu de très haut, l'étendard dépasse mieux la troupe : il grandit vers le haut, le pied ne bouge pas
    if (t.s && t.p) { const s = t.s * t.s * (3 - 2 * t.s), k = t.k * t.k, g = k * t.p[6], n = Math.sin(g); PD.set(t.p[4] * n + .03 * (1 - k), Math.cos(g), t.p[5] * n + .02 * (1 - k)).normalize(); PV.set(t.p[0], t.p[1] - .12 + .18 * k, t.p[2]).addScaledVector(PD, BAS * e); V.lerp(PV, s); D.lerp(PD, s).normalize(); }
    this.hampes.setMatrixAt(i, MA.compose(V, QA.setFromUnitVectors(HAUTY, D), EC.setScalar(e))); const h = (HAUT - .03) * e, X = V.x + D.x * h, Y = V.y + D.y * h, Z = V.z + D.z * h; courir(t, X, Z); this.P.push([a, m, X, Y, Z, TE * e * (1 - .65 * t.k * t.k * t.k)]); return arme;
  }
  // les plus proches ont chacun leur étoffe, qui sent leur course ; les autres, au loin, prennent celle du pays
  vetir() {
    const { S, P } = this, [, n, , o] = LOTS.port; P.sort((p, q) => p[1] - q[1]); for (let i = o; i < o + n; i++) { const E = S[i], a = E.a; if (a && (a.enseigne?.o !== i || (E.abs = (E.abs || 0) + 1) > 40)) { if (a.enseigne) a.enseigne.o = -1; E.a = null; } }
    P.forEach(([a, m, X, Y, Z, t], k) => { const c = a.enseigne, com = LOTS.petit[3] + (a.id | 0) % LOTS.petit[1]; if (c.o >= 0 && (k > n + 2 || m > 30000)) { S[c.o].a = null; c.o = -1; } if (c.o < 0 && k < n && m < 24000) for (let i = o; i < o + n; i++) if (!S[i].a) { const E = S[i]; E.a = a; c.o = i; E.imiter(S[com]); break; } const r = c.o >= 0 ? c.o : com, E = S[r]; if (c.o >= 0) { E.abs = 0; E.x = X; E.z = Z; E.u = c.u; E.w = c.w; } const pr = this.voir_(c, X, Y, Z, t, this.pas_); if (pr) this.mettre(X, Y, Z, t, r, 0, 0, a.camp ? 1 : 0, 0, (a.id * .618) % 1, 1, pr); }); P.length = 0; this.hampes.count = this.nm; this.hampes.visible = this.nm > 0; if (this.nm) this.hampes.instanceMatrix.needsUpdate = true;
  }
  // trop près de l'œil, une étoffe cacherait tout : elle s'efface en un tiers de seconde, puis revient
  voir_(o, X, Y, Z, t, dt) { const e = this.oeil; if (!e) return 1; const d = Math.hypot(X - e.x, Y - t - e.y, Z - e.z), s = 3 + 4.2 * t; o.la = d > (o.la === false ? s + 1.5 : s); o.pr = o.pr === undefined ? o.la ? 1 : 0 : borne(o.pr + (o.la ? dt : -dt) * 3.2, 0, 1); return o.pr; }
  dessiner(jeu, fr, dt, c, oeil) {
    this.oeil = oeil; this.pas_ = dt;
    this.n = this.nm = 0; this.P.length = 0; this.choisir(jeu, dt); if ((this.att -= dt) < 0 || jeu !== this.jeu) { this.att = .4; this.recenser(jeu); } this.debut -= dt; const S = this.S; for (const e of S) e.d = 1e9;
    for (const T of this.F.values()) { const e = T.m.matrixWorld.elements; if (T.vif > 0) { T.vif -= dt; T.m.updateWorldMatrix(true, false); } if (T.x !== e[12] || T.z !== e[14] || T.y !== e[13] || T.sy !== e[5]) { if (T.x !== undefined) T.vif = 1; this.placer(T); }
      for (const f of T.L) { if (this.suivre(T, f, dt)) continue; const h = f.h * f.h * (3 - 2 * f.h), Y = f.Y - (1 - h) * f.M; BOULE.center.set(f.X, Y - f.T, f.Z); BOULE.radius = f.T * 3.2 + 7; if (!fr.intersectsSphere(BOULE)) continue; if (f.s === 1 && !brume.vu(f.X, f.Z)) continue; const pr = f.s === 1 ? 1 : this.voir_(f, f.X, Y, f.Z, f.T, dt); if (!pr) continue; this.mettre(f.X, Y, f.Z, f.T, f.o, f.s, f.s === 1 ? f.R : 0, this.camp(T, f), f.f, f.g * .618 % 1, h, pr); const E = S[f.o], d = (f.X - c.x) ** 2 + (f.Z - c.z) ** 2; if (d < E.d) { E.d = d; E.x = f.X; E.z = f.Z; } } }
  }
  // un drapeau à dessiner : où, quelle taille, quelle étoffe, de quel côté il regarde, à qui, et ce que le feu en a pris
  mettre(x, y, z, t, rang, type, cap, camp, feu = 0, g = 0, h = 1, pr = 1) { const i = this.n; if (i >= MAX) return; this.n++; this.A.setXYZW(i, x, y, z, t * (.35 + .65 * h)); this.B.setXYZW(i, rang, Math.cos(cap), Math.sin(cap), type); this.C.setXYZW(i, camp, feu, g, pr); this.S[rang].sert = this.tour; }
  // toutes les étoffes que l'on voit vivent d'un pas ; les autres prennent leur tour, deux par image, pour ne jamais se réveiller figées. Sur un appareil lent, une étoffe sur deux par image
  finir(r, dt) {
    this.vetir(); const { S, D, T } = this, t0 = performance.now(); let k = 0; this.demi = this.demi ? this.cout > .8 : this.cout > 2.6; let y0 = -1, y1 = -1; for (let i = 0; i < S.length; i++) { const e = S[i], vu = e.sert === this.tour; if (!vu && (e.lot === 'port' || k >= 2 || (i + this.tour) % 7)) continue; if (!vu) k++; else { e.du = (e.du || 0) + dt; const hier = e.vu === this.tour - 1; e.vu = this.tour; if (this.demi && hier && (i + this.tour) & 1) continue; } this.air(e, e.u, e.w); e.vivre((vu ? e.du : Math.min(.04, dt * 4)) * e.racine, ...this.v); e.du = 0; if (!vu) continue; e.ecrire(D, i * NF * 4); if (y0 >= 0 && i - y1 > 3) { envoyerLignes(r, T, D, 4, y0, y1 - y0 + 1); y0 = i; } else if (y0 < 0) y0 = i; y1 = i; } if (y0 >= 0) envoyerLignes(r, T, D, 4, y0, y1 - y0 + 1);
    this.cout = (this.cout || 0) * .97 + Math.min(12, performance.now() - t0) * .03; this.tour++; this.G.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const a of [this.A, this.B, this.C]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; }
  }
}
