// Lancement, boucle d'image, écran titre et fin de partie.
import * as THREE from '../lib/three.module.min.js';
import { temps, chargerCheval, creerSoldats, Troupe } from './troupes.js';
import { creerMonde, matDrapeau, hauteur, chargerEmbleme, regard } from './monde.js';
import { Effets } from './effets.js';
import { Jeu, Rendu } from './bataille.js';
import { Son } from './son.js';
import { Interface } from './interface.js';

const $ = i => document.getElementById(i), doigt = matchMedia('(pointer:coarse)').matches, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const q = doigt ? { herbe: 6500, particules: 480, ombre: 1536, chevaux: 130, dpr: 1.75 } : { herbe: 10500, particules: 800, ombre: 2048, chevaux: 130, dpr: 1.75 };
const attendre = () => new Promise(r => setTimeout(r, 0));

async function lancer() {
  const toile = $('toile'), avance = v => { $('jauge').style.width = Math.round(v * 100) + '%'; };
  let r; try { r = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' }); } catch { $('etat').textContent = 'Ce navigateur ne peut pas afficher la 3D. Essaie avec Safari ou Chrome à jour.'; return; }
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .98; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const sc = new THREE.Scene(); sc.fog = new THREE.FogExp2(new THREE.Color(.58, .51, .43), .0030); const cam = new THREE.PerspectiveCamera(42, 1, .5, 1600);
  const S = new THREE.Vector3(-.72, .62, -.30).normalize(), sol = new THREE.DirectionalLight(new THREE.Color(1, .84, .62), 4.5); sol.castShadow = true; sol.shadow.mapSize.set(q.ombre, q.ombre); sol.shadow.bias = -.0006; sol.shadow.normalBias = .05; sc.add(sol, sol.target); sc.add(new THREE.HemisphereLight(new THREE.Color(.62, .74, 1), new THREE.Color(.42, .33, .20), 1.0)); const contre = new THREE.DirectionalLight(new THREE.Color(.55, .68, 1), .55); contre.position.set(.5, .5, .8); sc.add(contre);
  avance(.05); const [cheval] = await Promise.all([chargerCheval(v => avance(.05 + v * .45)), chargerEmbleme()]); await attendre(); const soldats = creerSoldats(); avance(.6); await attendre();
  const M = creerMonde(sc, q); M.eau.uniforms.uS.value.copy(S); avance(.9); await attendre();
  { const p = new THREE.PMREMGenerator(r), e = new THREE.Scene(); e.add(M.ciel.clone()); sc.environment = p.fromScene(e, .02, .1, 1000).texture; sc.environmentIntensity = .32; p.dispose(); }
  const fx = new Effets(sc, q), son = new Son(), rendu = new Rendu(sc, cheval, soldats, Troupe, q); try { son.muet = localStorage.getItem('valorne-muet') === '1'; } catch { }
  let jeu = new Jeu(M, fx, son, sc, 1, true), pause = false, ui; const fr = new THREE.Frustum(), mt = new THREE.Matrix4();
  ui = new Interface({ toile, sur: $('sur'), camera: cam, son, fx, fond: M.carte, calme, drapeau: matDrapeau, lireJeu: () => jeu, actif: () => !jeu.demo && !pause && !jeu.fin, finPartie: v => setTimeout(() => finPartie(v), v ? 5200 : 3600) });

  let dpr = 1; const taille = () => { const W = innerWidth, H = innerHeight; dpr = Math.min(devicePixelRatio || 1, q.dpr); r.setPixelRatio(dpr); r.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H ? 54 : 40; cam.updateProjectionMatrix(); ui.W = W; ui.H = H; const s = $('sur'), d = Math.min(devicePixelRatio || 1, 2); s.width = W * d; s.height = H * d; ui.dprSur = d; fx.uE.value = H * dpr / (2 * Math.tan(cam.fov * Math.PI / 360)); }; addEventListener('resize', taille); taille();

  const demarrer = niv => { son.ouvrir(); for (const m of jeu.batis || []) if (m.mesh && m.camp) sc.remove(m.mesh); for (const t of jeu.ruines || []) sc.remove(t.m); $('fin').hidden = true; if (!jeu.demo) { try { sessionStorage.setItem('valorne-niv', niv); } catch { } location.reload(); return; } jeu = new Jeu(M, fx, son, sc, niv); try { localStorage.setItem('valorne-niv', niv); } catch { } $('titre').hidden = true; document.body.classList.add('joue'); ui.viser(0, 57, cam.aspect < 1 ? 42 : 33, true); ui.cam.d = 80; ui.cam.a = ui.cam.ta = 0; ui.choisir([]); son.jouer('cor'); ui.message('Détruis la Tour de Cendre, au nord. Protège le donjon de Hautgarde.', 'or'); };
  let niv = 1; try { niv = +(localStorage.getItem('valorne-niv') ?? 1); } catch { } const cocher = () => [...$('niveaux').children].forEach((b, i) => b.setAttribute('aria-pressed', i === niv)); cocher(); $('niveaux').onclick = e => { const i = [...$('niveaux').children].indexOf(e.target.closest('button')); if (i >= 0) { niv = i; cocher(); } };
  $('jouer').onclick = () => demarrer(niv); $('rejouer').onclick = () => demarrer(niv); const mettrePause = p => { pause = p; $('pausePage').hidden = !p; }; $('pause').onclick = () => mettrePause(true); $('reprendre').onclick = () => { son.ouvrir(); mettrePause(false); }; $('abandon').onclick = () => location.reload(); document.addEventListener('visibilitychange', () => { if (document.hidden && !jeu.demo && !jeu.fin) mettrePause(true); });
  const finPartie = v => { const t = Math.floor(jeu.fin.t), mn = Math.floor(t / 60); $('fin').className = v ? 'page' : 'page perdu'; $('finTitre').textContent = v ? 'Victoire !' : 'Hautgarde est tombée'; $('finTexte').textContent = v ? 'La Tour de Cendre s’effondre et l’aube se lève sur Valorne.' : 'Les Cendreux tiennent le donjon. Ysoline reviendra.'; $('bilan').innerHTML = [[`${mn} min ${String(t % 60).padStart(2, '0')}`, 'de bataille'], [jeu.tues, 'ennemis battus'], [jeu.pertes, 'soldats perdus']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join(''); $('fin').hidden = false; };

  // qualité ajustée à l'appareil
  let der = performance.now(), acc = 0, nb = 0, manuel = false; const regler = dt => { if (document.hidden || pause) return; acc += dt; nb++; if (acc < 2.5) return; const m = acc / nb; acc = nb = 0; if (m > .030 && q.dpr > .9) { q.dpr = Math.max(.9, q.dpr - .25); taille(); } else if (m > .034 && M.herbe.geometry.instanceCount > 2500) M.herbe.geometry.instanceCount *= .6; else if (m > .036 && sol.shadow.mapSize.x > 1024) { sol.shadow.mapSize.set(1024, 1024); sol.shadow.map?.dispose(); sol.shadow.map = null; } };
  const pas = dt => {
    temps.value += dt; if (!pause) { let n = Math.ceil(dt / .034); for (let i = 0; i < n; i++) jeu.pas(dt / n); jeu.secousse = Math.max(0, jeu.secousse - dt * 1.6); for (const m of M.moulins) m.ailes.rotation.z += dt * .55; const c = ui.cam; if (Math.random() < dt * 34 && !jeu.fin?.victoire) { const f = Math.random() < .5 ? M.feu : M.braseros[Math.random() * M.braseros.length | 0]; fx.braise(...f, f === M.feu ? 2.6 : .7); }
      let g = 0, v = 0; for (const b of jeu.bats) if (b.cav) for (const a of b.membres) if (a.v > 2.5) { const k = son.vol(a.x, a.z); g += k; v = Math.max(v, a.v * Math.min(1, k * 2)); } son.sabots(g, v, dt); son.oreille = [c.x, c.z, c.d]; }
    if (jeu.demo) { // travelling le long de la chevauchée
      const b = jeu.bats[1] || jeu.bats[0], t = temps.value * .11, [x, z] = jeu.bats[0].centre(), cp = jeu.bats[0].cap; const k = 1 - Math.exp(-dt * 2.2); const D = pas.D ??= { x, z, a: cp + 2.2 }; const bv = jeu.bats[0].v * .42; D.x += (x + Math.sin(cp) * (bv - 3) - D.x) * k; D.z += (z + Math.cos(cp) * (bv - 3) - D.z) * k; let e = (cp + .95 + .45 * Math.sin(t) - D.a + Math.PI) % (Math.PI * 2); if (e < 0) e += Math.PI * 2; D.a += (e - Math.PI) * Math.min(1, dt * .8); const R = cam.aspect < 1 ? 15.5 : 11.5, X = D.x + Math.sin(D.a) * R, Z = D.z + Math.cos(D.a) * R, H = Math.max(0, hauteur(D.x, D.z)); cam.position.set(X, Math.max(H + 2.6, Math.max(0, hauteur(X, Z)) + 1.5), Z); cam.lookAt(D.x, H + (cam.aspect < 1 ? 3.0 : 2.4), D.z); ui.cam.x = D.x; ui.cam.z = D.z; ui.cam.d = 14;
    } else { ui.majCamera(dt, jeu.secousse); if (!pause) ui.maj(dt); if (jeu.fin && !pas.f) { pas.f = 1; ui.lacher(); jeu.fin.victoire ? ui.viser(jeu.tourN.x, jeu.tourN.z + 16, 58) : ui.viser(jeu.donjon.x, jeu.donjon.z - 10, 58); document.body.classList.remove('joue'); } }
    if (!pause) fx.maj(dt); fx.finAnneaux(jeu.demo ? 0 : ui.cercles(), dt);
    const c = ui.cam, l = Math.min(74, 15 + c.d * .95), k = l / q.ombre * 8, sx = Math.round(c.x / k) * k, sz = Math.round((c.z - (jeu.demo ? 0 : c.d * .10)) / k) * k; sol.target.position.set(sx, 0, sz); sol.position.set(sx + S.x * 150, S.y * 150, sz + S.z * 150); const o = sol.shadow.camera; if (o.right !== l) { o.left = o.bottom = -l; o.right = o.top = l; o.near = 20; o.far = 290; o.updateProjectionMatrix(); }
    regard.value.set(c.x, Math.max(0, hauteur(c.x, c.z)), c.z, jeu.demo ? 0 : 5 + c.d * .20);
    M.centreHerbe.set(c.x + (cam.position.x - c.x) * .25, c.z + (cam.position.z - c.z) * .25); M.herbe.visible = c.d < 66; cam.updateMatrixWorld(); fr.setFromProjectionMatrix(mt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); rendu.dessiner(jeu, cam, fr); r.render(sc, cam); ui.surcouche(ui.dprSur);
  };
  avance(1); pas(.016); $('chargement').hidden = true; $('accueil').hidden = false;
  window.valorne = { pas, ui, r, cam, sc, M, sol, demarrer, get jeu() { return jeu; }, stop: () => manuel = true };
  const boucle = t => { if (manuel) return; requestAnimationFrame(boucle); const dt = Math.min(.10, (t - der) / 1000); der = t; if (dt <= 0) return; pas(dt); regler(dt); }; requestAnimationFrame(boucle);
  try { const n = sessionStorage.getItem('valorne-niv'); if (n !== null) { sessionStorage.removeItem('valorne-niv'); niv = +n; cocher(); demarrer(niv); } } catch { }
}
lancer().catch(e => { console.error(e); $('etat').textContent = 'Le jeu n’a pas pu se charger. Vérifie ta connexion puis recharge la page.'; });
