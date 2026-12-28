// À l'écran : modes, formations et armées, avec leurs emblèmes.
import { POSTURES, FORMES, fureurDe, DUREE, REPOS, medailleDe, MEDAILLES } from './combat.js';
import { HEROS } from './heros.js';
import { TYPES, repartir } from './bataille.js';
import { piece } from './medailles.js';

const $ = i => document.getElementById(i);
const visage = k => `<img class="tete" src="portraits/${k}.webp" alt="">`;
export const PATHS = {
  marcheP: '<g transform="translate(2.300 0)"><path d="M9.600 1.500c3.400 0 5.300 2.800 5.300 6.300 0 2.600-1.200 4-1.200 6.200H6.600C6.300 11.400 4.500 9.800 4.500 6.900c0-3.200 2-5.400 5.100-5.400Z"/><path d="M6.800 15.800h7c.2 1.200.3 1.900.3 2.900 0 2.500-1.500 4.100-3.600 4.100s-3.700-1.700-3.700-4.200Z"/></g>',
  glaives: '<g transform="rotate(45 12 12)"><path d="M12-2.600c1.900 2.300 2.700 4.500 2.700 7V14.200H9.300V4.400c0-2.500.8-4.700 2.700-7Z"/><path d="M5.900 15.200h12.200v2.900H5.900Z"/><path d="M10.500 19.100h3v5.200h-3Z"/><path d="M9.700 24.300h4.600v2.300H9.700Z"/></g>',
  boucliers: '<path d="M12 1.200c3 1.700 6 2.500 9.300 2.700V11.400c0 5.600-3.500 9.400-9.300 11.900C6.200 20.800 2.700 17 2.700 11.400V3.900C6 3.700 9 2.900 12 1.200Z"/>',
  etendard: '<path d="M4.500 2h2v20h-2ZM7.500 3.500H21l-3.800 4.700L21 13H7.500Z"/>',
  fLigne: '<g><circle cx="4" cy="8.500" r="2.300"/><circle cx="12" cy="8.500" r="2.300"/><circle cx="20" cy="8.500" r="2.300"/><circle cx="8" cy="16" r="2.300"/><circle cx="16" cy="16" r="2.300"/></g>',
  fTriangle: '<g><circle cx="12" cy="4.500" r="2.400"/><circle cx="8" cy="11.500" r="2.400"/><circle cx="16" cy="11.500" r="2.400"/><circle cx="4" cy="18.500" r="2.400"/><circle cx="12" cy="18.500" r="2.400"/><circle cx="20" cy="18.500" r="2.400"/></g>',
  fCarre: '<g><circle cx="5" cy="5" r="2.300"/><circle cx="12" cy="5" r="2.300"/><circle cx="19" cy="5" r="2.300"/><circle cx="5" cy="12" r="2.300"/><circle cx="19" cy="12" r="2.300"/><circle cx="5" cy="19" r="2.300"/><circle cx="12" cy="19" r="2.300"/><circle cx="19" cy="19" r="2.300"/></g>',
  fColonne: '<g><circle cx="12" cy="3.800" r="2.300"/><circle cx="12" cy="9.300" r="2.300"/><circle cx="12" cy="14.800" r="2.300"/><circle cx="12" cy="20.300" r="2.300"/></g>',
};

export const Etendards = {
  /* ----- la barre des armées choisies ----- */
  armeeDe(L) { const a = L[0]?.armee; return a && L.every(b => b.armee === a) ? a : null; },
  barrePostures(L) {
    const W = L.filter(b => !b.civ); if (!W.length || W.length !== L.length) return ''; const m = new Set(W.map(b => b.fougue > 0 || b.mode !== 'defense' ? 'attaque' : 'defense')), u = m.size === 1 ? [...m][0] : ''; return `<span class="postures">${Object.entries(POSTURES).map(([k, p]) => `<button data-m="${k}" class="p-${k}${u === k ? ' on' : ''}" aria-pressed="${u === k}" aria-label="${p.nom}" title="${p.nom}">${this.ico(p.ico)}</button>`).join('')}</span>`;
  },
  barreArmee(L) { const W = L.filter(b => !b.civ); if (!W.length || W.length !== L.length) return ''; const a = this.armeeDe(L), f = (a?.forme || W[0].forme_) ?? 'ligne'; return (W.length > 1 ? `<button id="forme" aria-label="Formation" title="Formation">${this.ico(FORMES[f]?.ico || 'fLigne')}<span>Rangs</span></button>` : '') + (a || W.some(b => !b.T.hero) ? `<button id="etendard" class="${a ? 'or' : ''}" aria-label="${a ? a.nom : 'Fonder une armée'}" title="${a ? a.nom : 'Fonder une armée'}">${this.ico('etendard')}<span>${a ? 'Étendard' : 'Armée'}</span></button>` : ''); },
  // l'effort se recharge : un cercle se remplit autour de l'attaque
  majBarre() {
    const S = $('sel'); if (S.hidden) return; const q = S.querySelector('.p-attaque'); if (!q) return; const L = [...this.sel].filter(b => !b.mort && !b.civ); if (!L.length) return; const f = Math.max(...L.map(b => b.fougue || 0)), s = Math.min(...L.map(b => b.souffle || 0)), v = f > 0 ? f / DUREE : 1 - s / REPOS; if (Math.abs(v - (this.vB ?? -1)) > .01) { this.vB = v; q.style.setProperty('--p', v.toFixed(3)); } q.classList.toggle('repos', !f && s > 0);
  },
  posture(m) {
    const j = this.jeu, L = [...this.sel].filter(b => !b.mort && !b.civ); if (!L.length) return; if (this.ecole) this.ecole.geste = 'mode'; if (m === 'attaque' && j.gb && !j.gbP) { L.forEach((b, i) => j.prendrePosture(b, m, i > 0)); this.message('Ils attaqueront à ton signal. Garde leur fureur pour le choc !'); } else if (m === 'attaque') { const P = L.filter(b => !(b.fougue > 0) && !(b.souffle > 0)), D = L.filter(b => b.souffle > 0 && b.mode === 'defense'); D.forEach((b, i) => j.prendrePosture(b, m, P.length || i > 0)); if (!P.length && D.length) this.message('Boucliers baissés : ils repartent à l’attaque.'); else if (!P.length) { this.son.jouer('non'); const s = Math.min(...L.map(b => b.souffle || 0)); return this.message(L.some(b => b.fougue > 0) ? 'Ils attaquent déjà à fond.' : `Ils attaquent, mais reprennent leur souffle : encore ${Math.ceil(s)} s avant la fureur.`); } else { P.forEach((b, i) => j.prendrePosture(b, m, i > 0)); const t = new Set(P.map(b => fureurDe(b)[0])); if (t.size === 1) { const [n, d] = fureurDe(P[0]); this.message(`${n} ! ${d}.`, 'or'); } else this.message('Attaque à fond ! Dix secondes de fureur.', 'or'); } if (L.some(b => b.T.famille === 'arc')) this.apprendre(6); }
    else { L.forEach((b, i) => j.prendrePosture(b, m, i > 0)); if (!this.dits) this.dits = {}; if (!this.dits[m]) { this.dits[m] = 1; this.message('Défense à fond : ils encaissent presque tout, mais ne bougent presque plus.', 'or'); } } this.dessinerSel();
  },

  /* ----- fiches ----- */
  ouvrirFiche(m) { this.menu = m; this.cleMenu = ''; this.son.jouer('choix'); this.peindreMenu(); $('menu').hidden = false; document.body.classList.add('menu'); },
  toucherEtendard() { const L = [...this.sel].filter(b => !b.mort && !b.civ), a = this.armeeDe(L); if (a) return this.ouvrirFiche({ armee: a }); const c = this.jeu.chefsLibres(); if (!c.length) { this.son.jouer('non'); return this.message('Tous tes héros mènent déjà une armée.'); } const h = L.find(b => b.T.hero && c.includes(b.type)); this.ouvrirFiche({ fonder: L.filter(b => !b.T.hero && !b.armee), chef: h ? h.type : c[0], saut: 0 }); },
  peindreFonder(m, ligne) {
    const j = this.jeu, C = j.chefsLibres(); if (!C.includes(m.chef)) m.chef = C[0]; const h = HEROS[m.chef], n = m.nom = j.proposerNom(m.chef, m.saut), p = j.prixChef(m.chef), bl = !m.fonder.length ? 'Choisis d’abord des soldats' : p ? j.manque(p) : '';
    return ['Fonder une armée', 'F' + m.chef + m.saut + (bl || '') + m.fonder.length, `<div class="blason"><b>${n[0]}</b><button data-a="autreNom" class="lien">Autre nom</button></div><p class="conte sans">${n[2]}</p><h3>Qui la mènera ?</h3><div class="rangee">${C.map(k => `<button data-a="chef" data-k="${k}" aria-pressed="${k === m.chef}" title="${HEROS[k].nom}">${visage(k)}<span>${HEROS[k].nom}</span></button>`).join('')}</div><p><b>${h.nom}</b>, ${h.titre[0].toLowerCase() + h.titre.slice(1)}. ${h.bio}</p><p><b class="dore">${h.don}</b> : ${h.donTexte}</p>` + ligne('etendard', 'Lever l’étendard', `${m.fonder.length} ${m.fonder.length > 1 ? 'troupes marcheront' : 'troupe marchera'} toujours ensemble`, p, 'fonder', bl)];
  },
  peindreArmee(m, ligne) {
    const j = this.jeu, a = m.armee, h = HEROS[a.chef], d = medailleDe(a.xp), s = MEDAILLES.find(q => q[0] > a.xp), B = a.bats, n = B.reduce((t, b) => t + b.membres.length, 0), N = B.reduce((t, b) => t + b.N, 0);
    return [a.nom, 'A' + a.id + a.xp + a.forme + n + !!a.tentes, `<div class="chef">${visage(a.chef)}<div><b>${h.nom}</b><small>${h.titre}</small><small>${a.retour > 0 ? `Blessé, de retour dans ${Math.ceil(a.retour)} s` : `${n} combattants sur ${N}`}</small></div><span class="medailles">${MEDAILLES.map(q => `<i class="${a.xp >= q[0] ? 'gagnee' : ''}" style="--c:${q[2]}" title="${q[1]} : ${q[0]} victoire${q[0] > 1 ? 's' : ''}"></i>`).join('')}</span></div><p>${a.xp ? `<b>${a.xp} victoire${a.xp > 1 ? 's' : ''}</b> : +${Math.min(40, a.xp * 4)} % de force, ${Math.min(30, a.xp * 3)} % de blessures en moins.` : 'Aucune victoire encore. Chaque bataille gagnée l’endurcit.'} ${s ? `Prochaine médaille à ${s[0]} victoire${s[0] > 1 ? 's' : ''}.` : ''}</p><p>${a.tentes ? 'Le camp est dressé : les blessés guérissent, les rangs se comblent.' : 'À l’arrêt hors de la cité, elle dresse son camp et se soigne.'}</p>` + this.lignesFormes(a.forme, ligne) + `<p class="conte">${a.conte}</p>` + ligne('croix', 'Dissoudre l’armée', 'Les troupes reprennent leur liberté', null, 'dissoudre', '')];
  },
  lignesFormes(f, ligne) { return '<h3>Formation</h3><div class="formes">' + Object.entries(FORMES).map(([k, q]) => `<button data-a="forme" data-k="${k}" aria-pressed="${k === f}">${this.ico(q.ico)}<b>${q.nom}</b><small>${q.role}</small></button>`).join('') + '</div>'; },
  peindreForme(m, ligne) { return ['Formation', 'O' + (m.forme[0]?.forme_ || ''), this.lignesFormes(m.forme[0]?.forme_ || 'ligne', ligne)]; },
  agirArmee(a, k) {
    const j = this.jeu, m = this.menu; if (a === 'autreNom') m.saut++; else if (a === 'chef') { m.chef = k; m.saut = 0; } else if (a === 'fonder') { const q = j.fonderArmee(m.fonder, m.chef, m.nom); if (!q) { this.son.jouer('non'); return true; } this.son.jouer('hourra'); this.message(`${q.nom} : l’étendard est levé !`, 'or'); this.choisir(q.bats); this.cleCartes = ''; this.fermerMenu(); this.dessinerSel(); return true; }
    else if (a === 'dissoudre') { j.dissoudre(m.armee); this.fermerMenu(); this.cleCartes = ''; this.dessinerSel(); return true; }
    else if (a === 'forme') { const L = m.armee ? m.armee.bats : m.forme; if (m.armee) m.armee.forme = k; j.former_(L, k); const T = L.filter(b => !b.haut && b.ordre !== 'rempart'); if (T.length > 1) { let x = 0, z = 0; for (const b of T) { const [u, v] = b.centre(); x += u / T.length; z += v / T.length; } this.ranger(T, k, x, z, T[0].cap); } this.message(FORMES[k].nom + '. ' + FORMES[k].role + '.', 'or'); this.fermerMenu(); this.dessinerSel(); return true; } else return false;
    this.cleMenu = ''; this.son.jouer('choix'); this.peindreMenu(); return true;
  },
  // chacun à sa place, tous au pas du plus lent
  ranger(L, forme, x, z, cap) { const P = this.jeu.placer(L, forme, x, z, cap), Q = repartir(x, z, P.map(p => [p[1], p[2]])), lent = Math.min(...L.map(b => b.T.vit * (this.jeu.elan({ ...b, membres: b.membres, T: b.T, pasMax: 0 })))); P.forEach(([b], i) => { b.aller(...Q[i], cap); b.pasMax = lent * 1.08; }); this.jeu.enMarche(L); },

  /* ----- marques au-dessus des troupes ----- */
  marques(x, b, px, py) {
    const r = 9;
    if (b.perche && !b.haut && b.camp) { const i = piece(b.perche === 'bois' ? 'foret' : 'mont'); if (i.complete && i.naturalWidth) x.drawImage(i, px + 22, py - r + 2, r * 2, r * 2); }
    const a = b.armee; if (a && b === (a.hero || a.bats[0])) { const m = medailleDe(a.xp), s = this.sel.has(b); if (this.cam.d < 74 || s) { x.font = '15px Stele,Georgia,serif'; x.textAlign = 'center'; const y = py - 9; x.lineWidth = 3.5; x.strokeStyle = 'rgba(20,13,6,.82)'; x.strokeText(a.nom, px, y); x.fillStyle = s ? '#fff3cc' : '#f0d9a8'; x.fillText(a.nom, px, y); if (m) { const w = x.measureText(a.nom).width / 2 + 11; x.fillStyle = 'rgba(20,13,6,.85)'; x.beginPath(); x.arc(px - w, y - 5.5, 7, 0, 7); x.fill(); x.fillStyle = m[2]; x.beginPath(); x.arc(px - w, y - 5.5, 5.2, 0, 7); x.fill(); x.fillStyle = 'rgba(60,36,8,.75)'; x.font = '700 9px Georgia'; x.fillText(a.xp, px - w, y - 2.4); } } }
  },
};
