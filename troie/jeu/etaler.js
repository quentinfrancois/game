// Dessiner une scène lourde sur plusieurs images, à parts égales : une image qui coûte deux fois plus que ses voisines arrive en retard, et l'oeil le voit.
// La scène est préparée comme d'habitude ; on ne laisse passer que ce qui tient dans la part du jour, le reste attend l'image suivante. Rien n'est oublié, rien n'est dessiné deux fois.
const poids = (g, o) => { const n = Math.min(g.index ? g.index.count : g.attributes.position?.count || 0, g.drawRange.count), k = o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 1; return n * Math.min(k, 1e6) / 3 + 2500; }; // un dessin, même tout petit, coûte autant que quelques milliers de triangles

export class Etale {
  constructor(r) { this.r = r; this.faits = new Map(); this.total = 6e5; this.somme = 0; }
  debut() { this.faits.clear(); this.somme = 0; }
  // dessin(k) : le rendu habituel, dans la même cible ; k sur n : la part du jour. La dernière prend tout ce qui reste
  part(k, n, dessin) {
    const r = this.r, vrai = r.renderBufferDirect, F = this.faits, but = k >= n - 1 ? Infinity : this.total / n; let s = 0;
    r.renderBufferDirect = (c, sc, g, m, o, gr) => { const b = 1 << ((gr ? g.groups.indexOf(gr) + 1 : 0) * 3 + m.side) % 31, v = F.get(o) || 0; if (v & b || s >= but) return; F.set(o, v | b); s += poids(g, o); vrai.call(r, c, sc, g, m, o, gr); };
    try { dessin(); } finally { r.renderBufferDirect = vrai; } this.somme += s; if (k >= n - 1) this.total = this.somme;
  }
}
