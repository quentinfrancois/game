// L'Apple Pencil : la pression, l'inclinaison et le survol ont chacun leur rôle.
const FERME = .70, FORT = .62, DOUX = .36, COUCHE = .50, TENU = 340; // pression 0 à 1 ; inclinaison en radians (à plat : 0)
const borne = (v, a, b) => v < a ? a : v > b ? b : v;
const hauteurPencil = e => { if (typeof e.altitudeAngle === 'number' && (e.altitudeAngle || !(e.tiltX || e.tiltY))) return e.altitudeAngle || Math.PI / 2; const a = Math.tan((e.tiltX || 0) * Math.PI / 180), b = Math.tan((e.tiltY || 0) * Math.PI / 180); return Math.atan2(1, Math.hypot(a, b)); };

// Safari croit parfois que la pointe écrit (« Griffonner ») et avale une touche rapide sur deux : on lui dit que ce trait est pour le jeu
export const franche = e => { for (const t of e.changedTouches) if (t.touchType === 'stylus') return void (e.cancelable && e.preventDefault()); };

export const Pencil = {
  // la pointe a toujours raison sur la main posée à côté
  prendrePencil() {
    this.survol_ = null; if (this.touches.size) { this.touches.clear(); clearTimeout(this.long); this.annulerGeste(); this.mode = this.cadre = null; }
    if (!this.pencil_) { this.pencil_ = true; try { localStorage.setItem('kleos-pencil', '1'); } catch { } document.getElementById('aidePencil').hidden = false; this.dirait('pencil', 'Au Pencil : trace depuis une troupe pour la guider, touche-la deux fois pour prendre toutes ses semblables, pars du sol pour en entourer plusieurs. Le doigt, lui, déplace la carte.'); }
  },
  sentir(p, e) {
    const v = e.pressure || 0; p.pm = Math.min(p.pm ?? 1, v); p.pr = p.pr === undefined ? v : p.pr + (v - p.pr) * .35; const alt = hauteurPencil(e); p.alt = p.alt === undefined ? alt : p.alt + (alt - p.alt) * .3; p.couche = p.alt < COUCHE; this.couche_ = p.couche;
    // en traçant : appuyer fort, c'est charger ; relâcher un peu, c'est marcher
    const t = this.chemin_, n = performance.now(); if (!t || this.mode !== 'chemin') return; t.pr = p.pr; if (t.civ) return;
    if (p.pm < .45 && p.pr > FORT) { p.fort ??= n; if (!t.charge && n - p.fort > 120) { t.charge = t.neuf = true; this.son.jouer('touche'); } } else p.fort = null;
    if (t.charge && p.pr < DOUX) { p.doux ??= n; if (n - p.doux > 280) { t.charge = false; t.neuf = true; } } else p.doux = null;
  },
  // une pression ferme, sans bouger : sur une troupe, toutes ses semblables ; au sol ou sur un ennemi, les troupes choisies y vont. Tenir la pointe immobile au sol fait de même
  appuiFerme(p) {
    if (this.mode !== 'attente' || p.pris || this.pose || this.trace_ || this.vise || this.viseOeil || Math.hypot(p.x - p.x0, p.y - p.y0) > 9) return false; const ferme = p.pm < .45 && p.pr >= FERME, choix = !!this.ral_ || [...this.sel].some(b => !b.mort);
    if (!ferme && !(choix && !p.moi && !p.cata && !p.nef && performance.now() - p.t > TENU)) return false;
    clearTimeout(this.long); p.pris = 1; const b = !this.ral_ && this.mienSous(p.x, p.y, 34, 24); if (!b && choix) { this.appuiPris(p); return true; } this.mode = 'appui'; this.ral_ = null;
    if (b) { this.deuxFois(b, p.x, p.y); this.prendreSemblables(b); } // une seconde touche ne défait pas ce que la pression a réuni
    return true;
  },
  // la pointe s'approche sans toucher : la troupe visée s'éclaire, le bâtiment à poser la suit
  survoler(e) { if (e.pointerType !== 'pen' || this.touches.size || !this.actif()) return; this.survol_ = { x: e.clientX, y: e.clientY, t: performance.now() }; if (this.pose) this.pose.souris = [e.clientX, e.clientY]; },
  finSurvol(e) { if (!e || e.pointerType === 'pen') this.survol_ = null; },
  sousPencil() {
    const s = this.survol_; if (!s) return null; const n = performance.now(); if (n - s.t > 5000) return this.survol_ = null; if (this.pose || this.trace_ || this.pave_ || this.brosse_) return null;
    if (!s.vu || n - s.vu > 70) { s.vu = n; const a = this.mienSous(s.x, s.y, 34, 24); s.b = a || this.batSous(s.x, s.y, 0, 30); } return s.b && !s.b.mort && !this.sel.has(s.b) ? s.b : null;
  },
  // l'épaisseur du fil suit la main ; le doigt, lui, n'a pas de pression
  epaisseur(t) { return t.pr === undefined ? 1 : .72 + .95 * borne((t.pr - .08) / .62, 0, 1); },
};
