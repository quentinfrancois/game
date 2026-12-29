# Range les films de sim.py en planches pour le jeu (jeu/volutes.js).
# python planche.py colonne dossier film.npz            -> colonne.webp, colonne-sens.webp   (32 images de 128 x 256, en boucle)
# python planche.py nuage dossier a.npz b.npz c.npz d.npz -> nuage.webp, nuage-sens.webp     (4 nuages de 16 images de 256 x 256)
# image : rouge, vert, bleu = lumière reçue de droite, d'en haut, de gauche ; transparence = matière traversée
# sens  : rouge, vert = chemin parcouru jusqu'à l'image suivante ; bleu = lumière reçue de face
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter
genre, dossier, films = sys.argv[1], sys.argv[2], sys.argv[3:]; CHEMIN = .16  # déplacement le plus long que code la planche, en largeur d'image
doux = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
def grand(a, l, h): return np.asarray(Image.fromarray(a.T[::-1].astype(np.float32)).resize((l, h), Image.BICUBIC if l >= a.shape[0] else Image.LANCZOS))
def boucler(F, n, m):  # la fin se fond dans le début
    G = F[:n].copy()
    for i in range(m):
        w = (i + 1) / (m + 1); a, b = F[n + i], F[i]; ta, tb = a[4] * (1 - w), b[4] * w; t = ta + tb; G[i] = (a * ta + b * tb) / (t + 1e-6); G[i][4] = t
    return G
def egaliser(F):  # la fumée se dilue en montant ; à l'écran elle doit rester une colonne : on rend de la matière au haut, et on coupe où il ne reste rien
    p = gaussian_filter(np.quantile(F[:, 4].max(1), .7, axis=0), F.shape[3] / 40); H = min(F.shape[3], int(np.argmax(p < p.max() * .035) or F.shape[3]) + 4); p = p[:H]; y = np.linspace(0, 1, H); F = F[..., :H].copy(); F[:, 4] *= np.minimum((1 - .62 * y) / p, 16 / p.max()); F[:, 6] *= CH_ / H; print('hauteur gardée', H, 'sur', CH_); return F
def etendre(L, A):  # la lumière déborde un peu de la matière : aucun liseré
    P = L * A; S = L.copy() * 0 + (P.sum() / (A.sum() + 1e-6)); 
    for s in (24, 10, 4, 1.5): p, a = gaussian_filter(P, s), gaussian_filter(A, s); k = np.clip(a * 30, 0, 1); S = S * (1 - k) + p / (a + 1e-6) * k
    k = np.clip(A * 12, 0, 1); return S * (1 - k) + L * k
if genre == 'colonne': CL, CH, COL, LIG = 128, 256, 8, 4; S = np.load(films[0]); CH_ = S['film'].shape[3]; S = [egaliser(boucler(S['film'], 32, int(S['fondu'])))]
else: CL, CH, COL, LIG = 256, 256, 8, 8; S = [np.load(f)['film'] for f in films]
q = 8; P = np.zeros((CH * LIG, CL * COL, 4), np.uint8); M = np.zeros((CH // q * LIG, CL // q * COL, 3), np.uint8) + 128; k = 0
for F in S:
    c = np.quantile(F[:, 4].max((1, 2)), .8) if genre == 'colonne' else F[:, 4].max(); force = (3.4 if genre == 'colonne' else 2.6) / c
    for I in F:
        l, h = I.shape[1:]; x = np.abs(np.linspace(-1, 1, l))[:, None]; y = np.linspace(0, 1, h)[None]; m = doux((1 - x) / .16) * doux((1 - y) / .30) if genre == 'colonne' else doux((1 - x) / .36) * doux((1 - y) / .18) * doux(y / .14)
        t = I[4] * m * force; t = np.maximum(t - .02, 0); A = 1 - np.exp(-t); o = [grand(etendre(I[i], A), CL, CH) for i in (0, 2, 1)] + [grand(A, CL, CH)]; X, Y = k % COL * CL, k // COL * CH
        P[Y:Y + CH, X:X + CL] = (np.clip(np.stack(o, 2), 0, 1) ** ([1, 1, 1, .5]) * 255 + .5).astype(np.uint8)  # la matière est gardée en racine : les bords légers restent fins
        v = [np.clip(etendre(I[i], A) / CHEMIN * .5 * (2 if i == 6 and genre == 'colonne' else 1) + .5, 0, 1) for i in (5, 6)] + [np.clip(etendre(I[3], A), 0, 1)]
        M[Y // q:Y // q + CH // q, X // q:X // q + CL // q] = (np.stack([grand(gaussian_filter(e, l / 90), CL // q, CH // q) for e in v], 2).clip(0, 1) * 255 + .5).astype(np.uint8); k += 1
    print(films, 'chemin max', float(np.abs(F[:, 5:7]).max()), 'images', len(F))
Image.fromarray(P).save(f'{dossier}/{genre}.webp', quality=82, alpha_quality=82, method=6, exact=True); Image.fromarray(M).save(f'{dossier}/{genre}-sens.webp', lossless=True, method=6)
