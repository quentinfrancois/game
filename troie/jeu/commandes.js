// Les commandes en cours, en haut à droite : un médaillon par bâtiment, ceint d'un laurier qui se dore.
import { couronne, FEUILLES } from './decor.js';
const $ = id => document.getElementById(id);

export const Commandes = {
  majCommandes(I, ICO, nom) {
    const j = this.jeu, Z = $('commandes'), M = this.cmds_ ??= new Map(), L = j.demo || j.fin ? [] : j.batis.filter(b => b.camp && b.pret && !b.mort && b.file?.length);
    for (const [b, q] of M) if (!L.includes(b)) { M.delete(b); q.e.classList.add('part'); setTimeout(() => q.e.remove(), 480); }
    for (const b of L) {
      const f = b.file[0], k = f.spec || f.type || f.am, n = b.file.length; let q = M.get(b);
      if (!q) { const e = document.createElement('button'); e.onclick = () => { this.son.jouer('choix'); this.viser(b.x, b.z); this.ouvrirBati(b); }; Z.append(e); M.set(b, q = { e }); }
      if (q.k !== k) { q.k = k; q.e.innerHTML = couronne((f.spec && I[ICO[f.spec] || f.spec]) || I[ICO[f.type || f.am] || f.type || f.am] || I.marteau, f.t) + '<u></u>'; q.F = [...q.e.querySelectorAll('.fe')]; q.n = 0; q.e.setAttribute('aria-label', q.e.title = `${nom(f)} : ${b.nom}`); }
      if (q.n !== n) { const u = q.e.lastChild; u.textContent = n; u.hidden = n < 2; if (q.n && q.n !== n) { q.e.classList.remove('bat'); void q.e.offsetWidth; q.e.classList.add('bat'); } q.n = n; }
      for (let i = 0; i < q.F.length; i++) { const o = f.t * FEUILLES >= i + .5; if (o !== q.F[i].classList.contains('la')) q.F[i].classList.toggle('la', o); }
    }
    document.body.classList.toggle('cmds', L.length > 0);
  },
  // combien de fois ce choix attend déjà dans ce bâtiment
  enFile(b, k) { const c = k[0] === '@' ? k.slice(1) : k; let n = 0; for (const f of b?.file || []) if ((f.spec || f.type || f.am) === c) n++; return n; },
};
