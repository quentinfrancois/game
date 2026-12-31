// Le relevé des saccades : chaque image arrivée en retard est notée, avec ce que le joueur faisait et ce que le jeu venait de changer.
// Un essai sur un ordinateur ne dit rien d'une tablette : ici, c'est l'appareil lui-même qui raconte, sur la page de pause.
const DUREE = 180, TRANCHE = 10, PIRES = 4;
export class Releve {
  constructor() { this.L = []; this.P = []; this.t = 0; this.avant = null; this.saute = 3; }
  // l'image attendue juste après une pause, un chargement : elle ne compte pas
  souffler() { this.saute = 3; this.avant = null; }
  // dt : entre deux images ; T : battement de l'écran ; js : calcul de la précédente ; geste : la carte bouge ; etat : { nom : valeur }, ce qui a pu changer
  noter(dt, T, js, geste, etat) {
    this.t += dt; const a = this.avant; this.avant = etat; if (this.saute > 0) { this.saute--; return; }
    let b = this.L.at(-1); if (!b || this.t - b.t > TRANCHE) { this.L.push(b = { t: this.t, n: 0, r: 0, g: 0, s: 0, m: 0 }); while (this.t - this.L[0].t > DUREE) this.L.shift(); } b.n++; b.s += dt; if (dt > b.m) b.m = dt;
    if (dt < Math.max(.028, (T || 1 / 60) * 1.7)) return; b.r++; if (geste) b.g++;
    const c = []; if (a) for (const k in etat) if (etat[k] !== a[k]) c.push(k); if (js > dt * .55) c.unshift('calcul ' + Math.round(js * 1000)); this.P.push({ t: this.t, d: dt, g: geste, c }); if (this.P.length > 60) this.P = this.pires().slice(0, 30);
  }
  pires() { return this.P.filter(p => this.t - p.t < DUREE).sort((x, y) => y.d - x.d); }
  // en clair, pour la page de pause ; vide tant qu'il n'y a pas assez à dire
  dire() {
    let n = 0, r = 0, g = 0, s = 0; for (const b of this.L) { n += b.n; r += b.r; g += b.g; s += b.s; } if (n < 300) return ''; const m = this.pires(), ms = v => Math.round(v * 1000), age = v => v < 60 ? Math.round(v) + ' s' : Math.floor(v / 60) + ' min ' + Math.round(v % 60) + ' s';
    return `Ces ${age(s)} de jeu : ${r ? `<b>${r} image${r > 1 ? 's' : ''} en retard</b> sur ${n}${g ? `, dont ${g} en bougeant la carte` : ''}` : `<b>aucune image en retard</b> sur ${n}`}.` + (m.length ? `<br><small style="opacity:.62;font-size:.72em;line-height:1.35;display:block">${m.slice(0, PIRES).map(p => `${ms(p.d)} ms il y a ${age(this.t - p.t)}${p.g || p.c.length ? ` (${[...(p.g ? ['carte'] : []), ...p.c].join(', ')})` : ''}`).join(' · ')}</small>` : '');
  }
}
