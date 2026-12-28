// À lancer avant chaque mise en ligne : `node troie/outils/versions.mjs`.
// Chaque fichier de code reçoit l'empreinte de son contenu dans la carte d'imports d'index.html.
// Un navigateur ne peut donc plus mêler l'ancienne et la nouvelle version, ce qui donnait un écran noir.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url)), page = racine + 'index.html', imports = {};
for (const d of ['jeu', 'lib']) for (const f of readdirSync(racine + d).sort()) if (f.endsWith('.js') && f !== 'peerjs.min.js') imports[`./${d}/${f}`] = `./${d}/${f}?v=${createHash('sha256').update(readFileSync(`${racine}${d}/${f}`)).digest('hex').slice(0, 8)}`;
const html = readFileSync(page, 'utf8'), carte = `<script type="importmap">${JSON.stringify({ imports })}</script>`, neuf = html.replace(/<script type="importmap">.*?<\/script>/s, carte).replace(/(<script type="module" src=")[^"]*(">)/, `$1${imports['./jeu/main.js'].slice(2)}$2`);
if (!neuf.includes(carte)) throw new Error('carte d’imports absente d’index.html');
if (process.argv.includes('--verifier')) { if (neuf !== html) { console.error('Versions périmées : lance node troie/outils/versions.mjs'); process.exit(1); } } else if (neuf !== html) writeFileSync(page, neuf);
console.log(Object.keys(imports).length + ' fichiers, versions à jour');
