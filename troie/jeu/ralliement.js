// Le ralliement : un fil d'or part du bâtiment et mène là où ses recrues se rendront, par la route qu'elles prendront vraiment.
// Il suit le doigt pendant qu'on choisit l'endroit, reste un moment une fois l'endroit fixé, et revient chaque fois qu'on ouvre la fiche du bâtiment.
import { Ruban, lisser } from './gestes.js'; import { chemin } from './bataille.js';

const POUSSE = 620, FIXE = 4500, RESTE = 700, FONTE = 420; // en millièmes : il s'allonge, il reste une fois fixé, il reste la fiche fermée, il s'efface
const S = document.documentElement.classList.contains('tel') ? 1 / Math.sqrt(.6) : 1;

export const Ralliement = {
  // où vont les recrues : au ralliement du bâtiment, sinon à celui du fort qui l'abrite
  ralDe_(b) { return b.ral || b.fo?.ral || null; },
  routeRal_(b, x, z) { const q = this.jeu.seuil(b), P = [[q.x - q.ux * 4, q.z - q.uz * 4], [q.x, q.z], ...chemin(q.x, q.z, x, z)]; return lisser(P, 1.5); },
  // l'endroit vient d'être fixé : la flèche s'attarde, pour qu'on voie d'où elle part et où elle mène
  montrerRalliement(b, x, z) {
    const n = performance.now(), f = this.ralF_; if (!f || f.b !== b || f.fonte || Math.hypot(f.x - x, f.z - z) > 4) this.ralF_ = { b, t0: n, tC: 0 }; this.ralF_.jusque = n + FIXE; this.ralF_.la = [x, z]; this.fx.onde(b.x, b.z, Math.min(9, b.r), [.95, .75, .3], .6);
  },
  majRalliement() {
    const n = performance.now(), R = this.rubanR ??= new Ruban(this.jeu.sc); if (R.sc !== this.jeu.sc) return; const U = R.U, A = this.appui_, m = this.menu, vif = A?.ral, b = vif || (m?.file && this.producteur(m) ? m : null), q = vif ? A.F[0].slice(1) : b && this.ralDe_(b); let f = this.ralF_;
    if (b && q) { if (!f || f.b !== b || f.fonte) f = this.ralF_ = { b, t0: vif ? 0 : n, tC: 0, jusque: 0 }; f.jusque = Math.max(f.jusque, n + RESTE); } if (!f) return R.cacher();
    if (q) f.la = null; const c = q || f.la || this.ralDe_(f.b);
    if (!f.fonte) { if (!c || f.b.mort || this.chemin_ || m && m !== f.b) f.fonte = n; else if (n > f.jusque) { if (this.touches.size) f.jusque = n + RESTE; /* on déplace la carte pour la suivre des yeux */ else f.fonte = n; } }
    if (!f.fonte && c && (f.x !== c[0] || f.z !== c[1]) && n - f.tC > 90) { f.tC = n; [f.x, f.z] = c; f.T = this.routeRal_(f.b, f.x, f.z); f.neuf = true; } if (!f.T) return R.cacher();
    const d = this.cam.d; if (f.neuf || Math.abs(d / f.d - 1) > .07) { f.neuf = false; f.d = d; R.tracer([{ P: f.T }], Math.min(.46, Math.max(.085, d * .0050)) * S); }
    const k = Math.min(1, (n - f.t0) / POUSSE), e = f.fonte ? Math.min(1, (n - f.fonte) / FONTE) : 0; U.uT.value = n / 1000 % 1000; U.uQ.value = 9; U.uG.value = Math.max(.04, 1 - (1 - k) ** 3); U.uF.value = e; f.op = e ? 1 - e : k; if (e >= 1) { this.ralF_ = null; R.cacher(); }
  },
  // le bout de la route, pour le cercle fin ; pendant l'appui, le doigt a déjà le sien
  butRalliement() { const f = this.ralF_; return f?.T && !this.appui_?.ral ? [...f.T[f.T.length - 1], f.op ?? 0] : null; },
};
