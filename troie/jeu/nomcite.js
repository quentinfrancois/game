// La cité a un nom : il se grave dans le marbre d'une arche dressée devant la grande porte, et les hérauts le reprennent.
import * as THREE from '../lib/three.module.min.js';
import { Bati, matBati, MARBRE, OR, BLEU, TUILE, vase } from './bati.js';
import { hauteur, obstacle } from './monde.js';
import { majPassages } from './bataille.js';
import { NOMS } from './polis.js'; import { fanion, hisser } from './fanion.js';

const R = Math.random, S = Math.sin, C = Math.cos, L_ = 2048, H_ = 288, ROUGE = [.60, .16, .10], CLE = 'kleos-nom', $ = id => document.getElementById(id);
export const IDEES = ['Kallista', 'Eunomia', 'Argyra', 'Asteria', 'Héliopolis', 'Théra', 'Nikaia', 'Éos', 'Mélia', 'Chrysè', 'Aréthuse', 'Kydonia', 'Olympia', 'Akanthos', 'Myrina', 'Phaïstos'];
// le même nom en lettres grecques
const DUO = [['ph', 'Φ'], ['th', 'Θ'], ['kh', 'Χ'], ['ch', 'Χ'], ['ps', 'Ψ'], ['ks', 'Ξ'], ['ou', 'ΟΥ'], ['qu', 'Κ'], ['eu', 'ΕΥ'], ['au', 'ΑΥ']], UN = { a: 'Α', b: 'Β', c: 'Κ', d: 'Δ', e: 'Ε', f: 'Φ', g: 'Γ', h: '', i: 'Ι', j: 'Ι', k: 'Κ', l: 'Λ', m: 'Μ', n: 'Ν', o: 'Ο', p: 'Π', q: 'Κ', r: 'Ρ', s: 'Σ', t: 'Τ', u: 'ΟΥ', v: 'Β', w: 'ΟΥ', x: 'Ξ', y: 'Υ', z: 'Ζ' };
export function enGrec(t) { let s = t.toLowerCase().replace(/[éèê]/g, 'H_').replace(/ô/g, 'W_').normalize('NFD').replace(/[\u0300-\u036f]/g, ''), o = ''; while (s) { if (s.startsWith('H_')) { o += 'Η'; s = s.slice(2); continue; } if (s.startsWith('W_')) { o += 'Ω'; s = s.slice(2); continue; } const d = DUO.find(q => s.startsWith(q[0])); if (d) { o += d[1]; s = s.slice(2); continue; } o += UN[s[0]] ?? (s[0] === ' ' || s[0] === '-' ? ' ' : ''); s = s.slice(1); } return o; }
export const propre = t => { t = String(t || '').replace(/[^\p{L} '’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim(); return t ? t[0].toLocaleUpperCase('fr') + t.slice(1) : ''; };
export const nomGarde = () => { try { return propre(localStorage.getItem(CLE)); } catch { return ''; } };

/* l'écriture du nom : une police, ou la main du joueur. f : les polices, haut : tout en capitales, i : réduction */
export const POLICES = {
  grecque: { n: 'Grecque', f: 'Stele,Georgia,serif', haut: 1 }, alpha: { n: 'Lettres grecques', f: 'Stele,Georgia,serif', haut: 1, grec: 1 }, vase: { n: 'Vase peint', f: 'Vase,Stele,serif', haut: 1 }, rome: { n: 'Romaine', f: 'Rome,Stele,serif', haut: 1 }, onciale: { n: 'Onciale', f: 'Onciale,Stele,serif' }, gothique: { n: 'Gothique', f: 'Gothique,Stele,serif' }, plume: { n: 'À la plume', f: 'Plume,Stele,serif', g: 1.16 }, theatre: { n: 'Théâtre', f: 'Theatre,Stele,serif', haut: 1 }, main: { n: 'De ta main', f: 'Stele,Georgia,serif', haut: 1 },
};
const CLE_S = 'kleos-nom-style', relireStyle = o => { const S = { p: 'grecque', T: [] }; if (!o || typeof o !== 'object') return S; if (Object.hasOwn(POLICES, o.p)) S.p = o.p; let n = 0; if (Array.isArray(o.T)) for (const P of o.T) if (Array.isArray(P) && P.length > 2 && (n += P.length) < 12000) S.T.push(P.slice(0, P.length - P.length % 3).map(v => Math.max(-200, Math.min(2300, Math.round(+v) || 0)))); if (S.p === 'main' && !S.T.length) S.p = 'grecque'; return S; };
const lireStyle = () => { try { return relireStyle(JSON.parse(localStorage.getItem(CLE_S))); } catch { return relireStyle(null); } };
let style = lireStyle(); export const styleNom = () => style, ecrireStyle = (o, garder) => { style = relireStyle(o); if (garder) try { localStorage.setItem(CLE_S, JSON.stringify(style)); } catch { } return style; }, reprendreStyle = () => { style = lireStyle(); };
export const graphie = (nom, p) => { const K = POLICES[p] || POLICES.grecque; return K.grec ? enGrec(nom) : K.haut ? nom.toLocaleUpperCase('fr') : nom; };

/* des lettres taillées en creux et dorées à la feuille : l'ombre sur l'arête du haut, la lumière sur celle du bas */
export function inscrire(x, nom, k, S = style) {
  x.clearRect(0, 0, L_, H_); x.lineJoin = x.lineCap = 'round'; const or = (a, b) => { const g = x.createLinearGradient(0, a, 0, b); g.addColorStop(0, '#a8641a'); g.addColorStop(.45, '#f0b94e'); g.addColorStop(.62, '#ffe39a'); g.addColorStop(1, '#c4822a'); return g; };
  if (S.p === 'main') { // le trait de la main, gravé dans l'ordre où il a été écrit
    const N = S.T.reduce((n, P) => n + P.length / 3, 0); let der = 0; const passe = (dx, dy, c, l) => { let r = Math.ceil(N * k); x.strokeStyle = x.fillStyle = c; for (const P of S.T) { const n = Math.min(r, P.length / 3); if (n < 1) break; r -= n; const X = i => P[i * 3] + dx, Y = i => P[i * 3 + 1] + dy, W = i => P[i * 3 + 2] + l; der = P[(n - 1) * 3]; if (n < 2) { x.beginPath(); x.arc(X(0), Y(0), W(0) / 2, 0, 7); x.fill(); continue; } for (let i = 1; i < n; i++) { const a = i > 1 ? [(X(i - 2) + X(i - 1)) / 2, (Y(i - 2) + Y(i - 1)) / 2] : [X(0), Y(0)], b = i === n - 1 ? [X(i), Y(i)] : [(X(i - 1) + X(i)) / 2, (Y(i - 1) + Y(i)) / 2]; x.lineWidth = (W(i - 1) + W(i)) / 2; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(X(i - 1), Y(i - 1), ...b); x.stroke(); } } };
    passe(1, 6, 'rgba(255,250,235,.95)', 0); passe(0, -1, 'rgb(84,40,14)', 9); passe(-1, -4, 'rgb(50,24,8)', 2); passe(0, 0, or(40, 250), 0); return [der - L_ / 2, 120];
  }
  const K = POLICES[S.p] || POLICES.grecque, T = graphie(nom, S.p); let s = 232 * (K.g || 1); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.letterSpacing = K.haut ? '14px' : '4px'; let m; do { x.font = `${s}px ${K.f}`; s -= 4; m = x.measureText(T); } while ((m.width > L_ - 90 || m.actualBoundingBoxAscent + m.actualBoundingBoxDescent > H_ - 26) && s > 60);
  const n = Math.ceil(T.length * k), V = T.slice(0, n), X = (L_ - m.width) / 2 + 7, Y = S.p === 'grecque' || S.p === 'alpha' ? H_ / 2 + s * .36 : H_ / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  x.fillStyle = 'rgba(255,250,235,.95)'; x.fillText(V, X + 1, Y + 6); x.lineWidth = 9; x.strokeStyle = 'rgba(70,30,10,.9)'; x.strokeText(V, X, Y - 1); x.fillStyle = 'rgba(40,18,6,.95)'; x.fillText(V, X - 1, Y - 5); x.fillStyle = or(Y - s * .8, Y); x.fillText(V, X, Y); return [X + x.measureText(V).width - L_ / 2, s];
}
const LW = 13.2, LH = LW * H_ / L_;
function corps() { // quatre colonnes cannelées, un linteau, un fronton bas, deux vases d'or
  const B = new Bati(); B.boite(0, -2.4, 0, 15.6, 2.55, 3.4, MARBRE, 3); B.petit?.(true); B.petit?.(false);
  for (const s of [-1, 1]) { B.boite(s * 5.55, .12, 0, 3.9, .34, 2.5, MARBRE, 3).boite(s * 5.55, .44, 0, 3.6, .26, 2.2, MARBRE, 3); for (const x of [4.55, 6.55]) { B.fut(s * x, .70, 0, .66, .58, .22, MARBRE, 3, 20); for (let i = 0; i < 2; i++) B.fut(s * x, .92 + i * 2.75, 0, .54 - i * .045, .495 - i * .045, 2.75, MARBRE, 3, 18, true, true); B.fut(s * x, 6.42, 0, .44, .74, .34, MARBRE, 3, 20).boite(s * x, 6.76, 0, 1.56, .26, 1.56, MARBRE, 3); } }
  B.boite(0, 7.02, 0, 15.0, 2.0, 1.5, MARBRE, 3).boite(0, 6.98, 0, 15.14, .16, 1.64, OR, 3).boite(0, 9.02, 0, 15.3, .34, 1.8, BLEU, 3); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) B.boite(-7 + i, 9.07, s * .92, .34, .24, .05, i % 2 ? ROUGE : OR, 3);
  B.boite(0, 9.36, 0, 16.0, .26, 2.3, MARBRE, 3).toit(0, 9.62, 0, 15.4, 2.1, 1.7, TUILE, .30, MARBRE); for (const s of [-1, 1]) B.repere(0, 10.32, s * .88, 0, Math.PI / 2 * s).fut(0, 0, 0, .62, .62, .10, OR, 3, 22).fin().repere(0, 10.32, s * .95, 0, Math.PI / 2 * s).fut(0, 0, 0, .44, .30, .10, OR, 3, 22).fin();
  B.fut(0, 11.75, 0, .20, .30, .3, OR, 3, 10).fut(0, 12.05, 0, .30, .04, 1.0, OR, 3, 10); for (const s of [-1, 1]) { B.fut(s * 7.9, 9.5, 0, .14, .22, .24, OR, 3, 8).fut(s * 7.9, 9.74, 0, .22, .03, .7, OR, 3, 8); B.fut(s * 9.0, -1.6, 1.0, .85, .70, 2.9, MARBRE, 3, 16).fut(s * 9.0, 1.3, 1.0, .70, .86, .22, MARBRE, 3, 16); vase(B, s * 9.0, 1.52, 1.0, 1.9, OR); } return B.geo();
}

export const NomCite = {
  get cite_() { return this.nomC || 'ta cité'; },
  // la porte qui regarde l'ennemi
  grandePorte() { const d = this.donjon; if (!d) return null; const s = this.grec ? -1 : 1; let m = 1e9, r = null; for (const b of this.batis) { if (b.genre !== 'porte' || !b.camp || !b.pret || b.mort) continue; const x = b.x - d.x, z = (b.z - d.z) * s, l = Math.hypot(x, z); if (l > 170) continue; const v = Math.abs(x) + (z < 0 ? 300 : 0) + l * .1; if (v < m) { m = v; r = b; } } return r; },
  nommable() { return !this.demo && !this.nomC && !this.campe && this.donjon?.pret !== false && !!this.grandePorte(); },
  veillerNom(dt) { if (this.arche_) this.majArche(dt); if ((this.nomT = (this.nomT ?? 24) - dt) > 0) return; this.nomT = 2; if (false && !this.nomDit && !this.syn && this.nommable() && !this.cine && !this.epreuve && !this.fin) { this.nomDit = true; this.dire('baptiser'); } },
  // le fanion choisi au palais : il habille aussitôt drapeaux, boucliers et capes
  leverFanion(F) { hisser(F, true); this.fanV = (this.fanV || 0) + 1; this.dire('fanion'); },
  nommer(nom, vite) {
    nom = propre(nom); if (!nom) return false; if (!vite && fanion.motif === 'lettre') { hisser({ ...fanion, l: enGrec(nom)[0] || 'Κ' }, true); this.fanV = (this.fanV || 0) + 1; } const neuf = !this.arche; this.nomC = nom; if (this.cites?.[0]) { this.cites[0].nom = nom; this.cites[0].conte ||= NOMS[0][1]; } if (!vite) try { localStorage.setItem(CLE, nom); } catch { } const ok = this.dresserArche(vite); if (!vite) { this.dire('nomme', [nom, ok && this.arche, neuf]); this.gloire = Math.min(100, this.gloire + (neuf ? 20 : 0)); } return true;
  },
  dresserArche(vite) {
    let A = this.arche; const nom = this.nomC; if (!A) {
      const p = this.grandePorte(); if (!p) return false; const d = this.donjon; const r0 = p.mesh?.rotation.y ?? (p.ry || 0) + Math.PI / 2; let ux = S(r0), uz = C(r0); const l = Math.hypot(p.x - d.x, p.z - d.z) || 1; if (ux * (p.x - d.x) + uz * (p.z - d.z) < 0) { ux = -ux; uz = -uz; }
      const x = p.x + ux * 14, z = p.z + uz * 14, ry = Math.atan2(ux, uz), c = C(ry), s = S(ry); for (const a of [...this.M.arbres]) { const u = (a.x - x) * c - (a.z - z) * s, v = (a.x - x) * s + (a.z - z) * c; if (Math.abs(u) < 14 && v > -12 && v < 17) this.abattre(a, true); }
      let y = -9; for (const u of [-7, 0, 7]) y = Math.max(y, hauteur(x + c * u, z - s * u)); y = Math.max(.2, y); const g = new THREE.Group(), m = new THREE.Mesh(corps(), matBati), q = document.createElement('canvas'); q.width = L_; q.height = H_; const X = q.getContext('2d'), T = new THREE.CanvasTexture(q); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 8; const M = new THREE.MeshStandardMaterial({ map: T, transparent: true, metalness: .35, roughness: .36, emissiveMap: T, emissive: 0xffffff, emissiveIntensity: .16, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), G = new THREE.PlaneGeometry(LW, LH); m.castShadow = m.receiveShadow = true; g.add(m); for (const s of [0, 1]) { const f = new THREE.Mesh(G, M); f.position.set(0, 8.04, s ? -.768 : .768); f.rotation.y = s * Math.PI; f.renderOrder = 1; g.add(f); } g.position.set(x, y, z); g.rotation.y = ry; g.userData.mobile = true; this.sc.add(g);
      for (const u of [-9, -6.55, -4.55, 4.55, 6.55, 9]) obstacle(x + c * u, z - s * u, Math.abs(u) > 8 ? .9 : .7, 1); majPassages(x, z, 12); A = this.arche = { x, z, y, ry, g, X, T, r: 9, h: 12 };
    }
    const poser = k => { A.fin = inscrire(A.X, nom, k); A.T.needsUpdate = true; }; A.poser = poser; poser(vite ? 1 : 0); document.fonts?.load(`80px ${POLICES[style.p].f}`, nom).then(() => { if (this.nomC === nom) poser(A.k ?? (vite ? 1 : 0)); }).catch(() => { }); if (vite) { A.k = 1; this.arche_ = null; A.g.position.y = A.y; } else { A.k = 0; this.arche_ = { t: 0, monte: !A.levee, n: 0 }; if (!A.levee) A.g.position.y = A.y - 13; } A.levee = true; return true;
  },
  // l'arche sort de terre dans la poussière, puis le ciseau taille le nom, lettre après lettre
  majArche(dt) {
    const A = this.arche, q = this.arche_, T0 = q.monte ? 3.4 : .8; q.t += dt; const c = C(A.ry), s = S(A.ry); if (q.monte && q.t < 3.4) { const k = Math.min(1, q.t / 3), e = 1 - Math.pow(1 - k, 2.4); A.g.position.y = A.y - 13 * (1 - e) + (k < 1 ? (R() - .5) * .05 : 0); this.secousse = Math.max(this.secousse, .12 * (1 - k)); if (R() < dt * 40) { const u = (R() - .5) * 18, v = (R() - .5) * 3; this.fx.poussiere(A.x + c * u + s * v, A.y, A.z - s * u + c * v, 0, 0, 1.4); } if ((q.son = (q.son || 0) - dt) < 0) { q.son = .55; this.son.jouer(k < .8 ? 'pierre' : 'pose', A.x, A.z); } return; }
    if (q.monte && !q.pose) { q.pose = 1; A.g.position.y = A.y; this.son.jouer('chute', A.x, A.z); }
    const N = this.nomC.length, k = Math.min(1, (q.t - T0) / (N * .24)), n = Math.ceil(k * N); if (n > q.n) { q.n = n; A.k = n / N; A.poser(A.k); this.son.jouer('pierre', A.x, A.z); this.son.lyre?.(n % 5, .5); const u = A.fin[0] / L_ * LW; for (const f of [1, -1]) for (let i = 0; i < 4; i++) this.fx.eclat(A.x + c * u * f + s * .9 * f, A.y + 8 + (R() - .5), A.z - s * u * f + c * .9 * f); }
    if (k >= 1 && q.t > T0 + N * .24 + .35) { this.arche_ = null; A.k = 1; this.fx.etoiles?.lancer(A.x, A.y + 1, A.z, 8, 11, 1.3); this.fx.onde(A.x, A.z, 26, [1, .82, .4], 1.6); this.son.jouer('hourra', A.x, A.z); this.son.jouer('pret'); for (let i = 0; i < 5; i++) this.son.lyre?.(i, .8, i * .09); }
  },
};

/* ---------- l'invitation et la dalle où l'on écrit ---------- */
export const Baptiser = {
  evtNom(k, o) {
    if (k === 'fanion') { const n = this.jeu.nomC, D = this.jeu.drapeauPalais; this.son.jouer('hourra'); this.son.jouer('pret'); this.message(n ? `Le fanion de ${n} est hissé !` : 'Ton fanion est hissé !', 'or'); if (D && !this.inc_) this.viser(D.x, D.z, 40); return true; }
    if (k === 'baptiser') { this.inviter(); return true; }
    if (k === 'nomme') { this.fermerInvite(); const [nom, A, neuf] = o; if (A && !this.inc_) { this.lacher(); const c = this.cam; this.viser(A.x, A.z, this.W < this.H ? 52 : 40); c.lent = 5; const a0 = A.ry + .32; c.ta = Math.atan2(S(a0), C(a0)); clearTimeout(this.nomR); this.nomR = setTimeout(() => { if (this.jeu.arche === A) { c.lent = 3; c.ta = 0; c.td = 52; } }, 9000); } this.message(neuf ? `Que l’on dise partout son nom : ${nom} !` : `La cité s’appelle désormais ${nom}.`, 'or'); return true; } return false;
  },
  inviter(t = 'Baptise ta cité', s = 'Elle a son palais et sa porte. Il lui manque un nom.', f = () => this.ouvrirNom(), dit = 'Tu pourras la nommer depuis le palais.') { let E = $('invite'); if (!E) { E = document.createElement('div'); E.id = 'invite'; E.className = 'hud'; E.innerHTML = '<button class="oui"><b></b><span></span></button><button class="non" aria-label="Plus tard">✕</button>'; document.body.append(E); } E.querySelector('b').textContent = t; E.querySelector('span').textContent = s; E.firstChild.onclick = () => { this.fermerInvite(); f(); }; E.lastChild.onclick = () => { this.fermerInvite(); this.message(dit); }; E.hidden = false; document.body.classList.add('invite'); this.son.jouer('pret'); },
  fermerInvite() { const E = $('invite'); if (E) E.hidden = true; document.body.classList.remove('invite'); },
  ouvrirNom() {
    const j = this.jeu; if (j.tisFige) return this.message('Le nom de la cité est choisi par celui qui a créé la partie.'); if (j.campe || !j.grandePorte() && !j.arche) return this.message(j.campe ? 'Élève d’abord le palais.' : 'Il faut une porte dans ton enceinte : le nom sera gravé devant elle.'); this.fermerMenu(); this.annulerGeste?.(); this.lacher(); this.fermerInvite(); let E = $('nommer');
    if (!E) {
      E = document.createElement('div'); E.id = 'nommer'; E.innerHTML = `<div class="dalle"><input type="text" maxlength="16" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="words" enterkeyhint="done" aria-label="Nom de la cité" placeholder="Écris son nom"><canvas width="${L_}" height="${H_}"></canvas><output></output><span class="plumeN" hidden><button data-n="defaire">Défaire</button><button data-n="effacer">Effacer</button></span></div><div class="idees"></div><div class="polices" role="group" aria-label="Écriture du nom">${Object.entries(POLICES).map(([k, q]) => `<button data-p="${k}"><b style="font-family:${q.f}"></b><small>${q.n}</small></button>`).join('')}</div><div class="fin"><button class="non">Plus tard</button><button class="oui">Graver</button></div>`; document.body.append(E); const I = E.querySelector('input'), D = E.querySelector('canvas'), maj = () => this.majNom_();
      I.oninput = () => { maj(); if (this.nomL !== I.value.length) { if (I.value.length > (this.nomL || 0)) this.son.jouer('pierre'); this.nomL = I.value.length; } }; I.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { I.blur(); } }; I.onkeyup = e => e.stopPropagation();
      E.querySelector('.idees').onclick = e => { const b = e.target.closest('button'); if (!b) return; I.value = b.textContent; this.son.jouer('touche'); maj(); }; E.querySelector('.non').onclick = () => this.fermerNom(); E.querySelector('.oui').onclick = () => { const n = propre(I.value); if (!n) return; I.blur(); this.fermerNom(); ecrireStyle(this.styN, true); this.jeu.fanV = (this.jeu.fanV || 0) + 1; this.jeu.nommer(n); };
      E.querySelector('.polices').onclick = e => { const b = e.target.closest('button'); if (!b) return; I.blur(); this.styN.p = b.dataset.p; this.son.jouer('touche'); maj(); }; E.querySelector('.plumeN').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.n === 'defaire') this.styN.T.pop(); else this.styN.T = []; this.son.jouer('touche'); maj(); };
      // « De ta main » : on écrit sur le marbre, au Pencil ou au doigt
      let id = null, P = null, plume = false; const pt = e => { const r = D.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * L_, y = (e.clientY - r.top) / r.height * H_, n = P.length, w = 20 * (e.pointerType === 'pen' ? .45 + 1.3 * (e.pressure || .4) : 1); if (!n) return P.push(x, y, w); const [a, b, c] = P.slice(-3), u = a + (x - a) * .6, v = b + (y - b) * .6; if (Math.hypot(u - a, v - b) > 4) P.push(u, v, c + (w - c) * .3); };
      D.onpointerdown = e => { if (this.styN.p !== 'main') return I.focus(); if (P) return; e.preventDefault(); I.blur(); if (e.pointerType === 'pen') plume = true; else if (plume && e.pointerType === 'touch') return; try { D.setPointerCapture(e.pointerId); } catch { } id = e.pointerId; P = []; this.styN.T.push(P); pt(e); this.graverN(); }; D.onpointermove = e => { if (!P || e.pointerId !== id) return; const L = e.getCoalescedEvents?.() || []; for (const v of L.length ? L : [e]) pt(v); this.graverN(); }; D.onpointerup = D.onpointercancel = e => { if (e.pointerId !== id) return; P = id = null; maj(); };
    }
    const I = E.querySelector('input'), L = [...IDEES]; this.styN = { p: style.p, T: style.T.map(P => P.slice()) }; I.value = j.nomC || nomGarde(); this.nomL = I.value.length; E.querySelector('.idees').innerHTML = Array.from({ length: this.H < 500 ? 4 : 6 }, () => `<button>${L.splice(R() * L.length | 0, 1)[0]}</button>`).join(''); E.hidden = false; this.majNom_(); j.lent = .06; this.nom_ = true; document.body.classList.add('nomme'); this.son.jouer('pret');
    for (const k in POLICES) document.fonts?.load(`80px ${POLICES[k].f}`, 'Aé').then(() => { if (this.nom_ && this.styN.p === k) this.graverN(); }).catch(() => { });
  },
  graverN() { cancelAnimationFrame(this.grN); this.grN = requestAnimationFrame(() => { const E = $('nommer'), x = E.querySelector('canvas').getContext('2d'), n = propre(E.querySelector('input').value), S = this.styN; inscrire(x, n || 'Kallista', 1, S); if (S.p === 'main' ? S.T.length : n) return; if (S.p === 'main') inscrire(x, n || 'Kallista', 1, { p: 'grecque', T: [] }); x.globalCompositeOperation = 'destination-in'; x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, 0, L_, H_); x.globalCompositeOperation = 'source-over'; }); },
  majNom_() {
    const E = $('nommer'), n = propre(E.querySelector('input').value), S = this.styN, m = S.p === 'main', vide = m && !S.T.length; E.querySelector('.oui').disabled = !n || vide; E.querySelector('output').textContent = vide ? 'Écris-le ici, au Pencil ou au doigt' : m || S.p === 'alpha' ? n : enGrec(n) || 'ΠΟΛΙΣ'; E.querySelector('.plumeN').hidden = !m || vide; E.classList.toggle('main', m);
    for (const b of E.querySelectorAll('.polices button')) { const k = b.dataset.p; b.setAttribute('aria-pressed', k === S.p); b.firstChild.textContent = k === 'main' ? '✎' : graphie(n || 'Kallista', k); } this.graverN();
  },
  fermerNom() { const E = $('nommer'); if (!E || !this.nom_) return; E.hidden = true; this.nom_ = false; this.jeu.lent = 1; document.body.classList.remove('nomme'); scrollTo?.(0, 0); },
};
