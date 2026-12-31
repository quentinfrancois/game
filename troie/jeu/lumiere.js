// La lumière du jour et de la nuit, partagée par toutes les matières : l'ombre des nuages, le relief de la prairie, le lointain.
import * as THREE from '../lib/three.module.min.js';

export const SOLEIL = new THREE.Vector3(-.78, .53, -.40).normalize();
// uNv : le glissement des nuages (x, z), l'hiver, la nuit. Posé sur chaque matière par brume.js
export const LUMIERE = { uNv: { value: new THREE.Vector4() } };

const f3 = v => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`;
export const SO = f3(SOLEIL), AZ = `vec2(${(SOLEIL.x / Math.hypot(SOLEIL.x, SOLEIL.z)).toFixed(4)},${(SOLEIL.z / Math.hypot(SOLEIL.x, SOLEIL.z)).toFixed(4)})`;

// Les nuages : 1 en plein soleil, 0 sous un nuage. Leur ombre laisse toujours passer près de la moitié du soleil (ombres.js) : en plein jour, on doit tout voir. De larges nappes aux bords doux, sans image à lire ; w est un point du monde, suivi vers le soleil jusqu'au sol
export const NUEE = `
#ifndef NUEE
#define NUEE
uniform vec4 uNv;
float nuee(vec3 w){ vec2 p = (w.xz-w.y*${SO}.xz/${SO}.y+uNv.xy)*.036; p += .9*sin(p.yx*vec2(.83,.71)+vec2(1.7,.4)); vec3 q = sin(vec3(p.x*1.02+.3, p.y*.91+1.1, p.x*.47-p.y*.39+2.2)); return smoothstep(-.70, .15, q.x*q.y+.55*q.z); }
#endif
`;
