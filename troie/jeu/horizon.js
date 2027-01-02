// L'horizon d'une scène : au loin, la mer et le ciel se perdent dans la même brume, plus claire sous l'astre. Sans elle, la mer s'arrêtait sur un trait.
// Un ruban autour de la caméra, à quatre cents mètres : les monts et les îles en sortent à demi, tout ce qui est plus près passe devant.
import * as THREE from '../lib/three.module.min.js';
import { uni } from './nature.js';
import { temps } from './troupes.js';

const L = 420, N = 96, E = [-.14, -.05, -.022, -.010, -.004, 0, .005, .012, .025, .045, .075, .12, .19, .30]; // les hauteurs du ruban, serrées autour de la ligne
export class Horizon {
  // fond : la couleur de la brume ; astre : ce qu'y ajoute la lune ou le soleil ; haut : jusqu'où elle monte ; force
  constructor(sc, { fond, astre, haut = .05, force = .95 }) {
    const P = [], I = [], K = E.length; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; for (const e of E) P.push(Math.sin(a), e, Math.cos(a)); if (i) for (let j = 0; j < K - 1; j++) { const o = (i - 1) * K + j; I.push(o, o + 1, o + K + 1, o, o + K + 1, o + K); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.sc = sc;
    const e = this.e = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uSo: uni.soleil, uT: temps, uBr: uni.bruit, uF: { value: new THREE.Vector3(...fond) }, uA: { value: new THREE.Vector3(...astre) }, uH: { value: new THREE.Vector2(haut, force) } },
      vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*viewMatrix*vec4(cameraPosition+position*${L}., 1.); }`,
      fragmentShader: `uniform vec3 uSo, uF, uA; uniform vec2 uH; uniform float uT; uniform sampler2D uBr; varying vec3 vD;
void main(){ float a = atan(vD.x, vD.z), y = vD.y, n = texture2D(uBr, vec2(a*.55+uT*.0006, .31)).g*.65+texture2D(uBr, vec2(a*1.9-uT*.0010, .67+y*1.4)).b*.35, h = uH.x*(.35+1.35*n), k = y > 0. ? exp(-pow(y/h, 1.2)) : exp(y/.011); vec2 d = normalize(vD.xz), s = normalize(uSo.xz); float q = acos(clamp(dot(d,s), -1., 1.));
 // des bancs plus épais flottent à mi-hauteur
 float b = smoothstep(.50, .70, texture2D(uBr, vec2(a*1.3+uT*.0004, y*4.2+.13)).g)*smoothstep(0., .02, y)*smoothstep(h*3.4, h*.8, y); k = max(k, b*.55);
 gl_FragColor = vec4(uF+uA*(exp(-q*q*26.)+.35*exp(-q*q*3.)), k*uH.y);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); e.frustumCulled = false; e.renderOrder = 2.5; sc.add(e);
  }
  fermer() { this.sc.remove(this.e); this.e.geometry.dispose(); this.e.material.dispose(); }
}
