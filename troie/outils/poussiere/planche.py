# range les bouffées simulées par sim.py dans une seule image : quatre films de seize images. rouge, vert, bleu : la lumière venue de droite, du haut, de gauche ; alpha : la matière
# python planche.py fumee.webp p1.npy p2.npy p3.npy p4.npy
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
C = 128; P = np.zeros((C * 8, C * 8, 4), np.float32)
for v, f in enumerate(sys.argv[2:6]):
    a = np.load(f).transpose(0, 1, 3, 2)[:, :, ::-1]; NF, _, H, W = a.shape; yy, xx = np.mgrid[:H, :W]; cad = []
    for i in range(NF):                                                       # le cadre grandit avec la bouffée : c'est le jeu qui l'agrandit
        A = a[i, 3]; m = A.sum(); cx, cy = (A * xx).sum() / m, (A * yy).sum() / m; r = np.hypot(xx - cx, (yy - cy) * 1.15); o = np.argsort(r.ravel()); q = np.cumsum(A.ravel()[o]) / m; cad.append((cx, cy, r.ravel()[o][np.searchsorted(q, .975)] * 1.20))
    cad = np.array(cad); n = np.arange(NF); cad = np.stack([np.polyval(np.polyfit(n, cad[:, k], 3), n) for k in range(3)], 1); print([round(float(c[2]), 1) for c in cad])
    for i in range(NF):
        cx, cy, R = cad[i]; g = (np.arange(C) + .5) / C * 2 - 1; Y, X = np.meshgrid(cy + g * R, cx + g * R, indexing='ij'); im = np.stack([map_coordinates(a[i, k], [Y, X], order=1, mode='constant') for k in range(4)]); A = im[3]
        L = np.stack([gaussian_filter(im[k], .3) / (gaussian_filter(A, .3) + 1e-3) for k in range(3)]); w = np.clip(A * 12, 0, 1); mo = [(im[k].sum() / A.sum()) for k in range(3)]; L = np.stack([L[k] * w + mo[k] * (1 - w) for k in range(3)])
        u = np.abs(g); bord = np.clip((1 - np.hypot(u[None] , u[:, None])) * 5, 0, 1) if False else np.clip((1 - np.maximum(u[None], u[:, None])) * 7, 0, 1); A = A * bord * bord * (3 - 2 * bord); A = A / max(.25, np.percentile(A[A > .05], 96)) * .96
        P[(v * 2 + i // 8) * C:][:C, i % 8 * C:][:, :C] = np.concatenate([L, np.clip(A, 0, 1)[None]]).transpose(1, 2, 0)
print('lumieres', [P[..., k][P[..., 3] > .2].mean().round(2) for k in range(3)], [np.percentile(P[..., k][P[..., 3] > .2], [2, 98]).round(2) for k in range(3)])
q = P.copy(); q[..., :3] = np.clip((P[..., :3] - .05) / .95, 0, 1); Image.fromarray((q * 255 + .5).astype(np.uint8), 'RGBA').save(sys.argv[1], quality=84, alpha_quality=88, method=6)
