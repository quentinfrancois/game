// L'accueil : le monde grec tout entier, immobile sous les yeux. Chaque lieu se touche et se raconte ; Troie se joue.
import { Atlas } from './atlas.js';
import { ANCRES } from './ancres.js';
import { LIEUX_CARTE as LX, ROMAINS, OR_PAR_LIEU } from './lieux.js';
import { HEROS } from './heros.js';
import { DIEUX } from './histoire.js';

const $ = i => document.getElementById(i), tete = (k, c = '') => `<img class="tete ${c}" src="portraits/${k}.webp" alt="" draggable="false">`, fine = t => t.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'), image = k => new URL(`../monde/${k}.webp`, import.meta.url).href;
// l'illustration du lieu ; le temps qu'elle arrive, un gros plan de la carte
const fond = k => { const [x, y] = ANCRES[k], S = 4.6, T = S * 1.125, p = (v, s) => `${Math.min(100, Math.max(0, (v * s - .5) / (s - 1) * 100)).toFixed(1)}%`; return `background-image:url(${image(k)}),url(${image('carte')});background-size:cover,${S * 100}% auto;background-position:50% 45%,${p(x, S)} ${p(y, T)}`; };
const ORDRE = ['olympe', 'sparte', 'mycenes', 'aulis', 'troie', ...Object.keys(LX).filter(k => !LX[k].route)], CLE = 'kleos-lieux', lireVus = () => { try { return new Set(JSON.parse(localStorage.getItem(CLE) || '[]').filter(k => LX[k])); } catch { return new Set(); } };
export const orDesLieux = () => lireVus().size * OR_PAR_LIEU;

export class Accueil {
  constructor(r, o) {
    this.o = o; this.etape = 'attente'; this.pret = false; this.actif = true; this.vus = lireVus(); this.ch = { camp: 1, hero: 'achille', dieu: 'zeus', niv: 1 }; try { Object.assign(this.ch, JSON.parse(localStorage.getItem('kleos-choix') || '{}')); } catch { } if (!HEROS[this.ch.hero]?.jouable) this.ch.hero = 'achille'; this.ch.camp = HEROS[this.ch.hero].camp; delete this.ch.reprise; this.promesse = new Promise(ok => this.ok = ok);
  }
  async ouvrir() {
    const A = this.A = new Atlas($('atlas'), this.o.dpr); this.etiqueter(); A.maj_ = () => this.placer(); await A.ouvrir(); this.gestes(); $('monde').classList.add('vu'); this.etat('attente'); let der = performance.now(), res = 0; const b = t => { if (!this.actif) return; requestAnimationFrame(b); res += Math.min(100, t - der); der = t; if (res < 30 || this.manuel) return; const dt = Math.min(.1, res / 1000); res = 0; this.pas(dt); }; requestAnimationFrame(b); return this;
  }
  pas(dt) { this.o.son?.ambiance?.({ galop: 0, vite: 0, marche: 0, combat: 0, foret: 0, eau: 0, mer: .45, dist: 60, nuit: 0, feu: 0, pasC: 0, guerre: 0, demo: true, vtrot: 0, trot: 0, panC: 0, panM: 0 }, dt); this.A.pas(dt); }
  taille() { this.A?.taille(); }
  etat(e) { this.etape = e; $('monde').dataset.e = e; }

  /* ----- les noms posés sur la carte ----- */
  etiqueter() {
    const P = k => LX[k].ch === 1 ? 9 : LX[k].ch ? 6 : LX[k].route ? 5 : 1; $('etiquettes').innerHTML = Object.keys(LX).map(k => { const l = LX[k]; return `<button class="pl${l.ch ? ' ch' : ''}${l.ch === 1 ? ' un' : ''}${l.route ? ' rt' : ''}${this.vus.has(k) ? ' vu' : ''}" data-l="${k}">${l.ch ? `<u>${ROMAINS[l.ch]}</u>` : '<i></i>'}<span>${l.nom}</span></button>`; }).join(''); this.lab = [...$('etiquettes').children].map(e => ({ e, k: e.dataset.l, p: P(e.dataset.l) })).sort((a, b) => b.p - a.p); this.compter();
  }
  compter() { const n = this.vus.size, t = Object.keys(LX).length, d = $('decouverts'); d.innerHTML = `<b>${n}<small>/${t}</small></b><span>lieu${n > 1 ? 'x' : ''} découvert${n > 1 ? 's' : ''}${n ? `<br><em>+${n * OR_PAR_LIEU} d’or au départ</em>` : '<br><em>Touche la carte</em>'}</span>`; }
  placer() {
    const A = this.A, s = A.v.s, B = []; for (const q of this.lab) { const [x, y] = A.ecran(q.k), dy = Math.max(12, (ANCRES[q.k][2] || .02) * s * .80 + 3); q.l ??= q.e.querySelector('span').textContent.length * 8.2 + 12; const X = x, Y = y + dy, ok = x > -40 && x < A.W + 40 && Y > -10 && Y < A.H + 20, nu = ok && B.some(b => Math.abs(b[0] - X) < (b[2] + q.l) / 2 && Math.abs(b[1] - Y) < 24); if (ok && !nu) B.push([X, Y, q.l]); q.e.classList.toggle('nu', nu); q.e.style.visibility = ok ? 'visible' : 'hidden'; q.e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; }
    const F = ORDRE.slice(0, 5).map(k => A.ecran(k)); let d = `M${F[0].map(v => v.toFixed(1))}`; for (let i = 1; i < F.length; i++) { const [a, b] = [F[i - 1], F[i]], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, c = i === 1 ? .30 : i === 4 ? .16 : -.22; d += `Q${(mx - (b[1] - a[1]) * c).toFixed(1)},${(my + (b[0] - a[0]) * c).toFixed(1)} ${b.map(v => v.toFixed(1))}`; } $('filTrait').setAttribute('d', d); $('filOmbre').setAttribute('d', d);
  }

  /* ----- un lieu s'ouvre ----- */
  ouvrirLieu(k) {
    const l = LX[k], e = $('fiche'); this.lieu = k; this.A.choisir(k); this.o.son?.jouer?.('page'); const neuf = !this.vus.has(k); if (neuf) { this.vus.add(k); try { localStorage.setItem(CLE, JSON.stringify([...this.vus])); } catch { } this.lab.find(q => q.k === k)?.e.classList.add('vu'); this.compter(); this.o.son?.jouer?.('harpe'); } for (const q of this.lab) q.e.classList.toggle('on', q.k === k);
    const act = l.ch === 1 ? `<button class="grand" data-a="jouer"${this.pret ? '' : ' disabled'}>${this.pret ? 'Jouer' : 'Un instant…'}</button>` : l.ch ? `<p class="tot"><b>Chapitre ${ROMAINS[l.ch]}</b> ${l.titre}, bientôt</p>` : `<p class="tot">${neuf ? `Lieu découvert : <b>+${OR_PAR_LIEU} d’or</b> au départ` : l.route ? `<b>${['', 'Première', 'Deuxième', 'Troisième', 'Quatrième'][l.route]} étape</b> vers Troie` : 'Lieu déjà exploré'}</p>`;
    e.innerHTML = `<figure style="${fond(k)}">${l.ch ? `<u>${ROMAINS[l.ch]}</u>` : ''}</figure><button class="ferme" data-a="fermer" aria-label="Fermer">×</button><div class="corps"><h2>${l.nom}</h2><i>${l.sous}</i><p>${fine(l.txt)}</p>${l.qui.length ? `<div class="gens">${l.qui.map(q => `<button data-q="${q}">${tete(q, HEROS[q].dieu ? 'dieu' : '')}<span>${HEROS[q].nom}</span></button>`).join('')}</div>` : ''}<p class="bio" hidden></p><footer><button data-a="avant" aria-label="Lieu précédent">‹</button>${act}<button data-a="apres" aria-label="Lieu suivant">›</button></footer></div>`;
    const [x] = this.A.ecran(k); e.classList.toggle('gauche', x > innerWidth * .56); e.hidden = false; e.classList.remove('va'); void e.offsetWidth; e.classList.add('va'); $('etape').hidden = true; $('chargement').classList.add('bas'); this.etat('lieu'); if (innerWidth < innerHeight) { const [a, b] = this.A.ecran(k); this.vers(innerWidth / 2 - a, innerHeight * .24 - b); }
  }
  // sur téléphone, la carte glisse pour laisser voir le lieu au-dessus de sa fiche
  vers(dx, dy) { const n = 22; let i = 0; clearInterval(this.gl_); const f = t => 1 - (1 - t) ** 3; let fait = 0; this.gl_ = setInterval(() => { i++; const q = f(i / n); this.A.glisser(dx * (q - fait), dy * (q - fait)); fait = q; if (i >= n) clearInterval(this.gl_); }, 16); }
  fermerLieu() { this.lieu = null; $('fiche').hidden = true; $('chargement').classList.remove('bas'); this.A.choisir(null); for (const q of this.lab) q.e.classList.remove('on'); if (this.pret) this.menu(); else this.etat('attente'); }
  suivant(s) { const i = ORDRE.indexOf(this.lieu); this.ouvrirLieu(ORDRE[(i + s + ORDRE.length) % ORDRE.length]); }
  prete() { this.pret = true; $('chargement').hidden = true; if (this.etape === 'attente') this.menu(); else { const b = $('fiche').querySelector('[data-a=jouer]'); if (b) { b.disabled = false; b.textContent = 'Jouer'; } } }

  /* ----- les panneaux ----- */
  panneau(h, cl = '') { const e = $('etape'); e.className = 'parch ' + cl; e.innerHTML = h; e.hidden = false; $('fiche').hidden = true; $('retourM').hidden = this.etape === 'menu'; }
  menu() {
    this.etat('menu'); this.lieu = null; this.A.choisir(null); const s = this.o.sauvegarde?.();
    this.panneau(`${s ? `<button class="grand" data-a="reprendre">Reprendre</button><small class="sous">${tete(s.hero)}<span>${s.titre}<br>${s.quand}</span></small>` : ''}<button class="${s ? 'moyen' : 'grand'}" data-a="camp">${s ? 'Nouvelle partie' : 'Jouer'}</button>${this.o.ens ? '<button class="moyen" data-a="plusieurs">Jouer à plusieurs</button>' : ''}<div class="rang"><button class="autre" data-a="livre">Le livre</button><button class="autre" data-a="reglages">Réglages</button><a class="autre" href="credits.html">Crédits</a></div>`, 'petit');
  }
  camp() {
    this.etat('camp'); this.A.choisir('troie'); const g = (c, t, d, L) => `<button class="camp" data-a="camp${c}" aria-pressed="${this.ch.camp === c}"><span class="tetes">${L.map(k => tete(k)).join('')}</span><b>${t}</b><small>${d}</small></button>`;
    this.panneau(`<h2>Choisis ton camp</h2><div class="camps">${g(1, 'Les Achéens', 'Prendre la ville que nul n’a prise', ['agamemnon', 'achille', 'ulysse'])}${g(0, 'Les Troyens', 'Sauver la ville et brûler les nefs', ['priam', 'hector', 'penthesilee'])}</div>`, 'large');
  }
  heros() {
    this.etat('heros'); const L = Object.keys(HEROS).filter(k => HEROS[k].jouable && HEROS[k].camp === this.ch.camp); if (!L.includes(this.ch.hero)) this.ch.hero = L[0]; const h = HEROS[this.ch.hero], c = (h.cape || h.tenue).map(v => Math.round(255 * v ** .45));
    this.panneau(`<div class="effigie" style="--c:rgb(${c})">${tete(this.ch.hero)}</div><h2>${h.nom}</h2><i class="titre">${h.titre}</i><div class="qui"><p>${fine(h.bio)}</p><p class="don"><b>${h.don}</b> ${fine(h.donTexte)}</p><p class="don"><b>Force</b> ${h.forces}</p></div><div class="rangee">${L.map(k => `<button data-h="${k}" aria-pressed="${k === this.ch.hero}" title="${HEROS[k].nom}">${tete(k)}<span>${HEROS[k].nom}</span></button>`).join('')}</div><button class="grand" data-a="dieu">Jouer ${h.nom}</button>`, 'large');
  }
  dieu() {
    this.etat('dieu'); const L = Object.keys(DIEUX).filter(k => DIEUX[k].camp === undefined || DIEUX[k].camp === this.ch.camp); if (!L.includes(this.ch.dieu)) this.ch.dieu = L[0]; const k = this.ch.dieu, d = DIEUX[k], h = HEROS[k], c = (h.aura || h.tenue).map(v => Math.round(200 * v ** .6));
    this.panneau(`<div class="effigie dieu" style="--c:rgb(${c})">${tete(k)}</div><h2>${h.nom} veille sur toi</h2><i class="titre">${h.titre}</i><div class="qui"><p>${fine(h.bio)}</p><p class="don"><b>${d.pouvoir}</b> ${fine(d.texte || d.role)}</p></div><div class="rangee">${L.map(q => `<button data-d="${q}" aria-pressed="${q === k}">${tete(q, 'dieu')}<span>${DIEUX[q].nom}</span></button>`).join('')}</div><div id="niveaux" role="group" aria-label="Difficulté">${['Soldat', 'Héros', 'Demi-dieu'].map((n, i) => `<button data-n="${i}" aria-pressed="${i === this.ch.niv}">${n}</button>`).join('')}</div><button class="grand" data-a="${this.ch.camp ? 'depart' : 'partir'}">${this.ch.camp ? 'Continuer' : 'Défendre Troie'}</button>`, 'large');
  }
  // comment commencer : tout bâtir depuis la plage, ou trouver sa cité déjà debout
  depart() {
    this.etat('ancrage'); const n = this.ch.depart === 'nefs', c = (k, t, d) => `<button class="camp depart" data-a="d-${k}" aria-pressed="${(k === 'nefs') === n}"><img src="monde/depart-${k}.webp" alt="" draggable="false"><b>${t}</b><small>${d}</small></button>`;
    this.panneau(`<h2>Comment veux-tu commencer ?</h2><div class="camps departs">${c('nefs', 'Débarquer', 'Deux nefs touchent la plage : tes habitants dans l’une, ton héros et ses soldats dans l’autre. Tu bâtis tout.')}${c('cite', 'Une cité déjà bâtie', 'Un palais, des maisons, des champs et des remparts t’attendent. Tu gouvernes tout de suite.')}</div><button class="grand" data-a="partir">Voguer vers Troie</button>`, 'large');
  }
  /* ----- à plusieurs : l'un crée la partie, les autres tapent son code ----- */
  plusieurs(msg) { this.o.ens.mode && this.o.ens.quitter(); this.etat('salon'); this.ici = 'choix'; this.A.choisir('troie'); this.panneau(`<h2>Jouer à plusieurs</h2><p class="mot${msg ? ' erreur' : ''}">${msg || 'Bâtissez la même cité, chacun sur son écran. L’un s’occupe des chantiers, l’autre mène l’armée. Jusqu’à quatre joueurs, avec internet.'}</p><button class="grand" data-a="creer">Créer la partie</button><button class="moyen" data-a="rejoindre">Rejoindre avec un code</button>`, 'large'); }
  async creerSalon() { this.panneau('<h2>Un instant…</h2><p class="mot">Les hérauts partent à travers la Grèce.</p>', 'large'); try { await this.o.ens.creer(); this.ici = 'hote'; this.salon(); } catch { this.plusieurs('Connexion impossible. Vérifie internet et réessaie.'); } }
  salon() { if (this.etape !== 'salon' || this.lance) return; const E = this.o.ens, s = this.o.sauvegarde?.(); if (this.ici === 'hote') this.panneau(`<h2>Ta partie</h2><p class="mot">Sur les autres appareils : « Jouer à plusieurs », « Rejoindre », puis ce code. On peut aussi arriver en cours de partie.</p><div class="code">${E.code}</div><div class="joueurs">${[0, 1, 2, 3].map(i => `<i class="${i < E.n ? 'la' : ''}"></i>`).join('')}</div><p class="mot">${E.n > 1 ? `${E.n} joueurs sont là.` : 'Tu peux commencer sans attendre.'}</p>${s ? '<button class="grand" data-a="reprendre">Reprendre ma partie</button><button class="moyen" data-a="camp">Nouvelle partie</button>' : '<button class="grand" data-a="camp">Nouvelle partie</button>'}`, 'large'); else if (this.ici === 'invite') this.panneau(`<h2>Te voilà dans la partie ${E.code}</h2><div class="joueurs">${[0, 1, 2, 3].map(i => `<i class="${i < E.n ? 'la' : ''}"></i>`).join('')}</div><p class="mot">${this.patience ? 'Un moment décisif se joue. Tu entreras dès qu’il sera passé.' : 'La partie commence dès que l’autre joueur la lance.'}</p>`, 'large'); }
  patienter() { this.patience = true; this.salon(); }
  saisir(code = '', msg = '') { this.ici = 'code'; this.saisie = code; this.panneau(`<h2>Rejoindre</h2><p class="mot${msg ? ' erreur' : ''}">${msg || 'Tape le code affiché sur l’autre appareil.'}</p><div class="code">${(code + '····').slice(0, 4)}</div><div class="touches">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '←'].map(k => k ? `<button data-k="${k}">${k}</button>` : '<span></span>').join('')}</div>`, 'large'); }
  async entrer(code) { this.panneau(`<h2>Partie ${code}</h2><p class="mot">On frappe à la porte…</p>`, 'large'); try { await this.o.ens.rejoindre(code); this.ici = 'invite'; this.patience = false; this.salon(); } catch (e) { this.saisir('', e.message); } }
  touche(k) { const c = k === '←' ? this.saisie.slice(0, -1) : (this.saisie + k).slice(0, 4); c.length === 4 && k !== '←' ? this.entrer(c) : this.saisir(c); }
  partir(o) { this.lance = true; this.etat('depart'); try { localStorage.setItem('kleos-choix', JSON.stringify(this.ch)); } catch { } $('etape').hidden = true; $('retourM').hidden = true; $('fiche').hidden = true; this.A.choisir('troie'); this.o.son?.jouer?.('cor'); setTimeout(() => $('voile').classList.add('plein'), 700); setTimeout(() => this.ok(o || { ...this.ch }), 1700); }
  fermer() { this.actif = false; $('monde').hidden = true; $('etiquettes').innerHTML = ''; this.A.fermer(); }
  clic(e) {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; if (b.dataset.q) { const h = HEROS[b.dataset.q], p = $('fiche').querySelector('.bio'), on = b.classList.contains('on'); for (const x of b.parentNode.children) x.classList.remove('on'); p.hidden = on; if (!on) { b.classList.add('on'); p.innerHTML = `<b>${h.titre}.</b> ${fine(h.bio)}`; } return this.o.son?.jouer?.('touche'); }
    if (a !== 'avant' && a !== 'apres') this.o.son?.jouer?.('touche'); if (b.dataset.k) return this.touche(b.dataset.k); if (a === 'creer') return this.creerSalon(); if (a === 'rejoindre') return this.saisir(); if (b.dataset.h) { this.ch.hero = b.dataset.h; return this.heros(); } if (b.dataset.d) { this.ch.dieu = b.dataset.d; return this.dieu(); } if (b.dataset.n) { this.ch.niv = +b.dataset.n; for (const x of $('niveaux').children) x.setAttribute('aria-pressed', x === b); return; }
    if (a === 'camp' || a === 'jouer') this.camp(); else if (a === 'camp1' || a === 'camp0') { this.ch.camp = +a.slice(4); this.heros(); } else if (a === 'dieu') this.dieu(); else if (a === 'depart') this.depart(); else if (a === 'd-nefs' || a === 'd-cite') { this.ch.depart = a.slice(2); this.depart(); } else if (a === 'partir') this.partir(); else if (a === 'reprendre') this.partir({ reprise: true }); else if (a === 'reglages') this.o.reglages?.(); else if (a === 'livre') this.o.livre?.(); else if (a === 'plusieurs') this.plusieurs(); else if (a === 'fermer') this.fermerLieu(); else if (a === 'avant') this.suivant(-1); else if (a === 'apres') this.suivant(1);
  }
  retour() { const E = this.o.ens; if (this.etape === 'ancrage') this.dieu(); else if (this.etape === 'dieu') this.heros(); else if (this.etape === 'heros') this.camp(); else if (this.etape === 'camp' && E?.mode === 1) { this.etat('salon'); this.ici = 'hote'; this.salon(); } else if (this.etape === 'salon' && this.ici !== 'choix') this.plusieurs(); else { E?.mode && E.quitter(); this.menu(); } }

  /* ----- le doigt promène la carte ----- */
  gestes() {
    const t = $('atlas'), P = new Map(); let bouge = 0, ec = 0; const libre = () => this.actif && ['menu', 'attente', 'lieu'].includes(this.etape); t.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) bouge = 0; ec = 0; t.setPointerCapture?.(e.pointerId); });
    t.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p || !libre()) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; bouge += Math.abs(dx) + Math.abs(dy); if (P.size === 1) { if (bouge > 7) this.A.glisser(dx, dy); } else { const [a, b] = [...P.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ec) this.A.zoomer(q / ec, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); ec = q; } });
    const fin = e => { if (!P.delete(e.pointerId)) return; ec = 0; if (!libre() || bouge > 9 || e.type !== 'pointerup') return; let m = 1e9, k = null; for (const q of this.lab) { const [x, y] = this.A.ecran(q.k), r = Math.max(30, (ANCRES[q.k][2] || .02) * this.A.v.s), d = Math.hypot(x - e.clientX, y - e.clientY) / r; if (d < m) { m = d; k = q.k; } } if (m < 1.15) this.ouvrirLieu(k); else if (this.etape === 'lieu') this.fermerLieu(); };
    t.addEventListener('pointerup', fin); t.addEventListener('pointercancel', fin); t.addEventListener('wheel', e => { e.preventDefault(); if (libre()) this.A.zoomer(Math.exp(-e.deltaY * .0012), e.clientX, e.clientY); }, { passive: false });
    $('etiquettes').onclick = e => { const b = e.target.closest('[data-l]'); if (b && libre()) this.ouvrirLieu(b.dataset.l); }; $('etape').onclick = $('fiche').onclick = e => this.clic(e); $('retourM').onclick = () => this.retour(); let x0 = null; $('fiche').addEventListener('touchstart', e => { x0 = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true }); $('fiche').addEventListener('touchend', e => { if (!x0) return; const dx = e.changedTouches[0].clientX - x0[0], dy = e.changedTouches[0].clientY - x0[1]; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) this.suivant(dx < 0 ? 1 : -1); }, { passive: true });
  }
}
