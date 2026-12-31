# Les falaises de Kléos : la même roche que la gorge de l'accueil (outils/canyon/falaise.py), à l'échelle du pays.
# python3 sculpter.py [brouillon]  → donnees/falaises.bin, falaises.json, falaises.webp (relief, creux, soleil)
import numpy as np, re, sys, json, os
from scipy.ndimage import map_coordinates, gaussian_filter, gaussian_filter1d
from scipy.spatial import cKDTree
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
ICI = os.path.dirname(os.path.abspath(__file__)); TROIE = os.path.normpath(ICI + '/../..')
BR = 'brouillon' in sys.argv; W, HT = (4096, 256) if BR else (6144, 416); K = 10.   # K mètres par unité de la gorge
S = np.array([-.78, .53, -.40]); S /= np.linalg.norm(S)

def bruit(u, v, s):
    r = np.random.default_rng(s).random((128, 128)).astype(np.float32); return map_coordinates(r, [np.mod(u, 128).ravel(), np.mod(v, 128).ravel()], order=3, mode='grid-wrap').reshape(u.shape) * 2 - 1
def fbm(u, v, s, o=5, g=.5, l=2.03):
    a = 1; t = 0; n = 0
    for i in range(o): t = t + a * bruit(u, v, s + i); n += a; a *= g; u = u * l + 7.1; v = v * l + 3.7
    return t / n
def crete(u, v, s, o=4):
    a = 1; t = 0; n = 0
    for i in range(o): t = t + a * (1 - np.abs(bruit(u, v, s + i)) * 2); n += a; a *= .5; u = u * 2.1 + 5.3; v = v * 2.1 + 1.9
    return t / n
def cellules(u, v, s, j=.9):
    r = np.random.default_rng(s); u0, u1, v0, v1 = int(np.floor(u.min())) - 2, int(np.ceil(u.max())) + 2, int(np.floor(v.min())) - 2, int(np.ceil(v.max())) + 2
    gu, gv = np.meshgrid(np.arange(u0, u1), np.arange(v0, v1), indexing='ij'); P = np.stack([gu.ravel() + .5 + (r.random(gu.size) - .5) * j, gv.ravel() + .5 + (r.random(gu.size) - .5) * j], 1); h = r.random((len(P), 3)).astype(np.float32)
    d, i = cKDTree(P).query(np.stack([u.ravel(), v.ravel()], 1), k=2, workers=4); f = (d[:, 1] - d[:, 0]).astype(np.float32); q = P[i[:, 0]]; du = u.ravel() - q[:, 0]; dv = v.ravel() - q[:, 1]; H = h[i[:, 0]]
    return f.reshape(u.shape), H[:, 0].reshape(u.shape), (du * (H[:, 1] - .5) + dv * (H[:, 2] - .5)).astype(np.float32).reshape(u.shape)

# --- le tracé, lu dans le jeu ---
T = np.array(json.loads(re.search(r'TRACE = (\[\[.*?\]\]);', open(TROIE + '/jeu/parois.js').read()).group(1)), float); n = len(T); C = []
for i in range(n - 1):
    a, b, c, d = T[max(0, i - 1)], T[i], T[i + 1], T[min(n - 1, i + 2)]
    for t in np.arange(64) / 64: C.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
C.append(T[-1]); C = np.array(C); L = np.r_[0, np.cumsum(np.hypot(*np.diff(C[:, :2], axis=0).T))]; LT = L[-1]
# la finesse suit le regard : les falaises du large, vues de loin, reçoivent quatre fois moins de points
sf = np.linspace(0, LT, 40000); xs, zs = np.interp(sf, L, C[:, 0]), np.interp(sf, L, C[:, 1]); loin = np.clip((np.maximum(np.abs(xs) - 262, 0) + np.maximum(zs - 330, 0)) / 90, 0, 1); poids = 1 - .75 * loin * loin * (3 - 2 * loin); U = np.r_[0, np.cumsum((poids[1:] + poids[:-1]) / 2)]; U /= U[-1]
def pose(u):
    s = np.interp(u, U, sf); return s
u = (np.arange(W) + .5) / W; s = pose(u); PX, PZ, PH = (np.interp(s, L, C[:, k]) for k in range(3))
e = 7.; tx = np.interp(s + e, L, C[:, 0]) - np.interp(s - e, L, C[:, 0]); tz = np.interp(s + e, L, C[:, 1]) - np.interp(s - e, L, C[:, 1]); l = np.hypot(tx, tz); tx /= l; tz /= l; NX_, NZ_ = -tz, tx   # vers la plaine
m = s / K
hc = PH * (1 + .17 * fbm(m * .085, m * 0 + 2, 11, 3) + .11 * fbm(m * .30, m * 0 + 5, 14, 3) + .035 * fbm(m * .95, m * 0 + 9, 17, 2)); ravin = np.clip(crete(m * .060 + 3, m * 0 + 4.4, 401, 2) - .42, 0, 1); hc = hc * (1 - .42 * ravin); hc = gaussian_filter1d(hc, 1.5 / float(np.median(np.diff(s)))).astype(np.float32)
v = (np.arange(HT) + .5) / HT; Y = (-6 + v[None] * (hc[:, None] + 6)).astype(np.float32); Sg = np.broadcast_to(m[:, None], Y.shape).astype(np.float32); A, B = Sg, Y / K
print('longueur', round(LT), 'm ; un point tous les', round(float(np.median(np.diff(s))), 3), 'm', flush=True)
gu = A + .22 * fbm(A * .5, B * .35, 350, 3); gv = B + .55 * fbm(A * .035, 0 * B + 6, 360, 2) + .10 * fbm(A * .5, B * .4, 365, 3)   # les lits penchent doucement, sans onduler
pil = crete(gu * .42, gv * .05 + 3, 301, 4); pil2 = crete(gu * 1.15, gv * .13, 311, 3)
x = 1.05 * pil + .16 * pil2 + 1.5 * fbm(A * .10, B * .04 + 1, 321, 2) - 2.6 * ravin[:, None] * np.clip(.35 + B / 6, 0, 1)
st = 0   # strates : marches en retrait, dont quelques grandes terrasses
for f, a, g0 in ((.26, 1.05, 30), (.80, .52, 31), (2.1, .27, 33), (5.2, .065, 35)):
    w = gv * f + (.12 + .10 * f) * fbm(A * .45 * f ** .4, B * .25, 300 + g0, 3); i = np.floor(w); t = w - i; r = np.random.default_rng(300 + g0).random(400).astype(np.float32); p = r[np.mod(i.astype(int), 400)]; p1 = r[np.mod(i.astype(int) + 1, 400)]; q = np.clip((t - .88) / .12, 0, 1); st = st + a * (p + (p1 - p) * q * q * (3 - 2 * q) - .5) * 2
x = x + st * np.clip(.80 + .75 * fbm(A * .55, B * .5, 341, 3), .15, 1.4); fis = 0
for fu, fv, a, g0 in ((.42, .24, .62, 69), (.95, .80, .34, 71), (1.9, 2.4, .20, 73), (4.4, 7.0, .045, 75)):
    d, h, pl = cellules(gu * fu, gv * fv, 300 + g0); f = np.exp(-(d / .034) ** 2); x = x + a * (h - .5) * 1.25 + a * 1.7 * pl - a * .24 * f; fis = np.maximum(fis, f * min(1, a * 3))
x = x + .06 * fbm(A * 2.2, B * 2.0, 381, 4, .5)
rec = .08 * B + .010 * B * B; bord = np.clip((Y - hc[:, None] + 5) / 5, 0, 1); rec = rec + .28 * bord ** 3   # la crête s'arrondit
pied = .75 * np.exp(-np.clip(B, 0, None) / .32) * (.6 + .8 * fbm(A * 1.3, 0 * B, 395, 3))
gorge = np.clip((-318 - PZ) / 30, 0, 1) * (PX < -128); x = x * (1 - .45 * gorge)[:, None] - .5 * gorge[:, None]; x = x * .62; x = np.where(x > .6, .6 + .9 * np.tanh((x - .6) / .9), x)   # la roche n'avance jamais trop sur la plaine
D = gaussian_filter(((x - rec + pied) * K).astype(np.float32), .45); print('relief', D.min(), D.max(), flush=True)

# --- normales, creux, soleil rasant : tout ce que la maille légère ne peut pas porter ---
P3 = np.stack([PX[:, None] + NX_[:, None] * D, Y, PZ[:, None] + NZ_[:, None] * D], -1); du = np.gradient(P3, axis=0); dv = np.gradient(P3, axis=1); N = np.cross(dv, du); N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
nn = N[..., 0] * NX_[:, None] + N[..., 2] * NZ_[:, None]; sg = np.sign(np.median(nn)); N *= sg; nn *= sg; nt = N[..., 0] * tx[:, None] + N[..., 2] * tz[:, None]; nu = N[..., 1]
pas = np.gradient(s)[:, None]; py = ((hc + 6) / HT)[:, None]; mp, mq = float(np.median(pas)), float(np.median(py)); ao = 0
for r, k in ((.6, .55), (1.6, .34), (4., .17), (10., .075)): ao = ao + k * np.clip(gaussian_filter(D, (r / mp, r / mq)) - D, 0, None) / r * 1.7
ao = np.exp(-ao * 1.15); ao = ao * (1 - .16 * fis)
St = S[0] * tx + S[2] * tz; Sn = S[0] * NX_ + S[2] * NZ_; vis = np.ones_like(D); I, J = np.meshgrid(np.arange(W), np.arange(HT), indexing='ij')
for k in np.r_[np.geomspace(.35, 46, 46)]:
    i2 = I + St[:, None] * k / pas; j2 = J + S[1] * k / py; o = map_coordinates(D, [i2, j2], order=1, mode='nearest') - (D + Sn[:, None] * k); dehors = j2 > HT - 1; vis = np.minimum(vis, np.where(dehors, 1, np.clip(1 - (o - .05) / (.30 + .050 * k), 0, 1)))
print('soleil', vis.mean(), 'creux', ao.mean(), flush=True)
b8 = lambda a: np.clip(a * 255 + .5, 0, 255).astype(np.uint8); bande = np.concatenate([b8(q).T for q in (nt * .5 + .5, nu * .5 + .5, ao, vis)], 0); Image.fromarray(bande).save(TROIE + '/donnees/falaises.webp', quality=58, method=6); print('image', bande.shape, os.path.getsize(TROIE + '/donnees/falaises.webp') // 1024, 'ko', flush=True)

if 'apercu' in sys.argv:   # une image rapide de quelques morceaux de paroi, au soleil et à l'ombre
    lum = np.clip((N * S).sum(-1), 0, 1) * vis * (.65 + .35 * ao); g = np.clip((lum * 1.25 + .30 * ao) * .72, 0, 1); vues = [(x0, z0) for x0, z0 in ((255, -60), (250, 40), (-250, 60), (0, -345))]; o = []
    for x0, z0 in vues: c = int(np.argmin((PX - x0) ** 2 + (PZ - z0) ** 2)); n_ = W // 12; a = max(0, min(W - n_, c - n_ // 2)); im = Image.fromarray(b8(g[a:a + n_].T[::-1])); o.append(np.asarray(im.resize((int((s[a + n_ - 1] - s[a]) * 6), int(hc[a:a + n_].mean() * 6)))));
    w = max(q.shape[1] for q in o); Image.fromarray(np.concatenate([np.pad(q, ((0, 8), (0, w - q.shape[1]))) for q in o], 0)).save('/tmp/fal/apercu.png'); raise SystemExit
# --- la maille : colonnes tous les 2,3 m près du pays, trois fois plus larges au large ; la roche puis le dessus du plateau ---
lar = 2.3 * (1 + 2.2 * np.interp(sf, sf, loin)); q = np.r_[0, np.cumsum(1 / ((lar[1:] + lar[:-1]) / 2) * np.diff(sf))]; NC = int(q[-1]) // 2 * 2; sc = np.interp(np.linspace(0, q[-1], NC + 1), q, sf); uc = np.interp(sc, sf, U)
RV = np.r_[np.linspace(0, 1, 38) ** 1.04]; CAP = [3., 8, 16, 27, 42, 62, 88]; doux = gaussian_filter(D, (.6 / mp, .6 / mq)); arbre = cKDTree(C[:, :2]); NR = len(RV) + len(CAP)
ic = np.clip(uc * W - .5, 0, W - 1); Hc = np.interp(ic, np.arange(W), hc); X0, Z0, Tx, Tz = (np.interp(ic, np.arange(W), a) for a in (PX, PZ, tx, tz)); l = np.hypot(Tx, Tz); Tx /= l; Tz /= l; Nx, Nz = -Tz, Tx
V = np.zeros((NC + 1, NR, 3)); UV = np.zeros((NC + 1, NR, 2)); KP = np.zeros((NC + 1, NR))
for j, r in enumerate(RV): d = map_coordinates(doux, [ic, np.full(NC + 1, np.clip(r * HT - .5, 0, HT - 1))], order=1, mode='nearest'); V[:, j] = np.stack([X0 + Nx * d, -6 + r * (Hc + 6), Z0 + Nz * d], 1); UV[:, j] = np.stack([uc, np.full(NC + 1, r)], 1)
dt = V[:, len(RV) - 1]; dd = (dt[:, 0] - X0) * Nx + (dt[:, 2] - Z0) * Nz; av = np.zeros(NC + 1); HB = gaussian_filter1d(Hc, 9)
for k, b in enumerate(CAP):
    j = len(RV) + k; o = np.full(NC + 1, float(b)) # dans un éperon étroit, le plateau s'arrête au milieu
    for _ in range(26): p = np.stack([X0 + Nx * (dd - o), Z0 + Nz * (dd - o)], 1); mauvais = arbre.query(p)[0] < .86 * np.abs(dd - o); o = np.where(mauvais, o * .9, o)
    o = np.maximum(gaussian_filter1d(o, 2), av); av = o; p = np.stack([X0 + Nx * (dd - o), Z0 + Nz * (dd - o)], 1); f = np.clip(b / 30, 0, 1); y = Hc * (1 - f) + HB * f + .10 * o + 4.5 * fbm(p[:, 0:1] * .035, p[:, 1:2] * .035, 501, 4)[:, 0] * np.clip(b / 10, 0, 1); y = y - (26 if k == len(CAP) - 1 else 0)
    V[:, j] = np.stack([p[:, 0], y, p[:, 1]], 1); UV[:, j] = np.stack([uc, np.full(NC + 1, .999)], 1); KP[:, j] = min(1, .35 + k * .33)
KP[:, len(RV) - 1] = .15
def normales(V):
    a = np.gradient(V, axis=0); b = np.gradient(V, axis=1); n = np.cross(b, a); return n * sg / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9)
NV = normales(V); pos = np.round(V.reshape(-1, 3) * 32).astype(np.int16); uv = np.round(UV.reshape(-1, 2) * 65535).astype(np.uint16); ex = np.concatenate([np.round(NV.reshape(-1, 3) * 127).astype(np.int8), np.round(KP.reshape(-1, 1) * 127).astype(np.int8)], 1); tg = np.repeat(np.round(np.stack([Tx, Tz], 1) * 127).astype(np.int8), NR, 0)
if np.abs(V).max() * 32 > 32767: raise SystemExit('trop grand')
# --- où pousse la végétation : sur les marches, et sur la crête ---
g = np.random.default_rng(5); plat = (gaussian_filter(nu, (1.2 / mp, .8 / mq)) > .50) & (Y > 5) & (Y < hc[:, None] - 5); I2, J2 = np.nonzero(plat); w = np.interp(s[I2], sf, poids) ** 2; ch = g.choice(len(I2), 520, replace=False, p=w / w.sum()); veg = [[round(float(P3[a, b, 0] - NX_[a] * .3), 1), round(float(Y[a, b] - .25), 1), round(float(P3[a, b, 2] - NZ_[a] * .3), 1), 0] for a, b in zip(I2[ch], J2[ch])]
for _ in range(430):
    c = int(g.integers(3, NC - 3)); k = int(g.integers(0, len(CAP) - 2)); a, b = V[c, len(RV) - 1 + k], V[c, len(RV) + k]; t = g.random(); p = a + (b - a) * t
    if abs(p[0]) < 420 and p[2] < 420: veg.append([round(float(p[0]), 1), round(float(p[1] - .3), 1), round(float(p[2]), 1), 1])
gc = np.interp(np.arange(0, (n - 1) * 8 + 1) / 8, np.arange(len(C)) / 64, L); ip = np.clip(np.interp(np.interp(gc, sf, U) * W - .5, np.arange(W), np.arange(W)), 0, W - 1); bas = np.where((Y > .5) & (Y < 5), D, -1e9).max(1); bas = gaussian_filter1d(np.maximum(bas, gaussian_filter1d(bas, 3 / mp)), 1.6 / mp)
open(TROIE + '/jeu/parois-pied.js', 'w').write('// Écrit par outils/falaises/sculpter.py : de combien le pied de la roche avance (+) ou recule (-) sur le tracé, huit mesures par segment, en décimètres.\nexport const AVANCE = ' + json.dumps([int(round(float(q) * 10)) for q in np.interp(ip, np.arange(W), bas)], separators=(',', ':')) + ';\n')
raw = pos.tobytes() + uv.tobytes() + ex.tobytes() + tg.tobytes(); open(TROIE + '/donnees/falaises.bin', 'wb').write(raw); json.dump({'nc': NC, 'nr': NR, 'w': W, 'h': HT, 'veg': veg}, open(TROIE + '/donnees/falaises.json', 'w'), separators=(',', ':')); print('maille', NC + 1, 'x', NR, '=', (NC + 1) * NR, 'points', NC * (NR - 1) * 2, 'triangles', len(raw) // 1024, 'ko', flush=True)
