// La mer que l'on entend : chaque lame que l'on voit se renverser a son propre bruit, au même instant et du même côté ; la houle qui cogne la pierre, l'eau qui clapote contre les coques et glisse le long de celles qui filent.
import { temps } from './troupes.js';
import { vent } from './vent.js';
const R = Math.random, H = Math.hypot, lisse = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// la planche de bruit que lit la mer (voir lam dans eau.js) : ici lue au même endroit, pour tomber sur la même lame
const lu = (u, v, c) => { const { d, S } = vent.bruit; u = (u - Math.floor(u)) * S - .5; v = (v - Math.floor(v)) * S - .5; const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = (a, b) => d[((b + S) % S * S + (a + S) % S) * 4 + c]; return ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g) / 255; };
const irr = x => (lu(x * .0041, .37, 1) - .5) * 2.1 + (lu(x * .019, .71, 2) - .5) * .42, houle = (x, d, t) => d / 11.5 + t * .155 + irr(x);
// quand chaque prise est au plus fort, en secondes : la lame part un peu avant qu'on la voie tomber
const PV = [.9, .8, .9, 2.0, 1.4, 1.9, 1.2, 1.3, 1.9], PB = [.8, 1.3, .9, 1.3, 1.2, 1.1, 1.1, 1.1];
export class Ressac {
  constructor(vives) { this.V = vives; this.t = 0; this.nv = new Map(); this.nc = new Map(); this.tc = 1; this.O = { coque: 0, pan: 0 }; }
  // une prise, jamais deux fois la même de suite ; ce qui est loin est plus sourd
  prise(son, nom, n, v, d, x, z, p, avance = 0) { let i; do i = 1 + (R() * n | 0); while (i === this['d' + nom] && n > 1); this['d' + nom] = i; return son.echantillon(nom + i, v * (.8 + .4 * R()), .93 + R() * .14, son.pan(x, z), p ? Math.max(0, avance - p[i - 1]) : 0, d > 52 ? son.loin : undefined); }
  maj(son, jeu, dt) {
    const O = this.O; if (!son.c || son.muet || !son.table?.vague1 || !vent.bruit) return O; if ((this.t -= dt) > 0) return O; this.t = .11;
    const [u, v, h] = son.oreille, T = temps.value, B = jeu.cine ? .6 : 1, sonne = (x, z, m) => { const d = H(x - u, z - v) + h * .34; return d < m ? [(1 - d / m) ** 1.5, d] : null; }; let n = 0;
    for (const [i, [x, z, nx, nz]] of this.V.rive.entries()) { const X = x + nx * 10, k = sonne(X, z + nz * 10, 128); if (!k) { this.nv.delete(i); continue; } const id = Math.floor(houle(X, 10, T) - .11), a = this.nv.get(i); this.nv.set(i, id); if (a === undefined || id === a || n > 2) continue;
      const am = lisse(lu(X * .0085 + id * .317, id * .173, 0) * .7 + lu(X * .031 + id * .71, id * .39, 1) * .3, .30, .56); if (am < .12) continue; n++; this.prise(son, 'vague', 9, .72 * k[0] * (.35 + .65 * am) * B, k[1], X, z, PV, 2.0); }
    for (const [x, z, d] of this.caps()) { const c = x + ',' + z, k = sonne(x, z, 96); if (!k) { this.nc.delete(c); continue; } const id = Math.floor(houle(x, d, T) + .21), a = this.nc.get(c); this.nc.set(c, id); if (a !== undefined && id !== a && R() < .8 && n++ < 4) this.prise(son, 'brise', 8, .55 * k[0] * (.4 + .6 * R()) * B, k[1], x, z, PB, 1.45); }
    // le long des coques et des pieux
    let m = 0, pm = 0; const L = []; for (const q of jeu.flotte || []) { if (q.etat === 'chantier' || q.etat === 'lancement') continue; const k = sonne(q.x, q.z, 78); if (!k) continue; L.push([q.x, q.z, k[0], k[1], 1]); const w = k[0] * Math.min(1, Math.abs(q.v || 0) / 6); if (w > m) { m = w; pm = son.pan(q.x, q.z); } }
    for (const [x, z] of this.V.quais.values()) { const k = sonne(x, z, 70); if (k) L.push([x, z, k[0], k[1], 0]); } O.coque = m; O.pan = pm * .8;
    if ((this.tc -= .11) <= 0) { this.tc = .5 + R() * 1.9; let s = 0; for (const q of L) s += q[2]; let r = R() * s; for (const [x, z, k, d, nef] of L) if ((r -= k) <= 0) { nef && R() < .4 ? this.prise(son, 'creux', 4, .50 * k * B, d, x, z) : this.prise(son, 'clapot', 10, .62 * k * B, d, x, z); break; } }
    return O;
  }
  // les caps où la houle sonne : un tous les vingt mètres, et le môle quand il y a un port
  *caps() { if (!this.L) { this.L = []; for (const q of this.V.caps || []) if (!this.L.some(p => H(p[0] - q[0], p[1] - q[1]) < 20)) this.L.push(q); } yield* this.L; for (const q of this.V.moles.values()) yield q; }
}
