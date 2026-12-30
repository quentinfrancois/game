// Les sources se cherchent : elles se cachent dans les bois, on les entend avant de les voir, et nul ne peut y puiser tant que les tiens ne les ont pas trouvées.
import { SOURCES } from './monde.js'; import { brume } from './brume.js';

const VENTS = ['au nord', 'au nord-est', 'à l’est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l’ouest', 'au nord-ouest'];
export const Sourciers = {
  // celles que les tiens connaissent, de la plus proche de la cité à la plus lointaine
  parDistance_() { const D = this.donjon; return this.srcOrd ??= SOURCES.map((s, i) => [i, Math.hypot(s[0] - D.x, s[1] - D.z)]).sort((a, b) => a[1] - b[1]).map(q => q[0]); },
  sourceVue(i) { return !!this.srcVues?.[i]; },
  sourceProche() { if (!this.srcVues) this.guetterSources(1); const i = this.parDistance_().find(i => this.srcVues[i]); return i === undefined ? null : SOURCES[i]; },
  guetterSources(dt) {
    if ((this.srcT = (this.srcT || 0) - dt) > 0) return; this.srcT = .4; const neuf = !this.srcVues, V = this.srcVues ??= [];
    SOURCES.forEach((s, i) => { if (V[i] || !brume.connu(s[0], s[1])) return; V[i] = 1; if (neuf || this.t < 3) return; this.dire('source', i); if (!this.tisFige) this.gloire = Math.min(100, this.gloire + 4); });
  },
  // de quel côté tendre l'oreille
  versSource() { const D = this.donjon, i = this.parDistance_().find(i => !this.srcVues?.[i]); if (i === undefined) return null; const [x, z] = SOURCES[i], a = Math.atan2(x - D.x, -(z - D.z)); return { x, z, vent: VENTS[Math.round(a / (Math.PI / 4) + 8) % 8] }; },
  // la meilleure place autour d'un bassin : jamais entre la chute et celui qui regarde, et du côté de la cité
  autourSource(i, but) {
    const [x, z] = SOURCES[i]; let m = 1e9, r = null; for (let k = 0; k < 32; k++) for (const d of [8, 9, 10]) { const a = k / 32 * Math.PI * 2, u = Math.round(x + Math.sin(a) * d), v = Math.round(z + Math.cos(a) * d), c = 2.6 * Math.max(0, Math.cos(a) + .15) + Math.max(0, -Math.cos(a) - .5) + Math.hypot(u - but.x, v - but.z) * .035 + (d - 8) * .15; if (c < m && !this.peutBatir('captage', u, v)) { m = c; r = [u, v]; } } return r;
  },
  // là où l'on peut puiser : une source trouvée, ou une rive déjà vue
  eauConnue(x, z) { const s = SOURCES.findIndex(q => Math.hypot(q[0] - x, q[1] - z) < 11); return s >= 0 ? this.sourceVue(s) || !brume.active : brume.vu(x, z); },
};
