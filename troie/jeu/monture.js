// La monture : le héros mène lui-même son cheval. Quatre allures et de l'élan, des virages qui se penchent et qui coûtent de la vitesse,
// des pentes qui pèsent, des rochers que l'on contourne ou que l'on saute. Ce que le corps en montre est calculé dans echine.js.
import { hauteur, bloque, surface, matiere } from './monde.js';
import { plein } from './empreintes.js';
import { pointLibre, droit, chemin } from './bataille.js';
import { Echine, ALLURES, POSES, vieDe } from './echine.js';
import { Os } from './chutes.js';

const R = Math.random, S = Math.sin, C = Math.cos, TAU = Math.PI * 2, borne = (v, a, b) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t, lisse = (t, a = 0, b = 1) => { t = borne((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const loin = (a, b, x, z) => Math.hypot(a - x, b - z), angle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; }, vers = (v, b, p) => v + borne(b - v, -p, p);
// les vitesses de chaque allure, en mètres par seconde, pour un cheval de héros
const PAS = 2.5, TROT = 5.4, CANTER = 12.8, GALOP = 22, ECH0 = 1.549, CABRE = 1.9, PORTEE = 3.5;
const mur = (x, z) => bloque(x, z) || plein(x, z);

export const Monture = {
  // un cheval sous lui : ni à pied, ni sur Pégase
  enSelle_(a) { return !!a && !a.pied && !!(a.T.cheval || a.monte) && !a.aile && !a.seul; },
  // le corps calculé prend le relais des images filmées : une ligne pour le cheval, une pour le cavalier
  animer_(a) {
    if (!a.vie) { a.vie = vieDe(); a.vie.ph = a.chB || 0; if (a.v > 1) this.allureVive_(a.vie, a.v, 1); } if (a.poC === undefined) a.poC = Echine.prendre();
    if (a.poH === undefined && !a.sansCavalier && Echine.so) { const g = Echine.so.rig(a.geo || a.T.geo), O = Os[g]; if (O) { a.poHr = g; a.poH = O.libres.length ? O.libres.pop() : this.reprendreLigne(g); } } return a.vie;
  },
  rendrePoses_(a, tout = true) { if (a.poH !== undefined) { Os[a.poHr].libres.push(a.poH); a.poH = undefined; } if (tout) { Echine.rendre(a.poC); a.poC = undefined; a.vie = null; } },

  // le héros que l'on devient monte à cheval, même s'il se battait à pied ; quand on reprend l'armée, il retrouve sa place dans le rang
  seller_(a) { if (a.T.cheval && !a.pied) return; if (a.pied) { this.oterPied(a); return; } a.monte = true; a.aPied = 1; a.robe ??= 1; if (!/^selle/.test(a.clB)) { a.clA = a.clB = 'selleRepos'; a.mx = 1; } a.al = a.alA = 'idle'; a.chA = a.chB = 0; a.chM = 1; a.coup = 0; for (let i = 0; i < 8; i++) this.fx.poussiere(a.x + (R() - .5) * 3, a.y, a.z + (R() - .5) * 3, 0, 0, 1); },
  desseller_(a) { if (!a.aPied) return; a.aPied = 0; a.monte = undefined; a.clA = a.clB = 'repos'; a.mx = 1; a.phB = 0; a.tang = a.roul = 0; },

  /* ---------- la conduite ---------- */
  // jusqu'où la voie est libre dans cette direction, pour la largeur d'un cheval
  voie_(a, cap, l) { const s = S(cap), c = C(cap), e = .62; for (let d = 1.9; d <= l; d += .75) { const x = a.x + s * d, z = a.z + c * d; if (mur(x + c * e, z - s * e) || mur(x - c * e, z + s * e)) return d; } return l; },
  // le cheval choisit lui-même le passage le plus proche de ce qu'on lui demande : [cap, longueur libre]
  passage_(a, V, cv, l) {
    const o = V.voie_ ??= [0, 0]; let d = this.voie_(a, cv, l); o[0] = cv; o[1] = d; if (d >= l) { V.cote = 0; return o; } let m = d / l - .05; for (const e of [.22, .45, .7, 1, 1.35]) for (const k of V.cote < 0 ? [-1, 1] : [1, -1]) { d = this.voie_(a, cv + e * k, l); const n = d / l - e * .42 - (k === V.cote ? 0 : .04); if (n > m) { m = n; o[0] = cv + e * k; o[1] = d; V.cote = k; } } return o;
  },
  // a : le cheval ; cv : où aller ; vv : à quelle vitesse ; frein : on tire sur les rênes
  mener_(a, V, cv, vv, dt, frein = 0) {
    const k = Math.sqrt((a.monte ? 1.4 : a.ech) / ECH0), v = a.v, l = 2.6 + v * .95 + v * v * .020; let e = angle(cv - a.cap), v1 = vv;
    if (vv > .1 && !a.saut_ && !V.saute) { const [c, d] = this.passage_(a, V, Math.abs(e) > 1.3 && v > 2 ? a.cap + Math.sign(e) * .5 : cv, l); if (d < l || c !== cv && Math.abs(e) <= 1.3) { if (Math.abs(e) <= 1.3 || v <= 2) e = angle(c - a.cap); const f = this.voie_(a, a.cap, l); if (f < l) v1 = Math.min(v1, Math.max(Math.abs(e) > .3 ? 1.1 : 0, Math.sqrt(17 * Math.max(0, f - 2.1)))); if (v1 < v - 1) frein = Math.max(frein, .9); } }
    if (vv > .1 && v < .35) V.bloc = (V.bloc || 0) + dt; else V.bloc = Math.max(0, (V.bloc || 0) - dt * 2); if (V.bloc > .7) v1 = Math.max(v1, 1.5); /* jamais prisonnier d'un recoin : il en sort au pas */
    /* la pente : elle retient en montant, et l'on descend prudemment */
    const p = V.pente || 0; if (p > .06) v1 *= 1 - borne((p - .06) * 1.15, 0, .5); else if (p < -.16) v1 *= 1 - borne((-p - .16) * 1.1, 0, .45); if (a.y < .1 && hauteur(a.x, a.z) < .05) v1 = Math.min(v1, 5.2 * k);
    /* demi-tour : on ralentit d'abord, on tourne ensuite, d'autant plus court que l'on va lentement */
    const ae = Math.abs(e); if (v1 > 0) { if (ae > 2.2 && v > 3.2) { v1 = 1.4; frein = Math.max(frein, .8); } else if (ae > 1.2) v1 = Math.min(v1, mel(7, 2.2, borne((ae - 1.2) / 1, 0, 1))); else v1 *= 1 - ae * (.16 + .22 * lisse(v, 13, 21)); }
    const av = v1 > v ? mel(4.4, 3.5, borne(v / 14, 0, 1)) * (v < .5 ? .8 : 1) * (V.presse || 1) : mel(3.0, 4.6, borne(v / 12, 0, 1)) + frein * 5; V.acc += ((a.saut_ ? 0 : borne(v1 - v, -av * dt, av * dt) / dt) - V.acc) * Math.min(1, dt * 9); if (!a.saut_) a.v = Math.max(0, v + borne(v1 - v, -av * dt, av * dt)); if (a.v < .03 && v1 < .03) a.v = 0;
    /* la masse : il entre dans le virage et il en sort progressivement */
    const lim = v < .6 ? 1.35 : Math.min(2.1, mel(9.2, 13, lisse(v, 10, 20)) / Math.max(3, v)) * (1 - .25 * borne(v / 14, 0, 1)), w1 = vv > .05 || V.pivote ? borne(e * (v > 7 ? 2.1 : 2.7), -lim, lim) : 0; V.w_ += (w1 - V.w_) * Math.min(1, dt * mel(7, 3.6, borne(v / 12, 0, 1))); if (a.saut_) V.w_ *= 1 - Math.min(1, dt * 6); a.cap = angle(a.cap + V.w_ * dt); if (v1 > 0 && ae > .5 && a.v < .9) a.v = Math.min(.9, a.v + 2.4 * dt);
    a.vx = S(a.cap) * a.v; a.vz = C(a.cap) * a.v; const x = a.x, z = a.z; if (a.saut_) { a.x += a.vx * dt; a.z += a.vz * dt; } else { this.bouger(a, a.vx * dt, a.vz * dt); const r = Math.hypot(a.x - x, a.z - z) / dt; if (a.v > 1 && r < a.v * .8) a.v = Math.max(r, a.v - 14 * dt); }
    V.e = e; V.frein += (borne(-V.acc / 6.5, 0, 1) * borne(v / 4, 0, 1) - V.frein) * Math.min(1, dt * 7); return V;
  },
  // le sol sous lui, la pente, la bascule du corps
  asseoirCheval_(a, V, dt) {
    const s = S(a.cap), c = C(a.cap), q = a.ech * .78, h1 = hauteur(a.x + s * q, a.z + c * q), h0 = hauteur(a.x - s * q, a.z - c * q), y = (h1 + h0) / 2; a.y += (y - a.y) * Math.min(1, dt * 15); V.pente = (V.pente || 0) + ((h1 - h0) / (2 * q) - (V.pente || 0)) * Math.min(1, dt * 6);
    const J = a.saut_, tJ = J ? -S(J.u * TAU) * (.16 + Math.min(.12, J.h * .08)) : 0, te = -Math.atan(V.pente) * .9 - V.frein * .085 + borne(V.acc, 0, 3) * -.010; V.tang += (te - V.tang) * Math.min(1, dt * 8); a.tang = V.tang + tJ; const la = -borne(.62 * Math.atan(a.v * V.w_ / 9.8), -.36, .36); a.roul += (la - a.roul) * Math.min(1, dt * 5.5);
  },
  // les allures se fondent l'une dans l'autre ; au galop, la foulée s'allonge sans cesse
  allureVive_(V, v, tout) {
    const k = V.k || 1, u = v / k, al = V.al; V.al = u < .1 ? 'idle' : u < (al === 'walk' || al === 'idle' ? 3.1 : 2.6) ? 'walk' : u < (al === 'trot' ? 6.5 : 5.7) ? 'trot' : 'canter'; const g = V.al === 'canter' ? borne((v / (1.42 + .022 * v) / (V.ec || ECH0) - ALLURES.canter.l) / (ALLURES.gallop.l - ALLURES.canter.l), .12, .88) : 0;
    const B = { walk: V.al === 'walk' ? lisse(u, 0, .9) : 0, trot: V.al === 'trot' ? 1 : 0, canter: V.al === 'canter' ? 1 - g : 0, gallop: g }; let n = 0; for (const q in B) { V.w[q] = tout === 1 ? B[q] : vers(V.w[q], B[q], tout * (q === 'walk' ? 3.4 : 3)); n += V.w[q]; } V.rep = Math.max(0, 1 - n); if (n > 1) for (const q in B) V.w[q] /= n;
    const f = V.al === 'walk' ? .50 + .20 * u : V.al === 'trot' ? 1.22 + .065 * u : 0, e = f ? borne(v / f / (ALLURES[V.al].l * (V.ec || ECH0)), .62, 1.34) : borne(v / (1.44 + .029 * v) / ((ALLURES.canter.l + (ALLURES.gallop.l - ALLURES.canter.l) * g) * (V.ec || ECH0)), 1, 1.30); /* au grand galop, la foulée s'allonge plus que la cadence ne monte */ V.ext += (e - V.ext) * (tout === 1 ? 1 : Math.min(1, tout * 5));
  },
  // les jambes, le souffle, le bruit, la poussière
  jambesVives_(a, V, dt) {
    const ec = V.ec = a.monte ? 1.4 : a.ech; V.k = Math.sqrt(ec / ECH0); const v = a.v + (a.saut_ ? 0 : Math.min(.9, Math.abs(V.w_) * .55) * (a.v < .6 ? 1 : 0)); this.allureVive_(V, v, dt); V.pr += dt / (3.33 - V.effort * 1.1);
    if (!a.saut_) { const p0 = V.ph, d = v * dt / (Echine.foulee(V) * ec); V.ph += d; const g = V.w.gallop > V.w.canter ? 'gallop' : V.al; if (POSES[g] && V.w[g] > .3 && d > 0) { const o = ALLURES[g].o, a0 = p0 + o, a1 = V.ph + o; for (let i = 0; i < 4; i++) { const q = POSES[g][i]; if (Math.floor(a1 - q) !== Math.floor(a0 - q)) this.sabotPose_(a, g === 'walk' ? .32 : g === 'trot' ? .55 : g === 'canter' ? .74 : .92, i); } } }
    V.effort += ((v > 7 ? 1 : v > 3.4 ? .45 : 0) - V.effort) * dt * (v > 7 ? .12 : .05); V.souf = (V.souf || 0) + dt * (1.9 + V.effort * 5); V.souffle = S(V.souf) * (.008 + .020 * V.effort);
    a.foul = (a.foul || 0) + v * dt; if (v > 4.2 && !a.saut_ && a.foul > (v > 8 ? 1.5 : 2.4)) { a.foul = 0; const q = -1 + R() * .9, X = a.x + S(a.cap) * q, Z = a.z + C(a.cap) * q; if (a.y < .12) this.fx.goutte(X, 0, Z, a.vx, a.vz); else { const m = matiere(X, Z); this.fx.sillage(X, a.y, Z, a.vx, a.vz, v > 8 ? 1.15 : .7, m); if (v > 8 && m !== 1) { if (m === 0) this.fx.brins(X, a.y, Z, a.vx, a.vz); if (R() < .6) this.fx.motte(X, a.y, Z, a.vx, a.vz); } } }
    if (V.frein > .55 && v > 2.5 && !a.saut_ && R() < dt * 26 && a.y > .12) this.fx.poussiere(a.x - S(a.cap) * .8 + (R() - .5), a.y, a.z - C(a.cap) * .8 + (R() - .5), a.vx * .6, a.vz * .6, 1);
    // l'encolure et le dos
    const w = V.w_, vi = lisse(v, 0, 3); V.courbe += (borne(w * .20, -.34, .34) - V.courbe) * Math.min(1, dt * 5); if ((V.oeilT -= dt) < 0) { V.oeilT = 1.6 + R() * 3.6; V.oeil = R() < .45 ? 0 : (R() - .5) * 1.1; } const reg = mel(V.oeil * (1 - V.brout), borne((V.e || 0) * .42 + w * .22, -.8, .8), vi); V.regard += (reg - V.regard) * Math.min(1, dt * mel(2.2, 5, vi));
    const gal = V.w.gallop * .9 + V.w.canter * .2, te = V.frein * -.42 + gal * .32 - (V.al === 'trot' ? .05 : 0) + (a.cabre > 0 ? -.25 : 0) + (V.pente > .1 ? .12 : 0) + (a.saut_ ? (a.saut_.u < .45 ? -.12 : .22) : 0); V.tete += (te - V.tete) * Math.min(1, dt * 5);
    V.calme = v > .2 || a.cabre > 0 ? 0 : V.calme + dt; const br = V.calme > (a.sansCavalier ? 3 : 9) && matiere(a.x + S(a.cap) * 2, a.z + C(a.cap) * 2) === 0 ? S(V.calme * .19) > -.45 ? 1 : 0 : 0; V.brout += borne(br - V.brout, -dt * (v > .2 ? 1.8 : .7), dt * .55);
  },
  sabotPose_(a, f, i) { const g = i < 2 ? .62 : -.66, c = i % 2 ? .13 : -.13, x = a.x + S(a.cap) * g * a.ech + C(a.cap) * c, z = a.z + C(a.cap) * g * a.ech - S(a.cap) * c; this.son.sabot(a.x, a.z, f, a.y < .1 ? 2 : surface(a.x, a.z)); this.empreinte(a, i); if (f > .5 && a.y > .12 && R() < .35) this.fx.poussiere(x, a.y, z, a.vx * .15, a.vz * .15, .45); },

  /* ---------- le saut, et se cabrer ---------- */
  // un rocher bas devant lui, et de la place derrière : où l'on retombe, ou rien
  // un rocher bas droit devant, et la place de se recevoir derrière : on ne le contourne pas, on le saute
  sautable_(a, l) {
    const s = S(a.cap), c = C(a.cap); for (let d = 1.6; d < l; d += .6) { const x = a.x + s * d, z = a.z + c * d; if (!mur(x, z)) continue; const q = this.M.rocs?.find(q => !q.ote && loin(q.x, q.z, x, z) < q.r + .9); if (!q || q.r > 1.75) return 0; const f = (q.x - a.x) * s + (q.z - a.z) * c + q.r; for (let e = f + 1.2; e < f + 5; e += .8) if (mur(a.x + s * e, a.z + c * e)) return 0; return 1; } return 0;
  },
  franchir_(a, v, force) {
    const d = v * (.56 + v * .012), s = S(a.cap), c = C(a.cap), y = hauteur(a.x, a.z); let haut = 0, prem = 0; for (let l = 1.2; l <= d + 2.2; l += .6) { const x = a.x + s * l, z = a.z + c * l; if (Math.abs(hauteur(x, z) - y) > 2.6) return null; if (!mur(x, z)) { continue; } if (l > d - .8) return null; const q = this.M.rocs?.find(q => !q.ote && loin(q.x, q.z, x, z) < q.r + .9); if (!q || q.r > 1.75) return null; haut = Math.max(haut, q.r * .75); prem ||= l; } if (!haut && !force) return null; const X = a.x + s * (d + 1), Z = a.z + c * (d + 1); if (mur(X, Z) || mur(a.x + s * d, a.z + c * d)) return null; return { d, haut, prem };
  },
  sauter_(a, V, f) { const v = a.v, d = f.d / v; a.saut_ = { u: 0, d, h: borne(f.haut + .42, .75, 1.9) }; a.v = Math.max(v, 5); this.son.jouer('souffle', a.x, a.z); this.son.sabot(a.x, a.z, 1, surface(a.x, a.z)); for (let i = 0; i < 4; i++) this.fx.poussiere(a.x - S(a.cap) + (R() - .5), a.y, a.z - C(a.cap) + (R() - .5), -a.vx * .2, -a.vz * .2, .9); },
  volSaut_(a, V, dt) {
    const J = a.saut_; if (!J) { V.sautP = Math.max(0, V.sautP - dt * 5); return; } J.u += dt / J.d; const u = Math.min(1, J.u); a.ty = J.h * 4 * u * (1 - u); V.sautP = Math.min(1, V.sautP + dt * 9); V.sautF = u < .45 ? mel(.27, .53, u / .45) : mel(.53, .76, (u - .45) / .55); if (J.u < 1) return;
    a.ty = 0; a.saut_ = null; V.ph = Math.floor(V.ph) + .62; V.choc = 1; this.son.sabot(a.x, a.z, 1, surface(a.x, a.z)); this.son.jouer('pied', a.x, a.z); this.secousse = Math.max(this.secousse, .12); for (let i = 0; i < 6; i++) this.fx.poussiere(a.x + S(a.cap) * 1.2 + (R() - .5) * 1.4, a.y, a.z + C(a.cap) * 1.2 + (R() - .5) * 1.4, a.vx * .3, a.vz * .3, 1);
  },
  cabrer_(a, V, dt) { let k = 0; if (a.cabre > 0) { a.cabre = Math.max(0, a.cabre - dt); const t = 1 - a.cabre / CABRE; k = lisse(t, 0, .28) * (1 - lisse(t, .62, 1)); } V.cabP = k * .8; V.cabT = a.cabre || 0; },

  /* ---------- le cavalier ---------- */
  // le geste en cours et l'attention ; le corps lui-même est calculé dans cavalier.js
  cavalier_(a, V, dt) {
    if (V.choc) { V.chocC = 1; V.choc = 0; } if (a.cri > 0) a.cri -= dt; if (V.gs) this.gesteSelle_(a, V, dt); if (a.coup > 0) a.coup -= dt;
    if (a.clB === 'selleCor' && a.phB < .999) a.phB = Math.min(.999, a.phB + dt / 1.7); else if (a.clB !== 'selleRepos') { a.clA = a.clB = 'selleRepos'; a.mx = 1; a.phB = 0; }
  },
  // tout ce qu'un cheval mené fait pendant un instant ; les poses partent ensuite vers la carte graphique
  vivre_(a, V, dt) { V.dt = dt; this.asseoirCheval_(a, V, dt); this.volSaut_(a, V, dt); this.cabrer_(a, V, dt); this.jambesVives_(a, V, dt); if (!a.sansCavalier) this.cavalier_(a, V, dt); a.al = V.al === 'canter' && V.w.gallop > V.w.canter ? 'gallop' : V.al; a.chB = V.ph; a.chM = 1; this.poserC_(a, V); },
  poserC_(a, V) { if (a.poC === undefined) return; const ec = a.monte ? 1.4 : a.ech, k = V.cabP; Echine.cheval(a, V, ec, a.poC);
    /* cabré : il bascule sur ses sabots de derrière, qui ne quittent pas leur place */
    if (k > .004) { const t = -k * 1.02, s = S(t), c = C(t), f = Math.min(1, k * 6), dz = (-.66 - V.hy * s - V.hz * c) * ec * f; a.pa = t; V.cx = S(a.cap) * dz; V.cz = C(a.cap) * dz; V.cy = -(V.hy * c - V.hz * s - .03) * ec * f; V.leve = 1; } else if (V.leve) { V.leve = 0; a.pa = 0; }
    if (a.poH !== undefined && Echine.so) { Echine.homme(a, Echine.so, V, a.poH); Echine.siege(a.poC); } },

  /* ---------- le héros mène son cheval ---------- */
  chevaucher_(b, a, M, dt) {
    const V = this.animer_(a); if (a.etat !== 'vif') { b.x = a.x; b.z = a.z; this.poserC_(a, V); return; } M.duel = null; a.rech = Math.max(0, (a.rech || 0) - dt);
    /* le pouce dit l'allure : un peu, il marche ; davantage, il trotte ; à fond, il galope ; l'éperon le lance au grand galop */
    let f = M.f; if (M.eperon && f < .5 && !M.tientE) M.eperon = (M.lacheE = (M.lacheE || 0) + dt) > .5 ? 0 : 1; else M.lacheE = 0; const seul = M.tientE && M.eperon && f < .14; if (seul) f = 1; /* le bouton tenu suffit : il file droit devant lui */ const k = Math.sqrt((a.monte ? 1.4 : a.ech) / ECH0); let vv = f < .14 ? 0 : f < .5 ? mel(1.5, PAS, (f - .14) / .36) : f < .9 ? mel(3.5, TROT, (f - .5) / .4) : M.eperon ? GALOP : CANTER; if (M.pasC && vv > PAS) vv = PAS; vv *= k; if (M.veutPied) { vv = 0; M.eperon = 0; } V.presse = M.eperon ? 1.55 : 1.2; /* éperonné, il bondit */
    let cv = f >= .14 && !seul ? Math.atan2(M.x, M.z) : a.cap; const e = Math.abs(angle(cv - a.cap)), g = V.gs, c_ = g?.attend > 0 && g.m; if (c_ && c_.etat !== 'mort' && e < .9 && a.v > 3) { /* l'arme levée, le cheval se range de lui-même à bonne distance de l'homme visé */ const dx = c_.x - a.x, dz = c_.z - a.z, L = Math.hypot(dx, dz); if (L > 2.6) cv = a.cap + borne(angle(Math.atan2(dx, dz) - g.co * Math.asin(Math.min(.9, 2.1 / L)) - a.cap), -.5, .5) * .75 + angle(cv - a.cap) * .25; } if (a.cabre > 0) vv = 0; const tire = M.veutPied ? .7 : f >= .14 && e > 2.3 ? 1 : 0;
    if (a.saut_ || !(a.v > 5.8 && vv > 5 && e < .5)) V.saute = 0; else if ((M.saT = (M.saT || 0) - dt) < 0) { M.saT = .06; V.saute = this.sautable_(a, Math.min(14, 3 + a.v)); const l = a.v * .22; for (let d = 1.6; d < 1.6 + l; d += .5) if (mur(a.x + S(a.cap) * d, a.z + C(a.cap) * d)) { const q = this.franchir_(a, Math.max(a.v, 6.5)); if (q) { a.v = Math.max(a.v, 6.5); this.sauter_(a, V, q); } break; } }
    this.mener_(a, V, cv, vv, dt, tire); this.ecarterChevaux_(a); this.ecarterHommes_(a); this.guider_(a, V, M, dt); this.vivre_(a, V, dt); this.pietiner_(b, a, M); if (M.veutPied && a.v < 1.1 && !a.saut_) { M.veutPied = 0; return this.descendreC_(b, a); }
    b.x = a.x; b.z = a.z; b.cap = a.cap; b.v = a.v; b.poste = [a.x, a.z]; b.melee = !!this.viserHeros(a, 9, 9); if ((M.gaT = (M.gaT || 0) - dt) < 0) { M.gaT = .25; V.garde = b.melee || this.viserHeros(a, 17, 17) ? 1 : 0; } if (!b.melee && a.pv < a.T.pv) a.pv = Math.min(a.T.pv, a.pv + a.T.pv * .02 * dt);
  },
  // deux chevaux ne se traversent pas : chacun s'écarte de l'autre, flanc contre flanc
  ecarterChevaux_(a) {
    if (a.saut_) return; const e = (a.monte ? 1.4 : a.ech) * .5, s = S(a.cap) * e, c = C(a.cap) * e; this.autour(a.x, a.z, 4, q => { if (q === a || !(q.T.cheval || q.monte) || q.pied || q.etat !== 'vif' || q.vole || q.T.corps) return; const f = (q.ech || 1.3) * .5, S_ = S(q.cap) * f, C_ = C(q.cap) * f; for (const i of [-1, 1]) for (const j of [-1, 1]) { const dx = q.x + S_ * j - a.x - s * i, dz = q.z + C_ * j - a.z - c * i, l = Math.hypot(dx, dz) || .01, r = 1.25; if (l >= r) continue; const k = (r - l) / l * .3; this.bouger(q, dx * k, dz * k); this.bouger(a, -dx * k * .35, -dz * k * .35); } });
  },
  // un cheval a un corps : un homme à pied ne reste ni dans son flanc ni sous lui. Il est repoussé du côté où il se trouve, et le cheval arrêté cède un peu aussi
  ecarterHommes_(a) {
    if (a.saut_ || a.vole) return; const s = S(a.cap), c = C(a.cap), e = a.monte ? 1 : (a.ech || 1.4) / 1.4; this.autour(a.x, a.z, 2.8, m => {
      if (m === a || m.etat !== 'vif' || m.vole || m.T.geant || m.T.corps || (m.T.cheval || m.monte) && !m.pied || m.bat?.T.cata) return; const dx = m.x - a.x, dz = m.z - a.z, av = dx * s + dz * c, la = dx * c - dz * s, p = av - borne(av, -1.0 * e, 1.25 * e), l = Math.hypot(la, p), r = .86 * e; if (l >= r) return;
      const k = Math.min((r - l) * .5, .09), g = l > .04 ? la / l : (m.i || 0) % 2 ? 1 : -1, f = l > .04 ? p / l : 0; this.bouger(m, (c * g + s * f) * k, (c * f - s * g) * k); if (a.v < 1 && m.camp !== a.camp) this.bouger(a, -(c * g + s * f) * k * .2, -(c * f - s * g) * k * .2); });
  },
  // ceux qui restent devant un cheval lancé sont renversés, même au trot ; les siens s'écartent
  pietiner_(b, a, M) {
    if (a.v < 2.8 || a.saut_) return; const doux_ = borne((a.v - 2.2) / 2.8, .15, 1), ux = S(a.cap), uz = C(a.cap); this.autour(a.x + ux * 1.3, a.z + uz * 1.3, 3.2, m => { if (m.camp === a.camp || m.etat === 'mort' || m.bat?.paix || m.bat?.cav || this.t - (m.choc || 0) < .7) return; const ex = m.x - a.x, ez = m.z - a.z, av = ex * ux + ez * uz, la = Math.abs(ex * uz - ez * ux); if (av < -.4 || av > 2.3 + (m.T.corps || 0) || la > (a.v < 5 ? .8 : 1.1) + (m.T.corps || 0)) return; m.choc = this.t; const el = Math.min(a.v, 15.5), dg = (20 + el * 4.4) * 1.9 * doux_ * doux_; if (m.T.geant) { this.blesser(m, dg * 1.3, a, ux, uz); a.v *= .5; a.cabre = 0; } else { const l = Math.sign(ex * uz - ez * ux) || 1; this.projeter(m, ux * .92 + uz * l * (.15 + R() * .5), uz * .92 - ux * l * (.15 + R() * .5), (.6 + el * .72) * doux_, { vy: (.9 + el * .09 + R() * 1.1) * (.5 + .5 * doux_) }); this.blesser(m, dg, a, ux * 3, uz * 3); a.v *= .965; this.fx.poussiere(m.x, a.y + .4, m.z, a.vx, a.vz, 1.1); this.secousse = Math.max(this.secousse, .12); M.serie = (this.t - (M.sT || -9) < 2.6 ? M.serie : 0) + 1; M.sT = this.t; } this.son.jouer('choc', m.x, m.z); });
  },
  // un coup du haut de la selle. L'épée taille, la lance frappe d'estoc, de haut en bas, comme sur la stèle de Dexiléos.
  // On lève l'arme ; si l'ennemi n'est pas encore à portée, le bras attend, le temps ralentit, et le coup part à l'instant où le cheval passe
  frapperSelle_(a, M) {
    const V = a.vie; if (!V || a.saut_ || V.gs && !(V.gs.sortie > .25)) return; if (Echine.arme(a) === 'arc') { const m = this.viserHeros(a, 46, 1) || this.viserHeros(a, 46, 2.5); V.gs = { type: 'arc', co: 1, u: 0, d: .95, entree: 0, sortie: 0, attend: 0, m, cible: [2, 1.6, 12], pen: 0, vr: 0, ro: 0, M, fait: 0 }; a.coup = .5; V.calme = 0; return; } const c = this.cibleSelle_(a), n = M.nCoup_ = (M.nCoup_ || 0) + 1, lame = V.dr ? V.dr.arme !== 'lance' : Echine.lame(a), co = c ? c.co : n % 2 ? -1 : 1; V.gs = { type: lame ? 'taille' : 'estoc', co, u: 0, d: lame ? .50 : .46, entree: 0, sortie: 0, e: c?.e || 0, attend: c ? Math.min(.95, Math.max(0, c.t)) : 0, m: c?.m, cible: [co * .9, .35, 1.5], pen: .1, vr: 0, ro: 0, M, fait: 0 }; a.coup = .5; V.calme = 0; if (R() < .5) this.son.jouer('souffle', a.x, a.z);
  },
  // qui sera à portée, de quel côté, et dans combien de temps
  cibleSelle_(a) {
    const s = S(a.cap), c = C(a.cap), v = a.v; let B = null, m0 = 1e9; this.autour(a.x + s * (2 + v * .4), a.z + c * (2 + v * .4), 5 + v * .5, m => { if (m.camp === a.camp || m.etat === 'mort' || m.bat?.paix) return; const dx = m.x - a.x, dz = m.z - a.z, av = dx * s + dz * c, la = dx * c - dz * s, r = PORTEE + (m.T.corps || 0), al = Math.abs(la); if (av < -1.2 || al > r + Math.max(0, av) * .12) return; const pr = Math.sqrt(Math.max(.2, r * r - al * al)) * .72, t = v > 1.5 ? Math.max(0, (av - pr) / v) : av > pr + 1.2 ? 9 : 0; if (t > 1.3) return; const q = t * 2 + al * .25 + Math.abs(av) * .06; if (q < m0) { m0 = q; B = { m, t: t - .20, co: la > .15 ? 1 : la < -.15 ? -1 : -1 }; } }); return B;
  },
  // le bras se lève, attend son moment, frappe et revient
  gesteSelle_(a, V, dt) {
    const G = V.gs, M = G.M, m = G.m, dr = dt / Math.max(.3, this.lent || 1); G.entree = Math.min(1, G.entree + dr * 6.5); if (G.main) { G.co = G.cible[0] > 0 ? 1 : -1; G.vr = borne(Math.atan2(G.cible[0], G.cible[2]) - .95, -1.25, 1.25); G.ro = 0; G.pen = -.03; G.yeux = Math.atan2(G.cible[0], G.cible[2]); return; } G.attend -= dt; G.tps = (G.tps || 0) + dt; M.vise = G.attend > .05 && G.attend < .5 ? 1 : 0; if (G.attend > 0 && m && m.etat !== 'mort') { const s = S(a.cap), c = C(a.cap), dx = m.x - a.x, dz = m.z - a.z, av = dx * s + dz * c, la = dx * c - dz * s; if (Math.abs(la) > .5) G.co = la > 0 ? 1 : -1; /* l'instant du contact : l'épée touche à hauteur du garrot, la lance un peu plus loin devant */ const L = G.type === 'taille' ? 1.5 : 2.9; G.attend = av < L + .3 || G.tps > 1.7 ? 0 : (av - L) / Math.max(2, a.v) - .2; } if (G.attend <= 0) { M.vise = 0; if (G.entree > .55) G.u = Math.min(1, G.u + dt / G.d); }
    if (G.u >= 1) { G.sortie = Math.min(1, G.sortie + dt / .36); if (G.sortie >= 1) { V.gs = null; return; } } const u = G.u, co = G.co, f = lisse(u, .06, .44), k = 1 - lisse(u, .6, 1) * .5; if (G.type === 'arc') { const ya = Math.atan2(G.cible[0], G.cible[2]); G.co = ya > 0 ? 1 : -1; G.vr = borne(ya - .95, -1.25, 1.25); G.ro = 0; G.pen = -.03; } else if (G.type === 'taille') { G.vr = mel(co > 0 ? -.25 : -.55, co > 0 ? .62 : .12, f); G.ro = -co * .36 * f * k; G.pen = mel(-.02, .24, f) * k; } else { G.vr = mel(-.45, co > 0 ? .55 : .30, f) * k; G.ro = -co * .30 * f * k; G.pen = mel(-.05, .30, f) * k; }
    if (m && m.etat !== 'mort') { const e = a.monte ? 1.4 : a.ech, s = S(a.cap), c = C(a.cap), dx = m.x - a.x, dz = m.z - a.z; G.cible[0] = (dx * c - dz * s) / e; G.cible[2] = (dx * s + dz * c) / e + .115; G.cible[1] = (m.y + (m.ty || 0) + (m.T.geant ? 3.2 : m.T.cheval ? 2.3 : 1.35 * (m.ech || 1)) - a.y) / e - .74; } G.yeux = Math.atan2(G.cible[0], G.cible[2]); if (!G.fait && u > (G.type === 'arc' ? .52 : .36)) { G.fait = 1; G.type === 'arc' ? this.decocher_(a, G, M) : this.toucherSelle_(a, G, M); }
  },
  // la flèche part du haut du cheval, un peu en avant de l'homme visé : il court, et le cheval aussi
  decocher_(a, G, M) {
    const s = S(a.cap), c = C(a.cap), e = a.monte ? 1.4 : a.ech, m = G.m && G.m.etat !== 'mort' ? G.m : null, gx = G.cible[0] * e, gz = G.cible[2] * e, d = Math.hypot(gx, gz) || 1, T = .2 + d / 58, x = m ? m.x + (m.vx || 0) * T : a.x + (c * gx + s * gz) / d * (G.portee || 30), z = m ? m.z + (m.vz || 0) * T : a.z + (c * gz - s * gx) / d * (G.portee || 30), l = Math.hypot(x - a.x, z - a.z) || 1, ux = (x - a.x) / l, uz = (z - a.z) / l; this.son.jouer('arc', a.x, a.z);
    this.fx.fleche([a.x + ux * .9, a.y + (a.ty || 0) + 1.98 * e, a.z + uz * .9], [x, m ? m.y + (m.ty || 0) + (m.T.geant ? 4 : m.T.cheval ? 2.2 : 1.25 * (m.ech || 1)) : hauteur(x, z) + .1, z], T, 2, () => { let n = 0; this.autour(x, z, 1.9, q => { if (q.camp === a.camp || q.etat === 'mort' || q.bat?.paix) return; n++; if (q.bat && !q.bat.cav && !q.T.geant && q === m && R() < .6) this.projeter(q, ux, uz, 3.4, { vy: 1.1 }); this.blesser(q, a.T.deg * (q === m ? 2.6 : 1), a, ux * 4, uz * 4); }); if (n) { this.son.jouer('impact', x, z); M.serie = (this.t - (M.sT || -9) < 2.6 ? M.serie : 0) + 1; M.sT = this.t; } });
  },
  // ce que l'arme rencontre : la vitesse du cheval s'ajoute au bras
  toucherSelle_(a, G, M) {
    const b = this.heros; let n = 0, fort = 0; const s = S(a.cap), c = C(a.cap), f = a.T.deg * (1.35 + a.v * .12), taille = G.type === 'taille', r = PORTEE + .35; this.son.jouer('souffle', a.x, a.z); this.autour(a.x + s * 1.1, a.z + c * 1.1, r + 1.6, q => { if (q.camp === a.camp || q.etat === 'mort' || q.bat?.paix) return; const dx = q.x - a.x, dz = q.z - a.z, av = dx * s + dz * c, la = (dx * c - dz * s) * G.co, d = Math.hypot(dx, dz) || .1, tc = q.T.corps || 0; if (q !== G.m && (taille ? av < -.9 || la < -.7 || d > r + tc : av < .2 || Math.abs(Math.atan2(la * G.co, av) - Math.atan2(G.cible[0], G.cible[2])) > .32 || d > r + 1 + tc)) return; if (q === G.m && d > r + 1.2 + tc) return; const ux = dx / d, uz = dz / d; n++; const ko = q.bat && !q.bat.cav && !q.T.geant && (q === G.m ? .45 : .25) + a.v * .05 > R(); if (ko) { fort = 1; this.projeter(q, ux * .6 + s * .6, uz * .6 + c * .6, 2.6 + a.v * .32, { vy: 1 + a.v * .07 }); } this.blesser(q, q === G.m ? f * 1.25 : f, a, ux * 4, uz * 4); const e = a.monte ? 1.4 : a.ech; this.fx.eclat(q.x - ux * .3, q.y + 1.25 * (q.ech || 1), q.z - uz * .3); if (q.T.cheval && !q.pied && R() < .3 + a.v * .03) q.cabre = Math.max(q.cabre || 0, 1.2); });
    if (n) { this.son.jouer(R() < .5 ? 'fer' : 'bouclier', a.x, a.z); this.secousse = Math.max(this.secousse, .16 + a.v * .008); M.serie = (this.t - (M.sT || -9) < 2.6 ? M.serie : 0) + n; M.sT = this.t; M.toque = (M.toque || 0) + 1; M.fort = fort && a.v > 6 ? 1 : 0; return; } let m = 1e9, k = null; for (const q of this.batis) if (q.camp !== b.camp && !q.mort) { const d = loin(q.x, q.z, a.x, a.z) - (q.r || 2); if (d < m) { m = d; k = q; } } if (k && m < 4.6) { this.frapperBati(k, a.T.deg * 1.5, a); this.fx.eclat(a.x + s * 2.4, a.y + 2, a.z + c * 2.4); this.son.jouer('impact', a.x, a.z); }
  },
  // le bouton du saut : lancé, il saute ; à l'arrêt, il se cabre
  bondir_(h = this.heros) { const a = h?.membres?.[0], V = a?.vie; if (!V || a.etat !== 'vif' || a.saut_ || a.cabre > 0) return; if (a.v > 2.6) { const q = this.franchir_(a, Math.max(a.v, 5.2), true); if (q) this.sauter_(a, V, q); return; } if (a.v < 2.6) { a.cabre = CABRE; this.son.jouer('hennir', a.x, a.z); } },

  /* ---------- mettre pied à terre, et remonter ---------- */
  // la place du cavalier debout, à l'épaule gauche de son cheval si elle est libre
  etrier_(k) { const s = S(k.cap), c = C(k.cap), d = .86 * k.ech; for (const [u, v] of [[d, .1], [-d, .1], [d, -1], [-d, -1], [0, -2.4]]) { const x = k.x + c * u + s * v, z = k.z - s * u + c * v; if (!mur(x, z)) return [x, z]; } return pointLibre(k.x, k.z); },
  selleDe_(k) { const e = k.monte ? 1.4 : k.ech; return [k.x - S(k.cap) * .1 * e, k.y + (k.ty || 0) + .79 * e, k.z - C(k.cap) * .1 * e]; },
  descendreC_(b, a) {
    const V = a.vie, M = b.main, de = this.selleDe_(a); this.rendrePoses_(a, false); const k = this.monture_ = { ...a, bat: null, sansCavalier: true, poH: undefined, coup: 0, cri: 0, v: 0, vx: 0, vz: 0, saut_: null, cabre: 0, rag: null, culb: null, vient: 0, sou: a.sou ? [...a.sou] : undefined }; V.calme = 0; V.gs = null; V.garde = 0; a.poC = undefined; a.vie = null; const [x, z] = this.etrier_(k);
    a.pied = true; a.echP = a.ech; a.echV = 1.88; a.ech = a.monte ? 1.4 : a.ech; a.monteP = a.monte; a.monte = undefined; a.tang = a.roul = a.pa = a.pr = 0; a.v = a.vx = a.vz = 0; a.coup = 0; a.capV = undefined; M.coup = M.geste = null; M.vol_ = { t: 0, d: .62, de: [...de, a.cap], vers: [x, hauteur(x, z), z, Math.atan2(k.x - x, k.z - z) + .9], e0: a.ech, e1: a.echV }; a.clA = 'selleRepos'; a.phA = .3; a.clB = 'bond'; a.phB = .42; a.mx = 0; a.mvt = 3.4; this.son.jouer('souffle', a.x, a.z);
  },
  // il revient vers l'étrier, puis d'un bond se met en selle
  monterC_(b, a) { const k = this.monture_, M = b.main; if (!k || M.vol_ || a.etat !== 'vif') return false; k.vient = 0; M.coup = M.geste = null; M.duel?.main && this.sortirHeros(M.duel); M.duel = null; M.vol_ = { t: 0, d: .64, monte: 1, de: [a.x, a.y, a.z, a.cap], vers: [...this.selleDe_(k), k.cap], e0: a.ech, e1: k.monte ? 1.4 : k.ech }; this.anim(a, 'selleRepos', .36); this.son.jouer('souffle', a.x, a.z); return true; },
  voltiger_(b, a, M, dt) {
    const J = M.vol_, k = this.monture_; J.t += dt; const u = Math.min(1, J.t / J.d), e = lisse(u), W = J.vers; if (J.monte && k) { const q = this.selleDe_(k); W[0] = q[0]; W[1] = q[1]; W[2] = q[2]; W[3] = k.cap; } a.x = mel(J.de[0], W[0], e); a.z = mel(J.de[2], W[2], e); a.y = mel(J.de[1], W[1], J.monte ? Math.min(1, e * 1.25) : e * e) + S(Math.PI * u) * (J.monte ? .5 : .28); a.cap = J.de[3] + angle(W[3] - J.de[3]) * e; a.ech = mel(J.e0, J.e1, e); a.v = 0; if (J.monte) a.phB += dt / 3; else a.phB = mel(.42, .98, u); b.x = a.x; b.z = a.z; b.cap = a.cap; b.poste = [a.x, a.z]; if (u < 1) return; M.vol_ = null;
    if (!J.monte || !k) { a.y = hauteur(a.x, a.z); this.son.jouer('pied', a.x, a.z); this.anim(a, 'repos', .2); return; }
    this.monture_ = null; a.pied = false; a.ech = a.echP; a.monte = a.monteP; a.x = k.x; a.y = k.y; a.z = k.z; a.cap = k.cap; a.v = k.v; a.vie = k.vie; a.poC = k.poC; a.al = a.alA = k.al; a.clA = a.clB = 'selleRepos'; a.phA = a.phB = 0; a.mx = 1; V0(a.vie); this.animer_(a); this.poserC_(a, a.vie); b.x = a.x; b.z = a.z;
  },
  // le joueur reprend son armée : le héros retrouve son cheval où il l'a laissé, et les images filmées reprennent la main
  rentrerSelle_(h, a) {
    if (!a) return; const k = h === this.heros && this.monture_; if (k) { if (a.pied) { a.echP ??= k.ech; a.monte = a.monteP; } this.rendrePoses_(k); this.monture_ = null; } h.main.vol_ = null; if (a.poC !== undefined || a.poH !== undefined) { this.rendrePoses_(a); a.saut_ = null; a.ty = a.pa = a.roul = 0; a.v = Math.min(a.v, 3); a.al = a.alA = 'idle'; a.chA = a.chB = 0; a.chM = 1; a.clA = a.clB = 'selleRepos'; a.mx = 1; a.coup = 0; }
  },
  // à pied, il bute contre son cheval au lieu de le traverser
  // on marche droit sur lui : on le longe, par la tête ou par la croupe
  longer_(a, M, wx, wz) {
    const k = this.monture_, w = Math.hypot(wx, wz); if (w < .3) return [wx, wz]; const sx = S(k.cap), cz = C(k.cap), u = borne((a.x - k.x) * sx + (a.z - k.z) * cz, -.8 * k.ech, .8 * k.ech), dx = a.x - k.x - sx * u, dz = a.z - k.z - cz * u, l = Math.hypot(dx, dz) || .01, nx = dx / l, nz = dz / l, r = .5 * k.ech + .5, v = wx * nx + wz * nz;
    if (l > r || v >= 0) { if (l > r + .6) M.cote_ = 0; return [wx, wz]; } const t = -wx * nz + wz * nx; if (Math.abs(t) > .3 * w || !M.cote_) M.cote_ = Math.abs(t) > .12 * w ? Math.sign(t) : Math.sign((-nz * sx + nx * cz) * (u || 1)) || 1; const e = Math.max(.62 * w, Math.abs(t)) * M.cote_; return [-nz * e, nx * e];
  },
  contreMonture_(a) { const k = this.monture_; if (!k) return; for (const d of [.55, -.55]) { const x = k.x + S(k.cap) * d * k.ech, z = k.z + C(k.cap) * d * k.ech, l = loin(a.x, a.z, x, z), r = .5 * k.ech + .35; if (l < r && l > .01) this.bouger(a, (a.x - x) / l * (r - l), (a.z - z) / l * (r - l)); } },
  siffler_(a) { const k = this.monture_; if (!k) return; k.vient = 1; k.route_ = null; k.blocT = 0; this.son.jouer('siffle', a.x, a.z); setTimeout(() => this.monture_ === k && this.son.jouer('hennir', k.x, k.z), 500); },
  // le cheval sans cavalier : il broute, regarde, et revient au galop quand on l'appelle
  monturePas_(dt) {
    const k = this.monture_; if (!k) return; const V = k.vie, a = this.heros?.membres?.[0]; if (!a || !this.heros.main) { this.rendrePoses_(k); this.monture_ = null; return; } let vv = 0, cv = k.cap; if (k.vient && !this.heros.main.vol_) {
      const d = loin(a.x, a.z, k.x, k.z); if (d < 2 || k.longe && k.longeD < .9) { k.vient = 0; k.longe = 0; } else { if (d > 85 || k.blocT > 2.5) { for (let i = 0; i < 16; i++) { const w = (this.oeilCap_ ?? a.cap + Math.PI) + (i % 2 ? -1 : 1) * i * .12, x = a.x + S(w) * 26, z = a.z + C(w) * 26; if (mur(x, z) || hauteur(x, z) < .1 || !droit(x, z, a.x, a.z)) continue; k.x = x; k.z = z; k.y = hauteur(x, z); k.cap = w + Math.PI; k.v = 9; k.route_ = null; break; } k.blocT = 0; }
        /* il vient se ranger le long de son maître, le flanc gauche vers lui : c'est de là qu'on monte */ if (!k.longe || d > 9) k.wA = Math.atan2(a.x - k.x, a.z - k.z); let tx = a.x - C(k.wA) * 1.35, tz = a.z + S(k.wA) * 1.35; if (mur(tx, tz)) { tx = a.x; tz = a.z; } k.longe = d < 14 ? 1 : 0; k.longeD = (tx - k.x) * S(k.wA) + (tz - k.z) * C(k.wA); if (!droit(k.x, k.z, tx, tz)) { if (!k.route_?.length || (k.rT = (k.rT || 0) - dt) < 0) { k.rT = 1.2; k.route_ = chemin(k.x, k.z, tx, tz, 1); } const r = k.route_; while (r.length > 1 && loin(r[0][0], r[0][1], k.x, k.z) < 2.6) r.shift(); if (r.length) [tx, tz] = r[0]; } cv = Math.atan2(tx - k.x, tz - k.z); vv = borne((k.longe ? k.longeD - .3 : d) * 1.1, 1.1, 12.5); k.blocT = k.v < .5 && d > 5 ? (k.blocT || 0) + dt : 0; } }
    this.mener_(k, V, cv, vv, dt, vv < k.v - 3 ? .6 : 0); this.vivre_(k, V, dt);
  },
};
const V0 = V => { V.brout = 0; V.calme = 0; V.gs = null; V.cav = undefined; V.film = 1; };
