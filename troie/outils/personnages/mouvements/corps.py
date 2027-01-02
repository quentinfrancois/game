"""Un mouvement humain filmé (base CMU, convertie en SOMA) posé sur le squelette des femmes du jeu.
Le jeu et SOMA partagent la même pose de repos, bras en croix : la rotation filmée de chaque os s'applique telle quelle, et les longueurs sont celles du jeu."""
import numpy as np
from scipy.spatial.transform import Rotation as Ro
from scipy.ndimage import gaussian_filter1d

NOS = 35
# où est chaque os au repos (jeu/chutes.js, Os.f.r), de qui il part, et l'os filmé qui le mène
R = np.array([[0,.9318,-.0457],[0,1.0546,-.0151],[0,1.1642,-.0023],[0,1.2906,-.0017],[0,1.4849,-.0406],[0,1.6646,.0091],[.0293,1.4305,.016],[.1516,1.4181,-.0543],[.3919,1.4181,-.0588],[.6411,1.4181,-.0516],[-.0293,1.4305,.016],[-.1516,1.4181,-.0543],[-.3919,1.4181,-.0588],[-.6411,1.4181,-.0516],[.1114,.9441,-.0518],[.1114,.5347,-.0323],[.1114,.0707,-.0765],[.1114,.0148,.0618],[-.1114,.9441,-.0518],[-.1114,.5347,-.0323],[-.1114,.0707,-.0765],[-.1114,.0148,.0618]])
PERE = [-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20]
FILM = ['Hips','Spine1','Spine2','Chest','Neck1','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftLeg','LeftShin','LeftFoot','LeftToeBase','RightLeg','RightShin','RightFoot','RightToeBase']
SUITE = {'Spine1':'Hips','Spine2':'Spine1','Chest':'Spine2','Neck1':'Chest','Neck2':'Neck1','Head':'Neck2','LeftShoulder':'Chest','LeftArm':'LeftShoulder','LeftForeArm':'LeftArm','LeftHand':'LeftForeArm','RightShoulder':'Chest','RightArm':'RightShoulder','RightForeArm':'RightArm','RightHand':'RightForeArm','LeftLeg':'Hips','LeftShin':'LeftLeg','LeftFoot':'LeftShin','LeftToeBase':'LeftFoot','RightLeg':'Hips','RightShin':'RightLeg','RightFoot':'RightShin','RightToeBase':'RightFoot'}
JAMBES = [(14,15,16,17),(18,19,20,21)]
TALON = np.array([0,.0,-.118]); BALLE = np.array([0,.0,.062])  # sous le pied au repos, en profondeur : le talon, la plante

ry = lambda a: Ro.from_rotvec(np.outer(a, [0,1,0]))
def lire(f):
    """rotations de chaque os dans le monde [images, 22, 3, 3] et place du bassin, à 60 images par seconde"""
    d = np.load(f, allow_pickle=True); N = list(map(str, d['joint_names'])); G = {'Hips': Ro.from_rotvec(d['poses'][:,0])}
    for k, p in SUITE.items(): G[k] = G[p]*Ro.from_rotvec(d['poses'][:,N.index(k)])
    return np.stack([G[k].as_matrix() for k in FILM], 1).astype(float), np.asarray(d['transl'], float)

def redresser(M, H, sig=45, cap=None):
    """le chemin filmé devient une ligne droite vers +z : on retire, image par image, la direction lente du corps"""
    n = len(H); S = gaussian_filter1d(H[:,[0,2]], sig, axis=0, mode='nearest'); V = np.gradient(S, axis=0); v = np.hypot(*V.T)
    if cap is None:
        a = np.unwrap(np.arctan2(V[:,0], V[:,1])); ok = v > .35*v.max(); i = np.where(ok)[0]; a = np.interp(np.arange(n), i, a[i]); a = gaussian_filter1d(a, sig, mode='nearest')
    else: a = np.full(n, cap)
    Y = ry(-a).as_matrix(); M = np.einsum('nij,nbjk->nbik', Y, M); d = np.einsum('nij,nj->ni', Y[:-1], np.diff(H, axis=0)); h = np.vstack([[0,H[0,1],0], np.cumsum(d, 0)+[0,H[0,1],0]]); h[:,1] = H[:,1]
    x = h[:,0]; h[:,0] = x-gaussian_filter1d(x, sig*1.6, mode='nearest'); return M, h

def monter(M, H):
    """la place de chaque os, avec les longueurs du jeu"""
    X = np.zeros((len(M), 22, 3)); X[:,0] = H
    for b in range(1, 22): X[:,b] = X[:,PERE[b]]+np.einsum('nij,j->ni', M[:,PERE[b]], R[b]-R[PERE[b]])
    return X

def plier(M, X, J, cible):
    """la cheville va à sa cible ; la hanche ne bouge pas, le genou garde son plan"""
    h, g, c = X[:,J[0]], X[:,J[1]], X[:,J[2]]; l1 = np.linalg.norm(R[J[1]]-R[J[0]]); l2 = np.linalg.norm(R[J[2]]-R[J[1]])
    d = cible-h; m = np.linalg.norm(d, axis=1, keepdims=True); m2 = np.minimum(m, (l1+l2)*.9985); u = d/m; p = h+u*m2
    x = (l1*l1-l2*l2+m2*m2)/(2*m2); y = np.sqrt(np.maximum(0, l1*l1-x*x)); w = np.einsum('nij,j->ni', M[:,J[1]], [0,0,1.])*.35+np.einsum('nij,j->ni', M[:,J[0]], [0,0,1.])*.65
    u0 = (c-h)/np.linalg.norm(c-h, axis=1, keepdims=True); k = (g-h)-u0*((g-h)*u0).sum(1, keepdims=True); k = k+w*.02; k -= u*(k*u).sum(1, keepdims=True); k /= np.linalg.norm(k, axis=1, keepdims=True); G = h+u*x+k*y
    def vers(a, b):
        a = a/np.linalg.norm(a, axis=1, keepdims=True); b = b/np.linalg.norm(b, axis=1, keepdims=True); v = np.cross(a, b); s = np.linalg.norm(v, axis=1); t = np.arctan2(s, (a*b).sum(1)); return Ro.from_rotvec(v*(t/np.maximum(s, 1e-9))[:,None]).as_matrix()
    M[:,J[0]] = vers(g-h, G-h)@M[:,J[0]]; M[:,J[1]] = vers(c-g, p-G)@M[:,J[1]]; return m2[:,0]-m[:,0]

def semelle(M, X, J):
    """le talon et la plante de chaque pied"""
    a = X[:,J[2]]; r = R[J[2]]; return np.stack([a+np.einsum('nij,j->ni', M[:,J[2]], np.array([0,-r[1],q[2]])) for q in (TALON, BALLE-[0,0,r[2]])], 1)

def niveler(M, H):
    """le sol du studio penche parfois d'un degré : on suit le pied le plus bas, image par image, et on le ramène à zéro"""
    X = monter(M, H); b = np.min([semelle(M, X, J)[:,:,1].min(1) for J in JAMBES], 0); n = len(b); t = np.arange(n); i = [k+np.argmin(b[k:k+38]) for k in range(0, n-19, 19)]; i = np.unique(i); H = H.copy(); H[:,1] -= gaussian_filter1d(np.interp(t, i, b[i]), 30, mode='nearest'); return H

def ancrer(M, H, seuil=.035, creux=14):
    """un pied posé ne glisse pas et ne s'enfonce pas. Rend aussi, pour chaque pied, quand il est posé"""
    X = monter(M, H); n = len(M); P = []; cibles = []
    for J in JAMBES:
        S = semelle(M, X, J); bas = S[:,:,1].min(1); v = np.linalg.norm(np.gradient(gaussian_filter1d(S, 1.5, axis=0), axis=0)*60, axis=2); i = S[:,:,1].argmin(1); vi = v[np.arange(n), i]
        sol = np.percentile(bas, 12); pose = (bas < sol+seuil) & (vi < .75); L = []; k = 0
        while k < n:
            if pose[k]:
                q = k
                while q+1 < n:
                    s = [t for t in range(q+1, min(n, q+1+creux)) if pose[t]]
                    if not s or bas[q:s[0]+1].max() > sol+seuil+.02: break
                    q = s[0]
                if q-k > 8: L.append((k, q))
                k = q+1
            else: k += 1
        C = np.full((n, 3), np.nan)
        for a, b in L: # ce que la semelle glisse d'une image à l'autre, on le rend
            c = np.zeros((b-a+1, 3))
            for t in range(a, b): w = np.clip((S[t,:,1].max()-S[t,:,1])/.02, 0, 1); w = w/w.sum() if w.sum() > 1e-6 else np.array([.5,.5]); c[t+1-a] = c[t-a]-(w[:,None]*(S[t+1]-S[t])).sum(0)
            c -= c.mean(0); c[:,1] = -bas[a:b+1]; C[a:b+1] = c
        ok = ~np.isnan(C[:,0]); t = np.arange(n); I = np.where(ok)[0]
        from scipy.interpolate import PchipInterpolator
        F = PchipInterpolator(I, C[I], axis=0)(np.clip(t, I[0], I[-1])); F = np.where(ok[:,None], C, F); F = gaussian_filter1d(F, 1.6, axis=0, mode='nearest')
        bas2 = bas+F[:,1]; F[:,1] += np.maximum(0, -bas2); cibles.append(X[:,J[2]]+F); P.append(L)
    # le bassin descend un peu plutôt que d'étirer une jambe
    l = np.linalg.norm(R[15]-R[14])+np.linalg.norm(R[16]-R[15]); b = np.zeros(n)
    for J, c in zip(JAMBES, cibles): h = X[:,J[0]]; e = np.hypot(*(c-h)[:,[0,2]].T); b = np.maximum(b, h[:,1]-c[:,1]-np.sqrt(np.maximum(0, (l*.994)**2-e*e)))
    H = H.copy(); H[:,1] -= gaussian_filter1d(np.maximum(0, b), 4, mode='nearest')*1.15; X = monter(M, H)
    for J, c in zip(JAMBES, cibles): plier(M, X, J, c)
    return M, H, P

def tourner(M, os, axe, deg):
    """ajoute une rotation du monde à un os et à tout ce qu'il porte"""
    Q = Ro.from_rotvec(np.outer(np.radians(np.broadcast_to(deg, len(M))), axe)).as_matrix(); T = [os]
    for b in range(22):
        if PERE[b] in T: T.append(b)
    for b in T: M[:,b] = Q@M[:,b]
    return M

def matrices(M, H):
    """ce que lit le jeu : pour chaque os, la matrice qui mène du repos à la pose [images, 35, 12]"""
    X = monter(M, H); n = len(M); O = np.zeros((n, NOS, 3, 4)); O[:,:22,:,:3] = M; O[:,:22,:,3] = X-np.einsum('nbij,bj->nbi', M, R)
    for b in range(22, NOS): O[:,b,:,3] = X[:,13 if b != 23 else 9]  # rien dans les mains
    return O.reshape(n, NOS, 12)
