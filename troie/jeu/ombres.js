// Ombres du décor : calculées une seule fois pour toute la carte, puis relues telles quelles.
// Quand la caméra bouge, rien n'est recalculé : plus de tremblement, et les ombres lointaines sont toujours là.
import * as THREE from '../lib/three.module.min.js';
import { NUEE } from './lumiere.js';

export const OMB = { uSt: { value: null }, uSd: { value: null }, uMs: { value: new THREE.Matrix4() }, uTs: { value: new THREE.Vector2(1, 1) }, uCo: { value: .002 } };
// ajoute la lecture des ombres fixes à une matière ; « repos » : position sans le vent, pour que rien ne vacille
// « corps » : un homme ne reçoit pas l'ombre de ses propres membres. La carte est trop large pour elles : à chaque pas, elles clignotaient sur lui
// ombreVive : la carte des unités, neuf lectures filtrées par la puce graphique, un bord large de cinq points, égal partout. Il glisse au lieu de sauter
export function ombrer(s, repos, corps) {
  Object.assign(s.uniforms, OMB);
  s.vertexShader = s.vertexShader.replace('#include <shadowmap_pars_vertex>', '#include <shadowmap_pars_vertex>\n#ifdef USE_SHADOWMAP\nvarying vec3 vOs; varying float vNu; uniform mat4 uMs;\n#endif' + NUEE)
    .replace('#include <shadowmap_vertex>', `#ifdef USE_SHADOWMAP\n${repos ? `worldPosition.xyz = ${repos};` : ''}\n#endif\n#include <shadowmap_vertex>\n#ifdef USE_SHADOWMAP\nvOs = (uMs*vec4(worldPosition.xyz+shadowWorldNormal*.20, 1.)).xyz; vNu = mix(.12, 1., nuee(worldPosition.xyz));\n#endif`);
  s.fragmentShader = (corps ? '#define CORPS\n' : '') + s.fragmentShader.replace('#include <shadowmap_pars_fragment>', THREE.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow(', 'float getShadowAncien(') + `
#ifdef USE_SHADOWMAP
varying vec3 vOs; varying float vNu; uniform highp sampler2DShadow uSt, uSd; uniform vec2 uTs; uniform float uCo;
float ombreFixe(){ vec3 c = vOs; if(c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. || c.z > 1.) return 1.; vec2 t = uTs; float s = texture(uSt, c)*2.; s += texture(uSt, c+vec3(t.x*1.1,t.y*.5,0.)); s += texture(uSt, c+vec3(-t.x*.5,t.y*1.1,0.)); s += texture(uSt, c+vec3(-t.x*1.1,-t.y*.5,0.)); s += texture(uSt, c+vec3(t.x*.5,-t.y*1.1,0.)); return s/6.; }
float ombreVive(vec2 ta, float biais, vec4 co){ float s = ombreFixe(); if(s < .02) return s; vec3 p = co.xyz/co.w; p.z += biais;
#ifdef CORPS
 p.z -= uCo;
#endif
 if(p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1. || p.z > 1.) return s;
#ifdef LOIN
 return min(s, texture(uSd, p));
#else
 vec2 g = p.xy*ta-.5, f = fract(g), b = floor(g)+.5, t = 1./ta, w0 = 2.-f, w2 = 1.+f; vec2 a0 = (b-2.+1./w0)*t, a1 = (b+.5)*t, a2 = (b+2.+f/w2)*t;
 float d = w0.y*(w0.x*texture(uSd, vec3(a0.x,a0.y,p.z)) + 2.*texture(uSd, vec3(a1.x,a0.y,p.z)) + w2.x*texture(uSd, vec3(a2.x,a0.y,p.z)))
  + 2.*(w0.x*texture(uSd, vec3(a0.x,a1.y,p.z)) + 2.*texture(uSd, vec3(a1,p.z)) + w2.x*texture(uSd, vec3(a2.x,a1.y,p.z)))
  + w2.y*(w0.x*texture(uSd, vec3(a0.x,a2.y,p.z)) + 2.*texture(uSd, vec3(a1.x,a2.y,p.z)) + w2.x*texture(uSd, vec3(a2,p.z)));
 return min(s, d/25.);
#endif
}
float getShadow(sampler2D m, vec2 ta, float inte, float biais, float ray, vec4 co){ return ombreVive(ta, biais, co)*vNu; }
#endif`).replace('#include <lights_fragment_begin>', LUM);
}
const LUM = THREE.ShaderChunk.lights_fragment_begin.replace('getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, ', 'vNu*ombreVive( directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, ');
// la carte des unités garde sa profondeur, que la puce graphique sait comparer et adoucir toute seule
export function poserCarte(r, sol, taille) {
  const o = sol.shadow; o.mapSize.set(taille, taille); o.map?.dispose(); const d = new THREE.DepthTexture(taille, taille, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
  o.map = new THREE.WebGLRenderTarget(taille, taille, { depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); OMB.uSd.value = d;
  const a = r.getRenderTarget(); r.setRenderTarget(o.map); r.clear(true, true, false); r.setRenderTarget(a); // vide et prête : le reflet peut la lire avant qu'on y dessine
}

export class OmbresFixes {
  constructor(r, S, taille, foret) {
    this.r = r; this.foret = foret; const W = this.W = Math.min(taille, r.capabilities.maxTextureSize), n = Math.hypot(S.x, S.z); this.R = new THREE.Vector3(S.z / n, 0, -S.x / n); this.U = new THREE.Vector3().crossVectors(S, this.R); const hx = 392, hy = 292, H = this.H = Math.round(W * hy / hx);
    const c = this.cam = new THREE.OrthographicCamera(-hx, hx, hy, -hy, 1, 1040); c.position.copy(S).multiplyScalar(510); c.lookAt(0, 0, 0); c.updateMatrixWorld(); this.hx = hx; this.hy = hy;
    const d = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(W, H, { depthTexture: d, format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    OMB.uSt.value = d; OMB.uTs.value.set(1 / W, 1 / H); OMB.uMs.value.makeTranslation(.5, .5, .5 - .00055).multiply(new THREE.Matrix4().makeScale(.5, .5, .5)).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    this.sc = new THREE.Scene(); this.sc.matrixWorldAutoUpdate = false; this.mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); this.bois = foret.fantomes(this.sc); this.sale = 'tout'; this.att = 0;
  }
  // un objet du décor ne bouge plus : son ombre entre dans la carte fixe
  fixer(o) { o.updateWorldMatrix(true, true); o.traverse(m => { if (!m.isMesh || !m.castShadow || m.userData.mobile) return; const p = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, this.mat, m.count) : new THREE.Mesh(m.geometry, this.mat); if (m.isInstancedMesh) p.instanceMatrix = m.instanceMatrix; p.frustumCulled = false; p.matrixAutoUpdate = p.matrixWorldAutoUpdate = false; p.matrixWorld.copy(m.matrixWorld); this.sc.add(p); m.castShadow = false; m.userData.fixe = p; }); this.salir(o); }
  liberer(o) { o.traverse(m => { if (m.userData.fixe) { this.sc.remove(m.userData.fixe); m.userData.fixe = null; m.castShadow = true; } }); this.salir(o); }
  salir(o, r = 34) { if (this.sale === 'tout') return; const x = o.x ?? o.matrixWorld.elements[12], y = o.y ?? o.matrixWorld.elements[13], z = o.z ?? o.matrixWorld.elements[14], u = this.R.x * x + this.R.z * z, v = this.U.x * x + this.U.y * y + this.U.z * z, b = this.sale; this.sale = b ? [Math.min(b[0], u - r), Math.min(b[1], v - r), Math.max(b[2], u + r), Math.max(b[3], v + r)] : [u - r, v - r, u + r, v + r]; }
  maj(dt) {
    if (!this.sale) return; this.att -= dt; if (this.att > 0 && this.sale !== 'tout') return; this.att = .6; const r = this.r, rt = this.rt, b = this.sale; this.sale = null; let z = null; if (b !== 'tout') { z = b; const X = v => (v / this.hx + 1) / 2 * this.W, Y = v => (v / this.hy + 1) / 2 * this.H, x0 = Math.max(0, Math.floor(X(b[0]))), y0 = Math.max(0, Math.floor(Y(b[1]))), x1 = Math.min(this.W, Math.ceil(X(b[2]))), y1 = Math.min(this.H, Math.ceil(Y(b[3]))); if (x1 <= x0 || y1 <= y0) return; rt.scissorTest = true; rt.scissor.set(x0, y0, x1 - x0, y1 - y0); } else { rt.scissorTest = false; rt.scissor.set(0, 0, this.W, this.H); }
    this.foret.semerFantomes(this.bois, z, this.R, this.U); const a = r.getRenderTarget(), auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.clear(true, true, false); const ac = r.autoClear; r.autoClear = false; r.render(this.sc, this.cam); r.autoClear = ac; r.setRenderTarget(a); r.shadowMap.autoUpdate = auto;
  }
}
// la petite carte d'ombres des unités suit la caméra par pas entiers, dans l'axe du soleil : elle ne glisse jamais
// le soleil est bas : vu de lui, le sol est écrasé. La carte prend cette forme, et ses points deviennent presque deux fois plus fins
const NIV = [18, 24, 32, 43, 57, 76, 100];
export function calerSoleil(sol, S, x, y, z, besoin, taille, etat) {
  let l = etat.l || 0; if (!l || besoin > l || besoin < l * .68) l = etat.l = NIV.find(v => v >= besoin * 1.08) || NIV[NIV.length - 1]; OMB.uCo.value = 12 * l / taille / 270;
  const h = l * S.y + 9, n = Math.hypot(S.x, S.z), rx = S.z / n, rz = -S.x / n, ux = S.y * rz, uy = S.z * rx - S.x * rz, uz = -S.y * rx, t = 2 * l / taille, k = 2 * h / taille, a = rx * x + rz * z, b = ux * x + uy * y + uz * z, da = Math.round(a / t) * t - a, db = Math.round(b / k) * k - b, X = x + rx * da + ux * db, Y = y + uy * db, Z = z + rz * da + uz * db;
  sol.target.position.set(X, Y, Z); sol.position.set(X + S.x * 150, Y + S.y * 150, Z + S.z * 150); const o = sol.shadow.camera; if (o.right !== l) { o.left = -l; o.right = l; o.bottom = -h; o.top = h; o.near = 20; o.far = 290; o.updateProjectionMatrix(); }
}
