// La fluidité d'abord. On compte les images qui arrivent en retard ; dès qu'il y en a trop, on allège ce qui se voit le moins,
// et dès que l'appareil respire, on rend la netteté. Un réglage qui a échoué n'est plus retenté : chaque essai se verrait.
// Changer de cran refait plusieurs grandes images d'un coup : c'est une saccade de plus. Jamais pendant que la carte bouge, et jamais vers le haut en pleine bataille.

// du plus beau au plus léger : netteté de l'image, herbe, finesse des corps, reflet [une image sur, taille], côté de la carte des ombres mobiles
// la netteté baisse en dernier : une image floue se voit avant tout le reste
const CRANS = [
  [2, 1, 1, 2, .40, 1], [1.85, 1, 1, 2, .38, 1], [1.7, .85, .9, 3, .36, 1], [1.6, .70, .85, 3, .32, .84],
  [1.5, .55, .8, 4, .30, .84], [1.4, .40, .7, 6, .26, .67], [1.3, .30, .6, 0, 0, .67], [1.15, .20, .5, 0, 0, .5],
];
// un téléphone serre trois points là où une tablette en met deux, sur un écran bien plus petit : aux crans de la tablette, il ne dessinait qu'un tiers de ses points et tout y paraissait mou.
// À ces crans-ci, il en dessine encore moitié moins qu'elle
const TEL = [3, 2.8, 2.6, 2.4, 2.2, 2, 1.75, 1.4];
// une grande fenêtre d'ordinateur peut demander treize millions de points par image, plus du double d'une tablette : là, c'est leur nombre (en millions) qui compte
const POINTS = [6.4, 5.6, 4.8, 4.3, 3.9, 3.5, 3.1, 2.7];
// la netteté à donner à une fenêtre de L sur H ; jamais moins d'un point par point de page
export const netteteDe = (dpr, points, L, H) => Math.min(dpr, Math.max(1, Math.sqrt(points * 1e6 / Math.max(1, L * H))));
const JOUR = 864e5, ATTENTE = 3, rang = (L, k) => { const T = Float32Array.from(L).sort(); return T[Math.min(T.length - 1, T.length * k | 0)]; };

export class Fluide {
  // appliquer(cran) : met les réglages en place ; doigt : tablette ou téléphone ; tel : téléphone
  constructor(appliquer, doigt, tel) {
    this.tel = tel; this.cle = tel ? 'kleos-finesse3' : 'kleos-finesse2';
    this.appliquer = appliquer; this.L = []; this.J = []; this.calme = 0; this.mal = 0; this.pause = 1.5; this.cible = 1 / 60; this.t = 0; this.tMonte = -99; this.tSonde = -999; this.ips = 0; this.haut = 0; this.sonde = null; this.limite = false; this.trente = false; this.demi = false; this.tDemi = 0; this.du = null; this.combat = false;
    let n = 2; this.doigt = doigt; try { const g = JSON.parse(localStorage.getItem(this.cle)); if (g) { n = Math.min(CRANS.length - 1, Math.max(0, g.n | 0)); const age = (Date.now() - g.j) / JOUR; if (age < 3) this.haut = Math.min(n, Math.max(0, (g.h | 0) - (age > 1 ? 1 : 0))); } } catch { } if (doigt) this.haut = Math.max(this.haut, Math.min(1, n)); this.mettre(n, true);
  }
  mettre(n, muet) { this.n = n; const [dpr, herbe, detail, reflet, taille, carte] = CRANS[n]; this.appliquer({ dpr: this.tel ? TEL[n] : dpr, points: this.doigt ? 99 : POINTS[n], herbe, detail, reflet, taille, carte }); this.vider(); this.pause = .5; if (!muet) this.retenir(); }
  retenir() { try { localStorage.setItem(this.cle, JSON.stringify({ n: this.n, h: this.haut, j: Date.now() })); } catch { } }
  vider() { this.L.length = this.J.length = this.dur = 0; }
  // l'écran revient d'une veille, d'un menu ou d'un chargement : ces images-là ne comptent pas
  souffler(s = 1) { this.pause = Math.max(this.pause, s); this.sonde = this.du = null; this.vider(); }
  // tant que les doigts bougent la carte, on attend qu'ils se posent, mais pas plus de trois secondes
  alleger(k) { if (!this.geste) return this.baisser(k); this.du = { k, t: 0 }; this.mal = this.calme = 0; this.vider(); }
  baisser(k) { this.calme = this.mal = 0; if (this.combat) this.haut = Math.max(this.haut, Math.min(CRANS.length - 1, this.n + k)); /* ce que la bataille n'a pas supporté, on ne le rend pas entre deux assauts */ if (this.t - this.tMonte < 30) { this.haut = this.n + 1; this.tMonte = -99; } if (this.n < CRANS.length - 1) this.mettre(Math.min(CRANS.length - 1, this.n + k)); else this.haut = Math.min(this.haut, this.n); }
  // trente images par seconde pile : est-ce l'appareil qui se limite (économie d'énergie, trop chaud) ou nous qui le chargeons ?
  // on laisse passer quelques images sans rien dessiner : si le rythme remonte, c'était nous
  sonder(dt) { this.sonde.push(dt); if (this.sonde.length < 7) return; const v = rang(this.sonde.slice(3), .4); this.sonde = null; this.tSonde = this.t; this.vider(); if (v > .025) { this.limite = true; this.cible = 1 / 30; this.mal = 0; } else this.alleger(2); }
  // dt : temps entre deux images ; js : ce que le jeu a mis à préparer la sienne ; geste : la carte bouge ; combat : on se bat
  noter(dt, js, geste = false, combat = false) {
    this.t += dt; this.geste = geste; this.combat = combat; if (this.du) { if (!geste || (this.du.t += dt) > ATTENTE) { const k = this.du.k; this.du = null; this.baisser(k); } return; } if (this.sonde) return dt > .25 ? this.souffler() : this.sonder(dt); if (this.pause > 0) { this.pause -= dt; return; } if (dt > .25) return this.souffler(); this.L.push(dt); this.J.push(js); this.dur += dt; if (this.L.length < 60 && !(this.L.length > 17 && this.dur > 1.3)) return; // très lent : on n'attend pas soixante images pour réagir
    const { L, J } = this, n = L.length, bas = rang(L, .15), m = rang(L, .5), j = rang(J, .5); this.ips = n / L.reduce((s, v) => s + v, 0);
    if ((this.limite || this.trente) && m < .025) { this.limite = this.trente = false; this.cible = 1 / 60; } const but = this.cible;
    if (!this.limite && !this.trente && bas > .0305 && m < .036 && this.t - this.tSonde > 60) { this.vider(); this.sonde = []; return; }
    // un écran à cent vingt battements que l'on ne suit pas toujours : soixante bien réguliers valent mieux
    // Safari donne parfois une image juste après une image en retard : sur un écran ordinaire, ces quelques images courtes ne prouvent rien. Il faut huit images de suite plus rapides que ses soixante battements
    if (!this.demi && bas < .0105 && this.t > this.tDemi) { let r = 0, s = 0; const H = []; for (let i = 0; i < n; i++) { if (L[i] > bas * 1.5) r++; s += L[i] - (i > 7 ? L[i - 8] : 0); if (i > 6) H.push(s / 8); } if (r / n > .08 && rang(H, .15) < .0133) { this.demi = true; this.vider(); return; } }
    // une image sur deux, et elles n'arrivent plus qu'à trente : l'écran n'est pas, ou plus, un écran rapide
    if (this.demi && m > .026) { this.demi = false; this.tDemi = this.t + 30; this.vider(); return; }
    // les retards ; une image longue à calculer, isolée, n'est pas la faute du dessin
    let r = 0; for (let i = 0; i < n; i++) if (L[i] > but * 1.4 && (J[i] < but * .9 || j > but * .7)) r++; r /= n; this.retard = r; this.vider();
    if (r > .05) { this.calme = 0; this.mal += r > .25 ? 2 : 1; if (this.mal >= 2 && this.n === CRANS.length - 1 && !this.trente && bas > .028 && m < .036) { this.trente = true; this.cible = 1 / 30; this.haut = this.mal = 0; return; } // au plus léger, soixante images restent hors de portée : trente bien régulières, et on rend la netteté qu'elles permettent
      if (this.mal >= 2) this.alleger(r < (this.doigt && combat ? .12 : .5) ? 1 : m > but * 3.2 && j < m * .6 ? 4 : m > but * 2.2 && j < m * .6 ? 3 : 2); return; } // deux ou trois fois trop lent à cause du dessin : on va droit au bon cran. En bataille sur tablette, deux crans d'un coup : une saccade au lieu de deux
    this.mal = Math.max(0, this.mal - .5); if (r > .017) { this.calme = 0; return; } this.calme += n * m;
    if (this.calme > (this.doigt ? 20 : 12) && !geste && !combat && this.n > this.haut && !this.limite && j < but * .62) { this.calme = 0; this.tMonte = this.t; this.mettre(this.n - 1); }
  }
}
