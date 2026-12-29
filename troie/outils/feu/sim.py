# un feu simulé en volume (air chaud qui monte, se tord et s'éteint), rendu de face en planche d'images
import numpy as np, sys, time
from scipy.fft import dctn, idctn
from scipy.ndimage import map_coordinates, gaussian_filter, zoom
graine, NF, DEC, VC, SE = int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3]) / (float(sys.argv[7]) if len(sys.argv) > 7 else 1.), float(sys.argv[4]), float(sys.argv[5]); rng = np.random.default_rng(graine); AG = float(sys.argv[6])
R_ = float(sys.argv[7]) if len(sys.argv) > 7 else 1.; LB = float(sys.argv[8]) if len(sys.argv) > 8 else 1.; X, Y, Z = int(64 * R_ * (.5 + .5 * LB)), int(128 * R_), int(44 * R_); PA = max(1, round(3 * R_)); CH = int(130 * R_)                     # largeur, hauteur, profondeur
T = np.zeros((X, Y, Z), np.float32); F = T.copy(); S = T.copy(); U = np.zeros((3, X, Y, Z), np.float32)
gx, gy, gz = np.meshgrid(np.arange(X), np.arange(Y), np.arange(Z), indexing='ij'); G = np.stack([gx, gy, gz]).astype(np.float32)
k = [2 - 2 * np.cos(np.pi * np.arange(n) / n) for n in (X, Y, Z)]; K = k[0][:, None, None] + k[1][None, :, None] + k[2][None, None, :]; K[0, 0, 0] = 1
adv = lambda a, P: map_coordinates(a, P, order=1, mode='nearest', prefilter=False)
r = np.hypot((gx[:, 0, :] - X / 2 + .5) / (16. * R_ * LB), (gz[:, 0, :] - Z / 2 + .5) / (12. * R_)); base = np.clip(1.25 - r, 0, 1) ** .7
def grad(p): return np.stack(np.gradient(p))
dt = 1.; img = []; t0 = time.time(); NX_ = int(9 * (.4 + .6 * LB)); bruit = rng.random((NX_, 9, 7))
for n in range(CH + NF * PA):
    if n % int(5 * R_) == 0: cible = rng.random((NX_, 9, 7))
    bruit += (cible - bruit) * .3 / R_
    m = zoom(bruit[:, 0, :], ((X + 1) / NX_, (Z + 1) / 7), order=1)[:X, :Z]
    src = base * np.clip(m * 2.6 - SE, 0, 1.2)
    for y in range(0, int(7 * R_)): F[:, y, :] = np.maximum(F[:, y, :], src * (1 - y * .10 / R_)); T[:, y, :] = np.maximum(T[:, y, :], src * .9)
    U[1] += dt * (.050 * T)                                     # l'air chaud monte
    U[0] += (rng.normal(0, 1, (X, Y, Z)).astype(np.float32)) * AG * (T > .05); U[2] += (rng.normal(0, 1, (X, Y, Z)).astype(np.float32)) * AG * (T > .05)
    w = np.stack([np.gradient(U[2], axis=1) - np.gradient(U[1], axis=2), np.gradient(U[0], axis=2) - np.gradient(U[2], axis=0), np.gradient(U[1], axis=0) - np.gradient(U[0], axis=1)])
    l = np.sqrt((w ** 2).sum(0)); g = grad(l); g /= np.sqrt((g ** 2).sum(0)) + 1e-4; U += VC * dt * np.stack([g[1] * w[2] - g[2] * w[1], g[2] * w[0] - g[0] * w[2], g[0] * w[1] - g[1] * w[0]])  # les tourbillons gardent leur force
    d = np.gradient(U[0], axis=0) + np.gradient(U[1], axis=1) + np.gradient(U[2], axis=2) - .11 * F * (F > .06)
    p = idctn(dctn(d, type=2, workers=2) / -K, type=2, workers=2); U -= grad(p).astype(np.float32); U[1, :, 0] = np.maximum(U[1, :, 0], 0); U *= .992; U = np.clip(U, -4, 4)
    P = G - dt * U; U = np.stack([adv(U[i], P) for i in range(3)]); T = adv(T, P); F = adv(F, P); S = adv(S, P)
    F = np.maximum(0, F - DEC - .010 * F); T = np.where(F > .02, np.maximum(T, .55 + .5 * F), T * .955) - .003; T = np.maximum(T, 0); S = np.maximum(0, S * .985 + .05 * np.clip(.22 - F, 0, 1) * (T > .12))
    if n >= CH and (n - CH) % PA == 0:
        e = np.clip(F * 3.2, 0, 1) * np.clip(1.25 - F * .95, .18, 1); o = .055 * e / R_ + .02 * S; tr = np.exp(-np.cumsum(o[:, :, ::-1], 2)[:, :, ::-1]); chaud = (e * tr).sum(2) / R_; fum = 1 - np.exp(-(.05 * S).sum(2)); img.append(np.stack([chaud, fum])[:, :, :int(Y * .82)])
    if n % 60 == 0: print(n, round(time.time() - t0), float(F.max()), float(F.sum()), float(np.abs(U).max()), flush=True)
np.save(f'feu{graine}.npy', np.array(img, np.float32)); print('fini', time.time() - t0)
