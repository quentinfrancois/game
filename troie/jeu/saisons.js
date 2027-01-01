// Le temps qui passe : neuf minutes de jour, trois de nuit, et une saison par journée. Jamais de pluie.
import * as THREE from '../lib/three.module.min.js';
import { hauteur } from './monde.js';
import { uni } from './nature.js';
import { temps } from './troupes.js';
import { vent } from './vent.js'; import { PRES } from './pre.js';
import { chemin, pointLibre } from './bataille.js';

export const JOUR = 540, SOMBRE = 180, TOUR = JOUR + SOMBRE, CREP = 26;
const R = Math.random, li = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
export const SAISONS = [
  { k: 'printemps', nom: 'Printemps', champ: 1, troupeau: 1.5, chasse: 1, verger: .8, dit: 'Perséphone remonte des Enfers : les arbres fleurissent et les agneaux naissent.', bref: 'Les troupeaux donnent moitié plus.' },
  { k: 'ete', nom: 'Été', champ: 1.5, troupeau: 1, chasse: 1, verger: 1, dit: 'L’herbe jaunit sous Hélios et les épis sont mûrs. C’est le temps de la moisson.', bref: 'Les champs donnent moitié plus, mais la forêt sèche peut prendre feu.' },
  { k: 'automne', nom: 'Automne', champ: .8, troupeau: 1, chasse: 1.6, verger: 1.8, dit: 'Dionysos rougit les feuilles. On chasse, on cueille l’olive et le raisin.', bref: 'La chasse et les vergers donnent bien plus.' },
  { k: 'hiver', nom: 'Hiver', champ: .4, troupeau: .7, chasse: .8, verger: .3, dit: 'Déméter pleure sa fille : la neige couvre les champs. Vis sur tes réserves.', bref: 'Les champs dorment : veille à tes réserves.' }];
const PATHS = {
  printemps: '<path d="M12 9.800a2.400 2.400 0 1 0 0 4.800 2.400 2.400 0 0 0 0-4.800Z"/><path d="M12 8.600C9.600 7 9.800 3.600 12 1.800c2.200 1.800 2.400 5.200 0 6.800ZM12 15.800c2.400 1.600 2.200 5 0 6.800-2.200-1.800-2.400-5.200 0-6.800ZM8.500 11C6 12.500 3 11 2.300 8.300 5 7.300 8 8.600 8.500 11ZM15.500 13.400c2.500-1.500 5.500 0 6.200 2.700-2.700 1-5.700-.3-6.200-2.700ZM8.500 13.400C8 15.800 5 17.100 2.300 16.100 3 13.400 6 11.900 8.500 13.400ZM15.500 11c.5-2.400 3.500-3.700 6.200-2.700C21 11 18 12.500 15.500 11Z"/>',
  ete: '<circle cx="12" cy="12" r="4.600"/><path d="M12 1.500l1.300 4h-2.600ZM12 22.500l1.300-4h-2.600ZM1.500 12l4-1.300v2.600ZM22.500 12l-4-1.300v2.600ZM4.600 4.600l3.700 1.900-1.800 1.800ZM19.400 19.400l-3.700-1.900 1.800-1.800ZM4.600 19.400l1.900-3.700 1.800 1.800ZM19.400 4.600l-1.900 3.700-1.800-1.800Z"/>',
  automne: '<path d="M20.500 3.200C11 2.600 4.400 6.400 4.200 13.200c0 1.700.5 3.100 1.300 4.200l-2.700 3.500 1.500 1.100 2.700-3.500c1.300.7 2.900 1 4.600.8 6.900-.8 9.700-7.600 8.900-16.100ZM8.300 16.900l-1.200-.9C9.500 12.700 12.300 10 16 7.700c-3 2.900-5.500 5.900-7.700 9.200Z" fill-rule="evenodd"/>',
  hiver: '<path d="M11.100 1.500h1.800v3.300l2.300-1.500.9 1.400-3.200 2.100v3.600l3.100-1.800.3-3.800 1.700.1-.2 2.700 2.900-1.700.9 1.600-2.900 1.600 2.500 1.200-.7 1.500-3.400-1.600L14 12l3.100 1.800 3.400-1.600.7 1.500-2.500 1.200 2.900 1.600-.9 1.600-2.900-1.700.2 2.700-1.700.1-.3-3.800-3.100-1.800v3.600l3.200 2.100-.9 1.400-2.300-1.500v3.300h-1.800v-3.300l-2.300 1.500-.9-1.400 3.200-2.100v-3.600L8 15.400l-.3 3.800-1.700-.1.200-2.700-2.900 1.700-.9-1.600 2.900-1.600-2.500-1.200.7-1.500 3.400 1.600L10 12l-3.100-1.800-3.400 1.600-.7-1.500 2.500-1.200-2.900-1.600.9-1.600 2.900 1.700-.2-2.700 1.700-.1.300 3.800 3.100 1.800V6.800L7.900 4.700l.9-1.400 2.300 1.500Z"/>' };
export const dessinSaison = k => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${PATHS[k]}</svg>`;

/* ----- l'horloge de la cité ----- */
export const Saisons = {
  get heure() { return (this.cycle || 0) % TOUR; }, get jourN() { return Math.floor((this.cycle || 0) / TOUR); }, get iSaison() { return this.jourN % 4; }, get saison() { return SAISONS[this.iSaison]; },
  // l'heure dorée : les deux dernières minutes du jour, et un peu l'aube
  get dore() { if (this.cine?.dore !== undefined) return this.cine.dore; const h = this.heure, bas = Math.max(li(h, JOUR - 130, JOUR - 45), this.jourN ? .6 * (1 - li(h, 25, 85)) : 0); return this.gb ? Math.max(bas, .42 - .20 * li(h, 60, 200)) : this.demo || this.acte >= 4 ? 0 : bas; },
  // la part de chaque saison : l'une fond dans l'autre pendant les quarante premières secondes du jour
  poids_() { const p = this.pds_ ??= [1, 0, 0, 0], n = this.iSaison, k = this.jourN ? li(this.heure, 0, 40) : 1; p.fill(0); p[(n + 3) % 4] = 1 - k; p[n] += k; return p; },
  passerTemps(dt) {
    if (this.demo) return; if (this.acte >= 4) { if (this.veille) { this.veille = 0; this.lever(); } return; } const j0 = this.jourN; this.cycle = (this.cycle || 0) + dt * (this.mi?.heure ? .15 : 1); const h = this.heure, v = h < CREP ? this.jourN ? 1 - li(h, 0, CREP) : 0 : h < JOUR - CREP * .5 ? 0 : h < JOUR + CREP ? li(h, JOUR - CREP * .5, JOUR + CREP) : 1; this.nuitVers = v * .90;
    const nuit = v > .5 ? 1 : 0; if (nuit !== (this.veille || 0)) { this.veille = nuit; nuit ? this.coucher() : this.lever(); if (!this.muet_) { if (nuit) { this.dire('info', 'La nuit tombe. La cité se repose, les récoltes attendent l’aube.'); this.son.jouer('choix'); } else if (this.jourN > 0) this.annoncer(); } }
    if (this.jourN !== j0) this.eauSale = true;
  },
  annoncer() { const s = this.saison; this.dire('info', s.nom + '. ' + s.bref); this.son.jouer('pret'); },
  // ce que rapporte chaque source de vivres en cette saison
  moisson(b) { const g = b.tache?.src; return g?.bete ? this.saison.chasse : g && (g.genre === 'ferme' || g.genre === 'champ') ? this.saison.champ : 1; },

  /* ----- la nuit : théâtre, temple, taverne, puis le lit ----- */
  coucher() { for (const b of this.bats) if (b.hab && !b.mort) { b.eveil = 0; b.sortie = null; b.but_ = null; b.essai = 0; if (b.ordre !== 'aller') b.route = []; if (b.tache?.k === 'batir') { b.reprise = b.tache; b.tache = b.avant?.k === 'recolte' ? b.avant : null; } } this.lieuxNuit = null; },
  lever() { for (const b of this.bats) if (b.hab && !b.mort) { this.reveil_(b); if (b.reprise) { if (!b.reprise.bati.mort && !b.reprise.bati.pret) b.tache = b.reprise; b.reprise = null; } b.phase = b.membres[0]?.charge > 0 ? 'rentre' : 'va'; b.but_ = null; b.essai = 0; b.eveil = 0; if (b.ordre !== 'aller') b.route = []; } },
  reveil_(b) { if (b.dodo || b.assis_) { b.dodo = b.assis_ = 0; b.cache = false; } b.sortie = null; },
  // le joueur tire quelques dormeurs du lit
  tirerDuLit(x, z, n) { const L = this.bats.filter(b => b.hab && !b.mort && b.dodo).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z)).slice(0, n); for (const b of L) { this.reveil_(b); b.eveil = 1; } return L; },
  lieux_() { if (this.lieuxNuit) return this.lieuxNuit; const B = this.batis.filter(b => b.camp && b.pret && !b.mort && !b.trace); return this.lieuxNuit = { fete: B.filter(b => b.genre === 'theatre' || b.genre === 'taverne' || b.genre === 'stade'), culte: B.filter(b => b.genre === 'temple' || b.genre === 'tholos' || b.genre === 'autel' || b.genre === 'statue'), toits: B.filter(b => b.genre === 'maison').concat((this.tissu || []).filter(q => q.k === 'i' && q.age >= 1)) }; },
  // vrai tant que la nuit décide pour lui
  soiree(b, a, dt) {
    if (this.auFeu || b.eveil || b.ordre === 'aller') { if (b.dodo || b.assis_) this.reveil_(b); return false; } if (b.tache?.k === 'seau' || b.tache?.k === 'fuit') return false; if (this.tisFige) return true; b.oisif = false; a.geste = null; const L = this.lieux_(), k = (b.id * 7 + this.jourN * 3) % 10, t = this.heure - JOUR;
    if (b.sortie === null || b.sortie === undefined) { const q = k < 4 && L.fete.length ? L.fete[(b.id + this.jourN) % L.fete.length] : k < 7 && L.culte.length ? L.culte[(b.id + this.jourN) % L.culte.length] : 0; b.sortie = q; b.rentre = q ? 92 + (b.id % 7) * 6 : 0; }
    if (b.sortie && t < b.rentre && !b.sortie.mort && this.auSpectacle(b.sortie)) { /* il entre avec le public, et l'on ne le voit plus que parmi les autres (spectacles.js) */ if (b.assis_) return true; const but = b.but_ ??= pointLibre(...this.entreeFete(b.sortie, b.id)), d = Math.hypot(but[0] - a.x, but[1] - a.z); if (d > 2.2) { if (!b.route.length) b.route = chemin(b.x, b.z, ...but, 1); } else { b.route = []; b.assis_ = 1; b.cache = true; a.monte = false; } return true; }
    if (b.sortie && t < b.rentre && !b.sortie.mort) { const q = b.sortie, th = q.genre === 'theatre', cx = q.x + (th ? Math.sin(q.ry || 0) * 1.5 : 0), cz = q.z + (th ? Math.cos(q.ry || 0) * 1.5 : 0), pas_ = th ? .8 : 1.3, r = th ? 2.0 : q.genre === 'statue' || q.genre === 'autel' ? q.r + 1.6 : q.r + 1.8, an = (q.ry || 0) + (th ? Math.PI : 0) + (((b.id * .618) % 1) - .5) * (th ? 3.4 : 1.7); const but = b.but_ ??= pointLibre(cx + Math.sin(an) * (r + (b.id % 3) * pas_), cz + Math.cos(an) * (r + (b.id % 3) * pas_)), d = Math.hypot(but[0] - a.x, but[1] - a.z); if (d > 2.2) { if (!b.route.length) b.route = chemin(b.x, b.z, ...but, 1); } else { b.route = []; a.versX = q.x + (th ? Math.sin(q.ry || 0) * 9 : 0); a.versZ = q.z + (th ? Math.cos(q.ry || 0) * 9 : 0); a.geste = q.genre !== 'statue' && q.genre !== 'autel' && q.genre !== 'temple' && q.genre !== 'tholos' && (this.t * .23 + b.id * .37) % 1 < .22 ? 'vCri' : 'vRepos'; } return true; }
    if (b.sortie) { b.sortie = 0; b.but_ = null; b.route = []; if (b.assis_) { b.assis_ = 0; b.cache = false; } }
    // chacun rentre chez soi et souffle la lampe
    const N = L.toits.length; if (!N) { a.geste = 'vRepos'; return true; } if (!b.toit || b.toit.mort || !L.toits.includes(b.toit)) b.toit = L.toits[(b.id * 13) % N]; const q = b.toit, but = b.but_ ??= pointLibre(q.x + Math.sin(q.ry || 0) * ((q.d || q.r) / 2 + 1.4), q.z + Math.cos(q.ry || 0) * ((q.d || q.r) / 2 + 1.4)), d = Math.hypot(but[0] - a.x, but[1] - a.z); if (d > 2.4) { b.vaine = (b.vaine || 0) + dt; if (!b.route.length) b.route = chemin(b.x, b.z, ...but, 1); if (b.vaine < 70) return true; } b.vaine = 0; b.route = []; b.dodo = 1; b.cache = true; a.monte = false; return true;
  },

  /* ----- la guerre dans le noir ----- */
  // à quelle distance on repère l'ennemi
  acuite(b) { return this.veille ? b.mode === 'defense' ? .8 : b.T.famille === 'arc' ? .72 : .5 : 1; },
  // frapper de nuit une troupe qui n'a rien vu venir : cinq secondes de panique
  embuscade(s, c) { if (!this.veille || !s || !c || s.camp === c.camp || s.civ || c.civ) return 1; if (c.surT === undefined || this.t - c.surT > 45) { if (c.cible || c.melee) { c.surT = this.t - 6; return 1; } c.surT = this.t; if (s.camp && !this.muet_) { this.dire('info', 'Embuscade ! ' + c.T.nom + ' : pris par surprise dans la nuit.'); this.gloire = Math.min(100, this.gloire + 4); } else if (!s.camp && c.camp) this.dire('alerte', c.T.nom + ' : attaqués dans le noir !'); } return this.t - c.surT < 5 ? 1.7 : 1; },
  // de nuit, on ne voit sur la carte que ce qui approche de ses troupes et de ses murs
  apercu(b) { if (!this.veille) return true; const [x, z] = b.centre(); return this.bats.some(q => q.camp && !q.cache && Math.hypot(q.x - x, q.z - z) < 42) || this.batis.some(q => q.camp && !q.trace && Math.hypot(q.x - x, q.z - z) < (q.genre === 'tourGuet' || q.genre === 'tourCatapulte' ? 74 : 44)); },
};

/* ----- pétales, poussière d'or, feuilles mortes et flocons ----- */
export class Flocons {
  constructor(sc, n) {
    const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), b = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a.set([R(), R(), R()], i * 3); b.set([R(), R(), R(), (i + .5) / n], i * 4); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aR', new THREE.BufferAttribute(b, 4)); this.U = { uT: temps, uAirM: vent.U.uAirM, uSa: uni.saison, uNu: uni.nuit, uC: { value: new THREE.Vector3() }, uE: { value: 800 }, uB: { value: new THREE.Vector3(70, 30, 70) }, uF: { value: 1 }, uPres: PRES.uPres };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.U, vertexShader: `attribute vec4 aR; uniform vec4 uSa; uniform vec2 uAirM; uniform float uT, uE, uF, uNu; uniform vec4 uPres; uniform vec3 uC, uB; varying vec4 vC; varying vec2 vF; void main(){
 float hi = uSa.w, au = uSa.z, pr = uSa.x, part = pr*.42+uSa.y*.20+au*.55+hi*1.; float ch = pr*.62+uSa.y*-.10+au*1.05+hi*1.35; vec3 v = vec3(0., -ch*(.7+.6*aR.y), .25*(aR.z-.5)); vec3 p = position*uB+v*uT; p.xz += uAirM*(.12+.10*aR.x); p.x += sin(uT*(.7+aR.x)+aR.y*40.)*(.8*au+.7*pr+.35*hi); p.z += cos(uT*(.6+aR.z)+aR.x*30.)*(.8*au+.7*pr+.35*hi); p = mod(p-uC, uB)-uB*.5; vec3 w = p+uC;
 vec4 m = viewMatrix*vec4(w,1.); gl_Position = projectionMatrix*m; float t = (pr*.15+uSa.y*.07+au*.30+hi*.13)*mix(1., .26, uPres.x); /* vus d'un cheval, des pétales à leur vraie taille */ gl_PointSize = clamp(t*(.7+.7*aR.z)*uE/max(1.,-m.z), 1.2, mix(26., 9., uPres.x)); vec3 q = abs(p)/(uB*.5); float bo = (1.-smoothstep(.75,1.,max(q.x,q.z)))*smoothstep(1.,.8,q.y)*smoothstep(2.5,7.,-m.z); vF = vec2(uT*(1.2+2.*aR.x)+aR.y*20., au+pr);
 vec3 c = pr*mix(vec3(1.,.72,.80), vec3(1.,.93,.93), aR.z)+uSa.y*vec3(1.2,.90,.45)+au*mix(vec3(.80,.16,.04), vec3(1.,.55,.08), aR.z)+hi*vec3(.93,.96,1.); vC = vec4(c*(1.-.72*uNu), bo*uF*step(aR.w, part)*(pr*.9+uSa.y*.35+au*.95+hi*.85)); }`,
      fragmentShader: `varying vec4 vC; varying vec2 vF; void main(){ if(vC.a < .01) discard; vec2 q = gl_PointCoord*2.-1.; float c = cos(vF.x), s = sin(vF.x); vec2 p = vec2(q.x*c-q.y*s, q.x*s+q.y*c); p.x *= mix(1., 1.9+abs(sin(vF.x*.7))*1.6, vF.y); float r = length(p), a = 1.-smoothstep(mix(.25,.82,vF.y), 1., r); if(a < .02) discard; gl_FragColor = vec4(vC.rgb*(.82+.18*q.y), vC.a*a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.m.frustumCulled = false; this.m.renderOrder = 6; sc.add(this.m);
  }
  maj(c, uE, demo) { this.m.visible = !demo && c.d < 130; if (!this.m.visible) return; const l = Math.min(110, 34 + c.d * .9); this.U.uB.value.set(l, l * .5, l); this.U.uC.value.set(c.x, Math.max(0, hauteur(c.x, c.z)) + l * .20, c.z + c.d * .12); this.U.uE.value = uE; this.U.uF.value = 1 - li(c.d, 90, 130); }
}

/* ----- à l'écran : le cadran ----- */
const RAPPORT = v => v > 1.05 ? `<b class="plus">+${Math.round((v - 1) * 100)} %</b>` : v < .95 ? `<b class="moins">−${Math.round((1 - v) * 100)} %</b>` : '<span>égal</span>';
export const Cadran = {
  majTemps() {
    const e = document.getElementById('temps'), j = this.jeu; if (!e) return; const cache = j.acte >= 4 || j.demo; if (e.hidden !== cache) e.hidden = cache; if (cache) return; const h = j.heure, nuit = h >= JOUR, p = nuit ? (h - JOUR) / SOMBRE : h / JOUR, k = j.saison.k + nuit; if (this.tpsK !== k) { this.tpsK = k; e.dataset.saison = j.saison.k; e.classList.toggle('nuit', nuit); e.innerHTML = `<svg viewBox="0 0 40 24" aria-hidden="true"><path d="M4 21A16 16 0 0 1 36 21" fill="none" stroke="currentColor" stroke-width="1.600" stroke-dasharray="1.500 2.600" opacity=".65"/><path d="M1.500 21.500h37" stroke="currentColor" stroke-width="1.400" opacity=".5"/>${nuit ? '<path class="astre" d="M1.800-4.400A4.700 4.700 0 1 0 4.400 1.800 3.700 3.700 0 0 1 1.800-4.400Z"/>' : '<circle class="astre" r="4.300"/>'}</svg>${dessinSaison(j.saison.k)}<span>${j.saison.nom}</span>`; e.setAttribute('aria-label', `${j.saison.nom}, ${nuit ? 'nuit' : 'jour'}`); }
    const a = Math.PI * (1 - p), as = e.querySelector('.astre'); as.setAttribute('transform', `translate(${(20 + 16 * Math.cos(a)).toFixed(1)} ${(21 - 16 * Math.sin(a)).toFixed(1)})`);
  },
  ficheTemps(j) {
    const h = j.heure, nuit = h >= JOUR, r = Math.ceil((nuit ? TOUR - h : JOUR - h) / 60), s = j.saison, L = [['Champs', 'champ'], ['Troupeaux', 'troupeau'], ['Chasse', 'chasse'], ['Vergers', 'verger']];
    return [s.nom, 'T' + j.jourN + nuit + r, `<p class="conte sans">${s.dit}</p><p>${nuit ? `Il fait nuit. L’aube dans <b>${r} min</b>.` : `Il fait jour. La nuit dans <b>${r} min</b>.`} Une journée dure une saison.</p><table class="annee"><tr><th></th>${SAISONS.map((q, i) => `<th class="${i === j.iSaison ? 'ici' : ''}">${dessinSaison(q.k)}<span>${q.nom}</span></th>`).join('')}</tr>${L.map(([n, k]) => `<tr><td>${n}</td>${SAISONS.map((q, i) => `<td class="${i === j.iSaison ? 'ici' : ''}">${RAPPORT(q[k])}</td>`).join('')}</tr>`).join('')}</table><p>La nuit, le peuple va au théâtre, au temple ou à la taverne, puis dort : ni récolte ni chantier. Les armées se voient deux fois moins loin, et une troupe surprise subit bien plus de dégâts.</p>`];
  },
};

