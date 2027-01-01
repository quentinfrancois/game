// Les pinceaux du bâtisseur : un seul geste pour tous. On glisse, on lâche, c'est en chantier. Deux doigts déplacent la vue.
import * as THREE from '../lib/three.module.min.js';
import { BATIS } from './cite.js';
import { TRACES, courbe } from './reseau.js';
import { sol as terrain, hauteur } from './monde.js';
import { medaille } from './medailles.js';
import { auPan } from './ruines.js';

const $ = i => document.getElementById(i), H = Math.hypot, borne = (v, a, b) => v < a ? a : v > b ? b : v, milieu = L => [L.reduce((s, p) => s + p[0], 0) / L.length, L.reduce((s, p) => s + p[1], 0) / L.length];
// la même liste sous « Outils » et en tête de chaque pinceau : on passe de l'un à l'autre sans revenir au menu
export const PINCEAUX = [['pave', 'Paver', 'dalles'], ['aqueduc', 'Aqueduc', 'arches'], ['mur', 'Mur', 'rempart'], ['reparer', 'Réparer', 'marteau'], ['embellir', 'Améliorer', 'perle'], ['demolir', 'Démolir', 'croix']];
const MURS = [['palissade', 'Palissade', 'pieux'], ['rempart', 'Rempart', 'rempart']];
const TON = { neuf: '#d9c48a', eau: '#7fb6cf', ruine: '#ffe9ae', non: '#d2492c', cher: '#85786a' };

/* ----- ce que vaut un trait ----- */
export const Traits = {
  // pan par pan : neuf, brèche à relever, déjà debout, gêné, ou trop cher. M : les morceaux à bâtir, G : les brèches à relever
  lireTrait(type, L, tol = 0, reste = {}) {
    const T = TRACES[type], mur = !!T.mur, Q = this.piliers(type, L, tol), R = { type, Q, E: [], M: [], G: [], n: 0, prix: {}, no: '', cher: '' }; if (Q.length < 2) return R; const F = (this.traces || []).filter(c => mur ? TRACES[c.type].mur : c.type === type), B = this.trouees().filter(g => F.includes(g.c)), dernier = Q.length - 2;
    for (let i = 0; i <= dernier; i++) {
      const a = Q[i], b = Q[i + 1], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, l = H(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; let s = null, g = null, m = 1e9;
      for (const c of F) for (const p of c.pas) { if (!p || Math.abs(p.x - x) > 11 || Math.abs(p.z - z) > 11 || (p.mort ? c.type !== type : c.type !== type && c.type !== 'rempart')) continue; const u = p.b[0] - p.a[0], v = p.b[1] - p.a[1]; if (Math.abs(ux * u + uz * v) < .74 * (H(u, v) || 1)) continue; const d = auPan(x, z, p.a, p.b); if (d > (p.mort ? mur ? 4.6 : 6 : mur ? 2.7 : 4.6) || d >= m) continue; const o = p.mort ? B.find(q => q.c === c && q.K.includes(p.k)) : null; if (p.mort && !o) continue; m = d; s = p; g = o; }
      const e = { a, b, s, g, k: 'neuf' }; R.E.push(e); if (s && !g) { e.k = 'debout'; continue; } if (g) { e.k = 'ruine'; if (!R.G.includes(g) && !R.cher) { const n = R.n; for (const k of g.K) if (!this.chiffrer_(R, this.prixReleve(g.c, [k]), reste)) break; if (R.n > n) R.G.push(g); } if (!R.G.includes(g)) e.k = 'cher'; continue; }
      const no = this.bloquePas(type, a, b); if (no) { e.k = 'non'; R.no ||= no; continue; } if (R.cher || !this.chiffrer_(R, T.cout, reste)) e.k = 'cher';
    }
    if (T.eau && R.no) return { ...R, G: [], n: 0, prix: {} }; // un aqueduc troué ne sert à rien
    // un doigt qui flotte le long de ce qui existe déjà ne bâtit pas de doublon
    const tenu = (s, p) => s ? { c: s.trace, k: s.k } : (c => c && { c, k: c.P.findIndex(o => H(o[0] - p[0], o[1] - p[1]) < 1.5) })(F.find(c => c.P.some(o => H(o[0] - p[0], o[1] - p[1]) < 1.5))), doublon = (i, n) => { const u = tenu(R.E[i - 1]?.s, Q[i]), v = tenu(R.E[n + 1]?.s, Q[n + 1]); if (!u || !v || u.c !== v.c || Math.abs(u.k - v.k) > n - i + 4) return false; const a = Math.min(u.k, v.k) - 1, b = Math.max(u.k, v.k) + 1, S = u.c.pas.filter(s => s.k >= a && s.k <= b && !(s.mort && s.rase)); return R.E.slice(i, n + 1).every(e => S.some(s => auPan((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2, s.a, s.b) < (mur ? 5 : 7))); };
    for (let i = 0; i <= dernier; i++) {
      if (R.E[i].k !== 'neuf') continue; let n = i; while (n < dernier && R.E[n + 1].k === 'neuf') n++; if (doublon(i, n)) { for (let k = i; k <= n; k++) { R.E[k].k = 'debout'; R.n--; for (const c in T.cout) R.prix[c] -= T.cout[c]; } i = n; continue; } const q = Q.slice(i, n + 2).map(p => [...p]), bout = (w, s) => { if (!s) return; const p = q[w], o = [s.a, s.b].sort((u, v) => H(u[0] - p[0], u[1] - p[1]) - H(v[0] - p[0], v[1] - p[1]))[0]; if (H(o[0] - p[0], o[1] - p[1]) < T.pas * 1.15) q[w] = [...o]; }; bout(0, R.E[i - 1]?.s); bout(q.length - 1, R.E[n + 1]?.s); if (q.length > 2 || H(q[1][0] - q[0][0], q[1][1] - q[0][1]) > T.pas * .42) R.M.push({ q, i, n }); i = n;
    }
    const A = R.M[0], Z = R.M.at(-1); if (R.M.length > 1 && A.i === 0 && Z.n === dernier && H(Q[0][0] - Q.at(-1)[0], Q[0][1] - Q.at(-1)[1]) < .1) { A.q = [...Z.q, ...A.q.slice(1)]; R.M.pop(); } R.M = R.M.map(o => o.q); return R;
  },
  chiffrer_(R, p, reste) { for (const k in p) if ((reste[k] ??= this[k]) < p[k]) { R.cher = this.manque({ [k]: this[k] + 1 }) || 'Réserves épuisées'; return false; } for (const k in p) { reste[k] -= p[k]; R.prix[k] = (R.prix[k] || 0) + p[k]; } R.n++; return true; },
  // les brèches seules, comme si l'on venait d'y passer
  lireRuines_(type, G, reste = {}) { const R = { type, Q: [], E: [], M: [], G: [], n: 0, prix: {}, no: '', cher: '' }; for (const g of G) { const n = R.n; for (const k of g.K) { const ok = !R.cher && this.chiffrer_(R, this.prixReleve(g.c, [k]), reste); if (k >= 0) R.E.push({ a: g.c.pas[k].a, b: g.c.pas[k].b, k: ok ? 'ruine' : 'cher' }); } if (R.n > n) R.G.push(g); } return R; },
};

/* ----- sous le doigt ----- */
export const Pinceau = {
  prendrePinceau(k) { return k === 'pave' ? this.commencerPavage() : k === 'aqueduc' ? this.commencerTrace('aqueduc') : k === 'mur' ? this.commencerTrace(this.murP || 'rempart') : this.commencerBrosse(k); },
  // la barre, la même pour tous : les pinceaux et « Fini » en haut, les réglages du pinceau dessous
  barrePinceau_(k, nom, options, agir) {
    const P = $('pose'); document.body.classList.add('pose', 'pinceau'); P.hidden = false; P.innerHTML = `<nav>${PINCEAUX.map(([q, n, i]) => `<button data-o="${q}" aria-pressed="${q === k}" aria-label="${n}" title="${n}">${this.ico(i)}<span>${n}</span></button>`).join('')}<button data-o="fini" id="pOui">${this.ico('valide')}<span>Fini</span></button></nav><section><p><b>${nom}</b><small></small></p>${options}</section>`;
    P.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const o = b.dataset.o; if (!o) return agir(b); if (o === 'fini') { this.son.jouer('valider'); return this.rangerPinceau_(); } if (o !== k) { this.son.jouer('choix'); this.prendrePinceau(o); } };
  },
  direPinceau_(h) { const e = $('pose').querySelector('small'); if (e && e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } },
  rangerPinceau_() { this.finTrace(); this.finPavage(); this.finBrosse(); },
  fermerBarre_() { const P = $('pose'); P.hidden = true; P.onclick = null; P.innerHTML = ''; document.body.classList.remove('pose', 'pinceau', 'pavage', 'brosse'); delete document.body.dataset.brosse; },

  /* ----- murs et aqueducs ----- */
  commencerTrace(type, vers) {
    const T = TRACES[type]; if (!T?.mur && !T?.eau) return this.commencerPavage(); this.fermerMenu(); this.finPose(); this.rangerPinceau_(); this.lacher(); if (T.mur) this.murP = type;
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: .55, depthWrite: false }), 620); m.count = 0; m.frustumCulled = false; m.renderOrder = 4; this.jeu.sc.add(m); this.trace_ = { type, L: [], Q: [], multi: null, vers, main: true, m, plan: null, prop: null, faits: [], bouts: [], o: new THREE.Object3D(), c: new THREE.Color() };
    const b = (k, n, i, plus = '') => `<button data-t="${k}" aria-label="${n}" title="${n}" ${plus}>${this.ico(i)}<span>${n}</span></button>`;
    this.barrePinceau_(T.eau ? 'aqueduc' : 'mur', T.nom, (T.mur ? MURS.map(q => b(...q)).join('') : '') + b('gomme', 'Gomme', 'gomme') + b('defaire', 'Annuler', 'defaire') + b('seul', T.mur ? 'Ceinturer' : 'Proposer', 'trait') + b('oui', 'Bâtir', 'marteau', 'class="plein"'), e => this.agirTrait_(e.dataset.t)); this.montrerPlan_(); this.toutSeul(true);
  },
  finTrace() { const t = this.trace_; if (!t) return; this.jeu.sc.remove(t.m); t.m.geometry.dispose(); t.m.material.dispose(); this.trace_ = null; this.fermerBarre_(); },
  agirTrait_(k) {
    const t = this.trace_; if (!t) return; if (k === 'oui') return this.batirPlan_(t.prop); if (k === 'seul') { t.gomme = false; return this.toutSeul(); } if (k === 'defaire') return this.defaireCoup_(); this.son.jouer('choix');
    if (k === 'gomme') t.gomme = !t.gomme; else if (k !== t.type) { const F = t.faits; t.type = this.murP = k; $('pose').querySelector('b').textContent = TRACES[k].nom; t.faits = F; t.gomme = false; } else t.gomme = false; t.prop = t.plan = t.multi = null; t.L = []; this.montrerPlan_();
  },
  // 26 points de l'écran, en mètres : plus on est haut, plus le doigt s'accroche de loin
  portee_() { const d = this.recul(this.cam.d); return Math.min(9, 52 * d * Math.tan(this.camera.fov * Math.PI / 360) / this.H); },
  debutCoup_(px, py) { const t = this.trace_; t.der = null; t.detour = null; if (t.gomme) return this.gommerTrait_(px, py); t.prop = t.multi = null; t.L = [this.sol(px, py)]; t.tL = 0; },
  pointTrace(px, py, fin) {
    const t = this.trace_; if (t.gomme) return this.gommerTrait_(px, py); const [x, z] = this.sol(px, py), q = t.L.at(-1); if ((!q || H(x - q[0], z - q[1]) > (fin ? .3 : 1.1)) && t.L.length < 600) t.L.push([x, z]); const n = performance.now(); if (!fin && n - (t.tL || 0) < 45) return; t.tL = n; this.lirePlan_();
  },
  lirePlan_() {
    const t = this.trace_, T = TRACES[t.type], j = this.jeu, tol = this.portee_(); let L = t.L; t.bouts = []; if (L.length < 2) { t.plan = null; return this.montrerPlan_(); } if (T.eau) L = this.cheminEau_(L, tol);
    else { const a = L[0], z = L.at(-1); let l = 0; for (let i = 1; i < L.length; i++) l += H(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (l > T.pas * 6 && H(a[0] - z[0], a[1] - z[1]) < Math.max(tol, T.pas * 1.4)) L = [...L, [...a]]; } // revenu à son départ, le mur se ferme
    t.plan = j.lireTrait(t.type, L, tol); t.Q = t.plan.Q; this.montrerPlan_();
  },
  // l'aqueduc suit le doigt s'il passe ; sinon il trouve son chemin d'un bout à l'autre
  cheminEau_(L, tol) {
    const t = this.trace_, j = this.jeu, a = this.aimantEau_(L[0], L.at(-1), tol), z = this.aimantEau_(L.at(-1), L[0], tol); if (H(a.p[0] - z.p[0], a.p[1] - z.p[1]) < 4) return L; t.bouts = [a, z]; const P = [a.p], loin = (p, q, d) => H(p[0] - q[0], p[1] - q[1]) > d; for (const q of L) if (loin(q, P.at(-1), 4) && loin(q, a.p, 7) && loin(q, z.p, 7)) P.push(q); P.push(z.p);
    if (j.passe('aqueduc', P)) return P; const k = [...a.p, ...z.p].map(v => Math.round(v / 2)).join(); if (t.detour?.k !== k) t.detour = { k, P: j.tracerEntre('aqueduc', a.p, z.p) }; return j.passe('aqueduc', t.detour.P) ? t.detour.P : P;
  },
  // ce que le bout du doigt accroche : une prise d'eau, une citerne, un fort, un aqueduc
  aimantEau_(p, autre, tol) {
    const j = this.jeu; let m = tol + 3, r = { p }; const essai = (d, q, k, o) => { if (d < m) { m = d; r = { p: q, k, o }; } };
    for (const b of j.batis) { if (!b.camp || b.mort || b.trace) continue; const c = b.genre === 'citerne'; if (!c && !BATIS[b.genre]?.debit) continue; const l = H(autre[0] - b.x, autre[1] - b.z) || 1, e = b.r + (c ? 3 : 2); essai(H(b.x - p[0], b.z - p[1]) - b.r, [b.x + (autre[0] - b.x) / l * e, b.z + (autre[1] - b.z) / l * e], c ? 'citerne' : 'source', b); }
    for (const f of j.forts) { if (f.mort) continue; const d = j.ecartFort(f, ...p); if (d < m) { const q = j.arriveeFort(f, ...autre)[0]; if (q) essai(d, q, 'fort', f); } }
    for (const c of j.traces || []) if (TRACES[c.type].eau) for (const q of c.P) essai(H(q[0] - p[0], q[1] - p[1]) - 1, [...q], 'aqueduc', c); return r;
  },
  finCoup_(p, ok) {
    const t = this.trace_; if (!t) return; if (t.gomme) { t.der = null; return; } if (!p.d) { if (ok) this.toucherTrait_(p.x, p.y); return; } if (!ok) { t.L = []; t.plan = null; return this.montrerPlan_(); } this.pointTrace(p.x, p.y, true); this.batirPlan_([t.plan]);
  },
  // un simple toucher : la brèche se relève, l'eau vient jusqu'au bâtiment désigné
  toucherTrait_(px, py) {
    const t = this.trace_, g = this.ruineSous(px, py, true); if (g) { const N = this.releverRuine_(g); if (N) { t.faits.push({ T: [], R: [[g.c, N.filter(s => s.trace).map(s => s.k)]] }); t.prop = t.multi = null; this.montrerPlan_(); } return; }
    if (TRACES[t.type].eau) { const b = this.batiSous(px, py); if (b && (b.genre === 'citerne' || b.genre === 'fort')) { t.vers = b; t.de = null; return this.tracerSeul(); } if (b && BATIS[b.genre]?.debit) { t.de = b; t.vers = null; return this.tracerSeul(); } } this.son.jouer('touche'); this.message(TRACES[t.type].eau ? 'Glisse le doigt de la source jusqu’à la citerne, ou touche le bâtiment à arroser.' : 'Glisse le doigt : le mur naît dessous. Referme la boucle pour enclore.');
  },
  // le pan que le doigt couvre à l'écran, par son pied ou par son sommet : un aqueduc est loin au-dessus de son ombre
  panSous_(px, py, meme, m = 24) {
    const [x, z] = this.sol(px, py); let r = null; for (const s of this.jeu.batis) { const c = s.trace; if (!c || s.mort || !meme(c) || Math.abs(s.x - x) > 26 || Math.abs(s.z - z) > 26) continue; for (const h of [0, 1]) { const y = (p, i) => h ? c.H ? c.H[i] : terrain(...p) + s.h * .7 : terrain(...p), a = this.ecran(s.a[0], y(s.a, s.k), s.a[1]), b = this.ecran(s.b[0], y(s.b, s.k + 1), s.b[1]), d = a && b ? auPan(px, py, a, b) : 1e9; if (d < m) { m = d; r = s; } } } return r;
  },
  gommerTrait_(px, py) {
    const t = this.trace_, j = this.jeu, [x, z] = this.sol(px, py), mur = !!TRACES[t.type].mur, meme = c => mur ? TRACES[c.type].mur : c.type === t.type, s = this.panSous_(px, py, meme); if (s) { if (s !== t.der) { t.der = s; j.demolir(s); navigator.vibrate?.(8); } return; }
    for (const g of j.trouees()) if (meme(g.c)) for (const k of g.K) if (k >= 0 && auPan(x, z, g.c.pas[k].a, g.c.pas[k].b) < 2.6) { j.oublierRuine(g.c, g.K); this.son.jouer('choix'); return; }
  },
  batirPlan_(Ps) {
    const t = this.trace_, j = this.jeu; if (!t || !Ps?.length) return; const F = { T: [], R: [] }, N = []; let no = '', cher = '', tient = false; const dit = TRACES[t.type].eau && Ps.some(R => R.M.length) ? this.ditEau(t) : '';
    for (const R of Ps) { if (!R) continue; no ||= R.no; cher ||= R.cher; tient ||= R.E.some(e => e.k === 'debout'); for (const g of R.G) { const L = j.relever(g.c, g.K); if (L) { N.push(...L); F.R.push([g.c, L.filter(s => s.trace).map(s => s.k)]); } } for (const q of R.M) { const c = j.poserTrace(R.type, q); if (c) { N.push(...c.pas.filter(s => !s.mort)); F.T.push(c); } } }
    t.L = []; t.plan = t.prop = t.multi = null; t.bouts = []; t.vers = t.de = null; if (!N.length) { this.montrerPlan_(); if (no || cher || tient) { this.son.jouer('non'); this.message((no || cher || 'Ce tracé tient déjà debout') + '.'); } return; }
    t.faits.push(F); this.envoyerBatir_(N); this.son.jouer('chantier'); navigator.vibrate?.(12); this.apprendre(2); this.montrerPlan_(); if (cher) this.message(`${cher} : ${N.length} pan${N.length > 1 ? 's' : ''} en chantier, le reste attendra.`); else if (no) this.message(`Il reste un passage ouvert. ${no}.`); else if (dit) this.direPinceau_(dit[0].toUpperCase() + dit.slice(1) + (dit.startsWith('à sec') ? '' : ' dès qu’il sera bâti'));
  },
  defaireCoup_() { const t = this.trace_, F = t?.faits.pop(); if (!F) return; for (const c of F.T) this.jeu.defaireTrait(c); for (const [c, K] of F.R) if (K.length) this.jeu.defaireTrait(c, K); this.son.jouer('pose'); this.montrerPlan_(); },

  /* ----- ce qui se propose tout seul ----- */
  proposer_(LP, G) {
    const t = this.trace_, j = this.jeu, reste = {}; t.plan = null; t.multi = LP.length > 1 ? LP : null; t.prop = LP.map(P => j.lireTrait(t.type, P, 0, reste)); if (G) t.prop.push(j.lireRuines_(t.type, G, reste)); t.Q = t.prop[0].Q; const P = [...LP.flat(), ...(G || []).map(g => [g.x, g.z])]; if (!t.prop.some(R => R.n || R.cher)) { const no = t.prop.find(R => R.no)?.no; t.prop = t.multi = null; this.montrerPlan_(); return no || 'Tout est déjà debout'; } this.montrerPlan_(); this.amener(...milieu(P)); this.son.jouer('pose'); return '';
  },
  toutSeul(muet) {
    const t = this.trace_, j = this.jeu; if (!t) return; const T = TRACES[t.type], G = t.vers ? [] : j.trouees().filter(g => T.mur ? TRACES[g.c.type].mur : g.eau); if (G.length) { this.proposer_([], G); t.rompu = true; return this.montrerPlan_(); } if (T.eau) return this.tracerSeul(muet); if (muet) return;
    const P = j.ceinturer(t.type, this.cam.tx, this.cam.tz), no = P.length ? this.proposer_([P]) : 'Pas la place de ceinturer : trace le mur du doigt'; if (no) { this.son.jouer('non'); this.message(no + '.'); }
  },
  // de la source la plus proche à qui attend l'eau, en contournant ce qui gêne
  tracerSeul(muet) {
    const j = this.jeu, t = this.trace_, non = m => { if (!muet) { this.son.jouer('non'); this.message(m); } }, B = j.batis.filter(b => b.camp && !b.mort), S = t.de ? [t.de] : B.filter(b => BATIS[b.genre]?.debit), servie = d => B.some(p => p.genre === 'aqueduc' && p.eau && [p.a, p.b].some(q => H(q[0] - d.x, q[1] - d.z) < d.r + 8)), D = t.vers ? [t.vers] : B.filter(b => b.genre === 'citerne' && !j.murs_?.some(m => m.cit?.some(q => q.b === b)) || b.genre === 'fort' && b.pret && !b.eauD);
    if (!S.length) return non('Pose d’abord une prise d’eau, sur une source que tu as trouvée.'); if (!D.length) return non('Bâtis d’abord une citerne ou un fort : c’est là que l’aqueduc apporte l’eau.'); let L = []; for (const s of S) for (const d of D) if (t.vers || t.de || !s.sert || d.genre !== 'citerne' || !servie(d)) L.push([H(s.x - d.x, s.z - d.z) + (s.sert ? 400 : 0) - (d.genre === 'citerne' ? 12 : 0) + (d.genre === 'fort' && !t.vers ? 300 : 0), s, d]); if (!L.length) return non('Toutes tes prises d’eau sont déjà reliées.');
    L.sort((p, q) => p[0] - q[0]); for (const [, s, d] of L.slice(0, 5)) { const P = this.cheminSeul_(s, d); if (P && !this.proposer_(P)) return true; } non('Aucun passage direct : trace l’aqueduc du doigt, en contournant ce qui gêne.');
  },
  cheminSeul_(s, d) {
    const j = this.jeu, vers = (x, z) => { const l = H(x - s.x, z - s.z) || 1; return [s.x + (x - s.x) / l * (s.r + 2), s.z + (z - s.z) / l * (s.r + 2)]; }; if (d.genre === 'fort') { const w = j.depuisMur_(d, H(s.x - d.x, s.z - d.z) - s.r - 30); if (w) return [w.P]; for (const b of j.arriveeFort(d, s.x, s.z).filter((q, i) => i % 3 === 0).slice(0, 7)) { const P = j.tracerEntre('aqueduc', vers(...b), b); if (j.passe('aqueduc', P)) return [P]; } return null; }
    const l = H(d.x - s.x, d.z - s.z), b = [d.x - (d.x - s.x) / l * (d.r + 3), d.z - (d.z - s.z) / l * (d.r + 3)], P = j.tracerEntre('aqueduc', vers(d.x, d.z), b), ok = j.passe('aqueduc', P), mur = j.parLeMur_(s, d, ok ? l - s.r - d.r : 1e3); return mur ? mur.L : ok ? [P] : null;
  },

  /* ----- ce que l'on voit ----- */
  montrerPlan_() {
    const t = this.trace_; if (!t) return; const T = TRACES[t.type], Ps = t.plan ? [t.plan] : t.prop || [], eau = !!T.eau; let k = 0, n = 0, no = '', cher = ''; const prix = {}, mets = (x, y, z, ry, sx, sy, sz, c) => { if (k >= 618) return; t.o.position.set(x, y, z); t.o.rotation.set(0, ry, 0); t.o.scale.set(sx, sy, sz); t.o.updateMatrix(); t.m.setMatrixAt(k, t.o.matrix); t.m.setColorAt(k++, t.c.set(c)); };
    for (const R of Ps) {
      n += R.n; no ||= R.no; cher ||= R.cher; for (const q in R.prix) prix[q] = (prix[q] || 0) + R.prix[q]; for (const e of R.E) {
        if (e.k === 'debout') continue; const c = TON[e.k === 'neuf' && eau ? 'eau' : e.k], S = e.k === 'ruine' ? 1 : 2, l = H(e.b[0] - e.a[0], e.b[1] - e.a[1]), ry = Math.atan2(e.b[0] - e.a[0], e.b[1] - e.a[1]); for (let i = 0; i < S; i++) { const u = (i + .5) / S, x = e.a[0] + (e.b[0] - e.a[0]) * u, z = e.a[1] + (e.b[1] - e.a[1]) * u, y = Math.max(terrain(x, z), -.2); mets(x, y + (eau ? 2.9 : -.7), z, ry, T.mur ? t.type === 'rempart' ? 3.2 : .7 : 1.4, T.mur ? T.h : .45, l / S * 1.04, c); } if (eau) mets(e.a[0], terrain(...e.a) - .2, e.a[1], 0, 1.2, 3.2, 1.2, c);
      }
    }
    t.m.count = k; t.m.instanceMatrix.needsUpdate = true; if (t.m.instanceColor) t.m.instanceColor.needsUpdate = true; const rompu = t.prop?.at(-1)?.G.length && !t.prop.at(-1).Q.length, P = $('pose'), b = q => P.querySelector(`[data-t=${q}]`); for (const q of P.querySelectorAll('section button')) { const v = q.dataset.t; if (v === 'gomme') q.setAttribute('aria-pressed', !!t.gomme); else if (TRACES[v]) q.setAttribute('aria-pressed', !t.gomme && v === t.type); }
    b('defaire').disabled = !t.faits.length; b('oui').hidden = !t.prop; b('seul').hidden = !!t.prop; b('oui').disabled = !n; b('oui').querySelector('span').textContent = rompu ? 'Relever' : 'Bâtir';
    const or = Object.keys(prix).map(c => `<em>${medaille(c)}${prix[c]}</em>`).join(''), pan = `${n} pan${n > 1 ? 's' : ''}`; this.direPinceau_(t.gomme ? 'Passe le doigt sur ce qu’il faut effacer' : rompu ? `${or}${t.prop.at(-1).G.length > 1 ? t.prop.at(-1).G.length + ' brèches' : 'Une brèche'} à relever${cher ? ', pas assez pour tout' : ''}` : Ps.length && (n || no || cher) ? eau && no ? no : `${or}${eau && !cher ? this.ditEau(t) : cher ? `assez pour ${pan}` : no ? 'le rouge restera ouvert' : pan}` : Ps.length ? 'Déjà debout' : eau ? 'Glisse le doigt de la source à la citerne' : 'Glisse le doigt, lâche : le mur se bâtit');
  },
  // les points que l'aqueduc peut relier, et ceux que le doigt tient
  cerclesTrait_(n) { const t = this.trace_; if (!t || !TRACES[t.type].eau || t.gomme) return n; for (const b of this.jeu.batis) if (b.camp && !b.mort && !b.trace && (b.genre === 'citerne' || BATIS[b.genre]?.debit)) this.fx.anneau(b.x, b.z, b.r + 1.2, [.42, .78, 1.05], n++); for (const q of t.bouts) if (q.k) this.fx.anneau(q.p[0], q.p[1], 1.7, [1.1, .86, .40], n++); return n; },
  // l'aqueduc relie-t-il une source à une cité ?
  ditEau(t) {
    const j = this.jeu, B = j.batis.filter(b => b.camp && !b.mort); if (t.multi) return 'l’eau passera par le mur'; if (!t.Q.length) return '';
    const pr = (p, f) => B.some(b => f(b) && H(b.x - p[0], b.z - p[1]) < b.r + 7), A = t.Q[0], Z = t.Q.at(-1), src = b => BATIS[b.genre]?.debit, dst = b => b.genre === 'citerne', mA = j.murAuBout_(A), mZ = j.murAuBout_(Z), mur = Math.max(mA, mZ), tr = j.traverseMur_(t.Q), auFort = p => j.forts.some(f => j.ecartFort(f, ...p) > 0 && j.ecartFort(f, ...p) < 20.5), con = (p, e) => j.batis.some(b => b.genre === 'aqueduc' && (!e || b.eau) && [b.a, b.b].some(q => H(q[0] - p[0], q[1] - p[1]) < 5)), s = pr(A, src) || pr(Z, src), d = pr(A, dst) || pr(Z, dst) || auFort(A) || auFort(Z), c = con(A) || con(Z);
    if (mur === 2 && d || tr === 2 && d) return 'l’eau coulera'; if (s && !d && (mur || tr)) return 'l’eau courra sur le mur'; if (mur === 1 && d && !s) return 'l’eau y viendra quand le mur en aura'; if (mA && mZ) return mur > 1 ? 'l’eau passera d’un mur à l’autre' : 'à sec : il manque la prise d’eau'; return s && d || c && (s || d) ? 'l’eau coulera' : !s ? 'à sec : il manque la prise d’eau' : 'à sec : il manque la citerne, un fort ou un rempart';
  },
};
