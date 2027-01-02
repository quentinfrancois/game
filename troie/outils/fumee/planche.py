# Range les films de sim.py en planches pour le jeu (jeu/volutes.js).
# python planche.py colonne dossier film.npz            -> colonne.webp, colonne-sens.webp   (32 images de 128 x 256, en boucle)
# python planche.py nuage dossier a.npz b.npz c.npz d.npz -> nuage.webp, nuage-sens.webp     (4 nuages de 16 images de 256 x 256)
# python planche.py embrun dossier gerbe.npz gerbe.npz rouleau.npz rouleau.npz -> embrun.webp, embrun-sens.webp (4 écumes de 16 images de 192 x 192)
# (planche.py feu : l’ancien feu. Celui du jeu vient maintenant de outils/feu)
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
if genre == 'feu':
    CL, CH, q, n = 144, 208, 8, 64; P = np.zeros((CH * 16, CL * 8, 3), np.uint8); M = np.zeros((CH // q * 16, CL // q * 8, 3), np.uint8) + 128
    for s, f in enumerate(films):
        F = np.load(f)['film']; c = np.quantile(F[:, 0], .995); H = int(F.shape[3] * (.97 if s else .90)); L = F.shape[2]; F = F[..., :H].copy(); F[:, 3] *= np.load(f)['film'].shape[3] / H; m = F.shape[0] - n; G = F[:n].copy()
        for i in range(m):  # la fin se fond dans le début
            w = (i + 1) / (m + 1); a, b = F[n + i], F[i]; ea, eb = a[0] * (1 - w), b[0] * w; e = ea + eb; G[i] = (a * ea + b * eb) / (e + 1e-6); G[i][0] = e
        for k, I in enumerate(G):
            x = np.abs(np.linspace(-1, 1, L))[:, None]; y = np.linspace(0, 1, H)[None]; A = 1 - np.exp(-I[0] * 1.9 / c * doux((1 - x) / .16) * doux((1 - y) / .22)); X, Y = k % 8 * CL, (k // 8 + s * 8) * CH
            P[Y:Y + CH, X:X + CL, 0] = (np.clip(grand(A, CL, CH), 0, 1) ** .5 * 255 + .5).astype(np.uint8); P[Y:Y + CH, X:X + CL, 1] = (np.clip(grand(etendre(I[1], A), CL, CH), 0, 1) * 255 + .5).astype(np.uint8)
            v = [np.clip(etendre(I[i], A) / CHEMIN * .5 + .5, 0, 1) for i in (2, 3)]; M[Y // q:(Y + CH) // q, X // q:(X + CL) // q, :2] = (np.stack([grand(gaussian_filter(e, L / 70), CL // q, CH // q) for e in v], 2).clip(0, 1) * 255 + .5).astype(np.uint8)
        print(f, F.shape, 'chemin max', float(np.abs(F[:, 2:]).max()), 'haut', [round(float(v), 2) for v in np.quantile(G[:, 0].max(1), .9, axis=0)[::H // 12]])
    Image.fromarray(P).save(f'{dossier}/feu.webp', quality=84, method=6); Image.fromarray(M).save(f'{dossier}/feu-sens.webp', lossless=True, method=6); sys.exit()
if genre == 'colonne': CL, CH, COL, LIG = 128, 256, 8, 4; S = np.load(films[0]); CH_ = S['film'].shape[3]; S = [egaliser(boucler(S['film'], 32, int(S['fondu'])))]
else: CL, CH, COL, LIG = (192, 192, 8, 8) if genre == 'embrun' else (256, 256, 8, 8); S = [np.load(f)['film'] for f in films]
q = 8; P = np.zeros((CH * LIG, CL * COL, 4), np.uint8); M = np.zeros((CH // q * LIG, CL // q * COL, 3), np.uint8) + 128; k = 0
for F in S:
    c = np.quantile(F[:, 4].max((1, 2)), .8) if genre == 'colonne' else F[:, 4].max(); force = (3.4 if genre == 'colonne' else 2.6) / c
    if genre == 'embrun': force = 4.2 / np.quantile(F[4:9, 4].max((1, 2)), .5)  # l'eau battue est opaque : elle ne se troue qu'en retombant
    for I in F:
        l, h = I.shape[1:]; x = np.abs(np.linspace(-1, 1, l))[:, None]; y = np.linspace(0, 1, h)[None]; m = doux((1 - x) / .16) * doux((1 - y) / .30) if genre == 'colonne' else doux((1 - x) / .36) * doux((1 - y) / .18) * doux(y / .14)
        if genre == 'embrun': m = doux((1 - x) / .16) * doux((1 - y) / .12) * doux(y / .06)
        t = I[4] * m * force; t = np.maximum(t - .02, 0); A = 1 - np.exp(-t); o = [grand(etendre(I[i], A), CL, CH) for i in (0, 2, 1)] + [grand(A, CL, CH)]; X, Y = k % COL * CL, k // COL * CH
        P[Y:Y + CH, X:X + CL] = (np.clip(np.stack(o, 2), 0, 1) ** ([1, 1, 1, .5]) * 255 + .5).astype(np.uint8)  # la matière est gardée en racine : les bords légers restent fins
        v = [np.clip(etendre(I[i], A) / CHEMIN * .5 * (2 if i == 6 and genre == 'colonne' else 1) + .5, 0, 1) for i in (5, 6)] + [np.clip(etendre(I[3], A), 0, 1)]
        M[Y // q:Y // q + CH // q, X // q:X // q + CL // q] = (np.stack([grand(gaussian_filter(e, l / 90), CL // q, CH // q) for e in v], 2).clip(0, 1) * 255 + .5).astype(np.uint8); k += 1
    print(films, 'chemin max', float(np.abs(F[:, 5:7]).max()), 'images', len(F))
Image.fromarray(P).save(f'{dossier}/{genre}.webp', quality=82, alpha_quality=82, method=6, exact=True); Image.fromarray(M).save(f'{dossier}/{genre}-sens.webp', lossless=True, method=6)
