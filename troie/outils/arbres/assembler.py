# Range les rameaux sculptés par brindilles.py dans deux images : donnees/feuilles.webp (couleur, transparence) et donnees/feuilles-relief.webp (pente x, pente y, creux).
#   env/bin/python assembler.py <dossier des rameaux> <dossier donnees> [apercu.jpg]
import sys, numpy as np, OpenEXR
from PIL import Image
from scipy import ndimage as nd
S, D = sys.argv[1:3]; N, c = 4, 512; co = np.zeros((N*c, N*c, 4)); re = np.zeros((N*c, N*c, 3)) + [.5, .5, 1]
def reduire(a): return (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4
for k in range(16):
    try: E = OpenEXR.File(f'{S}/{k:02d}.exr', separate_channels=True).channels()
    except Exception as e: print('manque', k, e); continue
    g = lambda n: next(E[x].pixels for x in E if x.endswith(n)).astype(float); A = g('Combined.A'); K = np.dstack([g('DiffCol.' + x) for x in 'RGB']); M = np.dstack([g('Normal.' + x) for x in 'XYZ']); O = g('AO.R')
    a = reduire(A); w = np.maximum(a, 1e-6)[..., None]; col = reduire(K) / w; nor = reduire(M) / w; ao = reduire(O) / w[..., 0]; plein = a > .25
    # la couleur s'étale sous le vide, sinon un liseré clair ou noir borde chaque feuille
    i = nd.distance_transform_edt(~plein, return_distances=False, return_indices=True); col, nor, ao = col[i[0], i[1]], nor[i[0], i[1]], ao[i[0], i[1]]; fl = nd.gaussian_filter(col, (6, 6, 0)); d = np.clip(nd.distance_transform_edt(~plein) / 10, 0, 1)[..., None]; col = col*(1-d) + fl*d
    nor /= np.linalg.norm(nor, axis=2, keepdims=True) + 1e-6; y, x = (k // N)*c, (k % N)*c; a[[0, 1, -1]] = 0; a[:, [0, 1, -2, -1]] = 0
    co[y:y+c, x:x+c, :3] = np.clip(col, 0, 1)**(1/2.2); co[y:y+c, x:x+c, 3] = np.clip(a, 0, 1); re[y:y+c, x:x+c] = np.dstack([nor[..., 0]*.5 + .5, nor[..., 1]*.5 + .5, np.clip(ao, 0, 1)])
    print(k, 'plein', round(float((a > .5).mean()), 3), 'creux', round(float(ao[plein].mean()), 2), 'couleur', (col[plein].mean(0)).round(3))
Image.fromarray((co*255 + .5).astype('uint8'), 'RGBA').save(f'{D}/feuilles.webp', quality=82, alpha_quality=90, method=6, exact=True)
Image.fromarray((re*255 + .5).astype('uint8')).resize((N*c//2,)*2, Image.LANCZOS).save(f'{D}/feuilles-relief.webp', quality=82, method=6)
if len(sys.argv) > 3: f = co[..., :3]*(.35 + .65*re[..., 2:])*co[..., 3:] + np.array([.52, .60, .70])*(1 - co[..., 3:]); Image.fromarray((f*255).astype('uint8')).save(sys.argv[3], quality=90)
