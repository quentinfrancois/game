// La grande armée : un assaut sur trois, l'ennemi se rassemble dans la plaine, forme ses rangs, puis marche d'un même pas sur la cité.
import { brume } from './brume.js'; import { ILE } from './chapitre.js';
import { separes, repartir } from './bataille.js';

const NOMS = [['cyclope', 'un Cyclope', 'Cyclopes'], ['charT', 'des chars', 'chars'], ['char', 'des chars', 'chars'], ['amazone', 'des cavalières', 'cavalières'], ['cavalier', 'des cavaliers', 'cavaliers'], ['ajax', 'Ajax', 'Ajax']];
const QUI = j => !j.grec ? 'achéenne' : ILE ? 'cicone' : 'troyenne';

export const Ost = {
  grande(k) { return k % 3 === 0; },
  plusGrand(k) { return this.grande(k) ? 16 : 9; },
  place_(k) { return this.grande(k) ? 29 : 20; },
  hommes(L) { return L.reduce((s, b) => s + b.membres.length, 0); },
  // le lieu du rassemblement : en chemin, assez loin des murs pour laisser le temps de se préparer
  rassembler(L, but) {
    if (L.length < 4) return; const N = L.length, mx = L.reduce((s, b) => s + b.x, 0) / N, mz = L.reduce((s, b) => s + b.z, 0) / N, T = this.devant(16), D = Math.hypot(T[0] - mx, T[1] - mz) || 1, dx = (T[0] - mx) / D, dz = (T[1] - mz) / D, r = Math.min(5, Math.ceil(Math.sqrt(N * 1.6)));
    const nous = this.batis.filter(b => b.camp && !b.mort), loin = (x, z) => { let d = 1e9; for (const b of nous) d = Math.min(d, Math.hypot(b.x - x, b.z - z)); return d; }, lieux = [];
    // entre eux et nous, à bonne distance de nos murs : un endroit dégagé, où les rangs se forment bien
    for (let t = .04; t < .62; t += .06) for (let w = -60; w <= 60; w += 20) { const x = mx + dx * D * t - dz * w, z = mz + dz * D * t + dx * w; if (separes(L[0].x, L[0].z, x, z, 0)) continue; lieux.push([x, z, L.reduce((s, b) => s + Math.hypot(b.x - x, b.z - z), 0) / N * .16 + (t < .3 ? (.3 - t) * 60 : 0) + Math.max(0, 100 - loin(x, z)) + Math.abs(w) * .05]); }
    if (!lieux.length) return; const places = (x, z) => L.map((b, i) => { const a = (i % r - (r - 1) / 2) * 10, e = -(i / r | 0) * 9; return [x + a * dz + e * dx, z - a * dx + e * dz]; });
    let P = null, x, z, m = 1e9; for (const [u, v, c] of lieux.sort((a, b) => a[2] - b[2]).slice(0, 14)) { const V = places(u, v), Q = repartir(u, v, V), e = c + Q.reduce((t, q, i) => t + Math.hypot(q[0] - V[i][0], q[1] - V[i][1]), 0) / N; if (e < m) { m = e; P = Q; x = u; z = v; } }
    // l'infanterie devant, les archers ensuite, chars et cavaliers aux ailes
    const rang = b => b.T.geant ? 0 : b.T.famille === 'arc' ? 2 : b.cav ? 3 : 1; L = [...L].sort((a, b) => rang(a) - rang(b));
    L.forEach((b, i) => { b.aller(...P[i]); }); (this.osts ??= []).push({ L, but, etat: 'plaine', t: 0, x, z }); brume.devoiler(x, z, 30);
    const avec = NOMS.map(([t, un, des]) => { const n = L.filter(b => b.type === t).length; return n && (n > 1 && un[0] !== 'd' && t !== 'ajax' ? n + ' ' + des : un); }).filter(Boolean);
    this.dire('alerte', `Une armée ${QUI(this)} se rassemble dans la plaine : ${this.hommes(L)} hommes${avec.length ? ', avec ' + (avec.length > 1 ? avec.slice(0, -1).join(', ') + ' et ' : '') + avec.at(-1) : ''}.`); this.dire('ping', [x, z]); this.son.jouer('cor');
  },
  menerOsts(dt) {
    if (!this.osts?.length || (this.ostT = (this.ostT || 0) - dt) > 0) return; const e = .4; this.ostT = e;
    for (const G of this.osts) {
      G.L = G.L.filter(b => !b.mort && b.membres.length); if (!G.L.length) continue; G.t += e; const n = G.L.length, x = G.L.reduce((s, b) => s + b.x, 0) / n, z = G.L.reduce((s, b) => s + b.z, 0) / n;
      if (G.etat === 'plaine') {
        const la = G.L.filter(b => Math.hypot(b.x - b.poste[0], b.z - b.poste[1]) < 9).length, heurt = G.L.some(b => b.cible?.membres); if (!heurt && G.t < 95 && (la < n * .85 || G.t < 14)) continue;
        G.etat = 'marche'; G.t = 0; const cible = G.but.mort || !G.but.genre && !G.but.camp ? this.donjon : G.but; G.L.forEach((b, i) => { b.but = cible; b.ordre = 'assaut'; b.dec = [((i % 3) - 1) * 9, 0]; b.route = []; });
        this.dire('alerte', `L’armée ${QUI(this)} marche sur ${this.cite_} : ${this.hommes(G.L)} hommes !`); this.dire('ping', [x, z]); this.son.jouer('cor'); this.son.jouer('tambour'); continue;
      }
      // d'un même pas jusqu'au premier choc ; leur poussière les trahit de loin
      const pas = Math.min(...G.L.map(b => b.T.vit)); let front = 0; for (const b of G.L) if (b.cible) front++; for (const b of G.L) b.pasG = front || G.t > 150 ? 0 : pas; if (!front) brume.devoiler(x, z, 20); if (front > n * .4 || G.t > 240) { G.L.forEach(b => { b.pasG = 0; }); G.fini = true; }
    }
    this.osts = this.osts.filter(G => G.L.length && !G.fini);
  },
};
