// Les petites marques posées sur le jeu : médaillons, couronnes, gouttes, « +3 ». Chacune a sa petite image, dessinée une fois puis seulement déplacée.
// Avant, elles étaient peintes sur une toile grande comme l'écran, effacée et remise à chaque image : presque vide, elle coûtait pourtant à Safari quatre images par seconde.
export class Vignettes {
  constructor(boite) { this.boite = boite; this.T = {}; this.libres = []; this.n = 0; this.d = 1; }
  debut(d, W, H) { this.n++; this.W = W; this.H = H; if (d !== this.d) { this.d = d; for (const k in this.T) for (const v of this.T[k].values()) v.etat = null; } }
  // qui la porte, ce qui la ferait redessiner, où elle est ; a : demi-largeur, h et b : place au-dessus et au-dessous du point
  poser(sorte, qui, etat, px, py, a, h, b, dessin, alpha = 1) {
    if (px < -a || px > this.W + a || py < -b || py > this.H + h) return; const M = this.T[sorte] ??= new Map(), d = this.d; let v = M.get(qui);
    if (!v) { v = this.libres.pop(); if (!v) { const c = document.createElement('canvas'); this.boite.append(c); v = { c, x: c.getContext('2d') }; } v.etat = v.ou = v.al = null; v.c.style.display = ''; M.set(qui, v); }
    v.n = this.n; if (v.etat !== etat) {
      v.etat = etat; const { c, x } = v, L = Math.ceil(2 * a * d / 8) * 8, H = Math.ceil((h + b) * d / 8) * 8; v.a = L / d / 2; v.h = h; if (c.width !== L || c.height !== H) { c.width = L; c.height = H; c.style.width = L / d + 'px'; c.style.height = H / d + 'px'; } else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, L, H); }
      x.setTransform(d, 0, 0, d, L / 2, h * d); dessin(x);
    }
    const ou = `translate3d(${Math.round((px - v.a) * d) / d}px,${Math.round((py - v.h) * d) / d}px,0)`; if (v.ou !== ou) v.c.style.transform = v.ou = ou; const al = Math.round(alpha * 50) / 50; if (v.al !== al) v.c.style.opacity = v.al = al;
  }
  // celles que personne n'a posées cette fois disparaissent ; leur image resservira
  fin() { for (const k in this.T) for (const [q, v] of this.T[k]) if (v.n !== this.n) { this.T[k].delete(q); if (this.libres.length < 24) { v.c.style.display = 'none'; this.libres.push(v); } else v.c.remove(); } }
}
