# Les médailles des gestes : un relief pris sur le vrai cavalier du jeu (normales et distance), frappé dans le bronze comme une monnaie grecque.
# python3 medaille.py <dossier des .npy> <sortie.webp> [côté]
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as flou, zoom, binary_dilation
D, OUT, T = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 192
S = 2 * T; yy, xx = (np.mgrid[0:S, 0:S] + .5) / S * 2 - 1; rr = np.hypot(xx, yy); R0 = .865
rng = np.random.default_rng(7); grain = flou(rng.normal(size=(S, S)), 1.1) * 2.2 + flou(rng.normal(size=(S, S)), 6) * 9; usure = flou(rng.normal(size=(S, S)), 22) * 40
def ud(a, b, t): t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
L = np.array([-.52, .62, .59]); L /= np.linalg.norm(L); V = np.array([0, 0, 1.]); Hh = L + V; Hh /= np.linalg.norm(Hh)
# le flan : un champ un peu creux, un grènetis, un bord roulé
ang = np.arctan2(yy, xx); nb = 40; am = (np.round(ang / (2 * np.pi) * nb) / nb) * 2 * np.pi; rp = .905; bx, by = xx - np.cos(am) * rp, yy - np.sin(am) * rp; rb = .030; db = np.hypot(bx, by)
hf = -.030 * (1 - rr ** 2) * 0 + .05 * rr ** 2 + np.sqrt(np.clip(rb ** 2 - db ** 2, 0, None)) * 1.25 + .050 * np.exp(-((rr - .968) / .020) ** 2) + grain * .0016 + usure * .0008
gy, gx = np.gradient(hf, 2 / S); NF = np.stack([-gx, gy, np.ones_like(gx)], -1); NF /= np.linalg.norm(NF, axis=-1, keepdims=True)
def frappe(a):
    k = S / a.shape[0] * .98; m0 = (a[..., 3] > 0).astype(float); z = a[..., 3]; zm = np.where(m0 > 0, z, 0); f = lambda u: zoom(u, k, order=1, grid_mode=True, mode='nearest')
    def pose(u):
        q = f(u); n = q.shape[0]; o = np.zeros((S, S)); d = (S - n) // 2; o[d:d + n, d:d + n] = q; return o
    M = pose(m0); M = ud(.25, .8, M) * ud(R0 + .004, R0 - .012, rr); Nx, Ny, Nz = pose(a[..., 0] * m0), pose(a[..., 1] * m0), pose(a[..., 2] * m0); Z = pose(zm) / np.maximum(pose(m0), 1e-3)
    zmoy = np.median(Z[M > .5]) if (M > .5).any() else 1; h = np.where(M > .5, np.clip(zmoy + 1.2 - Z, -1.0, 2.6), 0) * .5 + M * .55
    # creux : là où le relief est plus bas que ses voisins, la patine reste
    oc = sum(np.clip(flou(h, s) - h, 0, .6) * w for s, w in [(2, 1.5), (5, 1.1), (12, .8)]); omb = np.clip(flou(np.roll(np.roll(h, 5, 0), 4, 1), 4) - h, 0, 1)
    N = np.stack([Nx * .95, Ny * .95, np.maximum(Nz, .05) + .18], -1); N += .25 * grain[..., None] * np.array([.12, .12, 0]); N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-6
    bord = np.clip(M - flou(M, 1.6), 0, 1)
    N = NF * (1 - M[..., None]) + N * M[..., None]; N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-6
    l = np.clip(N @ L, 0, 1); s = np.clip(N @ Hh, 0, 1); ciel = .5 + .5 * N[..., 1]
    e = .10 + .74 * l + .14 * ciel; e *= 1 - np.clip(oc * 1.5 + omb * .75, 0, .82); e += bord * .22
    champ = (1 - M) * ud(.885, .86, rr); e = e * (1 - champ * .58); # le champ garde sa patine sombre : la figure s'en détache
    haut = np.array([255, 226, 158.]); mi = np.array([188, 128, 62.]); bas = np.array([38, 26, 17.]); vert = np.array([44, 52, 40.])
    t = np.clip(e, 0, 1)[..., None]; c = np.where(t < .5, bas + (mi - bas) * (t / .5), mi + (haut - mi) * ((t - .5) / .5)); c = c * (1 - .30 * champ[..., None]) + vert * .30 * champ[..., None] * (.6 + .5 * t)
    c += (s ** 38)[..., None] * np.array([255, 236, 196]) * (.50 * M + .30 * (1 - M) * (1 - champ))[..., None]; c *= 1 + usure[..., None] * .05
    al = ud(1.0, .985, rr); o = np.concatenate([np.clip(c, 0, 255), al[..., None] * 255], -1); return Image.fromarray(o.astype('uint8'), 'RGBA').resize((T, T), Image.LANCZOS)
ORDRE = {'ecu': [5, 1, 2, 3, 4, 5, 0], 'saut': [3, 0, 1, 2, 3, 4, 6], 'cabre': [3, 0, 1, 2, 3, 4, 5]} # la première image est celle du repos
noms = ['coup', 'jet', 'ecu', 'saut', 'cabre']; P = Image.new('RGBA', (T * 7, T * len(noms)))
for j, n in enumerate(noms):
    A = np.load(f'{D}/{n}.npy')
    for i in range(7): P.paste(frappe(A[ORDRE.get(n, range(7))[i]]), (i * T, j * T))
P.save(OUT, quality=82, method=6) if OUT.endswith('webp') else P.save(OUT)
