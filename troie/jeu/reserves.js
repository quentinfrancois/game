// La barre des réserves : des chiffres que l'on lit d'un regard, ce qui monte ou descend chaque minute, et une fiche claire quand on touche une ressource.
import { SAISONS } from './saisons.js';
import { medaille } from './medailles.js';

const $ = i => document.getElementById(i), MOIS = 60, PART = 3, VITAL = { nour: 1, eau: 1 };
const NOMR = { nour: 'Vivres', eau: 'Eau', bois: 'Bois', pierre: 'Pierre', fer: 'Fer', or: 'Or', peuple: 'Habitants' };
const SERT = {
  bois: 'Le bois sert à presque tout : maisons, chantiers, armes et navires.', pierre: 'La pierre bâtit les murs, les tours et les grands bâtiments. Elle vient de tes mines, au pied des falaises.',
  fer: 'Le fer arme tes troupes, tes tours et tes forts. Cherche la roche couleur de rouille.', or: 'L’or embellit et améliore : statues, palais, temples. Il ne vient que des filons, là où affleure le quartz blanc.' };
const METIERS = { nour: ['nour', 'Aux vivres'], eau: ['eau', 'Porteurs d’eau'], bois: ['bois', 'Au bois'], pierre: ['mine', 'À la mine'], fer: ['mine', 'À la mine'], or: ['mine', 'À la mine'] };
const POINTE = '<svg viewBox="0 0 10 8" aria-hidden="true"><path d="M5 .6 9.600 7.400H.4Z" fill="currentColor"/></svg>';

// 12 450 : un vrai décalage entre les milliers et le reste
export const nombre = (v, court) => { v = Math.max(0, Math.floor(v + 1e-6)); if (v < 1000) return '' + v; if (court) return (Math.floor(v / 100) / 10).toFixed(1).replace('.', ',') + '<i class="k">k</i>'; return `<i class="mil">${Math.floor(v / 1000)}</i>${String(v % 1000).padStart(3, '0')}`; };
const rond = v => { const a = Math.abs(v); return Math.sign(v) * (a < 20 ? Math.round(a) : Math.round(a / 5) * 5); }, signe = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0';
const duree = m => m < 1 ? 'moins d’une minute' : m > 20 ? 'plus de vingt minutes' : `environ ${Math.round(m)} minute${m >= 1.5 ? 's' : ''}`, bref = m => m < 1 ? `${Math.max(5, Math.round(m * 12) * 5)} s` : `${Math.round(m)} min`;
const pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;

export const Reserves = {
  monterReserves_() {
    for (const e of document.querySelectorAll('#haut [data-res]')) { const k = e.dataset.res; e.onclick = () => { this.son.ouvrir(); if (/pose|brosse|pavage|sculpte|cine/.test(document.body.className)) return; if (this.menu?.ressource === k) return this.fermerMenu(); this.ouvrirFiche({ ressource: k }); }; }
  },
  // on compte ce qui entre dans les réserves, minute après minute ; un achat n'est pas une perte, il se montre à part
  compter_(j) {
    let F = this.flux_; if (!F || F.j !== j || j.t < F.t) { if (!F) this.monterReserves_(); F = this.flux_ = { j, t: j.t, t0: j.t, v: {}, p: {}, d: {} }; for (const k in SERT) F.p[k] = []; F.p.nour = []; F.p.eau = []; for (const k in F.p) F.v[k] = j[k]; return F; }
    const dt = j.t - F.t, n = Math.floor(j.t / PART); F.t = j.t; if (dt <= 0 && Object.keys(F.v).every(k => F.v[k] === j[k])) return F;
    for (const k in F.p) {
      const L = F.p[k], d = j[k] - F.v[k]; F.v[k] = j[k]; let g = k === 'nour' ? d + j.appetit * dt : d; if (k === 'eau') g = d - (this.source_(j) - this.boit_(j)) * dt; while (L.length && L[0][0] <= n - MOIS / PART) L.shift();
      if (k === 'eau') { if (g < 3) continue; } else if (g < -1.5) { if (j.t - F.t0 > .5) F.d[k] = { n: Math.round(-g) + (F.d[k]?.fin > performance.now() ? F.d[k].n : 0), fin: performance.now() + 1700 }; continue; }
      if (g > 60) continue; if (L.at(-1)?.[0] === n) L.at(-1)[1] += g; else L.push([n, g]); // au-delà de 60 d'un coup, c'est un don ou un remboursement
    }
    return F;
  },
  source_: j => Math.min(j.debitEau || 0, 9) * (j.aColosse?.('poseidon') ? 1.33 : 1), boit_: j => j.besoinEau || j.soifPeuple || 0,
  // ce qui entre et ce qui sort, par minute
  bilan_(j, k) {
    const F = this.flux_, vu = F ? F.t - F.t0 : 0, entre = F ? F.p[k].reduce((s, q) => s + q[1], 0) * 60 / Math.min(MOIS, Math.max(40, vu)) : 0; if (k === 'nour') return { entre, sort: j.appetit * 60, net: entre - j.appetit * 60, vu };
    if (k === 'eau') { const src = this.source_(j) * 60, sort = this.boit_(j) * 60; return { src, porte: entre, entre: src + entre, sort, net: src + entre - sort, vu }; } return { entre, sort: 0, net: entre, vu };
  },
  // 0 tout va bien, 1 cela baisse et il reste peu, 2 c'est urgent ; et le temps qu'il reste
  etatVital_(j, k, B = this.bilan_(j, k)) {
    if (k === 'eau' && !j.cuve) return { n: 0, reste: 1e3 }; const s = j[k], net = B.vu >= (k === 'eau' ? 2 : 30) ? B.net : s < B.sort * 1.5 ? -B.sort : 0, reste = net < -.5 ? s / -net : 1e3; // tant que les récoltes ne sont pas comptées, on ne s'alarme que s'il reste très peu
    return { n: s < 1 || reste < 1.5 ? 2 : reste < 6 ? 1 : 0, reste };
  },

  /* ----- la barre ----- */
  majReserves(j) {
    const F = this.compter_(j), t = performance.now(), court = this.W < 700; for (const k in F.p) {
      const e = $(k), h = nombre(j[k], court); if (e.h_ !== h) { e.h_ = h; e.innerHTML = h; } const c = e.closest('.res'), s = c.querySelector('small'), paye = F.d[k]?.fin > t, B = this.bilan_(j, k), V = VITAL[k] ? this.etatVital_(j, k, B) : null, r = VITAL[k] ? this.solde_(j, k) : rond(B.net), plein = k === 'eau' && j.cuve && j.eau >= j.cuve * .985 && B.net >= 0;
      let x, sens = 0; if (paye) { x = '−' + F.d[k].n; sens = -1; } else if (V?.n && j[k] < 1) { x = k === 'nour' ? 'famine' : 'à sec'; sens = -1; } else if (V?.n) { x = 'reste ' + bref(V.reste); sens = -1; } else if (B.vu < (k === 'eau' ? 2 : 30)) x = ''; else if (plein) x = 'pleine'; else { x = signe(r) + '<em>/min</em>'; sens = Math.sign(r); }
      const cl = (V?.n === 2 ? 'peril ' : V?.n ? 'baisse ' : '') + (paye ? 'paye ' : '') + (sens > 0 ? 'monte' : sens < 0 ? 'descend' : 'egal'), m = cl + x; if (c.m_ !== m) { c.m_ = m; c.className = 'res ' + cl; s.innerHTML = x && (sens ? POINTE : '') + `<span>${x}</span>`; c.setAttribute('aria-label', `${NOMR[k]} : ${Math.floor(j[k])}${VITAL[k] ? `, ${signe(r)} par minute` : ''}. Toucher pour le détail`); }
    }
    const e = $('cmd'), h = `${j.cmd}<s>/${j.max}</s>`; if (e.h_ !== h) { e.h_ = h; e.innerHTML = h; const c = e.closest('.res'), l = j.max - j.cmd; c.className = 'res ' + (l <= 0 ? 'baisse' : 'egal'); c.querySelector('small').innerHTML = `<span>${l > 0 ? pl(l, 'place') : 'complet'}</span>`; c.setAttribute('aria-label', `${j.cmd} habitants et soldats pour ${j.max} places. Toucher pour les répartir`); }
    if (this.menu?.ressource) this.vivreFiche_(j, this.menu.ressource);
  },

  /* ----- la fiche d'une ressource ----- */
  // qui mange, qui boit : les habitants d'un côté, les soldats de l'autre
  bouches_(j) { let h = 0, s = 0, H = 0, S = 0; for (const b of j.bats) if (b.camp && !b.decor) { if (b.hab) { h++; H += .045; } else { const p = b.T.pop || 0; if (p) s += b.membres.length; S += p * .038 * Math.min(1, b.membres.length / (b.N || 1)); } } return { h, s, H: H / Math.max(1e-6, H + S) }; },
  // les lignes du compte : [clé, nom, qui, combien par minute]
  compte_(j, k) {
    const B = this.bilan_(j, k), P = this.bouches_(j), n = j.bras(), L = [];
    if (k === 'nour') L.push(['r', 'Récolté', `${pl(n.nour, 'habitant')} aux vivres`, B.entre], ['h', 'Tes habitants mangent', pl(P.h, 'habitant'), -B.sort * P.H], ['s', 'Tes soldats mangent', pl(P.s, 'soldat'), -B.sort * (1 - P.H)]);
    else if (k === 'eau') { const p = j.soifPeuple * 60, b = Math.max(0, B.sort - p); L.push(['a', 'Tes sources apportent', B.src > 0 ? 'par l’aqueduc' : 'aucun aqueduc relié', B.src], ['r', 'Portée à la main', pl(n.eau, 'porteur'), B.porte], ['h', 'Tes habitants boivent', pl(P.h, 'habitant'), -p * P.H], ['s', 'Tes soldats boivent', pl(P.s, 'soldat'), -p * (1 - P.H)], ['b', 'Tes bâtiments', 'ateliers, champs, étables', -b]); }
    else L.push(['r', 'Récolté', METIERS[k][0] === 'mine' ? `${pl(n.mine, 'mineur')}` : `${pl(n.bois, 'bûcheron')}`, B.entre]); return { L, B };
  },
  // le solde affiché est la somme des lignes affichées : le compte tombe toujours juste
  solde_(j, k) { return this.compte_(j, k).L.reduce((s, l) => s + rond(l[3]), 0); },
  phraseVitale_(j, k) {
    const B = this.bilan_(j, k), V = this.etatVital_(j, k, B); if (k === 'eau' && j.eau >= j.cuve * .985 && B.net >= 0) return 'Tes citernes sont pleines.'; if (j[k] < 1) return k === 'nour' ? 'Les greniers sont vides : on meurt de faim.' : 'Les citernes sont vides : le travail ralentit, puis l’on meurt de soif.';
    if (V.reste < 1e3) return `À ce rythme, il en reste pour <b>${duree(V.reste)}</b>.`; return B.net > 2 ? 'La réserve se remplit.' : B.net < -2 ? 'La réserve baisse un peu.' : 'La réserve tient, sans monter ni descendre.';
  },
  lignesVitales(j) { return `<p>Chaque minute, habitants et soldats mangent <b>${Math.round(j.appetit * 60)} vivres</b>${j.cuve ? ` et boivent <b>${Math.round(j.soifPeuple * 60)} d’eau</b>` : ''}. Touche une ressource, tout en haut, pour voir le compte.</p>`; },
  ficheRessource(j, k) {
    if (k === 'peuple') return [NOMR[k], 'R' + this.cleRepartir(j) + j.cmd + '/' + j.max, `<p><b>${j.cmd}</b> habitants et soldats pour <b>${j.max}</b> places. ${j.cmd >= j.max ? 'Tout est plein : bâtis des maisons pour accueillir du monde.' : 'Les maisons agrandissent la cité.'}</p>` + this.ficheRepartir(j)];
    const { L } = this.compte_(j, k), [q, nom] = METIERS[k], n = j.bras(), vital = VITAL[k], S = SAISONS[j.iSaison], jauge = k === 'eau' && j.cuve;
    const mot = k === 'nour' ? j.iSaison === 3 ? 'En hiver, les champs dorment et l’on mange un cinquième de plus.' : S.nom + ' : ' + S.bref[0].toLowerCase() + S.bref.slice(1) : k === 'eau' ? !j.cuve ? 'Sans citerne, chacun va boire à la rivière. Bâtis-en une pour garder l’eau en réserve.' : j.iSaison === 1 ? 'En été, on boit un tiers de plus.' : j.debitEau > 0 ? 'Une seconde source ou une autre citerne te mettrait à l’abri.' : 'Un aqueduc, de la source à la citerne, vaut bien des porteurs.' : SERT[k];
    return [NOMR[k], 'R' + k + n[q] + L.length + !!jauge + j.iSaison + (j.debitEau > 0), `<div class="compte ${k}"><div class="stock">${medaille(k)}<b data-v="stock"></b><span data-v="sur"></span></div>${jauge ? '<div class="jauge"><i data-v="jauge"></i></div>' : ''}<table>${L.map(([c, t, d]) => `<tr><td>${t}<small data-v="d${c}">${d}</small></td><td data-v="${c}"></td></tr>`).join('')}${vital ? '<tr class="solde"><td>Solde</td><td data-v="solde"></td></tr>' : ''}</table></div>${vital ? '<p class="verdict" data-v="mot"></p>' : ''}<div class="bras"><div><span class="coin">${medaille(q)}</span><b>${nom}</b><button data-a="part:-1:${q}" aria-label="Un de moins"${n[q] ? '' : ' disabled'}>−</button><em>${n[q]}</em><button data-a="part:1:${q}" aria-label="Un de plus">+</button></div></div><p>${mot}</p>`];
  },
  // les chiffres de la fiche vivent sans la redessiner, sinon le bouton filerait sous le doigt
  vivreFiche_(j, k) {
    const M = $('liste'), E = M && M.querySelector('.compte'); if (!E) return; const met = (c, h) => { const e = M.querySelector(`[data-v="${c}"]`); if (e && e.h_ !== h) { e.h_ = h; e.innerHTML = h; } }, { L, B } = this.compte_(j, k), par = v => `<span class="${v > 0 ? 'plus' : v < 0 ? 'moins' : ''}">${signe(v)}</span> <small>par min</small>`;
    met('stock', nombre(j[k])); met('sur', k === 'eau' && j.cuve ? `sur ${nombre(j.cuve)}` : 'en réserve'); for (const [c, , d, v] of L) { met(c, c === 'r' && !rond(v) && B.vu < 45 ? '<small>on compte…</small>' : par(rond(v))); met('d' + c, d); } met('solde', B.vu < 30 && k === 'nour' ? '<small>on compte…</small>' : par(this.solde_(j, k))); if (VITAL[k]) { met('mot', B.vu < 30 && k === 'nour' && j.nour > j.appetit * 60 ? 'Les premières récoltes sont en chemin.' : this.phraseVitale_(j, k)); M.querySelector('.verdict').classList.toggle('alerte', this.etatVital_(j, k, B).n > 0); } const g = M.querySelector('[data-v=jauge]'); if (g) g.style.width = Math.min(100, 100 * j.eau / Math.max(1, j.cuve)).toFixed(1) + '%';
  },
};
