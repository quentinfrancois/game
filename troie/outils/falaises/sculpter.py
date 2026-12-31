# Les falaises de Kléos : des bancs de calcaire fendus en blocs, avec des marches herbues, à hauteur d'homme et de fort.
# node socle.mjs, puis python3 sculpter.py [brouillon]  → donnees/falaises.bin, falaises.json, falaises.webp (relief, creux, soleil)
import numpy as np, re, sys, json, os
from scipy.ndimage import map_coordinates, gaussian_filter, gaussian_filter1d, maximum_filter1d
from scipy.spatial import cKDTree
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
ICI = os.path.dirname(os.path.abspath(__file__)); TROIE = os.path.normpath(ICI + '/../..')
BR = 'brouillon' in sys.argv; NL, LG, BD, HT = 4, 4096, 8, 160; W = NL * (LG - 2 * BD)   # quatre couches de 4096 colonnes, qui se recouvrent de huit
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
TIR = np.random.default_rng(77).random(65536).astype(np.float32)
def sort(i, j, g): return TIR[(i * 7919 + j * 104729 + g * 1299709) & 65535]   # un tirage par case
def pans(w, j, g):   # des pans de roche entre deux fentes : [avancée, inclinaison, distance à la fente]
    i = np.floor(w).astype(np.int64); b = lambda k: k + .62 * (sort(k, j, g) - .5); c = np.where(w < b(i), i - 1, np.where(w >= b(i + 1), i + 1, i)); a, z = b(c), b(c + 1); t = (w - a) / (z - a)
    return sort(c, j, g + 1) * 2 - 1, (sort(c, j, g + 2) * 2 - 1) * (t - .5), np.minimum(w - a, z - w)
marche = lambda t, a, b: (lambda q: q * q * (3 - 2 * q))(np.clip((t - a) / (b - a), 0, 1))

# --- le tracé, lu dans le jeu ; la hauteur se compte depuis le sol au pied (socle.json) ---
T = np.array(json.loads(re.search(r'TRACE = (\[\[.*?\]\]);', open(TROIE + '/jeu/parois.js').read()).group(1)), float); n = len(T); C = []
for i in range(n - 1):
    a, b, c, d = T[max(0, i - 1)], T[i], T[i + 1], T[min(n - 1, i + 2)]
    for t in np.arange(64) / 64: C.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
C.append(T[-1]); C = np.array(C); L = np.r_[0, np.cumsum(np.hypot(*np.diff(C[:, :2], axis=0).T))]; LT = L[-1]; SO = np.array(json.load(open(ICI + '/socle.json')))
# la finesse suit le regard : les falaises du large, vues de loin, reçoivent quatre fois moins de points
sf = np.linspace(0, LT, 40000); xs, zs = np.interp(sf, L, C[:, 0]), np.interp(sf, L, C[:, 1]); loin = np.clip((np.maximum(np.abs(xs) - 262, 0) + np.maximum(zs - 330, 0)) / 90, 0, 1); poids = 1 - .78 * loin * loin * (3 - 2 * loin); U = np.r_[0, np.cumsum((poids[1:] + poids[:-1]) / 2)]; U /= U[-1]
u = (np.arange(W) + .5) / W; s = np.interp(u, U, sf); PX, PZ, PH = (np.interp(s, L, C[:, k]) for k in range(3)); pas1 = float(np.median(np.diff(s)))
SB = gaussian_filter1d(np.interp(np.interp(s, L, np.arange(len(C)) / 8), np.arange(len(SO)), SO), 5 / pas1)   # le sol au pied
e = 5.; tx = np.interp(s + e, L, C[:, 0]) - np.interp(s - e, L, C[:, 0]); tz = np.interp(s + e, L, C[:, 1]) - np.interp(s - e, L, C[:, 1]); l = np.hypot(tx, tz); tx /= l; tz /= l; NX_, NZ_ = -tz, tx   # vers la plaine
z1 = s * 0
ravin = np.clip(crete(s * .0125 + 3, z1 + 4.4, 401, 2) - .50, 0, 1) * 1.9
g1, _, _ = pans(s / 13 + .5 * fbm(s * .02, z1, 12, 2), 0, 900); g2, _, _ = pans(s / 5.2 + .4 * fbm(s * .05, z1, 13, 2), 0, 910)
hr = PH * (1 + .46 * fbm(s * .011, z1 + 2, 11, 3) + .22 * fbm(s * .042, z1 + 5, 14, 3)) * (1 - .38 * np.minimum(ravin, 1)) + 1.35 * g1 + .55 * g2 + .25 * fbm(s * .3, z1 + 9, 17, 2); hr = np.maximum(gaussian_filter1d(hr, .30 / pas1), 6.).astype(np.float32)
# les marches : un premier étage raide, puis une ou deux terrasses où la terre tient
m1 = np.maximum(8.2, hr * (.55 + .16 * fbm(s * .020, z1 + 3, 601, 2))); m2 = np.maximum(m1 + 3.6, hr * (.80 + .10 * fbm(s * .023, z1 + 7, 603, 2)))
r1 = 4.8 * np.clip(.52 + 1.5 * fbm(s * .016, z1 + 2, 605, 2), 0, 1.15); r2 = 3.6 * np.clip(.45 + 1.6 * fbm(s * .019, z1 + 5, 607, 2), 0, 1.15)
# les rangées suivent le profil : une terrasse en reçoit autant que la paroi, sinon l'image s'y étire
SOUS = 3.; v = (np.arange(HT) + .5) / HT; fy = np.linspace(0, 1, 301); yb = -SOUS + fy[None] * (hr[:, None] + SOUS); den = 1 + sum((r / 1.5)[:, None] * (np.abs(yb - m[:, None]) < .75) for r, m in ((r1, m1), (r2, m2))); cu = np.concatenate([0 * den[:, :1], np.cumsum((den[:, 1:] + den[:, :-1]) / 2, 1)], 1); cu = (cu / cu[:, -1:]).astype(np.float32)
Y = np.stack([np.interp(v, cu[i], yb[i]) for i in range(W)]).astype(np.float32); A = np.broadcast_to(s[:, None], Y.shape).astype(np.float32); B = Y; H1 = hr[:, None]
print('longueur', round(LT), 'm ; un point tous les', round(pas1, 3), 'm ; hauteur', round(float(np.median(hr)), 1), 'de', round(float(hr.min()), 1), 'à', round(float(hr.max()), 1), flush=True)
gv = B + (.45 * (SB - SB.mean()))[:, None] + 2.2 * fbm(A * .011, 0 * B + 6, 360, 2) + .35 * fbm(A * .06, B * .05, 365, 2)   # les bancs penchent doucement
# le plan de la falaise : de grands pans fendus de haut en bas, des ravins, un léger recul
o1, i1, d1 = pans(A / 17 + .30 * fbm(A * .03, 0 * B, 500, 2) + .11 * fbm(A * .05, B * .13, 501, 2), 0, 520); o2, i2, d2 = pans(A / 6.3 + .30 * fbm(A * .09, 0 * B, 505, 2) + .15 * fbm(A * .12, B * .16, 506, 2), 0, 530)
rv = ravin[:, None] * np.clip(.15 + .85 * B / H1, 0, 1)
x = 2.2 * o1 + 3.0 * i1 + .85 * o2 + 1.25 * i2 + 3.4 * fbm(A * .017, B * .01 + 1, 321, 2) - 4.6 * np.minimum(rv, 1.4) - .10 * B - .55 * np.exp(-(d1 * 17 / .28) ** 2) - .28 * np.exp(-(d2 * 6.3 / .16) ** 2)
x = x - r1[:, None] * marche(B - .3 * o2, m1[:, None] - .40, m1[:, None] + .40) - r2[:, None] * marche(B + .3 * o2, m2[:, None] - .40, m2[:, None] + .40)
# les bancs, chacun fendu en blocs qui avancent, reculent et s'inclinent
va = np.clip(.72 + 1.15 * fbm(A * .034, B * .07, 341, 3), .18, 1.35); fis = 0
for th, ab, lj, aj, k in ((3.6, .80, 8.5, .62, 0), (1.35, .40, 3.1, .30, 1), (.46, .13, 1.2, .11, 2)):
    w = gv / th + .22 * fbm(A * .05 / th, B * .1, 700 + 5 * k, 2); i = np.floor(w).astype(np.int64); t = w - i; q = marche(t, 1 - .30 / th / (1 + k * .3), 1)
    def banc(i): o, c, d = pans(A / lj + 53 * sort(i, 0 * i, 40 + k), i, 740 + 10 * k); return (sort(i, 0 * i, 50 + k) * 2 - 1) * ab + aj * o + aj * 1.5 * c - (sort(np.floor(A / lj).astype(np.int64), i, 60 + k) > .93) * aj * 1.6, d * lj
    b0, dj = banc(i); b1, _ = banc(i + 1); f = np.exp(-(dj / (.05 + .05 * th ** .5)) ** 2); g = np.exp(-((1 - t) * th / (.06 + .05 * th ** .5)) ** 2); x = x + va * (b0 + (b1 - b0) * q - .32 * aj * f - .30 * ab * g); fis = np.maximum(fis, np.maximum(f, .7 * g) * (.8, .6, .3)[k] * np.minimum(va, 1))
x = x + .10 * fbm(A * .8, B * .8, 381, 3) + .035 * fbm(A * 3.1, B * 3.1, 385, 2)
bord = np.clip((B - H1 + .9) / .9, 0, 1); x = x - .55 * bord ** 3; x = x + 1.5 * np.exp(-np.clip(B, 0, None) / 1.1) * np.clip(.35 + 1.3 * fbm(A * .33, B * .3, 395, 3), 0, 1.2)
gorge = np.clip((-318 - PZ) / 30, 0, 1) * (PX < -128); x = x * (1 - .35 * gorge)[:, None] - 2 * gorge[:, None]; x = np.where(x > 2.4, 2.4 + 2.2 * np.tanh((x - 2.4) / 2.2), x)
py = ((hr + SOUS) / HT)[:, None]; pas = np.gradient(s)[:, None]; mp, mq = float(np.median(pas)), float(np.median(py)); D = gaussian_filter(x.astype(np.float32), (.10 / mp, .10 / mq)); print('relief', D.min(), D.max(), flush=True)

# --- normales, creux, soleil : tout ce que la maille légère ne peut pas porter ---
P3 = np.stack([PX[:, None] + NX_[:, None] * D, Y + SB[:, None], PZ[:, None] + NZ_[:, None] * D], -1); du = np.gradient(P3, axis=0); dv = np.gradient(P3, axis=1); N = np.cross(dv, du); N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
nn = N[..., 0] * NX_[:, None] + N[..., 2] * NZ_[:, None]; sg = np.sign(np.median(nn)); N *= sg; nn *= sg; nt = N[..., 0] * tx[:, None] + N[..., 2] * tz[:, None]; nu = N[..., 1]; ao = 0
for r, k in ((.25, .40), (.7, .40), (2., .26), (5., .13)): ao = ao + k * np.clip(gaussian_filter(D, (r / mp, r / mq)) - D, 0, None) / r * 1.7
ao = np.exp(-ao * 1.05); ao = ao * (1 - .20 * fis)
St = S[0] * tx + S[2] * tz; Sn = S[0] * NX_ + S[2] * NZ_; vis = np.ones_like(D); I, J = np.meshgrid(np.arange(W), np.arange(HT), indexing='ij')
for k in np.geomspace(.14, 20, 40):
    i2 = I + St[:, None] * k / pas; yk = (Y + S[1] * k + SOUS) / (H1 + SOUS); j2 = np.where(yk > 1, HT + 9, map_coordinates(cu, [i2, np.clip(yk, 0, 1) * 300], order=1, mode='nearest') * HT - .5); o = map_coordinates(D, [i2, j2], order=1, mode='nearest') - (D + Sn[:, None] * k); vis = np.minimum(vis, np.where(j2 > HT - 1, 1, np.clip(1 - (o - .02) / (.10 + .06 * k), 0, 1)))
print('soleil', vis.mean(), 'creux', ao.mean(), flush=True)
b8 = lambda a: np.clip(a * 255 + .5, 0, 255).astype(np.uint8); ix = np.concatenate([np.clip(np.arange(-BD, LG - BD) + c * (LG - 2 * BD), 0, W - 1) for c in range(NL)]).reshape(NL, LG)
if 'apercu' in sys.argv:   # une image rapide de quelques morceaux de paroi, au soleil et à l'ombre
    lum = np.clip((N * S).sum(-1), 0, 1) * vis * (.65 + .35 * ao); g = np.clip((lum * 1.15 + (.24 + .16 * nu) * ao) * .80, 0, 1); g = np.where(nu > .72, g * .55, g); o = []
    for x0, z0 in ((255, -60), (250, 40), (-250, 60), (0, -345)): c = int(np.argmin((PX - x0) ** 2 + (PZ - z0) ** 2)); n_ = int(70 / pas1); a = max(0, min(W - n_, c - n_ // 2)); im = Image.fromarray(b8(g[a:a + n_].T[::-1])); o.append(np.asarray(im.resize((1400, int(20 * hr[a:a + n_].mean() + 60)))))
    Image.fromarray(np.concatenate([np.pad(q, ((0, 8), (0, 0))) for q in o], 0)).save('/tmp/fal/apercu.png'); raise SystemExit
bande = np.concatenate([b8(q[ix[c]]).T for c in range(NL) for q in (nt * .5 + .5, nu * .5 + .5, ao, vis)], 0); Image.fromarray(bande).save(TROIE + '/donnees/falaises.webp', quality=60, method=6); print('image', bande.shape, os.path.getsize(TROIE + '/donnees/falaises.webp') // 1024, 'ko', flush=True)

# --- le pied, la crête et son recul, tous les huitièmes de segment : le jeu y pose son sol et son plateau ---
gc = np.interp(np.arange(0, (n - 1) * 8 + 1) / 8, np.arange(len(C)) / 64, L); ig = np.interp(gc, s, np.arange(W)); lis = lambda a, r: gaussian_filter1d(a, r / mp); au = lambda a: np.interp(ig, np.arange(W), a)
bas = np.where((Y > .3) & (Y < 4), D, -1e9).max(1); bas = lis(np.maximum(bas, lis(bas, 3)), 1.6); haut = -D[:, -1]; k = int(2.4 / mp); recul = lis(maximum_filter1d(haut, 2 * k + 1), 1.4) + .3; crete_ = lis(SB + hr, 3.)
dm = lambda a: json.dumps([int(round(float(q) * 10)) for q in a], separators=(',', ':'))
open(TROIE + '/jeu/parois-pied.js', 'w').write('// Écrit par outils/falaises/sculpter.py, huit mesures par segment du tracé, en décimètres : de combien le pied de la roche avance sur le tracé, de combien la crête recule derrière ce pied, son altitude, et celle du sol au pied.\nexport const AVANCE = ' + dm(au(bas)) + ', RECUL = ' + dm(au(recul + bas)) + ', CRETE = ' + dm(au(crete_)) + ', SOCLE = ' + dm(au(SB)) + ';\n')

# --- la maille : colonnes tous les 1,5 m près du pays, quatre fois plus larges au large ; la roche, puis un rebord que le sol du plateau recouvre ---
lar = 1.5 * (1 + 3 * loin); q = np.r_[0, np.cumsum(1 / ((lar[1:] + lar[:-1]) / 2) * np.diff(sf))]; NC = int(q[-1]) // 2 * 2; sc = np.interp(np.linspace(0, q[-1], NC + 1), q, sf); uc = np.interp(sc, sf, U)
RV = np.linspace(0, 1, 30); CAP = [1.2, 3., 5.2, 11.]; doux = gaussian_filter(D, (.40 / mp, .22 / mq)); NR = len(RV) + len(CAP); ic = np.clip(uc * W - .5, 0, W - 1); en = lambda a: np.interp(ic, np.arange(W), a)
Hc, Sb, X0, Z0, Tx, Tz, Re, Cr = (en(a) for a in (hr, SB, PX, PZ, tx, tz, recul, crete_)); l = np.hypot(Tx, Tz); Tx /= l; Tz /= l; Nx, Nz = -Tz, Tx; large = (np.abs(X0) > 255) | (Z0 < -350) | (Z0 > 350)
V = np.zeros((NC + 1, NR, 3)); UV = np.zeros((NC + 1, NR, 2)); KP = np.zeros((NC + 1, NR))
for j, r in enumerate(RV): d = map_coordinates(doux, [ic, np.full(NC + 1, np.clip(r * HT - .5, 0, HT - 1))], order=1, mode='nearest'); y = np.where(r < 1, map_coordinates(Y, [ic, np.full(NC + 1, np.clip(r * HT - .5, 0, HT - 1))], order=1, mode='nearest'), Hc); y = np.where(r > 0, y, -SOUS); V[:, j] = np.stack([X0 + Nx * d, Sb + y, Z0 + Nz * d], 1); UV[:, j] = np.stack([uc, np.full(NC + 1, r)], 1)
dt = V[:, len(RV) - 1]; dd = -((dt[:, 0] - X0) * Nx + (dt[:, 2] - Z0) * Nz); av = dd.copy(); arbre = cKDTree(C[:, :2]); lisc = lambda a, k: gaussian_filter1d(a, k)
for k, b in enumerate(CAP):
    j = len(RV) + k; o = np.maximum(Re + b * np.where(large, 1.7, 1), dd + .5 + .6 * k) # dans un éperon étroit, le rebord s'arrête au milieu
    for _ in range(26): p = np.stack([X0 - Nx * o, Z0 - Nz * o], 1); mauvais = arbre.query(p)[0] < .84 * o; o = np.where(mauvais, o * .9, o)
    o = np.maximum(lisc(o, 1.5), av + .2); av = o; p = np.stack([X0 - Nx * o, Z0 - Nz * o], 1); y = (Sb + Hc) * (.5, .1, 0, 0)[k] + Cr * (.5, .9, 1, 1)[k] + np.where(large, (.3, .4, .2, -2.5)[k], (.20, .0, -.5, -4.5)[k]) + .8 * fbm(p[:, 0] * .16, p[:, 1] * .16, 501, 3)
    V[:, j] = np.stack([p[:, 0], y, p[:, 1]], 1); UV[:, j] = np.stack([uc, np.full(NC + 1, .999)], 1); KP[:, j] = (.45, .75, 1, 1)[k]
KP[:, len(RV) - 1] = .15
def normales(V):
    a = np.gradient(V, axis=0); b = np.gradient(V, axis=1); n = np.cross(b, a); return n * sg / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9)
NV = normales(V); pos = np.round(V.reshape(-1, 3) * 32).astype(np.int16); uv = np.round(UV.reshape(-1, 2) * 65535).astype(np.uint16); ex = np.concatenate([np.round(NV.reshape(-1, 3) * 127).astype(np.int8), np.round(KP.reshape(-1, 1) * 127).astype(np.int8)], 1); tg = np.repeat(np.round(np.stack([Tx, Tz], 1) * 127).astype(np.int8), NR, 0)
if np.abs(V).max() * 32 > 32767: raise SystemExit('trop grand')
# --- où pousse la végétation : sur les marches ---
g = np.random.default_rng(5); plat = (gaussian_filter(nu, (.6 / mp, .5 / mq)) > .56) & (Y > 5) & (Y < hr[:, None] - 1.2); I2, J2 = np.nonzero(plat); w = np.interp(s[I2], sf, poids) ** 2; ch = g.choice(len(I2), 620, replace=False, p=w / w.sum()); veg = [[round(float(P3[a, b, 0] - NX_[a] * .2), 1), round(float(P3[a, b, 1] - .15), 1), round(float(P3[a, b, 2] - NZ_[a] * .2), 1)] for a, b in zip(I2[ch], J2[ch])]
raw = pos.tobytes() + uv.tobytes() + ex.tobytes() + tg.tobytes(); open(TROIE + '/donnees/falaises.bin', 'wb').write(raw); json.dump({'nc': NC, 'nr': NR, 'nl': NL, 'w': LG, 'b': BD, 'h': HT, 'veg': veg}, open(TROIE + '/donnees/falaises.json', 'w'), separators=(',', ':')); print('maille', NC + 1, 'x', NR, '=', (NC + 1) * NR, 'points', NC * (NR - 1) * 2, 'triangles', len(raw) // 1024, 'ko', flush=True)
