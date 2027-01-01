// Les troupes choisies : un cercle très fin au sol, sous chaque homme, comme tracé à la craie. Rien ne luit, ni de jour ni de nuit.
import * as THREE from '../lib/three.module.min.js';
import { hauteur } from './monde.js';
import { uni } from './nature.js';

const MAX = 420, borne = (v, a, b) => v < a ? a : v > b ? b : v, E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), QY = new THREE.Quaternion(), HAUT = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), O = new THREE.Matrix4(), P = new THREE.Vector3(), T = new THREE.Vector3();
// rayon du cercle : à pied, à cheval (allongé dans le sens de la marche), en char, géants
const taille = b => { const l = b.jeu?.loupe || 1; return b.T.corps ? [b.T.corps * 1.15, b.T.corps * 1.15] : b.T.char ? [2.1 * l, 2.9 * l] : b.cav || b.membres[0]?.monte ? [.94 * l, 1.46 * l] : b.T.hero ? [.86 * l, .86 * l] : [.68 * l, .68 * l]; };
const matiere = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12,
  uniforms: { uN: uni.nuit, uSa: uni.saison },
  vertexShader: 'attribute vec2 aV; varying vec2 vP, vV; varying float vA; void main(){ vP = position.xz*1.16; vV = aV; vec4 w = instanceMatrix*vec4(position*vec3(1.16,1.,1.16),1.), o = instanceMatrix*vec4(0.,0.,0.,1.); vA = dot(normalize(w.xz-o.xz+1e-5), normalize(cameraPosition.xz-o.xz)); gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position*vec3(1.16,1.,1.16),1.); }',
  // un trait d'un pixel et demi, ourlé d'une ombre légère qui le détache du marbre et de la neige
  fragmentShader: `varying vec2 vP, vV; varying float vA; uniform float uN; uniform vec4 uSa; void main(){ float r = length(vP), w = max(fwidth(r), 1e-4), d = abs(r-1.), e = max(.022, w*.62), tr = 1.-smoothstep(e, e+w*1.1, d), om = 1.-smoothstep(e, e+max(.09, w*2.6), d);
   vec3 c = mix(vec3(.96,.93,.84), vec3(.93,.74,.38), step(.5,vV.y)); c *= mix(1., .46, uN); float fi = smoothstep(.30,.06,w); float a = tr*mix(.56,.46,uN), o = om*(1.-tr)*mix(.24+.16*uSa.w, .10, uN); float av = mix(.16, 1., smoothstep(-.35,.75,vA)); av = mix(av, 1., step(1.5,vV.y)); a *= vV.x*mix(.70,1.,fi)*av; o *= vV.x*fi*av; float t = a+o; if(t < .012) discard; gl_FragColor = vec4(c*a/t+vec3(.10,.07,.03)*o/t, t); }` });

export const EtendardOr = {
  cerclesFins_() {
    if (this.fins_?.sc === this.jeu.sc) return this.fins_; this.fins_?.sc.remove(this.fins_.m); const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m = new THREE.InstancedMesh(g, matiere(), MAX), v = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); v.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aV', v); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = 3; m.count = 0; m.userData.mobile = true; this.jeu.sc.add(m); return this.fins_ = { m, v, sc: this.jeu.sc };
  },
  cercleFin_(F, n, x, z, y, rx, rz, cap, op, or) {
    if (n >= MAX) return n; const e = .5; if (y === undefined) { y = Math.max(.02, hauteur(x, z)); N.set(hauteur(x - e, z) - hauteur(x + e, z), 2 * e, hauteur(x, z - e) - hauteur(x, z + e)).normalize(); } else N.set(0, 1, 0);
    Q.setFromUnitVectors(HAUT, N).multiply(QY.setFromEuler(E.set(0, cap, 0))); O.compose(P.set(x, y + .07, z), Q, T.set(rx, 1, rz)); F.m.setMatrixAt(n, O); F.v.setXY(n, op, or); return n + 1;
  },
  majEtendards(dt) {
    const F = this.cerclesFins_(), D = this.dress ??= new Map(), vise = this.sousPencil(); let n = 0;
    for (const b of this.sel) if (!b.mort && !D.has(b)) D.set(b, 0);
    for (const [b, k0] of D) { const oui = this.sel.has(b) && !b.mort && !b.cache && b.membres.length; b.elu = 0; let k = k0 + (oui ? dt / .16 : -dt / .12); if (!oui && k <= 0 || b.mort) { D.delete(b); continue; } D.set(b, k = Math.min(1, k)); const t = 1 - (1 - k) ** 3, [rx, rz] = taille(b), s = 1 + .30 * (1 - t); for (const a of b.membres) if (a.etat === 'vif') n = this.cercleFin_(F, n, a.x, a.z, a.sur ? a.y : undefined, rx * s, rz * s, a.cap, t, b.T.hero ? 1 : 0); }
    // au Pencil, la troupe survolée montre ses cercles, à peine
    if (vise) { const [rx, rz] = taille(vise); for (const a of vise.membres) if (a.etat === 'vif') n = this.cercleFin_(F, n, a.x, a.z, a.sur ? a.y : undefined, rx, rz, a.cap, .45, vise.T.hero ? 1 : 0); }
    // la destination, pendant l'appui long : là où chaque troupe se tiendra
    const A = this.appui_; if (A) { A.k = Math.min(1, A.k + dt / .18); const t = 1 - (1 - A.k) ** 3; for (const [b, x, z] of A.F) { const r = b ? b.T.char || b.cav ? 3.1 : b.civ ? 1.1 : b.T.hero ? 1.5 : 2.5 : A.r; n = this.cercleFin_(F, n, x, z, undefined, r * (1.35 - .35 * t), r * (1.35 - .35 * t), 0, t, 2); n = this.cercleFin_(F, n, x, z, undefined, .16, .16, 0, t, 2); } }
    { const q = this.butRalliement(); if (q) { const [x, z, k] = q, r = 2.2 * (1.35 - .35 * k); n = this.cercleFin_(F, n, x, z, undefined, r, r, 0, k, 2); n = this.cercleFin_(F, n, x, z, undefined, .16, .16, 0, k, 2); } } // là où mènera le ralliement
    for (const [b, x, z] of this.cerclesPlan?.() || []) { const r = b.T.char || b.cav ? 3.4 : b.T.hero ? 1.8 : 3.0; n = this.cercleFin_(F, n, x, z, undefined, r, r, 0, 1, 2); n = this.cercleFin_(F, n, x, z, undefined, .18, .18, 0, 1, 2); }
    F.m.count = n; F.m.visible = n > 0; if (n) { F.m.instanceMatrix.needsUpdate = F.v.needsUpdate = true; } this.majZones(dt);
  },
};
void borne;
