// La même forme pour tous les hommes, et pour toutes les troupes. Un moteur JavaScript lit vite un champ quand tous les objets ont les mêmes, nés dans le même ordre ;
// quand chacun reçoit les siens au fil du combat, il y a bientôt autant de formes que d'hommes, et chaque lecture devient une recherche.
// Un champ qui sert à toute l'armée se déclare ici : vide (undefined), il se comporte comme s'il n'existait pas encore. Les zéros sont les valeurs que l'on ne compare jamais à « pas encore là ».
const u = undefined;
export const HOMME = {
  bat: u, camp: 0, T: u, i: 0, x: 0, z: 0, y: 0, cap: 0, v: 0, vx: 0, vz: 0, pv: 0, etat: 'vif', cible: null, rech: 0, clA: '', clB: '', phA: 0, phB: 0, mx: 1, al: 'idle', alA: 'idle', chA: 0, chB: 0, chM: 1, tang: 0, roul: 0, cabre: 0, eclat: 0, id: 0, robe: 1, choc: -9, ech: 1, t: 0, ty: 0, hs: 0, geo: u, teinte: null, charge: 0, jb: 0, rec: false, crt: false, pl: false, dm: 1e9, dT: 0, faute: 0,
  // à chaque pas : coups, élan, étoffes, écarts lissés, cohue
  coup: 0, touche: 0, duree: 0, mvt: 0, cvt: 0, ph_: u, capA: u, ve: 0, vb: 0, sou: u, jup: u, jum: u, lx: u, lz: u, lc: u, lvx: 0, lvz: 0, lw: 0, ox: 0, oz: 0, oc: 0, rx: 0, rz: 0, vr: 0, xo: u, zo: u, v_: u, pa: 0, pr: 0, chx: 0, bpx: 0, bpz: 0, prx: 0, prz: 0, pr_: 0, fixe: u, mu_: u, vue: u, cache: u,
  sur: u, monte: u, pied: u, seul: u, aile: u, culb: u, culb_: u, vole: u, rag: u, mince: u, minceT: u, frappe: u, fleche: u, but_: u, place_: u, rang_: u, vise: u, det: u, recul_: u, dep_: u, foul: u, wG: u, horsT: u, rc: u, suite: u, sortie: u, geste: u, versX: u, versZ: u, panique: u, brandir: u, cri: u, parQui: u, dbr: u, libT: u, imT: u, imX: u, imZ: u, pl_: u, evite: u,
  degage: u, tombeT: u, sansCavalier: u, veutCabrer: u, noie: u, nappe: u, torche: u, enseigne: u, range: u, tient: u, quoi: u, phGeste: u, habit: u, job: u, assis: u, stop: u, gl: u, elu: u, ri: u, post: u, rail: u, bas: u, arme: u, aPied: u,
};
// une troupe hérite de ces champs : des champs de classe, pour que le moteur leur réserve la place dès la naissance
export class FormeTroupe {
  id = 0; jeu = u; type = ''; T = u; camp = 0; x = 0; z = 0; cap = 0; v = 0; ordre = 'garder'; poste = u; route = u; cible = null; pense = 0; membres = u; cav = false; civ = false; bonus = 0; age = 0; trace = u; rg = u; rcol = 0;
  etroit = 0; N = 0; mode = ''; col = 0; forme = u; egide = 0; solide = 0; peur = 0; melee = u; marche = u; mx = u; mz = u; pointe = u; cerne = u; garde = u; garnison = u; main = u; haut = u; cache = u; dort = u; fige = u;
  decor = u; mort = u; armee = u; fougue = u; col0 = u; vuX = u; vuZ = u; ptT = u; pT = u; perche = u; poseT = u; range_ = u; rangeV = u; partie_ = u; im = u; pX = u; pZ = u; dbr = u; plS = u; coT = u; coN = u; coi = u; bute = u;
  sens = u; pA = u; esp = u; attente_ = u; suivi = u; sC = u; sX = u; sZ = u; sT = u; att_ = u; elarg = u; presse_ = u; cotes_ = u; contact_ = u; cot = u; cotT = u; cotL = u; forceT = u; pivT = u; gr = u; gi = u; slx = u; slz = u;
  hate = u; faceT = u; capFin = u; passe = u; passeT = u; egare = u; mur_ = u; but = u; but_ = u; essai = u; phase = u; tM = u; tB = u; fuite = u; tps = u; cp = u; vide = u; rate = u; spec = u; libre = u; tache = u; oisif = u;
  dec = u; coince = u; tombeT = u; ro = u; postes = u; esc = u; pasG = u; gue = u; attP = u; serreT = u; files = u; nef = u; nefP = u; nefT = u; recul = u; recN = u; tenA = u; pasA = u; aidT = u; sufA = 0; sufT = u;
}
