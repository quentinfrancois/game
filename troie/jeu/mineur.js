// La mine vue par le joueur : poser l'entrée contre la roche, lire la paroi, suivre la galerie, et la fête quand l'or apparaît.
import { hauteur, sol as terrain, paroi } from './monde.js'; import { ILE } from './chapitre.js'; import { brume } from './brume.js'; import { uni } from './nature.js';
import { auRocher } from './roche.js'; import { FILONS, PRIX_OR, vent } from './filons.js'; import { medaille } from './medailles.js'; import { couronne } from './decor.js';

const $ = i => document.getElementById(i), R = Math.random, alea = i => { const v = Math.sin(i * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
const ROC = ILE ? 'Le rocher' : 'La falaise', PARLE = { fer: ROC + ' saigne une rouille brune : là-dessous, il y a du fer. Ouvre une mine à son pied.', quartz: `Des veines de quartz blanc rayent ${ROC.toLowerCase()}. L’or s’y cache parfois : ouvre une mine, et creuse.` };

export const Mineur = {
  /* ----- poser l'entrée : elle glisse le long de la falaise, et la roche dit ce qu'elle promet ----- */
  debutMine_() { const p = this.pose, q = this.jeu.lieuMine(...p.at, 70) || this.jeu.lieuMine(...p.at); if (q) { p.at = [...q]; this.amener(...q); } else if (!ILE) this.message('Il te faut une falaise : envoie tes hommes en reconnaissance.'); },
  calerMine_(x, z) { const p = this.pose, q = auRocher(x, z); if (q && Math.hypot(q[0] - x, q[1] - z) < 46) [p.x, p.z, p.ry] = q; },
  refusMine_(p) { return this.jeu.peutBatir('mine', p.x, p.z, p.ry) || (brume.connu(p.x, p.z) ? '' : 'Envoie d’abord tes hommes voir ce lieu'); },
  promesse(x, z) { const [, a, b] = this.jeu.lireRoche(x, z); return `${a}. ${b}`; },
  // des ouvriers envoyés à cette mine : elle prend ce qu'elle peut loger
  auFond_(V, b) { const j = this.jeu; if (j.veille) { this.son.jouer('non'); return this.message('La nuit, on ne creuse pas. Ils s’y mettront à l’aube.'); } const L = j.mineurs(b), N = j.placesMine(b); let n = L.length, trop = 0; for (const v of V) { if (L.includes(v)) continue; const s = n < N ? b : j.mineLibre(b.x, b.z, b); if (!s) { trop++; continue; } if (s === b) n++; v.avant = null; v.part = 'mine'; j.recolter(v, 'mine', s); } this.fx.onde(b.x, b.z, 6, [1, .75, .2], .7); this.son.jouer(trop === V.length ? 'non' : 'ordreCiv'); if (trop) this.message(`Cette mine ne peut loger que ${N} mineurs. Ouvres-en une autre.`); this.apprendre(1); },
  // toucher la falaise, c'est l'interroger
  sonderRoche(px, py) { const j = this.jeu, [x, z] = this.sol(px, py); if (j.gb || !j.gites || !(ILE ? j.gites.some(q => Math.hypot(q.lx - x, q.lz - z) < 8) : paroi(x, z) < 5) || !brume.connu(x, z)) return false; const q = auRocher(x, z); if (!q || Math.hypot(q[0] - x, q[1] - z) > 26) return false; this.fx.onde(q[0], q[1], 3, [1, .82, .42], .8); this.son.jouer('pioche', q[0], q[1]); this.message(this.promesse(q[0], q[1]), 'or'); return true; },

  /* ----- la fiche : une coupe dans la montagne ----- */
  coupe_(j, b) {
    const m = b.mi, Z = j.gites[m.v], L = m.e ? 214 : 26 + 178 * (1 - Math.exp(-m.p / 24)), X = 62, F = X + L, k = Z ? Z.or / Z.max : 0, g = m.e === 2 ? 30 : 22, y = 62; let h = '';
    for (let i = 0; i < 9; i++) h += `<path d="M${X - 8} ${10 + i * 11 + alea(i) * 6}q${70 + alea(i + 9) * 40} ${-9 + alea(i + 20) * 16} ${330 - X} ${-4 + alea(i + 30) * 9}" stroke="#2c241c" stroke-opacity=".5" stroke-width="${.8 + alea(i + 40)}" fill="none"/>`;
    for (let i = 0; i < Math.round(m.part * 46); i++) { const x = X + 14 + alea(i + 60) * 240, v = 8 + alea(i + 90) * 90; if (Math.abs(v - (y - g / 2)) < g / 2 + 5 && x < F + 6) continue; h += `<ellipse cx="${x.toFixed(1)}" cy="${v.toFixed(1)}" rx="${(2.4 + alea(i + 3) * 4.4).toFixed(1)}" ry="${(1.4 + alea(i + 5) * 2.2).toFixed(1)}" fill="#8f4322" fill-opacity="${(x < F + 30 ? .95 : .35)}"/>`; }
    if (m.dit === 1 || m.dit === 2 || m.e) for (let i = 0; i < 4; i++) h += `<path d="M${F + 4 + i * 11} ${4 + alea(i) * 10}l${6 - alea(i + 2) * 14} 30 ${-4 + alea(i + 6) * 10} 26 ${-6 + alea(i + 8) * 10} 40" stroke="#efeadd" stroke-width="${2.2 + alea(i + 4) * 2.4}" stroke-linejoin="round" fill="none" opacity=".92"/>`;
    h += `<path d="M${X} ${y}v${-g}h${L - 8}q9 ${g * .2} 8 ${g * .5}t-5 ${g * .5}Z" fill="#120c07"/>`; for (let x = X + 6; x < F - 8; x += 24) h += `<path d="M${x} ${y}v${-g + 1}h9v${g - 1}" stroke="#7d5a34" stroke-width="2.2" fill="none"/>`;
    if (m.dit === 2) for (let i = 0; i < 9; i++) h += `<circle cx="${F - 12 + alea(i + 11) * 22}" cy="${y - 2 - alea(i + 15) * (g - 5)}" r="1.200" fill="#ffd76a"/>`;
    if (m.e) { const w = 16 + 52 * k; h += `<path d="M${F - 6} ${y + 6}q${w * .5} ${-12 - 18 * k} ${w} ${-20 - 26 * k}q6 ${10 + 14 * k} ${-w * .2} ${22 + 18 * k}t${-w * .8} ${8 + 6 * k}Z" fill="url(#lor)" stroke="#fff2b8" stroke-width=".8"/>`; for (let i = 0; i < 14 * k; i++) h += `<circle cx="${F + alea(i + 70) * w}" cy="${y - 34 * k * alea(i + 80)}" r="1.400" fill="#fff6cf"/>`; }
    h += `<circle cx="${F - 14}" cy="${y - g * .55}" r="13" fill="url(#llu)"/><g transform="translate(${F - 20} ${y - 1})" fill="#e7c48d"><circle cx="0" cy="-12.500" r="2.300"/><path d="M-2.200-10h4.200l1.600 5-1 5H-2.200Z"/><path d="M1-9l7-5" stroke="#e7c48d" stroke-width="1.400"/><path d="M5-16.500q4 1 5.500 5" stroke="#c9c6bf" stroke-width="1.600" fill="none"/></g>`;
    return `<svg class="coupe" viewBox="0 0 320 100" aria-hidden="true"><defs><linearGradient id="lro" x2="1"><stop stop-color="#7a6b57"/><stop offset="1" stop-color="#4c4034"/></linearGradient><linearGradient id="lor" y2="1"><stop stop-color="#ffe79a"/><stop offset="1" stop-color="#c98a1c"/></linearGradient><radialGradient id="llu"><stop stop-color="#ffc766" stop-opacity=".75"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient></defs><rect width="320" height="100" fill="#d9c39a"/><path d="M0 62h${X}v38H0Z" fill="#6f7a3a"/><path d="M${X - 6} 100V34q4-22 22-34h242v100Z" fill="url(#lro)"/>${h}<path d="M${X - 7} 62V${y - g - 5}h13v5h-5V62Z" fill="#b9a67f"/></svg>`;
  },
  cleMine(j, b) { const m = b.mi, Z = j.gites[m.v]; return [j.mineurs(b).length, m.p >> 1, m.dit, m.e, m.ch * 12 | 0, Z ? Z.or / 12 | 0 : 0, m.e === 1 ? j.bloqueOr(b) : ''].join(); },
  ficheMine(j, b, ligne) {
    const m = b.mi, Z = j.gites[m.v], n = j.mineurs(b).length, N = j.placesMine(b), fer = Math.round(m.part * 10), nf = Z && j.nomFilon(Z); let h = this.coupe_(j, b);
    if (m.e === 1) { h += `<p class="dore">Filon ${this.de_(nf[0])}</p>`; if (m.ch) h += `<div class="recrue">${this.couronne_()}<div><b>La mine d’or s’ouvre</b><small>Plus il y a de mineurs, plus vite c’est fait</small></div></div>`; else h += ligne('mineOr', 'Ouvrir la mine d’or', 'Un lavoir, des toisons, deux mineurs de plus : l’or coule à flots, jusqu’à la dernière paillette', PRIX_OR, 'mine:ouvrir', j.bloqueOr(b)).replace('<button ', '<button class="embellir" '); h += `<p>${nf[1]}</p>`; }
    else if (m.e === 2) { const k = Z.or / Z.max; h += `<p class="dore">Filon ${this.de_(nf[0])}</p><div class="veine" style="--v:${(k * 100).toFixed(0)}%"><i></i></div><p>${k > .66 ? 'Le filon est encore large.' : k > .33 ? 'Le filon s’amincit.' : 'Il ne reste qu’un filet d’or.'} Quand il sera vide, la mine rendra de nouveau de la pierre et du fer.</p><p>${nf[1]}</p>`; }
    else { const [, a, c] = j.lireRoche(b.x, b.z); h += `<p><b>${['', 'Du quartz blanc apparaît au fond de la galerie.', 'Des paillettes d’or brillent dans les gravats !', 'La galerie s’enfonce.'][m.dit] || a + '.'}</b> ${m.dit === 2 ? 'Encore un effort.' : m.dit === 1 ? 'L’or aime le quartz.' : c}</p><p>Sur dix paniers, ${10 - fer} de pierre et ${fer} de fer.</p>`; }
    return h + `<div class="bras"><div><span class="coin">${medaille('mine')}</span><b>Mineurs</b><button data-a="mine:moins" aria-label="Un mineur de moins"${n ? '' : ' disabled'}>−</button><em>${n}/${N}</em><button data-a="mine:plus" aria-label="Un mineur de plus"${n < N ? '' : ' disabled'}>+</button></div></div>`;
  },
  de_(n) { return (/^[AEIOUYÉH]/.test(n) ? 'd’' : 'de ') + n; },
  couronne_() { return couronne('<path d="M3 9.200C6.200 4.600 11 2.600 16.800 3.200c2 .3 3.500 1 4.600 2.200-3.200-.5-6-.2-8.400 1l1.500 1.700-1.800 1.600-1.600-1.800C7.900 9 5.400 9.300 3 9.200Z"/><path d="M10.300 9.700 12 11.600 5 21.200c-1.100.9-2.900-.7-2.200-2Z"/>'); },
  agirMine(a, b) {
    const j = this.jeu, k = a.slice(5); let ok = false; if (k === 'ouvrir') ok = j.ouvrirOr(b); else ok = j.affecterMine(b, k === 'plus' ? 1 : -1); this.son.jouer(ok ? 'ordreCiv' : 'non'); if (!ok && k === 'plus') this.message('Personne n’est disponible pour le moment.'); if (ok && k === 'ouvrir') this.message('Les mineurs élargissent la galerie et montent le lavoir.', 'or'); this.cleMenu = ''; this.peindreMenu();
  },

  // la petite carte garde les indices repérés : une marque blanche pour le quartz, rouille pour le fer, et l'or qui brille
  indices_(x, j, X, Z) {
    const los = (u, v, r, c) => { x.save(); x.translate(X(u), Z(v)); x.rotate(.785); x.fillStyle = '#1a0f09'; x.fillRect(-r - 1, -r - 1, 2 * r + 2, 2 * r + 2); x.fillStyle = c; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); }, M = j.batis.filter(b => b.genre === 'mine' && b.mi);
    for (const q of j.gites || []) if (q.vu && q.k && !M.some(b => Math.hypot(b.x - q.x, b.z - q.z) < 16)) los(q.x, q.z, 2.6, q.k === 'fer' ? '#cf5a2c' : '#fbf8ee'); for (const b of M) if (b.mi.e) los(b.x, b.z, 4.2, '#ffcf4a');
  },

  /* ----- quand la roche parle ----- */
  conter_(titre, texte, vers) { const E = $('recit'); E.querySelector('.tete')?.remove(); E.classList.remove('visage'); E.classList.add('filon'); E.children[0].textContent = titre; E.children[1].textContent = texte.replace(/ ([!?:;»])/g, ' $1').replace(/« /g, '« '); E.hidden = false; this.recitVers = vers || null; clearTimeout(this.recT); this.recT = setTimeout(() => { E.hidden = true; }, 15000); },
  // toucher le récit mène à la mine
  suivreRecit() { const v = this.recitVers; this.recitVers = null; if (!v) return; this.lacher(); this.viser(v[0], v[1]); const b = this.jeu.batis.find(b => b.genre === 'mine' && Math.hypot(b.x - v[0], b.z - v[1]) < 3); if (b) this.ouvrirBati(b); },
  evtFilon(k, o) {
    if (k !== 'filon') return false; const [x, z, , quoi, n] = o, j = this.jeu, b = j.batis.find(b => b.genre === 'mine' && Math.hypot(b.x - x, b.z - z) < 3), F = FILONS[(Math.max(1, n) - 1) % FILONS.length], e = this.ecran(x, terrain(x, z) + 1, z), vu = !!e && e[0] > 0 && e[0] < this.W && e[1] > 0 && e[1] < this.H; this.cleMenu = '';
    if (quoi === 'trouve') {
      this.conter_(`Un filon d’or ! Le filon ${this.de_(F[0])}`, F[1] + ' Touche ici pour rejoindre la mine.', [x, z]); this.fete_ = { b, x, z, t: 0, T: 4.2, vu }; this.son.jouer('chute', x, z); this.son.jouer('eclat', x, z); this.son.jouer('cor'); setTimeout(() => this.son.jouer('hourra', x, z), 700); for (let i = 0; i < 6; i++) this.son.lyre?.([0, 2, 4, 5, 7, 9][i], .6, .5 + i * .13); navigator.vibrate?.([30, 60, 30, 60, 90]);
      this.fx.boum(x - Math.sin(b?.ry || 0) * 3, terrain(x, z), z - Math.cos(b?.ry || 0) * 3, 12); this.fx.onde(x, z, 7.8, [1.3, .92, .35], 1.2); this.pings.push({ p: [x, z], t: 0 });
    } else if (quoi === 'ouverte') { this.message(`La mine d’or est ouverte : le filon ${this.de_(F[0])} est à toi !`, 'or'); this.fete_ = { b, x, z, t: 0, T: 2.2 }; this.son.jouer('eclat', x, z); this.son.jouer('hourra', x, z); this.fx.onde(x, z, 7.8, [1.3, .92, .35], 1.4); }
    else if (quoi === 'epuise') { const r = j.rumeur(); this.conter_(`Le filon ${this.de_(F[0])} est vide`, 'La dernière paillette est sortie. La mine rend de nouveau de la pierre et du fer.' + (r ? ` Les anciens parlent de quartz blanc ${r.vent} de la cité.` : ''), [x, z]); this.son.jouer('chute', x, z); }
    else if (quoi === 'seisme') { this.conter_('La terre a tremblé', `Homère appelle Poséidon « l’ébranleur de la terre ». Une falaise vient de s’ouvrir ${vent(x - j.donjon.x, z - j.donjon.z)} de la cité : on y voit du quartz tout neuf.`, brume.connu(x, z) ? [x, z] : null); j.secousse = Math.max(j.secousse || 0, 1); this.son.jouer('chute'); this.fx.boum(x, terrain(x, z), z, 34); }
    return true;
  },
  majMineur(dt) {
    const j = this.jeu, D = this.fete_; if (D) { // l'or jaillit, et le temps retient son souffle
      D.t += dt; if (D.vu) { const l = D.t < 1.3 ? .30 : 1; if (l !== D.l) { D.l = l; j.lent = l; } } const ry = D.b?.ry || 0, s = Math.sin(ry), c = Math.cos(ry), k = 1 - D.t / D.T; const X = D.x - s * 3.2, Z = D.z - c * 3.2, Y = terrain(D.x, D.z);
      const l = j.lent || 1; if (!D.feu) { D.feu = 1; for (let i = 0; i < 3; i++) this.fx.grain(X + s * 5, Y + 1.8 + i, Z + c * 5, 0, .4, 0, 1 + i * .5, 0, 6 + i * 2, 12 + i * 3, 1.2, .62, .08, .55); }
      for (D.n = (D.n || 0) + 330 * k * dt * l; D.n >= 1; D.n--) { const u = R() - .5, v = R() * 5.5, q = R(); this.fx.grain(X + s * 3.6 + c * u * 2, Y + .5 + R(), Z + c * 3.6 - s * u * 2, s * v + c * u * 7, 5 + R() * 7, c * v - s * u * 7, 1.3 + R() * .8, -10, .12 + q * q * .30, .08, q > .8 ? 1.28 : .82, q > .8 ? .80 : .33 + R() * .12, q > .8 ? .22 : .02, 1.6); }
      if (R() < k * dt * 20) { const u = (R() - .5) * 7, v = R() * 6; this.fx.reflet(X + s * v + c * u, Y + .4 + R() * 3.4, Z + c * v - s * u, 1.0 + R() * 1.7); } if (D.t > D.T) { if (D.l < 1) j.lent = 1; this.fete_ = null; }
    }
    if ((this.rocT = (this.rocT || 0) - dt) > 0 || !j.gites || j.gb) return; this.rocT = .45; const C = this.cam;
    // le quartz accroche la lumière : un éclat, de temps en temps, là où il affleure
    if (uni.nuit.value < .4) { const V = j.gites.filter(q => q.k === 'quartz' && Math.hypot(q.x - C.x, q.z - C.z) < 26 + C.d * .8 && brume.connu(q.x, q.z)), q = V[R() * V.length | 0]; if (q) { const e = 3.4 + R() * 1.4, u = (R() - .5) * 9; this.fx.reflet(q.lx - Math.sin(q.ry) * e + Math.cos(q.ry) * u, terrain(q.lx, q.lz) + .8 + R() * 7, q.lz - Math.cos(q.ry) * e - Math.sin(q.ry) * u, .55 + C.d * .006); } }
    if (j.t > 18) for (const q of j.gites) if (q.k && !q.vu && brume.connu(q.x, q.z)) { if (!j.gites.some(p => p.k === q.k && p.vu) && !j.gites.some(p => p.pris)) { if (this.dirT > j.t) continue; this.dirT = j.t + 14; this.message(PARLE[q.k], 'or'); } q.vu = 1; }
  },
};
