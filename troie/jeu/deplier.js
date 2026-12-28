// Refait un fichier de modèles à partir de ses écarts (voir outils/tasser.mjs) : chaque morceau est [début, octets, octets par nombre, pas, octets séparés].
export function deplier(b) {
  const l = new DataView(b).getUint32(0, true), { n, s } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), R = new ArrayBuffer(n), V = new Uint8Array(b); let q = 4 + l;
  for (const [o, m, t, pas, sep] of s) {
    if (t === 1) { const A = new Uint8Array(R, o, m); A.set(V.subarray(q, q + m)); if (pas) for (let i = pas; i < m; i++) A[i] += A[i - pas]; }
    else { const k = m / 2, A = new Uint16Array(R, o, k), F = q + (sep ? k : 1), e = sep ? 1 : 2; for (let i = 0; i < k; i++) A[i] = (V[q + i * e] | V[F + i * e] << 8) + (pas && i >= pas ? A[i - pas] : 0); }
    q += m;
  }
  return R;
}
