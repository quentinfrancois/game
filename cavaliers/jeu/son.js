// Bande-son : musiques qui suivent la bataille, vrais galops, mêlée, armes et cris.
const base = new URL('../sons/', import.meta.url);
const LIENS = { // bruit demandé : [échantillons], volume, écart de hauteur, délai minimal
  fer: [['fer1', 'fer2', 'fer3', 'fer4', 'fer5', 'fer6', 'fer7', 'fer8'], .42, .16, .055], bouclier: [['bouclier'], .55, .15, .09], souffle: [['souffle1', 'souffle2', 'souffle3'], .28, .2, .06], lourd: [['lourd1', 'lourd2'], .6, .12, .12],
  arc: [['arc'], .34, .15, .05], impact: [['impact1', 'impact2', 'impact3'], .42, .2, .05], cri: [['cri1', 'cri2', 'cri3'], .42, .16, .14], corps: [['corps'], .5, .2, .09], hennir: [['hennir1'], .42, .14, 1.1],
  chute: [['chute'], .95, .12, .25], pierre: [['chute'], .22, .25, .16], charge: [['charge'], .8, .05, 2.5], hourra: [['hourra'], .7, .03, 3], volee: [['volee'], .5, .08, 1.4], valider: [['valider'], .4, .06, .05], or: [['or'], .5, .05, .2],
};
export class Son {
  constructor() { this.muet = false; this.der = {}; this.oreille = [0, 0, 40, 0]; this.vMus = .7; this.vFx = .9; this.boucles = {}; this.piste = null; this.calme = 0; this.feu = 0; try { const r = JSON.parse(localStorage.getItem('valorne-sons') || '{}'); if (r.m >= 0) this.vMus = r.m; if (r.f >= 0) this.vFx = r.f; } catch { } }
  ouvrir() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A();
    this.sortie = c.createGain(); this.sortie.gain.value = this.muet ? 0 : 1; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; this.sortie.connect(k).connect(c.destination); this.mus = c.createGain(); this.fx = c.createGain(); this.mus.connect(this.sortie); this.fx.connect(this.sortie); this.regler();
    const n = c.sampleRate * 2, b = this.bruit = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // deux platines : l'une joue, l'autre prend le relais en fondu
    this.platines = [0, 1].map(() => { const e = new Audio(); e.loop = true; e.preload = 'auto'; const g = c.createGain(); g.gain.value = 0; try { c.createMediaElementSource(e).connect(g).connect(this.mus); } catch { } return { e, g }; }); this.pl = 0;
    const veut = this.veut || 'titre'; this.veut = null; this.musique(veut, .8); const p2 = this.platines[1 - this.pl]; p2.e.src = new URL('trot.mp3', base).href; p2.e.play().then(() => { if (p2 !== this.platines[this.pl]) p2.e.pause(); }).catch(() => { });
    const son = async f => c.decodeAudioData(await (await fetch(new URL(f, base))).arrayBuffer());
    Promise.all([fetch(new URL('bruitages.json', base)).then(r => r.json()), son('bruitages.mp3')]).then(([t, b]) => { this.table = t; this.banque = b; }).catch(() => { });
    for (const f of ['galop', 'trot', 'melee', 'marche']) son(f + '.mp3').then(b => { const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.(); s.buffer = b; s.loop = true; s.loopStart = .03; s.loopEnd = b.duration - .03; g.gain.value = 0; p ? s.connect(g).connect(p).connect(this.fx) : s.connect(g).connect(this.fx); s.start(0, Math.random() * b.duration); this.boucles[f] = { s, g, p }; }).catch(() => { });
    const v = c.createBufferSource(); v.buffer = b; v.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 340; f.Q.value = .6; const g = c.createGain(); g.gain.value = .022; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .09; lg.gain.value = .014; l.connect(lg).connect(g.gain); l.start(); v.connect(f).connect(g).connect(this.fx); v.start();
  }
  regler(m, f) { if (m !== undefined) this.vMus = m; if (f !== undefined) this.vFx = f; if (this.c) { const t = this.c.currentTime; this.mus.gain.setTargetAtTime(this.vMus * .62, t, .05); this.fx.gain.setTargetAtTime(this.vFx, t, .05); } try { localStorage.setItem('valorne-sons', JSON.stringify({ m: this.vMus, f: this.vFx })); } catch { } }
  couper(m) { this.muet = m; if (this.sortie) this.sortie.gain.setTargetAtTime(m ? 0 : 1, this.c.currentTime, .05); }
  veille(p) { if (!this.c) return; p ? this.c.suspend?.() : this.c.resume?.(); const e = this.platines[this.pl].e; p ? e.pause() : e.play().catch(() => { }); }
  musique(nom, T = 2.6) { if (!this.c) { this.veut = nom; return; } if (this.piste === nom) return; this.reprise ??= {}; const A = this.platines[this.pl]; if (this.piste) this.reprise[this.piste] = A.e.currentTime; this.piste = nom; const t = this.c.currentTime; A.g.gain.cancelScheduledValues(t); A.g.gain.setTargetAtTime(0, t, T / 3.2); clearTimeout(A.fin); A.fin = setTimeout(() => A.e.pause(), T * 1600);
    this.pl = 1 - this.pl; const B = this.platines[this.pl]; clearTimeout(B.fin); B.e.src = new URL('m-' + nom + '.mp3', base).href; B.e.loop = nom !== 'victoire' && nom !== 'defaite'; const d = this.reprise[nom]; if (d && nom === 'plaine') B.e.addEventListener('loadedmetadata', () => { try { B.e.currentTime = d; } catch { } }, { once: true }); B.e.play().catch(() => { }); B.g.gain.cancelScheduledValues(t); B.g.gain.setTargetAtTime(1, t, T / 3); }
  vol(x, z) { if (x === undefined) return 1; const d = Math.hypot(x - this.oreille[0], z - this.oreille[1]) + this.oreille[2] * .45; return Math.max(0, 1 - d / 115) ** 1.5; }
  pan(x, z) { if (x === undefined) return 0; const [u, v, d, a] = this.oreille; return Math.max(-.8, Math.min(.8, ((x - u) * Math.cos(a) - (z - v) * Math.sin(a)) / (d * .9 + 8))); }
  echantillon(nom, v, r = 1, p = 0, quand = 0) { const i = this.table?.[nom]; if (!i || v < .01) return false; const c = this.c, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + quand; s.buffer = this.banque; s.playbackRate.value = r; g.gain.value = v; const P = p && c.createStereoPanner?.(); if (P) { P.pan.value = p; s.connect(g).connect(P).connect(this.fx); } else s.connect(g).connect(this.fx); s.start(t, Math.max(0, i[0] - .01), i[1] + .05); return true; }
  // nappes continues : galop, trot, pas de l'infanterie, mêlée ; et choix de la musique
  ambiance(o, dt) {
    if (!this.c) return; const t = this.c.currentTime, n = (f, v, r, p = 0) => { const b = this.boucles[f]; if (!b) return; b.g.gain.setTargetAtTime(v, t, .18); if (r) b.s.playbackRate.setTargetAtTime(r, t, .25); b.p?.pan.setTargetAtTime(p, t, .2); };
    n('galop', Math.min(.95, .30 * Math.pow(o.galop, .55)), .90 + .16 * Math.min(1, o.vite / 13), o.panC); n('trot', Math.min(.6, .24 * Math.pow(o.trot, .55)), .82 + .3 * Math.min(1, o.vtrot / 7), o.panC); n('marche', Math.min(.34, .035 * Math.pow(o.marche, .7)), 1.25); n('melee', Math.min(.85, .16 * Math.pow(o.combat, .62)), 1, o.panM);
    if (o.fin) return; if (o.guerre > .9) { this.feu += dt; this.calme = 0; } else { this.calme += dt; if (this.calme > 7) this.feu = 0; } const v = o.demo ? 'titre' : o.assaut && this.feu > .6 ? 'assaut' : this.feu > 1.2 ? 'bataille' : this.calme > 7 || this.piste === 'titre' ? 'plaine' : this.piste; if (this.piste === 'assaut' && v === 'bataille' && this.feu < 25) return; if (v && v !== this.piste) this.musique(v, o.demo ? 1 : v === 'plaine' ? 4.5 : 1.8);
  }
  jouer(k, x, z) {
    if (!this.c || this.muet) return; const t = this.c.currentTime, v = this.vol(x, z), p = this.pan(x, z), R = Math.random; if (v < .03) return;
    const min = LIENS[k]?.[3] ?? 0; if (min && t - (this.der[k] ?? -9) < min) return; this.der[k] = t; if (!this.table) return this.synthese(k, v);
    const L = LIENS[k]; if (L) { const [l, g, e] = L; if (k === 'arc') { this.tirs = (this.tirs || []).filter(q => t - q < .5); this.tirs.push(t); if (this.tirs.length > 5) this.jouer('volee', x, z); } this.echantillon(l[R() * l.length | 0], g * v * (.75 + R() * .5), 1 + (R() - .5) * 2 * e, p); if (k === 'chute') this.note(t, .8, 70, 28, .4 * v); return; }
    switch (k) {
      case 'choc': this.echantillon('corps', .8 * v, .75 + R() * .3, p); this.note(t, .20, 120, 42, .30 * v); if (R() < .45) this.echantillon('cri' + (1 + (R() * 3 | 0)), .42 * v, .85 + R() * .35, p, .03); if (R() < .5) this.echantillon('fer' + (1 + (R() * 8 | 0)), .30 * v, .8 + R() * .3, p); break;
      case 'ordre': this.echantillon('valider', .32, 1 + R() * .1); break;
      case 'cor': this.echantillon('cor', .95, 1); this.echantillon('cor', .8, 1.335, 0, 1.0); this.echantillon('charge', .7, 1, 0, 1.5); break;
      case 'aube': [[1, 0], [1.26, .85], [1.498, 1.7]].forEach(([r, q]) => this.echantillon('cor', .95, r, 0, q)); this.echantillon('cor', .5, .5, 0, 1.7); this.echantillon('hennir1', .5, 1, -.3, 2.2); this.echantillon('charge', .9, .95, 0, 2.6); break;
      case 'tambour': this.echantillon('tambour', .85, 1); this.cuivre(t + .2, 1.6, 73, .10); break;
      case 'pret': this.echantillon('valider', .4, 1.2); this.synthese('pret', .8 * v); break;
      case 'victoire': this.musique('victoire', .8); this.echantillon('hourra', .9, 1, 0, .6); this.echantillon('cor', .7, 1.26, 0, .1); break;
      case 'defaite': this.musique('defaite', 1.2); break;
      default: this.synthese(k, v);
    }
  }
  souffle(t, T, f0, f1, g, q = 1, type = 'bandpass') { const c = this.c, s = c.createBufferSource(); s.buffer = this.bruit; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + T); const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .004); a.gain.exponentialRampToValueAtTime(.0008, t + T); s.connect(f).connect(a).connect(this.fx); s.start(t, Math.random() * 1.5, T + .05); }
  note(t, T, f0, f1, g, type = 'sine', att = .005) { const c = this.c, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + T); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + att); a.gain.exponentialRampToValueAtTime(.0008, t + T); o.connect(a).connect(this.fx); o.start(t); o.stop(t + T + .05); return o; }
  cuivre(t, T, f, g) { const c = this.c, fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(260, t); fl.frequency.linearRampToValueAtTime(1500, t + .18); fl.frequency.linearRampToValueAtTime(700, t + T); const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .10); a.gain.setValueAtTime(g, t + T * .7); a.gain.linearRampToValueAtTime(0, t + T); fl.connect(a).connect(this.fx); for (const [m, d] of [[1, -4], [1, 5], [.5, 0]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * m * .94, t); o.frequency.linearRampToValueAtTime(f * m, t + .10); o.detune.value = d; o.connect(fl); o.start(t); o.stop(t + T + .05); } }
  synthese(k, v) { // sons fabriqués à la volée, en complément ou si les fichiers manquent
    const t = this.c.currentTime, r = Math.random;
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
