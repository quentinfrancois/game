// La cadence : l'écran bat à intervalles fixes, mais l'horloge du navigateur arrondit et tremble d'une image à l'autre.
// On rend au jeu des pas réguliers, calés sur ce battement, sans jamais avancer ni retarder sur le vrai temps.
const BATTEMENTS = [1 / 144, 1 / 120, 1 / 90, 1 / 60, 1 / 50, 1 / 30], N = 32;

export class Cadence {
  constructor() { this.L = new Float32Array(N).fill(1 / 60); this.i = 0; this.T = 1 / 60; this.reste = 0; this.tri = new Float32Array(N); }
  // vrai : temps écoulé depuis l'image précédente ; rend le temps que l'image doit faire vivre
  lire(vrai) {
    if (vrai > .1) { this.reste = 0; return .1; } this.L[this.i++ % N] = vrai;
    // le battement, c'est l'écart des images à l'heure : celles qui sont en retard en durent deux ou trois
    if (this.i % 8 === 0) { const t = this.tri; t.set(this.L); t.sort(); const b = t[5]; this.T = BATTEMENTS.find(p => Math.abs(b / p - 1) < .08) || 0; }
    const T = this.T; if (!T) return vrai; const n = Math.max(1, Math.round(vrai / T)); if (Math.abs(vrai / (n * T) - 1) > .3) { this.reste = 0; return vrai; }
    const r = this.reste + vrai - n * T, c = Math.min(T * .05, Math.max(-T * .05, r * .1)); this.reste = Math.min(T, Math.max(-T, r - c)); return n * T + c;
  }
}

// le sol qui gronde : un balancement vif mais continu ; un tirage au hasard à chaque image se lirait comme une saccade
let phase = 0;
export function trembler(dt, force) { phase += dt; const f = Math.max(0, force - .12); return f ? [f * (.30 * Math.sin(phase * 71) + .20 * Math.sin(phase * 43 + 1.3)), f * (.28 * Math.sin(phase * 59 + .7) + .22 * Math.sin(phase * 37 + 2.1))] : [0, 0]; }
