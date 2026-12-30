# Le bouclier n'entre plus dans le corps : dans chaque geste filmé, image par image, on cherche ce qui dépasse du dos du bouclier
# (épaule, bras, tête, cuisse, chez tous ceux qui jouent ce geste), puis on avance le bouclier et la main qui le tient d'autant.
# Pour les cavaliers, l'encolure et les flancs du cheval comptent aussi, et la lance s'écarte de la cuisse.
# Usage : python3 troie/outils/boucliers/ecarter.py, puis node troie/outils/tasser.mjs, puis versions.mjs. À relancer sans risque : ce qui est déjà bon ne bouge plus.
import json, os, sys
from multiprocessing import Pool
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'donnees', ''); TY = {'Uint16Array': np.uint16, 'Uint8Array': np.uint8, 'Int8Array': np.int8, 'Int16Array': np.int16}; ECU, NOS, PAS = 23, 35, .02
LANCE = 'lanceRepos piques lanceMarche lanceCourse estoc explLance explLanceRepos defLance defLanceMarche cri touche parade'.split(); EPEE = 'repos garde gardeEpee marche course sprint defEpee cri touche parade'.split()  # les tailles sont refaites par jeu/escrime.js
SELLE = 'selleRepos selleGalop selleCharge selleFrappe selleCor selleCri selleDef'.split(); CHAR = 'charRepos charPret charFrappe charDef'.split()
QUI = {'h': [('hoplite garde menelas ajax', LANCE), ('diomede hector achille enee agamemnon', LANCE + SELLE + CHAR), ('myrmidon dardanien ulysse ares', EPEE), ('cavalier', SELLE)], 'f': [('amazone penthesilee', SELLE + EPEE), ('athena', LANCE)]}
HAUTS = {'garde': .12, 'ajax': .12}  # le grand bouclier échancré est posé trop près du bras : on l'avance d'autant dans sa main
M = {n: json.load(open(f'{D}{n}.json')) for n in ('soldats', 'heros')}; B = {n: np.fromfile(f'{D}{n}.bin', np.uint8) for n in M}; X = json.load(open(D + 'chutes.json'))
def lire(k):
    n = next(n for n in M if k in M[n]['table']); o, c, t = M[n]['table'][k]; return B[n][o:o + c * TY[t]().itemsize].view(TY[t])
def corps(nom):
    p = lire(nom + '_p').reshape(-1, 4)[:, :3] / 32767 * 3.2; j = lire(nom + '_j').reshape(-1, 4).astype(int); w = lire(nom + '_w').reshape(-1, 4) / 255.; I = lire(nom + '_i0').reshape(-1, 3).astype(int); b = j[np.arange(len(j)), w.argmax(1)]
    dos = np.full((64, 64), 9.); dev = np.full((64, 64), -9.)
    for t in I[(b[I] == ECU).all(1)]:
        a = p[t]; n = max(2, int(np.ptp(a, 0).max() / .01) + 1); u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n)); k = u + v <= 1.0001; u, v = u[k][:, None], v[k][:, None]; q = a[0] * u + a[1] * v + a[2] * (1 - u - v); x, y = (np.floor(q[:, :2] / PAS).astype(int) + 32).T; np.minimum.at(dos, (x, y), q[:, 2]); np.maximum.at(dev, (x, y), q[:, 2])
    u = np.unique(lire(nom + '_i1').astype(int)) if nom + '_i1' in M['soldats']['table'] or nom + '_i1' in M['heros']['table'] else np.unique(I); u = u[(b[u] < 22) & ~np.isin(b[u], [8, 9, 10, 11, 12, 13])]; return p[u], j[u], w[u], dos, dev
def monture():  # le cheval, vu depuis le corps du cavalier, au repos, au trot et au galop
    m = json.load(open(D + 'cheval.json')); b = np.fromfile(D + 'cheval.bin', np.uint8); l = lambda k: (lambda o, c, t: b[o:o + c * TY[t]().itemsize].view(TY[t]))(*m['table'][k])
    p = l('pos').reshape(-1, 3) / 32767 * 3.; j = l('jo').reshape(-1, 4).astype(int); w = l('we').reshape(-1, 4) / 255.; F = np.frombuffer(l('os').tobytes(), np.float16).reshape(-1, m['os'], 3, 4).astype(float); A = np.array(m['assise']).reshape(-1, 4); u = np.unique(l('idx1').astype(int)); p, j, w = p[u], j[u], w[u]; L = []
    for k in ('idle', 'trot', 'gallop'):
        c = m['clips'][k]
        for i in np.linspace(0, c['n'] - 1, 6).astype(int) + c['start']:
            T = (F[i][j] * w[..., None, None]).sum(1); q = np.einsum('nij,nj->ni', T[:, :, :3], p) + T[:, :, 3]; t = A[i, 2] * .75; R = np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]]); L.append((q - [0, A[i, 0], A[i, 1]]) @ R + [0, .86, 0])
    q = np.concatenate(L); return q[(q[:, 1] > .5) & (q[:, 2] > -.2) & (q[:, 2] < 1.4)]
def rot(a, b):  # la plus courte rotation de a vers b
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + a @ b)
def avancer(T, r, s, droite=False):  # la main et le bouclier (ou l'arme) avancent de s ; l'épaule reste, le coude suit
    if np.linalg.norm(s) < 1e-4: return T
    B7, B8, B9, tenu, objet = (11, 12, 13, [27, 28, 29, 32, 34], 22) if droite else (7, 8, 9, [24, 25, 26], ECU); T = T.copy(); pt = lambda b: T[b, :, :3] @ r[b] + T[b, :, 3]; e, c, h = pt(B7), pt(B8), pt(B9); a, b = np.linalg.norm(c - e), np.linalg.norm(h - c); d = h + s - e; l = min(np.linalg.norm(d), (a + b) * .997); u = d / np.linalg.norm(d); h2 = e + u * l; k = c - e; k = k - u * (k @ u); k /= np.linalg.norm(k); x = (a * a - b * b + l * l) / (2 * l); c2 = e + u * x + k * np.sqrt(max(0, a * a - x * x))
    def mettre(b, R, q): T[b, :, :3] = R @ T[b, :, :3]; T[b, :, 3] = q - T[b, :, :3] @ r[b]
    mettre(B7, rot(c - e, c2 - e), e); mettre(B8, rot(h - c, h2 - c2), c2); T[B9, :, 3] += h2 - h; T[tenu, :, 3] += h2 - h; T[objet, :, 3] += h2 - h if droite else s; return T
def depasse(T, C, X=None):  # de combien le corps (et la monture) passe à travers le dos du bouclier
    m = 0; E = T[ECU]
    for p, j, w, dos, dev in C:
        A = (T[j] * w[..., None, None]).sum(1); q = np.einsum('nij,nj->ni', A[:, :, :3], p) + A[:, :, 3]; n = len(q); q = ((np.concatenate([q, X]) if X is not None else q) - E[:, 3]) @ E[:, :3]; marge = np.where((np.arange(len(q)) < n) | (E[2, 2] < .7), .12, .012); x, y = (np.floor(q[:, :2] / PAS).astype(int) + 32).T; k = (x >= 0) & (x < 64) & (y >= 0) & (y < 64); q, x, y, marge = q[k, 2], x[k], y[k], marge[k]; z = dos[x, y]; k = (z < 8) & (q > z - .012) & (q < dev[x, y] + marge); m = max(m, (q[k] - z[k]).max() + .012) if k.any() else m  # l'encolure a le droit d'être devant un bouclier tenu face à l'ennemi
    return m
def frole(T, C):  # de combien la hampe entre dans la cuisse, le bassin ou le buste
    m = 0; h = np.arange(-1.18, 1.2, .05)[:, None] * [0, 0, 1.] @ T[22, :, :3].T + T[22, :, 3]
    for p, j, w, *_ in C: A = (T[j] * w[..., None, None]).sum(1); q = np.einsum('nij,nj->ni', A[:, :, :3], p) + A[:, :, 3]; k = (q[:, 0] < -.02) & np.isin(j[np.arange(len(j)), w.argmax(1)], [0, 1, 2, 3, 18, 19]); q = q[k]; d = np.abs(h[:, None, 1:] - q[None, :, 1:]).max(2) < .05; m = max(m, np.where(d, h[:, None, 0] - q[None, :, 0] + .02, 0).max())
    return m
def lisser(s, boucle):  # l'écart arrive et repart en douceur, sans jamais être trop court
    n = len(s); f = lambda i: i % n if boucle else min(max(i, 0), n - 1); m = [max(s[f(i + d)] for d in range(-3, 4)) for i in range(n)]; g = np.exp(-np.arange(-3, 4) ** 2 / 5.); g /= g.sum(); return np.array([sum(m[f(i + d)] * g[d + 3] for d in range(-3, 4)) for i in range(n)])
def geste(a):
    rig, k, noms = a; C = [corps(n) for n in noms.split()]; c = M['soldats']['rigs'][rig]['clips'][k]; L = NOS * 12; F = np.frombuffer(lire('os_' + rig).tobytes(), np.float16).reshape(-1, NOS, 3, 4)[c['start']:c['start'] + c['n']].astype(np.float64); r = np.array(X[rig]['repos'] + [[0, 0, 0]] * 40)[:NOS]; S = B_ = np.zeros(c['n']); avant = max(depasse(T, C, monture() if k in SELLE else None) for T in F)
    if k in SELLE + ['charFrappe']:  # la main droite s'écarte pour que la hampe longe la cuisse
        Q = np.array([frole(T, C) for T in F]); F = np.array([avancer(T, r, np.array([-q, 0, 0]), True) for T, q in zip(F, lisser(Q, c['loop']))]) if Q.max() > .025 else F; lance = Q.max()
    else: lance = 0
    X_ = monture() if k in SELLE else None; vers = lambda T: np.array([.10, .93, .35]) if k == 'selleDef' else T[ECU, :, 2] / np.linalg.norm(T[ECU, :, 2])  # devant l'encolure, il monte
    for tour in range(8):
        N = [avancer(T, r, vers(T) * s) for T, s in zip(F, S)]; e = np.array([depasse(T, C, X_) for T in N])
        if e.max() < .004: break
        B_ = np.maximum(B_, np.where(e > 0, S + e, 0)); S = lisser(B_, c['loop'])
    return rig, k, c['start'], np.array(N).astype(np.float16) if tour or lance > .025 else None, avant, e.max(), S.max(), lance
if __name__ == '__main__':
    for nom, z in HAUTS.items():
        n = next(n for n in M if nom + '_p' in M[n]['table'])
        if M[n]['types'][nom].get('ecu') != z:
            P = lire(nom + '_p').reshape(-1, 4); j = lire(nom + '_j').reshape(-1, 4); w = lire(nom + '_w').reshape(-1, 4); b = j[np.arange(len(j)), w.argmax(1)] == ECU; P[b, 2] += round((z - M[n]['types'][nom].get('ecu', 0)) / 3.2 * 32767); M[n]['types'][nom]['ecu'] = z
    G = M['soldats']['rigs']; H = {r: np.frombuffer(lire('os_' + r).tobytes(), np.float16).reshape(-1, NOS, 3, 4) for r in G}
    for r in G: G[r].setdefault('tenue', [round(float(v), 5) for v in H[r][G[r]['clips']['gardeEpee']['start']].ravel()])  # comment la main tient l'arme et le bouclier, lu une fois pour toutes
    T = {}; [T.setdefault((r, k), []).append(n) for r in QUI for n, K in QUI[r] for k in K if k in G[r]['clips']]
    with Pool(4) as p:
        for r, k, o, N, a, e, s, l in p.imap_unordered(geste, [(r, k, ' '.join(n)) for (r, k), n in T.items()]):
            if N is not None: lire('os_' + r)[o * NOS * 12:(o + len(N)) * NOS * 12] = N.view(np.uint16).ravel()
            print(f'{r} {k:15s} dépassait {a * 100:5.1f} cm, reste {e * 100:4.1f} cm, bouclier avancé de {s * 100:4.1f} cm, lance écartée de {l * 100:4.1f} cm', flush=True)
    for n in M: B[n].tofile(f'{D}{n}.bin'); json.dump(M[n], open(f'{D}{n}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
