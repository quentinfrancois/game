// Ce qui est tombé se relève : brèches des murs, des palissades et des aqueducs, portes et tours, à la même place et à la même hauteur.
import * as THREE from '../lib/three.module.min.js';
import { BATIS } from './cite.js';
import { TRACES } from './reseau.js';
import { hauteur, sol } from './monde.js';
import { piece } from './medailles.js';

const H = Math.hypot, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v;
// distance d'un point à un morceau de tracé
export const auPan = (x, z, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = borne(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1), 0, 1); return H(a[0] + u * t - x, a[1] + v * t - z); };
export const tenable_ = c => TRACES[c.type].mur || TRACES[c.type].eau; // les rues et les places ne tombent pas
const LOIN = 24;
// une brèche dans les annales : 0 elle attend qu'on la relève, -1 on l'a voulue, -2 c'était une porte
export const codeRuine = s => !tenable_(s.trace) ? 0 : s.rase ? -1 : s.futPorte ? -2 : 0;
export const lireRuine = (s, e) => { s.rase = e === -1; s.futPorte = e === -2; s.gene = false; };

/* ----- ce que la partie en sait ----- */
export const Ruines = {
  // un pan tombé sous les coups se relève ; celui que l'on a rasé soi-même, non, ni celui dont la place est prise
  panARelever_(s) {
    const c = s.trace; if (!s.mort || s.rase || !tenable_(c)) return false; if (!s.gene && this.bloquePas(c.type, s.a, s.b)) return false;
    for (const q of this.traces) if (q !== c && tenable_(q) && !TRACES[q.type].mur === !TRACES[c.type].mur) for (const o of q.pas) if (!o.mort && Math.abs(o.x - s.x) < 9 && Math.abs(o.z - s.z) < 9 && auPan(s.x, s.z, o.a, o.b) < 2) return false; return true;
  },
  // au moment où il tombe : était-ce une porte, et sa place était-elle déjà gênée ?
  noterBreche_(s) { s.futPorte = !!(s.porte_ || s.seraPorte); s.gene = tenable_(s.trace) ? !!this.bloquePas(s.trace.type, s.a, s.b) : false; this.ruT = 0; },
  noterTour_(b) { const c = b.tourDe; if (b.rase || !c?.P) return; const i = c.P.findIndex(p => H(p[0] - b.x, p[1] - b.z) < 1.4); if (i >= 0 && !(c.tombees ??= []).some(q => q[0] === i)) c.tombees.push([i, b.arme]); this.ruT = 0; },
  tourLibre_(c, i) { const p = c.P[i]; return p && !this.batis.some(b => b.tourDe && !b.mort && H(b.x - p[0], b.z - p[1]) < 1.4); },
  // les brèches, une par trou : [pans tombés, puis tours tombées, notées -1 - rang du pilier]
  brechesDe_(c) {
    if (!tenable_(c)) return []; const n = c.pas.length, V = c.pas.map(s => this.panARelever_(s)), G = []; for (let k = 0; k < n; k++) if (V[k]) { if (k && V[k - 1]) G.at(-1).push(k); else G.push([k]); } if (c.ferme && G.length > 1 && G[0][0] === 0 && G.at(-1).at(-1) === n - 1) G[0] = [...G.pop(), ...G[0]];
    for (const [i] of c.tombees || []) { if (!this.tourLibre_(c, i)) continue; const pres = k => k === i || k === i - 1 || c.ferme && (i === 0 && k === n - 1 || i === n && k === 0), g = G.find(g => g.some(pres)); if (g) g.push(-1 - i); else if (c.pas.some(s => !s.mort && s.pret && pres(s.k))) G.push([-1 - i]); } return G;
  },
  trouees() {
    if (this.ruL_ && this.t < this.ruT) return this.ruL_; this.ruT = this.t + .6; const L = []; for (const c of this.traces || []) { if (!c.tombees?.length && !c.pas.some(s => s.mort && !s.rase)) continue; for (const K of this.brechesDe_(c)) { const P = K.filter(k => k >= 0), s = P.length ? c.pas[P[P.length >> 1]] : null, p = s ? [s.x, s.z] : c.P[-1 - K[0]]; L.push({ c, K, n: P.length, cle: c.id + ':' + K[0], x: p[0], z: p[1], eau: !!TRACES[c.type].eau, prix: this.prixReleve(c, K), danger: this.bats.some(b => !b.camp && !b.cache && !b.mort && H(b.x - p[0], b.z - p[1]) < LOIN + (b.cav ? 8 : 0)) }); } } return this.ruL_ = L;
  },
  // les morceaux en chantier : un seul avancement par morceau
  tracesEnCours_() { const L = []; for (const c of this.traces || []) { if (!tenable_(c)) continue; let P = []; const clore = () => { if (P.length) { const s = P[P.length >> 1]; L.push({ x: s.x, z: s.z, v: P.reduce((t, s) => t + (s.avance || 0), 0) / P.length, cle: c.id + 'c' + P[0].k }); } P = []; }; for (const s of c.pas) s.mort || s.pret ? clore() : P.push(s); clore(); } return L; },
  prixReleve(c, K) { const p = {}, plus = q => { for (const k in q) p[k] = (p[k] || 0) + q[k]; }; for (const k of K) if (k >= 0) { plus(TRACES[c.type].cout); if (c.pas[k].futPorte) plus(BATIS.porte.cout); } else plus(BATIS['t_' + c.tombees.find(q => q[0] === -1 - k)?.[1]]?.cout); return p; },
  breches(c) { return this.brechesDe_(c).flat(); },
  prixBreches(c) { return this.prixReleve(c, this.breches(c)); },
  // on relève ce que les réserves permettent, et l'on rend les chantiers ouverts
  relever(c, K) {
    if (!c?.pas) return null; const N = []; K = K?.length ? K : this.breches(c);
    for (const k of K) { if (k < 0) continue; const s = c.pas[k]; if (!s || !this.panARelever_(s)) continue; const p = this.prixReleve(c, [k]); if (this.manque(p)) break; this.payer(p); const n = this.dresserPas(c, k); n.seraPorte = s.futPorte; N.push(n); }
    for (const k of K) { if (k >= 0) continue; const i = -1 - k, t = c.tombees?.find(q => q[0] === i), p = c.P[i], n = c.pas.length, s = t && c.pas.find(s => !s.mort && (s.k === i || s.k === i - 1 || c.ferme && (i === 0 && s.k === n - 1 || i === n && s.k === 0))); if (!s || !this.tourLibre_(c, i)) continue; const b = this.dresserTour(s, t[1], p[0], p[1]); if (b) { c.tombees = c.tombees.filter(q => q !== t); N.push(b); } }
    c.sale = true; this.ruT = 0; return N.length ? N : null;
  },
  // tant pis pour cette brèche : le passage reste ouvert
  oublierRuine(c, K) { if (!c?.pas) return; for (const k of K || this.breches(c)) if (k >= 0) { if (c.pas[k]?.mort) c.pas[k].rase = true; } else c.tombees = (c.tombees || []).filter(q => q[0] !== -1 - k); this.ruT = 0; },
  // un trait que l'on reprend aussitôt : tout est rendu, et une brèche relevée redevient une brèche
  defaireTrait(c, K) {
    if (!c?.pas) return; for (const s of c.pas) { if (s.mort || K && !K.includes(s.k)) continue; const p = { ...TRACES[c.type].cout }; if (s.porte_ || s.seraPorte) for (const k in BATIS.porte.cout) p[k] = (p[k] || 0) + BATIS.porte.cout[k]; for (const k in p) this[k] += p[k]; if (!K) s.rase = true; this.perdrePas(s); if (s.mesh) this.sc.remove(s.mesh); this.batis = this.batis.filter(q => q !== s); } c.sale = true; this.ruT = 0;
  },

  /* ----- le pinceau « Réparer » : les bâtiments abîmés attendent leur tour ----- */
  abime_(b) { return b.camp && b.pret && !b.mort && b.genre !== 'route' && b.genre !== 'place' && b.pv < b.max * .97; },
  reparerLot(s) { let L, n = 0; try { L = JSON.parse(s); } catch { return 0; } for (const [x, z] of L) { const b = this.batis.find(b => this.abime_(b) && H(b.x - x, b.z - z) < .6); if (b && !b.aRefaire) { b.aRefaire = true; n++; } } this.refT = 0; return n; },
  refaireLot_(dt) {
    if ((this.refT = (this.refT || 0) - dt) > 0) return; this.refT = 1.2; const L = this.batis.filter(b => b.aRefaire || b.camp && !b.mort && !b.pret && (b.trace || b.tourDe)); if (!L.length) return; const occupe = new Map(), plus = (b, n) => occupe.set(b, (occupe.get(b) || 0) + n); let bras = 0; for (const v of this.bats) { if (v.mort || !v.camp) continue; if (v.tache?.k === 'batir') { const q = v.tache.bati; plus(q, 1); if (q.trace && !q.pret) plus(q.trace, 1); if (v.hab) bras++; } if (v.T.outil && v.suit) plus(v.suit, 1); }
    for (const b of L) {
      const neuf = !b.pret; if (!neuf && !this.abime_(b)) { b.aRefaire = false; continue; } if (b.feu > 0 || occupe.get(b) || neuf && occupe.get(b.trace) || this.bats.some(v => !v.camp && !v.cache && !v.mort && H(v.x - b.x, v.z - b.z) < LOIN)) continue; /* nul n'y va de lui-même sous les coups */ const d = v => H(v.x - b.x, v.z - b.z), M = neuf ? null : this.bats.filter(v => v.camp && !v.mort && v.T.outil && !v.suit && !v.ouvrage).sort((p, q) => d(p) - d(q))[0]; if (M) { this.mander(M, b); plus(b, 1); continue; }
      if (bras >= 8) continue; const V = this.bats.filter(v => v.hab && !v.mort && !v.cache && v.ordre !== 'aller' && !(v.tache && v.tache.k !== 'recolte') && !(v.vain_?.c === b && v.vain_.t > this.t)).sort((p, q) => d(p) + (p.tache ? 30 : 0) - d(q) - (q.tache ? 30 : 0)).slice(0, b.r > 6 ? 2 : 1); for (const v of V) { v.ordre = 'garder'; v.route = []; this.batir(v, b); bras++; if (neuf && b.trace) plus(b.trace, 1); }
    }
  },
};

/* ----- à l'écran : une pièce au marteau au-dessus de chaque brèche, un toucher la relève ----- */
export const VueRuines = {
  // ce qui est promis et pas encore bâti reste visible, en transparence
  promettre_(j) {
    const n = performance.now(); if (n - (this.tPro || 0) < 260) return; this.tPro = n; const L = []; for (const c of j.traces || []) if (tenable_(c)) for (const s of c.pas) if (!s.mort && !s.pret && !s.monte) L.push(s); let m = this.promis_; if (!L.length) { if (m) m.visible = false; return; }
    if (!m || m.parent !== j.sc) { m = this.promis_ = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: .34, depthWrite: false, color: '#f3dca0' }), 420); m.frustumCulled = false; m.renderOrder = 4; j.sc.add(m); } const o = this.proO_ ??= new THREE.Object3D(); let k = 0; const mets = (x, y, z, ry, a, b, c) => { if (k >= 420) return; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(a, b, c); o.updateMatrix(); m.setMatrixAt(k++, o.matrix); };
    for (const s of L) { const c = s.trace, T = TRACES[c.type], y = Math.max(sol(s.x, s.z), -.2); if (T.eau) { const h = (c.H[s.k] + c.H[s.k + 1]) / 2; mets(s.x, h - .5, s.z, s.ry, 1.3, .5, s.l); mets(s.a[0], sol(...s.a) - .2, s.a[1], s.ry, 1.1, c.H[s.k] - sol(...s.a) - .3, 1.1); } else mets(s.x, y - .6, s.z, s.ry, c.type === 'rempart' ? 3.1 : .6, T.h + .4, s.l); } m.count = k; m.instanceMatrix.needsUpdate = true; m.visible = true;
  },
  marquesRuines_(V, j) {
    this.promettre_(j);
    const t = this.brosse_?.k === 'reparer' || this.trace_, D = this.cam.d; for (const g of j.trouees()) { g.e = null; if (g.danger && !t || D > (t ? 260 : 150)) continue; const e = this.ecran(g.x, hauteur(g.x, g.z) + (g.eau ? 3.4 : 2.8), g.z); if (!e) continue; g.e = e; const r = borne(21 - D * .05, 13, 19) * (this.H < 520 ? .9 : 1), c = D < 110 ? Object.entries(g.prix).filter(q => q[1] > 0) : [], i = piece('marteau'), P = c.map(([k]) => piece(k)), non = !!j.manque(g.prix); if (!i.complete) continue;
      V.poser('ruine', g.cle, `${r.toFixed(1)}|${c.join()}|${non}|${P.every(q => q.complete)}`, e[0], e[1] - r - 6, 70, r + 6, r + 30, x => {
        x.beginPath(); x.moveTo(-5, r - 1); x.lineTo(0, r + 7); x.lineTo(5, r - 1); x.fillStyle = '#e9bf66'; x.fill(); x.beginPath(); x.arc(0, 0, r + 2, 0, TAU); x.fillStyle = 'rgba(255,214,130,.34)'; x.fill(); x.drawImage(i, -r, -r, r * 2, r * 2); if (!c.length) return;
        x.font = '16px Stele,Georgia,serif'; const w = c.map(q => x.measureText(q[1]).width + 24), W = w.reduce((a, b) => a + b, 0); let u = -W / 2; x.textBaseline = 'middle'; x.lineWidth = 3.2; x.strokeStyle = 'rgba(20,13,6,.85)'; x.fillStyle = non ? '#ffb199' : '#ffeecb'; c.forEach((q, n) => { if (P[n].complete) x.drawImage(P[n], u, r + 9, 17, 17); x.strokeText(q[1], u + 19, r + 18); x.fillText(q[1], u + 19, r + 18); u += w[n]; });
      }); g.e = [e[0], e[1] - r - 6]; }
  },
  // la brèche sous le doigt : sa pièce, ou le trou lui-même
  ruineSous(px, py, sol_, m = 32) {
    let r = null; const L = this.jeu.trouees(); for (const g of L) if (g.e) { const d = H(g.e[0] - px, g.e[1] - py); if (d < m) { m = d; r = g; } } if (r || !sol_) return r; const [x, z] = this.sol(px, py); m = 3.6; for (const g of L) for (const k of g.K) { const s = k >= 0 && g.c.pas[k], d = s ? auPan(x, z, s.a, s.b) : H(g.c.P[-1 - k]?.[0] - x, g.c.P[-1 - k]?.[1] - z); if (d < m) { m = d; r = g; } } return r;
  },
  // ce qui relève vraiment : les bras les plus proches, chacun son pan
  releverRuine_(g, muet) {
    const j = this.jeu, non = j.manque(g.prix), N = j.relever(g.c, g.K); if (!N) { this.son.jouer('non'); if (!muet) this.message((non || 'La place est prise') + '.'); return null; } const n = g.K.length, quoi = g.eau ? 'L’aqueduc' : g.c.type === 'palissade' ? 'La palissade' : 'Le mur';
    this.envoyerBatir_(N); this.son.jouer('chantier'); navigator.vibrate?.(12); this.fx.onde(g.x, g.z, 7, [1, .82, .35], .9); if (!muet) this.message(N.length < n ? `${N.length} pan${N.length > 1 ? 's' : ''} sur ${n} se relève${N.length > 1 ? 'nt' : ''}. ${non}.` : `${quoi} se relève.`, N.length < n ? undefined : 'or'); return N;
  },
  envoyerBatir_(N, max = 6) { if (!N?.length) return 0; const m = N[N.length >> 1], S = [...this.sel].filter(b => b.hab && !b.mort), V = S.length ? S : this.batisseurs(m.x, m.z, Math.min(max, 1 + N.length)); V.forEach((v, i) => { v.ordre = 'garder'; v.route = []; this.jeu.batir(v, N[Math.floor(i * N.length / V.length)]); }); if (!V.length && !this.miens('civ').length) this.message('Il te faut un habitant : forme-le à l’académie.'); return V.length; },
};
