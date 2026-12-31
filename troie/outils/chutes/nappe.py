# Une nappe d'eau qui tombe, calculée une fois pour toutes. Voir LISEZMOI.md.
# On suit deux millions de grains d'eau à partir de la lèvre : ils tombent, s'attirent (tension de surface), se collent, percent la nappe et la déchirent en cordes, puis en gouttes.
# Le dessin est rangé par ÂGE (depuis combien de temps l'eau tombe) : dans le jeu, l'eau d'un point est celle qui a quitté la lèvre il y a tant de temps, et tout accélère et s'étire tout seul.
import sys, numpy as np, scipy.fft as F, numba as nb
from PIL import Image
W, T = 1.6, 1.6           # la tuile : mètres en travers, secondes d'écoulement ; elle se raccorde dans les deux sens
NX, NS = 512, 1024        # la grille du calcul
SX, SS, K = 256, 256, 16  # l'image : en travers, au fil de l'eau, âges
AGE, DT, G, V0 = 1.3, 1 / 160, 8.0, 1.1
rng = np.random.default_rng(int(sys.argv[3]) if len(sys.argv) > 3 else 5)
fx, fs = np.fft.fftfreq(NX, W / NX)[None, :], np.fft.fftfreq(NS, T / NS)[:, None]
fft, ifft = lambda a: F.fft2(a, workers=4), lambda a: F.ifft2(a, workers=4).real
def bruit(lx, ls):        # taches de lx mètres sur ls secondes
    a = ifft(fft(rng.standard_normal((NS, NX))) * np.exp(-2 * np.pi ** 2 * ((fx * lx * .38) ** 2 + (fs * ls * .38) ** 2))); return a / a.std()
@nb.njit(parallel=False, fastmath=True)
def verser(x, s, p, M, w):
    M[:] = 0; ns, nx = M.shape
    for i in range(x.size):
        a, b = x[i], s[i]; i0, j0 = int(a), int(b); u, v = a - i0, b - j0; i1, j1 = (i0 + 1) % nx, (j0 + 1) % ns; i0 %= nx; j0 %= ns; q = p[i] * w[i]
        M[j0, i0] += q * (1 - u) * (1 - v); M[j0, i1] += q * u * (1 - v); M[j1, i0] += q * (1 - u) * v; M[j1, i1] += q * u * v
@nb.njit(parallel=True, fastmath=True)
def puiser(x, s, M, o):
    ns, nx = M.shape
    for i in nb.prange(x.size):
        a, b = x[i], s[i]; i0, j0 = int(a), int(b); u, v = a - i0, b - j0; i1, j1 = (i0 + 1) % nx, (j0 + 1) % ns; i0 %= nx; j0 %= ns
        o[i] = (M[j0, i0] * (1 - u) + M[j0, i1] * u) * (1 - v) + (M[j1, i0] * (1 - u) + M[j1, i1] * u) * v
def calcul(n=4):
    N = NX * NS * n; x = rng.random(N) * NX; s = rng.random(N) * NS; f = lambda A: (lambda o: (puiser(x, s, A, o), o)[1])(np.empty(N))
    # la lèvre n'est jamais parfaite : des cordes plus épaisses y tiennent un moment, puis changent de place
    ep = np.exp(.42 * bruit(.30, .9) + .30 * bruit(.11, .45) + .16 * bruit(.045, .2)); ep /= ep.mean(); m = f(ep) / n
    ux = f(.060 * bruit(.32, .40) + .055 * bruit(.12, .20) + .042 * bruit(.05, .10) + .03 * bruit(.025, .05)); uy = f(.10 * bruit(.26, .16) + .10 * bruit(.10, .07) + .09 * bruit(.045, .035))
    libre = rng.random(N) < .06; ux[libre] += rng.normal(0, .22, libre.sum()); uy[libre] += rng.normal(0, .30, libre.sum()); un = np.ones(N); colle = np.where(libre, 0., 1.)
    M, A, B = (np.zeros((NS, NX)) for _ in range(3)); o = np.empty(N); L = []; t = 0; ages = np.linspace(0, AGE, K); k = 0
    while k < K:
        v = V0 + G * t
        if t >= ages[k] - 1e-9:
            verser(x, s, m * colle, M, un); verser(x, s, m * (1 - colle), A, un); L.append((M.copy() * V0 / v, A.copy() * V0 / v, v)); print(k, round(t, 3), 'max', M.max().round(1), 'vide', (M < .05).mean().round(2), flush=True); k += 1
            if k == K: break
        verser(x, s, m, M, colle); verser(x, s, m * ux, A, colle); verser(x, s, m * uy, B, colle)
        r = .010; H = np.exp(-2 * np.pi ** 2 * ((fx * r) ** 2 + (fs * r / v) ** 2)); m_, a_, b_ = fft(M) * H, fft(A) * H, fft(B) * H; d = ifft(m_); gx, gy = ifft(a_) / (d + .02), ifft(b_) / (d + .02)
        # la tension : l'eau va vers l'eau, tant qu'elle n'est pas trop serrée
        ph = d * V0 / v; P = -1.0 * np.minimum(ph, 1.2) + .35 * np.maximum(0, ph - 1.2); p_ = fft(P); ax, ay = -ifft(p_ * 2j * np.pi * fx), -ifft(p_ * 2j * np.pi * fs) / v; c = .010
        gx += ax * c * DT * 6; gy += ay * c * DT * 6; col = 1 - np.exp(-DT * 4 * np.minimum(2, d * .6))
        for (u, g) in ((ux, gx), (uy, gy)): puiser(x, s, g, o); q = o.copy(); puiser(x, s, col, o); u += (q - u) * o * colle
        # l'air arrache des gouttelettes à la nappe, de plus en plus
        z = np.flatnonzero(rng.random(N) < DT * .55 * min(1, t / .5)); z = z[colle[z] > 0]; colle[z] = 0; ux[z] += rng.normal(0, .13, z.size); uy[z] += rng.normal(-.12, .26, z.size)
        x = (x + ux * DT * NX / W) % NX; s = (s + uy * DT / v * NS / T) % NS; x[x >= NX] = 0; s[s >= NS] = 0; t += DT
    return L
if __name__ == '__main__':
    L = calcul(int(sys.argv[2]) if len(sys.argv) > 2 else 4); np.savez_compressed(sys.argv[1], M=np.array([a for a, _, _ in L], 'f4'), E=np.array([b for _, b, _ in L], 'f4'), v=np.array([c for _, _, c in L]))
