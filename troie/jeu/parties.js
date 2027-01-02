// Mes parties : toutes celles que le joueur a sauvegardées, chacune avec son image, rangées dans l'appareil.
// La mémoire de tous les jours (memoire.js) ne garde qu'une partie par chapitre ; celle qu'une autre va remplacer est mise de côté ici, au lieu d'être perdue.
import { lirePartie, oublierPartie, resumer, relever } from './memoire.js';
import { MISSIONS } from './missions.js';
import { nomDe } from './mission.js';

const PRE = 'kleos-sauve-', DE_COTE = 3, L0 = 420, H0 = 222, neuf = () => Date.now().toString(36) + (Math.random() * 1296 | 0).toString(36).padStart(2, '0');
const lire = k => { try { const q = JSON.parse(localStorage.getItem(k)); return q?.o?.v === 2 ? q : null; } catch { return null; } };
const cles = () => { const L = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PRE)) L.push(k); } } catch { } return L; };
export const nbParties = () => cles().length, parties = () => cles().map(k => { const q = lire(k); return q && { ...q, id: k.slice(PRE.length) }; }).filter(Boolean).sort((a, b) => b.o.quand - a.o.quand);
export const effacerPartie = id => { try { localStorage.removeItem(PRE + id); } catch { } };
export const lireSauve = id => { const o = lire(PRE + id)?.o; try { return o ? relever(JSON.stringify(o), o) : null; } catch { return null; } };
const ecrire = q => { const id = neuf(); try { localStorage.setItem(PRE + id, JSON.stringify(q)); return id; } catch { return null; } };

// ce que la liste en dit : où, puis avec qui et depuis combien de temps
export function dire(q) {
  const o = q.o, c = o.ch, mi = c.mi, m = Math.floor((o.t || 0) / 60), r = o.debut ? null : resumer(o), d = new Date(o.quand), h = `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;
  const titre = c.histoire ? MISSIONS.find(m => m.k === c.histoire)?.nom || 'La campagne' : mi ? nomDe(mi) : c.mode === 'essai' ? 'Mode test' : c.mode === 'bataille' ? 'La grande bataille' : r ? r.titre.replace(/, \d+ min de jeu$/, '') : 'Nouvelle partie';
  const quand = d.toDateString() === new Date().toDateString() ? 'Aujourd’hui à ' + h : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ' à ' + h;
  return { titre, hero: c.hero, quand, ou: o.debut ? o.debut > 1 ? 'Au début de la bataille' : 'Au début de la mission' : (q.dit && q.dit !== titre ? q.dit + ', ' : '') + (m ? `${m} min de jeu` : q.dit && q.dit !== titre ? 'à peine commencée' : 'À peine commencée'), auto: !!q.auto };
}

// l'image de la partie, prise à l'instant : la toile s'efface dès qu'elle est montrée, il faut la repeindre et la copier d'un seul geste
function vignette(toile, peindre) { try { peindre(); const c = document.createElement('canvas'); c.width = L0; c.height = H0; const W = toile.width, H = toile.height, k = Math.max(L0 / W, H0 / H), w = L0 / k, h = H0 / k; c.getContext('2d').drawImage(toile, (W - w) / 2, (H - h) / 2, w, h, 0, 0, L0, H0); const u = c.toDataURL('image/jpeg', .74); return u.length < 4e3 ? '' : u; /* un écran tout noir, entre deux scènes, ne montre rien */ } catch { return ''; } }

// Sauvegarder : la partie telle qu'elle est ; pendant une scène, telle qu'elle était juste avant ; au tout début d'une mission, son commencement.
// Rend [vrai si c'est fait, ce qu'il faut en dire]
export function sauvegarder(jeu, { toile, peindre, cam }) {
  let o = jeu.photo(1), dit = jeu.objectif?.titre || '', ici = !!o, mot = 'Retrouve-la à l’accueil, dans « Mes parties ».';
  if (!o && !jeu.gb && !jeu.essai) { const p = lirePartie('partie'); if (p && p.pid === jeu.pid) { o = p; mot = jeu.enMer ? 'Tu reprendras à terre, juste après l’arrivée des nefs.' : 'Une scène se joue : tu reprendras juste avant elle.'; } else if (jeu.recit) { const { charge, ...ch } = jeu.ch; o = { v: 2, quand: Date.now(), pid: jeu.pid, debut: jeu.recit.k < 0 ? 1 : 2, ch, t: 0, acte: 0 }; dit = ''; mot = o.debut > 1 ? 'Tu reprendras ici, au début de la bataille.' : 'Tu reprendras au début de la mission.'; } }
  if (!o) return [false, 'Un moment décisif se joue. Réessaie dans quelques instants.'];
  if (ici) o.vue = [cam.x, cam.z, cam.d, cam.a].map(v => Math.round(v * 100) / 100); o.quand = Date.now(); const q = { dit, img: vignette(toile, peindre), o }, id = ecrire(q) || (delete q.img, ecrire(q)); try { navigator.storage?.persist?.(); } catch { } // on demande à l'appareil de ne pas l'effacer
  return id ? [true, mot] : [false, 'L’appareil n’a plus de place. Efface une ancienne partie dans « Mes parties ».'];
}

// une autre partie commence : celle que l'appareil gardait de lui-même est mise de côté. On n'en garde que quelques-unes, et jamais en double
export function mettreDeCote(pid) {
  const o = lirePartie('partie'); if (!o || o.pid && o.pid === pid) return; oublierPartie(); if (o.t < 60) return; const L = parties(); if (o.pid && L.some(q => !q.auto && q.o.pid === o.pid && q.o.t >= o.t - 20)) return;
  for (const q of L) if (q.auto && o.pid && q.o.pid === o.pid) effacerPartie(q.id); ecrire({ auto: 1, dit: '', o }); for (const q of parties().filter(q => q.auto).slice(DE_COTE)) effacerPartie(q.id);
}
export const identite = neuf;
