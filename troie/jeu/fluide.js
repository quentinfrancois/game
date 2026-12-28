// La fluidité d'abord. On mesure chaque image ; dès que le rythme baisse, on allège ce qui se voit le moins,
// et dès que l'appareil respire, on rend la netteté. Un réglage qui a échoué n'est pas retenté tout de suite.

// du plus beau au plus léger : netteté de l'image, herbe, finesse des corps, reflet [une image sur, taille], ombres mobiles [une image sur, côté de la carte]
const CRANS = [
  [1.75, 1, 1, 2, .42, 1, 1], [1.62, 1, 1, 3, .36, 2, 1], [1.5, .85, .9, 4, .32, 2, 1], [1.35, .75, .85, 5, .28, 2, .72],
  [1.2, .6, .75, 6, .25, 3, .72], [1.05, .45, .65, 0, 0, 3, .67], [.9, .35, .5, 0, 0, 4, .5],
];
const CLE = 'kleos-cran', mediane = (L, k = .5) => { const T = Float32Array.from(L).sort(); return T[Math.min(T.length - 1, T.length * k | 0)]; };

export class Fluide {
  // appliquer(cran) : met les réglages en place ; doigt : tablette ou téléphone
  constructor(appliquer, doigt) {
    this.appliquer = appliquer; this.doigt = doigt; this.L = []; this.J = []; this.calme = 0; this.pause = 1.5; this.cible = 1 / 60; this.refus = CRANS.map(() => 0); this.t = 0; this.essai = 0; this.suite = []; this.ips = 0;
    let n = doigt ? 1 : 0; try { n = Math.min(CRANS.length - 1, Math.max(0, parseInt(localStorage.getItem(CLE) ?? n) || 0)); } catch { } this.mettre(n, true);
  }
  mettre(n, muet) { this.n = n; const [dpr, herbe, detail, reflet, taille, ombre, carte] = CRANS[n]; this.appliquer({ dpr, herbe, detail, reflet, taille, ombre, carte }); this.L.length = this.J.length = 0; this.pause = .5; if (!muet) try { localStorage.setItem(CLE, n); } catch { } }
  // l'écran revient d'une veille, d'un menu ou d'un chargement : ces images-là ne comptent pas
  souffler(s = 1) { this.pause = Math.max(this.pause, s); this.L.length = this.J.length = 0; }
  // dt : temps entre deux images ; js : ce que le jeu a mis à préparer la sienne
  noter(dt, js) {
    this.t += dt; if (this.pause > 0) { this.pause -= dt; return; } if (dt > .25) return this.souffler(); this.L.push(dt); this.J.push(js); if (this.L.length < 40) return;
    const m = mediane(this.L), lent = mediane(this.L, .85), j = mediane(this.J); this.L.length = this.J.length = 0; this.ips = this.ips ? this.ips + (1 / m - this.ips) * .4 : 1 / m; const but = this.cible;
    if (m > but * 1.13 || lent > but * 1.55) { this.calme = 0; if (this.essai) { this.refus[this.n] = this.t + Math.min(600, 40 * 2 ** this.essai++); }
      // économie d'énergie : l'iPad bloque lui-même l'image à trente par seconde, et rien de ce que l'on allège n'y change
      this.suite.push(m); if (this.suite.length > 2) { const [a, b, c] = this.suite.slice(-3); if (but < .02 && [a, b, c].every(v => v > .0320 && v < .0346) && j < .012) { this.cible = 1 / 30; this.suite.length = 0; return this.mettre(this.avant ?? this.n); } }
      if (this.suite.length === 1) this.avant = this.n; if (this.n < CRANS.length - 1) this.mettre(Math.min(CRANS.length - 1, this.n + (m > but * 1.7 ? 2 : 1))); return; }
    this.suite.length = 0; this.calme += m * 40; if (this.cible > .02 && m < .025) this.cible = 1 / 60;
    if (this.calme > 9 && this.n && lent < but * 1.2 && j < but * .62 && this.refus[this.n - 1] < this.t) { this.calme = 0; this.essai ||= 1; this.mettre(this.n - 1); } else if (this.calme > 25) this.essai = 0;
  }
}
