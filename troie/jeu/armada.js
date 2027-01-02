// L'armada : l'avant-garde des mille cent quatre-vingt-six nefs du Catalogue des vaisseaux (Iliade II, 494 à 759), vingt rameurs à bord (Iliade I, 309). On en voit cent cinquante, espacées : la mer reste ouverte entre elles, et la brume garde les autres.
// Trois finesses de coque selon la distance, mais une seule toile : le même fanion, du large jusqu'au sable.
import * as THREE from '../lib/three.module.min.js';
import { cote } from './monde.js';
import { nef, Bati, matBati, BOIS, BOISC, NOIR, ROUGE, BLEU, BRONZE, OR } from './bati.js';
import { Voiles, Rames, Sillages } from './greement.js';

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, K = 1.12, EAU = .72, borne = (v, a, b) => v < a ? a : v > b ? b : v;
export const TOUTES = 150;
const PRES = 30, MOYEN = 70, SILLONS = 120, ILOTS = [[-250, 596, 112], [-130, 636, 76], [330, 640, 104]];
const sorte = n => { const q = Math.sin(n * 127.1 + 3.7) * 43758.5453; return q - Math.floor(q); };

/* ---------- la nef vue de loin : cent triangles ---------- */
function nefLoin() {
  const B = new Bati().echelle(K), L = 10, l = 2.15, S_ = [-1, -.82, -.5, 0, .5, .86, 1].map(t => { const a = Math.abs(t); return { z: t * L, w: l * Math.max(0, 1 - a ** 2.7) ** .75, k: .10 + 1.25 * a ** 5 + (t < -.7 ? 1.5 * ((-t - .7) / .3) ** 2 : 0), g: 1.95 + .35 * t * t + (t < -.62 ? 2.3 * ((-t - .62) / .38) ** 2 : 0) + (t > .72 ? 1.15 * ((t - .72) / .28) ** 2 : 0) }; });
  for (let i = 0; i < 6; i++) { const p = S_[i], q = S_[i + 1]; for (const s of [-1, 1]) { const Q = (a, b, c, d, col) => s > 0 ? B.quad(b, a, d, c, col, 3) : B.quad(a, b, c, d, col, 3); Q([s * p.w * .5, p.k, p.z], [s * q.w * .5, q.k, q.z], [s * q.w, q.g - .4, q.z], [s * p.w, p.g - .4, p.z], NOIR); Q([s * p.w, p.g - .4, p.z], [s * q.w, q.g - .4, q.z], [s * q.w * 1.03, q.g, q.z], [s * p.w * 1.03, p.g, p.z], ROUGE); } if (i && i < 5) B.quad([-p.w, p.g - .5, p.z], [-q.w, q.g - .5, q.z], [q.w, q.g - .5, q.z], [p.w, p.g - .5, p.z], BOISC, 3); }
  for (const s of [-1, 1]) B.quad([s * .8, 1.5, -5], [s * .8, 1.5, 5.4], [s * .5, 2.75, 5.0], [s * .5, 2.75, -4.6], s > 0 ? [.34, .24, .18] : [.16, .20, .34], 3); // la foule du pont
  B.quad([-.1, 4.2, -L], [.1, 4.2, -L], [.1, 6.3, -L * .97], [-.1, 6.3, -L * .97], NOIR, 3).quad([0, 4.2, -L - .15], [0, 4.2, -L + .2], [0, 6.2, -L * .9], [0, 6.3, -L], NOIR, 3).boite(0, 1.2, .4, .22, 8.4, .22, BOIS, 3);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -5 + i * 2; B.quad([s * 2.1, 1.95, z - .05], [s * 2.1, 1.95, z + .05], [s * 6.0, .62, z + .55], [s * 6.0, .62, z + .2], BOISC, 3); }
  return B.geo();
}

/* ---------- l'équipage ---------- */
const PEAU = [.50, .30, .19], HALE = [.38, .215, .135], LIN = [.66, .61, .50], BLEU2 = [.10, .19, .40], CUIR = [.30, .18, .10], CHEV = [.07, .05, .04];
function marquer(B, n, y, z) { while (B.h_.length < n * 3) B.h_.push(0, 0, 0); while (B.h_.length < B.p.length) B.h_.push(y, z, 1); } // ces sommets-là basculent autour des hanches
// vingt rameurs, assis face à la poupe ; ils se penchent vers elle pour attaquer, et se renversent en tirant
function rameurs() {
  const B = new Bati(); B.h_ = []; for (let i = 0; i < 10; i++) for (const s of [-1, 1]) {
    const z = (-5.5 + i * 10.5 / 9) * K + .15, x = s * 1.34, y = 1.90, q = sorte(i * 2 + (s > 0)), p = q < .5 ? PEAU : HALE, t = q < .30 ? p : q < .62 ? LIN : q < .85 ? BLEU2 : CUIR; B.boite(x, y - .06, z - .36, .44, .24, .84, t === p ? LIN : t, 3);
    const n = B.p.length / 3; B.fut(x, y, z, .23, .32, .78, t, 3, 6, false).fut(x, y + .78, z, .32, .09, .17, t === LIN ? p : t, 3, 6, false).fut(x, y + .92, z - .05, .145, .17, .20, p, 3, 6, false).fut(x, y + 1.10, z - .03, .185, .05, .16, CHEV, 3, 6); for (const e of [-1, 1]) B.repere(x + e * .30, y + .72, z, 0, 1.12).boite(0, -.84, 0, .13, .84, .13, p, 3).fin(); marquer(B, n, y, z);
  } marquer(B, B.p.length / 3, 0, 0); return B;
}
// ceux qui attendent debout, entre les bancs et sur la proue : lance, bouclier, casque à cimier
function debout() {
  const B = new Bati(); B.h_ = []; for (let i = 0; i < 15; i++) {
    const r = sorte(i + 60), r2 = sorte(i + 90), av = i > 10, x = (i % 2 ? .34 : -.34) + (r - .5) * .22 + (av ? (i % 2 ? .25 : -.25) : 0), z = av ? 6.3 + (i - 11 >> 1) * 1.3 : -4.9 + i * 1.04 + (r2 - .5) * .3, y = av ? 1.52 : 1.36, t = r < .5 ? BLEU2 : LIN, a = (r - .5) * .5;
    B.repere(x, y, z, a); for (const e of [-1, 1]) B.fut(e * .15, 0, 0, .09, .13, .92, r2 < .5 ? BRONZE : HALE, 3, 5, false); B.fut(0, .72, 0, .36, .25, .48, t, 3, 7, false).fut(0, 1.16, 0, .25, .33, .66, r2 < .55 ? BRONZE : LIN, 3, 7, false).fut(0, 1.80, 0, .33, .10, .18, t, 3, 7, false).fut(0, 1.94, .02, .15, .18, .24, PEAU, 3, 6, false).fut(0, 2.12, 0, .21, .07, .26, BRONZE, 3, 7); if (r > .3) B.boite(0, 2.22, -.06, .07, .34, .58, r2 < .4 ? LIN : r2 < .7 ? BLEU2 : CHEV, 3);
    B.repere(.42, 1.28, .20, .9, Math.PI / 2).fut(0, 0, 0, .58, .58, .05, r2 < .45 ? BRONZE : r < .6 ? BLEU : LIN, 3, 12).fut(0, .05, 0, .20, .08, .06, OR, 3, 8).fin(); B.boite(-.46, 0, .18, .05, 3.3, .05, BOISC, 3).fut(-.46, 3.3, .18, .065, .004, .36, BRONZE, 3, 4); B.fin();
  } marquer(B, B.p.length / 3, 0, 0); return B;
}
const gens = B => { const g = B.geo(); g.setAttribute('aH', new THREE.Float32BufferAttribute(B.h_, 3)); return g; };

/* ---------- la matière des bâtiments, en série ---------- */
const serie = (homme) => { const m = matBati.clone(); m.onBeforeCompile = (s, r) => { matBati.onBeforeCompile(s, r); let v = s.vertexShader.replaceAll('modelMatrix*vec4(position,1.)', 'modelMatrix*instanceMatrix*vec4(position,1.)');
  if (homme) v = v.replace('#include <common>', '#include <common>\nattribute vec3 aH; attribute vec2 iC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif(aH.z > 0.){ float a_ = .16-iC.y*.46*cos(iC.x-.10*aH.y); vec2 d_ = transformed.yz-aH.xy; transformed.yz = aH.xy+vec2(d_.x*cos(a_)-d_.y*sin(a_), d_.x*sin(a_)+d_.y*cos(a_)); }'); s.vertexShader = v; }; m.customProgramCacheKey = () => 'bati-serie' + (homme ? 1 : 0); return m; };

let GEO = null; const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _u = new THREE.Vector3(1, 1, 1), _v = new THREE.Vector3(), _h = new THREE.Matrix4().makeTranslation(0, EAU, 0), _c = new THREE.Color();

export class Armada {
  // tete : les nefs qui viendront toucher le sable, [x, z] de leur place
  constructor(j, tete) {
    const sc = j.sc; GEO ??= { pres: (() => { const b = new Bati().echelle(K); nef(b, { voile: 3, rames: 0 }); return b.geo(); })(), moyen: (() => { const b = new Bati().echelle(K); nef(b, { voile: 3, rames: 1 }); return b.geo(); })(), loin: nefLoin(), rameurs: gens(rameurs()), debout: gens(debout()) };
    const lot = (g, n, m, reflet = true) => { const q = new THREE.InstancedMesh(g, m, n); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.setColorAt(0, _c.set(1, 1, 1)); q.instanceColor.setUsage(THREE.DynamicDrawUsage); q.count = 0; q.frustumCulled = false; q.castShadow = false; q.receiveShadow = true; q.userData.mobile = true; sc.add(q); if (!reflet) j.M.sansReflet?.(q); return q; }, M0 = serie(0), M1 = serie(1);
    this.pres = lot(GEO.pres, PRES, M0); this.moyen = lot(GEO.moyen, MOYEN, M0); this.loin = lot(GEO.loin, TOUTES, M0, false); this.ram = lot(GEO.rameurs, PRES, M1, false); this.deb = lot(GEO.debout, PRES, M1, false);
    for (const q of [this.ram, this.deb]) { q.geometry = q.geometry.clone(); q.geometry.setAttribute('iC', this[q === this.ram ? 'cR' : 'cD'] = new THREE.InstancedBufferAttribute(new Float32Array(PRES * 2), 2)); }
    this.voiles = new Voiles(sc, PRES); this.toiles = new Voiles(sc, TOUTES, false); this.pli = 0; this.sillages = new Sillages(sc, SILLONS); this.rames = new Rames(sc, Array.from({ length: 10 }, (_, i) => [2.15 * .99 * K, 2.02 * K - EAU, (-5.5 + i * 10.5 / 9) * K, 5.0, 0]), PRES + 40);
    this.L = this.ranger(tete); this.ordre = this.L.map((_, i) => i); this.dist = new Float32Array(this.L.length); this.che = 0;
  }
  // la mer, rang après rang : la baie d'abord, puis le large, sans toucher aux îles
  ranger(tete) {
    const L = tete.map(([x, z], i) => ({ x, z, tete: i + 1 })); let k = 0;
    for (let z = 332; L.length < TOUTES && z < 1440; z += z < 520 ? 47 : 58) { const w = z < 440 ? 216 : z < 530 ? 236 + (z - 440) * 3.4 : 1120, e = z < 520 ? 66 : 88 + (z - 520) * .04, n = Math.floor(w * 2 / e); for (let i = 0; i <= n && L.length < TOUTES; i++) { k++; const x = -w + (i + (k % 2 ? .3 : .7)) * e + (sorte(k) - .5) * 34, v = z + (sorte(k + 500) - .5) * 30; if (Math.abs(x) > w || v < cote(borne(x, -250, 250)) + 42 || ILOTS.some(([a, b, r]) => Math.hypot(x - a, (v - b) * 1.25) < r)) continue; L.push({ x, z: v }); } }
    L.forEach((n, i) => { n.a = sorte(i + 7) * 6.28; n.cap = Math.PI + (n.tete ? 0 : (sorte(i + 31) - .5) * .16); const r = sorte(i + 77); n.style = n.tete ? 0 : r < .52 ? 0 : r < .74 ? 1 : r < .88 ? 3 : 2; n.ton = .84 + .26 * sorte(i + 11); n.ch = .9 + .2 * sorte(i + 13); n.pl = sorte(i + 43); }); return L;
  }
  // reste : les mètres qu'il leur reste à courir ; v : leur vitesse ; vue : [œil, but, angle] de la caméra ; sinon elles sont au mouillage
  maj(t, reste, v, vue, dt = 0) {
    const L = this.L, D = this.dist, O = this.ordre, mouille = !vue, nb = mouille ? 90 : L.length; this.che += v * dt; this.ph = (this.ph || 0) + dt * TAU * (.16 + .09 * v) * (v > .2 ? 1 : 0); this.force = (this.force ?? 1) + ((v > .2 ? 1 : 0) - (this.force ?? 1)) * Math.min(1, dt * 1.5);
    /* au mouillage, les voiles se retroussent sous leurs vergues */ this.pli = borne(this.pli + (v > .2 ? -1 : mouille ? 9 : 1) * dt / 9, 0, 1); let ex = 0, ey = 0, ez = 0, fx = 0, fy = 0, fz = 1, c0 = -1; if (vue) { const [P, Q, F] = vue; [ex, ey, ez] = P; fx = Q[0] - P[0]; fy = Q[1] - P[1]; fz = Q[2] - P[2]; const l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l; c0 = Math.cos(Math.min(1.5, Math.atan(Math.tan(F * .0087) * 1.9) + .10)); }
    for (let i = 0; i < L.length; i++) { const n = L[i]; if (i >= nb || n.posee) { D[i] = 1e9; continue; } const dx = n.x - ex, dy = 3 - ey, dz = n.z + reste - ez, d = Math.hypot(dx, dy, dz); D[i] = mouille ? n.z : d < 46 || (dx * fx + dy * fy + dz * fz) / d > c0 ? d : 1e9; }
    O.sort((a, b) => D[a] - D[b]); let p = 0, m = 0, l = 0; this.voiles.vider(); this.toiles.vider();
    for (const i of O) {
      if (D[i] > 1e8) break; const n = L[i], T = t + n.a, roule = mouille ? .6 : 1, x = n.x + S(T * .3) * .5, z = n.z + reste; _p.set(x, -EAU + .15 * S(T * 1.2), z); _e.set((.020 * S(T * 1.05) - .0018 * v) * roule, n.cap + .03 * S(T * .21), .032 * S(T * .8 + 1) * roule); _q.setFromEuler(_e); _m.compose(_p, _q, _u); _c.setScalar(n.ton);
      const pres = !mouille && p < PRES && D[i] < 190, moyen = !pres && m < (mouille ? 26 : MOYEN), f = borne(this.pli * 1.5 - .5 * n.pl, 0, 1);
      _v.set(0, 8.4 * K, .78 * K).applyMatrix4(_m); (pres ? this.voiles : this.toiles).mettre(_v, _q, 7.6 * K, 5.7 * K, (.86 + .12 * S(T * .7)) * (1 - .6 * this.pli), f, n.style, 1, .06 * S(n.a * 3), n.a, 0);
      if (pres) { this.pres.setMatrixAt(p, _m); this.pres.setColorAt(p, _c); this.ram.setMatrixAt(p, _m); this.ram.setColorAt(p, _c.setScalar(1)); this.cR.setXY(p, this.ph * n.ch + n.a, this.force); this.deb.setMatrixAt(p, n.seule ? ZERO : _m); this.deb.setColorAt(p, _c); this.rames.mettre(_m.multiply(_h), this.ph * n.ch + n.a, this.force, 0, 1); p++; }
      else if (moyen) { this.moyen.setMatrixAt(m, _m); this.moyen.setColorAt(m, _c); m++; } else { this.loin.setMatrixAt(l, _m); this.loin.setColorAt(l, _c); l++; }
      if (v > .2 && D[i] < 620) this.sillages.mettre(x, z, n.cap, Math.min(1, v * .17), 11.2 * K * .9, 2.2 * K, 0, this.che + n.a * 20);
    }
    for (const [q, n] of [[this.pres, p], [this.ram, p], [this.deb, p], [this.moyen, m], [this.loin, l]]) { q.count = n; q.visible = n > 0; if (n) { for (const a of [q.instanceMatrix, q.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } } } this.cR.needsUpdate = this.cD.needsUpdate = true;
    this.voiles.envoyer(); this.toiles.envoyer(); this.rames.envoyer(); this.sillages.envoyer();
  }
  // la place d'une nef à cet instant, pour ceux qui se tiennent sur son pont
  poser(i, t, reste, v, m) { const n = this.L[i], T = t + n.a; m.position.set(n.x + S(T * .3) * .5, -EAU + .15 * S(T * 1.2), n.z + reste); m.rotation.set(.020 * S(T * 1.05) - .0018 * v, n.cap + .03 * S(T * .21), .032 * S(T * .8 + 1)); }
  cacher() { for (const q of [this.pres, this.ram, this.deb, this.moyen, this.loin, this.voiles.mesh, this.toiles.mesh, this.rames.mesh, this.sillages.mesh]) q.visible = false; }
}
