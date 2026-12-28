// Avoir à coup sûr la dernière version : on redemande chaque fichier au serveur, puis on recharge la page.
// Depuis l'écran d'accueil de l'iPad, il n'y a pas de bouton « recharger », et le navigateur garde ses copies dix minutes.
const FAIT = 'kleos-a-jour';
let encours = false;

// le code se suit d'import en import, pour ne manquer aucun fichier, même nouveau
async function suivre(url, vus) {
  if (vus.has(url)) return; vus.add(url); const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(url); const t = await r.text(), L = [];
  for (const m of t.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"](\.{1,2}\/[^'"]+\.js)['"]/g)) L.push(suivre(new URL(m[1], url).href, vus)); await Promise.all(L);
}

export async function actualiser(b) {
  if (encours) return; encours = true; const mot = b.textContent; b.textContent = 'Mise à jour…'; b.disabled = true;
  try {
    const vus = new Set(), page = location.href.split(/[?#]/)[0]; const r = await fetch(page, { cache: 'no-cache' }); if (!r.ok) throw new Error(page); await suivre(new URL('main.js', import.meta.url).href, vus);
    const L = [...new Set(performance.getEntriesByType('resource').map(e => e.name.split('#')[0]))].filter(u => u.startsWith(location.origin) && !vus.has(u)); let i = 0;
    await Promise.all(Array.from({ length: 8 }, async () => { while (i < L.length) { const q = await fetch(L[i++], { cache: 'no-cache' }); await q.arrayBuffer(); } }));
    try { sessionStorage.setItem(FAIT, '1'); } catch { } location.reload();
  } catch { encours = false; b.disabled = false; b.textContent = 'Pas de connexion'; setTimeout(() => { b.textContent = mot; }, 2600); }
}

// après la mise à jour, le bouton confirme qu'on a bien la dernière version
let ajour = false; try { ajour = sessionStorage.getItem(FAIT) === '1'; sessionStorage.removeItem(FAIT); } catch { }
export const motMaj = () => ajour ? 'Jeu à jour' : 'Mettre à jour';
