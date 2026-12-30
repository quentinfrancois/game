# Range les films de brasier.py en planches pour le jeu (jeu/flammes.js) : python planche.py flamme|nappe dossier film.npz
#   feu-<nom>.webp      : 64 images en boucle ; gris = éclat (en racine), transparence = chaleur de ce qui brille
#   feu-<nom>-sens.webp : rouge, vert = chemin parcouru jusqu'à l'image suivante ; bleu = suie froide, qui cache
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter
nom, dossier, film = sys.argv[1:4]; CL, CH, COL = (192, 384, 8) if nom == 'flamme' else (320, 240, 8); q = 8; CHEMIN = .12
doux = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
S = np.load(film); F, n = S['film'], int(S['nf']); m = int(S['fondu']); G = F[:n].copy()
for i in range(min(m, len(F) - n)):  # la fin se fond dans le début
    w = doux((i + 1) / (m + 1)); a, b = F[n + i], F[i]; G[i][0] = a[0] * (1 - w) + b[0] * w; ea, eb = a[0] * (1 - w) + 1e-7, b[0] * w + 1e-7; G[i][1] = (a[1] * ea + b[1] * eb) / (ea + eb); G[i][2] = a[2] * (1 - w) + b[2] * w; ka, kb = a[2] * (1 - w) + 1e-6, b[2] * w + 1e-6; G[i][3:] = (a[3:] * ka + b[3:] * kb) / (ka + kb)
# le cadre : on garde ce qui brille, centré sur le foyer
L0, H0 = G.shape[2:]; c = np.quantile(G[:, 0], .996); px = (G[:, 0].max(2) > c * .03).mean(0); X = np.arange(L0); r = max(abs(X[px > .04] - L0 / 2).max() + 2, 8); r = min(L0 // 2, int(r * 1.08)); py = (G[:, 0].max(1) > c * .03).mean(0); H = min(H0, int(np.arange(H0)[py > .05].max() * 1.06) + 2); x0 = L0 // 2 - r; G = G[:, :, x0:x0 + 2 * r, :H]; G[:, 3] *= L0 / (2 * r); G[:, 4] *= H0 / H
print('cadre', 2 * r, 'x', H, 'sur', L0, 'x', H0, 'rapport', round(H / (2 * r), 3), 'chemin max', np.abs(G[:, 3:]).max((0, 2, 3)))
def grand(a, l, h): return np.asarray(Image.fromarray(a.T[::-1].astype(np.float32)).resize((l, h), Image.BICUBIC if l >= a.shape[0] else Image.LANCZOS))
def etendre(L, A):  # la valeur déborde un peu de la matière : aucun liseré
    P = L * A; S = np.full_like(L, P.sum() / (A.sum() + 1e-6))
    for s in (24, 10, 4, 1.5): p, a = gaussian_filter(P, s), gaussian_filter(A, s); k = np.clip(a * 30, 0, 1); S = S * (1 - k) + p / (a + 1e-6) * k
    k = np.clip(A * 12, 0, 1); return S * (1 - k) + L * k
N = len(G); LIG = (N + COL - 1) // COL; P = np.zeros((CH * LIG, CL * COL, 4), np.uint8); M = np.zeros((CH // q * LIG, CL // q * COL, 3), np.uint8); M[..., :2] = 128
l, h = G.shape[2:]; x = np.abs(np.linspace(-1, 1, l))[:, None]; y = np.linspace(0, 1, h)[None]; bord = doux((1 - x) / .10) * doux((1 - y) / .16)
for k, I in enumerate(G):
    e = np.clip(I[0] / c, 0, 1) * bord; o = 1 - np.exp(-I[2] * .9 * bord); u, v = k % COL * CL, k // COL * CH; T = grand(etendre(I[1], np.clip(e * 3, 0, 1)), CL, CH)
    P[v:v + CH, u:u + CL, :3] = (np.clip(grand(e, CL, CH), 0, 1)[..., None] ** .5 * 255 + .5).astype(np.uint8); P[v:v + CH, u:u + CL, 3] = (np.clip(T, .02, 1) * 255 + .5).astype(np.uint8)
    d = [np.clip(etendre(I[i], np.clip(o * 2, 0, 1)) / CHEMIN * .5 + .502, 0, 1) for i in (3, 4)] + [o]; M[v // q:(v + CH) // q, u // q:(u + CL) // q] = (np.stack([grand(gaussian_filter(a, l / 70), CL // q, CH // q) for a in d], 2).clip(0, 1) * 255 + .5).astype(np.uint8)
Image.fromarray(P).save(f'{dossier}/feu-{nom}.webp', quality=80, alpha_quality=70, method=6, exact=True); Image.fromarray(M).save(f'{dossier}/feu-{nom}-sens.webp', lossless=True, method=6)
import os; print(P.shape, [os.path.getsize(f'{dossier}/feu-{nom}{s}.webp') for s in ('', '-sens')])
