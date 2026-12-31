// Le noir des terres inconnues : tout ce que les tiens n'ont jamais vu reste caché, et s'éclaire pas à pas quand ils avancent.
// Une petite carte (une case tous les quatre mètres) est lue par toutes les matières du jeu, au moment où elles posent le lointain.
import * as THREE from '../lib/three.module.min.js';
import { LUMIERE, NUEE, SO, AZ } from './lumiere.js'; import { ILE } from './chapitre.js'; import { paroi } from './parois.js';

const LX = 262, LZ = 356, G = 4, W = LX * 2 / G, H = LZ * 2 / G, N = W * H;
const but = new Uint8Array(N), vif = new Float32Array(N), oct = new Uint8Array(N), carre = new THREE.DataTexture(oct, W, H, THREE.RedFormat); carre.minFilter = carre.magFilter = THREE.LinearFilter; carre.generateMipmaps = false; carre.needsUpdate = true;
const U = { uBrume: { value: carre }, uBrumeP: { value: new THREE.Vector4(0, 0, 0, 0) } };
const doux = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- la même ombre pour toutes les matières ---------- */
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth; varying vec3 vBrume;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\nvFogDepth = - mvPosition.z; vBrume = cameraPosition + mvPosition.xyz*mat3(viewMatrix);\n#endif';
C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', `varying float vFogDepth; varying vec3 vBrume; uniform sampler2D uBrume; uniform vec4 uBrumeP;
float brH(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
float brN(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f*(3.-2.*f); return mix(mix(brH(i),brH(i+vec2(1.,0.)),f.x),mix(brH(i+vec2(0.,1.)),brH(i+vec2(1.,1.)),f.x),f.y); }`);
// Le lointain : l'air se charge vers l'horizon, doré du côté du soleil, bleuté à l'opposé ; vu d'en haut, il reste limpide.
// Une terre inconnue est noire vue du ciel. Au ras du sol, elle se perd dans la brume : le noir y mangeait les montagnes et le ciel en plein jour.
// Ce qui est haut et lointain en sort peu à peu, à la même hauteur que les falaises (SOMMETS dans nature.js) : sinon la cité du fond paraît découpée dans du papier
C.fog_fragment = `#ifdef USE_FOG
{ vec3 vB = vBrume-cameraPosition; vB /= max(.01, length(vB)); float ras = smoothstep(-.50,-.12,vB.y), so = .5+.5*dot(normalize(vB.xz+1e-4), ${AZ}), jour = 1.-uNv.w;
 vec3 cB = fogColor*mix(vec3(1.), mix(vec3(.80,.90,1.03), vec3(1.06,1.,.90), so), jour)+(brH(gl_FragCoord.xy)-.5)*.009; float fB = (1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth))*mix(.25,1.,ras);
 gl_FragColor.rgb = mix(gl_FragColor.rgb, cB, fB);
 if(uBrumeP.x > .001){ float bv = texture2D(uBrume, (vBrume.xz+vec2(${LX}.,${LZ}.))/vec2(${LX * 2}.,${LZ * 2}.)).r, hors = max(step(${LX}.,abs(vBrume.x)), step(${LZ}.,abs(vBrume.z))); vec3 bc = cB*ras*mix(1., .90+.10*smoothstep(-.12,.03,vB.y), jour); bc = mix(bc, gl_FragColor.rgb, (1.-hors)*ras*max(.22*smoothstep(.0,.10,vB.y), .94*smoothstep(2.,46.,vBrume.y)*smoothstep(60.,170.,vFogDepth)));
  if(hors > .5) bv = max(bv, ras*(1.-(1.-bv)*smoothstep(.15,.015,vB.y)));
  if(bv > .985) bc = gl_FragColor.rgb; else if(bv > .02){ vec2 bp = vBrume.xz*.085; float bt = uBrumeP.y; float bn = brN(bp+vec2(bt*.10,bt*.06))*.62+brN(bp*2.7-vec2(bt*.16,-bt*.09))*.38; float bs = brN(bp*7.+vec2(-bt*.22,bt*.17)), bk = smoothstep(.10,.94, bv+(1.-hors)*((bn-.5)*.95*(1.-bv)*(.4+bv*1.6)+(bs-.5)*.16*(1.-bv))); bc = mix(bc, gl_FragColor.rgb, bk*mix(bk,1.,ras))+(1.-hors)*(1.-ras)*vec3(.13,.15,.18)*bk*(1.-bk)*(.10+1.9*bn*bn)*(1.-.7*uBrumeP.z); }
  gl_FragColor.rgb = mix(gl_FragColor.rgb, bc, uBrumeP.x); } }
#endif`;
C.fog_pars_fragment = C.fog_pars_fragment.replace('varying vec3 vBrume;', 'varying vec3 vBrume;\n#endif' + NUEE + '#ifdef USE_FOG\n');
// chaque matière reçoit la carte en plus de ses propres réglages
Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', {
  configurable: true, get() { return this._brume ??= envelopper(this._obc); }, set(f) { this._obc = f; this._brume = null; },
});
function envelopper(f) { const w = function (s, r) { f?.call(this, s, r); Object.assign(s.uniforms, U, LUMIERE); }; w.toString = () => 'b' + (f ? f.toString() : ''); return w; }

/* ---------- la carte ---------- */
const cel = (x, z) => { const i = Math.floor((x + LX) / G), j = Math.floor((z + LZ) / G); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
// personne ne monte sur les falaises : la roche et le bord du plateau se découvrent avec la terre qui est à leur pied
const LIEN = new Int32Array(N).fill(-1), PART = new Float32Array(N); if (!ILE) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let x = (i + .5) * G - LX, z = (j + .5) * G - LZ; const d0 = paroi(x, z); if (d0 > 5 || d0 < -84) continue; for (let n = 0; n < 60; n++) { const e = 9 - paroi(x, z); if (e < .5) break; const gx = paroi(x + 2, z) - paroi(x - 2, z), gz = paroi(x, z + 2) - paroi(x, z - 2), l = Math.hypot(gx, gz) || 1, q = Math.min(3, e); x += gx / l * q; z += gz / l * q; } const k = cel(x, z); if (k >= 0) { LIEN[j * W + i] = k; PART[j * W + i] = 1 - doux(-d0, 40, 84); } }
let bouge = false, sale = true, force = 0; const toile = document.createElement('canvas'); toile.width = W; toile.height = H; const tx = toile.getContext('2d'), im = tx.createImageData(W, H);
export const brume = { carre,
  toile, W, H,
  get active() { return force > .5; },
  // vrai si l'endroit a déjà été vu
  connu(x, z) { const k = cel(x, z); return k >= 0 && but[k] > 110; },
  vu(x, z) { if (force < .5) return true; const k = cel(x, z); return k < 0 ? false : but[k] > 110; },
  part() { let n = 0; for (let k = 0; k < N; k++) if (but[k] > 110) n++; return n / N; },
  noircir() { but.fill(0); vif.fill(0); oct.fill(0); bouge = sale = true; },
  devoiler(x, z, r) { const i0 = Math.max(0, Math.floor((x - r - 9 + LX) / G)), i1 = Math.min(W - 1, Math.floor((x + r + 9 + LX) / G)), j0 = Math.max(0, Math.floor((z - r - 9 + LZ) / G)), j1 = Math.min(H - 1, Math.floor((z + r + 9 + LZ) / G)); let n = 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot((i + .5) * G - LX - x, (j + .5) * G - LZ - z), v = 255 * (1 - doux(d, r - 9, r + 8)), k = j * W + i; if (v > but[k]) { if (but[k] <= 110 && v > 110) n++; but[k] = v; bouge = true; } } return n; },
  zone(f) { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (f((i + .5) * G - LX, (j + .5) * G - LZ)) but[j * W + i] = 255; bouge = true; },
  net() { for (let k = 0; k < N; k++) vif[k] = but[k]; bouge = sale = true; },
  // l'image suit la connaissance, en fondu
  maj(dt, voulue, nuit) {
    force += Math.sign(voulue - force) * Math.min(Math.abs(voulue - force), dt * 1.6); U.uBrumeP.value.set(force, (U.uBrumeP.value.y + dt) % 4000, nuit, 0); if (!bouge) return; const p = 235 * dt; let encore = false;
    for (let k = 0; k < N; k++) { const d = but[k] - vif[k]; if (d) { vif[k] = Math.abs(d) <= p ? but[k] : vif[k] + Math.sign(d) * p; oct[k] = vif[k]; if (vif[k] !== but[k]) encore = true; } else oct[k] = vif[k]; } for (let k = 0; k < N; k++) if (LIEN[k] >= 0) oct[k] = Math.max(oct[k], vif[LIEN[k]] * PART[k]); bouge = encore; carre.needsUpdate = true; sale = true;
  },
  poser(v) { force = v; U.uBrumeP.value.x = v; },
  // la petite carte porte le même noir
  dessin() { if (sale) { sale = false; const D = im.data; for (let k = 0; k < N; k++) { D[k * 4] = 7; D[k * 4 + 1] = 5; D[k * 4 + 2] = 4; D[k * 4 + 3] = 255 * (1 - doux(vif[k] / 255, .25, .8)); } tx.putImageData(im, 0, 0); } return toile; },
  // en mémoire : des longueurs, une fois sur deux inconnues puis connues
  photo() { const L = []; let v = 0, n = 0; for (let k = 0; k < N; k++) { const q = but[k] > 110 ? 1 : 0; if (q === v) n++; else { L.push(n.toString(36)); v = q; n = 1; } } L.push(n.toString(36)); return L.join(','); },
  relire(s) { but.fill(0); let k = 0, v = 0; for (const t of String(s).split(',')) { const n = parseInt(t, 36) || 0; if (v) but.fill(255, k, k + n); k += n; v = 1 - v; } // un bord doux
    const c = Uint8Array.from(but); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const o = j * W + i; if (!c[o] && (c[o - 1] || c[o + 1] || c[o - W] || c[o + W])) but[o] = 100; } this.net(); },
};

/* ---------- ce que voient les tiens ---------- */
let dansEnceinte = () => false, TROIE = { x: 0, z: -250 }; export const lierCarte = o => { ({ dansEnceinte, TROIE } = o); };
export const Eclaireurs = {
  // au premier jour : la cité, ses abords et la mer derrière elle
  premierRegard() { brume.noircir(); brume.zone(this.gb ? () => true : this.grec ? (x, z) => dansEnceinte(x, z, 1) || z > 250 && Math.abs(x) < 128 : (x, z) => dansEnceinte(x, z, 0) || Math.hypot(x - TROIE.x, z - TROIE.z) < 106); for (const b of this.batis) if (b.camp) { b.vuB = true; brume.devoiler(b.x, b.z, b.genre === 'fort' ? 58 : 30); } if (this.debarque) this.montrerFalaise_(); this.regT = 0; this.regarder(1, true); brume.net(); },
  // une troupe éclaire autour d'elle ; en exploration, un char ou un cavalier voient plus loin, et l'on voit mieux de haut
  champVu(b) { let r = b.civ ? 24 : b.cav ? 36 : 30; if (b.T.hero) r += 5; if (!b.civ && b.mode === 'explore') r += 7; if (this.veille) r *= .82; if (b.enAir) r += 20; return b.haut || b.perche === 'haut' ? r * 1.5 : r; },
  regarder(dt, tous) {
    this.regT = (this.regT || 0) - dt; if (this.regT > 0) return; this.regT = .22; let n = 0; if (this.acte >= 3 && !this.vuTroie) { this.vuTroie = true; brume.devoiler(TROIE.x, TROIE.z, 128); brume.devoiler(0, -150, 60); }
    for (const b of this.bats) { if (!b.camp || b.cache || b.decor || !b.membres.length) continue; const [x, z] = b.centre(); if (!tous && b.vuX !== undefined && Math.hypot(b.vuX - x, b.vuZ - z) < 2.2) continue; b.vuX = x; b.vuZ = z; n += brume.devoiler(x, z, this.champVu(b)); }
    for (const b of this.batis) if (b.camp && b.pret && !b.vuB) { b.vuB = true; n += brume.devoiler(b.x, b.z, b.genre === 'tourGuet' || b.genre === 'tourCatapulte' || b.tourDe ? 62 : b.genre === 'avantposte' ? 48 : b.genre === 'fort' ? 58 : 28); }
    if (n && this.decouvert_) this.decouvert_(n);
  },
};
