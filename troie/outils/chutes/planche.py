# Du calcul à l'image du jeu : 16 âges de haut en bas. Rouge : la nappe et ses cordes, vert : les gouttelettes, bleu : la pente en travers.
import sys, numpy as np
from PIL import Image
import scipy.ndimage as nd
Z = np.load(sys.argv[1]); M, E, v = Z['M'], Z['E'], Z['v']; K, NS, NX = M.shape; SX = SS = 256; L = []
flou = lambda a, s, x: nd.gaussian_filter1d(nd.uniform_filter1d(a, s, axis=0, mode='wrap'), x, axis=1, mode='wrap')  # le temps de pose : 14 millièmes
petit = lambda a: a.reshape(SS, NS // SS, SX, NX // SX).mean((1, 3)); r0 = M[0].mean()
for k in range(K):
    q = v[k] / v[0] / r0; d, e = flou(M[k] * q, 9, 1.), flou(E[k] * q, 9, .8); h = nd.gaussian_filter(np.minimum(d, 3), (1.5, 2.2), mode='wrap'); p = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 2.6
    L.append(np.stack([1 - np.exp(-.7 * petit(d)), 1 - np.exp(-.7 * petit(e)), .5 + .5 * np.tanh(petit(p))], -1))
im = Image.fromarray(np.clip(np.concatenate(L) * 255 + .5, 0, 255).astype('u1')); im.save(sys.argv[2], quality=int(sys.argv[3]) if len(sys.argv) > 3 else 86, method=6); print(im.size)
