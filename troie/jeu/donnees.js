// Les gros modèles arrivent en paquets (outils/tasser.mjs) et restent rangés dans l'appareil : à la deuxième visite, plus rien à télécharger.
// L'empreinte dans l'adresse garantit la bonne version. Sans rangement ni décompression, on relit le fichier d'origine.
import { PAQUETS } from './paquets.js';
import { deplier } from './deplier.js';

const D = new URL('../donnees/', import.meta.url), RAYON = 'kleos-donnees', adresse = n => new URL(`${n}.paq?v=${PAQUETS[n][0]}`, D).href;
const rayon = (async () => { try { return await caches.open(RAYON); } catch { return null; } })();
async function lireFlux(r, suivi) { const lec = r.body.getReader(), L = []; let n = 0; for (;;) { const { done, value } = await lec.read(); if (done) break; L.push(value); n += value.length; suivi?.(value.length); } const u = new Uint8Array(n); let o = 0; for (const b of L) { u.set(b, o); o += b.length; } return u; }
const ouvrir = u => new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(deplier);
const demander = async (u, o) => { const r = await fetch(u, o); if (!r.ok) throw new Error(`${r.status} ${u}`); return r; };

// la description d'un modèle porte la même empreinte que son paquet : une ancienne, gardée par le navigateur, ne peut plus se mêler à un paquet neuf
export const fiche = n => demander(new URL(`${n}.json?v=${PAQUETS[n][0]}`, D).href).then(r => r.json());
export const poids = L => L.reduce((s, n) => s + PAQUETS[n][1], 0);
// rend le fichier déplié ; suivi reçoit les octets arrivés
export async function prendre(nom, suivi) {
  let recu = 0; const note = n => { recu += n; suivi?.(n); }, finir = b => { suivi?.(PAQUETS[nom][1] - recu); return b; };
  if (typeof DecompressionStream === 'function') {
    const u = adresse(nom), R = await rayon;
    try { const r = await R?.match(u); if (r) return finir(await ouvrir(await r.arrayBuffer())); } catch { R?.delete(u).catch(() => { }); }
    for (const cache of ['default', 'reload']) try { const p = await lireFlux(await demander(u, { cache }), note), b = await ouvrir(p); R?.put(u, new Response(p)).catch(() => { }); return finir(b); } catch (e) { console.warn(e); }
  }
  return finir(await (await demander(new URL(`${nom}.bin`, D))).arrayBuffer());
}
// les paquets des versions passées ne prennent pas de place
export async function trier() { try { const R = await rayon, bons = new Set(Object.keys(PAQUETS).map(adresse)); for (const q of await R.keys()) if (!bons.has(q.url)) await R.delete(q); } catch { } }
