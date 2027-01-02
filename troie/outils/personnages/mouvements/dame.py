"""Les mouvements de Thétis et des Néréides, pris sur une vraie femme (base CMU, sujet 113) :
  nGrace  la marche, deux tours de pas, en boucle
  nOnde   la même marche dans l'eau profonde : les bras s'écartent et flottent, le corps se penche un peu
  nArrive le vrai arrêt, qui prend la suite de nGrace
  nAttend la vraie attente, debout, le poids qui passe d'une hanche à l'autre, les pieds là où nArrive les a laissés
Usage : python3 dame.py <dossier des prises .npz> <dossier donnees du jeu>"""
import json, sys
from corps import *

PRISES, SORTIE = sys.argv[1], sys.argv[2]
RV = lambda M: Ro.from_matrix(M.reshape(-1, 3, 3))
doux = lambda x: (lambda t: t*t*(3-2*t))(np.clip(x, 0, 1))
def glisser(A, B, w):
    """de la pose A à la pose B, os par os"""
    a, b = RV(A), RV(B); w = np.repeat(np.broadcast_to(w, len(A)), A.shape[1]); return (Ro.from_rotvec((b*a.inv()).as_rotvec()*w[:,None])*a).as_matrix().reshape(A.shape)
def decaler(M, D, k):
    """ajoute à chaque os une part k de l'écart D"""
    return (Ro.from_rotvec(np.tile(D, (len(M), 1))*np.repeat(np.broadcast_to(k, len(M)), 22)[:,None])*RV(M)).as_matrix().reshape(M.shape)
def mains(M, ouvre, plie, calme=0, loin=0):
    """les bras : écartés du corps, l'avant-bras plié, le balancement retenu"""
    if calme:
        for a, b in ((7, 9), (11, 13)):
            T = M[:,3].transpose(0,2,1)
            for o in range(a, b+1): L = T@M[:,o]; m = Ro.from_matrix(L).mean().as_matrix(); M[:,o] = M[:,3]@glisser(L[:,None], np.broadcast_to(m, L.shape)[:,None], calme)[:,0]
    for o, s in ((7, 1), (11, -1)): tourner(M, o, [0,0,1], s*ouvre); tourner(M, o+1, [1,0,0], -np.asarray(plie)); tourner(M, o+1, [0,0,1], s*loin)
    return M
def poser_tete(M, k, suit=.35):
    """chez ce sujet, la tête filmée est vissée de travers (48 degrés sur le côté) : on ne garde que ses petits mouvements, autour d'un regard droit qui suit un peu le buste"""
    L = RV(M[:,5]); L = (L*L.mean().inv()).as_rotvec()*k; B = RV(M[:,3]); b = (B*B.mean().inv()).as_rotvec()*suit; M[:,5] = (Ro.from_rotvec(gaussian_filter1d(L, 3, axis=0, mode='nearest'))*Ro.from_rotvec(b)).as_matrix(); return M
def port(M, k, suit=.35):
    """le port d'une déesse : le buste s'ouvre, le cou se redresse"""
    tourner(M, 2, [1,0,0], -3); tourner(M, 3, [1,0,0], -4); tourner(M, 4, [1,0,0], -9); return poser_tete(M, k, suit)
def tete(M, leve): tourner(M, 4, [1,0,0], -leve*.4); return tourner(M, 5, [1,0,0], -leve*.6)

# --- la marche et l'arrêt
M, H = lire(f'{PRISES}/113_25.npz'); K = .9318/np.percentile(H[:,1], 97); M, H = redresser(M, H); H = niveler(M, H*K); M, H, _ = ancrer(M, H); port(M, .5)
A, B = 76, 228; N = B-A; D = (RV(M[B])*RV(M[A]).inv()).as_rotvec(); dh = H[B]-H[A]; LONG = dh[2]; ecart = np.array([dh[0], dh[1], 0])
i = np.arange(N); u = .5-i/N; bM = decaler(M[A:B], D, u); bH = H[A:B]-H[A]+u[:,None]*ecart+[0, H[A,1], 0]  # l'écart entre les deux bouts se répartit sur tout le tour
n = len(M)-B; k = -.5*(1-doux(np.arange(n)/50)); aM = decaler(M[B:], D, k); aH = H[B:]-H[A]+k[:,None]*ecart+[0, H[A,1], 0]
TOURS = 3; M = np.concatenate([bM]*TOURS+[aM]); H = np.concatenate([bH+[0,0,LONG*t] for t in range(TOURS)]+[aH+[0,0,LONG*(TOURS-1)]])
# l'attente
W, HW = lire(f'{PRISES}/113_21.npz'); HW = HW*.9318/np.percentile(HW[:,1], 97); h = (np.einsum('nij,j->ni', W[:,0], R[14]-R[18])).mean(0); a = np.arctan2(h[2], h[0]); Y = ry([a])[0].as_matrix(); W = Y@W; HW = HW@Y.T
port(W, .22); X = monter(W, HW); e = [(np.sqrt(((X[p,:,:]-X[q,:,:])**2).sum(1)).mean()+.1*np.abs((X[p+1]-X[p])-(X[q+1]-X[q])).mean()*60, p, q) for p in range(8, 150, 2) for q in range(p+420, len(X)-3, 2)]; e.sort(); err, p, q = e[0]; print('attente', p, q, round(err, 4))
D = (RV(W[q])*RV(W[p]).inv()).as_rotvec(); u = .5-np.arange(q-p)/(q-p); dw = HW[q]-HW[p]; W = decaler(W[p:q], D, u); HW = HW[p:q]+u[:,None]*dw
# l'arrêt finit dans l'attente : on prolonge la dernière pose, puis on passe de l'une à l'autre
REPOS = 75; F = len(M); pieds = lambda M, H: monter(M, H)[:,[16,20]].mean(1)
c = pieds(M[-1:], H[-1:])[0]-pieds(W, HW).mean(0); c[1] = 0; HW = HW+c
T0 = F-30; L = F+REPOS-T0; j = np.arange(L); w = doux(j/(L-12)); g = lambda V, k: V[np.minimum(k, len(V)-1)]; s = (len(W)-(L-j))%len(W)
qM = glisser(g(M, T0+j), W[s], w); qH = g(H, T0+j)*(1-w)[:,None]+HW[s]*w[:,None]; M = np.concatenate([M[:T0], qM, W, W[:60]]); H = np.concatenate([H[:T0], qH, HW, HW[:60]]); FIN = F+REPOS
# les bras dégagent la robe, le regard se lève ; puis les pieds reprennent leur appui, une fois pour toutes
mains(M, 5, 4); tete(M, 2);
M1, H1, P = ancrer(M, H); X = monter(M1, H1); E0 = FIN
# l'attente garde les pieds exactement où l'arrêt les a laissés
for J in JAMBES:
    c = X[E0-1,J[2]]; f = M1[E0-1,J[2]]; z = np.arange(len(M1)); k = doux((z-(F-6))/24); but = X[:,J[2]]*(1-k)[:,None]+c*k[:,None]; but[E0:] = c; M1[:,J[2]] = glisser(M1[:,J[2]][:,None], np.broadcast_to(f, (len(M1),1,3,3)), k)[:,0]; M1[:,J[3]] = glisser(M1[:,J[3]][:,None], np.broadcast_to(M1[E0-1,J[3]], (len(M1),1,3,3)), k)[:,0]; plier(M1, X, J, but)
M, H = M1, H1
# ce dont le corps avance : régulier dans la boucle, puis l'élan qui s'éteint
V = gaussian_filter1d(np.gradient(H[:,2]), 9); r = np.arange(len(H))-N*TOURS; w = doux(r/30); V = np.maximum(0, (1-w)*LONG/N+w*V); V[F-10:] = 0; Z = np.cumsum(V)-np.cumsum(V)[N]; c = (H[N:2*N,2]-Z[N:2*N]).mean(); H = H.copy(); H[:,2] -= Z+c
i0, i1 = N, 2*N; a0, a1 = 3*N, FIN
def onde(M):
    """dans l'eau jusqu'à la poitrine : elle avance contre la mer, les mains ouvertes sous la surface"""
    M = M.copy(); tourner(M, 1, [1,0,0], 2.5); tourner(M, 3, [1,0,0], 1.5); tete(M, 3.5); return mains(M, 13, 24, .55, 12)
O, c0 = [], {}; 
def ajouter(nom, M, H, boucle, **o):
    m = matrices(M, H)[::2]; c0[nom] = {'start': sum(map(len, O)), 'n': len(m), 'loop': boucle, **o}; O.append(m)
ajouter('nGrace', M[i0:i1], H[i0:i1], True, pas=round(float(LONG), 4)); oM = onde(M[i0:i1]); ajouter('nOnde', oM, H[i0:i1], True, pas=round(float(LONG), 4))
ajouter('nArrive', M[a0:a1+1], H[a0:a1+1], False, duree=round((a1-a0)/60, 3), av=[round(float(z), 4) for z in (Z[a0:a1+1]-Z[a0])[::2]]); ajouter('nAttend', M[FIN:FIN+len(W)], H[FIN:FIN+len(W)], True, duree=round(len(W)/60, 3))
T = np.concatenate(O).astype(np.float16); T.tofile(f'{SORTIE}/dame.bin'); json.dump({'os': NOS, 'source': 'CMU Graphics Lab Motion Capture Database, 113_25 et 113_21', 'clips': c0, 'table': {'ex_d': [0, T.size, 'Uint16Array']}}, open(f'{SORTIE}/dame.json', 'w'))
print({k: (v['n'], v.get('pas'), v.get('duree')) for k, v in c0.items()}, T.nbytes, 'av', c0['nArrive']['av'][-1])
if len(sys.argv) > 3: np.savez(sys.argv[3], M=M, H=H, Z=Z, W=oM, c=[i0, i1, a0, a1, FIN, len(W)])
