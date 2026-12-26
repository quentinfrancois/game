// Bande-son : musiques qui suivent la bataille, vrais galops, mêlée, armes et cris.
const base = new URL('../sons/', import.meta.url);
const LIENS = { // bruit demandé : [échantillons], volume, écart de hauteur, délai minimal
  fer: [['fer1', 'fer2', 'fer3', 'fer4', 'fer5', 'fer6', 'fer7', 'fer8'], .42, .16, .055], bouclier: [['bouclier'], .55, .15, .09], souffle: [['souffle1', 'souffle2', 'souffle3'], .28, .2, .06], lourd: [['lourd1', 'lourd2'], .6, .12, .12],
  arc: [['arc'], .34, .15, .05], impact: [['impact1', 'impact2', 'impact3'], .42, .2, .05], cri: [['cri1', 'cri2', 'cri3'], .42, .16, .14], corps: [['corps'], .5, .2, .09], hennir: [['hennir1'], .42, .14, 1.1],
  chute: [['chute'], .95, .12, .25], pierre: [['chute'], .22, .25, .16], charge: [['charge'], .8, .05, 2.5], hourra: [['hourra'], .7, .03, 3], volee: [['volee'], .5, .08, 1.4], valider: [['valider'], .4, .06, .05], or: [['or'], .5, .05, .2],
  hache: [['hache1', 'hache2', 'hache3'], .34, .08, .05], pioche: [['pioche1', 'pioche2', 'pioche3'], .26, .07, .05], marteau: [['marteau1', 'marteau2', 'marteau3'], .26, .08, .05], arbre: [['arbre'], .6, .08, .4], dalle: [['pioche1', 'marteau2', 'depose', 'pioche3'], .20, .22, .05], pieces: [['pieces'], .30, .06, .12], depose: [['depose'], .34, .08, .12], faux: [['souffle1', 'souffle2'], .12, .1, .08], couteau: [['cuir1', 'cuir2', 'depose'], .16, .12, .1], enclume: [['marteau1', 'marteau2', 'marteau3'], .34, .05, .2], tonnerre: [['tonnerre'], .9, .04, .6], foudre: [['foudre1', 'foudre2'], .75, .12, .12], egide: [['egide'], .7, .02, 1], chantier: [['chantier'], .5, .05, .2], villageois: [['bottes'], .5, .08, .2],
};
const TON = { titre: -2, nuit: 0, plaine: -2, bataille: -2, bataille2: 0, assaut: -2, victoire: -2, defaite: -2 }; // demi-tons : la harpe s'accorde à la musique
export class Son {
  constructor() { this.muet = false; this.der = {}; this.oreille = [0, 0, 40, 0]; this.vMus = .7; this.vFx = .9; this.boucles = {}; this.piste = null; this.calme = 0; this.feu = 0; try { const r = JSON.parse(localStorage.getItem('troie-sons') || '{}'); if (r.m >= 0) this.vMus = r.m; if (r.f >= 0) this.vFx = r.f; } catch { } }
  ouvrir() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A();
    this.sortie = c.createGain(); this.sortie.gain.value = this.muet ? 0 : 1; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; this.sortie.connect(k).connect(c.destination); this.mus = c.createGain(); this.fx = c.createGain(); this.mus.connect(this.sortie); this.fx.connect(this.sortie); this.regler();
    const n = c.sampleRate * 2, b = this.bruit = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // deux platines : l'une joue, l'autre prend le relais en fondu
    this.platines = [0, 1].map(() => { const e = new Audio(); e.loop = true; e.preload = 'auto'; const g = c.createGain(); g.gain.value = 0; try { c.createMediaElementSource(e).connect(g).connect(this.mus); } catch { } return { e, g }; }); this.pl = 0;
    const veut = this.veut || 'titre'; this.veut = null; this.musique(veut, .8); const p2 = this.platines[1 - this.pl]; p2.e.src = new URL('marche.mp3', base).href; p2.e.play().then(() => { if (p2 !== this.platines[this.pl]) p2.e.pause(); }).catch(() => { });
    const son = async f => c.decodeAudioData(await (await fetch(new URL(f, base))).arrayBuffer());
    this.banques = {}; for (const f of ['bruitages', 'gestes', 'dieux', 'unites']) Promise.all([fetch(new URL(f + '.json', base)).then(r => r.json()), son(f + '.mp3')]).then(([t, b]) => { this.table = { ...(this.table || {}), ...Object.fromEntries(Object.entries(t).map(([k, v]) => [k, [...v, f]])) }; this.banques[f] = b; }).catch(() => { });
    for (const f of ['galop', 'melee', 'marche', 'oiseaux', 'riviere', 'vent', 'feu', 'mer', 'grillons']) son(f + '.mp3').then(b => { const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.(); s.buffer = b; s.loop = true; s.loopStart = .03; s.loopEnd = b.duration - .03; g.gain.value = 0; p ? s.connect(g).connect(p).connect(this.fx) : s.connect(g).connect(this.fx); s.start(0, Math.random() * b.duration); this.boucles[f] = { s, g, p }; }).catch(() => { });
  }
  regler(m, f) { if (m !== undefined) this.vMus = m; if (f !== undefined) this.vFx = f; if (this.c) { const t = this.c.currentTime; this.mus.gain.setTargetAtTime(this.vMus * .54, t, .05); this.fx.gain.setTargetAtTime(this.vFx, t, .05); } try { localStorage.setItem('troie-sons', JSON.stringify({ m: this.vMus, f: this.vFx })); } catch { } }
  couper(m) { this.muet = m; if (this.sortie) this.sortie.gain.setTargetAtTime(m ? 0 : 1, this.c.currentTime, .05); }
  veille(p) { if (!this.c) return; p ? this.c.suspend?.() : this.c.resume?.(); const e = this.platines[this.pl].e; p ? e.pause() : e.play().catch(() => { }); }
  musique(nom, T = 2.6) { if (!this.c) { this.veut = nom; return; } if (this.piste === nom) return; this.reprise ??= {}; const A = this.platines[this.pl]; if (this.piste) this.reprise[this.piste] = A.e.currentTime; this.piste = nom; const t = this.c.currentTime; A.g.gain.cancelScheduledValues(t); A.g.gain.setTargetAtTime(0, t, T / 3.2); clearTimeout(A.fin); A.fin = setTimeout(() => A.e.pause(), T * 1600);
    this.pl = 1 - this.pl; const B = this.platines[this.pl]; clearTimeout(B.fin); this.fichier = nom === 'bataille' && (this.nBat = (this.nBat || 0) + 1) % 2 === 0 ? 'bataille2' : nom; B.e.src = new URL('m-' + this.fichier + '.mp3', base).href; B.e.loop = nom !== 'victoire' && nom !== 'defaite'; const d = this.reprise[nom]; if (d && nom === 'plaine') B.e.addEventListener('loadedmetadata', () => { try { B.e.currentTime = d; } catch { } }, { once: true }); B.e.play().catch(() => { }); B.g.gain.cancelScheduledValues(t); B.g.gain.setTargetAtTime(1, t, T / 3); }
  vol(x, z) { if (x === undefined) return 1; const d = Math.hypot(x - this.oreille[0], z - this.oreille[1]) + this.oreille[2] * .45; return Math.max(0, 1 - d / 115) ** 1.5; }
  pan(x, z) { if (x === undefined) return 0; const [u, v, d, a] = this.oreille; return Math.max(-.8, Math.min(.8, ((x - u) * Math.cos(a) - (z - v) * Math.sin(a)) / (d * .9 + 8))); }
  echantillon(nom, v, r = 1, p = 0, quand = 0) { const i = this.table?.[nom]; if (!i || v < .01) return false; const c = this.c, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + quand; s.buffer = this.banques[i[2]]; s.playbackRate.value = r; g.gain.value = v; const P = p && c.createStereoPanner?.(); if (P) { P.pan.value = p; s.connect(g).connect(P).connect(this.fx); } else s.connect(g).connect(this.fx); s.start(t, Math.max(0, i[0] - .01), i[1] + .05); return true; }
  // nappes continues : galop, trot, pas de l'infanterie, mêlée ; et choix de la musique
  ambiance(o, dt) {
    if (!this.c) return; const t = this.c.currentTime, n = (f, v, r, p = 0) => { const b = this.boucles[f]; if (!b) return; b.g.gain.setTargetAtTime(v, t, .18); if (r) b.s.playbackRate.setTargetAtTime(r, t, .25); b.p?.pan.setTargetAtTime(p, t, .2); };
    // de près, chaque foulée est jouée une à une ; la nappe de galop ne sert qu'aux grandes chevauchées
    n('galop', Math.min(.42, .085 * Math.pow(Math.max(0, o.galop - 4), .62)), .88 + .14 * Math.min(1, o.vite / 13), o.panC); n('marche', Math.min(.20, .024 * Math.pow(o.marche, .7)), 1.2); n('melee', Math.min(.75, .15 * Math.pow(o.combat, .62)), 1, o.panM);
    // la nature, selon l'endroit que l'on regarde
    const paix = 1 - Math.min(.8, o.combat * .05), haut = Math.min(1, Math.max(0, (o.dist - 14) / 80)); n('oiseaux', (o.chant ?? 1) * (.05 + .20 * o.foret) * paix * (1 - .45 * haut) * (1 - .7 * o.mer) * (1 - o.nuit)); n('riviere', .42 * o.eau * (1 - .45 * haut)); n('mer', .62 * o.mer * (1 - .4 * haut)); n('grillons', .16 * o.nuit * paix * (1 - .5 * haut)); n('vent', .06 + .18 * haut + .05 * o.mer); n('feu', .62 * o.feu * (1 - .3 * haut));
    // un cheval s'ébroue, un mors tinte
    this.calmeCh = (this.calmeCh ?? 5) - dt; if (this.calmeCh <= 0) { this.calmeCh = 5 + Math.random() * 8; if (o.pasC > .4) { const R = Math.random(); this.echantillon(R < .62 ? 'ebroue' + (1 + (Math.random() * 3 | 0)) : 'mors' + (1 + (Math.random() * 3 | 0)), Math.min(.24, .10 + .05 * o.pasC), .92 + Math.random() * .16, o.panC); } }
    if (o.fin) return; if (o.guerre > .9) { this.feu += dt; this.calme = 0; } else { this.calme += dt; if (this.calme > 7) this.feu = 0; } const v = o.demo ? 'titre' : o.nuit > .5 && this.feu <= 1.2 && !o.assaut ? 'nuit' : o.assaut && this.feu > .6 ? 'assaut' : this.feu > 1.2 ? 'bataille' : this.calme > 7 || this.piste === 'titre' || this.piste === 'nuit' ? 'plaine' : this.piste; if (this.piste === 'assaut' && v === 'bataille' && this.feu < 25) return; if (v && v !== this.piste) this.musique(v, o.demo ? 1 : v === 'plaine' ? 4.5 : 1.8);
  }
  // une foulée : terre, pierre ou eau, plus lourde au galop
  sabot(x, z, force, sol) {
    if (!this.table || this.muet || !this.c) return; const v = this.vol(x, z); if (v < .22) return; const t = this.c.currentTime; if (t - (this.sT || 0) > .05) { this.sT = t; this.sN = 0; } if (this.sN++ > 4) return; const R = Math.random, p = this.pan(x, z);
    this.echantillon((sol === 1 ? 'sabotP' : 'sabotH') + (1 + (R() * 5 | 0)), v * v * force * (sol === 1 ? .20 : .34) * (.75 + R() * .4), (.86 + R() * .26) * (force > .8 ? .92 : 1.04), p, R() * .012); if (sol === 2) this.souffle(t, .16, 700, 2600, .05 * v * force, .8); if (force > .5 && R() < .05) this.echantillon('mors' + (1 + (R() * 3 | 0)), .07 * v, 1 + (R() - .5) * .2, p);
  }
  harpe(nom, v, quand = 0) { this.echantillon(nom, v, 2 ** ((TON[this.fichier] || 0) / 12), 0, quand); }
  // la voix de chaque unité : « c » quand on la choisit (deux variantes), « n » quand elle naît ; chaque héros a son motif, chaque habitant le son de son outil
  unite(quoi, b, x, z, quand = 0, force = 1) {
    if (!this.c || this.muet || !this.table) return false; const t = this.c.currentTime + quand, k = b.type, T = this.table, R = Math.random; let q;
    if (quoi === 'n') q = b.civ ? 'n_civ' : b.T?.hero ? 'n_heros' : 'n_' + k;
    else if (b.civ) q = T['c_civ' + (b.spec || '')] ? 'c_civ' + (b.spec || '') : 'c_civ'; else if (T['c_' + k]) { q = 'c_' + k; if (t - (this.dH?.[k] ?? -99) < 4) { force *= .45; } (this.dH ??= {})[k] = t; } else q = 'c_' + k + (1 + (this.iU = ((this.iU ?? 0) + 1) % 2));
    if (!T[q]) return false; if (!quand) { const m = 'u' + quoi; if (t - (this.der[m] ?? -9) < (quoi === 'n' ? .35 : .14)) return true; this.der[m] = t; }
    // un nouveau choix fait taire le précédent : jamais deux voix l'une sur l'autre
    if (quoi === 'c' && !quand) for (const g of this.voixU || []) g.gain.setTargetAtTime(0, this.c.currentTime, .035); if (quoi === 'c' && !quand) this.voixU = [];
    const c = this.c, s = c.createBufferSource(), g = c.createGain(), i = T[q], P = c.createStereoPanner?.(), v = quoi === 'n' ? .62 * Math.max(.5, this.vol(x, z)) : .60 * force; s.buffer = this.banques[i[2]]; s.playbackRate.value = (.985 + R() * .03) * 2 ** ((TON[this.fichier] || 0) / 12); g.gain.value = v; s.connect(g); if (P) { P.pan.value = this.pan(x, z) * .6; g.connect(P).connect(this.fx); } else g.connect(this.fx); s.start(t, Math.max(0, i[0] - .005), i[1] + .02); if (quoi === 'c') this.voixU.push(g); return true;
  }
  jouer(k, x, z) {
    if (!this.c || this.muet) return; const t = this.c.currentTime, v = this.vol(x, z), p = this.pan(x, z), R = Math.random; if (v < .03) return;
    const min = LIENS[k]?.[3] ?? 0; if (min && t - (this.der[k] ?? -9) < min) return; this.der[k] = t; if (!this.table) return this.synthese(k, v);
    const L = LIENS[k]; if (L) { const [l, g, e] = L; if (k === 'arc') { this.tirs = (this.tirs || []).filter(q => t - q < .5); this.tirs.push(t); if (this.tirs.length > 5) this.jouer('volee', x, z); } this.echantillon(l[R() * l.length | 0], g * v * (.75 + R() * .5), 1 + (R() - .5) * 2 * e, p); if (k === 'chute') this.note(t, .8, 70, 28, .4 * v); return; }
    switch (k) {
      case 'choc': this.echantillon('corps', .8 * v, .75 + R() * .3, p); this.note(t, .20, 120, 42, .30 * v); if (R() < .45) this.echantillon('cri' + (1 + (R() * 3 | 0)), .42 * v, .85 + R() * .35, p, .03); if (R() < .5) this.echantillon('fer' + (1 + (R() * 8 | 0)), .30 * v, .8 + R() * .3, p); break;
      // la sélection : un souffle, un bout de cuir, trois notes de harpe
      case 'choixCheval': { if (t - (this.dC ?? -9) < .15) return; this.dC = t; const h = t - (this.dE ?? -9) > 2.2; if (h) { this.dE = t; R() < .22 ? this.echantillon('nicker', .26, .94 + R() * .14) : this.echantillon('ebroue' + (1 + (R() * 3 | 0)), .34, .92 + R() * .16); } this.echantillon('cuir' + (1 + (R() * 3 | 0)), .22, .95 + R() * .12, 0, .02); this.echantillon('mors' + (1 + (R() * 3 | 0)), .12, .95 + R() * .1, 0, .06); this.harpe('harpe' + (1 + (this.iH = ((this.iH ?? -1) + 1) % 6)), .20, .03); break; }
      case 'choix': if (t - (this.dC ?? -9) < .12) return; this.dC = t; this.echantillon('cuir' + (1 + (R() * 3 | 0)), .20, 1.05 + R() * .12); this.harpe('note' + (1 + (this.iN = ((this.iN ?? -1) + 1) % 4)), .22); break;
      case 'choixCiv': if (t - (this.dC ?? -9) < .12) return; this.dC = t; this.echantillon('bottes', .20, 1 + R() * .15); this.harpe('note' + (1 + (this.iN = ((this.iN ?? -1) + 1) % 4)), .20, .02); break;
      case 'ordreCheval': if (t - (this.dO ?? -9) < .12) return; this.dO = t; this.echantillon('mors' + (1 + (R() * 3 | 0)), .16, 1 + R() * .1); for (let i = 0; i < 3; i++) this.echantillon('sabotH' + (1 + (R() * 5 | 0)), .26, .95 + R() * .15, 0, .05 + i * .105); this.harpe('note' + (1 + (R() * 4 | 0)), .15); break;
      case 'ordreCiv': this.echantillon('bottes', .26, 1.05 + R() * .1); this.harpe('note' + (1 + (R() * 4 | 0)), .15); break;
      case 'ordre': if (t - (this.dO ?? -9) < .08) return; this.dO = t; this.echantillon('bottes', .22, .95 + R() * .1); this.harpe('note' + (1 + (R() * 4 | 0)), .15); break;
      case 'harpe': this.harpe('fini', .34); break;
      case 'cor': this.echantillon('cor', .95, 1); this.echantillon('cor', .8, 1.335, 0, 1.0); this.echantillon('charge', .7, 1, 0, 1.5); break;
      case 'criAchille': this.echantillon('criAchille', .95 * Math.max(.6, v), 1, p); this.echantillon('charge', .6, .95, 0, .7); break;
      case 'tambour': this.echantillon('tambour', .85, 1); this.cuivre(t + .2, 1.6, 73, .10); break;
      case 'pret': this.harpe('fini', .30 * Math.max(.5, v)); break;
      case 'plouf': if (t - (this.dP ?? -9) < .05) return; this.dP = t; this.souffle(t, .34, 1500, 260, .55 * v, 1.1); this.souffle(t + .10, .6, 520, 2400, .20 * v, .7); this.note(t, .22, 170, 52, .30 * v); break;
      case 'non': this.echantillon('cuir1', .3, .8); this.note(t, .22, 150, 118, .09, 'triangle'); break;
      case 'victoire': this.musique('victoire', .8); this.echantillon('hourra', .9, 1, 0, .6); this.echantillon('cor', .7, 1.26, 0, .1); break;
      case 'defaite': this.musique('defaite', 1.2); break;
      default: this.synthese(k, v);
    }
  }
  // une corde de lyre pincée : cinq degrés d'un mode grec
  lyre(i, v = 1, quand = 0) { if (!this.c || this.muet) return; const t = this.c.currentTime + quand, f = [293.66, 349.23, 392.00, 440.00, 523.25][i % 5] * (i > 4 ? 2 : 1), g = .26 * v; this.note(t, 1.9, f, f * .999, g, 'triangle', .003); this.note(t, 1.2, f * 2, f * 2, g * .34, 'sine', .002); this.note(t, .6, f * 3.01, f * 3, g * .16, 'sine', .002); this.note(t, .10, f * 5.4, f * 4, g * .10, 'square', .001); }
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
      case 'victoire': [196, 247, 294, 392].forEach((f, i) => this.cuivre(t + i * .32, i === 3 ? 2.6 : .5, f, .22)); this.cuivre(t + .96, 2.6, 247, .16); break;
      case 'defaite': [220, 196, 165, 110].forEach((f, i) => this.cuivre(t + i * .55, i === 3 ? 2.6 : .7, f, .16)); break;
    }
  }
}
