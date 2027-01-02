// La bulle de la campagne : un visage, un nom, une phrase. On touche pour passer à la suite. Et les grands titres, et le noir entre deux scènes.
import { HEROS } from './heros.js'; import { prendreParole } from './paroles.js'; import { Voix } from './voix.js'; import { inviter, figer, copier } from './visages.js';
const $ = i => document.getElementById(i);
// ceux qui parlent dans l'histoire sans être de ceux que l'on joue ; img : le portrait, s'il porte un autre nom
export const VOIX = {
  thetis: { nom: 'Thétis', titre: 'Déesse de la mer, mère d’Achille', droite: 1 },
  demodocos: { nom: 'Démodocos', titre: 'L’aède aveugle, qui raconte des années plus tard' },
  protesilas: { nom: 'Protésilas', titre: 'Roi de Phylacé', droite: 1 },
  idaia: { nom: 'Idaia', titre: 'Nymphe de l’Ida', droite: 1 },
  cycnos: { nom: 'Cycnos', titre: 'Roi de Colones, fils de Poséidon', droite: 1 },
  achille: { titre: 'Roi des Myrmidons' }, ulysse: { titre: 'Roi d’Ithaque', droite: 1 }, agamemnon: { titre: 'Roi de Mycènes', droite: 1 },
};
const fine = s => s.replace(/ ([!?;:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const STYLE = `
.bulleR{position:fixed;z-index:5;left:50%;bottom:calc(2.2vh + var(--b));width:min(780px,calc(100vw - 28px - var(--g) - var(--d)));transform:translateX(-50%);display:grid;grid-template-columns:132px 1fr;align-items:end;gap:0 6px;cursor:pointer;word-spacing:.04em;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.bulleR[hidden]{display:none}
.bulleR.droite{grid-template-columns:1fr 132px}.bulleR.droite .visage{grid-column:2}.bulleR.droite .mots{grid-column:1;grid-row:1}
.bulleR .visage{position:relative;display:block;animation:bulleVisage .9s ease-out both}
.bulleR .tete{width:132px;height:132px;border-radius:50%;object-fit:cover;object-position:50% 0;box-shadow:0 0 0 2px #f0d288,0 0 0 5px rgba(20,9,2,.9),0 0 0 6px rgba(216,168,78,.7),0 0 26px rgba(255,205,100,.35)}
.bulleR .mots{position:relative;min-height:112px;padding:15px 22px 17px;box-sizing:border-box;border:0 solid transparent;border-image:var(--cadre) 30% fill/20px stretch;animation:bulleMots 1.1s ease-out .12s both}
.bulleR.seule{grid-template-columns:1fr}.bulleR.seule .mots{text-align:center;min-height:0}
.bulleR b{display:block;font:400 21px/24px var(--ft);color:var(--orc,#fbe9b4);letter-spacing:.02em}
.bulleR i{display:block;margin:0 0 7px;font:400 14px/17px var(--fx);font-style:normal;color:var(--doux)}
.bulleR p{margin:0;font:500 20px/27px var(--fx);color:var(--ivoire);text-wrap:pretty}
.bulleR nav{display:flex;flex-wrap:wrap;gap:10px;margin:13px 0 0}.bulleR nav:empty{display:none}
.bulleR nav button{flex:1 1 150px;min-height:46px;padding:6px 16px;border:0;border-radius:4px;background:rgba(240,212,140,.10);box-shadow:inset 0 0 0 1px rgba(236,200,119,.55);color:var(--orc,#fbe9b4);font:400 18px/22px var(--ft);transition:background .2s}
.bulleR nav button:active,.bulleR nav button:hover{background:rgba(240,212,140,.24)}.bulleR nav button.juste{background:linear-gradient(#f0d288,#c8963c);color:#2a1804}.bulleR nav button.faux{opacity:.45}
.bulleR nav.grand button{font-size:23px;min-height:56px}
.bulleR u{position:absolute;right:17px;bottom:11px;width:9px;height:9px;border:solid var(--or);border-width:0 2px 2px 0;transform:rotate(-45deg);animation:bulleSuite 1.5s ease-in-out infinite}.bulleR.choix u{display:none}
/* dans une scène, celui qui parle se voit en grand */
.bulleR.grande{grid-template-columns:188px 1fr}.bulleR.grande.droite{grid-template-columns:1fr 188px}.bulleR.grande .tete{width:188px;height:188px}.bulleR.grande .visage{margin-top:-44px}
.bulleR:not(.grande){width:min(640px,calc(100vw - 28px - var(--g) - var(--d)));grid-template-columns:104px 1fr}.bulleR.droite:not(.grande){grid-template-columns:1fr 104px}.bulleR:not(.grande) .tete{width:104px;height:104px}.bulleR:not(.grande) .mots{min-height:88px;padding:11px 18px 13px}.bulleR:not(.grande) p{font-size:18px;line-height:23px}.bulleR:not(.grande) b{font-size:19px;line-height:22px}
.bulleR p,.bulleR nav{animation:bulleTexte 1.2s ease-out .45s both}.bulleR.suite .visage,.bulleR.suite .mots{animation:none}
.bulleR.part{pointer-events:none;animation:bullePart .7s ease-in both}.bulleR.part *{animation:none!important}.bulleR.part u{display:none}.bulleR.part.suite .visage{visibility:hidden}
.bulleR:not(.grande) .visage{animation-duration:.45s}.bulleR:not(.grande) .mots{animation-duration:.45s}.bulleR:not(.grande) p,.bulleR:not(.grande) nav{animation-duration:.5s;animation-delay:.1s}
@keyframes bulleVisage{from{opacity:0}}@keyframes bulleMots{from{opacity:0}}@keyframes bulleTexte{from{opacity:0;filter:blur(3px)}}@keyframes bullePart{to{opacity:0;filter:blur(2px)}}@keyframes bulleSuite{50%{transform:translateX(4px) rotate(-45deg);opacity:.5}}
@media(max-width:560px),(max-height:460px){.bulleR.grande{grid-template-columns:116px 1fr}.bulleR.grande.droite{grid-template-columns:1fr 116px}.bulleR.grande .tete{width:116px;height:116px}.bulleR.grande .visage{margin-top:-22px}.bulleR,.bulleR:not(.grande){grid-template-columns:84px 1fr}.bulleR.droite,.bulleR.droite:not(.grande){grid-template-columns:1fr 84px}.bulleR .tete,.bulleR:not(.grande) .tete{width:84px;height:84px}.bulleR .mots,.bulleR:not(.grande) .mots{min-height:80px;padding:10px 15px 12px}.bulleR p,.bulleR:not(.grande) p{font-size:17px;line-height:21px}.bulleR i{margin-bottom:4px;font-size:13px;line-height:15px}.bulleR b{font-size:18px;line-height:20px}}
#noirR{position:fixed;inset:0 0 calc(0px - var(--m));z-index:3;background:#050302;opacity:0;pointer-events:none;transition:opacity 1.5s ease-in-out}#noirR.plein{opacity:1}
#seuilR{position:fixed;inset:0 0 calc(0px - var(--m));z-index:4;display:grid;place-content:center;justify-items:center;gap:12px;width:100%;border:0;background:none;outline:0;cursor:pointer;-webkit-user-select:none;user-select:none;touch-action:manipulation;animation:seuilR 1.4s ease-out both}
#seuilR span{font:400 clamp(24px,3.4vw,36px)/1.2 var(--ft);letter-spacing:.06em;color:var(--orc,#fbe9b4);animation:seuilS 3.4s ease-in-out 1.4s infinite}#seuilR small{font:400 clamp(16px,1.9vw,20px)/1.3 var(--fx);color:var(--doux)}#seuilR.part{pointer-events:none;opacity:0;transition:opacity .8s;animation:none}@keyframes seuilR{from{opacity:0}}@keyframes seuilS{50%{opacity:.5}}
#cartonR{position:fixed;inset:0;z-index:5;display:grid;place-content:center;justify-items:center;padding:0 24px;text-align:center;word-spacing:.04em;pointer-events:none;animation:cartonR var(--t,5s) ease-in-out both}
#cartonR small{font:400 clamp(16px,2.2vw,23px)/1.2 var(--ft);letter-spacing:.34em;text-transform:uppercase;text-indent:.34em;color:var(--or)}
#cartonR strong{margin:.10em 0 .12em;font:400 clamp(44px,8.6vw,112px)/1.05 var(--ft);letter-spacing:.06em;text-indent:.06em;color:#fbe9b4;text-shadow:0 0 34px rgba(255,190,80,.38),0 2px 12px rgba(0,0,0,.8)}
#cartonR em{width:min(360px,60vw);height:1px;margin:2px 0 14px;background:linear-gradient(90deg,transparent,#e2b968,transparent)}
#cartonR span{max-width:640px;font:500 clamp(18px,2.3vw,25px)/1.35 var(--fx);color:#f6eed9;text-shadow:0 1px 8px #000;text-wrap:balance}
#cartonR.mot strong{font-size:clamp(26px,4vw,44px);letter-spacing:.01em;text-indent:0;text-shadow:0 1px 10px #000}
@keyframes cartonR{0%{opacity:0;transform:scale(.985);filter:blur(5px)}30%{opacity:1;filter:none}68%{opacity:1;filter:none}100%{opacity:0;transform:scale(1.02);filter:blur(4px)}}
#cartonR em,#cartonR span{animation:cartonBas calc(var(--t,5s)*.34) ease-out calc(var(--t,5s)*.12) both}@keyframes cartonBas{0%{opacity:0}40%{opacity:0}}
#cinema{animation:cineR 1.6s ease-out 1s both}@keyframes cineR{from{opacity:0}}
@media(prefers-reduced-motion:reduce){.bulleR .visage,.bulleR .mots,.bulleR p,.bulleR nav,.bulleR u{animation:none}}
`;

export const VueRecit = {
  evtRecit(k, o) {
    if (k === 'bulle') { o ? this.ajouterBulle_(o) : this.fermerBulle_(); return true; }
    if (k === 'carton') { this.carton_(o); return true; }
    if (k === 'voix') { this.chargerVoix_(o); return true; }
    if (k === 'noir') { this.stylerRecit_(); $('noirR').classList.toggle('plein', !!o); return true; }
    if (k === 'seuil') { this.seuil_(o); return true; }
    return false;
  },
  stylerRecit_() {
    if ($('noirR')) return; const s = document.createElement('style'); s.textContent = STYLE; document.head.append(s); const n = document.createElement('div'); n.id = 'noirR'; const b = document.createElement('div'); b.id = 'bulle'; b.className = 'bulleR'; b.hidden = true; b.setAttribute('role', 'dialog'); b.setAttribute('aria-live', 'polite'); document.body.append(n, b);
    b.addEventListener('click', e => { const q = e.target.closest('button'), B = this.bulle_; if (!B) return; if (q) { this.son.jouer('touche'); return this.choisirBulle_(q.dataset.k, q); } if (!B.choix) this.suiteBulle_(); });
    // au cinéma, toucher l'image suffit
    addEventListener('pointerup', e => { if (this.bulle_ && !this.bulle_.choix && document.body.classList.contains('cine') && !e.target.closest('#bulle,button')) this.suiteBulle_(); });
  },
  // Safari ne laisse partir le son qu'une fois la page touchée : la scène attend ce geste, dans le noir, et part avec sa musique
  seuil_(fait) {
    $('seuilR')?.remove(); if (!fait) return; this.stylerRecit_(); const b = document.createElement('button'); b.id = 'seuilR'; b.innerHTML = '<span>Touche l’écran</span><small>et monte le son</small>'; let su = false; const va = () => { if (su) return; su = true; b.classList.add('part'); setTimeout(() => b.remove(), 900); fait(); }; for (const e of ['click', 'touchend', 'pointerup']) b.addEventListener(e, va); document.body.append(b); b.focus({ preventScroll: true });
  },
  // les visages d'une mission se chargent avant que l'on parle
  chargerVoix_(L) { for (const k of L) { const i = new Image(); i.src = `portraits/${VOIX[k]?.img || k}.webp`; (this.voix_ ??= []).push(i); } inviter(L.map(k => VOIX[k]?.img || k)); Voix.charger(this.jeu?.ch?.histoire); },
  // La bulle garde sa taille tant que le même personnage parle, même si la scène se referme pendant ce temps ; son visage est calé sur le bas, il ne monte pas quand le texte s'allonge.
  // la bulle qui s'en va : une image d'elle reste un instant et s'éteint. suite : le même personnage continue, seul son texte change
  eteindre_(suite) { const E = $('bulle'); if (!E || E.hidden) return; for (const v of document.querySelectorAll('.bulleR.part')) v.remove(); if (!suite) figer(E); const F = E.cloneNode(true); copier(E, F); F.removeAttribute('id'); F.removeAttribute('role'); F.removeAttribute('aria-live'); F.setAttribute('aria-hidden', 'true'); F.classList.remove('suite'); F.classList.add('part'); if (suite) F.classList.add('suite'); E.after(F); setTimeout(() => F.remove(), 720); },
  ajouterBulle_(o) { this.stylerRecit_(); (this.bulles_ ??= []).push(o); if (!this.bulle_) this.prochaineBulle_(); },
  prochaineBulle_() { const o = this.bulles_.shift(); if (!o) { this.bulle_ = null; this.eteindre_(); $('bulle').hidden = true; return; } this.bulle_ = { o, i: -1 }; this.suiteBulle_(); },
  suiteBulle_() {
    const B = this.bulle_, l = B.o.L[++B.i]; if (!l) { Voix.taire(); this.bulle_ = null; const f = B.o.fin; if (!this.bulles_.length) { this.eteindre_(); $('bulle').hidden = true; } f?.(B.rep); if (!this.bulle_ && this.bulles_.length) this.prochaineBulle_(); return; }
    const [qui, txt, x = {}] = l, E = $('bulle'), v = VOIX[qui] || {}, nom = v.nom || HEROS[qui]?.nom || ''; B.choix = x.choix; B.t = x.choix ? 1e9 : x.t || 2.4 + txt.length * .058; B.o.ligne?.(B.i); prendreParole(this.jeu, qui, txt); this.direBulle_(B, qui, txt, x);
    const meme = this.quiB_ === qui && !E.hidden; this.eteindre_(meme); this.quiB_ = qui; if (!meme) this.grandeB_ = document.body.classList.contains('cine'); E.className = 'bulleR ' + (this.grandeB_ ? 'grande ' : '') + (v.droite ? 'droite ' : '') + (qui ? '' : 'seule ') + (x.choix ? 'choix ' : '') + (meme ? 'suite' : ''); const nav = x.choix ? `<nav class="${x.grand ? 'grand' : ''}">${x.choix.map(([k, t]) => `<button data-k="${k}">${fine(t)}</button>`).join('')}</nav>` : '<nav></nav>';
    if (meme) { const M = E.querySelector('.mots'), N = M.cloneNode(false); N.innerHTML = `<b>${nom}</b><i>${v.titre || ''}</i><p>${fine(txt)}</p>${nav}<u></u>`; M.replaceWith(N); } else E.innerHTML = (qui ? `<span class="visage"><img class="tete" src="portraits/${v.img || qui}.webp" alt=""></span>` : '') + `<div class="mots">${qui ? `<b>${nom}</b><i>${v.titre || ''}</i>` : ''}<p>${fine(txt)}</p>${nav}<u></u></div>`; E.hidden = false; $('recit').hidden = true;
  },
  // la bulle dure le temps de la phrase dite ; si la voix ne part pas, le temps de la lire
  direBulle_(B, qui, txt, x) { const i = B.i, la = () => this.bulle_ === B && B.i === i && !B.choix, t0 = performance.now(); Voix.lire(this.jeu, qui, txt, () => { if (la()) B.t = Math.max(B.t, 5 + txt.length * .15); }, () => { if (la()) B.t = Math.max(.7, (x.t || 0) - (performance.now() - t0) / 1000); }); },
  // un choix : il part aussitôt, ou la bulle montre d'abord la bonne réponse
  choisirBulle_(k, q) { const B = this.bulle_, x = B.o.L[B.i][2]; B.rep = k; if (x.bonne === undefined) return this.suiteBulle_(); for (const b of q.parentNode.children) b.classList.add(b.dataset.k === x.bonne ? 'juste' : 'faux'); this.son.jouer(k === x.bonne ? 'pret' : 'non'); B.choix = null; B.t = 1.3; x.rep?.(k === x.bonne); },
  majBulle_(dt) { const B = this.bulle_; if (B && !this.jeu.fin && (B.t -= dt) <= 0) this.suiteBulle_(); if (this.cartonT_ > 0 && (this.cartonT_ -= dt) <= 0) $('cartonR')?.remove(); },
  fermerBulle_() { Voix.taire(); this.jeu.parole = null; this.bulles_ = []; this.bulle_ = null; if ($('bulle')) { this.eteindre_(); $('bulle').hidden = true; } },
  carton_(o) { this.stylerRecit_(); $('cartonR')?.remove(); this.cartonT_ = 0; if (!o) return; const E = document.createElement('div'); E.id = 'cartonR'; E.className = o.mot ? 'mot' : ''; E.style.setProperty('--t', (o.t || 5) + 's'); E.innerHTML = (o.haut ? `<small>${o.haut}</small>` : '') + `<strong>${fine(o.titre)}</strong>` + (o.bas ? `<em></em><span>${fine(o.bas)}</span>` : ''); document.body.append(E); this.cartonT_ = o.t || 5; if (o.mot) Voix.lire(this.jeu, 'demodocos', o.titre); },
};
