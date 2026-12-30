# La fumée du jeu : de vrais gaz calculés en volume, puis filmés.
# python sim.py colonne|nuage|flamme|nappe graine echelle sortie.npz
#   colonne : la fumée d'une cheminée, qui monte sans fin (le film boucle)
#   nuage   : la poussière soulevée d'un coup, qui roule au ras du sol, s'étale et se dissipe
#   flamme, nappe : l’ancien feu, étroit ou large. Celui du jeu vient maintenant de outils/feu
# chaque image garde la lumière reçue de droite, de gauche, d'en haut et de face, la matière traversée, et le mouvement jusqu'à l'image suivante
import numpy as np, sys, time
from numba import njit, prange, set_num_threads
from scipy.fft import dct, idct, dst, idst
from scipy.ndimage import zoom, map_coordinates, gaussian_filter
genre, graine, E, sortie = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]; COEURS = int(sys.argv[5]) if len(sys.argv) > 5 else 4; set_num_threads(COEURS)
AGITE, FIN = [float(v) for v in (sys.argv[6].split(',') if len(sys.argv) > 6 else ('.03', '1') if genre == 'colonne' else ('.05', '1') if genre in ('flamme', 'nappe') else ('.22', '.6'))]; rng = np.random.default_rng(graine); f32 = np.float32
if genre == 'colonne': X, Y, Z, NF, PAS, CHAUFFE, FONDU = int(104 * E), int(208 * E), int(104 * E), 32, max(1, round(5 * E)), int(330 * E), 10
elif genre == 'flamme': X, Y, Z, NF, PAS, CHAUFFE, FONDU = int(84 * E), int(150 * E), int(66 * E), 64, max(1, round(2.2 * E)), int(110 * E), 10
elif genre == 'nappe': X, Y, Z, NF, PAS, CHAUFFE, FONDU = int(156 * E), int(140 * E), int(62 * E), 64, max(1, round(2.2 * E)), int(110 * E), 10
else: X, Y, Z, NF, PAS, CHAUFFE, FONDU = int(144 * E), int(72 * E), int(144 * E), 16, 0, 0, 0

@njit(inline='always', fastmath=True)
def tri(a, x, y, z):
    nx, ny, nz = a.shape; x = min(max(x, 0.), nx - 1.001); y = min(max(y, 0.), ny - 1.001); z = min(max(z, 0.), nz - 1.001); i, j, k = int(x), int(y), int(z); u, v, w = x - i, y - j, z - k
    return (1 - u) * ((1 - v) * ((1 - w) * a[i, j, k] + w * a[i, j, k + 1]) + v * ((1 - w) * a[i, j + 1, k] + w * a[i, j + 1, k + 1])) + u * ((1 - v) * ((1 - w) * a[i + 1, j, k] + w * a[i + 1, j, k + 1]) + v * ((1 - w) * a[i + 1, j + 1, k] + w * a[i + 1, j + 1, k + 1]))
@njit(inline='always', fastmath=True)
def bornes(a, x, y, z):
    nx, ny, nz = a.shape; i, j, k = int(min(max(x, 0.), nx - 1.001)), int(min(max(y, 0.), ny - 1.001)), int(min(max(z, 0.), nz - 1.001)); lo = hi = a[i, j, k]
    for p in range(2):
        for q in range(2):
            for r in range(2): e = a[i + p, j + q, k + r]; lo = min(lo, e); hi = max(hi, e)
    return lo, hi
# U sur les faces ; o : décalage de la grille transportée, en demi-cases
@njit(inline='always', fastmath=True)
def vit(U, V, W, x, y, z): return tri(U, x, y - .5, z - .5), tri(V, x - .5, y, z - .5), tri(W, x - .5, y - .5, z)
@njit(parallel=True, fastmath=True)
def pas(a, U, V, W, ox, oy, oz, dt, s):
    nx, ny, nz = a.shape
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz):
                x, y, z = i + ox, j + oy, k + oz; u, v, w = vit(U, V, W, x, y, z); u, v, w = vit(U, V, W, x - .5 * dt * u, y - .5 * dt * v, z - .5 * dt * w); s[i, j, k] = tri(a, x - dt * u - ox, y - dt * v - oy, z - dt * w - oz)
@njit(parallel=True, fastmath=True)
def corrige(a, a1, a2, U, V, W, ox, oy, oz, dt, s, f):
    nx, ny, nz = a.shape
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz):
                x, y, z = i + ox, j + oy, k + oz; u, v, w = vit(U, V, W, x, y, z); u, v, w = vit(U, V, W, x - .5 * dt * u, y - .5 * dt * v, z - .5 * dt * w); lo, hi = bornes(a, x - dt * u - ox, y - dt * v - oy, z - dt * w - oz); s[i, j, k] = min(max(a1[i, j, k] + .5 * f * (a[i, j, k] - a2[i, j, k]), lo), hi)
def porter(a, U, V, W, o, f=1.):
    a1 = np.empty_like(a); a2 = np.empty_like(a); s = np.empty_like(a); pas(a, U, V, W, *o, f32(1), a1); pas(a1, U, V, W, *o, f32(-1), a2); corrige(a, a1, a2, U, V, W, *o, f32(1), s, f32(f)); return s
@njit(parallel=True, fastmath=True)
def diverge(U, V, W, d):
    nx, ny, nz = d.shape
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz): d[i, j, k] = U[i + 1, j, k] - U[i, j, k] + V[i, j + 1, k] - V[i, j, k] + W[i, j, k + 1] - W[i, j, k]
@njit(parallel=True, fastmath=True)
def redresse(U, V, W, p):  # bords ouverts partout (pression nulle), sauf le sol
    nx, ny, nz = p.shape
    for i in prange(nx + 1):
        for j in range(ny):
            for k in range(nz): U[i, j, k] -= (p[i, j, k] if i < nx else -p[nx - 1, j, k]) - (p[i - 1, j, k] if i else -p[0, j, k])
    for i in prange(nx):
        for j in range(ny + 1):
            for k in range(nz): V[i, j, k] = 0 if j == 0 else V[i, j, k] - ((p[i, j, k] if j < ny else -p[i, ny - 1, k]) - p[i, j - 1, k])
        for j in range(ny):
            for k in range(nz + 1): W[i, j, k] -= (p[i, j, k] if k < nz else -p[i, j, nz - 1]) - (p[i, j, k - 1] if k else -p[i, j, 0])
kx, ky, kz = [(2 - 2 * np.cos(np.pi * (np.arange(n) + d) / n)).astype(f32) for n, d in ((X, 1), (Y, .5), (Z, 1))]; K = kx[:, None, None] + ky[None, :, None] + kz[None, None, :]; T_ = dict(overwrite_x=True, workers=COEURS)
def projeter(U, V, W, source=None):
    d = np.empty((X, Y, Z), f32); diverge(U, V, W, d)
    if source is not None: d -= source
    d = dst(d, 2, axis=0, **T_); d = dst(d, 2, axis=2, **T_); d = dct(d, 4, axis=1, **T_); d /= -K; d = idct(d, 4, axis=1, **T_); d = idst(d, 2, axis=2, **T_); d = idst(d, 2, axis=0, **T_); redresse(U, V, W, d)
def bruit(forme, n, o, e=.55):
    s = np.zeros(forme, f32); a = 1; M = max(forme)
    for _ in range(o): q = [max(2, int(np.ceil(m / M * n)) + 1) for m in forme]; s += a * zoom(rng.normal(0, 1, q).astype(f32), [m / k for m, k in zip(forme, q)], order=1)[:forme[0], :forme[1], :forme[2]]; a *= e; n *= 2
    return s / s.std()
U = np.zeros((X + 1, Y, Z), f32); V = np.zeros((X, Y + 1, Z), f32); W = np.zeros((X, Y, Z + 1), f32); D = np.zeros((X, Y, Z), f32); T = D.copy(); gx, gy, gz = np.meshgrid(np.arange(X) + .5, np.arange(Y) + .5, np.arange(Z) + .5, indexing='ij', sparse=True)
CEN, FU, FV, FW = (f32(.5),) * 3, (f32(0), f32(.5), f32(.5)), (f32(.5), f32(0), f32(.5)), (f32(.5), f32(.5), f32(0)); cx, cz = X / 2, Z / 2
def cum(A, ax, sens): return (np.flip(np.cumsum(np.flip(A, ax), ax), ax) if sens else np.cumsum(A, ax)) - A * .5
lum = lambda q: .62 * np.exp(-q) + .26 * np.exp(-.32 * q) + .12 * np.exp(-.10 * q)  # la lumière rebondit dans la fumée : elle s'y perd moins vite qu'en ligne droite
def filmer(D, vx, vy, s):  # l'œil regarde selon z ; rend droite, gauche, haut, face, matière, mouvement x et y
    o = s * D; tr = np.exp(-cum(o, 2, 1)); q = (1 - np.exp(-o)) * tr; A = q.sum(2) + 1e-6
    return np.stack([(q * L).sum(2) / A for L in (lum(cum(o, 0, 1)), lum(cum(o, 0, 0)), lum(cum(o, 1, 1)), lum(cum(o, 2, 1)))] + [o.sum(2), (q * vx).sum(2) / A, (q * vy).sum(2) / A]).astype(f32)
def incline(A, w, n, y0):  # le nuage vu d'un peu haut
    c, s = np.cos(w), np.sin(w); m = n // 2; u, v, p = np.meshgrid(np.linspace(-X * .42, X * .42, n), np.linspace(-X * .42, X * .42, n), np.linspace(-X * .62, X * .62, n), indexing='ij'); return map_coordinates(A, [u + cx - .5, v * c + p * s + y0, -v * s + p * c + cz - .5], order=1, mode='constant', prefilter=False).astype(f32)
t0 = time.time(); film = []
if genre in ('flamme', 'nappe'):
    # D : ce qui reste à brûler. Il part de 1 au foyer et se consume à vitesse constante : les langues gardent un bord net, s'effilent et se détachent
    rx, rz, n0 = (17 * E, 13 * E, 7) if genre == 'flamme' else (54 * E, 12 * E, 13); r = np.hypot((gx - cx) / rx, (gz - cz) / rz); foyer = np.clip(1.2 - r, 0, 1) ** .6; H = max(3, int(5 * E)); total = CHAUFFE + (NF + FONDU) * PAS; T_B = max(4, int(11 * E)); USE = .0046 / E
    def tache(): return bruit((X, 1, Z), n0, 3, .6)
    n1, n2 = tache(), tache(); e_ = lambda g, N: np.clip(1 - np.minimum(g, N - g) / (11 * E), 0, 1) ** 2; bord = (.30 * np.clip(e_(gx, X) + e_(gz, Z) + np.clip(1 - (Y - gy) / (14 * E), 0, 1) ** 2, 0, 1)).astype(f32); V0 = f32(.35); V += V0; pente = np.clip(1 - (np.arange(H) + .5) / H * .55, 0, 1).astype(f32)[None, :, None]
    for n in range(total):
        f = (n % T_B) / T_B
        if n % T_B == 0 and n: n1, n2 = n2, tache()
        m = np.clip(.62 + .52 * ((1 - f) * n1 + f * n2) / np.sqrt((1 - f) ** 2 + f * f), 0, 1.25); src = (foyer * m * pente).astype(f32); D[:, :H] = np.maximum(D[:, :H], src); feu = np.clip(D * 9, 0, 1); T = np.maximum(T, feu)
        V[:, 1:-1] += .5 * (T[:, 1:] + T[:, :-1]) * (.068 / E); h = int(60 * E); P2 = int(12 * E)              # l'air brûlant monte vite ; l'air autour le bouscule
        if n % P2 == 0: b0 = b1 if n else [bruit((X, h, Z), 8, 3, .7) for _ in 'xz']; b1 = [bruit((X, h, Z), 8, 3, .7) for _ in 'xz']
        f = (n % P2) / P2; m = np.clip(T[:, :h], 0, 1) * (AGITE / E); U[1:, :h] += ((1 - f) * b0[0] + f * b1[0]) * m; W[:, :h, 1:] += ((1 - f) * b0[1] + f * b1[1]) * m
        V[:, 1:] += (V0 - V[:, 1:]) * bord; U[1:] *= 1 - bord; W[:, :, 1:] *= 1 - bord
        projeter(U, V, W, (.016 / E * feu * (D > .15)).astype(f32)); U1, V1, W1 = porter(U, U, V, W, FU), porter(V, U, V, W, FV), porter(W, U, V, W, FW); D = porter(D, U, V, W, CEN); T = porter(T, U, V, W, CEN); U, V, W = U1, V1, W1
        D = np.maximum(D - USE - .003 / E * D, 0); T *= 1 - .055 / E
        if n >= CHAUFFE and (n - CHAUFFE) % PAS == 0:
            e = np.clip(D * 7, 0, 1) * np.clip(1.28 - D * .85, .2, 1); o = .075 / E * e; tr = np.exp(-cum(o, 2, 1)); q = o * tr; A = q.sum(2) + 1e-6; vx, vy = .5 * (U[1:] + U[:-1]) * PAS / X, .5 * (V[:, 1:] + V[:, :-1]) * PAS / Y
            film.append(np.stack([o.sum(2), (q * np.clip(D, 0, 1)).sum(2) / A, (q * vx).sum(2) / A, (q * vy).sum(2) / A]).astype(f32))   # matière lumineuse, reste à brûler, mouvement
        if n % 40 == 0: print(n, total, round(time.time() - t0), 'v', float(V.max()), 'd', float(D.sum()), flush=True)
elif genre == 'colonne':
    r = np.hypot(gx - cx, gz - cz) / (13.5 * E); foyer = np.clip(1.25 - r, 0, 1) ** .8 * np.exp(-((gy - 5 * E) / (4.5 * E)) ** 2); total = CHAUFFE + (NF + FONDU) * PAS; n1 = bruit((X, int(14 * E), Z), 9, 3); n2 = bruit((X, int(14 * E), Z), 9, 3); H = int(14 * E)
    for n in range(total):
        P_ = int(14 * E); f = (n % P_) / P_
        if n % P_ == 0 and n: n1, n2 = n2, bruit((X, H, Z), 9, 3)
        m = np.clip(.75 + .75 * ((1 - f) * n1 + f * n2) / np.sqrt((1 - f) ** 2 + f * f), 0, 2.4); src = foyer[:, :H] * m; D[:, :H] = np.maximum(D[:, :H], np.minimum(src, 1.4)); T[:, :H] = np.maximum(T[:, :H], np.minimum(src, 1.5))
        V[:, 1:-1] += .5 * (T[:, 1:] + T[:, :-1]) * (.034 / E)                                             # l'air chaud monte
        h = int(40 * E); P2 = int(18 * E)                                                                  # la colonne vacille à sa base, doucement
        if n % P2 == 0: b0 = b1 if n else [bruit((X, h, Z), 9, 2) for _ in 'xz']; b1 = [bruit((X, h, Z), 9, 2) for _ in 'xz']
        f = (n % P2) / P2; m = np.clip(D[:, :h] * 2, 0, 1) * (AGITE / E); U[1:, :h] += ((1 - f) * b0[0] + f * b1[0]) * m; W[:, :h, 1:] += ((1 - f) * b0[1] + f * b1[1]) * m
        projeter(U, V, W); U1, V1, W1 = porter(U, U, V, W, FU), porter(V, U, V, W, FV), porter(W, U, V, W, FW); D = porter(D, U, V, W, CEN); T = porter(T, U, V, W, CEN); U, V, W = U1, V1, W1
        haut = np.clip((gy / Y - .45) / .55, 0, 1); D *= 1 - (.0012 + .012 * haut) / E; D -= (.0002 + .0012 * haut) / E; D = np.maximum(D, 0); T *= 1 - .0045 / E
        if n >= CHAUFFE and (n - CHAUFFE) % PAS == 0: film.append(filmer(D, .5 * (U[1:] + U[:-1]) * PAS / X, .5 * (V[:, 1:] + V[:, :-1]) * PAS / Y, .115 / E))
        if n % 60 == 0: print(n, total, round(time.time() - t0), 'v', float(V.max()), 'd', float(D.sum()), flush=True)
else:
    # le sol piétiné : des plaques de poussière molles, prises dans un air déjà brassé à toutes les échelles
    DUR = int(150 * E); quand = np.round(4 * E + (DUR - 5 * E) * (np.arange(NF) / (NF - 1)) ** 1.25).astype(int); H = int(30 * E)
    for _ in range(11): x, z, l, f = cx + rng.normal(0, 17) * E, cz + rng.normal(0, 14) * E, rng.uniform(7, 14) * E, rng.uniform(.4, 1); D += (f * np.exp(-(((gx - x) / l) ** 2 + (gy / (rng.uniform(5, 11) * E)) ** 2 + ((gz - z) / l) ** 2))).astype(f32)
    D *= np.clip(1 + .75 * bruit((X, Y, Z), 10, 4, .7), 0, 4); D = D / (1 + .5 * D); m = np.exp(-(((gx - cx) / (44 * E)) ** 2 + (gy / (34 * E)) ** 2 + ((gz - cz) / (44 * E)) ** 2)).astype(f32)
    for n, a in ((4, 1.0), (8, .72), (16, .45), (32, .26)): U[1:] += AGITE * a * bruit((X, Y, Z), n, 1) * m; V[:, 1:] += AGITE * .8 * a * bruit((X, Y, Z), n, 1) * m; W[:, :, 1:] += AGITE * a * bruit((X, Y, Z), n, 1) * m
    h = np.hypot(gx - cx, gz - cz) + 6 * E; U[1:] += .30 * m * (gx - cx) / h; W[:, :, 1:] += .30 * m * (gz - cz) / h; V[:, 1:] += .22 * m * np.exp(-h / (26 * E)); projeter(U, V, W)
    for n in range(DUR):
        V[:, 1:-1] += .0030 / E * np.clip(.5 * (D[:, 1:] + D[:, :-1]), 0, 1); projeter(U, V, W); k = 1 - .010 / E; U1, V1, W1 = porter(U, U, V, W, FU) * f32(k), porter(V, U, V, W, FV) * f32(k), porter(W, U, V, W, FW) * f32(k); D = porter(D, U, V, W, CEN, FIN); U, V, W = U1, V1, W1
        D = np.maximum(D * (1 - .0035 / E) - .0005 / E, 0)
        if n in quand:
            i = int(np.argmax(quand == n)); s = (quand[min(NF - 1, i + 1)] - n) / (X * .84); w = .60; c = int(140 * E); y0 = 15 * E; uc, vc, wc = .5 * (U[1:] + U[:-1]), .5 * (V[:, 1:] + V[:, :-1]), .5 * (W[:, :, 1:] + W[:, :, :-1]); A = incline(D, w, c, y0); film.append(filmer(A[:, :, ::-1], incline(uc, w, c, y0)[:, :, ::-1] * s, incline(vc * np.cos(w) - wc * np.sin(w), w, c, y0)[:, :, ::-1] * s, .10 / E))
        if n % 40 == 0: print(n, DUR, round(time.time() - t0), 'v', float(V.max()), 'd', float(D.sum()), flush=True)
np.savez(sortie, film=np.array(film), fondu=FONDU, nf=NF); print('fini', round(time.time() - t0), np.array(film).shape, 'matière', [round(float(i[4 if len(i) > 4 else 0].max()), 2) for i in film][::4])
