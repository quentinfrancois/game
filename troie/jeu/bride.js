// Calmer une créature : trois boucles d'or tracées autour d'elle, au doigt ou au Pencil, pendant qu'elle se débat.
import { CREATURES } from './creatures.js';
import { hauteur } from './monde.js'; import { TRAITS, SEUIL } from './divin.js';
const $ = id => document.getElementById(id), TAU = Math.PI * 2, BOUCLES = 3;
const FIL = { pegase: 'Passe-lui la bride d’or : trace trois boucles autour de lui.', lion: 'Calme-le : trace trois boucles autour de lui, sans le lâcher.', cerbere: 'Une boucle par tête : trace trois tours autour de lui.', minotaure: 'Enroule le fil d’Ariane : trace trois tours autour de lui.' };

export const Bride = {
  // appelé à chaque image : la bride s'ouvre dès que le héros est assez près
  majBride(dt) {
    const j = this.jeu, b = !this.epreuve && !j.fin && !j.cine && j.aCalmer?.(), B = this.bride_; if (!b && !B) return; if (b && !B) { if (b.laisse > j.t) return; return this.ouvrirBride(b); }
    if (!b || b !== B.b) return this.fermerBride(); B.t += dt; const a = b.membres[0], c = this.cam; c.tx += (a.x - c.tx) * Math.min(1, dt * 3); c.tz += (a.z - c.tz) * Math.min(1, dt * 3); if (B.t < 1.2) c.td += (B.d - c.td) * Math.min(1, dt * 4);
    const h = a.ech * (b.type === 'pegase' ? 1.4 : b.type === 'minotaure' ? 1.0 : .55), e = this.ecran(a.x, a.y + a.ty + h, a.z), f = this.ecran(a.x, a.y + a.ty, a.z); if (e) { B.x = e[0]; B.y = e[1]; B.r = Math.max(46, Math.min(Math.min(this.W, this.H) * .30, f ? Math.abs(f[1] - e[1]) * 1.75 : 90)); }
    if (!B.doigt) B.tour *= 1 - Math.min(1, dt * .35); this.peindreBride(B, dt);
  },
  ouvrirBride(b) {
    const K = CREATURES[b.type]; this.fermerMenu(); this.annulerGeste?.(); this.lacher(); let cv = $('bride'); if (!cv) { cv = document.createElement('div'); cv.id = 'bride'; cv.innerHTML = '<canvas></canvas><p></p><button aria-label="Renoncer">Renoncer</button>'; document.body.append(cv); }
    const q = cv.firstChild, d = Math.min(2, devicePixelRatio || 1); q.width = innerWidth * d; q.height = (innerHeight + (window.BAS || 0)) * d; q.style.width = '100%'; q.style.height = '100%'; cv.hidden = false; cv.children[1].textContent = FIL[b.type]; document.body.classList.add('bride');
    const B = this.bride_ = { b, cv, x: this.W / 2, y: this.H / 2, r: 90, tour: 0, faits: 0, fil: [], t: 0, d: this.W < this.H ? 25 : 21, g: q.getContext('2d'), dpr: d, zoom: q.clientWidth / this.W || 1, eclats: [] }; this.jeu.lent = .55; this.son.jouer('pret');
    const pt = e => { const k = q.getBoundingClientRect(); return [(e.clientX - k.left) * this.W / k.width, (e.clientY - k.top) * this.H / k.height]; };
    q.onpointerdown = e => { e.preventDefault(); q.setPointerCapture?.(e.pointerId); B.doigt = e.pointerId; const [x, y] = pt(e); B.a = Math.atan2(y - B.y, x - B.x); B.px = x; B.py = y; B.fil = [[x, y, 0]]; };
    q.onpointermove = e => { if (B.doigt !== e.pointerId) return; for (const v of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) this.tournerBride(...pt(v)); };
    q.onpointerup = q.onpointercancel = e => { if (B.doigt === e.pointerId) B.doigt = null; }; cv.lastChild.onclick = () => { b.laisse = this.jeu.t + 6; this.fermerBride(); };
  },
  tournerBride(x, y) {
    const B = this.bride_; if (!B) return; const r = Math.hypot(x - B.x, y - B.y), a = Math.atan2(y - B.y, x - B.x); let d = a - B.a; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; B.a = a; B.fil.push([x, y, 0]); if (B.fil.length > 90) B.fil.shift();
    if (r > B.r * .38 && r < B.r * 3.1 && Math.abs(d) < 1.2) { if (Math.sign(d) !== Math.sign(B.tour) && Math.abs(B.tour) > .5) B.tour += d * 1.6; else B.tour += d; } B.px = x; B.py = y; if (Math.abs(B.tour) >= TAU) this.boucler(B);
  },
  boucler(B) {
    B.tour = 0; B.faits++; navigator.vibrate?.(25); this.son.lyre?.(B.faits, 1); this.son.lyre?.(B.faits + 2, .7, .10); for (let i = 0; i < 26; i++) { const t = i / 26 * TAU; B.eclats.push([B.x + Math.cos(t) * B.r, B.y + Math.sin(t) * B.r * .8, Math.cos(t) * 120, Math.sin(t) * 100 - 40, .7 + Math.random() * .4]); }
    const j = this.jeu, n = B.b.crea; if (B.faits >= BOUCLES) { for (let i = 0; i < 5; i++) this.son.lyre?.(i, .9, i * .09); this.fermerBride(); return j.apprivoiser_(n); } j.regimber(B.b); this.jeu.crier(B.b, B.b.membres[0], .8);
  },
  fermerBride() { const B = this.bride_; if (!B) return; this.bride_ = null; B.cv.hidden = true; this.jeu.lent = 1; document.body.classList.remove('bride'); },
  peindreBride(B, dt) {
    const g = B.g, d = B.dpr * B.cv.firstChild.clientWidth / this.W; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.scale(d, d); g.lineCap = g.lineJoin = 'round'; const { x, y, r } = B, reste = Math.min(1, B.b.faible / 14), s = Math.sign(B.tour) || 1, pr = Math.min(1, Math.abs(B.tour) / TAU);
    // un voile, pour ne voir qu'elle
    { const v = g.createRadialGradient(x, y, r * 1.5, x, y, r * 4.5); v.addColorStop(0, 'rgba(20,8,4,0)'); v.addColorStop(1, 'rgba(20,8,4,.50)'); g.fillStyle = v; g.fillRect(0, 0, this.W, this.H); }
    g.save(); g.translate(x, y); g.scale(1, .82); g.setLineDash([3, 11]); g.lineWidth = 2; g.strokeStyle = `rgba(255,232,180,${.35 + .35 * Math.sin(B.t * 5) ** 2})`; g.beginPath(); g.arc(0, 0, r * 1.18, 0, TAU); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < B.faits; i++) { const e = r * (.92 - i * .14); g.shadowColor = 'rgba(255,190,80,.9)'; g.shadowBlur = 14; g.lineWidth = 5; g.strokeStyle = '#f3c25c'; g.beginPath(); g.ellipse(0, r * .18 * i - r * .1, e, e * .34, .10 * (i ? -1 : 1), 0, TAU); g.stroke(); g.lineWidth = 1.6; g.strokeStyle = '#fff3cf'; g.stroke(); }
    if (pr > .02) { g.shadowColor = 'rgba(255,190,80,.9)'; g.shadowBlur = 16; g.lineWidth = 6; g.strokeStyle = '#ffd77a'; g.beginPath(); g.arc(0, 0, r * 1.18, (B.a0 ?? -Math.PI / 2), (B.a0 ?? -Math.PI / 2) + s * pr * TAU, s < 0); g.stroke(); } g.restore();
    // le fil d'or suit le doigt et s'efface derrière lui
    B.fil = B.fil.filter(q => (q[2] += dt) < .55); g.shadowColor = 'rgba(255,200,90,.95)'; g.shadowBlur = 12; for (let i = 1; i < B.fil.length; i++) { const p = B.fil[i - 1], q = B.fil[i], k = 1 - q[2] / .55; g.lineWidth = 1 + 7 * k; g.strokeStyle = `rgba(255,${214 + 30 * k | 0},${130 + 90 * k | 0},${k})`; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
    B.eclats = B.eclats.filter(q => { q[4] -= dt; q[0] += q[2] * dt; q[1] += q[3] * dt; q[3] += 160 * dt; if (q[4] <= 0) return false; g.fillStyle = `rgba(255,226,150,${Math.min(1, q[4] * 2)})`; g.beginPath(); g.arc(q[0], q[1], 2.4, 0, TAU); g.fill(); return true; }); g.shadowBlur = 0;
    // trois perles pour les boucles, et le souffle qui lui reste
    for (let i = 0; i < BOUCLES; i++) { const X = x + (i - 1) * 24, Y = y + r * 1.18; g.beginPath(); g.arc(X, Y, 7, 0, TAU); g.fillStyle = i < B.faits ? '#f3c25c' : 'rgba(30,14,8,.65)'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = '#f0d59a'; g.stroke(); } g.lineWidth = 3; g.strokeStyle = 'rgba(30,14,8,.55)'; g.beginPath(); g.moveTo(x - 40, y + r * 1.18 + 17); g.lineTo(x + 40, y + r * 1.18 + 17); g.stroke(); g.strokeStyle = reste < .3 ? '#e2553a' : '#f0d59a'; g.beginPath(); g.moveTo(x - 40, y + r * 1.18 + 17); g.lineTo(x - 40 + 80 * reste, y + r * 1.18 + 17); g.stroke();
  },

  /* ----- ce que le jeu raconte ----- */
  evtCreature([n, quoi]) {
    const j = this.jeu, c = j.creatures?.[n], K = c && CREATURES[c.k]; if (!K) return; const pres = !!j.aCalmer?.(), il = K.nom;
    const carte = (nom, titre, dit, act) => { this.carteLieu({ q: c.k, nom, titre, dit, act }); };
    if (quoi === 'trace') { this.pings.push({ p: [c.x, c.z], t: 0 }); this.son.jouer('pret'); this.carteLieu({ q: c.k, petit: 'Créature découverte', nom: il, titre: K.titre, dit: K.dit + ' ' + K.indice, act: [['bete' + n, 'Voir', 1]] }); clearTimeout(this.lieuT); this.lieuT = setTimeout(() => this.fermerLieu(), 16000); }
    else if (quoi === 'faible') this.message(pres ? `${il} chancelle : passe-lui la bride !` : `${il} chancelle ! Vite, amène ton héros auprès de lui.`, 'or');
    else if (quoi === 'seul') this.message('Pégase te regarde venir. Reste seul, et tends la bride.', 'or');
    else if (quoi === 'fuit') this.message('Pégase s’envole ! Il craint les armées : envoie ton héros seul.', 'or');
    else if (quoi === 'reprise') this.message(`${il} a repris son souffle.`, 'rouge');
    else if (quoi === 'amie') { this.cleBetes = ''; carte(il + ' te suit', 'Une créature de légende rejoint ta cité', `${K.gain} Son portrait, en bas à gauche, te donne la main sur ce pouvoir. Il grandira au combat.`, [['bete' + n, 'Voir', 1]]); clearTimeout(this.lieuT); this.lieuT = setTimeout(() => this.fermerLieu(), 15000); }
    else if (quoi === 'grandit') this.message(`${il} a grandi : plus de force et un cuir plus dur !`, 'or');
    else if (quoi === 'perdue') { this.cleBetes = ''; this.message(`${il} est à bout de forces et regagne son repaire. Tu pourras l’apprivoiser de nouveau.`, 'rouge'); }
    else if (quoi === 'monte') this.message(`${j.heros.T.nom} chevauche Pégase : il vole par-dessus les murs, les fleuves et les montagnes.`, 'or');
  },
  voirBete(n) { const c = this.jeu.creatures[n], b = c.monte ? this.jeu.heros : c.b, a = b?.membres?.[0]; this.lacher(); this.viser(a ? a.x : c.x, a ? a.z : c.z, 26); if (a && b.camp) this.choisir([b]); },
  /* ----- les portraits des créatures amies ----- */
  majBetes() {
    const j = this.jeu, d = j.dieu || 'zeus', L = (j.creatures || []).filter(c => c.etat === 2), cle = d + L.map(c => c.k + (c.monte ? 1 : 0) + (c.b ? 1 : 0)).join(); let E = $('betes'); if (!E) { E = document.createElement('div'); E.id = 'betes'; E.className = 'hud'; E.onclick = e => { const u = e.target.closest('button'); if (!u) return; this.son.ouvrir(); if (u.dataset.dieu) { this.son.jouer('touche'); return this.ouvrirDessin(); } if (u.dataset.moi) { this.son.jouer('touche'); return this.devenirHeros(); } const n = +u.dataset.n, c = this.jeu.creatures[n]; if (u.dataset.v) { this.son.jouer('choix'); return this.voirBete(n); } if (c.repos > 0) return this.son.jouer('non'); this.son.jouer('touche'); this.jeu.donC(n); }; $('dock').parentNode.append(E); }
    if (cle !== this.cleBetes) { this.cleBetes = cle; E.innerHTML = `<div class="divin"><button data-dieu="1" class="face" aria-label="${TRAITS[d].nom}"><img src="portraits/${d}.webp" alt="" draggable="false"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="28"/><circle class="v" cx="30" cy="30" r="28" pathLength="100"/></svg></button><button data-dieu="1" class="don">${TRAITS[d].nom}</button></div><div class="moi"><button data-moi="1" class="face" aria-label="Devenir ${j.heros?.T.nom || 'le héros'}"><img src="portraits/${j.ch.hero}.webp" alt="" draggable="false"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="28"/><circle class="v" cx="30" cy="30" r="28" pathLength="100"/></svg></button><button data-moi="1" class="don">Incarner</button></div>` + L.map(c => `<div><button data-n="${c.n}" data-v="1" class="face" aria-label="Voir ${CREATURES[c.k].nom}"><img src="portraits/${c.k}.webp" alt="" draggable="false"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="28"/><circle class="v" cx="30" cy="30" r="28" pathLength="100"/></svg></button><button data-n="${c.n}" class="don">${c.k === 'pegase' ? c.monte ? 'Descendre' : 'Monter' : CREATURES[c.k].don}</button></div>`).join(''); document.body.classList.toggle('betail', L.length > 0); }
    { const q = E.children[0], g = Math.min(100, j.gloire); q.querySelector('.v').style.strokeDasharray = g.toFixed(0) + ' 100'; q.classList.toggle('pret', g >= SEUIL); q.lastChild.classList.toggle('repos', g < SEUIL); const m = E.children[1], h = j.heros?.membres?.[0]; m.querySelector('.v').style.strokeDasharray = (h ? h.pv / h.T.pv * 100 : 0).toFixed(0) + ' 100'; m.lastChild.classList.toggle('repos', !h); }
    L.forEach((c, i) => { const q = E.children[i + 2], a = (c.monte ? j.heros : c.b)?.membres?.[0], v = a ? a.pv / a.T.pv * 100 : 0, r = c.repos > 0; q.querySelector('.v').style.strokeDasharray = v.toFixed(0) + ' 100'; q.lastChild.classList.toggle('repos', r); const t = r ? Math.ceil(c.repos) + ' s' : c.k === 'pegase' ? c.monte ? 'Descendre' : 'Monter' : CREATURES[c.k].don; if (q.lastChild.textContent !== t) q.lastChild.textContent = t; });
  },
};
