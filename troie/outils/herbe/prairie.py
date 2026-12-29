# Une prairie vue du ciel : chaque brin est posé un par un, par touffes, puis regardé d'en haut.
# Donne les couches 0 (herbe verte) et 1 (herbe sèche) de donnees/sol-couleur.webp et sol-relief.webp.
# python3 prairie.py <dossier donnees>
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom

T, S, Q = 8.0, 2048, 512          # côté du carreau en mètres, points calculés, points gardés
P = S / T


def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


def bruit(rng, f):  # nuage doux qui se raccorde sur les bords
    return gaussian_filter(rng.standard_normal((S // 8, S // 8)), S / 8 * f, mode='wrap')


def peindre(graine, sec, moyenne):
    rng = np.random.default_rng(graine)
    X, Y, Z, C, L = [], [], [], [], []

    def brins(x, y, an, lg, ht, co, la, n=22):
        t = np.linspace(0, 1, n)[None]
        d = lg[:, None] * t; z = ht[:, None] * (1.75 * t - .95 * t * t)
        cu = an[:, None] + (rng.random((len(x), 1)) - .5) * 1.1 * t
        px = x[:, None] + np.cos(cu) * d; py = y[:, None] + np.sin(cu) * d
        for e in (-1, 0, 1):                                   # largeur du brin, plus fine vers la pointe
            w = e * la[:, None] * (1 - .8 * t) * .5
            X.append((px - np.sin(cu) * w).ravel()); Y.append((py + np.cos(cu) * w).ravel()); Z.append((z - abs(e) * .002).ravel())
            C.append(np.repeat(co, n, 0)); L.append((np.broadcast_to(.62 + .62 * t, px.shape) * (1 - .10 * abs(e))).ravel())

    # palettes en valeurs linéaires relatives : jeune, mûre, bleutée, paille
    verts = np.array([[.86, 1.08, .42], [.74, 1.00, .42], [.98, 1.08, .42], [.78, .96, .46], [1.10, 1.04, .46]])
    paille = np.array([[1.10, 1.00, .58], [1.18, 1.04, .56], [1.00, .98, .56], [1.05, .92, .52], [.88, .96, .48]])
    pal = paille if sec else verts
    # le fond : une herbe courte et serrée, qui change doucement de ton
    n = 95000
    x, y = rng.random(n) * T, rng.random(n) * T
    ch = bruit(rng, .055); ch = (ch - ch.mean()) / ch.std(); q = ch[(y / T * S / 8).astype(int) % (S // 8), (x / T * S / 8).astype(int) % (S // 8)]
    co = pal[rng.integers(0, len(pal), n)] * (.78 + .09 * np.clip(q, -1.5, 1.5) + .30 * rng.random(n))[:, None]
    brins(x, y, rng.random(n) * 6.283, .09 + .16 * rng.random(n), .04 + .10 * rng.random(n) + .035 * np.clip(q, -1, 2), co, .012 + .008 * rng.random(n))
    # les touffes : beaucoup de petites, quelques grosses, groupées par familles
    m = 300; r = .11 + .36 * rng.random(m) ** 2.4; fx, fy = rng.random(m) * T, rng.random(m) * T
    for g in range(0, m, 3):                                   # des voisines se serrent
        fx[g + 1:g + 3] = fx[g] + rng.normal(0, .42, len(fx[g + 1:g + 3])); fy[g + 1:g + 3] = fy[g] + rng.normal(0, .42, len(fy[g + 1:g + 3]))
    for i in range(m):
        k = int(60 + 620 * r[i] ** 1.5); pe = rng.random() * 6.283; a = rng.random(k) * 6.283; a = a + .75 * np.sin(pe - a); e = rng.random(k) ** .6 * r[i] * (.30 + .45 * np.abs(np.cos(a - pe * 1.7)))
        t = pal[rng.integers(0, len(pal))] * (.90 + .22 * rng.random())
        if not sec and rng.random() < .09: t = np.array([1.24, 1.08, .52]) * (.86 + .2 * rng.random())
        co = np.clip(t * (1 + .16 * rng.standard_normal((k, 1))) * (1 + .05 * rng.standard_normal((k, 3))), .1, 3)
        brins(fx[i] + np.cos(a) * e, fy[i] + np.sin(a) * e, a + rng.normal(0, .5, k), r[i] * (.35 + .95 * rng.random(k)), r[i] * (.30 + .75 * rng.random(k)), co, .013 + .012 * rng.random(k), 34)
    X, Y, Z, L = (np.concatenate(v) for v in (X, Y, Z, L)); C = np.concatenate(C)
    o = np.argsort(Z, kind='stable'); u = (np.floor(X[o] * P).astype(np.int64) % S) + (np.floor(Y[o] * P).astype(np.int64) % S) * S
    H = np.zeros(S * S); K = np.full((S * S, 3), .50) * np.array([.85, .82, .42])
    H[u] = Z[o]; K[u] = C[o] * L[o][:, None]                    # le plus haut gagne : il est écrit en dernier
    H = H.reshape(S, S); K = K.reshape(S, S, 3)
    # l'ombre au creux des touffes
    oc = np.clip((gaussian_filter(H, P * .07, mode='wrap') - H) / .10, 0, 1) * .42 + np.clip((gaussian_filter(H, P * .22, mode='wrap') - H) / .16, 0, 1) * .16
    K *= (1 - np.clip(oc, 0, .72))[..., None] * (.92 + .55 * np.clip(H, 0, .4))[..., None]
    f = S // Q
    K = K.reshape(Q, f, Q, f, 3).mean((1, 3)); h = H.reshape(Q, f, Q, f).mean((1, 3))
    K *= (lin(np.array(moyenne)) / K.mean((0, 1)))
    d = gaussian_filter(h, 1.3, mode='wrap'); k = Q / T * .5
    dx = (np.roll(d, -1, 1) - np.roll(d, 1, 1)) * k; dy = (np.roll(d, -1, 0) - np.roll(d, 1, 0)) * k
    l = np.sqrt(dx * dx + dy * dy + 1); b = (h - h.min()) / (np.percentile(h, 99.5) - h.min())
    return srgb(K), np.clip(.5 - .5 * dx / l, 0, 1), np.clip(.5 + .5 * dy / l, 0, 1), np.clip(b, 0, 1) ** .8


if __name__ == '__main__':
    D = sys.argv[1]; A = np.asarray(Image.open(D + '/sol-couleur.webp').convert('RGB')).copy(); B = np.asarray(Image.open(D + '/sol-relief.webp').convert('L')).copy()
    for i, sec, moy in ((0, False, (.343, .383, .177)), (1, True, (.539, .469, .256))):
        c, nx, ny, h = peindre(11 + i, sec, moy); s = slice(i * Q, (i + 1) * Q)
        A[s] = np.round(c * 255); 
        for k, v in enumerate((nx, ny, h)): B[s, k * Q:(k + 1) * Q] = np.round(v * 255)
        print(i, 'écart', c.std((0, 1)).round(3), 'pente', nx.std().round(3), 'hauteur', h.mean().round(3))
    Image.fromarray(A).save(D + '/sol-couleur.webp', quality=86, method=6); Image.fromarray(B).save(D + '/sol-relief.webp', quality=80, method=6)
