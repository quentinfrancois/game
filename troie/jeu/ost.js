// La grande armée : un assaut sur trois, l'ennemi se rassemble dans la plaine, forme ses rangs, puis marche d'un même pas sur la cité.
import { brume } from './brume.js'; import { ILE } from './chapitre.js';
import { separes, repartir } from './bataille.js'; import { SOURCES, hauteur, coursX, cote } from './monde.js';

const NOMS = [['cyclope', 'un Cyclope', 'Cyclopes'], ['charT', 'des cavaliers', 'cavaliers'], ['char', 'des cavaliers', 'cavaliers'], ['amazone', 'des cavalières', 'cavalières'], ['cavalier', 'des cavaliers', 'cavaliers'], ['ajax', 'Ajax', 'Ajax']];
const QUI = j => !j.grec ? 'achéenne' : ILE ? 'cicone' : 'troyenne';

export const Ost = {
  grande(k) { return k % 2 === 0; },
  plusGrand(k) { return this.grande(k) ? 20 : 11; },
  place_(k) { return this.grande(k) ? 42 : 32; },
  // la guerre commence tout de suite : une armée déjà levée, de l'eau dans la cité, des réserves pleines
  doterGuerre() {
    const g = this.grec, T = g ? [['hoplite', 8, 226], ['hoplite', -8, 226], ['myrmidon', 0, 233], ['archer', -20, 222], ['archer', 20, 222], ['cavalier', 26, 212]] : [['garde', 9, -116], ['garde', -9, -116], ['dardanien', 0, -122], ['archerTroyen', -20, -112], ['archerTroyen', 20, -112], ['amazone', 26, -104]]; for (const [t, x, z] of T) this.creer(t, 1, x, z, g ? Math.PI : 0);
    const q = this.pres('citerne', ...(g ? [34, 176] : this.devant(26)), 30); if (q) { this.construire('citerne', ...q, this.orienter('citerne', ...q), true); this.amenerEau?.(); } this.nour = Math.round(this.nour * 3); this.bois = Math.round(this.bois * 3); this.pierre = Math.round(this.pierre * 2.5); this.or = Math.round(this.or * 2); this.fer = Math.round(this.fer * 3); this.eau = Math.max(this.eau || 0, 200); this.gloire = 40;
  },
  // une source déjà captée : l'aqueduc passe les murs et remplit la citerne
  amenerEau() {
    const d = this.batis.find(b => b.genre === 'citerne'); if (!d) return; const gene = P => P.some((p, i) => { const q = P[i + 1] || p; for (let t = 0; t <= 1; t += .04) { const x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; if (this.forts.some(f => this.dansFort(f, x, z, 16)) || (this.portes || []).some(b => b.genre === 'porte' && Math.hypot(b.x - x, b.z - z) < 13)) return true; } return false; }); // un aqueduc ne passe ni au-dessus du fort ni à travers une porte, s'il y a une autre source
    for (const libre of [0, 1]) for (const [x, z] of [...SOURCES].sort((a, b) => Math.hypot(a[0] - d.x, a[1] - d.z) - Math.hypot(b[0] - d.x, b[1] - d.z)).slice(0, 4).concat([-30, 0, 30, -60].map(v => { const z = Math.min(d.z, cote(0) - 60) + v; return [coursX(z) - Math.sign(coursX(z) - d.x) * 15.5, z]; }))) {
      const i = SOURCES.findIndex(q => q[0] === x && q[1] === z), q = i < 0 ? this.pres('captage', x, z, 14) : this.autourSource(i, d); if (!q) continue; const l = Math.hypot(d.x - q[0], d.z - q[1]), ux = (d.x - q[0]) / l, uz = (d.z - q[1]) / l, P = this.tracerEntre('aqueduc', [q[0] + ux * 6.4, q[1] + uz * 6.4], [d.x - ux * (d.r + 3), d.z - uz * (d.r + 3)]); if (!libre && gene(P) || !this.passe('aqueduc', P)) continue;
      this.construire('captage', ...q, this.orienter('captage', ...q), true); this.poserTrace('aqueduc', this.piliers('aqueduc', P), true); this.irriguer(); return;
    }
  },
  hommes(L) { return L.reduce((s, b) => s + b.membres.length, 0); },
  // le lieu du rassemblement : en chemin, assez loin des murs pour laisser le temps de se préparer
  rassembler(L, but) {
    if (L.length < 3) return; const N = L.length, mx = L.reduce((s, b) => s + b.x, 0) / N, mz = L.reduce((s, b) => s + b.z, 0) / N, T = this.devant(16), D = Math.hypot(T[0] - mx, T[1] - mz) || 1, dx = (T[0] - mx) / D, dz = (T[1] - mz) / D, r = Math.min(5, Math.ceil(Math.sqrt(N * 1.6)));
    const nous = this.batis.filter(b => b.camp && !b.mort), loin = (x, z) => { let d = 1e9; for (const b of nous) d = Math.min(d, Math.hypot(b.x - x, b.z - z)); return d; }, lieux = [];
    // entre eux et nous, à bonne distance de nos murs : un endroit dégagé, où les rangs se forment bien
    for (let t = .04; t < .62; t += .06) for (let w = -60; w <= 60; w += 20) { const x = mx + dx * D * t - dz * w, z = mz + dz * D * t + dx * w; if (separes(L[0].x, L[0].z, x, z, 0)) continue; lieux.push([x, z, L.reduce((s, b) => s + Math.hypot(b.x - x, b.z - z), 0) / N * .16 + (t < .3 ? (.3 - t) * 60 : 0) + Math.max(0, 100 - loin(x, z)) + Math.abs(w) * .05]); }
    if (!lieux.length) return; const places = (x, z) => L.map((b, i) => { const a = (i % r - (r - 1) / 2) * 10, e = -(i / r | 0) * 9; return [x + a * dz + e * dx, z - a * dx + e * dz]; });
    let P = null, x, z, m = 1e9; for (const [u, v, c] of lieux.sort((a, b) => a[2] - b[2]).slice(0, 14)) { const V = places(u, v), Q = repartir(u, v, V), e = c + Q.reduce((t, q, i) => t + Math.hypot(q[0] - V[i][0], q[1] - V[i][1]), 0) / N; if (e < m) { m = e; P = Q; x = u; z = v; } }
    // l'infanterie devant, les archers ensuite, chars et cavaliers aux ailes
    const rang = b => b.T.geant ? 0 : b.T.famille === 'arc' ? 2 : b.cav ? 3 : 1; L = [...L].sort((a, b) => rang(a) - rang(b));
    L.forEach((b, i) => { b.aller(...P[i]); }); (this.osts ??= []).push({ L, but, etat: 'plaine', t: 0, x, z }); (this.armeesE ??= []).push({ L, n0: this.hommes(L) }); brume.devoiler(x, z, 30);
    const avec = NOMS.map(([t, un, des]) => { const n = L.filter(b => b.type === t).length; return n && (n > 1 && un[0] !== 'd' && t !== 'ajax' ? n + ' ' + des : un); }).filter(Boolean);
    this.dire('alerte', `Une armée ${QUI(this)} se rassemble dans la plaine : ${this.hommes(L)} hommes${avec.length ? ', avec ' + (avec.length > 1 ? avec.slice(0, -1).join(', ') + ' et ' : '') + avec.at(-1) : ''}.`); this.dire('ping', [x, z]); this.son.jouer('cor');
  },
  // on ne regarde pas brûler la cité : quand l'ennemi y frappe, les troupes au repos accourent, puis reviennent à leur place.
  // Une troupe en défense, sur un mur ou déjà occupée ne bouge pas, et tout ordre du joueur l'emporte
  secourir(dt) {
    if (this.gb || this.demo || this.fin || this.tisFige || (this.secT = (this.secT || 0) - dt) > 0) return; this.secT = .8; const M = this.batis.filter(q => q.camp && !q.mort && q.genre !== 'route' && q.genre !== 'place'), E = [];
    for (const e of this.bats) { if (e.camp || e.garnison || e.cache || e.dort || e.decor || e.haut || e.deroute || e.sauvage || !e.membres.length) continue; const [x, z] = e.centre(); if (M.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 26)) E.push([e, x, z, (e.T.geant ? 40 : e.membres.length) * 1.35]); }
    const libre = b => b.camp && !b.civ && !b.T.hero && !b.T.titan && !b.haut && !b.cache && !b.decor && !b.main && !b.garde && !b.commando && !b.deroute && b.membres.length > 2 && b.ordre === 'garder' && !b.melee && !b.cible && !b.route.length && b.mode !== 'defense'; let n = 0;
    for (const o of E) for (const b of this.bats) if (b.camp && (b.cible === o[0] || b.secours?.e === o[0])) o[3] -= b.membres.length;
    for (const [e, x, z, q] of E) { let k = q; if (k <= 0) continue; const L = this.bats.filter(libre).map(b => { const [u, v] = b.centre(); return [b, Math.hypot(u - x, v - z), u, v]; }).filter(l => l[1] < 135).sort((a, b) => a[1] - b[1]); for (const [b, , u, v] of L) { if (k <= 0) break; const chez = b.secours?.p || [u, v, b.cap]; b.attaquer(e); b.secours = { e, p: chez }; k -= b.membres.length; n++; } }
    if (n && !(this.t - (this.secDit ?? -99) < 45)) { this.secDit = this.t; this.dire('info', 'Tes troupes au repos courent défendre ' + this.cite_ + '.'); }
    for (const b of this.bats) if (b.secours && !b.mort && b.ordre === 'garder' && !b.cible && !b.melee) { const p = b.secours.p; b.secours = null; const [u, v] = b.centre(); if (Math.hypot(u - p[0], v - p[1]) > 5) b.aller(...p); }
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
