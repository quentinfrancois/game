// L'accueil : deux colosses gardent une gorge, immobiles tant qu'on ne choisit rien, et les menus sont du texte posé sur l'image, qui apparaît en fondu.
// On choisit son camp en touchant sa statue, on se prépare sur une seule page, et l'on part. La carte du monde se déplie à la demande.
import { Atlas } from './atlas.js';
import { ANCRES } from './ancres.js';
import { LIEUX_CARTE as LX, ROMAINS, OR_PAR_LIEU } from './lieux.js';
import { HEROS } from './heros.js';
import { actualiser, motMaj } from './actualiser.js';
import { DIEUX } from './histoire.js';
import { CHAP, retenirChapitre } from './chapitre.js';
import { Composer } from './composer.js';

const $ = i => document.getElementById(i), tete = (k, c = '') => `<img class="tete ${c}" src="portraits/${k}.webp" alt="" draggable="false">`, fine = t => t.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'), image = k => new URL(`../monde/${k}.webp?v=3`, import.meta.url).href;
// le nom d'un don en clair, sans le dire deux fois quand la phrase commence par lui
const gras = (n, t) => t.startsWith(n) ? `<b>${n}</b>${t.slice(n.length)}` : `<b>${n}</b> ${t}`;
// l'illustration du lieu ; le temps qu'elle arrive, un gros plan de la carte. VISEE : la hauteur à garder quand l'image est coupée (les têtes, surtout)
const VISEE = { rhodes: 4, lerne: 12, ceto: 12, phlegra: 10, crete: 22, sirenes: 22, midas: 26, chimere: 24, thebes: 34, naxos: 60, cyclope: 88 };
const fond = k => { const [x, y] = ANCRES[k], S = 4.6, T = S * 1.125, p = (v, s) => `${Math.min(100, Math.max(0, (v * s - .5) / (s - 1) * 100)).toFixed(1)}%`; return `background-image:url(${image(k)}),url(${image('carte')});background-size:cover,${S * 100}% auto;background-position:50% ${VISEE[k] ?? 45}%,${p(x, S)} ${p(y, T)}`; };
const ORDRE = ['olympe', 'sparte', 'mycenes', 'aulis', 'troie', ...Object.keys(LX).filter(k => !LX[k].route)], CLE = 'kleos-lieux', lireVus = () => { try { return new Set(JSON.parse(localStorage.getItem(CLE) || '[]').filter(k => LX[k])); } catch { return new Set(); } };
export const orDesLieux = () => lireVus().size * OR_PAR_LIEU;

// le mode test : aucun choix à faire, on arrive dans la cité assiégée avec le dernier héros achéen choisi
export const essai = c => ({ mode: 'essai', chap: 1, camp: 1, depart: 'cite', hero: HEROS[c.hero]?.jouable && HEROS[c.hero].camp === 1 ? c.hero : 'achille', dieu: DIEUX[c.dieu] && DIEUX[c.dieu].camp !== 0 ? c.dieu : 'zeus', niv: c.niv ?? 1 });

export class Accueil {
  constructor(r, o) {
    this.o = o; this.etape = 'attente'; this.pret = false; this.actif = true; this.vus = lireVus(); this.ch = { camp: 1, hero: 'achille', dieu: 'zeus', niv: 1, chap: 1 }; try { Object.assign(this.ch, JSON.parse(localStorage.getItem('kleos-choix') || '{}')); } catch { } if (!HEROS[this.ch.hero]?.jouable) this.ch.hero = 'achille'; this.ch.camp = HEROS[this.ch.hero].camp; delete this.ch.reprise; this.promesse = new Promise(ok => this.ok = ok);
  }
  /* ----- la gorge aux colosses : elle vit sur son propre fil (lancé dès la page) et ne connaît pas les à-coups du chargement ----- */
  async ouvrir(relance) {
    this.gorge(); $('etape').onclick = $('fiche').onclick = e => this.clic(e); $('retourM').onclick = () => this.retour(); $('monde').classList.toggle('relance', !!relance); let der = performance.now(); this.air_ = setInterval(() => { const t = performance.now(), dt = Math.min(.3, (t - der) / 1000); der = t; this.pas(dt); }, 100);
    if (relance) { this.etat('depart'); this.viser('charge'); this.annoncer(); } else if (this.revenir_()) this.atelier(); else this.menu(); await Promise.race([this.gorge_, new Promise(ok => setTimeout(ok, 2500))]); return this;
  }
  gorge() {
    const G = window.gorge || {}, vu = () => $('monde').classList.add('vu'), secours = async () => { // pas de fil à part sur cet appareil : la même scène, ici
      const c = $('gorge'), n = c.cloneNode(); c.replaceWith(n); try { const { Canyon } = await import('./canyon.js'), S = new Canyon(n, new URL('../canyon/', import.meta.url).href), L = () => S.taille(innerWidth, innerHeight + (window.BAS || 0), window.gorge?.dpr || 1); L(); await S.ouvrir(); if (!this.actif) return S.fermer(); let der = performance.now(), res = 0; const b = t => { if (!this.actif) return; requestAnimationFrame(b); res += Math.min(100, t - der); der = t; if (res < 30 || this.G?.arret) return; S.pas(Math.min(.1, res / 1000)); res = 0; }; requestAnimationFrame(b); this.G = { taille: L, viser: (a, c) => S.viser(a, c), dormir: v => { this.G.arret = v; }, eveiller: () => S.eveiller(), fermer: () => S.fermer() }; if (this.but_) S.viser(...this.but_); if (this.pret) S.eveiller(); } catch (e) { console.error(e); n.classList.add('panne'); } vu(); };
    this.gorge_ = G.pret ? G.pret.then(ok => { if (!ok) return secours(); const w = G.w, d = m => w.postMessage(m); this.G = { taille: () => d({ t: 'taille', W: innerWidth, H: innerHeight + (window.BAS || 0), dpr: G.dpr }), viser: (but, camp) => d({ t: 'viser', but, camp }), dormir: v => d({ t: 'dormir', v }), eveiller: () => d({ t: 'eveiller' }), fermer: () => d({ t: 'fermer' }) }; this.G.taille(); { const G_ = this.G, battre = t => { if (this.G !== G_ || this.fini_) return; requestAnimationFrame(battre); if (!document.hidden) d({ t: 'tic', h: performance.timeOrigin + t }); }; requestAnimationFrame(battre); } if (this.but_) this.G.viser(...this.but_); if (this.pret) this.G.eveiller(); vu(); }) : secours();
  }
  revenir_() { try { const v = sessionStorage.getItem('kleos-atelier'); sessionStorage.removeItem('kleos-atelier'); return !!v; } catch { return false; } }
  viser(but, camp = -1) { this.but_ = [but, camp]; this.G?.viser(but, camp); }
  // la musique seule, et un oiseau de temps en temps : ni eau ni vent. Sur la carte, la mer se devine
  pas(dt) { const m = this.A && $('monde').classList.contains('carte'); this.o.son?.ambiance?.({ galop: 0, vite: 0, marche: 0, combat: 0, foret: m ? 0 : .22, eau: 0, air: 0, mer: m ? .16 : 0, dist: 60, nuit: 0, feu: 0, pasC: 0, guerre: 0, demo: true, vtrot: 0, trot: 0, panC: 0, panM: 0 }, dt); }
  taille() { this.G?.taille(); this.A?.taille(); }
  etat(e) { this.etape = e; $('monde').dataset.e = e; $('retourM').hidden = ['attente', 'menu', 'depart'].includes(e); }

  /* ----- la carte du monde, dépliée seulement quand on la demande ----- */
  async carte() {
    this.etat('carte'); this.cacher(); $('monde').classList.add('carte'); this.viser('camp'); if (!this.A) { const A = this.A = new Atlas($('atlas'), this.o.dpr); this.etiqueter(); A.maj_ = () => this.placer(); this.gestes(); await A.ouvrir(); let der = performance.now(), res = 0; const b = t => { if (!this.actif) return; requestAnimationFrame(b); res += Math.min(100, t - der); der = t; if (res < 30 || !$('monde').classList.contains('carte')) return; A.pas(Math.min(.1, res / 1000)); res = 0; }; requestAnimationFrame(b); } $('monde').classList.add('carteVue'); clearTimeout(this.tG); this.tG = setTimeout(() => $('monde').classList.contains('carte') && this.G?.dormir(true), 900);
  }
  plier() { clearTimeout(this.tG); this.G?.dormir(false); this.A?.choisir(null); this.lieu = null; $('fiche').hidden = true; for (const q of this.lab || []) q.e.classList.remove('on'); $('monde').classList.remove('carte', 'carteVue'); }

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
    const act = l.ch === 1 || l.ch === 2 ? `<button class="aller" data-a="jouer${l.ch}">Jouer</button>` : l.ch ? `<p class="tot"><b>Chapitre ${ROMAINS[l.ch]}</b> ${l.titre}, bientôt</p>` : `<p class="tot">${neuf ? `Lieu découvert : <b>+${OR_PAR_LIEU} d’or</b> au départ` : l.route ? `<b>${['', 'Première', 'Deuxième', 'Troisième', 'Quatrième'][l.route]} étape</b> vers Troie` : 'Lieu déjà exploré'}</p>`;
    e.innerHTML = `<figure style="${fond(k)}">${l.ch ? `<u>${ROMAINS[l.ch]}</u>` : ''}</figure><button class="ferme" data-a="fermer" aria-label="Fermer">×</button><div class="corps"><h2>${l.nom}</h2><i>${l.sous}</i><p>${fine(l.txt)}</p>${l.qui.length ? `<div class="gens">${l.qui.map(q => `<button data-q="${q}">${tete(q, HEROS[q].dieu ? 'dieu' : '')}<span>${HEROS[q].nom}</span></button>`).join('')}</div>` : ''}<p class="bio" hidden></p><footer><button data-a="avant" aria-label="Lieu précédent">‹</button>${act}<button data-a="apres" aria-label="Lieu suivant">›</button></footer></div>`;
    e.hidden = false; e.classList.remove('va'); void e.offsetWidth; e.classList.add('va'); this.etat('lieu'); { const [a, b] = this.A.ecran(k), haut = innerWidth < innerHeight; if (haut) this.vers(innerWidth / 2 - a, innerHeight * .24 - b); else if (a > innerWidth - e.offsetWidth - 90) this.vers(innerWidth - e.offsetWidth - 170 - a, 0); }
  }
  // sur téléphone, la carte glisse pour laisser voir le lieu au-dessus de sa fiche
  vers(dx, dy) { const n = 22; let i = 0; clearInterval(this.gl_); const f = t => 1 - (1 - t) ** 3; let fait = 0; this.gl_ = setInterval(() => { i++; const q = f(i / n); this.A.glisser(dx * (q - fait), dy * (q - fait)); fait = q; if (i >= n) clearInterval(this.gl_); }, 16); }
  fermerLieu() { this.lieu = null; $('fiche').hidden = true; this.A.choisir(null); for (const q of this.lab) q.e.classList.remove('on'); this.etat('carte'); }
  suivant(s) { const i = ORDRE.indexOf(this.lieu); this.ouvrirLieu(ORDRE[(i + s + ORDRE.length) % ORDRE.length]); }
  // le jeu est prêt : si l'on attendait déjà, on part aussitôt
  prete() { this.pret = true; this.G?.eveiller(); $('chargement').classList.add('fini'); let sal = 0; try { sal = sessionStorage.getItem('kleos-salon'); sessionStorage.removeItem('kleos-salon'); } catch { } if (this.attend) this.voguer(this.attend); else if (sal && this.etape === 'menu') this.plusieurs(); }

  /* ----- les menus : du texte sur l'image, qui apparaît en fondu, toujours de la même façon ----- */
  poser(cl, h, meme) {
    const e = $('etape'), met = () => { this.tP = 0; const COL = '.defile,.trois,.trois>section', y = meme ? [...e.querySelectorAll(COL)].map(d => d.scrollTop) : [], X = meme ? [...e.querySelectorAll('.rangee')].map(r => r.scrollLeft) : []; e.className = cl + (meme ? ' pose' : ''); e.innerHTML = h; e.hidden = false; if (meme) { e.querySelectorAll(COL).forEach((d, i) => { d.scrollTop = y[i] || 0; }); e.querySelectorAll('.rangee').forEach((r, i) => { r.scrollLeft = X[i] || 0; }); } else [...e.querySelectorAll('.f,.salon>.defile>*')].forEach((q, i) => q.style.setProperty('--i', i)); for (const r of e.querySelectorAll('.rangee')) { const b = r.querySelector('[aria-pressed=true]'); if (b && (b.offsetLeft < r.scrollLeft || b.offsetLeft + b.offsetWidth > r.scrollLeft + r.offsetWidth)) r.scrollLeft = b.offsetLeft - r.offsetWidth / 2 + b.offsetWidth / 2; } };
    clearTimeout(this.tP); if (meme && !this.tP || e.hidden || !e.firstChild) met(); else { e.classList.add('part'); this.tP = setTimeout(met, 280); }
  }
  cacher() { const e = $('etape'); clearTimeout(this.tP); e.classList.add('part'); this.tP = setTimeout(() => { this.tP = 0; e.hidden = true; e.innerHTML = ''; }, 280); }
  menu() {
    this.decor_(null); this.plier(); this.etat('menu'); this.viser('menu'); const s = this.o.sauvegarde?.(), c = (a, t, d) => `<button class="entree f" data-a="${a}"><b>${t}</b><small>${d}</small></button>`;
    this.poser('ligne', `<nav>${s ? c('reprendre', 'Reprendre', `${HEROS[s.hero]?.nom || ''}, ${s.quand}`) : ''}${c('campagne', 'La campagne', 'L’histoire, sur la carte du monde')}${c('missions', 'Créer une mission', 'Ton héros, tes monstres, ton décor')}${c('jouer3', 'La bataille', 'Deux armées, un champ')}${this.o.ens ? c('plusieurs', 'À plusieurs', 'Avec tes amis ou l’ordinateur') : ''}</nav><footer class="f"><button data-a="livre">Le livre</button><button data-a="reglages">Réglages</button><button data-a="maj">${motMaj()}</button><button data-a="essai">Mode test</button><a href="credits.html">Crédits</a></footer>`);
  }
  // chaque colosse garde un camp : on touche le sien
  camp() {
    this.plier(); this.etat('camp'); this.viser('camp'); const g = (c, t, d) => `<button class="moitie ${c ? 'g' : 'd'}" data-a="camp${c}"><span class="f"><b>${t}</b><small>${d}</small></span></button>`; this.poser('camps', `<h2 class="f">Choisis ton camp</h2>${g(1, 'Les Achéens', 'Prendre la ville que nul n’a prise')}${g(0, 'Les Troyens', 'Sauver la ville et brûler les nefs')}`);
  }
  // une seule page pour se préparer : le héros, le dieu, la difficulté, et l'on part
  armee(meme) {
    const c = this.ch, cyc = c.chap === 2, L = Object.keys(HEROS).filter(k => HEROS[k].jouable && HEROS[k].camp === c.camp), D = Object.keys(DIEUX).filter(k => DIEUX[k].camp === undefined || DIEUX[k].camp === c.camp); if (!L.includes(c.hero)) c.hero = L[0]; if (!D.includes(c.dieu)) c.dieu = D[0]; if (!meme) { this.plier(); this.etat('armee'); this.viser(c.camp ? 'g' : 'd', c.camp ? 1 : 0); }
    const h = HEROS[c.hero], d = DIEUX[c.dieu], cote = c.camp && !cyc && !c.mode, r = (a, L, v) => `<div class="reglette f" role="group" aria-label="${a}">${L.map(([k, t]) => `<button data-${v}="${k}" aria-pressed="${v === 'n' ? k === c.niv : (k === 'nefs') === (c.depart === 'nefs')}">${t}</button>`).join('')}</div>`;
    this.poser('colonne', `<div class="defile"><h2 class="f">${h.nom}</h2><i class="titre f">${h.titre}</i><p class="don f">${gras(h.don, fine(h.donTexte))}</p><div class="rangee f">${L.map(k => `<button data-h="${k}" aria-pressed="${k === c.hero}" title="${HEROS[k].nom}">${tete(k)}<span>${HEROS[k].nom}</span></button>`).join('')}</div><h3 class="f">${HEROS[c.dieu].nom} veille sur toi</h3><p class="don f">${gras(d.pouvoir, fine(d.texte || d.role))}</p><div class="rangee f">${D.map(q => `<button data-d="${q}" aria-pressed="${q === c.dieu}">${tete(q, 'dieu')}<span>${DIEUX[q].nom}</span></button>`).join('')}</div>${r('Difficulté', [[0, 'Soldat'], [1, 'Héros'], [2, 'Demi-dieu']], 'n')}${c.mode === 'bataille' ? this.champ_() : ''}${cote ? r('Départ', [['cite', 'Cité déjà bâtie'], ['nefs', 'Débarquer et tout bâtir']], 'p') : ''}</div><button class="aller f" data-a="partir">${cyc ? 'Voguer vers l’île' : c.mode ? 'Au combat' : c.camp ? 'Voguer vers Troie' : 'Défendre Troie'}</button>`, meme);
  }
  /* ----- à plusieurs : l'un crée la partie, les autres tapent son code ----- */
  plusieurs(msg) { if (CHAP !== 1) { retenirChapitre(1); try { sessionStorage.setItem('kleos-salon', 1); } catch { } return location.reload(); } this.ch.chap = 1; this.o.ens.mode && this.o.ens.quitter(); this.plier(); this.etat('salon'); this.viser('g'); this.ici = 'choix'; this.colonne(`<h2>Jouer à plusieurs</h2><p class="mot${msg ? ' erreur' : ''}">${msg || 'Bâtissez la même cité, chacun sur son écran. L’un s’occupe des chantiers, l’autre mène l’armée. Jusqu’à quatre joueurs, avec internet.'}</p><button class="aller" data-a="creer">Créer la partie</button><button class="lien" data-a="rejoindre">Rejoindre avec un code</button>`); }
  async creerSalon() { this.colonne('<h2>Un instant…</h2><p class="mot">Les hérauts partent à travers la Grèce.</p>'); try { await this.o.ens.creer(); this.ici = 'hote'; this.salon(); } catch { this.plusieurs('Connexion impossible. Vérifie internet et réessaie.'); } }
  salon() { if (this.etape !== 'salon' || this.lance) return; const E = this.o.ens, s = this.o.sauvegarde?.(1); if (this.ici === 'hote') this.colonne(`<h2>Ta partie</h2><p class="mot">Sur les autres appareils : « Jouer à plusieurs », « Rejoindre », puis ce code. On peut aussi arriver en cours de partie.</p><div class="code">${E.code}</div><div class="joueurs">${[0, 1, 2, 3].map(i => `<i class="${i < E.n ? 'la' : ''}"></i>`).join('')}</div><p class="mot">${E.n > 1 ? `${E.n} joueurs sont là.` : 'Tu peux commencer sans attendre.'}</p>${s ? '<button class="aller" data-a="reprendre">Reprendre ma partie</button><button class="lien" data-a="camp">Nouvelle partie</button>' : '<button class="aller" data-a="camp">Nouvelle partie</button>'}`); else if (this.ici === 'invite') this.colonne(`<h2>Te voilà dans la partie ${E.code}</h2><div class="joueurs">${[0, 1, 2, 3].map(i => `<i class="${i < E.n ? 'la' : ''}"></i>`).join('')}</div><p class="mot">${this.patience ? 'Un moment décisif se joue. Tu entreras dès qu’il sera passé.' : 'La partie commence dès que l’autre joueur la lance.'}</p>`); }
  patienter() { this.patience = true; this.salon(); }
  saisir(code = '', msg = '') { this.ici = 'code'; this.saisie = code; this.colonne(`<h2>Rejoindre</h2><p class="mot${msg ? ' erreur' : ''}">${msg || 'Tape le code affiché sur l’autre appareil.'}</p><div class="code">${(code + '····').slice(0, 4)}</div><div class="touches">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '←'].map(k => k ? `<button data-k="${k}">${k}</button>` : '<span></span>').join('')}</div>`); }
  async entrer(code) { this.colonne(`<h2>Partie ${code}</h2><p class="mot">On frappe à la porte…</p>`); try { await this.o.ens.rejoindre(code); this.ici = 'invite'; this.patience = false; this.salon(); } catch (e) { this.saisir('', e.message); } }
  touche(k) { const c = k === '←' ? this.saisie.slice(0, -1) : (this.saisie + k).slice(0, 4); c.length === 4 && k !== '←' ? this.entrer(c) : this.saisir(c); }
  partir(o) {
    if (!o && this.ch.mode === 'bataille') o = this.batailleDe_();
    const chap = o?.mi ? o.chap : o?.invite || o?.mode === 'essai' ? 1 : o?.reprise ? this.o.ens?.mode ? 1 : this.o.sauvegarde?.()?.chap || 1 : this.ch.chap || 1, autre = chap !== CHAP; retenirChapitre(chap); if (chap === 2 && !o) { this.ch.depart = 'cite'; this.ch.camp = 1; } try { localStorage.setItem('kleos-choix', JSON.stringify(this.ch)); } catch { } this.lance = true; this.plier(); this.etat('depart'); this.cacher(); this.o.son?.jouer?.('cor');
    if (autre) { try { sessionStorage.setItem('kleos-relance', JSON.stringify({ ...(o || this.ch), chap })); } catch { } this.annoncer(); return setTimeout(() => location.reload(), 500); }
    o ||= { ...this.ch }; if (this.pret) this.voguer(o); else { this.attend = o; this.viser('charge'); this.annoncer(); }
  }
  // le jeu charge encore : on le dit, sur la même image
  annoncer() { $('chargement').classList.add('seul'); }
  voguer(o, avant = 1400) { this.attend = null; $('chargement').classList.add('fini'); this.viser('partir'); setTimeout(() => { $('voile').classList.add('plein'); requestAnimationFrame(() => setTimeout(() => this.ok(o), 1000)); }, avant); return this.promesse; } // le voile d'abord, le jeu ensuite : jamais l'un sans l'autre
  colonne(h) { this.poser('colonne salon', `<div class="defile">${h}</div>`, h.includes('touches') && !!$('etape').querySelector('.touches')); }
  fermer() { this.actif = false; this.fini_ = true; clearInterval(this.air_); clearTimeout(this.tP); clearTimeout(this.tG); $('monde').hidden = true; $('etiquettes').innerHTML = ''; $('etape').innerHTML = ''; this.G?.fermer(); $('gorge')?.remove(); this.A?.fermer(); }
  clic(e) {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; if (b.dataset.q) { const h = HEROS[b.dataset.q], p = $('fiche').querySelector('.bio'), on = b.classList.contains('on'); for (const x of b.parentNode.children) x.classList.remove('on'); p.hidden = on; if (!on) { b.classList.add('on'); p.innerHTML = `<b>${h.titre}.</b> ${fine(h.bio)}`; } return this.o.son?.jouer?.('touche'); }
    if (a !== 'avant' && a !== 'apres') this.o.son?.jouer?.('touche'); if (this.lance) return; const c = this.ch; if (b.dataset.k) return this.touche(b.dataset.k); if (b.dataset.h) { c.hero = b.dataset.h; return this.armee(true); } if (b.dataset.d) { c.dieu = b.dataset.d; return this.armee(true); } if (b.dataset.n) { c.niv = +b.dataset.n; return this.armee(true); } if (b.dataset.c) return this.composer_(b.dataset.c); if (b.dataset.t) { const [k, v] = b.dataset.t.split(':'); c.champ[k] = k === 'saison' ? +v : v; return this.armee(true); } if (b.dataset.p) { c.depart = b.dataset.p; return this.armee(true); }
    const F = { creer: () => this.creerSalon(), rejoindre: () => this.saisir(), maj: () => actualiser(b), jouer3: () => { c.chap = 1; c.mode = 'bataille'; this.camp(); }, jouer1: () => { c.chap = 1; c.mode = ''; this.camp(); }, essai: () => this.partir(essai(c)), camp: () => { c.chap = 1; c.mode = ''; this.camp(); }, jouer2: () => { c.mode = ''; c.chap = 2; c.camp = 1; if (HEROS[c.hero]?.camp !== 1) c.hero = 'ulysse'; this.armee(); }, camp1: () => { c.camp = 1; this.armee(); }, camp0: () => { c.camp = 0; this.armee(); }, partir: () => this.partir(), reprendre: () => this.partir({ reprise: true }), carte: () => this.carte(), campagne: () => this.carte(), missions: () => this.galerie(), reglages: () => this.o.reglages?.(), livre: () => this.o.livre?.(), plusieurs: () => this.plusieurs(), fermer: () => this.fermerLieu(), avant: () => this.suivant(-1), apres: () => this.suivant(1) }; F[a]?.();
  }
  retour() { this.o.son?.jouer?.('touche'); const E = this.o.ens; if (this.etape === 'lieu') this.fermerLieu(); else if (this.etape === 'atelier') this.galerie(); else if (this.etape === 'armee' && this.ch.chap !== 2) this.camp(); else if (this.etape === 'camp' && E?.mode === 1) { this.plier(); this.etat('salon'); this.viser('g'); this.ici = 'hote'; this.salon(); } else if (this.etape === 'salon' && this.ici !== 'choix') this.plusieurs(); else { E?.mode && E.quitter(); this.menu(); } }

  /* ----- le doigt promène la carte ----- */
  gestes() {
    const t = $('atlas'), P = new Map(); let bouge = 0, ec = 0; const libre = () => this.actif && ['carte', 'lieu'].includes(this.etape); t.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) bouge = 0; ec = 0; t.setPointerCapture?.(e.pointerId); });
    t.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p || !libre()) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; bouge += Math.abs(dx) + Math.abs(dy); if (P.size === 1) { if (bouge > 7) this.A.glisser(dx, dy); } else { const [a, b] = [...P.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ec) this.A.zoomer(q / ec, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); ec = q; } });
    const fin = e => { if (!P.delete(e.pointerId)) return; ec = 0; if (!libre() || bouge > 9 || e.type !== 'pointerup') return; let m = 1e9, k = null; for (const q of this.lab) { const [x, y] = this.A.ecran(q.k), r = Math.max(30, (ANCRES[q.k][2] || .02) * this.A.v.s), d = Math.hypot(x - e.clientX, y - e.clientY) / r; if (d < m) { m = d; k = q.k; } } if (m < 1.15) this.ouvrirLieu(k); else if (this.etape === 'lieu') this.fermerLieu(); };
    t.addEventListener('pointerup', fin); t.addEventListener('pointercancel', fin); t.addEventListener('wheel', e => { e.preventDefault(); if (libre()) this.A.zoomer(Math.exp(-e.deltaY * .0012), e.clientX, e.clientY); }, { passive: false });
    $('etiquettes').onclick = e => { const b = e.target.closest('[data-l]'); if (b && libre()) this.ouvrirLieu(b.dataset.l); }; let x0 = null; $('fiche').addEventListener('touchstart', e => { x0 = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true }); $('fiche').addEventListener('touchend', e => { if (!x0) return; const dx = e.changedTouches[0].clientX - x0[0], dy = e.changedTouches[0].clientY - x0[1]; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) this.suivant(dx < 0 ? 1 : -1); }, { passive: true });
  }
}
Object.assign(Accueil.prototype, Composer);
