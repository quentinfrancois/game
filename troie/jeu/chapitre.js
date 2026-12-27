// Le chapitre joué, connu avant de bâtir le monde : I, la plaine de Troie ; II, l'île du Cyclope.
let n = 0; try { n = JSON.parse(sessionStorage.getItem('kleos-relance') || 'null')?.chap || 0; } catch { }
if (!n) try { n = +localStorage.getItem('kleos-chapitre') || 1; } catch { n = 1; }
export const CHAP = n === 2 ? 2 : 1, ILE = CHAP === 2;
export const retenirChapitre = k => { try { localStorage.setItem('kleos-chapitre', k); } catch { } };
