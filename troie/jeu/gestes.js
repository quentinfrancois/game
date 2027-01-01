// La règle : toucher une troupe la choisit ; glisser depuis la troupe choisie trace sa flèche ; partout ailleurs, glisser déplace la carte. Rien n'attend.
// Toucher deux fois vite une troupe : toutes celles du même type, à l'écran.
// Au Pencil, un trait ouvert tracé au sol devant des troupes choisies : elles s'y rangent en ligne, face à l'ennemi.
// L'appui long ne sert qu'au sol : une troupe est choisie, elle s'y rend (ou attaque l'ennemi touché) ; aucune ne l'est, on entoure pour en réunir plusieurs. Deux doigts : zoom et rotation.
import * as THREE from '../lib/three.module.min.js';
import { hauteur } from './monde.js'; import { brume } from './brume.js'; import { uni } from './nature.js';
import { dansTroie, ville, repartir, chemin, droit } from './bataille.js'; import { HEROS } from './heros.js'; import { franche } from './pencil.js';

const E = document.documentElement.classList.contains('tel') ? .6 : 1, S = 1 / Math.sqrt(E), MAX = 1400, DEUX = 380, DEUXP = 500, BREF = 320; // DEUX : le temps, en millièmes, entre deux touches qui n'en font qu'une ; DEUXP : au Pencil, que la main lève plus haut ; BREF : au-delà, ce n'est plus une touche
const long = P => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };
// des points espacés régulièrement, puis lissés : la main tremble, la route non
export function lisser(P, pas = 2) {
  const Q = [P[0]]; let r = pas; for (let i = 1; i < P.length; i++) { let [x, z] = P[i - 1]; const [u, v] = P[i]; let d = Math.hypot(u - x, v - z); while (d >= r) { const k = r / d; x += (u - x) * k; z += (v - z) * k; Q.push([x, z]); d -= r; r = pas; } r -= d; } const f = P[P.length - 1]; if (Q.length > 1 && Math.hypot(f[0] - Q[Q.length - 1][0], f[1] - Q[Q.length - 1][1]) < pas * .5) Q.pop(); Q.push(f);
  let R = Q; for (let k = 0; k < 3; k++) R = R.map((p, i) => i && i < R.length - 1 ? [(R[i - 1][0] + p[0] * 2 + R[i + 1][0]) / 4, (R[i - 1][1] + p[1] * 2 + R[i + 1][1]) / 4] : p); return R;
}
// on ne garde que les points qui comptent
export function epurer(P, tol) { if (P.length < 3) return P; const [a, b] = [P[0], P[P.length - 1]], u = b[0] - a[0], v = b[1] - a[1], n = u * u + v * v || 1; let m = 0, k = 0; for (let i = 1; i < P.length - 1; i++) { const t = Math.min(1, Math.max(0, ((P[i][0] - a[0]) * u + (P[i][1] - a[1]) * v) / n)), d = Math.hypot(a[0] + u * t - P[i][0], a[1] + v * t - P[i][1]); if (d > m) { m = d; k = i; } } return m < tol ? [a, b] : [...epurer(P.slice(0, k + 1), tol).slice(0, -1), ...epurer(P.slice(k), tol)]; }

// le doigt avance, le trait s'allonge ; revenir sur ses pas l'efface. e : l'échelle, 1 pour des hommes, plus pour des navires. Faux si le doigt n'a pas assez bougé
export function prolonger(P, x, z, e = 1) {
  const q = P[P.length - 1]; if (Math.hypot(q[0] - x, q[1] - z) < 1.3 * e) return false;
  if (P.length > 6) { let k = -1; for (let i = P.length - 4; i > 0 && i > P.length - 60; i--) if (Math.hypot(P[i][0] - x, P[i][1] - z) < 2.2 * e) { const a = P[P.length - 1], b = P[P.length - 3], c = [x - a[0], z - a[1]], o = [a[0] - b[0], a[1] - b[1]]; if (c[0] * o[0] + c[1] * o[1] < 0 && long(P.slice(i)) < 40 * e) k = i; break; } if (k > 0) P.length = k; }
  P.push([x, z]); if (P.length > 700) P.splice(1, P.length - 700); return true;
}

/* ----- le filet d'or : une lumière qui suit le doigt, puis s'envole en poussière ----- */
const LARGE = 6; // la lueur déborde du fil : demi-largeur du ruban, en épaisseurs de fil
export class Ruban {
  constructor(sc) {
    const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(MAX * 6); this.u = new Float32Array(MAX * 8); this.i = new Uint16Array(MAX * 6); for (const [k, a, n] of [['position', this.p, 3], ['aU', this.u, 4]]) { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } g.setIndex(new THREE.BufferAttribute(this.i, 1)); g.setDrawRange(0, 0);
    const U = this.U = { uT: { value: 0 }, uF: { value: 0 }, uC: { value: .1 }, uR: { value: 0 }, uB: { value: 0 }, uK: { value: 1 }, uG: { value: 1 }, uQ: { value: 60 }, uN: uni.nuit }, mat = (fort, f) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, depthFunc: f, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, uA: { value: fort } }, vertexShader: 'attribute vec4 aU; varying vec4 vU; void main(){ vU = aU; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec4 vU; uniform float uA, uT, uF, uC, uR, uB, uK, uG, uQ, uN;
float hc(float x){ return fract(sin(x*127.1)*43758.5453); }
void main(){ // vU : distance, travers (-1 à 1), longueur ; uG : la part déjà parcourue ; uQ : la queue qui s'estompe
 float d = vU.x/uC, L = vU.z/uC*uG, e = abs(vU.y)*${LARGE.toFixed(1)}, a; vec3 c, lu = vec3(0.);
 vec3 or1 = vec3(1.,.965,.80), or2 = vec3(1.,.80,.36), or3 = vec3(.80,.48,.10);
 { float e0 = e; e /= uK;
  float r = L-d, H = min(8.5, L*.45), k = r/H, pt = k < 1. ? 3.7*k*smoothstep(1., .93, k)+step(.93,k)*smoothstep(.93,1.,k) : 1.; // la pointe, un triangle franc
  or1 = mix(or1, vec3(1.,.60,.46), uR); or2 = mix(or2, vec3(.98,.13,.07), uR); or3 = mix(or3, vec3(.52,.02,.02), uR); or1 = mix(or1, vec3(.80,.94,1.), uB); or2 = mix(or2, vec3(.26,.62,1.), uB); or3 = mix(or3, vec3(.03,.16,.50), uB);
  float ne = smoothstep(0., min(uQ, L*.55), d)*step(d, L+.01), fil = smoothstep(pt, pt*.45, e)*step(.001,pt), bord = smoothstep(pt+.95, pt*.8, e)*step(.001,k);
  float on = pow(.5+.5*sin(d*.062-uT*5.2), 10.), ec = 0.; // une onde de lumière court vers la pointe
  for(int i=0;i<2;i++){ float l = 17.+float(i)*9., ce = floor(d/l), h = hc(ce+float(i)*57.), v = (h*2.-1.)*3.4, tw = pow(.5+.5*sin(uT*(3.+h*4.)+h*40.), 14.); vec2 q = vec2(d-(ce+.5+(hc(ce+9.)-.5)*.5)*l, vU.y*${LARGE.toFixed(1)}-v); ec += tw*(exp(-dot(q,q)*1.6)+.55*exp(-abs(q.x)*.9-abs(q.y)*7.)+.55*exp(-abs(q.y)*.9-abs(q.x)*7.)); }
  c = mix(or3, mix(or2, or1, clamp(smoothstep(.75,.0,e/max(pt,.01))*.75+on*.5,0.,1.)), fil); a = max(fil*.96, bord*.42); float ha = pow(max(0.,1.-e0/${LARGE.toFixed(1)}), 2.6);
  lu = or2*ha*(.20+.22*on)+or1*ec*.9; float s = d/L, fo = smoothstep(uF*1.35-.35, uF*1.35, s+.06*sin(d*.7))*(1.-uF*uF*uF); a *= ne*fo; lu *= (.25+.75*ne)*fo*step(d, L+.01);
 }
 c *= 1.-.45*uN; lu *= 1.-.80*uN; gl_FragColor = vec4(c*a+lu, a)*uA*(1.-.25*uN); }` });
    this.m = [new THREE.Mesh(g, mat(1, THREE.LessEqualDepth)), new THREE.Mesh(g, mat(.22, THREE.GreaterDepth))]; for (const m of this.m) { m.frustumCulled = false; m.renderOrder = 4; m.visible = false; sc.add(m); } this.sc = sc;
  }
  // L : lignes { P } ; w : épaisseur du fil
  tracer(L, w) {
    let n = 0, k = 0; const R = L.reduce((s, l) => s + long(l.P), 0), pas = Math.max(w * 3.2, .35, R / (MAX - L.length * 6)), W = w * LARGE; this.U.uC.value = w;
    for (const l of L) {
      const P = l.P, T = long(P); if (T < .4) continue; const s0 = n; let i = 1, base = 0; const m = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let D = 0, fin = false; !fin && n < MAX; D += pas) {
        if (D >= T) { D = T; fin = true; } while (i < P.length - 1 && base + m(P[i - 1], P[i]) < D) { base += m(P[i - 1], P[i]); i++; } const a = P[i - 1], b = P[i], q = m(a, b) || 1, t = Math.min(1, (D - base) / q), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, u0 = P[Math.max(0, i - 2)], u1 = P[Math.min(P.length - 1, i + 1)]; let nx = -((b[1] - a[1]) / q * 2 + (u1[1] - u0[1]) / (m(u0, u1) || 1)), nz = (b[0] - a[0]) / q * 2 + (u1[0] - u0[0]) / (m(u0, u1) || 1); const nn = Math.hypot(nx, nz) || 1; nx /= nn; nz /= nn; const h = hauteur(x, z);
        for (const e of [-1, 1]) { const o = (n * 2 + (e > 0)) * 3, r = (n * 2 + (e > 0)) * 4, u = x + nx * W * e, v = z + nz * W * e; this.p[o] = u; this.p[o + 1] = Math.max(l.y ?? .02, hauteur(u, v), h - .3) + .12; this.p[o + 2] = v; this.u[r] = D; this.u[r + 1] = e; this.u[r + 2] = T; this.u[r + 3] = 0; } n++;
        if (n - s0 > 1) { const c = (n - 2) * 2; this.i[k++] = c; this.i[k++] = c + 1; this.i[k++] = c + 2; this.i[k++] = c + 1; this.i[k++] = c + 3; this.i[k++] = c + 2; }
      }
    }
    this.g.setDrawRange(0, k); for (const m of this.m) m.visible = k > 0; if (k) { this.g.attributes.position.needsUpdate = this.g.attributes.aU.needsUpdate = this.g.index.needsUpdate = true; }
  }
  cacher() { if (this.m[0].visible) for (const m of this.m) m.visible = false; }
}
export const Gestes = {
  /* ----- qui est sous le doigt ----- */
  // tm : portée du doigt pour une troupe, tc : pour un habitant
  mienSous(px, py, tm, tc) { let r = null, m = 1; for (const b of this.jeu.bats) { if (b.cache || b.decor || !b.camp) continue; const t = b.hab ? tc : tm; for (const a of b.membres) { if (b.T.tour) { const d = Math.max(.12, this.presTour_(a, px, py) / t); if (d < m) { m = d; r = b; } continue; } const e = this.ecran(a.x, a.y + (b.cav ? 1.6 : 1) * a.ech, a.z); if (!e) continue; const d = Math.hypot(e[0] - px, (e[1] - py) * .9) / t; if (d < m) { m = d; r = b; } } } return r; },
  // l'hélépole se prend partout, des roues au dernier étage : à combien de points de sa silhouette passe le doigt ?
  presTour_(a, px, py) { const M = this.camera.matrixWorld.elements, H = a.ech * 2, L = a.T.corps * 1.2, l = L * .5, p = this.ecran(a.x, a.y, a.z), q = this.ecran(a.x, a.y + H, a.z), u = this.ecran(a.x + M[0] * L, a.y, a.z + M[2] * L), v = this.ecran(a.x + M[0] * l, a.y + H, a.z + M[2] * l); if (!p || !q || !u || !v) return 1e9; const x = q[0] - p[0], y = q[1] - p[1], n = Math.hypot(x, y) || 1, t = ((px - p[0]) * x + (py - p[1]) * y) / n, k = Math.max(0, Math.min(1, t / n)), w0 = Math.hypot(u[0] - p[0], u[1] - p[1]), w1 = Math.hypot(v[0] - q[0], v[1] - q[1]), e = Math.abs((px - p[0]) * y - (py - p[1]) * x) / n; return Math.hypot(Math.max(0, e - w0 - (w1 - w0) * k), Math.max(0, -t - w0 * .7, t - n - w1 * .7)); },
  cibleSous(px, py, x, z) { let c = this.batSous(px, py, 0, 34 * S); if (!c) for (const b of this.jeu.batis) if (!b.camp && !brume.vu(b.x, b.z)) continue; else if (!b.camp && Math.hypot(b.x - x, b.z - z) < b.r + 3) c = b; else if (!b.camp) { const e = this.ecran(b.x, hauteur(b.x, b.z) + b.h * .45, b.z); if (e && Math.hypot(e[0] - px, e[1] - py) < 40) c = b; } return c; },
  // la troupe d'où part la flèche : déjà choisie de préférence, sinon n'importe laquelle des nôtres
  prise(p) { if (this.pose || this.trace_ || this.vise || this.pave_ || this.brosse_ || p.b) return null; let r = null, m = 1; for (const b of this.sel) if (b.T.tour && b.membres[0] && this.presTour_(b.membres[0], p.x, p.y) < 1) return b; for (const b of this.sel) for (const a of b.membres) { const e = this.ecran(a.x, a.y + 1, a.z), t = (b.civ ? 28 : 40) * S, d = e ? Math.hypot(e[0] - p.x, e[1] - p.y) / t : 9; if (d < m) { m = d; r = b; } } return r || this.mienSous(p.x, p.y, (p.souris ? 22 : 32) * S, (p.souris ? 16 : 24) * S); },
  // appui long, hors de nos troupes : les troupes choisies s'y rendront ; sans troupe choisie, on pourra entourer ; fiche d'un bâtiment ouverte, on fixe son ralliement
  appuiPris(p) {
    if (this.mode !== 'attente' || this.pose || this.vise || this.viseOeil || this.trace_ || this.pave_ || this.brosse_) return; if (this.ral_) { navigator.vibrate?.(18); return this.debutAppui(p); } if (this.cata_ && !this.cata_[0].bat) return this.debutTir(p); if (this.nav_ && !this.sel.size) { navigator.vibrate?.(18); return this.debutNef(p); } // une catapulte est choisie : l'appui la fait viser
    this.tenu_ = { x: p.x, y: p.y, t: performance.now() }; navigator.vibrate?.(18); if ([...this.sel].some(b => !b.mort)) return this.debutAppui(p); this.mode = 'tenu'; p.xt = p.x; p.yt = p.y; this.lacher();
  },
  // un anneau s'ouvre sous le doigt quand l'appui est pris
  dessinerTenue(x) { const T = this.tenu_; if (!T) return; const k = (performance.now() - T.t) / 380; if (k >= 1) return void (this.tenu_ = null); const e = 1 - (1 - k) ** 3; x.save(); x.globalAlpha = 1 - k; x.beginPath(); x.arc(T.x, T.y, (26 + 40 * e) * S, 0, 6.29); x.lineWidth = 5; x.strokeStyle = 'rgba(60,34,8,.35)'; x.stroke(); x.lineWidth = 2.2; x.strokeStyle = '#ffdf9a'; x.stroke(); x.restore(); },
  /* ----- appui long sur le sol : la place de chacun se dessine sous le doigt ; on lève, ils s'y rendent ----- */
  debutAppui(p) { this.mode = 'sol'; this.lacher(); this.son.jouer('touche'); this.appui_ = { k: 0, F: [], r: 2.6, ral: this.ral_ }; this.ral_ = null; this.placerAppui(p); },
  placerAppui(p) {
    const A = this.appui_, [x, z] = this.sol(p.x, p.y); A.e = [p.x, p.y]; if (A.ral) { A.r = 2.2; A.F = [[null, x, z]]; return; } const V = [...this.sel].filter(b => !b.mort), M = V.filter(b => !b.civ), L = M.length ? M : V; if (!L.length) return A.F = [];
    if (!M.length) { const q = this.batiSous(p.x, p.y) || this.sourceSous(p.x, p.y); A.r = q ? Math.min(7, q.r || 2.2) : 2; A.F = q ? [[null, q.x, q.z]] : L.map((b, i) => { const a = i * 2.4, d = i ? 1.2 * Math.sqrt(i) : 0; return [b, x + Math.cos(a) * d, z + Math.sin(a) * d]; }); return; }
    const c = this.cibleSous(p.x, p.y, x, z), m = !c && L.some(b => b.T.famille === 'arc' || b.T.famille === 'inf' && !b.T.geant) && this.murSous(p.x, p.y); if (c) { const [u, v] = c.membres ? c.centre() : [c.x, c.z]; A.r = c.membres ? 3.2 : Math.min(9, c.r); A.F = [[null, u, v]]; return; } if (m) { A.r = 2; A.F = [[null, m.x, m.z]]; return; }
    let sx = 0, sz = 0; for (const b of L) { const [u, v] = b.centre(); sx += u / L.length; sz += v / L.length; } A.F = this.places(L, x, z, Math.atan2(x - sx, z - sz));
  },
  suiteAppui(p) { const A = this.appui_; if (A && Math.hypot(A.e[0] - p.x, A.e[1] - p.y) > 3) this.placerAppui(p); },
  finAppui(p) { const A = this.appui_; this.appui_ = null; if (!A) return; if (A.ral) return void this.fixerRalliement(A.ral, p.x, p.y); const j = this.jeu; if (j.gb && !j.gbP && !j.fin) { const F = A.F.filter(f => f[0] && !f[0].civ && !f[0].haut); if (F.length) return this.poserEnPlace(F); } this.ordonner(p.x, p.y); },
  fixerRalliement(b, px, py) { const [x, z] = this.sol(px, py); if (Math.hypot(b.x - x, b.z - z) >= 240) return false; this.jeu.rallier(b, [x, z]); this.fx.onde(x, z, 2.6, [.95, .80, .42], .8); this.montrerRalliement(b, x, z); this.son.jouer('ordre'); this.message(b.nom + ' : les recrues se rallieront ici.', 'or'); return true; },
  annulerGeste() { this.appui_ = this.ligne_ = null; this.oterTir(); if (this.routeN_) { this.routeN_ = null; this.majRuban(true); } if (this.chemin_) { this.chemin_ = null; this.majRuban(true); } this.lasso_ = null; },

  /* ----- toucher : choisir ----- */
  // toucher une troupe ne choisit qu'elle ; à la souris, Majuscule en ajoute une
  unir(b, plus) { const s = [...this.sel].filter(q => !q.mort); this.choisir(plus && s.every(q => !!q.civ === !!b.civ) ? [...s, b] : [b]); },
  /* ----- toucher deux fois vite : toutes les semblables à l'écran ----- */
  // le second doigt se pose-t-il aussitôt, et là où le premier vient de se lever ?
  surLeFait(px, py) { const d = this.bis_; return !!d && this.tPose_ - d.t < (this.auP_ ? DEUXP : DEUX) && Math.hypot(px - d.x, py - d.y) < 44 * S; },
  // retient ce qu'on vient de toucher ; vrai si c'est la deuxième fois de suite. La clé est une troupe, ou un mot pour ce qui n'en est pas une ('cata')
  deuxFois(cle, px, py) { const oui = this.bis_?.cle === cle && this.surLeFait(px, py); this.bis_ = { cle, x: px, y: py, t: Math.max(this.tPose_ || 0, this.tLeve_ || 0) }; return oui; }, // l'heure du doigt, pas celle du jeu : une image en retard ne casse pas le geste
  aLecran(x, y, z) { const e = this.ecran(x, y, z); return !!e && e[0] > 0 && e[0] < this.W && e[1] > 0 && e[1] < this.H; },
  semblables(b) { return this.jeu.bats.filter(q => q === b || q.type === b.type && q.camp === b.camp && !q.cache && !q.decor && !q.mort && q.membres.some(m => this.aLecran(m.x, m.y + 1, m.z))); },
  // la première touche a désigné la troupe : la seconde peut tomber un peu à côté, les hommes marchent
  toucherEncore(px, py, plus) {
    const b = this.bis_?.cle; if (!b?.membres || b.mort || b.cache || !this.surLeFait(px, py)) return false; this.deuxFois(b, px, py); this.prendreSemblables(b, plus); return true;
  },
  prendreSemblables(b, plus) {
    const L = this.semblables(b), s = plus ? [...this.sel].filter(q => !q.mort && !!q.civ === !!b.civ) : []; this.choisir([...s, ...L], true); this.voix(b); navigator.vibrate?.(14); this.apprendre(4); if (this.ecole) this.ecole.geste = 'semblables'; if (L.length > 1) this.dirait('semblables', 'Toutes ensemble ! Glisse depuis l’une d’elles : un seul trait les envoie.'); else if (!b.T.hero && !b.T.tour) this.dirait('seule', 'Aucune autre du même type à l’écran.');
  },
  // le panneau qui s'ouvre au premier toucher ne doit pas voler le second
  garderSecond(toile) {
    let pris = 0; const taire = e => { e.stopPropagation(); e.preventDefault(); }, maj = e => e.shiftKey || e.ctrlKey || e.metaKey;
    toile.ontouchstart = toile.ontouchmove = franche; addEventListener('pointerup', e => { if (e.target === toile) this.toucheBreve(e); }, true);
    addEventListener('pointerdown', e => { pris = 0; this.tPose_ = e.timeStamp; this.auP_ = e.pointerType === 'pen'; this.avant_ = [this.sel, this.cata_, this.nav_]; if (e.target !== toile && this.actif() && this.toucherEncore(e.clientX, e.clientY, maj(e))) { pris = performance.now(); taire(e); } }, true);
    addEventListener('click', e => { if (pris && performance.now() - pris < 700) taire(e); pris = 0; }, true);
  },
  // la pointe glisse souvent de quelques points en touchant : un trait minuscule et bref n'est pas une flèche, c'est une touche
  toucheBreve(e) {
    const p = this.touches.get(e.pointerId); if (p?.pris && this.bis_) this.bis_.t = e.timeStamp; if (!p || this.touches.size > 1 || p.pris || e.timeStamp - this.tPose_ > BREF || Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 18 / E || !['chemin', 'tir', 'nef', 'place'].includes(this.mode) || this.mode === 'chemin' && !p.bis && !this.mienSous(p.x0, p.y0, p.stylet ? 28 : 18 * S, 18)) return;
    if (this.mode === 'place') { this.suitePlace({ x: p.x0, y: p.y0 }); this.place_ = null; } this.annulerGeste(); [this.sel, this.cata_, this.nav_] = this.avant_; this.mode = 'attente'; p.x = p.x0; p.y = p.y0;
  },
  toucherMien(b, plus, px, py) {
    this.deuxFois(b, px, py); if (plus && this.sel.has(b)) this.basculer(b); else this.unir(b, plus); this.voix(b); if (b.T.equipe) return this.dirait('lance', 'Les pompiers courent seuls au feu. Glisse depuis eux jusqu’à un autre feu pour le leur désigner, ou jusqu’au sol pour les y poster.'); b.T.tour ? this.dirait('helepole', 'L’hélépole, « la preneuse de villes », assiégea Rhodes en 305 avant J.-C. Glisse depuis elle : elle roule et tire droit devant. Reviens sur elle : ses neuf étages tirent ensemble.') : this.dirait('fleche', 'Glisse depuis la troupe : au sol elle y va, sur un ennemi elle charge, et si tu reviens sur elle, elle se replie boucliers levés.');
  },
  // toucher le sol ne déplace jamais personne : il libère les troupes choisies
  toucherSol() { this.choisir([]); },
  dirait(k, t) { this.dits ??= {}; if (this.dits[k]) return; this.dits[k] = 1; this.message(t, 'or'); },

  /* ----- entourer : réunir ----- */
  debutLasso(p) { this.mode = 'lasso'; this.ligne_ = p.stylet && !p.maj ? { t: 0 } : null; this.lasso_ = [[p.x0, p.y0]]; this.suiteLasso(p.x, p.y); },
  suiteLasso(x, y) { const L = this.lasso_; if (!L) return; const q = L[L.length - 1]; if (Math.hypot(q[0] - x, q[1] - y) > 4) L.push([x, y]); const l = this.ligne_, n = performance.now(); if (l && n - l.t > 95) { l.t = n; this.majLigne(); } },
  // qui se trouve dans le trait, ou dessous ?
  entoures_(P) { const dans = (x, y) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) o = !o; return o || P.some(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 < 420 / E); }; return q => q.membres.some(m => { const e = this.ecran(m.x, m.y + 1, m.z); return e && dans(e[0], e[1]); }); },
  /* ----- la ligne de bataille : un trait ouvert, loin de nos rangs, et les troupes choisies s'y rangent ----- */
  // la place de chacun se dessine pendant le tracé ; un trait qui se referme, ou qui passe sur une troupe, entoure
  majLigne() {
    const l = this.ligne_, P = this.lasso_; if (!l || !P) return null; l.F = null; this.appui_ = null; const T = [...this.sel].filter(b => !b.mort && !b.civ && !b.haut && !b.T.soutien); if (!T.length || P.length < 4) return null; const a = P[0], z = P[P.length - 1], lg = long(P); if (lg < 60 / E || Math.hypot(z[0] - a[0], z[1] - a[1]) < lg * .62 || this.miens().some(this.entoures_(P))) return null;
    const n = Math.min(24, P.length), M = []; for (let i = 0; i < n; i++) M.push(this.sol(...P[Math.round(i * (P.length - 1) / (n - 1))])); l.F = this.ranger_(T, lisser(M, 1.5)); this.appui_ = { k: 1, F: l.F, r: 2 }; return l.F;
  },
  // répartit les troupes le long du trait, l'infanterie devant, les archers derrière quand la place manque ; chacune regarde l'ennemi
  ranger_(T, M) {
    const D = [0]; for (let i = 1; i < M.length; i++) D.push(D[i - 1] + Math.hypot(M[i][0] - M[i - 1][0], M[i][1] - M[i - 1][1])); const lg = D[D.length - 1], en = d => { let i = 1; while (i < M.length - 1 && D[i] < d) i++; const a = M[i - 1], b = M[i], q = D[i] - D[i - 1] || 1, t = (d - D[i - 1]) / q; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    let gx = 0, gz = 0; for (const b of T) { const [u, v] = b.centre(); gx += u / T.length; gz += v / T.length; } const c = en(lg / 2); let r = null, m = 130; for (const b of this.jeu.bats) { if (b.camp || b.mort || b.cache || b.decor) continue; const [u, v] = b.centre(), d = Math.hypot(u - c[0], v - c[1]); if (d < m && brume.vu(u, v)) { m = d; r = [u, v]; } }
    const A = M[0], Z = M[M.length - 1]; let nx = -(Z[1] - A[1]), nz = Z[0] - A[0]; const vx = r ? r[0] - c[0] : c[0] - gx, vz = r ? r[1] - c[1] : c[1] - gz, s = nx * vx + nz * vz < 0 ? -1 : 1; // le côté de l'ennemi ; sans ennemi en vue, droit devant la marche
    const w = b => Math.max(3, this.jeu.terrain(b) * 2 + 1.5), rg = { hero: 0, inf: 1, cav: 2, arc: 3 }, R = [[]]; let l = 0; for (const b of T.slice().sort((a, b) => rg[a.T.famille] - rg[b.T.famille])) { if (R[R.length - 1].length && l + w(b) > lg + 4) { R.push([]); l = 0; } R[R.length - 1].push(b); l += w(b); }
    const ux = Z[0] - A[0], uz = Z[1] - A[1], cote = b => { const [u, v] = b.centre(); return u * ux + v * uz; }, F = []; let fond = 0;
    for (const L of R) { L.sort((a, b) => cote(a) - cote(b)); const W = L.reduce((n, b) => n + w(b), 0), jeu = Math.max(0, lg - W) / L.length; let d = Math.min(0, lg - W) / 2, p = 0; for (const b of L) { const e = d + (w(b) + jeu) / 2, q = en(Math.min(lg, Math.max(0, e))), f = en(Math.max(0, e - 3)), g = en(Math.min(lg, e + 3)); d += w(b) + jeu; let x = -(g[1] - f[1]) * s, z = (g[0] - f[0]) * s; const h = Math.hypot(x, z) || 1; x /= h; z /= h; F.push([b, q[0] - x * fond, q[1] - z * fond, Math.atan2(x, z)]); p = Math.max(p, w(b)); } fond += p; }
    return F;
  },
  mettreEnLigne_(F) {
    const j = this.jeu, m = F[F.length >> 1]; navigator.vibrate?.(18); if (j.gb && !j.gbP && !j.fin) return this.poserEnPlace(F); if (this.interdit(F.map(f => f[0]), m[1], m[2], null)) return; const T = F.map(f => f[0]), Q = T.length > 1 ? repartir(m[1], m[2], F.map(f => [f[1], f[2]])) : [[m[1], m[2]]];
    this.donne = true; for (const b of T) b.pasMax = 0; j.grp = new Set(T); j.grpN = (j.grpN || 0) + 1; F.forEach(([b, , , cap], i) => b.aller(...Q[i], cap)); j.grp = null; for (const [u, v] of Q.slice(0, 12)) this.fx.onde(u, v, 2.4, [1, .80, .36], .8); this.son.jouer(T.some(b => b.cav) ? 'ordreCheval' : 'ordre'); this.apprendre(0);
    this.dirait('ligne', T.length > 1 ? 'En ligne ! Chaque troupe prend sa place le long du trait, face à l’ennemi.' : 'Elle tient la ligne que tu as tracée, face à l’ennemi.');
  },
  finLasso(p) {
    const F = this.majLigne(), P = this.lasso_; this.lasso_ = this.ligne_ = this.appui_ = null; if (!P) return; if (F) return this.mettreEnLigne_(F); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of P) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } if (Math.hypot(c - a, d - b) < 16 / E) return this.toucher(p.x, p.y, p.souris, p.maj);
    const pris = this.entoures_(P); let l = this.miens().filter(pris); if (!l.length) l = this.miens('soutien').filter(pris); if (!l.length) l = this.miens('civ').filter(pris); if (!l.length) return; navigator.vibrate?.(14); this.choisir(p.maj ? [...this.sel, ...l] : l); this.voix(l[0]); this.apprendre(4); if (this.ecole && l.length > 1) this.ecole.geste = 'entoure'; this.dirait('lasso', this.sel.size > 1 ? 'Réunies. Glisse depuis l’une d’elles : toutes partent ensemble.' : 'Choisie. Glisse depuis elle pour l’envoyer.');
  },
  /* ----- tracer : mettre en marche ----- */
  debutChemin(p) {
    if (!this.sel.has(p.moi)) this.choisir([p.moi]); const T = [...this.sel].filter(q => !q.mort), M = T.filter(q => !q.civ), L = M.length ? M : T; if (!L.length) { this.mode = 'glisse'; return; } const [x, z] = p.moi.centre(); this.lacher(); this.mode = 'chemin'; this.chemin_ = { L, moi: p.moi, civ: !M.length, P: [[x, z]], tF: 0, d0: [p.x0, p.y0] }; this.suiteChemin(p.x, p.y);
  },
  suiteChemin(px, py) {
    const t = this.chemin_; if (!t) return; this.versSoi(t, px, py); const [x, z] = this.sol(px, py), P = t.P; t.e = [px, py]; t.fin = [x, z]; t.neuf = true; if (!prolonger(P, x, z)) return; t.fin = null; t.bouge = true;
  },
  // le but et la place de chacun, relus dix fois par seconde pendant le tracé
  viserChemin(t) { const n = performance.now(); if (!t.bouge || n - t.tF < 95) return; t.tF = n; t.bouge = false; const [x, z] = t.P[t.P.length - 1]; t.cible = t.civ ? null : this.cibleSous(...t.e, x, z); t.danger = this.perilleux(t.L, t.cible); t.ami = t.civ ? this.aideSous(t, ...t.e) : t.cible ? null : this.nefSous(...t.e) || this.amiSous(t, ...t.e); if (t.soi) { t.cible = t.ami = null; t.danger = false; } t.F = t.civ || t.cible || t.ami || t.soi ? null : this.places(t.L, x, z, this.capFin(t.P)); t.neuf = true; },
  // le trait est sorti de la troupe et y revient, ou le doigt revient d'où il est parti : elle se repliera sur elle-même ; un ennemi plus près du doigt l'emporte
  versSoi(t, px, py) {
    if (t.civ) return; const pres = b => { let m = 1e9; if (b.T.tour && b.membres[0]) return this.presTour_(b.membres[0], px, py); for (const a of b.membres) { const e = this.ecran(a.x, a.y + (b.cav ? 1.6 : 1) * a.ech, a.z); if (e) m = Math.min(m, Math.hypot(e[0] - px, (e[1] - py) * .9)); } return m; }, d = pres(t.moi), l = Math.hypot(px - t.d0[0], py - t.d0[1]); if (!t.sorti && (d > 36 * S || l > 64 * S)) { const [x, z] = t.moi.centre(), [u, v] = this.sol(px, py); t.sorti = d > 36 * S ? 2 : 1; t.dep = Math.atan2(u - x, v - z); }
    if (d > 36 * S) t.sorti = 2; let s = t.sorti === 2 && d < 28 * S || !!t.sorti && l < 26 * S; if (s) for (const b of this.jeu.bats) if (!b.camp && !b.cache && !b.decor && pres(b) < d) { s = false; break; } if (s !== !!t.soi) { t.soi = s; t.bouge = t.neuf = true; if (s) { navigator.vibrate?.(12); this.son.jouer('touche'); } }
  },
  // la flèche se referme en boucle autour de la troupe
  boucle_(b, a0) { const [x, z] = b.centre(), r = this.jeu.terrain(b) + 1.5, P = []; for (let i = 0; i <= 44; i++) { const a = a0 + i / 44 * 5.35; P.push([x + Math.sin(a) * r, z + Math.cos(a) * r]); } return P; },
  // une flèche qui finit sur une troupe amie : la protéger
  amiSous(t, px, py) { const b = this.mienSous(px, py, 34 * S, 1); return b && !b.civ && !b.haut && !b.mort && !t.L.includes(b) && t.L.some(q => !q.civ && !q.haut) ? b : null; },
  // la flèche rougit quand l'ennemi visé bat nos troupes
  perilleux(L, c) { if (!c?.membres || c.mort) return false; let s = 0, n = 0; for (const b of L) if (!b.civ && !b.mort) { s += this.jeu.duel(b, c); n++; } return n > 0 && s <= -n * .5; },
  capFin(P) { const [x, z] = P[P.length - 1]; let k = P.length - 2; while (k > 0 && Math.hypot(P[k][0] - x, P[k][1] - z) < 7) k--; return k < 0 ? 0 : Math.atan2(x - P[k][0], z - P[k][1]); },
  // la place de chacun à l'arrivée, selon la formation de l'armée
  places(L, x, z, cap) {
    if (L.length === 1) return [[L[0], x, z]]; const F = this.armeeDe(L)?.forme || (L.every(b => b.forme_ && b.forme_ === L[0].forme_) ? L[0].forme_ : ''); if (F) { const P = this.jeu.placer(L, F, x, z, cap), Q = repartir(x, z, P.map(p => [p[1], p[2]])); return P.map(([b], i) => [b, ...Q[i]]); }
    const s = Math.sin(cap), o = Math.cos(cap), rg = { hero: 0, inf: 1, cav: 2, arc: 3 }, T = L.slice().sort((a, b) => rg[a.T.famille] - rg[b.T.famille]), par = Math.min(4, Math.ceil(Math.sqrt(T.length * 1.6))), Q = repartir(x, z, T.map((b, i) => { const r = i / par | 0, n = Math.min(par, T.length - r * par), lx = ((i % par) - (n - 1) / 2) * 10.5, lz = -r * 11; return [x + lx * o + lz * s, z - lx * s + lz * o]; })); return T.map((b, i) => [b, ...Q[i]]);
  },
  finChemin() {
    const t = this.chemin_; this.chemin_ = null; if (!t) return; this.trait_ = t.T; const L = t.L.filter(b => !b.mort), [px, py] = t.e; if (!L.length) return this.majRuban(true); if (t.civ) { this.donne = true; this.travail(L, px, py); return this.majRuban('or'); }
    if (t.soi) {
      this.jeu.seReplier(L); this.donne = true; if (this.ecole) this.ecole.geste = 'replie'; navigator.vibrate?.(18); if (!L.every(b => b.T.tour)) this.dirait('repli', 'Rangs serrés, boucliers levés : flèches et coups ricochent. Trace une route pour les relancer.'); return this.majRuban('or');
    }
    if (Math.hypot(px - t.d0[0], py - t.d0[1]) < 18 / E) return this.majRuban(true); // le doigt revenu à son départ renonce
    { const n = !this.cibleSous(px, py, ...t.P[t.P.length - 1]) && this.nefSous(px, py); if (n) { this.embarquer_(L, n); return this.majRuban('or'); } }
    { const j = this.jeu, c = !this.cibleSous(px, py, ...t.P[t.P.length - 1]) && this.amiSous(t, px, py), n = c && j.proteger(L, c); if (n) { this.donne = true; if (this.ecole) this.ecole.geste = 'protege'; const [u, v] = c.centre(); this.fx.onde(u, v, 8, [.30, .62, 1], 1); this.son.jouer('bouclier', u, v); { const q = b => b.T.hero ? HEROS[b.type]?.nom || b.T.nom : b.nom || b.T.nom; this.message(n > 1 ? `${n} troupes protègent ${c.T.hero ? q(c) : 'l’alliée : ' + q(c)}.` : `${q(L[0])} : boucliers levés pour protéger ${c.T.hero ? q(c) : 'la troupe alliée'}.`, 'or'); } return this.majRuban('or'); } }
    const P = t.P, [x, z] = P[P.length - 1], c = this.cibleSous(px, py, x, z); if (!c && L.some(b => b.T.famille === 'arc') && this.murSous(px, py)) { this.majRuban('or'); return this.ordonner(px, py); } if (this.interdit(L, x, z, c)) return this.majRuban(true);
    const cap = this.capFin(P), F = this.places(L, x, z, cap), R = epurer(lisser(P), 1.3).slice(0, 60), a = v => Math.round(v * 10) / 10; this.jeu.tracerMarche(F.map(f => f[0]), JSON.stringify({ P: R.map(p => p.map(a)), F: F.map(f => [a(f[1]), a(f[2])]), cap: Math.round(cap * 1000) / 1000 }), c || null); this.jeu.lancerElan(L, c || null); if (c && !L.every(b => b.T.tour)) this.dirait('elan', 'Arrivés à portée, ils crieront et chargeront. Laisse-leur de la course : le premier choc est le plus fort.');
    this.donne = true; const [ex, ez] = c ? c.membres ? c.centre() : [c.x, c.z] : [x, z]; if (!c && F.length > 1) for (const [, u, v] of F.slice(0, 12)) this.fx.onde(u, v, 2.4, [1, .80, .36], .8); else this.fx.onde(ex, ez, c ? c.membres ? 3.4 : c.r : 3.0, c ? [1, .16, .05] : [1, .80, .36], .8); this.son.jouer(L.some(b => b.cav) ? 'ordreCheval' : 'ordre'); if (c) this.son.jouer('attaque'); this.apprendre(c ? 5 : 0); this.majRuban('or');
  },
  interdit(L, x, z, c) {
    const j = this.jeu, [cx, cz] = c ? c.membres ? c.centre() : [c.x, c.z] : [x, z], [mx, mz] = L[0].centre(); if (!ville.fermee || dansTroie(cx, cz) === dansTroie(mx, mz) || c?.haut && L.every(b => b.T.famille === 'arc')) return false;
    this.son.jouer('non'); this.message(!j.grec ? 'Derrière ces murs, ton peuple est à l’abri. La bataille est dans la plaine.' : dansTroie(mx, mz) ? 'La porte est close : il faut d’abord l’ouvrir.' : j.acte < 2 ? 'Les murs de Troie sont imprenables. Bats d’abord ses alliés.' : 'Les murs de Troie sont imprenables. Il faut une ruse…', 'rouge'); return true;
  },
  // le filet d'or sous le doigt ; une fois lâché, il se défait vers sa pointe et rien ne reste au sol
  majRuban(fin) {
    const n = performance.now(), t = this.chemin_, d = this.cam.d; const R = this.ruban ??= new Ruban(this.jeu.sc); if (R.sc !== this.jeu.sc) return; const U = R.U; U.uT.value = n / 1000 % 1000; const or = (x, z, f) => { const r = Math.random; this.fx.un(x + (r() - .5) * f, hauteur(x, z) + .2 + r() * .3, z + (r() - .5) * f, (r() - .5) * .7, .5 + r() * 1.1, (r() - .5) * .7, .5 + r() * .6, -.25, .03 + d * .0009, .008, 3.0, 1.9, .62, .95); };
    if (this.rubanNef_(R, U, d)) return;
    if (t) { this.viserChemin(t); this.fonte_ = null; U.uF.value = 0; U.uR.value += ((t.danger ? 1 : 0) - U.uR.value) * .3; U.uB.value += ((t.ami || t.soi ? 1 : 0) - U.uB.value) * .3; if (t.soi) t.neuf = true; const ep = this.epaisseur(t); this.ep_ = Math.abs((this.ep_ ?? ep) - ep) > 1 ? ep : (this.ep_ ?? ep) + (ep - (this.ep_ ?? ep)) * .25; U.uK.value = this.ep_; if (t.neuf) { t.neuf = false; const P = t.fin ? [...t.P, t.fin] : t.P; t.T = t.soi ? this.boucle_(t.moi, t.dep) : lisser(P, Math.max(.7, d * .02)); R.tracer(t.soi ? t.L.filter(b => !b.mort && !b.civ).slice(0, 6).map(b => ({ P: b === t.moi ? t.T : this.boucle_(b, t.dep) })) : [{ P: t.T }], Math.min(.62, Math.max(.11, d * .0072)) * S); if (t.fin && Math.random() < .55) or(...t.fin, d * .022); } if (t.charge && Math.random() < .5) { const q = t.fin || t.P[t.P.length - 1]; this.fx.braise(q[0], hauteur(...q) + .2, q[1], .7); } return; }
    if (fin && R.m[0].visible && !this.fonte_) this.fonte_ = { t0: n, T: this.trait_, k: 0, vif: fin === 'or' }; const f = this.fonte_; if (!f) return R.cacher();
    const k = U.uF.value = Math.min(1, (n - f.t0) / (f.vif ? 620 : 220)); if (f.vif && f.T) { const N = Math.min(46, f.T.length); while (f.k < k * N) { const q = f.T[Math.floor(f.k++ / N * f.T.length)]; or(q[0], q[1], .5); } } if (k >= 1) { this.fonte_ = this.trait_ = null; R.cacher(); }
  },
  dessinerLasso(x) {
    const P = this.lasso_; if (!P || P.length < 2) return; x.save(); x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = 'rgba(255,214,120,.07)'; if (!this.ligne_?.F) x.fill(); x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.lineJoin = x.lineCap = 'round'; x.lineWidth = 6; x.strokeStyle = 'rgba(255,196,84,.16)'; x.stroke(); x.lineWidth = 3; x.strokeStyle = 'rgba(214,140,36,.38)'; x.stroke(); x.lineWidth = 1.4; x.strokeStyle = 'rgba(255,238,184,.95)'; x.stroke(); x.restore();
  },
  // une pointe d'or au-dessus de chaque troupe choisie
  pointe(x, px, py) { const y = py - 3 + Math.sin(performance.now() / 260) * 1.6; x.beginPath(); x.moveTo(px - 8, y - 8); x.quadraticCurveTo(px, y - 5, px + 8, y - 8); x.lineTo(px, y + 5); x.closePath(); x.lineWidth = 3.4; x.lineJoin = 'round'; x.strokeStyle = 'rgba(36,20,6,.78)'; x.stroke(); x.fillStyle = '#ffd98a'; x.fill(); },
};

/* ----- côté bataille : une route imposée, puis un but ----- */
export const Marches = {
  tracerMarche(L, s, cible) {
    let o; try { o = JSON.parse(s); } catch { return; } const T = (L || []).filter(b => b && !b.mort), n = T.length, P = o.P; if (!n || !P?.length) return; const lent = Math.min(...T.map(b => b.T.vit)), par = Math.min(3, Math.ceil(Math.sqrt(n)));
    T.forEach((b, i) => {
      const [fx, fz] = o.F?.[i] || P[P.length - 1]; b.aller(fx, fz, o.cap); const cote = n > 1 ? ((i % par) - (Math.min(par, n - (i / par | 0) * par) - 1) / 2) * 6.5 : 0, [x0, z0] = [b.x, b.z], R = []; let x = x0, z = z0; const va = (u, v) => { for (const q of (droit(x, z, u, v) ? [[u, v]] : chemin(x, z, u, v, b.voie ?? b.camp))) { R.push(q); [x, z] = q; } };
      for (let k = 1; k < P.length - 1; k++) { const a = P[k - 1], c = P[k + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; let u = P[k][0] + (c[1] - a[1]) / l * cote * -1, v = P[k][1] + (c[0] - a[0]) / l * cote; if (cote && !droit(P[k][0], P[k][1], u, v)) [u, v] = P[k]; if (Math.hypot(u - x, v - z) > 2.4) va(u, v); } va(...b.poste); if (R.length) b.route = R; b.puis = cible && !cible.mort ? cible : null; if (n > 1) b.pasMax = lent * 1.08;
    });
  },
};
