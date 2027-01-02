// Toutes les répliques écrites d'une mission, lues dans son code : node repliques.mjs plage
// plage-guide : ce que dit Athéna à qui apprend à jouer. Un paquet à part, que le jeu ne charge que pour lui
// --verifier : dit lesquelles n'ont pas encore de voix dans sons/voix, guide compris (le jeu les lit alors en direct, avec la voix de l'appareil)
// --bouche : reçoit des répliques sur l'entrée, rend la place de chaque mot dans les gestes de la bouche (jeu/paroles.js)
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const jeu = fileURLToPath(new URL('../../jeu/', import.meta.url)), sons = fileURLToPath(new URL('../../sons/voix/', import.meta.url));
const FICHIERS = { plage: 'premier.js' }; const GUIDE = '-guide', GUIDEES = new Set(['plage']);
const mission = process.argv[2] || 'plage', lire = f => readFileSync(jeu + f, 'utf8');

export function repliques(mission) {
  if (mission.endsWith(GUIDE)) return lecons();
  const s = lire(FICHIERS[mission]), L = [], noter = (i, qui, t) => L.push([i, qui, t]);
  const QUI = [...new Set([...s.matchAll(/voix: \[([^\]]*)\]/g)].flatMap(m => m[1].match(/\w+/g)))].join('|');
  for (const m of s.matchAll(new RegExp(`\\['(${QUI})', '([^']*)'(?=[\\],])(?!, '(?:${QUI})')`, 'g'))) if (/[ .!?]/.test(m[2])) noter(m.index, m[1], m[2]);
  for (const m of s.matchAll(/conseil\(j, r, '([^']*)'/g)) noter(m.index, 'ulysse', m[1]); // les conseils d'Ulysse
  for (const m of s.matchAll(/carton\(\{ mot: 1, titre: '([^']*)'/g)) noter(m.index, 'demodocos', m[1]); // les phrases sur fond noir
  const Q = s.indexOf('const QUIZ = ['); if (Q > 0) for (const m of s.slice(Q, s.indexOf('\n];', Q)).matchAll(/^ {2}\['([^']*)', \[\[.*?\]\], '([^']*)'\]/gm)) { noter(Q, 'idaia', m[1]); noter(Q, 'idaia', 'Oui. ' + m[2]); noter(Q, 'idaia', 'Non. ' + m[2]); }
  for (const m of s.matchAll(/\['(\w+)', n === 3 \? '([^']*)' : n \? '([^']*)' : '([^']*)'/g)) for (const t of m.slice(2)) noter(m.index, m[1], t);
  return L.sort((a, b) => a[0] - b[0]).map(l => l.slice(1));
}
// les leçons d'Athéna (jeu/lecons.js) : toutes les phrases entières du fichier, et celles que `batir` compose avec le nom du bouton ; puis ce que guide.js répond à une erreur
const nu = f => lire(f).replace(/\/\*.*?\*\//gs, '').replace(/(^|\s)\/\/.*$/gm, ''); // sans les commentaires : leurs apostrophes cacheraient des phrases
function lecons() {
  const s = nu('lecons.js'), L = new Set(); for (const m of s.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) if (!/\b(?:t|mot): $/.test(s.slice(0, m.index)) && / /.test(m[1]) && /^[A-ZÀ-Ý«]/.test(m[1]) && /[.!?]$/.test(m[1])) L.add(m[1]);
  for (const m of s.matchAll(/batir\('\w+', '\w+', '[^']*', '([^']*)'/g)) { L.add(`Maintenant, touche « ${m[1]} ».`); L.add(`Ce n’est pas celui-là. Touche la croix, et nous allons chercher « ${m[1]} ».`); }
  for (const m of nu('guide.js').matchAll(/(?<!message\()'([A-ZÀ-Ý«][^'\\\n]{24,}[.!?])'/g)) L.add(m[1]); return [...L].map(t => ['athena', t]);
}
if (process.argv.includes('--bouche')) {
  const s = lire('paroles.js'), bout = s.slice(s.indexOf('const LETTRES'), s.indexOf('// l\'horloge des visages')), dire = new Function(bout + '; return dire_;')();
  console.log(JSON.stringify(JSON.parse(readFileSync(0, 'utf8')).map(t => { const F = dire(t).fin, a = k => +(dire(t.slice(0, k)).fin / F).toFixed(4); return [...t.matchAll(/[\p{L}’'-]+/gu)].map(m => [m[0], a(m.index), a(m.index + m[0].length)]); })));
} else if (process.argv.includes('--verifier')) {
  const M = [mission, mission + GUIDE].filter((m, i) => !i || GUIDEES.has(mission)).flatMap(m => { const f = sons + m + '.voix', b = existsSync(f) && readFileSync(f), T = b ? JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()) : {}; return repliques(m).filter(([q, t]) => !T[q + '|' + t]); });
  console.log(M.length ? `${M.length} réplique(s) sans voix, lues en direct par l'appareil :\n` + M.map(l => l.join(' : ')).join('\n') : 'Toutes les répliques ont leur voix.');
} else console.log(JSON.stringify(repliques(mission)));
