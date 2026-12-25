// À l'écran : postures, formations et armées, avec leurs emblèmes.
import { POSTURES, FORMES, fureurDe, DUREE, REPOS, medailleDe, MEDAILLES } from './combat.js';
import { HEROS } from './heros.js';
import { TYPES, repartir } from './bataille.js';
import { piece } from './medailles.js';

const $ = i => document.getElementById(i);
const visage = k => `<img class="tete" src="portraits/${k}.webp" alt="">`;
export const PATHS = {
  sandale: '<path d="M2.500 17.300c3.500.9 6.200-.2 8.400-1.700 1.700 1.500 3.900 2 6.300 2.100 2.500.1 4.300.9 4.600 3H2.500Z"/><path d="M10.200 14.300C5.800 14 3.200 10.800 2.600 5.200c2.200 1.300 3.700 1.800 5 2-.5-1.400-.7-2.700-.6-4.200 3.800 1.700 5.600 5.600 5.400 9.600-.6.800-1.300 1.300-2.200 1.700Z"/>',
  flamme: '<path d="M12 1.500l2.300 3.800v9.200H9.700V5.300ZM7.300 15.300h9.400v2.100H7.300ZM10.900 18.200h2.200v4.300h-2.200Z"/><path d="M6.800 13.500C4.600 12.300 3.900 9.600 5.300 7.300c.3 1 .8 1.500 1.500 1.900C6.500 7 7 5.300 8.300 4v9.500ZM17.200 13.500c2.200-1.200 2.900-3.900 1.500-6.200-.3 1-.8 1.500-1.500 1.900.3-2.200-.2-3.900-1.500-5.200v9.500Z"/>',
  egide: '<path d="M12 2.200a9.800 9.800 0 1 0 0 19.600 9.800 9.800 0 0 0 0-19.600Zm0 2.500a7.300 7.300 0 1 1 0 14.600 7.300 7.300 0 0 1 0-14.600Z" fill-rule="evenodd"/><path d="M12 7.200l1.300 3.500 3.700.2-2.900 2.300 1 3.600-3.100-2-3.100 2 1-3.600L7 10.900l3.700-.2Z"/>',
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
    const W = L.filter(b => !b.civ); if (!W.length || W.length !== L.length) return ''; const m = new Set(W.map(b => b.fougue > 0 ? 'attaque' : b.mode || 'explore')), u = m.size === 1 ? [...m][0] : ''; return `<span class="postures">${Object.entries(POSTURES).map(([k, p]) => `<button data-m="${k}" class="p-${k}${u === k ? ' on' : ''}" aria-pressed="${u === k}" aria-label="${p.nom}" title="${p.nom}">${this.ico(p.ico)}</button>`).join('')}</span>`;
  },
  barreArmee(L) { const W = L.filter(b => !b.civ); if (!W.length || W.length !== L.length) return ''; const a = this.armeeDe(L), f = (a?.forme || W[0].forme_) ?? 'ligne'; return (W.length > 1 ? `<button id="forme" aria-label="Formation" title="Formation">${this.ico(FORMES[f]?.ico || 'fLigne')}<span>Rangs</span></button>` : '') + (a || W.some(b => !b.T.hero) ? `<button id="etendard" class="${a ? 'or' : ''}" aria-label="${a ? a.nom : 'Fonder une armée'}" title="${a ? a.nom : 'Fonder une armée'}">${this.ico('etendard')}<span>${a ? 'Étendard' : 'Armée'}</span></button>` : ''); },
  // l'effort se recharge : un cercle se remplit autour de l'attaque
  majBarre() {
    const S = $('sel'); if (S.hidden) return; const q = S.querySelector('.p-attaque'); if (!q) return; const L = [...this.sel].filter(b => !b.mort && !b.civ); if (!L.length) return; const f = Math.max(...L.map(b => b.fougue || 0)), s = Math.min(...L.map(b => b.souffle || 0)), v = f > 0 ? f / DUREE : 1 - s / REPOS; if (Math.abs(v - (this.vB ?? -1)) > .01) { this.vB = v; q.style.setProperty('--p', v.toFixed(3)); } q.classList.toggle('repos', !f && s > 0);
  },
  posture(m) {
    const j = this.jeu, L = [...this.sel].filter(b => !b.mort && !b.civ); if (!L.length) return; if (m === 'attaque') { const P = L.filter(b => !(b.fougue > 0) && !(b.souffle > 0)); if (!P.length) { this.son.jouer('non'); const s = Math.min(...L.map(b => b.souffle || 0)); return this.message(L.some(b => b.fougue > 0) ? 'Ils sont déjà en pleine fureur.' : `Ils reprennent leur souffle : encore ${Math.ceil(s)} s.`); } P.forEach((b, i) => j.prendrePosture(b, m, i > 0)); const t = new Set(P.map(b => fureurDe(b)[0])); if (t.size === 1) { const [n, d] = fureurDe(P[0]); this.message(`${n} ! ${d}.`, 'or'); } else this.message('À l’assaut ! Dix secondes de fureur.', 'or'); if (L.some(b => b.T.famille === 'arc')) this.apprendre(6); }
    else { L.forEach((b, i) => j.prendrePosture(b, m, i > 0)); if (!this.dits) this.dits = {}; if (!this.dits[m]) { this.dits[m] = 1; this.message(m === 'defense' ? 'Boucliers hauts, lances dressées : ils ne reculeront plus.' : 'Pas léger : ils avancent un tiers plus vite.', 'or'); } } this.dessinerSel();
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
  ranger(L, forme, x, z, cap) { const P = this.jeu.placer(L, forme, x, z, cap), Q = repartir(x, z, P.map(p => [p[1], p[2]])), lent = Math.min(...L.map(b => b.T.vit * (this.jeu.elan({ ...b, membres: b.membres, T: b.T, pasMax: 0 })))); P.forEach(([b], i) => { b.aller(...Q[i], cap); b.pasMax = lent * 1.08; }); },

  /* ----- marques au-dessus des troupes ----- */
  marques(x, b, px, py) {
    let k = b.fougue > 0 ? 'attaque' : b.mode === 'defense' ? 'defense' : ''; const r = 9; let u = px - (b.T.hero ? 23 : 19) - r - 3; if (k) { const i = piece(k); if (i.complete && i.naturalWidth) x.drawImage(i, u - r, py - r + 2, r * 2, r * 2); }
    if (b.perche && !b.haut && b.camp) { const i = piece(b.perche === 'bois' ? 'foret' : 'mont'); if (i.complete && i.naturalWidth) x.drawImage(i, px + 22, py - r + 2, r * 2, r * 2); }
    const a = b.armee; if (a && b === (a.hero || a.bats[0])) { const m = medailleDe(a.xp), s = this.sel.has(b); if (this.cam.d < 74 || s) { x.font = '17px Federo,Georgia,serif'; x.textAlign = 'center'; const y = py - 9; x.lineWidth = 3.5; x.strokeStyle = 'rgba(20,13,6,.82)'; x.strokeText(a.nom, px, y); x.fillStyle = s ? '#fff3cc' : '#f0d9a8'; x.fillText(a.nom, px, y); if (m) { const w = x.measureText(a.nom).width / 2 + 11; x.fillStyle = 'rgba(20,13,6,.85)'; x.beginPath(); x.arc(px - w, y - 5.5, 7, 0, 7); x.fill(); x.fillStyle = m[2]; x.beginPath(); x.arc(px - w, y - 5.5, 5.2, 0, 7); x.fill(); x.fillStyle = 'rgba(60,36,8,.75)'; x.font = '700 9px Georgia'; x.fillText(a.xp, px - w, y - 2.4); } } }
  },
};
