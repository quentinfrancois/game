// Le chapitre joué, connu avant de bâtir le monde : I, la plaine de Troie ; II, l'île du Cyclope.
// le mode test peut s'ouvrir tout seul au lancement, si on l'a demandé dans sa page de pause ; il se joue dans la plaine de Troie
let n = 0, d = false; try { d = localStorage.getItem('kleos-direct') === '1' && !sessionStorage.getItem('kleos-accueil') && !sessionStorage.getItem('kleos-relance') && !sessionStorage.getItem('kleos-salon'); } catch { } if (d) n = 1;
export const DIRECT = d;
if (!n) try { n = JSON.parse(sessionStorage.getItem('kleos-relance') || 'null')?.chap || 0; } catch { }
if (!n) try { n = +localStorage.getItem('kleos-chapitre') || 1; } catch { n = 1; }
export const CHAP = n === 2 ? 2 : 1, ILE = CHAP === 2;
export const retenirChapitre = k => { try { localStorage.setItem('kleos-chapitre', k); } catch { } };
