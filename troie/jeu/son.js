// Bande-son : de vrais enregistrements, secs et sobres. Personne ne parle : des armes, des tambours, des cors, et des cris lancés ensemble.
import { vent } from './vent.js';
const base = new URL('../sons/', import.meta.url);
const N = (n, k) => Array.from({ length: k }, (_, i) => n + (i + 1));
const LIENS = { // bruit demandé : [prises], volume, écart de hauteur, délai minimal
  fer: [N('fer', 8), .40, .10, .055], bouclier: [N('bouclier', 4), .55, .10, .09], souffle: [N('souffle', 3), .26, .14, .06], lourd: [N('lourd', 3), .60, .10, .12], arc: [N('arc', 6), .38, .10, .05], impact: [N('impact', 5), .42, .12, .05], cri: [N('cri', 6), .40, .10, .16], mort: [N('mort', 6), .42, .10, .14], corps: [N('corps', 3), .50, .12, .09],
  hennir: [N('hennir', 3), .42, .07, 1.1], chute: [N('chute', 2), .90, .07, .35], pierre: [N('eboulis', 3), .42, .12, .18], charge: [['charge'], .78, .04, 2.5], hourra: [['hourra'], .62, .04, 3], volee: [['volee'], .50, .07, 1.4], attaque: [N('attaque', 3), .60, .05, 1.1], tir: [N('baliste', 2), .5, .06, .1], pied: [N('pas', 8), .20, .1, .05], valider: [N('valider', 3), .42, .05, .05], or: [N('pieces', 2), .40, .05, .2],
  hache: [N('hache', 6), .36, .07, .05], pioche: [N('pioche', 6), .30, .07, .05], piocheOr: [N('piocheOr', 4), .28, .07, .05], marteau: [N('marteau', 6), .32, .07, .05], scie: [N('scie', 3), .22, .06, .3], arbre: [N('arbre', 2), .60, .07, .4], dalle: [['pioche2', 'marteau3', 'depose1', 'marteau5'], .24, .12, .05], pieces: [N('pieces', 2), .30, .05, .12], depose: [N('depose', 2), .34, .07, .12], faux: [N('faux', 4), .26, .08, .08], couteau: [N('couteau', 3), .22, .10, .1], enclume: [N('enclume', 3), .36, .05, .2],
  lion: [N('lion', 3), .62, .07, .5], lionRugit: [['lionRugit'], 1, .02, 1], cerbere: [N('cerbere', 2), .66, .06, .6], cerbereFeu: [['cerbereFeu'], 1, .02, 1], mino: [N('mino', 2), .66, .06, .6], minoCharge: [['minoCharge'], 1, .02, 1], ailes: [N('aile', 3), .34, .09, .2],
  tonnerre: [['tonnerre'], .95, .03, .6], foudre: [N('foudre', 2), .85, .06, .12], egide: [['faveur'], .75, .01, 1], chantier: [['chantier'], .55, .05, .2], villageois: [N('o_civ', 2), .45, .06, .2], baliste: [N('baliste', 2), .60, .06, .12], catapulte: [['catapulte'], .75, .06, .2], eclat: [['eclat'], .80, .02, .8], porteOuvre: [['porteOuvre'], .40, .03, 1], porteFerme: [['porteFerme'], .40, .03, 1],
  feu: [N('flamme', 4), .55, .08, .12], plouf: [N('gerbe', 5), .62, .12, .05], rame: [N('rame', 5), .30, .08, .16], flot: [['flot'], 1, .0, 2], ressac: [['ressac'], .95, .0, 2], ruisselle: [N('ruisselle', 3), .9, .05, .8], // l'eau : voir ressac.js et outils/eau/sons.py
 
  choix: [N('valider', 3), .36, .05, .07], pose: [N('depose', 2), .34, .06, .08], touche: [N('valider', 3), .26, .05, .05], non: [['non'], .42, .03, .12], tambour: [['tambour'], .85, .0, 1.2], ordreCiv: [N('o_civ', 2), .42, .05, .08], ordre: [N('o_pied', 2), .48, .04, .08], ordreCheval: [N('o_cheval', 2), .55, .05, .1], choixCiv: [N('c_outil', 3), .40, .05, .12], choixCheval: [N('c_cheval', 3), .50, .05, .12], criAchille: [['criHeros'], .95, .03, 1.5],
};
// ce que porte chaque troupe : le bruit qu'on entend quand on la choisit, quand elle part
const ARMES = { hoplite: 'lourd', garde: 'lourd', dardanien: 'lame', myrmidon: 'lame', archer: 'arc', archerTroyen: 'arc', cavalier: 'cheval', char: 'cheval', charT: 'cheval', amazone: 'lame' }, OUTILS = { bois: 'bois', mine: 'pierre', nour: 'champ', gibier: 'arc', eau: 'outil' };
// la voix de chaque bâtiment, choisi puis achevé
const VOIX_B = { donjon: 'palais', caserne: 'caserne', archerie: 'tir', haras: 'ecuries', forge: 'forge', temple: 'temple', autel: 'temple', tholos: 'temple', marche: 'marche', agora: 'marche', ferme: 'ferme', bergerie: 'ferme', champ: 'ferme', entrepot: 'depot', mine: 'depot', tour: 'tour', fort: 'fort', avantposte: 'tour', maison: 'maison', theatre: 'theatre', stade: 'stade', ecole: 'biblio', port: 'port', hospice: 'temple', atelier: 'forge', siege: 'forge', citerne: 'depot', vigie: 'depot', statue: 'merveille', solaire: 'merveille', cheval: 'merveille' }, SANS_F = { biblio: 'maison' };
const HOMMES = ['galop', 'marche', 'melee'], SAISON_M = ['printemps', 'ete', 'automne', 'hiver'], BOUCLE = ['titre', 'veille', 'bataille', 'assaut', 'thetis'];
// les airs de guerre se relaient, d'une bataille à la suivante : une marche et des chœurs pour les grandes batailles, l'urgence quand on est attaqué
const TOURS = { bataille: ['forge', 'legion', 'hyperion', 'sentinelle'], assaut: ['destin', 'terminus', 'goliath'] };
export class Son {
  constructor() { this.muet = false; this.der = {}; this.oreille = [0, 0, 40, 0]; this.vMus = .7; this.vFx = .9; this.boucles = {}; this.piste = null; this.calme = 0; this.feu = 0; try { const r = JSON.parse(localStorage.getItem('troie-sons') || '{}'); if (r.m >= 0) this.vMus = r.m; if (r.f >= 0) this.vFx = r.f; } catch { } }
  ouvrir() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; let c; try { c = new A({ latencyHint: 'playback' }); } catch { c = new A(); } this.c = c;
    this.sortie = c.createGain(); this.sortie.gain.value = this.muet ? 0 : 1; this.sortie.connect(c.destination); this.mus = c.createGain(); this.fx = c.createGain(); this.retrait = c.createGain(); this.mus.connect(this.retrait).connect(this.sortie); this.regler();
    // les bruitages passent seuls dans un limiteur doux : la musique ne plonge plus à chaque coup d'épée
    const k = c.createDynamicsCompressor(); k.threshold.value = -12; k.knee.value = 14; k.ratio.value = 6; k.attack.value = .004; k.release.value = .22; /* au ralenti, le monde s'assourdit ; seul le cri de celui que la lance vient de prendre reste clair */ this.sourd = c.createBiquadFilter(); this.sourd.type = 'lowpass'; this.sourd.frequency.value = 20000; this.sourd.Q.value = .4; this.fx.connect(this.sourd).connect(k).connect(this.sortie); this.cri_ = c.createGain(); this.cri_.connect(k); { const f = this.loin = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700; f.Q.value = .3; f.connect(this.fx); } this.voix_ = 0; this.lent_ = 0; this.grave_ = 1;
    const n = c.sampleRate * 2, b = this.bruit = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // deux platines : l'une joue, l'autre prend le relais en fondu. Les morceaux sont lus depuis la mémoire, jamais depuis le réseau
    this.platines = [0, 1].map(() => { const g = c.createGain(); g.gain.value = 0; g.connect(this.mus); return { g, s: null }; }); this.pl = 0;
    const veut = this.veut || 'titre'; this.veut = null; this.musique(veut, 4);
    const son = async f => this.decoder(await (await fetch(new URL(f, base))).arrayBuffer());
    this.banques = {}; for (const f of ['combat', 'unites', 'metiers', 'dieux', 'batiments', 'creatures', 'oiseaux', 'eaux', 'cheval']) Promise.all([fetch(new URL(f + '.json', base)).then(r => r.json()), son(f + '.mp3')]).then(([t, b]) => { this.table = { ...(this.table || {}), ...Object.fromEntries(Object.entries(t).map(([k, v]) => [k, [...v, f]])) }; this.banques[f] = b; }).catch(() => { });
    for (const f of ['galop', 'melee', 'marche', 'riviere', 'vent', 'feu', 'mer', 'grillons', 'source', 'chute', 'courant', 'grondement', 'coque']) son(f + '.mp3').then(b => { const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.(); s.buffer = b = this.raccord(b); s.loop = true; g.gain.value = 0; p ? s.connect(g).connect(p).connect(this.fx) : s.connect(g).connect(this.fx); s.start(0, Math.random() * b.duration); this.boucles[f] = { s, g, p }; }).catch(() => { });
    { const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.(); s.buffer = this.crepitement(); s.loop = true; g.gain.value = 0; p ? s.connect(g).connect(p).connect(this.fx) : s.connect(g).connect(this.fx); s.start(); this.boucles.crepite = { s, g, p }; }
  }
  // le bois qui éclate : des centaines de claquements secs, presque tous minuscules, quelques-uns francs, par petites salves ; douze secondes qui tournent sans couture
  crepitement(T = 12) {
    const f = this.c.sampleRate, n = Math.round(T * f), b = this.c.createBuffer(1, n, f), d = b.getChannelData(0), R = Math.random; let t = 0;
    while (t < T) { t += -Math.log(1 - R()) * (R() < .6 ? .014 : .10); const a = .09 + .91 * R() ** 5, l = (.0012 + .0065 * R() * (.4 + a)) * f, w = 2 * Math.PI * (1100 + 4300 * R() * (1.15 - a)) / f, r = Math.exp(-.35 * w), c = 2 * r * Math.cos(w); let y1 = 0, y2 = 0; const i0 = t * f | 0; for (let i = 0; i < l * 7; i++) { const e = Math.exp(-i / l), y = (R() * 2 - 1) * e * (1 - r) + c * y1 - r * r * y2; y2 = y1; y1 = y; d[(i0 + i) % n] += y * a * 1.5; } }
    let m = 0; for (let i = 0; i < n; i++) m += d[i] * d[i]; m = Math.sqrt(m / n); for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * .045 / m) * .95; return b;
  }
  regler(m, f) { if (m !== undefined) this.vMus = m; if (f !== undefined) this.vFx = f; if (this.c) { const t = this.c.currentTime; this.mus.gain.setTargetAtTime(this.vMus * .54, t, .05); this.fx.gain.setTargetAtTime(this.vFx, t, .05); } try { localStorage.setItem('troie-sons', JSON.stringify({ m: this.vMus, f: this.vFx })); } catch { } }
  couper(m) { this.muet = m; if (this.sortie) this.sortie.gain.setTargetAtTime(m ? 0 : 1, this.c.currentTime, .05); }
  veille(p) { if (!this.c) return; p ? this.c.suspend?.() : this.c.resume?.(); }
  decoder(a) { return new Promise((ok, non) => { const p = this.c.decodeAudioData(a, ok, non); p?.then?.(ok, non); }); }
  // une nappe qui tourne sans couture : la fin est fondue dans le début
  raccord(b, T = .6) { const c = this.c, f = Math.min(b.length / 4 | 0, Math.round(T * b.sampleRate)), d = Math.round(.05 * b.sampleRate), n = b.length - 2 * d - f, o = c.createBuffer(b.numberOfChannels, n, b.sampleRate); for (let k = 0; k < b.numberOfChannels; k++) { const x = b.getChannelData(k), y = o.getChannelData(k); y.set(x.subarray(d, d + n)); for (let i = 0; i < f; i++) { const u = i / f * Math.PI / 2; y[i] = x[d + i] * Math.sin(u) + x[d + n + i] * Math.cos(u); } } return o; }
  // un morceau entier en mémoire, à 32 kHz pour rester léger ; on garde les deux derniers
  async charger(f) {
    const M = this.disques ??= new Map(); if (M.has(f)) { const p = M.get(f); M.delete(f); M.set(f, p); return p; } const p = (async () => { const a = await (await fetch(new URL('m-' + f + '.mp3', base))).arrayBuffer(); const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; try { return await new Promise((ok, non) => { const q = new O(2, 1, 32000).decodeAudioData(a.slice(0), ok, non); q?.then?.(ok, non); }); } catch { return this.decoder(a); } })();
    M.set(f, p); p.catch(() => M.delete(f)); while (M.size > 2) M.delete(M.keys().next().value); return p;
  }
  // où en est la platine, en secondes
  ou(P) { return P.s ? P.o + this.c.currentTime - P.t : 0; }
  lancer(P, f, de = 0, T = 2) { const n = P.n = (P.n || 0) + 1; this.arreter(P); this.charger(f).then(b => { if (P.n !== n || !this.c) return; const c = this.c, s = c.createBufferSource(), t = c.currentTime + .03; s.buffer = b; s.connect(P.g); s.start(t, Math.min(de, b.duration - 1)); P.s = s; P.b = b; P.t = t; P.o = de; P.g.gain.cancelScheduledValues(0); P.g.gain.setValueAtTime(0, t); P.g.gain.setTargetAtTime(1, t, T / 3); }).catch(() => { }); }
  arreter(P) { if (P.s) { try { P.s.stop(); } catch { } P.s.disconnect(); P.s = null; } }
  baisser(P, T) { const t = this.c.currentTime, s = P.s; P.n = (P.n || 0) + 1; P.g.gain.cancelScheduledValues(0); P.g.gain.setValueAtTime(P.g.gain.value, t); P.g.gain.setTargetAtTime(0, t, T / 3.2); setTimeout(() => { if (P.s === s) this.arreter(P); }, T * 1600); }
  // plus d'air du tout, en attendant celui d'une scène
  taire(T = 1.2) { if (!this.piste) return; this.baisser(this.platines[this.pl], T); this.piste = this.fichier = null; this.pause_ = 0; }
  // le navigateur laisse-t-il le son sortir ? Sur iPhone et iPad, jamais avant que l'on ait touché la page
  get libre() { return this.c?.state === 'running'; }
  // où en est l'air nommé, en secondes ; rien s'il ne joue pas
  temps(nom) { const P = this.platines?.[this.pl]; return this.piste === nom && P?.s && this.libre ? this.ou(P) : null; }
  /* quel morceau pour ce moment ? le jour, l'air de la saison alterne avec celui de la cité ; la nuit a ses deux airs ; les airs de guerre se relaient */
  tour(nom) { const T = this.tours ??= {}; if (T[nom] === undefined) { T[nom] = 0; try { T[nom] = +localStorage.getItem('kleos-air-' + nom) || 0; } catch { } } return TOURS[nom][T[nom] % TOURS[nom].length]; }
  // le prochain air de guerre est lu d'avance : il part à l'instant du signal
  preparer(nom) { if (this.c && this.pret_ !== nom) { this.pret_ = nom; this.charger(this.tour(nom)).catch(() => { }); } }
  morceau(nom) {
    const A = this.enCours ??= {}, S = this.sais ?? 0; if (TOURS[nom]) { const f = this.tour(nom); this.tours[nom]++; this.pret_ = null; try { localStorage.setItem('kleos-air-' + nom, this.tours[nom] % TOURS[nom].length); } catch { } return f; }
    if (nom !== 'plaine' && nom !== 'nuit') return nom; const a = A[nom]; if (a && a.s === (nom === 'nuit' ? 0 : S) && this.reprise[a.f] > 0) return a.f; const neuf = !a || a.s !== (nom === 'nuit' ? 0 : S), n = neuf ? 0 : a.n + 1, L = nom === 'nuit' ? ['nuit2', 'nuit'] : [SAISON_M[S], 'plaine']; A[nom] = { s: nom === 'nuit' ? 0 : S, n, f: L[n % 2] }; return A[nom].f;
  }
  musique(nom, T = 2.6, de = null) {
    if (!this.c) { this.veut = nom; return; } if (this.piste === nom) return; this.reprise ??= {}; const A = this.platines[this.pl]; if (this.piste && this.fichier && A.s) { const q = this.ou(A); this.reprise[this.fichier] = A.b.duration - q < 20 ? 0 : q; } this.piste = nom; this.pause_ = 0; this.baisser(A, T);
    this.pl = 1 - this.pl; const B = this.platines[this.pl]; this.fichier = this.morceau(nom); B.sort = false; this.lancer(B, this.fichier, de ?? (nom === 'plaine' || nom === 'nuit' ? this.reprise[this.fichier] || 0 : 0), T);
  }
  // un air de jour ou de nuit s'éteint doucement ; quelques secondes de vent et d'oiseaux, puis le suivant commence. Au combat, les morceaux se fondent l'un dans l'autre, sans silence
  enchainer() {
    const B = this.platines[this.pl], t = this.c.currentTime, calme = this.piste === 'plaine' || this.piste === 'nuit'; if (this.pause_) { if (t > this.pause_) { const n = this.piste; this.reprise[this.fichier] = 0; this.piste = null; this.musique(n, 3); } return; } if (!B.s) return; const reste = B.b.duration - this.ou(B);
    if (calme) { if (!B.sort && reste < 3.4) { B.sort = true; this.baisser(B, 3); } if (reste <= .2) this.pause_ = t + 5 + Math.random() * 9; } else if (BOUCLE.includes(this.piste) && reste < 2.4 && !B.sort) { B.sort = true; const n = this.piste; this.fichier = null; this.piste = null; this.musique(n, 2.2); }
  }
  vol(x, z) { if (x === undefined) return 1; const d = Math.hypot(x - this.oreille[0], z - this.oreille[1]) + this.oreille[2] * .45; return Math.max(0, 1 - d / 115) ** 1.5; }
  pan(x, z) { if (x === undefined) return 0; const [u, v, d, a] = this.oreille; return Math.max(-.8, Math.min(.8, ((x - u) * Math.cos(a) - (z - v) * Math.sin(a)) / (d * .9 + 8))); }
  // au plus vingt-huit bruits à la fois : les plus faibles cèdent la place, et chacun libère ses fils en finissant
  brancher_(s, g, p, vers) { const P = p && this.c.createStereoPanner?.(); if (P) { P.pan.value = p; s.connect(g).connect(P).connect(vers); } else s.connect(g).connect(vers); this.voix_++; s.onended = () => { this.voix_--; s.disconnect(); g.disconnect(); P?.disconnect?.(); }; }
  echantillon(nom, v, r = 1, p = 0, quand = 0, vers = this.fx) { const i = this.table?.[nom]; if (!i || v < .012) return false; if (this.voix_ > 14 && v < .012 * (this.voix_ - 10) || this.voix_ > 28 && v < .6) return false; const c = this.c, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + quand; s.buffer = this.banques[i[2]]; s.playbackRate.value = vers === this.cri_ ? r : r * (this.grave_ ?? 1); g.gain.value = v; this.brancher_(s, g, p, vers || this.fx); s.start(t, Math.max(0, i[0] - .01), i[1] + .05); return true; }
  // nappes continues : galop, trot, pas de l'infanterie, mêlée ; et choix de la musique
  // la nature arrive toujours en fondu : quand sa nappe vient d'être lue, et quand une partie commence
  eveil(s = 5) { this.eveil_ = s; }
  ambiance(o, dt) {
    if (!this.c || this.c.state !== 'running') return; this.ambT = (this.ambT || 0) + dt; if (this.ambT < .13) return; dt = this.ambT; this.ambT = 0; this.eveil_ = Math.max(0, (this.eveil_ || 0) - dt); const t = this.c.currentTime, pose = (b, k, a, v, T, e) => { if (Math.abs((b[k] ?? -9) - v) < e) return; b[k] = v; const q = a.value; a.cancelScheduledValues(0); a.setValueAtTime(q, t); a.setTargetAtTime(v, t, T); }, n = (f, v, r, p = 0) => { const b = this.boucles[f]; if (!b) return; b.age = Math.min(9, (b.age || 0) + dt); pose(b, 'v_', b.g.gain, v < .004 ? 0 : v, (this.eveil_ || b.age < 5) && !HOMMES.includes(f) ? 1.4 : .18, .004); if (r) pose(b, 'r_', b.s.playbackRate, r, .25, .012); if (b.p) pose(b, 'p_', b.p.pan, p, .2, .04); };
    // de près, chaque foulée est jouée une à une ; la nappe de galop ne sert qu'aux grandes chevauchées
    n('galop', Math.min(.42, .085 * Math.pow(Math.max(0, o.galop - 4), .62)), .88 + .14 * Math.min(1, o.vite / 13), o.panC); n('marche', Math.min(.20, .024 * Math.pow(o.marche, .7)), 1.2); n('melee', Math.min(.75, .15 * Math.pow(o.combat, .62)), 1, o.panM);
    // la nature, selon l'endroit que l'on regarde
    const paix = 1 - Math.min(.8, o.combat * .05), haut = Math.min(1, Math.max(0, (o.dist - 14) / 80)); n('riviere', .52 * o.eau * (1 - .38 * haut), 1, o.panR); n('courant', (.13 + .46 * (o.vif || 0)) * o.eau * (1 - .45 * haut), .94 + .1 * (o.vif || 0), o.panR * .7); n('mer', .46 * o.mer * (1 - .30 * haut)); if (o.onde) { n('source', 1.05 * o.onde.s * (1 - .3 * haut), 1, o.onde.ps); n('chute', .92 * o.onde.c * (1 - .3 * haut), 1, o.onde.pc); n('grondement', .80 * (o.onde.g || 0) * (1 - .2 * haut), 1, o.onde.pc * .5); } if (o.nefs) n('coque', .9 * o.nefs.coque, .94 + .12 * o.nefs.coque, o.nefs.pan); n('grillons', .07 * o.nuit * paix * (1 - .5 * haut)); n('vent', (o.air ?? 1) * (.06 + .18 * haut + .05 * o.mer) * (.45 + .6 * vent.f), .88 + .12 * Math.min(2, vent.f)); { const b = o.brule || { v: 0, g: 0, p: 0 }, g = Math.max(o.feu, b.g); n('feu', .62 * g * (1 - .3 * haut), 1, o.feu > b.g ? 0 : b.p * .7); n('crepite', .85 * Math.max(b.v, .8 * o.feu) * (1 - .45 * haut), .92 + .14 * g, b.p); }
    // les oiseaux : de vrais chants, un à la fois, d'ici ou de là, avec de longs silences ; jamais deux fois le même d'affilée
    { const chant = (o.chant ?? 1) * (.30 + .70 * o.foret) * paix * (1 - .5 * haut) * (1 - .75 * o.mer) * (1 - o.nuit); this.oisT = (this.oisT ?? 3) - dt; if (this.oisT <= 0) { this.oisT = 5 + Math.random() * 13 + 9 * (1 - Math.min(1, chant)); if (chant > .08 && this.table?.oiseau1) { const D = this.oisD ??= []; let k; do k = 1 + (Math.random() * 19 | 0); while (D.includes(k)); D.push(k); if (D.length > 9) D.shift(); this.echantillon('oiseau' + k, Math.min(1.3, chant) * (.05 + .10 * Math.random() ** 2), .95 + Math.random() * .09, Math.random() * 1.5 - .75); } } }
    // un cheval s'ébroue, un mors tinte
    this.calmeCh = (this.calmeCh ?? 5) - dt; if (this.calmeCh <= 0) { this.calmeCh = 5 + Math.random() * 8; if (o.pasC > .4) { const R = Math.random(); this.echantillon(R < .7 ? 'ebroue' + (1 + (Math.random() * 3 | 0)) : 'mors' + (1 + (Math.random() * 3 | 0)), Math.min(.24, .10 + .05 * o.pasC), .92 + Math.random() * .16, o.panC); } }
    this.sais = o.saison ?? 0; if (o.scene === 'rien') return this.taire(); this.enchainer(); if (o.fin) return; if (o.guerre > .9 || o.menace) { this.feu += dt; this.calme = 0; } else { this.calme += dt; if (this.calme > 7) this.feu = 0; } if (o.gb === 1 && this.piste === 'veille' && this.platines[this.pl].s) this.preparer('bataille'); const v = o.scene ? o.scene : o.demo ? 'titre' : o.gb ? o.gb === 1 ? 'veille' : 'bataille' : o.nuit > .5 && this.feu <= 1.2 && !o.assaut ? 'nuit' : o.assaut && this.feu > .6 ? 'assaut' : this.feu > 1.2 ? 'bataille' : this.calme > 7 || this.piste === 'titre' || this.piste === 'nuit' ? 'plaine' : this.piste; if (this.piste === 'assaut' && v === 'bataille' && this.feu < 25) return; if (v && v !== this.piste) this.musique(v, o.demo ? 1 : v === 'plaine' ? 4.5 : 1.8);
  }
  // une foulée : terre, pierre ou eau, plus lourde au galop. « pied » : un des quatre sabots du cheval que l'on monte, chacun a sa voix
  sabot(x, z, force, sol, pied = -1) {
    if (!this.table || this.muet || !this.c) return; const v = this.vol(x, z); if (v < .22) return; const t = this.c.currentTime; if (t - (this.sT || 0) > .05) { this.sT = t; this.sN = 0; } if (this.sN++ > 4) return; const R = Math.random, moi = pied >= 0, p = this.pan(x, z) + (moi ? (pied % 2 ? .13 : -.13) : 0), q = v * v * force;
    const [nom, n, g] = sol === 1 ? ['sabotR', 8, .25] : sol === 2 ? ['sabotE', 5, .30] : ['sabotT', 9, .42]; let k; do k = 1 + (R() * n | 0); while (k === this.sK); this.sK = k;
    this.echantillon(nom + k, q * g * (moi ? 1.15 : .80) * (.72 + R() * .5), (.90 + R() * .18) * (force > .8 ? .93 : 1.05) * (moi && pied < 2 ? 1.05 : .97), p, R() * .008);
    if (moi && force > .6 && sol !== 1) this.echantillon('sabotH' + (1 + (R() * 5 | 0)), q * .10, .9 + R() * .2, p); if (force > .5 && R() < (moi ? .10 : .05)) this.echantillon('mors' + (1 + (R() * 3 | 0)), .07 * v, 1 + (R() - .5) * .2, p);
  }
  // à chaque foulée de galop, l'air claque dans ses naseaux ; plus il force, plus on l'entend
  haleine(x, z, f) { if (!this.table || this.muet || !this.c) return; const v = this.vol(x, z); let k; do k = 1 + (Math.random() * 6 | 0); while (k === this.hK); this.hK = k; this.echantillon('haleine' + k, v * v * (.05 + .17 * f) * (.8 + Math.random() * .4), .92 + Math.random() * .14, this.pan(x, z)); }
  ebrouer(x, z) { if (!this.table || this.muet || !this.c) return; this.echantillon('ebroue' + (1 + (Math.random() * 3 | 0)), .34 * this.vol(x, z), .92 + Math.random() * .12, this.pan(x, z)); }
  // le temps se ralentit : k de 0 (temps normal) à 1
  ralentir(k) { if (!this.c || Math.abs(k - this.lent_) < .02 && (k > 0 || this.lent_ === 0)) return; this.lent_ = k; const t = this.c.currentTime; this.sourd.frequency.setTargetAtTime(20000 * .035 ** k, t, .07); this.retrait.gain.setTargetAtTime(1 - .45 * k, t, .15); this.grave_ = 1 - .30 * k; }
  // celui que la lance lancée vient de prendre : on l'entend mourir, où qu'il soit
  agonie(x, z, cav) {
    if (!this.c || this.muet || !this.table) return; const R = Math.random, c = this.cri_, t = this.c.currentTime, p = this.pan(x, z) * .6; let n; do n = 1 + (R() * 6 | 0); while (n === this.aK); this.aK = n;
    this.echantillon(this.un_(LIENS.impact[0]), .80, .74, p, 0, c); this.echantillon(this.un_(LIENS.corps[0]), .55, .80, p, .01, c); this.echantillon('mort' + n, .95, .80 + R() * .07, p, .05, c); this.echantillon('mort' + n, .26, .60, -p - .2, .24, c); this.echantillon('mort' + n, .12, .52, p + .3, .52, c);
    if (cav) this.echantillon('hennir' + (1 + (R() * 3 | 0)), .45, .84, p, .22, c); this.echantillon(this.un_(LIENS.corps[0]), .75, .62, p, 1.15, c); for (const [u, g] of [[.10, .34], [.34, .22], [.95, .26], [1.19, .16]]) this.note(t + u, .22, 62, 38, g);
  }
  // la voix des créatures : un souffle au combat, un cri entier pour leur don
  creature(k, f, x, z) { if (k === 'pegase') return this.jouer('hennir', x, z); if (k === 'ailes') return this.jouer('ailes', x, z); this.jouer(f > 1.1 ? { lion: 'lionRugit', cerbere: 'cerbereFeu', minotaure: 'minoCharge' }[k] : { lion: 'lion', cerbere: 'cerbere', minotaure: 'mino' }[k], x, z); }
  // les géants : un pas que l'on sent dans le ventre, l'air que déplace la massue, et une voix de caverne
  pasG(x, z, f = 1) { if (!this.c || this.muet) return; const v = this.vol(x, z), p = this.pan(x, z), R = Math.random, t = this.c.currentTime; if (v < .03) return; this.note(t, .55 + .15 * f, 58 - 8 * Math.min(2, f), 24, Math.min(.62, .40 * v * Math.sqrt(f)), 'sine', .012); this.echantillon('eboulis' + (1 + (R() * 3 | 0)), .30 * v, (.50 + R() * .10) / Math.sqrt(Math.max(1, f * .8)), p, .02); this.echantillon('corps' + (1 + (R() * 3 | 0)), .75 * v, .46 + R() * .08, p); }
  ventG(x, z, E = 10) { if (!this.c || this.muet) return; const v = this.vol(x, z), t = this.c.currentTime, T = .24 * Math.sqrt(E); if (v < .03) return; this.souffle(t, T, 150, 620, .30 * v, .9); this.echantillon('souffle' + (1 + (Math.random() * 3 | 0)), .55 * v, .42 + Math.random() * .06, this.pan(x, z), T * .25); }
  // une charpente qui travaille : un craquement grave, parfois deux
  boisG(x, z, f = .5) { if (!this.c || this.muet) return; const v = this.vol(x, z), p = this.pan(x, z), R = Math.random, t = this.c.currentTime; if (v < .03 || t - (this.der.boisG ?? -9) < .16) return; this.der.boisG = t; this.echantillon('arbre' + (1 + (R() * 2 | 0)), .34 * v * f, .62 + R() * .25, p); if (R() < f) this.echantillon('depose' + (1 + (R() * 2 | 0)), .40 * v * f, .50 + R() * .15, p, .05 + R() * .08); }
  criG(x, z, E = 10) { if (!this.c || this.muet) return; const v = this.vol(x, z), p = this.pan(x, z), k = Math.sqrt(10 / E); if (v < .03) return; this.echantillon('minoCharge', 1.05 * v, .60 * k, p); this.echantillon('lionRugit', .55 * v, .52 * k, p, .06); this.note(this.c.currentTime, 1.6, 64 * k, 34, .22 * v, 'sine', .25); }
  lyre(i, v = 1, quand = 0) { if (!this.c || this.muet) return; this.echantillon('corde' + (1 + i % 5), .55 * v, i > 4 ? 2 : 1, 0, quand); }
  un_(L) { return L[Math.random() * L.length | 0]; }
  /* ----- les troupes -----
     « n » : elles naissent, un coup de tambour, les armes, et un cri bref lancé ensemble ; un héros vient au son du cor.
     « c » : on les choisit, un bruit d'armes ou de harnais, sobre ; « o » : elles partent, au pas ou au trot. */
  unite(quoi, b, x, z, echo = 0) {
    if (!this.c || this.muet || !this.table) return false; const T = this.table, t = this.c.currentTime, heros = !!b.T?.hero, v = Math.max(.45, this.vol(x, z)), p = this.pan(x, z) * .5;
    if (quoi === 'n') { if (t - (this.der.un ?? -9) < .8) return true; this.der.un = t; const k = b.civ ? 'n_civ' : heros ? 'n_heros' : T['n_' + b.type] ? 'n_' + b.type : b.type === 'charT' ? 'n_char' : 'n_hoplite'; this.echantillon(k, (b.civ ? .38 : heros ? .80 : .64) * v, .98 + Math.random() * .04, p); return true; }
    if (quoi === 'o') { if (t - (this.der.uo ?? -9) < .12) return true; this.der.uo = t; const m = b.civ ? 'o_civ' : b.cav || b.T?.char ? 'o_cheval' : heros ? 'o_heros' : 'o_pied'; this.echantillon(heros && m === 'o_heros' ? m : m + (1 + (Math.random() * 2 | 0)), (b.civ ? .40 : .55) * v, .96 + Math.random() * .08, p); return true; }
    if (t - (this.der.uc ?? -9) < .10 && !echo) return true; this.der.uc = t; const m = b.civ ? OUTILS[b.spec] || 'outil' : heros ? 'heros' : b.cav || b.T?.char ? 'cheval' : ARMES[b.type] || 'lourd', n = m === 'heros' ? 2 : 3, D = this.dits_ ??= {}; let i = 1 + (Math.random() * n | 0); if (i === D[m]) i = 1 + i % n; D[m] = i; this.echantillon('c_' + m + i, (echo ? .32 : heros ? .70 : b.civ ? .42 : .58) * v, .97 + Math.random() * .06, p, echo); return true;
  }
  // on choisit un bâtiment ; il s'achève ; il s'améliore
  batiment(genre, quoi = 'b', x, z) { if (!this.c || this.muet || !this.table) return; let k = VOIX_B[genre] || 'maison'; if (quoi === 'f') k = SANS_F[k] || k; const t = this.c.currentTime, c = 'bt' + quoi; if (t - (this.der[c] ?? -9) < (quoi === 'f' ? .5 : .12)) return; this.der[c] = t; const v = quoi === 'f' ? Math.max(.35, this.vol(x, z)) : 1; this.echantillon(quoi + '_' + (this.table[quoi + '_' + k] ? k : 'maison'), (quoi === 'f' ? .75 : .50) * v, 1, this.pan(x, z) * .5); }
  jouer(k, x, z) {
    if (!this.c || this.muet) return; const t = this.c.currentTime, v = this.vol(x, z), p = this.pan(x, z), R = Math.random; if (!(v >= .03)) return;
    const min = LIENS[k]?.[3] ?? 0; if (min && t - (this.der[k] ?? -9) < min) return; this.der[k] = t; if (!this.table) return this.synthese(k, v);
    const L = LIENS[k]; if (L) { const [l, g, e] = L; if (k === 'arc') { this.tirs = (this.tirs || []).filter(q => t - q < .5); this.tirs.push(t); if (this.tirs.length > 5) this.jouer('volee', x, z); } this.echantillon(l[R() * l.length | 0], g * v * (.75 + R() * .5), 1 + (R() - .5) * 2 * e, p); if (k === 'chute') this.note(t, .8, 70, 28, .4 * v); return; }
    switch (k) {
      case 'choc': this.echantillon(this.un_(LIENS.corps[0]), .75 * v, .85 + R() * .2, p); this.note(t, .20, 110, 42, .26 * v); if (R() < .30) this.echantillon(this.un_(LIENS.cri[0]), .36 * v, .92 + R() * .16, p, .03); if (R() < .5) this.echantillon(this.un_(LIENS.fer[0]), .28 * v, .92 + R() * .16, p); break;
      case 'cor': this.echantillon('cor', .72, 1); this.echantillon('corGrave', .42, 1, 0, .05); this.echantillon('charge', .50, 1, 0, 1.7); break;
      case 'harpe': case 'pret': { this.echantillon('f_maison', .55 * Math.max(.5, v), 1, p * .5); break; }
      case 'victoire': this.musique('victoire', .8); this.echantillon('hourra', .8, 1, 0, .5); this.echantillon('cor', .7, 1, 0, .1); break;
      case 'defaite': this.musique('defaite', 1.2); this.echantillon('corGrave', .7, .9, 0, .1); break;
      default: this.synthese(k, v);
    }
  }
  souffle(t, T, f0, f1, g, q = 1, type = 'bandpass') { const c = this.c, s = c.createBufferSource(); s.buffer = this.bruit; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + T); const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .004); a.gain.exponentialRampToValueAtTime(.0008, t + T); s.connect(f).connect(a).connect(this.fx); s.start(t, Math.random() * 1.5, T + .05); }
  note(t, T, f0, f1, g, type = 'sine', att = .005) { const c = this.c, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + T); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + att); a.gain.exponentialRampToValueAtTime(.0008, t + T); o.connect(a).connect(this.fx); o.start(t); o.stop(t + T + .05); return o; }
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
      case 'vapeur': this.souffle(t, .9 + r() * .5, 5200, 2600, .055 * v, .7, 'highpass'); this.souffle(t + .03, .6, 2600, 900, .05 * v, .9); break; // l'eau sur la braise
      case 'hennir': { const o = this.note(t, .85, 760 + r() * 160, 330, .06 * v, 'sawtooth', .06), l = this.c.createOscillator(), g = this.c.createGain(); l.frequency.value = 17; g.gain.value = 95; l.connect(g).connect(o.frequency); l.start(t); l.stop(t + .9); this.souffle(t + .05, .7, 1700, 800, .05 * v, 2); break; }
      case 'non': this.note(t, .18, 170, 130, .08, 'square'); break;
      case 'siffle': this.note(t, .22, 1500, 2300, .05 * v, 'sine', .03); this.note(t + .26, .42, 2350, 1450, .055 * v, 'sine', .03); this.souffle(t, .6, 3200, 2400, .012 * v, 3); break; // deux notes entre les dents, et le cheval lève la tête
    }
  }
}
