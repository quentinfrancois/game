// Avant de jouer, tout passe une fois par la puce graphique : chaque forme, chaque image, chaque matière, même celles qu'on ne voit pas encore.
// Sans cela, un soldat vu de près ou un quartier découvert en déplaçant la carte n'y partait qu'au premier regard, et l'image s'arrêtait net pendant le geste.
// On ne dessine presque rien : trois points de chaque forme, dans un coin d'un seul point de l'écran. L'envoi et la préparation, eux, sont complets.
const FAITS = new WeakSet(), rien = () => { };
// une puce Apple ne lit que seize images par matière ; au-delà, elle refuse de dessiner, sans rien dire au jeu. Un ordinateur d'essai en accepte trente-deux : on compte donc nous-mêmes
const IMAGES = new Set([35678, 35679, 35680, 35682, 36289, 36298, 36299, 36300, 36303, 36306, 36307, 36308, 36311]), SEIZE = 16;
const compter = r => { for (const p of r.info.programs) { let n = 0; const L = [], lire = S => { for (const u of S) if (u.seq) lire(u.seq); else if (IMAGES.has(u.type)) { n += u.size || 1; L.push(u.id); } }; lire(p.getUniforms().seq); if (n > SEIZE) console.error(`Matière invisible sur iPhone et iPad : ${n} images lues, ${SEIZE} au plus (${L.join(' ')})`); } };

// r, sc, cam : comme pour une image ; ailleurs(cam) : dessine aussi la scène là où elle est vue autrement (le reflet). Ce qui est déjà prêt n'est pas refait
export function chauffer(r, sc, cam, ailleurs) {
  const O = [], G = new Map(), Q = []; let neuf = 0;
  const voir = o => { // tout ce qui se dessine, et les groupes qui le portent ; jamais les lumières, dont le nombre change les matières
    if (o.isLight) return; const dessin = o.isMesh || o.isPoints || o.isLine || o.isSprite, g = dessin && o.geometry, vu = !dessin || FAITS.has(o) && FAITS.has(g);
    if (dessin && !vu) { neuf++; Q.push(o, g); } O.push([o, o.visible, o.frustumCulled, o.isInstancedMesh ? o.count : -1, ['onBeforeRender', 'onBeforeShadow'].map(k => Object.hasOwn(o, k) ? o[k] : null)]); o.onBeforeRender = o.onBeforeShadow = rien; /* les troupes y remettent leur compte, souvent zéro */ o.visible = !vu || !dessin; o.frustumCulled = false; if (o.isInstancedMesh) o.count = Math.min(1, o.instanceMatrix.count);
    if (dessin && !vu && !G.has(g)) { G.set(g, [g.drawRange.start, g.drawRange.count, g.instanceCount]); if (!Array.isArray(o.material)) g.setDrawRange(0, 3); if (g.isInstancedBufferGeometry) g.instanceCount = 1; }
    for (const e of o.children) voir(e);
  };
  for (const o of sc.children) voir(o);
  if (neuf) { const t = r.getScissorTest(), a = r.shadowMap.needsUpdate; try { r.compile(sc, cam); r.setScissor(0, 0, 1, 1); r.setScissorTest(true); r.shadowMap.needsUpdate = true; r.render(sc, cam); ailleurs?.(cam); for (const q of Q) FAITS.add(q); compter(r); } finally { r.setScissorTest(t); r.shadowMap.needsUpdate = a; } }
  for (const [o, v, f, n, [a, b]] of O) { o.visible = v; o.frustumCulled = f; if (n >= 0) o.count = n; if (a) o.onBeforeRender = a; else delete o.onBeforeRender; if (b) o.onBeforeShadow = b; else delete o.onBeforeShadow; } for (const [g, [d, n, i]] of G) { g.setDrawRange(d, n); if (i !== undefined) g.instanceCount = i; }
  return neuf;
}
