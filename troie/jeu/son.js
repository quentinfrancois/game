// Bande-son : musiques qui suivent la bataille, vrais galops, mêlée, armes et cris.
const base = new URL('../sons/', import.meta.url);
const LIENS = { // bruit demandé : [échantillons], volume, écart de hauteur, délai minimal
  fer: [['fer1', 'fer2', 'fer3', 'fer4', 'fer5', 'fer6', 'fer7', 'fer8'], .42, .16, .055], bouclier: [['bouclier'], .55, .15, .09], souffle: [['souffle1', 'souffle2', 'souffle3'], .28, .2, .06], lourd: [['lourd1', 'lourd2'], .6, .12, .12],
  arc: [['arc'], .34, .15, .05], impact: [['impact1', 'impact2', 'impact3'], .42, .2, .05], cri: [['cri1', 'cri2', 'cri3'], .42, .16, .14], corps: [['corps'], .5, .2, .09], hennir: [['hennir1'], .42, .14, 1.1],
  chute: [['chute'], .95, .12, .25], pierre: [['chute'], .22, .25, .16], charge: [['charge'], .8, .05, 2.5], hourra: [['hourra'], .7, .03, 3], volee: [['volee'], .5, .08, 1.4], valider: [['valider'], .4, .06, .05], or: [['or'], .5, .05, .2],
  hache: [['hache1', 'hache2', 'hache3'], .34, .08, .05], pioche: [['pioche1', 'pioche2', 'pioche3'], .26, .07, .05], marteau: [['marteau1', 'marteau2', 'marteau3'], .26, .08, .05], arbre: [['arbre'], .6, .08, .4], dalle: [['pioche1', 'marteau2', 'depose', 'pioche3'], .20, .22, .05], pieces: [['pieces'], .30, .06, .12], depose: [['depose'], .34, .08, .12], faux: [['souffle1', 'souffle2'], .12, .1, .08], couteau: [['cuir1', 'cuir2', 'depose'], .16, .12, .1], enclume: [['marteau1', 'marteau2', 'marteau3'], .34, .05, .2], tonnerre: [['tonnerre'], .9, .04, .6], foudre: [['foudre1', 'foudre2'], .75, .12, .12], egide: [['egide'], .7, .02, 1], chantier: [['chantier'], .5, .05, .2], villageois: [['bottes'], .5, .08, .2],
};
const SAISON_M = ['printemps', 'ete', 'automne', 'hiver'], BATAILLES = ['bataille3', 'bataille', 'bataille4', 'bataille2'], BOUCLE = ['titre', 'bataille', 'assaut'];
const TON = { printemps: -2, ete: -2, automne: -2, hiver: -2, nuit2: -2, bataille3: -2, bataille4: -2, titre: -2, nuit: 0, plaine: -2, bataille: -2, bataille2: 0, assaut: -2, victoire: -2, defaite: -2 }; // demi-tons : la harpe s'accorde à la musique
export class Son {
  constructor() { this.muet = false; this.der = {}; this.oreille = [0, 0, 40, 0]; this.vMus = .7; this.vFx = .9; this.boucles = {}; this.piste = null; this.calme = 0; this.feu = 0; try { const r = JSON.parse(localStorage.getItem('troie-sons') || '{}'); if (r.m >= 0) this.vMus = r.m; if (r.f >= 0) this.vFx = r.f; } catch { } }
  ouvrir() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; let c; try { c = new A({ latencyHint: 'playback' }); } catch { c = new A(); } this.c = c;
    this.sortie = c.createGain(); this.sortie.gain.value = this.muet ? 0 : 1; this.sortie.connect(c.destination); this.mus = c.createGain(); this.fx = c.createGain(); this.mus.connect(this.sortie); this.regler();
    // les bruitages passent seuls dans un limiteur doux : la musique ne plonge plus à chaque coup d'épée
    const k = c.createDynamicsCompressor(); k.threshold.value = -12; k.knee.value = 14; k.ratio.value = 6; k.attack.value = .004; k.release.value = .22; this.fx.connect(k).connect(this.sortie); this.voix_ = 0;
    const n = c.sampleRate * 2, b = this.bruit = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // deux platines : l'une joue, l'autre prend le relais en fondu. Les morceaux sont lus depuis la mémoire, jamais depuis le réseau
    this.platines = [0, 1].map(() => { const g = c.createGain(); g.gain.value = 0; g.connect(this.mus); return { g, s: null }; }); this.pl = 0;
    const veut = this.veut || 'titre'; this.veut = null; this.musique(veut, .8);
    const son = async f => this.decoder(await (await fetch(new URL(f, base))).arrayBuffer());
    this.banques = {}; for (const f of ['bruitages', 'gestes', 'dieux', 'voix', 'motifs']) Promise.all([fetch(new URL(f + '.json', base)).then(r => r.json()), son(f + '.mp3')]).then(([t, b]) => { this.table = { ...(this.table || {}), ...Object.fromEntries(Object.entries(t).map(([k, v]) => [k, [...v, f]])) }; this.banques[f] = b; }).catch(() => { });
    for (const f of ['galop', 'melee', 'marche', 'oiseaux', 'riviere', 'vent', 'feu', 'mer', 'grillons']) son(f + '.mp3').then(b => { const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.(); s.buffer = b = this.raccord(b); s.loop = true; g.gain.value = 0; p ? s.connect(g).connect(p).connect(this.fx) : s.connect(g).connect(this.fx); s.start(0, Math.random() * b.duration); this.boucles[f] = { s, g, p }; }).catch(() => { });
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
  /* quel morceau pour ce moment ? le jour, l'air de la saison alterne avec celui de la cité ; la nuit a ses deux airs ; quatre batailles se relaient */
  morceau(nom) {
    const A = this.enCours ??= {}, S = this.sais ?? 0; if (nom === 'bataille') { this.nBat = (this.nBat ?? (Math.random() * 4 | 0)) + 1; return BATAILLES[this.nBat % 4]; }
    if (nom !== 'plaine' && nom !== 'nuit') return nom; const a = A[nom]; if (a && a.s === (nom === 'nuit' ? 0 : S) && this.reprise[a.f] > 0) return a.f; const neuf = !a || a.s !== (nom === 'nuit' ? 0 : S), n = neuf ? 0 : a.n + 1, L = nom === 'nuit' ? ['nuit2', 'nuit'] : [SAISON_M[S], 'plaine']; A[nom] = { s: nom === 'nuit' ? 0 : S, n, f: L[n % 2] }; return A[nom].f;
  }
  musique(nom, T = 2.6) {
    if (!this.c) { this.veut = nom; return; } if (this.piste === nom) return; this.reprise ??= {}; const A = this.platines[this.pl]; if (this.piste && this.fichier && A.s) { const q = this.ou(A); this.reprise[this.fichier] = A.b.duration - q < 20 ? 0 : q; } this.piste = nom; this.pause_ = 0; this.baisser(A, T);
    this.pl = 1 - this.pl; const B = this.platines[this.pl]; this.fichier = this.morceau(nom); B.sort = false; this.lancer(B, this.fichier, nom === 'plaine' || nom === 'nuit' ? this.reprise[this.fichier] || 0 : 0, T);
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
  echantillon(nom, v, r = 1, p = 0, quand = 0) { const i = this.table?.[nom]; if (!i || v < .012) return false; if (this.voix_ > 14 && v < .012 * (this.voix_ - 10) || this.voix_ > 28 && v < .6) return false; const c = this.c, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + quand; s.buffer = this.banques[i[2]]; s.playbackRate.value = r; g.gain.value = v; this.brancher_(s, g, p, this.fx); s.start(t, Math.max(0, i[0] - .01), i[1] + .05); return true; }
  // nappes continues : galop, trot, pas de l'infanterie, mêlée ; et choix de la musique
  ambiance(o, dt) {
    if (!this.c || this.c.state !== 'running') return; this.ambT = (this.ambT || 0) + dt; if (this.ambT < .13) return; dt = this.ambT; this.ambT = 0; const t = this.c.currentTime, pose = (b, k, a, v, T, e) => { if (Math.abs((b[k] ?? -9) - v) < e) return; b[k] = v; const q = a.value; a.cancelScheduledValues(0); a.setValueAtTime(q, t); a.setTargetAtTime(v, t, T); }, n = (f, v, r, p = 0) => { const b = this.boucles[f]; if (!b) return; pose(b, 'v_', b.g.gain, v < .004 ? 0 : v, .18, .004); if (r) pose(b, 'r_', b.s.playbackRate, r, .25, .012); if (b.p) pose(b, 'p_', b.p.pan, p, .2, .04); };
    // de près, chaque foulée est jouée une à une ; la nappe de galop ne sert qu'aux grandes chevauchées
    n('galop', Math.min(.42, .085 * Math.pow(Math.max(0, o.galop - 4), .62)), .88 + .14 * Math.min(1, o.vite / 13), o.panC); n('marche', Math.min(.20, .024 * Math.pow(o.marche, .7)), 1.2); n('melee', Math.min(.75, .15 * Math.pow(o.combat, .62)), 1, o.panM);
    // la nature, selon l'endroit que l'on regarde
    const paix = 1 - Math.min(.8, o.combat * .05), haut = Math.min(1, Math.max(0, (o.dist - 14) / 80)); n('oiseaux', (o.chant ?? 1) * (.05 + .20 * o.foret) * paix * (1 - .45 * haut) * (1 - .7 * o.mer) * (1 - o.nuit)); n('riviere', .42 * o.eau * (1 - .45 * haut)); n('mer', .62 * o.mer * (1 - .4 * haut)); n('grillons', .16 * o.nuit * paix * (1 - .5 * haut)); n('vent', .06 + .18 * haut + .05 * o.mer); n('feu', .62 * o.feu * (1 - .3 * haut));
    // un cheval s'ébroue, un mors tinte
    this.calmeCh = (this.calmeCh ?? 5) - dt; if (this.calmeCh <= 0) { this.calmeCh = 5 + Math.random() * 8; if (o.pasC > .4) { const R = Math.random(); this.echantillon(R < .62 ? 'ebroue' + (1 + (Math.random() * 3 | 0)) : 'mors' + (1 + (Math.random() * 3 | 0)), Math.min(.24, .10 + .05 * o.pasC), .92 + Math.random() * .16, o.panC); } }
    this.sais = o.saison ?? 0; this.enchainer(); if (o.fin) return; if (o.guerre > .9) { this.feu += dt; this.calme = 0; } else { this.calme += dt; if (this.calme > 7) this.feu = 0; } const v = o.demo ? 'titre' : o.nuit > .5 && this.feu <= 1.2 && !o.assaut ? 'nuit' : o.assaut && this.feu > .6 ? 'assaut' : this.feu > 1.2 ? 'bataille' : this.calme > 7 || this.piste === 'titre' || this.piste === 'nuit' ? 'plaine' : this.piste; if (this.piste === 'assaut' && v === 'bataille' && this.feu < 25) return; if (v && v !== this.piste) this.musique(v, o.demo ? 1 : v === 'plaine' ? 4.5 : 1.8);
  }
  // une foulée : terre, pierre ou eau, plus lourde au galop
  sabot(x, z, force, sol) {
    if (!this.table || this.muet || !this.c) return; const v = this.vol(x, z); if (v < .22) return; const t = this.c.currentTime; if (t - (this.sT || 0) > .05) { this.sT = t; this.sN = 0; } if (this.sN++ > 4) return; const R = Math.random, p = this.pan(x, z);
    this.echantillon((sol === 1 ? 'sabotP' : 'sabotH') + (1 + (R() * 5 | 0)), v * v * force * (sol === 1 ? .20 : .34) * (.75 + R() * .4), (.86 + R() * .26) * (force > .8 ? .92 : 1.04), p, R() * .012); if (sol === 2) this.souffle(t, .16, 700, 2600, .05 * v * force, .8); if (force > .5 && R() < .05) this.echantillon('mors' + (1 + (R() * 3 | 0)), .07 * v, 1 + (R() - .5) * .2, p);
  }
  harpe(nom, v, quand = 0) { this.echantillon(nom, v, 2 ** ((TON[this.fichier] || 0) / 12), 0, quand); }
  /* ----- les troupes répondent en grec, sur quelques notes de lyre -----
     « c » quand on les choisit : une réplique parmi deux ou trois, jamais deux fois la même de suite ; « n » quand elles naissent : la troupe entière lance sa devise.
     Le motif de lyre s'accorde à la musique en cours. Choisir vite et souvent ne fait entendre que la lyre. Rend le nom de la réplique dite, ou vrai. */
  unite(quoi, b, x, z, echo = 0) {
    if (!this.c || this.muet || !this.table) return false; const T = this.table, t = this.c.currentTime, heros = !!b.T?.hero, femme = b.civ && /ise|sanne|matrone|fille/.test(b.membres?.[0]?.geo || ''), k = { archerTroyen: 'archer', charT: 'char' }[b.type] || b.type, qui = b.civ ? femme ? 'femme' : 'homme' : k;
    if (quoi === 'n') { if (t - (this.der.un ?? -9) < .5) return true; this.der.un = t; const v = Math.max(.42, this.vol(x, z)), m = b.civ ? 'mn_civ' : heros ? 'mn_heros' : 'mn_' + b.type; if (!T[m]) return false; this.motif_(m, .9 * v, this.pan(x, z) * .5); const p = b.civ ? 'v_n_' + qui : heros ? 'v_' + k + '1' : 'v_n_' + (T['v_n_' + b.type] ? b.type : k); if (T[p]) this.dire_(p, .80 * v, this.pan(x, z) * .5, b.civ ? .22 : .42); return true; }
    const m = b.civ && T['m_civ' + (b.spec || '')] ? 'm_civ' + (b.spec || '') : 'm_' + b.type; if (!T[m]) return false; if (echo) { this.motif_(m, .5, 0, echo); return true; }
    if (t - (this.der.uc ?? -9) < .10) return true; this.der.uc = t; for (const g of this.motifs_ || []) g.gain.setTargetAtTime(0, t, .06); this.motifs_ = [this.motif_(m, heros ? 1 : .85, this.pan(x, z) * .4)];
    // on ne coupe la parole à personne, et l'on ne bavarde pas
    if (t < (this.finV ?? 0) - .15 || t - (this.dernV?.[qui] ?? -99) < (heros ? 1.2 : 3.2)) return true; let n = 0; while (T['v_' + qui + (n + 1)]) n++; if (!n) return true; let i = 1 + (Math.random() * n | 0); const D = this.dits_ ??= {}; if (n > 1 && i === D[qui]) i = 1 + i % n; D[qui] = i; (this.dernV ??= {})[qui] = t; const p = 'v_' + qui + i; this.dire_(p, heros ? .95 : .78, this.pan(x, z) * .4, .05); return qui + i;
  }
  motif_(nom, v, p = 0, quand = 0) { const c = this.c, s = c.createBufferSource(), g = c.createGain(), i = this.table[nom]; s.buffer = this.banques[i[2]]; s.playbackRate.value = 2 ** (((TON[this.fichier] ?? -2) + 2) / 12); g.gain.value = v; this.brancher_(s, g, p, this.fx); s.start(c.currentTime + quand, Math.max(0, i[0] - .005), i[1] + .02); return g; }
  // la voix passe devant : la musique s'incline un instant
  dire_(nom, v, p = 0, quand = 0) { const i = this.table[nom], t = this.c.currentTime; this.echantillon(nom, v, 1, p, quand); this.finV = t + quand + i[1]; const g = this.mus.gain, m = this.vMus * .54; g.setTargetAtTime(m * .62, t + quand, .10); g.setTargetAtTime(m, this.finV - .25, .45); }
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
