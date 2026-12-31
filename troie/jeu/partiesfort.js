// Le fort est une petite cité : chaque pan de mur, chaque tour, chaque porte a sa solidité, son feu et sa suie. Rien ne brûle ni ne tombe d'un coup, et tout se répare morceau par morceau.
import * as THREE from '../lib/three.module.min.js';
import { NIVEAUX, monde } from './fort.js'; import { bloque, obstacle } from './monde.js'; import { boucher, percer, plein } from './empreintes.js';
import { chemin, longueur, majPassages, pointLibre, poserPortes, separes } from './bataille.js'; import { matBati, matDore, matPans } from './bati.js'; import { foyers, allumes } from './foyers.js';

const R = Math.random, borne = (v, a, b) => Math.max(a, Math.min(b, v)), RELEVE = .25, PROPAGE = 4.5; // RELEVE : au quart de sa hauteur, un mur barre de nouveau le passage
// ce qu'il y a à brûler : une porte est toute en bois, une tour a ses planchers, un mur n'a que ses hourds
const SORTES = { porte: { bois: 1, r: 5.6 }, donjon: { bois: .75, r: 7.5 }, tour: { bois: .7, r: 5.4 }, mur: { bois: .4, r: 6.6 } };
const NOMS = nf => ['Tour d’angle', 'Mur de façade', nf < 2 ? 'Porte du fort' : 'Grande porte', 'Mur de façade', 'Tour d’angle', 'Tour d’angle', 'Mur du fond', nf < 2 ? 'Mur du fond' : nf < 3 ? 'Porte du fond' : 'Donjon', 'Mur du fond', 'Tour d’angle', 'Mur de côté', 'Mur de côté', 'Mur de côté', 'Mur de côté'];
const sorteDe = (i, nf) => i > 9 ? 'mur' : i % 5 === 0 || i % 5 === 4 ? 'tour' : i === 2 ? 'porte' : i === 7 ? nf < 2 ? 'mur' : nf < 3 ? 'porte' : 'donjon' : 'mur';
export const etatPartie = p => p.feu > 0 ? 'feu' : p.mort ? 'breche' : p.pv < p.max * .97 || p.nu ? 'abime' : 'sain';

export const PartiesFort = {
  /* ----- les quatorze parties d'une enceinte ----- */
  pansFort(f) {
    const nf = f.nf || 1; if (f.pans?.nf === nf) return f.pans; const { w, d, z0, ch, h } = NIVEAUX[nf], L = [], N = NOMS(nf); for (const v of [d, z0]) for (const u of [-w, -w / 2, 0, w / 2, w]) L.push([u, v]); for (const s of [-1, 1]) for (const e of [-1, 1]) L.push([s * w, (d + z0) / 2 + e * (d - z0) / 5]);
    const m = f.max / (L.length * .62), P = f.pans = L.map(([u, v], i) => { const [x, z] = monde(f, u, v), sorte = sorteDe(i, nf), S = SORTES[sorte]; return { genre: 'partie', i, sorte, nom: N[i], u, v, x, z, y: f.y, r: S.r, h: sorte === 'mur' ? ch + 1 : sorte === 'porte' ? ch + 2 : h * .8, bois: S.bois, reste: 1, max: m, pv: m * borne(f.pv / f.max, .02, 1), mort: false, nu: false, perdu: 0, feu: 0, suie: 0, camp: f.camp, fort: f, mesh: f.mesh, pret: true }; });
    P.nf = nf; P.tot = m * L.length; P.vu = f.pv; P.U = { value: P.map(p => new THREE.Vector4(p.x, p.z, 0, p.r)) }; for (const p of P) p.pres = P.filter(q => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 18); return P;
  },
  panDe(f, x, z, vivant) { let b = null, m = 1e9; for (const p of this.pansFort(f)) { if (vivant && p.mort) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < m) { m = d; b = p; } } return b; },
  // la solidité du fort n'est que la somme de ses parties
  sommeFort(f) { const P = f.pans; let s = 0, plein = true; for (const p of P) { s += Math.max(0, p.pv); if (p.pv < p.max) plein = false; } f.pv = plein ? f.max : f.max * s / P.tot; P.vu = f.pv; },
  // quelque chose a changé la solidité du fort sans passer par ses parties : on la répartit
  accorderFort_(f) {
    const P = this.pansFort(f), d = (f.pv - P.vu) * P.tot / f.max; if (Math.abs(d) < .5) return; if (d > 0) return this.reparerFort(f, d); const V = P.filter(p => !p.mort); for (const p of V) p.pv = Math.max(1, p.pv + d / V.length); this.sommeFort(f);
  },
  breche(f) { return !!f.pans && f.pans.some(p => p.mort); },

  /* ----- les coups ----- */
  // la partie la plus proche du coup s'use, s'effrite, puis tombe ; les autres n'ont rien
  userPan(f, d, src) {
    const P = this.pansFort(f), g = this.gravats; g?.preparer(f); const p = this.panDe(f, src?.x ?? f.x + (R() - .5) * 40, src?.z ?? f.z + (R() - .5) * 40, true); if (!p) return; p.pv -= d; if (p.pv <= 0) this.tomberPan(f, p, src); else { const n = this.perte_(p) - p.perdu; if (n > 1 && g?.effriter(f, P.indexOf(p), n, src)) p.perdu += n; } this.sommeFort(f);
  },
  perte_(p) { return Math.floor(Math.max(0, .8 - p.pv / p.max) * 14); },
  tomberPan(f, p, src, muet) {
    const P = this.pansFort(f), i = P.indexOf(p), ici = (x, z) => this.panDe(f, x, z) === p; if (p.mort) return; const feu = p.feu, nu = p.nu; p.mort = p.nu = true; p.pv = 0; p.feu = 0; p.kv = 0; p.perdu = 99; this.gravats?.preparer(f); if (!this.gravats?.effriter(f, i, 0, null, muet)) { (P.aFaire ??= new Set()).add(p); if (!muet) this.fx.boum(p.x, f.y + 2, p.z, 40); }
    if (!muet) { this.son.jouer('chute', p.x, p.z); this.secousse = Math.max(this.secousse, .55); if (feu > .3) this.sols.push({ x: p.x, z: p.z, r: 2.4, T: 9, t: 0 }); /* le bois brûle encore dans les décombres */ if (f.camp) { this.dire('alerte', p.nom + ' : une brèche !'); this.dire('ping', [p.x, p.z]); } }
    p.occ = []; f.occ = f.occ.filter(o => { if (!ici(o[0], o[1])) return true; obstacle(...o, -1); p.occ.push(o); return false; }); if (f.mesh) p.trous = percer(f.mesh, ici); this.rondePans_(f, p);
    p.armes = nu ? p.armes || [] : []; f.armes = f.armes?.filter(a => { if (!ici(a.x, a.z)) return true; if (a.engin) { if (!muet) this.perdreServants({ armes: [a] }); this.sc.remove(a.engin); } p.armes.push(a); return false; }); const PO = (f.portes || []).filter(s => ici(s.x, s.z)); p.portes = nu ? [...p.portes || [], ...PO] : PO; for (const s of PO) { if (s.pont) this.tomberPont_(s); this.sc.remove(s.groupe); if (s.ferme) for (const o of s.seuil) obstacle(...o, -1); s.ferme = false; f.portes = f.portes.filter(q => q !== s); this.portes = this.portes.filter(q => q !== s); poserPortes(this.portes); } majPassages(p.x, p.z, 20); this.peindrePans_(f);
    if (P.every(q => q.mort)) this.detruire(f);
  },

  // on ne marche plus sur un mur tombé, ni au bord du vide : ceux qui s'y trouvaient tombent avec lui
  rondePans_(f, tombe) {
    const ro = f.ronde, M = f.pans.filter(p => p.nu), V = f.pans.filter(p => !p.nu); if (!ro) return; const d = (p, x, z) => Math.hypot(p.x - x, p.z - z), perdu = (x, z, L) => { let m = 1e9; for (const p of V) m = Math.min(m, d(p, x, z)); return L.some(p => d(p, x, z) < m + 3.2); };
    ro.P.forEach((q, j) => { q.va ??= q[5]; q[5] = M.length && perdu(q[0], q[1], M) ? 0 : q.va; if (!q[5] && tombe) ro.occ[j] = null; }); if (tombe && !this.tisFige) for (const b of this.bats) if (b.ro === ro) for (const a of [...b.membres]) if (a.sur && perdu(a.x, a.z, [tombe])) this.blesser(a, 1e5, null, a.x - f.x, a.z - f.z);
  },

  /* ----- relever, partie par partie ----- */
  // les parties à réparer, la plus pressée d'abord : ce qui brûle, puis les brèches et les portes, puis le plus abîmé
  partiesAbimees(f) { if (!f.pret || f.mort) return []; const U = p => (p.feu > 0 ? 4 : 0) + (p.mort ? 2 : 0) + (p.sorte === 'porte' ? .5 : 0) + 1 - p.pv / p.max; return this.pansFort(f).filter(p => etatPartie(p) !== 'sain').sort((a, b) => U(b) - U(a)); },
  // d points de travail sur une partie. Rend vrai quand elle est comme neuve, 'gene' si quelqu'un se tient là où le mur doit remonter
  reparerPartie(f, p, d) {
    if (!f?.pret || f.mort || !f.pans?.includes(p) || p.feu > 0 || !(d > 0)) return false; if (p.pv >= p.max && !p.nu) { p.suie = 0; return true; }
    if (p.mort) { if (p.pv + d >= p.max * RELEVE) { if (this.genePan_(f, p)) return 'gene'; this.redresserPan_(f, p); } }
    p.pv = Math.min(p.max, p.pv + d); p.suie = Math.max(0, Math.min(p.suie, 1.25 * (1 - p.pv / p.max))); const k = p.pv / p.max, neuf = k >= 1; if (!p.mort) p.perdu = Math.min(p.perdu, this.perte_(p)); if (neuf || Math.abs(k - (p.kv ?? 1)) > .06) { p.kv = k; if (this.gravats?.remettre(f) && !neuf) this.fx.boum(p.x + (R() - .5) * p.r, f.y + p.h * k * .7, p.z + (R() - .5) * p.r, 5); } if (neuf) this.finirPan_(f, p); this.sommeFort(f); return neuf;
  },
  // on répare le fort sans dire où : on commence par le plus pressé
  reparerFort(f, d) { for (const p of this.partiesAbimees(f)) { if (d <= 0) break; if (p.feu > 0) continue; const m = Math.max(1, p.max - p.pv); if (this.reparerPartie(f, p, Math.min(d, m)) !== 'gene') d -= m; } this.sommeFort(f); },
  // personne ne doit être emmuré : on attend que la place soit libre
  genePan_(f, p) { for (const u of this.bats) for (const a of u.membres) if (!a.sur && Math.abs(a.x - p.x) < 14 && Math.abs(a.z - p.z) < 14 && p.occ?.some(([x, z, r]) => Math.hypot(a.x - x, a.z - z) < r + .5)) { if (u.camp === f.camp && !u.cible && !u.route.length && !(u.ecarteT > this.t)) { u.ecarteT = this.t + 6; if (!u.civ) u.aller(...pointLibre(f.x + (p.x - f.x) * .45, f.z + (p.z - f.z) * .45), u.cap); } return true; } return false; },
  redresserPan_(f, p) { p.mort = false; for (const o of p.occ || []) { obstacle(...o, 1); f.occ.push(o); } p.occ = null; if (f.mesh && p.trous) boucher(f.mesh, p.trous); p.trous = null; f.pans.aFaire?.delete(p); majPassages(p.x, p.z, 20); },
  finirPan_(f, p) {
    if (p.mort) this.redresserPan_(f, p); p.pv = p.max; p.suie = 0; p.reste = 1; p.perdu = 0; if (p.nu) {
      p.nu = false; this.rondePans_(f); for (const a of p.armes || []) { if (a.engin) this.sc.add(a.engin); (f.armes ??= []).push(a); } for (const s of p.portes || []) { this.sc.add(s.groupe); s.ouv = 1; s.ferme = false; (f.portes ??= []).push(s); this.portes.push(s); } if (p.portes?.length) { poserPortes(this.portes); if (f.douves) this.poserPonts(f); for (const s of p.portes) majPassages(s.x, s.z, 8); } p.armes = p.portes = null; if (f.camp && !this.tisFige) this.dire('info', p.nom + ' : relevé' + (/^(Tour|Porte|Grande)/.test(p.nom) ? 'e.' : '.')); this.son.jouer('pose', p.x, p.z);
    } this.peindrePans_(f);
  },
  // tout le fort d'un coup, pour une reprise ou un ordre du jeu
  releverPans(f) { if (!f.pans) return; for (const p of f.pans) { p.feu = 0; this.finirPan_(f, p); } this.sommeFort(f); this.gravats?.remettre(f); },
  // où se tient l'habitant qui répare cette partie : dans la cour, au pied du mur
  placePartie_(f, p) {
    const l = Math.hypot(p.x - f.x, p.z - f.z) || 1, ux = (f.x - p.x) / l, uz = (f.z - p.z) / l, [cx, cz] = f.porte ? monde(f, 0, NIVEAUX[f.nf || 1].d - 7) : [f.x, f.z], libre = (x, z) => ![[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9]].some(([a, b]) => bloque(x + a, z + b) || plein(x + a, z + b));
    for (const e of [3.2, 4.6, 6, 8, 10, 12.5]) for (const s of [0, 3.5, -3.5]) { const x = p.x + ux * e - uz * s, z = p.z + uz * e + ux * s; if (!libre(x, z) || separes(x, z, cx, cz, 1)) continue; const C = chemin(cx, cz, x, z, 1), q = C.at(-1); if (q && Math.hypot(q[0] - x, q[1] - z) < 1.5 && longueur(C, cx, cz) < 60) return [x, z]; } return pointLibre(p.x + ux * 8, p.z + uz * 8);
  },
  // le chantier d'un habitant envoyé au fort : la partie qu'on lui a montrée, sinon la plus pressée où l'on manque de bras
  partieDe_(b, t, f) { const p = t.partie; if (p && p.fort === f && f.pans?.includes(p) && !(p.feu > 0) && etatPartie(p) !== 'sain' && !(p.geneT > this.t)) return p; const L = this.partiesAbimees(f).filter(q => !(q.feu > 0) && !(q.geneT > this.t)); if (!L.length) { if (!this.partiesAbimees(f).length) { for (const q of f.pans || []) if (!(q.feu > 0)) { q.pv = q.max; q.suie = 0; } this.sommeFort(f); } /* les dernières égratignures */ return null; } const n = q => this.bats.reduce((s, v) => s + (v !== b && v.tache?.partie === q ? 1 : 0), 0); const q = L.map((q, i) => [n(q) * 1.5 + i * .5 + Math.hypot(q.x - b.x, q.z - b.z) * .03, q]).sort((u, v) => u[0] - v[0])[0][1]; t.partie = q; t.place = this.placePartie_(f, q); return q; },
  travailFort_(f, O, k) { let e = 0; for (const b of O) { const p = b.tache?.partie; if (!p || p.fort !== f) continue; e = 1; if (this.reparerPartie(f, p, 38 * k / O.size) === 'gene') p.geneT = this.t + 4; } return e; },

  /* ----- le feu ----- */
  // ce qui brûle dans l'enceinte, partie par partie ; les bâtiments de la cour sont des bâtiments comme les autres
  partsEnFeu() { const L = []; for (const f of this.batis) if (f.genre === 'fort' && f.pans && !f.mort) for (const p of f.pans) if (p.feu > 0) L.push(p); return L; },
  // le feu prend là où le trait s'est planté, et nulle part ailleurs
  allumerFort_(f, q, x, z) {
    if (!f.pret || f.mort) return false; const V = this.pansFort(f).filter(p => !p.mort), p = x === undefined ? V[R() * V.length | 0] : this.panDe(f, x, z, true); if (!p || x !== undefined && Math.hypot(p.x - x, p.z - z) > p.r + 4) return false; if (p.feu > 0) { p.feu = Math.min(this.feuMax_(p), p.feu + q * .15); return true; } if (p.reste < .3 || x !== undefined && R() > .2 + .8 * p.bois) return false; p.feu = .02 + q * .3;
    if (!this.auFeu) { this.auFeu = true; this.dire('alerte', 'Au feu ! ' + p.nom + (this.equipes_().length ? ' : les pompiers y courent.' : ' : les flammes prennent.')); this.dire('ping', [p.x, p.z]); this.son.jouer('tambour'); } return true;
  },
  feuMax_(p) { return .4 + .6 * p.bois; },
  // le feu mange le bois, noircit la pierre, gagne la partie d'à côté, puis meurt faute de bois. Un mur ne tombe jamais du seul feu ; une porte, si
  brulerParties_(dt) {
    const L = this.partsEnFeu(); for (const p of L) {
      const f = p.fort; p.reste = Math.max(0, p.reste - p.feu * dt / (45 + 45 * p.bois)); p.feu = p.reste > 0 ? Math.min(Math.max(p.feu, this.feuMax_(p)), p.feu + dt * (.012 + .014 * p.feu)) : Math.max(0, p.feu - dt * .04); p.suie = Math.max(p.suie, Math.min(1, p.feu * 1.3)); f.touche = this.t; const bas = p.sorte === 'porte' ? 0 : p.max * .15; if (p.pv > bas) p.pv = Math.max(bas, p.pv - p.max * p.feu * .0065 * (.35 + .65 * p.bois) * dt); if (p.pv <= 0) { this.tomberPan(f, p); continue; }
      if (R() < dt * (7 + 20 * p.feu)) { const F = foyers(p), q = F[R() * allumes(p, F) | 0]; if (q) this.fx.incendie(q[0] + q[3] * .5, q[1], q[2] + q[4] * .5, .5 + .7 * p.feu); } if (R() < dt * .5) this.son.jouer('feu', p.x, p.z);
      p.chaud = (p.chaud || 0) - dt; if (p.chaud <= 0) { p.chaud = .5; const ro = f.ronde; if (ro && p.feu > .3) for (const b of this.bats) if (b.ro === ro) for (const a of [...b.membres]) if (a.sur && Math.hypot(a.x - p.x, a.z - p.z) < p.r) this.blesser(a, 5, null, 0, 0); }
      p.prop = (p.prop ?? PROPAGE) - dt; if (p.prop > 0) continue; p.prop = PROPAGE; if (p.feu < .45) continue; for (const q of p.pres) if (!q.mort && !(q.feu > 0) && q.reste > .5 && R() < p.feu * .13 * q.bois) q.feu = .05;
      for (const b of this.batis) if (!(b.feu > 0) && this.brulable(b) && Math.hypot(b.x - p.x, b.z - p.z) < b.r + p.r + (b.fo === f ? 2 : .5) && R() < p.feu * .13) { this.allumer(b, .08); this.dire('info', 'Le feu gagne : ' + b.nom.toLowerCase() + '.'); }
    }
    for (const f of this.batis) if (f.genre === 'fort' && f.pret && f.pans) {
      this.accorderFort_(f); if (L.some(p => p.fort === f)) this.sommeFort(f); for (const p of f.pans) if (!(p.feu > 0) && p.reste < 1) p.reste = Math.min(1, p.reste + dt / 160); for (const p of f.pans) if (p.suie > 0 && !(p.feu > 0) && p.pv >= p.max * .97) p.suie = Math.max(0, p.suie - dt / 90); // la pluie finit par laver un mur sain
      f.propT = (f.propT ?? PROPAGE) - dt; if (f.propT <= 0) { f.propT = PROPAGE; for (const b of this.garnisonDe(f)) if (b.feu > .5) for (const p of f.pans) if (!p.mort && !(p.feu > 0) && p.reste > .5 && Math.hypot(p.x - b.x, p.z - b.z) < b.r + p.r + 1 && R() < b.feu * .10 * p.bois) p.feu = .05; }
    }
    return L.filter(p => p.feu > 0);
  },
  // la suie se pose sur la partie qui a brûlé, et sur elle seule
  peindrePans_(f) { const P = f.pans; if (!P || !f.mesh) return; let s = 0; P.forEach((p, i) => { P.U.value[i].z = p.feu > 0 ? p.suie : -p.suie; s = Math.max(s, p.suie); }); if (s > .01 && !P.peint) { P.peint = true; f.mesh.material = matPans(P.U, f.orne); } else if (s <= .01 && P.peint) { P.peint = false; f.mesh.material = f.orne ? matDore : matBati; } },
  oublierPans_(f) { if (f.pans?.peint) f.mesh.material = f.orne ? matDore : matBati; f.pans = null; },
  veillerPans_(f) {
    const P = f.pans; if (!P) return; this.peindrePans_(f); if (P.aFaire?.size && this.gravats?.prets) { this.gravats.preparer(f); for (const p of P.aFaire) if (p.mort) this.gravats.effriter(f, p.i, 0, null, true); P.aFaire.clear(); this.gravats.remettre(f); } // une partie reprise : les ruines étaient déjà là
    for (const p of P) if (p.mort && p.feu > 0) p.feu = 0;
  },

  /* ----- l'ennemi : une brèche ouverte, il entre et s'en prend à ce que les murs gardaient ----- */
  // laisse-t-il ce mur pour passer par la brèche ? pas si le sien est presque à terre, ni s'il ne peut pas y aller
  delaisse_(b, f, x, z) { if (!this.breche(f)) return false; const p = this.panDe(f, x, z, true); return !p || p.pv > p.max * .35 && !separes(x, z, f.x, f.z, b.camp); },
  butinFort_(b) { const f = b.but?.genre === 'fort' ? b.but : b.but?.fo; if (!f || f.mort || !this.breche(f)) return null; const [x, z] = b.centre(); if (separes(x, z, f.x, f.z, b.camp)) return null; const G = this.garnisonDe(f).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z)); if (!G.length) { b.but = this.donjon; return null; } return G[0]; },

  /* ----- garder et envoyer l'état des parties ----- */
  photoPans(f) { const P = f.pans, r = v => Math.round(v * 100) / 100; return P && P.some(p => p.mort || p.nu || p.feu > 0 || p.suie > .01 || p.pv < p.max) ? P.map(p => p.mort || p.nu || p.feu > 0 || p.suie > .01 || p.pv < p.max ? [r(p.pv / p.max), (p.mort ? 1 : 0) + (p.nu ? 2 : 0), r(p.feu), r(p.suie), r(p.reste)] : 0) : undefined; },
  reprendrePans(f, L, muet = true) {
    if (!f.pret) return; const P = this.pansFort(f); let ch = false; P.forEach((p, i) => { const [pv, m, feu, suie, reste] = L?.[i] || [1, 0, 0, 0, 1]; if (m & 1 && !p.mort) { this.tomberPan(f, p, null, muet); ch = true; } if (!(m & 1) && p.mort) { this.redresserPan_(f, p); ch = true; } if (f.mort) return; p.feu = feu; p.reste = reste; if (!(m & 2) && p.nu) { this.finirPan_(f, p); ch = true; } if (m & 2 && !(m & 1) && !p.nu) { this.tomberPan(f, p, null, muet); this.redresserPan_(f, p); ch = true; } if (Math.abs(p.pv / p.max - pv) > .03) ch = true; p.pv = p.max * pv; p.suie = suie; if (!p.mort) { const n = this.perte_(p); if (n > p.perdu + 1 && this.gravats?.prets) { this.gravats.preparer(f); if (this.gravats.effriter(f, i, n - p.perdu, null)) p.perdu = n; } else p.perdu = Math.min(p.perdu, n); } });
    if (f.mort) return; this.sommeFort(f); this.peindrePans_(f); if (ch) this.gravats?.remettre(f);
  },
};
