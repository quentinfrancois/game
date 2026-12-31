// Envoyer à la carte graphique quelques lignes d'une image de données, sans rien lui demander en retour.
// three.js relit cinq réglages à chaque envoi partiel : le navigateur peut alors attendre que la carte ait fini ce qu'elle fait.
const FORMES = { 1: ['RED', 'UNSIGNED_BYTE'], 2: ['RG', 'UNSIGNED_BYTE'], 4: ['RGBA', 'FLOAT'] };
// T : THREE.DataTexture ; D : ses données ; k : valeurs par point (1 ou 2 octets, 4 réels) ; y0, n : première ligne et combien. Faux si l'image n'est pas encore sur la carte : elle partira alors en entier
export function envoyerLignes(r, T, D, k, y0, n) {
  const t = r.properties.get(T).__webglTexture; if (!t || T.version !== r.properties.get(T).__version) { r.initTexture(T); return false; } if (n < 1) return true;
  const g = r.getContext(), w = T.image.width, [f, s] = FORMES[k]; r.state.activeTexture(g.TEXTURE0); r.state.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_ALIGNMENT, k === 4 ? 4 : 1);
  g.texSubImage2D(g.TEXTURE_2D, 0, 0, y0, w, n, g[f], g[s], D.subarray(y0 * w * k, (y0 + n) * w * k)); /* juste ces lignes : certains navigateurs recopient tout ce qu'on leur tend */ r.state.unbindTexture(); return true;
}

// Une image de données que le jeu retouche en pleine partie : seules les lignes changées repartent, et jamais plus de PAR_IMAGE octets à chaque image du jeu.
// Renvoyée d'un bloc à chaque mur tombé, la carte du sol retenait tout l'écran.
const TOUS = new Set(), PAR_IMAGE = 3.2e5, FORMATS = { r8: ['RED', 'UNSIGNED_BYTE', 1, 1], rgba8: ['RGBA', 'UNSIGNED_BYTE', 4, 4], r32: ['RED', 'FLOAT', 1, 4] };
export class Rangs {
  constructor(T, D, forme, couche) { this.T = T; this.c = couche; /* pour une image d'une pile */ this.D = D; this.f = FORMATS[forme]; this.w = T.image.width; this.h = T.image.height; this.S = new Uint8Array(this.h); this.a = this.h; this.b = 0; TOUS.add(this); }
  // les lignes y0 à y1 (non comprise) ont changé
  salir(y0 = 0, y1 = this.h) { y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(this.h, Math.ceil(y1)); if (y1 <= y0) return; this.S.fill(1, y0, y1); if (y0 < this.a) this.a = y0; if (y1 > this.b) this.b = y1; }
  envoyer(r, reste) {
    if (this.b <= this.a) return reste; const p = r.properties.get(this.T), t = p.__webglTexture; if (!t || this.T.version !== p.__version) { r.initTexture(this.T); this.S.fill(0); this.a = this.h; this.b = 0; return reste - this.w * this.h * this.f[2] * this.f[3]; }
    const g = r.getContext(), [f, s, k, o] = this.f, l = this.w * k * o, pile = this.c !== undefined; r.state.activeTexture(g.TEXTURE0); r.state.bindTexture(pile ? g.TEXTURE_2D_ARRAY : g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_ALIGNMENT, k * o === 1 ? 1 : 4);
    while (this.a < this.b && reste > 0) { const y = this.a; let e = y; while (e < this.b && this.S[e] && (e - y) * l < reste) this.S[e++] = 0; { const d = this.D.subarray(y * this.w * k, e * this.w * k); if (pile) g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, y, this.c, this.w, e - y, 1, g[f], g[s], d); else g.texSubImage2D(g.TEXTURE_2D, 0, 0, y, this.w, e - y, g[f], g[s], d); } reste -= (e - y) * l; while (e < this.b && !this.S[e]) e++; this.a = e; }
    if (this.a >= this.b) { this.a = this.h; this.b = 0; } r.state.unbindTexture(); return reste;
  }
}
// à appeler avant tout dessin ; tout : au chargement, rien ne presse
export function envoyerRangs(r, tout) { let n = tout ? Infinity : PAR_IMAGE; for (const R of TOUS) { n = R.envoyer(r, n); if (n <= 0) return; } }
