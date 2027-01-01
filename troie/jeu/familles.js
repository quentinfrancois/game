// Dans toutes les fiches, trois familles que rien ne mélange : ce que l'on forme (une pièce ronde), ce que l'on bâtit (un carreau de pierre), ce que l'on améliore (un losange d'or). Le reste est un ordre, sans cadre.
// Chaque ligne dit sa famille par ce qu'elle fait ; « ranger » les réunit ensuite, chacune sous son titre, les unités toujours en premier.
const NOMS = { u: 'Unités', b: 'Bâtiments', a: 'Améliorations', t: 'Du bout du doigt' }, SIENS = { donjon: { u: 'Habitants', b: 'Monuments' }, ecole: { u: 'Habitants' }, port: { u: 'Navires' }, siege: { u: 'Machines' }, meule: { b: 'Champs' } };
const TETE = /^(fort:retour|fanion|nommer)$/;

export function famille(a, k) {
  if (/^(former|metier:|nef:(?!tous))/.test(a)) return 'u'; if (/^(orner|ornerFoyer|forger|hausser|palais|fort:agrandir|fort:eau|mine:ouvrir)$/.test(a)) return 'a';
  if (a === 'tracer') return k === 'perle' ? 'a' : k === 'pave' || k === 'croix' ? 't' : 'b'; return /^(poser|percer|semer|semerTout|colosse|fort:batir|tour:.*)$/.test(a) ? 'b' : 'o';
}
export const titreFamille = (f, nom) => `<h3 class="fam f-${f}"><i></i><span>${nom || NOMS[f]}</span></h3>`;

// la liste d'une fiche : ce qui la présente, puis les unités, l'état et les ordres, les améliorations, les bâtiments, le détail, et tout en bas ce qui détruit
export function ranger(D, genre) {
  if (D.querySelector(':scope > h3.fam')) return; const S = SIENS[genre] || {}, G = { tete: [], u: [], dit: [], a: [], b: [], t: [], fin: [], bas: [] }; let ou = 'tete';
  for (const e of [...D.childNodes]) {
    const a = e.dataset?.a, f = e.dataset?.f; if (f && f !== 'o') { if (ou === 'tete') ou = 'dit'; G[f].push(e); continue; } if (a === 'ralliement') { G.u.push(e); continue; } if (/^raser/.test(a || '')) { G.bas.push(e); continue; }
    if (ou === 'tete' && !(e.tagName === 'DIV' && !e.matches('.bras,.cite') || a && TETE.test(a))) ou = 'dit'; if (ou === 'dit' && e.matches?.('div,h3')) ou = 'fin'; G[e.matches?.('.conte,.savoir') ? 'fin' : ou].push(e);
  }
  const livre = genre === 'livre', F = ['u', 'b', 'a', 't'].filter(f => G[f].some(e => e.dataset.f === f)), titrer = f => F.includes(f) && !(livre && F.length < 2) ? [Object.assign(document.createElement('template'), { innerHTML: titreFamille(f, S[f]) }).content.firstChild] : [];
  D.replaceChildren(...G.tete, ...titrer('u'), ...G.u, ...G.dit, ...(livre ? ['b', 'a', 't'] : ['a', 'b', 't']).flatMap(f => [...titrer(f), ...G[f]]), ...G.fin, ...G.bas);
}
