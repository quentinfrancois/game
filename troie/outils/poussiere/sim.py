# une bouffée de poussière simulée en volume : soulevée d'un coup, elle roule sur elle-même, s'étale au ras du sol puis se déchire.
# python sim.py graine sortie.npy : seize images vues d'un peu haut, avec la lumière reçue de droite, du haut et de gauche, et la matière
import numpy as np, sys, time
from scipy.fft import dctn, idctn
from scipy.ndimage import map_coordinates, gaussian_filter, zoom
graine, sortie = int(sys.argv[1]), sys.argv[2]; rng = np.random.default_rng(graine); X, Y, Z = 104, 64, 88; NF = 16; f32 = np.float32
D = np.zeros((X, Y, Z), f32); T = D.copy(); U = np.zeros((3, X, Y, Z), f32); G = np.stack(np.meshgrid(np.arange(X), np.arange(Y), np.arange(Z), indexing='ij')).astype(f32)
k = [2 - 2 * np.cos(np.pi * np.arange(n) / n) for n in (X, Y, Z)]; K = k[0][:, None, None] + k[1][None, :, None] + k[2][None, None, :]; K[0, 0, 0] = 1
adv = lambda a, P: map_coordinates(a, P, order=1, mode='constant', prefilter=False)
grad = lambda p: np.stack(np.gradient(p))
def bruit(n, o, e=.55):
    s = np.zeros((X, Y, Z), f32); a = 1
    for j in range(o): m = n * 2 ** j; q = (m + 1, max(2, m * Y // X + 1), max(2, m * Z // X + 1)); s += a * zoom(rng.normal(0, 1, q), (X / q[0], Y / q[1], Z / q[2]), order=1)[:X, :Y, :Z].astype(f32); a *= e
    return s / s.std()
cx, cz = X / 2, Z / 2; dx, dy, dz = G[0] - cx, G[1], G[2] - cz
# quatre à six coups de sabot décalés : autant de petites gerbes qui se mêlent
J = [(cx + rng.normal(0, 9), cz + rng.normal(0, 7), int(rng.integers(0, 9)), rng.uniform(.7, 1.15)) for _ in range(int(rng.integers(4, 7)))]
def tourner(a, w):  # le volume vu d'un peu haut
    c, s = np.cos(w), np.sin(w); n = 112; u, v, p = np.meshgrid((np.arange(n) - n / 2 + .5), (np.arange(n) - n / 2 + .5), np.arange(-60, 60, 1.25), indexing='ij'); y0 = 17; return map_coordinates(a, [u + cx, v * c + p * s + y0, -v * s + p * c + cz], order=1, mode='constant', prefilter=False).astype(f32)
DUR = 116; quand = np.round(8 + (DUR - 9) * (np.arange(NF) / (NF - 1)) ** 1.25).astype(int); img = []; t0 = time.time()
for n in range(DUR):
    for (x, z, t, f) in J:
        if t <= n < t + 7:
            e = np.exp(-(((G[0] - x) / 7.) ** 2 + ((G[1] - 3) / 4.) ** 2 + ((G[2] - z) / 7.) ** 2)); D += .34 * f * e * np.clip(1 + .8 * bruit(9, 3), 0, 3); h = np.hypot(G[0] - x, G[2] - z) + 2
            U[0] += f * e * .85 * (G[0] - x) / h; U[2] += f * e * .85 * (G[2] - z) / h; U[1] += f * e * .62
    m = D > .01; a = .16 * np.exp(-n / 34) + .030
    if n % 2 == 0:
        for i in range(3): U[i] += a * bruit(11, 3) * np.clip(D * 2, 0, 1)
    U[1] += .0045 * np.clip(D, 0, 1.4); U[1] -= .0025 * (dy > 30)
    w = np.stack([np.gradient(U[2], axis=1) - np.gradient(U[1], axis=2), np.gradient(U[0], axis=2) - np.gradient(U[2], axis=0), np.gradient(U[1], axis=0) - np.gradient(U[0], axis=1)])
    l = np.sqrt((w ** 2).sum(0)); g = grad(l); g /= np.sqrt((g ** 2).sum(0)) + 1e-4; U += .22 * np.stack([g[1] * w[2] - g[2] * w[1], g[2] * w[0] - g[0] * w[2], g[0] * w[1] - g[1] * w[0]])
    d = np.gradient(U[0], axis=0) + np.gradient(U[1], axis=1) + np.gradient(U[2], axis=2) - .010 * np.clip(D, 0, 1) * np.exp(-n / 40)
    p = idctn(dctn(d, type=2, workers=1) / -K, type=2, workers=1); U -= grad(p).astype(f32); U[1, :, 0] = np.maximum(U[1, :, 0], 0); U *= .978; U = np.clip(U, -3, 3).astype(f32)
    P = G - U; D = np.maximum(0, adv(D, P) * .994 - .0009); U = np.stack([adv(U[i], P) for i in range(3)])
    if n in quand:
        V = tourner(D, .62); s = .085; o = s * V; cum = lambda A, ax, sens: (np.flip(np.cumsum(np.flip(A, ax), ax), ax) if sens else np.cumsum(A, ax)) - A * .5
        lum = lambda q: .72 * np.exp(-1.0 * q) + .28 * np.exp(-.22 * q); LR, LL, LT = lum(cum(o, 0, 1)), lum(cum(o, 0, 0)), lum(cum(o, 1, 1))
        # l'œil est du côté des p négatifs quand on regarde de haut : on remonte vers lui
        tr = np.exp(-cum(o, 2, 1)); q = (1 - np.exp(-o)) * tr; A = q.sum(2); img.append(np.stack([(q * L).sum(2) for L in (LR, LT, LL)] + [A]).astype(f32))
    if n % 30 == 0: print(graine, n, round(time.time() - t0), float(D.max()), float(D.sum()), float(np.abs(U).max()), flush=True)
np.save(sortie, np.array(img)); print('fini', time.time() - t0, len(img), [round(float(i[3].max()), 2) for i in img])
