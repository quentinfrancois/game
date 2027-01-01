// La lumière du jour et de la nuit, partagée par toutes les matières : l'ombre des nuages, le relief de la prairie, le lointain.
import * as THREE from '../lib/three.module.min.js';

export const SOLEIL = new THREE.Vector3(-.78, .53, -.40).normalize();
// uNv : le glissement des nuages (x, z), l'hiver, la nuit. Posé sur chaque matière par brume.js
// uAz : le côté du soleil, vu d'en haut. uLa, uLb : ce que devient le lointain à l'opposé du soleil et de son côté ; w resserre cette lueur autour de l'astre
export const LUMIERE = { uNv: { value: new THREE.Vector4() }, uAz: { value: new THREE.Vector2(SOLEIL.x, SOLEIL.z).normalize() }, uLa: { value: new THREE.Vector3(.80, .90, 1.03) }, uLb: { value: new THREE.Vector4(1.06, 1, .90, 1) } };

/* ---------- la course du soleil et de la lune ---------- */
// La mer est au nord : le soleil se lève à gauche de l'écran, passe au fond à midi, se couche à droite. Il suit un vrai cercle, penché comme sous le ciel de Troie, plus haut l'été, plus bas l'hiver.
// Pour jouer, il ne descend jamais jusqu'à l'horizon tant qu'il éclaire : au plus long, une ombre fait deux fois et demie la hauteur de ce qui la porte
const D = Math.PI / 180, MIDI = [52, 60, 48, 43], BAS = .345, bas = (v, m) => { if (v.y >= m) return v; const k = Math.sqrt((1 - m * m) / Math.max(1e-6, v.x * v.x + v.z * v.z)); return v.set(v.x * k, m, v.z * k); };
const cercle = (v, t, a) => v.set(-Math.cos(t * D), Math.sin(t * D) * Math.sin(a * D), -Math.sin(t * D) * Math.cos(a * D));
const li = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
// v : d'où vient la lumière ; ciel : où l'on voit l'astre, qui se lève et se couche pour de bon. h : secondes depuis l'aube, J : durée du jour, N : de la nuit, aube : vrai si une nuit vient de finir
export function course(v, ciel, h, J, N, saison, lune, aube) {
  const a = MIDI[saison]; if (lune) { const q = h < J * .5 ? 1 : Math.min(1, Math.max(0, (h - J) / N)); cercle(v, 52 + 60 * q, 46); if (ciel) ciel.copy(v); return v; }
  const t = 36 + 118 * Math.min(1, h / J); bas(cercle(v, t, a), BAS); if (ciel) bas(cercle(ciel, t - (aube ? 34 * (1 - li(h, 0, 50)) : 0) + 24 * li(h, J - 40, J + 24), a), .01); return v;
}

const f3 = v => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`;
export const SO = f3(SOLEIL), AZ = `vec2(${(SOLEIL.x / Math.hypot(SOLEIL.x, SOLEIL.z)).toFixed(4)},${(SOLEIL.z / Math.hypot(SOLEIL.x, SOLEIL.z)).toFixed(4)})`;

// Les nuages : 1 en plein soleil, 0 sous un nuage. Leur ombre laisse toujours passer près de la moitié du soleil (ombres.js) : en plein jour, on doit tout voir. De larges nappes aux bords doux, sans image à lire ; w est un point du monde, suivi vers le soleil jusqu'au sol
export const NUEE = `
#ifndef NUEE
#define NUEE
uniform vec4 uNv; uniform vec2 uAz;
float nuee(vec3 w){ vec2 p = (w.xz-w.y*${SO}.xz/${SO}.y+uNv.xy)*.036; p += .9*sin(p.yx*vec2(.83,.71)+vec2(1.7,.4)); vec3 q = sin(vec3(p.x*1.02+.3, p.y*.91+1.1, p.x*.47-p.y*.39+2.2)); return smoothstep(-.70, .15, q.x*q.y+.55*q.z); }
#endif
`;
