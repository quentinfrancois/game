import numpy as np, sys
from PIL import Image
from scipy.ndimage import zoom, gaussian_filter
CW, CH = 96, 128; P = np.zeros((CH * 16, CW * 8), np.float32)
for s, f in enumerate(sys.argv[2:4]):
    a = np.load(f)[:, 0]; n = 64; x = 8                                  # la boucle se referme : la fin se fond dans le début
    b = a[x:x + n].copy()
    for i in range(x): b[n - x + i] = b[n - x + i] * (1 - (i + .5) / x) + a[i] * ((i + .5) / x)
    b /= np.percentile(b[b > .02], 97); b = np.clip(b, 0, 1.25) / 1.25
    for i in range(n):
        im = b[i].T[::-1]; z = zoom(im, (CH / im.shape[0], CW / im.shape[1]), order=3)[:CH, :CW]; z = np.clip(z, 0, 1)
        u = np.linspace(-1, 1, CW)[None]; v = np.linspace(1, 0, CH)[:, None]; z = z * np.clip((1 - np.abs(u)) * 9, 0, 1) * np.clip(v * 14, 0, 1) * np.clip((1 - v) * 12, 0, 1)
        P[(i // 8 + s * 8) * CH:][:CH, i % 8 * CW:][:, :CW] = z
Image.fromarray((np.sqrt(P) * 255).astype(np.uint8)).convert('RGB').save(sys.argv[1], quality=82, method=6)
# les volutes de fumée et de poussière : quatre bouffées, éclairées par le haut
rng = np.random.default_rng(5); N = 128; F = np.zeros((N * 2, N * 2, 4), np.uint8)
for k in range(4):
    def fbm(n0, o):
        t = np.zeros((N, N)); am = 1
        for j in range(o): m = n0 * 2 ** j; g = rng.random((m + 3, m + 3)); t += am * zoom(g, N / m, order=3)[:N, :N]; am *= .55
        return (t - t.min()) / (t.max() - t.min())
    y, x = np.mgrid[-1:1:N * 1j, -1:1:N * 1j]; w1, w2 = fbm(3, 4), fbm(3, 4); r = np.hypot(x + (w1 - .5) * .55, y + (w2 - .5) * .55); d = np.clip(1.02 - r * 1.18, 0, 1); n = fbm(4, 5); h = np.clip(d * 1.5 + (n - .55) * 1.15 * np.clip(d * 3, 0, 1), 0, 1); al = h ** 1.1 * np.clip((1 - np.maximum(abs(x), abs(y))) * 7, 0, 1)
    hs = gaussian_filter(h, 2.2); gy, gx = np.gradient(hs); l = np.clip(.62 + (gy * 9 - gx * 3), .25, 1.0); q = F[(k // 2) * N:][:N, (k % 2) * N:][:, :N]; q[..., :3] = (l * 255).astype(np.uint8)[..., None]; q[..., 3] = (al * 255).astype(np.uint8)
Image.fromarray(F).save(sys.argv[1].replace('feu', 'fumee'), quality=80, method=6)
