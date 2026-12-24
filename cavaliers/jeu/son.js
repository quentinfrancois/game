// Tous les sons sont fabriqués à la volée : sabots, cor, fer, flèches, vent.
export class Son {
  constructor() { this.muet = false; this.der = {}; this.oreille = [0, 0, 40]; }
  ouvrir() { if (this.c) { this.c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A(); this.sortie = c.createGain(); this.sortie.gain.value = this.muet ? 0 : .8; const k = c.createDynamicsCompressor(); this.sortie.connect(k).connect(c.destination);
    const n = c.sampleRate * 2, b = this.bruit = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const v = c.createBufferSource(); v.buffer = b; v.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 340; f.Q.value = .6; const g = c.createGain(); g.gain.value = .035; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .09; lg.gain.value = .02; l.connect(lg).connect(g.gain); l.start(); v.connect(f).connect(g).connect(this.sortie); v.start(); }
  couper(m) { this.muet = m; if (this.sortie) this.sortie.gain.setTargetAtTime(m ? 0 : .8, this.c.currentTime, .05); }
  vol(x, z) { if (x === undefined) return 1; const d = Math.hypot(x - this.oreille[0], z - this.oreille[1]) + this.oreille[2] * .5; return Math.max(0, 1 - d / 110) ** 1.5; }
  souffle(t, T, f0, f1, g, q = 1, type = 'bandpass') { const c = this.c, s = c.createBufferSource(); s.buffer = this.bruit; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + T); const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .004); a.gain.exponentialRampToValueAtTime(.0008, t + T); s.connect(f).connect(a).connect(this.sortie); s.start(t, Math.random() * 1.5, T + .05); }
  note(t, T, f0, f1, g, type = 'sine', att = .005) { const c = this.c, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + T); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + att); a.gain.exponentialRampToValueAtTime(.0008, t + T); o.connect(a).connect(this.sortie); o.start(t); o.stop(t + T + .05); return o; }
  cuivre(t, T, f, g) { const c = this.c, fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(260, t); fl.frequency.linearRampToValueAtTime(1500, t + .18); fl.frequency.linearRampToValueAtTime(700, t + T); const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .10); a.gain.setValueAtTime(g, t + T * .7); a.gain.linearRampToValueAtTime(0, t + T); fl.connect(a).connect(this.sortie); for (const [m, d] of [[1, -4], [1, 5], [.5, 0]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * m * .94, t); o.frequency.linearRampToValueAtTime(f * m, t + .10); o.detune.value = d; o.connect(fl); o.start(t); o.stop(t + T + .05); } }
  sabots(n, v, dt) { if (!this.c || this.muet || n < .1) return; this.ac = (this.ac || 0) + dt * Math.min(26, 5 + n * 3.2) * (.5 + v / 14); while (this.ac > 1) { this.ac--; const t = this.c.currentTime + Math.random() * .05, g = Math.min(.22, .05 + n * .013) * (.5 + Math.random() * .6); this.note(t, .11, 95 + Math.random() * 45, 42, g * 1.6); this.souffle(t, .055, 700 + Math.random() * 700, 260, g * .55, 1.2); } }
  jouer(k, x, z) {
    if (!this.c || this.muet) return; const t = this.c.currentTime, v = this.vol(x, z); if (v < .03) return; const min = { fer: .07, arc: .05, choc: .06, impact: .06, pierre: .12, hennir: .7, chute: .3 }[k] || 0; if (t - (this.der[k] || -9) < min) return; this.der[k] = t; const r = Math.random;
    switch (k) {
      case 'fer': { const f = 1500 + r() * 1500; this.note(t, .16, f, f * .97, .035 * v, 'triangle'); this.note(t, .10, f * 1.51, f * 1.48, .022 * v, 'square'); this.souffle(t, .05, 5200, 2600, .08 * v, 2); break; }
      case 'choc': this.note(t, .20, 130, 44, .34 * v); this.souffle(t, .16, 900, 220, .22 * v, .8); break;
      case 'arc': this.note(t, .09, 260, 120, .05 * v, 'triangle'); this.souffle(t + .02, .20, 2600, 900, .05 * v, 2.5); break;
      case 'impact': this.note(t, .07, 190, 80, .10 * v); break;
      case 'pierre': this.note(t, .10, 170, 70, .13 * v); this.souffle(t, .09, 1500, 500, .10 * v, 1); break;
      case 'chute': this.note(t, .9, 78, 28, .5 * v); this.souffle(t, 1.2, 500, 70, .45 * v, .5, 'lowpass'); break;
      case 'feu': this.souffle(t, .7, 300, 1500, .20 * v, .8); break;
      case 'hennir': { const o = this.note(t, .85, 760 + r() * 160, 330, .06 * v, 'sawtooth', .06), l = this.c.createOscillator(), g = this.c.createGain(); l.frequency.value = 17; g.gain.value = 95; l.connect(g).connect(o.frequency); l.start(t); l.stop(t + .9); this.souffle(t + .05, .7, 1700, 800, .05 * v, 2); break; }
      case 'pret': this.note(t, .5, 392, 392, .06 * v, 'triangle'); this.note(t + .11, .6, 587, 587, .06 * v, 'triangle'); break;
      case 'ordre': this.note(t, .10, 330, 300, .05, 'triangle'); break;
      case 'non': this.note(t, .18, 170, 130, .08, 'square'); break;
      case 'tambour': for (const d of [0, .38, .57, .95]) { this.note(t + d, .5, 92, 40, .34); this.souffle(t + d, .12, 420, 120, .14, .7); } this.cuivre(t + .2, 1.5, 73, .12); break;
      case 'cor': this.cuivre(t, .55, 196, .20); this.cuivre(t + .52, 1.9, 294, .24); break;
      case 'aube': this.cuivre(t, .5, 196, .22); this.cuivre(t + .45, .5, 294, .24); this.cuivre(t + .9, 2.4, 392, .28); this.cuivre(t + 1.0, 2.3, 246.9, .16); break;
      case 'victoire': [196, 247, 294, 392].forEach((f, i) => this.cuivre(t + i * .32, i === 3 ? 2.6 : .5, f, .22)); this.cuivre(t + .96, 2.6, 247, .16); break;
      case 'defaite': [220, 196, 165, 110].forEach((f, i) => this.cuivre(t + i * .55, i === 3 ? 2.6 : .7, f, .16)); break;
    }
  }
}
