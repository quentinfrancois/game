// casque.mjs : met la forme du casque attique (jeu/casque.js) dans /tmp/cq/casque.json, pour que coiffes_h.py le pose sur les têtes d'Hector et d'Énée
//   node outils/personnages/tetes-heros/casque.mjs
import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('../../../', import.meta.url)), D = '/tmp/cq/'; mkdirSync(D, { recursive: true });
copyFileSync(R + 'lib/three.module.min.js', D + 'three.mjs'); copyFileSync(R + 'lib/three.core.min.js', D + 'three.core.min.js');
writeFileSync(D + 'casque.mjs', readFileSync(R + 'jeu/casque.js', 'utf8').split('\n').map(l => l.startsWith('import * as THREE') ? "import * as THREE from './three.mjs';" : l.startsWith('import ') ? 'const ombrer = () => 0, uni = {}, habits = {}, couleursFanion = () => 0;' : l).join('\n'));
const { casque, CASQUE } = await import(D + 'casque.mjs'), g = casque(), a = k => [...g.attributes[k].array].map(x => +x.toFixed(5)), C = [];
for (let i = 0; i <= 60; i++) { const u = i / 60; C.push([...CASQUE.crete(u), ...CASQUE.sens(u), CASQUE.long(u)]); }
writeFileSync(D + 'casque.json', JSON.stringify({ p: a('position'), n: a('normal'), c: a('color'), m: a('aMe'), i: [...g.index.array], C })); console.log('casque', g.attributes.position.count, 'points');
