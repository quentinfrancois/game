// Les troupes choisies : une lumière d'or naît sous les pieds de chacun, et l'or luit au bord des casques et des capes.
import * as THREE from '../lib/three.module.min.js';
import { hauteur } from './monde.js';
import { uni } from './nature.js';
import { temps } from './troupes.js';

const MAX = 24, MA = 23, borne = (v, a, b) => v < a ? a : v > b ? b : v;
let lueur = null;
// l'éclat du choix : il monte d'un coup, puis retombe en douceur en une demi-seconde
const MONTE = 80, TOMBE = 420, eclat = b => { const t = performance.now() - (b.choisi_ ?? -1e9); return t < 0 || t > MONTE + TOMBE ? 0 : t < MONTE ? t / MONTE : (1 - (t - MONTE) / TOMBE) ** 2.2; };
const matiere = () => lueur ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
  uniforms: { uT: temps, uN: uni.nuit, uD: uni.dore, uSa: uni.saison, uF: { value: 1 } },
  vertexShader: 'attribute float aK; varying float vK; void main(){ vK = aK; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying float vK; uniform float uT, uN, uD, uF; uniform vec4 uSa; void main(){ float a = vK*(.965+.035*sin(uT*1.5))*uF; gl_FragColor = vec4(mix(vec3(1.,.72,.28), vec3(1.,.82,.44), uD)*a*mix(mix(.150,.190,uD),.155,uN), a*(.07+.13*uSa.w*(1.-uN))); }' });
const nappe = () => { const g = new THREE.PlaneGeometry(1, 1, MA - 1, MA - 1); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(MA * MA), 1)); for (const k of ['position', 'aK']) g.attributes[k].setUsage(THREE.DynamicDrawUsage); const o = new THREE.Mesh(g, matiere()); o.frustumCulled = false; o.renderOrder = 3; o.userData.mobile = true; return o; };

export const EtendardOr = {
  majEtendards(dt) {
    const D = this.dress ??= new Map(), R = this.reserveE ??= [], vise = this.sousPencil(), sc = this.jeu.sc;
    for (const b of this.sel) if (!b.mort && !D.has(b) && D.size < MAX && b.membres.length) { const m = R.pop() || nappe(); sc.add(m); D.set(b, { m, sc, k: 0, tour: b.id % 3 }); }
    // l'or au bord des armes, pour la troupe choisie comme pour celle que vise le Pencil
    const E = this.elus_ ??= new Set(); for (const b of E) if (!this.sel.has(b) && b !== vise) { b.elu0 = 0; b.elu = Math.max(0, (b.elu || 0) - dt * 5); if (!b.elu) E.delete(b); } const calme = this.sel.size > 4 ? .6 : 1; for (const b of this.sel) { E.add(b); b.elu0 = Math.min(.62, (b.elu0 || 0) + dt * 4); b.elu = b.elu0 + .55 * calme * eclat(b); } if (vise) { E.add(vise); vise.elu = Math.min(.5, (vise.elu || 0) + dt * 6); }
    if (D.size) matiere().uniforms.uF.value = .80 + borne((this.cam.d - 18) / 62, 0, 1); // de près, un souffle ; de loin, juste assez pour la retrouver
    for (const [b, e] of D) { const oui = this.sel.has(b) && !b.mort && b.membres.length && e.sc === sc && !b.cache; const c = oui ? eclat(b) * calme : 0; e.ec = c; e.k += ((oui ? 1 : 0) - e.k) * Math.min(1, dt * (oui ? (c > 0 ? 22 : 7) : 11)); if (!oui && e.k < .04) { e.sc.remove(e.m); D.delete(b); R.push(e.m); } else this.eclairer_(b, e, dt); }
  },
  // la lumière suit la forme de la troupe et le relief, sans aucun bord
  eclairer_(b, e, dt) {
    const L = b.membres; if (!L.length) return; e.tour = (e.tour + 1) % (this.dress.size > 5 ? 3 : 1); if (e.tour && e.pose && !e.ec) return; e.pose = 1;
    const g = e.m.geometry, P = g.attributes.position, K = g.attributes.aK, s = b.T.titan ? 4 : b.T.geant ? 2.6 : b.T.char ? 2.4 : b.cav ? 1.72 : 1, fo = (b.cav || b.T.char ? 1.3 : b.civ || L.length < 2 ? 1.45 : 1) * e.k * (1 + 1.1 * e.ec), m = s * 2.3, y = b.civ ? .22 : .10;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const a of L) { if (a.x < x0) x0 = a.x; if (a.x > x1) x1 = a.x; if (a.z < z0) z0 = a.z; if (a.z > z1) z1 = a.z; } x0 -= m; x1 += m; z0 -= m; z1 += m; const pu = (x1 - x0) / (MA - 1), pv = (z1 - z0) / (MA - 1);
    for (let j = 0, i = 0; j < MA; j++) for (let k = 0; k < MA; k++, i++) { const x = x0 + k * pu, z = z0 + j * pv; let r = 1; for (const a of L) { const d = ((a.x - x) ** 2 + (a.z - z) ** 2) / (s * s); if (d < 5.2) r *= 1 - .86 * (Math.exp(-d) - .0055); } r = 1 - r; K.array[i] = r > 0 ? r * r * (3 - 2 * r) * fo : 0; P.setXYZ(i, x, hauteur(x, z) + y, z); } P.needsUpdate = K.needsUpdate = true;
    if (Math.random() < dt * (.45 + 3 * e.ec) * e.k) { const a = L[Math.random() * L.length | 0], x = a.x + (Math.random() - .5) * s * 1.4, z = a.z + (Math.random() - .5) * s * 1.4; this.fx.un(x, hauteur(x, z) + .2, z, 0, .5 + Math.random() * .4, 0, 1.5, 0, .028, .010, 2.6, 1.7, .6, .7); }
  },
};
