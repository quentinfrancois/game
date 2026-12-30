# Le feu du jeu : une vraie flamme de diffusion calculée en volume, puis filmée. python brasier.py flamme|nappe graine echelle sortie.npz [coeurs]
#   Z : part de gaz combustible. La flamme vit là où il rencontre l'air (Z = ZS) ; la suie se forme juste derrière et luit selon sa chaleur.
#   C'est cette fine nappe de suie qui donne les langues, les filaments et les trous d'un vrai feu.
# chaque image garde : l'éclat, la chaleur de ce qui brille, la suie froide qui cache, et le mouvement jusqu'à l'image suivante
import numpy as np, sys, time
from numba import njit, prange, set_num_threads
from scipy.fft import dct, idct, dst, idst
from scipy.ndimage import zoom
genre, graine, E, sortie = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]; COEURS = int(sys.argv[5]) if len(sys.argv) > 5 else 4; set_num_threads(COEURS); f32 = np.float32; rng = np.random.default_rng(graine); OPT = dict(a.split('=') for a in sys.argv[6:])
if genre == 'flamme': X, Y, Z = int(96 * E), int(192 * E), int(80 * E); RX, RZ = float(OPT.get('rx', 21)) * E, 17 * E
else: X, Y, Z = int(200 * E), int(150 * E), int(72 * E); RX, RZ = 78 * E, 17 * E
NF, FONDU, PAS, CHAUFFE = 64, 12, max(1, round(3.6 * E)), int(170 * E); ZS = .17
G_ = float(OPT.get('g', .050)); CONF = float(OPT.get('conf', .10)); DIF = float(OPT.get('dif', .045)); PERTE = float(OPT.get('perte', .010)); AGITE = float(OPT.get('agite', .03)); APPORT = float(OPT.get('apport', .30)); NF = int(OPT.get('nf', NF))

import ctypes, os
C = ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'porter.so')); C.omp_set_num_threads(COEURS); fl = ctypes.c_float; ad = lambda a: a.ctypes.data_as(ctypes.c_void_p); TAMP = {}
def tampon(cle, forme):
    if TAMP.get(cle) is None or TAMP[cle].shape != forme: TAMP[cle] = np.empty(forme, f32)
    return TAMP[cle]
def porter(L, U, V, W, o):  # transport de MacCormack : aller, retour, et correction bornée
    n = L[0].shape; P, Q = tampon('P', (3,) + n), tampon('Q', (3,) + n); 
    for d, M in ((1., P), (-1., Q)): C.trajet(ad(U), ad(V), ad(W), X, Y, Z, *n, *map(fl, o), fl(d), ad(M))
    R = []
    for a in L: a = np.ascontiguousarray(a, f32); a1, a2, s = tampon('a', n), tampon('b', n), np.empty(n, f32); C.suivre(ad(a), *n, ad(P), ad(a1)); C.suivre(ad(a1), *n, ad(Q), ad(a2)); C.corrige(ad(a), ad(a1), ad(a2), *n, ad(P), ad(s)); R.append(s)
    return R
@njit(parallel=True, fastmath=True)
def diverge(U, V, W, d):
    nx, ny, nz = d.shape
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz): d[i, j, k] = U[i + 1, j, k] - U[i, j, k] + V[i, j + 1, k] - V[i, j, k] + W[i, j, k + 1] - W[i, j, k]
@njit(parallel=True, fastmath=True)
def redresse(U, V, W, p):
    nx, ny, nz = p.shape
    for i in prange(nx + 1):
        for j in range(ny):
            for k in range(nz): U[i, j, k] -= (p[i, j, k] if i < nx else -p[nx - 1, j, k]) - (p[i - 1, j, k] if i else -p[0, j, k])
    for i in prange(nx):
        for j in range(ny + 1):
            for k in range(nz): V[i, j, k] = 0 if j == 0 else V[i, j, k] - ((p[i, j, k] if j < ny else -p[i, ny - 1, k]) - p[i, j - 1, k])
        for j in range(ny):
            for k in range(nz + 1): W[i, j, k] -= (p[i, j, k] if k < nz else -p[i, j, nz - 1]) - (p[i, j, k - 1] if k else -p[i, j, 0])
# les petits tourbillons que la grille efface : on les resserre (confinement)
@njit(parallel=True, fastmath=True)
def serrer(U, V, W, T, e):
    nx, ny, nz = T.shape; a = np.zeros((nx, ny, nz), np.float32); b = np.zeros_like(a); c = np.zeros_like(a); m = np.zeros_like(a)
    for i in prange(1, nx - 1):
        for j in range(1, ny - 1):
            for k in range(1, nz - 1):
                wy = .25 * (W[i, j + 1, k] + W[i, j + 1, k + 1] - W[i, j - 1, k] - W[i, j - 1, k + 1]); vz = .25 * (V[i, j, k + 1] + V[i, j + 1, k + 1] - V[i, j, k - 1] - V[i, j + 1, k - 1]); uz = .25 * (U[i, j, k + 1] + U[i + 1, j, k + 1] - U[i, j, k - 1] - U[i + 1, j, k - 1]); wx = .25 * (W[i + 1, j, k] + W[i + 1, j, k + 1] - W[i - 1, j, k] - W[i - 1, j, k + 1]); vx = .25 * (V[i + 1, j, k] + V[i + 1, j + 1, k] - V[i - 1, j, k] - V[i - 1, j + 1, k]); uy = .25 * (U[i, j + 1, k] + U[i + 1, j + 1, k] - U[i, j - 1, k] - U[i + 1, j - 1, k])
                a[i, j, k] = wy - vz; b[i, j, k] = uz - wx; c[i, j, k] = vx - uy; m[i, j, k] = np.sqrt(a[i, j, k] ** 2 + b[i, j, k] ** 2 + c[i, j, k] ** 2)
    fx = np.zeros_like(a); fy = np.zeros_like(a); fz = np.zeros_like(a)
    for i in prange(1, nx - 1):
        for j in range(1, ny - 1):
            for k in range(1, nz - 1):
                gx, gy, gz = m[i + 1, j, k] - m[i - 1, j, k], m[i, j + 1, k] - m[i, j - 1, k], m[i, j, k + 1] - m[i, j, k - 1]; l = e * min(1., T[i, j, k] * 2.) / (np.sqrt(gx * gx + gy * gy + gz * gz) + 1e-5); fx[i, j, k] = l * (gy * c[i, j, k] - gz * b[i, j, k]); fy[i, j, k] = l * (gz * a[i, j, k] - gx * c[i, j, k]); fz[i, j, k] = l * (gx * b[i, j, k] - gy * a[i, j, k])
    for i in prange(1, nx):
        for j in range(1, ny):
            for k in range(1, nz): U[i, j, k] += .5 * (fx[i, j, k] + fx[i - 1, j, k]); V[i, j, k] += .5 * (fy[i, j, k] + fy[i, j - 1, k]); W[i, j, k] += .5 * (fz[i, j, k] + fz[i, j, k - 1])
@njit(parallel=True, fastmath=True)
def diffuser(a, k_, s):
    nx, ny, nz = a.shape
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz): s[i, j, k] = a[i, j, k] + k_ * (a[max(i - 1, 0), j, k] + a[min(i + 1, nx - 1), j, k] + a[i, max(j - 1, 0), k] + a[i, min(j + 1, ny - 1), k] + a[i, j, max(k - 1, 0)] + a[i, j, min(k + 1, nz - 1)] - 6 * a[i, j, k])
kx, ky, kz = [(2 - 2 * np.cos(np.pi * (np.arange(n) + d) / n)).astype(f32) for n, d in ((X, 1), (Y, .5), (Z, 1))]; K = kx[:, None, None] + ky[None, :, None] + kz[None, None, :]; T_ = dict(overwrite_x=True, workers=COEURS)
def projeter(U, V, W, source):
    d = np.empty((X, Y, Z), f32); diverge(U, V, W, d); d -= source
    d = dst(d, 2, axis=0, **T_); d = dst(d, 2, axis=2, **T_); d = dct(d, 4, axis=1, **T_); d /= -K; d = idct(d, 4, axis=1, **T_); d = idst(d, 2, axis=2, **T_); d = idst(d, 2, axis=0, **T_); redresse(U, V, W, d)
def bruit(forme, n, o, e=.55):
    s = np.zeros(forme, f32); a = 1; M = max(forme)
    for _ in range(o): q = [max(2, int(np.ceil(m / M * n)) + 1) for m in forme]; s += a * zoom(rng.normal(0, 1, q).astype(f32), [m / k for m, k in zip(forme, q)], order=1)[:forme[0], :forme[1], :forme[2]]; a *= e; n *= 2
    return s / s.std()
U = np.zeros((X + 1, Y, Z), f32); V = np.zeros((X, Y + 1, Z), f32); W = np.zeros((X, Y, Z + 1), f32); F = np.zeros((X, Y, Z), f32); H = F.copy(); S = F.copy(); tmp = F.copy()
gx, gy, gz = np.meshgrid(np.arange(X) + .5, np.arange(Y) + .5, np.arange(Z) + .5, indexing='ij', sparse=True); cx, cz = X / 2, Z / 2; CEN, FU, FV, FW = (f32(.5),) * 3, (f32(0), f32(.5), f32(.5)), (f32(.5), f32(0), f32(.5)), (f32(.5), f32(.5), f32(0))
def cum(A, ax): return np.flip(np.cumsum(np.flip(A, ax), ax), ax) - A * .5
r = np.hypot((gx - cx) / RX, (gz - cz) / RZ); foyer = np.clip((1.12 - r) / .24, 0, 1); hf = max(2, int(3 * E)); TB = max(6, int(16 * E)); n0 = 9 if genre == 'flamme' else 20
def tache(): return bruit((X, 1, Z), n0, 3, .6)
n1, n2 = tache(), tache(); e_ = lambda g, N: np.clip(1 - np.minimum(g, N - g) / (10 * E), 0, 1) ** 2; bord = (.30 * np.clip(e_(gx, X) + e_(gz, Z) + np.clip(1 - (Y - gy) / (14 * E), 0, 1) ** 2, 0, 1)).astype(f32); V0 = f32(.12); V += V0; t0 = time.time(); film = []; total = CHAUFFE + (NF + FONDU) * PAS
for n in range(total):
    f = (n % TB) / TB
    if n % TB == 0 and n: n1, n2 = n2, tache()
    m = np.clip(.72 + .60 * ((1 - f) * n1 + f * n2) / np.sqrt((1 - f) ** 2 + f * f), 0, 1.0); src = (foyer * m).astype(f32); F[:, :hf] = np.maximum(F[:, :hf], src); V[:, 1:hf + 1] = np.maximum(V[:, 1:hf + 1], src * APPORT)
    # l'état du gaz : la chaleur culmine à la rencontre de l'air et du combustible
    q = np.where(F < ZS, F / ZS, np.clip(1 - (F - ZS) / (1 - ZS) * .92, 0, 1)); q = q * q * (3 - 2 * q); chaud = np.clip(q * (1 - H), 0, 1)  # H : chaleur perdue en rayonnant
    V[:, 1:-1] += .5 * (chaud[:, 1:] + chaud[:, :-1]) * (G_ / E)
    P2 = int(12 * E); h = int(70 * E)
    if n % P2 == 0: b0 = b1 if n else [bruit((X, h, Z), 9, 3, .7) for _ in 'xz']; b1 = [bruit((X, h, Z), 9, 3, .7) for _ in 'xz']
    f = (n % P2) / P2; m = np.clip(chaud[:, :h], 0, 1) * (AGITE / E); U[1:, :h] += ((1 - f) * b0[0] + f * b1[0]) * m; W[:, :h, 1:] += ((1 - f) * b0[1] + f * b1[1]) * m
    serrer(U, V, W, chaud, f32(CONF)); V[:, 1:] += (V0 - V[:, 1:]) * bord; U[1:] *= 1 - bord; W[:, :, 1:] *= 1 - bord
    front = np.exp(-((F - ZS) / (.55 * ZS)) ** 2); projeter(U, V, W, (.020 / E * front * (1 - H)).astype(f32))
    a = [porter([q_], U, V, W, o)[0] for q_, o in ((U, FU), (V, FV), (W, FW))]; F, H, S = porter([F, H, S], U, V, W, CEN); U, V, W = a
    diffuser(F, f32(DIF / E), tmp); F, tmp = tmp, F; diffuser(H, f32(DIF / E), tmp); H, tmp = tmp, H
    F = np.maximum(F * (1 - .0060 / E) - .0010 / E, 0)                                   # l'air qui se mêle au gaz, plus fin que la grille
    riche = np.clip((F - ZS * .92) / (ZS * .5), 0, 1) * np.clip((ZS * 3.6 - F) / (ZS * 1.8), 0, 1) * chaud ** 2; S += (.085 / E) * riche * (1 - S); S *= 1 - np.clip((ZS * .95 - F) / (ZS * .5), 0, 1) * (.30 * np.clip(chaud * 1.6, 0, 1) + .012) / E   # la suie naît côté gaz, brûle côté air
    H = np.clip(H + (PERTE / E) * (.35 + 2.2 * S) * np.clip(chaud * 1.4, 0, 1), 0, .95)
    if n >= CHAUFFE and (n - CHAUFFE) % PAS == 0:
        T = np.clip(chaud, 0, 1); k = .11 / E * S; tr = np.exp(-cum(k, 2)); lum = k * tr * np.exp(6.2 * (T - 1)); A = lum.sum(2) + 1e-9; mq = k * tr; B = mq.sum(2) + 1e-9; vx, vy = .5 * (U[1:] + U[:-1]) * PAS / X, .5 * (V[:, 1:] + V[:, :-1]) * PAS / Y; film.append(np.stack([lum.sum(2), (lum * T).sum(2) / A, k.sum(2), (mq * vx).sum(2) / B, (mq * vy).sum(2) / B]).astype(f32))
    if n % 40 == 0: print(n, total, round(time.time() - t0), 'v', round(float(V.max()), 2), 'S', round(float(S.max()), 2), 'H', round(float(H.max()), 2), flush=True)
np.savez(sortie, film=np.array(film), fondu=FONDU, nf=NF); print('fini', round(time.time() - t0), np.array(film).shape)
