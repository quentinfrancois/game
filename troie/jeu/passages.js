// Aux portes, chacun son tour : la troupe la plus proche passe, deux colonnes à pied entrent de front, des cavaliers passent seuls, et ceux d'en face attendent que la voie soit libre.
// Et une troupe à cheval se met en file avant de partir : le cheval le plus près de la sortie prend la tête, personne ne se croise.
import { bloque } from './monde.js';
import { portes, droit } from './bataille.js';

const S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v, PRES = 46, RYTHME = .2;
const dans = (p, x, z) => { const w = p.cap ?? p.ry, s = S(w), c = C(w), a = x - p.x, b = z - p.z; return [a * c - b * s, a * s + b * c]; }; // [de côté, vers le dehors]

export const Passages = {
  // la première porte que sa route traverse : { p, sens, d } ; d, ce qu'il lui reste à marcher jusqu'au seuil
  prochainePorte_(b) {
    let x = b.x, z = b.z, l = 0; for (const [u, v] of b.route) { const e = Math.hypot(u - x, v - z); let m = null; for (const p of portes) { if (Math.abs(p.x - x) + Math.abs(p.z - z) > PRES + 24 && Math.abs(p.x - u) + Math.abs(p.z - v) > PRES + 24) continue; const [a, c] = dans(p, x, z), [q, w] = dans(p, u, v); if (c * w > 0 || c === w) continue; const t = c / (c - w); if (Math.abs(a + (q - a) * t) > p.larg + .8) continue; if (!m || t * e + l < m.d) m = { p, sens: w > c ? 1 : -1, d: t * e + l }; } if (m) return m; l += e; if (l > PRES) return null; x = u; z = v; } return null;
  },
  reglerPortes(dt) {
    this.echN = (this.echN || 0) + 1; for (const b of this.bats) if ((b.id + this.echN) % 24 === 0 && !b.cache && !b.dort && !b.T.titan && !b.T.creature && b.aileC === undefined) this.echanger_(b);
    if ((this.porT = (this.porT || 0) - dt) > 0 || !portes.length) return; this.porT = RYTHME; const F = this.porF ??= new Map(); F.clear();
    for (const b of this.bats) {
      if (!b.camp || b.hab || b.haut || b.cache || b.main || b.cerne || b.T.geant || b.T.creature || b.aileC !== undefined || !b.membres.length) continue; let G = b.gue; const m = b.route.length ? this.prochainePorte_(b) : null;
      if (m && !(G && G.p === m.p && G.sens === m.sens)) G = b.gue = { p: m.p, sens: m.sens, d: m.d, ok: false, t: this.t, n: 0, nt: this.t }; else if (m) G.d = m.d; else if (G) G.d = -1; if (!G) continue;
      // combien sont passés ; elle rend la porte quand les derniers franchissent le seuil
      let n = 0; for (const a of b.membres) if (dans(G.p, a.x, a.z)[1] * G.sens > 1) n++; n /= b.membres.length; if (n > G.n + .02) { G.n = n; G.nt = this.t; } if (!m && (n > .9 || this.t - G.nt > 5 || !portes.includes(G.p))) { b.gue = null; continue; } G.f = n; const L = F.get(G.p); L ? L.push(b) : F.set(G.p, [b]);
    }
    // au passage d'une porte, et tant que deux troupes amies sont l'une dans l'autre, on serre les coudes
    { const E = this.esp_ || []; for (let i = 0; i < E.length; i++) { const p = E[i], b = p.b; for (let j = i + 1; j < E.length; j++) { const q = E[j]; if (q.b.camp !== b.camp || (q.x - p.x) ** 2 + (q.z - p.z) ** 2 > (p.r + q.r + 1) ** 2 || !b.route.length && !q.b.route.length) continue; if (b.route.length) b.serreT = this.t + .45; if (q.b.route.length) q.b.serreT = this.t + .45; } } }
    for (const L of F.values()) {
      const rang = b => (b.gue.punie > this.t ? 60 : 0) + (b.gue.ok ? -40 : 0) + (b.gue.d < 0 ? -20 : b.gue.d) - b.gue.f * 15; L.sort((a, b) => rang(a) - rang(b)); const O = []; let cote = 0;
      for (const b of L) { const G = b.gue; if (G.d > PRES * .7 && !G.ok) continue; const libre = !O.length || !b.cav && O.length < 3 && O.every(o => !o.cav && o.gue.sens === G.sens) || O.length < 3 && O.every(o => o.gue.f > (o.cav ? .5 : .3) && o.gue.sens === G.sens); if (libre) { if (!G.ok) G.nt = this.t; G.ok = true; O.push(b); if (this.t - G.nt > 6 && L.length > 1) { G.ok = false; G.punie = this.t + 5; G.nt = this.t; } } else G.ok = false; }
    }
  },
  // l'allure permise à l'approche d'une porte : 1, ou 0 quand il faut attendre son tour, en retrait du couloir
  tourPorte_(b) { const G = b.gue; if (!G || G.ok || G.d < 0 || b.melee) return 1; const s = G.d - ((G.sens > 0 ? 8 : (G.p.prof || 2.2) + 8) + (b.cav ? 1 : 0)); if (s > 9) return 1; const k = borne(s / 9, 0, 1); if (k < .5) b.attP = this.t + .5; return k; },

  /* ----- le départ d'une troupe à cheval ----- */
  // chacun reçoit la place la plus proche dans la file ou dans les rangs, tournés vers la route ; le meneur part devant le premier cheval, pas du milieu
  partirCav_(b) {
    const q = b.route[0], n = b.membres.length; if (!q || n < 2) return; const [cx, cz] = b.centre(); let vx = q[0] - cx, vz = q[1] - cz, l = Math.hypot(vx, vz); if (l < 2) { const r = b.route[1]; if (!r) return; vx = r[0] - cx; vz = r[1] - cz; l = Math.hypot(vx, vz) || 1; } const cap = Math.atan2(vx, vz), s = vx / l, c = vz / l;
    const O = b.membres.map(a => ({ a, f: (a.x - cx) * s + (a.z - cz) * c, l: (a.x - cx) * c - (a.z - cz) * s })).sort((p, r) => r.f - p.f), w = b.etroit > 0 ? b.files || 2 : n > 9 ? 5 : 4; let i = 0; for (let r = 0; r < n; r += w) for (const o of O.slice(r, r + w).sort((p, t) => p.l - t.l)) o.a.i = i++;
    // le meneur, à la hauteur du premier rang
    let f = 0; const k = Math.min(w, n); for (let r = 0; r < k; r++) f += O[r].f / k; for (; f > -1; f -= 1) { const x = cx + s * f, z = cz + c * f; if (!bloque(x, z) && droit(x, z, q[0], q[1])) { b.x = x; b.z = z; break; } } if (Math.abs(Math.atan2(S(cap - b.cap), C(cap - b.cap))) > .5) b.v = Math.min(b.v, 2.5); b.cap = cap; b.trace = []; for (let d = f + 12; d > 0; d -= 1) { const u = b.x - s * d, v = b.z - c * d; if (droit(b.x, b.z, u, v)) b.trace.push([u, v]); } b.trace.push([b.x, b.z]);
  },
  // en file par deux ou par trois, selon la largeur du passage : [distance derrière le meneur, écart de côté]
  placeFile_(b, i) { const w = b.files || 2, r = i / w | 0, k = Math.min(w, b.membres.length - r * w); return [r * 3.9, ((i % w) - (k - 1) / 2) * (w > 2 ? 2.35 : 2.6)]; },
  // l'arrivée : les premiers vont au fond, les suivants se rangent derrière eux, face au cap demandé
  rangerCav_(b, ux, uz) {
    const L = b.membres, n = L.length; if (b.capFin !== undefined) b.cap = b.capFin; if (n < 2) return; const s = S(b.cap), c = C(b.cap), P = L.map((_, i) => { const [ox, oz] = b.place(i), x = b.x + ox * c + oz * s, z = b.z - ox * s + oz * c; return { i, x, z, f: x * ux + z * uz, l: x * uz - z * ux }; }), A = L.map(a => ({ a, f: a.x * ux + a.z * uz, l: a.x * uz - a.z * ux })), w = n > 9 ? 5 : 4; P.sort((p, q) => q.f - p.f); A.sort((p, q) => q.f - p.f);
    for (let r = 0; r < n; r += w) { const Q = P.slice(r, r + w).sort((p, q) => p.l - q.l); A.slice(r, r + w).sort((p, q) => p.l - q.l).forEach((o, k) => { o.a.i = Q[k].i; o.a.assis = false; o.a.dm = 1e9; }); }
  },
  // deux camarades qui se gênent échangent leurs places, dès que chacun y gagne : celui qui arrive prend la place la plus proche, celui qui y était avance d'un rang. Personne ne contourne personne
  echanger_(b) {
    const L = b.membres, n = L.length; if (n < 2 || b.melee || b.cerne || b.haut || b.main || b.hab || b.T.equipe || b.contact_ > this.t || b.cible && !b.route.length) return; const X = this.echX ??= [], Z = this.echZ ??= [], s = S(b.cap), c = C(b.cap); let loin = 0;
    for (let k = 0; k < n; k++) { const a = L[k]; let x, z; if (b.cav) { if (b.etroit > 0 && b.v > .8) { const [r, o] = this.placeFile_(b, a.i), g = b.derriere(r); x = g[0] + g[3] * o; z = g[1] - g[2] * o; } else { const [ox, oz] = b.place(a.i, b.v > 5.5); x = b.x + ox * c + oz * s; z = b.z - ox * s + oz * c; } } else [x, z] = this.poste(b, a); X[k] = x; Z[k] = z; const d = (a.x - x) ** 2 + (a.z - z) ** 2; if (d > loin) loin = d; }
    if (loin < (b.cav ? 4 : 2.6)) return;
    for (let i = 0; i < n; i++) { const a = L[i]; if (a.etat !== 'vif' || a.sur || a.but_) continue; for (let j = i + 1; j < n; j++) { const o = L[j]; if (o.etat !== 'vif' || o.sur || o.but_) continue; const av = (a.x - X[i]) ** 2 + (a.z - Z[i]) ** 2 + (o.x - X[j]) ** 2 + (o.z - Z[j]) ** 2, ap = (a.x - X[j]) ** 2 + (a.z - Z[j]) ** 2 + (o.x - X[i]) ** 2 + (o.z - Z[i]) ** 2; if (ap > av - 2.2) continue; const k = a.i, x = X[i], z = Z[i]; a.i = o.i; o.i = k; X[i] = X[j]; Z[i] = Z[j]; X[j] = x; Z[j] = z; a.pl = o.pl = a.assis = o.assis = false; a.dm = o.dm = 1e9; a.det = o.det = null; a.libT = o.libT = 0; } }
  },
};
