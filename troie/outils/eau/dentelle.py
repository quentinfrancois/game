#!/usr/bin/env python3
"""La dentelle de l'écume posée sur l'eau : donnees/ecume.webp (1024 x 1024, se répète sans couture).
   python3 dentelle.py sortie.webp
Un radeau de bulles de toutes les tailles, serrées les unes contre les autres, puis étiré et tordu par les remous. Chaque bulle crève en son milieu et le trou s'agrandit :
   rouge = le moment où l'écume cède à cet endroit (0 : tout de suite, 1 : en dernier ; réparti à égalité, donc « il en reste 30 % » couvre 30 % de l'eau)
   vert  = les petites bulles, leur brillant          bleu = l'épaisseur, pour le relief"""
import sys, numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image
S = 1024; R = np.random.default_rng(11); f = np.fft.fftfreq(S) * S; K = np.hypot(*np.meshgrid(f, f, indexing='ij'))
def champ(k0, k1, p): z = np.fft.fft2(R.normal(size=(S, S))) * ((K >= k0) & (K <= k1)) * (K + 1e-9) ** -p; x = np.fft.ifft2(z).real; return x / x.std()
def radeau(rmax, rmin, essais, serre):  # de la plus grosse bulle à la plus petite, chacune là où il reste de la place
    lib = np.full((S, S), rmax, np.float32); T = np.ones((S, S), np.float32); y, x = np.mgrid[-1.7:1.7:1, -1.7:1.7:1] * 0, 0; n = 0
    for r in np.geomspace(rmax, rmin, essais):
        L = np.argwhere(lib[::4, ::4] >= r * serre)
        if not len(L): continue
        cy, cx = L[R.integers(len(L))] * 4 + R.random(2) * 4; q = r * R.uniform(.82, 1.12); m = int(r * 2 + rmax * .0) + 2 + int(rmax * .6); iy, ix = np.arange(int(cy) - m, int(cy) + m + 1), np.arange(int(cx) - m, int(cx) + m + 1); d = np.hypot((iy - cy)[:, None], (ix - cx)[None]); ij = np.ix_(iy % S, ix % S)
        lib[ij] = np.minimum(lib[ij], np.maximum(0, d - q)); tot = (r / rmax) ** .55; T[ij] = np.minimum(T[ij], np.clip(d / q, 0, 1.25) ** 1.5 * (1.12 - .62 * tot)); n += 1
    return T, n
a, n1 = radeau(74, 7, 6000, .62); b, n2 = radeau(26, 3.2, 20000, .62); print(n1, n2, 'bulles')
# les remous : l'écume est étirée le long des courants, sans jamais être froissée
def remous(T, L):
    y, x = np.mgrid[0:S, 0:S].astype(np.float64)
    for k0, k1, p, force in L:
        psi = champ(k0, k1, p); gy, gx = (np.roll(psi, -1, 0) - np.roll(psi, 1, 0)) / 2, (np.roll(psi, -1, 1) - np.roll(psi, 1, 1)) / 2; g = np.hypot(gx, gy).std() + np.hypot(gx, gy).mean(); u, v = gy / g * force, -gx / g * force
        for _ in range(6): y2, x2 = y + map_coordinates(v, [y % S, x % S], order=1, mode='grid-wrap') / 6, x + map_coordinates(u, [y % S, x % S], order=1, mode='grid-wrap') / 6; y, x = y2, x2
    return map_coordinates(T, [y % S, x % S], order=1, mode='grid-wrap')
a = remous(a, [(1, 4, 1.2, 46), (4, 11, 1, 20), (11, 30, 1, 6)]); b = remous(b, [(1, 4, 1.2, 30), (4, 14, 1, 14), (12, 40, 1, 4)])
t = a * .62 + b * .38 + .045 * champ(1, 5, 1) + .045 * champ(6, 40, .8); t = gaussian_filter(t, .6, mode='wrap'); rang = np.empty(S * S); rang[np.argsort(t.ravel(), kind='stable')] = np.linspace(0, 1, S * S); t = rang.reshape(S, S)
c, n3 = radeau(8, 2.0, 30000, .9); bul = np.clip(1.15 - c / 1.1, 0, 1); ep = gaussian_filter(np.clip(a, 0, 1.1) * .6 + np.clip(b, 0, 1.1) * .4, 1.2, mode='wrap'); ep = (ep - ep.min()) / np.ptp(ep); print(n3)
Image.fromarray((np.stack([t, bul, ep], 2).clip(0, 1) * 255 + .5).astype(np.uint8)).save(sys.argv[1], quality=88, method=6)
