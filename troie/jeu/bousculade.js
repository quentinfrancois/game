// Chacun occupe sa place : hommes, chevaux, chars et géants ne se traversent plus, et deux troupes au repos ne s'arrêtent pas l'une dans l'autre.
import { bloque } from './monde.js';
import { pointLibre, droit } from './bataille.js';

const S = Math.sin, C = Math.cos, TAILLE = 2.6, CLE = 4096;
const bx = [], bz = [], br = [], bm = [], ba = []; // les corps : centre, rayon, masse, à qui
// de quoi est fait chacun : un homme tient dans un cercle, un cheval dans deux, un attelage dans trois
export function corpsDe(a, f) {
  const T = a.T, b = a.bat, e = a.ech || 1.4; if (T.char && !a.aile && !a.pied && !a.seul) { const s = S(a.cap), c = C(a.cap), g = e / 1.42; f(a.x + s * .95 * g, a.z + c * .95 * g, 1.02 * g, 7); f(a.x - s * .55 * g, a.z - c * .55 * g, 1.05 * g, 7); if (a.ax !== undefined) f(a.ax, a.az, 1.10 * g, 7); return; }
  if (a.monte || T.cheval && !a.pied) { const s = S(a.cap), c = C(a.cap), g = e / 1.3; f(a.x + s * .82 * g, a.z + c * .82 * g, .56 * g, 3); f(a.x - s * .50 * g, a.z - c * .50 * g, .60 * g, 3); return; }
  if (T.titan) return f(a.x, a.z, 2.4, 60); if (T.boss) return f(a.x, a.z, 2.5, 60); if (T.geant) return f(a.x, a.z, 1.35, 16); if (T.creature) { const s = S(a.cap), c = C(a.cap); f(a.x + s * .7, a.z + c * .7, .8, 9); f(a.x - s * .6, a.z - c * .6, .8, 9); return; }
  f(a.x, a.z, b.civ ? .36 : T.hero ? .56 : .47, b.main ? 10 : T.hero ? 3 : b.civ ? .5 : 1);
}
export const Bousculade = {
  bousculer(dt) {
    this.nB = (this.nB || 0) + 1; const G = this.gB ??= new Map(); G.clear(); let n = 0; const poser = (x, z, r, m) => { bx[n] = x; bz[n] = z; br[n] = r; bm[n] = m; ba[n] = moi; const k = (Math.floor(x / TAILLE) + 300) * CLE + Math.floor(z / TAILLE) + 300, L = G.get(k); L ? L.push(n) : G.set(k, [n]); n++; }; let moi = null;
    for (const b of this.bats) { if (b.cache || b.dort || b.fige) continue; for (const a of b.membres) { if (a.etat !== 'vif' || a.sur || a.vole || a.ty > 1.2 || !isFinite(a.x)) continue; a.bpx = a.bpz = 0; moi = a; corpsDe(a, poser); } }
    for (let i = 0; i < n; i++) {
      const a = ba[i], x = bx[i], z = bz[i], r = br[i], u = Math.floor(x / TAILLE) + 300, v = Math.floor(z / TAILLE) + 300; for (let p = u - 1; p <= u + 1; p++) for (let q = v - 1; q <= v + 1; q++) { const L = G.get(p * CLE + q); if (L) for (const j of L) {
        if (j <= i) continue; const c = ba[j]; if (c === a) continue; let dx = x - bx[j], dz = z - bz[j]; const R = r + br[j], d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
        const cavA = bm[i] >= 3 && a.v > 4.5, cavC = bm[j] >= 3 && c.v > 4.5; if (a.camp !== c.camp && (cavA && bm[j] < 3 || cavC && bm[i] < 3)) continue; // une charge renverse, elle ne pousse pas
        let d = Math.sqrt(d2); if (d < .02) { const w = (a.id * 7 + c.id * 3) % 6.283; dx = S(w); dz = C(w); d = 1; } else { dx /= d; dz /= d; } const e = Math.min(.5, R - (d2 < .0004 ? 0 : d)), w = bm[j] / (bm[i] + bm[j]); a.bpx += dx * e * w; a.bpz += dz * e * w; c.bpx -= dx * e * (1 - w); c.bpz -= dz * e * (1 - w);
      } }
    }
    const f = Math.min(.55, dt * 14); for (let i = 0; i < n; i++) { const a = ba[i]; if (!a.bpx && !a.bpz) continue; let x = a.bpx * f, z = a.bpz * f; a.bpx = a.bpz = 0; const l = Math.hypot(x, z), m = 5.5 * dt; if (l > m) { x *= m / l; z *= m / l; } if (l < .0015) continue; const px = a.x, pz = a.z; this.bouger(a, x, z); if (a.ax !== undefined && !a.aile) { a.ax += a.x - px; a.az += a.z - pz; } }
    if ((this.desT = (this.desT || 0) - dt) <= 0) { this.desT = .6; this.desserrer(); }
  },
  /* ----- deux troupes ne sont jamais au même endroit : chacune a son terrain, même au plus fort de la mêlée ----- */
  terrain(b) { const n = b.membres.length; return n < 2 ? b.T.geant ? 2.6 : b.cav ? 2 : 1.3 : b.cav ? 1.1 + 1.85 * Math.sqrt(n) : .7 + 1.12 * Math.sqrt(n) * (b.ecart / 1.95); },
  // combien des nôtres serrent déjà cet ennemi : au-delà, on en choisit un autre
  dejaPris(b, e) { let n = 0; for (const q of this.bats) if (q !== b && q.camp === b.camp && q.cible === e && !q.civ && q.T.famille !== 'arc' && q.membres.length > 1) n++; return (e.T.geant ? n * 1.5 : Math.max(0, n - (e.membres.length > 24 ? 1 : 0)) * 7.5) - (b.cible === e ? 4 : 0); },
  espacer(dt) {
    const L = this.esp_ ??= []; L.length = 0; for (const b of this.bats) { if (b.civ || b.cache || b.haut || b.dort || b.decor || b.fige || b.commando || b.T.titan || b.aileC !== undefined || !b.membres.length) continue; const [x, z] = b.centre(); if (!isFinite(x)) continue; L.push({ b, x, z, r: this.terrain(b), n: b.membres.length, px: 0, pz: 0, vite: b.cav && b.v > 6, serre: b.etroit > 0 || !b.cav && b.N > 1 && b.marche && b.col < b.colMax && b.membres.length > b.col }); }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const p = L[i], q = L[j], ami = p.b.camp === q.b.camp; let dx = p.x - q.x, dz = p.z - q.z; const D = (p.r + q.r) * (ami ? 1 : .80); if (Math.abs(dx) > D || Math.abs(dz) > D) continue; let d = Math.hypot(dx, dz); if (d >= D) continue; if (p.serre || q.serre || (p.vite || q.vite) && (!ami || !(p.vite && q.vite)) || p.n < 2 && q.n < 2) continue; // une porte, un pont, une charge : on passe
      if (d < .3) { const w = (p.b.id * 2.4) % 6.283; dx = S(w); dz = C(w); d = 1; } const e = (D - d) * (ami ? 1 : .55), w = q.n / (p.n + q.n); p.px += dx / d * e * w; p.pz += dz / d * e * w; q.px -= dx / d * e * (1 - w); q.pz -= dz / d * e * (1 - w);
    }
    for (const p of L) { const l = Math.hypot(p.px, p.pz); if (l < .05) continue; const b = p.b, m = Math.min(l * 1.5, b.cav ? 4.2 : 3.1) * dt, x = p.px / l * m, z = p.pz / l * m; for (const a of b.membres) if (a.etat === 'vif' && !a.sur && !a.vole) this.bouger(a, x, z); if (b.main) continue; if (!bloque(b.x + x, b.z + z)) { b.x += x; b.z += z; } if (b.ordre === 'garder' && !b.garnison && !b.route.length && l > .6) b.poste = [b.poste[0] + x, b.poste[1] + z]; }
    // trop de monde sur la même proie, et d'autres tout près : les derniers arrivés en changent
    if ((this.espT = (this.espT || 0) - dt) > 0) return; this.espT = .7; for (const p of L) { const b = p.b, c = b.cible; if (b.ordre !== 'attaquer' || !c?.membres || b.T.famille === 'arc' || b.main || p.n < 2 || c.T.geant) continue; const A = L.filter(q => q.b.camp === b.camp && q.b.cible === c && q.b.T.famille !== 'arc' && q.n > 1).sort((u, v) => Math.hypot(u.x - c.x, u.z - c.z) - Math.hypot(v.x - c.x, v.z - c.z)); if (A.indexOf(p) < 2) continue; let m = 1e9, r = null; for (const q of L) { if (q.b.camp === b.camp || q.b === c || q.n < 2 || q.b.haut) continue; const d = Math.hypot(q.x - p.x, q.z - p.z), k = L.filter(t => t.b.camp === b.camp && t.b.cible === q.b).length; if (d > 34 || k > 1) continue; const v = d + k * 9; if (v < m && droit(p.x, p.z, q.x, q.z)) { m = v; r = q.b; } } if (r) { b.cible = r; b.passe = null; b.route = []; } }
  },
  // deux troupes amies au même endroit : la dernière venue se range à côté
  emprise(b) { const [x, z] = b.centre(); let r = 0; for (const a of b.membres) r = Math.max(r, Math.hypot(a.x - x, a.z - z)); return [x, z, Math.min(9, r) + (b.T.char ? 2.4 : b.cav ? 1.3 : .6)]; },
  desserrer() {
    const L = []; for (const b of this.bats) { if (b.civ || b.cache || b.haut || b.main || b.dort || b.decor || b.melee || b.cible || b.garnison || !b.membres.length || b.ordre !== 'garder' && !(b.ordre === 'aller' && !b.route.length) || b.marche || b.route.length || b.commando) { b.poseT = this.t; if (!b.rangeV) b.range_ = 0; continue; } b.rangeV = false; if (this.t - (b.poseT ?? this.t) < .5) continue; const e = this.emprise(b); L.push([b, ...e]); }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const [p, x, z, r] = L[i], [q, u, v, s] = L[j]; if (p.camp !== q.camp) continue; const d = Math.hypot(x - u, z - v), D = (r + s) * .84; if (d >= D) continue; const b = (p.poseT ?? 0) > (q.poseT ?? 0) || p.poseT === q.poseT && p.id > q.id ? L[i] : L[j], o = b === L[i] ? L[j] : L[i]; if (b[0].range_ > 5) continue; let best = null, m = 1e9; for (let k = 0; k < 16; k++) for (const e of [1.02, 1.4]) { const w = k * .3927, X = o[1] + S(w) * (b[3] + o[3]) * .88 * e, Z = o[2] + C(w) * (b[3] + o[3]) * .88 * e; if (bloque(X, Z) || !droit(b[1], b[2], X, Z)) continue; if (L.some(t => t !== b && t !== o && Math.hypot(t[1] - X, t[2] - Z) < (t[3] + b[3]) * .84)) continue; const c = Math.hypot(X - b[1], Z - b[2]) + (e > 1.1 ? 4 : 0); if (c < m) { m = c; best = [X, Z]; } } b[0].range_ = (b[0].range_ || 0) + 1; if (best) { const c = b[0].cap; b[0].rangeV = true; b[0].aller(...best, c); b[0].poseT = this.t; return; } }
  },
};
