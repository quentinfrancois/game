// À lancer quand un modèle change dans donnees/ : `node troie/outils/tasser.mjs`, puis versions.mjs.
// Un nom de paquet à la suite ne refait que celui-là : `node troie/outils/tasser.mjs nymphes`.
// Les modèles pèsent 29 Mo tels quels. Chaque suite de nombres est notée par écarts, octets forts d'un côté, faibles de l'autre,
// puis le tout est compressé : il ne reste qu'un gros tiers à télécharger. jeu/donnees.js refait le fichier à l'octet près.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { deplier } from '../jeu/deplier.js';

const D = fileURLToPath(new URL('../donnees/', import.meta.url)), J = fileURLToPath(new URL('../jeu/', import.meta.url));
const NOMS = ['soldats', 'heros', 'hommes', 'tetes', 'cheval', 'betes', 'creatures', 'arbres', 'geants', 'nymphes', 'dame', 'chevelures'], TAILLE = { Int8Array: 1, Uint8Array: 1, Int16Array: 2, Uint16Array: 2 }, FEUILLE = { p: 2, e: 2, o: 1, u: 2, q: 1, i: 2 };
// les morceaux d'un fichier, lus dans sa description : [début, octets, octets par nombre]
const morceaux = (o, L = []) => { if (!o || typeof o !== 'object') return L; if (Array.isArray(o) && o.length === 3 && TAILLE[o[2]]) L.push([o[0], o[1] * TAILLE[o[2]], TAILLE[o[2]]]); else for (const k in o) if (FEUILLE[k] && Array.isArray(o[k]) && o[k].length === 2 && o[k].every(Number.isInteger)) L.push([o[k][0], o[k][1] * FEUILLE[k], FEUILLE[k]]); else morceaux(o[k], L); return L; };
const coder = (b, t, pas, sep) => { const n = b.length / t, A = t === 2 ? new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) : Uint8Array.from(b), E = A.slice(); for (let i = pas; pas && i < n; i++) E[i] = A[i] - A[i - pas]; const u = new Uint8Array(E.buffer); if (t === 1 || !sep) return u; const r = new Uint8Array(u.length); for (let i = 0; i < n; i++) { r[i] = u[2 * i]; r[n + i] = u[2 * i + 1]; } return r; };
const SEULS = process.argv.slice(2), bilan = SEULS.length ? { ...(await import('../jeu/paquets.js')).PAQUETS } : {}; let avant = 0, apres = 0;
for (const nom of SEULS.length ? SEULS : NOMS) {
  const b = readFileSync(`${D}${nom}.bin`), meta = JSON.parse(readFileSync(`${D}${nom}.json`)), image = (+meta.os || 0) * 12, S = [], T = []; let fin = 0;
  const L = morceaux(meta.table || meta).sort((a, b) => a[0] - b[0]).filter(([o, n], i, A) => n && (!i || o !== A[i - 1][0])), brut = (o, n) => { S.push([o, n, 1, 0, 0]); T.push(b.subarray(o, o + n)); };
  for (const [o, n, t] of L) {
    if (o < fin) throw new Error(`${nom} : morceaux qui se chevauchent à ${o}`); if (o > fin) brut(fin, o - fin); fin = o + n; const q = b.subarray(o, fin); let m = null;
    for (const pas of [0, 1, 2, 3, 4, 8, image]) for (const sep of t === 2 ? [0, 1] : [0]) { if (pas && pas * t >= n) continue; const c = coder(q, t, pas, sep), z = deflateRawSync(c, { level: 6 }).length; if (!m || z < m.z) m = { z, c, pas, sep }; }
    S.push([o, n, t, m.pas, m.sep]); T.push(m.c);
  }
  if (fin < b.length) brut(fin, b.length - fin);
  const tete = Buffer.from(JSON.stringify({ n: b.length, s: S })), long = Buffer.alloc(4); long.writeUInt32LE(tete.length); const paq = deflateRawSync(Buffer.concat([long, tete, ...T]), { level: 9, memLevel: 9 }), u = inflateRawSync(paq);
  if (!Buffer.from(deplier(u.buffer.slice(u.byteOffset, u.byteOffset + u.length))).equals(b)) throw new Error(`${nom} ne se déplie pas à l'identique`);
  writeFileSync(`${D}${nom}.paq`, paq); bilan[nom] = [createHash('sha256').update(paq).digest('hex').slice(0, 8), paq.length, b.length]; avant += b.length; apres += paq.length; console.log(nom.padEnd(10), (b.length / 1e6).toFixed(2), '→', (paq.length / 1e6).toFixed(2), 'Mo');
}
writeFileSync(J + 'paquets.js', `// Écrit par outils/tasser.mjs : l'empreinte de chaque paquet, son poids, et le poids une fois déplié.\nexport const PAQUETS = ${JSON.stringify(bilan)};\n`);
console.log('total', (avant / 1e6).toFixed(1), '→', (apres / 1e6).toFixed(1), 'Mo');
