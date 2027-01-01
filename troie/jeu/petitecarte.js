// La petite carte, en bas à droite, dans le même cadre doré que les menus : claire, et serrée sur ce que l'on connaît.
// Elle s'élargit d'elle-même quand on découvre le pays ou qu'un ennemi paraît au loin ; une touche y mène.
import { brume } from './brume.js';
import { ville } from './bataille.js';
import { LX, LZ, TROIE } from './monde.js';

const VX = 234, VZ0 = -334, VZ1 = 300, PAYS = VZ1 - VZ0, RAPPORT = 2 * VX / PAYS, SERREE = 250, borne = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2; // en mètres
const NOUS = '#62b4ff', EUX = '#ff4126', HEROS_ = '#ffd35c', ENCRE = 'rgba(24,13,4,.85)';

// le pays peint, en plus lumineux : fait une fois
function eclaircir(f) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = f.width; c.height = f.height; x.drawImage(f, 0, 0); const I = x.getImageData(0, 0, c.width, c.height), D = I.data;
  for (let i = 0; i < D.length; i += 4) { const r = D[i] / 255, g = D[i + 1] / 255, b = D[i + 2] / 255, l = r * .3 + g * .55 + b * .15, k = 1.22 / (.55 + .75 * l); D[i] = 255 * borne((l + (r - l) * 1.34) * k * 1.06, 0, 1); D[i + 1] = 255 * borne((l + (g - l) * 1.34) * k, 0, 1); D[i + 2] = 255 * borne((l + (b - l) * 1.34) * k * .92, 0, 1); }
  x.putImageData(I, 0, 0); return c;
}

export const PetiteCarte = {
  // ce que la carte montre : [ouest, nord, hauteur], tout ce qui est à nous, ce que l'on regarde, et l'ennemi que l'on voit
  fenetre_(j) {
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const P = (x, z, m = 14) => { if (x - m < a) a = x - m; if (x + m > b) b = x + m; if (z - m < c) c = z - m; if (z + m > d) d = z + m; }; P(this.cam.tx, this.cam.tz, 30);
    for (const q of j.batis) if (q.camp && !q.trace) P(q.x, q.z); for (const q of j.bats) { if (q.cache || q.decor || !q.camp && (q.haut || !j.apercu(q))) continue; const [u, v] = q.centre(); if (q.camp || brume.vu(u, v)) P(u, v); }
    const h = borne(Math.max(d - c, (b - a) / RAPPORT), SERREE, PAYS), w = h * RAPPORT, V = [borne((a + b - w) / 2, -VX, VX - w), borne((c + d - h) / 2, VZ0, VZ1 - h), h];
    let F = this.fen_; if (!F || this.fenJ_ !== j) { this.fenJ_ = j; this.fenB_ = V; return this.fen_ = [...V]; }
    // elle ne bouge que si quelque chose en sort, ou si elle est devenue bien trop large
    const B = this.fenB_, o = B[2] * RAPPORT; if (a < B[0] - 1 && B[0] > -VX || b > B[0] + o + 1 && B[0] + o < VX || c < B[1] - 1 && B[1] > VZ0 || d > B[1] + B[2] + 1 && B[1] + B[2] < VZ1 || V[2] < B[2] * .70) this.fenB_ = V; if (!this.carteP_) for (let i = 0; i < 3; i++) F[i] += (this.fenB_[i] - F[i]) * .14; return F;
  },
  brancherCarte_() {
    const c = document.getElementById('carte'), lieu = e => { const r = c.getBoundingClientRect(), s = getComputedStyle(c), p = parseFloat(s.paddingLeft) || 0, q = parseFloat(s.paddingTop) || 0, k = r.width / c.offsetWidth || 1, F = this.fen_ || [-VX, VZ0, PAYS]; return [F[0] + borne((e.clientX - r.left - p * k) / (r.width - 2 * p * k), 0, 1) * F[2] * RAPPORT, F[1] + borne((e.clientY - r.top - q * k) / (r.height - 2 * q * k), 0, 1) * F[2]]; }, va = e => { this.lacher(); this.viser(...lieu(e)); };
    c.onpointerdown = e => { if (this.viseOeil) { this.viseOeil = false; const l = lieu(e); va(e); this.jeu.donSage('oeil', ...l); return; } c.setPointerCapture?.(e.pointerId); this.carteP_ = true; va(e); }; c.onpointermove = e => this.carteP_ && va(e); c.onpointerup = c.onpointercancel = () => { this.carteP_ = false; };
  },
  carte() {
    const c = document.getElementById('carte'), x = c.getContext('2d'), W = c.width, H = c.height, j = this.jeu, [x0, z0, h] = this.fenetre_(j), k = H / h, X = a => (a - x0) * k, Z = a => (a - z0) * k, f = this.fondC_ ??= eclaircir(this.fond), ici = (q, g) => x.drawImage(q, (x0 + LX) * g, (z0 + LZ) * g, W / k * g, h * g, 0, 0, W, H);
    x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = true; ici(f, f.width / (2 * LX)); { const u = X(0), v = Z(TROIE.z), q = TROIE.r * k; x.fillStyle = '#e0a468'; x.strokeStyle = '#6b2c14'; x.lineWidth = 4; x.beginPath(); x.ellipse(u, v, q, q, 0, 0, TAU); x.fill(); x.stroke(); x.fillStyle = ville.fermee ? '#4a1c0e' : '#ffe08a'; x.fillRect(u - 5, v + q - 4, 10, 8); x.fillStyle = '#8d2c16'; x.fillRect(u - 9, Z(TROIE.palais[1]) - 5, 18, 10); }
    x.fillStyle = '#6b3a1c'; for (const b of j.betes) if (b.viande > 0) x.fillRect(X(b.x) - 1.4, Z(b.z) - 1.4, 2.8, 2.8);
    this.indices_(x, j, X, Z); for (const b of j.batis) { const r = (b.genre === 'donjon' ? 15 : b.genre === 'tour' || b.genre === 'cheval' || b.genre === 'hutte' ? 10 : b.trace ? 5 : 8), u = X(b.x), v = Z(b.z), no = !!b.camp === j.grec; if (!b.trace) { x.fillStyle = ENCRE; x.fillRect(u - r / 2 - 1.2, v - r / 2 - 1.2, r + 2.4, r + 2.4); } x.fillStyle = no ? '#fff1cf' : '#ff6a3c'; x.fillRect(u - r / 2, v - r / 2, r, r); if (b.mi?.e) { x.fillStyle = '#ffcf4a'; x.strokeStyle = '#4a2a08'; x.lineWidth = 1.4; x.save(); x.translate(u, v); x.rotate(.785); x.fillRect(-4.4, -4.4, 8.8, 8.8); x.strokeRect(-4.4, -4.4, 8.8, 8.8); x.restore(); } }
    for (const a of j.enFeu) { x.fillStyle = a.tF % .8 < .4 ? '#ffb23c' : '#ff5a1c'; x.fillRect(X(a.x) - 4, Z(a.z) - 4, 8, 8); } for (const l of j.terres || []) { x.save(); x.translate(X(l.x), Z(l.z)); x.rotate(.785); x.fillStyle = l.tenu ? (j.grec ? '#8fc0ff' : '#ff9a5a') : '#f6ecd0'; x.strokeStyle = '#2a1408'; x.lineWidth = 1.6; x.fillRect(-4.6, -4.6, 9.2, 9.2); x.strokeRect(-4.6, -4.6, 9.2, 9.2); x.restore(); } for (const m of j.moulins) { x.strokeStyle = m.camp ? '#9cc6ff' : '#ff7a4a'; x.lineWidth = 2.5; x.beginPath(); x.arc(X(m.x), Z(m.z), 6, 0, TAU); x.stroke(); }
    if (brume.active) { x.globalCompositeOperation = 'destination-out'; ici(brume.dessin(), brume.W / (2 * LX)); x.globalCompositeOperation = 'source-over'; this.lueurs_?.(x, X, Z); }
    if (this.amis) for (const [n, [cx, cz, cd]] of this.amis) { x.strokeStyle = ['#ffd98a', '#8fd0ff', '#ffa07a', '#b7e08a'][n % 4]; x.lineWidth = 4; const w = Math.max(14, cd * .5); x.strokeRect(X(cx) - w / 2, Z(cz) - w * .36, w, w * .72); }
    this.carteNefs_(x, j, X, Z); const rond = (u, v, r, t) => { x.beginPath(); x.arc(u, v, r + 1.5, 0, TAU); x.fillStyle = ENCRE; x.fill(); x.beginPath(); x.arc(u, v, r, 0, TAU); x.fillStyle = t; x.fill(); };
    for (const b of j.bats) { if (b.cache || b.haut && !b.camp || b.decor || !b.camp && !j.apercu(b)) continue; const [u, v] = b.centre(); if (!b.camp && !brume.vu(u, v)) continue; if (b.civ) { x.fillStyle = '#fff3c4'; x.fillRect(X(u) - 1.8, Z(v) - 1.8, 3.6, 3.6); continue; } const he = b.T.famille === 'hero'; rond(X(u), Z(v), he ? 6.4 : b.cav ? 5.4 : 4.8, b.camp ? this.sel.has(b) ? '#ffffff' : he ? HEROS_ : j.grec ? NOUS : '#ff7a44' : j.grec ? EUX : '#5f9bff'); }
    for (const p of this.pings) { x.strokeStyle = '#ff4020'; x.lineWidth = 3; x.beginPath(); x.arc(X(p.p[0]), Z(p.p[1]), 5 + (p.t * 18) % 22, 0, TAU); x.stroke(); }
    // ce que l'écran montre, en clair
    const q = [[0, 0], [this.W, 0], [this.W, this.H], [0, this.H]].map(([a, b]) => this.sol(a, Math.max(b, this.H * .12))); x.beginPath(); q.forEach(([a, b], i) => i ? x.lineTo(X(a), Z(b)) : x.moveTo(X(a), Z(b))); x.closePath(); x.fillStyle = 'rgba(255,240,196,.16)'; x.fill(); x.lineJoin = 'round'; x.strokeStyle = ENCRE; x.lineWidth = 5; x.stroke(); x.strokeStyle = '#ffeebb'; x.lineWidth = 2.4; x.stroke();
    // l'inconnu : une brume dorée
    if (brume.active) { const g = x.createRadialGradient(W / 2, H * .62, 20, W / 2, H * .62, H * .78); g.addColorStop(0, 'rgba(176,128,58,.80)'); g.addColorStop(1, 'rgba(92,58,22,.74)'); x.globalCompositeOperation = 'destination-over'; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
  },
};
