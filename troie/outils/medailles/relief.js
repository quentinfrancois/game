// le relief d'une pose, pour graver les médailles : normales (repère de l'œil) et distance
return await T(async () => {
  window.UG ||= { value: 0 }; const r = troie.r, sc = troie.sc, M3 = await import('/lib/three.module.min.js').catch(() => import(new URL('./lib/three.module.min.js', location.href).href));
  const L = []; troie.rendu.parure.g.traverse(o => o.userData.deP = 1); sc.traverse(o => { if (o.isMesh && (o.geometry.attributes.aOs || o.userData.deP) && [o.material].flat().every(m => m.isMeshLambertMaterial || m.isMeshStandardMaterial)) { o.userData.grave = 1; L.push(o); } }); window.G3 = M3; window.GL_ = L;
  for (const o of L) for (const m of [o.material].flat()) { if (m.gab) continue; m.gab = 1; const old = m.onBeforeCompile, k = m.customProgramCacheKey; const key = k.call(m); m.onBeforeCompile = function (s, q) { old?.call(m, s, q); s.uniforms.uGab = UG; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGab;').replace(/}\s*$/, '\nif(uGab > .5){ vec3 nG = vec3(0.,0.,1.);\n#ifndef FLAT_\nnG = normalize(normal);\n#endif\n gl_FragColor = vec4(nG, vViewPosition.z); }\n}'); }; m.customProgramCacheKey = () => key + '|gab'; m.needsUpdate = true; }
  window.GRAVER = (p, c, fov, N) => { const cam = new M3.PerspectiveCamera(fov, 1, .1, 200); cam.position.set(...p); cam.lookAt(...c); cam.updateMatrixWorld(); const rt = window.RT_ ||= new M3.WebGLRenderTarget(N, N, { type: M3.FloatType, format: M3.RGBAFormat, samples: 0 }); const cach = []; sc.traverse(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) if (!o.userData.grave && o.visible) { o.visible = false; cach.push(o); } }); const bg = sc.background, fog = sc.fog, am = r.shadowMap.autoUpdate; sc.background = null; r.shadowMap.autoUpdate = false; UG.value = 1; const cc = r.getClearColor(new M3.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.render(sc, cam); const b = new Float32Array(N * N * 4); r.readRenderTargetPixels(rt, 0, 0, N, N, b); r.setRenderTarget(null); r.setClearColor(cc, ca); UG.value = 0; sc.background = bg; r.shadowMap.autoUpdate = am; cach.forEach(o => o.visible = true); const u = new Uint8Array(b.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  return L.length + ' ' + L.filter(o => o.visible).length;
});

// les poses des médailles. window.PRISE(nom, cam, avance, n) ; les images vont dans window.PR[nom]
return await T(() => { window.H = troie.jeu.heros.membres[0]; const J = troie.jeu; window.PR = {}; J.siege = null; J.renfort = 9e9; for (const b of [...J.bats]) if (b !== J.heros) J.retirer(b); J.creatures = []; J.helepole = null; J.betes = [];
 window.PAS1 = (n, f) => { for (let i = 0; i < n; i++) { f?.(i); I.t = 5; I.libre = 9; I.a = H.cap + Math.PI; troie.fluide.sonde = []; troie.pas(1 / 60); troie.fluide.sonde = null; J.lent = 1; I.rl = 1; I.vise = 0; I.fige = 0; troie.rendu.dessiner(J, troie.cam, troie.fr); } };
 window.POSE0 = (v, pouce, ep) => { H.x = 20; H.z = -4; H.cap = 1.57; H.v = v; H.cabre = 0; H.saut_ = null; I.sx = 0; I.sy = -pouce; J.heros.main.eperon = ep || 0; I.jet = null; I.ecu = 0; const D = J.poigne_(H); D.au = null; D.mode = ''; D.change = null; D.vide = 0; D.tL = -99; D.k = 0; troie.rendu.parure.frais = true; J.cycle = 720 + 200; PAS1(70); return D; };
 // g : l'angle autour de lui, dist, h : hauteur de l'œil, (av, y) : ce qu'on regarde, devant lui et en hauteur ; fov
 window.PRISE = (nom, [g, av, y, la, h = .5, dist = 14]) => { h += y; const fov = 2 * Math.atan(la / 2 / dist) * 57.2958, w = H.cap + g, cx = H.x + Math.sin(H.cap) * av, cz = H.z + Math.cos(H.cap) * av, p = [cx + Math.sin(w) * dist, H.y + (H.ty || 0) + h, cz + Math.cos(w) * dist], c = [cx, H.y + (H.ty || 0) + y, cz]; troie.cadrer(p, c); troie.rendu.dessiner(J, troie.cam, troie.fr); (PR[nom] ||= []).push(GRAVER(p, c, fov, 384)); return PR[nom].length; };
 return 1; });

// le coup : la lance se lève, et s'abat vers l'avant
await T(() => { PR.coup = []; const D = POSE0(13, 1, 0), C = [-1.60, .95, 2.95, 5.3]; const va = (u, v, n) => PAS1(n, () => { D.mode = 'arme'; D.au = null; D.u = u; D.v = v; }); va(.06, .15, 26); PRISE('coup', C); for (const [u, v, n] of [[.05, .45, 5], [0, .85, 6], [0, .95, 5], [.04, .5, 3], [.06, .05, 4], [.06, .0, 6]]) { va(u, v, n); PRISE('coup', C); } });
return await T(() => PR.coup.length);

// la lance jetée
await T(() => { PR.jet = []; const D = POSE0(13, 1, 0), C = [-1.60, .30, 3.35, 4.5]; I.jet = { dy: 6 }; PAS1(30); PRISE('jet', C); PAS1(6); PRISE('jet', C); I.jet = null; troie.jeu.mainLeve_(H); for (const n of [4, 4, 4, 6, 8]) { PAS1(n); PRISE('jet', C); } });
return await T(() => PR.jet.length);

// le bouclier : levé devant lui, baissé, puis levé
await T(() => { PR.ecu = []; const D = POSE0(0, 0, 0), C = [1.0, -.62, 3.42, 3.1]; const leve = n => PAS1(n, () => { I.ecu = 1; D.ey = .80; D.eh = .30; D.tV = 1e9; }); leve(40); PRISE('ecu', C); I.ecu = 0; troie.jeu.mainLeve_(H); PAS1(26); PRISE('ecu', C); for (const n of [3, 2, 2, 3, 6]) { leve(n); PRISE('ecu', C); } });
return await T(() => PR.ecu.length);

// le saut, puis le cabré
await T(() => { PR.saut = []; POSE0(11, 1, 0); const C = [-1.57, .40, 2.75, 6.1]; troie.jeu.bondir_(); const L = []; for (let i = 0; i < 90 && (i < 4 || H.saut_); i++) { PAS1(1); L.push(H.saut_?.u ?? -1); if (H.saut_ && PR.saut.length < 7 && H.saut_.u >= PR.saut.length / 7 + .04) PRISE('saut', C); } window.LS = L; });
await T(() => { PR.cabre = []; POSE0(0, 0, 0); const C = [-1.57, .25, 3.15, 6.1]; troie.jeu.bondir_(); const d = H.cabre; for (let i = 0; i < 7; i++) { PAS1(Math.max(1, Math.round(d * 60 / 8))); PRISE('cabre', C); } });
return await T(() => [PR.saut.length, PR.cabre.length, LS.length]);
