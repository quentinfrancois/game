// Dessiner un pouvoir : le temps ralentit, le doigt ou le Pencil trace, et l'encre est la faveur du dieu.
import { TRAITS, SEUIL, PORTEE, justesse, longueurT } from './divin.js';
import { CREATURES } from './creatures.js'; import { franche } from './pencil.js';
const $ = id => document.getElementById(id), R = Math.random, TAU = Math.PI * 2;
const ENCRE = { zeus: ['rgba(120,170,255,', '#eef4ff'], poseidon: ['rgba(60,190,215,', '#d8fbff'], athena: ['rgba(255,196,84,', '#fff2c8'], apollon: ['rgba(255,180,60,', '#fff0bd'], aphrodite: ['rgba(255,120,160,', '#ffe4ec'] };

export const Dessin = {
  ouvrirDessin() {
    const j = this.jeu, d = j.dieu || 'zeus', T = TRAITS[d]; if (this.bride_ || this.epreuve || this.dessin_) return; if (j.gloire < SEUIL) { this.son.jouer('non'); return this.message(`La faveur monte : ${Math.floor(j.gloire)} sur ${SEUIL}. Combats, libère les sanctuaires, élève des temples.`); }
    this.fermerMenu(); this.annulerGeste?.(); this.lacher(); this.fermerLieu?.(); let E = $('dessin'); if (!E) { E = document.createElement('div'); E.id = 'dessin'; E.innerHTML = '<canvas></canvas><p></p><button>Annuler</button>'; document.body.append(E); }
    const q = E.firstChild, k = Math.min(2, devicePixelRatio || 1); q.width = innerWidth * k; q.height = (innerHeight + (window.BAS || 0)) * k; q.style.width = q.style.height = '100%'; E.hidden = false; E.children[1].textContent = T.dit; document.body.classList.add('dessine'); this.cam.vx = this.cam.vz = 0;
    const D = this.dessin_ = { d, E, q, g: q.getContext('2d'), k, P: [], M: [], max: j.gloire * PORTEE, long: 0, t: 0, pr: 0, np: 0, doigt: null, eclats: [] }; j.lent = .28; this.son.jouer('pret');
    const pt = e => { const r = q.getBoundingClientRect(); return [(e.clientX - r.left) * this.W / r.width, (e.clientY - r.top) * this.H / r.height]; };
    q.ontouchstart = q.ontouchmove = franche; q.onpointerdown = e => { e.preventDefault(); if (D.fini || D.doigt !== null) return; q.setPointerCapture?.(e.pointerId); D.doigt = e.pointerId; D.P = []; D.M = []; D.long = 0; D.pr = D.np = 0; this.pointDessin(...pt(e), e); };
    q.onpointermove = e => { if (D.doigt !== e.pointerId || D.fini) return; const L = e.getCoalescedEvents?.() || []; for (const v of L.length ? L : [e]) this.pointDessin(...pt(v), v); };
    q.onpointerup = e => { if (D.doigt === e.pointerId) { D.doigt = null; this.lacherDessin(); } }; q.onpointercancel = () => { D.doigt = null; D.P = []; D.M = []; D.long = 0; }; E.lastChild.onclick = () => this.fermerDessin();
  },
  pointDessin(x, y, e) {
    const D = this.dessin_, n = D.P.length, p = D.P[n - 1]; if (p && Math.hypot(x - p[0], y - p[1]) < 7) return; const m = this.sol(x, y), a = D.M.at(-1), l = a ? Math.hypot(m[0] - a[0], m[1] - a[1]) : 0; if (D.long + l > D.max || l > 26) { if (!D.sec) { D.sec = true; this.son.jouer('non'); } return; } D.sec = false; D.long += l; D.P.push([x, y]); D.M.push(m); if (e.pointerType === 'pen' && e.pressure) { D.pr += e.pressure; D.np++; } if (n % 5 === 0) D.eclats.push([x, y, (R() - .5) * 160, (R() - .5) * 160 - 30, .5]); if (n % 9 === 8) this.son.lyre?.((n / 9 | 0) % 5, .22);
  },
  lacherDessin() {
    const D = this.dessin_; if (D.long < 5 || D.M.length < 3) { D.P = []; D.M = []; D.long = 0; this.son.jouer('non'); return this.message('Trace plus long, d’un seul geste.'); } const q = justesse(D.d, D.M), f = D.np ? .8 + D.pr / D.np * .75 : 1; D.fini = D.t; D.q = q; navigator.vibrate?.(q > .8 ? [20, 40, 60] : 25);
    const M = D.M.filter((p, i) => i % 2 === 0 || i === D.M.length - 1).map(p => p.map(v => Math.round(v * 10) / 10)); setTimeout(() => { this.jeu.tracerPouvoir(M, f); if (q > .8) for (let i = 0; i < 4; i++) this.son.lyre?.(i + 1, .8, i * .07); }, 130); D.E.children[1].textContent = q > .8 ? 'Parfait !' : q > .4 ? 'Beau geste !' : ''; setTimeout(() => this.dessin_ === D && this.fermerDessin(), 620);
  },
  fermerDessin() { const D = this.dessin_; if (!D) return; this.dessin_ = null; D.E.hidden = true; this.jeu.lent = 1; document.body.classList.remove('dessine'); },
  majDessin(dt) {
    const D = this.dessin_; if (!D) return; D.t += dt; if (this.jeu.fin) return this.fermerDessin(); const g = D.g, s = D.k * D.q.clientWidth / this.W, [C, B] = ENCRE[D.d], { W, H } = this; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; const fin = D.fini ? Math.max(0, 1 - (D.t - D.fini) / .55) : 1;
    { const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, `rgba(10,8,20,${.62 * fin})`); v.addColorStop(.35, `rgba(10,8,20,${.18 * fin})`); v.addColorStop(1, `rgba(10,8,20,${.40 * fin})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
    // tant que rien n'est tracé, un modèle se dessine tout seul
    if (!D.P.length && !D.fini) { const M = TRAITS[D.d].demo, u = Math.min(W, H) * .52, c = [W / 2, H * .52], P = M.map(([x, y]) => [c[0] + x * u, c[1] + y * u]), k = (D.t % 2.6) / 1.7; this.filer(g, P, Math.min(1, k), C, .42, D, true); if (k < 1) { const e = this.surFil(P, k); g.fillStyle = B; g.shadowColor = C + '1)'; g.shadowBlur = 18; g.beginPath(); g.arc(e[0], e[1], 9, 0, TAU); g.fill(); g.shadowBlur = 0; } }
    if (D.P.length > 1) this.filer(g, D.P, 1, C, fin, D);
    D.eclats = D.eclats.filter(q => { q[4] -= dt; q[0] += q[2] * dt; q[1] += q[3] * dt; if (q[4] <= 0) return false; g.fillStyle = C + Math.min(1, q[4] * 2.4) + ')'; g.beginPath(); g.arc(q[0], q[1], 2.2, 0, TAU); g.fill(); return true; });
    // l'encre qui reste
    const L = Math.min(300, W * .5), X = W / 2 - L / 2, Y = H - (this.H < 460 ? 74 : 92), r = 1 - D.long / D.max; g.lineWidth = 9; g.strokeStyle = 'rgba(16,8,6,.72)'; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + L, Y); g.stroke(); if (r > .01) { g.lineWidth = 5; g.strokeStyle = C + '1)'; g.shadowColor = C + '.9)'; g.shadowBlur = 10; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + L * r, Y); g.stroke(); g.shadowBlur = 0; }
  },
  surFil(P, k) { let l = 0; const D = P.map((p, i) => i ? l += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), q = k * l; for (let i = 1; i < P.length; i++) if (D[i] >= q) { const t = (q - D[i - 1]) / (D[i] - D[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; } return P.at(-1); },
  // la foudre crépite, les autres traits luisent
  filer(g, P, k, C, a, D, demo) {
    const n = Math.max(2, Math.ceil(P.length * k)), Q = P.slice(0, k < 1 ? Math.max(1, Math.floor((P.length - 1) * k)) : n); if (k < 1) { let l = 0, i = 0; const e = this.surFil(P, k); Q.length = 0; let s = 0; const tot = P.reduce((s, p, i) => i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0) * k; for (; i < P.length; i++) { if (i) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s > tot) break; Q.push(P[i]); } Q.push(e); }
    const tracer = j => { g.beginPath(); Q.forEach((p, i) => { const x = p[0] + (i && i < Q.length - 1 ? (R() - .5) * j : 0), y = p[1] + (i && i < Q.length - 1 ? (R() - .5) * j : 0); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }, z = D.d === 'zeus' && !demo;
    g.shadowColor = C + a + ')'; g.shadowBlur = 24; g.lineWidth = 15; g.strokeStyle = C + a * .35 + ')'; tracer(0); g.shadowBlur = 12; g.lineWidth = z ? 4.5 : 7; g.strokeStyle = C + a + ')'; tracer(z ? 9 : 0); if (z) { g.lineWidth = 2; tracer(22); } g.shadowBlur = 4; g.lineWidth = z ? 2 : 2.6; g.globalAlpha = a; g.strokeStyle = ENCRE[D.d][1]; tracer(z ? 5 : 0); g.globalAlpha = 1; g.shadowBlur = 0;
  },
};
