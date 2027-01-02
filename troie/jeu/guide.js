// Athéna guide la première mission : une consigne à la fois, le geste montré sur le terrain, et l'on n'avance qu'une fois le geste fait, puis félicité.
// Les leçons et leurs phrases sont dans lecons.js. Ici : le fil, la main, la lumière au sol, le laurier, et l'écran qui se découvre peu à peu.
import * as THREE from '../lib/three.module.min.js';
import { hauteur } from './monde.js'; import { brume } from './brume.js';
import { VOIX } from './recitvue.js';
import { LECONS, DESCENDRE, VUE } from './lecons.js'; import { Voix } from './voix.js';

const $ = i => document.getElementById(i), borne = (v, a, b) => v < a ? a : v > b ? b : v, doux = t => { t = borne(t, 0, 1); return t * t * (3 - 2 * t); };
const fine = s => s.replace(/ ([!?;:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
VOIX.athena ??= { titre: 'Déesse de la sagesse' };
// le temps de lire une phrase, sans se presser, quand la voix est coupée
const lecture = s => 1.1 + s.length * .062, PARTIES = ['batir', 'ressources', 'armee', 'ordres', 'foudre', 'incarner', 'carte'];
const MAIN = '<i></i><svg viewBox="0 0 32 40" aria-hidden="true"><path d="M11 21V6.500a3 3 0 0 1 6 0V16l8.200 1.700a4 4 0 0 1 3.200 4.400l-1 8.400A8 8 0 0 1 19.500 37.500h-3.200a8 8 0 0 1-6.300-3.100l-6.400-8.300a2.700 2.700 0 0 1 4-3.600Z" fill="#fffaf0" stroke="#20120a" stroke-width="2" stroke-linejoin="round"/></svg>';
// une couronne de laurier, dessinée feuille à feuille, et la coche au milieu
const LAURIER = (() => { let f = ''; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = (18 + i * 17) * Math.PI / 180, x = 60 + s * Math.sin(a) * 42, y = 60 + Math.cos(a) * 42, c = (Math.atan2(-Math.sin(a), s * Math.cos(a)) * 180 / Math.PI), d = (.12 + i * .05).toFixed(2); for (const e of [-1, 1]) f += `<path style="animation-delay:${d}s" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(c + e * 32).toFixed(0)})" d="M0 0C4-5 11-5 16 0 11 5 4 5 0 0Z"/>`; } return `<svg viewBox="0 0 120 120" aria-hidden="true"><g>${f}</g><path class="coche" d="M40 62 55 77 82 45"/></svg>`; })();
const STYLE = `
#guide{position:relative;display:grid;grid-template-columns:88px 1fr;column-gap:12px;align-items:start;width:336px;pointer-events:auto;transition:opacity .45s;animation:guideVient .7s ease-out both}
#guide[hidden]{display:none}#guide.tait{opacity:0;pointer-events:none}
#guide .ath{position:relative;grid-row:1/3;width:86px;height:86px;margin:2px;padding:0;border:0;border-radius:50%;background:none}
#guide .tete{display:block;width:86px;height:86px;border-radius:50%;object-fit:cover;object-position:50% 0;box-shadow:0 0 0 2px #f0d288,0 0 0 3px rgba(60,32,6,.9),0 0 18px rgba(255,205,100,.45),0 4px 12px rgba(0,0,0,.5);transition:box-shadow .5s}
#guide.bravo .tete{box-shadow:0 0 0 2.5px #ffe9a8,0 0 0 4px rgba(60,32,6,.9),0 0 34px 6px rgba(255,214,120,.85)}
#guide small{display:block;margin:9px 0 0;font:400 14.5px/16px var(--ft);letter-spacing:.10em;color:var(--or)}
#guide b{display:block;margin:3px 0 0;font:400 20px/22px var(--fz);color:var(--orc,#fbe9b4);text-shadow:0 1px 3px rgba(0,0,0,.6)}
#guide .rangG{display:flex;gap:5px;margin:8px 0 0}#guide .rangG i{width:7px;height:7px;border-radius:50%;background:rgba(244,232,200,.28);box-shadow:0 0 0 .5px rgba(20,9,2,.6);transition:background .4s,transform .4s}#guide .rangG .fait{background:#e2b968}#guide .rangG .ici{background:#fff3c4;transform:scale(1.45)}
#guide .dit{grid-column:1/-1;margin:10px 0 0;padding:11px 16px 12px;background:linear-gradient(90deg,rgba(26,12,2,.80),rgba(26,12,2,.64) 72%,rgba(26,12,2,.22));border-left:2px solid #d9aa55;font:400 20px/25px var(--fz);color:var(--ivoire);text-wrap:pretty;transition:border-color .4s,color .4s}
#guide .dit span{display:block;animation:guideDit .55s ease-out both}#guide.bravo .dit{border-color:#ffe9a8;color:#ffeebb}#guide.presque .dit{border-color:#f6b765}
#guide nav{grid-column:1/-1;display:flex;gap:8px;margin:6px 0 0}#guide nav button{min-height:32px;padding:0 12px;border:0;border-radius:3px;background:rgba(26,12,2,.46);color:rgba(244,241,234,.78);font:500 14px/1 var(--fx)}
body.incarne #guide nav button{min-height:30px}
.tel body.guide.menu #troupes{visibility:hidden}.tel body.guide #sel{display:none}/* sur téléphone, les ordres de la troupe passeraient sur la consigne *//* en selle, le ciel est derrière : un voile sous le titre */#guide{isolation:isolate}body.incarne #guide::before{content:'';position:absolute;z-index:-1;left:-14px;top:0;width:100%;height:96px;border-radius:0 48px 0 0;background:linear-gradient(90deg,rgba(26,12,2,.66),rgba(26,12,2,.46) 62%,rgba(26,12,2,0))}.tel body.incarne #guide::before,body.incarne.tel #guide::before{height:80px}
@keyframes guideVient{from{opacity:0;transform:translateX(-10px)}}@keyframes guideDit{from{opacity:0;transform:translateY(5px)}}
/* quand Athéna parle, elle parle seule */
body.guide :is(#objectif,#astuce){display:none!important}body.guide #messages>div:not(.rouge){display:none}
/* ce qui n'a pas encore été appris ne se montre pas */
body.sans-batir :is(#dock,#oBatir),body.sans-ressources #haut,body.sans-armee #troupes,body.sans-foudre #divin,body.sans-incarner #moi,body.sans-carte #carte{visibility:hidden!important;opacity:0!important;pointer-events:none!important}
body.sans-batir :is(#dock,#oBatir) *,body.sans-ressources #haut *,body.sans-armee #troupes *,body.sans-foudre #divin *,body.sans-incarner #moi *{visibility:hidden!important;pointer-events:none!important}
body.sans-foudre #divin,body.sans-incarner #moi,body.sans-ordres #sel .actes{display:none!important}
.apparait_{animation:apparait_ 2.4s ease-out both!important}@keyframes apparait_{0%{opacity:0;filter:brightness(2.4) drop-shadow(0 0 14px #ffd98a)}35%{opacity:1;filter:brightness(1.7) drop-shadow(0 0 16px #ffd98a)}100%{filter:none}}
/* la main d'Athéna : au-dessus de tout, elle refait le geste en boucle */
.mainG{position:fixed;left:0;top:0;width:0;height:0;z-index:7;pointer-events:none;transition:opacity .25s}.mainG[hidden]{display:none}
.mainG svg{position:absolute;left:-20px;top:-6px;width:58px;height:72px;filter:drop-shadow(0 5px 8px rgba(0,0,0,.5));transition:transform .16s;transform:translate(9px,15px)}.mainG.appui svg{transform:none}
.mainG i{position:absolute;left:-34px;top:-34px;width:68px;height:68px;border-radius:50%;border:3px solid #ffe9b0;box-shadow:0 0 16px #ffcf6a,inset 0 0 12px rgba(255,214,120,.6);opacity:0;transform:scale(1.5);transition:opacity .16s,transform .16s}.mainG.appui i{opacity:1;transform:none}
.cibleG{position:relative;animation:cibleG 1.3s ease-in-out infinite!important;border-radius:5px}@keyframes cibleG{0%,100%{box-shadow:0 0 0 2px rgba(255,233,176,.95),0 0 10px 2px rgba(255,207,106,.55)}50%{box-shadow:0 0 0 4px rgba(255,233,176,.95),0 0 26px 8px rgba(255,207,106,.85)}}
/* réussi */
.laurierG{position:fixed;z-index:7;pointer-events:none;translate:-50% -50%;text-align:center;animation:laurierG var(--t,2.4s) ease-out both}
.laurierG svg{display:block;margin:0 auto;width:168px;height:168px;overflow:visible;filter:drop-shadow(0 0 20px rgba(255,190,70,.75)) drop-shadow(0 3px 10px rgba(0,0,0,.6))}
.laurierG g path{fill:#efcd7c;stroke:#7a5216;stroke-width:.8;animation:feuilleG .42s ease-out both;transform-box:fill-box}@keyframes feuilleG{from{opacity:0}}
.laurierG .coche{fill:none;stroke:#fff3c4;stroke-width:9;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:70;animation:cocheG .5s ease-out .18s both}@keyframes cocheG{from{stroke-dashoffset:70}to{stroke-dashoffset:0}}
.laurierG b{display:block;margin:4px 0 0;font:400 40px/46px var(--fz);color:#fff0c4;text-shadow:0 0 22px rgba(255,180,60,.75),0 2px 8px #000}
.laurierG.petit{--t:1.5s}.laurierG.petit svg{width:84px;height:84px}.laurierG.petit g{display:none}.laurierG.petit .coche{stroke-width:13}
@keyframes laurierG{0%{opacity:0;transform:scale(.7)}14%{opacity:1;transform:scale(1.05)}22%{transform:none}74%{opacity:1}100%{opacity:0;transform:translateY(-16px)}}
/* la lumière est hors de l'image : une pointe dit par où tourner */
#versG{position:fixed;left:0;top:0;z-index:6;width:0;height:0;pointer-events:none}#versG[hidden]{display:none}#versG svg{position:absolute;left:-30px;top:-30px;width:60px;height:60px;filter:drop-shadow(0 0 12px #ffcf6a) drop-shadow(0 2px 5px rgba(0,0,0,.6));animation:versG 1s ease-in-out infinite}@keyframes versG{50%{opacity:.55}}
.tel #guide{width:300px;grid-template-columns:74px 1fr}.tel #guide :is(.ath,.tete){width:72px;height:72px}.tel #guide b{font-size:18px;line-height:20px}.tel #guide .dit{font-size:18px;line-height:22px;padding:8px 12px 9px;margin-top:7px}.tel #guide small{margin-top:5px;font-size:13px}.tel .laurierG svg{width:128px;height:128px}.tel .laurierG b{font-size:32px;line-height:36px}
@media(prefers-reduced-motion:reduce){#guide,#guide .dit span,.laurierG g path{animation:none}}
`;

// un cercle de lumière posé sur le terrain, et la colonne qui le fait voir de loin
class Lueur {
  constructor(sc) {
    const mat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: 'attribute vec3 color; varying vec3 vC; void main(){ vC = color; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vC; uniform float uK; void main(){ gl_FragColor = vec4(vC*uK, 1.); }' }); /* sans la brume du jeu, qui peindrait tout le rectangle */ this.N = 72; this.R = [0, .78, .90, 1, 1.10]; const n = this.R.length * (this.N + 1), I = [];
    const c = new Float32Array(n * 3), T = [.05, .09, .30, .62, 0]; for (let k = 0; k < this.R.length; k++) for (let i = 0; i <= this.N; i++) { const o = (k * (this.N + 1) + i) * 3; c[o] = T[k] * 1.25; c[o + 1] = T[k] * .86; c[o + 2] = T[k] * .34; if (k && i < this.N) { const a = (k - 1) * (this.N + 1) + i, b = a + this.N + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(I); this.sol = new THREE.Mesh(g, mat());
    const h = new THREE.PlaneGeometry(2, 1, 28, 14).translate(0, .5, 0), p = h.attributes.position, d = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = (1 - p.getY(i)) ** 2 * (1 - p.getX(i) ** 2) ** 3.5 * .5; d[i * 3] = v * 1.25; d[i * 3 + 1] = v * .84; d[i * 3 + 2] = v * .36; } h.setAttribute('color', new THREE.BufferAttribute(d, 3)); this.col = new THREE.Mesh(h, mat()); // un voile de lumière tourné vers l'œil, doux sur ses bords
    this.sc = sc; for (const m of [this.sol, this.col]) { m.frustumCulled = false; m.renderOrder = 6; m.visible = false; sc.add(m); } this.k = 0;
  }
  // cible : [x, z, rayon] ou rien ; la lumière s'allume et s'éteint en douceur
  maj(q, dt, loin, o) {
    if (q && (!this.q || Math.hypot(q[0] - this.q[0], q[1] - this.q[1]) > .6 || Math.abs(q[2] - this.q[2]) > .2)) { if (this.k > .05 && this.q && Math.hypot(q[0] - this.q[0], q[1] - this.q[1]) > 5) q = null; else this.poser(q); /* elle suit qui marche, et s'éteint avant de sauter ailleurs */ } this.k = borne(this.k + (q ? dt * 2.2 : -dt * 3.5), 0, 1); const v = this.k > 0; this.sol.visible = this.col.visible = v; if (!v) { this.q = null; return; }
    const t = performance.now() / 1000, b = .78 + .22 * Math.sin(t * 3.2), c = this.col, [x, z, r] = this.q, D = o ? Math.hypot(o.x - x, o.z - z) : 60; c.rotation.y = o ? Math.atan2(o.x - x, o.z - z) : 0;
    /* en selle, le ciel est bien plus clair : la même lumière y ferait un mur blanc ; et elle s'efface quand on arrive */ this.sol.material.uniforms.uK.value = this.k * b * (loin ? .5 : 1); c.material.uniforms.uK.value = this.k * (.85 + .15 * Math.sin(t * 2.1)) * (loin ? .7 * borne((D - 9) / 16, 0, 1) : .95); c.scale.set(loin ? Math.min(r, 2.6) : r, loin ? 46 : 15, 1);
  }
  poser(q) { const [x, z, r] = q, p = this.sol.geometry.attributes.position; this.q = q; for (let k = 0; k < this.R.length; k++) for (let i = 0; i <= this.N; i++) { const a = i / this.N * Math.PI * 2, u = x + Math.sin(a) * r * this.R[k], v = z + Math.cos(a) * r * this.R[k]; p.setXYZ(k * (this.N + 1) + i, u, Math.max(.05, hauteur(u, v)) + .32, v); } p.needsUpdate = true; this.col.position.set(x, Math.max(0, hauteur(x, z)) - .4, z); }
  ranger() { for (const m of [this.sol, this.col]) { this.sc.remove(m); m.geometry.dispose(); m.material.dispose(); } }
}

export const Guide = {
  /* ----- ce que le reste du jeu lui dit ----- */
  // un geste vient d'être fait : les leçons de Zeus (ecole.js) et celles d'Athéna écoutent
  noter_(k) { if (this.ecole) this.ecole.geste = k; this.guide?.G.add(k); },

  /* ----- ouvrir, fermer ----- */
  styleG_() { if ($('styleG')) return; const s = document.createElement('style'); s.id = 'styleG'; s.textContent = STYLE; document.head.append(s); addEventListener('pointerup', e => { this.doigtG_ = [e.clientX, e.clientY]; }, true); },
  ouvrirGuide_() {
    this.styleG_();
    const E = document.createElement('div'); E.id = 'guide'; E.hidden = true; E.setAttribute('role', 'status'); E.innerHTML = '<button class="ath" aria-label="Athéna, redis-moi"><img class="tete" src="portraits/athena.webp" alt="Athéna"></button><div><small></small><b></b><div class="rangG" aria-hidden="true"></div></div><p class="dit"></p><nav><button data-g="redire">Redis-moi</button><button data-g="passer">Passer</button></nav>'; $('gauche').prepend(E);
    E.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); this.son.jouer('touche'); b.dataset.g === 'passer' ? this.passerLecon_() : b.dataset.g === 'seul' ? this.quitterGuide_() : this.redire_(); };
    const main = () => { const M = document.createElement('div'); M.className = 'mainG'; M.hidden = true; M.innerHTML = MAIN; document.body.append(M); return M; }, V = document.createElement('div'); V.id = 'versG'; V.hidden = true; V.innerHTML = '<svg viewBox="0 0 60 60"><path d="M12 10 50 30 12 50 21 30Z" fill="#ffe9b0" stroke="#5a3608" stroke-width="2.500" stroke-linejoin="round"/></svg>'; document.body.append(V);
    this.guide = { E, M: [main(), main()], V, L: new Lueur(this.jeu.sc), sc: this.jeu.sc, G: new Set(), k: -1, i: 0, l: null, etat: '', t: 0, sauts: 0, vu: null }; document.body.classList.add('guide');
  },
  fermerGuide_() { const g = this.guide; if (!g) return; this.taireGuide_(); g.E.remove(); g.V.remove(); for (const m of g.M) m.remove(); g.L.ranger(); this.cibler_(null); this.guide = null; document.body.classList.remove('guide', ...PARTIES.map(p => 'sans-' + p)); },
  quitterGuide_() { const r = this.jeu.recit; if (r) r.guide = 0; this.fermerGuide_(); this.message('À toi de jouer. Je veille sur toi.', 'or'); },

  /* ----- le fil ----- */
  majGuide(dt) {
    const j = this.jeu, r = j.recit; { const v = !!r && r.k === 0 && r.guide === undefined && !j.demo; if (v !== !!this.avantG_) { this.avantG_ = v; this.styleG_(); document.body.classList.toggle('guide', v); for (const p of PARTIES) document.body.classList.toggle('sans-' + p, v); } } // elle demande d'abord si l'on veut son aide
    const P = r && !j.demo && !j.fin && r.guide === 1 && LECONS[j.ch.histoire]; if (!P) { if (this.guide) this.fermerGuide_(); return; }
    if (this.guide && this.guide.sc !== j.sc) this.fermerGuide_(); if (!this.guide) { this.ouvrirGuide_(); this.vuInc_ = 1; } const g = this.guide;
    // une scène ou une bulle : elle se tait, et reprend après
    const calme = !j.cine && !this.bulle_ && !this.epreuve && r.k >= 0 && !(this.cartonT_ > 0); g.E.classList.toggle('tait', !calme); if (!calme) { for (const m of g.M) m.hidden = true; g.V.hidden = true; g.L.maj(null, dt); this.cibler_(null); g.pause = .5; return; } if ((g.pause = (g.pause || 0) - dt) > 0) return;
    g.u = this; g.j = j; g.r = r; g.dt = dt; if (g.k !== r.k) { const fini = g.l && g.etat !== 'bravo' && P[g.k]?.fini; if (fini) { this.laurier_('Bravo !', true); g.promis = fini; } g.k = r.k; g.i = -1; g.P = P[r.k]; this.decouvrir_(P); if (!g.P) { g.E.hidden = true; g.l = null; return; } g.E.hidden = false; if (g.promis) { g.l = { t: 'Bravo !' }; this.feliciter_(g.promis, true, true); g.promis = ''; return; } return this.leconG_(); }
    const l = g.l; if (!l) return; g.t += dt; g.tp += dt;
    const monte = l.sol && !!this.inc_; if (l.sol) this.enBat_ = null; // elle apprend à bâtir : on reste avec l'armée, sans remonter en selle après chaque chantier
    if (g.parle && !Voix.dit && !Voix.piste) { g.parle = 0; g.lu = 1; } // une autre voix l'a coupée
    if (g.etat === 'bravo') { if (g.t > (g.petit ? 1.0 : 2.1) && !g.parle && (g.lu || g.t > g.duree) || g.t > 11) this.leconG_(); this.montrer_(null); g.L.maj(null, dt); return; }
    l.pas?.(g, dt); if (l.lire ? g.t > 1 && !g.parle && (g.lu || g.t > g.duree + 1) : g.t > .5 && l.fait?.(g)) return this.reussir_();
    // la phrase change quand l'on avance : [rang, texte]. Un rang gagné se fête d'une coche
    const d = monte ? DESCENDRE[0] : l.d.call ? l.d(g) : l.d, [n, s] = Array.isArray(d) ? d : [0, d]; if (n !== g.n) { if (n > g.nM) { if (g.nM >= 0) { this.laurier_('', false); this.son.jouer('valider'); } g.nM = n; } g.n = n; g.tp = 0; g.aide = 0; g.tV = Math.max(g.tV || 0, 2.1); /* la consigne change : la vue la suit sans attendre */ this.dire_(s); } else if (!g.aide && !(g.rat > 0) && s !== g.s) this.dire_(s);
    // elle voit que l'on hésite, ou que l'on se trompe : elle redit autrement, sans gronder
    if (g.rat > 0 && (g.rat -= dt) <= 0) { g.E.classList.remove('presque'); this.dire_(g.aide && this.aideDe_(g) || s, true); } const e = !(g.rat > 0) && (l.rate?.(g) || this.carteBouge_() || this.butee_(dt)); if (e && e !== g.der) { g.der = e; g.rat = lecture(e) + 1.2; g.E.classList.add('presque'); this.dire_(e); }
    if (!(g.rat > 0) && g.tp > 15 + 20 * g.aide && g.aide < 3 && !this.mode && !this.inc_?.stick) { g.aide++; const a = this.aideDe_(g); if (a) { if (a === g.s) g.s = ''; this.dire_(a); } this.ramener_(true); }
    const Q = l.lueur?.(g); g.L.maj(Q || null, dt, !!this.inc_, this.camera.position); this.pointer_(Q); this.montrer_(g.t > 1.1 ? monte ? DESCENDRE[1] : l.doigt?.(g) : null); if (!this.inc_) this.ramener_();
  },
  aideDe_(g) { const a = g.l.aide; return a?.call ? a(g) : a; },
  // la leçon suivante ; celles que l'on sait déjà passent sans bruit
  leconG_() {
    const g = this.guide; g.etat = 'attend'; g.E.classList.remove('bravo', 'presque'); let l; do l = g.P[++g.i]; while (l && l.deja?.(g)); g.l = l || null; g.t = g.tp = 0; g.n = g.nM = -1; g.rat = g.aide = 0; g.der = ''; g.s = ''; g.G.clear(); g.T = {}; if (!l) { g.E.hidden = true; document.body.classList.remove('guide'); return this.montrer_(null); }
    document.body.classList.add('guide'); g.E.hidden = false; this.decouvrir_(LECONS[this.jeu.ch.histoire]); l.avant?.(g); const c = this.cam; g.vue = [c.tx, c.tz, c.td]; g.E.querySelector('small').textContent = g.P.nom; g.E.querySelector('b').textContent = fine(l.t); g.E.querySelector('.rangG').innerHTML = g.P.length > 2 ? [...g.P].map((q, i) => `<i class="${i < g.i ? 'fait' : i === g.i ? 'ici' : ''}"></i>`).join('') : '';
  },
  reussir_() { const g = this.guide, l = g.l, b = l.bravo?.call ? l.bravo(g) : l.bravo; l.fin?.(g); g.sauts = 0; if (!b) return this.leconG_(); this.feliciter_(b, !!l.grand); },
  feliciter_(s, grand, deja) { const g = this.guide; g.etat = 'bravo'; g.t = 0; g.petit = !grand; g.E.classList.remove('presque'); g.E.classList.add('bravo'); if (!deja) this.laurier_(grand ? g.l.mot || 'Bravo !' : '', grand); this.son.jouer(grand ? 'pret' : 'valider'); navigator.vibrate?.(grand ? [14, 60, 22] : 14); g.E.querySelector('.rangG .ici')?.classList.add('fait'); this.dire_(s); },
  passerLecon_() { const g = this.guide; if (!g?.l) return; g.l.passer?.(g); if (++g.sauts > 1 && !g.E.querySelector('[data-g=seul]')) g.E.querySelector('nav').insertAdjacentHTML('beforeend', '<button data-g="seul">Jouer sans guide</button>'); if (g.P[g.i + 1]) this.leconG_(); else this.redire_(); },
  // en selle, le pouce pousse et le cheval ne bouge plus : un tronc, un mur
  // au doigt, glisser depuis une troupe qui n'est pas choisie bouge la carte : on la touche d'abord
  aChoisir_(o) { const b = o?.glisser?.[0]; return !!b?.membres && !VUE.souris && !this.sel.has(b); },
  carteBouge_() { const g = this.guide; return g.G.has('carte') && g.tp > 3 && !this.inc_ && !this.touches?.size && this.aChoisir_(g.l.doigt?.(g)) ? 'C’est la carte qui a bougé. Touche d’abord la troupe, puis glisse depuis elle.' : ''; },
  butee_(dt) { const g = this.guide, I = this.inc_, a = I && this.jeu.heros?.membres?.[0], va = I && (I.stick ? Math.hypot(I.sx || 0, I.sy || 0) > .4 : ['ArrowUp', 'KeyW', 'KeyZ'].some(c => this.clav?.has(c))); if (!a || !va || a.v > .5) { g.bute = 0; return ''; } if ((g.bute = (g.bute || 0) + dt) < 1.8) return ''; g.bute = -9; g.der = ''; return VUE.souris ? 'Quelque chose te barre la route. Tourne avec les flèches des côtés, et contourne-le.' : 'Quelque chose te barre la route. Pousse ton pouce vers le côté, et contourne-le.'; },
  redire_() { const g = this.guide; if (!g?.l) return; const s = g.aide && this.aideDe_(g) || g.s; g.s = ''; this.dire_(s); g.t = Math.max(g.t, 1.2); this.ramener_(true); },

  /* ----- la parole ----- */
  dire_(s, muet) {
    const g = this.guide; if (s === g.s) return; g.s = s; g.duree = lecture(s); g.lu = 0; g.parle = 0; const D = g.E.querySelector('.dit'), e = document.createElement('span'); e.textContent = fine(s); D.replaceChildren(e); if (muet) return; if (g.etat !== 'bravo') g.t0 = g.t;
    const n = g.nV = (g.nV || 0) + 1, moi = f => () => { if (this.guide === g && g.nV === n) f(); }; if (!this.bulle_) Voix.lire(this.jeu, 'athena', s, moi(() => { g.parle = 1; }), moi(() => { g.parle = 0; g.lu = 1; })); // sans la voix, le temps de lecture suffit
  },
  taireGuide_() { const g = this.guide; if (!g) return; g.nV = (g.nV || 0) + 1; if (!this.bulle_) Voix.taire(); g.parle = 0; },

  /* ----- l'écran se découvre ----- */
  decouvrir_(P) {
    const g = this.guide, O = new Set(); for (let k = 0; k <= g.k; k++) { const L = P[k] || []; for (let i = 0; i < L.length && (k < g.k || i <= Math.max(0, g.i)); i++) for (const o of (L[i].ouvre || '').split(' ')) if (o) O.add(o); } const ou = { batir: '#dock', ressources: '#haut', armee: '#troupes', ordres: '#sel', foudre: '#divin', incarner: '#moi', carte: '#carte' };
    for (const p of PARTIES) { const c = 'sans-' + p, B = document.body.classList; if (O.has(p)) { if (B.contains(c)) { B.remove(c); const e = document.querySelector(ou[p]); if (e) { e.classList.add('apparait_'); setTimeout(() => e.classList.remove('apparait_'), 2500); } } } else B.add(c); } g.vu = O;
  },

  /* ----- montrer ----- */
  laurier_(mot, grand) { const E = document.createElement('div'); E.className = 'laurierG' + (grand ? '' : ' petit'); const d = this.doigtG_, x = grand || !d ? this.W / 2 : borne(d[0], 60, this.W - 60), y = grand ? Math.max(this.H * .27, (document.getElementById('troupes')?.getBoundingClientRect().bottom || 0) + 94) /* sous la ligne de l'armée, même sur téléphone */ : d ? borne(d[1], 70, this.H - 60) : this.H * .4; E.style.left = x + 'px'; E.style.top = y + 'px'; E.innerHTML = LAURIER + (mot ? `<b>${mot}</b>` : ''); E.setAttribute('aria-hidden', 'true'); document.body.append(E); setTimeout(() => E.remove(), grand ? 2400 : 1500); },
  cibler_(s) { let e = null; if (s) for (const q of s.split(',')) if (e ??= [...document.querySelectorAll(q)].find(o => o.offsetWidth)) break; if (this.cibleG_ === e) return e; this.cibleG_?.classList.remove('cibleG'); this.cibleG_ = e; e?.classList.add('cibleG'); return e; },
  // un coin de sable sans soldat, pour montrer les gestes de la vue
  vide_() { const g = this.guide; if (g.vide && g.t - g.videT < 1.5 && g.t >= g.videT) return g.vide; g.videT = g.t; for (const [u, v] of [[.40, .56], [.40, .70], [.55, .36], [.30, .62], [.58, .78], [.40, .84], [.40, .44]]) { const x = u * this.W, y = v * this.H; if (![0, .08, .16].some(d => this.batSous(x + d * this.W, y, 1, 80))) return g.vide = [x, y]; } return g.vide = [.42 * this.W, .6 * this.H]; },
  // un lieu, une troupe ou un point, à l'écran
  aLecran_(q) { if (!q) return null; const [x, z] = q.centre ? q.centre() : q; return this.ecran(x, Math.max(0, hauteur(x, z)) + (q.centre ? 1 : .3), z); },
  dedans_(e, m = 46) { return !!e && e[0] > m && e[0] < this.W - m && e[1] > m + 20 && e[1] < this.H - m; },
  // le cercle qui entoure des troupes ; il part d'un endroit sans soldat, sinon le doigt prendrait la troupe au lieu de la carte
  tour_(L) {
    const P = L.flatMap(b => b.membres).map(a => this.ecran(a.x, a.y + 1, a.z)).filter(Boolean); if (!P.length) return null; const x = P.map(p => p[0]), y = P.map(p => p[1]), m = 62, R = [borne(Math.min(...x) - m, 16, this.W), borne(Math.min(...y) - m, 70, this.H), borne(Math.max(...x) + m, 0, this.W - 16), borne(Math.max(...y) + m, 0, this.H - 16)], g = this.guide;
    if (!(g.t - g.tourT < 1) || g.t < g.tourT) { g.tourT = g.t; let M = -1; for (let i = 0; i < 12; i++) { const w = i / 12 * 6.283, q = this.surTour_([...R, w], 0); if (q[0] < 350 && q[1] < 260) continue; let d = 1e9; for (const b of this.jeu.bats) if (b.camp && !b.cache && !b.mort) for (const a of b.membres) { const e = this.ecran(a.x, a.y + 1, a.z); if (e) d = Math.min(d, Math.hypot(e[0] - q[0], e[1] - q[1])); } if (d > M) { M = d; g.tourW = w; } } } return [...R, g.tourW || 0];
  },
  surTour_(R, q) { const w = R[4] + 6.6 * q; return [(R[0] + R[2]) / 2 + Math.cos(w) * (R[2] - R[0]) / 2, (R[1] + R[3]) / 2 + Math.sin(w) * (R[3] - R[1]) / 2]; },
  // montrer des lieux ou des troupes, un peu en bas à droite : en haut à gauche, c'est Athéna qui parle
  cadrer_(L, d0, d1 = 92) { const P = L.filter(Boolean).map(q => q.centre ? q.centre() : q), X = P.map(p => p[0]), Z = P.map(p => p[1]), m = Math.min, M = Math.max; if (!P.length) return; const x = (m(...X) + M(...X)) / 2, z = (m(...Z) + M(...Z)) / 2, d = borne(Math.hypot(M(...X) - x, (M(...Z) - z) * 1.25) * 2.5 + 26, d0, d1); for (const p of P) brume.devoiler(p[0], p[1], 34); /* on ne montre jamais un pays encore noir */ this.viser(x - d * .07, z - d * .03, d); this.cam.lent = 2; },
  // ce qu'il faut voir est sorti de l'écran : la vue y revient d'elle-même, sans changer de hauteur, et jamais pendant un geste
  ramener_(vite) {
    const g = this.guide, l = g.l, c = this.cam; if (!l || this.inc_ || this.mode || this.pose || this.touches?.size) { g.tV = 0; return; } const o = l.doigt?.(g), q = l.vers?.(g) || l.lueur?.(g), L = (l.cadre?.(g).map(p => p && !p.centre && p.x !== undefined ? [p.x, p.z] : p) || o?.glisser || (o?.toucher || o?.tenir ? [o.toucher || o.tenir] : o?.retour ? [o.retour] : [q])).filter(Boolean); if (!L.length) return;
    if (L.every(p => { const e = this.aLecran_(p); return this.dedans_(e, 70) && !(e[0] < 360 && e[1] < 230); })) { g.tV = 0; return; } if ((g.tV = (g.tV || 0) + g.dt) > 2.6 || vite) { g.tV = 0; this.lacher(); this.cadrer_(L, Math.max(44, L.length > 1 ? 0 : c.td), 130); c.lent = 2.4; }
  },
  pointer_(q) {
    const g = this.guide, V = g.V, c = this.camera; if (!q || !this.inc_) { V.hidden = true; return; } const e = this.aLecran_([q[0], q[1]]); if (e && e[0] > 30 && e[0] < this.W - 30) { V.hidden = true; return; } const p = this.v.set(q[0], hauteur(q[0], q[1]), q[1]).applyMatrix4(c.matrixWorldInverse), d = p.x >= 0 ? 1 : -1; V.hidden = false; const y = d > 0 ? this.H * .44 : Math.max(this.H * .44, Math.min(this.H * .8, g.E.getBoundingClientRect().bottom + 36)); /* à gauche, sous les mots d'Athéna */ V.style.transform = `translate(${d > 0 ? this.W - 58 : 58}px,${y.toFixed(0)}px) rotate(${d > 0 ? 0 : 180}deg)`;
  },
  // la main refait le geste ; elle s'écarte dès que l'on touche l'écran
  montrer_(o) {
    if (this.aChoisir_(o)) o = { toucher: o.glisser[0] };
    const g = this.guide, [A, B] = g.M, E = o?.el ? this.cibler_(o.el) : this.cibler_(null), t = performance.now() / 1000 % 2.6 / 2.6, pose = (M, e, ap) => { const v = this.dedans_(e, 8) && !this.touches?.size; M.hidden = !v; if (v) { M.style.transform = `translate(${e[0].toFixed(1)}px,${e[1].toFixed(1)}px)`; M.classList.toggle('appui', ap); } }, va = (a, b, k) => a && b && [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], k = doux((t - .24) / .46); if (!o) { A.hidden = B.hidden = true; return; }
    let e = null, f = null, ap = t > .16 && t < .80, a2 = ap; if (E) { const r = E.getBoundingClientRect(); e = [r.left + r.width / 2, r.top + r.height * .56]; ap = o.tenu ? t > .16 && t < .92 : t > .36 && t < .58; if (o.mene) { /* posée sur la médaille, elle part en rond, et revient */ const q = borne((t - .2) / .62, 0, 1) * Math.PI * 2; e[0] -= (1 - Math.cos(q)) * this.W * .09; e[1] -= (1 - Math.cos(q)) * this.H * .07 + Math.sin(q) * this.H * .08; ap = t > .12 && t < .88; } } else if (o.toucher) { e = this.aLecran_(o.toucher); ap = t > .36 && t < .58; } else if (o.tenir) { e = this.aLecran_(o.tenir); ap = t > .16 && t < .92; } else if (o.fronde) { const T = this.gesteTir_(o.fronde[0], ...o.fronde[1]); e = T && va(...T, k); } else if (o.glisser) e = va(this.aLecran_(o.glisser[0]), this.aLecran_(o.glisser[1]), k);
    else if (o.retour) { const c = this.aLecran_(o.retour), q = Math.sin(borne((t - .22) / .52, 0, 1) * Math.PI); e = c && [c[0] + q * this.W * .11, c[1] + q * this.H * .06]; } else if (o.entourer) { const R = this.tour_(o.entourer); if (R) { const q = borne((t - .30) / .52, 0, 1); e = VUE.souris ? va([R[0], R[1]], [R[2], R[3]], k) : this.surTour_(R, q); ap = t > .08 && t < .86; } }
    else if (o.carte) { const q = this.vide_(); e = [q[0] + this.W * .16 * k, q[1]]; } else if (o.pincer) { const q = this.vide_(), x = q[0] + this.W * .08, y = q[1], d = 34 + this.W * .10 * k; e = [x - d, y + d * .5]; f = [x + d, y - d * .5]; } else if (o.pouce) { const G = o.pouce === 'g', R = Math.max(44, Math.min(this.W, this.H) * .13) /* le cercle du pouce, comme dans manette.js */, x = this.W * (G ? .17 : .66), y = this.H * (G ? .74 : .46), q = { haut: [0, -R * .9 * k], loin: [0, -R * 1.8 * k], droite: [Math.sin(k * 1.15) * R * .9, -Math.cos(k * 1.15) * R * .9], gauche: [-Math.sin(k * 1.15) * R * .9, -Math.cos(k * 1.15) * R * .9], regard: [(k - .5) * this.W * .16, 0] }[o.geste]; e = [x + q[0], y + q[1]]; }
    pose(A, e, ap); pose(B, f, a2);
  },
};
