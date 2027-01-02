// La voix des personnages. Les répliques d'une mission sont dites d'avance (sons/voix/, fabriquées par outils/voix) et retrouvées par leur texte exact.
// Une réplique nouvelle ou changée, qui n'a pas encore sa voix, est lue en direct par l'appareil. Sans voix française, ou si l'on coupe les voix, la bulle reste muette comme avant.
import { heure } from './paroles.js';
// les missions qui ont leurs voix, et celles où Athéna guide qui apprend à jouer
const DITES = new Set(['plage']), GUIDEES = new Set(['plage']), base = new URL('../sons/voix/', import.meta.url);
// un paquet : une table, puis les répliques bout à bout
const ouvrir = nom => fetch(new URL(nom + '.voix', base)).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(a => { const n = new DataView(a).getUint32(0, true); return { a, o: 4 + n, t: JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, n))) }; });
const S = window.speechSynthesis, CLE = 'kleos-voix', POMME = /iPhone|iPad/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;

/* ----- un ton par personnage ----- */
// femme ou non, hauteur (1 : la voix telle quelle), débit
const TONS = {
  thetis: [1, .92, .86], idaia: [1, .74, .93],
  achille: [0, .84, 1], ulysse: [0, 1.02, 1.03], protesilas: [0, 1.20, .94], demodocos: [0, .66, .86], cycnos: [0, .42, .82], agamemnon: [0, .74, .95], zeus: [0, .62, .90], athena: [1, 1, .95],
};
const FEMMES = new Set('helene briseis andromaque hecube cassandre penthesilee atalante iphigenie clytemnestre circe calypso penelope athena hera aphrodite artemis demeter oreade naiade dryade'.split(' '));
// un personnage sans ton écrit en reçoit un, toujours le même
function ton(qui) { if (TONS[qui]) return TONS[qui]; let n = 0; for (const c of qui || '') n = (n * 31 + c.charCodeAt(0)) % 97; return [FEMMES.has(qui) ? 1 : 0, .74 + n / 97 * .42, .92 + n % 7 * .02]; }

/* ----- les voix de l'appareil ----- */
// les meilleures d'abord ; celles de France avant les autres. Les voix de synthèse anciennes d'Apple (Eddy, Flo, Grand-mère…) ne servent qu'à défaut
const DAMES = /Vivienne|Denise|Audrey|Aur[ée]lie|Marie|Eloise|Google français$|Am[ée]lie|Chantal|Aude|Julie|Hortense|Hortence|Virginie|Caroline|Sylvie|Ariane|Charline|français [124]\b|fr-x-(fr[ac]|vlf)|ca-x-ca[ac]/i, HOMMES = /Remy|Henri|Thomas|Jacques|Nicolas|Paul|Claude|Antoine|Jean|Thierry|Gerard|Fabrice|Guillaume|français [35]\b|fr-x-fr[bd]|ca-x-ca[bd]/i, VIEILLES = /Eddy|Flo\b|Grand|Reed|Rocko|Sandy|Shelley|Jacques/i;
function choisir(femme) {
  let m = null, s = -1e9; for (const v of S.getVoices()) { if (!/^fr\b/i.test(v.lang.replace('_', '-'))) continue; const d = DAMES.test(v.name), h = HOMMES.test(v.name); let n = (femme ? d : h) ? 40 : (femme ? h : d) ? -40 : 0; if (/FR$/i.test(v.lang)) n += 12; if (/premium|natural/i.test(v.name + v.voiceURI)) n += 9; else if (/enhanced|améliorée/i.test(v.name + v.voiceURI)) n += 6; if (VIEILLES.test(v.name)) n -= 30; if (!v.localService) n -= 2; if (n > s) { s = n; m = v; } } return m;
}
// des noms grecs que ces voix écorchent : la consonne finale s'entend
const DIRE = [[/Kléos|kléos/g, 'Kléoss'], [/Cycnos/g, 'Cycnoss'], [/Teucros/g, 'Teucross'], [/Protésilas/g, 'Protésilass'], [/Démodocos/g, 'Démodocoss'], [/Idaia/g, 'Idaïa'], [/[«»]/g, ' ']];

/* ----- la bouche suit la voix dite d'avance ----- */
// M : des repères [place dans la phrase, seconde] au début et à la fin de chaque mot ; les gestes prévus par paroles.js sont étirés entre ces repères
function poserBouche(P, M, T) {
  const F = P.fin; let i = 0; P.L = P.L.map(([t, ...q]) => { const f = t / F; while (i < M.length - 2 && M[i + 1][0] < f) i++; const [a, x] = M[i], [b, y] = M[i + 1] || [1, T]; return [x + (y - x) * Math.min(1, Math.max(0, (f - a) / (b - a || 1))), ...q]; }); P.fin = M.at(-1)[1];
}

/* ----- dire une réplique ----- */
export const Voix = {
  on: (() => { try { return localStorage.getItem(CLE) !== '0'; } catch { return true; } })(), n: 0, dit: null, piste: null,
  mettre(v) { this.on = v; if (!v) this.taire(); },
  // les voix d'une mission, toutes dans un fichier. Chacune n'est décodée qu'au moment de la dire
  charger(nom) { if (this.nom === nom) return; this.nom = nom; this.sac = this.sacG = this.nomG = null; if (DITES.has(nom)) this.sac = ouvrir(nom).catch(() => { this.nom = null; return null; }); },
  // le guide parle beaucoup : son paquet à part ne se charge que pour qui l'a demandé
  guider(nom) { if (this.nomG === nom || !GUIDEES.has(nom)) return; this.nomG = nom; this.sacG = ouvrir(nom + '-guide').catch(() => { this.nomG = null; return null; }); },
  async chercher(k) { for (const p of [this.sac, this.sacG]) { const s = await p, q = s?.t[k]; if (q) return [s, q]; } },
  // debut, fin : quand la voix part, quand elle a tout dit
  async lire(jeu, qui, txt, debut, fin) {
    this.taire(); const son = jeu?.son, n = this.n, moi = () => this.n === n; if (!this.on || !txt || son?.muet || document.hidden) return; this.charger(jeu.ch?.histoire); if (qui === 'athena' && jeu.recit?.guide === 1) this.guider(this.nom);
    if ((this.sac || this.sacG) && son?.c?.state === 'running') try {
      const [s, q] = await Promise.race([this.chercher(qui + '|' + txt), new Promise(ok => setTimeout(ok, 3500))]) || []; if (!moi()) return;
      if (q) { const b = await son.decoder(s.a.slice(s.o + q[0], s.o + q[0] + q[1])); if (!moi()) return; const P = jeu.parole?.qui === qui ? jeu.parole : null; if (P) poserBouche(P, q[2], b.duration); this.baisser(son, true); debut?.(); return this.passer({ jeu, son, b, P, n, fin }, 0); }
    } catch { if (!moi()) return; }
    this.lireEnDirect(jeu, son, qui, txt, moi, debut, fin);
  },
  // joue une réplique dite d'avance, à partir d'une seconde donnée
  passer(p, de) {
    const c = p.son.c, s = c.createBufferSource(), t0 = c.currentTime + .02 - de; if (this.g?.context !== c) { this.g = c.createGain(); this.g.connect(p.son.sortie); }
    s.buffer = p.b; s.connect(this.g); s.start(t0 + de, de); this.piste = Object.assign(p, { s, t0, de: null }); const caler = () => { if (p.P) p.P.t = heure(p.jeu) - Math.max(0, c.currentTime - t0); }; caler(); p.h = setInterval(caler, 200);
    s.onended = () => { if (this.n !== p.n || p.s !== s) return; this.finir(p); this.piste = null; this.baisser(p.son, false); p.fin?.(); };
  },
  finir(p) { clearInterval(p.h); const s = p.s; p.s = null; if (s) { s.onended = null; try { s.stop(); } catch { } s.disconnect(); } },
  lireEnDirect(jeu, son, qui, txt, moi, debut, fin) {
    if (!S) return; const [femme, haut, debit] = ton(qui), v = choisir(femme); if (!v) return;
    const u = this.dit = new SpeechSynthesisUtterance(DIRE.reduce((s, [a, b]) => s.replace(a, b), txt)), ici = () => moi() && this.dit === u; u.voice = v; u.lang = v.lang; u.pitch = haut; u.rate = debit;
    // la bouche se recale à chaque mot sur ce que l'on entend
    const caler = k => { const P = jeu.parole; if (P && P.qui === qui) P.t = heure(jeu) - k * P.fin; };
    const clore = () => { if (!ici()) return; this.dit = null; this.baisser(son, false); const P = jeu.parole; if (P && P.qui === qui) P.fin = Math.min(P.fin, heure(jeu) - P.t); son?.ouvrir?.(); fin?.(); };
    u.onstart = () => { if (!ici()) return; this.baisser(son, true, POMME); caler(0); debut?.(); }; u.onboundary = e => { if (ici() && e.charIndex > 0) caler(Math.min(.97, e.charIndex / u.text.length)); }; u.onend = clore; u.onerror = clore;
    setTimeout(() => { if (ici()) S.speak(u); }, 70); // Safari perd une phrase lancée dans l'instant où l'on coupe la précédente
  },
  // Safari ne laisse parler une page qu'après un premier toucher : on y glisse un mot vide
  eveiller() { if (!S || this.la) return; this.la = 1; S.getVoices(); if (S.speaking) return; const u = new SpeechSynthesisUtterance(' '); u.lang = 'fr-FR'; u.volume = 0; S.speak(u); },
  taire() { this.n++; const u = this.dit, p = this.piste; this.dit = this.piste = null; if (u) S.cancel(); if (p) this.finir(p); if (u || p) this.baisser(this.son_, false); },
  pause(v) { const p = this.piste; if (p) { if (v && p.s) { p.de = Math.max(0, p.son.c.currentTime - p.t0); this.finir(p); } else if (!v && !p.s) this.passer(p, p.de); } else if (S && this.dit) v ? S.pause() : S.resume(); },
  // la musique s'efface sous la voix ; quand c'est l'iPhone ou l'iPad qui lit, il le fait de lui-même
  baisser(son, v, deja) { this.son_ = son; if (deja || !son?.c || !son.mus) return; son.mus.gain.setTargetAtTime(son.vMus * .54 * (v ? .42 : 1), son.c.currentTime, v ? .18 : .6); },
};
if (S) { S.getVoices(); for (const k of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, () => Voix.eveiller(), { capture: true, passive: true, once: true }); }
document.addEventListener('visibilitychange', () => document.hidden && Voix.dit && Voix.taire()); addEventListener('pagehide', () => Voix.taire());
