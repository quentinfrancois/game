# Les hautes montagnes derrière les falaises : crêtes, puis érosion par l'eau. python3 monts.py → donnees/monts.webp (hauteur) et monts-relief.webp (pentes, creux)
import numpy as np, os
from numba import njit
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__)); TROIE = os.path.normpath(ICI + '/../..'); N, ETENDUE = 1024, 2600.
def bruit(u, v, s):
    r = np.random.default_rng(s).random((128, 128)).astype(np.float32); return map_coordinates(r, [np.mod(u, 128).ravel(), np.mod(v, 128).ravel()], order=3, mode='grid-wrap').reshape(u.shape) * 2 - 1
def fbm(u, v, s, o=5, g=.5):
    a = 1; t = 0; n = 0
    for i in range(o): t = t + a * bruit(u, v, s + i); n += a; a *= g; u, v = u * 1.63 - v * 1.2 + 7.1, u * 1.2 + v * 1.63 + 3.7
    return t / n
def cretes(u, v, s, o=6):   # chaque crête porte les plus petites
    t = 0; a = 1; p = 1; n = 0
    for i in range(o): r = np.clip(1 - np.abs(bruit(u, v, s + i)), 0, 1) ** 2.2; t = t + a * r * p; n += a; p = np.clip(r * 1.35, 0, 1); a *= .52; u, v = u * 1.67 - v * 1.17 + 5.3, u * 1.17 + v * 1.67 + 1.9
    return t / n
doux = lambda t, a, b: (lambda q: q * q * (3 - 2 * q))(np.clip((t - a) / (b - a), 0, 1))
c = ((np.arange(N) + .5) / N - .5) * ETENDUE; X, Z = np.meshgrid(c, c); w = 55 * fbm(X / 330, Z / 330, 3, 3); w2 = 55 * fbm(X / 330 + 9, Z / 330 + 4, 5, 3)
h = cretes((X + w) / 430 + 3.2, (Z + w2) / 430 + 8.1, 21)
# le pays est une grande cuvette : l'Ida au nord, deux chaînes de côté, la mer au sud
# les cimes se tiennent loin, pour que le ciel reste ouvert au-dessus des falaises et que les crêtes s'étagent dans la brume
R = np.hypot(X * 1.05, (Z + 20) * .95); cuv = doux(R, 400, 1100); nord = doux(-Z, 60, 700); sud = doux(Z, 60, 420)
H = 34 + 70 * doux(R, 290, 620) + cuv * (70 + 15 * nord) + h * (46 + cuv * (310 + 60 * nord)); H = H * (1 - .80 * sud) + 30 * sud
for x0, z0, r0, a0 in ((-120, -1040, 230, 230), (470, -1000, 200, 120), (-640, -820, 220, 190), (980, -330, 230, 210), (-1000, -240, 230, 200)): d = np.hypot(X - x0 + w * .8, Z - z0 + w2 * .8) / r0; H += a0 * np.exp(-d * d * 1.5) * (.55 + .9 * h)
H = np.where(H > 120, 120 + (H - 120) * .80, H); H = np.where(H > 240, 240 + (H - 240) * .72, H).astype(np.float32); pas = ETENDUE / N
@njit(cache=True)
def eroder(H, n, graine, pas):
    np.random.seed(graine); N = H.shape[0]
    for _ in range(n):
        x = np.random.random() * (N - 3) + 1; y = np.random.random() * (N - 3) + 1; dx = dy = 0.; v = 1.; eau = 1.; sed = 0.
        for _ in range(70):
            i = int(x); j = int(y); u = x - i; w = y - j; a, b, c, d = H[j, i], H[j, i + 1], H[j + 1, i], H[j + 1, i + 1]; gx = (b - a) * (1 - w) + (d - c) * w; gy = (c - a) * (1 - u) + (d - b) * u; h0 = a * (1 - u) * (1 - w) + b * u * (1 - w) + c * (1 - u) * w + d * u * w
            dx = dx * .10 - gx * .90; dy = dy * .10 - gy * .90; l = (dx * dx + dy * dy) ** .5
            if l < 1e-6: break
            dx /= l; dy /= l; x2 = x + dx; y2 = y + dy
            if x2 < 1 or y2 < 1 or x2 > N - 3 or y2 > N - 3: break
            p = int(x2); q = int(y2); u2 = x2 - p; w2 = y2 - q; h1 = H[q, p] * (1 - u2) * (1 - w2) + H[q, p + 1] * u2 * (1 - w2) + H[q + 1, p] * (1 - u2) * w2 + H[q + 1, p + 1] * u2 * w2; dh = h1 - h0; cap = max(-dh, .02) * v * eau * 2.6
            if sed > cap or dh > 0: m = min(dh, sed) if dh > 0 else (sed - cap) * .25; sed -= m; H[j, i] += m * (1 - u) * (1 - w); H[j, i + 1] += m * u * (1 - w); H[j + 1, i] += m * (1 - u) * w; H[j + 1, i + 1] += m * u * w
            else:
                m = min((cap - sed) * .32, -dh); sed += m; H[j, i] -= m * (1 - u) * (1 - w); H[j, i + 1] -= m * u * (1 - w); H[j + 1, i] -= m * (1 - u) * w; H[j + 1, i + 1] -= m * u * w
            v = min(6., (max(0., v * v - dh * .6)) ** .5); eau *= .985; x = x2; y = y2
            if v < .02: break
G = H.copy(); eroder(G, 420000, 7, pas); H = .45 * G + .55 * gaussian_filter(G, 1.3); print('hauteurs', H.min(), H.max(), flush=True)
gx = np.gradient(H, pas, axis=1); gz = np.gradient(H, pas, axis=0); l = np.sqrt(gx * gx + gz * gz + 1); ao = np.exp(-sum(k * np.clip(gaussian_filter(H, r / pas) - H, 0, None) / r for r, k in ((9, 1.1), (28, 1.), (80, .8))) * 1.5)
b8 = lambda a: np.clip(a * 255 + .5, 0, 255).astype(np.uint8); Image.fromarray(np.concatenate([b8(-gx / l * .5 + .5), b8(-gz / l * .5 + .5), b8(ao)], 0)).save(TROIE + '/donnees/monts-relief.webp', quality=62, method=6)
B = H.reshape(N // 2, 2, N // 2, 2).mean((1, 3)); q = np.round(np.clip((B + 20) / 900, 0, 1) * 4095).astype(int); Image.fromarray(np.stack([q >> 4, (q & 15) << 4, q * 0], -1).astype(np.uint8)).save(TROIE + '/donnees/monts.webp', lossless=True, method=6)
for f in ('monts', 'monts-relief'): print(f, os.path.getsize(f'{TROIE}/donnees/{f}.webp') // 1024, 'ko')
s = np.array([-.78, .53, -.4]); s /= np.linalg.norm(s); L = np.clip((-gx * s[0] + s[1] - gz * s[2]) / l, 0, 1); Image.fromarray(b8((.2 + .8 * L) * ao)).save('/tmp/fal/monts.png')
