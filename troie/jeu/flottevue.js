// Commander la flotte du doigt : glisser depuis un navire trace sa route, et il suit le trait ; le toucher le choisit, toucher deux fois prend tous ses semblables.
// Une troupe choisie, un navire touché : elle monte à bord. Une route qui finit sur le sable : il s'échoue, et ses hommes débarquent.
import { NAVIRES, ROUTES, ORDRE_NEFS, AU_LARGE } from './flotte.js'; import { lisser, epurer, prolonger } from './gestes.js'; import { LX, LZ } from './monde.js'; import { coque } from './navires.js'; import { RES } from './cite.js';

const S = Math.sin, C = Math.cos, borne = (v, a, b) => v < a ? a : v > b ? b : v, K = 64, IVOIRE = [.97, .94, .85], ROUGE = [1, .25, .12];
const adoucir = P => lisser(lisser(P, 4), 4); // le trait du doigt, sans ses tremblements
const arme = n => n.k === 'assaut' || n.k === 'geante';
// les coins d'une route de mer s'arrondissent : un navire ne tourne pas sur place
const arrondir = P => { for (let k = 0; k < 3 && P.length > 2; k++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (i) Q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25]); if (i < P.length - 2) Q.push([a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } Q.push(P.at(-1)); P = Q; } return P; };

export const FlotteVue = {
  idsNefs_(L = this.nav_) { return (L || []).map(n => n.id).join(' '); },
  // le navire sous le doigt, de la poupe à la proue
  nefSous(px, py, souris, camp = 1, tol = souris ? 15 : 27) {
    if (!this.jeu.flotte) return null; let r = null, m = 1; for (const n of this.jeu.flotte) {
      if (!!n.camp !== !!camp || ['coule', 'chantier'].includes(n.etat) || n.tr?.ph === 'loin') continue; const c = coque(n.k), h = n.y + c.pont * .6 + 1, e = c.L * .86, a = this.ecran(n.x - S(n.cap) * e, h, n.z - C(n.cap) * e), b = this.ecran(n.x + S(n.cap) * e, h, n.z + C(n.cap) * e), o = this.ecran(n.x, h, n.z), q = this.ecran(n.x + C(n.cap) * c.l, h, n.z - S(n.cap) * c.l); if (!a || !b || !o || !q) continue;
      const u = b[0] - a[0], v = b[1] - a[1], t = borne(((px - a[0]) * u + (py - a[1]) * v) / (u * u + v * v || 1), 0, 1), k = Math.max(tol, Math.hypot(q[0] - o[0], q[1] - o[1]) * 1.5), d = Math.hypot(a[0] + u * t - px, a[1] + v * t - py) / k; if (d < m) { m = d; r = n; }
    } return r;
  },
  // glisser depuis un navire : en mer rien ne gêne, un seul geste suffit, sans l'avoir choisi d'abord. Choisi, il se prend de plus loin ; s'il emplit l'écran, le doigt garde la carte
  prendreNef(p) { if (!this.jeu.flotte?.length || this.pose || this.trace_ || this.vise || this.viseOeil || this.pave_ || this.brosse_ || this.pilon_ || p.b) return null; if (p.moi && this.sel.has(p.moi)) return null; const fin = p.souris || p.stylet, N = this.nav_, c = N && this.nefSous(p.x, p.y, p.souris, 1, fin ? 22 : 40); if (c && N.includes(c)) return c; const n = this.nefSous(p.x, p.y, p.souris, 1, fin ? 15 : 20); return n && (fin || N?.includes(n) || this.longueur_(n) < Math.min(this.W, this.H) * .55) ? n : null; },
  longueur_(n) { const L = coque(n.k).L, a = this.ecran(n.x - S(n.cap) * L, n.y + 1, n.z - C(n.cap) * L), b = this.ecran(n.x + S(n.cap) * L, n.y + 1, n.z + C(n.cap) * L); return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 1e9; },
  // le point de la mer sous le doigt, même passé le bord du pays
  solMer_(px, py) { const q = this.sol(px, py); if (Math.abs(q[0]) < LX - .5 && Math.abs(q[1]) < LZ - .5) return q; const o = this.camera.position, d = o.clone().set(px / this.W * 2 - 1, 1 - py / this.H * 2, .5).unproject(this.camera).sub(o), t = d.y < -1e-4 ? -o.y / d.y : 1e4; return [borne(o.x + d.x * t, -LX, LX), borne(o.z + d.z * t, -LZ, AU_LARGE)]; },
  prendreNefs(L) { if (!L.length) return; if (this.sel.size) this.choisir([]); this.cata_ = null; this.nav_ = L; this.son.jouer('ordre', L[0].x, L[0].z); navigator.vibrate?.(10); this.majSel(); },
  // les hommes choisis sont tous à bord : c'est le navire que l'on tient
  monterSel_() { if (!this.sel.size) return; const L = [...this.sel]; if (!L.every(b => b.cache && b.nef)) return; const N = [...new Set(L.map(b => this.jeu.nefDe(b.nef)))].filter(Boolean); this.choisir([]); this.nav_ = N; },
  lacherNefs() { if (this.nav_) { this.nav_ = null; this.majSel(); } },
  toucherNefs(px, py, souris, plus) {
    const j = this.jeu; if (!j.flotte?.length) return false; const n = this.nefSous(px, py, souris), m = this.mienSous(px, py, 24, 18);
    if (n && !m) {
      const L = [...this.sel].filter(b => !b.mort && !b.civ); if (L.length) { this.embarquer_(L, n); return true; }
      if (this.deuxFois('nef' + n.k, px, py)) { const V = j.miennes().filter(q => q.k === n.k && q.tr?.ph !== 'loin' && (q === n || this.aLecran(q.x, q.y + 2, q.z))); this.prendreNefs([n, ...V.filter(q => q !== n)]); return true; }
      if (plus && this.nav_) { this.prendreNefs(this.nav_.includes(n) ? this.nav_.filter(q => q !== n) : [...this.nav_, n]); return true; }
      this.prendreNefs([n]); this.conseilNef_(n); return true;
    }
    if (!this.nav_) return false; if (m) { this.lacherNefs(); return false; }
    { const [x, z] = this.sol(px, py), c = this.nefSous(px, py, souris, 0) || this.batSous(px, py, 0, 30); if (c) { this.partirNefs_(x, z, c); return true; } } this.lacherNefs(); return false;
  },
  conseilNef_(n) {
    if (n.k === 'transport') this.dirait('nefT', 'Choisis une troupe, puis touche ce navire : elle monte à bord. Glisse ensuite depuis lui jusqu’à une plage : il suit ton trait, et elle débarque.'); else if (n.k === 'marchand') this.dirait('nefM', ROUTES[n.tr?.k || 'vin'].dit);
    else if (n.k === 'assaut') this.dirait('nefA', 'Glisse depuis la trirème jusqu’à un navire ennemi : elle l’éperonne. Ses archers couvrent le rivage.'); else this.dirait('nefG', 'Hiéron de Syracuse la fit bâtir avec le bois de soixante navires, et Archimède la mit à l’eau. Elle portait huit tours, une catapulte, des jardins et un gymnase (Athénée, V, 206).');
  },
  embarquer_(L, n) {
    const j = this.jeu, P = L.filter(b => j.peutEmbarquer(b)); if (!NAVIRES[n.k].bord) { this.son.jouer('non'); return this.message('Un navire marchand ne prend pas de soldats à bord.'); } if (!P.length) { this.son.jouer('non'); return this.message('Ni chars, ni géants, ni machines à bord.'); } if (j.placesNef(n) < 1 && !P.some(b => b.nef === n.id)) { this.son.jouer('non'); return this.message('Ce navire est plein.'); }
    const k = j.embarquerNef(P, n.id); if (!k) { this.son.jouer('non'); return this.message('Le navire ne peut pas aborder près de cette troupe.'); } this.donne = true; this.fx.onde(n.x, n.z, 7, [.55, .85, 1], .8); this.son.jouer('ordre'); navigator.vibrate?.(14); this.message(k > 1 ? `${k} troupes vont monter à bord.` : `${P[0].T.nom} : en marche vers le navire.`);
  },
  /* ----- la flèche d'or, sur l'eau ----- */
  debutNef(p) {
    const V = this.jeu.miennes(); if (p.nef && !this.nav_?.includes(p.nef)) this.prendreNefs([p.nef]); this.nav_ = (this.nav_ || []).filter(n => V.includes(n)); const L = this.nav_; if (!L.length) { this.nav_ = null; this.mode = 'glisse'; return; }
    const moi = p.nef && L.includes(p.nef) ? p.nef : L[0]; this.lacher(); this.mode = 'nef'; this.routeN_ = { L, moi, d0: [p.x0, p.y0], e: [p.x, p.y], tF: 0, appui: !p.nef, main: [[moi.x, moi.z]] }; // main : ce que le doigt a tracé ; P : la route qu'en fera le navire
    this.suiteNef(p.x, p.y);
  },
  suiteNef(px, py) { const t = this.routeN_; if (!t) return; t.e = [px, py]; t.bouge = true; if (!t.appui) prolonger(t.main, ...this.solMer_(px, py), 2); },
  // la route se calcule sous le doigt : ce que montre la flèche est ce que fera le navire, et il suit le trait ; l'appui long, lui, montre seulement où aller
  viserNef_(t) { const n = performance.now(); if (!t.bouge || n - t.tF < Math.max(30, (t.cout || 0) * 8)) return; /* un long détour coûte : on le relit moins souvent */ t.tF = n; t.bouge = false; const [px, py] = t.e, [x, z] = this.solMer_(px, py); t.fin = [x, z]; const q = this.nefSous(px, py, false, 0); t.cible = q || (arme(t.moi) || t.moi.bord.length ? this.cibleSous(px, py, x, z) : null); const r = this.jeu.apercuNef(t.moi, x, z, t.cible, t.main.length > 2 ? this.jeu.tracee_(t.moi, adoucir(t.main)) : null, t.L); t.non = !!r.non; t.P = arrondir(r.P); t.neuf = true; t.cout = performance.now() - n; },
  // dessine la flèche ; vrai tant qu'elle est en main
  rubanNef_(R, U, d) {
    const t = this.routeN_; if (!t) return false; this.viserNef_(t); if (!t.P) return true; this.fonte_ = null; U.uF.value = 0; U.uR.value += ((t.non ? 1 : 0) - U.uR.value) * .3; U.uB.value += (0 - U.uB.value) * .3; U.uK.value = 1; if (!t.neuf) return true; t.neuf = false; t.T = t.P; R.tracer([{ P: t.T, y: .55 }], borne(d * .0078, .16, .8)); return true;
  },
  finNef() {
    const t = this.routeN_; this.routeN_ = null; if (!t) return; this.trait_ = t.T; if (!t.appui && Math.hypot(t.e[0] - t.d0[0], t.e[1] - t.d0[1]) < 20) return this.majRuban(true); t.bouge = true; t.tF = 0; this.viserNef_(t); if (t.non) { this.son.jouer('non'); this.majRuban(true); return this.message('Aucun navire ne peut aborder ici.'); } const V = this.jeu.miennes(); this.nav_ = t.L.filter(n => V.includes(n)); this.partirNefs_(...t.fin, t.cible, t.main); this.majRuban('or'); this.dirait('nefR', 'Il suivra ton trait, détours compris. Finis sur une plage : il y aborde.');
  },
  partirNefs_(x, z, c, P) {
    const j = this.jeu, L = this.nav_ || [], mer = c && c.flot !== undefined; if (!L.length) return; if (mer && !L.some(arme)) { this.son.jouer('non'); return this.message('Seules la trirème et la Syracusaine savent se battre en mer.'); }
    let R_ = ''; if (P?.length > 2) { const Q = adoucir(P); let e = 1.5, V = epurer(Q, e); while (V.length > 60) V = epurer(Q, e *= 1.6); R_ = JSON.stringify(V.map(p => p.map(v => Math.round(v * 10) / 10))); }
    const n = j.ordreFlotte(this.idsNefs_(), Math.round(x * 10) / 10, Math.round(z * 10) / 10, mer ? c.id : c || null, R_); if (!n) return this.son.jouer('non'); this.donne = true; const [u, v] = c ? c.membres ? c.centre() : [c.x, c.z] : [x, z]; this.fx.onde(u, v, mer ? 11 : 6, c ? [1, .16, .05] : [1, .82, .42], .9); this.son.jouer('ordre'); if (c) this.son.jouer('attaque'); navigator.vibrate?.(16);
  },
  /* ----- ce qu'on voit d'un navire choisi ----- */
  zonesNefs(Z, w) {
    if (!this.nav_) return; const V = this.jeu.miennes(); { const L = this.nav_.filter(n => V.includes(n)); if (L.length !== this.nav_.length) { this.nav_ = L.length ? L : null; this.majSel(); if (!this.nav_) return; } } const ov = (n, al, col) => { if (n.tr?.ph === 'loin') return; const c = coque(n.k), a = c.l + 2.2 + w * 2, b = c.L + 2.6 + w * 2, s = S(n.cap), o = C(n.cap), P = []; for (let i = 0; i < K; i++) { const t = i / K * 6.28319, u = S(t) * a, v = C(t) * b; P.push([n.x + u * o + v * s, n.z - u * s + v * o]); } Z.tracer(P, w * .62, col, al, .05, 0, .5); };
    for (const n of this.nav_) ov(n, .9, IVOIRE); const t = this.routeN_?.cible; if (t?.flot !== undefined) ov(t, .95, ROUGE);
  },
  // la couronne d'un navire blessé, d'un pirate, ou d'une coque qui monte
  marquerNefs_(V, j, jeton) {
    if (!j.flotte?.length) return; const r = borne(25 - this.cam.d * .1, 12, 21) * (this.H < 520 ? .85 : 1); for (const n of j.flotte) { if (n.etat === 'coule' || n.tr?.ph === 'loin') continue; const ch = n.etat === 'chantier', bl = n.pv < n.max * .995; if (!ch && !bl && n.camp) continue; const e = this.ecran(n.x, n.y + (ch ? 7 : n.k === 'geante' ? 26 : 15), n.z); if (!e || e[0] < -30 || e[0] > this.W + 30 || e[1] > this.H) continue; const py = Math.max(e[1], r + 58); if (ch) { const q = j.ports().find(b => b.cale?.[0]?.n === n.id); this.couronner_('nef', n, e[0], py, r, n.av || 0, jeton('marteau'), { n: q?.cale.length || 1 }); } else this.couronner_('nef', n, e[0], py, r * .9, n.pv / n.max, jeton('nef'), { perte: !n.camp || n.pv < n.max * .5 }); }
  },
  carteNefs_(x, j, X, Z) { for (const n of j.flotte || []) { if (n.etat === 'coule' || n.etat === 'chantier' || n.tr?.ph === 'loin') continue; x.save(); x.translate(X(n.x), Math.min(Z(n.z), x.canvas.height - 9)); /* au large, il reste au bord de la petite carte */ x.rotate(Math.PI - n.cap); const g = n.k === 'geante' ? 1.7 : 1; x.beginPath(); x.moveTo(0, -7 * g); x.quadraticCurveTo(4 * g, 0, 2 * g, 6 * g); x.lineTo(-2 * g, 6 * g); x.quadraticCurveTo(-4 * g, 0, 0, -7 * g); x.fillStyle = n.camp ? this.nav_?.includes(n) ? '#ffffff' : '#ffe3a0' : '#ff3b14'; x.strokeStyle = '#2a1408'; x.lineWidth = 1.4; x.fill(); x.stroke(); x.restore(); } },
  /* ----- la ligne du haut ----- */
  etatNef_(n) {
    const D = NAVIRES[n.k], T = n.tr, b = n.bord.length, h = this.jeu.bats.filter(q => q.nef === n.id && !q.cache).length, hom = n.bord.reduce((s, q) => s + q.membres.length, 0); if (n.etat === 'lancement') return 'Glisse vers la mer'; if (n.ordre?.t === 'attaque') return 'À l’attaque'; if (n.pv < n.max * .5) return `Coque percée : ${Math.round(n.pv / n.max * 100)} %`;
    if (T && !T.arret) { if (T.att) return T.att; if (T.ph === 'loin') return 'Au-delà de l’horizon'; if (T.ph === 'part') return 'Fait voile vers le large'; const [k, q] = ROUTES[T.k].rend; return T.ph === 'retour' || T.ph === 'decharge' ? `Revient avec ${q} de ${RES[k]}` : 'Charge au port'; }
    if (D.bord) { const p = `${b} troupe${b > 1 ? 's' : ''} sur ${D.bord}`; return h ? `Attend ${h} troupe${h > 1 ? 's' : ''} à bord` : b ? `${p}, ${hom} hommes` : n.etat === 'echoue' ? 'Échoué, prêt à embarquer' : n.etat === 'aborde' || n.etat === 'echouage' ? 'Aborde la plage' : 'Personne à bord'; } return n.etat === 'mer' && n.route.length ? 'En route' : 'Au mouillage';
  },
  ditNefs_(V) {
    const un = V.length === 1, n = V[0], K_ = new Set(V.map(q => q.k)), A = [], nom = un ? NAVIRES[n.k].nom : K_.size === 1 ? `${V.length} ${{ transport: 'transports', marchand: 'marchands', assaut: 'trirèmes', geante: 'géantes' }[n.k]}` : `${V.length} navires`, b = V.reduce((s, q) => s + q.bord.length, 0);
    if (K_.size === 1 && n.k === 'marchand') for (const k in ROUTES) A.push(['nef:' + k, { vin: 'Vivres', fer: 'Fer', bois: 'Bois' }[k], ROUTES[k].ico === 'nour' ? 'ble' : k === 'fer' ? 'forge' : 'bois', n.tr && !n.tr.arret && (n.tr.suite || n.tr.k) === k ? 'on' : '']); if (b) A.push(['nef:terre', 'Débarquer', 'descendre', '']); A.push(['nef:port', 'Au port', 'port', '']); A.push(['nef:voir', 'Voir', 'oeil', '']); return [nom, un ? this.etatNef_(n) : b ? `${b} troupe${b > 1 ? 's' : ''} à bord` : 'Ensemble', A];
  },
  agirNefs_(k) {
    const j = this.jeu, V = this.nav_, I = this.idsNefs_(); if (!V) return; if (k === 'voir') { this.lacher(); this.viser(V.reduce((s, a) => s + a.x, 0) / V.length, V.reduce((s, a) => s + a.z, 0) / V.length); return this.son.jouer('choix'); }
    const ok = k === 'port' ? j.rentrerNef(I) : k === 'terre' ? j.debarquerNef(I) : j.routeNef(I, k); this.son.jouer(ok ? 'ordre' : 'non'); if (ROUTES[k]) { const Q = ROUTES[k], [d] = Object.entries(Q.donne), t = `${Q.nom} : il emporte ${d[1]} de ${RES[d[0]]} et rapporte ${Q.rend[1]} de ${RES[Q.rend[0]]}.`; this.message(t, 'or'); this.dirait('route' + k, Q.dit); } else if (!ok) this.message(k === 'terre' ? 'Aucune plage où débarquer ici.' : 'Bâtis d’abord un port.'); this.majSel();
  },
  /* ----- la fiche du port ----- */
  clePort_(j, b) { return 'P' + b.pret + (b.cale || []).map(f => f.k).join() + ORDRE_NEFS.map(k => j.bloqueNef(b, k)).join() + j.miennes().map(n => n.id + n.k).join(); },
  fichePort_(j, b, ligne, attente) {
    const Q = b.cale || [], F = k => { const D = NAVIRES[k]; return `${D.temps} s sur la cale`; }; let h = ''; if (Q.length) h += attente(NAVIRES[Q[0].k].nom, Q.length > 1 ? 'Puis : ' + Q.slice(1).map(f => NAVIRES[f.k].nom.toLowerCase()).join(', ') : Q[0].k === 'geante' ? 'Montée à flot, le long du rivage' : 'Sur la cale');
    for (const k of ORDRE_NEFS) { const D = NAVIRES[k]; h += ligne(D.ico, D.nom, D.role, D.cout, 'nef:' + k, j.bloqueNef(b, k), F(k)); } const M = j.miennes(); if (M.length) h += ligne('oeil', 'Ma flotte', `${M.length} navire${M.length > 1 ? 's' : ''} sur 8 : les prendre tous`, null, 'nef:tous', ''); return h;
  },
  agirPort_(a, b) {
    const j = this.jeu, k = a.slice(4); if (k === 'tous') { const L = j.miennes().filter(n => n.tr?.ph !== 'loin'); this.fermerMenu(); if (L.length) this.prendreNefs(L); return; } const no = j.bloqueNef(b, k), ok = !no && j.formerNef(b, k); this.son.jouer(ok ? 'valider' : 'non'); if (!ok) this.message(no + '.'); else if (k === 'geante') this.dirait('geante', 'À moitié bâtie, la Syracusaine fut mise à l’eau par Archimède et sa vis, puis achevée à flot (Athénée, V, 206).'); this.cleMenu = ''; this.peindreMenu();
  },
  // le port se pose seul sur le rivage : la place libre la plus proche de ce qu'on regarde
  calerPosePort_(p, x, z) { [p.x, p.z, p.ry] = this.jeu.calerPort(x, z); p.ry_ = 1; },
};
