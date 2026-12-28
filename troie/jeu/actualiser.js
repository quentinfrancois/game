// Avoir à coup sûr la dernière version : on redemande chaque fichier au serveur, puis on recharge la page.
// Depuis l'écran d'accueil de l'iPad, il n'y a pas de bouton « recharger », et le navigateur garde ses copies dix minutes.
const FAIT = 'kleos-a-jour';
let encours = false;

export async function actualiser(b) {
  if (encours) return; encours = true; const mot = b.textContent; b.textContent = 'Mise à jour…'; b.disabled = true;
  try {
    const page = location.href.split(/[?#]/)[0], r = await fetch(page, { cache: 'no-cache' }); if (!r.ok) throw new Error(page); // la page porte l'empreinte de chaque fichier de code : elle seule décide des versions
    const L = [...new Set(performance.getEntriesByType('resource').map(e => e.name.split('#')[0]))].filter(u => u.startsWith(location.origin) && !/\.js(\?|$)/.test(u)); let i = 0;
    await Promise.all(Array.from({ length: 8 }, async () => { while (i < L.length) { const q = await fetch(L[i++], { cache: 'no-cache' }); await q.arrayBuffer(); } }));
    try { sessionStorage.setItem(FAIT, '1'); } catch { } location.reload();
  } catch { encours = false; b.disabled = false; b.textContent = 'Pas de connexion'; setTimeout(() => { b.textContent = mot; }, 2600); }
}

// après la mise à jour, le bouton confirme qu'on a bien la dernière version
let ajour = false; try { ajour = sessionStorage.getItem(FAIT) === '1'; sessionStorage.removeItem(FAIT); } catch { }
export const motMaj = () => ajour ? 'Jeu à jour' : 'Mettre à jour';
