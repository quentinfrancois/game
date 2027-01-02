// Un plan filmé d'avance : il prend la place de l'image calculée, et le cinéma garde son grain, ses fondus et son noir par-dessus (voir cinema.js, « projeter »).
// Il est muet, suit l'horloge de la scène, et s'efface devant la 3D si l'appareil ne sait pas ou ne veut pas le lire.
import * as THREE from '../lib/three.module.min.js';
const TYPES_ = [['.hevc.mp4', 'video/mp4; codecs="hvc1.1.6.L150.90"'], ['.mp4', 'video/mp4; codecs="avc1.640032"'], ['.webm', 'video/webm; codecs="vp9"']]; // le plus léger d'abord
const serre = (x, a, b) => Math.max(a, Math.min(b, x));

export class Film {
  // nom : films/<nom>.hevc.mp4 et la suite ; formats : ceux qui existent ; boucle : il recommence sans fin ; puis : le nom d'une boucle qui prend le relais quand il finit (elle a parlé, elle attend)
  constructor(nom, { formats = ['.hevc.mp4', '.mp4'], boucle = false, puis = null } = {}) {
    this.nom = nom; this.puis = puis && new Film(puis, { formats, boucle: true }); this.boucle = boucle; this.neuve = false; this.joue = false; this.mort = false; this.su = false;
    const v = this.v = document.createElement('video'); v.muted = v.defaultMuted = v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; v.loop = boucle; v.disableRemotePlayback = true;
    this.choix = TYPES_.filter(([e, t]) => formats.includes(e) && v.canPlayType(t)).map(([e]) => e);
    v.addEventListener('error', () => { this.joue = this.pret = false; }); const suivre = () => { if (this.mort) return; this.neuve = this.su = true; v.requestVideoFrameCallback(suivre); }; this.cale = !!v.requestVideoFrameCallback; if (this.cale) v.requestVideoFrameCallback(suivre);
  }
  // tout le fichier d'abord : ni attente au milieu d'un plan, ni saut quand le réseau faiblit
  async charger() {
    const suite = this.puis?.charger();
    for (const e of this.choix) try {
      const r = await fetch(`films/${this.nom}${e}`); if (!r.ok) continue; const b = await r.blob(); if (this.mort) return false; this.u = URL.createObjectURL(b);
      if (await new Promise(oui => { const v = this.v, fin = k => { v.oncanplaythrough = v.onerror = null; oui(k); }; v.oncanplaythrough = () => fin(true); v.onerror = () => fin(false); v.src = this.u; v.load(); setTimeout(() => fin(v.readyState > 2), 8000); })) { await suite; return this.charge = true; }
      URL.revokeObjectURL(this.u); this.u = null;
    } catch { /* hors ligne, ou fichier absent : la 3D reste */ }
    return false;
  }
  // un lecteur arrêté par l'économie d'énergie refuse de partir seul : on essaie une fois, à l'avance, pour le savoir
  async essayer() { if (!this.charge || this.mort) return false; await this.puis?.essayer(); try { await this.v.play(); if (!this.joue) { this.v.pause(); this.v.currentTime = 0; } return this.pret = true; } catch { return this.pret = false; } }
  lancer(t = 0) { if (!this.pret || this.mort) return false; const v = this.v; if (Math.abs(v.currentTime - t) > .03) v.currentTime = t; this.joue = true; v.playbackRate = 1; v.play().catch(() => { this.pret = this.joue = false; }); return true; }
  // le plan change : il se tait, sa boucle aussi. Il peut repartir plus tard
  arreter() { this.puis?.arreter(); this.joue = false; this.v.pause(); }
  // l'image suit la scène : en avance, elle ralentit à peine ; perdue, elle saute
  caler(t) { const v = this.v; if (!this.joue || this.boucle || v.seeking || v.ended) return; const e = v.currentTime - t; if (Math.abs(e) > .4) v.currentTime = serre(t + .04, 0, v.duration - .05); else v.playbackRate = Math.abs(e) < .03 ? 1 : serre(1 - e * .6, .9, 1.1); }
  // la boucle part sur la dernière image de la phrase : elles se ressemblent, on ne voit pas le passage
  get relais() { const p = this.puis; if (!p?.pret || !this.joue || !this.v.ended) return null; if (!p.joue) p.lancer(0); return p.v.readyState > 1 && !p.v.paused ? p : null; }
  get actif() { return this.joue && !this.mort && (!!this.tx || this.v.readyState > 1); } // pendant un saut, la dernière image reste
  get court() { return this.relais ? this.puis.court : this.actif && this.cale && this.su && !this.v.paused && !this.v.ended; } // c'est lui qui donne le rythme
  get image() { const p = this.relais; if (p) return p.image; if (!this.actif) return null; return this.tx ||= Object.assign(new THREE.VideoTexture(this.v), { generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); } // les couleurs y sont déjà celles de l'écran
  get large() { return this.v.videoWidth / this.v.videoHeight || 16 / 9; }
  fermer() { if (this.mort) return; this.puis?.fermer(); this.mort = true; this.joue = false; this.v.pause(); this.v.removeAttribute('src'); this.v.load(); this.tx?.dispose(); if (this.u) URL.revokeObjectURL(this.u); }
}
