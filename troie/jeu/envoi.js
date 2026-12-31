// Envoyer à la carte graphique quelques lignes d'une image de données, sans rien lui demander en retour.
// three.js relit cinq réglages à chaque envoi partiel : le navigateur peut alors attendre que la carte ait fini ce qu'elle fait.
const FORMES = { 1: ['RED', 'UNSIGNED_BYTE'], 2: ['RG', 'UNSIGNED_BYTE'], 4: ['RGBA', 'FLOAT'] };
// T : THREE.DataTexture ; D : ses données ; k : valeurs par point (1 ou 2 octets, 4 réels) ; y0, n : première ligne et combien. Faux si l'image n'est pas encore sur la carte : elle partira alors en entier
export function envoyerLignes(r, T, D, k, y0, n) {
  const t = r.properties.get(T).__webglTexture; if (!t || T.version !== r.properties.get(T).__version) { r.initTexture(T); return false; } if (n < 1) return true;
  const g = r.getContext(), w = T.image.width, [f, s] = FORMES[k]; r.state.activeTexture(g.TEXTURE0); r.state.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_ALIGNMENT, k === 4 ? 4 : 1);
  g.texSubImage2D(g.TEXTURE_2D, 0, 0, y0, w, n, g[f], g[s], D.subarray(y0 * w * k, (y0 + n) * w * k)); /* juste ces lignes : certains navigateurs recopient tout ce qu'on leur tend */ r.state.unbindTexture(); return true;
}
