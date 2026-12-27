// Frapper de côté ou dans le dos : ce que vaut une bonne manœuvre.
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
export const Combat2 = {
  // de quel côté la troupe b frappe-t-elle la troupe e ? 0 : de face, 1 : de flanc, 2 : dans le dos
  cote_(b, e) {
    const M = e.fl_ ??= new Map(), q = M.get(b.id); if (q && q[1] > this.t) return q[0]; let k = 0;
    if (!e.serre && !e.T.geant && !e.civ && e.N > 1 && !e.haut) { const [x, z] = e.centre(), [u, v] = b.centre(); let f = e.cap; if (e.melee && e.cible?.membres && !e.cible.mort) { const [p, r] = e.cible.centre(); f = Math.atan2(p - x, r - z); } const d = Math.abs(angle(Math.atan2(u - x, v - z) - f)); k = d > 2.0 ? 2 : d > .96 ? 1 : 0; }
    if (M.size > 24) M.clear(); M.set(b.id, [k, this.t + .5]); if (k) { e.cerne = this.t + 1.2; if (b.camp && this.t - (e.ditFl ?? -99) > 7) { e.ditFl = this.t; const [x, z] = e.centre(); this.dire('cote', [x, z, k]); } } return k;
  },
  // le flanc, un tiers de plus ; le dos, presque le double. Qui est pris de côté rend aussi moins bien les coups
  avantage() { return 1; }, // un coup vaut un coup, d'où qu'il vienne
};

