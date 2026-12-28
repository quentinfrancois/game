// Dans la mêlée, un homme poussé, relevé ou serré par ses voisins change parfois de place d'un coup, de quelques centimètres.
// Le combat garde sa place exacte ; à l'écran, l'écart est absorbé puis rendu en un dixième de seconde. Personne ne saute plus.
const LIN = 45, ANG = 110, tour = a => (a = (a + Math.PI) % (Math.PI * 2), a < 0 ? a + Math.PI : a - Math.PI);
export function adoucir(jeu, dt) {
  const D = 1 / dt, kl = Math.exp(-dt * 10), ka = Math.exp(-dt * 12), sl = LIN * dt * dt, sa = ANG * dt * dt; for (const b of jeu.bats) { if (b.cache) continue; for (const a of b.membres) {
    const dx = a.x - a.lx, dz = a.z - a.lz, dc = tour(a.cap - a.lc); a.lx = a.x; a.lz = a.z; a.lc = a.cap; if (!(dx * dx + dz * dz < 4)) { a.ox = a.oz = a.oc = a.lvx = a.lvz = a.lw = 0; continue; }
    if (a.etat !== 'vif') { a.ox *= kl; a.oz *= kl; a.oc *= ka; a.lvx = dx * D; a.lvz = dz * D; a.lw = dc * D; continue; }
    // ce que le mouvement d'avant annonçait, et ce qui le dépasse
    let ex = dx - a.lvx * dt, ez = dz - a.lvz * dt, ec = dc - a.lw * dt; const e = Math.hypot(ex, ez), f = e > sl ? 1 - sl / e : 0; ex *= f; ez *= f; ec = Math.abs(ec) > sa ? ec - Math.sign(ec) * sa : 0;
    a.lvx = (dx - ex) * D; a.lvz = (dz - ez) * D; a.lw = (dc - ec) * D; a.ox = (a.ox - ex) * kl; a.oz = (a.oz - ez) * kl; a.oc = (a.oc - ec) * ka; const o = Math.hypot(a.ox, a.oz); if (o > .7) { a.ox *= .7 / o; a.oz *= .7 / o; } if (Math.abs(a.oc) > .9) a.oc = Math.sign(a.oc) * .9;
  } }
}
